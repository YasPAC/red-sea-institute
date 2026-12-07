import { requireAccess } from '@/lib/roles';
import { notFound } from 'next/navigation';
import { saveVideo, deleteVideo } from '@/app/admin/actions';
import { supabaseServer } from '@/lib/supabase/server';
import DateTimeField from '@/components/admin/DateTimeField';
import ConfirmButton from '@/components/admin/Confirm';
import VideoPlayer from '@/components/VideoPlayer';

export const metadata = { title: 'Edit Video' };
export default async function EditVideo({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireAccess('videos');
  const { id } = await params; const sp = await searchParams;
  const sb = await supabaseServer();
  const { data: v } = await sb.from('videos').select('*').eq('id', id).maybeSingle();
  if (!v) notFound();
  const { data: experts } = await sb.from('experts').select('id,name').order('name');
  return (<>
    <h1>{v.title}</h1>
    {sp.error && <div className="note err">{sp.error}</div>}{sp.saved && <div className="note ok">{sp.saved}</div>}
    <p style={{ margin: '8px 0 18px' }}>Video status: <span className={`pill ${v.mux_status}`}>{v.mux_status}</span> {v.mux_status !== 'ready' && <span className="hint">Refresh this page in a minute. You can publish once it says ready.</span>}</p>
    {v.mux_playback_id && <div style={{ maxWidth: 560, marginBottom: 20 }}><VideoPlayer playbackId={v.mux_playback_id} title={v.title} /></div>}
    <form action={saveVideo} className="panel form">
      <input type="hidden" name="id" value={v.id} />
      <div><label htmlFor="title">Title</label><input id="title" name="title" className="field" defaultValue={v.title} required /></div>
      <div><label htmlFor="expert_id">Expert</label><select id="expert_id" name="expert_id" className="field" defaultValue={v.expert_id ?? ''}><option value="">None</option>{experts?.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
      <div><label htmlFor="summary">Description</label><textarea id="summary" name="summary" className="field" rows={4} defaultValue={v.summary ?? ''} /></div>
      <div className="two">
        <div><label htmlFor="status">Website</label><select id="status" name="status" className="field" defaultValue={v.status}><option value="draft">Draft (hidden)</option><option value="published">Published</option></select></div>
        <DateTimeField name="published_at" label="Publication date (your local time)" initial={v.published_at} />
      </div>
      <div><button className="btn">Save</button></div>
    </form>
    <form action={deleteVideo}><input type="hidden" name="id" value={v.id} /><ConfirmButton message="Delete this video permanently?">Delete Video</ConfirmButton></form>
  </>);
}
