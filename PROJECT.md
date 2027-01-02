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
- 2027-01-02 The microphone button moved from Today to PC, Status. Reason: it does not belong in the calendar.
- 2027-01-02 The installer removes Tapu Edge after it copies its settings.
- 2027-01-02 YouTube opens inside Orla as the real website, in a separate view with no access to Orla or to files. No account or key is necessary. Advertisements stay.
- 2027-01-02 The YouTube page gets the look of Orla through a style sheet (`app/tube-look.js`). Advertisements are never hidden. If YouTube changes its page, parts of its own look can come back, but it still works.
- 2027-01-02 No Google sign-in in the YouTube page. Google blocks it in embedded browsers, and we do not go around that.
- 2027-01-02 No Spotify search: Nishan removed it. Spotify cannot play inside Orla, because its web player needs a protected-content module. The play, pause and skip buttons still work with the Spotify app.

## Done checks
- [x] DC1: When I install Orla on a clean computer, then the island opens and there is one tray icon.
- [x] DC2: When I install Orla on a computer with Tapu and Tapu Edge, then my notes, pinned copies and edge settings are there, and the two old apps are gone.
- [x] DC3: When Tapu 0.6.1 updates itself, then Orla starts.
- [x] DC4: When I open PC, Edges, then I see what each edge does, and I can turn the edges off and change them.
- [ ] DC5: When I hold the ` key and slide on a touchpad edge, then brightness, volume, video or tabs change.
- [x] DC6: When Orla closes or stops suddenly, then the touchpad part closes too.
- [ ] DC7: When there is no touchpad, then the ` key types normally and the page tells me why the edges do nothing.
- [x] DC8: When the old app started with Windows, then Orla starts with Windows, and only Orla.
- [x] DC9: When I run the installer two times, then nothing is lost.
- [x] DC10: When I uninstall Orla, then the program and its start entry are gone.
- [x] DC11: When I type a song on the Music page and press Enter, then YouTube shows the results inside Orla. Special characters and Nepali letters work.
- [ ] DC12: When I click a video, then it plays in Orla, and the sound continues when the island closes. Stop ends it. (Not run with real YouTube: it blocks test computers in a data center.)
- [x] DC13: When a song with a cover picture plays, then the cover shows.

## How to run, test, back up and restore
- Run: `npm install`, `npm start`. Touchpad part: `pip install ziglang`, `npm run edge`. Installer: `npm run setup:win`.
- Test on Windows: `scripts/win-test.mjs` (GitHub Actions, branch `windows`).
- Data: `%APPDATA%\Orla\orla.json`. Edge settings: registry `HKCU\Software\Orla\Edge`. Copy both for a backup.
- Go back: uninstall Orla and install Tapu 0.6.1. The old `%APPDATA%\Tapu` is still there.

## Status
Last public version: Orla 0.7.2. In work, after the public 0.7.2: Orla 0.7.6 for Windows and Mac.
Test results: branches `windows` (41 passed) and `mac` (33 passed on each of 2 Macs), 2027-01-02.
Not run: a real touchpad or trackpad (DC5), the ` key on a computer without a touchpad (DC7), the Accessibility question on a Mac (the test Mac allows it already).
On a Mac, the saved calendar link cannot be taken over, and "Open at login" must be set again.
