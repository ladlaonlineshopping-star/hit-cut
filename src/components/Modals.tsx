import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Fingerprint,
  Flag,
  HelpCircle,
  Lock,
  PhoneCall,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Star,
  UserPlus,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { HERO_PREVIEW_IMAGE, TEMPLATES } from '../data/catalog';
import type {
  PaymentLedgerEntry,
  ProPackage,
  PromoAd,
  ReviewEntry,
  UserProfile,
  VideoRecord,
} from '../types';

export function ModalShell({
  open,
  title,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className={`bg-white w-full ${maxWidth} max-h-[88vh] rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-black/10 animate-hc-fade-in`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-black/6 flex items-center justify-between gap-2 shrink-0">
          <h3 className="font-display text-2xl font-bold text-[#161616] truncate">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-xl bg-[#F5F6F8] hover:bg-black/10 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

// ---- Watch Ad / Between-Video Promo Ad Modal (Rule 9) ----
export function PromoAdModal({
  open,
  mode,
  promoAd,
  onClose,
  onClaimReward,
}: {
  open: boolean;
  mode: 'watch_ad' | 'interstitial';
  promoAd: PromoAd | null;
  onClose: () => void;
  onClaimReward: () => void;
}) {
  const duration = promoAd?.durationSec || 5;
  const [left, setLeft] = useState(duration);

  useEffect(() => {
    if (!open) return;
    setLeft(duration);
    const id = window.setInterval(() => {
      setLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, duration]);

  if (!open) return null;
  const appLink = promoAd?.ctaLink || window.location.origin;

  return (
    <div className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#111318] text-white w-full max-w-md rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
        <div className="px-4 py-3 flex items-center justify-between text-xs border-b border-white/10">
          <span className="font-semibold text-[#FF9A3C]">
            {mode === 'watch_ad' ? 'Watch Ad · +20 Coins' : 'HIT CUT Sponsor Ad'}
          </span>
          <span className="font-mono text-white/70">
            {left > 0 ? `Reward in ${left}s` : 'Ready'}
          </span>
        </div>

        <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
          {promoAd?.videoUrl ? (
            <video src={promoAd.videoUrl} autoPlay muted playsInline loop className="w-full h-full object-cover" />
          ) : (
            <>
              <img
                src={HERO_PREVIEW_IMAGE}
                alt="HIT CUT Promo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col items-center justify-center p-5 text-center">
                <PlayCircle className="w-12 h-12 text-[#FF9A3C] mb-2" />
                <p className="font-display text-2xl font-extrabold">{promoAd?.title || 'HIT CUT — All in One Video Editor'}</p>
                <p className="text-xs text-white/80 mt-1 max-w-xs">
                  {promoAd?.description || 'Islamic, Naat, Jumma Mubarak & Beat Sync 9:16 HD videos banayein FREE!'}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="p-4 space-y-3">
          <div className="rounded-xl bg-white/8 px-3 py-2 flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-white/80 font-mono">{appLink}</span>
            <a
              href={appLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#FF9A3C] font-bold shrink-0 inline-flex items-center gap-1"
            >
              Open <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          {mode === 'watch_ad' ? (
            <button
              type="button"
              disabled={left > 0}
              onClick={onClaimReward}
              className="w-full h-11 rounded-xl bg-[#FF6B00] hover:bg-[#ff7a1c] disabled:bg-white/15 disabled:text-white/50 text-white font-bold text-sm transition-colors"
            >
              {left > 0 ? `Please wait ${left}s...` : 'Claim +20 Coins & Close'}
            </button>
          ) : (
            <button
              type="button"
              disabled={left > 0}
              onClick={onClose}
              className="w-full h-11 rounded-xl bg-white text-[#111318] disabled:bg-white/15 disabled:text-white/50 font-bold text-sm"
            >
              {left > 0 ? `Skip in ${left}s` : 'Continue'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- Merchant Checkout & Webhook Modal (Rule 3) ----
export function PaymentModal({
  open,
  pkg,
  gateway,
  userId,
  onClose,
  onConfirmed,
  onNotify,
}: {
  open: boolean;
  pkg: ProPackage | null;
  gateway: 'jazzcash' | 'easypaisa';
  userId: string;
  onClose: () => void;
  onConfirmed: (user: UserProfile, order: PaymentLedgerEntry) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [step, setStep] = useState<'review' | 'pending' | 'done'>('review');
  const [order, setOrder] = useState<PaymentLedgerEntry | null>(null);
  const [webhookToken, setWebhookToken] = useState('');
  const [gatewayMode, setGatewayMode] = useState<'merchant_live' | 'merchant_sandbox'>('merchant_sandbox');
  const [feeNotice, setFeeNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setStep('review');
      setOrder(null);
      setWebhookToken('');
    }
  }, [open, pkg, gateway]);

  if (!open || !pkg) return null;
  const estFee = Math.max(2, Math.round(pkg.priceRs * pkg.estimatedFeeRate));

  const handleInitiate = async () => {
    setBusy(true);
    try {
      const res = await api.initiatePayment(userId, pkg.id, gateway);
      setOrder(res.order);
      setWebhookToken(res.webhookToken);
      setGatewayMode(res.gatewayMode);
      setFeeNotice(res.feeNotice);
      setStep('pending');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Checkout init failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleWebhookConfirm = async () => {
    if (!order) return;
    setBusy(true);
    try {
      const res = await api.confirmWebhook(order.orderId, webhookToken, 'success');
      setStep('done');
      onConfirmed(res.user, res.order);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Webhook verification failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell open={open} title={`${gateway === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'} Merchant Checkout`} onClose={onClose}>
      {step === 'review' && (
        <div className="space-y-4 text-sm">
          <div className="rounded-2xl bg-[#111318] text-white p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-[#FF9A3C]">{pkg.days ? `${pkg.days} Days` : 'Lifetime'} Access</p>
              <p className="font-display text-3xl font-bold">{pkg.name} PRO</p>
            </div>
            <p className="font-display text-3xl font-extrabold tabular-nums">Rs {pkg.priceRs}</p>
          </div>
          <div className="rounded-xl bg-[#F5F6F8] p-3.5 text-xs space-y-1.5 text-[#161616]/80">
            <div className="flex justify-between"><span>User Pays (Full)</span><span className="font-mono font-bold">Rs {pkg.priceRs}</span></div>
            <div className="flex justify-between"><span>Est. {gateway === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'} Fee</span><span className="font-mono">-Rs {estFee}</span></div>
            <div className="flex justify-between border-t border-black/10 pt-1.5 font-bold"><span>Net Settles to Merchant</span><span className="font-mono text-emerald-700">Rs {pkg.priceRs - estFee}</span></div>
          </div>
          <p className="text-[11px] text-[#161616]/60 leading-relaxed">
            Small merchant fee applies per transaction. Webhook confirm hone ke baad Ledger save hoga aur PRO plan automatically ON ho jayega. Admin personal number kabhi show nahi hota.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleInitiate()}
            className="w-full h-11 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white font-bold disabled:opacity-50"
          >
            {busy ? 'Creating Order...' : `Proceed with ${gateway === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'}`}
          </button>
        </div>
      )}

      {step === 'pending' && order && (
        <div className="space-y-4 text-sm">
          <div className="rounded-2xl bg-[#FFF3E8] border border-[#FF6B00]/25 p-4 space-y-1.5">
            <p className="text-xs font-bold text-[#FF6B00]">Order Created · Awaiting Webhook</p>
            <p className="font-mono text-xs text-[#161616]">Order ID: {order.orderId}</p>
            <p className="text-xs text-[#161616]/75">{feeNotice}</p>
            <p className="text-[11px] text-[#161616]/55">
              Mode: {gatewayMode === 'merchant_live' ? 'Live Merchant Credentials Detected' : 'Sandbox Preview Mode (Fill merchant keys in Admin Panel for live gateway)'}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleWebhookConfirm()}
            className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-50"
          >
            {busy ? 'Confirming Webhook...' : 'Confirm Payment Webhook (Activate PRO)'}
          </button>
        </div>
      )}

      {step === 'done' && (
        <div className="py-6 text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <p className="font-display text-2xl font-bold">PRO Activated Successfully!</p>
          <p className="text-xs text-[#161616]/65">
            Server Ledger update ho gaya hai aur Admin ko notification bhej di gayi hai.
          </p>
          <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-xl bg-[#111318] text-white text-xs font-bold">
            Done
          </button>
        </div>
      )}
    </ModalShell>
  );
}

// ---- QR Code Modal (Scannable Link Sharing) ----
export function QrModal({ open, url, referralCode, onClose, onCopy }: { open: boolean; url: string; referralCode: string; onClose: () => void; onCopy: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (open && canvasRef.current) {
      void QRCode.toCanvas(canvasRef.current, url, { width: 210, margin: 2, color: { dark: '#111318', light: '#FFFFFF' } });
    }
  }, [open, url]);
  return (
    <ModalShell open={open} title="HIT CUT Share QR Code" onClose={onClose} maxWidth="max-w-sm">
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="p-3 rounded-2xl bg-white border border-black/10 shadow-sm">
          <canvas ref={canvasRef} />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#161616]">Referral Code: <span className="font-mono text-[#FF6B00]">{referralCode}</span></p>
          <p className="text-[11px] text-[#161616]/55 break-all">{url}</p>
        </div>
        <button type="button" onClick={onCopy} className="w-full h-10 rounded-xl bg-[#FF6B00] text-white text-xs font-bold flex items-center justify-center gap-1.5">
          <Copy className="w-3.5 h-3.5" /> Copy App Link
        </button>
      </div>
    </ModalShell>
  );
}

// ---- Review +5 Modal ----
export function ReviewModal({
  open,
  reviews,
  onClose,
  onSubmit,
}: {
  open: boolean;
  reviews: ReviewEntry[];
  onClose: () => void;
  onSubmit: (rating: number, comment: string) => Promise<void>;
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <ModalShell open={open} title="Review HIT CUT (+5 Coins)" onClose={onClose}>
      <div className="space-y-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!comment.trim()) return;
            setBusy(true);
            await onSubmit(rating, comment);
            setComment('');
            setBusy(false);
          }}
          className="space-y-3"
        >
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setRating(n)} aria-label={`Rate ${n} stars`}>
                <Star className={`w-7 h-7 ${n <= rating ? 'text-[#FF6B00] fill-[#FF6B00]' : 'text-black/15'}`} />
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="App kaisi lagi? Apna feedback likhein..."
            className="w-full p-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-sm"
          />
          <button type="submit" disabled={busy} className="w-full h-10 rounded-xl bg-[#FF6B00] text-white text-xs font-bold disabled:opacity-50">
            {busy ? 'Submitting...' : 'Submit Review (+5 Coins)'}
          </button>
        </form>
        <div className="pt-3 border-t border-black/8 space-y-2.5">
          {reviews.slice(0, 5).map((r) => (
            <div key={r.id} className="text-xs bg-[#F5F6F8] p-3 rounded-xl">
              <div className="flex justify-between font-bold">
                <span>{r.userName}</span>
                <span className="text-[#FF6B00]">{'★'.repeat(r.rating)}</span>
              </div>
              <p className="text-[#161616]/75 mt-1">{r.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </ModalShell>
  );
}

// ---- Gallery / Video Lab Modal ----
export function GalleryLabModal({
  open,
  title,
  videos,
  onClose,
  onOpenEditor,
  onReport,
}: {
  open: boolean;
  title: string;
  videos: VideoRecord[];
  onClose: () => void;
  onOpenEditor: () => void;
  onReport: (videoId: string) => void;
}) {
  return (
    <ModalShell open={open} title={title} onClose={onClose} maxWidth="max-w-2xl">
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#FFF3E8] p-3.5 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#FF6B00] shrink-0" />
            <span>Good Video = Auto Approved · Bad Video = Sent to Admin</span>
          </div>
          <button type="button" onClick={onOpenEditor} className="px-3 py-1.5 rounded-lg bg-[#FF6B00] text-white font-bold shrink-0">
            New Video
          </button>
        </div>

        {videos.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#161616]/55">
            Abhi tak koi video export nahi hui. Editor me ja kar apni pehli 9:16 HD video banayein!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {videos.map((v) => (
              <div key={v.id} className="rounded-2xl border border-black/8 overflow-hidden bg-white">
                <div className="relative aspect-video bg-[#111318]">
                  {v.thumbnail ? (
                    <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/50 text-xs">HD Video</div>
                  )}
                  <span
                    className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      v.status === 'approved'
                        ? 'bg-emerald-600 text-white'
                        : v.status === 'pending_admin'
                        ? 'bg-[#FF6B00] text-white'
                        : 'bg-black text-white'
                    }`}
                  >
                    {v.status === 'approved' ? 'Auto Approved' : v.status === 'pending_admin' ? 'Sent to Admin' : 'Rejected'}
                  </span>
                </div>
                <div className="p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold truncate">{v.title}</p>
                    <p className="text-[10px] text-[#161616]/50">{v.aspect} · {v.quality} · {v.durationSec}s</p>
                  </div>
                  {v.status === 'approved' && (
                    <button
                      type="button"
                      onClick={() => onReport(v.id)}
                      title="Report to Admin"
                      className="p-1.5 rounded-lg bg-[#F5F6F8] hover:bg-[#FFF3E8] text-[#161616]/60 hover:text-[#FF6B00]"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModalShell>
  );
}

// ---- Account / Create ID (+50) Modal ----
export function AccountModal({
  open,
  user,
  biometricEnabled,
  onToggleBiometric,
  onFingerprintLogin,
  onClose,
  onUpdateName,
  onCreateId,
}: {
  open: boolean;
  user: UserProfile;
  biometricEnabled: boolean;
  onToggleBiometric: () => Promise<void>;
  onFingerprintLogin: () => Promise<void>;
  onClose: () => void;
  onUpdateName: (name: string) => Promise<void>;
  onCreateId: (id: string) => Promise<void>;
}) {
  const [name, setName] = useState(user.displayName);
  const [newId, setNewId] = useState('');
  const [bioBusy, setBioBusy] = useState(false);
  useEffect(() => {
    setName(user.displayName);
  }, [user.displayName]);

  return (
    <ModalShell open={open} title="Account & Create ID (+50 Coins)" onClose={onClose}>
      <div className="space-y-5 text-sm">
        <div className="space-y-2">
          <label className="text-xs font-bold text-[#161616]/75">Display Name</label>
          <div className="flex gap-2">
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="flex-1 h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs" />
            <button type="button" onClick={() => void onUpdateName(name)} className="px-4 h-10 rounded-xl bg-[#111318] text-white text-xs font-bold">
              Save
            </button>
          </div>
        </div>

        {/* User Fingerprint Login & On/Off */}
        <div className="pt-4 border-t border-black/8 space-y-2.5">
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/20">
            <div className="flex items-center gap-2.5">
              <Fingerprint className="w-5 h-5 text-[#FF6B00] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#161616]">Fingerprint On / Off</p>
                <p className="text-[11px] text-[#161616]/55">Device biometric lock</p>
              </div>
            </div>
            <button
              type="button"
              disabled={bioBusy}
              onClick={async () => {
                setBioBusy(true);
                try {
                  await onToggleBiometric();
                } finally {
                  setBioBusy(false);
                }
              }}
              className={`min-w-[68px] h-9 px-3 rounded-xl text-xs font-bold transition-colors disabled:opacity-50 ${
                biometricEnabled ? 'bg-[#FF6B00] text-white' : 'bg-black/15 text-[#161616]'
              }`}
            >
              {biometricEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <button
            type="button"
            disabled={bioBusy}
            onClick={async () => {
              setBioBusy(true);
              try {
                await onFingerprintLogin();
              } finally {
                setBioBusy(false);
              }
            }}
            className="w-full h-11 rounded-xl bg-white hover:bg-[#FFF3E8] border-2 border-[#FF6B00] text-[#FF6B00] text-xs font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Fingerprint className="w-4 h-4" />
            Fingerprint Se Login Karein
          </button>
        </div>

        <div className="pt-4 border-t border-black/8 space-y-2">
          <p className="text-xs font-bold text-[#161616] flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-[#FF6B00]" />
            Create / Switch New App ID (+50 Coins Bonus)
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={newId}
              onChange={(e) => setNewId(e.target.value)}
              placeholder="e.g. ALI-786"
              className="flex-1 h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10 text-xs font-mono uppercase"
            />
            <button type="button" onClick={() => { if (newId.trim()) { void onCreateId(newId); setNewId(''); } }} className="px-4 h-10 rounded-xl bg-[#FF6B00] text-white text-xs font-bold">
              Create ID
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

// ---- Callback ("Call") Modal (Never exposes Admin number!) ----
export function CallbackModal({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (topic: string, time: string, note: string) => Promise<void> }) {
  const [topic, setTopic] = useState('Custom Video Requirement');
  const [time, setTime] = useState('Evening (6PM–9PM)');
  const [note, setNote] = useState('');
  return (
    <ModalShell open={open} title="Request Support Call" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onSubmit(topic, time, note);
          setNote('');
        }}
        className="space-y-3 text-xs"
      >
        <p className="text-[#161616]/65 flex items-center gap-2 bg-[#FFF3E8] p-3 rounded-xl">
          <PhoneCall className="w-4 h-4 text-[#FF6B00] shrink-0" />
          Admin number privacy ke liye hidden rehta hai. Apna topic likhein, Admin app notification se reply karega.
        </p>
        <input type="text" required value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10" placeholder="Topic" />
        <input type="text" value={time} onChange={(e) => setTime(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#F5F6F8] border border-black/10" placeholder="Preferred time" />
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="w-full p-3 rounded-xl bg-[#F5F6F8] border border-black/10" placeholder="Details..." />
        <button type="submit" className="w-full h-10 rounded-xl bg-[#FF6B00] text-white font-bold">
          Send Callback Request
        </button>
      </form>
    </ModalShell>
  );
}

// ---- Help Center Modal ----
export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const faqs = [
    ['How to make 9:16 Islamic video FREE?', 'Home par Create Video ya Templates me se koi template select karein, text/voice/music add karein aur Export HD FREE dabain.'],
    ['How to unlock PRO without cash?', 'Wallet ya Home par CLAIM 100 Coin = 1 Day PRO press karein — sabhi PRO tools 24 hours ke liye unlock ho jate hain.'],
    ['Why is my video sent to Admin?', 'Safety rules ke mutabiq flagged ya reported videos Admin approval tak hidden rehti hain. Clean videos auto approve hoti hain.'],
    ['Is Play Store required?', 'Nahi. HIT CUT Version 4 direct Link / APK sharing par chalta hai. Version 5 update bhi isi link par milega.'],
  ];
  return (
    <ModalShell open={open} title="Help Center" onClose={onClose}>
      <div className="space-y-3">
        {faqs.map(([q, a]) => (
          <div key={q} className="p-3.5 rounded-2xl bg-[#F5F6F8] space-y-1">
            <p className="text-xs font-bold text-[#161616] flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-[#FF6B00]" />
              {q}
            </p>
            <p className="text-xs text-[#161616]/70 leading-relaxed">{a}</p>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}

// ---- PRO Lock Info Modal ----
export function ProLockModal({
  open,
  toolName,
  coins,
  onClose,
  onClaimCoins,
  onOpenWallet,
}: {
  open: boolean;
  toolName: string;
  coins: number;
  onClose: () => void;
  onClaimCoins: () => void;
  onOpenWallet: () => void;
}) {
  return (
    <ModalShell open={open} title={`${toolName} — PRO Locked`} onClose={onClose} maxWidth="max-w-sm">
      <div className="text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#111318] text-[#FF9A3C] flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <p className="text-xs text-[#161616]/75 leading-relaxed">
          Keyframe, Mask, Chroma, Stabilizer, Auto Captions (AI), AI Tools aur AI Video sirf PRO active hone par ON hote hain.
        </p>
        <button type="button" onClick={onClaimCoins} className="w-full h-11 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white text-xs font-bold flex items-center justify-center gap-1.5">
          <Crown className="w-4 h-4" />
          CLAIM 100 Coin = 1 Day PRO ({coins})
        </button>
        <button type="button" onClick={onOpenWallet} className="w-full h-11 rounded-xl bg-[#111318] text-white text-xs font-bold">
          View PRO Packages (Rs 50 – Rs 8000)
        </button>
      </div>
    </ModalShell>
  );
}

// ---- Liked Items Modal ----
export function LikesModal({
  open,
  likes,
  onClose,
  onUseTemplate,
}: {
  open: boolean;
  likes: string[];
  onClose: () => void;
  onUseTemplate: (id: string) => void;
}) {
  const likedTemplates = TEMPLATES.filter((t) => likes.includes(t.id));
  return (
    <ModalShell open={open} title="Liked Templates" onClose={onClose}>
      {likedTemplates.length === 0 ? (
        <p className="text-xs text-[#161616]/55 py-8 text-center">Abhi koi template like nahi ki gayi.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {likedTemplates.map((t) => (
            <button key={t.id} type="button" onClick={() => onUseTemplate(t.id)} className="rounded-2xl overflow-hidden border border-black/8 text-left">
              <img src={t.image} alt={t.title} className="w-full aspect-[4/3] object-cover" />
              <div className="p-2.5 text-xs font-bold">{t.title}</div>
            </button>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

// ---- Quick AI Studio Modal (for PRO Users) ----
export function AiStudioModal({
  open,
  user,
  onClose,
  onNotify,
}: {
  open: boolean;
  user: UserProfile;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [mode, setMode] = useState<'captions' | 'video_script' | 'idea'>('video_script');
  const [prompt, setPrompt] = useState('Ramadan Jumma Mubarak short status video');
  const [out, setOut] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <ModalShell open={open} title="HIT CUT AI Studio (PRO)" onClose={onClose}>
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-3 gap-2">
          {([
            ['captions', 'Auto Captions'],
            ['video_script', 'AI Video Script'],
            ['idea', 'Islamic Idea'],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setMode(id)} className={`py-2 rounded-xl font-bold ${mode === id ? 'bg-[#FF6B00] text-white' : 'bg-[#F5F6F8] text-[#161616]'}`}>
              {label}
            </button>
          ))}
        </div>
        <textarea rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} className="w-full p-3 rounded-xl bg-[#F5F6F8] border border-black/10" />
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const res = await api.generateAI(user.id, mode, prompt);
              setOut(res.result);
              onNotify('AI response ready!', 'success');
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'AI error', 'error');
            } finally {
              setBusy(false);
            }
          }}
          className="w-full h-10 rounded-xl bg-[#111318] text-white font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4 text-[#FF9A3C]" />
          {busy ? 'Generating...' : 'Generate with AI'}
        </button>
        {out && (
          <div className="p-3.5 rounded-2xl bg-[#FFF3E8] border border-[#FF6B00]/20 whitespace-pre-wrap leading-relaxed text-[#161616]">
            {out}
          </div>
        )}
      </div>
    </ModalShell>
  );
}
