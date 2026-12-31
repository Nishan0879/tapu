# Tapu

**An island for the top of your Windows screen.** Tapu (टापु) means "island" in Nepali.

![Tapu demo](docs/demo.gif)

[Watch the demo with sound](docs/demo.mp4)

## What it does

| Helper | What you get |
| --- | --- |
| Clipboard | Your last 30 copies. Search, pin, open links, see colors |
| Notes | Notes that save while you type |
| Ask | Open a question, or your last copy, in Claude |
| Phone | Scan a QR code to move text and files over your own Wi-Fi |
| Shelf | Drop files on the island, drag them out into another app |
| Music | Play, pause, skip, seek and volume |
| Today | Calendar (iCal link), to-do list and weather |
| Timer | Focus timer, stopwatch, reminders and world clocks |
| PC | Processor, memory, disk, brightness, app launcher and settings |

## Download

Get [Tapu-Windows.zip](https://github.com/Nishan0879/tapu/releases/latest/download/Tapu-Windows.zip) (146 MB), extract it and start `Tapu.exe`. It is for Windows 10 and 11 (64-bit). The app is not signed, so Windows can show a warning.

Move the pointer to the top center of the screen, or press `Ctrl+Shift+Space`.

## Run it from the code

You need [Node.js](https://nodejs.org) 22.12 or later on Windows 10 or 11.

```
git clone https://github.com/Nishan0879/tapu
cd tapu
npm install
npm start
```

To make a folder with `Tapu.exe`, run `npm run pack`. The result is in `dist`.

## Privacy

- Notes, pinned copies and the shelf list stay on your PC. Other copies are deleted when you quit.
- Copies that a password manager marks as private are skipped.
- "Ask" sends your text to Claude in your browser. Weather sends your city to open-meteo.com. The calendar is read from the link you paste.
- Phone transfer runs only while you turn it on. It is not encrypted, so use it on a network you trust.

## Status

Version 0.2, an early release. The interface was tested automatically. Music, volume, brightness and full-screen detection use Windows features that need more testing on real PCs. Please open an issue if something fails.

## License

MIT
