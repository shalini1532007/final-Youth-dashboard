# Design Document

## Youth Leadership of the Centre

**Document type:** Product Design Document\
**Version:** 1.0\
**Status:** Initial design baseline\
**Related document:** `prd.md`\
**Design principle:** From Participants to Co-Creators

------------------------------------------------------------------------

## 1. Design Overview

### 1.1 Purpose

This document defines the user experience, interface structure, visual
direction, navigation, reusable components and interaction patterns for
the Youth Leadership of the Centre platform.

It translates the product requirements into a practical design blueprint
for the public contributor experience, youth-leader workspace and staff
administration area.

### 1.2 Design vision

Create a welcoming, inclusive and easy-to-use digital space that makes
it simple for students and local community members to contribute,
participate in decisions and see the results of their ideas.

The interface should feel: - Youth-friendly without looking childish. -
Welcoming and community-oriented. - Clear and trustworthy. - Simple
enough for first-time users. - Lightweight and usable on modest mobile
devices. - Consistent across public, youth-leader and staff experiences.

### 1.3 Core UX principles

1.  **Voice first:** Make sharing an idea or feedback easy to find.
2.  **Low friction:** Public contributors should not need to register or
    sign in.
3.  **Choice and clarity:** Explain the Student and Local Community
    Member categories before submission.
4.  **Privacy by design:** Do not ask for unnecessary personal
    information.
5.  **Visible progress:** Show what happens to approved ideas.
6.  **Shared ownership:** Use language that encourages collaboration and
    shared responsibility.
7.  **Safeguarding first:** Public content is moderated before
    publication.
8.  **Accessible by default:** Design for different devices, abilities,
    reading levels and connection quality.
9.  **Consistent patterns:** Use the same status labels, buttons, form
    patterns and navigation throughout the product.

------------------------------------------------------------------------

## 2. User Groups and Experience Modes

The product has three experience modes. Each should have a clear visual
and permission boundary.

### 2.1 Public contributor experience

**Users:** Students and Local Community Members.

**Access:** QR code or public URL; no account required for public
submissions.

**Primary tasks:** - Select contributor category. - Share an idea or
suggestion. - Suggest an activity. - Give feedback. - Propose a space
improvement. - Vote in available polls or on eligible approved ideas. -
View approved ideas and progress. - View activities, clubs and
noticeboard updates.

**Design priorities:** Very clear entry point, short forms, anonymous
option, readable confirmation and mobile-first layout.

### 2.2 Youth-leader workspace

**Users:** Authorised youth leaders.

**Access:** Sign-in required.

**Primary tasks:** - Review leadership information. - Prepare monthly
meeting agendas. - Record appropriate discussions and decisions. - Track
follow-up actions. - Coordinate activities and shared
responsibilities. - Contribute to space-improvement planning. - View
relevant participation and progress information.

**Design priorities:** Collaborative tools, clear action ownership,
simple meeting records and role-appropriate permissions.

### 2.3 Staff administration workspace

**Users:** Authorised staff and centre facilitators.

**Access:** Staff sign-in required.

**Primary tasks:** - Moderate submissions. - Approve or reject
content. - Manage ideas and status changes. - Manage activities, clubs,
events and rotas. - Maintain governance records and charter. - Publish
noticeboard content. - Review aggregate reports. - Manage roles and
centre settings.

**Design priorities:** Efficient workflows, clear queues, safe
publishing controls, searchable records and reliable data management.

------------------------------------------------------------------------

## 3. Information Architecture

### 3.1 Public navigation

Recommended primary navigation:

1.  Home
2.  Share Your Voice
3.  Ideas & Progress
4.  Activities & Clubs
5.  Vote / Polls
6.  Noticeboard
7.  Youth Leadership

On smaller screens, use a compact menu or bottom navigation for the most
frequent actions. Keep **Share Your Voice** prominent.

### 3.2 Share Your Voice sub-navigation

The contribution page should offer four clear submission paths: - Share
an Idea. - Suggest an Activity. - Give Feedback. - Change the Space.

Voting should be presented as a separate action and should not be
confused with submitting a new idea.

### 3.3 Youth-leader navigation

Recommended sections: - Overview - Meetings & Agendas - Decisions &
Actions - Activities & Clubs - Shared Responsibilities - Change the
Space - Youth Space Charter

### 3.4 Staff navigation

Recommended sections: - Dashboard - Moderation Queue - Ideas & Tracker -
Voting & Polls - Activities & Events - Clubs & Peer Learning -
Responsibility Rota - Governance & Meetings - Youth Space Charter -
Noticeboard - Reports & Analytics - Centre Settings - Users &
Permissions

