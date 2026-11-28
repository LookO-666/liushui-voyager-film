# 金唱片上的两种水 · 第一、二节

[下载完整 3:35 审片](review.mp4)。仓库审片和高清母版均为 1920×1080、60 fps、48 kHz 立体声。仓库审片使用较低的视频和音频码率，适合快速传阅。两节共用一条中文旁白。原声、配音、图形和字幕均可分别修改。

| 交付 | 字节数 | SHA-256 |
| --- | ---: | --- |
| 本目录审片 `review.mp4` | 10,618,695 | `3a6f6bd179f0b5aa3ea8ed88fa00690f3294bda4779fd66d6abf31b7bee0fbd1` |
| 交付给小组的高清母版 `Two_Waters_01-02_1080p60.mp4` | 82,013,163 | `2d3a0ff2da8746f575bc797874f0f26210d56cad7bc294803024ee28d4acc3fd` |

| 成片时间 | 画面与声音 |
| --- | --- |
| 0:00–0:55 | 金唱片展开海浪与古琴两条音轨。海浪先响，琴声接入，随后揭示其来源及 NASA 的曲目时长。 |
| 0:55–2:14 | 从七弦琴的一声泛音进入急流乐句。1:10–1:30 为泛音原声，1:44–2:14 为连续滚拂乐句。 |
| 2:14–3:35 | 固定琴弦上的触点和方向箭头解释滚、拂与左手滑动。2:57–3:12 原速重听，片末回到琴声。 |

片名中的 7:37 是 NASA 目录的时长。制作使用组内提供的 456.783 秒音源。[素材与教程](references.md) 记录了海浪出处、琴曲文献、知识视频参考片与创作者教程。核对原曲时间时请使用 [cues.json](cues.json) 的 `source_start`、`source_end`；`start`、`end` 是本支成片的时间。

小组另与五条标明演奏者的发行录音做过音频比对。在[中国唱片发行的管平湖《流水》](https://music.apple.com/us/album/flowing-water/145301910?i=145302754)中，七个独立的一秒窗口在约 31.86 秒的统一偏移下对齐，波形相关系数的绝对值为 0.64–0.89。这支持对演奏录音的辨认；NASA 的数字转制母带另作史料看待。

## 修改哪一处

- [opening.mjs](opening.mjs) 绘制唱片、自然声与古琴音轨以及标题转场。[qin.mjs](qin.mjs) 绘制七弦乐器、泛音、滚拂、原声定位与回放。[stage.mjs](stage.mjs) 提供 1920×1080 画布和时间轴。
- [audio_plan.json](audio_plan.json) 保存配音原文、时间槽和听例。[narration](narration/) 保存本次云希普通话旁白的 23 个 MP3 分句，可直接重混。[cues.json](cues.json) 收录实际旁白及字幕时间。[peaks.json](peaks.json) 是两类源音提取的振幅包络；片中拨弦方向来自教学资料。
- [render_film.py](render_film.py) 用本机 Chromium 逐帧生成画面。[finish_film.py](finish_film.py) 合入 48 kHz 母带并烧录按实际发声时间调整的字幕。

## 从源文件重建

进入当前目录。准备 Python 3.10+、NumPy、SciPy、可使用 H.264／AAC 及 libass 的 FFmpeg、本机 Chromium 或 Chrome/Edge、可用的中文字体。如果浏览器或 FFmpeg 没在 PATH 中，分别设置 `CHROME` 和 `FFMPEG` 指向可执行文件。

将两份原始声音放入仓库的 `local/sections-01-02/`，命名为 `liushui-original.m4a` 与 `surf.wav`。后者为 NASA《Wind, Rain, Surf》73.600–80.600 秒的 7 秒声音摘录，48 kHz 单声道；琴曲 SHA-256 为 `698348dc1c9e831b080db32596e4a4f4973edf932ab78b66e1bcc54f8fc8c5c4`。文件校验与混音在 [audio_build.py](audio_build.py) 中执行。

以下示例在 PowerShell 中运行，原始素材所在的目录同时作为本地输出目录。

```powershell
$media = "../../local/sections-01-02"
python -m pip install numpy scipy
python audio_build.py --music "$media/liushui-original.m4a" --surf "$media/surf.wav" --voice-dir narration --voice-name zh-CN-YunxiNeural --out "$media/master.wav" --cues "$media/cues.json"
python build_features.py --guqin "$media/liushui-original.m4a" --surf "$media/surf.wav" --cues "$media/cues.json" --out "$media/peaks.json"
python render_film.py --peaks "$media/peaks.json" --cues "$media/cues.json" --scratch "$media/render-tmp" --output "$media/picture.mp4" --clean --workers 2
python finish_film.py --picture "$media/picture.mp4" --audio "$media/master.wav" --cues "$media/cues.json" --out "$media/Two_Waters_01-02_1080p60.mp4"
```

只改画面时，可直接向渲染器指定仓库内的 `peaks.json` 和 `cues.json`。只检查关键帧时可用 `--shots 3,20,55,75,108,145,178,210 --shots-dir "$media/stills"`。更新旁白时，用 [audio_vo.py](audio_vo.py) 和 `edge-tts` 生成同名分句，再更新混音、实际字幕时间和成片。
