import type { Goal, GoalMilestone, PrayerId, PrayerTimings } from '../types';

// --- FRENCH DATE HELPERS (dd/mm/yyyy) ---
export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const d = new Date(`${dateKey}T12:00:00`);
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getWeekStartKey(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00`);
  const dow = d.getDay();
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  return addDaysToDateKey(dateKey, mondayOffset);
}

export function formatDateFR(dateKey: string): string {
  if (!dateKey || typeof dateKey !== 'string') return '';
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

// --- PRAYERS & LIVE ALADHAN TIMINGS ---
export const DEFAULT_PRAYERS: { id: PrayerId; name: string; arabic: string }[] = [
  { id: 'fajr', name: 'Fajr', arabic: 'الفجر' },
  { id: 'dhuhr', name: 'Dhuhr', arabic: 'الظهر' },
  { id: 'asr', name: 'Asr', arabic: 'العصر' },
  { id: 'maghrib', name: 'Maghrib', arabic: 'المغرب' },
  { id: 'isha', name: 'Isha', arabic: 'العشاء' },
];

export const FALLBACK_PRAYER_TIMINGS: Record<PrayerId, string> = {
  fajr: '05:42',
  dhuhr: '12:24',
  asr: '15:02',
  maghrib: '17:20',
  isha: '18:52',
};

export async function fetchPrayerTimesByCity(
  city = 'Tunis',
  country = 'Tunisia'
): Promise<PrayerTimings> {
  const c = encodeURIComponent(city.trim() || 'Tunis');
  const co = encodeURIComponent(country.trim() || 'Tunisia');
  const res = await fetch(
    `https://api.aladhan.com/v1/timingsByCity?city=${c}&country=${co}&method=3`
  );
  if (!res.ok) throw new Error(`AlAdhan HTTP ${res.status}`);
  const data = await res.json();
  const t = data?.data?.timings;
  if (!t) throw new Error('Timings unavailable');
  return {
    fajr: t.Fajr,
    dhuhr: t.Dhuhr,
    asr: t.Asr,
    maghrib: t.Maghrib,
    isha: t.Isha,
  };
}

export function parsePrayerTimeToMinutes(timeStr?: string | null): number | null {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const match = timeStr.match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function evaluatePrayerStatus(
  prayerId: PrayerId,
  prayersToday: Partial<Record<PrayerId, boolean>> | undefined,
  timings: PrayerTimings | null,
  nowDate = new Date()
): {
  status: 'done' | 'syncing' | 'upcoming' | 'due' | 'missed';
  canValidate: boolean;
  label: string;
  timeStr: string | null;
} {
  const raw = timings?.[prayerId] ?? FALLBACK_PRAYER_TIMINGS[prayerId];
  const timeStr = raw ? String(raw).replace(/\s*\([^)]*\)/, '') : null;

  if (prayersToday?.[prayerId]) {
    return { status: 'done', canValidate: false, label: 'Validated', timeStr };
  }

  const startMin = parsePrayerTimeToMinutes(timeStr);
  if (startMin === null) {
    return { status: 'syncing', canValidate: false, label: 'Syncing...', timeStr: null };
  }

  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
  if (nowMin < startMin) {
    return { status: 'upcoming', canValidate: false, label: 'Locked', timeStr };
  }

  const order = DEFAULT_PRAYERS.map((p) => p.id);
  const idx = order.indexOf(prayerId);
  const nextId = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
  const nextRaw = nextId ? timings?.[nextId] ?? FALLBACK_PRAYER_TIMINGS[nextId] : null;
  const nextMin = nextRaw ? parsePrayerTimeToMinutes(nextRaw) : 24 * 60;

  if (nextMin !== null && nowMin >= nextMin) {
    return { status: 'missed', canValidate: true, label: 'Missed · Scan Mat', timeStr };
  }

  return { status: 'due', canValidate: true, label: 'Scan Mat', timeStr };
}

