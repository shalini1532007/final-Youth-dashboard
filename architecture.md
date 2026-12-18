# System Architecture Document

## Youth Leadership of the Centre

**Document type:** System Architecture\
**Version:** 1.0\
**Status:** Proposed architecture\
**Related document:** `prd.md`\
**Architecture principle:** Lightweight, privacy-conscious, modular and
reusable across centres

------------------------------------------------------------------------

## 1. Purpose

This document describes the proposed technical architecture for the
Youth Leadership of the Centre platform. It explains the main
application layers, modules, data flows, access boundaries, database
responsibilities, security controls and deployment approach.

The architecture supports the PRD's six core modules:

1.  Idea & Voice Platform
2.  Idea-to-Action Tracker
3.  Space Management
4.  Youth Leadership & Governance
5.  Digital Noticeboard
6.  Staff Admin & Dashboard

It also supports the six selected additional features:

-   Youth Idea Impact Dashboard
-   Interactive Voting & Community Polls
-   Interactive Centre Improvement Roadmap
-   Youth Leadership Achievement Board
-   Monthly Youth Voice Report
-   Live Approved-Announcement Updates

------------------------------------------------------------------------

## 2. Architecture Goals

The system must:

-   Work well on modest smartphones and slower connections.
-   Allow public QR-based submissions without requiring an account.
-   Separate Student and Local Community Member submissions using a
    self-selected category.
-   Preserve anonymity without collecting unnecessary identity
    information.
-   Ensure all public submissions are moderated before publication.
-   Provide separate, permission-controlled staff and youth-leader
    experiences.
-   Persist records in a real database.
-   Keep centre data logically separated so the platform can be reused
    by other centres.
-   Keep interface language separate from application logic.
-   Avoid unnecessary infrastructure and operating complexity for the
    initial pilot.

------------------------------------------------------------------------

## 3. Recommended Technology Stack

The proposed stack is suitable for a small web application that can grow
beyond a prototype.

  -----------------------------------------------------------------------
  Layer                   Recommended technology  Responsibility
  ----------------------- ----------------------- -----------------------
  Frontend                React with Vite         Responsive public,
                                                  staff and youth-leader
                                                  interfaces

  Language                TypeScript              Safer application code
                                                  and clearer data
                                                  contracts

  Styling                 CSS modules or a small  Lightweight responsive
                          utility CSS system      design

  Backend                 Supabase                Managed database,
                                                  authentication and
                                                  server-side functions

  Database                PostgreSQL through      Persistent relational
                          Supabase                data

  Authentication          Supabase Auth           Staff and youth-leader
                                                  sign-in

  Access control          PostgreSQL Row Level    Enforce permissions at
                          Security (RLS)          the data layer

  Server-side logic       Supabase Edge Functions Moderation actions,
                          or trusted server       voting checks and
                          endpoints               protected operations

  Hosting                 Static web hosting such Frontend delivery over
                          as Vercel or Netlify    HTTPS

  QR code                 Generated               Opens the public centre
                          centre-specific URL     page
                          encoded as a QR code    

  Reports                 Server-side queries and Aggregate reporting
                          downloadable CSV/PDF in 
                          a later phase           
  -----------------------------------------------------------------------

### Why this stack?

-   React supports reusable components for the six modules.
-   Vite produces a lightweight frontend build.
-   TypeScript helps prevent common data and state errors.
-   Supabase provides PostgreSQL, authentication and access policies
    without requiring the team to maintain its own database server.
-   The application can begin with one pilot centre and later support
    multiple centres using a `centre_id` on centre-owned records.

The frontend must never contain a database service-role key or other
privileged secret.

------------------------------------------------------------------------

## 4. High-Level System Architecture

