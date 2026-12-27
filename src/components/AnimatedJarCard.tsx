import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Heart, Lock, Search, Shuffle, Sparkles, Star, Trash2, Unlock, X } from 'lucide-react';
import type { JarNote, MemoryJar } from '../types';

interface AnimatedJarCardProps {
  jar: MemoryJar;
  onAddNote: (jarId: string, text: string, unlockDate?: string) => void;
  onDeleteNote: (jarId: string, noteId: string) => void;
  onDeleteJar?: (jarId: string) => void;
  compact?: boolean;
}

const JAR_THEMES: Record<
  MemoryJar['themeColor'],
  {
    cardBg: string;
    cardBorder: string;
    innerSurface: string;
    pillBg: string;
    accent: string;
    waxColor: string;
    textPrimary: string;
    textSecondary: string;
    glassTint: string;
  }
> = {
  plum: {
    cardBg: 'linear-gradient(155deg, #2D1628 0%, #22101F 100%)',
    cardBorder: '#4A2742',
    innerSurface: 'rgba(255, 240, 248, 0.06)',
    pillBg: 'rgba(255, 236, 246, 0.08)',
    accent: '#D95D8F',
    waxColor: '#8B3A62',
    textPrimary: '#FBF3F7',
    textSecondary: '#C8AEBD',
    glassTint: 'rgba(246, 224, 238, 0.16)',
  },
  amber: {
    cardBg: 'linear-gradient(155deg, #322419 0%, #241911 100%)',
    cardBorder: '#523B2A',
    innerSurface: 'rgba(255, 244, 224, 0.07)',
    pillBg: 'rgba(255, 242, 220, 0.08)',
    accent: '#D69449',
    waxColor: '#9E5A36',
    textPrimary: '#FDF7EE',
    textSecondary: '#CBB8A3',
    glassTint: 'rgba(252, 236, 212, 0.16)',
  },
  sage: {
    cardBg: 'linear-gradient(155deg, #1B2B23 0%, #13201A 100%)',
    cardBorder: '#314A3D',
    innerSurface: 'rgba(232, 250, 238, 0.07)',
    pillBg: 'rgba(232, 250, 238, 0.08)',
    accent: '#6FA982',
    waxColor: '#487B5B',
    textPrimary: '#F2FAF5',
    textSecondary: '#AEC6B7',
    glassTint: 'rgba(220, 246, 230, 0.16)',
  },
  sky: {
    cardBg: 'linear-gradient(155deg, #192438 0%, #121A2A 100%)',
    cardBorder: '#304361',
    innerSurface: 'rgba(230, 242, 255, 0.07)',
    pillBg: 'rgba(230, 242, 255, 0.08)',
    accent: '#6E9FD4',
    waxColor: '#456D9E',
    textPrimary: '#F3F8FE',
    textSecondary: '#AEBFCF',
    glassTint: 'rgba(218, 236, 255, 0.16)',
  },
  rose: {
    cardBg: 'linear-gradient(155deg, #381C26 0%, #29131C 100%)',
    cardBorder: '#5B3140',
    innerSurface: 'rgba(255, 236, 242, 0.07)',
    pillBg: 'rgba(255, 236, 242, 0.08)',
    accent: '#DE738C',
    waxColor: '#A33E5A',
    textPrimary: '#FFF5F8',
    textSecondary: '#D2B0BC',
    glassTint: 'rgba(255, 224, 235, 0.16)',
  },
};

const SLIP_COLORS: Record<JarNote['paperTint'], string> = {
  cream: '#FAF1DF',
  blush: '#F7D7DF',
  lavender: '#E5DAF4',
  peach: '#FBE0CE',
  sage: '#D9EBDD',
};

