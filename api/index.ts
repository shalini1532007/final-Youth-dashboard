import { createApp } from '../backend/src/app.ts';
import { openDatabase } from '../backend/src/db.ts';
import { seedProductionBase } from '../backend/src/seed.ts';

const dbPath =
  process.env.DATABASE_PATH ??
  (process.env.VERCEL ? '/tmp/youth.sqlite' : './backend/data/youth.sqlite');

const db = openDatabase(dbPath);
seedProductionBase(db);

// Seed clearly labeled [Sample] presentation items on fresh ephemeral serverless storage
function seedInitialPresentationIfEmpty() {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM ideas').get() as { c: number }).c;
  if (count > 0) return;

  const centreId = 'centre-main';
  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE;');
  try {
    const insertSub = db.prepare(`
      INSERT OR IGNORE INTO submissions (
        id, centre_id, contributor_category, submission_type, title, body,
        is_anonymous, optional_contact_note, moderation_status, internal_moderation_note,
        moderated_by, moderated_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 1, NULL, ?, ?, NULL, ?, ?)
    `);

    insertSub.run(
      'pres-sub-pending-1',
      centreId,
      'Student',
      'activity',
      '[Sample] Saturday acoustic music circle',
      'Weekly 1-hour music jam for students who want to practice guitar, singing, and percussion together.',
      'pending',
      null,
      null,
      '2026-12-17T10:30:00.000Z'
    );
    insertSub.run(
      'pres-sub-pending-2',
      centreId,
      'Local Community Member',
      'space_proposal',
      '[Sample] Welcome signboard near the main gate',
      'Adding a colourful painted signboard at the entrance so first-time visitors can find the centre easily.',
      'pending',
      null,
      null,
      '2026-12-18T09:15:00.000Z'
    );
    insertSub.run(
      'pres-sub-pending-3',
      centreId,
      'Student',
      'feedback',
      '[Sample] Longer evening reading hours on Fridays',
      'Keeping the quiet reading corner open 30 minutes longer on Fridays would help students preparing for exams.',
      'pending',
      null,
      null,
      '2026-12-18T14:20:00.000Z'
    );

    const insertIdea = db.prepare(`
      INSERT OR IGNORE INTO ideas (
        id, centre_id, submission_id, title, summary, submission_type, contributor_category,
        source_role, stage, responsibility_label, completion_update, is_space_improvement,
        before_description, after_description, created_at, updated_at, completed_at
      ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertIdea.run(
      'pres-idea-1',
      centreId,
      '[Sample] Quiet reading corner with floor cushions',
      'Calm reading nook beside the window with washable floor cushions and a shared bookshelf.',
      'space_proposal',
      'Student',
      'public',
      'Suggested',
      'Space & Environment Team',
      null,
      1,
      'Unused corner next to the east window with stacked chairs.',
      null,
      '2026-11-05T10:00:00.000Z',
      '2026-11-05T10:00:00.000Z',
      null
    );
    insertIdea.run(
      'pres-idea-2',
      centreId,
      '[Sample] Intergenerational board-game afternoon',
      'Monthly afternoon where students and local community neighbours play chess, carrom, and word games.',
      'activity',
      'Local Community Member',
      'public',
      'Under Discussion',
      'Activities & Clubs Team',
      null,
      0,
      null,
      null,
      '2026-11-12T11:30:00.000Z',
      '2026-11-18T14:00:00.000Z',
      null
    );
    insertIdea.run(
      'pres-idea-3',
      centreId,
      '[Sample] Collaborative entrance wall mural',
      'Youth-designed mural reflecting shared values of respect, safety, and inclusion on the main corridor wall.',
      'space_proposal',
      'Student',
      'public',
      'Approved',
      'Art Club & Youth Leadership Group',
      null,
      1,
      'Plain scuffed hallway wall near the entrance.',
      null,
      '2026-11-20T09:00:00.000Z',
      '2026-11-28T16:00:00.000Z',
      null
    );
    insertIdea.run(
      'pres-idea-4',
      centreId,
      '[Sample] Peer-led digital skills & resume clinic',
      'Weekly 45-minute peer session covering typing, email writing, and resume formatting.',
      'idea',
      'Student',
      'public',
      'In Progress',
      'Peer Learning Team',
      null,
      0,
      null,
      null,
      '2026-11-25T10:15:00.000Z',
      '2026-12-08T12:00:00.000Z',
      null
    );
    insertIdea.run(
      'pres-idea-5',
      centreId,
      '[Sample] Filtered drinking-water refill station',
      'Clean drinking-water refill station installed near the main hall to reduce plastic bottles.',
      'space_proposal',
      'Local Community Member',
      'public',
      'Done',
      'Centre Facilitation Team',
      'Filtered refill station installed and tested near the main hall door.',
      1,
      'No drinking-water point close to the main hall.',
      'Dedicated filtered refill station with clear signage beside the main hall door.',
      '2026-10-18T10:00:00.000Z',
      '2026-12-02T17:00:00.000Z',
      '2026-12-02T17:00:00.000Z'
    );

    const insertPoll = db.prepare(`
      INSERT OR IGNORE INTO polls (id, centre_id, title, description, status, show_results_before_close, created_by, created_at, closes_at)
      VALUES (?, ?, ?, ?, 'open', 1, NULL, ?, ?)
    `);
    insertPoll.run(
      'pres-poll-1',
      centreId,
      '[Sample] Preferred time slot for new weekly clubs',
      'Vote for the slot that works best for creative and peer-learning clubs.',
      '2026-12-01T10:00:00.000Z',
      '2027-01-31T18:00:00.000Z'
    );

    const insertOpt = db.prepare(
      'INSERT OR IGNORE INTO poll_options (id, poll_id, label, sort_order) VALUES (?, ?, ?, ?)'
    );
    insertOpt.run('pres-opt-1', 'pres-poll-1', 'Wednesday 4:30 PM – 5:30 PM', 1);
    insertOpt.run('pres-opt-2', 'pres-poll-1', 'Friday 4:00 PM – 5:00 PM', 2);
    insertOpt.run('pres-opt-3', 'pres-poll-1', 'Saturday 11:00 AM – 12:00 PM', 3);

    const insertAct = db.prepare(`
      INSERT OR IGNORE INTO activities (id, centre_id, title, kind, description, schedule_text, event_date, location, facilitator_team, is_published, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, ?)
    `);
    insertAct.run('pres-act-1', centreId, '[Sample] Art & Mural Club', 'club', 'Open studio for drawing, painting, and planning the entrance mural.', 'Every Tuesday, 4:00 PM – 5:30 PM', null, 'Creative Room', 'Art & Space Team', now);
    insertAct.run('pres-act-2', centreId, '[Sample] Reading & Story Circle', 'club', 'Relaxed reading hour and book exchange for all ages.', 'Every Thursday, 4:30 PM – 5:30 PM', null, 'East Window Corner', 'Reading Club Team', now);
    insertAct.run('pres-act-3', centreId, '[Sample] Peer Digital Skills Clinic', 'peer_learning', 'Youth-led clinic covering typing, email writing, and resume formatting basics.', 'Every Wednesday, 4:30 PM – 5:15 PM', null, 'Learning Lab', 'Peer Learning Team', now);
    insertAct.run('pres-act-4', centreId, '[Sample] Community Open Afternoon', 'event', 'Welcome gathering for students, families, and local neighbours to explore centre clubs.', 'Saturday, 26 Dec 2026, 3:00 PM', '2026-12-26', 'Main Hall', 'Youth Leadership Group', now);
    insertAct.run('pres-act-5', centreId, '[Sample] Intergenerational Board-Game Event', 'event', 'Friendly afternoon of chess, carrom, and word games for students and community members.', 'Saturday, 02 Jan 2027, 2:30 PM', '2027-01-02', 'Main Hall', 'Activities & Clubs Team', now);

    const insertRota = db.prepare(`
      INSERT OR IGNORE INTO rota_items (id, centre_id, task_title, area, schedule_label, assigned_team, status, is_published, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    insertRota.run('pres-rota-1', centreId, '[Sample] Arrange chairs and welcome desk', 'Main Hall', 'Tue & Thu, 3:45 PM', 'Welcome & Setup Team', 'open', now);
    insertRota.run('pres-rota-2', centreId, '[Sample] Clean brushes and store art supplies', 'Creative Room', 'Tuesdays, 5:30 PM', 'Art & Space Team', 'completed', now);
    insertRota.run('pres-rota-3', centreId, '[Sample] Tidy reading corner bookshelf', 'East Window Corner', 'Fridays, 5:00 PM', 'Reading Club Team', 'open', now);

    const insertAnn = db.prepare(`
      INSERT OR IGNORE INTO announcements (id, centre_id, title, body, category, is_published, published_by, published_at, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?, 1, NULL, ?, NULL, ?)
    `);
    insertAnn.run('pres-ann-1', centreId, '[Sample] Water Refill Station Open', 'Thanks to a community proposal, our filtered drinking-water refill station is ready near the main hall.', 'improvement', '2026-12-03T10:00:00.000Z', now);

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

if (process.env.VERCEL) {
  seedInitialPresentationIfEmpty();
}

const app = createApp(db);

export default app;
