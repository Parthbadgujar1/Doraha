import * as L from './lib.js';
// Suggested checks are working notes for developers, never client approvals.
const playbooks = [
  [
    /connect|import data|integrat|sync/i,
    'Integration',
    'Confirm the source, fields, access owner and a safe test account.',
    'Test a sample record. Verify field mapping, retry handling and duplicate prevention.',
    /^use_|sync|data_source|connection_scope/,
  ],
  [
    /menu|price list|catalog|inventory|products?/i,
    'Content & frontend',
    'Get an approved item list, prices, currency and availability rules.',
    'Check every published name and price against the approved list. Verify updates and mobile layout.',
    /product_source|editing|use_|stock_owner/,
  ],
  [
    /gallery|photos?|images?/i,
    'Frontend',
    'Collect approved images, captions, usage permissions and display order.',
    'Verify the selected images load at phone and desktop sizes and have useful alternative text.',
    /content|editing|performance/,
  ],
  [
    /reviews?|testimonials?/i,
    'Frontend',
    'Confirm the review source, permissions and moderation owner.',
    'Check attribution against an approved example and test the empty state.',
    /reviews_source|use_/,
  ],
  [
    /contact|enquiry|inquiry|forms?/i,
    'Full stack',
    'Agree on fields, recipient and what the visitor sees after submission.',
    'Send a test enquiry. Verify delivery once, field errors and a visible success message.',
    /contact_destination|use_/,
  ],
  [
    /reserv|book|appointment|schedule/i,
    'Full stack',
    'Confirm time slots, opening hours, cancellation rules and the booking owner.',
    'Test a valid booking and an unavailable time. Verify both customer and staff see the right outcome.',
    /booking_flow|use_|alerts/,
  ],
  [
    /order|checkout|cart|payment|whatsapp/i,
    'Commerce',
    'Agree on the order channel, recipient, total and confirmation flow.',
    'Run a test order from selection to receipt. Verify prices and that a failed attempt is not treated as paid.',
    /orders|gateway|product_source|use_/,
  ],
  [
    /mobile[- ]friendly|responsive/i,
    'Frontend',
    'Agree on target devices and the most important customer journey.',
    'Test the main journey at small and wide widths. Check readable text, usable controls and no horizontal overflow.',
    /performance|platform/,
  ],
  [
    /notif|push|reminder/i,
    'App development',
    'Confirm who receives which event and how users opt in.',
    'Test delivery, duplicate prevention and the opt-out path using test accounts.',
    /alerts|platform|access/,
  ],
  [
    /login|sign.?in|account|auth/i,
    'Backend',
    'Confirm the roles, sign-in method and recovery flow.',
    'Check a successful sign-in, a rejected sign-in, role boundaries and sign-out.',
    /access|use_/,
  ],
  [
    /report|analysis|summary|audit/i,
    'Analysis',
    'Confirm the data owner, date range, audience and approved sample.',
    'Reconcile totals to the supplied sample and have the reviewer check the final format.',
    /data_source|materials|approval|size/,
  ],
  [
    /logo|poster|brand|design|artwork/i,
    'Design',
    'Collect references, source artwork and final usage formats.',
    'Open each agreed export at the intended size. Check readability and record approval.',
    /concepts|logo|formats|revisions|brand_inputs|style/,
  ],
  [
    /website|landing page|site\b|online store/i,
    'Project lead',
    'Agree on page structure, content owners, hosting and the launch checklist.',
    'Verify agreed pages, navigation and links on phone and desktop. Record sign-off against the scope.',
    /pages|hosting|done|style|deadline/,
  ],
  [
    /app\b|android|ios/i,
    'App development',
    'Confirm target devices and an approved test build.',
    'Run the primary user journey on each agreed platform and check the failure path.',
    /platform|sync|alerts|access/,
  ],
];
const fallback = [
  null,
  'Delivery',
  'Agree on inputs, examples and the person who will review the work.',
  'Demonstrate the requested outcome with an agreed example. Record the reviewer’s acceptance.',
  /approval|done|size|deadline/,
];
const recipe = (t) => playbooks.find(([re]) => re.test(t)) || fallback;
const statusOf = (t) => (t.done ? 'Done' : t.state || 'To do');
const itemKey = (p) => (p.decision ? 'choice:' + p.decision + ':' : 'item:') + p.text.trim().toLowerCase();
export function makeTasks(s) {
  s.tasks ??= [];
  let n = 0;
  for (const p of L.deliverables(s)) {
    if (
      s.tasks.some(
        (t) => t.key === itemKey(p) || t.text.trim().toLowerCase() === p.text.trim().toLowerCase(),
      )
    )
      continue;
    const [, role, needs, checks] = recipe(p.text);
    s.tasks.push({
      text: p.text,
      key: itemKey(p),
      origin: p.text,
      quote: p.quote,
      role,
      needs,
      checks,
      done: !!p.done,
    });
    n++;
  }
  return n;
}
export function taskContext(s, t) {
  const p = L.deliverables(s).find((p) => itemKey(p) === t.key);
  const match = recipe(t.origin || t.text)[4];
  const related = L.relevant(s.decisions).filter(
    (d) => (match.test(d.id) || d.id === p?.decision) && (!d.suggested || d.approved),
  );
  const chosen = related
    .filter((d) => d.choice !== null)
    .map((d) => d.q + ' ' + d.o[d.choice][0] + ' (' + d.source + ')');
  const open = L.ranked(related).map((d) => d.q);
  const facts = (kind) =>
    s.points
      .filter((x) => x.kind === kind && x.status === 'Confirmed')
      .map((x) =>
        kind === 'responsibility' && x.source === 'Client request'
          ? 'Client said “' + x.text + '”'
          : x.text,
      );
  return {
    p,
    removed: !!t.key && !p,
    chosen,
    open,
    context: [...facts('resource'), ...facts('responsibility')],
    limits: [...facts('date'), ...facts('constraint'), ...facts('exclusion')],
  };
}
const section = (label, items) =>
  items.length ? label + '\n' + items.map((t) => '• ' + t).join('\n') : '';
