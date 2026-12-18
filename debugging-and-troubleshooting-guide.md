# Youth Leadership of the Centre

## Debugging and Troubleshooting Guide

**Document version:** 1.0\
**Status:** Proposed engineering and support guide\
**Related documents:** Product Requirements Document (PRD), System
Integration Plan, Testing and QA Plan, MCP Connection & Integration
Blueprint

------------------------------------------------------------------------

## 1. Purpose

This guide establishes a consistent process for finding, diagnosing,
fixing and verifying defects in the Youth Leadership of the Centre
platform. It is intended for developers, QA testers, technical support
staff and release owners.

This is a troubleshooting guide, not a record of defects already found
or fixed. The actual application stack, hosting provider, monitoring
tools and deployment process must be confirmed by the implementation
team before applying environment-specific commands.

## 2. Debugging principles

1.  **Protect young people's information:** use synthetic records in
    development and QA. Never paste real youth submissions, names,
    contact details, student IDs, photos or confidential safeguarding
    information into public issue trackers or general-purpose logs.
2.  **Reproduce before changing code:** record the environment, build,
    role, centre scope and steps that cause the issue.
3.  **Find the failing layer:** determine whether the problem is in the
    frontend, API, authentication, business logic, database, external
    service or deployment configuration.
4.  **Fix the cause, not just the symptom:** identify why the defect
    occurs and add a regression test.
5.  **Preserve permissions:** do not bypass moderation, role checks,
    centre isolation or privacy controls to make a feature appear to
    work.
6.  **Do not expose secrets:** redact passwords, tokens, session
    cookies, database connection strings and private keys from logs and
    screenshots.
7.  **Verify the fix:** run the relevant test and regression suite in
    the correct environment.
8.  **Document decisions:** record the root cause, code/configuration
    change, test evidence and release version.

## 3. System areas to debug

  -----------------------------------------------------------------------
  Area                    Common symptoms         First checks
  ----------------------- ----------------------- -----------------------
  Public QR entry         Wrong centre page,      QR URL, centre
                          broken link, blank page identifier, routing and
                                                  frontend errors

  Contribution form       Submit button fails,    Browser console,
                          validation incorrect    request payload, API
                                                  response and backend
                                                  validation

  Anonymous submissions   Identifier unexpectedly Form fields, API
                          required or stored      schema, database
                                                  columns and logs

  Authentication          Staff cannot sign in or Identity provider,
                          session expires         callback URL, cookie
                                                  settings and server
                                                  logs

  Role permissions        User sees missing or    Role assignment, centre
                          unauthorised functions  membership and backend
                                                  permission checks

  Moderation              Queue empty, approval   Queue query, status
                          not reflected           field, centre scope and
                                                  cache

  Voting and polls        Vote rejected, count    Poll state, vote rules,
                          incorrect, duplicate    token handling and
                          handling wrong          aggregation

  Idea tracker            Stage cannot change or  Allowed transitions,
                          history incorrect       backend validation and
                                                  event history

  Space management        Activity missing or     Centre association,
                          schedule wrong          date/time handling,
                                                  publication state

  Governance              Meeting actions or      Role permissions,
                          charter not visible     record visibility and
                                                  version state

  Noticeboard             Stale, missing or       Public-content filter,
                          private content shown   refresh event, cache
                                                  and API response

  Reports                 Totals disagree with    Query filters, date
                          source records          range, status
                                                  definitions and
                                                  aggregation

  MCP integration         Client cannot connect   MCP authentication,
                          or tool denied          tool schema, role scope
                                                  and backend response

  Database                Slow query, failed      Database health,
                          write, missing record   migrations, constraints
                                                  and transaction logs

  Deployment              Works locally but fails Environment variables,
                          after release           build artifacts,
                                                  network rules and
                                                  migrations
  -----------------------------------------------------------------------

## 4. Standard debugging workflow

Use this sequence for every defect.

### Step 1 --- Capture the issue

Record: - Unique issue ID and short title. - Date/time and time zone. -
Application build/version. - Environment: development, QA, staging or
production. - Browser, operating system and device where relevant. -
User role and centre scope, using synthetic/test accounts where
possible. - Exact steps to reproduce. - Expected result and actual
result. - Frequency: always, intermittent or once. - Error code or
redacted log reference. - Whether the issue affects privacy,
safeguarding, permissions or data integrity.

Do not include real contributor text or direct identifiers in the
ticket.

### Step 2 --- Determine impact and severity

Treat these as urgent: - Anonymous contributor identity or direct
identifiers are exposed. - Pending or rejected content appears
publicly. - A user accesses another centre's data. - A youth leader or
public user can perform staff-only actions. - Confidential safeguarding
or private meeting information is exposed. - Data is lost, corrupted or
incorrectly attributed. - Voting or reports reveal sensitive information
or materially misrepresent participation.

