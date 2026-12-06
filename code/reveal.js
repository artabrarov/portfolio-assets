/*  Reveal: the site's opening animation, on every page (arthurabrarov.com, since Nov 10, 2026).
    Loaded at the end of <head> (Framer → Site Settings → Custom Code), so it can hide things before the first paint.
    As a page opens:
      - the header's items rise 12px and fade in, one after another: the logo, the Home button, then each title and
        paragraph on its own (wrappers such as Text and Column are seen through). The case studies' sticky Navigation
        bar (Home, its logo, Next) isn't animated: it's there from the first frame (Arthur, Nov 26, 2026);
      - what each Surface in the page's sections holds (its text block, logo band, list or cell), then each Image Frame, Image or
        Video Frame in its Media, and an Overview set inside a Media's grid as one of its cells (/joompay's Product,
        Nov 26, 2026), rises 20px and fades in: the ones on screen right after the header, the rest as you
        scroll to them. Anything you jump past shows at once. The Surfaces themselves stay put, so their side lines
        stand still like the header's (Nov 26, 2026; until then each whole Surface rose, lines and all).
    The footer is left alone (the sticky layout uncovers it).
    Motion after emilkowal.ski's rules: one strong ease-out, cubic-bezier(.165,.84,.44,1); a small blur clearing as
    things rise (4px on surfaces and media, 2px on the header); and one timing on every page, first or not: the header
    0.5s, 50ms apart; surfaces and media 0.45s, 45ms apart, from 0.15s in. (Nov 10, 2026: a full reveal on the first
    page of a visit, 0.6–0.7s, and a quick one after it, 0.25–0.3s, felt inconsistent; this is halfway between.)
    Framer builds a page in steps and swaps elements while it does, so this uses CSS animations with a start time rather
    than transitions: each revealed spot (page + position) remembers when its reveal began, and an element swapped in
    there carries on from that moment instead of jumping. Header items that turn up late reveal at once; nothing is
    left hidden. If this file fails to load, nothing is hidden at all.
    Depends on Framer layer names: Navigation, Header, Footer, Header Content, Surface, Media, Overview, Image Frame, Image, Video Frame. Renaming one turns the animation off for it (harmless). ?intro=off turns it off for the visit,
    ?intro=on back on.
    Between Home, /lab and /about (the header switch's tabs), and between /sites and /sites/grid (List · Grid), only
    the body reveals; the header stays as it is.
    /things: picking a group in the filter menu fades the new cards in, a quicker version of the same motion (below).
    Reduced motion: no animation. */
