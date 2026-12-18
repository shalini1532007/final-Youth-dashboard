-- Youth Leadership of the Centre — Supabase PostgreSQL Initial Schema
-- Project: Youth Ownership of center (crtxnfopzkojcmnxdltz)
-- Strictly enforces centre scoping, anonymous submission privacy,
-- moderation-before-publication, and role-based RLS using app_metadata.

-- 1. Centres
create table if not exists public.centres (
  id text primary key,
  slug text not null unique,
  name text not null,
  tagline text not null,
  support_contact_info text not null,
  created_at timestamptz not null default now()
);

-- 2. Staff & Youth Leader Profiles (linked to auth.users)
create table if not exists public.users (
  id text primary key,
  centre_id text not null references public.centres(id) on delete cascade,
  username text not null unique,
  display_name text not null,
  role text not null check (role in ('staff', 'youth_leader')),
  team_label text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Public Submissions (Private moderation queue)
create table if not exists public.submissions (
  id text primary key,
  centre_id text not null references public.centres(id) on delete cascade,
  contributor_category text not null check (contributor_category in ('Student', 'Local Community Member')),
  submission_type text not null check (submission_type in ('idea', 'activity', 'feedback', 'space_proposal')),
  title text not null,
  body text not null,
  is_anonymous boolean not null default true,
  optional_contact_note text,
  moderation_status text not null default 'pending' check (moderation_status in ('pending', 'approved', 'rejected', 'changes_requested')),
  internal_moderation_note text,
  moderated_by text references public.users(id),
  moderated_at timestamptz,
  created_at timestamptz not null default now(),
  constraint anonymous_has_no_contact check (not is_anonymous or optional_contact_note is null)
);

-- 4. Approved Ideas & Tracker Board (5 exact stages)
create table if not exists public.ideas (
  id text primary key,
  centre_id text not null references public.centres(id) on delete cascade,
  submission_id text unique references public.submissions(id) on delete set null,
  title text not null,
  summary text not null,
  submission_type text not null check (submission_type in ('idea', 'activity', 'feedback', 'space_proposal')),
  contributor_category text not null check (contributor_category in ('Student', 'Local Community Member')),
  source_role text not null default 'public' check (source_role in ('public', 'staff')),
  stage text not null check (stage in ('Suggested', 'Under Discussion', 'Approved', 'In Progress', 'Done')),
  responsibility_label text not null default 'Centre Youth & Staff Team',
  completion_update text,
  is_space_improvement boolean not null default false,
  before_description text,
  after_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint done_requires_completion_update check (stage <> 'Done' or (completion_update is not null and length(trim(completion_update)) >= 5))
);

-- 5. Idea Status History
create table if not exists public.idea_status_history (
  id text primary key,
  idea_id text not null references public.ideas(id) on delete cascade,
  from_stage text,
  to_stage text not null check (to_stage in ('Suggested', 'Under Discussion', 'Approved', 'In Progress', 'Done')),
  actor_user_id text references public.users(id),
  actor_label text not null,
  note text not null,
  created_at timestamptz not null default now()
);

-- 6. Idea Progress Comments (internal vs public)
create table if not exists public.idea_progress_comments (
  id text primary key,
  idea_id text not null references public.ideas(id) on delete cascade,
  author_user_id text references public.users(id),
  author_label text not null,
  body text not null,
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. Polls
create table if not exists public.polls (
  id text primary key,
  centre_id text not null references public.centres(id) on delete cascade,
  title text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  show_results_before_close boolean not null default true,
  created_by text references public.users(id),
  created_at timestamptz not null default now(),
  closes_at timestamptz
);

-- 8. Poll Options
create table if not exists public.poll_options (
  id text primary key,
  poll_id text not null references public.polls(id) on delete cascade,
  label text not null,
  sort_order integer not null default 0
);

-- 9. Anonymous Votes (unique per target + hashed browser token)
create table if not exists public.votes (
  id text primary key,
  centre_id text not null references public.centres(id) on delete cascade,
  target_type text not null check (target_type in ('idea', 'poll')),
  target_id text not null,
  option_id text,
  voter_token_hash text not null,
  created_at timestamptz not null default now(),
  unique (target_type, target_id, voter_token_hash)
);

-- 10. Activities, Events, Clubs & Peer Learning
create table if not exists public.activities (
  id text primary key,
  centre_id text not null references public.centres(id) on delete cascade,
  title text not null,
  kind text not null check (kind in ('activity', 'event', 'club', 'peer_learning')),
  description text not null,
  schedule_text text not null,
  event_date date,
  location text not null,
  facilitator_team text not null,
  is_published boolean not null default true,
  created_by text references public.users(id),
  created_at timestamptz not null default now()
);

-- 11. Shared-Responsibility Rota
create table if not exists public.rota_items (
  id text primary key,
  centre_id text not null references public.centres(id) on delete cascade,
  task_title text not null,
  area text not null,
  schedule_label text not null,
  assigned_team text not null,
  status text not null default 'open' check (status in ('open', 'completed')),
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 12. Youth Leadership Meetings
create table if not exists public.meetings (
  id text primary key,
  centre_id text not null references public.centres(id) on delete cascade,
  title text not null,
  meeting_date date not null,
  agenda text not null,
  discussion_summary text not null default '',
  decisions text not null default '',
  is_published boolean not null default false,
  confidential_notes text,
  created_by text references public.users(id),
  created_at timestamptz not null default now()
);

-- 13. Meeting Follow-Up Actions
create table if not exists public.meeting_actions (
  id text primary key,
  meeting_id text not null references public.meetings(id) on delete cascade,
  centre_id text not null references public.centres(id) on delete cascade,
  action_text text not null,
  owner_team text not null,
  due_date date,
  status text not null default 'open' check (status in ('open', 'in_progress', 'done')),
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

-- 14. Youth Space Charter Versions
create table if not exists public.charter_versions (
  id text primary key,
  centre_id text not null references public.centres(id) on delete cascade,
  version_number integer not null,
  title text not null,
  values_json jsonb not null default '[]'::jsonb,
  body text not null,
  published_by text references public.users(id),
  is_current boolean not null default true,
  created_at timestamptz not null default now()
);

-- 15. Noticeboard Announcements
create table if not exists public.announcements (
  id text primary key,
  centre_id text not null references public.centres(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null check (category in ('announcement', 'meeting', 'improvement', 'event')),
  is_published boolean not null default true,
  published_by text references public.users(id),
  published_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security on ALL tables
alter table public.centres enable row level security;
alter table public.users enable row level security;
alter table public.submissions enable row level security;
alter table public.ideas enable row level security;
alter table public.idea_status_history enable row level security;
alter table public.idea_progress_comments enable row level security;
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.votes enable row level security;
alter table public.activities enable row level security;
alter table public.rota_items enable row level security;
alter table public.meetings enable row level security;
alter table public.meeting_actions enable row level security;
alter table public.charter_versions enable row level security;
alter table public.announcements enable row level security;

-- Public read policies (approved/published content only)
create policy "Public read centres" on public.centres for select to anon, authenticated using (true);
create policy "Public read ideas" on public.ideas for select to anon, authenticated using (true);
create policy "Public read idea history" on public.idea_status_history for select to anon, authenticated using (true);
create policy "Public read public comments" on public.idea_progress_comments for select to anon, authenticated using (is_internal = false);
create policy "Public read polls" on public.polls for select to anon, authenticated using (true);
create policy "Public read poll options" on public.poll_options for select to anon, authenticated using (true);
create policy "Public read published activities" on public.activities for select to anon, authenticated using (is_published = true);
create policy "Public read published rota" on public.rota_items for select to anon, authenticated using (is_published = true);
create policy "Public read published meetings" on public.meetings for select to anon, authenticated using (is_published = true);
create policy "Public read published meeting actions" on public.meeting_actions for select to anon, authenticated using (is_published = true);
create policy "Public read current charter" on public.charter_versions for select to anon, authenticated using (is_current = true);
create policy "Public read published announcements" on public.announcements for select to anon, authenticated using (is_published = true);

-- Public anonymous submission & vote inserts (forced pending on submissions)
create policy "Public insert pending submissions" on public.submissions
  for insert to anon, authenticated
  with check (moderation_status = 'pending' and (not is_anonymous or optional_contact_note is null));

create policy "Public insert votes" on public.votes
  for insert to anon, authenticated
  with check (true);

-- Staff moderation & administration policies (using app_metadata only, never user_metadata)
create policy "Staff read centre submissions" on public.submissions
  for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'staff'
    and centre_id = coalesce(auth.jwt() -> 'app_metadata' ->> 'centre_id', 'centre-main'));

create policy "Staff moderate centre submissions" on public.submissions
  for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'staff'
    and centre_id = coalesce(auth.jwt() -> 'app_metadata' ->> 'centre_id', 'centre-main'))
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'staff'
    and centre_id = coalesce(auth.jwt() -> 'app_metadata' ->> 'centre_id', 'centre-main'));

create policy "Staff manage centre ideas" on public.ideas
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'staff'
    and centre_id = coalesce(auth.jwt() -> 'app_metadata' ->> 'centre_id', 'centre-main'))
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'staff'
    and centre_id = coalesce(auth.jwt() -> 'app_metadata' ->> 'centre_id', 'centre-main'));

-- Clean initial centre record (no demo labels or fictional submissions)
insert into public.centres (id, slug, name, tagline, support_contact_info)
values (
  'centre-main',
  'thriving-centre',
  'Thriving Centre',
  'From Participants to Co-Creators',
  'Need direct support or have a safeguarding concern? Please speak directly with a Centre Facilitator.'
)
on conflict (id) do nothing;

insert into public.charter_versions (id, centre_id, version_number, title, values_json, body, is_current)
values (
  'charter-v1',
  'centre-main',
  1,
  'Our Youth Space Charter',
  '["Respect","Inclusion","Safety","Cleanliness","Shared Responsibility"]'::jsonb,
  'Co-created by young people and centre facilitators: We listen with respect, welcome everyone, keep our space safe and clean together, and share responsibility for making ideas happen.',
  true
)
on conflict (id) do nothing;
