# Youth Leadership of the Centre

## System Integration Plan

**Document version:** 1.0\
**Status:** Proposed implementation blueprint\
**Related document:** Product Requirements Document (PRD) and MCP
Connection & Integration Blueprint

------------------------------------------------------------------------

## 1. Purpose

This document describes how the Youth Leadership of the Centre
platform's user interface, application services, database,
authentication, QR-code entry, moderation, voting, noticeboard,
reporting and optional MCP integration fit together.

It is an implementation blueprint. It does not represent a deployed
system, live API, configured database or active integration. Actual
technology choices, credentials, hosting and deployment environments
must be confirmed by the implementation team.

## 2. Integration principles

1.  **One authoritative backend:** all modules use the same application
    backend and centre-scoped data model.
2.  **Database persistence:** production records are stored in a managed
    database; browser state is not the source of truth.
3.  **Role-based access:** permissions are enforced by the backend for
    every protected operation.
4.  **Privacy by design:** public contributors do not need accounts;
    anonymous submissions do not request direct identifiers.
5.  **Moderation before publication:** public-facing content is visible
    only after authorised staff approval.
6.  **Centre-level isolation:** users and records are scoped to the
    correct centre.
7.  **MCP is optional:** MCP may expose approved workflows to authorised
    AI clients, but it does not replace the application API, database or
    permission checks.
8.  **Low-bandwidth support:** pages should be mobile-first, lightweight
    and resilient to intermittent connectivity.

## 3. High-level architecture

``` text
Public QR / Centre Noticeboard / Staff Portal / Youth Leader Portal
                              |
                         Web Frontend
                              |
                    Application Backend API
                              |
       +----------------------+----------------------+
       |                      |                      |
  Authentication         Business Services       File Storage
  & Role Access          and Validation          (optional media)
       |                      |
       +----------------------+
                              |
                         Main Database
                              |
             +----------------+----------------+
             |                |                |
        Reporting         Live Updates     Audit Events
             |
       Monthly Reports

Optional:
Authorised MCP Client -> MCP Server -> Application Backend API
```

The frontend must never connect directly to the production database. All
reads and writes pass through backend services that validate identity,
centre scope, permissions, input and workflow rules.

## 4. Application surfaces and access

  -----------------------------------------------------------------------
  Surface           Intended users    Access approach   Main functions
  ----------------- ----------------- ----------------- -----------------
  Public QR entry   Students and      Public, no        Submit ideas,
                    local community   account           feedback and
                    members                             suggestions;
                                                        participate in
                                                        approved
                                                        polls/votes where
                                                        enabled

  Public            Centre visitors   Public read-only  View approved
  noticeboard                                           announcements,
                                                        activities,
                                                        approved ideas
                                                        and progress

  Staff portal      Authorised centre Secure sign-in    Moderate content,
                    staff                               manage centre
                                                        operations,
                                                        administer users
                                                        and reports

  Youth leader      Approved youth    Secure sign-in    View permitted
  portal            leaders           with limited role governance
                                                        information and
                                                        support assigned
                                                        actions

  MCP client        Explicitly        Authenticated MCP Access only the
                    authorised staff  connection        tools and
                    or approved                         resources
                    integrations                        permitted to the
                                                        connected role
  -----------------------------------------------------------------------

The Student / Local Community Member category is self-selected by the
contributor. It is not identity verification.

## 5. Core integration flows

### 5.1 Public idea submission

1.  A visitor scans the centre QR code.
2.  The QR code opens the centre-specific public submission page.
3.  The visitor chooses Student or Local Community Member.
4.  The visitor selects a submission type: idea/suggestion, activity
    suggestion, feedback or proposed space change.
5.  The visitor enters the contribution and chooses whether to submit
    anonymously.
6.  The frontend sends the submission to the backend over HTTPS.
7.  The backend validates the centre, category, content limits and
    submission type.
8.  The backend stores the item with status `Pending moderation`.
9.  The item appears in the authorised staff moderation queue, not on
    the public noticeboard.
10. Staff approve, reject or request changes where a safe follow-up
    route exists.
11. Only approved content is eligible for public display or voting.

