export const appUrl = () =>
  (
    process.env.APP_URL ||
    (process.env.RAILWAY_PUBLIC_DOMAIN
      ? 'https://' + process.env.RAILWAY_PUBLIC_DOMAIN
      : 'http://localhost:' + (process.env.PORT || 3000))
  ).replace(/\/$/, '');
export const canMail = () =>
  Boolean(
    process.env.RESEND_API_KEY &&
    process.env.MAIL_FROM &&
    (!process.env.RAILWAY_ENVIRONMENT_ID || appUrl().startsWith('https://')),
  );
export async function mail(to, subject, text) {
  if (!canMail()) {
    if (process.env.NODE_ENV === 'test' && process.env.DEBUG_TEST_MAIL === '1') console.log(text);
    return false;
  }
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to)) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(9000),
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ' + process.env.RESEND_API_KEY,
      },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, text }),
    });
    if (!r.ok) console.error('Mail delivery failed:', r.status);
    return r.ok;
  } catch {
    console.error('Mail delivery unavailable.');
    return false;
  }
}