### 3.5 Navigation rules

-   Keep public and authenticated navigation visually distinct.
-   Never show staff-only navigation to public contributors.
-   Preserve the user's current centre context throughout the session.
-   Provide a visible route back to the centre home page.
-   Use plain-language labels rather than technical terminology.
-   Avoid deep navigation; common public actions should be reachable in
    one or two taps.

------------------------------------------------------------------------

## 4. Key Screens and Layout Specifications

## 4.1 Public home page

### Purpose

Introduce the platform and direct visitors to the most useful actions.

### Recommended layout

1.  Centre identity area: centre name, optional logo and short welcome
    message.
2.  Main heading: a simple statement such as **Your Centre. Your Voice.
    Your Ideas.**
3.  Primary action: **Share Your Voice**.
4.  Secondary actions: **Vote**, **Explore Ideas**, **See Activities**.
5.  Current approved announcements.
6.  Upcoming activities and events.
7.  Recently completed improvements.
8.  Short explanation of Youth Leadership of the Centre.
9.  Footer with centre contact or appropriate support information and
    privacy notice.

### Behaviour

-   The primary action opens the contribution type selection.
-   Display only approved announcements and content.
-   Avoid requiring account creation or a profile.

## 4.2 Contributor category selection

### Purpose

Distinguish the two self-selected contributor groups for aggregate
reporting while preserving anonymous participation.

### Screen content

Heading: **How would you like to participate?**

Two large selectable cards: - **Student** --- "I am a student who
participates in or uses this centre." - **Local Community Member** ---
"I am part of the local community around this centre."

Supporting note: "Choose the option that best describes you. This is
self-selected and is used for group-level reporting. We do not verify
your identity."

### Interaction

-   The user selects one card.
-   The selected card receives a clear selected state and accessible
    indicator.
-   A Continue button becomes available.
-   The selected category is carried into the submission form.
-   The user can go back and change the selection before submitting.

### Privacy rule

Do not ask for proof, student ID, address, phone number or other
identity details. Do not label the category as verified.

## 4.3 Submission type selection

Show four simple action cards: - Share an Idea. - Suggest an Activity. -
Give Feedback. - Change the Space.

Each card should include a short explanation and a clear icon. Use icons
as supporting cues, not as the only way to identify an action.

## 4.4 Submission form

### Form structure

1.  Submission type, shown as a heading or selected label.
2.  Short title, where useful.
3.  Main description field.
4.  Optional category or topic, if relevant.
5.  Anonymous submission control.
6.  Short privacy explanation.
7.  Submit button.
8.  Cancel or back action.

### Anonymous option

Use a clearly labelled checkbox or toggle: **Submit anonymously**

Supporting text: "We will not ask for your name or contact details. Your
selected group category may be used in overall participation counts."

The anonymous option must not reveal or collect hidden identity
information. If a non-anonymous route is offered in a later version, it
must be designed and documented separately with clear consent and
data-minimisation rules.

### Validation and feedback

-   Clearly mark required fields.
-   Explain errors next to the relevant field.
-   Preserve entered text after a validation error.
-   Disable repeated submission while a request is being processed.
-   Show success only after the server confirms that the submission was
    saved.

### Confirmation screen

Heading: **Thank you for sharing your voice.**

Explain that: - The contribution has been received. - Staff will review
it before it is shared publicly. - If submitted anonymously, the centre
cannot contact the contributor individually. - The contributor can
return to the public home page.

Do not display internal moderation notes or sensitive tracking
identifiers.

## 4.5 Ideas and progress page

### Purpose

Help the community see approved ideas and what is happening with them.

### Layout

-   Page heading and short introduction.
-   Search or simple filters, if needed.
-   Idea cards.
-   Current status.
-   Short approved description.
-   Responsible team or role, where appropriate.
-   Latest public progress update.
-   Voting action when voting is open.

### Idea card content

-   Idea title.
-   Brief description.
-   Status chip.
-   Submission or publication date, where appropriate.
-   Responsible team/role.
-   Latest public update.
-   Vote button or vote count, depending on poll settings.

### Status design

Use the exact five workflow labels: 1. Suggested 2. Under Discussion 3.
Approved 4. In Progress 5. Done

Each status must have both a text label and a visual treatment. Never
rely on colour alone.

### Filtering

Possible filters: - All ideas. - Suggested. - Under Discussion. -
Approved. - In Progress. - Done.

