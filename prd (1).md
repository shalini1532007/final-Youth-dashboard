# Product Requirements Document (PRD)

## Youth Leadership of the Centre

**Document type:** Product Requirements Document\
**Version:** 1.0\
**Status:** Initial product baseline\
**Product principle:** From programme participants to co-creators

------------------------------------------------------------------------

## 1. Product Overview

### 1.1 Product summary

Youth Leadership of the Centre is a youth-centred digital platform that
helps young people take an active role in shaping, managing and
improving their centre. It provides a structured way for students and
local community members to share ideas, suggest activities, give
feedback, vote on proposals, participate in youth leadership and track
improvements from suggestion to completion.

A QR code displayed at the centre opens a mobile-friendly public
experience. Young people and community members can contribute without
creating an account. Staff and authorised youth leaders have separate
sign-in areas for the responsibilities assigned to them.

The platform is intended to make participation visible and meaningful:
people should be able to see what happened to an idea after it was
submitted.

### 1.2 Product vision

Create a safe, inclusive and accessible digital space where young people
can express their views, contribute to decisions, take shared
responsibility and see the difference their voices make in their centre.

### 1.3 Core outcome

Every young person can contribute an idea, participate in decisions,
take shared responsibility and see the difference their voice makes in
their centre.

------------------------------------------------------------------------

## 2. Problem Statement

Young people may participate in centre programmes without having a
clear, consistent way to influence how the centre is run or improved.
Ideas and feedback can be difficult to collect, organise, discuss,
prioritise and follow through. Community members may also have useful
perspectives but need a clear way to contribute.

The product addresses this by providing: - One accessible entry point
for ideas, suggestions, feedback and voting. - A transparent process for
reviewing submissions and taking action. - Shared tools for managing
activities, clubs, responsibilities and improvements. - A youth
leadership area for meetings, decisions and follow-up. - A noticeboard
that communicates approved updates. - Staff tools for safeguarding,
moderation, administration and reporting.

------------------------------------------------------------------------

## 3. Goals and Success Outcomes

### 3.1 Product goals

1.  Make it easy for students and local community members to share ideas
    and feedback.
2.  Support anonymous participation without collecting unnecessary
    identifying information.
3.  Make the review and decision process clear and accountable.
4.  Help youth leaders participate in governance and shared
    decision-making.
5.  Support the practical management of centre activities and shared
    responsibilities.
6.  Show progress and outcomes so contributors can see that their voices
    matter.
7.  Give staff manageable tools to facilitate participation and
    safeguard the space.
8.  Make the platform usable on modest mobile devices and slower
    internet connections.
9.  Make the solution adaptable for use by more than one centre.

### 3.2 Intended outcomes

-   More accessible opportunities to contribute.
-   Clearer visibility of student and local community participation.
-   Better organised ideas, activities and feedback.
-   More transparent decisions and progress updates.
-   Stronger youth involvement in centre governance.
-   Shared ownership of the centre and its improvement.

### 3.3 Success measures

The dashboard should report aggregate measures such as: - Number of
ideas and suggestions received. - Number of votes and poll responses. -
Number and proportion of ideas completed. - Participation totals by
self-selected submitter group: Student and Local Community Member. -
Number of activities and events. - Number of active clubs and
peer-learning sessions. - Number of improvements proposed, approved, in
progress and completed. - Meeting decisions and follow-up actions
recorded.

These measures are for understanding programme and platform activity,
not scoring or ranking individual young people.

------------------------------------------------------------------------

## 4. Users and Roles

### 4.1 Public contributors

People accessing the centre QR code or public link. They can: - Select a
contributor category. - Submit an idea, activity suggestion, feedback or
proposal. - Choose anonymous submission. - Participate in polls or vote
on eligible approved ideas. - View approved public ideas, progress
updates and noticeboard information.

### 4.2 Student

A public contributor who self-selects **Student** as their category. The
platform records this category for aggregate reporting. It does not
verify student identity.

### 4.3 Local Community Member

A public contributor who self-selects **Local Community Member**. The
platform records this category for aggregate reporting. It does not
verify community identity.

### 4.4 Youth leader

An authorised youth leader who signs in to: - View assigned youth
leadership information. - Help organise meetings and agendas. - Record
or contribute to meeting discussions and decisions, according to
permissions. - Track agreed follow-up actions. - Help coordinate
activities, clubs and shared responsibilities. - Review approved
information relevant to their role.

### 4.5 Staff administrator / facilitator

