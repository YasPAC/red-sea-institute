'use server';
import { ensureArticleDocument } from '@/lib/docs/fromArticle';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { slugify, cleanHtml } from '@/lib/util';
import { mux, muxConfigured } from '@/lib/mux';
import { getMe } from '@/lib/roles';
import { supabaseAdmin } from '@/lib/supabase/server';

async function staff() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/admin/login');
  return { sb, user };
}
const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const list = (fd: FormData, k: string) => fd.getAll(k).map(String).filter(Boolean);
const SMALL = new Set(['and', 'or', 'of', 'the', 'in', 'on', 'for', 'to', 'a', 'an', 'at', 'by', 'with', 'vs', 'nor', 'but']);
const cap = (x: string) => x.trim().split(/\s+/).map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
const tags = (fd: FormData, k: string) => [...new Set(list(fd, k).map(cap).filter(Boolean))];
const lines = (fd: FormData, k: string) => s(fd, k).split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
const refresh = () => revalidatePath('/', 'layout');
const back = (path: string, msg: string, kind: 'saved' | 'error' = 'error'): never => redirect(`${path}${path.includes('?') ? '&' : '?'}${kind}=${encodeURIComponent(msg)}`);

// ───────── login ─────────
export async function signIn(fd: FormData) {
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithPassword({ email: s(fd, 'email'), password: s(fd, 'password') });
  if (error) back('/admin/login', 'Incorrect email or password.');
  redirect('/admin');
}
export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect('/admin/login');
}
export async function sendReset(fd: FormData) {
  const sb = await supabaseServer();
  await sb.auth.resetPasswordForEmail(s(fd, 'email'), { redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/admin/account` });
  back('/admin/login', 'If that email has an account, a reset link is on its way.', 'saved');
}
export async function changePassword(fd: FormData) {
  const { sb } = await staff();
  const pw = s(fd, 'password');
  if (pw.length < 10) back('/admin/account', 'Use at least 10 characters.');
  const { error } = await sb.auth.updateUser({ password: pw });
  if (error) back('/admin/account', error.message);
  back('/admin/account', 'Password updated.', 'saved');
}

// ───────── articles ─────────
/** The short text shown in lists and on the home page: the opening of the article, cut at a sentence or word. */
const autoSummary = (html: string) => {
  const t = html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  if (t.length <= 220) return t;
  const cut = t.slice(0, 220); const dot = cut.lastIndexOf('. ');
  return dot > 110 ? cut.slice(0, dot + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…';
};

type GuestIn = { name: string; title: string | null; url: string | null; photo_url: string | null };
function parseGuests(fd: FormData): GuestIn[] {
  try {
    const raw = JSON.parse(String(fd.get('guests') ?? '[]'));
    if (!Array.isArray(raw)) return [];
    return raw.slice(0, 12).map((g: any) => {
      let url = String(g?.url ?? '').trim();
      if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
      try { if (url) new URL(url); } catch { url = ''; }
      return { name: String(g?.name ?? '').trim().slice(0, 120), title: String(g?.title ?? '').trim().slice(0, 160) || null, url: url || null, photo_url: /^https?:\/\//i.test(String(g?.photo_url ?? '')) ? String(g.photo_url) : null };
    }).filter((g) => g.name);
  } catch { return []; }
}

export async function saveArticle(fd: FormData) {
  const { sb, user, isEditor } = await getMe();
  const id = s(fd, 'id');
  const base = id ? `/admin/articles/${id}` : '/admin/articles/new';
  const title = s(fd, 'title');
  if (!title) back(base, 'Please add a title.');
  const intent = s(fd, 'intent') || 'save';

  let current: { status: string; created_by: string | null; summary: string | null } | null = null;
  if (id) { const { data } = await sb.from('articles').select('status,created_by,summary').eq('id', id).maybeSingle(); current = data; }

  let status: string; let published_at: string | null = s(fd, 'published_at') || null; let featured = fd.get('featured') === 'on';
  let review_note: string | null | undefined; let submitted_at: string | null | undefined;
  if (!isEditor) {
    // contributors can only keep a draft or submit it for review
    if (current && !['draft', 'changes_requested'].includes(current.status)) back(base, 'This article is with the editor and cannot be changed right now.');
    status = intent === 'submit' ? 'in_review' : current?.status === 'changes_requested' ? 'changes_requested' : 'draft';
    published_at = null; featured = false;
    if (status === 'in_review') { submitted_at = new Date().toISOString(); review_note = null; }
  } else if (intent === 'approve') {
    status = published_at && new Date(published_at) > new Date() ? 'scheduled' : 'published';
    if (status === 'published') published_at = published_at && new Date(published_at) <= new Date() ? published_at : new Date().toISOString();
    review_note = null;
  } else if (intent === 'sendback') {
    review_note = s(fd, 'review_note');
    if (!review_note) back(base, 'Please write a short note so the author knows what to change.');
    status = 'changes_requested';
  } else {
    status = s(fd, 'status') || 'draft';
    if (!['draft', 'in_review', 'changes_requested', 'scheduled', 'published'].includes(status)) status = 'draft';
    if (status === 'published' && !published_at) published_at = new Date().toISOString();
    // a publication date in the future means "go live then": say so instead of calling it published while it is hidden
    if (status === 'published' && published_at && new Date(published_at) > new Date()) status = 'scheduled';
    if (status === 'scheduled' && (!published_at || new Date(published_at) <= new Date())) back(base, 'Pick a future date and time to schedule this article.');
  }

  if (intent === 'submit' || intent === 'approve' || (intent === 'save' && ['scheduled', 'published'].includes(status))) {
    const need: string[] = [];
    if (isEditor && !s(fd, 'published_at')) need.push('Publication date and time');
    if (!s(fd, 'type')) need.push('Type');
    if (!s(fd, 'programme')) need.push('Research Programme');
    if (!list(fd, 'authors').length && !parseGuests(fd).length) need.push('an Author');
    if (!s(fd, 'hero_image_url')) need.push('Main Image');
    if (!s(fd, 'hero_caption')) need.push('Image Caption and Credit');
    if (!lines(fd, 'key_takeaways').length) need.push('Key Takeaways');
    if (tags(fd, 'topics').length < 2) need.push('at least two Topics');
    if (tags(fd, 'regions').length < 1) need.push('at least one Region');
    if (need.length) back(base, 'Before this can be submitted or published, please add: ' + need.join(', ') + '. You can save it as a draft meanwhile.');
  }

  const row: Record<string, unknown> = {
    title, slug: slugify(s(fd, 'slug') || title), summary: fd.has('summary') ? s(fd, 'summary') || null : current?.summary || autoSummary(s(fd, 'body_html')), type: s(fd, 'type') || 'Commentary',
    section: s(fd, 'section') || null, programme: s(fd, 'programme') || null, topics: tags(fd, 'topics'), regions: tags(fd, 'regions'),
    body_html: cleanHtml(s(fd, 'body_html')), key_takeaways: lines(fd, 'key_takeaways'),
    hero_image_url: s(fd, 'hero_image_url') || null, hero_caption: s(fd, 'hero_caption') || null, pdf_url: s(fd, 'pdf_url') || null,
    featured, status, published_at,
  };
  if (review_note !== undefined) row.review_note = review_note;
  if (submitted_at !== undefined) row.submitted_at = submitted_at;
  let articleId = id;
  if (id) {
    const { error } = await sb.from('articles').update(row).eq('id', id);
    if (error) back(base, error.message.includes('duplicate') ? 'That web address (slug) is already used by another article.' : error.message);
  } else {
    const { data, error } = await sb.from('articles').insert({ ...row, created_by: user.id }).select('id').single();
    if (error) back(base, error.message.includes('duplicate') ? 'That web address (slug) is already used by another article.' : error.message);
    articleId = data!.id;
  }
  if (featured && isEditor) await sb.from('articles').update({ featured: false }).neq('id', articleId);
  await sb.from('article_authors').delete().eq('article_id', articleId);
  const authors = [...new Set(list(fd, 'authors'))];
  if (authors.length) await sb.from('article_authors').insert(authors.map((expert_id, position) => ({ article_id: articleId, expert_id, position })));
  const guests = parseGuests(fd);
  await sb.from('article_guest_authors').delete().eq('article_id', articleId);
  if (guests.length) await sb.from('article_guest_authors').insert(guests.map((g, position) => ({ ...g, article_id: articleId, position: 100 + position })));
  refresh();
  const msg = status === 'published' ? 'Published and live on the website.' : status === 'scheduled' ? 'Saved. It will go live automatically at the scheduled time.'
    : status === 'in_review' ? 'Submitted. Your editor will take it from here.' : status === 'changes_requested' && intent === 'sendback' ? 'Sent back to the author with your note.' : 'Saved.';
  if (!isEditor && status === 'in_review') back(`/admin/articles/${articleId}`, msg, 'saved');
  if (intent === 'sendback') {
    const docId = await ensureArticleDocument(sb, user.id, articleId, review_note ?? undefined);
    if (docId) redirect(`/admin/documents/${docId}`);
    redirect(`/admin/articles?saved=${encodeURIComponent(msg)}`);
  }
  back(`/admin/articles/${articleId}`, msg, 'saved');
}

export async function addCollaborator(fd: FormData) {
  const { sb, user } = await getMe();
  const article_id = s(fd, 'article_id'); const user_id = s(fd, 'user_id');
  if (user_id) await sb.from('article_collaborators').upsert({ article_id, user_id, added_by: user.id });
  revalidatePath(`/admin/articles/${article_id}`);
}
export async function removeCollaborator(fd: FormData) {
  const { sb } = await getMe();
  const article_id = s(fd, 'article_id');
  await sb.from('article_collaborators').delete().eq('article_id', article_id).eq('user_id', s(fd, 'user_id'));
  revalidatePath(`/admin/articles/${article_id}`);
}
export async function deleteArticle(fd: FormData) {
  const { sb } = await staff();
  await sb.from('articles').delete().eq('id', s(fd, 'id'));
  refresh(); redirect('/admin/articles');
}

// ───────── experts ─────────
export async function saveExpert(fd: FormData) {
  const { sb } = await staff();
  const id = s(fd, 'id');
  const base = id ? `/admin/experts/${id}` : '/admin/experts/new';
  const name = s(fd, 'name');
  if (!name) back(base, 'Please add a name.');
  const row = {
    name, slug: slugify(s(fd, 'slug') || name), title: s(fd, 'title') || null, role_group: s(fd, 'role_group') || null,
    photo_url: s(fd, 'photo_url') || null, bio_html: cleanHtml(s(fd, 'bio_html')),
    expertise: tags(fd, 'expertise'), regions: tags(fd, 'regions'),
    languages: s(fd, 'languages').split(',').map((x) => x.trim()).filter(Boolean), education: lines(fd, 'education'),
    media_contact_name: s(fd, 'media_contact_name') || null, media_contact_email: s(fd, 'media_contact_email') || null,
    linkedin_url: s(fd, 'linkedin_url') || null, x_url: s(fd, 'x_url') || null,
    sort_order: Number(s(fd, 'sort_order')) || 100, published: fd.get('published') === 'on',
  };
  let eid = id;
  if (id) { const { error } = await sb.from('experts').update(row).eq('id', id); if (error) back(base, error.message); }
  else { const { data, error } = await sb.from('experts').insert(row).select('id').single(); if (error) back(base, error.message.includes('duplicate') ? 'That web address (slug) is already used.' : error.message); eid = data!.id; }
  refresh(); back(`/admin/experts/${eid}`, 'Saved.', 'saved');
}
export async function deleteExpert(fd: FormData) {
  const { sb } = await staff();
  await sb.from('experts').delete().eq('id', s(fd, 'id'));
  refresh(); redirect('/admin/experts');
}

// ───────── events ─────────
/** Events can be changed until an hour after they end. The main admin can always change them. */
async function eventLocked(sb: any, id: string): Promise<boolean> {
  if (!id) return false;
  const { data: { user } } = await sb.auth.getUser();
  const { data: me } = await sb.from('profiles').select('role').eq('id', user?.id ?? '').maybeSingle();
  if (me?.role === 'admin') return false;
  const { data: e } = await sb.from('events').select('starts_at,ends_at').eq('id', id).maybeSingle();
  return !!e && new Date(e.ends_at ?? e.starts_at).getTime() + 3600e3 < Date.now();
}

export async function saveEvent(fd: FormData) {
  const { sb } = await staff();
  const id = s(fd, 'id');
  const base = id ? `/admin/events/${id}` : '/admin/events/new';
  if (await eventLocked(sb, id)) back(base, 'This event has ended and can no longer be changed.');
  const title = s(fd, 'title');
  if (!title || !s(fd, 'starts_at')) back(base, 'Please add a title and a start time.');
  const row = {
    title, slug: slugify(s(fd, 'slug') || title), type: s(fd, 'type') || 'Conference', summary: s(fd, 'summary') || null,
    body_html: cleanHtml(s(fd, 'body_html')) || null, starts_at: s(fd, 'starts_at'), ends_at: s(fd, 'ends_at') || null,
    timezone: s(fd, 'timezone') || 'Africa/Djibouti', location: s(fd, 'location') || null, format: s(fd, 'format') || 'In person',
    image_url: s(fd, 'image_url') || null, registration_open: fd.get('registration_open') === 'on', status: s(fd, 'status') === 'published' ? 'published' : 'draft',
  };
  let eid = id;
  if (id) { const { error } = await sb.from('events').update(row).eq('id', id); if (error) back(base, error.message); }
  else { const { data, error } = await sb.from('events').insert(row).select('id').single(); if (error) back(base, error.message.includes('duplicate') ? 'That web address (slug) is already used.' : error.message); eid = data!.id; }
  await sb.from('event_speakers').delete().eq('event_id', eid);
  let parsed: any[] = [];
  try { parsed = JSON.parse(s(fd, 'speakers_json') || '[]'); } catch {}
  const sp = (Array.isArray(parsed) ? parsed : []).filter((x) => x && String(x.name ?? '').trim()).slice(0, 10).map((x, position) => ({
    event_id: eid, expert_id: x.expert_id || null, name: String(x.name).trim(), title: x.title ? String(x.title).trim() : null,
    photo_url: x.expert_id ? null : x.photo_url || null, position,
  }));
  if (sp.length) await sb.from('event_speakers').insert(sp);
  refresh(); back(`/admin/events/${eid}`, 'Saved.', 'saved');
}
export async function deleteEvent(fd: FormData) {
  const { sb } = await staff();
  if (await eventLocked(sb, s(fd, 'id'))) back(`/admin/events/${s(fd, 'id')}`, 'This event has ended and can no longer be removed.');
  await sb.from('events').delete().eq('id', s(fd, 'id'));
  refresh(); redirect('/admin/events');
}

// ───────── videos (Take Five) ─────────
export async function createVideo(fd: FormData) {
  const { sb } = await staff();
  const title = s(fd, 'title');
  if (!title) back('/admin/videos/new', 'Please add a title.');
  if (!muxConfigured()) back('/admin/videos/new', 'Video hosting (Mux) is not connected yet. Add the Mux keys in Vercel, see the README.');
  const origin = process.env.NEXT_PUBLIC_SITE_URL || '*';
  const upload = await mux().video.uploads.create({ cors_origin: origin === 'http://localhost:3000' ? '*' : origin, new_asset_settings: { playback_policy: ['public'] } });
  const { data, error } = await sb.from('videos').insert({
    title, summary: s(fd, 'summary') || null, expert_id: s(fd, 'expert_id') || null, mux_upload_id: upload.id, mux_status: 'waiting',
  }).select('id').single();
  if (error) back('/admin/videos/new', error.message);
  redirect(`/admin/videos/${data!.id}/upload?u=${encodeURIComponent(upload.url)}`);
}
export async function saveVideo(fd: FormData) {
  const { sb } = await staff();
  const id = s(fd, 'id');
  const status = s(fd, 'status') === 'published' ? 'published' : 'draft';
  let published_at = s(fd, 'published_at') || null;
  if (status === 'published' && !published_at) published_at = new Date().toISOString();
  const { error } = await sb.from('videos').update({
    title: s(fd, 'title'), summary: s(fd, 'summary') || null, expert_id: s(fd, 'expert_id') || null, status, published_at, featured: fd.get('featured') === 'on',
  }).eq('id', id);
  if (error) back(`/admin/videos/${id}`, error.message);
  refresh(); back(`/admin/videos/${id}`, 'Saved.', 'saved');
}
export async function deleteVideo(fd: FormData) {
  const { sb } = await staff();
  const id = s(fd, 'id');
  const { data } = await sb.from('videos').select('mux_asset_id').eq('id', id).single();
  if (data?.mux_asset_id && muxConfigured()) { try { await mux().video.assets.delete(data.mux_asset_id); } catch {} }
  await sb.from('videos').delete().eq('id', id);
  refresh(); redirect('/admin/videos');
}

// ───────── inbox ─────────
export async function toggleHandled(fd: FormData) {
  const { sb } = await staff();
  await sb.from('contact_messages').update({ handled: fd.get('handled') === 'true' }).eq('id', s(fd, 'id'));
  revalidatePath('/admin/messages');
}

export async function deleteMessage(fd: FormData) {
  const { sb } = await staff();
  await sb.from('contact_messages').delete().eq('id', s(fd, 'id'));
  revalidatePath('/admin/messages');
}

// ───────── team ─────────
export async function setRole(fd: FormData) {
  const { sb, role } = await getMe();
  if (role !== 'admin') back('/admin/team', 'Only an admin can change roles.');
  const r = s(fd, 'role');
  await sb.from('profiles').update({ role: ['admin', 'editor', 'program_admin', 'super_program_admin'].includes(r) ? r : 'contributor' }).eq('id', s(fd, 'id'));
  revalidatePath('/admin/team');
}
export async function createAccount(fd: FormData) {
  const { role } = await getMe();
  if (role !== 'admin') back('/admin/team', 'Only an admin can add people.');
  const email = s(fd, 'email').toLowerCase(); const password = s(fd, 'password'); const name = s(fd, 'full_name');
  let newRole = s(fd, 'role');
  if (role === 'editor') newRole = 'contributor';
  if (!['admin', 'editor', 'contributor', 'program_admin', 'super_program_admin'].includes(newRole)) newRole = 'contributor';
  if (!/^\S+@\S+\.\S+$/.test(email)) back('/admin/team', 'Please enter a valid email address.');
  if (password.length < 10) back('/admin/team', 'The temporary password needs at least 10 characters.');
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) back('/admin/team', 'The service key is missing in the website settings.');
  const adm = supabaseAdmin();
  const { data, error } = await adm.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
  if (error || !data.user) back('/admin/team', error?.message.includes('already') ? 'That email already has an account.' : error?.message ?? 'Could not create the account.');
  await adm.from('profiles').update({ role: newRole, full_name: name || null }).eq('id', data!.user!.id);
  back('/admin/team', `Account created for ${email}. Send them the address of this admin and their temporary password, and ask them to change it under My Account.`, 'saved');
}
export async function deleteAccount(fd: FormData) {
  const { user, role } = await getMe();
  const id = s(fd, 'id');
  if (role !== 'admin') back('/admin/team', 'Only an admin can remove accounts.');
  if (id === user.id) back('/admin/team', 'You cannot remove your own account.');
  await supabaseAdmin().auth.admin.deleteUser(id);
  back('/admin/team', 'Account removed.', 'saved');
}
