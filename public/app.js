import * as L from './lib.js';
import * as M from './modules.js';
import * as T from './team.js';
import * as B from './board.js';
import * as X from './extras.js';
import { tasks } from './handoff.js';
import * as Live from './live.js';
import { steps, names as NAMES, isNew, acknowledge, remember, resume, navigation } from './guide.js';
import { flow, icon } from './art.js';
const $ = (id) => document.getElementById(id),
  app = $('app'),
  help = $('help');

document.querySelector('.skip').onclick = (e) => {
  e.preventDefault();
  $('content').focus();
};
const SAMPLE = {
  website:
    'Need a modern website for my bakery ASAP. It should have a menu and a contact form. I will send photos.',
  design:
    'Design a clean logo for my coffee brand. I need three concepts and one revision. It will be used online and print. Budget is fixed.',
  app: 'Build a simple app for Android and iOS. Patients need appointment booking. Send push notifications. No online payment. Launch Friday or next month.',
  general:
    'Prepare a report for our quarterly review. Include a two-page summary. We will provide the data. Please finish quickly.',
};

// Practice is isolated from the guest project list and team sync. Raw unsent
// requests stay in memory, never in the practice snapshot or on the server.
const inTour = () => S?.id === 'practice';
const tourKey = 'doraha.practice.v1';
let practice,
  homeDraft,
  readDraft,
  originPath = '#/',
  completed = false;
function storePractice() {
  try {
    sessionStorage.setItem(tourKey, JSON.stringify({ practice, originPath }));
  } catch {}
}
function freshPractice() {
  return { ...local(SAMPLE.website, 'website'), id: 'practice', mode: 'demo' };
}
function startTour() {
  if (inTour()) return;
  acknowledge();
  originPath = location.hash || '#/';
  homeDraft = readDraft?.();
  practice = freshPractice();
  storePractice();
  location.hash = '#/tour/Review';
}
function exitTour(done) {
  practice = null;
  completed = done;
  try {
    sessionStorage.removeItem(tourKey);
  } catch {}
  location.replace(/^#\/(?:projects|p\/\d+\/\w+|activity)?$/.test(originPath) ? originPath : '#/');
}
function loadPractice() {
  if (!practice) {
    try {
      const data = JSON.parse(sessionStorage.getItem(tourKey));
      if (data?.practice?.id === 'practice' && L.validProject(data.practice)) {
        practice = data.practice;
        originPath = data.originPath;
      }
    } catch {}
  }
  return (practice ??= freshPractice());
}
let S = null,
  tab = 'Review',
  status = { teams: false, providers: [] },
  turn = 0;
function el(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids.flat().filter((x) => x != null && x !== false));
  if (['INPUT', 'TEXTAREA'].includes(e.tagName) && e.placeholder)
    e.setAttribute('aria-label', e.placeholder);
  return e;
}
const box = (cls, ...kids) => el('div', { className: cls }, ...kids);
const text = (t, cls = '', tag = 'p') => el(tag, { textContent: t, className: cls });
const h = (t, n = 2) => text(t, '', 'h' + n);
const tag = (t, c = '') => text(t, 'tag ' + c, 'span');
const field = (name, control) => {
  control.setAttribute('aria-label', name);
  return control;
};
const btn = (t, f, alt = false, ic) =>
  el(
    'button',
    {
      type: 'button',
      className: alt === true ? 'alt' : alt || '',
      onclick: async (e) => {
        try {
          await f(e);
        } catch (err) {
          msg(err.message || 'Could not finish. Try again.');
        }
      },
    },
    ic ? icon(ic) : null,
    t,
  );
const select = (name, opts, v, fn) => {
  const sel = field(
    name,
    el(
      'select',
      { onchange: (e) => fn(e.target.value) },
      ...opts.map(([value, l]) => el('option', { value, textContent: l })),
    ),
  );
  sel.value = v ?? '';
  return sel;
};
function msg(t, ms = 5500) {
  const m = $('msg');
  m.textContent = t || '';
  clearTimeout(m.timer);
  if (t) m.timer = setTimeout(() => (m.textContent = ''), ms);
}
const copy = async (t) => {
  try {
    await navigator.clipboard.writeText(t);
    msg('Copied to clipboard.');
  } catch {
    const area = el('textarea', { value: t, readOnly: true, rows: 7 }),
      d = el(
        'dialog',
        {},
        h('Copy this text'),
        area,
        btn('Done', () => d.close()),
      );
    document.body.append(d);
    d.onclose = () => d.remove();
    d.showModal();
    area.select();
  }
};
const exportFile = (p) =>
  M.download('doraha-' + p.id + '.json', JSON.stringify(p, null, 2), 'application/json');