An authorised staff member who signs in to: - Review and moderate
submissions. - Publish approved content. - Manage activities, events,
clubs, rotas and noticeboard content. - Maintain governance records and
the Youth Space Charter. - Manage idea statuses and responsibility
assignments. - View aggregate analytics and reports. - Manage centre
configuration and user permissions.

### 4.6 Role and permission principles

-   Public contributors do not need an account to submit feedback or
    ideas.
-   Staff and youth leaders use separate authenticated access.
-   Staff retain responsibility for safeguarding and moderation.
-   Youth leaders receive only the permissions needed for their agreed
    responsibilities.
-   Administrative actions should be attributable to the authorised
    staff or youth-leader account that performed them.
-   Public pages display approved content only.

------------------------------------------------------------------------

## 5. Scope

### 5.1 In scope

The product includes six core modules and six additional features
described in this PRD, anonymous and categorised submissions, QR entry,
staff and youth-leader access, moderation, persistent database storage,
reporting and multi-centre readiness.

### 5.2 Out of scope

-   Payments, donations or financial transactions.
-   Social-media-style public profiles or feeds.
-   Direct messaging between users.
-   Individual participation scores, leaderboards or rankings of young
    people.
-   Public display of unmoderated submissions.
-   Collection of unnecessary personal information.
-   Identity verification of anonymous public contributors in the
    initial version.

------------------------------------------------------------------------

## 6. Functional Requirements

## Module 1: Idea & Voice Platform

### Purpose

Provide an easy, welcoming place for students and local community
members to contribute ideas, suggestions and feedback.

### Requirements

**FR-1.1 QR access:** Each centre can display a QR code that opens its
public contribution page on a mobile device.

**FR-1.2 No-login contribution:** Public contributors can submit without
creating an account or signing in.

**FR-1.3 Contributor category:** Before submitting, the contributor must
be able to select one of two categories: - Student - Local Community
Member

**FR-1.4 Self-selected category:** The category is self-declared. The
system must not imply that it has verified the person's identity or
status.

**FR-1.5 Submission types:** Support at least: - Idea or suggestion. -
Activity or event suggestion. - Feedback. - Proposed centre or space
improvement.

**FR-1.6 Anonymous option:** Provide a clear anonymous-submission
choice. Anonymous submissions must not require a name, phone number,
student ID, email address or other direct identifier.

**FR-1.7 Category with anonymity:** The system may store the selected
category (Student or Local Community Member) alongside an anonymous
submission for aggregate reporting. The category must not be treated as
an identity.

**FR-1.8 Submission confirmation:** After submission, show a simple
confirmation that the contribution has been received. Do not expose
private moderation notes.

**FR-1.9 Moderation queue:** Every public submission enters a staff
moderation queue before it can appear publicly.

**FR-1.10 Moderation actions:** Staff can approve, reject or request
changes where a safe follow-up route exists. Rejection reasons should be
recorded internally and communicated respectfully where appropriate.

**FR-1.11 Approved content only:** Only approved submissions may appear
on public idea-sharing pages, polls or the noticeboard.

**FR-1.12 Idea sharing:** Approved ideas can be displayed in a community
idea area with their current status and permitted updates.

**FR-1.13 Voting:** Eligible approved ideas can receive votes. Polls can
also be created for community input.

**FR-1.14 Duplicate-vote controls:** Apply privacy-conscious controls to
reduce repeat voting. Do not require public contributors to disclose
their names or student IDs. The implementation must explain its
limitations and must not claim perfect identity-level duplicate
prevention where anonymous access cannot guarantee it.

**FR-1.15 Accessibility:** Submission forms should be short, readable,
mobile-friendly and usable with assistive technologies.

### Anonymous category reporting

The staff dashboard must be able to show aggregate counts for: - Student
submissions. - Local Community Member submissions. - Total anonymous
submissions, where this can be calculated without exposing individuals.

The system must not expose a submitter's identity because none is
required for an anonymous contribution. Avoid small-group breakdowns or
filters that could make a person's contribution identifiable.

------------------------------------------------------------------------

## Module 2: Idea-to-Action Tracker

### Purpose

Show what happens after an idea is submitted and approved.

### Required five-stage workflow

Every tracked idea must use these five stages, in this order:

1.  Suggested
2.  Under Discussion
3.  Approved
4.  In Progress
5.  Done

### Requirements

**FR-2.1:** Staff can move an idea through the five stages.

**FR-2.2:** Each idea can display a responsible person, role or team.
Public views should use role/team labels where naming an individual is
unnecessary.

