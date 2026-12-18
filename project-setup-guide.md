# Youth Leadership of the Centre

## Project Setup Guide

**Version:** 1.0\
**Document type:** Implementation setup guide\
**Status:** Practical setup blueprint --- adapt the commands and
configuration to the selected technology stack.

------------------------------------------------------------------------

## 1. Purpose

This guide explains how to prepare a development environment, configure
the application, connect its backend and database, create centre and
staff access, and verify the first working version of Youth Leadership
of the Centre.

The product supports young people to move from participants to
co-creators through six modules:

1.  Idea & Voice Platform
2.  Idea-to-Action Tracker
3.  Space Management
4.  Youth Leadership & Governance
5.  Digital Noticeboard
6.  Staff Admin & Dashboard

It also includes the six agreed additions: Youth Idea Impact Dashboard,
Interactive Voting & Community Polls, Centre Improvement Roadmap, Youth
Leadership Achievement Board, Monthly Youth Voice Report, and Live
Approved-Announcement Updates.

**Important:** This document is a setup plan. It does not mean that an
application, server, database, QR code, MCP server, or production
environment has already been deployed.

## 2. Setup principles

-   Build mobile-first and keep pages lightweight for modest phones and
    unreliable connectivity.
-   Keep each centre's data separated using a centre identifier and
    server-side access checks.
-   Do not require a public account for QR-code contributors.
-   Collect only information needed to operate the service.
-   Allow anonymous submissions without asking for names, phone numbers,
    email addresses, or student IDs.
-   Treat Student / Local Community Member as a self-selected category,
    not a verified identity.
-   Moderate every public submission before publication.
-   Keep safeguarding notes and sensitive staff discussions out of
    public views.
-   Do not rank or score individual young people.
-   Use synthetic data during development and testing.
-   Apply permissions in the backend, not only by hiding buttons in the
    interface.

## 3. Decisions to confirm before installation

The project team should record these decisions before implementation:

  -----------------------------------------------------------------------
  Decision                            Required choice
  ----------------------------------- -----------------------------------
  Frontend                            Web framework and supported
                                      browsers

  Backend                             Application framework and API
                                      approach

  Database                            Relational database and hosting

  Hosting                             Approved cloud or organisational
                                      hosting provider

  Authentication                      Staff and youth-leader sign-in
                                      provider

  QR access                           Centre-specific public URL and QR
                                      generation method

  File storage                        Approved storage for permitted
                                      images/documents

  Notifications                       In-app refresh and any approved
                                      email/SMS/push service

  Languages                           Launch languages and translation
                                      owner

  Voting                              Privacy-preserving voting approach
                                      and its limitations

  Retention                           Retention and deletion schedule for
                                      submissions, logs and records

  Support                             Named operational owner and
                                      safeguarding escalation route
  -----------------------------------------------------------------------

Do not place real passwords, API keys, database credentials, or personal
data in this document or source control.

## 4. Recommended environment structure

Create separate environments so test data cannot accidentally appear in
the live centre system.

  -----------------------------------------------------------------------
  Environment             Purpose                 Data
  ----------------------- ----------------------- -----------------------
  Local development       Individual developer    Synthetic data
                          work                    

  Shared test             Team integration and QA Synthetic data

  Pilot                   Controlled centre pilot Approved pilot data,
                                                  minimum necessary

  Production              Live centre service     Governed operational
                                                  data
  -----------------------------------------------------------------------

Use separate databases, credentials, storage locations, and
authentication configuration for each environment.

## 5. Repository and project structure

A practical starting structure is:

``` text
youth-leadership-centre/
  frontend/
  backend/
  database/
    migrations/
    seeds/
  docs/
  tests/
    unit/
    integration/
    end-to-end/
  infrastructure/
  .env.example
  README.md
```

Keep frontend and backend responsibilities separate. The backend should
own validation, authorisation, workflow rules, centre scoping, and
database writes.

## 6. Local development setup

The exact commands depend on the selected framework. Use this sequence:

1.  Install the supported runtime, package manager, database client, and
    version-control tools.
2.  Clone the approved project repository.
3.  Copy `.env.example` to a local environment file.
4.  Fill in local-only configuration values.
5.  Install frontend and backend dependencies using the repository's
    lockfiles.
6.  Start a local database or approved development database.
7.  Run database migrations.
8.  Load synthetic seed data.
9.  Start the backend API.
10. Start the frontend.
11. Open the local application and complete the smoke tests in Section
    13.

Example environment variable names (placeholders only):

``` dotenv
APP_ENV=development
APP_BASE_URL=http://localhost:3000
API_BASE_URL=http://localhost:8000
DATABASE_URL=REPLACE_WITH_LOCAL_DATABASE_CONNECTION
AUTH_ISSUER=REPLACE_WITH_AUTH_PROVIDER
AUTH_CLIENT_ID=REPLACE_WITH_LOCAL_CLIENT_ID
SESSION_SECRET=REPLACE_WITH_RANDOM_LOCAL_SECRET
FILE_STORAGE_BUCKET=REPLACE_WITH_LOCAL_OR_TEST_BUCKET
```

