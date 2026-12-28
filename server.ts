import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response, type NextFunction } from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const STORE_FILE = path.join(DATA_DIR, 'hitcut_store.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// ---- Gemini server client (free quota first; key strictly server-side) ----
function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// ---- Constants ----
const PRO_PACKAGES: Array<{
  id: string;
  name: string;
  days: number | null;
  priceRs: number;
  estimatedFeeRate: number;
}> = [
  { id: '1d', name: '1 Day PRO', days: 1, priceRs: 50, estimatedFeeRate: 0.03 },
  { id: '7d', name: '7 Days PRO', days: 7, priceRs: 150, estimatedFeeRate: 0.025 },
  { id: '30d', name: '30 Days PRO', days: 30, priceRs: 500, estimatedFeeRate: 0.025 },
  { id: '90d', name: '90 Days PRO', days: 90, priceRs: 1200, estimatedFeeRate: 0.022 },
  { id: '1y', name: '1 Year PRO', days: 365, priceRs: 3500, estimatedFeeRate: 0.02 },
  { id: 'life', name: 'Lifetime PRO', days: null, priceRs: 8000, estimatedFeeRate: 0.02 },
];

const FLAGGED_KEYWORDS = [
  '18+',
  'nsfw',
  'porn',
  'nude',
  'violence',
  'hate',
  'scam',
  'abuse',
  'gamble',
  'casino',
  'badword',
  'fake',
  'explicit',
  'drug',
  'haram',
];

function computeFee(amountRs: number, rate: number): { feeRs: number; netRs: number } {
  const feeRs = Math.max(2, Math.round(amountRs * rate));
  return { feeRs, netRs: Math.max(0, amountRs - feeRs) };
}

function maskSecret(val: string): string {
  if (!val) return '';
  if (val.length <= 4) return '••••';
  return '••••' + val.slice(-4);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

// ---- Store Types ----
interface StoreUser {
  id: string;
  displayName: string;
  avatarLetter: string;
  walletBalanceRs: number;
  coins: number;
  isPro: boolean;
  proPlanName: string | null;
  proExpiresAt: number | null;
  isLifetime: boolean;
  createdIdBonusClaimed: boolean;
  referralsCount: number;
  referralCode: string;
  likes: string[];
  exportQuality: '720p' | '1080p';
  notificationsEnabled: boolean;
  language: 'Roman Urdu' | 'English';
  createdAt: number;
}

interface StoreData {
  adminPasswordHash: string | null;
  adminBiometric?: {
    credentialId: string;
    enabled: boolean;
    enrolledAt: number;
  } | null;
  flags: {
    adsButtonEnabled: boolean;
    coinsSystemEnabled: boolean;
    referralSystemEnabled: boolean;
    watchAdCoinsEnabled: boolean;
    betweenVideoAdsEnabled: boolean;
    shopEnabled: boolean;
    socialEnabled: boolean;
  };
  merchantConfig: {
    jazzcashMerchantId: string;
    jazzcashPassword: string;
    easypaisaStoreId: string;
    easypaisaHashKey: string;
  };
  users: Record<string, StoreUser>;
  coinHistory: Array<{
    id: string;
    userId: string;
    amount: number;
    reason: string;
    type: 'earn' | 'spend' | 'bonus';
    createdAt: number;
  }>;
  ledger: Array<{
    id: string;
    orderId: string;
    userId: string;
    packageId: string;
    packageName: string;
    gateway: 'jazzcash' | 'easypaisa' | 'coins';
    grossAmountRs: number;
    feeRs: number;
    netAmountRs: number;
    startDate: number;
    endDate: number | null;
    status: 'pending' | 'confirmed' | 'failed';
    createdAt: number;
    confirmedAt?: number;
    webhookToken?: string;
  }>;
  withdrawals: Array<{
    id: string;
    gateway: 'jazzcash' | 'easypaisa';
    accountMask: string;
    amountRs: number;
    status: 'requested' | 'completed';
    createdAt: number;
  }>;
  messages: Array<{
    id: string;
    channel: 'admin_private' | 'community' | 'requirement' | 'group';
    userId: string;
    senderName: string;
    isAdmin?: boolean;
    text: string;
    createdAt: number;
  }>;
  videos: Array<{
    id: string;
    userId: string;
    title: string;
    caption: string;
    aspect: '9:16' | '16:9' | '1:1';
    durationSec: number;
    quality: '720p' | '1080p';
    thumbnail: string;
    status: 'approved' | 'pending_admin' | 'rejected';
    moderationReason?: string;
    likes: number;
    templateId?: string;
    createdAt: number;
  }>;
  reviews: Array<{
    id: string;
    userId: string;
    userName: string;
    rating: number;
    comment: string;
    createdAt: number;
  }>;
  notifications: Array<{
    id: string;
    audience: 'admin' | 'user';
    userId?: string;
    title: string;
    body: string;
    type: 'payment' | 'chat' | 'security' | 'system' | 'coins';
    read: boolean;
    createdAt: number;
  }>;
  promoAd: {
    id: string;
    title: string;
    description: string;
    videoUrl: string | null;
    ctaLink: string;
    ctaLabel: string;
    durationSec: number;
    active: boolean;
    createdAt: number;
  } | null;
  callbacks: Array<{
    id: string;
    userId: string;
    userName: string;
    topic: string;
    preferredTime: string;
    note: string;
    status: 'open' | 'scheduled';
    createdAt: number;
  }>;
  analytics: {
    totalOpens: number;
    uniqueVisitorIds: string[];
    totalInstalls: number;
    installedVisitorIds: string[];
    dailyActive: Record<string, string[]>;
    onlineHeartbeats: Record<string, number>;
  };
}

function createInitialStore(): StoreData {
  const now = Date.now();
  return {
    adminPasswordHash: null,
    adminBiometric: null,
    flags: {
      adsButtonEnabled: true,
      coinsSystemEnabled: true,
      referralSystemEnabled: true,
      watchAdCoinsEnabled: true,
      betweenVideoAdsEnabled: true,
      shopEnabled: false,
      socialEnabled: false,
    },
    merchantConfig: {
      jazzcashMerchantId: '',
      jazzcashPassword: '',
      easypaisaStoreId: '',
      easypaisaHashKey: '',
    },
    users: {
      'LADLA-143': {
        id: 'LADLA-143',
        displayName: 'LADLA-143',
        avatarLetter: 'L',
        walletBalanceRs: 0,
        coins: 120,
        isPro: false,
        proPlanName: null,
        proExpiresAt: null,
        isLifetime: false,
        createdIdBonusClaimed: true,
        referralsCount: 0,
        referralCode: 'HITCUT-LADLA143',
        likes: [],
        exportQuality: '1080p',
        notificationsEnabled: true,
        language: 'Roman Urdu',
        createdAt: now - 86400000 * 3,
      },
    },
    coinHistory: [
      {
        id: 'tx-seed-1',
        userId: 'LADLA-143',
        amount: 50,
        reason: 'Create ID Bonus',
        type: 'bonus',
        createdAt: now - 86400000 * 3,
      },
      {
        id: 'tx-seed-2',
        userId: 'LADLA-143',
        amount: 70,
        reason: 'Welcome Starter Coins',
        type: 'earn',
        createdAt: now - 86400000 * 2,
      },
    ],
    ledger: [],
    withdrawals: [],
    messages: [
      {
        id: 'msg-1',
        channel: 'admin_private',
        userId: 'LADLA-143',
        senderName: 'HIT CUT Admin',
        isAdmin: true,
        text: 'Assalam-o-Alaikum! Kisi bhi video requirement, PRO payment ya custom template ke liye yahan message karein.',
        createdAt: now - 3600000 * 5,
      },
      {
        id: 'msg-2',
        channel: 'community',
        userId: 'SYSTEM',
        senderName: 'HIT CUT Team',
        isAdmin: true,
        text: 'Welcome to HIT CUT Community Public chat! Share tips, Islamic templates, and video feedback here.',
        createdAt: now - 3600000 * 4,
      },
      {
        id: 'msg-3',
        channel: 'requirement',
        userId: 'LADLA-143',
        senderName: 'HIT CUT Team',
        isAdmin: true,
        text: 'Apni custom Jumma Mubarak, Naat ya Business video requirement yahan likhein — private review hoga.',
        createdAt: now - 3600000 * 3,
      },
      {
        id: 'msg-4',
        channel: 'group',
        userId: 'CREATOR-07',
        senderName: 'Hamza Edits',
        text: 'Jumma Mubarak template ka golden lantern effect bohat pyara lagta hai!',
        createdAt: now - 3600000 * 2,
      },
    ],
    videos: [],
    reviews: [
      {
        id: 'rev-1',
        userId: 'CREATOR-07',
        userName: 'Hamza Edits',
        rating: 5,
        comment: 'Masjid Naat video 2 minute me HD export ho gayi. Best FREE editor!',
        createdAt: now - 86400000,
      },
    ],
    notifications: [
      {
        id: 'notif-admin-1',
        audience: 'admin',
        title: 'HIT CUT Version 4 Live',
        body: 'Notification system ON hai. PRO payments, chat messages aur security alerts yahan milenge.',
        type: 'system',
        read: false,
        createdAt: now - 3600000,
      },
    ],
    promoAd: {
      id: 'ad-default',
      title: 'HIT CUT — Islamic HD Video Editor',
      description: 'Jumma Mubarak, Masjid Naat & Quran Ayah 9:16 HD videos banayein FREE + AI! App link doston ke saath share karein.',
      videoUrl: null,
      ctaLink: process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL' ? process.env.APP_URL : 'https://hitcut.app/v4',
      ctaLabel: 'Open HIT CUT App Link',
      durationSec: 5,
      active: true,
      createdAt: now,
    },
    callbacks: [],
    analytics: {
      totalOpens: 0,
      uniqueVisitorIds: [],
      totalInstalls: 0,
      installedVisitorIds: [],
      dailyActive: {},
      onlineHeartbeats: {},
    },
  };
}

function loadStore(): StoreData {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8'));
      const fallback = createInitialStore();
      return {
        ...fallback,
        ...parsed,
        flags: { ...fallback.flags, ...(parsed.flags || {}) },
        merchantConfig: { ...fallback.merchantConfig, ...(parsed.merchantConfig || {}) },
        analytics: {
          ...fallback.analytics,
          ...(parsed.analytics || {}),
          dailyActive: parsed.analytics?.dailyActive || {},
          onlineHeartbeats: parsed.analytics?.onlineHeartbeats || {},
        },
      };
    }
  } catch (err) {
    console.error('Failed to read store, using initial state:', err);
  }
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(data: StoreData): void {
  const tmpFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STORE_FILE);
}

