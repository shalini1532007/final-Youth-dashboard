import { useState, type FormEvent } from 'react';
import { apiFetch } from '../api';
import { SpaceIllustration, VISUAL_PRESETS } from './SpaceVisuals';

export interface SpaceProposalItem {
  id: string;
  title: string;
  summary: string;
  contributor_category: string;
  source_role: string;
  stage: 'Suggested' | 'Under Discussion' | 'Approved' | 'In Progress' | 'Done';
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
  comments: Array<{ id: string; author_label: string; body: string; created_at: string }>;
}

const SPACE_CATEGORIES = [
  'Furniture and seating',
  'Art and decoration',
  'Reading and learning areas',
  'Games and recreation areas',
  'Music and creative spaces',
  'General centre improvements',
] as const;

const STAGES = ['Suggested', 'Under Discussion', 'Approved', 'In Progress', 'Done'] as const;

export function SpaceChangeManagerPanel({
  proposals,
  isStaff,
  onReload,
  onFeedback,
}: {
  proposals: SpaceProposalItem[];
  isStaff: boolean;
  onReload: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState<string>(SPACE_CATEGORIES[0]);
  const [reason, setReason] = useState('');
  const [benefit, setBenefit] = useState('');
  const [beforeDesc, setBeforeDesc] = useState('');
  const [afterDesc, setAfterDesc] = useState('');
  const [beforeVisual, setBeforeVisual] = useState('empty_corner');
  const [afterVisual, setAfterVisual] = useState('reading_nook');
  const [team, setTeam] = useState('Space & Environment Team');

  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [decisionInputs, setDecisionInputs] = useState<Record<string, string>>({});

  async function submitProposal(e: FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/api/workspace/space-proposals', {
        method: 'POST',
        body: JSON.stringify({
          title,
          summary,
          space_category: category,
          reason,
          expected_benefit: benefit,
          before_description: beforeDesc,
          after_description: afterDesc,
          before_visual: beforeVisual,
          after_visual: afterVisual,
          responsibility_label: team,
        }),
      });
      setTitle('');
      setSummary('');
      setReason('');
      setBenefit('');
      setBeforeDesc('');
      setAfterDesc('');
      onFeedback('Space-change proposal saved (Suggested — awaiting staff approval before public noticeboard display).');
      await onReload();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to save proposal.', true);
    }
  }

  async function updateProposalStage(sp: SpaceProposalItem, nextStage: string) {
    let completionUpdate: string | undefined;
    if (nextStage === 'Done') {
      const entered = window.prompt('Enter completion update for this centre improvement:', sp.completion_update || '');
      if (!entered || entered.trim().length < 5) {
        onFeedback('A completion update is required before marking a space improvement Done.', true);
        return;
      }
      completionUpdate = entered.trim();
    }

    try {
      await apiFetch(`/api/workspace/space-proposals/${sp.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          stage: nextStage,
          decision_note: decisionInputs[sp.id] || sp.decision_note || undefined,
          completion_update: completionUpdate,
        }),
      });
      onFeedback(`Space proposal moved to ${nextStage}.`);
      await onReload();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to update proposal.', true);
    }
  }

  async function addComment(id: string) {
    const body = (commentInputs[id] || '').trim();
    if (body.length < 2) return;
    try {
      await apiFetch(`/api/workspace/ideas/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body, is_internal: false }),
      });
      setCommentInputs((prev) => ({ ...prev, [id]: '' }));
      onFeedback('Progress comment added.');
      await onReload();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to add comment.', true);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className="card">
        <h3>Propose a Change to the Space</h3>
        <p className="muted">
          Submit space improvements with Before &amp; After descriptions and safe centre-space illustrations (never photos of real young people). Proposals require staff approval before appearing on the Noticeboard.
        </p>
        <form onSubmit={submitProposal}>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="scp-title">Proposal Title</label>
              <input id="scp-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} />
            </div>
            <div className="field">
              <label htmlFor="scp-cat">Change Category</label>
              <select id="scp-cat" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                {SPACE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="scp-sum">Description of Proposed Change</label>
            <textarea id="scp-sum" className="textarea" value={summary} onChange={(e) => setSummary(e.target.value)} required minLength={10} />
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="scp-reason">Reason for Improvement</label>
              <input id="scp-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} required minLength={5} />
            </div>
            <div className="field">
              <label htmlFor="scp-benefit">Expected Benefit</label>
              <input id="scp-benefit" className="input" value={benefit} onChange={(e) => setBenefit(e.target.value)} required minLength={5} />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="scp-before">Current Space Description (Before)</label>
              <input id="scp-before" className="input" value={beforeDesc} onChange={(e) => setBeforeDesc(e.target.value)} required minLength={5} />
            </div>
            <div className="field">
              <label htmlFor="scp-after">Proposed Space Description (After)</label>
              <input id="scp-after" className="input" value={afterDesc} onChange={(e) => setAfterDesc(e.target.value)} required minLength={5} />
            </div>
          </div>

          <div className="grid-3">
            <div className="field">
              <label htmlFor="scp-bvis">Before Sketch</label>
              <select id="scp-bvis" className="select" value={beforeVisual} onChange={(e) => setBeforeVisual(e.target.value)}>
                {VISUAL_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="scp-avis">After Sketch</label>
              <select id="scp-avis" className="select" value={afterVisual} onChange={(e) => setAfterVisual(e.target.value)}>
                {VISUAL_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="scp-team">Responsible Team</label>
              <input id="scp-team" className="input" value={team} onChange={(e) => setTeam(e.target.value)} required />
            </div>
          </div>

          <button className="btn btn-primary" type="submit">
            Submit Space Proposal
          </button>
        </form>
      </section>

      <section className="card">
        <h3>Space-Change Proposals &amp; Before-and-After Comparisons ({proposals.length})</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {proposals.map((sp) => (
            <article key={sp.id} className="card" style={{ background: 'var(--surface-alt)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <span className="badge badge-primary">{sp.stage}</span>
                  {sp.space_category && <span className="badge">{sp.space_category}</span>}
                  <span className="badge">{sp.responsibility_label}</span>
                </div>
                <span className="muted">Submitted: {new Date(sp.created_at).toLocaleDateString()}</span>
              </div>

              <h4 style={{ margin: '4px 0 6px' }}>{sp.title}</h4>
              <p style={{ margin: '0 0 6px' }}>{sp.summary}</p>
              {sp.reason && <p className="muted" style={{ margin: '2px 0' }}><strong>Reason:</strong> {sp.reason}</p>}
              {sp.expected_benefit && <p className="muted" style={{ margin: '2px 0 10px' }}><strong>Expected benefit:</strong> {sp.expected_benefit}</p>}

              <div className="grid-2" style={{ marginBottom: '10px' }}>
                <div className="card">
                  <span className="badge">BEFORE</span>
                  <p style={{ margin: '6px 0' }}>{sp.before_description || 'Not specified yet.'}</p>
                  <SpaceIllustration preset={sp.before_visual || 'empty_corner'} caption={sp.before_description || sp.title} />
                </div>
                <div className="card">
                  <span className={`badge ${sp.stage === 'Done' ? 'badge-primary' : 'badge-accent'}`}>
                    {sp.stage === 'Done' ? 'AFTER (Completed)' : 'AFTER (Proposed)'}
                  </span>
                  <p style={{ margin: '6px 0' }}>{sp.after_description || 'Not specified yet.'}</p>
                  <SpaceIllustration preset={sp.after_visual || 'reading_nook'} caption={sp.after_description || sp.title} />
                </div>
              </div>

              {isStaff ? (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '10px' }}>
                  <input
                    className="input"
                    style={{ flex: '1 1 220px' }}
                    placeholder="Decision / review note..."
                    value={decisionInputs[sp.id] ?? sp.decision_note ?? ''}
                    onChange={(e) => setDecisionInputs((prev) => ({ ...prev, [sp.id]: e.target.value }))}
                  />
                  <select
                    aria-label={`Stage for ${sp.title}`}
                    className="select"
                    style={{ width: 'auto' }}
                    value={sp.stage}
                    onChange={(e) => void updateProposalStage(sp, e.target.value)}
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              ) : (
                (sp.stage === 'Suggested' || sp.stage === 'Under Discussion') && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '10px' }}>
                    <span className="muted">Youth Leader review:</span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        void updateProposalStage(sp, sp.stage === 'Suggested' ? 'Under Discussion' : 'Suggested')
                      }
                    >
                      {sp.stage === 'Suggested' ? 'Move to Under Discussion' : 'Move back to Suggested'}
                    </button>
                  </div>
                )
              )}

              {sp.comments.length > 0 && (
                <div style={{ marginBottom: '8px' }}>
                  <strong className="muted">Progress comments:</strong>
                  {sp.comments.map((c) => (
                    <p key={c.id} className="muted" style={{ margin: '2px 0' }}>
                      • <strong>{c.author_label}:</strong> {c.body}
                    </p>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  className="input"
                  style={{ flex: '1 1 220px', minHeight: '38px' }}
                  placeholder="Add a short progress comment..."
                  value={commentInputs[sp.id] || ''}
                  onChange={(e) => setCommentInputs((prev) => ({ ...prev, [sp.id]: e.target.value }))}
                />
                <button className="btn btn-sm" type="button" onClick={() => void addComment(sp.id)}>
                  Post Comment
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
