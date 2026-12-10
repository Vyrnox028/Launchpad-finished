import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  MapPin,
  MessageSquare,
  Search,
  Star,
  UserPlus,
} from 'lucide-react';
import { useSound } from '../hooks/useSound';
import { Opportunity, OrganiserInfo } from '../types/launchpad';

interface OrganisersDirectoryPageProps {
  opportunities: Opportunity[];
  followedOrganiserIds: string[];
  onToggleFollow: (organiserId: string) => void;
  onMessageOrganiser: (organiser: OrganiserInfo, oppTitle: string) => void;
  onSelectOpportunity: (id: string) => void;
}

export const OrganisersDirectoryPage: React.FC<OrganisersDirectoryPageProps> = ({
  opportunities,
  followedOrganiserIds,
  onToggleFollow,
  onMessageOrganiser,
  onSelectOpportunity,
}) => {
  const { play } = useSound();
  const [query, setQuery] = useState('');

  const organisers = useMemo(() => {
    const map = new Map<
      string,
      { info: OrganiserInfo; activeOpps: Opportunity[] }
    >();
    opportunities.forEach((o) => {
      const existing = map.get(o.organiser.id);
      if (existing) {
        existing.activeOpps.push(o);
      } else {
        map.set(o.organiser.id, { info: o.organiser, activeOpps: [o] });
      }
    });
    const list = Array.from(map.values());
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (entry) =>
        entry.info.name.toLowerCase().includes(q) ||
        entry.info.city.toLowerCase().includes(q) ||
        entry.info.bio.toLowerCase().includes(q)
    );
  }, [opportunities, query]);

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Building2 className="w-6 h-6 text-[#2DD4BF]" />
            <span>Verified Organisers Directory</span>
          </h1>
          <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            Follow trusted collectives, labs, and community hosts to get alerted when they drop new sessions.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-white/5 w-full sm:w-72">
          <Search className="w-4 h-4 text-[#22D3EE]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter organisers or city..."
            className="w-full min-h-[40px] bg-transparent text-xs focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {organisers.map(({ info, activeOpps }) => {
          const following = followedOrganiserIds.includes(info.id);
          return (
            <div
              key={info.id}
              className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display text-lg font-bold">{info.name}</h2>
                      {info.verified && <BadgeCheck className="w-4 h-4 text-[#2DD4BF]" />}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs opacity-75">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {info.city}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#FACC15] font-semibold">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {info.rating.toFixed(1)}
                      </span>
                      <span>{info.pastEventsCount} hosted events</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      play(following ? 'chipDeselect' : 'chipSelect');
                      onToggleFollow(info.id);
                    }}
                    className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition ${
                      following
                        ? 'border border-[#2DD4BF]/50 bg-[#2DD4BF]/15 text-[#0D9488] dark:text-[#2DD4BF]'
                        : 'aurora-cta-bg text-white'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{following ? 'Following' : 'Follow'}</span>
                  </button>
                </div>

                <p className="text-xs leading-relaxed opacity-85">{info.bio}</p>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider opacity-60 mb-1.5">
                    Active Opportunities ({activeOpps.length})
                  </div>
                  <div className="space-y-1.5">
                    {activeOpps.slice(0, 3).map((opp) => (
                      <button
                        key={opp.id}
                        type="button"
                        onClick={() => onSelectOpportunity(opp.id)}
                        className="w-full rounded-xl border border-slate-200/80 bg-slate-900/[0.02] px-3 py-2 text-left text-xs font-semibold hover:border-[#22D3EE] dark:border-white/10 dark:bg-white/[0.03]"
                      >
                        {opp.title} · <span className="opacity-65">{opp.priceLabel}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  play('tap');
                  onMessageOrganiser(info, activeOpps[0]?.title || 'General Inquiry');
                }}
                className="min-h-[40px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-900/15 bg-white text-xs font-semibold hover:border-[#22D3EE] dark:border-white/15 dark:bg-white/5"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#22D3EE]" />
                <span>Message Organiser</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