const save = () => {
  if (inTour()) return storePractice();
  if (S)
    M.keep(S, (e) => {
      msg('Save failed. ' + e.message, 10000);
      if (e.status === 409) setTimeout(() => route(), 500);
    });
};
const redraw = () => {
  save();
  review();
};
function utilities(client = false) {
  const signout = async () => {
    if (S && !(await M.flush(S.id))) return msg('Export your unsaved work first.');
    await T.req('/api/logout', {});
    location.replace('/');
    location.reload();
  };
  const guideButton = btn('Guide', () => nav.showGuide(S ? tab : null, inTour()), 'soft', 'help');
  guideButton.setAttribute('aria-haspopup', 'dialog');
  $('live').hidden = client || inTour();
  if (inTour()) return $('utilities').replaceChildren(tag('Practice', 'warm'), guideButton);
  $('utilities').replaceChildren(
    ...(client
      ? []
      : [
          btn('Projects', () => (location.hash = '#/projects'), 'soft', 'folder'),
          guideButton,
          T.me
            ? btn('Sign out', signout, true)
            : status.teams
              ? btn('Sign in', () => (location.hash = '#/login'), true)
              : null,
        ].filter(Boolean)),
  );
}
function openProject(p, section = 'Review', replace = false) {
  S = p;
  resetQuestions();

  const allowed =
    steps.includes(section) ||
    (!inTour() &&
      (['Changes', 'Tasks', 'Track'].includes(section) || (T.me && ['History', 'Team'].includes(section))));
  tab = allowed ? section : 'Review';
  const hash = (inTour() ? '#/tour/' : '#/p/' + S.id + '/') + tab;
  if (location.hash !== hash) history[replace || inTour() ? 'replaceState' : 'pushState'](null, '', hash);
  if (!inTour()) remember(S.id, tab);
  utilities();
  review();
  scrollTo(0, 0);
  const heading = app.querySelector('h1');
  heading.tabIndex = -1;
  heading.setAttribute(
    'aria-label',
    (inTour() ? 'Guided tour · ' : '') + NAMES[tab] + ' · ' + heading.textContent,
  );
  heading.focus({ preventScroll: true });
}
const go = (k) => openProject(S, k);
const nav = navigation({
  el,
  box,
  h,
  btn,
  text,
  icon,
  go,
  startTour,
  exitTour,
  home: () => (location.hash = '#/'),
  finish: () => (location.hash = '#/projects'),
  guide: help,
  dialog: $('toolbox'),
});
function create(p) {
  msg('');
  acknowledge();
  readDraft = homeDraft = null;
  p.id = Date.now();
  delete p.v;
  p.decisions.forEach(L.recalculate);
  S = p;
  save();
  openProject(S);
}
function local(t, type, manual = false) {
  const masked = L.mask(t.trim());
  return { text: masked, ...L.analyse(masked, null, type, manual), mode: manual ? 'manual' : 'local' };
}
async function analyze(t, type, mode) {
  if (!t.trim() || t.length > 5000) throw Error('Paste between 1 and 5,000 characters.');
  if (mode !== 'ai' || !status.providers.length) return local(t, type, mode === 'manual');
  try {
    const j = await T.req('/api/analyze', { text: L.mask(t.trim()), type, mode });
    return { text: j.text, warning: j.warning, used: j.used, mode: j.mode, ...j.result };
  } catch {
    return { ...local(t, type), warning: 'AI could not be reached. Showing local analysis.' };
  }
}
function home() {
  const intro = box(
    'intro',
    text('Project brief studio', 'eyebrow'),
    el('h1', {}, 'One message.', el('br'), el('em', {}, 'A clear brief.')),
    text('Check what the client wants, compare the effort and agree on what to deliver.'),
    isNew() ? nav.welcome() : null,
    flow(),
  );
  let type = 'website',
    picked = false;
  const t = field(
    'Client request',
    el('textarea', { rows: 5, maxLength: 5000, placeholder: 'Paste your client’s message here…' }),
  );
  const count = text('0 / 5,000', 'sub', 'span'),
    hint = box(''),
    privacy = box('privacy');
  const pills = box(
    'pills',
    ...Object.entries(L.labels).map(([k, l]) =>
      btn(l, () => {
        picked = true;
        choose(k);
      }),
    ),
  );
  const choose = (k) => {
    type = k;
    Array.from(pills.children).forEach((b, i) =>
      b.setAttribute('aria-pressed', Object.keys(L.labels)[i] === k),
    );
  };
  choose(type);
  const scan = () => {
    if (!picked) choose(L.suggestType(t.value) || 'website');
    count.textContent = t.value.length.toLocaleString('en-IN') + ' / 5,000';
    hint.replaceChildren(...L.conflicts(t.value).map((w) => text(w, 'warn')));
  };
  t.oninput = scan;
  const fill = () => {
    t.value = SAMPLE[type];
    scan();
    t.focus();
  };
  const mode = select(
    'Analysis mode',
    [
      ...(status.providers.length ? [['ai', 'AI assisted']] : []),
      ['local', 'Local analysis'],
      ['manual', 'Manual review'],
    ],
    status.providers.length ? 'ai' : 'local',
    () => about(),
  );
  mode.className = 'fit';
  const about = () =>
    privacy.replaceChildren(
      icon('lock'),
      mode.value === 'ai'
        ? 'Masked text goes to the configured AI service. Remove private details first.'
        : T.me
          ? 'Analysis runs here. Masked projects are saved with your team.'
          : 'Runs in this browser. Guest projects stay on this device.',
    );
  if (homeDraft) {
    t.value = homeDraft.value;
    picked = true;
    choose(homeDraft.type);
    if ([...mode.options].some((o) => o.value === homeDraft.mode)) mode.value = homeDraft.mode;
    scan();
    homeDraft = null;
  }
  readDraft = () => ({ value: t.value, type, mode: mode.value });
  about();
  const start = btn(
    'Review request',
    async () => {
      if (!t.value.trim()) {
        t.focus();
        return msg('Paste a message or use the example.');
      }
      if (!L.hasContent(t.value)) {
        t.focus();
        return msg('Add what you want built, for example “I need a site for my salon.”');
      }
      const current = turn;
      start.disabled = true;
      start.firstChild.textContent = 'Reviewing request…';
      try {
        const p = await analyze(t.value, type, mode.value);
        if (turn === current) create(p);
      } finally {
        start.disabled = false;
        start.firstChild.textContent = 'Review request';
      }
    },
    'cta',
  );
  start.append(icon('arrow'));
  const voice = window.SpeechRecognition || window.webkitSpeechRecognition;
  const speak = voice
    ? btn(
        'Dictate',
        () => {
          const r = new voice();
          r.lang = 'en-IN';
          r.onresult = (e) => {
            t.value = (t.value + ' ' + e.results[0][0].transcript).trim().slice(0, 5000);
            scan();
          };
          r.onerror = () => msg('Voice input unavailable. Paste or type your message.');
          r.start();
        },
        'soft desktop',
        'mic',
      )
    : null;
  if (speak) speak.title = 'Your browser may send voice data to its speech provider.';
  const composer = box(
    'panel compose',
    box('grid-title', h('Client request'), tag(T.me ? 'Team workspace' : 'Guest mode', 'Confirmed')),
    text('Paste a message or try an example. Check the suggested project type.', 'sub'),
    pills,
    box('entry', t, box('line', btn('Use example', fill, 'soft'), speak, count)),
    hint,
    box(
      'grid-title',
      mode,
      btn(
        'Clear',
        () => {
          t.value = '';
          picked = false;
          scan();
          t.focus();
        },
        'soft mini',
      ),
    ),
    start,
    privacy,
  );
  app.replaceChildren(box('landing', intro, composer));
}
function projects() {
  document.title = 'Projects · Doraha';
  const file = field(
    'Import project',
    el('input', {
      type: 'file',
      accept: '.json',
      onchange: async () => {
        try {
          const f = file.files[0];
          if (f.size > 480000) throw Error();
          const p = JSON.parse(await f.text());
          if (!L.validProject(p)) throw Error();
          create(p);
        } catch {
          msg('Select a valid Doraha JSON export under 480 KB.');
        }
      },
    }),
  );
  const saved = T.me
    ? []
    : M.projects().map((p) =>
        box(
          'row',
          box(
            '',
            btn(L.titleFor(p), () => openProject(p, resume(p)), 'soft'),
            text(
              L.labels[p.type] +
                ' · ' +
                L.quality(p.decisions) +
                '% decided · Resume at ' +
                NAMES[resume(p)],
              'sub',
            ),
          ),
          box(
            'line',
            btn(
              'Edit request',
              () => {
                openProject(p, 'Review');
                document.querySelector('#source-editor button')?.click();
              },
              'alt mini',
            ),
            btn('Export', () => exportFile(p), 'alt mini'),
            btn(
              'Delete',
              async () => {
                if (
                  confirm(
                    T.me
                      ? 'Delete this project and its history for the whole team?'
                      : 'Remove this project from this browser?',
                  )
                ) {
                  await M.remove(p.id);
                  projects();
                }
              },
              'alt mini danger',
            ),
          ),
        ),
      );
  const test = btn(
    'Test AI connection',
    async () => {
      msg('Checking provider…');
      const j = await T.req('/api/check', {});
      msg(j.ok ? 'Connected to ' + j.provider + ' · ' + j.model : j.error);
    },
    true,
  );
  app.replaceChildren(
    box(
      'grid-title',
      h(T.me ? 'Team projects' : 'My projects', 1),
      box(
        'line',
        T.me ? btn('Activity', () => (location.hash = '#/activity'), true, 'clock') : null,
        btn('New brief', () => (location.hash = '#/')),
      ),
    ),
    text(
      T.me
        ? 'Changes are shared with your team.'
        : 'Guest projects stay in this browser. Export a copy before clearing browser data.',
    ),
    ...(!M.projects().length
      ? [
          text('No projects yet. Choose New brief to start with a client message.', 'notice'),
          isNew() ? nav.welcome() : null,
        ].filter(Boolean)
      : T.me
        ? B.board(el, btn, (p) => openProject(p, resume(p)), projects)
        : [box('recent', ...saved)]),
    el(
      'details',
      { className: 'panel project-options' },
      el('summary', {}, 'Import & workspace settings'),
      h('Import a copy', 3),
      file,
      T.me ? B.alerts(btn) : null,
      h('Analysis service', 3),
      text(
        status.providers.length
          ? 'Configured · ' + status.providers.map((p) => p.name + ' (' + p.model + ')').join(', ')
          : 'Local rules are available. No AI provider configured.',
      ),
      T.me && status.providers.length ? test : null,
      !status.teams ? text('Guest access only. Team storage requires a server volume.', 'sub') : null,
    ),
  );
}
function copyClient() {
  if (
    !L.stale(S, 'questions') ||
    confirm('Your saved questions predate recent changes. Copy them as written?')
  )
    return copy(L.clientNote(S));
}
let quickIds, decisionIds;
const expanded = new Set(),
  drafts = new Map();
