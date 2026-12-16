import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ArrowLeft, Loader2 } from 'lucide-react';
import {
  createStarterPortfolio,
  sanitizeUsername,
} from '../data/defaults';
import { auth, googleProvider } from '../lib/firebase';
import {
  checkUsernameAvailable,
  ensureUserProfile,
  getPortfolioByUid,
  isAdminEmail,
  isPermissionError,
  savePortfolio,
} from '../lib/firestoreService';
import { AppRoute } from '../lib/router';
import { PortfolioType, SiteSettings } from '../types/portfolio';

interface AuthViewProps {
  initialMode: 'login' | 'signup';
  prefillUsername?: string;
  prefillPlanId?: string;
  siteSettings: SiteSettings;
  onNavigate: (route: AppRoute) => void;
  onAuthComplete: () => Promise<void>;
}

function formatAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Authentication failed.';
  if (isPermissionError(err) || raw.includes('Missing or insufficient permissions')) {
    return 'Firestore permission denied. Please update Firestore Database → Rules in Firebase Console (portfolio-597ea) using the rules from Admin Panel → Firebase & Deploy.';
  }
  return raw.replace('Firebase: ', '');
}

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode,
  prefillUsername,
  prefillPlanId,
  siteSettings,
  onNavigate,
  onAuthComplete,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState(prefillUsername || '');
  const [portfolioType, setPortfolioType] = useState<PortfolioType>('personal');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const domain = siteSettings.domain || 'portfolio.sites.bd';

  const setupNewAccountPortfolio = async (
    uid: string,
    userEmail: string,
    name: string,
    chosenUsername?: string
  ) => {
    const existing = await getPortfolioByUid(uid).catch(() => null);
    if (!existing) {
      const clean = sanitizeUsername(chosenUsername || name || userEmail.split('@')[0]);
      const check = await checkUsernameAvailable(clean);
      const finalUsername = check.available
        ? check.clean
        : `${check.clean || 'user'}-${uid.slice(0, 4)}`;

      const starter = createStarterPortfolio({
        ownerUid: uid,
        ownerEmail: userEmail,
        username: finalUsername,
        brandName: name || finalUsername,
        portfolioType,
      });
      await savePortfolio(starter);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        const cleanUser = sanitizeUsername(username);
        if (!cleanUser || cleanUser.length < 2) {
          throw new Error('Please enter a valid portfolio username (at least 2 letters).');
        }
        const avail = await checkUsernameAvailable(cleanUser);
        if (!avail.available) {
          throw new Error(`"${cleanUser}" is already taken. Try another username.`);
        }

        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        try {
          await ensureUserProfile(cred.user, cleanUser);
          await setupNewAccountPortfolio(
            cred.user.uid,
            cred.user.email || email.trim(),
            fullName.trim() || cleanUser,
            cleanUser
          );
        } catch (fsErr) {
          if (!isAdminEmail(cred.user.email)) {
            throw fsErr;
          }
        }
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        try {
          await ensureUserProfile(cred.user);
        } catch (fsErr) {
          if (!isAdminEmail(cred.user.email)) {
            throw fsErr;
          }
        }
      }

      await onAuthComplete();
      onNavigate({
        view: 'dashboard',
        tab: prefillPlanId ? 'subscription' : 'editor',
      });
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const cleanPref = sanitizeUsername(username);
      let rulesBlocked = false;
      try {
        await ensureUserProfile(cred.user, cleanPref || undefined);
        await setupNewAccountPortfolio(
          cred.user.uid,
          cred.user.email || '',
          cred.user.displayName || 'Creator',
          cleanPref || undefined
        );
      } catch (fsErr) {
        if (isAdminEmail(cred.user.email) && isPermissionError(fsErr)) {
          rulesBlocked = true;
        } else {
          throw fsErr;
        }
      }
      await onAuthComplete();
      if (rulesBlocked) {
        onNavigate({ view: 'admin', tab: 'deploy' });
      } else {
        onNavigate({
          view: 'dashboard',
          tab: prefillPlanId ? 'subscription' : 'editor',
        });
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-neutral-900 flex flex-col justify-center px-6 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'landing' })}
          className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 hover:text-neutral-950 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to {siteSettings.siteName}</span>
        </button>

        <div className="bg-white border border-neutral-200 rounded-2xl p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950">
              {mode === 'signup' ? 'Create your portfolio account' : 'Sign in to your account'}
            </h1>
            <p className="text-sm text-neutral-600">
              {mode === 'signup'
                ? `Reserve your ${domain}/username draft, select a subscription plan to claim & publish your live site or connect a custom domain.`
                : 'Manage your portfolio, custom domain, and subscription status.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'signup' ? 'bg-white text-neutral-950 shadow-xs' : 'text-neutral-600'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-neutral-950 shadow-xs' : 'text-neutral-600'
              }`}
            >
              Sign In
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 break-words leading-relaxed">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-sm font-medium text-neutral-900 flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-neutral-200" />
            <span className="shrink mx-3 text-xs text-neutral-400">or with email</span>
            <div className="flex-grow border-t border-neutral-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-neutral-700">Portfolio Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPortfolioType('personal')}
                      className={`py-2 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                        portfolioType === 'personal'
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      Personal Portfolio
                    </button>
                    <button
                      type="button"
                      onClick={() => setPortfolioType('business')}
                      className={`py-2 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                        portfolioType === 'business'
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      Business / Studio
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-neutral-700">
                    {portfolioType === 'business' ? 'Business / Studio Name' : 'Your Full Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={portfolioType === 'business' ? 'Atelier Dhaka' : 'Rafiqul Islam'}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 focus:outline-none focus:border-neutral-900"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-neutral-700">
                    Portfolio URL Username
                  </label>
                  <div className="flex items-center rounded-lg border border-neutral-200 focus-within:border-neutral-900 px-3">
                    <span className="text-xs text-neutral-400 shrink-0">{domain}/</span>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(sanitizeUsername(e.target.value))}
                      placeholder="your-name"
                      className="w-full py-2.5 pl-1 text-sm font-medium focus:outline-none bg-transparent"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-700">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 focus:outline-none focus:border-neutral-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-700">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 focus:outline-none focus:border-neutral-900"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-lg bg-[#1E40AF] hover:bg-[#1E3A8A] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{mode === 'signup' ? 'Create Account & Start Building' : 'Sign In'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
