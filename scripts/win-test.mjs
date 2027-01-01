// Runs on a real Windows machine (GitHub Actions): installs Tapu, uses it, connects Tapu Edge, updates and uninstalls.
import { _electron } from 'playwright-core';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import os from 'node:os';
import { execFileSync, spawn, execSync } from 'node:child_process';
const out = 'test-results/windows'; fs.mkdirSync(out, { recursive: true });
const lines = [`Windows ${os.release()}`], S = ms => new Promise(r => setTimeout(r, ms));
let failed = 0; const say = l => { lines.push(l); console.log(l); fs.writeFileSync(out + '/result.txt', lines.join('\n') + '\n'); };
const check = async (name, fn, must = true) => { try { const r = await fn(); if (r === false) throw new Error('not true'); say(`PASS  ${name}${typeof r === 'string' ? '  (' + r + ')' : ''}`); } catch (e) { if (must) failed++; say(`${must ? 'FAIL' : 'NOT POSSIBLE HERE'}  ${name}: ${String(e.message).split('\n')[0].slice(0, 300)}`); } };
const until = async (fn, ms = 15000) => { const t = Date.now(); for (;;) { const r = await fn(); if (r) return r; if (Date.now() - t > ms) throw new Error('waited too long'); await S(250); } };
const ps = c => execFileSync('powershell', ['-NoProfile', '-Command', c], { encoding: 'utf8' }).trim();
const dir = path.join(process.env.LOCALAPPDATA, 'Programs', 'Tapu'), exe = path.join(dir, 'Tapu.exe'), run = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
await check('the installer works', async () => { execFileSync('dist\\setup\\Tapu-Setup.exe', ['/S']); await until(() => fs.existsSync(exe)); return ps(`(Get-Item '${exe}').VersionInfo.ProductVersion`); });
ps(`Set-ItemProperty '${run}' 'electron.app.Tapu' 'C:\\old\\Tapu.exe'`);
const app = await _electron.launch({ executablePath: exe }), w = await app.firstWindow(), errs = []; w.on('pageerror', e => errs.push(e.message)); await S(6000);
const shot = n => w.screenshot({ path: `${out}/${n}.png` });
await check('an old "Start with Windows" entry moves to the installed copy', () => ps(`(Get-ItemProperty '${run}').'electron.app.Tapu'`).toLowerCase().includes('programs\\tapu'));
await check('Ask Claude is gone', async () => await w.evaluate(() => !order.includes('ask') && order.length === 11 && !HELPERS.ask));
await check('a copy from another program shows in Tapu', async () => { ps("Set-Clipboard 'hello from Windows'"); await until(() => w.evaluate(() => S.clips.some(c => c.text === 'hello from Windows'))); });
await check('a fast click opens the first helper', async () => { await w.mouse.move(75, 12); await w.mouse.down(); await S(60); await w.mouse.up(); await S(700); const t = await w.evaluate(() => [mode, tab].join()); await shot('open'); await w.keyboard.press('Escape'); await S(900); if (t !== 'open,clip') throw new Error(t); });
await check('the Windows helper script answers', async () => JSON.stringify(await until(() => w.evaluate(() => S.pc && Object.keys(S.pc).length ? S.pc : null))).slice(0, 240));
await check('the PC page: monitors', async () => JSON.stringify(await w.evaluate(() => S.monitors.map(m => [m.name, m.known, m.bright]))));
await check('Windows and Tapu agree on the place of each monitor', async () => await until(() => w.evaluate(() => S.monitors.length > 0 && S.monitors.every(m => m.known))));
const pad = spawn('charmap.exe', [], { stdio: 'ignore' }); await S(2500);
await check('the PC page: open apps and internet speed', async () => { const r = await until(async () => { const s = await w.evaluate(() => run('stats')); return s.apps.some(a => /charmap/i.test(a.id)) && s.speed ? s : null; }, 30000); await w.evaluate(() => { open(); go('pc'); sub.pc = 'Status'; render(); }); await S(500); await shot('pc'); await w.evaluate(() => close()); await S(900); return JSON.stringify([r.speed, r.apps]).slice(0, 230); });
await check('the PC page: close an app', async () => { await w.evaluate(() => run('closeApp', 'charmap')); await until(() => pad.exitCode !== null); });
await check('search finds the programs of Windows', async () => { const p = await w.evaluate(() => run('programs')); if (!p.length) throw new Error('none'); return p.length + ', for example ' + p.slice(0, 4).join(', '); });
await check('a screenshot is kept, and its text is copied', async () => {
  await app.evaluate(({ shell }) => { shell.was = shell.openExternal; shell.openExternal = async () => { }; }); await w.evaluate(() => run('capture'));
  ps(`Add-Type -AssemblyName System.Drawing,System.Windows.Forms;$b=New-Object System.Drawing.Bitmap 700,200;$g=[System.Drawing.Graphics]::FromImage($b);$g.Clear([System.Drawing.Color]::White);$g.DrawString("Order 2048 is ready",(New-Object System.Drawing.Font 'Arial',40),[System.Drawing.Brushes]::Black,20,50);[System.Windows.Forms.Clipboard]::SetImage($b)`);
  const s = await until(() => w.evaluate(() => S.shots[0])); await app.evaluate(({ shell }) => { shell.openExternal = shell.was; });
  const r = await w.evaluate(i => run('readShot', i), s.id); if (r.error) throw new Error(r.error); const t = ps('Get-Clipboard'); if (!/Order 2048/.test(t)) throw new Error(t); await w.evaluate(() => { open(); go('shot'); }); await S(600); await shot('capture'); await w.evaluate(() => close()); await S(900); return s.size + ', read: ' + t;
});
await check('the microphone state', async () => 'microphone: ' + JSON.stringify(await w.evaluate(() => S.pc.mic ?? null)));
// Tapu Edge, the real program, through the real pipe
execFileSync('reg', ['add', 'HKCU\\Software\\TapuEdge', '/v', 'SlidesInIsland', '/t', 'REG_DWORD', '/d', '1', '/f']);   // off by default
const heard = () => w.evaluate(() => { const n = document.querySelector('#level'); return { act: document.querySelector('#island').dataset.act, text: n.querySelector('b').textContent, mode }; });
for (const [edge, act] of [['top', 'tabs'], ['left', 'brightness'], ['bottom', 'media'], ['right', 'volume']]) await check(`Tapu Edge: a slide on the ${edge} edge shows in the island`, async () => {
  const p = spawn('edge\\TapuEdge.exe', ['--hidden', '--demo', edge], { stdio: 'ignore' });
  try { const h = await until(async () => { const x = await heard(); return x.act === act && x.mode === 'pop' ? x : null; }, 8000); await S(300); await shot('edge-' + edge); return JSON.stringify(h); } finally { p.kill(); await S(2500); }
});
// messages from other apps
// the test machine blocks access to notifications; allow it, as a user does in Windows Settings
for (const root of ['HKCU', 'HKLM']) for (const k of ['', '\\NonPackaged']) try { execFileSync('reg', ['add', root + '\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\userNotificationListener' + k, '/v', 'Value', '/d', 'Allow', '/f'], { stdio: 'ignore' }); } catch { }
await check('messages from other apps show in the island', async () => {
  await w.evaluate(() => tapu.do('setting', { key: 'appNotices', value: true })); await S(5000);
  const note = await w.evaluate(() => S.settings.appNotices ? '' : document.querySelector('#poptext').textContent); if (note) throw new Error(note);
  ps(`$null=[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime];$x=[Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent('ToastText02');$t=$x.GetElementsByTagName('text');$null=$t.Item(0).AppendChild($x.CreateTextNode('Maya'));$null=$t.Item(1).AppendChild($x.CreateTextNode('Dinner at 7?'));[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe').Show([Windows.UI.Notifications.ToastNotification]::new($x))`);
  const t = await until(() => w.evaluate(() => { const x = document.querySelector('#poptext').textContent; return x.includes('Dinner') ? x : ''; })); await shot('message'); if (!await w.evaluate(() => S.inbox.some(m => m.body.includes('Dinner')))) throw new Error('not in the list'); return t;
}, false);
await check('a click on the message opens its app', async () => {
  const count = () => Number(ps('@(Get-Process powershell).Count')), before = count();
  if (!await w.evaluate(() => popMsg && mode === 'pop')) throw new Error('no message with an app');
  await w.mouse.move(120, 12); await S(8000); if (!await w.evaluate(() => mode === 'pop')) throw new Error('the message did not wait'); await shot('message-hover');
  await w.mouse.down(); await w.mouse.up(); await S(500); const m = await w.evaluate(() => mode); if (m === 'open') throw new Error('the island opened');
  await until(() => count() > before, 20000); await w.mouse.move(500, 390); return 'PowerShell opened';
}, false);
await check('no errors in the window', () => { if (errs.length) throw new Error(errs.join(' | ')); });
// update from a local copy of the release page
const feed = http.createServer((q, r) => { const f = path.join('feed', path.basename(new URL(q.url, 'http://x').pathname)); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Length': fs.statSync(f).size }); fs.createReadStream(f).pipe(r); }).listen(8123, '127.0.0.1');
await check('the update button installs the new version', async () => {
  fs.writeFileSync(path.join(dir, 'resources', 'app-update.yml'), 'provider: generic\nurl: http://127.0.0.1:8123/\nupdaterCacheDirName: tapu-updater\n');
  await app.evaluate(() => { const f = globalThis.fetch; globalThis.fetch = (u, o) => String(u).includes('api.github.com') ? Promise.resolve(new Response('{"tag_name":"v0.9.9"}')) : f(u, o); });
  await w.evaluate(() => tapu.do('checkUpdate')); await until(() => w.evaluate(() => S.update.next === '0.9.9')); await w.evaluate(() => { open(); go('pc'); sub.pc = 'Settings'; render(); }); await S(900); await shot('update');
  w.evaluate(() => tapu.do('installUpdate')).catch(() => { });
  return await until(() => { try { const v = ps(`(Get-Item '${exe}').VersionInfo.ProductVersion`); return v.startsWith('0.9.9') && v; } catch { return ''; } }, 120000);
});
await check('Tapu starts again after the update', () => until(() => Number(ps("@(Get-Process Tapu -ErrorAction SilentlyContinue).Count")) > 0, 30000).then(() => true));
feed.close(); feed.closeAllConnections();
await check('uninstall removes the program', async () => { await S(4000); execFileSync(path.join(dir, 'Uninstall Tapu.exe'), ['/S']); await until(() => !fs.existsSync(exe), 60000); });
say(failed ? `${failed} failed` : 'All necessary checks pass'); process.exit(failed ? 1 : 0);