function resetQuestions() {
  quickIds = decisionIds = null;
  expanded.clear();
  drafts.clear();
}
function inPlace(id, fn) {
  const top = $(id)?.getBoundingClientRect().top;
  fn();
  const row = $(id);
  if (row && top != null)
    window.scrollBy({ top: row.getBoundingClientRect().top - top, behavior: 'instant' });
}
function editRequest(original) {
  const project = S;
  const area = field(
    'Edit client request',
    el('textarea', { rows: 6, maxLength: 5000, value: project.text }),
  );
  const error = text('', 'warn');
  error.hidden = true;
  const saveEdit = btn('Save changes', async () => {
    error.hidden = true;
    if (!L.hasContent(area.value) || area.value.length > 5000) {
      error.textContent = 'Describe what the client needs in up to 5,000 characters.';
      error.hidden = false;
      return;
    }
    if (L.mask(area.value.trim()) === project.text) return close();
    saveEdit.disabled = area.disabled = true;
    try {
      if (!(await M.flush(project.id))) throw Error('Resolve the previous save before editing.');
      const result = await analyze(area.value, project.type, project.mode);
      if (project !== S || !editor.isConnected || editor.hidden) return;
      const revision = L.revise(project, result);
      Object.assign(project, revision);
      resetQuestions();
      inPlace('source-editor', redraw);
    } catch (e) {
      error.textContent = e.message;
      error.hidden = false;
    } finally {
      saveEdit.disabled = area.disabled = false;
    }
  });
  const close = () => {
    editor.hidden = true;
    original.hidden = false;
    start.hidden = false;
    start.focus({ preventScroll: true });
  };
  const start = btn(
    'Edit request',
    () => {
      area.value = project.text;
      error.hidden = true;
      editor.hidden = false;
      original.hidden = true;
      start.hidden = true;
      area.focus({ preventScroll: true });
    },
    'alt mini',
  );
  const editor = box(
    'request-edit',
    area,
    text(
      'Saving runs analysis again and resets decisions, estimates, reviewed points and stage. Tasks and brief edits stay for review. Team client links expire.',
      'sub',
    ),
    project.mode === 'ai'
      ? text('AI mode sends the masked revision to the configured provider.', 'sub')
      : null,
    error,
    box(
      'line',
      saveEdit,
      btn('Cancel', close, 'alt mini'),
      btn('Export original', () => exportFile(project), 'soft mini'),
    ),
  );
  editor.hidden = true;
  return el('div', { id: 'source-editor' }, start, editor);
}
function source() {
  const original = el('pre', { className: 'source', textContent: S.text });
  const show = (q) => {
    const i = S.text.indexOf(q);
    if (i < 0) return msg('Phrase no longer found.');
    original.replaceChildren(S.text.slice(0, i), el('mark', {}, q), S.text.slice(i + q.length));
    original.querySelector('mark').scrollIntoView({ block: 'center' });
  };
  const quote = (q) =>
    q ? btn('“' + q.slice(0, 64) + (q.length > 64 ? '…' : '') + '”', () => show(q), 'soft quote') : null;
  return {
    quote,
    aside: box(
      'panel sticky',
      box(
        'grid-title',
        text('Source message', 'label'),
        btn('Copy', () => copy(S.text), 'soft mini', 'copy'),
      ),
      !inTour() ? editRequest(original) : null,
      original,
      ...S.conflicts.map((w) => text(w, 'warn')),
      inTour()
        ? btn('Highlight menu request', () => show('It should have a menu and a contact form.'), 'alt mini')
        : text('Open an item and select its quote to check the original words.', 'sub'),
      box(
        'source-links',
        btn('Copy client summary', copyClient, true, 'copy'),
        btn('Review decisions', showDecisions, 'soft'),
      ),
      !inTour() && S.analysisVersion !== 3
        ? btn(
            'Reanalyse as a new brief',
            async () => {
              const p = S;
              const result = await analyze(p.text, p.type, p.mode);
              if (S === p) create(result);
            },
            'alt mini',
          )
        : null,
    ),
  };
}
function showDecisions() {
  if (tab !== 'Review') go('Review');
  const fold = $('decisions');
  fold.open = true;
  fold.querySelector('summary').focus({ preventScroll: true });
  fold.scrollIntoView({ block: 'start' });
}
function reviewView() {
  const { aside, quote } = source();
  const rows = S.points.map((p, i) => {
    const kind = select(
      'Type of point ' + (i + 1),
      L.kinds.map((k) => [k, k[0].toUpperCase() + k.slice(1)]),
      p.kind,
      (k) => {
        p.kind = k;
        p.source = 'Edited by team';
        redraw();
      },
    );
    const st = select(
      'Status of point ' + (i + 1),
      ['Confirmed', 'Unclear', 'Missing'].map((x) => [x, x]),
      p.status,
      (x) => {
        p.status = x;
        if (p.link?.startsWith('opt_')) {
          const d = S.decisions.find((d) => d.id === p.link);
          if (d) {
            if (x === 'Confirmed') {
              d.choice = 0;
              d.work = [p.text];
              d.status = 'Confirmed';
              d.source = 'Team decision';
            } else {
              d.choice = null;
              d.status = x;
              d.source = '';
            }
            L.recalculate(d);
          }
        }
        p.source = 'Reviewed by team';
        redraw();
      },
    );
    st.className = p.status;
    const content = field(
      'Statement ' + (i + 1),
      el('textarea', {
        value: p.text,
        rows: 2,
        maxLength: 1500,
        oninput: (e) => {
          p.text = e.target.value;
          if (p.link?.startsWith('opt_')) {
            const d = S.decisions.find((d) => d.id === p.link);
            if (d) {
              d.work = [p.text];
              d.q = 'Include “' + p.text.slice(0, 80) + '” at launch?';
            }
          }
          p.source = 'Edited by team';
          const summary = e.target.closest('details').querySelector('.fact-label');
          summary.textContent = p.text || 'New point';
          save();
        },
      }),
    );
    const open = p.status !== 'Confirmed';
    const why =
      p.source !== 'Client request'
        ? p.source
        : open
          ? p.why || 'Confirm the meaning before adding this to the scope.'
          : p.kind === 'resource'
            ? 'The client already has this. Check before reusing or connecting it.'
            : p.kind === 'responsibility'
              ? 'The message names who will provide this.'
              : p.kind === 'exclusion'
                ? 'The client ruled this out. It stays off the checklist.'
                : 'Stated directly in the request.';
    return el(
      'details',
      { id: 'point-' + i, className: 'point ' + (open ? 'pending' : ''), open: !p.text },
      el(
        'summary',
        {},
        box(
          'fact-line',
          box('fact-tick', open ? '?' : icon('check')),
          text(p.text || 'New point', 'fact-label', 'span'),
          text(p.kind, 'fact-kind', 'small'),
          icon('arrow'),
        ),
      ),
      box(
        'fact-editor',
        text(why, 'sub'),
        quote(p.quote),
        content,
        box(
          'line',
          st,
          kind,
          btn(
            'Remove',
            () => {
              S.points.splice(i, 1);
              if (p.link && S.decisions.find((d) => d.id === p.link)?.followup)
                S.decisions = S.decisions.filter((d) => d.id !== p.link);
              redraw();
            },
            'soft mini danger',
          ),
        ),
      ),
    );
  });
  const add = btn(
    'Add a point',
    () => {
      S.points.push({ kind: 'feature', text: '', quote: '', status: 'Unclear', source: 'Added by team' });
      redraw();
      $('point-' + (S.points.length - 1))
        ?.querySelector('textarea')
        ?.focus();
    },
    true,
  );
  const flowIdea = L.walkthrough(S);
  const confirmed = S.points.filter((p) => p.status === 'Confirmed');
  const group = (title, points, desc = '') =>
    points.length
      ? box(
          'fact-group',
          box('line', h(title, 3), text(String(points.length), 'fact-count', 'span')),
          desc ? text(desc, 'sub') : null,
          ...points.map((p) => rows[S.points.indexOf(p)]),
        )
      : null;
  const open = L.openPoints(S);
  const hidden = S.points.filter((p) => p.status !== 'Confirmed' && !open.includes(p));
  const next = (quickIds ??= L.priority(S).map((d) => d.id))
    .map((id) => S.decisions.find((d) => d.id === id && !d.inactive))
    .filter(Boolean);
  const responses = L.relevant(S.decisions).filter(
    (d) => d.choice !== null && d.source !== 'Client request',
  );
  const answer = (d, i) => {
    const toggle = btn(
      'Answer',
      () => {
        detail.hidden = !detail.hidden;
        toggle.setAttribute('aria-expanded', !detail.hidden);
        if (detail.hidden) expanded.delete(d.id);
        else {
          expanded.add(d.id);
          detail.querySelector('select').focus({ preventScroll: true });
        }
      },
      'soft mini',
    );
    toggle.setAttribute('aria-expanded', 'false');
    const detail = box('quick-answer', answerSelect(d, true), quote(d.quote));
    detail.hidden = !expanded.has(d.id);
    toggle.setAttribute('aria-expanded', !detail.hidden);
    return el(
      'div',
      { className: 'reason-wrap', id: 'quick-' + d.id },
      box(
        'reason-row',
        box('step-number', String(i + 1)),
        box('reason', el('b', {}, d.q), text(d.why || 'The answer changes what to deliver.', 'sub')),
        tag(d.status, d.status),
        toggle,
      ),
      detail,
    );
  };
  return box(
    'split review-grid',
    aside,
    box(
      'review-content',
      box(
        'panel facts',
        box('grid-title', h('What the client wants'), tag(confirmed.length + ' confirmed', 'Confirmed')),
        text('Open any line to check its source or change it.', 'sub'),
        !confirmed.length
          ? text(
              S.mode === 'manual'
                ? 'Manual review is on. Open a point below to confirm it.'
                : 'No clear commitments yet. Ask for the main outcome first.',
              'notice',
            )
          : null,
        group(
          'Work requested',
          confirmed.filter((p) => ['deliverable', 'feature'].includes(p.kind)),
        ),
        flowIdea
          ? el(
              'details',
              { id: 'walkthrough', className: 'idea' },
              el('summary', {}, 'Suggested workflow to check'),
              text(flowIdea),
              text('Discussion only. No work is added to the checklist.', 'sub'),
            )
          : null,
        group(
          'Already available',
          confirmed.filter((p) => p.kind === 'resource'),
          'Check whether to reuse these before adding anything new.',
        ),
        group(
          'Who provides what',
          confirmed.filter((p) => p.kind === 'responsibility'),
        ),
        group(
          'Budget, timing & constraints',
          confirmed.filter((p) => ['constraint', 'date', 'note'].includes(p.kind)),
        ),
        group(
          'Out of scope',
          confirmed.filter((p) => p.kind === 'exclusion'),
        ),
        responses.length
          ? box(
              'fact-group',
              h('Agreed choices', 3),
              ...responses.map((d) =>
                box(
                  'answer-line',
                  text(d.q, 'sub'),
                  el('b', {}, d.o[d.choice][0]),
                  tag(d.source, 'Confirmed'),
                ),
              ),
            )
          : null,
        group(
          'Unclear',
          open.filter((p) => p.status === 'Unclear'),
          'These details still need a decision. They stay off the checklist.',
        ),
        group(
          'Missing',
          open.filter((p) => p.status === 'Missing'),
        ),
        hidden.length
          ? el(
              'details',
              { id: 'other-evidence' },
              el('summary', {}, 'Resolved or unverified wording'),
              ...hidden.map((p) => rows[S.points.indexOf(p)]),
            )
          : null,
        box('actions', add),
      ),
      next.length
        ? box(
            'panel next-questions',
            box(
              'grid-title',
              h('Ask these first'),
              btn('Copy questions', () => copy(L.edited(S, 'questions')), 'alt mini', 'copy'),
            ),
            ...next.map(answer),
            next.some((d) => d.choice !== null) && L.priority(S).some((d) => !quickIds.includes(d.id))
              ? btn(
                  'Next questions',
                  () => {
                    quickIds = null;
                    review();
                  },
                  'alt mini',
                )
              : null,
            btn('Prepare client message', () => go('Ask'), true, 'chat'),
          )
        : null,
      el(
        'details',
        { id: 'decisions', className: 'panel decision-fold' },
        el('summary', {}, 'All decisions & estimates · ' + L.ranked(S.decisions).length + ' open'),
        text('Choose an answer only when agreed. Estimated hours can be edited.', 'sub'),
        ...decisionRows(quote),
      ),
    ),
  );
}
function answerSelect(d, quick = false) {
  const key = (quick ? 'quick-' : 'question-') + d.id;
  const saved = d.choice != null && d.customIndex === d.choice;
  const input = field(
    'Other answer · ' + d.q,
    el('textarea', {
      rows: 2,
      maxLength: 240,
      placeholder: 'Write your answer',
      value: drafts.get(key) ?? (saved ? d.o[d.choice][0] : ''),
      oninput: (e) => drafts.set(key, e.target.value),
    }),
  );
  const custom = box(
    'custom-answer',
    input,
    btn('Save answer', () => commit('other'), 'alt mini'),
  );
  custom.hidden = !saved && !drafts.has(key);
  const sel = select(
    quick ? 'Quick answer · ' + d.q : d.q,
    [
      ['', 'To be confirmed'],
      ...L.allowed(d)
        .filter((i) => i !== d.customIndex)
        .map((i) => [i, d.o[i][0]]),
      ['other', 'Other · write your answer'],
    ],
    custom.hidden ? d.choice : 'other',
    (x) => {
      if (x === 'other') {
        custom.hidden = false;
        drafts.set(key, input.value);
        input.focus({ preventScroll: true });
        return;
      }
      commit(x);
    },
  );
  function commit(x) {
    if (x === 'other') {
      const value = input.value.trim();
      if (!value) {
        input.focus({ preventScroll: true });
        return msg('Write an answer first.');
      }
      const copy = structuredClone(d);
      if (copy.suggested) copy.approved = true;
      if (
        copy.customIndex === copy.o.length - 1 &&
        copy.customIndex >= 0 &&
        copy.o[copy.customIndex][0] !== value
      ) {
        copy.o.pop();
        copy.unpriced = copy.unpriced?.filter((i) => i !== copy.customIndex);
        copy.customIndex = null;
      }
      const count = copy.o.length;
      if (!L.applyReply([copy], L.replyCode({ [copy.id]: '~' + value })))
        return msg('Check this decision first.');
      if (copy.o.length > count) copy.customIndex = copy.choice;
      Object.assign(d, copy);
    } else d.choice = x === '' ? null : Number(x);
    if (d.customIndex != null && d.customIndex === d.o.length - 1 && d.choice !== d.customIndex) {
      d.o.pop();
      d.unpriced = d.unpriced?.filter((i) => i !== d.customIndex);
      delete d.customIndex;
    }
    drafts.delete('quick-' + d.id);
    drafts.delete('question-' + d.id);
    d.source = x === '' ? '' : 'Team decision';
    const linked = S.points.find((p) => p.link === d.id);
    if (linked && d.id.startsWith('opt_')) linked.status = 'Unclear';
    if (d.suggested && x !== '') d.approved = true;
    d.status = x === '' ? (d.quote ? 'Unclear' : 'Missing') : 'Confirmed';
    L.recalculate(d);
    inPlace(key, redraw);
  }
  return box('inline-choice', sel, custom);
}
function decisionRows(quote) {
  const rows = [...L.ranked(S.decisions), ...L.relevant(S.decisions).filter((d) => d.choice !== null)];
  decisionIds = [...new Set([...(decisionIds || []), ...rows.map((d) => d.id)])];
  return decisionIds
    .map((id) => rows.find((d) => d.id === id))
    .filter(Boolean)
    .map((d) => {
      const choice = answerSelect(d);
      const estimates = L.allowed(d).map((i) =>
        el(
          'label',
          { className: 'hour' },
          d.o[i][0] + (d.unpriced?.includes(i) ? ' (estimate needed)' : ' (h)'),
          el('input', {
            value: d.unpriced?.includes(i) ? '' : d.o[i][1],
            type: 'number',
            min: 0,
            max: 10000,
            onchange: (e) => {
              if (d.unpriced) d.unpriced = d.unpriced.filter((j) => j !== i);
              d.o[i][1] = Math.min(10000, Math.max(0, Number(e.target.value)));
              L.recalculate(d);
              redraw();
            },
          }),
        ),
      );
      return el(
        'div',
        { className: 'dec', id: 'question-' + d.id },
        box(
          'line',
          el('b', {}, d.q),
          box('line', tag(d.status, d.status), d.fork ? tag(d.spread + ' h spread') : null),
        ),
        d.why ? text(d.why, 'sub') : null,
        d.suggested && d.choice == null
          ? btn(
              d.approved ? 'Remove AI question from client list' : 'Approve AI question for client',
              () => {
                d.approved = !d.approved;
                redraw();
              },
              'alt mini',
            )
          : null,
        choice,
        quote?.(d.quote),
        d.followup ? text('No estimate included for this decision.', 'sub') : null,
        d.blocked?.length
          ? text(
              'Excluded by the source · ' +
                d.blocked.map((i) => d.o[i]?.[0]).join(', ') +
                '. Use Changes to review new requests.',
              'sub',
            )
          : null,
        el(
          'details',
          { id: 'estimate-' + d.id },
          el('summary', {}, d.followup ? 'Team notes' : 'Edit estimates & notes'),
          ...(d.followup ? [] : estimates),
          el('input', {
            value: d.note || '',
            placeholder: 'Team note',
            oninput: (e) => {
              d.note = e.target.value;
              save();
            },
          }),
        ),
        T.me && !inTour() ? X.discuss(S, d, { el, btn, msg }) : null,
      );
    });
}
function compareView() {
  const totals = L.totals(S);
  return box(
    '',
    h('Three possible scopes'),
    text(
      'These hours cover only the choices below. Allow extra time for the rest of the feature list.',
      'sub',
    ),
    L.relevant(S.decisions).some((d) => !L.priced(d))
      ? el(
          'details',
          { className: 'no-price' },
          el('summary', {}, 'Decisions outside the estimate'),
          ...L.relevant(S.decisions)
            .filter((d) => !L.priced(d))
            .map((d) =>
              text(d.q + ' ' + (d.choice === null ? 'To be confirmed' : d.o[d.choice][0]), 'sub'),
            ),
        )
      : null,
    el(
      'table',
      { className: 'comparison' },
      el('caption', { className: 'sr-only' }, 'Estimated effort in hours for each scope'),
      el(
        'thead',
        {},
        el(
          'tr',
          {},
          el('th', { scope: 'col' }, 'Decision'),
          ...L.scenarios.map((title, i) =>
            el('th', { scope: 'col', className: 'path' }, title, text(totals[i] + ' h', 'total', 'span')),
          ),
        ),
      ),
      el(
        'tbody',
        {},
        ...S.decisions.filter(L.priced).map((d) =>
          el(
            'tr',
            {},
            el('th', { scope: 'row' }, d.q, d.choice !== null ? text('Confirmed', 'sub', 'small') : null),
            ...L.scenarios.map((title, i) => {
              const o = d.o[d.choice ?? d.plans[i]];
              return el('td', {}, el('span', {}, o[0]), el('b', {}, o[1] + ' h'));
            }),
          ),
        ),
      ),
    ),
    box(
      'actions',
      text('Adjust the estimates in Review to recalculate these totals.', 'sub'),
      btn('Edit estimates', showDecisions, true),
    ),
  );
}