If one of these occurs in production, follow the incident process in
Section 12 before attempting an ordinary code fix.

### Step 3 --- Reproduce safely

-   Reproduce in development or QA first whenever possible.
-   Use synthetic accounts and records.
-   Match the affected role and centre permissions.
-   Check whether the issue occurs in another supported browser or
    device.
-   Avoid repeated production writes or votes during diagnosis.
-   If production reproduction is essential, use an approved, controlled
    procedure and avoid creating identifiable test records.

### Step 4 --- Isolate the failing layer

Check in this order: 1. Frontend: user interaction, validation,
rendering and browser console. 2. Network/API: request URL, method,
status code, response shape and latency. 3. Authentication: session,
token expiry and identity-provider response. 4. Authorisation: role,
centre scope and permission decision. 5. Business logic: workflow rules,
moderation state and voting rules. 6. Database: query, transaction,
constraints, indexes and migration state. 7. External services: email,
storage, notifications or MCP, if configured. 8. Deployment: environment
variables, DNS, TLS, proxy, build and service health.

### Step 5 --- Form and test a hypothesis

Write down: - What you believe is failing. - Evidence supporting the
hypothesis. - A small test that can confirm or reject it. - Expected
outcome of that test.

Change one relevant variable at a time where practical. Avoid
speculative changes across multiple layers.

### Step 6 --- Fix and review

-   Make the smallest safe change that addresses the root cause.
-   Add or update automated tests.
-   Review security and centre-scope implications.
-   Review database migrations and backward compatibility.
-   Obtain code review for changes to authentication, permissions,
    anonymity, moderation, voting or safeguarding logic.

### Step 7 --- Verify and close

-   Re-run the exact reproduction steps.
-   Run relevant unit, integration and end-to-end tests.
-   Run regression tests for affected modules.
-   Confirm logs contain no sensitive data.
-   Confirm no unrelated workflow or permission changed.
-   Record evidence, build number and retest result.
-   Close the issue only after the QA owner accepts the result.

## 5. Frontend debugging

### Common symptoms

-   Blank page or loading spinner that never ends.
-   Form will not submit.
-   Validation message is missing or misleading.
-   Page shows stale information.
-   Layout breaks on a small phone.
-   Browser console shows JavaScript errors.

### Diagnostic checks

1.  Reproduce using a supported browser and record its version.
2.  Open developer tools and inspect the console for errors.
3.  Inspect the network panel for failed API calls.
4.  Confirm the frontend is using the expected environment/API base URL.
5.  Check whether a component is rendering stale cached data.
6.  Verify that loading, success, empty and error states are handled.
7.  Check mobile viewport, keyboard behaviour and responsive layout.

### Safe fixes

-   Handle API errors explicitly.
-   Disable repeated submission while a request is pending.
-   Show success only after the backend confirms storage.
-   Avoid placing secrets or permission decisions in frontend code.
-   Keep public and staff-only routes distinct, while still enforcing
    permissions on the backend.

## 6. API and backend debugging

### Common symptoms

-   HTTP 400: invalid or incomplete request.
-   HTTP 401: missing, invalid or expired authentication.
-   HTTP 403: authenticated caller lacks permission.
-   HTTP 404: route or record not found, or intentionally hidden by
    access policy.
-   HTTP 409: state conflict, duplicate or invalid transition.
-   HTTP 422: request content fails validation.
-   HTTP 429: rate limit reached.
-   HTTP 500: unexpected server error.
-   HTTP 502/503/504: upstream service or availability issue.

Actual status-code conventions may vary by implementation.

### Diagnostic checks

-   Confirm route, HTTP method and request schema.
-   Validate input at the backend boundary.
-   Check correlation/request ID across service logs.
-   Inspect redacted error details and stack trace in restricted logs.
-   Confirm role and centre checks are executed before returning data or
    performing writes.
-   Check transaction boundaries and duplicate-request behaviour.
-   Confirm API response fields match the frontend's expected schema.

Never "fix" a 403 by removing the permission check. Determine whether
the role assignment or requested action is correct.

## 7. Authentication, permissions and centre isolation

### Common symptoms

-   Staff sign-in loops or fails.
-   User is signed in but cannot access the correct dashboard.
-   Youth leader sees staff controls.
-   One centre can view another centre's data.
-   User retains access after logout or role removal.

### Diagnostic checks

1.  Verify the test account's active status and assigned role.
2.  Verify the account is associated with the correct centre.
3.  Inspect identity-provider callback and session configuration.
4.  Check token/session expiry and revocation.
5.  Confirm every protected backend request checks role and centre
    scope.
6.  Test direct API access, not only what the interface displays.
7.  Verify logout invalidates the session as intended.

### Required security rule

Centre scoping and role checks must be enforced server-side for every
protected read and write. Hiding a button in the frontend is not an
access-control mechanism.