Only approved-for-public-display content should be visible on this page.

## 4.6 Voting and polls

### Layout

-   Poll or idea question.
-   Short context explaining what is being decided.
-   Available options or eligible idea.
-   Vote action.
-   Closing date or poll status, if configured.
-   Results area, shown according to poll settings.

### Interaction

-   Confirm the selected option before final submission where accidental
    voting is possible.
-   Show a clear success state after a vote is recorded.
-   Explain if voting is closed or the contributor has already voted
    under the chosen privacy-preserving method.
-   Do not request a name or student ID for public voting.
-   Clearly explain that anonymous voting controls may reduce duplicate
    voting but cannot guarantee identity-level uniqueness without
    collecting or verifying identity.

## 4.7 Activities and clubs

### Layout

-   Upcoming events and activities.
-   Calendar or list view; default to a simple list on mobile.
-   Club cards grouped by interest.
-   Peer-learning sessions.
-   Date, time, location within the centre and short description.
-   Suitable participation information supplied by staff.

### Interactions

-   Filter by activity type or date.
-   Open an activity for more information.
-   Display changes or cancellations clearly.
-   Do not expose attendee lists publicly.

## 4.8 Shared-responsibility rota

### Layout

-   Task name.
-   Short explanation.
-   Date or schedule.
-   Responsible team or group.
-   Status such as Upcoming or Completed.
-   Optional notes.

Use supportive language such as **Shared responsibilities** rather than
language that feels punitive. Avoid public individual performance
indicators.

## 4.9 Youth Leadership area

### Overview

Explain the role of the Youth Leadership Group and how young people can
participate.

### Meetings

Each meeting record should include: - Meeting date. - Agenda. -
Discussion summary. - Decisions. - Follow-up actions. - Responsible role
or team. - Action status.

### Youth Space Charter

Display the current charter in readable sections: - Respect. -
Inclusion. - Safety. - Cleanliness. - Shared responsibility.

Staff or authorised users can edit the charter according to permissions.
Show the current published version to public users.

### Change the Space

Show proposals, approved changes and completed improvements. Use
before-and-after images only when appropriate consent and privacy checks
have been completed.

## 4.10 Digital noticeboard

### Purpose

Present approved and current centre information in a simple format
suitable for phones and centre display screens.

### Content order

1.  Important approved announcement.
2.  Upcoming activities and events.
3.  Clubs and peer-learning sessions.
4.  Current approved ideas and progress.
5.  Completed activities and improvements.
6.  Next Youth Leadership Group meeting.

### Display behaviour

-   Use large readable text for screen-display mode.
-   Use compact cards on phones.
-   Clearly show dates and whether information is current.
-   Remove or archive expired announcements according to staff settings.
-   Never automatically publish an unmoderated submission.

## 4.11 Staff dashboard

### Overview cards

Show aggregate metrics: - Ideas received. - Votes and poll responses. -
Completion rate. - Student submissions. - Local Community Member
submissions. - Activities and events. - Improvements completed.

### Dashboard sections

-   Pending moderation queue.
-   Ideas requiring an update.
-   Upcoming activities.
-   Upcoming meetings.
-   Recent completed improvements.
-   Monthly Youth Voice Report.

### Charts and reporting

-   Use simple charts with clear labels.
-   Provide a text summary for each important chart.
-   Use aggregate counts only.
-   Avoid narrow filters or small-group breakdowns that could reveal an
    anonymous contributor.
-   Do not show individual youth rankings or scores.

## 4.12 Moderation queue

### Queue item

Show only information needed for review: - Submission text and type. -
Self-selected contributor category. - Submission date. - Anonymous
indicator. - Moderation status.

### Review actions

-   Approve for public display.
-   Reject.
-   Request changes only if a safe and appropriate follow-up route
    exists.

### Moderation detail

-   Keep internal notes private.
-   Record the authorised moderator and decision time.
-   Provide clear warnings before publishing content.
-   Do not expose sensitive content in public previews or analytics.
-   Provide a restricted escalation route for safeguarding concerns.

## 4.13 Youth-leader dashboard

### Overview cards

-   Upcoming meeting.
-   Open follow-up actions.
-   Activities being coordinated.
-   Shared responsibilities.
-   Current centre improvements.

### Design rules

-   Show only information permitted for the signed-in youth leader's
    role.
-   Keep private staff moderation information hidden.
-   Use team and role labels where public attribution is unnecessary.
-   Avoid individual performance scores.

