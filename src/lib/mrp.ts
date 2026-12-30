import type { Action, BusinessState, MrpState } from './contracts'

export const MRP_ORDER_STATUSES = ['draft','confirmed','reserved','inProgress','produced','done'] as const
export const MRP_QUALITY_STATUSES = ['notRequired','pending','failed','passed'] as const
export const MRP_EQUIPMENT_STATUSES = ['ready','fault','underMaintenance'] as const
export const MRP_MAINTENANCE_STATUSES = ['none','requested','inProgress','done'] as const
export const MRP_KEYS = [
  'mrpProduct','mrpOrderQuantity','mrpBomPanels','mrpBomHardware','mrpOrderStatus',
  'mrpInitialPanels','mrpInitialHardware','mrpPanelsStock','mrpHardwareStock',
  'mrpPanelsReserved','mrpHardwareReserved','mrpPanelsConsumed','mrpHardwareConsumed','mrpFinishedStock',
  'mrpQualityStatus','mrpQualityFailures','mrpReworkCount','mrpEquipmentStatus','mrpMaintenanceStatus','mrpMaintenanceRequired',
] as const satisfies readonly (keyof MrpState)[]

export const MRP_RECIPE = { product:'Office Desk', panels:2, hardware:4 } as const
const MAX_STOCK = 1_000_000
const MAX_QUANTITY = MAX_STOCK / MRP_RECIPE.hardware
const whole = (value: unknown, max = MAX_STOCK): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max
const validQuantity = (value: unknown): value is number => whole(value, MAX_QUANTITY) && value > 0
const completeProblem = 'Manufacturing data must be valid and complete.'
const stockProblem = 'Manufacturing quantities violate component and finished-stock conservation.'
const maintenanceProblem = 'Maintenance request and work-center availability are inconsistent.'
const qualityProblem = 'Quality inspection, rework and production status are inconsistent.'

/** The shared atomic-state boundary used by dispatch and progress import. A legacy
 * snapshot has no MRP keys; a partial or impossible bundle must never become a legacy flow. */