**FR-2.3:** Authorised users can add progress comments and decision
updates.

**FR-2.4:** Record relevant dates, including submission, review,
approval and completion dates.

**FR-2.5:** Show the current status and an understandable history of
progress.

**FR-2.6:** Do not mark an idea as Done until a completion update has
been recorded.

**FR-2.7:** Public progress views must not expose private staff notes or
personal information.

------------------------------------------------------------------------

## Module 3: Space Management

### Purpose

Help the centre and its young people organise activities and take shared
responsibility for the physical and social space.

### Requirements

**FR-3.1 Activities and events calendar:** Staff and authorised youth
leaders can create, update and view centre activities and events.

**FR-3.2 Interest-based clubs:** Support clubs such as art, reading,
games, music and conversations. The list should be configurable.

**FR-3.3 Peer-learning sessions:** Allow authorised users to schedule
and describe peer-learning sessions.

**FR-3.4 Shared-responsibility rota:** Manage shared tasks such as room
setup, organising materials and cleanliness. Tasks should be presented
as shared responsibilities, not punitive assignments.

**FR-3.5 Space-change proposals:** Allow users to propose changes to the
centre layout, artwork, resources or use of space.

**FR-3.6 Before-and-after records:** Allow approved improvements to be
documented with descriptions and, where appropriate and consented to,
photos of the space. Avoid publishing identifiable images of young
people without the required permissions.

**FR-3.7 Calendar visibility:** Approved activities and events can
appear on the public noticeboard.

------------------------------------------------------------------------

## Module 4: Youth Leadership & Governance

### Purpose

Support meaningful youth participation in centre-level decisions and
leadership.

### Requirements

**FR-4.1 Youth Leadership Group:** Provide a section describing the
group and its role.

**FR-4.2 Representation:** Support a representative structure intended
to include different age groups and backgrounds. Do not publicly expose
sensitive personal details about representatives.

**FR-4.3 Monthly meetings:** Create and manage meeting dates, agendas
and records.

**FR-4.4 Discussions and decisions:** Record key discussion points,
decisions and agreed actions in a clear format.

**FR-4.5 Follow-up actions:** Assign an owner or team and track progress
on meeting actions.

**FR-4.6 Youth Space Charter:** Provide an editable charter covering
shared values such as: - Respect. - Inclusion. - Safety. -
Cleanliness. - Shared responsibility.

**FR-4.7 Change the Space:** Provide a dedicated area for proposals
about layout, artwork, activities, resources and how the space reflects
young people's interests.

**FR-4.8 Transparency:** Publish suitable, approved meeting outcomes
while keeping confidential or safeguarding-related discussions
restricted.

------------------------------------------------------------------------

## Module 5: Digital Noticeboard

### Purpose

Provide one clear source of current, approved centre information for
centre screens and mobile phones.

### Requirements

**FR-5.1:** Display approved announcements.

**FR-5.2:** Display upcoming activities and events.

**FR-5.3:** Display clubs and peer-learning updates.

**FR-5.4:** Display completed activities and centre improvements.

**FR-5.5:** Display the next monthly Youth Leadership Group meeting when
approved for public sharing.

**FR-5.6:** Support staff-managed publishing, scheduling and removal of
outdated announcements.

**FR-5.7:** Show only content approved for public display.

------------------------------------------------------------------------

## Module 6: Staff Admin & Dashboard

### Purpose

Give staff a manageable place to operate the platform without editing
code.

### Requirements

**FR-6.1 Moderation management:** View, filter and action incoming
submissions.

**FR-6.2 Content management:** Create and update activities, events,
clubs, peer-learning sessions and noticeboard announcements.

**FR-6.3 Rota management:** Create and update shared-responsibility
tasks.

**FR-6.4 Governance management:** Manage meeting agendas, records,
decisions and follow-up actions.

**FR-6.5 Charter management:** Edit and publish the Youth Space Charter.

**FR-6.6 Tracker management:** Update idea status, responsibility
labels, progress comments and completion records.

**FR-6.7 Centre management:** Configure centre details and public QR
entry point.

**FR-6.8 Dashboard analytics:** Show aggregate metrics listed in Section
3.3, including the self-selected Student and Local Community Member
categories.

**FR-6.9 Reports:** Generate or view monthly summaries and Youth Voice
Reports.

**FR-6.10 Permissions:** Manage staff and youth-leader access according
to role.

------------------------------------------------------------------------

## 7. Additional Features

These six features extend the six core modules. They should complement
existing functionality rather than create duplicate systems.

