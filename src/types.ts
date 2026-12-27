export type NavTab = 'home' | 'template' | 'create' | 'chat' | 'profile';

export type ToolCategory =
  | 'all'
  | 'recent'
  | 'ai'
  | 'video'
  | 'photo'
  | 'audio'
  | 'more';

export type ToolTier = 'free' | 'pro' | 'off';

export interface ToolDef {
  id: string;
  label: string;
  sublabel?: string;
  category: Exclude<ToolCategory, 'all' | 'recent'>[];
  tier: ToolTier;
  icon: string;
  editorTab?: string;
  action?:
    | 'editor'
    | 'template'
    | 'gallery'
    | 'wallet'
    | 'refer'
    | 'chat'
    | 'lab'
    | 'review'
    | 'shop'
    | 'social'
    | 'ai-studio'
    | 'pro-lock';
}

export interface TemplateDef {
  id: string;
  title: string;
  subtitle: string;
  coinsReward: number;
  image: string;
  aspect: '9:16';
  category: string;
  defaultText: string;
  defaultSubtext: string;
  defaultFilter: string;
  defaultEffect: string;
  defaultOverlay: string;
  defaultTransition: string;
  defaultBg: string;
  bpm: number;
  musicPreset: 'naat-soft' | 'jumma-chime' | 'quran-ambient' | 'duff-beat';
  tags: string[];
  isCustom?: boolean;
}

export interface ProPackage {
  id: string;
  name: string;
  days: number | null; // null = Lifetime
  priceRs: number;
  estimatedFeeRate: number; // e.g., 0.025 (2.5% merchant gateway fee)
  badge?: string;
  description: string;
}

export interface UserProfile {
  id: string;
  displayName: string;
  avatarLetter: string;
  walletBalanceRs: number;
  coins: number;
  isPro: boolean;
  proPlanName: string | null;
  proExpiresAt: number | null; // epoch ms or null for lifetime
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

export interface CoinTransaction {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  type: 'earn' | 'spend' | 'bonus';
  createdAt: number;
}

export interface PaymentLedgerEntry {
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
}

export interface WithdrawalEntry {
  id: string;
  gateway: 'jazzcash' | 'easypaisa';
  accountMask: string;
  amountRs: number;
  status: 'requested' | 'completed';
  createdAt: number;
}

export type ChatChannel = 'admin_private' | 'community' | 'requirement' | 'group';

export interface ChatMessage {
  id: string;
  channel: ChatChannel;
  userId: string;
  senderName: string;
  isAdmin?: boolean;
  text: string;
  createdAt: number;
}

export interface VideoRecord {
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
}

export interface ReviewEntry {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: number;
}

export interface AppNotification {
  id: string;
  audience: 'admin' | 'user';
  userId?: string;
  title: string;
  body: string;
  type: 'payment' | 'chat' | 'security' | 'system' | 'coins';
  read: boolean;
  createdAt: number;
}

export interface PromoAd {
  id: string;
  title: string;
  description: string;
  videoUrl: string | null;
  ctaLink: string;
  ctaLabel: string;
  durationSec: number;
  active: boolean;
  createdAt: number;
}

export interface CallbackRequest {
  id: string;
  userId: string;
  userName: string;
  topic: string;
  preferredTime: string;
  note: string;
  status: 'open' | 'scheduled';
  createdAt: number;
}

export interface AdminFeatureFlags {
  adsButtonEnabled: boolean;
  coinsSystemEnabled: boolean;
  referralSystemEnabled: boolean;
  watchAdCoinsEnabled: boolean;
  betweenVideoAdsEnabled: boolean;
  shopEnabled: boolean;
  socialEnabled: boolean;
}

export interface MerchantConfigStatus {
  jazzcashMerchantIdSet: boolean;
  jazzcashPasswordSet: boolean;
  easypaisaStoreIdSet: boolean;
  easypaisaHashKeySet: boolean;
  jazzcashMerchantIdMask: string;
  easypaisaStoreIdMask: string;
}

export interface AdminAnalyticsSummary {
  totalOpens: number;
  uniqueUsers: number;
  totalInstalls: number;
  onlineToday: number;
  onlineNow: number;
  registeredUsers: number;
}

export interface AppBootstrapPayload {
  user: UserProfile;
  flags: AdminFeatureFlags;
  promoAd: PromoAd | null;
  recentVideos: VideoRecord[];
  coinHistory: CoinTransaction[];
  userPayments: PaymentLedgerEntry[];
  notifications: AppNotification[];
  reviews: ReviewEntry[];
  appVersion: string;
  merchantReady: {
    jazzcash: boolean;
    easypaisa: boolean;
  };
}

export interface EditorLayerText {
  id: string;
  text: string;
  x: number; // 0..100 %
  y: number; // 0..100 %
  size: number;
  color: string;
  strokeColor: string;
  fontWeight: '600' | '700' | '800';
  bgPill: boolean;
}

export interface EditorLayerSticker {
  id: string;
  symbol: string;
  label: string;
  x: number; // 0..100 %
  y: number; // 0..100 %
  size: number;
}

export interface EditorClip {
  id: string;
  kind: 'image' | 'video';
  src: string;
  label: string;
  durationSec: number;
  trimStart: number; // seconds
  trimEnd: number; // seconds
}
