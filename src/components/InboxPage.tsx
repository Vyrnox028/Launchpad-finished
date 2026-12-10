import React, { useState } from 'react';
import { Inbox, Send } from 'lucide-react';
import { useSound } from '../hooks/useSound';
import { InboxThread } from '../types/launchpad';

interface InboxPageProps {
  threads: InboxThread[];
  onSendMessage: (threadId: string, text: string) => void;
  onMarkThreadRead: (threadId: string) => void;
}

export const InboxPage: React.FC<InboxPageProps> = ({
  threads,
  onSendMessage,
  onMarkThreadRead,
}) => {
  const { play } = useSound();
  const [selectedId, setSelectedId] = useState<string>(threads[0]?.id || '');
  const [draft, setDraft] = useState('');
  const [typingThreadId, setTypingThreadId] = useState<string | null>(null);

  const activeThread = threads.find((t) => t.id === selectedId) || threads[0] || null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim()) return;
    play('tap');
    onSendMessage(activeThread.id, draft.trim());
    setDraft('');
    setTypingThreadId(activeThread.id);
    window.setTimeout(() => {
      setTypingThreadId((curr) => (curr === activeThread.id ? null : curr));
    }, 1150);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Inbox className="w-6 h-6 text-[#22D3EE]" />
          <span>Organiser Inbox & Direct Messages</span>
        </h1>
        <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
          Ask verified hosts about team matching, accessibility accommodations, or beginner tracks—without exposing your phone number.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[460px]">
        {/* Thread List */}
        <aside className="lg:col-span-4 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-3 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-2">
          {threads.map((th) => {
            const active = activeThread?.id === th.id;
            const lastMsg = th.messages[th.messages.length - 1];
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => {
                  play('tap');
                  setSelectedId(th.id);
                  onMarkThreadRead(th.id);
                }}
                className={`w-full rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-[#22D3EE] bg-[#22D3EE]/10'
                    : 'border-slate-200/80 bg-white/40 dark:border-white/10 dark:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="truncate">{th.organiserName}</span>
                  {th.unreadCount > 0 && (
                    <span className="rounded-full bg-[#0EA5E9] px-1.5 py-0.5 text-[10px] text-white">
                      {th.unreadCount}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 truncate text-[11px] font-semibold text-[#22D3EE]">
                  {th.opportunityTitle}
                </div>
                {lastMsg && (
                  <p className="mt-1 truncate text-[11px] opacity-65">{lastMsg.text}</p>
                )}
              </button>
            );
          })}
        </aside>

        {/* Active Chat Panel */}
        <section className="lg:col-span-8 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/75 flex flex-col justify-between">
          {!activeThread ? (
            <div className="py-16 text-center text-xs opacity-65">Select a conversation</div>
          ) : (
            <>
              <div className="border-b border-slate-200/80 pb-3 dark:border-white/10">
                <div className="font-display text-base font-bold">{activeThread.organiserName}</div>
                <div className="text-xs opacity-70">{activeThread.opportunityTitle}</div>
              </div>

              <div className="flex-1 space-y-3 py-4 max-h-[340px] overflow-y-auto">
                {activeThread.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                        m.sender === 'user'
                          ? 'aurora-cta-bg text-white'
                          : 'border border-slate-200/80 bg-slate-900/[0.04] dark:border-white/10 dark:bg-white/[0.06]'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
                {typingThreadId === activeThread.id && (
                  <div className="text-[11px] italic opacity-65">
                    {activeThread.organiserName} is typing...
                  </div>
                )}
              </div>

              <form onSubmit={handleSend} className="flex gap-2 pt-2 border-t border-slate-200/80 dark:border-white/10">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message to the organiser..."
                  className="flex-1 min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3.5 text-xs dark:border-white/15 dark:bg-white/5"
                />
                <button
                  type="submit"
                  className="aurora-cta-bg min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
