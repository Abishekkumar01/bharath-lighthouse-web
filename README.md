# Bharath Lighthouse website (blh-web)

This is the Bharath Lighthouse website: a scroll-driven 3D home film plus 30-odd content pages.

It runs on Next.js 16 (App Router, Turbopack, Cache Components), React 19, Three.js with React Three Fiber and postprocessing, GSAP, Lenis and Tone.js. All pages prerender as static HTML.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000  (use localhost, not 127.0.0.1)
npm run build && npm start
```

Hosting is not set up. Any Node host or static-capable platform that runs `next start` will work.

## How the home page works

One `<Canvas>` (`src/components/three/Stage.tsx`) stays mounted behind the page. Scroll drives everything.

| File | Role |
|---|---|
| `components/three/director.ts` | Maps scroll to chapter, progress `r`, camera keyframes and veil. **All camera moves live here.** |
| `components/home/Home.tsx` | The eight chapters (`<Chapter id vh>`) and their text "beats" (`<Beat chapter from to>`) |
| `components/home/Beats.tsx` | rAF loop that feeds `--in`/`--out` CSS variables to the beats |
| `components/three/worlds/*` | One world per chapter group; each hides itself when its chapter is not active |
| `components/three/hotspots.tsx` | igloo-style click markers: 3D-anchored numbered points that open a decoding text panel with a sound (copy in `content/film.ts`) |
| `components/three/rig.ts` | The one constant light rig, retuned per world every frame (never add lights inside a world) |
| `lib/audio.ts` | Sound with Tone.js: an original ambient score synthesised live, layers for the tunnel, construction, compute hall and network, plus `public/sfx/menu-open.mp3` (the full-screen menu) and `unlock.mp3` (the film looping back to the start); clicks are soft synthesised sounds. Off until the visitor turns it on with the small sound button. The mix runs through a 65 Hz high-pass, a gentle compressor, a trim and a limiter, with a fixed output latency, so it stays clean on laptop speakers |
| `components/home/Loader.tsx` + `components/loader/*` | The logo loader: the mark builds from a point, the wordmark and status lines follow, then one Enter (or Enter, Space or a scroll) lifts a cloth to reveal the hero. It stays up until every shader is compiled and every world has rendered once |

Chapters and worlds:

1. **Intro** (`RingWorld`): the BLH mark built from its real geometry. Machined segments lock into a gate around it, then the camera passes through into a tunnel of rotating segmented rings.
2. **Bharat** (`IndiaWorld`): signal routes arrive from the sea, power up India's outline, reach every State capital, and dive into Karnataka.
3. **Foundation** (`SoudhaWorld`): the plan is swept onto the podium, the blueprint wireframe draws itself in construction order, and the Vidhana Soudha rises module by module in fine layers. The podium rings fill like a dial. Mission (left) and vision (right) sit either side, and a geodesic aura closes over the building.
4. **Governance** (`CoreWorld`): the six-layer framework as a modular machine. Afterwards one question travels the governed path: officer, access check, department records, model draft, officer review gate, audit.
5. **Compute** (`ComputeWorld`): a walkthrough of a GPU hall at eye height. A GPU tray slides out on telescopic rails and has clickable markers.
6. **Scale** and **Impact** (`NetworkWorld`): a night valley. The mountains sink to reveal modular AI factories joined by roads of light, and four trunk lines fire the whole network up.
7. **Begin** (`LogoWorld`): the 3D mark assembles from scattered studs.

World handovers are soft dark blends, never bright flashes.

Performance notes (tuned on an Intel UHD integrated GPU, the default for most browsers on laptops):
- **No shader stalls while scrolling.** Every world shares one constant light rig. Fog is always on and there are no shadows, because changing any of these forces a shader recompile (a 1–3 s freeze). The loader pre-compiles everything (`gl.compileAsync`), uploads every texture and renders each world once before the visitor can scroll.
- **No expensive passes:** no reflector floors, transmission glass or MSAA. Bloom blends additively (6 mip levels, 5 on integrated GPUs). Antialiasing is FXAA on integrated GPUs and SMAA on discrete ones, and it **must stay in its own pass** (`<EffectGroup>`): merged into the bloom pass it re-reads the raw scene at edges and cut black rings around every light.
- The canvas starts at a device pixel ratio of 1 on integrated GPUs (1.5 on discrete GPUs). It steps between 0.75 and 1.25 automatically if frames drop (`PerformanceMonitor`).
- The page avoids `backdrop-filter`, animated full-screen overlays and CSS filters over the canvas. They force the browser to recomposite every frame.
- Additive light is capped, so stacked pixels can never reach half-float infinity. Uncapped, bloom turned such pixels into white blobs.
- On tall (portrait) screens the camera lens widens so every subject still fits.
- **Laptops with two GPUs (Intel + NVIDIA):** in Windows Settings → System → Display → Graphics, set the browser to "High performance" to run on the discrete GPU.
- **Caching:** the site is static and prerendered, so Redis or a server cache would not help. Serve the production build (`npm run build && npm start`, or any CDN) and it loads from cache. Dev mode (`npm run dev`) is much slower than production.

Debug: append `?nopost` to render without post-processing, or `?nobloom`, `?notm`, `?novig`, `?nonoise`, `?noaa` to switch off one effect.

Chapters overlap by one screen (`.chapter + .chapter` in `globals.css`), so a new world fades up while the last one's text slides away; there is no empty scroll between chapters. On phones each text beat carries its own soft dark backing so it reads over the 3D.

## Inner pages

The shared kit is in `components/page/Kit.tsx`: `PageHero`, `SubNav`, `Section`, `Cards`, `Stats`, `Steps`, `Layers`, `Feature`, `Quote`, `LogoStrip`, `CtaBand`, `Related`, `Note`, plus `Compare`, `Faq`, `Tiers` and `StoryIndex`. Reveal and parallax motion is in `Motion.tsx`. Each product page follows one grammar: a hero with its own live diagram, the problem, capabilities, a comparison, the process, trust, FAQ and a call to action.

On inner pages the header slides away while you read down and returns when you scroll up. The section tabs (`SubNav`) dock under it and take its place when it hides (`html[data-hdr]`); once the page moves, the header turns solid (`html[data-scrolled]`).

The page heroes are stills rendered from the site's own 3D scenes (`public/media/*.webp`).

| Route | Content source |
|---|---|
| `/neural-ai-governance` | Whitepaper + State programme deck |
| `/platform/[slug]` (`sovereign-ai`, `voice-ai`, `document-intelligence`) | `content/platform.ts` + `components/story/platform/*`, `components/voice/*` |
| `/platform/nl-to-sql`, `/platform/ai-dashboards` | page files + `components/data/*` (`/platform/decision-analytics` redirects to AI Dashboards) |
| `/ai-cloud` (model-training boilerplates, compute, how renting works, estimator, FAQ) | `components/cloud/*`. Prices read "Rates on request" until `RATES` in `components/cloud/Estimator.tsx` is filled in |
| `/solutions/[slug]` (`government`, `energy-utilities`, `defence`, `water-infrastructure`, `industry-msme`, `citizen-services`) | `content/solutions.ts` |
| `/case-studies` + 6 detail pages | `content/cases.ts` (old-site case studies, rewritten) |
| `/insights` + 4 articles | `content/insights.ts` (old-site blog, cleaned) |
| `/about`, `/leadership`, `/infrastructure`, `/centre-of-excellence`, `/careers`, `/contact` | page files |
| Navigation, contact details | `content/site.ts` |

The contact form has no backend. It opens the visitor's email app with the message filled in. Connect a form service or API route when hosting is decided.

## Content rules (keep these when editing copy)

- **Never write "data centre".** Compute is shown, not claimed. BLH does not own or operate hosting facilities; the copy says "government-controlled, India-based infrastructure".
- The 40–60% / 30–50% / 25–40% figures are **programme targets**. Kompact AI figures are **vendor claims or benchmarks**. Decision-analytics test numbers are **prototype, synthetic data**. Keep these labels.
- No internal codenames anywhere (no "Mitra"; use "Conversational Voice AI"). No third-party model names. No code jargon.
- No invented prices or figures. AI Cloud shows "Rates on request" until BLH supplies rates.
- British/Indian spelling: programme, centre, organisation.

## Round 2 changes (24 Dec 2026)

- **Opening:** the loader enters by itself. Then a saffron and green silk wraps the hero logo and leaves (`components/three/IntroSilk.tsx`). Switch it with `INTRO = 'tricolour' | 'classic'` in `components/loader/intro.ts`, or test with `?intro=classic` / `?intro=tricolour`. The loader and intro play only on a real page load. Returning home through a link skips them, and the 3D fades straight in on the hero.
- **Music (round 3):**
  - The round-1 score is back for the whole film (`lib/audio.ts`). Across India leans softer and warmer, with a slow piano phrase. The Soudha's aura lifts the choir and pad.
  - Compute-hall room tone, doors, doorway air and the GPU tray are in `lib/audio/fx.ts`.
  - `unlock.mp3` plays when the film loops to the start, and `menu-open.mp3` when the menu opens. `click.mp3` is no longer used.
  - The round-2 per-chapter cues are removed: they leaked synth voices (up to ~2,560 sources at once), and that caused the crackle.
- **Inner-page 3D:** `components/scene3d/` holds small scroll-driven canvases that pause off screen: the governance stack, department islands, record piles and data cubes. Add `?no3d` to compare without them.
- **Design language:** pill buttons, 18px-radius cards, sentence-case sans nav and labels. `Section tone="graphite" | "slate" | "light"` gives shade variety. No chamfers, corner brackets, ruler ticks or `////` eyebrows. The cursor is in `components/layout/Cursor.tsx`.
- **Case studies:** each project has its own small animated visual (`components/cases/CaseVisual.tsx`) instead of stock renders.
- **Opening (round 3, silk revised 24 Dec):**
  - The loader → the unveiling (`components/loader/show.ts`, `cloth.ts`): light turns the loader frame into pearl silk, and the silk is drawn aside like the curtain over a plaque at an inauguration. On landscape screens it gathers to the left, toward the headline; on phones it falls. The mark and the tricolour are uncovered first, and a line of light runs along the cloth's edge as it passes over the words. The headline is set in place beneath the cloth, so it is unveiled, not animated in. The gathered cloth then sinks into the dark and fades off the edge. White, saffron and green make the tricolour. In dev, `window.__ldScale = 0.3` films the hand-over in slow motion.
  - → the satin story (`components/three/IntroSilk.tsx` plus `silk/`), cued as the cloth leaves the mark, about 6 s:
    0. The headline rises first (0.1 s, `data-intro-aura`), and the silk forms beside it (above it on phones).
    1. Saffron is drawn in from the right, green rises from the lower left (0–2.3 s). Each is one broad sheet of silk, not a ribbon: a fine, nearly transparent wisp at the free end, a slimmer band where it circles the mark, and broad where it trails away to its own side (`legK`). It rolls only partway as it flows (`roll`), never a full rope-like twist, and its hems flutter.
    2. They settle loosely round the mark with open air between cloth and mark (`R_X`, `R_Y`): saffron over the top and down the left, green under the bottom and up the right. Each end tucks softly behind the other's start, so together they close one airy circle with no doubled cloth. Held, the cloth breathes slowly.
    3. Light runs along both ribbons round the circle and into the mark. Its dots light ring by ring toward the centre, the B flares, and one wave answers outward (≈2–3.8 s; `introState.charge`/`power`, read in `worlds/RingWorld.tsx`).
    4. Released (4.05 s), each sheet relaxes, lets go of the mark and drifts away to its own side, out of the light: it darkens first (`uDim`), then fades (gone by ≈5.5 s).
  - Wind (24 Dec): the loop is never a drawn circle. Broad swells travel round it, it swings toward and away from the viewer (real depth, so the camera's pointer parallax moves it against the mark), and the trailing legs wave (`wind` in `silk/ribbon.ts` `build`). It flies in narrow and twisting, then spreads open and its rolls relax (`hw0`, `roll0` in `IntroSilk.tsx`). Width gusts travel along the cloth.
  - Physics and finish (24 Dec polish): waves run from the leading free end back along each sheet; flung round the mark it swings out a little wide and settles; once it slows, gravity lets the trailing leg sag (`sag` in `silk/ribbon.ts` `build`). The satin has broad, soft studio reflections (no thin streaks), a smooth colour response, deeper fold shadow, a stronger crest highlight, a grazing sheen, and calm hems. The white unveiling silk has irregular hanging folds, fold shadow, a soft sheen reflected from above, sharp crest highlights, and a faint pearl shift. Its folds form near the pulling hand first.
  - ESDS scale (24 Dec, latest): each trailing leg opens into a broad sheet about four times the loop band's width, with long soft folds running along it (`legK`, `a3`/`F3r` in `silk/ribbon.ts`). The saffron enters from the top right and its broad side spreads there. The green spreads across the bottom left. The legs reach the screen edges and may pass behind the headline (the user is fine with that). A warm light from the mark rakes the inner side of the cloth and peaks at power-up (`uMarkV`, `uRim` in `silk/shaders.ts`).
  - Blend: the light falls from above the mark, so silk further out sinks into the night before it turns transparent (`silk/shaders.ts`), and both sheets also melt away radially before the screen edge. Darkness first, transparency after, so no edge ever shows.
  - Words and silk together: the loop is never squeezed for the headline. If it would brush the headline's last letters, the circle sits up to `MAX_SHIFT` (0.35) to the right, and where it still passes beneath the words' end the silk sinks into shadow there (`uMask`), so it flows behind them and the words stay clear. On phones (centred layout) the headline also comes first: it sits below the mark, the loop is flattened to stay above it, and the green's way in passes beneath it in shadow.
  - A refresh always starts at the top of the page, never where the visitor stopped (`history.scrollRestoration = 'manual'`, set before hydration in `app/layout.tsx` and again in `providers/SmoothScroll.tsx`), so the opening always plays from the hero.
  - Scrolling is held until the ribbons start to leave (≈3.9 s). Scrolling early makes the silk bow out at once.
  - Replaced on 24 Dec: the first full wrap (tight, doubled) and then the narrow-ribbon loose wrap (headline after the silk). Only the half-wrap backup below is kept.
  - `?intro=classic` gives the unveiling without the satin. The previous curtain (lifted up and away) is in `blh-web-backups/2026-12-24-curtain-before-unveil` (`cloth.ts`, `show.ts`, `intro.ts`). The previous silk (half wrap) is in `blh-web-backups/2026-12-24-silk-before-fullwrap`: copy back `IntroSilk.tsx`, `silk/*.ts`, `worlds/RingWorld.tsx`, `loader/intro.ts`, `home/Home.tsx`.
- **Palette (round 3):**
  - Inner pages use a graphite-ink base (`--bg #0b1019`), lifted slate bands (`tone="lift"`), and at most one soft-grey card section per page (`tone="light"`). The home film stays dark.
  - `tone="pearl"` is retired and renders as lift. The grey palette alternate is under `html[data-pal="graphite"]`.
- **3D models (round 3):**
  - `components/scene3d/`: rack, sovereign core, train/serve, compute fabric, seven-step line, facility hall, document desk, dashboards room, labelled NAG stack.
  - `components/scene3d/solutions/`: state capital, energy grid, water network, defence perimeter, MSME estate line, service centre.
  - Each pauses off screen. `?no3d` falls back to the 2D versions.
- **Voice page:** the "listens while it speaks" visual is a live-call console (`components/voice/DuplexConsole.tsx`), with a Cut in button.
- **Footer:** a modular closing scene (`components/footer/*`, `styles/footer.css`):
  - the living dot-ring mark
  - the office card with live Bengaluru time
  - link panels
  - the whitepaper line
  - the large wordmark with a light sweep
  The home header frosts over once the footer reaches the top.
- **Hero layout (round 3):**
  - Landscape screens open split: the headline on the left and the mark on the right. The mark stays right through "Who we are", then glides to the centre as the tunnel opens.
  - Switch with `HERO_LAYOUT = 'split' | 'centred'` in `components/home/heroLayout.ts`, or test with `?hero=centred`. Phones always use the centred composition.
  - The camera keys are `HERO_SPLIT` in `components/three/director.ts`. The loader's match-cut reads them through `heroKeys()`.
- **Rings (round 3):** the client preferred the round-1 tunnel, so `RING_FINISH = 'classic'` in `components/three/worlds/RingWorld.tsx` keeps it. `'machined'` restores the round-2 finish.
- **Chapter rail:** clicking a chapter lands where its first text is fully on screen, past the handover veil. Before, it landed on a dark, empty frame.
- **Header logo:** drawn at 42px. Below 72px the mark leaves out the six faint in-between dot rings, which are smaller than a pixel at that size, so the main rings stay crisp.
- **Ring scene performance:** the machined segments use `curveSegments ≈ span × 26` with 2 bevel steps. Each frame, the segment mesh's draw count is trimmed to the last visible instance (one collapsed instance stays drawn so the loader's shader warm-up still compiles it). The tunnel and arcs cost nothing before they arrive. On Intel UHD (1536×776, 1.25×) the opening runs at about 62 fps.
- **Backup of the site before this round:** `../blh-web-backups/2026-12-23-before-round2`.

## Round 4 changes (24 Dec 2026, evening)

Backup of `src` before this round: `blh-web-backups/2026-12-24-before-round4`.

- **No white bands.** `tone="light"` is now a raised grey stone panel (`tone-stone` in `styles/story.css`). It is inset and rounded, with a soft top light, a faint halftone of the logo's dots and a deep shadow, and it rises in as it scrolls into view. Each page tilts its light differently (`#vision`, `#trust`, ... in the same file). The old white sheet styles remain but are unused.
- **Closing statement on home only.** The footer's "One government. Many departments." beside the big mark renders only on `/` (`components/layout/HomeOnly.tsx`). Inner pages start the footer at the office and link modules.
- **Tighter rhythm.**
  - Sections use `py-14 lg:py-20` (tight: `py-10 lg:py-14`), with a smaller gap from title to content.
  - Lifted bands have smaller padding.
  - Card titles sit closer to their numbers, and cards have smaller padding.
  - CTA bands are shorter.
- **Header in three groups.**
  - The logo sits in a capsule, with a pointer lamp like the footer wordmark.
  - The links sit in a frosted navy capsule. A light glides to the hovered link and rests on the current page (`glideTo` in `Header.tsx`).
  - The actions are on the right. Styles are in `styles/chrome.css`.
- **Unveiling cloth edges never show.** Like a curtain on a rail, the top and bottom edges run out past the window as soon as the cord pulls (`c0`/`B` in `components/loader/cloth.ts`).
- **Music.** The score is raised by about 5 dB. In the compute hall the music keeps playing, calmer: the pulse at quarter notes, with soft data notes. The room noise there is cut by about 9 dB, its whine is near silent, and door and air effects are softer. The unlock chime is lower. Metered with `pt/audrms.js`: no audio underruns, RMS about −16 dBFS in the hero and −15.6 in the hall.
- **"Every department" scene** (`worlds/NetworkWorld.tsx`, `rig.ts` network). The landscape is softer and rolling instead of jagged black peaks, lit in blue hour: a low warm sun behind the far hills, a cool sky fill, a deep blue (never black) sky with a thin dawn band, a lighter blue haze, and a survey contour over the land.
- **Tricolour satin** (`silk/shaders.ts`). Silk grain breaks the sheen into fine streaks along the threads (faded below pixel size, so no shimmer). The lustre varies slowly along the sheet. Fold shadow is deeper. The thin hems let a little warm light through. The highlights have more contrast: brighter crests and darker troughs.
- **Product pages.**
  - Neural AI Governance: the fragmented-systems scene and the intelligence layer are animated. Use-case and outcome cards are compact. Pinned scenes are shorter (35 → 29 screens), and diagram corners are rounded.
  - The NL to SQL and Voice AI pages were reworked in the same pass (see the notes at the top of their components).

## Round 5 changes (24 Dec 2026, night)

- Home "every department": the hub has a Soudha-style dome (`worlds/NetworkDome.tsx`, `HubCrown`) and a geodesic boundary rises over hub and campuses (`Boundary`); terrain dims outside it (`uDome`).
- Tricolour cloth: fine creases in the satin shader (`silk/shaders.ts`, `wrink`). Backup: `blh-web-backups/2026-12-24-before-round4/shaders-pre-wrinkle.ts`.
- Sound: the metallic build tick in the Soudha chapter is replaced by a soft chime climbing the chord (`lib/audio.ts`, `n.chime`).
- About: hero image shifted right (`PageHero frame`), slim ISO band, photo fan in Recognition (`gallery/FanGallery.tsx`), new partner cards (`page/Partners.tsx`), styles in `styles/about.css`.
- Header: preview panel stays closed after a click while scrolling (hush logic in `Header.tsx`).
- AI Cloud: rounded boilerplate cards, compact protection cards; matte comparison tables site-wide; pointer-light hover on Kit cards.
- Centre of Excellence: `components/coe/*` (animated cycle, glowing path, funnel), `styles/coe.css`.
- Solutions: spin-in heroes, rebuilt flow board (`story/pages/Flow.tsx`, `flow.css`), new Defence, Water and Citizen services models.

## Round 6 and 7 changes (25 Dec 2026)

- 3D models rebuilt dark and lit: `scene3d/solutions/*` (all six sectors, shared `kit.tsx`), `scene3d/Vault.tsx` (Sovereign AI), `Records.tsx` and `DocDesk.tsx` (Document Intelligence), `Facility.tsx` (Infrastructure layers, sequenced beats for layers 04 and 05).
- Sound (`lib/audio.ts`): pad filter range now glides through one ramped signal (`n.padShift`) instead of stepping 10x/s; reverb 4.5 s; voice caps on poly synths; `latencyHint` 0.25; loop-back sound (`unlock`) restored to -11 dB.
- Sharpness: home film never renders below 1.0 device pixel ratio (`three/Stage.tsx`); inner-page models follow the screen up to 1.5 on integrated GPUs (`scene3d/core.tsx`).
- Opening: tricolour radiance after the silk leaves (`.tri-rad` in `styles/home3d.css`, flag `data-intro-glow` set in `IntroSilk.tsx`). No blur filter or blend mode on it (both were costly).
- Test scripts added in the scratchpad: `crawl.js` (every link, anchor and asset), `navimg.js` (menu click-through, broken images).

## For Bharath Lighthouse to confirm before launch

- Office address: 9th Floor (2026 ISO certificate) or 10th Floor (old website)? Both phone numbers are shown on `/contact`.
- Legal name: the site shows "Bharath Light House Software Solutions Pvt. Ltd." (About page and footer), as on the ISO certificate and the affidavit. The grant pitch deck writes "Lighthouse". DPIIT recognition comes only from the pitch deck; the old site never showed it.
- Permission to name clients and show their logos (Government of Karnataka, BESCOM, Meghalaya, Goa, BEL, ITI, KSSIDC, CNNL, MSME, IAF, IISc). Unnamed references: a state government's data (Meghalaya), collections analytics at a utility (CESCOM), audit paragraphs (BESCOM).
- Department count: the site uses 100+. The old site varied between 100+, "over 125" and "more than 100".
- Founder experience: 18+ years (whitepaper) vs 15 (old profile).
- H200 appears in no BLH document. It is shown because it was requested, alongside the B300 (Blackwell Ultra) that the proposals specify.
- STPI MoU date (none in the sources), and the Alliance University relationship (three interns).
- MAA article: is MAA hosted, or to be hosted, on MeitY-empanelled servers?
- "250+ experts" and "100+ departments" (home Bharat chapter) come from the old site.
- Three "Government Ready" photos in the About gallery show an ESDS logo: keep, crop or drop?
- The voice page's sample conversation is illustrative; confirm the wording.
- FAQ answers on the product pages and AI Cloud: a final read by someone at BLH.
- DPDP wording in three places: "Aligned with India's DPDP Act" (home), "in line with the DPDP Act" (AI Cloud), "DPDP compliance… from day one" (Citizen services). No BLH document states it.
- Indian Institute of Science in the home "trusted by" list: needs permission to name it.
- Founder experience shown as 18+ years: the profile says "over 17"; a 2008 start supports 18 by 2026.
