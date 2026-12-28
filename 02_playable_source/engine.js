// Orbit Tycoon 轨道商会 - Deterministic Commercial Space Trade & Production Engine (Pure ES2022, Zero External Dependencies)
export const ENGINE_VERSION = "v1.0.0";
export const MAX_SLOTS = 6;

export const MODULE_SPECS = {
  solar:    { label: "光伏阵", cost: 40, upgradeCost: 55, prodCredits: 18, prodAlloy: 0,  score: 40 },
  mine:     { label: "采矿坞", cost: 50, upgradeCost: 65, prodCredits: 10, prodAlloy: 2,  score: 55 },
  fab:      { label: "精炼厂", cost: 65, upgradeCost: 80, prodCredits: 14, prodAlloy: 3,  score: 70 },
  shipyard: { label: "造船港", cost: 85, upgradeCost: 95, prodCredits: 24, prodAlloy: 4,  score: 95 },
  market:   { label: "交易所", cost: 75, upgradeCost: 85, prodCredits: 32, prodAlloy: 1,  score: 85 },
};

export const RUN_SCENARIOS = [
  { run_id: "run_01", name: "新手建厂通关", scenario_type: "onboarding_factory", seed: 1670701, init_credits: 160, init_alloy: 2, contracts_target: 15, event_mode: false },
  { run_id: "run_02", name: "产线满载连击", scenario_type: "full_pipeline_combo", seed: 1670702, init_credits: 200, init_alloy: 4, contracts_target: 18, event_mode: false },
  { run_id: "run_03", name: "资金断裂破产", scenario_type: "bankruptcy_defeat", seed: 1670703, init_credits: 120, init_alloy: 0, contracts_target: 15, event_mode: false },
  { run_id: "run_04", name: "商店加速券兑换", scenario_type: "shop_voucher_clear", seed: 1670704, init_credits: 240, init_alloy: 2, contracts_target: 15, event_mode: false },
  { run_id: "run_05", name: "限时星港冲刺", scenario_type: "timed_rush_event", seed: 1670705, init_credits: 180, init_alloy: 3, contracts_target: 15, event_mode: true },
  { run_id: "run_06", name: "非法槽位拦截恢复", scenario_type: "invalid_build_recovery", seed: 1670706, init_credits: 170, init_alloy: 2, contracts_target: 15, event_mode: false },
  { run_id: "run_07", name: "低信用点翻盘", scenario_type: "low_credit_clutch", seed: 1670707, init_credits: 110, init_alloy: 2, contracts_target: 15, event_mode: false },
  { run_id: "run_08", name: "高阶产线升级", scenario_type: "high_tier_upgrade", seed: 1670708, init_credits: 220, init_alloy: 3, contracts_target: 22, event_mode: false },
  { run_id: "run_09", name: "跨周期利息博弈", scenario_type: "interest_cycle_play", seed: 1670709, init_credits: 210, init_alloy: 2, contracts_target: 18, event_mode: false },
  { run_id: "run_10", name: "最优路径速通", scenario_type: "optimal_speedrun", seed: 1670710, init_credits: 240, init_alloy: 4, contracts_target: 15, event_mode: true },
];

const CONTRACTS = [
  { id: "CNT-1", reqAlloy: 4, rewardCredits: 75,  rewardScore: 280 },
  { id: "CNT-2", reqAlloy: 6, rewardCredits: 100, rewardScore: 400 },
  { id: "CNT-3", reqAlloy: 8, rewardCredits: 135, rewardScore: 540 },
  { id: "CNT-4", reqAlloy: 5, rewardCredits: 90,  rewardScore: 340 },
];

