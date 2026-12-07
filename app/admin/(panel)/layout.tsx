import { redirect } from 'next/navigation';
import { hasSupabase, supabaseServer } from '@/lib/supabase/server';
import { signOut } from '../actions';
import { access } from '@/lib/roles';
import AdminNav, { type NavItem } from '@/components/admin/AdminNav';
import '../admin.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: { default: 'Admin', template: '%s | RSI Admin' }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!hasSupabase()) return <div style={{ padding: 40, maxWidth: 640 }}><h1>Setup Needed</h1><p>The Supabase keys are missing. See the README (section 3) and add them to <code>.env.local</code> or the Vercel project settings.</p></div>;
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: me } = await sb.from('profiles').select('role,email').eq('id', user.id).maybeSingle();
  if (!me) redirect('/admin/login?error=' + encodeURIComponent('This account does not have access.'));
  const can = access(me.role);
  const editor = me.role === 'admin' || me.role === 'editor';
  const seen = can.registrations || can.subscribers ? (await sb.from('admin_seen').select('section,seen_at').eq('user_id', user.id)).data : [];
  const since = (k: string) => seen?.find((x: any) => x.section === k)?.seen_at;
  const fresh = async (table: 'subscribers' | 'registrations', k: string) => {
    let q = sb.from(table).select('id', { count: 'exact', head: true });
    const t = since(k); if (t) q = q.gt('created_at', t);
    return (await q).count ?? 0;
  };
  const [msgs, subs, regs, review, back] = await Promise.all([
    can.messages ? sb.from('contact_messages').select('id', { count: 'exact', head: true }).eq('handled', false).then((r) => r.count ?? 0) : 0,
    can.subscribers ? fresh('subscribers', 'subscribers') : 0, can.registrations ? fresh('registrations', 'registrations') : 0,
    can.review ? sb.from('articles').select('id', { count: 'exact', head: true }).eq('status', 'in_review').then((r) => r.count ?? 0) : 0,
    can.articles && !can.review ? sb.from('articles').select('id', { count: 'exact', head: true }).eq('status', 'changes_requested').then((r) => r.count ?? 0) : 0,
  ]);
  const items: NavItem[] = [
    { label: 'Dashboard', href: '/admin' },
    ...(can.articles ? [{ label: can.review ? 'Articles' : 'My Articles', href: '/admin/articles', badge: can.review ? review : back }] : []),
    ...(can.documents ? [{ label: 'Word Document', href: '/admin/documents' }] : []),
    ...(can.videos ? [{ label: 'Take Five Videos', href: '/admin/videos' }] : []),
    ...(can.experts ? [{ label: 'Experts and Staff', href: '/admin/experts' }] : []),
    ...(can.events ? [{ label: 'Events', href: '/admin/events' }] : []),
    ...(can.registrations ? [{ label: 'Registrations', href: '/admin/registrations', badge: regs }] : []),
    ...(can.subscribers ? [{ label: 'Subscribers', href: '/admin/subscribers', badge: subs }] : []),
    ...(can.messages ? [{ label: 'Messages', href: '/admin/messages', badge: msgs }] : []),
    ...(can.team ? [{ label: 'Team', href: '/admin/team' }] : []),
    { label: 'My Account', href: '/admin/account' },
  ];
  return (
    <div className="adm">
      <aside>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-reverse.svg" alt="Red Sea Institute" />
        <AdminNav items={items} contributor={!editor} />
        <div className="adm-foot">
          <a href="/" target="_blank" rel="noopener">View Website ↗</a>
          <form action={signOut}><button>Sign Out</button></form>
        </div>
        <p className="adm-email">{me.email}</p>
      </aside>
      <main>{children}</main>
    </div>
  );
}
