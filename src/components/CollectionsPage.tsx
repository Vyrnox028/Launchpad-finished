import React, { useMemo, useState } from 'react';
import {
  FolderKanban,
  FolderPlus,
  GripVertical,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ACCENT_SWATCHES } from '../data/themes';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import { CollectionBoard, OpportunityMatch } from '../types/launchpad';

interface CollectionsPageProps {
  boards: CollectionBoard[];
  allMatches: OpportunityMatch[];
  savedIds: string[];
  onCreateBoard: (name: string, description: string, accent: string) => void;
  onDeleteBoard: (boardId: string) => void;
  onAddToBoard: (boardId: string, oppId: string) => void;
  onRemoveFromBoard: (boardId: string, oppId: string) => void;
  onSelectOpportunity: (id: string) => void;
}

export const CollectionsPage: React.FC<CollectionsPageProps> = ({
  boards,
  allMatches,
  savedIds,
  onCreateBoard,
  onDeleteBoard,
  onAddToBoard,
  onRemoveFromBoard,
  onSelectOpportunity,
}) => {
  const { formatDate } = useSettings();
  const { play } = useSound();
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newAccent, setNewAccent] = useState(ACCENT_SWATCHES[0].hex);
  const [dragOppId, setDragOppId] = useState<string | null>(null);
  const [selectedQuickAdd, setSelectedQuickAdd] = useState<Record<string, string>>({});

  const matchMap = useMemo(() => {
    const m = new Map<string, OpportunityMatch>();
    allMatches.forEach((item) => m.set(item.opportunity.id, item));
    return m;
  }, [allMatches]);

  const savedOrTop = useMemo(() => {
    const saved = allMatches.filter((m) => savedIds.includes(m.opportunity.id));
    return saved.length > 0 ? saved : allMatches.slice(0, 6);
  }, [allMatches, savedIds]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    play('save');
    onCreateBoard(newName.trim(), newDesc.trim() || 'Curated opportunities shortlist', newAccent);
    setNewName('');
    setNewDesc('');
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <FolderKanban className="w-6 h-6 text-[#22D3EE]" />
            <span>Curated Collection Boards</span>
          </h1>
          <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            Organize hackathons, weekend skill builders, and internships into custom boards. Drag any saved card below directly into a board!
          </p>
        </div>

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New board name (e.g. Summer Internships)"
            className="sm:col-span-4 min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-xs dark:border-white/15 dark:bg-white/5"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Short description..."
            className="sm:col-span-4 min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-xs dark:border-white/15 dark:bg-white/5"
          />
          <div className="sm:col-span-2 flex items-center gap-1.5">
            {ACCENT_SWATCHES.slice(0, 4).map((sw) => (
              <button
                key={sw.hex}
                type="button"
                onClick={() => setNewAccent(sw.hex)}
                className={`h-6 w-6 rounded-full border-2 ${
                  newAccent === sw.hex ? 'border-white scale-110 ring-2 ring-[#22D3EE]' : 'border-transparent'
                }`}
                style={{ backgroundColor: sw.hex }}
                aria-label={sw.name}
              />
            ))}
          </div>
          <button
            type="submit"
            className="sm:col-span-2 aurora-cta-bg min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Create</span>
          </button>
        </form>
      </div>

      {/* Draggable Quick Dock */}
      <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 dark:border-white/10 dark:bg-slate-900/70">
        <div className="text-xs font-bold mb-2.5 opacity-80">
          Drag onto any board below ({savedIds.length > 0 ? 'Your Saved Items' : 'Top Matches'}):
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {savedOrTop.map((m) => (
            <div
              key={m.opportunity.id}
              draggable
              onDragStart={() => setDragOppId(m.opportunity.id)}
              className="flex items-center gap-2 shrink-0 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-semibold cursor-grab active:cursor-grabbing dark:border-white/15 dark:bg-white/5"
            >
              <GripVertical className="w-3.5 h-3.5 text-[#22D3EE]" />
              <span className="max-w-[180px] truncate">{m.opportunity.title}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Boards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {boards.map((board) => (
          <div
            key={board.id}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (!dragOppId) return;
              play('save');
              onAddToBoard(board.id, dragOppId);
              setDragOppId(null);
            }}
            className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4 transition hover:border-[#22D3EE]/50"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className="mt-1 h-4 w-4 rounded-full shrink-0"
                  style={{ backgroundColor: board.accent }}
                />
                <div>
                  <h2 className="font-display text-lg font-bold">{board.name}</h2>
                  <p className="text-xs opacity-70">{board.description}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  play('delete');
                  onDeleteBoard(board.id);
                }}
                aria-label={`Delete ${board.name}`}
                className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/15"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {board.opportunityIds.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300/80 dark:border-white/15 py-6 text-center text-xs opacity-60">
                  Drag an opportunity here or pick one below
                </div>
              ) : (
                board.opportunityIds.map((oppId) => {
                  const m = matchMap.get(oppId);
                  if (!m) return null;
                  return (
                    <div
                      key={oppId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-900/[0.02] px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.03]"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectOpportunity(oppId)}
                        className="min-w-0 text-left flex-1"
                      >
                        <div className="truncate text-xs font-bold hover:text-[#22D3EE]">
                          {m.opportunity.title}
                        </div>
                        <div className="text-[11px] opacity-65">
                          {m.score}% match · {formatDate(m.opportunity.dateISO)} · {m.opportunity.city}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          play('chipDeselect');
                          onRemoveFromBoard(board.id, oppId);
                        }}
                        className="rounded-full p-1 opacity-60 hover:text-rose-500 hover:opacity-100"
                        aria-label="Remove from board"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Add Select */}
            <div className="flex gap-2 pt-1">
              <select
                value={selectedQuickAdd[board.id] || ''}
                onChange={(e) =>
                  setSelectedQuickAdd((prev) => ({ ...prev, [board.id]: e.target.value }))
                }
                className="flex-1 min-h-[38px] rounded-xl border border-slate-900/15 bg-white px-2.5 text-xs dark:border-white/10 dark:bg-[#0F172E]"
              >
                <option value="">Add opportunity to board...</option>
                {allMatches
                  .filter((m) => !board.opportunityIds.includes(m.opportunity.id))
                  .slice(0, 15)
                  .map((m) => (
                    <option key={m.opportunity.id} value={m.opportunity.id}>
                      {m.opportunity.title} ({m.score}%)
                    </option>
                  ))}
              </select>
              <button
                type="button"
                disabled={!selectedQuickAdd[board.id]}
                onClick={() => {
                  const id = selectedQuickAdd[board.id];
                  if (!id) return;
                  play('save');
                  onAddToBoard(board.id, id);
                  setSelectedQuickAdd((prev) => ({ ...prev, [board.id]: '' }));
                }}
                className="min-h-[38px] rounded-xl bg-[#0284C7] px-3 text-xs font-semibold text-white disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
