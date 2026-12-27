import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  GripHorizontal,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { ScheduleEvent } from '../types';
import { formatDateFR } from '../utils/domain';

interface CalendarViewProps {
  events: ScheduleEvent[];
  onAddEvent: (ev: Omit<ScheduleEvent, 'id'>) => void;
  onUpdateEvent: (id: string, patch: Partial<Omit<ScheduleEvent, 'id'>>) => void;
  onDeleteEvent: (id: string) => void;
}

const HOUR_HEIGHT = 60;

const BLOCK_COLORS: Record<
  ScheduleEvent['color'],
  { bg: string; border: string; text: string; label: string }
> = {
  mocha: { bg: '#9F7960', border: '#87644D', text: '#FFFFFF', label: 'Mocha' },
  slate: { bg: '#627E9B', border: '#4F6984', text: '#FFFFFF', label: 'Slate' },
  rose: { bg: '#B06576', border: '#955161', text: '#FFFFFF', label: 'Rose' },
  sage: { bg: '#689371', border: '#557C5E', text: '#FFFFFF', label: 'Sage' },
  lavender: { bg: '#8678B4', border: '#70629D', text: '#FFFFFF', label: 'Lavender' },
};

export function formatHour(h: number): string {
  const clamped = ((h % 24) + 24) % 24;
  const whole = Math.floor(clamped);
  const mins = Math.round((clamped - whole) * 60) % 60;
  const suffix = whole >= 12 ? 'PM' : 'AM';
  const display = whole > 12 ? whole - 12 : whole === 0 ? 12 : whole;
  return mins === 0 ? `${display} ${suffix}` : `${display}:${String(mins).padStart(2, '0')} ${suffix}`;
}

function formatDuration(hours: number): string {
  const totalMins = Math.round(hours * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function getWeekDays(weekOffset: number) {
  const now = new Date();
  const jsDay = now.getDay(); // 0=Sun..6=Sat
  const mondayDiff = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + mondayDiff + weekOffset * 7);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();
    return {
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      num: d.getDate(),
      monthShort: d.toLocaleDateString('en-US', { month: 'short' }),
      isToday,
    };
  });
}

type DragState = {
  eventId: string;
  mode: 'resize-bottom' | 'resize-top' | 'move';
  originClientY: number;
  originClientX: number;
  originStartHour: number;
  originDuration: number;
  originDayIndex: number;
  moved: boolean;
  liveStartHour: number;
  liveDuration: number;
  liveDayIndex: number;
};