------------------------------------------------------------------------

## 5. User Flows

### 5.1 Public anonymous contribution flow

Home → Share Your Voice → Select Student or Local Community Member →
Select submission type → Complete form → Choose Submit anonymously →
Review privacy note → Submit → Confirmation → Staff moderation queue.

### 5.2 Approved idea flow

Moderation queue → Staff review → Approve → Public idea page →
Discussion and voting as configured → Idea-to-Action Tracker → Progress
updates → Done → Noticeboard and impact reporting.

### 5.3 Voting flow

Public home or Ideas page → Open poll or eligible idea → Read context →
Select option → Submit vote → Confirmation → Results, if enabled.

### 5.4 Staff publishing flow

Staff sign-in → Moderation or content management → Review content →
Approve → Preview public presentation → Publish → Public page or
noticeboard update.

### 5.5 Youth leadership flow

Youth-leader sign-in → Dashboard → Open meeting → Review agenda → Record
permitted discussion and decisions → Create follow-up actions → Track
actions → Share approved summary.

------------------------------------------------------------------------

## 6. Visual Design System

The visual system should be warm, energetic and calm. It should feel
appropriate for a community youth centre and remain readable in bright
rooms, on small screens and on centre display screens.

### 6.1 Colour direction

Use a restrained palette with one primary colour, one supportive accent,
neutral backgrounds and clear status colours.

Suggested starting palette (subject to brand review): - Primary: deep
teal or blue-green for trust, participation and navigation. - Secondary:
warm amber for highlights and calls to action. - Accent: soft coral for
selected visual emphasis. - Background: warm off-white or very light
neutral. - Surface: white or neutral cards. - Main text: dark
charcoal. - Secondary text: medium neutral grey. - Success: accessible
green. - Warning: accessible amber. - Error: accessible red.

Do not use colour as the only status signal. Verify contrast before
implementation. The palette is a proposal, not an assertion about the
centre's official brand.

### 6.2 Typography

-   Use a highly readable sans-serif typeface.
-   Use a clear hierarchy: page title, section heading, card heading,
    body text, helper text.
-   Keep body text comfortably readable on mobile.
-   Avoid long blocks of all-capital text.
-   Support text resizing without breaking layouts.

### 6.3 Spacing and layout

-   Use a consistent spacing scale based on multiples of 4 or 8 pixels.
-   Use generous spacing around forms and primary actions.
-   Prefer a single-column layout on phones.
-   Use cards to group related information.
-   Avoid dense dashboard layouts on small screens.
-   Keep primary actions visible without excessive scrolling.

### 6.4 Shape and elevation

-   Use moderately rounded corners for cards and buttons.
-   Use subtle borders and restrained shadows.
-   Maintain clear separation between interactive and non-interactive
    content.
-   Avoid excessive decorative gradients, animation or visual effects.

### 6.5 Iconography

-   Use a consistent outline icon family.
-   Pair icons with text labels.
-   Do not rely on emoji as the only navigation or status indicator.
-   Use familiar icons for ideas, calendar, voting, clubs, meetings,
    noticeboard and settings.

### 6.6 Photography and illustration

-   Use authentic, inclusive images of activities and spaces only when
    the centre has permission to use them.
-   Prefer images of the environment, materials and activities when
    consent for identifiable people is unavailable.
-   Optimise images for mobile performance.
-   Provide meaningful alternative text.
-   Do not use imagery that stereotypes young people or community
    members.

------------------------------------------------------------------------

## 7. Reusable UI Components

Build a consistent component library.

### 7.1 Navigation components

-   Public header.
-   Mobile navigation.
-   Authenticated sidebar or top navigation.
-   Breadcrumbs for admin sections.
-   Centre identity selector for authorised multi-centre staff.

### 7.2 Content components

-   Announcement card.
-   Idea card.
-   Activity card.
-   Club card.
-   Meeting summary card.
-   Improvement card.
-   Noticeboard item.
-   Charter section.

### 7.3 Form components

-   Text input.
-   Text area.
-   Selectable category card.
-   Submission type card.
-   Checkbox or toggle.
-   Date and time controls.
-   File/image upload control, if enabled.
-   Inline validation message.
-   Privacy helper text.
-   Submission confirmation panel.

### 7.4 Workflow components

-   Status chip.
-   Five-stage progress indicator.
-   Progress timeline.
-   Responsibility label.
-   Progress update item.
-   Moderation action panel.
-   Voting option card.
-   Poll result display.

### 7.5 Dashboard components

