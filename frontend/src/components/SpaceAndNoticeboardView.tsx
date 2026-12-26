import { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, ShieldCheck, Users } from 'lucide-react';
import { apiFetch } from '../api';
import { SpaceIllustration } from './SpaceVisuals';

interface SpaceData {
  activities: Array<{
    id: string;
    title: string;
    kind: string;
    description: string;
    schedule_text: string;
    event_date: string | null;
    location: string;
    facilitator_team: string;
    is_completed?: number;
  }>;
  rota: Array<{
    id: string;
    task_title: string;
    area: string;
    schedule_label: string;
    assigned_team: string;
    status: string;
  }>;
  spaceImprovements: Array<{
    id: string;
    title: string;
    summary: string;
    stage: string;
    responsibility_label: string;
    space_category: string | null;
    reason: string | null;
    expected_benefit: string | null;
    before_description: string | null;
    after_description: string | null;
    before_visual: string | null;
    after_visual: string | null;
    decision_note: string | null;
    completion_update: string | null;
    created_at: string;
    updated_at: string;
    comments?: Array<{ id: string; author_label: string; body: string; created_at: string }>;
  }>;
}

interface NoticeboardData {
  announcements: Array<{ id: string; title: string; body: string; category: string; published_at: string }>;
  approvedSuggestions: Array<{
    id: string;
    title: string;
    summary: string;
    submission_type: string;
    contributor_category: string;
    stage: string;
    responsibility_label: string;
    is_space_improvement: number;
  }>;
  upcomingActivities: Array<{ id: string; title: string; kind: string; description: string; schedule_text: string; event_date: string | null; location: string; facilitator_team: string }>;
  completedActivities: Array<{ id: string; title: string; kind: string; description: string; schedule_text: string; location: string; facilitator_team: string }>;
  completedImprovements: Array<{ id: string; title: string; responsibility_label: string; completion_update: string | null }>;
  nextMeeting: { id: string; title: string; meeting_date: string; meeting_type?: string; agenda: string; decisions?: string } | null;
  summary?: {
    total_ideas_received: number;
    total_tracked_ideas: number;
    completed_ideas: number;
    completion_rate_percent: number | null;
    total_votes: number;
    participation_by_age_group: Array<{ age_group: string; count: number | string }>;
    category_totals: Array<{ category: string; count: number | string }>;
  };
}

type SpaceFilter = 'all' | 'schedule' | 'event' | 'club' | 'peer_learning' | 'rota' | 'change_space';

const KIND_LABELS: Record<string, string> = {
  activity: 'Activity',
  event: 'Event',
  club: 'Club',
  peer_learning: 'Peer Learning',
};

function isSimulatedItem(title: string): boolean {
  return title.includes('[Sample]');
}

function getSpaceDesignBadge(stage: string): { label: string; className: string } {
  if (stage === 'Done') return { label: 'Completed Improvement (Done)', className: 'badge-primary' };
  if (stage === 'In Progress') return { label: 'Approved & In Progress', className: 'badge-primary' };
  if (stage === 'Approved') return { label: 'Approved Design', className: 'badge-primary' };
  return { label: `Proposed Design (${stage})`, className: 'badge-accent' };
}