export const CalendarView: React.FC<CalendarViewProps> = ({
  events,
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
}) => {
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month' | 'agenda'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'day' : 'week'
  );
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDayIdx, setSelectedDayIdx] = useState(() => {
    const d = new Date().getDay();
    return d === 0 ? 6 : d - 1;
  });
  const [selectedMonthDate, setSelectedMonthDate] = useState(() => {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
  });
  const [agendaSearch, setAgendaSearch] = useState('');
  const [startRangeHour, setStartRangeHour] = useState(6); // Default 6 AM
  const [endRangeHour, setEndRangeHour] = useState(22); // Default 10 PM (extendable up to 0..24)

  // Event Add / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDayIndex, setFormDayIndex] = useState(0);
  const [formStartHour, setFormStartHour] = useState(9);
  const [formDuration, setFormDuration] = useState(1);
  const [formColor, setFormColor] = useState<ScheduleEvent['color']>('slate');
  const [formNotes, setFormNotes] = useState('');

  // Live current time for red indicator line
  const [nowTime, setNowTime] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNowTime(new Date()), 60000);
    return () => window.clearInterval(id);
  }, []);

  // Pointer drag/resize state
  const [drag, setDrag] = useState<DragState | null>(null);
  const gridBodyRef = useRef<HTMLDivElement | null>(null);

  const days = useMemo(() => getWeekDays(weekOffset), [weekOffset]);
  const todayDayIdx = useMemo(() => {
    const idx = days.findIndex((d) => d.isToday);
    return idx >= 0 ? idx : 2;
  }, [days]);

  const hours = useMemo(
    () => Array.from({ length: Math.max(1, endRangeHour - startRangeHour) }, (_, i) => startRangeHour + i),
    [startRangeHour, endRangeHour]
  );

  const isFullDay = startRangeHour === 0 && endRangeHour === 24;

  const openCreateModal = (dayIndex?: number, startHour?: number) => {
    setEditingId(null);
    setFormTitle('');
    setFormDayIndex(dayIndex ?? todayDayIdx);
    setFormStartHour(startHour ?? Math.min(22, Math.max(startRangeHour, nowTime.getHours() + 1)));
    setFormDuration(1);
    setFormColor('rose');
    setFormNotes('');
    setModalOpen(true);
  };

  const openEditModal = (ev: ScheduleEvent) => {
    setEditingId(ev.id);
    setFormTitle(ev.title);
    setFormDayIndex(ev.dayIndex);
    setFormStartHour(ev.startHour);
    setFormDuration(ev.durationHours);
    setFormColor(ev.color);
    setFormNotes(ev.notes || '');
    setModalOpen(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const safeStart = Math.max(0, Math.min(23.75, formStartHour));
    const safeDuration = Math.max(0.25, Math.min(24 - safeStart, formDuration));

    // Auto-expand visible range if the user schedules outside current window
    if (safeStart < startRangeHour) setStartRangeHour(Math.floor(safeStart));
    if (safeStart + safeDuration > endRangeHour) {
      setEndRangeHour(Math.min(24, Math.ceil(safeStart + safeDuration)));
    }

    const payload: Omit<ScheduleEvent, 'id'> = {
      title: formTitle.trim(),
      dayIndex: formDayIndex,
      startHour: safeStart,
      durationHours: safeDuration,
      timeLabel: formatHour(safeStart),
      color: formColor,
      notes: formNotes.trim() || undefined,
    };

    if (editingId) {
      onUpdateEvent(editingId, payload);
    } else {
      onAddEvent(payload);
    }
    setModalOpen(false);
  };

  // Start drag / resize with pointer capture
  const beginDrag = (
    e: React.PointerEvent,
    ev: ScheduleEvent,
    mode: DragState['mode']
  ) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({
      eventId: ev.id,
      mode,
      originClientY: e.clientY,
      originClientX: e.clientX,
      originStartHour: ev.startHour,
      originDuration: ev.durationHours,
      originDayIndex: ev.dayIndex,
      moved: false,
      liveStartHour: ev.startHour,
      liveDuration: ev.durationHours,
      liveDayIndex: ev.dayIndex,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const dy = e.clientY - drag.originClientY;
    const dx = e.clientX - drag.originClientX;
    const hasMoved = drag.moved || Math.abs(dy) > 4 || Math.abs(dx) > 6;

    // Snap delta to 15-minute (0.25h) steps
    const deltaHours = Math.round((dy / HOUR_HEIGHT) * 4) / 4;

    if (drag.mode === 'resize-bottom') {
      const maxDur = 24 - drag.originStartHour;
      const nextDur = Math.max(0.25, Math.min(maxDur, drag.originDuration + deltaHours));
      setDrag((prev) => (prev ? { ...prev, moved: hasMoved, liveDuration: nextDur } : null));
    } else if (drag.mode === 'resize-top') {
      const endHour = drag.originStartHour + drag.originDuration;
      const nextStart = Math.max(0, Math.min(endHour - 0.25, drag.originStartHour + deltaHours));
      const nextDur = Math.max(0.25, endHour - nextStart);
      setDrag((prev) =>
        prev ? { ...prev, moved: hasMoved, liveStartHour: nextStart, liveDuration: nextDur } : null
      );
    } else {
      // Move vertically & horizontally across days
      const nextStart = Math.max(
        0,
        Math.min(24 - drag.originDuration, drag.originStartHour + deltaHours)
      );
      let nextDay = drag.originDayIndex;
      if (gridBodyRef.current) {
        const rect = gridBodyRef.current.getBoundingClientRect();
        const colWidth = (rect.width - 68) / 7;
        if (colWidth > 20) {
          const dayDelta = Math.round(dx / colWidth);
          nextDay = Math.max(0, Math.min(6, drag.originDayIndex + dayDelta));
        }
      }
      setDrag((prev) =>
        prev ? { ...prev, moved: hasMoved, liveStartHour: nextStart, liveDayIndex: nextDay } : null
      );
    }
  };

  const handlePointerUp = (ev: ScheduleEvent) => {
    if (!drag) return;
    const finished = drag;
    setDrag(null);

    if (!finished.moved) {
      openEditModal(ev);
      return;
    }

    onUpdateEvent(ev.id, {
      dayIndex: finished.liveDayIndex,
      startHour: finished.liveStartHour,
      durationHours: finished.liveDuration,
      timeLabel: formatHour(finished.liveStartHour),
    });

    if (finished.liveStartHour < startRangeHour) {
      setStartRangeHour(Math.floor(finished.liveStartHour));
    }
    if (finished.liveStartHour + finished.liveDuration > endRangeHour) {
      setEndRangeHour(Math.min(24, Math.ceil(finished.liveStartHour + finished.liveDuration)));
    }
  };

  const rangeLabel = `${days[0].num} ${days[0].monthShort} – ${days[6].num} ${days[6].monthShort}`;
  const currentDecimalHour = nowTime.getHours() + nowTime.getMinutes() / 60;

  // Compute full Month grid cells (Mon..Sun)
  const monthMeta = useMemo(() => {
    const base = new Date(nowTime.getFullYear(), nowTime.getMonth() + monthOffset, 1);
    const year = base.getFullYear();
    const month = base.getMonth();
    const monthTitle = base.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstJsDow = base.getDay(); // 0=Sun..6=Sat
    const leadingPad = firstJsDow === 0 ? 6 : firstJsDow - 1;

    const cells: ({ dateKey: string; dayNum: number; dow: number; isToday: boolean } | null)[] =
      Array.from({ length: leadingPad }, () => null);

    const todayStr = `${nowTime.getFullYear()}-${String(nowTime.getMonth() + 1).padStart(2, '0')}-${String(
      nowTime.getDate()
    ).padStart(2, '0')}`;

    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      const dow = dt.getDay() === 0 ? 6 : dt.getDay() - 1;
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateKey, dayNum: d, dow, isToday: dateKey === todayStr });
    }
    return { monthTitle, cells };
  }, [monthOffset, nowTime]);

  const activeDayObj = days[selectedDayIdx] || days[todayDayIdx];
  const headerTitle =
    viewMode === 'month'
      ? monthMeta.monthTitle
      : viewMode === 'day'
      ? `${activeDayObj.label}, ${activeDayObj.num} ${activeDayObj.monthShort}`
      : viewMode === 'agenda'
      ? 'Upcoming Agenda'
      : rangeLabel;

  // Build 15-minute start time options for modal
  const startTimeOptions = useMemo(() => {
    const opts: number[] = [];
    for (let h = 0; h < 24; h++) {
      for (const q of [0, 0.25, 0.5, 0.75]) {
        opts.push(h + q);
      }
    }
    return opts;
  }, []);

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
            Calendar · Day, Week, Month &amp; Agenda views
          </p>
          <h1
            className="font-serif-display text-[36px] leading-tight"
            style={{ color: 'var(--ink-primary)' }}
          >
            {headerTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 4-Mode View Switcher: Day / Week / Month / Agenda */}
          <div
            className="flex items-center rounded-full p-1 text-[11.5px] font-semibold"
            style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
          >
            {(
              [
                { id: 'day', label: 'Day' },
                { id: 'week', label: 'Week' },
                { id: 'month', label: 'Month' },
                { id: 'agenda', label: 'Agenda' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                className="px-3 py-1 rounded-full transition-colors cursor-pointer"
                style={{
                  backgroundColor: viewMode === opt.id ? 'var(--accent-rose)' : 'transparent',
                  color: viewMode === opt.id ? '#FFFFFF' : 'var(--ink-secondary)',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Extendable Hours Controls (for Day & Week timeline views) */}
          {(viewMode === 'week' || viewMode === 'day') && (
            <div
              className="flex items-center rounded-full p-1 gap-0.5 text-[11.5px] font-semibold"
              style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
            >
              <button
                type="button"
                onClick={() => setStartRangeHour((h) => Math.max(0, h - 2))}
                disabled={startRangeHour === 0}
                title="Extend earlier hours"
                className="px-2.5 py-1 rounded-full hover:bg-[var(--bg-hover)] disabled:opacity-35 transition-colors cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                ↑ Earlier
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isFullDay) {
                    setStartRangeHour(6);
                    setEndRangeHour(22);
                  } else {
                    setStartRangeHour(0);
                    setEndRangeHour(24);
                  }
                }}
                className="px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                style={{
                  backgroundColor: isFullDay ? 'var(--bg-pill-active)' : 'transparent',
                  color: 'var(--ink-primary)',
                }}
              >
                {isFullDay ? '24h Active' : 'Full 24h'}
              </button>
              <button
                type="button"
                onClick={() => setEndRangeHour((h) => Math.min(24, h + 2))}
                disabled={endRangeHour === 24}
                title="Extend later hours"
                className="px-2.5 py-1 rounded-full hover:bg-[var(--bg-hover)] disabled:opacity-35 transition-colors cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                ↓ Later
              </button>
            </div>
          )}

          {/* Period Navigation */}
          {viewMode !== 'agenda' && (
            <div
              className="flex items-center rounded-full p-1"
              style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
            >
              <button
                type="button"
                onClick={() => {
                  if (viewMode === 'month') setMonthOffset((m) => m - 1);
                  else if (viewMode === 'day') setSelectedDayIdx((d) => (d + 6) % 7);
                  else setWeekOffset((w) => w - 1);
                }}
                aria-label="Previous period"
                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setWeekOffset(0);
                  setMonthOffset(0);
                  setSelectedDayIdx(todayDayIdx);
                }}
                className="px-3 py-1 rounded-full text-[12px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--ink-primary)' }}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  if (viewMode === 'month') setMonthOffset((m) => m + 1);
                  else if (viewMode === 'day') setSelectedDayIdx((d) => (d + 1) % 7);
                  else setWeekOffset((w) => w + 1);
                }}
                aria-label="Next period"
                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}

          {/* Functional Add Event Button */}
          <button
            type="button"
            onClick={() => openCreateModal(viewMode === 'day' ? selectedDayIdx : undefined)}
            className="h-9 px-4 rounded-full flex items-center gap-1.5 text-[12.5px] font-semibold text-white shadow-sm transition-transform duration-150 hover:brightness-105 active:scale-[0.97] cursor-pointer"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Add event</span>
          </button>
        </div>
      </div>

      {/* ====================================================================
          VIEW 1: SINGLE-DAY FOCUSED TIMELINE VIEW
         ==================================================================== */}
      {viewMode === 'day' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Day Picker Strip + Hourly Timeline (8 cols) */}
          <div className="soft-card overflow-hidden lg:col-span-8">
            <div
              className="grid grid-cols-7 gap-1 px-2.5 sm:px-4 py-2.5"
              style={{ borderBottom: '1px solid var(--border-subtle)' }}
            >
              {days.map((d, idx) => {
                const active = idx === selectedDayIdx;
                return (
                  <button
                    key={`${d.label}-${d.num}`}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className="py-1.5 px-1 rounded-2xl flex flex-col items-center gap-0.5 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--accent-rose)' : 'transparent',
                      color: active ? '#FFFFFF' : 'var(--ink-primary)',
                    }}
                  >
                    <span className="text-[9.5px] sm:text-[10.5px] font-semibold uppercase opacity-80">
                      <span className="sm:hidden">{d.label.slice(0, 1)}</span>
                      <span className="hidden sm:inline">{d.label}</span>
                    </span>
                    <span className="text-[13px] sm:text-[14px] font-bold tabular-nums">{d.num}</span>
                  </button>
                );
              })}
            </div>

            <div className="overflow-y-auto max-h-[620px]">
              <div
                className="grid relative select-none"
                style={{
                  gridTemplateColumns: '68px minmax(0, 1fr)',
                  height: hours.length * HOUR_HEIGHT,
                }}
              >
                <div className="relative" style={{ backgroundColor: 'var(--bg-card)' }}>
                  {hours.map((hour, i) => (
                    <div
                      key={hour}
                      className="absolute right-2.5 text-[10.5px] font-semibold tabular-nums whitespace-nowrap"
                      style={{
                        top: i * HOUR_HEIGHT + (i === 0 ? 4 : -7),
                        color: 'var(--ink-muted)',
                      }}
                    >
                      {formatHour(hour)}
                    </div>
                  ))}
                </div>

                <div className="relative" style={{ borderLeft: '1px solid var(--border-subtle)' }}>
                  {hours.map((hour, i) => (
                    <div
                      key={hour}
                      onClick={() => openCreateModal(selectedDayIdx, hour)}
                      className="absolute inset-x-0 hover:bg-[var(--bg-hover)]/70 transition-colors cursor-pointer"
                      style={{
                        top: i * HOUR_HEIGHT,
                        height: HOUR_HEIGHT,
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    />
                  ))}

                  {events
                    .filter((e) => e.dayIndex === selectedDayIdx)
                    .map((ev) => {
                      const isDragging = drag?.eventId === ev.id;
                      const startH = isDragging ? drag.liveStartHour : ev.startHour;
                      const durH = isDragging ? drag.liveDuration : ev.durationHours;
                      const endH = startH + durH;
                      if (endH <= startRangeHour || startH >= endRangeHour) return null;
                      const clampedStart = Math.max(startRangeHour, startH);
                      const clampedEnd = Math.min(endRangeHour, endH);
                      const top = (clampedStart - startRangeHour) * HOUR_HEIGHT + 2;
                      const height = Math.max(28, (clampedEnd - clampedStart) * HOUR_HEIGHT - 4);
                      const style = BLOCK_COLORS[ev.color] || BLOCK_COLORS.slate;

                      return (
                        <div
                          key={ev.id}
                          onPointerDown={(e) => beginDrag(e, ev, 'move')}
                          onPointerMove={handlePointerMove}
                          onPointerUp={() => handlePointerUp(ev)}
                          className="absolute left-2.5 right-2.5 rounded-2xl px-3.5 py-2 shadow-xs cursor-grab touch-none"
                          style={{ top, height, backgroundColor: style.bg, color: style.text }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-bold truncate">{ev.title}</span>
                            <span className="text-[11px] opacity-90 tabular-nums shrink-0">
                              {formatHour(startH)} – {formatHour(endH)} ({formatDuration(durH)})
                            </span>
                          </div>
                          {ev.notes && height > 48 && (
                            <p className="text-[11px] opacity-85 truncate mt-0.5">{ev.notes}</p>
                          )}
                          <div
                            onPointerDown={(e) => beginDrag(e, ev, 'resize-bottom')}
                            onPointerMove={handlePointerMove}
                            onPointerUp={() => handlePointerUp(ev)}
                            className="absolute bottom-0 inset-x-0 h-2.5 cursor-ns-resize flex items-center justify-center opacity-70 hover:opacity-100"
                          >
                            <GripHorizontal size={12} />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Day Summary Panel (4 cols) */}
          <div className="soft-card p-5 lg:col-span-4 space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-rose)' }}>
                Daily Overview
              </p>
              <h2 className="font-serif-display text-[26px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
                {activeDayObj.label}, {activeDayObj.num} {activeDayObj.monthShort}
              </h2>
              <p className="text-[12px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                {events.filter((e) => e.dayIndex === selectedDayIdx).length} scheduled blocks · click any item to edit
              </p>
            </div>

            <div className="space-y-2">
              {events
                .filter((e) => e.dayIndex === selectedDayIdx)
                .sort((a, b) => a.startHour - b.startHour)
                .map((ev) => {
                  const st = BLOCK_COLORS[ev.color] || BLOCK_COLORS.slate;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => openEditModal(ev)}
                      className="w-full p-3 rounded-2xl text-left flex items-center justify-between gap-2 hover:bg-[var(--bg-hover)] cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-card-soft)' }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-2.5 h-8 rounded-full shrink-0" style={{ backgroundColor: st.bg }} />
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                            {ev.title}
                          </div>
                          <div className="text-[11px] tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                            {formatHour(ev.startHour)} · {formatDuration(ev.durationHours)}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              {events.filter((e) => e.dayIndex === selectedDayIdx).length === 0 && (
                <p className="text-[12px] py-4 text-center" style={{ color: 'var(--ink-muted)' }}>
                  Completely open day — click any hour slot or Add event.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          VIEW 2: MONTHLY CALENDAR GRID + SELECTED DAY DETAILS PANEL
         ==================================================================== */}
      {viewMode === 'month' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="soft-card p-5 lg:col-span-8 space-y-3">
            <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {monthMeta.cells.map((cell, idx) => {
                if (!cell) return <div key={`m-pad-${idx}`} className="min-h-[86px]" />;
                const dayEvents = events
                  .filter((e) => e.dayIndex === cell.dow)
                  .sort((a, b) => a.startHour - b.startHour);
                const selected = selectedMonthDate === cell.dateKey;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => setSelectedMonthDate(cell.dateKey)}
                    className="min-h-[86px] p-2 rounded-2xl text-left flex flex-col justify-between transition-all cursor-pointer hover:bg-[var(--bg-hover)]"
                    style={{
                      backgroundColor: selected ? 'var(--accent-rose-soft)' : 'var(--bg-card-soft)',
                      border: selected
                        ? '1.5px solid var(--accent-rose)'
                        : cell.isToday
                        ? '1.5px solid var(--accent-sage)'
                        : '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-bold tabular-nums"
                        style={{
                          backgroundColor: cell.isToday ? 'var(--accent-rose)' : 'transparent',
                          color: cell.isToday ? '#FFFFFF' : 'var(--ink-primary)',
                        }}
                      >
                        {cell.dayNum}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="text-[9.5px] font-bold tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                          {dayEvents.length}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 mt-1 w-full">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className="px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold text-white truncate"
                          style={{ backgroundColor: (BLOCK_COLORS[ev.color] || BLOCK_COLORS.slate).bg }}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-[9px] font-semibold pl-1" style={{ color: 'var(--ink-secondary)' }}>
                          +{dayEvents.length - 2} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Month Day Detail Panel */}
          {(() => {
            const selDate = new Date(`${selectedMonthDate}T12:00:00`);
            const selDow = selDate.getDay() === 0 ? 6 : selDate.getDay() - 1;
            const selEvents = events
              .filter((e) => e.dayIndex === selDow)
              .sort((a, b) => a.startHour - b.startHour);

            return (
              <div className="soft-card p-5 lg:col-span-4 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-rose)' }}>
                      <CalendarIcon size={12} /> Day Details
                    </div>
                    <h2 className="font-serif-display text-[26px] leading-tight tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                      {formatDateFR(selectedMonthDate)}
                    </h2>
                    <p className="text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
                      {selDate.toLocaleDateString('en-US', { weekday: 'long' })} · {selEvents.length} events
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateModal(selDow)}
                    className="px-3 py-1.5 rounded-full text-[11.5px] font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--accent-rose)' }}
                  >
                    + Add
                  </button>
                </div>

                <div className="space-y-2">
                  {selEvents.length === 0 ? (
                    <p className="text-[12px] py-4 text-center" style={{ color: 'var(--ink-muted)' }}>
                      No scheduled activities on this day yet.
                    </p>
                  ) : (
                    selEvents.map((ev) => {
                      const st = BLOCK_COLORS[ev.color] || BLOCK_COLORS.slate;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => openEditModal(ev)}
                          className="w-full p-3 rounded-2xl text-left flex items-center gap-3 hover:bg-[var(--bg-hover)] cursor-pointer"
                          style={{ backgroundColor: 'var(--bg-card-soft)' }}
                        >
                          <span className="w-2.5 h-8 rounded-full shrink-0" style={{ backgroundColor: st.bg }} />
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                              {ev.title}
                            </div>
                            <div className="text-[11px] tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                              {formatHour(ev.startHour)} – {formatHour(ev.startHour + ev.durationHours)} ({formatDuration(ev.durationHours)})
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ====================================================================
          VIEW 3: AGENDA / LIST VIEW
         ==================================================================== */}
      {viewMode === 'agenda' && (
        <div className="soft-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <List size={16} style={{ color: 'var(--accent-rose)' }} />
              <h2 className="font-serif-display text-[24px] leading-none" style={{ color: 'var(--ink-primary)' }}>
                Chronological Agenda ({events.length} events)
              </h2>
            </div>
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-full w-full sm:w-64"
              style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}
            >
              <Search size={13} style={{ color: 'var(--ink-muted)' }} />
              <input
                value={agendaSearch}
                onChange={(e) => setAgendaSearch(e.target.value)}
                placeholder="Filter schedule..."
                className="flex-1 bg-transparent text-[12px] outline-none"
                style={{ color: 'var(--ink-primary)' }}
              />
            </div>
          </div>

          <div className="space-y-4">
            {days.map((day, idx) => {
              const q = agendaSearch.trim().toLowerCase();
              const dayEvents = events
                .filter((e) => e.dayIndex === idx && (!q || e.title.toLowerCase().includes(q)))
                .sort((a, b) => a.startHour - b.startHour);
              if (dayEvents.length === 0) return null;

              return (
                <div key={`${day.label}-${day.num}`} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                      style={{
                        backgroundColor: day.isToday ? 'var(--accent-rose)' : 'var(--bg-card-soft)',
                        color: day.isToday ? '#FFFFFF' : 'var(--ink-secondary)',
                      }}
                    >
                      {day.label} {day.num} {day.monthShort}
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      {dayEvents.length} {dayEvents.length === 1 ? 'block' : 'blocks'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {dayEvents.map((ev) => {
                      const st = BLOCK_COLORS[ev.color] || BLOCK_COLORS.slate;
                      return (
                        <div
                          key={ev.id}
                          onClick={() => openEditModal(ev)}
                          className="p-3.5 rounded-2xl flex items-center justify-between gap-3 hover:bg-[var(--bg-hover)] cursor-pointer"
                          style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-2.5 h-9 rounded-full shrink-0" style={{ backgroundColor: st.bg }} />
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                                {ev.title}
                              </div>
                              <div className="text-[11.5px] tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                                {formatHour(ev.startHour)} – {formatHour(ev.startHour + ev.durationHours)} · {formatDuration(ev.durationHours)}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteEvent(ev.id);
                            }}
                            aria-label={`Delete ${ev.title}`}
                            className="w-7 h-7 rounded-full flex items-center justify-center hover:text-red-500 cursor-pointer"
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          VIEW 4: 7-COLUMN WEEKLY TIMELINE GRID (DEFAULT)
         ==================================================================== */}
      {viewMode === 'week' && (
      <div className="soft-card overflow-hidden">
        <div className="overflow-x-auto">
          <div className="w-full min-w-[680px]">
            {/* Day Headers */}
            <div
              className="grid"
              style={{
                gridTemplateColumns: '68px repeat(7, minmax(0, 1fr))',
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <div
                className="px-1.5 py-2 flex items-center justify-center text-[9.5px] font-semibold tabular-nums whitespace-nowrap"
                style={{ color: 'var(--ink-muted)' }}
              >
                {startRangeHour}h–{endRangeHour}h
              </div>
              {days.map((day) => (
                <div
                  key={`${day.label}-${day.num}`}
                  className="py-3 px-2 flex flex-col items-center gap-1"
                  style={{ borderLeft: '1px solid var(--border-subtle)' }}
                >
                  <span
                    className="text-[11px] font-medium uppercase tracking-wide"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {day.label}
                  </span>
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-semibold tabular-nums"
                    style={{
                      backgroundColor: day.isToday ? 'var(--accent-rose)' : 'transparent',
                      color: day.isToday ? '#FFFFFF' : 'var(--ink-primary)',
                    }}
                  >
                    {day.num}
                  </span>
                  {day.isToday && (
                    <span
                      className="w-1 h-1 rounded-full"
                      style={{ backgroundColor: 'var(--accent-rose)' }}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Scrollable Time Grid */}
            <div className="overflow-y-auto max-h-[680px]">
              <div
                ref={gridBodyRef}
                className="grid relative select-none"
                style={{
                  gridTemplateColumns: '68px repeat(7, minmax(0, 1fr))',
                  height: hours.length * HOUR_HEIGHT,
                }}
              >
                {/* Left Time Labels (Wider 74px gutter so labels never clip!) */}
                <div className="relative" style={{ backgroundColor: 'var(--bg-card)' }}>
                  {hours.map((hour, i) => (
                    <div
                      key={hour}
                      className="absolute right-2.5 text-[10.5px] font-semibold tabular-nums whitespace-nowrap"
                      style={{
                        top: i * HOUR_HEIGHT + (i === 0 ? 4 : -7),
                        color: 'var(--ink-muted)',
                      }}
                    >
                      {formatHour(hour)}
                    </div>
                  ))}
                </div>

                {/* 7 Day Columns */}
                {days.map((day, dayIdx) => {
                  const dayEvents = events.filter((e) => {
                    const effectiveDay =
                      drag && drag.eventId === e.id ? drag.liveDayIndex : e.dayIndex;
                    return effectiveDay === dayIdx;
                  });

                  const showNowLine =
                    day.isToday &&
                    currentDecimalHour >= startRangeHour &&
                    currentDecimalHour <= endRangeHour;

                  return (
                    <div
                      key={`${day.label}-${day.num}`}
                      className="relative"
                      style={{
                        borderLeft: '1px solid var(--border-subtle)',
                        backgroundColor: day.isToday ? 'var(--bg-card-soft)' : 'transparent',
                      }}
                    >
                      {/* Clickable Hour Slots */}
                      {hours.map((hour, i) => (
                        <div
                          key={hour}
                          onClick={() => openCreateModal(dayIdx, hour)}
                          title={`Add event on ${day.label} at ${formatHour(hour)}`}
                          className="absolute inset-x-0 hover:bg-[var(--bg-hover)]/70 transition-colors cursor-pointer group"
                          style={{
                            top: i * HOUR_HEIGHT,
                            height: HOUR_HEIGHT,
                            borderBottom: '1px solid var(--border-subtle)',
                          }}
                        >
                          {/* Subtle 30-min guide line */}
                          <div
                            className="absolute inset-x-0 top-1/2 border-t border-dashed opacity-30 pointer-events-none"
                            style={{ borderColor: 'var(--border-strong)' }}
                          />
                        </div>
                      ))}

                      {/* Live Current Time Rose Line */}
                      {showNowLine && (
                        <div
                          className="absolute inset-x-0 z-20 flex items-center pointer-events-none"
                          style={{ top: (currentDecimalHour - startRangeHour) * HOUR_HEIGHT }}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full -ml-1.5"
                            style={{ backgroundColor: 'var(--accent-rose)' }}
                          />
                          <span
                            className="flex-1 h-[1.5px]"
                            style={{ backgroundColor: 'var(--accent-rose)' }}
                          />
                        </div>
                      )}

                      {/* Resizable & Draggable Event Blocks */}
                      {dayEvents.map((ev) => {
                        const isDragging = drag?.eventId === ev.id;
                        const startH = isDragging ? drag.liveStartHour : ev.startHour;
                        const durH = isDragging ? drag.liveDuration : ev.durationHours;
                        const endH = startH + durH;

                        // Skip completely out-of-range events
                        if (endH <= startRangeHour || startH >= endRangeHour) return null;

                        const clampedStart = Math.max(startRangeHour, startH);
                        const clampedEnd = Math.min(endRangeHour, endH);
                        const top = (clampedStart - startRangeHour) * HOUR_HEIGHT + 2;
                        const height = Math.max(24, (clampedEnd - clampedStart) * HOUR_HEIGHT - 4);
                        const style = BLOCK_COLORS[ev.color] || BLOCK_COLORS.slate;
                        const compact = height < 44;

                        return (
                          <div
                            key={ev.id}
                            onPointerDown={(e) => beginDrag(e, ev, 'move')}
                            onPointerMove={handlePointerMove}
                            onPointerUp={() => handlePointerUp(ev)}
                            className={`group/ev absolute left-1.5 right-1.5 rounded-xl px-2.5 py-1 overflow-visible shadow-xs select-none touch-none ${
                              isDragging ? 'z-30 ring-2 ring-white/90 shadow-lg cursor-grabbing' : 'z-10 cursor-grab hover:brightness-[1.03]'
                            }`}
                            style={{
                              top,
                              height,
                              backgroundColor: style.bg,
                              color: style.text,
                              transition: isDragging ? 'none' : 'box-shadow 150ms ease, filter 150ms ease',
                            }}
                          >
                            {/* Top Resize Handle */}
                            <div
                              onPointerDown={(e) => beginDrag(e, ev, 'resize-top')}
                              onPointerMove={handlePointerMove}
                              onPointerUp={() => handlePointerUp(ev)}
                              title="Drag top edge to adjust start time"
                              className="absolute inset-x-2 -top-1 h-2.5 cursor-ns-resize flex items-center justify-center opacity-0 group-hover/ev:opacity-100 transition-opacity"
                            >
                              <span className="w-7 h-1 rounded-full bg-white/75" />
                            </div>

                            {/* Event Content */}
                            <div className="h-full overflow-hidden flex flex-col justify-between pointer-events-none">
                              <div className="min-w-0">
                                <div className="text-[11.5px] font-semibold leading-tight truncate">
                                  {ev.title}
                                </div>
                                {!compact && (
                                  <div className="text-[10px] opacity-85 mt-0.5 tabular-nums truncate">
                                    {formatHour(startH)} – {formatHour(endH)} · {formatDuration(durH)}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Live Duration Tooltip While Dragging/Resizing */}
                            {isDragging && (
                              <div
                                className="absolute -top-7 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap shadow-md pointer-events-none tabular-nums"
                                style={{ backgroundColor: '#241C1A', color: '#FFFFFF' }}
                              >
                                {formatHour(startH)} – {formatHour(endH)} ({formatDuration(durH)})
                              </div>
                            )}

                            {/* Bottom Resize Handle (drag down/up to make as long or short as you want!) */}
                            <div
                              onPointerDown={(e) => beginDrag(e, ev, 'resize-bottom')}
                              onPointerMove={handlePointerMove}
                              onPointerUp={() => handlePointerUp(ev)}
                              title="Drag bottom edge to extend or shorten duration"
                              className="absolute inset-x-1 -bottom-1 h-3.5 cursor-ns-resize flex items-center justify-center opacity-60 group-hover/ev:opacity-100 transition-opacity"
                            >
                              <GripHorizontal size={12} className="text-white/90" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Add / Edit Event Modal (Guaranteed Visible & Functional!) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSaveModal}
            onClick={(e) => e.stopPropagation()}
            className="soft-card animate-modal-pop w-full max-w-md p-6 space-y-4"
            style={{ boxShadow: 'var(--shadow-float)' }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  {editingId ? 'Edit schedule block' : 'New schedule block'}
                </p>
                <h2
                  className="font-serif-display text-[28px] leading-tight"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {editingId ? 'Update event' : 'Add event'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Event Title */}
            <div>
              <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                Event title
              </label>
              <input
                autoFocus
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g., Deep focus block, Pilates, Coffee chat..."
                className="w-full px-3.5 py-2.5 rounded-xl text-[13px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </div>

            {/* Day & Start Time */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                  Day
                </label>
                <select
                  value={formDayIndex}
                  onChange={(e) => setFormDayIndex(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl text-[12.5px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card-soft)',
                    color: 'var(--ink-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {days.map((d, i) => (
                    <option key={i} value={i}>
                      {d.label} {d.num} {d.monthShort}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
                  Start time
                </label>
                <select
                  value={formStartHour}
                  onChange={(e) => setFormStartHour(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl text-[12.5px] outline-none tabular-nums"
                  style={{
                    backgroundColor: 'var(--bg-card-soft)',
                    color: 'var(--ink-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {startTimeOptions.map((h) => (
                    <option key={h} value={h}>
                      {formatHour(h)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Flexible Duration Presets + Custom Slider/Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11.5px] font-semibold flex items-center gap-1" style={{ color: 'var(--ink-secondary)' }}>
                  <Clock size={12} /> Duration
                </label>
                <span className="text-[11.5px] font-semibold tabular-nums" style={{ color: 'var(--accent-rose)' }}>
                  {formatDuration(formDuration)} ({formatHour(formStartHour)} – {formatHour(formStartHour + formDuration)})
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-2">
                {[0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6].map((d) => {
                  const active = Math.abs(formDuration - d) < 0.01;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setFormDuration(d)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--accent-rose)' : 'var(--bg-card-soft)',
                        color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                      }}
                    >
                      {formatDuration(d)}
                    </button>
                  );
                })}
              </div>

              <input
                type="range"
                min={0.25}
                max={Math.min(12, Math.max(1, 24 - formStartHour))}
                step={0.25}
                value={formDuration}
                onChange={(e) => setFormDuration(Number(e.target.value))}
                className="softhour-slider"
                style={{
                  background: `linear-gradient(90deg, var(--accent-rose) 0%, var(--accent-rose) ${(formDuration / 12) * 100}%, var(--border-subtle) ${(formDuration / 12) * 100}%, var(--border-subtle) 100%)`,
                }}
              />
            </div>

            {/* Color Swatches */}
            <div>
              <label className="text-[11.5px] font-semibold block mb-1.5" style={{ color: 'var(--ink-secondary)' }}>
                Block color
              </label>
              <div className="flex items-center gap-2.5">
                {(Object.keys(BLOCK_COLORS) as ScheduleEvent['color'][]).map((c) => {
                  const active = formColor === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFormColor(c)}
                      title={BLOCK_COLORS[c].label}
                      className="w-7 h-7 rounded-full cursor-pointer transition-transform active:scale-95"
                      style={{
                        backgroundColor: BLOCK_COLORS[c].bg,
                        transform: active ? 'scale(1.18)' : 'scale(1)',
                        outline: active ? '2.5px solid var(--ink-primary)' : 'none',
                        outlineOffset: 2,
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              {editingId ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteEvent(editingId);
                    setModalOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold hover:bg-red-500/10 cursor-pointer"
                  style={{ color: '#C84B5B' }}
                >
                  <Trash2 size={13} /> Delete
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 rounded-full text-[12px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-[12.5px] font-semibold text-white active:scale-[0.97] transition-transform cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-rose)' }}
                >
                  {editingId ? 'Save changes' : 'Add to calendar'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
