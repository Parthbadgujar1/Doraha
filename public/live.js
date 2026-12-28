import { req } from './team.js';
let sid = '',
  at = '',
  names = {},
  last = 0,
  source;
const bar = () => document.getElementById('live');
export function view(project) {
  at = String(project || '');
  send();
}
export function typing() {
  if (Date.now() - last > 1500) {
    last = Date.now();
    send(true);
  }
}
function send(isTyping) {
  if (sid) req('/api/presence', { sid, project: at, typing: !!isTyping }).catch(() => {});
}
export function start({ sync, comment, toast, feed }) {
  if (source) return;
  source = new EventSource('/api/events');
  source.onerror = () => {
    bar().textContent = 'Reconnecting…';
  };
  source.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.type === 'hello') {
      sid = d.sid;
      send();
      sync();
    } else if (d.type === 'presence')
      bar().textContent =
        '● Live: ' + d.people.map((p) => p.name + (at && p.project === at ? ' (here)' : '')).join(', ');
    else if (d.type === 'typing') {
      if (d.project === at) {
        clearTimeout(names.t);
        toast(d.name + ' is typing…', 2000);
      }
    } else if (d.type === 'project') sync();
    else if (d.type === 'activity') feed();
    else {
      if (String(d.id) === at) comment();
      if (d.type === 'reply' && document.hidden && window.Notification?.permission === 'granted')
        new Notification('Doraha: a client has replied');
      toast(
        d.type === 'reply'
          ? 'A client reply has arrived. Open Project tools → Team to apply it.'
          : d.by + ' added a comment.',
      );
      sync();
    }
  };
}
