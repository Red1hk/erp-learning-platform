import type { BusinessState, Lesson, Mode, ProgressData, ProgressRecord } from './contracts'
import { evaluate, extendedStateProblem, CONTACT_KEYS, PROJECT_KEYS, CONTACT_KINDS, PROJECT_STAGES, PROJECT_STATUSES, MRP_KEYS, MRP_ORDER_STATUSES, MRP_QUALITY_STATUSES, MRP_EQUIPMENT_STATUSES, MRP_MAINTENANCE_STATUSES } from './simulation'
import { lessons } from '../content/lessons'

/**
 * Browser-local practice state, never an authority for credentials or scores.
 * The format is deliberately bounded and versioned to keep imports recoverable.
 */
export const PROGRESS_VERSION = 1 as const
export const MAX_PROGRESS_BYTES = 4 * 1024 * 1024
const MAX_RECORDS = 300
const MAX_EVENTS = 500
const MAX_AMOUNT = 1e12
const DB_NAME = 'erp-learning-platform-progress'
const DB_VERSION = 1
const STORE = 'progress'
const CURRENT_KEY = 'current'
const REVISION_KEY = 'current-revision'
export const PENDING_PROGRESS_KEY = 'erp-lab-progress-pending-v1'

const roles = ['salesperson', 'manager', 'warehouse', 'accountant', 'buyer', 'project-manager', 'manufacturer', 'quality-inspector', 'maintenance-technician'] as const
const crmStages = ['new', 'qualified', 'won'] as const
const purchaseStatuses = ['draft', 'sent', 'confirmed'] as const
const modes = ['guided', 'challenge', 'technical'] as const
const quoteStatuses = ['draft', 'sent', 'approval', 'approved', 'confirmed'] as const
const invoiceStatuses = ['none', 'draft', 'posted', 'paid'] as const

function invalid(path: string, message: string): never {
  throw new Error(`Invalid progress (${path}): ${message}.`)
}

function object(value: unknown, keys: readonly string[], path: string, optionalKeys: readonly string[] = []): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) invalid(path, 'expected an object')
  const proto = Object.getPrototypeOf(value)
  if (proto !== Object.prototype && proto !== null) invalid(path, 'expected a plain object')
  const obj = value as Record<string, unknown>
  for (const key of Object.keys(obj)) {
    if (!keys.includes(key) && !optionalKeys.includes(key)) invalid(path, `unexpected field "${key.slice(0, 75)}"`)
  }
  for (const key of keys) {
    if (!Object.hasOwn(obj, key)) invalid(path, `missing field "${key}"`)
  }
  return obj
}

function string(value: unknown, path: string, max: number, nonEmpty = false): string {
  if (typeof value !== 'string' || value.length > max || (nonEmpty && value.trim().length === 0)) {
    invalid(path, `expected a string of ${nonEmpty ? '1' : '0'}–${max} characters`)
  }
  // Text is always rendered as text. Control characters can corrupt a file or UI.
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) invalid(path, 'control characters are not allowed')
  return value
}

function number(value: unknown, path: string, max = MAX_AMOUNT, integer = false, min = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isSafeInteger(value))) {
    invalid(path, `expected a ${integer ? 'whole ' : ''}number from ${min} to ${max}`)
  }
  return value
}

function bool(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') invalid(path, 'expected true or false')
  return value
}

function enumValue<T extends string>(value: unknown, allowed: readonly T[], path: string): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) invalid(path, 'unrecognized option')
  return value as T
}

function array(value: unknown, path: string, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) invalid(path, `expected an array of at most ${max} items`)
  // Sparse arrays cannot be represented by valid JSON and are rejected explicitly.
  for (let i = 0; i < value.length; i++) {
    if (!Object.hasOwn(value, i)) invalid(path, 'array contains an empty item')
  }
  return value
}

const stateKeys = [
  'role', 'customer', 'product', 'quantity', 'unitPrice', 'discount', 'threshold', 'stock', 'reserved',
  'delivered', 'replenished', 'quoteStatus', 'invoiceStatus', 'invoiceQuantity', 'invoiceTotal',
  'payment', 'currency', 'notes', 'history',
] as const