Anonymous submissions must not require a name, phone number, email
address, student ID or other direct identifier. Do not use covert device
or browser fingerprinting to infer identity.

### 5.2 Moderation and publication

1.  Staff sign in.
2.  Backend verifies the staff account, role and centre assignment.
3.  Staff open the moderation queue.
4.  Staff review the contribution under centre safeguarding and content
    rules.
5.  Staff approve or reject it and record an appropriate moderation
    reason.
6.  On approval, backend changes the publication eligibility and creates
    an audit event.
7.  Public-facing views retrieve only approved and publishable records.
8.  If content is later hidden or withdrawn, backend removes it from
    public views while retaining only records required by the approved
    retention policy.

Private moderation notes must never appear in public APIs, public pages
or MCP resources available to youth leaders.

### 5.3 Voting and community polls

1.  A visitor opens an approved idea or active poll.
2.  The interface explains the voting rules and whether voting is
    limited.
3.  The backend checks poll status, centre scope, eligibility and the
    configured duplicate-vote control.
4.  The backend records the vote without collecting unnecessary personal
    information.
5.  Results are aggregated and displayed according to publication rules.

**Important limitation:** if voting is fully anonymous and does not
require an account or verified token, the platform cannot guarantee one
vote per real person. Use a transparent, privacy-conscious control such
as a short-lived, centre-scoped voting token or another reviewed
mechanism. Do not claim perfect one-person-one-vote, and do not use
covert fingerprinting. The final method requires a privacy and
safeguarding decision.

### 5.4 Idea-to-action tracker

The backend enforces this exact ordered workflow:

1.  Suggested
2.  Under Discussion
3.  Approved
4.  In Progress
5.  Done

Every transition is validated and timestamped. The backend stores status
history, public progress updates and responsibility labels. Moving an
item to `Done` requires a completion update. Private staff notes are
stored separately from public progress updates.

### 5.5 Activities, events, clubs and shared responsibilities

1.  Authorised staff create or edit an activity, event, club session,
    peer-learning session or responsibility rota.
2.  Backend validates dates, centre scope and required fields.
3.  Staff publish the item.
4.  Public noticeboard and relevant centre views retrieve published
    items.
5.  Changes are reflected in the relevant views through refresh or a
    live-update mechanism.

### 5.6 Leadership meetings and charter

1.  Staff or authorised youth leaders create meeting agendas and action
    records within their permissions.
2.  Meeting notes and decisions are stored with visibility
    classifications.
3.  Publicly shareable summaries are approved before publication.
4.  The Youth Space Charter is versioned so changes and approval history
    can be reviewed.
5.  Confidential safeguarding discussions remain restricted and are not
    included in public reports.

### 5.7 Noticeboard live updates

When staff publish an approved announcement or update: 1. Backend saves
the published record. 2. Backend emits an update event. 3. Connected
noticeboards refresh the relevant content, or poll the backend at a
configured interval. 4. If a screen is offline, it may display the last
safely cached public content with a visible last-updated time. 5. Cached
content must not include private moderation or staff-only information.

### 5.8 Reports and impact dashboard

The reporting service aggregates centre-scoped records, such as: - Total
submissions and approved submissions. - Votes and poll participation. -
Ideas by workflow stage and completed ideas. - Participation by
self-selected Student / Local Community Member category. - Activities,
events, clubs and improvements. - Meeting decisions and follow-up
actions.

Reports must use aggregate data. Suppress or combine small groups where
counts could identify a contributor. Do not create individual youth
scores, rankings or behavioural profiles.

## 6. Recommended backend service boundaries

The implementation may use a modular monolith initially. The following
logical services can be separate modules within one backend:

  -----------------------------------------------------------------------
  Service                             Responsibilities
  ----------------------------------- -----------------------------------
  Identity and access                 Sign-in, sessions, roles, centre
                                      assignments and permission checks

  Contribution service                Submission creation, validation,
                                      anonymous handling and retrieval

  Moderation service                  Review queue, approval/rejection
                                      and publication eligibility

  Voting service                      Polls, vote validation,
                                      duplicate-control mechanism and
                                      aggregate results

  Ideas workflow service              Five-stage status changes,
                                      comments, completion updates and
                                      history

  Centre operations service           Activities, events, clubs, peer
                                      learning and responsibility rotas

  Governance service                  Youth leadership records, meetings,
                                      charter and action tracking

  Noticeboard service                 Approved public content and update
                                      events

  Reporting service                   Aggregate metrics and monthly youth
                                      voice reports

  Audit service                       Security-relevant and
                                      administrative event records
  -----------------------------------------------------------------------

