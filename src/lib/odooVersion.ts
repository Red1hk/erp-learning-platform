/** The selected major version is a learning context; core course IDs never depend on it. */
export const odooVersions = ['17', '18', '19', '20'] as const
export type OdooVersion = typeof odooVersions[number]
export const defaultOdooVersion: OdooVersion = '20'
export function parseOdooVersion(value: unknown): OdooVersion {
  return typeof value === 'string' && odooVersions.includes(value as OdooVersion)
    ? value as OdooVersion : defaultOdooVersion
}
export const versionInfo = {
  '17': {
    en: 'Classic product types · tree views · stock-move valuation',
    fr: 'Types de produits classiques · vues tree · valorisation par mouvement',
  },
  '18': {
    en: 'Goods and inventory tracking · list views · stock-move valuation',
    fr: 'Biens et suivi du stock · vues list · valorisation par mouvement',
  },
  '19': {
    en: 'Invoice-level perpetual valuation · declarative constraints · JSON-2 API',
    fr: 'Valorisation permanente à la facturation · contraintes déclaratives · API JSON-2',
  },
  '20': {
    en: 'Production destination packages · invoice-level valuation · API migration',
    fr: 'Colis de destination en production · valorisation à la facturation · migration API',
  }
} as const
export const releaseNotes = (version: OdooVersion) => `https://www.odoo.com/odoo-${version}-release-notes`

/** The documented manual delivery reservation label changed in 20, not the business action. */
export function reservationLabel(version: OdooVersion, language: 'en'|'fr') {
  return version === '20' ? (language === 'fr' ? 'Réserver' : 'Reserve')
    : (language === 'fr' ? 'Vérifier la disponibilité' : 'Check Availability')
}

const KEY = 'erp-lab-odoo-version-exercises-v1'
type StorageLike = Pick<Storage, 'getItem'|'setItem'>
function browserStorage(): StorageLike | undefined { try { return typeof localStorage === 'undefined' ? undefined : localStorage } catch { return undefined } }
export function parseVersionCompletions(raw: string|null, known: readonly string[]): string[] {
  if (!raw || raw.length > 12000) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1
      || !('completed' in value) || !Array.isArray(value.completed)) return []
    return [...new Set(value.completed.filter((id): id is string => typeof id === 'string' && known.includes(id)))]
  } catch { return [] }
}
export function loadVersionCompletions(known: readonly string[], storage = browserStorage()): string[] {
  try { return parseVersionCompletions(storage?.getItem(KEY) ?? null, known) } catch { return [] }
}
export function saveVersionCompletion(id: string, current: readonly string[], known: readonly string[], storage = browserStorage()): {completed:string[],durable:boolean} {
  const completed = [...new Set([...loadVersionCompletions(known, storage), ...current, id].filter(x=>known.includes(x)))]
  if (!known.includes(id)) return {completed,durable:false}
  try {
    if (!storage) return {completed,durable:false}
    storage.setItem(KEY, JSON.stringify({version:1,completed}))
    return {completed,durable:loadVersionCompletions(known, storage).includes(id)}
  } catch { return {completed,durable:false} }
}
