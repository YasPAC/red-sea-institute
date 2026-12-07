import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';

export type Role = 'admin' | 'editor' | 'contributor' | 'program_admin' | 'super_program_admin';
export const ROLE_LABEL: Record<string, string> = { admin: 'Admin', editor: 'Editor', contributor: 'Contributor', program_admin: 'Program Administrator', super_program_admin: 'Super Program Administrator' };

/** What each role may open. Messages and the team are the main admin's alone. */
export const access = (role: string) => ({
  articles: role !== 'program_admin',
  documents: role !== 'program_admin',
  videos: ['admin', 'editor', 'super_program_admin'].includes(role),
  experts: role !== 'contributor',
  events: role !== 'contributor',
  registrations: ['admin', 'super_program_admin'].includes(role),
  subscribers: ['admin', 'super_program_admin'].includes(role),
  messages: role === 'admin',
  team: role === 'admin',
  stats: ['admin', 'editor', 'super_program_admin'].includes(role),
  review: role === 'admin' || role === 'editor',
});
export const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft', in_review: 'Submitted', changes_requested: 'Changes Requested', scheduled: 'Scheduled', published: 'Published',
};

/** The logged-in staff member and their role. Redirects to the login page when nobody is signed in. */
export async function getMe() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: p } = await sb.from('profiles').select('role,email,full_name').eq('id', user.id).maybeSingle();
  const role = (p?.role ?? 'contributor') as Role;
  const name = p?.full_name || (p?.email ?? user.email ?? 'Someone').split('@')[0];
  return { sb, user, role, can: access(role), email: p?.email ?? user.email ?? '', name, isEditor: role === 'admin' || role === 'editor' };
}

/** Sends people without access to this area back to the dashboard. */
export async function requireAccess(key: keyof ReturnType<typeof access>) {
  const me = await getMe();
  if (!me.can[key]) redirect('/admin');
  return me;
}
