# Two Waters on the Golden Record · 金唱片上的两种水

UCUG 2500 *Music of China*，全片 12:00。六节的英文叙述、中文人名与引文由同一声线讲述。[下载完整审片](review.mp4) · [中英双语字幕](captions.srt)

完整审片采用 960×540、24 fps，便于组员整片检查叙事、语音及转场。下载或克隆仓库后，可用 VLC 打开 [1080p60 顺序播放清单](review-1080.m3u)。各段也可直接单独观看。

| 成片位置 | 内容 | 1080p60 审片 |
| --- | --- | --- |
| 0:00–3:35 | 听海浪与古琴，再分辨泛音、滚拂和交接的余响 | [第一、二节](chapters/01-02-listening.mp4) |
| 3:35–5:55 | 从伯牙、钟子期的故事追到明清琴谱和近代录音 | [第三节](chapters/03-score.mp4) |
| 5:55–8:00 | 疏密变化与“宛然坐危舟”的听者位置 | [第四节](chapters/04-boat.mp4) |
| 8:00–10:00 | 把剪点提前十二秒，再听同一段安静的琴声 | [第五节](chapters/05-edit.mp4) |
| 10:00–12:00 | 第八段末的短暂回返，与金唱片上两种“水”的收束 | [第六节及片尾](chapters/06-return.mp4) |

高清母版为 1920×1080、60 fps、48 kHz 立体声。文件大小与 SHA-256 见 [交付清单](delivery.json)。

## 供组员和制作助手使用

全片由项目维护者独立完成。组员和制作助手目前按成片时码提交细节微调，使用独立分支和 PR 交给维护者审阅、合并。[协作流程](../../../docs/team-workflow.md) · [Agent 工作约定](../../../AGENTS.md)

[中文工作脚本](storyboard-zh.md)收录六节分镜和聆听问题。跨语言的句子整句合成，中文姓名、引文和前后的英语共享一次朗读的气口。六节采用同一位多语讲述者 `en-US-BrianMultilingualNeural`。[第三至六节的配音计划](narration_plan.json)列出送入语音引擎的文字与双语译文，[声音时间表](narration_cues.json)给出实际入片时码。完整影片以 0:00 为起点，第三至六节的工作母带从 3:35 起算。早先独立审定的[前两节样片](../../two-waters-01-02/en/README.md)仍可在原目录查阅。