// Base decorative mosaic slips inside the jar so it looks richly filled like the reel
const BASE_SLIPS: { x: number; y: number; w: number; h: number; r: number; fill: string; heart?: boolean }[] = [
  { x: 42, y: 122, w: 30, h: 17, r: -14, fill: '#FAF1DF' },
  { x: 68, y: 124, w: 32, h: 17, r: 9, fill: '#F7D7DF', heart: true },
  { x: 96, y: 120, w: 28, h: 17, r: -8, fill: '#E5DAF4' },
  { x: 118, y: 124, w: 24, h: 16, r: 16, fill: '#FBE0CE' },
  { x: 38, y: 106, w: 32, h: 16, r: 11, fill: '#FBE0CE' },
  { x: 66, y: 108, w: 30, h: 17, r: -11, fill: '#FAF1DF' },
  { x: 94, y: 106, w: 32, h: 16, r: 7, fill: '#F7D7DF', heart: true },
  { x: 120, y: 108, w: 24, h: 16, r: -15, fill: '#FAF1DF' },
  { x: 42, y: 90, w: 31, h: 16, r: -6, fill: '#E5DAF4', heart: true },
  { x: 70, y: 92, w: 33, h: 16, r: 13, fill: '#FAF1DF' },
  { x: 100, y: 90, w: 30, h: 16, r: -9, fill: '#FBE0CE' },
  { x: 46, y: 74, w: 29, h: 16, r: 15, fill: '#F7D7DF' },
  { x: 74, y: 76, w: 32, h: 16, r: -8, fill: '#FAF1DF', heart: true },
  { x: 102, y: 73, w: 26, h: 18, r: 11, fill: '#FFFDF8', heart: true }, // crisp top-right heart square
];

type AnimStage = 'idle' | 'open' | 'seal' | 'drop';

const SealGlyph: React.FC<{ icon: MemoryJar['sealIcon']; size?: number }> = ({
  icon,
  size = 13,
}) => {
  if (icon === 'star') return <Star size={size} fill="currentColor" />;
  if (icon === 'sparkle') return <Sparkles size={size} />;
  return <Heart size={size} fill="currentColor" />;
};

