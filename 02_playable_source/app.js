import { OrbitTycoonEngine, RUN_SCENARIOS, MODULE_SPECS, MAX_SLOTS } from "./engine.js";

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const runSelect = document.getElementById("run-select");
const info = document.getElementById("info");
const engine = new OrbitTycoonEngine(RUN_SCENARIOS[0]);

const COLORS = { solar: "#eab308", mine: "#f97316", fab: "#8b5cf6", shipyard: "#0ea5e9", market: "#10b981" };

function render(meta = {}) {
  const st = engine.getSnapshot();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Starfield backdrop
  ctx.fillStyle = "#1e293b";
  for (let i = 0; i < 36; i++) {
    ctx.fillRect((i * 73) % 640, (i * 41 + 70) % 330, 2, 2);
  }

  // Telemetry header
  ctx.fillStyle = "#111b33";
  ctx.fillRect(0, 0, canvas.width, 64);
  ctx.fillStyle = "#a5b4fc";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`Orbit Tycoon | ${st.run_id} (${engine.scenario.name})`, 16, 26);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "12px monospace";
  const tsTxt = meta.timestamp_ms !== undefined ? `t=${meta.timestamp_ms}ms` : `step=${st.step}`;
  ctx.fillText(`${tsTxt} | Score:${st.score} | Cr:${st.credits} | Alloy:${st.alloy} | Cyc:${st.cycle} | Cnt:${st.contracts_done}/${st.contracts_target} | Hash:${st.state_hash}`, 16, 48);

  // Contract banner
  ctx.fillStyle = "#1e1b4b";
  ctx.fillRect(16, 74, 608, 34);
  ctx.strokeStyle = "#818cf8";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 74, 608, 34);
  ctx.fillStyle = "#e0e7ff";
  ctx.font = "bold 13px sans-serif";
  ctx.fillText(`当前商贸合同 ${st.active_contract.id}: 需要 ${st.active_contract.reqAlloy} 合金 → +${st.active_contract.rewardCredits}C / +${st.active_contract.rewardScore}分 | ${st.last_outcome_flag}`, 26, 96);

  // 6 Orbital Slots (3x2)
  for (let i = 0; i < MAX_SLOTS; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 42 + col * 190;
    const y = 132 + row * 124;
    const m = st.slots[i];
    const hl = st.last_changed_slot === i;
    ctx.fillStyle = m ? "#172554" : "#0f172a";
    ctx.fillRect(x, y, 174, 102);
    ctx.strokeStyle = hl ? "#34d399" : m ? COLORS[m.kind] : "#334155";
    ctx.lineWidth = hl ? 3 : 2;
    ctx.strokeRect(x, y, 174, 102);

    ctx.textAlign = "center";
    if (m) {
      const sp = MODULE_SPECS[m.kind];
      ctx.fillStyle = COLORS[m.kind];
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(`${sp.label} Lv.${m.level}`, x + 87, y + 36);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "12px monospace";
      ctx.fillText(`+${sp.prodCredits * m.level}C / +${sp.prodAlloy * m.level}合金`, x + 87, y + 64);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "11px monospace";
      ctx.fillText(`SLOT #${i} (${m.kind})`, x + 87, y + 86);
    } else {
      ctx.fillStyle = "#64748b";
      ctx.font = "bold 13px monospace";
      ctx.fillText(`EMPTY ORBIT #${i}`, x + 87, y + 56);
    }
  }

  if (st.status === "victory" || st.status === "defeat") {
    ctx.fillStyle = st.status === "victory" ? "rgba(6,78,59,0.9)" : "rgba(127,29,29,0.9)";
    ctx.fillRect(140, 200, 360, 72);
    ctx.strokeStyle = st.status === "victory" ? "#34d399" : "#f87171";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(140, 200, 360, 72);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(st.status === "victory" ? `VICTORY · Score ${st.score}` : `DEFEAT · Bankruptcy`, 320, 242);
  }

  document.getElementById("hud-run").textContent = st.run_id;
  document.getElementById("hud-score").textContent = String(st.score);
  document.getElementById("hud-credits").textContent = String(st.credits);
  document.getElementById("hud-alloy").textContent = String(st.alloy);
  document.getElementById("hud-contracts").textContent = `${st.contracts_done}/${st.contracts_target}`;
  document.getElementById("hud-status").textContent = st.status;
  info.textContent = `状态=${st.status} | 哈希=${st.state_hash} | 结果=${st.last_outcome_flag}`;
}

for (const sc of RUN_SCENARIOS) {
  const opt = document.createElement("option");
  opt.value = sc.run_id;
  opt.textContent = `${sc.run_id} · ${sc.name}`;
  runSelect.appendChild(opt);
}
runSelect.addEventListener("change", () => { engine.reset(runSelect.value); render(); });
document.getElementById("btn-cycle").addEventListener("click", () => { engine.applyInput({ type: "advance_cycle" }); render(); });
document.getElementById("btn-contract").addEventListener("click", () => { engine.applyInput({ type: "fulfill_contract" }); render(); });
document.getElementById("btn-voucher").addEventListener("click", () => { engine.applyInput({ type: "buy_speedup_voucher" }); render(); });
document.getElementById("btn-rush").addEventListener("click", () => { engine.applyInput({ type: "activate_rush_event" }); render(); });

window.__ORBIT__ = {
  reset: (runId) => { const s = engine.reset(runId); runSelect.value = s.run_id; render({ timestamp_ms: 0 }); return s; },
  step: (ev, ts) => { const r = engine.applyInput(ev); render({ timestamp_ms: ts }); return r; },
  capturePngDataUrl: () => canvas.toDataURL("image/png"),
  getSnapshot: () => engine.getSnapshot(),
};
render({ timestamp_ms: 0 });