function validateState(value: unknown, path: string): BusinessState {
  const crmKeys = ['crmStage', 'crmQuotationCreated'] as const
  const purchaseKeys = ['purchaseStatus', 'purchaseSupplier', 'purchaseQuantity', 'purchaseUnitPrice'] as const
  const s = object(value, stateKeys, path, ['deliveredBeforeReceipt', ...crmKeys, ...purchaseKeys, ...CONTACT_KEYS, ...PROJECT_KEYS, ...MRP_KEYS])
  const n = (key: string, max = MAX_AMOUNT, integer = false) => number(s[key], `${path}.${key}`, max, integer)
  const state: BusinessState = {
    role: enumValue(s.role, roles, `${path}.role`),
    customer: string(s.customer, `${path}.customer`, 256),
    product: string(s.product, `${path}.product`, 256, true),
    quantity: n('quantity', MAX_AMOUNT, true),
    unitPrice: n('unitPrice'),
    discount: n('discount', 100),
    threshold: n('threshold', 100),
    stock: n('stock', MAX_AMOUNT, true),
    reserved: n('reserved', MAX_AMOUNT, true),
    delivered: n('delivered', MAX_AMOUNT, true),
    replenished: n('replenished', MAX_AMOUNT, true),
    quoteStatus: enumValue(s.quoteStatus, quoteStatuses, `${path}.quoteStatus`),
    invoiceStatus: enumValue(s.invoiceStatus, invoiceStatuses, `${path}.invoiceStatus`),
    invoiceQuantity: n('invoiceQuantity', MAX_AMOUNT, true),
    invoiceTotal: n('invoiceTotal'),
    payment: n('payment'),
    currency: string(s.currency, `${path}.currency`, 12, true),
    notes: array(s.notes, `${path}.notes`, MAX_EVENTS).map((note, i) => string(note, `${path}.notes[${i}]`, 1000)),
    history: array(s.history, `${path}.history`, MAX_EVENTS).map((entry, i) => {
      const p = `${path}.history[${i}]`
      const event = object(entry, ['action', 'role', 'message'], p)
      return {
        action: string(event.action, `${p}.action`, 128, true),
        role: enumValue(event.role, roles, `${p}.role`),
        message: string(event.message, `${p}.message`, 1000),
      }
    }),
  }
  if (Object.hasOwn(s, 'deliveredBeforeReceipt')) {
    state.deliveredBeforeReceipt = number(s.deliveredBeforeReceipt, `${path}.deliveredBeforeReceipt`, MAX_AMOUNT, true)
    if (state.replenished === 0 || state.deliveredBeforeReceipt > state.delivered) {
      invalid(`${path}.deliveredBeforeReceipt`, 'delivery checkpoint is inconsistent with receipts or delivered units')
    }
  }
  if (crmKeys.some(key => Object.hasOwn(s, key))) {
    state.crmStage = enumValue(s.crmStage, crmStages, `${path}.crmStage`)
    state.crmQuotationCreated = bool(s.crmQuotationCreated, `${path}.crmQuotationCreated`)
  }
  if (purchaseKeys.some(key => Object.hasOwn(s, key))) {
    state.purchaseStatus = enumValue(s.purchaseStatus, purchaseStatuses, `${path}.purchaseStatus`)
    state.purchaseSupplier = string(s.purchaseSupplier, `${path}.purchaseSupplier`, 160, true)
    state.purchaseQuantity = number(s.purchaseQuantity, `${path}.purchaseQuantity`, 1_000_000, true, 1)
    state.purchaseUnitPrice = number(s.purchaseUnitPrice, `${path}.purchaseUnitPrice`, 1_000_000)
  }
  if (CONTACT_KEYS.some(key => Object.hasOwn(s, key))) {
    state.contactCompany = string(s.contactCompany, `${path}.contactCompany`, 160, true)
    state.contactSaved = bool(s.contactSaved, `${path}.contactSaved`)
    state.contactKind = enumValue(s.contactKind, CONTACT_KINDS, `${path}.contactKind`)
    state.contactName = string(s.contactName, `${path}.contactName`, 160)
    state.contactEmail = string(s.contactEmail, `${path}.contactEmail`, 254)
    state.contactPosition = string(s.contactPosition, `${path}.contactPosition`, 160)
  }
  if (PROJECT_KEYS.some(key => Object.hasOwn(s, key))) {
    state.projectName = string(s.projectName, `${path}.projectName`, 160, true)
    state.surveyDone = bool(s.surveyDone, `${path}.surveyDone`)
    state.projectTaskName = string(s.projectTaskName, `${path}.projectTaskName`, 160)
    state.projectAssignee = string(s.projectAssignee, `${path}.projectAssignee`, 160)
    state.taskBlockedBySurvey = bool(s.taskBlockedBySurvey, `${path}.taskBlockedBySurvey`)
    state.projectTaskStage = enumValue(s.projectTaskStage, PROJECT_STAGES, `${path}.projectTaskStage`)
    state.projectTaskStatus = enumValue(s.projectTaskStatus, PROJECT_STATUSES, `${path}.projectTaskStatus`)
  }
  if (MRP_KEYS.some(key => Object.hasOwn(s, key))) {
    state.mrpProduct = string(s.mrpProduct, `${path}.mrpProduct`, 160, true)
    state.mrpOrderQuantity = number(s.mrpOrderQuantity, `${path}.mrpOrderQuantity`, 250_000, true, 1)
    const quantities = [
      'mrpBomPanels','mrpBomHardware','mrpInitialPanels','mrpInitialHardware','mrpPanelsStock','mrpHardwareStock',
      'mrpPanelsReserved','mrpHardwareReserved','mrpPanelsConsumed','mrpHardwareConsumed','mrpFinishedStock',
    ] as const
    for (const key of quantities) state[key] = number(s[key], `${path}.${key}`, 1_000_000, true)
    state.mrpOrderStatus = enumValue(s.mrpOrderStatus, MRP_ORDER_STATUSES, `${path}.mrpOrderStatus`)
    state.mrpQualityStatus = enumValue(s.mrpQualityStatus, MRP_QUALITY_STATUSES, `${path}.mrpQualityStatus`)
    state.mrpQualityFailures = number(s.mrpQualityFailures, `${path}.mrpQualityFailures`, 1, true)
    state.mrpReworkCount = number(s.mrpReworkCount, `${path}.mrpReworkCount`, 1, true)
    state.mrpEquipmentStatus = enumValue(s.mrpEquipmentStatus, MRP_EQUIPMENT_STATUSES, `${path}.mrpEquipmentStatus`)
    state.mrpMaintenanceStatus = enumValue(s.mrpMaintenanceStatus, MRP_MAINTENANCE_STATUSES, `${path}.mrpMaintenanceStatus`)
    state.mrpMaintenanceRequired = bool(s.mrpMaintenanceRequired, `${path}.mrpMaintenanceRequired`)
  }
  const moduleProblem = extendedStateProblem(state)
  if (moduleProblem) invalid(path, moduleProblem)
  // Reject impossible quantities that could leave a lesson in an unrecoverable state.
  if (state.reserved > state.stock) invalid(`${path}.reserved`, 'reservation exceeds available stock')
  if (state.delivered + state.reserved > state.quantity) invalid(`${path}.delivered`, 'delivered and reserved units exceed the order')
  if (state.invoiceQuantity > state.delivered) invalid(`${path}.invoiceQuantity`, 'invoice exceeds delivered units')
  if (state.payment > state.invoiceTotal + 0.0000001) invalid(`${path}.payment`, 'payment exceeds the invoice')
  return state
}

