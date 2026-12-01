# 片尾 10:54–11:10｜涟漪接入金唱片

**[播放全幅去线版（16 秒）](clean-disc.mp4)** · [播放左右同步原声对照](comparison.mp4) · [查看 11:09.4 盘缘局部](rim-detail.jpg)

这是从[连续审片](../../pitch-film.mp4)单独导出的已确认片段，不是新的十二分钟母版。对照视频左侧是原审片、右侧是本次定稿，共用一条音轨；局部图左侧是上一轮仍有细弧的试剪，右侧是去线版。

## 看哪几秒

- **10:54** 从原有的山涧开始。前景水纹接住金光，不再淡回整页图表。
- **11:04** 与[获准构图](approved-frame.png)对齐。两条原始波形、原曲时码和“约 12 秒”仍在左侧，比例不变。右侧只见金色盘纹，还看不到圆心。
- **11:05** 听到“再回到金唱片”才拉远。**11:09.4** 盘面上保留唱片自己的沟槽与边缘，不再叠一条越出盘缘的弧线。

区间是全片 **[10:54, 11:10)**；11:10 开始的海浪不在此片段内。两份视频都是 30 fps、480 帧，原有双语字幕保留。全幅为 1280×720，对照为 1920×656。音轨直接复制原审片的 AAC 包，通过 MP4 编辑列表对齐到 48 kHz 立体声的 768,000 个采样帧，没有重编码或叠加音效。

## 基线与文件校验

基线为 [198b213](https://github.com/LookO-666/liushui-voyager-film/commit/198b21325123de63000dffe459a944e8aca48012)。下载后可按下表核对提交的媒体；在不同 Windows 编码器上重建，MP4 文件不一定逐字节相同。

| 文件 | SHA-256 |
| --- | --- |
| 输入 `pitch-film.mp4` | `59950f355a03e048618b7ed761cdd24d17e22f3130df83e807c23dcccd59480e` |
| `clean-disc.mp4` | `42bfe1ea4c48a1d305ebb68a70fd2a2145f76c365a3fe5dd8ac127e4aa7846d9` |
| `comparison.mp4` | `948fc6d90157c43606bcc772362b7f7c94c7f482fda63e3884454b662aeba464` |

## 从审片重建这 16 秒

在仓库根目录运行。需要 Windows、支持 Media Foundation H.264 写出的 OpenCV、Python 3.11+、NumPy、Pillow，以及系统的微软雅黑和 Consolas 字体。`$work` 请选新的本地目录，勿覆盖仓库交付件。

```powershell
$cut = 'cuts/two-waters-full/en'
$shot = "$cut/reviews/ending-clean-disc"
$work = 'local/ending-clean-disc'
python "$shot/render_review.py" "$cut/pitch-film.mp4" "$shot/approved-frame.png" $work
& "$shot/compact_picture.ps1" "$work/B-picture.mp4" "$work/B-share.mp4" 1280 720 3600000
& "$shot/compact_picture.ps1" "$work/AB-picture.mp4" "$work/AB-share.mp4" 1920 656 4500000
python "$shot/mux_original_audio.py" "$cut/pitch-film.mp4" "$work/B-share.mp4" "$work/clean-disc.mp4"
python "$shot/mux_original_audio.py" "$cut/pitch-film.mp4" "$work/AB-share.mp4" "$work/comparison.mp4"
```

这里没有改动全片渲染入口、连续审片或交付清单。如将此方向用于 1080p60 母版，应按源分辨率重绘并复看 11:10–11:11 的接点：原场景中的 `turnGroove` 在海浪起声后才完全淡出，不能仅把这段 720p 审片贴回去。
