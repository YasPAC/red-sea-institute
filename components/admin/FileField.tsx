'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';

/** Uploads a file to Supabase Storage straight from the browser and stores its public URL in a hidden field. */
export default function FileField({ name, label, initial = '', accept = 'image/*', folder = 'uploads', hint }:
  { name: string; label: string; initial?: string | null; accept?: string; folder?: string; hint?: string }) {
  const [url, setUrl] = useState(initial ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const isImg = accept.startsWith('image');

  const onFile = async (f: File) => {
    setBusy(true); setErr('');
    const sb = supabaseBrowser();
    const path = `${folder}/${Date.now()}-${f.name.replace(/[^a-z0-9.]+/gi, '-')}`;
    const { error } = await sb.storage.from('media').upload(path, f, { cacheControl: '31536000' });
    setBusy(false);
    if (error) return setErr(error.message);
    setUrl(sb.storage.from('media').getPublicUrl(path).data.publicUrl);
  };

  return (
    <div>
      <label>{label}</label>
      {url && (isImg
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt="" style={{ maxWidth: 220, maxHeight: 160, marginBottom: 8, border: '1px solid #ddd' }} />
        : <p style={{ marginBottom: 8 }}><a href={url} target="_blank" rel="noopener">View uploaded file</a></p>)}
      <input type="file" accept={accept} onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
      {busy && <span className="hint"> Uploading…</span>}
      {url && <button type="button" className="btn ghost sm" style={{ marginLeft: 10 }} onClick={() => setUrl('')}>Remove</button>}
      {err && <p className="note err">{err}</p>}
      {hint && <p className="hint">{hint}</p>}
      <input type="hidden" name={name} value={url} />
    </div>
  );
}
