# Design decisions

The interface is an original, independent educational workbench, not an imitation of a vendor site. No imported vendor logos, screenshots, fonts, or stylesheets are needed at runtime.

| Reference (official) | Pattern applied |
| --- | --- |
| [SAP Fiori Object Page Floorplan](https://www.sap.com/design-system/fiori-design-web/v1-154/page-types/floorplans/object-page) | Clearly identified business object, prominent status, separated record sections and contextual actions in a responsive layout. |
| [GOV.UK Complete multiple tasks](https://design-system.service.gov.uk/patterns/complete-multiple-tasks/) and [task list](https://design-system.service.gov.uk/components/task-list/) | Grouped curriculum, explicit not-started/in-progress/completed states, resumable work. |
| [Atlassian Section message guidance](https://atlassian.design/components/section-message/usage) | Errors distinguish severity in text and explain a recovery step; actionable inline feedback near the business record. |
| [Salesforce Trailhead classroom guide](https://trailhead.salesforce.com/content/learn/modules/salesforce-in-the-classroom/kick-off-learning-with-trailhead) | Distinguish guided projects and independent challenges; assess business results rather than a single click path. |
| [Odoo quotation documentation](https://www.odoo.com/documentation/20.0/applications/sales/sales/sales_quotations/create_quotations.html) and [invoicing policies](https://www.odoo.com/documentation/20.0/applications/sales/sales/invoicing/invoicing_policy.html) | Familiar business-record terminology, quotation status, order lines, delivery and invoice quantities. Scenario-specific approval rules are explicitly called out as simulated customisations. |

## A visual system, not a marketing site

- Two main views: a curriculum desk and an interactive business-record workbench. On desktop, navigation remains separate from the main task, and task objectives/checks stay together next to the record. Mobile collapses these into a single readable column.
- Off-white background, white work surfaces, muted slate text, indigo accent and fine dividers; a single strong primary action per context. Mono numerals and aligned tabular data make ERP records legible.
- Use explicit textual status as well as colour. Native labels/buttons/selects, keyboard focus indicators, skip link, no hover-only instructions, live action result messages, and reduced-motion support.
- Content and simulation state are separate. The UI consumes the lesson definition, not hard-coded answers. The curriculum is sequentially recommended rather than locked.
- Role switching changes the simulated persona and never represents a real login. The exercise engine decides the permitted transitions.
- Guided mode reveals incremental hints, Challenge withholds hints until explicitly requested, Technical is displayed where supported. Completion is tied to observable criteria.
- Progress is local only. A reset is scoped to the current lesson/mode and import requires explicit replacement confirmation.
