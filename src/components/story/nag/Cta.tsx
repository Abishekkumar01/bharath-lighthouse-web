import Link from 'next/link';

/* Page-specific call to action. Wires run in from every edge to one governed point:
   many departments, one starting use case. CSS-only motion. */
const N = 14;
const WIRES = Array.from({ length: N }, (_, i) => {
  const left = i < N / 2, j = left ? i : i - N / 2;
  const x = left ? -20 : 1220, y = 30 + j * 52;
  const c1 = left ? 260 : 940;
  return { d: `M ${x} ${y} C ${c1} ${y}, ${left ? 470 : 730} 392, 600 392`, delay: (i * 0.53) % 3.2 };
});

export default function Cta() {
  return (
    <section className="nag-cta relative overflow-hidden border-t border-[var(--line)]">
      <svg className="nag-cta-net" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice" aria-hidden>
        {WIRES.map((w, i) => (
          <g key={i}>
            <path d={w.d} className="nag-cta-w" />
            <path d={w.d} pathLength={1} className="nag-cta-pulse" style={{ animationDelay: `-${w.delay}s` }} />
          </g>
        ))}
        <circle cx={600} cy={392} r={34} className="nag-cta-halo" />
        <circle cx={600} cy={392} r={5} className="nag-cta-hub" />
      </svg>
      <div className="relative mx-auto max-w-[980px] px-6 text-center">
        <p className="hud"><span className="hud-ink">Start where it matters most</span></p>
        <h2 className="title-c mt-6">Tell us where your department loses the most time</h2>
        <p className="body-c mx-auto mt-6 max-w-[58ch] text-[16px]">
          We start with three to five high-impact use cases and measure each one. Existing systems keep running, officers keep the final say, and data stays in India under government control.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/contact" className="btn-cham light"><span className="px" />Map your first use case</Link>
        </div>
      </div>
    </section>
  );
}
