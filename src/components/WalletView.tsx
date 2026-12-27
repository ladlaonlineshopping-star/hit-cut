import {
  CheckCircle2,
  Coins,
  Crown,
  Gift,
  Info,
  PlayCircle,
  Share2,
  ShieldCheck,
  Star,
  UserPlus,
  Video,
  LayoutTemplate,
} from 'lucide-react';
import { PRO_PACKAGES } from '../data/catalog';
import type {
  AdminFeatureFlags,
  CoinTransaction,
  PaymentLedgerEntry,
  ProPackage,
  UserProfile,
} from '../types';

interface WalletViewProps {
  user: UserProfile;
  flags: AdminFeatureFlags;
  coinHistory: CoinTransaction[];
  userPayments: PaymentLedgerEntry[];
  onClaimProWithCoins: () => void;
  onSelectProPackage: (pkg: ProPackage, gateway: 'jazzcash' | 'easypaisa') => void;
  onWatchAd: () => void;
  onOpenCreateId: () => void;
  onShareBonus: () => void;
  onOpenTemplates: () => void;
  onOpenEditor: () => void;
  onOpenReview: () => void;
}

function formatExpiry(user: UserProfile): string {
  if (!user.isPro) return 'FREE Plan';
  if (user.isLifetime) return 'Lifetime Active';
  if (!user.proExpiresAt) return 'Active';
  const dt = new Date(user.proExpiresAt);
  return `Expires ${dt.toLocaleDateString()} ${dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export function WalletView({
  user,
  flags,
  coinHistory,
  userPayments,
  onClaimProWithCoins,
  onSelectProPackage,
  onWatchAd,
  onOpenCreateId,
  onShareBonus,
  onOpenTemplates,
  onOpenEditor,
  onOpenReview,
}: WalletViewProps) {
  const earnItems = [
    {
      id: 'create_id',
      label: 'Create ID',
      coins: '+50',
      desc: 'Apna custom User ID banayein',
      icon: UserPlus,
      action: onOpenCreateId,
      enabled: flags.coinsSystemEnabled,
      done: user.createdIdBonusClaimed,
    },
    {
      id: 'share',
      label: 'Share',
      coins: '+10',
      desc: 'App link kisi platform par share karein',
      icon: Share2,
      action: onShareBonus,
      enabled: flags.coinsSystemEnabled,
      done: false,
    },
    {
      id: 'template',
      label: 'Template',
      coins: '+20',
      desc: 'Islamic ya Beat Sync template use karein',
      icon: LayoutTemplate,
      action: onOpenTemplates,
      enabled: flags.coinsSystemEnabled,
      done: false,
    },
    {
      id: 'video',
      label: 'Video',
      coins: '+10',
      desc: 'HD video export & auto-approve par',
      icon: Video,
      action: onOpenEditor,
      enabled: flags.coinsSystemEnabled,
      done: false,
    },
    {
      id: 'review',
      label: 'Review',
      coins: '+5',
      desc: 'Rating aur feedback bhejein',
      icon: Star,
      action: onOpenReview,
      enabled: flags.coinsSystemEnabled,
      done: false,
    },
    {
      id: 'watch_ad',
      label: 'Watch Ad',
      coins: '+20',
      desc: '1 chota video ad dekhein = +20 Coins',
      icon: PlayCircle,
      action: onWatchAd,
      enabled: flags.coinsSystemEnabled && flags.adsButtonEnabled && flags.watchAdCoinsEnabled,
      done: false,
    },
  ];

  return (
    <div className="space-y-6 animate-hc-fade-in">
      {/* Top Wallet Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 bg-[#111318] text-white rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[#FF9A3C]">Mera Wallet · {user.id}</p>
            <div className="mt-3 flex flex-wrap items-baseline gap-6">
              <div>
                <p className="text-xs text-white/60">Wallet Balance</p>
                <p className="font-display text-4xl font-extrabold tabular-nums">
                  Rs {user.walletBalanceRs}
                </p>
              </div>
              <div className="border-l border-white/15 pl-6">
                <p className="text-xs text-white/60">Coins Balance</p>
                <p className="font-display text-4xl font-extrabold text-[#FF9A3C] tabular-nums">
                  {user.coins}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-white/75 flex items-center gap-1.5">
              {user.isPro ? (
                <>
                  <Crown className="w-4 h-4 text-[#FF9A3C]" />
                  <span>{user.proPlanName || 'PRO'} · {formatExpiry(user)}</span>
                </>
              ) : (
                <span>Status: FREE Plan · Paid PRO tools are locked until activated.</span>
              )}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onClaimProWithCoins}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#ff7a1c] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <Crown className="w-4 h-4" />
              CLAIM 100 Coin = 1 Day PRO
            </button>
            {flags.adsButtonEnabled && flags.watchAdCoinsEnabled && (
              <button
                type="button"
                onClick={onWatchAd}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                <PlayCircle className="w-4 h-4 text-[#FF9A3C]" />
                Watch Ad (+20 Coins)
              </button>
            )}
          </div>
        </div>

        {/* Rule 3 Transparent Merchant Notice */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-black/6 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#161616]">
              <ShieldCheck className="w-5 h-5 text-[#FF6B00]" />
              <h3 className="text-base font-bold">JazzCash & EasyPaisa Merchant</h3>
            </div>
            <p className="text-xs text-[#161616]/70 leading-relaxed">
              Payment success hote hi backend webhook confirm karta hai, server ledger save hota hai aur aapka PRO plan expiry date ke saath automatically ON ho jata hai.
            </p>
          </div>
          <div className="rounded-xl bg-[#FFF3E8] p-3.5 text-xs text-[#161616]/85 flex items-start gap-2">
            <Info className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
            <span>
              Choti transaction fee JazzCash / EasyPaisa merchant gateway ki taraf se apply hoti hai. User full package amount pay karta hai, fee kat kar baqi amount merchant ledger me settle hota hai. Admin number kabhi show nahi hota.
            </span>
          </div>
        </div>
      </section>

      {/* Earn Coins */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#161616] flex items-center gap-2">
            <Coins className="w-4 h-4 text-[#FF6B00]" />
            Earn Coins
          </h3>
          {!flags.coinsSystemEnabled && (
            <span className="text-xs font-semibold text-[#FF6B00]">Coins System OFF by Admin</span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {earnItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.enabled}
                onClick={item.action}
                className={`flex items-center justify-between gap-3 p-4 rounded-2xl border text-left transition-all ${
                  item.enabled
                    ? 'bg-white border-black/6 hover:border-[#FF6B00]/50 active:scale-[0.98]'
                    : 'bg-[#F5F6F8] border-black/6 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#161616] truncate">{item.label}</p>
                    <p className="text-[11px] text-[#161616]/60 truncate">{item.desc}</p>
                  </div>
                </div>
                <span className="text-xs font-bold font-mono text-[#FF6B00] whitespace-nowrap shrink-0 flex items-center gap-1">
                  {item.done ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : item.coins}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* PRO Packages */}
      <section className="space-y-3" id="pro-packages">
        <div>
          <h3 className="text-base font-bold text-[#161616]">PRO Packages</h3>
          <p className="text-xs text-[#161616]/60 mt-0.5">
            Unlock Keyframe, Mask, Chroma, Stabilizer, Auto Captions AI, AI Video & Zero Ads. Expiry ke baad auto FREE.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {PRO_PACKAGES.map((pkg) => {
            const fee = Math.max(2, Math.round(pkg.priceRs * pkg.estimatedFeeRate));
            return (
              <div
                key={pkg.id}
                className={`rounded-2xl p-5 border flex flex-col justify-between gap-4 bg-white ${
                  pkg.id === '30d' ? 'border-[#FF6B00]' : 'border-black/8'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-2xl font-bold text-[#161616]">
                      {pkg.name}
                    </h4>
                    {pkg.badge && (
                      <span className="text-[11px] font-bold text-[#FF6B00]">
                        {pkg.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-display text-3xl font-extrabold text-[#111318] tabular-nums">
                    Rs {pkg.priceRs.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-[#161616]/65">{pkg.description}</p>
                  <p className="mt-2 text-[11px] text-[#161616]/50 tabular-nums">
                    Est. gateway fee ~Rs {fee} · Net to Merchant Rs {pkg.priceRs - fee}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectProPackage(pkg, 'jazzcash')}
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white text-xs font-bold transition-colors whitespace-nowrap"
                  >
                    JazzCash
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectProPackage(pkg, 'easypaisa')}
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-[#111318] hover:bg-black text-white text-xs font-bold transition-colors whitespace-nowrap"
                  >
                    EasyPaisa
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Coin History & Payment Ledger */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-black/6 p-5">
          <h4 className="text-sm font-bold text-[#161616] flex items-center gap-2 mb-3">
            <Gift className="w-4 h-4 text-[#FF6B00]" />
            Coins Activity
          </h4>
          {coinHistory.length === 0 ? (
            <p className="text-xs text-[#161616]/50 py-6 text-center">No coin transactions yet.</p>
          ) : (
            <div className="divide-y divide-black/6">
              {coinHistory.slice(0, 8).map((tx) => (
                <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#161616] truncate">{tx.reason}</p>
                    <p className="text-[11px] text-[#161616]/45">
                      {new Date(tx.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`font-mono font-bold tabular-nums shrink-0 ${
                      tx.amount >= 0 ? 'text-emerald-700' : 'text-[#FF6B00]'
                    }`}
                  >
                    {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-black/6 p-5">
          <h4 className="text-sm font-bold text-[#161616] flex items-center gap-2 mb-3">
            <ShieldCheck className="w-4 h-4 text-[#FF6B00]" />
            My PRO Ledger
          </h4>
          {userPayments.length === 0 ? (
            <p className="text-xs text-[#161616]/50 py-6 text-center">
              No PRO orders yet. Claim 100 Coins or buy a package above.
            </p>
          ) : (
            <div className="divide-y divide-black/6">
              {userPayments.slice(0, 8).map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#161616] truncate">
                      {p.packageName} · {p.gateway.toUpperCase()}
                    </p>
                    <p className="text-[11px] text-[#161616]/45 font-mono truncate">
                      {p.orderId} · {p.status}
                    </p>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-[#161616] shrink-0">
                    {p.grossAmountRs > 0 ? `Rs ${p.grossAmountRs}` : '100 Coins'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
