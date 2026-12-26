import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const IDEA_STAGES = [
  'Suggested',
  'Under Discussion',
  'Approved',
  'In Progress',
  'Done',
] as const;

export type IdeaStage = (typeof IDEA_STAGES)[number];

export const CONTRIBUTOR_CATEGORIES = ['Student', 'Local Community Member'] as const;
export type ContributorCategory = (typeof CONTRIBUTOR_CATEGORIES)[number];

export const AGE_GROUPS = ['Under 15', '15-18', '19+', 'Prefer not to say'] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

export const SUBMISSION_TYPES = ['idea', 'activity', 'feedback', 'space_proposal'] as const;
export type SubmissionType = (typeof SUBMISSION_TYPES)[number];

export const SPACE_CATEGORIES = [
  'Furniture and seating',
  'Art and decoration',
  'Reading and learning areas',
  'Games and recreation areas',
  'Music and creative spaces',
  'General centre improvements',
] as const;
export type SpaceCategory = (typeof SPACE_CATEGORIES)[number];

export const MEETING_TYPES = [
  'Monthly Youth Leadership',
  'Activity Planning',
  'Space Review',
  'Special Topic',
] as const;

export function openDatabase(dbPath?: string): DatabaseSync {
  const targetPath = dbPath ?? process.env.DATABASE_PATH ?? resolve(process.cwd(), 'data/youth.sqlite');
  if (targetPath !== ':memory:') {
    mkdirSync(dirname(targetPath), { recursive: true });
  }
  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  initSchema(db);
  return db;
}

function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