### 7.1 Youth Idea Impact Dashboard

Show aggregate impact measures such as ideas received, ideas
implemented, improvements completed and voting participation. Link
metrics to the Idea-to-Action Tracker.

### 7.2 Interactive Voting & Community Polls

Allow authorised staff to create polls on centre-related questions.
Public contributors can participate without creating an account. Display
results only when the poll settings and moderation rules allow
publication.

### 7.3 Interactive Centre Improvement Roadmap

Show upcoming, approved, ongoing and completed centre improvements,
including milestones and responsible teams. This should use the same
underlying idea and improvement records rather than maintaining a
separate duplicate list.

### 7.4 Youth Leadership Achievement Board

Highlight team-level contributions such as activities organised,
projects completed, meetings supported and shared responsibilities
fulfilled. Do not rank individual young people or publish individual
scores.

### 7.5 Monthly Youth Voice Report

Create a monthly summary of: - Submission totals and broad categories. -
Student and Local Community Member contribution totals. - Feedback
themes. - Voting and poll outcomes. - Ideas completed or progressed. -
Meeting decisions and follow-up actions.

Reports must use aggregate information and avoid revealing anonymous
contributors.

### 7.6 Live Approved-Announcement Updates

Refresh the noticeboard when new approved announcements, activities,
events, completed work or meeting information is published. Do not
automatically publish unmoderated submissions.

------------------------------------------------------------------------

## 8. Key User Journeys

### 8.1 Public anonymous suggestion journey

1.  A person scans the centre QR code.
2.  The centre's public page opens without requiring login.
3.  The person selects Student or Local Community Member.
4.  The person selects a submission type.
5.  The person writes their suggestion or feedback.
6.  The person chooses anonymous submission.
7.  The system validates the required fields and submits the
    contribution.
8.  The system confirms receipt.
9.  The submission appears in the staff moderation queue.
10. If approved, suitable content can appear in the idea-sharing area
    and be considered for voting or tracking.

### 8.2 Idea-to-action journey

1.  A submission is reviewed by staff.
2.  An approved idea is made available for discussion.
3.  The idea moves through the five defined stages.
4.  A responsible person, role or team is assigned.
5.  Progress comments and decisions are recorded.
6.  When the work is complete, a completion update is added and the
    status becomes Done.
7.  The completed improvement may appear on the noticeboard and in the
    impact dashboard.

### 8.3 Staff moderation journey

1.  Staff sign in.
2.  Staff open the moderation queue.
3.  Staff review the submission and its category.
4.  Staff check content for suitability, privacy and safeguarding.
5.  Staff approve or reject the submission, or request changes where an
    appropriate follow-up route exists.
6.  Only approved public content is published.
7.  The moderation action is recorded for accountability.

### 8.4 Youth leadership meeting journey

1.  An authorised user creates a monthly meeting.
2.  Agenda items are added.
3.  Discussion points and decisions are recorded.
4.  Follow-up actions are assigned to roles or teams.
5.  Progress is reviewed at a later meeting.
6.  Suitable outcomes are shared on the noticeboard.

------------------------------------------------------------------------

## 9. Data and Information Requirements

The product should use a persistent database. Exact database technology
can be selected during technical design.

### 9.1 Core records

At minimum, the data model should support: - Centres. - Public
submissions. - Submission categories and types. - Moderation
decisions. - Ideas and idea status history. - Votes and polls. -
Activities and events. - Clubs. - Peer-learning sessions. -
Shared-responsibility rota items. - Space improvement proposals and
records. - Youth Leadership Group meeting records. - Meeting decisions
and follow-up actions. - Youth Space Charter versions. - Noticeboard
announcements. - Staff and youth-leader accounts and roles. - Aggregate
reporting data.

### 9.2 Anonymous submission data

For an anonymous submission, store only the information needed to manage
and report the contribution, such as: - Centre identifier. - Submission
type. - Self-selected contributor category: Student or Local Community
Member. - Submission text. - Submission timestamp. - Anonymous flag. -
Moderation status and moderation metadata.

Do not require or store a name, phone number, email address, student ID
or other direct identifier for anonymous submissions. Avoid collecting
IP addresses or device fingerprints for analytics or identity inference.
If technical security logs are necessary, minimise them, restrict access
and define a short retention period.

### 9.3 Data separation

-   Public content must be separated from internal moderation notes.
-   Staff-only records must not appear on public pages.
-   Anonymous submission records must not contain hidden identity
    fields.
