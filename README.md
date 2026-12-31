# Tapu

**An island for the top of your Windows screen.** Tapu (टापु) means "island" in Nepali.

![Tapu demo](docs/demo.gif)

[Watch the demo with sound](docs/demo.mp4)

## What it does

| Helper | What you get |
| --- | --- |
| Clipboard | Your last 30 copies. Search, pin, open links, see colors |
| Notes | Notes that save while you type |
| Phone | Scan a QR code to move text and files over your own Wi-Fi |
| Shelf | Drop files on the island, drag them out into another app |
| Music | Play, pause, skip, seek and volume |
| Today | Calendar (iCal link), to-do list and weather |
| Timer | Focus timer, stopwatch, reminders and world clocks |
| PC | Processor, memory, disk, internet speed, the largest open apps, brightness of each monitor, app launcher and settings |

It can also show finished downloads, and messages from other apps if you turn that on. Click a message to open its app.

With [Tapu Edge](https://github.com/Nishan0879/kinara), your touchpad edges control volume, brightness, video position and tabs, and the slides can show in the island.

## Download

Open the [newest release](https://github.com/Nishan0879/tapu/releases/latest) and get one of these files:

- `Tapu-Setup.exe` installs Tapu. It does not need administrator rights. When a new version is ready, Tapu tells you, and one click installs it.
- `Tapu-Windows.zip` needs no installation. Extract it and start `Tapu.exe`.

They are for Windows 10 and 11 (64-bit). The app is not signed, so Windows can show a warning.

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
- Weather sends your city to open-meteo.com. The calendar is read from the link you paste. Tapu asks GitHub twice a day if there is a new version.
- Messages from other apps are off by default. Tapu shows them and does not save them.
- Phone transfer runs only while you turn it on. It is not encrypted, so use it on a network you trust.

## Status

Version 0.5, an early release. Each version is installed, used, updated and removed automatically on a real Windows machine. Music and volume need more testing on real PCs. Please open an issue if something fails.

## License

MIT
