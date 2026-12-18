# Database Design Document
## Youth Leadership of the Centre
**Document type:** Database Design Document  
**Version:** 1.0  
**Status:** Proposed database blueprint  
**Related document:** `prd.md`  
**Recommended database:** PostgreSQL (for example, Supabase PostgreSQL)

---

## 1. Purpose

This document defines the proposed database structure for the Youth Leadership of the Centre platform. It translates the product requirements into persistent data entities, relationships, access rules and implementation guidance.

The database must support:
- Multiple centres with separated centre data.
- QR-based public submissions without login.
- Student and Local Community Member submission categories.
- Anonymous submissions.
- Staff moderation and approved-content publishing.
- Ideas, voting and five-stage progress tracking.
- Activities, events, clubs, peer-learning sessions and responsibility rotas.
- Youth leadership meetings, decisions and follow-up actions.
- Youth Space Charter and centre-change proposals.
- Noticeboard announcements.
- Aggregate participation and impact reporting.
- Separate staff and youth-leader access.

The design prioritises data minimisation. It must not create hidden identity records for anonymous contributors.

---

## 2. Database Principles

1. **Centre separation:** Every centre-owned record must be associated with a `centre_id`.
2. **Least privilege:** Users can access only the centres and functions assigned to their role.
3. **Anonymous means anonymous:** Anonymous submissions must not require or store a name, phone number, email address, student ID, IP address or device fingerprint.
4. **Self-selected contributor category:** `student` and `local_community_member` are categories selected by the contributor, not verified identities.
5. **Moderation before publication:** Publicly visible content must have an approved moderation state.
6. **Separate public and private information:** Internal moderation notes and restricted meeting notes must never be exposed through public queries.
7. **Traceable changes:** Important staff and youth-leader actions should be recorded in an audit log.
8. **Aggregate analytics:** Reporting should describe centre-level participation and outcomes, not score or rank individual young people.
9. **Reusable centre configuration:** Centre names, language settings and public display preferences should be stored as configuration rather than hard-coded.
10. **Persistent records:** Submissions, votes, status changes, meeting decisions and administrative updates must persist in the database.

---

## 3. Recommended Technology

### 3.1 PostgreSQL
Use PostgreSQL as the primary relational database. It supports foreign keys, transactions, constraints, indexes, row-level security and reliable reporting queries.

### 3.2 Supabase (optional implementation)
Supabase can provide managed PostgreSQL, authentication, storage and row-level security. If another hosting provider is selected, retain the same logical schema and permission principles.

### 3.3 File storage
Store optional centre-space photos and approved attachments in private object storage. Store only their storage path and metadata in PostgreSQL. Do not store public URLs for unapproved images.

---

## 4. Entity Relationship Overview

The principal relationships are:

- One **centre** has many submissions, activities, events, clubs, meetings, announcements and users.
- One **submission** may have one moderation record and may become a tracked idea or space-change proposal.
- One **idea** has many status-history entries and progress comments.
- One **poll** has many options and votes.
- One **activity** may be linked to a club or event.
- One **meeting** has agenda items, decisions and follow-up actions.
- One **centre** has one or more versions of its Youth Space Charter.
- One **centre** has many responsibility rota tasks and improvement roadmap items.

The database should use UUID primary keys for records that may be created across centres or services.

---

## 5. Data Dictionary

### 5.1 `centres`
Stores each participating centre.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | TEXT | Required centre name |
| `slug` | TEXT | Unique public URL identifier |
| `description` | TEXT | Optional description |
| `timezone` | TEXT | Centre timezone |
| `default_language` | TEXT | Default interface language |
| `enabled_languages` | JSONB | Supported language codes |
| `is_active` | BOOLEAN | Whether centre is active |
| `created_at` | TIMESTAMPTZ | Creation time |
| `updated_at` | TIMESTAMPTZ | Last update |

### 5.2 `profiles`
Stores authenticated staff and youth-leader accounts. Public anonymous contributors do not get profile records.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key; matches authentication user ID |
| `display_name` | TEXT | Required for authorised account |
| `created_at` | TIMESTAMPTZ | Creation time |
| `updated_at` | TIMESTAMPTZ | Last update |

Do not add public contributor identity fields to this table.