export const AnimatedJarCard: React.FC<AnimatedJarCardProps> = ({
  jar,
  onAddNote,
  onDeleteNote,
  onDeleteJar,
  compact = false,
}) => {
  const palette = JAR_THEMES[jar.themeColor] || JAR_THEMES.plum;
  const [input, setInput] = useState('');
  const [unlockDate, setUnlockDate] = useState('');
  const [showDateInput, setShowDateInput] = useState(jar.id === 'jar-future');

  // Envelope-to-Jar animation choreography state
  const [animStage, setAnimStage] = useState<AnimStage>('idle');
  const [animText, setAnimText] = useState('');
  const [corkPopping, setCorkPopping] = useState(false);

  // Pull-one-out & Open-jar modals
  const [pulledNote, setPulledNote] = useState<JarNote | null>(null);
  const [peekLocked, setPeekLocked] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerQuery, setDrawerQuery] = useState('');

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const totalCount = jar.baseCountOffset + jar.notes.length;

  const triggerAddAnimation = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || animStage !== 'idle') return;

    const chosenUnlock = unlockDate.trim() || undefined;
    setAnimText(trimmed);
    setInput('');
    setUnlockDate('');
    setAnimStage('open');

    // Clear previous timers
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    // Stage 2: Fold flap & stamp wax seal
    const t1 = window.setTimeout(() => {
      setAnimStage('seal');
    }, 760);

    // Stage 3: Lift cork stopper & drop sealed envelope into open jar mouth
    const t2 = window.setTimeout(() => {
      setCorkPopping(true);
      setAnimStage('drop');
    }, 1480);

    // Stage 4: Settle inside jar, increment counter & append note pill
    const t3 = window.setTimeout(() => {
      onAddNote(jar.id, trimmed, chosenUnlock);
      setAnimStage('idle');
    }, 2340);

    const t4 = window.setTimeout(() => {
      setCorkPopping(false);
    }, 3450);

    timersRef.current.push(t1, t2, t3, t4);
  };

  const handlePullOne = () => {
    if (jar.notes.length === 0) return;
    setCorkPopping(true);
    setPeekLocked(false);
    const pool =
      jar.notes.length > 1 && pulledNote
        ? jar.notes.filter((n) => n.id !== pulledNote.id)
        : jar.notes;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    window.setTimeout(() => {
      setPulledNote(picked);
    }, 240);
    window.setTimeout(() => {
      setCorkPopping(false);
    }, 1900);
  };

  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10));
  const isNoteLocked = (note: JarNote) => Boolean(note.unlockDate && note.unlockDate > todayIso);

  const filteredDrawerNotes = useMemo(() => {
    if (!drawerQuery.trim()) return jar.notes;
    const q = drawerQuery.toLowerCase();
    return jar.notes.filter((n) => n.text.toLowerCase().includes(q));
  }, [jar.notes, drawerQuery]);

  // Combine base slips with user's actual newest slips on top
  const visibleSlips = useMemo(() => {
    const baseCount = Math.min(BASE_SLIPS.length, Math.max(4, Math.round(totalCount / 14)));
    const extra = jar.notes.slice(0, 4).map((n, idx) => ({
      x: 50 + ((idx * 27) % 62),
      y: 66 + (idx % 2) * 8,
      w: 28,
      h: 15,
      r: n.tilt,
      fill: SLIP_COLORS[n.paperTint],
      heart: idx === 0,
    }));
    return [...BASE_SLIPS.slice(0, baseCount), ...extra];
  }, [jar.notes, totalCount]);

  return (
    <div
      className="rounded-[24px] p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between gap-4"
      style={{
        background: palette.cardBg,
        border: `1px solid ${palette.cardBorder}`,
        boxShadow: 'var(--shadow-card)',
        color: palette.textPrimary,
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: palette.innerSurface, color: palette.accent }}
          >
            <SealGlyph icon={jar.sealIcon} size={16} />
          </span>
          <div className="min-w-0">
            <h2 className="font-serif-display text-[25px] leading-tight truncate">
              {jar.name}
            </h2>
            <p className="text-[11.5px] truncate" style={{ color: palette.textSecondary }}>
              {jar.subtitle}
            </p>
          </div>
        </div>

        {onDeleteJar && (
          <button
            type="button"
            onClick={() => onDeleteJar(jar.id)}
            title="Delete jar"
            aria-label={`Delete ${jar.name}`}
            className="w-7 h-7 rounded-full flex items-center justify-center opacity-55 hover:opacity-100 hover:bg-white/10 transition-all cursor-pointer shrink-0"
            style={{ color: palette.textSecondary }}
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>

      {/* Main Jar Visual + Counter & Action Controls */}
      <div className="relative flex flex-col sm:flex-row items-center gap-5 py-1">
        {/* Apothecary Glass Jar SVG */}
        <div className="relative w-[178px] h-[176px] shrink-0 flex items-center justify-center">
          <svg
            viewBox="0 0 180 176"
            className="w-full h-full overflow-visible select-none"
            aria-label={`${jar.name} containing ${totalCount} notes`}
          >
            <defs>
              <clipPath id={`jarBodyClip-${jar.id}`}>
                <path d="M58 46 C42 50 32 62 32 78 L32 136 C32 151 44 162 59 162 L121 162 C136 162 148 151 148 136 L148 78 C148 62 138 50 122 46 Z" />
              </clipPath>
              <linearGradient id={`jarGlassSheen-${jar.id}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
                <stop offset="16%" stopColor="#FFFFFF" stopOpacity="0.08" />
                <stop offset="82%" stopColor="#FFFFFF" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.26" />
              </linearGradient>
              <linearGradient id={`corkGrad-${jar.id}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#B8875B" />
                <stop offset="45%" stopColor="#D7A778" />
                <stop offset="100%" stopColor="#9C6E46" />
              </linearGradient>
            </defs>

            {/* Soft jar table shadow */}
            <ellipse cx="90" cy="166" rx="54" ry="6.5" fill="#000000" opacity="0.34" />

            {/* Cork Stopper (Lifts & tilts during add / pull!) */}
            <g className={corkPopping ? 'animate-cork-pop' : ''}>
              <path
                d="M66 15 C66 12 72 10 90 10 C108 10 114 12 114 15 L110 38 C110 41 102 42 90 42 C78 42 70 41 70 38 Z"
                fill={`url(#corkGrad-${jar.id})`}
                stroke="#855A38"
                strokeWidth="1.1"
              />
              {/* Cork top oval & grain speckles */}
              <ellipse cx="90" cy="14" rx="24" ry="3.8" fill="#E3B98E" opacity="0.72" />
              <circle cx="78" cy="24" r="1.2" fill="#7D5435" opacity="0.5" />
              <circle cx="96" cy="28" r="1.4" fill="#7D5435" opacity="0.45" />
              <circle cx="86" cy="33" r="1.1" fill="#7D5435" opacity="0.45" />
              <circle cx="104" cy="22" r="1.0" fill="#7D5435" opacity="0.42" />
            </g>

            {/* Jar Back Glass Silhouette */}
            <path
              d="M62 34 L118 34 L118 46 C136 50 148 62 148 78 L148 136 C148 151 136 162 121 162 L59 162 C44 162 32 151 32 136 L32 78 C32 62 44 50 62 46 Z"
              fill={palette.glassTint}
            />

            {/* Folded Pastel Paper Notes Packed Inside Jar */}
            <g clipPath={`url(#jarBodyClip-${jar.id})`}>
              {visibleSlips.map((slip, idx) => (
                <g
                  key={idx}
                  transform={`translate(${slip.x}, ${slip.y}) rotate(${slip.r})`}
                >
                  <rect
                    x="0"
                    y="0"
                    width={slip.w}
                    height={slip.h}
                    rx="2.6"
                    fill={slip.fill}
                    stroke="rgba(59, 41, 48, 0.16)"
                    strokeWidth="0.8"
                  />
                  {/* Folded crease line */}
                  <path
                    d={`M1 2 L${slip.w / 2} ${slip.h * 0.56} L${slip.w - 1} 2`}
                    fill="none"
                    stroke="rgba(59, 41, 48, 0.12)"
                    strokeWidth="0.7"
                  />
                  {slip.heart && (
                    <circle
                      cx={slip.w / 2}
                      cy={slip.h * 0.55}
                      r="2.2"
                      fill={palette.waxColor}
                      opacity="0.85"
                    />
                  )}
                </g>
              ))}
            </g>

            {/* Glass Front Sheen, Curved Shoulder Reflections & Neck Rim */}
            <path
              d="M62 34 L118 34 L118 46 C136 50 148 62 148 78 L148 136 C148 151 136 162 121 162 L59 162 C44 162 32 151 32 136 L32 78 C32 62 44 50 62 46 Z"
              fill={`url(#jarGlassSheen-${jar.id})`}
              stroke="rgba(255, 255, 255, 0.36)"
              strokeWidth="1.6"
            />
            {/* Glass Lip / Neck Ring */}
            <rect
              x="58"
              y="32"
              width="64"
              height="6.5"
              rx="3.2"
              fill="rgba(255,255,255,0.2)"
              stroke="rgba(255,255,255,0.44)"
              strokeWidth="1.2"
            />
            {/* Left Vertical Glass Highlight */}
            <path
              d="M42 74 C40 94 40 124 43 142"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.42"
            />
            {/* Shoulder Highlight */}
            <path
              d="M52 55 C47 59 44 64 43 70"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.52"
            />
          </svg>
        </div>

        {/* Counter + Stacked Actions (Matches velvet__journeys layout!) */}
        <div className="flex-1 flex flex-col items-center sm:items-start text-center sm:text-left">
          <div className="font-serif-display text-[48px] leading-none tabular-nums">
            {totalCount}
          </div>
          <p className="text-[12.5px] font-medium mt-1" style={{ color: palette.textSecondary }}>
            {jar.id === 'jar-gratitude'
              ? 'good things in your jar'
              : jar.id === 'jar-future'
              ? 'letters sealed for future you'
              : 'notes tucked in your jar'}
          </p>

          <div className="flex flex-col gap-2 w-full max-w-[185px] mt-4">
            <button
              type="button"
              onClick={handlePullOne}
              disabled={jar.notes.length === 0}
              className="w-full py-2 px-4 rounded-full text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all hover:brightness-110 active:scale-[0.97] disabled:opacity-40 cursor-pointer"
              style={{
                backgroundColor: palette.innerSurface,
                border: `1px solid ${palette.cardBorder}`,
                color: palette.textPrimary,
              }}
            >
              <Shuffle size={12} />
              <span>Pull one out</span>
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="w-full py-2 px-4 rounded-full text-[12px] font-semibold transition-all hover:brightness-110 active:scale-[0.97] cursor-pointer"
              style={{
                backgroundColor: palette.innerSurface,
                border: `1px solid ${palette.cardBorder}`,
                color: palette.textPrimary,
              }}
            >
              Open the jar
            </button>
          </div>
        </div>

        {/* ANIMATED PARCHMENT ENVELOPE OVERLAY (Reel 2 Choreography!) */}
        {animStage !== 'idle' && (
          <div
            className={`pointer-events-none absolute left-1/2 top-1/2 z-30 ${
              animStage === 'drop'
                ? 'animate-envelope-drop'
                : 'animate-modal-pop -translate-x-1/2 -translate-y-1/2'
            }`}
            style={{ width: 238, height: 156 }}
          >
            <div className="relative w-full h-full">
              {/* Envelope Back & Open Top Flap */}
              <svg viewBox="0 0 240 156" className="w-full h-full drop-shadow-xl overflow-visible">
                {/* Back inner cream paper */}
                <rect x="10" y="34" width="220" height="114" rx="10" fill="#EADBC4" />

                {/* Open Flap (visible during 'open' stage) */}
                {animStage === 'open' && (
                  <polygon
                    points="10,38 120,-18 230,38"
                    fill="#F3E5CF"
                    stroke="#DFCCB0"
                    strokeWidth="1.2"
                  />
                )}

                {/* White Note Card Peeking Out During Open Stage */}
                <g
                  style={{
                    transform:
                      animStage === 'open' ? 'translateY(-14px)' : 'translateY(16px)',
                    opacity: animStage === 'open' ? 1 : 0,
                    transition: 'transform 380ms cubic-bezier(0.23, 1, 0.32, 1), opacity 260ms ease',
                  }}
                >
                  <rect
                    x="26"
                    y="10"
                    width="188"
                    height="96"
                    rx="7"
                    fill="#FFFDFB"
                    stroke="#E7DAC7"
                    strokeWidth="1"
                  />
                  <text
                    x="120"
                    y="32"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="700"
                    letterSpacing="1.4"
                    fill="#9D837B"
                  >
                    {jar.eyebrow}
                  </text>
                  <foreignObject x="36" y="38" width="168" height="58">
                    <div
                      style={{
                        fontFamily: '"Instrument Serif", Georgia, serif',
                        fontStyle: 'italic',
                        fontSize: '17px',
                        lineHeight: '1.2',
                        color: '#3B2A2E',
                        textAlign: 'center',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                      }}
                    >
                      {animText}
                    </div>
                  </foreignObject>
                </g>

                {/* Front Envelope Pocket */}
                <path
                  d="M10 42 L120 102 L230 42 L230 138 C230 144 225 148 219 148 L21 148 C15 148 10 144 10 138 Z"
                  fill="#F7ECDA"
                  stroke="#E1CFAF"
                  strokeWidth="1.2"
                />
                <path d="M12 146 L94 88 M228 146 L146 88" stroke="#E4D3B7" strokeWidth="1" />

                {/* Closed Top Flap + Shimmering V-Seam during 'seal' and 'drop' */}
                {(animStage === 'seal' || animStage === 'drop') && (
                  <g>
                    <polygon
                      points="10,40 120,104 230,40"
                      fill="#F2E2C9"
                      stroke="#DFC9A8"
                      strokeWidth="1.3"
                    />
                    <path
                      d="M14 42 L120 102 L226 42"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      className="animate-seam-shimmer"
                    />
                  </g>
                )}
              </svg>

              {/* Wax Seal Stamp */}
              {(animStage === 'seal' || animStage === 'drop') && (
                <div
                  className="animate-wax-seal absolute left-1/2 top-[65%] w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg"
                  style={{
                    backgroundColor: palette.waxColor,
                    border: '2px solid rgba(255,255,255,0.28)',
                  }}
                >
                  <SealGlyph icon={jar.sealIcon} size={16} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Input + Optional Future Unlock Date + Bright Accent CTA */}
      <form onSubmit={triggerAddAnimation} className="space-y-2">
        <div className="flex items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={jar.placeholder}
            disabled={animStage !== 'idle'}
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl text-[12.5px] outline-none placeholder:opacity-60"
            style={{
              backgroundColor: palette.innerSurface,
              border: `1px solid ${palette.cardBorder}`,
              color: palette.textPrimary,
            }}
          />
          <button
            type="button"
            onClick={() => setShowDateInput((v) => !v)}
            title="Seal until a future date (optional)"
            aria-label="Set future unlock date"
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors hover:bg-white/10 cursor-pointer"
            style={{
              backgroundColor: showDateInput || unlockDate ? palette.accent : palette.innerSurface,
              color: '#FFFFFF',
              border: `1px solid ${palette.cardBorder}`,
            }}
          >
            <Calendar size={14} />
          </button>
          <button
            type="submit"
            disabled={!input.trim() || animStage !== 'idle'}
            className="px-4 h-9 rounded-xl text-[12.5px] font-semibold text-white transition-transform duration-150 hover:brightness-110 active:scale-[0.97] disabled:opacity-45 cursor-pointer shrink-0 shadow-sm"
            style={{ backgroundColor: palette.accent }}
          >
            Add
          </button>
        </div>

        {showDateInput && (
          <div className="flex items-center gap-2 text-[11.5px]" style={{ color: palette.textSecondary }}>
            <Lock size={11} />
            <span>Unlock on (optional):</span>
            <input
              type="date"
              value={unlockDate}
              onChange={(e) => setUnlockDate(e.target.value)}
              className="px-2.5 py-1 rounded-lg text-[11.5px] outline-none"
              style={{
                backgroundColor: palette.innerSurface,
                border: `1px solid ${palette.cardBorder}`,
                color: palette.textPrimary,
              }}
            />
          </div>
        )}
      </form>

      {/* Saved Note Pills List (matching velvet__journeys stacked pills with ×) */}
      {!compact && (
        <div className="space-y-1.5">
          {jar.notes.slice(0, 4).map((note) => {
            const locked = isNoteLocked(note);
            return (
              <div
                key={note.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[12px]"
                style={{
                  backgroundColor: palette.pillBg,
                  border: `1px solid ${palette.cardBorder}`,
                }}
              >
                <span className="truncate flex items-center gap-1.5">
                  {locked && <Lock size={11} style={{ color: palette.accent }} />}
                  <span>
                    {locked
                      ? `Sealed letter · opens ${note.unlockDate}`
                      : note.text}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteNote(jar.id, note.id)}
                  title="Remove note"
                  aria-label="Remove note"
                  className="opacity-55 hover:opacity-100 cursor-pointer shrink-0"
                  style={{ color: palette.textSecondary }}
                >
                  <X size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Pulled Note Parchment Letter Modal */}
      {pulledNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setPulledNote(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-slip-pull w-full max-w-md rounded-[24px] p-6 sm:p-7 text-center relative"
            style={{
              backgroundColor: '#FAF2E3',
              color: '#382A26',
              border: '1px solid #E5D4BA',
              boxShadow: '0 24px 48px -12px rgba(0,0,0,0.45)',
            }}
          >
            <div
              className="w-11 h-11 rounded-full mx-auto -mt-11 mb-3 flex items-center justify-center text-white shadow-md"
              style={{ backgroundColor: palette.waxColor }}
            >
              <SealGlyph icon={jar.sealIcon} size={17} />
            </div>

            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#8E776C]">
              {jar.eyebrow} · {pulledNote.createdAt}
            </p>

            {isNoteLocked(pulledNote) && !peekLocked ? (
              <div className="my-6 space-y-3">
                <Lock size={24} className="mx-auto text-[#9A7A6C]" />
                <p className="font-serif-display text-[26px] leading-snug">
                  Sealed until {pulledNote.unlockDate}
                </p>
                <p className="text-[12.5px] text-[#7A6860]">
                  A letter tucked away for your future self.
                </p>
                <button
                  type="button"
                  onClick={() => setPeekLocked(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold bg-[#382A26]/10 hover:bg-[#382A26]/15 cursor-pointer"
                >
                  <Unlock size={12} /> Break seal early
                </button>
              </div>
            ) : (
              <p className="font-serif-display italic text-[30px] leading-snug my-5 text-[#2E211E]">
                “{pulledNote.text}”
              </p>
            )}

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={handlePullOne}
                className="px-4 py-2 rounded-full text-[12px] font-semibold bg-[#382A26]/10 hover:bg-[#382A26]/15 cursor-pointer"
              >
                Pull another
              </button>
              <button
                type="button"
                onClick={() => setPulledNote(null)}
                className="px-5 py-2 rounded-full text-[12px] font-semibold text-white cursor-pointer"
                style={{ backgroundColor: palette.waxColor }}
              >
                Tuck back in jar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Open The Jar Full Gallery Modal */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-pop w-full max-w-lg max-h-[82vh] flex flex-col rounded-[24px] p-6"
            style={{
              background: palette.cardBg,
              border: `1px solid ${palette.cardBorder}`,
              color: palette.textPrimary,
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: palette.accent }}>
                  {jar.eyebrow}
                </p>
                <h3 className="font-serif-display text-[30px] leading-tight">
                  {jar.name} ({totalCount})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div
              className="flex items-center gap-2 px-3 py-2 rounded-xl mb-3"
              style={{ backgroundColor: palette.innerSurface, border: `1px solid ${palette.cardBorder}` }}
            >
              <Search size={13} style={{ color: palette.textSecondary }} />
              <input
                value={drawerQuery}
                onChange={(e) => setDrawerQuery(e.target.value)}
                placeholder="Search inside this jar..."
                className="flex-1 bg-transparent text-[12.5px] outline-none"
                style={{ color: palette.textPrimary }}
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {filteredDrawerNotes.length === 0 ? (
                <p className="text-center py-8 text-[13px]" style={{ color: palette.textSecondary }}>
                  No notes found yet — drop your first folded note in!
                </p>
              ) : (
                filteredDrawerNotes.map((note) => {
                  const locked = isNoteLocked(note);
                  return (
                    <div
                      key={note.id}
                      className="p-3.5 rounded-2xl flex items-start justify-between gap-3"
                      style={{ backgroundColor: palette.pillBg, border: `1px solid ${palette.cardBorder}` }}
                    >
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-semibold flex items-center gap-1.5" style={{ color: palette.textSecondary }}>
                          <span>{note.createdAt}</span>
                          {locked && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] text-white" style={{ backgroundColor: palette.accent }}>
                              <Lock size={9} /> Unlocks {note.unlockDate}
                            </span>
                          )}
                        </div>
                        <p className="font-serif-display text-[20px] leading-snug mt-1">
                          {locked ? 'Sealed for your future self...' : note.text}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(jar.id, note.id)}
                        title="Delete note"
                        className="opacity-50 hover:opacity-100 cursor-pointer pt-1"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