``` text
                    USERS
                      |
        +-------------+----------------+
        |             |                |
   Public visitors  Youth leaders   Staff/Admin
   QR / no login     Secure login    Secure login
        |             |                |
        +-------------+----------------+
                      |
                HTTPS Web App
                      |
             React + Vite Frontend
                      |
              Application Services
                      |
        +-------------+----------------------+
        |             |                      |
   Public services  Authenticated       Reporting and
   - Submit idea    services             noticeboard reads
   - Give feedback  - Manage ideas
   - View approved  - Meetings
   - Vote           - Activities
                    - Clubs and rota
                    - Charter
        |             |
        +-------------+----------------------+
                      |
             Trusted Server Functions
       - Validate public submissions
       - Apply moderation decisions
       - Enforce poll voting rules
       - Publish approved content
       - Create report snapshots if needed
                      |
              PostgreSQL Database
              + Supabase Auth
                      |
          Centre-scoped data and policies
```

The browser is an untrusted environment. Any operation that changes
protected records or makes a moderation, publishing or voting decision
must be validated by trusted server-side logic and database permissions.

------------------------------------------------------------------------

## 5. Application Layers

### 5.1 Presentation layer

The presentation layer contains the user interfaces.

**Public interface** - QR landing page. - Student / Local Community
Member selection. - Idea, activity, feedback and space-change submission
forms. - Anonymous submission option. - Approved idea-sharing page. -
Voting and community polls. - Public idea progress. - Activities, clubs
and noticeboard.

**Youth-leader interface** - Youth leadership overview. - Meeting
agendas and records. - Decisions and follow-up actions. - Activity and
club coordination. - Shared-responsibility rota. - Approved improvement
proposals. - Youth Space Charter.

**Staff interface** - Staff dashboard. - Moderation queue. - Idea
tracker management. - Poll and voting management. - Activities, events,
clubs and peer-learning management. - Rota management. - Meeting and
charter management. - Noticeboard publishing. - Reports and centre
settings.

The interface must hide actions a role cannot use, but hiding a button
is not a security control. The backend and database must enforce the
same permissions.

### 5.2 Application/service layer

This layer contains reusable application rules and workflows.

Suggested service boundaries:

-   `SubmissionService`
-   `ModerationService`
-   `IdeaTrackingService`
-   `VotingService`
-   `ActivityService`
-   `ClubService`
-   `RotaService`
-   `GovernanceService`
-   `CharterService`
-   `NoticeboardService`
-   `AnalyticsService`
-   `CentreConfigurationService`

Each service should validate input, apply business rules and call the
appropriate trusted backend operation.

### 5.3 Data layer

PostgreSQL stores the platform's persistent records. Tables should use
primary keys, foreign keys, timestamps and centre ownership fields where
appropriate.

Row Level Security should restrict which records can be read or changed
by public visitors, youth leaders and staff.

### 5.4 Language layer

All visible interface text should be kept in separate translation
resources rather than embedded throughout components.

Example:

``` text
src/
  locales/
    en/
      common.json
      public.json
      staff.json
      youth-leader.json
    kn/
      common.json
      public.json
      staff.json
      youth-leader.json
```

English can be the initial language. Kannada or other local languages
can be added by supplying translation files, without changing core
application logic.

------------------------------------------------------------------------

## 6. Main Module Architecture

### 6.1 Idea & Voice Platform

**Input:** Public visitor using a centre QR code or link.

**Flow:** 1. Resolve the centre from the centre-specific URL. 2. Ask the
contributor to select Student or Local Community Member. 3. Ask for a
submission type: idea, activity, feedback or space-change proposal. 4.
Collect the text and optional permitted attachment. 5. Offer anonymous
submission. 6. Validate and save the submission as `pending_review`. 7.
Show a receipt message only after the database confirms success.

The contributor category is self-selected and must not be described as
verified identity.

All public submissions enter the moderation queue. No submission is
publicly visible by default.

### 6.2 Moderation

Moderation is a protected staff workflow.

**Flow:** 1. Staff signs in. 2. Staff opens pending submissions for
their centre. 3. Staff reviews content and category. 4. Staff approves
or rejects the submission, or requests changes if a safe follow-up
method exists. 5. The moderation decision and staff account are
recorded. 6. Only approved content is made available to public read
services.

Internal moderation notes must be stored separately from public content
and must never be included in public API responses.

### 6.3 Idea-to-Action Tracker

The tracker uses one idea record and a separate status-history record.

