// Build a separate npm distribution without changing existing GitHub installs.
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
const dest = process.argv[2]
if (!dest) throw Error('Pass a new, empty output path')
const read = file => readFileSync(file, 'utf8')
const write = (file, text) => writeFileSync(join(dest, file), text)
const pkg = JSON.parse(read('package.json'))
if (pkg.name !== 'dsh-session-delete') throw Error('Unexpected GitHub package identity')
pkg.name = 'dsh-whale-bin'
delete pkg.private
delete pkg.scripts
pkg.publishConfig = { access: 'public', registry: 'https://registry.npmjs.org/' }
pkg.files = pkg.files.filter(file => file !== 'session-delete.test.mjs')
mkdirSync(dest)
mkdirSync(join(dest, 'locale'))
for (const file of ['LICENSE', 'icon.svg', 'whale.svg', 'locale/en.json', 'locale/zh.json']) {
  copyFileSync(file, join(dest, file))
}
write('package.json', JSON.stringify(pkg, null, 2) + '\n')
// Keep the shared row ID and trash directory; the module must resolve by npm name.
write('cordis.patch.yml', read('cordis.patch.yml').replace('name: dsh-session-delete', 'name: dsh-whale-bin'))
function replaceBlock(text, start, end, replacement) {
  const a = text.indexOf(start), b = text.indexOf(end, a + start.length)
  if (a < 0 || b < 0) throw Error('Review npm adaptation: ' + start)
  return text.slice(0, a) + replacement + text.slice(b)
}
let host = read('index.js').replace("export const name = 'dsh-session-delete'", "export const name = 'dsh-whale-bin'")
host = replaceBlock(host, '  const manifest = await read(raw', '  const a = releaseParts(version)', `  const meta = JSON.parse(await read('https://registry.npmjs.org/dsh-whale-bin/latest', 'npm'))
  if (meta.name !== 'dsh-whale-bin') throw Error('npm 包名不匹配')
  const version = meta.version
`)
host = replaceBlock(host, '  const hash = data?.files', '  return { version, sha, newer }', '').replace('return { version, sha, newer }', 'return { version, newer }')
host = host.replace(/  const raw = 'https:\/\/raw\.githubusercontent\.com\/moka-zhan\/dsh-whale-bin\/'\r?\n/, '')
write('index.js', host)
let client = read('client.js').replaceAll('dsh-session-delete', 'dsh-whale-bin')
client = client.replace("report('GitHub ' + latest.version", "report('npm ' + latest.version")
  .replace("'https://github.com/moka-zhan/dsh-whale-bin#' + latest.sha", "pkgName + '@' + latest.version")
  .replace("b?.update === 'git'", "b?.update === 'npm'")
  .replace('Harness 连接 GitHub 失败', 'Harness 连接 npm 失败')
if (client.includes('latest.sha') || client.includes("update === 'git'") || !client.includes("pkgName + '@'")) throw Error('Review npm updater')
write('client.js', client)
write('README.md', `# 小鲸鱼回收站 · Whale Bin

在 DSH 插件管理中添加 dsh-whale-bin。请先备份数据，并先停用、移除 GitHub 版 dsh-session-delete，两个版本共用回收站，不能同时启用。不要删除回收站数据目录。

双击鲸鱼打开回收站。先用临时对话测试移入、重启和恢复。自动清理默认关闭，启用后到期将永久删除。此版本从 npm 检查更新。

[项目和使用说明](https://github.com/moka-zhan/dsh-whale-bin) · MIT
`)
