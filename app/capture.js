// Screenshots: the system tool takes the picture, Tapu keeps it in Pictures/Tapu. Reading the text in a picture uses Windows, on this computer.
const { app, shell, nativeImage } = require('electron'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const MAC = process.platform === 'darwin';
module.exports = function capture({ helper, newId }) {
  let until = 0, askNo = 0; const waiting = new Map();
  const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}.${p(d.getSeconds())}`; };
  return {
    waits: () => Date.now() < until,
    start() {
      until = Date.now() + 120000;
      if (MAC) spawn('screencapture', ['-i', '-c'], { stdio: 'ignore' }).on('error', () => { });
      else if (process.platform === 'win32') return shell.openExternal('ms-screenclip:').catch(() => { until = 0; return 'The Windows screenshot tool did not open.'; });
    },
    keep(png) {
      until = 0;
      const dir = path.join(app.getPath('pictures'), 'Tapu'); fs.mkdirSync(dir, { recursive: true });
      let file = path.join(dir, `Screenshot ${stamp()}.png`); for (let n = 2; fs.existsSync(file); n++) file = path.join(dir, `Screenshot ${stamp()} (${n}).png`);
      fs.writeFileSync(file, png);
      const img = nativeImage.createFromBuffer(png), s = img.getSize();
      const thumb = s.width / s.height > 1.5 ? img.resize({ width: Math.min(640, s.width) }) : img.resize({ height: Math.min(420, s.height) });
      return { id: newId(), path: file, name: path.basename(file), size: `${s.width} × ${s.height}`, icon: thumb.toDataURL(), at: Date.now() };
    },
    // answers { text } or { error }
    read(file) {
      if (process.platform !== 'win32' && !process.env.TAPU_TEST_HELPER) return Promise.resolve({ error: 'This works only on Windows.' });
      return new Promise(done => {
        const no = ++askNo, end = r => { clearTimeout(t); waiting.delete(no); done(r); }, t = setTimeout(() => end({ error: 'Windows did not answer. Try again.' }), 20000);
        waiting.set(no, end); helper()?.send({ c: 'ocr', id: no, path: file });
      });
    },
    answer(m) { waiting.get(m.id)?.({ text: String(m.text || '').slice(0, 100000), error: m.error ? String(m.error).slice(0, 200) : '' }); }
  };
};
