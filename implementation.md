# Youth Ownership of the Centre
## Project Implementation Plan

**Document:** `implementation.md`  
**Version:** 1.0  
**Project type:** Mobile-first digital platform for youth participation and shared centre management  
**Status:** Implementation blueprint  
**Note:** This document describes a recommended implementation. It is not evidence that the application has already been built, deployed, or security-tested.

---

## 1. Purpose

Youth Ownership of the Centre is a lightweight digital platform that helps young people contribute ideas, participate in decisions, coordinate centre activities, and see what happens after they make suggestions.

The platform supports three connected groups:

- **Young people and community members:** submit ideas, share feedback, vote where enabled, and view approved updates.
- **Youth leaders:** help organise activities, review progress, prepare meeting agendas, and follow up on agreed actions.
- **Centre staff:** moderate submissions, manage centre information, support inclusion and safeguarding, and oversee the platform.

The system should be easy to use on modest smartphones, work well on slower connections, and be adaptable for use by other centres.

## 2. Implementation goals

1. Make participation possible through a QR code without requiring a public-user account.
2. Give young people clear ways to submit ideas, activity suggestions, feedback, and space-change proposals.
3. Ensure staff review submissions before they appear publicly.
4. Make the progress of approved ideas visible through five clear stages.
5. Support activities, clubs, events, shared responsibilities, youth leadership meetings, and the Youth Space Charter.
6. Provide a noticeboard and simple aggregate reports.
7. Protect young people's privacy and avoid individual scoring or public ranking.
8. Keep the system maintainable and reusable across centres.

## 3. Recommended technology

The following is a practical proposed stack. Equivalent technologies may be substituted if the development team has a different hosting or institutional requirement.

| Layer | Recommended option | Purpose |
|---|---|---|
| Front end | Next.js with TypeScript | Responsive web application |
| UI styling | Tailwind CSS or an equivalent lightweight system | Consistent mobile-first interface |
| Database | PostgreSQL | Persistent structured data |
| Backend services | Supabase or a secured application API | Database access and staff authentication |
| Authentication | Supabase Auth or equivalent | Staff and youth-leader sign-in |
| File storage | Private object storage | Approved artwork and proposal images |
| Hosting | Vercel or equivalent | Web application hosting |
| Source control | GitHub or equivalent | Version history and collaboration |

**Important:** The browser must never receive database administrator credentials or a service-role secret. All privileged operations must run on a trusted server or through carefully configured database policies.

### 3.1 High-level architecture

```text
Young person / community member
        |
        | Scan centre QR code
        v
Public mobile web pages
        |
        | Submit idea / feedback / activity suggestion
        v
Server-side validation and submission endpoint
        |
        v
PostgreSQL database
        |
        +------ Staff moderation dashboard
        |
        +------ Youth leader dashboard
        |
        +------ Approved public noticeboard
        |
        +------ Aggregate reports and analytics
```

Public pages should only display approved information. Staff-only and youth-leader functions must be protected by authentication and role checks.

## 4. User roles and permissions

| Role | Main permissions |
|---|---|
| Public visitor | View approved public content and submit a contribution |
| Student contributor | Same public permissions; selects Student as contributor category |
| Local community contributor | Same public permissions; selects Local Community Member as contributor category |
| Youth leader | View assigned leadership tools, help manage meeting actions, and update permitted activity information |
| Staff moderator | Review submissions, approve or reject them, and manage public content |
| Centre administrator | Manage centre settings, staff access, activities, clubs, rota, charter, and reports |

The Student and Local Community Member options are self-selected categories. They are not identity verification.

Apply the principle of least privilege: each account should receive only the permissions needed for its role. A youth leader must not automatically receive staff moderation or administrator privileges.

## 5. Main application areas

### 5.1 Public QR entry page

**Purpose:** Provide a simple entry point without requiring login.

Implementation:
1. Create a unique public page for each centre.
2. Generate a QR code that opens that centre's public page.
3. Show clear actions: Share an Idea, Suggest an Activity, Give Feedback, Vote, and View Updates.
4. Keep forms short and readable on small screens.
5. Include a brief explanation of how submissions are reviewed.
6. Provide a visible route to centre-approved announcements and activities.

