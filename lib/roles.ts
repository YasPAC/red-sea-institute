import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';

export type Role = 'admin' | 'editor' | 'contributor';
export const ROLE_LABEL: Record<string, string> = { admin: 'Admin', editor: 'Editor', contributor: 'Contributor' };
export const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft', in_review: 'In Review', changes_requested: 'Changes Requested', scheduled: 'Scheduled', published: 'Published',
};

/** The logged-in staff member and their role. Redirects to the login page when nobody is signed in. */
export async function getMe() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: p } = await sb.from('profiles').select('role,email,full_name').eq('id', user.id).maybeSingle();
  const role = (p?.role ?? 'contributor') as Role;
  const name = p?.full_name || (p?.email ?? user.email ?? 'Someone').split('@')[0];
  return { sb, user, role, email: p?.email ?? user.email ?? '', name, isEditor: role === 'admin' || role === 'editor' };
}
