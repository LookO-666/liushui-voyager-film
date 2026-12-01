# Two Waters on the Golden Record · 金唱片上的两种水

UCUG 2500 *Music of China*，全片 12:00。六节的英文叙述、中文人名与引文由同一声线讲述。

**[观看本版完整成片（12 分钟，720p）](pitch-film.mp4)** · [两处“危舟”镜头（28 秒，全幅原声）](grip-free-boat.mp4) · [船舷与听琴节选（40 秒）](pitch-preview.mp4)

[10:54–11:10 片尾定稿节选：涟漪接入金唱片](reviews/ending-clean-disc/README.md) · [全幅原声](reviews/ending-clean-disc/clean-disc.mp4) · [左右同步对照](reviews/ending-clean-disc/comparison.mp4)。此节选单独交付，尚未替换上方的十二分钟成片。

[PR #15 彩绘人物与三维场景](https://github.com/LookO-666/liushui-voyager-film/pull/15) · [该版完整审片](painted-film.mp4) · [该版同镜头对照](painted-comparison.mp4)

[PR #14 完整底片](https://github.com/LookO-666/liushui-voyager-film/releases/download/review-three-scene-focus-3109dbe/two-waters-three-scene-focus.mp4) · [PR #13 剪影底片](https://github.com/LookO-666/liushui-voyager-film/releases/download/review-gold-silhouettes-1468672/two-waters-gold-silhouettes.mp4) · [底片的 17 秒预览](https://github.com/LookO-666/liushui-voyager-film/releases/download/review-gold-silhouettes-1468672/silhouette-scenes.mp4)

[此前的金线字幕版](https://github.com/LookO-666/liushui-voyager-film/releases/download/review-pr11-gold-cfc945f/two-waters-pr11-gold.mp4) · [金线字幕 ASS](captions-gold.ass) · [中英双语字幕 SRT](captions.srt)

[PR #11 原始审片](review.mp4)采用 960×540、24 fps。下表和 [1080p60 顺序播放清单](review-1080.m3u)收录该版原始分节，供组员与金线字幕版对照。

| 成片位置 | 内容 | 1080p60 审片 |
| --- | --- | --- |
| 0:00–3:35 | 听海浪与古琴，再分辨泛音、滚拂和交接的余响 | [第一、二节](chapters/01-02-listening.mp4) |
| 3:35–5:55 | 从伯牙、钟子期的故事追到明清琴谱和近代录音 | [第三节](chapters/03-score.mp4) |
| 5:55–8:00 | 疏密变化与“宛然坐危舟”的听者位置 | [第四节](chapters/04-boat.mp4) |
| 8:00–10:00 | 把剪点提前十二秒，再听同一段安静的琴声 | [第五节](chapters/05-edit.mp4) |
| 10:00–12:00 | 第八段末的短暂回返，与金唱片上两种“水”的收束 | [第六节及片尾](chapters/06-return.mp4) |

本版课堂母版为 1920×1080、60 fps、48 kHz 立体声。仓库中的连续审片为 1280×720、30 fps，两份节选为 1920×1080。[交付清单](delivery.json)

## 船中视角与听琴画面

05:55 起的“危舟”远景里，乘客坐在舷板后方。06:04–06:18 镜头切到船舷，浪头逼近船旁，木舷与远山的相对运动使人感到颠簸。07:36–07:50 再次从船里望出去，江面逐渐平静。两次近景都已移除握舷的手，古琴演奏与教学中的按弦、拨弦和滑音示范沿用原版。[船中镜头](boat-story.mjs)

听琴图从左向右读。金色水脊的位置取自古琴录音的基频，音越高，水脊越高，两个演奏版本使用相同的对数音高刻度。流水的粗细随响度变化。画面底部，低频（38–180 Hz）撑起水体，中频（180–700 Hz）带动交错水纹，高频（700–5500 Hz）化成浪花。滚拂时多弦同时发声，测不出清楚的单音就收起金色水脊，仍能看见三个频段的强弱变化。[流水绘制](pitch-river.mjs) · [水纹数据](pitch-tracks.json)

01:44 的滚拂特写把时间轴放大到八秒。水纹向左流过，露出的新水面就是此刻听到的拨弦。第五节 08:15–08:35 与 09:02–09:22 对应课堂比较录音的同一段（06:40.900–07:00.900）。两次都按原曲时点取样，因此同一音落在水流上的起伏一致。提审片意见时，用上述全片时码标明指的是哪一次播放。[剪辑表](music_plan.json) · [画面与原曲的对时](pitch-playback.mjs)

### 重建本版

已有 PR #16 首版（`9bf41b4`）的 1080p60 母版时，运行下列命令。脚本按输入文件的 SHA-256（`3cebbd9b94d3708ae3c502cb80f61d63432c4d411da1178aac4ce517d11578f7`）选择 05:54–06:18 与 07:36–07:50 两个关键帧区间，第一处包括 05:55 入场的远景。合成后逐包核对原音轨和区间外的视频。[首版提交](https://github.com/LookO-666/liushui-voyager-film/commit/9bf41b446880a15a0dfae92b8af1b0fda9be4aaa)

```powershell
$env:FFMPEG = (Get-Command ffmpeg).Source
python finish_pitch.py two-waters-pitch-river.mp4 two-waters-boat-1080p60.mp4 --work ../../../local/boat-render
```

从彩绘三维版重建音高流水和本轮船中镜头时，输入使用 PR #15 的 1080p60 母版 `two-waters-cinematic-3d.mp4`（SHA-256 `a3e3b9ba7c26698a8ca7eeac30c8341011a05901d9920343fa1eb2805ad89307`）。可从上一版工程取得该文件，或在独立的 `2aff86c` 工作树中按该提交的说明从 PR #14 底片重建。将生成的母版交给当前版本的脚本。运行环境沿用 Python 3.11+、支持 WebGL 的 Chromium、支持 libass 和 h264_nvenc 的 FFmpeg，以及 Segoe UI Semibold、Microsoft YaHei 字体。[PR #15 重建说明](https://github.com/LookO-666/liushui-voyager-film/blob/2aff86c5070c891b246bbc00641d4b7064a92df0/cuts/two-waters-full/en/README.md#重建彩绘人物与三维场景版) · [本版合片脚本](finish_pitch.py)

```powershell
$env:FFMPEG = (Get-Command ffmpeg).Source
python finish_pitch.py two-waters-cinematic-3d.mp4 two-waters-pitch-1080p60.mp4 --work ../../../local/pitch-render
```

仓库已含两份录音的全长分析结果。若要重新测量，将工程原始主录音及课堂比较录音放入下列位置，再执行下面的命令。脚本先核对两份原始文件的 SHA-256，再每隔 0.05 秒分析一个以该时点为中心的 0.1 秒窗口。`hz` 为零表示未检测到可信的单音。`level` 与 `low`、`mid`、`high` 共用一套响度标度。[音高分析脚本](build_pitch.py) · [音源校验值](music_plan.json)

```powershell
python -m pip install numpy scipy praat-parselmouth==0.4.7
$mediaDir = "../../../local/sections-01-02"
python build_pitch.py --principal "$mediaDir/liushui-original.m4a" --comparison "$mediaDir/comparison.m4a" --out pitch-tracks.json
```

## PR #15 彩绘人物与三维场景版

在 `2aff86c` 版本中，以 PR #14 已发布的连续成片为底片。七组局部画面沿用原剪点和同一份金线字幕，整条 AAC 音轨直接复制。运行以下命令需要 Python 3.11+、支持 WebGL 的 Chromium、支持 libass 和 h264_nvenc 的 FFmpeg，以及 Segoe UI Semibold 和 Microsoft YaHei 字体。Three.js 0.160.1 与 MIT 许可证随工程提供，渲染时可离线工作。

```powershell
python finish_painted.py two-waters-three-scene-focus.mp4 two-waters-cinematic-3d.mp4 --work ../../../local/painted-render
```

角色造型参照剪影处理之前的版本。伯牙在拨弦落点后切到子期，目光先于头部转动。古琴的琴体和弦、伯牙特写中的分节手指、拓印工具、金唱片、旅行者号、木船和河中岩石使用真实三维网格。伯牙心中的河流和片尾“余波”共用一个河谷和同一块前景石。沿河掠过的光、木面受压时的遮挡以及衣袖跟随手腕的迟滞，分别在邻近画帧中检查。制作参考了 Papermotion 的关节与接触方法、PDoomVideo 的逐镜时间控制，以及 Three.js 的色阶着色示例。[Papermotion 实作笔记](https://github.com/francozanardi/papermotion/blob/main/docs/field-notes.md) · [PDoomVideo 动画指南](https://github.com/JohnHeibel/PDoomVideo/blob/main/ANIMATION_GUIDE.md) · [Three.js 官方例程](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_materials_toon.html)

## 供组员和制作助手使用

look 独立完成了全片。组员和制作助手目前按成片时码提交细节微调，使用独立分支和 PR 交给 look 审阅、合并。[协作流程](../../../docs/team-workflow.md) · [Agent 工作约定](../../../AGENTS.md)

[中文工作脚本](storyboard-zh.md)收录六节分镜和聆听问题。跨语言的句子整句合成，中文姓名、引文和前后的英语共享一次朗读的气口。六节采用同一位多语讲述者 `en-US-BrianMultilingualNeural`。[第三至六节的配音计划](narration_plan.json)列出分句、台词和双语译文，[声音时间表](narration_cues.json)给出实际入片时码。完整影片以 0:00 为起点，第三至六节的工作母带从 3:35 起算。早先独立审定的[前两节样片](../../two-waters-01-02/en/README.md)仍可在原目录查阅。

| 要修改的内容 | 对应文件 |
| --- | --- |
| 历史叙述、题名及引文 | [伯牙与钟子期](boya-story.mjs) · [两部琴谱](score-story.mjs) · [管平湖与金唱片](record-story.mjs) · [张孔山与管平湖镜头的按弦、拨弦手势](performance-hands.mjs) · [实录与目录](history.mjs) · [出处](history_sources.md) |
| 景与情、剪点对照 | [听辨画面](listening.mjs) · [“危舟”的两次船中视角](boat-story.mjs) · [录音与原曲时点](music_plan.json) |
| 听琴时的音高与分频水纹 | [两份原始录音的分析](build_pitch.py) · [测量结果](pitch-tracks.json) · [源时间取样](pitch-playback.mjs) · [水面的绘制](pitch-river.mjs) |
| 滚拂回返、金唱片与片尾 | [回返与片尾](closing.mjs) · [“余波”回闪](ripple-story.mjs) |
| 前两节的声音、指法和标题 | [台词与琴尾淡出](opening/prefix_changes.json) · [实际字幕时点](opening/cues.json) · [声音重建](opening/build_prefix.py) · [急流、双手与听辨提问的画面](opening/listening-picture.mjs) |
| 后四节的旁白、字幕与琴声时点 | [逐句计划](narration_plan.json) · [实际时点](narration_cues.json) · [历史动画的动作拟音](history_sound.py) · [实录波形](music_evidence.json) |
| 全片旁白的表演与录音 | [59 句朗读指令](voice-direction.json) · [本版原始录音、入片 WAV 与逐词时点](directed-narration.zip) · [整句录音](record_directed.py) · [重音与字幕对时](prepare_directed.py) · [混音](mix_directed.py) |
| 字体、空间、色彩与画面内的语言主次 | [初版拍板的字体规范](../../two-waters-01-02/en/README.md#画面内的中英文字) |

片头和片尾的海浪使用 NASA 的同一段声音。第五节另用小组的课堂比较录音，演奏者待考；两次试听的末二十秒在混音的 PCM 中逐样本相同。每项素材的来源、时间、SHA-256 与增益见[音乐剪辑表](music_plan.json)。[NASA 唱片目录](https://science.nasa.gov/mission/voyager/golden-record-contents/sounds/) · [NASA 海浪来源](https://soundcloud.com/nasa/wind-rain-surf)

## 旁白的读法

[62 秒同响度对照](narration-comparison.mp4)摘取开场、伯牙、剪点实验和片尾四处。每处先听原版，再听新版。

开场问句把重音放在 *else*，邀请听众找出海浪和琴声之间的关系。03:35 伯牙和钟子期一拨一听，两个动作各有落点。09:30 第一次 *quiet* 描述安静的声音，第二次让 *growing* 承担转折。11:34 的问句在 *which note* 稍停，留给观众自己回答。逐句指令中的 `text` 保留实际发音用字，`focus` 提示重音，`landing` 指示句尾如何收住或留有余意。这套读法参考了广播教学中按意思分句、让关键词承担重音和把听众带入下一段原声的方法。[伯克利新闻学院配音示范](https://multimedia.journalism.berkeley.edu/tutorials/standups/) · [BBC Academy 声音教练讲稿](https://downloads.bbc.co.uk/academy/academyfiles/Presenting_Finding_Your_Voice_BBC_Academy_Podcast_Transcript__201016.pdf)

## 重建 PR #11 原始成片

有关下列历史版本，请切换到对应 PR 的提交再运行其命令。PR #11 的提交为 `1a1912a`，PR #14 的提交为 `06edc2b`。

在本目录执行下列 PowerShell 命令。需要 Python、NumPy、SciPy、Pillow、Chromium 和含 libass 的 FFmpeg。将 FFmpeg 加入 PATH，或将其绝对路径填入 `FFMPEG`。排版使用 Segoe UI Semibold 和 Microsoft YaHei。其它系统可给 `finish_full.py` 指定等效字体文件及字体名。

按[前两节工程](../../two-waters-01-02/en/README.md#重建)准备主录音 `liushui-original.m4a` 和七秒海浪 `surf.wav`，另将课堂比较录音放到 `local/sections-01-02/comparison.m4a`。录音身份由[音乐剪辑表](music_plan.json)中的 SHA-256 确定。本版逐句 WAV 已收录在仓库中，可以离线混音。复刻交付音轨时直接使用包里的 WAV。若从原始 MP3 重新运行 Praat，清辅音等无声带振动的部分可能出现细微采样差异。

```powershell
$baseCut = "../../two-waters-01-02"
$mediaDir = "../../../local/sections-01-02"
$fullBuild = "../../../local/full-film"
$env:FFMPEG = (Get-Command ffmpeg).Source
New-Item -ItemType Directory -Force $fullBuild | Out-Null
python -m pip install numpy scipy Pillow
python -m zipfile -e directed-narration.zip "$fullBuild/directed"
python mix_directed.py --takes "$fullBuild/directed/final" --principal "$mediaDir/liushui-original.m4a" --comparison "$mediaDir/comparison.m4a" --surf "$mediaDir/surf.wav" --out-dir "$fullBuild/audio" --ffmpeg $env:FFMPEG
python "$baseCut/en/render_english.py" --base $baseCut --full-cut --cues opening/cues.json --scratch "$fullBuild/opening-render" --output "$fullBuild/opening-picture.mp4"
python "$baseCut/en/finish_english.py" --picture "$fullBuild/opening-picture.mp4" --audio "$fullBuild/audio/opening-mix.wav" --cues opening/cues.json --caption-layout film --out "$fullBuild/opening.mp4"
python render_tail.py --base $baseCut --data music_evidence.json --cues narration_cues.json --work "$fullBuild/render" --output "$fullBuild/picture.mp4" --jobs 3
python finish_full.py --base $baseCut --prefix "$fullBuild/opening.mp4" --prefix-audio "$fullBuild/audio/opening-mix.wav" --prefix-cues opening/cues.json --picture "$fullBuild/picture.mp4" --audio "$fullBuild/audio/tail-mix.wav" --cues narration_cues.json --work "$fullBuild/finish" --out "$fullBuild/Two_Waters_Full_1080p60.mp4" --srt "$fullBuild/captions.srt"
```

调整某一句的读法时，先编辑 `voice-direction.json`。修改合成文字、整句语速或音高需要联网重录对应句子。仅调整重音或句尾可直接使用包里的 `raw/` 原声。以下示例重录 09:30 的两句对照，再按现行字幕时间重建全套干声。古引文中的“汤汤”仍读 *shāng shāng*。

```powershell
python -m pip install edge-tts==7.3.1 praat-parselmouth==0.4.7
python record_directed.py --out "$fullBuild/directed/raw" --only tail/quiet
python prepare_directed.py --raw "$fullBuild/directed/raw" --out "$fullBuild/directed/final" --ffmpeg $env:FFMPEG
```

`final/directed-words.json` 使用全片绝对秒数记录本版入片逐词时间，`prefix/` 对应前两节，`tail/` 对应后四节。较早版本的录音保存在 [narration-takes.zip](narration-takes.zip)。

## PR #11 金线字幕与转场版

此版从 [PR #11 的旁白精修版](https://github.com/LookO-666/liushui-voyager-film/pull/11) 派生，底片提交为 `1a1912a`。95 组字幕沿用该版的台词和时码，英文在上、中文在下，两种文字都排在铜金色竖线右侧。03:35 的波形轴接入伯牙的琴弦，10:00 的金线从第五章接入第六章。

金线字幕版 MP4 共 43,200 帧，文件大小为 708,610,384 字节，SHA-256 为 `4e77a47d69408fb101c793dd47ef38a175102208ab944d9d29a18f7d5ad6176e`。成片中的 33,751 个 AAC 音频包及解码后的完整音频均与 PR #11 原始审片相同。

在本目录执行下列命令。用上文的 `render_english.py --full-cut` 和 `render_tail.py` 生成 `opening-picture.mp4` 与 `picture.mp4`，分别为 215 秒和 505 秒的无字幕画面。声音和六章标记直接取自本目录中 PR #11 的连续审片。该审片的 SHA-256 为 `5850bcbac5e735aabb20f2e4e319b6cf00e36e27b1d5a23f88a08b2df68da00f`。

```powershell
$originalReview = (Resolve-Path ./review.mp4).Path
python finish_full.py --captions-only --work "$fullBuild/titles" --full-ass "$fullBuild/pr11-gold.ass" --srt "$fullBuild/pr11-gold.srt"
Push-Location $fullBuild
@('ffconcat version 1.0', 'file opening-picture.mp4', 'duration 215', 'file picture.mp4', 'duration 505') | Set-Content -Encoding ascii clean.ffconcat
& $env:FFMPEG -copyts -f concat -safe 0 -i clean.ffconcat -i $originalReview `
    -map 0:v:0 -map 1:a:0 -map_chapters 1 -map_metadata 1 -map_metadata:s:a:0 1:s:a:0 `
    -vf "settb=1/60000,setpts=N*1000,ass=pr11-gold.ass" -fps_mode passthrough `
    -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -video_track_timescale 60000 `
    -c:a copy -avoid_negative_ts disabled -movflags +faststart two-waters-pr11-gold.mp4
Pop-Location
```

## 古琴演示淡出版

以 [PR #12 的金线字幕成片](https://github.com/LookO-666/liushui-voyager-film/releases/tag/review-pr11-gold-cfc945f) 为输入，在下列十二段古琴演示末尾逐渐收声。短句 A 的淡出为 0.30 秒，短句 B 和连奏结尾同为 0.50 秒。第五章的两次试听在相同的原曲位置使用同一条 0.75 秒曲线。

| 演示 | 全片收尾时码 |
| --- | --- |
| 泛音、滚拂、短句 A、短句 B、连奏、章末 | 01:30、02:14、02:59.320、03:03.990、03:11.010、03:35 |
| 琴谱示范、危舟试听、两次课堂对照、滚拂回返、琴声回答 | 05:25、07:20、08:35、09:22、10:46、11:28.100 |

下载金线字幕版 MP4 后，在本目录运行 `python fade_listening.py two-waters-pr11-gold.mp4 two-waters-pr12-fades.mp4`。输出沿用原片的视频、章节和英文旁白。

淡出版的 SHA-256 为 `e3ebf6645906ee00dfd34b8f1e6ac4d4550efbc89a4a0771ef2dbb1bd0eb2d34`。已核对全部 43,200 帧画面与六章时码，并逐样本核对 59 句旁白、海浪、片尾自然余韵和十二处收尾以外的音频。

## 管平湖演奏镜头修订

05:25.550–05:35.700 的中景让观众同时看见演奏者的目光和双手。右手在岳山附近轻拨，左手按弦后稍作移位。姿态参照故宫博物院刊物所载的管平湖抚琴照片。[第三节史料说明](history_sources.md)

在本目录执行以下两步可将新镜头接回上面的淡出版。局部导出使用支持 `h264_nvenc` 和 `libass` 的 FFmpeg，并在写入成片前核对音轨、章节和画面时码。

```powershell
python render_tail.py --start 325 --end 336 --work "$fullBuild/guan-render" --output "$fullBuild/guan-picture.mp4"
python replace_performance.py two-waters-pr12-fades.mp4 "$fullBuild/guan-picture.mp4" two-waters-natural-performance.mp4
```

## 人物剪影版

以管平湖演奏镜头修订版为底片。伯牙和钟子期、张孔山、管平湖、舟中乘客，以及滑音、拓印和抓握船舷的手部特写都使用墨黑实形，朝向光源的一侧带暖金边光。琴弦、谱面、船舷和技法指示单独绘制，手指越过器物的部分置于前景。

若需重建上一节的底片，请在 `ccf69b4` 版本运行其命令。随后在 PR #13 的 `05fbdab` 版本执行以下命令。程序按原片关键帧切出六段画面，使用同一份金线字幕，并在导出前逐包核对完整音轨和其余画面。

```powershell
python finish_silhouettes.py two-waters-natural-performance.mp4 two-waters-gold-silhouettes.mp4 --work "$fullBuild/silhouettes"
```

## 三处镜头节奏修订

从 [PR #13 的剪影版完整成片](https://github.com/LookO-666/liushui-voyager-film/releases/download/review-gold-silhouettes-1468672/two-waters-gold-silhouettes.mp4) 重建本版。02:44 的滑音示范先拨第四弦，亮点随后跟随左指滑行，最后再合看两手。03:37.683 的拨弦接原琴声，03:38.683 随 “Across from him” 切到钟子期。05:25.550–05:35.700 固定中景演示管平湖拨、按、滑、停的动作，保留资料馆旁白及句后的安静。

```powershell
python finish_silhouettes.py two-waters-gold-silhouettes.mp4 two-waters-three-scene-focus.mp4 --work "$fullBuild/three-scene-focus"
```