### 5.3 `centre_memberships`
Connects an authenticated profile to a centre and role.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `profile_id` | UUID | FK to `profiles` |
| `role` | TEXT | `staff_admin` or `youth_leader` |
| `is_active` | BOOLEAN | Membership enabled |
| `created_at` | TIMESTAMPTZ | Creation time |

Unique constraint: (`centre_id`, `profile_id`).

### 5.4 `submissions`
Stores ideas, activity suggestions, feedback and space-change suggestions submitted through the public QR page.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `submission_type` | TEXT | `idea`, `activity`, `feedback`, `space_change` |
| `contributor_category` | TEXT | `student` or `local_community_member` |
| `is_anonymous` | BOOLEAN | Whether contributor chose anonymous submission |
| `content` | TEXT | Submission text |
| `moderation_status` | TEXT | `pending`, `approved`, `rejected`, `changes_requested` |
| `submitted_at` | TIMESTAMPTZ | Submission time |
| `moderated_at` | TIMESTAMPTZ | Nullable moderation time |
| `moderated_by` | UUID | Nullable FK to `profiles` |
| `public_title` | TEXT | Optional safe title shown after approval |

Important:
- `contributor_category` is self-selected and must not be described as verified.
- Do not store a name, email, phone number, student ID, IP address or device fingerprint for anonymous submissions.
- If the contributor chooses anonymous, do not create or link a profile.
- Keep internal moderation notes in a separate restricted table.
- Validate text length and sanitise content before display.

### 5.5 `moderation_records`
Stores restricted moderation decisions and internal notes.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `submission_id` | UUID | FK to `submissions` |
| `reviewed_by` | UUID | FK to `profiles` |
| `decision` | TEXT | `approved`, `rejected`, `changes_requested` |
| `internal_note` | TEXT | Restricted staff-only note |
| `created_at` | TIMESTAMPTZ | Review time |

Only authorised staff should read this table. Do not expose `internal_note` through public APIs.

### 5.6 `ideas`
Stores ideas selected for discussion and action tracking.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `source_submission_id` | UUID | Nullable FK to `submissions`; unique when present |
| `title` | TEXT | Required |
| `description` | TEXT | Required |
| `status` | TEXT | One of the five stages below |
| `responsibility_label` | TEXT | Team or role responsible |
| `target_date` | DATE | Optional |
| `completed_at` | TIMESTAMPTZ | Nullable |
| `created_at` | TIMESTAMPTZ | Creation time |
| `updated_at` | TIMESTAMPTZ | Last update |

Allowed statuses, in required order:
1. `suggested`
2. `under_discussion`
3. `approved`
4. `in_progress`
5. `done`

The interface should display these labels as “Suggested”, “Under Discussion”, “Approved”, “In Progress” and “Done”.

### 5.7 `idea_status_history`
Records every status transition.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `idea_id` | UUID | FK to `ideas` |
| `previous_status` | TEXT | Nullable for initial stage |
| `new_status` | TEXT | Required valid status |
| `changed_by` | UUID | FK to `profiles` |
| `change_note` | TEXT | Optional update |
| `created_at` | TIMESTAMPTZ | Change time |

### 5.8 `idea_comments`
Stores progress comments and updates.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `idea_id` | UUID | FK to `ideas` |
| `author_id` | UUID | FK to `profiles` |
| `comment` | TEXT | Required |
| `is_public` | BOOLEAN | Whether comment is suitable for public view |
| `created_at` | TIMESTAMPTZ | Creation time |

Private comments must not be returned by public endpoints.

### 5.9 `polls`
Stores community polls.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `title` | TEXT | Required |
| `description` | TEXT | Optional |
| `status` | TEXT | `draft`, `open`, `closed`, `published` |
| `starts_at` | TIMESTAMPTZ | Optional |
| `ends_at` | TIMESTAMPTZ | Optional |
| `results_public` | BOOLEAN | Whether results can be shown publicly |
| `created_by` | UUID | FK to `profiles` |
| `created_at` | TIMESTAMPTZ | Creation time |

### 5.10 `poll_options`
Stores options for each poll.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `poll_id` | UUID | FK to `polls` |
| `option_text` | TEXT | Required |
| `display_order` | INTEGER | Display order |

