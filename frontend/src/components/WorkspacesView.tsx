import { useEffect, useState, type FormEvent } from 'react';
import { apiFetch, type UserSession } from '../api';
import { useLanguage } from '../i18n';
import { LoginPage } from './LoginPage';
import {
  CharterManagementPanel,
  MeetingsManagementPanel,
  type CharterVersionItem,
  type MeetingActionItem,
  type MeetingItem,
} from './CharterAndMeetingsPanel';
import { SpaceChangeManagerPanel, type SpaceProposalItem } from './SpaceChangeManagerPanel';

interface SubmissionRow {
  id: string;
  contributor_category: string;
  submission_type: string;
  title: string;
  body: string;
  is_anonymous: number;
  optional_contact_note: string | null;
  age_group?: string;
  space_category?: string | null;
  reason?: string | null;
  expected_benefit?: string | null;
  before_description?: string | null;
  after_description?: string | null;
  moderation_status: string;
  internal_moderation_note: string | null;
  moderated_at: string | null;
  created_at: string;
}

interface IdeaAdminRow {
  id: string;
  title: string;
  stage: string;
  responsibility_label: string;
  completion_update: string | null;
}

interface ActivityRow {
  id: string;
  title: string;
  kind: 'activity' | 'event' | 'club' | 'peer_learning';
  description: string;
  schedule_text: string;
  event_date: string | null;
  location: string;
  facilitator_team: string;
  is_published: number;
  is_completed: number;
}

interface RotaRow {
  id: string;
  task_title: string;
  area: string;
  schedule_label: string;
  assigned_team: string;
  status: 'open' | 'completed';
}

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  category: 'announcement' | 'meeting' | 'improvement' | 'event';
  is_published: number;
  published_at: string;
}

interface PollRow {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'closed';
  total_votes: number | null;
}

interface WorkspaceOverviewData {
  meetings: MeetingItem[];
  actions: MeetingActionItem[];
  activities: ActivityRow[];
  rota: RotaRow[];
  spaceProposals: SpaceProposalItem[];
  charter: CharterVersionItem | null;
  charterHistory: CharterVersionItem[];
}

type AdminSection =
  | 'moderation'
  | 'activities_clubs'
  | 'rota'
  | 'meetings'
  | 'charter'
  | 'space_changes'
  | 'noticeboard_polls'
  | 'settings';

