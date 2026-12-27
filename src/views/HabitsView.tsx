import React, { useMemo, useState } from 'react';
import { Check, Flame, Plus, Sprout, Trash2 } from 'lucide-react';
import type { Habit, ThemeMode } from '../types';
import { HabitGrid } from '../components/HabitGrid';
import { addDaysToDateKey, formatDateFR } from '../utils/domain';

interface HabitsViewProps {
  todayKey: string;
  habits: Habit[];
  theme: ThemeMode;
  activeLifeArea: string | null;
  onSelectLifeArea: (area: string | null) => void;
  onToggleHabit: (id: string) => void;
  onToggleHabitDay: (habitId: string, dateKey: string) => void;
  onOpenAddHabit: () => void;
  onAddQuickHabit: (name: string) => void;
  onDeleteHabit: (id: string) => void;
}

export const HabitsView: React.FC<HabitsViewProps> = ({
  todayKey,
  habits,
  theme,
  activeLifeArea,
  onSelectLifeArea,
  onToggleHabit,
  onToggleHabitDay,
  onOpenAddHabit,
  onAddQuickHabit,
  onDeleteHabit,
}) => {
  const [quickHabitName, setQuickHabitName] = useState('');

  const lifeAreas = useMemo(() => {
    const set = new Set<string>();
    habits.forEach((h) => {
      if (h.lifeArea) set.add(h.lifeArea);
    });
    return Array.from(set);
  }, [habits]);

  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const key = addDaysToDateKey(todayKey, i - 6);
      const d = new Date(`${key}T12:00:00`);
      return {
        key,
        short: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3),
        dayNum: d.getDate(),
      };
    });
  }, [todayKey]);

  const doneCount = habits.filter((h) => h.done).length;
  const pct = habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickHabitName.trim()) return;
    onAddQuickHabit(quickHabitName.trim());
    setQuickHabitName('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-medium tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
            {formatDateFR(todayKey)} · Daily Rituals
          </p>
          <h1 className="font-serif-display text-[38px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
            Habits
          </h1>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
            Every completed habit blooms a flower on your Today meadow · {doneCount} of {habits.length} done today ({pct}%).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-bold tabular-nums"
            style={{ backgroundColor: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' }}
          >
            <Flame size={13} /> {doneCount}/{habits.length} in bloom
          </span>
          <button
            type="button"
            onClick={onOpenAddHabit}
            className="h-9 px-4 rounded-full flex items-center gap-1.5 text-[12.5px] font-semibold text-white shadow-sm hover:brightness-105 active:scale-[0.97] transition-transform cursor-pointer"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Plus size={14} />
            <span>New habit</span>
          </button>
        </div>
      </div>

      {/* Life Area Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectLifeArea(null)}
          className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors"
          style={{
            backgroundColor: activeLifeArea === null ? 'var(--accent-rose)' : 'var(--bg-card)',
            color: activeLifeArea === null ? '#FFFFFF' : 'var(--ink-secondary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          All habits ({habits.length})
        </button>
        {lifeAreas.map((area) => {
          const active = activeLifeArea === area;
          return (
            <button
              key={area}
              type="button"
              onClick={() => onSelectLifeArea(active ? null : area)}
              className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? 'var(--accent-rose)' : 'var(--bg-card)',
                color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {area}
            </button>
          );
        })}
      </div>

      {/* Interactive Pastel Habit Bloom Cards */}
      <HabitGrid
        habits={habits}
        theme={theme}
        onToggleHabit={onToggleHabit}
        onOpenAddHabit={onOpenAddHabit}
        activeLifeArea={activeLifeArea}
      />

      {/* 7-Day Habit Consistency Matrix (100% Complete All-7-Days View on iPhone & Desktop!) */}
      <div className="soft-card p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-sage)' }}>
              <Sprout size={12} /> Consistency Matrix
            </div>
            <h2 className="font-serif-display text-[24px] sm:text-[26px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              7-Day Habit Tracker
            </h2>
            <p className="text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              Tap any day circle to log or adjust your 7-day history across all habits.
            </p>
          </div>
          <form onSubmit={handleQuickAdd} className="flex items-center gap-2 w-full sm:w-auto">
            <input
              value={quickHabitName}
              onChange={(e) => setQuickHabitName(e.target.value)}
              placeholder="Quick add habit..."
              className="flex-1 sm:w-48 px-3.5 py-1.5 rounded-xl text-[12.5px] outline-none"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--ink-primary)',
              }}
            />
            <button
              type="submit"
              className="h-8 px-3.5 rounded-full text-[12px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              <Plus size={13} /> Add
            </button>
          </form>
        </div>

        {/* Full-Width Responsive 7-Day Matrix (All 7 days fit cleanly inside 390px iPhone!) */}
        <div className="w-full">
          <div
            className="grid items-center gap-1 sm:gap-2 pb-2 text-[10px] sm:text-[11px] font-semibold"
            style={{
              gridTemplateColumns: 'minmax(78px, 1.35fr) repeat(7, minmax(0, 1fr)) 26px',
              borderBottom: '1px solid var(--border-subtle)',
              color: 'var(--ink-secondary)',
            }}
          >
            <div className="pr-1">Habit</div>
            {last7Days.map((day) => (
              <div key={day.key} className="text-center leading-tight">
                <span className="sm:hidden">{day.short.slice(0, 1)}</span>
                <span className="hidden sm:inline">{day.short}</span>
                <div className="text-[9.5px] sm:text-[10px] opacity-70 tabular-nums">{day.dayNum}</div>
              </div>
            ))}
            <div className="text-right">
              <span className="sr-only">Delete</span>
            </div>
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {habits.map((habit) => (
              <div
                key={habit.id}
                className="grid items-center gap-1 sm:gap-2 py-2.5"
                style={{
                  gridTemplateColumns: 'minmax(78px, 1.35fr) repeat(7, minmax(0, 1fr)) 26px',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div
                  className="pr-1 text-[11.5px] sm:text-[13px] font-medium truncate"
                  style={{ color: 'var(--ink-primary)' }}
                  title={habit.name}
                >
                  {habit.name}
                </div>
                {last7Days.map((day) => {
                  const isToday = day.key === todayKey;
                  const done = isToday
                    ? Boolean(habit.done || habit.completedDates?.[day.key])
                    : Boolean(habit.completedDates?.[day.key]);
                  return (
                    <div key={day.key} className="flex justify-center">
                      <button
                        type="button"
                        onClick={() => onToggleHabitDay(habit.id, day.key)}
                        aria-label={`Toggle ${habit.name} on ${formatDateFR(day.key)}`}
                        className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full transition-all cursor-pointer active:scale-90"
                        style={{
                          backgroundColor: done ? 'var(--accent-sage)' : 'var(--bg-card-soft)',
                          border: done ? 'none' : '1px solid var(--border-strong)',
                          color: done ? '#FFFFFF' : 'transparent',
                        }}
                      >
                        <Check size={12} strokeWidth={3} />
                      </button>
                    </div>
                  );
                })}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onDeleteHabit(habit.id)}
                    aria-label={`Delete ${habit.name}`}
                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-full inline-flex items-center justify-center hover:bg-red-500/10 cursor-pointer"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
