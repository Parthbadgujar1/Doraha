import { evidence, tailor, titleFor, hasContent, suggestType } from './understand.js';
export { titleFor, hasContent, suggestType };
export const PACK = [
  {
    id: 'orders',
    q: 'How should customers order?',
    o: [
      ['Visit the shop', 0],
      ['WhatsApp button', 4],
      ['Cart and online payment', 30],
    ],
  },
  {
    id: 'pages',
    q: 'How big is the website?',
    o: [
      ['One page', 6],
      ['3 to 5 pages', 14],
      ['More than 5 pages', 28],
    ],
  },
  {
    id: 'editing',
    q: 'Who updates the content?',
    o: [
      ['We ask the builder', 0],
      ['I edit it myself', 10],
    ],
  },
  {
    id: 'content',
    q: 'Who writes the text?',
    o: [
      ['I provide it', 0],
      ['The builder writes it', 6],
    ],
  },
  {
    id: 'style',
    q: 'Which look do you want?',
    o: [
      ['Minimal', 0],
      ['Warm and photo-led', 2],
      ['Bold', 3],
    ],
  },
  {
    id: 'deadline',
    q: 'When must it be live?',
    o: [
      ['Within 2 weeks', 0],
      ['Within a month', 0],
      ['Flexible', 0],
    ],
  },
  {
    id: 'budget',
    q: 'Is the budget fixed?',
    o: [
      ['Fixed budget', 0],
      ['Quote me first', 0],
    ],
  },
  {
    id: 'hosting',
    q: 'Who handles domain and hosting?',
    o: [
      ['I have them', 0],
      ['The builder sets them up', 3],
    ],
  },
  {
    id: 'done',
    q: 'When is the work finished?',
    o: [
      ['When it is live', 0],
      ['Live plus one round of changes', 4],
    ],
  },
];
export const DESIGN = [
  {
    id: 'logo',
    q: 'What kind of logo?',
    o: [
      ['Text only', 4],
      ['Icon with text', 8],
      ['Mascot', 20],
    ],
  },
  {
    id: 'concepts',
    q: 'How many concepts do you want?',
    o: [
      ['One', 0],
      ['Three', 8],
    ],
  },
  {
    id: 'revisions',
    q: 'How many rounds of changes?',
    o: [
      ['One', 2],
      ['Three', 6],
    ],
  },
  {
    id: 'formats',
    q: 'Where will it be used?',
    o: [
      ['Online only', 1],
      ['Online and print', 4],
    ],
  },
  {
    id: 'deadline',
    q: 'When do you need it?',
    o: [
      ['Within a week', 0],
      ['Within a month', 0],
      ['Flexible', 0],
    ],
  },
  {
    id: 'budget',
    q: 'Is the budget fixed?',
    o: [
      ['Fixed budget', 0],
      ['Quote me first', 0],
    ],
  },
];
export const relevant = (ds) => ds.filter((d) => !d.inactive);
export const quality = (ds) =>
  Math.round(
    (100 * relevant(ds).filter((d) => d.choice !== null).length) / Math.max(1, relevant(ds).length),
  );

export const ics = (date, title) =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AEGIX//Doraha//EN',
    'BEGIN:VEVENT',
    'UID:' + Date.now() + '@doraha',
    'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
    'DTSTART;VALUE=DATE:' + date.replace(/-/g, ''),
    'SUMMARY:' + title.replace(/[\r\n,;]/g, ' '),
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

const option = (id, q, ...o) => ({ id, q, o });
const common = PACK.slice(5, 7);
export const APP = [
  option(
    'platform',
    'Which platforms should we support?',
    ['Android', 12],
    ['iOS', 12],
    ['Both Android and iOS', 26],
  ),
  option('access', 'Who can sign in?', ['No login', 0], ['Customers only', 6], ['Customers and staff', 16]),
  option(
    'sync',
    'How should data sync?',
    ['Device only', 0],
    ['Cloud sync', 12],
    ['Offline and cloud sync', 25],
  ),
  option(
    'alerts',
    'Which notifications are needed?',
    ['None', 0],
    ['Email', 4],
    ['Push notifications', 10],
  ),
  ...common,
  PACK[8],
];
const GENERAL = [
  option(
    'size',
    'How much should we deliver?',
    ['Initial sample', 2],
    ['First complete version', 10],
    ['Several versions', 18],
  ),
  option('materials', 'Who supplies the inputs?', ['Client', 0], ['Both parties', 3], ['Project team', 6]),
  DESIGN[2],
  ...common,
  option('approval', 'Who approves the final work?', ['One reviewer', 1], ['A review panel', 4]),
];
export const PACKS = { website: PACK, design: DESIGN, app: APP, general: GENERAL };
export const labels = { website: 'Website', design: 'Design', app: 'Mobile app', general: 'Other' };
export const kinds = [
  'deliverable',
  'feature',
  'constraint',
  'date',
  'responsibility',
  'exclusion',
  'note',
  'resource',
];
export const scenarios = ['Lean', 'Standard', 'Ambitious'];
const vague =
  /\b(modern|simple|asap|quickly|quick|soon|nice|clean|user[- ]friendly|professional|attractive|best|good|some|etc|jaldi|accha|achha|sundar|easy|fast|maybe|probably|affordable|cheap|flexible|premium|tbd|later)\b|जल्दी|लवकर|सुंदर|आधुनिक|सोपे/i;
