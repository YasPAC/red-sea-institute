import { saveArticle, deleteArticle } from '@/app/admin/actions';
import { articleToDocument } from '@/app/admin/doc-actions';
import GuestAuthors, { type Guest } from './GuestAuthors';
import RichEditor, { type CollabConfig } from './RichEditor';
import FileField from './FileField';
import DateTimeField from './DateTimeField';
import ConfirmButton from './Confirm';
import FormRules from './FormRules';
import SaveButton from './SaveButton';
import { ARTICLE_TYPES, REGIONS, TOPICS } from '@/lib/util';
import { PROGRAMMES } from '@/lib/programmes';
import type { Article } from '@/lib/types';

export default function ArticleForm({ a, experts, authorIds = [], guests = [], isEditor = true, readOnly = false, collab, notice }: { a?: Partial<Article> & { id?: string; review_note?: string | null }; experts: { id: string; name: string }[]; authorIds?: string[]; guests?: Guest[]; isEditor?: boolean; readOnly?: boolean; collab?: CollabConfig; notice?: { kind: 'ok' | 'err'; text: string } }) {
  const Check = ({ name, vals, sel }: { name: string; vals: string[]; sel: string[] }) => (
    <div className="checks">{vals.map((v) => <label key={v}><input type="checkbox" name={name} value={v} defaultChecked={sel.includes(v)} />{v}</label>)}</div>);
  const R = () => <span className="req" aria-hidden> *</span>;
  return (
    <>
    {a?.status === 'changes_requested' && a.review_note && (
      <div className="review-banner warn"><h3>Changes Requested</h3><p style={{ whiteSpace: 'pre-wrap' }}>{a.review_note}</p></div>)}
    {a?.status === 'in_review' && (
      <div className="review-banner"><h3>Submitted</h3><p>{isEditor ? 'This article is waiting for your decision. Use Approve and Publish or Send Back at the bottom.' : 'Your editor has this article. You will see their decision here.'}</p></div>)}
    <form action={saveArticle} className="form">
      {a?.id && <input type="hidden" name="id" value={a.id} />}
      <FormRules />
      <fieldset disabled={readOnly} style={{ border: 0, padding: 0, margin: 0, minWidth: 0, display: 'grid', gap: 18 }}>
      <div className="panel form">
        <div><label htmlFor="title">Title<R /></label><input id="title" name="title" className="field" defaultValue={a?.title} required style={{ fontSize: 22 }} /></div>
        <div className="two">
          <div><label htmlFor="type">Type<R /></label><select id="type" name="type" className="field" defaultValue={a?.type ?? 'Commentary'}>{ARTICLE_TYPES.map((t) => <option key={t} value={t}>{t.toUpperCase()}</option>)}</select></div>
          <div><label htmlFor="programme">Research Programme<R /></label><select id="programme" name="programme" className="field" defaultValue={a?.programme ?? ''}><option value="">Choose a programme…</option>{PROGRAMMES.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}</select></div>
        </div>
        <div className="two">
          <div><label htmlFor="section">Series Label (optional, e.g. Red Sea Briefing)</label><input id="section" name="section" className="field" defaultValue={a?.section ?? ''} /></div>
          <div><label htmlFor="slug">Web Address (leave empty to create from the title)</label><input id="slug" name="slug" className="field" defaultValue={a?.slug ?? ''} /></div>
        </div>
      </div>

      <div className="panel form">
        <h2 style={{ fontSize: 20 }}>Authors</h2>
        <div className="two">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i}><label htmlFor={`a${i}`}>Author {i + 1}{i === 0 && <R />}</label><select id={`a${i}`} name="authors" className="field" defaultValue={authorIds[i] ?? ''}><option value="">None</option>{experts.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>))}</div>
        <p className="hint">Choose authors from Experts and Staff. For someone from outside the Institute, add a visiting contributor below. They are not added to Experts and Staff.</p>
        <GuestAuthors initial={guests} />
      </div>

      <div className="panel form">
        <FileField name="hero_image_url" label="Main Image *" initial={a?.hero_image_url} folder="articles" />
        <div><label htmlFor="hero_caption">Image Caption and Credit<R /></label><input id="hero_caption" name="hero_caption" className="field" defaultValue={a?.hero_caption ?? ''} /></div>
        <div><label htmlFor="key_takeaways">Key Takeaways (one per line)<R /></label><textarea id="key_takeaways" name="key_takeaways" className="field" rows={4} defaultValue={a?.key_takeaways?.join('\n')} /></div>
        <div><label>Article Text</label><RichEditor name="body_html" initial={a?.body_html ?? ''} readOnly={readOnly} collab={collab} /></div>
        <FileField name="pdf_url" label="PDF Download (optional)" initial={a?.pdf_url} accept="application/pdf" folder="pdf" />
      </div>

      <div className="panel form">
        <div><label>Topics (choose at least two)<R /></label><Check name="topics" vals={TOPICS} sel={a?.topics ?? []} /></div>
        <div><label>Regions (choose at least one)<R /></label><Check name="regions" vals={REGIONS} sel={a?.regions ?? []} /></div>
      </div>

      {isEditor ? (
      <div className="panel form">
        <h2 style={{ fontSize: 20 }}>Publishing</h2>
        <div className="two">
          <div><label htmlFor="status">Status</label>
            <select id="status" name="status" className="field" defaultValue={a?.status ?? 'draft'}>
              <option value="draft">Draft (not on the website)</option><option value="published">Published (live now)</option><option value="scheduled">Scheduled (goes live at the date below)</option>
              {a?.status === 'in_review' && <option value="in_review">Submitted (waiting for approval)</option>}
              {a?.status === 'changes_requested' && <option value="changes_requested">Changes Requested (with the author)</option>}</select></div>
          <DateTimeField name="published_at" label="Publication date and time (your local time) *" initial={a?.published_at} />
        </div>
        <label className="feature-box"><input type="checkbox" name="featured" defaultChecked={a?.featured} /><span>Feature this on the home page <em>(replaces the current featured article)</em></span></label>
        {a?.status === 'in_review' && (
          <div><label htmlFor="review_note">Note to the Author (needed only if you send it back)</label><textarea id="review_note" name="review_note" className="field" rows={3} placeholder="What should be changed?" /></div>)}
      </div>
      ) : (
      <div className="panel form">
        <h2 style={{ fontSize: 20 }}>Publishing</h2>
        <p className="muted">Save a draft as often as you like and press Submit when it is ready. Your editor approves it before it goes on the website.</p>
      </div>
      )}
      </fieldset>

      <div className="sticky-save">
        {notice && <div className={`bar-note ${notice.kind}`} role={notice.kind === 'err' ? 'alert' : 'status'}>{notice.text}</div>}
        {isEditor && a?.status === 'in_review' ? (<>
          <button className="btn orange" name="intent" value="approve">Approve and Publish</button>
          <button className="btn ghost" name="intent" value="sendback">Send Back</button>
          <button className="btn ghost" name="intent" value="save">Save</button>
        </>) : isEditor ? (
          <SaveButton />
        ) : readOnly ? (
          <span className="muted">Submitted. It is with your editor.</span>
        ) : (<>
          <button className="btn ghost" name="intent" value="save">Save Draft</button>
          <button className="btn orange" name="intent" value="submit">Submit</button>
        </>)}
        {isEditor && a?.id && <button className="btn ghost" formAction={articleToDocument} formNoValidate title="Opens this article as a shared Word Document with the writer">Edit as Word Document</button>}
        {a?.id && a.status === 'published' && <a className="btn ghost" href={`/publications/${a.slug}`} target="_blank">View on website ↗</a>}
      </div>
    </form>
      {a?.id && !readOnly && <form action={deleteArticle} style={{ marginTop: 30 }}><input type="hidden" name="id" value={a.id} /><ConfirmButton message="Delete this article permanently?">Delete Article</ConfirmButton></form>}
    </>
  );
}
