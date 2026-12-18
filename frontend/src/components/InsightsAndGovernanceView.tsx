import { useEffect, useState } from 'react';
import { apiFetch } from '../api';

interface InsightsData {
  impact: {
    total_approved_ideas: number;
    completed_ideas: number;
    completion_rate_percent: number;
    total_votes: number;
    stage_counts: Record<string, number>;
  };
  monthly_report: {
    category_totals: Array<{ category: string; count: number | string; note: string }>;
    recent_meeting_actions: Array<{ action_text: string; owner_team: string; status: string }>;
  };
  achievement_board: Array<{ team_name: string; ideas_supported: number; ideas_completed: number }>;
  roadmap: Array<{ id: string; title: string; stage: string; responsibility_label: string }>;
}

interface GovernanceData {
  meetings: Array<{
    id: string;
    title: string;
    meeting_date: string;
    agenda: string;
    discussion_summary: string;
    decisions: string;
  }>;
  actions: Array<{
    id: string;
    action_text: string;
    owner_team: string;
    due_date: string | null;
    status: string;
  }>;
  charter: {
    version_number: number;
    title: string;
    values: string[];
    body: string;
  } | null;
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
              <div className="stat-value">{insights.impact.total_approved_ideas}</div>
              <div className="muted">Approved Ideas Tracked</div>
            </div>
            <div className="card">
              <div className="stat-value">{insights.impact.completed_ideas}</div>
              <div className="muted">Completed ({insights.impact.completion_rate_percent}%)</div>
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
              Self-selected contributor categories (not verified identity). Small groups (&lt;3) are suppressed.
            </p>
            {insights.monthly_report.category_totals.map((c) => (
              <div key={c.category} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <strong>{c.category}:</strong> {c.count} submissions
              </div>
            ))}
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
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {gov.charter && (
          <section className="card">
            <span className="badge badge-primary">Version {gov.charter.version_number}</span>
            <h2 style={{ marginTop: '8px' }}>{gov.charter.title}</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
              {gov.charter.values.map((v) => (
                <span key={v} className="badge badge-accent">{v}</span>
              ))}
            </div>
            <p>{gov.charter.body}</p>
          </section>
        )}

        <div className="grid-2">
          <section className="card">
            <h3>Youth Leadership Group Meetings</h3>
            {gov.meetings.map((m) => (
              <article key={m.id} style={{ paddingBottom: '12px', marginBottom: '12px', borderBottom: '1px solid var(--border)' }}>
                <h4 style={{ margin: '0 0 4px' }}>{m.title}</h4>
                <p className="muted" style={{ margin: '0 0 6px' }}>Date: {m.meeting_date}</p>
                <p style={{ margin: '4px 0' }}><strong>Decisions:</strong> {m.decisions}</p>
                <p className="muted" style={{ margin: '4px 0' }}>{m.discussion_summary}</p>
              </article>
            ))}
          </section>

          <section className="card">
            <h3>Shared Follow-Up Actions</h3>
            {gov.actions.map((a) => (
              <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <strong>{a.action_text}</strong>
                  <span className="badge">{a.status}</span>
                </div>
                <p className="muted" style={{ margin: '4px 0 0' }}>
                  Owner: {a.owner_team} {a.due_date ? `• Due: ${a.due_date}` : ''}
                </p>
              </div>
            ))}
          </section>
        </div>
      </div>
    );
  }

  return null;
}
