import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase } from './db.ts';
import { seedProductionBase } from './seed.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath =
  process.env.DATABASE_PATH ?? resolve(__dirname, '../backend/data/youth.sqlite');

const db = openDatabase(dbPath);
seedProductionBase(db);

const centreId = 'centre-main';
const now = new Date().toISOString();

db.exec('BEGIN IMMEDIATE;');
try {
  // Pending submissions (clearly fictional presentation examples for live ACCEPT/REJECT demo)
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
    'Fictional presentation sample: Weekly 1-hour music jam for students who want to practice guitar, singing, and percussion together.',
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
    'Fictional presentation sample: Adding a colourful painted signboard at the entrance so first-time visitors can find the centre easily.',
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
    'Fictional presentation sample: Keeping the quiet reading corner open 30 minutes longer on Fridays would help students preparing for exams.',
    'pending',
    null,
    null,
    '2026-12-18T14:20:00.000Z'
  );

  // Ideas across all 5 exact stages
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
    'Fictional presentation sample: Calm reading nook beside the window with washable floor cushions and a shared bookshelf.',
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
    'Fictional presentation sample: Monthly afternoon where students and local community neighbours play chess, carrom, and word games.',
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
    'Fictional presentation sample: Youth-designed mural reflecting shared values of respect, safety, and inclusion on the main corridor wall.',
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
    'Fictional presentation sample: Weekly 45-minute peer session covering typing, email writing, and resume formatting.',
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
    'Fictional presentation sample: Clean drinking-water refill station installed near the main hall to reduce plastic bottles.',
    'space_proposal',
    'Local Community Member',
    'public',
    'Done',
    'Centre Facilitation Team',
    'Filtered refill station installed and tested near the main hall door (fictional presentation example).',
    1,
    'No drinking-water point close to the main hall.',
    'Dedicated filtered refill station with clear signage beside the main hall door.',
    '2026-10-18T10:00:00.000Z',
    '2026-12-02T17:00:00.000Z',
    '2026-12-02T17:00:00.000Z'
  );
  insertIdea.run(
    'pres-idea-6',
    centreId,
    '[Sample] Monthly open feedback circle',
    'Fictional presentation sample: Staff-facilitated 30-minute listening circle on the last Friday of every month.',
    'feedback',
    'Local Community Member',
    'staff',
    'Approved',
    'Centre Facilitation Team',
    null,
    0,
    null,
    null,
    '2026-12-10T10:00:00.000Z',
    '2026-12-10T10:00:00.000Z',
    null
  );

  // Idea status history
  const insertHist = db.prepare(`
    INSERT OR IGNORE INTO idea_status_history (id, idea_id, from_stage, to_stage, actor_user_id, actor_label, note, created_at)
    VALUES (?, ?, ?, ?, NULL, ?, ?, ?)
  `);
  insertHist.run('pres-h-1', 'pres-idea-1', null, 'Suggested', 'Centre Facilitation Team', 'Approved for community view (sample).', '2026-11-05T10:05:00.000Z');
  insertHist.run('pres-h-2', 'pres-idea-2', 'Suggested', 'Under Discussion', 'Activities & Clubs Team', 'Reviewing Saturday afternoon room slot (sample).', '2026-11-18T14:00:00.000Z');
  insertHist.run('pres-h-3', 'pres-idea-3', 'Under Discussion', 'Approved', 'Youth Leadership Group', 'Approved at monthly meeting (sample).', '2026-11-28T16:00:00.000Z');
  insertHist.run('pres-h-4', 'pres-idea-4', 'Approved', 'In Progress', 'Peer Learning Team', 'First two pilot clinics scheduled (sample).', '2026-12-08T12:00:00.000Z');
  insertHist.run('pres-h-5', 'pres-idea-5', 'In Progress', 'Done', 'Centre Facilitation Team', 'Installed and checked for public use (sample).', '2026-12-02T17:00:00.000Z');

  // Public progress comments
  const insertComment = db.prepare(`
    INSERT OR IGNORE INTO idea_progress_comments (id, idea_id, author_user_id, author_label, body, is_internal, created_at)
    VALUES (?, ?, NULL, ?, ?, 0, ?)
  `);
  insertComment.run('pres-c-1', 'pres-idea-3', 'Art & Space Team', 'Three mural sketches are ready to share at the next meeting (sample).', '2026-12-01T15:00:00.000Z');
  insertComment.run('pres-c-2', 'pres-idea-5', 'Centre Facilitation Team', 'Refill station is now open near the main hall (sample).', '2026-12-02T17:10:00.000Z');

  // Community polls
  const insertPoll = db.prepare(`
    INSERT OR IGNORE INTO polls (id, centre_id, title, description, status, show_results_before_close, created_by, created_at, closes_at)
    VALUES (?, ?, ?, ?, 'open', 1, NULL, ?, ?)
  `);
  insertPoll.run(
    'pres-poll-1',
    centreId,
    '[Sample] Preferred time slot for new weekly clubs',
    'Fictional presentation poll: Vote for the slot that works best for creative and peer-learning clubs.',
    '2026-12-01T10:00:00.000Z',
    '2027-01-31T18:00:00.000Z'
  );
  insertPoll.run(
    'pres-poll-2',
    centreId,
    '[Sample] Next space improvement priority',
    'Fictional presentation poll: Which approved space improvement should our teams focus on first?',
    '2026-12-05T10:00:00.000Z',
    '2027-01-31T18:00:00.000Z'
  );

  const insertOpt = db.prepare('INSERT OR IGNORE INTO poll_options (id, poll_id, label, sort_order) VALUES (?, ?, ?, ?)');
  insertOpt.run('pres-opt-1', 'pres-poll-1', 'Wednesday 4:30 PM – 5:30 PM', 1);
  insertOpt.run('pres-opt-2', 'pres-poll-1', 'Friday 4:00 PM – 5:00 PM', 2);
  insertOpt.run('pres-opt-3', 'pres-poll-1', 'Saturday 11:00 AM – 12:00 PM', 3);
  insertOpt.run('pres-opt-4', 'pres-poll-2', 'Quiet reading corner cushions', 1);
  insertOpt.run('pres-opt-5', 'pres-poll-2', 'Entrance wall mural', 2);
  insertOpt.run('pres-opt-6', 'pres-poll-2', 'Gate welcome signboard', 3);

  // Sample anonymous votes (synthetic token hashes)
  const insertVote = db.prepare(`
    INSERT OR IGNORE INTO votes (id, centre_id, target_type, target_id, option_id, voter_token_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertVote.run('pres-v-1', centreId, 'idea', 'pres-idea-1', null, 'sample-hash-01', now);
  insertVote.run('pres-v-2', centreId, 'idea', 'pres-idea-1', null, 'sample-hash-02', now);
  insertVote.run('pres-v-3', centreId, 'idea', 'pres-idea-3', null, 'sample-hash-01', now);
  insertVote.run('pres-v-4', centreId, 'idea', 'pres-idea-3', null, 'sample-hash-02', now);
  insertVote.run('pres-v-5', centreId, 'idea', 'pres-idea-3', null, 'sample-hash-03', now);
  insertVote.run('pres-v-6', centreId, 'idea', 'pres-idea-4', null, 'sample-hash-01', now);
  insertVote.run('pres-v-7', centreId, 'poll', 'pres-poll-1', 'pres-opt-1', 'sample-hash-01', now);
  insertVote.run('pres-v-8', centreId, 'poll', 'pres-poll-1', 'pres-opt-3', 'sample-hash-02', now);
  insertVote.run('pres-v-9', centreId, 'poll', 'pres-poll-1', 'pres-opt-3', 'sample-hash-03', now);
  insertVote.run('pres-v-10', centreId, 'poll', 'pres-poll-2', 'pres-opt-4', 'sample-hash-01', now);
  insertVote.run('pres-v-11', centreId, 'poll', 'pres-poll-2', 'pres-opt-5', 'sample-hash-02', now);

  // Activities, Clubs, Events, Peer Learning
  const insertAct = db.prepare(`
    INSERT OR IGNORE INTO activities (id, centre_id, title, kind, description, schedule_text, event_date, location, facilitator_team, is_published, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, ?)
  `);
  insertAct.run('pres-act-1', centreId, '[Sample] Art & Mural Club', 'club', 'Open studio for drawing, painting, and planning the entrance mural.', 'Every Tuesday, 4:00 PM – 5:30 PM', null, 'Creative Room', 'Art & Space Team', now);
  insertAct.run('pres-act-2', centreId, '[Sample] Reading & Story Circle', 'club', 'Relaxed reading hour and book exchange for all ages.', 'Every Thursday, 4:30 PM – 5:30 PM', null, 'East Window Corner', 'Reading Club Team', now);
  insertAct.run('pres-act-3', centreId, '[Sample] Peer Digital Skills Clinic', 'peer_learning', 'Youth-led clinic on typing, email writing, and resume basics.', 'Every Wednesday, 4:30 PM – 5:15 PM', null, 'Learning Lab', 'Peer Learning Team', now);
  insertAct.run('pres-act-4', centreId, '[Sample] Community Open Afternoon', 'event', 'Welcome gathering for students, families, and local neighbours.', 'Saturday, 26 Dec 2026, 3:00 PM', '2026-12-26', 'Main Hall', 'Youth Leadership Group', now);

  // Shared-responsibility rota
  const insertRota = db.prepare(`
    INSERT OR IGNORE INTO rota_items (id, centre_id, task_title, area, schedule_label, assigned_team, status, is_published, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  insertRota.run('pres-rota-1', centreId, '[Sample] Arrange chairs and welcome desk', 'Main Hall', 'Tue & Thu, 3:45 PM', 'Welcome & Setup Team', 'open', now);
  insertRota.run('pres-rota-2', centreId, '[Sample] Clean brushes and store art supplies', 'Creative Room', 'Tuesdays, 5:30 PM', 'Art & Space Team', 'completed', now);
  insertRota.run('pres-rota-3', centreId, '[Sample] Tidy reading corner bookshelf', 'East Window Corner', 'Fridays, 5:00 PM', 'Reading Club Team', 'open', now);

  // Monthly meeting & follow-up actions
  db.prepare(`
    INSERT OR IGNORE INTO meetings (id, centre_id, title, meeting_date, agenda, discussion_summary, decisions, is_published, confidential_notes, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, NULL, NULL, ?)
  `).run(
    'pres-meet-1',
    centreId,
    '[Sample] Monthly Youth Leadership Meeting — December 2026',
    '2026-12-22',
    '1. Review mural sketches\n2. Finalise reading corner cushions\n3. Plan January club timetable',
    'Reviewed mural ideas and celebrated completion of the water refill station (fictional presentation data).',
    'Approved entrance mural theme and launched weekly club-time poll.',
    now
  );

  const insertMA = db.prepare(`
    INSERT OR IGNORE INTO meeting_actions (id, meeting_id, centre_id, action_text, owner_team, due_date, status, is_published, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  insertMA.run('pres-ma-1', 'pres-meet-1', centreId, '[Sample] Post mural colour palette on noticeboard', 'Art & Space Team', '2026-12-28', 'in_progress', now);
  insertMA.run('pres-ma-2', 'pres-meet-1', centreId, '[Sample] Collect cushion preferences from reading club', 'Space & Environment Team', '2027-01-05', 'open', now);

  // Noticeboard announcements
  const insertAnn = db.prepare(`
    INSERT OR IGNORE INTO announcements (id, centre_id, title, body, category, is_published, published_by, published_at, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, 1, NULL, ?, NULL, ?)
  `);
  insertAnn.run('pres-ann-1', centreId, '[Sample] Water Refill Station Open', 'Thanks to a community proposal, our filtered drinking-water refill station is ready near the main hall.', 'improvement', '2026-12-03T10:00:00.000Z', now);
  insertAnn.run('pres-ann-2', centreId, '[Sample] Youth Leadership Meeting — 22 Dec', 'Youth Leadership Group representatives will review mural sketches and January club schedules.', 'meeting', '2026-12-12T09:00:00.000Z', now);
  insertAnn.run('pres-ann-3', centreId, '[Sample] Community Open Afternoon', 'Join students and neighbours on Saturday, 26 Dec at 3:00 PM in the Main Hall.', 'event', '2026-12-15T12:00:00.000Z', now);

  db.exec('COMMIT;');
  console.log('Presentation sample data added cleanly (clearly labeled [Sample]).');
  console.log('Counts:', {
    submissions: (db.prepare('SELECT COUNT(*) AS c FROM submissions').get() as { c: number }).c,
    ideas: (db.prepare('SELECT COUNT(*) AS c FROM ideas').get() as { c: number }).c,
    polls: (db.prepare('SELECT COUNT(*) AS c FROM polls').get() as { c: number }).c,
    votes: (db.prepare('SELECT COUNT(*) AS c FROM votes').get() as { c: number }).c,
    activities: (db.prepare('SELECT COUNT(*) AS c FROM activities').get() as { c: number }).c,
    announcements: (db.prepare('SELECT COUNT(*) AS c FROM announcements').get() as { c: number }).c,
  });
} catch (err) {
  db.exec('ROLLBACK;');
  throw err;
}
