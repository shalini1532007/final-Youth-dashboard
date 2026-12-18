# API Design Document

**Project:** Youth Leadership of the Centre\
**Platform:** Youth Space Digital Dashboard\
**Version:** 1.0\
**Status:** Initial API specification\
**Backend:** Supabase + PostgreSQL + Supabase Edge Functions\
**Frontend:** React + Vite + TypeScript

------------------------------------------------------------------------

## 1. Purpose

This document defines how the Youth Leadership of the Centre frontend
communicates with its backend services.

It describes: - API design principles and conventions. - Public,
youth-leader, and staff operations. - Authentication and
authorization. - Request and response formats. - Validation and error
handling. - Privacy, safeguarding, and database security. - Suggested
implementation and testing order.

The API supports the project's central principle: **From Participants to
Co-Creators.**

## 2. API design principles

1.  **Privacy by default:** Public contributors should not need to
    provide a name, phone number, email address, or student ID.
2.  **Moderation before publication:** Public submissions are never
    automatically published.
3.  **Server-side authorization:** Permissions are enforced by trusted
    backend code and PostgreSQL Row Level Security (RLS), not just by
    hiding frontend controls.
4.  **Centre-level separation:** Every centre-owned record is scoped to
    a `centre_id`.
5.  **Minimal data collection:** Collect only what is needed to operate
    the feature safely.
6.  **Predictable responses:** Use consistent JSON response and error
    formats.
7.  **Accessible and mobile-friendly:** Keep payloads small and support
    clear validation messages.
8.  **No privileged secrets in the browser:** Supabase service-role keys
    and other server secrets must never be included in frontend code.

## 3. API architecture

The application uses two backend access patterns:

-   **Supabase client:** Suitable for sign-in and carefully permissioned
    reads protected by RLS.
-   **Supabase Edge Functions:** Used for trusted operations such as
    public submissions, moderation, status transitions, poll voting, and
    other actions that require server-side validation or controlled
    writes.

``` text
React + Vite frontend
        |
        | HTTPS
        v
Supabase Auth --------------------+
        |                         |
        v                         v
Supabase Edge Functions       Supabase client
        |                         |
        +------------+------------+
                     |
                     v
             PostgreSQL database
               + RLS policies
```

The frontend may use the Supabase anonymous/public key intended for
browser use. RLS must protect all exposed tables. The service-role key
is server-only.

## 4. Base URL and conventions

For Supabase Edge Functions, the base URL follows this pattern:

``` text
https://<project-ref>.supabase.co/functions/v1
```

Example function path:

``` text
POST /public-submit
```

General conventions:

  -----------------------------------------------------------------------
  Item                                Convention
  ----------------------------------- -----------------------------------
  Transport                           HTTPS only

  Data format                         JSON

  Character encoding                  UTF-8

  Dates and times                     ISO 8601 in UTC

  IDs                                 UUID

  Field naming                        `snake_case` in API payloads

  Pagination                          `limit` and `cursor` where
                                      applicable

  Content type                        `application/json`

  Versioning                          Keep function contracts
                                      backward-compatible; introduce
                                      `/v2` or a new function for
                                      breaking changes
  -----------------------------------------------------------------------

All examples below are proposed contracts. They should be implemented
and tested against the final database schema before production.

## 5. Authentication and roles

### 5.1 Public contributors

Public contributors can: - View approved ideas, announcements,
activities, and centre information. - Submit an idea, suggestion,
activity proposal, feedback item, or space-change proposal. -
Participate in eligible polls.

They do not need an account to use the public contribution flow.

The submission form must offer: - `contributor_category`: `student` or
`local_community_member`. - `is_anonymous`: `true` or `false`.

The category is self-selected and is not identity-verified. If a
contributor chooses anonymous submission, the API must not require or
store their name or contact details.

### 5.2 Youth leaders

Youth leaders sign in using Supabase Auth. Their access is limited to
the centre or centres to which they are assigned.

