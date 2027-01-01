'use client';
import { useRef, type CSSProperties } from 'react';
import { pinProgress, setA, setV, useFrame } from './loop';
import { HowLine3D } from '@/components/scene3d';

/* ==================================================================
   How renting works: a pinned story in seven stations.
   The page holds still while the reader scrolls; a 3D production line
   (components/scene3d/HowLine) dollies from station to station, each
   playing its own small mechanism, the sovereign boundary closes around
   everything after the catalogue, and a readout below shows what that
   step looks like. A numbered index on the left keeps track, each with
   its own progress bar.
   ================================================================== */

const v = (o: Record<string, string | number>) => o as CSSProperties;

const STEPS = [
  { k: 'Pick', title: 'Pick a boilerplate', body: 'Choose the recipe closest to your task. Every one ships with code, a data recipe, training settings, tests and a deploy script.' },
  { k: 'Data', title: 'Bring your data', body: 'Upload into your own encrypted workspace in India. Nothing is shared with other customers, and nothing leaves the country.' },
  { k: 'Compute', title: 'Choose compute', body: 'Pick CPU servers, one GPU, a linked node or a dedicated cluster. Change the size between runs as the work grows.' },
  { k: 'Train', title: 'Train with live metrics', body: 'Watch loss, accuracy and hours update while the model trains. Pause or stop at any moment; the meter stops with it.' },
  { k: 'Evaluate', title: 'Evaluate before release', body: 'The evaluation suite scores accuracy, safety, bias and data leakage, so you know what the model will do before anyone uses it.' },
  { k: 'Deploy', title: 'Deploy or download', body: 'Serve the model as a private endpoint, or download the weights and run them on your own servers. The model is yours.' },
  { k: 'Pay', title: 'Pay for the hours used', body: 'An itemised meter shows compute, storage and serving separately. No hardware to buy, and no bill for time you did not run.' },
];

function Readouts() {
  return (
    <div className="ch-reads">
      {/* 1 · pick */}
      <div className="ch-read" data-r="0">
        <div className="ch-carts">
          {['Speech recognition', 'Small language model', 'NL to SQL adapter'].map((n, i) => (
            <span key={n} className={`ch-cart ${i === 1 ? 'on' : ''}`}><i />{n}</span>
          ))}
        </div>
        <p className="ch-note">5 parts included · code · data recipe · settings · tests · deploy script</p>
      </div>
      {/* 2 · data */}
      <div className="ch-read" data-r="1">
        <div className="ch-files">
          {['acts-and-rules.pdf', 'circulars-2024.zip', 'case-files.csv'].map((f, i) => (
            <span key={f} className="ch-file" style={v({ '--i': i })}><i className="ch-file-bar" />{f}</span>
          ))}
        </div>
        <p className="ch-note"><span className="ch-lock" aria-hidden />Encrypted workspace · stays in India</p>
      </div>
      {/* 3 · compute */}
      <div className="ch-read" data-r="2">
        <div className="ch-tiers">{['CPU', '1 GPU', 'Node', 'Cluster'].map((t, i) => <span key={t} className={i === 1 ? 'on' : ''}>{t}</span>)}</div>
        <p className="ch-note">Resize between runs · billed per hour</p>
      </div>
      {/* 4 · train */}
      <div className="ch-read" data-r="3">
        <svg viewBox="0 0 300 70" className="ch-curve" aria-hidden>
          <path d="M0 69H300" className="ax" />
          <path d="M0 8C40 30 70 44 110 52S200 62 300 64" pathLength={1} className="ln" />
        </svg>
        <p className="ch-note">Loss falling · accuracy rising · hours counting <span className="ch-dim">(illustrative)</span></p>
      </div>
      {/* 5 · evaluate */}
      <div className="ch-read" data-r="4">
        <div className="ch-scores">
          {[['Accuracy', 0.86], ['Safety', 0.94], ['Bias checks', 0.9], ['Data leakage', 0.97]].map(([n, s], i) => (
            <span key={n as string} style={v({ '--s': s as number, '--i': i })}><b>{n as string}</b><i /><em>✓</em></span>
          ))}
        </div>
        <p className="ch-note">Scorecard before release <span className="ch-dim">(illustrative)</span></p>
      </div>
      {/* 6 · deploy */}
      <div className="ch-read" data-r="5">
        <div className="ch-deploy">
          <span className="ch-ep"><i className="ch-live" />Private endpoint · live</span>
          <span className="ch-ep"><i className="ch-down" />Weights · download</span>
        </div>
        <p className="ch-note">Your model, your choice of where it runs</p>
      </div>
      {/* 7 · pay */}
      <div className="ch-read" data-r="6">
        <div className="ch-bill">
          {[['Compute', 'GPU-hours used'], ['Storage', 'GB-months held'], ['Serving', 'Endpoint hours live']].map(([a, b], i) => (
            <span key={a} style={v({ '--i': i })}><b>{a}</b><i /><em>{b}</em></span>
          ))}
        </div>
        <p className="ch-note">Itemised per run · rates on request</p>
      </div>
    </div>
  );
}

export default function HowStory() {
  const sec = useRef<HTMLElement>(null);
  useFrame(sec, () => {
    const el = sec.current; if (!el) return;
    const p = pinProgress(el);
    const x = Math.min(6.999, p * 7.4); // a little hold on the last station
    const step = Math.floor(x); const local = x - step;
    setA(el, 'data-step', String(step));
    el.querySelectorAll<HTMLElement>('[data-idx]').forEach((it, i) => {
      setV(it, '--f', (i < step ? 1 : i === step ? Math.min(1, local * 1.15) : 0).toFixed(3));
      setA(it, 'data-s', i < step ? '1' : i === step ? '2' : '0');
    });
    el.querySelectorAll('[data-r]').forEach((r, i) => setA(r, 'data-on', i === step ? '1' : '0'));
    el.querySelectorAll('[data-copy]').forEach((c, i) => setA(c, 'data-on', i === step ? '1' : '0'));
  });

  return (
    <section id="how" ref={sec} className="ch relative scroll-mt-16" data-step="0" data-pin style={v({ '--steps': STEPS.length })}>
      <div className="ch-pin">
        <div className="mx-auto grid h-full max-w-[1520px] gap-8 px-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-16 lg:px-16">
          <div className="ch-left">
            <p className="hud kit-eyebrow"><span className="sig-node" data-sig-node aria-hidden><i /></span><span className="hud-ink">04</span> How renting works</p>
            <h2 className="title-c mt-5 max-w-[16ch]">From recipe to endpoint in seven steps</h2>
            <ol className="ch-index mt-8">
              {STEPS.map((s, i) => (
                <li key={s.k} data-idx data-s="0" style={v({ '--f': 0 })}>
                  <span className="ch-dot"><i /></span>
                  <span className="ch-num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="ch-k">{s.k}</span>
                  <span className="ch-bar"><i /></span>
                </li>
              ))}
            </ol>
            <div className="ch-copy">
              {STEPS.map((s, i) => (
                <div key={s.k} data-copy data-on={i === 0 ? '1' : '0'}>
                  <h3>{s.title}</h3>
                  <p className="body-c">{s.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="ch-stage ch-stage-3d">
            <div className="ch-3d s3-stage"><HowLine3D className="s3-fill" /></div>
            <Readouts />
          </div>
        </div>
      </div>
    </section>
  );
}