Allowed statuses, in order:

1.  `suggested`
2.  `under_discussion`
3.  `approved`
4.  `in_progress`
5.  `done`

The system should record each transition, timestamp, responsible
role/team and progress comment. The interface can show the history as a
timeline.

A public tracker response must contain only approved, publishable
information.

### 6.4 Voting and community polls

Polls and idea votes use a shared voting service.

A vote request must be validated on the server: - The poll is open. -
The option belongs to the poll. - The poll is published and eligible for
public voting. - The ballot token has not already been used for that
poll. - The vote is recorded atomically to prevent race-condition
duplicates.

**Privacy-conscious duplicate-vote approach:** - Generate a random,
high-entropy ballot token in the browser for a poll. - Store the token
locally for the poll so the same browser can reuse it. - Send the token
to a trusted server function. - Store only a cryptographic hash of the
token, scoped to the poll, with the vote record. - Do not use names,
phone numbers, student IDs, IP addresses or device fingerprints as voter
identity.

**Important limitation:** Anonymous voting without accounts or identity
checks cannot guarantee one vote per real person. A person may clear
browser storage or use another device. The product must describe this as
a privacy-conscious repeat-vote deterrent, not perfect identity-level
prevention. Polls with higher assurance needs require a separately
approved, proportionate approach and a safeguarding/privacy review.

### 6.5 Space Management

The module uses shared records for: - Activities and events. - Clubs. -
Peer-learning sessions. - Shared-responsibility rota items. -
Space-change proposals. - Before-and-after improvement records.

Events and activities marked for public display can be read by the
noticeboard. Rota details should be shared carefully and should not
expose unnecessary personal details about young people.

### 6.6 Youth Leadership & Governance

The module stores: - Youth Leadership Group description and structure. -
Meeting schedules. - Agendas. - Discussion summaries. - Decisions. -
Follow-up actions. - Youth Space Charter versions. - Change the Space
proposals.

Sensitive safeguarding discussions must not be stored in ordinary public
meeting summaries. Publicly shared meeting records must be reviewed and
approved for publication.

### 6.7 Digital Noticeboard

The noticeboard is a read-only public view of content explicitly
approved for publication.

It can display: - Approved announcements. - Approved suggestions and
progress updates. - Upcoming events and activities. - Club and
peer-learning schedules. - Completed activities and improvements. - The
next public monthly youth meeting.

Live updates can use Supabase Realtime or periodic refresh. For a
poor-connection environment, the page should also support manual refresh
and show the time of its last successful update.

### 6.8 Staff Admin & Dashboard

The staff dashboard uses centre-scoped queries and protected actions.

It provides: - Moderation queue. - Content management. - Status and
responsibility updates. - Poll creation and closure. - Meeting and
governance administration. - Noticeboard publishing. - Aggregate
participation and impact reports. - Centre configuration and role
management.

### 6.9 Youth Leader Dashboard

The youth-leader dashboard provides only the permissions granted to the
youth-leader role. It focuses on meetings, agreed actions, clubs,
activities, rota coordination and approved improvement work. Staff-only
moderation and safeguarding functions remain restricted to staff.

------------------------------------------------------------------------

## 7. Database Architecture

The following is a logical data model. Exact columns, constraints and
indexes should be finalised in `database.md`.

### 7.1 Centre and access tables

  -----------------------------------------------------------------------
  Table                               Purpose
  ----------------------------------- -----------------------------------
  `centres`                           Centre name, slug, settings and
                                      language defaults

  `profiles`                          Authenticated staff and
                                      youth-leader profile linked to Auth

  `centre_memberships`                User's centre and assigned role
  -----------------------------------------------------------------------

Roles should include at least `staff_admin` and `youth_leader`. Public
contributors do not need a profile.

### 7.2 Idea and voice tables

  Table                   Purpose
  ----------------------- -------------------------------------------------
  `submissions`           Ideas, activities, feedback and space proposals
  `moderation_actions`    Staff decisions and restricted internal notes
  `ideas`                 Approved submissions promoted to tracked ideas
  `idea_status_history`   Five-stage status transition history
  `idea_comments`         Progress updates and comments
  `polls`                 Poll question, dates and publication settings
  `poll_options`          Available poll choices
  `votes`                 Vote records and poll-scoped token hashes

