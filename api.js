import { DatabaseSync } from 'node:sqlite';
import { mail, appUrl } from './mail.js';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { validProject } from './public/lib.js';
const mount = process.env.RAILWAY_VOLUME_MOUNT_PATH;
const railway = !!process.env.RAILWAY_ENVIRONMENT_ID;
const path = process.env.DB_PATH || (mount ? join(mount, 'doraha.db') : 'doraha.db');
const outside = mount && relative(resolve(mount), resolve(path)).startsWith('..');
export const teamsEnabled = !railway || !!(mount && !outside && path !== ':memory:');
if (teamsEnabled && path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
const db = new DatabaseSync(teamsEnabled ? path : ':memory:');
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
export function ready() {
  try {
    return db.prepare('SELECT 1 FROM teams LIMIT 1').all().length >= 0;
  } catch {
    return false;
  }
}
export function shutdown() {
  for (const s of streams) s.res.end();
  db.close();
}
db.exec(`create table if not exists teams(id integer primary key,name text,code text unique,hook text);
create table if not exists users(id integer primary key,team int,name text,email text unique,salt text,hash text,owner int);
create table if not exists sessions(token text primary key,user int,expires int);
create table if not exists projects(team int,id text,data text,v int,share text,questions text,primary key(team,id));
create table if not exists comments(id integer primary key,team int,project text,name text,text text,at text);
create table if not exists activity(id integer primary key,team int,project text,name text,what text,at text);
create table if not exists replies(id integer primary key,team int,project text,name text,answers text,at text)`);
db.exec(`create table if not exists history(id integer primary key,team int,project text,data text,name text,at text);
create table if not exists resets(token text primary key,user int,expires int)`);
for (const c of [
  'comments add column decision text',
  'projects add column shared_at int',
  'projects add column client_email text',
  'projects add column reminded int',
])
  try {
    db.exec('alter table ' + c);
  } catch {}
const one = (q, ...a) => db.prepare(q).get(...a),
  all = (q, ...a) => db.prepare(q).all(...a),
  run = (q, ...a) => db.prepare(q).run(...a);
const sha = (s) => createHash('sha256').update(s).digest('hex'),
  rand = (n) => randomBytes(n).toString('hex');
const streams = new Set(),
  now = () => new Date().toISOString();
const emit = (team, msg, skip) =>
  streams.forEach(
    (s) => s.team === team && s.sid !== skip && s.res.write(`data: ${JSON.stringify(msg)}\n\n`),
  );
const tell = (team, type, id, by) => emit(team, { type, id, by });
const presence = (team) =>
  emit(team, {
    type: 'presence',
    people: [...streams].filter((s) => s.team === team).map((s) => ({ name: s.name, project: s.project })),
  });
function log(team, project, name, what) {
  if (
    one(
      'select 1 from activity where team=? and project=? and name=? and what=? and at>?',
      team,
      project,
      name,
      what,
      new Date(Date.now() - 300000).toISOString(),
    )
  )
    return;
  run(
    'insert into activity(team,project,name,what,at) values(?,?,?,?,?)',
    team,
    project,
    name,
    what,
    now(),
  );
  emit(team, { type: 'activity' });
}
export async function remind() {
  const due = all(
    'select * from projects where share is not null and reminded is null and shared_at<?',
    Date.now() - Number(process.env.REMIND_HOURS || 48) * 36e5,
  );
  for (const p of due) {
    run('update projects set reminded=1 where team=? and id=?', p.team, p.id);
    const sent =
      p.client_email &&
      (await mail(
        p.client_email,
        'Reminder: a few project questions are waiting',
        `Please answer here: ${appUrl()}/#s=${p.share}`,
      ));
    log(
      p.team,
      p.id,
      'Doraha',
      sent ? 'emailed the client a reminder' : 'noticed the client has not replied. Send a reminder',
    );
  }
  return due.length;
}
setInterval(() => remind().catch((e) => console.error(e.message)), 36e5).unref();
export function user(req) {
  const t = /(?:^|; )sid=([a-f0-9]+)/.exec(req.headers.cookie || '')?.[1];
  return (
    t &&
    one(
      'select u.*,t.name team_name,t.code,t.hook from sessions s join users u on u.id=s.user join teams t on t.id=u.team where s.token=? and s.expires>?',
      sha(t),
      Date.now(),
    )
  );
}
async function body(req) {
  if (!String(req.headers['content-type']).startsWith('application/json')) throw Error('Send JSON.');
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 500000) throw Error('Too large.');
    chunks.push(c);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}
