# 成片微调与 Git 协作

项目负责人已经独立完成 12 分钟正片并维护课堂母版。其他组员可提出审片意见、核对出处，或认领一处细节修正。每一项都用当前 `main` 和全片时码定位。[观看全片及分节](../cuts/two-waters-full/en/README.md)

## 从一个可复现的问题开始

记下所看的提交、全片时间、实际听见或看见的现象，以及希望达到的效果。涉及音乐时区分成片时码与原录音时码。已有相关 Issue 或 PR 就在原处补充。只有意见时，留下可定位的反馈就足够了。片尾及课程个人报告按实际贡献记录，可引用本人提交的反馈、依据或 PR。

## 为本项修改建分支

先看工作区和[开放的 PR](https://github.com/LookO-666/liushui-voyager-film/pulls)。同一时间段或同一共享文件已有改动时，先在原 PR 协调。下面以调整引文字幕的出现时间为例，在干净的工作区执行。

```sh
git status --short --branch
git fetch origin
git switch --no-track -c polish/quote-caption-timing origin/main
git rev-parse --short HEAD
```

最后一条输出就是本轮基线。若当前目录有其他人或另一个 agent 的改动，保留原工作区，改用下面的命令从同一基线建立独立目录，再进入新目录工作。

```sh
git worktree add --no-track -b polish/quote-caption-timing ../two-waters-caption-fix origin/main
cd ../two-waters-caption-fix
```

## 提交与审片

- 在[全片制作入口](../cuts/two-waters-full/en/README.md)找到源文件。字幕时序要核对实际烧入画面的字幕，配音要连听前后句，画面要检查修改点前后的衔接。仅修改文字说明时核对文字和链接即可。
- 用 `git diff` 检查工作区，使用 `git add -- 文件路径` 逐项暂存，再用 `git diff --cached` 核对。提交信息写清改了什么，例如 `git commit -m "Align the quotation subtitle with the spoken phrase"`。只推当前工作分支，例如 `git push -u origin polish/quote-caption-timing`。
- PR 目标分支为 `main`，附上基线、时间码、改动前后和验证结果。有独立样片或对比截图时给出与本次提交对应的预览。试剪、原始录音、课件和缓存留在约定的本地或组内共享位置。合并和课堂母版发布由项目负责人处理。
- 评审期间继续向原分支追加提交。若 `main` 更新，可在自己的干净分支中运行 `git fetch origin` 和 `git merge origin/main`，再验证受影响的片段。两人同时改到字幕、时间轴或同一段视频时，对照双方意图后合并源码并按需重新导出，避免直接选择一方的整份文件。
- 已合入的改动需要撤回时，从最新 `origin/main` 另开修复分支，对目标提交做 `git revert` 并提 PR。共享分支的提交历史保留，便于任何组员找回之前的课堂版本。

[Agent 工作约定](../AGENTS.md) · [成片微调 Issue 模板](../.github/ISSUE_TEMPLATE/scene.md) · [PR 模板](../.github/PULL_REQUEST_TEMPLATE.md)
