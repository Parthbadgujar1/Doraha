const DEF = {
  gemini: ['GEMINI_API_KEY', 'GEMINI_MODEL', 'gemini-flash-latest'],
  groq: ['GROQ_API_KEY', 'GROQ_MODEL', 'openai/gpt-oss-120b'],
  custom: ['AI_API_KEY', 'AI_MODEL', ''],
};
export function providers(env = process.env) {
  const list = Object.entries(DEF)
    .map(([name, [k, m, d]]) => ({ name, key: env[k]?.trim(), model: env[m]?.trim() || d }))
    .filter((p) => p.key && p.model && (p.name !== 'custom' || env.AI_BASE_URL));
  return list.sort((a, b) => (b.name === env.AI_PROVIDER) - (a.name === env.AI_PROVIDER));
}
async function call(p, prompt) {
  const g = p.name === 'gemini';
  const url = g
    ? `https://generativelanguage.googleapis.com/v1beta/models/${p.model}:generateContent`
    : (p.name === 'groq' ? 'https://api.groq.com/openai/v1' : process.env.AI_BASE_URL.replace(/\/$/, '')) +
      '/chat/completions';
  const r = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(9000),
    headers: {
      'content-type': 'application/json',
      ...(g ? { 'x-goog-api-key': p.key } : { authorization: 'Bearer ' + p.key }),
    },
    body: JSON.stringify(
      g
        ? {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }
        : {
            model: p.model,
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: 'json_object' },
          },
    ),
  });
  if (!r.ok)
    throw Error(
      {
        401: 'key rejected',
        403: 'key not allowed',
        404: 'model or address not found',
        429: 'usage limit reached',
      }[r.status] || 'error ' + r.status,
    );
  if (Number(r.headers.get('content-length') || 0) > 500000) throw Error('response too large');
  const j = await r.json();
  const s = g
    ? j.candidates[0].content.parts.map((x) => x.text || '').join('')
    : j.choices[0].message.content;
  return JSON.parse(s.replace(/^\s*```(json)?|```\s*$/g, ''));
}
export async function ask(prompt, valid = () => true) {
  const errors = [];
  for (const p of providers())
    try {
      const out = await call(p, prompt);
      if (!valid(out)) throw Error('unexpected reply format');
      return { out, provider: p.name, model: p.model };
    } catch (e) {
      errors.push(
        p.name +
          ': ' +
          (e.name === 'TimeoutError'
            ? 'timed out'
            : /^(key|model|usage|unexpected reply|error )/.test(e.message)
              ? e.message
              : 'unavailable or invalid response'),
      );
    }
  throw Error(errors.join('; ') || 'No AI key is set on the server');
}