const recordFields = [
  'lessonId', 'revision', 'mode', 'state', 'completed', 'hintsUsed', 'solutionRevealed', 'updatedAt',
] as const

/** Known, current production missions cannot resume another scenario's snapshot.
 * Unknown and older revisions remain structurally valid for version-1 portability;
 * the app's existing revision gate prevents them from resuming as a current lesson. */
export function mrpMissionProgressProblem(state: BusinessState, lesson: Lesson, completed: boolean): string | undefined {
  const seed = lesson.seed
  const hasMrp = MRP_KEYS.some(key => Object.hasOwn(state,key))
  if (!seed.mrpProduct) return hasMrp ? 'Manufacturing data does not belong to this lesson.' : undefined
  if (!hasMrp || !state.mrpProduct) return 'Manufacturing data required by this lesson is missing.'
  if (state.mrpProduct !== seed.mrpProduct ||
      state.mrpInitialPanels !== seed.mrpInitialPanels || state.mrpInitialHardware !== seed.mrpInitialHardware ||
      state.mrpMaintenanceRequired !== seed.mrpMaintenanceRequired ||
      (state.mrpQualityStatus === 'notRequired') !== (seed.mrpQualityStatus === 'notRequired')) {
    return 'Manufacturing scenario does not match this lesson’s fixed product, opening stock or required gates.'
  }
  const seededStage = MRP_ORDER_STATUSES.indexOf(seed.mrpOrderStatus!)
  const actualStage = MRP_ORDER_STATUSES.indexOf(state.mrpOrderStatus!)
  if (actualStage < seededStage || ((seededStage >= MRP_ORDER_STATUSES.indexOf('reserved')) && state.mrpOrderQuantity !== seed.mrpOrderQuantity)) {
    return 'Manufacturing order cannot regress before the seeded stage or change its reserved batch quantity.'
  }
  if (completed && (state.mrpOrderStatus !== 'done' || !evaluate(state,lesson.criteria).every(check=>check.passed))) {
    return 'Manufacturing completion must satisfy the current lesson criteria.'
  }
  return undefined
}

