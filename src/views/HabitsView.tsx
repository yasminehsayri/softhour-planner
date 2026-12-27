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

      {/* 7-Day Habit Consistency Matrix */}
      <div className="soft-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-sage)' }}>
              <Sprout size={12} /> Consistency Matrix
            </div>
            <h2 className="font-serif-display text-[26px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              7-Day Habit Tracker
            </h2>
            <p className="text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              Tap any day circle to log or adjust your 7-day history across all habits.
            </p>
          </div>
          <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
            <input
              value={quickHabitName}
              onChange={(e) => setQuickHabitName(e.target.value)}
              placeholder="Quick add habit..."
              className="px-3.5 py-1.5 rounded-xl text-[12.5px] outline-none"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--ink-primary)',
              }}
            />
            <button
              type="submit"
              className="h-8 px-3.5 rounded-full text-[12px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              <Plus size={13} /> Add
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--ink-secondary)' }} className="text-[11px] font-semibold">
                <th className="pb-2.5 pr-3">Habit</th>
                {last7Days.map((day) => (
                  <th key={day.key} className="pb-2.5 text-center">
                    <div>{day.short}</div>
                    <div className="text-[10px] opacity-70 tabular-nums">{day.dayNum}</div>
                  </th>
                ))}
                <th className="pb-2.5 pl-2 text-right">Del</th>
              </tr>
            </thead>
            <tbody>
              {habits.map((habit) => (
                <tr key={habit.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td className="py-2.5 pr-3 text-[13px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                    {habit.name}
                  </td>
                  {last7Days.map((day) => {
                    const isToday = day.key === todayKey;
                    const done = isToday
                      ? Boolean(habit.done || habit.completedDates?.[day.key])
                      : Boolean(habit.completedDates?.[day.key]);
                    return (
                      <td key={day.key} className="py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleHabitDay(habit.id, day.key)}
                          aria-label={`Toggle ${habit.name} on ${formatDateFR(day.key)}`}
                          className="mx-auto flex h-7 w-7 items-center justify-center rounded-full transition-all cursor-pointer active:scale-90"
                          style={{
                            backgroundColor: done ? 'var(--accent-sage)' : 'var(--bg-card-soft)',
                            border: done ? 'none' : '1px solid var(--border-strong)',
                            color: done ? '#FFFFFF' : 'transparent',
                          }}
                        >
                          <Check size={13} strokeWidth={3} />
                        </button>
                      </td>
                    );
                  })}
                  <td className="py-2.5 pl-2 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteHabit(habit.id)}
                      aria-label={`Delete ${habit.name}`}
                      className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:bg-red-500/10 cursor-pointer"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
