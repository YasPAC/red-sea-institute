'use client';
import { useEffect, useRef, useState } from 'react';
import { createDocument } from '@/app/admin/doc-actions';

export default function NewDocButton() {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open]);
  return (<>
    <button type="button" className="btn orange dl-newbtn" onClick={() => setOpen(true)}>+ New Word Document</button>
    {open && (<div className="dl-modal" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <form action={createDocument} className="dl-dialog" role="dialog" aria-modal="true" aria-labelledby="dl-t">
        <h2 id="dl-t">Please title your Word Document</h2>
        <p>Give it a name you will recognise later. You can rename it any time.</p>
        <input ref={input} name="title" className="field" placeholder="Name of the Word Document" required minLength={2} maxLength={120}
          onInvalid={(e) => e.currentTarget.setCustomValidity('Please title your Word Document')} onInput={(e) => e.currentTarget.setCustomValidity('')} />
        <div className="dl-dialog-acts"><button type="button" className="dl-cancel" onClick={() => setOpen(false)}>Cancel</button><button className="btn orange">Create</button></div>
      </form>
    </div>)}
  </>);
}