function validateRecord(value: unknown, path: string): ProgressRecord {
  const record = object(value, recordFields, path)
  const lessonId = string(record.lessonId, `${path}.lessonId`, 128, true)
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(lessonId)) invalid(`${path}.lessonId`, 'invalid lesson identifier')
  const revision = number(record.revision, `${path}.revision`, Number.MAX_SAFE_INTEGER, true, 1)
  const state = validateState(record.state, `${path}.state`)
  const completed = bool(record.completed, `${path}.completed`)
  const lesson = lessons.find(candidate=>candidate.id===lessonId && candidate.revision===revision)
  if (lesson) {
    const issue = mrpMissionProgressProblem(state, lesson, completed)
    if (issue) invalid(path, issue)
  }
  return {
    lessonId, revision,
    mode: enumValue(record.mode, modes, `${path}.mode`),
    state, completed,
    hintsUsed: number(record.hintsUsed, `${path}.hintsUsed`, 10000, true),
    solutionRevealed: bool(record.solutionRevealed, `${path}.solutionRevealed`),
    updatedAt: number(record.updatedAt, `${path}.updatedAt`, Number.MAX_SAFE_INTEGER, true),
  }
}

export function recordKey(lessonId: string, mode: Mode): string {
  return `${lessonId}:${mode}`
}

export function emptyProgress(): ProgressData {
  return { version: PROGRESS_VERSION, records: [] }
}

/** Returns a fresh validated copy: unknown or malformed fields never propagate. */
export function validateProgress(value: unknown): ProgressData {
  const data = object(value, ['version', 'records'], 'root')
  if (data.version !== PROGRESS_VERSION) invalid('version', 'unsupported format version; update the app or use a compatible export')
  const seen = new Set<string>()
  const records = array(data.records, 'records', MAX_RECORDS).map((entry, i) => {
    const record = validateRecord(entry, `records[${i}]`)
    const key = recordKey(record.lessonId, record.mode)
    if (seen.has(key)) invalid(`records[${i}]`, 'duplicate lesson and learning mode')
    seen.add(key)
    return record
  })
  return { version: PROGRESS_VERSION, records }
}

function checkSize(text: string): void {
  // Fast character check also prevents unnecessarily encoding huge inputs.
  if (typeof text !== 'string' || text.length > MAX_PROGRESS_BYTES || new TextEncoder().encode(text).byteLength > MAX_PROGRESS_BYTES) {
    throw new Error('Progress file is too large. Maximum file size is 4 MiB.')
  }
}

export function exportProgress(data: ProgressData): string {
  const text = JSON.stringify(validateProgress(data), null, 2)
  checkSize(text)
  return text
}

/** Parses and validates only. Import never mutates local storage until the UI confirms. */
export function importProgress(text: string): ProgressData {
  checkSize(text)
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('Progress file is not valid JSON. Existing progress has not been changed.')
  }
  return validateProgress(value)
}

