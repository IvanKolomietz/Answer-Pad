// Shared by the popup and the Claude page: the pairing code and how it becomes a private,
// encrypted channel. This is the same scheme receive.html uses, so the iPad can't tell them apart.
const AP = {
  ALPHABET: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',   // no look-alikes such as 0/O or 1/I/L
  RELAYS: ['https://ntfy.sh/', 'https://ntfy.envs.net/'],
  MAX_BYTES: 6 * 1024 * 1024,
  newCode() {
    const a = new Uint32Array(8); crypto.getRandomValues(a);
    return Array.from(a, n => AP.ALPHABET[n % AP.ALPHABET.length]).join('');
  },
  clean: code => String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
  pretty: code => code.slice(0, 4) + '-' + code.slice(4),
  // The chat a link points at, as a path such as /chat/1234…, or '' for any Claude tab.
  chatPath(link) {
    if (!link) return '';
    try { const u = new URL(link.trim()); return u.hostname === 'claude.ai' && u.pathname.length > 1 ? u.pathname.replace(/\/$/, '') : null; }
    catch (e) { return null; }
  },
  async deriveLink(code) {
    const enc = new TextEncoder();
    const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('answer-pad-v1'), iterations: 150000, hash: 'SHA-256' }, base, 512));
    const topic = 'answerpad-' + Array.from(bits.slice(0, 16), b => b.toString(16).padStart(2, '0')).join('');
    const key = await crypto.subtle.importKey('raw', bits.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return { topic, key };
  },
};
