export type TabId =
  | 'today'
  | 'habits'
  | 'calendar'
  | 'jars'
  | 'prayers'
  | 'selfcare'
  | 'goals'
  | 'library'
  | 'money'
  | 'vision'
  | 'notes'
  | 'reset'
  | 'day-closed';

export type SkyMode = 'morning' | 'afternoon' | 'sunset' | 'night';

export type ThemeMode = 'mocha' | 'plum';

export type MoodLevel = 0 | 1 | 2 | 3 | 4; // Rough, Low, Okay, Good, Great

export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PrayerTimings = Partial<Record<PrayerId, string>>;

export interface Habit {
  id: string;
  name: string;
  current: number;
  target: number;
  unit: string;
  done: boolean;
  streak: string;
  time?: string;
  duration?: number;
  completedDates?: Record<string, boolean>;
  colorKey:
    | 'blue'
    | 'peach'
    | 'lavender'
    | 'sage'
    | 'sand'
    | 'periwinkle'
    | 'blush'
    | 'lilac'
    | 'mint'
    | 'pink'
    | 'butter'
    | 'teal'
    | 'apricot'
    | 'stone';
  flowerType:
    | 'daisy'
    | 'tulip'
    | 'lavender'
    | 'poppy'
    | 'buttercup'
    | 'bell'
    | 'sunflower'
    | 'clover';
  iconName: string;
  xp: number;
  lifeArea: string;
  weeklyPct: number;
}

export interface ScheduleEvent {
  id: string;
  title: string;
  dayIndex: number; // 0 = Mon ... 6 = Sun
  startHour: number; // 0 .. 23.75
  durationHours: number; // 0.25 .. 16
  timeLabel: string;
  color: 'mocha' | 'slate' | 'rose' | 'sage' | 'lavender';
  notes?: string;
  dateKey?: string; // optional YYYY-MM-DD for Month/Year/List calendar views
}

export interface GoalMilestone {
  id: string;
  parentId?: string | null;
  text: string;
  done: boolean;
  position?: number;
}

export interface Goal {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  deadline: string;
  createdAt?: string; // ISO YYYY-MM-DD creation date
  current: number;
  target: number;
  unit: string;
  prefix?: string;
  color: string;
  milestones?: GoalMilestone[];
}

export interface TripPackingItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TripPostcard {
  id: string;
  destination: string;
  title: string;
  dateLabel: string;
  stampLabel: string;
  daysUntil: number;
  artTheme: 'goa' | 'udaipur' | 'lisbon' | 'kyoto' | 'alps';
  packing: TripPackingItem[];
}

export interface JournalEntry {
  dateKey: string;
  mood: MoodLevel;
  energy: number;
  goodThings: [string, string, string];
  reflection: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  status: 'reading' | 'finished' | 'want';
  currentPage?: number;
  totalPages: number;
  spineColor: string;
  accentColor: string;
  coverUrl?: string;
  coverStyle?: 'waves' | 'sun' | 'minimal' | 'botanical';
  rating?: number;
}

export interface BudgetCategory {
  id: string;
  name: string;
  spent: number;
  budget: number;
  color: string;
}

export interface FinanceEntry {
  id: string;
  type: 'expense' | 'revenue' | 'savings';
  label: string;
  amount: number;
  category: string;
  source?: 'revenue' | 'cash'; // for savings: From Income vs Own Cash
  jarId?: string; // linked SavingsJarGoal id
  date: string; // YYYY-MM-DD
}

export type SavingsJarColor = 'emerald' | 'rose' | 'gold' | 'sky' | 'lavender';
export type SavingsJarIcon = 'shield' | 'plane' | 'laptop' | 'home' | 'sparkles' | 'heart';

export interface SavingsJarGoal {
  id: string;
  name: string;
  saved: number;
  target: number;
  monthlyTarget: number;
  color: SavingsJarColor;
  icon: SavingsJarIcon;
  deadline?: string; // YYYY-MM-DD
  note?: string;
}

export interface VisionCard {
  id: string;
  type: 'art' | 'quote';
  caption?: string;
  quoteText?: string;
  prompt?: string;
  imageUrl?: string; // Generated/fetched URL or uploaded dataURL
  seed?: number;
  artKey?:
    | 'sunset-ocean'
    | 'dolomites'
    | 'lisbon-tram'
    | 'slow-morning'
    | 'starry-cabin'
    | 'cafe-terrace';
  tilt: number;
  // Canva-style freeform canvas coordinates & sizing
  x?: number;
  y?: number;
  width?: number;
  zIndex?: number;
}

export interface NoteItem {
  id: string;
  title: string;
  category: 'Notes' | 'Work & Study' | 'Ideas & Projects' | 'Recipes';
  updatedAt: string;
  content: string;
  sheets?: string[]; // HTML sheets for Open-Book rich-text mode
  font?: 'serif' | 'sans' | 'hand' | 'mono';
}

export interface JarNote {
  id: string;
  text: string;
  createdAt: string;
  unlockDate?: string;
  paperTint: 'cream' | 'blush' | 'lavender' | 'peach' | 'sage';
  tilt: number;
}

export interface MemoryJar {
  id: string;
  name: string;
  eyebrow: string;
  subtitle: string;
  placeholder: string;
  themeColor: 'plum' | 'amber' | 'sage' | 'sky' | 'rose';
  sealIcon: 'heart' | 'star' | 'sparkle';
  baseCountOffset: number;
  notes: JarNote[];
}

export interface TodayTask {
  id: string;
  text: string;
  done: boolean;
  topThree: boolean;
  dueDate?: string; // YYYY-MM-DD (supports Today, Tomorrow, and Past Carryover!)
  archived?: boolean;
  time?: string;
}

export interface BirthdayPerson {
  id: string;
  name: string;
  dateLabel: string;
  daysUntil: number;
  age?: number;
  cakeColor: string;
  icingColor: string;
  lit: boolean;
}

export interface ChoreItem {
  id: string;
  label: string;
  color: string;
}

export interface FocusFlower {
  id: string;
  day: 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  color: string;
  kind: 'tulip' | 'daisy' | 'poppy';
  xPct: number;
}

export interface CustomReminder {
  id: string;
  text: string;
  time?: string;
  date?: string;
  done: boolean;
}

export interface SelfCareStep {
  id: string;
  label: string;
  period: 'AM' | 'PM';
}

export interface WeeklySelfCareTask {
  id: string;
  label: string;
}

export interface SelfCareState {
  dailyRoutine: SelfCareStep[];
  checkedByDate: Record<string, Record<string, boolean>>;
  weeklyTasks: Record<string, WeeklySelfCareTask[]>;
  weeklyCheckedByWeek: Record<string, Record<string, boolean>>;
}

export interface DailyReview {
  mood: MoodLevel;
  win: string;
  gratitude: string;
  tomorrowPriority: string;
  closedAt?: string;
}
