import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Send,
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

  const tpl = portfolio.templateId || 'obsidian';
  const isDark = tpl === 'obsidian';
  const isEditorial = tpl === 'editorial';
  const isAtelier = tpl === 'atelier';
  const isBento = tpl === 'bento';
  const isCommerce = tpl === 'commerce';
  const accent = portfolio.accentColor || '#1E40AF';
  const domain = siteSettings.domain || 'portfolio.site.bd';

  const bgClass = isDark
    ? 'bg-[#09090B] text-[#FAFAFA]'
    : isEditorial
      ? 'bg-[#F7F4EE] text-[#18181B]'
      : isAtelier
        ? 'bg-[#F4F3EF] text-[#141413]'
        : isCommerce
          ? 'bg-[#F8FAFC] text-[#0F172A]'
          : 'bg-white text-[#111111]';

  const borderClass = isDark ? 'border-zinc-800' : 'border-neutral-200';
  const mutedTextClass = isDark ? 'text-zinc-400' : 'text-neutral-600';
  const surfaceClass = isDark
    ? 'bg-zinc-900/70 border-zinc-800'
    : isEditorial
      ? 'bg-[#EFECE4] border-[#E0DBD0]'
      : 'bg-white border-neutral-200';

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
    { label: 'Website', url: portfolio.socials?.website },
    { label: 'LinkedIn', url: portfolio.socials?.linkedin },
    { label: 'GitHub', url: portfolio.socials?.github },
    { label: 'Behance', url: portfolio.socials?.behance },
    { label: 'Dribbble', url: portfolio.socials?.dribbble },
    { label: 'Facebook', url: portfolio.socials?.facebook },
    { label: 'Instagram', url: portfolio.socials?.instagram },
    { label: 'YouTube', url: portfolio.socials?.youtube },
  ].filter((s) => Boolean(s.url && s.url.trim()));

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className={`min-h-screen ${bgClass} ${isDark ? 'tracking-[0.01em]' : ''}`}>
      {/* Preview / Draft Notice Bar (only for demos or owner/admin previewing drafts) */}
      {(isDemoPreview || (!portfolio.isPublished && isOwnerOrAdmin)) && (
        <div className="bg-neutral-950 text-white border-b border-neutral-800 px-6 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs">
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

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className={`border-b ${borderClass}`}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark / Logo */}
          <a
            href={`/${portfolio.username}`}
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`inline-flex items-center gap-2.5 text-lg font-bold tracking-tight whitespace-nowrap shrink-0 ${
              isEditorial ? 'font-serif-editorial' : 'font-display'
            }`}
          >
            {portfolio.logoUrl ? (
              <img
                src={portfolio.logoUrl}
                alt={portfolio.brandName}
                referrerPolicy="no-referrer"
                className="h-7 w-auto object-contain rounded"
              />
            ) : null}
            <span>{portfolio.brandName}</span>
          </a>

          {/* Zone 2: Concise single-line links */}
          <nav className={`hidden md:flex items-center gap-7 text-sm font-medium ${mutedTextClass}`}>
            {portfolio.sections.showProjects && portfolio.projects.length > 0 && (
              <button
                type="button"
                onClick={() => scrollTo('work')}
                className="hover:opacity-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Work
              </button>
            )}
            {portfolio.sections.showServices && portfolio.services.length > 0 && (
              <button
                type="button"
                onClick={() => scrollTo('services')}
                className="hover:opacity-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Services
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
            <button
              type="button"
              onClick={() => scrollTo('about')}
              className="hover:opacity-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              About
            </button>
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

          {/* Zone 3: 1 primary CTA */}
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
            className="px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            {portfolio.ctaLabel || 'Get in Touch'}
          </button>
        </div>
      </header>

      {/* HERO SECTION (Varies cleanly by Template) */}
      <section className="max-w-7xl mx-auto px-6 pt-14 pb-16">
        {isBento ? (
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
                <h1 className="font-display font-bold tracking-tight text-balance text-[clamp(2.1rem,3.8vw,3.4rem)] leading-[1.1]">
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

            <div className={`lg:col-span-4 rounded-2xl border overflow-hidden ${surfaceClass} min-h-[280px]`}>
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
            <div className="max-w-4xl space-y-5">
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
              <h1 className="font-serif-editorial font-semibold tracking-tight text-balance text-[clamp(2.4rem,4.4vw,4rem)] leading-[1.08]">
                {portfolio.headline}
              </h1>
              <p className={`text-lg leading-relaxed max-w-2xl ${mutedTextClass}`}>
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
          /* Obsidian, Atelier & Commerce Split Hero */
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

                <h1 className="font-display font-bold tracking-tight text-balance text-[clamp(2.25rem,4vw,3.75rem)] leading-[1.08]">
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
              <div className={`h-full min-h-[300px] lg:min-h-[380px] rounded-2xl overflow-hidden border ${borderClass}`}>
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
            className={`mt-12 pt-8 border-t ${borderClass} grid grid-cols-2 lg:grid-cols-4 gap-6`}
          >
            {portfolio.metrics.map((metric) => (
              <div key={metric.id}>
                <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
                  {metric.value}
                </p>
                <p className={`text-xs mt-1 ${mutedTextClass}`}>{metric.label}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SELECTED WORK / PROJECTS */}
      {portfolio.sections.showProjects && portfolio.projects.length > 0 && (
        <section id="work" className={`border-t ${borderClass} py-16 lg:py-20`}>
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex items-end justify-between gap-4 mb-10">
              <div>
                <p className={`text-xs font-medium ${mutedTextClass}`}>Selected Archive</p>
                <h2
                  className={`mt-1 text-3xl font-bold tracking-tight ${
                    isEditorial ? 'font-serif-editorial' : 'font-display'
                  }`}
                >
                  Featured Projects
                </h2>
              </div>
              <span className={`text-xs font-mono-tabular ${mutedTextClass}`}>
                {portfolio.projects.length} works
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {portfolio.projects.map((proj, idx) => (
                <article
                  key={proj.id}
                  onClick={() => setSelectedProject(proj)}
                  className={`group rounded-2xl border overflow-hidden cursor-pointer transition-colors ${surfaceClass} ${
                    idx === 0 && portfolio.projects.length >= 3 && !isCommerce
                      ? 'md:col-span-2 lg:col-span-2'
                      : ''
                  }`}
                >
                  <div
                    className={`overflow-hidden border-b ${borderClass} ${
                      idx === 0 && portfolio.projects.length >= 3 && !isCommerce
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
                      <span>{proj.category}</span>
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
                          isEditorial ? 'font-serif-editorial' : 'font-display'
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
          <div className="max-w-7xl mx-auto px-6">
            <div className="mb-10 max-w-2xl">
              <p className={`text-xs font-medium ${mutedTextClass}`}>Capabilities</p>
              <h2
                className={`mt-1 text-3xl font-bold tracking-tight ${
                  isEditorial ? 'font-serif-editorial' : 'font-display'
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
                    <div className="flex items-start justify-between gap-4">
                      <h3
                        className={`text-lg font-bold ${
                          isEditorial ? 'font-serif-editorial' : 'font-display'
                        }`}
                      >
                        {svc.title}
                      </h3>
                    </div>
                    {svc.price && (
                      <p
                        className="font-mono-tabular text-sm font-semibold"
                        style={{ color: isDark ? '#F2B705' : accent }}
                      >
                        {svc.price}
                      </p>
                    )}
                    <p className={`text-sm leading-relaxed ${mutedTextClass}`}>
                      {svc.description}
                    </p>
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

      {/* ABOUT, EXPERIENCE & SKILLS */}
      <section id="about" className={`border-t ${borderClass} py-16 lg:py-20`}>
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-5">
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
                <p className="text-sm leading-relaxed">
                  {portfolio.skills.join(' · ')}
                </p>
              </div>
            )}
          </div>

          <div id="experience" className="lg:col-span-7 space-y-8">
            {portfolio.sections.showExperience && portfolio.experience.length > 0 && (
              <div className="space-y-4">
                <p className={`text-xs font-medium ${mutedTextClass}`}>Experience</p>
                <div className={`divide-y ${isDark ? 'divide-zinc-800' : 'divide-neutral-200'} border-t border-b ${borderClass}`}>
                  {portfolio.experience.map((exp) => (
                    <div
                      key={exp.id}
                      className="py-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
                    >
                      <div>
                        <h3 className="font-semibold text-base">{exp.role}</h3>
                        <p className={`text-xs mt-0.5 ${mutedTextClass}`}>{exp.organization}</p>
                        {exp.summary && (
                          <p className={`text-sm mt-2 max-w-xl ${mutedTextClass}`}>{exp.summary}</p>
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
                    <blockquote
                      key={t.id}
                      className={`p-6 rounded-xl border ${surfaceClass}`}
                    >
                      <p className="text-sm sm:text-base leading-relaxed">“{t.quote}”</p>
                      <footer className={`mt-4 text-xs ${mutedTextClass}`}>
                        <span className={`font-semibold ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                          {t.author}
                        </span>
                        <span> · {t.role}, {t.company}</span>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CONTACT & LEAD CAPTURE */}
      {portfolio.sections.showContactForm && (
        <section id="contact" className={`border-t ${borderClass} py-16 lg:py-20`}>
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className={`text-xs font-medium ${mutedTextClass}`}>Inquiries</p>
                <h2
                  className={`mt-1 text-3xl font-bold tracking-tight ${
                    isEditorial ? 'font-serif-editorial' : 'font-display'
                  }`}
                >
                  Let’s work together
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
              </div>

              {socialEntries.length > 0 && (
                <div className={`pt-4 border-t ${borderClass} flex flex-wrap gap-4 text-xs font-medium`}>
                  {socialEntries.map((s) => (
                    <a
                      key={s.label}
                      href={safeHref(s.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline underline-offset-4"
                    >
                      <span>{s.label}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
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
        <div className={`max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs ${mutedTextClass}`}>
          <p>
            © {new Date().getFullYear()} {portfolio.brandName} · {domain}/{portfolio.username}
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
