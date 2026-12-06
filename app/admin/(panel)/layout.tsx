import Link from 'next/link';
import { redirect } from 'next/navigation';
import { hasSupabase, supabaseServer } from '@/lib/supabase/server';
import { signOut } from '../actions';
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
  const links: [string, string][] = [['Dashboard', '/admin'], ['Articles', '/admin/articles'], ['Experts and Staff', '/admin/experts'], ['Events', '/admin/events'], ['Take Five Videos', '/admin/videos'], ['Messages', '/admin/messages'], ['Registrations', '/admin/registrations'], ['Subscribers', '/admin/subscribers']];
  if (me.role === 'admin') links.push(['Team', '/admin/team']);
  links.push(['My Account', '/admin/account']);
  return (
    <div className="adm">
      <aside>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-reverse.svg" alt="Red Sea Institute" />
        {links.map(([l, h]) => <Link key={h} href={h}>{l}</Link>)}
        <a href="/" target="_blank" rel="noopener" style={{ marginTop: 18, opacity: .8 }}>View website ↗</a>
        <form action={signOut} style={{ marginTop: 10 }}><button className="btn ghost sm" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)' }}>Sign Out</button></form>
        <p style={{ fontSize: 12, opacity: .6, padding: '14px 12px 0' }}>{me.email}</p>
      </aside>
      <main>{children}</main>
    </div>
  );
}
