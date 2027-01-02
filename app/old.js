// Orla was called Tapu. The first start takes over the notes, settings and "Start with Windows". The old files stay where they are.
const { app } = require('electron'), fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const RUN = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
exports.takeData = () => {
  const to = app.getPath('userData'), from = path.join(app.getPath('appData'), 'Tapu');
  if (fs.existsSync(path.join(to, 'orla.json')) || !fs.existsSync(path.join(from, 'tapu.json'))) return;
  try {
    fs.mkdirSync(to, { recursive: true });
    // "Local State" has the key that opens the saved calendar link, so it must be there before Chromium starts
    if (fs.existsSync(path.join(from, 'Local State'))) fs.copyFileSync(path.join(from, 'Local State'), path.join(to, 'Local State'));
    fs.copyFileSync(path.join(from, 'tapu.json'), path.join(to, 'orla.json'));
  } catch { }
};
const reg = (...a) => new Promise(r => execFile('reg', a, { windowsHide: true }, (e, out) => r(e ? '' : String(out))));
// An old name or an old copy must not start with Windows. This copy takes its place.
exports.takeStart = async () => {
  if (app.isPackaged && process.platform === 'darwin') for (const name of ['Tapu', 'TapuEdge']) await new Promise(r => execFile('pkill', ['-x', name], () => r()));   // two islands at the same time do not work
  if (!app.isPackaged || process.platform !== 'win32') return;
  const mine = 'electron.app.' + app.getName(), now = await reg('query', RUN, '/v', mine); let on = !!now && !now.toLowerCase().includes(process.execPath.toLowerCase());
  for (const name of ['electron.app.Tapu', 'TapuEdge', 'Kinara']) if (await reg('query', RUN, '/v', name)) { on = true; await reg('delete', RUN, '/v', name, '/f'); }
  if (on) await reg('add', RUN, '/v', mine, '/d', `"${process.execPath}"`, '/f');
};
