# Youth Leadership of the Centre

## Testing and Quality Assurance (QA) Plan

**Document version:** 1.0\
**Status:** Proposed test and release plan\
**Related documents:** Product Requirements Document (PRD), System
Integration Plan, MCP Connection & Integration Blueprint

------------------------------------------------------------------------

## 1. Purpose

This document defines the testing and quality assurance approach for the
Youth Leadership of the Centre platform. It describes what must be
tested, how testing should be performed, who is responsible, how defects
are managed and what must be true before a release or centre pilot.

This is a test plan, not evidence that the application has already been
tested. Test execution results must be recorded by the implementation
team against the actual build and environment.

## 2. QA objectives

The QA process must verify that the platform:

-   Supports young people to express ideas and participate in centre
    decisions.
-   Keeps public contributions private until staff moderation is
    complete.
-   Preserves the anonymous submission promise and does not ask
    anonymous contributors for direct identifiers.
-   Enforces role-based permissions and centre-level data isolation.
-   Implements the five idea-tracking stages in the agreed order.
-   Displays only approved content on public noticeboards.
-   Produces accurate aggregate dashboards and monthly reports.
-   Works on common mobile devices and under limited connectivity.
-   Is accessible, understandable and safe for its intended users.
-   Does not create individual youth rankings, scores or behavioural
    profiles.
-   Integrates optional MCP access only through approved backend
    permissions.

## 3. Scope

### 3.1 In scope

1.  Public QR-code entry and contribution submission.
2.  Student / Local Community Member self-selected category.
3.  Anonymous and non-anonymous contribution flows.
4.  Staff sign-in, youth leader sign-in and role permissions.
5.  Staff moderation queue and publication controls.
6.  Approved ideas, voting and community polls.
7.  Idea-to-Action Tracker and its five stages.
8.  Activities, events, clubs, peer learning and responsibility rotas.
9.  Youth leadership meetings, decisions, actions and charter.
10. Public digital noticeboard and live/periodic refresh.
11. Aggregate impact dashboard and monthly Youth Voice Report.
12. Centre-level data separation.
13. Security, privacy, safeguarding and audit controls.
14. Mobile usability, accessibility, performance and low-bandwidth
    behaviour.
15. Optional MCP connection and tool permissions, if included in the
    release.
16. Backup, restore and operational readiness.

### 3.2 Out of scope unless separately approved

-   Testing with real youth personal data in development environments.
-   Individual youth scoring, ranking or behavioural analytics.
-   Direct messaging or social-network functionality.
-   Payments or financial transactions.
-   Facial recognition, biometric identification or covert device
    fingerprinting.
-   Unapproved third-party integrations.
-   Guaranteeing one vote per real person where the voting method is
    anonymous and cannot verify a person.

## 4. Quality principles and test data

### 4.1 Test safely

-   Use synthetic names, sample contributions and fictional centre
    records.
-   Do not copy real youth submissions into development or staging.
-   Do not use actual phone numbers, email addresses, student IDs or
    identifiable photographs as test data.
-   Use test accounts with clearly defined roles.
-   Keep production data out of test logs, screenshots and defect
    tickets.

### 4.2 Test categories

  -----------------------------------------------------------------------
  Test type                           Purpose
  ----------------------------------- -----------------------------------
  Functional testing                  Verify each feature behaves as
                                      specified

  Integration testing                 Verify frontend, backend, database
                                      and connected services work
                                      together

  End-to-end testing                  Verify complete user journeys
                                      across modules

  Permission testing                  Verify each role can access only
                                      authorised actions and records

  Privacy and safeguarding testing    Verify anonymity, moderation,
                                      visibility and safe handling

  Security testing                    Identify common vulnerabilities and
                                      misuse paths

  Usability testing                   Check whether intended users can
                                      understand and complete tasks

  Accessibility testing               Check keyboard, screen-reader,
                                      contrast and readable-interface
                                      support

  Compatibility testing               Check browsers, screen sizes and
                                      devices

  Performance testing                 Check response times, load
                                      behaviour and reliability

  Low-bandwidth/offline testing       Check poor connectivity, retry and
                                      cached noticeboard behaviour

  Regression testing                  Ensure changes do not break
                                      previously working features

  Backup and recovery testing         Verify data can be restored after
                                      failure

  MCP testing                         Verify optional MCP tools enforce
                                      backend permissions
  -----------------------------------------------------------------------

