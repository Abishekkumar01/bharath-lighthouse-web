import Link from 'next/link';

import { RailMeter } from '../platform/PhoneRail';
/* 06 · Use cases, where officers feel it first: four compact cards (icon, title, one short paragraph),
   four across on a desktop, so the section reads at a glance instead of filling two screens. */

const ITEMS = [
  { t: 'Document ingestion & analysis', b: 'Reads, classifies and structures PDFs, scans, circulars and notes, extracting names, dates, file numbers and departments into search-ready records.', i: 'M7 3 H15 L19 7 V21 H7 Z M15 3 V7 H19 M4 12 H22' },
  { t: 'Smart notes & drafting', b: 'Helps officers prepare compliant notes, replies, summaries and drafts from rules, past communications and circulars.', i: 'M5 19 L6 15 L16 5 L19 8 L9 18 Z M14 7 L17 10 M5 21 H19' },
  { t: 'Instant file retrieval', b: 'Meaning-based search across files, orders, schemes, circulars and legacy records, with previews, related references and role-based access.', i: 'M11 4 A6.5 6.5 0 1 1 10.99 4 Z M15.8 15.8 L21 21' },
  { t: 'Officer onboarding briefs', b: 'Role-specific briefings for newly posted officers: key files, schemes, deadlines, responsibilities and past decisions.', i: 'M12 4 A3.5 3.5 0 1 1 11.99 4 Z M5 20 C5 15.5 8 13.5 12 13.5 C16 13.5 19 15.5 19 20 M15.5 17 L17 18.5 L20 15.5' },
];

export default function UseCases() {
  return (
    <div className="nag-uc">
      <p className="hud nag-uc-k"><span className="hud-ink">Use cases</span> · where officers feel it first</p>
      <div className="nag-uc-grid px-rail">
        {ITEMS.map((u, k) => (
          <Link key={u.t} href="/platform/document-intelligence" className="nag-uc-card group" style={{ ['--i' as string]: k }}>
            <span className="nag-uc-ic" aria-hidden><svg viewBox="0 0 24 24"><path d={u.i} /></svg></span>
            <span className="nag-uc-t">{u.t}</span>
            <span className="nag-uc-b">{u.b}</span>
            <span className="nag-uc-more">Learn more <span aria-hidden>→</span></span>
          </Link>
        ))}
      </div>
      <RailMeter />
    </div>
  );
}
