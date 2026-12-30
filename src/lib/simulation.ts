import type {
  Action, ActionResult, BusinessState, CheckResult, Criterion, Lesson, Role,
} from './contracts'
import { applyMrpAction, mrpStateProblem } from './mrp'
export { createMrpSeed, MRP_KEYS, MRP_ORDER_STATUSES, MRP_QUALITY_STATUSES, MRP_EQUIPMENT_STATUSES, MRP_MAINTENANCE_STATUSES } from './mrp'

/** Teaching limits keep money and quantities exact and prevent unbounded inputs. */
const MAX_UNITS = 1_000_000
const MAX_UNIT_PRICE = 1_000_000
const MAX_MONEY = MAX_UNITS * MAX_UNIT_PRICE
const ROLES = ['salesperson', 'manager', 'warehouse', 'accountant', 'buyer', 'project-manager', 'manufacturer', 'quality-inspector', 'maintenance-technician'] as const
const CRM_STAGES = ['new', 'qualified', 'won'] as const
const PURCHASE_STATUSES = ['draft', 'sent', 'confirmed'] as const
export const CONTACT_KINDS = ['contact', 'invoice', 'delivery'] as const
export const PROJECT_STAGES = ['todo', 'inProgress', 'review'] as const
export const PROJECT_STATUSES = ['notCreated', 'waiting', 'inProgress', 'done'] as const
export const PROJECT_ASSIGNEES = ['Maya Chen', 'Omar Idrissi'] as const
export const CONTACT_KEYS = ['contactCompany','contactSaved','contactKind','contactName','contactEmail','contactPosition'] as const
export const PROJECT_KEYS = ['projectName','surveyDone','projectTaskName','projectAssignee','taskBlockedBySurvey','projectTaskStage','projectTaskStatus'] as const
const textField = (value: unknown, max = 160): value is string => typeof value === 'string' && value.trim() === value &&
  value.length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value)
const validEmail = (value: unknown): value is string => textField(value, 254) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const validAssignee = (value: unknown): value is string => typeof value === 'string' && (PROJECT_ASSIGNEES as readonly string[]).includes(value)
const QUOTE_STATUSES = ['draft', 'sent', 'approval', 'approved', 'confirmed'] as const
const INVOICE_STATUSES = ['none', 'draft', 'posted', 'paid'] as const

const unitCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= MAX_UNITS
const isAmount = (value: unknown, max = MAX_MONEY): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max
const cents = (amount: number): number => Math.round((amount + Number.EPSILON) * 100)
const roundMoney = (amount: number): number => cents(amount) / 100
const roundedAmount = (value: unknown, max = MAX_MONEY): value is number =>
  isAmount(value, max) && Math.abs(value - roundMoney(value)) < 1e-8

function cloneState(state: BusinessState): BusinessState {
  // Explicit copies also work when the UI passes a Svelte reactive proxy.
  return { ...state, notes: [...state.notes], history: state.history.map(event => ({ ...event })) }
}

/** Initializes a lesson without sharing any mutable references with its seed. */
export function seedState(lesson: Lesson): BusinessState {
  return cloneState(lesson.seed)
}

/** Currency values have two decimal places. Percentage discounts use basis points.
 * Round once on the line total (half-up); integer multiplication avoids floating errors. */
function amountFor(state: BusinessState, quantity: number): number {
  const gross = BigInt(quantity) * BigInt(cents(state.unitPrice))
  const net = gross * BigInt(10_000 - cents(state.discount))
  return Number((net + 5000n) / 10_000n) / 100
}

export function quoteTotal(state: BusinessState): number {
  return amountFor(state, state.quantity)
}

/** The procurement value is kept distinct from customer revenue and invoice amounts. */
export function purchaseTotal(state: BusinessState): number {
  return Number(BigInt(state.purchaseQuantity ?? 0) * BigInt(cents(state.purchaseUnitPrice ?? 0))) / 100
}

function amountText(state: BusinessState, amount: number): string {
  return `${amount.toFixed(2)} ${state.currency}`
}

function fail(state: BusinessState, message: string): ActionResult {
  return { state, ok: false, message }
}

function done(state: BusinessState, next: BusinessState, action: Action, message: string): ActionResult {
  // History is a learning/audit trail; do not mutate the previous transaction.
  next.history = [...next.history.slice(-499), { action: action.type, role: state.role, message }]
  return { state: next, ok: true, message }
}