All services must enforce centre scoping and role permissions on the
server side.

## 7. Data model outline

Suggested entities and relationships:

  -----------------------------------------------------------------------
  Entity                              Key fields / purpose
  ----------------------------------- -----------------------------------
  Centre                              Centre ID, name, configuration and
                                      status

  User                                Staff or youth-leader account;
                                      never required for public
                                      contributors

  Role assignment                     User ID, centre ID, role and
                                      permission scope

  Contribution                        Centre ID, type, category, content,
                                      anonymous flag, moderation status,
                                      timestamps

  Moderation event                    Contribution ID, reviewer
                                      role/user, decision, reason and
                                      timestamp

  Idea vote                           Idea/poll ID, centre ID,
                                      privacy-preserving vote token or
                                      approved mechanism, timestamp

  Poll                                Centre ID, question, options,
                                      opening/closing dates and status

  Idea status event                   Contribution/idea ID, previous
                                      stage, new stage, actor role and
                                      timestamp

  Progress update                     Idea ID, public update text,
                                      visibility and timestamp

  Activity / event                    Centre ID, title, description,
                                      schedule, status and visibility

  Club / session                      Centre ID, interest area, schedule
                                      and facilitator role

  Responsibility rota                 Centre ID, task, date/period and
                                      team/role assignment

  Leadership meeting                  Centre ID, date, agenda, visibility
                                      and approved summary

  Meeting action                      Meeting ID, action, responsible
                                      role/team, due date and status

  Charter version                     Centre ID, version, content,
                                      approval state and timestamp

  Announcement                        Centre ID, content, publication
                                      state, publish/expiry dates

  Audit event                         Actor, action, target, centre,
                                      timestamp and outcome
  -----------------------------------------------------------------------

Do not store direct identifiers for anonymous contributors. Separate any
necessary security logs from contribution content, minimise them and
apply a defined retention schedule.

## 8. API integration outline

These are illustrative endpoint patterns, not live endpoints. The
implementation team must finalise naming, request schemas and response
formats.

  ------------------------------------------------------------------------------------------------------
  Method and path                                       Purpose                  Access
  ----------------------------------------------------- ------------------------ -----------------------
  `POST /api/public/centres/{centreId}/contributions`   Submit a contribution    Public

  `GET /api/staff/moderation-queue`                     Retrieve pending items   Staff

  `POST /api/staff/contributions/{id}/moderation`       Approve/reject/request   Staff
                                                        changes                  

  `GET /api/public/centres/{centreId}/ideas`            List approved public     Public
                                                        ideas                    

  `POST /api/public/ideas/{id}/votes`                   Submit a vote            Public, subject to
                                                                                 configured rules

  `GET /api/public/centres/{centreId}/polls`            List active public polls Public

  `POST /api/staff/ideas/{id}/status`                   Change workflow stage    Staff / authorised role

  `POST /api/staff/ideas/{id}/updates`                  Add progress update      Staff / authorised role

  `GET /api/public/centres/{centreId}/noticeboard`      Retrieve approved        Public
                                                        noticeboard content      

  `GET /api/staff/reports/impact`                       Retrieve aggregate       Staff
                                                        impact metrics           

  `GET /api/youth-leader/meetings`                      Retrieve permitted       Youth leader
                                                        governance records       
  ------------------------------------------------------------------------------------------------------

For every endpoint: - Validate all input on the backend. - Enforce
authentication and authorisation where required. - Enforce centre
scope. - Return only fields appropriate to the caller's role. - Apply
rate limits to public endpoints. - Use consistent error responses and
avoid exposing internal details.

## 9. Authentication and role permissions

Suggested roles:

-   **Public contributor:** submit contributions and use public
    voting/polls as configured; no account.
