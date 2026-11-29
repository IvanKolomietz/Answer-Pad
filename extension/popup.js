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
  if (AP.chatPath(chat) === null) return say('That is not a Claude chat link. It should start with https://claude.ai/', 'warn');
  chrome.storage.local.set({ code, chat }, () => {
    $('code').value = AP.pretty(code);
    say(chat ? 'Saved. Keep that chat open in a tab.' : 'Saved. Keep a Claude tab open.', 'good');
  });
}
$('save').onclick = save;
for (const id of ['code', 'chat']) $(id).addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
$('new').onclick = () => { $('code').value = AP.pretty(AP.newCode()); save(); };
// Fill in the chat shown in the tab in front, if it is a Claude chat. Only the address of that
// one tab is read, and only when this button is clicked.
$('here').onclick = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    const url = tabs[0] && tabs[0].url;
    if (url && AP.chatPath(url)) { $('chat').value = url.split(/[?#]/)[0]; save(); }
    else say('Open the Claude chat in this tab first, or paste its link.', 'warn');
  });
};
