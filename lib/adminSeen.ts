import { supabaseServer } from '@/lib/supabase/server';

/** Record that the logged-in staff member has just looked at a section (clears its "new" badge). */
export async function markSeen(section: 'subscribers' | 'registrations') {
  try {
    const sb = await supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return;
    await sb.from('admin_seen').upsert({ user_id: user.id, section, seen_at: new Date().toISOString() });
  } catch {}
}
