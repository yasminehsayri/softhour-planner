import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  BarChart3,
  Check,
  Flame,
  Heart,
  Home,
  Laptop,
  Pencil,
  PiggyBank,
  Plane,
  Plus,
  Shield,
  Sparkles,
  Target,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import type {
  BudgetCategory,
  FinanceEntry,
  SavingsJarColor,
  SavingsJarGoal,
  SavingsJarIcon,
} from '../types';
import { formatDateFR } from '../utils/domain';
import { soundEngine } from '../utils/soundEngine';

interface MoneyViewProps {
  budgets: BudgetCategory[];
  dailySpend: number[];
  noSpendDays: number[];
  savingsJars: SavingsJarGoal[];
  savingsGoalPct: number;
  financeEntries: FinanceEntry[];
  onChangeSavingsGoalPct: (pct: number) => void;
  onToggleNoSpendDay: (day: number) => void;
  onLogExpense: (categoryId: string, amount: number) => void;
  onAddFinanceEntry: (entry: Omit<FinanceEntry, 'id'>) => void;
  onDeleteFinanceEntry: (id: string) => void;
  onDepositToJar: (jarId: string, amount: number, source: 'revenue' | 'cash') => void;
  onCreateSavingsJar: (jar: Omit<SavingsJarGoal, 'id'>) => void;
  onUpdateSavingsJar: (id: string, patch: Partial<Omit<SavingsJarGoal, 'id'>>) => void;
  onDeleteSavingsJar: (id: string) => void;
}

const LAST_6_MONTHS = [
  { label: 'Jul', total: 1640 },
  { label: 'Aug', total: 1820 },
  { label: 'Sep', total: 1490 },
  { label: 'Oct', total: 1710 },
  { label: 'Nov', total: 1580 },
  { label: 'Dec', total: 1361.17, current: true },
];

const JAR_THEMES: Record<
  SavingsJarColor,
  {
    label: string;
    top: string;
    bottom: string;
    tintBg: string;
    accent: string;
    stroke: string;
  }
> = {
  emerald: {
    label: 'Sage',
    top: '#86C89B',
    bottom: '#4B8E66',
    tintBg: 'rgba(134, 200, 155, 0.14)',
    accent: '#3F7D58',
    stroke: '#A8C7B4',
  },
  rose: {
    label: 'Rose',
    top: '#E79CAE',
    bottom: '#B95E74',
    tintBg: 'rgba(229, 140, 160, 0.14)',
    accent: '#B4536A',
    stroke: '#D9B6BF',
  },
  gold: {
    label: 'Honey',
    top: '#F0CA73',
    bottom: '#C79233',
    tintBg: 'rgba(240, 202, 115, 0.16)',
    accent: '#A97820',
    stroke: '#DAC8A2',
  },
  sky: {
    label: 'Sky',
    top: '#8ABCE0',
    bottom: '#4C82AC',
    tintBg: 'rgba(138, 188, 224, 0.15)',
    accent: '#3F729B',
    stroke: '#AFC8DC',
  },
  lavender: {
    label: 'Lilac',
    top: '#B5A1DC',
    bottom: '#7D65B0',
    tintBg: 'rgba(181, 161, 220, 0.15)',
    accent: '#6F57A0',
    stroke: '#C5B8DC',
  },
};

const JAR_ICONS: Record<SavingsJarIcon, { label: string; Icon: React.FC<{ size?: number }> }> = {
  shield: { label: 'Safety', Icon: Shield },
  plane: { label: 'Travel', Icon: Plane },
  laptop: { label: 'Tech', Icon: Laptop },
  home: { label: 'Home', Icon: Home },
  sparkles: { label: 'Dream', Icon: Sparkles },
  heart: { label: 'Self', Icon: Heart },
};

const SAVINGS_RATE_OPTIONS = [15, 20, 30, 40];

function getJarMotivation(pct: number, left: number, monthlyTarget: number): string {
  if (pct >= 100) return 'Goal funded! You made this dream real.';
  const monthsLeft = monthlyTarget > 0 ? Math.max(1, Math.ceil(left / monthlyTarget)) : null;
  const eta = monthsLeft ? ` · ~${monthsLeft} mo at $${monthlyTarget}/mo` : '';
  if (pct >= 80) return `Final stretch — only $${left.toLocaleString()} to go!${eta}`;
  if (pct >= 50) return `Over halfway! Momentum is on your side${eta}`;
  if (pct >= 25) return `Great traction — keep feeding this jar${eta}`;
  if (pct > 0) return `First coins are in — every deposit builds the habit${eta}`;
  return `Drop your first coin to spark this goal${eta}`;
}

function getSaverRank(rate: number): { title: string; subtitle: string; color: string } {
  if (rate >= 30) {
    return {
      title: 'Future-Proof Master',
      subtitle: 'Saving 30%+ of your income — extraordinary momentum!',
      color: '#3F7D58',
    };
  }
  if (rate >= 20) {
    return {
      title: 'Momentum Maker',
      subtitle: 'Hitting the golden 20%+ savings benchmark this month.',
      color: '#4C82AC',
    };
  }
  if (rate >= 10) {
    return {
      title: 'Steady Builder',
      subtitle: 'Strong consistency — a few more deposits reach 20%.',
      color: '#B88428',
    };
  }
  return {
    title: 'Seed Starter',
    subtitle: 'Every small deposit plants tomorrow’s freedom.',
    color: '#B4536A',
  };
}

interface SavingsGoalJarCardProps {
  jar: SavingsJarGoal;
  isAnimating: boolean;
  onDeposit: (jar: SavingsJarGoal, amount: number, source: 'revenue' | 'cash') => void;
  onEdit: (jar: SavingsJarGoal) => void;
  onDelete: (id: string) => void;
}

