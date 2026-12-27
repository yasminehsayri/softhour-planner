import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, CornerUpRight, Trash2, Zap } from 'lucide-react';
import type {
  Book,
  BudgetCategory,
  ChoreItem,
  CustomReminder,
  DailyReview,
  FinanceEntry,
  FocusFlower,
  Goal,
  Habit,
  JarNote,
  MemoryJar,
  MoodLevel,
  NoteItem,
  PrayerId,
  PrayerTimings,
  SavingsJarGoal,
  ScheduleEvent,
  SelfCareState,
  SkyMode,
  TabId,
  ThemeMode,
  TodayTask,
  TripPostcard,
  VisionCard,
} from './types';
import {
  DAILY_SPEND_DEC,
  INITIAL_BOOKS,
  INITIAL_BUDGETS,
  INITIAL_CHORES,
  INITIAL_CUSTOM_REMINDERS,
  INITIAL_FINANCE_ENTRIES,
  INITIAL_FOCUS_FLOWERS,
  INITIAL_GOALS,
  INITIAL_HABITS,
  INITIAL_JARS,
  INITIAL_NOTES,
  INITIAL_NO_SPEND_DAYS,
  INITIAL_SAVINGS_JARS,
  INITIAL_SCHEDULE,
  INITIAL_SELFCARE,
  INITIAL_TODAY_TASKS,
  INITIAL_TRIPS,
  INITIAL_VISION_CARDS,
  INITIAL_WEEKLY_STEPS,
} from './data/initialData';
import { Sidebar } from './components/Sidebar';
import { IosBottomNav } from './components/IosBottomNav';
import { CloudSyncModal } from './components/CloudSyncModal';
import { HeroMeadow, getSkyModeForHour } from './components/HeroMeadow';
import { WaterWidget } from './components/WaterWidget';
import { MoodWidget } from './components/MoodWidget';
import { TodayLowerWidgets } from './components/TodayLowerWidgets';
import { MochiCatCompanion } from './components/MochiCatCompanion';
import { QuickEdgeDock } from './components/QuickEdgeDock';
import { PrayerMatModal } from './components/PrayerMatModal';
import { EndOfDayModal } from './components/EndOfDayModal';
import { ConfirmModal } from './components/ConfirmModal';
import {
  ActivityReminderModal,
  RemindersCenterModal,
  type ActivityAlert,
} from './components/ActivityReminderModal';
import { HabitsView } from './views/HabitsView';
import { CalendarView, formatHour } from './views/CalendarView';
import { JarsView } from './views/JarsView';
import { PrayersView } from './views/PrayersView';
import { SelfCareView } from './views/SelfCareView';
import { GoalsView } from './views/GoalsView';
import { LibraryView } from './views/LibraryView';
import { MoneyView } from './views/MoneyView';
import { VisionBoardView } from './views/VisionBoardView';
import { NotesView } from './views/NotesView';
import { SundayResetView } from './views/SundayResetView';
import { DayClosedView } from './views/DayClosedView';
import { QuickAddModal, SettingsModal } from './components/Modals';
import { dbClearAll, dbGet, dbSet } from './db/softhourDB';
import {
  getCloudSyncStatus,
  initCloudSync,
  pushCollectionToCloud,
  subscribeCloudSyncStatus,
  subscribeRemoteCollection,
  type CloudSyncStatus,
} from './db/cloudSync';
import {
  DEFAULT_PRAYERS,
  addDaysToDateKey,
  computeGoalTreeProgress,
  evaluatePrayerStatus,
  fetchPrayerTimesByCity,
  formatDateFR,
  getNextActionForGoal,
  getTodayDateKey,
  getWeekStartKey,
} from './utils/domain';
import { soundEngine } from './utils/soundEngine';
import {
  initNativeIosBridge,
  sendNativeLocalNotification,
  syncNativeStatusBar,
  triggerHapticSuccess,
  triggerHapticTap,
} from './utils/iosNative';

function usePersistedState<T>(
  key: string,
  fallback: T
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [val, setVal] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? (JSON.parse(saved) as T) : fallback;
    } catch {
      return fallback;
    }
  });
  const hydratedFromDbRef = useRef(false);
  const skipNextCloudPushRef = useRef(true);

  // Hydrate from IndexedDB (supports large photos, book covers & 365-day logs!)
  useEffect(() => {
    let active = true;
    dbGet<T>(key).then((stored) => {
      hydratedFromDbRef.current = true;
      if (active && stored !== undefined) {
        skipNextCloudPushRef.current = true;
        setVal(stored);
      }
    });
    return () => {
      active = false;
    };
  }, [key]);

  // Subscribe to real-time remote updates from Supabase (PC <-> iPhone live sync!)
  useEffect(() => {
    return subscribeRemoteCollection(key, (remoteVal) => {
      if (remoteVal !== undefined && remoteVal !== null) {
        skipNextCloudPushRef.current = true;
        setVal(remoteVal as T);
      }
    });
  }, [key]);

  // Persist every update to IndexedDB + lightweight localStorage mirror + live cloud sync
  useEffect(() => {
    dbSet(key, val);
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // IndexedDB safely holds large payloads even if localStorage hits 5MB quota
    }
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }
    pushCollectionToCloud(key, val);
  }, [key, val]);

  return [val, setVal];
}

