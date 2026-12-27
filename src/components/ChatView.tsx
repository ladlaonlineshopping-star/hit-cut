import { useEffect, useRef, useState } from 'react';
import { Lock, RefreshCw, Send, ShieldCheck, Users } from 'lucide-react';
import { api } from '../lib/api';
import type { ChatChannel, ChatMessage, UserProfile } from '../types';

interface ChatViewProps {
  user: UserProfile;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const CHANNELS: Array<{ id: ChatChannel; label: string; desc: string; isPrivate: boolean }> = [
  { id: 'admin_private', label: 'Admin Private', desc: 'Private support with Admin', isPrivate: true },
  { id: 'community', label: 'Community Public', desc: 'Public creator chat', isPrivate: false },
  { id: 'requirement', label: 'Requirement Private', desc: 'Custom video requests', isPrivate: true },
  { id: 'group', label: 'Group Chat', desc: 'Editors & templates group', isPrivate: false },
];

export function ChatView({ user, onNotify }: ChatViewProps) {
  const [channel, setChannel] = useState<ChatChannel>('admin_private');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadChannel = async (ch: ChatChannel) => {
    setLoading(true);
    try {
      const res = await api.getMessages(ch, user.id);
      setMessages(res.messages);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Chat load nahi ho saka', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadChannel(channel);
  }, [channel, user.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (textToSend?: string) => {
    const clean = (textToSend ?? draft).trim();
    if (!clean) return;
    setSending(true);
    try {
      const res = await api.sendMessage(channel, user.id, clean);
      setMessages((prev) => [...prev, res.message]);
      if (!textToSend) setDraft('');
      if (channel === 'admin_private' || channel === 'requirement') {
        onNotify('Message sent! Admin ko notification bhej di gayi hai.', 'success');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Message send fail hua', 'error');
    } finally {
      setSending(false);
    }
  };

  const activeMeta = CHANNELS.find((c) => c.id === channel)!;

  return (
    <div className="space-y-4 animate-hc-fade-in">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#FF6B00]">In-App Messaging</p>
          <h2 className="font-display text-3xl font-extrabold text-[#161616]">
            HIT CUT Chat
          </h2>
        </div>
        <button
          type="button"
          onClick={() => void loadChannel(channel)}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-black/8 text-xs font-semibold text-[#161616] hover:border-[#FF6B00]/50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* 4 Channels */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {CHANNELS.map((ch) => {
          const active = ch.id === channel;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => setChannel(ch.id)}
              className={`p-3 rounded-2xl border text-left transition-all min-h-[64px] ${
                active
                  ? 'bg-[#111318] border-[#111318] text-white'
                  : 'bg-white border-black/6 text-[#161616] hover:border-[#FF6B00]/45'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs font-bold truncate">{ch.label}</p>
                {ch.isPrivate ? (
                  <Lock className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FF9A3C]' : 'text-[#FF6B00]'}`} />
                ) : (
                  <Users className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FF9A3C]' : 'text-[#161616]/45'}`} />
                )}
              </div>
              <p className={`text-[11px] mt-1 truncate ${active ? 'text-white/70' : 'text-[#161616]/55'}`}>
                {ch.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Message Panel */}
      <div className="bg-white rounded-3xl border border-black/6 overflow-hidden flex flex-col h-[460px]">
        <div className="px-4 py-3 border-b border-black/6 flex items-center justify-between gap-2 bg-[#FAFAFB]">
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#161616] truncate">{activeMeta.label}</p>
            <p className="text-[11px] text-[#161616]/55 flex items-center gap-1">
              {activeMeta.isPrivate ? (
                <>
                  <ShieldCheck className="w-3 h-3 text-[#FF6B00]" />
                  Private thread · Admin number hidden
                </>
              ) : (
                'Public room · Keep content respectful'
              )}
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#161616]/50 shrink-0">{user.id}</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F6F8]/50">
          {loading && messages.length === 0 ? (
            <p className="text-xs text-[#161616]/50 text-center py-8">Loading messages...</p>
          ) : messages.length === 0 ? (
            <p className="text-xs text-[#161616]/50 text-center py-8">
              Abhi koi message nahi hai. Pehla message bhejein!
            </p>
          ) : (
            messages.map((m) => {
              const mine = !m.isAdmin && m.userId === user.id;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 mb-1 text-[10px] font-semibold text-[#161616]/50">
                    <span>{m.isAdmin ? 'HIT CUT Admin' : m.senderName}</span>
                    <span>·</span>
                    <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      mine
                        ? 'bg-[#FF6B00] text-white rounded-br-md'
                        : m.isAdmin
                        ? 'bg-[#111318] text-white rounded-bl-md'
                        : 'bg-white border border-black/8 text-[#161616] rounded-bl-md'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Prompts */}
        <div className="px-4 py-2 border-t border-black/6 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-white">
          {[
            'Mujhe Jumma Mubarak video chahiye',
            'PRO package confirm kaise hota hai?',
            'Assalam-o-Alaikum!',
          ].map((quick) => (
            <button
              key={quick}
              type="button"
              onClick={() => void handleSend(quick)}
              className="whitespace-nowrap shrink-0 px-3 py-1 rounded-lg bg-[#FFF3E8] text-[#FF6B00] text-[11px] font-semibold hover:bg-[#FF6B00] hover:text-white transition-colors"
            >
              {quick}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-3 border-t border-black/6 bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Write in ${activeMeta.label}...`}
            className="flex-1 h-11 px-3.5 rounded-xl bg-[#F5F6F8] border border-transparent focus:border-[#FF6B00] focus:bg-white text-sm text-[#161616] transition-all"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Send message"
            className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] disabled:opacity-45 text-white font-bold inline-flex items-center justify-center gap-1.5 text-xs transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
