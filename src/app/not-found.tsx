import Link from 'next/link';
import { Btn } from '@/components/page/Kit';

export default function NotFound() {
  return (
    <section className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden px-6 py-28 lg:py-40">
      {/* a CSS background, not an <img>: the 404 tree ships with every route and must not trigger an image preload */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-cover bg-center opacity-[0.22]" style={{ backgroundImage: 'url(/media/mark.webp)' }} />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(4,5,7,.35),#040507_75%)]" />
      <div className="max-w-[760px] text-center">
        <p className="hud"><span className="hud-ink">Error 404</span></p>
        <h1 className="title-xl mt-6">Signal lost</h1>
        <p className="body-c mx-auto mt-6 max-w-[46ch] text-[16px]">The page you were looking for has moved, or never existed. Everything else is one step away.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Btn href="/" light>Home</Btn>
          <Btn href="/contact">Contact</Btn>
        </div>
        <nav aria-label="Popular pages" className="hud mt-14 flex flex-wrap justify-center gap-x-8 gap-y-3 max-lg:gap-y-1">
          <Link href="/neural-ai-governance" className="hover:text-white max-lg:py-2">Neural AI Governance</Link>
          <Link href="/case-studies" className="hover:text-white max-lg:py-2">Case studies</Link>
          <Link href="/insights" className="hover:text-white max-lg:py-2">Insights</Link>
          <Link href="/about" className="hover:text-white max-lg:py-2">About us</Link>
        </nav>
      </div>
    </section>
  );
}
