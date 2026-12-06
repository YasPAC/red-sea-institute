'use client';
import { useEffect, useRef, useState } from 'react';

/** "Submit" for anything that goes forward, "Save Draft" while the status is Draft. */
export default function SaveButton() {
  const ref = useRef<HTMLButtonElement>(null);
  const [label, setLabel] = useState('Submit');
  useEffect(() => {
    const form = ref.current?.closest('form');
    const sel = form?.elements.namedItem('status') as HTMLSelectElement | null;
    if (!sel) return;
    const upd = () => setLabel(sel.value === 'draft' ? 'Save Draft' : 'Submit');
    upd(); sel.addEventListener('change', upd);
    return () => sel.removeEventListener('change', upd);
  }, []);
  return <button ref={ref} className="btn" name="intent" value="save">{label}</button>;
}
