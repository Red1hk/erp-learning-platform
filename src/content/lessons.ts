import type { Action, BusinessState, Criterion, HistoryEvent, Lesson, Platform } from '../lib/contracts'
import { createMrpSeed } from '../lib/simulation'
import { sapFunctionalIds } from './sap-learning'
import { salesforceFunctionalIds } from './salesforce-learning'

const odooDocs = 'https://www.odoo.com/documentation/20.0'
const source = (title: string, path: string, note: string) => ({
  title,
  url: odooDocs + '/' + path,
  note,
})

const crmDoc = source(
  'Odoo 20 — CRM overview',
  'applications/sales/crm.html',
  'Track opportunities through the pipeline; the lab supplies one pre-created opportunity.',
)
const crmQuotationDoc = {
  title: 'Odoo 20.1 — Create and send quotations (supplementary SaaS documentation)',
  url: 'https://www.odoo.com/documentation/saas-20.1/applications/sales/crm/acquire_leads/send_quotes.html',
  note: 'Create a linked quotation from an opportunity and record Won/Lost. Qualification stages and the lab’s confirmation prerequisite are simplified.',
}
const purchaseDoc = source(
  'Odoo 20 — Requests for quotation',
  'applications/inventory_and_mrp/purchase/manage_deals/rfq.html',
  'Vendor, product lines, RFQ Sent, Confirm Order and linked receipt. The lab uses one vendor order and no vendor bill.',
)
const purchaseReceiptDoc = source(
  'Odoo 20 — Replenish on order',
  'applications/inventory_and_mrp/inventory/warehouses_storage/replenishment/mto.html',
  'Connect confirmed supplier orders to stock receipts and customer fulfillment; the lab requires a manual RFQ, not automatic MTO.',
)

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
  'Actual routes can generate purchase or manufacturing orders; legacy Inventory missions assume authorized receipts; the full capstone instead uses a confirmed PO.',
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

