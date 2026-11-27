/*  Sites scroll: switching between List (/sites) and Grid (/sites/grid) keeps your place (arthurabrarov.com, Nov 27, 2026).
    The two are separate pages, so Framer would open the other one at the top. Instead:
      - if the sites haven't reached the bar yet (you're still at the header, which is the same on both pages), the
        page opens at the same scroll position;
      - otherwise the site at the top of the screen (the first one not fully under the bar) stays there: the other
        page opens with that same site in the same spot, the same share of it tucked under the bar. List and Grid lay
        the sites out differently, so the same pixel offset would land somewhere else.
    A site is matched by the address its screenshot links to. Set off by a click on a link in the Size Control (List ·
    Grid); nothing else on the site is touched. Scrolling, a key or a tap while it settles hands control back.
    Depends on Framer layer names: Size Control, Navigation, Sites (the section), Site and Shot. Loaded at the end of
    <head> (Framer → Site Settings → Custom Code). */
(() => {
  const PAGES = /^\/sites(\/grid)?\/?$/;
  const KEY = 'sitesScroll';
  const shown = (el) => el.offsetWidth > 0 || el.offsetHeight > 0;   // Framer keeps every breakpoint's copy in the page
  const first = (sel) => [...document.querySelectorAll(sel)].find(shown) || null;
  const barBottom = () => { const nav = first('[data-framer-name="Navigation"]'); return nav ? nav.getBoundingClientRect().bottom : 0; };
  const sitesSection = () => first('section[data-framer-name="Sites"]');
  const siteKey = (site) => { const a = site.querySelector('[data-framer-name="Shot"] a[href]'); return a ? a.href : null; };
  const sites = () => [...document.querySelectorAll('section[data-framer-name="Sites"] [data-framer-name="Site"]')].filter(shown);

  let leaving = null;   // the Sites section of the page being left, so the new page can be told apart from it

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-framer-name="Size Control"] a[href]');
    if (!a) return;
    const to = new URL(a.href, location.href).pathname;
    if (!PAGES.test(location.pathname) || !PAGES.test(to) || to.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) return;
    const section = sitesSection();
    if (!section) return;
    const bar = barBottom();
    let state = { to, at: Date.now() };
    if (section.getBoundingClientRect().top >= bar) state = { ...state, mode: 'px', y: scrollY };
    else {
      const site = sites().find((s) => s.getBoundingClientRect().bottom > bar + 1);
      const key = site && siteKey(site);
      if (!key) return;
      const r = site.getBoundingClientRect();
      state = { ...state, mode: 'site', key, tucked: Math.min(Math.max((bar - r.top) / r.height, 0), 0.99) };
    }
    leaving = section;
    try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (err) {}
  }, true);

  // where to scroll on the new page, or null while it isn't drawn yet
  const target = (state) => {
    const section = sitesSection();
    if (!section || section === leaving) return null;
    if (state.mode === 'px') return state.y;
    const site = sites().find((s) => siteKey(s) === state.key);
    if (!site) return null;
    const r = site.getBoundingClientRect();
    return Math.max(0, scrollY + r.top - barBottom() + state.tucked * r.height);
  };

  let settling = null;
  const stop = () => { settling = null; leaving = null; try { sessionStorage.removeItem(KEY); } catch (err) {} };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => addEventListener(t, () => { if (settling) stop(); }, { passive: true, capture: true }));

  const check = () => {
    if (settling) return;
    let state = null;
    try { state = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (err) {}
    if (!state) return;
    if (Date.now() - state.at > 5000) { stop(); return; }
    if (location.pathname.replace(/\/$/, '') !== state.to.replace(/\/$/, '')) return;
    if (target(state) === null) return;
    // Framer scrolls the new page to the top as it shows it, and swaps in the layout for the screen's breakpoint while
    // it finishes, which moves the sites. So the position is set again on every frame and on every layout change until
    // it has held for 0.3s (at least 0.5s in, at most 2s)
    const start = performance.now();
    settling = { state, last: null, held: start };
    const apply = () => {   // set the position now (also run on layout changes between frames)
      if (!settling) return;
      const y = target(settling.state);
      if (y !== null && Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' });
      if (y === null || settling.last === null || Math.abs(y - settling.last) > 1) settling.held = performance.now();
      settling.last = y;
    };
    const frame = () => {
      apply();
      if (!settling) return;
      const now = performance.now();
      if (now - start > 2000 || (now - start > 500 && now - settling.held > 300)) stop();
      else requestAnimationFrame(frame);
    };
    settling.apply = apply;
    frame();
  };
  addEventListener('resize', () => settling && settling.apply());

  const begin = () => {
    new MutationObserver(() => (settling ? settling.apply() : check())).observe(document.body, { childList: true, subtree: true });
    check();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin);
  else begin();
})();