function editor(key, name, rows) {
  const a = field(
    name,
    el('textarea', {
      className: 'editor',
      value: L.edited(S, key),
      rows,
      maxLength: 60000,
      oninput: () => {
        L.editText(S, key, a.value);
        save();
      },
    }),
  );
  const fresh = key === 'body' ? L.brief(S) : L.questions(S);
  const changed = L.stale(S, key);
  return box(
    '',
    box(
      'grid-title',
      h(name, 3),
      btn(
        'Reset to generated',
        () => {
          if (!S.edits?.[key] || confirm('Replace your edits with the current generated version?')) {
            L.editText(S, key, fresh);
            redraw();
          }
        },
        'soft mini',
      ),
    ),
    changed
      ? box(
          'warn',
          text('The scope changed. Your edits are preserved. Check the latest version before sharing.'),
          el('details', {}, el('summary', {}, 'Show current generated version'), el('pre', {}, fresh)),
        )
      : null,
    a,
    text(
      inTour()
        ? 'Practice edits stay in this tab.'
        : T.me
          ? 'Changes save to the team workspace.'
          : 'Edits save in this browser.',
      'sub',
    ),
  );
}
const shareData = () =>
  L.priority(S).map((d) => ({
    id: d.id,
    q: d.q,
    o: d.o.map(([label], i) => (d.blocked?.includes(i) ? null : label)),
  }));