let store = loadStore();

// ---- In-memory admin sessions (tokens never persisted in localStorage) ----
const adminSessions = new Map<string, { createdAt: number }>();
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function createAdminSession(): string {
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.set(token, { createdAt: Date.now() });
  return token;
}

function isValidAdminToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const sess = adminSessions.get(token);
  if (!sess) return false;
  if (Date.now() - sess.createdAt > SESSION_TTL_MS) {
    adminSessions.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!isValidAdminToken(req.headers.authorization)) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  next();
}

function ensureUser(rawId: unknown): StoreUser {
  const cleanId =
    typeof rawId === 'string' && rawId.trim().length > 0
      ? rawId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24).toUpperCase()
      : 'LADLA-143';
  if (!store.users[cleanId]) {
    store.users[cleanId] = {
      id: cleanId,
      displayName: cleanId,
      avatarLetter: cleanId[0] || 'U',
      walletBalanceRs: 0,
      coins: 120,
      isPro: false,
      proPlanName: null,
      proExpiresAt: null,
      isLifetime: false,
      createdIdBonusClaimed: false,
      referralsCount: 0,
      referralCode: `HITCUT-${cleanId}`,
      likes: [],
      exportQuality: '1080p',
      notificationsEnabled: true,
      language: 'Roman Urdu',
      createdAt: Date.now(),
    };
    saveStore(store);
  }
  const user = store.users[cleanId];
  // Auto-check PRO expiry -> turn OFF to FREE
  if (user.isPro && !user.isLifetime && user.proExpiresAt && Date.now() > user.proExpiresAt) {
    user.isPro = false;
    user.proPlanName = null;
    user.proExpiresAt = null;
    store.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      audience: 'user',
      userId: user.id,
      title: 'PRO Plan Expired',
      body: 'Aapka PRO plan expire ho gaya hai. Dubara 100 Coins Claim ya JazzCash/EasyPaisa se activate karein.',
      type: 'payment',
      read: false,
      createdAt: Date.now(),
    });
    saveStore(store);
  }
  return user;
}

function addNotification(
  audience: 'admin' | 'user',
  title: string,
  body: string,
  type: 'payment' | 'chat' | 'security' | 'system' | 'coins',
  userId?: string
) {
  store.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    audience,
    userId,
    title,
    body,
    type,
    read: false,
    createdAt: Date.now(),
  });
  if (store.notifications.length > 200) {
    store.notifications = store.notifications.slice(0, 200);
  }
}

function getAdminWalletSummary() {
  const confirmed = store.ledger.filter(
    (l) => l.status === 'confirmed' && l.gateway !== 'coins'
  );
  const totalGrossRs = confirmed.reduce((s, l) => s + l.grossAmountRs, 0);
  const totalFeesRs = confirmed.reduce((s, l) => s + l.feeRs, 0);
  const totalNetRs = confirmed.reduce((s, l) => s + l.netAmountRs, 0);
  const totalWithdrawnRs = store.withdrawals.reduce((s, w) => s + w.amountRs, 0);
  return {
    totalGrossRs,
    totalFeesRs,
    totalNetRs,
    totalWithdrawnRs,
    availableBalanceRs: Math.max(0, totalNetRs - totalWithdrawnRs),
    confirmedOrdersCount: confirmed.length,
    coinRedemptionsCount: store.ledger.filter(
      (l) => l.status === 'confirmed' && l.gateway === 'coins'
    ).length,
  };
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function cleanVisitorId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  return clean.length >= 4 ? clean : '';
}

