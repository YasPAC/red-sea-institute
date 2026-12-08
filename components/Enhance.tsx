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

    const canonical = () => location.origin + location.pathname;
    const closeMenu = (_unused = true) => document.getElementById('rsi-share-menu')?.remove();
    const track = (channel: string) => {
      const m = location.pathname.match(/^\/publications\/([^/]+)$/);
      if (m) navigator.sendBeacon?.('/api/track', new Blob([JSON.stringify({ slug: decodeURIComponent(m[1]), kind: 'share', channel })], { type: 'application/json' }));
    };
    const onClick = async (ev: MouseEvent) => {
      const t = ev.target as HTMLElement;
      const ddb = t.closest('.ddb') as HTMLElement | null;
      if (ddb && window.matchMedia('(max-width:760px)').matches) {
        ev.preventDefault();
        const dd = ddb.closest('.dd');
        const was = dd?.classList.contains('open');
        document.querySelectorAll('.dd.open').forEach((x) => x.classList.remove('open'));
        if (dd && !was) dd.classList.add('open');
        return;
      }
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
      const opt = t.closest('[data-share-opt]') as HTMLElement | null;
      if (opt) {
        const ch = opt.dataset.shareOpt!;
        const url = canonical(); const title = document.title.replace(/ \| Red Sea Institute$/, '');
        const enc = encodeURIComponent;
        track(ch);
        if (ch === 'copy') {
          ev.preventDefault();
          try { await navigator.clipboard.writeText(url); opt.textContent = 'Link Copied'; setTimeout(closeMenu, 1100); } catch { closeMenu(); }
        } else {
          const href = ch === 'linkedin' ? `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`
            : ch === 'x' ? `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(title)}`
            : ch === 'facebook' ? `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`
            : ch === 'whatsapp' ? `https://wa.me/?text=${enc(title + ' ' + url)}`
            : `mailto:?subject=${enc(title)}&body=${enc(title + '\n\n' + url)}`;
          opt.setAttribute('href', href); opt.setAttribute('target', ch === 'email' ? '_self' : '_blank'); opt.setAttribute('rel', 'noopener');
          setTimeout(closeMenu, 150);
        }
        return;
      }
      const share = t.closest('a[data-share]') as HTMLAnchorElement | null;
      if (share) {
        ev.preventDefault();
        if (document.getElementById('rsi-share-menu')) { closeMenu(); return; }
        if (navigator.share && matchMedia('(pointer:coarse)').matches) {
          try { await navigator.share({ title: document.title, url: canonical() }); track('native'); } catch {}
          return;
        }
        const r = share.getBoundingClientRect();
        const menu = document.createElement('div');
        menu.id = 'rsi-share-menu';
        menu.style.cssText = `position:absolute;z-index:80;top:${window.scrollY + r.bottom + 6}px;left:${Math.max(12, Math.min(window.scrollX + r.left, window.innerWidth - 190))}px;width:168px;padding:6px;background:#fff;border:1px solid #ECECE6;border-radius:14px;box-shadow:0 14px 34px -12px rgba(11,45,75,.32);font-family:'DM Sans',Helvetica,Arial,sans-serif`;
        const items: [string, string][] = [['linkedin', 'LinkedIn'], ['x', 'X'], ['facebook', 'Facebook'], ['whatsapp', 'WhatsApp'], ['email', 'Email'], ['copy', 'Copy Link']];
        menu.innerHTML = items.map(([k, l]) => `<a href="#" data-share-opt="${k}" style="display:block;padding:8px 12px;color:#0B2D4B;font-size:14px;font-weight:500;border-radius:9px;transition:background .15s">${l}</a>`).join('');
        menu.addEventListener('mouseover', (e) => { const a = (e.target as HTMLElement).closest('a') as HTMLElement | null; menu.querySelectorAll('a').forEach((x) => { const h = x === a; (x as HTMLElement).style.color = h ? '#D45A1F' : '#0B2D4B'; (x as HTMLElement).style.background = h ? '#F4F4F0' : 'transparent'; }); });
        document.body.appendChild(menu);
        return;
      }
      if (!t.closest('#rsi-share-menu')) closeMenu();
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
