'use client';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial,
  Object3D, TorusGeometry, TubeGeometry, Vector3, Color, AdditiveBlending,
} from 'three';
import { SceneCanvas, useDrive, useLabels, clamp, smooth } from './core';
import { Plinth, Studio, edges, mat, rbox } from './kit';
import { buildScreen, buildServers, buildStream, rr, setServers, setStream, type Screen } from './parts';

/* AI dashboards as a working room, in seven steps (StoryPin: step = floor(p × 7)). Five existing systems
   cable into a refinery of three glass plates (raw, cleaned, trusted) where records fall from scattered to
   ordered to lit, into one source of truth; that feeds a live wall screen whose trend draws itself; a dip is
   ringed and explained in a note; a forecast runs on with an early warning; a follow-up moves from open to
   closed; and the department's view joins a State view of seven departments. Values are illustrative,
   the same as the drawn version they replace. */

const GY = -0.55;
const SOURCES = ['ERP', 'MIS', 'Billing', 'GIS', 'e-Office'];
const DEPTS = ['Energy', 'Health', 'Agriculture', 'Education', 'Urban', 'Finance', 'Citizen services'];
const PTS = [0.5, 0.55, 0.53, 0.58, 0.62, 0.6, 0.65, 0.68, 0.7, 0.52, 0.62, 0.66];
const FC = [0.69, 0.72, 0.74];
const TOWER = new Vector3(-1.25, 0, 0.05);
const PLATES = [1.02, 0.74, 0.46];
const SCR = new Vector3(0.62, 1.02, -0.32), SW = 1.72, SH = 1.0;
const RING = new Vector3(2.75, 0, 0.05), RR = 0.62;
const TRACK = new Vector3(1.42, 0, 0.72);
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const o = new Object3D();
const c = new Color();

// chart area on the screen, in the screen's local units
const CX0 = -SW / 2 + 0.12, CX1 = SW / 2 - 0.12, CY0 = -SH / 2 + 0.1, CY1 = 0.02;
const cx = (i: number) => CX0 + (CX1 - CX0) * (i / (PTS.length + FC.length - 1));
const cy = (v: number) => CY0 + (CY1 - CY0) * ((v - 0.42) / 0.36);

function card(w: number, h: number, draw: (s: Screen) => void) { const s = buildScreen(w, h, 640); draw(s); s.tex.needsUpdate = true; return s; }
function panel(s: Screen, border: string) {
  const { ctx, W, H } = s; ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0d131d'; rr(ctx, 0, 0, W, H, 18); ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = 3; rr(ctx, 2, 2, W - 4, H - 4, 16); ctx.stroke();
}

