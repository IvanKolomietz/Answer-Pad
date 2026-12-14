# Answer Pad

A small writing pad for iPad. Handwrite a math answer with Apple Pencil and send it to whichever AI you are studying with, instead of typing out the notation.

**Try it:** https://ivankolomietz.github.io/Answer-Pad/

## Why

When an AI tutor asks for your answer, typing fractions, exponents and integrals is slow. Answer Pad sits in a small window beside your notes app, so you can write the answer by hand and pass it straight to the chat.

## How to use it

1. Open the link above in Safari on your iPad.
2. Tap Share, then **Add to Home Screen**. It opens like an app from then on.
3. Keep your notes app open and bring Answer Pad in as a Slide Over or small window.
4. Write your answer with Apple Pencil. Need more room? Drag with a finger to move the page in any direction (two fingers when **Finger** is on), and pinch with two fingers to zoom in or out.
5. Tap **Send**, pick your AI app (ChatGPT, Claude, Gemini and so on) from the share menu, and send.

**Copy** puts the picture on the clipboard instead, for pasting into a chat by hand.

## Sending to your laptop

If you chat with your AI on a laptop, the pad can send your answer there instead.

1. On the laptop, open https://ivankolomietz.github.io/Answer-Pad/receive.html and leave it open next to your chat. It shows an 8-character code.
2. In Answer Pad on the iPad, tap **Laptop**, type the code, and tap **Connect**. You only do this once; the code is remembered.
3. Tap **Send** and your answer appears on the laptop page instead of opening the share menu.
4. On the laptop, click **Copy** and press Ctrl+V in your chat.