export function mrpStateProblem(state: Partial<MrpState>): string | undefined {
  if (!MRP_KEYS.some(key => Object.hasOwn(state,key))) return undefined
  if (!MRP_KEYS.every(key => Object.hasOwn(state,key))) return completeProblem
  const m = state as MrpState
  if (m.mrpProduct !== MRP_RECIPE.product || !validQuantity(m.mrpOrderQuantity) ||
      !MRP_ORDER_STATUSES.includes(m.mrpOrderStatus) || !MRP_QUALITY_STATUSES.includes(m.mrpQualityStatus) ||
      !MRP_EQUIPMENT_STATUSES.includes(m.mrpEquipmentStatus) || !MRP_MAINTENANCE_STATUSES.includes(m.mrpMaintenanceStatus) ||
      typeof m.mrpMaintenanceRequired !== 'boolean' ||
      ![m.mrpInitialPanels,m.mrpInitialHardware,m.mrpPanelsStock,m.mrpHardwareStock,m.mrpPanelsReserved,
        m.mrpHardwareReserved,m.mrpPanelsConsumed,m.mrpHardwareConsumed,m.mrpFinishedStock].every(v=>whole(v)) ||
      !whole(m.mrpQualityFailures,1) || !whole(m.mrpReworkCount,1)) return completeProblem

  const hasBom = m.mrpBomPanels === MRP_RECIPE.panels && m.mrpBomHardware === MRP_RECIPE.hardware
  const noBom = m.mrpBomPanels === 0 && m.mrpBomHardware === 0
  if ((!hasBom && !noBom) || (m.mrpOrderStatus !== 'draft' && !hasBom)) return completeProblem

  const panels = m.mrpOrderQuantity * m.mrpBomPanels
  const hardware = m.mrpOrderQuantity * m.mrpBomHardware
  const reserved = m.mrpOrderStatus === 'reserved' || m.mrpOrderStatus === 'inProgress'
  const produced = m.mrpOrderStatus === 'produced' || m.mrpOrderStatus === 'done'
  if (m.mrpPanelsReserved !== (reserved ? panels : 0) ||
      m.mrpHardwareReserved !== (reserved ? hardware : 0) ||
      m.mrpPanelsConsumed !== (produced ? panels : 0) ||
      m.mrpHardwareConsumed !== (produced ? hardware : 0) ||
      m.mrpPanelsStock + m.mrpPanelsConsumed !== m.mrpInitialPanels ||
      m.mrpHardwareStock + m.mrpHardwareConsumed !== m.mrpInitialHardware ||
      m.mrpPanelsReserved > m.mrpPanelsStock || m.mrpHardwareReserved > m.mrpHardwareStock ||
      m.mrpFinishedStock !== (m.mrpOrderStatus === 'done' ? m.mrpOrderQuantity : 0)) return stockProblem

  if (!m.mrpMaintenanceRequired) {
    if (m.mrpEquipmentStatus !== 'ready' || m.mrpMaintenanceStatus !== 'none') return maintenanceProblem
  } else {
    const equipment = m.mrpMaintenanceStatus === 'done' ? 'ready' : m.mrpMaintenanceStatus === 'inProgress' ? 'underMaintenance' : 'fault'
    if (m.mrpEquipmentStatus !== equipment) return maintenanceProblem
  }
  if ((m.mrpOrderStatus === 'inProgress' || produced) && m.mrpEquipmentStatus !== 'ready') return maintenanceProblem

  const initialCheck = m.mrpQualityFailures === 0 && m.mrpReworkCount === 0
  const reworked = m.mrpQualityFailures === 1 && m.mrpReworkCount === 1
  const failureAwaitingRework = m.mrpQualityFailures === 1 && m.mrpReworkCount === 0
  switch (m.mrpQualityStatus) {
    case 'notRequired': if (!initialCheck) return qualityProblem; break
    case 'pending': if (!(initialCheck || (produced && reworked))) return qualityProblem; break
    case 'failed': if (!produced || !failureAwaitingRework) return qualityProblem; break
    case 'passed': if (!produced || !reworked) return qualityProblem; break
  }
  if (m.mrpOrderStatus === 'done' && m.mrpQualityStatus !== 'passed' && m.mrpQualityStatus !== 'notRequired') return qualityProblem
  return undefined
}

export interface MrpSeedOptions {
  quantity:number; panels:number; hardware:number; qualityRequired?:boolean; maintenanceRequired?:boolean;
  stage?:'draft'|'confirmed'|'reserved'|'produced';
}

/** Seeds share the fixed training recipe, but order quantity and stock differ per mission.
 * Produced seeds represent inspections after physical component consumption, not finished goods. */
export function createMrpSeed(options: MrpSeedOptions): MrpState {
  const {quantity,panels,hardware,qualityRequired=false,maintenanceRequired=false,stage='draft'} = options
  if (!['draft','confirmed','reserved','produced'].includes(stage)) throw new Error(completeProblem)
  const hasBom = stage !== 'draft'
  const requiredPanels = quantity * MRP_RECIPE.panels
  const requiredHardware = quantity * MRP_RECIPE.hardware
  const reserved = stage === 'reserved'
  const produced = stage === 'produced'
  const seed: MrpState = {
    mrpProduct:MRP_RECIPE.product, mrpOrderQuantity:quantity,
    mrpBomPanels:hasBom?MRP_RECIPE.panels:0, mrpBomHardware:hasBom?MRP_RECIPE.hardware:0,
    mrpOrderStatus:stage,
    mrpInitialPanels:panels,mrpInitialHardware:hardware,
    mrpPanelsStock:panels-(produced?requiredPanels:0),mrpHardwareStock:hardware-(produced?requiredHardware:0),
    mrpPanelsReserved:reserved?requiredPanels:0,mrpHardwareReserved:reserved?requiredHardware:0,
    mrpPanelsConsumed:produced?requiredPanels:0,mrpHardwareConsumed:produced?requiredHardware:0,mrpFinishedStock:0,
    mrpQualityStatus:qualityRequired?'pending':'notRequired',mrpQualityFailures:0,mrpReworkCount:0,
    mrpEquipmentStatus:maintenanceRequired?'fault':'ready',mrpMaintenanceStatus:'none',mrpMaintenanceRequired:maintenanceRequired
  }
  const problem = mrpStateProblem(seed)
  if (problem) throw new Error(problem)
  return seed
}

