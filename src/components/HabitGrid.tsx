import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Droplets,
  Dumbbell,
  Flame,
  Heart,
  Home,
  Laptop,
  Leaf,
  Moon,
  PenTool,
  Phone,
  Play,
  Plus,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Wind,
} from 'lucide-react';
import type { Habit, ThemeMode } from '../types';

interface HabitGridProps {
  habits: Habit[];
  theme: ThemeMode;
  onToggleHabit: (id: string) => void;
  onOpenAddHabit: () => void;
  activeLifeArea: string | null;
}

const PASTEL_PALETTE: Record<
  Habit['colorKey'],
  { lightBg: string; lightFill: string; darkBg: string; darkFill: string; accent: string; flower: string }
> = {
  blue: { lightBg: '#EEF6FC', lightFill: '#CFE5F6', darkBg: '#1F2B38', darkFill: '#293D52', accent: '#5A8FBE', flower: '#6FA6D6' },
  peach: { lightBg: '#FCF2EC', lightFill: '#F5D6C5', darkBg: '#322320', darkFill: '#472F2A', accent: '#C67B5C', flower: '#E48D72' },
  lavender: { lightBg: '#EFEDF9', lightFill: '#CEC7EB', darkBg: '#2A253A', darkFill: '#3C3454', accent: '#7D70B5', flower: '#8E82C9' },
  sage: { lightBg: '#ECF4EE', lightFill: '#C7DEC9', darkBg: '#202E24', darkFill: '#2C4233', accent: '#5D8E69', flower: '#79AD85' },
  sand: { lightBg: '#F8F2EC', lightFill: '#E6D4C2', darkBg: '#302821', darkFill: '#44372C', accent: '#A68362', flower: '#C99F76' },
  periwinkle: { lightBg: '#EEF2FA', lightFill: '#CBD8F0', darkBg: '#22283A', darkFill: '#313B54', accent: '#627EB3', flower: '#7B98CF' },
  blush: { lightBg: '#FBF0EC', lightFill: '#F2CFC2', darkBg: '#342422', darkFill: '#4A312E', accent: '#BA7662', flower: '#DF8E7B' },
  lilac: { lightBg: '#F9EFF6', lightFill: '#E8CBE0', darkBg: '#322332', darkFill: '#473047', accent: '#B072A0', flower: '#CE8DBE' },
  mint: { lightBg: '#EDF7F1', lightFill: '#CAE6D4', darkBg: '#1E2E26', darkFill: '#2B4437', accent: '#5D9876', flower: '#78B894' },
  pink: { lightBg: '#FCF0F3', lightFill: '#F3CDD8', darkBg: '#34222A', darkFill: '#4A2F3B', accent: '#C46F87', flower: '#DF869F' },
  butter: { lightBg: '#FCF7EA', lightFill: '#F3E1B1', darkBg: '#332C1E', darkFill: '#473D27', accent: '#B69343', flower: '#DFBA5E' },
  teal: { lightBg: '#ECF6F5', lightFill: '#C5E3E0', darkBg: '#1E2E2E', darkFill: '#2B4444', accent: '#58948F', flower: '#72B3AE' },
  apricot: { lightBg: '#FCF4EB', lightFill: '#F4D8BA', darkBg: '#33271E', darkFill: '#483627', accent: '#C4854E', flower: '#E09F67' },
  stone: { lightBg: '#F6F3EF', lightFill: '#E3DAD0', darkBg: '#2B2725', darkFill: '#3E3834', accent: '#8E7F72', flower: '#AEA093' },
};

function renderHabitIcon(iconName: string) {
  const props = { size: 13, strokeWidth: 2 };
  switch (iconName) {
    case 'droplets': return <Droplets {...props} />;
    case 'dumbbell': return <Dumbbell {...props} />;
    case 'moon': return <Moon {...props} />;
    case 'wind': return <Wind {...props} />;
    case 'book': return <BookOpen {...props} />;
    case 'laptop': return <Laptop {...props} />;
    case 'sparkles': return <Sparkles {...props} />;
    case 'stars': return <Star {...props} />;
    case 'leaf': return <Leaf {...props} />;
    case 'phone': return <Phone {...props} />;
    case 'pen': return <PenTool {...props} />;
    case 'heart': return <Heart {...props} />;
    case 'sun': return <Sun {...props} />;
    case 'home': return <Home {...props} />;
    default: return <Sprout {...props} />;
  }
}

