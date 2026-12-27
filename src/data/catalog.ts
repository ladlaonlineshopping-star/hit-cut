import type { ProPackage, TemplateDef, ToolDef } from '../types';

export const HERO_PREVIEW_IMAGE = '/src/assets/images/hero_masjid_jumma_1798369221840.jpg';

export const ALL_TOOLS: ToolDef[] = [
  // Row 1
  { id: 'text', label: 'Text', category: ['video', 'photo'], tier: 'free', icon: 'Type', editorTab: 'text', action: 'editor' },
  { id: 'speak', label: 'Speak', category: ['audio'], tier: 'free', icon: 'Volume2', editorTab: 'audio', action: 'editor' },
  { id: 'voice', label: 'Voice', category: ['audio'], tier: 'free', icon: 'Mic', editorTab: 'audio', action: 'editor' },
  { id: 'music', label: 'Music', category: ['audio'], tier: 'free', icon: 'Music', editorTab: 'audio', action: 'editor' },
  { id: 'sticker', label: 'Sticker', category: ['video', 'photo'], tier: 'free', icon: 'Smile', editorTab: 'sticker', action: 'editor' },
  // Row 2
  { id: 'filter', label: 'Filter', category: ['photo', 'video'], tier: 'free', icon: 'SlidersHorizontal', editorTab: 'filter', action: 'editor' },
  { id: 'template', label: 'Template', category: ['video', 'photo'], tier: 'free', icon: 'LayoutTemplate', action: 'template' },
  { id: 'gallery', label: 'Gallery', category: ['photo', 'video', 'more'], tier: 'free', icon: 'Images', action: 'gallery' },
  { id: 'cut', label: 'Cut', category: ['video'], tier: 'free', icon: 'Scissors', editorTab: 'cut', action: 'editor' },
  { id: 'speed', label: 'Speed', category: ['video'], tier: 'free', icon: 'Gauge', editorTab: 'cut', action: 'editor' },
  // Row 3
  { id: 'effects', label: 'Effects', category: ['video', 'photo'], tier: 'free', icon: 'Wand2', editorTab: 'effects', action: 'editor' },
  { id: 'transition', label: 'Transition', category: ['video'], tier: 'free', icon: 'ArrowRightLeft', editorTab: 'effects', action: 'editor' },
  { id: 'overlay', label: 'Overlay', category: ['video', 'photo'], tier: 'free', icon: 'Layers', editorTab: 'overlay', action: 'editor' },
  { id: 'background', label: 'Background', category: ['photo', 'video'], tier: 'free', icon: 'Image', editorTab: 'bg', action: 'editor' },
  { id: 'auto_captions', label: 'Auto Captions', sublabel: 'AI', category: ['ai', 'video', 'audio'], tier: 'pro', icon: 'Captions', editorTab: 'pro', action: 'ai-studio' },
  // Row 4
  { id: 'beat_sync', label: 'Beat Sync', category: ['audio', 'video'], tier: 'free', icon: 'Activity', editorTab: 'audio', action: 'editor' },
  { id: 'auto_all', label: 'Auto All', category: ['video', 'photo', 'ai'], tier: 'free', icon: 'Zap', editorTab: 'auto', action: 'editor' },
  { id: 'keyframe', label: 'Keyframe', category: ['video'], tier: 'pro', icon: 'Diamond', editorTab: 'pro', action: 'pro-lock' },
  { id: 'mask', label: 'Mask', category: ['video', 'photo'], tier: 'pro', icon: 'Scan', editorTab: 'pro', action: 'pro-lock' },
  { id: 'chroma', label: 'Chroma', category: ['video'], tier: 'pro', icon: 'Pipette', editorTab: 'pro', action: 'pro-lock' },
  // Row 5
  { id: 'stabilizer', label: 'Stabilizer', category: ['video'], tier: 'pro', icon: 'Focus', editorTab: 'pro', action: 'pro-lock' },
  { id: 'ai_tools', label: 'AI Tools', sublabel: 'AI', category: ['ai'], tier: 'pro', icon: 'Cpu', editorTab: 'pro', action: 'ai-studio' },
  { id: 'ai_video', label: 'AI Video', sublabel: 'PRO', category: ['ai', 'video'], tier: 'pro', icon: 'Clapperboard', editorTab: 'pro', action: 'ai-studio' },
  { id: 'wallet', label: 'Wallet', category: ['more'], tier: 'free', icon: 'Wallet', action: 'wallet' },
  { id: 'refer', label: 'Refer & Earn', category: ['more'], tier: 'free', icon: 'Gift', action: 'refer' },
  // Row 6
  { id: 'chat', label: 'Chat', category: ['more'], tier: 'free', icon: 'MessageSquare', action: 'chat' },
  { id: 'lab', label: 'Lab', category: ['more', 'video'], tier: 'free', icon: 'FlaskConical', action: 'lab' },
  { id: 'review', label: 'Review', category: ['more'], tier: 'free', icon: 'Star', action: 'review' },
  { id: 'shop', label: 'Shop OFF', category: ['more'], tier: 'off', icon: 'ShoppingBag', action: 'shop' },
  { id: 'social', label: 'Social OFF', category: ['more'], tier: 'off', icon: 'Globe', action: 'social' },
];