Depending on assigned permissions, they may: - View youth-leadership
meeting information. - Add agenda items. - Record approved meeting
decisions. - Update assigned follow-up actions. - Help manage approved
activities or clubs.

Youth leaders must not automatically receive access to private
safeguarding notes or staff-only moderation records.

### 5.3 Staff

Staff sign in using Supabase Auth and receive centre-scoped permissions.

Staff permissions may include: - Review and moderate submissions. -
Manage ideas and status changes. - Manage activities, clubs, events, and
rotas. - Manage youth meetings and charter versions. - Publish
announcements. - View permitted dashboard reports.

Use explicit role and permission checks. Do not assume every staff
member should have access to every centre.

### 5.4 Authentication header

For authenticated Edge Function requests:

``` http
Authorization: Bearer <supabase_access_token>
Content-Type: application/json
```

The backend must verify the token and look up the user's active centre
membership and permissions. Never trust a role or `centre_id` supplied
by the browser without checking it against trusted membership records.

## 6. Common response formats

### 6.1 Successful response

``` json
{
  "data": {
    "id": "00000000-0000-4000-8000-000000000001",
    "status": "received"
  },
  "error": null,
  "meta": {
    "request_id": "server-generated-request-id"
  }
}
```

### 6.2 Error response

``` json
{
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the highlighted fields.",
    "fields": {
      "title": "A title is required."
    }
  },
  "meta": {
    "request_id": "server-generated-request-id"
  }
}
```

Do not return database stack traces, secrets, internal moderation notes,
or private records in error messages.

### 6.3 Pagination

For list endpoints, use a bounded `limit` and cursor-based pagination
where practical.

Example:

``` json
{
  "data": [],
  "error": null,
  "meta": {
    "next_cursor": "opaque-cursor-or-null",
    "limit": 20
  }
}
```

The server must enforce a maximum page size, for example 50 records.

## 7. Public API endpoints

Public endpoints must return only information approved for public
display. They must never expose pending or rejected submissions,
internal staff notes, private meeting records, or contributor identity
details.

### 7.1 Get public centre information

**Method:** `GET`\
**Function:** `public-centre`\
**Purpose:** Retrieve public centre details and public configuration.

Example request:

``` http
GET /public-centre?centre_slug=centre-example
```

Example response:

``` json
{
  "data": {
    "centre_name": "Example Youth Centre",
    "centre_slug": "centre-example",
    "public_language": "en",
    "available_languages": ["en", "kn"]
  },
  "error": null
}
```

Only publish fields intentionally designated as public.

### 7.2 Get approved ideas

**Method:** `GET`\
**Function:** `public-ideas`\
**Purpose:** List ideas that are approved for public viewing.

Example request:

``` http
GET /public-ideas?centre_slug=centre-example&limit=20
```

Example response:

``` json
{
  "data": [
    {
      "id": "00000000-0000-4000-8000-000000000002",
      "title": "Create a reading corner",
      "description": "A quiet area where young people can read.",
      "status": "under_discussion",
      "vote_count": 12,
      "created_at": "2026-12-01T10:00:00Z"
    }
  ],
  "error": null,
  "meta": {
    "next_cursor": null,
    "limit": 20
  }
}
```

Only the five approved tracker stages are valid: 1. `suggested` 2.
`under_discussion` 3. `approved` 4. `in_progress` 5. `done`

A public list should include only records approved for publication. If a
submitted item is awaiting moderation, it must not appear.

### 7.3 Submit an idea or feedback item

**Method:** `POST`\
**Function:** `public-submit`\
**Purpose:** Accept a public contribution for staff moderation.

Example request:

``` json
{
  "centre_slug": "centre-example",
  "submission_type": "idea",
  "contributor_category": "student",
  "is_anonymous": true,
  "title": "Create a reading corner",
  "description": "Could we have a quiet area with books?"
}
```

Allowed `submission_type` values: - `idea` - `activity_suggestion` -
`feedback` - `space_change`

Allowed `contributor_category` values: - `student` -
`local_community_member`

Example response:

