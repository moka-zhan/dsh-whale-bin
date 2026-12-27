import test from 'node:test'
import assert from 'node:assert/strict'
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  existsSync,
  readdirSync,
  readFileSync,
  symlinkSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from './index.js'

// 仅使用临时目录和模拟宿主，不连接真实 DSH。将此文件放在 index.js 旁，运行 node --test session-delete.test.mjs。
async function scenario(t, mode) {
  const base = mkdtempSync(join(tmpdir(), 'dsh-test-'))
  const prev = process.env.DSH_HOME
  process.env.DSH_HOME = base
  t.after(() => {
    if (prev === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prev
    rmSync(base, { recursive: true, force: true })
  })
  const store = new Map(),
    events = []
  for (const id of ['parent', 'child', 'fork']) {
    const dir = join(base, 'sessions', id)
    mkdirSync(dir, { recursive: true })
    const file = join(dir, 'session.jsonl')
    const header =
      id === 'parent' ? { id } : { id, origin: id === 'child' ? 'subagent' : 'fork', parentSession: 'parent' }
    writeFileSync(file, JSON.stringify(header) + '\n')
    store.set(id, {
      header,
      location: { kind: mode === 'unsupported' && id === 'parent' ? 'other' : 'jsonl', path: file },
    })
  }
  const parent = store.get('parent')
  const child = store.get('child')
  const extra = join(base, 'sessions', 'parent', 'keep.txt')
  if (mode === 'extra') writeFileSync(extra, 'keep')
  if (mode === 'outside') {
    const other = join(base, 'other', 'parent')
    mkdirSync(other, { recursive: true })
    parent.location.path = join(other, 'session.jsonl')
    writeFileSync(parent.location.path, 'keep')
  }
  if (mode === 'link') {
    const dir = join(base, 'sessions', 'parent')
    const other = join(base, 'other')
    mkdirSync(other)
    writeFileSync(join(other, 'session.jsonl'), 'keep')
    rmSync(dir, { recursive: true })
    symlinkSync(other, dir, 'junction')
  }
  let route,
    reads = 0,
    probes = 0,
    lists = 0
  const exists = (id) => existsSync(store.get(id).location.path)
  apply({
    effect: (f) => f(),
    connection: {
      fetch: {
        register: (r) => {
          route = r
        },
      },
    },
    agents: new Map(),
    sessions: {
      get: () => undefined,
      list: () => {
        if (mode === 'liveListError') throw Error('list error')
        return []
      },
    },
    sessionPersistence: {
      stat: async (id) => {
        if (mode === 'wrongId' && id === 'child')
          return { ...child, header: { ...child.header, id: 'unrelated' } }
        if (id === 'parent' && ++reads > 1 && mode === 'readError') throw Error('simulated read error')
        return exists(id) ? store.get(id) : undefined
      },
      list: async () => {
        if (mode === 'newChild' && ++lists === 2)
          return [...store.values(), { header: { id: 'new', origin: 'subagent', parentSession: 'parent' } }]
        if (mode === 'listError') throw Error('simulated list error')
        return [...store.values()]
      },
    },
    waterfall: async (_, { sessionId }) => {
      if (mode === 'rollback' && sessionId === 'parent' && ++probes === 3) {
        assert.equal(exists('child'), false)
        return [{ kind: 'job' }]
      }
      if (mode === 'invalidProbe') return null
      if (mode === 'probeError') throw Error('simulated activity error')
      return mode === 'busy' && sessionId === 'child' ? [{ kind: 'job' }] : []
    },
    get: () => ({
      table: {
        delete: async () => {
          if (mode === 'warning') throw Error('cache unavailable')
        },
      },
    }),
    workspaceRegistry: {
      list: () => {
        if (mode === 'liveListError') throw Error('list error')
        return []
      },
      unpinSession: async () => {},
      unarchiveSession: async () => {},
    },
    emit: (name, id) => events.push(id),
  })
  const res = await route.fetch({ json: async () => ({ sessionId: mode === 'direct' ? 'child' : 'parent' }) })
  const body = await res.json()
  const state = {
    status: res.status,
    ok: body.ok,
    parent: exists('parent'),
    child: exists('child'),
    fork: exists('fork'),
    events,
  }
  if (mode === 'warning') assert.ok(body.value.warnings.length > 0)
  if (mode === 'extra') assert.equal(readFileSync(extra, 'utf8'), 'keep')
  if (mode === 'rollback') {
    assert.equal(probes, 3)
    assert.equal(body.error.code, 'active')
    assert.equal(readFileSync(child.location.path, 'utf8'), JSON.stringify(child.header) + '\n')
  }
  assert.ok(!readdirSync(base).some((n) => n.startsWith('.dsh-delete-')))
  t.diagnostic(JSON.stringify(state))
  return state
}
test('删除父子会话，保留独立分叉', async (t) => {
  const r = await scenario(t, 'normal')
  assert.ok(r.ok && !r.parent && !r.child && r.fork)
})
test('缓存清理失败时返回警告', async (t) => {
  const r = await scenario(t, 'warning')
  assert.ok(r.ok && !r.parent && !r.child && r.fork)
})
for (const [mode, title] of Object.entries({
  rollback: '移动子目录后父任务变忙，完整还原子记录',
  invalidProbe: '活动检查返回格式异常时停止',
  newChild: '预检后出现新子会话时停止',
  liveListError: '内存会话枚举失败时停止',
  extra: '不删除含其他文件的目录',
  outside: '会话根目录外的同名文件保持原状',
  link: '拒绝链接目录',
  wrongId: '拒绝会话标识不一致的记录',
  busy: '子任务忙时拒绝',
  direct: '不能单删子任务',
  probeError: '活动查询失败时停止',
  listError: '会话列表读取失败时停止',
  unsupported: '父会话存储不受支持时保留子会话',
  readError: '再次读取父会话失败时不误报成功',
})) {
  test(title, async (t) => {
    const r = await scenario(t, mode)
    assert.equal(r.ok, false)
    assert.ok(r.parent && r.child && r.fork)
    assert.deepEqual(r.events, [])
  })
}

for (const mode of [
  'restore',
  'conflict',
  'purge',
  'busy',
  'duplicate',
  'extra',
  'expiry',
  'legacy',
  'disable',
  'invalid',
  'change',
  'early',
]) {
  test('回收站 · ' + mode, async (t) => {
    const base = mkdtempSync(join(tmpdir(), 'trash-test-'))
    const prev = process.env.DSH_HOME
    process.env.DSH_HOME = base
    t.after(() => {
      if (prev === undefined) delete process.env.DSH_HOME
      else process.env.DSH_HOME = prev
      rmSync(base, { recursive: true, force: true })
    })
    const path = (id) => join(base, 'sessions', id, 'session.jsonl')
    for (const id of ['parent', 'child', 'other']) {
      mkdirSync(join(base, 'sessions', id), { recursive: true })
      writeFileSync(path(id), id)
    }
    function stat(id) {
      return existsSync(path(id))
        ? {
            header: id === 'child' ? { id, origin: 'subagent', parentSession: 'parent' } : { id },
            location: { kind: 'jsonl', path: path(id) },
          }
        : undefined
    }
    let route
    const attached = []
    const spaces = ['a', 'b'].map((id) => ({
      id, defaultEnvironmentId: id, sessionIds: id === 'b' ? ['parent'] : [],
      async detachSession(s) { this.sessionIds = this.sessionIds.filter((x) => x !== s) },
      async attachSession(s) { attached.push([id, s]) },
    }))
    function boot() {
      apply({
        effect: (f) => f(),
        connection: { fetch: { register: (r) => (route = r) } },
        sessions: { get() {}, list: () => [] },
        agents: new Map(),
        sessionPersistence: { stat, list: () => ['parent', 'child', 'other'].map(stat).filter(Boolean) },
        waterfall: async (_, x) => (mode === 'busy' && x.sessionId === 'child' ? [{ kind: 'job' }] : []),
        workspaceRegistry: { list: () => spaces, environments: { mainDirectory: () => base }, async unpinSession() {}, async unarchiveSession() {} },
        get: () => ({ table: { delete: async () => {} } }),
        emit() {},
      })
    }
    const call = async (payload) => (await route.fetch({ json: async () => payload })).json()
    let sweep
    const original = globalThis.setTimeout
    globalThis.setTimeout = (fn, ms) => {
      sweep = fn
      return {}
    }
    try {
      boot()
    } finally {
      globalThis.setTimeout = original
    }
    const save = (days, enabled = true) => call({ action: 'savePolicy', days, enabled, confirm: true })
    const defaults = (await call({ action: 'policy' })).value
    assert.equal(defaults.enabled, false)
    assert.equal(defaults.days, 7)
    if (mode === 'invalid') {
      for (const n of [0, -1, 1.5, 366, '7']) assert.equal((await save(n)).ok, false)
      assert.equal((await call({ action: 'savePolicy', days: 7, enabled: true })).ok, false)
      return
    }
    if (['expiry', 'disable', 'change', 'early'].includes(mode)) assert.ok((await save(7)).ok)
    const res = await call({ sessionId: 'parent', title: '临时对话' })
    if (mode === 'busy') {
      assert.equal(res.ok, false)
      assert.ok(stat('parent') && stat('child'))
      return
    }
    assert.ok(res.ok && !stat('parent') && !stat('child') && stat('other'))
    if (['expiry', 'legacy', 'disable', 'change', 'early'].includes(mode)) {
      if (mode === 'disable') {
        await save(7, false)
        await save(7)
      }
      if (mode === 'legacy') await save(7)
      if (mode === 'change') await save(1)
      const file = join(base, 'session-delete-trash', res.value.key, 'record.json')
      const record = JSON.parse(readFileSync(file))
      record.date -= 86400000 * (['change', 'early'].includes(mode) ? 2 : 8)
      writeFileSync(file, JSON.stringify(record))
      await sweep()
      assert.equal(existsSync(file), mode !== 'expiry')
      assert.ok(stat('other'))
      if (mode !== 'expiry') assert.ok((await call({ action: 'restore', key: res.value.key })).ok)
      return
    }
    boot()
    const [{ key, count }] = (await call({ action: 'list' })).value
    assert.equal(count, 2)
    if (mode === 'duplicate' || mode === 'extra') {
      const dir = join(base, 'session-delete-trash', key)
      const manifest = join(dir, 'record.json')
      const data = JSON.parse(readFileSync(manifest))
      if (mode === 'duplicate') {
        data.records[1] = data.records[0]
        writeFileSync(manifest, JSON.stringify(data))
      } else writeFileSync(join(dir, 'keep.txt'), 'keep')
      assert.equal((await call({ action: 'purge', key, confirm: true })).ok, false)
      for (const id of ['parent', 'child']) assert.ok(existsSync(join(dir, id)))
      return
    }
    if (mode === 'conflict') {
      mkdirSync(join(base, 'sessions', 'child'))
      writeFileSync(path('child'), 'keep')
      assert.equal((await call({ action: 'restore', key })).ok, false)
      assert.equal(readFileSync(path('child'), 'utf8'), 'keep')
      assert.ok(!stat('parent'))
      return
    }
    if (mode === 'purge') {
      assert.equal((await call({ action: 'purge', key })).ok, false)
      assert.ok((await call({ action: 'purge', key, confirm: true })).ok)
      assert.ok(!stat('parent') && !stat('child') && stat('other'))
    } else {
      assert.ok((await call({ action: 'restore', key })).ok)
      assert.deepEqual(attached, [['b', 'parent']])
      for (const id of ['parent', 'child', 'other']) assert.equal(readFileSync(path(id), 'utf8'), id)
    }
    assert.equal((await call({ action: 'list' })).value.length, 0)
  })
}

import { createHash } from 'node:crypto'
test('无市场 · 直接读取清单并核对固定提交和包身份', async (t) => {
  let route
  apply({
    effect: (f) => {
      const stop = f()
      if (typeof stop === 'function') t.after(stop)
    },
    connection: {
      fetch: {
        register: (r) => {
          route = r
        },
      },
    },
  })
  const sha = 'a'.repeat(40),
    raw = 'https://raw.githubusercontent.com/moka-zhan/dsh-whale-bin/'
  let version = '1.1.2',
    name = 'dsh-session-delete',
    bad = false,
    refs = true,
    calls = 0
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls++
    const pkg = JSON.stringify({ name, version })
    if (url === raw + 'main/update.json' || url === raw + sha + '/update.json')
      return Response.json({
        version,
        files: { 'package.json': createHash('sha256').update(pkg).digest('hex') },
      })
    if (url === raw + sha + '/package.json') return new Response(bad ? '{}' : pkg)
    assert.equal(url, 'https://github.com/moka-zhan/dsh-whale-bin.git/info/refs?service=git-upload-pack')
    return new Response(
      refs
        ? '001e# service=git-upload-pack\n00000159' +
          sha +
          ' HEAD\0multi_ack symref=HEAD:refs/heads/main agent=git\n'
        : '',
    )
  })
  const check = async () => (await route.fetch({ json: async () => ({ action: 'checkUpdate' }) })).json()
  assert.deepEqual((await check()).value, { version, sha, newer: true })
  bad = true
  assert.match((await check()).error.details.reason, /不一致/)
  bad = false
  name = 'other'
  assert.match((await check()).error.details.reason, /名称/)
  refs = false
  assert.match((await check()).error.details.reason, /main/)
  calls = 0
  version = '1.1.0-rc.1'
  assert.equal((await check()).value.newer, false)
  assert.equal(calls, 1)
  version = '1.1.1'
  assert.equal((await check()).value.newer, false)
  assert.equal(calls, 2)
})
