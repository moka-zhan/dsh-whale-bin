import { createHash, randomUUID } from 'node:crypto'
import {
  mkdir,
  lstat,
  realpath,
  mkdtemp,
  rmdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

export const name = 'dsh-session-delete'
export const inject = ['connection', 'sessionPersistence', 'agents', 'sessions', 'workspaceRegistry']

const ROUTE = '/api/session-delete/delete'
const EFFECT_SYMBOL = Symbol.for('cordis.effect')
const ORIGINAL_SYMBOL = Symbol.for('cordis.original')
const JSONL_FILENAME = /^session(?:\.v\d+)?\.jsonl(?:\.zstd)?$/
const SESSION_ID_MAX = 512

class DeleteError extends Error {
  constructor(code, message, details = {}) {
    super(message)
    this.name = 'SessionDeleteError'
    this.code = code
    this.details = details
  }
}

/** Same injective single-segment escape the JSONL persistence backend uses for a session id. */
function encodeSegment(raw) {
  if (raw.length === 0) throw new Error('cannot encode an empty path segment')
  if (raw === '.') return '~002E'
  if (raw === '..') return '~002E~002E'
  let out = ''
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i)
    const ch = String.fromCharCode(code)
    if (ch !== '~' && /^[A-Za-z0-9._-]$/.test(ch)) out += ch
    else out += '~' + code.toString(16).toUpperCase().padStart(4, '0')
  }
  return out
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

function failure(status, code, message, details = {}) {
  return json(status, { ok: false, error: { code, message, details } })
}

