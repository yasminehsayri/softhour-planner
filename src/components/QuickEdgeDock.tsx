import React, { useState } from 'react';
import { ArrowRight, Check, ChevronRight, Plus, Star, Trash2 } from 'lucide-react';
import type { TodayTask } from '../types';
import { addDaysToDateKey, formatDateFR } from '../utils/domain';

interface QuickEdgeDockProps {
  todayKey: string;
  tasks: TodayTask[];
  onAddTask: (text: string, dueDate: string, topThree?: boolean) => void;
  onToggleTask: (id: string) => void;
  onMoveTaskDate: (id: string, targetDate: string) => void;
  onDeleteTask: (id: string) => void;
}

export const QuickEdgeDock: React.FC<QuickEdgeDockProps> = ({
  todayKey,
  tasks,
  onAddTask,
  onToggleTask,
  onMoveTaskDate,
  onDeleteTask,
}) => {
  const [activeTab, setActiveTab] = useState<'today' | 'tomorrow' | null>(null);
  const [draft, setDraft] = useState('');

  const tomorrowKey = addDaysToDateKey(todayKey, 1);
  const todayTasks = tasks.filter(
    (t) => !t.archived && (!t.dueDate || t.dueDate === todayKey)
  );
  const tomorrowTasks = tasks.filter((t) => !t.archived && t.dueDate === tomorrowKey);

  const todayOpen = todayTasks.filter((t) => !t.done).length;
  const tomorrowOpen = tomorrowTasks.filter((t) => !t.done).length;

  const list = activeTab === 'tomorrow' ? tomorrowTasks : todayTasks;
  const targetDate = activeTab === 'tomorrow' ? tomorrowKey : todayKey;
  const oppositeDate = activeTab === 'tomorrow' ? todayKey : tomorrowKey;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAddTask(draft.trim(), targetDate, false);
    setDraft('');
  };

  return (
    <>
      {/* Protruding Dual Paper Bookmark Tabs on Right Screen Edge */}
      {!activeTab && (
        <div className="no-print fixed right-0 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-1.5 lg:flex">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            aria-label="Open Today notepad"
            className="flex flex-col items-center rounded-l-2xl px-2.5 py-3.5 shadow-md transition-transform duration-200 hover:-translate-x-1 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-strong)',
              borderRight: 'none',
              color: 'var(--accent-rose)',
            }}
          >
            <span
              className="text-[10.5px] font-bold tabular-nums tracking-wider"
              style={{ writingMode: 'vertical-rl' }}
            >
              {todayOpen} TODAY
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tomorrow')}
            aria-label="Open Tomorrow notepad"
            className="flex flex-col items-center rounded-l-2xl px-2.5 py-3.5 shadow-md transition-transform duration-200 hover:-translate-x-1 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card-soft)',
              border: '1px solid var(--border-strong)',
              borderRight: 'none',
              color: 'var(--accent-sage)',
            }}
          >
            <span
              className="text-[10.5px] font-bold tabular-nums tracking-wider"
              style={{ writingMode: 'vertical-rl' }}
            >
              {tomorrowOpen} TOMORROW
            </span>
          </button>
        </div>
      )}

      {/* Slide-Out Notepad Drawer */}
      {activeTab && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveTab(null);
          }}
        >
          <aside
            className="animate-modal-pop relative flex h-full w-full max-w-[440px] flex-col shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderLeft: '1px solid var(--border-strong)',
            }}
          >
            {/* Opposite Protruding Bookmark Tab */}
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'today' ? 'tomorrow' : 'today')}
              className="absolute -left-[37px] top-28 hidden flex-col items-center rounded-l-2xl px-2.5 py-4 shadow-md transition-transform hover:-translate-x-1 sm:flex cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-strong)',
                borderRight: 'none',
                color: activeTab === 'today' ? 'var(--accent-sage)' : 'var(--accent-rose)',
              }}
            >
              <span
                className="text-[10.5px] font-bold tabular-nums tracking-wider"
                style={{ writingMode: 'vertical-rl' }}
              >
                {activeTab === 'today' ? `${tomorrowOpen} TOMORROW` : `${todayOpen} TODAY`}
              </span>
            </button>

            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-4"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <div>
                  <h2 className="font-serif-display text-[28px] leading-none" style={{ color: 'var(--ink-primary)' }}>
                    {activeTab === 'today' ? 'Today.' : 'Tomorrow.'}
                  </h2>
                  <p className="text-[10.5px] tabular-nums mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                    {formatDateFR(targetDate)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === 'today' ? 'tomorrow' : 'today')}
                  className="rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card-soft)',
                    color: activeTab === 'today' ? 'var(--accent-sage)' : 'var(--accent-rose)',
                  }}
                >
                  {activeTab === 'today' ? `Tomorrow (${tomorrowOpen}) →` : `← Today (${todayOpen})`}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab(null)}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--ink-secondary)',
                }}
              >
                Hide <ChevronRight size={13} />
              </button>
            </div>

            {/* Notepad Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <form onSubmit={handleSubmit} className="flex gap-2">
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Quick add to ${activeTab}...`}
                  className="flex-1 rounded-xl px-3.5 py-2.5 text-[13px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--ink-primary)',
                  }}
                />
                <button
                  type="submit"
                  className="px-4 rounded-xl text-[12px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-rose)' }}
                >
                  <Plus size={14} /> Add
                </button>
              </form>

              <div className="space-y-2">
                {list.length === 0 ? (
                  <p className="text-center py-8 text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                    Clean slate for {activeTab}.
                  </p>
                ) : (
                  list.map((t) => (
                    <div
                      key={t.id}
                      className="group flex items-center gap-2.5 rounded-2xl p-3"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(t.id)}
                        className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: t.done ? 'var(--accent-sage)' : 'transparent',
                          border: t.done ? 'none' : '1.5px solid var(--border-strong)',
                          color: '#FFFFFF',
                        }}
                      >
                        {t.done && <Check size={11} strokeWidth={3} />}
                      </button>
                      <span
                        className={`flex-1 text-[13px] ${t.done ? 'line-through opacity-55' : ''}`}
                        style={{ color: 'var(--ink-primary)' }}
                      >
                        {t.text}
                      </span>
                      {t.topThree && <Star size={12} fill="#D4A045" className="text-[#D4A045] shrink-0" />}
                      <button
                        type="button"
                        onClick={() => onMoveTaskDate(t.id, oppositeDate)}
                        title={`Move to ${activeTab === 'today' ? 'Tomorrow' : 'Today'}`}
                        className="opacity-0 group-hover:opacity-100 inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                        style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
                      >
                        <span>{activeTab === 'today' ? 'Tmrw' : 'Today'}</span>
                        <ArrowRight size={10} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(t.id)}
                        aria-label={`Delete ${t.text}`}
                        className="opacity-0 group-hover:opacity-100 hover:text-red-500 cursor-pointer"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
