import { useEffect, useState } from 'react';
import { CheckCircle2, ThumbsUp, XCircle } from 'lucide-react';
import { apiFetch, type UserSession } from '../api';
import { useLanguage } from '../i18n';

interface IdeaRecord {
  id: string;
  title: string;
  summary: string;
  submission_type: string;
  contributor_category: string;
  source_role?: 'public' | 'staff';
  stage: string;
  responsibility_label: string;
  completion_update: string | null;
  vote_count: number;
  history: Array<{ id: string; from_stage: string | null; to_stage: string; actor_label: string; note: string; created_at: string }>;
  comments: Array<{ id: string; author_label: string; body: string; created_at: string }>;
}

interface SubmissionRecord {
  id: string;
  contributor_category: string;
  submission_type: string;
  title: string;
  body: string;
  is_anonymous: number;
  optional_contact_note: string | null;
  moderation_status: 'pending' | 'approved' | 'rejected' | 'changes_requested';
  moderated_at: string | null;
  created_at: string;
}

interface StudentDecisionRecord {
  id: string;
  title: string;
  submission_type: string;
  contributor_category: string;
  moderation_status: 'pending' | 'approved' | 'rejected' | 'changes_requested';
  created_at: string;
  moderated_at: string | null;
}

interface PollRecord {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'closed';
  results_visible: boolean;
  total_votes: number | null;
  options: Array<{ id: string; label: string; votes: number | null }>;
}

const TYPE_LABELS: Record<string, string> = {
  idea: 'Idea',
  activity: 'Activity',
  feedback: 'Feedback',
  space_proposal: 'Space Proposal',
};