-   Metric card.
-   Simple bar or line chart.
-   Filter control.
-   Search field.
-   Data table.
-   Empty state.
-   Loading state.
-   Error state.

### 7.6 Component behaviour

-   Every interactive component must have hover, focus, active, disabled
    and error states where relevant.
-   Use consistent button labels and action placement.
-   Confirm destructive or irreversible administrative actions.
-   Provide accessible names and keyboard operation.

------------------------------------------------------------------------

## 8. Responsive Design

### 8.1 Mobile-first approach

The public experience is primarily designed for mobile because QR access
is a central entry point.

### 8.2 Small screens

-   Single-column layout.
-   Large tap targets.
-   Short forms.
-   Sticky or easily reachable primary action where useful.
-   Simple list views instead of complex calendars or wide tables.
-   Avoid horizontal scrolling for essential content.

### 8.3 Tablet

-   Use two-column layouts where content benefits from comparison.
-   Keep forms narrow enough to read.
-   Allow dashboard cards to wrap naturally.

### 8.4 Desktop

-   Use a wider content area with a readable maximum width.
-   Staff and youth-leader workspaces may use side navigation.
-   Use tables for administrative lists where they improve scanning.
-   Keep public pages visually simple rather than turning them into
    admin-style dashboards.

### 8.5 Centre display screens

-   Provide a noticeboard display mode with large type.
-   Use high contrast and simple content blocks.
-   Avoid controls that require touch when the display is only for
    viewing.
-   Ensure the screen does not show private or unapproved information.

------------------------------------------------------------------------

## 9. Accessibility and Inclusive Design

The product should target WCAG 2.2 AA as the design and implementation
goal.

Requirements: - Strong text and control contrast. - Keyboard-accessible
navigation and forms. - Visible focus indicators. - Proper labels for
every input. - Semantic headings and page structure. - Screen-reader
announcements for success and error messages. - Text alternatives for
meaningful images. - Captions or transcripts for any future audio/video
content. - No colour-only status communication. - Support browser zoom
and text resizing. - Plain-language instructions. - Avoid time limits
for ordinary submissions. - Avoid motion that cannot be reduced or
disabled. - Use clear and respectful language across all user groups.

------------------------------------------------------------------------

## 10. Interaction States and Feedback

Every major screen should define the following states.

### 10.1 Loading

Show a concise loading indicator and retain the page context. Avoid
blank screens.

### 10.2 Empty

Explain what belongs in the section and provide a relevant next action.
Example: "There are no approved ideas to show yet. Share an idea to get
started."

### 10.3 Success

Confirm the action only after the system has saved it successfully.

### 10.4 Validation error

Explain what needs correction in plain language and preserve entered
information.

### 10.5 Network or server error

Explain that the action was not confirmed as saved. Offer a safe retry
and avoid creating duplicate submissions when possible.

### 10.6 Permission denied

Explain that the signed-in role does not have access and provide a route
back to an allowed section.

### 10.7 Closed or expired poll

Show that voting is no longer available and, if configured, show the
final approved result.

### 10.8 Moderation pending

Explain that the submission is awaiting review and is not yet public.

------------------------------------------------------------------------

## 11. Privacy and Safeguarding in the Interface

1.  Explain the Student and Local Community Member choice as
    self-selected.
2.  Do not use language such as "verified student" or "verified local
    resident."
3.  Keep anonymous submission genuinely anonymous; do not add hidden
    name, phone, email, student ID, IP-based identity or
    device-fingerprint fields for contributor profiling.
4.  Explain that the selected category may be used for aggregate
    reporting.
5.  Remind contributors not to include private personal information in
    free-text submissions.
6.  Show only approved content on public pages.
7.  Keep moderation notes, staff-only records and safeguarding
    escalations private.
8.  Do not display public attendee lists.
9.  Do not create public profiles, individual rankings or youth
    performance scores.
10. Do not provide public direct messaging.
11. Use appropriate consent checks before displaying identifiable photos
    or stories.
12. Make staff support/contact information available for concerns that
    should not be placed in a public suggestion form.
13. Avoid analytics filters that reveal a person's contribution through
    a very small group.
14. Use neutral, non-judgemental language when content is rejected or
    needs review.

------------------------------------------------------------------------

## 12. Content and Microcopy Guidelines

### 12.1 Voice and tone

Use language that is: - Friendly. - Respectful. - Encouraging. -
Direct. - Inclusive. - Easy to understand.

Avoid language that sounds bureaucratic, judgemental or overly childish.

