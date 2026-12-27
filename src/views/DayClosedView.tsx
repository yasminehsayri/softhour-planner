import React from 'react';
import { ArrowLeft, CheckCircle2, Moon, Sparkles, Sun, Trophy } from 'lucide-react';
import type { DailyReview } from '../types';
import { formatDateFR } from '../utils/domain';

interface DayClosedViewProps {
  userName: string;
  todayKey: string;
  doneTasks: number;
  doneHabits: number;
  totalHabits: number;
  donePrayers: number;
  review: DailyReview | null;
  onReturnToday: () => void;
}

function computeReward(doneTasks: number, doneHabits: number, donePrayers: number) {
  const score = doneTasks * 15 + doneHabits * 10 + donePrayers * 15;
  if (score >= 90) {
    return {
      score,
      badge: 'Main Character Day',
      reward:
        'Full guilt-free evening unwind + treat yourself to your favorite drink tomorrow.',
    };
  }
  if (score >= 50) {
    return {
      score,
      badge: 'Momentum Keeper',
      reward: '30 minutes of guilt-free relaxation — your consistency is compounding.',
    };
  }
  return {
    score: Math.max(15, score),
    badge: 'Steady Builder',
    reward: 'A calm, screen-free rest tonight. Every small step counts.',
  };
}

export const DayClosedView: React.FC<DayClosedViewProps> = ({
  userName,
  todayKey,
  doneTasks,
  doneHabits,
  totalHabits,
  donePrayers,
  review,
  onReturnToday,
}) => {
  const { score, badge, reward } = computeReward(doneTasks, doneHabits, donePrayers);

  return (
    <div className="mx-auto max-w-2xl py-6">
      <div className="soft-card p-8 text-center space-y-6">
        <div
          className="mx-auto w-16 h-16 rounded-full flex items-center justify-center shadow-xs"
          style={{ backgroundColor: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' }}
        >
          <Trophy size={28} />
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest tabular-nums" style={{ color: 'var(--accent-rose)' }}>
            SESSION CLOSED · {formatDateFR(todayKey)}
          </p>
          <h1 className="font-serif-display text-[42px] leading-tight mt-2" style={{ color: 'var(--ink-primary)' }}>
            Congratulations, {userName}
          </h1>
          <p className="text-[13px] max-w-md mx-auto mt-2 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            You showed up today and closed your loop. Take a breath — your progress is safely recorded.
          </p>
        </div>

        <div
          className="mx-auto max-w-md rounded-2xl p-5 text-left"
          style={{ backgroundColor: 'rgba(111, 155, 120, 0.14)', border: '1px solid var(--accent-sage)' }}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-sage)' }}>
              <Sparkles size={13} /> Earned Reward · {badge}
            </span>
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums"
              style={{ backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)' }}
            >
              +{score} pts
            </span>
          </div>
          <p className="mt-2 text-[13.5px] font-medium leading-relaxed" style={{ color: 'var(--ink-primary)' }}>
            {reward}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-left">
          <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}>
            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
              <CheckCircle2 size={14} style={{ color: 'var(--accent-sage)' }} /> Tasks
            </div>
            <div className="font-serif-display text-[32px] leading-none mt-1 tabular-nums">{doneTasks}</div>
          </div>
          <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}>
            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
              <Sparkles size={14} style={{ color: 'var(--accent-rose)' }} /> Habits
            </div>
            <div className="font-serif-display text-[32px] leading-none mt-1 tabular-nums">
              {doneHabits}/{totalHabits}
            </div>
          </div>
          <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}>
            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
              <Sun size={14} style={{ color: 'var(--accent-mocha)' }} /> Prayers
            </div>
            <div className="font-serif-display text-[32px] leading-none mt-1 tabular-nums">{donePrayers}/5</div>
          </div>
        </div>

        {review?.win && (
          <div className="rounded-2xl p-4 text-left" style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}>
            <div className="text-[10.5px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
              Today&apos;s Win
            </div>
            <p className="font-serif-display italic text-[22px] mt-1" style={{ color: 'var(--ink-primary)' }}>
              “{review.win}”
            </p>
          </div>
        )}

        <div className="pt-2 flex flex-col items-center gap-3">
          <div className="inline-flex items-center gap-2 text-[12px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
            <Moon size={14} style={{ color: 'var(--accent-rose)' }} />
            <span>You can safely rest now. Tomorrow is ready for you.</span>
          </div>
          <button
            type="button"
            onClick={onReturnToday}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
          >
            <ArrowLeft size={13} /> Return to Today
          </button>
        </div>
      </div>
    </div>
  );
};
