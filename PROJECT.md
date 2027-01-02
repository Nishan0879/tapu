# Orla

## Purpose
One free app for a computer: an island at the top of the screen, and controls on the touchpad edges. Before, these were two apps: Tapu and Tapu Edge.

## Rules
- Orla never deletes the notes or settings of Tapu. It copies them.
- One installer, one tray icon, one update.
- Free and open source. No trading functions.
- Nothing is published (release, repository name, posts) before Nishan tests it and says yes.

## Decisions
- 2027-01-02 New name: Orla. No paid version.
- 2027-01-02 The internal app ID stays `com.nishan0879.tapu`. With a new ID, Tapu could not update itself to Orla.
- 2027-01-02 The update address stays `Nishan0879/tapu`. GitHub sends it to the new name after a rename.
- 2027-01-02 The touchpad part stays a small separate program (`edge/`). Orla starts and stops it.
- 2027-01-02 The installer removes Tapu Edge after it copies its settings.

## Done checks
- [ ] DC1: When I install Orla on a clean computer, then the island opens and there is one tray icon.
- [x] DC2: When I install Orla on a computer with Tapu and Tapu Edge, then my notes, pinned copies and edge settings are there, and the two old apps are gone.
- [ ] DC3: When Tapu 0.6.1 updates itself, then Orla starts.
- [ ] DC4: When I open PC, Edges, then I see what each edge does, and I can turn the edges off and change them.
- [ ] DC5: When I hold the ` key and slide on a touchpad edge, then brightness, volume, video or tabs change.
- [x] DC6: When Orla closes or stops suddenly, then the touchpad part closes too.
- [ ] DC7: When there is no touchpad, then the ` key types normally and the page tells me why the edges do nothing.
- [ ] DC8: When the old app started with Windows, then Orla starts with Windows, and only Orla.
- [x] DC9: When I run the installer two times, then nothing is lost.
- [x] DC10: When I uninstall Orla, then the program and its start entry are gone.

## How to run, test, back up and restore
- Run: `npm install`, `npm start`. Touchpad part: `pip install ziglang`, `npm run edge`. Installer: `npm run setup:win`.
- Test on Windows: `scripts/win-test.mjs` (GitHub Actions, branch `windows`).
- Data: `%APPDATA%\Orla\orla.json`. Edge settings: registry `HKCU\Software\Orla\Edge`. Copy both for a backup.
- Go back: uninstall Orla and install Tapu 0.6.1. The old `%APPDATA%\Tapu` is still there.

## Status
Last public version: Tapu 0.6.1 and Tapu Edge 0.4.0. In work: Orla 0.7.0 on local branch `orla`.

Tested 2027-01-02 with Wine and Linux, not on real Windows: DC2, DC4, DC6, DC7 (page text only), DC8, DC9, DC10 and the edges program through the real pipe.
Not run: Orla on real Windows, the update from inside Tapu (DC3), a real touchpad (DC5), the saved calendar link after the change.
To do: `scripts/win-test.mjs`, the workflows, README and the Mac version still use the name Tapu.
