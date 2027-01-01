import type { CSSProperties } from 'react';
import { cham } from './geo';

/* The NL to SQL storyline diagram: one question travels the whole path.
   Each part carries data-s = the step that explains it (see StoryPin). Sample data. */

const v = (o: Record<string, string | number>) => o as CSSProperties;
const BARS: [string, number][] = [['North', 214], ['East', 168], ['South', 121], ['Central', 86]];

export const ASK_FOCUS: [number, number, number, number][] = [
  [20, 0, 860, 300], [20, 80, 860, 300], [20, 300, 470, 300], [440, 300, 440, 300], [20, 440, 510, 160], [520, 440, 360, 160],
];
/* phones: the question bar and the row of matched terms are too wide to read in one view, so the view travels along them */
export const ASK_PAN: ([[number, number, number, number], [number, number, number, number]] | null)[] = [
  [[26, -8, 440, 430], [434, -8, 440, 430]], [[26, 92, 440, 400], [434, 92, 440, 400]], null, null, null, null,
];

function Node({ x, y, name, cols, idle }: { x: number; y: number; name: string; cols: [string, string]; idle?: boolean }) {
  return (
    <g className={`dt-node st ${idle ? 'idle' : 'on'}`} transform={`translate(${x} ${y})`}>
      <path d={cham(0, 0, 180, 78, 10)} className="dt-node-box" />
      <path d="M0,26 H180" className="dt-node-rule" />
      <text x={13} y={18} className="dt-node-name">{name}</text>
      <circle cx={166} cy={13} r={2.8} className="dt-node-led" />
      <text x={13} y={47} className="dt-node-col">{cols[0]}</text>
      <text x={13} y={64} className="dt-node-col">{cols[1]}</text>
    </g>
  );
}

