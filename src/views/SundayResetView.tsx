import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import type { Habit, TabId } from '../types';

interface SundayResetViewProps {
  habits: Habit[];
  onNavigate: (tab: TabId) => void;
}

const BAR_COLORS = [
  '#74A4CC',
  '#DC937B',
  '#9A8DC7',
  '#7AA684',
  '#C9A47D',
  '#7592BE',
  '#C96A7A',
  '#D4B36A',
];

export const SundayResetView: React.FC<SundayResetViewProps> = ({ habits, onNavigate }) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [wentWell, setWentWell] = useState(
    'Kept my morning meditation streak alive and actually closed my laptop before 7 PM three nights in a row.'
  );
  const [checklist, setChecklist] = useState([
    { id: 'c1', text: 'Clear desktop & Downloads folder', done: true },
    { id: 'c2', text: 'Reply to lingering messages & emails', done: false },
    { id: 'c3', text: 'Look over Monday & Tuesday calendar', done: false },
    { id: 'c4', text: 'Prep gym bag & water bottle for tomorrow', done: false },
  ]);
  const [intentions, setIntentions] = useState([
    'Protect two deep-work mornings',
    'Read 20 pages before bed',
    'Cook at home four evenings',
  ]);

  const weeklyAvg = 79;
  const r = 42;
  const circ = 2 * Math.PI * r;

  const stepsMeta = [
    { num: 1, label: 'Look back' },
    { num: 2, label: 'Clear the deck' },
    { num: 3, label: 'Set next week' },
    { num: 4, label: 'All set' },
  ] as const;

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header */}
      <div>
        <p className="text-[11.5px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
          Week of 14 Dec – 20 Dec
        </p>
        <h1 className="font-serif-display text-[38px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
          Close the week gently
        </h1>
        <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
          Five quiet minutes to look back, clear the deck, and set your pace for Monday.
        </p>
      </div>

      {/* Stepper Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {stepsMeta.map((s, idx) => {
          const active = step === s.num;
          const completed = step > s.num;
          return (
            <React.Fragment key={s.num}>
              <button
                onClick={() => setStep(s.num)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all shrink-0 cursor-pointer"
                style={{
                  backgroundColor: active
                    ? 'var(--accent-rose-soft)'
                    : completed
                    ? 'var(--bg-pill-active)'
                    : 'var(--bg-card)',
                  color: active ? 'var(--accent-rose)' : 'var(--ink-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <span
                  className="w-4 h-4 rounded-full text-[10px] flex items-center justify-center"
                  style={{
                    backgroundColor: active || completed ? 'var(--accent-rose)' : 'var(--border-strong)',
                    color: '#FFFFFF',
                  }}
                >
                  {completed ? <Check size={10} strokeWidth={3} /> : s.num}
                </span>
                <span>{s.label}</span>
              </button>
              {idx < stepsMeta.length - 1 && (
                <span className="w-6 h-px shrink-0" style={{ backgroundColor: 'var(--border-strong)' }} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Main Step Card */}
      <div className="soft-card p-6 sm:p-7 space-y-6">
        {step === 1 && (
          <>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--ink-muted)' }}>
                Step 1 of 4
              </p>
              <h2 className="font-serif-display text-[30px] leading-tight mt-0.5" style={{ color: 'var(--ink-primary)' }}>
                Look back
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Left: Circular 79% Habits Ring + 3 mini stats */}
              <div className="md:col-span-4 flex flex-col items-center">
                <svg width="112" height="112" viewBox="0 0 112 112">
                  <circle cx="56" cy="56" r={r} fill="none" stroke="var(--border-subtle)" strokeWidth="7" />
                  <circle
                    cx="56"
                    cy="56"
                    r={r}
                    fill="none"
                    stroke="var(--accent-rose)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={circ * (1 - weeklyAvg / 100)}
                    transform="rotate(-90 56 56)"
                  />
                  <text
                    x="56"
                    y="55"
                    textAnchor="middle"
                    className="font-serif-display"
                    fontSize="26"
                    fill="var(--ink-primary)"
                  >
                    {weeklyAvg}%
                  </text>
                  <text
                    x="56"
                    y="70"
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="var(--ink-secondary)"
                  >
                    Habits
                  </text>
                </svg>

                <div className="grid grid-cols-3 gap-2 w-full mt-4 text-center">
                  <div className="py-2 rounded-xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                    <div className="text-[14px] font-bold" style={{ color: 'var(--ink-primary)' }}>
                      57
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--ink-secondary)' }}>
                      Done
                    </div>
                  </div>
                  <div className="py-2 rounded-xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                    <div className="text-[14px] font-bold" style={{ color: 'var(--ink-primary)' }}>
                      5
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--ink-secondary)' }}>
                      Wins
                    </div>
                  </div>
                  <div className="py-2 rounded-xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                    <div className="text-[14px] font-bold" style={{ color: 'var(--accent-sage)' }}>
                      +3%
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--ink-secondary)' }}>
                      vs last
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Horizontal Habit Completion Bars */}
              <div className="md:col-span-8 space-y-2.5">
                {habits.slice(0, 8).map((h, i) => (
                  <div key={h.id} className="flex items-center gap-3">
                    <span className="w-28 text-[12px] font-medium truncate" style={{ color: 'var(--ink-primary)' }}>
                      {h.name}
                    </span>
                    <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${h.weeklyPct}%`,
                          backgroundColor: BAR_COLORS[i % BAR_COLORS.length],
                        }}
                      />
                    </div>
                    <span className="w-9 text-right text-[11px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                      {h.weeklyPct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Reflection Prompt */}
            <div>
              <label className="text-[12.5px] font-semibold block mb-2" style={{ color: 'var(--ink-primary)' }}>
                What went well this week?
              </label>
              <textarea
                rows={3}
                value={wentWell}
                onChange={(e) => setWentWell(e.target.value)}
                placeholder="One small win, moment of calm, or thing you're proud of..."
                className="w-full p-3.5 rounded-2xl text-[13px] leading-relaxed outline-none resize-none"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--ink-muted)' }}>
                Step 2 of 4
              </p>
              <h2 className="font-serif-display text-[30px] leading-tight mt-0.5" style={{ color: 'var(--ink-primary)' }}>
                Clear the deck
              </h2>
            </div>

            <div className="space-y-2.5">
              {checklist.map((item) => (
                <button
                  key={item.id}
                  onClick={() =>
                    setChecklist((prev) =>
                      prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c))
                    )
                  }
                  className="w-full flex items-center gap-3 p-3.5 rounded-2xl text-left transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-card-soft)' }}
                >
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: item.done ? 'var(--accent-sage)' : 'transparent',
                      border: item.done ? 'none' : '1.5px solid var(--border-strong)',
                      color: '#FFFFFF',
                    }}
                  >
                    {item.done && <Check size={12} strokeWidth={3} />}
                  </span>
                  <span
                    className={`text-[13px] font-medium ${item.done ? 'line-through opacity-60' : ''}`}
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {item.text}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--ink-muted)' }}>
                Step 3 of 4
              </p>
              <h2 className="font-serif-display text-[30px] leading-tight mt-0.5" style={{ color: 'var(--ink-primary)' }}>
                Set next week&apos;s pace
              </h2>
            </div>

            <div className="space-y-3">
              {intentions.map((val, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 px-4 py-3 rounded-2xl"
                  style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}
                >
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0"
                    style={{ backgroundColor: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' }}
                  >
                    {idx + 1}
                  </span>
                  <input
                    value={val}
                    onChange={(e) => {
                      const next = [...intentions];
                      next[idx] = e.target.value;
                      setIntentions(next);
                    }}
                    className="flex-1 bg-transparent text-[13px] font-medium outline-none"
                    style={{ color: 'var(--ink-primary)' }}
                  />
                </div>
              ))}
            </div>
          </>
        )}

        {step === 4 && (
          <div className="py-8 flex flex-col items-center text-center space-y-3">
            <span
              className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' }}
            >
              <Sparkles size={24} />
            </span>
            <h2 className="font-serif-display text-[34px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              Week closed gently.
            </h2>
            <p className="text-[13px] max-w-md" style={{ color: 'var(--ink-secondary)' }}>
              Your reflections and next week&apos;s intentions are saved. Monday starts calm.
            </p>
            <button
              onClick={() => onNavigate('today')}
              className="mt-2 px-5 py-2.5 rounded-full text-[13px] font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              Back to Today
            </button>
          </div>
        )}

        {/* Footer Navigation Buttons */}
        {step < 4 && (
          <div className="flex items-center justify-between pt-2">
            {step > 1 ? (
              <button
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <ArrowLeft size={14} />
                <span>Back</span>
              </button>
            ) : (
              <span />
            )}

            <button
              onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-[12.5px] font-semibold text-white shadow-sm hover:brightness-105 cursor-pointer"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              <span>{step === 3 ? 'Finish reset' : 'Next'}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
