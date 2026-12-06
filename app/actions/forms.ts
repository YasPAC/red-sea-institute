'use server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase/server';

export type FormState = { ok?: boolean; message?: string };

async function notify(subject: string, text: string) {
  const key = process.env.RESEND_API_KEY, to = process.env.NOTIFY_EMAIL;
  if (!key || !to) return;
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM ?? 'no-reply@theredseainstitute.org', to: [to], subject, text }),
    });
  } catch (e) { console.error('notify failed', e); }
}

const fail = (message = 'Something went wrong. Please check the form and try again.'): FormState => ({ ok: false, message });
const configured = () => !!process.env.SUPABASE_SERVICE_ROLE_KEY && !!process.env.NEXT_PUBLIC_SUPABASE_URL;

export async function subscribe(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get('website')) return { ok: true, message: 'Thank you.' };          // honeypot
  const p = z.object({ email: z.string().email().max(200) }).safeParse({ email: fd.get('email') });
  if (!p.success) return fail('Please enter a valid email address.');
  if (!configured()) return fail('The site is not connected to its database yet.');
  const { error } = await supabaseAdmin().from('subscribers').upsert({ email: p.data.email.toLowerCase() }, { onConflict: 'email' });
  if (error) return fail();
  return { ok: true, message: 'Thank you. You are subscribed.' };
}

export async function submitContact(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get('website')) return { ok: true, message: 'Thank you. Your message has been sent.' };
  const p = z.object({
    name: z.string().trim().min(1).max(200), email: z.string().email().max(200),
    organisation: z.string().trim().max(200).optional(), subject: z.string().trim().max(100).optional(),
    message: z.string().trim().min(1).max(5000),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail();
  if (!configured()) return fail('The site is not connected to its database yet.');
  const { error } = await supabaseAdmin().from('contact_messages').insert(p.data);
  if (error) return fail();
  await notify(`[RSI contact] ${p.data.subject ?? 'Message'} from ${p.data.name}`, `${p.data.name} <${p.data.email}>\n${p.data.organisation ?? ''}\n\n${p.data.message}`);
  return { ok: true, message: 'Thank you. Your message has been sent.' };
}

export async function submitRegistration(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get('website')) return { ok: true, message: 'Thank you.' };
  const p = z.object({
    event_id: z.string().uuid(), first_name: z.string().trim().min(1).max(100), last_name: z.string().trim().min(1).max(100),
    email: z.string().email().max(200), organisation: z.string().trim().max(200).optional(),
    attendance: z.enum(['In person', 'Online']), questions: z.string().trim().max(3000).optional(),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail();
  if (!configured()) return fail('The site is not connected to its database yet.');
  const { error } = await supabaseAdmin().from('registrations').insert(p.data);
  if (error) return fail();
  await notify(`[RSI event] New registration: ${p.data.first_name} ${p.data.last_name}`, `${p.data.email}\n${p.data.organisation ?? ''}\n${p.data.attendance}\n\n${p.data.questions ?? ''}`);
  return { ok: true, message: 'You are registered. A confirmation will be sent to your email address.' };
}
