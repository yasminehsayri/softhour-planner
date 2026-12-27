import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, Plus, Volume2, VolumeX, X } from 'lucide-react';
import type {
  CustomReminder,
  Habit,
  PrayerId,
  PrayerTimings,
  ScheduleEvent,
  TabId,
  TodayTask,
} from '../types';
import { DEFAULT_PRAYERS, evaluatePrayerStatus } from '../utils/domain';
import { soundEngine } from '../utils/soundEngine';

interface MochiCatCompanionProps {
  todayKey: string;
  customReminders: CustomReminder[];
  prayersToday: Partial<Record<PrayerId, boolean>>;
  prayerTimings: PrayerTimings | null;
  events: ScheduleEvent[];
  tasks: TodayTask[];
  habits: Habit[];
  onAddCustomReminder: (text: string, time?: string) => void;
  onDismissCustomReminder: (id: string) => void;
  onToggleTask: (id: string) => void;
  onToggleHabit: (id: string) => void;
  onNavigateTab: (tab: TabId) => void;
}

interface ConcreteReminder {
  id: string;
  tag: string;
  title: string;
  detail: string;
  urgent: boolean;
  cta: string;
  onAction: () => void;
}

// ============================================================================
// STORYBOOK FLUFFY WHITE KITTEN WITH COZY ROSE SCARF (MATCHES APP AESTHETIC)
// Two expressive poses:
//  1) Cozy Lounge / Playful Belly Roll (exact inspiration pose: big cloud tail,
//     rose knitted scarf, happy ^ ^ eyes, pink toe beans, curled paws)
//  2) Happy Stroll (trotting along bottom edge, fluttering scarf, waving cloud tail)
// ============================================================================
const CozyWhiteCatSVG: React.FC<{
  walking: boolean;
  facingRight: boolean;
  happy: boolean;
}> = ({ walking, facingRight, happy }) => {
  // Show the playful curled belly pose when resting, chatting, or being petted!
  const showPlayfulLounge = !walking || happy;

  return (
    <div
      className={`relative w-[118px] h-[100px] select-none transition-transform duration-300 ${
        happy ? 'animate-cat-hop' : ''
      }`}
      style={{
        transform: facingRight ? 'scaleX(1)' : 'scaleX(-1)',
      }}
    >
      <svg
        width="118"
        height="100"
        viewBox="0 0 128 108"
        className="w-full h-full overflow-visible drop-shadow-[0_4px_10px_rgba(74,45,48,0.14)]"
        aria-hidden="true"
      >
        <defs>
          {/* Soft Pearl-White Fur Gradient with Warm Mocha-Blush Undershadow */}
          <linearGradient id="catFurWhite" x1="0" y1="0" x2="0.15" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="72%" stopColor="#FFF8F6" />
            <stop offset="100%" stopColor="#F2E2E0" />
          </linearGradient>

          <linearGradient id="catTailFur" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#FDF4F2" />
            <stop offset="100%" stopColor="#ECDAD8" />
          </linearGradient>

          {/* Cozy Rose-Berry Scarf matching Pink Soft Mocha & Plum Night */}
          <linearGradient id="catScarfGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DF6D80" />
            <stop offset="55%" stopColor="#C75468" />
            <stop offset="100%" stopColor="#A63F53" />
          </linearGradient>

          <linearGradient id="catScarfTailGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C9566B" />
            <stop offset="100%" stopColor="#9E394C" />
          </linearGradient>

          <radialGradient id="catBlush" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F79EB1" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#F79EB1" stopOpacity="0" />
          </radialGradient>
        </defs>

        {showPlayfulLounge ? (
          /* ==============================================================
             POSE 1: PLAYFUL CURLED BELLY LOUNGE (INSPIRATION POSE!)
             Fluffy white kitten in rose scarf with huge cloud tail & toe beans
             ============================================================== */
          <g className="animate-cat-lounge">
            {/* Soft Ground Shadow */}
            <ellipse cx="64" cy="96" rx="34" ry="5.5" fill="rgba(74, 48, 46, 0.14)" />

            {/* Huge Billowing Cloud-Like Fluffy Tail (Curled up on right) */}
            <g transform="translate(80, 68)">
              <g className="animate-cat-tail">
                <path
                  d="M0 10 C 16 14, 34 2, 34 -22 C 34 -42, 18 -54, 4 -48 C -7 -43, -10 -31, -2 -23 C 4 -17, 13 -21, 12 -10 C 11 -1, 4 2, -3 0 Z"
                  fill="url(#catTailFur)"
                  stroke="#4B3435"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Soft Tail Inner Fluff Detail */}
                <path
                  d="M17 -37 C 24 -30, 26 -14, 18 -4"
                  fill="none"
                  stroke="#EBD6D4"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* Fluffy Rounded Belly & Curled Body */}
            <path
              d="M36 56 C 28 70, 34 89, 54 91 C 72 93, 92 84, 93 68 C 94 56, 85 48, 72 48 C 58 48, 44 48, 36 56 Z"
              fill="url(#catFurWhite)"
              stroke="#4B3435"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Soft Belly Shading */}
            <path
              d="M42 81 C 54 88, 76 86, 86 73"
              fill="none"
              stroke="#EEDBDB"
              strokeWidth="4.2"
              strokeLinecap="round"
            />

            {/* Back Right Little Paw (tucked up with tiny pink toe beans!) */}
            <g transform="translate(81, 61) rotate(14)">
              <ellipse
                cx="0"
                cy="0"
                rx="8.5"
                ry="11"
                fill="#FFFFFF"
                stroke="#4B3435"
                strokeWidth="2.3"
              />
              {/* Tiny Pink Toe Beans */}
              <circle cx="-3" cy="-4.5" r="1.5" fill="#F29BAE" />
              <circle cx="0.5" cy="-5.8" r="1.5" fill="#F29BAE" />
              <circle cx="3.8" cy="-4" r="1.4" fill="#F29BAE" />
              <ellipse cx="0.2" cy="0.5" rx="3.2" ry="2.4" fill="#F29BAE" />
            </g>

            {/* Back Left Little Paw (playfully lifted with pink toe beans!) */}
            <g transform="translate(68, 70) rotate(-14)">
              <g className="animate-cat-paw-wave">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="8.2"
                  ry="10.8"
                  fill="#FFFFFF"
                  stroke="#4B3435"
                  strokeWidth="2.3"
                />
                <circle cx="-3" cy="-4.2" r="1.5" fill="#F29BAE" />
                <circle cx="0.5" cy="-5.5" r="1.5" fill="#F29BAE" />
                <circle cx="3.6" cy="-3.8" r="1.4" fill="#F29BAE" />
                <ellipse cx="0.2" cy="0.6" rx="3.1" ry="2.3" fill="#F29BAE" />
              </g>
            </g>

            {/* Dangling Rose Knitted Scarf Ends (swaying on left!) */}
            <g transform="translate(33, 61)">
              <g className="animate-cat-scarf">
                {/* Back scarf tail */}
                <path
                  d="M-2 0 C -7 10, -8 20, -6 28 L 3 27 C 4 19, 4 10, 5 2 Z"
                  fill="url(#catScarfTailGrad)"
                  stroke="#4B3435"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                {/* Front scarf tail */}
                <path
                  d="M2 -1 C -1 11, -1 21, 1 30 L 12 28 C 12 19, 11 9, 11 0 Z"
                  fill="url(#catScarfGrad)"
                  stroke="#4B3435"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                {/* Knitted rib stitch highlight */}
                <path d="M4 23 L 10 22" stroke="#F4B4C0" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
                <path d="M3 26 L 9.5 25" stroke="#F4B4C0" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
              </g>
            </g>

            {/* Fluffy Kitten Head (Tilted adorably like the inspiration!) */}
            <g transform="translate(46, 40) rotate(-13)">
              {/* Left Ear */}
              <path
                d="M-22 -8 L -27 -27 C -27.5 -30, -24 -31, -21 -29 L -8 -18 Z"
                fill="url(#catFurWhite)"
                stroke="#4B3435"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M-21 -12 L -23.5 -24.5 L -12.5 -17 Z"
                fill="#F6AEB9"
              />

              {/* Right Ear */}
              <path
                d="M8 -18 L 21 -29 C 24 -31, 27.5 -30, 27 -27 L 22 -8 Z"
                fill="url(#catFurWhite)"
                stroke="#4B3435"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M12.5 -17 L 23.5 -24.5 L 21 -12 Z"
                fill="#F6AEB9"
              />

              {/* Fluffy Cheeky Head Silhouette with Soft Fur Tufts */}
              <path
                d="M-24 -6 C -28 -1, -28 6, -24 9 L -27 12 C -22 17, -15 21, 0 21 C 15 21, 22 17, 27 12 L 24 9 C 28 6, 28 -1, 24 -6 C 21 -16, 12 -21, 0 -21 C -12 -21, -21 -16, -24 -6 Z"
                fill="url(#catFurWhite)"
                stroke="#4B3435"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />

              {/* Tiny Fluffy Forehead Tuft */}
              <path
                d="M-5 -20 Q 0 -25 4 -19"
                fill="#FFFFFF"
                stroke="#4B3435"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Soft Airbrushed Rosy Cheeks */}
              <ellipse cx="-16" cy="5.5" rx="6.5" ry="4" fill="url(#catBlush)" />
              <ellipse cx="16" cy="5.5" rx="6.5" ry="4" fill="url(#catBlush)" />

              {/* Happy Curved Smiling Kitten Eyes (^ ^) */}
              <path
                d="M-15 1 C -13 -4, -7 -4, -5 1"
                fill="none"
                stroke="#3D292A"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M5 1 C 7 -4, 13 -4, 15 1"
                fill="none"
                stroke="#3D292A"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Tiny Velvet Pink Nose */}
              <path
                d="M-2.8 3.2 Q 0 1.4 2.8 3.2 Q 0 6.2 -2.8 3.2 Z"
                fill="#EE8B9F"
              />

              {/* Sweet ':3' Cat Smile */}
              <path
                d="M-5.5 7.2 Q -2.8 10.6 0 7.6 Q 2.8 10.6 5.5 7.2"
                fill="none"
                stroke="#3D292A"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Cozy Knitted Rose Scarf Wrapped Around Neck */}
            <path
              d="M27 57 C 37 64, 56 61, 69 49 C 72 46, 68 40, 63 43 C 52 52, 39 54, 30 49 C 25 47, 23 54, 27 57 Z"
              fill="url(#catScarfGrad)"
              stroke="#4B3435"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Soft Scarf Knit Fold Highlight */}
            <path
              d="M34 55 C 45 57, 56 53, 64 46"
              fill="none"
              stroke="#F3ABB8"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.72"
            />

            {/* Two Cute Curled Front Paws Resting Against Scarf */}
            <g transform="translate(68, 53) rotate(12)">
              <g className="animate-cat-paw-wave">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="7.5"
                  ry="6.5"
                  fill="#FFFFFF"
                  stroke="#4B3435"
                  strokeWidth="2.3"
                />
                <path d="M-2 2 L -2 5 M 2 2 L 2 5" stroke="#4B3435" strokeWidth="1.5" strokeLinecap="round" />
              </g>
            </g>
            <g transform="translate(51, 67) rotate(-8)">
              <ellipse
                cx="0"
                cy="0"
                rx="7.5"
                ry="6.5"
                fill="#FFFFFF"
                stroke="#4B3435"
                strokeWidth="2.3"
              />
              <path d="M-2 2 L -2 5 M 2 2 L 2 5" stroke="#4B3435" strokeWidth="1.5" strokeLinecap="round" />
            </g>

            {/* Tiny Floating Rose Heart when petted! */}
            {happy && (
              <g transform="translate(76, 22)">
                <g className="animate-jar-sparkle">
                  <path
                    d="M0 3 C -6 -2, -9 -7, -4.5 -10 C -1.5 -12, 0 -8.5, 0 -8.5 C 0 -8.5, 1.5 -12, 4.5 -10 C 9 -7, 6 -2, 0 3 Z"
                    fill="#DF6D80"
                  />
                </g>
              </g>
            )}
          </g>
        ) : (
          /* ==============================================================
             POSE 2: COZY TROTTING STROLL
             Same fluffy white kitten + rose scarf walking happily across bottom
             ============================================================== */
          <g>
            {/* Soft Ground Shadow */}
            <ellipse cx="64" cy="95" rx="30" ry="5" fill="rgba(74, 48, 46, 0.14)" />

            <g className="animate-cat-bob">
              {/* Huge Plume Cloud-Like White Tail Waving Behind */}
              <g transform="translate(36, 62)">
                <g className="animate-cat-tail">
                  <path
                    d="M2 6 C -14 4, -26 -8, -24 -25 C -22 -40, -8 -47, 2 -41 C 10 -36, 10 -24, 3 -19 C -2 -15, -9 -18, -8 -8 C -7 -1, -2 2, 4 2 Z"
                    fill="url(#catTailFur)"
                    stroke="#4B3435"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M-12 -32 C -18 -25, -18 -12, -10 -4"
                    fill="none"
                    stroke="#EBD6D4"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </g>
              </g>

              {/* Back Far Leg */}
              <g transform="translate(46, 75)">
                <g className="animate-cat-paw-b">
                  <rect
                    x="-5.5"
                    y="0"
                    width="11"
                    height="18"
                    rx="5.5"
                    fill="#F4E7E6"
                    stroke="#4B3435"
                    strokeWidth="2.3"
                  />
                </g>
              </g>

              {/* Front Far Leg */}
              <g transform="translate(78, 75)">
                <g className="animate-cat-paw-a">
                  <rect
                    x="-5.5"
                    y="0"
                    width="11"
                    height="18"
                    rx="5.5"
                    fill="#F4E7E6"
                    stroke="#4B3435"
                    strokeWidth="2.3"
                  />
                </g>
              </g>

              {/* Plump Fluffy White Torso */}
              <path
                d="M36 62 C 36 49, 50 45, 65 46 C 82 47, 92 55, 92 67 C 92 78, 82 84, 64 84 C 46 84, 36 76, 36 62 Z"
                fill="url(#catFurWhite)"
                stroke="#4B3435"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {/* Soft Underbelly Shade */}
              <path
                d="M46 77 C 56 81, 74 81, 82 76"
                fill="none"
                stroke="#EEDBDB"
                strokeWidth="3.8"
                strokeLinecap="round"
              />

              {/* Back Near Leg */}
              <g transform="translate(52, 75)">
                <g className="animate-cat-paw-a">
                  <rect
                    x="-5.5"
                    y="0"
                    width="11"
                    height="18.5"
                    rx="5.5"
                    fill="#FFFFFF"
                    stroke="#4B3435"
                    strokeWidth="2.3"
                  />
                </g>
              </g>

              {/* Front Near Leg */}
              <g transform="translate(83, 75)">
                <g className="animate-cat-paw-b">
                  <rect
                    x="-5.5"
                    y="0"
                    width="11"
                    height="18.5"
                    rx="5.5"
                    fill="#FFFFFF"
                    stroke="#4B3435"
                    strokeWidth="2.3"
                  />
                </g>
              </g>

              {/* Fluttering Rose Scarf Tail Flowing Behind Neck */}
              <g transform="translate(65, 54)">
                <g className="animate-cat-scarf">
                  <path
                    d="M4 0 C -6 4, -15 8, -22 14 L -15 21 C -8 16, 0 11, 8 7 Z"
                    fill="url(#catScarfTailGrad)"
                    stroke="#4B3435"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M2 3 C -6 9, -12 16, -15 24 L -6 27 C -2 19, 3 12, 9 7 Z"
                    fill="url(#catScarfGrad)"
                    stroke="#4B3435"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                </g>
              </g>

              {/* Cozy Rose Scarf Around Neck */}
              <path
                d="M66 53 C 75 61, 90 61, 96 52 C 99 48, 95 42, 90 45 C 84 49, 75 49, 69 45 C 65 43, 62 49, 66 53 Z"
                fill="url(#catScarfGrad)"
                stroke="#4B3435"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M72 52 C 79 55, 87 54, 92 49"
                fill="none"
                stroke="#F3ABB8"
                strokeWidth="1.7"
                strokeLinecap="round"
                opacity="0.72"
              />

              {/* Fluffy Kitten Head Facing Forward-Right */}
              <g transform="translate(85, 34)">
                {/* Left Ear */}
                <path
                  d="M-19 -6 L -22 -24 C -22.5 -27, -19 -28, -16 -26 L -5 -16 Z"
                  fill="url(#catFurWhite)"
                  stroke="#4B3435"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <path d="M-18 -10 L -19 -21.5 L -9.5 -15 Z" fill="#F6AEB9" />

                {/* Right Ear */}
                <path
                  d="M5 -16 L 16 -26 C 19 -28, 22.5 -27, 22 -24 L 19 -6 Z"
                  fill="url(#catFurWhite)"
                  stroke="#4B3435"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <path d="M9.5 -15 L 19 -21.5 L 18 -10 Z" fill="#F6AEB9" />

                {/* Fluffy Cheeky Head */}
                <path
                  d="M-21 -5 C -25 0, -25 6, -21 9 L -24 12 C -19 16, -12 19, 0 19 C 12 19, 19 16, 24 12 L 21 9 C 25 6, 25 0, 21 -5 C 18 -14, 10 -18, 0 -18 C -10 -18, -18 -14, -21 -5 Z"
                  fill="url(#catFurWhite)"
                  stroke="#4B3435"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />

                {/* Soft Rosy Cheeks */}
                <ellipse cx="-12" cy="5.5" rx="5.5" ry="3.4" fill="url(#catBlush)" />
                <ellipse cx="14" cy="5.5" rx="5.5" ry="3.4" fill="url(#catBlush)" />

                {/* Sparkling Dark Blinking Kitten Eyes */}
                <g className="animate-cat-blink">
                  <ellipse cx="-7" cy="0.5" rx="3.4" ry="4" fill="#322022" />
                  <circle cx="-8.1" cy="-0.9" r="1.3" fill="#FFFFFF" />
                  <circle cx="-5.8" cy="1.8" r="0.65" fill="#FFFFFF" opacity="0.85" />

                  <ellipse cx="10.5" cy="0.5" rx="3.4" ry="4" fill="#322022" />
                  <circle cx="9.4" cy="-0.9" r="1.3" fill="#FFFFFF" />
                  <circle cx="11.7" cy="1.8" r="0.65" fill="#FFFFFF" opacity="0.85" />
                </g>

                {/* Velvet Pink Nose */}
                <path
                  d="M-0.6 3.5 Q 2 1.8 4.6 3.5 Q 2 6.2 -0.6 3.5 Z"
                  fill="#EE8B9F"
                />

                {/* Cute ':3' Smile */}
                <path
                  d="M-3 7.2 Q -0.5 10.2 2 7.5 Q 4.5 10.2 7 7.2"
                  fill="none"
                  stroke="#3D292A"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};

