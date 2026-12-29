/** Coding progress is isolated from functional mission records and their backups. */
const KEY = 'erp-lab-coding-progress-v1'
const MAX_COMPLETIONS = 100
type StorageLike = Pick<Storage, 'getItem' | 'setItem'>
type Snapshot = {version: 1; completed: string[]}

function browserStorage(): StorageLike | undefined {
  try { return typeof localStorage === 'undefined' ? undefined : localStorage }
  catch { return undefined }
}

function validIds(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((id): id is string =>
    typeof id === 'string' && /^[a-z][a-z0-9-]{0,79}$/.test(id)))].slice(0, MAX_COMPLETIONS)
}

/** Return only validated, deduplicated completion identifiers. */
export function loadCodingProgress(storage: StorageLike | undefined = browserStorage()): string[] {
  try {
    const raw=storage?.getItem(KEY)
    if (!raw || raw.length > 16000) return []
    const decoded: unknown = JSON.parse(raw)
    if (!decoded || typeof decoded !== 'object' || !('version' in decoded) ||
        decoded.version !== 1 || !('completed' in decoded)) return []
    return validIds(decoded.completed)
  } catch { return [] }
}

/** Merge prior completions; report durability independently of exercise success. */
export function saveCodingCompletion(id:string, storage: StorageLike | undefined = browserStorage()): {completed:string[]; durable:boolean} {
  const completed = validIds([...loadCodingProgress(storage), id])
  try {
    if (!storage || !completed.includes(id)) return {completed,durable:false}
    const snapshot:Snapshot = {version:1,completed}
    storage.setItem(KEY,JSON.stringify(snapshot))
    return {completed,durable:loadCodingProgress(storage).includes(id)}
  } catch { return {completed,durable:false} }
}
