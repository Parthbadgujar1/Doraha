import * as L from './lib.js';
import { typing } from './live.js';
import { flush } from './modules.js';
export async function req(url, data, method) {
  const r = await fetch(
      url,
      data || method
        ? {
            method: method || 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(data || {}),
          }
        : undefined,
    ),
    j = await r.json();
  if (!r.ok) throw Object.assign(Error(j.error), { status: r.status });
  return j;
}
export let me = null;
export async function check() {
  try {
    me = await req('/api/me');
  } catch {
    me = null;
  }
  return me;
}
export async function signIn(app, el, btn, msg, mail = false) {
  await new Promise((done) => {
    const f = (label, type) => {
      const i = el('input', { type, placeholder: label });
      i.setAttribute('aria-label', label);
      return i;
    };
    const name = f('Your name (new accounts)', 'text'),
      email = f('Email', 'email'),
      pw = f('Password, 8 or more characters', 'password'),
      code = f('Team code (only to join a teammate)', 'text');
    code.value = /^#join=([a-f0-9]+)$/.exec(location.hash)?.[1] || '';
    const forgot = btn(
      'Forgot password?',
      async () => {
        try {
          await req('/api/forgot', { email: email.value });
          msg('If that account exists, a reset link has been sent.');
        } catch (e) {
          msg(e.message);
        }
      },
      true,
    );
    const go = (path) => async () => {
      try {
        await req(path, { name: name.value, email: email.value, password: pw.value, code: code.value });
        me = await req('/api/me');
        msg('');
        done();
      } catch (e) {
        msg(e.message);
      }
    };
    app.replaceChildren(
      el(
        'div',
        { className: 'auth' },
        el('h2', { textContent: 'Sign in' }),
        email,
        pw,
        btn('Sign in', go('/api/login')),
        mail ? forgot : null,
        el('h2', { textContent: 'New here?' }),
        el('p', {
          textContent:
            'Use the email and password above, then add your name. Leave the team code blank to create a team.',
        }),
        name,
        code,
        btn('Create account', go('/api/register'), true),
        el('p', {}, el('a', { href: '#/', textContent: 'Continue as guest' })),
      ),
    );
  });
}
export function panel(S, { el, btn, msg, copy, update }) {
  const base = '/api/projects/' + S.id,
    thread = el('div'),
    answers = el('div'),
    text = el('input', { placeholder: 'Write a comment', oninput: typing }),
    hook = el('input', { placeholder: 'Slack incoming webhook address' }),
    client = el('input', {
      type: 'email',
      placeholder: 'Client email (optional, for the link and a reminder)',
    }),
    friend = el('input', { type: 'email', placeholder: 'Teammate email' });
  const attempt = (f) => async () => {
    try {
      await f();
    } catch (e) {
      msg(e.message);
    }
  };
  const load = async () => {
    if (!thread.isConnected || !(await flush(S.id))) return;
    const j = await req(base + '/comments');
    thread.replaceChildren(
      ...j.comments
        .filter((c) => !c.decision)
        .map((c) =>
          el('p', {
            className: 'row',
            textContent: `${c.name}, ${new Date(c.at).toLocaleString()}: ${c.text}`,
          }),
        ),
    );
    answers.replaceChildren(
      ...j.replies.map((r) =>
        el(
          'div',
          { className: 'row Confirmed' },
          `${r.name} agreed to these choices on ${new Date(r.at).toLocaleString()}. `,
          btn(
            'Apply to brief',
            attempt(async () => {
              const n = L.applyReply(S.decisions, L.replyCode(JSON.parse(r.answers)));
              if (
                n &&
                S.stage === 'Waiting on client' &&
                L.relevant(S.decisions).every((d) => d.choice !== null)
              )
                S.stage = 'Agreed';
              update();
              msg(n + ' answers applied.');
            }),
            true,
          ),
        ),
      ),
    );
  };
  setTimeout(attempt(load), 400);
  panel.load = attempt(load);
  return [
    el('h2', { textContent: 'Team: ' + me.team }),
    el('p', { textContent: 'Invite code: ' + me.code }),
    friend,
    btn(
      'Invite by email',
      attempt(async () => {
        const j = await req('/api/invite', { email: friend.value });
        if (j.sent) msg('Invitation sent.');
        else {
          copy(j.link);
          msg('Email is not set up, so the invite link was copied.');
        }
      }),
      true,
    ),
    thread,
    text,
    btn(
      'Post comment',
      attempt(async () => {
        await req(base + '/comments', { text: text.value });
        text.value = '';
        await load();
      }),
    ),
    el('h2', { textContent: 'Client sign-off' }),
    client,
    btn(
      'Copy client sign-off link',
      attempt(async () => {
        if (!(await flush(S.id))) throw Error('Save the project before sharing.');
        const j = await req(base + '/share', {
          questions: L.priority(S).map((d) => ({
            id: d.id,
            q: d.q,
            o: d.o.map((o, i) => (d.blocked?.includes(i) ? null : o[0])),
          })),
          email: client.value,
        });
        await copy(location.origin + '/#s=' + j.token);
        if (client.value && !j.sent) msg('Email unavailable. Share the copied link directly.');
        S.stage = 'Waiting on client';
        update();
      }),
    ),
    btn(
      'Revoke active link',
      attempt(async () => {
        await req(base + '/revoke', {});
        msg('Link closed.');
      }),
      true,
    ),
    answers,
    el('h2', { textContent: 'Slack' }),
    btn(
      'Send brief to Slack',
      attempt(async () => {
        if (!confirm('Send this brief and its masked source message to the team Slack channel?')) return;
        await req(base + '/slack', { text: L.fullBrief(S) });
        msg('Sent.');
      }),
    ),
    ...(me.owner
      ? [
          hook,
          btn(
            'Save Slack address',
            attempt(async () => {
              await req('/api/hook', { url: hook.value });
              msg('Saved.');
            }),
            true,
          ),
        ]
      : []),
  ];
}
