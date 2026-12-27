import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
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
import {
  computeGoalTreeProgress,
  computeNodeStats,
  formatDateFR,
  getTodayDateKey,
  type MilestoneNode,
} from '../utils/domain';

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

const LEGACY_GOAL_CREATED_DATES: Record<string, string> = {
  'g-newsletter': '2026-09-14',
  'g-meditate': '2026-10-02',
  'g-books': '2026-10-19',
  'g-morning': '2026-11-04',
  'g-savings': '2026-11-18',
  'g-marathon': '2026-12-03',
};

function getGoalCreatedDateFR(goal: Goal): string {
  if (goal.createdAt) return formatDateFR(goal.createdAt);
  if (LEGACY_GOAL_CREATED_DATES[goal.id]) return formatDateFR(LEGACY_GOAL_CREATED_DATES[goal.id]);
  // Extract timestamp from `g-<ms>` IDs created before `createdAt` was added
  const match = /^g-(\d{12,14})$/.exec(goal.id);
  if (match) {
    const d = new Date(Number(match[1]));
    if (!Number.isNaN(d.getTime())) {
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return formatDateFR(iso);
    }
  }
  return formatDateFR(getTodayDateKey());
}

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

// Exact C1-Continuous 2-Segment Cubic Bézier Ascent Trail (bottom-left meadow → upper-right 2027 snow peak)
// Both the paved winding SVG trail AND every checkpoint dot + climbing hiker evaluate this exact curve!
type Pt = { x: number; y: number };

const TRAIL_SEG_A: [Pt, Pt, Pt, Pt] = [
  { x: -20, y: 286 },
  { x: 190, y: 250 },
  { x: 360, y: 246 },
  { x: 545, y: 198 },
];

const TRAIL_SEG_B: [Pt, Pt, Pt, Pt] = [
  { x: 545, y: 198 },
  { x: 730, y: 150 },
  { x: 905, y: 146 },
  { x: 1065, y: 68 },
];

function evalCubicBezier([p0, p1, p2, p3]: [Pt, Pt, Pt, Pt], tRaw: number): Pt {
  const t = Math.max(0, Math.min(1, tRaw));
  const mt = 1 - t;
  const x =
    mt * mt * mt * p0.x +
    3 * mt * mt * t * p1.x +
    3 * mt * t * t * p2.x +
    t * t * t * p3.x;
  const y =
    mt * mt * mt * p0.y +
    3 * mt * mt * t * p1.y +
    3 * mt * t * t * p2.y +
    t * t * t * p3.y;
  return { x, y };
}

function evalSummitTrail(tRaw: number): Pt {
  const t = Math.max(0, Math.min(1, tRaw));
  if (t <= 0.5) {
    return evalCubicBezier(TRAIL_SEG_A, t * 2);
  }
  return evalCubicBezier(TRAIL_SEG_B, (t - 0.5) * 2);
}

const SUMMIT_TRAIL_PATH_D = [
  `M${TRAIL_SEG_A[0].x} ${TRAIL_SEG_A[0].y}`,
  `C${TRAIL_SEG_A[1].x} ${TRAIL_SEG_A[1].y} ${TRAIL_SEG_A[2].x} ${TRAIL_SEG_A[2].y} ${TRAIL_SEG_A[3].x} ${TRAIL_SEG_A[3].y}`,
  `C${TRAIL_SEG_B[1].x} ${TRAIL_SEG_B[1].y} ${TRAIL_SEG_B[2].x} ${TRAIL_SEG_B[2].y} ${TRAIL_SEG_B[3].x} ${TRAIL_SEG_B[3].y}`,
].join(' ');

// Mobile Portrait Trail (viewBox 420x255) — shows 100% of the mountain from 0% to 2027 on iPhone with zero cut-off!
const MOBILE_TRAIL_A: [Pt, Pt, Pt, Pt] = [
  { x: -8, y: 224 },
  { x: 74, y: 196 },
  { x: 142, y: 190 },
  { x: 206, y: 152 },
];

const MOBILE_TRAIL_B: [Pt, Pt, Pt, Pt] = [
  { x: 206, y: 152 },
  { x: 270, y: 114 },
  { x: 320, y: 112 },
  { x: 368, y: 58 },
];

