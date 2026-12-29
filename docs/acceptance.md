# ERP Learning Lab – acceptance and evidence

This is the release gate for the first Odoo simulator. It derives from the **ERP Learning Platform Architecture** proposal (28 December 2026, sections 4, 8, 12–13) and does not certify Odoo, SAP, or Salesforce proficiency. The GitHub Pages deployment is static; business transactions are fictional and local to the browser. No real vendor system is connected.

## User story traceability

| ID | Scope | Required evidence before first release |
|---|---|---|
| US-01 | Choose a lesson | Catalog lists role, level, prerequisites, product/version, and simulation status. Each available lesson loads its own seeded scenario; future tracks must not appear as completed labs. Playwright: catalog and launch. |
| US-02 | Understand request | Ticket, context, objective, and observable criteria are visible before an action. Source links and assumptions are accessible without leaving the scenario. Playwright: ticket and checks. |
| US-03 | Reproduce and solve | Actions change domain state and result-based checks, not a prescribed UI click sequence. Invalid actions explain why and leave state coherent. Vitest: reference paths and rejected transitions; Playwright: sales, inventory and invoice. |
| US-04 | Practice code | Editable Python rule, reset, explicit Run tests, syntax vs unsupported vs wrong behavior vs timeout feedback. Run real supported code in a separated local runtime; document supported subset and non-equivalence to real ORM. Playwright: fail/syntax/pass/reset with network blocked. |
| US-05 | Test boundaries/roles | Normal discount, exact threshold, above-threshold salesperson and manager cases; no salesperson self-approval. Inventory shortages, partial delivery and invalid invoice/payment must be covered. Vitest: domain boundary cases; Playwright: role approval and split delivery. |
| US-06 | Hints and solution | Progressive hints; solution only after explicit click; assisted completion distinguishable where tracked. Playwright: hints and reveal; persistence contract test. |
| US-07 | Resume or restart | Reload restores compatible local state; reset is scoped to an individual mode/lesson; export/import uses size limits, validation, and explicit conflict choice, with rejected import leaving progress unchanged. Vitest: progress validation; Playwright: reload, reset, import/export. |
| US-08 | Trust boundaries | Visible simulation and version/edition, fictional data and limitations, relevant official next-step source; distinguish documentation-checked from actually real-tested. Content contract test and Playwright. |
| US-09 | Follow story | Complete quotation → role approval → reservation → split delivery/backorder → invoice/payment; state/record consequences clear. Challenge changes quantities and threshold while preserving learning objective. Reference actions evaluated against independent criteria and Playwright exercises with new inputs. |
| US-10 | Compare platforms (later) | SAP and Salesforce orientation clearly future/limited, only source-backed context; no equivalence claims. Not a gate for the initial Odoo track; verify actual comparative lesson before expanding. |
| US-11 | Author/validate | Versioned lesson metadata, seed/actions/checks/hints/reference path, source evidence and assumptions; validate all lessons and run reference paths as a CI gate. Independent domain reviewer and real-product run remain separate activities, not claimed by software tests. |
| US-12 | Accessible controls | Keyboard reachability, semantic control labels, visible focus, non-color status, usable mobile layout and no inaccessible horizontal page overflow. Playwright keyboard/responsive smoke; screen reader and assisted user follow-up still necessary. |

## 0.2.0 interface gate

The revised learner-facing workspace must teach recognizable Odoo interaction patterns rather than show every business action on a single dashboard. Verify navigation through the Sales, Inventory and Accounting apps, related document links, lists/Kanban, and separate forms with document-specific workflow controls. Mission coaching can be collapsed; switching views must not mutate business records. Preserve the seven mission criteria, role and transaction restrictions, challenge independence and local persistence. This is a selective interface reconstruction based on official documentation, not a pixel-perfect clone or a real Odoo runtime.

## Phase gate

