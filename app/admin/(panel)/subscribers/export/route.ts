import { supabaseServer } from '@/lib/supabase/server';

export async function GET() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response('Unauthorized', { status: 401 });
  const { data } = await sb.from('subscribers').select('email,created_at').order('created_at', { ascending: false });
  const csv = ['email,subscribed_at', ...(data ?? []).map((r) => `"${r.email.replace(/"/g, '""')}",${r.created_at}`)].join('\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="subscribers.csv"' } });
}
