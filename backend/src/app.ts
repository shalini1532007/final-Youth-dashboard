import { randomUUID } from 'node:crypto';
import express, { type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import {
  AGE_GROUPS,
  CONTRIBUTOR_CATEGORIES,
  IDEA_STAGES,
  MEETING_TYPES,
  SPACE_CATEGORIES,
  SUBMISSION_TYPES,
  type IdeaStage,
} from './db.ts';
import {
  attachAuth,
  clearSessionCookie,
  getOrCreateVoterTokenHash,
  requireRole,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './security.ts';

const submissionSchema = z.object({
  contributor_category: z.enum(CONTRIBUTOR_CATEGORIES),
  submission_type: z.enum(SUBMISSION_TYPES),
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(140),
  body: z.string().trim().min(10, 'Please share a bit more detail (at least 10 characters).').max(2000),
  is_anonymous: z.boolean().default(true),
  optional_contact_note: z.string().trim().max(200).optional(),
  age_group: z.enum(AGE_GROUPS).default('Prefer not to say'),
  space_category: z.enum(SPACE_CATEGORIES).optional(),
  reason: z.string().trim().max(600).optional(),
  expected_benefit: z.string().trim().max(600).optional(),
  before_description: z.string().trim().max(600).optional(),
  after_description: z.string().trim().max(600).optional(),
});

const moderationSchema = z.object({
  action: z.enum(['approve', 'reject', 'request_changes']),
  internal_moderation_note: z.string().trim().max(1000).optional(),
  responsibility_label: z.string().trim().min(2).max(100).optional(),
  is_space_improvement: z.boolean().optional(),
  initial_stage: z.enum(['Suggested', 'Under Discussion', 'Approved']).optional(),
});

const stageUpdateSchema = z.object({
  to_stage: z.enum(IDEA_STAGES),
  responsibility_label: z.string().trim().min(2).max(100).optional(),
  note: z.string().trim().min(2, 'Please include a short progress note.').max(500),
  completion_update: z.string().trim().max(1000).optional(),
  before_description: z.string().trim().max(600).optional(),
  after_description: z.string().trim().max(600).optional(),
  before_visual: z.string().trim().max(60).optional(),
  after_visual: z.string().trim().max(60).optional(),
  decision_note: z.string().trim().max(600).optional(),
  space_category: z.enum(SPACE_CATEGORIES).optional(),
  reason: z.string().trim().max(600).optional(),
  expected_benefit: z.string().trim().max(600).optional(),
});

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(express.json({ limit: '256kb' }));
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(attachAuth(db));

  // Track SSE clients per centre for Live Approved-Announcement Updates
  const sseClients = new Map<string, Set<Response>>();
  function broadcastNoticeboardUpdate(centreId: string, reason: string) {
    const clients = sseClients.get(centreId);
    if (!clients) return;
    const payload = JSON.stringify({ type: 'noticeboard_updated', reason, timestamp: new Date().toISOString() });
    for (const res of clients) {
      res.write(`data: ${payload}\n\n`);
    }
  }

  function getCentreBySlug(slug: string) {
    return db
      .prepare('SELECT id, slug, name, tagline, support_contact_info FROM centres WHERE slug = ?')
      .get(slug) as
      | { id: string; slug: string; name: string; tagline: string; support_contact_info: string }
      | undefined;
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // ---------------- AUTH ----------------
  app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.json({ user: null });
      return;
    }
    res.json({
      user: {
        userId: req.user.userId,
        centreId: req.user.centreId,
        role: req.user.role,
        displayName: req.user.displayName,
        teamLabel: req.user.teamLabel,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const parsed = z
      .object({
        username: z.string().trim().min(1),
        password: z.string().min(1),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const user = db
      .prepare(
        'SELECT id, centre_id, username, display_name, role, team_label, password_hash, is_active FROM users WHERE username = ?'
      )
      .get(parsed.data.username) as
      | {
          id: string;
          centre_id: string;
          username: string;
          display_name: string;
          role: 'staff' | 'youth_leader';
          team_label: string;
          password_hash: string;
          is_active: number;
        }
      | undefined;

    if (!user || user.is_active !== 1 || !verifyPassword(parsed.data.password, user.password_hash)) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      centreId: user.centre_id,
      role: user.role,
      displayName: user.display_name,
      teamLabel: user.team_label,
    });
    setSessionCookie(res, token);

    res.json({
      user: {
        userId: user.id,
        centreId: user.centre_id,
        role: user.role,
        displayName: user.display_name,
        teamLabel: user.team_label,
      },
    });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // ---------------- PUBLIC CENTRE ROUTES ----------------
  app.get('/api/public/:centreSlug/overview', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    const announcements = db
      .prepare(
        'SELECT id, title, body, category, published_at FROM announcements WHERE centre_id = ? AND is_published = 1 ORDER BY published_at DESC LIMIT 5'
      )
      .all(centre.id);

    const charter = db
      .prepare(
        'SELECT id, version_number, title, values_json, body, created_at FROM charter_versions WHERE centre_id = ? AND is_current = 1'
      )
      .get(centre.id) as
      | { id: string; version_number: number; title: string; values_json: string; body: string; created_at: string }
      | undefined;

    const counts = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM ideas WHERE centre_id = ?) AS approved_ideas,
          (SELECT COUNT(*) FROM ideas WHERE centre_id = ? AND stage = 'Done') AS completed_ideas,
          (SELECT COUNT(*) FROM activities WHERE centre_id = ? AND is_published = 1) AS active_programs`
      )
      .get(centre.id, centre.id, centre.id);

    res.json({
      centre,
      announcements,
      charter: charter ? { ...charter, values: JSON.parse(charter.values_json) } : null,
      counts,
    });
  });

  app.post('/api/public/:centreSlug/submissions', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    const parsed = submissionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid submission.' });
      return;
    }

    const data = parsed.data;
    const id = `sub-${randomUUID()}`;
    const now = new Date().toISOString();
    // Enforce anonymity: never store contact note when anonymous is selected
    const contactNote = data.is_anonymous ? null : data.optional_contact_note || null;

    db.prepare(`
      INSERT INTO submissions (
        id, centre_id, contributor_category, submission_type, title, body,
        is_anonymous, optional_contact_note, age_group, space_category, reason,
        expected_benefit, before_description, after_description, moderation_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    `).run(
      id,
      centre.id,
      data.contributor_category,
      data.submission_type,
      data.title,
      data.body,
      data.is_anonymous ? 1 : 0,
      contactNote,
      data.age_group,
      data.space_category ?? null,
      data.reason ?? null,
      data.expected_benefit ?? null,
      data.before_description ?? null,
      data.after_description ?? null,
      now
    );

    res.status(201).json({
      id,
      moderation_status: 'pending',
      contributor_category: data.contributor_category,
      is_anonymous: data.is_anonymous,
      message:
        'Thank you! Your contribution has been saved and sent to the staff moderation queue before any public display.',
    });
  });

  app.get('/api/public/:centreSlug/submissions/:submissionId/status', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    // Strictly return status metadata only; never expose internal_moderation_note or private contact info
    const row = db
      .prepare(
        `SELECT id, title, submission_type, contributor_category, moderation_status, created_at, moderated_at
         FROM submissions
         WHERE id = ? AND centre_id = ?`
      )
      .get(req.params.submissionId, centre.id);

    if (!row) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    res.json({ submission: row });
  });

  app.get('/api/public/:centreSlug/ideas', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    const ideas = db
      .prepare(`
        SELECT i.id, i.title, i.summary, i.submission_type, i.contributor_category,
               i.source_role, i.stage, i.responsibility_label, i.completion_update,
               i.is_space_improvement, i.space_category, i.reason, i.expected_benefit,
               i.before_description, i.after_description, i.before_visual, i.after_visual,
               i.decision_note, i.created_at, i.updated_at, i.completed_at,
               (SELECT COUNT(*) FROM votes v WHERE v.target_type = 'idea' AND v.target_id = i.id) AS vote_count
        FROM ideas i
        WHERE i.centre_id = ?
        ORDER BY i.updated_at DESC
      `)
      .all(centre.id) as Array<Record<string, unknown>>;

    const historyStmt = db.prepare(
      'SELECT id, from_stage, to_stage, actor_label, note, created_at FROM idea_status_history WHERE idea_id = ? ORDER BY created_at ASC'
    );
    // Strictly exclude internal comments on public endpoint
    const commentStmt = db.prepare(
      'SELECT id, author_label, body, created_at FROM idea_progress_comments WHERE idea_id = ? AND is_internal = 0 ORDER BY created_at ASC'
    );

    const enriched = ideas.map((idea) => ({
      ...idea,
      is_space_improvement: Boolean(idea.is_space_improvement),
      history: historyStmt.all(String(idea.id)),
      comments: commentStmt.all(String(idea.id)),
    }));

    res.json({ stages: IDEA_STAGES, ideas: enriched });
  });

  app.post('/api/public/:centreSlug/ideas/:ideaId/vote', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    const idea = db
      .prepare('SELECT id FROM ideas WHERE id = ? AND centre_id = ?')
      .get(req.params.ideaId, centre.id) as { id: string } | undefined;
    if (!idea) {
      res.status(404).json({ error: 'Approved idea not found.' });
      return;
    }

    const voterTokenHash = getOrCreateVoterTokenHash(req, res);
    const id = `vote-${randomUUID()}`;
    const now = new Date().toISOString();

    try {
      db.prepare(
        `INSERT INTO votes (id, centre_id, target_type, target_id, option_id, voter_token_hash, created_at)
         VALUES (?, ?, 'idea', ?, NULL, ?, ?)`
      ).run(id, centre.id, idea.id, voterTokenHash, now);
    } catch {
      res.status(409).json({
        error:
          'A vote from this browser has already been recorded for this idea. (Anonymous voting limits repeat votes per browser without verifying personal identity.)',
      });
      return;
    }

    const countRow = db
      .prepare("SELECT COUNT(*) AS vote_count FROM votes WHERE target_type = 'idea' AND target_id = ?")
      .get(idea.id) as { vote_count: number };

    res.status(201).json({ idea_id: idea.id, vote_count: countRow.vote_count });
  });

  app.get('/api/public/:centreSlug/polls', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    const polls = db
      .prepare(
        'SELECT id, title, description, status, show_results_before_close, created_at, closes_at FROM polls WHERE centre_id = ? ORDER BY created_at DESC'
      )
      .all(centre.id) as Array<{
      id: string;
      title: string;
      description: string;
      status: 'open' | 'closed';
      show_results_before_close: number;
      created_at: string;
      closes_at: string | null;
    }>;

    const optionStmt = db.prepare(
      'SELECT id, label, sort_order FROM poll_options WHERE poll_id = ? ORDER BY sort_order ASC'
    );
    const optionCountStmt = db.prepare(
      "SELECT COUNT(*) AS votes FROM votes WHERE target_type = 'poll' AND target_id = ? AND option_id = ?"
    );

    const result = polls.map((poll) => {
      const canShowResults = poll.show_results_before_close === 1 || poll.status === 'closed';
      const options = (optionStmt.all(poll.id) as Array<{ id: string; label: string; sort_order: number }>).map(
        (opt) => {
          const votes = canShowResults
            ? (optionCountStmt.get(poll.id, opt.id) as { votes: number }).votes
            : null;
          return { ...opt, votes };
        }
      );
      const totalVotes = canShowResults
        ? options.reduce((sum, o) => sum + (o.votes ?? 0), 0)
        : null;
      return {
        ...poll,
        show_results_before_close: Boolean(poll.show_results_before_close),
        results_visible: canShowResults,
        total_votes: totalVotes,
        options,
      };
    });

    res.json({ polls: result });
  });

  app.post('/api/public/:centreSlug/polls/:pollId/vote', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    const parsed = z.object({ option_id: z.string().min(1) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please choose an option.' });
      return;
    }

    const poll = db
      .prepare('SELECT id, status FROM polls WHERE id = ? AND centre_id = ?')
      .get(req.params.pollId, centre.id) as { id: string; status: 'open' | 'closed' } | undefined;

    if (!poll) {
      res.status(404).json({ error: 'Poll not found.' });
      return;
    }
    if (poll.status !== 'open') {
      res.status(400).json({ error: 'This poll is closed.' });
      return;
    }

    const option = db
      .prepare('SELECT id FROM poll_options WHERE id = ? AND poll_id = ?')
      .get(parsed.data.option_id, poll.id);
    if (!option) {
      res.status(400).json({ error: 'Invalid poll option.' });
      return;
    }

    const voterTokenHash = getOrCreateVoterTokenHash(req, res);
    const id = `vote-${randomUUID()}`;
    const now = new Date().toISOString();

    try {
      db.prepare(
        `INSERT INTO votes (id, centre_id, target_type, target_id, option_id, voter_token_hash, created_at)
         VALUES (?, ?, 'poll', ?, ?, ?, ?)`
      ).run(id, centre.id, poll.id, parsed.data.option_id, voterTokenHash, now);
    } catch {
      res.status(409).json({
        error:
          'A vote from this browser has already been recorded for this poll. (Anonymous voting limits repeat votes per browser without verifying personal identity.)',
      });
      return;
    }

    res.status(201).json({ ok: true, poll_id: poll.id });
  });

  app.get('/api/public/:centreSlug/space', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    const activities = db
      .prepare(
        'SELECT id, title, kind, description, schedule_text, event_date, location, facilitator_team, is_completed FROM activities WHERE centre_id = ? AND is_published = 1 ORDER BY is_completed ASC, created_at DESC'
      )
      .all(centre.id);

    const rota = db
      .prepare(
        'SELECT id, task_title, area, schedule_label, assigned_team, status, updated_at FROM rota_items WHERE centre_id = ? AND is_published = 1 ORDER BY updated_at DESC'
      )
      .all(centre.id);

    const rawSpaceImprovements = db
      .prepare(
        `SELECT id, title, summary, stage, responsibility_label, space_category, reason, expected_benefit,
                before_description, after_description, before_visual, after_visual, decision_note,
                completion_update, created_at, updated_at, completed_at
         FROM ideas WHERE centre_id = ? AND is_space_improvement = 1 ORDER BY updated_at DESC`
      )
      .all(centre.id) as Array<Record<string, unknown>>;

    const commentStmt = db.prepare(
      'SELECT id, author_label, body, created_at FROM idea_progress_comments WHERE idea_id = ? AND is_internal = 0 ORDER BY created_at ASC'
    );
    const spaceImprovements = rawSpaceImprovements.map((sp) => ({
      ...sp,
      comments: commentStmt.all(String(sp.id)),
    }));

    res.json({ activities, rota, spaceImprovements });
  });

  app.get('/api/public/:centreSlug/governance', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    // Strictly exclude confidential_notes on public endpoint
    const meetings = db
      .prepare(
        'SELECT id, title, meeting_date, meeting_type, agenda, discussion_summary, decisions, comments, created_at, updated_at FROM meetings WHERE centre_id = ? AND is_published = 1 ORDER BY meeting_date DESC'
      )
      .all(centre.id);

    const actions = db
      .prepare(
        'SELECT id, meeting_id, action_text, owner_team, due_date, status FROM meeting_actions WHERE centre_id = ? AND is_published = 1 ORDER BY created_at DESC'
      )
      .all(centre.id);

    const charterVersions = db
      .prepare(
        'SELECT id, version_number, title, values_json, body, updated_by_label, is_current, created_at FROM charter_versions WHERE centre_id = ? ORDER BY version_number DESC'
      )
      .all(centre.id) as Array<{
      id: string;
      version_number: number;
      title: string;
      values_json: string;
      body: string;
      updated_by_label: string;
      is_current: number;
      created_at: string;
    }>;

    const formattedVersions = charterVersions.map((c) => ({
      id: c.id,
      version_number: c.version_number,
      title: c.title,
      values: JSON.parse(c.values_json) as string[],
      body: c.body,
      updated_by_label: c.updated_by_label,
      is_current: Boolean(c.is_current),
      created_at: c.created_at,
    }));

    const currentCharter = formattedVersions.find((c) => c.is_current) ?? formattedVersions[0] ?? null;

    res.json({
      meetings,
      actions,
      charter: currentCharter,
      charterHistory: formattedVersions,
    });
  });

  function buildSummaryMetrics(centreId: string) {
    const ideaStats = db
      .prepare('SELECT stage, COUNT(*) AS count FROM ideas WHERE centre_id = ? GROUP BY stage')
      .all(centreId) as Array<{ stage: IdeaStage; count: number }>;

    const stageCounts: Record<IdeaStage, number> = {
      Suggested: 0,
      'Under Discussion': 0,
      Approved: 0,
      'In Progress': 0,
      Done: 0,
    };
    for (const row of ideaStats) {
      stageCounts[row.stage] = row.count;
    }

    const totalTrackedIdeas = Object.values(stageCounts).reduce((a, b) => a + b, 0);
    const totalSubmissions = (
      db.prepare('SELECT COUNT(*) AS c FROM submissions WHERE centre_id = ?').get(centreId) as { c: number }
    ).c;
    const directStaffIdeas = (
      db
        .prepare('SELECT COUNT(*) AS c FROM ideas WHERE centre_id = ? AND submission_id IS NULL')
        .get(centreId) as { c: number }
    ).c;
    const totalIdeasReceived = totalSubmissions + directStaffIdeas;
    const totalVotes = (
      db.prepare('SELECT COUNT(*) AS c FROM votes WHERE centre_id = ?').get(centreId) as { c: number }
    ).c;

    const ageRows = db
      .prepare('SELECT age_group, COUNT(*) AS count FROM submissions WHERE centre_id = ? GROUP BY age_group')
      .all(centreId) as Array<{ age_group: string; count: number }>;

    const ageMap = new Map<string, number>();
    for (const r of ageRows) ageMap.set(r.age_group, r.count);
    const participationByAgeGroup = AGE_GROUPS.map((group) => {
      const count = ageMap.get(group) ?? 0;
      return {
        age_group: group,
        count: count > 0 && count < 3 ? 'Suppressed (<3)' : count,
        raw_suppressed: count > 0 && count < 3,
      };
    });

    const catRows = db
      .prepare(
        'SELECT contributor_category, COUNT(*) AS count FROM submissions WHERE centre_id = ? GROUP BY contributor_category'
      )
      .all(centreId) as Array<{ contributor_category: string; count: number }>;

    const categoryTotals = catRows.map((r) => ({
      category: r.contributor_category,
      count: r.count < 3 && r.count > 0 ? 'Suppressed (<3)' : r.count,
      note: 'Self-selected category for aggregate reporting; not verified identity.',
    }));

    return {
      total_ideas_received: totalIdeasReceived,
      total_tracked_ideas: totalTrackedIdeas,
      completed_ideas: stageCounts.Done,
      completion_rate_percent:
        totalTrackedIdeas > 0 ? Math.round((stageCounts.Done / totalTrackedIdeas) * 100) : null,
      total_votes: totalVotes,
      stage_counts: stageCounts,
      participation_by_age_group: participationByAgeGroup,
      category_totals: categoryTotals,
    };
  }

  app.get('/api/public/:centreSlug/noticeboard', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    const announcements = db
      .prepare(
        'SELECT id, title, body, category, published_at FROM announcements WHERE centre_id = ? AND is_published = 1 ORDER BY published_at DESC'
      )
      .all(centre.id);

    const approvedSuggestions = db
      .prepare(
        `SELECT id, title, summary, submission_type, contributor_category, stage, responsibility_label, is_space_improvement, updated_at
         FROM ideas
         WHERE centre_id = ? AND stage IN ('Approved', 'In Progress')
         ORDER BY updated_at DESC LIMIT 8`
      )
      .all(centre.id);

    const upcomingActivities = db
      .prepare(
        'SELECT id, title, kind, description, schedule_text, event_date, location, facilitator_team FROM activities WHERE centre_id = ? AND is_published = 1 AND is_completed = 0 ORDER BY event_date ASC, created_at DESC LIMIT 8'
      )
      .all(centre.id);

    const completedActivities = db
      .prepare(
        'SELECT id, title, kind, description, schedule_text, event_date, location, facilitator_team FROM activities WHERE centre_id = ? AND is_published = 1 AND is_completed = 1 ORDER BY event_date DESC, created_at DESC LIMIT 6'
      )
      .all(centre.id);

    const completedImprovements = db
      .prepare(
        "SELECT id, title, responsibility_label, completion_update, completed_at FROM ideas WHERE centre_id = ? AND stage = 'Done' ORDER BY completed_at DESC LIMIT 6"
      )
      .all(centre.id);

    const nextMeeting = db
      .prepare(
        'SELECT id, title, meeting_date, meeting_type, agenda, decisions FROM meetings WHERE centre_id = ? AND is_published = 1 ORDER BY meeting_date DESC LIMIT 1'
      )
      .get(centre.id);

    const summary = buildSummaryMetrics(centre.id);

    res.json({
      announcements,
      approvedSuggestions,
      upcomingActivities,
      completedActivities,
      completedImprovements,
      nextMeeting: nextMeeting ?? null,
      summary,
    });
  });

  app.get('/api/public/:centreSlug/noticeboard/stream', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let set = sseClients.get(centre.id);
    if (!set) {
      set = new Set();
      sseClients.set(centre.id, set);
    }
    set.add(res);
    res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);

    req.on('close', () => {
      set?.delete(res);
    });
  });

  app.get('/api/public/:centreSlug/insights', (req, res) => {
    const centre = getCentreBySlug(req.params.centreSlug);
    if (!centre) {
      res.status(404).json({ error: 'Centre not found.' });
      return;
    }

    const summary = buildSummaryMetrics(centre.id);

    // Team-based Achievement Board (strictly team-level, never individual scores)
    const teamAchievements = db
      .prepare(
        `SELECT responsibility_label AS team_name,
                COUNT(*) AS ideas_supported,
                SUM(CASE WHEN stage = 'Done' THEN 1 ELSE 0 END) AS ideas_completed
         FROM ideas
         WHERE centre_id = ?
         GROUP BY responsibility_label
         ORDER BY ideas_completed DESC, ideas_supported DESC`
      )
      .all(centre.id);

    const roadmap = db
      .prepare(
        `SELECT id, title, stage, responsibility_label, is_space_improvement, updated_at, completed_at
         FROM ideas WHERE centre_id = ? ORDER BY updated_at DESC`
      )
      .all(centre.id);

    const recentActions = db
      .prepare(
        'SELECT action_text, owner_team, status FROM meeting_actions WHERE centre_id = ? AND is_published = 1 ORDER BY created_at DESC LIMIT 6'
      )
      .all(centre.id);

    res.json({
      impact: {
        total_approved_ideas: summary.total_tracked_ideas,
        total_ideas_received: summary.total_ideas_received,
        completed_ideas: summary.completed_ideas,
        completion_rate_percent: summary.completion_rate_percent,
        total_votes: summary.total_votes,
        stage_counts: summary.stage_counts,
        participation_by_age_group: summary.participation_by_age_group,
      },
      monthly_report: {
        category_totals: summary.category_totals,
        participation_by_age_group: summary.participation_by_age_group,
        recent_meeting_actions: recentActions,
      },
      achievement_board: teamAchievements,
      roadmap,
    });
  });

  // ---------------- WORKSPACE (YOUTH LEADER + STAFF) ----------------
  app.get('/api/workspace/overview', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const centreId = req.user!.centreId;
    const meetings = db
      .prepare(
        `SELECT id, title, meeting_date, meeting_type, agenda, discussion_summary, decisions, comments, is_published, created_at, updated_at
                ${req.user!.role === 'staff' ? ', confidential_notes' : ''}
         FROM meetings WHERE centre_id = ? ORDER BY meeting_date DESC`
      )
      .all(centreId);

    const actions = db
      .prepare('SELECT id, meeting_id, action_text, owner_team, due_date, status, is_published FROM meeting_actions WHERE centre_id = ? ORDER BY created_at DESC')
      .all(centreId);

    const activities = db
      .prepare('SELECT * FROM activities WHERE centre_id = ? ORDER BY is_completed ASC, created_at DESC')
      .all(centreId);

    const rota = db
      .prepare('SELECT * FROM rota_items WHERE centre_id = ? ORDER BY updated_at DESC')
      .all(centreId);

    const rawSpaceProposals = db
      .prepare(
        `SELECT id, title, summary, contributor_category, source_role, stage, responsibility_label,
                space_category, reason, expected_benefit, before_description, after_description,
                before_visual, after_visual, decision_note, completion_update, created_at, updated_at, completed_at
         FROM ideas WHERE centre_id = ? AND is_space_improvement = 1 ORDER BY updated_at DESC`
      )
      .all(centreId) as Array<Record<string, unknown>>;

    const commentStmt = db.prepare(
      'SELECT id, author_label, body, created_at FROM idea_progress_comments WHERE idea_id = ? AND is_internal = 0 ORDER BY created_at ASC'
    );
    const spaceProposals = rawSpaceProposals.map((sp) => ({
      ...sp,
      comments: commentStmt.all(String(sp.id)),
    }));

    const charterVersions = db
      .prepare(
        'SELECT id, version_number, title, values_json, body, updated_by_label, is_current, created_at FROM charter_versions WHERE centre_id = ? ORDER BY version_number DESC'
      )
      .all(centreId) as Array<{
      id: string;
      version_number: number;
      title: string;
      values_json: string;
      body: string;
      updated_by_label: string;
      is_current: number;
      created_at: string;
    }>;

    const charterHistory = charterVersions.map((c) => ({
      id: c.id,
      version_number: c.version_number,
      title: c.title,
      values: JSON.parse(c.values_json) as string[],
      body: c.body,
      updated_by_label: c.updated_by_label,
      is_current: Boolean(c.is_current),
      created_at: c.created_at,
    }));

    const charter = charterHistory.find((c) => c.is_current) ?? charterHistory[0] ?? null;

    res.json({ meetings, actions, activities, rota, spaceProposals, charter, charterHistory });
  });

  app.post('/api/workspace/meetings', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(160),
        meeting_date: z.string().trim().min(4).max(30),
        meeting_type: z.enum(MEETING_TYPES).default('Monthly Youth Leadership'),
        agenda: z.string().trim().min(3).max(2000),
        discussion_summary: z.string().trim().max(2000).default(''),
        decisions: z.string().trim().max(2000).default(''),
        comments: z.string().trim().max(1000).default(''),
        confidential_notes: z.string().trim().max(1000).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid meeting data.' });
      return;
    }

    if (parsed.data.confidential_notes && req.user!.role !== 'staff') {
      res.status(403).json({ error: 'Only staff can record confidential staff notes.' });
      return;
    }

    const id = `meet-${randomUUID()}`;
    const now = new Date().toISOString();
    // Only staff can publish directly; youth-leader created meetings start unpublished until staff publishes
    const isPublished = req.user!.role === 'staff' ? 1 : 0;

    db.prepare(`
      INSERT INTO meetings (id, centre_id, title, meeting_date, meeting_type, agenda, discussion_summary, decisions, comments, is_published, confidential_notes, created_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      req.user!.centreId,
      parsed.data.title,
      parsed.data.meeting_date,
      parsed.data.meeting_type,
      parsed.data.agenda,
      parsed.data.discussion_summary,
      parsed.data.decisions,
      parsed.data.comments,
      isPublished,
      req.user!.role === 'staff' ? (parsed.data.confidential_notes ?? null) : null,
      req.user!.userId,
      now,
      now
    );

    if (isPublished === 1) {
      broadcastNoticeboardUpdate(req.user!.centreId, 'meeting_published');
    }

    res.status(201).json({ id, is_published: Boolean(isPublished) });
  });

  app.patch('/api/workspace/meetings/:meetingId', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(160).optional(),
        meeting_date: z.string().trim().min(4).max(30).optional(),
        meeting_type: z.enum(MEETING_TYPES).optional(),
        agenda: z.string().trim().min(3).max(2000).optional(),
        discussion_summary: z.string().trim().max(2000).optional(),
        decisions: z.string().trim().max(2000).optional(),
        comments: z.string().trim().max(1000).optional(),
        confidential_notes: z.string().trim().max(1000).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid meeting update.' });
      return;
    }

    if (parsed.data.confidential_notes !== undefined && req.user!.role !== 'staff') {
      res.status(403).json({ error: 'Only staff can update confidential meeting notes.' });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(`
        UPDATE meetings
        SET title = COALESCE(?, title),
            meeting_date = COALESCE(?, meeting_date),
            meeting_type = COALESCE(?, meeting_type),
            agenda = COALESCE(?, agenda),
            discussion_summary = COALESCE(?, discussion_summary),
            decisions = COALESCE(?, decisions),
            comments = COALESCE(?, comments),
            confidential_notes = COALESCE(?, confidential_notes),
            updated_at = ?
        WHERE id = ? AND centre_id = ?
      `)
      .run(
        parsed.data.title ?? null,
        parsed.data.meeting_date ?? null,
        parsed.data.meeting_type ?? null,
        parsed.data.agenda ?? null,
        parsed.data.discussion_summary ?? null,
        parsed.data.decisions ?? null,
        parsed.data.comments ?? null,
        req.user!.role === 'staff' ? (parsed.data.confidential_notes ?? null) : null,
        now,
        String(req.params.meetingId),
        req.user!.centreId
      );

    if (result.changes === 0) {
      res.status(404).json({ error: 'Meeting not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/workspace/meetings/:meetingId/actions', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const meeting = db
      .prepare('SELECT id FROM meetings WHERE id = ? AND centre_id = ?')
      .get(String(req.params.meetingId), req.user!.centreId);
    if (!meeting) {
      res.status(404).json({ error: 'Meeting not found.' });
      return;
    }

    const parsed = z
      .object({
        action_text: z.string().trim().min(3).max(400),
        owner_team: z.string().trim().min(2).max(100),
        due_date: z.string().trim().max(30).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid action.' });
      return;
    }

    const id = `mact-${randomUUID()}`;
    db.prepare(`
      INSERT INTO meeting_actions (id, meeting_id, centre_id, action_text, owner_team, due_date, status, is_published, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'open', 1, ?)
    `).run(
      id,
      String(req.params.meetingId),
      req.user!.centreId,
      parsed.data.action_text,
      parsed.data.owner_team,
      parsed.data.due_date || null,
      new Date().toISOString()
    );

    res.status(201).json({ id });
  });

  app.patch('/api/workspace/actions/:actionId', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({ status: z.enum(['open', 'in_progress', 'done']) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const result = db
      .prepare('UPDATE meeting_actions SET status = ? WHERE id = ? AND centre_id = ?')
      .run(parsed.data.status, String(req.params.actionId), req.user!.centreId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Action not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/workspace/activities', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(140),
        kind: z.enum(['activity', 'event', 'club', 'peer_learning']),
        description: z.string().trim().min(5).max(1000),
        schedule_text: z.string().trim().min(3).max(200),
        event_date: z.string().trim().max(30).optional(),
        location: z.string().trim().min(2).max(120),
        facilitator_team: z.string().trim().min(2).max(120),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid activity data.' });
      return;
    }

    const id = `act-${randomUUID()}`;
    // Only staff-created activities publish immediately; youth-leader drafts await staff publish
    const isPublished = req.user!.role === 'staff' ? 1 : 0;

    db.prepare(`
      INSERT INTO activities (id, centre_id, title, kind, description, schedule_text, event_date, location, facilitator_team, is_published, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      req.user!.centreId,
      parsed.data.title,
      parsed.data.kind,
      parsed.data.description,
      parsed.data.schedule_text,
      parsed.data.event_date || null,
      parsed.data.location,
      parsed.data.facilitator_team,
      isPublished,
      req.user!.userId,
      new Date().toISOString()
    );

    res.status(201).json({ id, is_published: Boolean(isPublished) });
  });

  app.patch('/api/workspace/rota/:rotaId', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({ status: z.enum(['open', 'completed']) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const result = db
      .prepare('UPDATE rota_items SET status = ?, updated_at = ? WHERE id = ? AND centre_id = ?')
      .run(parsed.data.status, new Date().toISOString(), String(req.params.rotaId), req.user!.centreId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Rota item not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/workspace/ideas/:ideaId/comments', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const idea = db
      .prepare('SELECT id FROM ideas WHERE id = ? AND centre_id = ?')
      .get(String(req.params.ideaId), req.user!.centreId);
    if (!idea) {
      res.status(404).json({ error: 'Idea not found.' });
      return;
    }

    const parsed = z
      .object({
        body: z.string().trim().min(2).max(1000),
        is_internal: z.boolean().default(false),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid comment.' });
      return;
    }

    if (parsed.data.is_internal && req.user!.role !== 'staff') {
      res.status(403).json({ error: 'Only staff can post internal moderation notes.' });
      return;
    }

    const id = `comm-${randomUUID()}`;
    db.prepare(`
      INSERT INTO idea_progress_comments (id, idea_id, author_user_id, author_label, body, is_internal, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      String(req.params.ideaId),
      req.user!.userId,
      req.user!.teamLabel,
      parsed.data.body,
      parsed.data.is_internal ? 1 : 0,
      new Date().toISOString()
    );

    res.status(201).json({ id });
  });

  // Permitted charter updates for both staff and authorised youth leaders
  app.post('/api/workspace/charter', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(160),
        values: z.array(z.string().trim().min(2).max(80)).min(1).max(12),
        body: z.string().trim().min(10).max(2000),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid charter update.' });
      return;
    }

    const maxVer = db
      .prepare('SELECT COALESCE(MAX(version_number), 0) AS v FROM charter_versions WHERE centre_id = ?')
      .get(req.user!.centreId) as { v: number };

    const id = `charter-${randomUUID()}`;
    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE;');
    try {
      db.prepare('UPDATE charter_versions SET is_current = 0 WHERE centre_id = ?').run(req.user!.centreId);
      db.prepare(`
        INSERT INTO charter_versions (id, centre_id, version_number, title, values_json, body, published_by, updated_by_label, is_current, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `).run(
        id,
        req.user!.centreId,
        maxVer.v + 1,
        parsed.data.title,
        JSON.stringify(parsed.data.values),
        parsed.data.body,
        req.user!.userId,
        req.user!.teamLabel,
        now
      );
      db.exec('COMMIT;');
      res.status(201).json({
        id,
        version_number: maxVer.v + 1,
        updated_by_label: req.user!.teamLabel,
        created_at: now,
      });
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  });

  // Permitted activity/club coordination edits for youth leaders & staff
  app.patch('/api/workspace/activities/:activityId', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(140).optional(),
        description: z.string().trim().min(5).max(1000).optional(),
        schedule_text: z.string().trim().min(3).max(200).optional(),
        event_date: z.string().trim().max(30).nullable().optional(),
        location: z.string().trim().min(2).max(120).optional(),
        facilitator_team: z.string().trim().min(2).max(120).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid activity update.' });
      return;
    }

    const result = db
      .prepare(`
        UPDATE activities
        SET title = COALESCE(?, title),
            description = COALESCE(?, description),
            schedule_text = COALESCE(?, schedule_text),
            event_date = CASE WHEN ? = 1 THEN ? ELSE event_date END,
            location = COALESCE(?, location),
            facilitator_team = COALESCE(?, facilitator_team)
        WHERE id = ? AND centre_id = ?
      `)
      .run(
        parsed.data.title ?? null,
        parsed.data.description ?? null,
        parsed.data.schedule_text ?? null,
        parsed.data.event_date !== undefined ? 1 : 0,
        parsed.data.event_date ?? null,
        parsed.data.location ?? null,
        parsed.data.facilitator_team ?? null,
        String(req.params.activityId),
        req.user!.centreId
      );

    if (result.changes === 0) {
      res.status(404).json({ error: 'Activity not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Space-change proposals (Youth Leaders can propose in 'Suggested' and edit permitted fields; only Staff can Approve/Done)
  app.post('/api/workspace/space-proposals', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(140),
        summary: z.string().trim().min(10).max(2000),
        space_category: z.enum(SPACE_CATEGORIES),
        reason: z.string().trim().min(5).max(600),
        expected_benefit: z.string().trim().min(5).max(600),
        before_description: z.string().trim().min(5).max(600),
        after_description: z.string().trim().min(5).max(600),
        before_visual: z.string().trim().max(60).default('empty_corner'),
        after_visual: z.string().trim().max(60).default('reading_nook'),
        responsibility_label: z.string().trim().min(2).max(100).default('Space & Environment Team'),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid space proposal.' });
      return;
    }

    const d = parsed.data;
    const id = `idea-${randomUUID()}`;
    const now = new Date().toISOString();
    const initialStage: IdeaStage = 'Suggested';

    db.exec('BEGIN IMMEDIATE;');
    try {
      db.prepare(`
        INSERT INTO ideas (
          id, centre_id, submission_id, title, summary, submission_type, contributor_category,
          source_role, stage, responsibility_label, is_space_improvement,
          space_category, reason, expected_benefit, before_description, after_description,
          before_visual, after_visual, created_at, updated_at
        ) VALUES (?, ?, NULL, ?, ?, 'space_proposal', 'Student', ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        req.user!.centreId,
        d.title,
        d.summary,
        req.user!.role === 'staff' ? 'staff' : 'public',
        initialStage,
        d.responsibility_label,
        d.space_category,
        d.reason,
        d.expected_benefit,
        d.before_description,
        d.after_description,
        d.before_visual,
        d.after_visual,
        now,
        now
      );

      db.prepare(`
        INSERT INTO idea_status_history (id, idea_id, from_stage, to_stage, actor_user_id, actor_label, note, created_at)
        VALUES (?, ?, NULL, ?, ?, ?, ?, ?)
      `).run(
        `hist-${randomUUID()}`,
        id,
        initialStage,
        req.user!.userId,
        req.user!.teamLabel,
        'Space-change proposal submitted for review.',
        now
      );
      db.exec('COMMIT;');
      res.status(201).json({ id, stage: initialStage });
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  });

  app.patch('/api/workspace/space-proposals/:ideaId', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        stage: z.enum(IDEA_STAGES).optional(),
        space_category: z.enum(SPACE_CATEGORIES).optional(),
        reason: z.string().trim().max(600).optional(),
        expected_benefit: z.string().trim().max(600).optional(),
        before_description: z.string().trim().max(600).optional(),
        after_description: z.string().trim().max(600).optional(),
        before_visual: z.string().trim().max(60).optional(),
        after_visual: z.string().trim().max(60).optional(),
        responsibility_label: z.string().trim().min(2).max(100).optional(),
        decision_note: z.string().trim().max(600).optional(),
        completion_update: z.string().trim().max(1000).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid proposal update.' });
      return;
    }

    const d = parsed.data;
    if (
      req.user!.role !== 'staff' &&
      d.stage &&
      d.stage !== 'Suggested' &&
      d.stage !== 'Under Discussion'
    ) {
      res.status(403).json({ error: 'Only staff can approve or mark space proposals In Progress or Done.' });
      return;
    }

    const existing = db
      .prepare('SELECT id, stage, completion_update FROM ideas WHERE id = ? AND centre_id = ?')
      .get(String(req.params.ideaId), req.user!.centreId) as
      | { id: string; stage: IdeaStage; completion_update: string | null }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Space proposal not found.' });
      return;
    }

    const nextCompletion = d.completion_update ?? existing.completion_update;
    if (d.stage === 'Done' && (!nextCompletion || nextCompletion.trim().length < 5)) {
      res.status(400).json({ error: 'A completion update is required before marking Done.' });
      return;
    }

    const now = new Date().toISOString();
    const completedAt = d.stage === 'Done' ? now : null;

    db.exec('BEGIN IMMEDIATE;');
    try {
      db.prepare(`
        UPDATE ideas
        SET stage = COALESCE(?, stage),
            space_category = COALESCE(?, space_category),
            reason = COALESCE(?, reason),
            expected_benefit = COALESCE(?, expected_benefit),
            before_description = COALESCE(?, before_description),
            after_description = COALESCE(?, after_description),
            before_visual = COALESCE(?, before_visual),
            after_visual = COALESCE(?, after_visual),
            responsibility_label = COALESCE(?, responsibility_label),
            decision_note = COALESCE(?, decision_note),
            completion_update = COALESCE(?, completion_update),
            updated_at = ?,
            completed_at = COALESCE(?, completed_at)
        WHERE id = ? AND centre_id = ?
      `).run(
        d.stage ?? null,
        d.space_category ?? null,
        d.reason ?? null,
        d.expected_benefit ?? null,
        d.before_description ?? null,
        d.after_description ?? null,
        d.before_visual ?? null,
        d.after_visual ?? null,
        d.responsibility_label ?? null,
        d.decision_note ?? null,
        d.completion_update ?? null,
        now,
        completedAt,
        existing.id,
        req.user!.centreId
      );

      if (d.stage && d.stage !== existing.stage) {
        db.prepare(`
          INSERT INTO idea_status_history (id, idea_id, from_stage, to_stage, actor_user_id, actor_label, note, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          `hist-${randomUUID()}`,
          existing.id,
          existing.stage,
          d.stage,
          req.user!.userId,
          req.user!.teamLabel,
          d.decision_note || `Updated stage to ${d.stage}.`,
          now
        );
        broadcastNoticeboardUpdate(req.user!.centreId, 'space_proposal_updated');
      }

      db.exec('COMMIT;');
      res.json({ ok: true });
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  });
  // ---------------- STAFF-ONLY ADMIN & MODERATION ----------------
  app.get('/api/admin/submissions', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT id, contributor_category, submission_type, title, body, is_anonymous,
                optional_contact_note, age_group, space_category, reason, expected_benefit,
                before_description, after_description, moderation_status, internal_moderation_note,
                moderated_at, created_at
         FROM submissions WHERE centre_id = ?
         ORDER BY CASE WHEN moderation_status = 'pending' THEN 0 ELSE 1 END, created_at DESC`
      )
      .all(req.user!.centreId);
    res.json({ submissions: rows });
  });

  app.post('/api/admin/submissions/:submissionId/moderate', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = moderationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid moderation payload.' });
      return;
    }

    const sub = db
      .prepare('SELECT * FROM submissions WHERE id = ? AND centre_id = ?')
      .get(String(req.params.submissionId), req.user!.centreId) as
      | {
          id: string;
          centre_id: string;
          contributor_category: 'Student' | 'Local Community Member';
          submission_type: 'idea' | 'activity' | 'feedback' | 'space_proposal';
          title: string;
          body: string;
          space_category: string | null;
          reason: string | null;
          expected_benefit: string | null;
          before_description: string | null;
          after_description: string | null;
          moderation_status: string;
        }
      | undefined;

    if (!sub) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }

    const now = new Date().toISOString();
    const statusMap = {
      approve: 'approved',
      reject: 'rejected',
      request_changes: 'changes_requested',
    } as const;
    const nextStatus = statusMap[parsed.data.action];

    db.exec('BEGIN IMMEDIATE;');
    try {
      db.prepare(
        `UPDATE submissions
         SET moderation_status = ?, internal_moderation_note = ?, moderated_by = ?, moderated_at = ?
         WHERE id = ? AND centre_id = ?`
      ).run(
        nextStatus,
        parsed.data.internal_moderation_note ?? null,
        req.user!.userId,
        now,
        sub.id,
        req.user!.centreId
      );

      let createdIdeaId: string | null = null;
      if (parsed.data.action === 'approve') {
        const existingIdea = db
          .prepare('SELECT id FROM ideas WHERE submission_id = ?')
          .get(sub.id) as { id: string } | undefined;

        if (!existingIdea) {
          createdIdeaId = `idea-${randomUUID()}`;
          const isSpace =
            parsed.data.is_space_improvement ?? sub.submission_type === 'space_proposal';
          const respLabel = parsed.data.responsibility_label || 'Centre Youth & Staff Team';
          const initialStage = parsed.data.initial_stage ?? 'Suggested';

          db.prepare(`
            INSERT INTO ideas (
              id, centre_id, submission_id, title, summary, submission_type, contributor_category,
              stage, responsibility_label, is_space_improvement, space_category, reason, expected_benefit,
              before_description, after_description, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            createdIdeaId,
            req.user!.centreId,
            sub.id,
            sub.title,
            sub.body,
            sub.submission_type,
            sub.contributor_category,
            initialStage,
            respLabel,
            isSpace ? 1 : 0,
            sub.space_category ?? (isSpace ? 'General centre improvements' : null),
            sub.reason ?? null,
            sub.expected_benefit ?? null,
            sub.before_description ?? null,
            sub.after_description ?? null,
            now,
            now
          );

          db.prepare(`
            INSERT INTO idea_status_history (id, idea_id, from_stage, to_stage, actor_user_id, actor_label, note, created_at)
            VALUES (?, ?, NULL, ?, ?, ?, ?, ?)
          `).run(
            `hist-${randomUUID()}`,
            createdIdeaId,
            initialStage,
            req.user!.userId,
            req.user!.teamLabel,
            'Approved from moderation queue.',
            now
          );

          if (sub.submission_type === 'activity') {
            db.prepare(`
              INSERT INTO activities (
                id, centre_id, title, kind, description, schedule_text, event_date, location,
                facilitator_team, is_published, created_by, created_at
              ) VALUES (?, ?, ?, 'activity', ?, 'To be scheduled with centre team', NULL, 'Main Centre Space', ?, 1, ?, ?)
            `).run(
              `act-${randomUUID()}`,
              req.user!.centreId,
              sub.title,
              sub.body,
              respLabel,
              req.user!.userId,
              now
            );
          }
        }
        broadcastNoticeboardUpdate(req.user!.centreId, 'submission_approved');
      }
      db.exec('COMMIT;');
      res.json({ ok: true, moderation_status: nextStatus, idea_id: createdIdeaId });
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  });

  app.post('/api/admin/ideas', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(140),
        summary: z.string().trim().min(10, 'Summary must be at least 10 characters.').max(2000),
        submission_type: z.enum(SUBMISSION_TYPES).default('idea'),
        stage: z.enum(IDEA_STAGES).default('Suggested'),
        responsibility_label: z.string().trim().min(2).max(100).default('Centre Facilitation Team'),
        completion_update: z.string().trim().max(1000).optional(),
        is_space_improvement: z.boolean().optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid idea payload.' });
      return;
    }

    const d = parsed.data;
    if (d.stage === 'Done' && (!d.completion_update || d.completion_update.trim().length < 5)) {
      res.status(400).json({ error: 'A completion update is required when creating an idea in Done stage.' });
      return;
    }

    const id = `idea-${randomUUID()}`;
    const now = new Date().toISOString();
    const isSpace = d.is_space_improvement ?? d.submission_type === 'space_proposal';

    db.exec('BEGIN IMMEDIATE;');
    try {
      db.prepare(`
        INSERT INTO ideas (
          id, centre_id, submission_id, title, summary, submission_type, contributor_category,
          source_role, stage, responsibility_label, completion_update, is_space_improvement,
          created_at, updated_at, completed_at
        ) VALUES (?, ?, NULL, ?, ?, ?, 'Local Community Member', 'staff', ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        req.user!.centreId,
        d.title,
        d.summary,
        d.submission_type,
        d.stage,
        d.responsibility_label,
        d.completion_update ?? null,
        isSpace ? 1 : 0,
        now,
        now,
        d.stage === 'Done' ? now : null
      );

      db.prepare(`
        INSERT INTO idea_status_history (id, idea_id, from_stage, to_stage, actor_user_id, actor_label, note, created_at)
        VALUES (?, ?, NULL, ?, ?, ?, ?, ?)
      `).run(
        `hist-${randomUUID()}`,
        id,
        d.stage,
        req.user!.userId,
        req.user!.teamLabel,
        'Added directly to tracker board by staff.',
        now
      );

      db.exec('COMMIT;');
      res.status(201).json({ id, stage: d.stage, source_role: 'staff' });
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  });

  app.patch('/api/admin/ideas/:ideaId/stage', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = stageUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid stage update.' });
      return;
    }

    const idea = db
      .prepare('SELECT id, stage, responsibility_label, completion_update FROM ideas WHERE id = ? AND centre_id = ?')
      .get(String(req.params.ideaId), req.user!.centreId) as
      | { id: string; stage: IdeaStage; responsibility_label: string; completion_update: string | null }
      | undefined;

    if (!idea) {
      res.status(404).json({ error: 'Idea not found.' });
      return;
    }

    const nextCompletion = parsed.data.completion_update ?? idea.completion_update;
    if (parsed.data.to_stage === 'Done' && (!nextCompletion || nextCompletion.trim().length < 5)) {
      res.status(400).json({
        error: 'A completion update is required before an idea can be marked Done.',
      });
      return;
    }

    const now = new Date().toISOString();
    const completedAt = parsed.data.to_stage === 'Done' ? now : null;

    db.exec('BEGIN IMMEDIATE;');
    try {
      db.prepare(`
        UPDATE ideas
        SET stage = ?,
            responsibility_label = COALESCE(?, responsibility_label),
            completion_update = COALESCE(?, completion_update),
            before_description = COALESCE(?, before_description),
            after_description = COALESCE(?, after_description),
            before_visual = COALESCE(?, before_visual),
            after_visual = COALESCE(?, after_visual),
            decision_note = COALESCE(?, decision_note),
            space_category = COALESCE(?, space_category),
            reason = COALESCE(?, reason),
            expected_benefit = COALESCE(?, expected_benefit),
            updated_at = ?,
            completed_at = COALESCE(?, completed_at)
        WHERE id = ? AND centre_id = ?
      `).run(
        parsed.data.to_stage,
        parsed.data.responsibility_label ?? null,
        parsed.data.completion_update ?? null,
        parsed.data.before_description ?? null,
        parsed.data.after_description ?? null,
        parsed.data.before_visual ?? null,
        parsed.data.after_visual ?? null,
        parsed.data.decision_note ?? null,
        parsed.data.space_category ?? null,
        parsed.data.reason ?? null,
        parsed.data.expected_benefit ?? null,
        now,
        completedAt,
        idea.id,
        req.user!.centreId
      );

      db.prepare(`
        INSERT INTO idea_status_history (id, idea_id, from_stage, to_stage, actor_user_id, actor_label, note, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `hist-${randomUUID()}`,
        idea.id,
        idea.stage,
        parsed.data.to_stage,
        req.user!.userId,
        req.user!.teamLabel,
        parsed.data.note,
        now
      );

      db.exec('COMMIT;');
      broadcastNoticeboardUpdate(req.user!.centreId, 'idea_stage_updated');
      res.json({ ok: true, stage: parsed.data.to_stage });
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  });

  app.post('/api/admin/polls', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(160),
        description: z.string().trim().min(5).max(800),
        options: z.array(z.string().trim().min(1).max(120)).min(2).max(6),
        show_results_before_close: z.boolean().default(true),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid poll.' });
      return;
    }

    const pollId = `poll-${randomUUID()}`;
    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE;');
    try {
      db.prepare(`
        INSERT INTO polls (id, centre_id, title, description, status, show_results_before_close, created_by, created_at)
        VALUES (?, ?, ?, ?, 'open', ?, ?, ?)
      `).run(
        pollId,
        req.user!.centreId,
        parsed.data.title,
        parsed.data.description,
        parsed.data.show_results_before_close ? 1 : 0,
        req.user!.userId,
        now
      );

      const optStmt = db.prepare('INSERT INTO poll_options (id, poll_id, label, sort_order) VALUES (?, ?, ?, ?)');
      parsed.data.options.forEach((label, idx) => {
        optStmt.run(`opt-${randomUUID()}`, pollId, label, idx + 1);
      });
      db.exec('COMMIT;');
      res.status(201).json({ id: pollId });
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  });

  app.patch('/api/admin/polls/:pollId', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({ status: z.enum(['open', 'closed']) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid poll status.' });
      return;
    }
    const result = db
      .prepare('UPDATE polls SET status = ? WHERE id = ? AND centre_id = ?')
      .run(parsed.data.status, String(req.params.pollId), req.user!.centreId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Poll not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/announcements', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare('SELECT id, title, body, category, is_published, published_at, created_at FROM announcements WHERE centre_id = ? ORDER BY published_at DESC')
      .all(req.user!.centreId);
    res.json({ announcements: rows });
  });

  app.post('/api/admin/announcements', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(160),
        body: z.string().trim().min(5).max(1500),
        category: z.enum(['announcement', 'meeting', 'improvement', 'event']).default('announcement'),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid announcement.' });
      return;
    }

    const id = `ann-${randomUUID()}`;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO announcements (id, centre_id, title, body, category, is_published, published_by, published_at, created_at)
      VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
    `).run(id, req.user!.centreId, parsed.data.title, parsed.data.body, parsed.data.category, req.user!.userId, now, now);

    broadcastNoticeboardUpdate(req.user!.centreId, 'new_announcement');
    res.status(201).json({ id });
  });

  app.patch('/api/admin/announcements/:id', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(160).optional(),
        body: z.string().trim().min(5).max(1500).optional(),
        category: z.enum(['announcement', 'meeting', 'improvement', 'event']).optional(),
        is_published: z.boolean().optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid announcement update.' });
      return;
    }

    const result = db
      .prepare(`
        UPDATE announcements
        SET title = COALESCE(?, title),
            body = COALESCE(?, body),
            category = COALESCE(?, category),
            is_published = COALESCE(?, is_published)
        WHERE id = ? AND centre_id = ?
      `)
      .run(
        parsed.data.title ?? null,
        parsed.data.body ?? null,
        parsed.data.category ?? null,
        parsed.data.is_published === undefined ? null : parsed.data.is_published ? 1 : 0,
        String(req.params.id),
        req.user!.centreId
      );
    if (result.changes === 0) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    broadcastNoticeboardUpdate(req.user!.centreId, 'updated_announcement');
    res.json({ ok: true });
  });

  app.delete('/api/admin/announcements/:id', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const result = db
      .prepare('DELETE FROM announcements WHERE id = ? AND centre_id = ?')
      .run(String(req.params.id), req.user!.centreId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    broadcastNoticeboardUpdate(req.user!.centreId, 'removed_announcement');
    res.json({ ok: true });
  });

  app.post('/api/admin/charter', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(160),
        values: z.array(z.string().trim().min(2).max(80)).min(1).max(12),
        body: z.string().trim().min(10).max(2000),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid charter.' });
      return;
    }

    const maxVer = db
      .prepare('SELECT COALESCE(MAX(version_number), 0) AS v FROM charter_versions WHERE centre_id = ?')
      .get(req.user!.centreId) as { v: number };

    const id = `charter-${randomUUID()}`;
    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE;');
    try {
      db.prepare('UPDATE charter_versions SET is_current = 0 WHERE centre_id = ?').run(req.user!.centreId);
      db.prepare(`
        INSERT INTO charter_versions (id, centre_id, version_number, title, values_json, body, published_by, updated_by_label, is_current, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `).run(
        id,
        req.user!.centreId,
        maxVer.v + 1,
        parsed.data.title,
        JSON.stringify(parsed.data.values),
        parsed.data.body,
        req.user!.userId,
        req.user!.teamLabel,
        now
      );
      db.exec('COMMIT;');
      res.status(201).json({ id, version_number: maxVer.v + 1 });
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  });

  app.patch('/api/admin/meetings/:meetingId/publish', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({ is_published: z.boolean() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid flag.' });
      return;
    }
    const result = db
      .prepare('UPDATE meetings SET is_published = ? WHERE id = ? AND centre_id = ?')
      .run(parsed.data.is_published ? 1 : 0, String(req.params.meetingId), req.user!.centreId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Meeting not found.' });
      return;
    }
    broadcastNoticeboardUpdate(req.user!.centreId, 'meeting_published');
    res.json({ ok: true });
  });

  app.patch('/api/admin/activities/:activityId', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(140).optional(),
        kind: z.enum(['activity', 'event', 'club', 'peer_learning']).optional(),
        description: z.string().trim().min(5).max(1000).optional(),
        schedule_text: z.string().trim().min(3).max(200).optional(),
        event_date: z.string().trim().max(30).nullable().optional(),
        location: z.string().trim().min(2).max(120).optional(),
        facilitator_team: z.string().trim().min(2).max(120).optional(),
        is_published: z.boolean().optional(),
        is_completed: z.boolean().optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid activity update.' });
      return;
    }

    const result = db
      .prepare(`
        UPDATE activities
        SET title = COALESCE(?, title),
            kind = COALESCE(?, kind),
            description = COALESCE(?, description),
            schedule_text = COALESCE(?, schedule_text),
            event_date = CASE WHEN ? = 1 THEN ? ELSE event_date END,
            location = COALESCE(?, location),
            facilitator_team = COALESCE(?, facilitator_team),
            is_published = COALESCE(?, is_published),
            is_completed = COALESCE(?, is_completed)
        WHERE id = ? AND centre_id = ?
      `)
      .run(
        parsed.data.title ?? null,
        parsed.data.kind ?? null,
        parsed.data.description ?? null,
        parsed.data.schedule_text ?? null,
        parsed.data.event_date !== undefined ? 1 : 0,
        parsed.data.event_date ?? null,
        parsed.data.location ?? null,
        parsed.data.facilitator_team ?? null,
        parsed.data.is_published === undefined ? null : parsed.data.is_published ? 1 : 0,
        parsed.data.is_completed === undefined ? null : parsed.data.is_completed ? 1 : 0,
        String(req.params.activityId),
        req.user!.centreId
      );

    if (result.changes === 0) {
      res.status(404).json({ error: 'Activity not found.' });
      return;
    }
    broadcastNoticeboardUpdate(req.user!.centreId, 'activity_updated');
    res.json({ ok: true });
  });

  app.delete('/api/admin/activities/:activityId', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const result = db
      .prepare('DELETE FROM activities WHERE id = ? AND centre_id = ?')
      .run(String(req.params.activityId), req.user!.centreId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Activity not found.' });
      return;
    }
    broadcastNoticeboardUpdate(req.user!.centreId, 'activity_removed');
    res.json({ ok: true });
  });

  app.patch('/api/admin/activities/:activityId/publish', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({ is_published: z.boolean() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid flag.' });
      return;
    }
    const result = db
      .prepare('UPDATE activities SET is_published = ? WHERE id = ? AND centre_id = ?')
      .run(parsed.data.is_published ? 1 : 0, String(req.params.activityId), req.user!.centreId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Activity not found.' });
      return;
    }
    broadcastNoticeboardUpdate(req.user!.centreId, 'activity_published');
    res.json({ ok: true });
  });

  app.post('/api/admin/rota', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        task_title: z.string().trim().min(3).max(160),
        area: z.string().trim().min(2).max(100),
        schedule_label: z.string().trim().min(2).max(120),
        assigned_team: z.string().trim().min(2).max(120),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid rota task.' });
      return;
    }

    const id = `rota-${randomUUID()}`;
    db.prepare(`
      INSERT INTO rota_items (id, centre_id, task_title, area, schedule_label, assigned_team, status, is_published, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'open', 1, ?)
    `).run(
      id,
      req.user!.centreId,
      parsed.data.task_title,
      parsed.data.area,
      parsed.data.schedule_label,
      parsed.data.assigned_team,
      new Date().toISOString()
    );
    res.status(201).json({ id });
  });

  app.patch('/api/admin/rota/:rotaId', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        task_title: z.string().trim().min(3).max(160).optional(),
        area: z.string().trim().min(2).max(100).optional(),
        schedule_label: z.string().trim().min(2).max(120).optional(),
        assigned_team: z.string().trim().min(2).max(120).optional(),
        status: z.enum(['open', 'completed']).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid rota update.' });
      return;
    }

    const result = db
      .prepare(`
        UPDATE rota_items
        SET task_title = COALESCE(?, task_title),
            area = COALESCE(?, area),
            schedule_label = COALESCE(?, schedule_label),
            assigned_team = COALESCE(?, assigned_team),
            status = COALESCE(?, status),
            updated_at = ?
        WHERE id = ? AND centre_id = ?
      `)
      .run(
        parsed.data.task_title ?? null,
        parsed.data.area ?? null,
        parsed.data.schedule_label ?? null,
        parsed.data.assigned_team ?? null,
        parsed.data.status ?? null,
        new Date().toISOString(),
        String(req.params.rotaId),
        req.user!.centreId
      );

    if (result.changes === 0) {
      res.status(404).json({ error: 'Rota item not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.delete('/api/admin/rota/:rotaId', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const result = db
      .prepare('DELETE FROM rota_items WHERE id = ? AND centre_id = ?')
      .run(String(req.params.rotaId), req.user!.centreId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Rota item not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.patch('/api/admin/centre', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(120).optional(),
        tagline: z.string().trim().min(2).max(180).optional(),
        support_contact_info: z.string().trim().min(5).max(500).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid centre settings.' });
      return;
    }

    db.prepare(`
      UPDATE centres
      SET name = COALESCE(?, name),
          tagline = COALESCE(?, tagline),
          support_contact_info = COALESCE(?, support_contact_info)
      WHERE id = ?
    `).run(
      parsed.data.name ?? null,
      parsed.data.tagline ?? null,
      parsed.data.support_contact_info ?? null,
      req.user!.centreId
    );
    res.json({ ok: true });
  });

  app.get('/api/admin/analytics', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const centreId = req.user!.centreId;
    const submissionStats = db
      .prepare(
        `SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN moderation_status = 'pending' THEN 1 ELSE 0 END) AS pending,
          SUM(CASE WHEN moderation_status = 'approved' THEN 1 ELSE 0 END) AS approved,
          SUM(CASE WHEN moderation_status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
          SUM(CASE WHEN contributor_category = 'Student' THEN 1 ELSE 0 END) AS student_total,
          SUM(CASE WHEN contributor_category = 'Local Community Member' THEN 1 ELSE 0 END) AS community_total,
          SUM(CASE WHEN is_anonymous = 1 THEN 1 ELSE 0 END) AS anonymous_total
         FROM submissions WHERE centre_id = ?`
      )
      .get(centreId);

    const summary = buildSummaryMetrics(centreId);

    res.json({ submissionStats, summary });
  });

  return app;
}
