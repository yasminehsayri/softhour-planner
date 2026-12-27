import React, { useState } from 'react';
import { Check, Flower2, Plus, Trash2 } from 'lucide-react';
import type { SelfCareState } from '../types';
import { formatDateFR, getWeekStartKey } from '../utils/domain';

interface SelfCareViewProps {
  todayKey: string;
  selfCare: SelfCareState;
  onToggleDailyStep: (stepId: string) => void;
  onAddDailyStep: (label: string, period: 'AM' | 'PM') => void;
  onDeleteDailyStep: (stepId: string) => void;
  onToggleWeeklyTask: (taskId: string) => void;
  onAddWeeklyTask: (day: string, label: string) => void;
  onDeleteWeeklyTask: (day: string, taskId: string) => void;
}

const WEEK_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const SelfCareView: React.FC<SelfCareViewProps> = ({
  todayKey,
  selfCare,
  onToggleDailyStep,
  onAddDailyStep,
  onDeleteDailyStep,
  onToggleWeeklyTask,
  onAddWeeklyTask,
  onDeleteWeeklyTask,
}) => {
  const [stepInput, setStepInput] = useState('');
  const [stepPeriod, setStepPeriod] = useState<'AM' | 'PM'>('AM');
  const [dayDraft, setDayDraft] = useState<Record<string, string>>({});

  const checkedToday = selfCare.checkedByDate?.[todayKey] || {};
  const weekKey = getWeekStartKey(todayKey);
  const checkedThisWeek = selfCare.weeklyCheckedByWeek?.[weekKey] || {};
  const todayWeekday = new Date(`${todayKey}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
  });

  const doneDailyCount = selfCare.dailyRoutine.filter((s) => checkedToday[s.id]).length;

  const handleAddDaily = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepInput.trim()) return;
    onAddDailyStep(stepInput.trim(), stepPeriod);
    setStepInput('');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11.5px] font-medium tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
          {formatDateFR(todayKey)} · {todayWeekday}
        </p>
        <h1 className="font-serif-display text-[38px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
          Self-Care &amp; Routines
        </h1>
        <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
          Unified everyday AM &amp; PM skincare routine plus your 7-day hair &amp; self-care schedule (auto-resets every Monday).
        </p>
      </div>

      {/* Unified Everyday Skincare Routine (AM + PM) */}
      <div className="soft-card p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-[26px] leading-none" style={{ color: 'var(--ink-primary)' }}>
              Everyday Skincare Routine
            </h2>
            <p className="text-[12px] mt-1 tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
              {doneDailyCount} of {selfCare.dailyRoutine.length} completed today (Morning AM &amp; Night PM)
            </p>
          </div>
          <Flower2 size={22} style={{ color: 'var(--accent-rose)' }} />
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {selfCare.dailyRoutine.map((step) => {
            const done = Boolean(checkedToday[step.id]);
            return (
              <li
                key={step.id}
                className="group flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5"
                style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => onToggleDailyStep(step.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left text-[13px] font-medium cursor-pointer"
                >
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors"
                    style={{
                      backgroundColor: done ? 'var(--accent-sage)' : 'transparent',
                      border: done ? 'none' : '1.5px solid var(--border-strong)',
                      color: '#FFFFFF',
                    }}
                  >
                    {done && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span
                    className={`truncate ${done ? 'line-through opacity-55' : ''}`}
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {step.label}
                  </span>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor:
                        step.period === 'PM'
                          ? 'rgba(111, 155, 120, 0.16)'
                          : 'var(--accent-rose-soft)',
                      color: step.period === 'PM' ? 'var(--accent-sage)' : 'var(--accent-rose)',
                    }}
                  >
                    {step.period}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteDailyStep(step.id)}
                    aria-label={`Remove ${step.label}`}
                    className="opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <form onSubmit={handleAddDaily} className="flex flex-wrap gap-2 pt-1">
          <input
            value={stepInput}
            onChange={(e) => setStepInput(e.target.value)}
            placeholder="Add everyday skincare step..."
            className="min-w-[180px] flex-1 rounded-xl px-3.5 py-2 text-[12.5px] outline-none"
            style={{
              backgroundColor: 'var(--bg-card-soft)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          />
          <select
            value={stepPeriod}
            onChange={(e) => setStepPeriod(e.target.value as 'AM' | 'PM')}
            className="rounded-xl px-3 py-2 text-[12px] font-semibold outline-none"
            style={{
              backgroundColor: 'var(--bg-card-soft)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            <option value="AM">Morning (AM)</option>
            <option value="PM">Night (PM)</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-full text-[12px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Plus size={13} /> Add Step
          </button>
        </form>
      </div>

      {/* Weekly Self-Care & Hair Plan: All 7 Days in One Horizontal Line */}
      <div className="soft-card p-6 space-y-4">
        <div>
          <h2 className="font-serif-display text-[26px] leading-none" style={{ color: 'var(--ink-primary)' }}>
            Weekly Self-Care &amp; Hair Plan
          </h2>
          <p className="text-[12px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
            Tasks stay permanently; checkboxes reset automatically every Monday.
          </p>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[960px] grid-cols-7 gap-2.5">
            {WEEK_DAYS.map((day) => {
              const isToday = day === todayWeekday;
              const tasks = selfCare.weeklyTasks[day] || [];
              return (
                <div
                  key={day}
                  className="flex min-h-[220px] flex-col justify-between rounded-2xl p-3"
                  style={{
                    backgroundColor: isToday ? 'var(--accent-rose-soft)' : 'var(--bg-card-soft)',
                    border: isToday
                      ? '1.5px solid var(--accent-rose)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div
                      className="mb-2.5 flex items-center justify-between pb-2"
                      style={{ borderBottom: '1px solid var(--border-subtle)' }}
                    >
                      <span className="font-serif-display text-[19px] leading-none" style={{ color: 'var(--ink-primary)' }}>
                        {day.slice(0, 3)}
                      </span>
                      {isToday && (
                        <span
                          className="rounded-full px-1.5 py-0.5 text-[9px] font-bold text-white"
                          style={{ backgroundColor: 'var(--accent-rose)' }}
                        >
                          TODAY
                        </span>
                      )}
                    </div>

                    <ul className="space-y-1.5">
                      {tasks.map((t) => {
                        const isDone = Boolean(checkedThisWeek[t.id]);
                        return (
                          <li key={t.id} className="group flex items-start justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => onToggleWeeklyTask(t.id)}
                              className="flex min-w-0 flex-1 items-start gap-1.5 text-left text-[11.5px] cursor-pointer"
                            >
                              <span
                                className="mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: isDone ? 'var(--accent-sage)' : 'transparent',
                                  border: isDone ? 'none' : '1.5px solid var(--border-strong)',
                                  color: '#FFFFFF',
                                }}
                              >
                                {isDone && <Check size={9} strokeWidth={3} />}
                              </span>
                              <span
                                className={isDone ? 'line-through opacity-55' : ''}
                                style={{ color: 'var(--ink-primary)' }}
                              >
                                {t.label}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteWeeklyTask(day, t.id)}
                              aria-label={`Delete ${t.label}`}
                              className="opacity-0 group-hover:opacity-100 cursor-pointer pt-0.5"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              <Trash2 size={11} />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = (dayDraft[day] || '').trim();
                      if (!val) return;
                      onAddWeeklyTask(day, val);
                      setDayDraft((prev) => ({ ...prev, [day]: '' }));
                    }}
                    className="mt-3 flex items-center gap-1 pt-2"
                    style={{ borderTop: '1px dashed var(--border-strong)' }}
                  >
                    <Plus size={11} style={{ color: 'var(--ink-muted)' }} />
                    <input
                      value={dayDraft[day] || ''}
                      onChange={(e) => setDayDraft((prev) => ({ ...prev, [day]: e.target.value }))}
                      placeholder="Add task..."
                      className="w-full bg-transparent text-[11px] outline-none"
                      style={{ color: 'var(--ink-primary)' }}
                    />
                  </form>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
