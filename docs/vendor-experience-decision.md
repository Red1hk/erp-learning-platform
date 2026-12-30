# Multi-platform experience decision (v0.10.0)

## User goal

Familiarize learners with SAP S/4HANA and Salesforce Sales Cloud through a realistic subset of records, controls and simple coding functions. This is a training environment, not a replacement for a licensed system, a copied interface or a certification. The site remains fully static on GitHub Pages without accounts, network services, or vendor runtimes.

## Design alternatives and vote

Three independent reviewers favored **A: product-specific simplified workspaces**, after checking official interface and learning material. They rejected B (the same generic learner dashboard for all products) because learners would not acquire navigation familiarity, and C (a full visual clone) because most controls would be irrelevant, difficult to maintain, and unnecessarily close to proprietary artwork. The landing page retains its single Start learning CTA and original artwork; a separate platform selection page presents the three available tracks.

| Product | Selected recognizable patterns | Practice |
| --- | --- | --- |
| SAP S/4HANA | Fiori-inspired spaces, tiles and linked list/object details; independent training visual language | Procurement, goods receipt, three-way invoice matching; small conditional ABAP exercises |
| Salesforce Sales Cloud (CRM) | Lightning-inspired object navigation, record detail and related records, opportunity stages | Lead qualification/conversion, opportunity management, bounded SOQL/Apex exercises |
| Odoo | Existing version-aware Odoo-style functional and coding workspaces | Existing lessons and progress unchanged |

Official references: [SAP Fiori Spaces and Pages](https://www.sap.com/design-system/fiori-design-web/v1-148/foundations/integration-and-services/sap-fiori-launchpad/sap-fiori-launchpad-spaces), [SAP Learning Fiori navigation](https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition/navigating-the-sap-fiori-launchpad_a3ea5351-a1d2-4c44-a5da-c5af15e2af77), [SAP invoice management](https://learning.sap.com/courses/sap-s-4hana-sourcing-procurement-innovations/working-with-invoice-management_b94460d9-dd35-48cc-9c58-8a13ca751cd4), [ABAP conditional logic](https://learning.sap.com/courses/learn-the-basics-of-abap-programming-on-sap-btp/implementing-conditional-logic_fbe05958-b3af-437a-9ce4-bc1197ffd035), [Salesforce Lightning Experience basics](https://trailhead.salesforce.com/content/learn/modules/lex_salesforce_basics/lex_salesforce_basics_getting_started), [Lead conversion](https://trailhead.salesforce.com/content/learn/modules/leads_opportunities_lightning_experience/create-and-convert-leads-lightning), [Opportunity Path and Kanban](https://trailhead.salesforce.com/content/learn/modules/leads_opportunities_lightning_experience/visualize-success-with-path-and-kanban), [SOQL](https://trailhead.salesforce.com/content/learn/modules/apex_database/apex_database_soql).

## Instructional rationale

- The coherence and signaling principles motivate removing unrelated controls and emphasizing the current task, not a claim that particular colors improve dopamine ([Mayer](https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning/F29A19FCD34C542806F736E0661C05F5)).
- Guided examples and then independent cases support learners, with the caveat that foundational worked example research is not an ERP-specific efficacy trial ([Sweller & Cooper, 1985](https://doi.org/10.1207/s1532690xci0201_3)).
- Feedback identifies expected and actual business outcomes and what to correct, rather than only saying right or wrong ([Hattie & Timperley, 2007](https://doi.org/10.3102/003465430298487)).
- Original diagrams and styles, no vendor logos, copyrighted screenshots, proprietary code or vendor APIs. Content explicitly labels simulation limits. Keyboard focus, text labels, light/dark and French/English are maintained.
- Progress is independent for each vendor and each functional/coding path. Existing Odoo backup format remains unchanged; supplemental vendor completion is local and separate, not silently included in an Odoo export.
