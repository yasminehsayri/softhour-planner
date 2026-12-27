import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  Cloud,
  CloudOff,
  Compass,
  FileText,
  Flower2,
  Grid2x2,
  Home,
  Image,
  Moon,
  MoonStar,
  Palette,
  Plus,
  RotateCcw,
  Settings,
  Sparkles,
  Sprout,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import type { TabId, ThemeMode } from '../types';
import type { CloudSyncStatus } from '../db/cloudSync';

interface IosBottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenQuickAdd: () => void;
  onOpenReminders: () => void;
  reminderCount: number;
  onOpenCloseDay: () => void;
  onOpenSettings: () => void;
  onOpenCloudSync: () => void;
  cloudSyncStatus: CloudSyncStatus;
}

const PRIMARY_TABS: {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}[] = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'habits', label: 'Habits', icon: Sprout },
];

const MORE_SECTIONS: {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  accent: string;
}[] = [
  { id: 'prayers', label: 'Prayers', icon: Compass, accent: '#6F9B78' },
  { id: 'selfcare', label: 'Self-Care', icon: Flower2, accent: '#C96A7A' },
  { id: 'money', label: 'Money', icon: Wallet, accent: '#C9A875' },
  { id: 'jars', label: 'Jars', icon: Sparkles, accent: '#B689B0' },
  { id: 'vision', label: 'Vision Board', icon: Image, accent: '#7398B5' },
  { id: 'notes', label: 'Notebook', icon: FileText, accent: '#9B7C73' },
  { id: 'library', label: 'Hobbies', icon: Palette, accent: '#C9846B' },
  { id: 'reset', label: 'Sunday Reset', icon: RotateCcw, accent: '#8A9BB0' },
];