function touchVisitorDaily(visitorId: string) {
  const day = todayKey();
  const list = store.analytics.dailyActive[day] || [];
  if (!list.includes(visitorId)) {
    list.push(visitorId);
    if (list.length > 5000) list.shift();
    store.analytics.dailyActive[day] = list;
  }
  store.analytics.onlineHeartbeats[visitorId] = Date.now();
  // Prune old dailyActive buckets beyond 14 days
  const keys = Object.keys(store.analytics.dailyActive).sort();
  while (keys.length > 14) {
    const oldest = keys.shift();
    if (oldest) delete store.analytics.dailyActive[oldest];
  }
  // Prune heartbeats older than 1 hour
  const cutoff = Date.now() - 60 * 60 * 1000;
  for (const [id, ts] of Object.entries(store.analytics.onlineHeartbeats)) {
    if (ts < cutoff) delete store.analytics.onlineHeartbeats[id];
  }
}

function getAnalyticsSummary() {
  const day = todayKey();
  const now = Date.now();
  const activeTodayList = store.analytics.dailyActive[day] || [];
  const onlineNow = Object.values(store.analytics.onlineHeartbeats).filter(
    (ts) => now - ts <= 5 * 60 * 1000
  ).length;
  return {
    totalOpens: store.analytics.totalOpens,
    uniqueUsers: store.analytics.uniqueVisitorIds.length,
    totalInstalls: store.analytics.totalInstalls,
    onlineToday: activeTodayList.length,
    onlineNow,
    registeredUsers: Object.keys(store.users).length,
  };
}

function getMerchantStatus() {
  const envJCId = process.env.JAZZCASH_MERCHANT_ID || '';
  const envJCPass = process.env.JAZZCASH_PASSWORD || '';
  const envEPId = process.env.EASYPAISA_STORE_ID || '';
  const envEPHash = process.env.EASYPAISA_HASH_KEY || '';

  const jcId = envJCId || store.merchantConfig.jazzcashMerchantId;
  const jcPass = envJCPass || store.merchantConfig.jazzcashPassword;
  const epId = envEPId || store.merchantConfig.easypaisaStoreId;
  const epHash = envEPHash || store.merchantConfig.easypaisaHashKey;

  return {
    jazzcashMerchantIdSet: Boolean(jcId),
    jazzcashPasswordSet: Boolean(jcPass),
    easypaisaStoreIdSet: Boolean(epId),
    easypaisaHashKeySet: Boolean(epHash),
    jazzcashMerchantIdMask: maskSecret(jcId),
    easypaisaStoreIdMask: maskSecret(epId),
  };
}

function getSafeUrl(input: string | null | undefined): string {
  if (!input) return '';
  const trimmed = input.trim();
  if (trimmed.startsWith('/uploads/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function computeModeration(title: string, caption: string): {
  status: 'approved' | 'pending_admin';
  reason?: string;
} {
  const combined = `${title} ${caption}`.toLowerCase();
  const hit = FLAGGED_KEYWORDS.find((kw) => combined.includes(kw));
  if (hit) {
    return {
      status: 'pending_admin',
      reason: `Flagged keyword detected ("${hit}") — hidden until Admin approval.`,
    };
  }
  return { status: 'approved' };
}

function makeOrderSignature(orderId: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(orderId).digest('hex');
}

// ---- Express Setup ----
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '25mb' }));

// Serve uploaded promo ad videos securely (filename-only, path-confined)
app.get('/uploads/:filename', (req: Request, res: Response) => {
  const raw = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(raw)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, raw);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }
  res.sendFile(resolved);
});

// ---- Public App APIs ----
app.get('/api/bootstrap', (req: Request, res: Response) => {
  const user = ensureUser(req.query.userId);
  const merchant = getMerchantStatus();
  const recentVideos = store.videos
    .filter((v) => v.status === 'approved' || v.userId === user.id)
    .slice(0, 30);
  const coinHistory = store.coinHistory
    .filter((c) => c.userId === user.id)
    .slice(0, 40);
  const userPayments = store.ledger
    .filter((l) => l.userId === user.id)
    .map(({ webhookToken: _drop, ...safe }) => safe)
    .slice(0, 30);
  const notifications = store.notifications
    .filter((n) => n.audience === 'user' && (!n.userId || n.userId === user.id))
    .slice(0, 20);

  res.json({
    user,
    flags: store.flags,
    promoAd: store.promoAd?.active ? store.promoAd : null,
    recentVideos,
    coinHistory,
    userPayments,
    notifications,
    reviews: store.reviews.slice(0, 25),
    appVersion: '4.0.0',
    merchantReady: {
      jazzcash: merchant.jazzcashMerchantIdSet && merchant.jazzcashPasswordSet,
      easypaisa: merchant.easypaisaStoreIdSet && merchant.easypaisaHashKeySet,
    },
  });
});

// ---- Real Analytics Tracking APIs (Anonymous Visitor IDs) ----
app.post('/api/analytics/open', (req: Request, res: Response) => {
  const visitorId = cleanVisitorId(req.body?.visitorId);
  const isStandalone = Boolean(req.body?.isStandalone);
  store.analytics.totalOpens += 1;
  if (visitorId) {
    if (!store.analytics.uniqueVisitorIds.includes(visitorId)) {
      store.analytics.uniqueVisitorIds.push(visitorId);
      if (store.analytics.uniqueVisitorIds.length > 10000) {
        store.analytics.uniqueVisitorIds.shift();
      }
    }
    if (isStandalone && !store.analytics.installedVisitorIds.includes(visitorId)) {
      store.analytics.installedVisitorIds.push(visitorId);
      store.analytics.totalInstalls += 1;
    }
    touchVisitorDaily(visitorId);
  }
  saveStore(store);
  res.json({ ok: true });
});

app.post('/api/analytics/install', (req: Request, res: Response) => {
  const visitorId = cleanVisitorId(req.body?.visitorId);
  if (visitorId) {
    if (!store.analytics.installedVisitorIds.includes(visitorId)) {
      store.analytics.installedVisitorIds.push(visitorId);
      store.analytics.totalInstalls += 1;
    }
    touchVisitorDaily(visitorId);
  } else {
    store.analytics.totalInstalls += 1;
  }
  saveStore(store);
  res.json({ ok: true });
});

app.post('/api/analytics/ping', (req: Request, res: Response) => {
  const visitorId = cleanVisitorId(req.body?.visitorId);
  if (visitorId) {
    touchVisitorDaily(visitorId);
    saveStore(store);
  }
  res.json({ ok: true });
});