const RECENT_IDS_KEY = 'ylc_my_submission_ids';

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function IdeasAndPollsView({
  centreSlug,
  mode,
  user,
}: {
  centreSlug: string;
  mode: 'ideas' | 'polls';
  user?: UserSession | null;
}) {
  const { t } = useLanguage();
  const [stages, setStages] = useState<string[]>([]);
  const [ideas, setIdeas] = useState<IdeaRecord[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [myDecisions, setMyDecisions] = useState<StudentDecisionRecord[]>([]);
  const [subFilter, setSubFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [subSearch, setSubSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [polls, setPolls] = useState<PollRecord[]>([]);
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isStaff = user?.role === 'staff';

  async function loadMyDecisions() {
    try {
      const raw = window.localStorage.getItem(RECENT_IDS_KEY);
      const ids = raw ? (JSON.parse(raw) as string[]) : [];
      if (!Array.isArray(ids) || ids.length === 0) return;

      const results = await Promise.all(
        ids.slice(0, 10).map((id) =>
          apiFetch<{ submission: StudentDecisionRecord }>(
            `/api/public/${centreSlug}/submissions/${encodeURIComponent(id)}/status`
          )
            .then((r) => r.submission)
            .catch(() => null)
        )
      );
      setMyDecisions(results.filter((x): x is StudentDecisionRecord => x !== null));
    } catch {
      // Ignore storage errors
    }
  }

  async function loadData() {
    setLoading(true);
    try {
      if (mode === 'ideas') {
        const ideaRes = await apiFetch<{ stages: string[]; ideas: IdeaRecord[] }>(
          `/api/public/${centreSlug}/ideas`
        );
        setStages(ideaRes.stages);
        setIdeas(ideaRes.ideas);

        if (isStaff) {
          const subRes = await apiFetch<{ submissions: SubmissionRecord[] }>('/api/admin/submissions');
          setSubmissions(subRes.submissions);
        } else {
          await loadMyDecisions();
        }
      } else {
        const res = await apiFetch<{ polls: PollRecord[] }>(`/api/public/${centreSlug}/polls`);
        setPolls(res.polls);
      }
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load data.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [centreSlug, mode, isStaff]);

  async function decideSubmission(id: string, action: 'approve' | 'reject') {
    setBusyId(id);
    setMessage(null);
    try {
      await apiFetch(`/api/admin/submissions/${id}/moderate`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          ...(action === 'approve' ? { initial_stage: 'Approved' } : {}),
        }),
      });
      setMessage({
        type: 'success',
        text: action === 'approve' ? 'Idea Accepted Successfully' : 'Idea Rejected',
      });
      await loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Could not update decision.' });
    } finally {
      setBusyId(null);
    }
  }

  async function voteIdea(ideaId: string) {
    setMessage(null);
    try {
      const res = await apiFetch<{ vote_count: number }>(`/api/public/${centreSlug}/ideas/${ideaId}/vote`, {
        method: 'POST',
      });
      setIdeas((prev) => prev.map((i) => (i.id === ideaId ? { ...i, vote_count: res.vote_count } : i)));
      setMessage({ type: 'success', text: t.tracker.voteRecorded });
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Could not record vote.' });
    }
  }

  async function votePoll(pollId: string, optionId: string) {
    setMessage(null);
    try {
      await apiFetch(`/api/public/${centreSlug}/polls/${pollId}/vote`, {
        method: 'POST',
        body: JSON.stringify({ option_id: optionId }),
      });
      setMessage({ type: 'success', text: 'Your poll vote has been recorded!' });
      await loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Could not record vote.' });
    }
  }

  if (loading) return <div className="card">Loading...</div>;

  const filteredSubmissions = submissions.filter((s) => {
    if (subFilter === 'pending' && s.moderation_status !== 'pending') return false;
    if (subFilter === 'approved' && s.moderation_status !== 'approved') return false;
    if (subFilter === 'rejected' && s.moderation_status !== 'rejected') return false;
    const q = subSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) ||
      s.body.toLowerCase().includes(q) ||
      s.contributor_category.toLowerCase().includes(q) ||
      s.submission_type.toLowerCase().includes(q)
    );
  });

  const pendingCount = submissions.filter((s) => s.moderation_status === 'pending').length;
  const acceptedCount = submissions.filter((s) => s.moderation_status === 'approved').length;
  const rejectedCount = submissions.filter((s) => s.moderation_status === 'rejected').length;

  return (
    <div>
      <div className="alert alert-info">{t.voting.privacyNote}</div>
      {message && (
        <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`} role="status">
          {message.text}
        </div>
      )}

      {mode === 'ideas' ? (
        <>
          {isStaff && (
            <section className="card" style={{ marginBottom: '16px' }} aria-labelledby="staff-submissions-heading">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <h2 id="staff-submissions-heading" style={{ marginBottom: '4px' }}>
                    Student &amp; Community Submissions (Staff Review)
                  </h2>
                  <p className="muted" style={{ margin: 0 }}>
                    Accept or reject new ideas, suggestions, and activities. Accepted items appear on the
                    Ideas &amp; Tracker board below. Anonymous submissions never collect names or Student IDs.
                  </p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  <input
                    aria-label="Search student and community submissions"
                    className="input"
                    style={{ maxWidth: '240px', minHeight: '36px', padding: '6px 10px' }}
                    placeholder="Search submissions..."
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                  />
                  <button
                    className={`btn btn-sm ${subFilter === 'all' ? 'btn-primary' : ''}`}
                    onClick={() => setSubFilter('all')}
                  >
                    All Submissions ({submissions.length})
                  </button>
                  <button
                    className={`btn btn-sm ${subFilter === 'pending' ? 'btn-primary' : ''}`}
                    onClick={() => setSubFilter('pending')}
                  >
                    Pending ({pendingCount})
                  </button>
                  <button
                    className={`btn btn-sm ${subFilter === 'approved' ? 'btn-primary' : ''}`}
                    onClick={() => setSubFilter('approved')}
                  >
                    Accepted ({acceptedCount})
                  </button>
                  <button
                    className={`btn btn-sm ${subFilter === 'rejected' ? 'btn-primary' : ''}`}
                    onClick={() => setSubFilter('rejected')}
                  >
                    Rejected ({rejectedCount})
                  </button>
                </div>
              </div>

              {filteredSubmissions.length === 0 ? (
                <p className="muted">{t.staffReview.emptySubmissions}</p>
              ) : (
                <div className="grid-2">
                  {filteredSubmissions.map((s) => (
                    <article key={s.id} className="card" style={{ background: 'var(--surface-alt)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <span
                            className={`badge ${
                              s.moderation_status === 'approved'
                                ? 'badge-primary'
                                : s.moderation_status === 'rejected'
                                ? 'badge-danger'
                                : 'badge-accent'
                            }`}
                          >
                            {s.moderation_status === 'approved'
                              ? 'Accepted'
                              : s.moderation_status === 'rejected'
                              ? 'Rejected'
                              : 'Pending'}
                          </span>
                          <span className="badge">{TYPE_LABELS[s.submission_type] ?? s.submission_type}</span>
                          <span className="badge">{s.contributor_category}</span>
                        </div>
                        <span className="muted">{formatDate(s.created_at)}</span>
                      </div>

                      <h3 style={{ margin: '6px 0 4px' }}>{s.title}</h3>
                      <p style={{ margin: '0 0 8px' }}>{s.body}</p>
                      <p className="muted" style={{ margin: '0 0 10px' }}>
                        <strong>Contributor:</strong>{' '}
                        {s.is_anonymous
                          ? 'Anonymous (no name/ID collected)'
                          : s.optional_contact_note || 'Provided without contact note'}
                      </p>

                      {s.moderation_status === 'pending' && (
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            disabled={busyId === s.id}
                            onClick={() => void decideSubmission(s.id, 'approve')}
                            style={{
                              minWidth: '120px',
                              background: '#15803d',
                              borderColor: '#15803d',
                              color: '#ffffff',
                            }}
                          >
                            <CheckCircle2 size={16} aria-hidden="true" />
                            ACCEPT
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            disabled={busyId === s.id}
                            onClick={() => void decideSubmission(s.id, 'reject')}
                            style={{
                              minWidth: '120px',
                              background: '#b91c1c',
                              borderColor: '#b91c1c',
                              color: '#ffffff',
                            }}
                          >
                            <XCircle size={16} aria-hidden="true" />
                            REJECT
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {!isStaff && myDecisions.length > 0 && (
            <section className="card" style={{ marginBottom: '16px' }}>
              <h3 style={{ marginBottom: '8px' }}>Your Submitted Ideas — Staff Decisions</h3>
              {myDecisions.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                    padding: '8px 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <strong>{item.title}</strong>
                    <div className="muted">
                      {TYPE_LABELS[item.submission_type] ?? item.submission_type} • Submitted {formatDate(item.created_at)}
                    </div>
                  </div>
                  <span
                    className={`badge ${
                      item.moderation_status === 'approved'
                        ? 'badge-primary'
                        : item.moderation_status === 'rejected'
                        ? 'badge-danger'
                        : 'badge-accent'
                    }`}
                  >
                    {item.moderation_status === 'approved'
                      ? 'Accepted'
                      : item.moderation_status === 'rejected'
                      ? 'Rejected'
                      : item.moderation_status === 'changes_requested'
                      ? 'Changes Requested'
                      : 'Pending Review'}
                  </span>
                </div>
              ))}
            </section>
          )}

          <div className="card" style={{ marginBottom: '16px' }}>
            <h2 style={{ marginBottom: '6px' }}>{t.tracker.heading}</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              {t.tracker.intro}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <strong>{t.tracker.filterByStage}</strong>
              <button
                className={`btn btn-sm ${stageFilter === 'ALL' ? 'btn-primary' : ''}`}
                onClick={() => setStageFilter('ALL')}
              >
                {t.tracker.all} ({ideas.length})
              </button>
              {stages.map((st) => (
                <button
                  key={st}
                  className={`btn btn-sm ${stageFilter === st ? 'btn-primary' : ''}`}
                  onClick={() => setStageFilter(st)}
                >
                  {st} ({ideas.filter((i) => i.stage === st).length})
                </button>
              ))}
            </div>
          </div>

          <div className="grid-2">
            {ideas
              .filter((i) => stageFilter === 'ALL' || i.stage === stageFilter)
              .map((idea) => (
                <article key={idea.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <span className="badge badge-primary">{idea.stage}</span>
                      <span className="badge badge-accent">
                        {TYPE_LABELS[idea.submission_type] ?? idea.submission_type}
                      </span>
                    </div>
                    <span className="badge">
                      {idea.source_role === 'staff' ? 'Staff' : idea.contributor_category}
                    </span>
                  </div>
                  <h3 style={{ marginTop: '10px', marginBottom: '6px' }}>{idea.title}</h3>
                  <p>{idea.summary}</p>
                  <p className="muted">
                    <strong>{t.tracker.responsibility}</strong> {idea.responsibility_label}
                  </p>

                  <div className="stage-bar" aria-label="Idea progress stages">
                    {stages.map((st) => (
                      <span key={st} className={`stage-pill ${idea.stage === st ? 'current' : ''}`}>
                        {st}
                      </span>
                    ))}
                  </div>

                  {idea.completion_update && (
                    <div className="alert alert-success" style={{ marginTop: '10px' }}>
                      <strong>Completion update:</strong> {idea.completion_update}
                    </div>
                  )}

                  {idea.comments.length > 0 && (
                    <div style={{ marginTop: '10px' }}>
                      <strong className="muted">Progress updates:</strong>
                      {idea.comments.map((c) => (
                        <p key={c.id} className="muted" style={{ margin: '4px 0' }}>
                          • <strong>{c.author_label}:</strong> {c.body}
                        </p>
                      ))}
                    </div>
                  )}

                  {idea.history.length > 0 && (
                    <details style={{ marginTop: '10px' }}>
                      <summary className="muted" style={{ cursor: 'pointer' }}>
                        Status history ({idea.history.length})
                      </summary>
                      <ul className="muted" style={{ paddingLeft: '18px' }}>
                        {idea.history.map((h) => (
                          <li key={h.id}>
                            {h.to_stage} — {h.actor_label}: {h.note}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}

                  <div style={{ marginTop: '12px' }}>
                    <button className="btn btn-sm" onClick={() => void voteIdea(idea.id)}>
                      <ThumbsUp size={16} aria-hidden="true" /> {t.tracker.supportIdea} ({idea.vote_count})
                    </button>
                  </div>
                </article>
              ))}
          </div>
        </>
      ) : (
        <div className="grid-2">
          {polls.map((poll) => (
            <article key={poll.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`badge ${poll.status === 'open' ? 'badge-primary' : ''}`}>
                  Status: {poll.status === 'open' ? 'Open' : 'Closed'}
                </span>
                {poll.results_visible && <span className="muted">{poll.total_votes} total votes</span>}
              </div>
              <h3 style={{ marginTop: '10px' }}>{poll.title}</h3>
              <p>{poll.description}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {poll.options.map((opt) => (
                  <div
                    key={opt.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 10px',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                    }}
                  >
                    <span>
                      {opt.label}
                      {poll.results_visible && opt.votes !== null && (
                        <strong className="muted"> — {opt.votes} votes</strong>
                      )}
                    </span>
                    {poll.status === 'open' && (
                      <button className="btn btn-sm btn-primary" onClick={() => void votePoll(poll.id, opt.id)}>
                        {t.voting.voteBtn}
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {!poll.results_visible && (
                <p className="muted" style={{ marginTop: '8px' }}>
                  Results will be displayed after this poll closes.
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
