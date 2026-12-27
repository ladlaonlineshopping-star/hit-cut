import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Coins,
  Crown,
  Fingerprint,
  Home,
  LayoutTemplate,
  LogOut,
  MessageSquare,
  Plus,
  Settings,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AiHelperView } from './components/AiHelperView';
import { ChatView } from './components/ChatView';
import { HomeView } from './components/HomeView';
import {
  AccountModal,
  AiStudioModal,
  CallbackModal,
  GalleryLabModal,
  HelpModal,
  LikesModal,
  ModalShell,
  PaymentModal,
  ProLockModal,
  PromoAdModal,
  QrModal,
  ReviewModal,
} from './components/Modals';
import { ProfileView } from './components/ProfileView';
import { HcLogo, SplashScreen } from './components/SplashLogo';
import { TemplatesView } from './components/TemplatesView';
import { VideoEditor } from './components/VideoEditor';
import { WalletView } from './components/WalletView';
import { WordEditor } from './components/WordEditor';
import { TEMPLATES } from './data/catalog';
import { api } from './lib/api';
import {
  enrollBiometric,
  getSavedUserCredentialId,
  getUserBiometricEnabled,
  setUserBiometricEnabled,
  verifyBiometric,
} from './lib/biometrics';
import { getVisitorId, isStandaloneMode } from './lib/visitor';
import type {
  AdminFeatureFlags,
  AppNotification,
  CoinTransaction,
  NavTab,
  PaymentLedgerEntry,
  ProPackage,
  PromoAd,
  ReviewEntry,
  TemplateDef,
  ToolCategory,
  ToolDef,
  UserProfile,
  VideoRecord,
} from './types';

interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

const DEFAULT_USER: UserProfile = {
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
  createdAt: Date.now(),
};

const DEFAULT_FLAGS: AdminFeatureFlags = {
  adsButtonEnabled: true,
  coinsSystemEnabled: true,
  referralSystemEnabled: true,
  watchAdCoinsEnabled: true,
  betweenVideoAdsEnabled: true,
  shopEnabled: false,
  socialEnabled: false,
};