## 5. Test environments

  -----------------------------------------------------------------------
  Environment             Purpose                 Data rules
  ----------------------- ----------------------- -----------------------
  Development             Developer checks and    Synthetic data only
                          unit tests              

  QA / test               Functional, integration Synthetic data only
                          and regression testing  

  Staging                 Release candidate and   Synthetic data;
                          pilot rehearsal         production-like
                                                  configuration

  Production              Live centre operations  Approved operational
                                                  data, strict access
                                                  controls
  -----------------------------------------------------------------------

Each environment should have separate credentials, databases and
secrets. Production credentials must never be reused in development or
QA.

## 6. Roles and responsibilities

  -----------------------------------------------------------------------
  Role                                QA responsibility
  ----------------------------------- -----------------------------------
  Product owner / project lead        Confirms requirements, priorities
                                      and acceptance decisions

  Developer                           Writes unit tests, fixes defects
                                      and supports technical
                                      investigation

  QA tester                           Creates test cases, executes tests,
                                      records evidence and retests fixes

  Centre staff representative         Validates moderation, centre
                                      operations and reporting workflows

  Youth representative / advisory     Gives feedback on clarity,
  group                               accessibility and youth experience
                                      through an appropriately
                                      safeguarded process

  Security / privacy reviewer         Reviews access controls, data
                                      handling, logs, retention and
                                      security risks

  Release owner                       Reviews test results and approves
                                      or blocks release
  -----------------------------------------------------------------------

Youth participation in usability testing must be voluntary,
appropriately supervised and designed to avoid collecting unnecessary
personal data.

## 7. Requirements traceability

Every PRD requirement should map to: - A unique requirement ID. - One or
more test case IDs. - Test result and evidence. - Defect ID, if
failed. - Final acceptance status.

A requirement is not considered verified merely because a screen exists.
The relevant behaviour must be exercised and its result recorded.

## 8. Functional test scenarios

The following scenarios form the baseline test suite. The QA team should
expand them into executable test cases with build number, environment,
tester, date, actual result and evidence.

### 8.1 Public QR entry and submissions

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  QR-01                   Scan or open a valid    Correct centre-specific
                          centre QR link          public page opens

  QR-02                   Open an invalid or      Safe error page
                          disabled centre link    appears; no other
                                                  centre data is exposed

  SUB-01                  Submit an idea with     Submission is saved and
                          valid content           confirmation appears
                                                  only after backend
                                                  success

  SUB-02                  Submit an activity      Correct submission type
                          suggestion              is stored

  SUB-03                  Submit feedback         Correct submission type
                                                  is stored

  SUB-04                  Submit a proposed space Correct submission type
                          change                  is stored

  SUB-05                  Leave required fields   Clear validation
                          blank                   message appears; no
                                                  invalid record is
                                                  created

  SUB-06                  Enter content over the  Input is safely limited
                          allowed limit           or rejected with an
                                                  explanation

  SUB-07                  Choose Student category Self-selected category
                                                  is stored correctly

  SUB-08                  Choose Local Community  Self-selected category
                          Member category         is stored correctly

  SUB-09                  Submit anonymously      No name, phone, email,
                                                  student ID or other
                                                  direct identifier is
                                                  required

  SUB-10                  Inspect anonymous       No direct identity
                          submission record and   field is collected or
                          API response            exposed for the
                                                  anonymous contributor

  SUB-11                  Simulate network        User is not falsely
                          failure during          told the submission
                          submission              succeeded; retry
                                                  guidance is shown

  SUB-12                  Submit text containing  Input is safely handled
                          HTML or script-like     and cannot execute
                          input                   script
  -----------------------------------------------------------------------

