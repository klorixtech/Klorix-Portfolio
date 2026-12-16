import React, { Component, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { LandingPage } from './components/LandingPage';
import { PortfolioRenderer } from './components/PortfolioRenderer';
import { UserDashboard } from './components/UserDashboard';
import {
  DEFAULT_SITE_SETTINGS,
  DEMO_PORTFOLIOS,
  PORTFOLIO_TEMPLATES,
} from './data/defaults';
import { auth, initAnalytics, testConnection } from './lib/firebase';
import {
  ensureUserProfile,
  getPortfolioByCustomDomain,
  getPortfolioByUsername,
  getSiteSettings,
  incrementPortfolioViews,
  isAdminEmail,
  listPublishedPortfolios,
} from './lib/firestoreService';
import { useAppRouter } from './lib/router';
import { AppLang, PortfolioData, SiteSettings, UserProfile } from './types/portfolio';

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F7] text-neutral-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-neutral-200 rounded-2xl p-7 space-y-4">
            <h1 className="font-display text-xl font-bold">Something went wrong</h1>
            <p className="text-xs text-neutral-600 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.assign(import.meta.env.BASE_URL || '/')}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppShell() {
  const { route, navigate } = useAppRouter();
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [publishedPortfolios, setPublishedPortfolios] = useState<PortfolioData[]>([]);
  const [lang, setLang] = useState<AppLang>('en');

  // Public portfolio view state
  const [viewedPortfolio, setViewedPortfolio] = useState<PortfolioData | null>(null);
  const [viewingLoading, setViewingLoading] = useState(false);
  const [customDomainPortfolio, setCustomDomainPortfolio] = useState<PortfolioData | null>(null);
  const [customDomainChecked, setCustomDomainChecked] = useState(false);

  const syncUserProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setUserProfile(null);
      return;
    }
    try {
      const profile = await ensureUserProfile(user);
      setUserProfile(profile);
    } catch {
      // Fallback profile if Firestore rules are not yet configured
      setUserProfile({
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'User',
        role: isAdminEmail(user.email) ? 'admin' : 'user',
        username: (user.email || 'user').split('@')[0].toLowerCase().replace(/[^a-z0-9-]/g, '-'),
        subscriptionStatus: isAdminEmail(user.email) ? 'active' : 'none',
        planId: '',
        planName: isAdminEmail(user.email) ? 'Admin Access' : 'Free Draft',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  }, []);

  useEffect(() => {
    testConnection();
    initAnalytics();

    getSiteSettings().then(setSiteSettings);
    listPublishedPortfolios(9).then(setPublishedPortfolios);

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await syncUserProfile(user);
      setAuthReady(true);
    });

    // Check if accessed via a user's custom domain (or ?domain= test param)
    const params = new URLSearchParams(window.location.search);
    const domainOverride = params.get('domain');
    const host = (domainOverride || window.location.hostname).toLowerCase();
    const isPlatformHost =
      !domainOverride &&
      (host === 'localhost' ||
        host === '127.0.0.1' ||
        host === 'portfolio.site.bd' ||
        host === 'www.portfolio.site.bd' ||
        host === 'portfolio.sites.bd' ||
        host === 'www.portfolio.sites.bd' ||
        host.endsWith('.vercel.app') ||
        host.endsWith('.run.app') ||
        host.endsWith('.github.io') ||
        host.endsWith('.web.app') ||
        host.endsWith('.firebaseapp.com'));

    if (!isPlatformHost && host) {
      getPortfolioByCustomDomain(host)
        .then((match) => {
          if (match) {
            setCustomDomainPortfolio(match);
            incrementPortfolioViews(match.username);
          }
        })
        .finally(() => setCustomDomainChecked(true));
    } else {
      setCustomDomainChecked(true);
    }

    return unsubscribe;
  }, [syncUserProfile]);

  const isAdmin =
    Boolean(userProfile?.role === 'admin') ||
    isAdminEmail(firebaseUser?.email);

  // Load dynamic portfolio when route is /:username
  useEffect(() => {
    if (route.view !== 'portfolio') {
      setViewedPortfolio(null);
      return;
    }
    let cancelled = false;
    setViewingLoading(true);
    getPortfolioByUsername(route.username)
      .then(({ portfolio, source }) => {
        if (cancelled) return;
        setViewedPortfolio(portfolio);
        if (portfolio && portfolio.isPublished && source === 'firestore') {
          incrementPortfolioViews(portfolio.username);
        }
      })
      .finally(() => {
        if (!cancelled) setViewingLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [route]);

  if (!authReady || !customDomainChecked) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center gap-2 text-sm text-neutral-600">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading {siteSettings.siteName}...</span>
      </div>
    );
  }

  if (route.view === 'landing' && customDomainPortfolio) {
    return (
      <PortfolioRenderer
        portfolio={customDomainPortfolio}
        siteSettings={siteSettings}
        isOwnerOrAdmin={
          isAdmin ||
          (Boolean(firebaseUser?.uid) &&
            customDomainPortfolio.ownerUid === firebaseUser?.uid)
        }
        onNavigate={navigate}
      />
    );
  }

  if (route.view === 'landing') {
    return (
      <LandingPage
        siteSettings={siteSettings}
        userProfile={userProfile}
        isAdmin={isAdmin}
        publishedPortfolios={publishedPortfolios}
        lang={lang}
        onChangeLang={setLang}
        onNavigate={navigate}
      />
    );
  }

  if (route.view === 'auth') {
    return (
      <AuthView
        initialMode={route.mode}
        prefillUsername={route.prefillUsername}
        prefillPlanId={route.prefillPlanId}
        siteSettings={siteSettings}
        onNavigate={navigate}
        onAuthComplete={async () => {
          await syncUserProfile(auth.currentUser);
        }}
      />
    );
  }

  if (route.view === 'dashboard') {
    if (!userProfile) {
      return (
        <AuthView
          initialMode="login"
          siteSettings={siteSettings}
          onNavigate={navigate}
          onAuthComplete={async () => {
            await syncUserProfile(auth.currentUser);
          }}
        />
      );
    }
    return (
      <UserDashboard
        userProfile={userProfile}
        siteSettings={siteSettings}
        isAdmin={isAdmin}
        initialTab={route.tab}
        onNavigate={navigate}
        onRefreshUser={async () => {
          await syncUserProfile(auth.currentUser);
        }}
      />
    );
  }

  if (route.view === 'admin') {
    if (!userProfile) {
      return (
        <AuthView
          initialMode="login"
          siteSettings={siteSettings}
          onNavigate={navigate}
          onAuthComplete={async () => {
            await syncUserProfile(auth.currentUser);
          }}
        />
      );
    }
    if (!isAdmin) {
      return (
        <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-neutral-200 rounded-2xl p-8 space-y-4 text-center">
            <h1 className="font-display text-xl font-bold text-neutral-950">
              Admin Access Required
            </h1>
            <p className="text-sm text-neutral-600">
              Sign in with the administrator account (<code>klorixtech@gmail.com</code>) to manage
              users, subscriptions, and platform branding.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate({ view: 'dashboard' })}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-neutral-200 cursor-pointer"
              >
                My Dashboard
              </button>
              <button
                type="button"
                onClick={() => navigate({ view: 'landing' })}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white cursor-pointer"
              >
                Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <AdminPanel
        adminProfile={userProfile}
        siteSettings={siteSettings}
        initialTab={route.tab}
        onSettingsUpdated={(next) => setSiteSettings(next)}
        onNavigate={navigate}
      />
    );
  }

  if (route.view === 'demo') {
    const tplMeta =
      PORTFOLIO_TEMPLATES.find((t) => t.id === route.templateId) ||
      PORTFOLIO_TEMPLATES[0];
    const baseDemo = DEMO_PORTFOLIOS[tplMeta.demoUsername] || Object.values(DEMO_PORTFOLIOS)[0];
    return (
      <PortfolioRenderer
        portfolio={{ ...baseDemo, templateId: tplMeta.id }}
        siteSettings={siteSettings}
        isDemoPreview
        isOwnerOrAdmin={isAdmin}
        onNavigate={navigate}
      />
    );
  }

  // Public Dynamic Portfolio View (portfolio.site.bd/<username>)
  if (viewingLoading) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center gap-2 text-sm text-neutral-600">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading portfolio...</span>
      </div>
    );
  }

  const isOwnerOrAdmin =
    isAdmin ||
    (Boolean(viewedPortfolio) &&
      Boolean(firebaseUser?.uid) &&
      viewedPortfolio?.ownerUid === firebaseUser?.uid);

  if (viewedPortfolio && (viewedPortfolio.isPublished || isOwnerOrAdmin)) {
    return (
      <PortfolioRenderer
        portfolio={viewedPortfolio}
        siteSettings={siteSettings}
        isOwnerOrAdmin={isOwnerOrAdmin}
        onNavigate={navigate}
      />
    );
  }

  // Not found or unpublished
  return (
    <div className="min-h-screen bg-[#FAF9F7] text-neutral-900 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-neutral-200 rounded-2xl p-8 space-y-5 text-center">
        <p className="font-mono-tabular text-xs text-neutral-500">
          {siteSettings.domain}/{route.username}
        </p>
        <h1 className="font-display text-2xl font-bold text-neutral-950">
          {viewedPortfolio
            ? 'This portfolio is currently in draft'
            : 'This portfolio address is available'}
        </h1>
        <p className="text-sm text-neutral-600 leading-relaxed">
          {viewedPortfolio
            ? 'The owner is currently preparing their portfolio or awaiting subscription activation.'
            : `Want "${route.username}" as your personal or business portfolio URL? Claim it now.`}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate({ view: 'landing' })}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-neutral-200 hover:bg-neutral-50 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back Home</span>
          </button>
          {!viewedPortfolio && (
            <button
              type="button"
              onClick={() =>
                navigate({
                  view: 'auth',
                  mode: 'signup',
                  prefillUsername: route.username,
                })
              }
              className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#1E40AF] text-white hover:bg-[#1E3A8A] cursor-pointer"
            >
              Claim /{route.username}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppShell />
    </AppErrorBoundary>
  );
}
