'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, Group, LinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3,
} from 'three';
import { SceneCanvas, useDrive, useLabels, clamp, smooth } from './core';
import { Studio, edges, mat, rbox } from './kit';
import { buildScreen, buildStream, rr, setStream, type Screen } from './parts';
import { poolMat } from './materials';

/* Document intelligence, at a desk. A typed order stands on a lit easel and a scanner bar reads it;
   the four facts are picked out and lift off the page as chips, fly into a standing record and fill
   its fields; the one uncertain date is flagged and an officer walks up to confirm it; then a question
   arrives, the answer card rises, and two citation beams arc back to the page and the record.
   Pinned to the PinStory (five steps, step = floor(p × 5)). Values are the illustrative ones. */

const GY = -0.62;
const PW = 0.92, PH = 1.3;
const PAGE = new Vector3(-1.3, 0.83, 0.12), PAGE_TILT = -0.2;
const REC = new Vector3(0.28, 0.86, -0.02), REC_W = 1.0, REC_H = 1.24;
const QA_X = 1.72;
const FACTS = [
  { label: 'File no.', value: 'GO/EN/2019/112', v: 0.215 },
  { label: 'Date', value: '14 March 2019', unsure: '14 M?rch 2019', v: 0.268 },
  { label: 'Department', value: 'Energy', v: 0.375 },
  { label: 'Subject', value: 'Tariff revision', v: 0.428 },
];
const FIELD_V = (i: number) => 0.34 + i * 0.155; // row centres on the record's canvas
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function canvasTex(w: number, h: number) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d')!;
  const tex = new CanvasTexture(cv); tex.colorSpace = SRGBColorSpace; tex.minFilter = LinearFilter; tex.anisotropy = 4;
  return { ctx, tex, W: w, H: h };
}

/** the scanned page, shown the way a reading system sees it: a dark plate with the page's ink in light.
    `read` (0..1) is how far down the scan has got: lines above it are read and bright, the rest wait.
    `hl` facts are boxed; `cite` marks the lines an answer points back to. */
