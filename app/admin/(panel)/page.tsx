import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Dashboard' };

export default async function Dashboard() {
  const sb = await supabaseServer();
  const count = async (t: string, f?: (q: any) => any) => { let q = sb.from(t).select('*', { count: 'exact', head: true }); if (f) q = f(q); return (await q).count ?? 0; };
  const [pub, drafts, sched, experts, events, vids, msgs, subs] = await Promise.all([
    count('articles', (q) => q.eq('status', 'published')), count('articles', (q) => q.eq('status', 'draft')), count('articles', (q) => q.eq('status', 'scheduled')),
    count('experts'), count('events'), count('videos'), count('contact_messages', (q) => q.eq('handled', false)), count('subscribers'),
  ]);
  const Tile = ({ n, l, h }: { n: number; l: string; h: string }) => (<Link href={h} className="panel" style={{ margin: 0, display: 'block' }}><div style={{ fontSize: 34, fontWeight: 500 }}>{n}</div><div className="muted">{l}</div></Link>);
  return (
    <>
      <h1>Welcome</h1>
      <p className="muted">Everything you publish here appears on the website automatically.</p>
      <div style={{ display: 'flex', gap: 12, margin: '22px 0', flexWrap: 'wrap' }}>
        <Link className="btn" href="/admin/articles/new">Write an Article</Link>
        <Link className="btn ghost" href="/admin/videos/new">Upload a Take Five Video</Link>
        <Link className="btn ghost" href="/admin/events/new">Add an Event</Link>
        <Link className="btn ghost" href="/admin/experts/new">Add an Expert</Link>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 16 }}>
        <Tile n={pub} l="Published Articles" h="/admin/articles" /><Tile n={drafts} l="Drafts" h="/admin/articles" /><Tile n={sched} l="Scheduled" h="/admin/articles" />
        <Tile n={experts} l="Experts and Staff" h="/admin/experts" /><Tile n={events} l="Events" h="/admin/events" /><Tile n={vids} l="Videos" h="/admin/videos" />
        <Tile n={msgs} l="Unhandled Messages" h="/admin/messages" /><Tile n={subs} l="Subscribers" h="/admin/subscribers" />
      </div>
    </>
  );
}