function unwrap(value) {
  return value === null || value === undefined ? value : (value[ORIGINAL_SYMBOL] ?? value)
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * End the exact live Agent through the same lifecycle effect that owns its
 * AgentHandle disposal. The public AgentRegistry only exposes the Agent, while
 * AgentLoop attaches teardown as a labelled Cordis effect on the resuming
 * service's fiber. Disposing that effect is the supported handle teardown:
 * stop/drain, close the persistence writer, detach registries, unwind scope.
 * Returns false when the expected effect is absent so the caller can refuse
 * deletion without touching a live log.
 */
async function disposeLiveAgent(ctx, sessionId) {
  const label = `agentLoop.lifecycle(${sessionId})`
  const fibers = new Set()
  try {
    if (ctx.fiber) fibers.add(ctx.fiber)
  } catch {
    /* optional */
  }
  for (const serviceName of ['sessionController', 'agentLoop', 'agents']) {
    try {
      const raw = unwrap(ctx.get(serviceName))
      const fiber = raw?.ctx?.fiber
      if (fiber) fibers.add(fiber)
    } catch {
      /* optional service */
    }
  }
  let disposer
  for (const fiber of fibers) {
    let entries
    try {
      entries = fiber?._disposables
    } catch {
      entries = undefined
    }
    if (!entries) continue
    for (const candidate of entries) {
      let meta
      try {
        meta = candidate?.[EFFECT_SYMBOL]
      } catch {
        meta = undefined
      }
      if (meta?.label === label) {
        disposer = candidate
        break
      }
    }
    if (disposer) break
  }
  if (disposer === undefined) {
    console.warn(`[dsh-session-delete] live Agent lifecycle effect was not found for ${sessionId}`)
    return false
  }
  try {
    await disposer()
  } catch (error) {
    console.warn(`[dsh-session-delete] live Agent teardown failed for ${sessionId}: ${String(error)}`)
    return false
  }
  const deadline = Date.now() + 5000
  while (Date.now() < deadline) {
    if (ctx.agents.get(sessionId) === undefined && ctx.sessions.get(sessionId) === undefined) return true
    await wait(25)
  }
  return ctx.agents.get(sessionId) === undefined && ctx.sessions.get(sessionId) === undefined
}

function check(condition, code = 'check') {
  if (!condition) throw new DeleteError(code, 'cannot safely verify the deletion target')
}

async function missing(file) {
  try {
    await lstat(file)
    return false
  } catch (error) {
    if (error.code === 'ENOENT') return true
    throw error
  }
}

async function inspectArtifact(snapshot, id, backend) {
  const loc = snapshot?.location
  check(snapshot?.header?.id === id)
  check(loc?.kind === 'jsonl' && typeof loc.path === 'string' && path.isAbsolute(loc.path), 'unsupported')
  const root = path.resolve(process.env.DSH_HOME?.trim() || path.join(os.homedir(), '.dsh'), 'sessions')
  const file = path.resolve(loc.path)
  const dir = path.dirname(file)
  const project = path.dirname(dir)
  const nested = project !== root
  if (nested) {
    check(/^(_no-cwd|--[a-zA-Z0-9_.~-]+--)$/.test(path.basename(project)), 'unsupported')
    check(path.dirname(project) === root && (await lstat(project)).isDirectory(), 'unsupported')
    check(
      typeof backend.locate === 'function' && typeof backend.acquireWriteLease === 'function',
      'unsupported',
    )
    const expected = backend.locate(snapshot.header)
    check(expected?.kind === 'jsonl' && path.dirname(expected.path) === dir, 'unsupported')
  }
  check(path.basename(dir) === encodeSegment(id) && JSONL_FILENAME.test(path.basename(file)), 'unsupported')
  const info = await lstat(dir)
  check(
    (await lstat(root)).isDirectory() && info.isDirectory() && (await lstat(file)).isFile(),
    'unsupported',
  )
  check((await realpath(dir)) === path.join(await realpath(root), path.relative(root, dir)), 'unsupported')
  const entries = await readdir(dir, { withFileTypes: true })
  check(
    entries.length &&
      entries.every((e) => e.isFile() && (JSONL_FILENAME.test(e.name) || e.name === 'session.lock')),
    'unsupported',
  )
  return {
    id,
    dir,
    info,
    root,
    header: snapshot.header,
    revision: snapshot.revision,
    bytes: Number.isFinite(snapshot.sizeBytes) ? snapshot.sizeBytes : 0,
  }
}

async function assertIdle(ctx, id) {
  if (ctx.agents.get(id)?.status === 'running') throw new DeleteError('active', 'running agent')
  const jobs = await ctx.waterfall('workspace/session-activity', { sessionId: id }, () => Promise.resolve([]))
  check(Array.isArray(jobs))
  if (jobs.length) throw new DeleteError('active', 'running work')
}

async function preflight(ctx, targets, headers, closed) {
  try {
    const plan = []
    for (const id of targets) {
      await assertIdle(ctx, id)
      const record = await ctx.sessionPersistence.stat(id)
      // A live agent may flush its first log during teardown.
      if (!closed && !record && ctx.agents.get(id)) continue
      const h = headers.get(id)
      check(record?.header?.origin === h.origin && record?.header?.parentSession === h.parentSession)
      plan.push(await inspectArtifact(record, id, ctx.sessionPersistence))
    }
    if (closed) {
      const ids = new Set(targets)
      for (const { header } of await ctx.sessionPersistence.list()) {
        if (header.origin === 'subagent' && ids.has(header.parentSession)) check(ids.has(header.id))
      }
      for (const id of targets) check(!ctx.agents.get(id) && !ctx.sessions.get(id), 'live')
    }
    return plan
  } catch (err) {
    if (err instanceof DeleteError) throw err
    throw new DeleteError('check', 'could not verify session state')
  }
}

// Stage all directories on the same volume before the first irreversible removal.
// Never overwrite a session recreated by the host while rolling back.
function binRoot() {
  return path.resolve(process.env.DSH_HOME?.trim() || path.join(os.homedir(), '.dsh'), 'session-delete-trash')
}
async function directory(p) {
  check((await lstat(p)).isDirectory())
}
const DAY = 86400000
const policyPath = () => path.join(binRoot(), 'retention.json')
const validDays = (n) => Number.isInteger(n) && n >= 1 && n <= 365
async function policy() {
  const off = { enabled: false, days: 7, epoch: null }
  if (await missing(binRoot())) return off
  await directory(binRoot())
  if (await missing(policyPath())) return off
  check((await lstat(policyPath())).isFile())
  const p = JSON.parse(await readFile(policyPath(), 'utf8'))
  check(
    typeof p.enabled === 'boolean' &&
      validDays(p.days) &&
      typeof p.epoch === 'string' &&
      p.epoch.length === 36,
  )
  return p
}
async function savePolicy(p) {
  check(typeof p.enabled === 'boolean' && validDays(p.days) && (!p.enabled || p.confirm === true))
  const old = await policy()
  if (old.enabled === p.enabled && old.days === p.days) return old
  if (await missing(binRoot())) await mkdir(binRoot(), { mode: 0o700 })
  await directory(binRoot())
  const next = {
    enabled: p.enabled,
    days: p.days,
    epoch: old.enabled && p.enabled ? old.epoch : randomUUID(),
  }
  await writeJsonAtomic(policyPath(), next)
  return next
}
function deadline(item, p) {
  if (
    !p.enabled ||
    !p.epoch ||
    item.epoch !== p.epoch ||
    !validDays(item.days) ||
    !Number.isSafeInteger(item.date) ||
    item.date <= 0
  )
    return null
  return item.date + item.days * DAY
}
async function trashList() {
  const root = binRoot()
  if (await missing(root)) return []
  await directory(root)
  const out = []
  for (const key of await readdir(root)) {
    if (!/^entry-[a-zA-Z0-9]{6}$/.test(key)) continue
    const dir = path.join(root, key)
    await directory(dir)
    const meta = path.join(dir, 'record.json')
    if (await missing(meta)) continue
    check((await lstat(meta)).isFile())
    const { title, date, records, epoch, days } = JSON.parse(await readFile(meta, 'utf8'))
    check(Array.isArray(records) && records.length && typeof title === 'string')
    out.push({ key, title, date, records, epoch, days })
  }
  return out.sort((a, b) => b.date - a.date)
}
async function recover(ctx, key, purge, auto = false) {
  const item = (await trashList()).find((x) => x.key === key)
  check(item)
  const base = path.join(binRoot(), key)
  const root = path.join(path.dirname(binRoot()), 'sessions')
  await directory(root)
  const moves = []
  for (const { id, project } of item.records) {
    check(typeof id === 'string' && id.length && typeof project === 'string')
    check(!project || /^(_no-cwd|--[a-zA-Z0-9_.~-]+--)$/.test(project))
    const parent = path.join(root, project)
    const dir = path.join(parent, encodeSegment(id))
    const source = path.join(base, encodeSegment(id))
    await directory(source)
    const files = await readdir(source, { withFileTypes: true })
    check(
      files.some((f) => JSONL_FILENAME.test(f.name)) &&
        files.every((f) => f.isFile() && (JSONL_FILENAME.test(f.name) || f.name === 'session.lock')),
    )
    if (!purge) {
      if (await missing(parent)) await mkdir(parent)
      await directory(parent)
      check(
        (await missing(dir)) &&
          !ctx.sessions.get(id) &&
          !ctx.agents.get(id) &&
          !(await ctx.sessionPersistence.stat(id)),
        'conflict',
      )
    }
    moves.push({ source, dir, id })
  }
  // Only touch a batch if its manifest accounts for every directory exactly once.
  const expected = new Set(moves.map((m) => path.basename(m.source)))
  const names = await readdir(base)
  check(
    expected.size === moves.length &&
      names.length === expected.size + 1 &&
      names.every((name) => name === 'record.json' || expected.has(name)),
  )
  if (auto) {
    const due = deadline(item, await policy())
    if (!due || due > Date.now()) return
  }
  if (purge) {
    try {
      for (const { source } of moves) {
        for (const name of await readdir(source)) {
          check(JSONL_FILENAME.test(name) || name === 'session.lock')
          const file = path.join(source, name)
          check((await lstat(file)).isFile())
          await rm(file)
        }
        await rmdir(source)
      }
      await rm(path.join(base, 'record.json'))
      await rmdir(base)
    } catch {
      throw new DeleteError('partial', 'incomplete purge')
    }
    return { purged: true }
  }
  const done = []
  try {
    for (const m of moves.reverse()) {
      check(await missing(m.dir), 'conflict')
      await rename(m.source, m.dir)
      done.push(m)
    }
    for (const m of done) check((await ctx.sessionPersistence.stat(m.id))?.header?.id === m.id)
  } catch (err) {
    let failed = false
    for (const m of done.reverse()) {
      try {
        check(await missing(m.source))
        await rename(m.dir, m.source)
      } catch {
        failed = true
      }
    }
    if (failed) throw new DeleteError('partial', 'incomplete restore')
    throw err
  }
  await rm(path.join(base, 'record.json'))
  await rmdir(base)
  const warnings = []
  try {
    const { id, workspaceId } = item.records.at(-1)
    const registry = ctx.workspaceRegistry
    const workspaces = registry.list()
    if (workspaceId) {
      const target = workspaces.find((w) => w.id === workspaceId)
      if (target) await target.attachSession(id)
      else warnings.push('workspace-missing')
    } else if (workspaceId === undefined) {
      // Old entries have no owner ID. Never guess between shared directories.
      const cwd = (await ctx.sessionPersistence.stat(id))?.header?.cwd
      if (cwd) {
        const matches = workspaces.filter((w) =>
          (w.defaultEnvironmentId ? registry.environments.mainDirectory(w.defaultEnvironmentId) : w.path) === cwd,
        )
        if (matches.length === 1) await matches[0].attachSession(id)
        else warnings.push('workspace-missing')
      }
    }
  } catch {
    warnings.push('workspace-attach')
  }
  return { restored: true, warnings }
}

async function removePlan(ctx, plan, title) {
  const backend = ctx.sessionPersistence
  // Capture membership before moving files: DSH filters sessionIds by its index.
  const ownerId = ctx.workspaceRegistry.list().find((w) => w.sessionIds?.includes(plan.at(-1).id))?.id
  const locks = []
  try {
    for (const item of plan) {
      if (typeof backend.acquireWriteLease !== 'function') continue
      check(path.dirname(item.dir) !== item.root, 'unsupported')
      try {
        locks.push(await backend.acquireWriteLease(item.header))
      } catch {
        throw new DeleteError('live', 'session writer lock unavailable')
      }
      const current = await backend.stat(item.id)
      check(current && current.revision === item.revision && path.dirname(current.location.path) === item.dir)
    }
    return await stageAndRemove(ctx, plan, title, ownerId)
  } finally {
    for (const lock of locks.reverse()) {
      try {
        await lock.release()
      } catch {
        console.warn('[dsh-session-delete] lock release failed')
      }
    }
  }
}

async function stageAndRemove(ctx, plan, title, ownerId) {
  const bin = binRoot()
  if (await missing(bin)) await mkdir(bin, { mode: 0o700 })
  await directory(bin)
  const retention = await policy()
  const stage = await mkdtemp(path.join(bin, 'entry-'))
  const moved = []
  try {
    for (const item of plan) {
      const { id, dir, info } = item
      await assertIdle(ctx, id)
      check(!ctx.agents.get(id) && !ctx.sessions.get(id), 'live')
      const dest = path.join(stage, path.basename(dir))
      await rename(dir, dest)
      moved.push({ dir, dest })
      const actual = await lstat(dest)
      check(actual.isDirectory() && actual.dev === info.dev && actual.ino === info.ino)
      const staged = await readdir(dest, { withFileTypes: true })
      check(
        staged.length > 0 &&
          staged.every((e) => e.isFile() && (JSONL_FILENAME.test(e.name) || e.name === 'session.lock')),
        'unsupported',
      )
    }
    for (const { dir } of moved) check(await missing(dir))
    const records = plan.map(({ id, root, dir }) => ({ id, project: path.relative(root, path.dirname(dir)) }))
    if (ownerId || ctx.workspaceRegistry.environments) records.at(-1).workspaceId = ownerId ?? null
    await writeFile(
      path.join(stage, 'record.tmp'),
      JSON.stringify({
        records,
        title,
        date: Date.now(),
        ...(retention.enabled ? { epoch: retention.epoch, days: retention.days } : {}),
      }),
      { flag: 'wx', mode: 0o600 },
    )
    await rename(path.join(stage, 'record.tmp'), path.join(stage, 'record.json'))
    return path.basename(stage)
  } catch (err) {
    let failed = false
    for (const { dir, dest } of moved.reverse()) {
      try {
        check(await missing(dir))
        await rename(dest, dir)
      } catch {
        failed = true
      }
    }
    await rm(path.join(stage, 'record.tmp'), { force: true }).catch(() => {})
    await rmdir(stage).catch(() => {})
    if (failed) throw new DeleteError('partial', 'rollback incomplete')
    throw err instanceof DeleteError ? err : new DeleteError('check', 'could not stage all sessions')
  }
}

/** Best-effort cleanup of the derived projection cache record (host-only private table). */
async function dropProjectionCache(ctx, sessionId) {
  const cache = unwrap(ctx.get('sessionProjectionCache'))
  const table = cache?.table
  if (table === undefined || typeof table.delete !== 'function') return false
  await table.delete(sessionId)
  return true
}

/**
 * Replace one JSON file without truncating it in place. The temporary name is
 * ignored by the caches this removes entries from because they only read their
 * known file names.
 */
async function writeJsonAtomic(file, value, pretty) {
  const temporary = `${file}.${process.pid}.${Date.now()}.tmp`
  try {
    await writeFile(temporary, pretty ? JSON.stringify(value, null, 2) + '\n' : JSON.stringify(value), 'utf8')
    await rename(temporary, file)
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {})
    throw error
  }
}

