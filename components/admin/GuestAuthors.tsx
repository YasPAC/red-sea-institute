'use client';
import { useEffect, useRef, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';

export type Guest = { name: string; title: string; url: string; photo_url: string };
const blank: Guest = { name: '', title: '', url: '', photo_url: '' };

/** Visiting contributors: people who are not in Experts and Staff. They appear on the article only. */
export default function GuestAuthors({ initial = [] }: { initial?: Guest[] }) {
  const [list, setList] = useState<Guest[]>(initial);
  const [edit, setEdit] = useState<{ i: number; g: Guest } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!edit) return;
    first.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setEdit(null); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [edit]);

  const upload = async (f: File) => {
    setBusy(true); setErr('');
    const sb = supabaseBrowser();
    const path = `guest-authors/${Date.now()}-${f.name.replace(/[^a-z0-9.]+/gi, '-')}`;
    const { error } = await sb.storage.from('media').upload(path, f, { cacheControl: '31536000' });
    setBusy(false);
    if (error) return setErr(error.message);
    setEdit((e) => e && { ...e, g: { ...e.g, photo_url: sb.storage.from('media').getPublicUrl(path).data.publicUrl } });
  };
  const save = () => {
    if (!edit) return;
    const g = { ...edit.g, name: edit.g.name.trim(), title: edit.g.title.trim(), url: edit.g.url.trim() };
    if (!g.name) return setErr('Please enter the name.');
    if (g.url) {
      const u = /^https?:\/\//i.test(g.url) ? g.url : 'https://' + g.url;
      try { new URL(u); } catch { return setErr('That website link does not look right.'); }
      g.url = u;
    }
    setList((l) => (edit.i >= 0 ? l.map((x, k) => (k === edit.i ? g : x)) : [...l, g]));
    setEdit(null); setErr('');
  };
  const set = (k: keyof Guest) => (e: React.ChangeEvent<HTMLInputElement>) => setEdit((s) => s && { ...s, g: { ...s.g, [k]: e.target.value } });
  const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); save(); } };

  return (<div className="ga">
    <input type="hidden" name="guests" value={JSON.stringify(list)} />
    {list.length > 0 && <div className="ga-list">{list.map((g, i) => (
      <div key={i} className="ga-item">
        {g.photo_url /* eslint-disable-next-line @next/next/no-img-element */ ? <img src={g.photo_url} alt="" /> : <b>{g.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</b>}
        <span><strong>{g.name}</strong><em>{g.title || 'Visiting contributor'}{g.url ? ' · Linked' : ''}</em></span>
        <button type="button" className="btn ghost sm" onClick={() => { setErr(''); setEdit({ i, g }); }}>Edit</button>
        <button type="button" className="btn ghost sm" onClick={() => setList((l) => l.filter((_, k) => k !== i))}>Remove</button>
      </div>))}</div>}
    <button type="button" className="btn ghost sm" onClick={() => { setErr(''); setEdit({ i: -1, g: blank }); }}>+ Add a visiting contributor</button>
    {edit && (<div className="dl-modal" onMouseDown={(e) => { if (e.target === e.currentTarget) setEdit(null); }}>
      <div className="dl-dialog" role="dialog" aria-modal="true" aria-labelledby="ga-t">
        <h2 id="ga-t">{edit.i >= 0 ? 'Edit visiting contributor' : 'Add a visiting contributor'}</h2>
        <p>They appear on this article only, not in Experts and Staff.</p>
        <div className="ga-form">
          <label htmlFor="ga-name">Name *</label><input id="ga-name" ref={first} className="field" value={edit.g.name} onChange={set('name')} onKeyDown={enter} maxLength={120} />
          <label htmlFor="ga-title">Title</label><input id="ga-title" className="field" value={edit.g.title} onChange={set('title')} onKeyDown={enter} maxLength={160} placeholder="Senior Fellow, Institute name" />
          <label htmlFor="ga-url">Website (home institute profile)</label><input id="ga-url" className="field" value={edit.g.url} onChange={set('url')} onKeyDown={enter} placeholder="https://" />
          <p className="hint" style={{ margin: 0 }}>If you add a link, their name on the article opens it. Without one, the name is not clickable.</p>
          <label>Photo</label>
          <div className="ga-photo">
            {edit.g.photo_url /* eslint-disable-next-line @next/next/no-img-element */ && <img src={edit.g.photo_url} alt="" />}
            <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} />
            {busy && <span className="hint">Uploading…</span>}
            {edit.g.photo_url && <button type="button" className="btn ghost sm" onClick={() => setEdit((s) => s && { ...s, g: { ...s.g, photo_url: '' } })}>Remove</button>}
          </div>
        </div>
        {err && <p className="note err" style={{ marginTop: 12 }}>{err}</p>}
        <div className="dl-dialog-acts"><button type="button" className="dl-cancel" onClick={() => setEdit(null)}>Cancel</button><button type="button" className="btn orange" disabled={busy} onClick={save}>{edit.i >= 0 ? 'Save' : 'Add'}</button></div>
      </div>
    </div>)}
  </div>);
}
