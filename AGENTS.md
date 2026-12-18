# AGENTS.md

## Working Instructions for AI Coding Agents and Developers

**Project:** Youth Leadership of the Centre\
**Related specification:** `prd.md`\
**Purpose:** Provide consistent implementation rules for anyone
building, testing, reviewing or maintaining this project.

------------------------------------------------------------------------

## 1. Start Here

Before making changes:

1.  Read `prd.md` completely. It is the source of truth for product
    scope and acceptance criteria.
2.  Inspect the existing repository structure, framework, package
    manager, database setup and coding conventions.
3.  Reuse the existing architecture where practical. Do not introduce a
    new framework, database or major dependency without a clear need.
4.  Identify which user role and product module the change affects.
5.  Check the privacy, safeguarding and access-control requirements
    before implementing any feature involving submissions, voting, youth
    information, images or public display.

If an implementation request conflicts with `prd.md`, do not silently
change the product requirements. Explain the conflict and ask for
clarification where it materially affects privacy, safety, permissions
or scope.

## 2. Product Mission

Build a lightweight, accessible and safe digital platform that helps
young people move from programme participants to co-creators of their
centre.

The product must support: - Student and Local Community Member
contributions. - Anonymous ideas, activity suggestions, feedback and
space-change proposals. - Staff moderation before public publication. -
Transparent idea progress and collective decision-making. - Youth
leadership, meetings and shared responsibilities. - Centre activities,
events, clubs and peer-learning sessions. - A public digital noticeboard
showing approved information. - Aggregate reporting that never ranks
individual young people.

Keep the experience welcoming, simple and mobile-first. Avoid making it
feel like a social network, surveillance system or individual
performance-management tool.

## 3. Source of Truth and Scope

-   `prd.md` defines the product requirements, roles, modules, MVP
    phases and acceptance criteria.
-   This file defines implementation and agent behaviour.
-   Do not add out-of-scope features such as payments, direct messaging,
    public personal profiles, individual youth scores or individual
    leaderboards.
-   Do not invent real centre information, real young people, real
    testimonials or real participation statistics.
-   Seed data must be clearly fictional demonstration data.
-   Keep centre-specific names, branding, schedules, language and
    configuration out of hard-coded business logic wherever practical.

## 4. User Roles and Permissions

Implement permissions on the server/API/database layer. Hiding a button
in the interface is not sufficient access control.

### Public contributor

-   Can open the centre's public QR destination without signing in.
-   Can self-select `Student` or `Local Community Member`.
-   Can submit supported contribution types.
-   Can choose anonymous submission.
-   Can view only approved public content and public progress
    information.
-   Can participate in polls or votes according to the configured voting
    rules.
-   Must not access moderation notes, private meeting records, staff
    tools or other contributors' private data.

### Youth leader

-   Must authenticate through the youth-leader access flow.
-   Can access only the governance and coordination capabilities granted
    to their role.
-   May help prepare meeting agendas, record permitted decisions,
    coordinate activities and follow up team responsibilities.
-   Must not automatically receive staff moderation or safeguarding
    permissions.
-   Must not access confidential safeguarding records or private
    submission metadata unless explicitly authorised and necessary.

### Staff administrator / facilitator

-   Must authenticate securely.
-   Can moderate submissions and publish approved content.
-   Can manage activities, events, clubs, peer-learning sessions, rotas,
    meeting records, charter content and noticeboard announcements.
-   Can manage idea stages and responsibility labels.
-   Can view aggregate analytics and reports.
-   Can manage centre configuration and user permissions according to
    their assigned authority.

Use least-privilege access. Separate staff and youth-leader permissions
even if both roles share a sign-in implementation.

## 5. Anonymous Submissions and Contributor Categories

This is a critical product requirement.

### Required behaviour

-   Every public submission flow must offer the self-selected category:
    -   `Student`
    -   `Local Community Member`
-   The category is a self-description for aggregate reporting. It is
    not verified identity.
-   Anonymous submission must not require a name, phone number, email
    address, student ID, account or other direct identifier.