| 要修改的内容 | 对应文件 |
| --- | --- |
| 历史叙述、题名及引文 | [伯牙与钟子期](boya-story.mjs) · [两部琴谱](score-story.mjs) · [管平湖与金唱片](record-story.mjs) · [张孔山与管平湖镜头的按弦、拨弦手势](performance-hands.mjs) · [实录与目录](history.mjs) · [出处](history_sources.md) |
| 景与情、剪点对照 | [听辨画面](listening.mjs) · [“危舟”的两次船中视角](boat-story.mjs) · [录音与原曲时点](music_plan.json) |
| 滚拂回返、金唱片与片尾 | [回返与片尾](closing.mjs) · [“余波”回闪](ripple-story.mjs) |
| 前两节的声音、指法和标题 | [台词与琴尾淡出](opening/prefix_changes.json) · [实际字幕时点](opening/cues.json) · [声音重建](opening/build_prefix.py) · [急流、双手与听辨提问的画面](opening/listening-picture.mjs) |
| 后四节的旁白、字幕与琴声时点 | [逐句计划](narration_plan.json) · [实际时点](narration_cues.json) · [历史动画的动作拟音](history_sound.py) · [实录波形](music_evidence.json) |
| 全片逐句录音 | [59 段原声及逐词时点](narration-takes.zip)，其中 `prefix/` 为前两节，`tail/` 为后四节 |
| 字体、空间、色彩与画面内的语言主次 | [初版拍板的字体规范](../../two-waters-01-02/en/README.md#画面内的中英文字) |

片头和片尾的海浪使用 NASA 的同一段声音。第五节另用小组的课堂比较录音，演奏者待考；两次试听的末二十秒在混音的 PCM 中逐样本相同。每项素材的来源、时间、SHA-256 与增益见[音乐剪辑表](music_plan.json)。[NASA 唱片目录](https://science.nasa.gov/mission/voyager/golden-record-contents/sounds/) · [NASA 海浪来源](https://soundcloud.com/nasa/wind-rain-surf)

## 重建整片

在本目录执行下列 PowerShell 命令。需要 Python、NumPy、SciPy、Pillow、Chromium 和含 libass 的 FFmpeg。将 FFmpeg 加入 PATH，或将其绝对路径填入 `FFMPEG`。排版使用 Segoe UI Semibold 和 Microsoft YaHei。其它系统可给 `finish_full.py` 指定等效字体文件及字体名。

按[前两节工程](../../two-waters-01-02/en/README.md#重建)准备主录音 `liushui-original.m4a` 和七秒海浪 `surf.wav`，另将课堂比较录音放到 `local/sections-01-02/comparison.m4a`。录音身份由[音乐剪辑表](music_plan.json)中的 SHA-256 确定。下面的 `--full-cut` 会生成本版前两节的动态急流、双手联动和标题过渡。

```powershell
$baseCut = "../../two-waters-01-02"
$mediaDir = "../../../local/sections-01-02"
$fullBuild = "../../../local/full-film"
$env:FFMPEG = (Get-Command ffmpeg).Source
New-Item -ItemType Directory -Force $fullBuild | Out-Null
python -m pip install numpy scipy Pillow
python -m zipfile -e narration-takes.zip "$fullBuild/takes"
python opening/build_prefix.py --base $baseCut --takes "$fullBuild/takes/prefix" --music "$mediaDir/liushui-original.m4a" --surf "$mediaDir/surf.wav" --out "$fullBuild/opening-mix.wav" --cues "$fullBuild/opening-cues.json" --ffmpeg $env:FFMPEG
python "$baseCut/en/render_english.py" --base $baseCut --full-cut --cues "$fullBuild/opening-cues.json" --scratch "$fullBuild/opening-render" --output "$fullBuild/opening-picture.mp4"
python "$baseCut/en/finish_english.py" --picture "$fullBuild/opening-picture.mp4" --audio "$fullBuild/opening-mix.wav" --cues "$fullBuild/opening-cues.json" --out "$fullBuild/opening.mp4"
python build_narration.py --cached --plan narration_plan.json --cache "$fullBuild/takes/tail" --base $baseCut --ffmpeg $env:FFMPEG --out "$fullBuild/narrator.wav" --cues "$fullBuild/cues.json"
python mix_tail.py --principal "$mediaDir/liushui-original.m4a" --comparison "$mediaDir/comparison.m4a" --surf "$mediaDir/surf.wav" --voice "$fullBuild/narrator.wav" --approved-pcm "$fullBuild/opening-mix.wav" --evidence "$fullBuild/peaks.json" --out "$fullBuild/mix.wav" --report "$fullBuild/audio-report.json" --ffmpeg $env:FFMPEG
python render_tail.py --base $baseCut --data "$fullBuild/peaks.json" --cues "$fullBuild/cues.json" --work "$fullBuild/render" --output "$fullBuild/picture.mp4" --jobs 3
python finish_full.py --base $baseCut --prefix "$fullBuild/opening.mp4" --prefix-audio "$fullBuild/opening-mix.wav" --prefix-cues "$fullBuild/opening-cues.json" --picture "$fullBuild/picture.mp4" --audio "$fullBuild/mix.wav" --cues "$fullBuild/cues.json" --work "$fullBuild/finish" --out "$fullBuild/Two_Waters_Full_1080p60.mp4" --srt "$fullBuild/captions.srt"
```

改配音时先编辑对应句组，安装 `edge-tts>=7.3`。在一个新的缓存目录中，前段为 `build_prefix.py` 增加 `--synthesize`，后段运行 `build_narration.py` 时移除 `--cached`。每句英文和其中的汉语使用同一个声音请求。引文里的“汤汤”读 *shāng shāng*；配音计划分别保存合成用字和正式字幕。
