import * as L from './lib.js';
import { req, me } from './team.js';

const key = 'doraha.projects.v2';
let cache = [];
const pending = new Map(),
  conflicts = new Map();
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]').filter(L.validProject);
  } catch {
    return [];
  }
};
export const projects = () => cache;
export const hasPending = () => pending.size > 0;
export function guests() {
  cache = read();
  try {
    if (localStorage.getItem(key) === null) {
      const legacy = JSON.parse(localStorage.getItem('doraha'));
      if (L.validProject(legacy) && !legacy.v) {
        legacy.decisions.forEach(L.recalculate);
        cache = [legacy];
        persist();
      }
    }
  } catch {}
}
export async function refresh() {
  if (!me) return guests();
  const fresh = (await req('/api/projects')).filter(L.validProject);
  cache = [...pending.values()].map((e) => e.p).concat(fresh.filter((p) => !pending.has(p.id)));
}
function persist(fail) {
  try {
    localStorage.setItem(key, JSON.stringify(cache));
  } catch {
    fail?.(
      Error('Browser storage is full or unavailable. Export your project from Project tools → Tracking.'),
    );
  }
}
export function keep(p, fail) {
  p.id ??= Date.now();
  cache = [p, ...cache.filter((x) => x.id !== p.id)];
  if (!me) {
    persist(fail);
    return;
  }
  const previous = pending.get(p.id);
  if (previous) previous.p = p;
  const entry = previous || { p, rev: 0 };
  entry.fail = fail || entry.fail;
  entry.rev++;
  pending.set(p.id, entry);
  clearTimeout(entry.timer);
  entry.timer = setTimeout(() => flush(p.id), 350);
}
export async function flush(id) {
  const entry = pending.get(id);
  if (!entry) return !conflicts.has(id);
  if (entry.saving) {
    await entry.saving;
    return pending.get(id) === entry ? flush(id) : !conflicts.has(id);
  }
  clearTimeout(entry.timer);
  const rev = entry.rev;
  entry.saving = (async () => {
    try {
      const { v } = await req('/api/projects', { data: entry.p });
      entry.p.v = v;
      conflicts.delete(id);
      if (rev === entry.rev) pending.delete(id);
      else entry.timer = setTimeout(() => flush(id), 80);
      return true;
    } catch (e) {
      pending.delete(id);
      conflicts.set(id, structuredClone(entry.p));
      entry.fail?.(e);
      if (e.status === 409) await refresh().catch(() => {});
      return false;
    } finally {
      entry.saving = null;
    }
  })();
  return entry.saving;
}
export const conflict = (id) => conflicts.get(id);
export async function remove(id) {
  if (me) {
    if (!(await flush(id))) throw Error('Resolve the failed save before deleting.');
    await req('/api/projects/' + id, null, 'DELETE');
  }
  const prior = cache;
  cache = cache.filter((x) => x.id !== id);
  conflicts.delete(id);
  if (!me)
    persist(() => {
      cache = prior;
      throw Error('Could not delete from browser storage.');
    });
}

export function download(name, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export const estimate = (p) =>
  p.decisions.filter(L.priced).reduce((n, d) => n + (d.choice === null ? 0 : d.o[d.choice][1]), 0);
export function insights() {
  const all = projects(),
    done = all.filter((p) => p.actual > 0),
    open = {};
  all.forEach((p) =>
    L.relevant(p.decisions).forEach((d) => {
      if (d.choice === null) open[d.q] = (open[d.q] || 0) + 1;
    }),
  );
  const est = done.reduce((n, p) => n + estimate(p), 0),
    act = done.reduce((n, p) => n + +p.actual, 0);
  return [
    'Projects saved: ' + all.length,
    'Average brief completeness: ' +
      (all.length ? Math.round(all.reduce((n, p) => n + L.quality(p.decisions), 0) / all.length) : 0) +
      '%',
    est
      ? 'Actual hours are ' + (act / est).toFixed(2) + ' times the estimate'
      : 'Enter actual hours on a finished project to compare with estimates',
    'Most often unresolved: ' + (Object.entries(open).sort((a, b) => b[1] - a[1])[0]?.[0] || 'nothing yet'),
  ].join('\n');
}