``` json
{
  "data": {
    "submission_id": "00000000-0000-4000-8000-000000000003",
    "status": "received",
    "message": "Thank you. Your contribution has been sent for review."
  },
  "error": null
}
```

Backend requirements: - Validate the centre slug and submission type. -
Validate and length-limit text fields. - Apply rate limiting and abuse
controls that do not rely on hidden identity tracking. - Store the
submission as pending moderation. - Do not publish it automatically. -
Do not request identity details for anonymous submissions. - Do not echo
private metadata in the response. - Return a generic confirmation that
does not reveal whether another person's submission exists.

### 7.4 Get public activities and events

**Method:** `GET`\
**Function:** `public-activities`

Example request:

``` http
GET /public-activities?centre_slug=centre-example&limit=20
```

Example response:

``` json
{
  "data": [
    {
      "id": "00000000-0000-4000-8000-000000000004",
      "title": "Community art afternoon",
      "description": "A collaborative art activity.",
      "starts_at": "2026-12-20T10:00:00Z",
      "ends_at": "2026-12-20T12:00:00Z",
      "location_label": "Main activity room"
    }
  ],
  "error": null
}
```

Return only activities approved for public display. Do not include
private participant lists.

### 7.5 Get public announcements

**Method:** `GET`\
**Function:** `public-announcements`

Example request:

``` http
GET /public-announcements?centre_slug=centre-example
```

Example response:

``` json
{
  "data": [
    {
      "id": "00000000-0000-4000-8000-000000000005",
      "title": "Next youth meeting",
      "body": "The next youth meeting will take place this month.",
      "published_at": "2026-12-10T09:00:00Z"
    }
  ],
  "error": null
}
```

Only active, approved announcements should be returned.

### 7.6 Get public idea tracker details

**Method:** `GET`\
**Function:** `public-idea-detail`

Example request:

``` http
GET /public-idea-detail?idea_id=00000000-0000-4000-8000-000000000002
```

Return the public title, description, current stage, public progress
updates, and permitted responsibility label. Do not return private staff
comments or personal contact details.

## 8. Voting and polls API

### 8.1 Get active polls

**Method:** `GET`\
**Function:** `public-polls`

Example response:

``` json
{
  "data": [
    {
      "id": "00000000-0000-4000-8000-000000000006",
      "question": "Which activity should we organise next?",
      "options": [
        {"id": "option-1", "label": "Art workshop"},
        {"id": "option-2", "label": "Reading circle"}
      ],
      "closes_at": "2026-12-31T18:00:00Z"
    }
  ],
  "error": null
}
```

### 8.2 Cast a vote

**Method:** `POST`\
**Function:** `cast-poll-vote`

Example request:

``` json
{
  "poll_id": "00000000-0000-4000-8000-000000000006",
  "option_id": "option-1",
  "ballot_token": "random-high-entropy-poll-scoped-token"
}
```

Example response:

``` json
{
  "data": {
    "accepted": true,
    "message": "Your vote has been recorded."
  },
  "error": null
}
```

Voting safeguards: - Generate a random, high-entropy, poll-scoped ballot
token on the client. - Store the token locally and send it with the
vote. - Store only a cryptographic hash of the token on the server. -
Enforce uniqueness for the poll and token hash in the database. - Do not
use IP addresses, device fingerprints, or covert tracking to infer
identity. - Do not claim this guarantees one vote per person. Clearing
browser storage or using another device may allow another vote. -
Validate that the poll is active and the option belongs to that poll. -
Apply rate limits and basic abuse protection. - Keep any public result
aggregate-only and suppress small breakdowns that could identify
contributors.

## 9. Staff API endpoints

All staff endpoints require a valid Supabase access token and an active
membership with the required permission for the requested centre.

### 9.1 List moderation queue

**Method:** `GET`\
**Function:** `staff-moderation-queue`

Example request:

``` http
GET /staff-moderation-queue?centre_id=<uuid>&status=pending&limit=20
```

Response should include only fields staff need to review the submission.
Private safeguarding information, if any, must be handled separately
with more restrictive access.

