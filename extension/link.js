// The pairing code, and how it becomes a private, encrypted channel through the relays.
// Shared by the pad, the Receive page and the extension. It lives in the extension's folder
// because an extension can only load its own files; the two web pages load it from here.
const AP = {
  ALPHABET: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',   // no look-alikes such as 0/O or 1/I/L
  // Two free public relays (ntfy). Answers travel as ordinary web traffic, so this works on
  // networks that block devices from reaching each other. Each relay limits how many
  // connections one network can have open, so the other is there when one refuses.
  RELAYS: ['https://ntfy.sh/', 'https://ntfy.envs.net/'],
  MAX_BYTES: 6 * 1024 * 1024,

  newCode() {
    const a = new Uint32Array(8); crypto.getRandomValues(a);
    return Array.from(a, n => AP.ALPHABET[n % AP.ALPHABET.length]).join('');
  },
  clean: code => String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
  pretty: code => code.slice(0, 4) + '-' + code.slice(4),
  // The AI chat sites the extension works on.
  SITES: ['claude.ai', 'chatgpt.com', 'gemini.google.com'],
  // What a chat link points at: one chat, as site and path such as chatgpt.com/c/1234…; a whole
  // site such as chatgpt.com, for a new chat that has no address of its own yet; '' for no link;
  // or null if it isn't one of those sites.
  chatTarget(link) {
    if (!link) return '';
    try {
      const u = new URL(link.trim()), path = u.pathname.replace(/\/$/, '');
      if (!AP.SITES.includes(u.hostname)) return null;
      return ['', '/new', '/app'].includes(path) ? u.hostname : u.hostname + path;
    } catch (e) { return null; }
  },
  siteName: target => ({ 'claude.ai': 'Claude', 'chatgpt.com': 'ChatGPT', 'gemini.google.com': 'Gemini' })[String(target).split('/')[0]] || 'AI chat',

  // The code is never sent anywhere. It is turned into a channel name and an encryption key,
  // so the relays only ever carry scrambled data.
  async deriveLink(code) {
    const enc = new TextEncoder();
    const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('answer-pad-v1'), iterations: 150000, hash: 'SHA-256' }, base, 512));
    const topic = 'answerpad-' + Array.from(bits.slice(0, 16), b => b.toString(16).padStart(2, '0')).join('');
    const key = await crypto.subtle.importKey('raw', bits.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return { code, topic, key };
  },

  // The laptop side: listen on both relays for the pad. Answers it pings and answers it sends
  // are acknowledged, so the pad knows they arrived. `on.image(blob)` gets each answer,
  // `on.ping()` hears the pad pairing, and `on.state(n)` says how many relays are connected.
  // Returns a function that stops listening.
  listen(code, on) {
    let closed = false;
    const sources = [], seen = new Set(), up = new Set();
    AP.deriveLink(code).then(link => {
      if (closed) return;
      for (const RELAY of AP.RELAYS) {
        const reply = text => fetch(RELAY + link.topic + 'r', { method: 'POST', body: text }).catch(() => {});
        const es = new EventSource(RELAY + link.topic + '/sse');
        sources.push(es);
        es.onopen = () => { up.add(RELAY); on.state?.(up.size); };
        es.onerror = () => { up.delete(RELAY); on.state?.(up.size); };
        es.onmessage = async e => {
          let m; try { m = JSON.parse(e.data); } catch (err) { return; }
          if (m.event !== 'message' || seen.has(RELAY + m.id)) return;
          seen.add(RELAY + m.id);
          if (m.attachment) {
            const nonce = String(m.attachment.name || '').replace(/\.bin$/, '');
            if (!/^[a-z0-9]{6,32}$/.test(nonce) || m.attachment.size > AP.MAX_BYTES) return;
            const blob = await AP.open(m.attachment.url, link.key);
            if (blob) { reply('got:' + nonce); on.image(blob); }
          } else if (/^ping:[a-z0-9]{6,32}$/.test(m.message || '')) {
            reply('pong:' + m.message.slice(5)); on.ping?.();
          }
        };
      }
    });
    return () => { closed = true; for (const es of sources) es.close(); };
  },

  // Fetch and unscramble one answer. Anything that isn't a PNG made with this code is ignored.
  async open(url, key) {
    try {
      const data = new Uint8Array(await (await fetch(url)).arrayBuffer());
      if (data.length < 29 || data.length > AP.MAX_BYTES) return null;
      const bytes = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12)));
      if (bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4E || bytes[3] !== 0x47) return null;
      return new Blob([bytes], { type: 'image/png' });
    } catch (err) { return null; }
  },
};