The QR code should contain a public centre URL or opaque centre identifier, not private account or database information.

### 5.2 Idea and voice submission

Support four submission types:

- Idea
- Activity suggestion
- Feedback
- Space-change proposal

Suggested form fields:
- Submission type
- Contributor category: Student or Local Community Member
- Short title
- Description
- Optional anonymous submission choice
- Optional first name or nickname only when the contributor chooses a non-anonymous submission

Implementation requirements:
1. Validate required fields on the server.
2. Limit text length and reject empty or malformed submissions.
3. Apply rate limits to reduce spam without tracking young people.
4. Save each submission with a pending moderation status.
5. Show a neutral confirmation message after successful submission.
6. Do not expose pending or rejected submissions on public pages.

For anonymous submissions, do not save a name, phone number, email address, student ID, IP address, device fingerprint, or a profile link. Do not use hidden tracking to try to identify anonymous contributors.

### 5.3 Staff moderation queue

Staff should be able to:
- View pending submissions.
- Open the full submission.
- Approve or reject it.
- Record a moderation reason visible only to authorised staff.
- Request a revision where the workflow supports it.
- Convert an approved idea into an item in the idea tracker.

Every moderation action should record the authorised staff account, action, and timestamp. Avoid exposing private moderation notes publicly.

### 5.4 Idea-to-action tracker

Use the five agreed stages:

1. Suggested
2. Under Discussion
3. Approved
4. In Progress
5. Done

Each tracked item should show:
- Title and short description
- Current stage
- Date added and last updated
- Responsible team or role label
- Public progress updates
- Relevant comments or decisions that are appropriate to share
- Timeline of stage changes

Do not display private staff notes or personal details. Responsibility should normally be assigned to a group, role, or team rather than publicly naming a young person.

### 5.5 Activities, clubs, events, and shared responsibilities

Provide staff and authorised youth leaders with tools to manage:
- Centre events and activity calendar
- Clubs and recurring sessions
- Peer-learning sessions such as art, reading, games, music, and conversations
- Shared-responsibility rota, such as setting up or keeping shared spaces tidy

Each activity should include a title, description, date/time where relevant, location or centre space, organiser role, and publication status. Avoid collecting unnecessary attendance or individual performance data.

### 5.6 Youth leadership area

The youth leadership area should support:
- Youth Leadership Group information
- Monthly meeting agendas
- Discussion topics
- Decisions
- Follow-up actions and due dates
- Downloadable or viewable meeting summaries

Keep access to internal discussion notes restricted. Public summaries should contain only information approved for sharing.

### 5.7 Youth Space Charter

Provide a versioned page for the collaboratively written Youth Space Charter.

Suggested workflow:
1. Staff and young people prepare proposed wording together.
2. The draft is reviewed with the Youth Leadership Group.
3. The centre approves the version for publication.
4. The published version is displayed on the public page.
5. Previous versions remain available to authorised staff for reference.

Possible themes include respect, inclusion, safety, cleanliness, and shared responsibility. The wording should be developed with the centre community rather than imposed by the software.

### 5.8 Change the Space

Allow a contributor to suggest a change to a centre space. Staff can review the proposal and, if appropriate, add it to the improvement roadmap.

If images are supported:
- Make image upload optional.
- Restrict file type and size.
- Scan or review uploads before publication.
- Store uploads privately until approved.
- Obtain appropriate permission before publishing identifiable people in images.
- Do not publish private or sensitive images.

### 5.9 Digital noticeboard

Create a public, read-only noticeboard for phones and centre screens. It may show:
- Approved announcements
- Upcoming events and activities
- Approved suggestions and progress updates
- Completed activities or improvements
- Date of the next monthly meeting

Only approved content should appear. The noticeboard should remain useful even when there are no recent updates.

### 5.10 Dashboards and reports

**Staff dashboard**
- Pending moderation count
- Recent approved submissions
- Activities and clubs management
- Rota management
- Charter and noticeboard management
- Aggregate participation and progress summaries