- **A** Discovery: intended audience (students and junior ERP learners), one English-first fictional chair-sale story and educational positioning agreed. Representative user interviews remain **unverified**.
- **B** Domain/content: every lesson's seed, criteria, and reference commands deterministic; threshold and role tests pass; references point to official documentation where used. A qualified independent domain reviewer and real Odoo test remain **unverified**. Simulator status must remain explicit.
- **C** Functional slice: all reference lesson paths satisfy declared criteria, end-to-end sales/inventory/invoice challenge works through UI, and rejected commands do not change protected state. Progress survives reload and export/import; reset and conflict handling verified.
- **D** Technical slice: actual browser-run supported Python code produces normal, threshold, above-threshold, manager, and configurable-threshold results; incorrect code, syntax and unsupported operations give useful feedback; bounded worker timeout/recovery tested. Documentation must state runtime is not genuine Odoo ORM and not an isolation guarantee for arbitrary code.
- **E** Hardening/release: typecheck, unit/contract tests, production build, browser acceptance in a representative desktop viewport and mobile viewport, and runtime no-external-network check pass. GitHub Actions deploys only static output and the production project-page base path works. Latest deployed URL and exact source SHA must be verified before stating public release. Accessibility smoke is not WCAG certification. Test import malformed/oversized content, no automatic imported execution, local storage failure handling, and no third-party runtime data collection.
- **F** SAP and Salesforce comparison: defer breadth until this Odoo slice passes and user feedback is collected. Do not create fictitious validated exercises. Real vendor lab access, certifications, account services and commercial hosting are out of scope.
- **G** Additional features/new releases need separate review and user direction.

## Automated test commands

