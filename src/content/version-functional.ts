export type FunctionalVersion = '17' | '18' | '19' | '20'
export type ProductType = 'storable' | 'consumable' | 'goods' | 'service' | 'combo'
export type Tracking = 'quantity' | 'lots' | 'serial'
export type ProductDraft = { type: ProductType | ''; tracked: boolean; tracking: Tracking }
export const functionalIds = (version: FunctionalVersion) => ({
  product: version === '17' ? 'product-17' : 'product-18plus',
  valuation: version === '17' || version === '18' ? 'valuation-17-18' : 'valuation-19plus',
  package: 'package-20'
} as const)

export const functionalDocs = {
  product: {
    '17': 'https://www.odoo.com/documentation/17.0/applications/inventory_and_mrp/inventory/product_management/product_tracking/type.html',
    '18': 'https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/inventory/product_management/configure/type.html',
    '19': 'https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/product_management/configure/type.html',
    '20': 'https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/product_management/configure/type.html'
  },
  valuation: {
    '17': 'https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/inventory_valuation/cheat_sheet.html',
    '18': 'https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/inventory_valuation/cheat_sheet.html',
    '19': 'https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/inventory_valuation/cheat_sheet.html',
    '20': 'https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/inventory_valuation/cheat_sheet.html'
  },
  package: 'https://www.odoo.com/odoo-20-release-notes'
} as const

export function productOutcome(version: FunctionalVersion, draft: ProductDraft) {
  const tracked = version === '17' ? draft.type === 'storable' : draft.type === 'goods' && draft.tracked
  const correct = tracked && (version === '17' || draft.tracking === 'quantity')
  return { tracked, correct, stockQuantity: tracked ? 5 : null, replenishment: tracked } as const
}

export type ValuationStage = 'draft' | 'received' | 'reviewed' | 'billed'
export function valuationOutcome(version: FunctionalVersion, stage: ValuationStage) {
  const modern = version === '19' || version === '20'
  const received = stage !== 'draft'
  const billed = stage === 'billed'
  const stockValue = received ? 50 : 0
  const accountingValue = modern ? billed ? 50 : 0 : stockValue
  return { stockValue, accountingValue, difference: stockValue - accountingValue, received, billed, correct: billed }
}
export function advanceValuation(stage: ValuationStage, action: 'receive' | 'review' | 'bill') : ValuationStage {
  if (stage === 'draft' && action === 'receive') return 'received'
  if (stage === 'received' && action === 'review') return 'reviewed'
  if (stage === 'reviewed' && action === 'bill') return 'billed'
  return stage
}

export function packageOutcome(version: FunctionalVersion, destination: string, produced: boolean) {
  const applies = version === '20'
  const packaged = applies && produced && destination !== ''
  return { packaged, packageUnits: packaged ? 4 : 0, finishedUnits: produced ? 4 : 0, correct: packaged && destination === 'PACK-010' }
}
