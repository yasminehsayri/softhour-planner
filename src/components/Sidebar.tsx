import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Cloud,
  CloudOff,
  Compass,
  FileText,
  Flower2,
  Home,
  Image,
  Moon,
  MoonStar,
  Palette,
  Plus,
  RotateCcw,
  Settings,
  Shapes,
  Sparkles,
  Sprout,
  Sun,
  Target,
  Wallet,
} from 'lucide-react';
import type { TabId, ThemeMode } from '../types';
import type { CloudSyncStatus } from '../db/cloudSync';
import { LIFE_AREAS } from '../data/initialData';

interface SidebarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  expanded: boolean;
  onToggleExpand: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenQuickAdd: () => void;
  onOpenReminders: () => void;
  reminderCount: number;
  onOpenCloudSync: () => void;
  cloudSyncStatus: CloudSyncStatus;
  onOpenSettings: () => void;
  onOpenCloseDay: () => void;
  activeLifeArea: string | null;
  onSelectLifeArea: (area: string | null, targetTab: TabId) => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ size?: number; strokeWidth?: number }> }[] = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'habits', label: 'Habits', icon: Sprout },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'jars', label: 'Jars', icon: Sparkles },
  { id: 'prayers', label: 'Prayers', icon: Compass },
  { id: 'selfcare', label: 'Self-Care', icon: Flower2 },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'library', label: 'Hobbies', icon: Palette },
  { id: 'money', label: 'Money', icon: Wallet },
  { id: 'vision', label: 'Vision board', icon: Image },
  { id: 'notes', label: 'Notebook', icon: FileText },
  { id: 'reset', label: 'Sunday reset', icon: RotateCcw },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  expanded,
  onToggleExpand,
  theme,
  onToggleTheme,
  onOpenQuickAdd,
  onOpenReminders,
  reminderCount,
  onOpenCloudSync,
  cloudSyncStatus,
  onOpenSettings,
  onOpenCloseDay,
  activeLifeArea,
  onSelectLifeArea,
}) => {
  const [areasOpen, setAreasOpen] = useState(false);
  const isCloudConnected = Boolean(cloudSyncStatus.userId);

  return (
    <aside
      className="hidden md:flex flex-col shrink-0 h-full select-none transition-all duration-300 ease-out"
      style={{
        width: expanded ? 214 : 60,
        backgroundColor: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--border-subtle)',
      }}
    >
      {/* Top macOS traffic dots + collapse chevron */}
      <div
        className={`flex items-center pt-3.5 pb-2 ${
          expanded ? 'justify-between px-4' : 'flex-col gap-2.5 px-2'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ED6A5E] inline-block" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#F4BF4F] inline-block" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#61C554] inline-block" />
        </div>
        <button
          onClick={onToggleExpand}
          title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: 'var(--ink-secondary)' }}
        >
          {expanded ? <ChevronsLeft size={15} /> : <ChevronsRight size={15} />}
        </button>
      </div>

      {/* + Quick add button */}
      <div className={`mt-1 mb-3 ${expanded ? 'px-3' : 'px-2 flex justify-center'}`}>
        <button
          onClick={onOpenQuickAdd}
          title="Quick add (Ctrl+K)"
          className={`flex items-center transition-all duration-200 cursor-pointer ${
            expanded
              ? 'w-full justify-between px-2 py-1.5 rounded-xl hover:bg-[var(--bg-hover)]'
              : 'justify-center p-1 rounded-full hover:scale-105'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center text-white shadow-sm shrink-0"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              <Plus size={15} strokeWidth={2.5} />
            </span>
            {expanded && (
              <span className="text-[13px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                Quick add
              </span>
            )}
          </span>
          {expanded && (
            <kbd
              className="text-[10px] font-medium px-1.5 py-0.5 rounded-md"
              style={{
                backgroundColor: 'var(--bg-hover)',
                color: 'var(--ink-muted)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              ⌘K
            </kbd>
          )}
        </button>
      </div>

      {/* Main 9 nav items */}
      <nav className={`flex-1 overflow-y-auto space-y-0.5 ${expanded ? 'px-2.5' : 'px-2'}`}>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => onSelectTab(id)}
              title={expanded ? undefined : label}
              className={`w-full flex items-center transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-rose)]/40 ${
                expanded
                  ? 'gap-2.5 px-2.5 py-1.5 rounded-xl text-left'
                  : 'justify-center py-1.5 rounded-xl'
              }`}
              style={{
                backgroundColor: isActive ? 'var(--bg-pill-active)' : 'transparent',
                color: isActive ? 'var(--ink-primary)' : 'var(--ink-secondary)',
              }}
            >
              <span
                className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors"
                style={{
                  backgroundColor: isActive ? 'var(--accent-mocha)' : 'transparent',
                  color: isActive ? '#FFFFFF' : 'var(--ink-secondary)',
                }}
              >
                <Icon size={14} strokeWidth={isActive ? 2.1 : 1.75} />
              </span>
              {expanded && (
                <span className={`text-[13px] truncate ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {label}
                </span>
              )}
            </button>
          );
        })}

        {/* Divider */}
        <div className="my-2.5 mx-1.5 h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />

        {/* Life areas accordion */}
        <div>
          <button
            onClick={() => {
              if (!expanded) {
                onToggleExpand();
                setAreasOpen(true);
              } else {
                setAreasOpen((v) => !v);
              }
            }}
            title="Life areas"
            className={`w-full flex items-center transition-colors hover:bg-[var(--bg-hover)] cursor-pointer ${
              expanded ? 'justify-between px-2.5 py-1.5 rounded-xl' : 'justify-center py-1.5 rounded-xl'
            }`}
            style={{ color: 'var(--ink-secondary)' }}
          >
            <span className="flex items-center gap-2.5">
              <span className="w-6 h-6 flex items-center justify-center shrink-0">
                <Shapes size={14} strokeWidth={1.75} />
              </span>
              {expanded && <span className="text-[13px] font-medium">Life areas</span>}
            </span>
            {expanded && (
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${areasOpen ? 'rotate-180' : ''}`}
              />
            )}
          </button>

          {expanded && areasOpen && (
            <div className="mt-1 pl-3 pr-1 space-y-0.5">
              {LIFE_AREAS.map((area) => {
                const selected = activeLifeArea === area.name;
                return (
                  <button
                    key={area.name}
                    onClick={() =>
                      onSelectLifeArea(selected ? null : area.name, area.tab)
                    }
                    className="w-full flex items-center gap-2 px-2 py-1 rounded-lg text-[12px] transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                    style={{
                      backgroundColor: selected ? 'var(--bg-pill-active)' : 'transparent',
                      color: selected ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: area.color }}
                    />
                    <span className="truncate">{area.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      {/* Bottom Cloud Sync, Reminders, Close Day, Settings & Theme */}
      <div
        className={`pt-2 pb-3 space-y-0.5 ${expanded ? 'px-2.5' : 'px-2'}`}
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <button
          type="button"
          onClick={onOpenCloudSync}
          title={
            isCloudConnected
              ? `Cloud Sync Live (${cloudSyncStatus.userEmail || 'Synced'})`
              : 'Sign in to sync PC & iPhone live'
          }
          className={`w-full flex items-center transition-colors hover:bg-[var(--bg-hover)] cursor-pointer ${
            expanded ? 'justify-between px-2.5 py-1.5 rounded-xl' : 'justify-center py-1.5 rounded-xl'
          }`}
          style={{
            color: isCloudConnected ? 'var(--accent-sage)' : 'var(--accent-blue)',
          }}
        >
          <span className="flex items-center gap-2.5">
            <span className="relative w-6 h-6 flex items-center justify-center shrink-0">
              {cloudSyncStatus.mode === 'offline' ? (
                <CloudOff size={14} strokeWidth={2} />
              ) : (
                <Cloud size={14} strokeWidth={2} />
              )}
              {isCloudConnected && (
                <span
                  className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full"
                  style={{ backgroundColor: 'var(--accent-sage)' }}
                />
              )}
            </span>
            {expanded && (
              <span className="text-[12.5px] font-semibold">
                {isCloudConnected ? 'iPhone Sync' : 'Cloud Sync'}
              </span>
            )}
          </span>
          {expanded && (
            <span
              className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold"
              style={{
                backgroundColor: isCloudConnected
                  ? 'rgba(111, 155, 120, 0.16)'
                  : 'var(--bg-card-soft)',
                color: isCloudConnected ? 'var(--accent-sage)' : 'var(--ink-secondary)',
              }}
            >
              {isCloudConnected ? 'Live' : 'Off'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenReminders}
          title={`Reminders & Popups (${reminderCount})`}
          className={`w-full flex items-center transition-colors hover:bg-[var(--bg-hover)] cursor-pointer ${
            expanded ? 'justify-between px-2.5 py-1.5 rounded-xl' : 'justify-center py-1.5 rounded-xl'
          }`}
          style={{ color: 'var(--accent-rose)' }}
        >
          <span className="flex items-center gap-2.5">
            <span className="relative w-6 h-6 flex items-center justify-center shrink-0">
              <Bell size={14} strokeWidth={2} />
              {reminderCount > 0 && !expanded && (
                <span
                  className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-full text-[8.5px] font-bold text-white flex items-center justify-center tabular-nums"
                  style={{ backgroundColor: 'var(--accent-rose)' }}
                >
                  {reminderCount}
                </span>
              )}
            </span>
            {expanded && <span className="text-[12.5px] font-semibold">Reminders</span>}
          </span>
          {expanded && reminderCount > 0 && (
            <span
              className="px-1.5 py-0.5 rounded-full text-[10px] font-bold text-white tabular-nums"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              {reminderCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenCloseDay}
          title="Close Day & Claim Reward"
          className={`w-full flex items-center transition-colors hover:bg-[var(--bg-hover)] cursor-pointer ${
            expanded ? 'gap-2.5 px-2.5 py-1.5 rounded-xl' : 'justify-center py-1.5 rounded-xl'
          }`}
          style={{ color: 'var(--accent-sage)' }}
        >
          <span className="w-6 h-6 flex items-center justify-center shrink-0">
            <MoonStar size={14} strokeWidth={2} />
          </span>
          {expanded && <span className="text-[12.5px] font-semibold">Close Day</span>}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings"
          className={`w-full flex items-center transition-colors hover:bg-[var(--bg-hover)] cursor-pointer ${
            expanded ? 'gap-2.5 px-2.5 py-1.5 rounded-xl' : 'justify-center py-1.5 rounded-xl'
          }`}
          style={{ color: 'var(--ink-secondary)' }}
        >
          <span className="w-6 h-6 flex items-center justify-center shrink-0">
            <Settings size={14} strokeWidth={1.75} />
          </span>
          {expanded && <span className="text-[12.5px] font-medium">Settings</span>}
        </button>

        <button
          onClick={onToggleTheme}
          title={theme === 'mocha' ? 'Switch to Plum Night (Dark Mode)' : 'Switch to Pink Soft Mocha (Light Mode)'}
          className={`w-full flex items-center transition-colors hover:bg-[var(--bg-hover)] cursor-pointer ${
            expanded ? 'justify-between px-2.5 py-1.5 rounded-xl' : 'justify-center py-1.5 rounded-xl'
          }`}
          style={{ color: 'var(--ink-secondary)' }}
        >
          <span className="flex items-center gap-2.5">
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 border"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: theme === 'mocha' ? '#F8E6EA' : '#352740',
                color: theme === 'mocha' ? '#B35D6F' : '#E7A7BC',
              }}
            >
              {theme === 'mocha' ? <Moon size={12} /> : <Sun size={12} />}
            </span>
            {expanded && (
              <span className="text-[12.5px] font-medium">
                {theme === 'mocha' ? 'Plum Night' : 'Pink Soft Mocha'}
              </span>
            )}
          </span>
        </button>
      </div>
    </aside>
  );
};
