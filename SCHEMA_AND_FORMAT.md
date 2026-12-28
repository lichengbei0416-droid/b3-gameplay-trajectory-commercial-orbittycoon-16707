# B3 游玩轨迹·商业化上线项目·专家级交付包结构与格式说明

- **交付包标识**：`b3-gameplay-trajectory-commercial-orbittycoon-16707`
- **评测对象**：原创商业化规格星际资源建造与商贸经营小品《Orbit Tycoon 轨道商会》（`v1.0.0`，零外部依赖离线 HTML5/Canvas + 确定性 FNV-1a 状态哈希）
- **交付类别**：游戏类评测素材——商业化上线项目·游玩轨迹（专家级），严格一单交一件。

## 1. 目录结构
- `SCHEMA_AND_FORMAT.md`、`trajectory_schema.json`、`SHA256SUMS.txt`
- `01_trajectories/run_01..run_10/`：10 局商业场景实录（每局含 `video.mp4` 30fps H.264、`frames/kf_00..kf_07.png` 8 张关键帧、`inputs.jsonl`、`outcomes.jsonl`、`aligned_timeline.jsonl`），总计 **>500 组**画面·操作·结果毫秒对齐事件。
- `02_playable_source/`：离线可重放游戏源码（`index.html`, `styles.css`, `engine.js`, `app.js`, `favicon.svg`, `README.md`）。
- `03_verification/`：`verify_trajectory_pack.mjs`、`recording_browser_meta.json`、`verification_report.json`。
- `04_provenance_license/LICENSE_AND_PROVENANCE.md`：原创溯源与 CC0-1.0 / MIT AI 模型训练评测改写授权。

## 2. 一键可复现验证命令
```bash
node 03_verification/verify_trajectory_pack.mjs --schema
node 03_verification/verify_trajectory_pack.mjs --align
node 03_verification/verify_trajectory_pack.mjs --compliance
node 03_verification/verify_trajectory_pack.mjs --all
```

## 3. 同类可持续可供量说明（AC-3）
- **本单交付量**：1 套完整专家级商业化项目游玩轨迹包（10 局、>500 组毫秒级三要素对齐事件、10 段 30fps H.264 MP4 + 80 张关键帧 + 离线确定性重放源码）。
- **可持续月度可供量**：**20 套/月** 商业化与休闲游戏游玩轨迹包，覆盖建造经营、合成消除、塔防策略、卡牌构筑、益智解谜 5 大品类，规则、种子与路径均不重复。
