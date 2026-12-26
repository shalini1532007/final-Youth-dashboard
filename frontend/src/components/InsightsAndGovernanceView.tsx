import { useEffect, useState } from 'react';
import { apiFetch } from '../api';

interface InsightsData {
  impact: {
    total_approved_ideas: number;
    total_ideas_received?: number;
    completed_ideas: number;
    completion_rate_percent: number | null;
    total_votes: number;
    stage_counts: Record<string, number>;
    participation_by_age_group?: Array<{ age_group: string; count: number | string }>;
  };
  monthly_report: {
    category_totals: Array<{ category: string; count: number | string; note: string }>;
    participation_by_age_group?: Array<{ age_group: string; count: number | string }>;
    recent_meeting_actions: Array<{ action_text: string; owner_team: string; status: string }>;
  };
  achievement_board: Array<{ team_name: string; ideas_supported: number; ideas_completed: number }>;
  roadmap: Array<{ id: string; title: string; stage: string; responsibility_label: string }>;
}

interface CharterVersion {
  id: string;
  version_number: number;
  title: string;
  values: string[];
  body: string;
  updated_by_label?: string;
  is_current?: boolean;
  created_at: string;
}

interface GovernanceData {
  meetings: Array<{
    id: string;
    title: string;
    meeting_date: string;
    meeting_type?: string;
    agenda: string;
    discussion_summary: string;
    decisions: string;
    comments?: string;
  }>;
  actions: Array<{
    id: string;
    action_text: string;
    owner_team: string;
    due_date: string | null;
    status: string;
  }>;
  charter: CharterVersion | null;
  charterHistory?: CharterVersion[];
}

