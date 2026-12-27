<p align="center"><img src="./whale-bin.png" width="100%" alt="Whale Bin · 小鲸鱼回收站"></p>

<p align="center"><a href="./README.md">简体中文</a> · <b>English</b></p>

<p align="center">
  <a href="./LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2669b5"></a>
  <a href="https://github.com/moka-zhan/dsh-whale-bin/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/moka-zhan/dsh-whale-bin?label=release"></a>
  <a href="https://github.com/moka-zhan/dsh-whale-bin/actions/workflows/compat.yml"><img alt="Compatibility checks" src="https://github.com/moka-zhan/dsh-whale-bin/actions/workflows/compat.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/moka-zhan/dsh-whale-bin/releases"><img alt="Release asset downloads" src="https://img.shields.io/github/downloads/moka-zhan/dsh-whale-bin/total?label=downloads"></a>
  <img alt="Harness 0.3 / 0.4" src="https://img.shields.io/badge/Harness-0.3%20%7C%200.4-118572">
</p>

# Whale Bin · 小鲸鱼回收站

Drag a chat onto the whale. Double-click to find it again.

[Install](#install-from-github) · [Latest release and offline package](https://github.com/moka-zhan/dsh-whale-bin/releases/latest) · [Changelog](./CHANGELOG.md) · [Bugs and ideas](https://github.com/moka-zhan/dsh-whale-bin/issues/new/choose)

Whale Bin adds a local recycle bin to DeepSeek Harness. Browse archived and deleted conversations in one place. This unofficial community plugin targets the default JSONL backend.

> [!IMPORTANT]
> Linked subtasks move with their parent. Permanent deletion cannot be undone in the plugin. Batch operations can partially succeed, so check the results.

## Controls

| Action | Result |
| --- | --- |
| Drag a conversation onto the whale | Move it to local trash. A splash signals success. |
| Double-click the whale | Search archived or deleted chats and restore selected items. A single click does nothing. |
| Select 批量 in the workspace header | Select chats, then click a row’s trash icon to review the list or drag a selected row to the whale. |
| Right-click the whale | Change its size, direction and notifications. Drag the whale to reposition it. |

## Upgrade to v1.1.1

Supports DSH `^0.3.0-rc.4` or `^0.4.0-rc.1`. Restore uses the original workspace ID when saved; legacy entries require a unique directory match. If DSH blocks the old plugin, its updater cannot run. Back up first and [install from GitHub](#install-from-github) using `https://github.com/moka-zhan/dsh-whale-bin#v1.1.1`. Tags do not follow main automatically. Update the plugin before upgrading DSH when possible.

Open the enabled plugin’s details and select **检查更新** beside Uninstall. No market plugin is required. This reads `update.json` directly from GitHub main, including release candidates. For newer versions it resolves the Git commit and checks its manifest, package name, version and package.json hash.

For installations pinned to a full Git commit, compatible hosts can show **立即更新**. Back up first and finish running tasks. The host may remove and reinstall the plugin during the update. Keep Harness open while the whale disappears. Once it returns, restart Harness and verify the version. If unsupported, copy the displayed URL and reinstall manually. GitHub access is required.

## Optional trash cleanup

Double-click the whale and choose **自动清理** on the Trash tab. Cleanup starts **off**. Choose 1–365 days (default 7) and confirm permanent deletion. Each day is 24 hours from the time a chat enters trash. Only newly trashed chats get a deadline. Changing the number does not change existing deadlines. Turning cleanup off cancels all deadlines permanently, even if you enable it again.

The host checks 30 seconds after startup and hourly while running. Due chats and their linked subtasks are permanently deleted without another prompt. Busy hosts may defer cleanup. Archived chats never expire automatically. To move them manually, select them in 已归档 and choose 移入回收站.

## Install from GitHub

1. Back up your Harness data. If you already use a linked copy, see the FAQ before switching.
2. Open **Settings → Plugins → Add Plugin**. Paste the repository URL below and click **Install**.

   ```text
   https://github.com/moka-zhan/dsh-whale-bin
   ```

3. **Quit Harness completely and reopen it.** On Windows, use the tray icon near the clock to exit. Closing the window may leave Harness running.
4. Enable **Whale Bin** in Plugins. Double-click the whale to open the bin. A single click intentionally does nothing.
5. Create a disposable chat. Once it finishes, switch to a new chat and drag the test chat onto the whale. Restart Harness, restore the test chat and check its contents.

## Installation FAQ

**Why does activation fail with `ENOENT` and an old path ending in `index.js`?**

Harness could not find the file at the reported path. After switching from a local link to GitHub, a full restart resolved this on one Windows desktop. The exact cause is unconfirmed. A fresh Windows installation still needs testing.

If the error persists, check the source in Plugins. On a default Windows desktop profile, paste the following into File Explorer and check for `index.js` and `client.js`.

```text
%USERPROFILE%\.dsh\profiles\desktop\node_modules\dsh-session-delete
```

Do not delete your data directory or edit the profile by hand to fix this error. [Report the issue](https://github.com/moka-zhan/dsh-whale-bin/issues/new) with your Harness version, OS, installation source and first error line. Remove personal paths, credentials and chat content.

**How do I switch from a local installation or update a GitHub installation?**

Restore any chats you want to keep and back up the data directory. Uninstall only the old plugin in Plugins, keep your original files, then follow the steps above. Never load both copies together. GitHub commits do not automatically update an installed copy. The local-link updater does not apply to GitHub installations.

**Why is the folder named `dsh-session-delete`?**

This is the internal package name. The GitHub repository is `dsh-whale-bin` and the display name is Whale Bin. Do not rename the installed folder.

## Local installation and updates

1. Exit Harness and back up the full data directory. Extract the source to a permanent location. Keep the internal name `dsh-session-delete` and avoid loading multiple copies.
2. For an existing local link, back up the old plugin and replace its contents with the new source. Do not merge versions. The plugin never updates itself in the background.
3. For a new manual install, preserve existing settings in the test profile’s `package.json`. Add `"dsh-session-delete": "link:C:/Plugins/dsh-whale-bin"` to `dependencies` using your actual path. Append `"dsh-session-delete"` to `dsh.profile.bundles`.
4. Run `pnpm install` in the profile directory and launch that profile. The default directories are `~/.dsh/profiles/web` and `~/.dsh/profiles/desktop`. Stop if the configuration differs.
5. Restore any wanted chats before uninstalling. Restore your previous configuration and plugin files to roll back. The source package does not create backups.

## Why a whale?

When I started learning to code, I wanted to clear out old conversations but could only find the archive button. With help from AI, I built my first plugin. Why not let a little whale swallow a chat and celebrate with a splash?

— Moka Zhan

## Data and limitations

- By default, trash stays in `DSH_HOME/session-delete-trash` indefinitely. Never share logs, credentials or backups.
- Restoring a chat tries to reconnect its workspace. Pins, ordering, archive status, permissions and third-party caches may be lost. Permanent deletion leaves shared attachments, workspace files and other backups intact.
- Only use a trusted local host. If interrupted, stop and preserve both `sessions` and `session-delete-trash`. Compatibility depends on internal host APIs and the sidebar layout.
- Run `npm test` with Node.js 24. Tests use temporary directories.

[Report an issue](https://github.com/moka-zhan/dsh-whale-bin/issues) · [MIT](./LICENSE) · Moka Zhan
