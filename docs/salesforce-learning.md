# Sales Cloud familiarization

An independent, local, educational CRM workspace with original styling, no copied vendor logos, screenshots or branded asset packages. The model resembles the useful Lightning patterns: Sales app object navigation, Recently Viewed list, record highlights, opportunity Path, Details / Activity / Related record tabs. This is not an org, certification, or full Salesforce implementation.

## Reference basis

- [Lightning Experience basics](https://trailhead.salesforce.com/content/learn/modules/lex_salesforce_basics/lex_salesforce_basics_getting_started): app navigation, opportunity details, Path and activity timeline.
- [Create and convert leads](https://trailhead.salesforce.com/content/learn/modules/leads_opportunities_lightning_experience/create-and-convert-leads-lightning): a qualified lead conversion creates or links Account and Contact records and optionally Opportunity. The local story chooses all three.
- [Work your opportunities](https://trailhead.salesforce.com/content/learn/modules/leads_opportunities_lightning_experience/work-your-opportunities): opportunity stages, products, contact roles and sales activities.
- [SOQL queries in Apex](https://trailhead.salesforce.com/content/learn/modules/apex_database/apex_database_soql): SELECT explicit API field names, FROM object and WHERE conditions.
- [Apex basics](https://trailhead.salesforce.com/content/learn/modules/apex_basics_dotnet): Apex method signature, typed arguments and Boolean expression.

The learner sees a recognizable object-centric workflow, but only elements required for one exercise. Original blue/neutral palette, visible stage text rather than color alone, labeled controls, separate functional and coding paths, bilingual FR/EN and responsive dark/light themes.

## Functional stories

Three guided snapshots plus one integrated assessment of a single fictional customer journey allow practice in any order, with local progress tracked separately. All prices, identities and training policy guards are invented; real orgs can customize statuses, paths, workflows and conversion behavior. The lab requires discovery before qualification and sequential stage marking for the scenario; this is **not** a claim that Salesforce enforces those guards by default.

1. Qualify and convert: log discovery, qualify, convert with an opportunity name, see linked Account/Contact/Opportunity.
2. Proposal: add twelve chairs at EUR250 from a fixed price book, advance from Qualification through Needs Analysis to Proposal/Price Quote, inspect EUR3,000 amount.
3. Close: prepared proposal, assign Decision Maker contact role, log acceptance, advance to Negotiation/Review and close. Closure requires the case evidence and prevents further editing. Changing product quantity invalidates prior customer acceptance, so the final proposal must be accepted again. Reset restores the snapshot.

4. Integrated assessment: begin with a clean lead, convert and manage the same connected records through a won sale; verify six criteria together. Independent from guided snapshot attempts.

## Coding exercises

SOQL parser recognizes only SELECT Name/Amount/StageName from Opportunity, optional WHERE StageName = literal. It evaluates fixture rows and marks correct only if both required columns and precise filter are present; unsupported forms fail. Apex parser recognizes the exact bounded Boolean method signature with a numeric comparison, evaluates six fixture discounts, and requires strict >15 threshold. No real compiler, DML, networking, arbitrary JS evaluation, anonymous execution, triggers, database or actual deployment. The Apex results also show the manager-review outcome on a small fictional opportunity card. Both coding tickets present results with failed boundary cases rather than promising real-org installation. Explicit local fixture data is synthetic.
