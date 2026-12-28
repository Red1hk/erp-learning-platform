import { describe, expect, it } from 'vitest'
import type { BusinessState, Mode, ProgressData, ProgressRecord } from './contracts'
import {
  MAX_PROGRESS_BYTES, createProgressStore, emptyProgress, exportProgress, findProgress, importProgress,
  mergeProgress, partitionByRevision, resetProgress, upsertProgress, validateProgress,
} from './progress'

const seed: BusinessState = {
  role: 'salesperson', customer: 'Atlas SA', product: 'Office chair', quantity: 50,
  unitPrice: 100, discount: 10, threshold: 10, stock: 30, reserved: 0, delivered: 0,
  replenished: 0, quoteStatus: 'draft', invoiceStatus: 'none', invoiceQuantity: 0,
  invoiceTotal: 0, payment: 0, currency: 'EUR', notes: ['No additional delivery costs'],
  history: [{ action: 'start', role: 'salesperson', message: 'Started lesson' }],
}

function record(lessonId = 'odoo-quotation', mode: Mode = 'guided', changes: Partial<ProgressRecord> = {}): ProgressRecord {
  return { lessonId, mode, revision: 1, state: structuredClone(seed),
    completed: false, hintsUsed: 2, solutionRevealed: true, updatedAt: 42, ...changes }
}

function data(...records: ProgressRecord[]): ProgressData { return { version: 1, records } }

describe('versioned progress contract', () => {
  it('exports and imports independent copies of all practice fields', () => {
    const original = data(record(), record('odoo-quotation', 'challenge', { completed: true }))
    const imported = importProgress(exportProgress(original))
    expect(imported).toEqual(original)
    expect(imported.records[0]?.state).not.toBe(original.records[0]?.state)
    expect(imported.records[0]?.hintsUsed).toBe(2)
  })

  it('preserves a receipt checkpoint across version-1 export/import including zero, without requiring it on legacy snapshots', () => {
    const legacy = data(record('legacy','challenge',{state:{...seed,quoteStatus:'confirmed',delivered:3,replenished:4}}))
    expect(importProgress(exportProgress(legacy))).toEqual(legacy)
    expect('deliveredBeforeReceipt' in legacy.records[0]!.state).toBe(false)
    const checkpoint = data(record('checkpoint','guided',{state:{...seed,quoteStatus:'confirmed',delivered:14,replenished:10,deliveredBeforeReceipt:14}}),
      record('checkpoint','challenge',{state:{...seed,quoteStatus:'confirmed',delivered:24,replenished:10,deliveredBeforeReceipt:0}}))
    expect(importProgress(exportProgress(checkpoint))).toEqual(checkpoint)
  })
  it('rejects invalid receipt checkpoints', () => {
    for (const state of [
      {...seed,deliveredBeforeReceipt:0},
      {...seed,quoteStatus:'confirmed' as const,delivered:14,replenished:10,deliveredBeforeReceipt:15},
      {...seed,quoteStatus:'confirmed' as const,delivered:14,replenished:10,deliveredBeforeReceipt:-1},
      {...seed,quoteStatus:'confirmed' as const,delivered:14,replenished:10,deliveredBeforeReceipt:0.5},
    ]) {
      expect(() => validateProgress(data(record('bad','challenge',{state})))).toThrow('deliveredBeforeReceipt')
    }
  })
  it('rejects corrupt JSON, wrong format version, duplicate records, missing fields, and extra properties', () => {
    expect(() => importProgress('{broken')).toThrow('not valid JSON')
    expect(() => importProgress('{"version":2,"records":[]}')).toThrow('unsupported format version')
    expect(() => importProgress(JSON.stringify(data(record(), record())))).toThrow('duplicate')
    expect(() => validateProgress({ version: 1, records: [], extra: 'bad' })).toThrow('unexpected field')
    const incomplete = { ...record(), state: { product: 'chair' } }
    expect(() => validateProgress({ version: 1, records: [incomplete] })).toThrow('missing field')
  })

  it('rejects object injection and invalid enums, numbers, dates, revision and flags', () => {
    expect(() => importProgress('{"version":1,"records":[],"__proto__":{"polluted":true}}')).toThrow('unexpected field')
    for (const bad of [
      { ...record(), lessonId: '__proto__' },
      { ...record(), mode: 'admin' },
      { ...record(), updatedAt: Infinity },
      { ...record(), revision: 0 },
      { ...record(), hintsUsed: 0.1 },
      { ...record(), completed: 'yes' },
      { ...record(), state: { ...seed, discount: 101 } },
      { ...record(), state: { ...seed, quantity: 5.5 } },
      { ...record(), state: { ...seed, role: 'root' } },
      { ...record(), state: { ...seed, invoiceStatus: 'cancelled' } },
      { ...record(), state: { ...seed, stock: -5 } },
      { ...record(), state: { ...seed, invoiceTotal: NaN } },
      { ...record(), state: { ...seed, history: [{ action: 'send', role: 'system', message: 'hi' }] } },
    ]) {
      expect(() => validateProgress({ version: 1, records: [bad] })).toThrow('Invalid progress')
    }
  })

  it('rejects impossible state before any persistence writes occur', () => {
    for (const state of [
      { ...seed, reserved: 31 },
      { ...seed, reserved: 20, delivered: 35 },
      { ...seed, delivered: 10, invoiceQuantity: 11 },
      { ...seed, invoiceTotal: 100, payment: 101 },
    ]) {
      expect(() => validateProgress(data(record('a', 'guided', { state })))).toThrow('Invalid progress')
    }
  })

  it('enforces text, array and overall byte bounds', () => {
    expect(() => importProgress(' '.repeat(MAX_PROGRESS_BYTES + 1))).toThrow('too large')
    expect(() => validateProgress(data(record('a', 'guided', { state: { ...seed, notes: Array(501).fill('x') } })))).toThrow('at most 500')
    expect(() => validateProgress(data(record('a', 'guided', { state: { ...seed, customer: 'x'.repeat(257) } })))).toThrow('256 characters')
    expect(() => validateProgress({ version: 1, records: Array(301).fill(record()) })).toThrow('at most 300')
    expect(() => validateProgress(data(record('a', 'guided', { state: { ...seed, product: 'x\u0000y' } })))).toThrow('control characters')
    // UTF-8 size is checked rather than UTF-16 length.
    expect(() => importProgress('€'.repeat(2 * 1024 * 1024))).toThrow('too large')
  })
})

