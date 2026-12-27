import React, { useState } from 'react';
import {
  AlarmClock,
  Bell,
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  MoonStar,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { CustomReminder, PrayerId, PrayerTimings, ScheduleEvent, TodayTask } from '../types';
import { DEFAULT_PRAYERS, evaluatePrayerStatus, formatDateFR } from '../utils/domain';

export type ReminderKind = 'event' | 'custom' | 'task' | 'prayer' | 'closeday';

export interface ActivityAlert {
  id: string;
  kind: ReminderKind;
  title: string;
  subtitle?: string;
  timeLabel: string;
  badgeText: string;
  sourceId?: string;
}

interface ActivityReminderModalProps {
  alerts: ActivityAlert[];
  onDismiss: (id: string) => void;
  onSnooze: (alert: ActivityAlert, minutes: number) => void;
  onPrimaryAction: (alert: ActivityAlert) => void;
}

const KIND_STYLE: Record<
  ReminderKind,
  { accent: string; softBg: string; ctaLabel: string; Icon: React.FC<{ size?: number }> }
> = {
  custom: {
    accent: 'var(--accent-rose)',
    softBg: 'var(--accent-rose-soft)',
    ctaLabel: 'Mark done',
    Icon: BellRing,
  },
  event: {
    accent: 'var(--accent-blue)',
    softBg: 'rgba(96, 150, 197, 0.14)',
    ctaLabel: 'Open Calendar',
    Icon: Calendar,
  },
  task: {
    accent: 'var(--accent-mocha)',
    softBg: 'rgba(166, 124, 108, 0.14)',
    ctaLabel: 'Complete task',
    Icon: CheckCircle2,
  },
  prayer: {
    accent: 'var(--accent-sage)',
    softBg: 'rgba(111, 155, 120, 0.16)',
    ctaLabel: 'Open Prayers',
    Icon: Compass,
  },
  closeday: {
    accent: 'var(--accent-rose)',
    softBg: 'var(--accent-rose-soft)',
    ctaLabel: 'Close Day now',
    Icon: MoonStar,
  },
};

export const ActivityReminderModal: React.FC<ActivityReminderModalProps> = ({
  alerts,
  onDismiss,
  onSnooze,
  onPrimaryAction,
}) => {
  const alert = alerts[0];
  if (!alert) return null;

  const meta = KIND_STYLE[alert.kind] || KIND_STYLE.custom;
  const IconComp = meta.Icon;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
      onClick={() => onDismiss(alert.id)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="soft-card animate-modal-pop w-full max-w-md p-6 space-y-4"
        style={{ boxShadow: 'var(--shadow-float)' }}
      >
        {/* Top Row: Queue Indicator + Close */}
        <div className="flex items-center justify-between">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wider"
            style={{ backgroundColor: meta.softBg, color: meta.accent }}
          >
            <BellRing size={12} />
            <span>
              Reminder Popup {alerts.length > 1 ? `· 1 of ${alerts.length}` : ''}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onDismiss(alert.id)}
            aria-label="Dismiss reminder popup"
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Highlighted Reminder Body */}
        <div
          className="flex items-start gap-3.5 rounded-2xl p-4"
          style={{ backgroundColor: meta.softBg }}
        >
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs"
            style={{ backgroundColor: 'var(--bg-card)', color: meta.accent }}
          >
            <IconComp size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div
              className="text-[11px] font-bold uppercase tracking-wider tabular-nums"
              style={{ color: meta.accent }}
            >
              {alert.badgeText} · {alert.timeLabel}
            </div>
            <div
              className="font-serif-display text-[23px] leading-snug mt-0.5"
              style={{ color: 'var(--ink-primary)' }}
            >
              {alert.title}
            </div>
            {alert.subtitle && (
              <p className="text-[12px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
                {alert.subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons: Snooze + Dismiss + Primary Action */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => onSnooze(alert, alert.kind === 'closeday' ? 30 : 10)}
            className="px-3.5 py-2 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card-soft)',
              color: 'var(--ink-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <AlarmClock size={13} style={{ color: meta.accent }} />
            <span>Snooze {alert.kind === 'closeday' ? '30m' : '10m'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onDismiss(alert.id)}
              className="px-3.5 py-2 rounded-full text-[12px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--ink-secondary)' }}
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={() => onPrimaryAction(alert)}
              className="px-4 py-2 rounded-full text-[12px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform shadow-xs"
              style={{ backgroundColor: meta.accent }}
            >
              <Check size={13} strokeWidth={2.5} />
              <span>{meta.ctaLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REMINDERS CENTER MODAL (CREATE, VIEW, TEST & MANAGE POPUP REMINDERS)
// ============================================================================
interface RemindersCenterModalProps {
  open: boolean;
  todayKey: string;
  customReminders: CustomReminder[];
  events: ScheduleEvent[];
  tasks: TodayTask[];
  prayersToday: Partial<Record<PrayerId, boolean>>;
  prayerTimings: PrayerTimings | null;
  reminderSound: boolean;
  eveningReminderTime: string;
  onToggleReminderSound: (v: boolean) => void;
  onChangeEveningReminderTime: (t: string) => void;
  onAddReminder: (text: string, time?: string, date?: string) => void;
  onToggleReminderDone: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onTriggerTestPopup: (alert: ActivityAlert) => void;
  onClose: () => void;
}

export const RemindersCenterModal: React.FC<RemindersCenterModalProps> = ({
  open,
  todayKey,
  customReminders,
  events,
  tasks,
  prayersToday,
  prayerTimings,
  reminderSound,
  eveningReminderTime,
  onToggleReminderSound,
  onChangeEveningReminderTime,
  onAddReminder,
  onToggleReminderDone,
  onDeleteReminder,
  onTriggerTestPopup,
  onClose,
}) => {
  const [text, setText] = useState('');
  const [time, setTime] = useState(() => {
    const soon = new Date(Date.now() + 5 * 60000);
    return `${String(soon.getHours()).padStart(2, '0')}:${String(soon.getMinutes()).padStart(2, '0')}`;
  });
  const [date, setDate] = useState(todayKey);

  if (!open) return null;

  const now = new Date();
  const todayDow = now.getDay() === 0 ? 6 : now.getDay() - 1;
  const nowHourDec = now.getHours() + now.getMinutes() / 60;

  const activeCustom = customReminders.filter((r) => !r.done);
  const doneCustom = customReminders.filter((r) => r.done);
  const upcomingEvents = events
    .filter((e) => e.dayIndex === todayDow && e.startHour + e.durationHours > nowHourDec)
    .sort((a, b) => a.startHour - b.startHour)
    .slice(0, 3);
  const timedTasks = tasks.filter(
    (t) => !t.done && !t.archived && t.time && (!t.dueDate || t.dueDate === todayKey)
  );
  const readyPrayers = DEFAULT_PRAYERS.filter((p) => {
    const st = evaluatePrayerStatus(p.id, prayersToday, prayerTimings, now);
    return st.canValidate && st.status !== 'done';
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddReminder(text.trim(), time || undefined, date || todayKey);
    setText('');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="soft-card animate-modal-pop w-full max-w-lg max-h-[88vh] overflow-y-auto p-6 space-y-5"
        style={{ boxShadow: 'var(--shadow-float)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-rose)' }}>
              Live Popup Alerts
            </p>
            <h2 className="font-serif-display text-[30px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              Reminders &amp; Popups
            </h2>
            <p className="text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              Automatic popups fire for timed reminders, calendar events (15m before), timed tasks, prayers, and Close Day.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminders center"
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Quick Add New Timed Reminder */}
        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-2xl space-y-2.5"
          style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-secondary)' }}>
            Schedule a popup reminder
          </div>
          <input
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g., Drink herbal tea, Call Mom, Take vitamins..."
            className="w-full px-3.5 py-2 rounded-xl text-[12.5px] outline-none"
            style={{ backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[12px]"
              style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
            >
              <Clock size={12} style={{ color: 'var(--accent-rose)' }} />
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="bg-transparent outline-none tabular-nums text-[12px]"
                style={{ color: 'var(--ink-primary)' }}
              />
            </div>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl text-[12px] outline-none"
              style={{ backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
            />
            <button
              type="submit"
              className="ml-auto px-4 py-1.5 rounded-full text-[12px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              <Plus size={13} /> Add reminder
            </button>
          </div>
        </form>

        {/* Active Personal Reminders */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-secondary)' }}>
              Your Reminders ({activeCustom.length})
            </span>
            <button
              type="button"
              onClick={() => {
                const sample = activeCustom[0];
                onClose();
                onTriggerTestPopup({
                  id: `preview-${Date.now()}`,
                  kind: 'custom',
                  title: sample ? sample.text : 'Time for a gentle stretch & water break',
                  subtitle: sample
                    ? `Scheduled reminder${sample.time ? ` for ${sample.time}` : ''}`
                    : 'Live preview of your reminder popup alert',
                  timeLabel: sample?.time || time,
                  badgeText: 'REMINDER DUE NOW',
                  sourceId: sample?.id,
                });
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--accent-rose)', backgroundColor: 'var(--accent-rose-soft)' }}
            >
              <BellRing size={11} /> Test popup now
            </button>
          </div>

          {activeCustom.length === 0 ? (
            <p className="text-[12px] py-2" style={{ color: 'var(--ink-muted)' }}>
              No active personal reminders — add one above and a popup will chime right on time!
            </p>
          ) : (
            <div className="space-y-1.5">
              {activeCustom.map((rem) => (
                <div
                  key={rem.id}
                  className="group flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl"
                  style={{ backgroundColor: 'var(--bg-card-soft)' }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleReminderDone(rem.id)}
                      aria-label={`Complete ${rem.text}`}
                      className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                      style={{ border: '1.5px solid var(--accent-rose)' }}
                    />
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                        {rem.text}
                      </div>
                      <div className="text-[10.5px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                        {rem.time ? `${rem.time}` : 'Anytime'} {rem.date ? `· ${formatDateFR(rem.date)}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onTriggerTestPopup({
                          id: `manual-${rem.id}-${Date.now()}`,
                          kind: 'custom',
                          title: rem.text,
                          subtitle: 'Personal reminder popup',
                          timeLabel: rem.time || 'Now',
                          badgeText: 'PERSONAL REMINDER',
                          sourceId: rem.id,
                        });
                      }}
                      title="Show popup now"
                      className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-card)] cursor-pointer"
                      style={{ color: 'var(--accent-rose)' }}
                    >
                      <Bell size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(rem.id)}
                      aria-label={`Delete ${rem.text}`}
                      className="w-7 h-7 rounded-full flex items-center justify-center hover:text-red-500 cursor-pointer"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {doneCustom.length > 0 && (
            <div className="pt-1 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                Completed ({doneCustom.length})
              </div>
              {doneCustom.slice(0, 3).map((rem) => (
                <div key={rem.id} className="flex items-center justify-between px-3 py-1.5 text-[11.5px] opacity-60">
                  <span className="line-through truncate">{rem.text}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteReminder(rem.id)}
                    className="hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Auto-Watched Today Alerts (Calendar, Timed Tasks, Prayers) */}
        {(upcomingEvents.length > 0 || timedTasks.length > 0 || readyPrayers.length > 0) && (
          <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-secondary)' }}>
              Auto-watched today
            </div>
            <div className="flex flex-wrap gap-1.5">
              {upcomingEvents.map((ev) => (
                <span
                  key={ev.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
                  style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
                >
                  <Calendar size={11} style={{ color: 'var(--accent-blue)' }} />
                  {ev.timeLabel} · {ev.title}
                </span>
              ))}
              {timedTasks.map((t) => (
                <span
                  key={t.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
                  style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
                >
                  <CheckCircle2 size={11} style={{ color: 'var(--accent-mocha)' }} />
                  {t.time} · {t.text}
                </span>
              ))}
              {readyPrayers.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
                  style={{ backgroundColor: 'rgba(111, 155, 120, 0.14)', color: 'var(--accent-sage)' }}
                >
                  <Compass size={11} />
                  {p.name} window open
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Popup Preferences: Sound + Evening Close Day Time */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t text-[12px]"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <button
            type="button"
            onClick={() => onToggleReminderSound(!reminderSound)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
          >
            {reminderSound ? (
              <Volume2 size={13} style={{ color: 'var(--accent-sage)' }} />
            ) : (
              <VolumeX size={13} style={{ color: 'var(--ink-muted)' }} />
            )}
            <span>Chime sound: {reminderSound ? 'On' : 'Muted'}</span>
          </button>

          <label className="inline-flex items-center gap-2 text-[11.5px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
            <span>Close Day popup:</span>
            <input
              type="time"
              value={eveningReminderTime}
              onChange={(e) => onChangeEveningReminderTime(e.target.value)}
              className="px-2 py-1 rounded-lg text-[11.5px] font-semibold outline-none tabular-nums"
              style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
            />
          </label>
        </div>
      </div>
    </div>
  );
};