Never commit a populated `.env` file. Keep secrets in the approved
secret manager in hosted environments.

## 7. Database initialisation

Create and migrate the core entities before building the user journeys:

-   Centres
-   Staff users and roles
-   Youth-leader accounts and roles
-   Submissions and submission categories
-   Moderation decisions
-   Votes and polls
-   Idea status history
-   Progress updates and completion records
-   Activities, events, clubs and peer-learning sessions
-   Shared responsibility rota entries
-   Space-improvement proposals
-   Leadership meetings, agendas, decisions and actions
-   Youth Space Charter versions
-   Noticeboard announcements
-   Aggregate reporting snapshots, if required
-   Audit events

Every centre-owned record should include a centre relationship. Enforce
centre access in backend queries and authorisation policies. Add
database constraints and indexes for common filters such as centre,
status, and creation date.

Use migrations for schema changes. Do not edit production tables
manually as a normal deployment process.

## 8. Configure centre access and QR entry

For each centre:

1.  Create a centre record with a unique, non-guessable public
    identifier.
2.  Configure the centre display name, approved languages, and public
    contact/support information.
3.  Generate a centre-specific public contribution URL.
4.  Create a QR code that points to that URL.
5.  Print and place the QR code where young people and community members
    can access it.
6.  Test the QR code on multiple phones and on a low-bandwidth
    connection.
7.  Confirm that the public route cannot access staff tools or another
    centre's data.

The public contribution route should offer the four submission types:
ideas/suggestions, activity suggestions, feedback, and proposed
changes/space improvements. It should allow the contributor to
self-select Student or Local Community Member and choose anonymous
submission. Do not request direct identifiers for anonymous submissions.

## 9. Configure staff and youth-leader roles

Create staff accounts through an approved invitation or
account-provisioning process. Assign the minimum permissions required.

Suggested permission boundaries:

  -----------------------------------------------------------------------
  Role                                Typical permissions
  ----------------------------------- -----------------------------------
  Centre staff                        Moderate submissions, manage centre
                                      content, activities, events,
                                      governance records and reports

  Youth leader                        Access approved youth-leadership
                                      tasks and permitted planning
                                      records; no safeguarding notes or
                                      staff-only moderation data unless
                                      explicitly authorised

  Public contributor                  Submit content and view approved
                                      public information only

  System administrator                Manage platform configuration and
                                      technical operations; access to
                                      youth content should be limited and
                                      audited
  -----------------------------------------------------------------------

Use role-based access control and centre-level scoping. Require secure
authentication for staff and youth leaders. Apply session expiry, secure
password recovery or the chosen identity provider's equivalent, and
multi-factor authentication where supported and appropriate.

## 10. Configure moderation and idea workflow

Set the five tracker stages in this exact order:

1.  Suggested
2.  Under Discussion
3.  Approved
4.  In Progress
5.  Done

Configure the moderation queue so new submissions are private by
default. Staff should be able to approve, reject, or request changes
where a safe follow-up path exists. Only approved content may appear on
public pages or be eligible for public voting.

A move to **Done** must include a completion update. Keep private staff
notes separate from public progress comments. Record status changes with
timestamps and the authorised role that made the change.

Provide a clear route for sensitive concerns. The public suggestion form
must explain that it is not an emergency or confidential safeguarding
channel.

## 11. Configure activities, governance and noticeboard

Before launch, create the initial centre configuration:

-   Activity and event categories
-   Club categories such as art, reading, games, music and conversation
-   Peer-learning session types
-   Shared responsibility rota categories
-   Youth Leadership Group meeting schedule
-   Meeting agenda and decision templates
-   Youth Space Charter
-   Noticeboard content categories
-   Public support and safeguarding information

Only publish content after the required staff review. Obtain appropriate
consent before using photographs, and avoid identifiable images of young
people unless the required permissions and safeguards are in place.

## 12. Configure the six additional features

  -----------------------------------------------------------------------
  Feature                             Setup requirement
  ----------------------------------- -----------------------------------
  Youth Idea Impact Dashboard         Aggregate counts of submissions,
                                      implemented ideas and completed
                                      improvements

  Interactive Voting & Community      Staff-approved polls, clear closing
  Polls                               dates, privacy-conscious vote
                                      controls and published limitations

  Centre Improvement Roadmap          Reuse approved tracker items and
                                      show upcoming, approved, ongoing
                                      and completed work

  Youth Leadership Achievement Board  Celebrate team contributions; do
                                      not create individual scores or
                                      rankings

  Monthly Youth Voice Report          Summarise aggregate themes,
                                      category counts, poll outcomes,
                                      progressed/completed ideas and
                                      meeting actions

  Live Approved-Announcement Updates  Refresh noticeboard views when
                                      staff publish approved content; do
                                      not expose drafts
  -----------------------------------------------------------------------

