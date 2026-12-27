import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Download,
  FilePlus2,
  FolderOpen,
  Highlighter,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Minus,
  Plus,
  Printer,
  Redo2,
  Save,
  Share2,
  Strikethrough,
  Trash2,
  Underline,
  Undo2,
  X,
} from 'lucide-react';

interface WordEditorProps {
  open: boolean;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

interface SavedWordDoc {
  id: string;
  title: string;
  html: string;
  updatedAt: number;
}

const STORAGE_KEY = 'hitcut_word_docs_v1';

const COLOR_SWATCHES = [
  '#161616',
  '#FF6B00',
  '#C2410C',
  '#DC2626',
  '#15803D',
  '#1D4ED8',
  '#7E22CE',
  '#475569',
];

const HIGHLIGHT_SWATCHES = [
  'transparent',
  '#FFF3E8',
  '#FEF08A',
  '#DCFCE7',
  '#DBEAFE',
  '#FCE7F3',
];

const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 36, 42];

const FONT_FAMILIES = [
  { label: 'Sans (Clean)', value: 'Plus Jakarta Sans, Arial, sans-serif' },
  { label: 'Serif (Formal)', value: 'Georgia, Times New Roman, serif' },
  { label: 'Display (Bold)', value: 'Barlow Condensed, Arial, sans-serif' },
  { label: 'Mono (Code)', value: 'JetBrains Mono, monospace' },
];

const DEFAULT_HTML = `<h2>Assalam-o-Alaikum</h2><p>Apna assignment, application, note ya letter yahan likhna shuru karein. Upar toolbar se <b>Bold</b>, <i>Italic</i>, <u>Underline</u>, Font Bada-Chota, Color aur Photo lagayein.</p><p><br></p>`;

function sanitizeDocHtml(rawHtml: string): string {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml || '', 'text/html');
    const forbidden = doc.querySelectorAll('script, iframe, object, embed, link, meta, style, form');
    forbidden.forEach((el) => el.remove());

    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT);
    let node = walker.nextNode();
    while (node) {
      const el = node as HTMLElement;
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith('on')) {
          el.removeAttribute(attr.name);
        } else if (
          (name === 'href' || name === 'src') &&
          (val.startsWith('javascript:') || val.startsWith('vbscript:'))
        ) {
          el.removeAttribute(attr.name);
        } else if (name === 'src' && val.startsWith('data:') && !val.startsWith('data:image/')) {
          el.removeAttribute(attr.name);
        }
      }
      node = walker.nextNode();
    }
    return doc.body.innerHTML;
  } catch {
    return DEFAULT_HTML;
  }
}

function loadSavedDocs(): SavedWordDoc[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (d): d is SavedWordDoc =>
        d && typeof d.id === 'string' && typeof d.title === 'string' && typeof d.html === 'string'
    );
  } catch {
    return [];
  }
}