export default function App() {
  // Splash hides after 1.3 sec
  const [showSplash, setShowSplash] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setShowSplash(false), 1300);
    return () => window.clearTimeout(t);
  }, []);

  // Core app state synced with backend
  const [userId, setUserId] = useState<string>(() => {
    try {
      return localStorage.getItem('hitcut_user_id') || 'LADLA-143';
    } catch {
      return 'LADLA-143';
    }
  });
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);
  const [flags, setFlags] = useState<AdminFeatureFlags>(DEFAULT_FLAGS);
  const [promoAd, setPromoAd] = useState<PromoAd | null>(null);
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [coinHistory, setCoinHistory] = useState<CoinTransaction[]>([]);
  const [userPayments, setUserPayments] = useState<PaymentLedgerEntry[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [reviews, setReviews] = useState<ReviewEntry[]>([]);

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [walletOpen, setWalletOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toolCategory, setToolCategory] = useState<ToolCategory>('all');
  const [recentToolIds, setRecentToolIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('hitcut_recent_tools');
      return saved ? (JSON.parse(saved) as string[]) : ['text', 'cut', 'filter', 'music'];
    } catch {
      return ['text', 'cut', 'filter', 'music'];
    }
  });

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<string>('text');
  const [editorTemplate, setEditorTemplate] = useState<TemplateDef | null>(null);
  const [wordOpen, setWordOpen] = useState(false);
  const [aiHelperOpen, setAiHelperOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [userBioEnabled, setUserBioEnabled] = useState<boolean>(() => getUserBiometricEnabled());

  // Modals state
  const [adminOpen, setAdminOpen] = useState(false);
  const [proLockTool, setProLockTool] = useState<string | null>(null);
  const [aiStudioOpen, setAiStudioOpen] = useState(false);
  const [adModal, setAdModal] = useState<{ open: boolean; mode: 'watch_ad' | 'interstitial' }>({
    open: false,
    mode: 'watch_ad',
  });
  const [paymentModal, setPaymentModal] = useState<{
    open: boolean;
    pkg: ProPackage | null;
    gateway: 'jazzcash' | 'easypaisa';
  }>({ open: false, pkg: null, gateway: 'jazzcash' });
  const [galleryModal, setGalleryModal] = useState<{ open: boolean; title: string }>({
    open: false,
    title: 'Gallery',
  });
  const [reviewOpen, setReviewOpen] = useState(false);
  const [referOpen, setReferOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [callbackOpen, setCallbackOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [likesOpen, setLikesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [notifsOpen, setNotifsOpen] = useState(false);
  const [offInfoModal, setOffInfoModal] = useState<{ open: boolean; title: string; body: string }>({
    open: false,
    title: '',
    body: '',
  });

  // Toast
  const [toast, setToast] = useState<ToastItem | null>(null);
  const notify = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3400);
  }, []);

  const refreshApp = useCallback(async (idOverride?: string) => {
    const targetId = idOverride || userId;
    try {
      const data = await api.bootstrap(targetId);
      setUser(data.user);
      setFlags(data.flags);
      setPromoAd(data.promoAd);
      setVideos(data.recentVideos);
      setCoinHistory(data.coinHistory);
      setUserPayments(data.userPayments);
      setNotifications(data.notifications);
      setReviews(data.reviews);
    } catch {
      // Keep UI responsive during transient network hiccups
    }
  }, [userId]);

  useEffect(() => {
    void refreshApp(userId);
  }, [userId, refreshApp]);

  // Track real app open & online heartbeat (anonymous visitor ID)
  useEffect(() => {
    const vid = getVisitorId();
    void api.trackOpen(vid, isStandaloneMode()).catch(() => {});
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void api.trackPing(vid).catch(() => {});
      }
    }, 60_000);
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void api.trackPing(vid).catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const recordRecentTool = (id: string) => {
    setRecentToolIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 8);
      try {
        localStorage.setItem('hitcut_recent_tools', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const openEditor = (tab = 'text', tpl: TemplateDef | null = null) => {
    setEditorTab(tab);
    setEditorTemplate(tpl);
    setEditorOpen(true);
  };

  const goWallet = () => {
    setWalletOpen(true);
    setActiveTab('home');
  };

  const handleUseTemplate = async (tpl: TemplateDef) => {
    openEditor('text', tpl);
    if (flags.coinsSystemEnabled) {
      try {
        const res = await api.awardCoins(user.id, 'template', tpl.title);
        setUser(res.user);
        notify(`${tpl.title} loaded! +${res.awarded} Coins earned.`, 'success');
      } catch {
        notify(`${tpl.title} loaded inside editor.`, 'info');
      }
    } else {
      notify(`${tpl.title} loaded inside editor.`, 'info');
    }
  };

  const handleClaimProWithCoins = async () => {
    try {
      const res = await api.claimProWithCoins(user.id);
      setUser(res.user);
      void refreshApp();
      notify('1 Day PRO activated via 100 Coins! All PRO tools unlocked.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : '100 Coins zaroori hain', 'error');
    }
  };

  const handleShareTemplate = async (tpl: TemplateDef) => {
    const shareUrl = `${window.location.origin}/?tpl=${encodeURIComponent(tpl.id)}&ref=${encodeURIComponent(user.referralCode)}`;
    const shareText = `HIT CUT Template: ${tpl.title} — ${tpl.subtitle}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: tpl.title, text: shareText, url: shareUrl });
      } catch {
        // user dismissed
      }
    } else {
      try {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      } catch {
        // ignore clipboard errors
      }
    }
    if (flags.coinsSystemEnabled) {
      try {
        const res = await api.awardCoins(user.id, 'share', tpl.title);
        setUser(res.user);
        notify(`"${tpl.title}" share ho gaya! +${res.awarded} Coins.`, 'success');
        return;
      } catch {
        // ignore
      }
    }
    notify(`"${tpl.title}" link share ke liye ready hai!`, 'success');
  };

  const handleToggleLanguage = async () => {
    const nextLang = user.language === 'English' ? 'Roman Urdu' : 'English';
    setUser((prev) => ({ ...prev, language: nextLang }));
    try {
      const res = await api.updateUser({ userId: user.id, language: nextLang });
      setUser(res.user);
    } catch {
      // keep local UI updated
    }
    notify(nextLang === 'English' ? 'Language: English' : 'Zuban: Roman Urdu', 'success');
  };

  const handleToggleUserBiometric = async () => {
    try {
      if (userBioEnabled) {
        setUserBiometricEnabled(false);
        setUserBioEnabled(false);
        notify('Fingerprint OFF kar diya gaya.', 'info');
      } else {
        await enrollBiometric(user.id, 'user');
        setUserBiometricEnabled(true);
        setUserBioEnabled(true);
        notify('Fingerprint ON ho gaya!', 'success');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Fingerprint error.', 'error');
    }
  };

  const handleUserFingerprintLogin = async () => {
    try {
      await verifyBiometric(getSavedUserCredentialId());
      notify(`Fingerprint verified! Welcome ${user.id}.`, 'success');
      setAccountOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Fingerprint verify fail hua.', 'error');
    }
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('hitcut_user_id');
    } catch {
      // ignore
    }
    setUserId('LADLA-143');
    setLogoutModalOpen(false);
    setWalletOpen(false);
    setActiveTab('home');
    notify('Logout ho gaya. Dobara Account se login karein.', 'info');
  };

  const handleDeleteAccount = async () => {
    try {
      await api.deleteUser(user.id);
    } catch {
      // proceed clearing local identity
    }
    try {
      localStorage.removeItem('hitcut_user_id');
      setUserBiometricEnabled(false);
    } catch {
      // ignore
    }
    setUserBioEnabled(false);
    setUserId('LADLA-143');
    setLogoutModalOpen(false);
    setWalletOpen(false);
    setActiveTab('home');
    notify('Account delete ho gaya.', 'info');
    void refreshApp('LADLA-143');
  };

  const handleShare = async (platform: string) => {
    const shareUrl = `${window.location.origin}/?ref=${encodeURIComponent(user.referralCode)}`;
    const shareText = `HIT CUT All in One Video Editor FREE + AI — Islamic, Jumma Mubarak & Beat Sync 9:16 HD videos banayein!`;

    if (navigator.share) {
      try {
        await navigator.share({ title: 'HIT CUT Video Editor', text: shareText, url: shareUrl });
      } catch {
        // user dismissed share sheet
      }
    } else {
      try {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      } catch {
        // clipboard unavailable
      }
    }

    if (flags.coinsSystemEnabled) {
      try {
        const res = await api.awardCoins(user.id, 'share', platform);
        setUser(res.user);
        void refreshApp();
        notify(`Shared for ${platform}! +${res.awarded} Coins added.`, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : `Link ready for ${platform}!`, 'info');
      }
    } else {
      notify(`App link copied for ${platform}!`, 'success');
    }
  };

  const handleCopyAppLink = async () => {
    const link = `${window.location.origin}/?ref=${encodeURIComponent(user.referralCode)}`;
    try {
      await navigator.clipboard.writeText(link);
      notify('Direct App Link copied! Share everywhere (no Play Store needed).', 'success');
    } catch {
      notify(link, 'info');
    }
  };

  const handleWatchAdClick = () => {
    if (!flags.adsButtonEnabled || !flags.watchAdCoinsEnabled) {
      notify('Watch Ad +20 Coins abhi Admin ne OFF kiya hai.', 'info');
      return;
    }
    setAdModal({ open: true, mode: 'watch_ad' });
  };

  const handleClaimWatchAdReward = async () => {
    setAdModal({ open: false, mode: 'watch_ad' });
    try {
      const res = await api.awardCoins(user.id, 'watch_ad');
      setUser(res.user);
      void refreshApp();
      notify(`Ad complete! +${res.awarded} Coins added to your wallet.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not award coins', 'error');
    }
  };

  const handleToolClick = (tool: ToolDef) => {
    recordRecentTool(tool.id);

    if (tool.id === 'shop') {
      if (!flags.shopEnabled) {
        setOffInfoModal({
          open: true,
          title: 'Shop OFF',
          body: 'Shop abhi Admin ne OFF rakhi hai. Jab Admin Panel se ON kiya jayega, creator templates & assets yahan live honge.',
        });
        return;
      }
      notify('Shop ON hai — Templates store khul raha hai.', 'info');
      setWalletOpen(false);
      setActiveTab('template');
      return;
    }

    if (tool.id === 'social') {
      if (!flags.socialEnabled) {
        setOffInfoModal({
          open: true,
          title: 'Social OFF',
          body: 'Social feed abhi Admin ne OFF rakha hai. Community chat ke liye Chat tab open karein.',
        });
        return;
      }
      setWalletOpen(false);
      setActiveTab('chat');
      return;
    }

    // Rule 2: PRO tools stay locked unless PRO is active
    if (tool.tier === 'pro' && !user.isPro) {
      setProLockTool(tool.label);
      return;
    }

    if (tool.action === 'editor') {
      openEditor(tool.editorTab || 'text');
    } else if (tool.action === 'ai-studio') {
      setAiStudioOpen(true);
    } else if (tool.action === 'pro-lock') {
      openEditor('pro');
    } else if (tool.action === 'template') {
      setWalletOpen(false);
      setActiveTab('template');
    } else if (tool.action === 'gallery') {
      setGalleryModal({ open: true, title: 'My Saved Gallery' });
    } else if (tool.action === 'lab') {
      setGalleryModal({ open: true, title: 'Video Lab & Moderation Check' });
    } else if (tool.action === 'wallet') {
      goWallet();
    } else if (tool.action === 'refer') {
      if (!flags.referralSystemEnabled) {
        notify('Referral System abhi Admin ne OFF kiya hai.', 'info');
        return;
      }
      setReferOpen(true);
    } else if (tool.action === 'chat') {
      setWalletOpen(false);
      setActiveTab('chat');
    } else if (tool.action === 'review') {
      setReviewOpen(true);
    }
  };

  const handleProfileAction = (action: string) => {
    switch (action) {
      case 'generate':
        if (user.isPro) setAiStudioOpen(true);
        else openEditor('auto');
        break;
      case 'video_editing':
        openEditor('cut');
        break;
      case 'photo_editing':
        openEditor('filter');
        break;
      case 'baqi_tools':
        setWalletOpen(false);
        setActiveTab('home');
        setToolCategory('all');
        break;
      case 'like':
        setLikesOpen(true);
        break;
      case 'history':
        setHistoryOpen(true);
        break;
      case 'qr_code':
        setQrOpen(true);
        break;
      case 'coin_system':
        goWallet();
        break;
      case 'referral':
        if (!flags.referralSystemEnabled) {
          notify('Referral System abhi Admin ne OFF kiya hai.', 'info');
        } else {
          setReferOpen(true);
        }
        break;
      case 'review':
        setReviewOpen(true);
        break;
      case 'call':
        setCallbackOpen(true);
        break;
      case 'help_center':
        setHelpOpen(true);
        break;
      case 'account':
        setAccountOpen(true);
        break;
      case 'setting':
        setSettingsOpen(true);
        break;
      case 'admin_panel':
        setAdminOpen(true);
        break;
      default:
        break;
    }
  };

  const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://hitcut.app'}/?ref=${encodeURIComponent(user.referralCode)}`;

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#161616] flex flex-col">
      {/* Splash Screen — hides after 1.3s */}
      <SplashScreen visible={showSplash} />

      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-black/8">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2">
          {/* Brand Zone */}
          <button
            type="button"
            onClick={() => {
              setWalletOpen(false);
              setActiveTab('home');
            }}
            className="flex items-center gap-2 shrink-0 whitespace-nowrap"
          >
            <HcLogo size={32} />
            <span className="font-display text-2xl font-extrabold tracking-tight text-[#111318] leading-none">
              HIT CUT
            </span>
          </button>

          {/* Actions Zone */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setWalletOpen(false);
                setActiveTab('chat');
              }}
              aria-label="Open Chat"
              className="min-h-[38px] px-2.5 sm:px-3 rounded-xl bg-[#F5F6F8] hover:bg-black/8 text-[#161616] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-4 h-4 text-[#FF6B00]" />
              <span className="hidden sm:inline">Chat</span>
            </button>

            <button
              type="button"
              onClick={goWallet}
              className="min-h-[38px] px-2.5 sm:px-3 rounded-xl bg-[#FFF3E8] hover:bg-[#FF6B00]/20 text-[#FF6B00] text-xs font-bold inline-flex items-center gap-1 tabular-nums whitespace-nowrap shrink-0"
            >
              <Coins className="w-4 h-4" />
              <span>{user.coins}</span>
              <span className="hidden md:inline">Coins</span>
            </button>

            <button
              type="button"
              onClick={goWallet}
              className={`min-h-[38px] px-2.5 sm:px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                user.isPro
                  ? 'bg-[#FF6B00] text-white'
                  : 'bg-[#111318] hover:bg-black text-[#FF9A3C]'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>PRO</span>
            </button>

            <button
              type="button"
              onClick={() => setNotifsOpen(true)}
              aria-label="Notifications"
              className="hidden sm:inline-flex relative w-9 h-9 rounded-xl bg-[#F5F6F8] hover:bg-black/8 items-center justify-center shrink-0"
            >
              <Bell className="w-4 h-4 text-[#161616]" />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF6B00]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setWalletOpen(false);
                setActiveTab('profile');
              }}
              title={user.id}
              className="min-h-[38px] inline-flex items-center gap-1.5 pl-1 pr-2 rounded-xl bg-[#F5F6F8] hover:bg-black/8 transition-colors shrink-0"
            >
              <span className="w-7 h-7 rounded-lg bg-[#FF6B00] text-white text-xs font-extrabold flex items-center justify-center">
                {user.avatarLetter}
              </span>
              <span className="hidden lg:inline text-xs font-mono font-bold text-[#161616] max-w-[90px] truncate">
                {user.id}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Canvas */}
      <main
        className={`flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pb-24 ${
          !walletOpen && activeTab === 'home' ? 'pt-0' : 'pt-5'
        }`}
      >
        {walletOpen ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setWalletOpen(false)}
              className="text-xs font-bold text-[#FF6B00] hover:underline"
            >
              ← Back to {activeTab === 'home' ? 'Home' : activeTab}
            </button>
            <WalletView
              user={user}
              flags={flags}
              coinHistory={coinHistory}
              userPayments={userPayments}
              onClaimProWithCoins={() => void handleClaimProWithCoins()}
              onSelectProPackage={(pkg, gateway) => setPaymentModal({ open: true, pkg, gateway })}
              onWatchAd={handleWatchAdClick}
              onOpenCreateId={() => setAccountOpen(true)}
              onShareBonus={() => void handleShare('App Link')}
              onOpenTemplates={() => {
                setWalletOpen(false);
                setActiveTab('template');
              }}
              onOpenEditor={() => openEditor('text')}
              onOpenReview={() => setReviewOpen(true)}
            />
          </div>
        ) : activeTab === 'home' ? (
          <HomeView
            user={user}
            flags={flags}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            activeCategory={toolCategory}
            onCategoryChange={setToolCategory}
            recentToolIds={recentToolIds}
            onToolClick={handleToolClick}
            onOpenEditor={(tab) => openEditor(tab)}
            onOpenTemplates={() => setActiveTab('template')}
            onOpenWallet={goWallet}
            onOpenChat={() => setActiveTab('chat')}
            onOpenProModal={goWallet}
            onOpenLab={() => setGalleryModal({ open: true, title: 'Video Lab & Moderation Check' })}
            onClaimProWithCoins={() => void handleClaimProWithCoins()}
            onWatchAd={handleWatchAdClick}
            onShare={(p) => void handleShare(p)}
            onHeroSaveExport={() => openEditor('text')}
            onUseJummaTemplate={() => void handleUseTemplate(TEMPLATES[1])}
            onOpenWord={() => setWordOpen(true)}
            onOpenAiHelper={() => setAiHelperOpen(true)}
            onOpenHelpContact={() => setHelpOpen(true)}
            onToggleLanguage={() => void handleToggleLanguage()}
            onOpenLogoutDelete={() => setLogoutModalOpen(true)}
          />
        ) : activeTab === 'template' ? (
          <TemplatesView
            user={user}
            coinsEnabled={flags.coinsSystemEnabled}
            onUseTemplate={(tpl) => void handleUseTemplate(tpl)}
            onShareTemplate={(tpl) => void handleShareTemplate(tpl)}
            onNotify={notify}
            onToggleLike={async (id) => {
              try {
                const res = await api.toggleLike(user.id, id);
                setUser(res.user);
                notify(res.liked ? 'Template liked!' : 'Removed from likes.', 'info');
              } catch {
                // ignore
              }
            }}
          />
        ) : activeTab === 'chat' ? (
          <ChatView user={user} onNotify={notify} />
        ) : (
          <ProfileView
            user={user}
            likesCount={user.likes.length}
            videosCount={videos.length}
            onAction={handleProfileAction}
            onCopyId={() => {
              void navigator.clipboard?.writeText(user.id);
              notify(`ID ${user.id} copied!`, 'success');
            }}
          />
        )}
      </main>

      {/* Fixed Bottom Navigation: Home, Template, Create AI FREE, Chat, Profile */}
      <nav
        aria-label="Primary bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-black/8"
      >
        <div className="max-w-3xl mx-auto h-full grid grid-cols-5 items-center px-1">
          <button
            type="button"
            onClick={() => {
              setWalletOpen(false);
              setActiveTab('home');
            }}
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              !walletOpen && activeTab === 'home' ? 'text-[#FF6B00]' : 'text-[#161616]/55'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWalletOpen(false);
              setActiveTab('template');
            }}
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              !walletOpen && activeTab === 'template' ? 'text-[#FF6B00]' : 'text-[#161616]/55'
            }`}
          >
            <LayoutTemplate className="w-5 h-5" />
            <span>Template</span>
          </button>

          <button
            type="button"
            onClick={() => openEditor('text')}
            className="h-full flex flex-col items-center justify-center gap-0.5 -mt-3"
          >
            <span className="w-12 h-11 rounded-2xl bg-gradient-to-br from-[#FF6B00] to-[#FF9A3C] text-white shadow-lg shadow-[#FF6B00]/30 flex items-center justify-center active:scale-95 transition-transform">
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </span>
            <span className="text-[9px] font-extrabold text-[#111318] whitespace-nowrap">
              Create AI FREE
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWalletOpen(false);
              setActiveTab('chat');
            }}
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              !walletOpen && activeTab === 'chat' ? 'text-[#FF6B00]' : 'text-[#161616]/55'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            <span>Chat</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWalletOpen(false);
              setActiveTab('profile');
            }}
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              !walletOpen && activeTab === 'profile' ? 'text-[#FF6B00]' : 'text-[#161616]/55'
            }`}
          >
            <User className="w-5 h-5" />
            <span>Profile</span>
          </button>
        </div>
      </nav>

      {/* Full In-App HD Video Editor */}
      <VideoEditor
        open={editorOpen}
        initialTab={editorTab}
        template={editorTemplate}
        user={user}
        onClose={() => setEditorOpen(false)}
        onRequestProModal={() => {
          setEditorOpen(false);
          goWallet();
        }}
        onClaimProWithCoins={() => void handleClaimProWithCoins()}
        onNotify={notify}
        onVideoSaved={({ status, title, coinsAwarded, user: updatedUser }) => {
          setUser(updatedUser);
          void refreshApp();
          if (status === 'approved') {
            notify(
              `Saved & Auto-Approved: "${title}"${coinsAwarded > 0 ? ` (+${coinsAwarded} Coins)` : ''}`,
              'success'
            );
          } else {
            notify(
              `"${title}" Security review ke liye Admin ko bhej diya gaya hai.`,
              'info'
            );
          }
          // Rule 9: Small Ad between videos for FREE users only (no ads on PRO users!)
          if (!updatedUser.isPro && flags.betweenVideoAdsEnabled) {
            setEditorOpen(false);
            setAdModal({ open: true, mode: 'interstitial' });
          }
        }}
      />

      {/* Full In-App MS Word - Assignment Banao Editor */}
      <WordEditor
        open={wordOpen}
        onClose={() => setWordOpen(false)}
        onNotify={notify}
      />

      {/* Full In-App Meta AI Helper Chat Page */}
      <AiHelperView
        open={aiHelperOpen}
        onClose={() => setAiHelperOpen(false)}
        language={user.language}
        onNotify={notify}
      />

      {/* Hidden Admin Panel */}
      <AdminPanelModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        onGlobalRefresh={() => void refreshApp()}
        onNotify={notify}
      />

      {/* Watch Ad & Between-Video Interstitial Ad Modal */}
      <PromoAdModal
        open={adModal.open}
        mode={adModal.mode}
        promoAd={promoAd}
        onClose={() => setAdModal({ open: false, mode: 'interstitial' })}
        onClaimReward={() => void handleClaimWatchAdReward()}
      />

      {/* JazzCash / EasyPaisa Merchant Payment + Webhook Modal */}
      <PaymentModal
        open={paymentModal.open}
        pkg={paymentModal.pkg}
        gateway={paymentModal.gateway}
        userId={user.id}
        onClose={() => setPaymentModal((p) => ({ ...p, open: false }))}
        onConfirmed={(updatedUser) => {
          setUser(updatedUser);
          void refreshApp();
          notify(`${updatedUser.proPlanName || 'PRO'} unlocked! Zero Ads ON.`, 'success');
        }}
        onNotify={notify}
      />

      <ProLockModal
        open={Boolean(proLockTool)}
        toolName={proLockTool || 'PRO Tool'}
        coins={user.coins}
        onClose={() => setProLockTool(null)}
        onClaimCoins={() => {
          setProLockTool(null);
          void handleClaimProWithCoins();
        }}
        onOpenWallet={() => {
          setProLockTool(null);
          goWallet();
        }}
      />

      <AiStudioModal
        open={aiStudioOpen}
        user={user}
        onClose={() => setAiStudioOpen(false)}
        onNotify={notify}
      />

      <GalleryLabModal
        open={galleryModal.open}
        title={galleryModal.title}
        videos={videos}
        onClose={() => setGalleryModal((g) => ({ ...g, open: false }))}
        onOpenEditor={() => {
          setGalleryModal((g) => ({ ...g, open: false }));
          openEditor('text');
        }}
        onReport={async (videoId) => {
          try {
            await api.reportVideo(videoId, 'Flagged from Lab for Admin check');
            void refreshApp();
            notify('Video Admin Security queue me bhej diya gaya hai.', 'info');
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Report failed', 'error');
          }
        }}
      />

      <ReviewModal
        open={reviewOpen}
        reviews={reviews}
        onClose={() => setReviewOpen(false)}
        onSubmit={async (rating, comment) => {
          try {
            const res = await api.submitReview(user.id, rating, comment);
            setUser(res.user);
            setReviews((prev) => [res.review, ...prev]);
            notify(
              `Review posted!${res.coinsAwarded > 0 ? ` +${res.coinsAwarded} Coins earned.` : ''}`,
              'success'
            );
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Review failed', 'error');
          }
        }}
      />

      <ModalShell open={referOpen} title="Refer & Earn" onClose={() => setReferOpen(false)} maxWidth="max-w-md">
        <div className="space-y-4 text-xs">
          <div className="rounded-2xl bg-[#111318] text-white p-4 text-center space-y-1">
            <p className="text-[#FF9A3C] font-semibold">Your Referral Code</p>
            <p className="font-mono text-2xl font-extrabold">{user.referralCode}</p>
            <p className="text-white/65">Shares completed: {user.referralsCount}</p>
          </div>
          <p className="text-[#161616]/70 leading-relaxed">
            Direct App Link share karein — koi Play Store zaroori nahi. Har referral share par +15 Coins jab Coins System ON ho.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleCopyAppLink()}
              className="h-10 rounded-xl bg-[#F5F6F8] text-[#161616] font-bold"
            >
              Copy Link
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await api.awardCoins(user.id, 'refer');
                  setUser(res.user);
                  notify(`Referral link shared! +${res.awarded} Coins added.`, 'success');
                } catch (err) {
                  notify(err instanceof Error ? err.message : 'Referral OFF', 'info');
                }
                void handleCopyAppLink();
              }}
              className="h-10 rounded-xl bg-[#FF6B00] text-white font-bold"
            >
              Share (+15)
            </button>
          </div>
        </div>
      </ModalShell>

      <QrModal
        open={qrOpen}
        url={shareUrl}
        referralCode={user.referralCode}
        onClose={() => setQrOpen(false)}
        onCopy={() => void handleCopyAppLink()}
      />

      <CallbackModal
        open={callbackOpen}
        onClose={() => setCallbackOpen(false)}
        onSubmit={async (topic, time, note) => {
          try {
            await api.submitCallback({ userId: user.id, topic, preferredTime: time, note });
            setCallbackOpen(false);
            notify('Support callback request Admin ko bhej di gayi hai!', 'success');
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Failed', 'error');
          }
        }}
      />

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      <LikesModal
        open={likesOpen}
        likes={user.likes}
        onClose={() => setLikesOpen(false)}
        onUseTemplate={(id) => {
          const tpl = TEMPLATES.find((t) => t.id === id);
          if (tpl) {
            setLikesOpen(false);
            void handleUseTemplate(tpl);
          }
        }}
      />

      <AccountModal
        open={accountOpen}
        user={user}
        biometricEnabled={userBioEnabled}
        onToggleBiometric={handleToggleUserBiometric}
        onFingerprintLogin={handleUserFingerprintLogin}
        onClose={() => setAccountOpen(false)}
        onUpdateName={async (name) => {
          try {
            const res = await api.updateUser({ userId: user.id, displayName: name });
            setUser(res.user);
            notify('Account name updated!', 'success');
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Update failed', 'error');
          }
        }}
        onCreateId={async (newId) => {
          try {
            const res = await api.createId(newId);
            setUser(res.user);
            setUserId(res.user.id);
            try {
              localStorage.setItem('hitcut_user_id', res.user.id);
            } catch {
              // ignore
            }
            setAccountOpen(false);
            notify(
              `ID ${res.user.id} ready!${res.bonusAwarded > 0 ? ` +${res.bonusAwarded} Coins Bonus!` : ''}`,
              'success'
            );
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Create ID failed', 'error');
          }
        }}
      />

      <ModalShell open={historyOpen} title="Export & Coins History" onClose={() => setHistoryOpen(false)}>
        <div className="space-y-4 text-xs">
          <div>
            <p className="font-bold mb-2">Exported Videos ({videos.length})</p>
            {videos.length === 0 ? (
              <p className="text-[#161616]/50">No exports yet.</p>
            ) : (
              <div className="space-y-1.5">
                {videos.map((v) => (
                  <div key={v.id} className="p-2.5 rounded-xl bg-[#F5F6F8] flex justify-between">
                    <span className="font-semibold truncate">{v.title}</span>
                    <span className="font-mono text-[#FF6B00]">{v.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="pt-3 border-t border-black/8">
            <p className="font-bold mb-2">Coins Transactions ({coinHistory.length})</p>
            <div className="space-y-1.5">
              {coinHistory.slice(0, 12).map((c) => (
                <div key={c.id} className="p-2.5 rounded-xl bg-[#F5F6F8] flex justify-between">
                  <span className="truncate">{c.reason}</span>
                  <span className="font-mono font-bold">{c.amount > 0 ? `+${c.amount}` : c.amount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ModalShell>

      <ModalShell open={settingsOpen} title="Settings & Version" onClose={() => setSettingsOpen(false)} maxWidth="max-w-md">
        <div className="space-y-4 text-xs">
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#F5F6F8]">
            <div>
              <p className="font-bold">Default Export Quality</p>
              <p className="text-[#161616]/55">Saved videos gallery HD quality</p>
            </div>
            <select
              value={user.exportQuality}
              onChange={async (e) => {
                const res = await api.updateUser({
                  userId: user.id,
                  exportQuality: e.target.value as '720p' | '1080p',
                });
                setUser(res.user);
                notify(`Export quality set to ${e.target.value}`, 'success');
              }}
              className="h-9 px-2.5 rounded-lg bg-white border border-black/10 font-semibold"
            >
              <option value="1080p">1080p HD</option>
              <option value="720p">720p HD</option>
            </select>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#F5F6F8]">
            <div>
              <p className="font-bold">Notifications</p>
              <p className="text-[#161616]/55">PRO updates & chat alerts (FREE)</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                const res = await api.updateUser({
                  userId: user.id,
                  notificationsEnabled: !user.notificationsEnabled,
                });
                setUser(res.user);
                notify(`Notifications ${res.user.notificationsEnabled ? 'ON' : 'OFF'}`, 'info');
              }}
              className={`px-3 py-1.5 rounded-lg font-bold ${user.notificationsEnabled ? 'bg-emerald-600 text-white' : 'bg-black/20'}`}
            >
              {user.notificationsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/20">
            <div className="flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-[#FF6B00]" />
              <div>
                <p className="font-bold">Fingerprint On / Off</p>
                <p className="text-[#161616]/55">Device biometric login lock</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleToggleUserBiometric()}
              className={`min-w-[64px] px-3 py-1.5 rounded-lg font-bold ${
                userBioEnabled ? 'bg-[#FF6B00] text-white' : 'bg-black/20'
              }`}
            >
              {userBioEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="p-3 rounded-xl bg-[#FFF3E8] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#FF6B00]" />
              <div>
                <p className="font-bold text-[#161616]">HIT CUT Version 4</p>
                <p className="text-[#161616]/60">Link / APK sharing ready · V5 updates seamlessly</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              setAdminOpen(true);
            }}
            className="w-full h-11 rounded-xl bg-[#111318] text-white font-bold flex items-center justify-center gap-2"
          >
            <Shield className="w-4 h-4 text-[#FF9A3C]" />
            Open Admin Panel
          </button>
        </div>
      </ModalShell>

      <ModalShell open={notifsOpen} title="Notifications" onClose={() => setNotifsOpen(false)} maxWidth="max-w-md">
        {notifications.length === 0 ? (
          <p className="text-xs text-[#161616]/55 py-6 text-center">No new notifications yet.</p>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-[#F5F6F8] text-xs">
                <p className="font-bold">{n.title}</p>
                <p className="text-[#161616]/70 mt-0.5">{n.body}</p>
              </div>
            ))}
          </div>
        )}
      </ModalShell>

      <ModalShell
        open={logoutModalOpen}
        title="Logout / Delete Account"
        onClose={() => setLogoutModalOpen(false)}
        maxWidth="max-w-sm"
      >
        <div className="space-y-3 text-xs">
          <p className="text-[#161616]/75 leading-relaxed">
            Active Account: <strong className="font-mono">{user.id}</strong>. Logout karke account switch karein ya hamesha ke liye delete karein.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full h-11 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white font-bold inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Logout Account
          </button>
          <button
            type="button"
            onClick={() => void handleDeleteAccount()}
            className="w-full h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold inline-flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" /> Delete Account Permanently
          </button>
        </div>
      </ModalShell>

      <ModalShell
        open={offInfoModal.open}
        title={offInfoModal.title}
        onClose={() => setOffInfoModal((s) => ({ ...s, open: false }))}
        maxWidth="max-w-sm"
      >
        <p className="text-xs text-[#161616]/75 leading-relaxed">{offInfoModal.body}</p>
      </ModalShell>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-[90] px-4 py-2.5 rounded-xl text-xs font-bold shadow-xl max-w-[90vw] text-center animate-hc-fade-in ${
            toast.tone === 'success'
              ? 'bg-[#111318] text-[#FF9A3C] border border-[#FF6B00]/40'
              : toast.tone === 'error'
              ? 'bg-red-600 text-white'
              : 'bg-[#111318] text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