export const TOOL_CATEGORIES: Array<{ id: 'all' | 'recent' | 'ai' | 'video' | 'photo' | 'audio' | 'more'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'recent', label: 'Recent' },
  { id: 'ai', label: 'AI Generate' },
  { id: 'video', label: 'Video Edit' },
  { id: 'photo', label: 'Photo Edit' },
  { id: 'audio', label: 'Voice Music' },
  { id: 'more', label: 'More / Share' },
];

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'masjid-naat',
    title: 'Masjid Naat',
    subtitle: 'Twilight dome & lantern ambiance for Naat reels',
    coinsReward: 20,
    image: '/src/assets/images/tpl_masjid_naat_1798369222803.jpg',
    aspect: '9:16',
    category: 'Islamic',
    defaultText: 'Ya Nabi Salam Alaika',
    defaultSubtext: 'SubhanAllah · Alhamdulillah',
    defaultFilter: 'vivid',
    defaultEffect: 'particles',
    defaultOverlay: 'arch',
    defaultTransition: 'fade',
    defaultBg: '#FFF3E8',
    bpm: 84,
    musicPreset: 'naat-soft',
    tags: ['9:16 HD', 'FREE', 'Naat'],
  },
  {
    id: 'ramadan-jumma',
    title: 'Ramadan / Jumma',
    subtitle: 'Golden brass lanterns & warm Jumma Mubarak greeting',
    coinsReward: 20,
    image: '/src/assets/images/tpl_ramadan_jumma_1798369222494.jpg',
    aspect: '9:16',
    category: 'Jumma',
    defaultText: 'Jumma Mubarak',
    defaultSubtext: 'Duaon mein yaad rakhein',
    defaultFilter: 'warm',
    defaultEffect: 'glow',
    defaultOverlay: 'border',
    defaultTransition: 'zoom',
    defaultBg: '#FFE8D2',
    bpm: 92,
    musicPreset: 'jumma-chime',
    tags: ['9:16 HD', 'FREE', 'Jumma'],
  },
  {
    id: 'quran-ayah',
    title: 'Quran Ayah',
    subtitle: 'Sunlight through geometric lattice for calm Ayah videos',
    coinsReward: 20,
    image: '/src/assets/images/tpl_quran_ayah_1798369222879.jpg',
    aspect: '9:16',
    category: 'Quran',
    defaultText: 'Inna Ma’al Usri Yusra',
    defaultSubtext: 'Verily, with hardship comes ease',
    defaultFilter: 'gold',
    defaultEffect: 'vignette',
    defaultOverlay: 'cinematic',
    defaultTransition: 'fade',
    defaultBg: '#FFF8F0',
    bpm: 72,
    musicPreset: 'quran-ambient',
    tags: ['9:16 HD', 'FREE', 'Ayah'],
  },
  {
    id: 'beat-sync',
    title: 'Beat Sync',
    subtitle: 'Dynamic amber light trails pulsing to your audio beat',
    coinsReward: 20,
    image: '/src/assets/images/tpl_beat_sync_1798369222873.jpg',
    aspect: '9:16',
    category: 'Rhythm',
    defaultText: 'HIT CUT BEATS',
    defaultSubtext: 'Sync · Edit · Export HD',
    defaultFilter: 'crisp',
    defaultEffect: 'pulse',
    defaultOverlay: 'crescent',
    defaultTransition: 'slide',
    defaultBg: '#FF9A3C',
    bpm: 120,
    musicPreset: 'duff-beat',
    tags: ['9:16 HD', 'FREE', 'Beat'],
  },
];

