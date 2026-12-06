'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/** Counts a read when an article page has been open for a few seconds (once per visit). */
export default function Track() {
  const path = usePathname();
  useEffect(() => {
    const m = path.match(/^\/publications\/([^/]+)$/);
    if (!m) return;
    const slug = decodeURIComponent(m[1]);
    const key = `rsi-read:${slug}`;
    const t = setTimeout(() => {
      try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch {}
      navigator.sendBeacon?.('/api/track', new Blob([JSON.stringify({ slug, kind: 'view' })], { type: 'application/json' }));
    }, 4000);
    return () => clearTimeout(t);
  }, [path]);
  return null;
}