## 8. Anonymous contribution debugging

This area requires extra care because anonymity is a product and
safeguarding requirement.

### If anonymous submission is rejected

-   Inspect required form fields.
-   Inspect backend validation schema.
-   Confirm anonymous mode does not require name, phone, email or
    student ID.
-   Check whether a shared validation rule incorrectly applies to
    non-anonymous submissions.

### If an anonymous record appears identifiable

-   Stop public exposure and escalate as a privacy incident.
-   Inspect the data model, API response, logs and analytics pipeline
    using authorised synthetic reproduction where possible.
-   Determine whether direct identifiers, hidden metadata or unnecessary
    technical logs are being attached.
-   Restrict access to affected records and follow the approved incident
    and retention process.
-   Do not attempt to infer identity or use device fingerprinting as a
    workaround.

Do not claim a submission is anonymous merely because the interface
hides a name field. Verify the full data path, including backend
storage, logs, exports and integrations.

## 9. Moderation and publication debugging

### Common symptoms

-   Approved idea remains hidden.
-   Pending idea appears publicly.
-   Rejected item appears in a report or noticeboard.
-   Staff cannot moderate an item from their own centre.
-   Private moderation notes are returned to a public endpoint.

### Diagnostic checks

-   Confirm the record's moderation status and publication eligibility.
-   Confirm the moderation action was committed to the database.
-   Check the public API query filters approved and publishable records.
-   Check caching and noticeboard refresh behaviour.
-   Check role and centre scope of the moderator.
-   Verify public serializers/responses omit private notes and internal
    fields.

### Critical safeguard

If pending, rejected or confidential content is visible publicly, treat
it as a release-blocking incident. Remove or disable the affected public
view using the approved operational procedure, preserve necessary audit
evidence and investigate before re-enabling it.

## 10. Voting and tracker debugging

### Voting

Check: - Poll or idea is approved and open. - Poll dates and time zone
are correct. - Vote request is scoped to the right centre. -
Duplicate-vote handling matches the documented design. - Aggregation
does not count failed or rolled-back writes. - User-facing wording does
not overstate identity verification.

If anonymous voting cannot verify a real person, do not describe the
system as guaranteeing one vote per person.

### Idea tracker

Check: - Current stage and requested next stage. - Allowed transition
rules. - Backend validation and transaction result. - Status history
event creation. - Required completion update when moving to Done. -
Public update visibility versus private staff notes.

Required ordered stages:

1.  Suggested
2.  Under Discussion
3.  Approved
4.  In Progress
5.  Done

If stage history and current status disagree, inspect transaction
handling and concurrent updates. Ensure status changes and history
events are committed consistently.

## 11. Noticeboard, reports and data debugging

### Noticeboard

-   Check the public endpoint returns only approved, active records.
-   Check publication and expiry times, including time-zone handling.
-   Check cache age and invalidation.
-   Check live-update connection or polling schedule.
-   Check offline fallback uses only approved public content.
-   Check withdrawn content is removed within the documented refresh
    interval.

### Reports

-   Confirm the report's centre and date range.
-   Confirm which statuses are included in each metric.
-   Compare aggregate values with a controlled set of synthetic source
    records.
-   Check whether records are counted more than once due to joins.
-   Confirm completion-rate formula and denominator.
-   Check suppression rules for small groups.
-   Confirm reports do not expose individual youth scores or profiles.

Never edit production totals manually to make a dashboard match. Correct
the underlying query or data issue and retain an audit trail for any
approved data correction.

## 12. Production incident response

Use this process for suspected privacy, safeguarding, security or
data-integrity incidents.

1.  **Protect people and data:** restrict the affected function or
    public view using the approved incident procedure.
2.  **Notify responsible leads:** contact the designated technical,
    centre, privacy and safeguarding leads according to organisational
    policy.
3.  **Preserve evidence:** retain relevant restricted logs and
    timestamps without copying sensitive content into general tickets.
4.  **Limit access:** ensure only authorised responders can inspect
    affected records.
5.  **Assess scope:** identify affected centres, records, users and time
    window.
6.  **Contain and remediate:** apply a reviewed fix or configuration
    change.
7.  **Verify:** test that the exposure or failure is stopped and that
    permissions remain intact.
8.  **Communicate:** follow the organisation's incident notification and
    reporting requirements.
9.  **Review:** document root cause, impact, response and preventive
    actions.

Do not delete logs or alter evidence to hide an incident. Do not
independently contact affected young people or families outside the
organisation's approved communication process.

## 13. Database and migration troubleshooting

### Common symptoms

-   Writes fail or records disappear.
-   Duplicate records appear.
-   Queries are slow.
-   Application fails after a schema change.
-   Status history does not match the current record.

### Diagnostic checks

