# Youth Leadership of the Centre

**From Participants to Co-Creators**

A youth-centred digital platform concept for Dream a Dream's Thriving
Centres. The platform is designed to help young people and local
community members share ideas, influence decisions, organise activities
and take shared responsibility for their centre.

> **Project status:** Product specification and planning. The actual
> technology stack, deployment environment and implementation status
> should be documented once selected and built.

------------------------------------------------------------------------

## About the Project

Youth Leadership of the Centre aims to make youth ownership visible and
practical. It gives young people ways to contribute ideas, participate
in community decisions, help organise centre activities and follow the
progress of improvements.

Staff act as facilitators who support moderation, inclusion,
safeguarding and operations. The platform should make it clear how
contributions are considered and what happens next.

### Core outcome

Every young person should be able to contribute an idea, participate in
decisions, take shared responsibility and see the difference their voice
makes in their centre.

------------------------------------------------------------------------

## Main Features

The product is organised around six core modules.

### 1. Idea & Voice Platform

-   Public entry through a centre QR code; public contributors do not
    need an account.
-   Submission types: ideas and suggestions, activities and events,
    feedback, and proposed centre or space changes.
-   Contributor self-selection: **Student** or **Local Community
    Member**.
-   Anonymous submission option.
-   Staff moderation before anything is published publicly.
-   Voting on approved ideas and interactive community polls.
-   Aggregate reporting by contributor category without attempting to
    verify identity.

### 2. Idea-to-Action Tracker

Ideas move through exactly five stages:

1.  Suggested
2.  Under Discussion
3.  Approved
4.  In Progress
5.  Done

The tracker supports progress updates, responsibility labels, dates,
decisions and status history.

### 3. Space Management

-   Centre activities and events calendar.
-   Configurable interest-based clubs.
-   Peer-learning sessions.
-   Shared-responsibility rota.
-   Space-change proposals.
-   Before-and-after records of centre improvements.

### 4. Youth Leadership & Governance

-   Youth Leadership Group support.
-   Meeting agendas, records, decisions and follow-up actions.
-   Youth Space Charter developed jointly by young people and staff.
-   Proposals for changes to the centre environment.
-   Restricted access for sensitive or safeguarding-related information.

### 5. Digital Noticeboard

A responsive noticeboard for centre screens, phones and desktop devices.
It can display approved announcements, upcoming activities, clubs,
events, completed improvements and information about upcoming meetings.

Only approved content should be published. Staff manage publishing,
scheduling and removal.

### 6. Staff Admin & Youth Leader Dashboard

-   Secure staff and youth-leader access.
-   Role-based permissions.
-   Moderation and centre administration tools.
-   Youth-leader workspace for meetings, activities and shared
    responsibilities.
-   Aggregate participation and impact reporting.

------------------------------------------------------------------------

## Additional Project Features

The platform also includes six selected features that build on the core
modules:

1.  **Youth Idea Impact Dashboard** --- aggregate view of ideas
    received, ideas implemented, improvements completed and voting
    participation.
2.  **Interactive Voting & Community Polls** --- centre-related polls
    and privacy-conscious voting.
3.  **Interactive Centre Improvement Roadmap** --- upcoming, approved,
    ongoing and completed improvements.
4.  **Youth Leadership Achievement Board** --- celebrates team-level
    contributions without ranking individuals.
5.  **Monthly Youth Voice Report** --- summarises contribution trends,
    poll outcomes, progress and approved meeting follow-ups.
6.  **Live Approved-Announcement Updates** --- refreshes the noticeboard
    when authorised staff publish approved content.

------------------------------------------------------------------------

## User Roles

  -----------------------------------------------------------------------
  Role                                Main access
  ----------------------------------- -----------------------------------
  Public contributor                  Submit ideas and feedback, view
                                      approved public content and
                                      participate in eligible polls

  Youth leader                        Access permitted governance,
                                      meeting, activity and
                                      responsibility tools

  Staff facilitator / administrator   Moderate submissions, manage centre
                                      content and settings, and view
                                      aggregate reports
  -----------------------------------------------------------------------

Permissions must be enforced by the backend or API, not only by hiding
interface controls.

------------------------------------------------------------------------

## Privacy, Safeguarding & Moderation

These are essential product requirements.

-   Public contributors do not need accounts to submit ideas.
-   Contributors select either **Student** or **Local Community
    Member**. This is self-selected and is not identity verification.
-   Anonymous submissions must not require names, phone numbers, email
    addresses, student IDs or other direct identifiers.
