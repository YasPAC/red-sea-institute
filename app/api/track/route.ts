import { NextResponse } from 'next/server';
import { supabaseAdmin, hasSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse|curl|wget|python|node-fetch|monitor|uptime/i;
const CHANNELS = ['linkedin', 'x', 'facebook', 'whatsapp', 'email', 'copy', 'native'];

/** Counts one read or share of a published article. Anonymous: stores only the article, the kind and the date. */
export async function POST(req: Request) {
  try {
    if (!hasSupabase() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return new NextResponse(null, { status: 204 });
    if (BOT.test(req.headers.get('user-agent') ?? '')) return new NextResponse(null, { status: 204 });
    const b = await req.json().catch(() => null);
    if (b?.kind === 'visit') {
      const c0 = (req.headers.get('x-vercel-ip-country') ?? '').toUpperCase();
      await supabaseAdmin().rpc('bump_site_visit', { c: /^[A-Z]{2}$/.test(c0) ? c0 : '' });
      return new NextResponse(null, { status: 204 });
    }
    const slug = typeof b?.slug === 'string' ? b.slug.slice(0, 200) : '';
    const kind = b?.kind === 'share' ? 'share' : b?.kind === 'view' ? 'view' : '';
    if (!slug || !kind) return new NextResponse(null, { status: 400 });
    const channel = kind === 'share' && CHANNELS.includes(b?.channel) ? b.channel : null;
    const c = (req.headers.get('x-vercel-ip-country') ?? '').toUpperCase();
    const country = /^[A-Z]{2}$/.test(c) ? c : null;
    const sb = supabaseAdmin();
    const { data: a } = await sb.from('articles').select('id').eq('slug', slug).in('status', ['published', 'scheduled']).lte('published_at', new Date().toISOString()).maybeSingle();
    if (a) await sb.from('article_events').insert({ article_id: a.id, kind, channel, country });
  } catch {}
  return new NextResponse(null, { status: 204 });
}