app.post('/api/user/update', (req: Request, res: Response) => {
  const { userId, displayName, exportQuality, notificationsEnabled, language } = req.body || {};
  const user = ensureUser(userId);
  if (typeof displayName === 'string' && displayName.trim()) {
    user.displayName = displayName.trim().slice(0, 32);
    user.avatarLetter = user.displayName[0].toUpperCase();
  }
  if (exportQuality === '720p' || exportQuality === '1080p') {
    user.exportQuality = exportQuality;
  }
  if (typeof notificationsEnabled === 'boolean') {
    user.notificationsEnabled = notificationsEnabled;
  }
  if (language === 'Roman Urdu' || language === 'English') {
    user.language = language;
  }
  saveStore(store);
  res.json({ user });
});

app.post('/api/user/create-id', (req: Request, res: Response) => {
  const { newId } = req.body || {};
  if (typeof newId !== 'string' || newId.trim().length < 3) {
    res.status(400).json({ error: 'ID kam se kam 3 characters ki honi chahiye.' });
    return;
  }
  const user = ensureUser(newId);
  let bonusAwarded = 0;
  if (!user.createdIdBonusClaimed && store.flags.coinsSystemEnabled) {
    user.coins += 50;
    user.createdIdBonusClaimed = true;
    bonusAwarded = 50;
    store.coinHistory.unshift({
      id: `tx-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      amount: 50,
      reason: 'Create ID Bonus (+50)',
      type: 'bonus',
      createdAt: Date.now(),
    });
  }
  saveStore(store);
  res.json({ user, bonusAwarded });
});

app.post('/api/user/like', (req: Request, res: Response) => {
  const { userId, targetId } = req.body || {};
  if (typeof targetId !== 'string' || !targetId.trim()) {
    res.status(400).json({ error: 'targetId required.' });
    return;
  }
  const user = ensureUser(userId);
  const idx = user.likes.indexOf(targetId);
  let liked = false;
  if (idx >= 0) {
    user.likes.splice(idx, 1);
  } else {
    user.likes.push(targetId);
    liked = true;
  }
  const vid = store.videos.find((v) => v.id === targetId);
  if (vid) vid.likes = Math.max(0, vid.likes + (liked ? 1 : -1));
  saveStore(store);
  res.json({ user, liked });
});

app.post('/api/user/delete', (req: Request, res: Response) => {
  const rawId = typeof req.body?.userId === 'string' ? req.body.userId.trim().toUpperCase() : '';
  if (!rawId) {
    res.status(400).json({ error: 'userId required.' });
    return;
  }
  if (store.users[rawId]) {
    delete store.users[rawId];
  }
  store.coinHistory = store.coinHistory.filter((c) => c.userId !== rawId);
  store.videos = store.videos.filter((v) => v.userId !== rawId);
  store.notifications = store.notifications.filter((n) => n.userId !== rawId);
  saveStore(store);
  res.json({ ok: true });
});

app.post('/api/coins/award', (req: Request, res: Response) => {
  const { userId, action, detail } = req.body || {};
  const user = ensureUser(userId);

  if (!store.flags.coinsSystemEnabled) {
    res.status(403).json({ error: 'Coins System abhi Admin ne OFF kiya hai.' });
    return;
  }

  const rewards: Record<string, { coins: number; label: string }> = {
    share: { coins: 10, label: detail ? `Share on ${String(detail).slice(0, 20)}` : 'Share Bonus' },
    template: { coins: 20, label: detail ? `Template: ${String(detail).slice(0, 24)}` : 'Template Bonus' },
    video: { coins: 10, label: 'Video Export Bonus' },
    watch_ad: { coins: 20, label: 'Watch Ad (+20 Coins)' },
    refer: { coins: 15, label: 'Referral Share Bonus' },
  };

  const spec = rewards[String(action)];
  if (!spec) {
    res.status(400).json({ error: 'Invalid reward action.' });
    return;
  }
  if (action === 'watch_ad' && (!store.flags.adsButtonEnabled || !store.flags.watchAdCoinsEnabled)) {
    res.status(403).json({ error: 'Watch Ad +20 Coins abhi Admin ne OFF kiya hai.' });
    return;
  }
  if (action === 'refer' && !store.flags.referralSystemEnabled) {
    res.status(403).json({ error: 'Referral System abhi Admin ne OFF kiya hai.' });
    return;
  }

  user.coins += spec.coins;
  if (action === 'refer') user.referralsCount += 1;

  const entry = {
    id: `tx-${crypto.randomUUID().slice(0, 8)}`,
    userId: user.id,
    amount: spec.coins,
    reason: spec.label,
    type: 'earn' as const,
    createdAt: Date.now(),
  };
  store.coinHistory.unshift(entry);
  saveStore(store);

  res.json({ user, awarded: spec.coins, entry });
});

app.post('/api/coins/claim-pro', (req: Request, res: Response) => {
  const { userId } = req.body || {};
  const user = ensureUser(userId);
  if (user.coins < 100) {
    res.status(400).json({ error: '100 Coins zaroori hain 1 Day PRO Claim karne ke liye.' });
    return;
  }
  const now = Date.now();
  const base = user.isPro && user.proExpiresAt && user.proExpiresAt > now ? user.proExpiresAt : now;
  const endDate = base + 24 * 60 * 60 * 1000;

  user.coins -= 100;
  user.isPro = true;
  user.isLifetime = false;
  user.proPlanName = '1 Day PRO (Coins)';
  user.proExpiresAt = endDate;

  store.coinHistory.unshift({
    id: `tx-${crypto.randomUUID().slice(0, 8)}`,
    userId: user.id,
    amount: -100,
    reason: 'CLAIM 100 Coin = 1 Day PRO',
    type: 'spend',
    createdAt: now,
  });

  const ledgerEntry = {
    id: `led-${crypto.randomUUID().slice(0, 8)}`,
    orderId: `HC-COIN-${now.toString().slice(-6)}`,
    userId: user.id,
    packageId: '1d-coins',
    packageName: '1 Day PRO (100 Coins)',
    gateway: 'coins' as const,
    grossAmountRs: 0,
    feeRs: 0,
    netAmountRs: 0,
    startDate: now,
    endDate,
    status: 'confirmed' as const,
    createdAt: now,
    confirmedAt: now,
  };
  store.ledger.unshift(ledgerEntry);

  addNotification(
    'admin',
    'New 1-Day PRO Claimed (Coins)',
    `${user.id} ne 100 Coins se 1 Day PRO active kiya.`,
    'payment'
  );
  saveStore(store);
  res.json({ user, ledgerEntry });
});

app.post('/api/payments/initiate', (req: Request, res: Response) => {
  const { userId, packageId, gateway } = req.body || {};
  const user = ensureUser(userId);
  const pkg = PRO_PACKAGES.find((p) => p.id === packageId);
  if (!pkg) {
    res.status(400).json({ error: 'Invalid PRO package.' });
    return;
  }
  if (gateway !== 'jazzcash' && gateway !== 'easypaisa') {
    res.status(400).json({ error: 'Select JazzCash or EasyPaisa.' });
    return;
  }

  const now = Date.now();
  const { feeRs, netRs } = computeFee(pkg.priceRs, pkg.estimatedFeeRate);
  const orderId = `HC-${gateway.slice(0, 2).toUpperCase()}-${now.toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const webhookToken = crypto.randomBytes(16).toString('hex');
  const merchant = getMerchantStatus();
  const isLiveConfigured =
    gateway === 'jazzcash'
      ? merchant.jazzcashMerchantIdSet && merchant.jazzcashPasswordSet
      : merchant.easypaisaStoreIdSet && merchant.easypaisaHashKeySet;

  const entry = {
    id: `led-${crypto.randomUUID().slice(0, 8)}`,
    orderId,
    userId: user.id,
    packageId: pkg.id,
    packageName: pkg.name,
    gateway: gateway as 'jazzcash' | 'easypaisa',
    grossAmountRs: pkg.priceRs,
    feeRs,
    netAmountRs: netRs,
    startDate: now,
    endDate: pkg.days === null ? null : now + pkg.days * 86400000,
    status: 'pending' as const,
    createdAt: now,
    webhookToken,
  };
  store.ledger.unshift(entry);
  saveStore(store);

  const { webhookToken: _unused, ...publicOrder } = entry;
  res.json({
    order: publicOrder,
    webhookToken,
    gatewayMode: isLiveConfigured ? 'merchant_live' : 'merchant_sandbox',
    feeNotice: `User pays Rs ${pkg.priceRs}. Estimated ${gateway === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'} fee Rs ${feeRs} deducts automatically; net Rs ${netRs} settles to Merchant Ledger.`,
  });
});

// Webhook endpoint: confirms payment, writes ledger, activates PRO automatically, notifies Admin
app.post('/api/payments/webhook', (req: Request, res: Response) => {
  const { orderId, status, webhookToken, signature } = req.body || {};
  const entry = store.ledger.find((l) => l.orderId === orderId);
  if (!entry) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (entry.status === 'confirmed') {
    const user = ensureUser(entry.userId);
    const { webhookToken: _drop, ...safe } = entry;
    res.json({ ok: true, alreadyConfirmed: true, order: safe, user });
    return;
  }

  // Verify HMAC signature if live gateway hash key is configured; otherwise require order webhookToken
  const liveSecret =
    entry.gateway === 'jazzcash'
      ? process.env.JAZZCASH_PASSWORD || store.merchantConfig.jazzcashPassword
      : process.env.EASYPAISA_HASH_KEY || store.merchantConfig.easypaisaHashKey;

  if (liveSecret && signature) {
    const expected = makeOrderSignature(entry.orderId, liveSecret);
    const sigBuf = Buffer.from(String(signature));
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(403).json({ error: 'Invalid webhook signature.' });
      return;
    }
  } else if (entry.webhookToken && webhookToken !== entry.webhookToken) {
    res.status(403).json({ error: 'Webhook verification token mismatch.' });
    return;
  }

  if (status !== 'success' && status !== 'confirmed') {
    entry.status = 'failed';
    saveStore(store);
    res.json({ ok: false, status: 'failed' });
    return;
  }

  const now = Date.now();
  const pkg = PRO_PACKAGES.find((p) => p.id === entry.packageId);
  const user = ensureUser(entry.userId);

  entry.status = 'confirmed';
  entry.confirmedAt = now;
  entry.startDate = now;
  if (pkg && pkg.days === null) {
    entry.endDate = null;
    user.isLifetime = true;
    user.proExpiresAt = null;
  } else {
    const days = pkg?.days || 1;
    const base = user.isPro && user.proExpiresAt && user.proExpiresAt > now ? user.proExpiresAt : now;
    entry.endDate = base + days * 86400000;
    user.isLifetime = false;
    user.proExpiresAt = entry.endDate;
  }
  user.isPro = true;
  user.proPlanName = entry.packageName;

  addNotification(
    'admin',
    `PRO Payment Confirmed — Rs ${entry.grossAmountRs}`,
    `${user.id} ne ${entry.packageName} (${entry.gateway === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'}) buy kiya. Fee: Rs ${entry.feeRs}, Net Admin Balance: Rs ${entry.netAmountRs}.`,
    'payment'
  );
  addNotification(
    'user',
    `${entry.packageName} Activated!`,
    'Aapka payment webhook se confirm ho gaya hai. Sabhi PRO tools unlock ho chuke hain.',
    'payment',
    user.id
  );
  saveStore(store);

  const { webhookToken: _drop, ...safe } = entry;
  res.json({ ok: true, order: safe, user });
});

app.get('/api/chat', (req: Request, res: Response) => {
  const channel = String(req.query.channel || 'community');
  const userId = typeof req.query.userId === 'string' ? req.query.userId.toUpperCase() : 'LADLA-143';
  const filtered = store.messages.filter((m) => {
    if (m.channel !== channel) return false;
    if (channel === 'admin_private' || channel === 'requirement') {
      return m.userId === userId || (m.isAdmin && m.userId === userId);
    }
    return true;
  });
  res.json({ messages: filtered.slice(-80) });
});

app.post('/api/chat', (req: Request, res: Response) => {
  const { channel, userId, text } = req.body || {};
  const validChannels = ['admin_private', 'community', 'requirement', 'group'];
  if (!validChannels.includes(channel)) {
    res.status(400).json({ error: 'Invalid chat channel.' });
    return;
  }
  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Message cannot be empty.' });
    return;
  }
  const user = ensureUser(userId);
  const msg = {
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    channel: channel as 'admin_private' | 'community' | 'requirement' | 'group',
    userId: user.id,
    senderName: user.displayName,
    isAdmin: false,
    text: text.trim().slice(0, 800),
    createdAt: Date.now(),
  };
  store.messages.push(msg);

  if (channel === 'admin_private' || channel === 'requirement') {
    addNotification(
      'admin',
      channel === 'admin_private' ? `New Private Message (${user.id})` : `New Video Requirement (${user.id})`,
      msg.text.slice(0, 120),
      'chat'
    );
  }
  saveStore(store);
  res.json({ message: msg });
});

app.post('/api/videos', (req: Request, res: Response) => {
  const { userId, title, caption, aspect, durationSec, quality, thumbnail, templateId } =
    req.body || {};
  const user = ensureUser(userId);
  const cleanTitle = typeof title === 'string' && title.trim() ? title.trim().slice(0, 80) : 'HIT CUT HD Video';
  const cleanCaption = typeof caption === 'string' ? caption.trim().slice(0, 300) : '';
  const mod = computeModeration(cleanTitle, cleanCaption);

  const safeThumb =
    typeof thumbnail === 'string' && (thumbnail.startsWith('data:image/') || thumbnail.startsWith('/src/assets/'))
      ? thumbnail
      : '';

  const video = {
    id: `vid-${crypto.randomUUID().slice(0, 8)}`,
    userId: user.id,
    title: cleanTitle,
    caption: cleanCaption,
    aspect: (aspect === '16:9' || aspect === '1:1' ? aspect : '9:16') as '9:16' | '16:9' | '1:1',
    durationSec: Math.min(300, Math.max(1, Number(durationSec) || 8)),
    quality: (quality === '720p' ? '720p' : '1080p') as '720p' | '1080p',
    thumbnail: safeThumb,
    status: mod.status,
    moderationReason: mod.reason,
    likes: 0,
    templateId: typeof templateId === 'string' ? templateId : undefined,
    createdAt: Date.now(),
  };

  store.videos.unshift(video);

  let coinsAwarded = 0;
  if (mod.status === 'approved' && store.flags.coinsSystemEnabled) {
    user.coins += 10;
    coinsAwarded = 10;
    store.coinHistory.unshift({
      id: `tx-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      amount: 10,
      reason: `Video Auto-Approved (+10): ${cleanTitle.slice(0, 18)}`,
      type: 'earn',
      createdAt: Date.now(),
    });
  } else if (mod.status === 'pending_admin') {
    addNotification(
      'admin',
      `Security Alert: Flagged Video (${user.id})`,
      `"${cleanTitle}" moderation queue me bhej diya gaya hai. Publish se pehle approve/reject karein.`,
      'security'
    );
  }

  saveStore(store);
  res.json({ video, user, coinsAwarded });
});

app.post('/api/videos/report', (req: Request, res: Response) => {
  const { videoId, reason } = req.body || {};
  const video = store.videos.find((v) => v.id === videoId);
  if (!video) {
    res.status(404).json({ error: 'Video not found.' });
    return;
  }
  video.status = 'pending_admin';
  video.moderationReason =
    typeof reason === 'string' && reason.trim()
      ? `User reported: ${reason.trim().slice(0, 120)}`
      : 'Reported for Admin review.';
  addNotification(
    'admin',
    `Video Reported: ${video.title}`,
    `Security queue me bhej diya gaya hai. Reason: ${video.moderationReason}`,
    'security'
  );
  saveStore(store);
  res.json({ ok: true, video });
});

app.post('/api/reviews', (req: Request, res: Response) => {
  const { userId, rating, comment } = req.body || {};
  const user = ensureUser(userId);
  const stars = Math.min(5, Math.max(1, Number(rating) || 5));
  if (typeof comment !== 'string' || !comment.trim()) {
    res.status(400).json({ error: 'Review likhna zaroori hai.' });
    return;
  }
  const review = {
    id: `rev-${crypto.randomUUID().slice(0, 8)}`,
    userId: user.id,
    userName: user.displayName,
    rating: stars,
    comment: comment.trim().slice(0, 400),
    createdAt: Date.now(),
  };
  store.reviews.unshift(review);

  let coinsAwarded = 0;
  if (store.flags.coinsSystemEnabled) {
    user.coins += 5;
    coinsAwarded = 5;
    store.coinHistory.unshift({
      id: `tx-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      amount: 5,
      reason: 'App Review Bonus (+5)',
      type: 'earn',
      createdAt: Date.now(),
    });
  }
  saveStore(store);
  res.json({ review, user, coinsAwarded });
});

app.post('/api/callbacks', (req: Request, res: Response) => {
  const { userId, topic, preferredTime, note } = req.body || {};
  const user = ensureUser(userId);
  if (typeof topic !== 'string' || !topic.trim()) {
    res.status(400).json({ error: 'Topic zaroori hai.' });
    return;
  }
  const cb = {
    id: `cb-${crypto.randomUUID().slice(0, 8)}`,
    userId: user.id,
    userName: user.displayName,
    topic: topic.trim().slice(0, 80),
    preferredTime: typeof preferredTime === 'string' ? preferredTime.slice(0, 40) : 'Anytime',
    note: typeof note === 'string' ? note.slice(0, 300) : '',
    status: 'open' as const,
    createdAt: Date.now(),
  };
  store.callbacks.unshift(cb);
  addNotification(
    'admin',
    `Callback Request (${user.id})`,
    `${cb.topic} — Preferred: ${cb.preferredTime}`,
    'chat'
  );
  saveStore(store);
  res.json({ callback: cb });
});

// ---- PRO AI Route (Server-side Gemini API; free quota first) ----
app.post('/api/ai/generate', async (req: Request, res: Response) => {
  const { userId, mode, prompt } = req.body || {};
  const user = ensureUser(userId);
  if (!user.isPro) {
    res.status(403).json({
      error: 'PRO Lock: AI Tools, Auto Captions aur AI Video sirf PRO users ke liye hain. CLAIM 100 Coins = 1 Day PRO ya package activate karein.',
    });
    return;
  }
  const cleanPrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 500) : '';
  if (!cleanPrompt) {
    res.status(400).json({ error: 'Prompt likhein.' });
    return;
  }
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini AI API key server Secrets panel me configured nahi hai. Key configure karte hi live AI response shuru ho jayega.',
    });
    return;
  }

  try {
    let systemInstruction =
      'You are HIT CUT Video Editor AI assistant. Write crisp, respectful, emotional Islamic & social video lines in Roman Urdu and English. Keep output short and ready for 9:16 video overlays.';
    if (mode === 'captions') {
      systemInstruction =
        'Return exactly 5 short subtitle caption lines (max 8 words each) for a 9:16 video, formatted one per line with no extra commentary.';
    } else if (mode === 'video_script') {
      systemInstruction =
        'Create a concise 3-scene 9:16 video storyboard (Scene 1 Hook, Scene 2 Main Message, Scene 3 Closing Dua/CTA) with visual mood, overlay text, and background sound suggestion.';
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: cleanPrompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const text = interaction.output_text?.trim() || '';
    if (!text) {
      res.status(502).json({ error: 'AI ne koi response return nahi kiya. Dobara koshish karein.' });
      return;
    }
    res.json({ result: text, mode });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI request failed.';
    res.status(502).json({ error: message });
  }
});

