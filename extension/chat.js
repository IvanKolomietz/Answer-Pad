// Runs inside Claude, ChatGPT and Gemini. One tab at a time listens for answers from the iPad:
// the tab showing the chosen chat, or, with no chat chosen, the AI chat tab used most recently.
// An answer is attached to the message box and left there; nothing is sent until you press
// Send yourself.
(() => {
  let settings = { code: '', chat: '', active: '' };
  // Which tab is "most recently used": each tab has an id, and the one you last opened or
  // switched to writes its id down.
  const me = Math.random().toString(36).slice(2);
  const claim = () => {
    if (!alive() || document.hidden) return;
    try { chrome.storage.local.set({ active: me }).catch(shutDown); } catch (e) { shutDown(); }
  };
  // When the extension is reloaded or updated, this copy of the script is cut off from it but
  // keeps running in tabs that were already open. Chrome doesn't always say so up front: the
  // first sign can be that saving fails. Either way it stops listening and stays quiet, and the
  // new copy takes over once the tab is refreshed.
  let timer = 0, dead = false;
  function alive() {
    try { if (!dead && chrome.runtime?.id) return true; } catch (e) {}
    shutDown();
    return false;
  }
  function shutDown() {
    dead = true;
    clearInterval(timer);
    removeEventListener('focus', claim); document.removeEventListener('visibilitychange', claim);
    if (release) { release(); release = null; }
    wanted = '';
  }

  // --- Putting the answer into the message box ----------------------------------------------
  // The message box on each site: ChatGPT's and Claude's are ProseMirror editors, Gemini's sits
  // inside its rich-textarea. Anything editable is the fallback.
  const box = () => document.querySelector('#prompt-textarea[contenteditable="true"], div.ProseMirror[contenteditable="true"], rich-textarea [contenteditable="true"]')
    || document.querySelector('[contenteditable="true"]') || document.querySelector('textarea');

  // Hand Claude the file with `give(files)`, then wait to see a picture preview appear, which is
  // how Claude shows an attachment.
  function attached(file, give) {
    return new Promise(res => {
      const ob = new MutationObserver(list => {
        for (const m of list) for (const n of m.addedNodes) {
          if (n.nodeType === 1 && (n.tagName === 'IMG' || n.querySelector('img'))) { ob.disconnect(); clearTimeout(t); return res(true); }
        }
      });
      const t = setTimeout(() => { ob.disconnect(); res(false); }, 2500);
      ob.observe(document.body, { childList: true, subtree: true });
      const dt = new DataTransfer(); dt.items.add(file);
      give(dt);
    });
  }

  async function arrive(blob) {
    const file = new File([blob], 'answer-' + new Date().toTimeString().slice(0, 8).replace(/:/g, '') + '.png', { type: 'image/png' });
    // First the way a pasted picture arrives, which is how you'd add an answer by hand; then the
    // page's own file picker, as if the file had been chosen with the paperclip button.
    const b = box();
    const input = [...document.querySelectorAll('input[type="file"]')].find(i => !i.disabled && (!i.accept || /image|png|\*/.test(i.accept)));
    const ok = (b && await attached(file, dt => { b.focus(); b.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }))
      || (input && await attached(file, dt => { input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); }));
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
  // These sites change chats without reloading the page, so the address is checked every second.
  // The lock means two tabs of the same site never both take the same answer.
  let wanted = '', release = null, gen = 0;
  function check() {
    if (!alive()) return;
    const target = AP.chatTarget(settings.chat);
    const here = location.hostname + location.pathname.replace(/\/$/, '');
    // No link: the chat tab used last. A whole site: a tab of that site. One chat: that chat.
    const mine = target === '' ? settings.active === me : target.includes('/') ? here === target : location.hostname === target;
    const want = settings.code.length === 8 && target !== null && mine ? settings.code : '';
    if (want === wanted) return;
    wanted = want; const turn = ++gen;
    if (release) { release(); release = null; }
    if (!want) return;
    navigator.locks.request('answer-pad-listen', () => new Promise(res => {
      if (gen !== turn) return res();
      const stop = AP.listen(want, { image: arrive });
      release = () => { stop(); res(); };
    }));
  }

  chrome.storage.local.get(['code', 'chat', 'active'], s => { settings = { code: s.code || '', chat: s.chat || '', active: s.active || '' }; claim(); check(); });
  chrome.storage.onChanged.addListener(ch => {
    for (const k of ['code', 'chat', 'active']) if (ch[k]) settings[k] = ch[k].newValue || '';
    check();
  });
  addEventListener('focus', claim);
  document.addEventListener('visibilitychange', claim);
  timer = setInterval(check, 1000);
})();