export function findProgress(data: ProgressData, lessonId: string, mode: Mode, revision?: number): ProgressRecord | undefined {
  return data.records.find(r => r.lessonId === lessonId && r.mode === mode && (revision === undefined || r.revision === revision))
}

export function upsertProgress(data: ProgressData, record: ProgressRecord): ProgressData {
  const current = validateProgress(data)
  const next = validateRecord(record, 'record')
  const key = recordKey(next.lessonId, next.mode)
  return validateProgress({ version: PROGRESS_VERSION, records: [...current.records.filter(r => recordKey(r.lessonId, r.mode) !== key), next] })
}

/** When a mode is specified, other modes and lessons remain untouched. */
export function resetProgress(data: ProgressData, lessonId: string, mode?: Mode): ProgressData {
  const current = validateProgress(data)
  return { version: PROGRESS_VERSION, records: current.records.filter(r => r.lessonId !== lessonId || (mode !== undefined && r.mode !== mode)) }
}

export type ConflictStrategy = 'newest' | 'local' | 'imported' | 'replace'

/**
 * Keep modes independent. For automatic conflict resolution prefer the newer
 * revision; when revisions match, prefer the later timestamp (ties favor local).
 */
export function mergeProgress(local: ProgressData, imported: ProgressData, strategy: ConflictStrategy = 'newest'): ProgressData {
  const incoming = validateProgress(imported)
  const existing = validateProgress(local)
  if (strategy === 'replace') return incoming
  const records = new Map(existing.records.map(record => [recordKey(record.lessonId, record.mode), record]))
  for (const record of incoming.records) {
    const key = recordKey(record.lessonId, record.mode)
    const prior = records.get(key)
    if (!prior || strategy === 'imported' || (strategy === 'newest' &&
      (record.revision > prior.revision || (record.revision === prior.revision && record.updatedAt > prior.updatedAt)))) {
      records.set(key, record)
    }
  }
  return validateProgress({ version: PROGRESS_VERSION, records: [...records.values()] })
}

/** Unknown lessons and revisions remain exportable as stale records. */
export function partitionByRevision(data: ProgressData, lessons: ReadonlyArray<{ id: string; revision: number }>): { compatible: ProgressData; stale: ProgressData } {
  const clean = validateProgress(data)
  const revisions = new Map(lessons.map(lesson => [lesson.id, lesson.revision]))
  const compatible = emptyProgress()
  const stale = emptyProgress()
  for (const record of clean.records) {
    (record.revision === revisions.get(record.lessonId) ? compatible : stale).records.push(record)
  }
  return { compatible, stale }
}

function storageFailure(message: string, cause?: unknown): Error {
  const detail = cause instanceof Error ? ` (${cause.message})` : ''
  return new Error(`${message}${detail}. Export your progress to keep a backup.`)
}

/** Adapter interface additionally permits a small in-memory test backend. */
export interface ProgressBackend {
  read(): Promise<unknown>
  write(data: ProgressData): Promise<void>
}

interface WriteRevision { time: number; id: string }
interface PendingWrite { version: 1; revision: WriteRevision; data: ProgressData }
interface VersionedBackend {
  readVersioned(): Promise<{ data: unknown; revision: unknown }>
  writeVersioned(next: PendingWrite): Promise<boolean>
}
interface JournalStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function parseRevision(value: unknown): WriteRevision {
  const entry = object(value, ['time', 'id'], 'write revision')
  const time = number(entry.time, 'write revision.time', Number.MAX_SAFE_INTEGER, true, 1)
  const id = string(entry.id, 'write revision.id', 100, true)
  return { time, id }
}

function compareRevision(a: WriteRevision, b?: WriteRevision): number {
  return !b ? 1 : a.time - b.time || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
}