function Room() {
  const drive = useDrive();
  const { camera, size } = useThree();
  const texts = useMemo(() => [...SOURCES, 'Raw', 'Cleaned', 'Trusted', 'Single source of truth', ...DEPTS, 'Open', 'In progress', 'Closed', 'State view'], []);
  const place = useLabels(texts, 's3-l-tag s3-l-how');
  const look = useMemo(() => new Vector3(-2.2, 0, 0), []);
  const dist = useRef(3.3);
  const v = useMemo(() => new Vector3(), []);

  const r = useMemo(() => {
    const root = new Group();
    // 1 · sources: five standard servers in an arc, cabled to the top of the refinery
    const srcAt = SOURCES.map((_, i) => { const a = -0.9 + i * 0.45; return new Vector3(-2.55 + Math.abs(a) * 0.35, 0, a * 1.05); });
    const srcs = srcAt.map((p) => { const s = buildServers(2, 0.4, 0.34, 0.1); s.group.position.copy(p); s.group.rotation.y = Math.atan2(TOWER.x - p.x, TOWER.z - p.z) * 0.6 + 0.6; root.add(s.group); return s; });
    const cables = srcAt.map((p) => { const s = buildStream(new Vector3(p.x + 0.18, 0.18, p.z), new Vector3(TOWER.x - 0.3, PLATES[0] + 0.12, TOWER.z), 0.32, 3, 0.009); root.add(s.tube, s.dots); return s; });
    // 2 · the refinery: a column with three glass plates; records fall through and get ordered
    const post = new Mesh(rbox(0.05, 1.2, 0.05, 0.015), mat.alu()); post.position.set(TOWER.x - 0.44, 0.6, TOWER.z - 0.44); root.add(post);
    const plateM = [mat.glass('#c9b48f', 0.12), mat.glass('#8fbaff', 0.12), mat.glass('#8fbaff', 0.2)];
    const plates = PLATES.map((y, i) => { const g = rbox(0.86, 0.03, 0.86, 0.02); const m = new Mesh(g, plateM[i]); m.position.set(TOWER.x, y, TOWER.z); const e = edges(g, i === 2 ? '#cfe6ff' : '#a9d6ff', 0.35); m.add(e); root.add(m); return m; });
    const NREC = 36;
    const recs = new InstancedMesh(rbox(0.07, 0.012, 0.09, 0.004), new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NREC);
    root.add(recs);
    const core = new Mesh(new CylinderGeometry(0.3, 0.34, 0.22, 48), mat.graphite('#1c2738')); core.position.set(TOWER.x, 0.11, TOWER.z); root.add(core);
    const coreTopM = mat.glow('#3d8bff', 0.2); const coreTop = new Mesh(new CylinderGeometry(0.26, 0.26, 0.004, 48), coreTopM); coreTop.position.set(TOWER.x, 0.224, TOWER.z); root.add(coreTop);
    const feed = buildStream(new Vector3(TOWER.x + 0.32, 0.12, TOWER.z), new Vector3(SCR.x - SW / 2 + 0.1, SCR.y - SH / 2 + 0.05, SCR.z + 0.05), 0.15, 4, 0.01); root.add(feed.tube, feed.dots);
    // 3 · the live wall screen: tiles on its face, the trend as a lit tube drawn in front of it
    const scr = card(SW, SH, (s) => {
      panel(s, 'rgba(169,214,255,.2)');
      const { ctx, W } = s;
      ctx.fillStyle = 'rgba(214,228,244,.7)'; ctx.font = `600 22px ${SANS}`; ctx.fillText('Energy · Revenue division', 28, 44);
      ctx.fillStyle = '#a9d6ff'; ctx.textAlign = 'right'; ctx.fillText('Live', W - 28, 44); ctx.textAlign = 'left';
      [['Collected', '92%'], ['Files pending', '1,284'], ['Service level', '96%']].forEach(([a, b], i) => {
        const x = 28 + i * ((W - 56) / 3);
        ctx.fillStyle = 'rgba(255,255,255,.04)'; rr(ctx, x, 64, (W - 56) / 3 - 14, 96, 12); ctx.fill();
        ctx.fillStyle = 'rgba(214,228,244,.6)'; ctx.font = `500 19px ${SANS}`; ctx.fillText(a, x + 16, 94);
        ctx.fillStyle = '#ffffff'; ctx.font = `600 38px ${SANS}`; ctx.fillText(b, x + 16, 140);
      });
      ctx.fillStyle = 'rgba(214,228,244,.5)'; ctx.font = `500 18px ${SANS}`; ctx.fillText('Collections · 12 weeks', 28, 196);
      ctx.strokeStyle = 'rgba(169,214,255,.08)'; ctx.lineWidth = 2;
      [0.62, 0.74, 0.86].forEach((f) => { ctx.beginPath(); ctx.moveTo(28, f * s.H); ctx.lineTo(W - 28, f * s.H); ctx.stroke(); });
    });
    scr.frame.position.copy(SCR); scr.frame.rotation.y = -0.12; root.add(scr.frame);
    const stand = new Mesh(rbox(0.08, SCR.y - SH / 2, 0.08, 0.02), mat.graphite()); stand.position.set(SCR.x, (SCR.y - SH / 2) / 2, SCR.z - 0.06); root.add(stand);
    const standFoot = new Mesh(rbox(0.6, 0.04, 0.32, 0.015), mat.graphite()); standFoot.position.set(SCR.x, 0.02, SCR.z - 0.06); root.add(standFoot);
    const liveM = mat.glow('#9fe8c4', 0.9); const live = new Mesh(new CylinderGeometry(0.014, 0.014, 0.004, 16), liveM); live.rotation.x = Math.PI / 2; live.position.set(SW / 2 - 0.2, SH / 2 - 0.08, 0.025); scr.frame.add(live);
    const trend = new CatmullRomCurve3(PTS.map((val, i) => new Vector3(cx(i), cy(val), 0.03)), false, 'catmullrom', 0.2);
    const trendTube = new Mesh(new TubeGeometry(trend, 120, 0.011, 6, false), mat.glow('#cfe6ff', 0.95)); scr.frame.add(trendTube);
    const trendN = trendTube.geometry.index!.count;
    const fcPts = [PTS.length - 1, ...FC.map((_, i) => PTS.length + i)].map((i, k) => new Vector3(cx(i), cy(k ? FC[k - 1] : PTS[PTS.length - 1]), 0.03));
    const fcTube = new Mesh(new TubeGeometry(new CatmullRomCurve3(fcPts), 40, 0.007, 6, false), mat.glow('#ffc27a', 0.85)); scr.frame.add(fcTube);
    const fcN = fcTube.geometry.index!.count;
    // forecast band: widening uncertainty
    const bp: number[] = [];
    fcPts.forEach((p, k) => { const w = 0.012 + k * 0.03; bp.push(p.x, p.y - w, 0.028, p.x, p.y + w, 0.028); });
    const bIdx: number[] = []; for (let k = 0; k < fcPts.length - 1; k++) { const a = k * 2; bIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const bg = new BufferGeometry(); bg.setAttribute('position', new Float32BufferAttribute(bp, 3)); bg.setIndex(bIdx);
    const bandM = new MeshBasicMaterial({ color: '#ffc27a', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
    const band = new Mesh(bg, bandM); scr.frame.add(band);
    // 4 · the dip, ringed, and the note that explains it
    const dip = new Vector3(cx(9), cy(PTS[9]), 0.035);
    const ringGeo = new TorusGeometry(0.045, 0.005, 6, 32);
    const dipM = mat.glow('#ffc27a', 0); const dipRing = new Mesh(ringGeo, dipM); dipRing.position.copy(dip); scr.frame.add(dipRing);
    // what is drawn on the screen goes after the screen's own (transparent) face, whatever the camera angle
    [trendTube, fcTube, band, dipRing, live].forEach((m) => { m.renderOrder = 3; });
    const note = card(1.3, 0.3, (s) => {
      panel(s, 'rgba(169,214,255,.45)'); const { ctx } = s;
      ctx.fillStyle = '#a9d6ff'; ctx.font = `600 19px ${SANS}`; ctx.fillText('AI note · what changed, and why', 26, 38);
      ctx.fillStyle = '#ffffff'; ctx.font = `500 23px ${SANS}`; ctx.fillText('Collections fell 8% in Division 4 this week.', 26, 82);
      ctx.fillStyle = 'rgba(214,228,244,.75)'; ctx.font = `400 19px ${SANS}`; ctx.fillText('Two large accounts missed their due date. 2 source records.', 26, 118);
    });
    note.frame.position.set(SCR.x - 0.42, 0.36, SCR.z + 0.5); note.frame.rotation.set(-0.25, -0.12, 0); root.add(note.frame);
    // 5 · the early warning
    const warn = card(1.0, 0.13, (s) => {
      panel(s, '#ffc27a'); const { ctx, W, H } = s;
      ctx.fillStyle = '#ffd9a8'; ctx.font = `600 24px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText('Early warning · Division 7 may miss target', W / 2, H / 2 + 8); ctx.textAlign = 'left';
    });
    warn.frame.position.set(SCR.x + 0.45, SCR.y + SH / 2 + 0.16, SCR.z + 0.06); warn.frame.rotation.y = -0.12; root.add(warn.frame);
    // 6 · the follow-up: a card, three pads, and a token that moves to closure
    const fu = card(1.3, 0.24, (s) => {
      panel(s, 'rgba(169,214,255,.3)'); const { ctx } = s;
      ctx.fillStyle = '#a9d6ff'; ctx.font = `600 19px ${SANS}`; ctx.fillText('Follow-up · tracked to closure', 26, 40);
      ctx.fillStyle = '#ffffff'; ctx.font = `500 21px ${SANS}`; ctx.fillText('Division 4 · assigned to the division officer · due Friday', 26, 84);
    });
    fu.frame.position.set(TRACK.x, 0.4, TRACK.z - 0.14); fu.frame.rotation.set(-0.35, -0.2, 0); root.add(fu.frame);
    const pads = [0, 1, 2].map((k) => { const m = new Mesh(new CylinderGeometry(0.13, 0.14, 0.03, 36), mat.dark('#121823')); m.position.set(TRACK.x - 0.42 + k * 0.42, 0.015, TRACK.z + 0.22); root.add(m); return m; });
    const padRims = pads.map((p) => { const g = new TorusGeometry(0.135, 0.005, 6, 40); g.rotateX(Math.PI / 2); const m = new Mesh(g, mat.glow('#a9d6ff', 0.12)); m.position.copy(p.position); m.position.y = 0.032; root.add(m); return m; });
    const tokGeo = rbox(0.1, 0.1, 0.1, 0.025);
    const tokM = mat.glow('#cfe6ff', 0); const tok = new Mesh(tokGeo, tokM); root.add(tok);
    // 7 · the State view: seven departments around one core
    const ringG = new Group(); ringG.position.copy(RING); root.add(ringG);
    const sCore = new Mesh(new CylinderGeometry(0.2, 0.24, 0.2, 48), mat.graphite('#1c2738')); sCore.position.y = 0.1; ringG.add(sCore);
    const sCoreTopM = mat.glow('#3d8bff', 0.15); const sCoreTop = new Mesh(new CylinderGeometry(0.17, 0.17, 0.004, 40), sCoreTopM); sCoreTop.position.y = 0.203; ringG.add(sCoreTop);
    const orbitG = new TorusGeometry(RR, 0.004, 6, 96); orbitG.rotateX(Math.PI / 2);
    const orbitM = mat.glow('#a9d6ff', 0.1); const orbit = new Mesh(orbitG, orbitM); orbit.position.y = 0.02; ringG.add(orbit);
    const deptAt = DEPTS.map((_, i) => { const a = (i / DEPTS.length) * Math.PI * 2 + Math.PI * 0.5; return new Vector3(Math.cos(a) * RR, 0, Math.sin(a) * RR); });
    const nodes = new InstancedMesh(new CylinderGeometry(0.07, 0.08, 0.12, 24), mat.graphite('#1f2938'), DEPTS.length);
    const nodeTops = new InstancedMesh(new CylinderGeometry(0.06, 0.06, 0.004, 24), mat.glow('#ffffff', 1), DEPTS.length);
    const links = new InstancedMesh(new BoxGeometry(1, 0.006, 0.012), mat.glow('#ffffff', 1), DEPTS.length);
    deptAt.forEach((p, i) => {
      o.position.set(p.x, 0.06, p.z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); nodes.setMatrixAt(i, o.matrix);
      o.position.y = 0.122; o.updateMatrix(); nodeTops.setMatrixAt(i, o.matrix);
      o.position.set(p.x / 2, 0.03, p.z / 2); o.rotation.set(0, -Math.atan2(p.z, p.x), 0); o.scale.set(RR - 0.1, 1, 1); o.updateMatrix(); links.setMatrixAt(i, o.matrix);
    });
    ringG.add(nodes, nodeTops, links);
    const toState = buildStream(new Vector3(SCR.x + SW / 2 - 0.05, SCR.y - 0.2, SCR.z + 0.05), new Vector3(RING.x + deptAt[0].x, 0.14, RING.z + deptAt[0].z - 0.05), 0.3, 3, 0.009);
    root.add(toState.tube, toState.dots);
    return { root, srcs, srcAt, cables, plates, recs, NREC, coreTopM, feed, scr, liveM, trendTube, trendN, fcTube, fcN, bandM, dipRing, dipM, note, warn, fu, pads, padRims, tok, tokM, sCoreTopM, orbitM, deptAt, nodeTops, links, toState };
  }, []);

  useFrame(() => {
    const t = drive.t, dt = drive.dt, p = drive.raw, ps = drive.p;
    const N = 7, f = Math.min(N - 0.0001, p * N), step = Math.floor(f), lp = f - step;
    const fs = Math.min(N - 0.0001, ps * N);
    const reach = (i: number) => smooth(clamp(fs - i)); // eases in across step i, then holds

    // 1 · sources come alive and their cables run
    const s0 = reach(0) > 0 ? 1 : 0;
    r.srcs.forEach((s, i) => setServers(s, 0.15 + 0.85 * s0, t + i));
    r.cables.forEach((s, i) => setStream(s, clamp(fs * 1.2 - i * 0.12), t + i * 0.3, 0.45, 1));
    // 2 · records fall through the plates: scattered, then ordered, then lit, into the source of truth
    const flow = clamp(fs - 0.6) > 0 ? 1 : 0;
    for (let j = 0; j < r.NREC; j++) {
      const u = ((t * 0.16 + j / r.NREC) % 1);
      const y = 1.32 - u * 1.12;
      const seed = (j * 37) % 11 / 11 - 0.5, seed2 = (j * 53) % 13 / 13 - 0.5;
      const order = clamp((PLATES[0] - y) / (PLATES[0] - PLATES[2]));
      const gx = ((j % 6) - 2.5) * 0.11, gz = (Math.floor(j / 6) % 6 - 2.5) * 0.11;
      const x = TOWER.x + (seed * 0.7) * (1 - order) + gx * order * 0.9, z = TOWER.z + (seed2 * 0.7) * (1 - order) + gz * order * 0.9;
      o.position.set(x, y, z); o.rotation.set(0, (1 - order) * seed * 3, (1 - order) * seed2 * 0.8);
      o.scale.setScalar(flow && y > 0.25 ? 1 : 0.001); o.updateMatrix(); r.recs.setMatrixAt(j, o.matrix);
      const lit = y < PLATES[2] ? 1 : y < PLATES[1] ? 0.6 : 0.3;
      if (lit === 1) c.setRGB(0.6, 0.85, 1.6); else if (lit === 0.6) c.setRGB(0.75, 0.85, 1.0); else c.setRGB(0.75, 0.7, 0.6);
      r.recs.setColorAt(j, c);
    }
    r.recs.instanceMatrix.needsUpdate = true; if (r.recs.instanceColor) r.recs.instanceColor.needsUpdate = true;
    o.rotation.set(0, 0, 0); o.scale.setScalar(1);
    r.coreTopM.opacity = 0.12 + reach(1) * (0.55 + 0.2 * Math.sin(t * 2.4));
    // 3 · the screen goes live; the trend draws
    setStream(r.feed, reach(2), t, 0.5, 1);
    r.liveM.opacity = reach(2) * (Math.sin(t * 4) > 0 ? 0.95 : 0.25);
    r.trendTube.geometry.setDrawRange(0, Math.floor(r.trendN * clamp(fs - 2) / 6) * 6 || 0);
    r.trendTube.visible = fs > 2.02;
    // 4 · the dip is ringed; the note rises
    const s3 = reach(3);
    r.dipM.opacity = s3 * (0.6 + 0.35 * Math.sin(t * 4)); r.dipRing.scale.setScalar(1 + 0.25 * Math.sin(t * 4) * s3);
    r.note.frame.scale.setScalar(Math.max(0.001, s3)); r.note.frame.position.y = 0.36 - 0.15 * (1 - s3);
    // 5 · the forecast runs on, its band widens, the warning appears
    const s4 = reach(4);
    r.fcTube.geometry.setDrawRange(0, Math.floor(r.fcN * s4 / 6) * 6); r.fcTube.visible = s4 > 0.02;
    r.bandM.opacity = 0.16 * s4;
    r.warn.frame.scale.setScalar(Math.max(0.001, smooth(clamp((fs - 4.4) / 0.4))));
    // 6 · the follow-up moves from open to closed
    const s5 = reach(5);
    r.fu.frame.scale.setScalar(Math.max(0.001, s5));
    const pos = step < 5 ? 0 : step > 5 ? 2 : Math.min(2, lp * 2.6);
    const pi = Math.min(2, Math.floor(pos)), pf = smooth(pos - pi);
    const ax = r.pads[pi].position.x, bx = r.pads[Math.min(2, pi + 1)].position.x;
    r.tok.position.set(ax + (bx - ax) * pf, 0.1 + Math.sin(pf * Math.PI) * 0.12, TRACK.z + 0.22);
    r.tokM.opacity = s5 * 0.9; r.tok.scale.setScalar(Math.max(0.001, s5));
    r.padRims.forEach((m, j) => { (m.material as MeshBasicMaterial).opacity = 0.1 + (s5 > 0.5 && Math.round(pos) === j ? 0.7 : j < pos ? 0.3 : 0); });
    // 7 · the department joins the State view, then every link lights
    const s6 = reach(6);
    setStream(r.toState, s6, t, 0.45, 1);
    r.sCoreTopM.opacity = 0.1 + s6 * (0.55 + 0.2 * Math.sin(t * 2));
    r.orbitM.opacity = 0.08 + 0.3 * s6;
    for (let i = 0; i < DEPTS.length; i++) {
      const on = smooth(clamp((fs - 6) * 3 - i * 0.25));
      const lv = i === 0 ? 0.3 + 0.9 * s6 : 0.12 + 0.8 * on;
      c.setRGB(0.45 * lv, 0.72 * lv, 1.0 * lv); r.nodeTops.setColorAt(i, c);
      c.setRGB(0.4 * on, 0.65 * on, 1.0 * on); r.links.setColorAt(i, c);
    }
    if (r.nodeTops.instanceColor) r.nodeTops.instanceColor.needsUpdate = true;
    if (r.links.instanceColor) r.links.instanceColor.needsUpdate = true;

    // the camera visits each part in turn, then stands back for the State view
    const narrow = size.width / Math.max(1, size.height) < 1.2;
    const K: [number, number, number, number][] = [[-2.05, 0.45, 0.0, 3.6], [-1.3, 0.55, 0.05, 3.4], [0.55, 0.78, -0.2, 3.3], [0.35, 0.62, 0.05, 3.4], [0.75, 0.9, -0.2, 3.3], [1.4, 0.28, 0.78, 2.9], [0.5, 0.45, 0.1, 6.7]];
    const xk = clamp(fs - 0.35, 0, 6), i0 = Math.floor(xk), i1 = Math.min(6, i0 + 1), fk = smooth(xk - i0);
    const L = K[i0].map((a, j) => a + (K[i1][j] - a) * fk);
    const e = 1 - Math.exp(-dt * 3);
    look.x += (L[0] - look.x) * e; look.y += (L[1] + GY * 0.4 - look.y) * e; look.z += (L[2] - look.z) * e;
    dist.current += (L[3] * (narrow ? 1.4 : 1) - dist.current) * e;
    camera.position.set(look.x + 0.32 * dist.current + drive.px * 0.2, look.y + 0.5 * dist.current - drive.py * 0.1, look.z + 0.92 * dist.current);
    camera.lookAt(look);

    // labels, shown where the story is
    const near = (x: number) => clamp(1.5 - Math.abs(x - look.x) / (dist.current * 0.62));
    const wide = step === 6 ? 1 : 0;
    r.srcAt.forEach((sp, i) => { v.set(sp.x, 0.36 + GY, sp.z); place(i, v, 0.9 * near(sp.x) * (1 - wide * (narrow ? 1 : 0.6)), 'c', step === 0); });
    ['Raw', 'Cleaned', 'Trusted'].forEach((_, i) => { v.set(TOWER.x + 0.48, PLATES[i] + GY, TOWER.z + 0.4); place(5 + i, v, 0.9 * near(TOWER.x) * (1 - wide), 'l', step === 1); });
    v.set(TOWER.x, 0.3 + GY, TOWER.z + 0.42); place(8, v, 0.9 * near(TOWER.x) * reach(1) * (1 - wide * (narrow ? 1 : 0.4)), 'c', step === 1);
    r.deptAt.forEach((dp, i) => { v.set(RING.x + dp.x * 1.25, 0.2 + GY, RING.z + dp.z * 1.25); place(9 + i, v, size.width < 560 ? 0 : 0.85 * near(RING.x) * reach(6), dp.x > 0.15 ? 'l' : dp.x < -0.15 ? 'r' : 'c', step === 6 && i === 0); });
    ['Open', 'In progress', 'Closed'].forEach((_, j) => { const pd = r.pads[j].position; v.set(pd.x, 0.04 + GY, pd.z + 0.22); place(16 + j, v, 0.9 * s5 * near(TRACK.x) * (1 - wide * (narrow ? 1 : 0.5)), 'c', step === 5 && Math.round(pos) === j); });
    v.set(RING.x, 0.42 + GY, RING.z); place(19, v, 0.95 * reach(6), 'c', step === 6);
  });

  return (
    <group position={[0, GY, 0]}>
      <Plinth w={6.9} d={2.9} y={0} glow={0.14} />
      <primitive object={r.root} />
    </group>
  );
}

/** The dashboards storyline as a working room; put it inside a StoryPin (its section is marked data-pin). */
export default function DashRoom({ className = '' }: { className?: string }) {
  return (
    <SceneCanvas mode="pin" className={className} camera={{ position: [-1.1, 1.3, 2.9], fov: 30 }} fog={[8, 18]} envIntensity={0.75}
      label="Five existing systems feed a refinery of raw, cleaned and trusted data into one source of truth; a live screen shows the trend, explains a dip, forecasts with an early warning, a follow-up moves to closed, and the department joins a State view">
      <Studio keyLight={1.5} rim={1.25} />
      <Room />
    </SceneCanvas>
  );
}
