import { revalidatePath } from 'next/cache';
import { mux } from '@/lib/mux';
import { supabaseAdmin } from '@/lib/supabase/server';

// Mux calls this URL when an uploaded video is ready. Set it in Mux: Settings > Webhooks.
export async function POST(req: Request) {
  const body = await req.text();
  let event: any;
  try {
    event = mux().webhooks.unwrap(body, req.headers);
  } catch {
    return new Response('Invalid signature', { status: 401 });
  }
  const sb = supabaseAdmin();
  const d = event.data;

  if (event.type === 'video.upload.asset_created') {
    await sb.from('videos').update({ mux_asset_id: d.asset_id, mux_status: 'preparing' }).eq('mux_upload_id', d.id);
  }
  if (event.type === 'video.asset.ready') {
    const patch = { mux_asset_id: d.id, mux_playback_id: d.playback_ids?.[0]?.id ?? null, duration_seconds: d.duration ?? null, mux_status: 'ready' };
    const q = d.upload_id ? sb.from('videos').update(patch).eq('mux_upload_id', d.upload_id) : sb.from('videos').update(patch).eq('mux_asset_id', d.id);
    await q;
    revalidatePath('/', 'layout');
  }
  if (event.type === 'video.asset.errored') {
    await sb.from('videos').update({ mux_status: 'errored' }).eq('mux_asset_id', d.id);
  }
  return new Response('ok');
}
