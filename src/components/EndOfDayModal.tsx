import React, { useState } from 'react';
import { ArrowRight, Check, Moon, Sparkles, X } from 'lucide-react';
import type { DailyReview, Habit, MoodLevel, PrayerId, TodayTask } from '../types';
import { addDaysToDateKey, DEFAULT_PRAYERS, formatDateFR } from '../utils/domain';
import { MOOD_OPTIONS } from './MoodWidget';

interface EndOfDayModalProps {
  open: boolean;
  todayKey: string;
  tasks: TodayTask[];
  habits: Habit[];
  prayersToday: Partial<Record<PrayerId, boolean>>;
  mood: MoodLevel;
  onToggleTask: (id: string) => void;
  onMoveTaskToTomorrow: (id: string) => void;
  onRolloverAllOpenToTomorrow: () => void;
  onToggleHabit: (id: string) => void;
  onFinishCloseDay: (review: DailyReview) => void;
  onClose: () => void;
}

export const EndOfDayModal: React.FC<EndOfDayModalProps> = ({
  open,
  todayKey,
  tasks,
  habits,
  prayersToday,
  mood,
  onToggleTask,
  onMoveTaskToTomorrow,
  onRolloverAllOpenToTomorrow,
  onToggleHabit,
  onFinishCloseDay,
  onClose,
}) => {
  const [selectedMood, setSelectedMood] = useState<MoodLevel>(mood);
  const [win, setWin] = useState('');
  const [gratitude, setGratitude] = useState('');
  const [tomorrowPriority, setTomorrowPriority] = useState('');

  if (!open) return null;

  const tomorrowKey = addDaysToDateKey(todayKey, 1);
  const openTodayTasks = tasks.filter(
    (t) => !t.done && !t.archived && (!t.dueDate || t.dueDate <= todayKey)
  );
  const doneTodayCount = tasks.filter(
    (t) => t.done && (!t.dueDate || t.dueDate <= todayKey)
  ).length;
  const doneHabitsCount = habits.filter((h) => h.done).length;
  const undoneHabits = habits.filter((h) => !h.done);
  const donePrayersCount = DEFAULT_PRAYERS.filter((p) => prayersToday[p.id]).length;

  const totalItems = doneTodayCount + openTodayTasks.length + habits.length + 5;
  const doneItems = doneTodayCount + doneHabitsCount + donePrayersCount;
  const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFinishCloseDay({
      mood: selectedMood,
      win: win.trim(),
      gratitude: gratitude.trim(),
      tomorrowPriority: tomorrowPriority.trim(),
      closedAt: new Date().toISOString(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="soft-card animate-modal-pop w-full max-w-xl max-h-[86vh] overflow-y-auto p-6 space-y-4"
        style={{ boxShadow: 'var(--shadow-float)' }}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-rose)' }}>
              Evening Reflection · {formatDateFR(todayKey)}
            </p>
            <h2 className="font-serif-display text-[30px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              Close your day gently
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Live Daily Loop Summary */}
        <div
          className="rounded-2xl p-4"
          style={{ backgroundColor: 'rgba(111, 155, 120, 0.14)', border: '1px solid var(--accent-sage)' }}
        >
          <div className="flex items-center justify-between text-[12px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
            <span className="inline-flex items-center gap-1.5">
              <Moon size={14} style={{ color: 'var(--accent-sage)' }} />
              {doneTodayCount} tasks · {doneHabitsCount}/{habits.length} habits · {donePrayersCount}/5 prayers
            </span>
            <span className="font-bold tabular-nums">{pct}%</span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full overflow-hidden bg-white/70">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${pct}%`, backgroundColor: 'var(--accent-sage)' }}
            />
          </div>
        </div>

        {/* Unfinished Tasks Triage */}
        {openTodayTasks.length > 0 && (
          <div
            className="rounded-2xl p-4 space-y-2"
            style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-secondary)' }}>
                Unfinished tasks ({openTodayTasks.length})
              </span>
              <button
                type="button"
                onClick={onRolloverAllOpenToTomorrow}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--bg-card)', color: 'var(--accent-rose)' }}
              >
                Move all to {formatDateFR(tomorrowKey)} <ArrowRight size={11} />
              </button>
            </div>
            <div className="space-y-1.5">
              {openTodayTasks.slice(0, 4).map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-[12px]"
                  style={{ backgroundColor: 'var(--bg-card)' }}
                >
                  <span className="truncate" style={{ color: 'var(--ink-primary)' }}>{t.text}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleTask(t.id)}
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--accent-sage)' }}
                    >
                      Done
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveTaskToTomorrow(t.id)}
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
                    >
                      Tomorrow
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Final Habit Check */}
        {undoneHabits.length > 0 && (
          <div>
            <p className="text-[11.5px] font-semibold mb-1.5" style={{ color: 'var(--ink-secondary)' }}>
              Final habit check
            </p>
            <div className="flex flex-wrap gap-1.5">
              {undoneHabits.slice(0, 6).map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => onToggleHabit(h.id)}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-medium hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)', color: 'var(--ink-primary)' }}
                >
                  <Check size={11} /> {h.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Mood, Win & Tomorrow #1 Priority */}
        <div className="space-y-3">
          <div>
            <label className="text-[11.5px] font-semibold block mb-1.5" style={{ color: 'var(--ink-secondary)' }}>
              How did today feel overall?
            </label>
            <div className="flex gap-1.5">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m.level}
                  type="button"
                  onClick={() => setSelectedMood(m.level)}
                  className="flex-1 py-1.5 rounded-xl text-[11.5px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: selectedMood === m.level ? 'var(--accent-rose)' : 'var(--bg-card-soft)',
                    color: selectedMood === m.level ? '#FFFFFF' : 'var(--ink-secondary)',
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <input
            value={win}
            onChange={(e) => setWin(e.target.value)}
            placeholder="Today's biggest win..."
            className="w-full rounded-xl px-3.5 py-2.5 text-[12.5px] outline-none"
            style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)', color: 'var(--ink-primary)' }}
          />

          <input
            value={gratitude}
            onChange={(e) => setGratitude(e.target.value)}
            placeholder="One thing you're grateful for tonight..."
            className="w-full rounded-xl px-3.5 py-2.5 text-[12.5px] outline-none"
            style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)', color: 'var(--ink-primary)' }}
          />

          <input
            value={tomorrowPriority}
            onChange={(e) => setTomorrowPriority(e.target.value)}
            placeholder="Tomorrow's #1 priority (auto-adds to Tomorrow list)..."
            className="w-full rounded-xl px-3.5 py-2.5 text-[12.5px] outline-none"
            style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)', color: 'var(--ink-primary)' }}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-[12px] font-semibold cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            Not yet
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-full text-[12.5px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.97] transition-transform"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Sparkles size={14} /> Close Day &amp; Claim Reward
          </button>
        </div>
      </form>
    </div>
  );
};
