import { ask, providers } from './ai.js';
console.log(
  'Configured:',
  providers()
    .map((p) => p.name + ' (' + p.model + ')')
    .join(', ') || 'none',
);
try {
  const r = await ask('Return the JSON {"ok":true}', (o) => o.ok === true);
  console.log('Working:', r.provider, r.model);
} catch (e) {
  console.error('Failed:', e.message);
  process.exit(1);
}
