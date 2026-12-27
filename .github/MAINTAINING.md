# 小鲸鱼维护说明

## 桌面版真实存储测试

在 DSH Desktop 的 PowerShell 环境中，从仓库根目录运行以下命令（仅对本次进程设置 Node 模式）。测试使用系统临时目录，不需要提供聊天记录。它验证真实 JSONL 后端，工作区和路由为测试替身，不替代界面验证。

```powershell
$previous = $env:ELECTRON_RUN_AS_NODE
try {
  $env:ELECTRON_RUN_AS_NODE = '1'
  & $env:DSH_NODE_EXECUTABLE .github/storage-smoke.cjs
} finally { $env:ELECTRON_RUN_AS_NODE = $previous }
```

## 发布与维护

发布工作流会从 Git 提交打包 `.tgz` 并生成 `SHA256SUMS`。可在 `.github/releases/vX.Y.Z.md` 提前撰写说明，否则使用 GitHub 自动生成的说明。下载后用 `Get-FileHash .\dsh-whale-bin-1.1.1.tgz -Algorithm SHA256` 与同版校验文件比较。

每天北京时间约 10:19（GitHub 可能延迟），或推送 main、手动运行 **DSH compatibility** 时，比较官方 npm `@deepseek-ai/dsh` 的 `latest` 和 `next`，取较高版本。`.github/dsh-version` 是已审核基线。仅跟踪这两个渠道，不覆盖单独的 alpha 渠道或旧分支补丁。静态检查只核对 5 个包中关键名称是否仍存在，不验证参数、磁盘格式或实际行为。拉取请求仅跑本地测试和清单校验。

1. 在仓库 Settings → Actions → General 允许 GitHub Actions 创建拉取请求（如组织策略允许），并开启 Issues。若不能自动开 PR，从 `compat/dsh-版本号` 手动开。订阅仓库 Issues 和 Actions 失败通知。公开仓库长期没有活动时，定时任务可能被 GitHub 暂停。
2. 出错时查看同版本的 Issue 和 Actions 日志。网络或权限错误不等于不兼容。任务不会自动合并、删除分支或覆盖已关闭的 PR。上游 1.0 或版本格式变化须人工评估。
3. 有新版本时，审核草稿 PR。用隔离的 DSH 配置、新建的临时对话，验证运行中拒绝删除、父子会话回收、重启后恢复、同目录不同工作区的归属、归档、检查更新。不要用真实数据测试。失败就修复再测，不要仅放宽版本范围。由默认 GitHub 令牌创建的 PR 可能不触发第二轮 CI，修改后务必复测。
4. 仅基线变动时无需发版。需要发布时，在合并前同步 `package.json`、`index.js`、`client.js`、测试中的模拟版本和中英文说明。运行 `node --test session-delete.test.mjs` 和 `node refresh-manifest.mjs` 并提交 `update.json`。**插件会直接读取 main 的清单，合并版本变更即对外可见**，必须先审核再合并。需要强制审核时在 GitHub Rulesets 保护 main。
5. 合并后在 Actions → **Publish reviewed GitHub release** → Run workflow，选择 main，输入新的 `vX.Y.Z`。检查通过才创建新标签和 GitHub Release；已有标签不会被移动。如果创建标签成功但 Release 失败，直接在 Releases 页从已有标签创建。此流程不发布 npm 包，也不替用户安装。