export default function AskStage() {
  return (
    <svg viewBox="0 0 900 600" className="dt-svg dt-stage-svg" preserveAspectRatio="xMidYMid meet" role="img" aria-label="One question’s path: asked in plain language, mapped to the department’s tables and terms, checked by the control layer, turned into an approved query, answered with its source, and written to a tamper-evident audit record.">
      <defs>
        <pattern id="stg-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="rgba(169,214,255,.09)" /></pattern>
      </defs>
      <rect width="900" height="600" fill="url(#stg-dots)" className="dt-dots" />

      {/* the question, as a point of light, moving to whichever part is being explained */}
      <g className="dt-tok" aria-hidden>
        <circle r={15} className="dt-tok-ring" />
        <circle r={9} className="dt-tok-halo" />
        <circle r={4.2} className="dt-tok-core" />
      </g>

      {/* 01 ask */}
      <g data-s="0" className="dt-part">
        <path d={cham(40, 24, 820, 60, 12)} className="dt-bar" />
        <path d={cham(54, 40, 62, 28, 6)} className="dt-chip-box" />
        <text x={85} y={58} textAnchor="middle" className="dt-chip-t">Ask</text>
        <text x={134} y={61} className="dt-q st">How many grievances are pending over 30 days, by district?</text>
        <rect x={132} y={40} width={640} height={30} className="dt-wipe" />
        <path d={cham(780, 40, 66, 28, 6)} className="dt-chip-box" />
        <text x={813} y={58} textAnchor="middle" className="dt-chip-t">EN</text>
        <text x={40} y={14} className="dt-tag"><tspan className="dt-stepn">01</tspan> · Asked by a section officer, North zone</text>
      </g>

      {/* 02 understand: words → the department's own terms and tables */}
      <g data-s="1" className="dt-part">
        <path d="M245,84 V112" pathLength={1} className="dt-st-wire" />
        <path d="M460,84 V112" pathLength={1} className="dt-st-wire" />
        <path d="M745,84 V112" pathLength={1} className="dt-st-wire" />
        {[
          [40, 250, 'pending', 'open cases'], [325, 270, 'over 30 days', 'age above 30 days'], [630, 230, 'by district', 'district register'],
        ].map(([x, w, a, b], i) => (
          <g key={a as string} className="dt-vocab" style={v({ '--k': i })}>
            <path d={cham(x as number, 112, w as number, 34, 7)} className="dt-vocab-box" />
            <text x={(x as number) + 14} y={134} className="dt-vocab-a">{a}<tspan className="dt-vocab-arrow"> → </tspan><tspan className="dt-vocab-b">{b}</tspan></text>
          </g>
        ))}
        <path d="M165,146 C165,170 240,166 240,186" pathLength={1} className="dt-st-wire" />
        <path d="M460,146 C460,168 260,164 260,186" pathLength={1} className="dt-st-wire" />
        <path d="M745,146 C745,170 540,164 540,186" pathLength={1} className="dt-st-wire" />
        <Node x={150} y={186} name="Grievances" cols={['status · days open', 'district · officer']} />
        <Node x={450} y={186} name="Districts" cols={['name · zone', 'taluks']} />
        <Node x={690} y={196} name="Officers" cols={['role · zone', 'delegated powers']} idle />
        <path d="M330,225 H450" pathLength={1} className="dt-st-wire" />
        <path d="M330,225 H450" pathLength={1} className="dt-st-flow" />
        <text x={860} y={290} textAnchor="end" className="dt-tag"><tspan className="dt-stepn">02</tspan> · Words matched to the department’s own records</text>
      </g>

      {/* 03 check: the control layer, before anything runs */}
      <g data-s="2" className="dt-part">
        <path d="M240,264 V320" pathLength={1} className="dt-st-wire" />
        <path d="M240,264 V320" pathLength={1} className="dt-st-flow" />
        <path d={cham(40, 320, 400, 134, 12)} className="dt-panel" />
        <text x={58} y={344} className="dt-tag ice"><tspan className="dt-stepn">03</tspan> · Checked before anything runs</text>
        {[['Role', 'Section officer'], ['Jurisdiction', 'North zone only'], ['Policy and limits', 'Within allowance'], ['Personal details', 'Masked']].map(([a, b], i) => (
          <g key={a} className={`dt-check ${i === 3 ? 'mask' : ''}`} style={v({ '--k': i })}>
            <circle cx={66} cy={366 + i * 24} r={7} className="dt-check-c" />
            {i < 3 ? <path d={`M62,${366 + i * 24} l3,3 l6,-6`} className="dt-check-t" /> : <path d={`M62,${366 + i * 24} h8`} className="dt-check-t" />}
            <text x={84} y={370 + i * 24} className="dt-check-a">{a}</text>
            <text x={420} y={370 + i * 24} textAnchor="end" className="dt-check-b">{b}</text>
          </g>
        ))}
      </g>

      {/* 04 write and verify the query */}
      <g data-s="3" className="dt-part">
        <path d="M440,387 H470" pathLength={1} className="dt-st-wire" />
        <path d={cham(470, 320, 390, 134, 12)} className="dt-panel" />
        <text x={488} y={344} className="dt-tag ice"><tspan className="dt-stepn">04</tspan> · Query written by AI</text>
        {['SELECT district, COUNT(*) AS pending', 'FROM grievances', "WHERE status = 'open' AND age_days > 30", 'GROUP BY district'].map((l, i) => (
          <text key={l} x={488} y={368 + i * 17} className="dt-sql st" style={v({ '--k': i })}>{l}</text>
        ))}
        <text x={488} y={442} className="dt-plain st">Plain words: open grievances over 30 days, per district</text>
        <g className="dt-approved st">
          <path d={cham(676, 331, 170, 20, 5)} className="dt-approved-box" />
          <text x={761} y={345} textAnchor="middle" className="dt-approved-t">✓ Approved · signed</text>
        </g>
      </g>

      {/* 05 the answer, with its source */}
      <g data-s="4" className="dt-part">
        <path d="M665,454 C665,470 470,462 470,478" pathLength={1} className="dt-st-wire" />
        <path d={cham(40, 478, 470, 108, 12)} className="dt-card" />
        <text x={58} y={500} className="dt-tag"><tspan className="dt-stepn">05</tspan> · Open over 30 days, by district</text>
        {BARS.map(([l, n], i) => (
          <g key={l} style={v({ '--k': i })}>
            <text x={58} y={524 + i * 17} className="dt-res-l">{l}</text>
            <rect x={130} y={516 + i * 17} width={(n / 214) * 190} height={9} className={`dt-barfill st ${i === 0 ? 'top' : ''}`} />
            <text x={330} y={524 + i * 17} className="dt-res-v">{n}</text>
          </g>
        ))}
        <path d="M372,494 V574" className="dt-card-rule" />
        <text x={386} y={512} className="dt-tag">Source</text>
        <text x={386} y={530} className="dt-res-l">Grievance register</text>
        <text x={386} y={552} className="dt-tag">589 records</text>
        <text x={386} y={572} className="dt-tag">Sample data</text>
      </g>

      {/* 06 the audit record */}
      <g data-s="5" className="dt-part">
        <path d="M510,532 H540" pathLength={1} className="dt-st-wire" />
        <path d={cham(540, 478, 320, 108, 12)} className="dt-panel" />
        <text x={558} y={500} className="dt-tag ice"><tspan className="dt-stepn">06</tspan> · Audit record</text>
        {[['10:42:07', 'Question received'], ['10:42:08', 'Checks passed'], ['10:42:08', 'Query approved, signed'], ['10:42:09', 'Answer returned · 589']].map(([a, b], i) => (
          <g key={b} className="dt-log st" style={v({ '--k': i })}>
            <text x={558} y={522 + i * 16} className="dt-log-a">{a}</text>
            <text x={622} y={522 + i * 16} className="dt-log-b">{b}</text>
          </g>
        ))}
        <path d={cham(770, 486, 76, 18, 4)} className="dt-approved-box" />
        <text x={808} y={499} textAnchor="middle" className="dt-approved-t">Sealed</text>
      </g>
    </svg>
  );
}