function drawPage(ctx: CanvasRenderingContext2D, W: number, H: number, hl: number, read: number, cite: boolean) {
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0e1520'); bg.addColorStop(1, '#090e16');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // scan grain, deterministic
  for (let i = 0; i < 700; i++) { const x = (i * 97.13) % W, y = (i * 57.71) % H; ctx.fillStyle = `rgba(169,214,255,${0.012 + (i % 5) * 0.005})`; ctx.fillRect(x, y, 2, 2); }
  const ink = (v: number, a = 1) => (v <= read ? `rgba(234,244,255,${0.94 * a})` : `rgba(190,208,230,${0.34 * a})`);
  ctx.fillStyle = ink(0.085); ctx.font = `700 26px ${SERIF}`; ctx.fillText('Energy Department', 48, 72);
  ctx.font = `400 19px ${SERIF}`; ctx.fillStyle = ink(0.12, 0.7); ctx.fillText('Order', 48, 102);
  ctx.strokeStyle = 'rgba(169,214,255,.16)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(48, 128); ctx.lineTo(W - 48, 128); ctx.stroke();
  const line = (v: number, txt: string) => { ctx.fillStyle = ink(v); ctx.font = `400 21px ${SERIF}`; ctx.fillText(txt, 48, v * H + 7); };
  line(FACTS[0].v, 'No. GO/EN/2019/112');
  line(FACTS[1].v, 'Dated: 14 M  rch 2019');
  ctx.fillStyle = 'rgba(150,165,190,.4)'; ctx.beginPath(); ctx.ellipse(196, FACTS[1].v * H + 1, 13, 9, 0.4, 0, Math.PI * 2); ctx.fill(); // the smudge that makes the date uncertain
  line(FACTS[2].v, 'Department: Energy');
  line(FACTS[3].v, 'Sub: Tariff revision');
  // body text as typed lines
  const widths = [430, 470, 450, 380, 462, 418, 476, 350, 440, 400, 466, 320, 452, 470, 380, 410];
  widths.forEach((w, i) => { const y = 0.49 * H + i * 26; if (y > H - 190) return; ctx.fillStyle = y / H <= read ? 'rgba(169,214,255,.4)' : 'rgba(169,214,255,.13)'; ctx.fillRect(48, y, w * (W - 96) / 476, 6); });
  // signature and office stamp, as the scan caught them
  const low = (H - 120) / H <= read;
  ctx.strokeStyle = low ? 'rgba(169,214,255,.8)' : 'rgba(169,214,255,.3)'; ctx.lineWidth = 2.4; ctx.beginPath();
  ctx.moveTo(60, H - 110); ctx.bezierCurveTo(90, H - 150, 110, H - 80, 140, H - 118); ctx.bezierCurveTo(160, H - 140, 180, H - 96, 220, H - 120); ctx.stroke();
  ctx.save(); ctx.translate(W - 150, H - 118); ctx.rotate(-0.14); ctx.strokeStyle = low ? 'rgba(169,214,255,.5)' : 'rgba(169,214,255,.2)'; ctx.lineWidth = 2.5; rr(ctx, -70, -26, 140, 52, 8); ctx.stroke(); ctx.restore();
  // found facts
  for (let i = 0; i < hl; i++) {
    const y = FACTS[i].v * H, c = cite && (i === 0 || i === 1);
    ctx.fillStyle = c ? 'rgba(61,139,255,.34)' : 'rgba(61,139,255,.16)'; ctx.strokeStyle = c ? '#cfe6ff' : 'rgba(61,139,255,.95)'; ctx.lineWidth = c ? 3.5 : 2.5;
    rr(ctx, 38, y - 20, 330, 36, 8); ctx.fill(); ctx.stroke();
    if (c) { ctx.fillStyle = '#3d8bff'; rr(ctx, 382, y - 17, 46, 30, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 18px ${SANS}`; ctx.fillText('[1]', 392, y + 4); }
  }
  // the edge of the plate
  ctx.strokeStyle = 'rgba(169,214,255,.28)'; ctx.lineWidth = 3; rr(ctx, 2, 2, W - 4, H - 4, 14); ctx.stroke();
}

type RecState = { filled: number; flag: 0 | 1 | 2 }; // flag: 0 none, 1 uncertain, 2 checked
function drawRecord(s: Screen, st: RecState, glow: number) {
  const { ctx, W, H, tex } = s;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0d131d'; rr(ctx, 0, 0, W, H, 22); ctx.fill();
  ctx.strokeStyle = `rgba(169,214,255,${0.12 + 0.5 * glow})`; ctx.lineWidth = 3; rr(ctx, 2, 2, W - 4, H - 4, 20); ctx.stroke();
  ctx.fillStyle = '#a9d6ff'; ctx.font = `600 24px ${SANS}`; ctx.fillText('Record', 40, 62);
  ctx.fillStyle = '#ffffff'; ctx.font = `600 38px ${SANS}`; ctx.fillText('Government order', 40, 112);
  ctx.fillStyle = 'rgba(214,228,244,.6)'; ctx.font = `400 23px ${SANS}`; ctx.fillText('Linked to page 1 of the scan', 40, 148);
  FACTS.forEach((f, i) => {
    const y = FIELD_V(i) * H;
    ctx.strokeStyle = 'rgba(169,214,255,.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(40, y - 44); ctx.lineTo(W - 40, y - 44); ctx.stroke();
    ctx.fillStyle = 'rgba(214,228,244,.55)'; ctx.font = `500 21px ${SANS}`; ctx.fillText(f.label, 40, y - 12);
    if (i >= st.filled) { ctx.fillStyle = 'rgba(169,214,255,.08)'; rr(ctx, 40, y + 2, 300, 30, 6); ctx.fill(); return; }
    const unsure = f.unsure && st.flag === 1;
    ctx.fillStyle = '#eaf4ff'; ctx.font = `500 31px ${SANS}`; ctx.fillText(unsure ? f.unsure! : f.value, 40, y + 28);
    if (f.unsure && st.flag === 1) {
      ctx.setLineDash([8, 8]); ctx.strokeStyle = '#ffc27a'; ctx.lineWidth = 2.5; rr(ctx, 26, y - 40, W - 52, 84, 10); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#ffc27a'; ctx.font = `600 20px ${SANS}`; ctx.textAlign = 'right'; ctx.fillText('Uncertain', W - 44, y - 12); ctx.textAlign = 'left';
    }
    if (f.unsure && st.flag === 2) {
      ctx.fillStyle = '#9fe8c4'; ctx.font = `600 20px ${SANS}`; ctx.textAlign = 'right'; ctx.fillText('Checked by officer', W - 44, y - 12); ctx.textAlign = 'left';
      ctx.strokeStyle = '#9fe8c4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(W - 84, y + 16); ctx.lineTo(W - 70, y + 30); ctx.lineTo(W - 46, y + 4); ctx.stroke();
    }
  });
  tex.needsUpdate = true;
}

function drawQuestion(s: Screen) {
  const { ctx, W, H, tex } = s;
  ctx.fillStyle = '#0d131d'; rr(ctx, 0, 0, W, H, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(169,214,255,.25)'; ctx.lineWidth = 2; rr(ctx, 2, 2, W - 4, H - 4, 16); ctx.stroke();
  ctx.fillStyle = '#a9d6ff'; ctx.font = `600 19px ${SANS}`; ctx.fillText('Officer asks', 30, 42);
  ctx.fillStyle = '#ffffff'; ctx.font = `500 23px ${SANS}`; ctx.fillText('Which order revised the tariff in 2019?', 30, 88);
  tex.needsUpdate = true;
}
function drawAnswer(s: Screen) {
  const { ctx, W, H, tex } = s;
  ctx.fillStyle = '#0d131d'; rr(ctx, 0, 0, W, H, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(169,214,255,.6)'; ctx.lineWidth = 2.5; rr(ctx, 2, 2, W - 4, H - 4, 16); ctx.stroke();
  ctx.fillStyle = '#a9d6ff'; ctx.font = `600 19px ${SANS}`; ctx.fillText('Answer with sources', 30, 44);
  ctx.fillStyle = '#eaf4ff'; ctx.font = `500 27px ${SANS}`;
  ['Order GO/EN/2019/112, dated', '14 March 2019, revised the', 'tariff for the year.'].forEach((l, i) => ctx.fillText(l, 30, 96 + i * 38));
  [['[1] Page 1', 30], ['[2] Record', 222]].forEach(([t, x]) => {
    ctx.fillStyle = 'rgba(61,139,255,.18)'; ctx.strokeStyle = '#3d8bff'; ctx.lineWidth = 2; rr(ctx, x as number, 234, 172, 44, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#eaf4ff'; ctx.font = `600 20px ${SANS}`; ctx.fillText(t as string, (x as number) + 22, 263);
  });
  tex.needsUpdate = true;
}

function Desk() {
  const drive = useDrive();
  const { camera, size } = useThree();
  const place = useLabels(useMemo(() => ['Scanned order, page 1', 'Officer'], []), 's3-l-tag s3-l-vault');
  const look = useMemo(() => new Vector3(-1.1, 0.25, 0), []);
  const off = useMemo(() => new Vector3(0.5, 0.85, 3.6), []);
  const v = useMemo(() => new Vector3(), []);
  const state = useRef({ page: '', rec: '' });

  const r = useMemo(() => {
    const root = new Group();
    // the desk: a dark matte deck with a lit rim, a pool of light under it, and one inlaid line the story runs along
    const deckGeo = rbox(4.6, 0.09, 1.9, 0.04);
    const deck = new Mesh(deckGeo, new MeshStandardMaterial({ color: '#05080d', metalness: 0.3, roughness: 0.7 })); deck.position.y = -0.045; root.add(deck);
    const deckRim = edges(rbox(4.604, 0.094, 1.904, 0.04, 1), '#a9d6ff', 0.32, 40); deckRim.position.y = -0.045; root.add(deckRim);
    const inlayLine = new Mesh(new BoxGeometry(3.7, 0.003, 0.012), mat.glow('#3d8bff', 0.55)); inlayLine.position.set(0.15, 0.002, 0.62); root.add(inlayLine);
    const pool = new Mesh(new PlaneGeometry(10.5, 4.6), poolMat(undefined, 0.2)); pool.rotation.x = -Math.PI / 2; pool.position.y = -0.1; root.add(pool);
    // the easel: a lit backing board on a foot, leaning back slightly, the page on it
    const easel = new Group(); easel.position.copy(PAGE); easel.rotation.x = PAGE_TILT; root.add(easel);
    const board = new Mesh(rbox(PW + 0.1, PH + 0.1, 0.05, 0.025), mat.graphite('#101620')); board.position.z = -0.03; easel.add(board);
    const page = canvasTex(600, 848);
    drawPage(page.ctx, page.W, page.H, 0, 0, false); page.tex.needsUpdate = true;
    const sheet = new Mesh(new PlaneGeometry(PW, PH), new MeshBasicMaterial({ map: page.tex, toneMapped: false }));
    const boardEdge = edges(rbox(PW + 0.104, PH + 0.104, 0.054, 0.025, 1), '#a9d6ff', 0.35, 40); boardEdge.position.z = -0.03; easel.add(boardEdge);
    easel.add(sheet);
    const foot = new Mesh(rbox(0.7, 0.05, 0.42, 0.02), mat.graphite()); foot.position.set(PAGE.x, 0.025, PAGE.z - 0.08); root.add(foot);
    const strut = new Mesh(rbox(0.06, PAGE.y - 0.1, 0.05, 0.015), mat.graphite()); strut.position.set(PAGE.x, (PAGE.y - 0.1) / 2 + 0.03, PAGE.z - 0.24); root.add(strut);
    // the scanner bar and the light it leaves on the page
    const bar = new Group(); easel.add(bar);
    const barBody = new Mesh(rbox(PW + 0.16, 0.045, 0.05, 0.02), mat.graphite('#161d2a')); barBody.position.z = 0.04; bar.add(barBody);
    const barLight = new Mesh(new BoxGeometry(PW + 0.02, 0.01, 0.01), mat.glow('#eaf4ff', 1)); barLight.position.set(0, -0.028, 0.05); bar.add(barLight);
    const barGlow = new Mesh(new PlaneGeometry(PW, 0.16), mat.glow('#3d8bff', 0.28)); barGlow.position.set(0, -0.03, 0.012); bar.add(barGlow);
    const wash = new Mesh(new PlaneGeometry(PW, 1), mat.glow('#3d8bff', 0.12)); wash.position.z = 0.004; easel.add(wash);
    // the four fact chips
    const chips = FACTS.map((f) => {
      const t = canvasTex(320, 84);
      t.ctx.fillStyle = '#0d131d'; rr(t.ctx, 0, 0, 320, 84, 14); t.ctx.fill();
      t.ctx.strokeStyle = '#3d8bff'; t.ctx.lineWidth = 3; rr(t.ctx, 2, 2, 316, 80, 12); t.ctx.stroke();
      t.ctx.fillStyle = '#a9d6ff'; t.ctx.font = `600 18px ${SANS}`; t.ctx.fillText(f.label, 18, 30);
      t.ctx.fillStyle = '#ffffff'; t.ctx.font = `600 26px ${SANS}`; t.ctx.fillText(f.unsure ?? f.value, 18, 66);
      t.tex.needsUpdate = true;
      const m = new Mesh(new PlaneGeometry(0.42, 0.11), new MeshBasicMaterial({ map: t.tex, transparent: true, toneMapped: false, opacity: 0, depthWrite: false }));
      root.add(m); return m;
    });
    // the record, standing
    const rec = buildScreen(REC_W, REC_H, 640); rec.frame.position.copy(REC); rec.frame.rotation.set(-0.05, -0.1, 0); root.add(rec.frame);
    const recFoot = new Mesh(rbox(0.6, 0.05, 0.36, 0.02), mat.graphite()); recFoot.position.set(REC.x, 0.025, REC.z - 0.04); root.add(recFoot);
    const recStrut = new Mesh(rbox(0.06, REC.y - REC_H / 2 + 0.05, 0.05, 0.015), mat.graphite()); recStrut.position.set(REC.x, (REC.y - REC_H / 2) / 2 + 0.04, REC.z - 0.06); root.add(recStrut);
    // question and answer cards, rising from the desk on the right
    const q = buildScreen(0.98, 0.25, 512); q.frame.position.set(QA_X, 1.46, 0.16); q.frame.rotation.y = -0.34; root.add(q.frame);
    const a = buildScreen(0.98, 0.58, 512); a.frame.position.set(QA_X, 0.98, 0.16); a.frame.rotation.y = -0.34; root.add(a.frame);
    drawQuestion(q); drawAnswer(a);
    // the officer
    const officer = new Group(); root.add(officer);
    const body = new Mesh(new CylinderGeometry(0.08, 0.12, 0.4, 24), mat.graphite('#2a3446')); body.position.y = 0.2; officer.add(body);
    const head = new Mesh(new SphereGeometry(0.07, 24, 16), mat.graphite('#2a3446')); head.position.y = 0.48; officer.add(head);
    const oRingGeo = new TorusGeometry(0.17, 0.006, 6, 40); oRingGeo.rotateX(Math.PI / 2);
    const oRing = new Mesh(oRingGeo, mat.glow('#ffd9a8', 0.6)); oRing.position.y = 0.01; officer.add(oRing);
    // citation beams from the answer back to the page and the record
    root.updateMatrixWorld(true);
    // the two source chips on the answer card (canvas 512 × a.H; chips centred at y 256, x 116 and 308)
    const aCite1 = a.mesh.localToWorld(new Vector3((116 / 512 - 0.5) * 0.98, (0.5 - 256 / a.H) * 0.58, 0.01));
    const aCite2 = a.mesh.localToWorld(new Vector3((308 / 512 - 0.5) * 0.98, (0.5 - 256 / a.H) * 0.58, 0.01));
    const pagePt = sheet.localToWorld(new Vector3((200 / 600 - 0.5) * PW, (0.5 - FACTS[3].v) * PH, 0.01));
    const recPt = rec.mesh.localToWorld(new Vector3(0, (0.5 - FIELD_V(0)) * REC_H, 0.01));
    const beam1 = buildStream(aCite1, pagePt, 0.75, 4, 0.008);
    const beam2 = buildStream(aCite2, recPt, 0.35, 3, 0.008);
    root.add(beam1.tube, beam1.dots, beam2.tube, beam2.dots);
    // chip paths: from each fact on the page, lifting off, into its field on the record
    const from = FACTS.map((f) => sheet.localToWorld(new Vector3((0.36 - 0.5) * PW + 0.1, (0.5 - f.v) * PH, 0.02)));
    const lift = from.map((p, i) => p.clone().add(new Vector3(0.35 + i * 0.04, 0.05, 0.42)));
    const to = FACTS.map((_, i) => rec.mesh.localToWorld(new Vector3(-0.12, (0.5 - FIELD_V(i)) * REC_H + 0.02, 0.03)));
    return { root, page, sheet, bar, wash, chips, rec, q, a, officer, oRing, beam1, beam2, from, lift, to, easel };
  }, []);

  useEffect(() => { drawRecord(r.rec, { filled: 0, flag: 0 }, 0); }, [r]);
  const tmp = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const t = drive.t, dt = drive.dt, p = drive.raw, ps = drive.p;
    // 1 · scan: the bar sweeps down; the read part of the page washes blue
    const sc = smooth(clamp(ps / 0.18));
    r.bar.position.y = PH / 2 + 0.03 - sc * (PH + 0.06);
    r.bar.visible = ps < 0.24;
    const wh = Math.max(0.001, sc * PH); r.wash.scale.y = wh; r.wash.position.y = PH / 2 - wh / 2;
    (r.wash.material as MeshBasicMaterial).opacity = 0.06 * (1 - smooth(clamp((ps - 0.22) / 0.06)));
    // 2 · facts found: highlights on the page
    const hl = p < 0.2 ? 0 : Math.min(4, 1 + Math.floor((p - 0.2) / 0.03));
    const readQ = Math.round(sc * 16) / 16, citeOn = ps > 0.92;
    const pk = `${hl}|${readQ}|${citeOn ? 1 : 0}`;
    if (pk !== state.current.page) { state.current.page = pk; drawPage(r.page.ctx, r.page.W, r.page.H, hl, readQ, citeOn); r.page.tex.needsUpdate = true; }
    // chips lift (step 2) and fly into the record (step 3)
    r.chips.forEach((c, i) => {
      const up = smooth(clamp((ps - 0.24 - i * 0.025) / 0.1));
      const fly = smooth(clamp((ps - 0.41 - i * 0.035) / 0.1));
      tmp.copy(r.from[i]).lerp(r.lift[i], up);
      if (fly > 0) { tmp.lerp(r.to[i], fly); tmp.z += Math.sin(fly * Math.PI) * 0.35; tmp.y += Math.sin(fly * Math.PI) * 0.12; }
      c.position.copy(tmp); c.lookAt(tmp.x + 0.3, tmp.y + 0.4, tmp.z + 3.5);
      const op = up * (1 - smooth(clamp((fly - 0.85) / 0.15)));
      (c.material as MeshBasicMaterial).opacity = op; c.visible = op > 0.003;
      c.scale.setScalar(Math.max(0.001, 0.85 + 0.15 * up - 0.3 * fly));
    });
    // the record fills as chips land; the date is flagged, then checked
    const filled = FACTS.reduce((n, _, i) => n + (ps > 0.41 + i * 0.035 + 0.095 ? 1 : 0), 0);
    const flag: 0 | 1 | 2 = p >= 0.72 ? 2 : p >= 0.6 ? 1 : 0;
    const glowOn = p >= 0.4 ? 1 : 0;
    const key = `${filled}|${flag}|${glowOn}`;
    if (key !== state.current.rec) { state.current.rec = key; drawRecord(r.rec, { filled, flag }, glowOn); }
    // 4 · the officer walks up beside the record, confirms, and steps back
    const come = smooth(clamp((ps - 0.6) / 0.08)), go = smooth(clamp((ps - 0.79) / 0.06));
    const ox = REC.x + 1.05 - 0.38 * come + 0.5 * go;
    r.officer.position.set(ox, 0, 0.55 + 0.1 * go);
    r.officer.scale.setScalar(Math.max(0.001, come * (1 - go)));
    r.officer.rotation.y = -0.6 + 0.2 * Math.sin(t * 1.2);
    (r.oRing.material as MeshBasicMaterial).opacity = (0.35 + 0.35 * Math.sin(t * 3)) * (p >= 0.72 ? 1.4 : 1);
    // 5 · the question, then the answer, then the beams back to the sources
    const qf = smooth(clamp((ps - 0.8) / 0.05)), af = smooth(clamp((ps - 0.86) / 0.05));
    r.q.frame.scale.setScalar(Math.max(0.001, qf)); r.q.frame.position.y = 1.46 - 0.2 * (1 - qf);
    r.a.frame.scale.setScalar(Math.max(0.001, af)); r.a.frame.position.y = 0.98 - 0.25 * (1 - af);
    const bf = smooth(clamp((ps - 0.9) / 0.05));
    setStream(r.beam1, bf, t, 0.42, 1); setStream(r.beam2, bf, t + 0.3, 0.5, 1);
    r.beam1.tube.visible = r.beam2.tube.visible = bf > 0.01;
    for (const bm of [r.beam1, r.beam2]) (bm.tube.material as MeshStandardMaterial).emissive.setRGB(0.22 * bf, 0.5 * bf, 1.1 * bf);

    // the camera travels with the story: page, page and record, record and officer, the whole desk
    const narrow = size.width / Math.max(1, size.height) < 1.2;
    const xk = clamp(ps * 5 - 0.5, 0, 4);
    const K = [[-1.2, 0.28, 3.3], [-0.85, 0.3, 3.6], [-0.45, 0.3, 4.3], [0.15, 0.28, 4.0], [0.25, 0.32, 5.0]];
    const i0 = Math.floor(xk), i1 = Math.min(4, i0 + 1), f = smooth(xk - i0);
    const lx = K[i0][0] + (K[i1][0] - K[i0][0]) * f, ly = K[i0][1] + (K[i1][1] - K[i0][1]) * f, d = (K[i0][2] + (K[i1][2] - K[i0][2]) * f) * (narrow ? (size.width < 520 ? 1.5 : 1.35) : 1);
    const e = 1 - Math.exp(-dt * 3);
    look.x += (lx - look.x) * e; look.y += (ly - look.y) * e;
    off.set(0.45 + drive.px * 0.2, 0.75 - drive.py * 0.1, d);
    camera.position.set(look.x + off.x, look.y + off.y, off.z);
    camera.lookAt(look);

    // labels
    v.set(PAGE.x, 0.08 + GY, PAGE.z + 0.32); place(0, v, 0.8 * clamp(1 - Math.abs(PAGE.x - look.x) / 2.4), 'c', p < 0.2);
    v.set(ox, 0.7 + GY, 0.55); place(1, v, 0.9 * come * (1 - go), 'c', p >= 0.72);
  });

  return (
    <group position={[0, GY, 0]}>
      <primitive object={r.root} />
    </group>
  );
}

/** The document storyline as a working desk; put it inside a PinStory. */
export default function DocDesk({ className = '' }: { className?: string }) {
  return (
    <SceneCanvas mode="pin" className={className} camera={{ position: [-0.7, 0.4, 3.3], fov: 30 }} fog={[7, 15]} envIntensity={0.75}
      label="A typed order on an easel is scanned; four facts lift off the page into a record; the uncertain date is checked by an officer; a question is answered with citations back to the page and the record">
      <Studio keyLight={1.5} rim={1.25} />
      <Desk />
    </SceneCanvas>
  );
}
