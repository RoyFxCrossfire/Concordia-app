async function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifySession(token, secret) {
  if (!token || !token.includes('.')) return null;
  const [payloadB64, sigB64] = token.split('.');
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  const expectedSigB64 = btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  if (!(await timingSafeEqual(expectedSigB64, sigB64))) return null;
  try {
    const payload = JSON.parse(atob(payloadB64));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

export const config = {
  matcher: ['/', '/index.html', '/boekhouden.html']
};

export default async function middleware(request) {
  const sessionSecret = process.env.SESSION_SECRET;
  const cookie = request.headers.get('cookie') || '';
  const match = cookie.match(/(?:^|;\s*)session=([^;]+)/);
  const token = match ? match[1] : null;
  const payload = sessionSecret && token ? await verifySession(token, sessionSecret) : null;

  if (!payload) {
    const url = new URL(request.url);
    const loginUrl = new URL('/login.html', url.origin);
    loginUrl.searchParams.set('next', url.pathname);
    return Response.redirect(loginUrl, 307);
  }
}