// ---- Meta AI Helper Chat Route (Open to all users; server-side Gemini) ----
app.post('/api/ai/helper', async (req: Request, res: Response) => {
  const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 1500) : '';
  if (!rawPrompt) {
    res.status(400).json({ error: 'Apna sawal likhein.' });
    return;
  }
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI API key abhi server Settings > Secrets me set nahi hai. Key lagte hi jawab milna shuru ho jayega.',
    });
    return;
  }

  const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
  const contextLines = rawHistory
    .filter(
      (h: unknown): h is { role: 'user' | 'assistant'; text: string } =>
        Boolean(h) &&
        typeof h === 'object' &&
        ((h as { role?: string }).role === 'user' || (h as { role?: string }).role === 'assistant') &&
        typeof (h as { text?: string }).text === 'string'
    )
    .map((h: { role: 'user' | 'assistant'; text: string }) =>
      `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text.slice(0, 600)}`
    );

  const combinedInput =
    contextLines.length > 0
      ? `Recent conversation:\n${contextLines.join('\n')}\n\nLatest user question: ${rawPrompt}`
      : rawPrompt;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: combinedInput,
      system_instruction:
        'You are Meta AI Helper inside HIT CUT app. Answer any user question helpfully, clearly, and politely — assignments, essays, applications, Islamic info, science, general knowledge, or video ideas. Match the user language (Roman Urdu, Urdu, or English). Keep answers well-structured and easy to read.',
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim() || '';
    if (!reply) {
      res.status(502).json({ error: 'AI ne koi jawab return nahi kiya. Dobara koshish karein.' });
      return;
    }
    res.json({ reply });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI request failed.';
    res.status(502).json({ error: message });
  }
});

