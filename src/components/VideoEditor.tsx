import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Crown,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Lock,
  Mic,
  Music,
  Pause,
  Play,
  Plus,
  Save,
  Scissors,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  Volume2,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  EDITOR_BACKGROUNDS,
  EDITOR_EFFECTS,
  EDITOR_FILTERS,
  EDITOR_OVERLAYS,
  EDITOR_STICKERS,
  EDITOR_TRANSITIONS,
  HERO_PREVIEW_IMAGE,
  TEXT_PRESETS,
} from '../data/catalog';
import { api } from '../lib/api';
import { hitCutAudio, type MusicPresetId } from '../lib/audio';
import type {
  EditorClip,
  EditorLayerSticker,
  EditorLayerText,
  TemplateDef,
  UserProfile,
} from '../types';

interface VideoEditorProps {
  open: boolean;
  initialTab?: string;
  template?: TemplateDef | null;
  user: UserProfile;
  onClose: () => void;
  onVideoSaved: (payload: {
    status: 'approved' | 'pending_admin';
    title: string;
    coinsAwarded: number;
    user: UserProfile;
  }) => void;
  onRequestProModal: () => void;
  onClaimProWithCoins: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

type EditorTab = 'cut' | 'text' | 'sticker' | 'filter' | 'effects' | 'overlay' | 'bg' | 'audio' | 'auto' | 'pro';

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  x: (i * 37) % 100,
  y: (i * 61) % 100,
  r: 1.5 + (i % 4),
  s: 8 + (i % 9) * 2.2,
}));