**Youth leader dashboard**
- Meeting agenda
- Follow-up actions
- Idea tracker
- Activities they are authorised to help manage

**Aggregate reports**
- Number of submissions by type
- Number of ideas at each stage
- Completion rate for tracked ideas
- Total votes per poll option
- Participation totals by self-selected contributor category
- Activity and event summaries

Reports must not reveal the identity of anonymous contributors. Avoid small-group breakdowns that could make a person identifiable. Do not create individual scores, leaderboards, or rankings of young people.

## 6. Database implementation

Use the database design in `database.md` as the detailed schema reference. The implementation should include the following logical areas:

- Centres and centre settings
- User profiles and centre memberships
- Submissions and moderation records
- Ideas, status history, and comments
- Polls, options, and votes
- Activities, clubs, and responsibility rota
- Youth leadership meetings, decisions, and actions
- Charter versions
- Space-change proposals and approved media
- Improvement roadmap
- Announcements
- Audit records

### 6.1 Data rules

1. Every centre-owned record must be associated with a centre.
2. Enforce centre separation in server queries and database policies.
3. Use foreign keys and appropriate indexes.
4. Use server-side validation for all writes.
5. Store timestamps consistently, preferably in UTC, and display them in the centre's local time zone.
6. Keep moderation and audit history for accountability.
7. Define retention and deletion rules before collecting real user contributions.
8. Use fictional seed data during development and demonstrations.

### 6.2 Voting privacy

For polls that need a one-vote-per-token rule, use random single-use tokens and store only a secure hash of each token. Do not link anonymous votes to a person's profile. An open QR poll cannot reliably guarantee one person, one vote without an identity mechanism; explain this limitation to centre administrators rather than using invasive device or IP tracking.

## 7. Suggested application structure

A possible Next.js project structure:

```text
app/
  page.tsx
  [centreSlug]/
    page.tsx
    submit/
      page.tsx
    noticeboard/
      page.tsx
    ideas/
      page.tsx
    activities/
      page.tsx
    charter/
      page.tsx
  staff/
    login/
      page.tsx
    dashboard/
      page.tsx
    moderation/
      page.tsx
    activities/
      page.tsx
    reports/
      page.tsx
  youth-leader/
    dashboard/
      page.tsx
    meetings/
      page.tsx
  api/
    submissions/
    moderation/
    polls/
    activities/
components/
  forms/
  navigation/
  cards/
  dashboards/
  noticeboard/
lib/
  auth/
  database/
  validation/
  permissions/
  analytics/
  config/
types/
  database.ts
  application.ts
```

This is a suggested organisation, not a required exact structure. Keep reusable components separate from centre-specific content.

## 8. Development phases

### Phase 1 — Project setup and foundation

Tasks:
- Create the source-code repository.
- Set up the Next.js and TypeScript application.
- Configure local development and environment variables.
- Create the database project and apply the initial schema.
- Add fictional seed data for one sample centre.
- Establish basic responsive layout and navigation.

Deliverable: The application starts locally and connects to the development database.

### Phase 2 — Public participation

Tasks:
- Build the centre QR entry page.
- Build the four submission types.
- Add contributor category selection.
- Add anonymous submission handling.
- Add server-side validation and spam controls.
- Save submissions as pending moderation.

Deliverable: A visitor can submit a contribution and receive confirmation; the contribution is stored as pending.

### Phase 3 — Staff authentication and moderation

Tasks:
- Add staff sign-in.
- Implement role and centre permission checks.
- Build the moderation queue.
- Add approve, reject, and revision workflows.
- Record moderation history.
- Ensure public pages only return approved content.

Deliverable: Staff can securely review submissions and publish approved content.

### Phase 4 — Idea tracker and polls

Tasks:
- Build the five-stage idea tracker.
- Add status history and public progress updates.
- Add responsibility labels.
- Build polls and options.
- Implement the selected voting privacy approach.
- Show poll results only according to the poll's publication settings.

Deliverable: Approved ideas can be tracked and configured polls can be used.

