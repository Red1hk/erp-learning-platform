# Odoo coding track — simulation and real-framework reading

Each ticket has a separate isolated practice record, not a real Odoo database.
The browser runs the student's actual restricted Python function in the pinned
local Pyodide worker. It applies the returned Boolean to that scenario. The
built-in cases include opposing outcomes, boundary conditions, and variation.
The first faulty reproduction must differ from its intended outcome. A full,
fresh test report for the deployed source is required for deployment. The
functional track's saved data and rules never participate.

| Ticket | Executable pure function | Illustrated Odoo 20 framework pattern |
| --- | --- | --- |
| Sales | `can_confirm(discount, role, threshold)` | `sale.order.action_confirm()`, preserve parent confirmation |
| CRM | `can_create(name, email)` | `crm.lead`, Python constraint plus create validation for omitted fields |
| Purchase | `can_order(quantity, minimum)` | `purchase.order.button_confirm()`, custom minimum guard and parent behavior |
| Inventory | `is_low_stock(on_hand, reserved, minimum)` | `stock.quant`, dependencies and a custom computed indicator |
| Accounting | `is_overdue(days_late, paid)` | `account.move`, non-stored calculated indicator based on current due date and residual |

The technical Sales policy is 20% inclusive. A salesperson's 10% and 20%
quotations confirm normally, a 50% quotation is refused, and a manager's
50% quotation confirms. This is separate from the fictional 10% manager-
approval scenario in the functional capstone. A successful simulated sales
confirmation creates one ten-unit delivery demand; repeating confirmation does
not duplicate it. The blocked record remains a quotation.

## What is executed

The restricted AST grammar permits one prescribed unannotated function,
primitive constants, local assignments, conditionals, comparison and Boolean
expressions, and bounded-source subtraction (for the stock calculation).
No calls, imports, loops, attributes, nested functions, reflection, collections,
network APIs or builtins are available. A new isolated worker with timeout and
cancel is used for each run. Only the same-origin bundled runtime and fixed
fixture IDs are accepted. The worker's typed Boolean result, not matching the
student's source text against a reference solution, controls the record.
This is a small teaching subset of Python, not an arbitrary code runner or
a production security boundary. Tests and reference solutions are visible to
anyone who inspects downloaded site assets.

## Framework examples and add-on layout

The separate read-only ORM examples map the same learning concepts to actual
Odoo 20 field and method names. The examples are original pedagogical
snippets using fictional custom policies and fields; they are not installed,
executed or tested in an Odoo server by this project. For real deployments,
use isolated Odoo databases and review all access controls, company and unit
contexts, imports, alternate entry points, defaults and record rules.

An illustrative `training_sale_policy/` add-on consists of
`__manifest__.py` (dependencies, e.g. `sale_stock`), root and models
`__init__.py` imports, `models/sale_order.py`, and a tests package. Add XML
view declarations when the new UI field needs them, and use dependencies
appropriate to the model. Real Odoo tests instantiate records under permitted
roles in a test database, exercise the normal business action and verify both
rejection and the successful resulting record/delivery.

Official Odoo 20 sources:
- [Module architecture and manifest](https://www.odoo.com/documentation/20.0/developer/tutorials/getting_started/01_architecture.html),
  [manifest reference](https://www.odoo.com/documentation/20.0/developer/reference/backend/module.html)
- [Inheritance](https://www.odoo.com/documentation/20.0/developer/tutorials/getting_started/13_inheritance.html),
  [ORM and constraints](https://www.odoo.com/documentation/20.0/developer/reference/backend/orm.html),
  [computed fields](https://www.odoo.com/documentation/20.0/developer/tutorials/server_framework_101/08_compute_onchange.html)
- [Business-flow testing](https://www.odoo.com/documentation/20.0/developer/tutorials/unit_tests.html)
- [Sales order model](https://github.com/odoo/odoo/blob/20.0/addons/sale/models/sale_order.py)
  and [Sales group definition](https://github.com/odoo/odoo/blob/20.0/addons/sales_team/security/sales_team_security.xml)
- [CRM model](https://github.com/odoo/odoo/blob/20.0/addons/crm/models/crm_lead.py)
- [Purchase order model](https://github.com/odoo/odoo/blob/20.0/addons/purchase/models/purchase_order.py)
- [Inventory quant](https://github.com/odoo/odoo/blob/20.0/addons/stock/models/stock_quant.py)
- [Accounting move](https://github.com/odoo/odoo/blob/20.0/addons/account/models/account_move.py)
