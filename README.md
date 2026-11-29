# 寄给外星人的七分三十七秒

**全片 · 单一声线的中英旁白 · 12:00。** [完整审片](cuts/two-waters-full/en/review.mp4) · [高清分节、双语字幕与制作文件](cuts/two-waters-full/en/README.md)。

UCUG 2500 *Music of China* · 三人协作 · 约十二分钟的预录知识短片

**《金唱片上的两种水》第一、二节**合计 3:35，1920×1080，60 fps。第一节并置金唱片上的海浪与古琴，第二节拆解泛音、滚拂与余响。

| 版本 | 观看或下载 | 工程与时间码 |
| --- | --- | --- |
| 英语旁白 · 中英双语字幕 | [英文版审片](cuts/two-waters-01-02/en/review.mp4) | [英文版制作文件](cuts/two-waters-01-02/en/README.md) |
| 中文旁白 · 中文字幕 | [中文版审片](cuts/two-waters-01-02/review.mp4) | [中文版制作文件](cuts/two-waters-01-02/README.md) |

## 前期样片与协作资料

以下是选题阶段的二十秒试听方案与分工记录。剪辑当前两节时，以上方的成片、时间码与工程为准。

如果只能给一个从没听过古琴的人寄出《流水》的二十秒，三位组员会选哪里？A 想让对方听见琴，B 想让对方听见水，C 想知道前面一段琴声如何改变后面一段的听感。观众和三人一起做选择。

![70 秒样片的四幅参考画面](docs/assets/pilot-reference.jpg)

**当前进度**：70 秒审片《如果只能寄出二十秒》已有成片和可重建工程。十二分钟正片拆为七个场景，各场的负责人、复听人、秒数和实际状态由场景清单维护。NASA 标为 7:37 的历史曲目与小组提供的约 8:27 录音有各自的出处；后者的演奏者仍待核实。[影片方案](docs/film-plan.md) · [证据与出处](project/sources.json)

## 新成员打开仓库后的五分钟

1. 打开 `local/renders/pilot-v2.mp4`。第一遍从画面第 5 秒开始听；第二遍在第 41 秒经过同一刻。私下共享的工作包附两份原声和这支 MP4。单独从 GitHub 克隆时，请从组内工作包复制 `local/`，保留路径。画面参考、工程、清单和规范随 Git 同步。
2. 运行下面的命令，确认排时无缺口。把最后一行的场景名换成自己的负责段。检查和读取任务只需要 Python 3.10+。
3. 在 GitHub 用“场景制作”Issue 模板认领场景，填入自己的账号与复听人。把 Issue 和场景名一起给 AI。下一位同学只需拉取分支、看 Issue 和复现命令，就知道这次改了什么。

```sh
python tools/project.py check
python tools/project.py status --json
python tools/brief.py timbre
```

| 你在做什么 | 从这里开始 |
| --- | --- |
| A · 琴音与音色 | `python tools/brief.py timbre`；先留下有时间坐标的音色对照，B 做第一次独立复听。 |
| B · 水势与听众 | `python tools/brief.py water`；准备未揭题的第一遍和只标出一处变化的重放，C 看信息揭晓的时机。 |
| C · 前后文与总剪 | `python tools/brief.py context`；对齐两次琴声，在接点找 A 核对，维护全片的交接。 |
| 把任务交给 AI | 根目录 [AGENTS.md](AGENTS.md)；每章均可导出带目标、相邻场景、风格和音源的 JSON。 |
| 做画面、收音、配人声、打字幕 | [制作规范](docs/style-guide.md) · [机器可读风格参数](project/style.json) |
| 重建 70 秒样片 | [样片工程与依赖](pilot/README.md) · [画面、源录音、成片帧号对照](docs/pilot.md) |
| 合片、提交课堂材料 | [三人协作与个人记录](docs/team-workflow.md) · [成片排时和 rubric](docs/film-plan.md) |

## 交片

在 `scenes/<id>/` 维护分镜、脚本和场景清单。渲染文件交到 `local/renders/<id>.mp4`。组员通过私有工作包或小组共享位置交换大文件，在 PR 留可访问的预览与对应版本。根目录 `.gitignore` 将原素材、渲染、课件和环境文件排除在提交之外。

```sh
python tools/project.py verify context
python tools/project.py assemble
```

影片检查和合片使用 FFmpeg 与 ffprobe。总剪在七段通过审片后运行合片，结果写到 `local/renders/film.mp4`。支持材料随视频整理，每位同学独立说明整个合作过程和自己的贡献。

## 加入小组仓库

接受协作者邀请后，三位成员各自克隆同一个仓库。手中已有审片工作包的同学，将包里的 `local/` 复制到新克隆的目录，就能直接播放样片并复用音源。

```sh
git clone https://github.com/LookO-666/liushui-voyager-film.git
cd liushui-voyager-film
python tools/project.py status
```

负责人在 **Settings → Collaborators** 邀请另外两位成员。三位同学在 [Issues](https://github.com/LookO-666/liushui-voyager-film/issues) 认领 A、B、C，让各自的 AI 从同一份 [AGENTS.md](AGENTS.md) 开始。组员用 Git 同步代码、脚本与来源记录，用小组共享位置交换 `local/` 媒体。
