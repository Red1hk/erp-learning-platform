# SAP S/4HANA learning track
Independent educational approximation, not a SAP client, certification, or ABAP runtime. Fictional bearings purchasing records and plant 1000. No external services, data, library, logos, trademarks in artwork or copied screenshots; product names identify the educational topic.
## Design choices
- [Fiori launchpad spaces](https://www.sap.com/design-system/fiori-design-web/v1-148/foundations/integration-and-services/sap-fiori-launchpad/sap-fiori-launchpad-spaces) and [navigation course](https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition/navigating-the-sap-fiori-launchpad_a3ea5351-a1d2-4c44-a5da-c5af15e2af77): role spaces, essential app tiles, shell and navigation offer familiarization without overwhelming menus.
- [Fiori floorplans](https://www.sap.com/design-system/fiori-design-web/v1-145/discover/sap-products/sap-s4hana-only/best-practices-for-designing-sap-fiori-apps): list report and object form with record status and history, original visual design.
- [Manage supplier invoices](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/48b1ed26c54c440abd913f4a174d7b4d/4e246b54f94c8f4ce10000000a4450e5.html): simulate/post validation. Training configuration requires full goods receipt and exact net values, no tolerance, tax or payment execution. This is a specific simplified GR-based matching configuration, not universal SAP behavior.
## Functional stories
1. Purchaser creates an order: Northline, 40 bearings, €25 each.
2. Warehouse clerk posts quantity against purchase order; stock starts at 12 and rises to 52. Valid partial receipts permitted, overreceipts and other locations blocked.
3. Accounts payable matches net €1,000 invoice against receipt & order; simulate first, then post and observe payable. Duplicate postings blocked.
4. Integrated procure-to-invoice assessment: perform the three workflows on one linked record. No actual payment or FI ledger simulation.
## Coding
[ABAP IF keyword](https://help.sap.com/docs/abap-cloud/abap-keyword/if). Two original method-body tickets. Approval >€1,000 (not at equality), stock replenishment <20 (not at equality). A bounded interpreter validates the entire single IF/ELSE/ENDIF with one numeric comparison and boolean assignment per branch; tests exercise boundaries and opposite outcomes. No eval or arbitrary code execution. Apply only after current source passes deterministic tests. Mock record preview only.
## Scope
Each selected mission can be reset; draft practice records are session-local. Parent portal stores completed IDs separately. English/French and light/dark follow global preferences. No connections to SAP, no claims of actual deployment.
