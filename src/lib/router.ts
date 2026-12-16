import { useCallback, useEffect, useState } from 'react';
import { TemplateId } from '../types/portfolio';

export type AppRoute =
  | { view: 'landing' }
  | { view: 'auth'; mode: 'login' | 'signup'; prefillUsername?: string; prefillPlanId?: string }
  | { view: 'dashboard'; tab?: 'editor' | 'subscription' | 'inquiries' }
  | { view: 'admin'; tab?: 'overview' | 'users' | 'payments' | 'settings' | 'deploy' }
  | { view: 'demo'; templateId: TemplateId }
  | { view: 'portfolio'; username: string };

function getNormalizedBase(): string {
  const raw = import.meta.env.BASE_URL || '/';
  if (raw === './' || raw === '.') {
    if (
      typeof window !== 'undefined' &&
      window.location.hostname.endsWith('.github.io')
    ) {
      const firstSeg = window.location.pathname.split('/').filter(Boolean)[0];
      const appRoutes = new Set(['login', 'signup', 'dashboard', 'admin', 'demo']);
      if (firstSeg && !appRoutes.has(firstSeg.toLowerCase())) {
        return `/${firstSeg}/`;
      }
    }
    return '/';
  }
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function parseRouteFromLocation(): AppRoute {
  const searchParams = new URLSearchParams(window.location.search);
  const queryUser = searchParams.get('u');
  if (queryUser) {
    return { view: 'portfolio', username: queryUser.toLowerCase() };
  }

  let rawPath = window.location.pathname;
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    rawPath = window.location.hash.slice(1);
  } else {
    const base = getNormalizedBase();
    if (base !== '/') {
      const baseNoSlash = base.slice(0, -1);
      if (rawPath === baseNoSlash || rawPath.startsWith(base)) {
        rawPath = rawPath.slice(baseNoSlash.length) || '/';
      }
    }
  }

  const clean = rawPath.replace(/^\/+|\/+$/g, '');
  if (!clean) {
    return { view: 'landing' };
  }

  const parts = clean.split('/');
  const head = parts[0].toLowerCase();

  if (head === 'login') {
    return { view: 'auth', mode: 'login' };
  }
  if (head === 'signup') {
    return {
      view: 'auth',
      mode: 'signup',
      prefillUsername: searchParams.get('username') || undefined,
      prefillPlanId: searchParams.get('plan') || undefined,
    };
  }
  if (head === 'dashboard') {
    const tab = parts[1] as 'editor' | 'subscription' | 'inquiries' | undefined;
    return { view: 'dashboard', tab };
  }
  if (head === 'admin') {
    const tab = parts[1] as 'overview' | 'users' | 'payments' | 'settings' | 'deploy' | undefined;
    return { view: 'admin', tab };
  }
  if (head === 'demo' && parts[1]) {
    return { view: 'demo', templateId: parts[1] as TemplateId };
  }

  // Any other root segment maps directly to portfolio.site.bd/<username>
  return { view: 'portfolio', username: head };
}

export function buildPathForRoute(route: AppRoute): string {
  const base = getNormalizedBase();
  const prefix = base === '/' ? '' : base.slice(0, -1);

  switch (route.view) {
    case 'landing':
      return base;
    case 'auth': {
      const qs = new URLSearchParams();
      if (route.prefillUsername) qs.set('username', route.prefillUsername);
      if (route.prefillPlanId) qs.set('plan', route.prefillPlanId);
      const q = qs.toString();
      return `${prefix}/${route.mode}${q ? `?${q}` : ''}`;
    }
    case 'dashboard':
      return route.tab ? `${prefix}/dashboard/${route.tab}` : `${prefix}/dashboard`;
    case 'admin':
      return route.tab ? `${prefix}/admin/${route.tab}` : `${prefix}/admin`;
    case 'demo':
      return `${prefix}/demo/${route.templateId}`;
    case 'portfolio':
      return `${prefix}/${route.username}`;
  }
}

export function useAppRouter() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const url = buildPathForRoute(next);
    if (window.location.pathname + window.location.search !== url) {
      window.history.pushState(null, '', url);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { route, navigate };
}
