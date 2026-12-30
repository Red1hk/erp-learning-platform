# Contacts and Project (functional practice)

The original ten missions and the five-module order-to-cash capstone remain unchanged in business rules, revision IDs and seed records. Contacts and Project have separate curriculum rubriques. Their record and assessment state are isolated in a fictional training scenario, stored through the existing browser-local functional backup.

| Mission | Odoo interaction | Validated business outcome |
|---|---|---|
| Contacts | Company record → Contacts tab → Add related person → save and inspect | Lina Torres is correctly associated with Mosaic Offices as a regular contact, with the specified position and email. The original company and draft quotation remain unchanged. |
| Project | Projects → task Kanban → New task → assign and set Blocked by → mark predecessor Done → advance and complete successor | The installation task is assigned to Omar Idrissi and linked to the completed site survey; its Review stage and Done status are both recorded. Moving the waiting successor beforehand is rejected. |

## Workflow evidence and limits

- [Odoo 20 Contacts](https://www.odoo.com/documentation/20.0/applications/essentials/contacts.html): related contacts on the company form, and separate ordinary, invoice and delivery address purposes. The training form supplies one parent and one editable related contact slot; job position and valid email are required by this exercise, not by every real Odoo configuration.
- [Odoo 20 Task creation](https://www.odoo.com/documentation/20.0/applications/services/project/tasks/email_alias.html): manually creating a task in a project Kanban, with an assignee. The lab has one fixed project, one predecessor, two fictional assignees.
- [Odoo 20 Task dependencies](https://www.odoo.com/documentation/20.0/applications/services/project/tasks/task_dependencies.html): a Blocked by relationship can set a task to Waiting until a predecessor is approved, cancelled, or done. This reduced exercise models only Done as the release condition.
- [Odoo 20 Task stages and statuses](https://www.odoo.com/documentation/20.0/applications/services/project/tasks/task_stages_statuses.html): stages are configurable per project, while status reflects work state. Atlas Seating configures To Do → In Progress → Review and requires Review before completion. Those gates are training policies, not universal Odoo behavior.

These are documentation-checked, browser-based business simulations, not executed on a real Odoo server. They do not send emails, create real contacts, track real staff, manage project billing or alter a different mission's records. All example data is fictional; example.org is a reserved documentation domain.

## Interaction decisions

Reuse the ERP workspace chrome and record structure, not the marketing portal, so the practical exercise remains recognizable. Company and related contact are distinct selectable records; the card presents only the business attributes that matter. A Project board shows the dependency and status on actual records, with stage buttons offering a keyboard-accessible alternative to drag-and-drop. Forms show immediate, specific validation feedback and retain the learner's typed values on failed validation. On phones the same stage columns stack vertically so empty columns cannot hide the learner's finished record. The adjacent existing mission coach remains independently collapsible.

Testing covers the complete reference paths, invalid contact data, wrong role, wrong contact type, premature dependent-task movement, stage vs status, incomplete or forged optional module bundles, legacy backup compatibility, and browser completion/reload. French translates presentation and history; canonical record names and persisted IDs remain stable.