export function InsightsAndGovernanceView({
  centreSlug,
  mode,
}: {
  centreSlug: string;
  mode: 'insights' | 'leadership';
}) {
  const [insights, setInsights] = useState<InsightsData | null>(null);
  const [gov, setGov] = useState<GovernanceData | null>(null);
  const [actionFilter, setActionFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const load = async () => {
      try {
        if (mode === 'insights') {
          setInsights(await apiFetch<InsightsData>(`/api/public/${centreSlug}/insights`));
        } else {
          setGov(await apiFetch<GovernanceData>(`/api/public/${centreSlug}/governance`));
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [centreSlug, mode]);

  if (loading) return <div className="card">Loading...</div>;

  if (mode === 'insights' && insights) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <section className="card">
          <h2>Youth Idea Impact Dashboard</h2>
          <div className="grid-3">
            <div className="card">
              <div className="stat-value">{insights.impact.total_ideas_received ?? insights.impact.total_approved_ideas}</div>
              <div className="muted">Total Ideas Received ({insights.impact.total_approved_ideas} tracked)</div>
            </div>
            <div className="card">
              <div className="stat-value">
                {insights.impact.completion_rate_percent !== null
                  ? `${insights.impact.completion_rate_percent}%`
                  : '—'}
              </div>
              <div className="muted">
                {insights.impact.completion_rate_percent !== null
                  ? `${insights.impact.completed_ideas} Completed of ${insights.impact.total_approved_ideas}`
                  : 'No tracked ideas yet'}
              </div>
            </div>
            <div className="card">
              <div className="stat-value">{insights.impact.total_votes}</div>
              <div className="muted">Community Votes Cast</div>
            </div>
          </div>
        </section>

        <div className="grid-2">
          <section className="card">
            <h3>Youth Leadership Achievement Board (Team-Level)</h3>
            <p className="muted">
              Celebrates collective team contributions—never ranks or scores individual young people.
            </p>
            {insights.achievement_board.map((team) => (
              <div key={team.team_name} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <strong>{team.team_name}</strong>
                <div className="muted">
                  {team.ideas_supported} ideas supported • {team.ideas_completed} completed
                </div>
              </div>
            ))}
          </section>

          <section className="card">
            <h3>Monthly Youth Voice Report (Aggregate)</h3>
            <p className="muted">
              Self-selected categories &amp; optional age brackets (not verified identity). Small groups (&lt;3) are suppressed.
            </p>
            {insights.monthly_report.category_totals.map((c) => (
              <div key={c.category} style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <strong>{c.category}:</strong> {c.count} submissions
              </div>
            ))}
            {insights.monthly_report.participation_by_age_group && (
              <>
                <h4 style={{ marginTop: '12px', marginBottom: '6px' }}>Participation by Age Group</h4>
                {insights.monthly_report.participation_by_age_group.map((ag) => (
                  <div key={ag.age_group} style={{ padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                    <strong>{ag.age_group}:</strong> {ag.count}
                  </div>
                ))}
              </>
            )}
            <h4 style={{ marginTop: '14px' }}>Recent Governance Follow-Up Actions</h4>
            {insights.monthly_report.recent_meeting_actions.map((a, idx) => (
              <p key={idx} className="muted" style={{ margin: '4px 0' }}>
                • {a.action_text} ({a.owner_team} — {a.status})
              </p>
            ))}
          </section>
        </div>

        <section className="card">
          <h3>Interactive Centre Improvement Roadmap</h3>
          <div className="grid-3">
            {insights.roadmap.map((item) => (
              <div key={item.id} className="card">
                <span className="badge badge-primary">{item.stage}</span>
                <h4 style={{ margin: '8px 0 4px' }}>{item.title}</h4>
                <p className="muted" style={{ margin: 0 }}>{item.responsibility_label}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (mode === 'leadership' && gov) {
    const filteredActions = gov.actions.filter((a) => {
      if (actionFilter === 'pending') return a.status !== 'done';
      if (actionFilter === 'done') return a.status === 'done';
      return true;
    });

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {gov.charter && (
          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <span className="badge badge-primary">Version {gov.charter.version_number} (Current Approved Charter)</span>
              <span className="muted">
                Last updated: {new Date(gov.charter.created_at).toLocaleDateString()}
                {gov.charter.updated_by_label ? ` by ${gov.charter.updated_by_label}` : ''}
              </span>
            </div>
            <h2 style={{ marginTop: '8px' }}>{gov.charter.title}</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
              {gov.charter.values.map((v) => (
                <span key={v} className="badge badge-accent">{v}</span>
              ))}
            </div>
            <p>{gov.charter.body}</p>

            {gov.charterHistory && gov.charterHistory.length > 1 && (
              <details style={{ marginTop: '10px' }}>
                <summary className="muted" style={{ cursor: 'pointer' }}>
                  View Charter Change History ({gov.charterHistory.length} versions)
                </summary>
                <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {gov.charterHistory.map((ver) => (
                    <div key={ver.id} className="card" style={{ background: 'var(--surface-alt)' }}>
                      <strong>v{ver.version_number} — {ver.title}</strong>
                      <div className="muted">
                        Updated {new Date(ver.created_at).toLocaleDateString()} by {ver.updated_by_label || 'Centre Team'}
                      </div>
                      <p className="muted" style={{ margin: '4px 0 0' }}>{ver.body}</p>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </section>
        )}

        <div className="grid-2">
          <section className="card">
            <h3>Youth Leadership Group Meetings</h3>
            {gov.meetings.length === 0 ? (
              <p className="muted">No published meeting records yet.</p>
            ) : (
              gov.meetings.map((m) => (
                <article key={m.id} style={{ paddingBottom: '12px', marginBottom: '12px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                    <h4 style={{ margin: '0 0 4px' }}>{m.title}</h4>
                    {m.meeting_type && <span className="badge">{m.meeting_type}</span>}
                  </div>
                  <p className="muted" style={{ margin: '0 0 6px' }}>Date: {m.meeting_date}</p>
                  <p style={{ margin: '4px 0', whiteSpace: 'pre-line' }}><strong>Agenda:</strong> {m.agenda}</p>
                  {m.discussion_summary && (
                    <p className="muted" style={{ margin: '4px 0' }}><strong>Discussion:</strong> {m.discussion_summary}</p>
                  )}
                  <p style={{ margin: '4px 0' }}><strong>Decisions:</strong> {m.decisions}</p>
                  {m.comments && (
                    <p className="muted" style={{ margin: '4px 0' }}><strong>Comments:</strong> {m.comments}</p>
                  )}
                </article>
              ))
            )}
          </section>

          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginBottom: '10px' }}>
              <h3 style={{ margin: 0 }}>Shared Follow-Up Actions</h3>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button className={`btn btn-sm ${actionFilter === 'all' ? 'btn-primary' : ''}`} onClick={() => setActionFilter('all')}>
                  All ({gov.actions.length})
                </button>
                <button className={`btn btn-sm ${actionFilter === 'pending' ? 'btn-primary' : ''}`} onClick={() => setActionFilter('pending')}>
                  Pending ({gov.actions.filter((a) => a.status !== 'done').length})
                </button>
                <button className={`btn btn-sm ${actionFilter === 'done' ? 'btn-primary' : ''}`} onClick={() => setActionFilter('done')}>
                  Completed ({gov.actions.filter((a) => a.status === 'done').length})
                </button>
              </div>
            </div>
            {filteredActions.length === 0 ? (
              <p className="muted">No follow-up actions in this filter.</p>
            ) : (
              filteredActions.map((a) => (
                <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <strong>{a.action_text}</strong>
                    <span className={`badge ${a.status === 'done' ? 'badge-primary' : ''}`}>{a.status}</span>
                  </div>
                  <p className="muted" style={{ margin: '4px 0 0' }}>
                    Responsible: {a.owner_team} {a.due_date ? `• Due: ${a.due_date}` : ''}
                  </p>
                </div>
              ))
            )}
          </section>
        </div>
      </div>
    );
  }

  return null;
}
