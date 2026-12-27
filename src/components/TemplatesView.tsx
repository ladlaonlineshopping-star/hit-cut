import { useState } from 'react';
import {
  Heart,
  ImagePlus,
  Link2,
  Play,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { TEMPLATES } from '../data/catalog';
import type { TemplateDef, UserProfile } from '../types';

const CUSTOM_TPL_KEY = 'hitcut_custom_templates_v1';

function loadCustomTemplates(): TemplateDef[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TPL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (t): t is TemplateDef =>
        t &&
        typeof t.id === 'string' &&
        typeof t.title === 'string' &&
        typeof t.image === 'string'
    );
  } catch {
    return [];
  }
}

function saveCustomTemplates(list: TemplateDef[]) {
  try {
    localStorage.setItem(CUSTOM_TPL_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function isSafeImageSrc(val: string): boolean {
  const s = val.trim();
  if (s.startsWith('data:image/')) return true;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

interface TemplatesViewProps {
  user: UserProfile;
  coinsEnabled: boolean;
  onUseTemplate: (tpl: TemplateDef) => void;
  onToggleLike: (id: string) => void;
  onShareTemplate: (tpl: TemplateDef) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function TemplatesView({
  user,
  coinsEnabled,
  onUseTemplate,
  onToggleLike,
  onShareTemplate,
  onNotify,
}: TemplatesViewProps) {
  const [customTemplates, setCustomTemplates] = useState<TemplateDef[]>(() => loadCustomTemplates());
  const [uploadOpen, setUploadOpen] = useState(false);
  const [sharePickerOpen, setSharePickerOpen] = useState(false);

  const [tplTitle, setTplTitle] = useState('');
  const [tplSubtitle, setTplSubtitle] = useState('');
  const [tplCategory, setTplCategory] = useState('Custom');
  const [tplText, setTplText] = useState('');
  const [tplImageUrl, setTplImageUrl] = useState('');
  const [tplGalleryData, setTplGalleryData] = useState('');
  const [tplFileName, setTplFileName] = useState('');

  const allTemplates = [...customTemplates, ...TEMPLATES];

  const handleGalleryPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Sirf image file (JPG/PNG/WebP) choose karein.', 'error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      onNotify('Template image 4MB se choti rakhein.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      if (result.startsWith('data:image/')) {
        setTplGalleryData(result);
        setTplFileName(file.name);
        setTplImageUrl('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateCustomTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const imgSrc = tplGalleryData || tplImageUrl.trim();
    if (!tplTitle.trim()) {
      onNotify('Template ka naam likhein.', 'error');
      return;
    }
    if (!imgSrc || !isSafeImageSrc(imgSrc)) {
      onNotify('Gallery se image select karein ya valid https:// image link dalen.', 'error');
      return;
    }

    const created: TemplateDef = {
      id: `custom-${Date.now()}`,
      title: tplTitle.trim().slice(0, 48),
      subtitle: tplSubtitle.trim().slice(0, 100) || 'Custom uploaded 9:16 HD template',
      coinsReward: 20,
      image: imgSrc,
      aspect: '9:16',
      category: tplCategory.trim().slice(0, 20) || 'Custom',
      defaultText: tplText.trim().slice(0, 60) || tplTitle.trim().slice(0, 40),
      defaultSubtext: tplSubtitle.trim().slice(0, 60) || 'Made with HIT CUT',
      defaultFilter: 'Warm',
      defaultEffect: 'None',
      defaultOverlay: 'None',
      defaultTransition: 'Fade',
      defaultBg: '#FFF3E8',
      bpm: 90,
      musicPreset: 'naat-soft',
      tags: ['custom', 'user'],
      isCustom: true,
    };

    const next = [created, ...customTemplates].slice(0, 20);
    setCustomTemplates(next);
    saveCustomTemplates(next);
    setTplTitle('');
    setTplSubtitle('');
    setTplText('');
    setTplImageUrl('');
    setTplGalleryData('');
    setTplFileName('');
    setUploadOpen(false);
    onNotify(`"${created.title}" aapke Templates me lag gaya!`, 'success');
  };

  const handleDeleteCustom = (id: string) => {
    const next = customTemplates.filter((t) => t.id !== id);
    setCustomTemplates(next);
    saveCustomTemplates(next);
    onNotify('Custom template remove ho gaya.', 'info');
  };

  return (
    <div className="space-y-5 animate-hc-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#FF6B00]">9:16 HD FREE Templates</p>
          <h2 className="font-display text-3xl font-extrabold text-[#161616] tracking-tight">
            Islamic & Beat Sync Templates
          </h2>
          <p className="text-sm text-[#161616]/65 mt-1">
            Pasandida template chunein — direct editor me open hoga
            {coinsEnabled ? ' aur +20 Coins milenge.' : '.'}
          </p>
        </div>
      </div>

      {/* 2 Action Buttons: Apna Template Lagao + Template Share Karo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="min-h-[50px] px-4 py-3 rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#FF9A3C] hover:from-[#e86000] hover:to-[#ff8c24] text-white text-sm font-extrabold shadow-md shadow-[#FF6B00]/20 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Upload className="w-4 h-4 shrink-0" />
          Apna Template Lagao
        </button>
        <button
          type="button"
          onClick={() => setSharePickerOpen(true)}
          className="min-h-[50px] px-4 py-3 rounded-2xl bg-white hover:bg-[#FFF3E8] border-2 border-[#FF6B00] text-[#FF6B00] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Share2 className="w-4 h-4 shrink-0" />
          Template Share Karo
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {allTemplates.map((tpl) => {
          const liked = user.likes.includes(tpl.id);
          return (
            <article
              key={tpl.id}
              className="group bg-white rounded-3xl border border-black/6 overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[9/14] overflow-hidden bg-[#FFF3E8]">
                <img
                  src={tpl.image}
                  alt={tpl.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10" />

                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  {tpl.isCustom && (
                    <span className="px-2.5 py-1 rounded-lg bg-[#FF6B00] text-white text-[10px] font-extrabold">
                      My Template
                    </span>
                  )}
                </div>

                <div className="absolute top-3 right-3 flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleLike(tpl.id)}
                    aria-label={liked ? 'Remove like' : 'Like template'}
                    className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-colors ${
                      liked
                        ? 'bg-[#FF6B00] text-white'
                        : 'bg-black/35 text-white hover:bg-black/55'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onShareTemplate(tpl)}
                    aria-label={`Share ${tpl.title}`}
                    title="Share template"
                    className="w-9 h-9 rounded-full bg-white/90 text-[#FF6B00] hover:bg-[#FF6B00] hover:text-white flex items-center justify-center transition-colors shadow-sm"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  {tpl.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustom(tpl.id)}
                      aria-label={`Delete ${tpl.title}`}
                      className="w-9 h-9 rounded-full bg-black/50 text-white hover:bg-red-600 flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-[11px] font-medium text-[#FF9A3C]">
                    {tpl.category} · 9:16 HD FREE
                  </p>
                  <h3 className="font-display text-2xl font-bold leading-tight mt-0.5">
                    {tpl.title} (+{tpl.coinsReward})
                  </h3>
                  <p className="text-xs text-white/80 mt-1 line-clamp-2">
                    {tpl.subtitle}
                  </p>
                </div>
              </div>

              <div className="p-3.5 flex items-center justify-between gap-2 bg-white">
                <div className="text-[11px] font-medium text-[#161616]/55 truncate">
                  {tpl.bpm} BPM · {tpl.defaultFilter}
                </div>
                <button
                  type="button"
                  onClick={() => onUseTemplate(tpl)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white text-xs font-bold whitespace-nowrap shrink-0 active:scale-[0.97] transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Use Template
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="rounded-2xl bg-[#FFF3E8] border border-[#FF6B00]/20 p-4 flex items-center gap-3 text-xs text-[#161616]">
        <Sparkles className="w-4 h-4 text-[#FF6B00] shrink-0" />
        <span>
          Har template me apni photos, video clips, voiceover, music, Urdu/English text aur Islamic stickers bilkul FREE add aur export kar sakte hain.
        </span>
      </div>

      {/* Upload Custom Template Modal (Gallery / Internet Link) */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-3"
          onClick={() => setUploadOpen(false)}
        >
          <form
            onSubmit={handleCreateCustomTemplate}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl p-5 shadow-2xl border border-[#FF6B00]/20 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-2xl font-extrabold text-[#161616]">
                  Apna Template Lagao
                </h3>
                <p className="text-xs text-[#161616]/60">
                  Gallery ya Internet image link se upload karein
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="w-9 h-9 rounded-xl bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="cursor-pointer w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#FFF3E8] border-2 border-dashed border-[#FF6B00]/45 hover:border-[#FF6B00] text-[#FF6B00] font-bold flex items-center justify-center gap-2 transition-colors">
                <ImagePlus className="w-5 h-5" />
                <span>{tplFileName || 'Gallery Se Photo Upload Karein'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleGalleryPick}
                  className="hidden"
                />
              </label>

              <div className="relative">
                <Link2 className="w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="url"
                  value={tplImageUrl}
                  onChange={(e) => {
                    setTplImageUrl(e.target.value);
                    if (e.target.value) {
                      setTplGalleryData('');
                      setTplFileName('');
                    }
                  }}
                  placeholder="Ya Internet Image Link (https://...)"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/25"
                />
              </div>

              {(tplGalleryData || tplImageUrl) && isSafeImageSrc(tplGalleryData || tplImageUrl) && (
                <div className="rounded-2xl overflow-hidden border border-[#FF6B00]/20 aspect-[16/9] bg-[#FFF3E8]">
                  <img
                    src={tplGalleryData || tplImageUrl}
                    alt="Template preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <input
                type="text"
                required
                value={tplTitle}
                onChange={(e) => setTplTitle(e.target.value)}
                placeholder="Template Title (e.g. Eid Mubarak)"
                className="w-full h-10 px-3 rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/25"
              />
              <input
                type="text"
                value={tplSubtitle}
                onChange={(e) => setTplSubtitle(e.target.value)}
                placeholder="Short subtitle / description"
                className="w-full h-10 px-3 rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/25"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={tplCategory}
                  onChange={(e) => setTplCategory(e.target.value)}
                  placeholder="Category"
                  className="h-10 px-3 rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/25"
                />
                <input
                  type="text"
                  value={tplText}
                  onChange={(e) => setTplText(e.target.value)}
                  placeholder="Default Text"
                  className="h-10 px-3 rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/25"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#FF9A3C] text-white text-sm font-extrabold shadow-sm"
            >
              Template Publish Karein
            </button>
          </form>
        </div>
      )}

      {/* Template Share Picker Modal */}
      {sharePickerOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-3"
          onClick={() => setSharePickerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md max-h-[85vh] overflow-y-auto rounded-3xl p-5 shadow-2xl border border-[#FF6B00]/20 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-2xl font-extrabold text-[#161616]">
                  Template Share Karo
                </h3>
                <p className="text-xs text-[#161616]/60">
                  Jo template doston ko bhejni hai us par tap karein
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSharePickerOpen(false)}
                className="w-9 h-9 rounded-xl bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {allTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onShareTemplate(tpl);
                    setSharePickerOpen(false);
                  }}
                  className="w-full p-2.5 rounded-2xl bg-[#FFF8F2] hover:bg-[#FFF3E8] border border-[#FF6B00]/20 flex items-center justify-between gap-3 text-left transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={tpl.image}
                      alt={tpl.title}
                      className="w-11 h-14 rounded-xl object-cover shrink-0 bg-white"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#161616] truncate">
                        {tpl.title}
                      </p>
                      <p className="text-[11px] text-[#161616]/55 truncate">
                        {tpl.category} {tpl.isCustom ? '· My Template' : ''}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 px-3 py-1.5 rounded-xl bg-[#FF6B00] text-white text-xs font-bold inline-flex items-center gap-1">
                    <Share2 className="w-3.5 h-3.5" /> Share
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
