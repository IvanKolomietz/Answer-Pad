// Runs inside claude.ai. One Claude tab at a time listens for answers from the iPad: the tab
// showing the chosen chat, or, with no chat chosen, any Claude tab. An answer is attached to the
// message box and left there; nothing is sent until you press Send yourself.
(() => {
  let settings = { code: '', chat: '' }, listening = null, wanted = '';

  // --- Listening on the relays -------------------------------------------------------------
  function listen(code) {
    let closed = false, sources = [];
    const seen = new Set();
    const stop = () => { closed = true; for (const es of sources) es.close(); };
    AP.deriveLink(code).then(link => {
      if (closed) return;
      for (const RELAY of AP.RELAYS) {
        const reply = text => fetch(RELAY + link.topic + 'r', { method: 'POST', body: text }).catch(() => {});
        const es = new EventSource(RELAY + link.topic + '/sse');
        sources.push(es);
        es.onmessage = async e => {
          let m; try { m = JSON.parse(e.data); } catch (err) { return; }
          if (m.event !== 'message' || seen.has(RELAY + m.id)) return;
          seen.add(RELAY + m.id);
          if (m.attachment) {
            const nonce = String(m.attachment.name || '').replace(/\.bin$/, '');
            if (!/^[a-z0-9]{6,32}$/.test(nonce) || m.attachment.size > AP.MAX_BYTES) return;
            const blob = await open(m.attachment.url, link.key);
            if (blob) { reply('got:' + nonce); arrive(blob); }
          } else if (/^ping:[a-z0-9]{6,32}$/.test(m.message || '')) {
            reply('pong:' + m.message.slice(5));
          }
        };
      }
    });
    return stop;
  }

  async function open(url, key) {
    try {
      const data = new Uint8Array(await (await fetch(url)).arrayBuffer());
      if (data.length < 29 || data.length > AP.MAX_BYTES) return null;
      const bytes = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12)));
      if (bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4E || bytes[3] !== 0x47) return null;   // must be a PNG
      return new Blob([bytes], { type: 'image/png' });
    } catch (err) { return null; }   // not ours, or scrambled with a different code
  }

  // --- Putting the answer into the message box ----------------------------------------------
  const box = () => document.querySelector('div.ProseMirror[contenteditable="true"]') || document.querySelector('[contenteditable="true"]');
  // Did a picture preview appear on the page within `ms`? That is how Claude shows an attachment.
  function previewAppears(ms) {
    return new Promise(res => {
      const ob = new MutationObserver(list => {
        for (const m of list) for (const n of m.addedNodes) {
          if (n.nodeType === 1 && (n.tagName === 'IMG' || n.querySelector('img'))) { ob.disconnect(); clearTimeout(t); return res(true); }
        }
      });
      ob.observe(document.body, { childList: true, subtree: true });
      const t = setTimeout(() => { ob.disconnect(); res(false); }, ms);
    });
  }

  async function arrive(blob) {
    const file = new File([blob], 'answer-' + new Date().toTimeString().slice(0, 8).replace(/:/g, '') + '.png', { type: 'image/png' });
    // First the way a pasted picture arrives, which is how you already add answers by hand.
    const b = box();
    if (b) {
      const dt = new DataTransfer(); dt.items.add(file);
      const seen = previewAppears(2500);
      b.focus();
      b.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      if (await seen) return done(true);
    }
    // Then the page's own file picker, as if the file had been chosen from the paperclip button.
    const input = [...document.querySelectorAll('input[type="file"]')].find(i => !i.disabled && (!i.accept || /image|png|\*/.test(i.accept)));
    if (input) {
      const dt = new DataTransfer(); dt.items.add(file);
      const seen = previewAppears(2500);
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      if (await seen) return done(true);
    }
    done(false, blob);
  }

  function done(ok, blob) {
    if (ok) { toast('Answer added. Check it, then press Send.'); box()?.focus(); }
    else {
      toast('Answer Pad could not add the picture here. Click in the message box and press Ctrl+V.', 6000);
      try { navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); } catch (e) {}
    }
    if (document.hidden) {
      const title = document.title; document.title = '● New answer';
      const back = () => { if (!document.hidden) { document.title = title; document.removeEventListener('visibilitychange', back); } };
      document.addEventListener('visibilitychange', back);
    }
  }

  let toastEl = null, toastTimer = 0;
  function toast(text, ms = 3500) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.setAttribute('role', 'status');
      Object.assign(toastEl.style, {
        position: 'fixed', left: '50%', bottom: '120px', transform: 'translateX(-50%)', zIndex: 2147483647,
        background: '#1f6f5c', color: '#fff', font: '600 14px system-ui, sans-serif', padding: '10px 16px',
        borderRadius: '14px', boxShadow: '0 4px 18px rgba(0,0,0,.25)', maxWidth: 'calc(100% - 32px)', pointerEvents: 'none',
      });
      document.documentElement.append(toastEl);
    }
    toastEl.textContent = text; toastEl.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
  }

  // --- Which tab listens ---------------------------------------------------------------------
  // Claude changes chats without reloading the page, so the address is checked every second.
  // The lock means two Claude tabs never both take the same answer.
  let release = null, gen = 0;
  function check() {
    const path = AP.chatPath(settings.chat);
    const here = location.pathname.replace(/\/$/, '');
    const want = settings.code.length === 8 && path !== null && (path === '' || here === path) ? settings.code : '';
    if (want === wanted) return;
    wanted = want; const mine = ++gen;
    if (release) { release(); release = null; }
    if (!want) return;
    navigator.locks.request('answer-pad-listen', () => new Promise(res => {
      if (gen !== mine) return res();
      listening = listen(want);
      release = () => { listening(); listening = null; res(); };
    }));
  }

  chrome.storage.local.get(['code', 'chat'], s => { settings = { code: s.code || '', chat: s.chat || '' }; check(); });
  chrome.storage.onChanged.addListener(ch => {
    if (ch.code) settings.code = ch.code.newValue || '';
    if (ch.chat) settings.chat = ch.chat.newValue || '';
    check();
  });
  setInterval(check, 1000);
})();
