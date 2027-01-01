'use client';
import type { ReactNode } from 'react';
import { k } from './PinStory';

/* Drawing kit for the platform storylines: graphite blueprint lines, ice-blue ink. */
export const G1 = 'rgba(190,200,220,.14)';
export const G2 = 'rgba(190,200,220,.34)';
export const ICE = '#a9d6ff';
export const BLUE = '#4f9dff';
export const INK = '#eef1f6';
export const MUTED = '#7c8494';
export const PANEL = '#0a0d12';

/** Chamfered rectangle path (top-left and bottom-right corners cut). */
export function cham(x: number, y: number, w: number, h: number, c = 8) {
  return `M${x + c} ${y}H${x + w}V${y + h - c}L${x + w - c} ${y + h}H${x}V${y + c}Z`;
}

/** Faint construction grid with a frame of degree ticks. */
export function Grid({ id }: { id: string }) {
  return (
    <>
      <defs>
        <pattern id={id} width="25" height="25" patternUnits="userSpaceOnUse">
          <path d="M25 0H0V25" fill="none" stroke="rgba(190,200,220,.045)" />
        </pattern>
      </defs>
      <rect width="1000" height="625" fill={`url(#${id})`} />
      {Array.from({ length: 41 }, (_, i) => <line key={i} x1={i * 25} x2={i * 25} y1={0} y2={i % 4 === 0 ? 9 : 5} stroke="rgba(190,200,220,.18)" />)}
    </>
  );
}

/** A labelled node: a ghost outline from the start, ink that draws in over [a,b], label after. */
export function Box({ x, y, w, h, t, s, a, b, hot, c = 8 }: { x: number; y: number; w: number; h: number; t: string; s?: string; a: number; b: number; hot?: boolean; c?: number }) {
  const d = cham(x, y, w, h, c);
  return (
    <g>
      <path d={d} fill={PANEL} stroke={G1} />
      <path d={d} fill="none" stroke={hot ? ICE : G2} strokeWidth={hot ? 1.4 : 1} pathLength={1} className="ps-draw" style={k(a, b)} />
      <g className="ps-fade" style={k(a + (b - a) * 0.55, b + 0.02)}>
        <text x={x + w / 2} y={y + h / 2 + (s ? -7 : 0)} textAnchor="middle" dominantBaseline="middle" className="ps-txt" fontSize={12} fill={INK}>{t}</text>
        {s && <text x={x + w / 2} y={y + h / 2 + 11} textAnchor="middle" dominantBaseline="middle" className="ps-sans" fontSize={12} fill={MUTED}>{s}</text>}
      </g>
    </g>
  );
}

/** A wire: faint base that draws in, plus a moving-dash overlay once it is live. */
export function Wire({ d, a, b, live, color = ICE, back }: { d: string; a: number; b: number; live?: [number, number]; color?: string; back?: boolean }) {
  return (
    <g>
      <path d={d} fill="none" stroke={G2} pathLength={1} className="ps-draw" style={k(a, b)} />
      {live && <path d={d} fill="none" stroke={color} strokeWidth={1.6} className={`${back ? 'ps-flow-r' : 'ps-flow'} ps-fade`} style={k(live[0], live[1])} />}
    </g>
  );
}

/** A packet that rides a path forever, visible while its parent is. */
export function Packet({ path, dur = 2.4, begin = 0, r = 3.2, color = ICE }: { path: string; dur?: number; begin?: number; r?: number; color?: string }) {
  return (
    <g>
      <circle r={r * 2.6} fill={color} opacity={0.14}>
        <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" path={path} />
      </circle>
      <circle r={r} fill={color}>
        <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" path={path} />
      </circle>
    </g>
  );
}

/** Tick inside a ring; the tick draws in over [a,b]. */
export function Tick({ x, y, a, b, r = 11 }: { x: number; y: number; a: number; b: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={PANEL} stroke={G2} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={ICE} pathLength={1} className="ps-draw" style={k(a, b)} />
      <path d={`M${x - r * 0.42} ${y + 0.5}l${r * 0.3} ${r * 0.32}l${r * 0.55} -${r * 0.66}`} fill="none" stroke={ICE} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="ps-draw" style={k(a + (b - a) * 0.4, b + 0.02)} />
    </g>
  );
}

/** A refusal mark: a cross inside a ring. */
export function Cross({ x, y, a, b, r = 11 }: { x: number; y: number; a: number; b: number; r?: number }) {
  const q = r * 0.4;
  return (
    <g className="ps-fade" style={k(a, b)}>
      <circle cx={x} cy={y} r={r} fill={PANEL} stroke="#dfe8f5" strokeWidth={1.2} />
      <path d={`M${x - q} ${y - q}L${x + q} ${y + q}M${x + q} ${y - q}L${x - q} ${y + q}`} stroke="#dfe8f5" strokeWidth={1.8} strokeLinecap="round" />
    </g>
  );
}

export function Label({ x, y, children, a, b, anchor = 'start', size = 11, color = MUTED, sans }: { x: number; y: number; children: ReactNode; a: number; b: number; anchor?: 'start' | 'middle' | 'end'; size?: number; color?: string; sans?: boolean }) {
  return <text x={x} y={y} textAnchor={anchor} className={`${sans ? 'ps-sans' : 'ps-txt'} ps-fade`} fontSize={size} fill={color} style={k(a, b)}>{children}</text>;
}
