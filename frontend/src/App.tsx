import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  Home,
  KeyRound,
  Lightbulb,
  LogOut,
  MessageSquarePlus,
  ShieldCheck,
  Users,
  Vote,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { apiFetch, type UserSession } from './api';
import { LANGUAGE_OPTIONS, useLanguage, type LanguageCode } from './i18n';
import { supabase } from './lib/supabase';
import { LoginPage } from './components/LoginPage';
import { PublicVoiceView } from './components/PublicVoiceView';
import { IdeasAndPollsView } from './components/IdeasAndPollsView';
import { SpaceAndNoticeboardView } from './components/SpaceAndNoticeboardView';
import { InsightsAndGovernanceView } from './components/InsightsAndGovernanceView';
import { WorkspacesView } from './components/WorkspacesView';

type TabId =
  | 'login'
  | 'home'
  | 'share'
  | 'ideas'
  | 'polls'
  | 'space'
  | 'noticeboard'
  | 'insights'
  | 'leadership'
  | 'workspace'
  | 'admin';

interface OverviewData {
  centre: { id: string; slug: string; name: string; tagline: string; support_contact_info: string };
  announcements: Array<{ id: string; title: string; body: string; category: string; published_at: string }>;
  charter: { title: string; values: string[]; body: string } | null;
  counts: { approved_ideas: number; completed_ideas: number; active_programs: number };
}

