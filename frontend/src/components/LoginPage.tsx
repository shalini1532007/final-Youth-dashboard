import { useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound, QrCode, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { apiFetch, type UserSession } from '../api';
import { useLanguage } from '../i18n';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface LoginPageProps {
  centreName: string;
  qrUrl: string;
  onLoginSuccess: (user: UserSession) => void;
  onOpenPublicQr: () => void;
}

export function LoginPage({ centreName, qrUrl, onLoginSuccess, onOpenPublicQr }: LoginPageProps) {
  const { t } = useLanguage();
  const [emailOrUser, setEmailOrUser] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function signInWithCredentials(identifier: string, secret: string) {
    setError('');
    setLoading(true);

    try {
      const trimmed = identifier.trim();
      const looksLikeEmail = trimmed.includes('@');

      if (looksLikeEmail && isSupabaseConfigured && supabase) {
        const { data, error: sbError } = await supabase.auth.signInWithPassword({
          email: trimmed,
          password: secret,
        });

        if (sbError) {
          throw new Error(sbError.message);
        }

        const sbUser = data.user;
        if (!sbUser) {
          throw new Error('No user returned from Supabase.');
        }

        const me = await apiFetch<{ user: UserSession | null }>('/api/auth/me');
        if (me.user) {
          onLoginSuccess({ ...me.user, provider: 'supabase' });
          return;
        }

        const rawRole = sbUser.app_metadata?.role;
        const role: 'staff' | 'youth_leader' = rawRole === 'staff' ? 'staff' : 'youth_leader';
        onLoginSuccess({
          userId: sbUser.id,
          centreId: (sbUser.app_metadata?.centre_id as string) || 'centre-main',
          role,
          displayName: (sbUser.user_metadata?.display_name as string) || sbUser.email || 'Signed-in User',
          teamLabel:
            (sbUser.app_metadata?.team_label as string) ||
            (role === 'staff' ? 'Centre Facilitation Team' : 'Youth Leadership Group'),
          provider: 'supabase',
        });
      } else {
        const res = await apiFetch<{ user: UserSession }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username: trimmed, password: secret }),
        });
        onLoginSuccess({ ...res.user, provider: 'local' });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await signInWithCredentials(emailOrUser, password);
  }

  return (
    <div className="grid-2" style={{ maxWidth: '880px', margin: '24px auto', alignItems: 'start' }}>
      <section className="card" aria-labelledby="login-heading">
        <span className="badge badge-primary">
          <ShieldCheck size={14} aria-hidden="true" />
          {isSupabaseConfigured ? 'Supabase Auth + Prototype Demo Sign-In' : 'Prototype Demo Sign-In'}
        </span>

        <h2 id="login-heading" style={{ marginTop: '12px', marginBottom: '4px' }}>
          {t.login.title} {centreName}
        </h2>
        <p className="muted" style={{ marginTop: 0 }}>
          {t.login.subtitle}
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="login-email">{t.login.userOrEmailLabel}</label>
            <input
              id="login-email"
              className="input"
              type="text"
              autoComplete="username"
              value={emailOrUser}
              onChange={(e) => setEmailOrUser(e.target.value)}
              placeholder={isSupabaseConfigured ? 'Email or test username (e.g. staff.demo)' : 'staff.demo or youth.demo'}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">{t.login.passwordLabel}</label>
            <input
              id="login-password"
              className="input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.login.passwordLabel}
              required
            />
          </div>

          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%' }}>
            <KeyRound size={16} aria-hidden="true" />
            {loading ? t.login.signingIn : t.login.signInBtn}
          </button>
        </form>

        <div className="alert alert-info" style={{ marginTop: '16px', marginBottom: 0 }}>
          <strong>Demo Sign-In — Fictional Prototype Test Accounts</strong>
          <p className="muted" style={{ margin: '4px 0 8px' }}>
            Use these fictional accounts to test role-based access (Staff vs Youth Leader):
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={loading}
              onClick={() => void signInWithCredentials('staff.demo', 'StaffDemo2026!')}
            >
              Demo Sign-In: Staff Facilitator
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={loading}
              onClick={() => void signInWithCredentials('youth.demo', 'YouthDemo2026!')}
            >
              Demo Sign-In: Youth Leader
            </button>
          </div>
        </div>
      </section>

      <aside className="card" aria-labelledby="qr-heading" style={{ textAlign: 'center', background: 'var(--surface-alt)' }}>
        <span className="badge badge-accent">
          <QrCode size={14} aria-hidden="true" />
          {t.login.qrBadge}
        </span>
        <h3 id="qr-heading" style={{ marginTop: '10px', marginBottom: '6px' }}>
          {t.login.qrHeading}
        </h3>
        <p className="muted" style={{ marginTop: 0 }}>
          {t.login.qrDesc}
        </p>
        <div
          style={{
            display: 'inline-block',
            padding: '14px',
            background: '#ffffff',
            borderRadius: '12px',
            border: '1px solid var(--border)',
            margin: '8px 0 12px',
          }}
        >
          <QRCodeSVG value={qrUrl} size={176} />
        </div>
        <p className="muted" style={{ fontSize: '0.75rem', wordBreak: 'break-all', margin: '0 0 12px' }}>
          {qrUrl}
        </p>
        <button className="btn btn-primary" type="button" onClick={onOpenPublicQr} style={{ width: '100%' }}>
          {t.login.enterPublicBtn} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </aside>
    </div>
  );
}
