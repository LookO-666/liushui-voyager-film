# Two Waters on the Golden Record · English edition

[下载前两节审片](review.mp4) · [中文版](../review.mp4) · [共同使用的录音及来源](../references.md)

3:35 · 1920×1080 · 60 fps · 48 kHz 立体声。英文旁白使用同一合成声音 `en-US-AndrewMultilingualNeural`。英文字幕在上，中文在下，按实际朗读对齐。23 段配音及逐词时点存放在 [narration/](narration/)，33 组双语字幕见 [cues_en.json](cues_en.json)。

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| 本目录完整审片 `review.mp4` | 10,349,851 | `ce2178de06aa75cf8cd4e188b1b94f4e22b554f00d5d9c2892668351ec5c61b9` |
| 交付给小组的高清母版 | 78,723,848 | `501e17d6335376330adf4c528d9c278f67cbdbacd5132333914b0dfde8af344e` |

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