describe('lesson scoped helpers', () => {
  it('finds only exact modes and versions, upserts one mode and does not mutate data', () => {
    const initial = data(record('a'), record('a', 'challenge'), record('b'))
    expect(findProgress(initial, 'a', 'technical')).toBeUndefined()
    expect(findProgress(initial, 'a', 'guided', 2)).toBeUndefined()
    const updated = upsertProgress(initial, record('a', 'guided', { completed: true }))
    expect(initial.records[0]?.completed).toBe(false)
    expect(findProgress(updated, 'a', 'guided')?.completed).toBe(true)
    expect(findProgress(updated, 'a', 'challenge')?.completed).toBe(false)
    expect(updated.records).toHaveLength(3)
  })

  it('resets a single practice mode or lesson without affecting others', () => {
    const initial = data(record('a'), record('a', 'challenge'), record('b'))
    const mode = resetProgress(initial, 'a', 'guided')
    expect(mode.records).toHaveLength(2)
    expect(findProgress(mode, 'a', 'challenge')).toBeDefined()
    const lesson = resetProgress(initial, 'a')
    expect(lesson.records.map(r => r.lessonId)).toEqual(['b'])
    expect(initial.records).toHaveLength(3)
  })

  it('merges without erasing unrelated records, offers conflict choice, and favors current revision', () => {
    const local = data(record('a', 'guided', { updatedAt: 200, revision: 2 }), record('b'))
    const incoming = data(record('a', 'guided', { updatedAt: 300, revision: 1, completed: true }), record('c', 'challenge'))
    const automatic = mergeProgress(local, incoming)
    expect(automatic.records).toHaveLength(3)
    expect(findProgress(automatic, 'a', 'guided')?.revision).toBe(2)
    expect(findProgress(mergeProgress(local, incoming, 'imported'), 'a', 'guided')?.revision).toBe(1)
    expect(findProgress(mergeProgress(local, incoming, 'local'), 'a', 'guided')?.revision).toBe(2)
    expect(mergeProgress(local, incoming, 'replace')).toEqual(incoming)
    const newer = mergeProgress(local, data(record('a', 'guided', { updatedAt: 301, revision: 2, completed: true })))
    expect(findProgress(newer, 'a', 'guided')?.completed).toBe(true)
  })

  it('keeps stale and unknown lesson records separately exportable', () => {
    const initial = data(record('a'), record('a', 'challenge', { revision: 2 }), record('unknown'))
    const { compatible, stale } = partitionByRevision(initial, [{ id: 'a', revision: 2 }])
    expect(compatible.records.map(r => r.mode)).toEqual(['challenge'])
    expect(stale.records.map(r => r.lessonId)).toEqual(['a', 'unknown'])
    expect(importProgress(exportProgress(stale))).toEqual(stale)
  })
})

