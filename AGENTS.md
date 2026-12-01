# 给接手成片微调的 agent

look 已独立完成《金唱片上的两种水》六节全片。组员和 agent 的工作从**当前成片里的一个具体细节**开始。收到审片请求时，先看指定片段，给出全片时码和观察。收到明确的修改任务后，再编辑对应文件。旧资料中的 A/B/C 和七段 `planned` 是提案阶段的记录，不构成派工或贡献署名。

## 找到当前版本

- 先打开 [完整审片](cuts/two-waters-full/en/pitch-film.mp4)、[“危舟”两段全幅节选](cuts/two-waters-full/en/grip-free-boat.mp4) 或 [船舷与听琴节选](cuts/two-waters-full/en/pitch-preview.mp4)。本版以 PR #16 首版（`9bf41b4`）的 1080p60 母版为底片。连续看 05:55 的远景、06:04–06:18 的舷边近景与 07:36–07:50 的回望，即可核对乘客在船内的位置和两次水势的变化。古琴教学中的按弦、滑音和拨弦示范仍按原版审片。[重建说明](cuts/two-waters-full/en/README.md) · [PR #16](https://github.com/LookO-666/liushui-voyager-film/pull/16)
- 修改琴声图时，金色水脊高度对应可信的单音基频，底部三层水纹对应低、中、高频能量。`build_pitch.py` 按原始录音生成数据。两次播放同一录音段落时，按原曲时点取样。审片反馈仍记全片时码。[原曲与成片剪辑表](cuts/two-waters-full/en/music_plan.json)

- 新开微调从最新 `origin/main` 起步，续改审查中的版本就沿用该 PR 的分支。`f17ab5a` 是 look 完成单一声线版时的历史提交。全片共六节，时长 12:00，课堂母版为 1080p60。仓库里另有连续审片和高清分节。[成片入口](cuts/two-waters-full/en/README.md) · [交付清单](cuts/two-waters-full/en/delivery.json)
- 按**全片时码**定位，注意后四节部分重建文件从 3:35 起计。调整声音或字幕时，以全片的 `opening/cues.json`、`narration_cues.json` 的字幕时点、`voice-direction.json` 的读法及 `directed-narration.zip` 中的入片录音为准。前两节独立版保留着较早的旁白，部分画面源码仍由全片复用。[工程文件索引](cuts/two-waters-full/en/README.md)
- `scenes/`、`project/project.json` 和 `tools/project.py` 记录早期七段方案。那里列出的人员、720p24 参数和合片命令只适用于旧实验。当前 PR 的验证按实际改动选择。

## Git 约定

1. **先检查，再开分支。** 运行 `git status --short --branch` 和 `git fetch origin`，查看相关 PR 是否已有人改同一时间段或文件。从最新 `origin/main` 新建 `polish/<简短主题>`。接手已有 PR 就沿用该 PR 分支。工作区里若有别人的未提交改动，保留原处，另开 worktree。
2. **一条分支处理一项微调。** 将本轮涉及的文件按路径暂存，提交前看 `git diff --cached`。旁白重建牵涉字幕、片段或校验值时，将与本项直接相关的改动一起说明。原始音源、缓存和试剪放在 `local/`。
3. **只推自己的分支，经 PR 合入。** 禁止直接推 `main`、强推共享分支，或用 `reset --hard`、`clean -fd` 等操作清掉他人的工作。发现同一字幕、时间轴或二进制审片已有修改，先联系对应 PR 的作者协调顺序。拿到最新版本后重新对照该段。撤销已合并修改时提交针对原提交的 revert PR，保留历史。
4. **留下能复查的结果。** PR 写明基线提交、全片时码、改动文件、实际验证和待确认项。看或听过什么就写什么。画面可附前后截图，声音或字幕时序可附含前后文的短片。完成后由 look 决定合并和更新课堂母版。[操作示例与协作流程](docs/team-workflow.md)

若局部修正确实需要改全片结构、统一声线、公共样式或发布母版，先向 look 说明影响范围。贡献记录按实际完成的审片、核实或修改填写。
