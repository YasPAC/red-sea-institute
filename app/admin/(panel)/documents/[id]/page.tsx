import { redirect } from 'next/navigation';
import { notFound } from 'next/navigation';
import { getMe } from '@/lib/roles';
import DocWorkspace from '@/components/docs/DocWorkspace';

export const metadata = { title: 'Word Document' };
const COLORS = ['#D45A1F', '#2F6F8F', '#6B4E9B', '#2A7A4B', '#B03A5B', '#8A6D1D'];
const colorFor = (id: string) => COLORS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];

export default async function DocumentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params; const sp = await searchParams;
  const { sb, user, name, isEditor, can } = await getMe();
  if (!can.documents) redirect('/admin');
  const { data: doc } = await sb.from('documents').select('id,title,owner_id,article_id,from_article_id').eq('id', id).maybeSingle();
  if (!doc) notFound();
  const [{ data: st }, { data: members }, { data: people }] = await Promise.all([
    sb.from('document_states').select('state').eq('document_id', id).maybeSingle(),
    sb.from('document_members').select('user_id,access').eq('document_id', id),
    sb.from('profiles').select('id,email,full_name'),
  ]);
  if (!st) notFound();
  const isOwner = doc.owner_id === user.id;
  const mine = (members ?? []).find((m) => m.user_id === user.id);
  const access: 'edit' | 'view' = isOwner || mine?.access === 'edit' ? 'edit' : 'view';
  return (<div className="doc-shell">
    {sp.error && <div className="note err">{sp.error}</div>}
    <DocWorkspace doc={{ id: doc.id, title: doc.title, ownerId: doc.owner_id, articleId: doc.article_id, fromArticleId: doc.from_article_id }} state={st.state}
      me={{ id: user.id, name, color: colorFor(user.id), access, isOwner, canMakeArticle: true, isEditor }}
      members={members ?? []} people={(people ?? []).map((p) => ({ id: p.id, name: p.full_name || p.email || 'Someone', email: p.email ?? '' }))} />
  </div>);
}