function browserBackend(): ProgressBackend & VersionedBackend {
  function open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(storageFailure('Browser-local storage is unavailable'))
        return
      }
      let request: IDBOpenDBRequest
      try {
        request = indexedDB.open(DB_NAME, DB_VERSION)
      } catch (error) {
        reject(storageFailure('Could not open browser-local storage', error))
        return
      }
      let settled = false
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE)
      }
      request.onblocked = () => {
        settled = true
        reject(storageFailure('Storage is blocked by another open tab'))
      }
      request.onerror = () => {
        settled = true
        reject(storageFailure('Could not open browser-local storage', request.error))
      }
      request.onsuccess = () => {
        const db = request.result
        if (settled) {
          db.close()
          return
        }
        db.onversionchange = () => db.close()
        resolve(db)
      }
    })
  }

  async function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await open()
    try {
      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode)
        let result: T
        tx.onabort = () => reject(storageFailure('Progress storage transaction was aborted', tx.error))
        tx.onerror = () => reject(storageFailure('Progress storage transaction failed', tx.error))
        tx.oncomplete = () => resolve(result)
        let request: IDBRequest<T>
        try {
          request = run(tx.objectStore(STORE))
        } catch (error) {
          tx.abort()
          reject(storageFailure('Progress storage request failed', error))
          return
        }
        request.onsuccess = () => { result = request.result }
        request.onerror = () => reject(storageFailure('Progress storage request failed', request.error))
      })
    } finally {
      db.close()
    }
  }

  return {
    read: () => transaction('readonly', store => store.get(CURRENT_KEY)),
    write: async data => {
      // Await the transaction (not only put.onsuccess) to confirm a durable commit.
      await transaction('readwrite', store => store.put(data, CURRENT_KEY))
    },
    readVersioned: async () => {
      let revision: unknown
      const data = await transaction('readonly', store => {
        const meta = store.get(REVISION_KEY)
        meta.onsuccess = () => { revision = meta.result }
        return store.get(CURRENT_KEY)
      })
      return { data, revision }
    },
    writeVersioned: async next => {
      let accepted = false
      await transaction('readwrite', store => {
        const meta = store.get(REVISION_KEY)
        meta.addEventListener('success', () => {
          try {
            const current = meta.result === undefined ? undefined : parseRevision(meta.result)
            // Atomic compare/write across tabs. An old queued write may never
            // overwrite an already committed newer revision.
            const order = compareRevision(next.revision, current)
            accepted = order >= 0
            if (order > 0) {
              store.put(next.data, CURRENT_KEY)
              store.put(next.revision, REVISION_KEY)
            }
          } catch {
            store.transaction.abort()
          }
        })
        return meta
      })
      return accepted
    },
  }
}

/** Serializes writes in invocation order and snapshots before the caller can mutate. */
export function createProgressStore(backend: ProgressBackend = browserBackend()): {
  loadProgress(): Promise<ProgressData>
  saveProgress(data: ProgressData): Promise<void>
} {
  let queue: Promise<void> = Promise.resolve()
  return {
    async loadProgress() {
      await queue
      let stored: unknown
      try {
        stored = await backend.read()
      } catch (error) {
        throw storageFailure('Could not load saved progress', error)
      }
      if (stored === undefined) return emptyProgress()
      try {
        const clean = validateProgress(stored)
        // The stored data obeys the same export boundary; malformed data remains intact.
        checkSize(JSON.stringify(clean, null, 2))
        return clean
      } catch (error) {
        throw storageFailure('Stored progress is incompatible or damaged; it has not been overwritten', error)
      }
    },
    async saveProgress(data) {
      const snapshot = validateProgress(data)
      checkSize(JSON.stringify(snapshot, null, 2))
      const write = queue.then(async () => {
        try {
          await backend.write(snapshot)
        } catch (error) {
          throw storageFailure('Progress was not saved on this device', error)
        }
      })
      // A failing write is visible to this caller, but never permanently blocks later writes.
      queue = write.catch(() => {})
      await write
    },
  }
}

export class ProgressWriteConflict extends Error {
  constructor() {
    super('Progress was superseded by a newer write in another tab. Export your progress to keep this version.')
    this.name = 'ProgressWriteConflict'
  }
}

/** Single, bounded write-ahead snapshot; backup format and legacy IDB data stay unchanged.
 * A newer write represents a replacement, not a record-level merge (including resets/imports).
 */
