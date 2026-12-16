import React from 'react';
import { AppRoute } from '../lib/router';
import { UI_COPY } from '../lib/i18n';
import { AppLang, SiteSettings, UserProfile } from '../types/portfolio';

interface TopNavProps {
  siteSettings: SiteSettings;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  lang: AppLang;
  onNavigate: (route: AppRoute) => void;
  onScrollSection?: (id: string) => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  siteSettings,
  userProfile,
  isAdmin,
  lang,
  onNavigate,
  onScrollSection,
}) => {
  const copy = UI_COPY[lang];

  const handleAnchor = (e: React.MouseEvent, sectionId: string) => {
    e.preventDefault();
    if (onScrollSection) {
      onScrollSection(sectionId);
    } else {
      onNavigate({ view: 'landing' });
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-neutral-200">
      <div className="fluid-container h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand wordmark */}
        <a
          href={import.meta.env.BASE_URL || '/'}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ view: 'landing' });
          }}
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-neutral-900 font-display whitespace-nowrap shrink-0"
        >
          {siteSettings.logoUrl ? (
            <img
              src={siteSettings.logoUrl}
              alt={siteSettings.siteName}
              referrerPolicy="no-referrer"
              className="h-7 w-auto object-contain"
            />
          ) : null}
          <span>{siteSettings.siteName || 'Portfolio'}</span>
        </a>

        {/* Zone 2: 4-5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600">
          <a
            href="#templates"
            onClick={(e) => handleAnchor(e, 'templates')}
            className="hover:text-neutral-900 transition-colors whitespace-nowrap shrink-0"
          >
            {copy.navTemplates}
          </a>
          <a
            href="#pricing"
            onClick={(e) => handleAnchor(e, 'pricing')}
            className="hover:text-neutral-900 transition-colors whitespace-nowrap shrink-0"
          >
            {copy.navPricing}
          </a>
          <a
            href="#showcase"
            onClick={(e) => handleAnchor(e, 'showcase')}
            className="hover:text-neutral-900 transition-colors whitespace-nowrap shrink-0"
          >
            {copy.navShowcase}
          </a>
          {userProfile ? (
            <a
              href="/dashboard"
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ view: 'dashboard' });
              }}
              className="hover:text-neutral-900 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navDashboard}
            </a>
          ) : (
            <a
              href="/login"
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ view: 'auth', mode: 'login' });
              }}
              className="hover:text-neutral-900 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.signIn}
            </a>
          )}
          {isAdmin && (
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ view: 'admin' });
              }}
              className="hover:text-neutral-900 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navAdmin}
            </a>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() =>
              onNavigate(
                userProfile
                  ? { view: 'dashboard' }
                  : { view: 'auth', mode: 'signup' }
              )
            }
            className="px-4 py-2 text-xs font-semibold text-white bg-neutral-900 rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {userProfile ? copy.navDashboard : copy.createPortfolio}
          </button>
        </div>
      </div>
    </header>
  );
};
