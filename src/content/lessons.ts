import type { Action, BusinessState, Criterion, HistoryEvent, Lesson, Platform } from '../lib/contracts'

const odooDocs = 'https://www.odoo.com/documentation/20.0'
const source = (title: string, path: string, note: string) => ({
  title,
  url: odooDocs + '/' + path,
  note,
})

const quotationDoc = source(
  'Odoo 20 — Create quotations',
  'applications/sales/sales/sales_quotations/create_quotations.html',
  'Customer, order lines, quantity, sending and confirming quotations; the lab simplifies the product catalog and customer acceptance.',
)
const discountDoc = source(
  'Odoo 20 — Discounts',
  'applications/sales/sales/products_prices/prices/discounts.html',
  'Percentage discounts on quotation/order lines. The lab’s 10% approval threshold is company-specific, not an Odoo default.',
)
const securityDoc = source(
  'Odoo 20 — Restrict access to data',
  'developer/tutorials/restrict_data_access.html',
  'User groups and access controls are real Odoo concepts. Role switching and the approval gate in this lab are simulated.',
)
const ormDoc = source(
  'Odoo 20 — ORM API',
  'developer/reference/backend/orm.html',
  'Reference for extending Odoo models and constraints. The browser Python exercise is a pure policy function, not a real Odoo module.',
)
const reservationDoc = source(
  'Odoo 20 — Reservation methods',
  'applications/inventory_and_mrp/inventory/shipping_receiving/reservation_methods.html',
  'The manual method separates sales-order confirmation from reserving available goods, as in these exercises.',
)
const manualReservationDoc = {
  title: 'Odoo 20 — Manual reservation (official French documentation)',
  url: odooDocs + '/fr/applications/inventory_and_mrp/inventory/shipping_receiving/reservation_methods/manually.html',
  note: 'Confirmed orders do not automatically reserve inventory when manual reservation is configured.',
}
const deliveryDoc = source(
  'Odoo 20 — One-step receipt and delivery',
  'applications/inventory_and_mrp/inventory/management/incoming/one_step.html',
  'One-step stock receipts and delivery validation; the lab uses one warehouse and one tracked product.',
)
const backorderDoc = source(
  'Odoo 20 — Multi-package shipments',
  'applications/inventory_and_mrp/inventory/shipping_receiving/setup_configuration/multipack.html',
  'Partial quantities and backorder delivery orders. The lab represents the remaining demand numerically; it does not model package records.',
)
const replenishmentDoc = source(
  'Odoo 20 — Replenishment',
  'applications/inventory_and_mrp/inventory/warehouses_storage/replenishment.html',
  'Actual routes can generate purchase or manufacturing orders; the lab simulates a physical receipt without modeling procurement documents.',
)
const invoiceDoc = source(
  'Odoo 20 — Invoicing policies',
  'applications/sales/sales/invoicing/invoicing_policy.html',
  'Ordered vs delivered invoicing policies; these lessons use delivered quantities and wait for the complete delivery before posting one invoice.',
)
const financeDoc = source(
  'Odoo 20 — Customer invoices',
  'applications/finance/accounting/customer_invoices.html',
  'Draft invoices, confirmation and settlement. Real paid status depends on payment and accounting/reconciliation configuration.',
)

const base: BusinessState = {
  role: 'salesperson',
  customer: 'Mosaic Offices',
  product: 'Atlas Task Chair',
  quantity: 1,
  unitPrice: 120,
  discount: 0,
  threshold: 10,
  stock: 30,
  reserved: 0,
  delivered: 0,
  replenished: 0,
  quoteStatus: 'draft',
  invoiceStatus: 'none',
  invoiceQuantity: 0,
  invoiceTotal: 0,
  payment: 0,
  currency: 'EUR',
  notes: [],
  history: [],
}

function snapshot(overrides: Partial<BusinessState> = {}, history: HistoryEvent[] = []): BusinessState {
  return {
    ...base,
    ...overrides,
    // New arrays per lesson so progress cannot mutate the curriculum seed.
    notes: [...(overrides.notes ?? [])],
    history: history.map(event => ({ ...event })),
  }
}

