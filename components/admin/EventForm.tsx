import { saveEvent, deleteEvent } from '@/app/admin/actions';
import RichEditor from './RichEditor';
import DateTimeField from './DateTimeField';
import ConfirmButton from './Confirm';
import type { EventRow } from '@/lib/types';

const ZONES = ['Africa/Djibouti', 'Africa/Cairo', 'Africa/Nairobi', 'Asia/Riyadh', 'Asia/Dubai', 'Europe/London', 'Europe/Brussels', 'America/New_York', 'UTC'];

export default function EventForm({ e }: { e?: Partial<EventRow> }) {
  return (
    <>
      <form action={saveEvent} className="form">
        {e?.id && <input type="hidden" name="id" value={e.id} />}
        <div className="panel form">
          <div><label htmlFor="title">Event title</label><input id="title" name="title" className="field" defaultValue={e?.title} required style={{ fontSize: 22 }} /></div>
          <div className="two">
            <div><label htmlFor="type">Type (Conference, Webinar, Roundtable…)</label><input id="type" name="type" className="field" defaultValue={e?.type ?? 'Conference'} /></div>
            <div><label htmlFor="format">Format</label><select id="format" name="format" className="field" defaultValue={e?.format ?? 'In person'}><option>In person</option><option>Online</option><option>Hybrid</option></select></div>
          </div>
          <div><label htmlFor="summary">Short description</label><textarea id="summary" name="summary" className="field" rows={3} defaultValue={e?.summary ?? ''} /></div>
          <div className="two">
            <DateTimeField name="starts_at" label="Starts (your local time)" initial={e?.starts_at} required />
            <DateTimeField name="ends_at" label="Ends (your local time)" initial={e?.ends_at} />
          </div>
          <div className="two">
            <div><label htmlFor="timezone">Time zone shown on the website</label><select id="timezone" name="timezone" className="field" defaultValue={e?.timezone ?? 'Africa/Djibouti'}>{ZONES.map((z) => <option key={z}>{z}</option>)}</select></div>
            <div><label htmlFor="location">Location</label><input id="location" name="location" className="field" defaultValue={e?.location ?? ''} /></div>
          </div>
          <div><label htmlFor="speakers">Speakers (one per line, as: Name | Title)</label>
            <textarea id="speakers" name="speakers" className="field" rows={5} defaultValue={e?.speakers?.map((s) => `${s.name}${s.title ? ' | ' + s.title : ''}`).join('\n')} /></div>
          <div><label>Full details (optional)</label><RichEditor name="body_html" initial={e?.body_html ?? ''} /></div>
        </div>
        <div className="panel form">
          <div className="two">
            <div><label htmlFor="status">Status</label><select id="status" name="status" className="field" defaultValue={e?.status ?? 'draft'}><option value="draft">Draft (hidden)</option><option value="published">Published</option></select></div>
            <div><label htmlFor="slug">Web address (optional)</label><input id="slug" name="slug" className="field" defaultValue={e?.slug ?? ''} /></div>
          </div>
          <label style={{ fontWeight: 400, display: 'inline-flex', gap: 8 }}><input type="checkbox" name="registration_open" defaultChecked={e?.registration_open ?? true} /> Registration is open</label>
        </div>
        <div className="sticky-save"><button className="btn">Save</button></div>
      </form>
      {e?.id && <form action={deleteEvent} style={{ marginTop: 30 }}><input type="hidden" name="id" value={e.id} /><ConfirmButton message="Delete this event and its registrations permanently?">Delete event</ConfirmButton></form>}
    </>
  );
}
