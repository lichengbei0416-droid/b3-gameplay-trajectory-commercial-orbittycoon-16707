#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PACK_ROOT = path.resolve(__dirname, "..");

const args = new Set(process.argv.slice(2));
const runAll = args.size === 0 || args.has("--all");
const runSchema = runAll || args.has("--schema");
const runAlign = runAll || args.has("--align");
const runCompliance = runAll || args.has("--compliance");

const RUN_IDS = ["run_01", "run_02", "run_03", "run_04", "run_05", "run_06", "run_07", "run_08", "run_09", "run_10"];

function readJsonl(relPath) {
  return fs.readFileSync(path.join(PACK_ROOT, relPath), "utf8").trim().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
}

const report = { verified_at_utc: new Date().toISOString(), node_version: process.version, platform: `${process.platform}-${process.arch}`, pack_root: path.basename(PACK_ROOT), checks: {} };
let hasFailure = false;

if (runSchema) {
  const required = [
    "SCHEMA_AND_FORMAT.md", "trajectory_schema.json",
    "02_playable_source/index.html", "02_playable_source/styles.css", "02_playable_source/engine.js",
    "02_playable_source/app.js", "02_playable_source/favicon.svg", "02_playable_source/README.md",
    "03_verification/verify_trajectory_pack.mjs", "03_verification/recording_browser_meta.json",
    "04_provenance_license/LICENSE_AND_PROVENANCE.md",
  ];
  for (const rid of RUN_IDS) {
    required.push(`01_trajectories/${rid}/video.mp4`, `01_trajectories/${rid}/inputs.jsonl`, `01_trajectories/${rid}/outcomes.jsonl`, `01_trajectories/${rid}/aligned_timeline.jsonl`);
  }
  const missing = required.filter((f) => !fs.existsSync(path.join(PACK_ROOT, f)));
  const schema = JSON.parse(fs.readFileSync(path.join(PACK_ROOT, "trajectory_schema.json"), "utf8"));
  let totalRows = 0;
  const errs = [];
  for (const rid of RUN_IDS) {
    const rows = readJsonl(`01_trajectories/${rid}/aligned_timeline.jsonl`);
    totalRows += rows.length;
    for (const r of rows) {
      for (const req of schema.required) if (r[req] === undefined || r[req] === null) errs.push(`${rid}#${r.step_index}: missing ${req}`);
      if (!fs.existsSync(path.join(PACK_ROOT, r.frame_path))) errs.push(`${rid}#${r.step_index}: missing ${r.frame_path}`);
      if (!fs.existsSync(path.join(PACK_ROOT, r.video_path))) errs.push(`${rid}#${r.step_index}: missing ${r.video_path}`);
    }
  }
  const ok = missing.length === 0 && errs.length === 0 && totalRows >= 500;
  if (!ok) hasFailure = true;
  report.checks.schema = { passed: ok, missing_files: missing.length, runs: RUN_IDS.length, aligned_events: totalRows, errors: errs };
  console.log(`[SCHEMA] status=${ok ? "PASS" : "FAIL"} missing_files=${missing.length} runs=${RUN_IDS.length} aligned_events=${totalRows}`);
}

