import { hashPassword, randomBase32Secret } from './_crypto.js';

export const config = { runtime: 'edge' };

export default async function handler(request) {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const expected = process.env.SETUP_SECRET;
  if (!expected) {
    return new Response(
      JSON.stringify({ error: 'SETUP_SECRET is nog niet ingesteld in Vercel. Zet die eerst als omgevingsvariabele.' }),
      { status: 500 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const { email, password, setupToken } = body;

  if (setupToken !== expected) {
    return new Response(JSON.stringify({ error: 'Ongeldige setup-code.' }), { status: 401 });
  }
  if (!email || !password || password.length < 8) {
    return new Response(
      JSON.stringify({ error: 'Vul een e-mailadres en een wachtwoord van minimaal 8 tekens in.' }),
      { status: 400 }
    );
  }

  const passwordHash = await hashPassword(password);
  const totpSecret = randomBase32Secret();
  const issuer = 'ConcordiaVenture';
  const otpauthUri =
    `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}` +
    `?secret=${totpSecret}&issuer=${encodeURIComponent(issuer)}&digits=6&period=30`;

  return new Response(JSON.stringify({ email, passwordHash, totpSecret, otpauthUri }), {
    status: 200,
    headers: { 'content-type': 'application/json' }
  });
}
