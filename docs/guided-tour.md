# In-place welcome tours

The illustrated 22-topic Guide is unchanged. The new welcome tour explains the actual active page one control at a time. Next, Back, Skip and Done are learner-driven; it does not navigate, click a business action, reveal a solution, change a role, save a record or award course completion.

## UX decision

Two independent research reviews both preferred short, contextual coachmarks (2–0) over a large upfront onboarding page or automatic demonstration. The pattern matches the user's request to stay in the current ERP workspace and wait for the learner's explicit click. The approach uses a modal spotlight and compact instruction, not a new dashboard, dependency, or second home CTA.

References: [Atlassian Spotlight](https://atlassian.design/patterns/spotlight), [Carbon onboarding](https://www.carbondesignsystem.com/building-experiences/onboard/articles/introduction-to-onboarding), [W3C modal dialog guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). The user remains in control, and onboarding does not claim to improve learning performance without evaluation.

## Areas

| Area ID | Steps | Live controls |
| --- | ---: | --- |
| home | 4 | Start learning, product cards, preferences, guide |
| odoo | 3 | Functional, Coding, recommended first path |
| catalog | 3 | Continue, filters, missions |
| functional | 5 | App launcher, role, record, Coach, check |
| production | 5 | Connected production apps, role, record, Coach, check |
| coding | 3 | Resume, ticket, browser simulation |
| coding-ticket | 5 | Stages, reproduce/reset/retest action, editor, tests/deploy, hint |
| progress | 3 | Functional completion, coding completion, functional backup |
| guide | 3 | Desktop topic navigation or mobile selector, illustrated topic, next |

The optional original Python preview is intentionally excluded: it is a legacy compatibility exercise, not the current coding workbench.

## Persistence and replay

For first-time visitors, each area has its own once-only welcome tour. A mission, ticket or module change within the same area does not create a new onboarding area. Existing v0.7 learners are not forced into tours if prior preferences or progress exist. The lightbulb control replays the current route independently of completion state; the guide also offers a replay button. The tour state is separate from functional IndexedDB, coding completion and appearance settings. No server or external service is needed.

The explanations are maintained in `src/content/tour-steps.ts`, with stable area and step IDs and ordered fallback selectors for responsive layout or changing business records. Add a new area's steps only when real UI controls exist, rather than inventing a disconnected mockup. On mobile, the current record may require scrolling; a spotlight should target an actual visible control.
