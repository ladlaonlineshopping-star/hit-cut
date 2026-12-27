import {
  Bot,
  Crown,
  Download,
  FileText,
  FlaskConical,
  Globe,
  HelpCircle,
  Lock,
  LogOut,
  MessageSquare,
  Play,
  PlayCircle,
  Save,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import {
  ALL_TOOLS,
  HERO_PREVIEW_IMAGE,
  SHARE_TARGETS,
  TOOL_CATEGORIES,
} from '../data/catalog';
import type {
  AdminFeatureFlags,
  ToolCategory,
  ToolDef,
  UserProfile,
} from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { ToolIcon } from './SplashLogo';

interface HomeViewProps {
  user: UserProfile;
  flags: AdminFeatureFlags;
  searchQuery: string;
  onSearchChange: (v: string) => void;
  activeCategory: ToolCategory;
  onCategoryChange: (c: ToolCategory) => void;
  recentToolIds: string[];
  onToolClick: (tool: ToolDef) => void;
  onOpenEditor: (tab?: string) => void;
  onOpenTemplates: () => void;
  onOpenWallet: () => void;
  onOpenChat: () => void;
  onOpenProModal: () => void;
  onOpenLab: () => void;
  onClaimProWithCoins: () => void;
  onWatchAd: () => void;
  onShare: (platform: string) => void;
  onHeroSaveExport: (mode: 'save' | 'export') => void;
  onUseJummaTemplate: () => void;
  onOpenWord: () => void;
  onOpenAiHelper: () => void;
  onOpenHelpContact: () => void;
  onToggleLanguage: () => void;
  onOpenLogoutDelete: () => void;
}

export function HomeView({
  user,
  flags,
  searchQuery,
  onSearchChange,
  activeCategory,
  onCategoryChange,
  recentToolIds,
  onToolClick,
  onOpenEditor,
  onOpenTemplates,
  onOpenWallet,
  onOpenChat,
  onOpenProModal,
  onOpenLab,
  onClaimProWithCoins,
  onWatchAd,
  onShare,
  onHeroSaveExport,
  onUseJummaTemplate,
  onOpenWord,
  onOpenAiHelper,
  onOpenHelpContact,
  onToggleLanguage,
  onOpenLogoutDelete,
}: HomeViewProps) {
  const q = searchQuery.trim().toLowerCase();

  const filteredTools = ALL_TOOLS.filter((tool) => {
    const matchesSearch =
      !q ||
      tool.label.toLowerCase().includes(q) ||
      (tool.sublabel || '').toLowerCase().includes(q) ||
      tool.id.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (activeCategory === 'all') return true;
    if (activeCategory === 'recent') return recentToolIds.includes(tool.id);
    return tool.category.includes(activeCategory);
  });

  const displayTools =
    activeCategory === 'recent' && filteredTools.length === 0 && !q
      ? ALL_TOOLS.slice(0, 5)
      : filteredTools;

  return (
    <div className="space-y-4 animate-hc-fade-in">
      {/* PWA 1-Click Sticky Install Button */}
      <PWAInstallButton />

      {/* Main Utility Buttons: AI Se Poocho + MS Word - Assignment Banao */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onOpenAiHelper}
          className="w-full min-h-[58px] px-4 py-3.5 rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#FF9A3C] hover:from-[#e86000] hover:to-[#ff8c24] text-white shadow-md shadow-[#FF6B00]/20 active:scale-[0.99] transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </span>
            <span className="text-base sm:text-lg font-extrabold truncate">
              AI Se Poocho
            </span>
          </div>
          <span className="shrink-0 px-3 py-1 rounded-xl bg-white text-[#FF6B00] text-xs font-extrabold">
            CHAT
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenWord}
          className="w-full min-h-[58px] px-4 py-3.5 rounded-2xl bg-white hover:bg-[#FFF3E8] border-2 border-[#FF6B00] text-[#161616] shadow-sm active:scale-[0.99] transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </span>
            <span className="text-sm sm:text-base font-extrabold text-[#161616] truncate">
              MS Word - Assignment Banao
            </span>
          </div>
          <span className="shrink-0 px-3 py-1 rounded-xl bg-[#FFF3E8] text-[#FF6B00] text-xs font-extrabold">
            OPEN
          </span>
        </button>
      </div>

      {/* 4 Quick Home Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => onShare('App Link')}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-white hover:bg-[#FFF3E8] border border-black/10 hover:border-[#FF6B00]/45 text-[#161616] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
          <span className="truncate">Share App</span>
        </button>
        <button
          type="button"
          onClick={onOpenHelpContact}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-white hover:bg-[#FFF3E8] border border-black/10 hover:border-[#FF6B00]/45 text-[#161616] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
          <span className="truncate">Help / Contact</span>
        </button>
        <button
          type="button"
          onClick={onToggleLanguage}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-white hover:bg-[#FFF3E8] border border-black/10 hover:border-[#FF6B00]/45 text-[#161616] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
          <span className="truncate">
            {user.language === 'English' ? 'English / Urdu' : 'Urdu / English'}
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenLogoutDelete}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-white hover:bg-red-50 border border-black/10 hover:border-red-300 text-[#161616] hover:text-red-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
          <span className="truncate">Logout / Delete</span>
        </button>
      </div>

      {/* Search Box + Interactive Quick Badges */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#161616]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tools, Islamic templates, Cut, Text, Audio..."
            aria-label="Search tools and templates"
            className="w-full h-11 pl-10 pr-10 rounded-xl bg-white border border-black/8 text-sm text-[#161616] placeholder:text-[#161616]/45 focus:border-[#FF6B00] focus:ring-2 focus:ring-[#FF6B00]/15 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-black/5 text-[#161616]/50"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onCategoryChange('all')}
            className="whitespace-nowrap shrink-0 px-3 py-1.5 rounded-lg bg-[#FFF3E8] text-[#FF6B00] text-xs font-semibold hover:bg-[#FF6B00] hover:text-white transition-colors"
          >
            HIT CUT All in One
          </button>
          <button
            type="button"
            onClick={onOpenProModal}
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111318] text-white text-xs font-semibold hover:bg-black transition-colors"
          >
            {user.isPro ? <Crown className="w-3.5 h-3.5 text-[#FF9A3C]" /> : <Lock className="w-3.5 h-3.5 text-[#FF9A3C]" />}
            {user.isPro ? 'PRO Active' : 'PRO Lock'}
          </button>
          <button
            type="button"
            onClick={onOpenChat}
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-black/10 text-[#161616] text-xs font-semibold hover:border-[#FF6B00]/50 transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#FF6B00]" />
            In-App Chat
          </button>
        </div>
      </div>

      {/* Hero Split: Islamic Video Banayein FREE + AI | 9:16 HD Preview Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 bg-[#111318] text-white rounded-3xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#FF6B00]/20 blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-xl">
            <p className="text-xs font-semibold tracking-wide text-[#FF9A3C]">
              FREE + AI · Version 4 · Link Sharing Ready
            </p>
            <h2
              className="mt-2 font-display text-4xl sm:text-5xl font-extrabold leading-[1.02] tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Islamic Video Banayein FREE + AI
            </h2>
            <p className="mt-3 text-sm sm:text-base text-white/75 leading-relaxed">
              Masjid Naat, Jumma Mubarak, Quran Ayah aur Beat Sync 9:16 HD videos banayein, voice record karein aur bina kisi dusre app ke gallery me export karein.
            </p>
          </div>

          <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenEditor('text')}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#ff7a1c] text-white text-sm font-bold shadow-sm shadow-[#FF6B00]/30 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <PlayCircle className="w-4 h-4" />
              Create Video
            </button>
            <button
              type="button"
              onClick={onOpenTemplates}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-white text-sm font-semibold border border-white/15 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              Templates
            </button>
            <button
              type="button"
              onClick={onClaimProWithCoins}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF3E8] text-[#111318] hover:bg-white text-xs sm:text-sm font-bold active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <Crown className="w-4 h-4 text-[#FF6B00]" />
              CLAIM 100 Coin = 1 Day PRO
            </button>
          </div>
        </div>

        {/* Hero Card: Masjid Islamic Video / Jumma Mubarak Quarter Preview 9:16 HD FREE */}
        <button
          type="button"
          onClick={onUseJummaTemplate}
          className="lg:col-span-4 group relative rounded-3xl overflow-hidden bg-[#111318] min-h-[260px] lg:min-h-[280px] text-left cursor-pointer"
        >
          <img
            src={HERO_PREVIEW_IMAGE}
            alt="Masjid Islamic Video — Jumma Mubarak Template"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20" />
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-[11px] font-semibold text-white/95">
            <span>Quarter Preview · 9:16 HD FREE</span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FF6B00] text-white shadow-sm">
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            </span>
          </div>
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <p className="text-xs font-medium text-[#FF9A3C]">Jumma Mubarak Template</p>
            <h3 className="font-display text-2xl font-bold leading-tight mt-0.5">
              Masjid Islamic Video
            </h3>
            <p className="mt-1 text-xs text-white/80">
              Tap to open inside HD editor (+20 Coins)
            </p>
          </div>
        </button>
      </section>

      {/* Wallet Bar + Watch Ad Button (Rule 9) */}
      <section className="bg-white rounded-2xl border border-black/6 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="grid grid-cols-3 gap-4 sm:flex sm:items-center sm:gap-8">
          <button type="button" onClick={onOpenWallet} className="text-left group">
            <p className="text-[11px] font-medium text-[#161616]/55">Mera Wallet</p>
            <p className="text-base sm:text-lg font-bold text-[#161616] tabular-nums group-hover:text-[#FF6B00] transition-colors">
              Rs {user.walletBalanceRs}
            </p>
          </button>
          <div className="text-left sm:border-l sm:border-black/8 sm:pl-6">
            <p className="text-[11px] font-medium text-[#161616]/55">App Account</p>
            <p className="text-sm sm:text-base font-bold font-mono text-[#161616] truncate">
              {user.id}
            </p>
          </div>
          <button type="button" onClick={onOpenWallet} className="text-left sm:border-l sm:border-black/8 sm:pl-6 group">
            <p className="text-[11px] font-medium text-[#161616]/55">Coins</p>
            <p className="text-base sm:text-lg font-bold text-[#FF6B00] tabular-nums">
              {user.coins}
            </p>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {flags.adsButtonEnabled && flags.watchAdCoinsEnabled && (
            <button
              type="button"
              onClick={onWatchAd}
              className="min-h-[40px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFF3E8] text-[#FF6B00] hover:bg-[#FF6B00] hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <PlayCircle className="w-4 h-4" />
              Watch Ad (+20)
            </button>
          )}
          <button
            type="button"
            onClick={onOpenWallet}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#111318] text-white hover:bg-black text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Wallet className="w-3.5 h-3.5" />
            Wallet
          </button>
        </div>
      </section>

      {/* All Tools Category Filter Bar */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#161616]">
            All Tools <span className="text-xs font-medium text-[#161616]/50 tabular-nums">· {displayTools.length} of 30</span>
          </h3>
          {activeCategory !== 'all' && (
            <button
              type="button"
              onClick={() => onCategoryChange('all')}
              className="text-xs font-semibold text-[#FF6B00] hover:underline whitespace-nowrap shrink-0"
            >
              Show all 30
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {TOOL_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(cat.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#FF6B00] text-white shadow-sm shadow-[#FF6B00]/20'
                    : 'bg-white border border-black/8 text-[#161616]/75 hover:text-[#161616] hover:border-[#FF6B00]/40'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* 30 Tools Grid */}
        {displayTools.length === 0 ? (
          <div className="bg-white rounded-2xl border border-black/6 p-8 text-center">
            <p className="text-sm font-medium text-[#161616]/70">
              "{searchQuery}" se koi tool nahi mila.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onCategoryChange('all');
              }}
              className="mt-3 px-4 py-2 rounded-xl bg-[#FFF3E8] text-[#FF6B00] text-xs font-bold"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-2.5">
            {displayTools.map((tool) => {
              const isOff =
                (tool.id === 'shop' && !flags.shopEnabled) ||
                (tool.id === 'social' && !flags.socialEnabled);
              const isLockedPro = tool.tier === 'pro' && !user.isPro;
              const isUnlockedPro = tool.tier === 'pro' && user.isPro;
              const displayLabel =
                tool.id === 'shop'
                  ? flags.shopEnabled
                    ? 'Shop ON'
                    : 'Shop OFF'
                  : tool.id === 'social'
                  ? flags.socialEnabled
                    ? 'Social ON'
                    : 'Social OFF'
                  : tool.label;

              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onToolClick(tool)}
                  className={`group relative flex flex-col items-center justify-center gap-2 min-h-[92px] p-3 rounded-2xl border text-center transition-all active:scale-[0.97] ${
                    isOff
                      ? 'bg-[#F5F6F8] border-black/6 text-[#161616]/50'
                      : isLockedPro
                      ? 'bg-white border-black/8 text-[#161616] hover:border-[#111318]/40'
                      : 'bg-white border-black/6 text-[#161616] hover:border-[#FF6B00]/45 hover:bg-[#FFF3E8]/35'
                  }`}
                >
                  {/* Top right state mark */}
                  {isLockedPro && (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 text-[9px] font-bold text-[#111318]">
                      <Lock className="w-3 h-3 text-[#FF6B00]" />
                      PRO
                    </span>
                  )}
                  {isUnlockedPro && (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 text-[9px] font-bold text-[#FF6B00]">
                      <Crown className="w-3 h-3" />
                      ON
                    </span>
                  )}
                  {isOff && (
                    <span className="absolute top-2 right-2 text-[9px] font-bold text-[#161616]/45">
                      OFF
                    </span>
                  )}

                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                      isOff
                        ? 'bg-black/5 text-[#161616]/45'
                        : isLockedPro
                        ? 'bg-[#111318] text-[#FF9A3C]'
                        : 'bg-[#FFF3E8] text-[#FF6B00] group-hover:bg-[#FF6B00] group-hover:text-white'
                    }`}
                  >
                    <ToolIcon name={tool.icon} className="w-5 h-5" />
                  </div>
                  <div className="w-full min-w-0">
                    <p className="text-xs font-semibold leading-tight truncate">
                      {displayLabel}
                    </p>
                    {tool.sublabel && !isLockedPro && !isOff && (
                      <p className="text-[10px] font-medium text-[#FF6B00] mt-0.5">
                        {tool.sublabel}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Lab Share Export Bar */}
      <section className="bg-white rounded-2xl border border-black/6 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#FF6B00]" />
            <h3 className="text-sm font-bold text-[#161616]">Lab · Share · Export</h3>
          </div>
          <span className="text-[11px] font-medium text-[#161616]/55">
            {flags.coinsSystemEnabled ? 'Share = +10 Coins each' : 'Coins OFF by Admin'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenLab}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFF3E8] text-[#FF6B00] hover:bg-[#FF6B00] hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Lab
          </button>

          {SHARE_TARGETS.map((target) => (
            <button
              key={target.id}
              type="button"
              onClick={() => onShare(target.id)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5F6F8] hover:bg-black/8 text-[#161616] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: target.color }}
              />
              {target.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => onHeroSaveExport('save')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111318] text-white hover:bg-black text-xs font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            Save FREE
          </button>
          <button
            type="button"
            onClick={() => onHeroSaveExport('export')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF6B00] text-white hover:bg-[#e86000] text-xs font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export FREE
          </button>
        </div>
      </section>

      {/* Security Moderation Banner (Rule 7) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl border border-black/6 p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#161616]">Good Video = Auto Approved</p>
            <p className="text-xs text-[#161616]/60 mt-0.5 leading-relaxed">
              Saaf aur Islamic/creative videos export hote hi gallery me auto approve ho jati hain.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-black/6 p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#161616]">Bad Video = Sent to Admin</p>
            <p className="text-xs text-[#161616]/60 mt-0.5 leading-relaxed">
              Flagged ya reported videos Admin approval tak hidden rehti hain. Admin number hamesha private rehta hai.
            </p>
          </div>
        </div>
      </section>

      {user.isPro && (
        <div className="rounded-2xl bg-[#FFF3E8] border border-[#FF6B00]/20 px-4 py-3 flex items-center gap-2.5 text-xs text-[#161616]">
          <Sparkles className="w-4 h-4 text-[#FF6B00] shrink-0" />
          <span>
            <strong>{user.proPlanName || 'PRO'} Active</strong> — Keyframe, Mask, Chroma, Stabilizer, Auto Captions AI & AI Video unlocked. Zero ads mode ON.
          </span>
        </div>
      )}
    </div>
  );
}
