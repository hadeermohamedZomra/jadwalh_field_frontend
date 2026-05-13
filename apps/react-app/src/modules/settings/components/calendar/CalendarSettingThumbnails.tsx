/**
 * Pixel-faithful wireframe thumbnails aligned with Schedule settings reference
 * (~120×80 artboard, soft gray fills, overlapping “nested” vs column “stacked”).
 */

import type { ReactNode } from "react";

const G = {
  frameFill: "#F5F6F7",
  frameStroke: "#E1E4EA",
  col: "#E9EBF0",
  colDeep: "#DEE1E8",
  block: "#C4C9D4",
  blockHi: "#B4BAC7",
  ink: "#8B929E",
  /** Accent in thumbnails: neutral black + gray (no brand green). */
  accent: "#111827",
  accentMuted: "#6B7280",
  strikeLine: "#5F6674",
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 120 80" className="h-full w-full" aria-hidden="true">
      <rect
        x="0.75"
        y="0.75"
        width="118.5"
        height="78.5"
        rx="7"
        fill={G.frameFill}
        stroke={G.frameStroke}
        strokeWidth="1.5"
      />
      {children}
    </svg>
  );
}

/** Week view: overlapping event tiles across columns (Nested). */
export function AppointmentNestedThumb() {
  return (
    <Frame>
      {[0, 1, 2].map((i) => {
        const x = 8 + i * 36;
        return (
          <rect
            key={i}
            x={x}
            y={11}
            width="32"
            height="58"
            rx="4"
            fill={G.col}
            stroke="#D8DCE3"
            strokeWidth="1"
          />
        );
      })}
      {/* Column 1: two tiles overlap */}
      <rect x="11" y="22" width="22" height="15" rx="3" fill={G.block} stroke="#F8F9FA" strokeWidth="1" />
      <rect x="19" y="28" width="22" height="15" rx="3" fill={G.blockHi} stroke="#F8F9FA" strokeWidth="1" />
      <rect x="15" y="46" width="20" height="12" rx="2.5" fill={G.block} stroke="#FFF" strokeWidth="1" />

      {/* Column 2 */}
      <rect x="51" y="24" width="20" height="14" rx="3" fill={G.block} stroke="#FFF" strokeWidth="1" />
      <rect x="49" y="36" width="24" height="14" rx="3" fill={G.blockHi} stroke="#FFF" strokeWidth="1" />
      <rect x="54" y="50" width="18" height="11" rx="2" fill={G.block} stroke="#FFF" strokeWidth="1" />

      {/* Column 3: overlap pair */}
      <rect x="86" y="20" width="22" height="16" rx="3" fill={G.blockHi} stroke="#FFF" strokeWidth="1" />
      <rect x="82" y="30" width="24" height="15" rx="3" fill={G.block} stroke="#FFF" strokeWidth="1" />
      <rect x="88" y="48" width="18" height="12" rx="2.5" fill={G.block} stroke="#FFF" strokeWidth="1" />
    </Frame>
  );
}

/** Week view: same columns, tiles only stack — no sideways overlap (Stacked). */
export function AppointmentStackedThumb() {
  return (
    <Frame>
      {[0, 1, 2].map((i) => {
        const x = 8 + i * 36;
        return (
          <rect
            key={i}
            x={x}
            y={11}
            width="32"
            height="58"
            rx="4"
            fill={G.col}
            stroke="#D8DCE3"
            strokeWidth="1"
          />
        );
      })}
      <rect x="12" y="22" width="24" height="11" rx="2.5" fill={G.block} />
      <rect x="12" y="36" width="24" height="11" rx="2.5" fill={G.block} />
      <rect x="12" y="50" width="24" height="11" rx="2.5" fill={G.blockHi} />

      <rect x="48" y="22" width="24" height="11" rx="2.5" fill={G.blockHi} />
      <rect x="48" y="36" width="24" height="11" rx="2.5" fill={G.block} />
      <rect x="48" y="50" width="24" height="11" rx="2.5" fill={G.block} />

      <rect x="84" y="22" width="24" height="11" rx="2.5" fill={G.block} />
      <rect x="84" y="36" width="24" height="11" rx="2.5" fill={G.blockHi} />
      <rect x="84" y="50" width="24" height="11" rx="2.5" fill={G.block} />
    </Frame>
  );
}

