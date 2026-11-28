# Two Waters on the Golden Record · 金唱片上的两种水

UCUG 2500 *Music of China*，全片第一版，12:00。 [下载完整审片](review.mp4) · [中英双语字幕](captions.srt)

完整审片采用 960×540、24 fps，便于组员整片检查叙事、语音及转场。下载或克隆仓库后，可用 VLC 打开 [1080p60 顺序播放清单](review-1080.m3u)。各段也可直接单独观看。

| 成片位置 | 内容 | 1080p60 审片 |
| --- | --- | --- |
| 0:00–3:35 | 听海浪与古琴，再分辨泛音、滚拂和交接的余响 | [第一、二节](../../two-waters-01-02/en/review.mp4) |
| 3:35–5:55 | 从伯牙、钟子期的故事追到明清琴谱和近代录音 | [第三节](chapters/03-score.mp4) |
| 5:55–8:00 | 疏密变化与“宛然坐危舟”的听者位置 | [第四节](chapters/04-boat.mp4) |
| 8:00–10:00 | 把剪点提前十二秒，再听同一段安静的琴声 | [第五节](chapters/05-edit.mp4) |
| 10:00–12:00 | 第八段末的短暂回返，与金唱片上两种“水”的收束 | [第六节及片尾](chapters/06-return.mp4) |

高清母版为 1920×1080、60 fps、48 kHz 立体声。文件大小与 SHA-256 见 [交付清单](delivery.json)。

## 供组员和制作助手使用

前两节沿用[已审英语版](../../two-waters-01-02/en/README.md)。[中文工作脚本](storyboard-zh.md)收录六节分镜和聆听问题。后四节以英语讲述，中国人名、书名、中文引文等由普通话声音朗读。[配音计划](narration_plan.json)保存英文讲述、汉字原文与实际送入合成器的发音，两个声部的切换位置和中英字幕在[实际时间表](narration_cues.json)中。片内时间从全片开头起算，后四节的本地音画母带从 3:35 起算。

| 要修改的内容 | 对应文件 |
| --- | --- |
| 历史叙述、题名及引文 | [画面](history.mjs) · [出处](history_sources.md) |
| 景与情、剪点对照 | [画面](listening.mjs) · [录音与原曲时点](music_plan.json) |
| 滚拂回返、金唱片与片尾 | [画面](closing.mjs) |
| 双语声音、字幕、音乐与播放时点 | [逐句计划](narration_plan.json) · [原配音分轨及逐词时点](narration-takes.zip) · [实录波形](music_evidence.json) |
| 字体、空间、色彩与画面内的语言主次 | [初版拍板的字体规范](../../two-waters-01-02/en/README.md#画面内的中英文字) |

片头和片尾的海浪使用 NASA 的同一段声音。第五节另用小组的课堂比较录音，演奏者待考；两次试听的末二十秒在混音的 PCM 中逐样本相同。每项素材的来源、时间、SHA-256 与增益见[音乐剪辑表](music_plan.json)。[NASA 唱片目录](https://science.nasa.gov/mission/voyager/golden-record-contents/sounds/) · [NASA 海浪来源](https://soundcloud.com/nasa/wind-rain-surf)

## 重建整片

在本目录执行下列 PowerShell 命令。需要 Python、NumPy、SciPy、Pillow、Chromium 和含 libass 的 FFmpeg。将 FFmpeg 加入 PATH，或将其绝对路径填入 `FFMPEG`。排版使用 Segoe UI Semibold 和 Microsoft YaHei。其它系统可给 `finish_full.py` 指定等效字体文件及字体名。

准备[前两节工程](../../two-waters-01-02/en/README.md#重建)的 3:35 英文母版、声音母带、主录音和七秒海浪，另将课堂比较录音放到 `local/sections-01-02/comparison.m4a`。录音身份由 [music_plan.json](music_plan.json) 中的内容校验值确定。

```powershell
$baseCut = "../../two-waters-01-02"
$mediaDir = "../../../local/sections-01-02"
$fullBuild = "../../../local/full-film"
$env:FFMPEG = (Get-Command ffmpeg).Source
New-Item -ItemType Directory -Force $fullBuild | Out-Null
python -m pip install numpy scipy Pillow
python -m zipfile -e narration-takes.zip "$fullBuild/takes"
python build_narration.py --cached --plan narration_plan.json --cache "$fullBuild/takes" --base $baseCut --ffmpeg $env:FFMPEG --out "$fullBuild/narrator.wav" --cues "$fullBuild/cues.json"
python mix_tail.py --principal "$mediaDir/liushui-original.m4a" --comparison "$mediaDir/comparison.m4a" --surf "$mediaDir/surf.wav" --voice "$fullBuild/narrator.wav" --approved-pcm "$mediaDir/en/master_en.wav" --evidence "$fullBuild/peaks.json" --out "$fullBuild/mix.wav" --report "$fullBuild/audio-report.json" --ffmpeg $env:FFMPEG
python render_tail.py --base $baseCut --data "$fullBuild/peaks.json" --cues "$fullBuild/cues.json" --work "$fullBuild/render" --output "$fullBuild/picture.mp4" --jobs 3
python finish_full.py --base $baseCut --prefix "$mediaDir/en/Two_Waters_01-02_EN_ZH-EN_1080p60.mp4" --prefix-audio "$mediaDir/en/master_en.wav" --picture "$fullBuild/picture.mp4" --audio "$fullBuild/mix.wav" --cues "$fullBuild/cues.json" --work "$fullBuild/finish" --out "$fullBuild/Two_Waters_Full_1080p60.mp4" --srt "$fullBuild/captions.srt"
```

改配音时先编辑 `narration_plan.json`，安装 `edge-tts>=7.3`，再去掉 `--cached` 重跑声音构建。这句古文中的“汤汤”读 *shāng shāng*，配音输入和字幕用字分别保存。

本版后四节的英语声音为 `en-US-AndrewNeural`，普通话声音为 `zh-CN-YunyangNeural`。
