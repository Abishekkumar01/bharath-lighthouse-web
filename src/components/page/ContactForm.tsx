'use client';
import { useState, type FormEvent } from 'react';
import { CONTACT } from '@/content/site';

const TOPICS = ['Neural AI Governance', 'NL to SQL · Ask your data', 'AI Dashboards', 'Conversational Voice AI', 'Document Intelligence', 'Sovereign AI Stack', 'AI Cloud (pay as you go)', 'Infrastructure', 'Centre of Excellence', 'Careers', 'Other'];

/** No backend: composes the enquiry as an email in the visitor's own mail app. */
export default function ContactForm() {
  const [sent, setSent] = useState(false);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? '').trim();
    const subject = `${v('topic') || 'Enquiry'} · ${v('name')}${v('org') ? ` (${v('org')})` : ''}`;
    const body = [
      v('message'),
      '',
      '—',
      `Name: ${v('name')}`,
      v('org') ? `Organisation / department: ${v('org')}` : null,
      `Email: ${v('email')}`,
      v('phone') ? `Phone: ${v('phone')}` : null,
      `Topic: ${v('topic')}`,
    ].filter((x): x is string => x !== null).join('\n');
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };
  const label = 'hud mb-3 block';
  return (
    <form onSubmit={onSubmit} className="grid gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block"><span className={label}>Name *</span><span className="field-wrap"><input name="name" required autoComplete="name" className="field" placeholder="Your full name" /></span></label>
        <label className="block"><span className={label}>Organisation / department</span><span className="field-wrap"><input name="org" autoComplete="organization" className="field" placeholder="Department, PSU or institution" /></span></label>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block"><span className={label}>Email *</span><span className="field-wrap"><input name="email" type="email" required autoComplete="email" className="field" placeholder="name@department.gov.in" /></span></label>
        <label className="block"><span className={label}>Phone</span><span className="field-wrap"><input name="phone" type="tel" autoComplete="tel" className="field" placeholder="Optional" /></span></label>
      </div>
      <label className="block">
        <span className={label}>Topic</span>
        <span className="field-wrap relative block">
          <select name="topic" defaultValue={TOPICS[0]} className="field appearance-none pr-12">
            {TOPICS.map((t) => <option key={t} value={t} className="bg-[#090b0f]">{t}</option>)}
          </select>
          <svg aria-hidden width="12" height="8" viewBox="0 0 12 8" className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2"><path d="M1 1l5 5 5-5" stroke="#a9d6ff" fill="none" strokeWidth="1.4" /></svg>
        </span>
      </label>
      <label className="block"><span className={label}>Message *</span><span className="field-wrap"><textarea name="message" required rows={6} className="field resize-y" placeholder="Tell us where your department loses the most time." /></span></label>
      <div className="flex flex-wrap items-center gap-5 pt-2">
        <button type="submit" className="btn-cham light"><span className="px" />Send enquiry</button>
        <span className="hud !normal-case !tracking-[0.04em] !text-[12px]">Opens your email app with the message ready to send.</span>
      </div>
      {sent && <p role="status" className="text-[14px] text-[var(--ice)]"><span className="sent-line" aria-hidden />If your email app did not open, write to us directly at <a href={`mailto:${CONTACT.email}`} className="underline underline-offset-4">{CONTACT.email}</a>.</p>}
    </form>
  );
}
