'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';

type Person = { id: string; name: string; title: string | null; photo_url: string | null };
type Row = { key: number; expert_id: string; name: string; title: string; photo_url: string };
type Initial = { expert_id: string | null; name: string; title: string | null; photo_url?: string | null };

const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');

function Photo({ url, name }: { url: string; name: string }) {
  return url
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={url} alt="" style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', flex: 'none' }} />
    : <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#C9D3DC', color: '#0B2D4B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, flex: 'none' }}>{initials(name) || '?'}</div>;
}

/** Speakers for an event: pick people from Experts and Staff (photo comes with them), or add someone else with their own photo. */
export default function SpeakersField({ people, initial = [] }: { people: Person[]; initial?: Initial[] }) {
  const byId = new Map(people.map((p) => [p.id, p]));
  const [n, setN] = useState(Math.max(initial.length, 1));
  const [rows, setRows] = useState<Row[]>(initial.length ? initial.map((s, i) => ({ key: i, expert_id: s.expert_id ?? '', name: s.name, title: s.title ?? '', photo_url: s.photo_url ?? '' })) : [{ key: 0, expert_id: '', name: '', title: '', photo_url: '' }]);
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const set = (key: number, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const add = () => { setRows((r) => [...r, { key: n, expert_id: '', name: '', title: '', photo_url: '' }]); setN(n + 1); };
  const move = (i: number, d: number) => setRows((r) => { const a = [...r]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const pick = (key: number, id: string) => {
    const p = byId.get(id);
    set(key, p ? { expert_id: id, name: p.name, title: p.title ?? '', photo_url: p.photo_url ?? '' } : { expert_id: '', name: '', title: '', photo_url: '' });
  };
  const upload = async (key: number, f: File) => {
    setBusy(key); setErr('');
    const sb = supabaseBrowser();
    const path = `speakers/${Date.now()}-${f.name.replace(/[^a-z0-9.]+/gi, '-')}`;
    const { error } = await sb.storage.from('media').upload(path, f, { cacheControl: '31536000' });
    setBusy(null);
    if (error) return setErr(error.message);
    set(key, { photo_url: sb.storage.from('media').getPublicUrl(path).data.publicUrl });
  };
  const payload = rows.filter((r) => r.name.trim()).map((r) => ({ expert_id: r.expert_id || null, name: r.name.trim(), title: r.title.trim() || null, photo_url: r.expert_id ? null : r.photo_url || null }));

  return (
    <div>
      <label>Speakers</label>
      <input type="hidden" name="speakers_json" value={JSON.stringify(payload)} />
      {rows.map((r, i) => {
        const staff = !!r.expert_id;
        return (
          <div key={r.key} className="speaker-row">
            <Photo url={r.photo_url} name={r.name} />
            <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 10 }}>
              <select className="field" value={r.expert_id} onChange={(e) => pick(r.key, e.target.value)}>
                <option value="">Someone else (not on Experts and Staff)</option>
                {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              {staff ? (
                <input className="field" value={r.title} onChange={(e) => set(r.key, { title: e.target.value })} placeholder="Title for this event (optional)" />
              ) : (
                <>
                  <div className="two">
                    <input className="field" value={r.name} onChange={(e) => set(r.key, { name: e.target.value })} placeholder="Full name" />
                    <input className="field" value={r.title} onChange={(e) => set(r.key, { title: e.target.value })} placeholder="Title and organisation" />
                  </div>
                  <div>
                    <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(r.key, f); }} />
                    {busy === r.key && <span className="hint"> Uploading…</span>}
                    {r.photo_url && <button type="button" className="btn ghost sm" style={{ marginLeft: 10 }} onClick={() => set(r.key, { photo_url: '' })}>Remove Photo</button>}
                  </div>
                </>
              )}
            </div>
            <div className="speaker-actions">
              <button type="button" className="btn ghost sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
              <button type="button" className="btn ghost sm" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="Move down">↓</button>
              <button type="button" className="btn ghost sm" onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))}>Remove</button>
            </div>
          </div>
        );
      })}
      {err && <p className="note err">{err}</p>}
      {rows.length > 0 && rows.length < 10 && rows.every((r) => r.name.trim()) && <button type="button" className="btn ghost sm" style={{ marginTop: 10 }} onClick={add}>Add Another Speaker</button>}
      <p className="hint">Pick people from Experts and Staff and their photo is used automatically. For anyone else, type their name and upload a photo.</p>
    </div>
  );
}
