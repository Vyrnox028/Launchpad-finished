import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Mic, MicOff, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { useSound } from '../hooks/useSound';
import { LanguageCode, OpportunityMatch, UserProfile } from '../types/launchpad';

interface NovaMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  matchedOpportunities?: OpportunityMatch[];
  followUpHint?: string;
  isError?: boolean;
  retryQuery?: string;
}

interface CopilotDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  allMatches: OpportunityMatch[];
  language: LanguageCode;
  onSelectOpportunity: (id: string) => void;
}

const SUGGESTED_PROMPTS_EN = [
  'Something beginner-friendly in tech this weekend',
  'Free design workshops near me',
  'Remote hackathons with prize pools',
  'High-impact volunteering this week',
];

const SUGGESTED_PROMPTS_HI = [
  'इस सप्ताहांत टेक में शुरुआती लोगों के लिए कुछ',
  'मेरे शहर में फ्री डिज़ाइन वर्कशॉप',
  'रिमोट हैकथॉन या इंटर्नशिप दिखाएँ',
];

function buildWelcomeText(language: LanguageCode, _name: string): string {
  return language === 'hi'
    ? `हे, मैं नोवा हूँ। लिफ्टऑफ के लिए तैयार? बताइए आप किस तरह का अवसर खोज रहे हैं—जैसे शहर, विषय या कौशल।`
    : `Hey, I'm Nova. Ready for liftoff? Tell me what you're looking for and I'll find your ideal verified opportunities.`;
}