### 5.11 `poll_votes`
Stores votes without attaching them to a public contributor profile.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `poll_id` | UUID | FK to `polls` |
| `option_id` | UUID | FK to `poll_options` |
| `centre_id` | UUID | FK to `centres` |
| `voter_category` | TEXT | Optional self-selected category |
| `token_hash` | TEXT | Hash of one-time poll token, where token-based voting is used |
| `created_at` | TIMESTAMPTZ | Vote time |

Privacy and duplicate-vote design:
- Prefer one-time, random voting tokens distributed through a centre-managed process when stronger duplicate-vote resistance is needed without collecting identity.
- Store only a cryptographic hash of the token, not the raw token.
- Do not link the token to a submission, name, profile, student ID or contact details.
- Enforce uniqueness for (`poll_id`, `token_hash`) when token-based voting is used.
- If the project uses an open QR poll without issued tokens, explain that local-browser or session controls can discourage repeat voting but cannot reliably guarantee one-person-one-vote. Do not use IP addresses or device fingerprinting as a substitute for identity.
- The exact voting method is a product decision to confirm before implementation.

### 5.12 `activities`
Stores centre activities.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `title` | TEXT | Required |
| `description` | TEXT | Optional |
| `activity_type` | TEXT | Workshop, peer learning, club session, etc. |
| `starts_at` | TIMESTAMPTZ | Required |
| `ends_at` | TIMESTAMPTZ | Optional |
| `location_label` | TEXT | Optional centre location |
| `status` | TEXT | `draft`, `published`, `cancelled`, `completed` |
| `created_by` | UUID | FK to `profiles` |
| `created_at` | TIMESTAMPTZ | Creation time |

### 5.13 `clubs`
Stores interest-based clubs.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `name` | TEXT | Required |
| `description` | TEXT | Optional |
| `interest_area` | TEXT | Example: art, reading, music, games |
| `is_active` | BOOLEAN | Active status |
| `created_at` | TIMESTAMPTZ | Creation time |

### 5.14 `peer_learning_sessions`
Stores peer-learning sessions.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `club_id` | UUID | Nullable FK to `clubs` |
| `title` | TEXT | Required |
| `description` | TEXT | Optional |
| `starts_at` | TIMESTAMPTZ | Required |
| `ends_at` | TIMESTAMPTZ | Optional |
| `facilitator_label` | TEXT | Team or role label |
| `status` | TEXT | `planned`, `published`, `completed`, `cancelled` |

### 5.15 `responsibility_tasks`
Stores the shared-responsibility rota.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `task_title` | TEXT | Required |
| `description` | TEXT | Optional |
| `team_label` | TEXT | Shared team or role |
| `scheduled_date` | DATE | Optional |
| `status` | TEXT | `planned`, `in_progress`, `completed` |
| `created_by` | UUID | FK to `profiles` |
| `created_at` | TIMESTAMPTZ | Creation time |

Do not use this table to create individual performance scores or public rankings.

### 5.16 `meetings`
Stores Youth Leadership Group meetings.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `title` | TEXT | Required |
| `meeting_date` | TIMESTAMPTZ | Required |
| `agenda` | TEXT | Optional |
| `summary` | TEXT | Optional approved summary |
| `visibility` | TEXT | `internal`, `approved_public_summary` |
| `created_by` | UUID | FK to `profiles` |
| `created_at` | TIMESTAMPTZ | Creation time |

### 5.17 `meeting_decisions`
Stores decisions made during meetings.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `meeting_id` | UUID | FK to `meetings` |
| `decision_text` | TEXT | Required |
| `visibility` | TEXT | `internal`, `approved_public` |
| `created_at` | TIMESTAMPTZ | Creation time |

### 5.18 `meeting_actions`
Stores follow-up actions from meetings.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `meeting_id` | UUID | FK to `meetings` |
| `decision_id` | UUID | Nullable FK to `meeting_decisions` |
| `action_text` | TEXT | Required |
| `responsibility_label` | TEXT | Team or role responsible |
| `due_date` | DATE | Optional |
| `status` | TEXT | `pending`, `in_progress`, `done` |
| `created_at` | TIMESTAMPTZ | Creation time |

