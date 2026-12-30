# Student experience redesign: research, vote and implementation choices

The brief is a minimal editorial home (user-provided dark blue/violet angled web-card reference, three ERP/CRM cards, one Start learning action) and short visual tutorials (user-provided W3Schools screenshot with cyan messages and highlighted controls). References are design inspiration: no external images, user screenshot copies, logos or advertising content are shipped. The platform still runs solely on GitHub Pages.

## Independent research vote, before coding

Three independent research passes examined learning psychology, current education interfaces, and novice Odoo programming. Each selected A. The vote is a design decision, not an experiment measuring learning outcomes.

| Candidate | Learning psychology reviewer | Reference/UI reviewer | Programming pedagogy reviewer | Votes |
|---|---|---|---|---:|
| A. Minimal editorial welcome, contextual cyan/ink tutorials, two large paths, authentic ERP inside practice | A | A | A | 3 |
| B. Dense gamified dashboard, badges and rewards on home | Rejected for this brief | Rejected | Rejected | 0 |
| C. Vendor-heavy workspace for the entire platform | Preserve only within practical record screens | Preserve only within practice | Preserve only within practice | 0 |

## Design-to-evidence traceability

| Decision | Justification and evidence | Verification or limitation |
|---|---|---|
| One hero, no repeated platform cards or explanatory sections after it; single Start learning CTA | Mayer's coherence principle: remove material extraneous to the task, reduce competing focal points. User explicitly requested no more homepage information. | Render 3 staggered platform cards; check there is only one primary action and no duplicate below-fold course library. Available vs planned remains explicit. |
| Indigo/navy editorial hero, cool cyan accents, high-contrast ink | Matches the user's visual reference. Elliot and Maier's review finds color can carry psychological meaning, but effects depend on task and context; this is a hierarchy/contrast choice, not a claim that cyan induces dopamine or enhances learning biologically. | Calculate selected contrast pairs under WCAG; actual color values in CSS. Strong bright cues used sparingly and never solely for outcome meaning. |
| Separate Functional and Coding cards, separate progress | Self-determination theory (Ryan & Deci): learner autonomy and competence are supported by meaningful choices and achievable paths. Microsoft Learn separates paths/modules/units. | Learner may enter either path, and no functional mission data changes when coding. Keep separate counts and clearly label any backup scope. |
| Visual annotated guide, one highlighted control plus one short cyan message at a time, topic picker and next/previous | Mayer's signaling, spatial contiguity and segmenting: direct attention to the essential control, place explanation near visual, learner-paced sections. The second user reference specifically annotates buttons. | Every guide topic is navigable and includes a highlight and adjacent instructional text, both languages. Adapt at phone widths instead of overlaying text on tiny images. Schematic is labeled, not fake interactive production software. |
| Clear bold task, concise steps; correct/incorrect feedback with labels | Hattie & Timperley: a feedback model identifies purpose, current performance, and next steps. A text/shape/icon accompanies color. | Accept success based on actual state/criteria, show expected vs actual, allow hints and retry without penalty. |
| Code workshops: Reproduce → Reset → Edit → Test → Deploy to simulation → Retest | Margulieux et al. found subgoal-labeled worked examples improved initial assessment performance and reduced failure/withdrawal in their intro programming course, but did not improve mean final exam scores. Leinonen et al.'s randomized study found seeing program output improved novices' learning gains compared to correctness-only feedback. | Make the learner execute actual restricted Python and see an isolated record outcome before/after. Test positive, blocked, boundary and syntax cases. No real ORM or production deployment. |
| Preserve Odoo navigation, form, status and record terminology inside practice instead of copying enterprise UI into the entire portal | Transfer of learned operational navigation is the explicit product goal. Authentic forms and purposeful reduction of unrelated controls balance fidelity and cognitive load. | The ten functional missions, canonical business rules, 21-criterion final assessment and local progress must remain working. |
| No leaderboard, artificial XP, regular streaks or compulsory rewards | Motivation research does not warrant manipulative reinforcement here. The brief asks for approachable study and competence, not an engagement metric. Sailer & Homner's meta-analysis finds heterogeneous effects of gamification; this is a deliberate scope choice, not a claim all gamification is bad. | Real completion count reflects tested outcomes; no personal competition or reward tracking. |

### Sources (primary research and official product documentation)

