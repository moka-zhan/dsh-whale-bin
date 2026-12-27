# 更新日志 · Changelog

## [v1.1.1](https://github.com/moka-zhan/dsh-whale-bin/releases/tag/v1.1.1)

- 支持 DSH `^0.4.0-rc.1`，保留 `^0.3.0-rc.4`。如果旧版已无法启动，请先备份，再用发布页的固定地址安装。
- 保存原工作区 ID，避免同一目录下的多个工作区混淆。老记录只有在目录唯一匹配时才自动关联。
- 统一 Windows 与 GitHub 的文本换行校验，减少更新清单误报。

Adds DSH 0.4 support, restores by workspace ID, and normalizes line endings for update verification.

## [v1.1.0](https://github.com/moka-zhan/dsh-whale-bin/releases/tag/v1.1.0)

- 插件详情页可直接从 GitHub 检查更新，校验提交、包名、版本和清单，不依赖插件市场。
- 提供中英文安装说明及回收、恢复和更新测试。

Checks GitHub updates without the marketplace, verifies the pinned package and includes bilingual installation instructions.
