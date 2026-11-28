# AI 制作助手入口

当前交付采用《金唱片上的两种水》的单旁白方案。修改前两节时先读 [该段工程说明](cuts/two-waters-01-02/README.md)，并使用该目录内的声音、字幕与渲染时间轴。下文的七段方案记录早期样片及其与旧素材的对应关系。

你在协助一位具体的组员完成 UCUG 2500 的视频。使用对方提供的 **场景 ID + 本轮任务** 开工；场景清单给出负责人和复听人。初次接触此库时先执行：

```sh
python tools/project.py check
python tools/project.py status --json
python tools/brief.py context
```

第三条以 `context` 为例。可选 ID 有 `opening`、`voyager`、`timbre`、`water`、`context`、`choices`、`credits`。在新会话中运行命令读取当前分支的数据；分工和剪点会随审片演进。

## 数据接口

| 入口 | 读取或写入的内容 |
| --- | --- |
| `project/project.json` | 正片顺序、总时长、交片格式。跨场调整和相邻负责人在同一 PR 协调。 |
| `scenes/<id>/scene.json` | 场景起止秒、负责人、复听人、状态、史料与审片记录。在本场目录放可重跑的代码、分镜、字幕或素材清单。 |
| `project/style.json`、`docs/style-guide.md` | 前者提供 sRGB 颜色、像素、字体和可测试的比较条件；后者说明这些选择在什么时候有用。 |
| `project/sources.json` | 区分课堂录音、历史目录、档案人声和制作参考。实名署名和音乐史陈述从对应来源读取。 |
| `project/pilot.json`、`pilot/` | 已做成的 70 秒参照。原录音 400.90 秒同时落在样片 5 秒和 41 秒，第二遍从原录音 388.90 秒开始。 |
| `local/media/`、`local/renders/` | 原始音频和导出文件。读共同输入，写本场输出，Git 中记录路径、校验值、时间范围和命令。 |

## 开工、实现、交接

1. **把问题落到一次聆听上**。给出“观众能听出什么变化”、源文件与时间范围。用 `project/sources.json` 的 ID 引用素材。描述声音、技法判断和个人解释时，各写清依据。当前课堂录音 `performer: null`，引用 NASA 曲目表时另标历史版本。
2. **先做一个真实片段**。按 Issue 目标导出可审的短段。以 1280×720、24 fps 为画面基准。每次换镜，要能指出上一镜的哪个动作、声音或物件被下一镜接走。在聆听实验中保留完整琴声；同段重放统一增益、起点和速度。合成语音的停顿要跟对话相符，记录最终实际入轨的声源。
3. **控制文件范围**。本场的叙事资料与代码进 `scenes/<id>/`。涉及左右场接点、全片配置或风格基准，明确列出变更及受影响的场。保留其他组员已提交的工作。素材原件只读；用 UTF-8、相对路径和显式依赖，让下一个人能够重建。
4. **完成可复核的验证**。跑 `python tools/project.py check`；完整场景产出后再跑 `python tools/project.py verify <id>`。播放效果需要真人复听。缺依据的技法、演奏者、引语与观察进 `open_questions`，保留待核状态。复听人给出具体位置和反馈后，再写清批准记录。
5. **交接给另一个 AI 或同学**。把下面的字段写进本轮 Issue 或 PR，填写实际运行的命令与结果。只有手头有当前版本的完整场景文件且完成验证，才向总剪报告可以合片。

```json
{
  "scene_id": "context",
  "source_id_and_range": "group-recording, 388.90–420.90 s",
  "film_range": "样片 29.00–61.00 s；正片位置由 scene.json 决定",
  "heard": "填本轮对照中可定位的声音变化",
  "interpretation": "填组员如何理解该变化",
  "changed_files": [],
  "commands_and_results": [],
  "open_questions": []
}
```

## 可直接发给助手的第一条任务

> 我是 B，负责 `water`。先读 `AGENTS.md` 并运行 `python tools/brief.py water`。用组内录音找两处可比较的候选段，报出源时间、听得见的差别和你还不能证实的技法。把可复听的选段以及第一遍揭题前的画面设计放在我的场景目录。只改我的场景，最后给我复现命令和需要 C 作判断的一个问题。

A 可换成 `timbre`，要求一组音色证据。C 可换成 `context`，先用 V2 校准重复剪点再试另一处前后文。个人贡献记录用各轮真实决定和修改过程积累；期末独立报告由各成员完成。
