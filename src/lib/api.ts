import type {
  AdminAnalyticsSummary,
  AdminFeatureFlags,
  AppBootstrapPayload,
  ChatChannel,
  ChatMessage,
  CoinTransaction,
  MerchantConfigStatus,
  PaymentLedgerEntry,
  PromoAd,
  ReviewEntry,
  UserProfile,
  VideoRecord,
} from '../types';

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  bootstrap(userId: string) {
    return request<AppBootstrapPayload>(`/api/bootstrap?userId=${encodeURIComponent(userId)}`);
  },
  updateUser(payload: Partial<Pick<UserProfile, 'displayName' | 'exportQuality' | 'notificationsEnabled' | 'language'>> & { userId: string }) {
    return request<{ user: UserProfile }>('/api/user/update', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  createId(newId: string) {
    return request<{ user: UserProfile; bonusAwarded: number }>('/api/user/create-id', {
      method: 'POST',
      body: JSON.stringify({ newId }),
    });
  },
  toggleLike(userId: string, targetId: string) {
    return request<{ user: UserProfile; liked: boolean }>('/api/user/like', {
      method: 'POST',
      body: JSON.stringify({ userId, targetId }),
    });
  },
  deleteUser(userId: string) {
    return request<{ ok: boolean }>('/api/user/delete', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  },
  awardCoins(userId: string, action: 'share' | 'template' | 'video' | 'watch_ad' | 'refer', detail?: string) {
    return request<{ user: UserProfile; awarded: number; entry: CoinTransaction }>('/api/coins/award', {
      method: 'POST',
      body: JSON.stringify({ userId, action, detail }),
    });
  },
  claimProWithCoins(userId: string) {
    return request<{ user: UserProfile; ledgerEntry: PaymentLedgerEntry }>('/api/coins/claim-pro', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  },
  initiatePayment(userId: string, packageId: string, gateway: 'jazzcash' | 'easypaisa') {
    return request<{
      order: PaymentLedgerEntry;
      webhookToken: string;
      gatewayMode: 'merchant_live' | 'merchant_sandbox';
      feeNotice: string;
    }>('/api/payments/initiate', {
      method: 'POST',
      body: JSON.stringify({ userId, packageId, gateway }),
    });
  },
  confirmWebhook(orderId: string, webhookToken: string, status: 'success' | 'failed' = 'success') {
    return request<{ ok: boolean; order: PaymentLedgerEntry; user: UserProfile }>('/api/payments/webhook', {
      method: 'POST',
      body: JSON.stringify({ orderId, webhookToken, status }),
    });
  },
  getMessages(channel: ChatChannel, userId: string) {
    return request<{ messages: ChatMessage[] }>(
      `/api/chat?channel=${encodeURIComponent(channel)}&userId=${encodeURIComponent(userId)}`
    );
  },
  sendMessage(channel: ChatChannel, userId: string, text: string) {
    return request<{ message: ChatMessage }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ channel, userId, text }),
    });
  },
  saveVideo(payload: {
    userId: string;
    title: string;
    caption: string;
    aspect: '9:16' | '16:9' | '1:1';
    durationSec: number;
    quality: '720p' | '1080p';
    thumbnail: string;
    templateId?: string;
  }) {
    return request<{ video: VideoRecord; user: UserProfile; coinsAwarded: number }>('/api/videos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  reportVideo(videoId: string, reason: string) {
    return request<{ ok: boolean; video: VideoRecord }>('/api/videos/report', {
      method: 'POST',
      body: JSON.stringify({ videoId, reason }),
    });
  },
  submitReview(userId: string, rating: number, comment: string) {
    return request<{ review: ReviewEntry; user: UserProfile; coinsAwarded: number }>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({ userId, rating, comment }),
    });
  },
  submitCallback(payload: { userId: string; topic: string; preferredTime: string; note: string }) {
    return request<{ callback: { id: string } }>('/api/callbacks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  generateAI(userId: string, mode: 'captions' | 'video_script' | 'idea', prompt: string) {
    return request<{ result: string; mode: string }>('/api/ai/generate', {
      method: 'POST',
      body: JSON.stringify({ userId, mode, prompt }),
    });
  },
  askAiHelper(prompt: string, history: Array<{ role: 'user' | 'assistant'; text: string }>) {
    return request<{ reply: string }>('/api/ai/helper', {
      method: 'POST',
      body: JSON.stringify({ prompt, history }),
    });
  },
  trackOpen(visitorId: string, isStandalone: boolean) {
    return request<{ ok: boolean }>('/api/analytics/open', {
      method: 'POST',
      body: JSON.stringify({ visitorId, isStandalone }),
    });
  },
  trackInstall(visitorId: string) {
    return request<{ ok: boolean }>('/api/analytics/install', {
      method: 'POST',
      body: JSON.stringify({ visitorId }),
    });
  },
  trackPing(visitorId: string) {
    return request<{ ok: boolean }>('/api/analytics/ping', {
      method: 'POST',
      body: JSON.stringify({ visitorId }),
    });
  },

  // ---- Admin APIs (token kept in memory only) ----
  adminStatus() {
    return request<{
      configured: boolean;
      needsSetup: boolean;
      envOverride: boolean;
      biometricEnabled: boolean;
    }>('/api/admin/status');
  },
  adminSetup(password: string) {
    return request<{ token: string }>('/api/admin/setup', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },
  adminLogin(password: string) {
    return request<{ token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },
  adminBiometricRegister(token: string, credentialId: string) {
    return request<{ ok: boolean; biometricEnabled: boolean }>('/api/admin/biometric/register', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ credentialId }),
    });
  },
  adminBiometricToggle(token: string, enabled: boolean) {
    return request<{ ok: boolean; biometricEnabled: boolean }>('/api/admin/biometric/toggle', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ enabled }),
    });
  },
  adminBiometricLogin(credentialId: string) {
    return request<{ token: string }>('/api/admin/biometric/login', {
      method: 'POST',
      body: JSON.stringify({ credentialId }),
    });
  },
  adminLogout(token: string) {
    return request<{ ok: boolean }>('/api/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  },
  adminDashboard(token: string) {
    return request<{
      wallet: {
        totalGrossRs: number;
        totalFeesRs: number;
        totalNetRs: number;
        totalWithdrawnRs: number;
        availableBalanceRs: number;
        confirmedOrdersCount: number;
        coinRedemptionsCount: number;
      };
      analytics: AdminAnalyticsSummary;
      flags: AdminFeatureFlags;
      merchantStatus: MerchantConfigStatus;
      promoAd: PromoAd | null;
      ledger: PaymentLedgerEntry[];
      withdrawals: Array<{
        id: string;
        gateway: 'jazzcash' | 'easypaisa';
        accountMask: string;
        amountRs: number;
        status: string;
        createdAt: number;
      }>;
      users: UserProfile[];
      pendingVideos: VideoRecord[];
      allVideos: VideoRecord[];
      notifications: Array<{
        id: string;
        title: string;
        body: string;
        type: string;
        read: boolean;
        createdAt: number;
      }>;
      callbacks: Array<{
        id: string;
        userId: string;
        userName: string;
        topic: string;
        preferredTime: string;
        note: string;
        createdAt: number;
      }>;
      reviews: ReviewEntry[];
      privateChats: ChatMessage[];
    }>('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },
  adminUpdateFlags(token: string, flags: Partial<AdminFeatureFlags>) {
    return request<{ flags: AdminFeatureFlags }>('/api/admin/flags', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(flags),
    });
  },
  adminUpdateMerchant(
    token: string,
    payload: {
      jazzcashMerchantId?: string;
      jazzcashPassword?: string;
      easypaisaStoreId?: string;
      easypaisaHashKey?: string;
    }
  ) {
    return request<{ merchantStatus: MerchantConfigStatus }>('/api/admin/merchant', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },
  adminSavePromoAd(
    token: string,
    payload: {
      title: string;
      description: string;
      ctaLink: string;
      ctaLabel: string;
      durationSec: number;
      active: boolean;
      videoBase64?: string;
      videoMime?: string;
      videoUrl?: string;
    }
  ) {
    return request<{ promoAd: PromoAd }>('/api/admin/promo-ad', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },
  adminModerateVideo(token: string, videoId: string, decision: 'approved' | 'rejected') {
    return request<{ video: VideoRecord }>('/api/admin/videos/moderate', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ videoId, decision }),
    });
  },
  adminWithdraw(token: string, gateway: 'jazzcash' | 'easypaisa', accountNumber: string, amountRs: number) {
    return request<{ withdrawal: { id: string; amountRs: number }; wallet: { availableBalanceRs: number } }>(
      '/api/admin/withdraw',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ gateway, accountNumber, amountRs }),
      }
    );
  },
  adminReplyChat(token: string, channel: 'admin_private' | 'requirement', targetUserId: string, text: string) {
    return request<{ message: ChatMessage }>('/api/admin/chat/reply', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ channel, targetUserId, text }),
    });
  },
  adminMarkNotificationsRead(token: string) {
    return request<{ ok: boolean }>('/api/admin/notifications/read', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  },
};
