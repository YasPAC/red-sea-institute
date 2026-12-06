import VideoUploader from '@/components/admin/VideoUploader';

export const metadata = { title: 'Upload video file' };
export default async function Upload({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ u?: string }> }) {
  const { id } = await params; const { u } = await searchParams;
  return (<><h1>Choose the video file</h1><p className="muted" style={{ marginBottom: 20 }}>MP4 or MOV works best.</p>
    <div className="panel">{u ? <VideoUploader endpoint={u} videoId={id} /> : <p className="note err">This upload link has expired. Go back and start again.</p>}</div></>);
}
