# ERP Learning Lab

An independent, no-account ERP learning simulator. Practice with a fictional furniture company: qualify an opportunity, prepare a quotation, review a discount exception, purchase missing stock, reserve and deliver goods, invoice and record payment, and practice manufacturing with component stock, quality and equipment maintenance.

**Educational simulation, not Odoo, SAP or Salesforce software.** No affiliation, endorsement, real company data, or certification. All records are fictional. The current track offers Odoo 17.0, 18.0, 19.0 and 20.0 learning contexts. The shared process simulation follows selected Odoo 20.0 interface conventions; version-specific exercises use the documented behavior of the selected release. Simplified rules and references are disclosed in each mission. Salesforce is a CRM track. SAP S/4HANA and Salesforce Sales Cloud each offer a separate simplified functional and coding workspace, inspired by Fiori and Lightning respectively, without a vendor runtime.

## Learning preview (0.12.0 candidate)

[Changelog](CHANGELOG.md) · [Architecture](docs/architecture.md) · [Acceptance checklist](docs/acceptance.md) · [Design research](docs/design-reference.md) · [Student UX research and vote](docs/student-ux-decision.md) · [Curriculum and sources](docs/CURRICULUM.md)

## Learning portal

The minimal home has a manual-first editorial welcome carousel and three dimensional, platform-specific Odoo/SAP/Salesforce card surfaces with one Start learning action. Original visual motifs suggest each product’s domain; all three tracks are available. The product simulator, progress desk and visual annotated guide have their own destinations. Start learning opens the platform selector. Each of Odoo, SAP and Salesforce offers a separate Functional or Coding path. The SAP and Salesforce code exercises use restricted local evaluators, not actual vendor runtimes. English/French and light/dark preferences are local, independent of learning progress. The guide is maintained as a bilingual registry; each new learning feature should add or revise the relevant guide entry before release. A separate first-visit, learner-controlled onboarding tour highlights real controls on the current page. Returning learners can replay it; it does not perform business actions or change their progress.

- `#/home` (or the bare URL): learning portal.
- `#/platforms`: choose Odoo, SAP or Salesforce.
- `#/sap`: simplified SAP S/4HANA Functional and ABAP learning workspace.
- `#/salesforce`: Salesforce Sales Cloud Functional and Apex/SOQL learning workspace.
- `#/odoo`: choose Functional or Coding.
- `#/catalog`: Odoo Functional course with collapsible module headings, mission counts, bulk expand/collapse and automatic expansion of search results.
- `#/odoo/coding`: five coding workshops.
- `#/odoo/coding/<ticketId>`: isolated coding workbench.
- `#/lesson/<id>/<mode>`: existing Odoo-style workspace links.
- `#/progress`: learner progress and backup/restore.
- `#/guide` (legacy `#/about` alias): growing help library.

## Optional premium edition

The existing free simulator does not require any account. A separate enabled build provides an expert library: four complete assessment walkthroughs and nine advanced configuration labs. Protected lesson records, solution steps and configuration expectations must exist only in the authenticated owner's Firestore database/private backups. This repository contains preview metadata and generic rendering and validation code, not those records. Google sign-in alone does not confer access; the owner manually grants or revokes the verified learner's entitlement. There is no online checkout or billing-card processing. See [secure deployment and owner approval](docs/premium-access.md). The commercial edition must use appropriate hosting rather than GitHub Pages; the default unconfigured build remains non-commercial and network-independent.

## SAP and Salesforce practice

SAP offers eight functional missions and three restricted ABAP tickets; its final assessment combines partial receipts, damaged-goods return, replacement, and strict training invoice matching. Salesforce offers seven functional missions and three restricted Apex/SOQL tickets; its final assessment combines lead conversion, proposal, follow-up, forecast review and customer acceptance through Closed Won. Each final assessment has optional guidance and checks linked business outcomes, not just a final status. The illustrated Guide can be opened from either vendor workspace without losing the current attempt, then exited via the return button. The attempt is held in memory for this guide visit only, not across full refresh or unrelated navigation; completion IDs remain local.

## Odoo versions

