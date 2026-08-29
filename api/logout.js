export const config = { runtime: 'edge' };

export default async function handler() {
  const headers = new Headers();
  headers.append('Set-Cookie', 'session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
  headers.append('content-type', 'application/json');
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}