### Phase 5 — Centre management and youth leadership

Tasks:
- Build activity, club, event, and rota management.
- Build meeting agendas, decisions, and follow-up actions.
- Add Youth Space Charter versioning.
- Build Change the Space proposals and improvement roadmap.

Deliverable: Authorised staff and youth leaders can manage the centre's agreed digital workflows.

### Phase 6 — Noticeboard, analytics, and accessibility

Tasks:
- Build the public noticeboard.
- Add aggregate reports.
- Check keyboard navigation, readable contrast, labels, and form errors.
- Optimise page size and loading performance.
- Test on modest smartphones and slower connections.
- Prepare language files for future translation.

Deliverable: The main platform is usable on mobile and provides approved public updates and aggregate summaries.

### Phase 7 — Pilot, review, and rollout

Tasks:
- Test with fictional data first.
- Conduct a staff review of moderation and safeguarding workflows.
- Run a limited pilot with appropriate centre oversight and informed participation.
- Gather feedback without collecting unnecessary personal information.
- Fix usability, access-control, and reliability issues.
- Prepare centre onboarding instructions.
- Create a repeatable process for adding another centre.

Deliverable: A reviewed pilot version and a documented process for future centre setup.

## 9. User interface and accessibility principles

- Design for small screens first.
- Use plain, age-appropriate language.
- Keep forms short and divide long forms into clear steps only when necessary.
- Use large touch targets and readable text.
- Provide clear success, error, and loading messages.
- Do not rely on colour alone to communicate status.
- Use compressed images and avoid unnecessary animation.
- Keep essential text content available without large media downloads.
- Provide accessible labels and keyboard navigation.
- Plan for local-language translations by keeping interface text separate from application logic and centre content.

## 10. Security, privacy, and safeguarding

Security and safeguarding must be designed into the system from the beginning.

### 10.1 Authentication and access control
- Require authentication for staff and youth-leader dashboards.
- Enforce permissions on the server and, where applicable, through database row-level security.
- Do not rely only on hiding buttons in the user interface.
- Keep administrator secrets and service keys on the server.
- Use secure session handling and protect account recovery.

### 10.2 Submission safety
- Validate and limit submitted text.
- Escape user-generated content when displayed.
- Provide a moderation process for harmful, identifying, or inappropriate content.
- Do not expose contact information or private moderation notes.
- Provide a clear explanation of how feedback is handled and who can review it.

### 10.3 Data minimisation
- Use fictional data in prototypes and demonstrations.
- Do not collect date of birth, home address, phone number, precise location, or student ID unless a separately approved and necessary use case exists.
- Keep anonymous submissions unlinked from profiles.
- Set retention periods and a process for handling deletion requests.
- Restrict access to meeting notes and internal records.

### 10.4 Safeguarding operations
The platform is not a substitute for the centre's safeguarding policy. Staff should define who reviews submissions, how concerns are escalated, what content can be published, and how urgent concerns are handled. Make the reporting route clear and do not promise confidentiality that the centre cannot provide.

Before a real-world launch, have the centre's responsible staff review the privacy notice, safeguarding workflow, access permissions, and data retention plan.

## 11. Testing plan

| Test area | What to verify |
|---|---|
| Public submission | Each submission type saves correctly |
| Anonymous submission | No identifying fields or profile links are stored |
| Contributor category | Student and Local Community Member options save correctly |
| Moderation | Pending content is private; only approved content is public |
| Idea tracker | All five stages and status history work |
| Permissions | Public visitors cannot access staff functions |
| Centre separation | One centre cannot access another centre's restricted records |
| Voting | Duplicate token use is rejected where token voting is enabled |
| Activities | Authorised users can create and update centre activities |
| Noticeboard | Only approved announcements appear |
| Mobile usability | Forms and pages work on narrow screens |
| Accessibility | Labels, keyboard access, contrast, and error messages are usable |
| Performance | Core pages remain usable on slower connections |
| Recovery | Backups and restoration procedures are documented and tested |

Use automated tests for validation, permissions, and critical workflows where possible. Also perform manual testing with realistic mobile devices and different user roles.

