import { useState, type FormEvent } from 'react';
import { apiFetch } from '../api';

export interface MeetingItem {
  id: string;
  title: string;
  meeting_date: string;
  meeting_type?: string;
  agenda: string;
  discussion_summary: string;
  decisions: string;
  comments?: string;
  is_published: number;
  confidential_notes?: string | null;
}

export interface MeetingActionItem {
  id: string;
  meeting_id: string;
  action_text: string;
  owner_team: string;
  due_date: string | null;
  status: 'open' | 'in_progress' | 'done';
}

export interface CharterVersionItem {
  id: string;
  version_number: number;
  title: string;
  values: string[];
  body: string;
  updated_by_label: string;
  is_current: boolean;
  created_at: string;
}

const MEETING_TYPES = [
  'Monthly Youth Leadership',
  'Activity Planning',
  'Space Review',
  'Special Topic',
] as const;

export function MeetingsManagementPanel({
  meetings,
  actions,
  isStaff,
  onReload,
  onFeedback,
}: {
  meetings: MeetingItem[];
  actions: MeetingActionItem[];
  isStaff: boolean;
  onReload: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [meetingDate, setMeetingDate] = useState('2027-01-15');
  const [meetingType, setMeetingType] = useState<string>(MEETING_TYPES[0]);
  const [agenda, setAgenda] = useState('');
  const [discussion, setDiscussion] = useState('');
  const [decisions, setDecisions] = useState('');
  const [comments, setComments] = useState('');
  const [confidentialNotes, setConfidentialNotes] = useState('');

  const [actionMeetingId, setActionMeetingId] = useState('');
  const [actionText, setActionText] = useState('');
  const [ownerTeam, setOwnerTeam] = useState('Youth Leadership Group');
  const [dueDate, setDueDate] = useState('');
  const [actionFilter, setActionFilter] = useState<'all' | 'pending' | 'done'>('all');

  function startEdit(m: MeetingItem) {
    setEditingId(m.id);
    setTitle(m.title);
    setMeetingDate(m.meeting_date);
    setMeetingType(m.meeting_type || MEETING_TYPES[0]);
    setAgenda(m.agenda);
    setDiscussion(m.discussion_summary);
    setDecisions(m.decisions);
    setComments(m.comments || '');
    setConfidentialNotes(m.confidential_notes || '');
  }

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setMeetingDate('2027-01-15');
    setMeetingType(MEETING_TYPES[0]);
    setAgenda('');
    setDiscussion('');
    setDecisions('');
    setComments('');
    setConfidentialNotes('');
  }

  async function saveMeeting(e: FormEvent) {
    e.preventDefault();
    try {
      const payload = {
        title,
        meeting_date: meetingDate,
        meeting_type: meetingType,
        agenda,
        discussion_summary: discussion,
        decisions,
        comments,
        ...(isStaff && confidentialNotes ? { confidential_notes: confidentialNotes } : {}),
      };

      if (editingId) {
        await apiFetch(`/api/workspace/meetings/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        onFeedback('Meeting record updated.');
      } else {
        await apiFetch('/api/workspace/meetings', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onFeedback(
          isStaff
            ? 'Meeting record saved and published.'
            : 'Meeting draft saved (awaiting staff publish).'
        );
      }
      resetForm();
      await onReload();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to save meeting.', true);
    }
  }

  async function addAction(e: FormEvent) {
    e.preventDefault();
    const targetMeetingId = actionMeetingId || meetings[0]?.id;
    if (!targetMeetingId) {
      onFeedback('Create a meeting first before adding a follow-up action.', true);
      return;
    }
    try {
      await apiFetch(`/api/workspace/meetings/${targetMeetingId}/actions`, {
        method: 'POST',
        body: JSON.stringify({
          action_text: actionText,
          owner_team: ownerTeam,
          due_date: dueDate || undefined,
        }),
      });
      setActionText('');
      setDueDate('');
      onFeedback('Follow-up action added.');
      await onReload();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to add action.', true);
    }
  }

  async function updateActionStatus(id: string, status: 'open' | 'in_progress' | 'done') {
    try {
      await apiFetch(`/api/workspace/actions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      onFeedback(`Action updated to ${status}.`);
      await onReload();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to update action.', true);
    }
  }

  async function togglePublishMeeting(id: string, nextPublished: boolean) {
    try {
      await apiFetch(`/api/admin/meetings/${id}/publish`, {
        method: 'PATCH',
        body: JSON.stringify({ is_published: nextPublished }),
      });
      onFeedback(nextPublished ? 'Meeting published to Noticeboard.' : 'Meeting unpublished.');
      await onReload();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to change publish status.', true);
    }
  }

  const filteredActions = actions.filter((a) => {
    if (actionFilter === 'pending') return a.status !== 'done';
    if (actionFilter === 'done') return a.status === 'done';
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="grid-2">
        <section className="card">
          <h3>{editingId ? 'Edit Meeting Record' : 'Create Meeting Record'}</h3>
          <form onSubmit={saveMeeting}>
            <div className="field">
              <label htmlFor="m-title">Meeting Title</label>
              <input id="m-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="m-date">Meeting Date</label>
                <input id="m-date" type="date" className="input" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="m-type">Meeting Type</label>
                <select id="m-type" className="select" value={meetingType} onChange={(e) => setMeetingType(e.target.value)}>
                  {MEETING_TYPES.map((mt) => (
                    <option key={mt} value={mt}>{mt}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="m-agenda">Meeting Agenda</label>
              <textarea id="m-agenda" className="textarea" value={agenda} onChange={(e) => setAgenda(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="m-disc">Discussion Points</label>
              <textarea id="m-disc" className="textarea" value={discussion} onChange={(e) => setDiscussion(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="m-dec">Decisions Made</label>
              <textarea id="m-dec" className="textarea" value={decisions} onChange={(e) => setDecisions(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="m-comm">Additional Comments</label>
              <input id="m-comm" className="input" value={comments} onChange={(e) => setComments(e.target.value)} />
            </div>
            {isStaff && (
              <div className="field">
                <label htmlFor="m-conf">Confidential Staff Notes (Restricted to Staff Only)</label>
                <textarea
                  id="m-conf"
                  className="textarea"
                  value={confidentialNotes}
                  onChange={(e) => setConfidentialNotes(e.target.value)}
                  placeholder="Safeguarding or internal facilitation notes — never shown publicly or to youth leaders."
                />
              </div>
            )}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" type="submit">
                {editingId ? 'Save Changes' : 'Save Meeting Record'}
              </button>
              {editingId && (
                <button className="btn" type="button" onClick={resetForm}>
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="card">
          <h3>Add Follow-Up Action</h3>
          <form onSubmit={addAction}>
            <div className="field">
              <label htmlFor="act-meet">Meeting</label>
              <select
                id="act-meet"
                className="select"
                value={actionMeetingId || meetings[0]?.id || ''}
                onChange={(e) => setActionMeetingId(e.target.value)}
              >
                {meetings.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({m.meeting_date})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="act-desc">Follow-Up Action</label>
              <input id="act-desc" className="input" value={actionText} onChange={(e) => setActionText(e.target.value)} required />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="act-owner">Responsible Role / Team</label>
                <input id="act-owner" className="input" value={ownerTeam} onChange={(e) => setOwnerTeam(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="act-due">Due Date (Optional)</label>
                <input id="act-due" type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
            </div>
            <button className="btn btn-primary" type="submit">
              Add Follow-Up Action
            </button>
          </form>

          <hr style={{ border: 0, borderTop: '1px solid var(--border)', margin: '18px 0' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginBottom: '10px' }}>
            <h4 style={{ margin: 0 }}>Follow-Up Actions ({actions.length})</h4>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button className={`btn btn-sm ${actionFilter === 'all' ? 'btn-primary' : ''}`} onClick={() => setActionFilter('all')}>
                All
              </button>
              <button className={`btn btn-sm ${actionFilter === 'pending' ? 'btn-primary' : ''}`} onClick={() => setActionFilter('pending')}>
                Pending
              </button>
              <button className={`btn btn-sm ${actionFilter === 'done' ? 'btn-primary' : ''}`} onClick={() => setActionFilter('done')}>
                Completed
              </button>
            </div>
          </div>

          {filteredActions.length === 0 ? (
            <p className="muted">No follow-up actions in this view.</p>
          ) : (
            filteredActions.map((a) => (
              <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div>
                  <strong>{a.action_text}</strong>
                  <div className="muted">
                    {a.owner_team} {a.due_date ? `• Due: ${a.due_date}` : ''}
                  </div>
                </div>
                <select
                  aria-label={`Action status for ${a.action_text}`}
                  className="select"
                  style={{ width: 'auto', minHeight: '36px' }}
                  value={a.status}
                  onChange={(e) => void updateActionStatus(a.id, e.target.value as 'open' | 'in_progress' | 'done')}
                >
                  <option value="open">Pending (Open)</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Completed (Done)</option>
                </select>
              </div>
            ))
          )}
        </section>
      </div>

      <section className="card">
        <h3>Previous &amp; Upcoming Meetings ({meetings.length})</h3>
        {meetings.map((m) => (
          <article key={m.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <div>
                <strong>{m.title}</strong>{' '}
                <span className="badge">{m.meeting_type || 'Monthly Youth Leadership'}</span>{' '}
                <span className={`badge ${m.is_published ? 'badge-primary' : 'badge-accent'}`}>
                  {m.is_published ? 'Published' : 'Draft'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button className="btn btn-sm" onClick={() => startEdit(m)}>
                  Edit
                </button>
                {isStaff && (
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => void togglePublishMeeting(m.id, !m.is_published)}
                  >
                    {m.is_published ? 'Unpublish' : 'Publish to Noticeboard'}
                  </button>
                )}
              </div>
            </div>
            <p className="muted" style={{ margin: '4px 0' }}>Date: {m.meeting_date}</p>
            <p style={{ margin: '4px 0', whiteSpace: 'pre-line' }}><strong>Agenda:</strong> {m.agenda}</p>
            {m.discussion_summary && <p className="muted" style={{ margin: '4px 0' }}><strong>Discussion:</strong> {m.discussion_summary}</p>}
            {m.decisions && <p style={{ margin: '4px 0' }}><strong>Decisions:</strong> {m.decisions}</p>}
            {m.comments && <p className="muted" style={{ margin: '4px 0' }}><strong>Comments:</strong> {m.comments}</p>}
            {isStaff && m.confidential_notes && (
              <div className="alert alert-error" style={{ marginTop: '6px', marginBottom: 0 }}>
                <strong>Confidential Staff Note:</strong> {m.confidential_notes}
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}

export function CharterManagementPanel({
  charter,
  history,
  onReload,
  onFeedback,
}: {
  charter: CharterVersionItem | null;
  history: CharterVersionItem[];
  onReload: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const [title, setTitle] = useState(charter?.title || 'Our Youth Space Charter');
  const [valuesText, setValuesText] = useState(
    (charter?.values || [
      'Respect',
      'Inclusion',
      'Safety',
      'Cleanliness',
      'Shared responsibility',
      'Equal participation',
      "Listening to everyone's ideas",
    ]).join('\n')
  );
  const [body, setBody] = useState(charter?.body || '');

  async function saveCharter(e: FormEvent) {
    e.preventDefault();
    const values = valuesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (values.length === 0) {
      onFeedback('Please include at least one shared value.', true);
      return;
    }
    try {
      const res = await apiFetch<{ version_number: number }>('/api/workspace/charter', {
        method: 'POST',
        body: JSON.stringify({ title, values, body }),
      });
      onFeedback(`Youth Space Charter updated to Version ${res.version_number}!`);
      await onReload();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to save charter.', true);
    }
  }

  return (
    <div className="grid-2">
      <section className="card">
        <h3>Edit Youth Space Charter</h3>
        <p className="muted">
          Staff and authorised Youth Leaders can update the shared charter. Saving creates a new approved version while keeping previous versions in history.
        </p>
        <form onSubmit={saveCharter}>
          <div className="field">
            <label htmlFor="ch-title">Charter Title</label>
            <input id="ch-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="ch-vals">Shared Values (one per line)</label>
            <textarea
              id="ch-vals"
              className="textarea"
              value={valuesText}
              onChange={(e) => setValuesText(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="ch-body">Charter Statement</label>
            <textarea id="ch-body" className="textarea" value={body} onChange={(e) => setBody(e.target.value)} required />
          </div>
          <button className="btn btn-primary" type="submit">
            Save New Charter Version
          </button>
        </form>
      </section>

      <section className="card">
        <h3>Current Charter &amp; Version History</h3>
        {charter && (
          <div className="card" style={{ background: 'var(--primary-soft)', marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
              <span className="badge badge-primary">Version {charter.version_number} (Current)</span>
              <span className="muted">
                Last updated: {new Date(charter.created_at).toLocaleDateString()} • {charter.updated_by_label}
              </span>
            </div>
            <h4 style={{ margin: '8px 0 6px' }}>{charter.title}</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
              {charter.values.map((v) => (
                <span key={v} className="badge badge-accent">{v}</span>
              ))}
            </div>
            <p style={{ margin: 0 }}>{charter.body}</p>
          </div>
        )}

        <h4>Previous Versions ({history.length})</h4>
        {history.map((ver) => (
          <div key={ver.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
            <strong>v{ver.version_number} — {ver.title}</strong>
            <div className="muted">
              {new Date(ver.created_at).toLocaleDateString()} • Updated by {ver.updated_by_label}
            </div>
            <p className="muted" style={{ margin: '4px 0 0' }}>{ver.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
