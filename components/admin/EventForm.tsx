import { TIMEZONE_GROUPS, zoneName } from '@/lib/timezones';
import { saveEvent, deleteEvent } from '@/app/admin/actions';
import RichEditor from './RichEditor';
import DateTimeField from './DateTimeField';
import ConfirmButton from './Confirm';
import SpeakersField from './SpeakersField';
import FileField from './FileField';
import type { EventRow } from '@/lib/types';

const EVENT_TYPES = ['Forum', 'Conference', 'Webinar', 'Roundtable', 'Workshop', 'Seminar', 'Panel Discussion', 'Briefing', 'Book Launch', 'Report Launch'];

export default function EventForm({ e, people = [] }: { e?: Partial<EventRow>; people?: { id: string; name: string; title: string | null; photo_url: string | null }[] }) {
  return (
    <>
      <form action={saveEvent} className="form">
        {e?.id && <input type="hidden" name="id" value={e.id} />}
        <div className="panel form">
          <div><label htmlFor="title">Event Title</label><input id="title" name="title" className="field" defaultValue={e?.title} required style={{ fontSize: 22 }} /></div>
          <div className="two">
            <div><label htmlFor="type">Type</label><select id="type" name="type" className="field" defaultValue={e?.type ?? 'Conference'}>
              {[...(e?.type && !EVENT_TYPES.includes(e.type) ? [e.type] : []), ...EVENT_TYPES].map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
            <div><label htmlFor="format">Format</label><select id="format" name="format" className="field" defaultValue={e?.format ?? 'In person'}><option>In person</option><option>Online</option><option>Hybrid</option></select></div>
          </div>
          <div><label htmlFor="summary">Short Description</label><textarea id="summary" name="summary" className="field" rows={3} defaultValue={e?.summary ?? ''} /></div>
          <div className="two">
            <DateTimeField name="starts_at" label="Starts (your local time)" initial={e?.starts_at} required />
            <DateTimeField name="ends_at" label="Ends (your local time)" initial={e?.ends_at} />
          </div>
          <div className="two">
            <div><label htmlFor="timezone">Time Zone Shown on the Website</label><select id="timezone" name="timezone" className="field" defaultValue={e?.timezone ?? 'Africa/Djibouti'}>{e?.timezone && !TIMEZONE_GROUPS.some((g) => g.zones.includes(e.timezone as string)) && <option value={e.timezone}>{e.timezone}</option>}{TIMEZONE_GROUPS.map((g) => (<optgroup key={g.group} label={g.group}>{g.zones.map((z) => <option key={z} value={z}>{zoneName(z)}</option>)}</optgroup>))}</select></div>
            <div><label htmlFor="location">Location</label><input id="location" name="location" className="field" defaultValue={e?.location ?? ''} /></div>
          </div>
          <FileField name="image_url" label="Event Photo" initial={e?.image_url} folder="events" hint="Shown on the website, large for the next event and across the top for the others. A wide photo works best." />
          <SpeakersField people={people} initial={e?.speakers} />
          <div><label>Full Details (optional)</label><RichEditor name="body_html" initial={e?.body_html ?? ''} /></div>
        </div>
        <div className="panel form">
          <div className="two">
            <div><label htmlFor="status">Status</label><select id="status" name="status" className="field" defaultValue={e?.status ?? 'draft'}><option value="draft">Draft (hidden)</option><option value="published">Published</option></select></div>
            <div><label htmlFor="slug">Web Address (optional)</label><input id="slug" name="slug" className="field" defaultValue={e?.slug ?? ''} /></div>
          </div>
          <label style={{ fontWeight: 400, display: 'inline-flex', gap: 8 }}><input type="checkbox" name="registration_open" defaultChecked={e?.registration_open ?? true} /> Registration is open</label>
        </div>
        <div className="sticky-save"><button className="btn">Save</button></div>
      </form>
      {e?.id && <form action={deleteEvent} style={{ marginTop: 30 }}><input type="hidden" name="id" value={e.id} /><ConfirmButton message="Delete this event and its registrations permanently?">Delete Event</ConfirmButton></form>}
    </>
  );
}