export const NovaOrb: React.FC<{ isThinking?: boolean; size?: number }> = ({
  isThinking = false,
  size = 40,
}) => {
  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={isThinking ? 'Nova is thinking...' : 'Nova Orb'}
    >
      {/* Outer ambient blur glow */}
      <motion.div
        animate={
          isThinking
            ? { scale: [1, 1.35, 1], opacity: [0.6, 0.95, 0.6] }
            : { scale: [1, 1.1, 1], opacity: [0.4, 0.65, 0.4] }
        }
        transition={{ duration: isThinking ? 1.1 : 2.4, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-0 rounded-full blur-md bg-gradient-to-tr from-[#38BDF8] via-[#818CF8] to-[#EC4899]"
      />

      {/* Rotating chromatic orb shell */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: isThinking ? 4 : 12, repeat: Infinity, ease: 'linear' }}
        className="relative rounded-full overflow-hidden shadow-inner border border-white/40"
        style={{
          width: size,
          height: size,
          background: 'radial-gradient(circle at 32% 28%, #FFFFFF 0%, #38BDF8 30%, #6366F1 65%, #0F172A 100%)',
        }}
      >
        {/* Specular curved glint */}
        <div className="absolute top-1 left-2 w-3 h-2 rounded-full bg-white/70 blur-[0.5px] transform -rotate-12" />
        {/* Secondary inner ring pulse */}
        <motion.div
          animate={
            isThinking
              ? { scale: [0.8, 1.15, 0.8], opacity: [0.3, 0.8, 0.3] }
              : { scale: [0.9, 1.05, 0.9], opacity: [0.2, 0.5, 0.2] }
          }
          transition={{ duration: isThinking ? 0.9 : 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-1.5 rounded-full border border-cyan-300/60"
        />
      </motion.div>

      {/* Center spark point */}
      <motion.div
        animate={isThinking ? { scale: [0.8, 1.4, 0.8] } : { scale: [0.9, 1.1, 0.9] }}
        transition={{ duration: isThinking ? 0.7 : 1.8, repeat: Infinity }}
        className="absolute w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#38BDF8]"
      />
    </div>
  );
};

export const CopilotDrawer: React.FC<CopilotDrawerProps> = ({
  open,
  onClose,
  profile,
  allMatches,
  language,
  onSelectOpportunity,
}) => {
  const { play } = useSound();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<NovaMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: buildWelcomeText(language, profile.name),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Keep welcome bubble aligned with language / profile updates
  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome' ? { ...m, text: buildWelcomeText(language, profile.name) } : m
      )
    );
  }, [language, profile.name]);

  // Auto-scroll to newest message or spinner
  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, loading, open]);

  if (!open) return null;

  const handleResetChat = () => {
    if (loading) return;
    play('whoosh');
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: buildWelcomeText(language, profile.name),
      },
    ]);
  };

  const handleVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please type your query.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = language === 'hi' ? 'hi-IN' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        play('tap');
        setListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setInput(transcript);
          sendQuery(transcript);
        }
      };

      recognition.onerror = () => {
        play('error');
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const sendQuery = async (queryText: string, isRetry = false) => {
    const trimmed = queryText.trim();
    if (!trimmed || loading) return;

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    if (!isRetry) {
      play('tap');
      const userMsg: NovaMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
    } else {
      play('tap');
      setMessages((prev) => prev.filter((m) => !m.isError));
    }

    setLoading(true);

    try {
      const compactCatalog = allMatches.map((m) => ({
        id: m.opportunity.id,
        title: m.opportunity.title,
        category: m.opportunity.category,
        eventType: m.opportunity.eventType,
        city: m.opportunity.city,
        mode: m.opportunity.mode,
        isFree: m.opportunity.isFree,
        dateISO: m.opportunity.dateISO,
        deadlineISO: m.opportunity.deadlineISO,
        requiredSkills: m.opportunity.requiredSkills,
        beginnerFriendly: m.opportunity.beginnerFriendly,
        summary: m.opportunity.summary,
      }));

      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed,
          language,
          history: historyPayload,
          userContext: {
            city: profile.city,
            interests: profile.interests,
            skills: profile.skills,
            preferredMode: profile.preferences.mode,
          },
          opportunities: compactCatalog,
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        matchedIds?: string[];
        followUpHint?: string;
        error?: string;
      };

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: data.error || 'NOVA could not complete liftoff right now.',
            isError: true,
            retryQuery: trimmed,
          },
        ]);
        play('error');
        return;
      }

      const matchedOpps = (data.matchedIds || [])
        .map((id) => allMatches.find((m) => m.opportunity.id === id))
        .filter((m): m is OpportunityMatch => Boolean(m));

      play('notification');
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || "Here's what I charted for you:",
          matchedOpportunities: matchedOpps,
          followUpHint: data.followUpHint,
        },
      ]);
    } catch {
      play('error');
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'Network error reaching NOVA. Check your connection.',
          isError: true,
          retryQuery: trimmed,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const prompts = language === 'hi' ? SUGGESTED_PROMPTS_HI : SUGGESTED_PROMPTS_EN;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-end bg-black/60 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="NOVA AI Opportunity Assistant"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="flex h-[88vh] sm:h-[660px] w-full sm:max-w-md flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-slate-200/80 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-slate-800/90 dark:bg-[#070B14]/95"
      >
        {/* NOVA Header with Glowing Orb Avatar */}
        <div className="aurora-cta-bg relative flex items-center justify-between px-5 py-4 text-white overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-900/40 via-sky-900/30 to-purple-900/40 pointer-events-none" />

          <div className="relative z-10 flex items-center gap-3">
            <NovaOrb isThinking={loading} size={38} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold tracking-tight leading-none text-white">
                  NOVA
                </h2>
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-mono-tabular font-extrabold uppercase tracking-wider text-cyan-200">
                  AI 3.0
                </span>
              </div>
              <p className="mt-1 text-[11px] text-white/80 font-medium">
                Autonomous Opportunity Navigator
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-1.5">
            {messages.length > 1 && (
              <button
                type="button"
                onClick={handleResetChat}
                disabled={loading}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full bg-black/25 text-white/90 hover:bg-black/40 disabled:opacity-40 transition"
                aria-label="Clear conversation"
                title="New conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-full bg-black/25 text-white/90 hover:bg-black/40 transition"
              aria-label="Close NOVA"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-start gap-2 max-w-[88%]">
                {msg.role === 'assistant' && (
                  <div className="mt-0.5">
                    <NovaOrb isThinking={false} size={22} />
                  </div>
                )}
                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'aurora-cta-bg text-white shadow-sm'
                      : msg.isError
                      ? 'border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                      : 'border border-slate-200/90 bg-white/95 text-[#0F172A] dark:border-slate-800/90 dark:bg-slate-900/80 dark:text-[#F8FAFC]'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.isError && msg.retryQuery && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => sendQuery(msg.retryQuery!, true)}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{language === 'hi' ? 'पुनः प्रयास करें' : 'Retry'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Tappable matched opportunity cards inside chat */}
              {msg.matchedOpportunities && msg.matchedOpportunities.length > 0 && (
                <div className="mt-2.5 w-full space-y-2 pl-7">
                  {msg.matchedOpportunities.map((m) => (
                    <button
                      key={m.opportunity.id}
                      type="button"
                      onClick={() => {
                        play('cardOpen');
                        onClose();
                        onSelectOpportunity(m.opportunity.id);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/95 p-3 text-left transition hover:border-[#22D3EE] dark:border-slate-800/90 dark:bg-slate-900/75"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                          {m.opportunity.category} · {m.opportunity.city} · {m.score}% match
                        </div>
                        <div className="mt-0.5 truncate font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {m.opportunity.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-900/65 dark:text-[#94A3B8]">
                          {m.opportunity.priceLabel} · {m.opportunity.mode}
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 shrink-0 text-[#2DD4BF]" />
                    </button>
                  ))}
                </div>
              )}

              {msg.followUpHint && (
                <button
                  type="button"
                  onClick={() => sendQuery(msg.followUpHint!)}
                  className="mt-2 ml-7 rounded-xl border border-slate-200/90 bg-white/80 px-3 py-1.5 text-xs font-medium text-[#7C3AED] hover:border-[#22D3EE] dark:border-slate-800/90 dark:bg-white/5 dark:text-[#22D3EE] transition"
                >
                  {msg.followUpHint}
                </button>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3 text-xs text-slate-900/70 dark:text-[#94A3B8] pl-1">
              <NovaOrb isThinking={true} size={24} />
              <span className="font-medium animate-pulse">
                {language === 'hi' ? 'नोवा विश्लेषण कर रहा है...' : 'Nova is calculating optimal trajectories...'}
              </span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompts Strip */}
        <div className="border-t border-slate-200/90 px-4 pt-2.5 pb-1 dark:border-slate-800/90 bg-slate-50/50 dark:bg-black/20">
          <div className="flex gap-2 overflow-x-auto pb-1.5">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendQuery(p)}
                className="shrink-0 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:border-[#7C3AED] dark:border-slate-800/90 dark:bg-white/5 dark:text-[#94A3B8] whitespace-nowrap transition"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar with Voice Support */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery(input);
          }}
          className="flex items-center gap-2 p-3.5 pt-2 border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#070B14]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'hi'
                ? 'नोवा से पूछें... जैसे हैकथॉन या वर्कशॉप'
                : 'Ask Nova anything e.g. remote AI hackathons...'
            }
            className="min-h-[44px] flex-1 rounded-xl border border-slate-900/15 bg-white/90 px-3.5 text-sm text-[#0F172A] focus:border-[#0EA5E9] focus:outline-none dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
          />

          <button
            type="button"
            onClick={handleVoiceInput}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border transition ${
              listening
                ? 'border-rose-500 bg-rose-500/10 text-rose-500 animate-pulse'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
            }`}
            aria-label="Voice search with Nova"
            title="Voice search"
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="aurora-cta-bg min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-white disabled:opacity-40 transition shadow-md shadow-[#0EA5E9]/20"
            aria-label="Send message to Nova"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export const NovaDrawer = CopilotDrawer;