const SavingsGoalJarCard: React.FC<SavingsGoalJarCardProps> = ({
  jar,
  isAnimating,
  onDeposit,
  onEdit,
  onDelete,
}) => {
  const [source, setSource] = useState<'revenue' | 'cash'>('revenue');
  const [customAmt, setCustomAmt] = useState('');

  const palette = JAR_THEMES[jar.color] || JAR_THEMES.emerald;
  const IconComp = (JAR_ICONS[jar.icon] || JAR_ICONS.sparkles).Icon;

  const pct = Math.min(100, Math.round((jar.saved / Math.max(1, jar.target)) * 100));
  const left = Math.max(0, jar.target - jar.saved);
  const isFunded = jar.saved >= jar.target;
  const clipId = `jar-clip-${jar.id}`;
  const gradId = `jar-grad-${jar.id}`;

  // Dynamic stacked coins based on progress (2 to 10 coins)
  const coinCoords = [
    { cx: 31, cy: 136 },
    { cx: 47, cy: 136 },
    { cx: 64, cy: 136 },
    { cx: 80, cy: 136 },
    { cx: 39, cy: 130 },
    { cx: 56, cy: 130 },
    { cx: 72, cy: 130 },
    { cx: 48, cy: 124 },
    { cx: 64, cy: 124 },
    { cx: 56, cy: 118 },
  ];
  const visibleCoins = Math.max(
    jar.saved > 0 ? 2 : 0,
    Math.min(coinCoords.length, Math.ceil((pct / 100) * coinCoords.length))
  );

  const liquidY = 142 - (pct / 100) * 102;
  const motivation = getJarMotivation(pct, left, jar.monthlyTarget);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(customAmt);
    if (isNaN(num) || num <= 0) return;
    onDeposit(jar, num, source);
    setCustomAmt('');
  };

  return (
    <div
      className={`soft-card p-5 flex flex-col justify-between gap-3.5 transition-transform duration-200 ${
        isAnimating ? 'animate-jar-pulse' : ''
      }`}
      style={{
        borderColor: isFunded ? palette.accent : undefined,
        boxShadow: isFunded ? `0 8px 26px -12px ${palette.accent}55` : undefined,
      }}
    >
      {/* Top Bar: Goal Badge + Edit/Delete */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 mt-0.5"
            style={{ backgroundColor: palette.tintBg, color: palette.accent }}
          >
            <IconComp size={17} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="font-serif-display text-[22px] leading-tight truncate" style={{ color: 'var(--ink-primary)' }}>
                {jar.name}
              </h3>
              {isFunded && (
                <span
                  className="px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: palette.accent }}
                >
                  Funded
                </span>
              )}
            </div>
            {jar.note && (
              <p className="text-[11px] truncate mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                {jar.note}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(jar)}
            aria-label={`Edit ${jar.name}`}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--ink-muted)' }}
          >
            <Pencil size={12} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(jar.id)}
            aria-label={`Delete ${jar.name}`}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] hover:text-red-500 cursor-pointer"
            style={{ color: 'var(--ink-muted)' }}
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Center: Animated Glass Jar + Stats */}
      <div className="flex items-center gap-4">
        <svg width="106" height="148" viewBox="0 0 112 148" className="shrink-0 overflow-visible">
          <defs>
            <clipPath id={clipId}>
              <path d="M24 34 L88 34 L94 48 L94 128 C94 136 88 142 80 142 L32 142 C24 142 18 136 18 128 L18 48 Z" />
            </clipPath>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.top} stopOpacity="0.92" />
              <stop offset="100%" stopColor={palette.bottom} stopOpacity="0.96" />
            </linearGradient>
          </defs>

          {/* Animated Falling Gold Coin when depositing (nested <g> avoids SVG/CSS transform conflict) */}
          {isAnimating && (
            <g transform="translate(56, 16)">
              <g className="animate-coin-drop">
                <circle cx="0" cy="0" r="8" fill="#F6CE5B" stroke="#C59122" strokeWidth="1.4" />
                <text x="0" y="3.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#8C6210">
                  $
                </text>
              </g>
            </g>
          )}

          {/* Sparkles above jar on deposit */}
          {isAnimating && (
            <>
              <g transform="translate(26, 20)">
                <g className="animate-jar-sparkle">
                  <path d="M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5 Z" fill="#F2C85B" />
                </g>
              </g>
              <g transform="translate(86, 16)">
                <g className="animate-jar-sparkle">
                  <path d="M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3 Z" fill={palette.top} />
                </g>
              </g>
            </>
          )}

          {/* Brushed Gold Lid with Coin Slot */}
          <rect x="28" y="10" width="56" height="16" rx="4.5" fill="#E3B95A" stroke="#BA8F34" strokeWidth="1.2" />
          <rect x="31" y="12" width="50" height="3" rx="1.5" fill="#F7DC91" opacity="0.65" />
          <rect x="43" y="17" width="26" height="3.2" rx="1.6" fill="#6F5115" opacity="0.7" />

          {/* Jar Glass Back Tint */}
          <path
            d="M24 28 L88 28 L94 46 L94 128 C94 136 88 142 80 142 L32 142 C24 142 18 136 18 128 L18 46 Z"
            fill={palette.tintBg}
          />

          {/* Liquid + Meniscus + Coins */}
          <g clipPath={`url(#${clipId})`}>
            <rect
              x="14"
              y={liquidY}
              width="84"
              height="120"
              fill={`url(#${gradId})`}
              style={{ transition: 'y 520ms cubic-bezier(0.23, 1, 0.32, 1)' }}
            />
            {pct > 0 && (
              <ellipse
                cx="56"
                cy={liquidY}
                rx="38"
                ry="3.6"
                fill="#FFFFFF"
                opacity="0.34"
                style={{ transition: 'cy 520ms cubic-bezier(0.23, 1, 0.32, 1)' }}
              />
            )}

            {/* Gleaming Stacked Gold Coins */}
            {coinCoords.slice(0, visibleCoins).map((c, idx) => (
              <g key={idx}>
                <ellipse
                  cx={c.cx}
                  cy={c.cy}
                  rx="7.2"
                  ry="3"
                  fill="#F4CA5E"
                  stroke="#C49326"
                  strokeWidth="0.9"
                />
                <ellipse cx={c.cx - 1.5} cy={c.cy - 0.8} rx="2.6" ry="0.9" fill="#FFF3C2" opacity="0.7" />
              </g>
            ))}
          </g>

          {/* Milestone Tick Marks on Glass (25%, 50%, 75%) */}
          {[25, 50, 75].map((mark) => {
            const y = 142 - (mark / 100) * 102;
            const reached = pct >= mark;
            return (
              <g key={mark}>
                <line
                  x1="83"
                  y1={y}
                  x2="92"
                  y2={y}
                  stroke={reached ? '#FFFFFF' : palette.stroke}
                  strokeWidth={reached ? '1.6' : '1.1'}
                  strokeLinecap="round"
                  opacity={reached ? 0.9 : 0.6}
                />
              </g>
            );
          })}

          {/* Crystal Glass Outline & Highlights */}
          <path
            d="M24 28 L88 28 L94 46 L94 128 C94 136 88 142 80 142 L32 142 C24 142 18 136 18 128 L18 46 Z"
            fill="none"
            stroke={palette.stroke}
            strokeWidth="1.8"
          />
          <path d="M26 50 L26 125" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" opacity="0.58" />
          <path d="M32 54 L32 82" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.32" />

          {/* Tilted FUNDED Celebration Stamp */}
          {isFunded && (
            <g transform="translate(56, 86) rotate(-13)">
              <rect
                x="-35"
                y="-12"
                width="70"
                height="24"
                rx="5"
                fill="#FFFDF8"
                stroke={palette.accent}
                strokeWidth="2"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                letterSpacing="1"
                fill={palette.accent}
              >
                FUNDED
              </text>
            </g>
          )}
        </svg>

        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <div className="font-serif-display text-[30px] leading-none tabular-nums" style={{ color: 'var(--ink-primary)' }}>
              ${jar.saved.toLocaleString()}
            </div>
            <div className="text-[11.5px] font-semibold mt-1 tabular-nums flex items-center justify-between" style={{ color: 'var(--ink-secondary)' }}>
              <span>of ${jar.target.toLocaleString()}</span>
              <span style={{ color: palette.accent }}>{pct}%</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${pct}%`, backgroundColor: palette.bottom }}
            />
          </div>

          {/* 4 Milestone Pips */}
          <div className="grid grid-cols-4 gap-1">
            {[25, 50, 75, 100].map((m) => {
              const hit = pct >= m;
              return (
                <div
                  key={m}
                  className="py-0.5 rounded-full text-[9.5px] font-bold flex items-center justify-center gap-0.5 tabular-nums transition-colors"
                  style={{
                    backgroundColor: hit ? palette.tintBg : 'var(--bg-card-soft)',
                    color: hit ? palette.accent : 'var(--ink-muted)',
                  }}
                >
                  {hit && <Check size={9} strokeWidth={3} />}
                  <span>{m}%</span>
                </div>
              );
            })}
          </div>

          {/* Deadline + Motivating Copy */}
          <p className="text-[11px] leading-snug" style={{ color: 'var(--ink-secondary)' }}>
            {motivation}
          </p>
          {jar.deadline && (
            <div className="text-[10px] font-medium tabular-nums" style={{ color: 'var(--ink-muted)' }}>
              Target date: {formatDateFR(jar.deadline)}
            </div>
          )}
        </div>
      </div>

      {/* Deposit Controls: Source Toggle + Quick Chips + Custom Amount */}
      <div className="pt-2.5 border-t space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div
            className="inline-flex items-center rounded-full p-0.5 text-[10.5px] font-semibold"
            style={{ backgroundColor: 'var(--bg-card-soft)' }}
          >
            <button
              type="button"
              onClick={() => setSource('revenue')}
              className="px-2.5 py-1 rounded-full transition-colors cursor-pointer"
              style={{
                backgroundColor: source === 'revenue' ? 'var(--bg-card)' : 'transparent',
                color: source === 'revenue' ? 'var(--ink-primary)' : 'var(--ink-muted)',
              }}
            >
              From Income
            </button>
            <button
              type="button"
              onClick={() => setSource('cash')}
              className="px-2.5 py-1 rounded-full transition-colors cursor-pointer"
              style={{
                backgroundColor: source === 'cash' ? 'var(--bg-card)' : 'transparent',
                color: source === 'cash' ? 'var(--ink-primary)' : 'var(--ink-muted)',
              }}
            >
              Own Cash
            </button>
          </div>

          <div className="flex items-center gap-1">
            {[10, 25, 100].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => onDeposit(jar, amt, source)}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold transition-transform active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: palette.tintBg,
                  color: palette.accent,
                }}
              >
                +${amt}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleCustomSubmit} className="flex items-center gap-1.5">
          <input
            type="number"
            step="1"
            min="1"
            value={customAmt}
            onChange={(e) => setCustomAmt(e.target.value)}
            placeholder={`Custom deposit to ${jar.name.split(' ')[0]} ($)`}
            className="flex-1 min-w-0 px-3 py-1.5 rounded-xl text-[11.5px] outline-none tabular-nums"
            style={{
              backgroundColor: 'var(--bg-card-soft)',
              color: 'var(--ink-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-xl text-[11.5px] font-semibold text-white cursor-pointer active:scale-95 transition-transform shrink-0"
            style={{ backgroundColor: palette.accent }}
          >
            Drop coin
          </button>
        </form>
      </div>
    </div>
  );
};

export const MoneyView: React.FC<MoneyViewProps> = ({
  budgets,
  dailySpend,
  noSpendDays,
  savingsJars,
  savingsGoalPct,
  financeEntries,
  onChangeSavingsGoalPct,
  onToggleNoSpendDay,
  onLogExpense,
  onAddFinanceEntry,
  onDeleteFinanceEntry,
  onDepositToJar,
  onCreateSavingsJar,
  onUpdateSavingsJar,
  onDeleteSavingsJar,
}) => {
  const [hoveredSlice, setHoveredSlice] = useState<BudgetCategory | null>(null);
  const [animatingJarId, setAnimatingJarId] = useState<string | null>(null);
  const [celebrationToast, setCelebrationToast] = useState<{ title: string; subtitle: string; color: string } | null>(
    null
  );

  // Quick-save target jar selector inside "What to Save" banner
  const [quickSaveJarId, setQuickSaveJarId] = useState<string>(savingsJars[0]?.id || '');

  // Create / Edit Savings Jar Modal state
  const [jarModalOpen, setJarModalOpen] = useState(false);
  const [editingJarId, setEditingJarId] = useState<string | null>(null);
  const [jarName, setJarName] = useState('');
  const [jarTarget, setJarTarget] = useState('1500');
  const [jarSaved, setJarSaved] = useState('0');
  const [jarMonthly, setJarMonthly] = useState('150');
  const [jarDeadline, setJarDeadline] = useState('');
  const [jarNote, setJarNote] = useState('');
  const [jarColor, setJarColor] = useState<SavingsJarColor>('emerald');
  const [jarIcon, setJarIcon] = useState<SavingsJarIcon>('sparkles');

  // Full Incomes / Expenses / Savings Ledger state
  const [txType, setTxType] = useState<'expense' | 'revenue' | 'savings'>('expense');
  const [txLabel, setTxLabel] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txCat, setTxCat] = useState('Food & Drink');
  const [txSource, setTxSource] = useState<'revenue' | 'cash'>('revenue');
  const [txJarId, setTxJarId] = useState<string>(savingsJars[0]?.id || '');
  const [txFilter, setTxFilter] = useState<'all' | 'revenue' | 'expense' | 'savings'>('all');
  const [dashboardOpen, setDashboardOpen] = useState(false);

  const activeQuickJarId = savingsJars.some((j) => j.id === quickSaveJarId)
    ? quickSaveJarId
    : savingsJars[0]?.id || '';

  const activeTxJarId = savingsJars.some((j) => j.id === txJarId)
    ? txJarId
    : savingsJars[0]?.id || '';

  const ledgerStats = useMemo(() => {
    let incomes = 0;
    let incomeCount = 0;
    let expenses = 0;
    let savings = 0;
    let savingsFromRevenue = 0;
    let savingsFromCash = 0;

    financeEntries.forEach((e) => {
      const amt = Number(e.amount) || 0;
      if (e.type === 'revenue') {
        incomes += amt;
        incomeCount += 1;
      } else if (e.type === 'savings') {
        savings += amt;
        if ((e.source || 'revenue') === 'revenue') savingsFromRevenue += amt;
        else savingsFromCash += amt;
      } else {
        expenses += amt;
      }
    });

    const balance = incomes - expenses - savingsFromRevenue;
    const savingsRate = incomes > 0 ? Math.round((savings / incomes) * 100) : 0;
    const expenseRate = incomes > 0 ? Math.round((expenses / incomes) * 100) : 0;
    const monthlySaveTarget = Math.round(incomes * (savingsGoalPct / 100));
    const leftToSaveThisMonth = Math.max(0, monthlySaveTarget - savings);
    const monthlySavePct =
      monthlySaveTarget > 0 ? Math.min(100, Math.round((savings / monthlySaveTarget) * 100)) : 0;
    const safeToSpend = Math.max(0, balance - leftToSaveThisMonth);

    const topExpenses = financeEntries
      .filter((e) => e.type === 'expense')
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    return {
      incomes,
      incomeCount,
      expenses,
      savings,
      savingsFromRevenue,
      savingsFromCash,
      balance,
      savingsRate,
      expenseRate,
      monthlySaveTarget,
      leftToSaveThisMonth,
      monthlySavePct,
      safeToSpend,
      topExpenses,
    };
  }, [financeEntries, savingsGoalPct]);

  const totalAcrossJars = useMemo(
    () => savingsJars.reduce((sum, j) => sum + j.saved, 0),
    [savingsJars]
  );
  const totalTargetsAcrossJars = useMemo(
    () => savingsJars.reduce((sum, j) => sum + j.target, 0),
    [savingsJars]
  );
  const fundedJarsCount = useMemo(
    () => savingsJars.filter((j) => j.saved >= j.target).length,
    [savingsJars]
  );

  const saverRank = useMemo(() => getSaverRank(ledgerStats.savingsRate), [ledgerStats.savingsRate]);

  const filteredEntries = useMemo(() => {
    if (txFilter === 'all') return financeEntries;
    return financeEntries.filter((e) => e.type === txFilter);
  }, [financeEntries, txFilter]);

  const jarMap = useMemo(() => {
    const map: Record<string, SavingsJarGoal> = {};
    savingsJars.forEach((j) => {
      map[j.id] = j;
    });
    return map;
  }, [savingsJars]);

  const triggerJarDeposit = (jar: SavingsJarGoal, amount: number, source: 'revenue' | 'cash') => {
    if (amount <= 0) return;
    const prevPct = Math.round((jar.saved / Math.max(1, jar.target)) * 100);
    const nextSaved = jar.saved + amount;
    const nextPct = Math.min(100, Math.round((nextSaved / Math.max(1, jar.target)) * 100));

    onDepositToJar(jar.id, amount, source);
    setAnimatingJarId(jar.id);
    window.setTimeout(() => setAnimatingJarId((cur) => (cur === jar.id ? null : cur)), 850);

    soundEngine.playChimeAlarm();

    const palette = JAR_THEMES[jar.color] || JAR_THEMES.emerald;
    if (prevPct < 100 && nextPct >= 100) {
      setCelebrationToast({
        title: `${jar.name} 100% FUNDED!`,
        subtitle: `You hit $${jar.target.toLocaleString()} · +50 XP unlocked!`,
        color: palette.accent,
      });
    } else if (
      (prevPct < 75 && nextPct >= 75) ||
      (prevPct < 50 && nextPct >= 50) ||
      (prevPct < 25 && nextPct >= 25)
    ) {
      const milestone = nextPct >= 75 ? 75 : nextPct >= 50 ? 50 : 25;
      setCelebrationToast({
        title: `${milestone}% Milestone on ${jar.name}!`,
        subtitle: `+$${amount.toLocaleString()} added · +15 XP`,
        color: palette.accent,
      });
    } else {
      setCelebrationToast({
        title: `+$${amount.toLocaleString()} into ${jar.name}`,
        subtitle: `${source === 'revenue' ? 'From Income' : 'Own Cash'} · +15 XP`,
        color: palette.accent,
      });
    }
    window.setTimeout(() => setCelebrationToast(null), 3200);
  };

  const handleAddLedgerTx = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(txAmount);
    if (!txLabel.trim() || isNaN(num) || num <= 0) return;
    const todayIso = new Date().toISOString().slice(0, 10);

    if (txType === 'savings' && activeTxJarId && jarMap[activeTxJarId]) {
      triggerJarDeposit(jarMap[activeTxJarId], num, txSource);
    } else {
      onAddFinanceEntry({
        type: txType,
        label: txLabel.trim(),
        amount: num,
        category: txType === 'revenue' ? 'Income' : txType === 'savings' ? 'Savings' : txCat,
        source: txType === 'savings' ? txSource : undefined,
        jarId: txType === 'savings' ? activeTxJarId || undefined : undefined,
        date: todayIso,
      });
      if (txType === 'expense') {
        const matched = budgets.find((b) => b.name === txCat);
        if (matched) onLogExpense(matched.id, num);
      }
    }

    setTxLabel('');
    setTxAmount('');
  };

  const openCreateJarModal = () => {
    setEditingJarId(null);
    setJarName('');
    setJarTarget('1500');
    setJarSaved('0');
    setJarMonthly('200');
    setJarDeadline('');
    setJarNote('');
    setJarColor('rose');
    setJarIcon('plane');
    setJarModalOpen(true);
  };

  const openEditJarModal = (jar: SavingsJarGoal) => {
    setEditingJarId(jar.id);
    setJarName(jar.name);
    setJarTarget(String(jar.target));
    setJarSaved(String(jar.saved));
    setJarMonthly(String(jar.monthlyTarget));
    setJarDeadline(jar.deadline || '');
    setJarNote(jar.note || '');
    setJarColor(jar.color);
    setJarIcon(jar.icon);
    setJarModalOpen(true);
  };

  const handleSaveJarModal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Math.max(10, parseFloat(jarTarget) || 1000);
    const savedNum = Math.max(0, parseFloat(jarSaved) || 0);
    const monthlyNum = Math.max(0, parseFloat(jarMonthly) || 100);
    if (!jarName.trim()) return;

    if (editingJarId) {
      onUpdateSavingsJar(editingJarId, {
        name: jarName.trim(),
        target: targetNum,
        saved: savedNum,
        monthlyTarget: monthlyNum,
        deadline: jarDeadline || undefined,
        note: jarNote.trim() || undefined,
        color: jarColor,
        icon: jarIcon,
      });
    } else {
      onCreateSavingsJar({
        name: jarName.trim(),
        target: targetNum,
        saved: savedNum,
        monthlyTarget: monthlyNum,
        deadline: jarDeadline || undefined,
        note: jarNote.trim() || undefined,
        color: jarColor,
        icon: jarIcon,
      });
    }
    setJarModalOpen(false);
  };

  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const totalBudget = budgets.reduce((sum, b) => sum + b.budget, 0);
  const remaining = Math.max(0, totalBudget - totalSpent);
  const budgetPct = Math.min(100, Math.round((totalSpent / Math.max(1, totalBudget)) * 100));
  const maxDaily = Math.max(200, ...dailySpend);

  const biggestCat = useMemo(
    () => [...budgets].sort((a, b) => b.spent - a.spent)[0],
    [budgets]
  );

  // Build SVG Donut arcs
  const donutSegments = useMemo(() => {
    const r = 64;
    const circ = 2 * Math.PI * r;
    let accPct = 0;
    return budgets.map((b) => {
      const share = totalSpent > 0 ? b.spent / totalSpent : 0;
      const dashLen = share * circ;
      const offset = -accPct * circ;
      accPct += share;
      return {
        ...b,
        sharePct: Math.round(share * 100),
        dashArray: `${Math.max(2, dashLen - 2)} ${circ}`,
        dashOffset: offset,
      };
    });
  }, [budgets, totalSpent]);

  return (
    <div className="space-y-5 relative">
      {/* Motivating Deposit / Milestone Celebration Toast */}
      {celebrationToast && (
        <div
          className="animate-modal-pop fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl text-white shadow-xl flex items-center gap-3 max-w-xs"
          style={{ backgroundColor: celebrationToast.color }}
        >
          <Sparkles size={18} className="shrink-0" />
          <div>
            <div className="text-[12.5px] font-bold leading-tight">{celebrationToast.title}</div>
            <div className="text-[11px] opacity-90">{celebrationToast.subtitle}</div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
            Money Management
          </p>
          <h1 className="font-serif-display text-[38px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
            December 2026
          </h1>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
            Track your incomes, expenses, what to save each month, and fill dedicated goal jars.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setDashboardOpen(true)}
            className="h-9 px-3.5 rounded-full flex items-center gap-1.5 text-[12px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--ink-primary)' }}
          >
            <BarChart3 size={14} style={{ color: 'var(--accent-rose)' }} />
            <span>Finance Dashboard</span>
          </button>
          <button
            type="button"
            onClick={openCreateJarModal}
            className="h-9 px-4 rounded-full flex items-center gap-1.5 text-[12.5px] font-semibold text-white shadow-sm hover:brightness-105 active:scale-[0.97] transition-transform cursor-pointer"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Plus size={14} />
            <span>Create savings jar</span>
          </button>
        </div>
      </div>

      {/* 1. Complete Financial KPI Strip (Incomes / Expenses / Saved / Available Balance) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="soft-card p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold" style={{ color: 'var(--accent-sage)' }}>
            <span>Total Incomes</span>
            <ArrowDownLeft size={14} />
          </div>
          <div className="font-serif-display text-[30px] leading-tight mt-1 tabular-nums" style={{ color: 'var(--ink-primary)' }}>
            ${ledgerStats.incomes.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10.5px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
            {ledgerStats.incomeCount} income {ledgerStats.incomeCount === 1 ? 'stream' : 'streams'} this month
          </div>
        </div>

        <div className="soft-card p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold" style={{ color: 'var(--accent-rose)' }}>
            <span>Total Expenses</span>
            <ArrowUpRight size={14} />
          </div>
          <div className="font-serif-display text-[30px] leading-tight mt-1 tabular-nums" style={{ color: 'var(--ink-primary)' }}>
            ${ledgerStats.expenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10.5px] mt-0.5 tabular-nums" style={{ color: 'var(--ink-muted)' }}>
            {ledgerStats.expenseRate}% of your monthly income
          </div>
        </div>

        <div className="soft-card p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold" style={{ color: 'var(--accent-blue)' }}>
            <span>Saved This Month</span>
            <PiggyBank size={14} />
          </div>
          <div className="font-serif-display text-[30px] leading-tight mt-1 tabular-nums" style={{ color: 'var(--ink-primary)' }}>
            ${ledgerStats.savings.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] mt-0.5 tabular-nums" style={{ color: 'var(--ink-muted)' }}>
            Income: ${ledgerStats.savingsFromRevenue} · Cash: ${ledgerStats.savingsFromCash}
          </div>
        </div>

        <div className="soft-card p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold" style={{ color: 'var(--accent-mocha)' }}>
            <span>Available Balance</span>
            <Wallet size={14} />
          </div>
          <div className="font-serif-display text-[30px] leading-tight mt-1 tabular-nums" style={{ color: 'var(--ink-primary)' }}>
            ${ledgerStats.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
            Incomes − Expenses − Income Savings
          </div>
        </div>
      </div>

      {/* 2. Motivating "What to Save" Monthly Plan Banner */}
      <div
        className="soft-card p-6 space-y-4"
        style={{
          background:
            'linear-gradient(135deg, rgba(122, 166, 132, 0.12) 0%, rgba(240, 202, 115, 0.08) 55%, var(--bg-card) 100%)',
          borderColor: 'rgba(122, 166, 132, 0.35)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: saverRank.color }}
              >
                <Award size={11} />
                {saverRank.title}
              </span>
              <span className="text-[11px] font-semibold tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                {ledgerStats.savingsRate}% savings rate · {noSpendDays.length} no-spend days
              </span>
            </div>
            <h2 className="font-serif-display text-[28px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              What to save this month:{' '}
              <span style={{ color: 'var(--accent-sage)' }}>
                ${ledgerStats.monthlySaveTarget.toLocaleString()}
              </span>
            </h2>
            <p className="text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              {ledgerStats.leftToSaveThisMonth === 0 ? (
                <span>
                  You crushed your {savingsGoalPct}% monthly savings goal! Every extra dollar accelerates your dreams.
                </span>
              ) : (
                <span>
                  You’ve already saved <strong style={{ color: 'var(--ink-primary)' }}>${ledgerStats.savings.toLocaleString()}</strong> — only{' '}
                  <strong style={{ color: 'var(--accent-sage)' }}>${ledgerStats.leftToSaveThisMonth.toLocaleString()} left</strong> to hit your{' '}
                  {savingsGoalPct}% target. {saverRank.subtitle}
                </span>
              )}
            </p>
          </div>

          {/* Savings Goal Rate Selector */}
          <div className="space-y-1.5">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
              Monthly savings goal
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-full" style={{ backgroundColor: 'var(--bg-card)' }}>
              {SAVINGS_RATE_OPTIONS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onChangeSavingsGoalPct(rate)}
                  className="px-3 py-1 rounded-full text-[11.5px] font-bold transition-colors cursor-pointer tabular-nums"
                  style={{
                    backgroundColor: savingsGoalPct === rate ? 'var(--accent-sage)' : 'transparent',
                    color: savingsGoalPct === rate ? '#FFFFFF' : 'var(--ink-secondary)',
                  }}
                >
                  {rate}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Progress Bar + Quick Action to Close the Remaining Monthly Target */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11.5px] font-semibold tabular-nums">
            <span style={{ color: 'var(--ink-primary)' }}>
              Monthly goal progress: ${ledgerStats.savings.toLocaleString()} / ${ledgerStats.monthlySaveTarget.toLocaleString()}
            </span>
            <span style={{ color: 'var(--accent-sage)' }}>{ledgerStats.monthlySavePct}%</span>
          </div>
          <div className="h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-card)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${ledgerStats.monthlySavePct}%`,
                background: 'linear-gradient(90deg, #7AA684 0%, #4B8E66 100%)',
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-3 text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ backgroundColor: 'var(--bg-card)' }}>
                <Flame size={12} style={{ color: 'var(--accent-rose)' }} />
                Safe to spend: <strong className="tabular-nums" style={{ color: 'var(--ink-primary)' }}>${ledgerStats.safeToSpend.toFixed(0)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ backgroundColor: 'var(--bg-card)' }}>
                <Target size={12} style={{ color: 'var(--accent-sage)' }} />
                Across {savingsJars.length} jars:{' '}
                <strong className="tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                  ${totalAcrossJars.toLocaleString()}
                </strong>{' '}
                / ${totalTargetsAcrossJars.toLocaleString()}
              </span>
            </div>

            {ledgerStats.leftToSaveThisMonth > 0 && savingsJars.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={activeQuickJarId}
                  onChange={(e) => setQuickSaveJarId(e.target.value)}
                  aria-label="Choose jar for quick save"
                  className="px-3 py-1.5 rounded-full text-[11.5px] font-medium outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    color: 'var(--ink-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {savingsJars.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const targetJar = jarMap[activeQuickJarId];
                    if (targetJar) {
                      triggerJarDeposit(targetJar, ledgerStats.leftToSaveThisMonth, 'revenue');
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-full text-[11.5px] font-bold text-white shadow-xs hover:brightness-105 active:scale-95 transition-transform cursor-pointer"
                  style={{ backgroundColor: '#3F7D58' }}
                >
                  Save remaining ${ledgerStats.leftToSaveThisMonth.toLocaleString()} →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Goal-Specific Savings Jars Showcase */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-sage)' }}>
              Dedicated Goal Jars
            </p>
            <h2 className="font-serif-display text-[28px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              Fill a jar for each dream
            </h2>
          </div>
          <div className="flex items-center gap-3 text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
            <span className="tabular-nums">
              <strong style={{ color: 'var(--ink-primary)' }}>${totalAcrossJars.toLocaleString()}</strong> saved ·{' '}
              {fundedJarsCount} of {savingsJars.length} funded
            </span>
            <button
              type="button"
              onClick={openCreateJarModal}
              className="px-3 py-1.5 rounded-full text-[11.5px] font-semibold flex items-center gap-1 hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--ink-primary)',
              }}
            >
              <Plus size={13} />
              <span>New goal jar</span>
            </button>
          </div>
        </div>

        {savingsJars.length === 0 ? (
          <div className="soft-card p-8 text-center space-y-3">
            <p className="font-serif-display text-[22px]" style={{ color: 'var(--ink-primary)' }}>
              Create your first savings jar
            </p>
            <p className="text-[12.5px]" style={{ color: 'var(--ink-secondary)' }}>
              Give your savings a specific purpose — a trip, a safety net, or something you’ve been dreaming about.
            </p>
            <button
              type="button"
              onClick={openCreateJarModal}
              className="px-4 py-2 rounded-full text-[12px] font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              + Create savings jar
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {savingsJars.map((jar) => (
              <SavingsGoalJarCard
                key={jar.id}
                jar={jar}
                isAnimating={animatingJarId === jar.id}
                onDeposit={triggerJarDeposit}
                onEdit={openEditJarModal}
                onDelete={onDeleteSavingsJar}
              />
            ))}
          </div>
        )}
      </div>

      {/* 4. Prominent Transactions & Cash Flow Ledger (Incomes, Expenses, Savings -> Jar) */}
      <div className="soft-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-[26px] leading-none" style={{ color: 'var(--ink-primary)' }}>
              Incomes, Expenses &amp; Savings Ledger
            </h2>
            <p className="text-[11.5px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
              Log an income, expense, or assign savings directly to one of your goal jars.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-full p-1" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'revenue', label: 'Incomes' },
                { id: 'expense', label: 'Expenses' },
                { id: 'savings', label: 'Savings' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTxFilter(f.id)}
                className="px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: txFilter === f.id ? 'var(--bg-card)' : 'transparent',
                  color: txFilter === f.id ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddLedgerTx} className="flex flex-wrap items-center gap-2">
          <select
            value={txType}
            onChange={(e) => setTxType(e.target.value as 'expense' | 'revenue' | 'savings')}
            className="px-3 py-2 rounded-xl text-[12px] font-semibold outline-none shrink-0"
            style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
          >
            <option value="revenue">Income</option>
            <option value="expense">Expense</option>
            <option value="savings">Savings</option>
          </select>

          <input
            value={txLabel}
            onChange={(e) => setTxLabel(e.target.value)}
            placeholder={
              txType === 'revenue'
                ? 'Income source (e.g., Salary, Freelance)...'
                : txType === 'savings'
                ? 'Deposit note (e.g., Weekly goal transfer)...'
                : 'Expense description (e.g., Groceries, Coffee)...'
            }
            className="flex-1 min-w-[200px] px-3 py-2 rounded-xl text-[12.5px] outline-none"
            style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
          />

          <input
            type="number"
            step="0.01"
            value={txAmount}
            onChange={(e) => setTxAmount(e.target.value)}
            placeholder="Amount ($)"
            className="w-28 px-3 py-2 rounded-xl text-[12.5px] outline-none tabular-nums shrink-0"
            style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
          />

          {txType === 'savings' ? (
            <>
              {savingsJars.length > 0 && (
                <select
                  value={activeTxJarId}
                  onChange={(e) => setTxJarId(e.target.value)}
                  className="px-3 py-2 rounded-xl text-[12px] outline-none shrink-0"
                  style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
                >
                  {savingsJars.map((j) => (
                    <option key={j.id} value={j.id}>
                      Jar: {j.name}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={txSource}
                onChange={(e) => setTxSource(e.target.value as 'revenue' | 'cash')}
                className="px-3 py-2 rounded-xl text-[12px] outline-none whitespace-nowrap shrink-0"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
              >
                <option value="revenue">From Income</option>
                <option value="cash">Own Cash</option>
              </select>
            </>
          ) : txType === 'expense' ? (
            <select
              value={txCat}
              onChange={(e) => setTxCat(e.target.value)}
              className="px-3 py-2 rounded-xl text-[12px] outline-none shrink-0"
              style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
            >
              {budgets.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          ) : (
            <div className="text-[11.5px] px-2 font-medium shrink-0" style={{ color: 'var(--accent-sage)' }}>
              Adds to incomes
            </div>
          )}

          <button
            type="submit"
            className="px-4 h-9 rounded-xl text-[12px] font-semibold text-white cursor-pointer active:scale-95 transition-transform shrink-0"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            + Record
          </button>
        </form>

        <div className="divide-y max-h-[250px] overflow-y-auto pr-1" style={{ borderColor: 'var(--border-subtle)' }}>
          {filteredEntries.map((entry) => {
            const linkedJar = entry.jarId ? jarMap[entry.jarId] : null;
            return (
              <div key={entry.id} className="group flex items-center justify-between py-2.5 gap-3 text-[12.5px]">
                <div className="min-w-0">
                  <div className="font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                    {entry.label}
                  </div>
                  <div className="text-[11px] flex items-center flex-wrap gap-1.5 tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                    <span>{formatDateFR(entry.date)}</span>
                    <span>·</span>
                    <span>{entry.category}</span>
                    {entry.type === 'savings' && (
                      <>
                        <span
                          className="px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold"
                          style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--accent-blue)' }}
                        >
                          {entry.source === 'cash' ? 'Own Cash' : 'From Income'}
                        </span>
                        {linkedJar && (
                          <span
                            className="px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold"
                            style={{
                              backgroundColor: (JAR_THEMES[linkedJar.color] || JAR_THEMES.emerald).tintBg,
                              color: (JAR_THEMES[linkedJar.color] || JAR_THEMES.emerald).accent,
                            }}
                          >
                            {linkedJar.name}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className="font-bold tabular-nums"
                    style={{
                      color:
                        entry.type === 'revenue'
                          ? 'var(--accent-sage)'
                          : entry.type === 'savings'
                          ? 'var(--accent-blue)'
                          : 'var(--accent-rose)',
                    }}
                  >
                    {entry.type === 'revenue' ? '+' : entry.type === 'savings' ? '↗ ' : '−'}${entry.amount.toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteFinanceEntry(entry.id)}
                    aria-label={`Delete ${entry.label}`}
                    className="opacity-0 group-hover:opacity-100 hover:text-red-500 cursor-pointer"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Spending Donut + Budgets Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Interactive Spending Donut (7 cols) */}
        <div className="soft-card p-6 lg:col-span-7 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-serif-display text-[26px] leading-none" style={{ color: 'var(--ink-primary)' }}>
              Where December went
            </h2>
            <p className="text-[11.5px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
              ${totalSpent.toLocaleString('en-US', { maximumFractionDigits: 0 })} of ${totalBudget.toLocaleString()} budget · hover a slice
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <svg width="172" height="172" viewBox="0 0 172 172" className="shrink-0">
              <circle cx="86" cy="86" r="64" fill="none" stroke="var(--bg-card-soft)" strokeWidth="22" />
              <g transform="rotate(-90 86 86)">
                {donutSegments.map((seg) => {
                  const isHov = hoveredSlice?.id === seg.id;
                  return (
                    <circle
                      key={seg.id}
                      cx="86"
                      cy="86"
                      r="64"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isHov ? 26 : 22}
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      onMouseEnter={() => setHoveredSlice(seg)}
                      onMouseLeave={() => setHoveredSlice(null)}
                      className="transition-all duration-200 cursor-pointer"
                    />
                  );
                })}
              </g>
              <text
                x="86"
                y="82"
                textAnchor="middle"
                className="font-serif-display tabular-nums"
                fontSize="24"
                fill="var(--ink-primary)"
              >
                ${Math.round(hoveredSlice ? hoveredSlice.spent : totalSpent).toLocaleString()}
              </text>
              <text
                x="86"
                y="98"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fill="var(--ink-secondary)"
              >
                {hoveredSlice
                  ? `${hoveredSlice.name} (${Math.round((hoveredSlice.spent / Math.max(1, totalSpent)) * 100)}%)`
                  : 'Total spent'}
              </text>
            </svg>

            <div className="flex-1 w-full space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                {donutSegments.map((seg) => (
                  <button
                    key={seg.id}
                    type="button"
                    onMouseEnter={() => setHoveredSlice(seg)}
                    onMouseLeave={() => setHoveredSlice(null)}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[11.5px] transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                    style={{
                      backgroundColor: hoveredSlice?.id === seg.id ? 'var(--bg-pill-active)' : 'var(--bg-card-soft)',
                    }}
                  >
                    <span className="flex items-center gap-1.5 font-medium truncate" style={{ color: 'var(--ink-primary)' }}>
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                      <span className="truncate">{seg.name}</span>
                    </span>
                    <span className="font-semibold tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                      ${Math.round(seg.spent)}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                  <div className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>Biggest</div>
                  <div className="text-[12px] font-bold truncate" style={{ color: 'var(--ink-primary)' }}>
                    {biggestCat ? `${Math.round((biggestCat.spent / Math.max(1, totalSpent)) * 100)}% ${biggestCat.name.split(' ')[0]}` : '—'}
                  </div>
                </div>
                <div className="p-2 rounded-xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                  <div className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>Budget left</div>
                  <div className="text-[12px] font-bold tabular-nums" style={{ color: 'var(--accent-sage)' }}>
                    ${Math.round(remaining)}
                  </div>
                </div>
                <div className="p-2 rounded-xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                  <div className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>Per day</div>
                  <div className="text-[12px] font-bold tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                    ${Math.round(totalSpent / 26)} avg
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Category Budgets (5 cols) */}
        <div className="soft-card p-6 lg:col-span-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif-display text-[25px] leading-none" style={{ color: 'var(--ink-primary)' }}>
              Budgets
            </h2>
            <span className="text-[11.5px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
              {budgetPct}% of monthly plan
            </span>
          </div>

          <div className="space-y-3.5">
            {budgets.map((cat) => {
              const pct = Math.min(100, Math.round((cat.spent / Math.max(1, cat.budget)) * 100));
              return (
                <div key={cat.id}>
                  <div className="flex items-center justify-between text-[12.5px] mb-1.5">
                    <span className="flex items-center gap-2 font-semibold" style={{ color: 'var(--ink-primary)' }}>
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                      {cat.name}
                    </span>
                    <span className="tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                      <strong style={{ color: 'var(--ink-primary)' }}>${cat.spent.toFixed(2)}</strong> / ${cat.budget}
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 6. Daily Spend Cadence + No-Spend Days + Last 6 Months */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="soft-card p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="text-[12px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
              Daily spending cadence
            </div>
            <div className="flex flex-wrap items-baseline gap-2 mt-1">
              <span className="font-serif-display text-[34px] leading-none tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                ${totalSpent.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-[11.5px] font-medium tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                ${remaining.toFixed(0)} left
              </span>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-end gap-[4px] h-[96px]">
              {dailySpend.map((val, idx) => {
                const hPct = val > 0 ? Math.max(8, Math.round((val / maxDaily) * 100)) : 4;
                return (
                  <div
                    key={idx}
                    title={`Dec ${idx + 1}: $${val.toFixed(2)}`}
                    className="flex-1 rounded-t-sm transition-all duration-300 hover:brightness-90 cursor-pointer"
                    style={{
                      height: `${hPct}%`,
                      backgroundColor: val > 0 ? 'var(--accent-rose)' : 'var(--border-subtle)',
                      opacity: val > 0 ? 0.88 : 0.45,
                    }}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] mt-1.5" style={{ color: 'var(--ink-muted)' }}>
              <span>Dec 1</span>
              <span>Dec 10</span>
              <span>Dec 20</span>
              <span>Dec 31</span>
            </div>
          </div>
        </div>

        {/* No-spend days card */}
        <div className="soft-card p-6 lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="text-[12px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
              No-spend days
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-serif-display text-[38px] leading-none tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                {noSpendDays.length}
              </span>
              <span className="text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
                days this month
              </span>
            </div>
          </div>

          <div className="mt-4">
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 31 }, (_, i) => {
                const d = i + 1;
                const isNoSpend = noSpendDays.includes(d);
                const isPast = d <= 26;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onToggleNoSpendDay(d)}
                    title={`Dec ${d}: ${isNoSpend ? 'No-spend day' : 'Regular day'}`}
                    className="aspect-square rounded-md text-[9.5px] font-semibold flex items-center justify-center transition-transform hover:scale-110 cursor-pointer"
                    style={{
                      backgroundColor: isNoSpend
                        ? '#7AA684'
                        : isPast
                        ? 'var(--accent-rose-soft)'
                        : 'var(--bg-card-soft)',
                      color: isNoSpend ? '#FFFFFF' : 'var(--ink-secondary)',
                    }}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
            <p className="text-[10.5px] mt-2.5" style={{ color: 'var(--ink-muted)' }}>
              Click any date to mark a no-spend win
            </p>
          </div>
        </div>

        {/* Last 6 months */}
        <div className="soft-card p-6 lg:col-span-3 flex flex-col justify-between">
          <div>
            <h2 className="font-serif-display text-[23px] leading-none" style={{ color: 'var(--ink-primary)' }}>
              Last 6 months
            </h2>
            <p className="text-[11.5px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
              14% calmer than Nov.
            </p>
          </div>

          <div className="grid grid-cols-6 gap-2 items-end h-[148px] pt-5">
            {LAST_6_MONTHS.map((m) => {
              const val = m.current ? totalSpent : m.total;
              const hPct = Math.min(100, Math.round((val / 2000) * 100));
              return (
                <div key={m.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[9px] font-semibold tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                    ${Math.round(val / 100) / 10}k
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-lg transition-all duration-500"
                      style={{
                        height: `${hPct}%`,
                        backgroundColor: m.current ? 'var(--accent-rose)' : 'var(--border-strong)',
                        opacity: m.current ? 0.92 : 0.65,
                      }}
                    />
                  </div>
                  <span
                    className="text-[10px] font-semibold"
                    style={{ color: m.current ? 'var(--ink-primary)' : 'var(--ink-secondary)' }}
                  >
                    {m.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Create / Edit Savings Jar Modal */}
      {jarModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setJarModalOpen(false)}
        >
          <form
            onSubmit={handleSaveJarModal}
            onClick={(e) => e.stopPropagation()}
            className="soft-card animate-modal-pop w-full max-w-md p-6 space-y-4"
            style={{ boxShadow: 'var(--shadow-float)' }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-sage)' }}>
                  Goal Savings Jar
                </p>
                <h2 className="font-serif-display text-[28px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
                  {editingJarId ? 'Edit savings jar' : 'Create a new savings jar'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setJarModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                  Goal name
                </label>
                <input
                  autoFocus
                  required
                  value={jarName}
                  onChange={(e) => setJarName(e.target.value)}
                  placeholder="e.g., Paris Trip, Emergency Fund, New Laptop..."
                  className="w-full px-3.5 py-2 rounded-xl text-[13px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card-soft)',
                    color: 'var(--ink-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                    Target amount ($)
                  </label>
                  <input
                    type="number"
                    min="10"
                    step="10"
                    required
                    value={jarTarget}
                    onChange={(e) => setJarTarget(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-[13px] outline-none tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-card-soft)',
                      color: 'var(--ink-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                    Already saved ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={jarSaved}
                    onChange={(e) => setJarSaved(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-[13px] outline-none tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-card-soft)',
                      color: 'var(--ink-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                    Monthly goal ($ / mo)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={jarMonthly}
                    onChange={(e) => setJarMonthly(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-[13px] outline-none tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-card-soft)',
                      color: 'var(--ink-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                    Target date (optional)
                  </label>
                  <input
                    type="date"
                    value={jarDeadline}
                    onChange={(e) => setJarDeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-[12.5px] outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card-soft)',
                      color: 'var(--ink-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                  Why this goal excites you
                </label>
                <input
                  value={jarNote}
                  onChange={(e) => setJarNote(e.target.value)}
                  placeholder="e.g., Morning croissants by the Seine, completely debt-free."
                  className="w-full px-3.5 py-2 rounded-xl text-[12.5px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card-soft)',
                    color: 'var(--ink-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
              </div>

              {/* Color Swatches */}
              <div>
                <label className="text-[11px] font-semibold block mb-1.5" style={{ color: 'var(--ink-secondary)' }}>
                  Jar liquid color
                </label>
                <div className="flex items-center gap-2">
                  {(Object.keys(JAR_THEMES) as SavingsJarColor[]).map((key) => {
                    const t = JAR_THEMES[key];
                    const active = jarColor === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setJarColor(key)}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-transform active:scale-95"
                        style={{
                          backgroundColor: active ? t.tintBg : 'var(--bg-card-soft)',
                          border: `1.5px solid ${active ? t.accent : 'transparent'}`,
                          color: 'var(--ink-primary)',
                        }}
                      >
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.bottom }} />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Icon Picker */}
              <div>
                <label className="text-[11px] font-semibold block mb-1.5" style={{ color: 'var(--ink-secondary)' }}>
                  Goal icon
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {(Object.keys(JAR_ICONS) as SavingsJarIcon[]).map((key) => {
                    const { label, Icon } = JAR_ICONS[key];
                    const active = jarIcon === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setJarIcon(key)}
                        className="py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold cursor-pointer transition-colors"
                        style={{
                          backgroundColor: active ? JAR_THEMES[jarColor].tintBg : 'var(--bg-card-soft)',
                          color: active ? JAR_THEMES[jarColor].accent : 'var(--ink-secondary)',
                          border: `1.5px solid ${active ? JAR_THEMES[jarColor].accent : 'transparent'}`,
                        }}
                      >
                        <Icon size={14} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setJarModalOpen(false)}
                className="px-4 py-2 rounded-full text-[12px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer active:scale-95 transition-transform"
                style={{ backgroundColor: JAR_THEMES[jarColor].accent }}
              >
                {editingJarId ? 'Save changes' : 'Create jar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Advanced Finance Dashboard Modal */}
      {dashboardOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setDashboardOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="soft-card animate-modal-pop w-full max-w-3xl max-h-[86vh] overflow-y-auto p-6 space-y-5"
            style={{ boxShadow: 'var(--shadow-float)' }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-rose)' }}>
                  Professional Analytics
                </p>
                <h2 className="font-serif-display text-[32px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
                  Finance Dashboard
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDashboardOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                <div className="text-[10.5px]" style={{ color: 'var(--ink-secondary)' }}>Savings Rate</div>
                <div className="font-serif-display text-[30px] leading-none mt-1 tabular-nums" style={{ color: 'var(--accent-sage)' }}>
                  {ledgerStats.savingsRate}%
                </div>
              </div>
              <div className="p-3.5 rounded-2xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                <div className="text-[10.5px]" style={{ color: 'var(--ink-secondary)' }}>Expense Ratio</div>
                <div className="font-serif-display text-[30px] leading-none mt-1 tabular-nums" style={{ color: 'var(--accent-rose)' }}>
                  {ledgerStats.expenseRate}%
                </div>
              </div>
              <div className="p-3.5 rounded-2xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                <div className="text-[10.5px]" style={{ color: 'var(--ink-secondary)' }}>Goal Jars Total</div>
                <div className="font-serif-display text-[30px] leading-none mt-1 tabular-nums" style={{ color: 'var(--accent-blue)' }}>
                  ${totalAcrossJars.toLocaleString()}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                <div className="text-[10.5px]" style={{ color: 'var(--ink-secondary)' }}>Net Available</div>
                <div className="font-serif-display text-[30px] leading-none mt-1 tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                  ${ledgerStats.balance.toFixed(0)}
                </div>
              </div>
            </div>

            {/* Income Allocation Bar */}
            <div className="p-4 rounded-2xl space-y-2" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
              <div className="text-[12px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
                Monthly Income Allocation Breakdown
              </div>
              <div className="h-4 w-full rounded-full overflow-hidden flex bg-white/50">
                <div
                  title={`Expenses: $${ledgerStats.expenses}`}
                  style={{
                    width: `${Math.min(100, (ledgerStats.expenses / Math.max(1, ledgerStats.incomes)) * 100)}%`,
                    backgroundColor: 'var(--accent-rose)',
                  }}
                />
                <div
                  title={`Savings from income: $${ledgerStats.savingsFromRevenue}`}
                  style={{
                    width: `${Math.min(100, (ledgerStats.savingsFromRevenue / Math.max(1, ledgerStats.incomes)) * 100)}%`,
                    backgroundColor: 'var(--accent-blue)',
                  }}
                />
                <div
                  title={`Available balance: $${Math.max(0, ledgerStats.balance)}`}
                  style={{
                    flex: 1,
                    backgroundColor: 'var(--accent-sage)',
                  }}
                />
              </div>
              <div className="flex flex-wrap gap-4 text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                <span>● Expenses (${ledgerStats.expenses.toFixed(0)})</span>
                <span>● Income Savings (${ledgerStats.savingsFromRevenue.toFixed(0)})</span>
                <span>● Available (${ledgerStats.balance.toFixed(0)})</span>
              </div>
            </div>

            {/* Savings Jars Portfolio Breakdown */}
            <div className="space-y-2">
              <div className="text-[12.5px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
                Savings Jars Portfolio
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {savingsJars.map((j) => {
                  const pct = Math.min(100, Math.round((j.saved / Math.max(1, j.target)) * 100));
                  const t = JAR_THEMES[j.color] || JAR_THEMES.emerald;
                  return (
                    <div
                      key={j.id}
                      className="p-3 rounded-xl space-y-1.5"
                      style={{ backgroundColor: 'var(--bg-card-soft)' }}
                    >
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
                          {j.name}
                        </span>
                        <span className="font-bold tabular-nums" style={{ color: t.accent }}>
                          {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden bg-white/50">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: t.bottom }} />
                      </div>
                      <div className="text-[10.5px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                        ${j.saved.toLocaleString()} / ${j.target.toLocaleString()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Expenses Table */}
            <div className="space-y-2">
              <div className="text-[12.5px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
                Top Expenses
              </div>
              {ledgerStats.topExpenses.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between px-3.5 py-2 rounded-xl text-[12.5px]"
                  style={{ backgroundColor: 'var(--bg-card-soft)' }}
                >
                  <span>
                    {e.label} <span className="text-[11px] opacity-65">({e.category})</span>
                  </span>
                  <span className="font-bold tabular-nums" style={{ color: 'var(--accent-rose)' }}>
                    ${e.amount.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