// --- OFFLINE PRAYER MAT COMPUTER VISION (48-bin RGB Histogram + Cosine Similarity) ---
export function computeImageSignature(canvas: HTMLCanvasElement): number[] {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return new Array(48).fill(0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const bins = new Array(48).fill(0);
  let count = 0;
  for (let i = 0; i < data.length; i += 16) {
    bins[Math.min(15, data[i] >> 4)]++;
    bins[16 + Math.min(15, data[i + 1] >> 4)]++;
    bins[32 + Math.min(15, data[i + 2] >> 4)]++;
    count++;
  }
  if (count === 0) return bins;
  return bins.map((v) => Number((v / count).toFixed(4)));
}

export function compareCarpetSignatures(sigA: number[] | null, sigB: number[] | null): number {
  if (!Array.isArray(sigA) || !Array.isArray(sigB) || sigA.length !== sigB.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < sigA.length; i++) {
    dot += sigA[i] * sigB[i];
    magA += sigA[i] * sigA[i];
    magB += sigB[i] * sigB[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return Math.round((dot / (Math.sqrt(magA) * Math.sqrt(magB))) * 100);
}

// --- RECURSIVE GOAL ROADMAP TREE ---
export interface MilestoneNode extends GoalMilestone {
  children: MilestoneNode[];
}

export function buildMilestoneTree(flatMilestones: GoalMilestone[] = []): MilestoneNode[] {
  const map = new Map<string, MilestoneNode>();
  const sorted = flatMilestones.slice().sort((a, b) => (a.position || 0) - (b.position || 0));

  sorted.forEach((m) => {
    map.set(m.id, { ...m, children: [] });
  });

  const roots: MilestoneNode[] = [];
  sorted.forEach((m) => {
    const node = map.get(m.id)!;
    if (m.parentId && map.has(m.parentId)) {
      map.get(m.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

export function computeNodeStats(node: MilestoneNode): {
  total: number;
  done: number;
  isDone: boolean;
  pct: number;
} {
  if (!node.children || node.children.length === 0) {
    const isDone = Boolean(node.done);
    return { total: 1, done: isDone ? 1 : 0, isDone, pct: isDone ? 100 : 0 };
  }
  let total = 0;
  let done = 0;
  node.children.forEach((child) => {
    const s = computeNodeStats(child);
    total += s.total;
    done += s.done;
  });
  return {
    total,
    done,
    isDone: total > 0 && done === total,
    pct: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}

export function computeGoalTreeProgress(flatMilestones: GoalMilestone[] = []) {
  const roots = buildMilestoneTree(flatMilestones);
  if (roots.length === 0) {
    return { roots, totalLeaves: 0, doneLeaves: 0, pct: 0, isAllDone: false };
  }
  let totalLeaves = 0;
  let doneLeaves = 0;
  roots.forEach((r) => {
    const s = computeNodeStats(r);
    totalLeaves += s.total;
    doneLeaves += s.done;
  });
  return {
    roots,
    totalLeaves,
    doneLeaves,
    pct: totalLeaves > 0 ? Math.round((doneLeaves / totalLeaves) * 100) : 0,
    isAllDone: totalLeaves > 0 && doneLeaves === totalLeaves,
  };
}

export function getNextActionForGoal(goal: Goal) {
  const { roots, totalLeaves, doneLeaves, pct, isAllDone } = computeGoalTreeProgress(
    goal.milestones || []
  );
  if (totalLeaves === 0 || isAllDone) return null;

  function findFirstLeaf(
    nodes: MilestoneNode[],
    ancestors: string[] = []
  ): { goal: Goal; milestone: MilestoneNode; breadcrumb: string; remainingLeaves: number; pct: number } | null {
    for (const node of nodes) {
      if (!node.children || node.children.length === 0) {
        if (!node.done) {
          return {
            goal,
            milestone: node,
            breadcrumb: ancestors.join(' › '),
            remainingLeaves: totalLeaves - doneLeaves,
            pct,
          };
        }
      } else {
        const found = findFirstLeaf(node.children, [...ancestors, node.text]);
        if (found) return found;
      }
    }
    return null;
  }

  return findFirstLeaf(roots);
}
