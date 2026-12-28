# 来源溯源、合规证明与授权声明（LICENSE_AND_PROVENANCE）

- **交付包**：`b3-gameplay-trajectory-commercial-orbittycoon-16707`
- **作品名称**：《Orbit Tycoon 轨道商会》商业化上线项目专家级时间对齐游玩轨迹包（10 局实录 MP4/80 关键帧/>500 组三要素对齐 JSONL + 离线确定性重放源码）
- **原创声明**：本交付包 100% 独立原创设计、编写并在本地 Chromium + ffmpeg 实机录制与校验，不含任何第三方受版权保护素材、真实生产日志、有效凭证或个人隐私（PII）。

## 1. 逐项来源溯源表
| 路径 | 类别 | 原创来源说明 | 许可证 |
| :--- | :--- | :--- | :--- |
| `SCHEMA_AND_FORMAT.md` / `trajectory_schema.json` | 结构规范与可供量 | 100% 原创编写 | CC0-1.0 / MIT |
| `01_trajectories/run_01..run_10/*` | 10 局 MP4/关键帧/对齐 JSONL | 本地 Chromium 实时渲染原创游戏并经本地 ffmpeg 封装与确定性引擎导出 | CC0-1.0 / MIT |
| `02_playable_source/*` | 离线可重放 HTML5 游戏源码 | 100% 原创 ES2022/Canvas 实现，零外部 CDN/字体/图像素材 | MIT |
| `03_verification/*` / `SHA256SUMS.txt` | 自动化对齐校验脚本与日志 | 100% 原创零依赖 Node.js 脚本与本地实测输出 | MIT / CC0-1.0 |

## 2. 合规与授权条款（CC0-1.0 / MIT 双兼容，覆盖 AI 模型训练、评测与改写加工）
已通过 `node 03_verification/verify_trajectory_pack.mjs --compliance` 全量扫描确认 `external_urls == 0`、`pii_matches == 0`。本交付包向买方与委托方授出全球范围、永久、不可撤销、免版税、非独占许可：**明确覆盖多模态/策略 AI 模型训练（预训练/SFT/RLHF/行为克隆/世界模型）、自动化评测基准及自由改写加工与商业再分发**。

### MIT License
Copyright (c) 2026 Antigravity Craft Studio (Original Deliverable for ClawHunt Order #16707)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
