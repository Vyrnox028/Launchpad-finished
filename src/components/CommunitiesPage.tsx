import React, { useState } from 'react';
import {
  Heart,
  MessageSquarePlus,
  Pin,
  Send,
  Users,
} from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import { useSound } from '../hooks/useSound';
import { CommunityGroup } from '../types/launchpad';

interface CommunitiesPageProps {
  communities: CommunityGroup[];
  userName: string;
  onToggleJoin: (groupId: string) => void;
  onAddPost: (groupId: string, content: string) => void;
  onToggleLikePost: (groupId: string, postId: string) => void;
}

export const CommunitiesPage: React.FC<CommunitiesPageProps> = ({
  communities,
  userName,
  onToggleJoin,
  onAddPost,
  onToggleLikePost,
}) => {
  const { play } = useSound();
  const [filterJoined, setFilterJoined] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const visible = filterJoined ? communities.filter((c) => c.joined) : communities;

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-[#EC4899]" />
            <span>Verified Builder Communities</span>
          </h1>
          <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            Find hackathon teammates, share portfolio critiques, and coordinate weekend meetups safely.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            play('tick');
            setFilterJoined((v) => !v);
          }}
          className={`min-h-[40px] rounded-xl border px-4 text-xs font-semibold ${
            filterJoined
              ? 'aurora-cta-bg border-transparent text-white'
              : 'border-slate-900/15 dark:border-white/15'
          }`}
        >
          {filterJoined ? 'Showing Joined Only' : 'Show Joined Communities'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visible.map((group) => {
          const cat = CATEGORY_MAP[group.category];
          return (
            <div
              key={group.id}
              className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: cat.accentHex }}
                  >
                    {group.category} · {group.memberCount.toLocaleString()} members
                  </span>
                  <h2 className="mt-1 font-display text-lg font-bold">{group.name}</h2>
                  <p className="mt-1 text-xs opacity-75">{group.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    play(group.joined ? 'chipDeselect' : 'chipSelect');
                    onToggleJoin(group.id);
                  }}
                  className={`min-h-[38px] shrink-0 rounded-xl px-4 text-xs font-semibold transition ${
                    group.joined
                      ? 'border border-[#2DD4BF]/50 bg-[#2DD4BF]/15 text-[#0D9488] dark:text-[#2DD4BF]'
                      : 'aurora-cta-bg text-white'
                  }`}
                >
                  {group.joined ? 'Joined' : 'Join Circle'}
                </button>
              </div>

              {/* Pinned Announcement */}
              <div className="rounded-2xl border border-[#FACC15]/30 bg-[#FACC15]/10 p-3 text-xs flex items-start gap-2">
                <Pin className="w-3.5 h-3.5 text-[#CA8A04] dark:text-[#FACC15] shrink-0 mt-0.5" />
                <span>
                  <strong>Pinned:</strong> {group.pinnedAnnouncement}
                </span>
              </div>

              {/* Feed Posts */}
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {group.posts.map((post) => (
                  <div
                    key={post.id}
                    className="rounded-2xl border border-slate-200/80 bg-slate-900/[0.02] p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold">{post.author}</span>{' '}
                        <span className="opacity-60">· {post.role}</span>
                      </div>
                      <span className="text-[10px] opacity-60">{post.timestampLabel}</span>
                    </div>
                    <p className="mt-1.5 leading-relaxed opacity-90">{post.content}</p>
                    <button
                      type="button"
                      onClick={() => {
                        play('chipSelect');
                        onToggleLikePost(group.id, post.id);
                      }}
                      className={`mt-2 inline-flex items-center gap-1 text-[11px] font-semibold ${
                        post.liked ? 'text-[#EC4899]' : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${post.liked ? 'fill-current' : ''}`} />
                      <span>{post.likes}</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Post Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const text = (drafts[group.id] || '').trim();
                  if (!text) return;
                  play('save');
                  onAddPost(group.id, text);
                  setDrafts((prev) => ({ ...prev, [group.id]: '' }));
                }}
                className="flex gap-2 pt-1"
              >
                <div className="flex-1 flex items-center gap-2 rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-white/5">
                  <MessageSquarePlus className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                  <input
                    type="text"
                    value={drafts[group.id] || ''}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [group.id]: e.target.value }))
                    }
                    placeholder={`Share an update as ${userName}...`}
                    className="w-full min-h-[38px] bg-transparent text-xs focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="aurora-cta-bg min-h-[38px] rounded-xl px-3.5 text-white"
                  aria-label="Post update"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
};
