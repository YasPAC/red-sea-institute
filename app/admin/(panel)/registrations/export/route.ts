import { supabaseServer } from '@/lib/supabase/server';

const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export async function GET(req: Request) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response('Unauthorized', { status: 401 });
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!me || me.role === 'contributor') return new Response('Forbidden', { status: 403 });
  const id = new URL(req.url).searchParams.get('event') ?? '';
  const [{ data: ev }, { data: rows }] = await Promise.all([
    sb.from('events').select('title').eq('id', id).maybeSingle(),
    sb.from('registrations').select('*').eq('event_id', id).order('created_at'),
  ]);
  if (!ev) return new Response('Not found', { status: 404 });
  const csv = ['first_name,last_name,email,organisation,attending,questions,registered_at',
    ...(rows ?? []).map((r: any) => [r.first_name, r.last_name, r.email, r.organisation, r.attendance, r.questions, r.created_at].map(q).join(','))].join('\n');
  const file = ev.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'event';
  return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': `attachment; filename="registrations-${file}.csv"` } });
}
