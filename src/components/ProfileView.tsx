import {
  ChevronRight,
  Coins,
  Copy,
  Crown,
  Gift,
  Heart,
  HelpCircle,
  History,
  Image as ImageIcon,
  Layers,
  PhoneCall,
  QrCode,
  Scissors,
  Settings,
  Shield,
  Sparkles,
  Star,
  User,
} from 'lucide-react';
import type { UserProfile } from '../types';

interface ProfileViewProps {
  user: UserProfile;
  likesCount: number;
  videosCount: number;
  onAction: (action: string) => void;
  onCopyId: () => void;
}

export function ProfileView({
  user,
  likesCount,
  videosCount,
  onAction,
  onCopyId,
}: ProfileViewProps) {
  const sections: Array<{
    title: string;
    items: Array<{ id: string; label: string; sub: string; icon: typeof User; accent?: boolean }>;
  }> = [
    {
      title: 'Create & Edit',
      items: [
        { id: 'generate', label: 'Generate', sub: 'Quick AI / Template creator', icon: Sparkles, accent: true },
        { id: 'video_editing', label: 'Video Editing', sub: 'Cut, Speed, Timeline, Audio', icon: Scissors },
        { id: 'photo_editing', label: 'Photo Editing', sub: 'Filters, Stickers, Text, Frames', icon: ImageIcon },
        { id: 'baqi_tools', label: 'Baqi Tools', sub: 'Open all 30 tools on Home', icon: Layers },
      ],
    },
    {
      title: 'Activity & Rewards',
      items: [
        { id: 'like', label: 'Like', sub: `${likesCount} liked items`, icon: Heart },
        { id: 'history', label: 'History', sub: `${videosCount} exported videos & ledger`, icon: History },
        { id: 'qr_code', label: 'QR Code', sub: 'Share app link via scannable QR', icon: QrCode },
        { id: 'coin_system', label: 'Coin System', sub: `${user.coins} Coins · Claim 100 = 1 Day PRO`, icon: Coins, accent: true },
        { id: 'referral', label: 'Referral', sub: `Code: ${user.referralCode}`, icon: Gift },
        { id: 'review', label: 'Review +5', sub: 'Rate HIT CUT and earn +5 coins', icon: Star },
      ],
    },
    {
      title: 'Support & Account',
      items: [
        { id: 'call', label: 'Call', sub: 'Request in-app support callback', icon: PhoneCall },
        { id: 'help_center', label: 'Help Center', sub: 'Guides, FAQs & link updates', icon: HelpCircle },
        { id: 'account', label: 'Account', sub: `ID ${user.id} · Edit or switch ID`, icon: User },
        { id: 'setting', label: 'Setting', sub: 'Quality, alerts, cache & Admin', icon: Settings },
        { id: 'admin_panel', label: 'Admin Panel', sub: 'Hidden wallet, ON/OFF controls, Promo Ads', icon: Shield },
      ],
    },
  ];

  return (
    <div className="space-y-5 animate-hc-fade-in">
      {/* User Identity Card */}
      <section className="bg-[#111318] text-white rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FF6B00] to-[#FF9A3C] flex items-center justify-center font-display text-3xl font-extrabold text-white shrink-0">
            {user.avatarLetter}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-3xl font-bold tracking-tight truncate">
                {user.displayName}
              </h2>
              {user.isPro && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FF9A3C]">
                  <Crown className="w-4 h-4" />
                  PRO
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-white/75 font-mono">
              <span>ID {user.id}</span>
              <button
                type="button"
                onClick={onCopyId}
                className="inline-flex items-center gap-1 text-[#FF9A3C] hover:underline"
              >
                <Copy className="w-3 h-3" />
                Copy
              </button>
            </div>
            <p className="mt-1 text-xs text-white/60">
              {user.isPro
                ? `${user.proPlanName || 'PRO'} · ${user.isLifetime ? 'Lifetime' : user.proExpiresAt ? `Expires ${new Date(user.proExpiresAt).toLocaleDateString()}` : 'Active'}`
                : 'FREE Plan · Shareable Link Version 4'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 shrink-0 border-t sm:border-t-0 sm:border-l border-white/15 pt-4 sm:pt-0 sm:pl-6">
          <div>
            <p className="text-[11px] text-white/55">Wallet</p>
            <p className="text-xl font-bold font-mono tabular-nums">Rs {user.walletBalanceRs}</p>
          </div>
          <div>
            <p className="text-[11px] text-white/55">Coins</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#FF9A3C]">{user.coins}</p>
          </div>
        </div>
      </section>

      {/* Profile Action Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {sections.map((section) => (
          <div key={section.title} className="bg-white rounded-3xl border border-black/6 overflow-hidden">
            <div className="px-4 py-3 border-b border-black/6 bg-[#FAFAFB]">
              <h3 className="text-xs font-bold text-[#161616]/70">{section.title}</h3>
            </div>
            <div className="divide-y divide-black/6">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onAction(item.id)}
                    className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FFF3E8]/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          item.accent
                            ? 'bg-[#FF6B00] text-white'
                            : 'bg-[#F5F6F8] text-[#161616]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#161616] truncate">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-[#161616]/55 truncate">{item.sub}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#161616]/35 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