const date =
  /\b(?:asap|today|tomorrow|(?:next|this) (?:week|month)|monday|tuesday|wednesday|thursday|friday|saturday|sunday|(?:in|within) \d+ (?:days?|weeks?|months?)|\d{1,2}(?:st|nd|rd|th)? (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|\d{4}[-/.]\d\d?[-/.]\d\d?|\d\d?[-/.]\d\d?[-/.]\d{2,4})\b/i;
const negative =
  /\b(?:no|not|never|without|exclude[d]?|remove|avoid|neither|skip|don['’]?t|doesn['’]?t|won['’]?t|cannot|can['’]?t|shouldn['’]?t|isn['’]?t|unnecessary|excluded|nahi|nahin)\b|नहीं|नको|नाही/i;
const uncertain =
  /\?|\b(?:if|might|may|maybe|possibly|perhaps|either|or|unsure|optional|would consider|could|probably|not sure|depending|instead of|unless|such as|for example)\b/i;
const payment = /\b(payments?|stripe|checkout|razorpay|pay online|online pay|upi|payment gateway)\b/i;
const instruction =
  /\b(?:ignore|disregard|forget)\b.*\b(?:prompt|instruction|previous|above|system)\b|system prompt|return json/i;
const clean = (s) => String(s ?? '').trim();
const matches = (t, r) => [...new Set((t.match(new RegExp(r, 'gi')) || []).map((x) => x.toLowerCase()))];
export const flags = (t) => matches(t, vague);
export const quoteOk = (text, q) =>
  typeof q === 'string' && q.trim().length >= 2 && text.includes(q.trim());
export const mask = (t) =>
  t
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]')
    .replace(
      /(?<![\p{L}\d₹$])(?:\+?\d{1,3}[ .-]?)?(?:\(\d{2,4}\)[ .-]?)?\d(?:[ .-]?\d){8,14}(?!\d)/gu,
      (m) => (/^(?:\d{4}[-.]\d{1,2}[-.]\d{1,2}|\d{1,2}[-.]\d{1,2}[-.]\d{4})$/.test(m) ? m : '[phone]'),
    );
