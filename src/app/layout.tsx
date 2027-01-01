import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import SmoothScroll from '@/components/providers/SmoothScroll';
import Interaction from '@/components/providers/Interaction';
import Frame from '@/components/layout/Frame';
import LoopReturn from '@/components/layout/LoopReturn';
import Cursor from '@/components/layout/Cursor';
import { THEME_BOOT } from '@/lib/themeBoot';

export const metadata: Metadata = {
  metadataBase: new URL('https://bharathlighthouse.com'),
  title: { default: 'Bharath Lighthouse — Sovereign AI for Government', template: '%s · Bharath Lighthouse' },
  description: 'Bharath Lighthouse builds sovereign, custom and governed AI for Indian government: Neural AI Governance, air-gapped language models, voice AI and decision intelligence.',
  icons: { icon: '/favicon.svg' },
};

export const viewport: Viewport = { themeColor: '#040507', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning /* the theme script below may add data-theme before React loads */>
      <body suppressHydrationWarning /* browser extensions add attributes to <body> before React loads */>
        {/* the visitor's theme, applied while the page is still being parsed: a plain inline script, so it runs before
            anything below it paints (a next/script tag would run later, after a flash of the dark page) */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        {/* a refresh always starts at the top (the home page's opening plays from its first frame), never where the
            visitor last stopped: the browser is told not to restore the old scroll position */}
        <Script id="scroll-top" strategy="beforeInteractive">{`try{history.scrollRestoration='manual';if(!location.hash)scrollTo(0,0)}catch(e){}`}</Script>
        <SmoothScroll />
        <Interaction />
        <Header />
        <Frame />
        <main>{children}</main>
        <Footer />
        <LoopReturn />
        <Cursor />
      </body>
    </html>
  );
}