-   **Youth leader:** view permitted governance information and assigned
    actions; no access to private moderation or safeguarding records.
-   **Staff moderator:** review and moderate submissions; publish
    approved content.
-   **Centre administrator:** manage centre configuration, staff access
    and centre operations.
-   **Platform administrator:** manage platform-wide configuration and
    technical operations; access should be tightly controlled and
    audited.

Use a trusted authentication provider or secure application
authentication. Require multi-factor authentication for privileged staff
accounts where feasible. Use secure, HTTP-only session cookies or an
equivalent reviewed token approach. Never place secrets in frontend
code.

## 10. Optional MCP integration

MCP is an optional integration layer for authorised AI assistants or
other MCP-compatible clients.

Recommended request path:

``` text
Authorised MCP Client
        |
Authenticated MCP Server
        |
Permission and Centre-Scope Checks
        |
Application Backend Services
        |
Main Database
```

MCP tools should call application backend services, not issue
unrestricted database queries.

Possible read tools: - Get approved noticeboard content for an
authorised centre. - Get aggregate idea and impact metrics. - Get
approved idea status and public progress updates. - Get upcoming
published activities. - Get permitted meeting actions.

Possible staff-only tools: - Create a draft announcement. - Add a
progress update. - Prepare a draft monthly youth voice report.

Sensitive actions such as moderation decisions, changing permissions,
publishing content or altering workflow stages should require explicit
authorisation and, where appropriate, human confirmation. MCP access
must be scoped to the connected user's role and centre. Public QR
contributors must not receive MCP access.

Refer to the separate MCP Connection & Integration Blueprint for the
proposed MCP server, tool catalogue, resources, authentication and
testing approach.

## 11. Notifications and event handling

Recommended backend events include: - `contribution.submitted` -
`contribution.approved` - `contribution.rejected` -
`idea.status_changed` - `idea.completed` - `announcement.published` -
`activity.published` - `poll.closed`

Events may trigger noticeboard refreshes, dashboard updates or
authorised staff notifications. Do not include sensitive contribution
content or direct identifiers in event payloads unless strictly
necessary. Events should carry record IDs and minimal metadata;
consumers retrieve permitted details through the backend.

## 12. Security, privacy and safeguarding controls

-   Use HTTPS for all network traffic.
-   Enforce server-side role and centre checks on every protected
    request.
-   Keep staff-only notes and safeguarding information out of public
    endpoints.
-   Moderate all public contributions before publication.
-   Validate and safely render user-submitted text to prevent script
    injection.
-   Apply rate limiting and abuse controls to public submission and
    voting routes.
-   Minimise technical logs; do not use covert fingerprinting.
-   Define retention and deletion rules for submissions, logs, votes and
    audit records.
-   Restrict access to exports and aggregate reports.
-   Avoid small-cell reporting that could identify a young person.
-   Obtain appropriate consent and permissions before publishing
    photographs; avoid identifiable youth images unless the required
    permissions are in place.
-   Provide a clear route for sensitive concerns and explain that the
    idea platform is not an emergency or confidential counselling
    channel.
-   Test safeguarding and access rules with realistic misuse scenarios
    before launch.

## 13. Low-bandwidth and resilience requirements

-   Mobile-first responsive interface.
-   Small page bundles and compressed assets.
-   Text-first public pages.
-   Paginated lists rather than loading all records.
-   Clear retry messages when submissions fail.
-   Do not show a submission as successful until the backend confirms
    it.
-   If offline draft support is implemented, store drafts locally only
    with a clear privacy warning and provide a way to delete them.
-   Noticeboard may cache only approved public content and must show its
    last refresh time.
-   Back up the database and test restoration before production launch.

## 14. Environments and configuration

Maintain separate environments: - **Development:** synthetic data and
developer testing. - **Staging:** production-like configuration and test
accounts; no real youth data unless explicitly approved and protected. -
**Production:** live centre data with restricted operational access.

Use environment variables or a managed secrets store for: - Database
connection details. - Authentication provider configuration. -
Application base URL. - File storage credentials, if used. -
Notification provider credentials, if used. - MCP server credentials and
callback configuration, if MCP is enabled.