A submission should store: - `centre_id` - `submission_type` -
`contributor_category` (`student` or `local_community_member`) -
`is_anonymous` - `content` - `moderation_status` - `created_at`

Do not add mandatory name, email, phone number or student-ID columns to
anonymous submission records.

### 7.3 Space management tables

  Table                      Purpose
  -------------------------- --------------------------------------------
  `activities`               Activities and events
  `clubs`                    Interest-based clubs
  `peer_learning_sessions`   Peer-learning schedules
  `responsibility_rota`      Shared tasks and team/role assignments
  `space_change_proposals`   Proposed physical or creative changes
  `space_improvements`       Approved and completed improvement records
  `improvement_media`        Optional before-and-after media references

### 7.4 Governance tables

  -----------------------------------------------------------------------
  Table                               Purpose
  ----------------------------------- -----------------------------------
  `youth_meetings`                    Meeting date and basic details

  `meeting_agenda_items`              Agenda topics

  `meeting_discussions`               Suitable, non-confidential
                                      discussion summaries

  `meeting_decisions`                 Decisions recorded

  `follow_up_actions`                 Assigned actions and progress

  `charter_versions`                  Youth Space Charter content and
                                      version history
  -----------------------------------------------------------------------

### 7.5 Noticeboard and reporting tables

  Table                   Purpose
  ----------------------- ---------------------------------------------
  `announcements`         Approved centre announcements
  `publication_records`   Publication state and timing
  `report_snapshots`      Optional monthly aggregate report snapshots

Most reporting should be calculated from source records. Snapshots can
be stored when a monthly report is finalised.

### 7.6 Centre isolation

Every centre-owned record must be linked to a `centre_id`, either
directly or through a parent record. Queries and policies must ensure
one centre cannot access another centre's records unless a specifically
authorised organisation-level role is introduced later.

------------------------------------------------------------------------

## 8. Data Flow and Trust Boundaries

### Public submission flow

``` text
QR code
  |
Centre public page
  |
Select Student / Local Community Member
  |
Select submission type and anonymous option
  |
Submit form
  |
Trusted submission endpoint
  |
Validate and save as pending_review
  |
Staff moderation queue
  |
Approve or reject
  |
Approved public content service
  |
Idea sharing / tracker / noticeboard
```

### Staff moderation flow

``` text
Staff sign-in
  |
Role and centre membership check
  |
Moderation queue
  |
Review submission
  |
Approve / Reject / Request changes
  |
Record moderation action
  |
If approved: publish eligible content
  |
Update public views and analytics
```

### Voting flow

``` text
Public poll page
  |
Create or retrieve poll-scoped random ballot token
  |
Submit selected option and token
  |
Trusted voting endpoint
  |
Validate poll and option
  |
Hash token and check prior use
  |
Record vote atomically
  |
Return confirmation and permitted aggregate results
```

------------------------------------------------------------------------

## 9. Authentication and Authorisation

### Public contributors

-   No account required for public submissions.
-   Can read only public, approved content.
-   Can submit through a restricted public endpoint.
-   Can vote through the controlled voting endpoint.

### Youth leaders

-   Authenticate through Supabase Auth.
-   Must have an active youth-leader membership for the relevant centre.
-   Can access permitted governance and coordination features.
-   Cannot access staff-only moderation notes or administrative settings
    unless separately authorised.

### Staff

-   Authenticate through Supabase Auth.
-   Must have an active staff membership for the relevant centre.
-   Can moderate, manage centre content and access permitted reports.
-   Sensitive administrative actions must be logged.

### Enforcement

-   Enforce permissions in database policies and trusted server
    functions.
-   Never rely only on frontend route guards.
-   Deny access by default.
-   Validate centre membership for every protected operation.
-   Do not expose privileged database credentials to the browser.

------------------------------------------------------------------------