### 5.19 `charter_versions`
Stores versions of the Youth Space Charter.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `version_number` | INTEGER | Increases per centre |
| `charter_content` | JSONB or TEXT | Charter sections and wording |
| `status` | TEXT | `draft`, `published`, `archived` |
| `created_by` | UUID | FK to `profiles` |
| `published_at` | TIMESTAMPTZ | Nullable |
| `created_at` | TIMESTAMPTZ | Creation time |

### 5.20 `space_change_proposals`
Stores proposals to change the centre's physical or creative space.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `source_submission_id` | UUID | Nullable FK to `submissions` |
| `title` | TEXT | Required |
| `description` | TEXT | Required |
| `status` | TEXT | `suggested`, `under_discussion`, `approved`, `in_progress`, `done` |
| `responsibility_label` | TEXT | Optional team/role |
| `created_at` | TIMESTAMPTZ | Creation time |
| `completed_at` | TIMESTAMPTZ | Nullable |

### 5.21 `space_change_media`
Stores metadata for before-and-after photos or other approved media.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `proposal_id` | UUID | FK to `space_change_proposals` |
| `media_stage` | TEXT | `before` or `after` |
| `storage_path` | TEXT | Private storage object path |
| `caption` | TEXT | Optional |
| `approved_for_display` | BOOLEAN | Must be true before public display |
| `created_at` | TIMESTAMPTZ | Creation time |

### 5.22 `improvement_roadmap_items`
Stores centre improvement roadmap items. Where possible, link each item to an existing idea or space-change proposal rather than duplicating its description.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `idea_id` | UUID | Nullable FK to `ideas` |
| `space_change_proposal_id` | UUID | Nullable FK to `space_change_proposals` |
| `title` | TEXT | Required |
| `milestone` | TEXT | Optional |
| `target_date` | DATE | Optional |
| `status` | TEXT | `upcoming`, `approved`, `in_progress`, `completed` |
| `responsibility_label` | TEXT | Team or role |
| `display_order` | INTEGER | Roadmap order |

### 5.23 `announcements`
Stores approved noticeboard announcements.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `title` | TEXT | Required |
| `body` | TEXT | Required |
| `announcement_type` | TEXT | `announcement`, `event`, `activity`, `completed_activity`, `meeting` |
| `related_activity_id` | UUID | Nullable FK to `activities` |
| `status` | TEXT | `draft`, `approved`, `published`, `archived` |
| `publish_at` | TIMESTAMPTZ | Optional scheduled publication |
| `expires_at` | TIMESTAMPTZ | Optional expiry |
| `created_by` | UUID | FK to `profiles` |
| `approved_by` | UUID | Nullable FK to `profiles` |
| `created_at` | TIMESTAMPTZ | Creation time |

Only approved and currently published announcements should be returned to public noticeboard views.

### 5.24 `audit_logs`
Stores important administrative actions for accountability.

| Column | Type | Rules / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `centre_id` | UUID | FK to `centres` |
| `actor_profile_id` | UUID | FK to `profiles` |
| `action` | TEXT | Action name |
| `entity_type` | TEXT | Record type |
| `entity_id` | UUID | Affected record |
| `created_at` | TIMESTAMPTZ | Action time |

Do not put anonymous contributor identity information or full sensitive submission content in audit logs.

---

## 6. Relationship Summary

| Parent table | Child table | Relationship |
|---|---|---|
| `centres` | `submissions` | One-to-many |
| `centres` | `centre_memberships` | One-to-many |
| `profiles` | `centre_memberships` | One-to-many |
| `submissions` | `moderation_records` | One-to-many |
| `submissions` | `ideas` | One-to-zero/one |
| `ideas` | `idea_status_history` | One-to-many |
| `ideas` | `idea_comments` | One-to-many |
| `polls` | `poll_options` | One-to-many |
| `polls` | `poll_votes` | One-to-many |
| `activities` | `announcements` | One-to-many / optional link |
| `clubs` | `peer_learning_sessions` | One-to-many |
| `meetings` | `meeting_decisions` | One-to-many |
| `meetings` | `meeting_actions` | One-to-many |
| `space_change_proposals` | `space_change_media` | One-to-many |
| `ideas` | `improvement_roadmap_items` | One-to-many / optional link |