// ---- Admin Auth & Setup (First-Run Claim + env override) ----
app.get('/api/admin/status', (_req: Request, res: Response) => {
  const envOverride = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
  const configured = envOverride || Boolean(store.adminPasswordHash);
  res.json({
    configured,
    needsSetup: !configured,
    envOverride,
    biometricEnabled: Boolean(store.adminBiometric?.enabled && store.adminBiometric?.credentialId),
  });
});

app.post('/api/admin/biometric/register', requireAdmin, (req: Request, res: Response) => {
  const credId = typeof req.body?.credentialId === 'string' ? req.body.credentialId.trim() : '';
  if (!credId || credId.length < 12 || credId.length > 512) {
    res.status(400).json({ error: 'Invalid fingerprint credential.' });
    return;
  }
  store.adminBiometric = {
    credentialId: credId,
    enabled: true,
    enrolledAt: Date.now(),
  };
  saveStore(store);
  res.json({ ok: true, biometricEnabled: true });
});

app.post('/api/admin/biometric/toggle', requireAdmin, (req: Request, res: Response) => {
  const enabled = Boolean(req.body?.enabled);
  if (store.adminBiometric) {
    store.adminBiometric.enabled = enabled;
  } else if (!enabled) {
    store.adminBiometric = null;
  }
  saveStore(store);
  res.json({ ok: true, biometricEnabled: Boolean(store.adminBiometric?.enabled) });
});