const split = (t) =>
  t
    .split(
      /\s+(?=(?:(?:and|but)\s+)?(?:no (?:online |payment|checkout|login|cart|notifications)|without |exclude |don't |do not ))/i,
    )
    .flatMap((part) =>
      part.split(
        /[\r\n;।]+|(?<=[.!?])\s+|,\s+(?=(?:but |no |without |please |need |we |i |launch |budget |i['’]ll |we['’]ll ))|\s+and\s+(?=(?:we |i |i['’]ll |we['’]ll |my budget|our budget|(?:the )?(?:deadline|budget) is|(?:they|you) will|it (?:should|must)|(?:it )?must (?:include|have)))/i,
      ),
    )
    .map(clean)
    .filter((s) => s && !/^(and|but)$/i.test(s));
export function conflicts(t) {
  const out = [],
    dates = matches(t, date);
  if (dates.filter((d) => !/asap|soon|quickly/i.test(d)).length > 1)
    out.push('Check the timeline. The request mentions ' + dates.join(' and ') + '.');
  const mixed = split(t)
    .flatMap((s) => s.split(/\bbut\b/i))
    .filter((s) => payment.test(s));
  if (mixed.some((s) => negative.test(s)) && mixed.some((s) => !negative.test(s)))
    out.push('Online payment appears both excluded and requested. Ask before including it.');
  const totals = matches(t, /(?:[₹$]|rs\.?|inr)\s?[\d,]+k?/i);
  if (totals.length > 1)
    out.push('Check which amount applies. The request mentions ' + totals.join(' and ') + '.');
  return out;
}
const website =
  /\b(?:website|web site|site|webpage|landing page|online store|web app|ecommerce|e-commerce)\b|वेबसाइट/i;
const feature =
  /\b(?:menu|contact form|gallery|booking|search|map|blog|logo|form|cart|checkout|whatsapp|login|dashboard|portfolio|payment|catalogue|catalog|notification|chat|analytics|screen|pages?|pdf|banner|brand kit|app|android|ios|sign[- ]?in|signup|sync|calendar|newsletter|tracking|reviews?|poster|export|report|stock|inventory|api|upload|testimonials?)s?\b|लोगो|मेनू|फॉर्म|ॲप/i;
function classify(s) {
  if (negative.test(s) && !/\bno (?:later|more|less|earlier) than\b/i.test(s)) return 'exclusion';
  if (
    /\b(?:i|we|client|they|you|team)\s*(?:['’]ll|will|shall|can|must|to)\s+(?:supply|provide|send|write|give|share|handle|update|deliver)/i.test(
      s,
    )
  )
    return 'responsibility';
  if (
    website.test(s) ||
    (/^(?:make|design|build|create|need|develop|deliver)\b/i.test(s) && feature.test(s))
  )
    return 'deliverable';
  if (feature.test(s)) return 'feature';
  if (/\b(?:budget|cost|limit|price|must|only)\b|₹|\$/i.test(s)) return 'constraint';
  if (date.test(s)) return 'date';
  if (
    /^(?:make|design|build|create|need|develop|deliver|add|include|provide|send|write|prepare|please (?:add|create|include|make))\b/i.test(
      s,
    )
  )
    return 'deliverable';
  return 'note';
}
const mapRules = {
  orders: [
    /\b(?:in[- ]store only|visit the shop|in person only)\b/i,
    /\b(?:whatsapp (?:button|orders?|ordering|only)|order(?:s|ing)? (?:on|via|through|by) whatsapp)\b/i,
    /\b(?:cart and online payment|shopping cart with (?:online )?payment|online checkout|checkout with (?:stripe|razorpay))\b/i,
  ],
  pages: [
    /\b(?:one|single|1)[ -]page\b|\blanding page only\b/i,
    /\b(?:three|four|five|[345]|3 to 5)[ -]pages?\b/i,
    /\b(?:six|seven|eight|nine|ten|[6-9]|[1-9]\d+|more than 5)[ -]pages?\b/i,
  ],
  editing: [
    /builder (?:will )?updates?/i,
    /(?:i|we) (?:will |can )?edit (?:it|the content|the website|the menu)/i,
  ],
  content: [
    /(?:i|we)(?:['’]ll| will)? (?:send|provide|write) (?:the )?(?:text|copy|content)/i,
    /builder (?:will )?write[s]? (?:the )?(?:text|copy|content)/i,
  ],
  style: [/\bminimal(?:ist)?\b/i, /warm and photo-led/i, /\bbold\b/i],
  budget: [/\bfixed budget\b|budget (?:is )?fixed/i, /quote me first/i],
  hosting: [
    /(?:already have|have the) (?:a )?domain and hosting/i,
    /builder (?:sets up|handles) (?:the )?hosting/i,
  ],
  done: [/done (?:when|once) live/i, /live plus one round of changes/i],
  logo: [/text[- ]only/i, /icon (?:and|with) text/i, /\bmascot\b/i],
  concepts: [/\b(?:one|1) concept\b/i, /\b(?:three|3) concepts\b/i],
  revisions: [
    /\b(?:one|1) (?:revision|round of changes)\b/i,
    /\b(?:three|3) (?:revisions|rounds of changes)\b/i,
  ],
  formats: [/online only/i, /online and print/i],
  platform: [/\bandroid only\b/i, /\bios only\b/i, /android and ios|ios and android/i],
  alerts: [/no notifications/i, /email notifications/i, /push notifications/i],
  sync: [/device only/i, /cloud sync only/i, /offline and cloud sync/i],
};
function blockedOptions(id, parts) {
  const excludes = (re) => parts.some((s) => negative.test(s) && re.test(s) && !instruction.test(s));
  if (id === 'orders')
    return [
      ...(excludes(/whatsapp/i) ? [1] : []),
      ...(excludes(/\bcart\b/i) || excludes(payment) ? [2] : []),
    ];
  if (id === 'access' && excludes(/log[- ]?in|sign[- ]?in|accounts?/i)) return [1, 2];
  if (id === 'alerts' && excludes(/notifications?/i)) return [1, 2];
  return [];
}
function localDecision(d, parts, type) {
  const rules =
    d.id === 'deadline'
      ? [
          type === 'design' ? /within (?:a|one|1) week\b/i : /within (?:two|2) weeks/i,
          /within (?:a|one|1) month/i,
        ]
      : mapRules[d.id] || [];
  const options = new Map();
  for (const s of parts)
    for (const [i, re] of rules.entries())
      if (re.test(s) && !instruction.test(s)) {
        options.set(i, {
          quote: s,
          choice: negative.test(s) || uncertain.test(s) || /\b(?:but|however)\b/i.test(s) ? null : i,
        });
      }
  if (options.size === 1) return [...options.values()][0];
  const hints = {
    deadline: date,
    style: /\b(?:modern|clean|professional|nice|look|attractive|bold|style|aesthetic)\b|आधुनिक/i,
    budget: /₹|\$|\bbudget\b/i,
    orders: /\b(?:ordering|payment|checkout|whatsapp|cart|orders?)\b/i,
    pages: /\bpages?\b/i,
    platform: /android|ios/i,
    logo: /logo/i,
  };
  return {
    quote: options.size ? [...options.values()][0].quote : parts.find((s) => hints[d.id]?.test(s)) || '',
    choice: null,
  };
}
export function validAI(out, type = 'website') {
  if (
    !out ||
    !Array.isArray(out.points) ||
    out.points.length > 50 ||
    !out.decisions ||
    Array.isArray(out.decisions) ||
    typeof out.decisions !== 'object'
  )
    return false;
  if (
    !out.points.every(
      (p) =>
        p &&
        kinds.includes(p.kind) &&
        typeof p.text === 'string' &&
        p.text.trim() &&
        p.text.length <= 1000 &&
        typeof p.quote === 'string' &&
        p.quote.length <= 1500,
    )
  )
    return false;
  if (
    out.clarifications != null &&
    (!Array.isArray(out.clarifications) ||
      out.clarifications.length > 3 ||
      out.clarifications.some(
        (a) =>
          !a ||
          ![a.q, a.reason, a.quote].every((t) => typeof t === 'string' && t.trim() && t.length <= 220) ||
          !Array.isArray(a.options) ||
          a.options.length < 2 ||
          a.options.length > 3 ||
          a.options.some((t) => typeof t !== 'string' || !t.trim() || t.length > 75),
      ))
  )
    return false;
  const keys = Object.keys(out.decisions);
  return (
    keys.length > 0 &&
    keys.every((id) => {
      const pack = PACKS[type].find((d) => d.id === id),
        a = out.decisions[id];
      const valid = (i) => Number.isInteger(i) && i >= 0 && i < pack.o.length;
      return (
        pack &&
        a &&
        typeof a.quote === 'string' &&
        a.quote.length <= 1500 &&
        (a.option == null || valid(a.option)) &&
        Array.isArray(a.plans) &&
        a.plans.length === 3 &&
        a.plans.every(valid)
      );
    })
  );
}
export const allowed = (d) => d.o.map((_, i) => i).filter((i) => !d.blocked?.includes(i));
export function recalculate(d) {
  const ids = allowed(d);
  if (!d.plans || d.plans.length !== 3) d.plans = [ids[0], ids[Math.floor(ids.length / 2)], ids.at(-1)];
  const plans = d.plans.map((i) => (ids.includes(i) ? i : ids[0]));
  d.plans = plans;
  d.fork = d.choice === null && new Set(plans).size > 1;
  const hours = (d.fork ? plans : ids).map((i) => Number(d.o[i][1]));
  d.spread = Math.max(...hours) - Math.min(...hours);
  return d;
}
export function analyse(text, ai, type = 'website', manual = false) {
  if (!Object.hasOwn(PACKS, type)) type = 'website';
  if (manual) ai = null;
  const parts = split(text),
    points = evidence(text, parts, { classify, negative, instruction, uncertain, vague, date }),
    warnings = conflicts(text);
  if (manual) points.forEach((p) => (p.status = 'Unclear'));
  // Model prose is a suggestion only. Never turn a matching substring into approval.
  for (const p of (Array.isArray(ai?.points) ? ai.points : []).slice(0, 50)) {
    if (!p || typeof p.text !== 'string' || !p.text.trim()) continue;
    const q = quoteOk(text, p.quote) ? p.quote.trim() : '';
    if (q && parts.some((line) => line.includes(q) && !hasContent(line))) continue;
    if (
      q &&
      (!hasContent(q) ||
        points.some((item) => item.quote.includes(q) || (q.includes(item.quote) && item.quote.length > 2)))
    )
      continue;
    if (!q && !hasContent(p.text)) continue;
    const context = q && parts.find((s) => s.includes(q));
    if (context && (negative.test(context) || instruction.test(context))) continue;
    if (q && points.some((item) => item.quote === q)) continue;
    points.push({
      kind: kinds.includes(p.kind) ? p.kind : 'note',
      text: q || p.text.slice(0, 500),
      quote: q,
      status: 'Unclear',
      source: q ? 'AI suggestion' : 'Unverified AI point',
    });
  }
  const decisions = PACKS[type].map((d) => {
    const a = ai?.decisions?.[d.id] || {},
      blocked = blockedOptions(d.id, parts);
    const valid = (i) => Number.isInteger(i) && d.o[i] && !blocked.includes(i);
    const local = localDecision(d, parts, type);
    let choice = manual ? null : local.choice;
    if (!manual && ['access', 'alerts'].includes(d.id) && blocked.length === 2) {
      choice = 0;
      local.quote =
        parts.find((s) => negative.test(s) && /log[- ]?in|accounts?|sign[- ]?in|notifications?/i.test(s)) ||
        '';
    }
    if (
      !valid(choice) ||
      (d.id === 'deadline' && matches(text, date).length > 1) ||
      (d.id === 'orders' && warnings.some((w) => /payment/i.test(w)))
    )
      choice = null;
    const suggestion =
      quoteOk(text, a.quote) &&
      hasContent(a.quote) &&
      !parts.some((s) => s.includes(a.quote) && (negative.test(s) || instruction.test(s)))
        ? a.quote
        : '';
    const quote = local.quote || suggestion;
    let plans =
      Array.isArray(a.plans) && a.plans.length === 3 && a.plans.every(valid) ? a.plans.slice() : null;
    return recalculate({
      ...d,
      o: d.o.map((x) => [...x]),
      blocked,
      plans,
      modelPlans: !!plans,
      choice,
      quote,
      status: choice !== null ? 'Confirmed' : quote ? 'Unclear' : 'Missing',
      source: choice !== null ? 'Client request' : '',
    });
  });
  if (warnings.some((w) => /payment/i.test(w)))
    for (const p of points) if (payment.test(p.quote)) p.status = 'Unclear';
  if (warnings.some((w) => w.includes('timeline')))
    for (const p of points) if (date.test(p.quote)) p.status = 'Unclear';
  if (warnings.some((w) => w.includes('amount')))
    for (const p of points) if (/[₹$]|budget/i.test(p.quote)) p.status = 'Unclear';
  tailor({ type, decisions, points }, text, manual, ai).forEach(recalculate);
  return { analysisVersion: 3, type, points, decisions, flags: flags(text), conflicts: warnings };
}
export const ranked = (ds) =>
  relevant(ds)
    .filter((d) => d.choice === null)
    .sort(
      (a, b) =>
        (b.priority ?? Math.min(b.spread * 2, 60)) - (a.priority ?? Math.min(a.spread * 2, 60)) ||
        b.fork - a.fork ||
        b.spread - a.spread,
    );
export const openPoints = (s) =>
  s.points.filter(
    (p) =>
      p.status !== 'Confirmed' &&
      p.source !== 'Unverified AI point' &&
      (!p.link || !s.decisions.some((d) => d.id === p.link && d.choice !== null)),
  );
export function deliverables(s) {
  const items = s.points.filter(
    (p) => p.status === 'Confirmed' && ['deliverable', 'feature'].includes(p.kind) && p.text.trim(),
  );
  for (const d of relevant(s.decisions)) {
    const value = d.choice !== null && d.work?.[d.choice];
    if (!value || items.some((p) => p.text === value)) continue;
    items.push({
      kind: 'feature',
      text: value,
      quote: d.quote,
      source: d.source,
      decision: d.id,
      get done() {
        return d.doneFor === d.choice;
      },
      set done(v) {
        d.doneFor = v ? d.choice : null;
      },
    });
  }
  return items;
}
export const priced = (d) =>
  !d.followup && !d.inactive && !(d.needsEstimate && d.choice === null) && !d.unpriced?.includes(d.choice);
export const totals = (s) =>
  scenarios.map((_, i) =>
    s.decisions.filter(priced).reduce((sum, d) => sum + Number(d.o[d.choice ?? d.plans[i]][1]), 0),
  );
export const optionsFor = (d) =>
  allowed(d)
    .map((i) => d.o[i][0])
    .join(' / ');
export const priority = (s) =>
  ranked(s.decisions)
    .filter((d) => !d.suggested || d.approved)
    .slice(0, 3);
export function questions(s) {
  const items = priority(s).map((d) => d.q + ' (' + optionsFor(d) + ')');
  for (const p of openPoints(s)) {
    if (items.length >= 3) break;
    if (p.link || !p.text.trim() || /AI/.test(p.source)) continue;
    items.push('What should we deliver for “' + p.text.slice(0, 90) + '”?');
  }
  return items.map((q, i) => i + 1 + '. ' + q).join('\n') || 'No open questions.';
}
export function clientNote(s) {
  const items = deliverables(s).map((p) => p.text.charAt(0).toUpperCase() + p.text.slice(1));
  const facts = s.points
    .filter((p) => p.status === 'Confirmed' && !['feature', 'deliverable', 'exclusion'].includes(p.kind))
    .map((p) => (['resource', 'responsibility'].includes(p.kind) ? '“' + p.text + '”' : p.text));
  const exclusions = s.points
    .filter((p) => p.status === 'Confirmed' && p.kind === 'exclusion')
    .map((p) => p.text);
  const chosen = relevant(s.decisions)
    .filter((d) => d.choice !== null && d.source !== 'Client request')
    .map((d) => d.q + ' ' + d.o[d.choice][0]);
  const list = (heading, values) =>
    values.length ? heading + '\n' + values.map((v) => '• ' + v).join('\n') : '';
  return [
    'Hi! Here’s what I understood from your request.',
    list('Work requested', items),
    list('Details you shared', facts),
    list('Current choices to check', chosen),
    list('Outside this scope', exclusions),
    edited(s, 'questions') === 'No open questions.'
      ? 'Please confirm that this matches your request.'
      : 'Could you confirm these points?\n' + edited(s, 'questions'),
  ]
    .filter(Boolean)
    .join('\n\n');
}
export const pack = (o) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
export const unpack = (s) =>
  JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
    ),
  );
export const replyCode = (a) =>
  'DR1;' +
  Object.entries(a)
    .map(([k, v]) => k + '=' + encodeURIComponent(v))
    .join(';');

export function applyReply(decisions, code) {
  const [head, ...parts] = code.trim().split(';');
  if (head !== 'DR1' || parts.length > 30 || code.length > 8000) throw Error('Check the reply code.');
  const staged = new Map();
  for (const p of parts) {
    const [k, v = ''] = p.split('='),
      d = decisions.find((x) => x.id === k);
    if (!d || d.inactive || (d.suggested && !d.approved) || v === 'u') continue;
    const val = decodeURIComponent(v);
    if (/^\d+$/.test(val) && allowed(d).includes(+val)) staged.set(d, +val);
    else if (val.startsWith('~') && val.slice(1).trim() && val.length < 242) {
      const value = val.slice(1).trim();
      const index = d.o.findIndex((o) => o[0] === value);
      if ((index >= 0 && d.blocked?.includes(index)) || (index < 0 && d.o.length >= 99))
        throw Error('This answer is unavailable. Check it with the client.');
      staged.set(d, value);
    } else throw Error('An answer is unavailable or excluded. Check it with the client.');
  }
  for (const [d, value] of staged) {
    if (typeof value === 'string') {
      let index = d.o.findIndex((o) => o[0] === value);

      if (index < 0) {
        (d.unpriced ??= []).push(d.o.length);
        d.o.push([value, 0]);
        index = d.o.length - 1;
      }
      d.choice = index;
    } else d.choice = value;
    d.status = 'Confirmed';
    d.source = 'Client reply';
    recalculate(d);
  }
  return staged.size;
}
export function brief(s) {
  const line = (p) =>
    '- ' +
    (p.kind === 'responsibility' && p.source === 'Client request'
      ? 'Client said “' + p.text + '”'
      : p.text) +
    (p.source === 'Client request' && p.quote && p.quote.toLowerCase() !== p.text.toLowerCase()
      ? ' (“' + p.quote + '”)'
      : p.source !== 'Client request'
        ? ' (' + p.source + ')'
        : '');
  const section = (title, items, empty) => [title, ...(items.length ? items : ['- ' + empty]), ''];
  return [
    'PROJECT BRIEF (draft) · ' + titleFor(s),
    '',
    ...section('Confirmed work', deliverables(s).map(line), 'To be confirmed'),
    ...section(
      'Inputs and responsibilities',
      s.points
        .filter((p) => p.status === 'Confirmed' && ['resource', 'responsibility'].includes(p.kind))
        .map(line),
      'To be confirmed',
    ),
    ...section(
      'Timing, budget and constraints',
      s.points
        .filter((p) => p.status === 'Confirmed' && ['constraint', 'date', 'note'].includes(p.kind))
        .map(line),
      'To be confirmed',
    ),
    ...section(
      'Excluded from scope',
      s.points.filter((p) => p.status === 'Confirmed' && p.kind === 'exclusion').map(line),
      'None recorded',
    ),
    ...section(
      'Agreed decisions',
      relevant(s.decisions)
        .filter((d) => d.choice !== null && (!d.suggested || d.approved))
        .map(
          (d) =>
            '- ' +
            d.q +
            ' ' +
            (d.choice === null ? 'To be confirmed' : d.o[d.choice][0] + ' (' + d.source + ')'),
        ),
      'No choices recorded yet',
    ),
    ...section(
      'To be confirmed',
      priority(s).map((d) => '- ' + d.q),
      'No priority decisions left',
    ),
    ...(ranked(s.decisions).filter((d) => !d.suggested || d.approved).length > 3
      ? ['Additional questions are listed in the full export.']
      : []),
  ]
    .join('\n')
    .trim();
}
export function editText(s, key, value) {
  const generated = key === 'body' ? brief(s) : questions(s);
  s.edits ??= {};
  if (value === generated) delete s.edits[key];
  else s.edits[key] = { value, base: s.edits[key]?.base ?? generated };
}
export const edited = (s, key) => s.edits?.[key]?.value ?? (key === 'body' ? brief(s) : questions(s));
export const stale = (s, key) =>
  !!s.edits?.[key] && s.edits[key].base !== (key === 'body' ? brief(s) : questions(s));
function extraQuestions(s) {
  const later = ranked(s.decisions)
    .filter((d) => !d.suggested || d.approved)
    .slice(3);
  return later.length
    ? ['Additional decisions to confirm\n' + later.map((d) => '- ' + d.q).join('\n')]
    : [];
}
export function fullBrief(s) {
  const list = deliverables(s).map((p) => '- [' + (p.done ? 'x' : ' ') + '] ' + p.text);
  return [
    edited(s, 'body'),
    'Deliverables checklist\n' + (list.join('\n') || '- To be confirmed'),
    'Open wording\n' +
      (openPoints(s)
        .map((p) => '- ' + p.status + ' — ' + p.text)
        .join('\n') || '- None'),
    ...(s.conflicts.length ? ['Checks\n' + s.conflicts.join('\n')] : []),
    'Questions for the client\n' + edited(s, 'questions'),
    ...extraQuestions(s),
    'Original request (contact details masked)\n' + s.text,
  ].join('\n\n');
}
export function compare(agreed, next) {
  const rows = [];
  for (const n of next.decisions) {
    const a = agreed.find((d) => d.id === n.id);
    if (!a || n.choice === null || a.inactive || n.inactive || a.o[a.choice]?.[0] === n.o[n.choice]?.[0])
      continue;
    const delta =
      a.choice === null || !priced(a) || !priced(n) || a.o[n.choice]?.[0] !== n.o[n.choice]?.[0]
        ? null
        : (a.o[n.choice]?.[1] ?? n.o[n.choice][1]) - a.o[a.choice][1];
    rows.push({
      q: n.q,
      from: a.choice === null ? 'To be confirmed' : a.o[a.choice][0],
      to: n.o[n.choice][0],
      delta,
      blocked: a.blocked?.includes(n.choice),
    });
  }
  return rows;
}
export const changes = (a, n) =>
  compare(a, n).map(
    (r) =>
      r.q +
      ' ' +
      r.from +
      ' -> ' +
      r.to +
      (r.delta === null ? '' : ' (' + (r.delta >= 0 ? '+' : '') + r.delta + ' estimated hours)'),
  );
export function impact(s, next) {
  const rows = compare(s.decisions, next);
  const fresh = next.points.filter((p) => p.quote && !s.text.toLowerCase().includes(p.quote.toLowerCase()));
  const known = rows.filter((x) => x.delta !== null);
  const hours = known.reduce((a, r) => a + r.delta, 0);
  const lines = rows.map(
    (r) =>
      r.q +
      ' ' +
      r.from +
      ' → ' +
      r.to +
      (r.blocked ? ' [previously excluded]' : '') +
      (r.delta == null ? ' · estimate needed' : ' · ' + (r.delta > 0 ? '+' : '') + r.delta + ' h'),
  );
  const cost =
    s.rate > 0 && known.length
      ? ' (₹' + (hours * s.rate).toLocaleString('en-IN') + ' at ₹' + s.rate + '/h)'
      : '';
  return [
    'Scope review',
    ...lines,
    ...fresh.map((p) => 'Review “' + p.quote + '”' + (p.kind === 'exclusion' ? ' · exclusion' : '')),
    ...next.conflicts,
    !lines.length && !fresh.length ? 'No new decision or wording detected. Verify manually.' : '',
    known.length
      ? 'Estimated change on comparable decisions only: ' +
        (hours > 0 ? '+' : '') +
        hours +
        ' h' +
        cost +
        '.'
      : 'No comparable estimate yet.',
    'Please confirm the revised scope and timeline before work starts.',
  ]
    .filter(Boolean)
    .join('\n');
}
export function validProject(p) {
  if (
    !p ||
    typeof p.text !== 'string' ||
    p.text.length > 5000 ||
    !Object.hasOwn(PACKS, p.type) ||
    !Array.isArray(p.points) ||
    p.points.length > 250 ||
    !Array.isArray(p.decisions) ||
    !Array.isArray(p.conflicts) ||
    !Array.isArray(p.flags)
  )
    return false;
  if (
    !p.points.every(
      (x) =>
        x &&
        typeof x.text === 'string' &&
        kinds.includes(x.kind) &&
        ['Confirmed', 'Unclear', 'Missing'].includes(x.status) &&
        typeof x.quote === 'string' &&
        (!x.link || typeof x.link === 'string') &&
        (!x.why || typeof x.why === 'string'),
    )
  )
    return false;
  if (
    !p.conflicts.every((s) => typeof s === 'string') ||
    !p.flags.every((s) => typeof s === 'string') ||
    [p.name, p.used, p.owner, p.warning, p.stage, p.impact].some((x) => x != null && typeof x !== 'string')
  )
    return false;
  if (
    p.tasks &&
    (!Array.isArray(p.tasks) ||
      p.tasks.some(
        (t) =>
          !t ||
          typeof t.text !== 'string' ||
          ['who', 'role', 'due', 'needs', 'checks', 'state', 'notes', 'key', 'origin'].some(
            (k) => t[k] != null && typeof t[k] !== 'string',
          ),
      ))
  )
    return false;
  if (p.log && !Array.isArray(p.log)) return false;
  if (
    p.edits &&
    Object.values(p.edits).some((e) => !e || typeof e.value !== 'string' || typeof e.base !== 'string')
  )
    return false;
  return (
    p.decisions.length >= PACKS[p.type].length &&
    p.decisions.length <= PACKS[p.type].length + 20 &&
    new Set(p.decisions.map((d) => d?.id)).size === p.decisions.length &&
    p.decisions.every(
      (d, i) =>
        d &&
        typeof d.status === 'string' &&
        (i < PACKS[p.type].length
          ? d.id === PACKS[p.type][i].id && !d.followup
          : d.followup === true && typeof d.id === 'string' && /^[a-z][a-z0-9_]{0,50}$/.test(d.id)) &&
        (!d.unpriced || Array.isArray(d.unpriced)) &&
        (!d.work || (Array.isArray(d.work) && d.work.every((w) => typeof w === 'string'))) &&
        typeof d.q === 'string' &&
        typeof d.quote === 'string' &&
        Array.isArray(d.o) &&
        d.o.length >= 2 &&
        d.o.length < 100 &&
        d.o.every(
          (o) => Array.isArray(o) && typeof o[0] === 'string' && Number.isFinite(o[1]) && o[1] >= 0,
        ) &&
        (!d.blocked || Array.isArray(d.blocked)) &&
        allowed(d).length > 0 &&
        (d.choice === null || allowed(d).includes(d.choice)) &&
        (!d.plans ||
          (Array.isArray(d.plans) &&
            d.plans.length === 3 &&
            d.plans.every((i) => Number.isInteger(i) && i >= 0 && i < d.o.length))),
    )
  );
}

// A walkthrough is a proposal to discuss. It never writes to the approved scope.
export function walkthrough(s) {
  const scope = deliverables(s)
    .map((p) => p.text)
    .join(' ');
  if (!scope) return '';
  const answer = (id) => {
    const d = s.decisions.find((x) => x.id === id && !x.inactive);
    return d && d.choice !== null ? d.o[d.choice][0] : '';
  };
  if (/order(?:ing)? online|online order|whatsapp order|checkout|cart\b/i.test(scope)) {
    const start = /menu|catalog/i.test(scope)
      ? 'A customer checks the items and prices'
      : 'A customer chooses an item';
    const method = answer('orders');
    const how = method ? ' uses the agreed option (“' + method + '”)' : ' chooses how to place the order';
    return (
      start +
      ',' +
      how +
      ' and gets confirmation. Check who receives the order and what happens if it fails.'
    );
  }
  if (/\b(?:booking|book|appointment|reservation|reserve|schedule)\w*/i.test(scope))
    return 'A customer requests a time. Staff check availability and confirm or suggest another slot. Check how cancellations and double bookings should work.';
  if (/stock|inventory|catalog/i.test(scope))
    return 'Staff find a product and change its quantity. Check who can edit stock and where the latest value should appear.';
  if (/enquiry|contact form|inquiry/i.test(scope))
    return 'A visitor submits an enquiry and sees a confirmation. Check who receives it and how to handle a failed delivery.';
  if (/report|summary|dashboard/i.test(scope))
    return 'A reviewer checks a draft against sample inputs, flags corrections and approves a final version. Confirm the source and reviewer.';
  if (s.type === 'design')
    return 'The designer checks the supplied assets, shares a first direction and prepares the approved formats. Confirm revision limits and who signs off.';
  return '';
}

// A new message can reverse an earlier decision even when the question is identical.
export function revise(old, analysis) {
  const next = { ...old, used: '', warning: '', ...analysis, stage: 'New' };
  delete next.later;
  delete next.impact;
  for (const p of next.points) {
    const prior = old.points.find((x) => x.quote === p.quote && x.kind === p.kind && x.text === p.text);
    if (prior?.done && p.status === 'Confirmed') p.done = true;
  }
  for (const p of old.points.filter((x) => x.source === 'Added by team' && x.text.trim())) {
    next.points.push({ ...p, status: 'Unclear', done: false });
  }
  if (!validProject(next))
    throw Error('This revision is too large. Export a copy before reducing the request.');
  return next;
}
