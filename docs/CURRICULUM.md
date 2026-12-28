# Curriculum and evidence register

## Release scope

This curriculum teaches a deliberately bounded, independently built browser simulation with a simplified Odoo-style workspace, not an Odoo, SAP, or Salesforce installation. One fictional company, **Atlas Seating**, sells one fictional line of standardized chairs to fictional customers. The current target is beginners and junior functional/technical consultants. Odoo 20.0 is the documentation baseline, not a claim of having tested a real Odoo instance or of feature parity. English is the initial language; lesson prose is separate from domain code to ease later localization.

A guided learner starts with an 8% introductory offer for 50 chairs, revises to 12% and requests approval under the fictional Atlas Seating policy, confirms the order, reserves 30 of 50 chairs, completes two deliveries after a receipt, and posts a €5,280 invoice. An independent challenge changes the customer, unit price, discount, quantities and supply constraint.

| Lesson | Handoff checkpoint | Key evidence of completion | Concepts |
|---|---|---|---|
| `quotation` | Draft → sent | 50 × €120, 8%; stock unchanged | Customer, quote, line discount |
| `discount-approval` | Sent → manager-approved | 12%, approved, returned to salesperson | Threshold, role, exception; optional Python policy exercise |
| `reservation` | Approved → confirmed + reserved | 30 reserved without physical stock movement | Manual reservation, demand |
| `partial-delivery` | 30 reserved → 30 delivered | 20 outstanding, zero on hand | Partial fulfillment, backorder |
| `backorder` | 20 outstanding → fulfilled | Receive, reserve and ship 20; delivered 50 | Receipt, reservation, remaining demand |
| `invoice-payment` | All 50 delivered → invoice paid | €5,280 invoiced and settled | Delivered-quantity invoicing, settlement |
| `independent-challenge` | New draft → order fully settled | 24 × €125 × 90% = €2,700; stock 14 + 10 received | Transfer, exact-threshold decision |

The default lesson snapshots are deterministic, independently resettable and describe synthetic prior steps. They do **not** claim actual cross-lesson persistent business records. UI progress records can track each mission, revision and learning mode separately. The state-based completion criteria define desired results; the reference action paths are CI fixtures, not mandatory click sequences. Learners can deliberately try invalid actions to discover feedback. The final challenge includes changed values and an inclusive threshold rather than repeating the guided answers. The redesign changes interface navigation and hint/solution prose only; lesson criteria, revision, seeds and reference action paths remain unchanged so earlier progress stays valid.

## Where learners work in the ERP

| Lesson | Entry and navigation | Document interactions |
|---|---|---|
| Prepare a quotation | Sales → Orders → Quotations → select the quotation | Customer, Order Lines (Quantity, Unit Price, Disc.%), Save, Send by Email |
| Discount exception | Sales → Orders → Quotations → open the existing quote | Revise Order Lines, Save, Send by Email, Confirm, change training role, Approve Discount (fictional customization) |
| Confirm and reserve | Sales quotation → Confirm; Delivery smart button or Inventory → Operations → Deliveries | Reserve goods on the delivery form as Warehouse operator; no physical stock movement |
| Partial delivery | Inventory → Operations → Deliveries → open the delivery | Operations quantity and Validate; preserve outstanding demand |
| Receipt and backorder | Inventory → Operations → Receipts; then Deliveries | Validate the pre-created receipt, reserve and Validate the remainder of the order |
| Invoice and payment | Sales → Orders → Orders → Create Invoice; Accounting → Customers → Invoices | Review Invoice Lines, Confirm to post, Pay and register amount in the simulated dialog |
| Independent challenge | Navigate freely between the same apps and linked records | Apply the workflow to changed facts without needing the coach's hints |

The app launcher, list-to-form navigation, record links, status and action controls are part of the learning objective. The learner-facing reference solution is optional and names screens the student can actually use. The UI shows only functions supported by the fictional company and selected lesson. The role selector, coaching panel, local scenario reset and approval gate are training features, not standard Odoo screens. Exact names of actions can vary across versions: the manual reservation button in Odoo 20 documentation is called Reserve, while earlier versions use Check Availability.

## Documentation evidence (28 December 2026)

