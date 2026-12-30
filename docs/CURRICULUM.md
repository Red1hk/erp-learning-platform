# Curriculum and evidence register

## Release scope

This curriculum teaches a deliberately bounded, independently built browser simulation with a simplified Odoo-style workspace, not an Odoo, SAP, or Salesforce installation. One fictional company, **Atlas Seating**, sells one fictional line of standardized chairs to fictional customers. The current target is beginners and junior functional/technical consultants. Odoo 20.0 is the shared mission documentation baseline, not a claim of having tested a real Odoo instance or of feature parity. The four selectable Odoo contexts and separate version workshops are described in [Odoo version curriculum](odoo-version-curriculum.md). English is the initial language; lesson prose is separate from domain code to ease later localization.

The original ten order-to-cash missions are organized into standalone **CRM**, **Sales**, **Purchase**, **Inventory**, **Accounting**, and **Integrated assessment** sections. The guided learner qualifies an opportunity, prepares an 8% introductory offer for 50 chairs, revises to 12% for manager approval, procures missing stock, confirms and reserves the order, completes two deliveries, and settles a €5,280 invoice. The existing order-to-cash challenge changes the figures and tests the discount boundary. The original final assessment covers all five apps with a new customer, an explicit manager decision and a linked supplier order.

| Lesson | Handoff checkpoint | Key evidence of completion | Concepts |
|---|---|---|---|
| `crm-opportunity` | New opportunity → qualified and linked draft | CRM stage Qualified; customer quotation linked | Pipeline, opportunity, qualification |
| `quotation` | Draft → sent | 50 × €120, 8%; stock unchanged | Customer, quote, line discount |
| `discount-approval` | Sent → manager-approved | 12%, approved, returned to salesperson | Threshold, role, exception; optional Python policy exercise |
| `purchase-rfq` | Draft → RFQ Sent → confirmed PO | 20 × €80, Cedar Components, zero goods received | Vendor, RFQ, purchase order |
| `reservation` | Approved → confirmed + reserved | 30 reserved without physical stock movement | Manual reservation, demand |
| `partial-delivery` | 30 reserved → 30 delivered | 20 outstanding, zero on hand | Partial fulfillment, backorder |
| `backorder` | 20 outstanding → fulfilled | Receive, reserve and ship 20; delivered 50 | Receipt, reservation, remaining demand |
| `invoice-payment` | All 50 delivered → invoice paid | €5,280 invoiced and settled | Delivered-quantity invoicing, settlement |
| `independent-challenge` | New draft → order fully settled | 24 × €125 × 90% = €2,700; stock 14 + 10 received | Transfer, exact-threshold decision |
| `full-erp-capstone` | Opportunity → fully settled order | 30 × €150 × 88% = €3,960; explicit approval, ship 12 before receiving 18 purchased at €80 | CRM, Sales, Purchase, Inventory and Accounting |
| `contacts-related-contact` | Company record → saved related contact | Contact details and parent link correct; quotation unchanged | Contact master data |
| `project-task-dependency` | Project task → dependency released and done | Assigned successor linked to completed survey, reviewed and done | Project, dependency, status |
| `mrp-manufacture` | Draft MO → finished batch | 3 desks; 6 panels and 12 hardware units consumed; 4/12 remain | Bill of materials, reservation, production |
| `quality-rework` | Assembled batch → reworked, passed and released | One failed check, one rework, recheck passed; 2 desks | Quality control and hold |
| `maintenance-recovery` | Faulty work center → repaired and batch finished | Corrective request completed; 3 desks; original reservation consumed once | Corrective maintenance, availability |
| `production-capstone` | Draft MO → repaired, manufactured, inspected and released | 4 desks; raw stock 4/4, no reservation, quality pass after rework and maintenance complete | Integrated manufacturing, quality, maintenance and inventory |

The functional catalog now contains sixteen missions across ten modules and an integrated-assessment section. Contacts and Project are standalone additions, and the four production missions are supported by [manufacturing learning scope and evidence](manufacturing-learning.md). All previously published lesson IDs and revisions remain unchanged.

