// The four stages of a brief are independent of project management and permissions.
export const steps = ['Review', 'Compare', 'Ask', 'Brief'];
export const names = {
  Review: 'Review',
  Compare: 'Compare',
  Ask: 'Ask client',
  Brief: 'Brief',
  Changes: 'Changes',
  Tasks: 'Tasks',
  Track: 'Tracking',
  Team: 'Team',
  History: 'History',
};
const instructions = {
  Review: 'Open a line for evidence. Check the first three questions before estimating.',
  Compare: 'Find the biggest difference in hours. Ask the client about that choice first.',
  Ask: 'Check the message before sharing. You can draft the brief while you wait for a reply.',
  Brief: 'Check the deliverables, edit the draft and copy or export the whole brief.',
};
const lessons = {
  Review: [
    'Check the client’s words',
    'The bakery needs a menu. “Modern” and “ASAP” need clarification. Try highlighting the menu request in the original message.',
  ],
  Compare: [
    'Spot the expensive assumption',
    'Compare the first row. How much work would you add by assuming the bakery needs online checkout?',
  ],
  Ask: [
    'Practice with a reply',
    'In a real project, send a choice link and paste the reply code here. Select Try sample reply to apply the bakery’s answers. Nothing will be sent.',
  ],
  Brief: [
    'Make the brief your own',
    'Try changing a line in the draft. Copy full brief includes the checklist and open questions. Finish the tour to return to your work.',
  ],
};
const tools = {
  Changes: ['fork', 'Compare a new client message with the current scope.'],
  Tasks: ['check', 'Assign work and share the context, inputs and checks for each task.'],
  Track: ['clock', 'Edit project details, record hours or export a backup.'],
  Team: ['chat', 'Invite teammates, comment and request sign-off.'],
  History: ['file', 'Inspect or restore an earlier team version.'],
};
const welcomeKey = 'doraha.intro.v1';
export function isNew() {
  try {
    return !localStorage.getItem(welcomeKey);
  } catch {
    return true;
  }
}
export function acknowledge() {
  try {
    localStorage.setItem(welcomeKey, 'seen');
  } catch {}
}
const stepKey = (id) => 'doraha.last-step.' + id;
export function remember(id, step) {
  if (steps.includes(step))
    try {
      localStorage.setItem(stepKey(id), step);
    } catch {}
}
export function resume(p) {
  try {
    const step = localStorage.getItem(stepKey(p.id));
    if (steps.includes(step)) return step;
  } catch {}
  return 'Review';
}
export function navigation({
  el,
  box,
  h,
  btn,
  text,
  icon,
  go,
  startTour,
  exitTour,
  home,
  finish,
  guide,
  dialog,
}) {
  const arrow = (b, which = 'right') => {
    const svg = icon('arrow');
    if (which === 'left') {
      svg.classList.add('reverse');
      b.prepend(svg);
    } else b.append(svg);
    return b;
  };
  function welcome() {
    const invite = box(
      'tour-invite',
      box(
        'tour-copy',
        el('strong', {}, 'First time here?'),
        text('Try the four steps with a sample bakery request.', 'sub'),
      ),
      box(
        'line',
        btn('Start guided tour', startTour, 'tour-start', 'play'),
        btn(
          'Skip',
          () => {
            acknowledge();
            invite.remove();
          },
          'soft mini',
        ),
      ),
    );
    return invite;
  }
  function showGuide(step, demo) {
    const close = () => guide.close();
    const head = box('grid-title', h('How to build a brief'), btn('Close', close, 'soft mini'));
    head.querySelector('h2').id = 'guide-title';
    const items = steps.map((key, i) => {
      const label = box('guide-description', el('b', {}, names[key]), text(instructions[key], '', 'small'));
      const row = step
        ? btn(
            '',
            () => {
              close();
              go(key);
            },
            'guide-item',
          )
        : box('guide-item');
      row.append(box('step-number', String(i + 1)), label);
      if (step) {
        row.setAttribute('aria-label', names[key]);
        row.append(icon('arrow'));
      }
      if (key === step) row.setAttribute('aria-current', 'step');
      return row;
    });
    const action = demo
      ? btn('Continue tour', close)
      : btn(
          'Start guided tour',
          () => {
            close();
            startTour();
          },
          false,
          'play',
        );
    guide.replaceChildren(
      head,
      text(
        step
          ? 'Choose a step to open it in this brief.'
          : 'Paste a message or use an example, then select Review request.',
        'sub',
      ),
      action,
      box('guide-list', ...items),
      text(
        'Open Project tools for changes, tasks and tracking. Team and History are available when signed in.',
        'sub',
      ),
    );
    guide.showModal();
  }
  function showTools(step, views) {
    const close = () => dialog.close();
    const head = box('grid-title', h('Project tools'), btn('Close', close, 'soft mini'));
    head.querySelector('h2').id = 'tools-title';
    const items = Object.entries(tools)
      .filter(([key]) => Object.hasOwn(views, key))
      .map(([key, [ic, note]]) => {
        const b = btn(
          '',
          () => {
            close();
            go(key);
          },
          'guide-item',
        );
        b.setAttribute('aria-label', names[key]);
        b.append(
          box('step-number', icon(ic)),
          box('guide-description', el('b', {}, names[key]), text(note, '', 'small')),
          icon('arrow'),
        );
        if (key === step) b.setAttribute('aria-current', 'page');
        return b;
      });
    dialog.replaceChildren(head, box('guide-list', ...items));
    dialog.showModal();
  }
  function bar(step) {
    const nav = el('nav', { className: 'stepper' });
    nav.setAttribute('aria-label', 'Brief steps');
    steps.forEach((key, i) => {
      const b = btn('', () => go(key), 'step-link');
      const num = box('step-number', String(i + 1));
      num.setAttribute('aria-hidden', 'true');
      b.append(num, el('span', {}, names[key]));
      b.setAttribute('aria-label', names[key]);
      if (step === key) b.setAttribute('aria-current', 'step');
      nav.append(b);
    });
    return nav;
  }
  function coach(step, demo, hasSample) {
    const i = steps.indexOf(step);
    if (i < 0) return box('cue', el('b', {}, names[step]), text(tools[step][1]));
    const label = `${demo ? 'Guided tour  ·  ' : ''}Step ${i + 1} of 4`;
    if (!demo) return box('cue', el('b', {}, label), text(instructions[step]));
    let [title, tip] = lessons[step];
    if (step === 'Compare' && hasSample) {
      title = 'See what changed';
      tip = 'The client picked WhatsApp ordering. Its estimate now appears in all three scopes.';
    }
    if (step === 'Brief' && hasSample) {
      title = 'Check the client’s answer';
      tip =
        'Find “WhatsApp button” in the draft. Edit the brief if needed, then select Finish tour to return to your work.';
    }
    if (step === 'Ask' && hasSample) {
      title = 'Reply applied';
      tip = 'The sample client chose WhatsApp ordering. Open Brief to see the updated decision.';
    }
    return box(
      'coach',
      box('guide-mark', icon(['menu', 'fork', 'chat', 'file'][i])),
      box('guide-description', text(label, 'tour-label'), h(title, 3), text(tip)),
      btn('Exit tour', () => exitTour(false), 'soft mini'),
    );
  }
  function projectTools(step, views) {
    const b = btn('Project tools', () => showTools(step, views), 'alt tools-button', 'grid');
    if (!steps.includes(step)) b.classList.add('current-tool');
    b.setAttribute('aria-haspopup', 'dialog');
    return b;
  }
  function controls(step, demo, backTo, tryReply) {
    const i = steps.indexOf(step);
    if (i < 0)
      return box(
        'wayfinding',
        arrow(
          btn('Back to ' + names[backTo], () => go(backTo), 'alt'),
          'left',
        ),
      );
    const prev =
      i > 0 ? btn('Back', () => go(steps[i - 1]), 'alt') : demo ? null : btn('New request', home, 'alt');
    const next = tryReply
      ? btn('Try sample reply', tryReply, false, 'chat')
      : i < steps.length - 1
        ? btn('Next · ' + names[steps[i + 1]], () => go(steps[i + 1]))
        : demo
          ? btn('Finish tour', () => exitTour(true))
          : btn('Done · Projects', finish);
    return box(
      'wayfinding',
      prev ? arrow(prev, 'left') : el('span'),
      text(`Step ${i + 1} of 4`, 'progress-text', 'span'),
      tryReply ? next : arrow(next),
    );
  }
  return { welcome, showGuide, projectTools, bar, coach, controls };
}
