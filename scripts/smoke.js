import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

async function smoke(base, local = false) {
  const request = (path, data, cookie) =>
    fetch(new URL(path, base), {
      method: data ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: data && JSON.stringify(data),
      signal: AbortSignal.timeout(10000),
    });
  const read = async (path, data, cookie) => {
    const r = await request(path, data, cookie);
    assert.equal(r.status, 200, path + ' returned ' + r.status);
    return r.json();
  };
  assert.equal((await read('/health')).ok, true);
  const status = await read('/api/status');
  for (const asset of [
    '/',
    '/style.css',
    '/app.js',
    '/guide.js',
    '/understand.js',
    '/handoff.js',
    '/lib.js',
    '/art.js',
    '/fonts/dm-sans.woff2',
  ]) {
    const r = await request(asset);
    assert.ok(r.ok && (await r.arrayBuffer()).byteLength > 30, asset);
  }
  const r = await read('/api/analyze', {
    mode: 'local',
    text: 'Build a bakery website. Include a menu. No online payment.',
  });
  assert.equal(r.mode, 'local');
  assert.ok(r.result.points.some((p) => p.kind === 'exclusion' && p.status === 'Confirmed'));
  assert.ok(!r.result.decisions[0].plans.includes(2));
  if (local) assert.equal(status.teams, local === 'volume');
  console.log(
    'Health, assets and local analysis passed. Team storage:',
    status.teams,
    'AI providers:',
    status.providers.length,
  );
  return { request, read, result: r.result, text: r.text };
}
async function localTest() {
  const tmp = await mkdtemp(join(tmpdir(), 'doraha-smoke-'));
  const socket = createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = String(socket.address().port);
  await new Promise((r) => socket.close(r));
  const url = 'http://127.0.0.1:' + port;
  let server;
  async function start(mount) {
    const env = {
      ...process.env,
      NODE_ENV: 'production',
      PORT: port,
      RAILWAY_ENVIRONMENT_ID: 'local-smoke',
      RAILWAY_VOLUME_MOUNT_PATH: mount,
      DB_PATH: '',
      GEMINI_API_KEY: '',
      GROQ_API_KEY: '',
      AI_API_KEY: '',
      RESEND_API_KEY: '',
    };
    server = spawn(process.execPath, ['server.js'], { env, stdio: 'inherit' });
    for (let i = 0; i < 80; i++) {
      if (server.exitCode !== null) throw Error('Server stopped before becoming ready.');
      try {
        if ((await fetch(url + '/health')).ok) return;
      } catch {}
      await sleep(80);
    }
    throw Error('Readiness timeout.');
  }
  async function stop() {
    if (!server || server.exitCode != null) return;
    const done = once(server, 'exit');
    server.kill('SIGTERM');
    await done;
  }
  try {
    await start('');
    const guest = await smoke(url, 'guest');
    assert.equal((await guest.request('/api/register', {})).status, 401);
    await stop();
    await start(tmp);
    const { request, read, result, text } = await smoke(url, 'volume');
    const signup = await request('/api/register', {
      name: 'Smoke',
      email: 'smoke@example.test',
      password: 'fake-fixture-9876',
    });
    const cookie = signup.headers.get('set-cookie').split(';')[0];
    assert.match(signup.headers.get('set-cookie'), /Secure/);
    assert.equal((await read('/api/projects', { data: { ...result, text, id: 8 } }, cookie)).v, 1);
    await stop();
    await start(tmp);
    assert.equal((await read('/api/projects', null, cookie))[0].text, text);
    console.log('Team database survived restart. No live provider calls.');
  } finally {
    await stop();
    await rm(tmp, { recursive: true, force: true });
  }
}
if (process.argv[2]) await smoke(new URL(process.argv[2]));
else await localTest();