### 8.2 Moderation and publication

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  MOD-01                  Staff opens moderation  Only records within
                          queue                   authorised centre scope
                                                  are shown

  MOD-02                  Unauthorised public     Access is denied
                          visitor requests        
                          moderation queue        

  MOD-03                  Staff approves a        Status changes and
                          pending contribution    content becomes
                                                  eligible for public
                                                  display

  MOD-04                  Staff rejects a         Content remains hidden
                          contribution            from public views

  MOD-05                  Staff requests changes  Status and safe
                          where supported         follow-up handling are
                                                  recorded

  MOD-06                  Public visitor requests No pending content is
                          pending contribution    returned

  MOD-07                  Public visitor requests No rejected content is
                          rejected contribution   returned

  MOD-08                  Youth leader requests   Access is denied
                          private moderation      
                          notes                   

  MOD-09                  Staff action is         Audit event records
                          completed               actor, action, target
                                                  and timestamp

  MOD-10                  Published content is    It is removed from
                          withdrawn or hidden     public views within the
                                                  defined update interval
  -----------------------------------------------------------------------

### 8.3 Voting and polls

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  VOT-01                  Open an approved idea   Voting control is
                          that accepts votes      available

  VOT-02                  Attempt to vote on an   Vote is rejected
                          unapproved or closed    
                          idea                    

  VOT-03                  Submit a valid vote     Vote is recorded and
                                                  aggregate count updates

  VOT-04                  Repeat a vote using the Duplicate is handled
                          same configured token   according to the
                                                  documented voting rule

  VOT-05                  Attempt to vote across  Request is rejected
                          centre boundaries       

  VOT-06                  Open an expired poll    Poll is read-only or
                                                  unavailable according
                                                  to its configured state

  VOT-07                  Review voting           User-facing wording
                          explanation             accurately describes
                                                  the privacy and
                                                  duplicate-vote
                                                  limitations

  VOT-08                  Inspect vote data and   No covert
                          logs                    fingerprinting or
                                                  unnecessary direct
                                                  identifiers are used
  -----------------------------------------------------------------------

The selected voting design must be documented before testing. If
participation is fully anonymous, QA must not mark "one vote per real
person" as passed unless the implementation genuinely verifies that
property.

### 8.4 Idea-to-Action Tracker

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  TRK-01                  Create a new idea       Initial stage is
                                                  Suggested

  TRK-02                  Move idea to Under      Valid transition is
                          Discussion              saved and timestamped

  TRK-03                  Move idea to Approved   Valid transition is
                                                  saved and timestamped

  TRK-04                  Move idea to In         Valid transition is
                          Progress                saved and timestamped

  TRK-05                  Move idea to Done with  Stage changes and
                          completion update       completion update is
                                                  stored

  TRK-06                  Move idea to Done       Request is rejected
                          without completion      
                          update                  

  TRK-07                  Attempt an invalid or   Backend rejects it
                          skipped transition      unless an explicitly
                                                  approved transition
                                                  rule permits it

  TRK-08                  View status history     Correct stages,
                                                  timestamps and
                                                  authorised actor labels
                                                  appear

  TRK-09                  Add a public progress   Update appears in
                          update                  public view after
                                                  appropriate permission
                                                  checks

  TRK-10                  Add a private staff     Note is not returned in
                          note                    public or youth-leader
                                                  views
  -----------------------------------------------------------------------

The required stages, in order, are: **Suggested → Under Discussion →
Approved → In Progress → Done**.

### 8.5 Space management

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  SPC-01                  Staff creates an        Activity is saved under
                          activity                the correct centre

  SPC-02                  Staff edits an event    Updated details appear
                                                  in authorised views

  SPC-03                  Create a club or        Correct schedule and
                          peer-learning session   centre association are
                                                  saved

  SPC-04                  Create a responsibility Task and responsible
                          rota                    team/role are visible
                                                  to permitted users

  SPC-05                  Publish a space         Public view shows only
                          improvement             approved information

  SPC-06                  Add an image without    Publication is blocked
                          required permission     or the image is
                                                  withheld pending review

  SPC-07                  View another centre's   No cross-centre data is
                          activities              exposed
  -----------------------------------------------------------------------

