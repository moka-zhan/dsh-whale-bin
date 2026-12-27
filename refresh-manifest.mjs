// Run from the repository root after testing and before committing a release.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const read = name => JSON.parse(readFileSync(name, 'utf8'))
const { files } = read('update.json')
for (const file of Object.keys(files)) {
  // The manifest lists text files. Hash GitHub's LF bytes even on Windows.
  files[file] = createHash('sha256').update(readFileSync(file, 'utf8').replace(/\r\n/g, '\n')).digest('hex')
}
writeFileSync('update.json', JSON.stringify({ version: read('package.json').version, files }, null, 2) + '\n')