const stage = (action: string, role: BusinessState['role'], message: string): HistoryEvent => ({ action, role, message })
const firstQuote = [
  stage('editQuote', 'salesperson', 'Mosaic Offices requested 50 Atlas Task Chairs at €120 each, with an 8% introductory discount.'),
  stage('sendQuote', 'salesperson', 'Initial quote sent.'),
]
const revisedApproval = [
  ...firstQuote,
  stage('editQuote', 'salesperson', 'Customer requested 12%; the revised quotation replaced the original commercial terms.'),
  stage('sendQuote', 'salesperson', 'Revised quote sent.'),
  stage('confirmQuote', 'salesperson', 'Confirmation requested; custom approval rule flagged the 12% discount.'),
  stage('approveDiscount', 'manager', 'Sales manager approved the revised quotation.'),
]
const confirmation = [
  ...revisedApproval,
  stage('confirmQuote', 'salesperson', 'Customer acceptance recorded and order confirmed.'),
  stage('reserveStock', 'warehouse', 'Reserved 30 of 50 requested chairs; 20 still outstanding.'),
]
const firstDelivery = [
  ...confirmation,
  stage('deliverStock', 'warehouse', 'First shipment validated: 30 chairs delivered. Remaining demand: 20.'),
]
const fullDelivery = [
  ...firstDelivery,
  stage('replenish', 'warehouse', 'Received 20 chairs into warehouse stock.'),
  stage('reserveStock', 'warehouse', 'Reserved the remaining 20 chairs.'),
  stage('deliverStock', 'warehouse', 'Second shipment validated; total delivered: 50 chairs.'),
]

const commonAssumptions = [
  'Independent browser simulation with simplified Odoo-style lists, forms and app navigation, based on Odoo 20.0 documentation; no real Odoo instance, email, customer data, stock operation or money movement.',
  'Atlas Seating and customer records are fictional; one currency (EUR), one tracked product, one warehouse, and no tax or shipping fee.',
  'Snapshots start at the expected handoff from the previous mission; each mission is independently resettable.',
]
const pricingAssumption = 'The 10% discount threshold, role gate and approval statuses are Atlas Seating’s fictional customization, not standard Odoo behavior. A manager confirming a sent quotation directly may authorize a higher discount; a salesperson’s pending request must be explicitly approved.'
const stockAssumption = 'Manual reservation and one-step stock moves are configured. On-hand includes reserved units; reserving does not move physical goods.'
const paymentAssumption = 'To focus on complete delivered-quantity invoicing, one invoice is posted after full delivery and settlement is simplified; real Odoo may invoice partial deliveries or require bank reconciliation.'

function equal(id: string, label: string, field: keyof BusinessState, value: Criterion['value']): Criterion {
  return { id, label, field, op: 'eq', value }
}
const vocab = (term: string, meaning: string) => ({ term, meaning })

const common = {
  revision: 1,
  platform: 'odoo' as const,
  productVersion: '20.0',
  edition: 'Odoo-style training simulation (on-premise target)',
  verification: 'documentation-checked' as const,
}