type LeaderSection = 'meetings' | 'charter' | 'activities_clubs' | 'rota' | 'space_changes';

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
  const [adminTab, setAdminTab] = useState<AdminSection>('moderation');
  const [leaderTab, setLeaderTab] = useState<LeaderSection>('meetings');
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  // Shared workspace state (used by both Youth Leader & Staff Admin)
  const [wsData, setWsData] = useState<WorkspaceOverviewData | null>(null);

  // Staff Admin extra state
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [modFilter, setModFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [modTypeFilter, setModTypeFilter] = useState<'all' | 'idea' | 'activity' | 'feedback' | 'space_proposal'>('all');
  const [modSearch, setModSearch] = useState('');
  const [ideas, setIdeas] = useState<IdeaAdminRow[]>([]);
  const [analytics, setAnalytics] = useState<Record<string, number> | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [polls, setPolls] = useState<PollRow[]>([]);
  const [modNotes, setModNotes] = useState<Record<string, string>>({});

  // Staff direct idea form
  const [staffIdeaTitle, setStaffIdeaTitle] = useState('');
  const [staffIdeaSummary, setStaffIdeaSummary] = useState('');
  const [staffIdeaType, setStaffIdeaType] = useState<'idea' | 'activity' | 'feedback' | 'space_proposal'>('idea');
  const [staffIdeaTeam, setStaffIdeaTeam] = useState('Centre Facilitation Team');

  // Activities & Clubs form
  const [editingActId, setEditingActId] = useState<string | null>(null);
  const [actTitle, setActTitle] = useState('');
  const [actKind, setActKind] = useState<'activity' | 'event' | 'club' | 'peer_learning'>('club');
  const [actDesc, setActDesc] = useState('');
  const [actSchedule, setActSchedule] = useState('');
  const [actDate, setActDate] = useState('');
  const [actLocation, setActLocation] = useState('');
  const [actTeam, setActTeam] = useState('Activities & Clubs Team');

  // Rota form
  const [editingRotaId, setEditingRotaId] = useState<string | null>(null);
  const [rotaTask, setRotaTask] = useState('');
  const [rotaArea, setRotaArea] = useState('');
  const [rotaTiming, setRotaTiming] = useState('');
  const [rotaTeam, setRotaTeam] = useState('');

  // Announcement & Poll forms
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCat, setAnnCat] = useState<'announcement' | 'meeting' | 'improvement' | 'event'>('announcement');
  const [pollTitle, setPollTitle] = useState('');
  const [pollDesc, setPollDesc] = useState('');
  const [pollOpts, setPollOpts] = useState('Option A\nOption B');

  // Centre Settings form
  const [centreTitle, setCentreTitle] = useState(centreName);
  const [centreTagline, setCentreTagline] = useState('');
  const [centreSupport, setCentreSupport] = useState('');

  function notify(text: string, isError = false) {
    setFeedback({ text, isError });
  }

  async function loadWorkspace() {
    if (!user) return;
    try {
      const ws = await apiFetch<WorkspaceOverviewData>('/api/workspace/overview');
      setWsData(ws);

      if (mode === 'admin' && user.role === 'staff') {
        const [subRes, ideaRes, anaRes, annRes, pollRes, ovRes] = await Promise.all([
          apiFetch<{ submissions: SubmissionRow[] }>('/api/admin/submissions'),
          apiFetch<{ ideas: IdeaAdminRow[] }>(`/api/public/${centreSlug}/ideas`),
          apiFetch<{ submissionStats: Record<string, number> }>('/api/admin/analytics'),
          apiFetch<{ announcements: AnnouncementRow[] }>('/api/admin/announcements'),
          apiFetch<{ polls: PollRow[] }>(`/api/public/${centreSlug}/polls`),
          apiFetch<{ centre: { name: string; tagline: string; support_contact_info: string } }>(
            `/api/public/${centreSlug}/overview`
          ),
        ]);
        setSubmissions(subRes.submissions);
        setIdeas(ideaRes.ideas);
        setAnalytics(anaRes.submissionStats);
        setAnnouncements(annRes.announcements);
        setPolls(pollRes.polls);
        setCentreTitle(ovRes.centre.name);
        setCentreTagline(ovRes.centre.tagline);
        setCentreSupport(ovRes.centre.support_contact_info);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load workspace data.', true);
    }
  }

  useEffect(() => {
    void loadWorkspace();
  }, [user, mode]);

  async function moderate(id: string, action: 'approve' | 'reject' | 'request_changes') {
    try {
      await apiFetch(`/api/admin/submissions/${id}/moderate`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          ...(action === 'approve' ? { initial_stage: 'Approved' } : {}),
          internal_moderation_note: modNotes[id] || undefined,
        }),
      });
      notify(
        action === 'approve'
          ? 'Idea Accepted Successfully'
          : action === 'reject'
          ? 'Idea Rejected'
          : 'Changes requested.'
      );
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Moderation failed.', true);
    }
  }

  async function advanceStage(ideaId: string, toStage: string) {
    const completion =
      toStage === 'Done'
        ? (window.prompt('Enter required completion update before marking Done:') ?? '')
        : undefined;
    if (toStage === 'Done' && (!completion || completion.trim().length < 5)) {
      notify('Completion update is required to mark an idea Done.', true);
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
      notify(`Idea moved to ${toStage}.`);
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Stage update failed.', true);
    }
  }

  async function addStaffIdea(e: FormEvent) {
    e.preventDefault();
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
      notify('Added directly to the Ideas & Tracker board!');
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add item to tracker.', true);
    }
  }

  async function saveActivity(e: FormEvent) {
    e.preventDefault();
    try {
      if (editingActId) {
        const endpoint =
          user?.role === 'staff'
            ? `/api/admin/activities/${editingActId}`
            : `/api/workspace/activities/${editingActId}`;
        await apiFetch(endpoint, {
          method: 'PATCH',
          body: JSON.stringify({
            title: actTitle,
            ...(user?.role === 'staff' ? { kind: actKind } : {}),
            description: actDesc,
            schedule_text: actSchedule,
            event_date: actDate || null,
            location: actLocation,
            facilitator_team: actTeam,
          }),
        });
        notify('Activity / club updated.');
      } else {
        await apiFetch('/api/workspace/activities', {
          method: 'POST',
          body: JSON.stringify({
            title: actTitle,
            kind: actKind,
            description: actDesc,
            schedule_text: actSchedule,
            event_date: actDate || undefined,
            location: actLocation,
            facilitator_team: actTeam,
          }),
        });
        notify(
          user?.role === 'staff'
            ? 'Activity / club created and published.'
            : 'Activity / club draft proposed (awaiting staff publish).'
        );
      }
      setEditingActId(null);
      setActTitle('');
      setActDesc('');
      setActSchedule('');
      setActDate('');
      setActLocation('');
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save activity/club.', true);
    }
  }

  async function toggleActivityFlag(id: string, field: 'is_published' | 'is_completed', value: boolean) {
    try {
      await apiFetch(`/api/admin/activities/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: value }),
      });
      notify('Activity updated.');
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update activity.', true);
    }
  }

  async function deleteActivity(id: string, title: string) {
    if (!window.confirm(`Remove "${title}"? This action cannot be undone.`)) return;
    try {
      await apiFetch(`/api/admin/activities/${id}`, { method: 'DELETE' });
      notify('Activity / club removed.');
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to remove activity.', true);
    }
  }

  async function saveRota(e: FormEvent) {
    e.preventDefault();
    try {
      if (editingRotaId) {
        await apiFetch(`/api/admin/rota/${editingRotaId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            task_title: rotaTask,
            area: rotaArea,
            schedule_label: rotaTiming,
            assigned_team: rotaTeam,
          }),
        });
        notify('Rota duty updated.');
      } else {
        await apiFetch('/api/admin/rota', {
          method: 'POST',
          body: JSON.stringify({
            task_title: rotaTask,
            area: rotaArea,
            schedule_label: rotaTiming,
            assigned_team: rotaTeam,
          }),
        });
        notify('Shared-responsibility task added.');
      }
      setEditingRotaId(null);
      setRotaTask('');
      setRotaArea('');
      setRotaTiming('');
      setRotaTeam('');
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save rota task.', true);
    }
  }

  async function toggleRota(id: string, current: string) {
    try {
      await apiFetch(`/api/workspace/rota/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: current === 'completed' ? 'open' : 'completed' }),
      });
      notify('Rota status updated.');
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update rota status.', true);
    }
  }

  async function deleteRota(id: string, title: string) {
    if (!window.confirm(`Remove rota task "${title}"?`)) return;
    try {
      await apiFetch(`/api/admin/rota/${id}`, { method: 'DELETE' });
      notify('Rota duty removed.');
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to remove rota task.', true);
    }
  }

  async function saveAnnouncement(e: FormEvent) {
    e.preventDefault();
    try {
      if (editingAnnId) {
        await apiFetch(`/api/admin/announcements/${editingAnnId}`, {
          method: 'PATCH',
          body: JSON.stringify({ title: annTitle, body: annBody, category: annCat }),
        });
        notify('Noticeboard announcement updated.');
      } else {
        await apiFetch('/api/admin/announcements', {
          method: 'POST',
          body: JSON.stringify({ title: annTitle, body: annBody, category: annCat }),
        });
        notify('Announcement published to Digital Noticeboard!');
      }
      setEditingAnnId(null);
      setAnnTitle('');
      setAnnBody('');
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save announcement.', true);
    }
  }

  async function deleteAnnouncement(id: string, title: string) {
    if (!window.confirm(`Remove announcement "${title}" from the noticeboard?`)) return;
    try {
      await apiFetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
      notify('Announcement removed.');
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to remove announcement.', true);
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
      notify('Community poll created!');
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create poll.', true);
    }
  }

  async function togglePollStatus(id: string, current: 'open' | 'closed') {
    try {
      await apiFetch(`/api/admin/polls/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: current === 'open' ? 'closed' : 'open' }),
      });
      notify(`Poll ${current === 'open' ? 'closed' : 'reopened'}.`);
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update poll.', true);
    }
  }

  async function saveCentreSettings(e: FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/centre', {
        method: 'PATCH',
        body: JSON.stringify({
          name: centreTitle,
          tagline: centreTagline,
          support_contact_info: centreSupport,
        }),
      });
      notify('Centre settings saved!');
      await loadWorkspace();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save centre settings.', true);
    }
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
      <div className="alert alert-error" role="alert">
        Signed in as <strong>{user.displayName}</strong> ({user.role}). Staff Facilitator permissions are
        required for Moderation &amp; Admin tools.
      </div>
    );
  }

  const activitiesSection = (isStaff: boolean) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <section className="card">
        <h3>{editingActId ? 'Edit Activity / Club' : 'Add Activity, Club, Event, or Peer-Learning Session'}</h3>
        <form onSubmit={saveActivity}>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="act-title">Title</label>
              <input id="act-title" className="input" value={actTitle} onChange={(e) => setActTitle(e.target.value)} required minLength={3} />
            </div>
            <div className="field">
              <label htmlFor="act-kind">Category</label>
              <select
                id="act-kind"
                className="select"
                value={actKind}
                disabled={Boolean(editingActId && !isStaff)}
                onChange={(e) => setActKind(e.target.value as ActivityRow['kind'])}
              >
                <option value="club">Club (Art, Reading, Games, Music, Conversation)</option>
                <option value="activity">Centre Activity</option>
                <option value="event">Event</option>
                <option value="peer_learning">Peer-Learning Session</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="act-desc">Description</label>
            <textarea id="act-desc" className="textarea" value={actDesc} onChange={(e) => setActDesc(e.target.value)} required minLength={5} />
          </div>
          <div className="grid-3">
            <div className="field">
              <label htmlFor="act-sched">Schedule</label>
              <input id="act-sched" className="input" value={actSchedule} onChange={(e) => setActSchedule(e.target.value)} placeholder="e.g. Every Tuesday 4:00 PM" required />
            </div>
            <div className="field">
              <label htmlFor="act-date">Date (Optional)</label>
              <input id="act-date" type="date" className="input" value={actDate} onChange={(e) => setActDate(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="act-loc">Location</label>
              <input id="act-loc" className="input" value={actLocation} onChange={(e) => setActLocation(e.target.value)} placeholder="e.g. Creative Room" required />
            </div>
          </div>
          <div className="field">
            <label htmlFor="act-team">Facilitating Team / Role</label>
            <input id="act-team" className="input" value={actTeam} onChange={(e) => setActTeam(e.target.value)} required />
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" type="submit">
              {editingActId ? 'Save Changes' : isStaff ? 'Create & Publish' : 'Propose Activity / Club'}
            </button>
            {editingActId && (
              <button
                className="btn"
                type="button"
                onClick={() => {
                  setEditingActId(null);
                  setActTitle('');
                  setActDesc('');
                  setActSchedule('');
                  setActDate('');
                  setActLocation('');
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <h3>Activities, Events, Clubs &amp; Peer-Learning Sessions ({wsData?.activities.length ?? 0})</h3>
        {wsData?.activities.map((a) => (
          <div key={a.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <div>
                <strong>{a.title}</strong> <span className="badge">{a.kind}</span>{' '}
                <span className={`badge ${a.is_published ? 'badge-primary' : 'badge-accent'}`}>
                  {a.is_published ? 'Published' : 'Draft'}
                </span>{' '}
                {a.is_completed === 1 && <span className="badge badge-primary">Completed</span>}
                <div className="muted">
                  {a.schedule_text} • {a.location} • {a.facilitator_team}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    setEditingActId(a.id);
                    setActTitle(a.title);
                    setActKind(a.kind);
                    setActDesc(a.description);
                    setActSchedule(a.schedule_text);
                    setActDate(a.event_date || '');
                    setActLocation(a.location);
                    setActTeam(a.facilitator_team);
                  }}
                >
                  Edit
                </button>
                {isStaff && (
                  <>
                    <button
                      className="btn btn-sm"
                      onClick={() => void toggleActivityFlag(a.id, 'is_published', !a.is_published)}
                    >
                      {a.is_published ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => void toggleActivityFlag(a.id, 'is_completed', !a.is_completed)}
                    >
                      {a.is_completed ? 'Mark Active' : 'Mark Completed'}
                    </button>
                    <button
                      className="btn btn-sm"
                      style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
                      onClick={() => void deleteActivity(a.id, a.title)}
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );

  const rotaSection = (isStaff: boolean) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {isStaff && (
        <section className="card">
          <h3>{editingRotaId ? 'Edit Shared-Responsibility Task' : 'Add Shared-Responsibility Task'}</h3>
          <form onSubmit={saveRota}>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="r-task">Duty / Task</label>
                <input id="r-task" className="input" value={rotaTask} onChange={(e) => setRotaTask(e.target.value)} required minLength={3} />
              </div>
              <div className="field">
                <label htmlFor="r-area">Area</label>
                <input id="r-area" className="input" value={rotaArea} onChange={(e) => setRotaArea(e.target.value)} placeholder="e.g. Main Hall" required />
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="r-time">Timing / Schedule</label>
                <input id="r-time" className="input" value={rotaTiming} onChange={(e) => setRotaTiming(e.target.value)} placeholder="e.g. Tue & Thu, 3:45 PM" required />
              </div>
              <div className="field">
                <label htmlFor="r-team">Assigned Team / Role</label>
                <input id="r-team" className="input" value={rotaTeam} onChange={(e) => setRotaTeam(e.target.value)} placeholder="e.g. Welcome & Setup Team" required />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-primary" type="submit">
                {editingRotaId ? 'Save Rota Changes' : 'Add Rota Task'}
              </button>
              {editingRotaId && (
                <button className="btn" type="button" onClick={() => setEditingRotaId(null)}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      <section className="card">
        <h3>Shared-Responsibility Rota ({wsData?.rota.length ?? 0})</h3>
        {wsData?.rota.map((r) => (
          <div key={r.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div>
              <strong>{r.task_title}</strong>{' '}
              <span className={`badge ${r.status === 'completed' ? 'badge-primary' : ''}`}>
                {r.status === 'completed' ? 'Completed' : 'Open'}
              </span>
              <div className="muted">
                {r.area} • {r.schedule_label} • {r.assigned_team}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button className="btn btn-sm" onClick={() => void toggleRota(r.id, r.status)}>
                {r.status === 'completed' ? 'Reopen' : 'Mark Complete'}
              </button>
              {isStaff && (
                <>
                  <button
                    className="btn btn-sm"
                    onClick={() => {
                      setEditingRotaId(r.id);
                      setRotaTask(r.task_title);
                      setRotaArea(r.area);
                      setRotaTiming(r.schedule_label);
                      setRotaTeam(r.assigned_team);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-sm"
                    style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
                    onClick={() => void deleteRota(r.id, r.task_title)}
                  >
                    Remove
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {feedback && (
        <div className={`alert ${feedback.isError ? 'alert-error' : 'alert-success'}`} role="status">
          {feedback.text}
        </div>
      )}

      {mode === 'admin' && user.role === 'staff' ? (
        <>
          <div className="card" style={{ padding: '10px 12px' }}>
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto' }} role="tablist" aria-label="Staff Admin Sections">
              {(
                [
                  { id: 'moderation', label: 'Moderation & Tracker' },
                  { id: 'activities_clubs', label: 'Activities & Clubs' },
                  { id: 'rota', label: 'Shared Rota' },
                  { id: 'meetings', label: 'Meetings' },
                  { id: 'charter', label: 'Youth Space Charter' },
                  { id: 'space_changes', label: 'Space Proposals' },
                  { id: 'noticeboard_polls', label: 'Noticeboard & Polls' },
                  { id: 'settings', label: 'Centre Settings' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  role="tab"
                  aria-selected={adminTab === item.id}
                  className={`btn btn-sm ${adminTab === item.id ? 'btn-primary' : ''}`}
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={() => setAdminTab(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {adminTab === 'moderation' && (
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                  <h3 style={{ margin: 0 }}>{t.admin.moderationQueue}</h3>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      className={`btn btn-sm ${modFilter === 'pending' ? 'btn-primary' : ''}`}
                      onClick={() => setModFilter('pending')}
                    >
                      Pending ({submissions.filter((s) => s.moderation_status === 'pending').length})
                    </button>
                    <button
                      className={`btn btn-sm ${modFilter === 'approved' ? 'btn-primary' : ''}`}
                      onClick={() => setModFilter('approved')}
                    >
                      Accepted ({submissions.filter((s) => s.moderation_status === 'approved').length})
                    </button>
                    <button
                      className={`btn btn-sm ${modFilter === 'rejected' ? 'btn-primary' : ''}`}
                      onClick={() => setModFilter('rejected')}
                    >
                      Rejected ({submissions.filter((s) => s.moderation_status === 'rejected').length})
                    </button>
                    <button
                      className={`btn btn-sm ${modFilter === 'all' ? 'btn-primary' : ''}`}
                      onClick={() => setModFilter('all')}
                    >
                      All Submissions ({submissions.length})
                    </button>
                  </div>
                </div>

                <div className="grid-2" style={{ marginBottom: '12px' }}>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label htmlFor="mod-search">Search submissions</label>
                    <input
                      id="mod-search"
                      className="input"
                      placeholder="Search by title, description, or category..."
                      value={modSearch}
                      onChange={(e) => setModSearch(e.target.value)}
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label htmlFor="mod-type-filter">Filter by submission type</label>
                    <select
                      id="mod-type-filter"
                      className="select"
                      value={modTypeFilter}
                      onChange={(e) => setModTypeFilter(e.target.value as typeof modTypeFilter)}
                    >
                      <option value="all">All Types</option>
                      <option value="idea">Ideas</option>
                      <option value="activity">Activity Proposals</option>
                      <option value="feedback">Feedback &amp; Suggestions</option>
                      <option value="space_proposal">Space-Change Proposals</option>
                    </select>
                  </div>
                </div>

                {submissions
                  .filter((s) => {
                    if (modFilter !== 'all' && s.moderation_status !== modFilter) return false;
                    if (modTypeFilter !== 'all' && s.submission_type !== modTypeFilter) return false;
                    const q = modSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      s.title.toLowerCase().includes(q) ||
                      s.body.toLowerCase().includes(q) ||
                      s.contributor_category.toLowerCase().includes(q) ||
                      s.submission_type.toLowerCase().includes(q)
                    );
                  })
                  .map((s) => (
                    <div key={s.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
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
                              : s.moderation_status === 'pending'
                              ? 'Pending'
                              : s.moderation_status}
                          </span>
                          <span className="badge">{s.contributor_category}</span>
                          <span className="badge">{s.submission_type}</span>
                          <span className="badge">{s.is_anonymous ? 'Anonymous' : 'Named/Contactable'}</span>
                          {s.age_group && s.age_group !== 'Prefer not to say' && (
                            <span className="badge">{s.age_group}</span>
                          )}
                        </div>
                        <span className="muted">
                          Submitted {new Date(s.created_at).toLocaleDateString()}
                          {s.moderated_at ? ` • Decided ${new Date(s.moderated_at).toLocaleDateString()}` : ''}
                        </span>
                      </div>
                      <h4 style={{ margin: '8px 0 4px' }}>{s.title}</h4>
                      <p style={{ margin: '0 0 8px' }}>{s.body}</p>
                      {!s.is_anonymous && s.optional_contact_note && (
                        <p className="muted" style={{ margin: '0 0 8px' }}>
                          <strong>Follow-up note:</strong> {s.optional_contact_note}
                        </p>
                      )}
                      {s.submission_type === 'space_proposal' && (s.space_category || s.before_description || s.after_description) && (
                        <div className="alert alert-info" style={{ marginBottom: '8px' }}>
                          {s.space_category && <div><strong>Space category:</strong> {s.space_category}</div>}
                          {s.reason && <div><strong>Reason:</strong> {s.reason}</div>}
                          {s.expected_benefit && <div><strong>Expected benefit:</strong> {s.expected_benefit}</div>}
                          {s.before_description && <div><strong>Before:</strong> {s.before_description}</div>}
                          {s.after_description && <div><strong>After:</strong> {s.after_description}</div>}
                        </div>
                      )}
                      <div className="field">
                        <input
                          className="input"
                          placeholder="Internal moderation note (never shown publicly)"
                          value={modNotes[s.id] ?? s.internal_moderation_note ?? ''}
                          onChange={(e) => setModNotes((prev) => ({ ...prev, [s.id]: e.target.value }))}
                        />
                      </div>
                      {s.moderation_status === 'pending' && (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            className="btn btn-sm"
                            style={{ background: '#15803d', borderColor: '#15803d', color: '#ffffff', minWidth: '110px' }}
                            onClick={() => void moderate(s.id, 'approve')}
                          >
                            ACCEPT
                          </button>
                          <button
                            className="btn btn-sm"
                            style={{ background: '#b91c1c', borderColor: '#b91c1c', color: '#ffffff', minWidth: '110px' }}
                            onClick={() => void moderate(s.id, 'reject')}
                          >
                            REJECT
                          </button>
                          <button className="btn btn-sm" onClick={() => void moderate(s.id, 'request_changes')}>
                            {t.admin.requestChangesBtn}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                {submissions.filter((s) => {
                  if (modFilter !== 'all' && s.moderation_status !== modFilter) return false;
                  if (modTypeFilter !== 'all' && s.submission_type !== modTypeFilter) return false;
                  const q = modSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    s.title.toLowerCase().includes(q) ||
                    s.body.toLowerCase().includes(q) ||
                    s.contributor_category.toLowerCase().includes(q) ||
                    s.submission_type.toLowerCase().includes(q)
                  );
                }).length === 0 && (
                  <p className="muted">No submissions match this filter.</p>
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
            </>
          )}

          {adminTab === 'activities_clubs' && activitiesSection(true)}
          {adminTab === 'rota' && rotaSection(true)}

          {adminTab === 'meetings' && wsData && (
            <MeetingsManagementPanel
              meetings={wsData.meetings}
              actions={wsData.actions}
              isStaff={true}
              onReload={loadWorkspace}
              onFeedback={notify}
            />
          )}

          {adminTab === 'charter' && wsData && (
            <CharterManagementPanel
              charter={wsData.charter}
              history={wsData.charterHistory}
              onReload={loadWorkspace}
              onFeedback={notify}
            />
          )}

          {adminTab === 'space_changes' && wsData && (
            <SpaceChangeManagerPanel
              proposals={wsData.spaceProposals}
              isStaff={true}
              onReload={loadWorkspace}
              onFeedback={notify}
            />
          )}

          {adminTab === 'noticeboard_polls' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="grid-2">
                <section className="card">
                  <h3>{editingAnnId ? 'Edit Noticeboard Announcement' : 'Publish Noticeboard Announcement'}</h3>
                  <form onSubmit={saveAnnouncement}>
                    <div className="field">
                      <label htmlFor="ann-title">Title</label>
                      <input id="ann-title" className="input" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} required />
                    </div>
                    <div className="field">
                      <label htmlFor="ann-cat">Category</label>
                      <select id="ann-cat" className="select" value={annCat} onChange={(e) => setAnnCat(e.target.value as AnnouncementRow['category'])}>
                        <option value="announcement">Announcement</option>
                        <option value="event">Event</option>
                        <option value="meeting">Meeting</option>
                        <option value="improvement">Improvement</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="ann-body">Message</label>
                      <textarea id="ann-body" className="textarea" value={annBody} onChange={(e) => setAnnBody(e.target.value)} required />
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-primary" type="submit">
                        {editingAnnId ? 'Save Announcement' : 'Publish Live'}
                      </button>
                      {editingAnnId && (
                        <button className="btn" type="button" onClick={() => setEditingAnnId(null)}>
                          Cancel
                        </button>
                      )}
                    </div>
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

              <div className="grid-2">
                <section className="card">
                  <h3>Published Announcements ({announcements.length})</h3>
                  {announcements.map((a) => (
                    <div key={a.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                        <strong>{a.title}</strong>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="btn btn-sm"
                            onClick={() => {
                              setEditingAnnId(a.id);
                              setAnnTitle(a.title);
                              setAnnBody(a.body);
                              setAnnCat(a.category);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-sm"
                            style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
                            onClick={() => void deleteAnnouncement(a.id, a.title)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                      <p className="muted" style={{ margin: '4px 0 0' }}>{a.body}</p>
                    </div>
                  ))}
                </section>

                <section className="card">
                  <h3>Manage Polls ({polls.length})</h3>
                  {polls.map((p) => (
                    <div key={p.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div>
                        <strong>{p.title}</strong>
                        <div className="muted">Status: {p.status} • Votes: {p.total_votes ?? 0}</div>
                      </div>
                      <button className="btn btn-sm" onClick={() => void togglePollStatus(p.id, p.status)}>
                        {p.status === 'open' ? 'Close Poll' : 'Reopen'}
                      </button>
                    </div>
                  ))}
                </section>
              </div>
            </div>
          )}

          {adminTab === 'settings' && (
            <section className="card" style={{ maxWidth: '640px' }}>
              <h3>Centre Configuration</h3>
              <p className="muted">
                Update centre branding and support contact guidance without editing source code.
              </p>
              <form onSubmit={saveCentreSettings}>
                <div className="field">
                  <label htmlFor="c-name">Centre Name</label>
                  <input id="c-name" className="input" value={centreTitle} onChange={(e) => setCentreTitle(e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="c-tag">Tagline</label>
                  <input id="c-tag" className="input" value={centreTagline} onChange={(e) => setCentreTagline(e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="c-sup">Direct Support &amp; Safeguarding Guidance</label>
                  <textarea id="c-sup" className="textarea" value={centreSupport} onChange={(e) => setCentreSupport(e.target.value)} required />
                </div>
                <button className="btn btn-primary" type="submit">
                  Save Centre Settings
                </button>
              </form>
            </section>
          )}
        </>
      ) : (
        wsData && (
          <>
            <div className="card" style={{ padding: '10px 12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                <div>
                  <h2 style={{ margin: 0 }}>Youth Leadership Workspace</h2>
                  <p className="muted" style={{ margin: 0 }}>
                    Coordinate meetings, follow-up actions, the Youth Space Charter, clubs, rota duties, and space-change proposals.
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto' }} role="tablist" aria-label="Youth Leader Workspace Sections">
                {(
                  [
                    { id: 'meetings', label: 'Meetings & Actions' },
                    { id: 'charter', label: 'Youth Space Charter' },
                    { id: 'activities_clubs', label: 'Activities & Clubs' },
                    { id: 'rota', label: 'Shared Rota' },
                    { id: 'space_changes', label: 'Change the Space' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    role="tab"
                    aria-selected={leaderTab === item.id}
                    className={`btn btn-sm ${leaderTab === item.id ? 'btn-primary' : ''}`}
                    style={{ whiteSpace: 'nowrap' }}
                    onClick={() => setLeaderTab(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {leaderTab === 'meetings' && (
              <MeetingsManagementPanel
                meetings={wsData.meetings}
                actions={wsData.actions}
                isStaff={false}
                onReload={loadWorkspace}
                onFeedback={notify}
              />
            )}

            {leaderTab === 'charter' && (
              <CharterManagementPanel
                charter={wsData.charter}
                history={wsData.charterHistory}
                onReload={loadWorkspace}
                onFeedback={notify}
              />
            )}

            {leaderTab === 'activities_clubs' && activitiesSection(false)}
            {leaderTab === 'rota' && rotaSection(false)}

            {leaderTab === 'space_changes' && (
              <SpaceChangeManagerPanel
                proposals={wsData.spaceProposals}
                isStaff={false}
                onReload={loadWorkspace}
                onFeedback={notify}
              />
            )}
          </>
        )
      )}
    </div>
  );
}
