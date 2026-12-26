import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './security.ts';

/**
 * Clean production & prototype base: creates Thriving Centre, fictional test
 * accounts (staff.demo / youth.demo), the 7-value Youth Space Charter, and safe
 * fictional sample records when the database is empty.
 */
function ensurePrototypeAccounts(db: DatabaseSync, centreId: string, now: string): void {
  const findUser = db.prepare('SELECT id FROM users WHERE centre_id = ? AND username = ?');
  const insertUser = db.prepare(`
    INSERT INTO users (id, centre_id, username, display_name, role, team_label, password_hash, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  if (!findUser.get(centreId, 'staff.demo')) {
    insertUser.run(
      'user-staff-prototype',
      centreId,
      'staff.demo',
      'Centre Facilitator (Test)',
      'staff',
      'Centre Facilitation Team',
      hashPassword('StaffDemo2026!'),
      now
    );
  }
  if (!findUser.get(centreId, 'youth.demo')) {
    insertUser.run(
      'user-youth-prototype',
      centreId,
      'youth.demo',
      'Youth Leader (Test)',
      'youth_leader',
      'Youth Leadership Group',
      hashPassword('YouthDemo2026!'),
      now
    );
  }
}

export function seedProductionBase(db: DatabaseSync): void {
  const now = new Date().toISOString();
  const existing = db.prepare('SELECT COUNT(*) AS count FROM centres').get() as { count: number };
  if (existing.count > 0) {
    const centre = db.prepare("SELECT id FROM centres WHERE slug = 'thriving-centre'").get() as { id: string } | undefined;
    if (centre) {
      ensurePrototypeAccounts(db, centre.id, now);
    }
    return;
  }

  const centreId = 'centre-main';
  const staffId = 'user-staff-prototype';
  const youthId = 'user-youth-prototype';

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.prepare(`
      INSERT INTO centres (id, slug, name, tagline, support_contact_info, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      centreId,
      'thriving-centre',
      'Thriving Centre',
      'From Participants to Co-Creators',
      'Need direct support or have a safeguarding concern? Please speak directly with a Centre Facilitator at the front desk.',
      now
    );

    ensurePrototypeAccounts(db, centreId, now);

    // Youth Space Charter with all 7 shared values
    db.prepare(`
      INSERT INTO charter_versions (
        id, centre_id, version_number, title, values_json, body,
        published_by, updated_by_label, is_current, created_at
      ) VALUES (?, ?, 1, ?, ?, ?, ?, ?, 1, ?)
    `).run(
      'charter-v1',
      centreId,
      'Our Youth Space Charter',
      JSON.stringify([
        'Respect',
        'Inclusion',
        'Safety',
        'Cleanliness',
        'Shared responsibility',
        'Equal participation',
        "Listening to everyone's ideas",
      ]),
      'Co-created by young people and centre facilitators: We treat everyone with respect, ensure equal participation and inclusion, keep our centre safe and clean together, share responsibility for activities, and listen openly to every voice.',
      staffId,
      'Youth Leadership & Staff Team',
      now
    );

    // Safe fictional submissions across contributor categories & broad age groups
    const insertSub = db.prepare(`
      INSERT INTO submissions (
        id, centre_id, contributor_category, submission_type, title, body,
        is_anonymous, optional_contact_note, age_group, space_category, reason,
        expected_benefit, before_description, after_description,
        moderation_status, internal_moderation_note, moderated_by, moderated_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 1, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertSub.run(
      'sample-sub-1',
      centreId,
      'Student',
      'space_proposal',
      '[Sample] Quiet reading corner with floor cushions',
      'A calm corner near the east window with floor cushions and a shared bookshelf for quiet study and reading.',
      '15-18',
      'Reading and learning areas',
      'Students need a quiet space away from games tables during afternoon study hours.',
      'Supports focused reading, homework, and calm peer conversations.',
      'Unused corner beside the east window with stacked spare chairs.',
      'Low reading shelf, washable floor cushions, and warm reading lamp.',
      'approved',
      'Fictional sample approved for tracker.',
      staffId,
      '2026-11-05T10:05:00.000Z',
      '2026-11-05T10:00:00.000Z'
    );
    insertSub.run(
      'sample-sub-2',
      centreId,
      'Local Community Member',
      'activity',
      '[Sample] Intergenerational board-game afternoon',
      'Monthly afternoon where students and local community neighbours play chess, carrom, and word games together.',
      '19+',
      null,
      null,
      null,
      null,
      null,
      'approved',
      'Fictional sample routed to Activities & Clubs Team.',
      staffId,
      '2026-11-12T12:00:00.000Z',
      '2026-11-12T11:30:00.000Z'
    );
    insertSub.run(
      'sample-sub-3',
      centreId,
      'Student',
      'space_proposal',
      '[Sample] Collaborative entrance wall mural',
      'Paint a youth-designed mural reflecting shared values of respect, safety, and inclusion on the main hallway wall.',
      '15-18',
      'Art and decoration',
      'The main corridor feels bare and does not reflect the creativity of young people using the centre.',
      'Creates a welcoming entrance co-created by Art Club and Youth Leaders.',
      'Plain scuffed white hallway wall near the main entrance.',
      'Colourful community-painted mural celebrating youth leadership values.',
      'approved',
      'Fictional sample approved at Youth Leadership meeting.',
      staffId,
      '2026-11-28T16:00:00.000Z',
      '2026-11-20T09:00:00.000Z'
    );
    insertSub.run(
      'sample-sub-4',
      centreId,
      'Student',
      'idea',
      '[Sample] Peer-led digital skills & resume clinic',
      'Weekly 45-minute peer session helping students practice typing, email writing, and resume formatting.',
      'Under 15',
      null,
      null,
      null,
      null,
      null,
      'approved',
      'Fictional sample assigned to Peer Learning Team.',
      staffId,
      '2026-12-01T11:00:00.000Z',
      '2026-11-25T10:15:00.000Z'
    );
    insertSub.run(
      'sample-sub-5',
      centreId,
      'Local Community Member',
      'space_proposal',
      '[Sample] Filtered drinking-water refill station',
      'Clean drinking-water refill station installed near the main hall to reduce single-use plastic bottles.',
      '19+',
      'General centre improvements',
      'Participants currently have to walk across the building to refill water bottles during sports and clubs.',
      'Easy access to clean drinking water and less plastic waste.',
      'No drinking-water point close to the main hall.',
      'Dedicated filtered refill station with clear signage beside the main hall door.',
      'approved',
      'Fictional sample completed.',
      staffId,
      '2026-12-02T17:00:00.000Z',
      '2026-10-18T10:00:00.000Z'
    );
    insertSub.run(
      'sample-sub-6',
      centreId,
      'Student',
      'space_proposal',
      '[Sample] Acoustic music & conversation corner',
      'Set up a small bench and storage rack for acoustic instruments in the music corner.',
      'Under 15',
      'Music and creative spaces',
      'Instruments are currently kept in a locked closet and take 15 minutes to set up.',
      'Encourages spontaneous music practice and peer jamming.',
      'Empty wall space beside the creative studio door.',
      'Padded bench, wall hooks for acoustic guitars, and shared chord book.',
      'pending',
      null,
      null,
      null,
      '2026-12-17T10:30:00.000Z'
    );
    insertSub.run(
      'sample-sub-7',
      centreId,
      'Local Community Member',
      'space_proposal',
      '[Sample] Welcome signboard near the main gate',
      'Adding a colourful painted signboard at the entrance so first-time visitors can find the centre easily.',
      '19+',
      'Art and decoration',
      'First-time visitors sometimes walk past the side entrance.',
      'Clearer welcoming entrance for students and local community members.',
      'Unmarked gate pillar without directional signage.',
      'Hand-painted weatherproof welcome sign showing centre hours.',
      'pending',
      null,
      null,
      null,
      '2026-12-18T09:15:00.000Z'
    );
    insertSub.run(
      'sample-sub-8',
      centreId,
      'Student',
      'feedback',
      '[Sample] Longer evening reading hours on Fridays',
      'Keeping the quiet reading corner open 30 minutes longer on Fridays would help students preparing for exams.',
      'Under 15',
      null,
      null,
      null,
      null,
      null,
      'pending',
      null,
      null,
      null,
      '2026-12-18T14:20:00.000Z'
    );

    // Ideas across all 5 exact stages + Space-Change before/after records
    const insertIdea = db.prepare(`
      INSERT INTO ideas (
        id, centre_id, submission_id, title, summary, submission_type, contributor_category,
        source_role, stage, responsibility_label, completion_update, is_space_improvement,
        space_category, reason, expected_benefit, before_description, after_description,
        before_visual, after_visual, decision_note, created_at, updated_at, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertIdea.run(
      'sample-idea-1',
      centreId,
      'sample-sub-1',
      '[Sample] Quiet reading corner with floor cushions',
      'Calm reading nook beside the window with washable floor cushions and a shared bookshelf.',
      'space_proposal',
      'Student',
      'public',
      'Suggested',
      'Space & Environment Team',
      null,
      1,
      'Reading and learning areas',
      'Students need a quiet study zone away from games tables.',
      'Supports calm reading and homework groups.',
      'Unused corner next to the east window with stacked chairs.',
      'Low bookshelf with washable floor cushions and reading lamp.',
      'empty_corner',
      'reading_nook',
      'Queued for Youth Leadership Space Review.',
      '2026-11-05T10:00:00.000Z',
      '2026-11-05T10:05:00.000Z',
      null
    );
    insertIdea.run(
      'sample-idea-2',
      centreId,
      'sample-sub-2',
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
      null,
      null,
      null,
      null,
      null,
      'Checking Saturday hall availability with clubs coordinator.',
      '2026-11-12T11:30:00.000Z',
      '2026-11-18T14:00:00.000Z',
      null
    );
    insertIdea.run(
      'sample-idea-3',
      centreId,
      'sample-sub-3',
      '[Sample] Collaborative entrance wall mural',
      'Youth-designed mural reflecting shared values of respect, safety, and inclusion on the main corridor wall.',
      'space_proposal',
      'Student',
      'public',
      'Approved',
      'Art Club & Youth Leadership Group',
      null,
      1,
      'Art and decoration',
      'Entrance corridor looks bare and does not reflect youth creativity.',
      'Welcoming entrance showcasing youth artwork.',
      'Plain scuffed hallway wall near the entrance.',
      'Vibrant community-painted mural celebrating shared charter values.',
      'plain_wall',
      'community_mural',
      'Approved at monthly meeting; non-toxic paints requested.',
      '2026-11-20T09:00:00.000Z',
      '2026-11-28T16:00:00.000Z',
      null
    );
    insertIdea.run(
      'sample-idea-4',
      centreId,
      'sample-sub-4',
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
      null,
      null,
      null,
      null,
      null,
      'Pilot sessions running every Wednesday in Learning Lab.',
      '2026-11-25T10:15:00.000Z',
      '2026-12-08T12:00:00.000Z',
      null
    );
    insertIdea.run(
      'sample-idea-5',
      centreId,
      'sample-sub-5',
      '[Sample] Filtered drinking-water refill station',
      'Clean drinking-water refill station installed near the main hall to reduce plastic bottles.',
      'space_proposal',
      'Local Community Member',
      'public',
      'Done',
      'Centre Facilitation Team',
      'Filtered refill station installed and tested near the main hall door.',
      1,
      'General centre improvements',
      'No water refill access close to the activity hall.',
      'Cleaner hydration and fewer single-use plastic bottles.',
      'Bare corridor wall beside the main hall door with no water access.',
      'Dedicated filtered refill station with clear signage beside the main hall door.',
      'empty_hall',
      'water_station',
      'Completed and inspected by Centre Facilitation Team.',
      '2026-10-18T10:00:00.000Z',
      '2026-12-02T17:00:00.000Z',
      '2026-12-02T17:00:00.000Z'
    );

    // Status history & comments
    const insertHist = db.prepare(`
      INSERT INTO idea_status_history (id, idea_id, from_stage, to_stage, actor_user_id, actor_label, note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertHist.run('sample-h-1', 'sample-idea-1', null, 'Suggested', staffId, 'Centre Facilitation Team', 'Approved from public submission queue.', '2026-11-05T10:05:00.000Z');
    insertHist.run('sample-h-2', 'sample-idea-2', 'Suggested', 'Under Discussion', staffId, 'Activities & Clubs Team', 'Reviewing Saturday afternoon room slot.', '2026-11-18T14:00:00.000Z');
    insertHist.run('sample-h-3', 'sample-idea-3', 'Under Discussion', 'Approved', youthId, 'Youth Leadership Group', 'Approved at monthly governance meeting.', '2026-11-28T16:00:00.000Z');
    insertHist.run('sample-h-4', 'sample-idea-4', 'Approved', 'In Progress', staffId, 'Peer Learning Team', 'First two pilot clinics scheduled.', '2026-12-08T12:00:00.000Z');
    insertHist.run('sample-h-5', 'sample-idea-5', 'In Progress', 'Done', staffId, 'Centre Facilitation Team', 'Installed and checked for public use.', '2026-12-02T17:00:00.000Z');

    const insertComm = db.prepare(`
      INSERT INTO idea_progress_comments (id, idea_id, author_user_id, author_label, body, is_internal, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertComm.run('sample-c-1', 'sample-idea-3', youthId, 'Youth Leadership Group', 'Art Club has prepared three mural colour palettes for feedback.', 0, '2026-12-01T15:00:00.000Z');
    insertComm.run('sample-c-2', 'sample-idea-3', staffId, 'Centre Facilitation Team', 'INTERNAL NOTE: Verify washable paint budget with centre coordinator.', 1, '2026-12-02T09:00:00.000Z');
    insertComm.run('sample-c-3', 'sample-idea-5', staffId, 'Centre Facilitation Team', 'Water refill station is now open for everyone near the main hall.', 0, '2026-12-02T17:10:00.000Z');

    // Polls & options
    const insertPoll = db.prepare(`
      INSERT INTO polls (id, centre_id, title, description, status, show_results_before_close, created_by, created_at, closes_at)
      VALUES (?, ?, ?, ?, 'open', 1, ?, ?, ?)
    `);
    insertPoll.run(
      'sample-poll-1',
      centreId,
      '[Sample] Preferred time slot for new weekly clubs',
      'Vote for the weekly time slot that works best for creative and peer-learning clubs.',
      staffId,
      '2026-12-01T10:00:00.000Z',
      '2027-02-28T18:00:00.000Z'
    );
    insertPoll.run(
      'sample-poll-2',
      centreId,
      '[Sample] Next space improvement priority',
      'Which approved space improvement should our teams start first?',
      staffId,
      '2026-12-05T10:00:00.000Z',
      '2027-02-28T18:00:00.000Z'
    );

    const insertOpt = db.prepare('INSERT INTO poll_options (id, poll_id, label, sort_order) VALUES (?, ?, ?, ?)');
    insertOpt.run('sample-opt-1', 'sample-poll-1', 'Wednesday 4:30 PM – 5:30 PM', 1);
    insertOpt.run('sample-opt-2', 'sample-poll-1', 'Friday 4:00 PM – 5:00 PM', 2);
    insertOpt.run('sample-opt-3', 'sample-poll-1', 'Saturday 11:00 AM – 12:00 PM', 3);
    insertOpt.run('sample-opt-4', 'sample-poll-2', 'Quiet reading corner cushions', 1);
    insertOpt.run('sample-opt-5', 'sample-poll-2', 'Entrance wall mural', 2);
    insertOpt.run('sample-opt-6', 'sample-poll-2', 'Gate welcome signboard', 3);

    // Aggregate votes
    const insertVote = db.prepare(`
      INSERT INTO votes (id, centre_id, target_type, target_id, option_id, voter_token_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertVote.run('sample-v-1', centreId, 'idea', 'sample-idea-1', null, 'sample-hash-01', now);
    insertVote.run('sample-v-2', centreId, 'idea', 'sample-idea-1', null, 'sample-hash-02', now);
    insertVote.run('sample-v-3', centreId, 'idea', 'sample-idea-3', null, 'sample-hash-01', now);
    insertVote.run('sample-v-4', centreId, 'idea', 'sample-idea-3', null, 'sample-hash-02', now);
    insertVote.run('sample-v-5', centreId, 'idea', 'sample-idea-3', null, 'sample-hash-03', now);
    insertVote.run('sample-v-6', centreId, 'idea', 'sample-idea-4', null, 'sample-hash-01', now);
    insertVote.run('sample-v-7', centreId, 'poll', 'sample-poll-1', 'sample-opt-1', 'sample-hash-01', now);
    insertVote.run('sample-v-8', centreId, 'poll', 'sample-poll-1', 'sample-opt-3', 'sample-hash-02', now);
    insertVote.run('sample-v-9', centreId, 'poll', 'sample-poll-1', 'sample-opt-3', 'sample-hash-03', now);
    insertVote.run('sample-v-10', centreId, 'poll', 'sample-poll-2', 'sample-opt-4', 'sample-hash-01', now);
    insertVote.run('sample-v-11', centreId, 'poll', 'sample-poll-2', 'sample-opt-5', 'sample-hash-02', now);

    // Activities, Clubs, Events, Peer Learning (both upcoming and completed)
    const insertAct = db.prepare(`
      INSERT INTO activities (id, centre_id, title, kind, description, schedule_text, event_date, location, facilitator_team, is_published, is_completed, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);
    insertAct.run('sample-act-1', centreId, '[Sample] Art & Mural Club', 'club', 'Open studio for drawing, painting, and planning the entrance mural.', 'Every Tuesday, 4:00 PM – 5:30 PM', null, 'Creative Room', 'Art & Space Team', 0, youthId, now);
    insertAct.run('sample-act-2', centreId, '[Sample] Reading & Story Circle', 'club', 'Relaxed reading hour and book exchange for all ages.', 'Every Thursday, 4:30 PM – 5:30 PM', null, 'East Window Corner', 'Reading Club Team', 0, youthId, now);
    insertAct.run('sample-act-3', centreId, '[Sample] Peer Digital Skills Clinic', 'peer_learning', 'Youth-led clinic covering typing, email writing, and resume formatting basics.', 'Every Wednesday, 4:30 PM – 5:15 PM', null, 'Learning Lab', 'Peer Learning Team', 0, staffId, now);
    insertAct.run('sample-act-4', centreId, '[Sample] Community Open Afternoon', 'event', 'Welcome gathering for students, families, and local neighbours to explore centre clubs.', 'Saturday, 09 Jan 2027, 3:00 PM', '2027-01-09', 'Main Hall', 'Youth Leadership Group', 0, staffId, now);
    insertAct.run('sample-act-5', centreId, '[Sample] Intergenerational Board-Game Event', 'event', 'Friendly afternoon of chess, carrom, and word games for students and community members.', 'Saturday, 16 Jan 2027, 2:30 PM', '2027-01-16', 'Main Hall', 'Activities & Clubs Team', 0, staffId, now);
    insertAct.run('sample-act-6', centreId, '[Sample] Safe Online Research Workshop (Completed)', 'peer_learning', 'Peer-facilitated workshop helping 18 students verify online information safely.', 'Completed on 12 Dec 2026', '2026-12-12', 'Learning Lab', 'Peer Learning Team', 1, staffId, now);
    insertAct.run('sample-act-7', centreId, '[Sample] Winter Games & Conversation Evening (Completed)', 'activity', 'Youth-organised community games evening and listening circle.', 'Completed on 05 Dec 2026', '2026-12-05', 'Main Hall', 'Games & Conversation Club', 1, youthId, now);

    // Shared-responsibility rota
    const insertRota = db.prepare(`
      INSERT INTO rota_items (id, centre_id, task_title, area, schedule_label, assigned_team, status, is_published, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    insertRota.run('sample-rota-1', centreId, '[Sample] Arrange chairs and welcome desk', 'Main Hall', 'Tue & Thu, 3:45 PM', 'Welcome & Setup Team', 'open', now);
    insertRota.run('sample-rota-2', centreId, '[Sample] Clean brushes and store art supplies', 'Creative Room', 'Tuesdays, 5:30 PM', 'Art & Space Team', 'completed', now);
    insertRota.run('sample-rota-3', centreId, '[Sample] Tidy reading corner bookshelf', 'East Window Corner', 'Fridays, 5:00 PM', 'Reading Club Team', 'open', now);

    // Meetings & follow-up actions
    const insertMeet = db.prepare(`
      INSERT INTO meetings (id, centre_id, title, meeting_date, meeting_type, agenda, discussion_summary, decisions, comments, is_published, confidential_notes, created_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
    `);
    insertMeet.run(
      'sample-meet-1',
      centreId,
      '[Sample] Monthly Youth Leadership Meeting — January 2027',
      '2027-01-12',
      'Monthly Youth Leadership',
      '1. Review entrance mural colour sketches\n2. Plan reading corner cushions\n3. Coordinate January club timetable',
      'Reviewed three mural themes from Art Club and confirmed the water refill station is operational.',
      'Approved collaborative entrance mural concept; agreed to open club-timing poll.',
      'Youth representatives from all three age brackets contributed ideas.',
      'CONFIDENTIAL STAFF NOTE: Ensure two adult facilitators are rostered for Saturday event.',
      youthId,
      now,
      now
    );
    insertMeet.run(
      'sample-meet-2',
      centreId,
      '[Sample] Space Review Working Session — December 2026',
      '2026-12-14',
      'Space Review',
      '1. Inspect water refill station\n2. Review quiet reading corner proposal',
      'Walked through the main hall and east window corner to assess accessibility and safety.',
      'Marked water refill station Done; routed reading corner to Space & Environment Team.',
      'Follow-up walk-through scheduled after winter break.',
      'CONFIDENTIAL STAFF NOTE: Storage cupboard lock repaired by facilities.',
      staffId,
      now,
      now
    );

    const insertMA = db.prepare(`
      INSERT INTO meeting_actions (id, meeting_id, centre_id, action_text, owner_team, due_date, status, is_published, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    insertMA.run('sample-ma-1', 'sample-meet-1', centreId, '[Sample] Post mural colour palette on noticeboard', 'Art & Space Team', '2027-01-15', 'in_progress', now);
    insertMA.run('sample-ma-2', 'sample-meet-1', centreId, '[Sample] Gather floor cushion size options from reading club', 'Space & Environment Team', '2027-01-20', 'open', now);
    insertMA.run('sample-ma-3', 'sample-meet-2', centreId, '[Sample] Place reusable cup signage beside water station', 'Centre Facilitation Team', '2026-12-18', 'done', now);

    // Noticeboard announcements
    const insertAnn = db.prepare(`
      INSERT INTO announcements (id, centre_id, title, body, category, is_published, published_by, published_at, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?, 1, ?, ?, NULL, ?)
    `);
    insertAnn.run('sample-ann-1', centreId, '[Sample] Filtered Water Refill Station Open', 'Thanks to a community space proposal, our filtered drinking-water refill station is ready near the main hall.', 'improvement', staffId, '2026-12-03T10:00:00.000Z', now);
    insertAnn.run('sample-ann-2', centreId, '[Sample] Next Youth Leadership Meeting — 12 Jan', 'Youth Leadership Group representatives will review mural sketches and January club schedules.', 'meeting', staffId, '2026-12-12T09:00:00.000Z', now);
    insertAnn.run('sample-ann-3', centreId, '[Sample] Community Open Afternoon', 'Join students and local neighbours on Saturday, 09 Jan at 3:00 PM in the Main Hall.', 'event', staffId, '2026-12-15T12:00:00.000Z', now);

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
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
      is_anonymous, optional_contact_note, age_group, moderation_status, internal_moderation_note,
      moderated_by, moderated_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
    '15-18',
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
    '19+',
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
    '15-18',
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
    '15-18',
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
    '19+',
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
    'Under 15',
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
    'Prefer not to say',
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
    'Prefer not to say',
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
      space_category, reason, expected_benefit, before_description, after_description,
      before_visual, after_visual, created_at, updated_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
    'Reading and learning areas',
    'Need quiet study zone away from games tables.',
    'Supports focused reading.',
    'Unused corner next to the east window with stacked spare chairs.',
    'Cozy cushions and low bookshelf.',
    'empty_corner',
    'reading_nook',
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
    null,
    null,
    null,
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
    'Art and decoration',
    'Entrance feels bare.',
    'Welcoming youth-led art.',
    'Plain white hallway wall with scuffed paint near the entrance.',
    'Community mural.',
    'plain_wall',
    'community_mural',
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
    null,
    null,
    null,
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
    'General centre improvements',
    'Visitors had to walk to back corridor.',
    'Accessible clean water.',
    'No drinking-water point near the activity hall; visitors had to walk to the back corridor.',
    'Dedicated filtered water refill station mounted beside the main hall door with clear signage.',
    'empty_hall',
    'water_station',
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
    INSERT INTO activities (id, centre_id, title, kind, description, schedule_text, event_date, location, facilitator_team, is_published, is_completed, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `);
  insertAct.run('act-1', centreId, 'Art & Mural Club', 'club', 'Open studio for drawing, painting, and planning the entrance mural.', 'Every Tuesday, 4:00 PM – 5:30 PM', null, 'Creative Room', 'Art & Space Team', 0, youthId, now);
  insertAct.run('act-2', centreId, 'Reading & Story Circle', 'club', 'Relaxed reading time and book-swap corner for all ages.', 'Every Thursday, 4:30 PM – 5:30 PM', null, 'East Window Corner', 'Reading Club Team', 0, youthId, now);
  insertAct.run('act-3', centreId, 'Peer Digital Skills Clinic', 'peer_learning', 'Youth-led help with typing, resumes, and safe online research.', 'Every Wednesday, 4:30 PM – 5:15 PM', null, 'Learning Lab', 'Peer Learning Team', 0, staffId, now);
  insertAct.run('act-4', centreId, 'Community Welcome & Tea Afternoon', 'event', 'Open house for students, families, and neighbours to tour the centre.', 'Saturday, 20 Dec 2026, 3:00 PM', '2026-12-20', 'Main Hall', 'Youth Leadership Group', 0, staffId, now);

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
    INSERT INTO meetings (id, centre_id, title, meeting_date, meeting_type, agenda, discussion_summary, decisions, comments, is_published, confidential_notes, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
  `).run(
    'meet-1',
    centreId,
    'Monthly Youth Leadership Meeting — December 2026',
    '2026-12-22',
    'Monthly Youth Leadership',
    '1. Review mural designs\n2. Finalise reading corner cushions\n3. Plan January community board-game afternoon',
    'Reviewed three mural concepts from Art Club and confirmed water refill station completion.',
    'Approved entrance mural theme; agreed to poll members on new club time slots.',
    'Action owners confirmed for January.',
    'CONFIDENTIAL STAFF NOTE: Ensure extra facilitator cover for evening event.',
    youthId,
    now,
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
    INSERT INTO charter_versions (id, centre_id, version_number, title, values_json, body, published_by, updated_by_label, is_current, created_at)
    VALUES (?, ?, 1, ?, ?, ?, ?, ?, 1, ?)
  `).run(
    'charter-1',
    centreId,
    'Our Youth Space Charter (v1)',
    JSON.stringify([
      'Respect',
      'Inclusion',
      'Safety',
      'Cleanliness',
      'Shared responsibility',
      'Equal participation',
      "Listening to everyone's ideas",
    ]),
    'Co-created by young people and centre facilitators: We listen with respect, welcome everyone regardless of background, keep our space safe and clean together, and share responsibility for making ideas happen.',
    staffId,
    'Centre Facilitation Team',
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
