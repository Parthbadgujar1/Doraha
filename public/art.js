const svg = (body, box) => {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  g.setAttribute('viewBox', box);
  g.setAttribute('aria-hidden', 'true');
  // All artwork below is built from static paths and numeric coordinates.
  g.innerHTML = body;
  return g;
};
const paths = {
  play: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 8l6 4-6 4Z',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.1',
  folder: 'M3 6q0-2 2-2h5l2 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2ZM3 10h18',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  check: 'm5 12 4 4L19 6',
  fork: 'M5 18h3Q12 18 12 14V9q0-4 4-4h4m-3-3 3 3-3 3m-5 5q0 5 4 5h4m-3-3 3 3-3 3',
  lock: 'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm1 0V7a5 5 0 0 1 10 0v3m-5 4v3',
  menu: 'M3 6h18M3 12h14M3 18h16',
  chat: 'M4 4H20V16H12L7 20V16H4ZM8 8h8m-8 4h5',
  mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zm-4 6a7 7 0 0 0 14 0m-7 7v4m-3 0h6',
  cart: 'M2 4h3l3 12h10l3-9H6m4 13h.3m6.7 0h.3',
  shop: 'M3 10l2-6h14l2 6q-3 4-6 0-3 4-6 0-3 4-6 0m2 2v8h14v-8m-9 8v-5h4v5',
  copy: 'M9 8h12v13H9zM5 16H3V3h12v2',
  file: 'M6 2h8l5 5v15H6zM14 2v6h5M9 12h7m-7 4h5',
  link: 'M9 14l6-6m-2-3 1-1a5 5 0 0 1 7 7l-3 3a5 5 0 0 1-6 1m-1 4-1 1a5 5 0 0 1-7-7l3-3a5 5 0 0 1 6-1',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 3',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
};
const drawing = (name) =>
  `<path d="${paths[name] || paths.check}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
export const icon = (name) => svg(drawing(name), '0 0 24 24');
export function flow() {
  const chip = (x, y, color, ic) =>
    `<g transform="translate(${x} ${y})"><rect x="2" y="4" width="60" height="55" rx="15" fill="#193e36"/><rect width="60" height="55" rx="15" fill="${color}" stroke="#193e36" stroke-width="1.8"/><g transform="translate(15 12) scale(1.24)">${drawing(ic)}</g></g>`;
  const art = svg(
    `<defs><pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r=".9" fill="#86a89a"/></pattern></defs>
 <rect x="2" y="16" width="378" height="130" fill="url(#dots)" opacity=".47" rx="50"/>
 <g stroke="#305c52" fill="none" stroke-width="2"><path d="M105 80H252"/><path d="M139 80C180 80 164 34 206 34H291M139 80C180 80 164 126 206 126H291"/><circle cx="149" cy="80" r="6" fill="#ff8654"/></g>
 <g transform="rotate(-6 68 80)"><path d="M23 53Q23 40 36 40H100Q115 40 115 55V95Q115 107 100 107H66L48 124V107H36Q23 107 23 94Z" fill="#153f37"/><path d="M19 49Q19 36 32 36H96Q111 36 111 51V91Q111 103 96 103H62L44 120V103H32Q19 103 19 90Z" fill="#fffcf3" stroke="#153f37" stroke-width="2"/>
 <path stroke="#326559" stroke-width="4" stroke-linecap="round" d="M34 55H85M34 69H96M34 83H69"/><path d="M48 67H82" stroke="#f7a96d" stroke-width="10" opacity=".75"/></g>
 ${chip(262, 5, '#c2e4cf', 'shop')}${chip(207, 52, '#ffb588', 'chat')}${chip(279, 98, '#f9da83', 'cart')}
 <path d="m125 24 4 11 11 4-11 4-4 11-4-11-11-4 11-4zm221 29 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ed743d"/>`,
    '0 0 382 162',
  );
  art.classList.add('flow');
  return art;
}