export const MochiCatCompanion: React.FC<MochiCatCompanionProps> = ({
  todayKey,
  customReminders,
  prayersToday,
  prayerTimings,
  events,
  tasks,
  habits,
  onAddCustomReminder,
  onDismissCustomReminder,
  onToggleTask,
  onToggleHabit,
  onNavigateTab,
}) => {
  const [posX, setPosX] = useState(118);
  const [facingRight, setFacingRight] = useState(true);
  const [walking, setWalking] = useState(false); // Starts in her iconic playful lounge pose!
  const [openCard, setOpenCard] = useState(false);
  const [activeReminder, setActiveReminder] = useState<ConcreteReminder | null>(null);
  const [meowing, setMeowing] = useState(false);
  const [happy, setHappy] = useState(false);
  const [catMuted, setCatMuted] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [addingNote, setAddingNote] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [draftTime, setDraftTime] = useState('');

  const posXRef = useRef(118);
  const dirRef = useRef(1);
  const walkingRef = useRef(false);
  const reminderCursorRef = useRef(0);

  // Build real concrete reminder queue (Custom reminders + Prayers + Today Events + Carryover + Habits)
  const concreteReminders = useMemo<ConcreteReminder[]>(() => {
    const now = new Date();
    const nowHourDec = now.getHours() + now.getMinutes() / 60;
    const todayDow = now.getDay() === 0 ? 6 : now.getDay() - 1;
    const list: ConcreteReminder[] = [];

    customReminders.forEach((r) => {
      if (!r.done && (!r.date || r.date === todayKey)) {
        list.push({
          id: r.id,
          tag: r.time ? `REMINDER · ${r.time}` : 'PERSONAL REMINDER',
          title: r.text,
          detail: r.time ? `Scheduled for ${r.time}` : 'Added to Mochi’s reminder queue',
          urgent: true,
          cta: 'Done',
          onAction: () => onDismissCustomReminder(r.id),
        });
      }
    });

    DEFAULT_PRAYERS.forEach((p) => {
      const info = evaluatePrayerStatus(p.id, prayersToday, prayerTimings, now);
      if (info.canValidate && info.status !== 'done') {
        list.push({
          id: `prayer-${p.id}`,
          tag: `PRAYER · ${info.timeStr || 'OPEN'}`,
          title: `${p.name} prayer is ready`,
          detail: 'Validate with your Prayer Mat scanner.',
          urgent: true,
          cta: 'Open Prayers',
          onAction: () => onNavigateTab('prayers'),
        });
      }
    });

    events
      .filter((e) => e.dayIndex === todayDow && e.startHour + e.durationHours > nowHourDec)
      .sort((a, b) => a.startHour - b.startHour)
      .slice(0, 2)
      .forEach((ev) => {
        const diffMins = Math.round((ev.startHour - nowHourDec) * 60);
        list.push({
          id: `ev-${ev.id}`,
          tag: `SCHEDULE · ${ev.timeLabel}`,
          title: ev.title,
          detail: diffMins <= 0 ? 'Happening right now' : `Starts in ${diffMins} min`,
          urgent: diffMins <= 30,
          cta: 'Open Calendar',
          onAction: () => onNavigateTab('calendar'),
        });
      });

    tasks
      .filter((t) => !t.done && !t.archived && t.dueDate && t.dueDate < todayKey)
      .slice(0, 1)
      .forEach((t) => {
        list.push({
          id: `carry-${t.id}`,
          tag: 'CARRYOVER TASK',
          title: t.text,
          detail: 'Unfinished from an earlier day',
          urgent: false,
          cta: 'Mark done',
          onAction: () => onToggleTask(t.id),
        });
      });

    habits
      .filter((h) => !h.done)
      .slice(0, 2)
      .forEach((h) => {
        list.push({
          id: `hab-${h.id}`,
          tag: 'DAILY HABIT',
          title: h.name,
          detail: `${h.current}/${h.target} ${h.unit || 'today'}`,
          urgent: false,
          cta: 'Log habit',
          onAction: () => onToggleHabit(h.id),
        });
      });

    return list;
  }, [
    customReminders,
    prayersToday,
    prayerTimings,
    events,
    tasks,
    habits,
    todayKey,
    onDismissCustomReminder,
    onNavigateTab,
    onToggleTask,
    onToggleHabit,
  ]);

  const triggerMeow = useCallback(
    (reminderItem: ConcreteReminder | null) => {
      setActiveReminder(reminderItem);
      setOpenCard(true);
      setHappy(true);
      setMeowing(true);
      if (!catMuted) {
        soundEngine.playMeow(true);
      }
      window.setTimeout(() => setMeowing(false), 950);
      window.setTimeout(() => setHappy(false), 1100);
    },
    [catMuted]
  );

  // Smooth autonomous stroll & cozy lounge loop across bottom edge
  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (hidden || reducedMotion) return;

    let rafId = 0;
    let last = performance.now();
    let timer = 0;
    let nextSwitch = 5.5;

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      timer += dt;

      if (openCard) {
        if (walkingRef.current) {
          walkingRef.current = false;
          setWalking(false);
        }
      } else {
        if (timer > nextSwitch) {
          timer = 0;
          walkingRef.current = !walkingRef.current;
          setWalking(walkingRef.current);
          if (walkingRef.current && Math.random() < 0.35) {
            dirRef.current = -dirRef.current;
            setFacingRight(dirRef.current > 0);
          }
          nextSwitch = walkingRef.current ? 5.5 + Math.random() * 4.5 : 4.5 + Math.random() * 3.5;
        }

        if (walkingRef.current) {
          const minX = 76;
          const maxX = Math.max(220, window.innerWidth - 150);
          const speed = 28;
          let nextX = posXRef.current + dirRef.current * speed * dt;
          if (nextX >= maxX) {
            nextX = maxX;
            dirRef.current = -1;
            setFacingRight(false);
          } else if (nextX <= minX) {
            nextX = minX;
            dirRef.current = 1;
            setFacingRight(true);
          }
          posXRef.current = nextX;
          setPosX(nextX);
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [hidden, openCard]);

  const handleClickCat = () => {
    if (concreteReminders.length > 0) {
      const next = concreteReminders[reminderCursorRef.current % concreteReminders.length];
      reminderCursorRef.current += 1;
      triggerMeow(next);
    } else {
      triggerMeow(null);
    }
  };

  const handleToggleMute = () => {
    const next = !catMuted;
    setCatMuted(next);
    soundEngine.setCatSoundEnabled(!next);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim()) return;
    onAddCustomReminder(draftText.trim(), draftTime || undefined);
    setDraftText('');
    setDraftTime('');
    setAddingNote(false);
  };

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => setHidden(false)}
        aria-label="Show Mochi pet cat"
        className="no-print fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[11.5px] font-semibold shadow-md backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-strong)',
          color: 'var(--accent-rose)',
        }}
      >
        <Bell size={13} />
        <span>Mochi Cat ({concreteReminders.length})</span>
      </button>
    );
  }

  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const cardHalf = 148;
  const catCenterX = posX + 59;
  let shiftX = 0;
  if (catCenterX - cardHalf < 72) {
    shiftX = 72 - (catCenterX - cardHalf);
  } else if (catCenterX + cardHalf > viewportW - 18) {
    shiftX = viewportW - 18 - (catCenterX + cardHalf);
  }

  return (
    <div
      className="no-print pointer-events-none fixed left-0 z-30 ios-cat-pos origin-bottom-left scale-[0.74] md:scale-100"
      style={{ transform: `translate3d(${posX}px, 0, 0)` }}
    >
      {/* Reminder Speech Popover */}
      {openCard && (
        <div
          style={{
            marginLeft: `${shiftX}px`,
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-float)',
          }}
          className="animate-modal-pop pointer-events-auto absolute bottom-[106px] left-1/2 w-[294px] -translate-x-1/2 rounded-3xl p-4"
        >
          <div
            className="flex items-center justify-between gap-2 pb-2"
            style={{ borderBottom: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center gap-1.5">
              <Bell size={13} style={{ color: 'var(--accent-rose)' }} />
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--ink-secondary)' }}>
                {activeReminder ? activeReminder.tag : 'MOCHI CAT REMINDERS'}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleToggleMute}
                title={catMuted ? 'Unmute meow' : 'Mute meow'}
                className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--ink-muted)' }}
              >
                {catMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
              </button>
              <button
                type="button"
                onClick={() => setAddingNote((v) => !v)}
                title="Add custom reminder"
                className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--ink-muted)' }}
              >
                <Plus size={13} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenCard(false);
                  setAddingNote(false);
                }}
                aria-label="Close Mochi popover"
                className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--ink-muted)' }}
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {addingNote ? (
            <form onSubmit={handleAddCustom} className="mt-3 space-y-2">
              <input
                autoFocus
                type="text"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="What should Mochi remind you?"
                className="w-full rounded-xl px-3 py-1.5 text-[12px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-card-soft)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--ink-primary)',
                }}
              />
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={draftTime}
                  onChange={(e) => setDraftTime(e.target.value)}
                  className="rounded-xl px-2.5 py-1 text-[11.5px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card-soft)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--ink-primary)',
                  }}
                />
                <button
                  type="submit"
                  className="ml-auto rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-rose)' }}
                >
                  Save
                </button>
              </div>
            </form>
          ) : activeReminder ? (
            <div className="mt-2.5">
              <p className="text-[13px] font-semibold leading-snug" style={{ color: 'var(--ink-primary)' }}>
                {activeReminder.title}
              </p>
              <p className="mt-1 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                {activeReminder.detail}
              </p>

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    activeReminder.onAction();
                    setOpenCard(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer active:scale-95 transition-transform"
                  style={{ backgroundColor: 'var(--accent-rose)' }}
                >
                  <Check size={12} strokeWidth={2.6} />
                  <span>{activeReminder.cta}</span>
                </button>

                <div className="flex items-center gap-2.5">
                  {concreteReminders.length > 1 && (
                    <button
                      type="button"
                      onClick={handleClickCat}
                      className="text-[11px] font-semibold hover:underline cursor-pointer"
                      style={{ color: 'var(--accent-blue)' }}
                    >
                      Next ({concreteReminders.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setOpenCard(false);
                      setHidden(true);
                    }}
                    className="text-[10.5px] hover:underline cursor-pointer"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    Hide
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-2.5">
              <p className="text-[12px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
                All reminders are clear!
              </p>
              <p className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                Click + above to add a timed reminder — Mochi will meow when it’s time.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Floating "meow…" Bubble */}
      {meowing && (
        <span
          className="animate-xp-float pointer-events-none absolute -top-2 left-14 rounded-full px-2.5 py-0.5 font-serif-display text-[12.5px] shadow-xs whitespace-nowrap"
          style={{
            backgroundColor: '#FFF8FA',
            border: '1px solid #F2C5D2',
            color: '#B84D65',
          }}
        >
          meow…
        </span>
      )}

      {/* Cozy Fluffy White Cat with Rose Scarf Button */}
      <button
        type="button"
        onClick={handleClickCat}
        aria-label={`Mochi pet cat (${concreteReminders.length} active reminders)`}
        title="Click Mochi to pet, hear meow & view your active reminders"
        className="pointer-events-auto relative block h-[100px] w-[118px] cursor-pointer focus-visible:rounded-2xl transition-transform hover:scale-[1.04] active:scale-[0.96]"
      >
        {concreteReminders.length > 0 && !openCard && (
          <span
            className="absolute right-1.5 top-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white shadow-sm tabular-nums"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            {concreteReminders.length}
          </span>
        )}
        <CozyWhiteCatSVG walking={walking} facingRight={facingRight} happy={happy} />
      </button>
    </div>
  );
};
