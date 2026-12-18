import { useEffect, useState, type FormEvent } from 'react';
import { apiFetch, type UserSession } from '../api';
import { useLanguage } from '../i18n';

interface Props {
  centreSlug: string;
  supportContactInfo: string;
  user?: UserSession | null;
}

interface SubmissionStatusItem {
  id: string;
  title: string;
  submission_type: string;
  contributor_category: string;
  moderation_status: 'pending' | 'approved' | 'rejected' | 'changes_requested';
  created_at: string;
  moderated_at: string | null;
}

const RECENT_IDS_KEY = 'ylc_my_submission_ids';

export function PublicVoiceView({ centreSlug, supportContactInfo, user }: Props) {
  const { t } = useLanguage();
  const isStaff = user?.role === 'staff';
  const [category, setCategory] = useState<'Student' | 'Local Community Member'>('Student');
  const [submissionType, setSubmissionType] = useState<'idea' | 'activity' | 'feedback' | 'space_proposal'>('idea');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [optionalContact, setOptionalContact] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [myStatuses, setMyStatuses] = useState<SubmissionStatusItem[]>([]);

  async function refreshMyStatuses() {
    try {
      const raw = window.localStorage.getItem(RECENT_IDS_KEY);
      const ids = raw ? (JSON.parse(raw) as string[]) : [];
      if (!Array.isArray(ids) || ids.length === 0) return;

      const results = await Promise.all(
        ids.slice(0, 10).map((id) =>
          apiFetch<{ submission: SubmissionStatusItem }>(`/api/public/${centreSlug}/submissions/${encodeURIComponent(id)}/status`)
            .then((r) => r.submission)
            .catch(() => null)
        )
      );
      setMyStatuses(results.filter((x): x is SubmissionStatusItem => x !== null));
    } catch {
      // Ignore storage errors
    }
  }

  useEffect(() => {
    void refreshMyStatuses();
  }, [centreSlug]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (status === 'submitting') return;
    setStatus('submitting');
    setFeedbackMsg('');

    try {
      if (isStaff) {
        const res = await apiFetch<{ id: string }>('/api/admin/ideas', {
          method: 'POST',
          body: JSON.stringify({
            title,
            summary: body,
            submission_type: submissionType,
            stage: 'Approved',
            responsibility_label: user?.teamLabel || 'Centre Facilitation Team',
          }),
        });
        setStatus('success');
        setFeedbackMsg(
          `Published directly to the public Ideas & Tracker board (no staff review required). (Reference: ${res.id})`
        );
        setTitle('');
        setBody('');
        setOptionalContact('');
        return;
      }

      const res = await apiFetch<{ id: string; message: string }>(
        `/api/public/${centreSlug}/submissions`,
        {
          method: 'POST',
          body: JSON.stringify({
            contributor_category: category,
            submission_type: submissionType,
            title,
            body,
            is_anonymous: isAnonymous,
            optional_contact_note: isAnonymous ? undefined : optionalContact || undefined,
          }),
        }
      );
      setStatus('success');
      setFeedbackMsg(`${res.message} (Reference: ${res.id})`);
      try {
        const raw = window.localStorage.getItem(RECENT_IDS_KEY);
        const existing = raw ? (JSON.parse(raw) as string[]) : [];
        const next = [res.id, ...existing.filter((x) => x !== res.id)].slice(0, 10);
        window.localStorage.setItem(RECENT_IDS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      setTitle('');
      setBody('');
      setOptionalContact('');
      void refreshMyStatuses();
    } catch (err) {
      setStatus('error');
      setFeedbackMsg(
        err instanceof Error ? `${err.message} ${t.shareForm.retryHint}` : t.shareForm.retryHint
      );
    }
  }

  return (
    <div className="grid-2">
      <section className="card" aria-labelledby="share-heading">
        <h2 id="share-heading">{t.shareForm.heading}</h2>
        <p className="muted">
          {isStaff
            ? 'Signed in as Staff: items you submit here are published directly to the public Ideas & Tracker board without requiring moderation.'
            : t.shareForm.intro}
        </p>

        {status === 'success' && (
          <div className="alert alert-success" role="status">
            {feedbackMsg}
          </div>
        )}
        {status === 'error' && (
          <div className="alert alert-error" role="alert">
            {feedbackMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="contrib-cat">{t.shareForm.categoryLabel}</label>
            <select
              id="contrib-cat"
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value as 'Student' | 'Local Community Member')}
            >
              <option value="Student">{t.shareForm.student}</option>
              <option value="Local Community Member">{t.shareForm.community}</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="sub-type">{t.shareForm.typeLabel}</label>
            <select
              id="sub-type"
              className="select"
              value={submissionType}
              onChange={(e) =>
                setSubmissionType(e.target.value as 'idea' | 'activity' | 'feedback' | 'space_proposal')
              }
            >
              <option value="idea">{t.shareForm.types.idea}</option>
              <option value="activity">{t.shareForm.types.activity}</option>
              <option value="feedback">{t.shareForm.types.feedback}</option>
              <option value="space_proposal">{t.shareForm.types.space_proposal}</option>
            </select>
          </div>

          <div className="field">
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                style={{ marginTop: '4px', width: '18px', height: '18px' }}
              />
              <span>{t.shareForm.anonymousLabel}</span>
            </label>
          </div>

          {isAnonymous ? (
            <div className="alert alert-info">{t.shareForm.anonymousNotice}</div>
          ) : (
            <div className="field">
              <label htmlFor="opt-contact">Optional follow-up note (only if you want staff to reach out)</label>
              <input
                id="opt-contact"
                className="input"
                type="text"
                maxLength={200}
                value={optionalContact}
                onChange={(e) => setOptionalContact(e.target.value)}
                placeholder="e.g., First name & preferred club day"
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="sub-title">{t.shareForm.titleLabel}</label>
            <input
              id="sub-title"
              className="input"
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Quiet reading corner or Weekend chess club"
            />
          </div>

          <div className="field">
            <label htmlFor="sub-body">{t.shareForm.bodyLabel}</label>
            <textarea
              id="sub-body"
              className="textarea"
              required
              minLength={10}
              maxLength={2000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Describe your idea or feedback clearly. Please avoid naming individuals or sharing private details."
            />
          </div>

          <button className="btn btn-primary" type="submit" disabled={status === 'submitting'}>
            {status === 'submitting'
              ? t.shareForm.submitting
              : isStaff
              ? 'Publish Directly to Ideas & Tracker'
              : t.shareForm.submitButton}
          </button>
        </form>
      </section>

      <aside className="card" aria-labelledby="safety-heading">
        <h3 id="safety-heading">{t.shareForm.privacyHeading}</h3>
        <ul>
          <li>
            <strong>No account required:</strong> You never need to sign in to share an idea.
          </li>
          <li>
            <strong>Self-selected category:</strong> Choosing <em>Student</em> or{' '}
            <em>Local Community Member</em> is only for aggregate participation totals—we do not verify
            identity.
          </li>
          <li>
            <strong>Moderation before display:</strong> All submissions go to trained centre staff first so
            personal or unsafe content is never published.
          </li>
        </ul>
        <div className="alert alert-info" style={{ marginTop: '16px' }}>
          <strong>{t.shareForm.directSupport}</strong>
          <p style={{ margin: '6px 0 0' }}>{supportContactInfo}</p>
        </div>

        {myStatuses.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <h4 style={{ marginBottom: '8px' }}>Your Recent Submissions (This Browser)</h4>
            {myStatuses.map((item) => (
              <div key={item.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <strong>{item.title}</strong>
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
                <p className="muted" style={{ margin: '4px 0 0' }}>
                  Ref: {item.id.slice(0, 12)}
                </p>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
