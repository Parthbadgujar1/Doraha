import * as L from './lib.js';
import * as M from './modules.js';
import { req, me } from './team.js';
import { late, today } from './extras.js';
export const STAGES = ['New', 'Waiting on client', 'Agreed', 'In progress', 'Done'];
export function ring(p, el) {
  const n = L.quality(p.decisions);
  return el(
    'span',
    { className: 'ring', style: '--p:' + n, title: n + '% decided' },
    el('b', { textContent: n + '%' }),
  );
}
export function stageSelect(p, el, change) {
  const s = el(
    'select',
    {
      onchange: (e) => {
        p.stage = e.target.value;
        change();
      },
    },
    ...STAGES.map((x) => el('option', { textContent: x })),
  );
  s.value = p.stage || 'New';
  s.setAttribute('aria-label', 'Stage');
  return s;
}
export function board(el, btn, open, redraw) {
  const find = el('input', { placeholder: 'Search projects or owners' }),
    cols = el('div', { className: 'board' });
  find.setAttribute('aria-label', 'Search projects');
  const draw = () =>
    cols.replaceChildren(
      ...STAGES.map((stage) => {
        const list = M.projects().filter(
          (p) =>
            (p.stage || 'New') === stage &&
            ((p.name || '') + ' ' + p.text + ' ' + (p.owner || ''))
              .toLowerCase()
              .includes(find.value.toLowerCase()),
        );
        return el(
          'section',
          { className: 'col' },
          el('h3', { textContent: stage + ' · ' + list.length }),
          ...list.map((p) =>
            el(
              'div',
              { className: 'row card' },
              ring(p, el),
              btn(L.titleFor(p), () => open(p), true),
              el('small', { textContent: p.owner ? 'Owner: ' + p.owner : 'No owner yet' }),
              late(p).length
                ? el('b', { className: 'warn', textContent: late(p).length + ' late task(s)' })
                : '',
              stageSelect(p, el, () => {
                M.keep(p);
                redraw();
              }),
              btn(
                'Delete',
                async () => {
                  if (confirm('Delete this project for the whole team?')) {
                    await M.remove(p.id);
                    redraw();
                  }
                },
                true,
              ),
            ),
          ),
        );
      }),
    );
  find.oninput = draw;
  draw();
  const due = M.projects().flatMap((p) =>
    (p.tasks || [])
      .filter((t) => !t.done && t.due && t.due <= today())
      .map((t) =>
        el(
          'div',
          { className: 'row Missing' },
          `${t.due < today() ? 'Late' : 'Due today'}: ${t.text} (${t.who || 'unassigned'}) `,
          el('a', { href: `#/p/${p.id}/Tasks`, textContent: 'Open' }),
        ),
      ),
  );
  if (due.length && !board.told && window.Notification?.permission === 'granted') {
    board.told = true;
    new Notification(`Doraha: ${due.length} task(s) due or late`);
  }
  return [
    ...(due.length ? [el('h2', { textContent: 'Needs attention' }), ...due] : []),
    el('h2', { textContent: 'Team board' }),
    find,
    cols,
  ];
}
export async function activity(el) {
  const list = await req('/api/activity');
  return [
    el('h1', { textContent: 'Team activity' }),
    ...(list.length
      ? list.map((a) =>
          el(
            'div',
            { className: 'row feed' },
            el('b', { textContent: a.name }),
            ' ' + a.what + ' ',
            a.project && M.projects().some((p) => String(p.id) === a.project)
              ? el('a', { href: `#/p/${a.project}/Review`, textContent: 'Open project' })
              : '',
            el('small', { textContent: ' ' + new Date(a.at).toLocaleString() }),
          ),
        )
      : [el('p', { textContent: 'Nothing yet.' })]),
  ];
}
export function alerts(btn) {
  return window.Notification && Notification.permission === 'default'
    ? btn('Turn on desktop alerts', () => Notification.requestPermission(), true)
    : null;
}
