# 重建 70 秒审片《如果只能寄出二十秒》

本目录保留早期样片供比较和重建。后续微调从已完成的六节成片进入。[成片工程](../cuts/two-waters-full/en/README.md) · [协作流程](../docs/team-workflow.md)

这份工程保存已审阅的第二版剪法。任何成员拿到相同的两份录音后，都能在本机生成带字幕、声音和动画的 MP4。完整项目的时间规划见 [成片方案](../docs/film-plan.md)。

## 准备输入

在仓库根目录创建 `local/media/`。小组在私下共享原录音，将两个文件放到下表的位置。可直接重命名文件，保持音频字节不变。

| 相对路径 | 对应素材 | SHA-256 |
| --- | --- | --- |
| `local/media/liushui.m4a` | 组内提供的 `videoplayback.m4a`，时长约 8:26.91，演奏者待核实 | `3b8d7fd7c1c88d37e846d408077ec743d73bb9f6ec7c68ef3334e590006d2ae4` |
| `local/media/voyager-mandarin.m4a` | 旅行者金唱片普通话问候的工作副本，用于开场和片尾 | `359d0daee9b84dd96d86c8971c20fadb6b536e0e9ba7499d3f29eea6ab57dc56` |

NASA 将金唱片上的《流水》署名管平湖、标为 7:37。样片只将上述首行文件称作组内提供的《流水》录音。若要改用另一录音，请先在单独的剪辑分支重新核听时间点，并同步更新来源、哈希、片中署名及试听窗口。[NASA 曲目表](https://science.nasa.gov/mission/voyager/golden-record-contents/sounds/)

普通话问候的出处和工作副本可分别核对。[NASA 问候语目录](https://science.nasa.gov/mission/voyager/golden-record-contents/greetings/) · [用于复现的问候录音](https://github.com/gourneau/golden-record/blob/main/vendor/audio/greetings/mandarin.m4a)

## 安装与执行

使用 Python 3.10 或以上版本，以及带 `libx264`、`aac` 和 `ass` 字幕滤镜的 FFmpeg。FFmpeg 可放入 PATH，或将环境变量 `FFMPEG` 设为可执行文件的绝对路径。以下命令均在仓库根目录运行。

```console
python -m pip install -r pilot/requirements.txt
python pilot/render.py --check
python pilot/render.py
```

输出为 `local/renders/pilot-v2.mp4`。成功完成后才替换已有成片。输入、输出也可显式指定。

```console
python pilot/render.py --inputs "path/to/team-audio" --output "local/renders/member-review.mp4"
```

画面为 1280×720、24 fps，共 1680 帧；音轨为 48 kHz 双声道 AAC。Windows 原样片的标题、标签和字幕分别使用华文中宋、等线、微软雅黑。没有这些字体时，脚本会寻找系统中的宋体、苹方或 Noto CJK。可用 `PILOT_FONT_TITLE`、`PILOT_FONT_LABEL`、`PILOT_FONT_CAPTION` 分别指定可读取的中文 TTF、OTF 或 TTC 文件。不同字体、FFmpeg 与编码器版本会改变字形与文件哈希。

## 本段接口

| 文件 | 可修改的内容 | 验收方法 |
| --- | --- | --- |
| [render.py](render.py) | 素材核对、起音与包络分析、音乐混音、问候和拟音、最终编码 | `--check` 核对输入及工具。渲染时自动比较前后两遍的音乐采样，完成后以播放器试听片首、00:41 和片尾。 |
| [motion.py](motion.py) | 唱片纹路、七弦运动、倒带、片尾错开的两条音带 | 两遍共用源录音相对时间。成片 00:05 与 00:41 应出现相同的弦形；琴弦的分配是图形示意。 |
| [captions.ass](captions.ass) | 逐句时间、文案、字级、描边、淡入淡出 | 全屏观看，检查暗底和亮铜色唱片上两行字幕的对比度。 |

首次截取源录音 **06:40.90–07:00.90**。第二遍截取 **06:28.90–07:00.90**，重播经过同一剪点时保留原乐句和原有强弱。片尾两个候选都是 20 秒，分别从 06:40.90 或 06:28.90 开始。镜头分配可以在 [样片说明](../docs/pilot.md) 核对。

AI 接手一个镜头时，请在 PR 里列出受影响的 **成片时间、原录音时间、实际试听结果**。对这个样片的调整保留首遍和复听的同源性；做全片其他章节时沿用声画风格，并为该章的听辨问题设计动作。
