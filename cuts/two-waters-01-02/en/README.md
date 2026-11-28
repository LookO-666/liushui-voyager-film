# Two Waters on the Golden Record · English edition

[下载前两节审片](review.mp4) · [中文版](../review.mp4) · [共同使用的录音及来源](../references.md)

3:35 · 1920×1080 · 60 fps · 48 kHz 立体声。英文旁白使用同一合成声音 `en-US-AndrewMultilingualNeural`。英文字幕在上，中文在下，按实际朗读对齐。23 段配音及逐词时点存放在 [narration/](narration/)，33 组双语字幕见 [cues_en.json](cues_en.json)。

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| 本目录完整审片 `review.mp4` | 10,385,487 | `a3a8a24023f9c45d7ca656eb5dab2e26150eb2984e495e1a69e68a70915952d1` |
| 交付给小组的高清母版 | 80,650,357 | `7725ecb1f18d6804d895d018d85fb7155c19216fca583c508f12b183e43a66ef` |

## 画面内的中英文字

第一节的片名、聆听提示和声音来源由 [opening_en.mjs](opening_en.mjs) 绘制；第二节的琴体示意、指法、波形和乐句比较由 [qin_en.mjs](qin_en.mjs) 绘制。旁白字幕及录音鸣谢在 [finish_english.py](finish_english.py) 中合成。

| 观众在读什么 | 后续章节沿用的排法 |
| --- | --- |
| 作品名称与古琴术语 | 让《流水》及“滚”“拂”等中文名称有独立的位置。英文配在旁边，技法名用简短的动作说明，拼音作辅助。 |
| 聆听提示、比较问题 | 突出英语里最需要听众留意的动作或区别，附近放简短中文。两行共用出现与退场时间，给观众留出看弦或看波形的时间。 |
| 波形、来源及图注 | 两种语言靠近同一个图区，用同一颜色指向同一个对象。A、B、时间码及数字可以共用。 |
| 旁白字幕 | 英文置上，中文置下。布局以实片为准，核对画面下方字幕和波形、标注之间的距离。 |

琴弦动画是听辨示意。拨动时刻与换弦参考本段实录的起音和音高；“滚”“拂”依次扫过相邻琴弦，滑音则在同一根弦上移动。一个音高可能有多种取音方式，目前没有逐音核对管平湖的指法谱，因此画面不能作为这次演奏逐音用弦的记录。

[泛音事件表](analysis/harmonic_route.json) 分列了录音时间、较强的部分音频率、示意弦序和触弦位置。`ambiguous` 标记频谱较难解释的起音。从本目录运行下面的指令可按原录重复频谱测量，输入音频的 SHA-256 将与项目记录核对。[分析脚本](analysis/harmonic_pitch.py)

```powershell
python analysis/harmonic_pitch.py "../../../local/sections-01-02/liushui-original.m4a" --out "../../../local/sections-01-02/en"
```

管平湖演奏、许健记谱的《流水》从《琴曲集》印刷页 39 开始，旋律与减字谱并列，可参照其正调标记及指法写法。关于管平湖演奏版本的差异，参看张峻源、陈玺好《管平湖演奏〈流水〉版本略论》，载《人民音乐》2022 年第 10 期。[《琴曲集》谱页](https://silkqin.com/01mywk/pdf/GuqinQuji2010-2.pdf) · [版本研究](https://m.fx361.com/news/2022/0815/28081585.html)

## 滚拂与连续乐句

[qin_en.mjs](qin_en.mjs) 绘制英文版的演示。示意中琴弦两端固定，拨过的弦有细微的衰减振动。时间尺对应项目原录。后段先后单听相邻的 A 和 B，再听原录中连贯的一次 A+B。[replay_features.json](replay_features.json) 记录原音的边界、48 kHz 采样位置和共用比例尺的响度数据。

| 声音 | 成片位置 | 原音位置 |
| --- | --- | --- |
| figure_a | 177.600–179.320 s | 261.620–263.340 s |
| figure_b | 181.100–183.990 s | 263.340–266.230 s |
| figures_joined | 186.400–191.010 s | 261.620–266.230 s |

## 重建

从本目录运行。Python 需 NumPy、SciPy、Pillow，视频工具需本地 Chrome/Chromium 和支持 libass 的 FFmpeg。使用上一级目录的渲染器及共用图层，输入素材放在仓库 `local/sections-01-02`。原录和 NASA 七秒海浪的出处、范围及校验要求见[中文版说明](../README.md)。示例命令采用 PowerShell。

```powershell
$media = "../../../local/sections-01-02"
$enBuild = "$media/en"
New-Item -ItemType Directory -Path $enBuild -Force | Out-Null
python -m pip install numpy scipy Pillow
python mix_en.py --base .. --music "$media/liushui-original.m4a" --surf "$media/surf.wav" --voice-dir narration --out "$enBuild/master_en.wav" --cues "$enBuild/cues_en.json"
python build_peaks_en.py --base ../peaks.json --out "$enBuild/peaks_en.json"
python render_english.py --base .. --cues "$enBuild/cues_en.json" --peaks "$enBuild/peaks_en.json" --scratch "$enBuild/render" --output "$enBuild/picture_en.mp4" --workers 2
python finish_english.py --picture "$enBuild/picture_en.mp4" --audio "$enBuild/master_en.wav" --cues "$enBuild/cues_en.json" --out "$enBuild/Two_Waters_01-02_EN_ZH-EN_1080p60.mp4"
```

FFmpeg 安装在自定义位置时，先设置环境变量 `FFMPEG`，并给 `mix_en.py` 额外传入 `--ffmpeg $env:FFMPEG`。在 Windows 之外执行字幕合成时，用 `--en-font-file`、`--zh-font-file` 和对应的 `--en-font`、`--zh-font` 指定本机字体。需要更新英文配音时，编辑 [script_en.json](script_en.json)，安装 `edge-tts>=7.3` 后运行 `python voice_en.py --plan script_en.json --output narration --force`；已有分轨可以直接离线重混。