app.post('/api/admin/biometric/login', (req: Request, res: Response) => {
  const credId = typeof req.body?.credentialId === 'string' ? req.body.credentialId.trim() : '';
  if (!store.adminBiometric?.enabled || !store.adminBiometric.credentialId) {
    res.status(403).json({ error: 'Admin Fingerprint abhi ON nahi hai. Pehle password se login karke ON karein.' });
    return;
  }
  const a = Buffer.from(credId);
  const b = Buffer.from(store.adminBiometric.credentialId);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(401).json({ error: 'Fingerprint match nahi hua.' });
    return;
  }
  const token = createAdminSession();
  res.json({ token });
});

app.post('/api/admin/setup', (req: Request, res: Response) => {
  const envOverride = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
  if (envOverride || store.adminPasswordHash) {
    res.status(409).json({ error: 'Admin password already configured. Sign in instead.' });
    return;
  }
  const { password } = req.body || {};
  if (typeof password !== 'string' || password.trim().length < 6) {
    res.status(400).json({ error: 'Admin password kam se kam 6 characters ka rakhein.' });
    return;
  }
  store.adminPasswordHash = hashPassword(password.trim());
  saveStore(store);
  const token = createAdminSession();
  res.json({ token });
});

app.post('/api/admin/login', (req: Request, res: Response) => {
  const { password } = req.body || {};
  if (typeof password !== 'string' || !password) {
    res.status(400).json({ error: 'Password darj karein.' });
    return;
  }
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  let ok = false;
  if (envPass) {
    const a = Buffer.from(password);
    const b = Buffer.from(envPass);
    ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  } else if (store.adminPasswordHash) {
    ok = verifyPassword(password, store.adminPasswordHash);
  } else {
    res.status(409).json({ error: 'Pehle Admin password setup karein.' });
    return;
  }
  if (!ok) {
    res.status(401).json({ error: 'Galat Admin password.' });
    return;
  }
  const token = createAdminSession();
  res.json({ token });
});

app.post('/api/admin/logout', (req: Request, res: Response) => {
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) {
    adminSessions.delete(auth.slice(7).trim());
  }
  res.json({ ok: true });
});

// ---- Protected Admin Dashboard APIs ----
app.get('/api/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
  const wallet = getAdminWalletSummary();
  const safeLedger = store.ledger.map(({ webhookToken: _drop, ...rest }) => rest);
  const adminMessages = store.messages.filter(
    (m) => m.channel === 'admin_private' || m.channel === 'requirement'
  );
  res.json({
    wallet,
    analytics: getAnalyticsSummary(),
    flags: store.flags,
    merchantStatus: getMerchantStatus(),
    promoAd: store.promoAd,
    ledger: safeLedger.slice(0, 100),
    withdrawals: store.withdrawals.slice(0, 50),
    users: Object.values(store.users).slice(0, 100),
    pendingVideos: store.videos.filter((v) => v.status === 'pending_admin'),
    allVideos: store.videos.slice(0, 60),
    notifications: store.notifications.filter((n) => n.audience === 'admin').slice(0, 60),
    callbacks: store.callbacks.slice(0, 40),
    reviews: store.reviews.slice(0, 40),
    privateChats: adminMessages.slice(-80),
  });
});

app.post('/api/admin/flags', requireAdmin, (req: Request, res: Response) => {
  const allowed = [
    'adsButtonEnabled',
    'coinsSystemEnabled',
    'referralSystemEnabled',
    'watchAdCoinsEnabled',
    'betweenVideoAdsEnabled',
    'shopEnabled',
    'socialEnabled',
  ] as const;
  for (const key of allowed) {
    if (typeof req.body?.[key] === 'boolean') {
      store.flags[key] = req.body[key];
    }
  }
  saveStore(store);
  res.json({ flags: store.flags });
});

app.post('/api/admin/merchant', requireAdmin, (req: Request, res: Response) => {
  const { jazzcashMerchantId, jazzcashPassword, easypaisaStoreId, easypaisaHashKey } =
    req.body || {};
  if (typeof jazzcashMerchantId === 'string') {
    store.merchantConfig.jazzcashMerchantId = jazzcashMerchantId.trim().slice(0, 100);
  }
  if (typeof jazzcashPassword === 'string' && jazzcashPassword.trim()) {
    store.merchantConfig.jazzcashPassword = jazzcashPassword.trim().slice(0, 140);
  }
  if (typeof easypaisaStoreId === 'string') {
    store.merchantConfig.easypaisaStoreId = easypaisaStoreId.trim().slice(0, 100);
  }
  if (typeof easypaisaHashKey === 'string' && easypaisaHashKey.trim()) {
    store.merchantConfig.easypaisaHashKey = easypaisaHashKey.trim().slice(0, 140);
  }
  saveStore(store);
  res.json({ merchantStatus: getMerchantStatus() });
});

