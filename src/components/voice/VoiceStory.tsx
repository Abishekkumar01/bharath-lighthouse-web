'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { makeDrive, clamp01, lin, smooth, syllables } from './drive';
import { STAGES, storyCaps } from './script';
import { audio } from '@/lib/audio';
import VoiceOrb from './VoiceOrb';

const N = STAGES.length;
const EDGES = [0, 0.2, 0.44, 0.72, 1];

function stageOf(p: number) { let s = 0; while (s < N - 1 && p >= EDGES[s + 1]) s++; return s; }
function local(p: number, s: number) { return clamp01((p - EDGES[s]) / (EDGES[s + 1] - EDGES[s])); }

/** A call, start to finish, pinned: scroll moves the conversation forward on the voice orb; the voices
    keep moving in real time while you pause. */
export default function VoiceStory({ id }: { id: string }) {
  const drive = useMemo(() => makeDrive(), []);
  const wrap = useRef<HTMLElement>(null);
  const [p, setP] = useState(0);
  const lastStage = useRef(0);
  const cutPlayed = useRef(false);

  useEffect(() => {
    let raf = 0; let visible = false; let lastQ = -1;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }, { rootMargin: '100px 0px' });
    if (wrap.current) io.observe(wrap.current);
    const loop = (now: number) => {
      raf = 0; if (!visible) return;
      const el = wrap.current; if (!el) return;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - innerHeight);
      const pr = clamp01(-r.top / span);
      const q = Math.round(pr * 600) / 600;
      if (q !== lastQ) { lastQ = q; setP(q); }
      const t = now / 1000;
      const s = stageOf(pr), lp = local(pr, s);
      if (s !== lastStage.current) { lastStage.current = s; audio.hover(); }

      // who is talking, by stage
      let listen = 0, speak = 0, cut = 0;
      const on = (a: number, z: number) => smooth(a, a + 0.04, lp) * (1 - smooth(z, z + 0.04, lp));
      if (s === 0) listen = 0.1 * syllables(t, 0.3) * smooth(0.2, 0.8, lp);
      if (s === 1) listen = on(0.06, 0.72) * syllables(t, 1.1);
      if (s === 2) {
        speak = on(0.0, 0.34) * syllables(t, 2.7) + on(0.64, 0.97) * syllables(t, 5.9);
        listen = on(0.33, 0.6) * syllables(t, 4.2);
        cut = lp > 0.34 && lp < 0.5 ? 1 - lin(0.34, 0.5, lp) : 0;
        if (lp > 0.34 && lp < 0.4 && !cutPlayed.current) { cutPlayed.current = true; audio.click(); }
        if (lp < 0.3) cutPlayed.current = false;
      }
      if (s === 3) {
        speak = on(0.02, 0.5) * syllables(t, 7.3) + on(0.72, 0.96) * syllables(t, 1.9);
        listen = on(0.55, 0.68) * syllables(t, 7.7);
      }
      drive.listen = 0.035 + listen * 0.95;
      drive.speak = speak;
      drive.cut = cut;
      storyCaps(s, lp, drive);
      drive.filed = s === 3 && lp > 0.76 ? 1 : 0;
      drive.clock = 4 + pr * 52;
      drive.live = 1;
      raf = requestAnimationFrame(loop);
    };
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [drive]);

  const s = stageOf(p), lp = local(p, s);
  const stage = STAGES[s];

  return (
    <section ref={wrap} id={id} className="vx-story relative scroll-mt-16" style={{ height: '360vh' }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="vx-story-bg pointer-events-none absolute inset-0" aria-hidden />
        <div className="vx-story-grid relative mx-auto h-full max-w-[1520px] px-6 lg:px-16">
          <div className="vx-panel">
            <p className="vx-kicker"><i />A call, start to finish<span className="vx-count">{s + 1} of {N}</span></p>
            <div className="vx-progress mt-4">{STAGES.map((st, i) => <span key={st.id} data-on={i < s ? '2' : i === s ? '1' : '0'} style={i === s ? { ['--k' as string]: lp } : undefined} />)}</div>
            <div key={stage.id} className="vx-stage">
              <h2 className="title-c mt-7 !text-[clamp(24px,2.3vw,38px)]">{stage.title}</h2>
              <p className="body-c mt-4 text-[15.5px]">{stage.body}</p>
            </div>
          </div>
          <div className="vx-story-console">
            <VoiceOrb drive={drive} />
            <p className="vx-illus">Illustrative conversation</p>
          </div>
        </div>
      </div>
    </section>
  );
}
