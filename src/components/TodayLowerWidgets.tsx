import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Flame,
  Footprints,
  Minus,
  Plus,
  Star,
  Trash2,
  Trees,
} from 'lucide-react';
import type { Book, Goal, ScheduleEvent, SkyMode, TabId, ThemeMode, TodayTask } from '../types';
import { computeGoalTreeProgress } from '../utils/domain';

interface TodayLowerWidgetsProps {
  events: ScheduleEvent[];
  books: Book[];
  goals: Goal[];
  tasks: TodayTask[];
  todayKey: string;
  onAddTask: (text: string, topThree: boolean) => void;
  onToggleTask: (id: string) => void;
  onToggleTaskStar: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onArchiveDoneTasks: () => void;
  stepsToday: number;
  weeklySteps: number[];
  onLogWalk: (delta: number) => void;
  onSetSteps: (steps: number) => void;
  xpToday: number;
  streakDays: number;
  theme: ThemeMode;
  skyMode: SkyMode;
  onNavigate: (tab: TabId) => void;
  onOpenQuickAdd: () => void;
}

export const TodayLowerWidgets: React.FC<TodayLowerWidgetsProps> = ({
  events,
  books,
  goals,
  tasks,
  todayKey,
  onAddTask,
  onToggleTask,
  onToggleTaskStar,
  onDeleteTask,
  onArchiveDoneTasks,
  stepsToday,
  weeklySteps,
  onLogWalk,
  onSetSteps,
  xpToday,
  streakDays,
  theme,
  skyMode,
  onNavigate,
  onOpenQuickAdd,
}) => {
  // Interactive Forest cherry-blossom shake
  const [petalBurst, setPetalBurst] = useState(0);

  // Today's List input
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskStar, setNewTaskStar] = useState(false);

  // Flexible Walk Steps logging (quick chips + custom input!)
  const [customStepsInput, setCustomStepsInput] = useState('');
  const [walkPop, setWalkPop] = useState<{ key: number; label: string } | null>(null);

  // Live clock for schedule playhead
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(id);
  }, []);

  // Interactive Breathe timer
  const [breatheDuration, setBreatheDuration] = useState<1 | 3 | 5>(1);
  const [breathing, setBreathing] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');
  const [breathSecondsLeft, setBreathSecondsLeft] = useState(60);

  useEffect(() => {
    if (!breathing) return;
    const interval = window.setInterval(() => {
      setBreathSecondsLeft((s) => {
        if (s <= 1) {
          setBreathing(false);
          return breatheDuration * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [breathing, breatheDuration]);

  useEffect(() => {
    if (!breathing) return;
    const phases: ('Inhale' | 'Hold' | 'Exhale')[] = ['Inhale', 'Hold', 'Exhale'];
    let idx = 0;
    const phaseTimer = window.setInterval(() => {
      idx = (idx + 1) % 3;
      setBreathPhase(phases[idx]);
    }, 4000);
    return () => window.clearInterval(phaseTimer);
  }, [breathing]);

  const toggleBreathing = () => {
    if (breathing) {
      setBreathing(false);
    } else {
      setBreathPhase('Inhale');
      setBreathSecondsLeft(breatheDuration * 60);
      setBreathing(true);
    }
  };

  // Current day index (Mon=0..Sun=6)
  const todayDayIdx = useMemo(() => {
    const d = now.getDay();
    return d === 0 ? 6 : d - 1;
  }, [now]);

  const todayEvents = useMemo(() => {
    const exact = events.filter((e) => e.dayIndex === todayDayIdx);
    const list = exact.length > 0 ? exact : events.filter((e) => e.dayIndex === 2);
    return list.sort((a, b) => a.startHour - b.startHour);
  }, [events, todayDayIdx]);

  const totalPlannedHours = useMemo(
    () => todayEvents.reduce((sum, e) => sum + e.durationHours, 0),
    [todayEvents]
  );

  // Deterministic 38-week consistency heatmap
  const heatmapData = useMemo(() => {
    const grid: number[][] = [];
    for (let w = 0; w < 38; w++) {
      const col: number[] = [];
      for (let d = 0; d < 7; d++) {
        const seed = (w * 13 + d * 7 + w * d) % 17;
        const val =
          w > 35 && d > 3 ? 0 : seed < 4 ? 0 : seed < 8 ? 1 : seed < 12 ? 2 : seed < 15 ? 3 : 4;
        col.push(val);
      }
      grid.push(col);
    }
    return grid;
  }, []);

  const finishedBooks = books.filter((b) => b.status === 'finished');
  const totalForestXp = Math.min(880, 12 + Math.max(0, xpToday - 65));

  const currentHourDec = now.getHours() + now.getMinutes() / 60;
  const playheadPct = Math.min(96, Math.max(4, ((currentHourDec - 6) / 16) * 100));

  const activeTodayTasks = tasks.filter(
    (t) => !t.archived && (!t.dueDate || t.dueDate === todayKey)
  );
  const doneActiveCount = activeTodayTasks.filter((t) => t.done).length;
  const topThreeTasks = activeTodayTasks.filter((t) => t.topThree);
  const laterTasks = activeTodayTasks.filter((t) => !t.topThree);
  const tasksDonePct =
    activeTodayTasks.length === 0
      ? 0
      : Math.round((doneActiveCount / activeTodayTasks.length) * 100);

  const stepGoal = 8000;
  const stepRatio = Math.min(1, stepsToday / stepGoal);
  const stepsRemaining = Math.max(0, stepGoal - stepsToday);

  const triggerStepLog = (delta: number) => {
    if (delta === 0) return;
    onLogWalk(delta);
    setWalkPop({
      key: Date.now(),
      label: delta > 0 ? `+${delta.toLocaleString()}` : `${delta.toLocaleString()}`,
    });
  };

  const handleCustomStepsAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.round(parseFloat(customStepsInput));
    if (isNaN(num) || num <= 0) return;
    triggerStepLog(num);
    setCustomStepsInput('');
  };

  const handleCustomStepsSet = () => {
    const num = Math.round(parseFloat(customStepsInput));
    if (isNaN(num) || num < 0) return;
    onSetSteps(num);
    setWalkPop({ key: Date.now(), label: `Set ${num.toLocaleString()}` });
    setCustomStepsInput('');
  };

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    onAddTask(newTaskText.trim(), newTaskStar);
    setNewTaskText('');
    setNewTaskStar(false);
  };

  return (
    <div className="space-y-4">
      {/* 1. Today's Schedule Horizontal Twilight Timeline */}
      <div
        className="relative overflow-hidden rounded-[22px] p-5 select-none"
        style={{
          minHeight: 174,
          background:
            skyMode === 'night'
              ? 'linear-gradient(100deg, #1E1C3A 0%, #2D2650 45%, #3B2E5C 78%, #1A1632 100%)'
              : 'linear-gradient(100deg, #8BB8DA 0%, #BBD5E8 34%, #8E84AC 66%, #4B3A62 100%)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <svg
          className="absolute right-0 top-0 h-full w-1/2 pointer-events-none opacity-65"
          viewBox="0 0 260 170"
        >
          <circle cx="120" cy="28" r="1.2" fill="#FFF7DF" />
          <circle cx="165" cy="44" r="1.5" fill="#FFF7DF" />
          <circle cx="192" cy="24" r="1" fill="#FFF7DF" />
          <circle cx="148" cy="72" r="1.1" fill="#FFF7DF" />
          <circle cx="204" cy="64" r="1.3" fill="#FFF7DF" />
          <circle cx="236" cy="34" r="1.4" fill="#FFF7DF" />
        </svg>

        {/* Header */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2
              className="font-serif-display text-[24px] leading-none"
              style={{ color: skyMode === 'night' ? '#F8F2FA' : '#282433' }}
            >
              Today&apos;s schedule
            </h2>
            <p
              className="text-[11.5px] mt-1 font-medium tabular-nums"
              style={{
                color: skyMode === 'night' ? 'rgba(248,242,250,0.72)' : 'rgba(40,36,51,0.72)',
              }}
            >
              {todayEvents.length} blocks · Planned {totalPlannedHours.toFixed(1)}h · Free{' '}
              {Math.max(0, 16 - totalPlannedHours).toFixed(1)}h
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="px-3 py-1 rounded-full text-[11.5px] font-semibold bg-white/90 text-[#3B2F2A] hover:bg-white transition-colors active:scale-95 cursor-pointer shadow-sm"
            >
              Open calendar
            </button>
            <button
              type="button"
              onClick={onOpenQuickAdd}
              title="Add event"
              aria-label="Add event"
              className="w-7 h-7 rounded-full bg-white/90 text-[#3B2F2A] flex items-center justify-center hover:bg-white transition-transform active:scale-95 cursor-pointer shadow-sm"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>

        {/* Horizontal Timeline Track + Live Sun/Moon Playhead */}
        <div className="relative z-10 h-[86px] mt-1">
          <div className="absolute inset-x-0 bottom-0 flex justify-between text-[10px] font-medium text-white/75 px-1 tabular-nums">
            <span>6 AM</span>
            <span>9 AM</span>
            <span>12 PM</span>
            <span>3 PM</span>
            <span>6 PM</span>
            <span>9 PM</span>
          </div>

          {/* Live Current Time Vertical Marker */}
          <div
            className="absolute top-0 bottom-5 w-[1.5px] z-20 transition-all duration-500"
            style={{
              left: `${playheadPct}%`,
              background: 'linear-gradient(180deg, #FFE89E 0%, rgba(255,232,158,0.18) 100%)',
            }}
          >
            <span
              className="absolute -top-1.5 -left-[5px] w-3 h-3 rounded-full"
              style={{
                backgroundColor: skyMode === 'night' ? '#FFF6D4' : '#FFF0AE',
                boxShadow: '0 0 12px 4px rgba(255, 236, 153, 0.75)',
              }}
            />
          </div>

          {/* Floating Event Pills */}
          {todayEvents.map((ev, idx) => {
            const leftPct = Math.min(82, Math.max(2, ((ev.startHour - 6) / 16) * 100));
            const widthPct = Math.min(28, Math.max(11, (ev.durationHours / 16) * 100 + 8));
            const topOffset = idx % 2 === 0 ? 4 : 36;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => onNavigate('calendar')}
                className="absolute z-10 px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-left shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer"
                style={{
                  left: `${leftPct}%`,
                  minWidth: `${widthPct}%`,
                  maxWidth: 195,
                  top: topOffset,
                }}
              >
                <div className="text-[11.5px] font-semibold text-[#3B2F2A] truncate">
                  {ev.title}
                </div>
                <div className="text-[10px] text-[#867871] tabular-nums">
                  {ev.timeLabel} · {ev.durationHours}h
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Main Today Action Row: Today's List (6 cols) + Flexible Daily Walk (6 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Today's List (6 cols) */}
        <div className="soft-card p-5 lg:col-span-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2
                  className="font-serif-display text-[25px] leading-none"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  Today&apos;s list
                </h2>
                <p className="text-[11.5px] mt-1 font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  Star your top three priorities so the day stays focused
                </p>
              </div>
              <div className="flex items-center gap-2">
                {doneActiveCount > 0 && (
                  <button
                    type="button"
                    onClick={onArchiveDoneTasks}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
                    style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
                  >
                    Clear done ({doneActiveCount})
                  </button>
                )}
                <span
                  className="px-2.5 py-1 rounded-full text-[11.5px] font-bold tabular-nums"
                  style={{ backgroundColor: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' }}
                >
                  {tasksDonePct}% done
                </span>
              </div>
            </div>

            {/* TOP THREE */}
            <div className="mb-3">
              <div
                className="text-[10px] font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1"
                style={{ color: 'var(--accent-rose)' }}
              >
                <Star size={10} fill="currentColor" /> Top three
              </div>
              <div className="space-y-1.5">
                {topThreeTasks.map((t) => (
                  <div
                    key={t.id}
                    className="group flex items-center gap-2.5 px-3 py-2 rounded-xl transition-colors hover:bg-[var(--bg-hover)]"
                    style={{ backgroundColor: 'var(--bg-card-soft)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(t.id)}
                      aria-label={`Toggle ${t.text}`}
                      className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      style={{
                        backgroundColor: t.done ? 'var(--accent-sage)' : 'transparent',
                        border: t.done ? 'none' : '1.5px solid var(--border-strong)',
                        color: '#FFFFFF',
                      }}
                    >
                      {t.done && <Check size={10} strokeWidth={3} />}
                    </button>
                    <span
                      onClick={() => onToggleTask(t.id)}
                      className={`flex-1 text-[12.5px] font-medium cursor-pointer ${
                        t.done ? 'line-through opacity-55' : ''
                      }`}
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {t.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleTaskStar(t.id)}
                      title="Move to Later today"
                      className="text-[#D4A045] cursor-pointer hover:scale-110 transition-transform"
                    >
                      <Star size={13} fill="currentColor" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(t.id)}
                      title="Delete task"
                      className="opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* LATER TODAY */}
            <div>
              <div
                className="text-[10px] font-bold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--ink-muted)' }}
              >
                Later today
              </div>
              <div className="space-y-1">
                {laterTasks.map((t) => (
                  <div
                    key={t.id}
                    className="group flex items-center gap-2.5 px-3 py-1.5 rounded-xl transition-colors hover:bg-[var(--bg-hover)]"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(t.id)}
                      aria-label={`Toggle ${t.text}`}
                      className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: t.done ? 'var(--accent-sage)' : 'transparent',
                        border: t.done ? 'none' : '1.5px solid var(--border-strong)',
                        color: '#FFFFFF',
                      }}
                    >
                      {t.done && <Check size={10} strokeWidth={3} />}
                    </button>
                    <span
                      onClick={() => onToggleTask(t.id)}
                      className={`flex-1 text-[12.5px] cursor-pointer ${
                        t.done ? 'line-through opacity-55' : ''
                      }`}
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {t.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleTaskStar(t.id)}
                      title="Promote to Top three"
                      className="opacity-45 hover:opacity-100 cursor-pointer"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      <Star size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(t.id)}
                      title="Delete task"
                      className="opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Inline Add Task Input */}
          <form onSubmit={handleTaskSubmit} className="flex items-center gap-2 pt-1">
            <input
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="Add a task and press Enter..."
              className="flex-1 px-3.5 py-2 rounded-xl text-[12.5px] outline-none"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            />
            <button
              type="button"
              onClick={() => setNewTaskStar((s) => !s)}
              title="Mark as Top three"
              className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition-colors"
              style={{
                backgroundColor: newTaskStar ? 'var(--accent-rose-soft)' : 'var(--bg-card-soft)',
                color: newTaskStar ? '#D4A045' : 'var(--ink-muted)',
              }}
            >
              <Star size={14} fill={newTaskStar ? 'currentColor' : 'none'} />
            </button>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl text-[12px] font-semibold text-white active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              Add
            </button>
          </form>
        </div>

        {/* Flexible Daily Walk & Steps Lighthouse (6 cols) */}
        <div className="soft-card p-5 lg:col-span-6 flex flex-col justify-between gap-3 relative overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--accent-sage)' }}>
                <Footprints size={13} />
                <span>DAILY WALK</span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                <h2 className="font-serif-display text-[28px] leading-none tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                  {stepsToday.toLocaleString()}
                </h2>
                <span className="text-[12px] font-medium tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                  / 8,000 steps · {stepsRemaining === 0 ? 'Lighthouse reached!' : `${stepsRemaining.toLocaleString()} left`}
                </span>
              </div>
            </div>

            {/* Flexible Quick Chips (+500, +1k, +2.5k, -500) */}
            <div className="relative flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => triggerStepLog(-500)}
                title="Remove 500 steps"
                aria-label="Subtract 500 steps"
                className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
              >
                <Minus size={12} />
              </button>
              {[500, 1000, 2500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => triggerStepLog(amt)}
                  className="h-7 px-2.5 rounded-full text-[11px] font-bold text-white active:scale-95 transition-transform cursor-pointer tabular-nums"
                  style={{ backgroundColor: 'var(--accent-sage)' }}
                >
                  +{amt >= 1000 ? `${amt / 1000}k` : amt}
                </button>
              ))}
              {walkPop && (
                <span
                  key={walkPop.key}
                  className="animate-xp-float pointer-events-none absolute left-1/2 -top-3 px-2 py-0.5 rounded-full text-[10.5px] font-bold text-white whitespace-nowrap"
                  style={{ backgroundColor: '#2E4F38' }}
                >
                  {walkPop.label}
                </span>
              )}
            </div>
          </div>

          {/* Custom Step Entry (Add any number OR Set exact step count) */}
          <form onSubmit={handleCustomStepsAdd} className="flex items-center gap-1.5">
            <input
              type="number"
              min="0"
              step="50"
              value={customStepsInput}
              onChange={(e) => setCustomStepsInput(e.target.value)}
              placeholder="Enter custom steps (e.g., 1450 or 6200)..."
              className="flex-1 min-w-0 px-3 py-1.5 rounded-xl text-[12px] outline-none tabular-nums"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl text-[11.5px] font-semibold text-white active:scale-95 transition-transform cursor-pointer shrink-0"
              style={{ backgroundColor: 'var(--accent-sage)' }}
            >
              + Add
            </button>
            <button
              type="button"
              onClick={handleCustomStepsSet}
              title="Set today's total to this exact step count"
              className="px-3 py-1.5 rounded-xl text-[11.5px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              Set total
            </button>
          </form>

          {/* Illustrated Coastal Path to Lighthouse */}
          <div
            className="rounded-2xl overflow-hidden px-3 pt-2 pb-1"
            style={{
              background:
                theme === 'mocha'
                  ? 'linear-gradient(180deg, #EAF4EC 0%, #F7FAF5 100%)'
                  : 'linear-gradient(180deg, #1E2C27 0%, #242E2B 100%)',
            }}
          >
            <svg viewBox="0 0 460 74" className="w-full h-[64px]">
              <path
                d="M28 58 Q150 54 250 58 T425 56"
                fill="none"
                stroke={theme === 'mocha' ? '#CFE1D2' : '#354F44'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="6 6"
              />
              <g transform="translate(14, 34)">
                <rect x="4" y="10" width="18" height="14" rx="1" fill="#F2E7DC" />
                <polygon points="1,11 13,2 25,11" fill="#C47862" />
                <rect x="11" y="16" width="5" height="8" fill="#8C624D" />
              </g>
              {[95, 175, 295].map((tx, i) => (
                <g key={i} transform={`translate(${tx}, 32)`}>
                  <polygon points="8,0 0,20 16,20" fill="#6F9B78" opacity="0.85" />
                  <rect x="7" y="20" width="2" height="5" fill="#7D5A46" />
                </g>
              ))}
              <g transform="translate(410, 12)">
                <polygon points="10,44 14,12 22,12 26,44" fill="#FAF6F0" stroke="#C96A7A" strokeWidth="1" />
                <rect x="13" y="22" width="10" height="5" fill="#C96A7A" />
                <rect x="12" y="33" width="12" height="5" fill="#C96A7A" />
                <rect x="14" y="6" width="8" height="6" fill="#FFE696" />
                <polygon points="12,6 18,0 24,6" fill="#C96A7A" />
                <polygon points="14,9 -24,-2 -24,18" fill="#FFE89E" opacity={stepRatio >= 1 ? 0.55 : 0.22} />
              </g>
              <g
                style={{
                  transform: `translateX(${38 + stepRatio * 356}px)`,
                  transition: 'transform 520ms cubic-bezier(0.23, 1, 0.32, 1)',
                }}
              >
                <circle cx="0" cy="36" r="4.2" fill="#3B2F2A" />
                <path d="M0 41 L0 51 M0 44 L-5 49 M0 44 L5 48 M0 51 L-4 58 M0 51 L5 58" stroke="#C96A7A" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            </svg>
          </div>

          {/* 7-Day Mint Bar Chart + Goal 8k Line */}
          <div className="relative pt-1">
            <div
              className="absolute inset-x-0 border-t border-dashed pointer-events-none flex justify-end"
              style={{ top: '26%', borderColor: 'var(--accent-sage)', opacity: 0.55 }}
            >
              <span className="text-[9px] font-semibold -mt-3.5 pr-1" style={{ color: 'var(--accent-sage)' }}>
                Goal 8k
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2 items-end h-[50px]">
              {['M', 'T', 'W', 'T', 'F', 'S', 'Today'].map((lbl, idx) => {
                const val = idx === 6 ? stepsToday : weeklySteps[idx] || 6000;
                const pct = Math.min(100, Math.max(12, Math.round((val / 10000) * 100)));
                return (
                  <div key={idx} className="flex flex-col items-center gap-1 h-full justify-end">
                    <div className="w-full flex-1 flex items-end">
                      <div
                        title={`${val.toLocaleString()} steps`}
                        className="w-full rounded-t-md transition-all duration-300"
                        style={{
                          height: `${pct}%`,
                          backgroundColor: val >= stepGoal ? 'var(--accent-sage)' : '#9EC7A7',
                          opacity: idx === 6 ? 1 : 0.72,
                        }}
                      />
                    </div>
                    <span className="text-[9.5px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                      {lbl}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Wooden Bookshelf Strip -> Opens Hobbies */}
      <button
        type="button"
        onClick={() => onNavigate('library')}
        className="w-full block text-left rounded-[22px] overflow-hidden relative transition-transform hover:scale-[1.003] cursor-pointer"
        style={{
          background: 'linear-gradient(180deg, #5F422F 0%, #704F39 78%, #4F3625 100%)',
          boxShadow: 'var(--shadow-card)',
          padding: '16px 20px 14px',
        }}
      >
        <div className="flex items-end justify-between gap-3">
          <div className="flex items-end gap-1.5 overflow-x-auto pb-1">
            {finishedBooks.map((book, idx) => {
              const heights = [76, 84, 72, 86, 78, 82, 74, 85, 77, 81, 79];
              const widths = [24, 28, 22, 26, 25, 29, 23, 25, 26, 24, 27];
              return (
                <div
                  key={book.id}
                  title={`${book.title} — ${book.author}`}
                  className="rounded-t-[3px] rounded-b-[1px] flex items-center justify-center shrink-0 relative transition-transform hover:-translate-y-1.5"
                  style={{
                    width: widths[idx % widths.length],
                    height: heights[idx % heights.length],
                    backgroundColor: book.spineColor,
                    boxShadow: 'inset -3px 0 6px rgba(0,0,0,0.22), 1px 0 3px rgba(0,0,0,0.25)',
                  }}
                >
                  <span
                    className="text-[8.5px] font-semibold tracking-tight truncate px-1"
                    style={{
                      color: book.accentColor,
                      writingMode: 'vertical-rl',
                      transform: 'rotate(180deg)',
                      maxHeight: '85%',
                    }}
                  >
                    {book.title}
                  </span>
                </div>
              );
            })}
          </div>

          <div
            className="shrink-0 w-[64px] h-[68px] rounded-lg flex flex-col items-center justify-center"
            style={{
              backgroundColor: '#FAF5EE',
              border: '3px solid #D9C3A8',
              boxShadow: '0 4px 10px rgba(0,0,0,0.28)',
            }}
          >
            <span className="font-serif-display text-[28px] leading-none text-[#3B2F2A]">
              {finishedBooks.length}
            </span>
            <span className="text-[8.5px] font-semibold text-[#8C7A6B] mt-0.5">of 24 in 2026</span>
          </div>
        </div>
        <div
          className="mt-1 h-2.5 -mx-5 -mb-3.5"
          style={{
            background: 'linear-gradient(180deg, #8F6A4E 0%, #6B4B35 100%)',
            boxShadow: '0 -1px 0 rgba(255,255,255,0.14)',
          }}
        />
      </button>

      {/* 4. Forest (Left) + Breathe & Consistency Stack (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className="lg:col-span-7 rounded-[22px] p-5 flex flex-col justify-between relative overflow-hidden"
          style={{
            backgroundColor: theme === 'mocha' ? '#F2F7F3' : '#1E2923',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
            minHeight: 330,
          }}
        >
          <div className="flex items-start justify-between relative z-10">
            <div>
              <h2 className="font-serif-display text-[26px] leading-none" style={{ color: 'var(--ink-primary)' }}>
                Forest
              </h2>
              <p className="text-[12px] mt-1 font-medium" style={{ color: 'var(--ink-secondary)' }}>
                Level 12 · {880 - totalForestXp} XP until Milestone
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                style={{ backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)' }}
              >
                <Flame size={12} className="text-[#D47A59]" /> {streakDays}
              </span>
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                style={{ backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)' }}
              >
                <Trees size={12} className="text-[#5E8D69]" /> 3
              </span>
            </div>
          </div>

          <div
            onClick={() => setPetalBurst((c) => c + 1)}
            title="Click to shake cherry blossoms"
            className="relative flex items-center justify-center my-2 cursor-pointer group"
          >
            <svg viewBox="0 0 360 220" className="w-full max-w-[340px] h-[215px]">
              <ellipse cx="180" cy="198" rx="132" ry="22" fill={theme === 'mocha' ? '#C7DFC9' : '#2C4435'} />
              <ellipse cx="180" cy="198" rx="95" ry="12" fill={theme === 'mocha' ? '#9BC29F' : '#395A45'} opacity="0.7" />
              <g
                className="transition-transform duration-300 group-hover:scale-[1.02]"
                style={{ transformOrigin: '180px 195px' }}
              >
                <path
                  d="M171 196 C173 162 175 135 173 114 C160 100 138 92 114 88 M179 116 C188 98 205 84 228 76 M176 125 C177 102 178 82 180 62 M168 112 C152 94 146 78 140 66 M185 110 C205 104 228 102 246 108"
                  stroke="#7D5A46"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                />
                <path d="M167 196 C172 172 173 145 172 120 L186 120 C185 148 187 175 193 196 Z" fill="#7D5A46" />
                {[
                  { cx: 112, cy: 86, r: 24, c: '#7EB386' },
                  { cx: 140, cy: 62, r: 28, c: '#8AC093' },
                  { cx: 180, cy: 50, r: 32, c: '#7EB386' },
                  { cx: 222, cy: 66, r: 27, c: '#8AC093' },
                  { cx: 246, cy: 96, r: 23, c: '#7EB386' },
                  { cx: 148, cy: 96, r: 22, c: '#8AC093' },
                  { cx: 212, cy: 96, r: 24, c: '#7EB386' },
                ].map((leaf, i) => (
                  <circle key={i} cx={leaf.cx} cy={leaf.cy} r={leaf.r} fill={leaf.c} opacity="0.88" />
                ))}
                {[
                  [106, 82, 16, '#F5B5C3'],
                  [128, 66, 18, '#F9C9D4'],
                  [152, 50, 17, '#F2A3B6'],
                  [178, 44, 21, '#F9C9D4'],
                  [204, 52, 18, '#F5B5C3'],
                  [230, 68, 17, '#F9C9D4'],
                  [250, 92, 15, '#F2A3B6'],
                  [124, 96, 14, '#F9C9D4'],
                  [166, 74, 16, '#FAD5DE'],
                  [200, 82, 16, '#F5B5C3'],
                  [228, 98, 14, '#FAD5DE'],
                  [96, 102, 12, '#F5B5C3'],
                ].map(([cx, cy, r, fill], i) => (
                  <g key={i}>
                    <circle cx={cx as number} cy={cy as number} r={r as number} fill={fill as string} />
                    <circle
                      cx={(cx as number) - 4}
                      cy={(cy as number) - 4}
                      r={(r as number) * 0.45}
                      fill="#FFF4F7"
                      opacity="0.55"
                    />
                  </g>
                ))}
              </g>

              {[
                { x: 122, y: 108, delay: '0s' },
                { x: 162, y: 94, delay: '1.1s' },
                { x: 205, y: 102, delay: '2.2s' },
                { x: 242, y: 112, delay: '0.6s' },
                { x: 145, y: 118, delay: '2.9s' },
                ...(petalBurst > 0
                  ? [
                      { x: 132, y: 85, delay: '0.1s' },
                      { x: 185, y: 80, delay: '0.25s' },
                      { x: 222, y: 88, delay: '0.4s' },
                    ]
                  : []),
              ].map((p, idx) => (
                <ellipse
                  key={`${petalBurst}-${idx}`}
                  cx={p.x}
                  cy={p.y}
                  rx="4.2"
                  ry="2.3"
                  fill="#F3A6B9"
                  className="animate-petal"
                  style={{ animationDelay: p.delay }}
                />
              ))}
            </svg>
          </div>

          <div className="relative z-10">
            <div className="h-2 rounded-full overflow-hidden mb-1.5" style={{ backgroundColor: 'rgba(111,155,120,0.18)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(4, (totalForestXp / 880) * 100)}%`,
                  backgroundColor: '#6F9B78',
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
              <span>{totalForestXp} of 880 XP</span>
              <span>{xpToday + 80} earned today</span>
            </div>
          </div>
        </div>

        {/* Right Stack: Breathe + Consistency */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div
            className="rounded-[22px] p-5 flex flex-col justify-between relative overflow-hidden"
            style={{
              background:
                theme === 'mocha'
                  ? 'linear-gradient(145deg, #EAF3F9 0%, #F5F9FC 100%)'
                  : 'linear-gradient(145deg, #1E2A36 0%, #242235 100%)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
              minHeight: 182,
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-[24px] leading-none" style={{ color: 'var(--ink-primary)' }}>
                Breathe
              </h2>
              <span className="text-[11px] font-medium tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                {breathing
                  ? `${Math.floor(breathSecondsLeft / 60)}:${String(breathSecondsLeft % 60).padStart(2, '0')}`
                  : '4 · 4 · 4 calm'}
              </span>
            </div>

            <div className="flex items-center justify-center my-3">
              <button
                type="button"
                onClick={toggleBreathing}
                className="relative flex items-center justify-center w-24 h-24 rounded-full cursor-pointer group"
              >
                <span
                  className="absolute inset-0 rounded-full transition-transform duration-[3800ms] ease-in-out"
                  style={{
                    backgroundColor: 'rgba(112, 166, 209, 0.2)',
                    transform: breathing && breathPhase !== 'Exhale' ? 'scale(1.22)' : 'scale(0.92)',
                  }}
                />
                <span
                  className="absolute inset-3 rounded-full transition-transform duration-[3800ms] ease-in-out"
                  style={{
                    backgroundColor: 'rgba(112, 166, 209, 0.34)',
                    transform: breathing && breathPhase !== 'Exhale' ? 'scale(1.16)' : 'scale(0.9)',
                  }}
                />
                <span
                  className="relative z-10 w-14 h-14 rounded-full flex items-center justify-center text-[11.5px] font-semibold text-white shadow-sm"
                  style={{ backgroundColor: '#699EC9' }}
                >
                  {breathing ? breathPhase : 'Start'}
                </span>
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5">
              {([1, 3, 5] as const).map((mins) => {
                const active = breatheDuration === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      setBreatheDuration(mins);
                      setBreathSecondsLeft(mins * 60);
                    }}
                    className="px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--ink-primary)' : 'rgba(255,255,255,0.65)',
                      color: active ? 'var(--bg-card)' : '#524946',
                    }}
                  >
                    {mins} min
                  </button>
                );
              })}
            </div>
          </div>

          <div className="soft-card p-5 flex-1 flex flex-col justify-between">
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="font-serif-display text-[21px] leading-none" style={{ color: 'var(--ink-primary)' }}>
                Consistency, last 38 weeks
              </h3>
              <span className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                84% avg
              </span>
            </div>

            <div className="grid grid-flow-col gap-[3px] overflow-x-auto pb-1">
              {heatmapData.map((col, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                  {col.map((lvl, dIdx) => {
                    const colors =
                      theme === 'mocha'
                        ? ['#F3ECE7', '#E8D5DB', '#DEAAB6', '#D28394', '#C46478']
                        : ['#2B2233', '#3E2B3D', '#5D394C', '#8C4E63', '#C96A7A'];
                    return (
                      <span
                        key={dIdx}
                        title={`Week ${wIdx + 1}, Day ${dIdx + 1}: ${lvl * 3} habits`}
                        className="w-[8.5px] h-[8.5px] rounded-[2px] block"
                        style={{ backgroundColor: colors[lvl] }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Bottom Preview Row: Goals + Vision Board */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="soft-card p-5 lg:col-span-7">
          <div className="flex items-baseline justify-between mb-3.5">
            <h2 className="font-serif-display text-[24px] leading-none" style={{ color: 'var(--ink-primary)' }}>
              Goals
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="text-[12px] font-medium hover:underline cursor-pointer"
              style={{ color: 'var(--ink-secondary)' }}
            >
              See all
            </button>
          </div>

          <div className="space-y-3">
            {goals.slice(0, 3).map((g) => {
              const tree = computeGoalTreeProgress(g.milestones || []);
              const pct =
                tree.totalLeaves > 0
                  ? tree.pct
                  : Math.min(100, Math.round((g.current / Math.max(1, g.target)) * 100));
              const r = 15;
              const circ = 2 * Math.PI * r;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onNavigate('goals')}
                  className="w-full flex items-center justify-between p-2.5 rounded-2xl transition-colors hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <svg width="38" height="38" viewBox="0 0 38 38" className="shrink-0">
                      <circle cx="19" cy="19" r={r} fill="none" stroke="var(--border-subtle)" strokeWidth="3.2" />
                      <circle
                        cx="19"
                        cy="19"
                        r={r}
                        fill="none"
                        stroke={g.color}
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        strokeDashoffset={circ * (1 - pct / 100)}
                        transform="rotate(-90 19 19)"
                      />
                      <text x="19" y="22.5" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--ink-primary)">
                        {pct}%
                      </text>
                    </svg>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                        {g.title}
                      </div>
                      <div className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>
                        {tree.totalLeaves > 0
                          ? `${tree.doneLeaves}/${tree.totalLeaves} steps completed`
                          : `${g.prefix || ''}${g.current} ${g.unit} / ${g.prefix || ''}${g.target} ${g.unit}`}
                      </div>
                    </div>
                  </div>
                  <span
                    className="text-[11px] font-medium px-2.5 py-1 rounded-full shrink-0"
                    style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
                  >
                    {g.deadline}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('vision')}
          className="soft-card p-5 lg:col-span-5 flex flex-col justify-between text-left cursor-pointer group"
        >
          <div className="flex items-baseline justify-between w-full mb-3">
            <h2 className="font-serif-display text-[24px] leading-none" style={{ color: 'var(--ink-primary)' }}>
              Vision board
            </h2>
            <span className="text-[12px] font-medium group-hover:underline" style={{ color: 'var(--ink-secondary)' }}>
              See all
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 items-center py-1 w-full">
            <div className="bg-white p-1.5 pb-3 rounded-lg shadow-sm -rotate-3 transition-transform group-hover:rotate-0">
              <div
                className="h-16 rounded-md"
                style={{ background: 'linear-gradient(180deg, #EFA59A 0%, #F7CE9E 65%, #73779E 100%)' }}
              />
              <p className="text-[8.5px] font-serif-display text-[#4B3F3A] mt-1 text-center truncate">
                Rest more
              </p>
            </div>
            <div className="bg-white p-2 rounded-lg shadow-sm rotate-2 flex items-center justify-center h-[88px] text-center transition-transform group-hover:rotate-0">
              <p className="font-serif-display text-[13px] leading-tight text-[#3B2F2A]">
                2027: calm, strong, free.
              </p>
            </div>
            <div className="bg-white p-1.5 pb-3 rounded-lg shadow-sm -rotate-2 transition-transform group-hover:rotate-0">
              <div
                className="h-16 rounded-md"
                style={{ background: 'linear-gradient(180deg, #BFD2E0 0%, #7E9CB4 65%, #557086 100%)' }}
              />
              <p className="text-[8.5px] font-serif-display text-[#4B3F3A] mt-1 text-center truncate">
                Dolomites
              </p>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};
