import { useEffect, useState, type FormEvent } from 'react';
import { apiFetch, type UserSession } from '../api';
import { useLanguage } from '../i18n';
import { LoginPage } from './LoginPage';

interface SubmissionRow {
  id: string;
  contributor_category: string;
  submission_type: string;
  title: string;
  body: string;
  is_anonymous: number;
  moderation_status: string;
  internal_moderation_note: string | null;
  created_at: string;
}

interface IdeaAdminRow {
  id: string;
  title: string;
  stage: string;
  responsibility_label: string;
  completion_update: string | null;
}

export function WorkspacesView({
  centreSlug,
  centreName,
  user,
  onAuthChange,
  onContinuePublic,
  mode,
}: {
  centreSlug: string;
  centreName: string;
  user: UserSession | null;
  onAuthChange: (u: UserSession | null) => void;
  onContinuePublic: () => void;
  mode: 'workspace' | 'admin';
}) {
  const { t } = useLanguage();
  // Staff Admin state
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [modFilter, setModFilter] = useState<'pending' | 'all'>('pending');
  const [ideas, setIdeas] = useState<IdeaAdminRow[]>([]);
  const [analytics, setAnalytics] = useState<Record<string, number> | null>(null);
  const [modNotes, setModNotes] = useState<Record<string, string>>({});
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [pollTitle, setPollTitle] = useState('');
  const [pollDesc, setPollDesc] = useState('');
  const [pollOpts, setPollOpts] = useState('Option A\nOption B');
  const [staffIdeaTitle, setStaffIdeaTitle] = useState('');
  const [staffIdeaSummary, setStaffIdeaSummary] = useState('');
  const [staffIdeaType, setStaffIdeaType] = useState<'idea' | 'activity' | 'feedback' | 'space_proposal'>('idea');
  const [staffIdeaTeam, setStaffIdeaTeam] = useState('Centre Facilitation Team');

  // Youth Leader / Workspace state
  const [wsData, setWsData] = useState<{
    meetings: Array<{ id: string; title: string; meeting_date: string; decisions: string; is_published: number }>;
    actions: Array<{ id: string; action_text: string; owner_team: string; status: string }>;
    rota: Array<{ id: string; task_title: string; area: string; assigned_team: string; status: string }>;
  } | null>(null);
  const [meetTitle, setMeetTitle] = useState('');
  const [meetDate, setMeetDate] = useState('2026-12-28');
  const [meetAgenda, setMeetAgenda] = useState('');
  const [feedback, setFeedback] = useState('');

  async function loadWorkspace() {
    if (!user) return;
    try {
      if (mode === 'admin' && user.role === 'staff') {
        const [subRes, ideaRes, anaRes] = await Promise.all([
          apiFetch<{ submissions: SubmissionRow[] }>('/api/admin/submissions'),
          apiFetch<{ ideas: IdeaAdminRow[] }>(`/api/public/${centreSlug}/ideas`),
          apiFetch<{ submissionStats: Record<string, number> }>('/api/admin/analytics'),
        ]);
        setSubmissions(subRes.submissions);
        setIdeas(ideaRes.ideas);
        setAnalytics(anaRes.submissionStats);
      } else {
        const res = await apiFetch<typeof wsData>('/api/workspace/overview');
        setWsData(res);
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to load workspace data.');
    }
  }

  useEffect(() => {
    void loadWorkspace();
  }, [user, mode]);

  async function moderate(id: string, action: 'approve' | 'reject' | 'request_changes') {
    setFeedback('');
    try {
      await apiFetch(`/api/admin/submissions/${id}/moderate`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          internal_moderation_note: modNotes[id] || undefined,
        }),
      });
      setFeedback(`Submission marked ${action}.`);
      await loadWorkspace();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Moderation failed.');
    }
  }

  async function advanceStage(ideaId: string, toStage: string) {
    setFeedback('');
    const completion =
      toStage === 'Done'
        ? (window.prompt('Enter required completion update before marking Done:') ?? '')
        : undefined;
    if (toStage === 'Done' && (!completion || completion.trim().length < 5)) {
      setFeedback('Completion update is required to mark an idea Done.');
      return;
    }
    try {
      await apiFetch(`/api/admin/ideas/${ideaId}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({
          to_stage: toStage,
          note: `Updated stage to ${toStage} via Staff Admin.`,
          completion_update: completion,
        }),
      });
      setFeedback(`Idea moved to ${toStage}.`);
      await loadWorkspace();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Stage update failed.');
    }
  }

  async function publishAnnouncement(e: FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/announcements', {
        method: 'POST',
        body: JSON.stringify({ title: annTitle, body: annBody, category: 'announcement' }),
      });
      setAnnTitle('');
      setAnnBody('');
      setFeedback('Announcement published to Digital Noticeboard!');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to publish announcement.');
    }
  }

  async function createPoll(e: FormEvent) {
    e.preventDefault();
    const options = pollOpts
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await apiFetch('/api/admin/polls', {
        method: 'POST',
        body: JSON.stringify({ title: pollTitle, description: pollDesc, options }),
      });
      setPollTitle('');
      setPollDesc('');
      setFeedback('Community poll created!');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to create poll.');
    }
  }

  async function createMeeting(e: FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/api/workspace/meetings', {
        method: 'POST',
        body: JSON.stringify({
          title: meetTitle,
          meeting_date: meetDate,
          agenda: meetAgenda,
        }),
      });
      setMeetTitle('');
      setMeetAgenda('');
      setFeedback('Meeting record saved.');
      await loadWorkspace();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save meeting.');
    }
  }

  async function addStaffIdea(e: FormEvent) {
    e.preventDefault();
    setFeedback('');
    try {
      await apiFetch('/api/admin/ideas', {
        method: 'POST',
        body: JSON.stringify({
          title: staffIdeaTitle,
          summary: staffIdeaSummary,
          submission_type: staffIdeaType,
          responsibility_label: staffIdeaTeam,
        }),
      });
      setStaffIdeaTitle('');
      setStaffIdeaSummary('');
      setFeedback('Added directly to the Ideas & Tracker board!');
      await loadWorkspace();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to add item to tracker.');
    }
  }

  async function toggleRota(id: string, current: string) {
    await apiFetch(`/api/workspace/rota/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: current === 'completed' ? 'open' : 'completed' }),
    });
    await loadWorkspace();
  }

  if (!user) {
    return (
      <LoginPage
        centreName={centreName}
        qrUrl={`${window.location.origin}/?centre=${encodeURIComponent(centreSlug)}&tab=share`}
        onLoginSuccess={(u) => onAuthChange(u)}
        onOpenPublicQr={onContinuePublic}
      />
    );
  }

  if (mode === 'admin' && user.role !== 'staff') {
    return (
      <div className="alert alert-error">
        Signed in as <strong>{user.displayName}</strong> ({user.role}). Staff Facilitator permissions are
        required for Moderation & Admin tools.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {feedback && (
        <div className="alert alert-success" role="status">
          {feedback}
        </div>
      )}

      {mode === 'admin' && user.role === 'staff' ? (
        <>
          {analytics && (
            <section className="card">
              <h2>{t.admin.overview}</h2>
              <div className="grid-3">
                <div className="card">
                  <div className="stat-value">{analytics.pending ?? 0}</div>
                  <div className="muted">{t.admin.pendingModeration}</div>
                </div>
                <div className="card">
                  <div className="stat-value">{analytics.student_total ?? 0}</div>
                  <div className="muted">Self-Selected: Student</div>
                </div>
                <div className="card">
                  <div className="stat-value">{analytics.community_total ?? 0}</div>
                  <div className="muted">Self-Selected: Community</div>
                </div>
              </div>
            </section>
          )}

          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
              <h3 style={{ margin: 0 }}>{t.admin.moderationQueue}</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className={`btn btn-sm ${modFilter === 'pending' ? 'btn-primary' : ''}`}
                  onClick={() => setModFilter('pending')}
                >
                  Pending ({submissions.filter((s) => s.moderation_status === 'pending').length})
                </button>
                <button
                  className={`btn btn-sm ${modFilter === 'all' ? 'btn-primary' : ''}`}
                  onClick={() => setModFilter('all')}
                >
                  All ({submissions.length})
                </button>
              </div>
            </div>
            {submissions
              .filter((s) => modFilter === 'all' || s.moderation_status === 'pending')
              .map((s) => (
              <div key={s.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <span className="badge badge-primary">{s.moderation_status}</span>
                  <span className="badge">{s.contributor_category}</span>
                  <span className="badge">{s.submission_type}</span>
                  <span className="badge">{s.is_anonymous ? 'Anonymous' : 'Named/Contactable'}</span>
                </div>
                <h4 style={{ margin: '8px 0 4px' }}>{s.title}</h4>
                <p style={{ margin: '0 0 8px' }}>{s.body}</p>
                <div className="field">
                  <input
                    className="input"
                    placeholder="Internal moderation note (never shown publicly)"
                    value={modNotes[s.id] ?? s.internal_moderation_note ?? ''}
                    onChange={(e) => setModNotes((prev) => ({ ...prev, [s.id]: e.target.value }))}
                  />
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button className="btn btn-sm btn-primary" onClick={() => void moderate(s.id, 'approve')}>
                    {t.admin.approveBtn}
                  </button>
                  <button className="btn btn-sm" onClick={() => void moderate(s.id, 'request_changes')}>
                    {t.admin.requestChangesBtn}
                  </button>
                  <button className="btn btn-sm" onClick={() => void moderate(s.id, 'reject')}>
                    {t.admin.rejectBtn}
                  </button>
                </div>
              </div>
            ))}
            {submissions.filter((s) => modFilter === 'all' || s.moderation_status === 'pending').length === 0 && (
              <p className="muted">No submissions in this view.</p>
            )}
          </section>

          <section className="card">
            <h3>{t.admin.addDirectHeading}</h3>
            <form onSubmit={addStaffIdea}>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="staff-idea-type">Type</label>
                  <select
                    id="staff-idea-type"
                    className="select"
                    value={staffIdeaType}
                    onChange={(e) =>
                      setStaffIdeaType(e.target.value as 'idea' | 'activity' | 'feedback' | 'space_proposal')
                    }
                  >
                    <option value="idea">Idea or suggestion</option>
                    <option value="activity">Activity or event suggestion</option>
                    <option value="feedback">Feedback</option>
                    <option value="space_proposal">Space improvement proposal</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="staff-idea-team">Responsible Team</label>
                  <input
                    id="staff-idea-team"
                    className="input"
                    value={staffIdeaTeam}
                    onChange={(e) => setStaffIdeaTeam(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="staff-idea-title">Title</label>
                <input
                  id="staff-idea-title"
                  className="input"
                  minLength={3}
                  maxLength={140}
                  value={staffIdeaTitle}
                  onChange={(e) => setStaffIdeaTitle(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="staff-idea-summary">Details</label>
                <textarea
                  id="staff-idea-summary"
                  className="textarea"
                  minLength={10}
                  maxLength={2000}
                  value={staffIdeaSummary}
                  onChange={(e) => setStaffIdeaSummary(e.target.value)}
                  required
                />
              </div>
              <button className="btn btn-primary" type="submit">
                {t.admin.addDirectBtn}
              </button>
            </form>
          </section>

          <section className="card">
            <h3>{t.admin.stageManager}</h3>
            {ideas.map((idea) => (
              <div key={idea.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                <div>
                  <strong>{idea.title}</strong>
                  <div className="muted">
                    Current: <strong>{idea.stage}</strong> • {idea.responsibility_label}
                  </div>
                </div>
                <select
                  aria-label={`Change stage for ${idea.title}`}
                  className="select"
                  style={{ width: 'auto' }}
                  value={idea.stage}
                  onChange={(e) => void advanceStage(idea.id, e.target.value)}
                >
                  {['Suggested', 'Under Discussion', 'Approved', 'In Progress', 'Done'].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </section>

          <div className="grid-2">
            <section className="card">
              <h3>Publish Noticeboard Announcement</h3>
              <form onSubmit={publishAnnouncement}>
                <div className="field">
                  <label htmlFor="ann-title">Title</label>
                  <input id="ann-title" className="input" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="ann-body">Message</label>
                  <textarea id="ann-body" className="textarea" value={annBody} onChange={(e) => setAnnBody(e.target.value)} required />
                </div>
                <button className="btn btn-primary" type="submit">
                  Publish Live
                </button>
              </form>
            </section>

            <section className="card">
              <h3>Create Community Poll</h3>
              <form onSubmit={createPoll}>
                <div className="field">
                  <label htmlFor="poll-title">Question</label>
                  <input id="poll-title" className="input" value={pollTitle} onChange={(e) => setPollTitle(e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="poll-desc">Description</label>
                  <input id="poll-desc" className="input" value={pollDesc} onChange={(e) => setPollDesc(e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="poll-opts">Options (one per line)</label>
                  <textarea id="poll-opts" className="textarea" value={pollOpts} onChange={(e) => setPollOpts(e.target.value)} required />
                </div>
                <button className="btn btn-primary" type="submit">
                  Create Poll
                </button>
              </form>
            </section>
          </div>
        </>
      ) : (
        wsData && (
          <div className="grid-2">
            <section className="card">
              <h2>Youth Leader Workspace — Meetings & Agendas</h2>
              <form onSubmit={createMeeting} style={{ marginBottom: '16px' }}>
                <div className="field">
                  <label htmlFor="meet-title">New Meeting Title</label>
                  <input id="meet-title" className="input" value={meetTitle} onChange={(e) => setMeetTitle(e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="meet-date">Date</label>
                  <input id="meet-date" className="input" type="date" value={meetDate} onChange={(e) => setMeetDate(e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="meet-agenda">Agenda</label>
                  <textarea id="meet-agenda" className="textarea" value={meetAgenda} onChange={(e) => setMeetAgenda(e.target.value)} required />
                </div>
                <button className="btn btn-primary" type="submit">
                  Save Meeting Draft
                </button>
              </form>
              {wsData.meetings.map((m) => (
                <div key={m.id} style={{ padding: '8px 0', borderTop: '1px solid var(--border)' }}>
                  <strong>{m.title}</strong> ({m.meeting_date}){' '}
                  <span className="badge">{m.is_published ? 'Published' : 'Pending Staff Publish'}</span>
                </div>
              ))}
            </section>

            <section className="card">
              <h3>Shared-Responsibility Rota</h3>
              {wsData.rota.map((r) => (
                <div key={r.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div>
                    <strong>{r.task_title}</strong>
                    <div className="muted">{r.area} • {r.assigned_team}</div>
                  </div>
                  <button className="btn btn-sm" onClick={() => void toggleRota(r.id, r.status)}>
                    {r.status === 'completed' ? 'Reopen' : 'Mark Complete'}
                  </button>
                </div>
              ))}
            </section>
          </div>
        )
      )}
    </div>
  );
}
