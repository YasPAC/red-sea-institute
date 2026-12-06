import { saveArticle, deleteArticle } from '@/app/admin/actions';
import RichEditor from './RichEditor';
import FileField from './FileField';
import DateTimeField from './DateTimeField';
import ConfirmButton from './Confirm';
import { ARTICLE_TYPES, REGIONS, TOPICS } from '@/lib/util';
import { PROGRAMMES } from '@/lib/programmes';
import type { Article } from '@/lib/types';

export default function ArticleForm({ a, experts, authorIds = [] }: { a?: Partial<Article> & { id?: string }; experts: { id: string; name: string }[]; authorIds?: string[] }) {
  const Check = ({ name, vals, sel }: { name: string; vals: string[]; sel: string[] }) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px' }}>{vals.map((v) => <label key={v} style={{ fontWeight: 400, display: 'inline-flex', gap: 6 }}><input type="checkbox" name={name} value={v} defaultChecked={sel.includes(v)} />{v}</label>)}</div>);
  return (
    <>
    <form action={saveArticle} className="form">
      {a?.id && <input type="hidden" name="id" value={a.id} />}
      <div className="panel form">
        <div><label htmlFor="title">Title</label><input id="title" name="title" className="field" defaultValue={a?.title} required style={{ fontSize: 22 }} /></div>
        <div><label htmlFor="summary">Short Summary (shown in lists and on the home page)</label><textarea id="summary" name="summary" className="field" rows={3} defaultValue={a?.summary ?? ''} /></div>
        <div className="two">
          <div><label htmlFor="type">Type</label><select id="type" name="type" className="field" defaultValue={a?.type ?? 'Commentary'}>{ARTICLE_TYPES.map((t) => <option key={t} value={t}>{t.toUpperCase()}</option>)}</select></div>
          <div><label htmlFor="programme">Research Programme</label><select id="programme" name="programme" className="field" defaultValue={a?.programme ?? ''}><option value="">None</option>{PROGRAMMES.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}</select></div>
        </div>
        <div className="two">
          <div><label htmlFor="section">Series Label (optional, e.g. Red Sea Briefing)</label><input id="section" name="section" className="field" defaultValue={a?.section ?? ''} /></div>
          <div><label htmlFor="slug">Web Address (leave empty to create from the title)</label><input id="slug" name="slug" className="field" defaultValue={a?.slug ?? ''} /></div>
        </div>
      </div>

      <div className="panel form">
        <h2 style={{ fontSize: 20 }}>Authors</h2>
        <div className="two">{[0, 1, 2, 3].map((i) => (
          <div key={i}><label htmlFor={`a${i}`}>Author {i + 1}</label><select id={`a${i}`} name="authors" className="field" defaultValue={authorIds[i] ?? ''}><option value="">None</option>{experts.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>))}</div>
        <p className="hint">Add the author to &quot;Experts and Staff&quot; first if they are not in this list.</p>
      </div>

      <div className="panel form">
        <FileField name="hero_image_url" label="Main image" initial={a?.hero_image_url} folder="articles" />
        <div><label htmlFor="hero_caption">Image Caption and Credit</label><input id="hero_caption" name="hero_caption" className="field" defaultValue={a?.hero_caption ?? ''} /></div>
        <div><label htmlFor="key_takeaways">Key Takeaways (one per line, optional)</label><textarea id="key_takeaways" name="key_takeaways" className="field" rows={4} defaultValue={a?.key_takeaways?.join('\n')} /></div>
        <div><label>Article Text</label><RichEditor name="body_html" initial={a?.body_html ?? ''} /></div>
        <FileField name="pdf_url" label="PDF download (optional)" initial={a?.pdf_url} accept="application/pdf" folder="pdf" />
      </div>

      <div className="panel form">
        <div><label>Topics</label><Check name="topics" vals={TOPICS} sel={a?.topics ?? []} /></div>
        <div><label>Regions</label><Check name="regions" vals={REGIONS} sel={a?.regions ?? []} /></div>
      </div>

      <div className="panel form">
        <h2 style={{ fontSize: 20 }}>Publishing</h2>
        <div className="two">
          <div><label htmlFor="status">Status</label>
            <select id="status" name="status" className="field" defaultValue={a?.status ?? 'draft'}>
              <option value="draft">Draft (not on the website)</option><option value="published">Published (live now)</option><option value="scheduled">Scheduled (goes live at the date below)</option></select></div>
          <DateTimeField name="published_at" label="Publication date and time (your local time)" initial={a?.published_at} />
        </div>
        <label style={{ fontWeight: 400, display: 'inline-flex', gap: 8 }}><input type="checkbox" name="featured" defaultChecked={a?.featured} /> Feature this on the home page (replaces the current featured article)</label>
      </div>

      <div className="sticky-save">
        <button className="btn">Save</button>
        {a?.id && a.status === 'published' && <a className="btn ghost" href={`/publications/${a.slug}`} target="_blank">View on website ↗</a>}
      </div>
    </form>
      {a?.id && <form action={deleteArticle} style={{ marginTop: 30 }}><input type="hidden" name="id" value={a.id} /><ConfirmButton message="Delete this article permanently?">Delete Article</ConfirmButton></form>}
    </>
  );
}