export function App() {
  const [todayKey] = useState(() => getTodayDateKey());
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [cloudSyncOpen, setCloudSyncOpen] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>(() => getCloudSyncStatus());

  // Initialize Supabase Realtime Cloud Sync (PC <-> iPhone)
  useEffect(() => {
    initCloudSync();
    return subscribeCloudSyncStatus(setCloudSyncStatus);
  }, []);
  const [theme, setTheme] = usePersistedState<ThemeMode>('softhour_theme', 'mocha');

  // Automated Time-of-Day Sky (default ON -> morning/afternoon/sunset/moonlit night)
  const [autoSky, setAutoSky] = usePersistedState<boolean>('softhour_auto_sky', true);
  const [manualSkyMode, setManualSkyMode] = usePersistedState<SkyMode>('softhour_sky', 'morning');
  const [clockSkyMode, setClockSkyMode] = useState<SkyMode>(() => {
    const now = new Date();
    return getSkyModeForHour(now.getHours(), now.getMinutes());
  });

  useEffect(() => {
    const syncSky = () => {
      const now = new Date();
      setClockSkyMode(getSkyModeForHour(now.getHours(), now.getMinutes()));
    };
    syncSky();
    const id = window.setInterval(syncSky, 30000);
    return () => window.clearInterval(id);
  }, []);

  const activeSkyMode: SkyMode = autoSky ? clockSkyMode : manualSkyMode;

  const [userName, setUserName] = usePersistedState<string>('softhour_name', 'Maya');
  const [waterGoal, setWaterGoal] = usePersistedState<number>('softhour_water_goal', 8);
  const [prayerCity, setPrayerCity] = usePersistedState<string>('softhour_prayer_city', 'Tunis');
  const [prayerCountry, setPrayerCountry] = usePersistedState<string>('softhour_prayer_country', 'Tunisia');
  const [prayerTimings, setPrayerTimings] = useState<PrayerTimings | null>(null);
  const [prayersByDate, setPrayersByDate] = usePersistedState<
    Record<string, Partial<Record<PrayerId, boolean>>>
  >('softhour_prayers', (() => {
    // Seed rich multi-month starter prayer history so the 365-Day Tracker is immediately alive
    const seed: Record<string, Partial<Record<PrayerId, boolean>>> = {};
    const ids: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    for (let i = 1; i <= 120; i++) {
      const dk = addDaysToDateKey(todayKey, -i);
      const count = i % 11 === 0 ? 3 : i % 5 === 0 ? 4 : 5;
      const entry: Partial<Record<PrayerId, boolean>> = {};
      for (let p = 0; p < count; p++) entry[ids[p]] = true;
      seed[dk] = entry;
    }
    seed[todayKey] = { fajr: true };
    return seed;
  })());
  const [carpetSignature, setCarpetSignature] = usePersistedState<number[] | null>(
    'softhour_carpet_sig',
    null
  );
  const [prayerScannerTarget, setPrayerScannerTarget] = useState<PrayerId | null>(null);

  // Live AlAdhan Prayer Times Sync
  useEffect(() => {
    let active = true;
    fetchPrayerTimesByCity(prayerCity, prayerCountry)
      .then((timings) => {
        if (active && timings) setPrayerTimings(timings);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [prayerCity, prayerCountry]);

  const [habits, setHabits] = usePersistedState<Habit[]>('softhour_habits', INITIAL_HABITS);
  const [xpToday, setXpToday] = usePersistedState<number>('softhour_xp', 65);
  const [mood, setMood] = usePersistedState<MoodLevel>('softhour_mood', 4);
  const [energy, setEnergy] = usePersistedState<number>('softhour_energy', 78);

  const [events, setEvents] = usePersistedState<ScheduleEvent[]>(
    'softhour_events',
    INITIAL_SCHEDULE
  );
  const [goals, setGoals] = useState<Goal[]>(() => {
    try {
      const saved = localStorage.getItem('softhour_goals');
      if (saved) {
        const parsed = JSON.parse(saved) as Goal[];
        const seedById = new Map(INITIAL_GOALS.map((g) => [g.id, g]));
        return parsed.map((g) => {
          if (g.milestones && g.milestones.length > 0) return g;
          const seed = seedById.get(g.id);
          return seed?.milestones ? { ...g, milestones: seed.milestones } : { ...g, milestones: [] };
        });
      }
    } catch {
      // fall through
    }
    return INITIAL_GOALS;
  });
  useEffect(() => {
    let active = true;
    dbGet<Goal[]>('softhour_goals').then((stored) => {
      if (active && Array.isArray(stored) && stored.length > 0) {
        const seedById = new Map(INITIAL_GOALS.map((g) => [g.id, g]));
        setGoals(
          stored.map((g) => {
            if (g.milestones && g.milestones.length > 0) return g;
            const seed = seedById.get(g.id);
            return seed?.milestones ? { ...g, milestones: seed.milestones } : { ...g, milestones: [] };
          })
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    dbSet('softhour_goals', goals);
    try {
      localStorage.setItem('softhour_goals', JSON.stringify(goals));
    } catch {
      // ignore
    }
  }, [goals]);
  const [trips, setTrips] = usePersistedState<TripPostcard[]>('softhour_trips', INITIAL_TRIPS);
  const [jars, setJars] = usePersistedState<MemoryJar[]>('softhour_jars', INITIAL_JARS);
  const [todayTasks, setTodayTasks] = usePersistedState<TodayTask[]>(
    'softhour_today_tasks',
    INITIAL_TODAY_TASKS
  );
  const [selfCare, setSelfCare] = usePersistedState<SelfCareState>(
    'softhour_selfcare',
    INITIAL_SELFCARE
  );
  const [customReminders, setCustomReminders] = usePersistedState<CustomReminder[]>(
    'softhour_custom_reminders',
    INITIAL_CUSTOM_REMINDERS
  );
  const [reviewsByDate, setReviewsByDate] = usePersistedState<Record<string, DailyReview>>(
    'softhour_daily_reviews',
    {}
  );

  const [stepsToday, setStepsToday] = usePersistedState<number>('softhour_steps', 5172);
  const [weeklySteps] = usePersistedState<number[]>('softhour_weekly_steps', INITIAL_WEEKLY_STEPS);

  const [focusFlowers, setFocusFlowers] = usePersistedState<FocusFlower[]>(
    'softhour_flowers',
    INITIAL_FOCUS_FLOWERS
  );

  const [books, setBooks] = usePersistedState<Book[]>('softhour_books', INITIAL_BOOKS);
  const [budgets, setBudgets] = usePersistedState<BudgetCategory[]>(
    'softhour_budgets',
    INITIAL_BUDGETS
  );
  const [dailySpend, setDailySpend] = usePersistedState<number[]>(
    'softhour_daily_spend',
    DAILY_SPEND_DEC
  );
  const [noSpendDays, setNoSpendDays] = usePersistedState<number[]>(
    'softhour_nospend',
    INITIAL_NO_SPEND_DAYS
  );
  const [savingsJars, setSavingsJars] = usePersistedState<SavingsJarGoal[]>(
    'softhour_savings_jars',
    INITIAL_SAVINGS_JARS
  );
  const [savingsGoalPct, setSavingsGoalPct] = usePersistedState<number>(
    'softhour_savings_pct',
    20
  );
  const [financeEntries, setFinanceEntries] = usePersistedState<FinanceEntry[]>(
    'softhour_finance_entries',
    INITIAL_FINANCE_ENTRIES
  );

  const [wheelItems, setWheelItems] = usePersistedState<ChoreItem[]>(
    'softhour_hobby_wheel',
    INITIAL_CHORES
  );

  const [visionCards, setVisionCards] = usePersistedState<VisionCard[]>(
    'softhour_vision',
    INITIAL_VISION_CARDS
  );
  const [notes, setNotes] = usePersistedState<NoteItem[]>('softhour_notes', INITIAL_NOTES);

  const [activeLifeArea, setActiveLifeArea] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab]);
  const [quickAddMode, setQuickAddMode] = useState<'habit' | 'event' | 'goal' | 'note'>('habit');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [eodOpen, setEodOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [reminderSound, setReminderSound] = usePersistedState<boolean>('softhour_reminder_sound', true);
  const [eveningReminderTime, setEveningReminderTime] = usePersistedState<string>(
    'softhour_evening_reminder',
    '21:30'
  );

  // In-App Confirm Delete Modal
  const [confirmState, setConfirmState] = useState<{ message: string; action: () => void } | null>(
    null
  );
  const requestConfirm = useCallback((message: string, action: () => void) => {
    setConfirmState({ message, action });
  }, []);

  // Multi-Source Live Reminder Popup Engine (Custom Reminders + Events 15m before + Timed Tasks + Prayers + Close Day)
  const [reminderAlerts, setReminderAlerts] = useState<ActivityAlert[]>([]);
  const alertedIdsRef = useRef<Set<string>>(new Set());
  const snoozeTimersRef = useRef<number[]>([]);

  const enqueueReminderAlert = useCallback(
    (next: ActivityAlert) => {
      triggerHapticTap('medium');
      void sendNativeLocalNotification(next.title, next.subtitle || next.timeLabel);
      if (reminderSound) {
        soundEngine.playChimeAlarm();
      }
      setReminderAlerts((prev) =>
        prev.some((a) => a.id === next.id) ? prev : [...prev, next]
      );
    },
    [reminderSound]
  );

  useEffect(() => {
    const parseHHMM = (str?: string): number | null => {
      if (!str || !str.includes(':')) return null;
      const [h, m] = str.split(':').map(Number);
      if (isNaN(h) || isNaN(m)) return null;
      return h * 60 + m;
    };

    const checkAllReminders = () => {
      const now = new Date();
      const todayDow = now.getDay() === 0 ? 6 : now.getDay() - 1;
      const nowMin = now.getHours() * 60 + now.getMinutes();

      // 1. Personal timed reminders due now (within 0..15m before or up to 10m after)
      for (const rem of customReminders) {
        if (rem.done || (rem.date && rem.date !== todayKey)) continue;
        const remMin = parseHHMM(rem.time);
        if (remMin === null) continue;
        const diff = remMin - nowMin;
        const alertKey = `rem-${rem.id}-${rem.time}`;
        if (diff <= 0 && diff >= -10 && !alertedIdsRef.current.has(alertKey)) {
          alertedIdsRef.current.add(alertKey);
          enqueueReminderAlert({
            id: alertKey,
            kind: 'custom',
            title: rem.text,
            subtitle: 'Scheduled personal reminder',
            timeLabel: rem.time || 'Now',
            badgeText: diff === 0 ? 'DUE RIGHT NOW' : 'REMINDER DUE',
            sourceId: rem.id,
          });
        }
      }

      // 2. Calendar events 15 minutes before start
      for (const ev of events) {
        if (ev.dayIndex !== todayDow) continue;
        const startMin = Math.round(ev.startHour * 60);
        const diff = startMin - nowMin;
        const alertKey = `ev-${ev.id}`;
        if (diff > 0 && diff <= 15 && !alertedIdsRef.current.has(alertKey)) {
          alertedIdsRef.current.add(alertKey);
          enqueueReminderAlert({
            id: alertKey,
            kind: 'event',
            title: ev.title,
            subtitle: 'Upcoming scheduled calendar activity',
            timeLabel: ev.timeLabel,
            badgeText: `STARTS IN ${diff} MIN`,
            sourceId: ev.id,
          });
        }
      }

      // 3. Timed today tasks 15 minutes before due time
      for (const t of todayTasks) {
        if (t.done || t.archived || !t.time || (t.dueDate && t.dueDate !== todayKey)) continue;
        const taskMin = parseHHMM(t.time);
        if (taskMin === null) continue;
        const diff = taskMin - nowMin;
        const alertKey = `task-${t.id}-${t.time}`;
        if (diff >= -2 && diff <= 15 && !alertedIdsRef.current.has(alertKey)) {
          alertedIdsRef.current.add(alertKey);
          enqueueReminderAlert({
            id: alertKey,
            kind: 'task',
            title: t.text,
            subtitle: 'Timed task from your Today list',
            timeLabel: t.time,
            badgeText: diff <= 0 ? 'TASK TIME NOW' : `IN ${diff} MIN`,
            sourceId: t.id,
          });
        }
      }

      // 4. Prayer windows currently open & unvalidated
      for (const p of DEFAULT_PRAYERS) {
        const info = evaluatePrayerStatus(p.id, prayersByDate[todayKey] || {}, prayerTimings, now);
        const alertKey = `prayer-${todayKey}-${p.id}`;
        if (info.canValidate && info.status !== 'done' && !alertedIdsRef.current.has(alertKey)) {
          const pMin = parseHHMM(info.timeStr || undefined);
          if (pMin !== null && nowMin - pMin >= 0 && nowMin - pMin <= 15) {
            alertedIdsRef.current.add(alertKey);
            enqueueReminderAlert({
              id: alertKey,
              kind: 'prayer',
              title: `${p.name} prayer time has started`,
              subtitle: 'Open Prayers to validate with your Prayer Mat scanner.',
              timeLabel: info.timeStr || 'Now',
              badgeText: 'PRAYER WINDOW OPEN',
              sourceId: p.id,
            });
          }
        }
      }

      // 5. Semi-automated Evening Close Day Popup (at user's configured time if not closed today)
      const eodMin = parseHHMM(eveningReminderTime);
      const eodKey = `closeday-${todayKey}-${eveningReminderTime}`;
      if (
        eodMin !== null &&
        !reviewsByDate[todayKey] &&
        nowMin >= eodMin &&
        nowMin <= eodMin + 10 &&
        !alertedIdsRef.current.has(eodKey)
      ) {
        alertedIdsRef.current.add(eodKey);
        enqueueReminderAlert({
          id: eodKey,
          kind: 'closeday',
          title: 'Ready to close your day gently?',
          subtitle: 'Review your wins, triage unfinished tasks, and claim your evening reward.',
          timeLabel: eveningReminderTime,
          badgeText: 'EVENING WIND-DOWN',
        });
      }
    };

    checkAllReminders();
    const id = window.setInterval(checkAllReminders, 15000);
    return () => window.clearInterval(id);
  }, [
    customReminders,
    events,
    todayTasks,
    prayersByDate,
    prayerTimings,
    eveningReminderTime,
    reviewsByDate,
    todayKey,
    enqueueReminderAlert,
  ]);

  useEffect(() => {
    const timers = snoozeTimersRef.current;
    return () => {
      timers.forEach((tId) => window.clearTimeout(tId));
    };
  }, []);

  // Sync HTML data-theme attribute (only Pink Soft Mocha light & Plum Night dark) + native iOS StatusBar
  const resolvedTheme: ThemeMode = theme === 'plum' ? 'plum' : 'mocha';
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    initNativeIosBridge(resolvedTheme);
    syncNativeStatusBar(resolvedTheme);
  }, [resolvedTheme]);

  // Global Ctrl+K / Cmd+K Quick Add shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickAddMode('habit');
        setQuickAddOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const prayersToday = useMemo(
    () => prayersByDate[todayKey] || {},
    [prayersByDate, todayKey]
  );

  // Manual Carryover Tasks (unfinished from past dates — NEVER auto-moved!)
  const carryoverTasks = useMemo(
    () =>
      todayTasks.filter(
        (t) => !t.done && !t.archived && t.dueDate && t.dueDate < todayKey
      ),
    [todayTasks, todayKey]
  );

  // Distinct Energy-Adapted Plan (synced to Energy slider!)
  const energyPlan = useMemo(() => {
    const openToday = todayTasks.filter(
      (t) => !t.done && !t.archived && (!t.dueDate || t.dueDate === todayKey)
    );
    const prioritized = [...openToday].sort(
      (a, b) => Number(b.topThree) - Number(a.topThree)
    );
    const undoneHabits = habits.filter((h) => !h.done);
    const goalActions = goals.map((g) => getNextActionForGoal(g)).filter(Boolean);

    if (energy <= 30) {
      return {
        tier: 'GENTLE MINIMUM',
        note: 'Low battery — finish just 1 essential and rest guilt-free.',
        items: [
          ...(prioritized[0] ? [{ id: prioritized[0].id, label: prioritized[0].text, kind: 'task' as const }] : []),
          ...(undoneHabits[0] ? [{ id: undoneHabits[0].id, label: `Habit: ${undoneHabits[0].name}`, kind: 'habit' as const }] : []),
        ],
      };
    }
    if (energy <= 60) {
      return {
        tier: 'CORE ESSENTIALS',
        note: 'Focus on your top 2 priorities + 1 core habit, skip the rest.',
        items: [
          ...prioritized.slice(0, 2).map((t) => ({ id: t.id, label: t.text, kind: 'task' as const })),
          ...(undoneHabits[0] ? [{ id: undoneHabits[0].id, label: `Habit: ${undoneHabits[0].name}`, kind: 'habit' as const }] : []),
        ],
      };
    }
    if (energy <= 85) {
      return {
        tier: 'STEADY FLOW',
        note: 'Clear your today list and push 1 roadmap step forward.',
        items: [
          ...prioritized.slice(0, 3).map((t) => ({ id: t.id, label: t.text, kind: 'task' as const })),
          ...(goalActions[0]
            ? [{ id: goalActions[0].milestone.id, label: `Goal step: ${goalActions[0].milestone.text}`, kind: 'goal' as const }]
            : []),
        ],
      };
    }
    return {
      tier: 'PEAK MOMENTUM',
      note: 'Full capacity — clear priorities, advance goals, and finish every habit.',
      items: [
        ...prioritized.map((t) => ({ id: t.id, label: t.text, kind: 'task' as const })),
        ...goalActions.slice(0, 2).map((g) => ({ id: g!.milestone.id, label: `Goal: ${g!.milestone.text}`, kind: 'goal' as const })),
      ],
    };
  }, [todayTasks, habits, goals, todayKey, energy]);

  // Derive water glasses directly from the 'water' habit
  const waterHabit = habits.find((h) => h.id === 'water');
  const waterGlasses = waterHabit ? waterHabit.current : 5;

  const updateWater = (nextGlasses: number) => {
    const clamped = Math.max(0, Math.min(waterGoal + 4, nextGlasses));
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== 'water') return h;
        const wasDone = h.done;
        const nowDone = clamped >= waterGoal;
        if (!wasDone && nowDone) setXpToday((x) => x + h.xp);
        return {
          ...h,
          current: clamped,
          target: waterGoal,
          done: nowDone,
          completedDates: { ...(h.completedDates || {}), [todayKey]: nowDone },
        };
      })
    );
    if (clamped > waterGlasses) {
      setXpToday((x) => x + 5);
    }
  };

  const handleToggleHabit = useCallback(
    (id: string) => {
      setHabits((prev) =>
        prev.map((h) => {
          if (h.id !== id) return h;
          const nowDone = !h.done;
          setXpToday((x) => (nowDone ? x + h.xp : Math.max(0, x - h.xp)));
          return {
            ...h,
            done: nowDone,
            current: nowDone ? h.target : id === 'water' ? Math.max(0, h.target - 3) : 0,
            completedDates: { ...(h.completedDates || {}), [todayKey]: nowDone },
          };
        })
      );
    },
    [setHabits, setXpToday, todayKey]
  );

  const handleToggleHabitDay = (habitId: string, dateKey: string) => {
    if (dateKey === todayKey) {
      handleToggleHabit(habitId);
      return;
    }
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const nextDates = { ...(h.completedDates || {}) };
        nextDates[dateKey] = !nextDates[dateKey];
        return { ...h, completedDates: nextDates };
      })
    );
  };

  const handleAddJarNote = (jarId: string, text: string, unlockDate?: string) => {
    const tints: JarNote['paperTint'][] = ['cream', 'blush', 'lavender', 'peach', 'sage'];
    const newNote: JarNote = {
      id: `jn-${Date.now()}`,
      text,
      createdAt: formatDateFR(todayKey),
      unlockDate,
      paperTint: tints[Math.floor(Math.random() * tints.length)],
      tilt: Math.round((Math.random() - 0.5) * 18),
    };
    setJars((prev) =>
      prev.map((j) => (j.id === jarId ? { ...j, notes: [newNote, ...j.notes] } : j))
    );
    setXpToday((x) => x + 10);
  };

  const handleDeleteJarNote = (jarId: string, noteId: string) => {
    requestConfirm('Remove this note from the jar?', () => {
      setJars((prev) =>
        prev.map((j) =>
          j.id === jarId ? { ...j, notes: j.notes.filter((n) => n.id !== noteId) } : j
        )
      );
    });
  };

  const handlePlantFocusFlower = () => {
    const colors = ['#E68B9C', '#E9C265', '#9B8DD4', '#78AED4', '#E5947B', '#86B890'];
    const kinds: FocusFlower['kind'][] = ['tulip', 'daisy', 'poppy'];
    const days: FocusFlower['day'][] = ['Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    setFocusFlowers((prev) => [
      ...prev,
      {
        id: `ff-${Date.now()}`,
        day: days[prev.length % days.length],
        color: colors[prev.length % colors.length],
        kind: kinds[prev.length % kinds.length],
        xPct: Math.max(8, Math.min(92, ((prev.length * 19 + 15) % 84) + 8)),
      },
    ]);
    setXpToday((x) => x + 25);
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      userName,
      habits,
      events,
      goals,
      trips,
      jars,
      todayTasks,
      selfCare,
      prayersByDate,
      financeEntries,
      savingsJars,
      savingsGoalPct,
      books,
      notes,
      visionCards,
      wheelItems,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `softhour-backup-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || '{}'));
        if (data.userName) setUserName(data.userName);
        if (Array.isArray(data.habits)) setHabits(data.habits);
        if (Array.isArray(data.events)) setEvents(data.events);
        if (Array.isArray(data.goals)) setGoals(data.goals);
        if (Array.isArray(data.trips)) setTrips(data.trips);
        if (Array.isArray(data.jars)) setJars(data.jars);
        if (Array.isArray(data.todayTasks)) setTodayTasks(data.todayTasks);
        if (data.selfCare) setSelfCare(data.selfCare);
        if (data.prayersByDate) setPrayersByDate(data.prayersByDate);
        if (Array.isArray(data.financeEntries)) setFinanceEntries(data.financeEntries);
        if (Array.isArray(data.savingsJars)) setSavingsJars(data.savingsJars);
        if (typeof data.savingsGoalPct === 'number') setSavingsGoalPct(data.savingsGoalPct);
        if (Array.isArray(data.books)) setBooks(data.books);
        if (Array.isArray(data.notes)) setNotes(data.notes);
        if (Array.isArray(data.visionCards)) setVisionCards(data.visionCards);
        if (Array.isArray(data.wheelItems)) setWheelItems(data.wheelItems);
        setSettingsOpen(false);
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
  };

  const handleResetDemo = () => {
    requestConfirm('Reset all demo data back to the starter studio state?', () => {
      localStorage.clear();
      dbClearAll();
      setTheme('mocha');
      setAutoSky(true);
      setManualSkyMode('morning');
      setUserName('Maya');
      setWaterGoal(8);
      setPrayerCity('Tunis');
      setPrayerCountry('Tunisia');
      setPrayersByDate({ [todayKey]: { fajr: true } });
      setHabits(INITIAL_HABITS);
      setXpToday(65);
      setMood(4);
      setEnergy(78);
      setEvents(INITIAL_SCHEDULE);
      setGoals(INITIAL_GOALS);
      setTrips(INITIAL_TRIPS);
      setJars(INITIAL_JARS);
      setTodayTasks(INITIAL_TODAY_TASKS);
      setSelfCare(INITIAL_SELFCARE);
      setCustomReminders(INITIAL_CUSTOM_REMINDERS);
      setStepsToday(5172);
      setFocusFlowers(INITIAL_FOCUS_FLOWERS);
      setBooks(INITIAL_BOOKS);
      setBudgets(INITIAL_BUDGETS);
      setDailySpend(DAILY_SPEND_DEC);
      setNoSpendDays(INITIAL_NO_SPEND_DAYS);
      setSavingsJars(INITIAL_SAVINGS_JARS);
      setSavingsGoalPct(20);
      setFinanceEntries(INITIAL_FINANCE_ENTRIES);
      setWheelItems(INITIAL_CHORES);
      setVisionCards(INITIAL_VISION_CARDS);
      setNotes(INITIAL_NOTES);
      setSettingsOpen(false);
    });
  };

  const tomorrowKey = addDaysToDateKey(todayKey, 1);

  return (
    <div
      className="flex h-screen w-screen overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--ink-primary)' }}
    >
      {/* Left Collapsible Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(t) => {
          setActiveTab(t);
          if (t !== 'today') setActiveLifeArea(null);
        }}
        expanded={sidebarExpanded}
        onToggleExpand={() => setSidebarExpanded((v) => !v)}
        theme={resolvedTheme}
        onToggleTheme={() => {
          setTheme((cur) => (cur === 'plum' ? 'mocha' : 'plum'));
        }}
        onOpenQuickAdd={() => {
          setQuickAddMode('habit');
          setQuickAddOpen(true);
        }}
        onOpenReminders={() => setRemindersOpen(true)}
        reminderCount={customReminders.filter((r) => !r.done).length}
        onOpenCloudSync={() => setCloudSyncOpen(true)}
        cloudSyncStatus={cloudSyncStatus}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenCloseDay={() => setEodOpen(true)}
        activeLifeArea={activeLifeArea}
        onSelectLifeArea={(area, targetTab) => {
          setActiveLifeArea(area);
          setActiveTab(targetTab);
        }}
      />

      {/* Native iOS Mobile Top Header + Bottom Tab Bar + "More" Sheet */}
      <IosBottomNav
        activeTab={activeTab}
        onSelectTab={(t) => {
          triggerHapticTap('light');
          setActiveTab(t);
          if (t !== 'today') setActiveLifeArea(null);
        }}
        theme={resolvedTheme}
        onToggleTheme={() => {
          triggerHapticSuccess();
          setTheme((cur) => (cur === 'plum' ? 'mocha' : 'plum'));
        }}
        onOpenQuickAdd={() => {
          setQuickAddMode('habit');
          setQuickAddOpen(true);
        }}
        onOpenReminders={() => setRemindersOpen(true)}
        reminderCount={customReminders.filter((r) => !r.done).length}
        onOpenCloseDay={() => setEodOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenCloudSync={() => setCloudSyncOpen(true)}
        cloudSyncStatus={cloudSyncStatus}
      />

      {/* Main Scrollable Canvas */}
      <main
        ref={mainScrollRef}
        className="flex-1 h-full overflow-y-auto px-3.5 sm:px-6 md:px-7 pt-[68px] md:pt-5 pb-28 md:pb-5"
      >
        <div className="max-w-[1260px] mx-auto pb-24">
          {activeTab === 'today' && (
            <div className="space-y-4">
              {/* Automated Time-of-Day Illustrated Meadow Banner */}
              <HeroMeadow
                userName={userName}
                skyMode={activeSkyMode}
                autoSky={autoSky}
                onToggleAutoSky={setAutoSky}
                onChangeSkyMode={setManualSkyMode}
                habits={habits}
                streakDays={47}
                xpToday={xpToday}
              />

              {/* Energy-Adapted Plan Banner + Manual Carryover Strip */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div
                  className="soft-card p-4 lg:col-span-7 flex flex-col justify-between gap-2.5"
                  style={{ backgroundColor: 'rgba(111, 155, 120, 0.1)', borderColor: 'rgba(111, 155, 120, 0.35)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-sage)' }}>
                        <Zap size={12} fill="currentColor" /> {energy}% Energy · {energyPlan.tier}
                      </span>
                      <p className="text-[11.5px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                        {energyPlan.note}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {energyPlan.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.kind === 'task') {
                            setTodayTasks((prev) =>
                              prev.map((t) => (t.id === item.id ? { ...t, done: !t.done } : t))
                            );
                          } else if (item.kind === 'habit') {
                            handleToggleHabit(item.id);
                          } else {
                            setActiveTab('goals');
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold transition-transform hover:scale-[1.02] cursor-pointer"
                        style={{ backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)', border: '1px solid var(--border-subtle)' }}
                      >
                        <Check size={11} style={{ color: 'var(--accent-sage)' }} />
                        <span className="truncate max-w-[220px]">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Manual Carryover Card (Choose which past tasks to move to Today!) */}
                <div className="soft-card p-4 lg:col-span-5 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-rose)' }}>
                      <CornerUpRight size={12} /> Carryover ({carryoverTasks.length})
                    </span>
                    <span className="text-[10.5px]" style={{ color: 'var(--ink-muted)' }}>
                      Manual choice only
                    </span>
                  </div>
                  {carryoverTasks.length === 0 ? (
                    <p className="text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
                      No unfinished tasks left over from previous days.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {carryoverTasks.slice(0, 3).map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-[12px]"
                          style={{ backgroundColor: 'var(--bg-card-soft)' }}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium" style={{ color: 'var(--ink-primary)' }}>{t.text}</div>
                            {t.dueDate && (
                              <div className="text-[10px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                                From {formatDateFR(t.dueDate)}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setTodayTasks((prev) =>
                                  prev.map((item) =>
                                    item.id === t.id ? { ...item, dueDate: todayKey } : item
                                  )
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold text-white cursor-pointer"
                              style={{ backgroundColor: 'var(--accent-rose)' }}
                            >
                              Move to Today <ArrowRight size={10} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm(`Delete carryover task "${t.text}"?`, () =>
                                  setTodayTasks((prev) => prev.filter((item) => item.id !== t.id))
                                )
                              }
                              aria-label={`Delete ${t.text}`}
                              className="p-1 hover:text-red-500 cursor-pointer"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Top Main Grid: Realistic Water (Left 6 cols) + Mood & Energy (Right 6 cols) */}
              {/* Habits live on their own dedicated Habits page, while blooming flowers stay on HeroMeadow above! */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-6 flex flex-col">
                  <WaterWidget
                    glasses={waterGlasses}
                    goal={waterGoal}
                    onPour={() => updateWater(waterGlasses + 1)}
                    onRemove={() => updateWater(waterGlasses - 1)}
                    onReset={() => updateWater(0)}
                  />
                </div>

                <div className="lg:col-span-6 flex flex-col">
                  <MoodWidget
                    mood={mood}
                    energy={energy}
                    onChangeMood={setMood}
                    onChangeEnergy={setEnergy}
                  />
                </div>
              </div>

              {/* Lower Today Dashboard Widgets */}
              <TodayLowerWidgets
                events={events}
                books={books}
                goals={goals}
                tasks={todayTasks}
                todayKey={todayKey}
                onAddTask={(text, topThree) =>
                  setTodayTasks((prev) => [
                    ...prev,
                    { id: `tt-${Date.now()}`, text, done: false, topThree, dueDate: todayKey },
                  ])
                }
                onToggleTask={(id) =>
                  setTodayTasks((prev) =>
                    prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
                  )
                }
                onToggleTaskStar={(id) =>
                  setTodayTasks((prev) =>
                    prev.map((t) => (t.id === id ? { ...t, topThree: !t.topThree } : t))
                  )
                }
                onDeleteTask={(id) =>
                  requestConfirm('Delete this task permanently?', () =>
                    setTodayTasks((prev) => prev.filter((t) => t.id !== id))
                  )
                }
                onArchiveDoneTasks={() =>
                  setTodayTasks((prev) =>
                    prev.map((t) =>
                      t.done && (!t.dueDate || t.dueDate === todayKey) ? { ...t, archived: true } : t
                    )
                  )
                }
                stepsToday={stepsToday}
                weeklySteps={weeklySteps}
                onLogWalk={(delta) => {
                  setStepsToday((s) => Math.max(0, s + delta));
                  if (delta > 0) setXpToday((x) => x + 15);
                }}
                onSetSteps={(nextSteps) => {
                  setStepsToday(Math.max(0, nextSteps));
                }}
                xpToday={xpToday}
                streakDays={47}
                theme={theme === 'plum' ? 'plum' : 'mocha'}
                skyMode={activeSkyMode}
                onNavigate={setActiveTab}
                onOpenQuickAdd={() => {
                  setQuickAddMode('event');
                  setQuickAddOpen(true);
                }}
              />
            </div>
          )}

          {activeTab === 'habits' && (
            <HabitsView
              todayKey={todayKey}
              habits={habits}
              theme={resolvedTheme}
              activeLifeArea={activeLifeArea}
              onSelectLifeArea={setActiveLifeArea}
              onToggleHabit={handleToggleHabit}
              onToggleHabitDay={handleToggleHabitDay}
              onOpenAddHabit={() => {
                setQuickAddMode('habit');
                setQuickAddOpen(true);
              }}
              onAddQuickHabit={(name) =>
                setHabits((prev) => [
                  ...prev,
                  {
                    id: `h-${Date.now()}`,
                    name,
                    current: 0,
                    target: 1,
                    unit: '',
                    done: false,
                    streak: '1',
                    colorKey: 'sage',
                    flowerType: 'daisy',
                    iconName: 'sprout',
                    xp: 15,
                    lifeArea: 'Home & Peace',
                    weeklyPct: 50,
                    completedDates: {},
                  },
                ])
              }
              onDeleteHabit={(id) =>
                requestConfirm('Delete this habit?', () =>
                  setHabits((prev) => prev.filter((h) => h.id !== id))
                )
              }
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              events={events}
              onAddEvent={(ev) =>
                setEvents((prev) => [...prev, { ...ev, id: `ev-${Date.now()}` }])
              }
              onUpdateEvent={(id, patch) =>
                setEvents((prev) =>
                  prev.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev))
                )
              }
              onDeleteEvent={(id) =>
                requestConfirm('Delete this scheduled event?', () =>
                  setEvents((prev) => prev.filter((ev) => ev.id !== id))
                )
              }
            />
          )}

          {activeTab === 'jars' && (
            <JarsView
              jars={jars}
              onCreateJar={(jar) => {
                const created: MemoryJar = {
                  ...jar,
                  id: `jar-${Date.now()}`,
                  baseCountOffset: 0,
                  notes: [],
                };
                setJars((prev) => [...prev, created]);
              }}
              onAddNote={handleAddJarNote}
              onDeleteNote={handleDeleteJarNote}
              onDeleteJar={(jarId) =>
                requestConfirm('Delete this custom jar and all notes inside it?', () =>
                  setJars((prev) => prev.filter((j) => j.id !== jarId))
                )
              }
            />
          )}

          {activeTab === 'prayers' && (
            <PrayersView
              todayKey={todayKey}
              prayerCity={prayerCity}
              prayerCountry={prayerCountry}
              prayersToday={prayersToday}
              prayersByDate={prayersByDate}
              prayerTimings={prayerTimings}
              onOpenScanner={(pid) => setPrayerScannerTarget(pid)}
            />
          )}

          {activeTab === 'selfcare' && (
            <SelfCareView
              todayKey={todayKey}
              selfCare={selfCare}
              onToggleDailyStep={(stepId) =>
                setSelfCare((prev) => {
                  const dayMap = { ...(prev.checkedByDate[todayKey] || {}) };
                  dayMap[stepId] = !dayMap[stepId];
                  return {
                    ...prev,
                    checkedByDate: { ...prev.checkedByDate, [todayKey]: dayMap },
                  };
                })
              }
              onAddDailyStep={(label, period) =>
                setSelfCare((prev) => ({
                  ...prev,
                  dailyRoutine: [...prev.dailyRoutine, { id: `sc-${Date.now()}`, label, period }],
                }))
              }
              onDeleteDailyStep={(stepId) =>
                requestConfirm('Remove this skincare step?', () =>
                  setSelfCare((prev) => ({
                    ...prev,
                    dailyRoutine: prev.dailyRoutine.filter((s) => s.id !== stepId),
                  }))
                )
              }
              onToggleWeeklyTask={(taskId) => {
                const wk = getWeekStartKey(todayKey);
                setSelfCare((prev) => {
                  const wkMap = { ...(prev.weeklyCheckedByWeek[wk] || {}) };
                  wkMap[taskId] = !wkMap[taskId];
                  return {
                    ...prev,
                    weeklyCheckedByWeek: { ...prev.weeklyCheckedByWeek, [wk]: wkMap },
                  };
                });
              }}
              onAddWeeklyTask={(day, label) =>
                setSelfCare((prev) => ({
                  ...prev,
                  weeklyTasks: {
                    ...prev.weeklyTasks,
                    [day]: [...(prev.weeklyTasks[day] || []), { id: `wt-${Date.now()}`, label }],
                  },
                }))
              }
              onDeleteWeeklyTask={(day, taskId) =>
                requestConfirm('Remove this weekly self-care task?', () =>
                  setSelfCare((prev) => ({
                    ...prev,
                    weeklyTasks: {
                      ...prev.weeklyTasks,
                      [day]: (prev.weeklyTasks[day] || []).filter((t) => t.id !== taskId),
                    },
                  }))
                )
              }
            />
          )}

          {activeTab === 'goals' && (
            <GoalsView
              goals={goals}
              trips={trips}
              onToggleMilestone={(goalId, milestoneId) =>
                setGoals((prev) =>
                  prev.map((g) => {
                    if (g.id !== goalId || !g.milestones) return g;
                    const nextM = g.milestones.map((m) =>
                      m.id === milestoneId ? { ...m, done: !m.done } : m
                    );
                    const tree = computeGoalTreeProgress(nextM);
                    return {
                      ...g,
                      milestones: nextM,
                      current: tree.doneLeaves,
                      target: Math.max(1, tree.totalLeaves),
                    };
                  })
                )
              }
              onAddMilestone={(goalId, text, parentId = null) =>
                setGoals((prev) =>
                  prev.map((g) => {
                    if (g.id !== goalId) return g;
                    const nextM = [
                      ...(g.milestones || []),
                      {
                        id: `m-${Date.now()}`,
                        parentId,
                        text,
                        done: false,
                        position: (g.milestones || []).length,
                      },
                    ];
                    const tree = computeGoalTreeProgress(nextM);
                    return {
                      ...g,
                      milestones: nextM,
                      current: tree.doneLeaves,
                      target: Math.max(1, tree.totalLeaves),
                    };
                  })
                )
              }
              onDeleteMilestone={(goalId, milestoneId) =>
                requestConfirm('Delete this goal task and its sub-tasks?', () =>
                  setGoals((prev) =>
                    prev.map((g) => {
                      if (g.id !== goalId || !g.milestones) return g;
                      // Collect target node + all descendants
                      const toRemove = new Set<string>([milestoneId]);
                      let added = true;
                      while (added) {
                        added = false;
                        for (const item of g.milestones) {
                          if (item.parentId && toRemove.has(item.parentId) && !toRemove.has(item.id)) {
                            toRemove.add(item.id);
                            added = true;
                          }
                        }
                      }
                      const nextM = g.milestones.filter((m) => !toRemove.has(m.id));
                      const tree = computeGoalTreeProgress(nextM);
                      return {
                        ...g,
                        milestones: nextM,
                        current: tree.doneLeaves,
                        target: Math.max(1, tree.totalLeaves),
                      };
                    })
                  )
                )
              }
              onOpenAddGoal={() => {
                setQuickAddMode('goal');
                setQuickAddOpen(true);
              }}
              onTogglePackingItem={(tripId, itemId) =>
                setTrips((prev) =>
                  prev.map((t) =>
                    t.id === tripId
                      ? {
                          ...t,
                          packing: t.packing.map((p) =>
                            p.id === itemId ? { ...p, done: !p.done } : p
                          ),
                        }
                      : t
                  )
                )
              }
              onAddPackingItem={(tripId, text) =>
                setTrips((prev) =>
                  prev.map((t) =>
                    t.id === tripId
                      ? {
                          ...t,
                          packing: [...t.packing, { id: `pk-${Date.now()}`, text, done: false }],
                        }
                      : t
                  )
                )
              }
              onAddTrip={(trip) =>
                setTrips((prev) => [...prev, { ...trip, id: `trip-${Date.now()}` }])
              }
            />
          )}

          {activeTab === 'library' && (
            <LibraryView
              books={books}
              focusFlowers={focusFlowers}
              wheelItems={wheelItems}
              onAdvancePage={(id, delta) =>
                setBooks((prev) =>
                  prev.map((b) => {
                    if (b.id !== id) return b;
                    const nextP = Math.min(b.totalPages, (b.currentPage || 0) + delta);
                    return {
                      ...b,
                      currentPage: nextP,
                      status: nextP >= b.totalPages ? 'finished' : b.status,
                    };
                  })
                )
              }
              onAddBook={(book) =>
                setBooks((prev) => [...prev, { ...book, id: `b-${Date.now()}` }])
              }
              onUpdateBook={(id, patch) =>
                setBooks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)))
              }
              onDeleteBook={(id) =>
                requestConfirm('Remove this book from your Hobbies shelf?', () =>
                  setBooks((prev) => prev.filter((b) => b.id !== id))
                )
              }
              onPlantFlower={handlePlantFocusFlower}
              onAddWheelItem={(label) => {
                const palette = ['#C96A7A', '#78A5CC', '#E39D84', '#9E8EC9', '#7BB08B', '#E2BD6B'];
                setWheelItems((prev) => [
                  ...prev,
                  {
                    id: `hb-${Date.now()}`,
                    label,
                    color: palette[prev.length % palette.length],
                  },
                ]);
              }}
              onDeleteWheelItem={(id) =>
                requestConfirm('Remove this activity from the hobby wheel?', () =>
                  setWheelItems((prev) => prev.filter((item) => item.id !== id))
                )
              }
            />
          )}

          {activeTab === 'money' && (
            <MoneyView
              budgets={budgets}
              dailySpend={dailySpend}
              noSpendDays={noSpendDays}
              savingsJars={savingsJars}
              savingsGoalPct={savingsGoalPct}
              financeEntries={financeEntries}
              onChangeSavingsGoalPct={setSavingsGoalPct}
              onToggleNoSpendDay={(day) =>
                setNoSpendDays((prev) =>
                  prev.includes(day)
                    ? prev.filter((d) => d !== day)
                    : [...prev, day].sort((a, b) => a - b)
                )
              }
              onLogExpense={(catId, amount) => {
                setBudgets((prev) =>
                  prev.map((b) =>
                    b.id === catId ? { ...b, spent: Number((b.spent + amount).toFixed(2)) } : b
                  )
                );
                setDailySpend((prev) => {
                  const next = [...prev];
                  next[25] = Number(((next[25] || 0) + amount).toFixed(2));
                  return next;
                });
              }}
              onAddFinanceEntry={(entry) =>
                setFinanceEntries((prev) => [{ ...entry, id: `fe-${Date.now()}` }, ...prev])
              }
              onDeleteFinanceEntry={(id) =>
                requestConfirm('Delete this financial transaction?', () =>
                  setFinanceEntries((prev) => prev.filter((e) => e.id !== id))
                )
              }
              onDepositToJar={(jarId, amount, source) => {
                const targetJar = savingsJars.find((j) => j.id === jarId);
                if (!targetJar || amount <= 0) return;
                const willComplete =
                  targetJar.saved < targetJar.target && targetJar.saved + amount >= targetJar.target;
                setSavingsJars((prev) =>
                  prev.map((j) =>
                    j.id === jarId
                      ? { ...j, saved: Number((j.saved + amount).toFixed(2)) }
                      : j
                  )
                );
                setFinanceEntries((prev) => [
                  {
                    id: `fe-${Date.now()}`,
                    type: 'savings',
                    label: `${targetJar.name} Deposit`,
                    amount,
                    category: 'Savings',
                    source,
                    jarId,
                    date: todayKey,
                  },
                  ...prev,
                ]);
                setXpToday((x) => x + (willComplete ? 50 : 15));
              }}
              onCreateSavingsJar={(jar) =>
                setSavingsJars((prev) => [...prev, { ...jar, id: `sav-${Date.now()}` }])
              }
              onUpdateSavingsJar={(id, patch) =>
                setSavingsJars((prev) =>
                  prev.map((j) => (j.id === id ? { ...j, ...patch } : j))
                )
              }
              onDeleteSavingsJar={(id) =>
                requestConfirm('Delete this savings goal jar?', () =>
                  setSavingsJars((prev) => prev.filter((j) => j.id !== id))
                )
              }
            />
          )}

          {activeTab === 'vision' && (
            <VisionBoardView
              cards={visionCards}
              onAddCard={(card) =>
                setVisionCards((prev) => [...prev, { ...card, id: `v-${Date.now()}` }])
              }
              onUpdateCard={(id, patch) =>
                setVisionCards((prev) =>
                  prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
                )
              }
              onDeleteCard={(id) =>
                requestConfirm('Remove this card from your Vision Board?', () =>
                  setVisionCards((prev) => prev.filter((c) => c.id !== id))
                )
              }
            />
          )}

          {activeTab === 'notes' && (
            <NotesView
              notes={notes}
              onSaveNote={(updated) =>
                setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)))
              }
              onCreateNote={(note) =>
                setNotes((prev) => [{ ...note, id: `n-${Date.now()}` }, ...prev])
              }
              onDeleteNote={(id) =>
                requestConfirm('Delete this notebook page permanently?', () =>
                  setNotes((prev) => prev.filter((n) => n.id !== id))
                )
              }
            />
          )}

          {activeTab === 'reset' && (
            <SundayResetView habits={habits} onNavigate={setActiveTab} />
          )}

          {activeTab === 'day-closed' && (
            <DayClosedView
              userName={userName}
              todayKey={todayKey}
              doneTasks={
                todayTasks.filter((t) => t.done && (!t.dueDate || t.dueDate <= todayKey)).length
              }
              doneHabits={habits.filter((h) => h.done).length}
              totalHabits={habits.length}
              donePrayers={DEFAULT_PRAYERS.filter((p) => prayersToday[p.id]).length}
              review={reviewsByDate[todayKey] || null}
              onReturnToday={() => setActiveTab('today')}
            />
          )}
        </div>
      </main>

      {/* REAL 3D SOFT-VINYL PLUSH PET MOCHI CAT COMPANION */}
      <MochiCatCompanion
        todayKey={todayKey}
        customReminders={customReminders}
        prayersToday={prayersToday}
        prayerTimings={prayerTimings}
        events={events}
        tasks={todayTasks}
        habits={habits}
        onAddCustomReminder={(text, time) =>
          setCustomReminders((prev) => [
            ...prev,
            { id: `cr-${Date.now()}`, text, time, date: todayKey, done: false },
          ])
        }
        onDismissCustomReminder={(id) =>
          setCustomReminders((prev) => prev.map((r) => (r.id === id ? { ...r, done: true } : r)))
        }
        onToggleTask={(id) =>
          setTodayTasks((prev) =>
            prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
          )
        }
        onToggleHabit={handleToggleHabit}
        onNavigateTab={setActiveTab}
      />

      {/* Right-Edge TODAY / TOMORROW Protruding Paper Bookmark Drawer */}
      <QuickEdgeDock
        todayKey={todayKey}
        tasks={todayTasks}
        onAddTask={(text, dueDate, topThree = false) =>
          setTodayTasks((prev) => [
            ...prev,
            { id: `tt-${Date.now()}`, text, done: false, topThree, dueDate },
          ])
        }
        onToggleTask={(id) =>
          setTodayTasks((prev) =>
            prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
          )
        }
        onMoveTaskDate={(id, targetDate) =>
          setTodayTasks((prev) =>
            prev.map((t) => (t.id === id ? { ...t, dueDate: targetDate } : t))
          )
        }
        onDeleteTask={(id) =>
          requestConfirm('Delete this task?', () =>
            setTodayTasks((prev) => prev.filter((t) => t.id !== id))
          )
        }
      />

      {/* Offline Prayer Mat Computer Vision Scanner Modal */}
      <PrayerMatModal
        prayerId={prayerScannerTarget}
        carpetSignature={carpetSignature}
        onSaveSignature={setCarpetSignature}
        onValidated={(pid) => {
          setPrayersByDate((prev) => ({
            ...prev,
            [todayKey]: { ...(prev[todayKey] || {}), [pid]: true },
          }));
          setXpToday((x) => x + 20);
          setPrayerScannerTarget(null);
        }}
        onClose={() => setPrayerScannerTarget(null)}
      />

      {/* End-of-Day Close Loop Modal -> Celebratory Reward View */}
      <EndOfDayModal
        open={eodOpen}
        todayKey={todayKey}
        tasks={todayTasks}
        habits={habits}
        prayersToday={prayersToday}
        mood={mood}
        onToggleTask={(id) =>
          setTodayTasks((prev) =>
            prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
          )
        }
        onMoveTaskToTomorrow={(id) =>
          setTodayTasks((prev) =>
            prev.map((t) => (t.id === id ? { ...t, dueDate: tomorrowKey } : t))
          )
        }
        onRolloverAllOpenToTomorrow={() =>
          setTodayTasks((prev) =>
            prev.map((t) =>
              !t.done && !t.archived && (!t.dueDate || t.dueDate <= todayKey)
                ? { ...t, dueDate: tomorrowKey }
                : t
            )
          )
        }
        onToggleHabit={handleToggleHabit}
        onFinishCloseDay={(review) => {
          setReviewsByDate((prev) => ({ ...prev, [todayKey]: review }));
          if (review.tomorrowPriority) {
            setTodayTasks((prev) => [
              ...prev,
              {
                id: `tt-${Date.now()}`,
                text: review.tomorrowPriority,
                done: false,
                topThree: true,
                dueDate: tomorrowKey,
              },
            ]);
          }
          setEodOpen(false);
          setActiveTab('day-closed');
        }}
        onClose={() => setEodOpen(false)}
      />

      {/* Multi-Source Live Reminder Popup Modal (with Chime, Snooze & Quick Action) */}
      <ActivityReminderModal
        alerts={reminderAlerts}
        onDismiss={(id) => setReminderAlerts((prev) => prev.filter((a) => a.id !== id))}
        onSnooze={(alert, mins) => {
          setReminderAlerts((prev) => prev.filter((a) => a.id !== alert.id));
          const timerId = window.setTimeout(() => {
            enqueueReminderAlert({
              ...alert,
              id: `snooze-${alert.id}-${Date.now()}`,
              badgeText: `SNOOZED ${mins}M · DUE NOW`,
            });
          }, mins * 60 * 1000);
          snoozeTimersRef.current.push(timerId);
        }}
        onPrimaryAction={(alert) => {
          setReminderAlerts((prev) => prev.filter((a) => a.id !== alert.id));
          if (alert.kind === 'custom' && alert.sourceId) {
            setCustomReminders((prev) =>
              prev.map((r) => (r.id === alert.sourceId ? { ...r, done: true } : r))
            );
          } else if (alert.kind === 'task' && alert.sourceId) {
            setTodayTasks((prev) =>
              prev.map((t) => (t.id === alert.sourceId ? { ...t, done: true } : t))
            );
          } else if (alert.kind === 'event') {
            setActiveTab('calendar');
          } else if (alert.kind === 'prayer') {
            setActiveTab('prayers');
          } else if (alert.kind === 'closeday') {
            setEodOpen(true);
          }
        }}
      />

      {/* Reminders & Popups Center Modal */}
      <RemindersCenterModal
        open={remindersOpen}
        todayKey={todayKey}
        customReminders={customReminders}
        events={events}
        tasks={todayTasks}
        prayersToday={prayersToday}
        prayerTimings={prayerTimings}
        reminderSound={reminderSound}
        eveningReminderTime={eveningReminderTime}
        onToggleReminderSound={setReminderSound}
        onChangeEveningReminderTime={setEveningReminderTime}
        onAddReminder={(text, time, date) =>
          setCustomReminders((prev) => [
            { id: `cr-${Date.now()}`, text, time, date: date || todayKey, done: false },
            ...prev,
          ])
        }
        onToggleReminderDone={(id) =>
          setCustomReminders((prev) =>
            prev.map((r) => (r.id === id ? { ...r, done: !r.done } : r))
          )
        }
        onDeleteReminder={(id) =>
          requestConfirm('Delete this reminder?', () =>
            setCustomReminders((prev) => prev.filter((r) => r.id !== id))
          )
        }
        onTriggerTestPopup={(alert) => enqueueReminderAlert(alert)}
        onClose={() => setRemindersOpen(false)}
      />

      {/* In-App Delete Confirmation Modal */}
      <ConfirmModal
        message={confirmState?.message || null}
        onConfirm={() => {
          confirmState?.action();
          setConfirmState(null);
        }}
        onCancel={() => setConfirmState(null)}
      />

      {/* Quick Add Modal (Ctrl/Cmd+K) */}
      <QuickAddModal
        open={quickAddOpen}
        initialMode={quickAddMode}
        onClose={() => setQuickAddOpen(false)}
        onAddHabit={(name, target, unit, colorKey) =>
          setHabits((prev) => [
            ...prev,
            {
              id: `h-${Date.now()}`,
              name,
              current: 0,
              target,
              unit,
              done: false,
              streak: '1',
              colorKey,
              flowerType: 'daisy',
              iconName: 'sprout',
              xp: 15,
              lifeArea: 'Health & Body',
              weeklyPct: 50,
              completedDates: {},
            },
          ])
        }
        onAddEvent={(title, dayIndex, startHour, durationHours) => {
          setEvents((prev) => [
            ...prev,
            {
              id: `ev-${Date.now()}`,
              title,
              dayIndex,
              startHour,
              durationHours,
              timeLabel: formatHour(startHour),
              color: 'rose',
            },
          ]);
        }}
        onAddGoal={(title, target, unit) =>
          setGoals((prev) => [
            ...prev,
            {
              id: `g-${Date.now()}`,
              title,
              subtitle: 'Added from Quick add.',
              category: 'Personal',
              deadline: 'Dec 2027',
              createdAt: todayKey,
              current: 0,
              target,
              unit,
              color: '#C96A7A',
              milestones: [],
            },
          ])
        }
        onAddNote={(title, content) =>
          setNotes((prev) => [
            {
              id: `n-${Date.now()}`,
              title,
              category: 'Notes',
              updatedAt: 'Just now',
              content,
              sheets: [content.replace(/\n/g, '<br/>')],
              font: 'serif',
            },
            ...prev,
          ])
        }
        onPourWater={() => updateWater(waterGlasses + 1)}
      />

      {/* Cloud Sync Modal (Supabase Magic Link & Real-Time PC <-> iPhone Sync) */}
      <CloudSyncModal
        open={cloudSyncOpen}
        status={cloudSyncStatus}
        onClose={() => setCloudSyncOpen(false)}
      />

      {/* Settings Modal (Light / Dark Mode) */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        userName={userName}
        onChangeName={setUserName}
        theme={resolvedTheme}
        onChangeTheme={setTheme}
        autoSky={autoSky}
        onToggleAutoSky={setAutoSky}
        waterGoal={waterGoal}
        onChangeWaterGoal={(g) => {
          setWaterGoal(g);
          setHabits((prev) =>
            prev.map((h) => (h.id === 'water' ? { ...h, target: g, done: h.current >= g } : h))
          );
        }}
        prayerCity={prayerCity}
        prayerCountry={prayerCountry}
        onChangePrayerLocation={(city, country) => {
          setPrayerCity(city);
          setPrayerCountry(country);
        }}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onResetAll={handleResetDemo}
      />
    </div>
  );
}

export default App;
