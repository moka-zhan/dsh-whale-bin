<p align="center"><img src="./whale-bin.png" width="100%" alt="Whale Bin · 鲸鱼回收站"></p>

<p align="center"><b>简体中文</b>　·　<a href="./README.en.md">English</a></p>

<p align="center">
  <a href="./LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2669b5"></a>
  <img alt="main 1.1.0-rc.1" src="https://img.shields.io/badge/main-1.1.0--rc.1-2669b5">
  <img alt="Harness 0.3.0-rc.4" src="https://img.shields.io/badge/Harness-0.3.0--rc.4-118572">
</p>

# 把对话拖给鲸鱼，想找回时双击它。

鲸鱼回收站为 DeepSeek Harness 添加了一个本地回收站。双击小鲸鱼，就能在同一个窗口里管理已归档和已删除的对话。这是一个非官方社区插件，适用于默认 JSONL 存储。

> [!IMPORTANT]
> 父对话和关联子任务会一起移入回收站。永久删除后无法通过插件恢复。批量操作可能只完成一部分，请核对结果。

## 使用

| 操作 | 结果 |
| --- | --- |
| 拖一条对话到鲸鱼上 | 直接移入回收站，成功后喷水 |
| 点击工作区旁的「批量」 | 勾选多条后拖动选中项，或点任意行尾垃圾桶核对清单 |
| 双击鲸鱼 | 查看已归档和回收站，支持搜索、恢复和永久删除 |
| 右键鲸鱼 | 调整朝向、56–280 像素大小和成功提醒 |
| 拖动鲸鱼 | 移动位置，单击不会打开面板 |

**删除父对话会同时处理关联子任务。** 批量操作逐条执行，可能只有部分成功。永久删除无法通过插件撤销。归档中的永久删除先移入回收站，再清除对应记录。

## 可选的自动清理

双击鲸鱼，在「回收站」右上角点击「自动清理」。**默认关闭**，可输入 1–365 天，预填 7 天。勾选并确认后，只有新移入的对话开始计时，按移入时间起算，每天 24 小时。修改天数不会改变已有期限。关闭会取消所有倒计时，再开启也不会追溯。

插件启动约 30 秒后检查一次，运行期间每小时检查一次。到期的对话及关联子任务将永久删除，不再逐条询问。宿主忙碌时可能顺延。归档不会自动清理，需在「已归档」勾选后手动点击「移入回收站」。

## 从 GitHub 安装

1. 先备份 Harness 数据。已装过本地链接版的用户，请先看下面的「如何切换来源」。
2. 打开 **设置 → 插件 → 添加插件**，粘贴下面的仓库地址，点击「安装」。

   ```text
   https://github.com/moka-zhan/dsh-whale-bin
   ```

3. **完全退出 Harness，再重新打开。** Windows 用户请点右下角时钟旁的「∧」，右键 Harness 图标，选择「退出」。只关窗口可能仍在后台运行。
4. 在插件管理页启用「鲸鱼回收站」。**双击鲸鱼**打开回收站，单击不会弹窗。
5. 新建一条临时对话，等任务结束后切到新对话。把临时对话拖给鲸鱼，重启 Harness，再双击鲸鱼恢复这条对话，检查内容是否完整。

## 安装常见问题

**启用失败，提示 `ENOENT`，还指向旧目录的 `index.js`，怎么办？**

这表示 Harness 在报错路径里找不到文件。我们在一台 Windows 电脑上从本地链接切换到 GitHub 后遇到过，完全退出并重启后恢复正常。具体原因尚未确认，全新 Windows 环境仍待验证。

如果重启后仍失败，先在插件管理页核对安装来源。使用默认 Windows 桌面配置时，可以把下方路径粘贴到文件资源管理器地址栏，查看是否有 `index.js` 和 `client.js`。

```text
%USERPROFILE%\.dsh\profiles\desktop\node_modules\dsh-session-delete
```

请勿删除数据目录或手改配置来排错。可以[提交问题](https://github.com/moka-zhan/dsh-whale-bin/issues/new)，附上系统、Harness 版本、安装来源和第一行报错。请遮住个人路径、凭据和对话内容。

**如何切换来源或更新 GitHub 安装版？**

先恢复想保留的对话并备份数据，在插件管理页只卸载旧插件，保留本地源码和备份，再按上面的步骤安装。不要同时加载两个版本。GitHub 上的新提交不会自动同步到已安装的副本。切换到 GitHub 来源后，请停用原来的本地链接升级脚本。

**为什么目录名和仓库名不一样？**

`dsh-session-delete` 是内部包名，`dsh-whale-bin` 是 GitHub 仓库名，插件管理页显示「鲸鱼回收站」。无需改名。

## 更新

本项目由 Moka Zhan 维护。GitHub 的 main 分支提供当前源码，Releases 保留各次发布的快照。插件管理页显示「鲸鱼回收站 / Whale Bin」，内部包名沿用 dsh-session-delete，避免与本地安装冲突。请勿同时安装两个版本。

更新前退出 Harness 并备份数据。使用本地链接的用户可以替换原链接目标内的插件文件，再重启 Harness。插件本身不会后台下载代码。回收站与鲸鱼偏好沿用原数据位置。

## 本地加载

请先退出 Harness 并私下备份整个数据目录。先用临时配置和虚构对话试用。此源码包不自动备份，也不包含针对个人电脑路径的升级程序。

1. 将源码解压到固定目录，找到包含 package.json 的文件夹。保留内部包名 dsh-session-delete，避免与旧版本重复加载。
2. 已有本地链接的用户可以保留旧目录副本，将源码放在原链接指向的位置。不要合并两个版本。
3. 首次手动接入时，在测试配置的 package.json 中保留原有字段，向 dependencies 添加 "dsh-session-delete": "link:C:/Plugins/dsh-whale-bin"，路径改为实际目录。将 "dsh-session-delete" 添加到 dsh.profile.bundles 数组末尾。
4. 在该配置目录运行 pnpm install，然后启动对应配置。隔离测试使用 web 配置，默认位置为 ~/.dsh/profiles/web。桌面配置通常为 ~/.dsh/profiles/desktop。若配置结构不同请停止，勿覆盖配置。
5. 新建临时对话，等任务结束后移入、重启、恢复并核对内容。卸载前先恢复需要保留的记录，再还原配置和旧插件。

## 为什么是一只鲸鱼？

刚学编程时，我想清理用完的对话，却只找到了归档按钮。后来在 AI 的帮助下，我做出了自己的第一个插件。

既然要把对话拖走，为什么不让小鲸鱼一口吞掉，再喷朵水花呢？

—— Moka Zhan

## 数据与限制

- 回收站位于 DSH_HOME 下的 session-delete-trash，默认 ~/.dsh/session-delete-trash。默认不会定时清空。不要分享日志、备份、凭据或整个数据目录。
- 恢复会尝试重新关联原工作目录。置顶、排序、归档状态、第三方缓存和授权可能丢失。共享附件、工作区文件及其他备份不会随永久删除一起清除。
- 仅在可信本机运行。依赖宿主内部接口和侧栏结构。发生中断时停止重试，保留 sessions 和 session-delete-trash 的副本。
- 使用 Node.js 24 执行 npm test。测试使用临时目录。

[反馈问题](https://github.com/moka-zhan/dsh-whale-bin/issues) · [MIT](./LICENSE) · Moka Zhan
