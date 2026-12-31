// The private part of the "change or cancel" link: the booking id plus a
// signature, so nobody can guess or edit a link.
const enc = new TextEncoder();

const toB64 = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromB64 = (text) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

const hmacKey = (secret) =>
  crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);

export async function sign(secret, id) {
  const mac = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(`change:${id}`));
  return `${toB64(enc.encode(id))}.${toB64(mac)}`;
}

/** The booking id, or null when the link is not ours. */
export async function verify(secret, token) {
  const [head, mac] = String(token || '').split('.');
  if (!head || !mac) return null;
  try {
    const id = new TextDecoder().decode(fromB64(head));
    const ok = await crypto.subtle.verify(
      'HMAC',
      await hmacKey(secret),
      fromB64(mac),
      enc.encode(`change:${id}`)
    );
    return ok ? id : null;
  } catch {
    return null;
  }
}
