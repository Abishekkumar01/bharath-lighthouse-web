'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Beat, BeatController, Ln, Steps, useSections } from './Beats';
import ChapterRail from './ChapterRail';
import Loader from './Loader';
import { useApp, scrollState } from '@/lib/store';
import { HotspotLayer } from '@/components/three/hotspots';
import { GOV_LEADS, HOTSPOTS, SITES } from '@/content/film';
import { FACTORY } from '@/components/three/director';
import { LeaderLayer } from '@/components/three/leaders';
import { LAYER_AT0, LAYER_STEP, pathStepR } from '@/components/three/govSchedule';
import { TimedSteps } from './TimedSteps';
import { introMode, introState } from '@/components/loader/intro';
import { heroIsSplit } from './heroLayout';
import TriFog from './TriFog';
import SoundHint from './SoundHint';

const Stage = dynamic(() => import('@/components/three/Stage'), { ssr: false });

function Chapter({ id, vh, children }: { id: string; vh: number; children?: React.ReactNode }) {
  return (
    <section id={id} data-chapter={id} className="chapter" style={{ height: `${vh}vh` }}>
      <div className="chapter-sticky">{children}</div>
    </section>
  );
}

/** beat eyebrow: a small chapter number and a plain label */
function Cap({ n, children, center, right }: { n?: string; children: React.ReactNode; center?: boolean; right?: boolean }) {
  return (
    <div className={`cap ${center ? 'center' : ''} ${right ? 'right' : ''}`}>
      {n && <span className="cap-n">{n}</span>}
      <span>{children}</span>
    </div>
  );
}

function Cta({ href, children, light }: { href: string; children: React.ReactNode; light?: boolean }) {
  return <Link href={href} className={`btn-cham ${light ? 'light' : ''}`}><span className="px" />{children}</Link>;
}

/** When the footer scrolls in, the film's fixed chrome (rail, progress bar, frame) steps aside. */
function useFooterHandoff() {
  useEffect(() => {
    const f = document.querySelector('footer'); if (!f) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) document.documentElement.dataset.footer = '1'; else delete document.documentElement.dataset.footer;
    }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(f);
    // the 3D close (LogoWorld) makes room for the footer as it rises: cache where it sits
    const measure = () => { scrollState.footerTop = f.getBoundingClientRect().top + scrollState.y; scrollState.footerH = f.offsetHeight; };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(f); ro.observe(document.body);
    return () => { io.disconnect(); ro.disconnect(); scrollState.footerTop = 1e9; scrollState.footerH = 0; delete document.documentElement.dataset.footer; };
  }, []);
}

/**
 * The hero's words wait for the opening: with the saffron and green silk they arrive once it has drawn back
 * (html[data-intro] leaves 'playing'), so the ribbons never pass over them; without it (classic, or a return
 * to home) they arrive with the site's frame. A safety timeout never leaves them waiting.
 */
function useHeroWords(entered: boolean) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!entered || ready) return;
    if (introMode() !== 'tricolour' || introState.done) { setReady(true); return; }
    const root = document.documentElement;
    const t0 = performance.now();
    let started = false, grace = 0;
    let t1 = 0;
    const check = () => {
      if (root.dataset.intro === 'playing') { if (!started) t1 = performance.now(); started = true; }
      if (introState.done) { setReady(true); return true; }
      // the words come first: the silk says so (data-intro-aura) as it begins, and forms round the mark beside them
      if (root.dataset.introAura === '1' || (started && performance.now() - t1 > 6400)) { setReady(true); return true; }
      // the silk says 'done' as the ribbons turn to leave; a moment's grace lets them clear the lines first
      if (started && root.dataset.intro !== 'playing') { if (!grace) grace = window.setTimeout(() => setReady(true), 650); return true; }
      return false;
    };
    if (check()) return;
    const mo = new MutationObserver(check);
    mo.observe(root, { attributes: true, attributeFilter: ['data-intro', 'data-intro-aura'] });
    const id = window.setInterval(() => {
      if (check()) return;
      const el = performance.now() - t0;
      // the silk never started, or is taking far too long: the words come anyway
      if ((!started && el > 2500) || el > 9000) setReady(true);
    }, 250);
    return () => { mo.disconnect(); clearInterval(id); clearTimeout(grace); };
  }, [entered, ready]);
  return ready;
}