-   Store the anonymous flag and selected category with the submission.
-   Do not infer or claim who submitted an anonymous item.
-   Do not add hidden identity fields or tracking intended to identify
    anonymous contributors.
-   Do not collect IP addresses, device fingerprints, precise location
    or unnecessary analytics identifiers for the purpose of identifying
    anonymous contributors.
-   If limited security logging is necessary, minimise it, restrict
    access, document its purpose and retention, and never use it to
    reverse anonymity.
-   Explain in the interface that anonymous contributors may not receive
    an individual response because no contact details are collected.

### Public display

-   All public submissions must enter the moderation queue.
-   Only approved content can appear in public idea-sharing areas, polls
    or the noticeboard.
-   Never expose internal moderation notes, rejection reasons intended
    only for staff, private meeting notes or sensitive information.
-   Remind contributors not to include personal or sensitive information
    in submission text.
-   Staff must be able to reject unsafe or unsuitable content before
    publication.

### Analytics

-   Aggregate counts may be grouped by the self-selected Student / Local
    Community Member category.
-   Do not display narrow filters or small-group breakdowns that could
    reveal a contributor.
-   Do not describe category totals as verified student or
    community-member counts.

## 6. Voting and Polls

-   Voting must be limited to eligible, approved ideas or staff-created
    polls.
-   Use a privacy-conscious duplicate-vote prevention approach.
-   Do not require names, phone numbers, student IDs or identity
    verification solely to vote.
-   Do not use invasive fingerprinting or covert tracking.
-   Clearly document the chosen mechanism, its limitations and the
    trade-off between anonymous access and repeat-vote resistance.
-   Never claim perfect one-person-one-vote identity verification if the
    system does not verify identity.
-   Validate poll status, eligibility and vote state on the server.
-   Prevent race conditions and repeated submissions as far as the
    chosen design permits.
-   Do not expose individual voting histories publicly.
-   Display aggregate results only according to poll publication
    settings.

## 7. Idea-to-Action Workflow

Use exactly these five stages, in this order:

1.  `Suggested`
2.  `Under Discussion`
3.  `Approved`
4.  `In Progress`
5.  `Done`

Implementation rules: - Keep stage values consistent across database,
API, UI, reports and tests. - Do not create alternative spellings or
duplicate statuses. - Record status changes with timestamps and the
authorised actor. - Support progress comments and responsibility
labels. - Prefer role or team labels in public views; do not expose
personal details unnecessarily. - Keep internal notes separate from
public progress comments. - Require a completion update before an idea
can be marked `Done`. - Preserve a progress history rather than
overwriting all previous status information.

## 8. Safeguarding and Content Safety

-   Treat user-generated content as untrusted input.
-   Validate and safely render all submitted text. Prevent script
    injection, HTML injection and unsafe links.
-   Never render raw user-submitted HTML.
-   Keep moderation and safeguarding notes private and
    access-controlled.
-   Do not build direct messaging between users.
-   Do not create public profiles or individual rankings.
-   Do not publish identifiable photographs or personal stories without
    the appropriate consent and review process.
-   For space before-and-after records, prefer images of the space
    without identifiable people.
-   Provide a staff-facilitated route for concerns that require direct
    support; do not encourage people to publish sensitive personal
    information in a public suggestion box.
-   Do not invent automated safeguarding decisions. Human staff
    moderation remains required before public publication.
-   Avoid language that shames, blames or penalises young people.

## 9. Privacy and Data Minimisation

Collect only data required to operate the platform.

Before adding a field, ask: 1. What product function requires it? 2. Can
the function work without it? 3. Could it identify a young person or
anonymous contributor? 4. Who can access it? 5. How long must it be
retained?

Rules: - Do not add unnecessary personal fields. - Do not put secrets,
credentials or private data in source control. - Do not expose database
service credentials in browser code. - Enforce access controls for every
protected read and write. - Separate public approved records from
private moderation and administration records. - Use aggregate reporting
and suppress potentially identifying small groups. - Define retention
and deletion behaviour for submissions, logs and administrative
records. - Avoid logging submission text or sensitive content in
application logs. - Use secure transport and appropriate database
permissions.