describe('durable storage adapter', () => {
  it('restores after a fresh repository instance using shared backing storage', async () => {
    let stored: ProgressData | undefined
    const backend = { read: async () => stored, write: async (next: ProgressData) => { stored = structuredClone(next) } }
    const first = createProgressStore(backend)
    expect(await first.loadProgress()).toEqual(emptyProgress())
    const snapshot = data(record('a', 'challenge', { completed: true }))
    await first.saveProgress(snapshot)
    const afterReload = createProgressStore(backend)
    expect(await afterReload.loadProgress()).toEqual(snapshot)
  })

  it('serializes competing writes and snapshots inputs before queued writes start', async () => {
    const writes: number[] = []
    let release!: () => void
    const firstStarted = new Promise<void>(resolve => { release = resolve })
    let resolveFirst!: () => void
    const firstGate = new Promise<void>(resolve => { resolveFirst = resolve })
    let stored: ProgressData | undefined
    const repo = createProgressStore({
      read: async () => stored,
      write: async next => {
        const time = next.records[0]!.updatedAt
        writes.push(time)
        if (writes.length === 1) { release(); await firstGate }
        stored = structuredClone(next)
      },
    })
    const snapshot = data(record('a', 'guided', { updatedAt: 100 }))
    const initialWrite = repo.saveProgress(snapshot)
    snapshot.records[0]!.updatedAt = 999
    await firstStarted
    const later = repo.saveProgress(data(record('a', 'guided', { updatedAt: 101 })))
    const read = repo.loadProgress()
    expect(writes).toEqual([100])
    resolveFirst()
    await Promise.all([initialWrite, later])
    expect((await read).records[0]?.updatedAt).toBe(101)
    expect(writes).toEqual([100, 101])
  })

  it('reports failed saves instead of claiming persistence and allows retry', async () => {
    let fail = true
    let stored: ProgressData | undefined
    const repo = createProgressStore({
      read: async () => stored,
      write: async next => { if (fail) throw new Error('QuotaExceededError'); stored = next },
    })
    const snapshot = data(record())
    await expect(repo.saveProgress(snapshot)).rejects.toThrow('not saved on this device')
    expect(await repo.loadProgress()).toEqual(emptyProgress())
    fail = false
    await repo.saveProgress(snapshot)
    expect(await repo.loadProgress()).toEqual(snapshot)
  })

  it('rejects corrupt stored data and invalid writes without silently replacing it', async () => {
    const damaged = { version: 0, records: [] }
    let writes = 0
    const repo = createProgressStore({
      read: async () => damaged,
      write: async () => { writes++ },
    })
    await expect(repo.loadProgress()).rejects.toThrow('has not been overwritten')
    await expect(repo.saveProgress({ version: 1, records: [record('a', 'guided', { revision: 0 })] })).rejects.toThrow('Invalid progress')
    expect(writes).toBe(0)
  })

  it('surfaces unavailable browser storage rather than falsely persisting memory', async () => {
    const repo = createProgressStore()
    await expect(repo.loadProgress()).rejects.toThrow('Browser-local storage is unavailable')
    await expect(repo.saveProgress(data(record()))).rejects.toThrow('Progress was not saved')
  })
})