function formatSubtitle(habit: Habit): string {
  if (habit.done) {
    if (habit.unit === 'hours' || habit.unit === 'm' || habit.unit === 'h') {
      return `${habit.target}${habit.unit === 'hours' ? ' hours' : habit.unit}`;
    }
    if (habit.unit) return `${habit.target} / ${habit.target} ${habit.unit}`;
    return 'Done';
  }
  if (!habit.unit) return `${habit.current} / ${habit.target}`;
  if (habit.unit === 'm' || habit.unit === 'h') {
    return `${habit.current}${habit.unit} / ${habit.target}${habit.unit}`;
  }
  return `${habit.current} / ${habit.target} ${habit.unit}`;
}

export const HabitGrid: React.FC<HabitGridProps> = ({
  habits,
  theme,
  onToggleHabit,
  onOpenAddHabit,
  activeLifeArea,
}) => {
  const [xpPopups, setXpPopups] = useState<{ id: string; habitId: string; xp: number }[]>([]);
  const doneCount = habits.filter((h) => h.done).length;

  const handleCardClick = (habit: Habit) => {
    const willComplete = !habit.done;
    onToggleHabit(habit.id);
    if (willComplete) {
      const popId = `${habit.id}-${Date.now()}`;
      setXpPopups((prev) => [...prev, { id: popId, habitId: habit.id, xp: habit.xp }]);
      setTimeout(() => {
        setXpPopups((prev) => prev.filter((p) => p.id !== popId));
      }, 1200);
    }
  };

  return (
    <div className="soft-card p-5 flex flex-col justify-between">
      {/* Header Row */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-serif-display text-[26px] leading-none" style={{ color: 'var(--ink-primary)' }}>
            Habits
          </h2>
          <p className="text-[12px] mt-1 font-medium" style={{ color: 'var(--ink-secondary)' }}>
            {doneCount} of {habits.length} done
            {activeLifeArea ? ` · Filtered: ${activeLifeArea}` : ''}
          </p>
        </div>

        {/* Flower Progress Chain + Add button */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center relative px-1">
            <div
              className="absolute left-2 right-2 h-[1.5px] top-1/2 -translate-y-1/2"
              style={{ backgroundColor: 'var(--border-strong)' }}
            />
            <div className="relative z-10 flex items-center gap-1.5">
              {habits.map((h) => {
                const pal = PASTEL_PALETTE[h.colorKey];
                return (
                  <span
                    key={h.id}
                    title={`${h.name}: ${h.done ? 'Done' : 'In progress'}`}
                    className="transition-all duration-300 flex items-center justify-center rounded-full"
                    style={{
                      width: h.done ? 13 : 6,
                      height: h.done ? 13 : 6,
                      backgroundColor: h.done ? pal.flower : 'var(--border-strong)',
                      boxShadow: h.done ? '0 0 0 2px var(--bg-card)' : 'none',
                    }}
                  >
                    {h.done && <span className="w-1.5 h-1.5 rounded-full bg-white/85" />}
                  </span>
                );
              })}
            </div>
          </div>

          <button
            onClick={onOpenAddHabit}
            title="Add habit"
            className="w-7 h-7 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--ink-secondary)', border: '1px solid var(--border-subtle)' }}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* 5-Column x 3-Row Pastel Habit Card Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {habits.map((habit) => {
          const pal = PASTEL_PALETTE[habit.colorKey];
          const bg = theme === 'mocha' ? pal.lightBg : pal.darkBg;
          const fill = theme === 'mocha' ? pal.lightFill : pal.darkFill;
          const pct = habit.done ? 100 : Math.min(92, Math.round((habit.current / Math.max(1, habit.target)) * 100));
          const dimmed = activeLifeArea && habit.lifeArea !== activeLifeArea;
          const cardPopups = xpPopups.filter((p) => p.habitId === habit.id);

          return (
            <button
              key={habit.id}
              onClick={() => handleCardClick(habit)}
              className="group relative overflow-hidden rounded-[18px] p-3 text-left flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              style={{
                minHeight: 112,
                backgroundColor: bg,
                opacity: dimmed ? 0.42 : 1,
                border: habit.done
                  ? `1px solid ${pal.accent}45`
                  : '1px solid transparent',
              }}
            >
              {/* Rising liquid / pastel hill fill */}
              <div
                className="absolute inset-x-0 bottom-0 transition-all duration-500 ease-out pointer-events-none"
                style={{
                  height: `${Math.max(pct, habit.done ? 100 : 12)}%`,
                  backgroundColor: fill,
                  borderTopLeftRadius: pct < 95 ? '36% 12px' : 0,
                  borderTopRightRadius: pct < 95 ? '48% 10px' : 0,
                  opacity: habit.done ? 0.92 : 0.82,
                }}
              />

              {/* Floating +XP Toast */}
              {cardPopups.map((p) => (
                <span
                  key={p.id}
                  className="animate-xp-float pointer-events-none absolute left-1/2 top-1/2 z-30 px-2 py-0.5 rounded-full text-[11px] font-bold text-white shadow-md whitespace-nowrap"
                  style={{ backgroundColor: 'var(--accent-rose)' }}
                >
                  +{p.xp} XP
                </span>
              ))}

              {/* Top Row: Icon/Check + Streak + Play pill */}
              <div className="relative z-10 flex items-center justify-between w-full">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300"
                    style={{
                      backgroundColor: habit.done ? pal.accent : 'rgba(255,255,255,0.68)',
                      color: habit.done ? '#FFFFFF' : pal.accent,
                    }}
                  >
                    {habit.done ? <Check size={12} strokeWidth={3} /> : renderHabitIcon(habit.iconName)}
                  </span>
                  <span
                    className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    <Flame size={10} className="text-[#D47A59]" />
                    {habit.streak}
                  </span>
                </div>

                {!habit.done && (
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center opacity-75 group-hover:opacity-100 group-hover:scale-110 transition-all"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.72)',
                      color: pal.accent,
                    }}
                  >
                    <Play size={8} fill="currentColor" />
                  </span>
                )}
              </div>

              {/* Bottom Row: Title + Progress + Mini Blooming Flower SVG */}
              <div className="relative z-10 flex items-end justify-between gap-1 mt-4">
                <div className="min-w-0">
                  <div
                    className="text-[12px] font-semibold leading-[1.2] line-clamp-2"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {habit.name}
                  </div>
                  <div
                    className="text-[10.5px] mt-0.5 font-medium truncate"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {formatSubtitle(habit)}
                  </div>
                </div>

                {/* Growing mini plant / flower on bottom-right */}
                <svg
                  width="22"
                  height={habit.done ? 38 : 20}
                  viewBox={habit.done ? '0 0 24 40' : '0 0 24 22'}
                  className="shrink-0 transition-all duration-500"
                >
                  {habit.done ? (
                    <g className="animate-bloom">
                      <line x1="12" y1="39" x2="12" y2="12" stroke="#53825B" strokeWidth="1.8" strokeLinecap="round" />
                      <ellipse cx="7.5" cy="27" rx="4.5" ry="2" fill="#6AA072" transform="rotate(-24 7.5 27)" />
                      <ellipse cx="16.5" cy="23" rx="4.5" ry="2" fill="#6AA072" transform="rotate(24 16.5 23)" />
                      <circle cx="12" cy="9" r="5.5" fill={pal.flower} />
                      <circle cx="12" cy="9" r="2.2" fill="#FFF2B8" />
                    </g>
                  ) : (
                    <g>
                      <line x1="12" y1="21" x2="12" y2="10" stroke="#5A8B62" strokeWidth="1.6" strokeLinecap="round" />
                      <ellipse cx="8" cy="14" rx="3.8" ry="1.8" fill="#74A97D" transform="rotate(-28 8 14)" />
                      <ellipse cx="16" cy="13" rx="3.8" ry="1.8" fill="#74A97D" transform="rotate(28 16 13)" />
                    </g>
                  )}
                </svg>
              </div>
            </button>
          );
        })}

        {/* 15th Slot: "Plant another" */}
        <button
          onClick={onOpenAddHabit}
          className="rounded-[18px] p-3 flex flex-col items-center justify-center gap-1.5 transition-all duration-200 hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{
            minHeight: 112,
            border: '1.5px dashed var(--border-strong)',
            color: 'var(--ink-secondary)',
          }}
        >
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'var(--bg-card-soft)' }}
          >
            <Sprout size={15} className="text-[#6F9B78]" />
          </span>
          <span className="text-[11.5px] font-medium">Plant another</span>
        </button>
      </div>
    </div>
  );
};
