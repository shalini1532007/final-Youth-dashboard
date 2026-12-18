import { useEffect, useState } from 'react';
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
            <h3>Upcoming Activities & Clubs</h3>
            {board.upcomingActivities.map((act) => (
              <div key={act.id} style={{ paddingBottom: '10px', marginBottom: '10px', borderBottom: '1px solid var(--border)' }}>
                <strong>{act.title}</strong> <span className="badge">{act.kind}</span>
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
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <section className="card">
          <h2>Activities, Events, Clubs & Peer Learning</h2>
          <div className="grid-2">
            {space.activities.map((a) => (
              <article key={a.id} className="card">
                <span className="badge badge-primary">{a.kind.replace('_', ' ')}</span>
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
        </section>

        <div className="grid-2">
          <section className="card">
            <h3>Shared-Responsibility Rota</h3>
            <p className="muted">Collaborative tasks that keep our shared space welcoming for everyone.</p>
            {space.rota.map((r) => (
              <div key={r.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <strong>{r.task_title}</strong>
                  <span className={`badge ${r.status === 'completed' ? 'badge-primary' : ''}`}>
                    {r.status === 'completed' ? 'Completed' : 'Shared Task'}
                  </span>
                </div>
                <p className="muted" style={{ margin: '4px 0 0' }}>
                  {r.area} • {r.schedule_label} • {r.assigned_team}
                </p>
              </div>
            ))}
          </section>

          <section className="card">
            <h3>Change the Space — Before & After</h3>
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
