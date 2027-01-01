import { Children, cloneElement, Fragment, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from 'react';

/* ------------------------------------------------------------------
   Word splitting for headline reveals. Server-safe (no hooks).
   - 'rise': each word sits in a mask and rises in (titles)
   - 'fade': each word is a plain span whose brightness follows scroll (quotes)
   Elements with the grad-text class are kept whole: background-clip:text
   only paints correctly on an unbroken element.
   ------------------------------------------------------------------ */

type Mode = 'rise' | 'fade';
type Ctx = { i: number; mode: Mode };

function word(w: string, ctx: Ctx, key: string): ReactNode {
  const i = ctx.i++;
  const style = { ['--wi' as string]: i } as CSSProperties;
  if (ctx.mode === 'fade') return <span key={key} className="qw" style={style}>{w}</span>;
  return <span key={key} className="sw" style={style}><span>{w}</span></span>;
}

function walk(node: ReactNode, ctx: Ctx, path: string): ReactNode {
  if (node === null || node === undefined || typeof node === 'boolean') return node;
  if (typeof node === 'string' || typeof node === 'number') {
    const parts = String(node).split(/(\s+)/);
    return parts.map((p, k) => (p === '' ? null : /^\s+$/.test(p) ? p : word(p, ctx, `${path}.${k}`)));
  }
  if (Array.isArray(node)) return node.map((n, k) => <Fragment key={`${path}.${k}`}>{walk(n, ctx, `${path}.${k}`)}</Fragment>);
  if (isValidElement(node)) {
    const el = node as ReactElement<{ className?: string; children?: ReactNode }>;
    const cls = typeof el.props.className === 'string' ? el.props.className : '';
    if (cls.includes('grad-text')) {
      // keep the gradient element whole, move it as one unit
      const i = ctx.i++;
      const style = { ['--wi' as string]: i } as CSSProperties;
      if (ctx.mode === 'fade') return <span key={path} className="qw" style={style}>{el}</span>;
      return <span key={path} className="sw" style={style}><span>{el}</span></span>;
    }
    if (el.props.children === undefined) return el;
    return cloneElement(el, undefined, walk(Children.toArray(el.props.children).length === 1 ? el.props.children : Children.toArray(el.props.children), ctx, `${path}c`));
  }
  return node;
}

/** Split a headline into animatable words. Returns the node tree and the word count. */
export function splitWords(node: ReactNode, mode: Mode = 'rise'): { node: ReactNode; count: number } {
  const ctx: Ctx = { i: 0, mode };
  const out = walk(node, ctx, 'w');
  return { node: out, count: ctx.i };
}
