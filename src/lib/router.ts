import { useCallback, useEffect, useState } from 'react';
import { TemplateId } from '../types/portfolio';

export type AppRoute =
  | { view: 'landing' }
  | { view: 'auth'; mode: 'login' | 'signup'; prefillUsername?: string; prefillPlanId?: string }
  | { view: 'dashboard'; tab?: 'editor' | 'subscription' | 'inquiries' }
  | { view: 'admin'; tab?: 'overview' | 'users' | 'payments' | 'settings' | 'deploy' }
  | { view: 'demo'; templateId: TemplateId }
  | { view: 'portfolio'; username: string };

export function parseRouteFromLocation(): AppRoute {
  const searchParams = new URLSearchParams(window.location.search);
  const queryUser = searchParams.get('u');
  if (queryUser) {
    return { view: 'portfolio', username: queryUser.toLowerCase() };
  }

  let rawPath = window.location.pathname;
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    rawPath = window.location.hash.slice(1);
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
  switch (route.view) {
    case 'landing':
      return '/';
    case 'auth': {
      const qs = new URLSearchParams();
      if (route.prefillUsername) qs.set('username', route.prefillUsername);
      if (route.prefillPlanId) qs.set('plan', route.prefillPlanId);
      const q = qs.toString();
      return `/${route.mode}${q ? `?${q}` : ''}`;
    }
    case 'dashboard':
      return route.tab ? `/dashboard/${route.tab}` : '/dashboard';
    case 'admin':
      return route.tab ? `/admin/${route.tab}` : '/admin';
    case 'demo':
      return `/demo/${route.templateId}`;
    case 'portfolio':
      return `/${route.username}`;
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
