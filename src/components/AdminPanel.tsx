import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CreditCard,
  Database,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  createStarterPortfolio,
  sanitizeUsername,
} from '../data/defaults';
import {
  createManualPaymentRecord,
  deletePortfolio,
  listAllPayments,
  listAllPortfolios,
  listAllUsers,
  reviewPaymentRequest,
  savePortfolio,
  saveSiteSettings,
  seedDefaultsToFirestore,
  updateUserSubscription,
} from '../lib/firestoreService';
import { AppRoute } from '../lib/router';
import {
  PaymentRequest,
  PortfolioData,
  PortfolioType,
  SiteSettings,
  SubscriptionStatus,
  UserProfile,
} from '../types/portfolio';
import { MediaUploader } from './MediaUploader';
import { PortfolioEditor } from './PortfolioEditor';

interface AdminPanelProps {
  adminProfile: UserProfile;
  siteSettings: SiteSettings;
  initialTab?: 'overview' | 'users' | 'payments' | 'settings' | 'deploy';
  onSettingsUpdated: (next: SiteSettings) => void;
  onNavigate: (route: AppRoute) => void;
}

type AdminTab = 'overview' | 'users' | 'payments' | 'settings' | 'deploy';

const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() { return request.auth != null; }
    function isAdmin() {
      return isSignedIn() && (
        request.auth.token.email == 'klorixtech@gmail.com' ||
        (exists(/databases/$(database)/documents/users/$(request.auth.uid)) &&
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin')
      );
    }
    function isOwner(uid) { return isSignedIn() && request.auth.uid == uid; }

    match /siteSettings/{docId} { allow read: if true; allow write: if isAdmin(); }
    match /users/{uid} {
      allow read: if isOwner(uid) || isAdmin();
      allow create: if (isOwner(uid) && request.resource.data.role == 'user') || isAdmin();
      allow update: if isAdmin() || (isOwner(uid) && request.resource.data.role == resource.data.role && request.resource.data.subscriptionStatus == resource.data.subscriptionStatus);
      allow delete: if isAdmin();
    }
    match /portfolios/{portfolioId} {
      allow read: if resource == null || resource.data.isPublished == true || isOwner(resource.data.ownerUid) || isAdmin();
      allow create: if isAdmin() || (isSignedIn() && request.resource.data.ownerUid == request.auth.uid);
      allow update: if isAdmin() || (isOwner(resource.data.ownerUid) && request.resource.data.ownerUid == resource.data.ownerUid);
      allow delete: if isAdmin() || isOwner(resource.data.ownerUid);
    }
    match /payments/{paymentId} {
      allow read: if isAdmin() || (isSignedIn() && resource.data.uid == request.auth.uid);
      allow create: if isSignedIn() && request.resource.data.uid == request.auth.uid && request.resource.data.status == 'pending';
      allow update, delete: if isAdmin();
    }
    match /inquiries/{inquiryId} {
      allow create: if request.resource.data.senderName is string && request.resource.data.message is string;
      allow read, update, delete: if isAdmin() || (isSignedIn() && resource.data.ownerUid == request.auth.uid);
    }
    match /test/{docId} { allow read: if true; }
  }
}`;

export const AdminPanel: React.FC<AdminPanelProps> = ({
  adminProfile,
  siteSettings,
  initialTab = 'overview',
  onSettingsUpdated,
  onNavigate,
}) => {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [portfolios, setPortfolios] = useState<PortfolioData[]>([]);
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  // Search & filters
  const [userSearch, setUserSearch] = useState('');
  const [subFilter, setSubFilter] = useState<'all' | SubscriptionStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  // Impersonated Portfolio Editor
  const [editingPortfolio, setEditingPortfolio] = useState<PortfolioData | null>(null);

  // Create Client Portfolio Modal
  const [showCreateClient, setShowCreateClient] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientUsername, setNewClientUsername] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientType, setNewClientType] = useState<PortfolioType>('personal');

  // Manage Subscription Modal
  const [subModalUser, setSubModalUser] = useState<UserProfile | null>(null);
  const [subModalStatus, setSubModalStatus] = useState<SubscriptionStatus>('active');
  const [subModalPlanId, setSubModalPlanId] = useState(siteSettings.plans[0]?.id || '');
  const [subModalDays, setSubModalDays] = useState(30);

  // Site Settings Form
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const domain = settingsDraft.domain || 'portfolio.sites.bd';

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setErrorBanner('');
    try {
      const [uList, pList, payList] = await Promise.all([
        listAllUsers(),
        listAllPortfolios(),
        listAllPayments(),
      ]);
      setUsers(uList);
      setPortfolios(pList);
      setPayments(payList);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorBanner(
        msg.includes('permissions')
          ? 'Firestore security rules blocked reading admin collections. Open the "Firebase & Deploy" tab and publish the provided firestore.rules in your Firebase Console.'
          : msg
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const totalRevenueBdt = payments
    .filter((p) => p.status === 'approved')
    .reduce((sum, p) => sum + (Number(p.amountBdt) || 0), 0);
  const pendingPaymentsCount = payments.filter((p) => p.status === 'pending').length;
  const activeSubsCount = users.filter((u) => u.subscriptionStatus === 'active').length;
  const totalViews = portfolios.reduce((sum, p) => sum + (Number(p.views) || 0), 0);

  const handleOpenEditorForPortfolio = async (targetUsername: string, fallbackUser?: UserProfile) => {
    const existing = portfolios.find((p) => p.username === targetUsername);
    if (existing) {
      setEditingPortfolio(existing);
      return;
    }
    if (fallbackUser) {
      const starter = createStarterPortfolio({
        ownerUid: fallbackUser.uid,
        ownerEmail: fallbackUser.email,
        username: fallbackUser.username,
        brandName: fallbackUser.displayName,
      });
      const saved = await savePortfolio(starter);
      setPortfolios((prev) => [saved, ...prev]);
      setEditingPortfolio(saved);
    }
  };

  const handleCreateClientPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeUsername(newClientUsername || newClientName);
    if (!clean) return;
    const starter = createStarterPortfolio({
      ownerUid: `client-${Date.now()}`,
      ownerEmail: newClientEmail.trim() || adminProfile.email,
      username: clean,
      brandName: newClientName.trim() || clean,
      portfolioType: newClientType,
    });
    starter.isPublished = true;
    const saved = await savePortfolio(starter);
    setPortfolios((prev) => [saved, ...prev]);
    setShowCreateClient(false);
    setNewClientName('');
    setNewClientUsername('');
    setNewClientEmail('');
    setEditingPortfolio(saved);
    setStatusBanner(`Created and opened portfolio ${domain}/${saved.username}`);
  };

  const handleSaveSubscriptionOverride = async () => {
    if (!subModalUser) return;
    const plan = siteSettings.plans.find((p) => p.id === subModalPlanId);
    const now = new Date();
    const end = new Date(now.getTime() + subModalDays * 24 * 60 * 60 * 1000).toISOString();

    await updateUserSubscription(subModalUser.uid, {
      subscriptionStatus: subModalStatus,
      planId: plan?.id || subModalPlanId,
      planName: plan?.name || 'Custom Admin Plan',
      subscriptionStart: now.toISOString(),
      subscriptionEnd: subModalStatus === 'active' ? end : undefined,
    });

    // Sync portfolio publish state if active
    const userPort = portfolios.find((p) => p.ownerUid === subModalUser.uid);
    if (userPort && subModalStatus === 'active' && !userPort.isPublished) {
      await savePortfolio({ ...userPort, isPublished: true });
    }

    setSubModalUser(null);
    setStatusBanner(`Updated subscription for ${subModalUser.email} to ${subModalStatus}.`);
    await loadAdminData();
  };

  const handleReviewPayment = async (
    payment: PaymentRequest,
    decision: 'approved' | 'rejected'
  ) => {
    const plan = siteSettings.plans.find((p) => p.id === payment.planId);
    await reviewPaymentRequest({
      payment,
      decision,
      adminNote: decision === 'approved' ? 'Verified by Admin' : 'Invalid transaction ID',
      durationDays: plan?.durationDays ?? 30,
    });
    setStatusBanner(`Payment ${payment.transactionId} marked as ${decision}.`);
    await loadAdminData();
  };

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setStatusBanner('');
    try {
      await saveSiteSettings(settingsDraft);
      onSettingsUpdated(settingsDraft);
      setStatusBanner('Site branding, logo, plans, and payment settings saved.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    setErrorBanner('');
    try {
      await seedDefaultsToFirestore();
      setStatusBanner('Default site settings and sample portfolios published to Firestore.');
      await loadAdminData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to seed Firestore.');
    } finally {
      setSeeding(false);
    }
  };

  const filteredPortfolios = portfolios.filter((p) => {
    const owner = users.find((u) => u.uid === p.ownerUid);
    const matchesSearch =
      !userSearch ||
      p.username.toLowerCase().includes(userSearch.toLowerCase()) ||
      p.brandName.toLowerCase().includes(userSearch.toLowerCase()) ||
      p.ownerEmail.toLowerCase().includes(userSearch.toLowerCase());
    const matchesSub =
      subFilter === 'all' || (owner?.subscriptionStatus ?? 'none') === subFilter;
    return matchesSearch && matchesSub;
  });

  const filteredPayments = payments.filter((p) =>
    paymentFilter === 'all' ? true : p.status === paymentFilter
  );

  // When Admin is editing a specific user's portfolio
  if (editingPortfolio) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] p-6 lg:p-8">
        <div className="max-w-6xl mx-auto space-y-5">
          <div className="flex items-center justify-between gap-4 bg-neutral-950 text-white px-5 py-3 rounded-xl">
            <div className="text-xs">
              <span className="font-semibold">Admin Customizer Mode</span>
              <span className="text-neutral-400">
                {' '}
                · Editing {editingPortfolio.brandName} ({domain}/{editingPortfolio.username})
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingPortfolio(null);
                loadAdminData();
              }}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white text-neutral-950 cursor-pointer"
            >
              Exit to Admin Panel
            </button>
          </div>

          <PortfolioEditor
            initialPortfolio={editingPortfolio}
            siteSettings={settingsDraft}
            canPublish
            isAdminMode
            onSaved={(updated) => {
              setEditingPortfolio(updated);
              setPortfolios((prev) =>
                prev.map((x) => (x.ownerUid === updated.ownerUid ? updated : x))
              );
            }}
            onNavigate={onNavigate}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-neutral-900 flex flex-col lg:flex-row">
      {/* Admin Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-neutral-950 text-white p-5 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'landing' })}
              className="font-display text-lg font-bold tracking-tight cursor-pointer"
            >
              {settingsDraft.siteName}
            </button>
            <span className="text-[11px] text-neutral-400">Admin</span>
          </div>

          <nav className="space-y-1">
            {(
              [
                ['overview', 'Overview', LayoutDashboard],
                ['users', 'Users & Portfolios', Users],
                ['payments', `Payments (${pendingPaymentsCount})`, CreditCard],
                ['settings', 'Branding & Plans', Settings],
                ['deploy', 'Firebase & Deploy', Database],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  tab === id
                    ? 'bg-white text-neutral-950'
                    : 'text-neutral-300 hover:bg-neutral-900 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-neutral-800 space-y-2 text-xs">
          <p className="text-neutral-400 truncate">{adminProfile.email}</p>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'dashboard' })}
            className="w-full py-2 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-200 font-medium text-left cursor-pointer"
          >
            Open My User Studio
          </button>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <main className="flex-1 min-w-0 p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-neutral-200">
          <div>
            <p className="text-xs text-neutral-500">Admin Control Center · {domain}</p>
            <h1 className="font-display text-2xl font-bold text-neutral-950 capitalize">
              {tab === 'users'
                ? 'Users & Client Portfolios'
                : tab === 'settings'
                  ? 'Platform Branding, Logos & Plans'
                  : tab === 'deploy'
                    ? 'Firebase Rules & GitHub Pages Hosting'
                    : tab}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreateClient(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E40AF] text-white hover:bg-[#1E3A8A] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Client Portfolio</span>
            </button>
          </div>
        </div>

        {statusBanner && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-2">
            <span>{statusBanner}</span>
            <button type="button" onClick={() => setStatusBanner('')} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorBanner && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {errorBanner}
          </div>
        )}

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-neutral-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading admin records...</span>
          </div>
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-neutral-200 rounded-xl p-5">
                    <p className="text-xs text-neutral-500">Registered Accounts</p>
                    <p className="font-display text-3xl font-bold tabular-nums mt-1">
                      {users.length}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      {portfolios.length} portfolios created
                    </p>
                  </div>
                  <div className="bg-white border border-neutral-200 rounded-xl p-5">
                    <p className="text-xs text-neutral-500">Active Subscriptions</p>
                    <p className="font-display text-3xl font-bold tabular-nums mt-1 text-emerald-700">
                      {activeSubsCount}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      {portfolios.filter((p) => p.isPublished).length} published live
                    </p>
                  </div>
                  <div className="bg-white border border-neutral-200 rounded-xl p-5">
                    <p className="text-xs text-neutral-500">Pending Payment Approvals</p>
                    <p className="font-display text-3xl font-bold tabular-nums mt-1 text-amber-700">
                      {pendingPaymentsCount}
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab('payments')}
                      className="text-xs font-semibold text-[#1E40AF] hover:underline mt-1 cursor-pointer"
                    >
                      Review queue
                    </button>
                  </div>
                  <div className="bg-white border border-neutral-200 rounded-xl p-5">
                    <p className="text-xs text-neutral-500">Approved Revenue</p>
                    <p className="font-display text-3xl font-bold tabular-nums mt-1">
                      ৳{totalRevenueBdt.toLocaleString()}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1 tabular-nums">
                      {totalViews.toLocaleString()} total portfolio views
                    </p>
                  </div>
                </div>

                {/* Recent Pending Payments Quick Action */}
                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold">Recent Payment Requests</h2>
                    <button
                      type="button"
                      onClick={() => setTab('payments')}
                      className="text-xs font-semibold text-[#1E40AF] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  {payments.slice(0, 5).length === 0 ? (
                    <p className="text-xs text-neutral-500">No payments submitted yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-neutral-200 text-neutral-500">
                          <tr>
                            <th className="py-2.5 pr-4 font-medium">User</th>
                            <th className="py-2.5 pr-4 font-medium">Plan</th>
                            <th className="py-2.5 pr-4 font-medium">TrxID</th>
                            <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                            <th className="py-2.5 font-medium text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                          {payments.slice(0, 5).map((pay) => (
                            <tr key={pay.id}>
                              <td className="py-3 pr-4">
                                <span className="font-semibold text-neutral-900">
                                  {pay.username}
                                </span>
                                <span className="text-neutral-500 block">{pay.userEmail}</span>
                              </td>
                              <td className="py-3 pr-4">{pay.planName}</td>
                              <td className="py-3 pr-4 font-mono-tabular">{pay.transactionId}</td>
                              <td className="py-3 pr-4 text-right font-mono-tabular">
                                ৳{pay.amountBdt.toLocaleString()}
                              </td>
                              <td className="py-3 text-right capitalize font-semibold">
                                {pay.status}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* USERS & PORTFOLIOS TAB */}
            {tab === 'users' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[240px] max-w-md">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search username, brand name, or email..."
                      className="w-full pl-9 pr-3.5 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                    />
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-neutral-200/70 rounded-lg">
                    {(['all', 'active', 'pending', 'none', 'suspended'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSubFilter(s)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                          subFilter === s
                            ? 'bg-white text-neutral-950 shadow-xs'
                            : 'text-neutral-600'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                        <tr>
                          <th className="py-3 px-4 font-medium">Portfolio &amp; Owner</th>
                          <th className="py-3 px-4 font-medium">URL Slug</th>
                          <th className="py-3 px-4 font-medium">Template</th>
                          <th className="py-3 px-4 font-medium">Subscription</th>
                          <th className="py-3 px-4 font-medium text-right">Views</th>
                          <th className="py-3 px-4 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {filteredPortfolios.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-10 text-center text-neutral-500">
                              No portfolios match this filter.
                            </td>
                          </tr>
                        ) : (
                          filteredPortfolios.map((port) => {
                            const owner = users.find((u) => u.uid === port.ownerUid);
                            const subStatus = owner?.subscriptionStatus ?? 'active';
                            return (
                              <tr key={port.username} className="hover:bg-neutral-50/70">
                                <td className="py-3.5 px-4">
                                  <p className="font-semibold text-neutral-950">{port.brandName}</p>
                                  <p className="text-neutral-500">{port.ownerEmail}</p>
                                </td>
                                <td className="py-3.5 px-4 font-mono-tabular">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onNavigate({ view: 'portfolio', username: port.username })
                                    }
                                    className="inline-flex items-center gap-1 text-[#1E40AF] hover:underline cursor-pointer"
                                  >
                                    <span>/{port.username}</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </button>
                                  <span className="block text-[11px] text-neutral-400">
                                    {port.isPublished ? 'Published' : 'Draft'}
                                  </span>
                                  {port.customDomain && (
                                    <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                                      <span className="text-neutral-700 font-medium">
                                        {port.customDomain}
                                      </span>
                                      <span
                                        className={
                                          port.customDomainStatus === 'verified'
                                            ? 'text-emerald-700 font-semibold'
                                            : 'text-amber-700 font-semibold'
                                        }
                                      >
                                        ({port.customDomainStatus || 'pending'})
                                      </span>
                                      {port.customDomainStatus !== 'verified' && (
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            const updated = await savePortfolio({
                                              ...port,
                                              customDomainStatus: 'verified',
                                            });
                                            setPortfolios((prev) =>
                                              prev.map((x) =>
                                                x.username === updated.username ? updated : x
                                              )
                                            );
                                            setStatusBanner(
                                              `Verified custom domain ${updated.customDomain}`
                                            );
                                          }}
                                          className="text-[#1E40AF] underline cursor-pointer"
                                        >
                                          Verify
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 capitalize">
                                  {port.templateId} · {port.portfolioType}
                                </td>
                                <td className="py-3.5 px-4">
                                  <span
                                    className={`font-semibold capitalize ${
                                      subStatus === 'active'
                                        ? 'text-emerald-700'
                                        : subStatus === 'pending'
                                          ? 'text-amber-700'
                                          : subStatus === 'suspended'
                                            ? 'text-red-600'
                                            : 'text-neutral-500'
                                    }`}
                                  >
                                    {subStatus}
                                  </span>
                                  {owner?.planName && (
                                    <span className="block text-[11px] text-neutral-400">
                                      {owner.planName}
                                    </span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 text-right font-mono-tabular">
                                  {(port.views || 0).toLocaleString()}
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOpenEditorForPortfolio(port.username, owner)
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-neutral-200 bg-white hover:bg-neutral-50 font-semibold text-neutral-900 cursor-pointer"
                                    >
                                      <Pencil className="w-3 h-3" />
                                      <span>Edit</span>
                                    </button>
                                    {owner && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSubModalUser(owner);
                                          setSubModalStatus(owner.subscriptionStatus);
                                          setSubModalPlanId(
                                            owner.planId || siteSettings.plans[0]?.id || ''
                                          );
                                        }}
                                        className="px-2.5 py-1.5 rounded-md border border-neutral-200 bg-white hover:bg-neutral-50 font-semibold text-[#1E40AF] cursor-pointer"
                                      >
                                        Plan
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await deletePortfolio(port.username);
                                        setPortfolios((prev) =>
                                          prev.filter((x) => x.username !== port.username)
                                        );
                                        setStatusBanner(`Deleted /${port.username}`);
                                      }}
                                      aria-label={`Delete ${port.username}`}
                                      className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* PAYMENTS TAB */}
            {tab === 'payments' && (
              <div className="space-y-4">
                <div className="flex items-center gap-1 p-1 bg-neutral-200/70 rounded-lg w-fit">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPaymentFilter(st)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                        paymentFilter === st
                          ? 'bg-white text-neutral-950 shadow-xs'
                          : 'text-neutral-600'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                        <tr>
                          <th className="py-3 px-4 font-medium">Subscriber</th>
                          <th className="py-3 px-4 font-medium">Plan &amp; Method</th>
                          <th className="py-3 px-4 font-medium">Sender &amp; TrxID</th>
                          <th className="py-3 px-4 font-medium text-right">Amount</th>
                          <th className="py-3 px-4 font-medium">Status</th>
                          <th className="py-3 px-4 font-medium text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {filteredPayments.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-10 text-center text-neutral-500">
                              No payments in this queue.
                            </td>
                          </tr>
                        ) : (
                          filteredPayments.map((pay) => (
                            <tr key={pay.id}>
                              <td className="py-3.5 px-4">
                                <p className="font-semibold text-neutral-950">/{pay.username}</p>
                                <p className="text-neutral-500">{pay.userEmail}</p>
                              </td>
                              <td className="py-3.5 px-4">
                                <p className="font-medium">{pay.planName}</p>
                                <p className="text-neutral-500">{pay.method}</p>
                              </td>
                              <td className="py-3.5 px-4 font-mono-tabular">
                                <p>{pay.transactionId}</p>
                                <p className="text-neutral-500">{pay.senderNumber}</p>
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold">
                                ৳{pay.amountBdt.toLocaleString()}
                              </td>
                              <td className="py-3.5 px-4 capitalize font-semibold">
                                <span
                                  className={
                                    pay.status === 'approved'
                                      ? 'text-emerald-700'
                                      : pay.status === 'rejected'
                                        ? 'text-red-600'
                                        : 'text-amber-700'
                                  }
                                >
                                  {pay.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                {pay.status === 'pending' ? (
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleReviewPayment(pay, 'approved')}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 text-white font-semibold hover:bg-emerald-800 cursor-pointer"
                                    >
                                      <Check className="w-3 h-3" />
                                      <span>Approve</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleReviewPayment(pay, 'rejected')}
                                      className="px-2.5 py-1.5 rounded-md border border-red-200 text-red-600 font-semibold hover:bg-red-50 cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-neutral-400">
                                    {pay.reviewedAt
                                      ? new Date(pay.reviewedAt).toLocaleDateString()
                                      : 'Reviewed'}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* BRANDING & PLANS SETTINGS TAB */}
            {tab === 'settings' && (
              <form onSubmit={handleSaveSiteSettings} className="space-y-6">
                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
                  <h2 className="font-display text-lg font-bold">Platform Identity &amp; Media</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-neutral-700">Platform Name</label>
                      <input
                        type="text"
                        value={settingsDraft.siteName}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, siteName: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-neutral-700">Primary Domain</label>
                      <input
                        type="text"
                        value={settingsDraft.domain}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, domain: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 text-sm font-mono-tabular rounded-lg border border-neutral-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-neutral-700">Support Email</label>
                      <input
                        type="email"
                        value={settingsDraft.supportEmail}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, supportEmail: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-neutral-700">Footer Copy</label>
                      <input
                        type="text"
                        value={settingsDraft.footerText}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, footerText: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs font-medium text-neutral-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsDraft.requireSubscriptionToPublish}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({
                          ...s,
                          requireSubscriptionToPublish: e.target.checked,
                        }))
                      }
                    />
                    <span>Require active subscription before users can publish live</span>
                  </label>

                  <div className="pt-4 border-t border-neutral-200 grid grid-cols-1 gap-6">
                    <MediaUploader
                      label="Platform Header Logo (Manual Admin Upload)"
                      value={settingsDraft.logoUrl}
                      onChange={(url) => setSettingsDraft((s) => ({ ...s, logoUrl: url }))}
                      folder="site/logo"
                      maxDim={400}
                    />
                    <MediaUploader
                      label="Landing Hero Showcase Image"
                      value={settingsDraft.heroImageUrl}
                      onChange={(url) => setSettingsDraft((s) => ({ ...s, heroImageUrl: url }))}
                      folder="site/hero"
                      maxDim={1200}
                    />
                  </div>
                </div>

                {/* Subscription Plans Editor */}
                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold">Subscription Plans</h2>
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsDraft((s) => ({
                          ...s,
                          plans: [
                            ...s.plans,
                            {
                              id: `plan-${Date.now()}`,
                              name: 'New Plan',
                              audience: 'For creators',
                              priceBdt: 499,
                              priceUsd: 5,
                              billingCycle: 'monthly',
                              durationDays: 30,
                              features: ['Custom URL', 'All Templates'],
                              isActive: true,
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-neutral-200 hover:bg-neutral-50 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Plan</span>
                    </button>
                  </div>

                  <div className="space-y-4">
                    {settingsDraft.plans.map((plan, idx) => (
                      <div
                        key={plan.id}
                        className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/50 space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <input
                            type="text"
                            value={plan.name}
                            onChange={(e) => {
                              const next = [...settingsDraft.plans];
                              next[idx] = { ...plan, name: e.target.value };
                              setSettingsDraft((s) => ({ ...s, plans: next }));
                            }}
                            placeholder="Plan Name"
                            className="px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
                          />
                          <input
                            type="number"
                            value={plan.priceBdt}
                            onChange={(e) => {
                              const next = [...settingsDraft.plans];
                              next[idx] = { ...plan, priceBdt: Number(e.target.value) };
                              setSettingsDraft((s) => ({ ...s, plans: next }));
                            }}
                            placeholder="BDT Price"
                            className="px-3 py-2 text-sm font-mono-tabular rounded-lg border border-neutral-200 bg-white"
                          />
                          <input
                            type="number"
                            value={plan.durationDays}
                            onChange={(e) => {
                              const next = [...settingsDraft.plans];
                              next[idx] = { ...plan, durationDays: Number(e.target.value) };
                              setSettingsDraft((s) => ({ ...s, plans: next }));
                            }}
                            placeholder="Days"
                            className="px-3 py-2 text-sm font-mono-tabular rounded-lg border border-neutral-200 bg-white"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-xs flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={plan.isActive}
                                onChange={(e) => {
                                  const next = [...settingsDraft.plans];
                                  next[idx] = { ...plan, isActive: e.target.checked };
                                  setSettingsDraft((s) => ({ ...s, plans: next }));
                                }}
                              />
                              <span>Active</span>
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setSettingsDraft((s) => ({
                                  ...s,
                                  plans: s.plans.filter((x) => x.id !== plan.id),
                                }))
                              }
                              className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={plan.features.join(', ')}
                          onChange={(e) => {
                            const next = [...settingsDraft.plans];
                            next[idx] = {
                              ...plan,
                              features: e.target.value
                                .split(',')
                                .map((f) => f.trim())
                                .filter(Boolean),
                            };
                            setSettingsDraft((s) => ({ ...s, plans: next }));
                          }}
                          placeholder="Features (comma separated)"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Payment Accounts Editor */}
                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold">
                    Payment Receiving Accounts (bKash / Nagad / Bank)
                  </h2>
                  <div className="space-y-3">
                    {settingsDraft.paymentMethods.map((pm, idx) => (
                      <div
                        key={pm.id}
                        className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/50 grid grid-cols-1 md:grid-cols-3 gap-3"
                      >
                        <input
                          type="text"
                          value={pm.label}
                          onChange={(e) => {
                            const next = [...settingsDraft.paymentMethods];
                            next[idx] = { ...pm, label: e.target.value };
                            setSettingsDraft((s) => ({ ...s, paymentMethods: next }));
                          }}
                          className="px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-white"
                        />
                        <input
                          type="text"
                          value={pm.accountNumber}
                          onChange={(e) => {
                            const next = [...settingsDraft.paymentMethods];
                            next[idx] = { ...pm, accountNumber: e.target.value };
                            setSettingsDraft((s) => ({ ...s, paymentMethods: next }));
                          }}
                          className="px-3 py-2 text-xs font-mono-tabular rounded-lg border border-neutral-200 bg-white"
                        />
                        <input
                          type="text"
                          value={pm.instructions}
                          onChange={(e) => {
                            const next = [...settingsDraft.paymentMethods];
                            next[idx] = { ...pm, instructions: e.target.value };
                            setSettingsDraft((s) => ({ ...s, paymentMethods: next }));
                          }}
                          className="px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-3 text-xs font-semibold rounded-lg bg-[#1E40AF] text-white hover:bg-[#1E3A8A] cursor-pointer disabled:opacity-60"
                >
                  {savingSettings ? 'Saving Settings...' : 'Save All Site Settings'}
                </button>
              </form>
            )}

            {/* FIREBASE & DEPLOY TAB */}
            {tab === 'deploy' && (
              <div className="space-y-6">
                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold">
                    1. Initialize Firestore Defaults
                  </h2>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Click below to push the default Site Settings, Subscription Plans, and Showcase
                    Portfolios directly into your Firebase project (<code>portfolio-597ea</code>).
                  </p>
                  <button
                    type="button"
                    onClick={handleSeedDefaults}
                    disabled={seeding}
                    className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 cursor-pointer disabled:opacity-60"
                  >
                    {seeding ? 'Publishing...' : 'Publish Default Settings & Sample Portfolios'}
                  </button>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
                  <h2 className="font-display text-lg font-bold">
                    2. Firebase Firestore Security Rules (portfolio-597ea)
                  </h2>
                  <p className="text-xs text-neutral-600">
                    In Firebase Console → Firestore Database → Rules, paste these rules so{' '}
                    <code>klorixtech@gmail.com</code> has full Admin access and published
                    portfolios are readable at <code>{domain}/username</code>:
                  </p>
                  <pre className="p-4 rounded-xl bg-neutral-950 text-neutral-100 text-[11px] font-mono-tabular overflow-x-auto leading-relaxed">
                    {FIRESTORE_RULES_SNIPPET}
                  </pre>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-2 text-xs text-neutral-700 leading-relaxed">
                  <h2 className="font-display text-lg font-bold text-neutral-950">
                    3. GitHub Pages + Custom Domain ({domain})
                  </h2>
                  <p>
                    • Push this repository to GitHub (<code>main</code> branch). The included{' '}
                    <code>.github/workflows/deploy.yml</code> compiles the app into static HTML, CSS,
                    and JS inside <code>dist/</code> and auto-configures your repository subpath (for
                    example <code>/Klorix-Portfolio/</code>) or custom domain.
                  </p>
                  <p>
                    • <strong>Important:</strong> In your GitHub repo → Settings → Pages → Build and
                    deployment → <strong>Source</strong>, select <strong>GitHub Actions</strong>{' '}
                    (do <strong>not</strong> select &ldquo;Deploy from a branch / root&rdquo;, or
                    the raw uncompiled page will stay blank).
                  </p>
                  <p>
                    • In Firebase Console → Authentication → Settings → Authorized Domains, add both{' '}
                    <code>klorixtech.github.io</code> and your custom domain (<code>{domain}</code>)
                    so Google Sign-In works everywhere.
                  </p>
                  <p>
                    • <strong>User Custom Domains (SSL):</strong> GitHub Pages issues SSL for 1
                    domain per repo (<code>portfolio.sites.bd</code>). To allow unlimited clients to
                    bind their own domains (e.g. <code>www.client.com</code>) with automatic HTTPS,
                    route traffic through <strong>Cloudflare for SaaS (Custom Hostnames)</strong> or
                    deploy the built <code>dist/</code> folder to <strong>Firebase Hosting</strong>{' '}
                    where multiple custom domains are natively supported.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Create Client Portfolio Modal */}
      {showCreateClient && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateClientPortfolio}
            className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Create Client Portfolio</h3>
              <button
                type="button"
                onClick={() => setShowCreateClient(false)}
                className="p-1 text-neutral-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Client / Business Name</label>
              <input
                type="text"
                required
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                placeholder="e.g. Dhaka Architecture Studio"
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Username ({domain}/username)</label>
              <input
                type="text"
                required
                value={newClientUsername}
                onChange={(e) => setNewClientUsername(sanitizeUsername(e.target.value))}
                placeholder="dhaka-studio"
                className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-neutral-200"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Client Email (Optional)</label>
              <input
                type="email"
                value={newClientEmail}
                onChange={(e) => setNewClientEmail(e.target.value)}
                placeholder="client@example.com"
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['personal', 'business'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setNewClientType(t)}
                  className={`py-2 text-xs font-semibold rounded-lg border capitalize cursor-pointer ${
                    newClientType === t
                      ? 'bg-neutral-900 text-white border-neutral-900'
                      : 'border-neutral-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-xs font-semibold rounded-lg bg-[#1E40AF] text-white cursor-pointer"
            >
              Create &amp; Customize Portfolio
            </button>
          </form>
        </div>
      )}

      {/* Manage User Subscription Modal */}
      {subModalUser && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Manage Subscription</h3>
              <button
                type="button"
                onClick={() => setSubModalUser(null)}
                className="p-1 text-neutral-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-neutral-600">
              {subModalUser.displayName} ({subModalUser.email})
            </p>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Status</label>
              <select
                value={subModalStatus}
                onChange={(e) => setSubModalStatus(e.target.value as SubscriptionStatus)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
              >
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="none">None / Draft</option>
                <option value="expired">Expired</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Plan</label>
              <select
                value={subModalPlanId}
                onChange={(e) => setSubModalPlanId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white"
              >
                {siteSettings.plans.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    {pl.name} (৳{pl.priceBdt})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Duration (Days)</label>
              <input
                type="number"
                value={subModalDays}
                onChange={(e) => setSubModalDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border border-neutral-200"
              />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  const plan = siteSettings.plans.find((p) => p.id === subModalPlanId);
                  await createManualPaymentRecord({
                    uid: subModalUser.uid,
                    userEmail: subModalUser.email,
                    username: subModalUser.username,
                    planId: plan?.id || subModalPlanId,
                    planName: plan?.name || 'Admin Activated',
                    amountBdt: plan?.priceBdt || 0,
                    method: 'Manual Admin Activation',
                    senderNumber: 'Admin',
                    transactionId: `ADM-${Date.now().toString().slice(-6)}`,
                    note: 'Activated manually by Admin',
                    status: 'approved',
                    adminNote: 'Manual activation',
                    durationDays: subModalDays,
                  });
                  setSubModalUser(null);
                  setStatusBanner(`Recorded manual payment and activated ${subModalUser.email}.`);
                  await loadAdminData();
                }}
                className="flex-1 py-2.5 text-xs font-semibold rounded-lg border border-neutral-300 hover:bg-neutral-50 cursor-pointer"
              >
                Activate + Log Payment
              </button>
              <button
                type="button"
                onClick={handleSaveSubscriptionOverride}
                className="flex-1 py-2.5 text-xs font-semibold rounded-lg bg-[#1E40AF] text-white cursor-pointer"
              >
                Save Status
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
