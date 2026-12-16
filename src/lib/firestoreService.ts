import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ADMIN_EMAILS,
  DEFAULT_SITE_SETTINGS,
  DEMO_PORTFOLIOS,
  sanitizeUsername,
} from '../data/defaults';
import {
  PaymentRequest,
  PortfolioData,
  PortfolioInquiry,
  SiteSettings,
  SubscriptionStatus,
  UserProfile,
} from '../types/portfolio';
import { db, handleFirestoreError, OperationType } from './firebase';

const SITE_SETTINGS_PATH = 'siteSettings';
const SITE_CONFIG_ID = 'config';

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase());
}

export function isPermissionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied')
  );
}

// ---------- Site Settings ----------

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const ref = doc(db, SITE_SETTINGS_PATH, SITE_CONFIG_ID);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as Partial<SiteSettings>) };
    }
    return DEFAULT_SITE_SETTINGS;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const ref = doc(db, SITE_SETTINGS_PATH, SITE_CONFIG_ID);
  try {
    await setDoc(ref, { ...settings, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${SITE_SETTINGS_PATH}/${SITE_CONFIG_ID}`);
  }
}

// ---------- User Profiles ----------

export async function ensureUserProfile(
  user: User,
  preferredUsername?: string
): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const now = new Date().toISOString();
  const isAdmin = isAdminEmail(user.email);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      // Ensure admin email always has admin role
      if (isAdmin && existing.role !== 'admin') {
        const updated = { ...existing, role: 'admin' as const, updatedAt: now };
        await updateDoc(userRef, { role: 'admin', updatedAt: now });
        return updated;
      }
      return existing;
    }

    const emailBase = (user.email || 'user').split('@')[0];
    const username =
      sanitizeUsername(preferredUsername || emailBase) || `user-${user.uid.slice(0, 6)}`;

    const profile: UserProfile = {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || emailBase,
      role: isAdmin ? 'admin' : 'user',
      username,
      subscriptionStatus: isAdmin ? 'active' : 'none',
      planId: isAdmin ? 'business-lifetime' : '',
      planName: isAdmin ? 'Admin Access' : 'Free Draft',
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(userRef, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function listAllUsers(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateUserSubscription(
  uid: string,
  updates: {
    subscriptionStatus: SubscriptionStatus;
    planId?: string;
    planName?: string;
    subscriptionStart?: string;
    subscriptionEnd?: string;
    role?: 'user' | 'admin';
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// ---------- Portfolios ----------

export async function getPortfolioByUsername(
  rawUsername: string
): Promise<{ portfolio: PortfolioData | null; source: 'firestore' | 'demo' }> {
  const username = sanitizeUsername(rawUsername);
  if (!username) return { portfolio: null, source: 'demo' };

  try {
    const snap = await getDoc(doc(db, 'portfolios', username));
    if (snap.exists()) {
      return { portfolio: snap.data() as PortfolioData, source: 'firestore' };
    }
  } catch {
    // Fall back to built-in demo showcase if Firestore doc is private/unavailable
  }

  if (DEMO_PORTFOLIOS[username]) {
    return { portfolio: DEMO_PORTFOLIOS[username], source: 'demo' };
  }
  return { portfolio: null, source: 'firestore' };
}

export function normalizeCustomDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');
}

export async function getPortfolioByCustomDomain(
  hostname: string
): Promise<PortfolioData | null> {
  const clean = normalizeCustomDomain(hostname);
  if (!clean) return null;

  const candidates = clean.startsWith('www.')
    ? [clean, clean.slice(4)]
    : [clean, `www.${clean}`];

  for (const candidate of candidates) {
    try {
      const q = query(
        collection(db, 'portfolios'),
        where('customDomain', '==', candidate),
        where('isPublished', '==', true),
        limit(1)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs[0].data() as PortfolioData;
      }
    } catch {
      // Continue trying alternate www/apex form
    }
  }
  return null;
}

export async function checkCustomDomainAvailable(
  rawDomain: string,
  currentUsername?: string
): Promise<{ available: boolean; clean: string }> {
  const clean = normalizeCustomDomain(rawDomain);
  if (!clean || !clean.includes('.')) {
    return { available: false, clean };
  }
  try {
    const q = query(collection(db, 'portfolios'), where('customDomain', '==', clean), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return { available: true, clean };
    const existing = snap.docs[0].data() as PortfolioData;
    return {
      available: Boolean(currentUsername && existing.username === sanitizeUsername(currentUsername)),
      clean,
    };
  } catch {
    return { available: true, clean };
  }
}

export async function verifyDomainDns(
  rawDomain: string,
  expectedHost = 'portfolio.sites.bd'
): Promise<{
  resolved: boolean;
  matchesTarget: boolean;
  records: string[];
}> {
  const clean = normalizeCustomDomain(rawDomain);
  if (!clean) {
    return { resolved: false, matchesTarget: false, records: [] };
  }
  try {
    const res = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(clean)}&type=CNAME`
    );
    const json = (await res.json()) as {
      Answer?: Array<{ data?: string; type?: number }>;
    };
    const cnameRecords = (json.Answer || [])
      .map((a) => (a.data || '').replace(/\.$/, '').toLowerCase())
      .filter(Boolean);

    if (cnameRecords.length > 0) {
      const matches = cnameRecords.some(
        (r) => r === expectedHost.toLowerCase() || r.endsWith('.github.io') || r.endsWith('.web.app')
      );
      return { resolved: true, matchesTarget: matches, records: cnameRecords };
    }

    const aRes = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(clean)}&type=A`
    );
    const aJson = (await aRes.json()) as {
      Answer?: Array<{ data?: string }>;
    };
    const aRecords = (aJson.Answer || []).map((a) => a.data || '').filter(Boolean);
    const githubIps = ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'];
    const matchesA = aRecords.some((ip) => githubIps.includes(ip));
    return {
      resolved: aRecords.length > 0,
      matchesTarget: matchesA,
      records: aRecords,
    };
  } catch {
    return { resolved: false, matchesTarget: false, records: [] };
  }
}

export async function getPortfolioByUid(uid: string): Promise<PortfolioData | null> {
  try {
    const q = query(collection(db, 'portfolios'), where('ownerUid', '==', uid), limit(1));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as PortfolioData;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'portfolios');
  }
}

export async function listAllPortfolios(): Promise<PortfolioData[]> {
  try {
    const q = query(collection(db, 'portfolios'), orderBy('updatedAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PortfolioData);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'portfolios');
  }
}

export async function listPublishedPortfolios(max = 12): Promise<PortfolioData[]> {
  try {
    const q = query(
      collection(db, 'portfolios'),
      where('isPublished', '==', true),
      limit(max)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PortfolioData);
  } catch {
    return [];
  }
}

export async function checkUsernameAvailable(
  rawUsername: string,
  currentUsername?: string
): Promise<{ available: boolean; clean: string }> {
  const clean = sanitizeUsername(rawUsername);
  if (!clean || clean.length < 2) {
    return { available: false, clean };
  }
  const reserved = ['admin', 'dashboard', 'login', 'signup', 'api', 'demo', 'settings', 'pricing'];
  if (reserved.includes(clean)) {
    return { available: false, clean };
  }
  if (currentUsername && clean === sanitizeUsername(currentUsername)) {
    return { available: true, clean };
  }
  if (DEMO_PORTFOLIOS[clean]) {
    return { available: false, clean };
  }
  try {
    const snap = await getDoc(doc(db, 'portfolios', clean));
    return { available: !snap.exists(), clean };
  } catch {
    return { available: true, clean };
  }
}

export async function savePortfolio(
  portfolio: PortfolioData,
  previousUsername?: string
): Promise<PortfolioData> {
  const cleanUsername = sanitizeUsername(portfolio.username);
  if (!cleanUsername) {
    throw new Error('Please choose a valid URL username (letters, numbers, hyphens).');
  }

  const now = new Date().toISOString();
  const cleanDomain = portfolio.customDomain
    ? normalizeCustomDomain(portfolio.customDomain)
    : '';
  const payload: PortfolioData = {
    ...portfolio,
    username: cleanUsername,
    customDomain: cleanDomain,
    customDomainStatus: cleanDomain ? portfolio.customDomainStatus || 'pending' : 'none',
    updatedAt: now,
    createdAt: portfolio.createdAt || now,
  };

  try {
    // If username changed, ensure target doesn't collide with someone else's portfolio
    if (previousUsername && sanitizeUsername(previousUsername) !== cleanUsername) {
      const targetSnap = await getDoc(doc(db, 'portfolios', cleanUsername));
      if (targetSnap.exists() && targetSnap.data()?.ownerUid !== portfolio.ownerUid) {
        throw new Error(`The username "${cleanUsername}" is already taken.`);
      }
      await setDoc(doc(db, 'portfolios', cleanUsername), payload);
      await deleteDoc(doc(db, 'portfolios', sanitizeUsername(previousUsername)));
      if (portfolio.ownerUid && !portfolio.ownerUid.startsWith('client-')) {
        try {
          await updateDoc(doc(db, 'users', portfolio.ownerUid), {
            username: cleanUsername,
            updatedAt: now,
          });
        } catch {
          // Ignore if admin created a standalone client portfolio without a user doc
        }
      }
    } else {
      await setDoc(doc(db, 'portfolios', cleanUsername), payload, { merge: true });
    }
    return payload;
  } catch (error) {
    if (error instanceof Error && error.message.includes('already taken')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `portfolios/${cleanUsername}`);
  }
}

export async function deletePortfolio(username: string): Promise<void> {
  const clean = sanitizeUsername(username);
  try {
    await deleteDoc(doc(db, 'portfolios', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `portfolios/${clean}`);
  }
}

export async function incrementPortfolioViews(username: string): Promise<void> {
  const clean = sanitizeUsername(username);
  if (!clean) return;
  try {
    await updateDoc(doc(db, 'portfolios', clean), {
      views: increment(1),
    });
  } catch {
    // Silent non-blocking view counter
  }
}

// ---------- Payments & Subscriptions ----------

export async function submitPaymentRequest(
  req: Omit<PaymentRequest, 'id' | 'status' | 'adminNote' | 'createdAt'>
): Promise<PaymentRequest> {
  const now = new Date().toISOString();
  const payload: Omit<PaymentRequest, 'id'> = {
    ...req,
    status: 'pending',
    adminNote: '',
    createdAt: now,
  };

  try {
    const ref = await addDoc(collection(db, 'payments'), payload);
    await updateDoc(doc(db, 'users', req.uid), {
      subscriptionStatus: 'pending',
      planId: req.planId,
      planName: req.planName,
      updatedAt: now,
    });
    return { id: ref.id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'payments');
  }
}

export async function listUserPayments(uid: string): Promise<PaymentRequest[]> {
  try {
    const q = query(
      collection(db, 'payments'),
      where('uid', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRequest, 'id'>) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

export async function listAllPayments(): Promise<PaymentRequest[]> {
  try {
    const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PaymentRequest, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

export async function reviewPaymentRequest(params: {
  payment: PaymentRequest;
  decision: 'approved' | 'rejected';
  adminNote: string;
  durationDays?: number;
}): Promise<void> {
  const now = new Date();
  const reviewedAt = now.toISOString();
  const { payment, decision, adminNote, durationDays = 30 } = params;

  try {
    await updateDoc(doc(db, 'payments', payment.id), {
      status: decision,
      adminNote,
      reviewedAt,
    });

    if (decision === 'approved') {
      const endDate = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString();
      await updateDoc(doc(db, 'users', payment.uid), {
        subscriptionStatus: 'active',
        planId: payment.planId,
        planName: payment.planName,
        subscriptionStart: reviewedAt,
        subscriptionEnd: endDate,
        updatedAt: reviewedAt,
      });

      // Automatically publish user's portfolio if it exists
      if (payment.username) {
        try {
          const pRef = doc(db, 'portfolios', sanitizeUsername(payment.username));
          const pSnap = await getDoc(pRef);
          if (pSnap.exists()) {
            await updateDoc(pRef, { isPublished: true, updatedAt: reviewedAt });
          }
        } catch {
          // Safe fallback if portfolio not created yet
        }
      }
    } else {
      await updateDoc(doc(db, 'users', payment.uid), {
        subscriptionStatus: 'none',
        updatedAt: reviewedAt,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payments/${payment.id}`);
  }
}

