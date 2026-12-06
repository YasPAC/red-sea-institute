'use client';
import { useEffect } from 'react';
import { submitContact, submitRegistration, subscribe } from '@/app/actions/forms';

/** Small behaviours for the design markup: forms, video playback, share, auto-submitting filters. */
export default function Enhance() {
  useEffect(() => {
    const onSubmit = async (ev: SubmitEvent) => {
      const form = ev.target as HTMLFormElement;
      const kind = form?.dataset?.rsi;
      if (!kind) return;
      ev.preventDefault();
      const fd = new FormData(form);
      if (form.dataset.event) fd.set('event_id', form.dataset.event);
      const btn = form.querySelector('button[type=submit]') as HTMLButtonElement | null;
      const label = btn?.textContent ?? '';
      if (btn) { btn.disabled = true; btn.textContent = '…'; }
      const fn = kind === 'contact' ? submitContact : kind === 'register' ? submitRegistration : subscribe;
      const res = await fn({}, fd);
      if (btn) { btn.disabled = false; btn.textContent = label; }
      let msg = form.parentElement?.querySelector('[data-rsi-msg]') as HTMLElement | null;
      if (!msg) {
        msg = document.createElement('p');
        msg.setAttribute('data-rsi-msg', ''); msg.setAttribute('role', 'status');
        msg.style.cssText = 'margin:14px 0 0;font-size:16px;font-weight:600;flex:1 1 100%';
        form.insertAdjacentElement('afterend', msg);
      }
      msg.style.color = kind === 'subscribe' ? '#fff' : res.ok ? '#1d6b40' : '#a32020';
      msg.textContent = res.message ?? (res.ok ? 'Thank you.' : 'Something went wrong.');
      if (res.ok) form.reset();
    };

    const onClick = async (ev: MouseEvent) => {
      const t = ev.target as HTMLElement;
      const mux = t.closest('a[data-mux]') as HTMLAnchorElement | null;
      if (mux?.dataset.mux) {
        ev.preventDefault();
        await import('@mux/mux-player');
        const box = document.createElement('div');
        box.style.cssText = mux.getAttribute('style') ?? '';
        box.style.cursor = 'default';
        box.innerHTML = `<mux-player playback-id="${mux.dataset.mux}" accent-color="#D45A1F" autoplay style="position:absolute;inset:0;width:100%;height:100%;--media-object-fit:cover"></mux-player>`;
        mux.replaceWith(box);
        return;
      }
      const share = t.closest('a[data-share]') as HTMLAnchorElement | null;
      if (share) {
        ev.preventDefault();
        if (navigator.share) { try { await navigator.share({ title: document.title, url: location.href }); } catch {} }
        else { await navigator.clipboard?.writeText(location.href); share.textContent = 'Link copied'; }
        return;
      }
      const all = t.closest('input[data-all]') as HTMLInputElement | null;
      if (all) {
        all.closest('fieldset')?.querySelectorAll('input[type=checkbox]:not([data-all])').forEach((i) => ((i as HTMLInputElement).checked = false));
        all.form?.requestSubmit();
      }
    };

    const onChange = (ev: Event) => {
      const el = ev.target as HTMLSelectElement;
      if (el?.matches?.('select[data-auto]')) el.form?.requestSubmit();
    };

    const hdr = document.querySelector('header') as HTMLElement | null;
    // Hysteresis: the header shrinks by ~85px, which moves the page; using two different thresholds stops it flickering at the edge.
    let compact = false;
    const onScroll = () => {
      const y = window.scrollY;
      if (!compact && y > 160) compact = true;
      else if (compact && y < 40) compact = false;
      else return;
      if (!hdr) return;
      // Keep the page height constant when the header shrinks, so content never jumps while scrolling.
      const before = hdr.offsetHeight;
      hdr.classList.toggle('rsi-compact', compact);
      hdr.style.marginBottom = compact ? `${before - hdr.offsetHeight}px` : '';
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    document.addEventListener('submit', onSubmit);
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    return () => { window.removeEventListener('scroll', onScroll); document.removeEventListener('submit', onSubmit); document.removeEventListener('click', onClick); document.removeEventListener('change', onChange); };
  }, []);
  return null;
}
