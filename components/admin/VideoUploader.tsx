'use client';
import MuxUploader from '@mux/mux-uploader-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function VideoUploader({ endpoint, videoId }: { endpoint: string; videoId: string }) {
  const [done, setDone] = useState(false);
  const r = useRouter();
  return (
    <div>
      <MuxUploader endpoint={endpoint} onSuccess={() => { setDone(true); setTimeout(() => r.push(`/admin/videos/${videoId}`), 1500); }} />
      {done && <p className="note ok" style={{ marginTop: 14 }}>Upload complete. Mux is now preparing the video; this usually takes a minute or two.</p>}
      <p className="hint">Large files can take a while. Keep this tab open until you see &quot;Upload complete&quot;.</p>
    </div>
  );
}