export function App() {
  const { lang, setLang, t } = useLanguage();
  const params = new URLSearchParams(window.location.search);
  const centreSlug = params.get('centre') || 'thriving-centre';
  const paramTab = params.get('tab') as TabId | null;
  const publicTabs: TabId[] = [
    'home',
    'share',
    'ideas',
    'polls',
    'space',
    'noticeboard',
    'insights',
    'leadership',
  ];
  const startsInPublicMode = Boolean(paramTab && publicTabs.includes(paramTab));

  const [tab, setTab] = useState<TabId>(paramTab || 'login');
  const [publicMode, setPublicMode] = useState<boolean>(startsInPublicMode);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [user, setUser] = useState<UserSession | null>(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    Promise.all([
      apiFetch<OverviewData>(`/api/public/${centreSlug}/overview`),
      apiFetch<{ user: UserSession | null }>('/api/auth/me'),
    ])
      .then(([ov, auth]) => {
        if (ov && ov.centre && ov.counts) {
          setOverview(ov);
        }
        if (auth && 'user' in auth) {
          setUser(auth.user);
        }
        if (auth?.user && !params.get('tab')) {
          setTab(auth.user.role === 'staff' ? 'admin' : 'workspace');
        }
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Unable to load centre data.');
      });
  }, [centreSlug]);

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setPublicMode(false);
    setTab('login');
  }

  function handleLoginSuccess(loggedInUser: UserSession) {
    setUser(loggedInUser);
    setPublicMode(false);
    setTab(loggedInUser.role === 'staff' ? 'admin' : 'workspace');
  }

  function handleEnterPublic() {
    setPublicMode(true);
    setTab('home');
  }

  const qrUrl = `${window.location.origin}/?centre=${encodeURIComponent(centreSlug)}&tab=share`;
  const hasDashboardAccess = Boolean(user || publicMode);

  const navItems: Array<{ id: TabId; label: string; icon: typeof Home }> = hasDashboardAccess
    ? [
        { id: 'home', label: t.nav.home, icon: Home },
        { id: 'share', label: t.nav.share, icon: MessageSquarePlus },
        { id: 'ideas', label: t.nav.ideas, icon: Lightbulb },
        { id: 'polls', label: t.nav.polls, icon: Vote },
        { id: 'space', label: t.nav.space, icon: Calendar },
        { id: 'noticeboard', label: t.nav.noticeboard, icon: Bell },
        { id: 'insights', label: t.nav.insights, icon: BarChart3 },
        { id: 'leadership', label: t.nav.leadership, icon: Users },
        ...(user ? [{ id: 'workspace' as const, label: t.nav.workspace, icon: Users }] : []),
        ...(user?.role === 'staff' ? [{ id: 'admin' as const, label: t.nav.admin, icon: ShieldCheck }] : []),
      ]
    : [];

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="app-header">
        <div className="header-inner">
          <div>
            <h1 className="brand-title">{overview?.centre?.name ?? t.appTitle}</h1>
            <p className="brand-sub">{overview?.centre?.tagline ?? t.appSubtitle}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem' }}>
              <span>{t.languageLabel}:</span>
              <select
                aria-label={t.languageLabel}
                className="select"
                style={{ width: 'auto', padding: '6px 10px', fontSize: '0.875rem', minHeight: '36px' }}
                value={lang}
                onChange={(e) => setLang(e.target.value as LanguageCode)}
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            {user ? (
              <>
                <span className="badge badge-primary">
                  {user.displayName} ({user.role === 'staff' ? 'Staff' : 'Youth Leader'})
                </span>
                <button className="btn btn-sm" onClick={() => void handleLogout()}>
                  <LogOut size={15} aria-hidden="true" /> {t.signOut}
                </button>
              </>
            ) : (
              publicMode && (
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    setPublicMode(false);
                    setTab('login');
                  }}
                >
                  <KeyRound size={15} aria-hidden="true" /> {t.signInPrompt}
                </button>
              )
            )}
          </div>
        </div>
      </header>

      {hasDashboardAccess && (
        <nav className="nav-bar" aria-label="Main navigation">
          <div className="nav-scroll">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={`nav-btn ${tab === item.id ? 'active' : ''}`}
                  aria-current={tab === item.id ? 'page' : undefined}
                  onClick={() => setTab(item.id)}
                >
                  <Icon size={16} aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <main id="main-content" className="main-content">
        {loadError && <div className="alert alert-error">{loadError}</div>}

        {!hasDashboardAccess && (
          <LoginPage
            centreName={overview?.centre.name ?? t.appTitle}
            qrUrl={qrUrl}
            onLoginSuccess={handleLoginSuccess}
            onOpenPublicQr={handleEnterPublic}
          />
        )}

        {hasDashboardAccess && tab === 'home' && overview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <section className="card">
              <div className="grid-2" style={{ alignItems: 'center' }}>
                <div>
                  <span className="badge badge-primary">{t.home.badge}</span>
                  <h2 style={{ marginTop: '8px' }}>{t.home.welcome}</h2>
                  <p>{t.home.intro}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '12px' }}>
                    <button className="btn btn-primary" onClick={() => setTab('share')}>
                      {t.home.shareBtn}
                    </button>
                    <button className="btn" onClick={() => setTab('ideas')}>
                      {t.home.trackBtn} ({overview.counts.approved_ideas})
                    </button>
                    <button className="btn" onClick={() => setTab('polls')}>
                      {t.home.voteBtn}
                    </button>
                  </div>
                </div>
                <div className="card" style={{ textAlign: 'center', background: 'var(--surface-alt)' }}>
                  <QRCodeSVG value={qrUrl} size={144} />
                  <p className="muted" style={{ margin: '10px 0 0' }}>
                    {t.login.qrHeading}
                  </p>
                </div>
              </div>
            </section>

            <div className="grid-3">
              <div className="card">
                <div className="stat-value">{overview.counts.approved_ideas}</div>
                <div className="muted">{t.home.approvedIdeas}</div>
              </div>
              <div className="card">
                <div className="stat-value">{overview.counts.completed_ideas}</div>
                <div className="muted">{t.home.completedImprovements}</div>
              </div>
              <div className="card">
                <div className="stat-value">{overview.counts.active_programs}</div>
                <div className="muted">{t.home.activePrograms}</div>
              </div>
            </div>

            <div className="grid-2">
              <section className="card">
                <h3>{t.home.latestAnnouncements}</h3>
                {overview.announcements.map((a) => (
                  <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <strong>{a.title}</strong>
                    <p className="muted" style={{ margin: '4px 0 0' }}>{a.body}</p>
                  </div>
                ))}
                <button className="btn btn-sm" style={{ marginTop: '12px' }} onClick={() => setTab('noticeboard')}>
                  {t.home.openNoticeboard}
                </button>
              </section>

              {overview.charter && (
                <section className="card">
                  <h3>{overview.charter.title}</h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
                    {overview.charter.values.map((v) => (
                      <span key={v} className="badge badge-accent">{v}</span>
                    ))}
                  </div>
                  <p>{overview.charter.body}</p>
                  <button className="btn btn-sm" onClick={() => setTab('leadership')}>
                    {t.home.viewGovernance}
                  </button>
                </section>
              )}
            </div>
          </div>
        )}

        {hasDashboardAccess && tab === 'share' && overview && (
          <PublicVoiceView
            centreSlug={centreSlug}
            supportContactInfo={overview.centre.support_contact_info}
            user={user}
          />
        )}

        {hasDashboardAccess && (tab === 'ideas' || tab === 'polls') && (
          <IdeasAndPollsView centreSlug={centreSlug} mode={tab} user={user} />
        )}

        {hasDashboardAccess && (tab === 'space' || tab === 'noticeboard') && (
          <SpaceAndNoticeboardView centreSlug={centreSlug} mode={tab} />
        )}

        {hasDashboardAccess && (tab === 'insights' || tab === 'leadership') && (
          <InsightsAndGovernanceView centreSlug={centreSlug} mode={tab} />
        )}

        {user && (tab === 'workspace' || tab === 'admin') && (
          <WorkspacesView
            centreSlug={centreSlug}
            centreName={overview?.centre.name ?? t.appTitle}
            user={user}
            onAuthChange={setUser}
            onContinuePublic={() => setTab('home')}
            mode={tab}
          />
        )}
      </main>
    </>
  );
}
