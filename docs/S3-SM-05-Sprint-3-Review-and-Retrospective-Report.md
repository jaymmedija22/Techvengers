# HOPE ERP — Sprint 3 Review and Retrospective Report

**Task ID:** S3-SM-05
**Project:** HOPE ERP
**Team:** Techvengers
**Prepared by:** Jay M — Scrum Master
**Review snapshot:** December 2, 2026
**Status:** Review report prepared; live demonstration, stakeholder feedback, and retrospective discussion require team participation

---

## 1. Executive Summary

The Sprint 3 GitHub issue snapshot contains **30 planned issues: 27 closed and 3 open**. The closed work covers all Developer, Database Administrator, and UI/UX tasks, four of six Tester tasks, and four of five Scrum Master tasks. Remaining issues are regression testing (#170), bug reporting/fix verification (#171), and this Sprint 3 review/retrospective report (#165).

The Sprint 3 goal was to deliver the HOPE ERP HR foundation: Department, Job, and Employee management; job-history workflows and access control; and the database and design support needed for these features. The issue tracker indicates substantial delivery against that goal. However, issue closure alone does not demonstrate that a live product review occurred, that stakeholders accepted every deliverable, or that all work passed the team's Definition of Done.

The planning notes contain **113 proposed, unapproved points**. Applying those proposals to the current issue states gives **102/113 proposed points provisionally closed (90.3%)**. This is not actual story-point velocity. The Sprint 2 history has no comparable approved-point baseline. See [`S3-SM-04-Sprint-3-Velocity-and-Sprint-4-Risk-Register.md`](./S3-SM-04-Sprint-3-Velocity-and-Sprint-4-Risk-Register.md) for the calculation limits and Sprint 4 risks.

## 2. Sprint Goal and Objectives Review

Sprint 3's goal was to provide a coherent Human Resources foundation for managing departments, jobs, and employees; recording promotions/transfers; controlling job-history and salary visibility; and supporting these workflows with database integrity, design handoffs, and operational readiness.

| Objective | Assessment from issue records | Review outcome |
|---|---|---|
| Department, Job, and Employee management | Developer issues S3-DEV-01 through S3-DEV-05 (#128–132) are closed. | Reported complete in GitHub; demonstrate list, search/filter, create/edit, validation, permissions, and employee lifecycle behavior. |
| Job-history and employee profile workflows | S3-DEV-06 through S3-DEV-08 (#133–135) are closed. | Reported complete; demonstrate promotion/transfer history, employee timeline, and permission-restricted history/salary visibility. |
| HR database integrity and operations | S3-DBA-01 through S3-DBA-06 (#136–141) are closed. | Reported complete; show current-job/department query, effective-date validation, employee-user link, delete checks, demo data, and backup/restore evidence. |
| Design coverage and implementation handoff | S3-UIX-01 through S3-UIX-05 (#156–160) are closed. | Reported complete; show approved wireframes, mockups/handoff, and usability findings with their disposition. |
| Test coverage and defect closure | S3-TST-01 through S3-TST-04 (#166–169) are closed; S3-TST-05 and S3-TST-06 (#170–171) remain open. | Partially complete by issue state. Confirm completed test evidence and disposition of open regression/defect work before release acceptance. |
| Sprint coordination and outcomes | S3-SM-01 through S3-SM-04 (#161–164) are closed; S3-SM-05 (#165) is open at this snapshot. | Planning, carryover review, mid-sprint check, and velocity/risk report are recorded as closed. This review and team retrospective still need participation and acceptance. |

## 3. Task Status Register

Statuses below are the GitHub issue states observed on December 2, 2026. **Closed** means the issue tracker reports closed; it is not an independent audit of the implementation, demo, or acceptance evidence. The board itself could not be inspected with the current CLI credentials.

| Task / issue | Deliverable area | Owner / role | Tracker status |
|---|---|---|---|
| [S3-DEV-01 (#128)](https://github.com/jaymmedija22/Techvengers/issues/128) | Department list and CRUD | Sean — Developer | Closed |
| [S3-DEV-02 (#129)](https://github.com/jaymmedija22/Techvengers/issues/129) | Job list and CRUD | Sean — Developer | Closed |
| [S3-DEV-03 (#130)](https://github.com/jaymmedija22/Techvengers/issues/130) | Employee list with search/filter | Sean — Developer | Closed |
| [S3-DEV-04 (#131)](https://github.com/jaymmedija22/Techvengers/issues/131) | Employee create/edit form | Sean — Developer | Closed |
| [S3-DEV-05 (#132)](https://github.com/jaymmedija22/Techvengers/issues/132) | Employee soft delete/restore and separation date | Sean — Developer | Closed |
| [S3-DEV-06 (#133)](https://github.com/jaymmedija22/Techvengers/issues/133) | Job-history promotion/transfer add, edit, delete | Sean — Developer | Closed |
| [S3-DEV-07 (#134)](https://github.com/jaymmedija22/Techvengers/issues/134) | Employee profile and job timeline | Sean — Developer | Closed |
| [S3-DEV-08 (#135)](https://github.com/jaymmedija22/Techvengers/issues/135) | Job-history/salary View Job History permission | Sean — Developer | Closed |
| [S3-DBA-01 (#136)](https://github.com/jaymmedija22/Techvengers/issues/136) | Employee current job and department query/view | FrancisOlinares — DB Admin assignee | Closed |
| [S3-DBA-02 (#137)](https://github.com/jaymmedija22/Techvengers/issues/137) | Prevent duplicate job-history effective dates | FrancisOlinares — DB Admin assignee | Closed |
| [S3-DBA-03 (#138)](https://github.com/jaymmedija22/Techvengers/issues/138) | Link app user to employee | FrancisOlinares — DB Admin assignee | Closed |
| [S3-DBA-04 (#139)](https://github.com/jaymmedija22/Techvengers/issues/139) | Child-record delete checks | FrancisOlinares — DB Admin assignee | Closed |
| [S3-DBA-05 (#140)](https://github.com/jaymmedija22/Techvengers/issues/140) | HR demo data | FrancisOlinares — DB Admin assignee | Closed |
| [S3-DBA-06 (#141)](https://github.com/jaymmedija22/Techvengers/issues/141) | HR indexes and backup/restore script | FrancisOlinares — DB Admin assignee | Closed |
| [S3-UIX-01 (#156)](https://github.com/jaymmedija22/Techvengers/issues/156) | Department and Job wireframes | Ace — UI/UX Designer | Closed |
| [S3-UIX-02 (#157)](https://github.com/jaymmedija22/Techvengers/issues/157) | Employee and Profile wireframes | Ace — UI/UX Designer | Closed |
| [S3-UIX-03 (#158)](https://github.com/jaymmedija22/Techvengers/issues/158) | Job timeline component design | Ace — UI/UX Designer | Closed |
| [S3-UIX-04 (#159)](https://github.com/jaymmedija22/Techvengers/issues/159) | High-fidelity mockups and handoff notes | Ace — UI/UX Designer | Closed |
| [S3-UIX-05 (#160)](https://github.com/jaymmedija22/Techvengers/issues/160) | Usability review of built screens | Ace — UI/UX Designer | Closed |
| [S3-TST-01 (#166)](https://github.com/jaymmedija22/Techvengers/issues/166) | Department and Job test cases | Kenchie — Tester | Closed |
| [S3-TST-02 (#167)](https://github.com/jaymmedija22/Techvengers/issues/167) | Employee management test cases | Kenchie — Tester | Closed |
| [S3-TST-03 (#168)](https://github.com/jaymmedija22/Techvengers/issues/168) | Job-history/effective-date/salary tests | Kenchie — Tester | Closed |
| [S3-TST-04 (#169)](https://github.com/jaymmedija22/Techvengers/issues/169) | Salary visibility and HR permission tests | Kenchie — Tester | Closed |
| [S3-TST-05 (#170)](https://github.com/jaymmedija22/Techvengers/issues/170) | Sprint 1–2 regression tests | Kenchie — Tester | **Open** |
| [S3-TST-06 (#171)](https://github.com/jaymmedija22/Techvengers/issues/171) | Bug reports and fix verification | Kenchie — Tester | **Open** |
| [S3-SM-01 (#161)](https://github.com/jaymmedija22/Techvengers/issues/161) | Sprint 3 planning notes and task register | Jay M — Scrum Master | Closed |
| [S3-SM-02 (#162)](https://github.com/jaymmedija22/Techvengers/issues/162) | Sprint 2 carryover review | Jay M — Scrum Master | Closed |
| [S3-SM-03 (#163)](https://github.com/jaymmedija22/Techvengers/issues/163) | Mid-sprint check and impediment log | Jay M — Scrum Master | Closed |
| [S3-SM-04 (#164)](https://github.com/jaymmedija22/Techvengers/issues/164) | Sprint 3 velocity and Sprint 4 risk register | Jay M — Scrum Master | Closed |
| [S3-SM-05 (#165)](https://github.com/jaymmedija22/Techvengers/issues/165) | Sprint review and retrospective report | Jay M — Scrum Master | **Open** |

**Tracker summary:** 27 closed, 3 open. Remaining items are regression testing, defect reporting/fix verification, and the review/retrospective itself. Current issue assignments list `FrancisOlinares` for DB Admin tasks; the Sprint 3 planning notes use the team name Macline. Confirm the person's preferred team display name for the review.

## 4. Demonstration Plan

This agenda prepares the team to demonstrate completed deliverables. It is not evidence that a demonstration has already taken place.

| Order | Presenter | Demonstration | Evidence / acceptance focus |
|---|---|---|---|
| 1 | Sean — Developer | Department and Job list/create/edit flows; validation and permissions. | Show saved data, validation/error feedback, and restricted actions. |
| 2 | Sean — Developer | Employee search/filter, create/edit, soft delete/restore, and separation date. | Show employee lifecycle and persisted records. |
| 3 | Sean — Developer | Promotion/transfer history and Employee Profile timeline. | Show chronological entries and effective-date behavior. |
| 4 | Sean — Developer with Kenchie — Tester | View Job History permission, including history and salary visibility for allowed and disallowed users. | Demonstrate both authorization paths; link the relevant test result. |
| 5 | FrancisOlinares — DB Admin assignee | Current-job/department query, validation/delete checks, demo seed, and backup/restore workflow. | Show query/constraint evidence and a successful recovery procedure or recorded test evidence. |
| 6 | Ace — UI/UX Designer | Approved wireframes, high-fidelity handoff, timeline design, and usability review findings. | Identify findings accepted, deferred, or requiring follow-up. |
| 7 | Kenchie — Tester | Test execution summary, open regression scope, known defects, and retest results. | Clearly separate passed, failed, blocked, and not-yet-run cases; do not imply #170/#171 are complete while open. |

**Facilitation:** The Scrum Master should schedule the review with the team/stakeholders, confirm a working build and demo data, invite questions, record decisions, and link each demonstration to its issue/PR and test evidence. Dates and attendance are not present in the records reviewed.

## 5. Retrospective: Evidence and Discussion

No retrospective meeting notes, stakeholder feedback, or team responses were present in the reviewed Sprint 3 issue records as of this report. The following are **evidence-based prompts for discussion**, not statements of agreed team sentiment.

### What appears to have gone well (validate with the team)

- The issue tracker shows all Developer, DB Admin, and UI/UX deliverable issues closed.
- Department, Job, Employee, Job History, and permission work are represented by distinct implementation, database, design, and testing tasks, giving the team traceable areas to review.
- Four HR test issues (#166–169) were closed, providing a basis for a cross-role feature and permission demonstration.
- Sprint 2 carryover review identified no open Sprint 2 issue candidates, avoiding unverified work being silently added to Sprint 3.

### Challenges and improvement areas to discuss

- Regression tests #170 and bug/fix verification #171 remain open; the team needs a shared view of remaining test coverage and defects.
- Actual sprint dates, team capacity, and approved point estimates were not confirmed in the planning record, limiting forecast and velocity comparisons.
- The Project board could not be inspected or updated with the current CLI credentials; issue state and board state may differ.
- Current DB Admin issue assignment (`FrancisOlinares`) differs from the planning notes' display name (Macline); confirm identity/display-name consistency and future capacity.
- No current owner progress updates or recorded stakeholder feedback were available in the reviewed issues, so reasons for delayed work and satisfaction cannot be attributed.

### Feedback to collect during the session

Ask each team member and stakeholder:

1. Which Sprint 3 outcome delivered the most value, and what evidence supports that?
2. Which acceptance criterion, test, or handoff was unclear or took longer than expected?
3. Were any blockers or dependencies raised too late? What would have helped?
4. What feedback do users/stakeholders have on the HR flows and permission behavior?
5. Which one process change should the team try in Sprint 4, and how will the team measure whether it helped?

Record responses with the contributor's agreement, distinguish facts from opinions, and update this report after the retrospective. Do not treat the prompts or proposed actions below as team-approved feedback.

## 6. Proposed Sprint 4 Improvement Actions

These are recommended candidate actions derived from the tracker evidence. They are **proposed, not yet agreed or assigned by the team**; confirm owners, due points, and acceptance in the retrospective before marking them as commitments.

| Candidate action | Suggested accountable owner | Measure of completion | Timing / dependency |
|---|---|---|---|
| Complete or explicitly rescope S3-TST-05 regression coverage and S3-TST-06 defect verification; record passed/failed/blocked cases and fix links. | Kenchie (`1stNPC`); Sean (`tito-mo-sean`) owns developer fixes | Test evidence and defect disposition linked to issues; no unresolved release-critical regression without an explicit decision. | Before Sprint 3 close/release decision; review open issues #170–171 first. |
| Establish sprint dates, per-role availability, and team-approved estimates before selecting the Sprint 4 commitment. | Jay M (`jaymmedija22`) with all task owners | Planning record includes dates, capacity, estimate baseline, and accepted Sprint Goal. | Sprint 4 planning. |
| Reconcile GitHub issue states with the Project board at planning and each progress check. | Jay M with an authorized Project maintainer | Every committed issue has matching sprint, owner, status, priority, and agreed estimate. | Requires Project read/write access. |
| Confirm DB Admin account/display name and availability; update team directory/planning records consistently. | Jay M and the DB Admin task owner (`FrancisOlinares` on current issues) | Team confirms one preferred name/account and ownership/capacity is accurate in planning/board. | Before assigning Sprint 4 DB-dependent work. |
| Triage UI/UX usability findings and create issues for accepted follow-ups, with a reason for deferred/rejected findings. | Ace (`aldtaf`) with Sean (`tito-mo-sean`) | Each finding has a recorded disposition and accepted work has an owner and acceptance criteria. | Sprint 4 backlog refinement. |
| Capture demo and review decisions in the issue tracker, with links to build, test evidence, and stakeholder feedback. | Jay M; presenters supply links | Review notes include attendees, demonstrated flows, feedback, decisions, and action owners. | Sprint 3 review session. |

## 7. Team Communication and Completion Status

This report is prepared for team review and will be linked in the S3-SM-05 issue. The issue tracker and repository provide written distribution, but they do not substitute for a live review, demonstration, stakeholder feedback, or a facilitated retrospective. Team members should respond on the tracking issue or in the agreed team channel with:

- Availability for the review/retrospective and preferred demonstration order.
- Demo links/build requirements and evidence for each completed deliverable.
- Current status and remaining effort for #170 and #171.
- Feedback and whether each proposed Sprint 4 action is accepted, revised, or declined.

The GitHub Project board could not be inspected because the current CLI credentials lack `read:project`; board status synchronization remains pending an authorized maintainer. Sprint dates are also unconfirmed. Update this report after the session with actual attendance, demo results, feedback, final decisions, and accepted owners.

---

**Report outcome:** Issue-based Sprint 3 review prepared; 27/30 issues are closed and 3 remain open.
**Retrospective outcome:** Discussion prompts and proposed actions prepared; team feedback and approval pending.
**Acceptance status:** Not yet team-reviewed or accepted; live review and retrospective facilitation remain to be completed with team participation.