---

## 7. Voting Privacy and Duplicate-Vote Prevention

Anonymous QR access creates a design trade-off: the system should discourage repeat votes without identifying or tracking young people.

### Recommended approach: one-time poll tokens
1. Staff create a poll.
2. The centre generates random, single-use tokens for that poll.
3. Tokens are distributed through a centre-managed process.
4. The voter opens the QR poll and enters or scans a token.
5. The server validates the token and records its hash as used.
6. The raw token is not stored.
7. The vote is stored without a name, profile or submission link.

The token distribution process must not create a database mapping between a person's identity and their token. A token proves only that an unused token was presented; it does not prove a person's age, student status or identity.

### Alternative: open anonymous poll
For polls where issuing tokens is impractical, use a lightweight browser/session control only as a deterrent. Explain that it cannot guarantee one vote per person. Do not use IP addresses, device fingerprints or covert tracking to try to identify voters.

### Important constraints
- Never connect a vote to an anonymous suggestion record.
- Do not store raw voting tokens.
- Do not use student IDs, phone numbers or email addresses for public voting.
- Define poll opening and closing times.
- Prevent votes after a poll closes.
- Validate that the selected option belongs to the selected poll.
- Use a database transaction so a token cannot be consumed twice in concurrent requests.

---

## 8. Access Control and Row-Level Security

Use server-side authorisation and database row-level security (RLS) where supported.

### Public access
Public users may:
- Read approved public ideas and progress updates.
- Read published activities, events, clubs and noticeboard announcements.
- Submit new records through a controlled server endpoint.

Public users must not:
- Read pending or rejected submissions.
- Read moderation notes.
- Read staff profiles or private meeting records.
- Update idea statuses.
- Create announcements.
- Read private comments or internal audit logs.

### Youth-leader access
Youth leaders may access only the centre records and actions allowed by their membership role. They may help manage meetings, activities and follow-up actions where staff have granted permission.

### Staff access
Staff administrators may moderate submissions, manage centre content, assign responsibilities, publish approved content and view centre-level analytics.

### Service-role handling
Database service-role credentials must never be placed in browser code. Privileged operations must run on a trusted server.

---

## 9. Suggested Indexes and Constraints

Add indexes for common centre-scoped queries:
- `submissions(centre_id, submitted_at DESC)`
- `submissions(centre_id, moderation_status, submitted_at DESC)`
- `ideas(centre_id, status, updated_at DESC)`
- `idea_status_history(idea_id, created_at)`
- `idea_comments(idea_id, created_at)`
- `activities(centre_id, starts_at, status)`
- `polls(centre_id, status, starts_at)`
- `announcements(centre_id, status, publish_at)`
- `meetings(centre_id, meeting_date DESC)`
- `responsibility_tasks(centre_id, scheduled_date, status)`

Add constraints:
- Valid enum or CHECK constraints for status and category fields.
- Foreign keys for centre and parent-child relationships.
- Unique centre slug.
- Unique centre membership (`centre_id`, `profile_id`).
- Unique (`poll_id`, `token_hash`) for token-based votes.
- Ensure a poll option belongs to the poll being voted in, using server validation or a composite foreign-key design.
- Ensure only valid five-stage values are stored for idea status.

---

## 10. Reporting and Analytics

Analytics should be calculated from database records or maintained through carefully designed aggregate views.

Required aggregate metrics:
- Total submissions by centre.
- Submissions by type.
- Submissions by self-selected contributor category.
- Anonymous submission totals.
- Ideas by each of the five stages.
- Total votes and poll participation.
- Idea completion rate.
- Activities and events by status.
- Active clubs and peer-learning sessions.
- Completed responsibility tasks.
- Space-change proposals and completed improvements.
- Meeting counts and follow-up action status.

### Privacy safeguards for analytics
- Do not expose individual submission histories.
- Do not create individual participation profiles or scores.
- Suppress very small category breakdowns where they could make a contributor identifiable.
- Do not infer a person's identity or background from their selected category.
- Reports should use centre-level aggregate counts.

---

## 11. Data Retention and Deletion

Retention periods must be agreed with the organisation before launch.