## 10. Privacy and Safeguarding Architecture

1.  Collect only information needed to run the platform.
2.  Store Student / Local Community Member as a self-selected category,
    not verified identity.
3.  Anonymous submissions must not require direct identifiers.
4.  Do not use IP addresses, device fingerprints or hidden tracking to
    infer contributor identity or enforce voting.
5.  Keep moderation notes and safeguarding records private and
    access-restricted.
6.  Only approved content can be publicly read.
7.  Use aggregate reports and suppress small groups where counts could
    identify contributors.
8.  Do not build public individual profiles, personal scores or
    individual rankings.
9.  Use consent and safeguarding review before publishing identifiable
    photos.
10. Define retention and deletion policies before pilot deployment.
11. Explain that an anonymous submission cannot receive an individual
    response unless the contributor voluntarily provides a separate safe
    contact route.
12. Avoid collecting sensitive disclosures through the ordinary
    suggestion form; show a safe route to contact centre staff for
    urgent or personal concerns.

------------------------------------------------------------------------

## 11. Poor-Connectivity and Mobile Strategy

-   Use a responsive, mobile-first layout.
-   Keep public pages text-first and limit large images.
-   Load only the module needed for the current page.
-   Compress and resize uploaded images.
-   Cache safe static assets and language files.
-   Show clear loading, saved, failed and retry states.
-   Do not claim a submission is saved until the server confirms it.
-   Avoid storing sensitive submissions in browser local storage for
    offline submission.
-   Provide manual noticeboard refresh and last-updated information.
-   Consider a progressive web app only after the core web app is stable
    and privacy implications are reviewed.

------------------------------------------------------------------------

## 12. Multi-Centre Architecture

Use one application deployment with centre-scoped data.

Each centre should have: - A unique centre identifier. - A public URL or
route. - Its own QR code. - Centre-specific name, branding and contact
information. - Centre-specific activities, clubs, announcements and
charter. - Separate staff and youth-leader memberships. - Isolated
submissions, votes, ideas and reports.

Example URL structure:

``` text
https://example.org/c/centre-a
https://example.org/c/centre-b
```

The example domain is illustrative and must be replaced during
deployment.

A new centre should be onboarded through configuration and membership
setup, not by copying and modifying application source code.

------------------------------------------------------------------------

## 13. Suggested Project Structure

``` text
youth-leadership-centre/
|
|-- public/
|   |-- icons/
|   |-- images/
|
|-- src/
|   |-- app/
|   |   |-- routes/
|   |   |-- providers/
|   |
|   |-- components/
|   |   |-- common/
|   |   |-- forms/
|   |   |-- layout/
|   |
|   |-- features/
|   |   |-- public-voice/
|   |   |-- moderation/
|   |   |-- idea-tracker/
|   |   |-- voting/
|   |   |-- activities/
|   |   |-- clubs/
|   |   |-- rota/
|   |   |-- governance/
|   |   |-- charter/
|   |   |-- space-changes/
|   |   |-- noticeboard/
|   |   |-- analytics/
|   |
|   |-- services/
|   |-- hooks/
|   |-- types/
|   |-- utils/
|   |-- locales/
|   |-- styles/
|   |
|-- supabase/
|   |-- migrations/
|   |-- functions/
|   |
|-- tests/
|   |-- unit/
|   |-- integration/
|   |-- end-to-end/
|
|-- .env.example
|-- package.json
|-- README.md
```

This is a recommended structure, not a requirement to create every
folder on the first day. Build modules incrementally.

------------------------------------------------------------------------

## 14. Deployment Architecture

Proposed deployment:

1.  Build and test the React/Vite application.
2.  Deploy the frontend to a static hosting provider over HTTPS.
3.  Create a Supabase project for PostgreSQL and authentication.
4.  Apply reviewed database migrations.
5.  Configure RLS policies and trusted server functions.
6.  Configure environment variables using the hosting provider's secret
    settings.
7.  Create the first centre record and staff membership.
8.  Generate the centre's public QR code.
9.  Test public submission, moderation, voting, role permissions and
    noticeboard publication.
