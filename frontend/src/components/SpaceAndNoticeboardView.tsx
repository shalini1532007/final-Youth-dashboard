import { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { apiFetch } from '../api';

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
    before_description: string | null;
    after_description: string | null;
    completion_update: string | null;
  }>;
}

interface NoticeboardData {
  announcements: Array<{ id: string; title: string; body: string; category: string; published_at: string }>;
  upcomingActivities: Array<{ id: string; title: string; kind: string; schedule_text: string; location: string }>;
  completedImprovements: Array<{ id: string; title: string; responsibility_label: string; completion_update: string | null }>;
  nextMeeting: { id: string; title: string; meeting_date: string; agenda: string } | null;
}

type SpaceFilter = 'all' | 'schedule' | 'event' | 'club' | 'peer_learning' | 'rota';

const KIND_LABELS: Record<string, string> = {
  activity: 'Activity',
  event: 'Event',
  club: 'Club',
  peer_learning: 'Peer Learning',
};

function isSimulatedItem(title: string): boolean {
  return title.includes('[Sample]');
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

  async function load() {
    try {
      if (mode === 'space') {
        setSpace(await apiFetch<SpaceData>(`/api/public/${centreSlug}/space`));
      } else {
        setBoard(await apiFetch<NoticeboardData>(`/api/public/${centreSlug}/noticeboard`));
      }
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

  if (mode === 'noticeboard' && board) {
    return (
      <div>
        <div className="card" style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0 }}>Digital Centre Noticeboard</h2>
            <p className="muted" style={{ margin: '4px 0 0' }}>
              Displays only staff-approved announcements, activities, meetings, and completed improvements.
            </p>
          </div>
          <span className="badge badge-primary">
            {liveStatus === 'connected' ? 'Live updates active' : 'Auto-refreshing every 30s'}
          </span>
        </div>

        <div className="grid-2">
          <section className="card">
            <h3>Approved Announcements</h3>
            {board.announcements.length === 0 ? (
              <p className="muted">No announcements right now.</p>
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

          <section className="card">
            <h3>Upcoming Activities &amp; Clubs</h3>
            {board.upcomingActivities.map((act) => (
              <div key={act.id} style={{ paddingBottom: '10px', marginBottom: '10px', borderBottom: '1px solid var(--border)' }}>
                <strong>{act.title}</strong> <span className="badge">{KIND_LABELS[act.kind] ?? act.kind}</span>
                <p className="muted" style={{ margin: '4px 0 0' }}>
                  {act.schedule_text} • {act.location}
                </p>
              </div>
            ))}

            {board.nextMeeting && (
              <div className="alert alert-info" style={{ marginTop: '14px' }}>
                <strong>Next Youth Leadership Meeting:</strong> {board.nextMeeting.title} ({board.nextMeeting.meeting_date})
              </div>
            )}

            {board.completedImprovements.length > 0 && (
              <div style={{ marginTop: '14px' }}>
                <h4>Completed Centre Improvements</h4>
                {board.completedImprovements.map((imp) => (
                  <p key={imp.id} className="muted">
                    ✓ <strong>{imp.title}</strong> ({imp.responsibility_label})
                  </p>
                ))}
              </div>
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
    const scheduleCount = space.activities.length + rotaCount;
    const hasSimulated =
      space.activities.some((a) => isSimulatedItem(a.title)) ||
      space.rota.some((r) => isSimulatedItem(r.task_title));

    const filteredActivities =
      spaceFilter === 'all' || spaceFilter === 'schedule' || spaceFilter === 'rota'
        ? space.activities
        : space.activities.filter((a) => a.kind === spaceFilter);

    const tabs: Array<{ id: SpaceFilter; label: string; count: number }> = [
      { id: 'all', label: 'All', count: space.activities.length },
      { id: 'schedule', label: 'Schedule', count: scheduleCount },
      { id: 'event', label: 'Events', count: eventsCount },
      { id: 'club', label: 'Clubs', count: clubsCount },
      { id: 'peer_learning', label: 'Peer Learning', count: peerCount },
      { id: 'rota', label: 'Rota', count: rotaCount },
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
              <h2 style={{ marginBottom: '4px' }}>Schedule, Events, Clubs &amp; Peer Learning</h2>
              <p className="muted" style={{ margin: 0 }}>
                Mobile-first view reusing the centre&apos;s shared records for timetables, upcoming events, clubs, peer-learning sessions, and the shared-responsibility rota.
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

          {spaceFilter === 'rota' ? (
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
            {space.spaceImprovements.map((sp) => (
              <div key={sp.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <span className="badge badge-primary">{sp.stage}</span>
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
            ))}
          </section>
        </div>
      </div>
    );
  }

  return null;
}
