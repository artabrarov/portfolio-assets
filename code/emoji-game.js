/*  Emoji game for arthurabrarov.com
    Loaded on the live site from GitHub Pages (code/emoji-game.min.js) through one script tag in
    Framer: Site Settings, General, Custom Code, end of body. Edit this file, rebuild the .min.js, push.
    Needs: a frame named "Hero" containing an avatar image of 48px or less, and the footer links frame named "Footer".
    Since the Nov 6, 2026 one-column Home, those frames are called "Header Content" and "Links"; both names work.
    Since Nov 27, 2026 the photo can also sit in the "Navigation" bar; the shop then opens in the header's big-title block.
    Since Dec 1, 2026 the balance takes the title's place there, the boosts the intro text's, and Mute and Back sit in the nav.
    Runs on the homepage only. The dot grid is the DotGridRepel code component, which reacts to the emojis on its own. */
(() => {
  if (window.__emojiGame) return;          // run once, even with Framer's page transitions
  window.__emojiGame = true;
  /* The coin counter sits on the shop's right edge. It used to be pinned to the right of its row, which matched in the
     old 256px sidebar; on the one-column Home (Nov 6, 2026) the row is four columns wide, so the play column (shop and
     counter) is capped and the counter follows the shop's right edge. The cap was 360px (about two of the header's six
     grid columns); since Nov 9, 2026 it's three columns, measured from the header's grid so it follows the page's
     width (360px where there's no grid of at least three columns, as on phones). The intro block holding the game
     spans two columns on computers, so while playing it spans three; see .fx-wide. The switch happens while nothing in
     it can reflow: on opening, the intro keeps its width while it fades out; on closing, the column narrows only once
     the shop has faded out (Nov 10, 2026: the text used to jump from two columns to three for a moment). */
  (() => {
    const PLAY_COLS = 3;
    const playMax = (row, pl, pr) => {
      const grid = row.closest('[data-framer-name="Header Content"]');
      if (!grid) return 360;
      const g = getComputedStyle(grid);
      const cols = g.gridTemplateColumns.split(' ').map(parseFloat).filter(n => n > 0);
      // the big-title block (Nov 27, 2026) is a stack, not a grid: three of six 16px-gapped columns across its width
      if (!cols.length && g.display !== 'grid') {
        const w = row.clientWidth - pl - pr;
        return w < 600 ? 360 : ((w - 5 * 16) / 6) * PLAY_COLS + 16 * (PLAY_COLS - 1);
      }
      if (cols.length < PLAY_COLS) return 360;
      return cols[0] * PLAY_COLS + (parseFloat(g.columnGap) || 0) * (PLAY_COLS - 1) - pl - pr;
    };
    const place = () => document.querySelectorAll('.fx-score').forEach(s => {
      const row = s.parentElement;
      if (!row || row.classList.contains('fx-av') || row.classList.contains('fx-box')) return;   // beside the photo in the nav (CSS below)
      const cs = getComputedStyle(row);
      const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
      const max = playMax(row, pl, pr);
      row.style.setProperty('--fx-play-max', max + 'px');   // the shop's cap, below
      s.style.right = 'auto';
      s.style.left = (pl + Math.min(row.clientWidth - pl - pr, max)) + 'px';
      s.style.transform = 'translateX(-100%)';
    });
    new MutationObserver(place).observe(document.documentElement, { childList: true, subtree: true });
    addEventListener('resize', place);
  })();


  /* ───────────── Emoji avatar + gravity playground ───────────── */
  function emojiDrop() {
    // rarity tiers: chance, emoji pool (the emoji shows on its own, with no background behind it)
    const TIERS = [
      { name: 'Common',    p: 0.85, pool: ['😄','😎','🥳','😊','😁','😂','🤩','😍','🙂','😜'] },   // yellow faces
      { name: 'Uncommon',  p: 0.12, pool: ['🍀','🐸','🥑','🌵','🐢','🥝','🌿','🍏'] },           // green
      { name: 'Rare',      p: 0.025, pool: ['🐳','🦋','💧','🧊','🐬'] },                          // blue
      { name: 'Epic',      p: 0.0045, pool: ['🔮','🍇','👾','💜','😈','☂️'] },                               // purple
      { name: 'Legendary', p: 0.0005, pool: ['🦄','🐉','🦖','👽','🪐','🧞','💍'] },   // mythical & cool
    ];
    // Christmas mode (Dec 6, 2026, at Arthur's request): the same five tiers, drawn from Christmas pools instead; the
    // snowflake button in the nav switches it, and while playing in it snow falls and piles up along the bottom (see snow)
    const POOLS = {
      classic: TIERS.map(t => t.pool),
      xmas: [
        ['🎄','🎁','⛄','❄️','🔔','🧦','🍪','🕯️'],     // trees, presents, snowmen
        ['🦌','🧣','🧤','🍬','🎀','🥛'],
        ['🛷','⛸️','🎿','🏔️'],
        ['🤶','🌟','🎆'],
        ['🎅','🧑‍🎄'],                                  // Santa is the legendary one
      ],
    };
    const tierOf = new Map();
    Object.values(POOLS).forEach(m => m.forEach((pool, i) => pool.forEach(e => tierOf.set(e, i))));
    const fromTier = (i, not) => { const p = TIERS[i].pool; let e; do e = p[Math.random() * p.length | 0]; while (e === not && p.length > 1); return e; };

    /* clicker state */
    const game = { luck: 0, auto: 0 };
    // progress is kept in this browser between visits: coins, power-up levels and the mute setting
    const SAVE_KEY = 'fx-emoji-game';
    const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } })();
    const lvlOf = v => Math.max(0, Math.min(10, v | 0));
    game.auto = lvlOf(saved.auto); game.luck = lvlOf(saved.luck);
    let mode = 'classic';   // every visit starts with the original game; Christmas mode isn't remembered (Arthur, Dec 6, 2026)
    const usePools = () => TIERS.forEach((t, i) => { t.pool = POOLS[mode][i]; });
    usePools();
    const returning = (saved.coins | 0) > 0 || game.auto > 0 || game.luck > 0;
    const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const TOUCH = matchMedia('(hover: none)').matches;
    // Luck boosts every tier above Common, rarer tiers more: weight × (1 + 0.15·luck)^tier
    function odds() {
      const w = TIERS.map((t, i) => t.p * (i ? (1 + 0.15 * game.luck) ** i : 1));
      const sum = w.reduce((a, b) => a + b, 0);
      return w.map(x => x / sum);
    }
    function roll(not) {
      const o = odds();
      let r = Math.random(), i = 0;
      while (i < TIERS.length - 1 && r >= o[i]) { r -= o[i]; i++; }
      return fromTier(i, not);
    }
    const pct = p => { const v = p * 100; return (v >= 1 ? +v.toFixed(1) : +v.toPrecision(2)) + '%'; };   // 85%, 2.5%, 0.45%, 0.05%
    const BASE = 48;            // px diameter on a quick click (was 40 until Oct 27, 2026)
    const MAX = 180;            // px diameter after a long hold
    const GROW_DELAY = 180;     // ms before holding starts to grow it
    const GROW_TIME = 2200;     // ms from BASE to MAX while holding
    const GRAVITY = 2600;       // px/s²
    const BOUNCE = 0.28;
    const LIMIT = innerWidth < 700 ? 100 : 350;   // oldest emoji is removed past this (fewer on phones)


    // Colours follow the Framer colour styles (their --token variables); text follows the Framer text styles,
    // copied into --fx-* variables by syncFramerStyles() below. The values after the commas are fallbacks.
    const C = {
      dark: 'var(--token-5bd8d564-6722-4f00-b75b-168ab9b708da,rgb(35,29,21))',   // Black
      grey: 'var(--token-615fb88e-2b97-4a94-a05e-5dc74036ced2,rgb(86,75,60))',   // Dark Grey 20
      stroke: 'var(--token-f780d393-93b2-4b91-a1c8-3b63f4d21069,rgb(224,221,212))',   // Grey 20, the underline colour (the old Stroke style is gone)
      fill: 'var(--token-152a03bd-74bc-479f-a914-107adfcad8e6,rgb(246,245,242))',   // Light Grey 20
      // the site's Primary button (View): White 10, Light Grey 20 on hover, a 0.5px ring in Stroke Alpha and the Shadow
      // style
      button: 'var(--token-772df573-5188-456c-a0aa-cb8aab4df26b,rgb(255,255,255))',
      buttonHover: 'var(--token-152a03bd-74bc-479f-a914-107adfcad8e6,rgb(246,245,242))',
      // the line and shadow are copied from the page's button (--site-btn-*); these are the fallbacks
      buttonLine: '0 0 0 var(--site-btn-line-width,0.5px) var(--site-btn-line,var(--token-f682623a-bc5f-4262-bc82-733e13a97122,rgba(0,0,0,.14)))',   // a disabled button: the line without the shadow
      buttonEdge: '0 0 0 var(--site-btn-line-width,0.5px) var(--site-btn-line,var(--token-f682623a-bc5f-4262-bc82-733e13a97122,rgba(0,0,0,.14))), var(--site-btn-shadow,0 1px 1px var(--token-6f68cdb7-2c9e-42a8-b3f6-6e9adb0bc672,rgba(114,101,85,.06)), 0 2px 4px var(--token-6f68cdb7-2c9e-42a8-b3f6-6e9adb0bc672,rgba(114,101,85,.06)))',
    };
    const FAMILY = '"Inter Variable","Inter",sans-serif';
    const font = (role, size, lh, wght) => `font-family:var(--fx-${role}-family,${FAMILY});font-size:var(--fx-${role}-size,${size});` +
      `line-height:var(--fx-${role}-lh,${lh});font-weight:var(--fx-${role}-weight,${wght});` +
      `font-variation-settings:var(--fx-${role}-wght,"wght" ${wght});letter-spacing:var(--fx-${role}-ls,normal);`;

    const css = document.createElement('style');
    css.textContent = `
      .fx-av-emoji{position:absolute;inset:0;display:grid;place-items:center;font-size:40px;line-height:1;   /* as big as the 40px avatar, so it lines up with the text below (32px until Nov 9, 2026) */
        opacity:0;scale:.5;transition:opacity .2s ease,scale .3s cubic-bezier(.3,1.6,.5,1);
        pointer-events:none;user-select:none;}
      .fx-av{cursor:pointer;touch-action:none;}
      .fx-av > :not(.fx-av-emoji):not(.fx-rarity):not(.fx-score){transition:opacity .2s ease,scale .25s ease;}
      .fx-av.fx-av-on > :not(.fx-av-emoji):not(.fx-rarity):not(.fx-score){opacity:0;scale:.6;}
      .fx-av.fx-av-on .fx-av-emoji{opacity:1;scale:1;}
      .fx-playing .fx-av > :not(.fx-av-emoji):not(.fx-rarity):not(.fx-score){opacity:0;scale:.6;}   /* in the game the avatar always shows the next emoji */
      .fx-playing .fx-av .fx-av-emoji{opacity:1;scale:1;}
      .fx-world{position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;}
      .fx-decor{position:absolute;inset:0;}
      .fx-lights{position:absolute;top:0;line-height:0;}
      .fx-lights svg{display:block;overflow:visible;}
      .fx-bulb ellipse{fill:var(--token-f780d393-93b2-4b91-a1c8-3b63f4d21069,rgb(224,221,212));transition:fill .18s ease-out;}
      .fx-lit .fx-bulb ellipse{fill:var(--c);transition-delay:calc(var(--i) * 25ms);filter:drop-shadow(0 0 3px var(--c));
        animation:fx-twinkle 2.6s ease-in-out calc(var(--i) * -0.41s) infinite;}
      .fx-lights:not(.fx-lit) .fx-bulb ellipse{transition-delay:0s;}
      @keyframes fx-twinkle{0%,100%{opacity:1;}50%{opacity:.55;}}
      .fx-sleigh{position:absolute;left:0;top:0;display:flex;align-items:flex-end;line-height:1;white-space:nowrap;will-change:transform;}
      .fx-sleigh > span + span{margin-left:-.12em;}
      .fx-sled{position:relative;margin-left:.08em !important;}
      .fx-rider{position:absolute;left:.22em;bottom:1.1em;font-size:.55em;}   /* sits on top of the sled, all of the sled showing (Dec 6, 2026, Arthur: "should be above"); bottom is in the rider's own em */
      .fx-body{position:absolute;left:0;top:0;display:grid;place-items:center;line-height:1;
        pointer-events:auto;cursor:grab;user-select:none;touch-action:none;will-change:transform;}
      .fx-body.fx-held{cursor:grabbing;}
      .fx-body.fx-new{pointer-events:none;}
      .fx-rarity{position:absolute;left:calc(100% + 12px);top:calc(50% - var(--fx-small-lh,23px) / 2);${font('small', '15px', '23px', 420)}
        color:${C.grey};white-space:nowrap;pointer-events:none;opacity:0;translate:-4px 0;
        transition:opacity .3s ease,translate .3s ease;}
      .fx-rarity.fx-show{opacity:1;translate:0 0;}
      .fx-rarity[data-tier]{color:transparent;-webkit-background-clip:text;background-clip:text;font-weight:var(--fx-strong-weight,500);font-variation-settings:var(--fx-strong-wght,"wght" 500);
        background-size:250% 100%;animation:fx-wave 1.6s linear infinite;}
      .fx-rarity[data-tier="1"]{background-image:linear-gradient(100deg,#2f9e5b 0%,#2f9e5b 35%,#8ee6a9 50%,#2f9e5b 65%,#2f9e5b 100%);}
      .fx-rarity[data-tier="2"]{background-image:linear-gradient(100deg,#2f6fe0 0%,#2f6fe0 35%,#9cc3ff 50%,#2f6fe0 65%,#2f6fe0 100%);}
      .fx-rarity[data-tier="3"]{background-image:linear-gradient(100deg,#8a3ee0 0%,#8a3ee0 30%,#e08bff 45%,#6a8bff 55%,#8a3ee0 70%,#8a3ee0 100%);}
      .fx-rarity[data-tier="4"]{background-image:linear-gradient(100deg,#b8860b 0%,#b8860b 30%,#ffe27a 45%,#fff6cf 50%,#ffe27a 55%,#b8860b 70%,#b8860b 100%);
        animation-duration:2.2s;}
      .fx-rarity[data-tier="1"]{filter:drop-shadow(0 0 6px rgba(47,158,91,.25));}
      .fx-rarity[data-tier="2"]{filter:drop-shadow(0 0 6px rgba(47,111,224,.3));}
      .fx-rarity[data-tier="3"]{filter:drop-shadow(0 0 8px rgba(138,62,224,.35));}
      .fx-rarity[data-tier="4"]{filter:drop-shadow(0 0 10px rgba(242,201,76,.55));}
      @keyframes fx-wave{from{background-position:125% 0}to{background-position:-125% 0}}
      .fx-body.fx-pop{animation:fx-pop .45s cubic-bezier(.3,1.6,.5,1);}
      .fx-score{position:absolute;right:0;top:0;height:40px;box-sizing:border-box;display:inline-flex;align-items:center;
        padding:0 14px;   /* the price buttons' inset, so the balance's text ends where their prices do (a grey pill, tried
                             Nov 9, 2026, read as one more button) */
        ${font('body', '15px', '23px', 420)}
        color:${C.dark};font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:none;
        /* enters and leaves like the shop's rows, a fade and an 8px rise (Nov 10, 2026: it used to pop in from 60% with
           a bounce, the game's style for moments of play; the balance is steady interface beside the shop) */
        opacity:0;translate:0 8px;
        transition:opacity .38s cubic-bezier(.2,.8,.2,1),translate .38s cubic-bezier(.2,.8,.2,1);}
      .fx-score.fx-show{opacity:1;translate:0 0;}
      /* the photo in the nav (Nov 28, 2026): the balance sits just right of it, centred on it, and the rarity label
         ("Welcome back", "Rare · 2.5%") moves along to sit after the balance instead of on top of it */
      .fx-av > .fx-score{left:calc(100% + 12px);right:auto;top:0;padding:0;transform:none;}
      .fx-av:has(> .fx-score.fx-show) > .fx-rarity{left:calc(100% + 24px + var(--fx-score-w,0px));}
      /* not enough room for both before the next item in the nav (phones: the Home · Lab · About switch is right
         there). Everything stays inside the bar: the label takes the balance's place while it shows (fx-swap), or, if
         it's too wide even for that, isn't shown on this screen (fx-nolabel). It used to drop below the photo and hang
         over the page. */
      .fx-av.fx-swap > .fx-rarity, .fx-av.fx-swap:has(> .fx-score.fx-show) > .fx-rarity{left:calc(100% + 12px);}
      .fx-av.fx-swap:has(> .fx-rarity.fx-show) > .fx-score{opacity:0;}
      .fx-av.fx-nolabel > .fx-rarity{display:none;}
      .fx-av.fx-terse > .fx-score .fx-pts{display:none;}   /* "10" instead of "10 coins" when even that doesn't fit */
      .fx-score .fx-pts{margin-left:4px;}
      .fx-score .fx-num{display:inline-block;transform-origin:100% 60%;}
      .fx-back{all:unset;align-self:flex-start;cursor:pointer;color:var(--fx-link-color,${C.grey});
        ${font('link', '15px', '23px', 420)}
        text-decoration:underline;text-decoration-color:var(--fx-link-deco,transparent);text-underline-offset:var(--fx-link-offset,3px);transition:color .2s,text-decoration-color .2s,text-underline-offset .2s;}
      .fx-back:focus-visible{border-radius:4px;}   /* the site's focus ring (set in lightbox.js) rounds a little round the text */
      .fx-back:hover{color:var(--fx-link-hover-color,${C.dark});text-decoration-color:var(--fx-link-hover-deco,${C.stroke});text-underline-offset:var(--fx-link-hover-offset,var(--fx-link-offset,3px));}
      .fx-shop-foot{display:flex;gap:16px;margin-top:8px;}
      .fx-shop > .fx-up:first-child{margin-top:8px;}   /* spacing inside the shop, so it collapses with it */
      .fx-game :is([data-framer-name="Hero"],[data-framer-name="Header Content"]) :is([data-framer-name="Footer"],[data-framer-name="Links"]){pointer-events:none !important;}
      .fx-game-full :is([data-framer-name="Hero"],[data-framer-name="Header Content"]) :is([data-framer-name="Footer"],[data-framer-name="Links"]){display:none !important;}
      .fx-play > :not(.fx-av):not(.fx-shop):not(.fx-box):not(.fx-score):not(:has(.fx-av)){display:none !important;}
      .fx-wide [data-framer-name="Header Content"] > :has(.fx-av){grid-column:span 3 !important;}   /* the game gets three columns (see openShop) */
      .fx-shop{display:flex;flex-direction:column;gap:10px;align-self:stretch;width:100%;max-width:var(--fx-play-max,360px);box-sizing:border-box;
        ${font('small', '15px', '23px', 420)}color:${C.dark};}
      .fx-up{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:8px;
        transition:padding-bottom .4s cubic-bezier(.45,0,.2,1);}
      .fx-up.fx-has-bar{padding-bottom:18px;}   /* room for the progress line, so the gap to the next row stays the same */
      .fx-up-name{${font('para', '15px', '23px', 420)}}   /* Auto-drop, Luck: the site's Paragraph style since Dec 6, 2026 (was Title; see syncFramerStyles) */
      .fx-up-lvl{display:none;}   /* no levels shown (Dec 6, 2026) */
      .fx-up-info{color:var(--token-TcxaN9CXT,rgb(118,105,88));font-size:var(--fx-small-size,15px);line-height:var(--fx-small-lh,23px);font-variant-numeric:tabular-nums;}   /* Dark Grey 10, as the Back and Mute links (Dark Grey 20 until Nov 9, 2026) */
      /* the shop's buttons look like the site's Primary button: fill, line, shadow, hover, label style (button), 14px sides */
      .fx-buy{all:unset;box-sizing:border-box;margin-left:auto;flex:none;height:40px;padding:0 14px;border-radius:999px;background:${C.button};box-shadow:${C.buttonEdge};
        ${font('strong', '13px', '40px', 500)}line-height:40px;color:${C.dark};
        white-space:nowrap;cursor:pointer;font-variant-numeric:tabular-nums;transition:background-color .2s,opacity .2s;}
      .fx-buy:hover{background:${C.buttonHover};}
      .fx-buy.fx-cant{opacity:.45;cursor:default;box-shadow:${C.buttonLine};}
      .fx-buy.fx-max{cursor:default;opacity:.45;box-shadow:${C.buttonLine};}
      .fx-buy.fx-max:hover{background:${C.button};}
      .fx-buy.fx-cant:hover{background:${C.button};}
      .fx-up-bar{position:absolute;left:0;right:0;bottom:8px;height:4px;border-radius:2px;background:var(--token-f780d393-93b2-4b91-a1c8-3b63f4d21069,rgb(224,221,212));
        clip-path:inset(0 100% 0 0 round 2px);}   /* grows by revealing, so both ends stay round at every length */
      /* Dec 1, 2026: the game in the big-title header. The balance is the page's Large Title, the boosts stand in
         for the intro text, and Mute and Back are buttons in the nav's top right, where the switch and Email were. */
      .fx-box{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:16px;align-items:start;align-content:start;row-gap:var(--fx-box-gap,32px);width:100%;flex:none;box-sizing:border-box;
        grid-column:1/-1;padding-top:var(--fx-box-top,0px);padding-bottom:var(--fx-box-bottom,0px);}   /* the whole header grid's width; its top as far down as the big title (Dec 5, 2026) */
      /* two rows, like the header they replace: the balance where the title was, the boosts where the intro text was, so
         from the second column on Desktop and Tablet (two halves, 16 gap) and full width on Phone */
      .fx-box > .fx-shop{max-width:none;width:auto;align-self:start;grid-column:2;grid-row:2;}   /* the second row, where the bio starts (Dec 6, 2026) */
      /* the rarity label ("Rare · 2.5%", "Welcome back") under the balance, where people look: level with the boosts' first
         line on Desktop and Tablet, on its own line (always kept, so nothing moves) on Phone */
      .fx-box > .fx-rarity{position:relative;left:auto;top:auto;grid-column:1;grid-row:2;justify-self:start;min-height:var(--fx-small-lh,23px);translate:0 4px;}
      .fx-box > .fx-rarity.fx-show{translate:0 0;}
      @media (max-width:809.98px){.fx-box{grid-template-columns:minmax(0,1fr);}.fx-box > .fx-shop{grid-column:1;grid-row:3;}.fx-box > .fx-rarity{margin-top:calc(8px - var(--fx-box-gap,32px));}}
      .fx-box > .fx-shop > .fx-shop-foot{display:none;}
      /* Dec 10, 2026: the headers have no big title, only the name and the role in small text. The balance is the name
         (Title), the rarity label the role (Paragraph, its colour) right under it, and the boosts the right half, from
         the balance's line. Phone: one column, the boosts 32px under the label. */
      .fx-box.fx-compact{row-gap:0;grid-template-rows:auto 1fr;}   /* the label right under the balance, however tall the boosts */
      .fx-box.fx-compact > .fx-shop{grid-column:2;grid-row:1 / span 2;}
      /* Dec 10, 2026, later (Arthur: "coins" never changes, so it's the second line, and the rarity joins the balance's
         line): the label moves inside the balance, after the number, and "coins" drops to the role's line */
      .fx-box.fx-compact > .fx-score{grid-row:1 / span 2;display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:8px;align-items:baseline;align-self:start;}
      .fx-box.fx-compact > .fx-score .fx-pts{grid-column:1 / -1;grid-row:2;margin-left:0;${font('sub', '14px', '20px', 400)}color:var(--fx-sub-color,${C.grey});}
      .fx-box.fx-compact > .fx-score > .fx-rarity{position:relative;left:auto;top:auto;grid-column:2;grid-row:1;justify-self:start;${font('sub', '14px', '20px', 400)}}
      .fx-box.fx-compact > .fx-score > .fx-rarity:not([data-tier]){color:var(--fx-sub-color,${C.grey});}
      .fx-box.fx-compact > .fx-score > .fx-rarity[data-tier]{font-weight:var(--fx-strong-weight,500);font-variation-settings:var(--fx-strong-wght,"wght" 500);}   /* rare and up keep their weight and shimmer */
      @media (max-width:809.98px){.fx-box.fx-compact{grid-template-rows:none;}.fx-box.fx-compact > .fx-shop{grid-column:1;grid-row:3;margin-top:var(--fx-box-gap,32px);}}
      .fx-box > .fx-shop > .fx-up:first-child{margin-top:0;}
      .fx-box > .fx-shop > .fx-up:last-of-type{padding-bottom:0;}
      /* 24px between the boosts, counted from the last thing in a row: its text, or Auto-drop's progress line, which
         sits 8px under the text (Dec 6, 2026, at Arthur's request) */
      .fx-box > .fx-shop{gap:24px;}
      .fx-box > .fx-shop > .fx-up{padding-bottom:0;}
      .fx-box > .fx-shop > .fx-up.fx-has-bar{padding-bottom:12px;}
      .fx-box > .fx-shop .fx-up-bar{bottom:0;}
      .fx-box > .fx-score{position:relative;right:auto;left:auto;height:auto;padding:0;display:block;grid-column:1;grid-row:1;justify-self:start;
        ${font('large', '96px', '109px', 400)}color:var(--fx-large-color,${C.dark});font-variant-numeric:normal;}
      .fx-box > .fx-score .fx-pts{margin-left:.2em;}
      .fx-box > .fx-score .fx-num{transform-origin:0 75%;}
      .fx-actions{position:absolute;display:flex;gap:8px;opacity:0;visibility:hidden;transition:opacity .18s ease-in,visibility 0s .18s;}
      .fx-playing .fx-actions{opacity:1;visibility:visible;transition:opacity .26s ease-out .18s;}
      .fx-actions .fx-buy{margin:0;}
      .fx-bio-off{display:none !important;}
      .fx-stage{row-gap:0 !important;}   /* while playing, the header grid has no row gap: see holdGaps */   /* Home's bio section, while playing (see bioOf) */
      .fx-actions :is(.fx-act-mute,.fx-act-mode){width:40px;padding:0;display:inline-flex;align-items:center;justify-content:center;}   /* a square icon button */
      .fx-actions :is(.fx-act-mute,.fx-act-mode) svg{display:block;flex:none;}
      [data-framer-name="Navigation"] [data-framer-name="Surface"]:has(.fx-av) > :not(.fx-av):not(:has(.fx-av)):not(.fx-actions){transition:opacity .26s ease-out .18s;}
      .fx-playing [data-framer-name="Navigation"] [data-framer-name="Surface"]:has(.fx-av) > :not(.fx-av):not(:has(.fx-av)):not(.fx-actions){
        opacity:0 !important;visibility:hidden !important;pointer-events:none !important;transition:opacity .18s ease-in,visibility 0s .18s;}
      @keyframes fx-pop{from{scale:.3}to{scale:1}}
    `;
    document.head.appendChild(css);

    // Copies the Framer text styles from the homepage elements that use them: body text from the bio in "Hero",
    // small text and the link style from the "Footer" links, strong text from the "Button" label.
    // Runs again on resize, since Framer text styles can change per breakpoint.
    let compactHead = false;   // the header has no big title, only small lines (Dec 10, 2026): see syncFramerStyles
    function syncFramerStyles() {
      // only on the pages the game lives on (as onHome, below): the script loads on whatever page you land on, and on a
      // case study or /sites the header's name is a Large Title and its first text isn't the bio (Nov 27, 2026). Landing
      // elsewhere and then opening Home re-reads them once its avatar is set up (see scan)
      if (!/^\/(lab\/?|about\/?)?$/.test(location.pathname) && location.pathname !== '') return;
      const heroes = [...document.querySelectorAll(':is([data-framer-name="Hero"],[data-framer-name="Header Content"])')];   // one per breakpoint: read the one on screen
      const hero = heroes.find(h => h.offsetHeight > 0) || heroes[0];
      if (!hero) return;
      const root = document.documentElement.style;
      const copy = (role, el) => {
        if (!el) return;
        const s = getComputedStyle(el);
        root.setProperty(`--fx-${role}-family`, s.fontFamily);
        root.setProperty(`--fx-${role}-size`, s.fontSize);
        // a px value, always: the label's centring (calc with the line height) breaks on "normal"
        root.setProperty(`--fx-${role}-lh`, s.lineHeight === 'normal' ? (parseFloat(s.fontSize) * 1.2).toFixed(1) + 'px' : s.lineHeight);
        root.setProperty(`--fx-${role}-weight`, s.fontWeight);
        root.setProperty(`--fx-${role}-wght`, s.fontVariationSettings);
        root.setProperty(`--fx-${role}-ls`, s.letterSpacing);
      };
      const footerLink = hero.querySelector(':is([data-framer-name="Footer"],[data-framer-name="Links"]) a');
      // Back and Mute look like the links in the page's own footer (Coffee, Sites, Ideas: Paragraph text, Default Grey
      // Underline, Nov 7, 2026), the first one on screen; before that footer they followed a standalone link in the
      // header (a paragraph that is only a link, X · Email · GitHub on Nov 6), still the fallback, then the old footer links
      const pageLink = [...document.querySelectorAll('footer a, [data-framer-name="Footer Content"] a')].find(a => a.offsetWidth > 0 && !a.closest('[class^="fx-"]:not(body)'));
      const ownLink = [...hero.querySelectorAll('p a')].find(a => !a.closest('[class^="fx-"]:not(body)') && a.closest('p').textContent.trim() === a.textContent.trim());
      const link = pageLink || ownLink || footerLink;
      // Since Nov 10, 2026 the header has no Links or Button, so these read the bio (Description), the page's footer
      // links and any visible Button label (View), falling back to the old places
      // only body-sized text (18px or less): since Dec 6, 2026 Home's header holds just "Art's work", a 120px Description
      const small = p => parseFloat(getComputedStyle(p).fontSize) <= 18;
      const own = sel => [...hero.querySelectorAll(sel)].find(p => !p.closest('[class^="fx-"]:not(body)') && small(p));
      const label = [...document.querySelectorAll('[data-framer-name="Button"] p')].find(p => p.offsetWidth > 0 && !p.closest('[class^="fx-"]:not(body)'));
      const pageDesc = [...document.querySelectorAll('[data-framer-name="Description"] p')].find(p => p.offsetWidth > 0 && !p.closest('[class^="fx-"]:not(body)') && small(p));
      // never a Large Title (40px+): /about has no Description, and its header's only paragraph is the page title, so
      // the balance came out at 40px (Nov 28, 2026). A fallback paragraph must be body-sized; else the 15px default.
      const bodySized = el => el && parseFloat(getComputedStyle(el).fontSize) <= 18 ? el : null;
      const bodyEl = own('[data-framer-name="Description"] p') || pageDesc || bodySized([...hero.querySelectorAll('p')].find(p => !p.closest(':is([data-framer-name="Footer"],[data-framer-name="Links"]),[data-framer-name="Button"],[class^="fx-"]:not(body)')));
      if (bodyEl) copy('body', bodyEl);
      // any big text in the header, not only a layer named Title: since Dec 5, 2026 Home's "Work" is an unnamed frame
      const large = [...document.querySelectorAll('[data-framer-name="Header"] [data-framer-name="Header Content"] :is(h1,h2,h3,p)')]
        .filter(p => !p.closest('[class^="fx-"]:not(body)') && parseFloat(getComputedStyle(p).fontSize) >= 28).sort((a, b) => b.offsetWidth - a.offsetWidth)[0];
      if (large) { copy('large', large); root.setProperty('--fx-large-color', getComputedStyle(large).color); }
      // Since Dec 10, 2026 the headers have no big title, only two small lines ("Arthur Abrarov" in Title, "Product
      // designer" in Paragraph). Then the balance takes the first line's style and the rarity label the second's, so
      // the game reads like the header it replaces (Arthur chose "Like the header text")
      const heads = large ? [] : [...document.querySelectorAll('[data-framer-name="Header"] [data-framer-name="Header Content"] :is(h1,h2,h3,p)')]
        .filter(p => p.offsetHeight && !p.closest('[class^="fx-"]:not(body)'));
      if (large || heads.length) compactHead = !large;   // with the header text hidden (mid-game), keep what was read
      if (compactHead && heads.length) {   // nothing to read while the header text is hidden: keep the last reading
        copy('large', heads[0]); root.setProperty('--fx-large-color', getComputedStyle(heads[0]).color);
        const sub = heads[1] || heads[0];
        copy('sub', sub); root.setProperty('--fx-sub-color', getComputedStyle(sub).color);
      }
      copy('small', footerLink || pageLink);   // the shop's small text: the footer links' size (Paragraph)
      copy('link', link);          // Back and Mute: the link row's own text style
      copy('strong', hero.querySelector('[data-framer-name="Button"] p') || label);   // the Button style
      // the shop's names (Auto-drop, Luck) in the site's Title style. Since Nov 27, 2026 the header's name is a Large
      // Title (52px serif), so read the style itself (data-styles-preset, as coffee.js) from any text on screen that uses it,
      // and fall back to the header's name only if nothing does
      const TITLE = '[data-styles-preset="JKwDHhFaI"]';
      const titled = [...document.querySelectorAll(TITLE)].filter(p => !p.closest('[class^="fx-"]:not(body)'));
      // No fallback to the header's own title any more: on /lab and /about (no text in the Title style) that is the
      // page's Large Title, and the shop's names came out at 40px (Nov 28, 2026). Without a match the shop keeps the
      // style already read (from Home) or its own 15px default.
      const titleEl = titled.find(p => p.offsetWidth > 0) || titled[0];
      if (titleEl) copy('title', titleEl);
      // the boosts' names (Auto-drop, Luck) in the site's Paragraph style (Dec 6, 2026, at Arthur's request), read from any
      // text on screen that uses it; without one, the body text read above
      const PARA = '[data-styles-preset="QRxj038Jb"]';
      const paras = [...document.querySelectorAll(PARA)].filter(p => !p.closest('[class^="fx-"]:not(body)'));
      const paraEl = paras.find(p => p.offsetWidth > 0) || paras[0] || bodyEl;
      if (paraEl) copy('para', paraEl);
      // the buttons' line and shadow, from the page's Primary button (not its fill, which may be mid-hover)
      const primary = [...document.querySelectorAll('[data-framer-name="Primary"]')].find(e => e.offsetWidth > 0);
      if (primary) {
        const s = getComputedStyle(primary), a = getComputedStyle(primary, '::after');   // Framer draws the line on ::after
        // a button drawn with a hairline ring (a first shadow with no offset or blur, only a spread) instead of a border:
        // the ring is the line, so a disabled button keeps it too, and the shadows after it are the shadow
        const ring = s.boxShadow.match(/^(rgba?\([^)]*\)) 0px 0px 0px ([\d.]+px)(?:, (.*))?$/);
        if (parseFloat(a.borderTopWidth)) {
          root.setProperty('--site-btn-line', a.borderTopColor);
          root.setProperty('--site-btn-line-width', a.borderTopWidth);
          root.setProperty('--site-btn-shadow', s.boxShadow === 'none' ? '0 0 #0000' : s.boxShadow);
        } else if (ring) {
          root.setProperty('--site-btn-line', ring[1]);
          root.setProperty('--site-btn-line-width', ring[2]);
          root.setProperty('--site-btn-shadow', ring[3] || '0 0 #0000');
        }
      }
      if (link) {
        const s = getComputedStyle(link), v = p => s.getPropertyValue(p).trim();
        const deco = v('--framer-link-text-decoration'), hoverDeco = v('--framer-link-hover-text-decoration') || deco;
        const decoColor = v('--framer-link-text-decoration-color') || s.color;
        // Colours are fixed, not copied (Nov 16, 2026): the Footer component's links turned Black with an underline only
        // on hover (Nov 15), and copying them made Back and Mute read as plain text. They stay Dark Grey 10 with a
        // Grey 20 underline, Black on hover; only the font and the underline offsets still come from the page's link.
        root.setProperty('--fx-link-color', 'var(--token-TcxaN9CXT,rgb(118,105,88))');
        root.setProperty('--fx-link-hover-color', 'var(--token-5bd8d564-6722-4f00-b75b-168ab9b708da,rgb(35,29,21))');
        root.setProperty('--fx-link-deco', 'var(--token-f780d393-93b2-4b91-a1c8-3b63f4d21069,rgb(224,221,212))');
        root.setProperty('--fx-link-hover-deco', 'var(--token-f780d393-93b2-4b91-a1c8-3b63f4d21069,rgb(224,221,212))');
        root.setProperty('--fx-link-offset', v('--framer-link-text-decoration-offset') || '3px');
        root.setProperty('--fx-link-hover-offset', v('--framer-link-hover-text-decoration-offset') || v('--framer-link-text-decoration-offset') || '3px');
      }
    }
    syncFramerStyles();
    let syncQueued = false;
    addEventListener('resize', () => { if (!syncQueued) { syncQueued = true; requestAnimationFrame(() => { syncQueued = false; syncFramerStyles(); }); } });

    const world = document.createElement('div');
    world.className = 'fx-world';
    document.body.appendChild(world);

    const bodies = [];
    window.__fxEmoji = bodies;   // read by the dot grid
    let W = innerWidth, H = innerHeight;
    addEventListener('resize', () => { W = innerWidth; H = innerHeight; });

    /* Christmas mode's snow: flakes drift down over the page and gather along the bottom of the screen in a drift that
       grows as they land; the emojis rest on top of it. White 10 with a Grey 20 edge, like the site's surfaces and lines,
       so it shows on the white surfaces as well as the page. It melts away when the game closes or the mode is switched. */
    const snow = document.createElement('canvas');
    snow.dataset.fx = 'snow';
    Object.assign(snow.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
    world.prepend(snow);                         // behind the emojis
    const sctx = snow.getContext('2d');

    /* Christmas decorations, so switching modes is noticeable (Dec 6, 2026, at Arthur's request; they replace a row of
       trees along the bottom, and before that trees in the side margins, which got in the way of the emojis and the drift):
       - lights: a string of fairy lights sagging along the top edge of the screen; it drops in, the bulbs light up one by
         one from the left, then twinkle; they go out and the string lifts away when the mode is switched off;
       - on switching to Christmas mode: Santa's sleigh flying across the screen once, shedding snow and dropping
         presents (see flyBy). A gust of snow from the snowflake button was tried and removed at Arthur's request.
       All behind the snow and the emojis, none of it clickable. */
    const decorEl = document.createElement('div');
    decorEl.className = 'fx-decor';
    world.prepend(decorEl);                      // behind the snow and the emojis
    let decorOn = false, lightsEl = null, decorTimers = [];
    const BULBS = ['#e0412f', '#2f9e5b', '#e6b422', '#2f6fe0'];   // red, the game's green, gold, its Rare blue
    const WIRE = 'var(--token-615fb88e-2b97-4a94-a05e-5dc74036ced2,rgb(86,75,60))';   // Dark Grey 20
    // the string runs only between the photo (top left) and the nav buttons (top right), 24px clear of each, so neither
    // is covered (Arthur, Dec 6, 2026); with less than 120px between them there are no lights
    function lightsSpan() {
      const av = visibleAvatar(), acts = actionsEl && actionsEl.isConnected ? actionsEl : null;
      const from = av ? av.getBoundingClientRect().right + 24 : 24;
      const to = acts ? acts.getBoundingClientRect().left - 24 : W - 24;
      return to - from >= 120 ? [from, to] : null;
    }
    function buildLights() {
      const sp = lightsSpan();
      if (!sp) return null;
      const LW = sp[1] - sp[0];
      const small = W < 700, span = small ? 120 : 170, sag = small ? 11 : 15, n = Math.max(1, Math.round(LW / span)), w = LW / n;
      const h = sag + 22;
      let d = '', bulbs = '', k = 0;
      for (let i = 0; i < n; i++) {
        const x0 = i * w, x1 = x0 + w, xm = x0 + w / 2, cy = sag * 2;           // control point: the sag's lowest point is cy/2
        // one continuous wire: the arcs used to be separate pieces whose square ends left a notch where they met (Dec 10, 2026)
        d += `${i ? '' : `M${x0.toFixed(1)},-1 `}Q${xm.toFixed(1)},${cy} ${x1.toFixed(1)},-1 `;
        for (const t of [0.17, 0.39, 0.61, 0.83]) {
          const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * xm + t * t * x1;
          const y = -((1 - t) ** 2) + 2 * (1 - t) * t * cy - t * t;
          const ang = Math.atan2(2 * (cy + 1) * (1 - 2 * t), w) * 57.3 * 0.6;   // a little along the wire's slope
          bulbs += `<g class="fx-bulb" style="--c:${BULBS[k % 4]};--i:${k}" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(1)})">` +
            `<rect x="-2" y="-1" width="4" height="4.5" rx="1" fill="${WIRE}"/><ellipse cx="0" cy="8.5" rx="3.6" ry="5.4"/></g>`;
          k++;
        }
      }
      const el = document.createElement('div');
      el.className = 'fx-lights';
      el.style.left = sp[0] + 'px'; el.style.width = LW + 'px';
      el.innerHTML = `<svg width="${LW}" height="${h}" viewBox="0 0 ${LW} ${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="${WIRE}" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"/>${bulbs}</svg>`;
      return el;
    }
    function buildDecor(animate) {
      decorTimers.forEach(clearTimeout); decorTimers = [];
      decorEl.textContent = '';
      if (!decorOn) return;
      lightsEl = buildLights();
      if (!lightsEl) return;
      decorEl.appendChild(lightsEl);
      if (!animate) { lightsEl.classList.add('fx-lit'); return; }
      lightsEl.animate([{ transform: 'translateY(-110%)' }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.2,.9,.3,1.15)', fill: 'backwards' });
      decorTimers.push(setTimeout(() => lightsEl && lightsEl.classList.add('fx-lit'), 450));
    }
    function showDecor() { if (decorOn) return; decorOn = true; buildDecor(!REDUCED); }
    function hideDecor(now) {
      if (!decorOn) return;
      decorOn = false;
      decorTimers.forEach(clearTimeout); decorTimers = [];
      const parts = [...decorEl.children];
      if (now || REDUCED || !parts.length) { decorEl.textContent = ''; return; }
      if (lightsEl) {
        const l = lightsEl;
        l.classList.remove('fx-lit');
        l.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { duration: 380, delay: 250, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' })
          .finished.then(() => { if (!decorOn) l.remove(); });
      }
      lightsEl = null;
    }
    addEventListener('resize', () => { if (decorOn) buildDecor(false); });   // refits the lights to the new width
    // Santa's sleigh, once, from the right edge to the left in a gentle wave (the emoji reindeer face left, Arthur,
    // Dec 6, 2026), Santa riding in the sled behind four reindeer (two at first), shedding snow from the sled
    function flyBy() {
      if (REDUCED) return;
      const el = document.createElement('div');
      el.className = 'fx-sleigh';
      el.innerHTML = '<span>🦌</span><span>🦌</span><span>🦌</span><span>🦌</span><span class="fx-sled">🛷<span class="fx-rider">🎅</span></span>';
      world.appendChild(el);
      const size = W < 700 ? 26 : 44, wide = size * 5.6, t0 = performance.now(), dur = W < 700 ? 3200 : 4200;
      el.style.fontSize = size + 'px';
      const y0 = H * (0.18 + Math.random() * 0.1);
      // Santa drops 7 presents along the way, spread over the screen; each falls into the pile and is worth a coin
      // (Arthur, Dec 6, 2026: "let's make the flying santa dropping 7 gift emojis, each counting as one coin")
      const DROPS = Array.from({ length: 7 }, (_, i) => 0.22 + i * 0.1);
      let dropped = 0;
      const speed = (W + wide + 40) / dur * 1000;
      const frame = now => {
        const k = (now - t0) / dur;
        if (k >= 1 || !document.body.contains(el)) { el.remove(); return; }
        const x = W + 20 - k * (W + wide + 40), y = y0 + Math.sin(k * Math.PI * 2) * H * 0.04;
        const tilt = Math.cos(k * Math.PI * 2) * -6;
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg)`;
        if (dropped < DROPS.length && k >= DROPS[dropped] && playing) {
          dropped++;
          const g = spawn('🎁', x + wide - size * 0.55, y + size * 0.9);
          g.vx = -speed * 0.45 + (Math.random() - 0.5) * 80; g.vy = -80 - Math.random() * 120;
          addCoins(1, 0);
        }
        if (snowing && x + wide < W && Math.random() < 0.6) {   // only once it's on screen, or the shed snow wraps round
          const f = newFlake(null, false);
          Object.assign(f, { x: x + wide - size * 0.3, y: y + size * 0.7, r: 1.5 + Math.random() * 2.5, bx: 60 + Math.random() * 80, by: -20 + Math.random() * 40 });
          flakes.push(f);
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
    const COL = 6;                               // px per column of the drift
    // the drift's full height varies along the screen, so a finished drift is uneven, in soft humps, rather than a flat
    // shelf; and smaller: at most 9% of the screen height, 80px (Arthur, Dec 6, 2026; it was 14% and 120px, flat when full)
    const pileMax = () => Math.min(80, H * 0.09);
    let pileCap = new Float32Array(0);
    const humps = [0, 1, 2].map(() => ({ f: 0.6 + Math.random() * 2.4, p: Math.random() * 6.28 }));
    function sizeCap() {
      pileCap = new Float32Array(pile.length);
      for (let i = 0; i < pile.length; i++) {
        const u = i * COL / 400;                                  // a hump every few hundred pixels
        const n = humps.reduce((a, h, j) => a + Math.sin(u * h.f * (j + 1) + h.p) / (j + 1), 0) / 1.83;   // −1…1
        pileCap[i] = pileMax() * (0.62 + 0.38 * n);
      }
    }
    let flakes = [], pile = new Float32Array(0), snowing = false, snowRaf = 0, snowLast = 0, wokeAt = 0, SC = null;
    function sizeSnow() {
      const dpr = devicePixelRatio || 1;
      snow.width = innerWidth * dpr; snow.height = innerHeight * dpr;
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.ceil(innerWidth / COL) + 2;
      if (n !== pile.length) { const p = new Float32Array(n); p.set(pile.subarray(0, Math.min(n, pile.length))); pile = p; }
      sizeCap();
    }
    sizeSnow();
    addEventListener('resize', sizeSnow);
    const flakeCount = () => Math.round(Math.min(220, W * H / 7000));
    const newFlake = (f, top) => Object.assign(f || {}, {
      x: Math.random() * W, y: top ? -8 - Math.random() * 60 : Math.random() * H * 0.9,
      r: 2.5 + Math.random() ** 2 * 5, rot: Math.random() * 1.05, spin: (Math.random() - 0.5) * 1.2, ph: Math.random() * 6.28, sw: 8 + Math.random() * 26,
    });
    // the drift's height at x, between its columns
    function pileAt(x) {
      if (!pile.length) return 0;
      const i = Math.max(0, Math.min(pile.length - 1.001, x / COL)), k = i | 0, t = i - k;
      return pile[k] + (pile[k + 1] - pile[k]) * t;
    }
    const SNOW_FAST = /[?&]snowFast/.test(location.search) ? 25 : 1;   // ?snowFast: the drift fills in seconds, for testing
    function deposit(f) {
      const c = Math.round(f.x / COL), amt = f.r * 2.6 * SNOW_FAST;
      [[-2, .2], [-1, .6], [0, 1], [1, .6], [2, .2]].forEach(([o, w]) => {
        const j = c + o;
        if (j >= 0 && j < pile.length) pile[j] = Math.min(pileCap[j], pile[j] + amt * w * (0.6 + Math.random() * 0.8));
      });
    }
    function settlePile() {                       // snow slides off anything steeper than about 1 in 4, then softens into a drift
      for (let pass = 0; pass < 3; pass++) for (let i = 0; i < pile.length - 1; i++) {
        const d = pile[i] - pile[i + 1], lim = COL * 0.25;
        if (Math.abs(d) > lim) { const m = (Math.abs(d) - lim) / 2 * Math.sign(d); pile[i] -= m; pile[i + 1] += m; }
      }
      let prev = pile[0];
      for (let i = 1; i < pile.length - 1; i++) { const c = pile[i]; pile[i] = Math.min(pileCap[i], c * 0.8 + (prev + pile[i + 1]) * 0.1); prev = c; }
    }
    function drawSnow() {
      sctx.clearRect(0, 0, W, H);
      if (!SC) return;
      if (pile.some(h => h > 0.2)) {
        sctx.beginPath();
        sctx.moveTo(-COL, H - pile[0]);
        for (let i = 0; i < pile.length - 1; i++) {   // smooth, through the midpoints
          const x = i * COL, mx = x + COL / 2, my = H - (pile[i] + pile[i + 1]) / 2;
          sctx.quadraticCurveTo(x, H - pile[i], mx, my);
        }
        sctx.lineTo(W + COL, H - pile[pile.length - 1]);
        sctx.lineTo(W + COL, H + 2); sctx.lineTo(-COL, H + 2); sctx.closePath();
        sctx.fillStyle = SC.fill; sctx.fill();
        sctx.strokeStyle = '#9cc3ff'; sctx.lineWidth = 1; sctx.stroke();
      }
      // the flakes are the game's Rare blues (light #9cc3ff, edged in #2f6fe0), so they show on the white surfaces
      // (Arthur, Dec 6, 2026: "snowflakes should probably be blue to be visible over the white bg")
      // each flake is drawn as a snowflake: six arms, the bigger ones with a pair of branches on each arm, slowly turning
      // (Arthur, Dec 6, 2026: "can snow be actual snowflakes?"; they were round dots before)
      sctx.strokeStyle = 'rgba(47,111,224,.6)'; sctx.lineCap = 'round';
      sctx.beginPath();
      for (const f of flakes) {
        const r = f.r, b = r * 0.38;
        for (let k = 0; k < 6; k++) {
          const a = f.rot + k * 1.0472, cx = Math.cos(a), sy = Math.sin(a);
          sctx.moveTo(f.x, f.y); sctx.lineTo(f.x + cx * r, f.y + sy * r);
          if (r > 3.5) {                                          // a V of branches 60% along the arm
            const mx = f.x + cx * r * 0.6, my = f.y + sy * r * 0.6;
            for (const t of [-0.75, 0.75]) { const c = Math.cos(a + t), d = Math.sin(a + t); sctx.moveTo(mx, my); sctx.lineTo(mx + c * b, my + d * b); }
          }
        }
      }
      sctx.lineWidth = 1; sctx.stroke();
    }
    function snowFrame(now) {
      const dt = Math.min(0.05, (now - snowLast) / 1000); snowLast = now;
      const target = snowing ? flakeCount() : 0;
      // the first flakes are spread over a screen's height above the top, so they come in as a steady stream rather than
      // one wave followed by a gap (Arthur, Dec 6, 2026: "it currently falls in batches")
      while (flakes.length < target) { const f = newFlake(null, true); f.y = -8 - Math.random() * H; flakes.push(f); }
      let grew = false;
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.ph += dt * 1.2; f.rot += f.spin * dt;
        if (f.bx || f.by) {                        // shed by the sleigh: the push dies away
          f.x += f.bx * dt; f.y += f.by * dt;
          const k = Math.pow(0.06, dt); f.bx *= k; f.by *= k;
          if (Math.abs(f.bx) + Math.abs(f.by) < 4) f.bx = f.by = 0;
        }
        f.y += (22 + f.r * 8) * dt;
        f.x += Math.sin(f.ph) * f.sw * dt;
        if (f.x < -6) f.x += W + 12; else if (f.x > W + 6) f.x -= W + 12;
        if (f.y + f.r * 0.5 >= H - pileAt(f.x)) {
          if (snowing) { deposit(f); grew = true; }
          if (flakes.length <= target) newFlake(f, true); else flakes.splice(i, 1);
        }
      }
      if (grew) settlePile();
      if (!snowing) for (let i = 0; i < pile.length; i++) pile[i] = Math.max(0, pile[i] * Math.pow(0.04, dt) - 20 * dt);   // melts in about a second
      if (!snowing && flakes.length) flakes.splice(0, Math.ceil(flakes.length * dt * 2.5));   // what's still in the air thins out
      drawSnow();
      if (bodies.length && now - wokeAt > 200) { wokeAt = now; wake(); }   // the emojis ride up on the drift (or down as it melts)
      const busy = snowing || flakes.length || pile.some(h => h > 0.2);
      if (busy) snowRaf = requestAnimationFrame(snowFrame);
      else { snowRaf = 0; pile.fill(0); sctx.clearRect(0, 0, W, H); }
    }
    function startSnow() {
      showDecor();
      if (REDUCED) return;
      const cs = getComputedStyle(document.body), v = (n, f) => cs.getPropertyValue(n).trim() || f;
      SC = { fill: v('--token-772df573-5188-456c-a0aa-cb8aab4df26b', 'rgb(255,255,255)'),     // White 10
             edge: v('--token-f780d393-93b2-4b91-a1c8-3b63f4d21069', 'rgb(224,221,212)') };   // Grey 20
      snowing = true;
      syncMusic();
      if (!snowRaf) { snowLast = performance.now(); snowRaf = requestAnimationFrame(snowFrame); }
    }
    function stopSnow(now) {
      snowing = false;
      hideDecor(now);
      syncMusic();
      if (now) { flakes = []; pile.fill(0); sctx.clearRect(0, 0, W, H); if (snowRaf) cancelAnimationFrame(snowRaf); snowRaf = 0; }
    }

    /* pointer tracking for throws */
    const ptr = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };
    let held = null;
    addEventListener('pointermove', e => {
      const now = performance.now(), dt = Math.max(1, now - ptr.t) / 1000;
      const k = 0.35;
      ptr.vx = ptr.vx * (1 - k) + ((e.clientX - ptr.x) / dt) * k;
      ptr.vy = ptr.vy * (1 - k) + ((e.clientY - ptr.y) / dt) * k;
      if (held) detectShake(e.clientX - ptr.x, e.clientY - ptr.y, now);
      ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = now;
    }, { passive: true });

    /* shake: several quick direction reversals while holding → dissolve */
    const SHAKE_FLIPS = 5, SHAKE_WINDOW = 700, SHAKE_MIN = 6;
    const shake = { sx: 0, sy: 0, flips: [] };
    function detectShake(dx, dy, now) {
      const axis = Math.abs(dx) > Math.abs(dy) ? 'sx' : 'sy';
      const mv = axis === 'sx' ? dx : dy;
      if (Math.abs(mv) < SHAKE_MIN) return;
      const sign = Math.sign(mv);
      if (shake[axis] && sign !== shake[axis]) shake.flips.push(now);
      shake[axis] = sign;
      while (shake.flips.length && now - shake.flips[0] > SHAKE_WINDOW) shake.flips.shift();
      if (shake.flips.length >= SHAKE_FLIPS) {
        const b = held;
        held = null;
        shake.flips.length = 0;
        dissolve(b);
        addCoins(Math.ceil(POINTS[b.tier] / 2), b.tier);   // dust pays half
      }
    }

    /* dissolve into drifting dust */
    const dust = document.createElement('canvas');
    dust.dataset.fx = 'dust';          // keeps the dot grid from adopting it
    Object.assign(dust.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
    world.appendChild(dust);
    const dctx = dust.getContext('2d');
    let grains = [], dustRaf = 0;
    function sizeDust() {
      const dpr = devicePixelRatio || 1;
      dust.width = innerWidth * dpr; dust.height = innerHeight * dpr;
      dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    sizeDust();
    addEventListener('resize', sizeDust);

    function dissolve(b) {
      const i = bodies.indexOf(b);
      if (i >= 0) bodies.splice(i, 1);
      b.el.remove();

      // rasterise the emoji as it looks right now
      const size = Math.ceil(b.d * 1.4);
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const cx = c.getContext('2d', { willReadFrequently: true });
      cx.translate(size / 2, size / 2);
      cx.rotate(b.a * Math.PI / 180);
      cx.font = `${b.d * 0.86}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      cx.textAlign = 'center';
      cx.textBaseline = 'middle';
      cx.fillText(b.el.textContent, 0, b.d * 0.04);
      const px = cx.getImageData(0, 0, size, size).data;

      const step = Math.max(1, Math.round(b.d / 60));     // fine 1px grains; coarser only for big emojis
      const ox = b.x - size / 2, oy = b.y - size / 2;
      const now = performance.now();
      for (let y = 0; y < size; y += step)
        for (let x = 0; x < size; x += step) {
          const k = (y * size + x) * 4;
          if (px[k + 3] < 40) continue;
          const u = x / size;                               // sweep left → right
          grains.push({
            x: ox + x, y: oy + y, s: step,
            c: `rgb(${px[k]},${px[k + 1]},${px[k + 2]})`,
            t0: now + (u * 0.55 + Math.random() * 0.35) * 1000,
            life: 900 + Math.random() * 900,
            vx: 25 + Math.random() * 70, vy: -30 - Math.random() * 60,
            wob: Math.random() * 6.28,
          });
        }
      if (!dustRaf) dustRaf = requestAnimationFrame(drawDust);
    }

    let lastDust = 0;
    function drawDust(now) {
      const dt = lastDust ? Math.min(0.033, (now - lastDust) / 1000) : 0.016;
      lastDust = now;
      dctx.clearRect(0, 0, innerWidth, innerHeight);
      grains = grains.filter(g => now < g.t0 + g.life);
      for (const g of grains) {
        const age = now - g.t0;
        if (age > 0) {
          const t = age / g.life;
          g.x += (g.vx + Math.sin(g.wob + age / 180) * 20) * dt;
          g.y += g.vy * dt;
          g.vx *= 1.01; g.vy *= 1.01;
          dctx.globalAlpha = (1 - t) ** 1.5;
          const s = g.s * (0.8 - t * 0.4);                 // grains shrink a little as soon as they fly
          dctx.fillStyle = g.c;
          dctx.fillRect(g.x, g.y, s, s);
        } else {
          dctx.globalAlpha = 1;                              // not yet released: still part of the emoji
          dctx.fillStyle = g.c;
          dctx.fillRect(g.x, g.y, g.s, g.s);
        }
      }
      dctx.globalAlpha = 1;
      if (grains.length) dustRaf = requestAnimationFrame(drawDust);
      else { dustRaf = 0; lastDust = 0; dctx.clearRect(0, 0, innerWidth, innerHeight); }
    }

    const release = () => {
      if (!held) return;
      const cap = 3500;
      held.vx = Math.max(-cap, Math.min(cap, ptr.vx));
      held.vy = Math.max(-cap, Math.min(cap, ptr.vy));
      if (performance.now() - ptr.t > 80) { held.vx *= 0.2; held.vy *= 0.2; } // held still, then let go
      held.el.classList.remove('fx-held');
      const el = held.el; setTimeout(() => el.classList.remove('fx-new'), 400);
      held.held = false;
      held = null;
    };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);

    function grab(b, e) {
      e.preventDefault();
      if (held && held !== b) release();
      held = b;
      b.held = true;
      b.heldAt = performance.now();
      b.startD = b.d;
      b.el.classList.add('fx-held');
      shake.sx = shake.sy = 0; shake.flips.length = 0;
      ptr.x = e.clientX; ptr.y = e.clientY; ptr.vx = ptr.vy = 0; ptr.t = performance.now();
    }

    function spawn(char, x, y, e) {
      const el = document.createElement('div');
      el.className = 'fx-body fx-new';
      el.textContent = char;
      world.appendChild(el);
      const b = { el, char, tier: tierOf.get(char) ?? 0, x: x + (Math.random() - 0.5) * 6, y, vx: (Math.random() - 0.5) * 120, vy: 0, a: 0, d: BASE, startD: BASE, held: false, heldAt: 0, born: performance.now(), auto: false };
      el.addEventListener('pointerdown', ev => grab(b, ev));
      bodies.push(b);
      if (bodies.length > LIMIT) bodies.shift().el.remove();
      if (e) grab(b, e);
      else setTimeout(() => el.classList.remove('fx-new'), 400);
      wake();
      return b;
    }

    /* rarity label next to the avatar */
    let labelEl = null;
    // confetti of mini copies — no gravity, just a burst that eases out and fades
    const BURST = [
      null,
      { n: 6,  dist: 50,  size: 14, dur: 700,  waves: 1 },   // Uncommon
      { n: 12, dist: 85,  size: 16, dur: 900,  waves: 1 },   // Rare
      { n: 22, dist: 125, size: 18, dur: 1100, waves: 2 },   // Epic
      { n: 40, dist: 180, size: 22, dur: 1500, waves: 3 },   // Legendary
    ];
    function burst(char, tier, x, y) {
      const cfg = BURST[tier];
      if (!cfg) return;
      for (let w = 0; w < cfg.waves; w++) {
        const count = Math.round(cfg.n * (1 - w * 0.3));
        const spin = Math.random() * Math.PI * 2;
        for (let i = 0; i < count; i++) {
          const a = spin + (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
          const dist = cfg.dist * (0.55 + Math.random() * 0.6) * (1 + w * 0.35);
          const size = cfg.size * (0.6 + Math.random() * 0.6);
          const s = document.createElement('span');
          s.textContent = char;
          Object.assign(s.style, { position: 'absolute', left: x + 'px', top: y + 'px', fontSize: size + 'px',
            lineHeight: 1, pointerEvents: 'none', translate: '-50% -50%' });
          world.appendChild(s);
          const rot = (Math.random() - 0.5) * 360;
          s.animate([
            { transform: 'translate(0,0) scale(.2) rotate(0deg)', opacity: 1 },
            { transform: `translate(${Math.cos(a) * dist * 0.8}px,${Math.sin(a) * dist * 0.8}px) scale(1) rotate(${rot * 0.7}deg)`, opacity: 1, offset: 0.45 },
            { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist}px) scale(.6) rotate(${rot}deg)`, opacity: 0 },
          ], { duration: cfg.dur * (0.8 + Math.random() * 0.4), delay: w * 140, easing: 'cubic-bezier(.12,.8,.25,1)', fill: 'backwards' })
            .finished.then(() => s.remove());
        }
      }
    }

    /* ───── celebrations: the rarer, the louder ───── */
    const SOUND = true;                                  // soft synth chime on Rare and up
    const GLOW = [null, null, '47,111,224', '138,62,224', '242,190,60'];
    let timeScale = 1;
    const celebCss = document.createElement('style');
    celebCss.textContent = `
      .fx-flash{position:fixed;inset:0;pointer-events:none;z-index:9998;}
      .fx-show-wrap{position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:10000;}
      .fx-show-card{display:grid;justify-items:center;gap:10px;}
      .fx-show-emoji{font-size:120px;line-height:1;filter:drop-shadow(0 12px 30px rgba(0,0,0,.18));}
      .fx-show-name{font-size:22px;line-height:1;letter-spacing:.14em;
        font-family:var(--fx-strong-family,${FAMILY});
        font-weight:var(--fx-strong-weight,700);font-variation-settings:var(--fx-strong-wght,"wght" 700);
        text-transform:uppercase;color:transparent;-webkit-background-clip:text;background-clip:text;
        background-size:250% 100%;animation:fx-wave 1.4s linear infinite;}
      .fx-show-name[data-tier="3"]{background-image:linear-gradient(100deg,#8a3ee0 0%,#8a3ee0 30%,#e08bff 45%,#6a8bff 55%,#8a3ee0 70%,#8a3ee0 100%);}
      .fx-show-name[data-tier="4"]{background-image:linear-gradient(100deg,#b8860b 0%,#b8860b 30%,#ffe27a 45%,#fff6cf 50%,#ffe27a 55%,#b8860b 70%,#b8860b 100%);}
      .fx-show-odds{${font('small', '15px', '1', 420)}line-height:1;color:${C.grey};}
      .fx-rays{position:absolute;width:520px;height:520px;border-radius:50%;
        background:repeating-conic-gradient(from 0deg,rgba(var(--c),.22) 0deg 7deg,transparent 7deg 20deg);
        -webkit-mask:radial-gradient(circle,#000 20%,transparent 68%);mask:radial-gradient(circle,#000 20%,transparent 68%);
        animation:fx-spin 9s linear infinite;}
      @keyframes fx-spin{to{rotate:360deg}}
    `;
    document.head.appendChild(celebCss);

    function celebrate(tier, x, y, char) {
      if (tier < 2) return;
      chime(tier);
      if (REDUCED) return;                       // keep label, confetti and sound; skip flash, shake and slow-mo
      flash(tier, x, y);
      screenShake([0, 0, 3, 7, 12][tier]);
      if (tier >= 3) { slowmo(tier === 4 ? 1.1 : 0.6); showcase(tier, char); }
    }

    function flash(tier, x, y) {
      const f = document.createElement('div');
      f.className = 'fx-flash';
      const r = [0, 0, 55, 80, 120][tier];
      f.style.background = `radial-gradient(circle at ${x}px ${y}px, rgba(${GLOW[tier]},.35), rgba(${GLOW[tier]},.12) ${r * 0.4}vmax, transparent ${r}vmax)`;
      document.body.appendChild(f);
      f.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }],
        { duration: [0, 0, 700, 1000, 1500][tier], easing: 'ease-out' }).finished.then(() => f.remove());
    }

    function screenShake(px) {
      const main = document.getElementById('main') || document.body.firstElementChild;
      const kf = [];
      for (let i = 0; i < 8; i++) {
        const k = px * (1 - i / 8);
        kf.push({ translate: `${(Math.random() - 0.5) * 2 * k}px ${(Math.random() - 0.5) * 2 * k}px` });
      }
      kf.push({ translate: '0 0' });
      for (const el of [main, world]) el && el.animate(kf, { duration: 420, easing: 'linear' });
    }

    let slowTween = 0;
    function slowmo(sec) {
      cancelAnimationFrame(slowTween);
      const t0 = performance.now();
      const tick = now => {
        const k = Math.min(1, (now - t0) / (sec * 1000));
        timeScale = 0.12 + 0.88 * k * k;                     // freeze-frame, then ease back to real time
        if (k < 1) slowTween = requestAnimationFrame(tick); else timeScale = 1;
      };
      slowTween = requestAnimationFrame(tick);
    }

    function showcase(tier, char) {
      const wrap = document.createElement('div');
      wrap.className = 'fx-show-wrap';
      wrap.innerHTML = `
        ${tier === 4 ? `\x3Cdiv class="fx-rays" style="--c:${GLOW[4]}">\x3C/div>` : ''}
        \x3Cdiv class="fx-show-card">
          \x3Cdiv class="fx-show-emoji">${char}\x3C/div>
          \x3Cdiv class="fx-show-name" data-tier="${tier}">${TIERS[tier].name}\x3C/div>
          \x3Cdiv class="fx-show-odds">${pct(odds()[tier])} chance\x3C/div>
        \x3C/div>`;
      document.body.appendChild(wrap);
      const base = tier === 4 ? 1900 : 1200, EXTRA = 1000;       // pop-in/out keep their pace; the pause grows by 1s
      const hold = base + EXTRA, o = t => (t * base) / hold, h = t => (t * base + EXTRA) / hold;
      const card = wrap.querySelector('.fx-show-card');
      card.animate([
        { scale: 0.2, opacity: 0, rotate: '-12deg' },
        { scale: 1.12, opacity: 1, rotate: '4deg', offset: o(0.18) },
        { scale: 1, opacity: 1, rotate: '0deg', offset: o(0.3) },
        { scale: 1, opacity: 1, offset: h(0.82) },
        { scale: 0.6, opacity: 0, translate: '0 -30px' },
      ], { duration: hold, easing: 'cubic-bezier(.3,1.3,.5,1)' }).finished.then(() => wrap.remove());
      const rays = wrap.querySelector('.fx-rays');
      // the rays leave with the card: same moment, same curve (they used to start earlier on ease-out and outlast it)
      if (rays) rays.animate([{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, offset: o(0.25) }, { opacity: 1, offset: h(0.82) }, { opacity: 0, scale: 1.2 }],
        { duration: hold, easing: 'cubic-bezier(.3,1.3,.5,1)' });
    }

    let audio = null;
    /* Christmas mode's music: Jingle Bells (James Lord Pierpont, 1857, public domain), played here as a soft music box
       with a quiet bass, looping while it snows and sound is on (Dec 6, 2026, at Arthur's request) */
    const N = { C3: 130.8, D3: 146.8, F3: 174.6, G3: 196, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784 };
    const JB_LINE = [['E5',1],['E5',1],['E5',2],['E5',1],['E5',1],['E5',2],['E5',1],['G5',1],['C5',1.5],['D5',.5],['E5',4]];
    const JB_TUNE = [...JB_LINE,
      ['F5',1],['F5',1],['F5',1.5],['F5',.5],['F5',1],['E5',1],['E5',1],['E5',.5],['E5',.5],['E5',1],['D5',1],['D5',1],['E5',1],['D5',2],['G5',2],
      ...JB_LINE,
      ['F5',1],['F5',1],['F5',1.5],['F5',.5],['F5',1],['E5',1],['E5',1],['E5',.5],['E5',.5],['G5',1],['G5',1],['F5',1],['D5',1],['C5',4],
      [null, 4]];                                          // a bar's rest before it starts again
    const JB_BASS = 'C3 C3 C3 C3 F3 C3 D3 G3 C3 C3 C3 C3 F3 C3 G3 C3 -'.split(' ');   // one note a bar
    const BEAT = 0.28;
    let music = null;
    function tone(out, f, at, dur, type, vol) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(vol, at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g).connect(out);
      o.start(at); o.stop(at + dur + 0.05);
    }
    function startMusic() {
      if (music) return;
      try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return; }
      if (audio.state === 'suspended') audio.resume();
      const out = audio.createGain();
      out.gain.setValueAtTime(0, audio.currentTime);
      out.gain.linearRampToValueAtTime(1, audio.currentTime + 1.5);
      out.connect(audio.destination);
      const m = music = { out, i: 0, bar: 0, next: audio.currentTime + 0.4, barAt: audio.currentTime + 0.4 };
      const tick = () => {
        if (music !== m) return;
        const until = audio.currentTime + 0.8;
        while (m.next < until) {
          const [n, b] = JB_TUNE[m.i];
          if (n) { tone(out, N[n], m.next, Math.min(1.4, b * BEAT + 0.6), 'sine', 0.045); tone(out, N[n] * 2, m.next, 0.5, 'sine', 0.012); }
          m.next += b * BEAT;
          m.i = (m.i + 1) % JB_TUNE.length;
        }
        while (m.barAt < until) {
          const n = JB_BASS[m.bar];
          if (N[n]) tone(out, N[n], m.barAt, 4 * BEAT, 'triangle', 0.035);
          m.barAt += 4 * BEAT;
          m.bar = (m.bar + 1) % JB_BASS.length;
        }
      };
      tick();
      m.timer = setInterval(tick, 150);
    }
    function stopMusic() {
      if (!music) return;
      const m = music; music = null;
      clearInterval(m.timer);
      const t = audio.currentTime;
      m.out.gain.cancelScheduledValues(t);
      m.out.gain.setValueAtTime(m.out.gain.value, t);
      m.out.gain.linearRampToValueAtTime(0, t + 0.6);
      setTimeout(() => m.out.disconnect(), 900);
    }
    const syncMusic = () => (snowing && soundOn && !document.hidden) ? startMusic() : stopMusic();
    document.addEventListener('visibilitychange', () => syncMusic());
    let lastChime = 0, lastChimeTier = 0;
    let soundOn = SOUND && !saved.muted;
    function chime(tier) {
      if (!soundOn) return;
      const now = performance.now();
      if (now - lastChime < 350 && tier <= lastChimeTier) return;   // no pile-ups of sound
      lastChime = now; lastChimeTier = tier;
      try {
        audio = audio || new (window.AudioContext || window.webkitAudioContext)();
        const notes = [[], [], [659, 784, 988], [523, 659, 784, 1047], [523, 659, 784, 1047, 1319, 1568]][tier];
        const t = audio.currentTime + 0.01;
        notes.forEach((f, i) => {
          const o = audio.createOscillator(), g = audio.createGain();
          o.type = 'sine';
          o.frequency.value = f;
          const at = t + i * (tier === 4 ? 0.07 : 0.09);
          g.gain.setValueAtTime(0, at);
          g.gain.linearRampToValueAtTime(0.07, at + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, at + 0.6 + tier * 0.1);
          o.connect(g).connect(audio.destination);
          o.start(at);
          o.stop(at + 0.8 + tier * 0.1);
        });
      } catch (_) {}
    }

    function announce(tier, x, y, char) {
      if (tier < 1 || !labelEl) return;                        // Uncommon and up
      if (x != null) { burst(char, tier, x, y); celebrate(tier, x, y, char); }
      const t = TIERS[tier];
      labelEl.textContent = t.name;                           // just the tier, no chance (Dec 10, 2026, at Arthur's request)
      labelEl.dataset.tier = tier;
      labelEl.classList.add('fx-show');                       // stays until a drop after its 2 seconds (retireLabel)
      labelShown();
      fitBeside(labelEl.parentElement);
    }
    // a label stays at least 2 seconds, however fast the next drops come (Auto-drop, quick clicks); a newer label replaces
    // it at once. After that it goes with the next drop, as before.
    const LABEL_MIN = 2000;
    let labelAt = -Infinity, labelTimer = 0;
    const labelShown = () => { clearTimeout(labelTimer); labelTimer = 0; labelAt = performance.now(); };
    const hideLabel = () => { clearTimeout(labelTimer); labelTimer = 0; if (labelEl) labelEl.classList.remove('fx-show'); };
    const retireLabel = () => {
      const left = labelAt + LABEL_MIN - performance.now();
      if (left <= 0) hideLabel();
      else if (!labelTimer) labelTimer = setTimeout(hideLabel, left);
    };

    /* points counter — appears on the first drop */
    const POINTS = [1, 5, 25, 100, 1000];
    // 999 → 999, 1000 → 1k, 1150 → 1.1k, 25400 → 25.4k, 1.2M … (rounded down so it never overstates)
    const short = n => {
      const unit = n >= 1e9 ? [1e9, 'B'] : n >= 1e6 ? [1e6, 'M'] : n >= 1e3 ? [1e3, 'k'] : null;
      if (!unit) return String(n);
      const v = Math.floor(n / unit[0] * 10) / 10;
      return (v >= 100 ? Math.floor(v) : v) + unit[1];
    };
    // the balance in full (4,912 coins), shortened only from a million (1.2M), on every breakpoint
    // (Arthur, Dec 6, 2026: "for desktop and tablet, let's show the full number of coins. Only shorten for mil", then
    // "try for mobile too"). On a phone six digits overflow ("987,657 coins" ran 7px off a 375px screen), so wherever the
    // full number doesn't fit its row it falls back to the short one (987.6k); paintBalance checks
    const balance = n => n < 1e6 ? n.toLocaleString('en-GB') : short(n);
    function paintBalance(n) {
      const full = balance(n);
      if (numEl.textContent !== full) numEl.textContent = full;
      const row = scoreEl.parentElement;
      if (n < 1e3 || n >= 1e6 || !row || !scoreEl.offsetWidth) return;
      // layout widths, not getBoundingClientRect: a drop scales the number up for a moment, which would read as too wide
      const cs = getComputedStyle(row), room = row.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
      if (scoreEl.offsetWidth > room + 2) numEl.textContent = short(n);   // 2px: the last letter's edge
    }
    const TIER_INK = ['#b08a00', '#2f9e5b', '#2f6fe0', '#8a3ee0', '#c98a12'];
    let scoreEl = null, numEl = null, ptsEl = null, score = Math.max(0, saved.coins | 0), shown = score, tween = 0;
    let saveTimer = 0;
    function save() {                                          // batched, so auto-drops don't write every second
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveNow, 400);
    }
    function saveNow() {
      clearTimeout(saveTimer);
      try { localStorage.setItem(SAVE_KEY, JSON.stringify({ coins: score, auto: game.auto, luck: game.luck, muted: !soundOn })); } catch (e) {}
    }
    addEventListener('pagehide', saveNow);
    const coinWord = n => n === 1 ? 'coin' : 'coins';   // "1 coin", "2 coins"
    function mountScore(row) {
      scoreEl = document.createElement('div');
      scoreEl.className = 'fx-score';
      scoreEl.innerHTML = `\x3Cspan class="fx-num">${balance(score)}\x3C/span>\x3Cspan class="fx-pts">${coinWord(score)}\x3C/span>`;
      numEl = scoreEl.querySelector('.fx-num');
      ptsEl = scoreEl.querySelector('.fx-pts');
      if (row) row.appendChild(scoreEl);
    }
    function countTo(to, dur) {
      const from = shown, t0 = performance.now();
      cancelAnimationFrame(tween);
      const tick = now => {
        const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
        shown = Math.round(from + (to - from) * e);
        paintBalance(shown); ptsEl.textContent = coinWord(shown);
        if (k < 1) tween = requestAnimationFrame(tick);
      };
      tween = requestAnimationFrame(tick);
    }
    addEventListener('resize', () => { if (numEl) paintBalance(shown); });   // full or short, by breakpoint
    let started = false;
    let playing = false;
    let welcomed = false;
    function award(tier) {
      if (!scoreEl) return;
      if (!started) {
        started = true; scoreEl.classList.add('fx-show');
        if (returning && !welcomed && tier < 1 && labelEl) {       // first drop of a return visit
          welcomed = true;
          delete labelEl.dataset.tier;
          labelEl.textContent = 'Welcome back';
          labelEl.classList.add('fx-show');
          labelShown();
          fitBeside(labelEl.parentElement);
        }
      }
      if (!playing) openShop();
      addCoins(POINTS[tier], tier);
    }
    function addCoins(gain, tier) {
      if (!scoreEl || !gain) return;
      score += gain;
      countTo(score, Math.min(900, 350 + tier * 150));
      updateShop();
      save();

      // bump — bigger for rarer
      const big = !!boxEl && scoreEl.parentElement === boxEl;   // at title size the bump is gentler, the number is already loud
      const amp = (big ? [1.04, 1.08, 1.12, 1.18, 1.25] : [1.18, 1.3, 1.45, 1.6, 1.9])[tier];
      numEl.animate([{ scale: 1 }, { scale: amp, offset: 0.3 }, { scale: 1 }],
        { duration: 450 + tier * 120, easing: 'cubic-bezier(.3,1.6,.5,1)' });
      if (tier >= 1) numEl.animate([{ color: TIER_INK[tier] }, { color: TIER_INK[tier], offset: 0.6 }, { color: getComputedStyle(scoreEl).color }],
        { duration: 900 + tier * 300 });
      if (tier >= 3) scoreEl.animate([{ rotate: '0deg' }, { rotate: '-6deg' }, { rotate: '5deg' }, { rotate: '-3deg' }, { rotate: '0deg' }],
        { duration: 500 });
    }

    /* ───── shop: power-ups that appear under the avatar after the first drop ───── */
    const MAX_LVL = 10;
    const UPGRADES = {
      auto: {
        name: 'Auto-drop',
        cost: lvl => Math.round(40 * 2.2 ** lvl),
        every: lvl => 2 * 0.88 ** (lvl - 1),                          // seconds between drops (12% faster per level)
        // what you have now, no levels (Dec 6, 2026, Arthur's wording): "Every 1.8 seconds"; "Off" until bought
        info: lvl => {
          if (!lvl) return 'Off';
          const sec = +UPGRADES.auto.every(lvl).toFixed(1);
          return `Every ${sec} ${sec === 1 ? 'second' : 'seconds'}`;
        },
      },
      luck: {
        name: 'Luck',
        cost: lvl => Math.round(60 * 2.4 ** lvl),
        info: () => `Chance of legendary ${pct(odds()[TIERS.length - 1])}`,   // the current chance, Luck included
      },
    };
    let shopEl = null, shopRow = null;
    // Framer sometimes wraps the avatar in a display:contents layer — find the real column and the avatar's slot in it
    // Since Nov 27, 2026 Home's photo (EmojiAvatar) sits in the Navigation bar and the header holds only the Large Title.
    // Then the game plays in the header's big-title block instead (the "stage"): the title folds away and the shop opens
    // in its place, with no anchor beside it. An avatar inside a Header Content keeps the old behaviour.
    const HERO = ':is([data-framer-name="Hero"],[data-framer-name="Header Content"])';
    function slotOf(av) {
      if (!av.closest('[data-framer-name="Navigation"]') && av.closest(HERO)) {
        let anchor = av, col = av.parentElement;
        while (col && col.parentElement && getComputedStyle(col).display === 'contents') { anchor = col; col = col.parentElement; }
        return { col, anchor };
      }
      const stage = [...document.querySelectorAll('[data-framer-name="Header"] [data-framer-name="Header Content"]')]
        .find(e => e.offsetWidth > 0 && !e.closest('[data-framer-name="Navigation"]'));
      return { col: stage || av.parentElement, anchor: null };
    }
    const putShop = (col, anchor) => { if (anchor) anchor.after(shopEl); else col.appendChild(shopEl); };
    const inNav = av => !!av.closest('[data-framer-name="Navigation"]');
    const scoreHome = (av, col) => inNav(av) ? null : col;   // in the nav layout the balance lives in the box, only while playing
    let boxEl = null, actionsEl = null;
    const boxLabel = document.createElement('span');          // one label for every breakpoint's photo, in the box
    boxLabel.className = 'fx-rarity';
    const setMute = on => { soundOn = on; paintMute(); saveNow(); if (on) chime(2); syncMusic(); };
    // the sound button's icons: Instance Kit's volume-max (sound on) and volume-x (muted), its exported Untitled UI SVGs
    // as they are (16px grid, 1.5 stroke), drawn in the button's text colour (Dec 6, 2026; it used to say Mute / Unmute)
    const svgOf = d => `\x3Csvg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">\x3Cpath d="${d}" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>\x3C/svg>`;
    const ICON_SOUND = svgOf('M13.1653 3.33337C14.1102 4.64686 14.6667 6.25846 14.6667 8.00003C14.6667 9.74161 14.1102 11.3532 13.1653 12.6667M10.4969 5.33337C11.0241 6.08925 11.3333 7.00853 11.3333 8.00003C11.3333 8.99153 11.0241 9.91081 10.4969 10.6667M6.42288 2.91049L4.31242 5.02095C4.19712 5.13625 4.13947 5.1939 4.07219 5.23513C4.01254 5.27168 3.94751 5.29861 3.87949 5.31495C3.80276 5.33337 3.72123 5.33337 3.55817 5.33337H2.4C2.02663 5.33337 1.83995 5.33337 1.69734 5.40603C1.5719 5.46994 1.46991 5.57193 1.40599 5.69737C1.33333 5.83998 1.33333 6.02666 1.33333 6.40003V9.60003C1.33333 9.9734 1.33333 10.1601 1.40599 10.3027C1.46991 10.4281 1.5719 10.5301 1.69734 10.594C1.83995 10.6667 2.02663 10.6667 2.4 10.6667H3.55817C3.72123 10.6667 3.80276 10.6667 3.87949 10.6851C3.94751 10.7015 4.01254 10.7284 4.07219 10.7649C4.13947 10.8062 4.19712 10.8638 4.31242 10.9791L6.42287 13.0896C6.70846 13.3752 6.85125 13.518 6.97385 13.5276C7.08022 13.536 7.18417 13.4929 7.25347 13.4118C7.33333 13.3183 7.33333 13.1163 7.33333 12.7125V3.28761C7.33333 2.88374 7.33333 2.6818 7.25347 2.58829C7.18417 2.50715 7.08022 2.46409 6.97385 2.47246C6.85125 2.48211 6.70846 2.62491 6.42288 2.91049Z');
    const ICON_MUTED = svgOf('M14.6667 6.00003L10.6667 10M10.6667 6.00003L14.6667 10M6.42288 2.91049L4.31242 5.02095C4.19712 5.13625 4.13947 5.1939 4.07219 5.23513C4.01254 5.27168 3.94751 5.29861 3.87949 5.31495C3.80276 5.33337 3.72123 5.33337 3.55817 5.33337H2.4C2.02663 5.33337 1.83995 5.33337 1.69734 5.40603C1.5719 5.46994 1.46991 5.57193 1.40599 5.69737C1.33333 5.83998 1.33333 6.02666 1.33333 6.40003V9.60003C1.33333 9.9734 1.33333 10.1601 1.40599 10.3027C1.46991 10.4281 1.5719 10.5301 1.69734 10.594C1.83995 10.6667 2.02663 10.6667 2.4 10.6667H3.55817C3.72123 10.6667 3.80276 10.6667 3.87949 10.6851C3.94751 10.7015 4.01254 10.7284 4.07219 10.7649C4.13947 10.8062 4.19712 10.8638 4.31242 10.9791L6.42287 13.0896C6.70846 13.3752 6.85125 13.518 6.97385 13.5276C7.08022 13.536 7.18417 13.4929 7.25347 13.4118C7.33333 13.3183 7.33333 13.1163 7.33333 12.7125V3.28761C7.33333 2.88374 7.33333 2.6818 7.25347 2.58829C7.18417 2.50715 7.08022 2.46409 6.97385 2.47246C6.85125 2.48211 6.70846 2.62491 6.42288 2.91049Z');
    // the mode button: Instance Kit's snowflake-01 switches to Christmas mode, face-smile back to the faces
    const ICON_XMAS = svgOf('M12.0414 5.66665L3.95849 10.3333M12.0414 5.66665L12.7734 2.9346M12.0414 5.66665L14.7734 6.3987M3.95849 10.3333L1.22644 9.60126M3.95849 10.3333L3.22644 13.0654M12.0413 10.3332L3.95844 5.66655M12.0413 10.3332L14.7735 9.60118M12.0413 10.3332L12.7735 13.0653M3.95844 5.66655L3.22654 2.93467M3.95844 5.66655L1.22654 6.39877M7.99994 3.33331L7.99994 12.6666M7.99994 3.33331L5.99994 1.33331M7.99994 3.33331L9.99994 1.33331M7.99994 12.6666L5.99994 14.6666M7.99994 12.6666L9.99994 14.6666');
    const ICON_CLASSIC = svgOf('M5.33334 9.33337C5.33334 9.33337 6.33334 10.6667 8.00001 10.6667C9.66668 10.6667 10.6667 9.33337 10.6667 9.33337M10 6.00004H10.0067M6.00001 6.00004H6.00668M14.6667 8.00004C14.6667 11.6819 11.6819 14.6667 8.00001 14.6667C4.31811 14.6667 1.33334 11.6819 1.33334 8.00004C1.33334 4.31814 4.31811 1.33337 8.00001 1.33337C11.6819 1.33337 14.6667 4.31814 14.6667 8.00004ZM10.3333 6.00004C10.3333 6.18414 10.1841 6.33337 10 6.33337C9.81591 6.33337 9.66668 6.18414 9.66668 6.00004C9.66668 5.81595 9.81591 5.66671 10 5.66671C10.1841 5.66671 10.3333 5.81595 10.3333 6.00004ZM6.33334 6.00004C6.33334 6.18414 6.1841 6.33337 6.00001 6.33337C5.81591 6.33337 5.66668 6.18414 5.66668 6.00004C5.66668 5.81595 5.81591 5.66671 6.00001 5.66671C6.1841 5.66671 6.33334 5.81595 6.33334 6.00004Z');
    function paintMode() {
      const b = actionsEl && actionsEl.querySelector('.fx-act-mode');
      if (!b) return;
      const x = mode === 'xmas';
      b.innerHTML = x ? ICON_CLASSIC : ICON_XMAS;
      b.title = x ? 'Back to faces' : 'Christmas mode';
      b.setAttribute('aria-label', b.title);
    }
    function setMode(m) {
      mode = m; usePools(); paintMode(); saveNow();
      // every photo offers the new set at once: any tier while playing, a Common before a game
      document.querySelectorAll('.fx-av').forEach(a => a.__fx && a.__fx.setFace(playing ? roll() : fromTier(0)));
      if (playing && faceEl) own(faceEl.animate([{ scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' }));
      if (playing && mode === 'xmas') { startSnow(); setTimeout(() => { if (playing && mode === 'xmas') flyBy(); }, 500); } else stopSnow();
      if (soundOn) chime(1);
    }
    function paintMute() {
      document.querySelectorAll('.fx-mute').forEach(m => { m.textContent = soundOn ? 'Mute' : 'Unmute'; });
      if (!actionsEl) return;
      const m = actionsEl.querySelector('.fx-act-mute');   // left of Back, so Back never moves
      m.innerHTML = soundOn ? ICON_SOUND : ICON_MUTED;
      m.setAttribute('aria-label', soundOn ? 'Mute' : 'Unmute');
      m.title = soundOn ? 'Mute' : 'Unmute';
    }
    function mountActions(av) {
      const surf = av.closest('[data-framer-name="Surface"]') || av.closest('[data-framer-name="Navigation"]');
      if (!surf) return;
      if (!actionsEl) {
        actionsEl = document.createElement('div');
        actionsEl.className = 'fx-actions';
        actionsEl.innerHTML = '\x3Cbutton class="fx-buy fx-act-mode" type="button">\x3C/button>\x3Cbutton class="fx-buy fx-act-mute" type="button">\x3C/button>\x3Cbutton class="fx-buy fx-act-back" type="button">Home\x3C/button>';
        actionsEl.querySelector('.fx-act-back').addEventListener('click', closeGame);
        actionsEl.querySelector('.fx-act-mute').addEventListener('click', () => setMute(!soundOn));
        actionsEl.querySelector('.fx-act-mode').addEventListener('click', () => setMode(mode === 'xmas' ? 'classic' : 'xmas'));
      }
      if (actionsEl.parentElement !== surf) surf.appendChild(actionsEl);
      paintMute(); paintMode();
      const s = surf.getBoundingClientRect(), a = av.getBoundingClientRect();
      actionsEl.style.right = (a.left - s.left - surf.clientLeft) + 'px';   // the photo's own inset, mirrored
      actionsEl.style.top = (a.top - s.top - surf.clientTop) + 'px';
    }
    // the box is as tall as the header text it replaces (so the page below doesn't move), or taller if it needs to be
    function sizeBox(row, intro) {
      // from the title's bottom to the intro's first line (Home); /lab and /about have no intro, so Home's distances
      boxEl.style.display = 'none';                     // measured as the header was, without the box pushing the bio down
      const lines = [...row.querySelectorAll('p,h1,h2,h3')].filter(e => e.offsetHeight && !e.closest('.fx-box'));
      // the big title, or since Dec 10, 2026 (no big title) the header's first line, the name
      const title = lines.find(e => parseFloat(getComputedStyle(e).fontSize) >= 28) || (compactHead ? lines[0] : null);
      boxEl.classList.toggle('fx-compact', compactHead);
      if (compactHead) { if (boxLabel.parentElement !== scoreEl) numEl.after(boxLabel); }   // on the balance's line
      else if (boxLabel.parentElement !== boxEl) scoreEl.after(boxLabel);
      const t = title && title.getBoundingClientRect();
      const bio = bioOf(row), bioLine = bio && bio.querySelector('p');   // since Dec 6, 2026 the bio is its own section under the header
      const below = t ? [...lines, bioLine].filter(Boolean).map(e => e.getBoundingClientRect().top - t.bottom).filter(d => d > 0) : [];
      const pt = parseFloat(getComputedStyle(row).paddingTop) || 0;
      const top = t ? Math.max(0, t.top - row.getBoundingClientRect().top - pt) : 0;
      // the space under the boosts matches the bio's: from its last line to the line under its section (32px on
      // Desktop); 32px where there's no bio (Dec 6, 2026, at Arthur's request)
      const bioLast = bio && [...bio.querySelectorAll('p')].filter(p => p.offsetHeight).pop();
      const below0 = bioLast ? bio.getBoundingClientRect().bottom - bioLast.getBoundingClientRect().bottom : 32;
      boxEl.style.display = '';
      const tablet = matchMedia('(min-width:810px) and (max-width:1199.98px)').matches;
      // compact: the label sits right under the balance, as the role under the name; 32px above the boosts on Phone
      boxEl.style.setProperty('--fx-box-gap', (compactHead ? 32 : below.length ? Math.min(...below) : tablet ? 48 : 32) + 'px');
      // the balance stands where the big title stood: the box starts as far below the header's top as the title did
      boxEl.style.setProperty('--fx-box-top', top + 'px');
      boxEl.style.setProperty('--fx-box-bottom', '0px');
      const sec = row.closest('[data-framer-name="Header"]') || row;
      const under = sec.getBoundingClientRect().bottom - boxEl.getBoundingClientRect().bottom;   // the header's own padding below the box
      boxEl.style.setProperty('--fx-box-bottom', Math.max(0, Math.round(below0 - under)) + 'px');
      boxEl.style.height = 'auto';
      const natural = boxEl.offsetHeight;
      const shownIntro = intro.filter(c => getComputedStyle(c).position !== 'absolute' && c.offsetHeight);
      const g = parseFloat(getComputedStyle(row).rowGap) || 0;
      const h = shownIntro.reduce((t, c) => t + c.offsetHeight, 0) + g * Math.max(0, shownIntro.length - 1);
      boxEl.style.height = natural >= h ? 'auto' : h + 'px';   // auto: room for Auto-drop's progress line when it appears
    }
    function mountBox(row) {
      if (!boxEl) { boxEl = document.createElement('div'); boxEl.className = 'fx-box'; }
      boxEl.append(scoreEl, boxLabel, shopEl);
      row.appendChild(boxEl);
      scoreEl.removeAttribute('style');
    }
    let boxTimer = 0;
    function refitBox() {
      const av = visibleAvatar();
      if (!playing || !boxEl || !av) return;
      const { col: row, anchor } = slotOf(av);
      if (anchor) return;
      if (boxEl.parentElement !== row) { document.querySelectorAll('.fx-play').forEach(c => c.classList.remove('fx-play')); mountBox(row); }
      unfreeze();                                       // its width from before the resize would wrap it differently
      row.classList.remove('fx-play');                  // the hidden text is shown for the measuring only
      const bio = document.querySelector('.fx-bio-off');
      if (bio) bio.classList.remove('fx-bio-off');
      syncFramerStyles();
      sizeBox(row, introOf(row, null));
      row.classList.add('fx-play');
      if (bio) bio.classList.add('fx-bio-off');
      mountActions(av);
      fitBeside(av);
    }
    // and once more when the resize has settled: Framer swaps text sizes a moment after the width changes
    addEventListener('resize', () => { clearTimeout(boxTimer); boxTimer = setTimeout(() => { refitBox(); boxTimer = setTimeout(refitBox, 300); }, 60); });
    // the rarity label sits after the balance, so it needs the balance's width
    // and whether the balance and the label fit before the next thing in the nav
    function fitBeside(av) {
      if (!av || !av.classList.contains('fx-av') || !inNav(av)) return;
      const a = av.getBoundingClientRect();
      if (!a.width) return;
      const surf = av.closest('[data-framer-name="Surface"]') || av.parentElement;
      let next = Infinity;
      for (const el of surf.querySelectorAll('*')) {
        if (el === av || av.contains(el) || el.contains(av) || !el.offsetWidth) continue;
        if (playing ? !el.closest('.fx-actions') : el.closest('.fx-actions')) continue;   // in the game only Back and Mute are there
        const r = el.getBoundingClientRect();
        if (r.left >= a.right && r.top < a.bottom && r.bottom > a.top) next = Math.min(next, r.left);
      }
      const room = Math.min(next, innerWidth) - a.right - 12 - 8;   // 12 before the balance, 8 clear of the next item
      const sc = av.querySelector(':scope > .fx-score'), lab = av.querySelector(':scope > .fx-rarity');
      // the balance first: just the number if "10 coins" doesn't fit (phones; the shop's prices say "coins")
      av.classList.remove('fx-terse');
      if (sc && sc.offsetWidth > room) av.classList.add('fx-terse');
      const sw = sc ? sc.offsetWidth : 0;
      av.style.setProperty('--fx-score-w', sw + 'px');   // the label sits after it (also after Framer swaps the photo)
      const lw = lab && lab.textContent ? (av.classList.remove('fx-nolabel'), lab.scrollWidth) : 0;
      const tight = lw > 0 && sw + 12 + lw > room;
      av.classList.toggle('fx-swap', tight && lw <= room);
      av.classList.toggle('fx-nolabel', tight && lw > room);
    }
    const scoreSize = typeof ResizeObserver === 'function' && new ResizeObserver(es => es.forEach(e => {
      const av = e.target.parentElement;
      if (av && av.classList.contains('fx-av')) { av.style.setProperty('--fx-score-w', e.target.offsetWidth + 'px'); fitBeside(av); }
    }));
    addEventListener('resize', () => document.querySelectorAll('.fx-av').forEach(fitBeside));
    function mountShop(row, avatar) {
      shopRow = row;
      if (!shopEl) {
        shopEl = document.createElement('div');
        shopEl.className = 'fx-shop';
        shopEl.innerHTML = Object.entries(UPGRADES).map(([k, u]) => `
          \x3Cdiv class="fx-up" data-k="${k}">
            \x3Cdiv class="fx-up-txt">\x3Cdiv class="fx-up-name">${u.name}\x3Cspan class="fx-up-lvl">\x3C/span>\x3C/div>\x3Cdiv class="fx-up-info">\x3C/div>\x3C/div>
            \x3Cbutton class="fx-buy" type="button">\x3Cspan class="fx-buy-cost">\x3C/span> coins\x3C/button>
            ${k === 'auto' ? '\x3Ci class="fx-up-bar">\x3C/i>' : ''}
          \x3C/div>`).join('') + '\x3Cdiv class="fx-shop-foot">\x3Cbutton class="fx-back" type="button">Home\x3C/button>\x3Cbutton class="fx-back fx-mute" type="button">Mute\x3C/button>\x3C/div>';
        shopEl.querySelectorAll('.fx-up').forEach(r => r.querySelector('.fx-buy').addEventListener('click', () => buy(r.dataset.k, r)));
        shopEl.querySelector('.fx-back:not(.fx-mute)').addEventListener('click', closeGame);
        const mute = shopEl.querySelector('.fx-mute');
        mute.addEventListener('click', () => setMute(!soundOn));
        mute.textContent = soundOn ? 'Mute' : 'Unmute';
      }
      if (playing && !shopEl.isConnected) { const s = slotOf(avatar); if (s.anchor) putShop(s.col, s.anchor); else { mountBox(s.col); sizeBox(s.col, introOf(s.col, null)); mountActions(avatar); } s.col.classList.add('fx-play'); }  // Framer re-rendered the row
    }
    let avatarEl = null;
    /* layout swaps: fade out → heights swap in one motion → fade in (no jumps, no down-then-up) */
    const SWAP = 420, FADE = 180, EASE = 'cubic-bezier(.45,0,.2,1)';
    const gapOf = el => parseFloat(getComputedStyle(el.parentElement).rowGap) || 0;
    // only ever cancel our own animations — Framer runs its own appear animations on these elements
    const mine = new WeakSet();
    const own = a => {
      mine.add(a);
      // browsers auto-discard older finished animations that ours override — keep Framer's so they come back when ours end
      a.effect && a.effect.target && a.effect.target.getAnimations().forEach(x => !mine.has(x) && x.persist && x.persist());
      return a;
    };
    // the padding folds too: the intro's 32px on Tablet and Phone stayed open to the end, then snapped shut (Dec 1, 2026)
    const padOf = el => { const c = getComputedStyle(el); return { paddingTop: c.paddingTop, paddingBottom: c.paddingBottom }; };
    const NOPAD = { paddingTop: '0px', paddingBottom: '0px' };
    function shrink(el, delay) {
      const h = el.offsetHeight, g = gapOf(el), m = parseFloat(el.style.marginTop) || 0;   // m: a row gap held as a margin (holdGaps)
      // clip only while the height closes, not during the fade before it (delay): clipping from the click cut off the
      // Work · Lab · About switch's ring, its top and bottom lines, for the whole fade (Nov 16, 2026)
      return own(el.animate([{ height: h + 'px', marginTop: m + 'px', overflow: 'hidden', ...padOf(el) }, { height: '0px', marginTop: -g + 'px', overflow: 'hidden', ...NOPAD }],
        { duration: SWAP, delay, easing: EASE, fill: 'forwards' })).finished;
    }
    function grow(el, delay) {
      const h = el.offsetHeight, g = gapOf(el), m = parseFloat(el.style.marginTop) || 0;
      el.style.overflow = 'hidden';
      return own(el.animate([{ height: '0px', marginTop: -g + 'px', ...NOPAD }, { height: h + 'px', marginTop: m + 'px', ...padOf(el) }],
        { duration: SWAP, delay, easing: EASE, fill: 'backwards' })).finished.then(() => { el.style.overflow = ''; });
    }
    const fadeOut = (el, delay = 0) => own(el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, delay, easing: 'ease-in', fill: 'forwards' }));
    const fadeIn = (el, delay = 0) => own(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay, easing: 'ease-out', fill: 'backwards' }));
    const settle = el => { el.getAnimations().forEach(a => mine.has(a) && a.cancel()); el.style.overflow = ''; };
    const footerOf = () => {
      const hero = avatarEl && avatarEl.closest(':is([data-framer-name="Hero"],[data-framer-name="Header Content"])');
      return hero && [...hero.querySelectorAll(':is([data-framer-name="Footer"],[data-framer-name="Links"])')].find(f => f.offsetHeight > 0);
    };
    // Framer renders one Hero per breakpoint — always work with the avatar that is actually on screen
    const visibleAvatar = () => [...document.querySelectorAll('.fx-av')].find(a => a.offsetWidth > 0) || avatarEl;
    // Since Dec 6, 2026 Home's bio is no longer in the header: it's its own section right under it (an "Overview" with no
    // images or buttons). It folds away with the header text while playing and comes back on closing.
    const bioOf = row => {
      const h = row && row.closest('[data-framer-name="Header"]'), n = h && h.nextElementSibling;
      return n && n.dataset.framerName === 'Overview' && n.offsetHeight && !n.querySelector('img,video,[data-framer-name="Button"]') ? n : null;
    };
    let bioEl = null;
    const introOf = (row, anchor) => [...row.children].filter(c => c !== anchor && c !== shopEl && c !== boxEl && !c.classList.contains('fx-score'));

    // the play column is three grid columns wide (.fx-wide); the intro keeps the width it had, so its text never reflows
    let frozen = [];
    const freeze = els => { frozen = els; els.forEach(el => { el.style.maxWidth = el.offsetWidth + 'px'; }); };
    const unfreeze = () => { frozen.forEach(el => { el.style.maxWidth = ''; }); frozen = []; };
    let narrowTimer = 0;
    // The stage (the header's title block, Nov 27, 2026). The shop opens where the title was and the header grows
    // downward to fit it. (Until Nov 28 the space above the title shrank to make room, which moved everything up by
    // over 100px and back again on closing: it read as a jump.)
    // its width: three of six 16px-gapped columns across the stage on computers, 360px below 600px (phones). The old
    // rule only ran where the balance sat, so once the balance moved to the nav (d5398ea) the shop fell back to 360px.
    function stageWidth(row) {
      const cs = getComputedStyle(row);
      const w = row.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      row.style.setProperty('--fx-play-max', (w < 600 ? 360 : ((w - 5 * 16) / 6) * 3 + 2 * 16) + 'px');
    }
    // The header is a grid with a 228px row gap. The game's box is a new row in it, so adding the box used to open that
    // gap at once and drop the page by about 200px before anything animated (Dec 6, 2026, after Home's bio left the
    // header). While playing the grid has no row gap; the rows that sat below a gap (/lab's and /about's title) hold it
    // as a top margin instead, so nothing moves when it switches. On closing, the gap comes back once the box is gone.
    function holdGaps(row, intro) {
      if (row.classList.contains('fx-stage')) return;
      const g = parseFloat(getComputedStyle(row).rowGap) || 0;
      const shown = intro.filter(c => c.offsetHeight);
      const first = Math.min(...shown.map(c => c.getBoundingClientRect().top));
      if (g) shown.forEach(c => { if (c.getBoundingClientRect().top > first + 1) { c.style.marginTop = g + 'px'; c.dataset.fxGap = ''; } });
      row.classList.add('fx-stage');
    }
    function releaseGaps() {
      document.querySelectorAll('[data-fx-gap]').forEach(c => { c.style.marginTop = ''; delete c.dataset.fxGap; });
      document.querySelectorAll('.fx-stage').forEach(resetStage);
    }
    function liftStage(row) { row.classList.add('fx-stage'); stageWidth(row); }
    addEventListener('resize', () => document.querySelectorAll('.fx-stage').forEach(stageWidth));
    function dropStage(row) { resetStage(row); }
    function resetStage(row) { row.classList.remove('fx-stage'); }
    function openShop() {
      avatarEl = visibleAvatar();
      if (!shopEl || !avatarEl) return;
      playing = true;
      clearTimeout(narrowTimer);
      const { col: row, anchor } = slotOf(avatarEl);
      const intro = introOf(row, anchor), foot = footerOf();
      bioEl = anchor ? null : bioOf(row);
      if (!document.body.classList.contains('fx-wide')) freeze(intro);
      document.body.classList.add('fx-game', 'fx-playing', 'fx-wide');
      // 1) intro + footer links fade out
      [...intro, foot].filter(Boolean).forEach(el => fadeOut(el));
      // the bio section fades its contents, not itself: it carries the page's background, and with the sticky footer
      // (Dec 6, 2026) fading the whole section let the footer show through it for a moment on phones
      if (bioEl) [...bioEl.children].forEach(c => fadeOut(c));
      // 2) intro and footer close while the shop opens — one continuous height change
      if (anchor) {
        putShop(row, anchor);
        if (scoreEl && scoreEl.parentElement !== row) row.appendChild(scoreEl);   // found before the header was drawn
      } else { holdGaps(row, intro); mountBox(row); mountActions(avatarEl); }
      fitBeside(avatarEl);
      const panel = anchor ? shopEl : boxEl;
      settle(shopEl); settle(panel);                    // clear anything left from a previous close
      updateShop();
      if (numEl) paintBalance(shown);                   // full or short, now that the box is in place
      if (!anchor) sizeBox(row, intro);
      if (!anchor) liftStage(row, intro);
      if (game.auto) startAuto();                       // saved auto-drop picks up again
      if (mode === 'xmas') {                            // back in a game still in Christmas mode: Santa flies again too
        startSnow();
        setTimeout(() => { if (playing && mode === 'xmas') flyBy(); }, 900);
      }
      intro.forEach(c => shrink(c, FADE).then(() => { if (playing) row.classList.add('fx-play'); settle(c); }));
      if (foot) shrink(foot, FADE).then(() => { if (playing) document.body.classList.add('fx-game-full'); settle(foot); });
      if (bioEl) { const b = bioEl; shrink(b, FADE).then(() => { if (playing) b.classList.add('fx-bio-off'); settle(b); [...b.children].forEach(settle); }); }
      grow(panel, FADE);
      // 3) shop content fades in as it lands
      [...(anchor ? [] : [scoreEl, boxLabel]), ...shopEl.querySelectorAll('.fx-up, .fx-shop-foot')].forEach((r, i) => r.animate(
        [{ opacity: 0, translate: '0 8px' }, r === boxLabel && !r.classList.contains('fx-show') ? { opacity: 0 } : { opacity: 1, translate: '0 0' }],
        { duration: 380, delay: FADE + SWAP - 160 + i * 70, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    }
    // leave the game: fold it away, clear the pile, stop auto-drop, bring the intro back (coins and levels are kept)
    function closeGame() {
      if (!playing || !shopEl) return;
      playing = false;
      started = false;
      document.body.classList.remove('fx-playing');
      hideLabel();
      stopSnow();
      clearTimeout(autoTimer);
      saveNow();
      scoreEl.classList.remove('fx-show');
      if (held) release();
      // the pile is drawn back into the avatar it came from, wherever the layout puts it (it used to shrink with the CSS
      // `scale`, which also scales the translate in `transform`, so everything slid to the top-left corner, Nov 17, 2026)
      const home = visibleAvatar().getBoundingClientRect(), hx = home.left + home.width / 2, hy = home.top + home.height / 2;
      for (const b of bodies.splice(0)) {
        const to = `translate(${(hx - b.d / 2).toFixed(1)}px, ${(hy - b.d / 2).toFixed(1)}px) rotate(${(b.a + 180).toFixed(1)}deg) scale(0.2)`;
        b.el.animate([{ transform: b.tf, opacity: 1 }, { opacity: 1, offset: 0.75 }, { transform: to, opacity: 0 }],
          { duration: 450, delay: Math.random() * 250, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).finished.then(() => b.el.remove());
      }
      world.querySelectorAll('.fx-body').forEach(el => el.isConnected && !el.getAnimations().length && el.remove());   // any stragglers
      avatarEl.classList.remove('fx-av-on');
      document.querySelectorAll('.fx-av').forEach(a => a.__fx && a.__fx.setFace(fromTier(0)));   // next game starts with a Common too

      avatarEl = visibleAvatar();
      const { col: row, anchor } = slotOf(avatarEl);
      const panel = anchor ? shopEl : boxEl;
      // 1) shop content fades out, and only then does the column go back to two grid columns
      fadeOut(panel);
      clearTimeout(narrowTimer);
      narrowTimer = setTimeout(() => { if (!playing) document.body.classList.remove('fx-wide'); }, FADE);
      // 2) shop closes while the intro and footer links reopen (still invisible)
      document.querySelectorAll('.fx-play').forEach(c => c.classList.remove('fx-play'));   // every breakpoint's copy
      document.body.classList.remove('fx-game-full');
      const intro = introOf(row, anchor), foot = footerOf();
      document.querySelectorAll('.fx-bio-off').forEach(b => b.classList.remove('fx-bio-off'));
      const bio = bioEl && bioEl.isConnected ? bioEl : null;
      if (bio) { intro.push(bio); [...bio.children].forEach(settle); }   // reopens with the header text
      bioEl = null;
      // reset while still in the page; the row gap returns in the same frame the box leaves (see holdGaps)
      shrink(panel, FADE).then(() => { if (!playing) { settle(panel); panel.remove(); if (!anchor) releaseGaps(); } });
      [...intro, foot].filter(Boolean).forEach((el, i) => {
        grow(el, FADE);
        // 3) then fade back in
        const d = FADE + SWAP - 120 + i * 60;   // the bio fades its contents back in (see openShop)
        Promise.all((el === bio ? [...el.children] : [el]).map(c => fadeIn(c, d).finished)).then(() => {
          if (el === foot) document.body.classList.remove('fx-game');
          if (!playing && i === 0) unfreeze();            // back at two columns: its own width again
        });
      });
      if (!foot) document.body.classList.remove('fx-game');
    }
    // moved to another page (Framer swaps pages without reloading): stop at once, no animation — coins and levels are kept,
    // and the homepage shows its intro again on the way back
    function leaveGame() {
      if (!playing && !bodies.length) return;
      playing = false;
      started = false;
      clearTimeout(autoTimer);
      saveNow();
      if (held) release();
      hideLabel();
      for (const b of bodies.splice(0)) b.el.remove();
      stopSnow(true);
      world.querySelectorAll('.fx-body').forEach(el => el.remove());
      if (scoreEl) scoreEl.classList.remove('fx-show');
      if (shopEl) { settle(shopEl); shopEl.remove(); }
      if (boxEl) { settle(boxEl); boxEl.remove(); }
      if (actionsEl) actionsEl.remove();
      document.querySelectorAll('.fx-play').forEach(c => c.classList.remove('fx-play'));
      releaseGaps();
      document.querySelectorAll('.fx-bio-off').forEach(b => { settle(b); [...b.children].forEach(settle); b.classList.remove('fx-bio-off'); });
      bioEl = null;
      clearTimeout(narrowTimer);
      unfreeze();
      document.body.classList.remove('fx-game', 'fx-playing', 'fx-game-full', 'fx-wide');
    }
    function updateShop() {
      if (!shopEl) return;
      shopEl.querySelectorAll('.fx-up').forEach(r => {
        const k = r.dataset.k, u = UPGRADES[k], lvl = game[k], cost = u.cost(lvl);
        r.querySelector('.fx-up-lvl').textContent = '';   // no levels shown (Dec 6, 2026)
        r.classList.toggle('fx-has-bar', k === 'auto' && lvl > 0);   // the line filling up to the next auto-drop
        r.querySelector('.fx-up-info').textContent = u.info(lvl);
        const maxed = lvl >= MAX_LVL, btn = r.querySelector('.fx-buy');
        btn.innerHTML = maxed ? 'Max' : `\x3Cspan class="fx-buy-cost">${short(cost)}\x3C/span> coins`;
        btn.classList.toggle('fx-max', maxed);
        btn.disabled = maxed;
        btn.classList.toggle('fx-cant', !maxed && score < cost);
      });
    }
    function buy(k, row) {
      if (game[k] >= MAX_LVL) return;
      const cost = UPGRADES[k].cost(game[k]);
      const btn = row.querySelector('.fx-buy');
      if (score < cost) {
        btn.animate([{ translate: '0 0' }, { translate: '-4px 0' }, { translate: '4px 0' }, { translate: '-2px 0' }, { translate: '0 0' }], { duration: 300 });
        return;
      }
      score -= cost;
      countTo(score, 500);
      game[k]++;
      if (k === 'auto') startAuto();
      updateShop();
      saveNow();
      btn.animate([{ scale: 1 }, { scale: 1.15, offset: 0.35 }, { scale: 1 }], { duration: 450, easing: 'cubic-bezier(.3,1.6,.5,1)' });
      row.querySelector('.fx-up-info').animate([{ opacity: .3 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' });   // the new value
    }

    /* auto-drop loop */
    let autoTimer = 0;
    function startAuto() {
      clearTimeout(autoTimer);
      const ms = UPGRADES.auto.every(game.auto) * 1000;
      const bar = shopEl && shopEl.querySelector('.fx-up-bar');
      if (bar) bar.animate([{ clipPath: 'inset(0 100% 0 0 round 2px)' }, { clipPath: 'inset(0 0% 0 0 round 2px)' }], { duration: ms, easing: 'linear' });
      autoTimer = setTimeout(() => {
        if (!document.hidden && playing) drop(null, true);
        startAuto();
      }, ms);
    }

    /* one drop from the avatar — by hand (with a pointer event) or by the auto-dropper */
    let faceEl = null, setFaceFn = null;
    function drop(e, auto) {
      if (auto) { const v = visibleAvatar(); if (v && v.__fx) ({ av: avatarEl, face: faceEl, setFace: setFaceFn, label: labelEl } = v.__fx); }
      if (!avatarEl || !faceEl) return;
      retireLabel();                                           // the label refers to a recent drop: 2 seconds at least
      const r = avatarEl.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const b = spawn(faceEl.textContent, cx, cy, e || undefined);
      if (e && TOUCH) avatarEl.classList.add('fx-av-on');     // phones have no hover: keep the next emoji visible
      if (auto) {
        b.auto = true;
        b.vx = (Math.random() - 0.3) * 500;
        b.vy = -350 - Math.random() * 250;
        avatarEl.animate([{ scale: 1 }, { scale: 0.85, offset: 0.3 }, { scale: 1 }], { duration: 350, easing: 'cubic-bezier(.3,1.6,.5,1)' });
      }
      announce(b.tier, cx, cy, b.char);
      award(b.tier);
      setFaceFn(roll(faceEl.textContent));
      if (playing) own(faceEl.animate([{ scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1 }],
        { duration: 380, delay: 90, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'backwards' }));
    }

    /* tidy-up: auto-dropped Commons fade to dust after 20s */
    setInterval(() => {
      const now = performance.now();
      let n = 0;
      for (const b of [...bodies]) {
        if (n >= 3) break;
        if (b.auto && b.tier === 0 && !b.held && now - b.born > 20000) { dissolve(b); n++; }
      }
    }, 1000);

    /* avatar */
    const seen = new WeakSet();
    const onHome = () => /^\/(lab\/?|about\/?)?$/.test(location.pathname) || location.pathname === '';   // the game lives on the homepage only
    const scan = () => onHome() && document.querySelectorAll(':is([data-framer-name="Hero"],[data-framer-name="Header Content"],[data-framer-name="Navigation"]) img').forEach(img => {
      const r = img.getBoundingClientRect();
      if (!r.width || r.width > 48) return;
      // the avatar box: the outermost ancestor that is still the photo's size (works for components and plain Image layers)
      let av = img.parentElement;
      for (let n = img.parentElement; n && n !== document.body; n = n.parentElement) {
        const q = n.getBoundingClientRect();
        if (Math.abs(q.width - r.width) <= 2 && Math.abs(q.height - r.height) <= 2) av = n; else break;
      }
      if (!av || seen.has(av)) return;
      // one game per photo: never set up an avatar inside (or around) one that is already set up
      if (img.__fx || av.closest('.fx-av') || av.querySelector('.fx-av')) return;
      img.__fx = true;
      if (getComputedStyle(av).position === 'static') av.style.position = 'relative';
      seen.add(av);
      av.classList.add('fx-av');
      const face = document.createElement('span');
      face.className = 'fx-av-emoji';
      av.appendChild(face);
      const label = inNav(av) ? boxLabel : document.createElement('span');
      if (label !== boxLabel) { label.className = 'fx-rarity'; av.appendChild(label); }
      labelEl = label;
      const { col } = slotOf(av);
      if (!scoreEl) { mountScore(scoreHome(av, col)); if (scoreSize) scoreSize.observe(scoreEl); }
      else if (!inNav(av) && !scoreEl.isConnected) col.appendChild(scoreEl);   // Framer re-rendered the row or swapped the photo
      requestAnimationFrame(() => fitBeside(av));
      const setFace = char => {
        face.textContent = char;
      };
      setFace(fromTier(0));                              // before a game starts the avatar only offers Commons
      avatarEl = av; faceEl = face; setFaceFn = setFace;
      mountShop(col, av);
      av.addEventListener('pointerenter', () => { if (!playing) setFace(fromTier(0, face.textContent)); av.classList.add('fx-av-on'); });
      av.addEventListener('pointerleave', () => av.classList.remove('fx-av-on'));
      av.__fx = { av, face, setFace, label };
      syncFramerStyles();   // the homepage's header is on screen now, also after arriving from another page
      av.addEventListener('pointerdown', e => { avatarEl = av; faceEl = face; setFaceFn = setFace; labelEl = label; drop(e, false); });
    });
    scan();
    new MutationObserver(() => { scan(); if (!onHome()) leaveGame(); }).observe(document.body, { childList: true, subtree: true });
    addEventListener('popstate', () => { if (!onHome()) leaveGame(); });

    /* physics */
    let raf = 0, last = 0, still = 0;
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };

    function step(dt) {
      const now = performance.now();
      for (const b of bodies) {
        if (b.held) {
          const t = Math.max(0, now - b.heldAt - GROW_DELAY) / GROW_TIME;
          const ease = 1 - (1 - Math.min(1, t)) ** 2;
          b.d = b.startD + (Math.max(MAX, b.startD) - b.startD) * ease;
          b.vx = (ptr.x - b.x) / dt * 0.5; b.vy = (ptr.y - b.y) / dt * 0.5;
          b.x = ptr.x; b.y = ptr.y;
          continue;
        }
        b.vy += GRAVITY * dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
        const r = b.d / 2;
        const floor = H - pileAt(b.x);
        if (b.y + r > floor) { b.y = floor - r; b.vy = Math.abs(b.vy) > 60 ? -b.vy * BOUNCE : 0; b.vx *= 0.985; }
        if (b.y - r < 0 && b.vy < 0) { b.y = r; b.vy *= -BOUNCE; }
        if (b.x - r < 0) { b.x = r; b.vx = Math.abs(b.vx) * BOUNCE; }
        if (b.x + r > W) { b.x = W - r; b.vx = -Math.abs(b.vx) * BOUNCE; }
      }
      // circle collisions
      for (let i = 0; i < bodies.length; i++) {
        const A = bodies[i];
        for (let j = i + 1; j < bodies.length; j++) {
          const B = bodies[j];
          const dx = B.x - A.x, dy = B.y - A.y;
          const min = (A.d + B.d) / 2 * 0.92;          // slight overlap reads as softer emoji edges
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min) continue;
          let d = Math.sqrt(d2), nx, ny;
          if (d < 0.01) { const a = Math.random() * Math.PI * 2; nx = Math.cos(a); ny = Math.sin(a); d = 0; }
          else { nx = dx / d; ny = dy / d; }
          const over = min - d;
          const ma = A.held ? Infinity : A.d * A.d, mb = B.held ? Infinity : B.d * B.d;
          const wa = A.held ? 0 : (B.held ? 1 : mb / (ma + mb));
          const wb = B.held ? 0 : (A.held ? 1 : ma / (ma + mb));
          A.x -= nx * over * wa; A.y -= ny * over * wa;
          B.x += nx * over * wb; B.y += ny * over * wb;
          // an emoji landing almost dead on top of another rolls off to one side instead of balancing there, so the
          // first few don't build a tower under the photo (Arthur, Dec 6, 2026: "first emojis stack one on another")
          if (Math.abs(nx) < 0.35) {
            const top = ny > 0 ? A : B, under = top === A ? B : A;
            if (!top.held) {
              const side = Math.abs(top.x - under.x) > 0.5 ? Math.sign(top.x - under.x) : (Math.random() < 0.5 ? -1 : 1);
              top.vx += side * 900 * dt;
            }
          }
          const rel = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
          if (rel < 0) {
            const imp = -(1 + BOUNCE) * rel;
            if (!A.held) { A.vx -= nx * imp * wa; A.vy -= ny * imp * wa; }
            if (!B.held) { B.vx += nx * imp * wb; B.vy += ny * imp * wb; }
          }
        }
      }
    }

    function loop(now) {
      const frame = Math.min(0.033, (now - last) / 1000) * timeScale;
      last = now;
      const SUB = 4;
      for (let s = 0; s < SUB; s++) step(frame / SUB);
      let moving = false;
      for (const b of bodies) {
        if (!b.held) b.a += (b.vx * frame) / (b.d / 2) * 57.3 * 0.6;   // roll
        if (b.held || Math.abs(b.vx) > 2 || Math.abs(b.vy) > 2) moving = true;
        if (b.sz !== b.d) {                                   // size only changes while held — skip the layout work otherwise
          b.sz = b.d;
          b.el.style.width = b.el.style.height = b.d + 'px';
          b.el.style.fontSize = b.d * 0.86 + 'px';
        }
        const tf = `translate(${(b.x - b.d / 2).toFixed(1)}px, ${(b.y - b.d / 2).toFixed(1)}px) rotate(${b.a.toFixed(1)}deg)`;
        if (b.tf !== tf) { b.tf = tf; b.el.style.transform = tf; }   // resting emojis aren't touched at all
      }
      if (moving) dispatchEvent(new Event('fx-emoji-tick'));   // lets the DotGridRepel component react
      still = moving ? 0 : still + 1;
      raf = still < 45 ? requestAnimationFrame(loop) : 0;
    }
    addEventListener('resize', wake);
  }

  const start = () => emojiDrop();
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
})();