### 9.2 Moderate a submission

**Method:** `POST`\
**Function:** `staff-moderate-submission`

Example request:

``` json
{
  "centre_id": "00000000-0000-4000-8000-000000000010",
  "submission_id": "00000000-0000-4000-8000-000000000003",
  "decision": "approve",
  "public_content": {
    "title": "Create a reading corner",
    "description": "A quiet area where young people can read."
  }
}
```

Allowed decisions: - `approve` - `reject`

A request-changes workflow should be enabled only if the centre has a
safe, privacy-conscious way to contact the contributor. Do not require
contact information merely to support this feature.

On approval, the backend should create or update the appropriate
public-facing record in a transaction and record the moderation action.
On rejection, the content must remain unavailable publicly.

### 9.3 Update idea stage

**Method:** `POST`\
**Function:** `staff-update-idea-status`

Example request:

``` json
{
  "centre_id": "00000000-0000-4000-8000-000000000010",
  "idea_id": "00000000-0000-4000-8000-000000000002",
  "new_status": "in_progress",
  "public_update": "The youth team has started preparing the reading area."
}
```

Only these transitions/stages may be used: - `suggested` -
`under_discussion` - `approved` - `in_progress` - `done`

The backend must validate the current stage, requested stage, staff
permission, and centre ownership. Every accepted change must create a
status-history record. The public update must be separately checked for
suitability before publication.

### 9.4 Create or update an activity

**Method:** `POST`\
**Function:** `staff-save-activity`

Example request:

``` json
{
  "centre_id": "00000000-0000-4000-8000-000000000010",
  "title": "Community art afternoon",
  "description": "A collaborative art activity.",
  "starts_at": "2026-12-20T10:00:00Z",
  "ends_at": "2026-12-20T12:00:00Z",
  "is_public": true
}
```

Validate dates, centre ownership, required fields, and the staff
member's permission. Public visibility must require approval according
to the centre's publishing workflow.

### 9.5 Create an announcement

**Method:** `POST`\
**Function:** `staff-create-announcement`

Example request:

``` json
{
  "centre_id": "00000000-0000-4000-8000-000000000010",
  "title": "Next youth meeting",
  "body": "The next youth meeting will take place this month.",
  "publish": true
}
```

Only authorised staff may publish. Store who approved or published the
item and when.

### 9.6 Retrieve dashboard metrics

**Method:** `GET`\
**Function:** `staff-dashboard-metrics`

Example request:

``` http
GET /staff-dashboard-metrics?centre_id=<uuid>
```

Possible response:

``` json
{
  "data": {
    "ideas_received": 42,
    "ideas_completed": 15,
    "activities_published": 8,
    "active_clubs": 3,
    "participation_by_category": {
      "student": 20,
      "local_community_member": 12
    }
  },
  "error": null
}
```

These are illustrative fields, not real project statistics. The API must
return actual database aggregates. Suppress or combine small groups
where a breakdown could identify a contributor. Explain that contributor
categories are self-selected and not verified.

## 10. Youth leadership API endpoints

These endpoints require a youth-leader or staff membership with the
relevant centre-scoped permission.

Suggested functions: - `youth-meetings` --- list meetings that the
caller is allowed to view. - `youth-meeting-detail` --- retrieve
permitted agenda items and published outcomes. - `youth-add-agenda-item`
--- submit an agenda item. - `youth-record-decision` --- record a
decision where permitted. - `youth-follow-up-action` --- update an
assigned action. - `staff-publish-meeting-outcome` --- publish an
approved, suitable meeting summary.

Safeguarding-sensitive discussions and private notes must never be
included in public meeting endpoints. Do not expose sensitive
participant details in meeting records.

## 11. Space management API endpoints

