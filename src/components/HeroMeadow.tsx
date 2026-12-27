import React, { useEffect, useState } from 'react';
import { Clock, Flame, Moon, Sparkles, Sun, Sunrise, Sunset } from 'lucide-react';
import type { Habit, SkyMode } from '../types';

export function getSkyModeForHour(hour: number, minute = 0): SkyMode {
  const dec = hour + minute / 60;
  if (dec >= 5 && dec < 12) return 'morning';
  if (dec >= 12 && dec < 17) return 'afternoon';
  if (dec >= 17 && dec < 20.5) return 'sunset';
  return 'night';
}

interface HeroMeadowProps {
  userName: string;
  skyMode: SkyMode;
  autoSky: boolean;
  onToggleAutoSky: (auto: boolean) => void;
  onChangeSkyMode: (mode: SkyMode) => void;
  habits: Habit[];
  streakDays: number;
  xpToday: number;
}

const SKY_CONFIG: Record<
  SkyMode,
  {
    greeting: string;
    vibeLabel: string;
    skyTop: string;
    skyMid: string;
    skyBottom: string;
    hillFar: string;
    hillMid: string;
    hillNear: string;
    meadowFront: string;
    lake: string;
    textDark: boolean;
  }
> = {
  morning: {
    greeting: 'Good morning',
    vibeLabel: 'Morning sun',
    skyTop: '#7EA9D5',
    skyMid: '#C5CEE0',
    skyBottom: '#F8CAAE',
    hillFar: '#9BB5A8',
    hillMid: '#98B899',
    hillNear: '#7FA57C',
    meadowFront: '#5D875E',
    lake: '#F3D8C7',
    textDark: true,
  },
  afternoon: {
    greeting: 'Good afternoon',
    vibeLabel: 'Bright afternoon',
    skyTop: '#8EBEE4',
    skyMid: '#BDDDF1',
    skyBottom: '#E4F0E8',
    hillFar: '#94BAAC',
    hillMid: '#8BB88B',
    hillNear: '#6F9F6D',
    meadowFront: '#568557',
    lake: '#C8E1EE',
    textDark: true,
  },
  sunset: {
    greeting: 'Good evening',
    vibeLabel: 'Golden dusk',
    skyTop: '#6B5C88',
    skyMid: '#C87C87',
    skyBottom: '#F4B68A',
    hillFar: '#847488',
    hillMid: '#7D8278',
    hillNear: '#60765E',
    meadowFront: '#466147',
    lake: '#E5B29A',
    textDark: false,
  },
  night: {
    greeting: 'Good night',
    vibeLabel: 'Moonlit night',
    skyTop: '#12102A',
    skyMid: '#241E46',
    skyBottom: '#413462',
    hillFar: '#2D304A',
    hillMid: '#24363B',
    hillNear: '#1C302C',
    meadowFront: '#152623',
    lake: '#2D2C4D',
    textDark: false,
  },
};

const FLOWER_POSITIONS = [
  { x: 96, y: 204, scale: 0.95, color: '#8798D6' },
  { x: 162, y: 214, scale: 0.85, color: '#E8927C' },
  { x: 222, y: 202, scale: 1.05, color: '#978ED4' },
  { x: 294, y: 210, scale: 0.92, color: '#8FC2A4' },
  { x: 368, y: 218, scale: 0.88, color: '#E5BC6E' },
  { x: 432, y: 222, scale: 0.84, color: '#78A8D6' },
  { x: 504, y: 204, scale: 1.04, color: '#E69FA6' },
  { x: 572, y: 218, scale: 0.86, color: '#D39BC6' },
  { x: 642, y: 222, scale: 0.85, color: '#8AC4A3' },
  { x: 716, y: 215, scale: 0.9, color: '#E892A9' },
  { x: 786, y: 222, scale: 0.86, color: '#EDD072' },
  { x: 858, y: 216, scale: 0.88, color: '#86BFA8' },
  { x: 928, y: 212, scale: 0.92, color: '#EBAC7C' },
  { x: 992, y: 220, scale: 0.85, color: '#C5B09B' },
];