if (runAlign) {
  const mod = await import(pathToFileURL(path.join(PACK_ROOT, "02_playable_source/engine.js")).href);
  const runResults = [];
  let totalEvents = 0;
  let totalZeroErr = 0;
  for (const rid of RUN_IDS) {
    const inputs = readJsonl(`01_trajectories/${rid}/inputs.jsonl`);
    const outcomes = readJsonl(`01_trajectories/${rid}/outcomes.jsonl`);
    const aligned = readJsonl(`01_trajectories/${rid}/aligned_timeline.jsonl`);
    const mp4Size = fs.statSync(path.join(PACK_ROOT, `01_trajectories/${rid}/video.mp4`)).size;

    const eng = new mod.OrbitTycoonEngine(rid);
    let prevTs = -1, monotonic = true, frameHit = 0, replayMatch = 0, scoreErr = 0;
    for (let i = 0; i < inputs.length; i++) {
      const inp = inputs[i], out = outcomes[i], al = aligned[i];
      if (inp.timestamp_ms <= prevTs || inp.timestamp_ms !== out.timestamp_ms || inp.timestamp_ms !== al.timestamp_ms) monotonic = false;
      prevTs = inp.timestamp_ms;
      if (fs.existsSync(path.join(PACK_ROOT, al.frame_path))) frameHit++;
      const res = eng.applyInput(inp.input_event);
      if (res.state_hash === out.state_hash && res.state_hash === al.state_hash && res.score_after === out.score_after && res.outcome_flag === out.outcome_flag && res.reward_delta === out.reward_delta) {
        replayMatch++;
      } else {
        scoreErr += Math.abs(res.score_after - out.score_after) + 1;
      }
    }
    totalEvents += inputs.length;
    totalZeroErr += replayMatch;
    const passed = inputs.length === outcomes.length && inputs.length === aligned.length && monotonic && frameHit === inputs.length && replayMatch === inputs.length && mp4Size > 10000;
    if (!passed) hasFailure = true;
    runResults.push({ run_id: rid, events: inputs.length, monotonic_ts: monotonic, frame_hit: `${frameHit}/${inputs.length}`, replay_match: `${replayMatch}/${inputs.length}`, score_err: scoreErr, final_status: eng.getSnapshot().status, final_score: eng.getSnapshot().score, mp4_bytes: mp4Size, passed });
    console.log(`[ALIGN] ${rid}: events=${inputs.length} monotonic=${monotonic} frames=${frameHit}/${inputs.length} replay_match=${replayMatch}/${inputs.length} score_err=${scoreErr} final=${eng.getSnapshot().status}(${eng.getSnapshot().score}) mp4=${mp4Size}B`);
  }
  const alignOk = runResults.every((r) => r.passed);
  report.checks.align = { passed: alignOk, runs_passed: `${runResults.filter((r) => r.passed).length}/${RUN_IDS.length}`, total_events: totalEvents, exact_replay_matches: `${totalZeroErr}/${totalEvents}`, runs: runResults };
  console.log(`[ALIGN] SUMMARY status=${alignOk ? "PASS" : "FAIL"} runs=${runResults.filter((r) => r.passed).length}/${RUN_IDS.length} exact_replay=${totalZeroErr}/${totalEvents}`);
}

if (runCompliance) {
  const extUrls = [], pii = [];
  const textExts = new Set([".json", ".jsonl", ".md", ".js", ".mjs", ".html", ".css", ".txt"]);
  const ALLOWED_URI = "https://json-schema.org/draft/2020-12/schema";
  const pats = [
    { name: "email", re: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g },
    { name: "cn_mobile", re: /(?<![0-9a-fA-F])1[3-9]\d{9}(?![0-9a-fA-F])/g },
    { name: "api_key", re: /\b(?:sk-|cph_|ghp_|AKIA)[A-Za-z0-9_-]{12,}\b/g },
    { name: "ipv4", re: /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g },
  ];
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === ".git") continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else {
        if (!textExts.has(path.extname(ent.name).toLowerCase())) continue;
        const rel = path.relative(PACK_ROOT, full).replace(/\\/g, "/");
        const content = fs.readFileSync(full, "utf8");
        for (const u of content.match(/https?:\/\/[^\s"'<>`)]+/g) || []) {
          if ((rel === "trajectory_schema.json" || rel === "03_verification/verify_trajectory_pack.mjs") && u === ALLOWED_URI) continue;
          extUrls.push({ file: rel, url: u });
        }
        for (const p of pats) for (const m of content.match(p.re) || []) pii.push({ file: rel, kind: p.name, match: m });
      }
    }
  }
  walk(PACK_ROOT);
  const compOk = extUrls.length === 0 && pii.length === 0;
  if (!compOk) hasFailure = true;
  report.checks.compliance = { passed: compOk, external_urls: extUrls.length, pii_matches: pii.length };
  console.log(`[COMPLIANCE] status=${compOk ? "PASS" : "FAIL"} external_urls=${extUrls.length} pii_matches=${pii.length}`);
}

if (args.has("--write-report")) {
  const reportPath = path.join(PACK_ROOT, "03_verification/verification_report.json");
  let existing = {};
  if (fs.existsSync(reportPath)) { try { existing = JSON.parse(fs.readFileSync(reportPath, "utf8")); } catch {} }
  fs.writeFileSync(reportPath, JSON.stringify({ ...existing, ...report, checks: { ...(existing.checks || {}), ...report.checks }, overall_passed: !hasFailure }, null, 2) + "\n", "utf8");
}

process.exit(hasFailure ? 1 : 0);