export function createJournaledProgressStore(
  backend: VersionedBackend,
  storage: () => JournalStorage,
  newId: () => string = () => globalThis.crypto.randomUUID(),
  now: () => number = Date.now,
) {
  let queue: Promise<void> = Promise.resolve()
  let lastRevision: WriteRevision | undefined

  function pending(): PendingWrite | undefined {
    const raw = storage().getItem(PENDING_PROGRESS_KEY)
    if (raw === null) return undefined
    checkSize(raw)
    const entry = object(JSON.parse(raw), ['version', 'revision', 'data'], 'pending progress')
    if (entry.version !== 1) throw new Error('Unsupported pending progress version')
    const data = validateProgress(entry.data)
    checkSize(JSON.stringify(data, null, 2))
    return { version: 1, revision: parseRevision(entry.revision), data }
  }

  function clearMatching(revision: WriteRevision) {
    try {
      const current = pending()
      if (current && compareRevision(current.revision, revision) === 0)
        storage().removeItem(PENDING_PROGRESS_KEY)
    } catch { /* Cleanup is best-effort; a committed revision makes a leftover journal harmless. */ }
  }

  function commit(next: PendingWrite): Promise<boolean> {
    const write = queue.then(async () => {
      try {
        const accepted = await backend.writeVersioned(next)
        clearMatching(next.revision)
        return accepted
      } catch (error) {
        throw storageFailure('Progress was not saved on this device', error)
      }
    })
    queue = write.then(() => {}, () => {})
    return write
  }

  return {
    async loadProgress(onRecoveryFailure?: (error: unknown) => void): Promise<ProgressData> {
      await queue
      const stored = await backend.readVersioned()
      let durable: ProgressData
      let committed: WriteRevision | undefined
      try {
        durable = stored.data === undefined ? emptyProgress() : validateProgress(stored.data)
        checkSize(JSON.stringify(durable, null, 2))
        committed = stored.revision === undefined ? undefined : parseRevision(stored.revision)
      } catch (error) {
        throw storageFailure('Stored progress is incompatible or damaged; it has not been overwritten', error)
      }
      lastRevision = committed
      let next: PendingWrite | undefined
      try { next = pending() } catch { /* Never replay invalid or unavailable journal data. */ }
      if (next) {
        if (compareRevision(next.revision, committed) > 0) {
          lastRevision = next.revision
          let accepted = false
          let recoveryError: unknown
          try { accepted = await commit(next) } catch (error) { recoveryError = error }
          // Another tab can have committed a newer snapshot during recovery.
          const after = await backend.readVersioned().catch(() => undefined)
          if (after?.revision !== undefined) {
            const revision = parseRevision(after.revision)
            if (compareRevision(revision, next.revision) >= 0) {
              lastRevision = revision
              const recovered = validateProgress(after.data)
              checkSize(JSON.stringify(recovered, null, 2))
              return recovered
            }
          }
          if (accepted) return next.data
          // The prior durable data and the journal were both validated. Keep
          // the uncommitted snapshot available for export rather than showing
          // a seeded empty lesson. The journal remains for a future retry.
          if (recoveryError) {
            onRecoveryFailure?.(recoveryError)
            return next.data
          }
          throw storageFailure('Could not load the newer saved progress')
        }
        clearMatching(next.revision)
      }
      return durable
    },
    /** Stages before the first promise/microtask; the returned promise still
     * acknowledges only transaction.oncomplete, not the journal.
     */
    stageAndSave(data: ProgressData): { recoverable: boolean; committed: Promise<void> } {
      const snapshot = validateProgress(data)
      checkSize(JSON.stringify(snapshot, null, 2))
      let previous: PendingWrite | undefined
      try { previous = pending() } catch {}
      const revision: WriteRevision = {
        time: Math.max(now(), (lastRevision?.time ?? 0) + 1, (previous?.revision.time ?? 0) + 1),
        id: newId(),
      }
      lastRevision = revision
      const next: PendingWrite = { version: 1, revision, data: snapshot }
      let recoverable = false
      try {
        const raw = JSON.stringify(next)
        checkSize(raw)
        storage().setItem(PENDING_PROGRESS_KEY, raw)
        recoverable = true
      } catch { /* IDB can still save when localStorage is disabled or full. */ }
      const committed = commit(next).then(accepted => {
        if (!accepted) throw new ProgressWriteConflict()
      })
      return { recoverable, committed }
    },
  }
}

const browserStore = createJournaledProgressStore(browserBackend(), () => localStorage)
export const loadProgress = browserStore.loadProgress
export const stageAndSaveProgress = browserStore.stageAndSave
