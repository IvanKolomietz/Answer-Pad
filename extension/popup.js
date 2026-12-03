const $ = id => document.getElementById(id);
const say = (text, kind) => { $('msg').textContent = text; $('msg').className = kind || ''; };

chrome.storage.local.get(['code', 'chat'], s => {
  let code = s.code;
  if (!code) { code = AP.newCode(); chrome.storage.local.set({ code }); }
  $('code').value = AP.pretty(code);
  $('chat').value = s.chat || '';
});

function save() {
  const code = AP.clean($('code').value), chat = $('chat').value.trim();
  if (code.length !== 8) return say('The code is 8 characters.', 'warn');
  if (AP.chatTarget(chat) === null) return say('That is not a chat link from claude.ai, chatgpt.com or gemini.google.com.', 'warn');
  chrome.storage.local.set({ code, chat }, () => {
    $('code').value = AP.pretty(code);
    const t = AP.chatTarget(chat);
    say(!t ? 'Saved. Answers go to the AI chat tab you used last.'
      : t.includes('/') ? 'Saved. Keep that chat open in a tab.'
      : 'Saved. Answers go to your ' + AP.siteName(t) + ' tab, whichever chat it shows.', 'good');
  });
}
$('save').onclick = save;
for (const id of ['code', 'chat']) $(id).addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
$('new').onclick = () => { $('code').value = AP.pretty(AP.newCode()); save(); };
// Fill in the chat shown in the tab in front, if it is an AI chat. Only the address of that
// one tab is read, and only when this button is clicked.
$('here').onclick = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    const url = tabs[0] && tabs[0].url;
    if (url && AP.chatTarget(url)) { $('chat').value = url.split(/[?#]/)[0]; save(); }
    else say('Open the chat in this tab first, or paste its link.', 'warn');
  });
};