Choose 17, 18, 19 or 20 on the Odoo path or either catalog. The 16 functional missions and five Python business-rule tickets form one shared curriculum. Separate, selectable version practices cover five distinct functional variants and five distinct technical variants; equivalent behaviors across releases use the same completion ID. Topics include inventory configuration, perpetual valuation, automatic MO destination packaging, XML views/window actions, SQL constraint declarations and the 20 database RPC migration. See [version curriculum and sources](docs/odoo-version-curriculum.md).

## Practice inside the ERP

Learning paths are organized by module: Contacts, CRM, Sales, Purchase, Inventory, Accounting, Project, Manufacturing, Quality and Maintenance. Each guided mission begins with the business request and concise numbered steps; an independent assessment withholds the procedural steps. The reduced Odoo-style interface offers app switching, record lists, forms, operational status bars, related records and a collapsible coaching panel. The exercise only exposes relevant controls and fictional records. This is a documentation-guided approximation, not a bundled Odoo installation or a certification environment.

## Coding inside the training simulation

Five independent development tickets cover Sales (discount policy), CRM (required fields), Purchase (minimum quantity), Inventory (low-stock indicator) and Accounting (overdue indicator). Reproduce the faulty behavior in a small Odoo-style record, reset the fixture, edit only the relevant bounded Python rule, pass the cases, deploy it **only** into the current training simulation, and retest the business action. The visible document, operational state and related-record count give the rule output a business context. Positive and negative retests distinguish real policy behavior from a rule that always returns a constant. The Sales coding ticket uses the guide's inclusive 20% threshold; the existing functional capstone remains its independent 10% approval scenario.

Coding completion is stored independently from functional mission progress. The current coding draft, tests, stage and isolated record remain available when navigating within the same browser tab; a full reload starts the attempt again. The existing optional Python preview remains accessible via old mission links; the new Coding course is the main development path.

## Running locally

Use Node.js 24. Install locked dependencies with `npm ci`, then run `npm run dev`. `npm run check`, `npm test`, `npm run build`, and `npm run test:e2e` (after `npx playwright install chromium`) validate the application. The Python runtime is copied locally by the prebuild/predev step. No runtime external API, database, account or CDN.

## Project structure

- `src/lib/contracts.ts`: reusable typed lesson/state/action contract
- `src/lib/simulation.ts`: deterministic simulated business rules
- `src/content/lessons.ts`: versioned curriculum, seeds, references and observable success criteria
- `src/content/lessons-fr.ts`: translated display content, no changes to lesson identity or grading
- `src/content/portal-guide.ts`: bilingual visual-guide registry
- `src/lib/i18n.ts`: UI localization and translation of stored feedback without changing raw data
- `src/lib/progress.ts`: browser-local persistence and import/export
- `src/components/`: learning workspace and isolated optional coding exercise
- `tests/`: contract, browser and regression validation
- `docs/`: product design references, acceptance checklist and implementation limits

Progress lives in your browser, not on GitHub. Export an Odoo functional backup to move that progress across devices or before clearing browser data. Coding, version and vendor completions are separate and are not included in that backup. Imported progress is untrusted and validated; it is not an official credential.

## Git workflow

`feature/*` → `dev` → validation → `main`. Feature and fix commits remain separate. The validation workflow checks the integration branches; the **Publish tested GitHub Pages site** workflow manually publishes only `main`, after checks and browser tests pass. Production runs entirely on GitHub Pages. No other hosting service is configured.

## Scope gate

The functional checkpoint includes the original five-module opportunity-to-cash course with procurement and the independent integrated assessment, plus standalone Contacts and Project practice. A separate production assessment connects the Manufacturing, Quality, Maintenance and Inventory perspectives within a fictional production order. Guided practice, an optional existing Python discount exercise, progressive hints, local progress and source disclosure remain available. A separate beginner Coding path uses restricted Python business-rule exercises with before/after records, test outputs and simulated deployment. It does not execute actual Odoo ORM code; real server setup is outside scope. Real vendor system verification, independent learner studies, additional live vendor integrations, organization administration and cross-device sync are not claimed by this release.
