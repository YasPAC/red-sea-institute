'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { slugify, cleanHtml } from '@/lib/util';
import { mux, muxConfigured } from '@/lib/mux';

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
export async function saveArticle(fd: FormData) {
  const { sb, user } = await staff();
  const id = s(fd, 'id');
  const base = id ? `/admin/articles/${id}` : '/admin/articles/new';
  const title = s(fd, 'title');
  if (!title) back(base, 'Please add a title.');
  const status = s(fd, 'status') as 'draft' | 'scheduled' | 'published';
  let published_at: string | null = s(fd, 'published_at') || null;
  if (status === 'published' && !published_at) published_at = new Date().toISOString();
  if (status === 'scheduled' && (!published_at || new Date(published_at) <= new Date())) back(base, 'Pick a future date and time to schedule this article.');

  const row = {
    title, slug: slugify(s(fd, 'slug') || title), summary: s(fd, 'summary') || null, type: s(fd, 'type') || 'Commentary',
    section: s(fd, 'section') || null, programme: s(fd, 'programme') || null, topics: tags(fd, 'topics'), regions: tags(fd, 'regions'),
    body_html: cleanHtml(s(fd, 'body_html')), key_takeaways: lines(fd, 'key_takeaways'),
    hero_image_url: s(fd, 'hero_image_url') || null, hero_caption: s(fd, 'hero_caption') || null, pdf_url: s(fd, 'pdf_url') || null,
    featured: fd.get('featured') === 'on', status, published_at,
  };
  let articleId = id;
  if (id) {
    const { error } = await sb.from('articles').update(row).eq('id', id);
    if (error) back(base, error.message.includes('duplicate') ? 'That web address (slug) is already used by another article.' : error.message);
  } else {
    const { data, error } = await sb.from('articles').insert({ ...row, created_by: user.id }).select('id').single();
    if (error) back(base, error.message.includes('duplicate') ? 'That web address (slug) is already used by another article.' : error.message);
    articleId = data!.id;
  }
  if (row.featured) await sb.from('articles').update({ featured: false }).neq('id', articleId);
  await sb.from('article_authors').delete().eq('article_id', articleId);
  const authors = [...new Set(list(fd, 'authors'))];
  if (authors.length) await sb.from('article_authors').insert(authors.map((expert_id, position) => ({ article_id: articleId, expert_id, position })));
  refresh();
  back(`/admin/articles/${articleId}`, status === 'published' ? 'Saved and live on the website.' : status === 'scheduled' ? 'Saved. It will go live automatically at the scheduled time.' : 'Draft saved.', 'saved');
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
export async function saveEvent(fd: FormData) {
  const { sb } = await staff();
  const id = s(fd, 'id');
  const base = id ? `/admin/events/${id}` : '/admin/events/new';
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
  const sp = (Array.isArray(parsed) ? parsed : []).filter((x) => x && String(x.name ?? '').trim()).map((x, position) => ({
    event_id: eid, expert_id: x.expert_id || null, name: String(x.name).trim(), title: x.title ? String(x.title).trim() : null,
    photo_url: x.expert_id ? null : x.photo_url || null, position,
  }));
  if (sp.length) await sb.from('event_speakers').insert(sp);
  refresh(); back(`/admin/events/${eid}`, 'Saved.', 'saved');
}
export async function deleteEvent(fd: FormData) {
  const { sb } = await staff();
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
  const { sb } = await staff();
  await sb.from('profiles').update({ role: s(fd, 'role') === 'admin' ? 'admin' : 'editor' }).eq('id', s(fd, 'id'));
  revalidatePath('/admin/team');
}