export const PRO_PACKAGES: ProPackage[] = [
  { id: '1d', name: '1 Day', days: 1, priceRs: 50, estimatedFeeRate: 0.03, description: 'Full PRO access for 24 hours' },
  { id: '7d', name: '7 Days', days: 7, priceRs: 150, estimatedFeeRate: 0.025, badge: 'Starter', description: 'Weekly creator pass + Zero Ads' },
  { id: '30d', name: '30 Days', days: 30, priceRs: 500, estimatedFeeRate: 0.025, badge: 'Popular', description: 'Monthly full studio & AI tools' },
  { id: '90d', name: '90 Days', days: 90, priceRs: 1200, estimatedFeeRate: 0.022, description: 'Save Rs 300 on 3 months' },
  { id: '1y', name: '1 Year', days: 365, priceRs: 3500, estimatedFeeRate: 0.02, badge: 'Best Value', description: '365 days PRO + Priority export' },
  { id: 'life', name: 'Lifetime', days: null, priceRs: 8000, estimatedFeeRate: 0.02, badge: 'Forever', description: 'One-time payment, all future v5 updates' },
];

export const EDITOR_FILTERS = [
  { id: 'none', label: 'Normal', css: 'none' },
  { id: 'vivid', label: 'Vivid', css: 'contrast(1.14) saturate(1.28)' },
  { id: 'warm', label: 'Warm', css: 'sepia(0.24) saturate(1.22) brightness(1.04)' },
  { id: 'gold', label: 'Gold', css: 'sepia(0.38) contrast(1.08) brightness(1.06)' },
  { id: 'emerald', label: 'Emerald', css: 'hue-rotate(18deg) saturate(1.15) contrast(1.08)' },
  { id: 'sunset', label: 'Sunset', css: 'sepia(0.28) hue-rotate(-14deg) saturate(1.3)' },
  { id: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.22)' },
  { id: 'crisp', label: 'Crisp', css: 'contrast(1.2) brightness(1.05) saturate(1.08)' },
];

export const EDITOR_EFFECTS = [
  { id: 'none', label: 'None' },
  { id: 'particles', label: 'Gold Dust' },
  { id: 'glow', label: 'Warm Glow' },
  { id: 'vignette', label: 'Vignette' },
  { id: 'pulse', label: 'Zoom Pulse' },
  { id: 'flash', label: 'Beat Flash' },
];

export const EDITOR_TRANSITIONS = [
  { id: 'none', label: 'Cut' },
  { id: 'fade', label: 'Crossfade' },
  { id: 'zoom', label: 'Zoom In' },
  { id: 'slide', label: 'Slide' },
  { id: 'wipe', label: 'Wipe' },
];

export const EDITOR_OVERLAYS = [
  { id: 'none', label: 'None' },
  { id: 'arch', label: 'Islamic Arch' },
  { id: 'border', label: 'Gold Frame' },
  { id: 'cinematic', label: 'Cinema Bars' },
  { id: 'crescent', label: 'Corner Moon' },
];

export const EDITOR_BACKGROUNDS = [
  { id: '#FFFFFF', label: 'Pure White' },
  { id: '#FFF3E8', label: 'Soft Cream' },
  { id: '#FF9A3C', label: 'Light Orange' },
  { id: '#FF6B00', label: 'HIT Orange' },
  { id: '#FFE8D2', label: 'Peach' },
  { id: '#F5F6F8', label: 'Light Gray' },
];

export const EDITOR_STICKERS = [
  { id: 'crescent', symbol: '☾', label: 'Crescent' },
  { id: 'star8', symbol: '✦', label: 'Star' },
  { id: 'lantern', symbol: '◈', label: 'Lantern' },
  { id: 'spark', symbol: '✺', label: 'Light' },
  { id: 'heart', symbol: '♥', label: 'Heart' },
  { id: 'verified', symbol: '✓', label: 'HD' },
  { id: 'play', symbol: '▶', label: 'Play' },
  { id: 'diamond', symbol: '◆', label: 'Gold' },
];

export const TEXT_PRESETS = [
  'Jumma Mubarak',
  'SubhanAllah',
  'Alhamdulillah',
  'Allahu Akbar',
  'Ramadan Kareem',
  'Inna Ma’al Usri Yusra',
  'Ya Nabi Salam Alaika',
  'Duaon mein yaad rakhein',
];

export const SHARE_TARGETS = [
  { id: 'Facebook', label: 'Facebook (+10)', color: '#1877F2' },
  { id: 'WhatsApp', label: 'WhatsApp (+10)', color: '#25D366' },
  { id: 'Instagram', label: 'Instagram (+10)', color: '#E1306C' },
  { id: 'TikTok', label: 'TikTok (+10)', color: '#111318' },
  { id: 'YouTube', label: 'YouTube (+10)', color: '#FF0000' },
];