- Richard E. Mayer, [Principles for Reducing Extraneous Processing in Multimedia Learning](https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning/F29A19FCD34C542806F736E0661C05F5), Cambridge University Press (2021).
- Richard E. Mayer, [Principles for Managing Essential Processing in Multimedia Learning](https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-managing-essential-processing-in-multimedia-learning/A9E77D0172F905AC957689D1771E2888), Cambridge University Press (2021).
- Richard M. Ryan & Edward L. Deci, [Intrinsic and extrinsic motivation from a self-determination theory perspective](https://doi.org/10.1016/j.cedpsych.2020.101860), Contemporary Educational Psychology (2020).
- John Hattie & Helen Timperley, [The Power of Feedback](https://doi.org/10.3102/003465430298487), Review of Educational Research (2007).
- Andrew J. Elliot & Markus A. Maier, [Color Psychology: Effects of Perceiving Color on Psychological Functioning in Humans](https://doi.org/10.1146/annurev-psych-010213-115035), Annual Review of Psychology (2014).
- Lauren E. Margulieux et al., [Reducing withdrawal and failure rates in introductory programming with subgoal labeled worked examples](https://link.springer.com/article/10.1186/s40594-020-00222-7), International Journal of STEM Education (2020).
- Juho Leinonen et al., [Seeing Program Output Improves Novice Learning Gains](https://research.aalto.fi/en/publications/seeing-program-output-improves-novice-learning-gains/).
- Michael Sailer & Lisa Homner, [The Gamification of Learning: a Meta-analysis](https://doi.org/10.1007/s10648-019-09498-w), Educational Psychology Review (2020).
- [Microsoft Learn organization of paths, modules and units](https://learn.microsoft.com/en-ie/training/support/learn-content-types); [Trailhead contextual tips](https://trailhead.salesforce.com/content/learn/modules/user-training-and-motivation/add-learning-as-users-work); [MDN learning curriculum](https://developer.mozilla.org/en-US/docs/Learn_web_development).
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/), including 1.4.1 use of color and 1.4.3 minimum contrast; [W3C carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/).
- [Odoo 20 inheritance](https://www.odoo.com/documentation/20.0/developer/tutorials/getting_started/13_inheritance.html), [constraints](https://www.odoo.com/documentation/20.0/developer/tutorials/server_framework_101/10_constraints.html), [computed fields and onchange](https://www.odoo.com/documentation/20.0/developer/tutorials/server_framework_101/08_compute_onchange.html) and [business flow testing](https://www.odoo.com/documentation/20.0/developer/tutorials/unit_tests.html).

## Color and comprehension limits

Example sRGB contrast computations: #111827 on #67E8F9 = 12.24:1; #082F49 on #CFFAFE = 12.40:1; #111827 on #F7FAFC = 16.92:1; #E5E7EB on #111827 = 14.33:1; white on #0E7490 = 5.36:1. These are sample token pairs, not a blanket accessibility audit. Keyboard, mobile, dark/light and translation tests complement contrast checks. We have not measured dopamine, motivation, retention, or actual student learning in this product. A future learner study could compare task completion time, navigation errors and transfer on new tasks rather than clicks or time-on-site.

## v0.6 refinement: product context rather than generic cards

Redouane's feedback on v0.5 was that the Odoo card and guide still felt generic, and the coding area should resemble work inside an ERP. Two independent research reviews compared:

| Direction | Vote | Reason |
|---|---:|---|
| Product-led editorial landing with authentic miniature module artifacts and contextual guide | **2/2** | Preserves the requested quiet entry page; the student sees concrete work before choosing a path. |
| Odoo-style app dashboard across the entire learning portal | 0/2 | Blurs the boundary between course navigation and the simulated ERP. |
| More gradient illustration, badges or generic dashboard cards | 0/2 | Adds visual decoration without explaining an actual business task. |

The Odoo card now presents an illustrated product app launcher with an Odoo-inspired purple bar, recognizable semantic app icons and restrained warm-white treatment. The two paths give functional work and coding work equal priority and show a small quotation form or module file tree rather than oversized abstract icons. The guide retains one short cyan/ink cue and red outline per topic, but replaces generic browser chrome and repeated placeholder tables with scenario-specific Odoo-style controls, records, stages and forms. The grouped index remains keyboard accessible on desktop, with a native topic picker for narrow screens; both languages and both themes are preserved. The miniature views are explicitly inert and fictional, not screenshots from a real Odoo server. SAP and Salesforce remain unavailable and visually secondary.

The choices follow [Odoo's documented view and button patterns](https://www.odoo.com/documentation/19.0/applications/productivity/studio/views.html) (product familiarity), [Microsoft Learn's module/path hierarchy](https://learn.microsoft.com/en-us/training/support/learn-content-types) (separating course navigation from tasks) and [Mayer's coherence, signaling and spatial-contiguity principles](https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning/F29A19FCD34C542806F736E0661C05F5) (reduce distracting content; keep an explanation next to the control it describes). Purple denotes the Odoo-style action context, not a psychological effect. Cyan/ink callouts emphasize a learnable action and meet [WCAG contrast guidance](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum); there is no basis to claim that this palette increases dopamine. This is a source-informed design decision, not a measured learning-outcome study.

## Homepage material and editorial refinement (after v0.6)

The first-fold feedback was specific: a pale Odoo tile and washed-out SAP/Salesforce placeholders felt flat; visible ordinals and a text-like play/pause symbol made the carousel feel like an unfinished control. Three independent visual reviews compared current product landing pages, vendor visual examples, and carousel/navigation patterns before this pass. All selected the same direction; this is a design review, not a user-test or learning-outcomes study.

| Candidate | Product-card reviewer | Vendor/brand reviewer | Navigation reviewer | Votes |
|---|---|---|---|---:|
| Material-led editorial deck: asymmetric gradients, layered depth, distinct recognizable product cues | Selected | Selected | Selected | 3 |
| Mostly neutral/pastel cards with insets | Rejected: repeats flat appearance | Rejected: poor differentiation | Rejected: too little visual interest | 0 |
| Full neon/glass spectacle or generic flat panels | Rejected: competes with primary action | Rejected: loses product identity | Rejected: adds clutter | 0 |

Specific visual references examined (design principle only):

- [Wise card design](https://wise.design/foundations/cards) and [Mercury](https://mercury.com/) demonstrate tactile product surfaces, bold readable naming and overlapping depth; [Stripe](https://stripe.com/) shows local gradient lighting behind recognizable product elements.
- [Pitch Brand Studio](https://pitch.com/brand) and its [brand-evolution artwork](https://pitch.com/blog/pitch-brand-evolution) use directional light, translucent overlapping planes and motion as parts of a deliberate composition rather than random decoration.
- [Ramp's Vercel showcase](https://vercel.com/shipped/ramp) uses spatial lighting and tilted visual layers. [Salesforce Sales](https://www.salesforce.com/sales/) presents business-process artifacts over blue/teal palettes; [SAP Fiori design guidelines](https://experience.sap.com/fiori-design-web/) and [Odoo](https://www.odoo.com/) provide cues for KPI/module motifs. Product names identify curriculum platforms, but card artwork is original schematic SVG: not vendor screenshots, logos or endorsements.
- [Apple HIG page controls](https://developer.apple.com/design/human-interface-guidelines/page-controls) and the [WAI-ARIA carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) informed the unobtrusive visual current-page markers and labelled keyboard-operable controls.

Implementation: each card has a dark text zone and an asymmetrically lit material surface (berry/plum Odoo; cobalt/cyan SAP; teal/navy Salesforce). Directional rim light, separately styled schematic SVG illustrations, slightly tilted staggered positions and shadows give the cards depth. Salesforce's flowing contact-to-pipeline illustration differs from SAP's structured KPI surface and Odoo's module sheet. Status is written plainly, including “Coming soon” on both unavailable platforms; no fake interactions or new sections were added. The hero uses calmer navy lighting, a mostly ivory headline, and only one primary Start learning action. The carousel now moves only through explicit previous/next or selectable page indicators; there is no automatic progression, visible numeric index, or play/pause toggle. Each control has an accessible name and keyboard focus, and the transition is disabled for reduced-motion preference. The miniature guide is updated to the same card order/material cues. Both themes and languages remain available.

The richer card palette is a visual hierarchy decision, not evidence that color choices increase dopamine or learning. No external CSS, artwork or font is fetched at runtime.

## Internal learner-platform refinement (before production expansion)

Two independent visual reviews voted 2–0 for conservative cohesive improvement rather than a new dashboard or a full-vendor-skin redesign. The already-approved v0.6.1 homepage is unchanged. The learning shell and the simulation still do different jobs: navigate and explain the exercise, then practise actual business operations.

- [Microsoft Learn content types](https://learn.microsoft.com/en-us/training/support/learn-content-types) and its [module catalog](https://learn.microsoft.com/training/modules/) organize material by searchable paths, modules and estimated time. The functional page now uses one compact grouped task list, a real module filter, dynamic mission/module counts and a distinct continue action. The sidebar jumps directly to a module instead of repeating every mission title.
- [GOV.UK task list](https://design-system.service.gov.uk/components/task-list/) demonstrates explicit task statuses rather than relying on decorative ordinals. Keep status words and completion counts; show actual opened-mission history rather than presenting untouched records as activity. Functional-only backup remains clearly labelled near the top, before the long module breakdown. Coding completion remains separate and is not included in the functional backup.
- [IBM Carbon data table guidance](https://carbondesignsystem.com/components/data-table/usage/) informs a compact list and dedicated toolbar for finding or exporting information. No fabricated metrics, new workflow screens or hidden progress.
- [Odoo's documented views and actions](https://www.odoo.com/documentation/20.0/applications/studio/views.html), [Shop Floor](https://www.odoo.com/documentation/20.0/applications/inventory_and_mrp/manufacturing/shop_floor/shop_floor_overview.html) and the [NN/g visual hierarchy definition](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) support the distinction between operational controls and learning guidance. The coach retains bold business requests and numbered steps, but uses a calm pale-cyan background, a focused edge accent and compact spacing, as does the coding ticket instruction. The vendor record/controls are not recolored.
- The guide remains a labelled, inert reference with one contextual annotation per topic; the new production topics use actual simulation labels and are grouped in a scrollable index. A native mobile topic picker is retained.

The goal is less repeated reading and stronger local action hierarchy. It is not a claim about dopamine, retention or measured learner outcomes.