## 10. Technical and UX Principles

### Mobile-first

-   Design for modest smartphones first, then tablet and desktop.
-   Keep public forms short and readable.
-   Make primary actions easy to tap.
-   Avoid heavy animation, large assets and unnecessary client-side
    code.
-   Ensure the QR journey works well on a narrow screen.

### Poor connectivity

-   Keep pages lightweight and minimise network requests.
-   Show loading, success, failure and retry states.
-   Confirm successful submission only after the server/database
    confirms it was saved.
-   Prevent accidental duplicate form submissions caused by repeated
    taps or retries.
-   Where offline submission is not supported, explain the connection
    issue clearly; do not imply that data has been saved.

### Accessibility

-   Use semantic page structure and properly labelled form controls.
-   Support keyboard navigation and visible focus.
-   Provide accessible validation and error messages.
-   Do not rely on colour alone for status.
-   Maintain readable contrast and scalable text.
-   Add meaningful alternative text to informative images.
-   Respect reduced-motion preferences if animation is used.

### Language support

-   Keep interface strings separate from application logic.
-   Avoid hard-coded user-facing text throughout components.
-   Use stable translation keys and provide a default language.
-   Format dates, times and numbers appropriately for the selected
    locale.
-   Do not machine-translate or alter user submissions automatically
    without an explicit product requirement.

## 11. Architecture and Code Quality

-   Follow the repository's established framework and conventions.
-   Prefer small, focused components and modules.
-   Keep presentation, business logic, data access and authorisation
    concerns separated.
-   Centralise role and permission checks rather than duplicating them
    in components.
-   Validate all input at trust boundaries, especially server/API
    endpoints.
-   Use typed schemas or equivalent validation where supported by the
    stack.
-   Handle errors explicitly; do not silently swallow failed database
    operations.
-   Use database transactions or equivalent safeguards for multi-step
    operations such as voting and status changes where appropriate.
-   Add database migrations for schema changes.
-   Avoid unnecessary dependencies and large libraries.
-   Do not commit generated build output, local secrets, real user data
    or temporary files.
-   Keep configuration environment-specific and document required
    environment variables using safe example values.

Do not assume a specific framework, hosting provider or database unless
the repository or project owner has selected one.

## 12. Data Model Guidance

The implementation should support, at minimum, records equivalent to:

-   Centre
-   User account and role
-   Public submission
-   Submission type
-   Contributor category
-   Moderation decision
-   Idea and idea status history
-   Public progress comment
-   Internal moderation note
-   Poll
-   Vote
-   Activity
-   Event
-   Club
-   Peer-learning session
-   Shared-responsibility rota item
-   Space-change proposal
-   Before-and-after improvement record
-   Youth Leadership Group
-   Meeting
-   Meeting agenda item
-   Meeting decision
-   Follow-up action
-   Youth Space Charter and version
-   Noticeboard announcement
-   Monthly report or report snapshot, if required

Use centre-scoped relationships so records from one centre cannot leak
into another. Do not create separate duplicate records for the same idea
in the tracker, improvement roadmap and impact dashboard; derive those
views from shared source records wherever practical.

## 13. Additional Feature Rules

Implement the six selected additions as extensions of the core system:

1.  **Youth Idea Impact Dashboard:** Derive aggregate impact measures
    from submissions, votes, idea stages and completed improvements.
2.  **Interactive Voting and Community Polls:** Reuse the voting and
    poll service; do not create a separate inconsistent voting
    mechanism.
3.  **Interactive Centre Improvement Roadmap:** Reuse space-change
    proposals and idea-tracker records.
4.  **Youth Leadership Achievement Board:** Show team-level
    contributions only. Never rank or score individual young people.
5.  **Monthly Youth Voice Report:** Use aggregated data, broad themes
    and approved meeting outcomes. Do not expose anonymous contributors
    or confidential records.
6.  **Live Approved-Announcement Updates:** Update the noticeboard only
    after an authorised staff member publishes approved content. Provide
    a graceful fallback if live updates are unavailable.

## 14. Testing Requirements

