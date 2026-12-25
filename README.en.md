<p align="center"><img src="./whale-bin.png" width="100%" alt="Whale Bin · 鲸鱼回收站"></p>

<p align="center"><a href="./README.md">简体中文</a> · <b>English</b></p>

<p align="center">
  <a href="./LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2669b5"></a>
  <img alt="main 1.0.0-rc.3" src="https://img.shields.io/badge/main-1.0.0--rc.3-2669b5">
  <img alt="Harness 0.3.0-rc.4" src="https://img.shields.io/badge/Harness-0.3.0--rc.4-118572">
</p>

# Drag a chat away. Double-click the whale to find it again.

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

## Installation and first run

Back up your data and use a separate test profile. Try pasting the following URL into **Add Plugin**. Fresh installs from GitHub and Windows desktop compatibility still need verification. Skip this step if you already have a linked installation.

```text
https://github.com/moka-zhan/dsh-whale-bin
```

Create a disposable conversation, wait for it to finish, then move it to trash. Restart Harness and restore the chat. Check its contents before using real data.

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

- Trash stays in `DSH_HOME/session-delete-trash` indefinitely. Never share logs, credentials or backups.
- Restoring a chat tries to reconnect its workspace. Pins, ordering, archive status, permissions and third-party caches may be lost. Permanent deletion leaves shared attachments, workspace files and other backups intact.
- Only use a trusted local host. If interrupted, stop and preserve both `sessions` and `session-delete-trash`. Compatibility depends on internal host APIs and the sidebar layout.
- Run `npm test` with Node.js 24. Tests use temporary directories.

[Report an issue](https://github.com/moka-zhan/dsh-whale-bin/issues) · [MIT](./LICENSE) · Moka Zhan
