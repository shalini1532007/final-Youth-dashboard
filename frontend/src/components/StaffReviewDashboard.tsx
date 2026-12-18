import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MessageSquare, Search, ThumbsUp, Vote, XCircle } from 'lucide-react';
import { apiFetch, type UserSession } from '../api';
import { useLanguage } from '../i18n';

interface SubmissionItem {
  id: string;
  contributor_category: string;
  submission_type: 'idea' | 'activity' | 'feedback' | 'space_proposal';
  title: string;
  body: string;
  is_anonymous: number;
  optional_contact_note: string | null;
  moderation_status: 'pending' | 'approved' | 'rejected' | 'changes_requested';
  internal_moderation_note: string | null;
  moderated_at: string | null;
  created_at: string;
}

interface IdeaVoteItem {
  id: string;
  title: string;
  stage: string;
  contributor_category: string;
  source_role?: 'public' | 'staff';
  vote_count: number;
}

interface PollVoteItem {
  id: string;
  title: string;
  status: 'open' | 'closed';
  total_votes: number | null;
  options: Array<{ id: string; label: string; votes: number | null }>;
}

type StatusTab = 'pending' | 'approved' | 'rejected';

const TYPE_LABELS: Record<string, string> = {
  idea: 'Idea / Suggestion',
  activity: 'Activity Proposal',
  feedback: 'Feedback',
  space_proposal: 'Space Improvement',
};

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function StaffReviewDashboard({
  centreSlug,
  user,
}: {
  centreSlug: string;
  user: UserSession;
}) {
  const { t } = useLanguage();
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [ideas, setIdeas] = useState<IdeaVoteItem[]>([]);
  const [polls, setPolls] = useState<PollVoteItem[]>([]);
  const [statusTab, setStatusTab] = useState<StatusTab>('pending');
  const [search, setSearch] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function loadAll() {
    setLoading(true);
    try {
      const [subRes, ideaRes, pollRes] = await Promise.all([
        apiFetch<{ submissions: SubmissionItem[] }>('/api/admin/submissions'),
        apiFetch<{ ideas: IdeaVoteItem[] }>(`/api/public/${centreSlug}/ideas`),
        apiFetch<{ polls: PollVoteItem[] }>(`/api/public/${centreSlug}/polls`),
      ]);
      setSubmissions(subRes.submissions);
      setIdeas(ideaRes.ideas);
      setPolls(pollRes.polls);
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load review data.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user.role === 'staff') {
      void loadAll();
    }
  }, [centreSlug, user.role]);

  async function handleDecision(id: string, action: 'approve' | 'reject') {
    setBusyId(id);
    setMessage(null);
    try {
      await apiFetch(`/api/admin/submissions/${id}/moderate`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          internal_moderation_note: notes[id] || undefined,
        }),
      });
      setMessage({
        type: 'success',
        text: action === 'approve' ? t.staffReview.acceptedMsg : t.staffReview.rejectedMsg,
      });
      await loadAll();
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Action failed.' });
    } finally {
      setBusyId(null);
    }
  }

  const approvalSubmissions = useMemo(
    () => submissions.filter((s) => s.submission_type !== 'feedback'),
    [submissions]
  );

  const feedbackSubmissions = useMemo(
    () => submissions.filter((s) => s.submission_type === 'feedback'),
    [submissions]
  );

  const query = search.trim().toLowerCase();
  const matchesSearch = (s: SubmissionItem) => {
    if (!query) return true;
    return (
      s.title.toLowerCase().includes(query) ||
      s.body.toLowerCase().includes(query) ||
      s.contributor_category.toLowerCase().includes(query) ||
      s.submission_type.toLowerCase().includes(query) ||
      (s.optional_contact_note?.toLowerCase().includes(query) ?? false)
    );
  };

  if (user.role !== 'staff') {
    return (
      <div className="alert alert-error" role="alert">
        Staff Facilitator access is required to review and accept/reject submissions.
      </div>
    );
  }

  const pendingList = approvalSubmissions.filter((s) => s.moderation_status === 'pending' && matchesSearch(s));
  const acceptedList = approvalSubmissions.filter((s) => s.moderation_status === 'approved' && matchesSearch(s));
  const rejectedList = approvalSubmissions.filter((s) => s.moderation_status === 'rejected' && matchesSearch(s));

  const pendingCount = approvalSubmissions.filter((s) => s.moderation_status === 'pending').length;
  const acceptedCount = approvalSubmissions.filter((s) => s.moderation_status === 'approved').length;
  const rejectedCount = approvalSubmissions.filter((s) => s.moderation_status === 'rejected').length;

  const totalIdeaVotes = ideas.reduce((sum, i) => sum + (i.vote_count ?? 0), 0);
  const totalPollVotes = polls.reduce((sum, p) => sum + (p.total_votes ?? 0), 0);

  const activeList =
    statusTab === 'pending' ? pendingList : statusTab === 'approved' ? acceptedList : rejectedList;

  if (loading) {
    return <div className="card">Loading Student Activities &amp; Submissions...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className="card">
        <h2 style={{ marginBottom: '6px' }}>Student Activities &amp; Submissions</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          {t.staffReview.intro} Anonymous contributors do not provide names or Student IDs/USNs.
        </p>

        {message && (
          <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`} role="status">
            {message.text}
          </div>
        )}

        <div className="grid-3" style={{ marginTop: '12px' }}>
          <div className="card">
            <div className="stat-value">{pendingCount}</div>
            <div className="muted">Pending Activities</div>
          </div>
          <div className="card">
            <div className="stat-value">{acceptedCount}</div>
            <div className="muted">Accepted Activities</div>
          </div>
          <div className="card">
            <div className="stat-value">{rejectedCount}</div>
            <div className="muted">Rejected Activities</div>
          </div>
        </div>
      </section>

      <section className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }} role="tablist" aria-label="Submission status tabs">
            <button
              role="tab"
              aria-selected={statusTab === 'pending'}
              className={`btn btn-sm ${statusTab === 'pending' ? 'btn-primary' : ''}`}
              onClick={() => setStatusTab('pending')}
            >
              Pending Activities ({pendingCount})
            </button>
            <button
              role="tab"
              aria-selected={statusTab === 'approved'}
              className={`btn btn-sm ${statusTab === 'approved' ? 'btn-primary' : ''}`}
              onClick={() => setStatusTab('approved')}
            >
              Accepted Activities ({acceptedCount})
            </button>
            <button
              role="tab"
              aria-selected={statusTab === 'rejected'}
              className={`btn btn-sm ${statusTab === 'rejected' ? 'btn-primary' : ''}`}
              onClick={() => setStatusTab('rejected')}
            >
              Rejected Activities ({rejectedCount})
            </button>
          </div>

          <div style={{ position: 'relative', minWidth: '220px', flex: '1 1 240px', maxWidth: '340px' }}>
            <Search
              size={16}
              aria-hidden="true"
              style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
            />
            <input
              type="search"
              className="input"
              aria-label="Search student submissions"
              placeholder="Search submissions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '34px', minHeight: '38px' }}
            />
          </div>
        </div>

        {activeList.length === 0 ? (
          <p className="muted">{t.staffReview.emptySubmissions}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {activeList.map((s) => (
              <article key={s.id} className="card" style={{ background: 'var(--surface)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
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
                  <span className="muted">Submitted: {formatDate(s.created_at)}</span>
                </div>

                <h3 style={{ margin: '4px 0 6px' }}>{s.title}</h3>
                <p style={{ margin: '0 0 8px' }}>{s.body}</p>
                <p className="muted" style={{ margin: '0 0 10px' }}>
                  <strong>Contributor:</strong>{' '}
                  {s.is_anonymous
                    ? 'Anonymous (no name/ID collected for privacy)'
                    : s.optional_contact_note || 'Provided without contact note'}
                  {s.moderated_at && (
                    <>
                      {' '}• <strong>Decision date:</strong> {formatDate(s.moderated_at)}
                    </>
                  )}
                </p>

                {statusTab === 'pending' && (
                  <>
                    <div className="field" style={{ marginBottom: '10px' }}>
                      <input
                        className="input"
                        aria-label={`Internal note for ${s.title}`}
                        placeholder={t.staffReview.notePlaceholder}
                        value={notes[s.id] ?? s.internal_moderation_note ?? ''}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [s.id]: e.target.value }))}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn"
                        disabled={busyId === s.id}
                        onClick={() => void handleDecision(s.id, 'approve')}
                        style={{
                          minWidth: '150px',
                          background: '#15803d',
                          borderColor: '#15803d',
                          color: '#ffffff',
                        }}
                      >
                        <CheckCircle2 size={18} aria-hidden="true" />
                        ACCEPT
                      </button>
                      <button
                        type="button"
                        className="btn"
                        disabled={busyId === s.id}
                        onClick={() => void handleDecision(s.id, 'reject')}
                        style={{
                          minWidth: '150px',
                          background: '#b91c1c',
                          borderColor: '#b91c1c',
                          color: '#ffffff',
                        }}
                      >
                        <XCircle size={18} aria-hidden="true" />
                        REJECT
                      </button>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <MessageSquare size={18} aria-hidden="true" />
          Feedback &amp; Voting Activity (Separate from Idea Approvals)
        </h3>
        <p className="muted" style={{ marginTop: 0 }}>
          Individual votes are never treated as ideas requiring approval. Aggregate voting results are
          read-only for staff. Total votes cast: <strong>{totalIdeaVotes + totalPollVotes}</strong>.
        </p>

        <div className="grid-2" style={{ marginBottom: '16px' }}>
          <div className="card">
            <h4>
              <ThumbsUp size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              {t.staffReview.ideaVotesHeading} ({totalIdeaVotes})
            </h4>
            {ideas.map((idea) => (
              <div
                key={idea.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 0',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div>
                  <strong>{idea.title}</strong>
                  <div className="muted">
                    {idea.stage} • {idea.source_role === 'staff' ? 'Staff' : idea.contributor_category}
                  </div>
                </div>
                <span className="badge badge-primary">{idea.vote_count} votes</span>
              </div>
            ))}
          </div>

          <div className="card">
            <h4>
              <Vote size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              {t.staffReview.pollVotesHeading} ({totalPollVotes})
            </h4>
            {polls.map((poll) => (
              <div key={poll.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <strong>{poll.title}</strong>
                  <span className="badge">{poll.status}</span>
                </div>
                {poll.options.map((opt) => (
                  <div key={opt.id} className="muted" style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                    <span>{opt.label}</span>
                    <strong>{opt.votes ?? 0} votes</strong>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h4>Student &amp; Community Feedback ({feedbackSubmissions.length})</h4>
          {feedbackSubmissions.filter(matchesSearch).length === 0 ? (
            <p className="muted">No feedback items yet.</p>
          ) : (
            feedbackSubmissions.filter(matchesSearch).map((f) => (
              <div key={f.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <span
                      className={`badge ${
                        f.moderation_status === 'approved'
                          ? 'badge-primary'
                          : f.moderation_status === 'rejected'
                          ? 'badge-danger'
                          : 'badge-accent'
                      }`}
                    >
                      {f.moderation_status}
                    </span>
                    <span className="badge">{f.contributor_category}</span>
                  </div>
                  <span className="muted">{formatDate(f.created_at)}</span>
                </div>
                <h4 style={{ margin: '6px 0 4px' }}>{f.title}</h4>
                <p style={{ margin: 0 }}>{f.body}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