For each meaningful change: - Add or update unit tests for business
rules. - Add integration tests for database and API behaviour. - Add
permission tests for public, youth-leader and staff roles. - Add UI or
end-to-end tests for important user journeys where the repository
supports them. - Run the existing lint, type-check, test and build
commands before reporting completion.

At minimum, test these cases:

### Public contribution

-   QR/public page opens without login.
-   Student category can be selected.
-   Local Community Member category can be selected.
-   Anonymous submission succeeds without personal details.
-   Category is stored as self-selected.
-   Invalid or empty submissions are handled clearly.
-   Failed network/database submissions are not falsely reported as
    successful.

### Moderation

-   New submissions are private by default.
-   Public users cannot access the moderation queue.
-   Youth leaders cannot moderate unless explicitly granted permission.
-   Staff can approve and reject.
-   Rejected or pending submissions never appear publicly.
-   Internal notes are not exposed in public responses.

### Voting

-   Only eligible polls and approved ideas accept votes.
-   Repeat-vote controls work as designed.
-   Concurrent requests do not incorrectly inflate counts.
-   No individual vote history is exposed publicly.
-   The UI accurately explains the privacy limitations of anonymous
    voting.

### Tracker

-   Only the five specified stages are available.
-   Status history is retained.
-   Responsibility labels and progress comments are permission-checked.
-   `Done` requires a completion update.

### Governance and administration

-   Youth leaders can access only permitted governance functions.
-   Staff-only actions are protected.
-   Meeting records and follow-up actions persist.
-   Activities, events, clubs, rotas and charter changes persist.
-   Noticeboard content is published only after approval.

### Privacy and multi-centre separation

-   Anonymous records contain no direct identity fields.
-   Public APIs do not expose private metadata.
-   Users from one centre cannot access another centre's restricted
    records.
-   Analytics use aggregate data and avoid identifying small groups.

## 15. Working Method for Agents

For each assigned task:

1.  Restate the task briefly and identify the affected PRD requirements.
2.  Inspect relevant existing files before editing.
3.  Make the smallest coherent change that fulfils the task.
4.  Preserve existing working behaviour unless the task explicitly
    changes it.
5.  Add or update tests.
6.  Run relevant checks.
7.  Review the diff for accidental scope changes, secrets, personal data
    and accessibility issues.
8.  Update documentation or setup instructions if behaviour or
    configuration changes.
9.  Report:
    -   What changed.
    -   Important files changed.
    -   Tests and checks run, including failures.
    -   Any assumptions, limitations or follow-up work.

Do not claim a feature is complete if it is only a static mock-up.
Clearly distinguish: - UI demonstration. - Front-end interaction. -
Backend/API implementation. - Persistent database behaviour. -
Production-ready authentication and deployment.

## 16. Definition of Done

A task is complete only when: - It meets the relevant PRD requirement. -
It respects role permissions and privacy rules. - It handles loading,
empty, success and error states where applicable. - It works on a
mobile-sized viewport. - It does not publish unmoderated content. -
Relevant tests pass, or any failures are clearly reported. - No secrets
or real youth data have been introduced. - Documentation is updated
where necessary. - The final report accurately describes what is
implemented and what remains simulated.

------------------------------------------------------------------------

## 17. Non-Negotiable Project Principles

1.  **Youth ownership:** Young people must have meaningful ways to
    contribute and influence the centre.
2.  **Staff facilitation:** Staff support moderation, inclusion and
    safeguarding; they do not erase youth voice.
3.  **Privacy by design:** Do not collect information merely because it
    might be useful later.
4.  **Anonymous means anonymous:** Do not secretly identify anonymous
    contributors.
5.  **Moderation before publication:** Pending and rejected submissions
    remain private.
6.  **Collective recognition:** Celebrate teams and shared
    contributions, never rank individual young people.
7.  **Visible follow-through:** Ideas should have clear statuses,
    responsibility and progress updates.
8.  **Accessible by default:** Prioritise modest phones, low bandwidth
    and clear language.
9.  **Centre adaptability:** Support local configuration and additional
    languages.
10. **Honest implementation status:** Never describe a mock-up as a
    working backend or production system.