Suggested functions: - `public-clubs` --- list approved clubs. -
`public-peer-learning` --- list approved peer-learning sessions. -
`public-rota` --- show the public, non-personal shared-responsibility
rota. - `staff-save-club` --- create or update a club. -
`staff-save-peer-learning` --- create or update a peer-learning
session. - `staff-save-rota` --- manage shared responsibilities. -
`staff-space-proposal-review` --- review space-change proposals. -
`staff-record-improvement` --- record an approved improvement.

Public rota entries should use group or role labels rather than exposing
young people's personal details. Photos or stories must not be published
without appropriate consent and safeguarding review.

## 12. Validation rules

Validate input on both the frontend and backend. Backend validation is
authoritative.

Suggested initial limits (adjust after usability testing):

  Field                    Rule
  ------------------------ ---------------------------------------------
  `centre_slug`            Required; valid configured centre
  `submission_type`        Must be one of the allowed values
  `contributor_category`   `student` or `local_community_member`
  `is_anonymous`           Boolean
  `title`                  Required for submissions; 3--120 characters
  `description`            Required; 10--2,000 characters
  `public_update`          Maximum 1,000 characters
  `limit`                  Positive integer; maximum 50
  `starts_at`              Valid ISO 8601 date-time
  `ends_at`                Must be later than `starts_at`

Also: - Reject unexpected fields where practical. - Trim leading and
trailing whitespace. - Escape or safely render user-generated text to
prevent cross-site scripting. - Do not treat frontend validation as a
security boundary. - Avoid collecting sensitive personal information in
free-text fields; display a reminder not to include it.

## 13. Error codes

  HTTP status   Error code              Meaning
  ------------- ----------------------- --------------------------------------------
  400           `BAD_REQUEST`           Malformed or invalid request
  401           `UNAUTHENTICATED`       Sign-in required or token invalid
  403           `FORBIDDEN`             Caller lacks required permission
  404           `NOT_FOUND`             Resource not found or not visible
  409           `CONFLICT`              Duplicate vote or conflicting state change
  422           `VALIDATION_ERROR`      Field validation failed
  429           `RATE_LIMITED`          Too many requests
  500           `INTERNAL_ERROR`        Unexpected server error
  503           `SERVICE_UNAVAILABLE`   Temporary service issue

For public requests, avoid error messages that reveal whether private
records exist.

## 14. Security and privacy requirements

1.  Enable RLS on every exposed table.
2.  Scope all centre-owned data to the authenticated user's active
    centre membership.
3.  Keep service-role keys and secrets in server-side environment
    variables only.
4.  Verify authentication and permissions inside every protected Edge
    Function.
5.  Do not trust client-supplied role names, membership status, or
    centre access.
6.  Expose only approved content through public endpoints.
7.  Separate private moderation and safeguarding records from public
    content.
8.  Do not collect IP addresses, device fingerprints, or covert identity
    signals for voting or contributor categorisation.
9.  Do not log full submission bodies, ballot tokens, access tokens, or
    sensitive notes.
10. Use request IDs and minimal operational logs for troubleshooting.
11. Apply rate limits and input-size limits to public endpoints.
12. Use secure text rendering and validate any uploaded media.
13. Require appropriate consent and safeguarding review before
    publishing identifiable photos or stories.
14. Define retention and deletion procedures for submissions and
    moderation records.
15. Review RLS policies and Edge Function permissions before every
    production release.

## 15. Database relationship expectations

The API should align with the database design document. Core tables are
expected to include:

-   `centres`
-   `profiles`
-   `centre_memberships`
-   `submissions`
-   `moderation_actions`
-   `ideas`
-   `idea_status_history`
-   `idea_comments`
-   `polls`
-   `poll_options`
-   `votes`
-   `activities`
-   `clubs`
-   `peer_learning_sessions`
-   `responsibility_rota`
-   `space_change_proposals`
-   `space_improvements`
-   `improvement_media`
-   `youth_meetings`
-   `meeting_agenda_items`
-   `meeting_discussions`
-   `meeting_decisions`
-   `follow_up_actions`
-   `charter_versions`
-   `announcements`
-   `publication_records`
-   `report_snapshots`