The default lesson snapshots are deterministic, independently resettable and describe synthetic prior steps. They do **not** claim actual cross-lesson persistent business records. UI progress records can track each mission, revision and learning mode separately. The state-based completion criteria define desired results; the reference action paths are CI fixtures, not mandatory click sequences. Learners can deliberately try invalid actions to discover feedback. The original independent challenge includes changed values and an inclusive threshold; the full assessment adds explicit exception approval, a linked CRM opportunity and a confirmed PO before receipt. The seven earlier lesson IDs, revisions, business seeds, assessment criteria and reference action paths are unchanged, so earlier local progress stays valid. Display numbering, recommended prerequisites, context and guidance have been updated. The new module-specific snapshots are independent training handoffs; the full capstone is one continuous state across the apps.

Every mission starts with a concise context and a prominent actionable business request. Guided mode then shows three to six numbered instructions. Hints and detailed solutions remain explicitly optional; the full assessment opens in challenge mode where steps are hidden. The state-based completion criteria still check the final results (and relevant recorded business events), not a strictly prescribed click sequence.

## Where learners work in the ERP

| Lesson | Entry and navigation | Document interactions |
|---|---|---|
| Qualify opportunity | CRM → Pipeline → opportunity card | Qualify, New Quotation, linked Sales draft; no Won yet |
| Prepare a quotation | Sales → Orders → Quotations → select the quotation | Customer, Order Lines (Quantity, Unit Price, Disc.%), Save, Send by Email |
| Discount exception | Sales → Orders → Quotations → open the existing quote | Revise Order Lines, Save, Send by Email, Confirm, change training role, Approve Discount (fictional customization) |
| Supplier RFQ | Purchase → Orders → Requests for Quotation → open existing RFQ | Vendor, quantity, unit price, Save, Send by Email, Confirm Order |
| Confirm and reserve | Sales quotation → Confirm; Delivery smart button or Inventory → Operations → Deliveries | Reserve goods on the delivery form as Warehouse operator; no physical stock movement |
| Partial delivery | Inventory → Operations → Deliveries → open the delivery | Operations quantity and Validate; preserve outstanding demand |
| Receipt and backorder | Inventory → Operations → Receipts; then Deliveries | Validate the pre-created receipt, reserve and Validate the remainder of the order |
| Invoice and payment | Sales → Orders → Orders → Create Invoice; Accounting → Customers → Invoices | Review Invoice Lines, Confirm to post, Pay and register amount in the simulated dialog |
| Order-to-cash challenge | Navigate freely between the same apps and linked records | Apply the workflow to changed facts without needing the coach's hints |
| Final assessment | CRM → Sales → Inventory → Purchase → Inventory → Accounting, including return to CRM | Qualify and link quotation, authorize discount and confirm, Mark Won, ship 12, confirm PO, receipt of 18, fulfill and settle |

The app launcher, list-to-form navigation, record links, status and action controls are part of the learning objective. The learner-facing reference solution is optional and names screens the student can actually use. The UI shows only functions supported by the fictional company and selected lesson. The role selector, coaching panel, local scenario reset and approval gate are training features, not standard Odoo screens. Exact names of actions can vary across versions: the manual reservation button in Odoo 20 documentation is called Reserve, while earlier versions use Check Availability. The CRM Qualify control is a lab simplification of pipeline stage changes, and company-configured stages vary. The Purchase mission preloads an RFQ and assumes vendor acceptance when confirming an order; the capstone requires a confirmed PO and restricts cumulative receipt to its quantity. The older receipt exercises retain their pre-authorized receipt state. The capstone accepts split initial shipments totaling 12 and detects early receipts even when invoice value is correct. It requires an explicit exception review: the engine permits direct manager confirmation in ordinary cases, but that shortcut does not satisfy this assessment.

## Documentation evidence (28 December 2026)

Official documentation excerpts were checked against the indicated Odoo 20.0 pages; the official Odoo SaaS 20.1 CRM quotation guide is explicitly supplementary to the 20.0 baseline. Each lesson has source references with scope notes; this status is **documentation-checked**, not **real-tested**. No live vendor system, vendor website assets, proprietary runtime code, or real business transaction is involved. The workspace intentionally uses familiar Odoo navigation and recognizable document conventions; see [design references](design-reference.md).