/**
 * Apply one read-modify-write to a JSON file. Retry when the file changed
 * while it was being edited, because its owning add-on may write concurrently.
 * Returns true only when the caller's mutation reported a change.
 */
async function updateJsonFile(file, mutate, pretty = false) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const before = await stat(file)
    const value = JSON.parse(await readFile(file, 'utf8'))
    if (!mutate(value)) return false
    const after = await stat(file)
    if (before.size !== after.size || before.mtimeMs !== after.mtimeMs) continue
    await writeJsonAtomic(file, value, pretty)
    return true
  }
  throw new Error('file kept changing while its cache entry was being removed')
}

/**
 * Best-effort removal of local data held by installed add-ons for a deleted
 * Session. These stores are outside the core persistence seam:
 *   - dsh-plugin-usage: one folded usage/cost record per Session;
 *   - dsh-context: overview cache shards carrying title/timeline/activity facts;
 *   - CUA permissions: a per-Session approval record.
 * Unknown or absent add-ons are simply skipped. A failure here is reported as a
 * warning and never resurrects the already-deleted conversation.
 */
async function purgeAddonCaches(sessionIds) {
  const targets = new Set(sessionIds)
  const report = { removedFiles: 0, updatedFiles: 0, warnings: [] }
  const home = process.env.DSH_HOME?.trim() || path.join(os.homedir(), '.dsh')
  const warn = (label, error) => {
    const text = `${label}: ${error instanceof Error ? error.message : String(error)}`
    report.warnings.push(text)
    console.warn(`[dsh-session-delete] add-on cache cleanup warning: ${text}`)
  }

  // dsh-plugin-usage writes one file named after the Session id.
  const usageDir = path.join(home, 'cache', 'dsh-plugin-usage', 'fold')
  let usageNames
  try {
    usageNames = await readdir(usageDir)
  } catch (error) {
    if (error?.code !== 'ENOENT') warn('dsh-plugin-usage', error)
  }
  if (Array.isArray(usageNames)) {
    const usageFiles = new Set(usageNames.filter((name) => name.endsWith('.json')))
    for (const id of targets) {
      const name = encodeSegment(id) + '.json'
      if (!usageFiles.has(name)) continue
      try {
        await rm(path.join(usageDir, name), { force: true })
        report.removedFiles++
      } catch (error) {
        warn(`dsh-plugin-usage:${id}`, error)
      }
    }
  }

  // dsh-context keeps one JSON shard per hash prefix. Each entry's facts.id is
  // the Session id. Drop the whole entry so its cached title and derived
  // timeline/activity values go with it.
  const contextDir = path.join(home, 'storages', 'dsh-context', 'overview-cache.v3')
  let contextNames
  try {
    contextNames = await readdir(contextDir)
  } catch (error) {
    if (error?.code !== 'ENOENT') warn('dsh-context', error)
  }
  if (Array.isArray(contextNames)) {
    for (const name of contextNames.filter((name) => /^shard-.*\.json$/.test(name))) {
      const file = path.join(contextDir, name)
      try {
        const changed = await updateJsonFile(file, (value) => {
          if (value === null || typeof value !== 'object' || !Array.isArray(value.sessions)) return false
          const kept = value.sessions.filter((entry) => {
            const id = entry?.materialization?.facts?.id
            return typeof id !== 'string' || !targets.has(id)
          })
          if (kept.length === value.sessions.length) return false
          value.sessions = kept
          return true
        })
        if (changed) report.updatedFiles++
      } catch (error) {
        warn(`dsh-context:${name}`, error)
      }
    }
  }

  // CUA's permission store keeps per-application, per-Session decisions.
  const storageDir = path.join(home, 'storages')
  let storageNames
  try {
    storageNames = await readdir(storageDir)
  } catch (error) {
    if (error?.code !== 'ENOENT') warn('cua-permissions', error)
  }
  if (Array.isArray(storageNames)) {
    for (const name of storageNames.filter((name) => /^cua_permissions_.*\.json$/.test(name))) {
      const file = path.join(storageDir, name)
      try {
        const changed = await updateJsonFile(
          file,
          (value) => {
            const applications = value?.global?.applications
            if (applications === null || typeof applications !== 'object') return false
            let touched = false
            for (const application of Object.values(applications)) {
              const sessions = application?.sessions
              if (sessions === null || typeof sessions !== 'object') continue
              for (const id of targets) {
                if (Object.prototype.hasOwnProperty.call(sessions, id)) {
                  delete sessions[id]
                  touched = true
                }
              }
            }
            return touched
          },
          true,
        )
        if (changed) report.updatedFiles++
      } catch (error) {
        warn(`cua-permissions:${name}`, error)
      }
    }
  }

  return report
}