10. Pilot with fictional data before any real youth data is introduced.

Separate development, test and production environments should be used
when the project moves beyond a classroom demonstration.

------------------------------------------------------------------------

## 15. Testing Strategy

### Functional tests

-   Submit each of the four submission types.
-   Select both contributor categories.
-   Submit anonymously.
-   Confirm all submissions enter moderation.
-   Confirm rejected or pending content is not public.
-   Confirm approved content can be published.
-   Test all five idea statuses and history.
-   Test poll creation, closing and vote handling.
-   Test activity, club, rota and meeting management.
-   Test noticeboard updates and reports.

### Security and privacy tests

-   Confirm public visitors cannot read pending submissions or
    moderation notes.
-   Confirm youth leaders cannot access staff-only functions.
-   Confirm one centre cannot access another centre's data.
-   Confirm anonymous submissions contain no direct identifiers.
-   Confirm privileged keys are not present in frontend code.
-   Test repeated voting with the same ballot token.
-   Verify the UI does not claim anonymous voting is perfectly
    one-person-one-vote.

### Usability and performance tests

-   Test on a modest Android phone.
-   Test narrow screen sizes.
-   Test keyboard and screen-reader basics.
-   Test slow and interrupted connections.
-   Verify forms give clear save and retry feedback.
-   Check page weight and image sizes.

------------------------------------------------------------------------

## 16. Implementation Sequence

Recommended order:

1.  Set up the application repository and frontend.
2.  Create centre configuration and database foundation.
3.  Configure staff and youth-leader authentication and permissions.
4.  Build the QR-based public submission page.
5.  Build the staff moderation queue.
6.  Build approved content publishing.
7.  Build the Idea-to-Action Tracker.
8.  Build voting and polls with documented privacy controls.
9.  Build activities, events, clubs and peer-learning.
10. Build shared-responsibility rota.
11. Build Youth Leadership & Governance.
12. Build the Youth Space Charter and space-change records.
13. Build the digital noticeboard.
14. Build dashboards, impact metrics and monthly reports.
15. Add multi-language resources and centre onboarding.
16. Complete security, accessibility and pilot testing.

------------------------------------------------------------------------

## 17. Architecture Decisions and Trade-offs

  -----------------------------------------------------------------------
  Decision                Reason                  Trade-off
  ----------------------- ----------------------- -----------------------
  React + Vite            Component-based and     Requires JavaScript
                          suitable for a          tooling
                          responsive web app      

  Supabase/PostgreSQL     Persistent relational   Depends on a hosted
                          data, Auth and RLS in   service and correct
                          one managed service     policy configuration

  QR public entry         Low-friction access for QR code must point to a
                          centre visitors         maintained centre URL

  Anonymous submissions   Supports safe           Individual follow-up is
                          participation without   not possible without
                          mandatory identity      voluntary contact
                                                  details

  Self-selected           Enables                 Category accuracy
  contributor category    student/community       cannot be verified
                          aggregate reporting     
                          without identity checks 

  Poll-scoped random      Reduces repeat voting   Cannot guarantee one
  ballot token            without collecting      vote per real person
                          direct identifiers      

  Centre-scoped records   Supports reuse across   Requires consistent
                          centres                 centre-level access
                                                  policies

  Separate translation    Makes local-language    Translation quality
  files                   support easier          must be reviewed by
                                                  local speakers
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 18. Final Architecture Statement

The Youth Leadership of the Centre platform will use a lightweight,
mobile-first web application with a React frontend and a managed
PostgreSQL backend. Public contributors will access centre-specific
pages through QR codes without signing in, while staff and youth leaders
will use authenticated, role-based dashboards.

All public submissions will be stored as pending moderation records.
Only content approved by authorised staff will be made public. The
platform will use centre-scoped database records, server-side validation
and database access policies to protect information and separate
responsibilities.

The architecture is designed to turn youth voice into visible collective
action through transparent idea tracking, voting, shared space
management, youth governance and an actively maintained digital
noticeboard.

**Core architecture principle: Make participation easy, decisions
transparent, responsibilities shared and progress visible.**
