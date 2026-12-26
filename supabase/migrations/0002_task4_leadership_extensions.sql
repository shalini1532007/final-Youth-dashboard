-- Migration 0002: Task 4 extensions (meetings fields, space-change metadata, age_group aggregate bracket, completed activities, charter history attribution)

alter table public.submissions
  add column if not exists age_group text not null default 'Prefer not to say',
  add column if not exists space_category text,
  add column if not exists reason text,
  add column if not exists expected_benefit text,
  add column if not exists before_description text,
  add column if not exists after_description text;

alter table public.ideas
  add column if not exists space_category text,
  add column if not exists reason text,
  add column if not exists expected_benefit text,
  add column if not exists before_visual text default 'empty_corner',
  add column if not exists after_visual text default 'reading_nook',
  add column if not exists decision_note text;

alter table public.activities
  add column if not exists is_completed boolean not null default false;

alter table public.meetings
  add column if not exists meeting_type text not null default 'Monthly Youth Leadership',
  add column if not exists comments text not null default '',
  add column if not exists updated_at timestamptz;

alter table public.charter_versions
  add column if not exists updated_by_label text not null default 'Centre Team';

-- Allow both staff and youth_leader to read charter history and insert new charter versions via RLS
create policy "Public read charter history" on public.charter_versions
  for select to anon, authenticated
  using (true);

create policy "Youth leader and staff update charter" on public.charter_versions
  for insert to authenticated
  with check (
    (auth.jwt() -> 'app_metadata' ->> 'role') in ('staff', 'youth_leader')
    and centre_id = coalesce(auth.jwt() -> 'app_metadata' ->> 'centre_id', 'centre-main')
  );