function roleAllowed(state: BusinessState, ...roles: Role[]): boolean {
  return roles.includes(state.role)
}

/**
 * Validate optional module bundles as a whole, including cross-document relationships.
 * Shared with progress imports so malformed extended state cannot be silently discarded
 * or turned into a legacy (unlinked) flow. The base legacy snapshot contract is unchanged.
 */
export function extendedStateProblem(state: BusinessState): string | undefined {
  if (state.crmStage !== undefined || state.crmQuotationCreated !== undefined) {
    if (!state.crmStage || !CRM_STAGES.includes(state.crmStage) || typeof state.crmQuotationCreated !== 'boolean') {
      return 'CRM stage and linked quotation flag must be a valid complete pair.'
    }
    if (state.crmStage === 'new' && state.crmQuotationCreated) return 'Qualify the opportunity before creating its quotation.'
    if (!state.crmQuotationCreated && state.quoteStatus !== 'draft') return 'The opportunity must have a linked quotation before a sales document can advance.'
    if (state.crmStage === 'won' && (!state.crmQuotationCreated || state.quoteStatus !== 'confirmed')) {
      return 'A won opportunity requires a linked, confirmed sales order in this exercise.'
    }
  }
  if ([state.purchaseStatus, state.purchaseSupplier, state.purchaseQuantity, state.purchaseUnitPrice].some(value => value !== undefined)) {
    if (!state.purchaseStatus || !PURCHASE_STATUSES.includes(state.purchaseStatus) ||
        typeof state.purchaseSupplier !== 'string' || !state.purchaseSupplier.trim() || state.purchaseSupplier.length > 160 ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(state.purchaseSupplier) ||
        !unitCount(state.purchaseQuantity) || state.purchaseQuantity < 1 ||
        !roundedAmount(state.purchaseUnitPrice, MAX_UNIT_PRICE)) {
      return 'Purchase order status, vendor, quantity and unit price must be valid and complete.'
    }
    if (state.replenished > 0 && state.purchaseStatus !== 'confirmed') return 'Goods cannot be received against an unconfirmed purchase order.'
    if (state.replenished > state.purchaseQuantity) return 'Received units cannot exceed the confirmed purchase quantity.'
  }
  if (CONTACT_KEYS.some(key => state[key] !== undefined)) {
    if (!textField(state.contactCompany) || typeof state.contactSaved !== 'boolean' ||
        !state.contactKind || !CONTACT_KINDS.includes(state.contactKind)) return 'Related contact data must be valid and complete.'
    if (state.contactSaved
      ? !textField(state.contactName) || !validEmail(state.contactEmail) || !textField(state.contactPosition)
      : state.contactName !== '' || state.contactEmail !== '' || state.contactPosition !== '' || state.contactKind !== 'contact') {
      return 'Related contact data must be valid and complete.'
    }
  }
  if (PROJECT_KEYS.some(key => state[key] !== undefined)) {
    if (!textField(state.projectName) || typeof state.surveyDone !== 'boolean' || typeof state.taskBlockedBySurvey !== 'boolean' ||
      !state.projectTaskStage || !PROJECT_STAGES.includes(state.projectTaskStage) ||
      !state.projectTaskStatus || !PROJECT_STATUSES.includes(state.projectTaskStatus)) return 'Project task data must be valid and complete.'
    if (state.projectTaskStatus === 'notCreated') {
      if (state.projectTaskName !== '' || state.projectAssignee !== '' || state.taskBlockedBySurvey !== false || state.projectTaskStage !== 'todo') {
        return 'Project task data must be valid and complete.'
      }
    } else {
      if (!textField(state.projectTaskName) || !validAssignee(state.projectAssignee)) return 'Project task data must be valid and complete.'
      const waiting = state.taskBlockedBySurvey && !state.surveyDone
      if (waiting ? state.projectTaskStatus !== 'waiting' || state.projectTaskStage !== 'todo' : state.projectTaskStatus === 'waiting') {
        return 'Project task dependency and status are inconsistent.'
      }
      if (state.projectTaskStatus === 'done' && state.projectTaskStage !== 'review') return 'A completed task must be in Review in this exercise.'
    }
  }
  return mrpStateProblem(state)
}