(() => {
  const asked = new URLSearchParams(location.search).get('intro');
  try { if (asked) sessionStorage.setItem('intro', asked); } catch (e) {}
  let intro = asked;
  try { intro = intro || sessionStorage.getItem('intro'); } catch (e) {}
  if (intro === 'off') return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const s = (sec) => sec.toFixed(3) + 's';
  const T = { HEAD_STEP: 0.05, HEAD_DUR: 0.5, HEAD_START: 0.05,      // header items
             BODY_DUR: 0.45, BODY_STEP: 0.045, BODY_START: 0.15 };  // surfaces and media; the opening's start, after the header's
  const ease = 'cubic-bezier(.165,.84,.44,1)';                     // strong ease-out (emilkowal.ski's drawer curve)
  const blur = 1;

  // header items, one per piece of content: the logo, the Home button, each title and paragraph. Wrappers are seen
  // through, so every column reveals the same way whatever its grouping (Apron's Role groups its title with the first
  // paragraph, About groups the two paragraphs): "Text" and Home's "Column" wrappers, and Framer's unnamed layout
  // wrappers (display: contents, round the Home button), which can't animate themselves.
  // A Logo Tile, Title or Description placed straight in Header Content (the big-title headers on the case studies,
  // /things, /sites and /ideas, Nov 27, 2026) is an item itself; everything else directly in Header Content is a group
  // (About, Role, Intro, Logo + Nav) whose children are the items.
  const LEAF = '[data-framer-name="Logo Tile"], [data-framer-name="Title"], [data-framer-name="Description"]';
  const HC = `[data-framer-name="Header Content"] > :not(${LEAF})`;
  const WRAP = '[data-framer-name="Text"], [data-framer-name="Column"]';
  const HEAD = [
    `[data-framer-name="Header Content"] > :is(${LEAF})`,
    `${HC} > [data-framer-name]:not(${WRAP})`,
    `${HC} > :is(${WRAP}) > [data-framer-name]:not(${WRAP})`,
    `${HC} > [data-framer-name="Column"] > [data-framer-name="Text"] > *`,
    `${HC} > :not([data-framer-name]):not(.fx-shop):not(.fx-score) > *`,
  ].join(', ');
  // the emoji game's own pieces in the header (its shop and coin balance) are the game's to animate, never the reveal's
  const GAME = '.fx-shop, .fx-score';
  // The body is every section of the page other than the Navigation bar, the Header sections and the Footer. Until
  // Nov 27, 2026 the sections sat in a "Body" frame and this looked only inside it; Arthur flattened the pages so the
  // sections can be moved freely, so it now skips those three by name instead. (Scoping to the breakpoint doesn't
  // work: in Framer's server-rendered HTML the sections aren't inside the element named Desktop/Tablet/Phone.)
  // Checked against every page before the change: the same Surfaces and pictures, nothing extra.
  const OUT = ':not(:is([data-framer-name="Navigation"], [data-framer-name="Header"], [data-framer-name="Footer"]) *)';
  // A Header Content outside the Header (the case studies' Overview section, Nov 27, 2026) keeps its header-style
  // reveal item by item, so the block itself is left out here; otherwise it would rise as a whole as well.
  // a Surface's children except its Media (seen through Framer's unnamed wrappers), then each picture in a Media, and
  // an Overview placed inside a Media as a grid cell next to the pictures (/joompay's Product), which rises like one
  const SURF = `[data-framer-name="Surface"]${OUT}`;
  const BODY = [
    `${SURF} > [data-framer-name]:not([data-framer-name="Media"]):not([data-framer-name="Header Content"])`,
    `${SURF} > :not([data-framer-name]) > *`,
    ...['Image Frame', 'Video Frame'].map((n) => `[data-framer-name="${n}"]${OUT}`),
    '[data-framer-name="Media"] [data-framer-name="Image"]',
    `[data-framer-name="Media"] [data-framer-name="Overview"]${OUT}`,
  ].join(', ');
  const ALL = HEAD + ', ' + BODY;

  const style = document.createElement('style');
  style.id = 'reveal';
  style.textContent = `
@keyframes rv-head { from { opacity: 0; transform: translateY(12px); filter: blur(${2 * blur}px); } }
@keyframes rv-body { from { opacity: 0; transform: translateY(20px); filter: blur(${4 * blur}px); } }
html.rv :is(${HEAD}):not(${GAME}):not([data-rv]), html.rv :is(${BODY}):not([data-rv]) { opacity: 0; }
html.rv :is(${HEAD}):not(${GAME})[data-rv=""] { animation: rv-head ${s(T.HEAD_DUR)} ${ease} var(--rv-delay, 0s) backwards; }
html.rv :is(${BODY})[data-rv=""] { animation: rv-body ${s(T.BODY_DUR)} ${ease} var(--rv-delay, 0s) backwards; }
`;
  document.head.appendChild(style);
  document.documentElement.classList.add('rv');

  const visible = (el) => el.offsetWidth > 0 || el.offsetHeight > 0;
  const list = () => [...document.querySelectorAll(ALL)].filter((el) => !el.matches(GAME));
  const DONE_MS = T.HEAD_DUR * 1000 + 100;   // longer than any reveal
  const isHead = (el) => el.matches(HEAD);
  const at = new Map();            // "path#position" -> when its reveal starts (performance.now(), ms)
  const key = (i) => location.pathname + '#' + i;
  const watched = new WeakSet();
  let io = null, opened = null, quietHead = false;
  // The address changes before the new page is drawn: on a first visit Framer still has to download the page's code
  // (a second or more), with the old page on screen. Opening then hid and replayed the old header and spent the new
  // page's start times on it, so the new header's items came in already 'done' (Home → Apron after a hard refresh:
  // the second paragraph didn't animate). So a page opens when its own Header Content has arrived (a new element),
  // or 1.5s after the address changed if the element is kept. (Nov 11, 2026)
  // The 1.5s fallback can fire while the old page is still on screen (a first visit's download can take 2s or more).
  // When the new page's Header Content then replaces the old one, the page opens again with it: otherwise its items
  // took start times left by the old page's elements and the late ones came in already 'done' (Home → Apron after a
  // hard refresh: the right arrow didn't animate). `fallback` remembers such an opening for a few seconds. (Nov 17, 2026)
  let openedHC = null, waiting = null, fallback = null;
  const headerContent = () => { const all = [...document.querySelectorAll('[data-framer-name="Header Content"]')]; return all.find(visible) || all[0] || null; };
  // Home, /lab and /about are the tabs of the header's Work · Lab · About switch and share one header, so moving
  // between them only reveals the body: the header stays put, as a tab switch should (Nov 10, 2026)
  // /sites and /sites/grid are the List · Grid switch's two tabs, the same way (Nov 17, 2026)
  const TABS = [/^\/(lab|about)?\/?$/, /^\/sites(\/grid)?\/?$/];
  const sameTabs = (a, b) => TABS.some((t) => t.test(a) && t.test(b));

  // mark each element whose spot has a start time, with the delay that makes it play from the right moment
  const sync = () => {
    if (opened !== location.pathname) {
      const hc = headerContent();
      if (hc && (opened === null || hc !== openedHC)) open(hc);
      else if (hc && waiting && waiting.path === location.pathname && performance.now() - waiting.since > 1500) {
        const from = opened;
        open(hc);
        fallback = { path: opened, from, since: performance.now() };
      }
      else if (hc && (!waiting || waiting.path !== location.pathname)) { waiting = { path: location.pathname, since: performance.now() }; setTimeout(sync, 1600); }
    } else if (fallback) {
      const hc = headerContent();
      if (fallback.path !== location.pathname || performance.now() - fallback.since > 5000) fallback = null;
      else if (hc && hc !== openedHC && !openedHC.isConnected) { const from = fallback.from; fallback = null; open(hc, from); }
    }
    const now = performance.now();
    list().forEach((el, i) => {
      const k = key(i);
      // a header item that arrived after the page opened reveals now rather than staying hidden
      if (!at.has(k) && isHead(el) && opened === location.pathname) at.set(k, quietHead ? now - 10000 : now);
      if (at.has(k)) {
        const d = ((at.get(k) - now) / 1000).toFixed(3) + 's';
        // a spot whose reveal is long over just shows (data-rv="done": no animation at all)
        if (!el.hasAttribute('data-rv')) { el.style.setProperty('--rv-delay', d); el.setAttribute('data-rv', now - at.get(k) > DONE_MS ? 'done' : ''); }
      } else if (io && !watched.has(el)) { watched.add(el); io.observe(el); }
    });
  };
  // give a batch start times, top to bottom, each a step after the last, from `wait` seconds from now
  const reveal = (els, wait, step) => {
    const all = list(), now = performance.now();
    els.filter((el) => all.includes(el))
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left)
      .forEach((el, i) => { const k = key(all.indexOf(el)); if (!at.has(k)) at.set(k, now + (wait + i * step) * 1000); });
  };
  // a page opens (first load, or Framer moved to another page): the header in sequence, then what's on screen
  function open(hc, prev) {
    openedHC = hc; waiting = null;
    const from = prev !== undefined ? prev : opened;
    opened = location.pathname;
    quietHead = from !== null && sameTabs(from, opened);
    for (const k of [...at.keys()]) if (k.startsWith(opened + '#')) at.delete(k);   // a page seen before plays again
    list().forEach((el) => el.removeAttribute('data-rv'));
    const all = list().filter(visible);
    if (quietHead) { const now = performance.now(); all.filter(isHead).forEach((el) => at.set(key(list().indexOf(el)), now - 10000)); }
    else reveal(all.filter(isHead), T.HEAD_START, T.HEAD_STEP);
    const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight * (EDGE ? 0.95 : 1) && r.bottom > 0; };   // on opening: 5% in (as before), or anything on a phone
    reveal(all.filter((el) => !isHead(el) && onScreen(el)), T.BODY_START, T.BODY_STEP);
  }

  // Things filter (/things, Nov 16, 2026): picking a group in the filter menu fades the cards now on screen in, a
  // shorter, gentler cousin of the reveal (a filter gets used again and again, so it mustn't make you wait): each card's
  // contents rise 8px and clear a 2px blur in 0.25s, 30ms apart, once their photos are drawn. The grid's lines stay put (only what's inside a
  // Thing animates). Set off by a click on a menu row (a layer named "… Option"), and only if the cards then change,
  // so picking the group that's already chosen does nothing. Depends on the layer names Grid, Thing and "… Option".
  const CARD = '[data-framer-name="Grid"] [data-framer-name="Thing"]';
  const cards = () => [...document.querySelectorAll(CARD)].filter(visible);
  const sign = () => cards().map((el) => el.textContent).join('|');   // what the cards show, kept or swapped
  let picked = null;
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('[data-framer-name$=" Option"]')) picked = { at: performance.now(), before: sign() };
  }, true);
  const fadeCards = () => {
    if (!picked) return;
    if (performance.now() - picked.at > 1500) { picked = null; return; }
    if (sign() === picked.before) return;   // not changed yet
    picked = null;
    const shown = cards().map((el) => [el, el.getBoundingClientRect()])
      .filter(([, r]) => r.top < innerHeight && r.bottom > 0)
      .sort(([, a], [, b]) => a.top - b.top || a.left - b.left).map(([el]) => el);
    // Framer makes new <img> elements for the new cards, which have to load and decode again (even from the cache,
    // and sometimes at a size not loaded yet). Fading in at once showed a card with no photo that then popped in, a
    // blink. So the cards wait, hidden, until their photos are drawn (0.4s at most), then fade in whole (Nov 16, 2026)
    const anims = [];
    shown.forEach((el, i) => [...el.children].forEach((part) => {
      part.getAnimations().forEach((a) => a.id === 'rv-card' && a.cancel());
      const a = part.animate(
        [{ opacity: 0, translate: '0 8px', filter: 'blur(2px)' }, { opacity: 1, translate: '0 0', filter: 'blur(0px)' }],
        { id: 'rv-card', duration: 250, delay: Math.min(i, 8) * 30, easing: ease, fill: 'backwards' });
      a.pause();
      anims.push(a);
    }));
    const drawn = Promise.all(shown.flatMap((el) => [...el.querySelectorAll('img')]).map((im) => im.decode().catch(() => {})));
    Promise.race([drawn, new Promise((r) => setTimeout(r, 400))]).then(() => anims.forEach((a) => a.playState === 'paused' && a.play()));
  };

  // once an element's reveal has played, retire it: hiding and showing it again (the game hides the intro while you
  // play, Framer re-renders things) would otherwise restart the animation
  document.addEventListener('animationend', (e) => {
    if (/^rv-/.test(e.animationName) && e.target.getAttribute && e.target.getAttribute('data-rv') === '') e.target.setAttribute('data-rv', 'done');
  }, true);
  // how far into the screen something has to come before it plays: 8% of the screen height on larger screens. On phones,
  // 0: anything on screen at all. A short screen made 8% (about 65px) a strip of half-shown images that stayed blank at the
  // bottom (Arthur, Dec 6, 2026: "the images that are partially on the screen in the bottom are not loaded", phones only)
  var EDGE = innerWidth < 810 ? 0 : 8;
  const begin = () => {
    io = new IntersectionObserver((entries) => {
      const seen = entries.filter((e) => e.isIntersecting && e.target.isConnected && !e.target.hasAttribute('data-rv')).map((e) => e.target);
      seen.forEach((el) => io.unobserve(el));
      if (!seen.length) return;
      // anything scrolled past (a fast scroll, a jump) shows at once instead of waiting above the screen
      const now = performance.now();
      list().forEach((el, i) => { if (!at.has(key(i)) && el.getBoundingClientRect().bottom < 0) at.set(key(i), now - 10000); });
      reveal(seen, 0, T.BODY_STEP);
      sync();
    }, { rootMargin: `0px 0px -${EDGE}% 0px` });
    sync();
    new MutationObserver(sync).observe(document.body, { childList: true, subtree: true });
    // the Things filter: its own watcher, since the cards can change only their text when Framer reuses them
    new MutationObserver(fadeCards).observe(document.body, { childList: true, subtree: true, characterData: true });
  };

  // start once the text can draw in its real font (nothing reflows mid-animation), but never wait long
  let go = false;
  const start = () => { if (go) return; go = true; begin(); };
  const ready = () => { (document.fonts ? document.fonts.ready : Promise.resolve()).then(start); setTimeout(start, 600); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