export const lessons: Lesson[] = [
  {
    ...common,
    id: 'quotation',
    module: 'Sales',
    title: '01 · Prepare a customer quotation',
    level: 'Beginner',
    minutes: 8,
    role: 'salesperson',
    prerequisites: [],
    businessContext: 'You are the new sales assistant at Atlas Seating, a fictional furniture supplier. Mosaic Offices is furnishing a new workspace. The chair catalog lists one Atlas Task Chair at €120; only 30 chairs are currently on hand. A quotation is a commercial offer, not yet a confirmed order.',
    ticket: 'Mosaic Offices needs a quote for 50 Atlas Task Chairs at €120 per unit, with an 8% introductory discount. Send the correct quotation for review. Do not confirm the sale or move any inventory yet.',
    objective: 'Prepare and send a correctly priced quotation while preserving inventory and invoice state.',
    seed: snapshot({ quantity: 1, customer: 'Mosaic Offices', notes: ['Sales ticket AS-001 — new quotation for Mosaic Offices.'] }),
    actions: ['editQuote', 'sendQuote'],
    criteria: [
      equal('customer', 'Customer: Mosaic Offices', 'customer', 'Mosaic Offices'),
      equal('quantity', 'Requested quantity: 50', 'quantity', 50),
      equal('unit-price', 'Unit price: €120', 'unitPrice', 120),
      equal('discount', 'Introductory discount: 8%', 'discount', 8),
      equal('sent', 'Quotation sent (not confirmed)', 'quoteStatus', 'sent'),
      equal('stock-preserved', 'On-hand inventory remains 30', 'stock', 30),
      equal('no-invoice', 'No invoice exists yet', 'invoiceStatus', 'none'),
    ],
    hints: [
      'Open Sales → Orders → Quotations and choose the quote from the list. The Customer and Order Lines fields contain the commercial terms.',
      'Use Quantity, Unit Price and Disc.% in Order Lines. The discount is a percentage, not a fixed euro amount. Multiply €120 × 50 × 0.92.',
      'Set quantity to 50 and discount to 8%, save, verify €5,520, then use Send by Email. Confirmation comes later.',
    ],
    solution: [
      'From the app switcher, open Sales → Orders → Quotations and select the current quotation. Check Customer is Mosaic Offices and the product is Atlas Task Chair.',
      'In Order Lines, set quantity to 50, unit price to €120 and discount to 8%; save the record. The undiscounted value is €6,000 and the offer totals €5,520.',
      'Click Send by Email and confirm Send in the simulated email dialog. The status changes to Quotation Sent. Do not confirm the sale; the customer is still reviewing.',
    ],
    sources: [quotationDoc, discountDoc],
    assumptions: [...commonAssumptions, pricingAssumption, 'The Send by Email dialog records a local state transition only; no email is transmitted. A single pre-created quote is supplied instead of a full document creation workflow.'],
    recap: 'A quotation records proposed commercial terms. Sending alone does not create a firm sales order, reserve chairs or post accounting entries. The customer can still negotiate.',
    vocabulary: [vocab('Quotation', 'A priced offer awaiting acceptance.'), vocab('Order line', 'A product, quantity, price and discount on a commercial document.'), vocab('Line discount', 'Percentage reduction applied to the amount for a product line.')],
  },
  {
    ...common,
    id: 'discount-approval',
    module: 'Sales / Approvals',
    title: '02 · Handle a discount exception',
    level: 'Intermediate',
    minutes: 12,
    role: 'salesperson',
    prerequisites: ['quotation'],
    businessContext: 'Mosaic Offices liked the first offer but requested a 12% discount. Atlas Seating’s fictional sales policy permits salespeople to confirm offers at discounts up to and including 10%. Larger discounts need manager authorization. A manager can directly authorize a sent quotation, but an existing salesperson request must be approved explicitly before final confirmation.',
    ticket: 'Revise the sent quotation to 12%, request confirmation, and obtain manager approval. Keep the 50-chair quantity and €120 unit price unchanged. Hand the approved quotation back to the salesperson without confirming it yet.',
    objective: 'Separate commercial negotiation, permission checks and a manager’s approval. Compare 8%, precisely 10%, and 12% against the policy threshold in the optional technical exercise.',
    seed: snapshot({ quantity: 50, discount: 8, quoteStatus: 'sent', notes: ['Sales ticket AS-002 — revised discount requested after the first quote.'] }, firstQuote),
    actions: ['editQuote', 'sendQuote', 'confirmQuote', 'role', 'approveDiscount'],
    criteria: [
      equal('same-customer', 'Mosaic Offices remains the customer', 'customer', 'Mosaic Offices'),
      equal('same-quantity', 'Original quantity remains 50', 'quantity', 50),
      equal('same-price', 'Unit price remains €120', 'unitPrice', 120),
      equal('discount', 'Revised discount: 12%', 'discount', 12),
      equal('approved', 'Manager approval recorded', 'quoteStatus', 'approved'),
      equal('handoff', 'Handoff to salesperson', 'role', 'salesperson'),
      equal('stock-preserved', 'Inventory remains 30', 'stock', 30),
    ],
    hints: [
      'A 10% threshold is inclusive. The revised discount exceeds the threshold; the salesperson cannot approve it.',
      'Sales → Orders → Quotations contains the sent record. Change Disc.% in Order Lines and save; this returns the lab quotation to draft. Use Send by Email again before requesting confirmation.',
      'As salesperson, set Disc.% to 12%, save, send, and click Confirm. In the navbar switch to Sales manager, use Approve Discount, then switch back to Salesperson; stop at Approved.',
    ],
    solution: [
      'Open the current quotation under Sales → Orders → Quotations. Replace 8% with 12% in Order Lines, save and verify €5,280. Use Send by Email and Send to re-send it.',
      'Click Confirm as salesperson. Atlas Seating’s customized rule routes the quotation to approval instead of confirming it.',
      'Switch to Sales manager in the navbar and click Approve Discount on the pending quote. Then return to Salesperson; final order confirmation is the next mission.',
      'Technical extension: express the threshold and role logic as a small pure function, and test normal, exact-boundary, exceptional and manager cases.',
    ],
    sources: [quotationDoc, discountDoc, securityDoc, ormDoc],
    assumptions: [...commonAssumptions, pricingAssumption, 'Role switching represents handoff between employees. The Python exercise is not installed in Odoo or executed on an ERP server.'],
    recap: 'Business rules depend on both values and authority. A comparison using greater-than instead of greater-than-or-equal avoids accidentally blocking the allowed 10% case. Approval and confirmation remain separate actions.',
    vocabulary: [vocab('Approval gate', 'A configured decision requiring an authorized employee before a business step.'), vocab('Threshold', 'Maximum percentage allowed without escalation.'), vocab('Role', 'A set of permitted operations; not an actual visitor account in this lab.')],
    technical: true,
  },
  {
    ...common,
    id: 'reservation',
    module: 'Sales / Inventory',
    title: '03 · Confirm and reserve the available stock',
    level: 'Beginner',
    minutes: 10,
    role: 'salesperson',
    prerequisites: ['discount-approval'],
    businessContext: 'The customer accepts the manager-approved €5,280 quotation. The chosen Odoo-inspired configuration uses manual reservation. Sales confirmation establishes demand; the warehouse checks whether goods can be reserved to fulfill it.',
    ticket: 'Confirm the approved order for 50 chairs. Hand off to warehouse and reserve the 30 chairs physically available. Do not deliver or replenish anything yet.',
    objective: 'Distinguish confirmed demand, available stock and reserved stock. Understand that reserving 30 still leaves unmet demand of 20.',
    seed: snapshot({ quantity: 50, discount: 12, quoteStatus: 'approved', notes: ['Warehouse ticket AS-003 — manual reservation is required after acceptance.'] }, revisedApproval),
    actions: ['confirmQuote', 'role', 'reserveStock'],
    criteria: [
      equal('confirmed', 'Sales order confirmed', 'quoteStatus', 'confirmed'),
      equal('reserve', '30 on-hand chairs reserved', 'reserved', 30),
      equal('stock', 'On-hand remains 30 until delivery', 'stock', 30),
      equal('no-delivery', 'Nothing shipped yet', 'delivered', 0),
    ],
    hints: [
      'An approved discount does not itself create a confirmed order.',
      'Reservation is an Inventory operation. After confirming the order, switch to Warehouse operator, then open the related Delivery smart button or Inventory → Operations → Deliveries.',
      'Click Confirm on the approved quotation as salesperson. Switch to Warehouse operator and reserve available stock on the delivery form; 30 should be reserved and none delivered.',
    ],
    solution: [
      'Open the approved quotation under Sales → Orders → Quotations. Click Confirm as salesperson, representing the customer’s accepted order.',
      'Switch to Warehouse operator and use the Delivery smart button on the confirmed sales order (or Inventory → Operations → Deliveries, then select the delivery). Reserve stock on the delivery form.',
      'In the delivery Operations tab, verify 30 on hand, all 30 reserved, zero delivered and demand of 50. The remaining unreserved quantity is 20.',
    ],
    sources: [quotationDoc, reservationDoc, manualReservationDoc],
    assumptions: [...commonAssumptions, pricingAssumption, stockAssumption],
    recap: 'Reservation earmarks stock for an order but does not remove it from the warehouse. Odoo can also reserve at confirmation or before a scheduled date; this exercise deliberately chooses the manual method.',
    vocabulary: [vocab('Sales order', 'A confirmed customer purchase commitment.'), vocab('On-hand', 'Physical quantity currently recorded in the warehouse.'), vocab('Reservation', 'Assignment of available stock to particular demand.')],
  },
  {
    ...common,
    id: 'partial-delivery',
    module: 'Inventory',
    title: '04 · Ship a partial delivery',
    level: 'Beginner',
    minutes: 8,
    role: 'warehouse',
    prerequisites: ['reservation'],
    businessContext: 'Mosaic Offices agreed to accept the available 30 chairs today and the balance later. The order remains for 50 chairs. The warehouse must validate exactly what was actually shipped, rather than changing sales demand to match stock.',
    ticket: 'Validate the first shipment of 30 chairs, using the existing reservation. Leave 20 outstanding; do not create an invoice, receive stock, or mark the full demand as delivered.',
    objective: 'Record a truthful partial delivery while preserving remaining demand and physical stock consistency.',
    seed: snapshot({ role: 'warehouse', quantity: 50, discount: 12, reserved: 30, quoteStatus: 'confirmed', notes: ['Warehouse ticket AS-004 — first shipment authorized for 30 chairs.'] }, confirmation),
    actions: ['deliverStock'],
    criteria: [
      equal('ordered', 'Ordered quantity remains 50', 'quantity', 50),
      equal('delivered', 'Exactly 30 chairs shipped', 'delivered', 30),
      equal('reserved', 'Existing reservation consumed', 'reserved', 0),
      equal('stock', 'On-hand inventory is 0', 'stock', 0),
      equal('no-invoice', 'No invoice created in this mission', 'invoiceStatus', 'none'),
    ],
    hints: [
      'Open Inventory → Operations → Deliveries, then choose the delivery. Do not confuse order demand (50) with goods actually available to ship (30).',
      'Delivering goods consumes both their physical stock and their reservation.',
      'In the Operations tab enter 30 for the delivery quantity, then click Validate. Verify 50 ordered minus 30 delivered leaves 20 chairs outstanding.',
    ],
    solution: [
      'With Warehouse operator selected, open Inventory → Operations → Deliveries and choose the linked delivery order. Set quantity to 30 in Operations and click Validate against the existing reservation.',
      'Check that stock and reserved both fall to zero and delivered rises to 30.',
      'The order is not rewritten. A real Odoo partial delivery can create a separate backorder for the remaining 20; the lab displays outstanding demand numerically.',
    ],
    sources: [deliveryDoc, invoiceDoc, backorderDoc],
    assumptions: [...commonAssumptions, stockAssumption, 'Outstanding demand represents the backorder quantity; no separate picking or package record exists in this exercise.'],
    recap: 'Partial delivery changes inventory and delivered quantity but not the original ordered quantity. The difference is the remaining business obligation.',
    vocabulary: [vocab('Delivery order', 'Instruction/document for dispatching goods.'), vocab('Partial delivery', 'A shipment covering less than the original order demand.'), vocab('Backorder', 'Remaining quantity that still needs to be fulfilled.')],
  },
  {
    ...common,
    id: 'backorder',
    module: 'Inventory / Replenishment',
    title: '05 · Receive stock and fulfill the backorder',
    level: 'Intermediate',
    minutes: 10,
    role: 'warehouse',
    prerequisites: ['partial-delivery'],
    businessContext: 'A supplier has delivered 20 additional Atlas Task Chairs. The first shipment was already validated. The warehouse must record the receipt before allocating those new chairs to the remaining demand.',
    ticket: 'Record the receipt of exactly 20 chairs, reserve them for Mosaic Offices, then validate the second delivery. Leave no remaining reservation or unfulfilled quantity.',
    objective: 'Complete the original order by recording actual receipt, reservation and delivery as distinct state changes.',
    seed: snapshot({ role: 'warehouse', quantity: 50, discount: 12, stock: 0, delivered: 30, quoteStatus: 'confirmed', notes: ['Warehouse ticket AS-005 — receipt of 20 chairs has physically arrived.'] }, firstDelivery),
    actions: ['replenish', 'reserveStock', 'deliverStock'],
    criteria: [
      equal('receipt', 'Exactly 20 additional chairs received', 'replenished', 20),
      equal('full-delivery', 'All 50 chairs delivered', 'delivered', 50),
      equal('reserved', 'No outstanding reservation', 'reserved', 0),
      equal('stock', 'No chairs remaining on hand', 'stock', 0),
    ],
    hints: [
      'Remaining demand is 50 − 30 = 20. A new reservation cannot happen until stock has arrived.',
      'Inventory → Operations separates Receipts from Deliveries. Validate the receipt first, then return to the delivery record and reserve the remaining goods.',
      'In Receipts set quantity to 20 and Validate. In Deliveries reserve the 20 now available, then Validate delivery of 20. Verify the delivered total is 50, not 20.',
    ],
    solution: [
      'Open Inventory → Operations → Receipts, select the pending receipt, enter 20 in Operations and click Validate. Stock becomes 20.',
      'Open Inventory → Operations → Deliveries and select the remaining delivery. Reserve the 20 for the outstanding demand on the same sales order.',
      'Enter the delivery quantity of 20 and click Validate. Delivered becomes 50 in total; stock and reservation return to zero.',
    ],
    sources: [replenishmentDoc, deliveryDoc, manualReservationDoc],
    assumptions: [...commonAssumptions, stockAssumption, 'The pre-created receipt represents an already-authorized supplier delivery. Validating it records incoming physical goods only; a full procurement workflow, supplier bill and lead-time planning are not modeled.'],
    recap: 'A purchase suggestion, a physical receipt and allocating goods to an order are different events. Additional receipts allow the outstanding demand to be completed without changing the sales order.',
    vocabulary: [vocab('Receipt', 'Validation of goods physically entering stock.'), vocab('Replenishment', 'Process of restoring inventory to satisfy demand.'), vocab('Remaining demand', 'Ordered quantity minus delivered quantity.')],
  },
  {
    ...common,
    id: 'invoice-payment',
    module: 'Accounting',
    title: '06 · Invoice the delivered goods and record settlement',
    level: 'Intermediate',
    minutes: 12,
    role: 'accountant',
    prerequisites: ['backorder'],
    businessContext: 'All 50 chairs have been delivered. Atlas Seating’s invoicing policy is based on delivered quantities. The full invoice can now be created, checked, posted and settled. The manager-approved discount remains part of the price.',
    ticket: 'Create and post one invoice for all 50 delivered chairs at the agreed price, including the 12% discount. Register the full €5,280 payment without exceeding the amount due.',
    objective: 'Connect the sales agreement and validated deliveries to sales invoicing and the final settlement state.',
    seed: snapshot({ role: 'accountant', quantity: 50, discount: 12, stock: 0, delivered: 50, replenished: 20, quoteStatus: 'confirmed', notes: ['Finance ticket AS-006 — shipment completed; approved payment received.'] }, fullDelivery),
    actions: ['createInvoice', 'postInvoice', 'registerPayment'],
    criteria: [
      equal('invoiced-qty', 'Exactly 50 chairs invoiced', 'invoiceQuantity', 50),
      equal('invoice-total', 'Net invoice value: €5,280', 'invoiceTotal', 5280),
      equal('settlement', 'Paid €5,280 in total', 'payment', 5280),
      equal('invoice-status', 'Invoice fully settled', 'invoiceStatus', 'paid'),
    ],
    hints: [
      'Invoice the delivered quantity using the agreed discount. Amount = quantity × unit price × (1 − discount/100).',
      'Start from Sales → Orders → Orders; Create Invoice opens a draft. Check Invoice Lines and click Confirm to post before registering payment. Do not enter the undiscounted €6,000.',
      'Use Create Invoice from the sales order, verify 50 × €120 × 0.88 = €5,280, click Confirm on the invoice, then Pay and record €5,280 (one payment or several summing to the balance).',
    ],
    solution: [
      'Under Sales → Orders → Orders, open the confirmed order and click Create Invoice after the completed 50-chair delivery. This opens the draft customer invoice.',
      'In the invoice form, check Invoice Lines for 50 chairs and €5,280, then click Confirm to post. The invoice is also reachable from Accounting → Customers → Invoices or the sales order’s Invoices smart button.',
      'Click Pay to open the Register Payment dialog and enter €5,280, then register the payment. Verify the simulated invoice is Paid and the remaining balance is zero.',
    ],
    sources: [invoiceDoc, financeDoc],
    assumptions: [...commonAssumptions, paymentAssumption, 'No tax, journal details, bank statement, real money transfer, credit note or write-off is modeled.'],
    recap: 'Ordered and delivered quantities are distinct invoicing policies. Here the company uses delivered quantities and a simplified settlement. Real accounting requires correct fiscal configuration and payment matching or reconciliation.',
    vocabulary: [vocab('Draft invoice', 'Editable invoice record, not posted yet.'), vocab('Posted invoice', 'Invoice confirmed into accounting records.'), vocab('Outstanding balance', 'Amount still due: invoice total minus recorded payments.'), vocab('Reconciliation', 'Matching recorded payments and accounting/bank entries.')],
  },
  {
    ...common,
    id: 'independent-challenge',
    module: 'Order to cash',
    title: '07 · Independent customer order challenge',
    level: 'Intermediate',
    minutes: 18,
    role: 'salesperson',
    prerequisites: ['invoice-payment'],
    businessContext: 'A new customer, Harbor Coworking, wants 24 Atlas Task Chairs. The unit price for this new offer is €125. The negotiated discount is exactly 10%, the company’s inclusive threshold. Fourteen chairs are on hand, and a confirmed supplier receipt of ten more arrives after the first shipment. The company again invoices delivered quantity and expects full balance settlement.',
    ticket: 'Manage this different order from quotation through payment. Ship the 14 available chairs first, receive the ten remaining, and finish the order without unnecessary manager approval. Invoice the correct net amount and settle it.',
    objective: 'Transfer the learned workflow to a new case with changed numbers and a boundary condition, without following a fixed click sequence.',
    seed: snapshot({ customer: 'Harbor Coworking', unitPrice: 125, stock: 14, notes: ['Independent ticket AS-007 — new customer, new order and exact approval threshold.'] }),
    actions: ['editQuote', 'sendQuote', 'confirmQuote', 'role', 'approveDiscount', 'reserveStock', 'deliverStock', 'replenish', 'createInvoice', 'postInvoice', 'registerPayment'],
    criteria: [
      equal('customer', 'Harbor Coworking is the customer', 'customer', 'Harbor Coworking'),
      equal('quantity', '24 chairs originally ordered', 'quantity', 24),
      equal('price', 'Agreed unit price: €125', 'unitPrice', 125),
      equal('discount', 'Agreed discount: exactly 10%', 'discount', 10),
      equal('confirmed', 'Sales order confirmed', 'quoteStatus', 'confirmed'),
      equal('receipt', '10 additional chairs received', 'replenished', 10),
      equal('first-shipment', '14 chairs shipped before the first receipt', 'deliveredBeforeReceipt', 14),
      equal('delivery', 'All 24 chairs delivered', 'delivered', 24),
      equal('stock', 'No stock or reservation left: on-hand', 'stock', 0),
      equal('reservation', 'No stock or reservation left: reserved', 'reserved', 0),
      equal('invoiced', 'Invoice covers the 24 delivered chairs', 'invoiceQuantity', 24),
      equal('invoice-total', 'Correct invoice: €2,700', 'invoiceTotal', 2700),
      equal('paid', 'Invoice fully settled', 'invoiceStatus', 'paid'),
      equal('paid-total', '€2,700 total payment recorded', 'payment', 2700),
    ],
    hints: [
      'Use the app switcher and the linked business records to apply what you learned about the inclusive discount threshold and the distinct sales, inventory and accounting operations.',
      'At exactly 10% no exception approval is required. Plan two shipments around stock that is actually available.',
      'In Sales, quote and confirm 24 × €125 less 10%; in Inventory, ship 14, receive and ship 10; then create the invoice from the sales order and post and settle €2,700 in Accounting.',
    ],
    solution: [
      'As salesperson, open Sales → Orders → Quotations and edit the record for Harbor Coworking: quantity 24, unit price €125, discount 10%. Save, Send by Email and Confirm; no approval exception should be requested.',
      'Switch to Warehouse operator. Open the linked delivery through the Delivery smart button or Inventory → Operations → Deliveries, reserve and Validate the 14 available chairs. Outstanding demand is ten.',
      'In Inventory → Operations → Receipts, validate receipt of ten; return to Deliveries, reserve the remainder and validate delivery of ten. Check the order quantity remains 24 and delivered quantity is 24.',
      'Switch to Accountant, return to the Sales order and select Create Invoice. Check the draft, Confirm the €2,700 invoice and use Pay to register the full settlement.',
    ],
    sources: [quotationDoc, discountDoc, reservationDoc, deliveryDoc, replenishmentDoc, invoiceDoc, financeDoc],
    assumptions: [...commonAssumptions, pricingAssumption, stockAssumption, paymentAssumption, 'The first stock receipt captures the total already shipped; 14 chairs must be delivered before any receipt. One or several shipments totaling 14 are accepted. If stock is received too early, reset and try again.'],
    recap: 'The same process holds with different quantities, stock and price. At the exact threshold, escalation is not needed. Successful transfer means independently reaching the correct order, inventory and accounting state and explaining why.',
    vocabulary: [vocab('Order to cash', 'Connected sales, fulfillment, invoicing and settlement process.'), vocab('Exception path', 'Workflow triggered only when the ordinary business rules are not satisfied.'), vocab('Transfer challenge', 'Apply prior knowledge to a different realistic problem.')],
  },
]