export const IosBottomNav: React.FC<IosBottomNavProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onOpenQuickAdd,
  onOpenReminders,
  reminderCount,
  onOpenCloseDay,
  onOpenSettings,
  onOpenCloudSync,
  cloudSyncStatus,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);

  const isMoreActive = MORE_SECTIONS.some((s) => s.id === activeTab);
  const isSynced = Boolean(cloudSyncStatus.userId) && cloudSyncStatus.mode === 'synced';
  const isOffline = cloudSyncStatus.mode === 'offline';

  return (
    <>
      {/* iOS Top Mobile Compact Status Header (hidden on md+ desktop) */}
      <header
        className="md:hidden fixed top-0 inset-x-0 z-30 flex items-center justify-between px-4 ios-safe-top"
        style={{
          backgroundColor: 'var(--ios-glass-bg)',
          backdropFilter: 'blur(20px) saturate(160%)',
          WebkitBackdropFilter: 'blur(20px) saturate(160%)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2 py-2.5">
          <span
            className="w-7 h-7 rounded-xl flex items-center justify-center text-white text-[13px] font-bold shadow-xs"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            S
          </span>
          <span className="font-serif-display text-[18px] font-semibold tracking-tight" style={{ color: 'var(--ink-primary)' }}>
            Softhour
          </span>
        </div>

        <div className="flex items-center gap-1.5 py-2">
          {/* Cloud Sync Live Pill */}
          <button
            type="button"
            onClick={onOpenCloudSync}
            aria-label="PC & iPhone Live Sync"
            className="h-8 px-2.5 rounded-full inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer active:scale-95 transition-transform"
            style={{
              backgroundColor: isSynced ? 'rgba(111, 155, 120, 0.16)' : 'var(--bg-card-soft)',
              color: isSynced ? 'var(--accent-sage)' : 'var(--ink-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {isOffline ? <CloudOff size={13} /> : <Cloud size={13} />}
            <span>{isSynced ? 'Synced' : cloudSyncStatus.userId ? 'Syncing' : 'Sync'}</span>
          </button>

          {/* Reminders Bell */}
          <button
            type="button"
            onClick={onOpenReminders}
            aria-label="Reminders"
            className="relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-95"
            style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--accent-rose)' }}
          >
            <Bell size={15} />
            {reminderCount > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold text-white flex items-center justify-center tabular-nums"
                style={{ backgroundColor: 'var(--accent-rose)' }}
              >
                {reminderCount}
              </span>
            )}
          </button>

          {/* Quick Add (+) */}
          <button
            type="button"
            onClick={onOpenQuickAdd}
            aria-label="Quick add"
            className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-xs cursor-pointer active:scale-95"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Plus size={16} strokeWidth={2.5} />
          </button>
        </div>
      </header>

      {/* Native iOS Frosted-Glass Bottom Tab Bar (hidden on md+ desktop) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 ios-safe-bottom"
        style={{
          backgroundColor: 'var(--ios-glass-bg)',
          backdropFilter: 'blur(22px) saturate(180%)',
          WebkitBackdropFilter: 'blur(22px) saturate(180%)',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <div className="grid grid-cols-5 items-center px-1.5 pt-1.5 pb-1">
          {PRIMARY_TABS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  onSelectTab(item.id);
                }}
                className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl cursor-pointer active:scale-95 transition-transform"
                style={{
                  color: active ? 'var(--accent-rose)' : 'var(--ink-secondary)',
                }}
              >
                <Icon size={20} strokeWidth={active ? 2.2 : 1.7} />
                <span className="text-[10px] font-semibold leading-none">{item.label}</span>
              </button>
            );
          })}

          {/* More Sheet Trigger */}
          <button
            type="button"
            onClick={() => setSheetOpen((v) => !v)}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl cursor-pointer active:scale-95 transition-transform"
            style={{
              color: sheetOpen || isMoreActive ? 'var(--accent-rose)' : 'var(--ink-secondary)',
            }}
          >
            <Grid2x2 size={20} strokeWidth={sheetOpen || isMoreActive ? 2.2 : 1.7} />
            <span className="text-[10px] font-semibold leading-none">More</span>
          </button>
        </div>
      </nav>

      {/* iOS Native Bottom Sheet ("More" Drawer) */}
      {sheetOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 flex items-end"
          style={{ backgroundColor: 'rgba(22, 16, 18, 0.45)', backdropFilter: 'blur(4px)' }}
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="animate-modal-pop w-full rounded-t-[28px] p-5 pb-8 ios-safe-bottom space-y-4 max-h-[82vh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderTop: '1px solid var(--border-subtle)',
              boxShadow: '0 -12px 36px rgba(0,0,0,0.18)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle */}
            <div className="flex items-center justify-between">
              <div className="w-8" />
              <div className="w-10 h-1 rounded-full" style={{ backgroundColor: 'var(--border-strong)' }} />
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
                aria-label="Close menu"
              >
                <X size={15} />
              </button>
            </div>

            <div>
              <h3 className="font-serif-display text-[22px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
                All Spaces
              </h3>
              <p className="text-[11.5px]" style={{ color: 'var(--ink-secondary)' }}>
                Synced live between your iPhone &amp; PC
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {MORE_SECTIONS.map((sec) => {
                const Icon = sec.icon;
                const active = activeTab === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(sec.id);
                      setSheetOpen(false);
                    }}
                    className="flex items-center gap-3 p-3.5 rounded-2xl text-left cursor-pointer active:scale-[0.98] transition-transform"
                    style={{
                      backgroundColor: active ? 'var(--bg-pill-active)' : 'var(--bg-card-soft)',
                      border: active ? '1.5px solid var(--accent-rose)' : '1px solid var(--border-subtle)',
                    }}
                  >
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white"
                      style={{ backgroundColor: sec.accent }}
                    >
                      <Icon size={17} />
                    </span>
                    <span className="text-[13px] font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                      {sec.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quick iOS Action Row */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  onOpenCloseDay();
                }}
                className="flex flex-col items-center gap-1 py-2.5 rounded-xl text-[11px] font-semibold"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--accent-sage)' }}
              >
                <MoonStar size={16} />
                <span>Close Day</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleTheme();
                }}
                className="flex flex-col items-center gap-1 py-2.5 rounded-xl text-[11px] font-semibold"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-primary)' }}
              >
                {theme === 'mocha' ? <Moon size={16} /> : <Sun size={16} />}
                <span>{theme === 'mocha' ? 'Plum Night' : 'Soft Mocha'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  onOpenSettings();
                }}
                className="flex flex-col items-center gap-1 py-2.5 rounded-xl text-[11px] font-semibold"
                style={{ backgroundColor: 'var(--bg-card-soft)', color: 'var(--ink-secondary)' }}
              >
                <Settings size={16} />
                <span>Settings</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