export function taskText(s, t) {
  const c = taskContext(s, t);
  return [
    L.titleFor(s) + ' / ' + (t.text || 'Untitled task'),
    c.removed ? 'STOP — the original item is no longer confirmed. Check the latest brief.' : '',
    [t.who || 'Unassigned', t.role, statusOf(t), t.due ? 'Due ' + t.due : 'Due date open']
      .filter(Boolean)
      .join(' · '),
    c.p?.quote ? 'Source · “' + c.p.quote + '”' : '',
    c.p?.source ? 'Basis · ' + c.p.source : 'Team-created task',
    section('Agreed choices', c.chosen),
    section('Available inputs and commitments', c.context),
    section('Constraints and exclusions', c.limits),
    section('Questions before implementation', c.open),
    t.needs ? 'Inputs needed · ' + t.needs : '',
    t.checks ? 'Proposed acceptance check · ' + t.checks : '',
    t.notes ? 'Team notes · ' + t.notes : '',
    section('Conflicts to resolve', s.conflicts),
  ]
    .filter(Boolean)
    .join('\n\n');
}
export function handoff(s, tasks = s.tasks || []) {
  if (!tasks.length) return 'No tasks selected.';
  return [
    'DEVELOPER HANDOFF',
    L.titleFor(s),
    L.walkthrough(s) ? 'Suggested workflow to verify · ' + L.walkthrough(s) : '',
    section(
      'Current scope',
      L.deliverables(s).map((x) => x.text),
    ),
    section(
      'Open decisions',
      L.ranked(s.decisions)
        .filter((d) => !d.suggested || d.approved)
        .map((d) => d.q),
    ),
    ...tasks.map((t) => taskText(s, t)),
  ]
    .filter(Boolean)
    .join('\n\n');
}
export function tasks(s, { el, btn, msg, copy, update, members, save, go }) {
  const list = s.tasks || [];
  const tag = (name, value, cls = '') => el(name, { className: cls }, value);
  const div = (cls, ...kids) => el('div', { className: cls }, ...kids);
  const owners = [...new Set([...members, ...list.map((t) => t.who).filter(Boolean)])];
  const area = div('work-list');
  const filter = el(
    'select',
    {},
    el('option', { value: '' }, 'All assignees'),
    el('option', { value: '-1' }, 'Unassigned'),
    ...owners.map((n, i) => el('option', { value: String(i) }, n)),
  );
  filter.setAttribute('aria-label', 'Filter by assignee');
  const selected = () =>
    list.filter((t) => !filter.value || (filter.value === '-1' ? !t.who : t.who === owners[+filter.value]));
  const rememberKey = 'task-filter-' + s.id;
  let by;
  try {
    by = sessionStorage.getItem(rememberKey);
  } catch {}
  if (by) filter.value = by === '-' ? '-1' : owners.includes(by) ? String(owners.indexOf(by)) : '';
  const reset = () => {
    try {
      sessionStorage.removeItem(rememberKey);
    } catch {}
  };
  filter.onchange = () => {
    reset();
    try {
      if (filter.value)
        sessionStorage.setItem(rememberKey, filter.value === '-1' ? '-' : owners[+filter.value]);
    } catch {}
    draw();
  };
  function field(t, key, label, props = {}, long = false, fn) {
    const input = el(long ? 'textarea' : 'input', {
      value: t[key] || '',
      maxLength: long ? 1400 : 140,
      ...props,
    });
    input.setAttribute('aria-label', label);
    input.oninput = () => {
      t[key] = input.value;
      fn?.();
      save();
    };
    if (key === 'who')
      input.onchange = () => {
        t.who = input.value.trim();
        if (t.who && !owners.includes(t.who)) {
          owners.push(t.who);
          filter.append(el('option', { value: String(owners.length - 1) }, t.who));
        }
        fn?.();
        save();
      };
    return el('label', {}, label, input);
  }
  function row(t) {
    const c = taskContext(s, t);
    const task = el('details', { className: 'work-item', id: 'work-' + list.indexOf(t), open: !t.text });
    const name = tag('b', t.text || 'New task');
    const info = tag('small', '');
    const badge = tag('span', '', 'tag');
    const refresh = () => {
      name.textContent = t.text || 'New task';
      info.textContent = [t.who || 'Unassigned', t.role, t.due ? 'Due ' + t.due : '']
        .filter(Boolean)
        .join(' · ');
      badge.className =
        'tag ' + (t.done ? 'Confirmed' : c.removed || t.state === 'Blocked' ? 'Missing' : 'warm');
      badge.textContent = c.removed ? 'Review scope' : statusOf(t);
    };
    refresh();
    const status = el(
      'select',
      {},
      ...['To do', 'In progress', 'Blocked', 'In review', 'Done'].map((n) => el('option', { value: n }, n)),
    );
    status.setAttribute('aria-label', 'Progress');
    status.value = statusOf(t);
    status.onchange = () => {
      t.done = status.value === 'Done';
      t.state = status.value;
      if (c.p) c.p.done = t.done;
      refresh();
      save();
    };
    const who = members.length
      ? el(
          'select',
          {},
          el('option', { value: '' }, 'Unassigned'),
          ...owners.map((n) => el('option', { value: n }, n)),
        )
      : null;
    if (who) {
      who.setAttribute('aria-label', 'Assign to');
      who.value = t.who || '';
      who.onchange = () => {
        t.who = who.value;
        refresh();
        save();
      };
    }
    const reasons = div(
      'work-context',
      c.removed
        ? tag(
            'p',
            'This item is no longer in the confirmed checklist. Review the scope before starting.',
            'warn',
          )
        : null,
      c.p?.quote ? tag('p', 'From the client · “' + c.p.quote + '”') : null,
      ...[
        ['Agreed choices', c.chosen],
        ['Inputs and commitments', c.context],
        ['Constraints and exclusions', c.limits],
        ['Still to confirm', c.open],
      ]
        .filter(([, xs]) => xs.length)
        .map(([label, xs]) => div('', tag('b', label), el('ul', {}, ...xs.map((x) => tag('li', x))))),
    );
    task.append(
      el('summary', {}, div('work-title', name, info), badge),
      field(t, 'text', 'Task', { placeholder: 'What needs doing?' }, false, refresh),
      div(
        'work-fields',
        who
          ? el('label', {}, 'Assign to', who)
          : field(t, 'who', 'Assign to', { placeholder: 'Teammate name', maxLength: 80 }, false, refresh),
        field(t, 'due', 'Due date', { type: 'date' }, false, refresh),
        el('label', {}, 'Progress', status),
      ),
      reasons,
      field(t, 'role', 'Role', {}, false, refresh),
      field(t, 'needs', 'Inputs needed', { rows: 2 }, true),
      field(t, 'checks', 'How to check it’s done', { rows: 3 }, true),
      field(
        t,
        'notes',
        'Notes for the assignee',
        { rows: 2, placeholder: 'Links, decisions or blockers' },
        true,
      ),
      div(
        'actions',
        btn('Copy task', () => copy(taskText(s, t)), false, 'copy'),
        btn(
          'Remove',
          () => {
            if (!t.text || confirm('Remove this task? The brief will stay unchanged.')) {
              s.tasks.splice(s.tasks.indexOf(t), 1);
              update();
            }
          },
          'soft danger',
        ),
      ),
    );
    return task;
  }
  const draw = () =>
    area.replaceChildren(
      ...(selected().length
        ? selected().map(row)
        : [
            tag(
              'p',
              list.length
                ? 'No tasks match this filter.'
                : 'Create tasks from confirmed deliverables or add a task by hand.',
              'notice',
            ),
          ]),
    );
  draw();
  const controls = div(
    'actions',
    btn('Create tasks from confirmed checklist', () => {
      reset();
      const n = makeTasks(s);
      update();
      msg(
        n
          ? n + ' tasks created. Open a task to review the suggested checks.'
          : 'No new confirmed deliverables.',
      );
    }),
    btn(
      'Add task',
      () => {
        reset();
        (s.tasks ??= []).push({ text: '' });
        update();
        document.querySelector('.work-item:last-child input')?.focus();
      },
      true,
    ),
  );
  return [
    tag('h2', 'Assign work'),
    tag(
      'p',
      'Each task carries its source, project decisions and open questions. Edit the suggested inputs and checks before sharing.',
    ),
    controls,
    div(
      'grid-title work-tools',
      filter,
      btn(
        'Copy handoff',
        () => (selected().length ? copy(handoff(s, selected())) : msg('Choose at least one task.')),
        true,
        'copy',
      ),
    ),
    tag(
      'p',
      members.length
        ? 'Assignments save to the shared workspace. Filter by name to copy one person’s handoff.'
        : 'Guest assignments stay here. Copy the handoff to share it with a teammate.',
      'sub',
    ),
    area,
    btn('Open brief', () => go('Brief'), 'soft'),
  ];
}