### 12.2 Suggested interface copy

**Public home heading:** "Your Centre. Your Voice. Your Ideas."

**Primary action:** "Share Your Voice"

**Category prompt:** "How would you like to participate?"

**Student option:** "I am a student who participates in or uses this
centre."

**Community option:** "I am part of the local community around this
centre."

**Anonymous option:** "Submit anonymously"

**Anonymous helper:** "We do not need your name or contact details. Your
selected group category may be included in overall participation
counts."

**Moderation note:** "Your contribution will be reviewed by the centre
team before it is shared publicly."

**Success heading:** "Thank you for sharing your voice."

**Tracker introduction:** "See what is happening with ideas shared by
the community."

**Completed status:** "Done"

### 12.3 Writing rules

-   Use short sentences.
-   Explain unfamiliar terms.
-   Use the same name for the same feature everywhere.
-   Use "Student" and "Local Community Member" consistently.
-   Use "Suggested," "Under Discussion," "Approved," "In Progress" and
    "Done" exactly for tracker stages.
-   Do not promise that every suggestion will be implemented.
-   Explain that ideas are reviewed and decisions may depend on safety,
    resources and centre priorities.

------------------------------------------------------------------------

## 13. Design for Performance and Low Connectivity

-   Keep the public home page lightweight.
-   Load images only when needed.
-   Use compressed image formats and sensible dimensions.
-   Avoid autoplay video and heavy animation.
-   Keep JavaScript bundles small.
-   Use pagination or incremental loading for long lists.
-   Provide clear retry behaviour when the network fails.
-   Avoid showing success until data is saved.
-   Consider caching public, approved noticeboard content where
    technically appropriate.
-   Do not cache private staff records on shared devices.

------------------------------------------------------------------------

## 14. Design Handoff and Implementation Guidance

### 14.1 Design deliverables

The design and development process should produce: - Public mobile
wireframes. - Public desktop layouts. - Student/community
category-selection screen. - Anonymous submission form and
confirmation. - Ideas and progress views. - Voting and poll screens. -
Activities, clubs and calendar views. - Youth-leader dashboard and
meeting screens. - Staff dashboard and moderation queue. - Noticeboard
phone and display-screen modes. - Component library and design tokens. -
Responsive behaviour specifications. - Accessibility review checklist.

### 14.2 Implementation principles

-   Reuse components rather than creating one-off styles for every page.
-   Keep public and admin layouts separate.
-   Keep content and translations separate from application logic.
-   Enforce permissions on the server.
-   Treat the database as the source of truth for submissions,
    moderation, votes and progress.
-   Do not simulate persistence in the production implementation.
-   Use seeded fictional example data for demonstrations and testing.
-   Do not use real young people's personal information in demo content.

### 14.3 Design-to-development acceptance

The design is ready for implementation when: 1. All three user
experience modes are mapped. 2. All six core modules have screen-level
layouts. 3. The six additional features have clear placement within
existing modules. 4. The Student / Local Community Member selection is
included in the public submission flow. 5. Anonymous submission and its
privacy explanation are clearly designed. 6. All five tracker statuses
have consistent visual and text treatments. 7. Moderation and
approved-publication states are defined. 8. Mobile, tablet, desktop and
noticeboard display behaviours are specified. 9. Loading, empty,
success, error and permission states are designed. 10. Accessibility and
safeguarding requirements are included in component and screen designs.

------------------------------------------------------------------------

## 15. Open Design Decisions

Confirm these during visual design and prototyping: - Official centre
branding, logo and colours. - Preferred local languages for the first
release. - Whether the public home page should show a calendar or a
simpler upcoming-events list by default. - Whether voting results are
visible immediately or only after a poll closes. - Which meeting records
can be public and which must remain restricted. - Whether image uploads
are enabled in the first release. - The exact staff and youth-leader
permission boundaries. - The layout and technical requirements of the
centre display screen.

Until confirmed, use the visual direction and interaction rules in this
document as the baseline.

------------------------------------------------------------------------

## 16. Final Design Statement

The Youth Leadership of the Centre interface should make participation
feel easy, safe and worthwhile. A student or local community member
should be able to scan a QR code, choose their self-selected contributor
category, share an idea anonymously and understand what happens next.
Youth leaders should have clear tools to organise decisions and shared
action. Staff should be able to moderate content, support safeguarding
and maintain the platform without technical complexity.

The design should consistently communicate one message:

**This is your centre. Your voice matters. You can help shape what
happens here.**