Suppress small-group breakdowns where they could reveal an individual's
participation or identity.

## 13. First-run smoke test

Use synthetic accounts and submissions only.

-   [ ] Application loads on a phone-sized screen.
-   [ ] Public centre QR URL opens the correct centre.
-   [ ] Public contributor can submit without creating an account.
-   [ ] Anonymous submission does not ask for direct identifiers.
-   [ ] Category selection is clearly described as self-selected.
-   [ ] New submissions remain hidden until moderation.
-   [ ] Staff can sign in and access only their permitted centre.
-   [ ] Staff can approve and reject submissions.
-   [ ] Only approved ideas appear publicly.
-   [ ] Voting works according to the documented privacy model.
-   [ ] Tracker enforces the five agreed stages.
-   [ ] A Done item requires a completion update.
-   [ ] Activities, clubs, rota and governance records can be managed.
-   [ ] Noticeboard displays only approved content.
-   [ ] Aggregate dashboards do not expose identifiable small groups.
-   [ ] Youth-leader permissions do not expose staff-only or
    safeguarding information.
-   [ ] One centre cannot access another centre's records.
-   [ ] Application remains usable on a slow connection.
-   [ ] Errors do not reveal secrets or sensitive data.

Record the tester, date, environment, result, and any defect for each
failed check.

## 14. Deployment checklist

Before deploying to a pilot or production environment:

-   [ ] Hosting and data location approved by the organisation.
-   [ ] Privacy, safeguarding, consent and retention requirements
    reviewed.
-   [ ] Production secrets stored in an approved secret manager.
-   [ ] HTTPS and secure session settings enabled.
-   [ ] Database backups configured and restoration tested.
-   [ ] Centre-level access controls tested.
-   [ ] Staff and youth-leader permissions reviewed.
-   [ ] Logging excludes passwords, tokens and unnecessary personal
    information.
-   [ ] Monitoring and incident escalation contacts assigned.
-   [ ] Database migrations reviewed and tested.
-   [ ] Accessibility and low-bandwidth checks completed.
-   [ ] Staff training and support materials prepared.
-   [ ] Pilot centre and launch owner confirmed.
-   [ ] Rollback plan documented.

Deploy first to the test environment, complete QA, then run a controlled
pilot before wider rollout.

## 15. Optional MCP integration

MCP is optional and is not required for the public QR contribution flow
or for the core application to operate.

If MCP is adopted:

1.  Deploy an authenticated MCP server separately from the public
    frontend.
2.  Connect it to approved backend service methods, not directly to
    unrestricted database access.
3.  Apply the same role and centre permissions as the application.
4.  Expose only the minimum tools and resources required.
5.  Keep public anonymous contributors away from MCP access.
6.  Log authorised administrative actions without recording unnecessary
    sensitive content.
7.  Test permission failures, cross-centre access prevention, and audit
    trails.

Do not configure a live MCP endpoint or client until the hosting,
authentication, transport, SDK and approved tool list have been
selected.

## 16. Operations and maintenance

Assign named owners for:

-   Application and infrastructure maintenance
-   Staff account provisioning and removal
-   Moderation and safeguarding escalation
-   Centre configuration and QR-code replacement
-   Backups, restoration and incident response
-   Translation and content review
-   Monthly access and audit review
-   Release approval and rollback

Review access regularly, remove accounts when roles change, apply
security updates, test backups, and review aggregate reports for privacy
risks.

## 17. Setup completion record

Complete this record during implementation.

  Item                              Record
  --------------------------------- --------
  Project / release                 
  Environment                       
  Centre(s) configured              
  Frontend technology and version   
  Backend technology and version    
  Database and version              
  Hosting provider / region         
  Authentication provider           
  QR URL tested                     
  Migrations applied                
  Smoke test result                 
  QA approval reference             
  Safeguarding review owner/date    
  Technical owner                   
  Deployment date                   
  Outstanding risks                 

## 18. Open implementation decisions

The following must be confirmed before a production launch:

-   Technology stack and hosting provider
-   Data residency and organisational security requirements
-   Authentication provider and account lifecycle
-   Voting design, abuse prevention and disclosed limitations
-   Data retention and deletion policy
-   Approved languages and translation workflow
-   Image/file upload policy and consent process
-   Safeguarding escalation process and public support wording
-   Notification channels and operating costs
-   Operational ownership, support hours and incident response

------------------------------------------------------------------------

**Document control:** Version 1.0. Update this guide when the technology
stack, security requirements, or approved operating procedures change.
