# Manufacturing, Quality and Maintenance: functional learning scope

Four bilingual, independently resettable Office Desk scenarios extend the original twelve missions. The Manufacturing (MRP), Quality and Maintenance sections each lead to a separate practice record; the production assessment tests all three together, with inventory outcomes, without a prescribed click path. The existing five-module opportunity-to-cash assessment is unchanged.

## Exact material and production balance

The standard teaching bill of materials requires **2 panels and 4 hardware units per Office Desk**. With no replenishment or scrap, material consumption is the finished batch quantity times the per-unit requirement; remaining raw stock equals opening stock minus consumption. All balances are whole physical units.

| Mission | Opening panels / hardware | Desks | Demand and consumption | Final panels / hardware | Final finished desks | Additional gates |
|---|---:|---:|---:|---:|---:|---|
| `mrp-manufacture` | 10 / 24 | 3 | 6 / 12 | 4 / 12 | 3 | None |
| `quality-rework` | 8 / 20 | 2 | 4 / 8 | 4 / 12 | 2 | Initially assembled; first fail, one rework, then pass |
| `maintenance-recovery` | 8 / 16 | 3 | 6 / 12 | 2 / 4 | 3 | Initially reserved; corrective repair before assembly |
| `production-capstone` | 12 / 20 | 4 | 8 / 16 | 4 / 4 | 4 | Corrective repair, fail/rework/pass before release |

The quality lesson starts with the components already consumed and finished goods not yet registered; the table reconstructs its opening inventory before assembly. The maintenance lesson starts with a previously recorded reservation. No final scenario leaves outstanding component reservations.

## Source-backed workflow distinctions

| Resource checked | Learning point | Deliberate simulation boundary |
|---|---|---|
| [Odoo 20 bill of materials](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/manufacturing/basic_setup/bill_configuration.html) | A bill of materials gives component quantities and may include production operations. | Fixed recipe, 1 desk output per BoM, two components, one pre-created order. |
| [Odoo 20 one-step manufacturing](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/manufacturing/management/one_step_manufacturing.html) | The manufacturing order records product, BoM, production quantity and operations; producing closes the order and records manufactured stock. | Three explicit training events distinguish reservation, assembly consumption, and finished stock release. No location transfers, flexible consumption, partial output, yield or valuation. |
| [Odoo 20 Shop Floor](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/manufacturing/shop_floor/shop_floor_overview.html) | Work orders are executed at work centers; finished operations can move the manufacturing flow forward, and workers may request maintenance. | One discrete assembly operation and a training role switch; no labor timing, employee assignment or scheduling engine. |
| [Odoo 20 quality control points](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/manufacturing/quality_control/quality_control_points.html), [pass/fail checks](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/quality/quality_check_types/pass_fail_check.html) | A QCP can trigger a manufacturing inspection against a defined condition; a failed check may require follow-up and an alert. | The fictional company explicitly requires a successful reinspection before accepting the finished batch. The deterministic defect is a loose fitting; correcting it does not consume new material. Actual rework can use additional components, scrap, quality alerts, or separate orders. |
| [Odoo 20 maintenance requests](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/maintenance/maintenance_requests.html), [work centers](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/manufacturing/management/using_work_centers.html) | Corrective maintenance addresses an existing fault; configured blocking of a work center can prevent other operations from being scheduled while maintenance is in progress. | A single blocking fault and a corrective request; the repair restores the center without changing the original material reservation. No repair parts, preventive calendar, technician capacity, or duration. |

The learner uses original simulator records and outcomes. Neither the criteria nor the technology claim real Odoo integration, feature parity, stock movements, maintenance servicing, or production costing in a live ERP. Odoo 20 documentation supports the educational vocabulary; the displayed stages, permissions and gates are training simplifications. No runtime data leaves the browser.