-   Reporting should aggregate categories and avoid small-cell
    disclosures that could identify a contributor.

### 9.4 Multi-centre readiness

Data should be associated with a centre so that each centre's content
and administration remain separated. A future organisation-level view
may aggregate information only where authorised.

------------------------------------------------------------------------

## 10. Non-Functional Requirements

### 10.1 Usability

-   Mobile-first responsive interface.
-   Simple language and clear navigation.
-   Short forms and minimal steps for public contributors.
-   Readable typography and accessible colour contrast.
-   Clear status labels and understandable feedback.

### 10.2 Performance

-   Work reliably on modest smartphones.
-   Keep pages lightweight.
-   Minimise large images and unnecessary scripts.
-   Handle slow or intermittent network connections gracefully.
-   Provide clear retry messages if a submission cannot be saved.

### 10.3 Accessibility

-   Support keyboard navigation.
-   Use labels for form controls.
-   Provide meaningful error messages.
-   Do not rely on colour alone to communicate status.
-   Support screen readers and scalable text.

### 10.4 Reliability

-   Persist submissions and administrative changes in a database.
-   Avoid losing a submission when a user refreshes or navigates away
    after successful submission.
-   Provide appropriate backups and recovery procedures.
-   Show clear confirmation only after a submission has been saved
    successfully.

### 10.5 Security

-   Protect staff and youth-leader sign-in.
-   Enforce role-based permissions on the server, not only in the
    interface.
-   Validate and safely handle all submitted content.
-   Protect administrative actions and records.
-   Use secure transport and appropriate database access controls.
-   Keep secrets and credentials out of client-side code.

### 10.6 Localisation

Keep interface text separate from application logic so that local
languages can be added without rebuilding core functionality.

------------------------------------------------------------------------

## 11. Safeguarding, Privacy and Content Moderation

Because the platform is intended for young people and community
participation, safeguarding and privacy are core product requirements.

1.  Public contributors should not need to reveal their identity.
2.  Anonymous participation must not be undermined by hidden identity
    collection.
3.  Student and Local Community Member are self-selected categories, not
    verified identities.
4.  Staff must review public submissions before publication.
5.  Provide a clear process for handling harmful, discriminatory,
    identifying or otherwise unsuitable content without reproducing it
    publicly.
6.  Keep sensitive moderation and safeguarding records restricted to
    authorised staff.
7.  Do not provide direct messaging between public users.
8.  Do not create public profiles, individual scores or rankings.
9.  Obtain appropriate consent before publishing identifiable
    photographs or personal stories.
10. Define retention, deletion and access rules for submissions and
    administrative records.
11. Make it clear to contributors that anonymous submissions may not
    receive an individual response because no contact information is
    collected.
12. Provide a visible route to contact an appropriate centre staff
    member for concerns that require direct support; do not ask users to
    post sensitive personal information in the public suggestion box.

------------------------------------------------------------------------

## 12. Interface and Navigation Requirements

### 12.1 Public experience

Suggested public navigation: - Home - Share an Idea - Suggest an
Activity - Give Feedback - Vote / Polls - Ideas and Progress -
Activities and Clubs - Noticeboard - About Youth Leadership

The public contribution flow should prominently show the Student and
Local Community Member category choice before submission.

### 12.2 Youth leader experience

Suggested sections: - Youth Leadership Overview - Meetings and Agendas -
Decisions and Actions - Activities and Clubs - Shared Responsibilities -
Change the Space - Youth Space Charter

### 12.3 Staff experience

Suggested sections: - Admin Overview - Moderation Queue - Ideas and
Tracker - Voting and Polls - Activities and Events - Clubs and Peer
Learning - Responsibility Rota - Governance and Meetings - Youth Space
Charter - Noticeboard - Reports and Analytics - Centre Settings - User
Roles and Permissions

These are navigation recommendations; final labels can be refined during
UX design.

------------------------------------------------------------------------

## 13. MVP and Delivery Priorities

### Phase 1 --- Essential working foundation

-   Centre-specific QR/public entry page.
-   Student / Local Community Member self-selection.
-   Anonymous and non-anonymous submission flow, with no unnecessary
    personal data.
-   Submission types: idea, activity, feedback and space proposal.
-   Persistent database.
-   Staff sign-in and moderation queue.
-   Approved-content publishing.
-   Five-stage Idea-to-Action Tracker.
-   Basic voting with documented privacy-conscious duplicate-vote
    controls.
-   Basic activities/events and noticeboard.
-   Role-based access and safeguarding controls.