### 8.6 Youth leadership and governance

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  GOV-01                  Authorised user creates Agenda is saved with
                          a meeting agenda        correct visibility

  GOV-02                  Record a meeting        Decision and follow-up
                          decision and action     action are linked to
                                                  the meeting

  GOV-03                  Youth leader views      Only permitted records
                          permitted meeting       are shown
                          records                 

  GOV-04                  Youth leader requests   Access is denied
                          confidential            
                          safeguarding notes      

  GOV-05                  Publish a meeting       Only approved shareable
                          summary                 summary is public

  GOV-06                  Update Youth Space      New version and
                          Charter                 approval history are
                                                  retained

  GOV-07                  Review achievement      Team-level recognition
                          board                   appears; no individual
                                                  ranking or score is
                                                  displayed
  -----------------------------------------------------------------------

### 8.7 Noticeboard

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  NTC-01                  Open public noticeboard Only approved and
                                                  active content is shown

  NTC-02                  Publish an announcement Announcement appears
                                                  within the defined
                                                  refresh interval

  NTC-03                  Withdraw an             It disappears from
                          announcement            connected views within
                                                  the defined interval

  NTC-04                  Noticeboard loses       Last approved cached
                          network access          content may remain with
                                                  last-updated time

  NTC-05                  Noticeboard reconnects  It refreshes to the
                                                  latest authorised
                                                  content

  NTC-06                  Inspect cached          No private or
                          noticeboard data        staff-only content is
                                                  cached
  -----------------------------------------------------------------------

### 8.8 Dashboard and reports

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  RPT-01                  Compare submission      Aggregate count is
                          total with source       accurate
                          records                 

  RPT-02                  Compare category        Student / Local
                          breakdown with source   Community Member totals
                          records                 are accurate

  RPT-03                  Compare tracker stage   Each idea appears in
                          totals                  exactly one current
                                                  stage

  RPT-04                  Calculate completion    Formula and denominator
                          rate                    are documented and
                                                  correct

  RPT-05                  Generate monthly Youth  Report includes
                          Voice Report            approved aggregate
                                                  measures and meeting
                                                  follow-ups

  RPT-06                  Test a very small       Potentially identifying
                          category or group       small counts are
                                                  suppressed or combined

  RPT-07                  Review dashboard for    No individual youth
                          individual scores       ranking or behavioural
                                                  profile is present

  RPT-08                  Export a report         Export respects role
                                                  permissions and centre
                                                  scope
  -----------------------------------------------------------------------

## 9. Security and privacy test suite

Security testing should include, at minimum:

-   Unauthenticated access to every staff and youth-leader endpoint.
-   Horizontal access attempts: user from Centre A attempts to access
    Centre B records.
-   Vertical access attempts: youth leader attempts staff-only or
    administrator actions.
-   Direct API requests that bypass frontend controls.
-   Session expiry, logout and session invalidation.
-   Password reset and account recovery flows, if implemented.
-   Rate limiting and abuse resistance on public endpoints.
-   Input validation, output encoding and script-injection attempts.
-   SQL injection testing using approved safe test methods.
-   Cross-site request forgery protection where cookie-based sessions
    are used.
-   Secure cookie and transport configuration.
-   Exposure of secrets in source code, browser bundles, logs or error
    messages.
-   Sensitive data in analytics, monitoring and crash reports.
-   Export and report access controls.
-   Retention and deletion behaviour.
-   Backup access restrictions and restore security.

A qualified security reviewer should assess the deployed application
before real centre data is introduced. Automated scans do not replace
manual permission and safeguarding review.

## 10. Accessibility and usability QA

Test the interface against recognised accessibility practices, with WCAG
2.2 AA as the target where practical.

Check: - Keyboard-only navigation and visible focus. - Correct headings,
labels and form instructions. - Screen-reader announcement of validation
errors and success messages. - Sufficient text and control contrast. -
Text resizing and zoom without loss of functionality. - Touch target
size and spacing on phones. - Clear language suitable for the intended
age range. - No reliance on colour alone to communicate status. - Clear
distinction between public and staff-only screens. - Understandable
anonymous-submission explanation. - Clear error, retry and confirmation
messages. - Forms that work on narrow screens and with virtual
keyboards.

