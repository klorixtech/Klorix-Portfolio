import React, { useCallback, useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import {
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Inbox,
  LayoutGrid,
  Loader2,
  LogOut,
  Shield,
} from 'lucide-react';
import { createStarterPortfolio } from '../data/defaults';
import { auth } from '../lib/firebase';
import {
  getPortfolioByUid,
  listPortfolioInquiries,
  listUserPayments,
  markInquiryRead,
  savePortfolio,
  submitPaymentRequest,
} from '../lib/firestoreService';
import { AppRoute } from '../lib/router';
import {
  PaymentRequest,
  PortfolioData,
  PortfolioInquiry,
  SiteSettings,
  UserProfile,
} from '../types/portfolio';
import { PortfolioEditor } from './PortfolioEditor';

interface UserDashboardProps {
  userProfile: UserProfile;
  siteSettings: SiteSettings;
  isAdmin: boolean;
  initialTab?: 'editor' | 'subscription' | 'inquiries';
  onNavigate: (route: AppRoute) => void;
  onRefreshUser: () => Promise<void>;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({
  userProfile,
  siteSettings,
  isAdmin,
  initialTab = 'editor',
  onNavigate,
  onRefreshUser,
}) => {
  const [tab, setTab] = useState<'editor' | 'subscription' | 'inquiries'>(initialTab);
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null);
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [inquiries, setInquiries] = useState<PortfolioInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Payment submission state
  const activePlans = siteSettings.plans.filter((p) => p.isActive);
  const [selectedPlanId, setSelectedPlanId] = useState(activePlans[0]?.id || '');
  const [selectedMethod, setSelectedMethod] = useState(
    siteSettings.paymentMethods[0]?.label || 'bKash'
  );
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [submittingPay, setSubmittingPay] = useState(false);
  const [payFeedback, setPayFeedback] = useState('');

  const domain = siteSettings.domain || 'portfolio.sites.bd';

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      let port = await getPortfolioByUid(userProfile.uid);
      if (!port) {
        const starter = createStarterPortfolio({
          ownerUid: userProfile.uid,
          ownerEmail: userProfile.email,
          username: userProfile.username,
          brandName: userProfile.displayName,
        });
        port = await savePortfolio(starter);
      }
      setPortfolio(port);

      const [payList, inqList] = await Promise.all([
        listUserPayments(userProfile.uid).catch(() => []),
        listPortfolioInquiries(userProfile.uid).catch(() => []),
      ]);
      setPayments(payList);
      setInquiries(inqList);
    } finally {
      setLoading(false);
    }
  }, [userProfile.uid, userProfile.email, userProfile.username, userProfile.displayName]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const canPublish =
    isAdmin ||
    !siteSettings.requireSubscriptionToPublish ||
    userProfile.subscriptionStatus === 'active';

  const shareUrl = `https://${domain}/${portfolio?.username || userProfile.username}`;

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const plan = activePlans.find((p) => p.id === selectedPlanId) || activePlans[0];
    if (!plan) return;
    setSubmittingPay(true);
    setPayFeedback('');
    try {
      await submitPaymentRequest({
        uid: userProfile.uid,
        userEmail: userProfile.email,
        username: portfolio?.username || userProfile.username,
        planId: plan.id,
        planName: plan.name,
        amountBdt: plan.priceBdt,
        method: selectedMethod,
        senderNumber: senderNumber.trim(),
        transactionId: transactionId.trim(),
        note: paymentNote.trim(),
      });
      setSenderNumber('');
      setTransactionId('');
      setPaymentNote('');
      setPayFeedback(
        'Payment submitted. An Admin will verify your Transaction ID and activate your subscription.'
      );
      await onRefreshUser();
      await loadWorkspace();
    } catch (err) {
      setPayFeedback(err instanceof Error ? err.message : 'Failed to submit payment.');
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    onNavigate({ view: 'landing' });
  };

  const unreadInquiries = inquiries.filter((i) => !i.isRead).length;

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-neutral-900 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-neutral-200 p-5 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-2">
            <a
              href={import.meta.env.BASE_URL || '/'}
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ view: 'landing' });
              }}
              className="font-display text-lg font-bold tracking-tight text-neutral-950"
            >
              {siteSettings.siteName}
            </a>
            <span className="text-[11px] font-medium text-neutral-500">Creator Studio</span>
          </div>

          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => setTab('editor')}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                tab === 'editor'
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Portfolio Editor</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('subscription')}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                tab === 'subscription'
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <CreditCard className="w-4 h-4" />
                <span>Subscription</span>
              </span>
              <span className="text-[11px] capitalize opacity-80">
                {userProfile.subscriptionStatus}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab('inquiries')}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                tab === 'inquiries'
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Inbox className="w-4 h-4" />
                <span>Inquiries</span>
              </span>
              {unreadInquiries > 0 && (
                <span className="font-mono-tabular text-[11px] font-bold">
                  {unreadInquiries}
                </span>
              )}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate({ view: 'admin' })}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold rounded-lg text-[#1E40AF] hover:bg-blue-50 transition-colors cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>Admin Panel</span>
              </button>
            )}
          </nav>
        </div>

        <div className="pt-4 border-t border-neutral-200 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-neutral-900 truncate">{userProfile.displayName}</p>
            <p className="text-neutral-500 truncate">{userProfile.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-neutral-600 hover:text-red-600 rounded-lg border border-neutral-200 hover:border-red-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-6 lg:p-8 space-y-6">
        {/* Shareable URL & Subscription Summary Strip */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-neutral-500">
              {canPublish ? 'Your Live Portfolio Address' : 'Draft Workspace'} · Status:{' '}
              <span className="font-semibold text-neutral-900 capitalize">
                {userProfile.subscriptionStatus === 'active'
                  ? `Active (${userProfile.planName})`
                  : userProfile.subscriptionStatus === 'pending'
                    ? 'Pending Payment Verification'
                    : 'Subscription Required to Claim & Publish Domain'}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="font-mono-tabular text-sm font-semibold text-[#1E40AF]">
                {shareUrl}
              </p>
              {portfolio?.customDomain && (
                <p className="font-mono-tabular text-xs text-neutral-600">
                  Custom Domain: {portfolio.customDomain} ({portfolio.customDomainStatus || 'pending'})
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!canPublish ? (
              <button
                type="button"
                onClick={() => setTab('subscription')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E40AF] text-white hover:bg-[#1E3A8A] cursor-pointer whitespace-nowrap shrink-0"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Subscribe to Claim &amp; Publish</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? 'Copied Link' : 'Copy Link'}</span>
              </button>
            )}
            {portfolio && (
              <button
                type="button"
                onClick={() =>
                  onNavigate({ view: 'portfolio', username: portfolio.username })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{canPublish ? 'Open Live URL' : 'Preview Draft'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-neutral-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading your workspace...</span>
          </div>
        ) : (
          <>
            {tab === 'editor' && portfolio && (
              <PortfolioEditor
                initialPortfolio={portfolio}
                siteSettings={siteSettings}
                canPublish={canPublish}
                isAdminMode={isAdmin}
                onSaved={(updated) => setPortfolio(updated)}
                onNavigate={onNavigate}
                onRequestUpgrade={() => setTab('subscription')}
              />
            )}

            {tab === 'subscription' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-xl font-bold text-neutral-950">
                      Activate or Renew Subscription
                    </h2>
                    <p className="text-xs text-neutral-600 mt-1">
                      Select a plan, send payment using one of the accounts below, and submit your
                      Transaction ID for instant Admin approval.
                    </p>
                  </div>

                  {payFeedback && (
                    <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">
                      {payFeedback}
                    </div>
                  )}

                  <form onSubmit={handlePaymentSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-neutral-800">
                        1. Select Plan
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {activePlans.map((plan) => (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={() => setSelectedPlanId(plan.id)}
                            className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                              selectedPlanId === plan.id
                                ? 'border-[#1E40AF] bg-blue-50/40 ring-1 ring-[#1E40AF]'
                                : 'border-neutral-200 hover:border-neutral-400'
                            }`}
                          >
                            <p className="text-xs font-semibold text-neutral-950">{plan.name}</p>
                            <p className="font-display text-lg font-bold tabular-nums mt-1">
                              ৳{plan.priceBdt.toLocaleString()}
                            </p>
                            <p className="text-[11px] text-neutral-500">
                              {plan.durationDays} days
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-neutral-800">
                        2. Payment Method
                      </label>
                      <select
                        value={selectedMethod}
                        onChange={(e) => setSelectedMethod(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 bg-white"
                      >
                        {siteSettings.paymentMethods.map((m) => (
                          <option key={m.id} value={m.label}>
                            {m.label} — {m.accountNumber}
                          </option>
                        ))}
                      </select>

                      {siteSettings.paymentMethods
                        .filter((m) => m.label === selectedMethod)
                        .map((m) => (
                          <div
                            key={m.id}
                            className="p-3.5 rounded-lg bg-neutral-50 border border-neutral-200 text-xs text-neutral-700 space-y-1"
                          >
                            <p className="font-semibold text-neutral-950">
                              Account: <span className="font-mono-tabular">{m.accountNumber}</span> ({m.accountType})
                            </p>
                            <p>{m.instructions}</p>
                          </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-neutral-700">
                          Sender Phone / Account Number
                        </label>
                        <input
                          type="text"
                          required
                          value={senderNumber}
                          onChange={(e) => setSenderNumber(e.target.value)}
                          placeholder="017XX-XXXXXX"
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-neutral-700">
                          Transaction ID (TrxID)
                        </label>
                        <input
                          type="text"
                          required
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value)}
                          placeholder="e.g. BL74K92MPX"
                          className="w-full px-3.5 py-2.5 text-sm font-mono-tabular rounded-lg border border-neutral-200"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-neutral-700">
                        Reference Note (Optional)
                      </label>
                      <input
                        type="text"
                        value={paymentNote}
                        onChange={(e) => setPaymentNote(e.target.value)}
                        placeholder="Any details for the admin team"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingPay}
                      className="px-6 py-3 text-xs font-semibold rounded-lg bg-[#1E40AF] text-white hover:bg-[#1E3A8A] cursor-pointer disabled:opacity-60"
                    >
                      {submittingPay ? 'Submitting...' : 'Submit Payment for Activation'}
                    </button>
                  </form>
                </div>

                {/* Payment History */}
                <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                  <h3 className="font-display text-lg font-bold text-neutral-950">
                    Your Payment History
                  </h3>
                  {payments.length === 0 ? (
                    <p className="text-xs text-neutral-500 py-6">
                      No payment requests submitted yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-neutral-200">
                      {payments.map((pay) => (
                        <div key={pay.id} className="py-3.5 space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-neutral-900">{pay.planName}</span>
                            <span
                              className={`font-semibold capitalize ${
                                pay.status === 'approved'
                                  ? 'text-emerald-700'
                                  : pay.status === 'rejected'
                                    ? 'text-red-600'
                                    : 'text-amber-700'
                              }`}
                            >
                              {pay.status}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-600 font-mono-tabular">
                            ৳{pay.amountBdt.toLocaleString()} · TrxID: {pay.transactionId}
                          </p>
                          <p className="text-[11px] text-neutral-400">
                            {new Date(pay.createdAt).toLocaleDateString()} · {pay.method}
                          </p>
                          {pay.adminNote && (
                            <p className="text-xs text-neutral-700 pt-1">Note: {pay.adminNote}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'inquiries' && (
              <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-xl font-bold text-neutral-950">
                      Visitor Inquiries
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Messages sent through your live portfolio contact form.
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs text-neutral-500">
                    {inquiries.length} total
                  </span>
                </div>

                {inquiries.length === 0 ? (
                  <p className="text-sm text-neutral-500 py-10 text-center border border-dashed border-neutral-200 rounded-xl">
                    No visitor inquiries yet. Once your portfolio is live, client messages appear here.
                  </p>
                ) : (
                  <div className="divide-y divide-neutral-200">
                    {inquiries.map((inq) => (
                      <div key={inq.id} className="py-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs">
                            <span className="font-bold text-neutral-950">{inq.senderName}</span>
                            <span className="text-neutral-500"> · {inq.senderEmail}</span>
                            {inq.senderPhone && (
                              <span className="text-neutral-500 font-mono-tabular">
                                {' '}
                                · {inq.senderPhone}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs">
                            <span className="text-neutral-400 font-mono-tabular">
                              {new Date(inq.createdAt).toLocaleDateString()}
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                await markInquiryRead(inq.id, !inq.isRead);
                                setInquiries((prev) =>
                                  prev.map((x) =>
                                    x.id === inq.id ? { ...x, isRead: !x.isRead } : x
                                  )
                                );
                              }}
                              className="text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
                            >
                              {inq.isRead ? 'Mark Unread' : 'Mark Read'}
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-neutral-700 leading-relaxed">{inq.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
