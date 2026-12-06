import * as Y from 'yjs';
import { Awareness, encodeAwarenessUpdate, applyAwarenessUpdate, removeAwarenessStates } from 'y-protocols/awareness';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabaseBrowser } from '@/lib/supabase/browser';

export const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
export const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export type CollabStatus = 'connecting' | 'live' | 'offline';

/** Keeps one shared article document in step between everyone who has it open (Supabase Realtime, private channel per article). */
export class SupabaseProvider {
  awareness: Awareness;
  status: CollabStatus = 'connecting';
  onStatus: (s: CollabStatus) => void = () => {};
  private channel: RealtimeChannel | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private dirty = false;

  /** Called when another person's comment or suggestion list may have changed. */
  onPing: () => void = () => {};

  constructor(public doc: Y.Doc, public articleId: string, private opts: { topic?: string; table?: string; column?: string; readOnly?: boolean } = {}) {
    this.awareness = new Awareness(doc);
    doc.on('update', this.onDocUpdate);
    this.awareness.on('update', this.onAwareness);
  }

  private set(s: CollabStatus) { this.status = s; this.onStatus(s); }
  send(event: string, payload: Record<string, string>) { if (this.opts.readOnly) return; this.channel?.send({ type: 'broadcast', event, payload }); }

  private onDocUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin === this) return;
    this.send('u', { u: b64(update) });
    this.dirty = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), 3000);
  };

  private onAwareness = ({ added, updated, removed }: { added: number[]; updated: number[]; removed: number[] }, origin: unknown) => {
    if (origin === this) return;
    this.send('a', { a: b64(encodeAwarenessUpdate(this.awareness, [...added, ...updated, ...removed])) });
  };

  async connect() {
    const sb = supabaseBrowser();
    await sb.realtime.setAuth();
    const ch = sb.channel(this.opts.topic ?? `article:${this.articleId}`, { config: { private: true, broadcast: { self: false } } });
    this.channel = ch;
    ch.on('broadcast', { event: 'u' }, ({ payload }) => Y.applyUpdate(this.doc, unb64(payload.u), this))
      .on('broadcast', { event: 'a' }, ({ payload }) => applyAwarenessUpdate(this.awareness, unb64(payload.a), this))
      .on('broadcast', { event: 'c' }, () => this.onPing())
      .on('broadcast', { event: 'hello' }, ({ payload }) => {
        // someone just opened the article: send them whatever they are missing, and who is here
        this.send('u', { u: b64(Y.encodeStateAsUpdate(this.doc, unb64(payload.sv))) });
        this.send('a', { a: b64(encodeAwarenessUpdate(this.awareness, [this.doc.clientID])) });
      })
      .subscribe((st) => {
        if (st === 'SUBSCRIBED') {
          this.set('live');
          this.send('hello', { sv: b64(Y.encodeStateVector(this.doc)) });
          this.send('a', { a: b64(encodeAwarenessUpdate(this.awareness, [this.doc.clientID])) });
        } else if (st === 'CLOSED' || st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') this.set('offline');
      });
  }

  /** Writes the shared document to the database, merging with whatever is already there so nobody's work is overwritten. */
  async save() {
    if (!this.dirty || this.opts.readOnly) return;
    this.dirty = false;
    const sb = supabaseBrowser();
    const table = this.opts.table ?? 'article_docs'; const col = this.opts.column ?? 'article_id';
    const { data } = await sb.from(table).select('state').eq(col, this.articleId).maybeSingle();
    if (data?.state) Y.applyUpdate(this.doc, unb64(data.state), this);
    await sb.from(table).upsert({ [col]: this.articleId, state: b64(Y.encodeStateAsUpdate(this.doc)), updated_at: new Date().toISOString() });
  }

  async destroy() {
    if (this.timer) clearTimeout(this.timer);
    removeAwarenessStates(this.awareness, [this.doc.clientID], 'leave');
    try { await this.save(); } catch {}
    if (this.channel) { supabaseBrowser().removeChannel(this.channel); this.channel = null; }
  }
}