type Outcome = {ok:boolean;message:string}
const ok = (message:string):Outcome => ({ok:true,message})
const fail = (message:string):Outcome => ({ok:false,message})
const manufactureRole = 'Switch to Manufacturer for this production action.'
const maintenanceRole = 'Switch to Maintenance technician to process the repair.'

/** Transaction operates on an isolated next copy from the dispatcher. This mission
 * deliberately models full reservation, one operation, an optional fixed defect and one
 * corrective request. No automated procurement, partial batches or real ERP writes. */
export function applyMrpAction(state:BusinessState,next:BusinessState,action:Action):Outcome {
  if (!state.mrpProduct) return fail('This scenario has no manufacturing order.')
  const m=state as BusinessState & MrpState
  const n=next as BusinessState & MrpState
  const manufacturer = m.role === 'manufacturer'
  const technician = m.role === 'maintenance-technician'
  const draftOrConfirmed = m.mrpOrderStatus === 'draft' || m.mrpOrderStatus === 'confirmed'
  switch(action.type) {
    case 'mrpSaveBom': {
      if (!manufacturer) return fail(manufactureRole)
      if (m.mrpOrderStatus !== 'draft') return fail('The BoM is locked after order confirmation.')
      if (action.panelsPerUnit !== MRP_RECIPE.panels || action.hardwarePerUnit !== MRP_RECIPE.hardware) return fail('This desk recipe requires two panels and four hardware units per desk.')
      n.mrpBomPanels=MRP_RECIPE.panels;n.mrpBomHardware=MRP_RECIPE.hardware
      return ok('Bill of materials saved: two panels and four hardware units per desk.')
    }
    case 'mrpEditOrder': {
      if (!manufacturer) return fail(manufactureRole)
      if (!draftOrConfirmed) return fail('Order quantity is locked after components are reserved.')
      if (!validQuantity(action.quantity)) return fail('Enter a positive whole production quantity (up to 250,000).')
      n.mrpOrderQuantity=action.quantity
      return ok('Manufacturing order quantity updated.')
    }
    case 'mrpConfirmOrder': {
      if (!manufacturer) return fail(manufactureRole)
      if (m.mrpOrderStatus !== 'draft') return fail('Only a draft manufacturing order can be confirmed.')
      if (m.mrpBomPanels !== MRP_RECIPE.panels || m.mrpBomHardware !== MRP_RECIPE.hardware) return fail('Save the bill of materials before confirming the order.')
      n.mrpOrderStatus='confirmed'
      return ok('Manufacturing order confirmed. Switch to Warehouse operator and check availability on the order.')
    }
    case 'mrpReserveComponents': {
      if (m.role !== 'warehouse') return fail('Switch to Warehouse operator to reserve manufacturing components.')
      if (m.mrpOrderStatus !== 'confirmed') return fail('Confirm the manufacturing order before reserving its components.')
      const panels=m.mrpOrderQuantity*m.mrpBomPanels,hardware=m.mrpOrderQuantity*m.mrpBomHardware
      if (panels>m.mrpPanelsStock || hardware>m.mrpHardwareStock) return fail('Not enough components for the full batch. Reduce the order quantity before reserving.')
      n.mrpPanelsReserved=panels;n.mrpHardwareReserved=hardware;n.mrpOrderStatus='reserved'
      return ok('Components reserved for this manufacturing order; physical stock is unchanged.')
    }
    case 'mrpStartWork': {
      if (!manufacturer) return fail(manufactureRole)
      if (m.mrpOrderStatus !== 'reserved') return fail('Reserve the complete component batch before starting work.')
      if (m.mrpEquipmentStatus !== 'ready') return fail('Work center unavailable. Complete its corrective maintenance request before starting work.')
      n.mrpOrderStatus='inProgress'
      return ok('Manufacturing work order started at the assembly work center.')
    }
    case 'mrpCompleteWork': {
      if (!manufacturer) return fail(manufactureRole)
      if (m.mrpOrderStatus !== 'inProgress') return fail('Start the work order before completing production.')
      if (m.mrpEquipmentStatus !== 'ready') return fail('Work center unavailable. Complete its corrective maintenance request before starting work.')
      n.mrpPanelsConsumed=m.mrpPanelsReserved;n.mrpHardwareConsumed=m.mrpHardwareReserved
      n.mrpPanelsStock=m.mrpPanelsStock-m.mrpPanelsReserved;n.mrpHardwareStock=m.mrpHardwareStock-m.mrpHardwareReserved
      n.mrpPanelsReserved=0;n.mrpHardwareReserved=0;n.mrpOrderStatus='produced'
      return ok(m.mrpQualityStatus==='pending'?'Work completed. Components consumed; finished goods await quality inspection.':'Work completed. Components consumed; finished goods await production posting.')
    }
    case 'mrpRecordQuality': {
      if (m.role !== 'quality-inspector') return fail('Switch to Quality inspector to record the inspection.')
      if (m.mrpOrderStatus !== 'produced' || m.mrpQualityStatus !== 'pending') return fail('Complete production and any required rework before recording a pending quality check.')
      if (typeof action.passed !== 'boolean') return fail('Choose Pass or Fail for the observed quality result.')
      if (m.mrpReworkCount===0) {
        if (action.passed) return fail('A loose fitting was observed. Record Fail before correcting the batch.')
        n.mrpQualityStatus='failed';n.mrpQualityFailures=1
        return ok('Quality check failed. Finished goods remain blocked until rework and a successful recheck.')
      }
      if (!action.passed) return fail('The fitting is secure after rework. Record Pass for the observed result.')
      n.mrpQualityStatus='passed'
      return ok('Quality recheck passed. The manufactured batch can be posted to finished stock.')
    }
    case 'mrpRework': {
      if (!manufacturer) return fail(manufactureRole)
      if (m.mrpOrderStatus!=='produced' || m.mrpQualityStatus!=='failed') return fail('Record the failed quality check before reworking this batch.')
      n.mrpReworkCount=1;n.mrpQualityStatus='pending'
      return ok('Loose fitting corrected. Request a quality recheck; no extra materials were consumed.')
    }
    case 'mrpMarkDone': {
      if (!manufacturer) return fail(manufactureRole)
      if (m.mrpOrderStatus!=='produced') return fail('Complete the manufacturing work order before posting finished goods.')
      if (m.mrpQualityStatus!=='notRequired' && m.mrpQualityStatus!=='passed') return fail('Finished goods are blocked until the required quality inspection passes.')
      n.mrpFinishedStock=m.mrpOrderQuantity;n.mrpOrderStatus='done'
      return ok('Manufacturing order marked Done. Finished goods are now available in stock.')
    }
    case 'mrpRequestMaintenance': {
      if (!manufacturer && !technician) return fail('Switch to Manufacturer or Maintenance technician to request repair.')
      if (!m.mrpMaintenanceRequired || m.mrpEquipmentStatus!=='fault' || m.mrpMaintenanceStatus!=='none') return fail('No unresolved work-center fault requires a new maintenance request.')
      n.mrpMaintenanceStatus='requested'
      return ok('Corrective maintenance requested for the assembly work center.')
    }
    case 'mrpStartMaintenance': {
      if (!technician) return fail(maintenanceRole)
      if (m.mrpMaintenanceStatus!=='requested') return fail('Create the corrective maintenance request first.')
      n.mrpMaintenanceStatus='inProgress';n.mrpEquipmentStatus='underMaintenance'
      return ok('Corrective repair started. The work center remains unavailable.')
    }
    case 'mrpCompleteMaintenance': {
      if (!technician) return fail(maintenanceRole)
      if (m.mrpMaintenanceStatus!=='inProgress') return fail('Start the corrective repair before marking it repaired.')
      n.mrpMaintenanceStatus='done';n.mrpEquipmentStatus='ready'
      return ok('Corrective repair completed. The assembly work center is available again.')
    }
    default:return fail('Unknown business action.')
  }
}