function invalidState(state: BusinessState): string | undefined {
  if (!ROLES.includes(state.role)) return 'The saved role is invalid. Restart the exercise.'
  if (!QUOTE_STATUSES.includes(state.quoteStatus) || !INVOICE_STATUSES.includes(state.invoiceStatus)) {
    return 'The saved document status is invalid. Restart the exercise.'
  }
  if (!unitCount(state.quantity) || state.quantity < 1 ||
      ![state.stock, state.reserved, state.delivered, state.replenished, state.invoiceQuantity].every(unitCount)) {
    return 'The saved quantities are invalid. Restart the exercise.'
  }
  if (!roundedAmount(state.unitPrice, MAX_UNIT_PRICE) ||
      !roundedAmount(state.discount, 100) || !roundedAmount(state.threshold, 100) ||
      !roundedAmount(state.invoiceTotal) || !roundedAmount(state.payment)) {
    return 'The saved prices, discounts or payments are invalid. Restart the exercise.'
  }
  if (typeof state.customer !== 'string' || !state.customer.trim() ||
      typeof state.product !== 'string' || !state.product.trim() ||
      typeof state.currency !== 'string' || !state.currency.trim()) {
    return 'The saved order is incomplete. Restart the exercise.'
  }
  if (!Array.isArray(state.notes) || !Array.isArray(state.history) ||
      state.notes.some(note => typeof note !== 'string') ||
      state.history.some(event => !event || typeof event.message !== 'string' ||
        typeof event.action !== 'string' || !ROLES.includes(event.role))) {
    return 'The saved transaction history is invalid. Restart the exercise.'
  }
  if (state.deliveredBeforeReceipt !== undefined &&
      (!unitCount(state.deliveredBeforeReceipt) || state.deliveredBeforeReceipt > state.delivered || state.replenished === 0)) {
    return 'The saved delivery-at-receipt checkpoint is inconsistent. Restart the exercise.'
  }
  if (state.reserved > state.stock || state.reserved + state.delivered > state.quantity ||
      state.invoiceQuantity > state.delivered || cents(state.payment) > cents(state.invoiceTotal)) {
    return 'The saved inventory or invoice balances are inconsistent. Restart the exercise.'
  }
  if (state.quoteStatus !== 'confirmed' &&
      (state.reserved > 0 || state.delivered > 0 || state.invoiceStatus !== 'none')) {
    return 'The saved order has fulfillment before confirmation. Restart the exercise.'
  }
  if (state.invoiceStatus === 'none' && (state.invoiceQuantity || state.invoiceTotal || state.payment)) {
    return 'The saved invoice balance has no invoice. Restart the exercise.'
  }
  if (state.invoiceStatus !== 'none' &&
      (state.invoiceQuantity < 1 || cents(state.invoiceTotal) !== cents(amountFor(state, state.invoiceQuantity)))) {
    return 'The saved invoice does not match the delivered line and discount. Restart the exercise.'
  }
  if (state.invoiceStatus === 'draft' && state.payment !== 0) {
    return 'The saved draft invoice already has a payment. Restart the exercise.'
  }
  if ((state.invoiceStatus === 'posted' || state.invoiceStatus === 'paid') &&
      (state.delivered !== state.quantity || state.invoiceQuantity !== state.delivered)) {
    return 'The saved posted invoice does not cover the fully delivered order. Restart the exercise.'
  }
  if (state.invoiceStatus === 'paid' && cents(state.payment) !== cents(state.invoiceTotal)) {
    return 'The saved paid invoice still has an outstanding balance. Restart the exercise.'
  }
  const moduleProblem = extendedStateProblem(state)
  if (moduleProblem) return moduleProblem
  if (state.invoiceStatus === 'posted' && cents(state.payment) === cents(state.invoiceTotal)) {
    return 'The saved posted invoice is fully settled but its status is inconsistent. Restart the exercise.'
  }
  return undefined
}

/** Pure domain transaction. Failure returns the original state (including history unchanged).
 * Passing a lesson restricts actions to the exercise's declared interface. */