export function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS centres (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      support_contact_info TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      centre_id TEXT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
      username TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('staff', 'youth_leader')),
      team_label TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      centre_id TEXT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
      contributor_category TEXT NOT NULL CHECK (contributor_category IN ('Student', 'Local Community Member')),
      submission_type TEXT NOT NULL CHECK (submission_type IN ('idea', 'activity', 'feedback', 'space_proposal')),
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL DEFAULT 1,
      optional_contact_note TEXT,
      age_group TEXT NOT NULL DEFAULT 'Prefer not to say',
      space_category TEXT,
      reason TEXT,
      expected_benefit TEXT,
      before_description TEXT,
      after_description TEXT,
      moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'changes_requested')),
      internal_moderation_note TEXT,
      moderated_by TEXT REFERENCES users(id),
      moderated_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ideas (
      id TEXT PRIMARY KEY,
      centre_id TEXT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
      submission_id TEXT UNIQUE REFERENCES submissions(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      submission_type TEXT NOT NULL CHECK (submission_type IN ('idea', 'activity', 'feedback', 'space_proposal')),
      contributor_category TEXT NOT NULL CHECK (contributor_category IN ('Student', 'Local Community Member')),
      source_role TEXT NOT NULL DEFAULT 'public',
      stage TEXT NOT NULL CHECK (stage IN ('Suggested', 'Under Discussion', 'Approved', 'In Progress', 'Done')),
      responsibility_label TEXT NOT NULL DEFAULT 'Centre Youth & Staff Team',
      completion_update TEXT,
      is_space_improvement INTEGER NOT NULL DEFAULT 0,
      space_category TEXT,
      reason TEXT,
      expected_benefit TEXT,
      before_description TEXT,
      after_description TEXT,
      before_visual TEXT DEFAULT 'empty_corner',
      after_visual TEXT DEFAULT 'reading_nook',
      decision_note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      completed_at TEXT
    );
  `);

  // Safe migrations for existing databases
  ensureColumn(db, 'submissions', 'age_group', "TEXT NOT NULL DEFAULT 'Prefer not to say'");
  ensureColumn(db, 'submissions', 'space_category', 'TEXT');
  ensureColumn(db, 'submissions', 'reason', 'TEXT');
  ensureColumn(db, 'submissions', 'expected_benefit', 'TEXT');
  ensureColumn(db, 'submissions', 'before_description', 'TEXT');
  ensureColumn(db, 'submissions', 'after_description', 'TEXT');

  ensureColumn(db, 'ideas', 'source_role', "TEXT NOT NULL DEFAULT 'public'");
  ensureColumn(db, 'ideas', 'space_category', 'TEXT');
  ensureColumn(db, 'ideas', 'reason', 'TEXT');
  ensureColumn(db, 'ideas', 'expected_benefit', 'TEXT');
  ensureColumn(db, 'ideas', 'before_visual', "TEXT DEFAULT 'empty_corner'");
  ensureColumn(db, 'ideas', 'after_visual', "TEXT DEFAULT 'reading_nook'");
  ensureColumn(db, 'ideas', 'decision_note', 'TEXT');

  db.exec(`
    CREATE TABLE IF NOT EXISTS idea_status_history (
      id TEXT PRIMARY KEY,
      idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
      from_stage TEXT,
      to_stage TEXT NOT NULL CHECK (to_stage IN ('Suggested', 'Under Discussion', 'Approved', 'In Progress', 'Done')),
      actor_user_id TEXT REFERENCES users(id),
      actor_label TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS idea_progress_comments (
      id TEXT PRIMARY KEY,
      idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
      author_user_id TEXT REFERENCES users(id),
      author_label TEXT NOT NULL,
      body TEXT NOT NULL,
      is_internal INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS polls (
      id TEXT PRIMARY KEY,
      centre_id TEXT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
      show_results_before_close INTEGER NOT NULL DEFAULT 1,
      created_by TEXT REFERENCES users(id),
      created_at TEXT NOT NULL,
      closes_at TEXT
    );

    CREATE TABLE IF NOT EXISTS poll_options (
      id TEXT PRIMARY KEY,
      poll_id TEXT NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS votes (
      id TEXT PRIMARY KEY,
      centre_id TEXT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL CHECK (target_type IN ('idea', 'poll')),
      target_id TEXT NOT NULL,
      option_id TEXT,
      voter_token_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (target_type, target_id, voter_token_hash)
    );

    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      centre_id TEXT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('activity', 'event', 'club', 'peer_learning')),
      description TEXT NOT NULL,
      schedule_text TEXT NOT NULL,
      event_date TEXT,
      location TEXT NOT NULL,
      facilitator_team TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 1,
      is_completed INTEGER NOT NULL DEFAULT 0,
      created_by TEXT REFERENCES users(id),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rota_items (
      id TEXT PRIMARY KEY,
      centre_id TEXT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
      task_title TEXT NOT NULL,
      area TEXT NOT NULL,
      schedule_label TEXT NOT NULL,
      assigned_team TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'completed')),
      is_published INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meetings (
      id TEXT PRIMARY KEY,
      centre_id TEXT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      meeting_date TEXT NOT NULL,
      meeting_type TEXT NOT NULL DEFAULT 'Monthly Youth Leadership',
      agenda TEXT NOT NULL,
      discussion_summary TEXT NOT NULL,
      decisions TEXT NOT NULL,
      comments TEXT DEFAULT '',
      is_published INTEGER NOT NULL DEFAULT 0,
      confidential_notes TEXT,
      created_by TEXT REFERENCES users(id),
      created_at TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS meeting_actions (
      id TEXT PRIMARY KEY,
      meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
      centre_id TEXT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
      action_text TEXT NOT NULL,
      owner_team TEXT NOT NULL,
      due_date TEXT,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'done')),
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS charter_versions (
      id TEXT PRIMARY KEY,
      centre_id TEXT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
      version_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      values_json TEXT NOT NULL,
      body TEXT NOT NULL,
      published_by TEXT REFERENCES users(id),
      updated_by_label TEXT NOT NULL DEFAULT 'Centre Team',
      is_current INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      centre_id TEXT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('announcement', 'meeting', 'improvement', 'event')),
      is_published INTEGER NOT NULL DEFAULT 1,
      published_by TEXT REFERENCES users(id),
      published_at TEXT NOT NULL,
      expires_at TEXT,
      created_at TEXT NOT NULL
    );
  `);

  ensureColumn(db, 'activities', 'is_completed', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'meetings', 'meeting_type', "TEXT NOT NULL DEFAULT 'Monthly Youth Leadership'");
  ensureColumn(db, 'meetings', 'comments', "TEXT DEFAULT ''");
  ensureColumn(db, 'meetings', 'updated_at', 'TEXT');
  ensureColumn(db, 'charter_versions', 'updated_by_label', "TEXT NOT NULL DEFAULT 'Centre Team'");
}