app.post('/api/admin/promo-ad', requireAdmin, (req: Request, res: Response) => {
  const { title, description, ctaLink, ctaLabel, durationSec, active, videoBase64, videoMime, videoUrl } =
    req.body || {};
  let finalVideoUrl: string | null = store.promoAd?.videoUrl || null;

  if (typeof videoBase64 === 'string' && videoBase64.length > 0) {
    const allowedMimes: Record<string, string> = {
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/quicktime': 'mov',
    };
    const ext = allowedMimes[String(videoMime || 'video/mp4')];
    if (!ext) {
      res.status(400).json({ error: 'Sirf MP4, WebM ya MOV video upload karein.' });
      return;
    }
    const cleanB64 = videoBase64.includes(',') ? videoBase64.split(',')[1] : videoBase64;
    const buffer = Buffer.from(cleanB64, 'base64');
    if (buffer.length > 18 * 1024 * 1024) {
      res.status(400).json({ error: 'Promo ad video size max 18MB hona chahiye.' });
      return;
    }
    const fileName = `promo-${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, fileName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    finalVideoUrl = `/uploads/${fileName}`;
  } else if (videoUrl === '') {
    finalVideoUrl = null;
  } else if (typeof videoUrl === 'string' && videoUrl.trim()) {
    finalVideoUrl = getSafeUrl(videoUrl) || null;
  }

  store.promoAd = {
    id: `ad-${crypto.randomUUID().slice(0, 8)}`,
    title: typeof title === 'string' && title.trim() ? title.trim().slice(0, 80) : 'HIT CUT Official Promo',
    description:
      typeof description === 'string'
        ? description.trim().slice(0, 260)
        : 'Apni video edit karein aur link share karein!',
    videoUrl: finalVideoUrl,
    ctaLink: getSafeUrl(ctaLink) || 'https://hitcut.app/v4',
    ctaLabel: typeof ctaLabel === 'string' && ctaLabel.trim() ? ctaLabel.trim().slice(0, 40) : 'Open App Link',
    durationSec: Math.min(30, Math.max(3, Number(durationSec) || 5)),
    active: typeof active === 'boolean' ? active : true,
    createdAt: Date.now(),
  };
  saveStore(store);
  res.json({ promoAd: store.promoAd });
});

app.post('/api/admin/videos/moderate', requireAdmin, (req: Request, res: Response) => {
  const { videoId, decision } = req.body || {};
  const video = store.videos.find((v) => v.id === videoId);
  if (!video) {
    res.status(404).json({ error: 'Video not found.' });
    return;
  }
  if (decision !== 'approved' && decision !== 'rejected') {
    res.status(400).json({ error: 'Invalid decision.' });
    return;
  }
  video.status = decision;
  if (decision === 'approved') {
    video.moderationReason = 'Approved by Admin';
    addNotification(
      'user',
      'Video Approved!',
      `Aapki video "${video.title}" Admin ne approve kar di hai.`,
      'security',
      video.userId
    );
  } else {
    video.moderationReason = 'Rejected by Admin';
    addNotification(
      'user',
      'Video Rejected',
      `Aapki video "${video.title}" security rules ke mutabiq publish nahi ki gayi.`,
      'security',
      video.userId
    );
  }
  saveStore(store);
  res.json({ video });
});

app.post('/api/admin/withdraw', requireAdmin, (req: Request, res: Response) => {
  const { gateway, accountNumber, amountRs } = req.body || {};
  if (gateway !== 'jazzcash' && gateway !== 'easypaisa') {
    res.status(400).json({ error: 'Select JazzCash or EasyPaisa.' });
    return;
  }
  const amount = Math.round(Number(amountRs) || 0);
  const wallet = getAdminWalletSummary();
  if (amount <= 0 || amount > wallet.availableBalanceRs) {
    res.status(400).json({ error: 'Available net balance se zyada withdraw nahi ho sakta.' });
    return;
  }
  const rawAcc = String(accountNumber || '').replace(/\s+/g, '');
  if (rawAcc.length < 7) {
    res.status(400).json({ error: 'Valid Merchant / Wallet account enter karein.' });
    return;
  }
  const withdrawal = {
    id: `wd-${crypto.randomUUID().slice(0, 8)}`,
    gateway: gateway as 'jazzcash' | 'easypaisa',
    accountMask: maskSecret(rawAcc),
    amountRs: amount,
    status: 'requested' as const,
    createdAt: Date.now(),
  };
  store.withdrawals.unshift(withdrawal);
  addNotification(
    'admin',
    `Withdrawal Requested — Rs ${amount}`,
    `${gateway === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'} (${withdrawal.accountMask}) par transfer queue me hai.`,
    'payment'
  );
  saveStore(store);
  res.json({ withdrawal, wallet: getAdminWalletSummary() });
});

app.post('/api/admin/chat/reply', requireAdmin, (req: Request, res: Response) => {
  const { channel, targetUserId, text } = req.body || {};
  if (channel !== 'admin_private' && channel !== 'requirement') {
    res.status(400).json({ error: 'Invalid reply channel.' });
    return;
  }
  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Reply likhein.' });
    return;
  }
  const cleanUser = typeof targetUserId === 'string' && targetUserId.trim() ? targetUserId.trim().toUpperCase() : 'LADLA-143';
  const msg = {
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    channel: channel as 'admin_private' | 'requirement',
    userId: cleanUser,
    senderName: 'HIT CUT Admin',
    isAdmin: true,
    text: text.trim().slice(0, 800),
    createdAt: Date.now(),
  };
  store.messages.push(msg);
  addNotification(
    'user',
    'New Reply from HIT CUT Admin',
    msg.text.slice(0, 100),
    'chat',
    cleanUser
  );
  saveStore(store);
  res.json({ message: msg });
});

app.post('/api/admin/notifications/read', requireAdmin, (_req: Request, res: Response) => {
  store.notifications.forEach((n) => {
    if (n.audience === 'admin') n.read = true;
  });
  saveStore(store);
  res.json({ ok: true });
});

// ---- Vite Dev / Static Prod Server ----
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Vite 8 still emits transport.connect(...) in /@vite/client even when hmr/ws are false
    // in middlewareMode without a custom WebSocket server. Strip just that connect call
    // so CSS/style helpers stay intact without throwing WebSocket errors in the browser.
    app.get('/@vite/client', async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        let patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled in middlewareMode */'
        );
        // Prevent plugins (e.g. vite-plugin-pwa dev SW notifier) from throwing
        // SendBeforeConnectError when HMR WebSocket is intentionally disabled.
        patched = patched.replace(
          'else throw new SendBeforeConnectError("send was called before connect");',
          'else return;'
        );
        patched = patched.replace(
          'await invokeableTransport.send(data);',
          'if (isConnected) await invokeableTransport.send(data);'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HIT CUT v4 server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HIT CUT server:', err);
  process.exit(1);
});