| Source | What it supports | Simulator limit |
|---|---|---|
| [CRM overview](https://www.odoo.com/documentation/20.0/applications/sales/crm.html), [Create and send quotations — SaaS 20.1](https://www.odoo.com/documentation/saas-20.1/applications/sales/crm/acquire_leads/send_quotes.html) | Pipeline opportunities, linked quotation, Won/Lost | One pre-created opportunity, three teaching stages, confirmation required before Won |
| [Purchase RFQs](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/purchase/manage_deals/rfq.html), [Replenish on order](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/warehouses_storage/replenishment/mto.html) | RFQ sent to vendor, confirmed PO, receipt linked to confirmed order | One supplier and product; manual order creation rather than automatic MTO; no vendor invoice/payment |
| [Sales quotations](https://www.odoo.com/documentation/20.0/applications/sales/sales/sales_quotations/create_quotations.html) | Prepare customer/order lines; send and confirm a commercial quotation | Sending only updates local state; customer acceptance is assumed once explicitly confirmed |
| [Discounts](https://www.odoo.com/documentation/20.0/applications/sales/sales/products_prices/prices/discounts.html) | Percentage discount field on order lines | 10% approval threshold is fictional, not a built-in rule |
| [Access rights tutorial](https://www.odoo.com/documentation/20.0/developer/tutorials/restrict_data_access.html), [ORM API](https://www.odoo.com/documentation/20.0/developer/reference/backend/orm.html) | Groups, access rights and model customization concepts | Visitor role switch is a teaching action; browser technical exercise is not ORM/module execution |
| [Reservation methods](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/shipping_receiving/reservation_methods.html), [Manual reservation (French official docs)](https://www.odoo.com/documentation/20.0/fr/applications/inventory_and_mrp/inventory/shipping_receiving/reservation_methods/manually.html) | Reservation can be manual and distinct from confirmation | Single order, one tracked item, no competing reservations |
| [One-step receipts/deliveries](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/management/incoming/one_step.html) | Validated delivery moves goods out of stock; receipt moves them into stock | No multi-step picking, locations or tracking lots |
| [Multi-package shipments](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/shipping_receiving/setup_configuration/multipack.html) | Partial quantity and backorder handling | Backorder represented as remaining demand, not a full secondary picking object |
| [Replenishment](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/warehouses_storage/replenishment.html) | Forecasted needs and supply planning | Legacy Inventory lessons record an already-authorized receipt; capstone uses a manual PO; no manufacturing order |
| [Invoicing policies](https://www.odoo.com/documentation/20.0/applications/sales/sales/invoicing/invoicing_policy.html) | Ordered vs delivered quantity invoices | One invoice, post after complete delivery. Real delivered-quantity policy allows partial invoicing |
| [Customer invoices](https://www.odoo.com/documentation/20.0/applications/finance/accounting/customer_invoices.html) | Draft/post and accounting settlement concepts | Tax, currency conversion, journal entry details and bank reconciliation excluded; Paid means amount settled inside this model |

## Later tracks, intentionally not active

- **SAP S/4HANA:** guided order-to-cash orientation after validating actual S/4HANA edition, release, deployment and terminology. SAP's [official free Learning course](https://learning.sap.com/courses/exploring-sap-s-4hana-sales-essentials/discovering-sap-s-4hana-sales_d8691bd9-64b1-495a-ac6c-85b7a50a0366) covers the integrated sales process. No SAP GUI/Fiori screen simulation is asserted in this build.
- **Salesforce Sales Cloud:** CRM orientation on leads, accounts, contacts and opportunity closure. The [official Trailhead lead module](https://trailhead.salesforce.com/content/learn/modules/leads_opportunities_lightning_experience/create-and-convert-leads-lightning) supports these learning concepts; no equivalence to ERP stock or finance is implied.

The relative comparison should emphasize shared business intent rather than the same UI/objects: SAP can support a connected sales/fulfillment/billing process; Salesforce Sales Cloud focuses on customer relationships and sales pipeline. Different products and editions must be validated individually. Source links are optional learner references; the deployed lessons do not fetch or depend on these resources to execute.

## Remaining human validation

A functional ERP domain reviewer should approve terminology, chosen configuration, exact live product workflows and exercise explanations. Real environment checks and reproducible evidence are mandatory before promoting status to `real-tested`. Observe at least one learner solving the final challenge unaided and ask them to explain how approval, reservation, physical movement and invoices differ. This release is not proof that learners have mastered real ERP systems. No external analytics or hidden learner collection are required.
