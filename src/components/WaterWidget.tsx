import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';

interface WaterWidgetProps {
  glasses: number;
  goal: number;
  onPour: () => void;
  onRemove: () => void;
  onReset: () => void;
}

export const WaterWidget: React.FC<WaterWidgetProps> = ({
  glasses,
  goal,
  onPour,
  onRemove,
  onReset,
}) => {
  const [pourKey, setPourKey] = useState(0);
  const [pouring, setPouring] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handlePour = () => {
    setPourKey((k) => k + 1);
    setPouring(true);
    onPour();
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setPouring(false), 1080);
  };

  const ratio = Math.min(1, glasses / Math.max(1, goal));
  // Glass interior liquid range: bottom inner floor y=150, max fill near rim y=46
  const waterTopY = 150 - ratio * 102;
  const splashY = Math.min(148, Math.max(48, waterTopY + 2));

  return (
    <div className="soft-card p-5 flex flex-col justify-between relative overflow-hidden">
      {/* Subtle cool aqua ambient glow at bottom */}
      <div
        className="absolute inset-x-0 bottom-0 h-32 pointer-events-none opacity-40"
        style={{
          background:
            'linear-gradient(180deg, rgba(169,206,232,0) 0%, rgba(140,192,228,0.42) 100%)',
        }}
      />

      {/* Header */}
      <div className="relative z-10 flex items-start justify-between">
        <div>
          <h2
            className="font-serif-display text-[25px] leading-none"
            style={{ color: 'var(--ink-primary)' }}
          >
            Drink water
          </h2>
          <p className="text-[12px] mt-1 font-medium tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
            <strong style={{ color: 'var(--ink-primary)' }}>
              {glasses} of {goal}
            </strong>{' '}
            glasses {glasses >= goal ? '· Hydrated' : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          title="Reset water count"
          aria-label="Reset water count"
          className="w-7 h-7 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] active:scale-95 cursor-pointer"
          style={{ color: 'var(--ink-muted)' }}
        >
          <RotateCcw size={12} />
        </button>
      </div>

      {/* Realistic Crystal Glass Tumbler + Properly Anchored Pouring Carafe */}
      <div className="relative z-10 flex items-center justify-center my-1.5" style={{ height: 174 }}>
        <svg
          width="230"
          height="174"
          viewBox="0 0 230 174"
          className="overflow-visible select-none"
          aria-label={`Water glass ${glasses} of ${goal} glasses full`}
        >
          <defs>
            {/* Inner liquid clipping silhouette (tapered realistic crystal glass) */}
            <clipPath id="realisticGlassClip">
              <path d="M68 38 L152 38 L141.5 148 C140.8 153 136 156 130 156 L90 156 C84 156 79.2 153 78.5 148 Z" />
            </clipPath>

            {/* Water depth gradient */}
            <linearGradient id="waterBodyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9ED4F6" stopOpacity="0.88" />
              <stop offset="32%" stopColor="#6BB2E5" stopOpacity="0.92" />
              <stop offset="78%" stopColor="#4A8ECB" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#3572AD" stopOpacity="0.98" />
            </linearGradient>

            {/* Back meniscus wave gradient */}
            <linearGradient id="waterBackGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#77BCEB" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#4683BC" stopOpacity="0.7" />
            </linearGradient>

            {/* Horizontal refraction & cylindrical glass specular highlight */}
            <linearGradient id="glassCylinderGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
              <stop offset="10%" stopColor="#E6F4FF" stopOpacity="0.22" />
              <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.04" />
              <stop offset="76%" stopColor="#FFFFFF" stopOpacity="0.02" />
              <stop offset="90%" stopColor="#E3F2FD" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.52" />
            </linearGradient>

            {/* Heavy thick glass base refraction */}
            <linearGradient id="thickGlassBase" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D6E9F8" stopOpacity="0.38" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#A9C7DE" stopOpacity="0.52" />
            </linearGradient>

            {/* Pouring stream shimmer */}
            <linearGradient id="pourStreamGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#BCE4FF" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#6BB3E6" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#9ED4F6" stopOpacity="0.7" />
            </linearGradient>

            {/* Ice cube crystal gradient */}
            <linearGradient id="iceFacetGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
              <stop offset="55%" stopColor="#D9F0FF" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#97CAF0" stopOpacity="0.45" />
            </linearGradient>

            {/* Soft ground caustic shadow */}
            <radialGradient id="glassCausticShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#5C9AD0" stopOpacity="0.28" />
              <stop offset="60%" stopColor="#6BA2CE" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#6BA2CE" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Ground Contact Shadow + Caustic Light Pool */}
          <ellipse cx="110" cy="164" rx="46" ry="7.5" fill="url(#glassCausticShadow)" />
          <ellipse cx="110" cy="162.5" rx="31" ry="3.2" fill="#2F5982" opacity="0.14" />

          {/* Back Rim of Glass (behind liquid) */}
          <ellipse
            cx="110"
            cy="37"
            rx="44"
            ry="5.2"
            fill="rgba(225, 241, 253, 0.28)"
            stroke="#BDD3E4"
            strokeWidth="1.2"
          />

          {/* Glass Rear Wall Tint */}
          <path
            d="M66 37 L154 37 L143 153 C142.2 158.5 137 162 130.5 162 L89.5 162 C83 162 77.8 158.5 77 153 Z"
            fill="rgba(218, 237, 252, 0.24)"
          />

          {/* Clipped Liquid Body, 3D Meniscus Waves, Ice Cubes & Rising Bubbles */}
          <g clipPath="url(#realisticGlassClip)">
            <g
              style={{
                transform: `translateY(${waterTopY}px)`,
                transition: 'transform 680ms cubic-bezier(0.23, 1, 0.32, 1)',
              }}
            >
              {/* Back subtle darker wave for depth */}
              <g className="animate-water-wave-back">
                <path
                  d="M0 3 Q16 -2 32 3 T64 3 T96 3 T128 3 T160 3 T192 3 T224 3 L224 165 L0 165 Z"
                  fill="url(#waterBackGrad)"
                />
              </g>

              {/* Floating Faceted Ice Cubes (partially submerged for realism) */}
              {glasses > 0 && (
                <g className="animate-ice">
                  {/* Left Ice Cube */}
                  <g transform="translate(83, -4) rotate(-13)">
                    <rect
                      x="0"
                      y="0"
                      width="19"
                      height="17"
                      rx="4"
                      fill="url(#iceFacetGrad)"
                      stroke="#FFFFFF"
                      strokeWidth="0.9"
                      strokeOpacity="0.85"
                    />
                    <path d="M3 4 L12 4 L9 8 L3 8 Z" fill="#FFFFFF" opacity="0.55" />
                  </g>
                  {/* Center Ice Cube */}
                  <g transform="translate(103, -2) rotate(9)">
                    <rect
                      x="0"
                      y="0"
                      width="20"
                      height="18"
                      rx="4.2"
                      fill="url(#iceFacetGrad)"
                      stroke="#FFFFFF"
                      strokeWidth="0.95"
                      strokeOpacity="0.9"
                    />
                    <path d="M3 3.5 L14 3.5 L11 8 L3 7 Z" fill="#FFFFFF" opacity="0.62" />
                    <path d="M13 11 L17 11 L16 15 L12 15 Z" fill="#B5DDF9" opacity="0.5" />
                  </g>
                  {/* Right Ice Cube */}
                  <g transform="translate(123, 1) rotate(-7)">
                    <rect
                      x="0"
                      y="0"
                      width="16"
                      height="15"
                      rx="3.5"
                      fill="url(#iceFacetGrad)"
                      stroke="#FFFFFF"
                      strokeWidth="0.85"
                      strokeOpacity="0.8"
                    />
                    <path d="M3 3 L10 3 L8 6.5 L3 6.5 Z" fill="#FFFFFF" opacity="0.52" />
                  </g>
                </g>
              )}

              {/* Front Primary Liquid Wave */}
              <g className="animate-water-wave-front">
                <path
                  d="M0 5 Q16 0 32 5 T64 5 T96 5 T128 5 T160 5 T192 5 T224 5 L224 165 L0 165 Z"
                  fill="url(#waterBodyGrad)"
                />
              </g>

              {/* Bright 3D Meniscus Rim Highlight */}
              {glasses > 0 && (
                <ellipse
                  cx="110"
                  cy="5"
                  rx="42"
                  ry="4.2"
                  fill="#D6EEFF"
                  opacity="0.58"
                />
              )}

              {/* Subtle Internal Rising Carbonation / Fresh Bubbles */}
              {glasses > 0 && (
                <g fill="#FFFFFF">
                  <circle cx="88" cy="48" r="1.5" opacity="0.65" className="animate-bubble" />
                  <circle
                    cx="116"
                    cy="62"
                    r="1.9"
                    opacity="0.55"
                    className="animate-bubble"
                    style={{ animationDelay: '0.45s' }}
                  />
                  <circle
                    cx="102"
                    cy="78"
                    r="1.3"
                    opacity="0.6"
                    className="animate-bubble"
                    style={{ animationDelay: '0.9s' }}
                  />
                  <circle
                    cx="128"
                    cy="54"
                    r="1.4"
                    opacity="0.5"
                    className="animate-bubble"
                    style={{ animationDelay: '1.2s' }}
                  />
                </g>
              )}
            </g>
          </g>

          {/* Animated Pouring Carafe & Continuous Water Stream (Properly Nested Transform!) */}
          {pouring && (
            <g key={pourKey}>
              {/* Stream arcing cleanly from carafe spout (x=147, y=24) straight into liquid center */}
              <path
                d={`M147 24 Q124 38 112 ${splashY}`}
                stroke="url(#pourStreamGrad)"
                strokeWidth="5.2"
                strokeLinecap="round"
                fill="none"
                className="animate-stream-flow"
              />
              {/* Thin bright specular core inside the pouring stream */}
              <path
                d={`M146 24 Q123 38 111 ${splashY}`}
                stroke="#FFFFFF"
                strokeOpacity="0.65"
                strokeWidth="1.4"
                strokeLinecap="round"
                fill="none"
                className="animate-stream-flow"
              />

              {/* Surface Splash Ripple Ring */}
              <ellipse
                cx="112"
                cy={splashY}
                rx="16"
                ry="3.6"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                className="animate-splash-ripple"
              />
              {/* Tiny splash droplets */}
              <circle cx="102" cy={splashY - 6} r="1.6" fill="#B5E0FF" className="animate-splash-ripple" />
              <circle cx="122" cy={splashY - 5} r="1.3" fill="#FFFFFF" className="animate-splash-ripple" />

              {/* Outer positioning wrapper so CSS transform NEVER overrides placement */}
              <g transform="translate(144, 2)">
                <g className="animate-carafe-pour">
                  {/* Glass Carafe Body */}
                  <path
                    d="M3 20 L11 10 L35 6 L43 37 C44 43 40 48 34 49 L15 51 C9 52 5 48 4 42 L6 24 Z"
                    fill="rgba(227, 243, 255, 0.85)"
                    stroke="#8CBCE0"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  {/* Water inside carafe tilted toward spout */}
                  <path
                    d="M5 24 L38 22 L41 37 C42 42 38 46 33 47 L15 49 C10 49.5 7 46 6 41 Z"
                    fill="#6EB2E3"
                    opacity="0.72"
                  />
                  {/* Carafe glass highlight */}
                  <path
                    d="M14 14 L11 42"
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                  {/* Carafe Handle */}
                  <path
                    d="M36 13 C48 13 51 32 41 38"
                    fill="none"
                    stroke="#8CBCE0"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </g>
              </g>
            </g>
          )}

          {/* Thick Heavy Crystal Glass Base Refraction */}
          <path
            d="M78 148 C79 154 84 156 90 156 L130 156 C136 156 141 154 142 148 L143 153 C142.2 158.5 137 162 130.5 162 L89.5 162 C83 162 77.8 158.5 77 153 Z"
            fill="url(#thickGlassBase)"
          />

          {/* Outer Crystal Glass Cylinder Overlay + Specular Reflections */}
          <path
            d="M66 37 L154 37 L143 153 C142.2 158.5 137 162 130.5 162 L89.5 162 C83 162 77.8 158.5 77 153 Z"
            fill="url(#glassCylinderGrad)"
            stroke="#B9CFE0"
            strokeWidth="1.5"
          />

          {/* Crisp Left Vertical Specular Gloss Strip */}
          <path
            d="M73 46 L82 147"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.58"
          />
          <path
            d="M79 52 L86.5 136"
            stroke="#FFFFFF"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.38"
          />

          {/* Subtle Right Edge Rim Catchlight */}
          <path
            d="M146.5 48 L138.5 144"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.45"
          />

          {/* Chilled Condensation Droplets on Outer Glass when >= 3 glasses */}
          {glasses >= 3 && (
            <g fill="#FFFFFF" opacity="0.68">
              <ellipse cx="88" cy="108" rx="1.4" ry="2.2" />
              <circle cx="94" cy="122" r="1.1" />
              <ellipse cx="129" cy="114" rx="1.2" ry="1.9" />
              <circle cx="124" cy="132" r="1.2" />
            </g>
          )}

          {/* Front Upper Glass Rim Ellipse */}
          <path
            d="M66 37 A44 5.2 0 0 0 154 37"
            fill="none"
            stroke="#DCEAF5"
            strokeWidth="1.7"
          />
          <path
            d="M72 39 A38 4 0 0 0 112 41.5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.8"
          />

          {/* Etched Measurement Ticks on Right Wall */}
          {[58, 78, 98, 118, 136].map((ty, i) => (
            <line
              key={i}
              x1={137 - i * 1.6}
              y1={ty}
              x2={143.5 - i * 1.6}
              y2={ty}
              stroke="#FFFFFF"
              strokeWidth="1.35"
              strokeLinecap="round"
              opacity="0.72"
            />
          ))}
        </svg>
      </div>

      {/* Bottom Controls: [-] and [+ Pour a glass] */}
      <div className="relative z-10 flex items-center gap-2 mt-1">
        <button
          type="button"
          onClick={onRemove}
          disabled={glasses <= 0}
          title="Remove a glass"
          aria-label="Remove a glass"
          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform duration-150 hover:scale-105 active:scale-95 disabled:opacity-40 cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-strong)',
            color: 'var(--ink-secondary)',
          }}
        >
          <Minus size={14} />
        </button>

        <button
          type="button"
          onClick={handlePour}
          className="flex-1 h-9 rounded-full flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-white transition-transform duration-150 hover:brightness-105 active:scale-[0.97] cursor-pointer shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6096C5] focus-visible:ring-offset-2"
          style={{ backgroundColor: 'var(--accent-blue)' }}
        >
          <Plus size={14} strokeWidth={2.4} />
          <span>Pour a glass</span>
        </button>
      </div>
    </div>
  );
};