export interface Track {
  id: Platform
  title: string
  description: string
  status: 'available' | 'planned'
  productVersion: string
  lessonIds: string[]
  officialResource: { title: string; url: string }
}

export const tracks: Track[] = [
  {
    id: 'odoo',
    title: 'Odoo',
    description: 'Seven interactive missions inside a simplified Odoo-style workspace: navigate Sales, Inventory and Accounting records in one furniture-company story.',
    status: 'available',
    productVersion: '20.0 · educational simulation',
    lessonIds: lessons.map(lesson => lesson.id),
    officialResource: {
      title: 'Odoo 20 Sales documentation',
      url: odooDocs + '/applications/sales/sales.html',
    },
  },
  {
    id: 'sap',
    title: 'SAP S/4HANA',
    description: 'Planned guided orientation to order-to-cash, customer/material master data, fulfillment and billing. No SAP instance or executable exercise is provided yet.',
    status: 'planned',
    productVersion: 'Release and deployment edition to be specified during validation',
    lessonIds: [],
    officialResource: {
      title: 'SAP Learning — Discovering SAP S/4HANA Sales',
      url: 'https://learning.sap.com/courses/exploring-sap-s-4hana-sales-essentials/discovering-sap-s-4hana-sales_d8691bd9-64b1-495a-ac6c-85b7a50a0366',
    },
  },
  {
    id: 'salesforce',
    title: 'Salesforce Sales Cloud (CRM)',
    description: 'Planned guided orientation to leads, accounts, contacts and opportunities. CRM pipeline is not an ERP inventory or accounting workflow.',
    status: 'planned',
    productVersion: 'Release to be specified during validation',
    lessonIds: [],
    officialResource: {
      title: 'Trailhead — Track Potential Customers with Leads',
      url: 'https://trailhead.salesforce.com/content/learn/modules/leads_opportunities_lightning_experience/create-and-convert-leads-lightning',
    },
  },
]

