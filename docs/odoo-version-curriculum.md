# Odoo 17–20 learning contexts

The portal supports selecting the major Odoo version (17.0, 18.0, 19.0 or 20.0).
The core simulation is not a full installation of any edition or version. The
existing 16 functional missions and five pure-Python coding tickets retain their
IDs, scoring, prerequisites and stored progress. Their business objectives are
common training concepts; the illustrations and reference solution examples
originated from Odoo 20 documentation. Company-specific gates, such as discount
approval and the simplified production sequence, are not claims of built-in Odoo
behavior. Older installed editions, localization and optional addons may differ.

The selected major version is stored in existing browser preferences, defaults
to 20.0, and follows learners between areas. Version exercise completion is
separate (each behavior variant counts once); switches do not reset course
progress. These extra completions, like coding completion, are local-only and
not included in functional mission backup exports. In-progress supplemental
exercise edits are only retained while the catalog remains open.

| Area | 17 | 18 | 19 | 20 |
|---|---|---|---|---|
| Shared business missions | same 16 | same 16 | same 16 | same 16 |
| Shared Python rules | same 5 | same 5 | same 5 | same 5 |
| Stocked product | Storable Product | Goods + Track Inventory | same as 18 | same as 18 |
| Perpetual accounting | stock movement | stock movement | invoice-level + closing | same as 19 |
| Manual delivery reservation | Check Availability | Check Availability | Check Availability | Reserve |
| Destination package on MO | not a version lab | not a version lab | not a version lab | new version lab |
| XML list and window action | tree / tree,form | list / list,form | same as 18 | same as 18 |
| SQL constraint declaration | _sql_constraints | _sql_constraints | models.Constraint | same as 19 |
| External API | legacy architecture | legacy architecture | JSON-2 introduced | removed db RPC service; JSON-2 alternative |

## Verified sources and bounded workshops

- [17 product types](https://www.odoo.com/documentation/17.0/applications/inventory_and_mrp/inventory/product_management/product_tracking/type.html)
  vs [18 release notes](https://www.odoo.com/odoo-18-release-notes),
  [18 product types](https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/inventory/product_management/configure/type.html),
  [20 reordering rules](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/inventory/warehouses_storage/replenishment/reordering_rules.html).
  Configure a fictional valve; track five received units and enable the
  possibility of replenishment. The result is a simulated record, not a real receipt.
- [19 valuation cheat sheet](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/inventory_valuation/cheat_sheet.html)
  explicitly describes the shift in perpetual valuation from stock moves to
  invoice-level accounting, with accrual/closing adjustments. Receive five units
  worth 50 EUR, inspect stock versus accounting, then post a matching bill.
  Not a full journal engine or a periodic valuation exercise.
- [20 release notes](https://www.odoo.com/odoo-20-release-notes): "Put in pack
  from MO". Select a destination package and produce four fictional units.
- Manual reservation: [17](https://www.odoo.com/documentation/17.0/applications/inventory_and_mrp/inventory/shipping_receiving/reservation_methods/manually.html),
  [18](https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/inventory/shipping_receiving/reservation_methods/before_scheduled_date.html),
  [19](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/shipping_receiving/reservation_methods/before_scheduled_date.html),
  [20](https://www.odoo.com/documentation/20.0/fr/applications/inventory_and_mrp/inventory/shipping_receiving/reservation_methods/manually.html).
  Only the displayed delivery action label changes, not reservation or grading.
- [17 view architecture](https://www.odoo.com/documentation/17.0/developer/reference/user_interface/view_architectures.html),
  [18 view architecture](https://www.odoo.com/documentation/18.0/developer/reference/user_interface/view_architectures.html)
  and their action descriptions: validate XML root and action mode together; show
  the miniature purchase line UI. The validator is a bounded teaching parser.
- [18 constraints tutorial](https://www.odoo.com/documentation/18.0/developer/tutorials/server_framework_101/10_constraints.html),
  [19 constraints tutorial](https://www.odoo.com/documentation/19.0/developer/tutorials/server_framework_101/10_constraints.html):
  demonstrate documented styles and positive-quantity test cases, not SQL execution.
- [19 external API](https://www.odoo.com/documentation/19.0/developer/reference/external_api.html),
  [20 external API](https://www.odoo.com/documentation/20.0/developer/reference/external_api.html):
  JSON-2 introduced in 19; 20 removes the old database service rather than all
  legacy RPC services. A mock connector is repaired without HTTP requests or
  credentials. This is not a full migration guide.

Everything runs in the browser on GitHub Pages; no runtime ERP server or external
service is required. Official references are optional reading links. The
bilingual guide and in-page tour explain the major version chooser.
