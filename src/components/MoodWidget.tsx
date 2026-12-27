import React from 'react';
import type { MoodLevel } from '../types';

interface MoodWidgetProps {
  mood: MoodLevel;
  energy: number;
  onChangeMood: (m: MoodLevel) => void;
  onChangeEnergy: (e: number) => void;
  compact?: boolean;
}

export const MOOD_OPTIONS: { level: MoodLevel; label: string; phrase: string }[] = [
  { level: 0, label: 'Rough', phrase: 'Taking it slow' },
  { level: 1, label: 'Low', phrase: 'A little low' },
  { level: 2, label: 'Okay', phrase: 'Doing okay' },
  { level: 3, label: 'Good', phrase: 'Feeling good' },
  { level: 4, label: 'Great', phrase: 'Feeling great' },
];

export const MoodFaceSvg: React.FC<{ level: MoodLevel; selected: boolean; size?: number }> = ({
  level,
  selected,
  size = 34,
}) => {
  const fill = selected ? '#F6C862' : '#F2D68A';
  const stroke = selected ? '#B97B23' : '#96763C';

  return (
    <svg width={size} height={size} viewBox="0 0 36 36">
      <circle
        cx="18"
        cy="18"
        r="15.5"
        fill={fill}
        stroke={selected ? '#E09B32' : '#E5C675'}
        strokeWidth={selected ? 2 : 1.2}
      />
      {/* Eyes */}
      {level === 0 ? (
        <g stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
          <path d="M11 14 L14.5 16.5" />
          <path d="M14.5 14 L11 16.5" />
          <path d="M21.5 14 L25 16.5" />
          <path d="M25 14 L21.5 16.5" />
        </g>
      ) : level === 4 ? (
        <g stroke={stroke} strokeWidth="1.9" fill="none" strokeLinecap="round">
          <path d="M11 16 Q13 13.5 15 16" />
          <path d="M21 16 Q23 13.5 25 16" />
        </g>
      ) : (
        <g fill={stroke}>
          <circle cx="13" cy="15.5" r="1.7" />
          <circle cx="23" cy="15.5" r="1.7" />
        </g>
      )}

      {/* Subtle rosy cheeks on Good/Great */}
      {level >= 3 && (
        <g fill="#E68B7C" opacity="0.4">
          <ellipse cx="9.5" cy="19.5" rx="2.5" ry="1.4" />
          <ellipse cx="26.5" cy="19.5" rx="2.5" ry="1.4" />
        </g>
      )}

      {/* Mouth */}
      {level === 0 && (
        <path d="M13 24.5 Q18 20.5 23 24.5" stroke={stroke} strokeWidth="1.9" fill="none" strokeLinecap="round" />
      )}
      {level === 1 && (
        <path d="M13.5 23.5 Q18 21.5 22.5 23.5" stroke={stroke} strokeWidth="1.9" fill="none" strokeLinecap="round" />
      )}
      {level === 2 && (
        <line x1="13.5" y1="22.5" x2="22.5" y2="22.5" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
      )}
      {level === 3 && (
        <path d="M13 21.5 Q18 25.5 23 21.5" stroke={stroke} strokeWidth="1.9" fill="none" strokeLinecap="round" />
      )}
      {level === 4 && (
        <path d="M12.5 21 Q18 27 23.5 21" stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

export const MoodWidget: React.FC<MoodWidgetProps> = ({
  mood,
  energy,
  onChangeMood,
  onChangeEnergy,
  compact = false,
}) => {
  const currentOption = MOOD_OPTIONS[mood];

  return (
    <div className={compact ? '' : 'soft-card p-5'}>
      <div className="flex items-baseline justify-between mb-3.5">
        <h2 className="font-serif-display text-[23px] leading-none" style={{ color: 'var(--ink-primary)' }}>
          How do you feel?
        </h2>
        <span className="text-[11.5px] font-medium" style={{ color: '#C48A49' }}>
          {currentOption.phrase}
        </span>
      </div>

      {/* 5 Illustrated Mood Faces */}
      <div className="grid grid-cols-5 gap-1.5 mb-4">
        {MOOD_OPTIONS.map((opt) => {
          const isSelected = mood === opt.level;
          return (
            <button
              key={opt.level}
              onClick={() => onChangeMood(opt.level)}
              className="flex flex-col items-center gap-1 py-1.5 rounded-2xl transition-all cursor-pointer"
              style={{
                backgroundColor: isSelected ? 'var(--bg-pill-active)' : 'transparent',
                transform: isSelected ? 'scale(1.04)' : 'scale(1)',
              }}
            >
              <MoodFaceSvg level={opt.level} selected={isSelected} size={32} />
              <span
                className="text-[10.5px] font-medium"
                style={{ color: isSelected ? 'var(--ink-primary)' : 'var(--ink-secondary)' }}
              >
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Energy Slider */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11.5px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
            How&apos;s your energy?
          </span>
          <span className="text-[11px] font-semibold" style={{ color: 'var(--accent-rose)' }}>
            {energy}%
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={energy}
          onChange={(e) => onChangeEnergy(Number(e.target.value))}
          className="softhour-slider"
          style={{
            background: `linear-gradient(90deg, var(--accent-rose) 0%, var(--accent-rose) ${energy}%, var(--border-subtle) ${energy}%, var(--border-subtle) 100%)`,
          }}
        />
      </div>
    </div>
  );
};