export function SpaceAndNoticeboardView({
  centreSlug,
  mode,
}: {
  centreSlug: string;
  mode: 'space' | 'noticeboard';
}) {
  const [space, setSpace] = useState<SpaceData | null>(null);
  const [board, setBoard] = useState<NoticeboardData | null>(null);
  const [liveStatus, setLiveStatus] = useState<'connected' | 'polling'>('polling');
  const [spaceFilter, setSpaceFilter] = useState<SpaceFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setError('');
    try {
      if (mode === 'space') {
        setSpace(await apiFetch<SpaceData>(`/api/public/${centreSlug}/space`));
      } else {
        setBoard(await apiFetch<NoticeboardData>(`/api/public/${centreSlug}/noticeboard`));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load content.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    void load();

    if (mode !== 'noticeboard') return;

    // Live Approved-Announcement Updates via SSE with graceful polling fallback
    let es: EventSource | null = null;
    try {
      es = new EventSource(`/api/public/${centreSlug}/noticeboard/stream`);
      es.onmessage = (ev) => {
        const parsed = JSON.parse(ev.data) as { type: string };
        if (parsed.type === 'connected') setLiveStatus('connected');
        if (parsed.type === 'noticeboard_updated') void load();
      };
      es.onerror = () => setLiveStatus('polling');
    } catch {
      setLiveStatus('polling');
    }

    const timer = window.setInterval(() => void load(), 30000);
    return () => {
      es?.close();
      window.clearInterval(timer);
    };
  }, [centreSlug, mode]);

  if (loading) return <div className="card">Loading...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  if (mode === 'noticeboard' && board) {
    const sum = board.summary;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0 }}>Digital Centre Noticeboard</h2>
            <p className="muted" style={{ margin: '4px 0 0' }}>
              Read-only approved centre updates for centre display screens, phones, and desktop. Unmoderated submissions never appear here.
            </p>
          </div>
          <span className="badge badge-primary">
            {liveStatus === 'connected' ? 'Live updates active' : 'Auto-refreshing every 30s'}
          </span>
        </div>

        {/* Dynamic Summary Counts */}
        {sum && (
          <section className="card" aria-labelledby="summary-counts-heading">
            <h3 id="summary-counts-heading">Centre Summary Counts (Dynamic Aggregate Metrics)</h3>
            <div className="grid-3">
              <div className="card">
                <div className="stat-value">{sum.total_ideas_received}</div>
                <div className="muted">Total Ideas &amp; Proposals Received</div>
              </div>
              <div className="card">
                <div className="stat-value">{sum.total_votes}</div>
                <div className="muted">Total Community Votes</div>
              </div>
              <div className="card">
                <div className="stat-value">
                  {sum.completion_rate_percent !== null ? `${sum.completion_rate_percent}%` : '—'}
                </div>
                <div className="muted">
                  {sum.completion_rate_percent !== null
                    ? `Idea Completion Rate (${sum.completed_ideas} / ${sum.total_tracked_ideas} tracked)`
                    : 'No tracked ideas yet'}
                </div>
              </div>
            </div>

            <div className="grid-2" style={{ marginTop: '12px' }}>
              <div className="card" style={{ background: 'var(--surface-alt)' }}>
                <h4 style={{ marginTop: 0 }}>Participation by Age Group (Aggregate)</h4>
                <p className="muted" style={{ marginTop: 0 }}>
                  Calculated from optional self-reported age brackets; groups under 3 are suppressed for privacy.
                </p>
                {sum.participation_by_age_group.map((ag) => (
                  <div key={ag.age_group} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                    <span>{ag.age_group}</span>
                    <strong>{ag.count}</strong>
                  </div>
                ))}
              </div>
              <div className="card" style={{ background: 'var(--surface-alt)' }}>
                <h4 style={{ marginTop: 0 }}>Participation by Self-Selected Group</h4>
                <p className="muted" style={{ marginTop: 0 }}>
                  Self-selected categories for aggregate reporting (not verified identity).
                </p>
                {sum.category_totals.length === 0 ? (
                  <p className="muted">No submissions recorded yet.</p>
                ) : (
                  sum.category_totals.map((c) => (
                    <div key={c.category} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                      <span>{c.category}</span>
                      <strong>{c.count}</strong>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        )}

        <div className="grid-2">
          {/* E. Announcements */}
          <section className="card">
            <h3>Approved Announcements</h3>
            {board.announcements.length === 0 ? (
              <p className="muted">No published announcements right now.</p>
            ) : (
              board.announcements.map((a) => (
                <div key={a.id} style={{ paddingBottom: '12px', marginBottom: '12px', borderBottom: '1px solid var(--border)' }}>
                  <span className="badge badge-accent">{a.category}</span>
                  <h4 style={{ margin: '6px 0 4px' }}>{a.title}</h4>
                  <p style={{ margin: 0 }}>{a.body}</p>
                </div>
              ))
            )}
          </section>

          {/* D. Monthly Meeting + A. Approved Suggestions */}
          <section className="card">
            <h3>Next Youth Leadership Meeting</h3>
            {board.nextMeeting ? (
              <div className="alert alert-info">
                <strong>{board.nextMeeting.title}</strong>
                <div className="muted" style={{ marginTop: '4px' }}>
                  Date: {board.nextMeeting.meeting_date}
                  {board.nextMeeting.meeting_type ? ` • ${board.nextMeeting.meeting_type}` : ''}
                </div>
                <p style={{ margin: '6px 0 0', whiteSpace: 'pre-line' }}>{board.nextMeeting.agenda}</p>
                {board.nextMeeting.decisions && (
                  <p className="muted" style={{ margin: '6px 0 0' }}>
                    <strong>Key decisions:</strong> {board.nextMeeting.decisions}
                  </p>
                )}
              </div>
            ) : (
              <p className="muted">No upcoming published meeting scheduled yet.</p>
            )}

            <h3 style={{ marginTop: '16px' }}>Approved Suggestions &amp; Space Improvements</h3>
            {board.approvedSuggestions.length === 0 ? (
              <p className="muted">No approved suggestions currently in progress.</p>
            ) : (
              board.approvedSuggestions.map((s) => (
                <div key={s.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
                    <strong>{s.title}</strong>
                    <span className="badge badge-primary">{s.stage}</span>
                  </div>
                  <p className="muted" style={{ margin: '4px 0 0' }}>
                    {s.responsibility_label} • {s.contributor_category}
                  </p>
                </div>
              ))
            )}
          </section>
        </div>

        <div className="grid-2">
          {/* C. Upcoming Events, Activities, Clubs & Peer Learning */}
          <section className="card">
            <h3>Upcoming Events, Activities, Clubs &amp; Peer Learning</h3>
            {board.upcomingActivities.length === 0 ? (
              <p className="muted">No upcoming scheduled activities right now.</p>
            ) : (
              board.upcomingActivities.map((act) => (
                <div key={act.id} style={{ paddingBottom: '10px', marginBottom: '10px', borderBottom: '1px solid var(--border)' }}>
                  <strong>{act.title}</strong> <span className="badge">{KIND_LABELS[act.kind] ?? act.kind}</span>
                  <p className="muted" style={{ margin: '4px 0 0' }}>
                    {act.schedule_text} • {act.location} • {act.facilitator_team}
                  </p>
                </div>
              ))
            )}
          </section>

          {/* B. Completed Activities & Centre Improvements */}
          <section className="card">
            <h3>Completed Activities &amp; Centre Improvements</h3>
            {board.completedActivities.length === 0 && board.completedImprovements.length === 0 ? (
              <p className="muted">No completed activities or improvements recorded yet.</p>
            ) : (
              <>
                {board.completedActivities.map((act) => (
                  <div key={act.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <span className="badge badge-primary">Completed {KIND_LABELS[act.kind] ?? act.kind}</span>
                    <div style={{ marginTop: '4px' }}><strong>{act.title}</strong></div>
                    <p className="muted" style={{ margin: '2px 0 0' }}>{act.schedule_text} • {act.facilitator_team}</p>
                  </div>
                ))}
                {board.completedImprovements.map((imp) => (
                  <div key={imp.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <span className="badge badge-primary">Completed Improvement</span>
                    <div style={{ marginTop: '4px' }}><strong>✓ {imp.title}</strong></div>
                    <p className="muted" style={{ margin: '2px 0 0' }}>
                      {imp.responsibility_label}
                      {imp.completion_update ? ` — ${imp.completion_update}` : ''}
                    </p>
                  </div>
                ))}
              </>
            )}
          </section>
        </div>
      </div>
    );
  }

  if (mode === 'space' && space) {
    const eventsCount = space.activities.filter((a) => a.kind === 'event').length;
    const clubsCount = space.activities.filter((a) => a.kind === 'club').length;
    const peerCount = space.activities.filter((a) => a.kind === 'peer_learning').length;
    const rotaCount = space.rota.length;
    const spaceChangesCount = space.spaceImprovements.length;
    const scheduleCount = space.activities.length + rotaCount;
    const hasSimulated =
      space.activities.some((a) => isSimulatedItem(a.title)) ||
      space.rota.some((r) => isSimulatedItem(r.task_title));

    const filteredActivities =
      spaceFilter === 'all' || spaceFilter === 'schedule' || spaceFilter === 'rota' || spaceFilter === 'change_space'
        ? space.activities
        : space.activities.filter((a) => a.kind === spaceFilter);

    const tabs: Array<{ id: SpaceFilter; label: string; count: number }> = [
      { id: 'all', label: 'All', count: space.activities.length },
      { id: 'schedule', label: 'Schedule', count: scheduleCount },
      { id: 'event', label: 'Events', count: eventsCount },
      { id: 'club', label: 'Clubs', count: clubsCount },
      { id: 'peer_learning', label: 'Peer Learning', count: peerCount },
      { id: 'rota', label: 'Rota', count: rotaCount },
      { id: 'change_space', label: 'Change the Space', count: spaceChangesCount },
    ];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <section className="card">
          {hasSimulated && (
            <div className="alert alert-info" role="note" style={{ marginBottom: '12px' }}>
              <strong>Simulated content notice:</strong> Entries labelled{' '}
              <span className="badge badge-accent">Simulated sample</span> are fictional demonstration
              records reused from the shared centre database tables (<code>activities</code>,{' '}
              <code>rota_items</code>, and <code>ideas</code>).
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', alignItems: 'center', marginBottom: '12px' }}>
            <div>
              <h2 style={{ marginBottom: '4px' }}>Schedule, Events, Clubs, Rota &amp; Change the Space</h2>
              <p className="muted" style={{ margin: 0 }}>
                Mobile-first view reusing shared centre records for timetables, events, clubs, peer learning, shared duties, and space-change before-and-after comparisons.
              </p>
            </div>
            <div
              style={{ display: 'flex', gap: '8px', overflowX: 'auto', maxWidth: '100%', paddingBottom: '4px' }}
              role="tablist"
              aria-label="Space sections"
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={spaceFilter === tab.id}
                  className={`btn btn-sm ${spaceFilter === tab.id ? 'btn-primary' : ''}`}
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={() => setSpaceFilter(tab.id)}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          </div>

          {spaceFilter === 'change_space' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="alert alert-info" style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <div>
                  <strong>Image Safety &amp; Review Policy:</strong> Before-and-after views use safe centre-space illustrations only (no identifiable photos of young people). Space proposals never appear on the public Noticeboard until approved by staff.
                </div>
              </div>
              {space.spaceImprovements.length === 0 ? (
                <p className="muted">No space-change proposals yet.</p>
              ) : (
                space.spaceImprovements.map((sp) => {
                  const statusBadge = getSpaceDesignBadge(sp.stage);
                  return (
                    <article key={sp.id} className="card" style={{ background: 'var(--surface-alt)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <span className={`badge ${statusBadge.className}`}>{statusBadge.label}</span>
                          {sp.space_category && <span className="badge">{sp.space_category}</span>}
                          {isSimulatedItem(sp.title) && <span className="badge badge-accent">Simulated sample</span>}
                        </div>
                        <span className="muted">Team: {sp.responsibility_label}</span>
                      </div>
                      <h3 style={{ margin: '4px 0 6px' }}>{sp.title}</h3>
                      <p style={{ margin: '0 0 8px' }}>{sp.summary}</p>
                      {sp.reason && <p className="muted" style={{ margin: '2px 0' }}><strong>Reason:</strong> {sp.reason}</p>}
                      {sp.expected_benefit && <p className="muted" style={{ margin: '2px 0 10px' }}><strong>Expected benefit:</strong> {sp.expected_benefit}</p>}

                      <div className="grid-2">
                        <div className="card">
                          <span className="badge">BEFORE — Current Space</span>
                          <p style={{ margin: '8px 0' }}>{sp.before_description || 'Current space description pending.'}</p>
                          <SpaceIllustration preset={sp.before_visual || 'empty_corner'} caption={sp.before_description || sp.title} />
                        </div>
                        <div className="card">
                          <span className={`badge ${sp.stage === 'Done' ? 'badge-primary' : 'badge-accent'}`}>
                            {sp.stage === 'Done' ? 'AFTER — Completed Improvement' : 'AFTER — Proposed Design'}
                          </span>
                          <p style={{ margin: '8px 0' }}>{sp.after_description || 'Proposed design details pending.'}</p>
                          <SpaceIllustration preset={sp.after_visual || 'reading_nook'} caption={sp.after_description || sp.title} />
                        </div>
                      </div>

                      {sp.decision_note && (
                        <p className="muted" style={{ marginTop: '10px', marginBottom: 0 }}>
                          <strong>Decision / Review note:</strong> {sp.decision_note}
                        </p>
                      )}
                      {sp.completion_update && (
                        <div className="alert alert-success" style={{ marginTop: '10px', marginBottom: 0 }}>
                          <strong>Completion update:</strong> {sp.completion_update}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          ) : spaceFilter === 'rota' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h3>Shared-Responsibility Rota (Duties, Timing &amp; Responsible Group)</h3>
              <p className="muted" style={{ marginTop: 0 }}>
                Collaborative centre duties presented as shared responsibilities across teams.
              </p>
              <div className="grid-2">
                {space.rota.map((r) => (
                  <article key={r.id} className="card" style={{ background: 'var(--surface-alt)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <span className={`badge ${r.status === 'completed' ? 'badge-primary' : ''}`}>
                          {r.status === 'completed' ? 'Completed' : 'Shared Duty'}
                        </span>
                        {isSimulatedItem(r.task_title) && (
                          <span className="badge badge-accent">Simulated sample</span>
                        )}
                      </div>
                    </div>
                    <h4 style={{ margin: '4px 0 8px' }}>{r.task_title}</h4>
                    <div className="muted" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span><strong>Duty Area:</strong> {r.area}</span>
                      <span><strong>Timing:</strong> {r.schedule_label}</span>
                      <span><strong>Responsible Group / Role:</strong> {r.assigned_team}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : spaceFilter === 'schedule' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3>Weekly Centre Schedule &amp; Upcoming Dates</h3>
              {space.activities.map((a) => (
                <article
                  key={a.id}
                  className="card"
                  style={{
                    background: 'var(--surface-alt)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '4px' }}>
                      <span className="badge badge-primary">{KIND_LABELS[a.kind] ?? a.kind}</span>
                      {a.is_completed === 1 && <span className="badge badge-primary">Completed</span>}
                      {a.event_date && (
                        <span className="badge badge-accent">
                          <Calendar size={13} aria-hidden="true" /> {a.event_date}
                        </span>
                      )}
                      {isSimulatedItem(a.title) && (
                        <span className="badge badge-accent">Simulated sample</span>
                      )}
                    </div>
                    <strong>{a.title}</strong>
                    <p className="muted" style={{ margin: '4px 0' }}>{a.description}</p>
                    <div className="muted" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '4px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={14} aria-hidden="true" /> {a.schedule_text}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={14} aria-hidden="true" /> {a.location}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Users size={14} aria-hidden="true" /> {a.facilitator_team}
                      </span>
                    </div>
                  </div>
                </article>
              ))}

              <h3 style={{ marginTop: '8px' }}>Scheduled Shared-Responsibility Rota Duties</h3>
              {space.rota.map((r) => (
                <article
                  key={r.id}
                  className="card"
                  style={{ background: 'var(--surface-alt)' }}
                >
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <span className={`badge ${r.status === 'completed' ? 'badge-primary' : ''}`}>
                      {r.status === 'completed' ? 'Completed' : 'Rota Duty'}
                    </span>
                    {isSimulatedItem(r.task_title) && (
                      <span className="badge badge-accent">Simulated sample</span>
                    )}
                  </div>
                  <strong>{r.task_title}</strong>
                  <div className="muted" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '4px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={14} aria-hidden="true" /> {r.schedule_label}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin size={14} aria-hidden="true" /> {r.area}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Users size={14} aria-hidden="true" /> {r.assigned_team}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : filteredActivities.length === 0 ? (
            <p className="muted">No records available in this section yet.</p>
          ) : (
            <div className="grid-2">
              {filteredActivities.map((a) => (
                <article key={a.id} className="card">
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span className="badge badge-primary">{KIND_LABELS[a.kind] ?? a.kind}</span>
                    {a.is_completed === 1 && <span className="badge badge-primary">Completed</span>}
                    {a.event_date && <span className="badge badge-accent">{a.event_date}</span>}
                    {isSimulatedItem(a.title) && (
                      <span className="badge badge-accent">Simulated sample</span>
                    )}
                  </div>
                  <h3 style={{ margin: '8px 0 4px' }}>{a.title}</h3>
                  <p>{a.description}</p>
                  <p className="muted" style={{ margin: 0 }}>
                    <strong>When:</strong> {a.schedule_text}
                    <br />
                    <strong>Where:</strong> {a.location} • <strong>Team:</strong> {a.facilitator_team}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {spaceFilter !== 'change_space' && (
          <div className="grid-2">
            <section className="card">
              <h3>Shared-Responsibility Rota</h3>
              <p className="muted">Collaborative duties, timing, and responsible groups keeping our shared space welcoming for everyone.</p>
              {space.rota.map((r) => (
                <div key={r.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <strong>{r.task_title}</strong>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {isSimulatedItem(r.task_title) && (
                        <span className="badge badge-accent">Simulated sample</span>
                      )}
                      <span className={`badge ${r.status === 'completed' ? 'badge-primary' : ''}`}>
                        {r.status === 'completed' ? 'Completed' : 'Shared Duty'}
                      </span>
                    </div>
                  </div>
                  <p className="muted" style={{ margin: '4px 0 0' }}>
                    <strong>Area:</strong> {r.area} • <strong>Timing:</strong> {r.schedule_label} •{' '}
                    <strong>Responsible Group:</strong> {r.assigned_team}
                  </p>
                </div>
              ))}
            </section>

            <section className="card">
              <h3>Change the Space — Before &amp; After</h3>
              {space.spaceImprovements.map((sp) => {
                const statusBadge = getSpaceDesignBadge(sp.stage);
                return (
                  <div key={sp.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                    <span className={`badge ${statusBadge.className}`}>{statusBadge.label}</span>
                    <h4 style={{ margin: '6px 0 4px' }}>{sp.title}</h4>
                    <p className="muted" style={{ margin: '2px 0' }}>{sp.summary}</p>
                    {sp.before_description && (
                      <p className="muted" style={{ margin: '4px 0' }}>
                        <strong>Before:</strong> {sp.before_description}
                      </p>
                    )}
                    {sp.after_description && (
                      <p className="muted" style={{ margin: '4px 0' }}>
                        <strong>After:</strong> {sp.after_description}
                      </p>
                    )}
                  </div>
                );
              })}
            </section>
          </div>
        )}
      </div>
    );
  }

  return null;
}