function persistDocs(docs: SavedWordDoc[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function WordEditor({ open, onClose, onNotify }: WordEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [docs, setDocs] = useState<SavedWordDoc[]>(() => loadSavedDocs());
  const [activeDocId, setActiveDocId] = useState<string>('new');
  const [title, setTitle] = useState('Mera Assignment');
  const [fontSize, setFontSize] = useState<number>(16);
  const [fontFamily, setFontFamily] = useState<string>(FONT_FAMILIES[0].value);
  const [textColor, setTextColor] = useState<string>('#161616');
  const [highlightColor, setHighlightColor] = useState<string>('#FFF3E8');
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [showHighlightMenu, setShowHighlightMenu] = useState(false);
  const [showDocsDrawer, setShowDocsDrawer] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [selectedImg, setSelectedImg] = useState<HTMLImageElement | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);

  const updateStats = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const text = (el.innerText || '').trim();
    setWordCount(text ? text.split(/\s+/).filter(Boolean).length : 0);
  }, []);

  // Initialize editor content when opened
  useEffect(() => {
    if (!open) return;
    const saved = loadSavedDocs();
    setDocs(saved);
    const initial = saved[0];
    if (initial) {
      setActiveDocId(initial.id);
      setTitle(initial.title);
      setLastSavedAt(initial.updatedAt);
      if (editorRef.current) {
        editorRef.current.innerHTML = sanitizeDocHtml(initial.html);
      }
    } else {
      setActiveDocId(`doc-${Date.now()}`);
      setTitle('Mera Assignment');
      setLastSavedAt(null);
      if (editorRef.current) {
        editorRef.current.innerHTML = DEFAULT_HTML;
      }
    }
    setDirty(false);
    setSelectedImg(null);
    setShowColorMenu(false);
    setShowHighlightMenu(false);
    setTimeout(updateStats, 0);
  }, [open, updateStats]);

  // Capture selection so toolbar dropdowns/buttons restore cursor accurately
  const captureSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const runCmd = (command: string, value?: string) => {
    restoreSelection();
    try {
      document.execCommand('styleWithCSS', false, 'true');
    } catch {
      // ignore unsupported
    }
    document.execCommand(command, false, value);
    setDirty(true);
    updateStats();
    captureSelection();
  };

  const applyFontSize = (nextPx: number) => {
    const clamped = Math.min(48, Math.max(10, nextPx));
    setFontSize(clamped);
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    if (!range.collapsed) {
      const span = document.createElement('span');
      span.style.fontSize = `${clamped}px`;
      try {
        range.surroundContents(span);
      } catch {
        // Fallback for multi-element selections
        document.execCommand('fontSize', false, '7');
        const fonts = editorRef.current?.querySelectorAll('font[size="7"]');
        fonts?.forEach((f) => {
          const s = document.createElement('span');
          s.style.fontSize = `${clamped}px`;
          s.innerHTML = f.innerHTML;
          f.replaceWith(s);
        });
      }
      setDirty(true);
      captureSelection();
    } else {
      // Apply size for upcoming typed text using a zero-width space span
      const span = document.createElement('span');
      span.style.fontSize = `${clamped}px`;
      span.appendChild(document.createTextNode('\u200B'));
      range.insertNode(span);
      const nextRange = document.createRange();
      nextRange.setStart(span.firstChild!, 1);
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      savedRangeRef.current = nextRange.cloneRange();
    }
  };

  const applyFontFamily = (family: string) => {
    setFontFamily(family);
    runCmd('fontName', family);
  };

  const applyTextColor = (color: string) => {
    setTextColor(color);
    setShowColorMenu(false);
    runCmd('foreColor', color);
  };

  const applyHighlight = (color: string) => {
    setHighlightColor(color);
    setShowHighlightMenu(false);
    runCmd('hiliteColor', color);
  };

  const handleInsertPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Sirf photo (JPG/PNG/WebP) select karein.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onNotify('Photo size 5MB se kam rakhein.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result || '');
      if (!src.startsWith('data:image/')) return;
      restoreSelection();
      const imgHtml = `<img src="${src}" alt="Assignment photo" style="max-width:100%;width:320px;height:auto;border-radius:12px;margin:12px auto;display:block;border:1px solid rgba(255,107,0,0.2);" /><p><br></p>`;
      document.execCommand('insertHTML', false, imgHtml);
      setDirty(true);
      onNotify('Photo document me add ho gayi!', 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'IMG') {
      setSelectedImg(target as HTMLImageElement);
    } else {
      setSelectedImg(null);
    }
    setShowColorMenu(false);
    setShowHighlightMenu(false);
    captureSelection();
  };

  const resizeSelectedImg = (pct: number) => {
    if (!selectedImg) return;
    selectedImg.style.width = `${pct}%`;
    setDirty(true);
  };

  const removeSelectedImg = () => {
    if (!selectedImg) return;
    selectedImg.remove();
    setSelectedImg(null);
    setDirty(true);
  };

  const handleSave = () => {
    const el = editorRef.current;
    if (!el) return;
    const cleanTitle = title.trim() || 'Mera Assignment';
    const cleanHtml = sanitizeDocHtml(el.innerHTML);
    const now = Date.now();
    const id = activeDocId && activeDocId !== 'new' ? activeDocId : `doc-${now}`;

    const entry: SavedWordDoc = { id, title: cleanTitle, html: cleanHtml, updatedAt: now };
    const nextDocs = [entry, ...docs.filter((d) => d.id !== id)].slice(0, 30);
    setDocs(nextDocs);
    setActiveDocId(id);
    setTitle(cleanTitle);
    setDirty(false);
    setLastSavedAt(now);
    persistDocs(nextDocs);
    onNotify(`"${cleanTitle}" save ho gaya!`, 'success');
  };

  const handleNewDoc = () => {
    const nextId = `doc-${Date.now()}`;
    setActiveDocId(nextId);
    setTitle('Naya Assignment');
    if (editorRef.current) {
      editorRef.current.innerHTML = '<h2>Naya Assignment</h2><p>Yahan likhna shuru karein...</p>';
    }
    setDirty(false);
    setSelectedImg(null);
    setShowDocsDrawer(false);
    setLastSavedAt(null);
    setTimeout(updateStats, 0);
  };

  const handleOpenSavedDoc = (doc: SavedWordDoc) => {
    setActiveDocId(doc.id);
    setTitle(doc.title);
    setLastSavedAt(doc.updatedAt);
    if (editorRef.current) {
      editorRef.current.innerHTML = sanitizeDocHtml(doc.html);
    }
    setDirty(false);
    setSelectedImg(null);
    setShowDocsDrawer(false);
    setTimeout(updateStats, 0);
  };

  const handleDeleteSavedDoc = (id: string) => {
    const next = docs.filter((d) => d.id !== id);
    setDocs(next);
    persistDocs(next);
    onNotify('Saved assignment delete ho gaya.', 'info');
  };

  const buildWordHtmlFile = () => {
    const safeTitle = (title.trim() || 'Assignment').replace(/[<>"]/g, '');
    const bodyHtml = sanitizeDocHtml(editorRef.current?.innerHTML || '');
    return `<!doctype html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <style>
    body { font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #161616; padding: 32px; line-height: 1.65; }
    h1, h2, h3 { color: #FF6B00; }
    img { max-width: 100%; height: auto; border-radius: 8px; }
  </style>
</head>
<body>
  <h1 style="border-bottom:2px solid #FF6B00;padding-bottom:8px;margin-bottom:20px;">${safeTitle}</h1>
  ${bodyHtml}
</body>
</html>`;
  };

  const handleDownloadDoc = () => {
    handleSave();
    const html = buildWordHtmlFile();
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (title.trim() || 'assignment').replace(/[^a-zA-Z0-9_-]+/g, '_');
    a.download = `${slug}.doc`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('MS Word (.doc) file download ho gayi!', 'success');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    const cleanTitle = title.trim() || 'Assignment Banao';
    const plainText = (editorRef.current?.innerText || '').trim();
    const wordHtml = buildWordHtmlFile();

    try {
      const slug = cleanTitle.replace(/[^a-zA-Z0-9_-]+/g, '_');
      const file = new File([wordHtml], `${slug}.doc`, { type: 'application/msword' });
      if (navigator.share) {
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ title: cleanTitle, text: plainText.slice(0, 200), files: [file] });
        } else {
          await navigator.share({ title: cleanTitle, text: `${cleanTitle}\n\n${plainText}` });
        }
        onNotify('Assignment share ho gaya!', 'success');
        return;
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
    }

    try {
      await navigator.clipboard.writeText(`${cleanTitle}\n\n${plainText}`);
      onNotify('Assignment text copy ho gaya! WhatsApp/Email me paste karein.', 'success');
    } catch {
      handleDownloadDoc();
    }
  };

  if (!open) return null;

  return (
    <div className="hc-word-root fixed inset-0 z-[65] bg-[#FFF8F2] text-[#161616] flex flex-col">
      {/* Top White + Orange Title Bar */}
      <header className="hc-word-chrome bg-white border-b border-[#FF6B00]/20 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF6B00] to-[#FF9A3C] text-white font-display font-extrabold text-base flex items-center justify-center shrink-0 shadow-sm">
            W
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF6B00] leading-none">
              Assignment Banao
            </p>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              aria-label="Assignment title"
              placeholder="Assignment title..."
              className="w-full bg-transparent text-sm sm:text-base font-bold text-[#161616] focus:outline-none truncate mt-0.5"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowDocsDrawer((s) => !s)}
            className="min-h-[38px] px-2.5 rounded-xl bg-[#FFF3E8] text-[#FF6B00] hover:bg-[#FF6B00] hover:text-white text-xs font-bold inline-flex items-center gap-1 transition-colors"
            title="Saved Assignments"
          >
            <FolderOpen className="w-4 h-4" />
            <span className="hidden md:inline">Files ({docs.length})</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[38px] px-3 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm transition-colors"
          >
            <Save className="w-4 h-4" />
            <span className="hidden sm:inline">{dirty ? 'Save*' : 'Save'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[38px] px-2.5 rounded-xl bg-white border border-[#FF6B00]/30 text-[#FF6B00] hover:bg-[#FFF3E8] text-xs font-bold inline-flex items-center gap-1 transition-colors"
            title="Print / Save PDF"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden md:inline">Print</span>
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="min-h-[38px] px-2.5 rounded-xl bg-white border border-[#FF6B00]/30 text-[#FF6B00] hover:bg-[#FFF3E8] text-xs font-bold inline-flex items-center gap-1 transition-colors"
            title="Share"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden md:inline">Share</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Assignment Banao"
            className="w-9 h-9 rounded-xl bg-[#FFF3E8] hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* MS Word Style Formatting Ribbon */}
      <div className="hc-word-chrome bg-white border-b border-[#FF6B00]/15 px-2 sm:px-4 py-2 overflow-x-auto no-scrollbar shrink-0">
        <div className="flex items-center gap-1.5 min-w-max">
          {/* New & Download */}
          <button
            type="button"
            onClick={handleNewDoc}
            title="New Assignment"
            className="h-9 px-2.5 rounded-lg bg-[#FFF3E8] text-[#FF6B00] hover:bg-[#ffe4cc] text-xs font-bold inline-flex items-center gap-1"
          >
            <FilePlus2 className="w-4 h-4" />
            <span className="hidden sm:inline">New</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadDoc}
            title="Download .doc"
            className="h-9 px-2.5 rounded-lg bg-[#FFF3E8] text-[#FF6B00] hover:bg-[#ffe4cc] text-xs font-bold inline-flex items-center gap-1"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">.DOC</span>
          </button>

          <span className="w-px h-6 bg-[#FF6B00]/20 mx-0.5" />

          {/* Undo / Redo */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('undo')}
            aria-label="Undo"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('redo')}
            aria-label="Redo"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <span className="w-px h-6 bg-[#FF6B00]/20 mx-0.5" />

          {/* Font Family */}
          <select
            value={fontFamily}
            onMouseDown={captureSelection}
            onChange={(e) => applyFontFamily(e.target.value)}
            aria-label="Font style"
            className="h-9 px-2 rounded-lg bg-[#FFF8F2] border border-[#FF6B00]/25 text-xs font-semibold text-[#161616]"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>

          {/* Font Bada - Chota */}
          <div className="inline-flex items-center rounded-lg border border-[#FF6B00]/25 bg-[#FFF8F2] overflow-hidden">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFontSize(fontSize - 2)}
              aria-label="Font Chota"
              title="Font Chota"
              className="w-8 h-9 hover:bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <select
              value={fontSize}
              onMouseDown={captureSelection}
              onChange={(e) => applyFontSize(Number(e.target.value))}
              aria-label="Font size"
              className="h-9 px-1.5 bg-transparent text-xs font-bold text-[#161616] tabular-nums"
            >
              {FONT_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}px
                </option>
              ))}
            </select>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFontSize(fontSize + 2)}
              aria-label="Font Bada"
              title="Font Bada"
              className="w-8 h-9 hover:bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="w-px h-6 bg-[#FF6B00]/20 mx-0.5" />

          {/* Bold, Italic, Underline, Strike */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('bold')}
            aria-label="Bold"
            title="Bold"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center font-bold"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('italic')}
            aria-label="Italic"
            title="Italic"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('underline')}
            aria-label="Underline"
            title="Underline"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center"
          >
            <Underline className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('strikeThrough')}
            aria-label="Strikethrough"
            title="Strikethrough"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center"
          >
            <Strikethrough className="w-4 h-4" />
          </button>

          <span className="w-px h-6 bg-[#FF6B00]/20 mx-0.5" />

          {/* Text Color */}
          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                captureSelection();
                setShowColorMenu((s) => !s);
                setShowHighlightMenu(false);
              }}
              aria-label="Text color"
              title="Text Color"
              className="h-9 px-2 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex flex-col items-center justify-center"
            >
              <span className="text-xs font-extrabold leading-none">A</span>
              <span
                className="w-4 h-1 rounded-full mt-0.5"
                style={{ backgroundColor: textColor }}
              />
            </button>
            {showColorMenu && (
              <div className="absolute left-0 top-10 z-20 bg-white rounded-2xl border border-[#FF6B00]/20 shadow-xl p-2.5 flex items-center gap-1.5">
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyTextColor(c)}
                    className="w-6 h-6 rounded-full border border-black/15 hover:scale-110 transition-transform"
                    style={{ backgroundColor: c }}
                    aria-label={`Color ${c}`}
                  />
                ))}
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => applyTextColor(e.target.value)}
                  className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                  aria-label="Custom text color"
                />
              </div>
            )}
          </div>

          {/* Highlight Color */}
          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                captureSelection();
                setShowHighlightMenu((s) => !s);
                setShowColorMenu(false);
              }}
              aria-label="Highlight color"
              title="Highlight"
              className="h-9 px-2 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex flex-col items-center justify-center"
            >
              <Highlighter className="w-3.5 h-3.5" />
              <span
                className="w-4 h-1 rounded-full mt-0.5 border border-black/10"
                style={{ backgroundColor: highlightColor }}
              />
            </button>
            {showHighlightMenu && (
              <div className="absolute left-0 top-10 z-20 bg-white rounded-2xl border border-[#FF6B00]/20 shadow-xl p-2.5 flex items-center gap-1.5">
                {HIGHLIGHT_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyHighlight(c)}
                    className="w-6 h-6 rounded-full border border-black/15 hover:scale-110 transition-transform"
                    style={{ backgroundColor: c === 'transparent' ? '#FFFFFF' : c }}
                    title={c === 'transparent' ? 'No highlight' : c}
                    aria-label={`Highlight ${c}`}
                  />
                ))}
              </div>
            )}
          </div>

          <span className="w-px h-6 bg-[#FF6B00]/20 mx-0.5" />

          {/* Alignment */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('justifyLeft')}
            aria-label="Align left"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('justifyCenter')}
            aria-label="Align center"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center"
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('justifyRight')}
            aria-label="Align right"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center"
          >
            <AlignRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('justifyFull')}
            aria-label="Justify"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center"
          >
            <AlignJustify className="w-4 h-4" />
          </button>

          <span className="w-px h-6 bg-[#FF6B00]/20 mx-0.5" />

          {/* Lists */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('insertUnorderedList')}
            aria-label="Bullet list"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCmd('insertOrderedList')}
            aria-label="Numbered list"
            className="w-9 h-9 rounded-lg hover:bg-[#FFF3E8] text-[#161616] flex items-center justify-center"
          >
            <ListOrdered className="w-4 h-4" />
          </button>

          <span className="w-px h-6 bg-[#FF6B00]/20 mx-0.5" />

          {/* Photo lagana */}
          <button
            type="button"
            onMouseDown={captureSelection}
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-3 rounded-lg bg-[#FF6B00] hover:bg-[#e86000] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <ImagePlus className="w-4 h-4" />
            Photo Lagao
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleInsertPhoto}
            className="hidden"
          />
        </div>
      </div>

      {/* Selected Image Resize Bar */}
      {selectedImg && (
        <div className="hc-word-chrome bg-[#FFF3E8] border-b border-[#FF6B00]/25 px-4 py-1.5 flex items-center justify-center gap-2 text-xs shrink-0">
          <span className="font-bold text-[#FF6B00]">Photo Size:</span>
          {[35, 60, 85, 100].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => resizeSelectedImg(pct)}
              className="px-2.5 py-1 rounded-lg bg-white border border-[#FF6B00]/30 font-bold text-[#161616] hover:bg-[#FF6B00] hover:text-white transition-colors"
            >
              {pct}%
            </button>
          ))}
          <button
            type="button"
            onClick={removeSelectedImg}
            className="ml-2 px-2.5 py-1 rounded-lg bg-red-50 text-red-600 font-bold inline-flex items-center gap-1 hover:bg-red-600 hover:text-white transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Remove
          </button>
        </div>
      )}

      {/* Workspace Area */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* Saved Files Drawer */}
        {showDocsDrawer && (
          <aside className="hc-word-chrome w-64 sm:w-72 bg-white border-r border-[#FF6B00]/20 p-3 flex flex-col gap-2 overflow-y-auto shrink-0 z-10">
            <div className="flex items-center justify-between pb-2 border-b border-[#FF6B00]/15">
              <p className="text-xs font-extrabold text-[#FF6B00]">Saved Assignments</p>
              <button
                type="button"
                onClick={() => setShowDocsDrawer(false)}
                className="p-1 rounded-lg hover:bg-[#FFF3E8] text-[#161616]/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleNewDoc}
              className="w-full h-9 rounded-xl bg-[#FF6B00] text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <FilePlus2 className="w-3.5 h-3.5" /> Naya Assignment
            </button>
            {docs.length === 0 ? (
              <p className="text-xs text-[#161616]/50 text-center py-6">
                Abhi koi assignment save nahi hua.
              </p>
            ) : (
              docs.map((d) => (
                <div
                  key={d.id}
                  className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                    d.id === activeDocId
                      ? 'bg-[#FFF3E8] border-[#FF6B00]'
                      : 'bg-white border-black/8 hover:border-[#FF6B00]/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenSavedDoc(d)}
                    className="text-left min-w-0 flex-1"
                  >
                    <p className="font-bold text-[#161616] truncate">{d.title}</p>
                    <p className="text-[10px] text-[#161616]/50">
                      {new Date(d.updatedAt).toLocaleDateString()}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSavedDoc(d.id)}
                    aria-label="Delete assignment"
                    className="p-1 rounded-lg hover:bg-red-50 text-red-500 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </aside>
        )}

        {/* A4 White Document Sheet */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-8 py-5 sm:py-8">
          <div className="hc-word-sheet mx-auto w-full max-w-[820px] min-h-[75vh] bg-white rounded-2xl border border-[#FF6B00]/15 shadow-lg shadow-[#FF6B00]/5 p-6 sm:p-12">
            <div className="border-b-2 border-[#FF6B00] pb-3 mb-5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#161616] leading-tight">
                {title.trim() || 'Mera Assignment'}
              </h1>
            </div>
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={() => {
                setDirty(true);
                updateStats();
                captureSelection();
              }}
              onKeyUp={captureSelection}
              onMouseUp={captureSelection}
              onClick={handleEditorClick}
              spellCheck
              className="hc-word-canvas min-h-[58vh] text-[#161616] text-base leading-relaxed focus:outline-none break-words"
              style={{ fontFamily }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Status Bar */}
      <footer className="hc-word-chrome bg-white border-t border-[#FF6B00]/15 px-4 py-1.5 flex items-center justify-between text-[11px] text-[#161616]/65 shrink-0">
        <span className="font-semibold text-[#FF6B00]">
          {wordCount} words
        </span>
        <span>
          {dirty
            ? 'Unsaved changes'
            : lastSavedAt
            ? `Saved ${new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : 'Ready to write'}
        </span>
      </footer>
    </div>
  );
}
