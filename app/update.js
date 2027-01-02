// Looks for a new version on GitHub. Installs it only after the user clicks.
const { app } = require('electron'), fs = require('fs'), path = require('path');
const REPO = 'Nishan0879/tapu', PAGE = `https://github.com/${REPO}/releases/latest`;
const newer = (a, b) => { const p = v => String(v).replace(/^v/, '').split('.').map(Number), [x, y] = [p(a), p(b)]; for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
module.exports = function startUpdates({ onChange, openPage }) {
  let state = { version: app.getVersion(), next: '', busy: '', error: '' }, up = null;
  const set = s => { state = { ...state, ...s }; onChange(state); };
  // The installer version can update itself. The zip and Mac versions open the download page.
  if (process.platform === 'win32' && app.isPackaged && fs.existsSync(path.join(process.resourcesPath, 'app-update.yml'))) {
    up = require('electron-updater').autoUpdater; up.autoDownload = false; up.autoInstallOnAppQuit = false; up.logger = null;
    up.on('download-progress', p => set({ busy: `Downloading ${Math.round(p.percent)}%` }));
    up.on('update-downloaded', () => { set({ busy: 'Installing' }); setTimeout(() => up.quitAndInstall(true, true), 600); });
    up.on('error', () => set({ busy: '', error: 'The update did not work. Try again later.' }));
  }
  async function check(asked) {
    if (state.busy) return;
    set({ error: '', busy: asked ? 'Checking' : '' });
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { 'User-Agent': 'Orla' }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error();
      const tag = String((await r.json()).tag_name || '').replace(/^v/, ''), found = /^\d+\.\d+\.\d+$/.test(tag) && newer(tag, state.version);
      set({ busy: '', next: found ? tag : '', error: asked && !found ? 'You have the newest version.' : '' });
    } catch { set({ busy: '', error: asked ? 'No answer. Check your internet connection.' : '' }); }
  }
  async function install() {
    if (!state.next || state.busy) return;
    if (!up) return openPage(PAGE);
    set({ busy: 'Downloading', error: '' });
    try { const f = await up.checkForUpdates(); if (!f || !newer(f.updateInfo.version, state.version)) { set({ busy: '' }); return openPage(PAGE); } await up.downloadUpdate(); }
    catch { set({ busy: '' }); openPage(PAGE); }
  }
  return { check, install, get: () => state };
};
module.exports.newer = newer;
