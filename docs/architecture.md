# Architecture and scope

The visitor browser contains the presentation, business engine, lesson catalog, progress storage and optional restricted Python lab. GitHub Pages serves prebuilt static assets; GitHub Actions builds and tests them. There is no runtime server or remote user database. The publicly distributed exercise definitions and solutions are deliberately not secret: this is a learning tool, not a secure exam.

## Data flow

1. A learner opens a versioned mission and a copy of its deterministic seed.
2. The simulator checks each command against business permissions and preconditions; failed steps do not mutate records.
3. Criteria read the resulting state and compare actual/expected outcomes independently of click order.
4. Hints and solution reveal are recorded with progress, which is stored locally per mission and mode.
5. An optional constrained Python exercise applies the educational discount decision to known test cases. It is not the real Odoo ORM. See the technical runtime limitations.
6. Export/import preserves compatible progress without sending files to a server.

No external font, tracking, CDN, API, account, real vendor data or live production system is needed. The repository is public and all samples are synthetic. Source documentation links may be opened voluntarily.

## Delivery gates

A–B: product/contract decisions and evidence sources. C–D: complete functional/technical learning loop. E: local and CI hardening, Pages deployment and manual learner feedback. Phase F is deferred until feedback. Domain specialist review and an independent learner study remain separate from software validation; do not claim them as completed without evidence.

Version 0.3.0 denotes the expanded five-module Odoo-style learning preview, not a verified vendor course. Lesson mode and business state remain separate from presentation navigation; switching between an app, list, Kanban and record form does not change the business state. Only validated domain transactions do. Optional CRM and Purchase state extends the previous single-order exercise without changing legacy lesson snapshots. A linked purchase receipt is bounded by the confirmed purchase quantity. CRM-to-Sales and Purchase-to-Inventory links are modeled explicitly; real vendor workflows, taxes, supplier billing and bank reconciliation are outside this checkpoint.

## Browser policy

The static document declares a restrictive CSP for app assets, local network
requests, styles, and workers. A meta policy is not a substitute for server-set
headers, a sandboxed origin, or arbitrary-code isolation; static Pages does
not let this app set a separate policy on worker responses. The optional
Python exercise is deliberately a constrained language, with fresh workers,
strict AST validation, primitive-only inputs and termination on timeout.
External documentation links are voluntary navigations, not runtime requests.

## Portal and product boundaries (0.4.0)

The root URL now presents the platform-neutral portal, not an Odoo record or progress table. Portal routes (home, platforms, progress, guide) have their own visual language, while the Odoo catalog and lesson routes retain the existing ERP workspace and business state. SAP and Salesforce now each have their own isolated workspace, mission snapshots, guarded business-state functions and bounded coding evaluators. Supplemental completion IDs use independent localStorage; they never mutate Odoo records or its export schema. Progress remains indexed by lesson ID, revision and mode, not selected language or theme.

The EN/FR display layer translates lesson prose, criterion labels and engine messages without transforming canonical state or history. Preferences are saved under a separate localStorage key; backups remain version 1 progress only. Unknown or inaccessible preference storage falls back safely to English/light without affecting the progress store.

The guide registry groups independent expandable entries by getting started, practice, and Odoo modules. When shipping a feature, add the related bilingual guide entry or update its existing instructions, keep stable IDs, and extend guide integrity / browser coverage. Do not advertise unsupported vendor features.

## Product-led practice (0.6.0)

The original five-module opportunity-to-cash simulation and capstone remain intact. Contacts adds a linked person/company record; Project adds a task board with assignment and a predecessor dependency. These two standalone labs have isolated, versioned seeds and observable business-state criteria. They do not share state with the existing capstone or a real Odoo installation.

The coding workbench renders simulated module-specific record forms and related documents from the actual Python result, with a compact read-only add-on context and one editable rule. A failed action leaves the business record unchanged; any related record is a simulated demand or record, not a live vendor transaction. The before/after snapshot compares the same original fixture, and completion still requires the original retest plus an opposite outcome. In-tab navigation preserves an attempt; reload does not. Each worker has a bounded 90-second initialization stage and a separate rule execution budget of at most 30 seconds, starting only after genuine readiness. No external services or arbitrary Python packages are added.

## Production practice (0.7.0)

Manufacturing, Quality, Maintenance and the production inventory view operate on the same optional manufacturing bundle in each production mission. It tracks the bill of materials, manufacturing order lifecycle, component stock/reservations/consumption, finished stock, equipment status, maintenance request, and quality check state. The learner changes these records through role-validated commands; the assessment checks end state, not clicks. The legacy order-to-cash and Contacts/Project state stays compatible and independent. No real inventory, work center, ERP server, or Odoo ORM is involved.

The production path uses a one-order teaching simplification. Manufacturing, repair and inspection do not model full warehouse routes, multiple lots, scheduling, costs, traceability, multi-step transfers or actual Odoo access-control configuration. Source-linked scenario instructions distinguish the training policy from vendor behavior.

## Contextual onboarding and reload recovery (0.8.0)

A separate route-level onboarding registry explains existing controls with manually advanced spotlight messages. It uses browser-local visit preferences, independent of the functional and coding progress stores. It never dispatches an ERP action or grades a mission. The established illustrated guide remains available.

Functional writes are staged as bounded, validated local recovery snapshots before asynchronous IndexedDB transactions. Revisions are independent of the timestamps inside lesson records, so an intentional reset or imported replacement is preserved as a snapshot rather than merged accidentally. The journal is not synced across devices, cannot protect data if all browser storage is cleared, and is cleaned after durable acknowledgement. If local persistence is unavailable, the application warns the learner and accepts a functional backup export; do not treat the training progress as a credential.
