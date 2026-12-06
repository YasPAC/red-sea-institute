'use client';
import { useState } from 'react';

const toLocal = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso); const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Shows a date/time picker in the editor's own time zone, and submits an exact ISO timestamp. */
export default function DateTimeField({ name, label, initial, required }: { name: string; label: string; initial?: string | null; required?: boolean }) {
  const [v, setV] = useState(toLocal(initial));
  return (
    <div>
      <label htmlFor={name + '_l'}>{label}</label>
      <input id={name + '_l'} type="datetime-local" className="field" value={v} required={required} onChange={(e) => setV(e.target.value)} />
      <button type="button" className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => { const d = new Date(); const p = (n: number) => String(n).padStart(2, '0'); setV(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`); }}>Set to Now</button>
      <input type="hidden" name={name} value={v ? new Date(v).toISOString() : ''} />
    </div>
  );
}
