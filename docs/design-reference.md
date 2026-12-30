# Design references and decisions

The **course catalog and training coach** are independent educational UI. The **Odoo exercise workspace** instead follows Odoo's recognizable app navigation and business-document layout, with unnecessary controls removed. The goal is that a learner understands where an opportunity, quotation, purchase order, delivery or invoice lives in Odoo, not only the order-to-cash business logic. This is a simplified independently implemented simulator, not the Odoo web client.

## Odoo workspace: primary references

| Official reference | Interface pattern applied |
| --- | --- |
| [Odoo 20 — CRM](https://www.odoo.com/documentation/20.0/applications/sales/crm.html) and [CRM quotations (SaaS 20.1)](https://www.odoo.com/documentation/saas-20.1/applications/sales/crm/acquire_leads/send_quotes.html) | A grouped Pipeline Kanban view, opportunity form, New Quotation link, Won status; simplified configured stages. |
| [Odoo 20 — Requests for quotation](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/purchase/manage_deals/rfq.html) | Purchase → Orders → Requests for Quotation, vendor and product lines, Send by Email, Confirm Order, receipt smart link after confirmation. |
| [Odoo 20 — Create quotations](https://www.odoo.com/documentation/20.0/applications/sales/sales/sales_quotations/create_quotations.html) | Sales → Orders → Quotations, selectable list rows, separate form, Customer field, Order Lines tab, product/quantity/unit price/discount columns, Send by Email (compose dialog), Confirm, quotation status. |
| [Odoo 20 — Discounts](https://www.odoo.com/documentation/20.0/applications/sales/sales/products_prices/prices/discounts.html) | Per-line percentage discount rather than a generic stand-alone pricing form. |
| [Odoo 20 — One-step receipt and delivery](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/shipping_receiving/daily_operations/receipts_delivery_one_step.html) | Related Delivery smart button on a confirmed sales order, distinct inventory operation document with product line and Validate action, navigation back to the source record. |
| [Odoo 20 — Manual reservation (French official documentation)](https://www.odoo.com/documentation/20.0/fr/applications/inventory_and_mrp/inventory/shipping_receiving/reservation_methods/manually.html) | The Inventory Overview separates operation types in Kanban cards; delivery records can be opened and reserved manually after confirmation. The reservation action is called Reserve in this documentation (Check Availability in earlier Odoo versions). |
| [Odoo 20 — Operation types](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/warehouses_storage/inventory_management/operation_type.html) | Receipt/delivery operation categories and configurable backorder handling. |
| [Odoo 20 — Invoicing policies](https://www.odoo.com/documentation/20.0/applications/sales/sales/invoicing/invoicing_policy.html) | Create Invoice originates from a sales order and follows delivered-quantity invoicing policy when configured. |
| [Odoo 20 — Customer invoices](https://www.odoo.com/documentation/20.0/applications/finance/accounting/customer_invoices.html) | Accounting → Customers → Invoices, draft invoice form, invoice lines, confirmation/posting, payment and settlement. |
| [Odoo 20 — Chatter (French official documentation)](https://www.odoo.com/documentation/20.0/fr/applications/productivity/discuss/chatter.html) | Record history close to the form; the lab displays local simulated events and does not send messages. |
| [Odoo view architectures](https://www.odoo.com/documentation/master/developer/reference/user_interface/view_architectures.html) | Distinct list, form and Kanban views, opening a record from its collection; the master developer documentation is supplementary to the versioned workflow pages above. |

The simulator uses independently written styles and artwork: familiar muted plum action accents, restrained teal links, compact list rows, a form workspace, breadcrumb navigation, status bars, and context-specific record actions. No vendor screenshots, fonts or stylesheets are loaded at runtime. Visual and wording fidelity will vary from an actual Odoo installation, deployment edition, configuration, permissions and version.

## Navigation and training boundaries

- The course catalog, mission selection, progress and limited Python technical lab stay outside the ERP workspace. A collapsible coaching panel sits alongside the business application; it is **not** presented as an Odoo feature.
- In an exercise the learner navigates by app and menu, opens a record in a list, and works with the corresponding form. Related records may also be reached through smart buttons. CRM’s Pipeline groups opportunity cards by stage, and Inventory’s overview provides a Kanban-style entry point.
- Guided and independent challenge modes use the same business state and affordances. Guided mode presents the bold business request first, followed by short numbered instructions; independent mode hides those steps. Hints and reference solutions remain explicit learner requests. The final all-module assessment starts independently. Completion measures business results, not a prescribed click path.
- Custom training controls are distinguished from standard ERP functionality: switching between fictional roles, the company's 10% discount approval rule and approval statuses, and resetting/checking an exercise.
- Only the scenario's single opportunity, quotation/order, RFQ/PO, product, warehouse, customer, summarized receipt/delivery/remaining demand and customer invoice are simulated, according to the mission. Lists therefore do not represent a real database, and document IDs are training records. No full product creation, access control model, purchasing multiple products, supplier billing, emails, taxes, partial invoicing, separate backorder picking model, bank reconciliation or actual payment occurs.
- The seven previous lesson snapshots and criteria are unchanged by the redesign, so existing local progress remains valid. Users can still export and import their progress without an account.

## Course shell and accessibility references

| Official reference | Pattern applied |
| --- | --- |
| [GOV.UK Complete multiple tasks](https://design-system.service.gov.uk/patterns/complete-multiple-tasks/) and [task list](https://design-system.service.gov.uk/components/task-list/) | Grouped curriculum, explicit not-started/in-progress/completed states, resumable work. |
| [Atlassian Section message guidance](https://atlassian.design/components/section-message/usage) | Errors distinguish severity in text and explain a recovery step; action feedback. |
| [Salesforce Trailhead classroom guide](https://trailhead.salesforce.com/content/learn/modules/salesforce-in-the-classroom/kick-off-learning-with-trailhead) | Distinguish guided projects and independent challenges; assess business results. |
| [SAP Fiori Object Page Floorplan](https://www.sap.com/design-system/fiori-design-web/v1-154/page-types/floorplans/object-page) | Retained historical reference for general object-page usability and future SAP design exploration; it is not the Odoo visual target. |

Keep textual statuses alongside color, visible keyboard focus and native form controls, and responsive navigation. The compact ERP layout must not compromise usability on narrow screens. SAP and Salesforce use their own simplified workspaces based on official Fiori and Lightning navigation patterns; they do not reuse Odoo's shell. See vendor-experience-decision.md.


## Learning portal, v0.4.0

- [SAP Learning Journeys](https://learning.sap.com/learning-journeys?page=1) and [Salesforce Trailhead learning resources](https://trailhead.salesforce.com/content/learn/modules/trailhead-for-companies/get-started-using-trailhead-in-your-company) inform the separation of track selection, modular learning and learner progress. They are design references only; no vendor assets or external runtime are required.
- [W3C carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) informs accessible previous/next, direct slide selection, rotation control, hover/focus pausing and reduced-motion support.
- The product-neutral portal displays track availability; actual Odoo practice keeps its own application navigation, forms and coaching. Every newly shipped feature should update the matching bilingual guide category in `src/content/portal-guide.ts` and be tested in both languages.
