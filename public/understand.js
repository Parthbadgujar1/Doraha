// Rules operate on verbatim spans. Nothing in the suggestion catalogue is a requirement.
const greeting =
  /^(?:(?:hi|hello|hey|hiya|greetings|namaste|dear|good (?:morning|evening|afternoon))(?:\s+(?:everyone|there|team|sir|guys|folks|friend|all))?|thanks(?: a lot| in advance)?|thank you(?: so much)?|please advise|best regards|regards|cheers|hope (?:you['’]re|you are) (?:doing )?well|how are you|नमस्ते|नमस्कार)(?=$|[\s,!.?;:–—-])[\s,!.?;:–—-]*/i;
const quoteRequest =
  /^(?:(?:also|please)[, ]+)?(?:(?:can|could|would) you (?:please )?(?:tell me |let me know |give me |send me |send )?)?(?:how much (?:(?:will|would|does) (?:it|this|that)|(?:it|this|that) (?:will|would)) cost|(?:a |an |the )?(?:quote|estimate)(?: for (?:it|this))?|what (?:is|would be) the (?:price|cost))\s*[?.!]*$/i;
export function stripGreeting(s) {
  let t = s.trim().replace(/^[-•*]\s+/, '');
  while (greeting.test(t)) t = t.replace(greeting, '');
  return t.trim();
}
export const hasContent = (t) =>
  t.split(/[\n;]+|(?<=[.!?])\s+/).some((x) => {
    const s = stripGreeting(x);
    return /\p{L}|\d/u.test(s) && !quoteRequest.test(s);
  });
export function suggestType(t) {
  const first = t.match(
    /\b(?:mobile (?:application|app)|android app|ios app|app for (?:ios|android)|website|web site|web app|landing page|online store|logo design|brand identity|presentation|report|brochure|dashboard)\b/i,
  )?.[0];
  if (first)
    return /website|web site|web app|landing|store/i.test(first)
      ? 'website'
      : /app/i.test(first)
        ? 'app'
        : /logo|brand|brochure/i.test(first)
          ? 'design'
          : 'general';
  if (/\b(?:design|need|make|create)\b[^.!?]{0,40}\b(?:logo|poster|brand kit)\b/i.test(t)) return 'design';
  if (/\b(?:app|android|ios)\b/i.test(t)) return 'app';
  return null;
}
const stack =
  /\b(?:Shopify|WooCommerce|Stripe|Razorpay|PayPal|Tally(?:Prime)?|QuickBooks|Notion|Airtable|Freshdesk|Odoo|SAP|Microsoft Teams|Google Drive|Google Forms|Mailchimp|Zapier|Square(?: POS)?|Wix|WordPress|Magento|Squarespace|Google (?:Sheets|Calendar|Maps|Business(?: Profile)?|Reviews)|Excel|WhatsApp(?: Business)?|Instagram|Firebase|Zoho|HubSpot|Salesforce|Calendly|OpenTable|Mailchimp|Zomato|Swiggy|Toast|POS|point[- ]of[- ]sale|CRM|ERP|API|payment gateway|booking system|inventory system|accounting software|database|CMS|ordering system|existing (?:app|website|store|system|tool|platform))\b/gi;
const current =
  /\b(?:already (?:have|use|uses|using|work|run|own|built|in place)|existing (?:system|app|site|website|platform|account|setup|tool|store|database)|currently (?:use|using|have|run)|(?:i|we|they|shop|team|company|business) (?:have|own|has|use|uses|run|manage|work with|track)|(?:i['’]m|we['’]re|we are) using|our current|we['’]ve got|is (?:on|in|hosted)|using .+? now)\b/i;
const connect =
  /\b(?:connect|integrat(?:e|ion|ing)|sync|synchronise|synchronize|migrate|import|link (?:it |to )|embed|pull (?:from|in)|keep using|use our)\w*/i;
const assets =
  /\b(?:logo|brand(?:ing)?|guidelines|pictures?|photos?|images?|copy|content|text|data|files?|designs?|domain|hosting|assets?|accounts?|menu|prices?|brand kit|product list|spreadsheet|catalog|site|website|templates?)\b/i;
const responsibility =
  /\b(?:i|we|client|they|you|team|builder|customer)\s*(?:['’]ll|will|shall|can|must|to)\s+(?:supply|provide|send|write|give|share|handle|update|deliver|upload|prepare|manage)\b/i;
const order =
  /\b(?:order online|(?:place|take|accept|make|receive) (?:\w+ ){0,2}orders?(?: online)?|online order(?:ing|s)?|order(?:ing)? (?:on|via|through|by) (?:the |our )?(?:website|site|app|whatsapp))\b/i;
const optional =
  /\b(?:maybe|perhaps|possibly|optional|might|could also|consider(?:ing)?|if (?:possible|time|budget)|would be nice|not sure (?:whether|if)|can we add)\b/i;
const numMoney =
  /(?:₹|\$|€|inr|rs\.?)\s*[\d,]+(?:\.\d+)?\s*(?:k|lakh)?\b|\b[\d,]+(?:\.\d+)?\s*(?:k |lakh )?(?:rupees|inr|usd)\b/i;
const styleWords =
  /\b(?:modern|premium(?:-looking)?|clean|nice|attractive|beautiful|sleek|elegant|professional|stylish|luxurious|cool|minimalist|premium looking|eye[- ]catching)\b/gi;
const fuzzyTime = /\b(?:asap|soon|quickly|urgent(?:ly)?|fast delivery|jaldi)\b|जल्दी|लवकर/i;
const featureNoun =
  /\b(?:menu|price list|gallery|photos?|contact|form|profile|map|reviews?|reservations?|tables?|booking|appointments?|signup|sign[- ]?in|log[- ]?in|accounts?|authentication|dashboard|panel|ordering|orders?|cart|checkout|payments?|analytics|search|filters?|chat|blog|stock|tracking|inventory|catalog(?:ue)?|notifications?|alerts?|export|reports?|listing|upload|download|calendar|coupons?|wishlist|loyalty|points|discounts?|newsletter|testimonials?|section|page|sharing|support|videos?|feed|portfolio|subscriptions?|reminders?|delivery|registration|integration|scheduling|messaging|ratings?|returns?|FAQ|WhatsApp|products?|courses?|fees?|class(?:es)?|collections?|quantit(?:y|ies)|staff|users?|admins?|customers?|teachers?|student|attendance|pay online|deliveries|upload|customers?|support|invoices?|billing|barcode|reminders?|receipts?|attendance|schedules?|print|CMS|sync|logo|banner|screen|PDF|Android|iOS|app|summary|audit|charts?|pricing|multilingual|dark mode|shopping|social media|management|directory|events?|locations?|shipping)\b/i;
const rootNoun =
  /\b(?:website|web site|site|landing page|online store|mobile (?:application|app)|web app|android app|ios app|app|logo|brand identity|poster|brand kit|brochure|presentation|report|redesign|dashboard)\b/i;
const scopeCue =
  /\b(?:want|need|make|create|build|design|develop|prepare|deliver|produce|looking for|redesign|launch|would like|require)\b/i;
const title = (x) => (x ? x[0].toUpperCase() + x.slice(1) : '');
const tidy = (x) =>
  x
    .replace(/^(?:(?:a|an|the|and|also)\s+)+/i, '')
    .replace(/\s*(?:[.,!?;]+|\btoo[.!?]?)$/i, '')
    .trim();
const snippet = (s, n = 75) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const findSystems = (s) => Array.from(s.matchAll(stack), (m) => m[0]);
const unique = (list) => [...new Set(list)];
const isSmallTalk = (s) =>
  /^(?:can you |could you |please )?(?:send |give )(?:me |us )?(?:a |your |an )?(?:price|quote|cost estimate|estimate|quotation)(?: for (?:it|this))?[.?!]*$/i.test(
    s,
  ) ||
  !s ||
  quoteRequest.test(s) ||
  /^(?:not sure|(?:but )?i(?:['’]m| am) not sure how (?:that|this|it) should work(?: yet)?|(?:let me know|please help|sounds good|that's all|thanks again|thank you in advance|ok|okay|sure|bye))\s*[.!?]*$/i.test(
    s,
  );
export function evidence(text, parts, { classify, negative, instruction, uncertain, vague, date }) {
  const points = [];
  const add = (quote, kind, status = 'Confirmed', label = quote, why = '', link = '') => {
    const value = label.trim();
    if (!quote || !text.includes(quote) || !value || points.length >= 145) return;
    if (
      points.some(
        (p) =>
          p.kind === kind &&
          p.status === status &&
          tidy(p.text).toLowerCase() === tidy(value).toLowerCase(),
      )
    )
      return;
    points.push({
      kind,
      status,
      quote,
      text: value,
      source: 'Client request',
      ...(why ? { why } : {}),
      ...(link ? { link } : {}),
    });
  };
  for (const raw of parts.slice(0, 80)) {
    const s = stripGreeting(raw);
    if (isSmallTalk(s) || !/\p{L}|\d/u.test(s)) continue;
    const words = s.replace(/^[, ]*(?:and|but|also|actually)[, ]+/i, '');
    const unclear = (q, label, why, link, kind = 'note') => add(q, kind, 'Unclear', label, why, link);
    if (instruction.test(s)) {
      unclear(s, 'Instruction in the request', 'Review this line manually before using it.');
      continue;
    }
    if (
      /^(?:no (?:problem|worries|issues?)|(?:email|call|contact)(?: me| us)? (?:at )?\[(?:email|phone)\])[.!]?$/i.test(
        words,
      )
    )
      continue;
    if (
      negative.test(s) &&
      !/\b(?:no (?:later|more|less|earlier) than|not sure|don['’]?t know|not certain|cannot decide)\b/i.test(
        s,
      )
    ) {
      add(
        s,
        'exclusion',
        uncertain.test(s) || /\b(?:but|however|preference|limit|issues?)\b/i.test(s)
          ? 'Unclear'
          : 'Confirmed',
      );
      continue;
    }
    if (
      /^(?:i['’]m|i am|my name is|this is)\s+[a-z]{2,18}(?: [a-z]{2,18})?[.!]?$/i.test(words) &&
      !scopeCue.test(words) &&
      !featureNoun.test(words) &&
      !rootNoun.test(words)
    )
      continue;
    if (optional.test(s)) {
      const opt = tidy(
        words.replace(
          /^(?:(?:maybe|perhaps|possibly|optional|also|if possible|we|i|can|could|might|should|would|like to|consider|add|include|need|want|have|a|an|the)[, :]+)+/i,
          '',
        ),
      );
      const label = /table reservations?|table booking|book a table/i.test(s)
        ? 'Table reservations'
        : title(opt || tidy(words));
      unclear(
        s,
        label,
        'This was suggested as a possibility. Confirm whether it belongs in the first version.',
        'opt_' + points.length,
        'feature',
      );
      continue;
    }
    if (responsibility.test(s) && (!uncertain.test(s) || /i['’]ll|we['’]ll/i.test(s))) {
      add(s, 'responsibility', /\b(?:can|may|might|if|or)\b/i.test(s) ? 'Unclear' : 'Confirmed');
      continue;
    }
    if (
      current.test(s) &&
      !/^(?:i |we )?(?:need|want|build|create|make|develop|please build|please create|looking for)\b/i.test(
        words,
      ) &&
      (findSystems(s).length || assets.test(s)) &&
      !/^(?:please |we (?:need|want) to |i (?:need|want) to )?(?:integrate|connect|sync|import|link|migrate|redesign|upgrade|rebuild|update|improve)\b/i.test(
        words,
      )
    ) {
      const stem = s.split(
        /\s+(?:and |but )?(?=(?:we )?(?:need|want|would like|please |must |integrate|connect|sync)\b)/i,
      )[0];
      const exact = (stem.length >= 7 ? stem : s).replace(/,$/, '');
      add(exact, 'resource', uncertain.test(exact) ? 'Unclear' : 'Confirmed');
      if (s !== exact) {
        const rest = s.slice(exact.length).replace(/^[, ]*(?:and|but)?\s*/i, '');
        if (rest)
          add(
            rest,
            'feature',
            uncertain.test(rest) || negative.test(rest) ? 'Unclear' : 'Confirmed',
            title(tidy(rest)),
          );
      }
      continue;
    }
    if (
      (uncertain.test(s) && !/\b(?:may \d+|\d+ may)\b/i.test(s)) ||
      /\b(?:except|however|instead of|but)\b/i.test(words)
    ) {
      unclear(
        s,
        tidy(words),
        'The client gave options or asked a question. Get a direct answer before including this.',
        '',
        classify(s),
      );
      continue;
    }
    if (/^(?:it will be used |for )?(?:online and print|print and online|online only)[.!]?$/i.test(words)) {
      add(words, 'constraint');
      continue;
    }
    const before = points.length;
    let recognised = false;
    const fact = (q, kind, label) => {
      recognised = true;
      add(q, kind, 'Confirmed', label);
    };
    const cash = s.match(numMoney)?.[0];
    if (cash) {
      const approx = /\b(?:around|about|approximately|roughly|approx|maybe|ideally|up to|under)\b/i.test(s);
      const expr = s
        .match(
          /(?:around|about|approximately|roughly|approx|ideally|up to|under|at most|maximum|fixed at)\s+(?:₹|\$|€|inr|rs\.?)?\s*[\d,.]+(?:k| lakh)?/i,
        )?.[0]
        ?.replace(/[.,]$/, '');
      fact(
        expr?.includes(cash.trim()) ? expr : cash.trim(),
        'constraint',
        (/budget/i.test(s) ? 'Budget' : 'Amount') +
          ' · ' +
          (expr?.includes(cash.trim()) ? expr : cash.trim()) +
          (approx && !expr ? ' (approximate)' : ''),
      );
    }
    const time = s.match(date)?.[0];
    if (time || fuzzyTime.test(s)) {
      const all = [...s.matchAll(new RegExp(date, 'gi'))].map((m) => m[0]);
      const target = all.find((x) => !fuzzyTime.test(x));
      const cue = s.match(fuzzyTime)?.[0];
      if (target && !cue && !/\b(?:preferably|ideally|around|hope|aiming|target)\b/i.test(s)) {
        fact(target, 'date', (/launch|go live|live by/i.test(s) ? 'Launch' : 'Timing') + ' · ' + target);
      } else if (target || cue) {
        const q =
          target && cue
            ? s.slice(
                Math.min(s.indexOf(target), s.indexOf(cue)),
                Math.max(s.indexOf(target) + target.length, s.indexOf(cue) + cue.length),
              )
            : target || cue;
        unclear(
          q,
          target ? 'Preferred timing · ' + target : 'Timing · ' + cue,
          'Agree on a delivery date and what must be ready by then.',
          'deadline',
          'date',
        );
        recognised = true;
      }
    }
    const style = [...s.matchAll(styleWords)];
    if (style.length) {
      const span = s.slice(style[0].index, style.at(-1).index + style.at(-1)[0].length);
      unclear(
        span,
        'Look and feel · ' + span,
        'A visual reference is more useful than an adjective. Ask for an example they like.',
        'style',
      );
      recognised = true;
    }
    const speed = s.match(
      /\b(?:fast(?:[- ]loading)?|quick to load|high performance|loads? quickly|lightning fast)\b/i,
    )?.[0];
    if (speed && !/fast delivery/i.test(s)) {
      unclear(speed, 'Speed · ' + speed, 'Agree on a page, network and load time to test.', 'performance');
      recognised = true;
    }
    const responsive = s.match(
      /\b(?:mobile[- ]friendly|responsive|works? (?:well )?on (?:phones|mobile))\b/i,
    )?.[0];
    if (responsive) fact(responsive, 'feature', title(responsive) + ' layout');
    const intent = s.match(order)?.[0];
    if (intent) fact(intent, 'feature', /whatsapp/i.test(intent) ? title(intent) : 'Online ordering');
    const root = s.match(rootNoun);
    if (
      root &&
      (scopeCue.test(s.slice(0, root.index)) ||
        root.index === 0 ||
        /^(?:a|an|the)\s*$/i.test(s.slice(0, root.index))) &&
      !/^(?:the )?(?:website|site|app) (?:should|must|needs|has|is|will|can)\b/i.test(s)
    ) {
      const purpose =
        s
          .slice(root.index + root[0].length)
          .match(
            /^ for (?:my |our |a |an )?[^.,!?\n]{1,65}?(?=\s+(?:asap|quickly|soon|with|by|and|before|that|please|including|jaldi|within|to|which|where|using|on)\b|[.!?,]|$)/i,
          )?.[0] || '';
      const span =
        root[0] +
        (purpose.match(/^ for (?:android|ios)$/i) && /android and ios|ios and android/i.test(s)
          ? s.slice(root.index + root[0].length).match(/^ for (?:android and ios|ios and android)/i)?.[0] ||
            purpose
          : purpose);
      const cnt =
        s.slice(0, root.index).match(/(?:\d+|one|two|three|four|five|single)[- ]page\s*$/i)?.[0] || '';
      const action = s
        .slice(0, root.index)
        .match(
          /(?:redesign|update|migrate|fix|improve|rebuild|revamp)\s+(?:(?:my|our|the|existing|current)\s+)*$/i,
        )?.[0];
      fact((action || cnt) + span, 'deliverable', (action || cnt) + span);
    }
    const booking = s.match(
      /\b(?:book|reserve|schedule) (?:a |an |their )?(?:table|appointment|room|haircut|visit|time slot|session|class|consultation|service|slots?|appointments?)\b/i,
    )?.[0];
    if (booking) fact(booking, 'feature', title(booking));
    const lead = words.match(
      /\b(?:with|including|features?[: ]|include[s]?|have|has|add|support[s]?|needs?|wants?|require[s]?|build|create|design|prepare|make|provide|send|deliver|looking for|show|display|allow|enable|implement)\s+(.+)/i,
    );
    let list = lead?.[1] || words;
    if (root && list.includes(root[0]) && points.slice(before).some((p) => p.kind === 'deliverable')) {
      list =
        s
          .slice(root.index + root[0].length)
          .match(
            /\b(?:with|including|and|that has|that includes|featuring|that|where|which|to|so that)\s+(.+)/i,
          )?.[1] || '';
    }
    if (connect.test(s) && findSystems(s).length && !intent) {
      const action = words.match(
        /\b(?:connect(?:ed)?|integrate[ds]?|sync(?:s|ed)?|link|embed|migrate|import|pull from)\b.*$/i,
      )?.[0];
      const phrase = action || words;
      fact(phrase, 'feature', title(tidy(phrase)));
      if (!root || !list || phrase === words) continue;
      list = list
        .split(phrase)[0]
        .replace(/\s+(?:and|that|with|to)\s*$/i, '')
        .trim();
    }
    if (list && (lead || featureNoun.test(list) || /[,&]/.test(list))) {
      const items = list
        .split(/,\s*(?:and\s+)?|\s+and\s+|\s+\+\s+/i)
        .map(tidy)
        .filter(Boolean);
      let last = '';
      for (let piece of items) {
        piece = piece
          .replace(/^(?:to )?(?:show |include |display )/i, '')
          .replace(/\s+(?:asap|soon|quickly|jaldi|within \d+ (?:days?|weeks?))$/i, '')
          .trim();
        if (
          (intent && order.test(piece)) ||
          (booking && piece.includes(booking)) ||
          (/^(?:for )?(?:android|ios)$/.test(piece.toLowerCase()) &&
            /app for (?:android and ios|ios and android)/i.test(words))
        )
          continue;
        if (
          !piece ||
          /^(?:preferably|ideally|today|as soon as possible|also|about|maybe|asap|soon|later|if possible|now|fast|only|thanks?|please|quickly)$/i.test(
            piece,
          ) ||
          !s.includes(piece) ||
          /^(?:the )?(?:app|website|site) (?:must|should|is|will|can)/i.test(piece) ||
          /mobile[- ]friendly|responsive/i.test(piece) ||
          vague.test(piece) ||
          date.test(piece) ||
          numMoney.test(piece)
        )
          continue;
        if (/^(?:android|ios)$/i.test(piece)) {
          fact(piece, 'constraint', 'Platform · ' + piece);
          continue;
        }
        if (featureNoun.test(piece) || /^.+\b(?:concepts?|revisions?)$/i.test(piece)) {
          if (last && /^(?:prices?|hours?|descriptions?)$/i.test(piece)) continue;
          if (root && piece === root[0] && recognised) continue;
          const part = piece.replace(
            /^(?:(?:it|customers?|users?|visitors?|staff|we|the site) (?:should|must|can|will|need to|should be able to) (?:have |see |use )?)/i,
            '',
          );
          if (!part) continue;
          fact(
            items.length === 1 && /^add\b/i.test(words) ? words : part,
            /\b(?:revisions?|concepts?)$/i.test(part) ? 'constraint' : 'feature',
            title(part),
          );
          last = part;
        } else if (
          items.length > 1 &&
          lead &&
          /[a-z]{3}/i.test(piece) &&
          !/^for |^to |^using |^about |^including |^my |^our |^it |^but |^plus /i.test(piece) &&
          /^[\w -]{3,48}$/.test(piece)
        ) {
          unclear(piece, title(piece), 'Confirm what this item should include.', '', 'feature');
        }
      }
    }
    if (/\bsimple\b/i.test(s) && recognised && !style.length)
      unclear(
        s.match(/\bsimple\b/i)[0],
        'What “simple” means',
        'Agree on which actions are essential at launch.',
        'simplicity',
      );
    if (!recognised && points.length === before) {
      let kind = classify(s);
      if (kind === 'note' && scopeCue.test(s)) kind = 'deliverable';
      if (vague.test(s) || kind === 'note')
        unclear(
          s,
          s,
          'The request does not give a measurable outcome. Ask what success looks like.',
          '',
          kind,
        );
      else add(s, kind);
    }
  }
  if (parts.length > 80 || points.length >= 145)
    points.push({
      kind: 'note',
      text: 'Long request. Check the original for any remaining details.',
      status: 'Unclear',
      quote: '',
      source: 'Review remaining lines',
    });
  return points.sort((a, b) => Number(b.kind === 'deliverable') - Number(a.kind === 'deliverable'));
}

// Keep the original estimate IDs stable so saved links and earlier projects still work.
// Follow-ups carry no hours. Their options only become scope after an explicit answer.
const why = {
  orders: 'A message, a link and a full checkout take different amounts of work.',
  pages: 'Page count affects the content, design and testing needed.',
  editing: 'An editable site needs a way for staff to update it.',
  content: 'Missing copy can delay the launch even when the design is ready.',
  style: 'A reference helps the designer understand what the client means.',
  deadline: 'Agree on a delivery date and what must be ready by then.',
  budget: 'A firm limit changes which features can fit in the first version.',
  hosting: 'Check what is already set up before purchasing a new service.',
  done: 'Define the final checks and who accepts the work.',
  platform: 'Each platform needs its own release and device tests.',
  access: 'Different roles need different controls and permissions.',
  alerts: 'The delivery channel affects consent, setup and testing.',
  sync: 'Offline changes and shared data need different storage and recovery rules.',
};
export function tailor({ type, decisions, points }, text, manual, ai) {
  const get = (id) => decisions.find((d) => d.id === id);
  for (const d of decisions) d.why = why[d.id] || 'Choose an option to define the handoff and effort.';
  const fact = points.filter((p) => p.kind !== 'exclusion' && p.status === 'Confirmed');
  const wanted = fact
    .filter((p) => p.kind === 'feature' || p.kind === 'deliverable')
    .map((p) => p.quote)
    .join(' ');
  const excludes = factOf('exclusion')
    .map((p) => p.quote)
    .join(' ');
  function factOf(kind) {
    return points.filter((p) => p.kind === kind && p.status === 'Confirmed');
  }
  const resources = factOf('resource');
  const systems = unique(resources.flatMap((p) => findSystems(p.quote)));
  const extra = (id, q, opts, reason, priority, quote = '', work = []) => {
    if (get(id) || decisions.filter((d) => d.followup).length >= 20) return;
    decisions.push({
      id,
      q,
      o: opts.map((label) => [label, 0]),
      why: reason,
      priority,
      quote,
      work,
      followup: true,
      choice: null,
      status: quote ? 'Unclear' : 'Missing',
      source: '',
      blocked: [],
      plans: [0, 0, 0],
    });
  };
  const business =
    /\b(?:bakery|coffee|café|cafe|restaurant|shop|ordering|checkout|store|menu|sell|commerce|products?|pizza|cart|orders?|payments?|food delivery|boutique|ecommerce|diner|whatsapp)\b/i;
  const explicitOrder = order.test(wanted);
  const needsPayment =
    /\b(?:online payments?|pay online|checkout|via (?:stripe|razorpay|paypal)|payment gateway)\b/i.test(
      wanted,
    );
  const paidCheckout =
    /\b(?:checkout with (?:stripe|razorpay)|(?:stripe|razorpay) (?:for )?checkout|online checkout|cart and online payment)\b/i.test(
      wanted,
    );
  const orders = get('orders');
  if (orders) {
    const shop = business.test(wanted) || (manual && business.test(text));
    const genericExclusion =
      /payment/i.test(excludes) &&
      !/\b(?:booking|appointments?|portfolio|gallery|blog|salon|clinic|school|report|calendar|doctor|service|profile)\b/i.test(
        wanted,
      );
    orders.inactive =
      (!shop && !genericExclusion) ||
      /\b(?:no online ordering|no orders|without ordering|no ordering|informational only)\b/i.test(
        excludes,
      );
    if (paidCheckout && !manual && !orders.blocked.includes(2)) {
      orders.choice = 2;
      orders.status = 'Confirmed';
      orders.source = 'Client request';
      orders.quote =
        fact.find((p) => /checkout|cart and online payment/i.test(p.quote))?.quote || orders.quote;
    }
    if (needsPayment && orders.choice === null && !orders.inactive && !orders.blocked.includes(2)) {
      orders.q = 'How should we take payment online?';
      orders.o[0] = ['Hosted payment link', 0];
      orders.o[1] = ['Connect an existing checkout', 0];
      orders.unpriced = [0, 1];
      orders.plans = [2, 2, 2];
      orders.needsEstimate = true;
      orders.priority = 108;
      orders.quote = fact.find((p) => /payment|pay online|checkout/i.test(p.quote))?.quote || orders.quote;
      orders.status = 'Unclear';
      orders.why =
        'The payment method determines who hosts checkout, confirms payment and handles failures.';
    } else if (explicitOrder && orders.choice === null) {
      orders.q = 'How should customers place their online orders?';
      orders.blocked = unique([...orders.blocked, 0]);
      orders.o.push(['Link to an existing ordering service', 0]);
      orders.unpriced = [3];
      if (orders.blocked.length > 2) {
        orders.o.push(['Collect orders in a form', 0]);
        orders.unpriced.push(4);
      }
      orders.priority = 110;
      orders.quote = fact.find((p) => order.test(p.quote))?.quote || orders.quote;
      orders.status = 'Unclear';
      const priced = [1, 2].filter((i) => !orders.blocked.includes(i));
      if (!priced.length) orders.needsEstimate = true;
      orders.plans = priced.length === 2 ? [1, 1, 2] : Array(3).fill(priced[0] ?? 3);
    } else if (!orders.inactive && orders.choice === null) orders.priority = 75;
  }
  const deadline = get('deadline'),
    budget = get('budget');
  const timing = points.find((p) => p.link === 'deadline');
  const exact = factOf('date');
  if (deadline && timing) {
    const target = timing.text.match(/(?:within|in) \d+ (?:days?|weeks?|months?)/i)?.[0];
    deadline.priority = target ? 94 : get('orders') && !get('orders').inactive ? 18 : 30;
    deadline.quote = timing.quote;
    deadline.status = 'Unclear';
    deadline.choice = null;
    if (target) {
      deadline.q = 'What do you need ' + target + '?';
      deadline.o = [
        ['A design preview', 0],
        ['A working first version', 0],
        ['The full launch', 0],
      ];
    } else deadline.q = 'What delivery date would work for you?';
  } else if (deadline && exact.length === 1 && !manual) {
    if (deadline.choice == null) {
      deadline.o.push([exact[0].quote, 0]);
      deadline.choice = deadline.o.length - 1;
    }
    deadline.status = 'Confirmed';
    deadline.source = 'Client request';
    deadline.quote = exact[0].quote;
  }
  if (budget) {
    const cash = text.match(numMoney)?.[0].trim();
    if (cash && budget.choice === null && /\bbudget\b/i.test(text)) {
      budget.q = 'Is ' + cash + ' a firm limit or a target?';
      budget.o = [
        ['Firm limit', 0],
        ['Flexible target', 0],
        ['Quote options first', 0],
      ];
      budget.priority = 78;
    }
  }
  if (get('style') && points.some((p) => p.link === 'style')) {
    const d = get('style');
    d.q = 'Which look is closest to what you have in mind?';
    d.quote = points.find((p) => p.link === 'style').quote;
    d.why = 'Choose a direction, or share a reference in your own words.';
  }
  if (get('logo') && !/logo|brand identity|लोगो/i.test(wanted) && !manual) get('logo').inactive = true;
  for (const p of points) {
    if (p.link?.startsWith('opt_')) {
      extra(
        p.link,
        'Should we include ' +
          snippet(p.text[0].toLowerCase() + p.text.slice(1)) +
          ' in the first version?',
        ['Include at launch', 'Save for later', 'Leave it out'],
        p.why,
        99,
        p.quote,
        [p.text],
      );
    } else if (p.link === 'simplicity') {
      extra(
        'simplicity',
        'What is essential for the first version?',
        ['One main action', 'Core features only', 'A prototype for feedback'],
        p.why,
        52,
        p.quote,
      );
    } else if (p.link === 'performance') {
      extra(
        'performance',
        'How should we check that it feels fast?',
        ['Agree on a mobile load time', 'Test on a specific device', 'Review a live demo'],
        p.why,
        53,
        p.quote,
      );
    } else if (p.link === 'style' && !get('style')) {
      extra(
        'style',
        'How should the design direction be chosen?',
        ['I’ll share a reference', 'Suggest two directions', 'Follow the existing brand'],
        p.why,
        65,
        p.quote,
      );
    }
  }
  for (const system of systems.slice(0, 4)) {
    if (/no (?:new )?(?:integration|connection|sync)/i.test(excludes)) continue;
    if (
      fact.some(
        (p) =>
          p.kind === 'feature' &&
          connect.test(p.quote) &&
          p.quote.toLowerCase().includes(system.toLowerCase()),
      ) ||
      excludes.toLowerCase().includes(system.toLowerCase())
    )
      continue;
    const ref = resources.find((p) => p.quote.includes(system));
    const key = 'use_' + system.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const query = points.find(
      (p) => p.status === 'Unclear' && /\b(?:sync|connect|integrate)\b/i.test(p.quote) && !p.link,
    );
    if (query) query.link = key;
    const calendar = /calend|opentable|booking/i.test(system);
    const chat = /whatsapp|instagram/i.test(system);
    const web = /website|wordpress|shopify|wix|squarespace|store|app/i.test(system);
    const options = calendar
      ? ['Keep it separate', 'Link to the booking page', 'Sync availability and bookings']
      : chat
        ? ['Keep it separate', 'Add a link', 'Connect automated messages']
        : web
          ? ['Keep it separate', 'Improve the existing site or app', 'Migrate selected content']
          : ['Keep it separate', 'Import existing data once', 'Keep the systems connected'];
    const work = calendar
      ? ['', 'Link to ' + system, 'Sync bookings with ' + system]
      : chat
        ? ['', 'Add a link to ' + system, 'Connect messages to ' + system]
        : web
          ? ['', 'Update ' + system, 'Migrate content from ' + system]
          : ['', 'Import data from ' + system, 'Connect to ' + system];
    extra(
      key,
      'How should we use ' + (/existing/i.test(system) ? 'your ' : '') + system + '?',
      options,
      calendar
        ? 'A link is simpler. Live availability needs permission to read and update bookings.'
        : 'Check access and supported data before estimating a connection.',
      106,
      ref.quote,
      work,
    );
  }
  if (
    !manual &&
    !fact.some((p) => p.kind === 'feature') &&
    !systems.length &&
    !business.test(wanted) &&
    ['website', 'app'].includes(type)
  ) {
    extra(
      'outcome',
      'What should a visitor be able to do first?',
      ['Find information', 'Send an enquiry', 'Complete a transaction'],
      'The main action determines which pages and features are needed.',
      100,
    );
  }
  if (
    /\b(?:booking|book|reserve|appointments?|reservations?|schedule|calendar)\b/i.test(wanted) &&
    !systems.some((x) => /calend|opentable|booking/i.test(x)) &&
    !/no (?:integration|sync|calendar)/i.test(excludes)
  ) {
    extra(
      'booking_flow',
      'How will a booking be confirmed?',
      ['Staff approves each request', 'Use an existing booking service', 'Show live availability'],
      'This determines whether staff need a calendar connection and how to avoid double bookings.',
      97,
    );
  }
  if (
    /\b(?:orders?|ordering|stock|inventory|catalogue?|menu|products?)\b/i.test(wanted) &&
    !systems.length &&
    !/no (?:integration|sync|pos|system)/i.test(excludes)
  ) {
    extra(
      'product_source',
      'Where do you manage prices and availability today?',
      ['In a file or spreadsheet', 'In a shop or POS system', 'We need a new list'],
      'Find the current source before suggesting an import or a live connection.',
      explicitOrder ? 89 : 16,
    );
  }
  if (
    type !== 'general' &&
    /\b(?:reviews|customer review|testimonials?)\b/i.test(wanted) &&
    !/google reviews/i.test(wanted)
  ) {
    extra(
      'reviews_source',
      'Where should the reviews come from?',
      ['I’ll supply approved quotes', 'Link to an existing review page', 'Collect reviews here'],
      'Collecting new reviews may require moderation. Reusing an existing page may be simpler.',
      61,
    );
  }
  if (
    /\b(?:payments?|checkout|pay online)\b/i.test(wanted) &&
    !/(?:stripe|razorpay|paypal)/i.test(wanted) &&
    !systems.some((x) => /stripe|razorpay|paypal|gateway/i.test(x)) &&
    !/payment|checkout/i.test(excludes)
  ) {
    extra(
      'gateway',
      'Do you already have a payment service?',
      ['Yes, use our account', 'Help us choose one', 'Use a hosted payment link'],
      'Account setup and test payments can affect the launch date.',
      91,
    );
  }
  if (
    /contact form|enquiry form|inquiry form/i.test(wanted) &&
    !systems.some((x) => /crm|hubspot/i.test(x))
  ) {
    extra(
      'contact_destination',
      'Where should a form submission go?',
      ['A team inbox', 'An existing CRM', 'A private dashboard'],
      'Agree on who receives the message and how the visitor knows it arrived.',
      27,
    );
  }
  if (
    /\b(?:student|staff|client|admin|customer) (?:login|account|panel|portal|dashboard)|(?:admin|staff) access/i.test(
      wanted,
    ) &&
    type !== 'app'
  ) {
    extra(
      'roles',
      'Who should be able to see or change records?',
      ['Staff only', 'Each customer sees their own records', 'Separate staff and customer areas'],
      'Define access boundaries before building the login and administration screens.',
      93,
    );
  }
  const integration = fact.find(
    (p) => p.kind === 'feature' && connect.test(p.quote) && findSystems(p.quote).length,
  );
  if (integration) {
    const system = findSystems(integration.quote)[0];
    extra(
      'connection_scope',
      'What should the connection with ' + system + ' do?',
      ['Read existing data', 'Send new records', 'Keep both sides in sync'],
      'Agree on the fields, direction and owner of the data before asking for access.',
      102,
      integration.quote,
    );
  }
  if (/\b(?:inventory|stock|billing)\b/i.test(wanted)) {
    extra(
      'stock_owner',
      'What should happen when stock changes?',
      ['Staff update it manually', 'Update it after each sale', 'Import scheduled updates'],
      'A single source of stock counts helps prevent conflicting updates.',
      82,
    );
  }
  if (type === 'general' && /\b(report|data|spreadsheet|dashboard)\b/i.test(wanted)) {
    extra(
      'data_source',
      'Which data can we use for the first draft?',
      ['I’ll send a sample', 'Use an approved export', 'Use example data for review'],
      'An agreed source lets the reviewer check results against real inputs.',
      84,
    );
  }
  if (type === 'design' && /logo|brand|design|poster|brochure/i.test(wanted)) {
    extra(
      'brand_inputs',
      'Which brand materials can we reuse?',
      ['I’ll send guidelines', 'Use current artwork', 'Start a new direction'],
      'Identify reusable assets and permissions before designing new ones.',
      67,
    );
  }
  if (!manual) {
    for (const a of (Array.isArray(ai?.clarifications) ? ai.clarifications : []).slice(0, 3)) {
      if (
        typeof a?.quote !== 'string' ||
        typeof a.q !== 'string' ||
        typeof a.reason !== 'string' ||
        !a.quote ||
        !text.includes(a.quote) ||
        !hasContent(a.quote) ||
        !a.q?.endsWith('?') ||
        !Array.isArray(a.options) ||
        a.options.length < 2 ||
        get(a.topic) ||
        decisions.some((d) => d.q.toLowerCase() === a.q.toLowerCase())
      )
        continue;
      if (
        /password|passcode|secret|api key|credential|one.time code|https?:|@/i.test(
          [a.q, a.reason, ...a.options].join(' '),
        )
      )
        continue;
      if (points.some((p) => p.kind === 'exclusion' && p.quote.includes(a.quote))) continue;
      extra('suggest_' + decisions.length, a.q, a.options, a.reason, 57, a.quote);
      const d = decisions.at(-1);
      if (d.q === a.q) d.suggested = true;
    }
  }
  return decisions;
}
export function titleFor(s) {
  const core = s.points.find((p) => p.kind === 'deliverable' && p.status === 'Confirmed');
  const focus = core || s.points.find((p) => p.kind === 'feature' && p.status === 'Confirmed');
  return (
    s.name ||
    title(
      snippet(
        focus?.text ||
          {
            website: 'Website request',
            app: 'App request',
            design: 'Design request',
            general: 'Project request',
          }[s.type],
        78,
      ),
    )
  );
}
