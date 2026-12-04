# HOPE ERP — Sprint 4 Planning Notes

**Task ID:** S4-SM-01 (#210)
**Project:** HOPE ERP
**Team:** Techvengers
**Scrum Master:** Jay M (`jaymmedija22`)
**Planning snapshot:** December 5, 2026
**Sprint dates:** December 5–8, 2026 (team-confirmed)
**Status:** Planning document prepared; board synchronization and team acceptance pending

---

## 1. Sprint Goal

Deliver an integrated HOPE ERP sales and reporting release: complete the sale
header and line-item workflows, record payments and show accurate balances,
provide reports and the Superadmin audit viewer, and verify database integrity,
permissions, usability, and end-to-end behavior before the final demonstration.

## 2. Sprint Objectives

- Complete sales transaction detail entry and payment recording.
- Show accurate transaction and customer balances, reports, and audit activity.
- Preserve sales and child-record integrity through soft delete and restore.
- Complete consistent, implementation-ready designs for sales, payment,
  balance, reports, and audit screens.
- Test feature behavior, permissions, integrated workflows, and regressions.
- Rebuild and verify database migrations, backup/restore, and operational
  documentation.
- Prepare the release checklist, demonstration, peer evaluations, and final
  review within the short December 5–8 sprint window.

## 3. Team and Responsibilities

| Team member | GitHub login | Role | Sprint 4 responsibilities |
|---|---|---|---|
| Jay M | `jaymmedija22` | Scrum Master | Coordinate sprint and owner updates; track impediments; prepare release/demo materials, peer evaluations, and final retrospective/report. |
| Sean | `tito-mo-sean` | Developer | Implement sale details, payments, reports, balances, and sales soft-delete/restore workflows. |
| Francis Macline Olinares | `FrancisOlinares` | Database Administrator | Maintain sales/report/payment/audit queries and integrity rules; complete the database rebuild, backup/restore, and documentation review. |
| Ace Tafalla | `aldtaf` | UI/UX Designer | Design sales, payment, balance, reporting, and audit screens; provide mockups, handoff, and final usability review. |
| Kenchie Cordero Cabug-os | `1stNPC` | Tester | Prepare and execute sales, payment, reports, end-to-end, and regression tests; report defects and provide final sign-off. |

Assignments below reflect the current GitHub issue assignees. Priorities and
target dates are **proposed planning values**, not existing issue labels or
owner-approved commitments. No Sprint 4 story-point estimates or Project-board
fields were available in the issue tracker snapshot.

## 4. Sprint 4 Task Register

### Developer — Sean (`tito-mo-sean`)

| Issue | Status | Priority | Proposed target | Deliverable |
|---|---|---:|---|---|
| [S4-DEV-01 (#186)](https://github.com/jaymmedija22/Techvengers/issues/186) — Sales List and New Sale Header | Closed | P1 | Complete | Searchable sales list and authorized new-sale header with generated transaction number. |
| [S4-DEV-02 (#221)](https://github.com/jaymmedija22/Techvengers/issues/221) — Sale Details Management | Open | P1 | Dec 6 | Add, edit, and delete sale line items with validation and correct totals. |
| [S4-DEV-03 (#222)](https://github.com/jaymmedija22/Techvengers/issues/222) — Record Payment | Open | P1 | Dec 6 | Authorized payment entry with validated amount/date and persisted payment. |
| [S4-DEV-04 (#223)](https://github.com/jaymmedija22/Techvengers/issues/223) — Reports Module Part 1 | Open | P1 | Dec 7 | Product master list, active/all employees, and employee job-history reports. |
| [S4-DEV-05 (#224)](https://github.com/jaymmedija22/Techvengers/issues/224) — Reports Module Part 2 | Open | P1 | Dec 7 | Top customers, top products, and top sales reports with required filters. |
| [S4-DEV-06 (#225)](https://github.com/jaymmedija22/Techvengers/issues/225) — Transaction and Customer Balances | Open | P1 | Dec 7 | Balance views showing sales, payments, and outstanding amounts per transaction/customer. |
| [S4-DEV-07 (#226)](https://github.com/jaymmedija22/Techvengers/issues/226) — Sales Soft Delete and Restore | Open | P1 | Dec 7 | Access-controlled soft delete/restore that preserves transaction relationships. |

### Database Administrator — Francis Macline Olinares (`FrancisOlinares`)

| Issue | Status | Priority | Proposed target | Deliverable |
|---|---|---:|---|---|
| [S4-DBA-01 (#188)](https://github.com/jaymmedija22/Techvengers/issues/188) — Sales Totals and Line Amounts | Closed | P1 | Complete | Verified line-amount and transaction-total queries. |
| [S4-DBA-02 (#190)](https://github.com/jaymmedija22/Techvengers/issues/190) — Payment Balance View | Closed | P1 | Complete | Transaction/customer balance view, including multiple and missing payments. |
| [S4-DBA-03 (#192)](https://github.com/jaymmedija22/Techvengers/issues/192) — Report Queries | Closed | P1 | Complete | Queries for seven reports, ranking, and applicable date filters. |
| [S4-DBA-04 (#200)](https://github.com/jaymmedija22/Techvengers/issues/200) — Audit Log Query | Closed | P1 | Complete | Read-only audit retrieval with user, action, module, date, and sort filters. |
| [S4-DBA-05 (#201)](https://github.com/jaymmedija22/Techvengers/issues/201) — Sales Delete Rules | Closed | P1 | Complete | Referential delete protection and soft-delete/restore verification. |
| [S4-DBA-06 (#202)](https://github.com/jaymmedija22/Techvengers/issues/202) — Final Database Review | Open | P1 | Dec 8 | Rebuild from migrations; verify schema, backup/restore, seed data, and maintenance documentation. |

### UI/UX Designer — Ace (`aldtaf`)

| Issue | Status | Priority | Proposed target | Deliverable |
|---|---|---:|---|---|
| [S4-UIX-01 (#203)](https://github.com/jaymmedija22/Techvengers/issues/203) — Sales and Line-Item Wireframes | Open | P1 | Dec 5 | Sales list/new-sale/line-item wireframes with validation and feedback states. |
| [S4-UIX-02 (#205)](https://github.com/jaymmedija22/Techvengers/issues/205) — Payment and Balance Wireframes | Open | P1 | Dec 5 | Payment entry and transaction/customer balance wireframes. |
| [S4-UIX-03 (#206)](https://github.com/jaymmedija22/Techvengers/issues/206) — Reports and Audit Wireframes | Open | P1 | Dec 5 | Seven report screens and audit viewer with filters and states. |
| [S4-UIX-04 (#208)](https://github.com/jaymmedija22/Techvengers/issues/208) — High-Fidelity Mockups and Handoff | Open | P1 | Dec 6 | Polished mockups, interaction states, visual specs, and developer handoff notes. |
| [S4-UIX-05 (#209)](https://github.com/jaymmedija22/Techvengers/issues/209) — Final Consistency and Usability Pass | Open | P2 | Dec 8 | Usability/responsive review, tracked findings, and final approved designs. |

### Tester — Kenchie (`1stNPC`)

| Issue | Status | Priority | Proposed target | Deliverable |
|---|---|---:|---|---|
| [S4-TST-01 (#215)](https://github.com/jaymmedija22/Techvengers/issues/215) — Sales and Price-as-of-Date Tests | Open | P1 | Dec 7 | Test cases and execution results for sales header, details, and effective pricing. |
| [S4-TST-02 (#216)](https://github.com/jaymmedija22/Techvengers/issues/216) — Payment and Balance Tests | Open | P1 | Dec 7 | Payment validation, balance accuracy, and permission test results. |
| [S4-TST-03 (#217)](https://github.com/jaymmedija22/Techvengers/issues/217) — Seven Report Tests | Open | P1 | Dec 7 | Report data, date-range, ranking, access, and export test results. |
| [S4-TST-04 (#218)](https://github.com/jaymmedija22/Techvengers/issues/218) — End-to-End Workflow Test | Open | P1 | Dec 8 | End-to-end results for sale through payment, reports, audit, and restore workflows. |
| [S4-TST-05 (#219)](https://github.com/jaymmedija22/Techvengers/issues/219) — Full Regression | Open | P1 | Dec 8 | Regression results across Sprint 1–4 modules, with linked defects and retests. |
| [S4-TST-06 (#220)](https://github.com/jaymmedija22/Techvengers/issues/220) — Final Test Sign-Off | Open | P1 | Dec 8 | Test summary, unresolved risks/defects, and explicit release recommendation. |

### Scrum Master — Jay M (`jaymmedija22`)

| Issue | Status | Priority | Proposed target | Deliverable |
|---|---|---:|---|---|
| [S4-SM-01 (#210)](https://github.com/jaymmedija22/Techvengers/issues/210) — Planning Notes and Board | Open | P1 | Dec 5 | Sprint goal, dated task register, dependencies, and board-sync follow-up. |
| [S4-SM-02 (#211)](https://github.com/jaymmedija22/Techvengers/issues/211) — Mid-Sprint Check | Open | P1 | Dec 6 | Owner-confirmed progress and impediment log with actions and owners. |
| [S4-SM-03 (#212)](https://github.com/jaymmedija22/Techvengers/issues/212) — Release Checklist and Demo Script | Open | P1 | Dec 7 | Release readiness checklist and runnable final demonstration outline. |
| [S4-SM-04 (#213)](https://github.com/jaymmedija22/Techvengers/issues/213) — Peer Evaluations | Open | P2 | Dec 8 | Completed evaluations using team-agreed criteria and access-controlled handling. |
| [S4-SM-05 (#214)](https://github.com/jaymmedija22/Techvengers/issues/214) — Final Review and Project Report | Open | P1 | Dec 8 | Review/retrospective findings, accepted outcomes, and owned follow-up actions. |

## 5. Dependencies and Delivery Sequence

Dependencies below are derived from issue descriptions and arranged to make
the delivery order actionable. They do not imply that dependent work can only
start after every prerequisite is fully complete; agree on incremental
handoffs with owners.

1. **Sales foundation:** #186 is closed. Sean delivers #221 sale details;
   Francis's #188 totals query is already closed and supports line totals.
   Ace's #203 sales wireframes should be handed off as early as possible.
2. **Payments and balances:** #222 depends on sales header #186 and payment
   rules. #225 depends on #186 and #222; the completed #190 balance view
   supports it. Ace's #205 depends on the payment/balance workflows and #190.
   Kenchie's #216 validates #222 and #225.
3. **Reports:** Sean's #223 and #224 depend on database report sources; #224
   also depends on #186 and #221. Francis's #192 is complete. Ace's #206
   depends on report implementations, #192, and the audit query #200.
   Kenchie's #217 depends on report implementations, #192, and #206.
4. **Sales integrity:** Sean's #226 depends on #186, #221, and access rules.
   Completed #201 documents database protection. Include delete/restore and
   child-record checks in #218 and #219.
5. **Design and release:** #208 follows wireframes #203/#205/#206.
   #209 reviews the final designs and built screens. #218/#219 follow
   integrated feature handoffs; #220 follows all test suites and #212.
   #202 final database review depends on completed database deliverables.
6. **Sprint coordination:** #211 follows #210 and owner progress updates.
   #212 follows #211 plus implementation, database, and test evidence.
   #213 requires team participation. #214 follows #211–#213 and final
   deliverables.

### Dependency reference gap

Several issue descriptions reference **S4-DEV-08: Audit Log Viewer for
Superadmin** (#200, #206, and #218), but no S4-DEV-08 issue is present in the
29-issue Sprint 4 tracker snapshot. The audit query (#200) is complete; the
audit viewer implementation owner and issue are not represented in the current
list. The Scrum Master should confirm with the team whether this is out of
scope, covered by another issue, or needs a separately assigned issue before
sign-off. No untracked owner or deliverable is assumed here.

## 6. Milestones and Proposed Deadlines

Sprint window: **December 5–8, 2026**. The team confirmed these dates. The
day-by-day issue targets in the register are proposed checkpoints, not GitHub
issue due dates. No repository milestone was found in the issue snapshot.

| Date | Milestone | Exit evidence |
|---|---|---|
| Dec 5 | Planning and design baseline | Task owners/priorities reviewed; wireframe drafts and issue dependencies available; audit viewer issue gap raised. |
| Dec 6 | Sales/payment/design handoff | Sale detail and payment paths ready for integration; wireframes and initial high-fidelity handoff shared. |
| Dec 7 | Feature and data readiness | Reports/balances/soft-delete integrated; database review underway; core test suites executed; release checklist prepared. |
| Dec 8 | Verification and release decision | End-to-end and regression tests; database/restore evidence; UI pass; final sign-off, demo, peer evaluations, review, and retrospective. |

The schedule is exceptionally compressed. The Scrum Master should confirm each
owner can meet these targets at the December 5 kickoff and record any
re-prioritization, scope cut, or date change in GitHub before treating the plan
as a commitment.

## 7. Project Board and Tracker Snapshot

At planning time, GitHub shows **29 Sprint 4 issues: 6 closed and 23 open**.
The six closed items are #186, #188, #190, #192, #200, and #201. The other
23 issues are open. This describes issue state only and does not infer a
Project-board column.

Recommended workflow columns:

- **Backlog / To do:** accepted work not yet started.
- **In progress:** actively being worked by its owner.
- **In review:** implementation/design awaiting review or acceptance.
- **Blocked:** a confirmed blocker, with an owner and next action recorded.
- **Done:** accepted work whose GitHub issue is closed.

Move an issue between workflow columns only after its owner updates its state;
do not treat all open issues as actively in progress. Keep issue state,
assignee, priority, target date, and board status aligned.

**Board synchronization was not performed.** The current GitHub CLI token lacks
the `read:project`/`project` scopes, and the user requested planning-document
preparation only rather than a Project-access refresh. Add the 29 issue cards
and apply the workflow columns when an authorized Project maintainer completes
board access and synchronization. This document does not claim that issues
were added to a Project.

## 8. Priority, Capacity, and Risks

Priorities in the task tables are proposed: **P1** means required for a
coherent and verifiable release; **P2** means important but can be
re-prioritized if release-critical work is at risk. There are no approved
story points or capacity figures in the available sprint records. Do not
calculate a point commitment or velocity from these proposed priorities.

| Risk | Impact | Owner / response |
|---|---|---|
| Four-day sprint window may not provide enough time for implementation, design, integration, and full regression. | High | Jay M: confirm owner capacity at kickoff, inspect progress daily, and agree explicit scope cuts early. |
| Sprint 4 issue descriptions refer to a missing S4-DEV-08 viewer implementation issue. | High | Jay M and Sean: confirm scope/owner and link the existing implementation or create/assign work if required. |
| UI/UX wireframes and high-fidelity handoffs are prerequisites to implementation review but are all open at sprint start. | High | Ace and Sean: use same-day handoffs for critical screens; record accepted interim designs. |
| Report, balance, and audit testing depends on integrated screens and query behavior. | High | Sean, Francis, and Kenchie: share testable increments and data fixtures as soon as available. |
| Final database rebuild/restore and complete regression are late-sprint gates. | High | Francis and Kenchie: start verification before the final day; escalate failures immediately. |
| GitHub Project board cannot be viewed or updated with current credentials. | Medium | Jay M / authorized Project maintainer: synchronize the board after Project scope is granted; keep this planning register as the interim source. |

## 9. Team Expectations and Communication

- At kickoff, each owner confirms assignment, proposed target, availability,
  dependencies, and any needed scope changes.
- Owners update their issue with progress, blocker, next action, and evidence;
  the Scrum Master records only owner-confirmed blockers.
- Share design and technical handoffs in the linked issues or the team-approved
  project location; do not rely on private chat as the only record.
- Developers and the DB Admin provide testable increments as they become
  available. The Tester reports defects with reproduction steps and verifies
  fixes before sign-off.
- The Scrum Master escalates cross-role blockers promptly and keeps issue
  state, release risk, and agreed dates current.
- Do not mark work Done until its acceptance criteria, required review/tests,
  documentation, and team Definition of Done are satisfied.

## 10. Definition of Done

Sprint 4 is ready for team acceptance when the agreed release scope is
implemented and integrated; applicable database integrity and backup/restore
checks have evidence; UI handoff/usability findings are reviewed; required
feature, end-to-end, and regression tests have recorded results; unresolved
defects and risks are disclosed; release/demo materials are ready; and issues
and Project status reflect the team's acceptance. A GitHub issue being closed
is a tracker signal, not by itself proof of all these checks.

---

**Document status:** Draft for team review. Proposed priorities, per-issue
targets, workflow mapping, and acceptance of the short sprint schedule require
owner confirmation. Project board synchronization remains outstanding.
