# Changelog

## 0.12.0 — Optional premium edition (candidate)

- Add a separate, opt-in bilingual expert library with protected worked solutions and advanced configuration exercises for Odoo, SAP and Salesforce. Public builds contain preview metadata only.
- Google sign-in and server-side Firestore rules check verified UID/email and a manually managed entitlement. All client writes and listing are denied; no payment processor or account requirements in the free build.
- Add guided step-by-step resources and editable configuration drafts with saved-record preview and outcome checks.
- Preserve free learning routes, previous progress and the current GitHub Pages demo. Firebase Hosting and production access still require owner provisioning and validation.
- Guard premature SAP invoice posting in exception scenarios.

## 0.11.0 — Deepen SAP and Salesforce training

- SAP: partial goods receipt, defective return and replacement, invoice discrepancy, and final procurement assessment; add an ABAP availability rule.
- Salesforce: customer follow-up and forecast review, comprehensive lifecycle assessment, and SOQL amount-boundary practice.
- Final assessments preserve existing progress and expose procedural guidance only on request.
- Fix vendor attempt loss across Guide navigation, stale curriculum metadata, and transaction/forecast validation. Keep all workspaces independent and entirely local.
- Expand the bilingual visual guide and regression suite. The approved homepage and Odoo curriculum are unchanged.

## 0.10.0 — Three distinct learning platforms

- Preserve the minimal landing page and add a dedicated platform chooser. Activate SAP S/4HANA and Salesforce Sales Cloud alongside the existing Odoo track.
- Add separate SAP procurement, receipt, invoice and ABAP practice, and Salesforce lead conversion, opportunity management, SOQL and Apex practice. Each is an intentionally limited independent simulation.
- Track completions per vendor and per path, extend bilingual guides and contextual onboarding; retain Odoo missions, versions, backup format and repository-only hosting.

## 0.9.1 — Clearer functional course navigation

- Separate large module headings from indented mission rows. Each module can expand or collapse independently; start with CRM expanded for a compact overview.
- Add expand/collapse all, visible progress counts and automatic expansion of filtered results. Preserve lesson IDs, version paths and grading.
- Update bilingual guide and contextual onboarding; verify keyboard, French dark mode and mobile layout.

## 0.9.0 — Odoo version-aware curriculum

- Add persistent Odoo 17/18/19/20 selection across Functional and Coding, keeping the home design unchanged.
- Preserve shared mission and ticket IDs and progress; group only documented product, valuation, production, XML, constraint and API differences into separate exercises.
- Provide interactive local ERP records and bounded editable migration labs with bilingual instructions, checks and official references.
- Track each distinct version variant once, with separate local progress, and extend both onboarding and the illustrated guide.

## 0.8.0 — Contextual onboarding

- Add an in-page, learner-paced first-visit walkthrough across the major learning areas, using the actual interface rather than a separate tutorial.
- Offer accessible Next, Back, Done and Skip, with replay available for returning learners and versioned local onboarding state.
- Preserve the existing visual guide, homepage, functional missions and code assessments.
- Protect accepted functional changes from rapid refreshes during pending IndexedDB writes using a bounded local recovery journal; keep the previous backup format.


## 0.7.0 — Production practice and platform polish

- Add Manufacturing, Quality and Maintenance rubriques with bill-of-materials practice, work order and stock operations, quality rework and corrective equipment recovery.
- Add an independent integrated production challenge while retaining every previous functional mission and the five coding workshops.
- Refine interior course navigation, progress, guide and instructional hierarchy while preserving the approved homepage.
- Keep production state isolated and deterministic, with explicit training-specific boundaries and no external ERP service.


## 0.6.1 — Editorial landing-page refinement

- Redesign all three platform cards as visually distinct, dimensional gradient surfaces with original product-inspired artwork.
- Replace visible ordinal counters and text-symbol carousel controls with a compact, accessible manual-first navigation treatment.
- Preserve the single welcome CTA, responsive bilingual portal, course routes, coding workshops and learner progress.


## 0.6.0 — Product-led practice

- Refine Odoo platform and path cards with recognizable business records and module previews; keep the minimal welcome.
- Improve contextual visual guidance and extend it for Contacts and Project.
- Add real simulated workflows for the two new functional module rubriques, retaining the original curriculum and capstone.
- Reframe the five coding workshops around Odoo-style record actions, a compact editing workspace and business outcomes before and after the learner patch.
- Separate bounded local Python startup from the existing rule execution deadline; retain the restricted-language safety boundary.


## 0.5.0 — Student learning and coding paths

- Research-led minimalist welcome, one Start learning CTA and visual cyan/ink annotated guide.
- Large distinct Odoo Functional and Coding paths; student-facing layout and role-specific navigation.
- Five restricted browser Python workshops with reproduction, rule editing, tests, simulated deployment and before/after record retest.
- Preserve functional missions and prior progress, bilingual/theme preferences and static-only hosting.

## 0.4.0 — Learning portal

- Add a dedicated landing page with welcome carousel and stacked product cards, a standalone progress desk and expandable guide.
- Separate Odoo practice from the product-neutral learning portal. SAP and Salesforce remain clearly marked as upcoming tracks.
- Add English/French interface and lesson content, plus accessible light and dark preferences that persist separately from progress.
- Preserve existing functional lesson IDs, grading rules, practice modes and local progress. No new runtime services or coding exercises.

## 0.3.0 — Five-module functional path

- Add CRM opportunities and Purchase RFQ/purchase orders with linked quotation and warehouse receipt workflows.
- Separate the module curriculum and place the business request and concise numbered guidance first. Independent mode retains goals without revealing the procedure.
- Add a final integrated CRM–Sales–Purchase–Inventory–Accounting assessment, with outcome checks and correct transaction boundaries.
- Preserve the earlier seven lessons and compatible local progress. No new technical lab or external hosting service.

## 0.2.0 — Odoo-style practice workspace

- Replace the generic all-in-one mission record with a reduced ERP interface organized around Sales, Inventory and Accounting.
- Keep business rules, exercises, local progress, guided/challenge modes and the optional Python lab.
- Base operational navigation and form terminology on official Odoo references; custom simulation behavior remains explicitly labeled.

## 0.1.0 — Odoo-first learning preview

### Learning experience
- Seven connected fictional furniture-company missions with versioned seeds, roles, prerequisites, source references, success criteria, graduated hints and a reference solution.
- Guided practice, independent challenge and optional technical lab; results are checked against the business state and not a click script.
- Responsive record workbench, stage map, activity trail, progress desk and validated local JSON backups.

### Simulation
- Quote preparation, discount approval (explicit fictional customization), sales order confirmation, warehouse reservation, shipment before replenishment, backorder and full-delivery invoice/payment.
- Role and input validation, exact currency rounding, actionable failure messages and deterministic independent challenge.

### Technical exercise
- Pinned browser-local Python/WASM execution with six fixed cases, syntax/unsupported-code feedback, cancellation/timeout and a custom quotation policy preview.
- Deliberately restricted Python language; no real Odoo server, arbitrary code runner, external inference service, CDN or account.

### Release discipline
- Feature and fix branches merged into dev; CI and independently exercised production browser tests validate the static build before publication on main.
- SAP and Salesforce are planned next tracks, with official resources rather than unvalidated exercises. Await learner feedback before expanding.
- Documentation checked, not real vendor-tested or certified. Independent domain reviewer and learner study remain open.
