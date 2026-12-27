import React, { useMemo, useState } from 'react';
import { CalendarDays, Camera, Check, CheckCircle2, Flame, Lock, Sparkles, Sun } from 'lucide-react';
import type { PrayerId, PrayerTimings } from '../types';
import {
  DEFAULT_PRAYERS,
  addDaysToDateKey,
  evaluatePrayerStatus,
  formatDateFR,
} from '../utils/domain';

interface PrayersViewProps {
  todayKey: string;
  prayerCity: string;
  prayerCountry: string;
  prayersToday: Partial<Record<PrayerId, boolean>>;
  prayersByDate: Record<string, Partial<Record<PrayerId, boolean>>>;
  prayerTimings: PrayerTimings | null;
  onOpenScanner: (prayerId: PrayerId) => void;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function prayerColorForCount(count: number): string {
  if (count <= 0) return 'var(--bg-card-soft)';
  if (count === 1) return '#DCEBDC';
  if (count === 2) return '#B8DBB9';
  if (count === 3) return '#8EC494';
  if (count === 4) return '#64A871';
  return '#3B7E4D';
}

export const PrayersView: React.FC<PrayersViewProps> = ({
  todayKey,
  prayerCity,
  prayerCountry,
  prayersToday,
  prayersByDate,
  prayerTimings,
  onOpenScanner,
}) => {
  const [hoveredDay, setHoveredDay] = useState<{
    key: string;
    count: number;
    names: string[];
  } | null>(null);

  const activeYear = Number(todayKey.slice(0, 4)) || 2026;
  const prayersDoneToday = DEFAULT_PRAYERS.filter((p) => prayersToday[p.id]).length;

  // Build full 365-Day Yearly Prayer Heatmap (Jan 1 -> Dec 31)
  const yearTracker = useMemo(() => {
    const startOfYear = new Date(activeYear, 0, 1);
    const isLeap = (activeYear % 4 === 0 && activeYear % 100 !== 0) || activeYear % 400 === 0;
    const totalDays = isLeap ? 366 : 365;

    // Pad start so week columns align Mon..Sun
    const jsDow = startOfYear.getDay(); // 0=Sun..6=Sat
    const padStart = jsDow === 0 ? 6 : jsDow - 1;

    const cells: ({ key: string; count: number; names: string[]; monthIdx: number } | null)[] =
      Array.from({ length: padStart }, () => null);

    let totalPrayersYear = 0;
    let perfectDays = 0;
    let activeDays = 0;
    let currentStreak = 0;
    let bestStreak = 0;
    let runningStreak = 0;

    const monthlyTotals = Array.from({ length: 12 }, () => ({ done: 0, possible: 0 }));

    for (let i = 0; i < totalDays; i++) {
      const d = new Date(activeYear, 0, 1 + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${day}`;

      const record = prayersByDate[key] || {};
      const names = DEFAULT_PRAYERS.filter((p) => record[p.id]).map((p) => p.name);
      const count = names.length;

      totalPrayersYear += count;
      if (count > 0) activeDays++;
      if (count === 5) perfectDays++;

      if (key <= todayKey) {
        monthlyTotals[d.getMonth()].possible += 5;
        monthlyTotals[d.getMonth()].done += count;
        if (count >= 1) {
          runningStreak++;
          if (runningStreak > bestStreak) bestStreak = runningStreak;
        } else {
          runningStreak = 0;
        }
        if (key === todayKey) {
          currentStreak = runningStreak;
        }
      }

      cells.push({ key, count, names, monthIdx: d.getMonth() });
    }

    // Group into weekly columns (each column has 7 rows Mon..Sun)
    const weeks: ({ key: string; count: number; names: string[]; monthIdx: number } | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      const col = cells.slice(i, i + 7);
      while (col.length < 7) col.push(null);
      weeks.push(col);
    }

    const dayOfYearToday = Math.max(
      1,
      Math.floor((new Date(`${todayKey}T12:00:00`).getTime() - startOfYear.getTime()) / 86400000) + 1
    );
    const possibleSoFar = Math.min(totalDays, dayOfYearToday) * 5;
    const yearlyPct = possibleSoFar > 0 ? Math.round((totalPrayersYear / possibleSoFar) * 100) : 0;

    return {
      totalDays,
      weeks,
      totalPrayersYear,
      perfectDays,
      activeDays,
      currentStreak,
      bestStreak,
      yearlyPct,
      monthlyTotals,
    };
  }, [activeYear, prayersByDate, todayKey]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-medium tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
            {formatDateFR(todayKey)} · {prayerCity}, {prayerCountry}
          </p>
          <h1 className="font-serif-display text-[38px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
            Daily Prayers
          </h1>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
            Real-time AlAdhan prayer lock + offline Prayer Mat vision scanner + full 365-day yearly log saved to your database.
          </p>
        </div>
        <span
          className="px-3.5 py-1.5 rounded-full text-[12px] font-bold tabular-nums"
          style={{ backgroundColor: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' }}
        >
          {prayersDoneToday}/5 Prayers Today
        </span>
      </div>

      {/* 1. Today's 5 Prayers with AlAdhan Real-Time Lock + Prayer Mat CV */}
      <div className="soft-card p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-[26px] leading-none" style={{ color: 'var(--ink-primary)' }}>
              Today&apos;s Prayer Schedule
            </h2>
            <p className="text-[12px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
              Upcoming prayers stay locked until their time arrives; due prayers validate via Prayer Mat Computer Vision.
            </p>
          </div>
          <Sun size={22} style={{ color: 'var(--accent-rose)' }} className="shrink-0" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {DEFAULT_PRAYERS.map((prayer) => {
            const info = evaluatePrayerStatus(prayer.id, prayersToday, prayerTimings);
            const isDone = info.status === 'done';
            const canScan = info.canValidate;

            return (
              <button
                key={prayer.id}
                type="button"
                disabled={!canScan}
                onClick={() => canScan && onOpenScanner(prayer.id)}
                className={`flex flex-col items-start justify-between rounded-2xl p-4 text-left transition-all ${
                  canScan ? 'hover:-translate-y-0.5 cursor-pointer' : 'cursor-not-allowed opacity-75'
                }`}
                style={{
                  backgroundColor: isDone
                    ? 'rgba(111, 155, 120, 0.16)'
                    : canScan
                    ? 'var(--bg-card-soft)'
                    : 'var(--bg-canvas)',
                  border: isDone
                    ? '1.5px solid var(--accent-sage)'
                    : canScan
                    ? '1.5px solid var(--accent-rose)'
                    : '1px solid var(--border-subtle)',
                  color: 'var(--ink-primary)',
                }}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-serif-display text-[22px] leading-none">{prayer.name}</span>
                  <span className="text-[14px] opacity-75">{prayer.arabic}</span>
                </div>

                <div className="mt-3 text-[24px] font-bold tabular-nums">
                  {info.timeStr || '--:--'}
                </div>

                <div
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: isDone
                      ? 'var(--accent-sage)'
                      : canScan
                      ? 'var(--accent-rose)'
                      : 'var(--bg-card)',
                    color: isDone || canScan ? '#FFFFFF' : 'var(--ink-muted)',
                  }}
                >
                  {isDone ? (
                    <>
                      <CheckCircle2 size={12} />
                      <span>Validated</span>
                    </>
                  ) : canScan ? (
                    <>
                      <Camera size={12} />
                      <span>{info.label}</span>
                    </>
                  ) : (
                    <>
                      <Lock size={11} />
                      <span>Locked</span>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. FULL 365-DAY YEARLY PRAYER TRACKER HEATMAP */}
      <div className="soft-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-sage)' }}>
              <CalendarDays size={12} /> Full-Year Database Log
            </div>
            <h2 className="font-serif-display text-[28px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              {yearTracker.totalDays}-Day Prayer Tracker ({activeYear})
            </h2>
            <p className="text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              {hoveredDay
                ? `${formatDateFR(hoveredDay.key)}: ${hoveredDay.count}/5 prayers${
                    hoveredDay.names.length > 0 ? ` (${hoveredDay.names.join(', ')})` : ''
                  }`
                : 'Every validated prayer is permanently recorded across all 365 days — hover any square to inspect that day.'}
            </p>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
            <span>0/5</span>
            {[0, 1, 2, 3, 4, 5].map((lvl) => (
              <span
                key={lvl}
                title={`${lvl}/5 prayers`}
                className="w-3.5 h-3.5 rounded-[4px] inline-block border"
                style={{
                  backgroundColor: prayerColorForCount(lvl),
                  borderColor: 'var(--border-subtle)',
                }}
              />
            ))}
            <span>5/5</span>
          </div>
        </div>

        {/* 4 Yearly KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
            <div className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>Perfect 5/5 Days</div>
            <div className="font-serif-display text-[28px] leading-none mt-1 tabular-nums" style={{ color: 'var(--accent-sage)' }}>
              {yearTracker.perfectDays}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
            <div className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>Prayers Logged ({activeYear})</div>
            <div className="font-serif-display text-[28px] leading-none mt-1 tabular-nums" style={{ color: 'var(--ink-primary)' }}>
              {yearTracker.totalPrayersYear.toLocaleString()}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
            <div className="text-[11px] font-medium flex items-center gap-1" style={{ color: 'var(--ink-secondary)' }}>
              <Flame size={11} style={{ color: 'var(--accent-rose)' }} /> Active Streak
            </div>
            <div className="font-serif-display text-[28px] leading-none mt-1 tabular-nums" style={{ color: 'var(--ink-primary)' }}>
              {yearTracker.currentStreak}d
              <span className="text-[11px] font-sans font-medium ml-1.5" style={{ color: 'var(--ink-muted)' }}>
                best {yearTracker.bestStreak}d
              </span>
            </div>
          </div>
          <div className="p-3.5 rounded-2xl" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
            <div className="text-[11px] font-medium flex items-center gap-1" style={{ color: 'var(--ink-secondary)' }}>
              <Sparkles size={11} style={{ color: 'var(--accent-sage)' }} /> Year Consistency
            </div>
            <div className="font-serif-display text-[28px] leading-none mt-1 tabular-nums" style={{ color: 'var(--ink-primary)' }}>
              {yearTracker.yearlyPct}%
            </div>
          </div>
        </div>

        {/* 53-Week × 7-Day Full-Year Grid */}
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[780px] space-y-1.5">
            {/* Month Labels */}
            <div className="grid grid-cols-12 text-[10px] font-semibold pl-7" style={{ color: 'var(--ink-muted)' }}>
              {MONTH_NAMES.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>

            <div className="flex gap-1.5">
              {/* Weekday Labels */}
              <div className="grid grid-rows-7 gap-[3px] text-[9.5px] font-semibold pr-1" style={{ color: 'var(--ink-muted)' }}>
                <span>Mon</span>
                <span></span>
                <span>Wed</span>
                <span></span>
                <span>Fri</span>
                <span></span>
                <span>Sun</span>
              </div>

              {/* 53 Weekly Columns */}
              <div className="flex-1 grid grid-flow-col gap-[3px]">
                {yearTracker.weeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                    {week.map((cell, dIdx) =>
                      cell ? (
                        <div
                          key={cell.key}
                          onMouseEnter={() =>
                            setHoveredDay({ key: cell.key, count: cell.count, names: cell.names })
                          }
                          onMouseLeave={() => setHoveredDay(null)}
                          title={`${formatDateFR(cell.key)}: ${cell.count}/5 prayers`}
                          className="w-3 h-3 rounded-[3px] transition-transform hover:scale-150 cursor-pointer"
                          style={{
                            backgroundColor: prayerColorForCount(cell.count),
                            outline:
                              cell.key === todayKey ? '1.8px solid var(--accent-rose)' : undefined,
                          }}
                        />
                      ) : (
                        <div key={`pad-${wIdx}-${dIdx}`} className="w-3 h-3" />
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 12-Month Breakdown Mini Bars */}
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          {yearTracker.monthlyTotals.map((mt, idx) => {
            const pct = mt.possible > 0 ? Math.round((mt.done / mt.possible) * 100) : 0;
            return (
              <div key={MONTH_NAMES[idx]} className="text-center space-y-1">
                <div className="h-12 w-full rounded-lg overflow-hidden flex items-end p-0.5" style={{ backgroundColor: 'var(--bg-card-soft)' }}>
                  <div
                    className="w-full rounded-md transition-all duration-500"
                    style={{
                      height: `${Math.max(pct > 0 ? 12 : 0, pct)}%`,
                      backgroundColor: pct >= 80 ? '#3B7E4D' : 'var(--accent-sage)',
                    }}
                  />
                </div>
                <div className="text-[10px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                  {MONTH_NAMES[idx]}
                </div>
                <div className="text-[9.5px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                  {pct}%
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Last 7 Days Per-Prayer Breakdown */}
      <div className="soft-card p-6 space-y-4">
        <div>
          <h2 className="font-serif-display text-[24px] leading-none" style={{ color: 'var(--ink-primary)' }}>
            Last 7 Days · Prayer by Prayer
          </h2>
          <p className="text-[12px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
            Detailed breakdown of each of the 5 daily prayers over the past week.
          </p>
        </div>

        <div className="w-full">
          <div
            className="grid items-center gap-1 sm:gap-2 pb-2 text-[10px] sm:text-[11px] font-semibold"
            style={{
              gridTemplateColumns: 'minmax(64px, 1.2fr) repeat(7, minmax(0, 1fr))',
              borderBottom: '1px solid var(--border-subtle)',
              color: 'var(--ink-secondary)',
            }}
          >
            <div className="pr-1">Prayer</div>
            {last7Days.map((day) => (
              <div key={day.key} className="text-center leading-tight">
                <span className="sm:hidden">{day.short.slice(0, 1)}</span>
                <span className="hidden sm:inline">{day.short}</span>
                <div className="text-[9.5px] sm:text-[10px] opacity-70 tabular-nums">{day.dayNum}</div>
              </div>
            ))}
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {DEFAULT_PRAYERS.map((prayer) => (
              <div
                key={prayer.id}
                className="grid items-center gap-1 sm:gap-2 py-2.5"
                style={{
                  gridTemplateColumns: 'minmax(64px, 1.2fr) repeat(7, minmax(0, 1fr))',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="pr-1 text-[12px] sm:text-[13px] font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                  {prayer.name}
                  <span className="hidden sm:inline text-[11.5px] font-normal opacity-65 ml-1.5">
                    {prayer.arabic}
                  </span>
                </div>
                {last7Days.map((day) => {
                  const done = Boolean(prayersByDate[day.key]?.[prayer.id]);
                  return (
                    <div key={day.key} className="flex justify-center">
                      <span
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: done ? 'var(--accent-sage)' : 'var(--bg-card-soft)',
                          color: done ? '#FFFFFF' : 'transparent',
                        }}
                      >
                        <Check size={12} strokeWidth={3} />
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