-   Do not use covert tracking, device fingerprinting or unnecessary
    data collection to identify anonymous contributors.
-   All public submissions enter a moderation queue.
-   Only approved content may appear in public areas or on the
    noticeboard.
-   Keep internal moderation notes and sensitive governance records
    restricted.
-   Do not create public personal profiles, direct messaging or
    individual performance rankings.
-   Use aggregate analytics and avoid small-group breakdowns that could
    identify a person.
-   Publish photographs of young people only through an appropriate
    consent and review process. Prefer images of spaces without
    identifiable people.
-   Provide a staff-supported route for concerns that require direct
    help; do not ask contributors to post sensitive personal information
    in a public suggestion box.

------------------------------------------------------------------------

## Experience and Accessibility Principles

The platform should be:

-   **Mobile-first:** designed for modest smartphones before desktop.
-   **Lightweight:** usable with limited or intermittent internet
    connectivity.
-   **Accessible:** keyboard-friendly, screen-reader-compatible, with
    readable contrast and scalable text.
-   **Language-ready:** interface text kept separate from application
    logic so additional local languages can be added.
-   **Centre-configurable:** reusable across centres with
    centre-separated data and settings.
-   **Clear and welcoming:** simple forms, understandable status labels
    and useful confirmation/error messages.

------------------------------------------------------------------------

## Project Documentation

The main planning documents are:

  -----------------------------------------------------------------------
  File                                Purpose
  ----------------------------------- -----------------------------------
  `README.md`                         Project overview, features and
                                      getting-started information

  `prd.md`                            Product Requirements Document:
                                      scope, requirements, user journeys
                                      and acceptance criteria

  `AGENTS.md`                         Instructions and implementation
                                      principles for AI coding agents and
                                      developers
  -----------------------------------------------------------------------

Read `prd.md` before implementing product features. Follow `AGENTS.md`
when using AI coding agents or contributing code.

------------------------------------------------------------------------

## Getting Started

### Current planning stage

This repository's product concept and requirements are documented in the
files above. A runnable application setup is not specified here yet.

### Once the technology stack is configured

Update this section with the actual project-specific instructions:

1.  Install the required runtime and package manager.
2.  Install project dependencies.
3.  Configure environment variables using a documented example file.
4.  Configure the database and apply migrations.
5.  Start the development server.
6.  Run tests, linting and type checks.

**Do not copy generic commands into this section as if they are
verified.** Add the exact commands after the framework, package manager,
database and scripts have been selected and tested.

### Configuration and secrets

-   Document required environment variable names in an example file such
    as `.env.example`.
-   Never commit real passwords, API keys, database credentials, tokens
    or private user data.
-   Keep production credentials outside source control.
-   Document database setup, migrations and deployment steps when they
    exist.

------------------------------------------------------------------------

## Development Principles

Contributors and coding agents should:

1.  Read the PRD before making product changes.
2.  Preserve the six core modules and agreed product scope.
3.  Enforce permissions on the server side.
4.  Keep anonymous submissions anonymous.
5.  Require moderation before public publication.
6.  Keep the idea tracker to its five agreed stages.
7.  Use shared source records for dashboards and roadmaps rather than
    duplicating data.
8.  Test public, youth-leader and staff permissions.
9.  Test mobile layouts, accessibility and error states.
10. Report clearly what is implemented, what is simulated and what
    remains incomplete.

See [`AGENTS.md`](AGENTS.md) for the full working rules.

------------------------------------------------------------------------

## Scope Boundaries

The project does not include:

-   Payments or financial transactions.
-   Direct messaging between users.
-   Public personal profiles.
-   Individual youth scores, rankings or leaderboards.
-   Unmoderated public posting.
-   Identity verification for anonymous contributors.

Any proposed change to these boundaries should be reviewed against the
PRD's youth ownership, privacy and safeguarding principles.

------------------------------------------------------------------------

## Success Measures

The platform should help the centre understand, in aggregate:

-   How many ideas and suggestions are received.
-   How many ideas progress through the tracker and are completed.
-   Participation in eligible polls and community decisions.
-   Contributions from the self-selected Student and Local Community
    Member categories.
-   Activities, events, clubs and peer-learning sessions organised.
-   Improvements made to the centre.
-   Youth leadership meetings, decisions and follow-up actions.

These measures are intended to assess collective participation and
centre-level progress---not to score or rank individual young people.

------------------------------------------------------------------------

## Guiding Principle

**From Participants to Co-Creators.**

The platform succeeds when young people have meaningful influence,
shared responsibility and a visible role in shaping the centre they
belong to.