## 12. Deployment plan

### 12.1 Environments

Maintain separate environments:
- **Development:** local development and fictional test data.
- **Preview/testing:** review builds and acceptance testing.
- **Production:** the live centre platform.

Do not copy real production personal data into development or preview environments.

### 12.2 Environment variables

Store configuration in the hosting provider's environment-variable settings. Typical variables may include:

```text
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Use only the variables required by the selected architecture. The service-role key, if used, must be server-only and must never use a `NEXT_PUBLIC_` prefix. Never commit secrets to Git.

### 12.3 Release checklist

- Confirm production database schema and migrations.
- Confirm row-level security and server-side permission checks.
- Confirm public pages expose approved content only.
- Confirm no test credentials or secrets are in the repository.
- Configure the production domain and HTTPS.
- Configure backups and a restoration procedure.
- Test staff sign-in and account recovery.
- Test the QR code on multiple phones.
- Confirm privacy and safeguarding information is visible.
- Monitor errors and performance without collecting unnecessary user data.
- Document who is responsible for updates and moderation.

## 13. MVP scope and later improvements

### Minimum viable product

The first usable release should prioritise:
1. QR entry page
2. Public submission form with the two contributor categories
3. Anonymous submission option
4. Staff sign-in and moderation queue
5. Approved public ideas and noticeboard
6. Five-stage idea tracker
7. Basic activity and event listings
8. Essential privacy and access controls

### Later releases

After the MVP is tested:
- Polls and voting
- Youth leader dashboard
- Meeting agendas and action tracking
- Shared-responsibility rota
- Youth Space Charter versioning
- Change the Space proposals and roadmap
- Aggregate analytics and monthly Youth Voice Report
- Downloadable meeting summaries
- Additional language support
- Multi-centre onboarding tools

The order can be adjusted after feedback from young people and centre staff. Do not delay essential privacy and safeguarding controls in order to add optional features.

## 14. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Inappropriate or identifying public content | Staff moderation before publication |
| Low participation | QR access, short forms, clear updates showing what happened to ideas |
| Anonymous submissions become identifiable | Do not collect identity or device-tracking data for anonymous entries |
| Staff permissions are too broad | Role-based access and regular permission review |
| Centre data is mixed | Centre-scoped records and database access policies |
| Slow mobile performance | Lightweight pages, compressed media, minimal scripts |
| Ideas are submitted but not followed up | Visible status tracker and meeting action review |
| Platform is difficult to maintain | Documentation, reusable components, and simple admin tools |
| Reports reveal individuals in small groups | Aggregate reporting and suppression of small-group breakdowns |

## 15. Definition of done

The MVP can be considered ready for a supervised pilot when:

- A visitor can open the centre page using a QR code without creating an account.
- A visitor can submit an idea, activity suggestion, feedback, or space-change proposal.
- The form supports Student and Local Community Member as self-selected categories.
- Anonymous submissions do not store identifying information or link to a profile.
- Staff can sign in and moderate submissions.
- Pending and rejected submissions are not publicly visible.
- Approved ideas can be tracked through all five agreed stages.
- Public visitors can view approved updates and activities.
- Staff-only pages and data are protected by server-side permissions.
- Centre data separation has been tested.
- The application is usable on a modest smartphone.
- Fictional sample data is used for demonstrations.
- Staff have reviewed the privacy, moderation, safeguarding, and retention procedures.
- Backup, deployment, and maintenance responsibilities are documented.

## 16. Suggested next steps

1. Review this implementation plan alongside `prd.md` and `database.md`.
2. Confirm the final technology stack and hosting arrangements.
3. Create the repository and development environment.
4. Implement the database schema and access policies.
5. Build the MVP in the phase order above.
6. Test with fictional centre data.
7. Ask centre staff to review the workflows before any live pilot.
8. Improve the product based on feedback from young people and staff.

---

**Project principle:** The platform should make youth participation more visible and actionable, while keeping young people safe, respecting privacy, and ensuring that centre staff remain responsible for moderation and safeguarding.
