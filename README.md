# ERP Learning Lab

An independent, no-account ERP learning simulator. Practice with a fictional furniture company: a customer asks for chairs, the salesperson prepares a quote, a manager reviews a customised discount rule, the warehouse reserves and delivers stock, and accounting creates an invoice and records payment.

**Educational simulation, not Odoo, SAP or Salesforce software.** No affiliation, endorsement, real company data, or certification. All records are fictional. The current first track targets selected Odoo 20.0 navigation, interface conventions, terminology and process concepts; simplified rules and documentation references are displayed in each mission. Salesforce is a CRM track. SAP and Salesforce orientations are on the roadmap after feedback on the full Odoo learning loop.

## Learning preview (0.2.0)

[Changelog](CHANGELOG.md) · [Architecture](docs/architecture.md) · [Acceptance checklist](docs/acceptance.md) · [Design research](docs/design-reference.md) · [Curriculum and sources](docs/CURRICULUM.md)

## Practice inside the ERP

Learning paths introduce each mission; the practice workspace uses a reduced Odoo-style interface with app switching, record lists and forms, operational status bars and a coaching panel. Learners use Sales, Inventory and Accounting as separate modules, rather than editing every stage from one dashboard. The exercise only exposes relevant controls and fictional records. This is a documentation-guided approximation, not a bundled Odoo installation or a certification environment.

## Running locally

Use Node.js 24. Install locked dependencies with `npm ci`, then run `npm run dev`. `npm run check`, `npm test`, `npm run build`, and `npm run test:e2e` (after `npx playwright install chromium`) validate the application. The Python runtime is copied locally by the prebuild/predev step. No runtime external API, database, account or CDN.

## Project structure

- `src/lib/contracts.ts`: reusable typed lesson/state/action contract
- `src/lib/simulation.ts`: deterministic simulated business rules
- `src/content/lessons.ts`: versioned curriculum, seeds, references and observable success criteria
- `src/lib/progress.ts`: browser-local persistence and import/export
- `src/components/`: learning workspace and isolated optional coding exercise
- `tests/`: contract, browser and regression validation
- `docs/`: product design references, acceptance checklist and implementation limits

Progress lives in your browser, not on GitHub. Export a backup to move across devices or before clearing browser data. Imported progress is untrusted and validated; it is not an official credential.

## Git workflow

`feature/*` → `dev` → validation → `main`. Feature and fix commits remain separate. The validation workflow checks the integration branches; the **Publish tested GitHub Pages site** workflow manually publishes only `main`, after checks and browser tests pass. Production runs entirely on GitHub Pages. No other hosting service is configured.

## Scope gate

The first fixed point is a complete Odoo-style quote-to-cash track, with guided and independent practice, an optional Python discount exercise, progressive hints, local progress, tested business consequences, and source disclosure. Real vendor system verification, independent learner studies, additional platforms, organization administration and cross-device sync are not claimed by this release.
