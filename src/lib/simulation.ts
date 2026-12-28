import type {
  Action, ActionResult, BusinessState, CheckResult, Criterion, Lesson, Role,
} from './contracts'

/** Teaching limits keep money and quantities exact and prevent unbounded inputs. */
const MAX_UNITS = 1_000_000
const MAX_UNIT_PRICE = 1_000_000
const MAX_MONEY = MAX_UNITS * MAX_UNIT_PRICE
const ROLES = ['salesperson', 'manager', 'warehouse', 'accountant'] as const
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
  switch (action.type) {
    case 'role': {
      if (!ROLES.includes(action.role)) return fail(state, 'Choose a valid business role.')
      if (action.role === state.role) return { state, ok: true, message: `Already acting as ${action.role}.` }
      next.role = action.role
      return done(state, next, action, `Switched role to ${action.role}.`)
    }

    case 'editQuote': {
      if (!roleAllowed(state, 'salesperson', 'manager')) return fail(state, 'Switch to Salesperson or Manager to edit the quotation.')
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
      if (state.quoteStatus !== 'draft') return fail(state, 'Only a draft quotation can be sent.')
      next.quoteStatus = 'sent'
      return done(state, next, action, `Quotation sent to ${state.customer} for ${amountText(state, quoteTotal(state))}.`)
    }

    case 'confirmQuote': {
      if (!roleAllowed(state, 'salesperson', 'manager')) return fail(state, 'Switch to Salesperson or Manager to confirm the quotation.')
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
