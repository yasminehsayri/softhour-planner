import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CornerDownRight,
  Layers,
  Mountain,
  Plane,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Goal, TripPostcard } from '../types';
import { computeGoalTreeProgress, computeNodeStats, type MilestoneNode } from '../utils/domain';

interface GoalsViewProps {
  goals: Goal[];
  trips: TripPostcard[];
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
  onAddMilestone: (goalId: string, text: string, parentId?: string | null) => void;
  onDeleteMilestone: (goalId: string, milestoneId: string) => void;
  onOpenAddGoal: () => void;
  onTogglePackingItem: (tripId: string, itemId: string) => void;
  onAddPackingItem: (tripId: string, text: string) => void;
  onAddTrip: (trip: Omit<TripPostcard, 'id'>) => void;
}

const PostcardArt: React.FC<{ theme: TripPostcard['artTheme'] }> = ({ theme }) => {
  if (theme === 'udaipur') {
    return (
      <svg viewBox="0 0 280 140" className="w-full h-full">
        <defs>
          <linearGradient id="udaipurSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F5B8B8" />
            <stop offset="60%" stopColor="#FAD7B9" />
            <stop offset="100%" stopColor="#FCE7CE" />
          </linearGradient>
        </defs>
        <rect width="280" height="140" fill="url(#udaipurSky)" />
        <circle cx="218" cy="42" r="20" fill="#FFF2C6" />
        <path
          d="M20 112 L20 84 L48 84 L48 70 Q62 54 76 70 L76 84 L112 84 L112 62 Q138 38 164 62 L164 84 L204 84 L204 72 Q218 58 232 72 L232 84 L260 84 L260 112 Z"
          fill="#C97485"
        />
        <rect y="110" width="280" height="30" fill="#8D82A8" opacity="0.82" />
        <ellipse cx="138" cy="122" rx="48" ry="3.5" fill="#FBE2C6" opacity="0.55" />
      </svg>
    );
  }
  if (theme === 'lisbon') {
    return (
      <svg viewBox="0 0 280 140" className="w-full h-full">
        <rect width="280" height="140" fill="#C6DFEE" />
        <rect x="16" y="42" width="66" height="82" fill="#E8B494" />
        <polygon points="12,44 49,22 86,44" fill="#C26450" />
        <rect x="86" y="30" width="76" height="94" fill="#F4D7B6" />
        <polygon points="82,32 124,12 166,32" fill="#B55542" />
        <rect x="168" y="48" width="96" height="76" fill="#DD9C84" />
        <rect y="112" width="280" height="28" fill="#A99C92" />
        <rect x="92" y="84" width="94" height="38" rx="7" fill="#E7BD49" />
        <rect x="102" y="90" width="20" height="12" rx="2" fill="#FAF5EC" />
        <rect x="128" y="90" width="22" height="12" rx="2" fill="#FAF5EC" />
        <rect x="156" y="90" width="20" height="12" rx="2" fill="#FAF5EC" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 280 140" className="w-full h-full">
      <defs>
        <linearGradient id="goaSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EC978C" />
          <stop offset="58%" stopColor="#F9C997" />
          <stop offset="100%" stopColor="#FDE2B8" />
        </linearGradient>
      </defs>
      <rect width="280" height="100" fill="url(#goaSky)" />
      <circle cx="144" cy="78" r="24" fill="#FFF2C6" />
      <rect y="94" width="280" height="46" fill="#6F8AA6" />
      <ellipse cx="144" cy="106" rx="44" ry="4" fill="#FDE0AE" opacity="0.65" />
      <path d="M0 124 Q85 112 175 128 L280 124 L280 140 L0 140 Z" fill="#DFB68A" />
      <path d="M44 134 Q52 92 66 56" stroke="#6E4E3D" strokeWidth="5.5" fill="none" strokeLinecap="round" />
      <path d="M66 56 Q34 46 22 64 Q44 58 66 56 Z" fill="#517A5A" />
      <path d="M66 56 Q52 30 34 38 Q54 46 66 56 Z" fill="#628E6B" />
      <path d="M66 56 Q96 42 110 58 Q86 56 66 56 Z" fill="#517A5A" />
      <path d="M66 56 Q88 64 102 82 Q82 68 66 56 Z" fill="#466B4F" />
    </svg>
  );
};

function getGoalComputedPct(goal: Goal): { pct: number; done: number; total: number } {
  const tree = computeGoalTreeProgress(goal.milestones || []);
  if (tree.totalLeaves > 0) {
    return { pct: tree.pct, done: tree.doneLeaves, total: tree.totalLeaves };
  }
  return {
    pct: Math.min(100, Math.round((goal.current / Math.max(1, goal.target)) * 100)),
    done: Math.round(goal.current),
    total: Math.round(goal.target),
  };
}

// Compute smooth coordinates along the full-width panoramic mountain ridge (viewBox 0 0 1200 265)
function getPanoramicFlagPos(pct: number, idx: number, total: number): { x: number; y: number } {
  const spreadStep = total > 1 ? 800 / (total - 1) : 0;
  const baseX = total > 1 ? 155 + idx * spreadStep : 600;
  const t = Math.max(0, Math.min(1, pct / 100));
  const x = baseX + (600 - baseX) * (t * 0.36);
  const y = 212 - t * 144;
  return { x, y };
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  goals,
  trips,
  onToggleMilestone,
  onAddMilestone,
  onDeleteMilestone,
  onOpenAddGoal,
  onTogglePackingItem,
  onAddPackingItem,
  onAddTrip,
}) => {
  // Dedicated Goal Detail Page state (null = main overview, goalId = full detailed steps page)
  const [focusedGoalId, setFocusedGoalId] = useState<string | null>(null);

  // Flip state for Goal Cards & Trip Postcards
  const [flippedGoalIds, setFlippedGoalIds] = useState<Record<string, boolean>>({});
  const [flippedTripIds, setFlippedTripIds] = useState<Record<string, boolean>>({});

  // Detail page task / sub-task creation state
  const [mainTaskText, setMainTaskText] = useState('');
  const [subTaskParentId, setSubTaskParentId] = useState<string | null>(null);
  const [subTaskText, setSubTaskText] = useState('');
  const [microToast, setMicroToast] = useState<string | null>(null);

  // Trip Postcards add state
  const [packingInputs, setPackingInputs] = useState<Record<string, string>>({});
  const [showAddTrip, setShowAddTrip] = useState(false);
  const [tripDest, setTripDest] = useState('');
  const [tripTitle, setTripTitle] = useState('');
  const [tripDate, setTripDate] = useState('20 Jun 2027');

  const showToast = (msg: string) => {
    setMicroToast(msg);
    window.setTimeout(() => setMicroToast(null), 1600);
  };

  const handleCreateTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tripDest.trim()) return;
    const themes: TripPostcard['artTheme'][] = ['goa', 'udaipur', 'lisbon'];
    onAddTrip({
      destination: tripDest.trim(),
      title: tripTitle.trim() || `${tripDest.trim()} getaway`,
      dateLabel: tripDate.trim() || 'Summer 2027',
      stampLabel: (tripDate.trim() || 'TRIP').slice(0, 6).toUpperCase(),
      daysUntil: 42,
      artTheme: themes[trips.length % themes.length],
      packing: [
        { id: `pk-${Date.now()}-1`, text: 'Book transport & stay', done: false },
        { id: `pk-${Date.now()}-2`, text: 'Pack essentials & charger', done: false },
      ],
    });
    setTripDest('');
    setTripTitle('');
    setShowAddTrip(false);
  };

  const focusedGoal = focusedGoalId ? goals.find((g) => g.id === focusedGoalId) || null : null;

  // ============================================================================
  // DEDICATED FULL GOAL DETAIL PAGE (ALL DETAILED STEPS & NESTED SUB-TASKS)
  // ============================================================================
  if (focusedGoal) {
    const tree = computeGoalTreeProgress(focusedGoal.milestones || []);
    const stats = getGoalComputedPct(focusedGoal);
    const remainingSteps = Math.max(0, tree.totalLeaves - tree.doneLeaves);
    const ringR = 34;
    const ringCirc = 2 * Math.PI * ringR;

    const handleAddMainTask = (e: React.FormEvent) => {
      e.preventDefault();
      if (!mainTaskText.trim()) return;
      onAddMilestone(focusedGoal.id, mainTaskText.trim(), null);
      setMainTaskText('');
      showToast('Main task added to roadmap');
    };

    const renderDetailedNode = (node: MilestoneNode, depth = 0): React.ReactNode => {
      const nodeStats = computeNodeStats(node);
      const hasChildren = node.children.length > 0;
      const nodePct = Math.round((nodeStats.done / Math.max(1, nodeStats.total)) * 100);
      const isAddingSub = subTaskParentId === node.id;

      return (
        <div
          key={node.id}
          className={depth === 0 ? 'rounded-2xl p-4 space-y-2.5' : 'mt-1.5 space-y-1.5'}
          style={
            depth === 0
              ? {
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: 'var(--shadow-card)',
                }
              : {
                  marginLeft: 20,
                  paddingLeft: 14,
                  borderLeft: `2px solid ${focusedGoal.color}38`,
                }
          }
        >
          <div className="group flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={hasChildren}
              onClick={() => {
                if (!hasChildren) {
                  onToggleMilestone(focusedGoal.id, node.id);
                  if (!node.done) showToast('Step completed! Improvement updated');
                }
              }}
              className={`flex items-center gap-2.5 text-left flex-1 min-w-0 ${
                hasChildren ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              {depth > 0 && (
                <CornerDownRight size={12} style={{ color: 'var(--ink-muted)' }} className="shrink-0" />
              )}
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors"
                style={{
                  backgroundColor: nodeStats.isDone ? focusedGoal.color : 'transparent',
                  border: nodeStats.isDone
                    ? `1.5px solid ${focusedGoal.color}`
                    : '1.5px solid var(--border-strong)',
                  color: '#FFFFFF',
                }}
              >
                {nodeStats.isDone && <Check size={11} strokeWidth={3} />}
              </span>
              <div className="min-w-0 flex-1">
                <span
                  className={`${
                    depth === 0 ? 'text-[14.5px] font-semibold' : 'text-[13px] font-medium'
                  } block truncate ${nodeStats.isDone ? 'line-through opacity-55' : ''}`}
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {node.text}
                </span>
              </div>
              {hasChildren && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums shrink-0"
                  style={{ backgroundColor: 'var(--bg-card-soft)', color: focusedGoal.color }}
                >
                  {nodeStats.done}/{nodeStats.total} · {nodePct}%
                </span>
              )}
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSubTaskParentId(isAddingSub ? null : node.id);
                  setSubTaskText('');
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
              >
                + Add sub-task
              </button>
              <button
                type="button"
                onClick={() => onDeleteMilestone(focusedGoal.id, node.id)}
                aria-label={`Delete ${node.text}`}
                className="w-7 h-7 rounded-full flex items-center justify-center opacity-55 hover:opacity-100 hover:text-red-500 cursor-pointer"
                style={{ color: 'var(--ink-muted)' }}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          {/* Sub-progress bar for parent tasks */}
          {depth === 0 && hasChildren && (
            <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${nodePct}%`, backgroundColor: focusedGoal.color }}
              />
            </div>
          )}

          {/* Inline Sub-task Creator */}
          {isAddingSub && (
            <div className="flex items-center gap-2 pt-1 pl-7">
              <input
                autoFocus
                value={subTaskText}
                onChange={(e) => setSubTaskText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && subTaskText.trim()) {
                    onAddMilestone(focusedGoal.id, subTaskText.trim(), node.id);
                    setSubTaskText('');
                    setSubTaskParentId(null);
                    showToast('Sub-task added');
                  }
                }}
                placeholder={`New sub-task under "${node.text}"...`}
                className="flex-1 px-3 py-1.5 rounded-xl text-[12.5px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  if (!subTaskText.trim()) return;
                  onAddMilestone(focusedGoal.id, subTaskText.trim(), node.id);
                  setSubTaskText('');
                  setSubTaskParentId(null);
                  showToast('Sub-task added');
                }}
                className="px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold text-white cursor-pointer"
                style={{ backgroundColor: focusedGoal.color }}
              >
                Save
              </button>
            </div>
          )}

          {/* Nested Children */}
          {node.children.length > 0 && (
            <div className="pt-1">
              {node.children.map((child) => renderDetailedNode(child, depth + 1))}
            </div>
          )}
        </div>
      );
    };

    return (
      <div className="space-y-6 relative animate-modal-pop">
        {microToast && (
          <div
            className="animate-modal-pop fixed bottom-6 right-6 z-50 px-4 py-2 rounded-full text-[12px] font-semibold text-white shadow-lg"
            style={{ backgroundColor: '#2B2220' }}
          >
            {microToast}
          </div>
        )}

        {/* Back Navigation + Quick Goal Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setFocusedGoalId(null);
              setSubTaskParentId(null);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12.5px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            <ArrowLeft size={14} />
            <span>Back to all goals</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            {goals.map((g) => {
              const active = g.id === focusedGoal.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setFocusedGoalId(g.id);
                    setSubTaskParentId(null);
                  }}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? g.color : 'var(--bg-card)',
                    color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                    border: active ? '1px solid transparent' : '1px solid var(--border-subtle)',
                  }}
                >
                  {g.title.length > 22 ? `${g.title.slice(0, 21)}…` : g.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hero Goal Detail Header Card */}
        <div className="soft-card p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="space-y-1.5 flex-1 min-w-[240px]">
              <div className="flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-wider" style={{ color: focusedGoal.color }}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: focusedGoal.color }} />
                <span>{focusedGoal.category}</span>
                <span>·</span>
                <span>Target {focusedGoal.deadline}</span>
              </div>
              <h1 className="font-serif-display text-[36px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
                {focusedGoal.title}
              </h1>
              <p className="text-[13.5px]" style={{ color: 'var(--ink-secondary)' }}>
                {focusedGoal.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <svg width="84" height="84" viewBox="0 0 84 84">
                <circle cx="42" cy="42" r={ringR} fill="none" stroke="var(--border-subtle)" strokeWidth="6" />
                <circle
                  cx="42"
                  cy="42"
                  r={ringR}
                  fill="none"
                  stroke={focusedGoal.color}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringCirc * (1 - stats.pct / 100)}
                  transform="rotate(-90 42 42)"
                  className="transition-all duration-500"
                />
                <text x="42" y="47" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--ink-primary)">
                  {stats.pct}%
                </text>
              </svg>
            </div>
          </div>

          {/* Detailed KPIs + Full-Width Improvement Bar */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
              <div className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>Completed steps</div>
              <div className="font-serif-display text-[26px] leading-none mt-1 tabular-nums" style={{ color: focusedGoal.color }}>
                {tree.doneLeaves}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
              <div className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>Remaining steps</div>
              <div className="font-serif-display text-[26px] leading-none mt-1 tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                {remainingSteps}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
              <div className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>Improvement</div>
              <div className="font-serif-display text-[26px] leading-none mt-1 tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                {stats.pct}%
              </div>
            </div>
          </div>

          <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${stats.pct}%`, backgroundColor: focusedGoal.color }}
            />
          </div>
        </div>

        {/* Add New Top-Level Task Bar */}
        <form onSubmit={handleAddMainTask} className="soft-card p-4 flex flex-wrap items-center gap-2.5">
          <Layers size={16} style={{ color: focusedGoal.color }} className="shrink-0 ml-1" />
          <input
            value={mainTaskText}
            onChange={(e) => setMainTaskText(e.target.value)}
            placeholder="Add a major milestone or task to this goal roadmap..."
            className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl text-[13px] outline-none"
            style={{
              backgroundColor: 'var(--bg-card-soft)',
              color: 'var(--ink-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-full text-[12.5px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
            style={{ backgroundColor: focusedGoal.color }}
          >
            <Plus size={14} /> Add main task
          </button>
        </form>

        {/* All Detailed Hierarchical Steps */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-serif-display text-[24px] leading-none" style={{ color: 'var(--ink-primary)' }}>
              Detailed steps &amp; sub-tasks ({tree.roots.length} phases)
            </h2>
            <span className="text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              Click any step to toggle · add nested sub-tasks at any depth
            </span>
          </div>

          {tree.roots.length === 0 ? (
            <div className="soft-card p-8 text-center space-y-2">
              <Sparkles size={22} className="mx-auto" style={{ color: focusedGoal.color }} />
              <p className="font-serif-display text-[22px]" style={{ color: 'var(--ink-primary)' }}>
                Start mapping your roadmap
              </p>
              <p className="text-[12.5px]" style={{ color: 'var(--ink-secondary)' }}>
                Add your first main task above, then divide it into nested sub-tasks to watch your improvement climb.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {tree.roots.map((rootNode) => renderDetailedNode(rootNode, 0))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // MAIN GOALS PAGE:
  // 1) FULL-WIDTH PROGRESS MOUNTAIN (100% WIDTH, NOTHING NEXT TO IT!)
  // 2) FLIPPABLE 3D GOAL CARDS (FRONT = PROGRESS, BACK = TOP TASKS + DIVE IN)
  // 3) FLIPPABLE 3D TRIP POSTCARDS
  // ============================================================================
  const avgClimbPct =
    goals.length > 0
      ? Math.round(goals.reduce((sum, g) => sum + getGoalComputedPct(g).pct, 0) / goals.length)
      : 0;

  return (
    <div className="space-y-6 relative">
      {microToast && (
        <div
          className="animate-modal-pop fixed bottom-6 right-6 z-50 px-4 py-2 rounded-full text-[12px] font-semibold text-white shadow-lg"
          style={{ backgroundColor: '#2B2220' }}
        >
          {microToast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
            Plans &amp; Goals
          </p>
          <h1 className="font-serif-display text-[38px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
            Climb your goals
          </h1>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
            {goals.length} active goals · {avgClimbPct}% average elevation · flip any card for top tasks or dive into all steps
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddTrip((v) => !v)}
            className="h-9 px-3.5 rounded-full flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer hover:bg-[var(--bg-hover)]"
            style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--ink-primary)' }}
          >
            <Plane size={13} style={{ color: 'var(--accent-rose)' }} />
            <span>Add trip</span>
          </button>
          <button
            type="button"
            onClick={onOpenAddGoal}
            className="h-9 px-4 rounded-full flex items-center gap-1.5 text-[12.5px] font-semibold text-white shadow-sm hover:brightness-105 active:scale-[0.97] transition-transform cursor-pointer"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Plus size={14} />
            <span>New goal</span>
          </button>
        </div>
      </div>

      {/* 1. FULL-WIDTH PANORAMIC PROGRESS MOUNTAIN (EDGE-TO-EDGE, NOTHING NEXT TO IT!) */}
      <div
        className="soft-card w-full overflow-hidden relative select-none"
        style={{
          background: 'linear-gradient(180deg, #D5E5F4 0%, #EFE9EF 56%, #F6E6DE 100%)',
        }}
      >
        {/* Overlay Title & Average Climb Pill */}
        <div className="absolute top-4 left-5 right-5 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/88 backdrop-blur-xs shadow-xs">
            <Mountain size={13} style={{ color: '#C96A7A' }} />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#3B2D2B]">
              2027 Progress Mountain
            </span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/88 backdrop-blur-xs shadow-xs text-[11.5px] font-semibold text-[#3B2D2B] tabular-nums">
            <span>Average climb: {avgClimbPct}%</span>
            <span>·</span>
            <span className="text-[#877574]">Click any flag to dive in</span>
          </div>
        </div>

        <svg
          viewBox="0 0 1200 265"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-[240px] sm:h-[275px] block"
        >
          <defs>
            <linearGradient id="mtnSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#CFE2F2" />
              <stop offset="52%" stopColor="#EAE5EE" />
              <stop offset="100%" stopColor="#F6E5DD" />
            </linearGradient>
            <radialGradient id="mtnSunGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF6D4" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#FCE1B5" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FCE1B5" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="mtnFarRidge" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C1D2E2" />
              <stop offset="100%" stopColor="#A9BED1" />
            </linearGradient>
            <linearGradient id="mtnMidLeft" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#9DB5C9" />
              <stop offset="100%" stopColor="#7E9BB2" />
            </linearGradient>
            <linearGradient id="mtnMainLight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7C98B2" />
              <stop offset="100%" stopColor="#5D7893" />
            </linearGradient>
            <linearGradient id="mtnMainShade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#637E99" />
              <stop offset="100%" stopColor="#496179" />
            </linearGradient>
            <linearGradient id="meadowHillBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94B99B" />
              <stop offset="100%" stopColor="#759E7D" />
            </linearGradient>
            <linearGradient id="meadowHillFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7AA583" />
              <stop offset="100%" stopColor="#5B8765" />
            </linearGradient>
          </defs>

          {/* Full-bleed sky backdrop */}
          <rect x="-120" y="0" width="1440" height="265" fill="url(#mtnSkyGrad)" />

          {/* Warm Sun & Soft Drifting Clouds */}
          <circle cx="980" cy="64" r="68" fill="url(#mtnSunGlow)" />
          <circle cx="980" cy="64" r="22" fill="#FFF7D8" />

          <g className="animate-cloud" opacity="0.78">
            <ellipse cx="220" cy="62" rx="44" ry="12" fill="#FFFFFF" />
            <ellipse cx="246" cy="56" rx="28" ry="10" fill="#FFFFFF" />
          </g>
          <g className="animate-cloud" style={{ animationDelay: '-5s' }} opacity="0.68">
            <ellipse cx="835" cy="70" rx="46" ry="12" fill="#FFFFFF" />
            <ellipse cx="810" cy="64" rx="26" ry="9.5" fill="#FFFFFF" />
          </g>

          {/* Distant Soft Mountain Range (Edge-to-Edge Past -120..1320) */}
          <path
            d="M-120 265 L40 128 L175 182 L315 102 L475 190 L725 186 L885 96 L1040 176 L1185 118 L1320 205 L1320 265 Z"
            fill="url(#mtnFarRidge)"
            opacity="0.82"
          />

          {/* Mid-Range Layered Peaks with Subtle Light/Shadow Facets */}
          <polygon points="-80,265 180,104 410,265" fill="url(#mtnMidLeft)" />
          <polygon points="180,104 235,265 410,265" fill="#7692AA" opacity="0.55" />
          <polygon points="790,265 1015,94 1280,265" fill="url(#mtnMidLeft)" />
          <polygon points="1015,94 1068,265 1280,265" fill="#7692AA" opacity="0.52" />

          {/* Grand Center 2027 Summit (Faceted Light Side + Deep Shadow Side) */}
          <polygon points="275,265 600,32 925,265" fill="url(#mtnMainLight)" />
          <polygon points="600,32 642,148 618,265 925,265" fill="url(#mtnMainShade)" opacity="0.88" />

          {/* Crisp Sculpted Snow Cap (Sunlit Left + Cool Blue Shadow Right) */}
          <polygon
            points="600,32 528,96 562,84 585,102 612,86 635,100 672,94"
            fill="#FFFFFF"
            opacity="0.96"
          />
          <polygon
            points="600,32 612,86 635,100 672,94"
            fill="#E3EEF7"
            opacity="0.92"
          />

          {/* Soft Atmospheric Valley Mist */}
          <rect x="-120" y="196" width="1440" height="44" fill="#FFFFFF" opacity="0.18" />

          {/* Winding Ascent Trails */}
          <path
            d="M170 232 Q360 208 445 166 T565 112 T600 48"
            fill="none"
            stroke="#FFF9F0"
            strokeWidth="2.8"
            strokeDasharray="6 6"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M1015 230 Q825 206 740 162 T628 110 T600 48"
            fill="none"
            stroke="#FFF9F0"
            strokeWidth="2.2"
            strokeDasharray="5 6"
            strokeLinecap="round"
            opacity="0.62"
          />

          {/* Pine Forest Silhouettes Along Base Ridge */}
          {[75, 112, 148, 290, 326, 860, 895, 1065, 1102, 1142].map((px, i) => (
            <g key={i} transform={`translate(${px}, ${210 + (i % 3) * 4})`} opacity="0.72">
              <polygon points="9,0 0,24 18,24" fill="#557E60" />
              <polygon points="9,8 2,26 16,26" fill="#476D52" />
            </g>
          ))}

          {/* Full-Bleed Rolling Alpine Meadow Hills (Edge-to-Edge Past -120..1320!) */}
          <path
            d="M-120 232 Q200 208 540 226 T1320 220 L1320 265 L-120 265 Z"
            fill="url(#meadowHillBack)"
          />
          <path
            d="M-120 244 Q320 226 680 242 T1320 234 L1320 265 L-120 265 Z"
            fill="url(#meadowHillFront)"
          />

          {/* Summit 2027 Flag */}
          <line x1="600" y1="32" x2="600" y2="10" stroke="#3B2D2B" strokeWidth="2.2" />
          <rect x="600" y="9" width="44" height="16" rx="3.5" fill="#C96A7A" />
          <text x="622" y="20" textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#FFFFFF">
            2027
          </text>

          {/* Dynamic Goal Elevation Flags (Clickable to Dive Into Goal Details!) */}
          {goals.map((g, idx) => {
            const gStats = getGoalComputedPct(g);
            const pt = getPanoramicFlagPos(gStats.pct, idx, goals.length);
            const shortTitle = g.title.length > 15 ? `${g.title.slice(0, 14)}…` : g.title;
            const flipLeft = pt.x > 960;

            return (
              <g
                key={g.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={() => setFocusedGoalId(g.id)}
                className="cursor-pointer group"
              >
                <line x1="0" y1="0" x2="0" y2="20" stroke="#FFFFFF" strokeWidth="2.2" opacity="0.88" />
                <circle cx="0" cy="0" r="7.2" fill={g.color} stroke="#FFFFFF" strokeWidth="2.5" />
                <g transform={`translate(${flipLeft ? -130 : 11}, -12)`}>
                  <rect
                    x="0"
                    y="0"
                    width="120"
                    height="23"
                    rx="11.5"
                    fill="rgba(255, 255, 255, 0.95)"
                    stroke={g.color}
                    strokeWidth="1.5"
                  />
                  <text x="10" y="15" fontSize="9.8" fontWeight="800" fill={g.color}>
                    {gStats.pct}%
                  </text>
                  <text x="38" y="15" fontSize="9.6" fontWeight="600" fill="#3B2D2B">
                    {shortTitle}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* 2. FLIPPABLE 3D GOAL CARDS (FRONT = GOAL OVERVIEW, BACK = TOP TASKS + DIVE IN) */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-sage)' }}>
              Your Goals
            </p>
            <h2 className="font-serif-display text-[28px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              Tap any goal to flip for top tasks, or dive in for all steps
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map((goal) => {
            const flipped = Boolean(flippedGoalIds[goal.id]);
            const tree = computeGoalTreeProgress(goal.milestones || []);
            const stats = getGoalComputedPct(goal);
            const r = 24;
            const circ = 2 * Math.PI * r;
            const topTasks = tree.roots.slice(0, 4);

            return (
              <div key={goal.id} className="perspective-1000 h-[278px]">
                <div
                  className={`relative w-full h-full preserve-3d transition-transform duration-500 ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                  style={{ transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
                >
                  {/* FRONT OF GOAL CARD */}
                  <div
                    onClick={() => setFlippedGoalIds((prev) => ({ ...prev, [goal.id]: true }))}
                    className="soft-card backface-hidden absolute inset-0 p-5 flex flex-col justify-between cursor-pointer group hover:-translate-y-0.5 transition-transform"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[11px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: goal.color }} />
                          <span>{goal.category}</span>
                        </div>
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold"
                          style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
                        >
                          {goal.deadline}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3 pt-1">
                        <div className="min-w-0">
                          <h3 className="font-serif-display text-[22px] leading-snug line-clamp-2" style={{ color: 'var(--ink-primary)' }}>
                            {goal.title}
                          </h3>
                          <p className="text-[12px] mt-1 line-clamp-2" style={{ color: 'var(--ink-secondary)' }}>
                            {goal.subtitle}
                          </p>
                        </div>

                        <svg width="58" height="58" viewBox="0 0 58 58" className="shrink-0">
                          <circle cx="29" cy="29" r={r} fill="none" stroke="var(--border-subtle)" strokeWidth="4.2" />
                          <circle
                            cx="29"
                            cy="29"
                            r={r}
                            fill="none"
                            stroke={goal.color}
                            strokeWidth="4.2"
                            strokeLinecap="round"
                            strokeDasharray={circ}
                            strokeDashoffset={circ * (1 - stats.pct / 100)}
                            transform="rotate(-90 29 29)"
                            className="transition-all duration-500"
                          />
                          <text x="29" y="33" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink-primary)">
                            {stats.pct}%
                          </text>
                        </svg>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums">
                          <span style={{ color: 'var(--ink-secondary)' }}>
                            {tree.totalLeaves > 0
                              ? `${tree.doneLeaves} of ${tree.totalLeaves} steps done`
                              : 'No steps mapped yet'}
                          </span>
                          <span style={{ color: goal.color }}>{stats.pct}%</span>
                        </div>
                        <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${stats.pct}%`, backgroundColor: goal.color }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-semibold group-hover:translate-x-0.5 transition-transform"
                          style={{ color: 'var(--ink-secondary)' }}
                        >
                          <RotateCw size={11} /> Tap to flip · Top tasks
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFocusedGoalId(goal.id);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold text-white cursor-pointer active:scale-95 transition-transform"
                          style={{ backgroundColor: goal.color }}
                        >
                          <span>Dive in</span>
                          <ArrowRight size={11} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* BACK OF GOAL CARD (TOP TASKS + DIVE INTO FULL STEPS PAGE) */}
                  <div className="soft-card backface-hidden rotate-y-180 absolute inset-0 p-5 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2 pb-2" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: goal.color }}>
                          Top tasks · {stats.pct}%
                        </p>
                        <h4 className="font-serif-display text-[19px] leading-tight truncate" style={{ color: 'var(--ink-primary)' }}>
                          {goal.title}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFlippedGoalIds((prev) => ({ ...prev, [goal.id]: false }))}
                        className="px-2.5 py-1 rounded-full text-[10.5px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
                        style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
                      >
                        Flip back
                      </button>
                    </div>

                    {/* Top Tasks Preview (Interactive check on leaf tasks!) */}
                    <div className="flex-1 overflow-y-auto space-y-1.5 my-2.5 pr-1">
                      {topTasks.length === 0 ? (
                        <p className="text-[12px] py-4 text-center" style={{ color: 'var(--ink-muted)' }}>
                          No tasks added yet — dive in to build this goal’s roadmap.
                        </p>
                      ) : (
                        topTasks.map((node) => {
                          const nStats = computeNodeStats(node);
                          const hasChildren = node.children.length > 0;
                          return (
                            <button
                              key={node.id}
                              type="button"
                              onClick={() => {
                                if (!hasChildren) {
                                  onToggleMilestone(goal.id, node.id);
                                  if (!node.done) showToast('Progress updated!');
                                } else {
                                  setFocusedGoalId(goal.id);
                                }
                              }}
                              className="w-full flex items-center justify-between gap-2 text-left px-2.5 py-1.5 rounded-xl hover:bg-[var(--bg-hover)] cursor-pointer"
                              style={{ backgroundColor: 'var(--bg-card-soft)' }}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                                  style={{
                                    backgroundColor: nStats.isDone ? goal.color : 'transparent',
                                    border: nStats.isDone
                                      ? `1.5px solid ${goal.color}`
                                      : '1.5px solid var(--border-strong)',
                                    color: '#FFFFFF',
                                  }}
                                >
                                  {nStats.isDone && <Check size={9.5} strokeWidth={3} />}
                                </span>
                                <span
                                  className={`text-[12px] truncate ${
                                    nStats.isDone ? 'line-through opacity-55' : 'font-medium'
                                  }`}
                                  style={{ color: 'var(--ink-primary)' }}
                                >
                                  {node.text}
                                </span>
                              </span>
                              {hasChildren && (
                                <span
                                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums shrink-0"
                                  style={{ backgroundColor: 'var(--bg-card)', color: goal.color }}
                                >
                                  {nStats.done}/{nStats.total}
                                </span>
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>

                    {/* Dive Into Detailed Steps Page Button */}
                    <button
                      type="button"
                      onClick={() => setFocusedGoalId(goal.id)}
                      className="w-full py-2 rounded-full text-[12px] font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-transform shadow-xs"
                      style={{ backgroundColor: goal.color }}
                    >
                      <span>Dive into all {tree.totalLeaves} detailed steps</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. FLIPPABLE 3D TRAVEL POSTCARDS & PACKING LISTS */}
      <div className="space-y-3.5 pt-1">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-rose)' }}>
              <Plane size={12} /> Trips &amp; Events
            </div>
            <h2 className="font-serif-display text-[26px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              Tap a postcard to flip it to the packing list
            </h2>
          </div>
        </div>

        {showAddTrip && (
          <form onSubmit={handleCreateTrip} className="soft-card p-4 flex flex-wrap items-center gap-2.5">
            <input
              autoFocus
              value={tripDest}
              onChange={(e) => setTripDest(e.target.value)}
              placeholder="Destination (e.g., Kyoto, Japan)"
              className="flex-1 min-w-[160px] px-3 py-2 rounded-xl text-[12.5px] outline-none"
              style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
            />
            <input
              value={tripTitle}
              onChange={(e) => setTripTitle(e.target.value)}
              placeholder="Trip name (e.g., Autumn trip)"
              className="flex-1 min-w-[150px] px-3 py-2 rounded-xl text-[12.5px] outline-none"
              style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
            />
            <input
              value={tripDate}
              onChange={(e) => setTripDate(e.target.value)}
              placeholder="15 Oct 2027"
              className="w-32 px-3 py-2 rounded-xl text-[12.5px] outline-none"
              style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full text-[12px] font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              Add postcard
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {trips.map((trip) => {
            const flipped = Boolean(flippedTripIds[trip.id]);
            const doneCount = trip.packing.filter((p) => p.done).length;
            const total = Math.max(1, trip.packing.length);
            const pct = Math.round((doneCount / total) * 100);

            return (
              <div key={trip.id} className="perspective-1000 h-[264px]">
                <div
                  className={`relative w-full h-full preserve-3d transition-transform duration-500 ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                  style={{ transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
                >
                  {/* FRONT: Illustrated Travel Postcard */}
                  <div
                    onClick={() => setFlippedTripIds((prev) => ({ ...prev, [trip.id]: true }))}
                    className="soft-card backface-hidden absolute inset-0 overflow-hidden flex flex-col justify-between cursor-pointer group"
                  >
                    <div className="relative h-[148px] overflow-hidden">
                      <PostcardArt theme={trip.artTheme} />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-white/90 text-[#3B2F2A] shadow-xs">
                        {trip.daysUntil} days
                      </span>
                      <span className="absolute top-3 right-3 px-2 py-1 rounded-md text-[9.5px] font-bold tracking-wider bg-[#FAF3E8] text-[#8E5D4D] border border-dashed border-[#C7A690]">
                        {trip.stampLabel}
                      </span>
                    </div>

                    <div className="p-4 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                          {trip.destination}
                        </p>
                        <h3 className="font-serif-display text-[22px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
                          {trip.title}
                        </h3>
                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                          {trip.dateLabel} · {doneCount}/{trip.packing.length} packed
                        </p>
                      </div>
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold group-hover:scale-105 transition-transform"
                        style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
                      >
                        <RotateCw size={10} /> Flip
                      </span>
                    </div>
                  </div>

                  {/* BACK: Interactive Packing Checklist */}
                  <div className="soft-card backface-hidden rotate-y-180 absolute inset-0 p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2 pb-2" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <div>
                        <h4 className="font-serif-display text-[20px] leading-none" style={{ color: 'var(--ink-primary)' }}>
                          {trip.destination}
                        </h4>
                        <p className="text-[10.5px] mt-0.5 tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                          {doneCount} of {trip.packing.length} ready ({pct}%) · {trip.daysUntil} days to go
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFlippedTripIds((prev) => ({ ...prev, [trip.id]: false }))}
                        className="px-2.5 py-1 rounded-full text-[10.5px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
                        style={{ color: 'var(--ink-secondary)', backgroundColor: 'var(--bg-card-soft)' }}
                      >
                        Flip back
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-1.5 my-2 pr-1">
                      {trip.packing.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onTogglePackingItem(trip.id, item.id);
                            if (!item.done) showToast('Packed!');
                          }}
                          className="w-full flex items-center gap-2 text-left px-2 py-1 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          <span
                            className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: item.done ? 'var(--accent-sage)' : 'transparent',
                              border: item.done ? 'none' : '1.5px solid var(--border-strong)',
                              color: '#FFFFFF',
                            }}
                          >
                            {item.done && <Check size={10} strokeWidth={3} />}
                          </span>
                          <span
                            className={`text-[12px] ${item.done ? 'line-through opacity-55' : ''}`}
                            style={{ color: 'var(--ink-primary)' }}
                          >
                            {item.text}
                          </span>
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const val = (packingInputs[trip.id] || '').trim();
                        if (!val) return;
                        onAddPackingItem(trip.id, val);
                        setPackingInputs((prev) => ({ ...prev, [trip.id]: '' }));
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        value={packingInputs[trip.id] || ''}
                        onChange={(e) =>
                          setPackingInputs((prev) => ({ ...prev, [trip.id]: e.target.value }))
                        }
                        placeholder="Add packing item..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg text-[11.5px] outline-none"
                        style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-white cursor-pointer"
                        style={{ backgroundColor: 'var(--accent-rose)' }}
                      >
                        Add
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