Recommended policy principles:
- Keep only data needed for centre operations, safeguarding, reporting and accountability.
- Define a retention period for rejected submissions and internal moderation notes.
- Allow authorised staff to archive or delete records according to the organisation's policy.
- Retain aggregate reports only when they cannot reasonably identify contributors.
- Remove expired raw voting-token material; retain only the minimum information needed to prevent reuse during the poll and for any agreed audit period.
- Ensure backups follow the same approved retention policy.
- Document deletion and archival actions.

---

## 12. Example SQL Schema (PostgreSQL)

The following is a starter schema for the core database. It is not a complete production migration. Add the remaining tables, RLS policies, triggers, validation and indexes described above before deployment.

```sql
create extension if not exists pgcrypto;

create table centres (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  timezone text not null default 'Asia/Kolkata',
  default_language text not null default 'en',
  enabled_languages jsonb not null default '["en"]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key,
  display_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table centre_memberships (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  role text not null check (role in ('staff_admin', 'youth_leader')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (centre_id, profile_id)
);

create table submissions (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  submission_type text not null check (
    submission_type in ('idea', 'activity', 'feedback', 'space_change')
  ),
  contributor_category text not null check (
    contributor_category in ('student', 'local_community_member')
  ),
  is_anonymous boolean not null default true,
  content text not null check (char_length(content) between 1 and 5000),
  moderation_status text not null default 'pending' check (
    moderation_status in ('pending', 'approved', 'rejected', 'changes_requested')
  ),
  submitted_at timestamptz not null default now(),
  moderated_at timestamptz,
  moderated_by uuid references profiles(id),
  public_title text
);

create table moderation_records (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references submissions(id) on delete cascade,
  reviewed_by uuid not null references profiles(id),
  decision text not null check (
    decision in ('approved', 'rejected', 'changes_requested')
  ),
  internal_note text,
  created_at timestamptz not null default now()
);

create table ideas (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  source_submission_id uuid unique references submissions(id),
  title text not null,
  description text not null,
  status text not null default 'suggested' check (
    status in ('suggested', 'under_discussion', 'approved', 'in_progress', 'done')
  ),
  responsibility_label text,
  target_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table idea_status_history (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references ideas(id) on delete cascade,
  previous_status text,
  new_status text not null check (
    new_status in ('suggested', 'under_discussion', 'approved', 'in_progress', 'done')
  ),
  changed_by uuid not null references profiles(id),
  change_note text,
  created_at timestamptz not null default now()
);

create table idea_comments (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references ideas(id) on delete cascade,
  author_id uuid not null references profiles(id),
  comment text not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table polls (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'draft' check (
    status in ('draft', 'open', 'closed', 'published')
  ),
  starts_at timestamptz,
  ends_at timestamptz,
  results_public boolean not null default false,
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now()
);

create table poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references polls(id) on delete cascade,
  option_text text not null,
  display_order integer not null default 0,
  unique (poll_id, id)
);

create table poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references polls(id) on delete cascade,
  option_id uuid not null,
  centre_id uuid not null references centres(id) on delete cascade,
  voter_category text check (
    voter_category in ('student', 'local_community_member')
  ),
  token_hash text,
  created_at timestamptz not null default now(),
  foreign key (poll_id, option_id)
    references poll_options(poll_id, id),
  unique (poll_id, token_hash)
);

create table activities (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  title text not null,
  description text,
  activity_type text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location_label text,
  status text not null default 'draft' check (
    status in ('draft', 'published', 'cancelled', 'completed')
  ),
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now()
);

create table clubs (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  name text not null,
  description text,
  interest_area text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table peer_learning_sessions (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  club_id uuid references clubs(id) on delete set null,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  facilitator_label text,
  status text not null default 'planned' check (
    status in ('planned', 'published', 'completed', 'cancelled')
  )
);

create table responsibility_tasks (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  task_title text not null,
  description text,
  team_label text,
  scheduled_date date,
  status text not null default 'planned' check (
    status in ('planned', 'in_progress', 'completed')
  ),
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now()
);

create table meetings (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  title text not null,
  meeting_date timestamptz not null,
  agenda text,
  summary text,
  visibility text not null default 'internal' check (
    visibility in ('internal', 'approved_public_summary')
  ),
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now()
);

create table meeting_decisions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references meetings(id) on delete cascade,
  decision_text text not null,
  visibility text not null default 'internal' check (
    visibility in ('internal', 'approved_public')
  ),
  created_at timestamptz not null default now()
);

create table meeting_actions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references meetings(id) on delete cascade,
  decision_id uuid references meeting_decisions(id) on delete set null,
  action_text text not null,
  responsibility_label text,
  due_date date,
  status text not null default 'pending' check (
    status in ('pending', 'in_progress', 'done')
  ),
  created_at timestamptz not null default now()
);

create table charter_versions (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  version_number integer not null,
  charter_content jsonb not null,
  status text not null default 'draft' check (
    status in ('draft', 'published', 'archived')
  ),
  created_by uuid not null references profiles(id),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (centre_id, version_number)
);

create table space_change_proposals (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  source_submission_id uuid unique references submissions(id),
  title text not null,
  description text not null,
  status text not null default 'suggested' check (
    status in ('suggested', 'under_discussion', 'approved', 'in_progress', 'done')
  ),
  responsibility_label text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table space_change_media (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references space_change_proposals(id) on delete cascade,
  media_stage text not null check (media_stage in ('before', 'after')),
  storage_path text not null,
  caption text,
  approved_for_display boolean not null default false,
  created_at timestamptz not null default now()
);

create table improvement_roadmap_items (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  idea_id uuid references ideas(id) on delete set null,
  space_change_proposal_id uuid references space_change_proposals(id) on delete set null,
  title text not null,
  milestone text,
  target_date date,
  status text not null check (
    status in ('upcoming', 'approved', 'in_progress', 'completed')
  ),
  responsibility_label text,
  display_order integer not null default 0
);

create table announcements (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  title text not null,
  body text not null,
  announcement_type text not null check (
    announcement_type in (
      'announcement', 'event', 'activity', 'completed_activity', 'meeting'
    )
  ),
  related_activity_id uuid references activities(id) on delete set null,
  status text not null default 'draft' check (
    status in ('draft', 'approved', 'published', 'archived')
  ),
  publish_at timestamptz,
  expires_at timestamptz,
  created_by uuid not null references profiles(id),
  approved_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references centres(id) on delete cascade,
  actor_profile_id uuid not null references profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  created_at timestamptz not null default now()
);

create index idx_submissions_centre_moderation
  on submissions (centre_id, moderation_status, submitted_at desc);

create index idx_ideas_centre_status
  on ideas (centre_id, status, updated_at desc);

create index idx_activities_centre_start
  on activities (centre_id, starts_at, status);

create index idx_announcements_centre_publish
  on announcements (centre_id, status, publish_at);

create index idx_meetings_centre_date
  on meetings (centre_id, meeting_date desc);
```

