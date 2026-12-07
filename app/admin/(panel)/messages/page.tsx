import { requireAccess } from '@/lib/roles';
import { supabaseServer } from '@/lib/supabase/server';
import { toggleHandled, deleteMessage } from '../../actions';
import ConfirmButton from '@/components/admin/Confirm';

export const metadata = { title: 'Messages' };
export default async function Messages() {
  await requireAccess('messages');
  const { data } = await (await supabaseServer()).from('contact_messages').select('*').order('created_at', { ascending: false }).limit(200);
  return (<><h1 style={{ marginBottom: 20 }}>Messages from the Contact Form</h1>
    {data?.map((m) => (<div key={m.id} className="panel" style={{ opacity: m.handled ? .6 : 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div><b>{m.name}</b> · <a href={`mailto:${m.email}`}>{m.email}</a>{m.organisation && ` · ${m.organisation}`}</div>
        <span className="meta">{new Date(m.created_at).toLocaleString('en-GB')}</span></div>
      <div className="tag" style={{ margin: '8px 0' }}>{m.subject}</div>
      <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{m.message}</p>
      <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
        <form action={toggleHandled}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="handled" value={String(!m.handled)} />
          <button className="btn ghost sm">{m.handled ? 'Mark as Not Handled' : 'Mark as Handled'}</button></form>
        <form action={deleteMessage}><input type="hidden" name="id" value={m.id} /><ConfirmButton message="Delete this message permanently?">Delete</ConfirmButton></form></div></div>))}
    {!data?.length && <p className="muted">No messages yet.</p>}</>);
}
