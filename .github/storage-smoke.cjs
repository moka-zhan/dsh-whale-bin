// Run in a standalone process with the Desktop app's Node runtime.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { randomUUID } = require('node:crypto')
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'whale-dsh-'))
process.env.DSH_HOME = root
const lib = name => require(path.resolve(process.env.DSH_INSTALL_DIR, '..', name, 'lib/index.js'))
async function run() {
  const { Context } = lib('cordis')
  const { JsonlSessionPersistence } = lib('dsh-session-persistence-jsonl')
  const { SESSION_FORMAT_VERSION: version } = lib('dsh-session')
  const { apply } = require('../index.js')
  const open = () => new JsonlSessionPersistence(new Context(), { root: path.join(root, 'sessions') })
  const store = open()
  const id = randomUUID()
  const header = { id, version, createdAt: Date.now(), isSeeded: false, delegationDepth: 0, cwd: root }
  const h = await store.create(header)
  await h.flush()
  await h.close()
  const file = (await store.stat(id)).location.path
  assert.ok(file.startsWith(root + path.sep))
  const before = fs.readFileSync(file)
  assert.ok(before.length)
  const workspace = {
    id: 'test', sessionIds: [id],
    async detachSession() { this.sessionIds = [] },
    async attachSession(value) { this.sessionIds = [value] },
  }
  const boot = backend => {
    let route
    apply({
      sessionPersistence: backend, agents: new Map(), sessions: { get() {}, list: () => [] },
      workspaceRegistry: { list: () => [workspace], async unpinSession() {}, async unarchiveSession() {} },
      get: () => ({ table: { delete: async () => {} } }), waterfall: async () => [], emit() {},
      effect: f => f(), connection: { fetch: { register: r => (route = r) } },
    })
    return async payload => {
      const result = await (await route.fetch({ json: async () => payload })).json()
      assert.ok(result.ok, JSON.stringify(result))
      return result.value
    }
  }
  const { key } = await boot(store)({ sessionId: id, title: 'Temporary smoke test' })
  assert.equal(fs.existsSync(file), false)
  assert.deepEqual(workspace.sessionIds, [])
  const restarted = boot(open())
  assert.equal((await restarted({ action: 'list' }))[0].key, key)
  await restarted({ action: 'restore', key })
  assert.deepEqual(workspace.sessionIds, [id])
  assert.deepEqual(fs.readFileSync(file), before)
  assert.equal((await open().stat(id)).header.id, id)
  console.log('PASS real DSH JSONL: create, trash, reopen, restore, byte comparison')
}
run().finally(() => {
  if (path.dirname(root) === os.tmpdir() && path.basename(root).startsWith('whale-dsh-'))
    fs.rmSync(root, { recursive: true, force: true })
}).then(() => process.exit(0), error => { console.error(error); process.exit(1) })