const sampleReply = { orders: '1', pages: '0', editing: '0' };
const hasSampleReply = () =>
  S.sampleApplied &&
  Object.entries(sampleReply).every(
    ([key, answer]) => S.decisions.find((d) => d.id === key)?.choice === Number(answer),
  );
function tryReply() {
  if (!inTour() || tab !== 'Ask') return;
  L.applyReply(S.decisions, L.replyCode(sampleReply));
  S.sampleApplied = true;
  redraw();
  scrollTo(0, 0);
  app.querySelector('.wayfinding button:last-child').focus({ preventScroll: true });
  msg('Sample reply applied.');
}
function askView() {
  if (inTour()) {
    const answered = hasSampleReply();
    return box(
      'narrow',
      box(
        'panel sample-reply',
        text('Example question', 'label'),
        h('How should customers order?'),
        text('The bakery can take orders in person, through WhatsApp or with an online cart.'),
        el(
          'blockquote',
          {},
          '“One page is enough for us. Please add a WhatsApp button for orders. We’ll ask you to update the menu.”',
        ),
        answered
          ? text('Three answers applied. Check the ordering decision in your brief.', 'success')
          : null,
      ),
      box('panel', editor('questions', 'Remaining questions', 6)),
    );
  }
  const data = shareData(),
    code = el('input', { placeholder: 'Paste the client reply code (DR1…)', maxLength: 8000 });
  const url = () => location.origin + '/#c=' + L.pack(data);
  const note = el('pre', { className: 'client-preview' }, L.clientNote(S));
  const draft = editor('questions', 'Questions to send', 6);
  draft.querySelector('textarea').addEventListener('input', () => {
    note.textContent = L.clientNote(S);
  });
  return box(
    'narrow',
    box(
      'panel',
      h('Check with the client'),
      text(
        'Send a short summary or let the client choose answers on a link. Nothing is sent automatically.',
      ),
      draft,
      box(
        'actions',
        btn('Copy client summary', copyClient, false, 'copy'),
        btn('Copy questions', () => copy(L.edited(S, 'questions')), true),
      ),
      el('details', {}, el('summary', {}, 'Preview client summary'), note),
    ),
    box(
      'panel',
      h('Let the client choose', 3),
      text(
        'The link contains only the questions and options below. Your message edits and team notes stay out of it.',
        'sub',
      ),
      ...data.map((d) =>
        box('card-question', el('b', {}, d.q), text(d.o.filter(Boolean).join('  /  '), 'sub')),
      ),
      data.length
        ? box(
            'actions',
            btn('Copy choice card link', () => copy(url()), false, 'link'),
            btn('Preview cards', () => window.open(url(), '_blank', 'noopener'), true),
          )
        : text('No pending choice cards.', 'success'),
      el('hr'),
      h('Apply a reply', 3),
      code,
      btn('Apply reply', () => {
        const n = L.applyReply(S.decisions, code.value);
        if (!n) return msg('No new choices in this reply.');
        (S.log ??= []).push(new Date().toLocaleString() + ' · ' + n + ' client answers applied');
        redraw();
        msg(n + ' answers added. Open Brief to check the result.');
      }),
    ),
  );
}
function briefView() {
  const items = L.deliverables(S),
    full = () => L.fullBrief(S);
  const verify = () =>
    !['questions', 'body'].some((k) => L.stale(S, k)) ||
    confirm('Some manual edits predate a scope change. Share those edits as written?');
  const check = items.map((p) =>
    el(
      'label',
      { className: 'row check' },
      el('input', {
        type: 'checkbox',
        checked: !!p.done,
        onchange: (e) => {
          p.done = e.target.checked;
          for (const t of S.tasks || [])
            if (t.key && t.origin === p.text) {
              t.done = p.done;
              t.state = p.done ? 'Done' : 'To do';
            }
          save();
        },
      }),
      p.text,
    ),
  );
  return box(
    'split',
    box(
      'panel',
      h('Deliverables', 2),
      text('Tick completed work or assign it to a teammate.', 'sub'),
      ...check,
      !items.length ? text('Confirm a deliverable or feature in Review.', 'notice') : null,
      box(
        'actions',
        inTour() ? null : btn('Assign tasks', () => go('Tasks'), true, 'check'),
        btn('Edit points', () => go('Review'), 'soft mini'),
      ),
    ),
    box(
      'panel',
      editor('body', 'Editable brief', 13),
      text(
        'The full export adds the checklist, unclear wording, open questions and masked request.',
        'sub',
      ),
      box(
        'actions',
        btn(
          'Copy full brief',
          () => {
            if (verify()) copy(full());
          },
          false,
          'copy',
        ),
        btn(
          'Download .md',
          () => {
            if (verify()) M.download('brief.md', full(), 'text/markdown');
          },
          true,
        ),
        btn(
          'Print / PDF',
          () => {
            if (verify()) {
              $('print').textContent = full();
              window.print();
            }
          },
          true,
        ),
        inTour()
          ? null
          : btn(
              'Email brief',
              () => {
                if (verify()) {
                  if (full().length > 1500)
                    return msg('This brief is long. Download it and attach the file to your email.');
                  location.href = 'mailto:?subject=Project%20brief&body=' + encodeURIComponent(full());
                }
              },
              true,
            ),
      ),
      el(
        'details',
        {
          ontoggle: (e) => {
            if (e.target.open) e.target.querySelector('pre').textContent = full();
          },
        },
        el('summary', {}, 'Preview full export'),
        el('pre', {}, full()),
      ),
    ),
  );
}
function changeView() {
  const p = S;
  const change = el('textarea', {
    rows: 5,
    value: p.later || '',
    placeholder: 'For example, “We also need a cart and online payment.”',
    maxLength: 5000,
  });
  const result = el('pre', {}, S.impact || '');
  const rate = el('input', {
    type: 'number',
    min: 0,
    value: S.rate || '',
    placeholder: 'Optional rate in ₹ per hour',
  });
  const reset = () => {
    result.textContent = '';
    delete p.impact;
  };
  change.oninput = reset;
  rate.oninput = () => {
    reset();
    p.rate = Math.max(0, Number(rate.value));
    save();
  };
  const compare = btn(
    'Compare with brief',
    async () => {
      const later = await analyze(change.value, p.type, p.mode === 'ai' ? 'ai' : 'local');
      p.later = later.text;
      change.value = p.later;
      p.impact = L.impact(p, later);
      result.textContent = p.impact;
      if (S === p) save();
    },
    false,
    'fork',
  );
  return box(
    'panel narrow',
    h('Check a scope change'),
    text(
      'Compare a later message with your decisions. New wording needs review. This leaves your existing brief intact.',
    ),
    change,
    el('label', {}, 'Hourly rate (optional)', rate),
    compare,
    box('row', result),
    btn(
      'Copy review',
      () => (result.textContent ? copy(result.textContent) : msg('Compare the messages first.')),
      true,
    ),
  );
}
function tracking() {
  return box(
    'panel narrow',
    h('Project tracking'),
    el('label', {}, 'Stage', B.stageSelect(S, el, redraw)),
    T.me
      ? el(
          'label',
          {},
          'Owner',
          select('Owner', [['', 'No owner'], ...T.me.members.map((m) => [m, m])], S.owner, (v) => {
            S.owner = v;
            redraw();
          }),
        )
      : null,
    text('Selected options total ' + M.estimate(S) + ' estimated hours.'),
    el(
      'label',
      {},
      'Project name',
      el('input', {
        value: S.name || '',
        maxLength: 100,
        onchange: (e) => {
          S.name = e.target.value.trim();
          redraw();
        },
      }),
    ),
    el(
      'label',
      {},
      'Actual hours spent',
      el('input', {
        type: 'number',
        min: 0,
        value: S.actual || '',
        onchange: (e) => {
          S.actual = Math.max(0, +e.target.value);
          redraw();
        },
      }),
    ),
    el(
      'label',
      {},
      'Reviewed by',
      el('input', {
        value: S.reviewer || '',
        oninput: (e) => {
          S.reviewer = e.target.value;
          save();
        },
      }),
    ),
    el(
      'label',
      {},
      'Pick a deadline to download a calendar event',
      el('input', {
        type: 'date',
        onchange: (e) => {
          if (e.target.value)
            M.download('deadline.ics', L.ics(e.target.value, 'Project deadline'), 'text/calendar');
        },
      }),
    ),
    btn('Export project JSON', () => exportFile(S), true),
    box('row', h('Client reply log', 3), el('pre', {}, S.log?.join('\n') || 'No replies yet.')),
    h('Workspace insights', 3),
    el('pre', {}, M.insights()),
  );
}
function review() {
  if (!S) return;
  S.decisions.forEach(L.recalculate);
  const demo = inTour();
  const team = T.me && !demo;
  const same = app.dataset.view === location.hash;
  const open = same ? [...app.querySelectorAll('details[open][id]')].map((d) => d.id) : [];
  const focusLabel =
    same && document.activeElement?.matches('select')
      ? document.activeElement.getAttribute('aria-label')
      : null;
  app.dataset.view = location.hash;
  if (!demo) Live.view(S.id);
  if (team && tab === 'Review') X.reset(S.id);
  const ctx = { el, btn, msg, copy, save, go, update: redraw };
  if (team && tab === 'Tasks' && !same) {
    const project = S;
    const members = JSON.stringify(T.me.members);
    T.req('/api/me')
      .then((info) => {
        if (S !== project || tab !== 'Tasks' || !T.me || members === JSON.stringify(info.members)) return;
        T.me.members = info.members;
        review();
      })
      .catch(() => msg('Member list unavailable. Showing the last known list.'));
  }
  if (tab !== 'Team') T.panel.load = null;
  const views = {
    Review: reviewView,
    Compare: compareView,
    Ask: askView,
    Brief: briefView,
    Changes: changeView,
    Track: tracking,
    Tasks: () => box('panel narrow', ...tasks(S, { ...ctx, members: T.me?.members || [] })),
  };
  if (team) {
    views.Team = () => box('panel narrow', ...T.panel(S, ctx));
    views.History = () =>
      box(
        'panel narrow',
        h('Version history'),
        ...X.history(S, {
          ...ctx,
          replace: (old) => {
            S = { ...old, id: S.id, v: S.v };
            redraw();
          },
        }),
      );
  }
  if (!Object.hasOwn(views, tab)) tab = 'Review';
  document.title = (demo ? 'Guided tour · ' : '') + NAMES[tab] + ' · Doraha';
  const title = L.titleFor(S);
  const head = box(
    'proj',
    box(
      'title',
      h(demo ? 'Bakery website' : title.slice(0, 63) + (title.length > 63 ? '…' : ''), 1),
      demo
        ? null
        : box(
            'line',
            tag(L.labels[S.type]),
            tag(
              S.mode === 'demo'
                ? 'Saved example'
                : S.used || (S.mode === 'manual' ? 'Manual review' : 'Local rules'),
              'Confirmed',
            ),
            text(
              L.priority(S).length
                ? L.priority(S).length +
                    (L.priority(S).length === 1 ? ' question to start' : ' questions to start')
                : 'Review choices',
              'sub',
              'span',
            ),
          ),
    ),
    demo ? null : nav.projectTools(tab, views),
  );
  const recovery = !demo && M.conflict(S.id);
  const hasSample = demo && hasSampleReply();
  app.replaceChildren(
    ...[
      head,
      nav.bar(tab),
      nav.coach(tab, demo, hasSample),
      recovery
        ? box(
            'warn',
            'A save failed. Export the unsaved version before continuing. ',
            btn('Export my copy', () => exportFile(recovery), true),
          )
        : null,
      S.warning ? text(S.warning, 'warn') : null,
      views[tab](),
      nav.controls(
        tab,
        demo,
        demo ? 'Review' : resume(S),
        demo && tab === 'Ask' && !hasSample ? tryReply : null,
      ),
    ].filter(Boolean),
  );
  for (const id of open) {
    const d = $(id);
    if (d?.tagName === 'DETAILS') d.open = true;
  }
  if (focusLabel)
    [...app.querySelectorAll('select')]
      .find((x) => x.getAttribute('aria-label') === focusLabel)
      ?.focus({ preventScroll: true });
}
function cards(data, submit) {
  if (
    !Array.isArray(data) ||
    !data.length ||
    data.length > 3 ||
    !data.every(
      (d) =>
        d && typeof d.id === 'string' && typeof d.q === 'string' && Array.isArray(d.o) && d.o.length < 100,
    )
  )
    throw Error('Invalid card link.');
  const answers = Object.create(null),
    name = el('input', {
      placeholder: submit ? 'Your name (required)' : 'Your name (optional)',
      maxLength: 60,
    }),
    agree = el('input', { type: 'checkbox' }),
    result = box('');
  const blocks = data.map((d, index) => {
    const other = el('input', {
      placeholder: 'Something else',
      maxLength: 240,
      oninput: (e) => {
        if (e.target.value.trim()) answers[d.id] = '~' + e.target.value;
        else delete answers[d.id];
        paint();
      },
    });
    const bs = [...d.o, 'Not sure'].map((o, i) =>
      o === null
        ? null
        : btn(
            o,
            () => {
              answers[d.id] = i === d.o.length ? 'u' : String(i);
              other.value = '';
              paint();
            },
            true,
            d.id === 'orders' ? ['shop', 'chat', 'cart'][i] : ['file', 'grid', 'fork'][i],
          ),
    );
    const paint = () => {
      result.replaceChildren();
      bs.forEach((b, i) => {
        if (!b) return;
        const chosen = answers[d.id] === (i === d.o.length ? 'u' : String(i));
        b.className = chosen ? '' : 'alt';
        b.setAttribute('aria-pressed', chosen);
      });
    };
    return box(
      'panel',
      text('Question ' + (index + 1) + ' of ' + data.length, 'eyebrow'),
      h(d.q),
      box('fork', ...bs),
      el('label', {}, 'Other · write your answer', other),
    );
  });
  const send = btn(submit ? 'Send my answers' : 'Make my reply code', async () => {
    if (data.some((d) => !answers[d.id])) return msg('Answer every question or select Not sure.');
    if (submit) {
      await T.req(submit, { name: name.value, agree: agree.checked, answers });
      app.replaceChildren(text('Your answers have been sent.', 'success'));
      return;
    }
    const code = L.replyCode(name.value ? { ...answers, _by: name.value } : answers);
    result.replaceChildren(
      text('Send this code to the person who shared the questions.', 'notice'),
      el('pre', { className: 'row' }, code),
      btn('Copy reply code', () => copy(code), true, 'copy'),
    );
    result.scrollIntoView({ block: 'nearest' });
  });
  app.replaceChildren(
    box(
      'narrow',
      h('Choose the project scope', 1),
      text('Pick an option, write your own answer or select Not sure.'),
      ...blocks,
      name,
      submit ? el('label', { className: 'check row' }, agree, 'I agree these choices are correct.') : null,
      send,
      result,
    ),
  );
}
async function sync() {
  if (
    inTour() ||
    location.hash.startsWith('#/tour/') ||
    !T.me ||
    M.hasPending() ||
    location.hash === '#/login' ||
    /^#[cs]=/.test(location.hash)
  )
    return;
  const focused = () => ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
  if (focused()) {
    document.activeElement.addEventListener('blur', () => setTimeout(sync, 350), { once: true });
    return;
  }
  await M.refresh();
  if (inTour() || location.hash.startsWith('#/tour/') || M.hasPending() || focused()) return;
  if (location.hash === '#/projects') projects();
  if (!S) return;
  const p = M.projects().find((p) => p.id === S.id);
  if (!p) {
    location.hash = '#/projects';
    return;
  }
  if (p.v > S.v) {
    S = p;
    review();
    msg('Updated from the team workspace.');
  }
}
async function route() {
  msg('');
  const current = ++turn;
  const hash = location.hash;
  help.close();
  $('toolbox').close();
  readDraft = null;
  if (S && !inTour() && T.me && M.hasPending()) await M.flush(S.id);
  if (current !== turn) return;
  document.title = 'Doraha · Project brief studio';
  S = null;
  Live.view('');
  T.panel.load = null;
  scrollTo(0, 0);
  try {
    const tour = /^#\/tour\/(\w+)$/.exec(hash);
    if (tour) {
      acknowledge();
      return openProject(loadPractice(), tour[1], true);
    }
    if (completed) {
      completed = false;
      msg('Tour complete. Practice changes were discarded.', 3000);
    }
    if (hash.startsWith('#s=') || hash.startsWith('#c=')) {
      utilities(true);
      if (hash.startsWith('#c=')) return cards(L.unpack(hash.slice(3)));
      const url = '/api/share/' + hash.slice(3);
      return cards((await T.req(url)).questions, url);
    }
    if (hash.startsWith('#reset=')) {
      utilities(true);
      const pw = el('input', { type: 'password', placeholder: 'New password, 8 or more characters' });
      app.replaceChildren(
        box(
          'auth',
          h('Reset password'),
          pw,
          btn('Save password', async () => {
            await T.req('/api/reset', { token: hash.slice(7), password: pw.value });
            location.hash = '#/login';
          }),
        ),
      );
      return;
    }
    if (current !== turn) return;
    if (!T.me && (hash === '#/login' || hash.startsWith('#join='))) {
      utilities(true);
      await T.signIn(app, el, btn, msg, status.mail);
      location.replace('/#/projects');
      location.reload();
      return;
    }
    utilities();
    if (T.me) await M.refresh();
    else M.guests();
    if (current !== turn) return;
    if (hash === '#/activity' && T.me) {
      const feed = await B.activity(el);
      if (current !== turn) return;
      document.title = 'Team activity · Doraha';
      app.replaceChildren(...feed);
      return;
    }
    if (hash === '#/projects') return projects();
    const m = /^#\/p\/(\d+)\/(\w+)$/.exec(hash);
    if (m) {
      const p = M.projects().find((p) => String(p.id) === m[1]);
      if (p) return openProject(p, m[2], true);
      msg('Project unavailable on this device or account.');
      return projects();
    }
    home();
  } catch (err) {
    app.replaceChildren(
      box(
        'panel',
        h('Unable to open this view'),
        text(err.message),
        btn('Go home', () => (location.hash = '#/')),
      ),
    );
  }
}
async function init() {
  try {
    status = await T.req('/api/status');
  } catch {}
  if (status.signedIn && !/^#[cs]=/.test(location.hash)) await T.check();
  if (T.me)
    Live.start({
      sync: () => sync().catch(() => {}),
      comment: () => {
        T.panel.load?.();
        X.reload();
      },
      toast: msg,
      feed: () => {
        if (location.hash === '#/activity') route();
      },
    });
  addEventListener('hashchange', route);
  addEventListener('pagehide', () => {
    if (S && T.me && !inTour()) M.flush(S.id);
  });
  route();
}
init();