const mrpBomDoc = source('Odoo 20 — Bill of materials','applications/inventory_and_mrp/manufacturing/basic_setup/bill_configuration.html','A BoM defines components and optional operations for manufactured goods. The lab uses one fixed two-component recipe.')
const mrpOrderDoc = source('Odoo 20 — One-step manufacturing','applications/inventory_and_mrp/manufacturing/management/one_step_manufacturing.html','A manufacturing order uses a BoM and production quantity; Produce closes production and registers finished inventory. The lab simplifies intermediate moves and timings.')
const mrpShopDoc = source('Odoo 20 — Shop Floor overview','applications/inventory_and_mrp/manufacturing/shop_floor/shop_floor_overview.html','Work orders at a work center are executed and marked done; maintenance can be requested from Shop Floor. The lab provides one Assembly work order.')
const mrpQualityPointDoc = source('Odoo 20 — Quality control points','applications/inventory_and_mrp/manufacturing/quality_control/quality_control_points.html','Quality control points trigger checks for operations and products, including a manufacturing work order.')
const mrpQualityCheckDoc = source('Odoo 20 — Pass-Fail quality check','applications/inventory_and_mrp/quality/quality_check_types/pass_fail_check.html','A pass or fail records inspection against a condition. Failed checks may lead to quality alerts; this lab adds a mandatory hold and recheck.')
const mrpMaintenanceDoc = source('Odoo 20 — Maintenance requests','applications/inventory_and_mrp/maintenance/maintenance_requests.html','Corrective requests track existing faults; a work-center blocking option can prevent scheduling during maintenance.')
const mrpWorkcenterDoc = source('Odoo 20 — Work centers','applications/inventory_and_mrp/manufacturing/management/using_work_centers.html','Operations are assigned to work centers; equipment and maintenance can be associated with each center.')
const productionAssumptions = [
  'Browser-based Odoo 20-style training simulation with fictional Atlas Seating manufacturing records, not a real Odoo installation. Each mission has an independent inventory snapshot.',
  'One pre-created order, one product, one work center, a fixed recipe of two panels and four hardware units per desk, and one-step manufacturing. Reservation does not consume materials. Assembly consumes the reserved quantities; Produce registers finished stock once.',
  'Role permissions, stage names and gates are simplified teaching rules. The discrete quantity model uses whole units and excludes routing, labor cost and valuation.',
]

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
const crmAssumption = 'The lab preloads one opportunity, uses New → Qualified → Won, and requires a linked quotation before commercial actions and confirmed sale before Won. Teams can configure different stages in real Odoo.'
const purchaseAssumption = 'The buyer sends and confirms one pre-created RFQ at the agreed vendor cost. A confirmed PO is required before warehouse receipts in the full capstone. Vendor billing, purchase approval tiers, taxes and automated replenishment are excluded.'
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
    id: 'crm-opportunity',
    section: 'crm',
    module: 'CRM',
    title: '01 · Qualify a customer opportunity',
    level: 'Beginner',
    minutes: 6,
    role: 'salesperson',
    prerequisites: [],
    businessContext: 'Mosaic Offices has contacted Atlas Seating about a new workspace. Their needs are understood, but they have not accepted an offer.',
    ticket: 'Qualify the Mosaic Offices opportunity and create its linked draft quotation. Leave the opportunity open and the order unconfirmed.',
    objective: 'Recognize the CRM pipeline and connect a qualified opportunity to Sales.',
    seed: snapshot({ crmStage: 'new', crmQuotationCreated: false, notes: ['CRM ticket AS-000 — customer inquiry awaiting qualification.'] }),
    actions: ['qualifyOpportunity', 'createQuotationFromOpportunity'],
    criteria: [
      equal('customer', 'Mosaic Offices is the prospective customer', 'customer', 'Mosaic Offices'),
      equal('qualified', 'Opportunity qualified', 'crmStage', 'qualified'),
      equal('linked', 'Draft quotation linked to the opportunity', 'crmQuotationCreated', true),
      equal('draft', 'Quotation remains draft', 'quoteStatus', 'draft'),
      equal('stock', 'Stock remains 30', 'stock', 30),
    ],
    steps: [
      'Open CRM → Pipeline and select the Mosaic Offices card.',
      'Review the customer and move the opportunity to Qualified.',
      'Use New Quotation to open the linked Sales draft. Stop here.',
    ],
    hints: [
      'An opportunity describes a potential sale; it is not yet an order.',
      'The Qualify button records progress in the pipeline; New Quotation connects the Sales document.',
    ],
    solution: [
      'As Salesperson, open the existing Mosaic Offices opportunity, then select Qualify.',
      'Select New Quotation; verify that the Sales draft has the correct customer. Do not mark the opportunity Won.',
    ],
    sources: [crmDoc, crmQuotationDoc],
    assumptions: [...commonAssumptions, crmAssumption],
    recap: 'CRM records a potential sale and its progress. A linked quotation carries it into Sales, but neither qualification nor creating a draft is a customer commitment.',
    vocabulary: [vocab('Opportunity', 'A potential sale with a customer and identified need.'), vocab('Pipeline', 'Visual stages used to track prospective deals.'), vocab('Qualified', 'A stage indicating that an opportunity is understood enough to pursue.')],
  },
  {
    ...common,
    id: 'quotation',
    section: 'sales',
    module: 'Sales',
    title: '02 · Prepare a customer quotation',
    level: 'Beginner',
    minutes: 8,
    role: 'salesperson',
    prerequisites: ['crm-opportunity'],
    businessContext: 'Mosaic Offices needs chairs for a new workspace. Atlas Seating has 30 chairs on hand; a quotation is an offer, not an order.',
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
    steps: [
      'Open Sales → Orders → Quotations and select the draft.',
      'In Order Lines, enter 50 chairs at €120 and 8% discount.',
      'Save, check the €5,520 total, then Send by Email. Do not confirm.',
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
    section: 'sales',
    module: 'Sales / Approvals',
    title: '03 · Handle a discount exception',
    level: 'Intermediate',
    minutes: 12,
    role: 'salesperson',
    prerequisites: ['quotation'],
    businessContext: 'The customer requests a 12% discount. Atlas Seating allows salespeople to confirm at 10% or less; anything higher requires manager authorization.',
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
    steps: [
      'Open the sent quotation; update the discount to 12% and save.',
      'Send it again, then request confirmation as Salesperson.',
      'Switch to Sales manager and approve the discount.',
      'Return to Salesperson. Leave final confirmation for the next mission.',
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
    id: 'purchase-rfq',
    section: 'purchase',
    module: 'Purchase',
    title: '04 · Request and confirm a supplier quotation',
    level: 'Beginner',
    minutes: 8,
    role: 'buyer',
    prerequisites: ['discount-approval'],
    businessContext: 'Atlas Seating needs 20 extra chairs for the Mosaic Offices order. Cedar Components has offered an agreed purchase cost of €80 per chair.',
    ticket: 'Request 20 Atlas Task Chairs from Cedar Components at €80 each. Send the RFQ, then confirm the purchase order. Do not receive goods yet.',
    objective: 'Distinguish a request for quotation, a purchase order and an actual receipt.',
    seed: snapshot({ role: 'buyer', purchaseStatus: 'draft', purchaseSupplier: 'Cedar Components', purchaseQuantity: 1, purchaseUnitPrice: 0, notes: ['Purchase ticket PO-001 — replenish 20 chairs at the agreed supplier cost.'] }),
    actions: ['editPurchase', 'sendRfq', 'confirmPurchase'],
    criteria: [
      equal('vendor', 'Correct vendor: Cedar Components', 'purchaseSupplier', 'Cedar Components'),
      equal('quantity', '20 chairs ordered from vendor', 'purchaseQuantity', 20),
      equal('cost', 'Agreed unit cost: €80', 'purchaseUnitPrice', 80),
      equal('confirmed', 'Purchase order confirmed', 'purchaseStatus', 'confirmed'),
      equal('stock', 'On-hand stock remains 30', 'stock', 30),
      equal('no-receipt', 'Goods have not been received', 'replenished', 0),
    ],
    steps: [
      'Open Purchase → Orders → Requests for Quotation and select the draft.',
      'Check Vendor; enter 20 chairs at €80 each and Save.',
      'Check the €1,600 purchase total, then Send by Email.',
      'Confirm Order. Leave physical receipt to the warehouse.'
    ],
    hints: [
      'The purchase cost and the customer’s selling price are different values.',
      'Sending an RFQ does not authorize stock to appear. Confirm the RFQ as a purchase order before any linked receipt.',
    ],
    solution: [
      'With Buyer selected, open the RFQ and enter Cedar Components, quantity 20 and unit price €80.',
      'Save the request and send it using the simulated email dialog.',
      'Select Confirm Order. The confirmed PO is a supply commitment; no warehouse movement has happened.',
    ],
    sources: [purchaseDoc, purchaseReceiptDoc],
    assumptions: [...commonAssumptions, purchaseAssumption, 'Vendor acceptance is assumed when Confirm Order is clicked; the training RFQ is pre-created.'],
    recap: 'Procurement is a sequence: request and agree terms; commit to the supplier; then receive physical goods. Neither asking nor ordering increases stock.',
    vocabulary: [vocab('RFQ', 'Request for quotation sent to a vendor for commercial terms.'), vocab('Purchase order', 'Confirmed supplier order, distinct from a customer sales order.'), vocab('Unit cost', 'The supplier price per unit, not the customer selling price.')],
  },
  {
    ...common,
    id: 'reservation',
    section: 'inventory',
    module: 'Sales / Inventory',
    title: '05 · Confirm and reserve the available stock',
    level: 'Beginner',
    minutes: 10,
    role: 'salesperson',
    prerequisites: ['discount-approval'],
    businessContext: 'Mosaic Offices accepts the manager-approved €5,280 offer. Manual reservation is enabled: confirming demand and reserving stock are separate actions.',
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
    steps: [
      'In Sales, open the approved quotation and Confirm.',
      'Switch to Warehouse operator and open the Delivery smart button.',
      'Reserve available stock; check 30 reserved, zero delivered.',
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
    section: 'inventory',
    module: 'Inventory',
    title: '06 · Ship a partial delivery',
    level: 'Beginner',
    minutes: 8,
    role: 'warehouse',
    prerequisites: ['reservation'],
    businessContext: 'The customer accepts the 30 available chairs now and the remaining 20 later. Keep original order demand at 50.',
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
    steps: [
      'Open Inventory → Operations → Deliveries and select the order.',
      'In Operations, set the actual delivery quantity to 30.',
      'Validate; verify 20 still outstanding and stock is zero.',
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
    section: 'inventory',
    module: 'Inventory / Replenishment',
    title: '07 · Receive stock and fulfill the backorder',
    level: 'Intermediate',
    minutes: 10,
    role: 'warehouse',
    prerequisites: ['partial-delivery', 'purchase-rfq'],
    businessContext: 'The supplier delivers 20 chairs after the first 30 were shipped. Record the new supply before fulfilling the remaining order.',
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
    steps: [
      'Open Inventory → Operations → Receipts; validate 20 chairs.',
      'Return to Deliveries and reserve the available 20.',
      'Validate the remaining delivery; confirm all 50 have shipped.',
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
    section: 'accounting',
    module: 'Accounting',
    title: '08 · Invoice the delivered goods and record settlement',
    level: 'Intermediate',
    minutes: 12,
    role: 'accountant',
    prerequisites: ['backorder'],
    businessContext: 'All 50 chairs have shipped at the approved 12% discount. Atlas Seating invoices based on delivered quantity.',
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
    steps: [
      'Open the confirmed Sales order and select Create Invoice.',
      'Check the invoice lines and net total of €5,280; Confirm to post.',
      'Select Pay, enter the outstanding €5,280 and register the payment.',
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
    section: 'capstone',
    module: 'Order to cash',
    title: '09 · Order-to-cash challenge',
    level: 'Intermediate',
    minutes: 18,
    role: 'salesperson',
    prerequisites: ['invoice-payment'],
    businessContext: 'Harbor Coworking wants 24 chairs at €125 each with exactly 10% discount. Stock is 14; the supplier receipt of ten arrives after the first shipment.',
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
    steps: [
      'Prepare the quotation and confirm the order according to the discount policy.',
      'Ship available stock, then receive and deliver the outstanding quantity.',
      'Create, post and settle the customer invoice.',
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
  {
    ...common,
    id: 'full-erp-capstone',
    section: 'capstone',
    module: 'Full ERP workflow',
    title: '10 · Final assessment: opportunity to payment',
    level: 'Intermediate',
    minutes: 25,
    role: 'salesperson',
    prerequisites: ['crm-opportunity', 'quotation', 'discount-approval', 'purchase-rfq', 'reservation', 'partial-delivery', 'backorder', 'invoice-payment', 'independent-challenge'],
    businessContext: 'Riverside Labs wants 30 chairs at €150 each and negotiated a 12% discount. Atlas Seating has 12 chairs available. Cedar Components offers the outstanding 18 at €80 per chair. The supplier arrives after the first shipment.',
    ticket: 'Handle the entire case: qualify the opportunity, link the sales quotation, request and obtain explicit manager approval of the exception, confirm and mark it Won, ship the available chairs first, buy and receive the outstanding stock, complete delivery, invoice the full order, and settle the balance.',
    objective: 'Independently connect CRM, Sales, Purchase, Inventory and Accounting while maintaining correct quantities, permissions and financial values.',
    seed: snapshot({ customer: 'Riverside Labs', unitPrice: 150, stock: 12, crmStage: 'new', crmQuotationCreated: false, purchaseStatus: 'draft', purchaseSupplier: 'Cedar Components', purchaseQuantity: 1, purchaseUnitPrice: 0, notes: ['Capstone ticket AS-010 — new opportunity, approval, supplier order, two shipments and payment.'] }),
    actions: ['qualifyOpportunity', 'createQuotationFromOpportunity', 'editQuote', 'sendQuote', 'confirmQuote', 'role', 'approveDiscount', 'markOpportunityWon', 'reserveStock', 'deliverStock', 'editPurchase', 'sendRfq', 'confirmPurchase', 'replenish', 'createInvoice', 'postInvoice', 'registerPayment'],
    criteria: [
      equal('customer', 'Riverside Labs remains the customer', 'customer', 'Riverside Labs'),
      equal('crm-link', 'Quotation linked to CRM opportunity', 'crmQuotationCreated', true),
      equal('crm-won', 'Opportunity marked Won', 'crmStage', 'won'),
      equal('sales-quantity', '30 chairs ordered by customer', 'quantity', 30),
      equal('sales-price', 'Selling price: €150 per chair', 'unitPrice', 150),
      equal('sales-discount', 'Agreed discount: 12%', 'discount', 12),
      equal('sales-confirmed', 'Sales order confirmed', 'quoteStatus', 'confirmed'),
      { id: 'manager-review', label: 'Explicit discount exception approval recorded', field: 'history', op: 'includes', value: 'approveDiscount' },
      equal('first-shipment', '12 chairs shipped before receipt', 'deliveredBeforeReceipt', 12),
      equal('purchase-vendor', 'Vendor: Cedar Components', 'purchaseSupplier', 'Cedar Components'),
      equal('purchase-quantity', '18 chairs ordered from vendor', 'purchaseQuantity', 18),
      equal('purchase-cost', 'Purchase cost: €80 per chair', 'purchaseUnitPrice', 80),
      equal('purchase-confirmed', 'Purchase order confirmed', 'purchaseStatus', 'confirmed'),
      equal('received', '18 purchased chairs received', 'replenished', 18),
      equal('delivered', 'All 30 chairs delivered', 'delivered', 30),
      equal('stock', 'No stock remaining', 'stock', 0),
      equal('reserved', 'No reservation outstanding', 'reserved', 0),
      equal('invoice-quantity', 'Invoice covers all 30 delivered chairs', 'invoiceQuantity', 30),
      equal('invoice-total', 'Correct discounted invoice: €3,960', 'invoiceTotal', 3960),
      equal('invoice-paid', 'Invoice fully settled', 'invoiceStatus', 'paid'),
      equal('payment', '€3,960 received', 'payment', 3960),
    ],
    steps: [
      'CRM: qualify the opportunity and create the linked quotation.',
      'Sales: set the agreed terms; obtain manager authorization, then confirm and mark the opportunity Won.',
      'Inventory: reserve and deliver only the 12 chairs on hand.',
      'Purchase: send and confirm an RFQ for the missing 18 chairs from Cedar Components.',
      'Inventory: validate receipt, reserve the balance, then finish delivery.',
      'Accounting: create and post the delivered-quantity invoice, then settle it.'
    ],
    hints: [
      'Start with the opportunity, not an unrelated sales draft. A 12% discount is above the company threshold.',
      'Separate selling price (€150) from supplier cost (€80). First deliver existing stock; an ordered quantity is not physically received.',
      'A confirmed PO must exist before receiving goods; invoice only after all customer deliveries are complete.',
      'Calculate net revenue as 30 × €150 × (1 − 0.12).',
    ],
    solution: [
      'Open CRM → Pipeline; qualify Riverside Labs and select New Quotation. Enter 30 chairs at €150 with 12% discount; save and send.',
      'As Salesperson request confirmation; switch to Sales manager to approve the exception, return to Salesperson and confirm. Return to CRM and Mark Won.',
      'As Warehouse operator, reserve the 12 available chairs and validate that delivery before any receipt.',
      'Switch to Buyer and open Purchase → Orders → Requests for Quotation. Set Cedar Components, quantity 18, unit price €80 (€1,440 total), save, send and confirm the order.',
      'As Warehouse operator, open the PO’s Receipt smart button or Inventory → Operations → Receipts; validate 18 chairs, then reserve and validate the outstanding delivery.',
      'As Accountant, create the draft invoice from the Sales order, confirm the €3,960 invoice and record its full payment.',
    ],
    sources: [crmDoc, crmQuotationDoc, quotationDoc, discountDoc, purchaseDoc, purchaseReceiptDoc, reservationDoc, deliveryDoc, invoiceDoc, financeDoc],
    assumptions: [...commonAssumptions, crmAssumption, pricingAssumption, purchaseAssumption, stockAssumption, paymentAssumption, 'The first receipt records the quantity already shipped. Exactly 12 must be delivered before any receipt; one or several initial shipments totaling 12 are accepted.', 'Although the engine permits a manager to authorize and confirm a sent quotation directly, this assessment requires an explicit salesperson exception request and manager approval.'],
    recap: 'A sale originates in CRM, commits customer demand through Sales, secures missing supply through Purchase, moves physical goods through Inventory and closes the receivable through Accounting. This is one connected business process, not five independent forms.',
    vocabulary: [vocab('Cross-module workflow', 'A process where linked records carry business facts across applications.'), vocab('Procure to pay', 'A broader supplier process; this lab covers procurement and receipt but not vendor billing or payment.'), vocab('Order to cash', 'A customer-order process that completes through delivery, invoicing and settlement.')],
  },
  {
    ...common,
    id:'contacts-related-contact', section:'contacts', module:'Contacts',
    title:'11 · Create a related contact',
    level:'Beginner', minutes:7, role:'salesperson', prerequisites:[],
    businessContext:'Mosaic Offices already has a company record. Its new facilities coordinator, Lina Torres, must be registered under that company so colleagues can identify the right person without duplicating the commercial account.',
    ticket:'Add Lina Torres as a regular related Contact under Mosaic Offices. Set her job position to Facilities Coordinator and email to lina.torres@example.org. Keep the existing company and quotation unchanged.',
    objective:'Distinguish an organization record from its individual contact and record their relationship correctly.',
    seed:snapshot({contactCompany:'Mosaic Offices',contactSaved:false,contactKind:'contact',contactName:'',contactPosition:'',contactEmail:'',notes:[]}),
    actions:['saveContact'],
    criteria:[
      equal('parent-company','Parent company remains Mosaic Offices','contactCompany','Mosaic Offices'),
      equal('contact-created','Related contact record saved','contactSaved',true),
      equal('contact-kind','Regular contact, not a separate invoice or delivery address','contactKind','contact'),
      equal('contact-name','Contact name: Lina Torres','contactName','Lina Torres'),
      equal('contact-position','Role: Facilities Coordinator','contactPosition','Facilities Coordinator'),
      equal('contact-email','Email: lina.torres@example.org','contactEmail','lina.torres@example.org'),
      equal('quote-preserved','Commercial quotation remains a draft','quoteStatus','draft'),
    ],
    steps:[
      'Open Contacts and select the existing Mosaic Offices company.',
      'In the Contacts tab, add a related contact rather than opening a separate company.',
      'Choose Contact; enter the person’s name, job position and email, then save.',
      'Open the saved related record to verify its parent company and run the assessment.',
    ],
    hints:[
      'One company can have many people; the parent record carries the commercial relationship.',
      'A regular Contact represents a person. Invoice and delivery contacts serve other address purposes.',
      'The person is Lina Torres, Facilities Coordinator, and the email ends in example.org.',
    ],
    solution:[
      'Open the Mosaic Offices company card. Under Contacts, select Add and keep the Contact type.',
      'Enter Lina Torres / Facilities Coordinator / lina.torres@example.org, then Save. Select the new contact card to inspect the saved values and parent company.',
    ],
    sources:[source('Odoo 20 — Contacts','applications/essentials/contacts.html','Company records and the Contacts tab support related contacts, including regular contacts, invoice and delivery addresses.')],
    assumptions:[
      'Independent browser simulation based on the Odoo 20 Contacts documentation; no real customer data or emails.',
      'One pre-existing company and one editable related-contact slot. This exercise requires a job position and valid email, not universal Odoo required fields. Address and accounting settings are omitted.',
      'Contact information is saved in this mission only. The example.org address is fictional and no actual message is sent.',
    ],
    recap:'Related contacts keep the company as the commercial account while retaining the individual person and their role. This structure is useful to Sales, Purchase and other modules without creating duplicate company records.',
    vocabulary:[vocab('Parent company','The company record that owns related contact records.'),vocab('Related contact','A person or address linked to that company.'),vocab('Invoice address','An address designated for invoices, not simply another employee.')],
  },
  {
    ...common,
    id:'project-task-dependency', section:'project', module:'Project',
    title:'12 · Plan a dependent task',
    level:'Intermediate', minutes:10, role:'project-manager', prerequisites:[],
    businessContext:'Atlas Seating is fitting out Mosaic Offices. Before installation can begin, Maya Chen needs to finish the site survey. Omar Idrissi will install the workstations after the survey, then the manager will review the installation.',
    ticket:'Create Install workstations in Mosaic Offices fit-out, assign it to Omar Idrissi and block it by Site survey. Mark the survey Done, then advance the installation through In Progress to Review and mark it Done.',
    objective:'Manage linked work items, distinguish Kanban stages from task statuses, and observe a dependency release when its prerequisite is completed.',
    seed:snapshot({role:'project-manager',projectName:'Mosaic Offices fit-out',surveyDone:false,projectTaskName:'',projectAssignee:'',taskBlockedBySurvey:false,projectTaskStage:'todo',projectTaskStatus:'notCreated',notes:[]}),
    actions:['saveProjectTask','completeSurvey','moveProjectTask','completeProjectTask'],
    criteria:[
      equal('project','Correct project: Mosaic Offices fit-out','projectName','Mosaic Offices fit-out'),
      equal('task-name','Installation task created','projectTaskName','Install workstations'),
      equal('assignee','Assigned to Omar Idrissi','projectAssignee','Omar Idrissi'),
      equal('dependency','Site survey linked as a predecessor','taskBlockedBySurvey',true),
      equal('survey','Site survey is Done','surveyDone',true),
      equal('review','Installation reached the Review stage','projectTaskStage','review'),
      equal('done','Installation task marked Done','projectTaskStatus','done'),
    ],
    steps:[
      'Open the Mosaic Offices fit-out project card and inspect its task board.',
      'Create Install workstations with Omar Idrissi as assignee; set Blocked by to Site survey and save.',
      'Try advancing the task while Waiting. Close the survey as Done to remove the blocker.',
      'Return to the installation, move to In Progress and then Review; Mark Done.',
    ],
    hints:[
      'A predecessor is work that must finish before its successor can start. Check the Blocked by field.',
      'Waiting is a task status, not a Kanban column; the project’s columns are configurable.',
      'Move the successor to Review before Mark Done (Atlas Seating’s training workflow).',
    ],
    solution:[
      'From the project card, select New and enter Install workstations. Choose Omar Idrissi and Site survey as the blocker; save with status Waiting.',
      'Go back to the Tasks board and open Site survey. Mark Done; the successor changes from Waiting to In Progress status but stays in its To Do column.',
      'Open Install workstations; select the In Progress column, then Review and Mark Done. Return to Tasks to confirm both cards show Done.',
    ],
    sources:[
      source('Odoo 20 — Creating tasks','applications/services/project/tasks/email_alias.html','Task creation, project, assignee and Kanban entry point.'),
      source('Odoo 20 — Task dependencies','applications/services/project/tasks/task_dependencies.html','The Blocked by relationship assigns Waiting until a predecessor is approved, canceled or done.'),
      source('Odoo 20 — Task stages and statuses','applications/services/project/tasks/task_stages_statuses.html','Kanban stages are configurable and distinct from task statuses.'),
    ],
    assumptions:[
      'Independent browser simulation based on Odoo 20 Project documentation; no real Odoo instance.',
      'This project has one survey and one editable successor slot. Stages To Do, In Progress and Review are custom; in this training only Done releases the blocker, and Review is required before completing installation.',
      'Task billing, actual employee permissions, timesheets, attachments, automated emails, cancellation and approval are outside the scope.',
    ],
    recap:'Dependencies express what must happen before work can begin. A stage organizes tasks on the board, while status describes whether the task is waiting, active or done; the two can differ.',
    vocabulary:[vocab('Assignee','The team member responsible for a task.'),vocab('Predecessor','A task that blocks another until its requirement is satisfied.'),vocab('Kanban stage','A configurable column in a project’s workflow.'),vocab('Task status','Activity state, independent of a stage.')],
  },

  {
    ...common,
    id:'mrp-manufacture', section:'manufacturing', module:'Manufacturing / MRP',
    title:'13 · Manufacture an office desk batch',
    level:'Beginner', minutes:10, role:'manufacturer', prerequisites:[],
    businessContext:'Atlas Seating now manufactures Office Desk units in a single Assembly work center. Ten panels and twenty-four hardware units are on hand. The production planner needs a batch of three finished desks.',
    ticket:'Create the desk bill of materials with 2 panels and 4 hardware units per desk. Confirm a manufacturing order for 3 desks, reserve the components, complete assembly and register the finished units. Leave 4 panels and 12 hardware units in stock.',
    objective:'Read material requirements from a bill of materials, distinguish reservation from consumption, and post the completed manufactured stock.',
    seed:snapshot({role:'manufacturer',...createMrpSeed({quantity:1,panels:10,hardware:24})}),
    actions:['mrpSaveBom','mrpEditOrder','mrpConfirmOrder','role','mrpReserveComponents','mrpStartWork','mrpCompleteWork','mrpMarkDone'],
    criteria:[
      equal('mrp-bom-panels','BoM: 2 panels per desk','mrpBomPanels',2),
      equal('mrp-bom-hardware','BoM: 4 hardware units per desk','mrpBomHardware',4),
      equal('mrp-quantity','3 desks ordered for manufacture','mrpOrderQuantity',3),
      equal('mrp-order-done','Manufacturing order completed','mrpOrderStatus','done'),
      equal('stock-panels','4 panels remain on hand','mrpPanelsStock',4),
      equal('stock-hardware','12 hardware units remain on hand','mrpHardwareStock',12),
      equal('stock-panel-use','6 panels consumed','mrpPanelsConsumed',6),
      equal('stock-hardware-use','12 hardware units consumed','mrpHardwareConsumed',12),
      equal('stock-panels-reserved','No panels remain reserved','mrpPanelsReserved',0),
      equal('stock-hardware-reserved','No hardware remains reserved','mrpHardwareReserved',0),
      equal('stock-finished','3 finished desks registered in stock','mrpFinishedStock',3),
    ],
    steps:[
      'Open Manufacturing → Bills of Materials. Save the Office Desk recipe: 2 panels, 4 hardware units.',
      'Open the Manufacturing Order, set quantity to 3, save and Confirm.',
      'Switch to Warehouse operator; select Check Availability on the order to reserve 6 panels and 12 hardware units.',
      'Return to Manufacturer. Open Work Orders, Start and Finish assembly; return to the manufacturing order and Produce.',
      'Compare the consumed components, remaining stock and finished desks before checking your work.',
    ],
    hints:[
      'A bill of materials is a per-unit recipe. Multiply each component quantity by the manufacturing order quantity.',
      'The warehouse reserves material before assembly; reservation alone does not reduce physical stock.',
      'A batch of 3 needs 6 panels and 12 hardware units. Once assembly is finished, produce 3 desks and check what remains.',
    ],
    solution:[
      'As Manufacturer, save 2 panels and 4 hardware units in Bills of Materials; set the order quantity to 3 and confirm.',
      'Switch to Warehouse operator and reserve the entire component demand of 6 panels and 12 hardware units. Switch back to Manufacturer.',
      'Start and finish the assembly work order. Produce the batch to mark the order Done and record 3 desks. The remaining inputs are 4 panels and 12 hardware units.',
    ],
    sources:[mrpBomDoc,mrpOrderDoc,mrpShopDoc],
    assumptions:[...productionAssumptions,'This introductory batch has no quality gate and the work center is operational. Work instructions, time, labor cost and scrap are not modeled.'],
    recap:'The bill of materials defines input quantities per unit. Reserving commits inputs, assembly consumes them, and completing the manufacturing order increases finished inventory exactly once.',
    vocabulary:[vocab('Bill of materials (BoM)','Component types and quantities needed for manufacturing.'),vocab('Manufacturing order (MO)','A record authorizing a specified production quantity.'),vocab('Work order','An operation to execute at a manufacturing work center.'),vocab('Component consumption','Physical removal of raw inventory into production.')],
  },
  {
    ...common,
    id:'quality-rework', section:'quality', module:'Quality / Manufacturing',
    title:'14 · Hold, rework and inspect a batch',
    level:'Intermediate', minutes:10, role:'quality-inspector', prerequisites:['mrp-manufacture'],
    businessContext:'Two desks have finished assembly but are awaiting release. The first inspection reports a loose fitting. The batch must remain unavailable as finished inventory until the defect has been corrected and verified.',
    ticket:'Record the failed quality inspection. Have the manufacturer rework the loose fitting and return the batch for a new inspection. Record a pass only after correction, then release both desks to finished stock without consuming another set of components.',
    objective:'Process a failed quality check, route the batch through rework, and release it only after the recheck passes.',
    seed:snapshot({role:'quality-inspector',...createMrpSeed({quantity:2,panels:8,hardware:20,qualityRequired:true,stage:'produced'})}),
    actions:['role','mrpRecordQuality','mrpRework','mrpMarkDone'],
    criteria:[
      equal('quality-failure','One failed inspection recorded','mrpQualityFailures',1),
      equal('quality-rework','One rework operation performed','mrpReworkCount',1),
      equal('quality-pass','Reinspection passed','mrpQualityStatus','passed'),
      equal('mrp-order-done','Manufacturing order Done','mrpOrderStatus','done'),
      equal('stock-panel-use','Original 4 panels consumed, no double consumption','mrpPanelsConsumed',4),
      equal('stock-hardware-use','Original 8 hardware units consumed, no double consumption','mrpHardwareConsumed',8),
      equal('stock-panels','4 panels remain','mrpPanelsStock',4),
      equal('stock-hardware','12 hardware units remain','mrpHardwareStock',12),
      equal('stock-finished','Exactly 2 desks released to stock','mrpFinishedStock',2),
    ],
    steps:[
      'Open Quality → Quality Checks and select Fail because the fitting is loose.',
      'Switch to Manufacturer; open the linked Manufacturing Order and select Rework. The batch must still be held.',
      'Return to Quality inspector and record the new inspection as Passed after confirming the correction.',
      'As Manufacturer, return to the order and produce the two desks. Verify the component balances.',
    ],
    hints:[
      'Production and quality release are different events. A completed operation does not mean that its batch is accepted.',
      'The first check has a known defect, so an initial pass is not a valid inspection result.',
      'Reworking the fitting in this scenario needs no additional components. Release once the recheck passes.',
    ],
    solution:[
      'Select the batch quality check as Quality inspector and record Fail. Finished stock must stay zero.',
      'Switch to Manufacturer and perform Rework. Switch to Quality inspector and record Pass on the new pending inspection.',
      'Switch back to Manufacturer, return to the manufacturing order, and Produce. Two desks are released; consumed materials remain 4 panels and 8 hardware units.',
    ],
    sources:[mrpQualityPointDoc,mrpQualityCheckDoc,mrpOrderDoc],
    assumptions:[...productionAssumptions,'Atlas Seating uses a mandatory pass gate before releasing finished goods; this is a configured training rule, not a universal Odoo default. A loose fitting is the deterministic first finding; rework clears it without consuming replacement materials. Real rework can involve separate orders, scrap or extra stock moves.'],
    recap:'A quality check records evidence. A failure holds the batch in this training workflow; correcting the defect and passing a new check permit release without silently duplicating component consumption.',
    vocabulary:[vocab('Quality control point (QCP)','A configured condition that triggers an inspection.'),vocab('Pass / Fail check','A record of whether a specified quality condition is satisfied.'),vocab('Rework','Correcting nonconforming output before acceptance.'),vocab('Quality hold','Preventing release of unaccepted output.')],
  },
  {
    ...common,
    id:'maintenance-recovery', section:'maintenance', module:'Maintenance / Manufacturing',
    title:'15 · Recover a stopped work center',
    level:'Intermediate', minutes:12, role:'manufacturer', prerequisites:['mrp-manufacture'],
    businessContext:'A three-desk manufacturing order already has its components reserved. The Assembly work center has a machine fault before the first operation can start. Production is blocked until a maintenance technician completes a corrective request.',
    ticket:'Create a corrective maintenance request for the faulty work center. Switch to the technician, start the repair and record completion. Return to Manufacturing, complete the three-desk batch and register the finished stock. Do not reserve or consume the components twice.',
    objective:'Connect a corrective maintenance intervention to the availability of a manufacturing operation while preserving existing stock reservation.',
    seed:snapshot({role:'manufacturer',...createMrpSeed({quantity:3,panels:8,hardware:16,maintenanceRequired:true,stage:'reserved'})}),
    actions:['role','mrpRequestMaintenance','mrpStartMaintenance','mrpCompleteMaintenance','mrpStartWork','mrpCompleteWork','mrpMarkDone'],
    criteria:[
      equal('maintenance-done','Corrective maintenance request completed','mrpMaintenanceStatus','done'),
      equal('maintenance-ready','Work center operational again','mrpEquipmentStatus','ready'),
      equal('mrp-order-done','Manufacturing order Done','mrpOrderStatus','done'),
      equal('stock-panel-use','6 panels consumed','mrpPanelsConsumed',6),
      equal('stock-hardware-use','12 hardware units consumed','mrpHardwareConsumed',12),
      equal('stock-panels','2 panels remain on hand','mrpPanelsStock',2),
      equal('stock-hardware','4 hardware units remain on hand','mrpHardwareStock',4),
      equal('stock-panels-reserved','No panel reservation remains','mrpPanelsReserved',0),
      equal('stock-hardware-reserved','No hardware reservation remains','mrpHardwareReserved',0),
      equal('stock-finished','3 finished desks registered','mrpFinishedStock',3),
    ],
    steps:[
      'Inspect the manufacturing order: materials are already reserved, but the work center is faulty.',
      'Open Maintenance → Maintenance Requests and select New Request for corrective maintenance.',
      'Switch to Maintenance technician; select Start Maintenance, then Mark Repaired.',
      'Return to Manufacturer and the Work Orders. Start and Finish assembly, then Produce from the manufacturing order.',
    ],
    hints:[
      'Corrective maintenance addresses an existing fault; preventive maintenance schedules work before a fault.',
      'Keep the original manufacturing order and its reservation. A repaired work center removes the block without creating a new batch.',
      'The technician repairs the work center, not the finished desks. Return to the manufacturer role to finish the order.',
    ],
    solution:[
      'As Manufacturer, record a corrective request for the faulty Assembly work center under Maintenance Requests.',
      'As Maintenance technician, start maintenance and complete the repair; confirm equipment availability.',
      'Switch back to Manufacturer, start and finish the same work order, and Produce. The existing materials are consumed once and three desks enter finished stock.',
    ],
    sources:[mrpMaintenanceDoc,mrpWorkcenterDoc,mrpShopDoc],
    assumptions:[...productionAssumptions,'This mission models a single blocking fault and a single corrective request. The request blocks operation until repair completion; actual work-center blocking depends on configuration and scheduling. No maintenance stock, cost or repair duration is simulated.'],
    recap:'Corrective maintenance restores an unavailable work center. Removing the equipment block permits the existing reserved work order to continue; it does not generate or consume components by itself.',
    vocabulary:[vocab('Work center','The resource at which an operation is scheduled and performed.'),vocab('Corrective maintenance','Repair after an identified problem.'),vocab('Preventive maintenance','Planned intervention intended to prevent failures.'),vocab('Equipment availability','Whether a work center is ready to carry out production.')],
  },
  {
    ...common,
    id:'production-capstone', section:'capstone', module:'Integrated production / MRP',
    title:'16 · Assessment: production, quality and maintenance',
    level:'Intermediate', minutes:15, role:'manufacturer', prerequisites:['mrp-manufacture','quality-rework','maintenance-recovery'],
    businessContext:'Atlas Seating receives an urgent internal order for four Office Desks. Twelve panels and twenty hardware units are available. The Assembly work center has a fault, and the first inspection after assembly will reveal a loose fitting.',
    ticket:'Manufacture exactly 4 Office Desks using the standard bill of materials (2 panels and 4 hardware units per desk). Resolve the work-center fault through corrective maintenance, record the defect, rework it and pass the recheck before releasing the finished batch. Leave 4 panels and 4 hardware units on hand, no open reservations and exactly 4 finished desks.',
    objective:'Independently combine material planning, warehousing, maintenance, manufacturing and quality decisions into one traceable production outcome.',
    seed:snapshot({role:'manufacturer',...createMrpSeed({quantity:1,panels:12,hardware:20,qualityRequired:true,maintenanceRequired:true})}),
    actions:['mrpSaveBom','mrpEditOrder','mrpConfirmOrder','role','mrpReserveComponents','mrpStartWork','mrpCompleteWork','mrpRequestMaintenance','mrpStartMaintenance','mrpCompleteMaintenance','mrpRecordQuality','mrpRework','mrpMarkDone'],
    criteria:[
      equal('mrp-bom-panels','Standard bill: 2 panels per desk','mrpBomPanels',2),
      equal('mrp-bom-hardware','Standard bill: 4 hardware units per desk','mrpBomHardware',4),
      equal('mrp-quantity','Manufacturing demand: exactly 4 desks','mrpOrderQuantity',4),
      equal('maintenance-done','Corrective request completed','mrpMaintenanceStatus','done'),
      equal('maintenance-ready','Assembly work center operational','mrpEquipmentStatus','ready'),
      equal('quality-failure','Initial nonconformity recorded','mrpQualityFailures',1),
      equal('quality-rework','One corrective rework performed','mrpReworkCount',1),
      equal('quality-pass','Batch reinspection passed','mrpQualityStatus','passed'),
      equal('mrp-order-done','Order Done, after maintenance and quality gates','mrpOrderStatus','done'),
      equal('stock-panel-use','8 panels consumed','mrpPanelsConsumed',8),
      equal('stock-hardware-use','16 hardware units consumed','mrpHardwareConsumed',16),
      equal('stock-panels','4 panels remain on hand','mrpPanelsStock',4),
      equal('stock-hardware','4 hardware units remain on hand','mrpHardwareStock',4),
      equal('stock-panels-reserved','No reserved panels remain','mrpPanelsReserved',0),
      equal('stock-hardware-reserved','No reserved hardware remains','mrpHardwareReserved',0),
      equal('stock-finished','Exactly 4 desks released to inventory','mrpFinishedStock',4),
    ],
    steps:[
      'Define the standard bill and confirm the four-unit order; reserve its component demand.',
      'Clear the equipment fault with a corrective maintenance request before starting production.',
      'Execute assembly, record the quality failure, correct it and obtain a passing reinspection.',
      'Release the finished batch and verify the raw and finished stock balances.',
    ],
    hints:[
      'Compute the precise material demand before reserving: 4 × 2 panels and 4 × 4 hardware units.',
      'Production is blocked by equipment availability; choose the correct role to request and complete maintenance.',
      'A known loose fitting must fail the initial check. Rework and pass the new inspection before release.',
      'Component balances reflect physical consumption, not the earlier reservation. Check final raw stock and finished desks.',
    ],
    solution:[
      'As Manufacturer, save the standard recipe, edit order quantity to 4 and Confirm. As Warehouse operator, reserve 8 panels and 16 hardware units.',
      'As Manufacturer, create the corrective request. As Maintenance technician, start and complete the maintenance intervention so the center is ready.',
      'As Manufacturer, start and finish assembly; the 8 panels and 16 hardware units are consumed and the output is still held.',
      'As Quality inspector record Fail. Manufacturer performs Rework; Quality inspector records Pass. Manufacturer then produces the four desks.',
      'Verify raw stock 4 panels and 4 hardware units, zero reservations, finished stock 4, repaired equipment and successful reinspection.',
    ],
    sources:[mrpBomDoc,mrpOrderDoc,mrpQualityPointDoc,mrpQualityCheckDoc,mrpMaintenanceDoc,mrpWorkcenterDoc],
    assumptions:[...productionAssumptions,'The final case combines a mandatory quality gate and a blocking corrective maintenance workflow configured for this simulation. No automatic replenishment, multi-stage routing, manufacturing costs or separate scrap/rework inventory moves are modeled. The original order-to-cash assessment remains separate.'],
    recap:'A production order links material availability, machine availability, physical transformation and quality release. A balanced finished stock is necessary but is not sufficient on its own: the corrective maintenance and quality evidence also have to be correct.',
    vocabulary:[vocab('Material requirements planning (MRP)','Planning the component quantities needed for production.'),vocab('Stock balance','Opening stock less consumed components, plus any registered finished output.'),vocab('Traceable production','A manufacturing record linked to the required operational and quality decisions.'),vocab('Release gate','A configured check that must be satisfied before accepting output into inventory.')],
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
    description: 'Sixteen interactive missions across ten Odoo-style modules, including Manufacturing, Quality and Maintenance. Practise the separate order-to-cash and production assessments.',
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
    description: 'Independent Fiori-inspired procurement, inventory and supplier-invoice practice, with separate ABAP exercises. No live SAP instance.',
    status: 'available',
    productVersion: 'S/4HANA-inspired local educational simulation',
    lessonIds: [...sapFunctionalIds],
    officialResource: {
      title: 'SAP Learning — Navigating the SAP Fiori Launchpad',
      url: 'https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition/navigating-the-sap-fiori-launchpad_a3ea5351-a1d2-4c44-a5da-c5af15e2af77',
    },
  },
  {
    id: 'salesforce',
    title: 'Salesforce Sales Cloud (CRM)',
    description: 'Independent Lightning-inspired leads, accounts, contacts and opportunity practice, with separate Apex and SOQL exercises. CRM is not ERP inventory or accounting.',
    status: 'available',
    productVersion: 'Sales Cloud-inspired local educational simulation',
    lessonIds: [...salesforceFunctionalIds],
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
  'mrp-manufacture': [
    {type:'mrpSaveBom',panelsPerUnit:2,hardwarePerUnit:4},{type:'mrpEditOrder',quantity:3},{type:'mrpConfirmOrder'},
    {type:'role',role:'warehouse'},{type:'mrpReserveComponents'},{type:'role',role:'manufacturer'},{type:'mrpStartWork'},{type:'mrpCompleteWork'},{type:'mrpMarkDone'},
  ],
  'quality-rework': [
    {type:'mrpRecordQuality',passed:false},{type:'role',role:'manufacturer'},{type:'mrpRework'},{type:'role',role:'quality-inspector'},{type:'mrpRecordQuality',passed:true},{type:'role',role:'manufacturer'},{type:'mrpMarkDone'},
  ],
  'maintenance-recovery': [
    {type:'mrpRequestMaintenance'},{type:'role',role:'maintenance-technician'},{type:'mrpStartMaintenance'},{type:'mrpCompleteMaintenance'},{type:'role',role:'manufacturer'},{type:'mrpStartWork'},{type:'mrpCompleteWork'},{type:'mrpMarkDone'},
  ],
  'production-capstone': [
    {type:'mrpSaveBom',panelsPerUnit:2,hardwarePerUnit:4},{type:'mrpEditOrder',quantity:4},{type:'mrpConfirmOrder'},
    {type:'role',role:'warehouse'},{type:'mrpReserveComponents'},{type:'role',role:'manufacturer'},
    {type:'mrpRequestMaintenance'},{type:'role',role:'maintenance-technician'},{type:'mrpStartMaintenance'},{type:'mrpCompleteMaintenance'},{type:'role',role:'manufacturer'},
    {type:'mrpStartWork'},{type:'mrpCompleteWork'},{type:'role',role:'quality-inspector'},{type:'mrpRecordQuality',passed:false},{type:'role',role:'manufacturer'},{type:'mrpRework'},{type:'role',role:'quality-inspector'},{type:'mrpRecordQuality',passed:true},{type:'role',role:'manufacturer'},{type:'mrpMarkDone'},
  ],

  'contacts-related-contact': [{type:'saveContact',kind:'contact',name:'Lina Torres',position:'Facilities Coordinator',email:'lina.torres@example.org'}],
  'project-task-dependency': [
    {type:'saveProjectTask',name:'Install workstations',assignee:'Omar Idrissi',dependsOnSurvey:true},
    {type:'completeSurvey'}, {type:'moveProjectTask',stage:'inProgress'}, {type:'moveProjectTask',stage:'review'}, {type:'completeProjectTask'},
  ],
  'crm-opportunity': [
    { type: 'qualifyOpportunity' }, { type: 'createQuotationFromOpportunity' },
  ],
  'purchase-rfq': [
    { type: 'editPurchase', supplier: 'Cedar Components', quantity: 20, unitPrice: 80 },
    { type: 'sendRfq' }, { type: 'confirmPurchase' },
  ],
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
  'full-erp-capstone': [
    { type: 'qualifyOpportunity' }, { type: 'createQuotationFromOpportunity' },
    { type: 'editQuote', quantity: 30, unitPrice: 150, discount: 12 }, { type: 'sendQuote' },
    { type: 'confirmQuote' }, { type: 'role', role: 'manager' }, { type: 'approveDiscount' },
    { type: 'role', role: 'salesperson' }, { type: 'confirmQuote' }, { type: 'markOpportunityWon' },
    { type: 'role', role: 'warehouse' }, { type: 'reserveStock' }, { type: 'deliverStock', quantity: 12 },
    { type: 'role', role: 'buyer' },
    { type: 'editPurchase', supplier: 'Cedar Components', quantity: 18, unitPrice: 80 },
    { type: 'sendRfq' }, { type: 'confirmPurchase' },
    { type: 'role', role: 'warehouse' }, { type: 'replenish', quantity: 18 },
    { type: 'reserveStock' }, { type: 'deliverStock', quantity: 18 },
    { type: 'role', role: 'accountant' }, { type: 'createInvoice' }, { type: 'postInvoice' },
    { type: 'registerPayment', amount: 3960 },
  ],
}
