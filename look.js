const { app, BrowserWindow } = require('electron'), fs = require('fs'), look = require('./app/tube-look.js'), S = ms => new Promise(r => setTimeout(r, ms));
const outline = `(() => { const out = [], seen = new Set(); const walk = (n, d) => { if (d > 30 || out.length > 260) return; const r = n.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.top > 900) return; const own = [...n.childNodes].filter(c => c.nodeType === 3).map(c => c.textContent.trim()).join(' ').slice(0, 50); if (n.tagName.includes('-') || n.id || own) out.push(' '.repeat(d) + n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + ' ' + [r.x, r.y, r.width, r.height].map(Math.round) + (own ? ' "' + own + '"' : '')); for (const c of n.children) if (!/^(svg|SCRIPT|STYLE|LINK)$/i.test(c.tagName)) walk(c, d + 1); }; walk(document.body, 0); return out.join(String.fromCharCode(10)); })()`;
app.whenReady().then(async () => {
  fs.mkdirSync('test-results/look', { recursive: true }); const w = new BrowserWindow({ width: 588, height: 434, useContentSize: true, show: true, frame: false, webPreferences: { sandbox: true } }), c = w.webContents;
  const shot = async n => fs.writeFileSync(`test-results/look/${n}.png`, (await c.capturePage()).toPNG()), dump = async n => fs.writeFileSync(`test-results/look/${n}.txt`, await c.executeJavaScript(outline).catch(e => String(e)));
  const themes = { pink: {}, night: { bg: 'color-mix(in srgb, #f4a5cf 13%, #141922)', ink: '238 241 246' } };
  await c.loadURL('https://www.youtube.com/results?search_query=man%20city%20highlights').catch(() => { }); c.setZoomFactor(.8); await S(6000);
  let key = await c.insertCSS(look(themes.pink), { cssOrigin: 'user' }); await S(1500); await shot('results'); await dump('results'); await c.executeJavaScript('window.scrollTo(0,700)'); await S(1500); await shot('results2'); await c.executeJavaScript('window.scrollTo(0,0)');
  await c.removeInsertedCSS(key); key = await c.insertCSS(look(themes.night), { cssOrigin: 'user' }); await S(700); await shot('night');
  await c.removeInsertedCSS(key); await c.insertCSS(look(themes.pink), { cssOrigin: 'user' });
  await c.executeJavaScript(`document.querySelector('a[href*="/watch?v="]').click()`, true).catch(() => { }); await S(9000); await shot('watch'); await dump('watch'); await c.executeJavaScript('window.scrollTo(0,500)'); await S(1500); await shot('watch2');
  app.exit(0);
});