export async function createManualPaymentRecord(
  req: Omit<PaymentRequest, 'id' | 'createdAt' | 'reviewedAt'> & { durationDays?: number }
): Promise<void> {
  const now = new Date();
  const createdAt = now.toISOString();
  const { durationDays = 30, ...rest } = req;

  try {
    await addDoc(collection(db, 'payments'), {
      ...rest,
      createdAt,
      reviewedAt: rest.status === 'approved' ? createdAt : undefined,
    });

    if (rest.status === 'approved' && rest.uid) {
      const endDate = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString();
      await updateDoc(doc(db, 'users', rest.uid), {
        subscriptionStatus: 'active',
        planId: rest.planId,
        planName: rest.planName,
        subscriptionStart: createdAt,
        subscriptionEnd: endDate,
        updatedAt: createdAt,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'payments');
  }
}

// ---------- Inquiries ----------

export async function submitPortfolioInquiry(
  inquiry: Omit<PortfolioInquiry, 'id' | 'isRead' | 'createdAt'>
): Promise<void> {
  try {
    await addDoc(collection(db, 'inquiries'), {
      ...inquiry,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'inquiries');
  }
}

export async function listPortfolioInquiries(ownerUid: string): Promise<PortfolioInquiry[]> {
  try {
    const q = query(
      collection(db, 'inquiries'),
      where('ownerUid', '==', ownerUid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PortfolioInquiry, 'id'>) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }
}

export async function markInquiryRead(inquiryId: string, isRead: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), { isRead });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${inquiryId}`);
  }
}

// ---------- Admin Explicit Seed ----------

export async function seedDefaultsToFirestore(): Promise<void> {
  try {
    await saveSiteSettings(DEFAULT_SITE_SETTINGS);
    for (const [slug, portfolio] of Object.entries(DEMO_PORTFOLIOS)) {
      const ref = doc(db, 'portfolios', slug);
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, portfolio);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed');
  }
}
