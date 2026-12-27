import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Database, Download, Droplets, FileText, Moon, Sprout, Sun, Target, Upload, X } from 'lucide-react';
import type { Habit, ThemeMode } from '../types';
import { dbGetStats, type DBStats } from '../db/softhourDB';

interface QuickAddModalProps {
  open: boolean;
  initialMode?: 'habit' | 'event' | 'goal' | 'note';
  onClose: () => void;
  onAddHabit: (name: string, target: number, unit: string, colorKey: Habit['colorKey']) => void;
  onAddEvent: (title: string, dayIndex: number, startHour: number, durationHours: number) => void;
  onAddGoal: (title: string, target: number, unit: string) => void;
  onAddNote: (title: string, content: string) => void;
  onPourWater: () => void;
}

const DAY_LABELS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  open,
  initialMode = 'habit',
  onClose,
  onAddHabit,
  onAddEvent,
  onAddGoal,
  onAddNote,
  onPourWater,
}) => {
  const todayIdx = (() => {
    const d = new Date().getDay();
    return d === 0 ? 6 : d - 1;
  })();

  const [mode, setMode] = useState<'habit' | 'event' | 'goal' | 'note'>(initialMode);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('1');
  const [unit, setUnit] = useState('');
  const [dayIndex, setDayIndex] = useState(todayIdx);
  const [hour, setHour] = useState('15');
  const [duration, setDuration] = useState('1');
  const [noteBody, setNoteBody] = useState('');

  React.useEffect(() => {
    if (open) {
      setMode(initialMode);
      setTitle('');
      setNoteBody('');
      setDayIndex(todayIdx);
    }
  }, [open, initialMode, todayIdx]);

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (mode === 'habit') {
      const colors: Habit['colorKey'][] = ['sage', 'peach', 'lavender', 'blue', 'pink', 'butter'];
      onAddHabit(
        title.trim(),
        Math.max(1, Number(target) || 1),
        unit.trim(),
        colors[Math.floor(Math.random() * colors.length)]
      );
    } else if (mode === 'event') {
      onAddEvent(
        title.trim(),
        dayIndex,
        Number(hour) || 14,
        Math.max(0.25, Number(duration) || 1)
      );
    } else if (mode === 'goal') {
      onAddGoal(title.trim(), Math.max(1, Number(target) || 10), unit.trim() || 'steps');
    } else {
      onAddNote(title.trim(), noteBody.trim() || 'Added via Quick add.');
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/30 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="soft-card animate-modal-pop w-full max-w-md p-5 space-y-4"
        style={{ boxShadow: 'var(--shadow-float)' }}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif-display text-[26px] leading-none" style={{ color: 'var(--ink-primary)' }}>
            Quick add
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { id: 'habit', label: 'Habit', icon: Sprout },
              { id: 'event', label: 'Event', icon: Calendar },
              { id: 'goal', label: 'Goal', icon: Target },
              { id: 'note', label: 'Note', icon: FileText },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12px] font-semibold transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--bg-pill-active)' : 'var(--bg-card-soft)',
                  color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                }}
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              mode === 'habit'
                ? 'Habit name (e.g., Practice piano)...'
                : mode === 'event'
                ? 'Event title...'
                : mode === 'goal'
                ? 'Goal title (e.g., Learn French)...'
                : 'Note title...'
            }
            className="w-full px-3.5 py-2.5 rounded-xl text-[13px] outline-none"
            style={{
              backgroundColor: 'var(--bg-card-soft)',
              color: 'var(--ink-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          />

          {(mode === 'habit' || mode === 'goal') && (
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="Target (e.g., 20)"
                className="px-3 py-2 rounded-xl text-[12.5px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
              <input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Unit (m, pages, days)"
                className="px-3 py-2 rounded-xl text-[12.5px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </div>
          )}

          {mode === 'event' && (
            <div className="grid grid-cols-3 gap-2">
              <select
                value={dayIndex}
                onChange={(e) => setDayIndex(Number(e.target.value))}
                className="px-2.5 py-2 rounded-xl text-[12px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {DAY_LABELS.map((lbl, idx) => (
                  <option key={lbl} value={idx}>
                    {lbl.slice(0, 3)}
                  </option>
                ))}
              </select>

              <select
                value={hour}
                onChange={(e) => setHour(e.target.value)}
                className="px-2.5 py-2 rounded-xl text-[12px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {h === 0 ? '12 AM' : h > 12 ? `${h - 12} PM` : h === 12 ? '12 PM' : `${h} AM`}
                  </option>
                ))}
              </select>

              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="px-2.5 py-2 rounded-xl text-[12px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <option value="0.25">15 min</option>
                <option value="0.5">30 min</option>
                <option value="0.75">45 min</option>
                <option value="1">1 hour</option>
                <option value="1.5">1.5 hours</option>
                <option value="2">2 hours</option>
                <option value="3">3 hours</option>
                <option value="4">4 hours</option>
              </select>
            </div>
          )}

          {mode === 'note' && (
            <textarea
              rows={3}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Write note..."
              className="w-full px-3.5 py-2.5 rounded-xl text-[12.5px] outline-none resize-none"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            />
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => {
                onPourWater();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--accent-blue)' }}
            >
              <Droplets size={13} /> +1 water glass
            </button>

            <button
              type="submit"
              className="px-5 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer active:scale-[0.97] transition-transform"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  userName: string;
  onChangeName: (name: string) => void;
  theme: ThemeMode;
  onChangeTheme: (t: ThemeMode) => void;
  autoSky: boolean;
  onToggleAutoSky: (v: boolean) => void;
  waterGoal: number;
  onChangeWaterGoal: (g: number) => void;
  prayerCity: string;
  prayerCountry: string;
  onChangePrayerLocation: (city: string, country: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onResetAll: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  userName,
  onChangeName,
  theme,
  onChangeTheme,
  autoSky,
  onToggleAutoSky,
  waterGoal,
  onChangeWaterGoal,
  prayerCity,
  prayerCountry,
  onChangePrayerLocation,
  onExportBackup,
  onImportBackup,
  onResetAll,
}) => {
  const [dbStats, setDbStats] = useState<DBStats | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    dbGetStats().then((stats) => {
      if (active) setDbStats(stats);
    });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const themes: { id: ThemeMode; name: string; desc: string; bg: string; fg: string; accent: string }[] = [
    { id: 'mocha', name: 'Pink Soft Mocha', desc: 'Light mode · Mode clair', bg: '#FBF5F4', fg: '#3B2D2B', accent: '#C96A7A' },
    { id: 'plum', name: 'Plum Night', desc: 'Dark mode · Mode sombre', bg: '#1D1622', fg: '#F4EBF2', accent: '#DE8093' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="soft-card animate-modal-pop w-full max-w-md max-h-[88vh] overflow-y-auto p-6 space-y-5"
        style={{ boxShadow: 'var(--shadow-float)' }}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
              Softhour × Main Character Studio
            </p>
            <h2 className="font-serif-display text-[28px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Light / Dark Mode Switcher (Pink Soft Mocha & Plum Night only) */}
        <div>
          <label className="text-[12px] font-semibold block mb-2" style={{ color: 'var(--ink-primary)' }}>
            Appearance (Mode clair / Mode sombre)
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {themes.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTheme(t.id)}
                className="p-3 rounded-2xl text-left transition-all cursor-pointer"
                style={{
                  backgroundColor: t.bg,
                  border: theme === t.id ? `2px solid ${t.accent}` : '1px solid var(--border-subtle)',
                  color: t.fg,
                }}
              >
                <div className="flex items-center justify-between mb-1.5">
                  {t.id === 'plum' ? <Moon size={13} /> : <Sun size={13} />}
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.accent }} />
                </div>
                <div className="text-[12.5px] font-semibold">{t.name}</div>
                <div className="text-[10.5px] opacity-70">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Auto Time-of-Day Sky Toggle */}
        <button
          type="button"
          onClick={() => onToggleAutoSky(!autoSky)}
          className="w-full p-3.5 rounded-2xl flex items-center justify-between text-left cursor-pointer"
          style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5">
            <Clock size={15} style={{ color: 'var(--accent-rose)' }} />
            <div>
              <div className="text-[12.5px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
                Auto time-of-day sky
              </div>
              <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                Morning sun → Afternoon → Sunset → Moon night automatically
              </div>
            </div>
          </div>
          <span
            className="w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0"
            style={{
              backgroundColor: autoSky ? 'var(--accent-rose)' : 'var(--border-strong)',
              justifyContent: autoSky ? 'flex-end' : 'flex-start',
            }}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
          </span>
        </button>

        {/* Name & Water Goal */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
              Your name
            </label>
            <input
              value={userName}
              onChange={(e) => onChangeName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-[13px] outline-none"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            />
          </div>
          <div>
            <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
              Daily water goal
            </label>
            <input
              type="number"
              min={1}
              max={16}
              value={waterGoal}
              onChange={(e) => onChangeWaterGoal(Math.max(1, Number(e.target.value) || 8))}
              className="w-full px-3 py-2 rounded-xl text-[13px] outline-none"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            />
          </div>
        </div>

        {/* Prayer Times City & Country (AlAdhan API) */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
              Prayer City
            </label>
            <input
              value={prayerCity}
              onChange={(e) => onChangePrayerLocation(e.target.value, prayerCountry)}
              className="w-full px-3 py-2 rounded-xl text-[12.5px] outline-none"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            />
          </div>
          <div>
            <label className="text-[11.5px] font-semibold block mb-1" style={{ color: 'var(--ink-secondary)' }}>
              Country
            </label>
            <input
              value={prayerCountry}
              onChange={(e) => onChangePrayerLocation(prayerCity, e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-[12.5px] outline-none"
              style={{
                backgroundColor: 'var(--bg-card-soft)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            />
          </div>
        </div>

        {/* Live Local IndexedDB Database Card */}
        <div
          className="p-3.5 rounded-2xl space-y-2.5"
          style={{ backgroundColor: 'rgba(111, 155, 120, 0.12)', border: '1px solid rgba(111, 155, 120, 0.35)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database size={15} style={{ color: 'var(--accent-sage)' }} />
              <div>
                <div className="text-[12px] font-bold" style={{ color: 'var(--ink-primary)' }}>
                  {dbStats ? `${dbStats.dbName} (${dbStats.engine})` : 'SofthourPlannerDB (IndexedDB)'}
                </div>
                <div className="text-[10.5px] tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                  {dbStats
                    ? `${dbStats.recordCount} collections · ~${dbStats.approxKB} KB persisted locally`
                    : 'Persistent local database active'}
                </div>
              </div>
            </div>
            <span
              className="px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: 'var(--accent-sage)' }}
            >
              Synced
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
            >
              <Download size={11} /> Export DB Backup
            </button>
            <label
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card)', color: 'var(--accent-blue)', border: '1px solid var(--border-subtle)' }}
            >
              <Upload size={11} /> Restore Backup
              <input
                type="file"
                accept="application/json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportBackup(file);
                }}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
          <button
            type="button"
            onClick={onResetAll}
            className="text-[12px] font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            Reset demo
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
