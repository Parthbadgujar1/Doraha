import * as L from './lib.js';
import { req } from './team.js';
import { flush } from './modules.js';
export const today = () => new Date().toLocaleDateString('en-CA');
export const late = (p) => (p.tasks || []).filter((t) => !t.done && t.due && t.due < today());
export function history(S, { el, btn, replace }) {
  const box = el('div', {}, 'Loading versions.');
  flush(S.id)
    .then((saved) => {
      if (!saved) throw Error('Save the project to see its version history.');
      return req(`/api/projects/${S.id}/history`);
    })
    .then((list) => {
      const now = L.brief(S).split('\n');
      box.replaceChildren(
        ...(list.length
          ? list.map((h) => {
              const old = JSON.parse(h.data),
                was = L.brief(old).split('\n');
              const diff = [
                ...was.filter((l) => !now.includes(l)).map((l) => 'Then: ' + l),
                ...now.filter((l) => !was.includes(l)).map((l) => 'Now: ' + l),
              ];
              return el(
                'details',
                { className: 'row' },
                el('summary', { textContent: `${new Date(h.at).toLocaleString()}, replaced by ${h.name}` }),
                el('pre', { textContent: diff.join('\n') || 'The brief text is the same.' }),
                btn('Restore this version', () => replace(old), true),
              );
            })
          : ['No earlier versions yet.']),
      );
    })
    .catch((e) => {
      box.textContent = e.message;
    });
  return [box];
}
let cache = { id: null, list: [] },
  boxes = [];
const paint = () => boxes.forEach((b) => b());
export async function reload(id = cache.id) {
  if (!id) return;
  try {
    const j = await req(`/api/projects/${id}/comments`);
    cache = { id, list: j.comments };
    paint();
  } catch {}
}
export function reset(id) {
  boxes = [];
  if (cache.id !== id) cache = { id, list: [] };
  setTimeout(() => reload(id), 700);
}
export function discuss(S, d, { el, btn, msg }) {
  const sum = el('summary'),
    thread = el('div'),
    text = el('input', { placeholder: 'Comment on this decision' });
  boxes.push(() => {
    const c = cache.list.filter((x) => x.decision === d.id);
    sum.textContent = `Discuss (${c.length})`;
    thread.replaceChildren(...c.map((x) => el('p', { textContent: `${x.name}: ${x.text}` })));
  });
  paint();
  return el(
    'details',
    {},
    sum,
    thread,
    text,
    btn(
      'Post',
      async () => {
        try {
          await req(`/api/projects/${S.id}/comments`, { text: text.value, decision: d.id });
          text.value = '';
          await reload(S.id);
        } catch (e) {
          msg(e.message);
        }
      },
      true,
    ),
  );
}
