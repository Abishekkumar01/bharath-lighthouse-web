'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { NAV, CONTACT, type NavGroup } from '@/content/site';
import { LogoMark, LogoWord } from '@/components/brand/Logo';
import { useApp } from '@/lib/store';
import { audio } from '@/lib/audio';
import { requestReturn } from './LoopReturn';
import ThemeToggle, { useThemeSync } from './ThemeToggle';

function Chevron({ open }: { open: boolean }) {
  return <svg width="8" height="8" viewBox="0 0 10 10" className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden><path d="M1 3l4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>;
}
function Burger() {
  return <span className="hdr-burger" aria-hidden><i /><i /></span>;
}

const PANEL_W = { items: 820, preview: 600 } as const;
const widthOf = (g: NavGroup) => (g.items ? PANEL_W.items : PANEL_W.preview);

/** Mega-panel content for a group with sub-pages. */
function ItemsPanel({ g, onPick }: { g: NavGroup; onPick: () => void }) {
  return (
    <div className="grid grid-cols-[1fr_272px]">
      <div className="grid grid-cols-2 gap-x-1 p-4">
        <p className="hdr-eyebrow col-span-2 px-4 pb-2 pt-3">{g.label}</p>
        {g.items!.map((it, i) => (
          <Link key={it.href} href={it.href} onClick={onPick} className="nav-item group px-4 py-3.5" style={{ ['--k' as string]: i }}>
            <span className="flex items-center justify-between text-[14.5px] text-white">{it.label}<span className="text-ice opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">→</span></span>
            {it.desc && <span className="mt-1 block text-[12.5px] leading-snug text-muted">{it.desc}</span>}
          </Link>
        ))}
      </div>
      <div className="relative m-2.5 flex flex-col justify-end overflow-hidden rounded-[12px] bg-[rgba(255,255,255,.025)] p-7">
        <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(120% 80% at 80% 0%, rgba(61,139,255,.24), transparent 60%)' }} />
        <div className="nav-mark pointer-events-none absolute -right-14 -top-14 opacity-[0.16]"><LogoMark size={230} disc="transparent" letter="transparent" /></div>
        <div className="relative">
          <p className="hdr-eyebrow"><b>{g.feature?.eyebrow ?? 'Talk to an expert'}</b></p>
          <p className="mt-3 text-[20px] font-medium leading-tight tracking-tight text-white">{g.feature?.title ?? 'See it working on your department’s data'}</p>
          {g.feature?.body && <p className="mt-3 text-[13px] leading-relaxed text-ink-2">{g.feature.body}</p>}
          <Link href={g.feature?.href ?? '/contact'} onClick={onPick} className="hdr-textlink mt-5">{g.feature?.cta ?? 'Book a consultation'} <span aria-hidden>→</span></Link>
        </div>
      </div>
    </div>
  );
}

