import { redirect } from 'next/navigation';
import { hasSupabase, supabaseServer } from '@/lib/supabase/server';
import { signOut } from '../actions';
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
  const { data: seen } = await sb.from('admin_seen').select('section,seen_at').eq('user_id', user.id);
  const since = (k: string) => seen?.find((x) => x.section === k)?.seen_at;
  const fresh = async (table: 'subscribers' | 'registrations', k: string) => {
    let q = sb.from(table).select('id', { count: 'exact', head: true });
    const t = since(k); if (t) q = q.gt('created_at', t);
    return (await q).count ?? 0;
  };
  const [msgs, subs, regs] = await Promise.all([
    sb.from('contact_messages').select('id', { count: 'exact', head: true }).eq('handled', false).then((r) => r.count ?? 0),
    fresh('subscribers', 'subscribers'), fresh('registrations', 'registrations'),
  ]);
  const items: NavItem[] = [
    { label: 'Dashboard', href: '/admin' }, { label: 'Articles', href: '/admin/articles' },
    { label: 'Take Five Videos', href: '/admin/videos' }, { label: 'Experts and Staff', href: '/admin/experts' },
    { label: 'Events', href: '/admin/events' }, { label: 'Registrations', href: '/admin/registrations', badge: regs },
    { label: 'Subscribers', href: '/admin/subscribers', badge: subs }, { label: 'Messages', href: '/admin/messages', badge: msgs },
  ];
  if (me.role === 'admin') items.push({ label: 'Team', href: '/admin/team' });
  items.push({ label: 'My Account', href: '/admin/account' });
  return (
    <div className="adm">
      <aside>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-reverse.svg" alt="Red Sea Institute" />
        <AdminNav items={items} />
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