---

## 13. Implementation Notes and Items to Complete

This document is a logical database design and starter schema, not a complete production-ready migration.

Before deployment:
1. Add and test row-level security policies for every table.
2. Add secure server-side submission and moderation endpoints.
3. Add a trigger or trusted service logic to create the initial idea status-history row.
4. Add server-side checks so only approved submissions can become public ideas or public space-change proposals.
5. Add validation that status changes follow the permitted workflow.
6. Add a transaction-safe voting endpoint that validates poll status, dates, option membership and one-time token use.
7. Add the remaining indexes and operational constraints.
8. Add storage access policies for before-and-after media.
9. Add reporting views that return aggregate data only.
10. Test centre separation, role permissions, anonymous submission privacy and concurrent voting.
11. Configure backups, retention and deletion processes.
12. Seed only fictional sample-centre data for demonstrations.

Do not deploy the example SQL with open public write access or without RLS and server-side validation.

---

## 14. Final Database Design Summary

The proposed database supports the full Youth Leadership of the Centre product: QR-based public participation, separate self-selected Student and Local Community Member categories, anonymous submissions, moderation, voting, transparent idea tracking, centre activities, clubs, shared responsibilities, youth governance, the Youth Space Charter, space improvements, a digital noticeboard and aggregate impact reporting.

The central data principle is that the platform should remember the contribution and its progress without needing to identify the young person who made it.