Run from repository root:
```sh
npm ci
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright exercises the production bundle served under a project-site subpath, not just Vite hot reload. Chromium can be provided explicitly using `CHROMIUM_PATH=/path/to/chromium` when running in a constrained local environment. CI should use Playwright-managed Chromium. End-to-end fixtures use fictional data and prohibit outgoing browser requests other than the local server.

## Evidence rules / results

- At the initial branch creation the test plan is **not** evidence of a successful execution. Record actual test date, command/result, browser and SHA once integration is available.
- Passing simulation and UI tests demonstrate the educational implementation only. They do **not** independently validate real vendor workflow fidelity, security of arbitrary executable code, learner outcomes, or full WCAG compliance.
- Review target: one independent learner can complete the chair-sale process without a prescribed click script, then explain and transfer the workflow to an altered scenario. This human study needs actual learners, completion and comprehension measures, and honest results; it is not replaced by automation.

### Executed acceptance checkpoint — 28 December 2026

- Tested integrated source revision `f807484` with Node 24, actual Chromium 158.0.8127.0 and static production assets served under `/erp-learning-platform/`.
- `npm run check`: **0 errors, 0 warnings**.
- `npm test`: **105/105 tests passed** in 5 files, including domain state invariants, all seven reference pathways, local storage validation, actual Pyodide evaluation and worker lifecycle.
- `CHROMIUM_PATH=/tmp/erp-chromium/chromium npm run test:e2e`: **7/7 browser scenarios passed** (21.7 s); the earlier `c5fec82` run also passed all 7 before the final domain and UI fixes. Covered keyboard lesson launch, state-based quotation criteria, manager-only approval, exact-threshold and two-shipment transfer with rejected overdelivery/overpayment, actual local Python failure/syntax/unsupported and successful six-case rule, stepped hints/assistance, reload/export/scoped reset/validated imports, and 390 px mobile actions. Browser requests to third-party origins were disallowed; no attempted third-party requests or uncaught page errors occurred.
- Inspected actual screenshots of catalog, quotation workbench, Python lab with 6/6 results and mobile workbench; layout is usable in tested desktop and mobile dimensions.
- GitHub Pages public deployment, independent vendor specialist review, human learning-transfer study, real Odoo ORM execution, and cross-browser/accessibility-assistive-technology certification must be measured separately, not inferred from this test result.

### Final pre-release regression checkpoint — 28 December 2026

- Tested source revision `15a69f6` (including the document Content Security Policy and local favicon), with the extended acceptance tests committed alongside this report.
- `npm run check`: **0 errors, 0 warnings**.
- `npm test`: **124/124 tests passed** in 5 files.
- `CHROMIUM_PATH=/tmp/erp-chromium/chromium npm run test:e2e`: **8/8 production-browser scenarios passed** (31.7 s). The extended suite verifies catalog role/prerequisite/verification/version metadata and revision disclosure, mobile workbench and criteria shortcuts that scroll and focus the actual sections, and the custom policy preview in actual browser Python. The preview test compares a wrong starter to the expected approval, then evaluates a different 21% discount against a 20% threshold as salesperson and manager, and checks the exact 20% boundary. The downloadable progress record remains incomplete and its simulated business state equals the original seed, proving previews do not grade or mutate the mission.
- No observed outgoing third-party runtime requests, uncaught page errors, or console Content Security Policy errors in the final suite. This is a tested static-browser constraint, not a general claim that the browser or arbitrary code is a secure sandbox.
- This local production preview is not a real vendor environment, a human learner study, a comprehensive security/accessibility audit, or proof of live deployment. The corresponding public deployment must still be checked.

### Odoo workspace redesign checkpoint — 28 December 2026

- Production source tree `e3958da4108eb2cc61703f4a461f56e9b734b47d` validated after integrating the new interface, seven revised guides and extended browser suite; Node 24, Chromium 158.0.8127.0.
- Typecheck: **0 errors, 0 warnings**; Vitest: **124/124**; production browser tests: **13/13** (58.7 s). All seven business missions remain achievable, including the independent end-to-end order-to-cash challenge. Tests exercise actual module navigation, record search, list/Kanban mode, smart links, dialogs and cancellation, protection of unsaved drafts, role restrictions, mobile layout, optional coaching, local persistence, and two real browser-local Python scenarios. Network and console error guards remain enabled.
- Actual 1440×1000 desktop and 390×844 mobile screenshots reviewed: quotation and invoice forms, app launcher, Inventory Overview and delivery form. Mobile line tables scroll inside their own container. No generic all-in-one record view remains in functional missions.
- This validates the simplified training interface; no live Odoo installation or independent learner study was performed. GitHub Pages build/deployment is a separate CI gate.

## 0.3.0 functional expansion gate

- CRM and Purchase have distinct, authentic learning sections and actionable forms. Verify CRM qualification and linked quotation, RFQ editing/sending, purchase order confirmation, and receipt smart links.
- All five application areas remain accessible from the ERP launcher. Module navigation and view changes must not mutate transaction state.
- Guided courses show a prominent business request followed by numbered steps. Independent assessment hides procedural instructions by default.
- The final assessment must require the connected CRM, Sales, Purchase, Inventory and Accounting outcomes, including shipment before replenishment and a bounded confirmed-PO receipt; role and monetary invariants must reject invalid actions.
- Preserve the original seven mission IDs/revisions and local progress importability. Run the existing suite and new capstone browser path; do not claim actual Odoo proficiency or production workflow equivalence.

### Executed 0.3.0 functional checkpoint — 29 December 2026

- Integrated source tree `0a4f1cf4e6040c795e8f33ea2e1b51464ec13b5a`: typecheck **0 errors, 0 warnings**; Vitest **170/170** in six files; actual production Chromium **18/18** (1.0 min), with all previous 13 browser scenarios retained. Production static project-path build and no-external-runtime-request/console guards passed.
- Final capstone: all **21/21** criteria passed across CRM (3/3), Sales (5/5), Purchase (4/4), Inventory (5/5), Accounting (4/4). Browser exercised opportunity qualification, linked quote, explicit manager approval, 12-unit shipment before receipt, 18-unit confirmed PO and bounded receipt, remaining shipment, €3,960 invoice/payment. Test rejects wrong-role authorization, receipt before PO confirmation, and excess quantities; export verifies final persisted state.
- Additional browser coverage verifies module-based course navigation, bold request before numbered guidance, default independent final assessment, mobile Instructions focus and active CRM stage visibility, linked receipt/sales records and progress persistence. Reviewed actual desktop/mobile captures, including CRM pipeline, purchase form, guided coach and completed final invoice.
- Independent QA ran two 18-scenario production suites before final small responsive/coach refinements, then 5/5 focused scenarios on final feature tips. The integrated release candidate also repeated all 18. No claim of actual vendor certification or real Odoo runtime validation. Deployment must be independently confirmed.