Use UUID primary keys, foreign keys, timestamps, and `centre_id` on
centre-owned records. Use database constraints for allowed status values
and uniqueness rules. The final schema must be agreed before
implementing the functions.

## 16. Frontend service organisation

Suggested TypeScript service structure:

``` text
src/
  services/
    supabaseClient.ts
    publicCentreService.ts
    submissionService.ts
    ideaService.ts
    pollService.ts
    activityService.ts
    announcementService.ts
    moderationService.ts
    dashboardService.ts
    meetingService.ts
```

Example service pattern:

``` ts
import { supabase } from "./supabaseClient";

export async function submitPublicIdea(payload: {
  centre_slug: string;
  submission_type: "idea" | "activity_suggestion" | "feedback" | "space_change";
  contributor_category: "student" | "local_community_member";
  is_anonymous: boolean;
  title: string;
  description: string;
}) {
  const { data, error } = await supabase.functions.invoke(
    "public-submit",
    { body: payload }
  );

  if (error) {
    throw new Error("Your submission could not be sent. Please try again.");
  }

  return data;
}
```

The frontend should display a clear success message only after the
backend confirms acceptance. On failure, preserve the user's form
content locally in the current page state where safe, and offer a retry.
Do not persist sensitive free-text submissions in browser storage by
default.

## 17. Testing requirements

### Public API tests

-   A valid anonymous submission is accepted into moderation.
-   A submission with an invalid category or type is rejected.
-   Public endpoints never return pending or rejected submissions.
-   Public endpoints do not return private contributor information.
-   Invalid centre slugs are handled safely.
-   Oversized or malformed payloads are rejected.

### Voting tests

-   A valid vote is accepted.
-   Reuse of the same poll-scoped token hash is rejected.
-   A vote for an option belonging to another poll is rejected.
-   Closed polls reject votes.
-   Public results do not reveal individual votes.
-   Documentation does not claim identity-level uniqueness.

### Staff and youth-leader tests

-   Unauthenticated users cannot access protected functions.
-   A user cannot access a centre where they have no membership.
-   A youth leader cannot perform staff-only moderation.
-   A staff member without the required permission cannot publish.
-   Status changes create history records.
-   Private moderation and safeguarding data remain inaccessible to
    public roles.

### Operational tests

-   Rate limits work.
-   Errors do not expose secrets or stack traces.
-   Logs do not contain tokens or full sensitive submission bodies.
-   Requests work over HTTPS.
-   Pagination limits are enforced.

## 18. Recommended implementation sequence

1.  Confirm the database schema and RLS policies.
2.  Configure Supabase project environments and secrets.
3.  Implement authentication and centre membership checks.
4.  Implement public centre and approved-content read functions.
5.  Implement public submission and moderation workflow.
6.  Implement the five-stage idea tracker.
7.  Implement polls and privacy-conscious voting.
8.  Implement activities, clubs, rota, and announcements.
9.  Implement youth meetings and follow-up actions.
10. Implement dashboard aggregates and reports.
11. Run permission, privacy, validation, and abuse tests.
12. Deploy to a test centre and conduct user acceptance testing before
    wider rollout.

## 19. Open decisions before production

The project team should confirm: - Final centre identifiers and public
URL format. - Exact staff and youth-leader permission matrix. - Whether
public idea comments are included in the first release. - Whether polls
allow one selection or multiple selections. - Poll opening and closing
rules. - Retention periods for rejected submissions and moderation
records. - Media upload limits, consent process, and review workflow. -
Languages required for the first release. - Whether any contributor
follow-up process is needed and, if so, how it can be offered safely
without making contact details mandatory.

## 20. Final API design statement

The API will provide a secure, centre-scoped connection between the
Youth Leadership of the Centre frontend and its Supabase backend. It
will make it easy for students and local community members to share
ideas without unnecessary personal data, while ensuring that staff
moderation, youth leadership, voting, centre management, and public
updates operate with clear permissions and safeguarding protections.

**The API must support the project's central outcome: young people are
not only participants in the centre; they are co-creators of it.**
