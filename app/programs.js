// The programs in the Start menu (or the Applications folder), for Search.
const fs = require('fs'), path = require('path'), { app } = require('electron');
let list = [], at = 0;
async function walk(dir, depth, out) {
  let items; try { items = await fs.promises.readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const i of items) {
    const p = path.join(dir, i.name);
    if (process.platform === 'darwin' && /\.app$/i.test(i.name)) out.push(p);
    else if (i.isDirectory()) { if (depth) await walk(p, depth - 1, out); }
    else if (/\.(lnk|url|appref-ms)$/i.test(i.name)) out.push(p);
  }
}
module.exports = {
  async load() {
    if (Date.now() - at < 5 * 6e4) return; at = Date.now();
    const found = [], dirs = process.env.TAPU_TEST_PROGRAMS ? [process.env.TAPU_TEST_PROGRAMS] : process.platform === 'darwin' ? ['/Applications', '/System/Applications', path.join(app.getPath('home'), 'Applications')]
      : process.platform === 'win32' ? [path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft\\Windows\\Start Menu\\Programs'), path.join(app.getPath('appData'), 'Microsoft\\Windows\\Start Menu\\Programs')] : [];
    for (const d of dirs) await walk(d, 3, found);
    const names = new Set();
    list = found.map(p => ({ name: path.basename(p).replace(/\.(lnk|url|appref-ms|app)$/i, ''), path: p }))
      .filter(a => !/uninstall|readme|release notes|\bhelp\b|website/i.test(a.name) && !names.has(a.name.toLowerCase()) && names.add(a.name.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
  },
  names: () => list.map(a => a.name),
  path: name => list.find(a => a.name === name)?.path
};