export const HeroMeadow: React.FC<HeroMeadowProps> = ({
  userName,
  skyMode,
  autoSky,
  onToggleAutoSky,
  onChangeSkyMode,
  habits,
  streakDays,
  xpToday,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const cfg = SKY_CONFIG[skyMode];
  const doneCount = habits.filter((h) => h.done).length;
  const totalCount = habits.length;

  const formattedDate = now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const formattedClock = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className="relative w-full overflow-hidden rounded-[24px] select-none transition-colors duration-700"
      style={{
        height: 258,
        boxShadow: 'var(--shadow-card)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {/* Full Illustrated Vector Landscape */}
      <svg
        viewBox="0 0 1100 258"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id={`skyGrad-${skyMode}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={cfg.skyTop} />
            <stop offset="56%" stopColor={cfg.skyMid} />
            <stop offset="100%" stopColor={cfg.skyBottom} />
          </linearGradient>
          <radialGradient id={`sunGlow-${skyMode}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#FFE1A8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFE1A8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="moonHaloGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF6D6" stopOpacity="0.45" />
            <stop offset="48%" stopColor="#D6CCF8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#9D8CE0" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sky */}
        <rect width="1100" height="258" fill={`url(#skyGrad-${skyMode})`} />

        {/* Twinkling Night Stars + Crescent Moon + Lunar Shimmer */}
        {skyMode === 'night' && (
          <g>
            {[
              [92, 34, 1.5, '0s'],
              [164, 58, 1.1, '0.8s'],
              [240, 26, 1.4, '1.4s'],
              [318, 66, 1.2, '2.1s'],
              [395, 42, 1.6, '0.5s'],
              [472, 24, 1.2, '1.7s'],
              [548, 64, 1.1, '2.5s'],
              [622, 38, 1.7, '0.3s'],
              [694, 22, 1.2, '1.9s'],
              [754, 52, 1.5, '1.1s'],
              [924, 34, 1.4, '0.6s'],
              [988, 62, 1.3, '2.2s'],
              [1042, 28, 1.5, '1.3s'],
            ].map(([cx, cy, r, delay], i) => (
              <circle
                key={i}
                cx={cx as number}
                cy={cy as number}
                r={r as number}
                fill="#FFF8E2"
                className="animate-star"
                style={{ animationDelay: delay as string }}
              />
            ))}

            {/* Soft 4-point sparkle stars */}
            <path d="M590 48 L592 42 L594 48 L600 50 L594 52 L592 58 L590 52 L584 50 Z" fill="#FFF7D6" opacity="0.85" />
            <path d="M956 44 L957.5 39 L959 44 L964 45.5 L959 47 L957.5 52 L956 47 L951 45.5 Z" fill="#FFF7D6" opacity="0.72" />

            {/* Luminous Crescent Moon + Atmospheric Halo */}
            <circle cx="835" cy="72" r="78" fill="url(#moonHaloGrad)" />
            <circle cx="835" cy="72" r="36" fill="#FFF4CF" opacity="0.16" />
            <path
              d="M846 46 A24 24 0 1 0 863 87 A19 19 0 1 1 846 46 Z"
              fill="#FFF6D4"
            />
          </g>
        )}

        {/* Sun / Sunset */}
        {skyMode === 'morning' && (
          <g>
            <g opacity="0.22" fill="#FFF7DF">
              <polygon points="555,148 450,0 485,0" />
              <polygon points="555,148 530,0 568,0" />
              <polygon points="555,148 615,0 658,0" />
              <polygon points="555,148 705,0 755,0" />
              <polygon points="555,148 355,0 398,0" />
            </g>
            <circle cx="555" cy="136" r="78" fill={`url(#sunGlow-${skyMode})`} />
            <circle cx="555" cy="138" r="24" fill="#FFF3C4" />
          </g>
        )}

        {skyMode === 'afternoon' && (
          <g>
            <g opacity="0.18" fill="#FFF9E2">
              <polygon points="885,78 790,0 825,0" />
              <polygon points="885,78 860,0 905,0" />
              <polygon points="885,78 960,0 1005,0" />
              <polygon points="885,78 1060,25 1100,65" />
            </g>
            <circle cx="885" cy="78" r="82" fill={`url(#sunGlow-${skyMode})`} />
            <circle cx="885" cy="78" r="26" fill="#FFF2B8" />
          </g>
        )}

        {skyMode === 'sunset' && (
          <g>
            <circle cx="540" cy="145" r="95" fill={`url(#sunGlow-${skyMode})`} />
            <circle cx="540" cy="145" r="28" fill="#FFD3A0" />
          </g>
        )}

        {/* Drifting Clouds */}
        <g className="animate-cloud" opacity={skyMode === 'night' ? 0.16 : 0.72}>
          <path
            d="M475 114 C475 103 488 97 498 101 C505 88 528 86 538 97 C551 94 565 102 565 114 Z"
            fill={skyMode === 'morning' ? '#FCE0CF' : '#FFFFFF'}
          />
          <path
            d="M36 122 C36 112 49 107 60 111 C68 100 88 99 98 109 C110 106 125 113 125 122 Z"
            fill={skyMode === 'morning' ? '#FBE3D4' : '#FFFFFF'}
          />
          <path
            d="M685 102 C685 95 695 90 704 93 C711 84 728 84 736 93 C746 91 756 96 756 102 Z"
            fill={skyMode === 'morning' ? '#FCE7DA' : '#FFFFFF'}
            opacity="0.7"
          />
        </g>

        {/* Hot Air Balloon */}
        <g transform="translate(612, 62)" opacity={skyMode === 'night' ? 0.65 : 1}>
          <g className="animate-balloon">
            <ellipse cx="16" cy="17" rx="15" ry="18" fill="#E98672" />
            <path d="M16 -1 C10 5 10 28 16 35 C22 28 22 5 16 -1 Z" fill="#FBF4EC" />
            <path d="M6 7 C12 9 20 9 26 7" stroke="#538D8B" strokeWidth="3.5" fill="none" />
            <path d="M4 17 C12 20 20 20 28 17" stroke="#538D8B" strokeWidth="3" fill="none" />
            <line x1="12" y1="34" x2="13" y2="41" stroke="#7A5A48" strokeWidth="1" />
            <line x1="20" y1="34" x2="19" y2="41" stroke="#7A5A48" strokeWidth="1" />
            <rect x="12" y="40" width="8" height="6" rx="1.5" fill="#9A7156" />
          </g>
        </g>

        {/* Tiny Birds (daytime only) */}
        {skyMode !== 'night' && (
          <g stroke="#5E5252" strokeWidth="1.2" fill="none" opacity="0.5">
            <path d="M742 82 Q746 78 750 82 Q754 78 758 82" />
            <path d="M768 74 Q771 71 774 74 Q777 71 780 74" />
          </g>
        )}

        {/* Distant Hills */}
        <path
          d="M0 156 Q160 134 360 148 Q530 138 690 156 L690 190 L0 190 Z"
          fill={cfg.hillFar}
          opacity="0.78"
        />

        {/* Calm Reflective Lake */}
        <rect x="0" y="156" width="1100" height="44" fill={cfg.lake} opacity="0.8" />

        {/* Moonlight or Sunset shimmer on the lake */}
        {skyMode === 'night' && (
          <g fill="#FFF4CC" opacity="0.28">
            <ellipse cx="835" cy="166" rx="34" ry="2.2" />
            <ellipse cx="832" cy="173" rx="24" ry="1.8" />
            <ellipse cx="838" cy="180" rx="15" ry="1.4" />
          </g>
        )}
        {skyMode === 'sunset' && (
          <g fill="#FFE4B5" opacity="0.35">
            <ellipse cx="540" cy="166" rx="46" ry="2.8" />
            <ellipse cx="540" cy="175" rx="30" ry="2" />
          </g>
        )}

        {/* Tiny White Sailboat on Lake */}
        <g transform="translate(422, 168)">
          <path d="M0 10 L22 10 L18 14 L4 14 Z" fill="#C77B63" />
          <path d="M11 0 L11 9 L20 9 Z" fill="#FFFFFF" />
          <path d="M10 2 L10 9 L3 9 Z" fill="#F5ECE4" />
        </g>

        {/* Distant Pine Tree Silhouettes */}
        <g fill={cfg.hillNear} opacity="0.82">
          {[32, 62, 95, 134, 174, 212, 248, 765, 795, 824, 965, 998, 1032, 1068].map((tx, i) => (
            <polygon
              key={i}
              points={`${tx},138 ${tx - 9},166 ${tx + 9},166`}
              transform={`translate(0, ${(i % 3) * 4})`}
            />
          ))}
        </g>

        {/* Mid Rolling Hill */}
        <path d="M520 194 Q750 150 1100 162 L1100 258 L520 258 Z" fill={cfg.hillMid} />

        {/* Cozy White Cottage with Glowing Night Windows */}
        <g transform="translate(860, 146)">
          <rect x="26" y="-2" width="6" height="12" fill="#B65B4B" />
          <circle cx="29" cy="-7" r="3" fill="#FFFFFF" opacity="0.45" />
          <circle cx="33" cy="-14" r="4" fill="#FFFFFF" opacity="0.28" />
          <rect x="4" y="13" width="34" height="22" rx="1" fill={skyMode === 'night' ? '#D6CED8' : '#FBF5EE'} />
          <polygon points="0,14 21,-1 42,14" fill={skyMode === 'night' ? '#8C4442' : '#BE5244'} />
          <rect x="17" y="22" width="7" height="13" rx="1" fill="#8C5A46" />
          <rect
            x="8"
            y="19"
            width="6"
            height="6"
            rx="1"
            fill={skyMode === 'night' || skyMode === 'sunset' ? '#FFE18A' : '#9EB8C9'}
          />
          <rect
            x="28"
            y="19"
            width="6"
            height="6"
            rx="1"
            fill={skyMode === 'night' || skyMode === 'sunset' ? '#FFE18A' : '#9EB8C9'}
          />
        </g>

        {/* Near Rolling Meadow */}
        <path
          d="M0 176 Q260 164 560 198 Q840 184 1100 202 L1100 258 L0 258 Z"
          fill={cfg.hillNear}
        />

        {/* Foreground Deep Meadow */}
        <path
          d="M0 205 Q340 198 670 218 Q920 206 1100 220 L1100 258 L0 258 Z"
          fill={cfg.meadowFront}
        />

        {/* Soft Glowing Fireflies at Night */}
        {skyMode === 'night' && (
          <g fill="#FFF0A8">
            {[
              [140, 198, '0s'],
              [340, 210, '1.1s'],
              [520, 194, '2.3s'],
              [700, 206, '0.7s'],
              [910, 192, '1.8s'],
            ].map(([fx, fy, delay], i) => (
              <circle
                key={i}
                cx={fx as number}
                cy={fy as number}
                r="2.2"
                className="animate-firefly"
                style={{ animationDelay: delay as string }}
              />
            ))}
          </g>
        )}

        {/* 14 Dynamic Meadow Wildflowers */}
        {habits.slice(0, 14).map((habit, idx) => {
          const pos = FLOWER_POSITIONS[idx] || {
            x: 80 + idx * 70,
            y: 215,
            scale: 0.9,
            color: '#E8927C',
          };
          const isBloomed = habit.done;
          return (
            <g
              key={habit.id}
              transform={`translate(${pos.x}, ${pos.y}) scale(${pos.scale})`}
              className="transition-all duration-500"
            >
              {isBloomed ? (
                <g className="animate-bloom">
                  <line x1="0" y1="0" x2="0" y2="-46" stroke="#396643" strokeWidth="2.6" strokeLinecap="round" />
                  <ellipse cx="-8" cy="-16" rx="8" ry="3.5" fill="#4E8558" transform="rotate(-24 -8 -16)" />
                  <ellipse cx="8" cy="-22" rx="8" ry="3.5" fill="#4E8558" transform="rotate(24 8 -22)" />
                  {idx % 3 === 0 ? (
                    <g transform="translate(0, -48)">
                      <path
                        d="M-11 2 C-12 -12 -4 -18 0 -10 C4 -18 12 -12 11 2 C8 8 -8 8 -11 2 Z"
                        fill={pos.color}
                      />
                      <path d="M-6 2 C-5 -8 0 -13 0 -13 C0 -13 5 -8 6 2 Z" fill="#FFFFFF" opacity="0.28" />
                    </g>
                  ) : idx % 3 === 1 ? (
                    <g transform="translate(0, -48)">
                      {[0, 60, 120, 180, 240, 300].map((deg) => (
                        <ellipse
                          key={deg}
                          cx="0"
                          cy="-8"
                          rx="4.8"
                          ry="7"
                          fill={pos.color}
                          transform={`rotate(${deg})`}
                        />
                      ))}
                      <circle cx="0" cy="0" r="4.8" fill="#FBE18D" />
                    </g>
                  ) : (
                    <g transform="translate(0, -48)">
                      <circle cx="0" cy="-6" r="10" fill={pos.color} opacity="0.92" />
                      <circle cx="-5" cy="-10" r="4.5" fill="#FFFFFF" opacity="0.25" />
                      <circle cx="0" cy="-6" r="3.8" fill="#3D314F" opacity="0.65" />
                    </g>
                  )}
                </g>
              ) : (
                <g>
                  <line x1="0" y1="0" x2="0" y2="-16" stroke="#3B6845" strokeWidth="2" strokeLinecap="round" />
                  <ellipse cx="-6" cy="-9" rx="5.5" ry="2.6" fill="#5A8E62" transform="rotate(-26 -6 -9)" />
                  <ellipse cx="6" cy="-11" rx="5.5" ry="2.6" fill="#5A8E62" transform="rotate(26 6 -11)" />
                  <circle cx="0" cy="-17" r="3" fill={pos.color} opacity="0.72" />
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Live Greeting, Clock, Streak & Automated Time-of-Day Switcher */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 p-4 sm:p-6">
        <div className="min-w-0">
          <h1
            className="font-serif-display text-[29px] sm:text-[42px] leading-[1.04] tracking-tight"
            style={{ color: cfg.textDark ? '#322926' : '#FBF5F2' }}
          >
            {cfg.greeting}, {userName}
          </h1>
          <p
            className="mt-1 text-[11.5px] sm:text-[13px] font-medium flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums"
            style={{ color: cfg.textDark ? 'rgba(50,41,38,0.82)' : 'rgba(251,245,242,0.88)' }}
          >
            <span>{formattedDate}</span>
            <span>·</span>
            <span>{formattedClock}</span>
            <span>·</span>
            <span>{cfg.vibeLabel}</span>
            <span>·</span>
            <span>
              {doneCount} of {totalCount} in bloom
            </span>
          </p>
        </div>

        {/* Glass Pills & Automated Time-of-Day Switcher */}
        <div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-1.5 sm:gap-2 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-[12px] font-semibold backdrop-blur-md whitespace-nowrap"
              style={{
                backgroundColor: 'rgba(255, 252, 250, 0.85)',
                color: '#473934',
                boxShadow: '0 2px 10px rgba(45, 32, 24, 0.08)',
              }}
            >
              <Flame size={12} className="text-[#D47A59]" />
              <span>{streakDays}d</span>
            </div>
            <div
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-[12px] font-semibold backdrop-blur-md tabular-nums whitespace-nowrap"
              style={{
                backgroundColor: 'rgba(255, 252, 250, 0.85)',
                color: '#473934',
                boxShadow: '0 2px 10px rgba(45, 32, 24, 0.08)',
              }}
            >
              <Sparkles size={12} className="text-[#C96A7A]" />
              <span>{xpToday} XP</span>
            </div>
          </div>

          {/* Auto + 4-Way Sky Switcher */}
          <div
            className="flex items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-full backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(255, 252, 250, 0.82)',
              boxShadow: '0 2px 10px rgba(45, 32, 24, 0.08)',
            }}
          >
            <button
              type="button"
              onClick={() => onToggleAutoSky(true)}
              title="Automatically follow your local clock"
              className="px-2 sm:px-2.5 h-6 sm:h-7 rounded-full flex items-center gap-1 text-[10.5px] sm:text-[11px] font-semibold transition-all cursor-pointer"
              style={{
                backgroundColor: autoSky ? '#3B2F2A' : 'transparent',
                color: autoSky ? '#FFFFFF' : '#7D6F6A',
              }}
            >
              <Clock size={10} />
              <span>Auto</span>
            </button>

            {(
              [
                { id: 'morning', icon: Sunrise, label: 'Morning (5 AM – 12 PM)' },
                { id: 'afternoon', icon: Sun, label: 'Afternoon (12 PM – 5 PM)' },
                { id: 'sunset', icon: Sunset, label: 'Sunset (5 PM – 8:30 PM)' },
                { id: 'night', icon: Moon, label: 'Night Moon (8:30 PM – 5 AM)' },
              ] as const
            ).map(({ id, icon: Icon, label }) => {
              const active = skyMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onToggleAutoSky(false);
                    onChangeSkyMode(id);
                  }}
                  title={label}
                  aria-label={label}
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? '#FFFFFF' : 'transparent',
                    color: active ? '#3B2F2A' : '#7D6F6A',
                    boxShadow: active ? '0 1px 4px rgba(0,0,0,0.14)' : 'none',
                  }}
                >
                  <Icon size={12} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
