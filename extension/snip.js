// The page opened by "Snip this tab". The picture of the tab comes from session storage, which
// lives in memory only, and is removed from there straight away.
const $ = id => document.getElementById(id);
let cropper = null;
chrome.storage.session.get('shot', ({ shot }) => {
  chrome.storage.session.remove('shot');
  if (!shot) { $('msg').textContent = 'There is no picture to send. Click Snip this tab again.'; return; }
  const img = new Image();
  img.onload = () => { cropper = makeCropper($('crop'), img); };
  img.src = shot;
});
$('cancel').onclick = () => window.close();
$('send').onclick = async () => {
  if (!cropper) return;
  const { code } = await chrome.storage.local.get('code');
  if (!code) { $('msg').textContent = 'Open the extension and set a pairing code first.'; return; }
  $('send').disabled = true; $('msg').textContent = 'Sending…';
  try {
    const got = await AP.send(code, await cropper.blob());
    $('msg').textContent = got ? 'Sent. It is on your iPad.' : 'Sent. It appears when you open Answer Pad on your iPad (within a few hours).';
    setTimeout(() => window.close(), got ? 1200 : 3500);
  } catch (e) {
    $('msg').textContent = String(e && e.message).includes('429') ? 'The relay is busy. Try again in a minute.' : 'Could not send. Check your internet connection.';
    $('send').disabled = false;
  }
};