// Author-provided successful input paths for deterministic CI; the app evaluates
// outcomes instead of requiring this exact action order. Keep this export out of
// normal lesson interaction code, and never treat it as evidence from a real ERP.
export const referenceActions: Record<string, Action[]> = {
  quotation: [
    { type: 'editQuote', quantity: 50, unitPrice: 120, discount: 8 },
    { type: 'sendQuote' },
  ],
  'discount-approval': [
    { type: 'editQuote', discount: 12 }, { type: 'sendQuote' },
    { type: 'confirmQuote' }, { type: 'role', role: 'manager' },
    { type: 'approveDiscount' }, { type: 'role', role: 'salesperson' },
  ],
  reservation: [
    { type: 'confirmQuote' }, { type: 'role', role: 'warehouse' }, { type: 'reserveStock' },
  ],
  'partial-delivery': [{ type: 'deliverStock', quantity: 30 }],
  backorder: [
    { type: 'replenish', quantity: 20 }, { type: 'reserveStock' }, { type: 'deliverStock', quantity: 20 },
  ],
  'invoice-payment': [
    { type: 'createInvoice' }, { type: 'postInvoice' },
    { type: 'registerPayment', amount: 3000 }, { type: 'registerPayment', amount: 2280 },
  ],
  'independent-challenge': [
    { type: 'editQuote', quantity: 24, unitPrice: 125, discount: 10 }, { type: 'sendQuote' }, { type: 'confirmQuote' },
    { type: 'role', role: 'warehouse' }, { type: 'reserveStock' }, { type: 'deliverStock', quantity: 14 },
    { type: 'replenish', quantity: 10 }, { type: 'reserveStock' }, { type: 'deliverStock', quantity: 10 },
    { type: 'role', role: 'accountant' }, { type: 'createInvoice' }, { type: 'postInvoice' },
    { type: 'registerPayment', amount: 2700 },
  ],
}