Answers travel through the free public relay [ntfy.sh](https://ntfy.sh), with [ntfy.envs.net](https://ntfy.envs.net) as a backup, as ordinary web traffic, so this works on school and office Wi-Fi that stops devices from reaching each other directly. Each answer is encrypted on the iPad with a key made from the pairing code and decrypted on the laptop, so the relay only carries scrambled data. The relay keeps that scrambled copy for a few hours and then deletes it. The relays limit how much one network can use them, so on a crowded network one of them can refuse for a while. The laptop page listens on both and the pad switches to the other one by itself; if both refuse, Copy still works.

To go back to the share menu, tap **Laptop**, then **Stop sending to laptop**.

## Sending a problem from your laptop to the iPad

It also works the other way. Once the pad is paired, you can snip a problem on the laptop and it
appears on the pad, ready to write your answer next to it. Nothing is saved on the laptop: the
picture is taken, cropped and sent from memory, with no screenshot file.

- **On the Receive page:** click **Snip from screen**, pick the window or screen with the problem,
  drag a box over the problem and click **Send to iPad**. You can also paste a picture with
  Ctrl+V, or drop one on the page.
- **With the extension:** open the page with the problem, click the extension's icon and click
  **Snip this tab**. Drag a box over the problem and click **Send to iPad**.

On the iPad the problem lands below your writing, and the page scrolls to it. It is part of the
page: circle it with Select to move it, resize it or delete it, and when you tap Send it goes
along with your answer. If Answer Pad isn't open when you send, the problem waits on the relay,
encrypted, and appears the next time you open the app (within a few hours).

For the sharpest text, zoom in on the problem on the laptop (Ctrl and +) before snipping: the
picture can only be as sharp as it was on the laptop's screen, and more pixels on the laptop
means crisper text on the iPad.

Windows' own Snipping Tool (Win+Shift+S) saves every snip to your Pictures folder unless you turn
off "Automatically save screenshots" in its settings, so use the buttons above to keep the laptop
free of saved pictures.

## Sending straight into your AI chat

Every way of sending works with any AI that accepts pictures: the share menu on the iPad, Copy,
and the Receive page on a laptop (which copies each answer so you can press Ctrl+V in any chat).

The `extension` folder goes one step further on a laptop. It is a small Chrome or Edge extension
that puts each answer straight into the message box of your chat on **Claude** (claude.ai),
**ChatGPT** (chatgpt.com) or **Gemini** (gemini.google.com), instead of the Receive page.
Nothing is sent until you check the picture and press Send yourself.

Installing it (once):

1. On this project's GitHub page, click **Code**, then **Download ZIP**, and unzip it somewhere
   you'll keep it, such as your Documents folder. (Or `git clone` it.)
2. Open `chrome://extensions` (in Edge, `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and pick the `extension` folder inside the unzipped project.
4. Click the puzzle-piece icon in the toolbar and pin **Answer Pad to AI chat**.

Chrome runs the extension straight from that folder, so don't move or delete it afterwards.

Updating it: a loaded-by-hand extension doesn't update itself. When there's a new version:

1. Download the ZIP again and put its `extension` folder in place of your old one, in the same
   spot (or run `git pull` if you cloned it).
2. On `chrome://extensions`, click the extension's reload button.
3. Refresh your AI chat tabs, so they run the new version.

The version number shows on `chrome://extensions`. The iPad app and the Receive page don't need
any of this: they update by themselves.

Using it:

1. Click the extension's icon. It shows a pairing code. To keep the code your iPad already
   uses, type the one from the Receive page instead, then click Save.
2. Open the chat you want, click the icon again and click **Use this tab's chat**, or paste the
   chat's link. Leave the link empty to use the AI chat tab you used last.
3. On the iPad, tap Laptop, enter the code if it is new, and tap Send. The answer appears in
   the message box, and a note says to check it and press Send.

Keep that chat open in a tab. It only works on those websites in the browser, not in desktop
apps. If a site changes and the picture stops appearing, the extension says so and copies the
picture instead, so you can press Ctrl+V.

## Buttons

| Button | What it does |
| --- | --- |
| Eraser | Rubs out whatever you drag over; a circle shows where it is. It switches back to the pen when you lift the Pencil. You can also get the eraser by holding the Pencil still in one spot: a ring fills around the tip, and when it is full (about a second and a half) you have the eraser. Rub without lifting. Moving the Pencil before the ring is full cancels it |
| Select | Circle some writing, then drag it to move it, or drag the dot at its corner to resize it. While something is selected, Clear reads **Delete** and removes just that, Send and Copy read **Send part** and **Copy part** and take just that, and **Duplicate** makes a copy you can drag into place. Tap Select again to go back to the pen |
| Straight lines | Not a button: draw a line and keep the Pencil still at its end for half a second, and it snaps straight. Keep the Pencil down to swing or stretch it, then lift. Only lines that were nearly straight change, so pausing on a curve does nothing |
| Highlight | A see-through yellow marker that always sits under your writing, so you can go over words without hiding them. It is erased, moved and sent like any other writing, and holding still at the end of a stroke straightens it. Tap Highlight again to go back to the pen |
| Laser | Draws a glowing neon line for pointing at things. Lines stay while you keep drawing; once the Pencil has been up for a moment they disappear from start to finish. It is never saved or sent. Tap Laser again to go back to the pen |
| Undo | Takes back the last thing you did, including an erase, a move, a resize, or a Clear |
| Clear | Wipes the pad. Undo brings it back while the app is open |
| Finger | Lets you draw with a finger. Off by default, so a resting palm never draws |
| Lock sides | Stops the page sliding left and right, so a finger only moves it up and down. Your choice is remembered |
| Paper | Picks grid, lined or blank paper. It is only a background: sent and copied pictures are always plain white. Your choice is remembered |
| Pen and Eraser sliders | Set how thick the pen writes and how big the eraser is. A preview shows in the middle of the page while you slide, and your choice is remembered |
| Hide | Tucks all the buttons away so the whole window is paper. Tap the small **Menu** button in the corner to bring them back |
| Laptop | Pairs the pad with a laptop so answers are sent there, and problems snipped on the laptop come here |
| Copy | Copies your answer as an image |
| Send | Sends your answer to an AI app through the share menu, or to your laptop when it is paired |

## Good to know

- It works with any AI app that accepts images. Nothing is tied to one company.
- No account, no sign-up, no API key.
- Your handwriting stays on your device until you tap Send or Copy. The app has no server of its own and collects nothing.
- The image covers everything you wrote, including parts scrolled off screen. It is cropped to your writing, in dark ink on white, so it is easy for an AI to read.
- It works offline once it has been opened one time.
- Your page is kept on the iPad, so your writing is still there after you close the app or restart the iPad. Clear starts a fresh page.
- On the iPad, Send cannot place your answer into a chat automatically: iPadOS does not let one app type into another, so the share menu is the hand-off. On a laptop, the extension below can.

## Running it yourself

The app is a few static files with no build step:

- `index.html` is the pad
- `receive.html` is the laptop page that receives answers and sends problems to the pad
- `privacy.html` is the privacy policy
- `store/` has the Chrome Web Store listing text (`LISTING.md`) and `build.py`, which makes the ZIP to upload
- `extension/` is the Chrome or Edge extension. Its `link.js` holds the pairing and relay code, and `crop.js` the snipping, that the pad and the Receive page use too
- `manifest.webmanifest` and the two icons make it installable
- `sw.js` keeps it working offline

Serve the folder from any web server. Copy, Send and Add to Home Screen need a secure address (`https`) or `localhost`:

```
python -m http.server 8000
```

Then open `http://localhost:8000`.

## License

MIT. See [LICENSE](LICENSE).