function evalMobileTrail(tRaw: number): Pt {
  const t = Math.max(0, Math.min(1, tRaw));
  if (t <= 0.5) return evalCubicBezier(MOBILE_TRAIL_A, t * 2);
  return evalCubicBezier(MOBILE_TRAIL_B, (t - 0.5) * 2);
}

const MOBILE_TRAIL_PATH_D = [
  `M${MOBILE_TRAIL_A[0].x} ${MOBILE_TRAIL_A[0].y}`,
  `C${MOBILE_TRAIL_A[1].x} ${MOBILE_TRAIL_A[1].y} ${MOBILE_TRAIL_A[2].x} ${MOBILE_TRAIL_A[2].y} ${MOBILE_TRAIL_A[3].x} ${MOBILE_TRAIL_A[3].y}`,
  `C${MOBILE_TRAIL_B[1].x} ${MOBILE_TRAIL_B[1].y} ${MOBILE_TRAIL_B[2].x} ${MOBILE_TRAIL_B[2].y} ${MOBILE_TRAIL_B[3].x} ${MOBILE_TRAIL_B[3].y}`,
].join(' ');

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
              <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-bold uppercase tracking-wider" style={{ color: focusedGoal.color }}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: focusedGoal.color }} />
                <span>{focusedGoal.category}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 normal-case font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                  <Calendar size={12} /> Created {getGoalCreatedDateFR(focusedGoal)}
                </span>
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

      {/* 1. FULL-WIDTH PROGRESS MOUNTAIN (SINGLE WINDING TRAIL + CLIMBING HIKER + PENNANT FLAGS) */}
      <div
        className="soft-card w-full overflow-hidden relative select-none"
        style={{
          background: 'linear-gradient(180deg, #6EAEE4 0%, #9BC7ED 58%, #B9DAF3 100%)',
        }}
      >
        {/* Top-Left Floating Progress Pill (matches "XX% of the way up") */}
        <div className="absolute top-3 left-3 sm:top-4 sm:left-5 z-10 flex items-center gap-2 pointer-events-none">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-white/95 backdrop-blur-xs shadow-sm border border-white/80">
            <Mountain size={13} strokeWidth={2.2} className="text-[#27344D]" />
            <span className="text-[11.5px] sm:text-[12.5px] font-bold text-[#1E293B] tabular-nums">
              {avgClimbPct}% of the way up
            </span>
          </div>
        </div>

        {/* MOBILE 100%-COMPLETE PROGRESS MOUNTAIN (0% -> Hiker -> All Flags -> 2027 Summit Visible at Once!) */}
        <div className="md:hidden w-full">
          {(() => {
            const entries = goals
              .map((goal, originalIdx) => ({
                goal,
                stats: getGoalComputedPct(goal),
                originalIdx,
              }))
              .sort((a, b) => a.stats.pct - b.stats.pct || a.originalIdx - b.originalIdx);

            const MIN_T = 0.09;
            const MAX_T = 0.88;
            const rawTs = entries.map((e) => MIN_T + (e.stats.pct / 100) * (MAX_T - MIN_T));
            const placedTs = [...rawTs];
            const minGap = entries.length > 1 ? Math.min(0.11, (MAX_T - MIN_T) / (entries.length * 1.15)) : 0;

            for (let iter = 0; iter < 16; iter++) {
              for (let i = 0; i < placedTs.length - 1; i++) {
                const diff = placedTs[i + 1] - placedTs[i];
                if (diff < minGap) {
                  const push = (minGap - diff) / 2;
                  placedTs[i] = Math.max(MIN_T, placedTs[i] - push);
                  placedTs[i + 1] = Math.min(MAX_T, placedTs[i + 1] + push);
                }
              }
              for (let i = 0; i < placedTs.length; i++) {
                placedTs[i] += (rawTs[i] - placedTs[i]) * 0.14;
                placedTs[i] = Math.max(MIN_T, Math.min(MAX_T, placedTs[i]));
              }
            }
            for (let i = 1; i < placedTs.length; i++) {
              if (placedTs[i] < placedTs[i - 1] + minGap) {
                placedTs[i] = Math.min(MAX_T, placedTs[i - 1] + minGap);
              }
            }
            for (let i = placedTs.length - 2; i >= 0; i--) {
              if (placedTs[i] > placedTs[i + 1] - minGap) {
                placedTs[i] = Math.max(MIN_T, placedTs[i + 1] - minGap);
              }
            }

            const targetHikerT = MIN_T + (avgClimbPct / 100) * (MAX_T - MIN_T);
            let hikerT = targetHikerT;
            if (placedTs.some((ft) => Math.abs(ft - hikerT) < 0.055)) {
              const gaps: number[] = [];
              if (placedTs.length > 0 && placedTs[0] > 0.14) gaps.push(Math.max(0.07, placedTs[0] - 0.06));
              for (let i = 0; i < placedTs.length - 1; i++) {
                if (placedTs[i + 1] - placedTs[i] >= 0.085) {
                  gaps.push((placedTs[i] + placedTs[i + 1]) / 2);
                }
              }
              if (placedTs.length > 0 && placedTs[placedTs.length - 1] < 0.87) {
                gaps.push(Math.min(0.92, placedTs[placedTs.length - 1] + 0.06));
              }
              if (gaps.length > 0) {
                hikerT = gaps.reduce((best, cand) =>
                  Math.abs(cand - targetHikerT) < Math.abs(best - targetHikerT) ? cand : best
                );
              }
            }
            const hikerPt = evalMobileTrail(hikerT);

            return (
              <>
                <svg viewBox="0 0 420 255" className="w-full h-auto block">
                  <defs>
                    <linearGradient id="mtnSkyMobile" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6AAEE5" />
                      <stop offset="55%" stopColor="#94C5ED" />
                      <stop offset="100%" stopColor="#B8DAF3" />
                    </linearGradient>
                    <linearGradient id="mtnHeroMobile" x1="0" y1="0" x2="0.15" y2="1">
                      <stop offset="0%" stopColor="#7789AE" />
                      <stop offset="100%" stopColor="#5D6E91" />
                    </linearGradient>
                  </defs>

                  <rect x="0" y="0" width="420" height="255" fill="url(#mtnSkyMobile)" />

                  {/* Clouds */}
                  <g className="animate-cloud" opacity="0.9">
                    <ellipse cx="18" cy="86" rx="28" ry="12" fill="#FFFFFF" />
                    <circle cx="34" cy="80" r="12" fill="#FFFFFF" />
                  </g>
                  <g className="animate-cloud" style={{ animationDelay: '-4s' }} opacity="0.88">
                    <ellipse cx="206" cy="96" rx="32" ry="11" fill="#FFFFFF" />
                    <circle cx="195" cy="88" r="13" fill="#FFFFFF" />
                    <circle cx="215" cy="87" r="14" fill="#FFFFFF" />
                  </g>

                  {/* Distant pale left peak */}
                  <path d="M0 230 L40 165 L125 112 L215 198 L215 255 L0 255 Z" fill="#9BBAD3" opacity="0.72" />

                  {/* Grand Mountain rising smoothly bottom-left -> upper-right summit */}
                  <path d="M0 255 L28 214 L368 46 L420 116 L420 255 Z" fill="url(#mtnHeroMobile)" />
                  <path d="M368 46 L385 116 L402 255 L420 255 L420 116 Z" fill="#556689" opacity="0.38" />

                  {/* Snow cap */}
                  <path d="M368 46 L320 70 Q338 82 354 75 Q370 88 386 78 Q398 86 410 82 Z" fill="#FFFFFF" />
                  <path d="M368 46 L374 79 Q388 78 410 82 Z" fill="#E3EDF7" opacity="0.88" />

                  {/* Green meadow hills */}
                  <path d="M0 212 Q140 228 280 224 T420 214 L420 255 L0 255 Z" fill="#72A964" />
                  <path d="M0 232 Q180 242 320 236 T420 230 L420 255 L0 255 Z" fill="#639857" />

                  {/* Single Winding Paved Trail */}
                  <path d={MOBILE_TRAIL_PATH_D} fill="none" stroke="rgba(30,41,59,0.14)" strokeWidth="10" strokeLinecap="round" />
                  <path d={MOBILE_TRAIL_PATH_D} fill="none" stroke="#D6E2F2" strokeWidth="7.5" strokeLinecap="round" />
                  <path d={MOBILE_TRAIL_PATH_D} fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeDasharray="5 5" strokeLinecap="round" />

                  {/* Summit 2027 + Yellow Flag */}
                  <g transform="translate(368, 46)">
                    <line x1="0" y1="0" x2="0" y2="-28" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" />
                    <path d="M0 -27 L32 -20 L0 -13 Z" fill="#F4C13A" />
                    <text x="-7" y="-17" textAnchor="end" fontSize="12" fontWeight="800" fill="#1E293B" style={{ fontFamily: 'Outfit, sans-serif' }}>
                      2027
                    </text>
                  </g>

                  {/* Animated Climbing Hiker ON the trail */}
                  <g transform={`translate(${hikerPt.x}, ${hikerPt.y})`} pointerEvents="none">
                    <g className="animate-hiker-climb">
                      <g transform="scale(0.95)">
                        <ellipse cx="1" cy="0" rx="8.5" ry="2.2" fill="rgba(30,41,59,0.22)" />
                        <line x1="8" y1="-16" x2="14.5" y2="-0.5" stroke="#334155" strokeWidth="1.7" strokeLinecap="round" />
                        <path d="M-2 -13 L-6.2 -5 L-8.5 -1" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M1 -13 L5.2 -7.5 L4.2 -1.2" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        <rect x="-11" y="-25.5" width="7.2" height="12.5" rx="3" fill="#F5C439" stroke="#D99B16" strokeWidth="0.9" />
                        <path d="M-4 -25.5 C-3 -27.2 3 -27.2 4.4 -24.8 L5 -13.8 C5 -12.2 -3.6 -12.2 -4 -14 Z" fill="#E95757" />
                        <path d="M2.2 -22.5 L8.2 -16" fill="none" stroke="#D94545" strokeWidth="2.8" strokeLinecap="round" />
                        <circle cx="0.6" cy="-30.5" r="4.6" fill="#F7C5A8" />
                        <path d="M-4.2 -31.8 C-3.8 -37 4.8 -37 5.4 -31.8 Z" fill="#2563EB" />
                        <rect x="-4.6" y="-32.8" width="10.4" height="2.5" rx="1.2" fill="#3B82F6" />
                      </g>
                    </g>
                  </g>

                  {/* Percentage-sorted Goal Flags (compact % badges so ALL fit cleanly on 390px!) */}
                  {entries.map((entry, idx) => {
                    const pt = evalMobileTrail(placedTs[idx]);
                    const poleH = idx % 2 === 0 ? 30 : 48;
                    const pillY = -poleH - 22;
                    return (
                      <g
                        key={entry.goal.id}
                        transform={`translate(${pt.x}, ${pt.y})`}
                        onClick={() => setFocusedGoalId(entry.goal.id)}
                        className="cursor-pointer"
                      >
                        <line x1="0" y1="-5" x2="0" y2={-poleH} stroke="#27344D" strokeWidth="1.6" strokeLinecap="round" />
                        <path d={`M0 ${-poleH} L20 ${-poleH + 5} L0 ${-poleH + 10} Z`} fill={entry.goal.color} />
                        <circle cx="0" cy="0" r="8" fill={entry.goal.color} opacity="0.2" />
                        <circle cx="0" cy="0" r="5.2" fill="#FFFFFF" stroke={entry.goal.color} strokeWidth="2.5" />
                        <g transform={`translate(-18, ${pillY})`}>
                          <rect x="0" y="0" width="36" height="17" rx="8.5" fill="#FFFFFF" />
                          <text
                            x="18"
                            y="11.5"
                            textAnchor="middle"
                            fontSize="9"
                            fontWeight="800"
                            fill="#0F172A"
                            style={{ fontFamily: 'DM Sans, sans-serif' }}
                          >
                            {entry.stats.pct}%
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </svg>

                {/* Compact Tappable Goal Chips Strip right under Mobile Mountain */}
                <div
                  className="flex flex-wrap gap-1.5 px-3 py-2.5"
                  style={{ backgroundColor: 'var(--bg-card)', borderTop: '1px solid var(--border-subtle)' }}
                >
                  {entries.map(({ goal: g, stats: gStats }) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setFocusedGoalId(g.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer active:scale-95 transition-transform"
                      style={{
                        backgroundColor: 'var(--bg-card-soft)',
                        color: 'var(--ink-primary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: g.color }} />
                      <span className="font-bold tabular-nums">{gStats.pct}%</span>
                      <span className="truncate max-w-[115px]">{g.title}</span>
                    </button>
                  ))}
                </div>
              </>
            );
          })()}
        </div>

        {/* DESKTOP PANORAMIC PROGRESS MOUNTAIN (Full Width Edge-to-Edge!) */}
        <div className="hidden md:block w-full">
          <svg
            viewBox="0 0 1200 310"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-[310px] block"
          >
          <defs>
            <linearGradient id="mtnSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6AAEE5" />
              <stop offset="52%" stopColor="#94C5ED" />
              <stop offset="100%" stopColor="#B8DAF3" />
            </linearGradient>
            <linearGradient id="mtnBackPeak" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A3C2DA" />
              <stop offset="100%" stopColor="#8DAEC8" />
            </linearGradient>
            <linearGradient id="mtnHeroSlope" x1="0" y1="0" x2="0.15" y2="1">
              <stop offset="0%" stopColor="#7789AE" />
              <stop offset="55%" stopColor="#697B9F" />
              <stop offset="100%" stopColor="#5D6E91" />
            </linearGradient>
            <linearGradient id="meadowGreenBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#74AB66" />
              <stop offset="100%" stopColor="#639857" />
            </linearGradient>
            <linearGradient id="meadowGreenFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#679D5B" />
              <stop offset="100%" stopColor="#588D4D" />
            </linearGradient>
            <filter id="pillShadow" x="-12%" y="-25%" width="124%" height="165%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#1E293B" floodOpacity="0.14" />
            </filter>
          </defs>

          {/* Full-Bleed Bright Sky Backdrop */}
          <rect x="-160" y="0" width="1520" height="310" fill="url(#mtnSkyGrad)" />

          {/* Soft Fluffy Clouds (Peeking Left + Floating Mid-Slope) */}
          <g className="animate-cloud" opacity="0.92">
            <ellipse cx="14" cy="112" rx="44" ry="18" fill="#FFFFFF" />
            <circle cx="38" cy="104" r="18" fill="#FFFFFF" />
            <circle cx="4" cy="98" r="20" fill="#FFFFFF" />
          </g>
          <g className="animate-cloud" style={{ animationDelay: '-5s' }} opacity="0.9">
            <ellipse cx="566" cy="136" rx="52" ry="16" fill="#FFFFFF" />
            <circle cx="548" cy="124" r="20" fill="#FFFFFF" />
            <circle cx="578" cy="122" r="22" fill="#FFFFFF" />
            <circle cx="602" cy="132" r="14" fill="#FFFFFF" />
          </g>
          <g className="animate-cloud" style={{ animationDelay: '-9s' }} opacity="0.65">
            <ellipse cx="832" cy="64" rx="34" ry="10" fill="#FFFFFF" />
            <circle cx="820" cy="58" r="12" fill="#FFFFFF" />
            <circle cx="842" cy="59" r="11" fill="#FFFFFF" />
          </g>

          {/* Pale Distant Mountain Peak Behind Left Slope */}
          <path
            d="M-160 285 L55 202 L180 232 L345 142 L555 248 L555 310 L-160 310 Z"
            fill="url(#mtnBackPeak)"
            opacity="0.72"
          />

          {/* Grand Hero Slate-Indigo Mountain Sweeping Left-to-Right to Upper-Right Summit */}
          <path
            d="M-160 310 L80 268 L1065 52 L1360 198 L1360 310 Z"
            fill="url(#mtnHeroSlope)"
          />
          {/* Subtle Shaded Right Facet Below Summit */}
          <path
            d="M1065 52 L1106 144 L1175 310 L1360 310 L1360 198 Z"
            fill="#556689"
            opacity="0.38"
          />

          {/* Crisp Snow Cap Hugging the Upper-Right Peak */}
          <path
            d="M1065 52 L964 74.2 Q998 94 1032 85 Q1066 105 1100 90 Q1128 102 1156 97.1 Z"
            fill="#FFFFFF"
          />
          <path
            d="M1065 52 L1076 92 Q1100 90 1128 102 L1156 97.1 Z"
            fill="#E3EDF7"
            opacity="0.88"
          />

          {/* Full-Bleed Rolling Green Meadow Foreground */}
          <path
            d="M-160 256 Q220 278 640 275 T1360 262 L1360 310 L-160 310 Z"
            fill="url(#meadowGreenBack)"
          />
          <path
            d="M-160 282 Q360 296 780 288 T1360 280 L1360 310 L-160 310 Z"
            fill="url(#meadowGreenFront)"
          />

          {/* Single Smooth Winding Ascent Trail (Soft Paved Band + Crisp White Dashed Centerline) */}
          <path
            d={SUMMIT_TRAIL_PATH_D}
            fill="none"
            stroke="rgba(30, 41, 59, 0.14)"
            strokeWidth="13.5"
            strokeLinecap="round"
          />
          <path
            d={SUMMIT_TRAIL_PATH_D}
            fill="none"
            stroke="#D6E2F2"
            strokeWidth="10.5"
            strokeLinecap="round"
          />
          <path
            d={SUMMIT_TRAIL_PATH_D}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeDasharray="7 7"
            strokeLinecap="round"
          />

          {/* Summit 2027 Label + Golden-Yellow Triangular Pennant Flag */}
          <g transform="translate(1065, 52)">
            <line x1="0" y1="0" x2="0" y2="-36" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M0 -35 L42 -26.5 L0 -18 Z" fill="#F4C13A" />
            <text
              x="-10"
              y="-22"
              textAnchor="end"
              fontSize="14.5"
              fontWeight="800"
              fill="#1E293B"
              style={{ fontFamily: 'Outfit, sans-serif' }}
            >
              2027
            </text>
          </g>

          {/* Dynamic Goal Checkpoints + Climbing Hiker — Positioned Strictly by % Progress ON the Trail! */}
          {(() => {
            const entries = goals
              .map((goal, originalIdx) => ({
                goal,
                stats: getGoalComputedPct(goal),
                originalIdx,
              }))
              .sort((a, b) => a.stats.pct - b.stats.pct || a.originalIdx - b.originalIdx);

            // 1) Map each goal's raw trail elevation directly from its advancement percentage:
            //    0% -> bottom-left base (t=0.075), 100% -> snow summit (t=0.90)
            const MIN_T = 0.075;
            const MAX_T = 0.9;
            const rawTs = entries.map((e) => MIN_T + (e.stats.pct / 100) * (MAX_T - MIN_T));

            // 2) Gently separate tied or very close % dots while preserving true % order & closeness
            const placedTs = [...rawTs];
            const minDotGap = entries.length > 1 ? Math.min(0.078, (MAX_T - MIN_T) / (entries.length * 1.12)) : 0;
            for (let iter = 0; iter < 18; iter++) {
              for (let i = 0; i < placedTs.length - 1; i++) {
                const diff = placedTs[i + 1] - placedTs[i];
                if (diff < minDotGap) {
                  const push = (minDotGap - diff) / 2;
                  placedTs[i] = Math.max(MIN_T, placedTs[i] - push);
                  placedTs[i + 1] = Math.min(MAX_T, placedTs[i + 1] + push);
                }
              }
              // Pull lightly back toward each goal's true % position so isolated goals stay exact
              for (let i = 0; i < placedTs.length; i++) {
                placedTs[i] += (rawTs[i] - placedTs[i]) * 0.14;
                placedTs[i] = Math.max(MIN_T, Math.min(MAX_T, placedTs[i]));
              }
            }
            // Final strict monotonicity pass so dots never overlap even with many identical %
            for (let i = 1; i < placedTs.length; i++) {
              if (placedTs[i] < placedTs[i - 1] + minDotGap) {
                placedTs[i] = Math.min(MAX_T, placedTs[i - 1] + minDotGap);
              }
            }
            for (let i = placedTs.length - 2; i >= 0; i--) {
              if (placedTs[i] > placedTs[i + 1] - minDotGap) {
                placedTs[i] = Math.max(MIN_T, placedTs[i + 1] - minDotGap);
              }
            }

            // 3) Compute collision-free pill rects & staggered flagpole heights when multiple goals share close %
            type PlacedBox = { x1: number; x2: number; y1: number; y2: number };
            const placedBoxes: PlacedBox[] = [];
            const flagLayouts = entries.map((entry, idx) => {
              const t = placedTs[idx];
              const pt = evalSummitTrail(t);
              const shortTitle = entry.goal.title.length > 14 ? `${entry.goal.title.slice(0, 13)}…` : entry.goal.title;
              const labelFull = `${entry.stats.pct}% · ${shortTitle}`;
              const pillW = Math.min(156, Math.max(92, Math.round(labelFull.length * 6.5 + 24)));
              const pillH = 24;

              let pillOffsetX = -pillW / 2 + 4;
              if (pt.x + pillOffsetX < 24) pillOffsetX = 24 - pt.x;
              if (pt.x + pillOffsetX + pillW > 1012) pillOffsetX = 1012 - pillW - pt.x;

              // Try default flagpole height first; if pills overlap horizontally & vertically, lift pole cleanly
              const candidateHeights = [42, 72, 102];
              let chosenPoleH = 42;
              let chosenPillY = -42 - 30; // top of pill relative to dot
              for (const h of candidateHeights) {
                const relPillY = -h - 30;
                const absY1 = pt.y + relPillY;
                const absY2 = absY1 + pillH;
                const absX1 = pt.x + pillOffsetX;
                const absX2 = absX1 + pillW;
                if (absY1 < 12) continue;
                const collides = placedBoxes.some(
                  (b) => absX1 < b.x2 + 6 && absX2 + 6 > b.x1 && absY1 < b.y2 + 4 && absY2 + 4 > b.y1
                );
                if (!collides) {
                  chosenPoleH = h;
                  chosenPillY = relPillY;
                  break;
                }
              }

              // If near the very top (snow peak) and all upward heights collided, nudge pill cleanly to the left of the flagpole
              const finalAbsY1 = pt.y + chosenPillY;
              const finalAbsX1 = pt.x + pillOffsetX;
              const stillCollides = placedBoxes.some(
                (b) =>
                  finalAbsX1 < b.x2 + 4 &&
                  finalAbsX1 + pillW + 4 > b.x1 &&
                  finalAbsY1 < b.y2 + 3 &&
                  finalAbsY1 + pillH + 3 > b.y1
              );
              if (stillCollides && pt.y < 145) {
                pillOffsetX = Math.max(24 - pt.x, -pillW - 14);
                chosenPoleH = 38;
                chosenPillY = -36;
              }

              placedBoxes.push({
                x1: pt.x + pillOffsetX,
                x2: pt.x + pillOffsetX + pillW,
                y1: pt.y + chosenPillY,
                y2: pt.y + chosenPillY + pillH,
              });

              return {
                ...entry,
                t,
                pt,
                shortTitle,
                pillW,
                pillOffsetX,
                poleH: chosenPoleH,
                pillRelY: chosenPillY,
              };
            });

            // 4) Place the climbing hiker at the true average climb percentage,
            //    nudging slightly into the nearest open gap on the trail if a dot sits right there!
            const targetHikerT = MIN_T + (avgClimbPct / 100) * (MAX_T - MIN_T);
            let hikerT = targetHikerT;
            const dotClearance = 0.044;
            if (placedTs.some((ft) => Math.abs(ft - hikerT) < dotClearance)) {
              const gaps: number[] = [];
              if (placedTs.length > 0 && placedTs[0] > 0.12) {
                gaps.push(Math.max(0.06, placedTs[0] - 0.055));
              }
              for (let i = 0; i < placedTs.length - 1; i++) {
                const span = placedTs[i + 1] - placedTs[i];
                if (span >= 0.07) {
                  gaps.push(placedTs[i] + span * 0.5);
                }
              }
              if (placedTs.length > 0 && placedTs[placedTs.length - 1] < 0.89) {
                gaps.push(Math.min(0.93, placedTs[placedTs.length - 1] + 0.052));
              }
              if (gaps.length > 0) {
                hikerT = gaps.reduce((best, cand) =>
                  Math.abs(cand - targetHikerT) < Math.abs(best - targetHikerT) ? cand : best
                );
              }
            }
            const hikerPt = evalSummitTrail(hikerT);

            return (
              <>
                {/* Animated Climbing Hiker Character Directly ON the Trail */}
                <g transform={`translate(${hikerPt.x}, ${hikerPt.y})`} pointerEvents="none">
                  <g className="animate-hiker-climb">
                    <g transform="scale(1.16)">
                      {/* Ground contact shadow on the trail */}
                      <ellipse cx="1" cy="0" rx="10" ry="2.6" fill="rgba(30, 41, 59, 0.22)" />
                      {/* Trekking pole planted ahead on the slope */}
                      <line x1="8.5" y1="-17" x2="15.5" y2="-0.5" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
                      <line x1="12.8" y1="-5.2" x2="16.2" y2="-4.2" stroke="#334155" strokeWidth="1.4" strokeLinecap="round" />
                      {/* Back leg pushing off */}
                      <path d="M-2 -14 L-6.8 -5.5 L-9.2 -1.2" fill="none" stroke="#1E293B" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Front leg stepping uphill */}
                      <path d="M1.2 -14 L5.8 -8.2 L4.6 -1.4" fill="none" stroke="#1E293B" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Bright yellow hiking backpack */}
                      <rect x="-11.5" y="-26.5" width="7.8" height="13.2" rx="3.2" fill="#F5C439" stroke="#D99B16" strokeWidth="0.9" />
                      <path d="M-11 -22.5 L-4.2 -22.5" stroke="#D99B16" strokeWidth="1" />
                      {/* Coral-red hiking jacket torso leaning uphill */}
                      <path d="M-4.2 -26.5 C-3.2 -28.2 3.2 -28.2 4.6 -25.8 L5.2 -14.2 C5.2 -12.6 -3.8 -12.6 -4.2 -14.4 Z" fill="#E95757" />
                      {/* Backpack strap */}
                      <path d="M-3.5 -26 L-1.2 -15" stroke="#F5C439" strokeWidth="1.4" strokeLinecap="round" />
                      {/* Forward arm holding trekking pole */}
                      <path d="M2.5 -23.5 L8.8 -17" fill="none" stroke="#D94545" strokeWidth="3" strokeLinecap="round" />
                      <circle cx="9.2" cy="-16.8" r="1.9" fill="#F7C5A8" />
                      {/* Head */}
                      <circle cx="0.6" cy="-31.8" r="5" fill="#F7C5A8" />
                      {/* Blue beanie with cuff */}
                      <path d="M-4.6 -33.2 C-4.2 -38.8 5.2 -38.8 5.8 -33.2 Z" fill="#2563EB" />
                      <rect x="-5" y="-34.2" width="11.2" height="2.8" rx="1.4" fill="#3B82F6" />
                      <circle cx="0.6" cy="-37.8" r="1.5" fill="#1D4ED8" />
                    </g>
                  </g>
                </g>

                {/* Goal Checkpoint Circles, Triangular Pennant Flags & Floating White Pills */}
                {flagLayouts.map(({ goal: g, stats: gStats, pt, shortTitle, pillW, pillOffsetX, poleH, pillRelY }) => (
                  <g
                    key={g.id}
                    transform={`translate(${pt.x}, ${pt.y})`}
                    onClick={() => setFocusedGoalId(g.id)}
                    className="cursor-pointer group"
                  >
                    {/* Thin dark flagpole rising directly from the checkpoint circle */}
                    <line
                      x1="0"
                      y1="-7"
                      x2="0"
                      y2={-poleH}
                      stroke="#27344D"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                    />
                    {/* Triangular colored pennant flag pointing right */}
                    <path
                      d={`M0 ${-poleH} L28 ${-poleH + 6.5} L0 ${-poleH + 13} Z`}
                      fill={g.color}
                    />

                    {/* White checkpoint ring with colored border dead-center ON the trail */}
                    <circle cx="0" cy="0" r="11" fill={g.color} opacity="0.18" />
                    <circle cx="0" cy="0" r="7" fill="#FFFFFF" stroke={g.color} strokeWidth="3.2" />

                    {/* Floating crisp white pill ("XX% · Goal title") */}
                    <g transform={`translate(${pillOffsetX}, ${pillRelY})`} filter="url(#pillShadow)">
                      <rect
                        x="0"
                        y="0"
                        width={pillW}
                        height="24"
                        rx="12"
                        fill="#FFFFFF"
                      />
                      <text
                        x={pillW / 2}
                        y="15.5"
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        fill="#1E293B"
                        style={{ fontFamily: 'DM Sans, sans-serif' }}
                      >
                        <tspan fontWeight="800" fill="#0F172A">
                          {gStats.pct}%
                        </tspan>
                        <tspan fill="#94A3B8"> · </tspan>
                        <tspan>{shortTitle}</tspan>
                      </text>
                    </g>
                  </g>
                ))}
              </>
            );
          })()}
        </svg>
        </div>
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

                      <div className="flex items-center gap-1.5 text-[10.5px] font-medium tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                        <Calendar size={11} />
                        <span>Created {getGoalCreatedDateFR(goal)}</span>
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