const str = (v, max, label) => {
  v = String(v ?? '').trim();
  if (!v || v.length > max) throw Error('Check the ' + label + '.');
  return v;
};
function session(req, res, id) {
  const t = rand(32);
  run('delete from sessions where expires<?', Date.now());
  run('insert into sessions values(?,?,?)', sha(t), id, Date.now() + 6048e5);
  res.setHeader(
    'set-cookie',
    `sid=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800` +
      (railway || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''),
  );
}
export async function api(req, res, path, ip, limited, send) {
  if (!path.startsWith('/api/') || ['/api/analyze', '/api/check', '/api/status'].includes(path))
    return false;
  const ok = (o = { ok: true }) => send(200, JSON.stringify(o)),
    fail = (c, m) => send(c, JSON.stringify({ error: m })),
    post = req.method === 'POST';
  try {
    if (post && (path === '/api/register' || path === '/api/login')) {
      if (limited('auth:' + ip)) return (fail(429, 'Too many attempts. Wait 10 minutes.'), true);
      const b = await body(req),
        email = str(b.email, 200, 'email').toLowerCase(),
        pw = str(b.password, 200, 'password');
      if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) throw Error('Check the email address.');
      let u = one('select * from users where email=?', email);
      if (path === '/api/login') {
        if (!u || !timingSafeEqual(Buffer.from(u.hash, 'hex'), scryptSync(pw, u.salt, 32)))
          throw Error('Email or password is wrong.');
      } else {
        if (u) throw Error('That email is already registered.');
        if (pw.length < 8) throw Error('Use at least 8 characters for the password.');
        const name = str(b.name, 60, 'name');
        let team = b.code ? one('select id from teams where code=?', String(b.code).trim())?.id : null;
        if (b.code && !team) throw Error('No team has that code.');
        const owner = team ? 0 : 1;
        team ??= Number(
          run('insert into teams(name,code) values(?,?)', name + "'s team", rand(6)).lastInsertRowid,
        );
        const salt = rand(16);
        u = {
          id: Number(
            run(
              'insert into users(team,name,email,salt,hash,owner) values(?,?,?,?,?,?)',
              team,
              name,
              email,
              salt,
              scryptSync(pw, salt, 32).toString('hex'),
              owner,
            ).lastInsertRowid,
          ),
        };
      }
      session(req, res, u.id);
      return (ok(), true);
    }
    if (post && path === '/api/forgot') {
      if (limited('auth:' + ip)) return (fail(429, 'Too many attempts.'), true);
      const u = one(
        'select * from users where email=?',
        String((await body(req)).email || '')
          .trim()
          .toLowerCase(),
      );
      if (u) {
        const t = rand(32);
        run('delete from resets where user=?', u.id);
        run('insert into resets values(?,?,?)', sha(t), u.id, Date.now() + 36e5);
        mail(
          u.email,
          'Reset your Doraha password',
          `This link works for one hour: ${appUrl()}/#reset=${t}`,
        );
      }
      return (ok(), true);
    }
    if (post && path === '/api/reset') {
      if (limited('auth:' + ip)) return (fail(429, 'Too many attempts.'), true);
      const b = await body(req),
        r = one('select * from resets where token=? and expires>?', sha(String(b.token)), Date.now()),
        pw = str(b.password, 200, 'password');
      if (!r) throw Error('This reset link has expired.');
      if (pw.length < 8) throw Error('Use at least 8 characters.');
      const salt = rand(16);
      run(
        'update users set salt=?,hash=? where id=?',
        salt,
        scryptSync(pw, salt, 32).toString('hex'),
        r.user,
      );
      for (const s of streams) if (s.user === r.user) s.res.end();
      run('delete from resets where user=?', r.user);
      run('delete from sessions where user=?', r.user);
      return (ok(), true);
    }
    const share = /^\/api\/share\/([a-f0-9]{32})$/.exec(path);
    if (share) {
      const p = one('select * from projects where share=?', share[1]);
      if (!p || Date.now() - p.shared_at > 14 * 86400000)
        return (fail(404, 'This link is no longer active.'), true);
      if (!post) return (ok({ questions: JSON.parse(p.questions) }), true);
      if (limited('share:' + ip)) return (fail(429, 'Too many replies.'), true);
      const b = await body(req);
      if (b.agree !== true) throw Error('Tick the agreement box.');
      const qs = JSON.parse(p.questions);
      if (
        !b.answers ||
        typeof b.answers !== 'object' ||
        Array.isArray(b.answers) ||
        !Object.keys(b.answers).length ||
        JSON.stringify(b.answers).length > 4000
      )
        throw Error('Answer the questions before submitting.');
      if (
        qs.some((q) => !(q.id in b.answers)) ||
        !Object.entries(b.answers).every(([id, v]) => {
          const q = qs.find((x) => x.id === id);
          return (
            q &&
            typeof v === 'string' &&
            (v === 'u' ||
              (v.startsWith('~') && v.slice(1).trim() && v.length <= 241) ||
              (/^\d+$/.test(v) && q.o[Number(v)] != null))
          );
        })
      )
        throw Error('Select one answer for every question.');
      if (!one('select 1 from projects where share=?', share[1])) throw Error('This link has been used.');
      run(
        'insert into replies(team,project,name,answers,at) values(?,?,?,?,?)',
        p.team,
        p.id,
        str(b.name, 60, 'name'),
        JSON.stringify(b.answers),
        now(),
      );
      run('update projects set share=null where share=?', share[1]);
      log(p.team, p.id, str(b.name, 60, 'name'), 'sent a client reply');
      tell(p.team, 'reply', p.id);
      return (ok(), true);
    }
    const u = user(req);
    if (!u) return (fail(401, 'Please sign in.'), true);
    if (path === '/api/me')
      return (
        ok({
          name: u.name,
          team: u.team_name,
          code: u.code,
          owner: !!u.owner,
          slack: !!u.hook,
          members: all('select name from users where team=?', u.team).map((x) => x.name),
        }),
        true
      );
    if (post && path === '/api/logout') {
      for (const s of streams) if (s.user === u.id) s.res.end();
      run('delete from sessions where user=?', u.id);
      return (ok(), true);
    }
    if (path === '/api/activity')
      return (
        ok(
          all('select project,name,what,at from activity where team=? order by id desc limit 100', u.team),
        ),
        true
      );
    if (path === '/api/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
      res.write(': hi\n\n');
      const s = { team: u.team, res, user: u.id, sid: rand(8), name: u.name, project: '' },
        beat = setInterval(() => res.write(': beat\n\n'), 25000);
      streams.add(s);
      res.write(`data: ${JSON.stringify({ type: 'hello', sid: s.sid })}\n\n`);
      presence(u.team);
      req.on('close', () => {
        clearInterval(beat);
        streams.delete(s);
        presence(u.team);
      });
      return true;
    }
    if (post && path === '/api/presence') {
      const b = await body(req),
        s = [...streams].find((x) => x.sid === b.sid && x.user === u.id);
      if (s) {
        const project = String(b.project || '').slice(0, 30);
        if (b.typing) emit(u.team, { type: 'typing', name: u.name, project }, s.sid);
        else {
          s.project = project;
          presence(u.team);
        }
      }
      return (ok(), true);
    }
    if (post && path === '/api/invite') {
      if (limited('mail:' + u.id)) return (fail(429, 'Too many emails. Wait 10 minutes.'), true);
      const email = str((await body(req)).email, 200, 'email'),
        link = appUrl() + '/#join=' + u.code;
      return (
        ok({
          sent: await mail(email, 'You are invited to a Doraha team', `Create your account here: ${link}`),
          link,
        }),
        true
      );
    }
    if (post && path === '/api/hook') {
      if (!u.owner) throw Error('Only the team owner can set Slack.');
      const h = String((await body(req)).url || '');
      if (h && !h.startsWith('https://hooks.slack.com/'))
        throw Error('Use a Slack incoming webhook address.');
      run('update teams set hook=? where id=?', h || null, u.team);
      return (ok(), true);
    }
    if (path === '/api/projects') {
      if (!post)
        return (
          ok(
            all('select data,v from projects where team=? order by rowid desc', u.team).map((r) => ({
              ...JSON.parse(r.data),
              v: r.v,
            })),
          ),
          true
        );
      const { data } = await body(req),
        id = str(data?.id, 30, 'project'),
        old = one('select v,data from projects where team=? and id=?', u.team, id);
      if (!/^\d{1,25}$/.test(id) || !validProject(data))
        throw Error('Invalid project. Check its content and try again.');
      if (!old && data.v != null)
        return (fail(409, 'Project was removed. Export your copy before leaving.'), true);
      const previous = old && JSON.parse(old.data);
      const revised = previous && previous.text !== data.text;
      data.requestChangedAt = revised ? now() : previous?.requestChangedAt;
      const keepOld = () => {
        const last = one('select at from history where team=? and project=? order by id desc', u.team, id);
        if (old && (revised || !last || Date.now() - Date.parse(last.at) > 60000)) {
          run(
            'insert into history(team,project,data,name,at) values(?,?,?,?,?)',
            u.team,
            id,
            old.data,
            u.name,
            now(),
          );
          run(
            'delete from history where team=? and project=? and id not in(select id from history where team=? and project=? order by id desc limit 30)',
            u.team,
            id,
            u.team,
            id,
          );
        }
      };
      if (old && old.v !== data.v)
        return (fail(409, 'A teammate saved first. Their version is now shown.'), true);
      keepOld();
      if (revised)
        run('update projects set share=null,client_email=null where team=? and id=?', u.team, id);
      const v = (old?.v || 0) + 1;
      run(
        'insert into projects(team,id,data,v) values(?,?,?,?) on conflict(team,id) do update set data=excluded.data,v=excluded.v',
        u.team,
        id,
        JSON.stringify(data),
        v,
      );
      const stage = data.stage || 'New';
      log(
        u.team,
        id,
        u.name,
        !old
          ? 'created a project'
          : (JSON.parse(old.data).stage || 'New') !== stage
            ? 'moved a project to ' + stage
            : 'updated a project',
      );
      tell(u.team, 'project', id);
      return (ok({ v }), true);
    }
    const m = /^\/api\/projects\/(\d+)(?:\/(\w+))?$/.exec(path),
      p = m && one('select * from projects where team=? and id=?', u.team, m[1]);
    if (!p) return (fail(404, 'Not found'), true);
    const [, id, action] = m;
    if (req.method === 'DELETE' && !action) {
      for (const t of ['comments', 'replies', 'history'])
        run(`delete from ${t} where team=? and project=?`, u.team, id);
      run('delete from projects where team=? and id=?', u.team, id);
      log(u.team, id, u.name, 'deleted a project');
      tell(u.team, 'project', id);
      return (ok(), true);
    }
    if (action === 'history')
      return (
        ok(all('select data,name,at from history where team=? and project=? order by id desc', u.team, id)),
        true
      );
    if (action === 'comments') {
      if (post) {
        const b = await body(req);
        run(
          'insert into comments(team,project,name,text,at,decision) values(?,?,?,?,?,?)',
          u.team,
          id,
          u.name,
          str(b.text, 1000, 'comment'),
          now(),
          b.decision ? String(b.decision).slice(0, 30) : null,
        );
        tell(u.team, 'comment', id, u.name);
        log(u.team, id, u.name, 'commented');
      }
      return (
        ok({
          comments: all(
            'select name,text,at,decision from comments where team=? and project=? order by id',
            u.team,
            id,
          ),
          replies: all(
            'select id,name,answers,at from replies where team=? and project=? and at>=? order by id',
            u.team,
            id,
            JSON.parse(p.data).requestChangedAt || '',
          ),
        }),
        true
      );
    }
    if (post && action === 'revoke') {
      run('update projects set share=null,client_email=null where team=? and id=?', u.team, id);
      return (ok(), true);
    }
    if (post && action === 'share') {
      const b = await body(req),
        q = b.questions,
        to = String(b.email || '')
          .trim()
          .slice(0, 200);
      if (!Array.isArray(q) || !q.length) throw Error('There is nothing left to ask.');
      if (
        q.length > 3 ||
        q.some(
          (x) =>
            !x ||
            typeof x.id !== 'string' ||
            typeof x.q !== 'string' ||
            !Array.isArray(x.o) ||
            !x.o.some((t) => typeof t === 'string') ||
            x.o.some((t) => t !== null && typeof t !== 'string'),
        )
      )
        throw Error('Invalid questions.');
      const token = rand(16);
      run(
        'update projects set share=?,questions=?,shared_at=?,client_email=?,reminded=null where team=? and id=?',
        token,
        JSON.stringify(q),
        Date.now(),
        to || null,
        u.team,
        id,
      );
      const sent =
        to && !limited('mail:' + u.id)
          ? await mail(
              to,
              'A few questions about your project',
              `Please answer here: ${appUrl()}/#s=${token}`,
            )
          : false;
      log(u.team, id, u.name, 'created a client sign-off link');
      return (ok({ token, sent }), true);
    }
    if (post && action === 'slack') {
      if (!u.hook) throw Error('The team owner has not set Slack yet.');
      const r = await fetch(u.hook, {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: str((await body(req)).text, 30000, 'brief') }),
      });
      if (!r.ok) throw Error('Slack did not accept the message.');
      return (ok(), true);
    }
    return (fail(404, 'Not found'), true);
  } catch (e) {
    fail(
      400,
      e instanceof SyntaxError || e instanceof TypeError || e.code
        ? 'Could not read that request.'
        : e.message,
    );
    return true;
  }
}