Official documentation excerpts were checked against the indicated Odoo 20.0 pages. Each lesson has source references with scope notes; this status is **documentation-checked**, not **real-tested**. No live vendor system, vendor website assets, proprietary runtime code, or real business transaction is involved. The workspace intentionally uses familiar Odoo navigation and recognizable document conventions; see [design references](design-reference.md).

| Source | What it supports | Simulator limit |
|---|---|---|
| [Sales quotations](https://www.odoo.com/documentation/20.0/applications/sales/sales/sales_quotations/create_quotations.html) | Prepare customer/order lines; send and confirm a commercial quotation | Sending only updates local state; customer acceptance is assumed once explicitly confirmed |
| [Discounts](https://www.odoo.com/documentation/20.0/applications/sales/sales/products_prices/prices/discounts.html) | Percentage discount field on order lines | 10% approval threshold is fictional, not a built-in rule |
| [Access rights tutorial](https://www.odoo.com/documentation/20.0/developer/tutorials/restrict_data_access.html), [ORM API](https://www.odoo.com/documentation/20.0/developer/reference/backend/orm.html) | Groups, access rights and model customization concepts | Visitor role switch is a teaching action; browser technical exercise is not ORM/module execution |
| [Reservation methods](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/shipping_receiving/reservation_methods.html), [Manual reservation (French official docs)](https://www.odoo.com/documentation/20.0/fr/applications/inventory_and_mrp/inventory/shipping_receiving/reservation_methods/manually.html) | Reservation can be manual and distinct from confirmation | Single order, one tracked item, no competing reservations |
| [One-step receipts/deliveries](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/management/incoming/one_step.html) | Validated delivery moves goods out of stock; receipt moves them into stock | No multi-step picking, locations or tracking lots |
| [Multi-package shipments](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/shipping_receiving/setup_configuration/multipack.html) | Partial quantity and backorder handling | Backorder represented as remaining demand, not a full secondary picking object |
| [Replenishment](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/warehouses_storage/replenishment.html) | Forecasted needs and supply planning | Replenish action only records an already-authorized receipt; no purchase/manufacturing order |
| [Invoicing policies](https://www.odoo.com/documentation/20.0/applications/sales/sales/invoicing/invoicing_policy.html) | Ordered vs delivered quantity invoices | One invoice, post after complete delivery. Real delivered-quantity policy allows partial invoicing |
| [Customer invoices](https://www.odoo.com/documentation/20.0/applications/finance/accounting/customer_invoices.html) | Draft/post and accounting settlement concepts | Tax, currency conversion, journal entry details and bank reconciliation excluded; Paid means amount settled inside this model |

## Later tracks, intentionally not active

- **SAP S/4HANA:** guided order-to-cash orientation after validating actual S/4HANA edition, release, deployment and terminology. SAP's [official free Learning course](https://learning.sap.com/courses/exploring-sap-s-4hana-sales-essentials/discovering-sap-s-4hana-sales_d8691bd9-64b1-495a-ac6c-85b7a50a0366) covers the integrated sales process. No SAP GUI/Fiori screen simulation is asserted in this build.
- **Salesforce Sales Cloud:** CRM orientation on leads, accounts, contacts and opportunity closure. The [official Trailhead lead module](https://trailhead.salesforce.com/content/learn/modules/leads_opportunities_lightning_experience/create-and-convert-leads-lightning) supports these learning concepts; no equivalence to ERP stock or finance is implied.

The relative comparison should emphasize shared business intent rather than the same UI/objects: SAP can support a connected sales/fulfillment/billing process; Salesforce Sales Cloud focuses on customer relationships and sales pipeline. Different products and editions must be validated individually. Source links are optional learner references; the deployed lessons do not fetch or depend on these resources to execute.

## Remaining human validation

A functional ERP domain reviewer should approve terminology, chosen configuration, exact live product workflows and exercise explanations. Real environment checks and reproducible evidence are mandatory before promoting status to `real-tested`. Observe at least one learner solving the final challenge unaided and ask them to explain how approval, reservation, physical movement and invoices differ. This release is not proof that learners have mastered real ERP systems. No external analytics or hidden learner collection are required.
