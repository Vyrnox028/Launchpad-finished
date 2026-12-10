import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  GripVertical,
} from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import { OpportunityMatch, RegistrationRecord } from '../types/launchpad';
import { downloadOpportunityICS, getGoogleCalendarUrl } from '../utils/calendar';

interface CalendarPageProps {
  matches: OpportunityMatch[];
  savedIds: string[];
  registrations: RegistrationRecord[];
  calendarReminders: Record<string, string>;
  onSetReminder: (oppId: string, dateISO: string) => void;
  onSelectOpportunity: (id: string) => void;
}

type CalendarMode = 'month' | 'week' | 'agenda';

export const CalendarPage: React.FC<CalendarPageProps> = ({
  matches,
  savedIds,
  registrations,
  calendarReminders,
  onSetReminder,
  onSelectOpportunity,
}) => {
  const { formatDate } = useSettings();
  const { play } = useSound();
  const [mode, setMode] = useState<CalendarMode>('month');
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [dragOppId, setDragOppId] = useState<string | null>(null);

  const regIds = useMemo(
    () => new Set(registrations.filter((r) => r.status !== 'cancelled').map((r) => r.opportunityId)),
    [registrations]
  );
  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const calendarEvents = useMemo(() => {
    return matches
      .filter(
        (m) =>
          regIds.has(m.opportunity.id) ||
          savedSet.has(m.opportunity.id) ||
          Boolean(calendarReminders[m.opportunity.id])
      )
      .slice(0, 14)
      .map((m) => {
        const effectiveDateISO = calendarReminders[m.opportunity.id] || m.opportunity.dateISO;
        return {
          match: m,
          effectiveDateISO,
          dayKey: effectiveDateISO.slice(0, 10),
          isRegistered: regIds.has(m.opportunity.id),
          isCustomReminder: Boolean(calendarReminders[m.opportunity.id]),
        };
      });
  }, [matches, regIds, savedSet, calendarReminders]);

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();

  const monthDays = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { key: string; dateNum: number | null; iso: string | null }[] = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push({ key: `empty-${i}`, dateNum: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      const iso = dt.toISOString().slice(0, 10);
      cells.push({ key: iso, dateNum: d, iso });
    }
    return cells;
  }, [year, month]);

  const weekDays = useMemo(() => {
    const start = new Date(cursorDate);
    start.setDate(cursorDate.getDate() - cursorDate.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        label: d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
        iso: d.toISOString().slice(0, 10),
      };
    });
  }, [cursorDate]);

  const handleDropOnDay = (dayIso: string) => {
    if (!dragOppId) return;
    play('save');
    onSetReminder(dragOppId, new Date(`${dayIso}T10:00:00`).toISOString());
    setDragOppId(null);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-[#22D3EE]" />
            <span>Launch Calendar & Reminders</span>
          </h1>
          <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            Drag any event card onto a date cell to reschedule your personal reminder date, or export to Google / Apple Calendar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-900/5 p-1 dark:bg-white/5">
            {(['month', 'week', 'agenda'] as CalendarMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  play('tick');
                  setMode(m);
                }}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold capitalize ${
                  mode === m ? 'aurora-cta-bg text-white' : 'opacity-70'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                play('tap');
                setCursorDate(new Date(year, month - 1, 1));
              }}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-900/15 dark:border-white/15"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="min-w-[125px] text-center text-xs font-bold">
              {cursorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              onClick={() => {
                play('tap');
                setCursorDate(new Date(year, month + 1, 1));
              }}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-900/15 dark:border-white/15"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {mode === 'month' && (
        <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-4 dark:border-slate-800/90 dark:bg-slate-900/75">
          <div className="grid grid-cols-7 gap-2 pb-2 text-center text-[11px] font-bold uppercase opacity-60">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {monthDays.map((cell) => {
              const dayEvents = cell.iso
                ? calendarEvents.filter((ev) => ev.dayKey === cell.iso)
                : [];
              return (
                <div
                  key={cell.key}
                  onDragOver={(e) => {
                    if (cell.iso) e.preventDefault();
                  }}
                  onDrop={() => cell.iso && handleDropOnDay(cell.iso)}
                  className={`min-h-[82px] sm:min-h-[104px] rounded-xl border p-1.5 transition ${
                    cell.iso
                      ? 'border-slate-200/80 bg-white/50 dark:border-white/10 dark:bg-white/[0.02] hover:border-[#22D3EE]/50'
                      : 'border-transparent opacity-30'
                  }`}
                >
                  {cell.dateNum && (
                    <div className="text-[11px] font-mono-tabular font-semibold opacity-70 mb-1">
                      {cell.dateNum}
                    </div>
                  )}
                  <div className="space-y-1">
                    {dayEvents.map((ev) => {
                      const cat = CATEGORY_MAP[ev.match.opportunity.category];
                      return (
                        <button
                          key={ev.match.opportunity.id}
                          type="button"
                          draggable
                          onDragStart={() => setDragOppId(ev.match.opportunity.id)}
                          onClick={() => {
                            play('cardOpen');
                            onSelectOpportunity(ev.match.opportunity.id);
                          }}
                          className="w-full flex items-center gap-1 rounded-md px-1.5 py-1 text-left text-[10px] font-semibold text-white truncate shadow-sm cursor-grab active:cursor-grabbing"
                          style={{
                            background: `linear-gradient(135deg, ${cat.gradientFrom}, ${cat.gradientTo})`,
                          }}
                          title="Drag to another day to reschedule reminder"
                        >
                          <GripVertical className="w-2.5 h-2.5 shrink-0 opacity-75" />
                          <span className="truncate">{ev.match.opportunity.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {mode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((wd) => {
            const items = calendarEvents.filter((ev) => ev.dayKey === wd.iso);
            return (
              <div
                key={wd.iso}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnDay(wd.iso)}
                className="glass-surface min-h-[180px] rounded-2xl border border-slate-200/90 bg-white/85 p-3 dark:border-slate-800/90 dark:bg-slate-900/75"
              >
                <div className="text-xs font-bold pb-2 border-b border-slate-200/80 dark:border-white/10">
                  {wd.label}
                </div>
                <div className="mt-2.5 space-y-2">
                  {items.length === 0 ? (
                    <p className="text-[11px] opacity-50">Drop event here</p>
                  ) : (
                    items.map((ev) => (
                      <button
                        key={ev.match.opportunity.id}
                        type="button"
                        draggable
                        onDragStart={() => setDragOppId(ev.match.opportunity.id)}
                        onClick={() => onSelectOpportunity(ev.match.opportunity.id)}
                        className="w-full rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 p-2 text-left text-xs font-semibold"
                      >
                        <div className="line-clamp-2">{ev.match.opportunity.title}</div>
                        <div className="mt-1 text-[10px] opacity-75">{ev.match.opportunity.city}</div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {mode === 'agenda' && (
        <div className="space-y-3">
          {calendarEvents.map((ev) => (
            <div
              key={ev.match.opportunity.id}
              className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-4 dark:border-slate-800/90 dark:bg-slate-900/75 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono-tabular font-bold text-[#22D3EE]">
                    {formatDate(ev.effectiveDateISO)}
                  </span>
                  {ev.isRegistered && (
                    <span className="rounded-full bg-[#2DD4BF]/15 px-2 py-0.5 text-[10px] font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                      RSVP Confirmed
                    </span>
                  )}
                  {ev.isCustomReminder && (
                    <span className="rounded-full bg-[#FACC15]/15 px-2 py-0.5 text-[10px] font-bold text-[#CA8A04] dark:text-[#FACC15]">
                      Reminder Rescheduled
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectOpportunity(ev.match.opportunity.id)}
                  className="mt-1 font-display text-base font-bold hover:text-[#22D3EE] transition text-left"
                >
                  {ev.match.opportunity.title}
                </button>
                <div className="text-xs opacity-70 flex items-center gap-1.5 mt-0.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {ev.match.opportunity.venue} · {ev.match.opportunity.city}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={ev.dayKey}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    play('save');
                    onSetReminder(ev.match.opportunity.id, new Date(`${e.target.value}T10:00:00`).toISOString());
                  }}
                  aria-label="Reschedule reminder date"
                  className="min-h-[38px] rounded-xl border border-slate-900/15 bg-white px-2.5 text-xs dark:border-white/15 dark:bg-white/5"
                />
                <button
                  type="button"
                  onClick={() => {
                    play('save');
                    downloadOpportunityICS(ev.match.opportunity);
                  }}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 px-3 text-xs font-semibold dark:border-white/15"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.ics</span>
                </button>
                <a
                  href={getGoogleCalendarUrl(ev.match.opportunity)}
                  target="_blank"
                  rel="noreferrer"
                  className="aurora-cta-bg min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-white"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Google</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
