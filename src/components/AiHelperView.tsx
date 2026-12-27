import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../lib/api';

interface AiHelperViewProps {
  open: boolean;
  onClose: () => void;
  language: 'Roman Urdu' | 'English';
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

interface HelperMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
}

const STARTERS_URDU = [
  'Computer par ek short assignment likh do',
  'Jumma Mubarak status ke liye 5 pyari lines',
  'Science ka asaan sawal jawab',
  'Application for sick leave likh do',
];

const STARTERS_EN = [
  'Write a short assignment on artificial intelligence',
  '5 clean Jumma Mubarak status captions',
  'Explain photosynthesis in simple words',
  'Write a short sick leave application',
];

const WELCOME_MSG =
  'Assalam-o-Alaikum! Main Meta AI Helper hoon. Assignment, sawal, maloomat, essay ya application — jo chahein poochein!';

export function AiHelperView({ open, onClose, language, onNotify }: AiHelperViewProps) {
  const [messages, setMessages] = useState<HelperMessage[]>([
    { id: 'welcome', role: 'assistant', text: WELCOME_MSG, createdAt: Date.now() },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages, busy]);

  if (!open) return null;

  const starters = language === 'English' ? STARTERS_EN : STARTERS_URDU;

  const handleSend = async (promptOverride?: string) => {
    const text = (promptOverride ?? input).trim();
    if (!text || busy) return;

    const userMsg: HelperMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      createdAt: Date.now(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setBusy(true);

    try {
      const apiHistory = nextHistory
        .filter((m) => m.id !== 'welcome')
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));
      const res = await api.askAiHelper(text, apiHistory);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          createdAt: Date.now(),
        },
      ]);
    } catch (err) {
      const errText =
        err instanceof Error ? err.message : 'AI jawab dene me masla aya. Dobara koshish karein.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: errText,
          createdAt: Date.now(),
        },
      ]);
      onNotify(errText, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
      onNotify('Jawab copy ho gaya!', 'success');
    } catch {
      onNotify('Copy fail hua.', 'error');
    }
  };

  const handleClear = () => {
    setMessages([
      { id: 'welcome', role: 'assistant', text: WELCOME_MSG, createdAt: Date.now() },
    ]);
  };

  return (
    <div className="fixed inset-0 z-[66] bg-[#FFF8F2] text-[#161616] flex flex-col">
      {/* Top White + Orange Header */}
      <header className="bg-white border-b border-[#FF6B00]/20 px-4 py-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF6B00] to-[#FF9A3C] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Bot className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-extrabold text-[#161616] leading-none truncate">
              Meta AI Helper
            </h2>
            <p className="text-[11px] font-semibold text-[#FF6B00] mt-0.5 truncate">
              Assignment · Sawal · Maloomat
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleClear}
            title="Clear Chat"
            aria-label="Clear chat"
            className="w-9 h-9 rounded-xl bg-[#FFF3E8] hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white flex items-center justify-center transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Meta AI Helper"
            className="w-9 h-9 rounded-xl bg-[#FFF3E8] hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 space-y-3">
        <div className="max-w-3xl mx-auto space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap shadow-sm ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-[#FF6B00] to-[#FF9A3C] text-white rounded-br-md font-medium'
                    : 'bg-white border border-[#FF6B00]/20 text-[#161616] rounded-bl-md'
                }`}
              >
                {m.role === 'assistant' && (
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#FF6B00] uppercase tracking-wide">
                      <Sparkles className="w-3 h-3" /> Meta AI Helper
                    </span>
                    {m.id !== 'welcome' && (
                      <button
                        type="button"
                        onClick={() => void handleCopy(m.id, m.text)}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-[#161616]/55 hover:text-[#FF6B00]"
                      >
                        {copiedId === m.id ? (
                          <>
                            <Check className="w-3 h-3 text-[#FF6B00]" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
                {m.text}
              </div>
            </div>
          ))}

          {busy && (
            <div className="flex justify-start">
              <div className="bg-white border border-[#FF6B00]/20 rounded-2xl rounded-bl-md px-4 py-3 text-xs font-bold text-[#FF6B00] flex items-center gap-2 shadow-sm">
                <span className="inline-flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00] animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00] animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00] animate-bounce [animation-delay:240ms]" />
                </span>
                Jawab tayar ho raha hai...
              </div>
            </div>
          )}

          {messages.length === 1 && !busy && (
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {starters.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void handleSend(s)}
                  className="text-left p-3 rounded-2xl bg-white hover:bg-[#FFF3E8] border border-[#FF6B00]/20 text-xs font-semibold text-[#161616] transition-colors cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Bottom Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="bg-white border-t border-[#FF6B00]/20 px-3 sm:px-6 py-3 shrink-0"
      >
        <div className="max-w-3xl mx-auto flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'English'
                ? 'Ask anything — assignment, question, info...'
                : 'Kuch bhi poochein — assignment, sawal, maloomat...'
            }
            className="flex-1 h-12 px-4 rounded-2xl bg-[#FFF8F2] border border-[#FF6B00]/25 text-sm text-[#161616] placeholder:text-[#161616]/45 focus:border-[#FF6B00] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Send message"
            className="h-12 px-5 rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#FF9A3C] hover:from-[#e86000] hover:to-[#ff8c24] disabled:opacity-50 text-white font-bold text-sm inline-flex items-center gap-1.5 shadow-sm shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </form>
    </div>
  );
}