/** Hover card for a single page (Infrastructure, Centre of Excellence). */
function PreviewPanel({ g, onPick }: { g: NavGroup; onPick: () => void }) {
  const p = g.preview!;
  return (
    <div className="grid grid-cols-[236px_1fr]">
      <Link href={g.href!} onClick={onPick} className="nav-prev-media relative block overflow-hidden" aria-label={g.label}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,5,7,.1),rgba(4,5,7,.75))]" />
        <span className="absolute bottom-4 left-4 text-[13px] font-medium text-white/85">{g.label}</span>
      </Link>
      <div className="p-7">
        <p className="hdr-eyebrow"><b>{p.eyebrow}</b></p>
        <p className="mt-3 text-[21px] font-medium leading-tight tracking-tight text-white">{p.title}</p>
        <p className="mt-3 text-[13px] leading-relaxed text-ink-2">{p.body}</p>
        <ul className="mt-5 grid gap-px border-t border-[var(--line)]">
          {p.links.map((l, i) => (
            <li key={l.href} className="nav-item" style={{ ['--k' as string]: i }}>
              <Link href={l.href} onClick={onPick} className="group flex items-center justify-between border-b border-[var(--line)] py-2.5 text-[13.5px] text-ink-2 transition-colors hover:text-white">
                <span>{l.label}</span>
                <span className="arrow text-ice opacity-0 transition-opacity group-hover:opacity-100">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  useThemeSync();
  const [open, setOpen] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  // phones: which menu group is unfolded (-1: none)
  const [fold, setFold] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [geo, setGeo] = useState<{ left: number; width: number; anchor: number }>({ left: 0, width: PANEL_W.items, anchor: 0 });
  const closeT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggers = useRef<(HTMLLIElement | null)[]>([]);
  const lastOpen = useRef<number | null>(null);
  const entered = useApp((s) => s.entered);
  const isHome = pathname === '/';
  const showChrome = !isHome || entered;

  useEffect(() => { setOpen(null); setMenu(false); }, [pathname]);
  // home: the bar stays clear over the film, but once the footer reaches the top it frosts over like the inner
  // pages, so the footer's statement and mark never read through behind the logo and links
  useEffect(() => {
    if (!isHome) return;
    const root = document.documentElement;
    const on = () => {
      const f = document.querySelector('footer');
      if (f && f.getBoundingClientRect().top < 92) root.dataset.hdrSolid = '1'; else delete root.dataset.hdrSolid;
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => { removeEventListener('scroll', on); delete root.dataset.hdrSolid; };
  }, [isHome]);
  useEffect(() => {
    if (isHome) { setHidden(false); return; }
    let last = 0;
    const root = document.documentElement;
    const on = () => {
      const y = scrollY; setHidden(y > 240 && y > last + 4 ? true : y < last - 4 ? false : (h) => h); last = y;
      // past the hero the bar turns solid so page text never reads through behind the logo
      if (y > 48) root.dataset.scrolled = '1'; else delete root.dataset.scrolled;
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => { removeEventListener('scroll', on); delete root.dataset.scrolled; };
  }, [isHome]);
  useEffect(() => { document.documentElement.style.overflow = menu ? 'hidden' : ''; }, [menu]);
  // phones: the menu opens with the current section unfolded, or as a clean index of the whole site
  useEffect(() => {
    if (!menu) return;
    const groups = NAV.filter((g) => g.items);
    setFold(groups.findIndex((g) => g.items!.some((it) => it.href !== '/' && pathname === it.href.split('#')[0])));
  }, [menu, pathname]);
  // the page's section tabs dock under the bar while it shows and take its place when it steps aside (CSS: html[data-hdr])
  useEffect(() => {
    const root = document.documentElement;
    if (hidden && open === null) root.dataset.hdr = 'hidden'; else delete root.dataset.hdr;
    return () => { delete root.dataset.hdr; };
  }, [hidden, open]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(null); if (menu) { setMenu(false); audio.menu(false); } } };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [menu]);

  // place the panel under the item it belongs to, kept inside the viewport
  const place = useCallback((i: number) => {
    const li = triggers.current[i]; if (!li) return;
    const r = li.getBoundingClientRect();
    const width = widthOf(NAV[i]);
    const margin = innerWidth < 1400 ? 24 : 44;
    const left = Math.max(margin, Math.min(innerWidth - width - margin, r.left - 28));
    setGeo({ left, width, anchor: r.left + r.width / 2 - left });
  }, []);
  useLayoutEffect(() => { if (open !== null) place(open); }, [open, place]);
  useEffect(() => {
    if (open === null) return;
    const on = () => place(open);
    addEventListener('resize', on);
    return () => removeEventListener('resize', on);
  }, [open, place]);

  // the links sit in their own capsule; a soft light glides to the hovered link and rests on the current page's
  const navRef = useRef<HTMLUListElement>(null);
  const activeIdx = NAV.findIndex((g) => (g.href ? pathname.startsWith(g.href) : !!g.items?.some((it) => it.href !== '/' && pathname.startsWith(it.href.split('#')[0]))));
  const glideTo = useCallback((i: number | null) => {
    const ul = navRef.current; if (!ul) return;
    const k = i ?? activeIdx;
    const li = k >= 0 ? triggers.current[k] : null;
    if (!li) { ul.dataset.glide = '0'; return; }
    ul.style.setProperty('--gx', `${li.offsetLeft}px`); ul.style.setProperty('--gw', `${li.offsetWidth}px`);
    ul.dataset.glide = '1';
  }, [activeIdx]);
  useEffect(() => {
    glideTo(null);
    const on = () => glideTo(null);
    addEventListener('resize', on); document.fonts?.ready.then(on).catch(() => {});
    return () => removeEventListener('resize', on);
  }, [glideTo]);
  // the logo's capsule carries a small lamp that follows the pointer, like the footer wordmark
  const onLogoMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--lx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--ly', `${e.clientY - r.top}px`);
  };

  // After a click, or once the page scrolls, the panels stay shut until the pointer really moves: a header sliding
  // back in under a still cursor (or the browser's own hover update after a scroll) must not pop a panel open.
  const hushed = useRef<{ on: boolean; x: number; y: number }>({ on: false, x: 0, y: 0 });
  const lastPt = useRef({ x: -1, y: -1 });
  const hush = useCallback(() => { hushed.current = { on: true, x: lastPt.current.x, y: lastPt.current.y }; }, []);
  useEffect(() => {
    const mv = (e: PointerEvent) => {
      lastPt.current = { x: e.clientX, y: e.clientY };
      const h = hushed.current;
      if (h.on && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 8) h.on = false;
    };
    addEventListener('pointermove', mv, { passive: true });
    return () => removeEventListener('pointermove', mv);
  }, []);
  useEffect(() => {
    if (open === null) return;
    const y0 = scrollY;
    const on = () => { if (Math.abs(scrollY - y0) > 24) { setOpen(null); lastOpen.current = null; hush(); } };
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, [open, hush]);
  useEffect(() => { if (hidden) { setOpen(null); hush(); } }, [hidden, hush]);

  const enter = (i: number) => {
    if (hushed.current.on) return;
    glideTo(i);
    if (closeT.current) clearTimeout(closeT.current);
    if (open === null && lastOpen.current !== i) audio.open();
    else if (lastOpen.current !== null && lastOpen.current !== i) audio.slide(i - lastOpen.current);
    lastOpen.current = i;
    setOpen(i);
  };
  const leave = () => { closeT.current = setTimeout(() => { setOpen(null); lastOpen.current = null; }, 200); };
  const pick = () => { setOpen(null); lastOpen.current = null; hush(); };
  const group = open !== null ? NAV[open] : null;
  const hasPanel = !!(group && (group.items || group.preview));

  const onLogo = (e: React.MouseEvent) => {
    setOpen(null); setMenu(false);
    if (isHome) { e.preventDefault(); requestReturn('logo'); }
    else { e.preventDefault(); router.push('/'); }
  };
  const toggleMenu = () => { const next = !menu; audio.menu(next); setMenu(next); };

  return (
    <>
      <header
        className="site-header fixed inset-x-0 top-0 z-50 transition-[transform,opacity] duration-700"
        style={{ transform: hidden && open === null ? 'translateY(-110%)' : 'none', opacity: showChrome ? 1 : 0, pointerEvents: showChrome ? 'auto' : 'none', transitionTimingFunction: 'var(--ease)' }}
        onMouseLeave={leave}
      >
        {isHome ? <div className="hdr-bg hdr-home-bg absolute inset-0 -z-10" aria-hidden /> : <div className="hdr-bg absolute inset-0 -z-10" aria-hidden />}
        <div className="hdr-row flex h-[76px] items-center justify-between px-7 lg:h-[84px] lg:px-11">
          <Link href="/" onClick={onLogo} onPointerMove={onLogoMove} className="logo-link flex items-center gap-3" aria-label={isHome ? 'Back to the beginning' : 'Bharath Lighthouse home'} data-sfx="none">
            {/* the complete official mark, every dot, at the official lockup proportion (mark about 1.4x the wordmark) */}
            <span className="logo-mark-wrap"><LogoMark size={52} /></span>
            <LogoWord height={36} lighthouse="#A9B0BD" />
          </Link>

          <div className="flex items-center gap-6 2xl:gap-8">
            <nav className="hidden min-[1320px]:block" aria-label="Main">
              <ul ref={navRef} className="hdr-nav" data-glide="0" onMouseLeave={() => glideTo(null)}>
                {NAV.map((g, i) => {
                  const active = g.href ? pathname.startsWith(g.href) : g.items?.some((it) => it.href !== '/' && pathname.startsWith(it.href.split('#')[0]));
                  const cls = 'hdr-link';
                  return (
                    <li key={g.label} ref={(el) => { triggers.current[i] = el; }} className="relative" onMouseEnter={() => enter(i)} onPointerMove={() => { if (open !== i && !hushed.current.on) enter(i); }} onFocus={() => enter(i)}>
                      {g.href ? (
                        <Link href={g.href} className={cls} data-active={active ? '1' : '0'} onClick={pick} aria-expanded={open === i}>{g.label}</Link>
                      ) : (
                        <button className={cls} data-active={active ? '1' : '0'} aria-expanded={open === i} onClick={() => { if (open === i) pick(); else { hushed.current.on = false; enter(i); } }}>{g.label}<Chevron open={open === i} /></button>
                      )}
                      <span className="nav-node" data-on={open === i || active ? '1' : '0'} aria-hidden />
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="flex items-center gap-2.5">
              <ThemeToggle className="!hidden sm:!inline-grid" />
              <Link href="/contact" className="hdr-btn hdr-btn-ghost !hidden sm:!inline-flex"><span className="live" aria-hidden />Talk to us</Link>
              <button className="hdr-btn hdr-btn-solid" onClick={toggleMenu} aria-expanded={menu} aria-label={menu ? 'Close menu' : 'Open menu'} data-sfx="none"><Burger />{menu ? 'Close' : 'Menu'}</button>
            </div>
          </div>
        </div>

        {/* mega panel: glides to sit under the hovered item, wired to it by a hairline */}
        <div
          className="nav-panel absolute top-[76px] hidden min-[1320px]:block"
          data-open={hasPanel ? '1' : '0'}
          style={{ transform: `translate3d(${geo.left}px,0,0)`, width: geo.width, pointerEvents: hasPanel ? 'auto' : 'none' }}
          onMouseEnter={() => open !== null && enter(open)}
          onMouseLeave={leave}
        >
          <div className="hdr-panel" key={open ?? -1}>
            {group?.items && <ItemsPanel g={group} onPick={pick} />}
            {group?.preview && <PreviewPanel g={group} onPick={pick} />}
          </div>
        </div>
      </header>

      {/* full-screen menu. Laptops: every group laid out in columns. Phones: the groups fold, one open at a time,
          so the whole site fits one screen; tablets and phones on their side get two or three columns. */}
      <div className="menu-sheet fixed inset-0 z-[45] transition-[opacity,visibility] duration-700" data-open={menu ? '1' : '0'} style={{ opacity: menu ? 1 : 0, visibility: menu ? 'visible' : 'hidden', transitionTimingFunction: 'var(--ease)' }} aria-hidden={!menu}>
        <div className="menu-back absolute inset-0 bg-[rgba(4,5,7,.97)]" onClick={() => { setMenu(false); audio.menu(false); }} />
        <div className="menu-scroll absolute inset-0 overflow-y-auto px-7 pb-12 pt-[110px] lg:px-16" data-lenis-prevent>
          <div className="menu-grid mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-[1.25fr_1fr_1fr]">
            {NAV.filter((g) => g.items).map((g, gi) => (
              <div key={g.label} className={`menu-group ${gi === 0 ? 'lg:row-span-2' : ''}`} data-open={fold === gi ? '1' : '0'} style={{ transform: menu ? 'none' : 'translateY(16px)', transition: `transform 900ms var(--ease) ${80 + gi * 60}ms` }}>
                <button type="button" className="menu-eyebrow menu-head" aria-expanded={fold === gi} onClick={() => setFold(fold === gi ? -1 : gi)} data-sfx="none">
                  <span>{g.label}</span><i aria-hidden>{g.items!.length}</i>
                </button>
                <div className="menu-body">
                  <ul className="grid gap-1">
                    {g.items!.map((it) => (
                      <li key={it.href}><Link href={it.href} onClick={() => setMenu(false)} aria-current={pathname === it.href ? 'page' : undefined} className="menu-link group flex items-baseline justify-between border-b border-[var(--line)] py-3"><span>{it.label}</span><span className="text-ice opacity-0 transition group-hover:opacity-100">→</span></Link></li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
            <div className="menu-group menu-explore" style={{ transform: menu ? 'none' : 'translateY(16px)', transition: 'transform 900ms var(--ease) 320ms' }}>
              <p className="menu-eyebrow">Explore</p>
              <ul className="grid gap-1">
                {NAV.filter((g) => g.href).map((g) => (
                  <li key={g.label}><Link href={g.href!} onClick={() => setMenu(false)} aria-current={pathname === g.href ? 'page' : undefined} className="menu-link flex items-baseline justify-between border-b border-[var(--line)] py-3"><span>{g.label}</span></Link></li>
                ))}
                <li><Link href="/contact" onClick={() => setMenu(false)} className="menu-link flex border-b border-[var(--line)] py-3">Contact</Link></li>
              </ul>
              <div className="menu-reach body mt-8 text-[14px]">
                <p className="menu-eyebrow !mb-3">Reach us</p>
                <a href={CONTACT.phoneHref} className="block text-white">{CONTACT.phone}</a>
                <a href={`mailto:${CONTACT.email}`} className="block text-ink-2">{CONTACT.email}</a>
                <p className="mt-3 text-muted">{CONTACT.address.join(', ')}</p>
              </div>
            </div>
          </div>
        </div>
        {/* phones: the two things people open a menu to do stay under the thumb */}
        <div className="menu-dock">
          <ThemeToggle className="menu-dock-theme" />
          <Link href="/contact" onClick={() => setMenu(false)} className="menu-dock-main">Talk to us<span aria-hidden>→</span></Link>
          <a href={CONTACT.phoneHref} className="menu-dock-call" aria-label={`Call ${CONTACT.phone}`}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 4h3.2l1.6 4.2-2 1.4a11 11 0 0 0 6.6 6.6l1.4-2 4.2 1.6V19a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" /></svg>
            Call
          </a>
        </div>
      </div>
    </>
  );
}
