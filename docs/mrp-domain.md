# Manufacturing, Quality and Maintenance — local teaching model

The production exercises model a single fictional office-desk manufacturing order,
one assembly work center, two raw components and one optional quality gate. The
static browser app executes deterministic business transactions, not the Odoo
server, ORM, a scheduling engine, or real inventory.

## Ledger and transitions

**BoM:** one Office Desk requires 2 desk panels and 4 hardware units. The fixed
recipe is the fixture, not a general recipe editor. A learner enters and saves
the required quantities, then confirms the manufacturing order. A confirmed order
can be reduced or increased before material reservation; this permits recovery
from insufficient stock without silently creating material.

**Manufacturing order**: Draft → Confirmed → Reserved → In Progress →
Produced (not posted) → Done. Check Availability reserves the entire required
component batch. Reserved quantities remain included in physical on-hand stock.
The assembly completion consumes exactly the reserved components once. The
manufactured batch is not available in finished stock until the order is marked
Done. The raw ledger and posted finished ledger are conserved independently:

- panels on hand + panels consumed = opening panels;
- hardware on hand + hardware consumed = opening hardware;
- reservation ≤ actual component stock, and complete batch quantities are based
  on production quantity × saved recipe;
- posted finished quantity = zero until Done, then exactly the order quantity.

**Maintenance:** in designated missions an identified fault makes the assembly
work center unavailable; a corrective request progresses New → In Progress →
Repaired. Manufacturing cannot start while the work center is unavailable.
The request is tied to the single scenario order. Repair does not mutate inventory.

**Quality:** when a quality check is required, a fixed visible loose-fitting
observation must be recorded as Fail. The manufacturer then reworks that fitting
without additional material consumption. A second inspection sees the corrected
fitting and may record Pass. The original and repeat results stay in the
scenario's audit trail. Production posting requires the passing recheck.
This is a deliberately observable fixture rather than a randomized inspection;
wrong decisions fail without mutation.

The separate production ledger is visible in the scenario's Inventory view. It
does not mutate legacy sales-delivery stock: those missions have independent
fixtures and must continue to behave exactly as before. There is no procurement
automation, serial/lot traceability, partial manufacturing, scrap, variable
multi-level BoM, MPS forecasts, planning calendar, preventive maintenance, or
real quality measurement in this initial scope. Roles are simplified learner
permissions (Manufacturer, Warehouse operator, Quality inspector, Maintenance
technician); they do not claim to reproduce enterprise access rights.

## Persistence and assessment

All production fields form one optional atomic bundle of primitive values within
the existing version-1 snapshot. Existing saved records without production data
remain valid. Incomplete or inconsistent bundles are rejected rather than
silently discarded. Known current mission IDs additionally validate the actual
seed's opening stock, product, required gates and minimum stage. A production
bundle does not belong to a current legacy mission; a known current production
mission cannot resume without its bundle or be marked completed without actual
criteria passing. Older/unknown revisions remain structurally importable but
the existing revision gate does not resume them as a current lesson.

Checks compare final state with independent mission criteria, not a sequence of
clicks. Failed transactions preserve original state and history.

## Documentation alignment

Odoo 20 documentation informs the terminology and broad progression. The
single-order ledger, strict full-batch reservation, fixed loose-fitting defect,
rework gate and repair progression are pedagogical constraints, **not** a claim
that every real installation follows those rules:

- [Bills of materials](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/manufacturing/basic_setup/bill_configuration.html):
  define components/quantities and optionally operations for a manufactured product.
- [One-step manufacturing](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/manufacturing/management/one_step_manufacturing.html):
  manufacturing orders select a BoM and register production into inventory.
- [Work centers](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/manufacturing/management/using_work_centers.html):
  assign work centers to work orders; equipment can be linked to the center.
- [Pass/Fail quality checks](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/quality/quality_check_types/pass_fail_check.html):
  process a required check against specified conditions on a manufacturing order.
- [Quality control points](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/manufacturing/quality_control/quality_control_points.html):
  attach quality tests and instructions for failure to relevant operations.
- [Maintenance requests](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/maintenance/maintenance_requests.html):
  corrective vs preventive requests, link to manufacturing orders and track progress.
- [Overall equipment effectiveness](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/manufacturing/workflows/oee.html):
  example of equipment failure leading to a maintenance request and temporarily
  blocked work center.

These are source-checked documentation patterns (official indexed content),
not observations from a real vendor installation.