Usability sessions should use synthetic scenarios and avoid asking
participants to disclose personal or sensitive experiences.

## 11. Compatibility and performance QA

### 11.1 Compatibility matrix

Test on a representative selection of: - Android phones at small and
medium screen sizes. - iPhones at supported screen sizes, if in scope. -
Current supported versions of Chrome, Safari, Firefox and Edge as
applicable. - Tablet and desktop layouts for staff. - Centre display
screens or kiosk browsers used for the noticeboard.

Record the actual device, OS, browser and version for each test.

### 11.2 Performance checks

The project team should set measurable targets before release. Suggested
starting targets: - Public pages should be lightweight and usable on
modest mobile devices. - Common page interactions should complete
promptly under the agreed network profile. - Public submission should
provide a clear response and never claim success before server
confirmation. - Lists and dashboards should use pagination or
aggregation rather than loading all records. - Noticeboard refresh
should meet a documented update interval. - The system should remain
stable under expected concurrent centre usage.

Run load tests with synthetic data and realistic traffic profiles.
Record response-time percentiles, error rates, throughput and resource
use. Do not invent pass results where no measurements exist.

## 12. Low-bandwidth and resilience tests

  -----------------------------------------------------------------------
  ID                      Test scenario           Expected result
  ----------------------- ----------------------- -----------------------
  NET-01                  Load public page on a   Core text and form
                          slow connection         remain usable

  NET-02                  Connection drops before No false success
                          submission completes    message; retry guidance
                                                  appears

  NET-03                  Connection drops after  Retry behaviour avoids
                          server saves but before unintended duplicate
                          response arrives        records where an
                                                  idempotency mechanism
                                                  is implemented

  NET-04                  Noticeboard goes        Last approved cached
                          offline                 content remains
                                                  available if caching is
                                                  enabled

  NET-05                  Reconnect after offline Noticeboard refreshes
                          period                  and displays current
                                                  content

  NET-06                  Backend temporarily     Safe error is shown;
                          unavailable             internal details are
                                                  not exposed

  NET-07                  Database backup is      Records and
                          restored to test        relationships are
                          environment             restored and verified
  -----------------------------------------------------------------------

## 13. MCP-specific QA (only if MCP is enabled)

-   Confirm only the approved MCP client can connect.
-   Verify authentication and token expiry.
-   Verify each tool enforces the connected user's role and centre
    scope.
-   Verify read tools return only permitted fields.
-   Verify staff-only tools are unavailable to public contributors and
    unauthorised youth leaders.
-   Verify tool inputs are validated by backend services.
-   Verify sensitive actions require explicit confirmation where
    designed.
-   Verify MCP cannot execute unrestricted SQL or bypass application
    rules.
-   Verify errors do not expose secrets, private notes or internal
    system details.
-   Record tool name, test identity/role, centre scope, expected result
    and actual result.

## 14. Defect severity and handling

  -----------------------------------------------------------------------
  Severity                Definition              Release response
  ----------------------- ----------------------- -----------------------
  Critical                Data exposure,          Block release;
                          cross-centre access,    immediate investigation
                          anonymous identity      
                          leak, unauthorised      
                          privileged access,      
                          serious safeguarding    
                          failure or data loss    

  High                    Core workflow broken,   Block affected release
                          moderation bypass,      until fixed and
                          incorrect public        retested
                          disclosure, voting      
                          integrity failure or    
                          major data corruption   

  Medium                  Important feature       Fix before release
                          impaired with a safe    where feasible;
                          workaround;             otherwise document
                          non-critical reporting  owner and target
                          or usability issue      

  Low                     Minor visual, wording   Prioritise in backlog
                          or non-blocking issue   and track
  -----------------------------------------------------------------------

Every defect should include: - Unique defect ID and short title. - Build
and environment. - Steps to reproduce. - Expected and actual result. -
Severity and priority. - Synthetic test data used. - Screenshot or log
evidence with sensitive information removed. - Assigned owner and
status. - Fix version and retest result.

Suggested defect lifecycle:

``` text
New -> Triaged -> Assigned -> In Progress -> Fixed
                                      |
                                      v
                                  Retesting
                                  /       \
                              Passed     Failed
                                |           |
                              Closed     Reopened
```

