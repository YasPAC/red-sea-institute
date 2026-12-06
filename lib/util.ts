import sanitizeHtml from 'sanitize-html';

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const TOPICS = ['Maritime Security','Trade and Shipping','Energy and Resources','Regional Politics','Climate and Environment','Migration and Humanitarian Response','Global Order','Multilateralism','Global Security','Food Security','Counter-Terrorism and Extremism','Diplomacy and Mediation','Technology and Cyber','Sanctions and Governance','Ports and Infrastructure'];
export const REGIONS = ['Horn of Africa','Arabian Peninsula','Egypt and the Levant','Gulf States','Europe and Asia','North Africa','West Africa','Sahel','Middle East','Indian Ocean','East Africa','South Asia','East Asia'];
export const ARTICLE_TYPES = ['Policy brief','Report','Working paper','Commentary','Explainer','Data','Podcast','Analysis'];
export const ROLE_GROUPS = ['Program Directors','Senior Fellows','Fellows','Associate Fellows','Non-Resident Fellows','Visiting Fellows','Research Fellows'];

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);

export const fmtDate = (iso?: string | null, opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts }) : '';

export function eventDates(e: { starts_at: string; ends_at: string | null; timezone: string }) {
  const tz = e.timezone || 'UTC';
  const day = new Date(e.starts_at).toLocaleDateString('en-US', { timeZone: tz, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const t = (d: string) => new Date(d).toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' });
  return { day, time: e.ends_at ? `${t(e.starts_at)}–${t(e.ends_at)}` : t(e.starts_at) };
}

export const cleanHtml = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: ['h2','h3','h4','p','br','strong','em','u','s','a','ul','ol','li','blockquote','hr','img','figure','figcaption','code','pre'],
    allowedAttributes: { a: ['href','target','rel'], img: ['src','alt','width','height'] },
    allowedSchemes: ['http','https','mailto'],
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }), h1: 'h2' },
    // blank paragraphs (a stray Enter) would otherwise show as extra gaps
    exclusiveFilter: (f) => f.tag === 'p' && !f.text.trim() && !f.mediaChildren.length,
  });

export const initials = (name: string) =>
  name.replace(/^(Dr|Prof)\.?\s+/i, '').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export const authorLine = (a?: { name: string }[]) => (a ?? []).map((x) => x.name).join(', ');

/** Tags that always appear in the public filters. Other tags appear only once a published article (or expert) uses them. */
export const CORE_TOPICS = ['Maritime Security','Trade and Shipping','Energy and Resources','Regional Politics','Climate and Environment','Migration and Humanitarian Response'];
export const CORE_REGIONS = ['Horn of Africa','Arabian Peninsula','Egypt and the Levant','Gulf States','Europe and Asia'];
