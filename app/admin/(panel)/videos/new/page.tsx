import { requireAccess } from '@/lib/roles';
import { createVideo } from '@/app/admin/actions';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Upload a Video' };
export default async function NewVideo({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAccess('videos');
  const sp = await searchParams;
  const { data: experts } = await (await supabaseServer()).from('experts').select('id,name').order('name');
  return (<>
    <h1>Upload a Take Five Video</h1>
    <p className="muted">Step 1 of 2: describe the video. Step 2: choose the video file.</p>
    {sp.error && <div className="note err" style={{ marginTop: 14 }}>{sp.error}</div>}
    <form action={createVideo} className="panel form">
      <div><label htmlFor="title">Title</label><input id="title" name="title" className="field" required /></div>
      <div><label htmlFor="expert_id">Expert in the Video</label><select id="expert_id" name="expert_id" className="field"><option value="">None</option>{experts?.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
      <div><label htmlFor="summary">Description (continues the sentence &quot;In this week&apos;s episode, [expert]…&quot;)</label><textarea id="summary" name="summary" className="field" rows={4} /></div>
      <div><button className="btn">Continue to Upload</button></div>
    </form></>);
}
