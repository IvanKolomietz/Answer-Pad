# Chrome Web Store listing

Everything to paste into the Chrome Web Store Developer Dashboard
(https://chrome.google.com/webstore/devconsole). Edge Add-ons asks for the same things.

## Package

Upload `answer-pad-extension-<version>.zip`, made by `python store/build.py`. For each new version,
raise `"version"` in `extension/manifest.json`, build again, and upload the new ZIP under
**Package**. People who installed it get the update automatically within a few hours.

## Store listing tab

**Name:** Answer Pad to AI chat

**Summary** (from the manifest, at most 132 characters):
Put answers handwritten in Answer Pad on your iPad into Claude, ChatGPT or Gemini, and send problems from your laptop to the iPad.

**Description:**

Write maths by hand on your iPad, and check it with your AI on your laptop, without typing out notation.

Answer Pad (https://ivankolomietz.github.io/Answer-Pad/) is a free handwriting pad for the iPad and Apple Pencil. This extension connects it to your laptop:

• Answers to your chat: tap Send on the iPad, and the picture of your answer appears in the message box of your Claude, ChatGPT or Gemini chat. Nothing is sent to the AI until you check it and press Send yourself.
• Problems to your iPad: click Snip this tab, drag a box over the problem, and it appears on the iPad, ready to write your answer next to it. No screenshot file is saved on your laptop.

Private by design:
• No account and no sign-up. Pair the iPad with an 8-character code.
• Pictures are encrypted on your device with a key made from that code, and pass through a public relay that only sees scrambled data and deletes it after a few hours.
• No tracking, no ads, no data collected. Open source under the MIT License.

How to start: open Answer Pad on your iPad, tap Laptop, and type the code the extension shows.

**Category:** Education

**Language:** English

**Graphics:**
- Store icon: 128 × 128 — `extension/icon.png`
- At least one screenshot, 1280 × 800 (see below)
- Small promo tile, 440 × 280 (optional)

Screenshots worth taking, at 1280 × 800 (a browser window that size, captured with the Snipping
Tool; turn off its auto-save first, or delete the files afterwards):
1. A Claude or ChatGPT chat with a handwritten answer just added to the message box and the
   green "Answer added" note showing.
2. The extension's popup open, with the pairing code.
3. The snip page with a box dragged over a problem.
4. The iPad with a problem and a handwritten answer under it (take it on the iPad, then crop it
   to 1280 × 800).

## Privacy tab

**Single purpose:**
Moves pictures between Answer Pad on the user's iPad and their laptop: handwritten answers into
the message box of the user's AI chat, and problems snipped from a tab to the iPad.

**Permission justifications:**
- `storage`: keeps the pairing code, the chosen chat link, and which AI chat tab was used last.
  Session storage holds a snipped picture in memory for a moment while it is passed to the snip page.
- `activeTab`: when the user clicks "Use this tab's chat", reads the address of the tab in front to
  fill in the chat link; when they click "Snip this tab", takes a picture of that tab.
- Host permission `https://ntfy.sh/*` and `https://ntfy.envs.net/*`: the two public relays the
  encrypted pictures travel through between the iPad and the laptop.
- Content scripts on claude.ai, chatgpt.com and gemini.google.com: put the answer picture into the
  message box of the user's chat.

**Remote code:** No, I am not using remote code. (All scripts are in the package.)

**Data usage:** tick **Website content** (a snip is a picture of a web page, sent to the user's own
iPad, encrypted). Then tick all three certifications: not sold to third parties, not used for
purposes unrelated to the single purpose, not used to decide creditworthiness or for lending.

**Privacy policy URL:** https://ivankolomietz.github.io/Answer-Pad/privacy.html

## Distribution tab

Visibility **Public** (anyone can find it) or **Unlisted** (only people with the link can install
it, which suits sharing with friends). Free, all regions.

## Before submitting

- The developer account needs the one-time US$5 registration fee and a verified email.
- Review usually takes from a few days to a couple of weeks. Each later update is reviewed too,
  usually faster.
