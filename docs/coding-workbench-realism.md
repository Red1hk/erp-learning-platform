# Odoo coding bench: functional visualization

The coding path is a simulated developer workstation. It is **not a browser version of the Odoo server or ORM**. The real Python evaluator still receives only a bounded `rules.py` patch, runs the predefined cases, and returns a Boolean. Deployment applies the tested rule to an isolated simulated business record. No learner code is sent to an external server or applied to functional course records.

## Design references and choices

- [Odoo form views](https://www.odoo.com/documentation/20.0/applications/studio/views.html) describe primary actions, smart buttons, status bars, and tabs. The left pane reproduces these learning-relevant elements rather than surrounding the record with generic course cards. Labels distinguish the app and simulated database.
- [Odoo quotations](https://www.odoo.com/documentation/20.0/applications/sales/sales/sales_quotations/create_quotations.html) shows document lines and confirmation. [One-step receipts and deliveries](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/management/incoming/one_step.html) shows the Delivery smart button after sales confirmation. The Sales exercise now exposes the linked simulated delivery on click, including its actual demand, without claiming shipment completion.
- [Odoo add-on architecture](https://www.odoo.com/documentation/20.0/developer/tutorials/getting_started/01_architecture.html) defines the manifest and model code. The right pane shows a familiar project/file explorer and **one editable patch**. A module-specific manifest, real ORM model example, and fixture assertion reference are read-only. The files are teaching references, not an installable add-on. The separate expandable reference explains real architecture, source, imports and tests.
- The initial instruction and one task statement remain concise. Actual comparison is next to the document: faulty outcome is recorded from the real before-run; corrected original is recorded only after retest of the deployed code, not inferred from a passing unit test. The other required opposite outcome still has to be verified.
- Test details are collapsed until results arrive, keeping the first visual task centered on the record. When code changes, previous tests and deployed rule are invalidated; the comparison's corrected value is cleared. This avoids a stale visual success.
- Navigation to the Guide, catalog or another ticket saves the active attempt in memory for this tab. Returning restores the code, record, completed stages, and validated report from that same session. Reload deliberately starts a new coding attempt; the completed-ticket IDs persist as before. No false claim that editing creates a persistent Odoo database.

## Module views

| Exercise | What the learner sees in the record |
|---|---|
| Sales | customer, role, limit, order lines, untaxed total, status, Delivery smart button and demand |
| CRM | contact requirements, saved opportunity in simulated New pipeline column |
| Purchase | products, order quantity and vendor minimum, Receipt smart button and demand |
| Inventory | on-hand, reserved and free stock, actual free-stock ratio, visible computed warning |
| Accounting | invoice line, paid/unpaid status, balance and computed overdue indicator |

These views use the fields of the actual isolated `CodingRecord`; they do not recreate expected outcomes by reading the fixture answer. All actual statuses derive from the worker's Boolean output and the same engine as before.
