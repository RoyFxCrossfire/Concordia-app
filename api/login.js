import { verifyPassword, verifyTotp, signSession } from './_crypto.js';

export const config = { runtime: 'edge' };

export default async function handler(request) {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  const totpSecret = process.env.ADMIN_TOTP_SECRET;
  const sessionSecret = process.env.SESSION_SECRET;

  if (!adminEmail || !passwordHash || !totpSecret || !sessionSecret) {
    return new Response(
      JSON.stringify({ error: 'Account is nog niet geconfigureerd. Doorloop eerst /setup.html.' }),
      { status: 500 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const { email, password, code } = body;

  if (!email || email.toLowerCase() !== adminEmail.toLowerCase()) {
    return new Response(JSON.stringify({ error: 'Onjuiste inloggegevens.' }), { status: 401 });
  }
  if (!(await verifyPassword(password || '', passwordHash))) {
    return new Response(JSON.stringify({ error: 'Onjuiste inloggegevens.' }), { status: 401 });
  }
  if (!(await verifyTotp(totpSecret, code || ''))) {
    return new Response(JSON.stringify({ error: 'Onjuiste of verlopen 2FA-code.' }), { status: 401 });
  }

  const token = await signSession({ sub: adminEmail }, sessionSecret);
  const headers = new Headers();
  headers.append('Set-Cookie', `session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`);
  headers.append('content-type', 'application/json');
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}
