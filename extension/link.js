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

  nonce: () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''),

  // Listen on both relays for pictures. By default this is the laptop listening for answers from
  // the pad; with `opts.to = 'p'` it is the pad listening for problems from the laptop, on a
  // channel of its own. Pings and pictures are acknowledged, so the sender knows they arrived.
  // `on.image(blob)` gets each picture, `on.ping()` hears the pad pairing, and `on.state(n)` says
  // how many relays are connected. `opts.since` (such as '3h') also delivers pictures sent while
  // nobody was listening, and `opts.seen` is a set of ones already delivered, to skip.
  // Returns a function that stops listening.
  listen(code, on, opts = {}) {
    let closed = false;
    const sources = [], seen = opts.seen || new Set(), up = new Set(), to = opts.to || '';
    AP.deriveLink(code).then(link => {
      if (closed) return;
      for (const RELAY of AP.RELAYS) {
        const reply = text => fetch(RELAY + link.topic + to + 'r', { method: 'POST', body: text }).catch(() => {});
        const es = new EventSource(RELAY + link.topic + to + '/sse' + (opts.since ? '?since=' + opts.since : ''));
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

  // Fetch and unscramble one picture. Anything that isn't a PNG or JPEG made with this code is ignored.
  async open(url, key) {
    try {
      const data = new Uint8Array(await (await fetch(url)).arrayBuffer());
      if (data.length < 29 || data.length > AP.MAX_BYTES) return null;
      const b = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12)));
      const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47, jpeg = b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF;
      return png || jpeg ? new Blob([b], { type: png ? 'image/png' : 'image/jpeg' }) : null;
    } catch (err) { return null; }
  },

  // The laptop side of sending a problem to the pad: scramble the picture and put it on the pad's
  // channel. Resolves true once the pad says it arrived, or false if the pad isn't open right now;
  // the relay keeps it for a few hours, and the pad picks it up when it is next opened.
  async send(code, blob) {
    const link = await AP.deriveLink(code), n = AP.nonce();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, link.key, await blob.arrayBuffer()));
    const body = new Uint8Array(12 + ct.length); body.set(iv); body.set(ct, 12);
    let err;
    for (const RELAY of AP.RELAYS) {
      try {
        return await new Promise((res, rej) => {
          const es = new EventSource(RELAY + link.topic + 'pr/sse');
          let started = false, posted = false;
          const done = (fn, v) => { clearTimeout(t); es.close(); fn(v); };
          const t = setTimeout(() => posted ? done(res, false) : done(rej, new Error('timeout')), 7000);
          es.onmessage = e => { try { if (JSON.parse(e.data).message === 'got:' + n) done(res, true); } catch (x) {} };
          es.onerror = () => { if (!started) done(rej, new Error('refused')); };
          es.onopen = async () => {
            if (started) return; started = true;
            try {
              const r = await fetch(RELAY + link.topic + 'p', { method: 'PUT', body, headers: { Filename: n + '.bin' } });
              if (!r.ok) throw new Error('http' + r.status);
              posted = true;
            } catch (x) { done(rej, x); }
          };
        });
      } catch (e) { err = e; }
    }
    throw err;
  },
};