export function dispatch(state: BusinessState, action: Action, lesson?: Lesson): ActionResult {
  if (!action || typeof action.type !== 'string') return fail(state, 'Unknown business action.')
  if (lesson && !lesson.actions.includes(action.type)) {
    return fail(state, 'This action is not available in this mission.')
  }

  const problem = invalidState(state)
  if (problem) return fail(state, problem)

  const next = cloneState(state)
  if (action.type.startsWith('mrp')) {
    const outcome = applyMrpAction(state, next, action)
    if (!outcome.ok) return fail(state, outcome.message)
    const nextProblem = mrpStateProblem(next)
    return nextProblem ? fail(state, nextProblem) : done(state, next, action, outcome.message)
  }
  switch (action.type) {
    case 'role': {
      if (!ROLES.includes(action.role)) return fail(state, 'Choose a valid business role.')
      if (action.role === state.role) return { state, ok: true, message: `Already acting as ${action.role}.` }
      next.role = action.role
      return done(state, next, action, `Switched role to ${action.role}.`)
    }

    case 'saveContact': {
      if (!roleAllowed(state, 'salesperson', 'manager')) return fail(state, 'Switch to Salesperson or Manager to save the related contact.')
      if (!state.contactCompany) return fail(state, 'This scenario has no Contacts company.')
      if (!CONTACT_KINDS.includes(action.kind) || !textField(typeof action.name === 'string' ? action.name.trim() : null) ||
        !validEmail(typeof action.email === 'string' ? action.email.trim() : null) || !textField(typeof action.position === 'string' ? action.position.trim() : null)) return fail(state, 'Enter a valid contact name, email and job position.')
      next.contactSaved = true
      next.contactKind = action.kind
      next.contactName = action.name.trim()
      next.contactEmail = action.email.trim()
      next.contactPosition = action.position.trim()
      return done(state, next, action, 'Related contact saved under its parent company.')
    }

    case 'saveProjectTask': {
      if (state.role !== 'project-manager') return fail(state, 'Switch to Project manager to edit this task.')
      if (!state.projectName) return fail(state, 'This scenario has no project.')
      if (state.projectTaskStatus === 'done' || state.projectTaskStage !== 'todo') return fail(state, 'Return the task to To Do before editing its planning fields.')
      if (!textField(typeof action.name === 'string' ? action.name.trim() : null) || action.name.trim() === 'Site survey' || !validAssignee(action.assignee) ||
        typeof action.dependsOnSurvey !== 'boolean') return fail(state, 'Choose a valid task title, assignee and dependency.')
      next.projectTaskName = action.name.trim()
      next.projectAssignee = action.assignee
      next.taskBlockedBySurvey = action.dependsOnSurvey
      next.projectTaskStatus = action.dependsOnSurvey && !state.surveyDone ? 'waiting' : 'inProgress'
      return done(state, next, action, next.projectTaskStatus === 'waiting' ? 'Task saved. Waiting for Site survey to be completed.' : 'Task saved and ready to work.')
    }

    case 'completeSurvey': {
      if (state.role !== 'project-manager') return fail(state, 'Switch to Project manager to edit this task.')
      if (!state.projectName) return fail(state, 'This scenario has no project.')
      if (state.surveyDone) return fail(state, 'Site survey is already marked Done.')
      next.surveyDone = true
      if (state.projectTaskStatus === 'waiting') next.projectTaskStatus = 'inProgress'
      return done(state, next, action, 'Site survey marked Done. Its dependent task can now start.')
    }

    case 'moveProjectTask': {
      if (state.role !== 'project-manager') return fail(state, 'Switch to Project manager to edit this task.')
      if (!state.projectName || state.projectTaskStatus === 'notCreated') return fail(state, 'Create the installation task first.')
      if (state.projectTaskStatus === 'done') return fail(state, 'This task is already marked Done.')
      if (!PROJECT_STAGES.includes(action.stage)) return fail(state, 'Choose an available project stage.')
      if (state.projectTaskStatus === 'waiting' && action.stage !== 'todo') return fail(state, 'Complete Site survey before moving this dependent task.')
      if (action.stage === 'review' && state.projectTaskStage === 'todo') return fail(state, 'Move through In Progress before Review in this exercise.')
      next.projectTaskStage = action.stage
      return done(state, next, action, 'Task stage updated.')
    }

    case 'completeProjectTask': {
      if (state.role !== 'project-manager') return fail(state, 'Switch to Project manager to edit this task.')
      if (!state.projectName || state.projectTaskStatus === 'notCreated') return fail(state, 'Create the installation task first.')
      if (state.projectTaskStatus === 'done') return fail(state, 'This task is already marked Done.')
      if (state.projectTaskStatus === 'waiting') return fail(state, 'Complete Site survey before moving this dependent task.')
      if (state.projectTaskStage !== 'review') return fail(state, 'Move the task to Review before marking it Done.')
      next.projectTaskStatus = 'done'
      return done(state, next, action, 'Installation task marked Done.')
    }

    case 'qualifyOpportunity': {
      if (!roleAllowed(state, 'salesperson', 'manager')) return fail(state, 'Switch to Salesperson or Manager to qualify the opportunity.')
      if (state.crmStage !== 'new') return fail(state, state.crmStage === undefined ? 'This scenario has no CRM opportunity.' : 'This opportunity is already qualified or won.')
      next.crmStage = 'qualified'
      return done(state, next, action, `Opportunity for ${state.customer} qualified. Create its linked quotation from CRM.`)
    }

    case 'createQuotationFromOpportunity': {
      if (!roleAllowed(state, 'salesperson', 'manager')) return fail(state, 'Switch to Salesperson or Manager to create a linked quotation.')
      if (state.crmStage !== 'qualified') return fail(state, 'Qualify the opportunity before creating a quotation.')
      if (state.crmQuotationCreated) return fail(state, 'This opportunity already has a linked quotation. Open it from Sales or the CRM smart button.')
      next.crmQuotationCreated = true
      return done(state, next, action, `Draft quotation linked to the opportunity for ${state.customer}. Continue with the commercial terms in Sales.`)
    }

    case 'markOpportunityWon': {
      if (!roleAllowed(state, 'salesperson', 'manager')) return fail(state, 'Switch to Salesperson or Manager to mark the opportunity won.')
      if (state.crmStage !== 'qualified') return fail(state, state.crmStage === 'won' ? 'This opportunity is already won.' : 'Qualify the opportunity first.')
      if (!state.crmQuotationCreated || state.quoteStatus !== 'confirmed') return fail(state, 'Confirm the linked sales order before marking the opportunity won in this exercise.')
      next.crmStage = 'won'
      return done(state, next, action, `Opportunity for ${state.customer} marked Won. Its linked sales order is confirmed.`)
    }

    case 'editPurchase': {
      if (state.role !== 'buyer') return fail(state, 'Switch to Buyer to edit the request for quotation.')
      if (!state.purchaseStatus) return fail(state, 'This scenario has no purchase request for quotation.')
      if (state.purchaseStatus === 'confirmed') return fail(state, 'A confirmed purchase order cannot be edited in this exercise.')
      if (action.supplier !== undefined) {
        if (typeof action.supplier !== 'string' || !action.supplier.trim() || action.supplier.trim().length > 160 ||
            /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(action.supplier)) {
          return fail(state, 'Enter a valid vendor name (1 to 160 characters).')
        }
        next.purchaseSupplier = action.supplier.trim()
      }
      if (action.quantity !== undefined) {
        if (!unitCount(action.quantity) || action.quantity < 1) return fail(state, 'Purchase quantity must be a positive whole number (up to 1,000,000).')
        next.purchaseQuantity = action.quantity
      }
      if (action.unitPrice !== undefined) {
        if (!roundedAmount(action.unitPrice, MAX_UNIT_PRICE)) return fail(state, 'Purchase unit price must be from 0 to 1,000,000, with at most two decimal places.')
        next.purchaseUnitPrice = roundMoney(action.unitPrice)
      }
      if (next.purchaseSupplier === state.purchaseSupplier && next.purchaseQuantity === state.purchaseQuantity && next.purchaseUnitPrice === state.purchaseUnitPrice) {
        return { state, ok: true, message: 'The request for quotation is unchanged.' }
      }
      next.purchaseStatus = 'draft'
      return done(state, next, action, `Request for quotation updated: ${next.purchaseQuantity} unit(s), ${amountText(state, purchaseTotal(next))}. Send the revised RFQ before confirmation.`)
    }

    case 'sendRfq': {
      if (state.role !== 'buyer') return fail(state, 'Switch to Buyer to send the request for quotation.')
      if (state.purchaseStatus !== 'draft') return fail(state, 'Only a draft RFQ can be sent.')
      next.purchaseStatus = 'sent'
      return done(state, next, action, `RFQ sent to ${state.purchaseSupplier} for ${amountText(state, purchaseTotal(state))}. This is a simulated vendor communication.`)
    }

    case 'confirmPurchase': {
      if (state.role !== 'buyer') return fail(state, 'Switch to Buyer to confirm the purchase order.')
      if (state.purchaseStatus !== 'sent') return fail(state, state.purchaseStatus === 'confirmed' ? 'The purchase order is already confirmed.' : 'Send the request for quotation before confirming the purchase order.')
      next.purchaseStatus = 'confirmed'
      return done(state, next, action, `Purchase order confirmed for ${state.purchaseQuantity} unit(s) from ${state.purchaseSupplier}. Reference it when receiving goods in Inventory.`)
    }

    case 'editQuote': {
      if (!roleAllowed(state, 'salesperson', 'manager')) return fail(state, 'Switch to Salesperson or Manager to edit the quotation.')
      if (state.crmStage !== undefined && !state.crmQuotationCreated) return fail(state, 'Create the linked quotation from CRM first.')
      if (state.quoteStatus === 'confirmed') return fail(state, 'A confirmed order cannot be changed in this exercise.')
      if (action.customer !== undefined) {
        if (typeof action.customer !== 'string' || !action.customer.trim() || action.customer.trim().length > 160) {
          return fail(state, 'Enter a customer name (1 to 160 characters).')
        }
        next.customer = action.customer.trim()
      }
      if (action.quantity !== undefined) {
        if (!unitCount(action.quantity) || action.quantity < 1) return fail(state, 'Quantity must be a positive whole number (up to 1,000,000).')
        next.quantity = action.quantity
      }
      if (action.unitPrice !== undefined) {
        if (!roundedAmount(action.unitPrice, MAX_UNIT_PRICE)) return fail(state, 'Unit price must be between 0 and 1,000,000, with at most two decimal places.')
        next.unitPrice = roundMoney(action.unitPrice)
      }
      if (action.discount !== undefined) {
        if (!roundedAmount(action.discount, 100)) return fail(state, 'Discount must be between 0 and 100%, with at most two decimal places.')
        next.discount = roundMoney(action.discount)
      }
      if (next.customer === state.customer && next.quantity === state.quantity &&
          next.unitPrice === state.unitPrice && next.discount === state.discount) {
        return { state, ok: true, message: 'The quotation is unchanged.' }
      }
      next.quoteStatus = 'draft'
      const approvalReset = state.quoteStatus === 'approval' || state.quoteStatus === 'approved'
      return done(state, next, action, `Quotation updated: ${amountText(next, quoteTotal(next))}. ${approvalReset ? 'Previous approval is no longer valid. ' : ''}Send the updated quotation before confirming.`)
    }

    case 'sendQuote': {
      if (!roleAllowed(state, 'salesperson', 'manager')) return fail(state, 'Switch to Salesperson or Manager to send the quotation.')
      if (state.crmStage !== undefined && !state.crmQuotationCreated) return fail(state, 'Create the linked quotation from CRM first.')
      if (state.quoteStatus !== 'draft') return fail(state, 'Only a draft quotation can be sent.')
      next.quoteStatus = 'sent'
      return done(state, next, action, `Quotation sent to ${state.customer} for ${amountText(state, quoteTotal(state))}.`)
    }

    case 'confirmQuote': {
      if (!roleAllowed(state, 'salesperson', 'manager')) return fail(state, 'Switch to Salesperson or Manager to confirm the quotation.')
      if (state.crmStage !== undefined && !state.crmQuotationCreated) return fail(state, 'Create the linked quotation from CRM first.')
      if (state.quoteStatus === 'approval') {
        return fail(state, state.role === 'manager'
          ? 'Record approval of the pending discount request before confirming the order.'
          : 'This quotation is waiting for Manager approval. Switch roles to review it.')
      }
      if (state.quoteStatus !== 'sent' && state.quoteStatus !== 'approved') {
        return fail(state, state.quoteStatus === 'confirmed' ? 'The order is already confirmed.' : 'Send the draft quotation before confirming it.')
      }
      const overThreshold = cents(state.discount) > cents(state.threshold)
      if (state.quoteStatus === 'sent' && overThreshold && state.role !== 'manager') {
        next.quoteStatus = 'approval'
        return done(state, next, action, `Approval requested: ${state.discount}% exceeds the exercise’s ${state.threshold}% discount threshold. A Manager must approve it before the order can be confirmed.`)
      }
      next.quoteStatus = 'confirmed'
      const stockAvailable = Math.min(state.stock, state.quantity)
      const managerAuthorization = state.quoteStatus === 'sent' && overThreshold && state.role === 'manager'
        ? `Manager authorized the ${state.discount}% discount directly; no additional approval required. `
        : ''
      return done(state, next, action, `${managerAuthorization}Sales order confirmed. ${stockAvailable} of ${state.quantity} units are on hand. Reserve stock in the warehouse.`)
    }

    case 'approveDiscount': {
      if (state.role !== 'manager') return fail(state, 'Only a Manager can approve the discount in this exercise.')
      if (state.quoteStatus !== 'approval') return fail(state, 'There is no discount awaiting approval.')
      next.quoteStatus = 'approved'
      return done(state, next, action, `Manager approved the ${state.discount}% discount. Confirm the approved sales order to continue.`)
    }

    case 'reserveStock': {
      if (!roleAllowed(state, 'warehouse', 'manager')) return fail(state, 'Switch to Warehouse or Manager to reserve stock.')
      if (state.quoteStatus !== 'confirmed') return fail(state, 'Confirm the sales order before reserving stock.')
      const outstanding = state.quantity - state.delivered - state.reserved
      if (outstanding === 0) return fail(state, 'All outstanding units are already reserved or delivered.')
      const available = state.stock - state.reserved
      const additional = Math.min(available, outstanding)
      if (additional <= 0) return fail(state, 'No unreserved stock is available. Receive more stock to fulfill the backorder.')
      next.reserved += additional
      return done(state, next, action, `Reserved ${additional} unit(s). ${outstanding - additional} still await stock; ${next.reserved} are reserved for delivery.`)
    }

    case 'deliverStock': {
      if (!roleAllowed(state, 'warehouse', 'manager')) return fail(state, 'Switch to Warehouse or Manager to deliver stock.')
      if (state.quoteStatus !== 'confirmed') return fail(state, 'Confirm the sales order before delivering stock.')
      if (!unitCount(action.quantity) || action.quantity < 1) return fail(state, 'Delivery quantity must be a positive whole number.')
      if (action.quantity > state.reserved) return fail(state, `Only ${state.reserved} unit(s) are reserved. Reserve more stock first or enter a smaller delivery.`)
      next.reserved -= action.quantity
      next.stock -= action.quantity
      next.delivered += action.quantity
      const remaining = state.quantity - next.delivered
      return done(state, next, action, `Delivered ${action.quantity} unit(s). ${remaining === 0 ? 'Order fully delivered.' : `${remaining} unit(s) remain open on this order.`}`)
    }

    case 'replenish': {
      if (!roleAllowed(state, 'warehouse', 'manager')) return fail(state, 'Switch to Warehouse or Manager to receive stock.')
      if (!unitCount(action.quantity) || action.quantity < 1 ||
          state.stock + action.quantity > MAX_UNITS || state.replenished + action.quantity > MAX_UNITS) {
        return fail(state, 'Receipt quantity must be positive whole units and remain within the 1,000,000-unit teaching limit.')
      }
      if (state.purchaseStatus !== undefined) {
        if (state.purchaseStatus !== 'confirmed') return fail(state, 'Confirm the purchase order before receiving goods.')
        const outstanding = (state.purchaseQuantity ?? 0) - state.replenished
        if (action.quantity > outstanding) return fail(state, `Only ${outstanding} unit(s) remain to receive against the purchase order.`)
      }
      // Capture the actual completed shipments at the first receipt, independent of
      // how many shipments, role switches, or other history entries came before it.
      // Old seeded snapshots already containing receipts cannot reconstruct this checkpoint.
      if (state.replenished === 0) next.deliveredBeforeReceipt = state.delivered
      next.stock += action.quantity
      next.replenished += action.quantity
      return done(state, next, action, `Received ${action.quantity} unit(s). Physical stock is now ${next.stock}; reserve them for the outstanding order if necessary.`)
    }

    case 'createInvoice': {
      if (!roleAllowed(state, 'accountant', 'manager')) return fail(state, 'Switch to Accountant or Manager to create the invoice.')
      if (state.quoteStatus !== 'confirmed') return fail(state, 'Confirm the sales order before invoicing.')
      if (state.invoiceStatus === 'posted' || state.invoiceStatus === 'paid') return fail(state, 'This exercise has one posted invoice. It cannot be changed.')
      if (state.delivered < 1) return fail(state, 'Nothing has been delivered. This exercise invoices delivered quantities only.')
      if (state.invoiceStatus === 'draft' && state.invoiceQuantity === state.delivered) {
        return { state, ok: true, message: 'The draft invoice already includes all delivered units.' }
      }
      next.invoiceStatus = 'draft'
      next.invoiceQuantity = state.delivered
      next.invoiceTotal = amountFor(state, state.delivered)
      return done(state, next, action, `Draft invoice ${state.invoiceStatus === 'draft' ? 'refreshed' : 'created'}: ${next.invoiceQuantity} delivered unit(s), ${amountText(next, next.invoiceTotal)}. This exercise posts only after full delivery.`)
    }

    case 'postInvoice': {
      if (!roleAllowed(state, 'accountant', 'manager')) return fail(state, 'Switch to Accountant or Manager to post the invoice.')
      if (state.invoiceStatus !== 'draft') return fail(state, 'Create a draft invoice before posting.')
      if (state.delivered !== state.quantity) return fail(state, `This exercise posts a single invoice after full delivery. ${state.quantity - state.delivered} unit(s) are still outstanding.`)
      if (state.invoiceQuantity !== state.delivered) return fail(state, 'Refresh the draft invoice to include all delivered units before posting.')
      next.invoiceStatus = state.invoiceTotal === 0 ? 'paid' : 'posted'
      return done(state, next, action, state.invoiceTotal === 0
        ? 'Zero-balance invoice posted and fully settled.'
        : `Invoice posted for ${amountText(state, state.invoiceTotal)}. The outstanding balance is ready for payment.`)
    }

    case 'registerPayment': {
      if (!roleAllowed(state, 'accountant', 'manager')) return fail(state, 'Switch to Accountant or Manager to register payment.')
      if (state.invoiceStatus !== 'posted') return fail(state, state.invoiceStatus === 'paid' ? 'The invoice is already fully paid.' : 'Post the invoice before registering a payment.')
      if (!roundedAmount(action.amount) || cents(action.amount) <= 0) return fail(state, 'Payment must be positive, with at most two decimal places.')
      const due = cents(state.invoiceTotal) - cents(state.payment)
      const incoming = cents(action.amount)
      if (incoming > due) return fail(state, `Payment cannot exceed the outstanding balance of ${amountText(state, due / 100)}.`)
      next.payment = (cents(state.payment) + incoming) / 100
      const remaining = due - incoming
      if (!remaining) next.invoiceStatus = 'paid'
      return done(state, next, action, remaining === 0
        ? 'Payment registered. The invoice is fully paid.'
        : `Partial payment registered. Outstanding balance: ${amountText(state, remaining / 100)}.`)
    }

    default: return fail(state, 'Unknown business action.')
  }
}

