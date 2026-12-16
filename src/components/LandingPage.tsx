import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Globe } from 'lucide-react';
import {
  ASSET_IMAGES,
  DEMO_PORTFOLIOS,
  PORTFOLIO_TEMPLATES,
  sanitizeUsername,
} from '../data/defaults';
import { UI_COPY } from '../lib/i18n';
import { AppRoute } from '../lib/router';
import { AppLang, PortfolioData, SiteSettings, UserProfile } from '../types/portfolio';
import { TopNav } from './TopNav';

interface LandingPageProps {
  siteSettings: SiteSettings;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  publishedPortfolios: PortfolioData[];
  lang: AppLang;
  onChangeLang: (lang: AppLang) => void;
  onNavigate: (route: AppRoute) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  siteSettings,
  userProfile,
  isAdmin,
  publishedPortfolios,
  lang,
  onChangeLang,
  onNavigate,
}) => {
  const [claimInput, setClaimInput] = useState('');
  const [templateFilter, setTemplateFilter] = useState<'all' | 'personal' | 'business'>('all');
  const [currency, setCurrency] = useState<'BDT' | 'USD'>('BDT');
  const [heroImgBroken, setHeroImgBroken] = useState(false);

  const copy = UI_COPY[lang];
  const domain = siteSettings.domain || 'portfolio.site.bd';

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeUsername(claimInput);
    onNavigate({
      view: 'auth',
      mode: 'signup',
      prefillUsername: clean || undefined,
    });
  };

  const filteredTemplates = PORTFOLIO_TEMPLATES.filter((tpl) =>
    templateFilter === 'all' ? true : tpl.type === templateFilter
  );

  // Merge published Firestore portfolios with curated demo portfolios for showcase
  const demoList = Object.values(DEMO_PORTFOLIOS);
  const combinedShowcase = [
    ...publishedPortfolios.filter(
      (p) => !demoList.some((d) => d.username === p.username)
    ),
    ...demoList,
  ].slice(0, 6);

  const scrollSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#111111]">
      <TopNav
        siteSettings={siteSettings}
        userProfile={userProfile}
        isAdmin={isAdmin}
        lang={lang}
        onNavigate={onNavigate}
        onScrollSection={scrollSection}
      />

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-neutral-200 mb-10">
          <div className="text-xs font-medium text-neutral-600 flex items-center gap-2">
            <span>{domain}/username</span>
            <span aria-hidden="true">·</span>
            <span>Personal &amp; Business Portfolios</span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-neutral-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'en'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('bn')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'bn'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
            <div className="space-y-6">
              <h1 className="font-display font-bold tracking-tight text-neutral-950 text-balance text-[clamp(2.25rem,4vw,3.65rem)] leading-[1.08]">
                {copy.heroHeadline}
              </h1>
              <p className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-xl">
                {copy.heroLead}
              </p>
            </div>

            <div className="space-y-4">
              <form
                onSubmit={handleClaimSubmit}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 bg-white border border-neutral-200 rounded-xl"
              >
                <div className="flex items-center flex-1 px-3 py-2 min-w-0">
                  <span className="text-sm font-medium text-neutral-400 select-none shrink-0">
                    {domain}/
                  </span>
                  <input
                    type="text"
                    value={claimInput}
                    onChange={(e) => setClaimInput(e.target.value)}
                    placeholder={copy.claimPlaceholder}
                    aria-label="Choose your portfolio username"
                    className="w-full min-w-0 text-sm font-semibold text-neutral-900 placeholder:text-neutral-400 focus:outline-none bg-transparent ml-0.5"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{copy.claimButton}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-500">
                <span>Instant live preview</span>
                <span aria-hidden="true">·</span>
                <span>Custom logo &amp; media</span>
                <span aria-hidden="true">·</span>
                <span>bKash, Nagad &amp; Bank activation</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 relative">
              {!heroImgBroken ? (
                <img
                  src={siteSettings.heroImageUrl || ASSET_IMAGES.heroStudio}
                  alt="Creative studio workspace showcasing a portfolio layout"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgBroken(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-neutral-900 text-white p-8">
                  <div className="text-center space-y-2">
                    <Globe className="w-8 h-8 mx-auto text-neutral-400" />
                    <p className="font-display text-lg font-semibold">{domain}/yourname</p>
                  </div>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/75 via-black/35 to-transparent text-white flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-neutral-200">Featured Live Address</p>
                  <p className="font-mono-tabular text-sm font-medium">
                    https://{domain}/atelier-dhaka
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'portfolio', username: 'atelier-dhaka' })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white text-neutral-950 rounded-lg hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Inspect Live</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column workflow strip below Hero split */}
        <div className="mt-12 pt-8 border-t border-neutral-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium text-neutral-500">01. Claim Your URL</p>
            <p className="mt-1 text-sm font-semibold text-neutral-900">
              {domain}/yourname
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-500">02. Select Template</p>
            <p className="mt-1 text-sm font-semibold text-neutral-900">
              5 Personal &amp; Business Styles
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-500">03. Customize Everything</p>
            <p className="mt-1 text-sm font-semibold text-neutral-900">
              Projects, Services, Logo &amp; Bio
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-500">04. Activate &amp; Share</p>
            <p className="mt-1 text-sm font-semibold text-neutral-900">
              Verified Subscription Hosting
            </p>
          </div>
        </div>
      </section>

      {/* Templates Gallery Section */}
      <section id="templates" className="border-t border-neutral-200 bg-white py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 text-balance">
                {copy.templatesTitle}
              </h2>
              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                {copy.templatesLead}
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-neutral-100 rounded-lg self-start">
              {(['all', 'personal', 'business'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTemplateFilter(tab)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    templateFilter === tab
                      ? 'bg-white text-neutral-950 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {tab === 'all' ? 'All Templates' : `${tab} Portfolios`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredTemplates.map((tpl) => (
              <article
                key={tpl.id}
                className="group border border-neutral-200 rounded-xl overflow-hidden bg-[#FAF9F7] flex flex-col justify-between transition-colors hover:border-neutral-400"
              >
                <div>
                  <div className="aspect-[4/3] bg-neutral-100 overflow-hidden border-b border-neutral-200">
                    <img
                      src={tpl.previewImage}
                      alt={tpl.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-6 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span className="capitalize font-medium text-neutral-700">{tpl.type}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tpl.surfaceLabel}</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-neutral-950">
                      {tpl.name}
                    </h3>
                    <p className="text-xs font-medium text-neutral-700">{tpl.tagline}</p>
                    <p className="text-sm text-neutral-600 leading-relaxed">{tpl.description}</p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'demo', templateId: tpl.id })}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-900 hover:text-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{copy.previewLive}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        userProfile
                          ? { view: 'dashboard', tab: 'editor' }
                          : { view: 'auth', mode: 'signup' }
                      )
                    }
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Use Template
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Subscription Pricing Section */}
      <section id="pricing" className="border-t border-neutral-200 bg-[#FAF9F7] py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 text-balance">
                {copy.pricingTitle}
              </h2>
              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                {copy.pricingLead}
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-neutral-200/70 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setCurrency('BDT')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currency === 'BDT'
                    ? 'bg-white text-neutral-950 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                BDT (৳)
              </button>
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currency === 'USD'
                    ? 'bg-white text-neutral-950 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                USD ($)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {siteSettings.plans
              .filter((p) => p.isActive)
              .map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-xl p-7 flex flex-col justify-between bg-white border ${
                    plan.isRecommended
                      ? 'border-neutral-950 ring-1 ring-neutral-950'
                      : 'border-neutral-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                      <span>{plan.audience}</span>
                      {plan.isRecommended && (
                        <span className="font-semibold text-[#1E40AF]">Recommended</span>
                      )}
                    </div>

                    <h3 className="mt-2 font-display text-2xl font-bold text-neutral-950">
                      {plan.name}
                    </h3>

                    <div className="mt-5 pb-5 border-b border-neutral-100 flex items-baseline gap-2">
                      <span className="font-display text-3xl font-bold text-neutral-950 tabular-nums">
                        {currency === 'BDT'
                          ? `৳${plan.priceBdt.toLocaleString()}`
                          : `$${plan.priceUsd}`}
                      </span>
                      <span className="text-xs text-neutral-500">
                        / {plan.billingCycle} · {plan.durationDays} days
                      </span>
                    </div>

                    <ul className="mt-5 space-y-3">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-neutral-700">
                          <Check className="w-4 h-4 text-[#1E40AF] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        userProfile
                          ? { view: 'dashboard', tab: 'subscription' }
                          : { view: 'auth', mode: 'signup', prefillPlanId: plan.id }
                      )
                    }
                    className={`mt-8 w-full py-3 px-4 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      plan.isRecommended
                        ? 'bg-[#1E40AF] text-white hover:bg-[#1E3A8A]'
                        : 'bg-neutral-900 text-white hover:bg-neutral-800'
                    }`}
                  >
                    {copy.selectPlan}
                  </button>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* Live Showcase Directory */}
      <section id="showcase" className="border-t border-neutral-200 bg-white py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl space-y-3 mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 text-balance">
              {copy.showcaseTitle}
            </h2>
            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
              {copy.showcaseLead}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {combinedShowcase.map((item) => (
              <button
                key={item.username}
                type="button"
                onClick={() => onNavigate({ view: 'portfolio', username: item.username })}
                className="text-left p-5 rounded-xl border border-neutral-200 bg-[#FAF9F7] hover:border-neutral-900 transition-colors flex items-center gap-4 cursor-pointer"
              >
                <img
                  src={item.logoUrl || item.avatarUrl || ASSET_IMAGES.avatarMale}
                  alt={item.brandName}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-lg object-cover border border-neutral-200 shrink-0 bg-white"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-neutral-950 truncate">
                      {item.brandName}
                    </h3>
                    <ArrowUpRight className="w-4 h-4 text-neutral-400 shrink-0" />
                  </div>
                  <p className="text-xs text-neutral-600 truncate mt-0.5">{item.roleOrCategory}</p>
                  <p className="font-mono-tabular text-xs text-[#1E40AF] truncate mt-1.5">
                    {domain}/{item.username}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-neutral-200 bg-[#FAF9F7] py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="space-y-1">
            <p className="font-semibold text-neutral-900">{siteSettings.siteName}</p>
            <p>{siteSettings.footerText}</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href={`mailto:${siteSettings.supportEmail}`} className="hover:text-neutral-900">
              {siteSettings.supportEmail}
            </a>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'auth', mode: 'login' })}
              className="hover:text-neutral-900 cursor-pointer"
            >
              Account Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'admin' })}
              className="hover:text-neutral-900 cursor-pointer"
            >
              Admin Console
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
