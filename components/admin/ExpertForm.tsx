import { saveExpert, deleteExpert } from '@/app/admin/actions';
import RichEditor from './RichEditor';
import FileField from './FileField';
import ConfirmButton from './Confirm';
import { REGIONS, ROLE_GROUPS, TOPICS } from '@/lib/util';
import type { Expert } from '@/lib/types';

export default function ExpertForm({ e }: { e?: Partial<Expert> }) {
  const Check = ({ name, vals, sel }: { name: string; vals: string[]; sel: string[] }) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px' }}>{vals.map((v) => <label key={v} style={{ fontWeight: 400, display: 'inline-flex', gap: 6 }}><input type="checkbox" name={name} value={v} defaultChecked={sel.includes(v)} />{v}</label>)}</div>);
  return (
    <>
      <form action={saveExpert} className="form">
        {e?.id && <input type="hidden" name="id" value={e.id} />}
        <div className="panel form">
          <div className="two">
            <div><label htmlFor="name">Full Name (include Dr. / Prof. if used)</label><input id="name" name="name" className="field" defaultValue={e?.name} required /></div>
            <div><label htmlFor="role_group">Group on the Experts Page</label><select id="role_group" name="role_group" className="field" defaultValue={e?.role_group ?? ''}><option value="">None</option>{ROLE_GROUPS.map((r) => <option key={r}>{r}</option>)}</select></div>
          </div>
          <div><label htmlFor="title">Job Title (e.g. Senior Fellow, Maritime Security)</label><input id="title" name="title" className="field" defaultValue={e?.title ?? ''} /></div>
          <FileField name="photo_url" label="Photo (square works best)" initial={e?.photo_url} folder="experts" />
          <div><label>Biography</label><RichEditor name="bio_html" initial={e?.bio_html ?? ''} /></div>
        </div>
        <div className="panel form">
          <div><label>Expertise</label><Check name="expertise" vals={TOPICS} sel={e?.expertise ?? []} /></div>
          <div><label>Regions</label><Check name="regions" vals={REGIONS} sel={e?.regions ?? []} /></div>
          <div><label htmlFor="languages">Languages (comma separated)</label><input id="languages" name="languages" className="field" defaultValue={e?.languages?.join(', ')} /></div>
          <div><label htmlFor="education">Education (one per line)</label><textarea id="education" name="education" className="field" rows={3} defaultValue={e?.education?.join('\n')} /></div>
        </div>
        <div className="panel form">
          <h2 style={{ fontSize: 20 }}>Media Contact</h2>
          <div className="two">
            <div><label htmlFor="media_contact_name">Contact Name</label><input id="media_contact_name" name="media_contact_name" className="field" defaultValue={e?.media_contact_name ?? ''} /></div>
            <div><label htmlFor="media_contact_email">Contact Email</label><input id="media_contact_email" name="media_contact_email" type="email" className="field" defaultValue={e?.media_contact_email ?? ''} /></div>
          </div>
          <div className="two">
            <div><label htmlFor="linkedin_url">LinkedIn (optional)</label><input id="linkedin_url" name="linkedin_url" className="field" defaultValue={e?.linkedin_url ?? ''} /></div>
            <div><label htmlFor="x_url">X (optional)</label><input id="x_url" name="x_url" className="field" defaultValue={e?.x_url ?? ''} /></div>
          </div>
        </div>
        <div className="panel form">
          <div className="two">
            <div><label htmlFor="slug">Web Address (leave empty to create from the name)</label><input id="slug" name="slug" className="field" defaultValue={e?.slug ?? ''} /></div>
            <div><label htmlFor="sort_order">Display Order (lower numbers first)</label><input id="sort_order" name="sort_order" type="number" className="field" defaultValue={e?.sort_order ?? 100} /></div>
          </div>
          <label style={{ fontWeight: 400, display: 'inline-flex', gap: 8 }}><input type="checkbox" name="published" defaultChecked={e?.published ?? true} /> Show on the website</label>
        </div>
        <div className="sticky-save"><button className="btn">Save</button></div>
      </form>
      {e?.id && <form action={deleteExpert} style={{ marginTop: 30 }}><input type="hidden" name="id" value={e.id} /><ConfirmButton message="Delete this person permanently? They will be removed from their articles.">Delete Person</ConfirmButton></form>}
    </>
  );
}
