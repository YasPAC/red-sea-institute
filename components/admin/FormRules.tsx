'use client';
import { useEffect, useRef, useState } from 'react';

/** Before an article is submitted or published, every required part must be filled in. Saving a draft is always allowed. */
export default function FormRules() {
  const anchor = useRef<HTMLDivElement>(null);
  const [missing, setMissing] = useState<string[]>([]);
  useEffect(() => {
    const form = anchor.current?.closest('form'); if (!form) return;
    const onSubmit = (e: Event) => {
      const intent = (e as SubmitEvent).submitter?.getAttribute('value') ?? 'save';
      const status = (form.elements.namedItem('status') as HTMLSelectElement | null)?.value ?? 'draft';
      const strict = intent === 'submit' || intent === 'approve' || (intent === 'save' && ['published', 'scheduled'].includes(status));
      if (!strict) { setMissing([]); return; }
      const val = (n: string) => ((form.elements.namedItem(n) as HTMLInputElement | null)?.value ?? '').trim();
      const checked = (n: string) => form.querySelectorAll(`input[name="${n}"]:checked`).length;
      const out: string[] = [];
      if (!val('title')) out.push('Title');
      if (form.elements.namedItem('published_at') && intent !== 'submit' && !val('published_at')) out.push('Publication date and time');
      if (!val('type')) out.push('Type');
      if (!val('programme')) out.push('Research Programme');
      const guestCount = (() => { try { return JSON.parse((form.querySelector<HTMLInputElement>('input[name="guests"]')?.value) || '[]').length; } catch { return 0; } })();
      if (!guestCount && ![...form.querySelectorAll<HTMLSelectElement>('select[name="authors"]')].some((s) => s.value)) out.push('At least one Author');
      if (!val('hero_image_url')) out.push('Main Image');
      if (!val('hero_caption')) out.push('Image Caption and Credit');
      if (!val('key_takeaways').split('\n').some((l) => l.trim())) out.push('Key Takeaways');
      if (checked('topics') < 2) out.push('At least two Topics');
      if (checked('regions') < 1) out.push('At least one Region');
      setMissing(out);
      if (out.length) { e.preventDefault(); anchor.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    };
    form.addEventListener('submit', onSubmit);
    return () => form.removeEventListener('submit', onSubmit);
  }, []);
  return (<div ref={anchor}>{missing.length > 0 && (
    <div className="note err" role="alert"><b>Before this can go forward, please complete:</b>
      <ul style={{ margin: '8px 0 0 18px' }}>{missing.map((m) => <li key={m}>{m}</li>)}</ul>
      <p style={{ margin: '8px 0 0' }}>You can still press Save or Save Draft at any time.</p></div>)}</div>);
}