/**
 * Delete a conversation (and subagent descendants created by it).
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {string} sessionId
 */
async function performDelete(ctx, sessionId, title) {
  const liveAgent = ctx.agents.get(sessionId)
  let snapshot
  try {
    snapshot = await ctx.sessionPersistence.stat(sessionId)
  } catch (error) {
    throw new DeleteError('failure', 'could not inspect stored Session', { reason: String(error) })
  }
  const attached = ctx.sessions.get(sessionId)
  const header = liveAgent?.session?.header ?? attached?.header ?? snapshot?.header
  if (header === undefined)
    return { sessionId, deleted: false, alreadyGone: true, deletedSessions: [], bytes: 0, warnings: [] }
  check(header?.id === sessionId)
  if (header.origin === 'subagent') {
    throw new DeleteError(
      'subagent',
      'a subagent record cannot be deleted on its own; delete its parent conversation',
    )
  }

  // Discover subagent records parented by this conversation, directly or deeper.
  const headers = new Map()
  headers.set(sessionId, header)
  try {
    for (const session of ctx.sessions.list()) {
      check(session.header?.id === session.id)
      headers.set(session.id, session.header)
    }
    for (const stored of await ctx.sessionPersistence.list()) {
      if (!headers.has(stored.header.id)) headers.set(stored.header.id, stored.header)
    }
  } catch (error) {
    throw new DeleteError('check', 'session inventory unavailable')
  }
  const children = new Map()
  for (const candidate of headers.values()) {
    if (candidate.origin !== 'subagent' || typeof candidate.parentSession !== 'string') continue
    if (!headers.has(candidate.parentSession)) continue
    const list = children.get(candidate.parentSession) ?? []
    list.push(candidate.id)
    children.set(candidate.parentSession, list)
  }
  const targets = []
  const seen = new Set()
  const visit = (id) => {
    if (seen.has(id)) return
    seen.add(id)
    for (const child of children.get(id) ?? []) visit(child)
    targets.push(id) // children before their parent
  }
  visit(sessionId)

  await preflight(ctx, targets, headers, false)

  // Unwind live Agents bottom-up so every persistence writer closes and flushes.
  for (const id of targets) {
    if (ctx.agents.get(id) !== undefined) {
      const disposed = await disposeLiveAgent(ctx, id)
      if (!disposed)
        throw new DeleteError('live', 'a live Agent could not be ended cleanly', { sessionId: id })
    }
  }
  for (const id of targets) {
    if (ctx.agents.get(id) !== undefined || ctx.sessions.get(id) !== undefined) {
      throw new DeleteError('live', 'the conversation is still attached to a live Session', { sessionId: id })
    }
  }

  const plan = await preflight(ctx, targets, headers, true)
  const key = await removePlan(ctx, plan, title)
  const bytes = plan.reduce((sum, item) => sum + item.bytes, 0)

  // Derived and navigational state is best-effort; the conversation is already gone.
  const warnings = []
  for (const id of targets) {
    try {
      if (!(await dropProjectionCache(ctx, id))) warnings.push(`projection-cache-unavailable:${id}`)
    } catch (error) {
      warnings.push(`projection-cache:${id}`)
      console.warn(`[dsh-session-delete] projection cache cleanup failed for ${id}: ${String(error)}`)
    }
  }
  for (const id of targets) {
    try {
      for (const workspace of ctx.workspaceRegistry.list()) {
        try {
          await workspace.detachSession(id)
        } catch (error) {
          warnings.push(`workspace:${id}`)
          console.warn(`[dsh-session-delete] workspace detach failed for ${id}: ${String(error)}`)
        }
      }
      await ctx.workspaceRegistry.unpinSession(id)
      await ctx.workspaceRegistry.unarchiveSession(id)
    } catch (error) {
      warnings.push(`workspace-state:${id}`)
      console.warn(`[dsh-session-delete] workspace state cleanup failed for ${id}: ${String(error)}`)
    }
  }

  // Let every connected Client drop stale rows; live Agent teardown already emits this too.
  for (const id of targets) {
    try {
      ctx.emit('api-session/removed', id)
    } catch (error) {
      warnings.push(`notify:${id}`)
      console.warn(`[dsh-session-delete] removal notice failed for ${id}: ${String(error)}`)
    }
  }

  let addonCaches = { removedFiles: 0, updatedFiles: 0, warnings: [] }
  try {
    addonCaches = await purgeAddonCaches(targets)
  } catch (error) {
    warnings.push('addon-caches')
    console.warn(`[dsh-session-delete] add-on cache cleanup failed: ${String(error)}`)
  }
  warnings.push(...addonCaches.warnings)

  return {
    key,
    sessionId,
    deleted: true,
    alreadyGone: false,
    deletedSessions: targets,
    bytes,
    warnings,
    addonCaches: { removedFiles: addonCaches.removedFiles, updatedFiles: addonCaches.updatedFiles },
  }
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
const CURRENT_VERSION = '1.1.1'
const releaseParts = (v) => {
  const m = typeof v === 'string' && /^(\d+)\.(\d+)\.(\d+)(?:-rc\.(\d+))?$/.exec(v)
  if (!m) throw Error('版本号格式无效')
  return [...m.slice(1, 4).map(Number), m[4] === undefined ? Infinity : Number(m[4])]
}
async function checkUpdate() {
  const raw = 'https://raw.githubusercontent.com/moka-zhan/dsh-whale-bin/'
  async function read(url, label) {
    let r
    try {
      r = await fetch(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(20000) })
      if (r.ok) return await r.text()
    } catch {
      throw Error(label + ' · 连接失败或超时')
    }
    throw Error(label + ' · HTTP ' + r.status)
  }
  const manifest = await read(raw + 'main/update.json', '版本清单')
  let data
  try {
    data = JSON.parse(manifest)
  } catch {
    throw Error('版本清单格式错误')
  }
  const version = data?.version
  const a = releaseParts(version),
    b = releaseParts(CURRENT_VERSION)
  const first = a.findIndex((n, i) => n !== b[i])
  const newer = first >= 0 && a[first] > b[first]
  const hash = data?.files?.['package.json']
  if (!/^[0-9a-f]{64}$/.test(hash)) throw Error('清单缺少包校验值')
  if (!newer) return { version, newer: false }
  const refs = await read(
    'https://github.com/moka-zhan/dsh-whale-bin.git/info/refs?service=git-upload-pack',
    'Git 提交',
  )
  const sha =
    refs.match(/^[a-f0-9]{4}([a-f0-9]{40}) refs\/heads\/main(?:\n|\0|$)/m)?.[1] ||
    refs.match(/0000[a-f0-9]{4}([a-f0-9]{40}) HEAD\0[^\n]* symref=HEAD:refs\/heads\/main(?: |\n|$)/)?.[1]
  if (!sha) throw Error('无法确认 main 提交')
  const [pinned, pkg] = await Promise.all([
    read(raw + sha + '/update.json', '提交清单'),
    read(raw + sha + '/package.json', '插件信息'),
  ])
  if (pinned !== manifest || createHash('sha256').update(pkg).digest('hex') !== hash)
    throw Error('版本清单与提交不一致，请稍后重试')
  let meta
  try {
    meta = JSON.parse(pkg)
  } catch {
    throw Error('插件信息格式错误')
  }
  if (meta?.name !== 'dsh-session-delete' || meta.version !== version) throw Error('插件名称或版本不匹配')
  return { version, sha, newer }
}
export function apply(ctx) {
  const inFlight = new Map()

  ctx.effect(() => {
    let stopped = false
    async function sweep() {
      if (stopped || inFlight.size) return
      inFlight.set(null, true)
      try {
        const p = await policy()
        if (!p.enabled) return
        for (const item of await trashList()) {
          if (stopped) return
          const due = deadline(item, p)
          if (due && due <= Date.now()) await recover(ctx, item.key, true, true)
        }
      } catch {
        console.warn('[dsh-session-delete] Cleanup stopped. Check local trash and backup.')
      } finally {
        inFlight.delete(null)
      }
    }
    const start = setTimeout(sweep, 30000),
      timer = setInterval(sweep, 3600000)
    start.unref?.()
    timer.unref?.()
    return () => {
      stopped = true
      clearTimeout(start)
      clearInterval(timer)
    }
  }, 'whale: retention')
  function deleteOnce(sessionId, title) {
    const existing = inFlight.get(sessionId)
    if (existing !== undefined) return existing
    if (inFlight.size) throw new DeleteError('busy', 'another deletion is in progress')
    const task = performDelete(ctx, sessionId, title).finally(() => {
      inFlight.delete(sessionId)
    })
    inFlight.set(sessionId, task)
    return task
  }

  ctx.effect(
    () =>
      ctx.connection.fetch.register({
        path: ROUTE,
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: async (request) => {
          let payload
          try {
            payload = await request.json()
          } catch {
            return failure(400, 'bad-request', 'request body must be JSON')
          }
          if (payload?.action === 'checkUpdate') {
            try {
              return json(200, { ok: true, value: await checkUpdate() })
            } catch (e) {
              return failure(503, 'unavailable', 'Cannot read GitHub version', { reason: e.message })
            }
          }
          if (payload?.action) {
            if (inFlight.size) return failure(409, 'busy', 'operation in progress')
            inFlight.set(null, true)
            try {
              if (payload.action === 'policy') return json(200, { ok: true, value: await policy() })
              if (payload.action === 'savePolicy')
                return json(200, { ok: true, value: await savePolicy(payload) })
              if (payload.action === 'list') {
                const p = await policy()
                const value = (await trashList()).map((x) => ({
                  key: x.key,
                  date: x.date,
                  title: x.title,
                  count: x.records.length,
                  id: x.records.at(-1).id,
                  due: deadline(x, p),
                }))
                return json(200, { ok: true, value })
              }
              check(payload.action === 'restore' || (payload.action === 'purge' && payload.confirm === true))
              return json(200, {
                ok: true,
                value: await recover(ctx, payload.key, payload.action === 'purge'),
              })
            } catch (err) {
              return failure(409, err instanceof DeleteError ? err.code : 'failure', 'operation failed')
            } finally {
              inFlight.delete(null)
            }
          }
          const sessionId = payload !== null && typeof payload === 'object' ? payload.sessionId : undefined
          if (typeof sessionId !== 'string' || sessionId.length === 0 || sessionId.length > SESSION_ID_MAX) {
            return failure(400, 'bad-request', 'sessionId must be a non-empty string')
          }
          try {
            const value = await deleteOnce(
              sessionId,
              typeof payload.title === 'string' ? payload.title.slice(0, 240) : sessionId,
            )
            return json(200, { ok: true, value })
          } catch (error) {
            if (error instanceof DeleteError) {
              const status =
                error.code === 'bad-request'
                  ? 400
                  : error.code === 'busy' ||
                      error.code === 'active' ||
                      error.code === 'live' ||
                      error.code === 'subagent' ||
                      error.code === 'unsupported'
                    ? 409
                    : 500
              return failure(status, error.code, error.message, error.details)
            }
            console.warn(
              `[dsh-session-delete] unexpected failure for ${sessionId}: ${error?.stack ?? String(error)}`,
            )
            return failure(500, 'failure', 'failed to delete the conversation', {})
          }
        },
      }),
    'dsh-session-delete: owner-only delete route',
  )
}
