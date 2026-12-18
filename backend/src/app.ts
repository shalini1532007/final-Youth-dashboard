import { randomUUID } from 'node:crypto';
import express, { type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import {
  CONTRIBUTOR_CATEGORIES,
  IDEA_STAGES,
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
  before_description: z.string().trim().max(500).optional(),
  after_description: z.string().trim().max(500).optional(),
});

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(express.json({ limit: '256kb' }));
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
        is_anonymous, optional_contact_note, moderation_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    `).run(
      id,
      centre.id,
      data.contributor_category,
      data.submission_type,
      data.title,
      data.body,
      data.is_anonymous ? 1 : 0,
      contactNote,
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
               i.is_space_improvement, i.before_description, i.after_description,
               i.created_at, i.updated_at, i.completed_at,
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
        'SELECT id, title, kind, description, schedule_text, event_date, location, facilitator_team FROM activities WHERE centre_id = ? AND is_published = 1 ORDER BY created_at DESC'
      )
      .all(centre.id);

    const rota = db
      .prepare(
        'SELECT id, task_title, area, schedule_label, assigned_team, status, updated_at FROM rota_items WHERE centre_id = ? AND is_published = 1 ORDER BY updated_at DESC'
      )
      .all(centre.id);

    const spaceImprovements = db
      .prepare(
        `SELECT id, title, summary, stage, responsibility_label, before_description, after_description, completion_update, completed_at
         FROM ideas WHERE centre_id = ? AND is_space_improvement = 1 ORDER BY updated_at DESC`
      )
      .all(centre.id);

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
        'SELECT id, title, meeting_date, agenda, discussion_summary, decisions, created_at FROM meetings WHERE centre_id = ? AND is_published = 1 ORDER BY meeting_date DESC'
      )
      .all(centre.id);

    const actions = db
      .prepare(
        'SELECT id, meeting_id, action_text, owner_team, due_date, status FROM meeting_actions WHERE centre_id = ? AND is_published = 1 ORDER BY created_at DESC'
      )
      .all(centre.id);

    const charter = db
      .prepare(
        'SELECT id, version_number, title, values_json, body, created_at FROM charter_versions WHERE centre_id = ? AND is_current = 1'
      )
      .get(centre.id) as
      | { id: string; version_number: number; title: string; values_json: string; body: string; created_at: string }
      | undefined;

    res.json({
      meetings,
      actions,
      charter: charter ? { ...charter, values: JSON.parse(charter.values_json) } : null,
    });
  });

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

    const upcomingActivities = db
      .prepare(
        'SELECT id, title, kind, schedule_text, event_date, location FROM activities WHERE centre_id = ? AND is_published = 1 ORDER BY event_date ASC, created_at DESC LIMIT 6'
      )
      .all(centre.id);

    const completedImprovements = db
      .prepare(
        "SELECT id, title, responsibility_label, completion_update, completed_at FROM ideas WHERE centre_id = ? AND stage = 'Done' ORDER BY completed_at DESC LIMIT 5"
      )
      .all(centre.id);

    const nextMeeting = db
      .prepare(
        'SELECT id, title, meeting_date, agenda FROM meetings WHERE centre_id = ? AND is_published = 1 ORDER BY meeting_date DESC LIMIT 1'
      )
      .get(centre.id);

    res.json({ announcements, upcomingActivities, completedImprovements, nextMeeting: nextMeeting ?? null });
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

    const ideaStats = db
      .prepare(
        `SELECT stage, COUNT(*) AS count FROM ideas WHERE centre_id = ? GROUP BY stage`
      )
      .all(centre.id) as Array<{ stage: IdeaStage; count: number }>;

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

    const totalIdeas = Object.values(stageCounts).reduce((a, b) => a + b, 0);
    const totalVotes = (
      db.prepare('SELECT COUNT(*) AS c FROM votes WHERE centre_id = ?').get(centre.id) as { c: number }
    ).c;

    // Self-selected category totals (aggregate only; suppress small counts < 3 to prevent disclosure)
    const catRows = db
      .prepare(
        'SELECT contributor_category, COUNT(*) AS count FROM submissions WHERE centre_id = ? GROUP BY contributor_category'
      )
      .all(centre.id) as Array<{ contributor_category: string; count: number }>;

    const categoryTotals = catRows.map((r) => ({
      category: r.contributor_category,
      count: r.count < 3 && r.count > 0 ? 'Suppressed (<3)' : r.count,
      note: 'Self-selected category for aggregate reporting; not verified identity.',
    }));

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
        total_approved_ideas: totalIdeas,
        completed_ideas: stageCounts.Done,
        completion_rate_percent: totalIdeas > 0 ? Math.round((stageCounts.Done / totalIdeas) * 100) : 0,
        total_votes: totalVotes,
        stage_counts: stageCounts,
      },
      monthly_report: {
        category_totals: categoryTotals,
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
        `SELECT id, title, meeting_date, agenda, discussion_summary, decisions, is_published, created_at
                ${req.user!.role === 'staff' ? ', confidential_notes' : ''}
         FROM meetings WHERE centre_id = ? ORDER BY meeting_date DESC`
      )
      .all(centreId);

    const actions = db
      .prepare('SELECT id, meeting_id, action_text, owner_team, due_date, status, is_published FROM meeting_actions WHERE centre_id = ? ORDER BY created_at DESC')
      .all(centreId);

    const activities = db
      .prepare('SELECT * FROM activities WHERE centre_id = ? ORDER BY created_at DESC')
      .all(centreId);

    const rota = db
      .prepare('SELECT * FROM rota_items WHERE centre_id = ? ORDER BY updated_at DESC')
      .all(centreId);

    res.json({ meetings, actions, activities, rota });
  });

  app.post('/api/workspace/meetings', requireRole('youth_leader', 'staff'), (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(3).max(160),
        meeting_date: z.string().trim().min(4).max(30),
        agenda: z.string().trim().min(3).max(2000),
        discussion_summary: z.string().trim().max(2000).default(''),
        decisions: z.string().trim().max(2000).default(''),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid meeting data.' });
      return;
    }

    const id = `meet-${randomUUID()}`;
    const now = new Date().toISOString();
    // Only staff can publish directly; youth-leader created meetings start unpublished until staff publishes
    const isPublished = req.user!.role === 'staff' ? 1 : 0;

    db.prepare(`
      INSERT INTO meetings (id, centre_id, title, meeting_date, agenda, discussion_summary, decisions, is_published, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      req.user!.centreId,
      parsed.data.title,
      parsed.data.meeting_date,
      parsed.data.agenda,
      parsed.data.discussion_summary,
      parsed.data.decisions,
      isPublished,
      req.user!.userId,
      now
    );

    res.status(201).json({ id, is_published: Boolean(isPublished) });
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

  // ---------------- STAFF-ONLY ADMIN & MODERATION ----------------
  app.get('/api/admin/submissions', requireRole('staff'), (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT id, contributor_category, submission_type, title, body, is_anonymous,
                optional_contact_note, moderation_status, internal_moderation_note,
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
              stage, responsibility_label, is_space_improvement, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
            updated_at = ?,
            completed_at = COALESCE(?, completed_at)
        WHERE id = ? AND centre_id = ?
      `).run(
        parsed.data.to_stage,
        parsed.data.responsibility_label ?? null,
        parsed.data.completion_update ?? null,
        parsed.data.before_description ?? null,
        parsed.data.after_description ?? null,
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
        values: z.array(z.string().trim().min(2).max(60)).min(1).max(10),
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
        INSERT INTO charter_versions (id, centre_id, version_number, title, values_json, body, published_by, is_current, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
      `).run(
        id,
        req.user!.centreId,
        maxVer.v + 1,
        parsed.data.title,
        JSON.stringify(parsed.data.values),
        parsed.data.body,
        req.user!.userId,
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

    res.json({ submissionStats });
  });

  return app;
}
