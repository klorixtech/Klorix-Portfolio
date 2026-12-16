import React, { useState } from 'react';
import {
  Check,
  Eye,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { PORTFOLIO_TEMPLATES, sanitizeUsername } from '../data/defaults';
import { checkUsernameAvailable, savePortfolio } from '../lib/firestoreService';
import { AppRoute } from '../lib/router';
import {
  PortfolioData,
  PortfolioExperience,
  PortfolioMetric,
  PortfolioProject,
  PortfolioService,
  PortfolioTestimonial,
  SiteSettings,
  TemplateId,
} from '../types/portfolio';
import { MediaUploader } from './MediaUploader';
import { PortfolioRenderer } from './PortfolioRenderer';

interface PortfolioEditorProps {
  initialPortfolio: PortfolioData;
  siteSettings: SiteSettings;
  canPublish: boolean;
  isAdminMode?: boolean;
  onSaved: (updated: PortfolioData) => void;
  onNavigate: (route: AppRoute) => void;
  onRequestUpgrade?: () => void;
}

type EditorTab =
  | 'identity'
  | 'template'
  | 'projects'
  | 'services'
  | 'experience'
  | 'contact';

const ACCENT_PRESETS = [
  '#1E40AF',
  '#0F766E',
  '#991B1B',
  '#B45309',
  '#18181B',
  '#F2B705',
];

export const PortfolioEditor: React.FC<PortfolioEditorProps> = ({
  initialPortfolio,
  siteSettings,
  canPublish,
  isAdminMode = false,
  onSaved,
  onNavigate,
  onRequestUpgrade,
}) => {
  const [draft, setDraft] = useState<PortfolioData>(initialPortfolio);
  const [savedUsername, setSavedUsername] = useState(initialPortfolio.username);
  const [activeTab, setActiveTab] = useState<EditorTab>('identity');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [skillsInput, setSkillsInput] = useState(initialPortfolio.skills.join(', '));
  const [usernameStatus, setUsernameStatus] = useState<string>('');

  const domain = siteSettings.domain || 'portfolio.site.bd';

  const handleUsernameCheck = async (val: string) => {
    const clean = sanitizeUsername(val);
    setDraft((prev) => ({ ...prev, username: clean }));
    if (!clean || clean.length < 2) {
      setUsernameStatus('Minimum 2 characters required');
      return;
    }
    const res = await checkUsernameAvailable(clean, savedUsername);
    setUsernameStatus(res.available ? `Available: ${domain}/${res.clean}` : 'Username already taken');
  };

  const handleSave = async () => {
    setErrorMsg('');
    setSaveMessage('');
    setSaving(true);
    try {
      const parsedSkills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const finalDraft: PortfolioData = {
        ...draft,
        skills: parsedSkills,
        isPublished: canPublish || isAdminMode ? draft.isPublished : false,
      };

      const saved = await savePortfolio(finalDraft, savedUsername);
      setDraft(saved);
      setSavedUsername(saved.username);
      setSaveMessage('Portfolio saved to Firebase.');
      onSaved(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save portfolio.');
    } finally {
      setSaving(false);
    }
  };

  const addMetric = () => {
    const item: PortfolioMetric = {
      id: `m-${Date.now()}`,
      label: 'New Metric',
      value: '10+',
    };
    setDraft((p) => ({ ...p, metrics: [...p.metrics, item] }));
  };

  const addProject = () => {
    const item: PortfolioProject = {
      id: `p-${Date.now()}`,
      title: 'New Project',
      category: 'Design & Build',
      year: String(new Date().getFullYear()),
      client: 'Client Name',
      description: 'Brief summary of your work and measurable impact.',
      imageUrl: '',
      liveUrl: '',
    };
    setDraft((p) => ({ ...p, projects: [item, ...p.projects] }));
  };

  const addService = () => {
    const item: PortfolioService = {
      id: `s-${Date.now()}`,
      title: 'New Service',
      description: 'Outline deliverables, timeline, and client value.',
      price: '৳20,000',
      deliverables: ['Consultation', 'Execution', 'Support'],
    };
    setDraft((p) => ({ ...p, services: [...p.services, item] }));
  };

  const addExperience = () => {
    const item: PortfolioExperience = {
      id: `e-${Date.now()}`,
      role: 'Role or Degree',
      organization: 'Company or University',
      period: '2024 — Present',
      summary: 'Key responsibilities and achievements.',
    };
    setDraft((p) => ({ ...p, experience: [item, ...p.experience] }));
  };

  const addTestimonial = () => {
    const item: PortfolioTestimonial = {
      id: `t-${Date.now()}`,
      quote: 'Clear communication, reliable delivery, and strong design execution.',
      author: 'Client Name',
      role: 'Director',
      company: 'Organization',
    };
    setDraft((p) => ({ ...p, testimonials: [...p.testimonials, item] }));
  };

  if (previewOpen) {
    return (
      <div className="space-y-4">
        <div className="sticky top-0 z-40 bg-neutral-950 text-white px-5 py-3 rounded-xl flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs font-medium">
            Live Preview ({draft.templateId}) · {domain}/{draft.username}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white text-neutral-950 cursor-pointer"
            >
              Back to Editor
            </button>
          </div>
        </div>
        <div className="rounded-2xl overflow-hidden border border-neutral-200">
          <PortfolioRenderer
            portfolio={{
              ...draft,
              skills: skillsInput
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            }}
            siteSettings={siteSettings}
            isDemoPreview
            isOwnerOrAdmin
            onNavigate={onNavigate}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Editor Top Action Bar */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-neutral-500">
            {isAdminMode ? 'Admin Editing Portfolio' : 'Portfolio Builder'}
          </p>
          <p className="font-mono-tabular text-sm font-semibold text-neutral-950">
            {domain}/{draft.username}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canPublish || isAdminMode ? (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 cursor-pointer select-none px-3 py-2 rounded-lg border border-neutral-200 bg-neutral-50">
              <input
                type="checkbox"
                checked={draft.isPublished}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, isPublished: e.target.checked }))
                }
                className="rounded border-neutral-300"
              />
              <span>{draft.isPublished ? 'Published Live' : 'Draft (Hidden)'}</span>
            </label>
          ) : (
            <button
              type="button"
              onClick={onRequestUpgrade}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              Activate Subscription to Publish
            </button>
          )}

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E40AF] text-white hover:bg-[#1E3A8A] cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-neutral-200/70 rounded-xl w-fit">
        {(
          [
            ['identity', 'Identity & Media'],
            ['template', 'Template & Style'],
            ['projects', `Projects (${draft.projects.length})`],
            ['services', `Services (${draft.services.length})`],
            ['experience', 'Experience & Reviews'],
            ['contact', 'Contact & Sections'],
          ] as [EditorTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === id
                ? 'bg-white text-neutral-950 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6">
        {activeTab === 'identity' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">
                  Portfolio URL Username
                </label>
                <div className="flex items-center rounded-lg border border-neutral-200 px-3">
                  <span className="text-xs text-neutral-400 shrink-0">{domain}/</span>
                  <input
                    type="text"
                    value={draft.username}
                    onChange={(e) => handleUsernameCheck(e.target.value)}
                    className="w-full py-2.5 pl-1 text-sm font-semibold focus:outline-none"
                  />
                </div>
                {usernameStatus && (
                  <p className="text-[11px] text-neutral-500">{usernameStatus}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">Portfolio Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['personal', 'business'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, portfolioType: t }))}
                      className={`py-2.5 px-3 text-xs font-semibold rounded-lg border capitalize cursor-pointer ${
                        draft.portfolioType === t
                          ? 'bg-neutral-900 text-white border-neutral-900'
                          : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">
                  {draft.portfolioType === 'business' ? 'Brand / Business Name' : 'Full Name'}
                </label>
                <input
                  type="text"
                  value={draft.brandName}
                  onChange={(e) => setDraft((p) => ({ ...p, brandName: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 focus:outline-none focus:border-neutral-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">
                  Role / Industry Category
                </label>
                <input
                  type="text"
                  value={draft.roleOrCategory}
                  onChange={(e) => setDraft((p) => ({ ...p, roleOrCategory: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 focus:outline-none focus:border-neutral-900"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-700">Hero Headline</label>
              <input
                type="text"
                value={draft.headline}
                onChange={(e) => setDraft((p) => ({ ...p, headline: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 focus:outline-none focus:border-neutral-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-700">Subheadline</label>
              <textarea
                rows={2}
                value={draft.subheadline}
                onChange={(e) => setDraft((p) => ({ ...p, subheadline: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 focus:outline-none focus:border-neutral-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-700">About / Bio</label>
              <textarea
                rows={4}
                value={draft.bio}
                onChange={(e) => setDraft((p) => ({ ...p, bio: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 focus:outline-none focus:border-neutral-900"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">Availability Notice</label>
                <input
                  type="text"
                  value={draft.availabilityText}
                  onChange={(e) => setDraft((p) => ({ ...p, availabilityText: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">Primary CTA Label</label>
                <input
                  type="text"
                  value={draft.ctaLabel}
                  onChange={(e) => setDraft((p) => ({ ...p, ctaLabel: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">Primary CTA URL</label>
                <input
                  type="text"
                  value={draft.ctaUrl}
                  onChange={(e) => setDraft((p) => ({ ...p, ctaUrl: e.target.value }))}
                  placeholder="#contact or https://..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-200 grid grid-cols-1 gap-6">
              <MediaUploader
                label="Brand / Personal Logo (Optional)"
                value={draft.logoUrl}
                onChange={(url) => setDraft((p) => ({ ...p, logoUrl: url }))}
                folder={`portfolios/${draft.ownerUid}/logo`}
                maxDim={400}
                helperText="Displayed in your portfolio top navigation bar."
              />
              <MediaUploader
                label="Profile Portrait / Team Photo"
                value={draft.avatarUrl}
                onChange={(url) => setDraft((p) => ({ ...p, avatarUrl: url }))}
                folder={`portfolios/${draft.ownerUid}/avatar`}
                maxDim={700}
              />
              <MediaUploader
                label="Featured Cover Image"
                value={draft.coverImageUrl}
                onChange={(url) => setDraft((p) => ({ ...p, coverImageUrl: url }))}
                folder={`portfolios/${draft.ownerUid}/cover`}
                maxDim={1000}
              />
            </div>

            {/* Key Metrics */}
            <div className="pt-4 border-t border-neutral-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-neutral-900">Key Metrics Strip</h3>
                <button
                  type="button"
                  onClick={addMetric}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-neutral-200 hover:bg-neutral-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Metric</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {draft.metrics.map((m, idx) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-lg border border-neutral-200 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={m.value}
                      onChange={(e) => {
                        const next = [...draft.metrics];
                        next[idx] = { ...m, value: e.target.value };
                        setDraft((p) => ({ ...p, metrics: next }));
                      }}
                      placeholder="Value (e.g. 40+)"
                      className="w-24 px-2.5 py-1.5 text-sm font-bold rounded border border-neutral-200"
                    />
                    <input
                      type="text"
                      value={m.label}
                      onChange={(e) => {
                        const next = [...draft.metrics];
                        next[idx] = { ...m, label: e.target.value };
                        setDraft((p) => ({ ...p, metrics: next }));
                      }}
                      placeholder="Metric Label"
                      className="flex-1 px-2.5 py-1.5 text-xs rounded border border-neutral-200"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          metrics: p.metrics.filter((x) => x.id !== m.id),
                        }))
                      }
                      className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'template' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-neutral-900 mb-3">
                Choose Portfolio Template
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {PORTFOLIO_TEMPLATES.map((tpl) => {
                  const selected = draft.templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({ ...p, templateId: tpl.id as TemplateId }))
                      }
                      className={`text-left rounded-xl border overflow-hidden transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1E40AF] ring-2 ring-[#1E40AF]/20 bg-blue-50/30'
                          : 'border-neutral-200 hover:border-neutral-400'
                      }`}
                    >
                      <div className="aspect-[16/10] bg-neutral-100 border-b border-neutral-200">
                        <img
                          src={tpl.previewImage}
                          alt={tpl.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm text-neutral-950">
                            {tpl.name}
                          </span>
                          <span className="text-[11px] text-neutral-500 capitalize">
                            {tpl.type}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-600">{tpl.tagline}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t border-neutral-200 space-y-3">
              <label className="text-xs font-semibold text-neutral-900 block">
                Accent Color
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {ACCENT_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, accentColor: hex }))}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select color ${hex}`}
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                      draft.accentColor === hex
                        ? 'border-neutral-950 scale-110'
                        : 'border-white ring-1 ring-neutral-200'
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => setDraft((p) => ({ ...p, accentColor: e.target.value }))}
                  className="w-10 h-8 rounded border border-neutral-200 cursor-pointer"
                />
                <span className="font-mono-tabular text-xs text-neutral-600">
                  {draft.accentColor}
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900">Portfolio Projects</h3>
                <p className="text-xs text-neutral-500">
                  Visitors can click any project to inspect full details in a lightbox.
                </p>
              </div>
              <button
                type="button"
                onClick={addProject}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Project</span>
              </button>
            </div>

            {draft.projects.length === 0 ? (
              <p className="text-sm text-neutral-500 py-8 text-center border border-dashed border-neutral-300 rounded-xl">
                No projects added yet. Click &ldquo;Add Project&rdquo; to showcase your work.
              </p>
            ) : (
              <div className="space-y-6">
                {draft.projects.map((proj, idx) => (
                  <div
                    key={proj.id}
                    className="p-5 rounded-xl border border-neutral-200 bg-neutral-50/60 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-neutral-700">
                        Project #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            projects: p.projects.filter((x) => x.id !== proj.id),
                          }))
                        }
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        value={proj.title}
                        onChange={(e) => {
                          const next = [...draft.projects];
                          next[idx] = { ...proj, title: e.target.value };
                          setDraft((p) => ({ ...p, projects: next }));
                        }}
                        placeholder="Project Title"
                        className="px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                      />
                      <input
                        type="text"
                        value={proj.category}
                        onChange={(e) => {
                          const next = [...draft.projects];
                          next[idx] = { ...proj, category: e.target.value };
                          setDraft((p) => ({ ...p, projects: next }));
                        }}
                        placeholder="Category (e.g. Brand Identity)"
                        className="px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                      />
                      <input
                        type="text"
                        value={proj.client}
                        onChange={(e) => {
                          const next = [...draft.projects];
                          next[idx] = { ...proj, client: e.target.value };
                          setDraft((p) => ({ ...p, projects: next }));
                        }}
                        placeholder="Client / Organization"
                        className="px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={proj.year}
                          onChange={(e) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, year: e.target.value };
                            setDraft((p) => ({ ...p, projects: next }));
                          }}
                          placeholder="Year"
                          className="px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                        />
                        <input
                          type="url"
                          value={proj.liveUrl}
                          onChange={(e) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, liveUrl: e.target.value };
                            setDraft((p) => ({ ...p, projects: next }));
                          }}
                          placeholder="Live Link (https://...)"
                          className="px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                        />
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={proj.description}
                      onChange={(e) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, description: e.target.value };
                        setDraft((p) => ({ ...p, projects: next }));
                      }}
                      placeholder="Project description & outcome"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                    />

                    <MediaUploader
                      label="Project Thumbnail"
                      value={proj.imageUrl}
                      onChange={(url) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, imageUrl: url };
                        setDraft((p) => ({ ...p, projects: next }));
                      }}
                      folder={`portfolios/${draft.ownerUid}/projects`}
                      maxDim={900}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'services' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900">
                  Services &amp; Packages
                </h3>
                <p className="text-xs text-neutral-500">
                  Ideal for client pricing, freelance sprints, or business offerings.
                </p>
              </div>
              <button
                type="button"
                onClick={addService}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Service</span>
              </button>
            </div>

            <div className="space-y-4">
              {draft.services.map((svc, idx) => (
                <div
                  key={svc.id}
                  className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/60 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-700">
                      Service #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          services: p.services.filter((x) => x.id !== svc.id),
                        }))
                      }
                      className="text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={svc.title}
                      onChange={(e) => {
                        const next = [...draft.services];
                        next[idx] = { ...svc, title: e.target.value };
                        setDraft((p) => ({ ...p, services: next }));
                      }}
                      placeholder="Service Title"
                      className="px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                    />
                    <input
                      type="text"
                      value={svc.price}
                      onChange={(e) => {
                        const next = [...draft.services];
                        next[idx] = { ...svc, price: e.target.value };
                        setDraft((p) => ({ ...p, services: next }));
                      }}
                      placeholder="Price (e.g. ৳45,000 / project)"
                      className="px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={svc.description}
                    onChange={(e) => {
                      const next = [...draft.services];
                      next[idx] = { ...svc, description: e.target.value };
                      setDraft((p) => ({ ...p, services: next }));
                    }}
                    placeholder="Service description"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                  />
                  <input
                    type="text"
                    value={svc.deliverables.join(', ')}
                    onChange={(e) => {
                      const next = [...draft.services];
                      next[idx] = {
                        ...svc,
                        deliverables: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      };
                      setDraft((p) => ({ ...p, services: next }));
                    }}
                    placeholder="Deliverables (comma separated)"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-white"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'experience' && (
          <div className="space-y-8">
            {/* Skills */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-900 block">
                Skills &amp; Core Disciplines (comma separated)
              </label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="Product Design, React, Brand Architecture, Typography"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200"
              />
            </div>

            {/* Experience */}
            <div className="space-y-4 pt-4 border-t border-neutral-200">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-neutral-900">Experience Timeline</h3>
                <button
                  type="button"
                  onClick={addExperience}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-neutral-200 hover:bg-neutral-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Role</span>
                </button>
              </div>
              {draft.experience.map((exp, idx) => (
                <div
                  key={exp.id}
                  className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/60 space-y-3"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) => {
                        const next = [...draft.experience];
                        next[idx] = { ...exp, role: e.target.value };
                        setDraft((p) => ({ ...p, experience: next }));
                      }}
                      placeholder="Role / Title"
                      className="px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                    />
                    <input
                      type="text"
                      value={exp.organization}
                      onChange={(e) => {
                        const next = [...draft.experience];
                        next[idx] = { ...exp, organization: e.target.value };
                        setDraft((p) => ({ ...p, experience: next }));
                      }}
                      placeholder="Company / Organization"
                      className="px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={exp.period}
                        onChange={(e) => {
                          const next = [...draft.experience];
                          next[idx] = { ...exp, period: e.target.value };
                          setDraft((p) => ({ ...p, experience: next }));
                        }}
                        placeholder="2022 — Present"
                        className="flex-1 px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            experience: p.experience.filter((x) => x.id !== exp.id),
                          }))
                        }
                        className="p-2 text-neutral-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={exp.summary}
                    onChange={(e) => {
                      const next = [...draft.experience];
                      next[idx] = { ...exp, summary: e.target.value };
                      setDraft((p) => ({ ...p, experience: next }));
                    }}
                    placeholder="Summary"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-white"
                  />
                </div>
              ))}
            </div>

            {/* Testimonials */}
            <div className="space-y-4 pt-4 border-t border-neutral-200">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-neutral-900">Client Testimonials</h3>
                <button
                  type="button"
                  onClick={addTestimonial}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-neutral-200 hover:bg-neutral-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Review</span>
                </button>
              </div>
              {draft.testimonials.map((t, idx) => (
                <div
                  key={t.id}
                  className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/60 space-y-3"
                >
                  <textarea
                    rows={2}
                    value={t.quote}
                    onChange={(e) => {
                      const next = [...draft.testimonials];
                      next[idx] = { ...t, quote: e.target.value };
                      setDraft((p) => ({ ...p, testimonials: next }));
                    }}
                    placeholder="Client quote"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={t.author}
                      onChange={(e) => {
                        const next = [...draft.testimonials];
                        next[idx] = { ...t, author: e.target.value };
                        setDraft((p) => ({ ...p, testimonials: next }));
                      }}
                      placeholder="Author Name"
                      className="px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-white"
                    />
                    <input
                      type="text"
                      value={t.role}
                      onChange={(e) => {
                        const next = [...draft.testimonials];
                        next[idx] = { ...t, role: e.target.value };
                        setDraft((p) => ({ ...p, testimonials: next }));
                      }}
                      placeholder="Role"
                      className="px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-white"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={t.company}
                        onChange={(e) => {
                          const next = [...draft.testimonials];
                          next[idx] = { ...t, company: e.target.value };
                          setDraft((p) => ({ ...p, testimonials: next }));
                        }}
                        placeholder="Company"
                        className="flex-1 px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            testimonials: p.testimonials.filter((x) => x.id !== t.id),
                          }))
                        }
                        className="p-2 text-neutral-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">Public Contact Email</label>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">Phone / WhatsApp</label>
                <input
                  type="text"
                  value={draft.phone}
                  onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">Location</label>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => setDraft((p) => ({ ...p, location: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-700">Website URL</label>
                <input
                  type="url"
                  value={draft.socials.website || ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      socials: { ...p.socials, website: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-4 border-t border-neutral-200">
              {(
                [
                  ['linkedin', 'LinkedIn URL'],
                  ['github', 'GitHub URL'],
                  ['behance', 'Behance URL'],
                  ['dribbble', 'Dribbble URL'],
                  ['facebook', 'Facebook URL'],
                  ['instagram', 'Instagram URL'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <label className="text-[11px] font-medium text-neutral-600">{label}</label>
                  <input
                    type="url"
                    value={draft.socials[key] || ''}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        socials: { ...p.socials, [key]: e.target.value },
                      }))
                    }
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200"
                  />
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-neutral-200 space-y-3">
              <h3 className="text-xs font-semibold text-neutral-900">Visible Portfolio Sections</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    ['showMetrics', 'Metrics Row'],
                    ['showProjects', 'Projects'],
                    ['showServices', 'Services'],
                    ['showExperience', 'Experience'],
                    ['showSkills', 'Skills'],
                    ['showTestimonials', 'Testimonials'],
                    ['showContactForm', 'Contact Form'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 p-3 rounded-lg border border-neutral-200 text-xs font-medium cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={draft.sections[key]}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          sections: { ...p.sections, [key]: e.target.checked },
                        }))
                      }
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
