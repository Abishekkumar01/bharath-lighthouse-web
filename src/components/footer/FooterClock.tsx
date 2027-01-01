'use client';
import { useEffect, useState } from 'react';

const fmt = typeof Intl !== 'undefined'
  ? new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true })
  : null;

/** The time at the Bengaluru office, kept current. Renders a placeholder on the server (no hydration drift). */
export default function FooterClock() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setNow(fmt ? fmt.format(new Date()).replace(/\s?(am|pm)$/i, (m) => ' ' + m.trim().toLowerCase()) : null);
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="ft-clock" suppressHydrationWarning>
      <span className="ft-clock-dot" aria-hidden />
      <span className="ft-clock-time">{now ?? '\u00a0'}</span>
      <span className="ft-clock-zone">IST</span>
    </span>
  );
}
