import { Extension } from '@tiptap/core';
import type { Editor } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export type Fix = { kind: number; replace: string };
export type GramInfo = { message: string; kind: string; text: string; fixes: Fix[] };
export type GramPick = { from: number; to: number; info: GramInfo; x: number; y: number };

export const gramKey = new PluginKey<DecorationSet>('grammar');
// Harper also offers style and readability opinions; only real mistakes are shown.
const SKIP = new Set(['Readability', 'Style', 'Enhancement', 'Miscellaneous', 'Formatting', 'Regionalism']);
const IGNORE_KEY = 'rsi-grammar-ignore';

const ignored = (): string[] => { try { return JSON.parse(localStorage.getItem(IGNORE_KEY) ?? '[]'); } catch { return []; } };
export const ignoreText = (editor: Editor, text: string) => {
  try { localStorage.setItem(IGNORE_KEY, JSON.stringify([...new Set([...ignored(), text.toLowerCase()])])); } catch {}
  editor.storage.grammar.clear?.(); editor.storage.grammar.refresh?.();
};
export const toggleGrammar = (editor: Editor) => {
  editor.storage.grammar.enabled = !editor.storage.grammar.enabled;
  try { localStorage.setItem('rsi-grammar-on', editor.storage.grammar.enabled ? '1' : '0'); } catch {}
  editor.storage.grammar.refresh?.();
  editor.view.dispatch(editor.state.tr.setMeta(gramKey, { set: DecorationSet.empty }).setMeta('addToHistory', false));
};

let linterP: Promise<any> | null = null;
/** Harper runs entirely inside the browser: the text never leaves the writer's computer. Loaded on first use. */
const getLinter = () => (linterP ??= (async () => {
  const [{ LocalLinter, Dialect }, { binary }] = await Promise.all([import('harper.js'), import('harper.js/binary')]);
  const l = new LocalLinter({ binary, dialect: Dialect.British });
  await l.setup();
  return l;
})());

export const GrammarCheck = Extension.create<{ onPick?: (p: GramPick) => void }>({
  name: 'grammar',
  addOptions() { return { onPick: undefined }; },
  addStorage() { return { enabled: true, count: 0, status: 'idle', clear: undefined as undefined | (() => void), refresh: undefined as undefined | (() => void) }; },
  addProseMirrorPlugins() {
    const ext = this;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cache = new Map<string, GramInfo[]>();
    try { if (localStorage.getItem('rsi-grammar-on') === '0') ext.storage.enabled = false; } catch {}
    ext.storage.clear = () => cache.clear();

    return [new Plugin<DecorationSet>({
      key: gramKey,
      state: {
        init: () => DecorationSet.empty,
        apply(tr, set) { const m = tr.getMeta(gramKey); return m ? m.set : set.map(tr.mapping, tr.doc); },
      },
      props: {
        decorations: (state) => (ext.storage.enabled ? gramKey.getState(state) : DecorationSet.empty),
        handleClick(view, pos) {
          const f = gramKey.getState(view.state)?.find(pos, pos)[0];
          if (!f || !ext.options.onPick) return false;
          const c = view.coordsAtPos(f.from);
          ext.options.onPick({ from: f.from, to: f.to, info: (f as any).type.spec.info, x: c.left, y: c.bottom });
          return false;
        },
      },
      view(view) {
        let running = false, again = false;
        const run = async () => {
          if (!ext.storage.enabled) return;
          if (running) { again = true; return; }
          running = true;
          try {
            if (ext.storage.status === 'idle') { ext.storage.status = 'loading'; }
            const linter = await getLinter(); ext.storage.status = 'ready';
            const snap = view.state.doc;
            const blocks: { pos: number; text: string }[] = [];
            snap.descendants((node, pos) => {
              if (!node.isTextblock) return true;
              const text = node.textBetween(0, node.content.size, undefined, '￼');
              if (text.trim().length > 2) blocks.push({ pos, text });
              return false;
            });
            const skip = new Set(ignored());
            const decos: Decoration[] = [];
            for (const b of blocks) {
              let infos = cache.get(b.text);
              if (!infos) {
                const lints = await linter.lint(b.text, { language: 'plaintext' });
                infos = [];
                for (const l of lints) {
                  const sp = l.span(); const kind = l.lint_kind();
                  if (!SKIP.has(kind)) infos.push({ message: l.message(), kind, text: b.text.slice(sp.start, sp.end), fixes: l.suggestions().slice(0, 4).map((s: any) => ({ kind: Number(s.kind()), replace: s.get_replacement_text() })), ...{ start: sp.start, end: sp.end } } as any);
                  l.free?.();
                }
                if (cache.size > 800) cache.clear();
                cache.set(b.text, infos);
              }
              for (const i of infos as any[]) {
                if (skip.has(String(i.text).toLowerCase())) continue;
                const cls = i.kind === 'Spelling' || i.kind === 'Typo' ? 'gram-spell' : 'gram-grammar';
                decos.push(Decoration.inline(b.pos + 1 + i.start, b.pos + 1 + i.end, { class: `gram ${cls}` }, { info: i }));
              }
            }
            if (view.state.doc.eq(snap)) {
              ext.storage.count = decos.length;
              view.dispatch(view.state.tr.setMeta(gramKey, { set: DecorationSet.create(snap, decos) }).setMeta('addToHistory', false));
            }
          } catch { ext.storage.status = 'error'; }
          running = false;
          if (again) { again = false; schedule(); }
        };
        const schedule = () => { clearTimeout(timer); timer = setTimeout(run, 900); };
        ext.storage.refresh = schedule;
        // wait a moment after the editor opens so the page itself loads first
        timer = setTimeout(run, 2500);
        return { update(v, prev) { if (!v.state.doc.eq(prev.doc)) schedule(); }, destroy() { clearTimeout(timer); } };
      },
    })];
  },
});
