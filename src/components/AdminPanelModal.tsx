import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  Fingerprint,
  KeyRound,
  Lock,
  LogOut,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Upload,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { enrollBiometric, verifyBiometric } from '../lib/biometrics';
import type {
  AdminAnalyticsSummary,
  AdminFeatureFlags,
  ChatMessage,
  MerchantConfigStatus,
  PaymentLedgerEntry,
  PromoAd,
  VideoRecord,
} from '../types';

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  onGlobalRefresh: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

type AdminTab = 'wallet' | 'controls' | 'ads' | 'merchant' | 'security' | 'notifications' | 'ledger';

export function AdminPanelModal({
  open,
  onClose,
  onGlobalRefresh,
  onNotify,
}: AdminPanelModalProps) {
  const [token, setToken] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envOverride, setEnvOverride] = useState(false);
  const [bioEnabled, setBioEnabled] = useState(false);
  const [bioBusy, setBioBusy] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [tab, setTab] = useState<AdminTab>('wallet');
  const [loading, setLoading] = useState(false);

  // Dashboard state
  const [wallet, setWallet] = useState({
    totalGrossRs: 0,
    totalFeesRs: 0,
    totalNetRs: 0,
    totalWithdrawnRs: 0,
    availableBalanceRs: 0,
    confirmedOrdersCount: 0,
    coinRedemptionsCount: 0,
  });
  const [analytics, setAnalytics] = useState<AdminAnalyticsSummary>({
    totalOpens: 0,
    uniqueUsers: 0,
    totalInstalls: 0,
    onlineToday: 0,
    onlineNow: 0,
    registeredUsers: 0,
  });
  const [flags, setFlags] = useState<AdminFeatureFlags | null>(null);
  const [merchantStatus, setMerchantStatus] = useState<MerchantConfigStatus | null>(null);
  const [promoAd, setPromoAd] = useState<PromoAd | null>(null);
  const [ledger, setLedger] = useState<PaymentLedgerEntry[]>([]);
  const [withdrawals, setWithdrawals] = useState<Array<{ id: string; gateway: string; accountMask: string; amountRs: number; status: string; createdAt: number }>>([]);
  const [pendingVideos, setPendingVideos] = useState<VideoRecord[]>([]);
  const [notifications, setNotifications] = useState<Array<{ id: string; title: string; body: string; type: string; read: boolean; createdAt: number }>>([]);
  const [privateChats, setPrivateChats] = useState<ChatMessage[]>([]);
  const [callbacks, setCallbacks] = useState<Array<{ id: string; userId: string; userName: string; topic: string; preferredTime: string; note: string; createdAt: number }>>([]);

  // Forms
  const [wdGateway, setWdGateway] = useState<'jazzcash' | 'easypaisa'>('jazzcash');
  const [wdAccount, setWdAccount] = useState('');
  const [wdAmount, setWdAmount] = useState('');

  const [jcId, setJcId] = useState('');
  const [jcPass, setJcPass] = useState('');
  const [epId, setEpId] = useState('');
  const [epHash, setEpHash] = useState('');

  const [adTitle, setAdTitle] = useState('');
  const [adDesc, setAdDesc] = useState('');
  const [adLink, setAdLink] = useState('');
  const [adLabel, setAdLabel] = useState('Open HIT CUT Link');
  const [adDuration, setAdDuration] = useState(5);
  const [adActive, setAdActive] = useState(true);
  const [adVideoBase64, setAdVideoBase64] = useState<string>('');
  const [adVideoMime, setAdVideoMime] = useState<string>('');
  const [adVideoName, setAdVideoName] = useState<string>('');

  const [replyTarget, setReplyTarget] = useState('LADLA-143');
  const [replyChannel, setReplyChannel] = useState<'admin_private' | 'requirement'>('admin_private');
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    if (!open) return;
    api.adminStatus().then((st) => {
      setNeedsSetup(st.needsSetup);
      setEnvOverride(st.envOverride);
      setBioEnabled(st.biometricEnabled);
    }).catch(() => {});
  }, [open]);

  const loadDashboard = async (activeToken: string) => {
    setLoading(true);
    try {
      const data = await api.adminDashboard(activeToken);
      setWallet(data.wallet);
      if (data.analytics) setAnalytics(data.analytics);
      setFlags(data.flags);
      setMerchantStatus(data.merchantStatus);
      setPromoAd(data.promoAd);
      setLedger(data.ledger);
      setWithdrawals(data.withdrawals);
      setPendingVideos(data.pendingVideos);
      setNotifications(data.notifications);
      setPrivateChats(data.privateChats);
      setCallbacks(data.callbacks);

      if (data.promoAd) {
        setAdTitle(data.promoAd.title);
        setAdDesc(data.promoAd.description);
        setAdLink(data.promoAd.ctaLink);
        setAdLabel(data.promoAd.ctaLabel);
        setAdDuration(data.promoAd.durationSec);
        setAdActive(data.promoAd.active);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Admin load failed', 'error');
      setToken(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && token) {
      void loadDashboard(token);
    }
  }, [open, token]);

  if (!open) return null;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = needsSetup
        ? await api.adminSetup(passwordInput)
        : await api.adminLogin(passwordInput);
      setToken(res.token);
      setPasswordInput('');
      setNeedsSetup(false);
      onNotify('Admin Panel unlocked.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Auth failed', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await api.adminLogout(token).catch(() => {});
    }
    setToken(null);
    onNotify('Admin signed out.', 'info');
  };

  const handleAdminFingerprintLogin = async () => {
    setBioBusy(true);
    try {
      const credId = await verifyBiometric();
      const res = await api.adminBiometricLogin(credId);
      setToken(res.token);
      onNotify('Fingerprint se Admin Panel khul gaya!', 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Fingerprint login fail hua.',
        'error'
      );
    } finally {
      setBioBusy(false);
    }
  };

  const handleAdminFingerprintToggle = async () => {
    if (!token) return;
    setBioBusy(true);
    try {
      if (bioEnabled) {
        const res = await api.adminBiometricToggle(token, false);
        setBioEnabled(res.biometricEnabled);
        onNotify('Admin Fingerprint OFF kar diya gaya.', 'info');
      } else {
        const credId = await enrollBiometric('HIT-CUT-ADMIN', 'admin');
        const res = await api.adminBiometricRegister(token, credId);
        setBioEnabled(res.biometricEnabled);
        onNotify('Admin Fingerprint ON & save ho gaya!', 'success');
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Fingerprint setting error.',
        'error'
      );
    } finally {
      setBioBusy(false);
    }
  };

  const toggleFlag = async (key: keyof AdminFeatureFlags) => {
    if (!token || !flags) return;
    const nextVal = !flags[key];
    try {
      const res = await api.adminUpdateFlags(token, { [key]: nextVal });
      setFlags(res.flags);
      onGlobalRefresh();
      onNotify(`${key} set to ${nextVal ? 'ON' : 'OFF'}`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Toggle failed', 'error');
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await api.adminWithdraw(token, wdGateway, wdAccount, Number(wdAmount));
      setWdAccount('');
      setWdAmount('');
      await loadDashboard(token);
      onNotify('Withdrawal requested to Merchant Wallet.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Withdraw failed', 'error');
    }
  };

  const handleSaveMerchant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await api.adminUpdateMerchant(token, {
        jazzcashMerchantId: jcId,
        jazzcashPassword: jcPass,
        easypaisaStoreId: epId,
        easypaisaHashKey: epHash,
      });
      setMerchantStatus(res.merchantStatus);
      setJcPass('');
      setEpHash('');
      onGlobalRefresh();
      onNotify('Merchant keys securely saved on server.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  const handleAdVideoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 16 * 1024 * 1024) {
      onNotify('Video file size max 16MB rakhein.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAdVideoBase64(String(reader.result || ''));
      setAdVideoMime(file.type || 'video/mp4');
      setAdVideoName(file.name);
      onNotify(`Promo video "${file.name}" selected! Save par click karein.`, 'info');
    };
    reader.readAsDataURL(file);
  };

  const handleSavePromoAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await api.adminSavePromoAd(token, {
        title: adTitle,
        description: adDesc,
        ctaLink: adLink,
        ctaLabel: adLabel,
        durationSec: adDuration,
        active: adActive,
        videoBase64: adVideoBase64 || undefined,
        videoMime: adVideoMime || undefined,
      });
      setPromoAd(res.promoAd);
      setAdVideoBase64('');
      setAdVideoName('');
      onGlobalRefresh();
      onNotify('Apna Promo Ad successfully live ho gaya!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ad save fail hua', 'error');
    }
  };

  const handleModerate = async (videoId: string, decision: 'approved' | 'rejected') => {
    if (!token) return;
    try {
      await api.adminModerateVideo(token, videoId, decision);
      await loadDashboard(token);
      onGlobalRefresh();
      onNotify(`Video ${decision}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Moderation failed', 'error');
    }
  };

  const handleReplyChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !replyText.trim()) return;
    try {
      await api.adminReplyChat(token, replyChannel, replyTarget, replyText);
      setReplyText('');
      await loadDashboard(token);
      onNotify('Admin reply sent!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Reply fail hua', 'error');
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white w-full max-w-5xl max-h-[92vh] rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-black/10">
        {/* Header */}
        <div className="px-5 py-4 bg-[#111318] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF6B00] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold leading-none">HIT CUT Admin Panel</h2>
              <p className="text-[11px] text-white/65 mt-0.5">Hidden Wallet · ON/OFF Controls · Promo Ads · Security</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {token && (
              <>
                <button
                  type="button"
                  onClick={() => void loadDashboard(token)}
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
                  aria-label="Refresh admin"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="px-3 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" /> Lock
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
              aria-label="Close admin panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Auth Gate */}
        {!token ? (
          <div className="p-6 sm:p-10 flex items-center justify-center flex-1 bg-[#F5F6F8]">
            <form onSubmit={handleAuth} className="w-full max-w-md bg-white rounded-3xl border border-black/8 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#161616]">
                    {needsSetup ? 'First-Run Admin Setup' : 'Admin Sign-In'}
                  </h3>
                  <p className="text-xs text-[#161616]/60">
                    {needsSetup
                      ? 'Create your private Admin password (min 6 chars).'
                      : envOverride
                      ? 'Using server ADMIN_PASSCODE secret.'
                      : 'Enter your private Admin password.'}
                  </p>
                </div>
              </div>

              <input
                type="password"
                required
                minLength={needsSetup ? 6 : 1}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={needsSetup ? 'Set new Admin password' : 'Enter Admin password'}
                className="w-full h-11 px-3.5 rounded-xl bg-[#F5F6F8] border border-black/10 text-sm focus:border-[#FF6B00] focus:bg-white"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white font-bold text-sm disabled:opacity-50"
              >
                {authBusy ? 'Verifying...' : needsSetup ? 'Claim & Open Admin Panel' : 'Unlock Admin Panel'}
              </button>
              <button
                type="button"
                disabled={bioBusy}
                onClick={() => void handleAdminFingerprintLogin()}
                className="w-full h-11 rounded-xl bg-white hover:bg-[#FFF3E8] border-2 border-[#FF6B00] text-[#FF6B00] font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Fingerprint className="w-5 h-5" />
                {bioBusy ? 'Checking Fingerprint...' : 'Fingerprint Se Kholein'}
              </button>
              <p className="text-[11px] text-[#161616]/50 leading-relaxed">
                Admin session memory me rehti hai aur Admin phone number kisi user screen par kabhi show nahi hota.
              </p>
            </form>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Tabs */}
            <div className="px-4 py-2.5 border-b border-black/8 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-[#FAFAFB] shrink-0">
              {([
                ['wallet', 'Hidden Wallet', Wallet],
                ['controls', 'ON / OFF Controls', Sliders],
                ['ads', 'Apna Ad Lagayein', Video],
                ['merchant', 'Merchant Keys', KeyRound],
                ['security', `Security (${pendingVideos.length})`, ShieldAlert],
                ['notifications', `Alerts (${unreadCount})`, Bell],
                ['ledger', 'Ledger & Chats', MessageSquare],
              ] as Array<[AdminTab, string, typeof Wallet]>).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    tab === id
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-white border border-black/8 text-[#161616]/75 hover:border-[#FF6B00]/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 bg-[#F5F6F8] space-y-5">
              {/* Total Users Box */}
              <div className="bg-white rounded-2xl border-2 border-[#FF6B00]/25 p-4 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center">
                      <Users className="w-4 h-4" />
                    </span>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#161616]">
                      Total Users
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-[#FF6B00] bg-[#FFF3E8] px-2.5 py-1 rounded-lg">
                    Live Stats
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                  <div className="rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/15 p-3 text-center">
                    <p className="text-[11px] font-semibold text-[#161616]/70">
                      App Kholi
                    </p>
                    <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#FF6B00] tabular-nums leading-tight mt-0.5">
                      {analytics.totalOpens}
                    </p>
                    <p className="text-[10px] font-medium text-[#161616]/50 mt-0.5">
                      {analytics.uniqueUsers} unique
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/15 p-3 text-center">
                    <p className="text-[11px] font-semibold text-[#161616]/70">
                      Install Ki
                    </p>
                    <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#FF6B00] tabular-nums leading-tight mt-0.5">
                      {analytics.totalInstalls}
                    </p>
                    <p className="text-[10px] font-medium text-[#161616]/50 mt-0.5">
                      Mobile apps
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/15 p-3 text-center">
                    <p className="text-[11px] font-semibold text-[#161616]/70">
                      Aaj Online
                    </p>
                    <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#FF6B00] tabular-nums leading-tight mt-0.5">
                      {analytics.onlineToday}
                    </p>
                    <p className="text-[10px] font-medium text-[#161616]/50 mt-0.5">
                      {analytics.onlineNow} abhi live
                    </p>
                  </div>
                </div>
              </div>

              {tab === 'wallet' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-white rounded-2xl border border-black/6 p-4">
                      <p className="text-[11px] text-[#161616]/55">Gross PRO Sales</p>
                      <p className="font-display text-3xl font-extrabold text-[#161616] tabular-nums">Rs {wallet.totalGrossRs}</p>
                    </div>
                    <div className="bg-white rounded-2xl border border-black/6 p-4">
                      <p className="text-[11px] text-[#161616]/55">Gateway Fees Deducted</p>
                      <p className="font-display text-3xl font-extrabold text-[#FF6B00] tabular-nums">Rs {wallet.totalFeesRs}</p>
                    </div>
                    <div className="bg-white rounded-2xl border border-black/6 p-4">
                      <p className="text-[11px] text-[#161616]/55">Total Net Earnings</p>
                      <p className="font-display text-3xl font-extrabold text-emerald-700 tabular-nums">Rs {wallet.totalNetRs}</p>
                    </div>
                    <div className="bg-[#111318] text-white rounded-2xl p-4">
                      <p className="text-[11px] text-white/60">Available Balance</p>
                      <p className="font-display text-3xl font-extrabold text-[#FF9A3C] tabular-nums">Rs {wallet.availableBalanceRs}</p>
                    </div>
                  </div>

                  <form onSubmit={handleWithdraw} className="bg-white rounded-2xl border border-black/6 p-5 space-y-3">
                    <h3 className="text-sm font-bold text-[#161616]">Withdraw to JazzCash / EasyPaisa (Admin Only)</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <select
                        value={wdGateway}
                        onChange={(e) => setWdGateway(e.target.value as 'jazzcash' | 'easypaisa')}
                        className="h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs font-semibold"
                      >
                        <option value="jazzcash">JazzCash</option>
                        <option value="easypaisa">EasyPaisa</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={wdAccount}
                        onChange={(e) => setWdAccount(e.target.value)}
                        placeholder="Merchant / Account (hidden)"
                        className="h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        value={wdAmount}
                        onChange={(e) => setWdAmount(e.target.value)}
                        placeholder="Amount Rs"
                        className="h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs font-mono"
                      />
                      <button type="submit" className="h-10 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white text-xs font-bold">
                        Request Withdraw
                      </button>
                    </div>
                    {withdrawals.length > 0 && (
                      <div className="pt-3 border-t border-black/6 divide-y divide-black/6">
                        {withdrawals.map((w) => (
                          <div key={w.id} className="py-2 flex items-center justify-between text-xs">
                            <span>{w.gateway.toUpperCase()} ({w.accountMask}) · {w.status}</span>
                            <span className="font-mono font-bold tabular-nums">Rs {w.amountRs}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </form>
                </div>
              )}

              {tab === 'controls' && flags && (
                <div className="bg-white rounded-2xl border border-black/6 divide-y divide-black/6">
                  <div className="p-4 flex items-center justify-between gap-4 bg-[#FFF8F2]">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-xl bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center shrink-0">
                        <Fingerprint className="w-5 h-5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#161616]">Admin Fingerprint Login</p>
                        <p className="text-xs text-[#161616]/55">Fingerprint Se Kholein ON / OFF</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={bioBusy}
                      onClick={() => void handleAdminFingerprintToggle()}
                      className={`min-w-[74px] h-9 px-3 rounded-xl text-xs font-bold transition-colors disabled:opacity-50 ${
                        bioEnabled ? 'bg-[#FF6B00] text-white' : 'bg-[#111318] text-white/75'
                      }`}
                    >
                      {bioEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  {([
                    ['adsButtonEnabled', 'Ads Button ON / OFF', 'Home aur Wallet par Watch Ad button control'],
                    ['coinsSystemEnabled', 'Coins System ON / OFF', 'Earn Coins rewards global ON/OFF switch'],
                    ['referralSystemEnabled', 'Referral System ON / OFF', 'Refer & Earn bonus control'],
                    ['watchAdCoinsEnabled', 'Watch Ad +20 Coins ON / OFF', 'Ad dekhne par +20 Coins award control'],
                    ['betweenVideoAdsEnabled', 'Small Ad Between Videos', 'FREE users ko export ke baad promo ad (PRO ko zero ads)'],
                    ['shopEnabled', 'Shop ON / OFF', 'Tools grid me Shop tile control'],
                    ['socialEnabled', 'Social Feed ON / OFF', 'Tools grid me Social tile control'],
                  ] as Array<[keyof AdminFeatureFlags, string, string]>).map(([key, title, desc]) => {
                    const isOn = flags[key];
                    return (
                      <div key={key} className="p-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-bold text-[#161616]">{title}</p>
                          <p className="text-xs text-[#161616]/55">{desc}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void toggleFlag(key)}
                          className={`min-w-[74px] h-9 px-3 rounded-xl text-xs font-bold transition-colors ${
                            isOn ? 'bg-emerald-600 text-white' : 'bg-[#111318] text-white/75'
                          }`}
                        >
                          {isOn ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === 'ads' && (
                <form onSubmit={handleSavePromoAd} className="bg-white rounded-2xl border border-black/6 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-[#161616]">Apna Ad Lagayein</h3>
                      <p className="text-xs text-[#161616]/60">Apni promo video upload karein — neeche App Link dikhega.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAdActive((a) => !a)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold ${adActive ? 'bg-emerald-600 text-white' : 'bg-black/15 text-[#161616]'}`}
                    >
                      {adActive ? 'Ad Active' : 'Ad Paused'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={adTitle}
                      onChange={(e) => setAdTitle(e.target.value)}
                      placeholder="Ad Title"
                      className="h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs"
                    />
                    <input
                      type="text"
                      value={adLabel}
                      onChange={(e) => setAdLabel(e.target.value)}
                      placeholder="Button Label (e.g. Open App Link)"
                      className="h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={adDesc}
                    onChange={(e) => setAdDesc(e.target.value)}
                    placeholder="Short promo description"
                    className="w-full p-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="url"
                      value={adLink}
                      onChange={(e) => setAdLink(e.target.value)}
                      placeholder="App Link (https://...)"
                      className="sm:col-span-2 h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs"
                    />
                    <input
                      type="number"
                      min={3}
                      max={30}
                      value={adDuration}
                      onChange={(e) => setAdDuration(Number(e.target.value))}
                      placeholder="Seconds"
                      className="h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs font-mono"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF3E8] text-[#FF6B00] hover:bg-[#FF6B00] hover:text-white text-xs font-bold transition-colors">
                      <Upload className="w-4 h-4" />
                      {adVideoName || 'Upload Promo Video (MP4/WebM)'}
                      <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleAdVideoPick} className="hidden" />
                    </label>
                    <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#111318] hover:bg-black text-white text-xs font-bold">
                      Save & Publish Promo Ad
                    </button>
                  </div>

                  {promoAd?.videoUrl && (
                    <div className="pt-2">
                      <p className="text-[11px] font-semibold text-[#161616]/55 mb-1.5">Current Uploaded Video Preview</p>
                      <video src={promoAd.videoUrl} controls className="w-full max-w-sm rounded-xl bg-black aspect-video" />
                    </div>
                  )}
                </form>
              )}

              {tab === 'merchant' && merchantStatus && (
                <form onSubmit={handleSaveMerchant} className="bg-white rounded-2xl border border-black/6 p-5 space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-[#161616]">JazzCash & EasyPaisa Merchant Boxes</h3>
                    <p className="text-xs text-[#161616]/60 mt-0.5">
                      Blank rakhein jab tak real Merchant credentials na milen. Keys server par securely saved hoti hain aur kabhi client par plain show nahi hoti.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-[#161616]/75 block mb-1">
                        JAZZCASH_MERCHANT_ID {merchantStatus.jazzcashMerchantIdSet ? `(${merchantStatus.jazzcashMerchantIdMask})` : '(empty)'}
                      </label>
                      <input
                        type="text"
                        value={jcId}
                        onChange={(e) => setJcId(e.target.value)}
                        placeholder="JAZZCASH_MERCHANT_ID"
                        className="w-full h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#161616]/75 block mb-1">
                        JAZZCASH_PASSWORD {merchantStatus.jazzcashPasswordSet ? '(Set)' : '(empty)'}
                      </label>
                      <input
                        type="password"
                        value={jcPass}
                        onChange={(e) => setJcPass(e.target.value)}
                        placeholder="JAZZCASH_PASSWORD"
                        className="w-full h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#161616]/75 block mb-1">
                        EASYPAISA_STORE_ID {merchantStatus.easypaisaStoreIdSet ? `(${merchantStatus.easypaisaStoreIdMask})` : '(empty)'}
                      </label>
                      <input
                        type="text"
                        value={epId}
                        onChange={(e) => setEpId(e.target.value)}
                        placeholder="EASYPAISA_STORE_ID"
                        className="w-full h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#161616]/75 block mb-1">
                        EASYPAISA_HASH_KEY {merchantStatus.easypaisaHashKeySet ? '(Set)' : '(empty)'}
                      </label>
                      <input
                        type="password"
                        value={epHash}
                        onChange={(e) => setEpHash(e.target.value)}
                        placeholder="EASYPAISA_HASH_KEY"
                        className="w-full h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs font-mono"
                      />
                    </div>
                  </div>
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white text-xs font-bold">
                    Save Merchant Config
                  </button>
                </form>
              )}

              {tab === 'security' && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#161616]">Flagged / Bad Video Queue</h3>
                  {pendingVideos.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-black/6 p-8 text-center text-xs text-[#161616]/60">
                      <ShieldCheck className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                      Queue clear hai! Koi flagged video pending nahi hai.
                    </div>
                  ) : (
                    pendingVideos.map((v) => (
                      <div key={v.id} className="bg-white rounded-2xl border border-black/8 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#161616] truncate">{v.title}</p>
                          <p className="text-xs text-[#161616]/60">By {v.userId} · {v.moderationReason || 'Needs review'}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleModerate(v.id, 'approved')}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleModerate(v.id, 'rejected')}
                            className="px-3.5 py-2 rounded-xl bg-[#111318] text-white text-xs font-bold"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'notifications' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#161616]">Admin Notifications</h3>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!token) return;
                        await api.adminMarkNotificationsRead(token);
                        await loadDashboard(token);
                      }}
                      className="text-xs font-bold text-[#FF6B00] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="bg-white rounded-2xl border border-black/6 divide-y divide-black/6">
                    {notifications.map((n) => (
                      <div key={n.id} className={`p-4 ${n.read ? 'opacity-70' : 'bg-[#FFF3E8]/35'}`}>
                        <p className="text-xs font-bold text-[#161616]">{n.title}</p>
                        <p className="text-xs text-[#161616]/70 mt-0.5">{n.body}</p>
                        <p className="text-[10px] text-[#161616]/45 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                  {callbacks.length > 0 && (
                    <div className="bg-white rounded-2xl border border-black/6 p-4 space-y-2">
                      <h4 className="text-xs font-bold text-[#161616]">Support Callback Requests</h4>
                      {callbacks.map((c) => (
                        <div key={c.id} className="text-xs border-t border-black/6 pt-2">
                          <strong>{c.userId}</strong>: {c.topic} ({c.preferredTime}) — {c.note}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'ledger' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl border border-black/6 p-4">
                    <h3 className="text-sm font-bold text-[#161616] mb-3">Server Ledger ({ledger.length})</h3>
                    {ledger.length === 0 ? (
                      <p className="text-xs text-[#161616]/50 py-4 text-center">No ledger records yet.</p>
                    ) : (
                      <div className="divide-y divide-black/6 max-h-[320px] overflow-y-auto">
                        {ledger.map((l) => (
                          <div key={l.id} className="py-2.5 text-xs flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold truncate">{l.userId} · {l.packageName}</p>
                              <p className="text-[10px] text-[#161616]/50 font-mono">
                                {l.orderId} · {l.gateway} · {l.status}
                              </p>
                            </div>
                            <div className="text-right font-mono shrink-0">
                              <p className="font-bold">Rs {l.grossAmountRs}</p>
                              <p className="text-[10px] text-emerald-700">Net {l.netAmountRs}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-black/6 p-4 flex flex-col gap-3">
                    <h3 className="text-sm font-bold text-[#161616]">Reply to Private / Requirement Chats</h3>
                    <div className="max-h-[200px] overflow-y-auto space-y-2 bg-[#F5F6F8] p-2.5 rounded-xl">
                      {privateChats.slice(-12).map((m) => (
                        <div key={m.id} className="text-xs">
                          <span className="font-bold text-[#FF6B00]">{m.isAdmin ? 'Admin' : m.userId}</span>{' '}
                          <span className="text-[10px] text-[#161616]/45">({m.channel})</span>: {m.text}
                        </div>
                      ))}
                    </div>
                    <form onSubmit={handleReplyChat} className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={replyTarget}
                          onChange={(e) => setReplyTarget(e.target.value)}
                          placeholder="User ID"
                          className="h-9 px-2.5 rounded-lg bg-[#F5F6F8] border border-black/10 text-xs font-mono"
                        />
                        <select
                          value={replyChannel}
                          onChange={(e) => setReplyChannel(e.target.value as 'admin_private' | 'requirement')}
                          className="h-9 px-2.5 rounded-lg bg-[#F5F6F8] border border-black/10 text-xs"
                        >
                          <option value="admin_private">Admin Private</option>
                          <option value="requirement">Requirement</option>
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Type Admin reply..."
                          className="flex-1 h-9 px-3 rounded-lg bg-[#F5F6F8] border border-black/10 text-xs"
                        />
                        <button type="submit" className="h-9 px-3.5 rounded-lg bg-[#111318] text-white text-xs font-bold inline-flex items-center gap-1">
                          <Send className="w-3.5 h-3.5" /> Reply
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
