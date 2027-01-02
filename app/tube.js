// YouTube inside the Music page: the real YouTube website in a view of its own. It has no access to Orla, to files or to the browser of the user.
const { WebContentsView, session } = require('electron'), look = require('./tube-look');
const TEST = process.env.ORLA_TEST_TUBE, BASE = TEST || 'https://www.youtube.com';
const webUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x : null; } catch { return null; } };
const inside = u => { const x = webUrl(u); if (!x) return false; if (TEST && x.origin === TEST) return true; return x.protocol === 'https:' && (/(^|\.)youtube\.com$/.test(x.hostname) || /^consent\.google\.[a-z.]{2,6}$/.test(x.hostname)) && !(x.pathname === '/redirect'); };
module.exports = function startTube({ getWin, onChange, openOutside, onEscape }) {
  let view = null, ses = null;
  const off = { on: false, busy: false, back: false, title: '', error: '', note: false }, state = { ...off };
  const set = s => { const was = JSON.stringify(state); Object.assign(state, s); if (JSON.stringify(state) !== was) onChange(state); };
  // Google does not permit a sign-in inside other apps. Say so. Opening it in the browser would not sign in here.
  let noteTimer; const signIn = () => { clearTimeout(noteTimer); set({ note: true }); noteTimer = setTimeout(() => set({ note: false }), 12000); };
  const out = u => { const x = webUrl(u); if (!x) return; if (x.hostname === 'accounts.google.com') signIn(); else openOutside(x.href); };
  // The page gets the colors of the island. It stays hidden until it has them.
  let colors = {}, css = null;
  async function paint(c) { const old = css; css = null; try { const key = await c.insertCSS(look(colors), { cssOrigin: 'user' }); css = key; if (old) await c.removeInsertedCSS(old).catch(() => { }); } catch { } }
  function make() {
    if (!ses) {
      ses = session.fromPartition('persist:youtube');
      ses.setPermissionRequestHandler((_, name, done) => done(false)); ses.setPermissionCheckHandler(() => false);
      ses.on('will-download', e => e.preventDefault());
    }
    const v = view = new WebContentsView({ webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } }), c = v.webContents;
    v.setBackgroundColor('#0f0f0f'); v.setBorderRadius(14); v.setVisible(false);
    getWin().contentView.addChildView(v);
    c.setWindowOpenHandler(({ url }) => { if (inside(url)) c.loadURL(url).catch(() => { }); else out(url); return { action: 'deny' }; });
    const guard = e => { if (e.isMainFrame !== false && !inside(e.url)) { e.preventDefault(); out(e.url); } };
    c.on('will-navigate', guard); c.on('will-redirect', guard);
    const look = () => { if (view === v && !c.isDestroyed()) set({ back: c.navigationHistory.canGoBack(), title: c.getTitle().replace(/ - YouTube$/, '').slice(0, 200) }); };
    c.on('did-navigate', () => set({ note: false })); c.on('did-navigate', look); c.on('did-navigate-in-page', look); c.on('page-title-updated', look);
    c.on('did-start-navigation', e => { if (e.isMainFrame && !e.isSameDocument && view === v) { css = null; set({ busy: true }); } });
    c.on('dom-ready', async () => { if (view !== v) return; c.setZoomFactor(.8 * getWin().webContents.getZoomFactor()); await paint(c); setTimeout(() => { if (view === v) set({ busy: false }); }, 350); });
    c.on('did-fail-load', (_, code, why, url, main) => { if (main && code !== -3 && view === v) set({ busy: false, error: 'YouTube did not open. Check your internet connection.' }); });
    c.on('render-process-gone', () => { if (view === v) { stop(); } });
    c.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'Escape') { e.preventDefault(); onEscape(); } });
    return v;
  }
  function stop() { const v = view; view = null; if (v) { try { getWin()?.contentView.removeChildView(v); } catch { } try { v.webContents.close(); } catch { } } set(off); }
  return {
    state, stop,
    search(q) { const v = view || make(); set({ on: true, busy: true, error: '' }); v.webContents.loadURL(BASE + '/results?search_query=' + encodeURIComponent(q)).catch(() => { }); },
    back() { const h = view?.webContents.navigationHistory; if (h?.canGoBack()) { set({ error: '' }); h.goBack(); } },
    look(l) {
      const ok = t => typeof t === 'string' && /^[a-z0-9 .,()%#-]{3,90}$/i.test(t); if (!l || !ok(l.bg) || !ok(l.ink) || (l.bg === colors.bg && l.ink === colors.ink)) return;
      colors = { bg: l.bg, ink: l.ink }; if (view && css) paint(view.webContents);
    },
    outside() { const u = view?.webContents.getURL(); stop(); if (u) out(u); },
    // r: the place in the island in CSS pixels, or null to hide the page. The sound continues.
    rect(r) {
      if (!view) return; const ok = r && [r.x, r.y, r.width, r.height].every(Number.isFinite) && r.width > 50 && r.height > 50;
      if (ok) { const z = getWin().webContents.getZoomFactor(), m = n => Math.round(n * z); view.setBounds({ x: m(r.x), y: m(r.y), width: m(r.width), height: m(r.height) }); view.webContents.setZoomFactor(.8 * z); }
      view.setVisible(!!ok);
    }
  };
};
module.exports.inside = inside;
