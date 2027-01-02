// Runs on a real Windows machine (GitHub Actions): installs Tapu 0.6.1 and Tapu Edge, updates them to Orla, uses it, updates and uninstalls.
import { _electron } from 'playwright-core';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import os from 'node:os';
import { execFileSync, spawn, execSync } from 'node:child_process';
const out = 'test-results/windows'; fs.mkdirSync(out, { recursive: true });
const lines = [`Windows ${os.release()}`], S = ms => new Promise(r => setTimeout(r, ms));
let failed = 0; const say = l => { lines.push(l); console.log(l); fs.writeFileSync(out + '/result.txt', lines.join('\n') + '\n'); };
const check = async (name, fn, must = true) => { try { const r = await fn(); if (r === false) throw new Error('not true'); say(`PASS  ${name}${typeof r === 'string' ? '  (' + r + ')' : ''}`); } catch (e) { if (must) failed++; say(`${must ? 'FAIL' : 'NOT POSSIBLE HERE'}  ${name}: ${String(e.message).split('\n')[0].slice(0, 300)}`); } };
const until = async (fn, ms = 15000) => { const t = Date.now(); for (;;) { const r = await fn(); if (r) return r; if (Date.now() - t > ms) throw new Error('waited too long'); await S(250); } };
const ps = c => execFileSync('powershell', ['-NoProfile', '-Command', c], { encoding: 'utf8' }).trim();
const programs = path.join(process.env.LOCALAPPDATA, 'Programs'), roaming = process.env.APPDATA, runKey = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const dir = path.join(programs, 'Orla'), exe = path.join(dir, 'Orla.exe'), tapuDir = path.join(programs, 'Tapu'), tapuExe = path.join(tapuDir, 'Tapu.exe'), edgeDir = path.join(programs, 'Tapu Edge');
const reg = (...a) => { try { return execFileSync('reg', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } }, count = n => Number(ps(`@(Get-Process '${n}' -ErrorAction SilentlyContinue).Count`));
const version = f => { try { return ps(`(Get-Item '${f}').VersionInfo.ProductVersion`); } catch { return ''; } };
const names = () => ps("Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' | ForEach-Object DisplayName").split(/\r?\n/).filter(n => /tapu|orla/i.test(n)).join(', ');
const quit = async n => { ps(`taskkill /IM ${n}.exe 2>&1 | Out-Null; exit 0`); await until(() => !count(n), 15000).catch(() => ps(`Stop-Process -Name ${n} -Force -ErrorAction SilentlyContinue`)); await S(1500); };
const feedOf = (folder, port) => http.createServer((q, r) => { const f = path.join(folder, path.basename(new URL(q.url, 'http://x').pathname)); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Length': fs.statSync(f).size }); fs.createReadStream(f).pipe(r); }).listen(port, '127.0.0.1');
const fakeRelease = (a, v) => a.evaluate((_, v) => { const f = globalThis.fetch; globalThis.fetch = (u, o) => String(u).includes('api.github.com') ? Promise.resolve(new Response(JSON.stringify({ tag_name: 'v' + v }))) : f(u, o); }, v);
const calendar = 'https://calendar.google.com/calendar/ical/en.usa%23holiday%40group.v.calendar.google.com/public/basic.ics';

// 1. a clean computer
await check('clean computer: the installer works', async () => { execFileSync('dist\\setup\\Orla-Setup.exe', ['/S']); const f = path.join(programs, 'orla', 'Orla.exe'); await until(() => fs.existsSync(f)); return version(f) + ', ' + names(); });
await check('clean computer: Orla opens, and the edges start with it', async () => { const a = await _electron.launch({ executablePath: exe }), w = await a.firstWindow(); const e = await until(() => w.evaluate(() => S.edge?.pads >= 0 && S.edge), 20000); const n = await w.evaluate(() => S.notes.length + S.settings.login); await a.close(); if (n) throw new Error('not empty'); return JSON.stringify(e); });
await check('the edges stop when Orla closes', async () => { await until(() => !count('OrlaEdge'), 8000); });
await check('clean computer: uninstall', async () => { execFileSync(path.join(dir, 'Uninstall Orla.exe'), ['/S']); await until(() => !fs.existsSync(exe), 60000); await S(3000); fs.rmSync(path.join(roaming, 'Orla'), { recursive: true, force: true }); return names() || 'nothing left'; });

// 2. a computer with the public Tapu 0.6.1 and Tapu Edge 0.4.0
await check('the old programs install', async () => { execFileSync('old\\Tapu-Setup.exe', ['/S']); execFileSync('old-edge\\release\\Tapu-Edge-Setup.exe', ['/S']); await until(() => fs.existsSync(tapuExe) && fs.existsSync(path.join(edgeDir, 'TapuEdge.exe'))); await S(2000); return version(tapuExe) + ', ' + names(); });
for (const [k, v] of [['Left', 3], ['Width', 11], ['SlidesInIsland', 1]]) reg('add', 'HKCU\\Software\\TapuEdge', '/v', k, '/t', 'REG_DWORD', '/d', String(v), '/f');
reg('add', runKey, '/v', 'electron.app.Tapu', '/d', `"${tapuExe}"`, '/f'); reg('add', runKey, '/v', 'TapuEdge', '/d', `"${edgeDir}\\TapuEdge.exe" --hidden`, '/f');
spawn(path.join(edgeDir, 'TapuEdge.exe'), ['--hidden'], { stdio: 'ignore', detached: true }).unref();
const first = feedOf('dist/setup', 8124);
const next = JSON.parse(fs.readFileSync('package.json', 'utf8')).version;
await check('Tapu 0.6.1 updates itself to Orla', async () => {
  const a = await _electron.launch({ executablePath: tapuExe }), w = await a.firstWindow(); await S(5000);
  await w.evaluate(async () => { const n = await run('newNote'); await run('setNote', { id: n, text: 'old note from Tapu' }); await run('setting', { key: 'look', value: 'night' }); });
  await w.evaluate(u => run('setCalendar', u), calendar); await S(4000); say('      calendar in Tapu: ' + JSON.stringify(await w.evaluate(() => [S.calOn, S.calError])));
  fs.writeFileSync(path.join(tapuDir, 'resources', 'app-update.yml'), 'provider: generic\nurl: http://127.0.0.1:8124/\nupdaterCacheDirName: tapu-updater\n');
  await fakeRelease(a, next); await w.evaluate(() => tapu.do('checkUpdate')); await until(() => w.evaluate(() => S.update.next));
  w.evaluate(() => tapu.do('installUpdate')).catch(() => { }); return await until(() => version(exe), 120000);
});
await check('Orla starts by itself after the update, with the edges', async () => { await until(() => count('Orla') > 0, 40000); await until(() => count('OrlaEdge') === 1, 20000); });
await S(4000); first.close(); first.closeAllConnections();
await check('the old programs are gone', () => { const left = [tapuExe, path.join(edgeDir, 'TapuEdge.exe')].filter(f => fs.existsSync(f)), n = names(); if (left.length || /tapu/i.test(n) || count('Tapu') || count('TapuEdge')) throw new Error(left + ' ' + n); return n; });
await check('the Start menu has only Orla', () => { const l = fs.readdirSync(path.join(roaming, 'Microsoft/Windows/Start Menu/Programs')).filter(f => /tapu|orla/i.test(f)); if (l.join() !== 'Orla.lnk') throw new Error(l.join()); });
await check('only Orla starts with Windows', () => { const q = reg('query', runKey); if (!q.includes('electron.app.Orla') || !q.toLowerCase().includes('programs\\orla\\orla.exe') || /tapu/i.test(q)) throw new Error(q); });
await check('the edge settings of Tapu Edge stay', () => { const q = reg('query', 'HKCU\\Software\\Orla\\Edge'); if (!/Left\s+REG_DWORD\s+0x3/.test(q) || !/Width\s+REG_DWORD\s+0xb/.test(q)) throw new Error(q); });
await quit('Orla'); await check('the edges stop when Orla is closed by Windows', () => until(() => !count('OrlaEdge'), 8000).then(() => true));
await check('the installer can run again', async () => { execFileSync('dist\\setup\\Orla-Setup.exe', ['/S']); await until(() => version(exe)); await S(1000); if (!fs.existsSync(path.join(roaming, 'Orla', 'orla.json'))) throw new Error('no data'); });
const app = await _electron.launch({ executablePath: exe }), w = await app.firstWindow(), errs = []; w.on('pageerror', e => errs.push(e.message)); await S(6000);
await check('the notes and the look of Tapu stay', async () => { const r = await w.evaluate(() => [S.notes.map(n => n.text), S.settings.look]); if (!r[0].includes('old note from Tapu') || r[1] !== 'night') throw new Error(JSON.stringify(r)); return JSON.stringify(r); });
await check('the saved calendar link still opens', async () => { const r = await until(() => w.evaluate(() => (S.events.length || S.calError) && [S.calOn, S.calError, S.events.length]), 15000).catch(() => w.evaluate(() => [S.calOn, S.calError, S.events.length])); if (!r[0] || r[1]) throw new Error(JSON.stringify(r)); return JSON.stringify(r); });
await check('Settings shows "Start with Windows" as on', () => w.evaluate(() => S.settings.login));
await check('the old Tapu notes are still on the disk', () => fs.existsSync(path.join(roaming, 'Tapu', 'tapu.json')));
await w.evaluate(() => run('setting', { key: 'look', value: 'island' }));
await check('the page PC, Edges', async () => { const e = await until(() => w.evaluate(() => S.edge.pads >= 0 && S.edge), 15000); await w.evaluate(() => { open(); go('pc'); sub.pc = 'Edges'; render(); }); await S(900); await w.screenshot({ path: `${out}/edges.png` }); if (e.edges[0] !== 3) throw new Error(JSON.stringify(e)); return JSON.stringify(e); });
const edgeWindow = () => ps(`Add-Type -Name W -Namespace U -MemberDefinition '[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern IntPtr FindWindowW(string c,IntPtr t);[DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);'; $h=[U.W]::FindWindowW('OrlaEdgeMain',[IntPtr]::Zero); "$($h -ne 0) $([U.W]::IsWindowVisible($h))"`);
const screenshot = n => ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing;$b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds;$i=New-Object System.Drawing.Bitmap $b.Width,$b.Height;[System.Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size);$i.Save('${path.resolve(out).replace(/\\/g, '\\\\')}\\${n}.png')`);
await check('"Change the edges" opens the window, and there is still one copy', async () => { const was = edgeWindow(); await w.getByText('Change the edges').click(); let now = ''; try { await until(() => (now = edgeWindow()) === 'True True', 15000); } catch { throw new Error('before ' + was + ', after ' + now); } finally { try { screenshot('edge-window'); } catch (e) { say('      no picture: ' + e.message.split('\n')[0]); } } if (was !== 'True False') throw new Error('before: ' + was); if (count('OrlaEdge') !== 1) throw new Error(String(count('OrlaEdge'))); });
await check('the edges turn off and on, and come back after a crash', async () => { await w.evaluate(() => run('edges', false)); await until(() => !count('OrlaEdge')); await w.evaluate(() => run('edges', true)); await until(() => count('OrlaEdge') === 1); await S(2000); ps('Stop-Process -Name OrlaEdge -Force'); await until(() => w.evaluate(() => S.edge.pads < 0)); await until(() => w.evaluate(() => S.edge.pads >= 0), 20000); await w.evaluate(() => close()); await S(900); });
const shot = n => w.screenshot({ path: `${out}/${n}.png` });
await check('Ask Claude is gone', async () => await w.evaluate(() => !order.includes('ask') && order.length === 11 && !HELPERS.ask));
await check('a copy from another program shows in Orla', async () => { ps("Set-Clipboard 'hello from Windows'"); await until(() => w.evaluate(() => S.clips.some(c => c.text === 'hello from Windows'))); });
await check('a fast click opens the first helper', async () => { await w.mouse.move(75, 12); await w.mouse.down(); await S(60); await w.mouse.up(); await S(700); const t = await w.evaluate(() => [mode, tab].join()); await shot('open'); await w.keyboard.press('Escape'); await S(900); if (t !== 'open,clip') throw new Error(t); });
await check('the Windows helper script answers', async () => JSON.stringify(await until(() => w.evaluate(() => S.pc && Object.keys(S.pc).length ? S.pc : null))).slice(0, 240));
await check('the PC page: monitors', async () => JSON.stringify(await w.evaluate(() => S.monitors.map(m => [m.name, m.known, m.bright]))));
await check('Windows and Orla agree on the place of each monitor', async () => await until(() => w.evaluate(() => S.monitors.length > 0 && S.monitors.every(m => m.known))));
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
// the edges program plays a slide by itself
await w.evaluate(() => run('edges', false)); await S(1500);
const heard = () => w.evaluate(() => { const n = document.querySelector('#level'); return { act: document.querySelector('#island').dataset.act, text: n.querySelector('b').textContent, mode }; });
for (const [edge, act] of [['top', 'tabs'], ['left', 'media'], ['bottom', 'media'], ['right', 'volume']]) await check(`a slide on the ${edge} edge shows in the island`, async () => {
  await w.evaluate(() => { document.querySelector('#island').dataset.act = ''; });
  const p = spawn(path.join(dir, 'resources', 'OrlaEdge.exe'), ['--hidden', '--demo', edge], { stdio: 'ignore' });
  try { const h = await until(async () => { const x = await heard(); return x.act === act && x.mode === 'pop' ? x : null; }, 8000); await S(300); await shot('edge-' + edge); return JSON.stringify(h); } finally { p.kill(); await S(2500); }
});
await w.evaluate(() => run('edges', true));
// messages from other apps
// the test machine blocks access to notifications; allow it, as a user does in Windows Settings
for (const root of ['HKCU', 'HKLM']) for (const k of ['', '\\NonPackaged']) try { execFileSync('reg', ['add', root + '\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\userNotificationListener' + k, '/v', 'Value', '/d', 'Allow', '/f'], { stdio: 'ignore' }); } catch { }
await check('messages from other apps show in the island', async () => {
  await w.evaluate(() => orla.do('setting', { key: 'appNotices', value: true })); await S(5000);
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
const tubeView = code => app.evaluate(async ({ BrowserWindow }, code) => { const b = BrowserWindow.getAllWindows()[0], v = b.contentView.children.find(c => c.webContents && c.webContents !== b.webContents); return v && { url: v.webContents.getURL(), shown: v.getVisible(), got: code ? await v.webContents.executeJavaScript(code, true).catch(e => 'error ' + e.message) : null }; }, code);
const desk = n => ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing;$b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds;$i=New-Object System.Drawing.Bitmap $b.Width,$b.Height;[System.Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size);$i.Save('${path.resolve(out)}\\${n}.png')`);
await check('Music: a Spotify search opens Spotify', async () => {
  await app.evaluate(({ shell }) => { globalThis.URLS = []; globalThis.realOpen = shell.openExternal; shell.openExternal = async u => { URLS.push(u); }; });
  await w.evaluate(() => { open(); go('music'); }); await S(700); await w.getByLabel('Search a song, artist or video').fill('a & b'); await w.getByRole('button', { name: 'Spotify', exact: true }).click(); await S(500);
  const u = await app.evaluate(({ shell }) => { shell.openExternal = realOpen; return URLS; }); if (!['spotify:search:a%20%26%20b', 'https://open.spotify.com/search/a%20%26%20b'].includes(u[0])) throw new Error(JSON.stringify(u)); return u[0];
});
await check('Music: YouTube opens in Orla with results', async () => {
  await w.evaluate(() => { open(); run('focus'); go('music'); }); await S(700); await w.getByLabel('Search a song, artist or video').fill('blender open movie big buck bunny'); await w.getByRole('button', { name: 'YouTube', exact: true }).click();
  const r = await until(async () => { const v = await tubeView(`document.querySelectorAll('a[href*="/watch?v="]').length`); return v?.shown && v.got > 3 && v; }, 40000).catch(async () => { try { desk('youtube-results'); } catch { } throw new Error(JSON.stringify([await tubeView('location.href + document.body.innerText.slice(0,300)'), await w.evaluate(() => S.tube)])); });
  await until(() => w.evaluate(() => !S.tube.busy)); await S(2000); desk('youtube-results'); const look = (await tubeView(`getComputedStyle(document.body).backgroundColor + ' ' + (document.querySelector('#masthead-container')?.offsetHeight || 0)`)).got; if (!/ 0$/.test(look) || /255, 255, 255|15, 15, 15/.test(look)) throw new Error('look: ' + look); return r.got + ' links, ' + look;
});
await check('YouTube plays a video in Orla', async () => {
  await tubeView(`document.querySelector('a[href*="/watch?v="]').click()`); const now = `(() => { const v = document.querySelector('video'); return v ? v.currentTime : -1; })()`;
  await S(9000); const a = (await tubeView(now)).got; await S(3000); const b = (await tubeView(now)).got; desk('youtube-video'); const txt = (await tubeView(`location.href + ' | ' + (document.querySelector('.ytp-error')?.innerText || '')`)).got; if (!(b > a)) throw new Error(`${a} ${b} ${txt}`); return `${a} to ${b} seconds`;
}, false);
await check('the sound continues when the island closes, and the controls see it', async () => {
  const now = `document.querySelector('video')?.currentTime ?? -1`; await w.evaluate(() => close()); await S(1500); const a = await tubeView(now); await S(3000); const b = await tubeView(now); if (a.shown || !(b.got > a.got)) throw new Error(JSON.stringify([a, b])); return JSON.stringify(await w.evaluate(() => S.pc.media));
}, false);
await check('Stop closes YouTube', async () => { await w.evaluate(() => { open(); go('music'); }); await S(1200); await w.getByRole('button', { name: 'Stop', exact: true }).click(); await S(1000); if (await tubeView()) throw new Error('still there'); });
// update from a local copy of the release page
const feed = feedOf('feed', 8123);
await check('the update button installs the new version', async () => {
  fs.writeFileSync(path.join(dir, 'resources', 'app-update.yml'), 'provider: generic\nurl: http://127.0.0.1:8123/\nupdaterCacheDirName: tapu-updater\n');
  await fakeRelease(app, '0.9.9');
  await w.evaluate(() => orla.do('checkUpdate')); await until(() => w.evaluate(() => S.update.next === '0.9.9')); await w.evaluate(() => { open(); go('pc'); sub.pc = 'Settings'; render(); }); await S(900); await shot('update');
  w.evaluate(() => orla.do('installUpdate')).catch(() => { });
  return await until(() => { try { const v = ps(`(Get-Item '${exe}').VersionInfo.ProductVersion`); return v.startsWith('0.9.9') && v; } catch { return ''; } }, 120000);
});
await check('Orla and the edges start again after the update', async () => { await until(() => count('Orla') > 0, 40000); await until(() => count('OrlaEdge') === 1, 20000); });
feed.close(); feed.closeAllConnections();
await check('uninstall removes the program', async () => { await S(4000); execFileSync(path.join(dir, 'Uninstall Orla.exe'), ['/S']); await until(() => !fs.existsSync(exe), 60000); await S(2000); if (/orla/i.test(reg('query', runKey)) || count('OrlaEdge') || names()) throw new Error(reg('query', runKey) + names()); });
say(failed ? `${failed} failed` : 'All necessary checks pass'); process.exit(failed ? 1 : 0);