Never commit secrets, access tokens or real youth data to source
control.

## 15. Integration testing and acceptance checklist

### Public contribution

-   [ ] QR code opens the correct centre page.
-   [ ] No public account is required.
-   [ ] Student / Local Community Member category is self-selected.
-   [ ] Anonymous contribution does not request direct identifiers.
-   [ ] Submission is stored and appears in the staff moderation queue.
-   [ ] Pending or rejected content is not publicly visible.

### Moderation and publication

-   [ ] Only authorised staff can moderate.
-   [ ] Approval makes eligible content publicly visible.
-   [ ] Rejection keeps content hidden.
-   [ ] Private notes never appear in public views.
-   [ ] All moderation actions are audited.

### Voting and workflow

-   [ ] Voting follows the documented privacy-conscious mechanism.
-   [ ] The interface does not promise perfect one-person-one-vote
    unless verified.
-   [ ] All five workflow stages appear in the correct order.
-   [ ] Invalid stage transitions are rejected.
-   [ ] `Done` requires a completion update.

### Centre operations and governance

-   [ ] Activities, clubs, peer learning and rotas are centre-scoped.
-   [ ] Youth leaders see only permitted meeting and action records.
-   [ ] Confidential meeting content is not public.
-   [ ] Charter versions and decisions are traceable.

### Noticeboard and reporting

-   [ ] Noticeboard contains only approved public content.
-   [ ] Published updates refresh connected displays or appear on the
    next refresh.
-   [ ] Offline cache contains only approved public data.
-   [ ] Reports are aggregate and suppress potentially identifying small
    groups.
-   [ ] No individual youth ranking or score is generated.

### Security and operations

-   [ ] Role and centre checks are tested for every protected endpoint.
-   [ ] Public endpoints have rate limits and input validation.
-   [ ] Secrets are not present in frontend bundles or source control.
-   [ ] Backups and restoration are tested.
-   [ ] Retention and deletion policies are documented.
-   [ ] MCP, if enabled, uses backend permissions and does not expose
    unrestricted database access.

## 16. Suggested implementation sequence

**Phase 1 --- Platform foundation** - Confirm hosting, frontend/backend
stack and database. - Establish centre-scoped data model and
environments. - Implement authentication, role permissions and audit
events.

**Phase 2 --- Public voice and moderation** - Build QR entry and public
submission. - Implement moderation queue and approved-content
publication. - Test anonymity and privacy requirements.

**Phase 3 --- Ideas, voting and action tracking** - Implement approved
idea display and voting mechanism. - Implement the five-stage tracker,
progress updates and completion rules.

**Phase 4 --- Centre operations and governance** - Implement activities,
events, clubs, peer learning, rotas, meetings and charter.

**Phase 5 --- Noticeboard and reporting** - Implement public
noticeboard, refresh events, aggregate dashboards and monthly reports.

**Phase 6 --- Optional MCP and rollout** - Add MCP only after backend
permissions and APIs are stable. - Run security, safeguarding,
accessibility and low-bandwidth testing. - Pilot with synthetic data,
then conduct a controlled centre pilot after required approvals.

## 17. Decisions required before implementation

The project team must confirm: 1. Frontend framework and hosting. 2.
Backend framework and API style. 3. Database and backup provider. 4.
Authentication provider and staff account lifecycle. 5. File storage
approach and photo-consent workflow, if media is enabled. 6. Voting
method and its stated privacy/anti-abuse limitations. 7. Notification
and live-update technology. 8. Data retention, deletion and audit-log
schedule. 9. Centre onboarding and centre administrator process. 10.
Whether MCP is needed for the first release, and which approved client
will connect.

## 18. Definition of integration complete

The platform is considered integrated for a release when its required
user surfaces use the same production-ready backend; data persists in
the database; role and centre permissions are enforced server-side;
public content is moderated before publication; tracker and reporting
data remain consistent; noticeboard updates work; security and
safeguarding tests pass; and operational backup, retention and support
procedures are documented.

MCP is considered integrated only when an authorised client can connect
to the configured MCP server and successfully use approved tools through
backend permission checks. Creating this blueprint alone does not
establish a live MCP connection.
