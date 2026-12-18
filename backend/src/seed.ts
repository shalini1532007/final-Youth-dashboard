import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './security.ts';

/**
 * Clean production base: creates only the primary centre and initial
 * Youth Space Charter with zero fictional/demo submissions or users.
 */
export function seedProductionBase(db: DatabaseSync): void {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM centres').get() as { count: number };
  if (existing.count > 0) return;

  const now = new Date().toISOString();
  const centreId = 'centre-main';

  db.prepare(`
    INSERT INTO centres (id, slug, name, tagline, support_contact_info, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    centreId,
    'thriving-centre',
    'Thriving Centre',
    'From Participants to Co-Creators',
    'Need direct support or have a safeguarding concern? Please speak directly with a Centre Facilitator.',
    now
  );

  db.prepare(`
    INSERT INTO charter_versions (id, centre_id, version_number, title, values_json, body, published_by, is_current, created_at)
    VALUES (?, ?, 1, ?, ?, ?, NULL, 1, ?)
  `).run(
    'charter-v1',
    centreId,
    'Our Youth Space Charter',
    JSON.stringify(['Respect', 'Inclusion', 'Safety', 'Cleanliness', 'Shared Responsibility']),
    'Co-created by young people and centre facilitators: We listen with respect, welcome everyone regardless of background, keep our space safe and clean together, and share responsibility for making ideas happen.',
    now
  );
}

/**
 * Synthetic fixture seed used ONLY by automated tests in backend/tests/.
 */
export function seedDatabase(db: DatabaseSync): void {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM centres').get() as { count: number };
  if (existing.count > 0) return;

  const now = new Date().toISOString();
  const centreId = 'centre-demo-1';
  const secondCentreId = 'centre-demo-2';

  db.prepare(`
    INSERT INTO centres (id, slug, name, tagline, support_contact_info, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    centreId,
    'thriving-centre-demo',
    'Thriving Centre — Demo',
    'From Participants to Co-Creators (Fictional Demo Centre)',
    'Need direct support or have a safeguarding concern? Speak directly with a Centre Facilitator at the front desk or email support@demo-centre.example.',
    now
  );

  db.prepare(`
    INSERT INTO centres (id, slug, name, tagline, support_contact_info, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    secondCentreId,
    'north-hub-demo',
    'North Hub — Demo',
    'Second Demo Centre for Multi-Centre Isolation',
    'Contact North Hub Facilitator at north@demo-centre.example.',
    now
  );

  const staffId = 'user-staff-demo';
  const youthId = 'user-youth-demo';
  const northStaffId = 'user-north-staff';

  const insertUser = db.prepare(`
    INSERT INTO users (id, centre_id, username, display_name, role, team_label, password_hash, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  insertUser.run(
    staffId,
    centreId,
    'staff.demo',
    'Demo Staff Facilitator',
    'staff',
    'Centre Facilitation Team',
    hashPassword('StaffDemo2026!'),
    now
  );
  insertUser.run(
    youthId,
    centreId,
    'youth.demo',
    'Demo Youth Leader',
    'youth_leader',
    'Youth Leadership Group',
    hashPassword('YouthDemo2026!'),
    now
  );
  insertUser.run(
    northStaffId,
    secondCentreId,
    'north.staff',
    'North Hub Facilitator',
    'staff',
    'North Facilitation Team',
    hashPassword('NorthStaff2026!'),
    now
  );

  // Synthetic submissions: approved, pending, and rejected
  const insertSub = db.prepare(`
    INSERT INTO submissions (
      id, centre_id, contributor_category, submission_type, title, body,
      is_anonymous, optional_contact_note, moderation_status, internal_moderation_note,
      moderated_by, moderated_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertSub.run(
    'sub-1',
    centreId,
    'Student',
    'space_proposal',
    'Quiet reading corner with floor cushions',
    'A calm corner near the window with floor cushions and a small bookshelf would help students who want to read or study quietly.',
    1,
    null,
    'approved',
    'Approved for community discussion; aligns with Youth Space Charter.',
    staffId,
    now,
    '2026-11-02T10:00:00.000Z'
  );

  insertSub.run(
    'sub-2',
    centreId,
    'Local Community Member',
    'activity',
    'Weekend intergenerational board-game afternoon',
    'Monthly board-game session where students and local neighbours can play chess, carrom, and word games together.',
    1,
    null,
    'approved',
    'Great community idea; routed to Activities & Clubs team.',
    staffId,
    now,
    '2026-11-08T11:30:00.000Z'
  );

  insertSub.run(
    'sub-3',
    centreId,
    'Student',
    'space_proposal',
    'Community mural on the entrance wall',
    'Paint a collaborative mural representing youth hopes and local stories on the main hallway wall.',
    1,
    null,
    'approved',
    'Approved by staff and Youth Leadership Group.',
    staffId,
    now,
    '2026-11-12T14:15:00.000Z'
  );

  insertSub.run(
    'sub-4',
    centreId,
    'Student',
    'idea',
    'Peer-led digital skills & resume clinic',
    'Weekly 45-minute peer session helping older students practice typing, email etiquette, and CV formatting.',
    1,
    null,
    'approved',
    'Approved and scheduled with Peer Learning Team.',
    staffId,
    now,
    '2026-11-18T09:20:00.000Z'
  );

  insertSub.run(
    'sub-5',
    centreId,
    'Local Community Member',
    'space_proposal',
    'Water refill station near the main hall',
    'Adding a clean drinking-water refill station near the activity hall will reduce single-use plastic bottles.',
    1,
    null,
    'approved',
    'Completed with centre facilities support.',
    staffId,
    now,
    '2026-10-15T10:00:00.000Z'
  );

  // Pending submissions (must NOT appear publicly)
  insertSub.run(
    'sub-pending-1',
    centreId,
    'Student',
    'idea',
    'Saturday morning music jam circle',
    'Could we set up a 1-hour acoustic music jam every second Saturday morning?',
    1,
    null,
    'pending',
    null,
    null,
    null,
    '2026-12-15T12:00:00.000Z'
  );

  insertSub.run(
    'sub-pending-2',
    centreId,
    'Local Community Member',
    'feedback',
    'Clearer signposting at the side gate',
    'First-time visitors sometimes miss the side entrance; a welcome board at the gate would help.',
    1,
    null,
    'pending',
    null,
    null,
    null,
    '2026-12-16T15:00:00.000Z'
  );

  // Rejected submission (must NEVER appear publicly, including internal note)
  insertSub.run(
    'sub-rejected-1',
    centreId,
    'Student',
    'feedback',
    'Personal complaint naming an individual',
    'Private complaint removed from public display.',
    1,
    null,
    'rejected',
    'INTERNAL ONLY: Contained personal details; handled offline by safeguarding lead.',
    staffId,
    now,
    '2026-12-10T09:00:00.000Z'
  );

  // Ideas across all 5 stages
  const insertIdea = db.prepare(`
    INSERT INTO ideas (
      id, centre_id, submission_id, title, summary, submission_type, contributor_category,
      stage, responsibility_label, completion_update, is_space_improvement,
      before_description, after_description, created_at, updated_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertIdea.run(
    'idea-1',
    centreId,
    'sub-1',
    'Quiet reading corner with floor cushions',
    'A calm corner near the window with floor cushions and a small bookshelf for reading or quiet study.',
    'space_proposal',
    'Student',
    'Suggested',
    'Space & Environment Team',
    null,
    1,
    'Unused corner next to the east window with stacked spare chairs.',
    null,
    '2026-11-02T10:05:00.000Z',
    '2026-11-02T10:05:00.000Z',
    null
  );

  insertIdea.run(
    'idea-2',
    centreId,
    'sub-2',
    'Weekend intergenerational board-game afternoon',
    'Monthly board-game session where students and local neighbours play chess, carrom, and word games.',
    'activity',
    'Local Community Member',
    'Under Discussion',
    'Activities & Clubs Team',
    null,
    0,
    null,
    null,
    '2026-11-08T11:35:00.000Z',
    '2026-11-10T14:00:00.000Z',
    null
  );

  insertIdea.run(
    'idea-3',
    centreId,
    'sub-3',
    'Community mural on the entrance wall',
    'Collaborative mural representing youth hopes and local stories on the main hallway wall.',
    'space_proposal',
    'Student',
    'Approved',
    'Art Club & Youth Leadership Group',
    null,
    1,
    'Plain white hallway wall with scuffed paint near the entrance.',
    null,
    '2026-11-12T14:20:00.000Z',
    '2026-11-20T16:00:00.000Z',
    null
  );

  insertIdea.run(
    'idea-4',
    centreId,
    'sub-4',
    'Peer-led digital skills & resume clinic',
    'Weekly 45-minute peer session helping older students practice typing, email etiquette, and CV formatting.',
    'idea',
    'Student',
    'In Progress',
    'Peer Learning Team',
    null,
    0,
    null,
    null,
    '2026-11-18T09:25:00.000Z',
    '2026-12-01T11:00:00.000Z',
    null
  );

  insertIdea.run(
    'idea-5',
    centreId,
    'sub-5',
    'Water refill station near the main hall',
    'Clean drinking-water refill station near the activity hall to reduce single-use plastic bottles.',
    'space_proposal',
    'Local Community Member',
    'Done',
    'Centre Facilitation & Space Team',
    'Refill station installed and tested near the main hall entrance. Reusable cups are available at the shared kitchen.',
    1,
    'No drinking-water point near the activity hall; visitors had to walk to the back corridor.',
    'Dedicated filtered water refill station mounted beside the main hall door with clear signage.',
    '2026-10-15T10:10:00.000Z',
    '2026-11-28T17:00:00.000Z',
    '2026-11-28T17:00:00.000Z'
  );

  // Status history
  const insertHist = db.prepare(`
    INSERT INTO idea_status_history (id, idea_id, from_stage, to_stage, actor_user_id, actor_label, note, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertHist.run('hist-1', 'idea-1', null, 'Suggested', staffId, 'Centre Facilitation Team', 'Approved from public submission queue.', '2026-11-02T10:05:00.000Z');
  insertHist.run('hist-2', 'idea-2', null, 'Suggested', staffId, 'Centre Facilitation Team', 'Approved for community review.', '2026-11-08T11:35:00.000Z');
  insertHist.run('hist-3', 'idea-2', 'Suggested', 'Under Discussion', staffId, 'Activities & Clubs Team', 'Reviewing Saturday afternoon room availability.', '2026-11-10T14:00:00.000Z');
  insertHist.run('hist-4', 'idea-3', null, 'Suggested', staffId, 'Centre Facilitation Team', 'Approved from public submission queue.', '2026-11-12T14:20:00.000Z');
  insertHist.run('hist-5', 'idea-3', 'Suggested', 'Approved', staffId, 'Youth Leadership Group', 'Approved at monthly governance meeting; paint supplies budgeted.', '2026-11-20T16:00:00.000Z');
  insertHist.run('hist-6', 'idea-4', 'Approved', 'In Progress', staffId, 'Peer Learning Team', 'First two pilot sessions scheduled for Wednesdays.', '2026-12-01T11:00:00.000Z');
  insertHist.run('hist-7', 'idea-5', 'In Progress', 'Done', staffId, 'Centre Facilitation & Space Team', 'Refill station installed and tested near the main hall entrance.', '2026-11-28T17:00:00.000Z');

  // Public progress comments
  const insertComment = db.prepare(`
    INSERT INTO idea_progress_comments (id, idea_id, author_user_id, author_label, body, is_internal, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertComment.run('comm-1', 'idea-3', youthId, 'Youth Leadership Group', 'Art Club is sketching three mural themes to share at the next meeting.', 0, '2026-11-22T15:00:00.000Z');
  insertComment.run('comm-2', 'idea-3', staffId, 'Centre Facilitation Team', 'INTERNAL: Confirm non-toxic washable paint order with supplier.', 1, '2026-11-23T09:00:00.000Z');
  insertComment.run('comm-3', 'idea-5', staffId, 'Centre Facilitation Team', 'Thank you to everyone who suggested this—the refill station is now live!', 0, '2026-11-28T17:05:00.000Z');

  // Polls
  db.prepare(`
    INSERT INTO polls (id, centre_id, title, description, status, show_results_before_close, created_by, created_at, closes_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'poll-1',
    centreId,
    'Which new club time works best for you?',
    'Help the Youth Leadership Group pick the best weekly slot for our new creative & peer-learning clubs.',
    'open',
    1,
    staffId,
    '2026-12-01T10:00:00.000Z',
    '2027-01-15T18:00:00.000Z'
  );

  const insertOpt = db.prepare('INSERT INTO poll_options (id, poll_id, label, sort_order) VALUES (?, ?, ?, ?)');
  insertOpt.run('opt-1', 'poll-1', 'Wednesday 4:30 PM – 5:30 PM', 1);
  insertOpt.run('opt-2', 'poll-1', 'Friday 4:00 PM – 5:00 PM', 2);
  insertOpt.run('opt-3', 'poll-1', 'Saturday 11:00 AM – 12:00 PM', 3);

  // Sample anonymous aggregate votes
  const insertVote = db.prepare(`
    INSERT INTO votes (id, centre_id, target_type, target_id, option_id, voter_token_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertVote.run('vote-1', centreId, 'idea', 'idea-1', null, 'demo-seed-token-1', now);
  insertVote.run('vote-2', centreId, 'idea', 'idea-1', null, 'demo-seed-token-2', now);
  insertVote.run('vote-3', centreId, 'idea', 'idea-3', null, 'demo-seed-token-1', now);
  insertVote.run('vote-4', centreId, 'poll', 'poll-1', 'opt-1', 'demo-seed-token-1', now);
  insertVote.run('vote-5', centreId, 'poll', 'poll-1', 'opt-3', 'demo-seed-token-2', now);

  // Activities, events, clubs, peer-learning
  const insertAct = db.prepare(`
    INSERT INTO activities (id, centre_id, title, kind, description, schedule_text, event_date, location, facilitator_team, is_published, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  insertAct.run('act-1', centreId, 'Art & Mural Club', 'club', 'Open studio for drawing, painting, and planning the entrance mural.', 'Every Tuesday, 4:00 PM – 5:30 PM', null, 'Creative Room', 'Art & Space Team', youthId, now);
  insertAct.run('act-2', centreId, 'Reading & Story Circle', 'club', 'Relaxed reading time and book-swap corner for all ages.', 'Every Thursday, 4:30 PM – 5:30 PM', null, 'East Window Corner', 'Reading Club Team', youthId, now);
  insertAct.run('act-3', centreId, 'Peer Digital Skills Clinic', 'peer_learning', 'Youth-led help with typing, resumes, and safe online research.', 'Every Wednesday, 4:30 PM – 5:15 PM', null, 'Learning Lab', 'Peer Learning Team', staffId, now);
  insertAct.run('act-4', centreId, 'Community Welcome & Tea Afternoon', 'event', 'Open house for students, families, and neighbours to tour the centre.', 'Saturday, 20 Dec 2026, 3:00 PM', '2026-12-20', 'Main Hall', 'Youth Leadership Group', staffId, now);

  // Shared-responsibility rota
  const insertRota = db.prepare(`
    INSERT INTO rota_items (id, centre_id, task_title, area, schedule_label, assigned_team, status, is_published, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  insertRota.run('rota-1', centreId, 'Set up chairs and welcome table before clubs', 'Main Hall', 'Tue & Thu, 3:45 PM', 'Welcome & Setup Team', 'open', now);
  insertRota.run('rota-2', centreId, 'Organise art supplies and wash brushes', 'Creative Room', 'Tuesdays, 5:30 PM', 'Art & Space Team', 'completed', now);
  insertRota.run('rota-3', centreId, 'Check reading corner books and cushions', 'East Window Corner', 'Fridays, 5:00 PM', 'Reading Club Team', 'open', now);

  // Meetings & Actions
  db.prepare(`
    INSERT INTO meetings (id, centre_id, title, meeting_date, agenda, discussion_summary, decisions, is_published, confidential_notes, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `).run(
    'meet-1',
    centreId,
    'Monthly Youth Leadership Meeting — December 2026',
    '2026-12-22',
    '1. Review mural designs\n2. Finalise reading corner cushions\n3. Plan January community board-game afternoon',
    'Reviewed three mural concepts from Art Club and confirmed water refill station completion.',
    'Approved entrance mural theme; agreed to poll members on new club time slots.',
    'CONFIDENTIAL STAFF NOTE: Ensure extra facilitator cover for evening event.',
    youthId,
    now
  );

  db.prepare(`
    INSERT INTO meeting_actions (id, meeting_id, centre_id, action_text, owner_team, due_date, status, is_published, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `).run('mact-1', 'meet-1', centreId, 'Share mural colour palette on noticeboard', 'Art & Space Team', '2026-12-28', 'in_progress', now);

  db.prepare(`
    INSERT INTO meeting_actions (id, meeting_id, centre_id, action_text, owner_team, due_date, status, is_published, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `).run('mact-2', 'meet-1', centreId, 'Confirm floor cushion donation list with staff', 'Space & Environment Team', '2027-01-05', 'open', now);

  // Youth Space Charter
  db.prepare(`
    INSERT INTO charter_versions (id, centre_id, version_number, title, values_json, body, published_by, is_current, created_at)
    VALUES (?, ?, 1, ?, ?, ?, ?, 1, ?)
  `).run(
    'charter-1',
    centreId,
    'Our Youth Space Charter (v1)',
    JSON.stringify(['Respect', 'Inclusion', 'Safety', 'Cleanliness', 'Shared Responsibility']),
    'Co-created by young people and centre facilitators: We listen with respect, welcome everyone regardless of background, keep our space safe and clean together, and share responsibility for making ideas happen.',
    staffId,
    now
  );

  // Noticeboard Announcements
  const insertAnn = db.prepare(`
    INSERT INTO announcements (id, centre_id, title, body, category, is_published, published_by, published_at, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, 1, ?, ?, null, ?)
  `);
  insertAnn.run('ann-1', centreId, 'Water Refill Station Now Open!', 'Thanks to a community space proposal, our new filtered water refill station is ready near the main hall.', 'improvement', staffId, '2026-12-02T10:00:00.000Z', now);
  insertAnn.run('ann-2', centreId, 'Next Youth Leadership Meeting: 22 Dec', 'All Youth Leadership Group representatives are invited to review the mural sketches and January club timetable.', 'meeting', staffId, '2026-12-10T09:00:00.000Z', now);
  insertAnn.run('ann-3', centreId, 'Community Welcome & Tea Afternoon', 'Join us on Saturday, 20 Dec at 3:00 PM in the Main Hall to meet neighbours, students, and club teams.', 'event', staffId, '2026-12-12T12:00:00.000Z', now);
}