/** Static art: dark check badge + two faded bars (“Grayed out” card). */
export function CompletedGrayedThumb() {
  return (
    <Frame>
      <circle cx="17" cy="17" r="7.5" fill={G.accent} />
      <path
        d="M11.75 17.15 L14.45 19.9 L21.45 12"
        stroke="white"
        strokeWidth="1.65"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="12" y="34" width="96" height="9" rx="4.5" fill="#CDD2DA" opacity={0.55} />
      <rect x="12" y="48" width="96" height="9" rx="4.5" fill="#CDD2DA" opacity={0.42} />
    </Frame>
  );
}

/** Static art: gray hollow circle + three struck bars (Strike-through card). */
export function CompletedStrikethroughThumb() {
  return (
    <Frame>
      <circle
        cx="17"
        cy="17"
        r="7"
        fill="white"
        stroke={G.accentMuted}
        strokeWidth="2.25"
      />
      {[
        { y: 31, w: 96 },
        { y: 44, w: 96 },
        { y: 57, w: 56 },
      ].map((row) => (
        <g key={row.y}>
          <rect
            x={12}
            y={row.y}
            width={row.w}
            height="8"
            rx="4"
            fill="#B0B6C2"
          />
          <line
            x1={12}
            y1={row.y + 4}
            x2={12 + row.w}
            y2={row.y + 4}
            stroke={G.strikeLine}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      ))}
    </Frame>
  );
}

/** Day view: three vertical lanes with header chips and stacked “events”. */
export function DayOrientationVerticalThumb() {
  return (
    <Frame>
      {[0, 1, 2].map((i) => {
        const x = 7 + i * 36;
        return (
          <rect
            key={i}
            x={x}
            y={10}
            width="32"
            height="60"
            rx="5"
            fill={G.col}
            stroke="#D8DCE3"
            strokeWidth="1"
          />
        );
      })}
      <rect x="13" y="15" width="20" height="4" rx="2" fill={G.ink} opacity={0.35} />
      <rect x="49" y="15" width="20" height="4" rx="2" fill={G.ink} opacity={0.35} />
      <rect x="85" y="15" width="20" height="4" rx="2" fill={G.ink} opacity={0.35} />

      <rect x="10" y="24" width="26" height="16" rx="3" fill="#FAFAFB" stroke="#D5D8DF" strokeWidth="1" />
      <rect x="46" y="26" width="26" height="20" rx="3" fill="#FAFAFB" stroke="#D5D8DF" strokeWidth="1" />
      <rect x="82" y="22" width="26" height="18" rx="3" fill="#FAFAFB" stroke="#D5D8DF" strokeWidth="1" />

      <rect x="12" y="46" width="22" height="10" rx="2" fill={G.colDeep} opacity={0.9} />
      <rect x="48" y="52" width="22" height="9" rx="2" fill={G.colDeep} opacity={0.9} />
      <rect x="84" y="44" width="22" height="11" rx="2" fill={G.colDeep} opacity={0.9} />
    </Frame>
  );
}

/** Day view: timeline rows (time gutter + horizontal event bars). */
export function DayOrientationHorizontalThumb() {
  return (
    <Frame>
      {[
        { y: 14, gw: 16, ew: 86 },
        { y: 36, gw: 16, ew: 72 },
        { y: 58, gw: 16, ew: 94 },
      ].map((row) => (
        <g key={row.y}>
          <rect
            x="8"
            y={row.y - 2}
            width={row.gw}
            height="14"
            rx="3"
            fill={G.ink}
            opacity={0.28}
          />
          <rect
            x="28"
            y={row.y}
            width={row.ew}
            height="10"
            rx="3"
            fill={G.colDeep}
          />
          <rect
            x="34"
            y={row.y + 3}
            width="36"
            height="4"
            rx="2"
            fill={G.block}
          />
        </g>
      ))}
    </Frame>
  );
}
