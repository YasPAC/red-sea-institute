import Link from 'next/link';
import { requireAccess } from '@/lib/roles';
import { notFound } from 'next/navigation';
import EventForm from '@/components/admin/EventForm';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Edit Event' };
export default async function Edit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { role } = await requireAccess('events');
  const { id } = await params; const sp = await searchParams;
  const { data } = await (await supabaseServer()).from('events').select('*, event_speakers(*)').eq('id', id).maybeSingle();
  if (!data) notFound();
  const { data: people } = await (await supabaseServer()).from('experts').select('id,name,title,photo_url').order('name');
  const e = { ...data, speakers: [...(data.event_speakers ?? [])].sort((a: any, b: any) => a.position - b.position) };
  const endMs = new Date(data.ends_at ?? data.starts_at).getTime() + 3600e3;
  const locked = role !== 'admin' && endMs < Date.now();
  return (<><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 6 }}><h1 style={{ margin: 0 }}>{e.title}</h1><Link className="btn ghost sm" href={`/admin/registrations?event=${e.id}`}>Registrations</Link></div>{sp.error && <div className="note err">{sp.error}</div>}{sp.saved && <div className="note ok">{sp.saved}</div>}{locked && <div className="note">This event has ended, so it can no longer be changed. Events can be edited until an hour after they end.</div>}<fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}><EventForm e={e} people={people ?? []} /></fieldset></>);
}
