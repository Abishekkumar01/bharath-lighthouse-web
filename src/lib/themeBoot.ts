/* Theme constants shared by the server layout (the inline boot script) and the client store (lib/theme.ts). */

export const KEY = 'blh-theme';
/** routes whose every component has a light treatment; everywhere else stays dark whatever the choice */
export const LIGHT_ROUTES = ['/about', '/leadership', '/contact', '/theme-lab'];

/** Runs inline, before the page paints, so a light page never flashes dark first.
    `?theme` reveals the control without touching the live site; `?theme=light` or `?theme=dark` also picks one. */
export const THEME_BOOT = `try{var d=document.documentElement,k='${KEY}',q=location.search.match(/[?&]theme(?:=(light|dark))?(?:&|$)/),t=localStorage.getItem(k);if(q){t=q[1]||t||'dark';localStorage.setItem(k,t)}var p=location.pathname.replace(/\\/+$/,'')||'/';if(t==='light'&&${JSON.stringify(LIGHT_ROUTES)}.indexOf(p)>=0)d.setAttribute('data-theme','light')}catch(e){}`;