function display(value: unknown): string {
  if (Array.isArray(value)) {
    if (value.length === 0) return '(empty)'
    return value.map(item => typeof item === 'object' && item !== null && 'message' in item ? String(item.message) : String(item)).join('; ')
  }
  if (value === undefined) return '(unknown)'
  return String(value)
}

/** Checks inspect state, independent of the click path. Strict comparison avoids false
 * positives from coercion (e.g. the string "10" is not the numeric discount 10). */
export function evaluate(state: BusinessState, criteria: Criterion[]): CheckResult[] {
  return criteria.map(criterion => {
    const actual = state[criterion.field]
    const value = criterion.value
    let passed = false
    switch (criterion.op) {
      case 'eq': passed = actual === value; break
      case 'gte': passed = typeof actual === 'number' && Number.isFinite(actual) && typeof value === 'number' && Number.isFinite(value) && actual >= value; break
      case 'lte': passed = typeof actual === 'number' && Number.isFinite(actual) && typeof value === 'number' && Number.isFinite(value) && actual <= value; break
      case 'includes': {
        if (typeof actual === 'string' && typeof value === 'string') passed = actual.includes(value)
        else if (Array.isArray(actual)) {
          passed = actual.some(item => item === value ||
            (typeof value === 'string' && typeof item === 'object' && item !== null &&
              'message' in item && (String(item.message).includes(value) || String(item.action) === value)))
        }
        break
      }
    }
    return {
      id: criterion.id,
      label: criterion.label,
      passed,
      expected: `${{ eq: '=', gte: '≥', lte: '≤', includes: 'contains' }[criterion.op]} ${display(value)}`,
      actual: display(actual),
    }
  })
}
