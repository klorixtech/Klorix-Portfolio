import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Moon,
  Phone,
  Send,
  Sun,
  X,
} from 'lucide-react';
import { ASSET_IMAGES } from '../data/defaults';
import { submitPortfolioInquiry } from '../lib/firestoreService';
import { AppRoute } from '../lib/router';
import { PortfolioData, PortfolioProject, SiteSettings } from '../types/portfolio';

interface PortfolioRendererProps {
  portfolio: PortfolioData;
  siteSettings: SiteSettings;
  isDemoPreview?: boolean;
  isOwnerOrAdmin?: boolean;
  onNavigate: (route: AppRoute) => void;
}

function safeHref(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (/^(https?:|mailto:|tel:|#)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export const PortfolioRenderer: React.FC<PortfolioRendererProps> = ({
  portfolio,
  siteSettings,
  isDemoPreview = false,
  isOwnerOrAdmin = false,
  onNavigate,
}) => {
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [signalTheme, setSignalTheme] = useState<'dark' | 'light'>('dark');
  const [typedDisplay, setTypedDisplay] = useState<string>('');
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [sendError, setSendError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Animated role cycler for Signal & Clean-Pro templates
  const roles = useMemo(
    () =>
      portfolio.typedRoles && portfolio.typedRoles.length > 0
        ? portfolio.typedRoles
        : [portfolio.roleOrCategory || 'Creator'],
    [portfolio.typedRoles, portfolio.roleOrCategory]
  );

  useEffect(() => {
    let phraseIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const current = roles[phraseIdx] || '';
      if (!deleting) {
        charIdx += 1;
        setTypedDisplay(current.slice(0, charIdx));
        if (charIdx >= current.length) {
          deleting = true;
          timer = setTimeout(tick, 1500);
          return;
        }
      } else {
        charIdx -= 1;
        setTypedDisplay(current.slice(0, Math.max(0, charIdx)));
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % roles.length;
        }
      }
      timer = setTimeout(tick, deleting ? 45 : 85);
    };

    tick();
    return () => clearTimeout(timer);
  }, [roles]);

  const tpl = portfolio.templateId || 'signal';
  const isSignal = tpl === 'signal';
  const isCleanPro = tpl === 'clean-pro';
  const isDark = tpl === 'obsidian' || (isSignal && signalTheme === 'dark');
  const isEditorial = tpl === 'editorial';
  const isAtelier = tpl === 'atelier';
  const isBento = tpl === 'bento';
  const isCommerce = tpl === 'commerce';
  const accent = portfolio.accentColor || (isSignal ? '#FF5500' : isCleanPro ? '#7C3AED' : '#1E40AF');
  const domain = siteSettings.domain || 'portfolio.sites.bd';

  const bgClass = isSignal
    ? signalTheme === 'dark'
      ? 'bg-[#080808] text-[#F0ECE4]'
      : 'bg-[#F5F0EB] text-[#0F0F0F]'
    : isDark
      ? 'bg-[#09090B] text-[#FAFAFA]'
      : isEditorial
        ? 'bg-[#F7F4EE] text-[#18181B]'
        : isAtelier
          ? 'bg-[#F4F3EF] text-[#141413]'
          : isCommerce
            ? 'bg-[#F8FAFC] text-[#0F172A]'
            : isCleanPro
              ? 'bg-[#FAFAFA] text-[#111827]'
              : 'bg-white text-[#111111]';

  const borderClass = isDark ? 'border-white/10' : 'border-neutral-200';
  const mutedTextClass = isDark ? 'text-neutral-400' : 'text-neutral-600';
  const surfaceClass = isSignal
    ? signalTheme === 'dark'
      ? 'bg-[#111111] border-white/10'
      : 'bg-white border-neutral-200'
    : isDark
      ? 'bg-zinc-900/70 border-zinc-800'
      : isEditorial
        ? 'bg-[#EFECE4] border-[#E0DBD0]'
        : 'bg-white border-neutral-200';

  const projectCategories = useMemo(() => {
    const cats = Array.from(
      new Set(portfolio.projects.map((p) => p.category.trim()).filter(Boolean))
    );
    return ['all', ...cats];
  }, [portfolio.projects]);

  const visibleProjects = useMemo(() => {
    if (projectFilter === 'all') return portfolio.projects;
    return portfolio.projects.filter(
      (p) => p.category.trim().toLowerCase() === projectFilter.toLowerCase()
    );
  }, [portfolio.projects, projectFilter]);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError('');
    if (!senderName.trim() || !senderEmail.trim() || !message.trim()) {
      setSendError('Please fill in your name, email, and message.');
      return;
    }

    setSending(true);
    try {
      if (!isDemoPreview && !portfolio.ownerUid.startsWith('demo-')) {
        await submitPortfolioInquiry({
          portfolioUsername: portfolio.username,
          ownerUid: portfolio.ownerUid,
          senderName: senderName.trim(),
          senderEmail: senderEmail.trim(),
          senderPhone: senderPhone.trim(),
          message: message.trim(),
        });
      }
      setSentOk(true);
      setSenderName('');
      setSenderEmail('');
      setSenderPhone('');
      setMessage('');
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Unable to send inquiry right now.');
    } finally {
      setSending(false);
    }
  };

  const socialEntries = [
    { label: 'GitHub', handle: 'Code', url: portfolio.socials?.github },
    { label: 'LinkedIn', handle: 'Profile', url: portfolio.socials?.linkedin },
    { label: 'YouTube', handle: 'Channel', url: portfolio.socials?.youtube },
    { label: 'Facebook', handle: 'Page', url: portfolio.socials?.facebook },
    { label: 'Instagram', handle: 'Feed', url: portfolio.socials?.instagram },
    { label: 'Behance', handle: 'Works', url: portfolio.socials?.behance },
    { label: 'Dribbble', handle: 'Shots', url: portfolio.socials?.dribbble },
    { label: 'Fiverr', handle: 'Gigs', url: portfolio.socials?.fiverr },
    { label: 'Upwork', handle: 'Hire', url: portfolio.socials?.upwork },
    { label: 'TikTok', handle: 'Clips', url: portfolio.socials?.tiktok },
    { label: 'Pinterest', handle: 'Boards', url: portfolio.socials?.pinterest },
    { label: 'Website', handle: 'Visit', url: portfolio.socials?.website },
  ].filter((s) => Boolean(s.url && s.url.trim()));

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const nameParts = portfolio.brandName.trim().split(/\s+/);
  const firstName = nameParts[0] || portfolio.brandName;
  const restName = nameParts.slice(1).join(' ');

  return (
    <div className={`min-h-screen w-full ${bgClass} ${isDark ? 'tracking-[0.01em]' : ''}`}>
      {/* Preview / Draft Notice Bar (only for demos or owner/admin previewing drafts) */}
      {(isDemoPreview || (!portfolio.isPublished && isOwnerOrAdmin)) && (
        <div className="bg-neutral-950 text-white border-b border-neutral-800 py-2.5">
          <div className="fluid-container flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ view: 'landing' })}
                className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to {siteSettings.siteName}</span>
              </button>
              <span aria-hidden="true" className="text-neutral-600">
                ·
              </span>
              <span>
                {isDemoPreview
                  ? `Template Preview (${tpl}) · ${domain}/${portfolio.username}`
                  : 'Draft Preview (Visible only to you & Admin until subscription is active)'}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  isOwnerOrAdmin
                    ? { view: 'dashboard', tab: 'editor' }
                    : { view: 'auth', mode: 'signup' }
                )
              }
              className="px-3 py-1.5 rounded-md bg-white text-neutral-950 font-semibold hover:bg-neutral-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isOwnerOrAdmin ? 'Edit Portfolio' : 'Use This Template'}
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation Bar (Strict 3-Zone Contract, Full-Width Fluid) */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${borderClass} ${isDark ? 'bg-[#080808]/90' : 'bg-white/90'}`}>
        <div className="fluid-container h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark / Logo */}
          <a
            href={`/${portfolio.username}`}
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`inline-flex items-center gap-2.5 text-lg font-bold tracking-tight whitespace-nowrap shrink-0 ${
              isSignal
                ? 'font-syne font-extrabold'
                : isEditorial
                  ? 'font-serif-editorial'
                  : 'font-display'
            }`}
          >
            {portfolio.logoUrl ? (
              <img
                src={portfolio.logoUrl}
                alt={portfolio.brandName}
                referrerPolicy="no-referrer"
                className="h-8 w-auto object-contain rounded"
              />
            ) : null}
            <span>
              {portfolio.brandName}
              {isCleanPro ? '.' : ''}
            </span>
          </a>

          {/* Zone 2: Concise single-line links */}
          <nav className={`hidden md:flex items-center gap-7 text-sm font-medium ${mutedTextClass}`}>
            <button
              type="button"
              onClick={() => scrollTo('about')}
              className="hover:opacity-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              About
            </button>
            {portfolio.sections.showSkills && (
              <button
                type="button"
                onClick={() => scrollTo('skills')}
                className="hover:opacity-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Skills
              </button>
            )}
            {portfolio.sections.showProjects && portfolio.projects.length > 0 && (
              <button
                type="button"
                onClick={() => scrollTo('work')}
                className="hover:opacity-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Work
              </button>
            )}
            {portfolio.sections.showExperience && portfolio.experience.length > 0 && (
              <button
                type="button"
                onClick={() => scrollTo('experience')}
                className="hover:opacity-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Experience
              </button>
            )}
            {portfolio.sections.showContactForm && (
              <button
                type="button"
                onClick={() => scrollTo('contact')}
                className="hover:opacity-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Contact
              </button>
            )}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <button
            type="button"
            onClick={() => {
              if (portfolio.ctaUrl && !portfolio.ctaUrl.startsWith('#')) {
                window.open(safeHref(portfolio.ctaUrl), '_blank', 'noopener,noreferrer');
              } else {
                scrollTo('contact');
              }
            }}
            style={{ backgroundColor: accent }}
            className="px-5 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            {portfolio.ctaLabel || 'Hire Me'}
          </button>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="fluid-container pt-12 pb-16 lg:pt-16 lg:pb-20">
        {isSignal ? (
          <div className="space-y-8">
            {/* Signal Toolbar (Theme Toggle placed cleanly in workspace bar below header) */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className={`text-xs font-medium flex flex-wrap items-center gap-2`} style={{ color: accent }}>
                <span>{portfolio.availabilityText || 'Available for Projects'}</span>
                {portfolio.location && (
                  <>
                    <span aria-hidden="true" className={mutedTextClass}>·</span>
                    <span className={mutedTextClass}>{portfolio.location}</span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSignalTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border ${borderClass} cursor-pointer`}
              >
                {signalTheme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5" />
                    <span>Light Surface</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5" />
                    <span>Dark Surface</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-7 space-y-6">
                <h1 className="font-syne font-extrabold tracking-tight leading-[0.94] text-[clamp(2.8rem,6.5vw,6.2rem)] text-balance">
                  <span>{firstName}</span>
                  {restName && (
                    <>
                      <br />
                      <span style={{ color: accent }}>{restName}</span>
                    </>
                  )}
                </h1>

                <div className="text-lg sm:text-xl font-medium flex items-center gap-1 min-h-[30px]">
                  <span className={mutedTextClass}>{typedDisplay}</span>
                  <span
                    className="inline-block w-0.5 h-5 animate-pulse"
                    style={{ backgroundColor: accent }}
                    aria-hidden="true"
                  />
                </div>

                <p className={`text-base sm:text-lg leading-relaxed max-w-2xl ${mutedTextClass}`}>
                  {portfolio.subheadline}
                </p>

                {portfolio.quickFacts && portfolio.quickFacts.length > 0 && (
                  <div className="flex flex-wrap gap-x-8 gap-y-3 pt-2">
                    {portfolio.quickFacts.map((fact) => (
                      <div key={fact.id}>
                        <span className={`block text-[11px] font-mono-tabular ${mutedTextClass}`}>
                          {fact.label}
                        </span>
                        <span className="font-syne text-sm font-bold">{fact.value}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => scrollTo('work')}
                    style={{ backgroundColor: accent }}
                    className="px-6 py-3.5 text-xs font-syne font-bold uppercase tracking-wider text-white rounded-lg hover:opacity-90 cursor-pointer"
                  >
                    View My Work
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollTo('contact')}
                    className={`px-6 py-3.5 text-xs font-syne font-bold uppercase tracking-wider rounded-lg border ${borderClass} hover:opacity-80 cursor-pointer`}
                  >
                    Contact Me
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div className="relative w-full max-w-[460px] aspect-[4/5] rounded-2xl overflow-hidden border border-white/10">
                  <div
                    className="absolute -inset-6 opacity-25 blur-3xl pointer-events-none"
                    style={{ background: `radial-gradient(circle, ${accent}, transparent 70%)` }}
                  />
                  <img
                    src={portfolio.avatarUrl || portfolio.coverImageUrl || ASSET_IMAGES.avatarMale}
                    alt={portfolio.brandName}
                    referrerPolicy="no-referrer"
                    className="relative w-full h-full object-cover"
                  />
                  {portfolio.metrics[0] && (
                    <div
                      className={`absolute bottom-4 left-4 right-4 p-4 rounded-xl border backdrop-blur-md ${
                        signalTheme === 'dark'
                          ? 'bg-black/75 border-white/15'
                          : 'bg-white/90 border-neutral-200'
                      } flex items-center justify-between gap-4`}
                    >
                      <div>
                        <p className="font-syne text-xl font-extrabold tabular-nums" style={{ color: accent }}>
                          {portfolio.metrics[0].value}
                        </p>
                        <p className={`text-[11px] ${mutedTextClass}`}>{portfolio.metrics[0].label}</p>
                      </div>
                      {portfolio.metrics[1] && (
                        <div className="text-right">
                          <p className="font-syne text-xl font-extrabold tabular-nums">
                            {portfolio.metrics[1].value}
                          </p>
                          <p className={`text-[11px] ${mutedTextClass}`}>{portfolio.metrics[1].label}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : isCleanPro ? (
          /* Studio Light Pro (Joe Greyson / Picto style) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className={`text-xs font-medium ${mutedTextClass} flex flex-wrap items-center gap-2`}>
                <span>{portfolio.availabilityText}</span>
                {portfolio.location && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{portfolio.location}</span>
                  </>
                )}
              </div>

              <h1 className="font-display font-bold tracking-tight text-balance text-[clamp(2.4rem,4.8vw,4.4rem)] leading-[1.08]">
                Hi, I&apos;m{' '}
                <span style={{ color: accent }}>{portfolio.brandName}</span>
              </h1>

              <p className="text-xl sm:text-2xl font-semibold text-neutral-800">
                {typedDisplay || portfolio.roleOrCategory}
              </p>

              <p className={`text-base sm:text-lg leading-relaxed max-w-2xl ${mutedTextClass}`}>
                {portfolio.subheadline}
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => scrollTo('contact')}
                  style={{ backgroundColor: accent }}
                  className="px-6 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-90 cursor-pointer"
                >
                  {portfolio.ctaLabel || 'Hire Me'}
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo('work')}
                  style={{ borderColor: accent, color: accent }}
                  className="px-6 py-3 text-sm font-semibold rounded-lg border bg-white hover:bg-neutral-50 cursor-pointer"
                >
                  See Projects
                </button>
              </div>

              {socialEntries.length > 0 && (
                <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-semibold">
                  {socialEntries.slice(0, 5).map((s) => (
                    <a
                      key={s.label}
                      href={safeHref(s.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                      style={{ color: accent }}
                    >
                      <span>{s.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-[460px] aspect-[4/5] rounded-2xl overflow-hidden border border-neutral-200 bg-white">
                <img
                  src={portfolio.avatarUrl || portfolio.coverImageUrl || ASSET_IMAGES.avatarMale}
                  alt={portfolio.brandName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        ) : isBento ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className={`lg:col-span-8 p-8 sm:p-10 rounded-2xl border ${surfaceClass} flex flex-col justify-between gap-8`}>
              <div className="space-y-4">
                <div className={`text-xs font-medium ${mutedTextClass} flex flex-wrap items-center gap-2`}>
                  <span>{portfolio.roleOrCategory}</span>
                  {portfolio.location && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{portfolio.location}</span>
                    </>
                  )}
                  {portfolio.availabilityText && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{portfolio.availabilityText}</span>
                    </>
                  )}
                </div>
                <h1 className="font-display font-bold tracking-tight text-balance text-[clamp(2.1rem,3.8vw,3.8rem)] leading-[1.1]">
                  {portfolio.headline}
                </h1>
                <p className={`text-base leading-relaxed max-w-2xl ${mutedTextClass}`}>
                  {portfolio.subheadline}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => scrollTo('contact')}
                  style={{ backgroundColor: accent }}
                  className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-90 cursor-pointer"
                >
                  {portfolio.ctaLabel || 'Contact Me'}
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo('work')}
                  className={`px-5 py-2.5 text-sm font-medium rounded-lg border ${borderClass} hover:opacity-80 cursor-pointer`}
                >
                  Explore Work
                </button>
              </div>
            </div>

            <div className={`lg:col-span-4 rounded-2xl border overflow-hidden ${surfaceClass} min-h-[300px]`}>
              <img
                src={portfolio.avatarUrl || portfolio.coverImageUrl || ASSET_IMAGES.avatarMale}
                alt={portfolio.brandName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        ) : isEditorial ? (
          <div className="space-y-10">
            <div className="max-w-5xl space-y-5">
              <div className={`text-xs font-medium ${mutedTextClass} flex flex-wrap items-center gap-2`}>
                <span>{portfolio.roleOrCategory}</span>
                {portfolio.location && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{portfolio.location}</span>
                  </>
                )}
                {portfolio.availabilityText && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{portfolio.availabilityText}</span>
                  </>
                )}
              </div>
              <h1 className="font-serif-editorial font-semibold tracking-tight text-balance text-[clamp(2.4rem,4.4vw,4.5rem)] leading-[1.08]">
                {portfolio.headline}
              </h1>
              <p className={`text-lg leading-relaxed max-w-3xl ${mutedTextClass}`}>
                {portfolio.subheadline}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-8 aspect-[16/9] rounded-xl overflow-hidden border border-[#E0DBD0] bg-[#EFECE4]">
                <img
                  src={portfolio.coverImageUrl || portfolio.avatarUrl || ASSET_IMAGES.projectEditorial}
                  alt={portfolio.brandName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className={`lg:col-span-4 p-7 rounded-xl border ${surfaceClass} flex flex-col justify-between`}>
                <div className="flex items-center gap-4">
                  <img
                    src={portfolio.avatarUrl || ASSET_IMAGES.avatarFemale}
                    alt={portfolio.brandName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-full object-cover border border-[#E0DBD0]"
                  />
                  <div>
                    <p className="font-serif-editorial font-semibold text-lg">{portfolio.brandName}</p>
                    <p className={`text-xs ${mutedTextClass}`}>{portfolio.roleOrCategory}</p>
                  </div>
                </div>
                <p className={`text-sm leading-relaxed mt-6 ${mutedTextClass}`}>{portfolio.bio}</p>
                <div className="mt-6 pt-5 border-t border-[#E0DBD0]">
                  <button
                    type="button"
                    onClick={() => scrollTo('contact')}
                    style={{ backgroundColor: accent }}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-white rounded-lg hover:opacity-90 cursor-pointer"
                  >
                    {portfolio.ctaLabel || 'Inquire Now'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Obsidian (Portix style), Atelier & Commerce Split Hero */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <div className={`text-xs font-medium ${mutedTextClass} flex flex-wrap items-center gap-2`}>
                  <span>{portfolio.roleOrCategory}</span>
                  {portfolio.location && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{portfolio.location}</span>
                    </>
                  )}
                  {portfolio.availabilityText && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{portfolio.availabilityText}</span>
                    </>
                  )}
                </div>

                <h1 className="font-display font-bold tracking-tight text-balance text-[clamp(2.25rem,4.4vw,4.4rem)] leading-[1.06]">
                  {portfolio.headline}
                </h1>

                <p className={`text-base sm:text-lg leading-relaxed max-w-2xl ${mutedTextClass}`}>
                  {portfolio.subheadline}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => scrollTo('contact')}
                  style={{ backgroundColor: accent }}
                  className="px-6 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {portfolio.ctaLabel || 'Start a Conversation'}
                </button>
                {portfolio.projects.length > 0 && (
                  <button
                    type="button"
                    onClick={() => scrollTo('work')}
                    className={`px-6 py-3 text-sm font-medium rounded-lg border ${borderClass} hover:opacity-80 transition-opacity cursor-pointer`}
                  >
                    Selected Work
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className={`h-full min-h-[320px] lg:min-h-[420px] rounded-2xl overflow-hidden border ${borderClass} relative`}>
                <img
                  src={
                    isAtelier || isCommerce
                      ? portfolio.coverImageUrl || portfolio.avatarUrl || ASSET_IMAGES.heroStudio
                      : portfolio.avatarUrl || portfolio.coverImageUrl || ASSET_IMAGES.avatarMale
                  }
                  alt={portfolio.brandName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full lg:h-full object-cover"
                />
              </div>
            </div>
          </div>
        )}

        {/* Full-Width Metrics Row Below Hero Split */}
        {portfolio.sections.showMetrics && portfolio.metrics.length > 0 && (
          <div
            className={`mt-12 pt-8 border-t ${borderClass} grid grid-cols-2 md:grid-cols-4 gap-6`}
          >
            {portfolio.metrics.map((metric) => (
              <div key={metric.id}>
                <p
                  className="font-display text-2xl sm:text-3xl font-bold tabular-nums"
                  style={isSignal || isCleanPro ? { color: accent } : undefined}
                >
                  {metric.value}
                </p>
                <p className={`text-xs mt-1 ${mutedTextClass}`}>{metric.label}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MARQUEE SKILLS RIBBON (for Signal template) */}
      {isSignal && portfolio.skills.length > 0 && (
        <div
          className="w-full overflow-hidden py-3.5 text-white"
          style={{ backgroundColor: accent }}
        >
          <div className="animate-portfolio-marquee font-syne text-xs font-bold uppercase tracking-[0.2em]">
            {[...portfolio.skills, ...portfolio.skills, ...portfolio.skills].map((skill, idx) => (
              <span key={idx} className="mx-6">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ABOUT & PROFILE */}
      <section id="about" className={`border-t ${borderClass} py-16 lg:py-20`}>
        <div className="fluid-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            {isSignal && (
              <div className="aspect-[4/5] max-w-[440px] rounded-2xl overflow-hidden border border-white/10">
                <img
                  src={portfolio.coverImageUrl || portfolio.avatarUrl || ASSET_IMAGES.avatarMale}
                  alt={portfolio.brandName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            {!isSignal && (
              <>
                <p className={`text-xs font-medium ${mutedTextClass}`}>Profile</p>
                <h2
                  className={`text-3xl font-bold tracking-tight ${
                    isEditorial ? 'font-serif-editorial' : 'font-display'
                  }`}
                >
                  About {portfolio.brandName}
                </h2>
                <p className={`text-sm sm:text-base leading-relaxed ${mutedTextClass}`}>
                  {portfolio.bio}
                </p>
                {portfolio.sections.showSkills && portfolio.skills.length > 0 && (
                  <div className={`pt-4 border-t ${borderClass}`}>
                    <p className={`text-xs font-medium mb-2 ${mutedTextClass}`}>Core Disciplines</p>
                    <p className="text-sm leading-relaxed">{portfolio.skills.join(' · ')}</p>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="lg:col-span-7 space-y-6">
            {isSignal && (
              <div className="space-y-5">
                <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: accent }}>
                  About Me
                </p>
                <h2 className="font-syne text-3xl sm:text-4xl font-extrabold tracking-tight">
                  Passion for Craft &amp; <span style={{ color: accent }}>Execution</span>
                </h2>
                <p className={`text-base leading-relaxed ${mutedTextClass}`}>{portfolio.bio}</p>

                {portfolio.quickFacts && portfolio.quickFacts.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {portfolio.quickFacts.map((q) => (
                      <div key={q.id} className={`p-4 rounded-xl border ${surfaceClass}`}>
                        <span className={`block text-[11px] uppercase tracking-wider ${mutedTextClass}`}>
                          {q.label}
                        </span>
                        <span className="font-syne text-sm font-bold mt-1 block">{q.value}</span>
                      </div>
                    ))}
                  </div>
                )}

                {portfolio.languages && portfolio.languages.length > 0 && (
                  <div className={`pt-4 border-t ${borderClass}`}>
                    <p className={`text-xs font-medium mb-2 ${mutedTextClass}`}>Languages</p>
                    <p className="text-sm">{portfolio.languages.join(' · ')}</p>
                  </div>
                )}
              </div>
            )}

            {!isSignal && portfolio.sections.showExperience && portfolio.experience.length > 0 && (
              <div id="experience" className="space-y-4">
                <p className={`text-xs font-medium ${mutedTextClass}`}>Experience</p>
                <div
                  className={`divide-y ${isDark ? 'divide-zinc-800' : 'divide-neutral-200'} border-t border-b ${borderClass}`}
                >
                  {portfolio.experience.map((exp) => (
                    <div
                      key={exp.id}
                      className="py-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
                    >
                      <div>
                        <h3 className="font-semibold text-base">{exp.role}</h3>
                        <p className={`text-xs mt-0.5 ${mutedTextClass}`}>{exp.organization}</p>
                        {exp.summary && (
                          <p className={`text-sm mt-2 max-w-2xl ${mutedTextClass}`}>{exp.summary}</p>
                        )}
                      </div>
                      <span className={`font-mono-tabular text-xs shrink-0 ${mutedTextClass}`}>
                        {exp.period}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {portfolio.sections.showTestimonials && portfolio.testimonials.length > 0 && (
              <div className="space-y-4">
                <p className={`text-xs font-medium ${mutedTextClass}`}>Client Endorsements</p>
                <div className="grid grid-cols-1 gap-4">
                  {portfolio.testimonials.map((t) => (
                    <blockquote key={t.id} className={`p-6 rounded-xl border ${surfaceClass}`}>
                      <p className="text-sm sm:text-base leading-relaxed">“{t.quote}”</p>
                      <footer className={`mt-4 text-xs ${mutedTextClass}`}>
                        <span className={`font-semibold ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                          {t.author}
                        </span>
                        <span>
                          {' '}
                          · {t.role}, {t.company}
                        </span>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SKILLS PROGRESS BARS (Signal & Clean-Pro when skillItems present) */}
      {portfolio.sections.showSkills &&
        portfolio.skillItems &&
        portfolio.skillItems.length > 0 && (
          <section id="skills" className={`border-t ${borderClass} py-16 lg:py-20`}>
            <div className="fluid-container space-y-8">
              <div>
                <p className={`text-xs font-medium ${mutedTextClass}`}>Technical Stack</p>
                <h2
                  className={`mt-1 text-3xl font-bold tracking-tight ${
                    isSignal ? 'font-syne font-extrabold' : 'font-display'
                  }`}
                >
                  Skills &amp; Proficiency
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                {portfolio.skillItems.map((sk) => (
                  <div key={sk.id} className="space-y-2">
                    <div className="flex items-center justify-between text-sm font-medium">
                      <span>{sk.name}</span>
                      <span className="font-mono-tabular text-xs font-bold" style={{ color: accent }}>
                        {sk.level}%
                      </span>
                    </div>
                    <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-neutral-200'}`}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(5, sk.level))}%`,
                          backgroundColor: accent,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

      {/* SELECTED WORK / PROJECTS WITH CATEGORY FILTER */}
      {portfolio.sections.showProjects && portfolio.projects.length > 0 && (
        <section id="work" className={`border-t ${borderClass} py-16 lg:py-20`}>
          <div className="fluid-container">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className={`text-xs font-medium ${mutedTextClass}`}>Selected Archive</p>
                <h2
                  className={`mt-1 text-3xl font-bold tracking-tight ${
                    isSignal
                      ? 'font-syne font-extrabold'
                      : isEditorial
                        ? 'font-serif-editorial'
                        : 'font-display'
                  }`}
                >
                  Featured Projects
                </h2>
              </div>

              {projectCategories.length > 2 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {projectCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setProjectFilter(cat)}
                      style={
                        projectFilter === cat
                          ? { backgroundColor: accent, borderColor: accent, color: '#ffffff' }
                          : undefined
                      }
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                        projectFilter === cat ? '' : `${borderClass} ${mutedTextClass}`
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleProjects.map((proj, idx) => (
                <article
                  key={proj.id}
                  onClick={() => setSelectedProject(proj)}
                  className={`group rounded-2xl border overflow-hidden cursor-pointer transition-colors ${surfaceClass} ${
                    idx === 0 && visibleProjects.length >= 3 && !isCommerce && !isSignal
                      ? 'md:col-span-2 lg:col-span-2'
                      : ''
                  }`}
                >
                  <div
                    className={`overflow-hidden border-b ${borderClass} ${
                      idx === 0 && visibleProjects.length >= 3 && !isCommerce && !isSignal
                        ? 'aspect-[16/9]'
                        : 'aspect-[4/3]'
                    }`}
                  >
                    <img
                      src={proj.imageUrl || ASSET_IMAGES.projectArch}
                      alt={proj.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-6 space-y-2">
                    <div className={`text-xs flex items-center gap-2 ${mutedTextClass}`}>
                      <span style={isSignal ? { color: accent } : undefined}>{proj.category}</span>
                      {proj.year && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{proj.year}</span>
                        </>
                      )}
                      {proj.client && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{proj.client}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <h3
                        className={`text-lg font-bold ${
                          isSignal
                            ? 'font-syne'
                            : isEditorial
                              ? 'font-serif-editorial'
                              : 'font-display'
                        }`}
                      >
                        {proj.title}
                      </h3>
                      <ArrowUpRight className="w-4 h-4 shrink-0 mt-1 opacity-60 group-hover:opacity-100" />
                    </div>
                    <p className={`text-sm leading-relaxed line-clamp-2 ${mutedTextClass}`}>
                      {proj.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SERVICES / PACKAGES */}
      {portfolio.sections.showServices && portfolio.services.length > 0 && (
        <section id="services" className={`border-t ${borderClass} py-16 lg:py-20`}>
          <div className="fluid-container">
            <div className="mb-10 max-w-2xl">
              <p className={`text-xs font-medium ${mutedTextClass}`}>Capabilities</p>
              <h2
                className={`mt-1 text-3xl font-bold tracking-tight ${
                  isSignal
                    ? 'font-syne font-extrabold'
                    : isEditorial
                      ? 'font-serif-editorial'
                      : 'font-display'
                }`}
              >
                {portfolio.portfolioType === 'business'
                  ? 'Services & Packages'
                  : 'How I Can Help'}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {portfolio.services.map((svc) => (
                <div
                  key={svc.id}
                  className={`p-7 rounded-2xl border flex flex-col justify-between ${surfaceClass}`}
                >
                  <div className="space-y-3">
                    <h3
                      className={`text-lg font-bold ${
                        isSignal
                          ? 'font-syne'
                          : isEditorial
                            ? 'font-serif-editorial'
                            : 'font-display'
                      }`}
                    >
                      {svc.title}
                    </h3>
                    {svc.price && (
                      <p className="font-mono-tabular text-sm font-semibold" style={{ color: accent }}>
                        {svc.price}
                      </p>
                    )}
                    <p className={`text-sm leading-relaxed ${mutedTextClass}`}>{svc.description}</p>
                  </div>

                  {svc.deliverables && svc.deliverables.length > 0 && (
                    <ul className={`mt-6 pt-5 border-t ${borderClass} space-y-2 text-xs ${mutedTextClass}`}>
                      {svc.deliverables.map((d, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <span aria-hidden="true">—</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CERTIFICATIONS & AWARDS */}
      {portfolio.sections.showCertifications !== false &&
        portfolio.certifications &&
        portfolio.certifications.length > 0 && (
          <section id="certifications" className={`border-t ${borderClass} py-16 lg:py-20`}>
            <div className="fluid-container space-y-10">
              <div>
                <p className={`text-xs font-medium ${mutedTextClass}`}>Achievements</p>
                <h2
                  className={`mt-1 text-3xl font-bold tracking-tight ${
                    isSignal ? 'font-syne font-extrabold' : 'font-display'
                  }`}
                >
                  Certifications &amp; Awards
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {portfolio.certifications.map((cert) => (
                  <div
                    key={cert.id}
                    className={`p-6 rounded-xl border flex items-start justify-between gap-4 ${surfaceClass}`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 text-white"
                        style={{ backgroundColor: accent }}
                      >
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm">{cert.title}</h3>
                        <p className={`text-xs mt-1 ${mutedTextClass}`}>{cert.issuer}</p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold shrink-0" style={{ color: accent }}>
                      {cert.year}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

      {/* EXPERIENCE TIMELINE (Shown dedicated for Signal & Clean-Pro) */}
      {(isSignal || isCleanPro) &&
        portfolio.sections.showExperience &&
        portfolio.experience.length > 0 && (
          <section id="experience" className={`border-t ${borderClass} py-16 lg:py-20`}>
            <div className="fluid-container space-y-10">
              <div>
                <p className={`text-xs font-medium ${mutedTextClass}`}>Journey</p>
                <h2
                  className={`mt-1 text-3xl font-bold tracking-tight ${
                    isSignal ? 'font-syne font-extrabold' : 'font-display'
                  }`}
                >
                  Career Timeline
                </h2>
              </div>
              <div className={`divide-y ${isDark ? 'divide-white/10' : 'divide-neutral-200'} border-t border-b ${borderClass}`}>
                {portfolio.experience.map((exp) => (
                  <div
                    key={exp.id}
                    className="py-6 flex flex-col sm:flex-row sm:items-baseline justify-between gap-3"
                  >
                    <div>
                      <h3 className="font-semibold text-lg">{exp.role}</h3>
                      <p className={`text-xs mt-0.5 ${mutedTextClass}`}>{exp.organization}</p>
                      {exp.summary && (
                        <p className={`text-sm mt-2 max-w-3xl ${mutedTextClass}`}>{exp.summary}</p>
                      )}
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold shrink-0" style={{ color: accent }}>
                      {exp.period}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

      {/* ONLINE PRESENCE GRID */}
      {portfolio.sections.showPresence !== false && socialEntries.length > 0 && (
        <section id="presence" className={`border-t ${borderClass} py-16 lg:py-20`}>
          <div className="fluid-container space-y-10">
            <div>
              <p className={`text-xs font-medium ${mutedTextClass}`}>Online Presence</p>
              <h2
                className={`mt-1 text-3xl font-bold tracking-tight ${
                  isSignal ? 'font-syne font-extrabold' : 'font-display'
                }`}
              >
                Find Me Online
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {socialEntries.map((s) => (
                <a
                  key={s.label}
                  href={safeHref(s.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-5 rounded-xl border flex items-center justify-between gap-3 transition-colors hover:opacity-90 ${surfaceClass}`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{s.label}</p>
                    <p className={`text-xs truncate ${mutedTextClass}`}>{s.handle}</p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 shrink-0" style={{ color: accent }} />
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CONTACT & LEAD CAPTURE */}
      {portfolio.sections.showContactForm && (
        <section id="contact" className={`border-t ${borderClass} py-16 lg:py-20`}>
          <div className="fluid-container grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className={`text-xs font-medium ${mutedTextClass}`}>Inquiries</p>
                <h2
                  className={`mt-1 text-3xl font-bold tracking-tight ${
                    isSignal
                      ? 'font-syne font-extrabold'
                      : isEditorial
                        ? 'font-serif-editorial'
                        : 'font-display'
                  }`}
                >
                  Let&apos;s work together
                </h2>
                <p className={`mt-3 text-sm leading-relaxed ${mutedTextClass}`}>
                  Send a project brief or direct message. Your inquiry goes directly to{' '}
                  {portfolio.brandName}.
                </p>
              </div>

              <div className={`space-y-3 text-sm ${mutedTextClass}`}>
                {portfolio.email && (
                  <a
                    href={`mailto:${portfolio.email}`}
                    className="flex items-center gap-2.5 hover:opacity-80"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>{portfolio.email}</span>
                  </a>
                )}
                {portfolio.phone && (
                  <a
                    href={`tel:${portfolio.phone}`}
                    className="flex items-center gap-2.5 hover:opacity-80"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span className="tabular-nums">{portfolio.phone}</span>
                  </a>
                )}
                {portfolio.location && (
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>{portfolio.location}</span>
                  </div>
                )}
                {portfolio.customDomain && (
                  <div className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 shrink-0" />
                    <span className="font-mono-tabular">{portfolio.customDomain}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleInquirySubmit}
                className={`p-7 rounded-2xl border space-y-4 ${surfaceClass}`}
              >
                {sentOk ? (
                  <div className="py-8 text-center space-y-3">
                    <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" />
                    <h3 className="font-display text-lg font-bold">Inquiry sent</h3>
                    <p className={`text-sm ${mutedTextClass}`}>
                      Thank you. {portfolio.brandName} has received your message.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSentOk(false)}
                      className="text-xs font-semibold underline cursor-pointer"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <>
                    {sendError && (
                      <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500">
                        {sendError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium">Your Name</label>
                        <input
                          type="text"
                          required
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder="Full name"
                          className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-transparent focus:outline-none ${borderClass}`}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium">Email Address</label>
                        <input
                          type="email"
                          required
                          value={senderEmail}
                          onChange={(e) => setSenderEmail(e.target.value)}
                          placeholder="you@company.com"
                          className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-transparent focus:outline-none ${borderClass}`}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium">Phone / WhatsApp (Optional)</label>
                      <input
                        type="text"
                        value={senderPhone}
                        onChange={(e) => setSenderPhone(e.target.value)}
                        placeholder="+880..."
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-transparent focus:outline-none ${borderClass}`}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium">Project Details</label>
                      <textarea
                        required
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Share your timeline, scope, or inquiry..."
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-transparent focus:outline-none ${borderClass}`}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={sending}
                      style={{ backgroundColor: accent }}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
                    >
                      <Send className="w-4 h-4" />
                      <span>{sending ? 'Sending...' : 'Send Message'}</span>
                    </button>
                  </>
                )}
              </form>
            </div>
          </div>
        </section>
      )}

      {/* Quiet Footer */}
      <footer className={`border-t ${borderClass} py-8`}>
        <div
          className={`fluid-container flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs ${mutedTextClass}`}
        >
          <p>
            © {new Date().getFullYear()} {portfolio.brandName} ·{' '}
            {portfolio.customDomain || `${domain}/${portfolio.username}`}
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'landing' })}
            className="hover:underline cursor-pointer"
          >
            Built with {siteSettings.siteName}
          </button>
        </div>
      </footer>

      {/* Project Lightbox Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="bg-white text-neutral-950 max-w-3xl w-full rounded-2xl overflow-hidden border border-neutral-200 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
              <div className="text-xs text-neutral-500 flex items-center gap-2">
                <span>{selectedProject.category}</span>
                {selectedProject.year && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{selectedProject.year}</span>
                  </>
                )}
                {selectedProject.client && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{selectedProject.client}</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project preview"
                className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto">
              <div className="aspect-[16/10] bg-neutral-100">
                <img
                  src={selectedProject.imageUrl || ASSET_IMAGES.projectArch}
                  alt={selectedProject.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-4">
                <h3 className="font-display text-2xl font-bold">{selectedProject.title}</h3>
                <p className="text-sm text-neutral-700 leading-relaxed">
                  {selectedProject.description}
                </p>
                {selectedProject.liveUrl && (
                  <a
                    href={safeHref(selectedProject.liveUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] hover:underline"
                  >
                    <span>Visit Project Link</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