## 15. Regression testing

Run regression tests after changes to: - Authentication, roles or centre
assignments. - Contribution fields or anonymity handling. - Moderation
and publication rules. - Voting and poll logic. - Tracker transitions
and completion requirements. - Noticeboard visibility or caching. -
Reports, aggregation or exports. - Database schema and migrations. - MCP
tools or permission mappings.

At minimum, maintain an automated smoke suite for sign-in, public
submission, moderation, approved idea display, tracker update and
noticeboard retrieval.

## 16. Release acceptance criteria

A release may proceed only when all applicable criteria are met:

1.  All critical and high-severity defects are closed and successfully
    retested.
2.  Required PRD acceptance criteria have mapped test evidence.
3.  Public contributions cannot bypass moderation.
4.  Anonymous submission does not require direct identifiers and does
    not use covert fingerprinting.
5.  Role and centre-level access tests pass.
6.  The five tracker stages and completion-update rule pass.
7.  Public noticeboard shows only approved content.
8.  Reports are accurate and suppress potentially identifying small
    groups.
9.  No individual youth ranking or score is present.
10. Accessibility and supported-device checks meet the agreed release
    target.
11. Performance and low-bandwidth results meet targets approved by the
    project team.
12. Backup and restore have been tested.
13. Privacy, safeguarding and security reviews are signed off.
14. User support, incident escalation and data retention procedures are
    documented.
15. If MCP is enabled, MCP-specific permission and security tests pass.

Any unresolved risk must have a named owner, documented impact,
mitigation and explicit release decision. Critical privacy or
safeguarding risks cannot be waived as ordinary usability issues.

## 17. Pilot testing plan

Before a wider rollout:

**Step 1 --- Internal QA** - Complete functional, integration, security,
accessibility and regression testing with synthetic data.

**Step 2 --- Staff walkthrough** - Train a small group of authorised
staff using a staging environment. - Validate moderation, event
management, tracker and reporting workflows.

**Step 3 --- Safeguarded youth feedback** - Invite voluntary feedback
through an approved process. - Use sample content and guided tasks. - Do
not ask participants to share sensitive personal experiences. - Provide
a clear facilitator and support route.

**Step 4 --- Controlled centre pilot** - Confirm centre configuration,
staff accounts, QR links, noticeboard and support contacts. - Monitor
system health and aggregate usage, not individual youth behaviour. -
Review moderation workload, confusing wording and access issues.

**Step 5 --- Pilot review** - Review defects, staff feedback,
accessibility issues and aggregate outcomes. - Fix release-blocking
issues before expanding to additional centres.

## 18. Test execution record template

Copy this table for each test run.

  Field                                      Record
  ------------------------------------------ --------
  Test case ID                               
  Requirement ID                             
  Build / version                            
  Environment                                
  Tester                                     
  Date and time                              
  Device / browser                           
  Preconditions                              
  Test steps                                 
  Expected result                            
  Actual result                              
  Status (Pass / Fail / Blocked / Not Run)   
  Evidence reference                         
  Defect ID, if failed                       
  Retest result                              

## 19. Test summary report template

At the end of a test cycle, record:

  Measure                                Result
  -------------------------------------- ------------
  Total test cases                       
  Passed                                 
  Failed                                 
  Blocked                                
  Not run                                
  Critical defects open                  
  High defects open                      
  Medium defects open                    
  Low defects open                       
  Requirements covered                   
  Security review status                 
  Privacy / safeguarding review status   
  Accessibility review status            
  Release recommendation                 Go / No-Go
  Approver and date                      

Do not report a pass percentage without stating the number of tests
executed and the number blocked or not run.

## 20. Definition of QA complete

QA is complete for a release when the planned test suite has been
executed against the identified build; results and evidence are
recorded; critical and high defects are resolved; regression tests pass;
privacy, security, accessibility and safeguarding reviews are complete;
and the release owner has documented a Go / No-Go decision.

**Final reminder:** This document defines the work required to establish
quality. It does not certify that the platform is safe, secure,
accessible or production-ready until the tests have actually been
performed and signed off.
