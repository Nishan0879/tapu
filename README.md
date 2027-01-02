# Orla

**An island for the top of your screen, and controls on the edges of your touchpad.** One free app for Windows and Mac. Orla was called Tapu and Tapu Edge before.

![Orla demo](docs/demo.gif)

[Watch the demo with sound](docs/demo.mp4)

## What it does

| Helper | What you get |
| --- | --- |
| Clipboard | Your last 30 copies. Search, pin, open links, see colors |
| Notes | Notes that save while you type |
| Phone | Scan a QR code to move text and files over your own Wi-Fi |
| Shelf | Drop files on the island, drag them out into another app |
| Music | Play, pause, skip, seek and volume. Search and watch YouTube inside Orla. Search Spotify in its app |
| Today | Calendar (iCal link), to-do list and weather |
| Timer | Focus timer, stopwatch, reminders and world clocks |
| Capture | Take a screenshot, keep it, and copy the text in it |
| Messages | See the messages of your apps, open the app with a click, choose which apps show |
| Search | Find apps, notes, copies, replies, files, tasks and messages. Just type while the island is open |
| PC | Processor, memory, disk, internet speed, the largest open apps, brightness of each monitor, app launcher and settings |

It can also show finished downloads, and messages from other apps if you turn that on. Click a message to open its app.

More things it can do:

- Save the texts that you send often, and copy them with one click (Clipboard, Replies).
- Warn you before an online meeting, with a Join button (Today).
- Mute your microphone in all apps with one click (PC, Status).
- Keep messages quiet while a focus timer runs, and count your focus time (Timer).
- Write a note with your voice, with the voice typing of Windows (Notes, Speak).
- Change the colors, the size and the helpers that show (PC, Look).

## Touchpad edges

On a laptop, hold the `` ` `` key (below Esc) and slide one finger along an edge of the touchpad:

| Edge | What it does at first |
| --- | --- |
| Left | Screen brightness |
| Right | Volume |
| Top | Browser tabs |
| Bottom | Position in the video or song |

Double-tap a top corner to open Orla or to mute the sound. A quick tap on the key still types the character. Change every edge in PC, Edges. On Windows, this needs a precision touchpad. On a Mac, it needs the Accessibility permission for Orla.

## From Tapu or Tapu Edge

Install Orla, or use the update button in Tapu. Your notes and settings stay. On Windows, the installer removes the two old apps. On a Mac, drag them to the Trash, and paste your calendar link again.

## Download

Open the [newest release](https://github.com/Nishan0879/tapu/releases/latest) and get one of these files:

- `Orla-Setup.exe` installs Orla. It does not need administrator rights. When a new version is ready, Orla tells you, and one click installs it.
- `Orla-Windows.zip` needs no installation. Extract it and start `Orla.exe`.

They are for Windows 10 and 11 (64-bit). The app is not signed, so Windows can show a warning.

**Mac:** get `Orla-Mac-Apple-chip.zip` (M1 or newer) or `Orla-Mac-Intel.zip` from the same page, and follow "Read me first" in it. The Mac version does not have messages from other apps and voice notes.

Move the pointer to the top center of the screen, or press `Ctrl+Shift+Space`.

## Run it from the code

You need [Node.js](https://nodejs.org) 22.12 or later on Windows 10 or 11.

```
git clone https://github.com/Nishan0879/tapu
cd tapu
npm install
npm start
```

To make the installer, run `npm run setup:win`. The result is in `dist/setup`.

## Privacy

- Notes, pinned copies and the shelf list stay on your PC. Other copies are deleted when you quit.
- Copies that a password manager marks as private are skipped.
- Weather sends your city to open-meteo.com. The calendar is read from the link you paste. Orla asks GitHub twice a day if there is a new version.
- Messages from other apps are off by default. Orla keeps the last 50 until you close it, and never writes them to the disk.
- Windows reads the text in a picture on your computer. Voice typing is a part of Windows, and sends your voice to Microsoft.
- Screenshots are in Pictures, Orla. "Search the web" opens Google in your browser, only when you click it.
- Phone transfer runs only while you turn it on. It is not encrypted, so use it on a network you trust.

## Status

Version 0.7, an early release. Each version is installed, used, updated and removed automatically on a real Windows machine. Music and volume need more testing on real PCs. Please open an issue if something fails.

## License

MIT
