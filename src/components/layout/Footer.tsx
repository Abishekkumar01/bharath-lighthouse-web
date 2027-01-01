import Link from 'next/link';
import { CONTACT, NAV } from '@/content/site';
import FooterScene from '@/components/footer/FooterScene';
import FooterClock from '@/components/footer/FooterClock';
import FooterWordmark from '@/components/footer/FooterWordmark';
import HoverLight from '@/components/footer/HoverLight';
import { MARK_DOTS, MARK_EXTENT } from '@/lib/logoData';
import FooterReturn from './FooterReturn';
import FooterGroups, { type FtLink } from './FooterGroups';
import HomeOnly from './HomeOnly';

const ART_E = MARK_EXTENT + 0.05;

/* ==================================================================
   Footer: the closing scene of the film.
   1. The statement, beside the mark itself, which turns toward the
      pointer in a soft pearl light (FooterScene, a 2D canvas). Home
      page only: on inner pages it would repeat on every page.
   2. Modules: the Bengaluru office (a light card with the local time),
      the link groups, and the way back to the beginning.
   3. A few plain facts, then the wordmark, very large, with a band of
      light crossing it.
   The page above fades into it; nothing ends on a hard edge.
   ================================================================== */

const MAPS = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.mapQuery)}`;

type L = FtLink;
const group = (label: string) => NAV.find((g) => g.label === label)?.items?.map((i) => ({ label: i.label, href: i.href })) ?? [];

const GROUPS: { title: string; links: L[] }[] = [
  { title: 'Platform', links: group('Platform') },
  { title: 'Solutions', links: group('Solutions') },
  { title: 'Company', links: group('Company') },
  {
    title: 'AI Cloud & Infrastructure',
    links: [
      { label: 'AI Cloud', href: '/ai-cloud' },
      { label: 'Compute on demand', href: '/ai-cloud#compute' },
      { label: 'Infrastructure', href: '/infrastructure' },
      { label: 'GPU compute fabric', href: '/infrastructure#gpu' },
      { label: 'Centre of Excellence', href: '/centre-of-excellence' },
    ],
  },
  {
    title: 'Insights',
    links: [
      ...group('Insights'),
      { label: 'Contact', href: '/contact' },
      { label: 'YouTube', href: CONTACT.youtube, ext: true },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="ft relative z-10">
      <div className="ft-blend" aria-hidden />

      <HomeOnly>
      <FooterScene>
        <div className="ft-wrap">
          <div className="ft-statement">
            <p className="ft-kicker"><span aria-hidden />Begin with us</p>
            <h2 className="ft-title">
              <span className="ft-line"><span>One government.</span></span>
              <span className="ft-line"><span>Many departments.</span></span>
              <span className="ft-line"><em>One governed intelligence.</em></span>
            </h2>
            <p className="ft-lede">We build AI around how each department already works, inside infrastructure the government controls.</p>
            <div className="ft-actions">
              <Link href="/contact" className="btn-cham light">Talk to us</Link>
              <a href={CONTACT.phoneHref} className="btn-cham no-arrow">{CONTACT.phone}</a>
            </div>
          </div>
        </div>
      </FooterScene>
      </HomeOnly>

      <div className="ft-wrap">
        <HoverLight className="ft-modules">
          <section className="ft-office" data-light aria-label="Our office">
            <div className="ft-office-top">
              <p className="ft-office-k">Bengaluru office</p>
              <FooterClock />
            </div>
            <address className="ft-office-addr">
              {CONTACT.address.map((line) => <span key={line}>{line}</span>)}
            </address>
            <div className="ft-office-lines">
              <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
              <a href={CONTACT.phone2Href}>{CONTACT.phone2}</a>
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </div>
            <div className="ft-office-actions">
              <Link href="/contact" className="ft-pill dark">Talk to us <span aria-hidden>→</span></Link>
              <a href={MAPS} target="_blank" rel="noreferrer" className="ft-pill">Directions <span aria-hidden>↗</span></a>
            </div>
            <svg className="ft-office-art" viewBox={`${-ART_E} ${-ART_E} ${2 * ART_E} ${2 * ART_E}`} aria-hidden>
              {MARK_DOTS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
            </svg>
          </section>

          <FooterGroups groups={GROUPS} />

          <FooterReturn />
        </HoverLight>

        <div className="ft-facts">
          <p>Our information security is certified to ISO/IEC 27001:2022.</p>
          <p>Designed and built in Bengaluru, for India’s public institutions.</p>
          <p className="ft-legal">© 2026 {CONTACT.legal}</p>
        </div>
      </div>

      <div className="ft-wrap">
        <p className="ft-sign">Government software must adapt to government needs. <span>Government should not adapt to software.</span></p>
      </div>
      <FooterWordmark />
    </footer>
  );
}