/** centred statement block, hubtown composition: lower third, under the 3D subject */
const centre = 'left-1/2 w-[min(860px,88vw)] -translate-x-1/2 text-center';
const wrap = 'relative mx-auto h-full max-w-[1600px] px-7 lg:px-12';
const sideL = 'side left-7 right-7 top-[24vh] lg:left-[220px] lg:right-auto lg:w-[420px]';
/** split opening: the headline block in the left column, vertically centred, beside the chapter rail */
const heroSplit = 'side left-7 top-1/2 -translate-y-1/2 text-left lg:left-[220px] w-[min(780px,41vw)]';
const sideR = 'side left-7 right-7 top-[22vh] lg:left-auto lg:right-14 lg:w-[420px]';

export default function Home() {
  useSections();
  // preview (?factory): one more chapter between Impact and the close. Set after mount, so the server's page is unchanged
  const [fx, setFx] = useState(true);
  useEffect(() => { if (!FACTORY) setFx(false); }, []);
  useFooterHandoff();
  const entered = useApp((s) => s.entered);
  useEffect(() => { document.documentElement.dataset.home = '1'; return () => { delete document.documentElement.dataset.home; }; }, []);
  const words = useHeroWords(entered);
  // the split opening (headline left, mark right) on landscape screens; decided after mount, while the words are
  // still hidden, so server and client markup agree
  const [split, setSplit] = useState(false);
  useEffect(() => { const f = () => setSplit(heroIsSplit()); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const hw = (i: number) => ({ ['--hw' as string]: i }) as React.CSSProperties;

  return (
    <>
      <Loader />
      <Stage />
      <BeatController />
      <SoundHint />
      <ChapterRail />
      <HotspotLayer defs={HOTSPOTS} />
      <LeaderLayer leads={GOV_LEADS} />

      {/* 01 · THE SIGNAL — the mark's rings open into a tunnel */}
      <Chapter id="hero" vh={420}>
        <div className={wrap}>
          {/* a slow tricolour radiance in the dark around the opening: saffron from above, green from below, a breath of white */}
          <Beat chapter="hero" from={0} to={0.16} className="tri-rad"><TriFog /></Beat>
          <Beat chapter="hero" from={0} to={0.14} className={split ? heroSplit : `${centre} bottom-[5vh] md:bottom-[max(9vh,78px)]`}>
            <div className="hero-words" data-ready={words ? '' : undefined} data-split={split ? '' : undefined}>
              <h1 className={split ? 'title-c hero-split-title' : 'title-c !text-[clamp(28px,min(3.2vw,6.2vh),54px)]'}>
                <Ln i={1}><span className="hw" style={hw(0)}>Intelligence for a</span></Ln>{' '}
                <Ln i={2}><span className="hw" style={hw(1)}><span className="grad-text"><span className="whitespace-nowrap">better-governed</span> India</span></span></Ln>
              </h1>
              <Ln i={3} className={split ? 'body-c mt-7 max-w-[500px]' : 'body-c mx-auto mt-6 max-w-[600px]'}>
                <span className="hw" style={hw(2.4)}>Sovereign AI built in Bengaluru, trained on each department&apos;s own rules and records, so officers decide faster and data never leaves India.</span>
              </Ln>
              <Ln i={4} className={split ? 'mt-9 flex gap-3' : 'mt-8 flex justify-center gap-3'}><span className="hw" style={hw(3.6)}><Cta href="/neural-ai-governance">Explore the platform</Cta></span></Ln>
            </div>
          </Beat>
          <Beat chapter="hero" from={0} to={0.1} className="bottom-[96px] right-12 hidden lg:block">
            <div className="flex items-center gap-3 text-[13px] text-ink-2" style={{ opacity: words ? 1 : 0, transition: 'opacity 1s 1.6s' }}>
              <span className="relative block h-8 w-px overflow-hidden rounded-full bg-[var(--line-2)]"><span className="absolute left-0 top-0 h-1/2 w-px animate-[scrollcue_2.2s_ease-in-out_infinite] bg-[var(--ice)]" /></span>
              <span>Scroll to explore</span>
            </div>
          </Beat>
          <Beat chapter="hero" from={0.17} to={0.33} className={`${sideL} who-beat`}>
            <Ln i={0}><Cap n="01.1">Who we are</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6 !text-[clamp(26px,2.4vw,40px)]">We understand government before we architect AI</Ln>
            <Ln i={2} className="body-c mt-6">
              A Bengaluru technology company building AI and digital platforms for government and public institutions, with nearly two decades of public-sector delivery behind it.
            </Ln>
          </Beat>
          <Beat chapter="hero" from={0.5} to={0.69} className={`${centre} scrim top-1/2 -translate-y-1/2`}>
            <Ln i={0}><Cap n="01.2" center>What we build</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6">Sovereign. Custom.<br />Governed.</Ln>
            <Ln i={2} className="body-c mx-auto mt-6 max-w-[600px]">AI that runs on government-controlled ground, is trained for one department&apos;s work, and can account for every answer it gives.</Ln>
          </Beat>
          <Beat chapter="hero" from={0.73} to={0.93} className={`${centre} scrim top-1/2 -translate-y-1/2`}>
            <Ln i={0}><Cap n="01.3" center>The framework</Cap></Ln>
            <Ln i={1} as="h2" className="title-c two-line mt-6">From digital government<br />to intelligent government</Ln>
            <Ln i={2} className="body-c mx-auto mt-6 max-w-[660px]">A State-level framework for responsible, sovereign and department-specific AI adoption.</Ln>
            <Ln i={3} className="body-c mx-auto mt-3 max-w-[600px]">In practice, officers find files, draft replies and track work faster, while every record stays under government control.</Ln>
          </Beat>
        </div>
      </Chapter>

      {/* 02 · BHARAT — the signal powers up India */}
      <Chapter id="bharat" vh={460}>
        <div className={wrap}>
          <Beat chapter="bharat" from={0.05} to={0.3} className={sideL}>
            <Ln i={0}><Cap n="02">Across Bharat</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6 !text-[clamp(26px,2.4vw,40px)]">One nation. Many departments. One governed intelligence.</Ln>
            <Ln i={2} className="body-c mt-6">Each department gets AI built for its own work. Together they work as one connected government.</Ln>
          </Beat>
          <Beat chapter="bharat" from={0.34} to={0.6} className="left-[220px] top-1/2 hidden -translate-y-1/2 lg:block">
            <div className="flex flex-col gap-9">
              {[['100+', 'Government departments served'], ['250+', 'AI and domain experts'], ['18+', 'Years of e-governance delivery']].map(([v, l], i) => (
                <div key={v} className="max-w-[300px] border-l border-[var(--line-2)] pl-6">
                  <Ln i={i} className="title-xl tabular-nums">{v}</Ln>
                  <Ln i={i + 1} className="beat-note mt-2">{l}</Ln>
                </div>
              ))}
            </div>
          </Beat>
          <Beat chapter="bharat" from={0.34} to={0.6} className={`${centre} bottom-[12vh] lg:hidden`}>
            <div className="flex justify-center gap-8">
              {[['100+', 'Departments'], ['250+', 'Experts'], ['18+', 'Years']].map(([v, l], i) => (
                <div key={v}><Ln i={i} className="title-c tabular-nums">{v}</Ln><Ln i={i + 1} className="beat-note mt-2">{l}</Ln></div>
              ))}
            </div>
          </Beat>
          <Beat chapter="bharat" from={0.65} to={0.82} className={`${sideR} scrim text-right`}>
            <Ln i={0}><Cap n="02.1" right>Every State</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-5 !text-[clamp(24px,2.2vw,36px)]">A framework any State can adopt</Ln>
            <Ln i={2} className="body-c mt-4">Department by department, each keeping its own data and authority, all on one standard for data, context and governance.</Ln>
          </Beat>
          <Beat chapter="bharat" from={0.84} to={0.97} className={`${sideL} scrim`}>
            <Ln i={0}><Cap n="02.2">Where it begins</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-4">Bengaluru</Ln>
            <Ln i={2} className="body-c mt-3">Built in India&apos;s technology capital, starting with Karnataka&apos;s departments.</Ln>
          </Beat>
        </div>
      </Chapter>

      {/* 03 · FOUNDATION — Vidhana Soudha: plan, blueprint, construction, aura; mission and vision either side */}
      <Chapter id="foundation" vh={620}>
        <div className={wrap}>
          <Beat chapter="foundation" from={0.04} to={0.22} className={sideL}>
            <Ln i={0}><Cap n="03">The blueprint</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6 !text-[clamp(26px,2.4vw,40px)]">Government software must adapt to government</Ln>
            <Ln i={2} className="body-c mt-6">Not the other way round. Every model starts from how a department actually works: its Acts and rules, its hierarchy and delegation of powers, its files and past decisions.</Ln>
          </Beat>
          <Beat chapter="foundation" from={0.28} to={0.48} className={sideL}>
            <Ln i={0}><Cap n="03.1">Our mission</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6 !text-[clamp(26px,2.4vw,40px)]">From fragmented systems to sovereign intelligence</Ln>
            <Ln i={2} className="body-c mt-6">We help governments move from scattered software to secure, sovereign, context-aware administrative intelligence: efficient, accurate and transparent in every decision.</Ln>
            <Ln i={3} className="beat-list mt-7">
              {['Responsible AI that is accountable and compliant', 'Built on the systems departments already run', 'Citizen data protected at every step'].map((t) => <span key={t}>{t}</span>)}
            </Ln>
          </Beat>
          <Beat chapter="foundation" from={0.51} to={0.7} className={`${sideR} text-right`}>
            <Ln i={0}><Cap n="03.2" right>Our vision</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6 !text-[clamp(26px,2.4vw,40px)]">Department by department, one governed intelligence</Ln>
            <Ln i={2} className="body-c mt-6">Build intelligence one department at a time, then connect the departments into a State Intelligence Brain that sees across all of them.</Ln>
            <Ln i={3} className="beat-list right mt-7">
              {['Real-time, explainable decisions', 'Less duplication across departments', 'Secure, transparent and auditable'].map((t) => <span key={t}>{t}</span>)}
            </Ln>
          </Beat>
          <Beat chapter="foundation" from={0.72} to={0.86} className={`${sideL} fit`}>
            <Ln i={0}><Cap n="03.3">From fragmented to intelligent</Cap></Ln>
            <div className="fit-list mt-6">
              <Steps chapter="foundation" from={0.73} to={0.85} items={[
                ['Department systems', 'ERP, MIS, e-Office, billing, portals: kept running'],
                ['Unified data layer', 'Connectors and standard exchange between them'],
                ['Single source of truth', 'Trusted, accurate, timely, authoritative'],
                ['Government-fit applications', 'Shaped around Acts, workflows and roles'],
                ['Sovereign AI layer', 'Department models in government hosting'],
                ['Administrative intelligence', 'Faster decisions, unified visibility'],
              ]} />
            </div>
          </Beat>
          <Beat chapter="foundation" from={0.86} to={0.99} className={`${sideR} text-right`}>
            <Ln i={0}><Cap n="03.4" right>The sovereign boundary</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6">A boundary no data leaves</Ln>
            <Ln i={2} className="body-c mt-6">Models, data and logs stay inside government-controlled infrastructure in India, under role-based access and quantum-safe protection.</Ln>
          </Beat>
        </div>
      </Chapter>

      {/* 04 · GOVERNANCE — the six-layer stack */}
      <Chapter id="governance" vh={560}>
        <div className={wrap}>
          <Beat chapter="governance" from={0.04} to={0.2} className={`${centre} bottom-[13vh]`}>
            <Ln i={0}><Cap n="04" center>Neural AI Governance</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6">Six layers between the records<br />and the decision</Ln>
            <Ln i={2} className="body-c mx-auto mt-6 max-w-[600px]">Putting AI directly on fragmented systems only automates fragmentation. So the framework is built in layers, from a department&apos;s own knowledge up to the officer&apos;s desk.</Ln>
          </Beat>
          <Beat chapter="governance" from={0.22} to={0.64} className={`${sideL} fit`}>
            <Ln i={0}><Cap n="04.1">Built from the ground up</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-5 !text-[clamp(22px,1.9vw,32px)]">What each layer does</Ln>
            <Ln i={2} className="body-c mt-3">Watch it assemble from the bottom: the department&apos;s records first, then its AI, its rules, and the tools officers use.</Ln>
            <div className="mt-5" data-leader="gov-layers">
              <Steps chapter="governance" from={LAYER_AT0} to={LAYER_AT0 + 5 * LAYER_STEP} items={[
                ['Department knowledge', 'Acts, rules, files and data: one source of truth'],
                ['Department AI models', 'A small model trained on each department\u2019s work'],
                ['Rules & context engine', 'Checks access and rules, gathers the right context'],
                ['Everyday applications', 'Web, mobile and e-Office tools already in use'],
                ['Officer workspace', 'One login, scoped to each officer\u2019s role'],
                ['Sovereign boundary', 'Audit, oversight and protection around it all'],
              ]} />
            </div>
          </Beat>
          <Beat chapter="governance" from={0.64} to={0.985} className={`${sideR} fit`}>
            <Ln i={0}><Cap n="04.2">Human in control</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-5 !text-[clamp(26px,2.4vw,40px)]">AI assists. Officers decide.</Ln>
            <Ln i={2} className="body-c mt-3">Follow one question through the machine. The AI prepares the answer; only the officer can approve it.</Ln>
            <div className="mt-5" data-leader="gov-path">
              <TimedSteps tight chapter="governance" at={[0, 1, 2, 3, 4, 5].map(pathStepR)} items={[
                ['An officer asks', '\u201cWhich files in my division are pending over 30 days?\u201d'],
                ['Access is checked', 'Role, jurisdiction and powers, before anything runs'],
                ['Records are read', 'Only the department\u2019s own files, Acts and data'],
                ['The AI drafts', 'An answer with its sources, never sent on its own'],
                ['The officer decides', 'Reads the draft, then approves \u2713, edits or rejects'],
                ['Every step is recorded', 'Who asked, what was used, who approved: kept for audit'],
              ]} />
            </div>
          </Beat>
        </div>
      </Chapter>

      {/* 05 · COMPUTE — walkthrough of the sovereign GPU hall */}
      <Chapter id="compute" vh={480}>
        <div className={wrap}>
          <Beat chapter="compute" from={0.05} to={0.3} className={`${centre} bottom-[13vh]`}>
            <Ln i={0}><Cap n="05" center>Sovereign compute</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6">Power that stays<br />within the boundary</Ln>
            <Ln i={2} className="body-c mx-auto mt-6 max-w-[560px]">Department models are trained, fine-tuned and served on GPU infrastructure inside a government-controlled boundary in India.</Ln>
          </Beat>
          <Beat chapter="compute" from={0.31} to={0.485} className={`${sideL} scrim`}>
            <Ln i={0}><Cap n="05.1">Air-gapped by design</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-4">No bridge in.<br />Nothing leaves.</Ln>
            <Ln i={2} className="body-c mt-3">The AI here is not connected to the public internet. Models, data and logs stay inside a boundary the government controls.</Ln>
            <Ln i={3} className="mt-5"><Link href="/air-gapped" className="ag-chip"><i aria-hidden />See the air gap<span>An interactive model</span><b aria-hidden>→</b></Link></Ln>
          </Beat>
          <Beat chapter="compute" from={0.5} to={0.72} className="gpu-beat bottom-[7vh] left-4 right-4 grid grid-cols-2 gap-2 md:bottom-auto md:left-auto md:right-12 md:top-[20vh] md:block md:w-[300px]">
            <div className="panel px-4 py-4 md:px-6 md:py-5">
              <Ln i={0} className="hud hud-ink">GPU fabric · Hopper</Ln>
              <Ln i={1} className="mt-2 text-[15px] font-semibold uppercase tracking-[0.02em] md:text-[20px]">NVIDIA H200</Ln>
              <Ln i={2} className="hud mt-1">141 GB HBM3e · 4.8 TB/s</Ln>
            </div>
            <div className="panel px-4 py-4 md:mt-3 md:px-6 md:py-5">
              <Ln i={2} className="hud hud-ink">GPU fabric · Blackwell Ultra</Ln>
              <Ln i={3} className="mt-2 text-[15px] font-semibold uppercase tracking-[0.02em] md:text-[20px]">NVIDIA B300</Ln>
              <Ln i={4} className="hud mt-1">288 GB HBM3e · 8 TB/s</Ln>
            </div>
            <Ln i={5} className="body-c col-span-2 mt-2 !text-[14px] md:mt-4">The hardware where each department&apos;s own model is trained and run, without its data leaving government control.</Ln>
            <Ln i={6} className="beat-note mt-4 hidden md:block">Select a marker on the tray to explore it</Ln>
          </Beat>
          <Beat chapter="compute" from={0.76} to={0.95} className={`${centre} bottom-[13vh]`}>
            <Ln i={0}><Cap n="05.2" center>Train · Fine-tune · Serve</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6">Department models, trained<br />on sovereign hardware</Ln>
            <Ln i={2} className="body-c mx-auto mt-6 max-w-[560px]">Each department gets a model that learns its own Acts, rules and files. Access control, audit trails and quantum-safe encryption guard every layer, from silicon to answer.</Ln>
          </Beat>
        </div>
      </Chapter>

      {/* 06 · SCALE — AI factories light up across every domain */}
      <Chapter id="network" vh={440}>
        <div className={wrap}>
          <Beat chapter="network" from={0.04} to={0.26} className={`${centre} scrim bottom-[13vh]`}>
            <Ln i={0}><Cap n="06" center>Scale</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6">Built once.<br />Carried to every department.</Ln>
            <Ln i={2} className="body-c mx-auto mt-6 max-w-[600px]">What is proven in the first department carries to the next, on compute that never leaves the State.</Ln>
          </Beat>
          <Beat chapter="network" from={0.3} to={0.52} className={sideL}>
            <Ln i={0}><Cap n="06.1">Capacity, online</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6 !text-[clamp(26px,2.4vw,40px)]">Ready for the next department, and the one after</Ln>
            <Ln i={2} className="body-c mt-6">Training, fine-tuning and serving department models inside government-controlled infrastructure. Prove value on three to five high-impact use cases, then reuse every proven component as a State building block.</Ln>
          </Beat>
          <Beat chapter="network" from={0.56} to={0.8} className={`${sideL} fit`}>
            <Ln i={0}><Cap n="06.2">Every department, connected</Cap></Ln>
            <div className="fit-list mt-6">
              <Steps chapter="network" from={0.585} to={0.775} items={SITES} />
            </div>
          </Beat>
          <Beat chapter="network" from={0.83} to={0.98} className={`${centre} scrim bottom-[13vh]`}>
            <Ln i={0}><Cap n="06.3" center>State Intelligence Brain</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6">It does not replace departments.<br />It connects them.</Ln>
            <Ln i={2} className="body-c mx-auto mt-6 max-w-[600px]">Governed cross-department intelligence: leadership dashboards, predictive governance, policy intelligence and programme monitoring.</Ln>
          </Beat>
        </div>
      </Chapter>

      {/* 07 · IMPACT */}
      <Chapter id="impact" vh={280}>
        <div className={wrap}>
          <Beat chapter="impact" from={0.06} to={0.5} className="left-[220px] top-[19vh] hidden w-[300px] lg:block">
            <Ln i={0}><Cap n="07">What we aim to change</Cap></Ln>
            <div className="mt-8 grid gap-7">
              {[['40–60%', 'Less time spent searching for information'], ['30–50%', 'Faster note and report preparation'], ['25–40%', 'Better decision accuracy through context']].map(([v, l], i) => (
                <div key={v} className="border-t border-[var(--line-2)] pt-4">
                  <Ln i={i + 1} className="title-xl tabular-nums">{v}</Ln>
                  <Ln i={i + 2} className="body-c mt-1.5 text-[14px]">{l}</Ln>
                </div>
              ))}
            </div>
            <Ln i={4} className="beat-note mt-6 !text-[13px] !text-[var(--muted)]">Programme targets</Ln>
          </Beat>
          <Beat chapter="impact" from={0.55} to={0.95} className={`${centre} scrim bottom-[13vh]`}>
            <Ln i={0}><Cap center>Trusted across government and public institutions</Cap></Ln>
            <Ln i={1} className="mt-7 flex flex-wrap items-center justify-center gap-x-9 gap-y-3 text-[15px] font-medium text-[var(--ink)]">
              {['Government of Karnataka', 'BESCOM', 'Indian Air Force', 'KSSIDC', 'Cauvery Neeravari Nigam', 'Indian Institute of Science'].map((c) => <span key={c}>{c}</span>)}
            </Ln>
            <Ln i={2} className="beat-note mt-8 !text-[13.5px]">ISO/IEC 27001:2022 certified · Aligned with India&apos;s DPDP Act · Made in Bengaluru</Ln>
          </Beat>
        </div>
      </Chapter>

      {/* 08 · AI FACTORY (preview, ?factory): the camera follows the northern stream upstream to its source */}
      {fx && (
        <Chapter id="factory" vh={640}>
          <div className={wrap}>
            <Beat chapter="factory" from={0.33} to={0.5} fade={0.04} className="fx-beat left-1/2 top-[15vh] w-[88vw] -translate-x-1/2 text-center lg:left-auto lg:right-[6vw] lg:top-[19vh] lg:w-[560px] lg:translate-x-0">
              <Ln i={0}><Cap center>The source</Cap></Ln>
              <Ln i={1} as="h2" className="title-c mt-5">Follow the light<br />to where it begins</Ln>
            </Beat>
            <Beat chapter="factory" from={0.635} to={0.755} fade={0.03} className={`${sideL} fx-beat`}>
              <Ln i={0}><Cap n="08">AI Factory</Cap></Ln>
              <Ln i={1} as="h2" className="title-c mt-4">The Bharath Lighthouse<br /><span className="fx-hl">AI Factory</span></Ln>
              <Ln i={2} className="body-c mt-3">Where every department&apos;s model is trained, fine-tuned and served, inside a government-controlled boundary in India.</Ln>
            </Beat>
            <Beat chapter="factory" from={0.9} to={0.995} fade={0.03} className="fx-beat fx-last left-1/2 bottom-[7vh] w-[min(860px,88vw)] -translate-x-1/2 text-center lg:left-[56px] lg:bottom-[13vh] lg:w-[480px] lg:translate-x-0 lg:text-left xl:left-[220px]">
              <Ln i={0}><Cap n="08.1" center>One source</Cap></Ln>
              <Ln i={1} as="h2" className="title-c mt-6">Built here.<br />Carried to the whole State.</Ln>
              <Ln i={2} className="body-c mx-auto mt-6 max-w-[600px] lg:mx-0 lg:max-w-[440px]">Every proven component leaves as a State building block for the next department.</Ln>
            </Beat>
          </div>
        </Chapter>
      )}

      {/* 08 · BEGIN */}
      <Chapter id="close" vh={180}>
        <div className={wrap}>
          <Beat chapter="close" from={0.3} to={1} className={`${centre} close-cta bottom-[10vh]`}>
            <Ln i={0}><Cap n={fx ? '09' : '08'} center>Start where it matters most</Cap></Ln>
            <Ln i={1} as="h2" className="title-c mt-6">Tell us where your department<br />loses the most time</Ln>
            <Ln i={2} className="mt-9 flex justify-center gap-3">
              <Cta href="/contact" light>Talk to us</Cta>
              <Cta href="/neural-ai-governance">Read the framework</Cta>
            </Ln>
          </Beat>
        </div>
      </Chapter>
    </>
  );
}
