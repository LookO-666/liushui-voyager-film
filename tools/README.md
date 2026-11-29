# 七段制作方案的归档命令

《金唱片上的两种水》已经由项目发起人独立完成。组员微调六节成片时，请先读[协作流程](../docs/team-workflow.md)，再按[成片工程说明](../cuts/two-waters-full/en/README.md)定位相关文件。

以下工具保留了早期七段提案的 720p24 规格、A/B/C 拟议分工和当时的状态。`status` 和 `brief.py` 输出的是历史清单。`verify film` 与 `assemble` 使用旧路径 `local/renders/film.mp4`。当前 1080p60 版本的文件和校验值见[成片交付清单](../cuts/two-waters-full/en/delivery.json)。

在仓库根目录运行。Python 3.9 及以上即可检查项目清单。检查已导出的视频和合片需要系统命令 `ffmpeg`、`ffprobe`，其中 FFmpeg 需含 libx264 与 AAC 编码器。也可用 `FILM_FFMPEG`、`FILM_FFPROBE` 分别指定可执行文件的完整路径。

| 命令 | 输入和结果 |
| --- | --- |
| `python tools/project.py check` | 核对分段、总时长、负责人、复核人、审批说明和 70 秒样片的两次选段。空素材目录即可运行。 |
| `python tools/project.py status` | 按时间顺序列出段落、任务状态、电脑上是否已有导出文件。加 `--json` 可供 AI 或脚本读取。 |
| `python tools/project.py verify context` | 对 `local/renders/context.mp4` 检查帧数、时长、编码、帧率、分辨率、立体声和采样率。其他段落可用自己的 ID；`pilot` 检查 V2 样片，`film` 检查成片。 |
| `python tools/project.py assemble` | 七段均获复核人批准且本机具备所有分段 MP4 后，按清单顺序合成 `local/renders/film.mp4`。写入临时文件并通过校验后才替换上次导出。 |
| `python tools/smoke_media.py` | 在临时目录生成两段测试片并合成三秒视频，检查不合时长的文件会被拒绝。供调试和 CI 使用。 |

## 早期方案的交接字段

每段只有一个清单 `scenes/<id>/scene.json`。按照 `project/project.json` 的编号和顺序填报。

- `start_s`、`end_s` 是 12 分钟成片中的左闭右开区间，计量单位为秒。音乐原录音的秒点写入 `source_notes`。
- `status` 可取 `planned`、`editing`、`review` 或 `approved`。成片编排读取所有七段，审批仅用于放行合片。
- `source_notes` 填入可追溯的证据，例如“文件简称，原录音 06:28.90–07:00.90，对应成片 07:12–07:44，来源登记条目”。剪进片中的口述史、访谈、图像也需可查。
- 负责者把片段导出至 `local/renders/<id>.mp4`，运行 `verify` 后发起交接。复核人在关联的 PR 中记录看过的版本及是否通过，将依据写入 `review_note`。只有收到人类复核意见后才写入 `approved`。
- 标准导出为一条 H.264 视频流、一条 AAC 立体声音轨，1280×720、24 fps 恒定帧率、方形像素、yuv420p、48 kHz，头尾从零计时。需保留无声时段时，也输出完整立体声轨。
- 样片单独放在 `local/renders/pilot-v2.mp4`。它在 `project/pilot.json` 有独立时间轴，成片的章节清单只计入七个正式段落。