### Phase 2 --- Youth participation and centre operations

-   Clubs and peer-learning management.
-   Shared-responsibility rota.
-   Youth Leadership Group area.
-   Monthly meetings, decisions and follow-up actions.
-   Youth Space Charter.
-   Change the Space proposals and before-and-after records.
-   Youth leader dashboard.

### Phase 3 --- Impact, reporting and enhancements

-   Youth Idea Impact Dashboard.
-   Interactive community polls.
-   Centre Improvement Roadmap.
-   Team-based Youth Leadership Achievement Board.
-   Monthly Youth Voice Report.
-   Live approved-announcement updates.
-   Multi-centre reporting and localisation enhancements.

------------------------------------------------------------------------

## 14. Acceptance Criteria

The product is ready for an initial centre pilot when all of the
following are true:

1.  A QR code opens the correct centre's public page on a mobile phone.
2.  A public contributor can submit without creating an account.
3.  The submission form requires a choice between Student and Local
    Community Member.
4.  The contributor category is stored as self-selected and is not
    represented as verified identity.
5.  A contributor can submit anonymously without entering a name, phone
    number, email address or student ID.
6.  Anonymous submissions retain the selected category for aggregate
    reporting without identifying the contributor.
7.  Every public submission enters the staff moderation queue.
8.  Unapproved submissions are not visible on public pages or the
    noticeboard.
9.  Staff can approve or reject submissions.
10. Approved ideas can be shared and voted on.
11. The Idea-to-Action Tracker uses exactly the five required stages and
    in the specified order.
12. Authorised users can add responsibility labels and progress updates.
13. Staff can manage activities, events, clubs, peer-learning sessions
    and rotas.
14. Authorised users can create meeting agendas, record decisions and
    track follow-up actions.
15. Staff can manage the Youth Space Charter and noticeboard.
16. The dashboard displays aggregate participation and impact metrics,
    including Student and Local Community Member totals.
17. No individual youth ranking or score is displayed.
18. Public, youth-leader and staff permissions are enforced
    appropriately.
19. Data persists after refresh and across sessions.
20. The main public flows are usable on modest mobile devices and slower
    connections.

------------------------------------------------------------------------

## 15. Risks and Mitigations

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  Anonymous submissions contain       Display a reminder not to include
  identifying details in their text   personal details; staff review
                                      before publication.

  Users misunderstand Student / Local Label the choice as self-selected
  Community Member as verified        and explain it is used for
  identity                            aggregate reporting.

  Repeat voting                       Use proportionate,
                                      privacy-conscious controls and
                                      clearly document limitations.

  Harmful or unsuitable content is    Require staff moderation before
  published                           public display and provide
                                      restricted handling procedures.

  Staff find administration too       Use simple workflows, clear queues
  complex                             and reusable content-management
                                      forms.

  Low participation                   Keep QR access prominent, forms
                                      short and show visible progress on
                                      approved ideas.

  Small-group reporting could reveal  Use aggregate reporting and
  contributors                        suppress overly narrow breakdowns.

  Poor connectivity interrupts        Keep pages lightweight and show
  submissions                         clear save/retry feedback.

  Different centres need different    Use centre-level configuration
  settings                            rather than hard-coded centre
                                      details.
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 16. Assumptions and Open Decisions

The following items should be confirmed during design and
implementation: - The initial centre or pilot centre name and
branding. - The final technology stack and hosting environment. -
Whether the first release will support one centre or multiple centres
from day one. - Which staff roles can approve content and manage
safeguarding-related actions. - Which youth-leader actions can be
performed independently and which require staff approval. - The voting
method and its privacy/duplicate-vote trade-offs. - Local languages
required for the pilot. - Retention periods for submissions, moderation
records and security logs. - Whether images of centre spaces will be
included and the consent process for any identifiable people.

No assumption should be made that anonymous contributors can be
contacted individually.

------------------------------------------------------------------------

## 17. Product Principle and Final Statement

### Product principle

**From Participants to Co-Creators.**

Young people are not only attending activities; they are helping shape
the space, influence decisions, organise shared activities and take
responsibility for positive change.

### Final product statement

Youth Leadership of the Centre is a youth-centred digital platform that
empowers students and local community members to contribute ideas,
participate in voting, collaborate through youth leadership, manage
shared activities and track improvements. Through accessible QR-based
participation, anonymous submissions, transparent moderation, shared
governance and visible progress, the platform helps transform the centre
into a safe, inclusive and youth-owned space.