function fnv1aHex(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export class OrbitTycoonEngine {
  constructor(scenario = RUN_SCENARIOS[0]) {
    this.reset(scenario);
  }

  reset(scenario) {
    this.scenario = typeof scenario === "string"
      ? RUN_SCENARIOS.find((s) => s.run_id === scenario) || RUN_SCENARIOS[0]
      : scenario;
    this.slots = Array(MAX_SLOTS).fill(null);
    this.credits = this.scenario.init_credits;
    this.alloy = this.scenario.init_alloy;
    this.score = 0;
    this.cycle = 1;
    this.streak = 0;
    this.rushLeft = 0;
    this.contractsDone = 0;
    this.contractsTarget = this.scenario.contracts_target;
    this.contractIdx = 0;
    this.activeContract = { ...CONTRACTS[0] };
    this.status = "playing";
    this.stepCount = 0;
    this.lastOutcomeFlag = "init";
    this.lastChangedSlot = -1;
    return this.getSnapshot();
  }

  applyInput(ev) {
    const scoreBefore = this.score;
    this.stepCount += 1;
    this.lastChangedSlot = -1;
    let flag = "noop";

    if (this.status !== "playing") {
      this.lastOutcomeFlag = this.status;
      return this._res(scoreBefore, this.status);
    }

    const a = ev || {};
    const boost = this.rushLeft > 0 ? 2 : 1;

    switch (a.type) {
      case "build_module": {
        const s = a.slot;
        const spec = MODULE_SPECS[a.kind];
        if (!Number.isInteger(s) || s < 0 || s >= MAX_SLOTS || !spec) {
          flag = "invalid_slot_blocked";
          break;
        }
        if (this.slots[s] !== null) {
          flag = "slot_occupied_blocked";
          break;
        }
        if (this.credits < spec.cost) {
          flag = "insufficient_credits";
          break;
        }
        this.credits -= spec.cost;
        this.slots[s] = { kind: a.kind, level: 1 };
        this.score += spec.score * boost;
        if (this.rushLeft > 0) this.rushLeft -= 1;
        this.lastChangedSlot = s;
        flag = `built_${a.kind}`;
        break;
      }

      case "upgrade_module": {
        const s = a.slot;
        if (!Number.isInteger(s) || s < 0 || s >= MAX_SLOTS || !this.slots[s]) {
          flag = "invalid_upgrade_slot";
          break;
        }
        const m = this.slots[s];
        const spec = MODULE_SPECS[m.kind];
        if (m.level >= 3) { flag = "max_level_reached"; break; }
        const cost = spec.upgradeCost * m.level;
        if (this.credits < cost) { flag = "insufficient_credits"; break; }
        this.credits -= cost;
        m.level += 1;
        this.score += spec.score * m.level * boost;
        if (this.rushLeft > 0) this.rushLeft -= 1;
        this.lastChangedSlot = s;
        flag = `upgraded_${m.kind}_L${m.level}`;
        break;
      }

      case "advance_cycle": {
        this.cycle += 1;
        let addCr = 0;
        let addAl = 0;
        for (const m of this.slots) {
          if (!m) continue;
          const sp = MODULE_SPECS[m.kind];
          addCr += sp.prodCredits * m.level;
          addAl += sp.prodAlloy * m.level;
        }
        const interest = Math.min(40, Math.floor(this.credits * 0.08));
        const upkeep = 15 + this.slots.filter(Boolean).length * 4;
        this.credits = this.credits + addCr + interest - upkeep;
        this.alloy += addAl;
        if (addAl > 0) this.score += addAl * 20 * boost;
        if (this.rushLeft > 0) this.rushLeft -= 1;
        flag = `cycle_${this.cycle}_produced`;
        break;
      }

      case "fulfill_contract": {
        if (this.alloy < this.activeContract.reqAlloy) {
          this.streak = 0;
          flag = "contract_alloy_short";
          break;
        }
        this.alloy -= this.activeContract.reqAlloy;
        this.streak += 1;
        this.credits += this.activeContract.rewardCredits;
        this.score += (this.activeContract.rewardScore + this.streak * 35) * boost;
        if (this.rushLeft > 0) this.rushLeft -= 1;
        this.contractsDone += 1;
        this.contractIdx = (this.contractIdx + 1) % CONTRACTS.length;
        this.activeContract = { ...CONTRACTS[this.contractIdx] };
        flag = "contract_fulfilled";
        break;
      }

      case "buy_speedup_voucher": {
        if (this.credits < 80) { flag = "insufficient_credits"; break; }
        this.credits -= 80;
        this.alloy += 6;
        this.score += 120 * boost;
        flag = "voucher_speedup_applied";
        break;
      }

      case "activate_rush_event": {
        if (!this.scenario.event_mode) { flag = "event_not_active"; break; }
        this.rushLeft = 12;
        flag = "rush_event_activated";
        break;
      }

      default:
        flag = "unknown_input";
        break;
    }

    if (this.contractsDone >= this.contractsTarget) {
      this.status = "victory";
      flag = "victory";
    } else if (this.credits < 0) {
      this.credits = 0;
      this.status = "defeat";
      flag = "bankruptcy_defeat";
    }

    this.lastOutcomeFlag = flag;
    return this._res(scoreBefore, flag);
  }

  _res(scoreBefore, flag) {
    const snap = this.getSnapshot();
    return {
      score_before: scoreBefore,
      score_after: snap.score,
      reward_delta: snap.score - scoreBefore,
      outcome_flag: flag,
      state_hash: snap.state_hash,
      credits: snap.credits,
      alloy: snap.alloy,
      cycle: snap.cycle,
      contracts_done: snap.contracts_done,
      status: snap.status,
      snapshot: snap,
    };
  }

  getSnapshot() {
    const sig = JSON.stringify({
      sl: this.slots, cr: this.credits, al: this.alloy, sc: this.score,
      cy: this.cycle, st: this.streak, rl: this.rushLeft, cd: this.contractsDone,
      ac: this.activeContract.id, sts: this.status,
    });
    return {
      run_id: this.scenario.run_id,
      seed: this.scenario.seed,
      step: this.stepCount,
      credits: this.credits,
      alloy: this.alloy,
      score: this.score,
      cycle: this.cycle,
      streak: this.streak,
      rush_left: this.rushLeft,
      contracts_done: this.contractsDone,
      contracts_target: this.contractsTarget,
      active_contract: { ...this.activeContract },
      status: this.status,
      last_outcome_flag: this.lastOutcomeFlag,
      last_changed_slot: this.lastChangedSlot,
      slots: this.slots.map((m) => (m ? { ...m } : null)),
      state_hash: fnv1aHex(sig),
    };
  }
}
