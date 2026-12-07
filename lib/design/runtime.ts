// Helpers used by the generated page templates (lib/design/pages/*.ts).
import { AVATARS, FACES } from './faces';

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export const fmt = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }) : '';

const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

const IMG = (url: string, alt = '') =>
  `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block">`;

/** Cover image if there is one, otherwise the design's illustration. */
export const art = (url: string | null | undefined, svg: string, alt = '') => (url ? IMG(url, alt) : svg);

/** Square/portrait photo or one of the design's illustrated portraits. */
export const portrait = (e: { slug?: string; name?: string; photo_url?: string | null }) =>
  e.photo_url ? IMG(e.photo_url, e.name) : FACES[hash(e.slug || e.name || 'x') % FACES.length];

/** Round avatar content. */
export const avatar = (e: { slug?: string; name?: string; photo_url?: string | null }) =>
  e.photo_url ? IMG(e.photo_url, e.name) : AVATARS[hash(e.slug || e.name || 'x') % AVATARS.length];

// Bylines on article cards are plain text: the whole block links to the article (see tools/post.py).
// Author profile links appear on the article page itself.
export const authorLinks = (list: { slug: string; name: string }[] = []) =>
  list.map((a) => esc(a.name)).join(', ');

export const muxThumb = (id: string, w = 720, h = 1280) =>
  `https://image.mux.com/${id}/thumbnail.jpg?width=${w}&height=${h}&fit_mode=smartcrop`;

export const dur = (s?: number | null) => (s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '');

/** "Thursday, January 22, 2027" and "10:00–12:30" in the event's own time zone. */
export function eventWhen(e: { starts_at: string; ends_at?: string | null; timezone?: string | null }) {
  const tz = e.timezone || 'UTC';
  const day = new Date(e.starts_at).toLocaleDateString('en-US', { timeZone: tz, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const t = (d: string) => new Date(d).toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' });
  const off = new Date(e.starts_at).toLocaleTimeString('en-GB', { timeZone: tz, timeZoneName: 'shortOffset' }).split(' ').pop() ?? '';
  const city = tz === 'UTC' ? '' : (tz.split('/').pop() ?? tz).replace(/_/g, ' ');
  const zone = tz === 'UTC' ? 'UTC' : `${off}${city ? ` (${esc(city)})` : ''}`;
  return { day, time: `${e.ends_at ? `${t(e.starts_at)}–${t(e.ends_at)}` : t(e.starts_at)} ${zone}`.trim() };
}

const z = (d: string) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const endOf = (e: any) => e.ends_at ?? new Date(new Date(e.starts_at).getTime() + 2 * 3600e3).toISOString();

export const googleCal = (e: any) =>
  'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title).replace(/%20/g, '+') +
  '&dates=' + encodeURIComponent(`${z(e.starts_at)}/${z(endOf(e))}`) +
  '&location=' + encodeURIComponent(e.location ?? '').replace(/%20/g, '+') +
  '&details=' + encodeURIComponent('Red Sea Institute event. Register at the Institute website.').replace(/%20/g, '+');

export const icsUri = (e: any) => {
  const esc2 = (s: string) => s.replace(/[\;,]/g, (m) => '\\' + m);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Red Sea Institute//Events//EN', 'BEGIN:VEVENT',
    `UID:${e.id}@theredseainstitute.org`, `DTSTAMP:${z(new Date().toISOString())}`, `DTSTART:${z(e.starts_at)}`, `DTEND:${z(endOf(e))}`,
    `SUMMARY:${esc2(e.title)}`, `LOCATION:${esc2(e.location ?? '')}`, 'DESCRIPTION:Red Sea Institute event. Register at the Institute website.', 'END:VEVENT', 'END:VCALENDAR'];
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(lines.join('\r\n') + '\r\n');
};

/** Numbered pager styled like the design. `href(n)` builds the link for page n. */
export function pager(page: number, pages: number, href: (n: number) => string) {
  if (pages <= 1) return '';
  const on = 'min-width:44px;height:44px;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;background:#0B2D4B;color:#fff';
  const off = 'min-width:44px;height:44px;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;border:1px solid #D2D2CB';
  let out = '<nav aria-label="Pagination" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:48px">';
  const from = Math.max(1, Math.min(page - 2, pages - 4)), to = Math.min(pages, from + 4);
  for (let n = from; n <= to; n++) out += n === page ? `<a class="bd" href="${esc(href(n))}" style="${on}">${n}</a>` : `<a class="bn" href="${esc(href(n))}" style="${off}">${n}</a>`;
  if (page < pages) out += `<a class="bn" href="${esc(href(page + 1))}" style="height:44px;padding:0 20px;display:flex;align-items:center;font-size:15px;font-weight:600;border:1px solid #D2D2CB">Next →</a>`;
  return out + `<span style="font-size:13px;color:#4A5A6A;margin-left:12px">Page ${page} of ${pages}</span></nav>`;
}

/** Splits "Title: subtitle" into two lines for the large hero heading. */
export const heroTitle = (t: string) => { const i = t.indexOf(': '); return i > 0 ? `${esc(t.slice(0, i + 1))}<br>${esc(t.slice(i + 2))}` : esc(t); };

export const sel = (cond: boolean, attr = 'selected') => (cond ? ` ${attr}` : '');