export function VideoEditor({
  open,
  initialTab,
  template,
  user,
  onClose,
  onVideoSaved,
  onRequestProModal,
  onClaimProWithCoins,
  onNotify,
}: VideoEditorProps) {
  const [tab, setTab] = useState<EditorTab>((initialTab as EditorTab) || 'text');
  const [aspect, setAspect] = useState<'9:16' | '16:9' | '1:1'>('9:16');
  const [title, setTitle] = useState('Jumma Mubarak HD Video');
  const [clips, setClips] = useState<EditorClip[]>([
    {
      id: 'clip-1',
      kind: 'image',
      src: HERO_PREVIEW_IMAGE,
      label: 'Masjid Sunrise',
      durationSec: 6,
      trimStart: 0,
      trimEnd: 6,
    },
  ]);
  const [activeClipId, setActiveClipId] = useState('clip-1');
  const [speed, setSpeed] = useState(1);
  const [filterId, setFilterId] = useState('warm');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [effectId, setEffectId] = useState('particles');
  const [transitionId, setTransitionId] = useState('fade');
  const [overlayId, setOverlayId] = useState('arch');
  const [bgColor, setBgColor] = useState('#FFF3E8');
  const [beatSync, setBeatSync] = useState(true);
  const [bpm, setBpm] = useState(92);
  const [musicPreset, setMusicPreset] = useState<MusicPresetId>('jumma-chime');
  const [uploadedAudioUrl, setUploadedAudioUrl] = useState<string | null>(null);
  const [uploadedAudioName, setUploadedAudioName] = useState('');
  const [speakText, setSpeakText] = useState('Jumma Mubarak! Duaon mein yaad rakhein.');

  // Voiceover recording
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);

  // Layers
  const [texts, setTexts] = useState<EditorLayerText[]>([
    {
      id: 'txt-1',
      text: 'Jumma Mubarak',
      x: 50,
      y: 22,
      size: 46,
      color: '#FFFFFF',
      strokeColor: '#B44B00',
      fontWeight: '800',
      bgPill: false,
    },
    {
      id: 'txt-2',
      text: 'Duaon mein yaad rakhein',
      x: 50,
      y: 80,
      size: 24,
      color: '#FF9A3C',
      strokeColor: '#B44B00',
      fontWeight: '700',
      bgPill: true,
    },
  ]);
  const [selectedTextId, setSelectedTextId] = useState('txt-1');
  const [stickers, setStickers] = useState<EditorLayerSticker[]>([
    { id: 'stk-1', symbol: '☾', label: 'Crescent', x: 50, y: 12, size: 42 },
  ]);
  const [selectedStickerId, setSelectedStickerId] = useState('stk-1');

  // PRO tools state (only active when user.isPro)
  const [proKeyframe, setProKeyframe] = useState(false);
  const [proMask, setProMask] = useState<'none' | 'circle' | 'arch' | 'diamond'>('none');
  const [proChroma, setProChroma] = useState(0);
  const [proStabilizer, setProStabilizer] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('Jumma Mubarak short emotional reminder');
  const [aiMode, setAiMode] = useState<'captions' | 'video_script' | 'idea'>('captions');
  const [aiOutput, setAiOutput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  // Playback & Export
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [mediaReadyTick, setMediaReadyTick] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedImagesRef = useRef<Record<string, HTMLImageElement>>({});
  const loadedVideosRef = useRef<Record<string, HTMLVideoElement>>({});
  const uploadedAudioElRef = useRef<HTMLAudioElement | null>(null);
  const voiceAudioElRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  // Sync template when opened
  useEffect(() => {
    if (!open) {
      hitCutAudio.stop();
      setPlaying(false);
      return;
    }
    if (initialTab) setTab(initialTab as EditorTab);
    if (template) {
      setTitle(`${template.title} HD`);
      const cid = uid('clip');
      setClips([
        {
          id: cid,
          kind: 'image',
          src: template.image,
          label: template.title,
          durationSec: 6,
          trimStart: 0,
          trimEnd: 6,
        },
      ]);
      setActiveClipId(cid);
      setFilterId(template.defaultFilter);
      setEffectId(template.defaultEffect);
      setOverlayId(template.defaultOverlay);
      setTransitionId(template.defaultTransition);
      setBgColor(template.defaultBg);
      setBpm(template.bpm);
      setMusicPreset(template.musicPreset);
      setTexts([
        {
          id: 'txt-1',
          text: template.defaultText,
          x: 50,
          y: 22,
          size: 44,
          color: '#FFFFFF',
          strokeColor: '#B44B00',
          fontWeight: '800',
          bgPill: false,
        },
        {
          id: 'txt-2',
          text: template.defaultSubtext,
          x: 50,
          y: 80,
          size: 22,
          color: '#FF9A3C',
          strokeColor: '#B44B00',
          fontWeight: '700',
          bgPill: true,
        },
      ]);
      setSelectedTextId('txt-1');
      setCurrentTime(0);
    }
  }, [open, template, initialTab]);

  // Preload clip media elements
  useEffect(() => {
    clips.forEach((clip) => {
      if (clip.kind === 'image' && !loadedImagesRef.current[clip.src]) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = clip.src;
        img.onload = () => {
          loadedImagesRef.current[clip.src] = img;
          setMediaReadyTick((n) => n + 1);
        };
      }
      if (clip.kind === 'video' && !loadedVideosRef.current[clip.src]) {
        const v = document.createElement('video');
        v.src = clip.src;
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.crossOrigin = 'anonymous';
        v.onloadeddata = () => {
          setMediaReadyTick((n) => n + 1);
        };
        loadedVideosRef.current[clip.src] = v;
      }
    });
  }, [clips]);

  const totalDuration = useMemo(() => {
    const sum = clips.reduce((acc, c) => acc + Math.max(0.5, c.trimEnd - c.trimStart), 0);
    return Math.max(1, sum / Math.max(0.25, speed));
  }, [clips, speed]);

  const canvasDims = useMemo(() => {
    if (aspect === '16:9') return { w: 960, h: 540 };
    if (aspect === '1:1') return { w: 720, h: 720 };
    return { w: 540, h: 960 };
  }, [aspect]);

  // Render function for canvas
  const drawFrame = (timeSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { w, h } = canvasDims;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    // Background fill
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    // Find current active clip by timeline offset
    const logicalTime = timeSec * speed;
    let cursor = 0;
    let clipIndex = 0;
    let localClipTime = 0;
    for (let i = 0; i < clips.length; i++) {
      const len = Math.max(0.5, clips[i].trimEnd - clips[i].trimStart);
      if (logicalTime <= cursor + len || i === clips.length - 1) {
        clipIndex = i;
        localClipTime = Math.max(0, Math.min(len, logicalTime - cursor));
        break;
      }
      cursor += len;
    }
    const activeClip = clips[clipIndex] || clips[0];
    const clipLen = activeClip ? Math.max(0.5, activeClip.trimEnd - activeClip.trimStart) : 6;
    const clipProgress = Math.min(1, localClipTime / clipLen);

    // PRO Mask clip shape
    if (user.isPro && proMask !== 'none') {
      ctx.beginPath();
      if (proMask === 'circle') {
        ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.42, 0, Math.PI * 2);
      } else if (proMask === 'diamond') {
        ctx.moveTo(w / 2, h * 0.12);
        ctx.lineTo(w * 0.88, h / 2);
        ctx.lineTo(w / 2, h * 0.88);
        ctx.lineTo(w * 0.12, h / 2);
        ctx.closePath();
      } else if (proMask === 'arch') {
        ctx.moveTo(w * 0.1, h * 0.9);
        ctx.lineTo(w * 0.1, h * 0.35);
        ctx.quadraticCurveTo(w / 2, h * 0.04, w * 0.9, h * 0.35);
        ctx.lineTo(w * 0.9, h * 0.9);
        ctx.closePath();
      }
      ctx.clip();
    }

    // CSS Filter string
    const baseFilter = EDITOR_FILTERS.find((f) => f.id === filterId)?.css || 'none';
    const customFilter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    ctx.filter = baseFilter === 'none' ? customFilter : `${baseFilter} ${customFilter}`;

    // Beat Sync pulse math
    const beatPhase = beatSync ? Math.abs(Math.sin((timeSec * bpm * Math.PI) / 60)) : 0;
    let scale = 1;
    let offsetX = 0;
    let alpha = 1;

    if (effectId === 'pulse') scale += beatPhase * 0.06;
    if (user.isPro && proKeyframe) {
      scale += clipProgress * 0.16;
      offsetX += (clipProgress - 0.5) * 28;
    }
    if (user.isPro && proStabilizer) {
      scale = Math.max(scale, 1.06);
    }

    // Transition math
    if (transitionId === 'fade' && localClipTime < 0.6) {
      alpha = Math.min(1, localClipTime / 0.6);
    } else if (transitionId === 'zoom' && localClipTime < 0.6) {
      scale += (1 - localClipTime / 0.6) * 0.25;
    } else if (transitionId === 'slide' && localClipTime < 0.55) {
      offsetX += (1 - localClipTime / 0.55) * w * 0.35;
    } else if (transitionId === 'wipe' && localClipTime < 0.55) {
      ctx.beginPath();
      ctx.rect(0, 0, w * (localClipTime / 0.55), h);
      ctx.clip();
    }

    ctx.globalAlpha = alpha;

    // Draw media (cover fit)
    if (activeClip) {
      const media =
        activeClip.kind === 'image'
          ? loadedImagesRef.current[activeClip.src]
          : loadedVideosRef.current[activeClip.src];
      const mw =
        media instanceof HTMLImageElement
          ? media.naturalWidth
          : media instanceof HTMLVideoElement
          ? media.videoWidth
          : 0;
      const mh =
        media instanceof HTMLImageElement
          ? media.naturalHeight
          : media instanceof HTMLVideoElement
          ? media.videoHeight
          : 0;

      if (media && mw > 0 && mh > 0) {
        const ratio = Math.max(w / mw, h / mh) * scale;
        const dw = mw * ratio;
        const dh = mh * ratio;
        const dx = (w - dw) / 2 + offsetX;
        const dy = (h - dh) / 2;
        ctx.drawImage(media, dx, dy, dw, dh);
      } else {
        // Bright warm fallback gradient before image completes loading
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#FFF3E8');
        grad.addColorStop(0.5, '#FFD6B0');
        grad.addColorStop(1, '#FF9A3C');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
    }

    // PRO Chroma key simulation wash
    if (user.isPro && proChroma > 0) {
      ctx.filter = 'none';
      ctx.globalCompositeOperation = 'color';
      ctx.fillStyle = `rgba(16, 185, 129, ${(proChroma / 100) * 0.48})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx.restore();
    ctx.save();
    ctx.filter = 'none';

    // Warm soft scrim for crisp text contrast (no harsh black overlay)
    const scrim = ctx.createLinearGradient(0, 0, 0, h);
    scrim.addColorStop(0, 'rgba(255,107,0,0.22)');
    scrim.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    scrim.addColorStop(1, 'rgba(255,107,0,0.28)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);

    // Effects layer
    if (effectId === 'particles') {
      ctx.fillStyle = 'rgba(255, 200, 120, 0.78)';
      DEFAULT_PARTICLES.forEach((p, idx) => {
        const px = ((p.x / 100) * w + Math.sin(timeSec + idx) * 18 + w) % w;
        const py = (((p.y / 100) * h - timeSec * p.s) % h + h) % h;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (effectId === 'glow') {
      const g = ctx.createRadialGradient(w / 2, h * 0.35, 20, w / 2, h * 0.35, Math.max(w, h) * 0.65);
      g.addColorStop(0, `rgba(255, 154, 60, ${0.22 + beatPhase * 0.12})`);
      g.addColorStop(1, 'rgba(255, 107, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (effectId === 'vignette') {
      const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, Math.max(w, h) * 0.65);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.68)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (effectId === 'flash' && beatPhase > 0.88) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(beatPhase - 0.88) * 2.2})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Overlays
    if (overlayId === 'border') {
      ctx.strokeStyle = 'rgba(255, 154, 60, 0.88)';
      ctx.lineWidth = 6;
      ctx.strokeRect(22, 22, w - 44, h - 44);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(34, 34, w - 68, h - 68);
    } else if (overlayId === 'cinematic') {
      const barH = h * 0.1;
      ctx.fillStyle = '#FF6B00';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);
    } else if (overlayId === 'arch') {
      ctx.strokeStyle = 'rgba(255, 220, 175, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h * 0.92);
      ctx.lineTo(w * 0.08, h * 0.28);
      ctx.quadraticCurveTo(w / 2, h * 0.03, w * 0.92, h * 0.28);
      ctx.lineTo(w * 0.92, h * 0.92);
      ctx.stroke();
    } else if (overlayId === 'crescent') {
      ctx.fillStyle = 'rgba(255, 154, 60, 0.95)';
      ctx.font = `700 ${Math.round(w * 0.09)}px sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText('☾', w - 34, 68);
    }

    // Sticker layers
    stickers.forEach((stk) => {
      const sx = (stk.x / 100) * w;
      const sy = (stk.y / 100) * h;
      ctx.font = `700 ${stk.size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(255,107,0,0.45)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#FF9A3C';
      ctx.fillText(stk.symbol, sx, sy);
    });
    ctx.shadowBlur = 0;

    // Text layers
    texts.forEach((t) => {
      const tx = (t.x / 100) * w;
      const ty = (t.y / 100) * h;
      ctx.font = `${t.fontWeight} ${t.size}px "Barlow Condensed", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (t.bgPill) {
        const metrics = ctx.measureText(t.text);
        const padX = 18;
        const boxW = Math.min(w - 40, metrics.width + padX * 2);
        const boxH = t.size * 1.48;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.roundRect(tx - boxW / 2, ty - boxH / 2, boxW, boxH, 12);
        ctx.fill();
      }
      ctx.lineWidth = Math.max(2, t.size * 0.08);
      ctx.strokeStyle = t.bgPill ? 'rgba(255,255,255,0)' : 'rgba(180,75,0,0.72)';
      if (!t.bgPill) ctx.strokeText(t.text, tx, ty, w - 48);
      ctx.fillStyle = t.bgPill && t.color === '#FFFFFF' ? '#FF6B00' : t.color;
      ctx.fillText(t.text, tx, ty, w - 48);
    });

    // Subtle HIT CUT mark for free exports (small, non-intrusive)
    if (!user.isPro) {
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText('HIT CUT FREE', w - 20, h - 20);
    }

    ctx.restore();
  };

  // Continuous render loop
  useEffect(() => {
    if (!open) return;
    drawFrame(currentTime);
  }, [
    open,
    currentTime,
    mediaReadyTick,
    clips,
    texts,
    stickers,
    filterId,
    brightness,
    contrast,
    saturation,
    effectId,
    transitionId,
    overlayId,
    bgColor,
    beatSync,
    bpm,
    speed,
    aspect,
    proKeyframe,
    proMask,
    proChroma,
    proStabilizer,
    user.isPro,
  ]);

  useEffect(() => {
    if (!open || !playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      hitCutAudio.stop();
      uploadedAudioElRef.current?.pause();
      voiceAudioElRef.current?.pause();
      return;
    }

    hitCutAudio.start(musicPreset, bpm);
    if (uploadedAudioElRef.current) {
      uploadedAudioElRef.current.currentTime = currentTime % (uploadedAudioElRef.current.duration || 10);
      void uploadedAudioElRef.current.play().catch(() => {});
    }
    if (voiceAudioElRef.current) {
      voiceAudioElRef.current.currentTime = currentTime % (voiceAudioElRef.current.duration || 10);
      void voiceAudioElRef.current.play().catch(() => {});
    }

    Object.values(loadedVideosRef.current).forEach((v) => {
      v.playbackRate = speed;
      void v.play().catch(() => {});
    });

    lastTickRef.current = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        return next >= totalDuration ? 0 : next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      hitCutAudio.stop();
      Object.values(loadedVideosRef.current).forEach((v) => v.pause());
    };
  }, [playing, open, totalDuration, musicPreset, bpm, speed]);

  if (!open) return null;

  const activeClip = clips.find((c) => c.id === activeClipId) || clips[0];
  const activeText = texts.find((t) => t.id === selectedTextId) || texts[0];
  const activeSticker = stickers.find((s) => s.id === selectedStickerId) || stickers[0];

  const handleUploadMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    const added: EditorClip[] = [];
    Array.from(files).forEach((file) => {
      const url = URL.createObjectURL(file);
      const isVideo = file.type.startsWith('video/');
      const id = uid('clip');
      added.push({
        id,
        kind: isVideo ? 'video' : 'image',
        src: url,
        label: file.name.slice(0, 18),
        durationSec: isVideo ? 10 : 5,
        trimStart: 0,
        trimEnd: isVideo ? 10 : 5,
      });
    });
    setClips((prev) => [...prev, ...added]);
    setActiveClipId(added[0].id);
    onNotify(`${added.length} media file timeline me add ho gaya.`, 'success');
    e.target.value = '';
  };

  const handleUploadAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setUploadedAudioUrl(url);
    setUploadedAudioName(file.name);
    setMusicPreset('none');
    onNotify(`Audio "${file.name}" attached!`, 'success');
    e.target.value = '';
  };

  const toggleVoiceRecord = async () => {
    if (isRecordingVoice) {
      voiceRecorderRef.current?.stop();
      setIsRecordingVoice(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      voiceChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(voiceChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setVoiceUrl(url);
        stream.getTracks().forEach((t) => t.stop());
        onNotify('Voiceover recorded & attached to timeline!', 'success');
      };
      voiceRecorderRef.current = mr;
      mr.start();
      setIsRecordingVoice(true);
    } catch {
      onNotify('Microphone permission allow karein voiceover record karne ke liye.', 'error');
    }
  };

  const handleSpeak = () => {
    if (!('speechSynthesis' in window)) {
      onNotify('Aapka browser Speech Synthesis support nahi karta.', 'error');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(speakText);
    utter.rate = 0.92;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
    onNotify('Speak audio play ho raha hai!', 'info');
  };

  const handleSplitClip = () => {
    if (!activeClip) return;
    const len = activeClip.trimEnd - activeClip.trimStart;
    if (len < 1.2) {
      onNotify('Split ke liye clip kam se kam 1.2 sec honi chahiye.', 'info');
      return;
    }
    const mid = Number((activeClip.trimStart + len / 2).toFixed(1));
    const first: EditorClip = { ...activeClip, trimEnd: mid };
    const second: EditorClip = {
      ...activeClip,
      id: uid('clip'),
      label: `${activeClip.label} (2)`,
      trimStart: mid,
    };
    const idx = clips.findIndex((c) => c.id === activeClip.id);
    const next = [...clips];
    next.splice(idx, 1, first, second);
    setClips(next);
    setActiveClipId(second.id);
    onNotify('Clip split ho gayi!', 'success');
  };

  const handleAutoAll = () => {
    setFilterId('warm');
    setBrightness(105);
    setContrast(110);
    setSaturation(118);
    setEffectId('particles');
    setOverlayId('arch');
    setTransitionId('fade');
    setBeatSync(true);
    onNotify('Auto All applied — Warm Gold, Particles, Islamic Arch & Fade ready!', 'success');
  };

  const handleRunAI = async () => {
    if (!user.isPro) {
      onRequestProModal();
      return;
    }
    setAiBusy(true);
    setAiOutput('');
    try {
      const res = await api.generateAI(user.id, aiMode, aiPrompt);
      setAiOutput(res.result);
      onNotify('AI output ready! Neeche se canvas par add karein.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'AI request failed', 'error');
    } finally {
      setAiBusy(false);
    }
  };

  const applyAiTextToCanvas = () => {
    const firstLine = aiOutput.split('\n').map((s) => s.replace(/^[-*\d.]+\s*/, '').trim()).filter(Boolean)[0];
    if (!firstLine) return;
    const id = uid('txt');
    setTexts((prev) => [
      ...prev,
      {
        id,
        text: firstLine.slice(0, 48),
        x: 50,
        y: 52,
        size: 32,
        color: '#FFFFFF',
        strokeColor: '#B44B00',
        fontWeight: '700',
        bgPill: true,
      },
    ]);
    setSelectedTextId(id);
    setTab('text');
    onNotify('AI caption canvas par add ho gaya!', 'success');
  };

  // Real HD Video Export using canvas.captureStream() + MediaRecorder
  const handleExport = async (mode: 'save' | 'export') => {
    const canvas = canvasRef.current;
    if (!canvas || exporting) return;
    setExporting(true);
    setExportProgress(5);
    setPlaying(false);

    try {
      const thumbnail = canvas.toDataURL('image/jpeg', 0.72);
      const exportSeconds = Math.min(8, Math.max(3, Math.round(totalDuration)));
      const stream = canvas.captureStream(30);

      if (musicPreset !== 'none') {
        hitCutAudio.start(musicPreset, bpm);
        const audioStream = hitCutAudio.getStream();
        audioStream?.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      }

      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      if (mode === 'export' && typeof MediaRecorder !== 'undefined') {
        const recorder = new MediaRecorder(stream, {
          mimeType: mime,
          videoBitsPerSecond: user.exportQuality === '1080p' ? 4500000 : 2500000,
        });
        const chunks: Blob[] = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };

        const donePromise = new Promise<Blob>((resolve) => {
          recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
        });

        recorder.start();
        const startPerf = performance.now();
        await new Promise<void>((resolve) => {
          const step = () => {
            const elapsed = (performance.now() - startPerf) / 1000;
            const pct = Math.min(96, Math.round((elapsed / exportSeconds) * 100));
            setExportProgress(pct);
            drawFrame(elapsed);
            if (elapsed >= exportSeconds) {
              resolve();
              return;
            }
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });

        recorder.stop();
        hitCutAudio.stop();
        const blob = await donePromise;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${title.replace(/[^a-zA-Z0-9_-]/g, '_') || 'hitcut_hd'}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }

      setExportProgress(100);
      const captionCombined = texts.map((t) => t.text).join(' ');
      const res = await api.saveVideo({
        userId: user.id,
        title,
        caption: captionCombined,
        aspect,
        durationSec: exportSeconds,
        quality: user.exportQuality,
        thumbnail,
        templateId: template?.id,
      });

      onVideoSaved({
        status: res.video.status === 'pending_admin' ? 'pending_admin' : 'approved',
        title: res.video.title,
        coinsAwarded: res.coinsAwarded,
        user: res.user,
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Export failed.', 'error');
    } finally {
      hitCutAudio.stop();
      setExporting(false);
      setExportProgress(0);
    }
  };

  const TABS: Array<{ id: EditorTab; label: string; icon: typeof Type; pro?: boolean }> = [
    { id: 'cut', label: 'Cut & Speed', icon: Scissors },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'sticker', label: 'Sticker', icon: Smile },
    { id: 'filter', label: 'Filter', icon: SlidersHorizontal },
    { id: 'effects', label: 'Effects', icon: Wand2 },
    { id: 'overlay', label: 'Overlay', icon: Layers },
    { id: 'bg', label: 'BG', icon: ImageIcon },
    { id: 'audio', label: 'Audio', icon: Music },
    { id: 'auto', label: 'Auto All', icon: Zap },
    { id: 'pro', label: 'PRO / AI', icon: Crown, pro: true },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#FFFFFF] text-[#161616] flex flex-col">
      {/* Hidden audio elements */}
      {uploadedAudioUrl && <audio ref={uploadedAudioElRef} src={uploadedAudioUrl} loop />}
      {voiceUrl && <audio ref={voiceAudioElRef} src={voiceUrl} loop />}

      {/* Top Studio Bar — White + Orange */}
      <header className="h-14 px-3 sm:px-5 border-b border-[#FF6B00]/15 flex items-center justify-between gap-3 shrink-0 bg-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="w-9 h-9 rounded-xl bg-[#FFF3E8] hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Video title"
            className="bg-[#FFF3E8]/60 border border-[#FF6B00]/20 focus:border-[#FF6B00] focus:bg-white rounded-lg px-2.5 py-1.5 text-sm font-bold text-[#161616] min-w-0 w-36 sm:w-60 truncate"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={aspect}
            onChange={(e) => setAspect(e.target.value as '9:16' | '16:9' | '1:1')}
            aria-label="Aspect ratio"
            className="h-9 px-2.5 rounded-xl bg-[#FFF3E8] border border-[#FF6B00]/25 text-xs font-bold text-[#FF6B00]"
          >
            <option value="9:16" className="text-[#161616]">9:16 Reel</option>
            <option value="16:9" className="text-[#161616]">16:9 HD</option>
            <option value="1:1" className="text-[#161616]">1:1 Post</option>
          </select>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport('save')}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#FFF3E8] border border-[#FF6B00]/30 hover:bg-[#FF6B00]/15 text-[#FF6B00] text-xs font-bold whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            Save FREE
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport('export')}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white text-xs font-bold whitespace-nowrap disabled:opacity-60 shadow-sm shadow-[#FF6B00]/25"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting ? `${exportProgress}%` : 'Export HD FREE'}
          </button>
        </div>
      </header>

      {/* Main Split Studio — Bright White + Soft Orange */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden bg-[#FFF8F2]">
        {/* Preview Stage */}
        <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center p-3 sm:p-5 bg-[#FFF3E8]/70 relative">
          <div
            className={`relative rounded-2xl overflow-hidden shadow-lg shadow-[#FF6B00]/15 border-2 border-[#FF6B00]/25 bg-white flex items-center justify-center ${
              aspect === '9:16'
                ? 'h-[34vh] sm:h-[42vh] lg:h-[64vh] aspect-[9/16]'
                : aspect === '16:9'
                ? 'w-full max-w-[680px] aspect-video'
                : 'h-[34vh] lg:h-[58vh] aspect-square'
            }`}
          >
            <canvas ref={canvasRef} className="w-full h-full object-contain bg-[#FFF3E8]" />
            {exporting && (
              <div className="absolute inset-0 bg-white/90 flex flex-col items-center justify-center p-4 text-center">
                <p className="text-sm font-bold text-[#161616]">Rendering HD Video...</p>
                <div className="w-44 h-2 rounded-full bg-[#FFF3E8] mt-3 overflow-hidden border border-[#FF6B00]/20">
                  <div
                    className="h-full bg-[#FF6B00] transition-all"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
                <p className="text-xs font-mono text-[#FF6B00] font-bold mt-2 tabular-nums">
                  {exportProgress}% · Security check included
                </p>
              </div>
            )}
          </div>

          {/* Playback & Timeline Scrubber */}
          <div className="w-full max-w-2xl mt-3 flex items-center gap-3 bg-white border border-[#FF6B00]/15 rounded-2xl px-3 py-2 shadow-sm">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause' : 'Play'}
              className="w-10 h-10 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white flex items-center justify-center shrink-0"
            >
              {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>
            <span className="text-[11px] font-mono font-bold tabular-nums text-[#FF6B00] w-10">
              {currentTime.toFixed(1)}s
            </span>
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.1}
              value={Math.min(currentTime, totalDuration)}
              onChange={(e) => setCurrentTime(Number(e.target.value))}
              className="flex-1 accent-[#FF6B00]"
            />
            <span className="text-[11px] font-mono font-semibold tabular-nums text-[#161616]/60 w-10 text-right">
              {totalDuration.toFixed(1)}s
            </span>
          </div>

          {/* Mini Clips Strip */}
          <div className="w-full max-w-2xl mt-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {clips.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveClipId(c.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 shrink-0 border transition-colors ${
                  c.id === activeClipId
                    ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                    : 'bg-white border-[#FF6B00]/20 text-[#161616]'
                }`}
              >
                <Film className="w-3 h-3" />
                <span>{idx + 1}. {c.label}</span>
                <span className={`font-mono ${c.id === activeClipId ? 'text-white/85' : 'text-[#FF6B00]'}`}>
                  {(c.trimEnd - c.trimStart).toFixed(1)}s
                </span>
              </button>
            ))}
            <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-white border border-dashed border-[#FF6B00] hover:bg-[#FFF3E8] text-[#FF6B00] text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors">
              <Upload className="w-3 h-3" />
              Add Photo/Video
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleUploadMedia}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Tool Inspector Sidebar / Bottom Drawer — Crisp White */}
        <aside className="lg:w-[390px] bg-white border-t lg:border-t-0 lg:border-l border-[#FF6B00]/15 flex flex-col max-h-[44vh] lg:max-h-none shrink-0">
          {/* Tabs Rail */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-2.5 border-b border-[#FF6B00]/12 bg-[#FFF8F2] shrink-0">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`min-h-[42px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors border ${
                    active
                      ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-sm shadow-[#FF6B00]/20'
                      : t.pro && !user.isPro
                      ? 'bg-[#FFF3E8] border-[#FF6B00]/30 text-[#FF6B00] hover:bg-[#FF6B00]/15'
                      : 'bg-white border-[#FF6B00]/15 text-[#161616] hover:border-[#FF6B00]/50'
                  }`}
                >
                  {t.pro && !user.isPro ? <Lock className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5 text-current" />}
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Active Inspector Panel */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs bg-white text-[#161616]">
            {tab === 'cut' && activeClip && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm text-[#161616]">Cut · Trim · Speed</p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSplitClip}
                      className="px-3 py-1.5 rounded-lg bg-[#FFF3E8] hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white font-bold flex items-center gap-1 transition-colors"
                    >
                      <Scissors className="w-3.5 h-3.5" />
                      Split
                    </button>
                    {clips.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = clips.filter((c) => c.id !== activeClip.id);
                          setClips(next);
                          setActiveClipId(next[0].id);
                        }}
                        className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                        aria-label="Delete clip"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="flex justify-between text-[#161616]/75 font-semibold mb-1">
                    <span>Trim Start</span>
                    <span className="font-mono text-[#FF6B00]">{activeClip.trimStart.toFixed(1)}s</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, activeClip.trimEnd - 0.5)}
                    step={0.1}
                    value={activeClip.trimStart}
                    onChange={(e) =>
                      setClips((prev) =>
                        prev.map((c) => (c.id === activeClip.id ? { ...c, trimStart: Number(e.target.value) } : c))
                      )
                    }
                    className="w-full accent-[#FF6B00]"
                  />
                </div>
                <div>
                  <label className="flex justify-between text-[#161616]/75 font-semibold mb-1">
                    <span>Trim End</span>
                    <span className="font-mono text-[#FF6B00]">{activeClip.trimEnd.toFixed(1)}s</span>
                  </label>
                  <input
                    type="range"
                    min={Math.min(activeClip.durationSec, activeClip.trimStart + 0.5)}
                    max={Math.max(10, activeClip.durationSec)}
                    step={0.1}
                    value={activeClip.trimEnd}
                    onChange={(e) =>
                      setClips((prev) =>
                        prev.map((c) =>
                          c.id === activeClip.id
                            ? { ...c, trimEnd: Number(e.target.value), durationSec: Math.max(c.durationSec, Number(e.target.value)) }
                            : c
                        )
                      )
                    }
                    className="w-full accent-[#FF6B00]"
                  />
                </div>
                <div>
                  <p className="text-[#161616]/75 font-semibold mb-2">Speed</p>
                  <div className="grid grid-cols-6 gap-1.5">
                    {[0.25, 0.5, 1, 1.5, 2, 3].map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        className={`py-2 rounded-lg font-mono font-bold border ${
                          speed === sp
                            ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                            : 'bg-[#FFF3E8] border-[#FF6B00]/15 text-[#161616]'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'text' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm text-[#161616]">Text Layers</p>
                  <button
                    type="button"
                    onClick={() => {
                      const id = uid('txt');
                      setTexts((prev) => [
                        ...prev,
                        {
                          id,
                          text: 'SubhanAllah',
                          x: 50,
                          y: 50,
                          size: 38,
                          color: '#FFFFFF',
                          strokeColor: '#B44B00',
                          fontWeight: '700',
                          bgPill: false,
                        },
                      ]);
                      setSelectedTextId(id);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#e86000] text-white font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Text
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {texts.map((t, i) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTextId(t.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold truncate max-w-[150px] border ${
                        t.id === selectedTextId
                          ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                          : 'bg-[#FFF3E8] border-[#FF6B00]/20 text-[#161616]'
                      }`}
                    >
                      {i + 1}. {t.text}
                    </button>
                  ))}
                </div>

                {activeText && (
                  <div className="space-y-3 bg-[#FFF8F2] border border-[#FF6B00]/15 rounded-2xl p-3">
                    <input
                      type="text"
                      value={activeText.text}
                      onChange={(e) =>
                        setTexts((prev) => prev.map((t) => (t.id === activeText.id ? { ...t, text: e.target.value } : t)))
                      }
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#FF6B00]/25 text-[#161616] font-semibold focus:border-[#FF6B00]"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-semibold text-[#161616]/70">Size ({activeText.size}px)</label>
                        <input
                          type="range"
                          min={16}
                          max={72}
                          value={activeText.size}
                          onChange={(e) =>
                            setTexts((prev) => prev.map((t) => (t.id === activeText.id ? { ...t, size: Number(e.target.value) } : t)))
                          }
                          className="w-full accent-[#FF6B00]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-[#161616]/70">Vertical ({activeText.y}%)</label>
                        <input
                          type="range"
                          min={8}
                          max={92}
                          value={activeText.y}
                          onChange={(e) =>
                            setTexts((prev) => prev.map((t) => (t.id === activeText.id ? { ...t, y: Number(e.target.value) } : t)))
                          }
                          className="w-full accent-[#FF6B00]"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {['#FFFFFF', '#FF9A3C', '#FF6B00', '#FACC15', '#10B981', '#2563EB'].map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() =>
                              setTexts((prev) => prev.map((t) => (t.id === activeText.id ? { ...t, color: col } : t)))
                            }
                            style={{ backgroundColor: col }}
                            className={`w-6 h-6 rounded-full border-2 ${
                              activeText.color === col ? 'border-[#FF6B00] scale-110 shadow-sm' : 'border-[#161616]/15'
                            }`}
                            aria-label={`Color ${col}`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setTexts((prev) => prev.map((t) => (t.id === activeText.id ? { ...t, bgPill: !t.bgPill } : t)))
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          activeText.bgPill
                            ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                            : 'bg-white border-[#FF6B00]/25 text-[#FF6B00]'
                        }`}
                      >
                        Box BG
                      </button>
                      {texts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = texts.filter((t) => t.id !== activeText.id);
                            setTexts(next);
                            setSelectedTextId(next[0].id);
                          }}
                          className="p-1.5 rounded-lg bg-red-50 text-red-600"
                          aria-label="Delete text layer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-[11px] font-semibold text-[#161616]/65 mb-1.5">Islamic Quick Presets</p>
                  <div className="flex flex-wrap gap-1.5">
                    {TEXT_PRESETS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() =>
                          activeText &&
                          setTexts((prev) => prev.map((t) => (t.id === activeText.id ? { ...t, text: p } : t)))
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#FFF3E8] hover:bg-[#FF6B00] text-[#161616] hover:text-white font-semibold text-[11px] transition-colors"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'sticker' && (
              <div className="space-y-3">
                <p className="font-bold text-sm text-[#161616]">Islamic & Studio Stickers</p>
                <div className="grid grid-cols-4 gap-2">
                  {EDITOR_STICKERS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        const id = uid('stk');
                        setStickers((prev) => [...prev, { id, symbol: s.symbol, label: s.label, x: 50, y: 15 + (prev.length % 3) * 14, size: 42 }]);
                        setSelectedStickerId(id);
                      }}
                      className="p-3 rounded-xl bg-[#FFF3E8] hover:bg-[#FF6B00] hover:text-white border border-[#FF6B00]/15 flex flex-col items-center gap-1 transition-colors group"
                    >
                      <span className="text-2xl text-[#FF6B00] group-hover:text-white">{s.symbol}</span>
                      <span className="text-[10px] font-semibold text-[#161616]/75 group-hover:text-white">{s.label}</span>
                    </button>
                  ))}
                </div>
                {activeSticker && (
                  <div className="bg-[#FFF8F2] border border-[#FF6B00]/15 rounded-2xl p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">Selected: {activeSticker.label}</span>
                      <button
                        type="button"
                        onClick={() => setStickers((prev) => prev.filter((s) => s.id !== activeSticker.id))}
                        className="text-red-600 font-semibold hover:underline text-[11px]"
                      >
                        Remove
                      </button>
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-[#161616]/70">X Position ({activeSticker.x}%)</label>
                      <input
                        type="range"
                        min={10}
                        max={90}
                        value={activeSticker.x}
                        onChange={(e) =>
                          setStickers((prev) => prev.map((s) => (s.id === activeSticker.id ? { ...s, x: Number(e.target.value) } : s)))
                        }
                        className="w-full accent-[#FF6B00]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-[#161616]/70">Y Position ({activeSticker.y}%)</label>
                      <input
                        type="range"
                        min={8}
                        max={92}
                        value={activeSticker.y}
                        onChange={(e) =>
                          setStickers((prev) => prev.map((s) => (s.id === activeSticker.id ? { ...s, y: Number(e.target.value) } : s)))
                        }
                        className="w-full accent-[#FF6B00]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-[#161616]/70">Size ({activeSticker.size}px)</label>
                      <input
                        type="range"
                        min={20}
                        max={90}
                        value={activeSticker.size}
                        onChange={(e) =>
                          setStickers((prev) => prev.map((s) => (s.id === activeSticker.id ? { ...s, size: Number(e.target.value) } : s)))
                        }
                        className="w-full accent-[#FF6B00]"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'filter' && (
              <div className="space-y-4">
                <p className="font-bold text-sm text-[#161616]">Color Filters</p>
                <div className="grid grid-cols-4 gap-2">
                  {EDITOR_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterId(f.id)}
                      className={`py-2.5 rounded-xl font-bold text-[11px] border ${
                        filterId === f.id
                          ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                          : 'bg-[#FFF3E8] border-[#FF6B00]/15 text-[#161616]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="space-y-2.5 bg-[#FFF8F2] border border-[#FF6B00]/15 rounded-2xl p-3">
                  <div>
                    <label className="flex justify-between font-semibold text-[#161616]/75"><span>Brightness</span><span className="text-[#FF6B00] font-mono">{brightness}%</span></label>
                    <input type="range" min={60} max={150} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-[#FF6B00]" />
                  </div>
                  <div>
                    <label className="flex justify-between font-semibold text-[#161616]/75"><span>Contrast</span><span className="text-[#FF6B00] font-mono">{contrast}%</span></label>
                    <input type="range" min={60} max={160} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-[#FF6B00]" />
                  </div>
                  <div>
                    <label className="flex justify-between font-semibold text-[#161616]/75"><span>Saturation</span><span className="text-[#FF6B00] font-mono">{saturation}%</span></label>
                    <input type="range" min={0} max={180} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="w-full accent-[#FF6B00]" />
                  </div>
                </div>
              </div>
            )}

            {tab === 'effects' && (
              <div className="space-y-4">
                <div>
                  <p className="font-bold text-sm text-[#161616] mb-2">Visual Effects</p>
                  <div className="grid grid-cols-3 gap-2">
                    {EDITOR_EFFECTS.map((ef) => (
                      <button
                        key={ef.id}
                        type="button"
                        onClick={() => setEffectId(ef.id)}
                        className={`py-2.5 rounded-xl font-bold border ${
                          effectId === ef.id
                            ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                            : 'bg-[#FFF3E8] border-[#FF6B00]/15 text-[#161616]'
                        }`}
                      >
                        {ef.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="font-bold text-sm text-[#161616] mb-2">Transitions</p>
                  <div className="grid grid-cols-3 gap-2">
                    {EDITOR_TRANSITIONS.map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => setTransitionId(tr.id)}
                        className={`py-2.5 rounded-xl font-bold border ${
                          transitionId === tr.id
                            ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                            : 'bg-[#FFF3E8] border-[#FF6B00]/15 text-[#161616]'
                        }`}
                      >
                        {tr.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'overlay' && (
              <div className="space-y-3">
                <p className="font-bold text-sm text-[#161616]">Frames & Overlays</p>
                <div className="grid grid-cols-2 gap-2">
                  {EDITOR_OVERLAYS.map((ov) => (
                    <button
                      key={ov.id}
                      type="button"
                      onClick={() => setOverlayId(ov.id)}
                      className={`py-3 rounded-xl font-bold border ${
                        overlayId === ov.id
                          ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                          : 'bg-[#FFF3E8] border-[#FF6B00]/15 text-[#161616]'
                      }`}
                    >
                      {ov.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'bg' && (
              <div className="space-y-3">
                <p className="font-bold text-sm text-[#161616]">Canvas Background</p>
                <div className="grid grid-cols-3 gap-2">
                  {EDITOR_BACKGROUNDS.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setBgColor(bg.id)}
                      className={`p-3 rounded-xl border-2 text-center bg-white ${
                        bgColor === bg.id ? 'border-[#FF6B00]' : 'border-[#FF6B00]/15'
                      }`}
                    >
                      <span
                        className="block w-full h-7 rounded-lg mb-1.5 border border-[#161616]/10"
                        style={{ backgroundColor: bg.id }}
                      />
                      <span className="font-bold text-[#161616]">{bg.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'audio' && (
              <div className="space-y-4">
                <div>
                  <p className="font-bold text-sm flex items-center gap-1.5 mb-2 text-[#161616]">
                    <Music className="w-4 h-4 text-[#FF6B00]" />
                    Music (Free Built-in + Upload)
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      ['none', 'Silent'],
                      ['naat-soft', 'Soft Naat Tone'],
                      ['jumma-chime', 'Jumma Chime'],
                      ['quran-ambient', 'Quran Ambient'],
                      ['duff-beat', 'Duff Rhythm'],
                    ] as Array<[MusicPresetId, string]>).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setMusicPreset(id)}
                        className={`py-2 px-2.5 rounded-lg font-bold border ${
                          musicPreset === id
                            ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                            : 'bg-[#FFF3E8] border-[#FF6B00]/15 text-[#161616]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <label className="mt-2 w-full cursor-pointer py-2.5 px-3 rounded-xl bg-white border border-dashed border-[#FF6B00] hover:bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center gap-2 font-bold">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadedAudioName || 'Upload MP3 / WAV Audio'}
                    <input type="file" accept="audio/*" onChange={handleUploadAudio} className="hidden" />
                  </label>
                </div>

                <div className="pt-3 border-t border-[#FF6B00]/15">
                  <p className="font-bold text-sm flex items-center gap-1.5 mb-2 text-[#161616]">
                    <Mic className="w-4 h-4 text-[#FF6B00]" />
                    Voice Recorder
                  </p>
                  <button
                    type="button"
                    onClick={() => void toggleVoiceRecord()}
                    className={`w-full py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 ${
                      isRecordingVoice ? 'bg-red-600 text-white' : 'bg-[#FF6B00] hover:bg-[#e86000] text-white'
                    }`}
                  >
                    {isRecordingVoice ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                    {isRecordingVoice ? 'Stop Recording' : 'Record Voiceover'}
                  </button>
                  {voiceUrl && (
                    <audio src={voiceUrl} controls className="w-full mt-2 h-8" />
                  )}
                </div>

                <div className="pt-3 border-t border-[#FF6B00]/15">
                  <p className="font-bold text-sm flex items-center gap-1.5 mb-2 text-[#161616]">
                    <Volume2 className="w-4 h-4 text-[#FF6B00]" />
                    Speak (Text-to-Speech)
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={speakText}
                      onChange={(e) => setSpeakText(e.target.value)}
                      className="flex-1 h-9 px-3 rounded-lg bg-[#FFF8F2] border border-[#FF6B00]/25 text-[#161616]"
                    />
                    <button
                      type="button"
                      onClick={handleSpeak}
                      className="px-3.5 h-9 rounded-lg bg-[#FF6B00] text-white font-bold"
                    >
                      Speak
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#FF6B00]/15 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold flex items-center gap-1.5 text-[#161616]">
                      <Activity className="w-4 h-4 text-[#FF6B00]" />
                      Beat Sync
                    </span>
                    <button
                      type="button"
                      onClick={() => setBeatSync((b) => !b)}
                      className={`px-3 py-1 rounded-lg font-bold border ${
                        beatSync
                          ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                          : 'bg-[#FFF3E8] border-[#FF6B00]/20 text-[#161616]'
                      }`}
                    >
                      {beatSync ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <label className="flex justify-between text-[#161616]/70 font-semibold">
                    <span>Tempo BPM</span>
                    <span className="font-mono text-[#FF6B00]">{bpm}</span>
                  </label>
                  <input type="range" min={60} max={150} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-full accent-[#FF6B00]" />
                </div>
              </div>
            )}

            {tab === 'auto' && (
              <div className="space-y-3 text-center py-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center border border-[#FF6B00]/20">
                  <Zap className="w-7 h-7" />
                </div>
                <p className="font-bold text-base text-[#161616]">Auto All Enhance (FREE)</p>
                <p className="text-[#161616]/65 leading-relaxed">
                  Ek click me Warm Gold filter, Gold Dust particles, Islamic Arch frame, Crossfade transition aur Beat Sync apply karein.
                </p>
                <button
                  type="button"
                  onClick={handleAutoAll}
                  className="w-full py-3 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white font-bold flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  Apply Auto All
                </button>
              </div>
            )}

            {tab === 'pro' && (
              <div className="space-y-4">
                {!user.isPro ? (
                  <div className="rounded-2xl bg-[#FFF3E8] border border-[#FF6B00]/35 p-4 text-center space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FF6B00] text-white flex items-center justify-center">
                      <Lock className="w-6 h-6" />
                    </div>
                    <p className="font-bold text-sm text-[#161616]">PRO Features Locked</p>
                    <p className="text-[#161616]/70 leading-relaxed">
                      Keyframe, Mask, Chroma, Stabilizer, Auto Captions (AI), AI Tools aur AI Video sirf PRO active hone par ON hote hain.
                    </p>
                    <button
                      type="button"
                      onClick={onClaimProWithCoins}
                      className="w-full py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white font-bold"
                    >
                      CLAIM 100 Coin = 1 Day PRO
                    </button>
                    <button
                      type="button"
                      onClick={onRequestProModal}
                      className="w-full py-2.5 rounded-xl bg-white border border-[#FF6B00]/35 hover:bg-[#FF6B00]/10 text-[#FF6B00] font-bold"
                    >
                      Buy PRO Package (JazzCash / EasyPaisa)
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center gap-1.5 text-[#FF6B00] font-bold">
                      <Crown className="w-4 h-4" /> PRO Studio Unlocked
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setProKeyframe((k) => !k)}
                        className={`py-2.5 rounded-xl font-bold border ${
                          proKeyframe ? 'bg-[#FF6B00] border-[#FF6B00] text-white' : 'bg-[#FFF3E8] border-[#FF6B00]/20 text-[#161616]'
                        }`}
                      >
                        Keyframe: {proKeyframe ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setProStabilizer((s) => !s)}
                        className={`py-2.5 rounded-xl font-bold border ${
                          proStabilizer ? 'bg-[#FF6B00] border-[#FF6B00] text-white' : 'bg-[#FFF3E8] border-[#FF6B00]/20 text-[#161616]'
                        }`}
                      >
                        Stabilizer: {proStabilizer ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <div>
                      <p className="text-[#161616]/75 font-semibold mb-1.5">Mask Shape</p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(['none', 'circle', 'arch', 'diamond'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setProMask(m)}
                            className={`py-2 rounded-lg capitalize font-bold border ${
                              proMask === m ? 'bg-[#FF6B00] border-[#FF6B00] text-white' : 'bg-[#FFF3E8] border-[#FF6B00]/20 text-[#161616]'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="flex justify-between font-semibold text-[#161616]/75">
                        <span>Chroma Tint Key</span>
                        <span className="text-[#FF6B00] font-mono">{proChroma}%</span>
                      </label>
                      <input type="range" min={0} max={100} value={proChroma} onChange={(e) => setProChroma(Number(e.target.value))} className="w-full accent-[#FF6B00]" />
                    </div>

                    <div className="pt-3 border-t border-[#FF6B00]/15 space-y-2">
                      <p className="font-bold flex items-center gap-1.5 text-[#161616]">
                        <Sparkles className="w-4 h-4 text-[#FF6B00]" />
                        AI Captions & Video Script
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['captions', 'video_script', 'idea'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setAiMode(m)}
                            className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                              aiMode === m ? 'bg-[#FF6B00] border-[#FF6B00] text-white' : 'bg-[#FFF3E8] border-[#FF6B00]/20 text-[#161616]'
                            }`}
                          >
                            {m === 'captions' ? 'Captions' : m === 'video_script' ? 'AI Video' : 'AI Idea'}
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={2}
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/25 text-[#161616]"
                      />
                      <button
                        type="button"
                        disabled={aiBusy}
                        onClick={() => void handleRunAI()}
                        className="w-full py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white font-bold disabled:opacity-50"
                      >
                        {aiBusy ? 'Generating...' : 'Generate with AI'}
                      </button>
                      {aiOutput && (
                        <div className="rounded-xl bg-[#FFF8F2] border border-[#FF6B00]/20 p-3 space-y-2">
                          <pre className="whitespace-pre-wrap text-[11px] text-[#161616] font-sans">{aiOutput}</pre>
                          <button
                            type="button"
                            onClick={applyAiTextToCanvas}
                            className="px-3 py-1.5 rounded-lg bg-[#FF6B00] text-white font-bold text-[11px]"
                          >
                            Add First Line to Video
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