-   Check database availability and connection pool health.
-   Inspect migration version and migration logs.
-   Verify constraints, indexes and foreign-key relationships.
-   Check transaction rollback and retry behaviour.
-   Review slow-query metrics and query plans in a controlled
    environment.
-   Confirm application and schema versions are compatible.
-   Check backup completion and restore-test results.

### Safe practices

-   Back up before production schema changes.
-   Test migrations against a staging copy or synthetic dataset.
-   Prefer backward-compatible migrations where possible.
-   Do not run destructive SQL manually in production without an
    approved change and recovery plan.
-   Do not export real youth data to a developer laptop for debugging.
-   Verify referential integrity after approved data repairs.

## 14. MCP integration troubleshooting (if enabled)

### Common symptoms

-   MCP client cannot connect.
-   Authentication fails.
-   Tool is missing or has a schema error.
-   Tool returns access denied.
-   Tool returns data from the wrong centre.
-   MCP action succeeds but application view is stale.

### Diagnostic checks

1.  Verify MCP server availability and configured endpoint.
2.  Check client/server protocol and tool schema compatibility.
3.  Check authentication, token expiry and permitted client identity.
4.  Verify tool registration and input schema.
5.  Confirm the MCP server calls application backend services.
6.  Confirm backend role and centre checks are applied to each tool
    call.
7.  Inspect redacted correlation IDs and backend response codes.
8.  Verify cache refresh after successful changes.

MCP must not provide unrestricted SQL access or bypass moderation,
workflow, privacy or role rules. Public QR contributors must not receive
MCP access. Sensitive actions should require the configured human
confirmation.

## 15. Logging and observability

Recommended operational signals: - Request/correlation ID. - Timestamp
and service name. - Environment and build version. - Route or operation
name. - Response status and duration. - Sanitised error category. -
Outcome of permission checks, without exposing secrets or unnecessary
personal data. - Background job and integration health.

Do not log: - Passwords, session cookies, access tokens or secrets. -
Full anonymous contribution text unless explicitly justified and
access-controlled. - Direct identifiers of anonymous contributors. -
Private safeguarding notes or confidential meeting content. - Full
request bodies by default.

Restrict log access, define retention and deletion, and review
monitoring vendors and analytics tools for data exposure risk.

## 16. Debugging checklist

Before marking an issue fixed:

-   [ ] The issue was reproduced or the reason it could not be
    reproduced is documented.
-   [ ] Build, environment, role and centre scope are recorded.
-   [ ] Synthetic data was used where possible.
-   [ ] Root cause is documented.
-   [ ] The fix does not weaken authentication or authorisation.
-   [ ] Anonymous submission and privacy requirements remain intact.
-   [ ] Moderation and public visibility rules remain intact.
-   [ ] Centre-level isolation remains intact.
-   [ ] Relevant automated tests were added or updated.
-   [ ] The original reproduction steps now pass.
-   [ ] Regression tests pass.
-   [ ] Logs and screenshots contain no sensitive information.
-   [ ] QA has recorded the retest result.
-   [ ] Release notes or change records are updated where required.

## 17. Debugging record template

  Field                             Details
  --------------------------------- ---------
  Issue ID                          
  Summary                           
  Date/time and time zone           
  Environment                       
  Build/version                     
  Affected module                   
  Test account role                 
  Centre scope                      
  Device/browser                    
  Reproduction steps                
  Expected behaviour                
  Actual behaviour                  
  Error code / correlation ID       
  Severity                          
  Privacy or safeguarding impact?   
  Root cause                        
  Fix applied                       
  Regression tests                  
  QA retest result                  
  Owner                             
  Status                            

## 18. Root-cause analysis template

After a significant incident or recurring defect, record:

1.  **Summary:** what failed?
2.  **Impact:** which features, centres or records were affected?
3.  **Timeline:** when was it detected, contained and resolved?
4.  **Root cause:** what technical or process condition caused it?
5.  **Contributing factors:** what made detection or prevention harder?
6.  **Detection:** how was the issue discovered?
7.  **Resolution:** what changed?
8.  **Verification:** what tests demonstrate the fix?
9.  **Prevention:** what monitoring, tests, reviews or process changes
    will reduce recurrence?
10. **Owners and due dates:** who will complete each action?

Focus on system causes and improvements, not blame.

## 19. Definition of debugging complete

A defect is considered resolved only when its root cause or justified
explanation is documented, a safe fix is implemented, the original issue
is retested successfully, relevant regression tests pass, privacy and
permission controls are rechecked, and the QA owner records closure.

A production incident involving privacy, safeguarding, security or data
integrity also requires the organisation's designated leads to complete
the incident review and approve restoration of the affected function.

**Final reminder:** Debugging must never weaken anonymity, moderation,
role-based access, centre isolation or safeguarding protections to make
a feature appear functional.
