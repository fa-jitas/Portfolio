/* ══ SPA REDIRECT (restores deep-link path after the GitHub Pages 404 fallback) ══ */
(function () {
  try {
    const r = sessionStorage.getItem('spa-redirect');
    if (r) {
      sessionStorage.removeItem('spa-redirect');
      if (r !== location.pathname + location.search + location.hash) {
        history.replaceState(null, '', r);
      }
    }
  } catch (e) {}
})();

/* ══ TIMESTAMP ══ */
const tsEl = document.getElementById('chat-timestamp');
function updateTimestamp() {
  if (!tsEl) return;
  const now = new Date();
  tsEl.textContent = 'Today ' + now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
updateTimestamp();
setInterval(updateTimestamp, 1000);

/* ══ LIGHTBOX ══ */
function openLightbox(src, alt, isVideo) {
  const lb = document.getElementById('cs-lightbox');
  const img = document.getElementById('cs-lightbox-img');
  const video = document.getElementById('cs-lightbox-video');
  if (!lb || !img) return;
  if (isVideo && video) {
    img.hidden = true;
    img.removeAttribute('src');
    video.hidden = false;
    video.src = src;
    video.setAttribute('aria-label', alt || '');
    video.currentTime = 0;
    video.play().catch(() => {});
  } else {
    if (video) { video.hidden = true; video.pause(); video.removeAttribute('src'); }
    img.hidden = false;
    img.src = src;
    img.alt = alt || '';
  }
  lb.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  const lb = document.getElementById('cs-lightbox');
  if (!lb) return;
  const video = document.getElementById('cs-lightbox-video');
  if (video) { video.pause(); video.hidden = true; video.removeAttribute('src'); }
  lb.classList.remove('open');
  document.body.style.overflow = '';
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const rules = document.getElementById('cs-rules-modal');
  if (rules && rules.classList.contains('open')) { closeRules(); return; }
  const pv = document.getElementById('cs-preview-modal');
  if (pv && pv.classList.contains('open')) { closePreview(); return; }
  closeLightbox(); closeCase();
});

/* ══ CASE PREVIEW MODAL ══ */
let previewIndex = -1, previewPage = 0;
function renderPreview() {
  const p = cases[previewIndex];
  const body = document.getElementById('cs-preview-body');
  const v = p.preview;
  const pages = v.pages || [v];
  const pg = pages[previewPage];
  body.innerHTML = `
    <div class="cs-pv-text">
      <div class="cs-pv-main">
      <h3 class="cs-pv-title">${p.title}</h3>
      <p class="cs-pv-sub">${v.role} · ${(String(v.date).match(/\b20\d{2}\b/) || [v.date])[0]}</p>
      <p class="cs-pv-did">${pg.did}</p>
      <h4 class="eyebrow cs-pv-label">Impact</h4>
      <p class="cs-pv-impact">${pg.impact}</p>
      <h4 class="eyebrow cs-pv-label">Keywords</h4>
      <p class="cs-pv-impact">${pg.keywords.join(' · ')}</p>
      </div>
      <button type="button" class="cs-pv-more" onclick="openCaseFromPreview()">See more →</button>
    </div>
    <div class="cs-pv-img${pages.length > 1 ? '' : ' no-tabs'}"><img src="${pg.img}" alt="${p.title} ${pg.tab || ''} prototype">
      ${pages.length > 1 ? `<div class="cs-pv-tabs" role="tablist">${pages.map((x, n) => `<button type="button" role="tab" aria-selected="${n === previewPage}" class="cs-pv-tab${n === previewPage ? ' active' : ''}" onclick="gotoPreviewPage(${n})">${x.tab}</button>`).join('')}</div>` : ''}
    </div>`;
}
function gotoPreviewPage(n) {
  previewPage = n;
  renderPreview();
}
function openPreview(i) {
  const p = cases[i];
  const modal = document.getElementById('cs-preview-modal');
  if (!p || !p.preview || !modal) { openCase(i); return; }
  previewIndex = i;
  previewPage = p.preview.defaultPage || 0;
  renderPreview();
  modal.hidden = false;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  modal.querySelector('.cs-pv-more').focus();
}
function closePreview() {
  const modal = document.getElementById('cs-preview-modal');
  if (!modal || !modal.classList.contains('open')) return;
  modal.classList.remove('open');
  modal.hidden = true;
  document.body.style.overflow = '';
}
function openCaseFromPreview() {
  const i = previewIndex;
  closePreview();
  openCase(i);
}

/* ══ RULES MODAL ══ */
let rulesPages = [], rulesPage = 0;
function boldRuleLead(s) {
  const colon = s.indexOf(': ');
  if (colon > -1) return `<strong>${s.slice(0, colon + 1)}</strong>${s.slice(colon + 1)}`;
  const m = s.match(/^(\S+\s+\S+)(\s.*)$/);
  return m ? `<strong>${m[1]}</strong>${m[2]}` : s;
}
function rulesSectionHtml(r) {
  if (r.steps) return `<h4 class="eyebrow">${r.heading}</h4><ol class="cs-rules-steps">${r.steps.map(s => `<li>${boldRuleLead(s)}</li>`).join('')}</ol>`;
  if (r.lose) return `<h4 class="eyebrow">${r.heading}</h4><div class="cs-rules-lose">${r.lose.map((s, idx) => `${idx ? '<div class="cs-rules-or"><span>or</span></div>' : ''}<p class="cs-rules-lose-line">${s}</p>`).join('')}</div>`;
  if (r.list) return `<h4 class="eyebrow">${r.heading}</h4><ul class="cs-rules-plain">${r.list.map(s => `<li>${s}</li>`).join('')}</ul>`;
  return `<h4 class="eyebrow">${r.title}</h4><p>${r.text}</p>`;
}
function renderRulesPage() {
  const body = document.getElementById('cs-rules-body');
  if (!body || !rulesPages.length) return;
  const r = rulesPages[rulesPage];
  const last = rulesPages.length - 1;
  body.innerHTML = `
    <div class="cs-rules-sec">${rulesSectionHtml(r)}</div>
    ${rulesPages.length > 1 ? `<div class="cs-rules-pager">
      <button type="button" class="cs-rules-pgbtn" ${rulesPage === 0 ? 'disabled' : ''} onclick="gotoRulesPage(${rulesPage - 1})">← Back</button>
      <span class="cs-rules-pgcount">${rulesPage + 1} / ${rulesPages.length}</span>
      <button type="button" class="cs-rules-pgbtn" ${rulesPage === last ? 'disabled' : ''} onclick="gotoRulesPage(${rulesPage + 1})">Next →</button>
    </div>` : ''}`;
  body.scrollTop = 0;
}
function gotoRulesPage(n) {
  rulesPage = Math.max(0, Math.min(rulesPages.length - 1, n));
  renderRulesPage();
}
function openRules(i) {
  const p = cases[i];
  const modal = document.getElementById('cs-rules-modal');
  const titleEl = document.querySelector('.cs-rules-title');
  if (!p || !p.rules || !modal) return;
  if (titleEl) titleEl.textContent = p.rulesTitle || 'How to Play';
  rulesPages = p.rules;
  rulesPage = 0;
  renderRulesPage();
  modal.hidden = false;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeRules() {
  const modal = document.getElementById('cs-rules-modal');
  if (modal) { modal.classList.remove('open'); modal.hidden = true; }
  const cs = document.getElementById('case-study');
  document.body.style.overflow = (cs && cs.classList.contains('open')) ? 'hidden' : '';
}
document.addEventListener('click', e => {
  const img = e.target.closest('.cs-carousel-track img');
  if (img) { e.stopPropagation(); openLightbox(img.src, img.alt); }
});

/* ══ NAV SMOOTH SCROLL ══ */
document.querySelectorAll('nav a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    const target = document.querySelector(a.getAttribute('href'));
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

/* ══ CHAT BUBBLES ══ */
const bubbles = [
  { text: 'im nicole!' },
  { text: 'before becoming a product designer, i worked in clinical research and social work.' },
  { text: 'my interest in improving healthcare through technology led me to pursue a master\'s in human-computer interaction.' },
  { text: 'when i am not at school, i am building my apps with AI or training my puppy for her trick dog title' },
];

function typeBubble(container, text, onDone) {
  const indicator = document.createElement('div');
  indicator.className = 'bubble bubble-typing';
  indicator.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
  container.appendChild(indicator);
  container.scrollTop = container.scrollHeight;
  const typingDuration = Math.min(text.length * 28, 1400);
  setTimeout(() => {
    indicator.remove();
    const bubble = document.createElement('div');
    bubble.className = 'bubble bubble-in';
    const p = document.createElement('p');
    p.innerHTML = text.replace(/\n/g, '<br>');
    bubble.appendChild(p);
    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
    if (onDone) onDone();
  }, typingDuration);
}

function startChat() {
  const container = document.getElementById('chat-bubbles');
  if (!container) return;
  // Reserve the final height up front so the window doesn't grow as messages arrive.
  function reserveHeight() {
    container.style.minHeight = '';
    const ghosts = bubbles.map(({ text }) => {
      const g = document.createElement('div');
      g.className = 'bubble';
      g.style.animation = 'none';
      g.innerHTML = `<p>${text.replace(/\n/g, '<br>')}</p>`;
      container.appendChild(g);
      return g;
    });
    appendGamePigeon(container);
    const gp = container.lastElementChild;
    container.style.minHeight = container.offsetHeight + 'px';
    ghosts.forEach(g => g.remove());
    gp.remove();
  }
  if (!container.querySelector('.bubble, .gp-bubble')) reserveHeight();
  window.addEventListener('resize', () => {
    if (!container.querySelector('.bubble, .gp-bubble')) reserveHeight();
  });
  let idx = 0;
  function next() {
    if (idx >= bubbles.length) { setTimeout(() => appendGamePigeon(container), 700); return; }
    const { text } = bubbles[idx++];
    setTimeout(() => typeBubble(container, text, next), 600);
  }
  next();
}

startChat();

/* ══ GAME PIGEON ══ */
function appendGamePigeon(container) {
  const wrap = document.createElement('div');
  wrap.className = 'gp-bubble';
  wrap.innerHTML = `
    <div class="gp-body">
      <div class="cup-stage" id="cup-stage">
        <div class="cup" id="cup0" style="left:0px" onclick="pickCup(0)">🐶<div class="ball" id="ball0">🎾</div></div>
        <div class="cup" id="cup1" style="left:76px" onclick="pickCup(1)">🐶<div class="ball" id="ball1">🎾</div></div>
        <div class="cup" id="cup2" style="left:152px" onclick="pickCup(2)">🐶<div class="ball" id="ball2">🎾</div></div>
        <div class="gp-play-wrap visible" id="gp-play-wrap">
          <button class="gp-play-circle" onclick="startOrResetGame()">
            <svg viewBox="0 0 24 24" fill="white" width="28" height="28"><path d="M8 5v14l11-7z"/></svg>
          </button>
        </div>
      </div>
      <div class="gp-status" id="gp-status"></div>
      <button class="gp-btn" id="gp-btn" onclick="startOrResetGame()" style="display:none">Play Again</button>
    </div>
    <div class="gp-header">
      <div class="gp-icon"><img src="images_hp/yeona.png" style="width:100%;height:100%;object-fit:cover;border-radius:50%;"></div>
      <div class="gp-meta">
        <div class="gp-title">FIND THE BALL!</div>
        <div class="gp-sub"></div>
      </div>
    </div>`;
  container.appendChild(wrap);
  container.scrollTop = container.scrollHeight;
}

let slots = [0,1,2], cupSlot = [0,1,2], ballCup = 0, canPick = false;
const CW = 76;

function setCupPosition(cup, slot, dur) {
  const el = document.getElementById('cup' + cup);
  if (!el) return;
  el.style.transition = dur ? `left ${dur}ms ease-in-out` : 'none';
  el.style.left = (slot * CW) + 'px';
}

function initGame() {
  ballCup = Math.floor(Math.random() * 3);
  canPick = false;
  slots = [0,1,2]; cupSlot = [0,1,2];
  const status = document.getElementById('gp-status');
  if (status) { status.textContent = 'Shuffling...'; status.className = 'gp-status'; }
  [0,1,2].forEach(c => {
    setCupPosition(c, c, 0);
    const b = document.getElementById('ball' + c); if (b) b.style.opacity = '0';
    const el = document.getElementById('cup' + c); if (el) el.style.pointerEvents = 'none';
  });
  setTimeout(() => {
    const bb = document.getElementById('ball' + ballCup);
    if (bb) bb.style.opacity = '1';
    setTimeout(() => {
      if (bb) bb.style.opacity = '0';
      setTimeout(() => doShuffle(6), 300);
    }, 900);
  }, 100);
}

function doShuffle(remaining) {
  if (remaining <= 0) {
    canPick = true;
    const status = document.getElementById('gp-status');
    if (status) status.textContent = 'Pick a puppy!';
    [0,1,2].forEach(c => { const el = document.getElementById('cup' + c); if (el) el.style.pointerEvents = 'auto'; });
    return;
  }
  const speed = Math.max(160, 420 - (6 - remaining) * 40);
  const slotA = Math.floor(Math.random() * 3);
  const slotB = (slotA + 1 + Math.floor(Math.random() * 2)) % 3;
  const cupA = slots[slotA], cupB = slots[slotB];
  setCupPosition(cupA, slotB, speed); setCupPosition(cupB, slotA, speed);
  slots[slotA] = cupB; slots[slotB] = cupA;
  cupSlot[cupA] = slotB; cupSlot[cupB] = slotA;
  setTimeout(() => doShuffle(remaining - 1), speed + 80);
}

function pickCup(cup) {
  if (!canPick) return;
  canPick = false;
  [0,1,2].forEach(c => { const el = document.getElementById('cup' + c); if (el) el.style.pointerEvents = 'none'; });
  const bb = document.getElementById('ball' + ballCup); if (bb) bb.style.opacity = '1';
  const status = document.getElementById('gp-status');
  const playWrap = document.getElementById('gp-play-wrap');
  if (status) { status.textContent = cup === ballCup ? '🎉 Yay, you found it!' : '🙈 Oops, try again!'; status.className = 'gp-status ' + (cup === ballCup ? 'win' : 'lose'); }
  if (playWrap) playWrap.classList.add('visible');
}

function startOrResetGame() {
  const playWrap = document.getElementById('gp-play-wrap');
  if (playWrap) playWrap.classList.remove('visible');
  initGame();
}

/* ══ CASE DATA ══ */
const cases = [
  {
    emoji: '👓', bg: '#EEF2F6',
    heroImg: 'images_fl/hero.png',
    slug: 'foodlens',
    label: 'Product Design · UX Research · 2026',
    title: 'FoodLens',
    role: ['Founder', 'UX / Product Designer', 'Agentic Front-End Developer'],
    team: ['1 Developer'],
    timeline: 'June 2026 – ongoing',
    preview: {
      company: 'FoodLens (founder-led)',
      defaultPage: 1, // open on the Ray-Ban Meta tab
      role: 'Founder · UX / Product Designer',
      date: 'June 2026 – Present',
      pages: [
        {
          tab: 'Phone',
          did: 'Led the end-to-end design of FoodLens, a hands-free allergen scanner for Meta smart glasses that flags ingredients the user avoids, even for products missing from barcode databases.',
          impact: 'Gave shoppers an instant answer for products missing from barcode databases by adding an ingredient-label scan, replacing competitors’ multi-day upload-and-wait flow.',
          keywords: ['Error recovery & fallback design', 'Discoverability', 'Competitive usability testing', 'Label scanning & translation', 'Mobile UX'],
          img: 'images_fl/finalsolution1.gif',
        },
        {
          tab: 'Ray-Ban Meta',
          did: 'Led the end-to-end design of FoodLens, a hands-free allergen scanner for Meta smart glasses that flags ingredients the user avoids, even for products missing from barcode databases.',
          impact: 'Replaced up to a minute of failed auto-scans with a single capture by turning the phone into the glasses’ shutter and using AI to identify products from low-res frames.',
          keywords: ['Cross-device UX (glasses ↔ phone)', 'Hardware & SDK constraints', 'AI-assisted identification', 'Audio feedback', 'Design–dev collaboration'],
          img: 'images_fl/hero.png',
        },
      ],
    },
    tools: ['Figma', 'Figma MCP', 'Claude Code', 'Claude Design', 'GitHub', 'VS Code', 'TestFlight'],
    overview: 'FoodLens is a hands-free food scanner for smart glasses, built for people who check ingredients while shopping before they buy it. When the smart glasses are not connected, the feature falls back to the phone. This case study covers the phone experience, and the moment scanners fail most often, which is when a product isn\'t in the database.',
    experiences: {
      phoneIntro: 'The research, ideation, and final designs below cover the phone fallback experience: what people see when the smart glasses aren\'t connected.',
      glassesIntro: 'The research, ideation, final designs, and outcomes below cover the smart glasses experience: capturing a photo through the glasses\' camera and using AI to identify the product, since the SDK exposes no true photo API or barcode reader.',
      glassesResearch: {
        subhead: 'Two rounds of testing revealed the glasses\' real bottleneck wasn\'t allergen detection: it was capture quality.',
        body: 'The camera doesn\'t take photos; it pulls frames from a low-latency video stream tuned for bandwidth over sharpness, and there\'s no higher-resolution capture API exposed to third-party developers. That, combined with no scan-in-progress feedback and awkward left-lens positioning, meant most scans took multiple tries before one succeeded.',
        insights: [
          { q: 'No feedback during scanning', a: 'Debug logs showed repeated attempts, sometimes for a full minute, before one succeeded.' },
          { q: 'No true photo API', a: 'capturePhoto() grabs a frame from the same stream used for continuous scanning, capped well below the glasses\' own 12MP camera.' },
          { q: 'Positioning was awkward', a: 'Products had to sit near the left lens, uncomfortable for right-handed users.' },
        ],
        visual: { src: 'images_fl/research2.png', alt: 'Findings from smart glasses capture-quality testing.', caption: 'Low-res: what the glasses\' camera actually sees' },
      },
      glassesIdeation: {
        subhead: 'Two problems needed solving at once: how to trigger a capture, and how to get a usable identification from a capped-quality image.',
        body: 'Auto-scan seemed like the more "hands-free" answer on paper, but testing showed it had no way to signal when a scan was happening, and often needed a full minute of repeated attempts before succeeding. With no still-photo API and no access to the glasses\' physical shutter button, I needed another way to trigger a reliable capture, and a way to still get an accurate read from a lower-quality frame once I had one.',
        steps: [
          {
            title: 'Auto-scan',
            body: 'Continuously scan for a barcode or label in the background, no manual trigger needed.',
            imgs: [{ src: 'images_fl/ideation3.png', alt: 'Sketch of the auto-scan concept, continuously scanning in the background with no manual trigger.' }],
            tradeoffs: [
              { type: 'pro', text: 'True to the hands-free promise of the product' },
              { type: 'con', text: 'No feedback on when scanning is happening, and repeated failed attempts before a scan succeeds' },
            ],
          },
          {
            title: 'Phone as manual trigger + AI identification',
            body: 'Use the phone as a deliberate photo trigger, then pass that frame to Claude to identify the product and check ingredients, instead of relying on barcode-database lookup.',
            imgs: [{ src: 'images_fl/ideation4.png', alt: 'Sketch of the phone-as-trigger concept, capturing a photo on demand and sending it to Claude for identification.' }],
            tradeoffs: [
              { type: 'pro', text: 'Gives the user control over exactly when a photo is taken, avoiding the ambiguous "is it scanning right now" problem' },
              { type: 'con', text: 'Adds a manual step, which is a small step away from fully hands-free, but recovers accuracy that the capped image quality would otherwise have lost' },
            ],
          },
        ],
      },
      glassesFinal: {
        subhead: 'The phone becomes the shutter the glasses don\'t have.',
        body: 'Pressing the capture button in the app takes a photo through the glasses\' camera. That frame is sent to Claude, which identifies the product and checks its ingredients against what the user is avoiding, surfacing a warning if there\'s a match. Rather than trying to force a barcode read out of a capped-quality video frame, the app leans on AI identification to recover the accuracy the hardware and SDK couldn\'t provide directly.',
        imgs: [
          { src: 'images_fl/finalsolution3.gif', alt: 'Phone screen showing the capture button that triggers a photo through the glasses\' camera.', caption: 'Glasses play audio notifying user if product contains allergy ingredient', frame: true },
          { src: 'images_fl/finalsolution4.gif', alt: 'Result screen showing the identified product and an allergy warning if there\'s a match.', small: true },
        ],
      },
      glassesOutcomes: {
        subhead: 'Working around what the SDK won\'t let you touch.',
        body: 'I started this expecting auto-scan to be the obvious hands-free solution, until testing showed it offered no feedback and often took a full minute of repeated attempts to succeed. The real constraint wasn\'t the scanning logic: it was that the SDK only exposes a low-quality video frame, not a true photo, and gives no access to the glasses\' own shutter button. Once I stopped trying to force a better scan out of a capped pipeline and instead let Claude interpret whatever frame I could get, the accuracy problem mostly disappeared.',
        takeaways: [
          { title: 'What I\'d change', body: 'Reconsider the manual trigger. A deliberate button press works, but it\'s a step away from the fully hands-free promise. Worth testing whether users mind it, or whether it undermines the core pitch.' },
          { title: 'What\'s still open', body: 'No access to the physical shutter button on the glasses, since Meta\'s developer SDK doesn\'t expose an API for it.' },
          { title: 'What\'s next', body: 'Exploring whether a mapped button on a paired iPhone, or an Apple Watch, could serve as a more natural capture trigger than reaching for the phone itself.' },
        ],
      },
      phoneOutcomes: {
        subhead: 'Designing for the moment it doesn\'t work.',
        body: 'I started out assuming barcode scanning would be enough until I tested on multiple products and hit barcodes that weren\'t in the database, or didn\'t exist at all. What I took from the experience was to design for the failure, so that users always get an answer instead of having to wait for one.',
        takeaways: [
          { title: 'What I\'d change', body: 'Test the label placement. I need to check whether visible button gets noticed.' },
          { title: 'What\'s still open', body: 'The label path doesn\'t show a product image. I need to research how to pull one when there\'s no barcode.' },
          { title: 'What\'s next', body: 'Exploring how AI can read the whole package instead of a barcode or label.' },
        ],
      },
    },
    subheads: {
      intro: 'A smart-glasses food scanner for allergies, sensitivities, and dietary restrictions.',
      problem: 'A food scanner is only as good as its database.',
      research: 'In a competitor\'s app, the shopper left without knowing if the food was safe.',
      ideation: 'The label scan has to be findable without making people look for it.',
      solution: 'The label scan coexists with the barcode scanner, before anything fails.',
    },
    hmw: 'How might we give someone an answer about an unrecognized product while they\'re still standing in the aisle?',
    problem: 'Food scanners depend on barcode databases that don\'t have every product. Store brands, imported goods, and anything new to the shelf are the most likely to be missing in the database. When a barcode scan does fail, most apps ask shoppers to photograph the product and wait days for a response. Meanwhile, the shopper has to decide whether to verify the ingredients themselves or wait on days for an answer.',
    research: 'During a competitive usability study, I observed people using Fig, a food scanner app, to check an unrecognized product, then ran the same task on my own build. The first session, I watched them use the barcode scanner feature without intervening. The second, I asked them to complete the upload prompt, to see what happens after someone gives Fig what it asks for. Alongside the session I went through Fig\'s own documentation and app-store reviews to understand how the missing-product flow is meant to work. ',
    insights: [
      { q: 'Barcode scanning only works on products it already knows', a: 'It failed on imported products in the session, as it does on store brands and anything new to the database.' },
      { q: 'The upload prompt was abandoned on the first attempt', a: 'When the app asked the participant tophotograph the product for Fig\'s database, the participant backed out without completing it, and only tried again when prompted.' },
      { q: 'Completing the upload returned nothing', a: 'The app went back to the camera screen which had no confirmation, no timeline, no explanation of what the photo would be used for. Participant had no idea whether it had worked.' },
      { q: 'A new way to find the information went unnoticed', a: 'Fig can check a product by brand name through manual search. Nothing on the miss screen pointed to that feature, and the participant didn\'t know it existed.' },
    ],
    researchVisual: [
      { src: 'images_fl/Foodlens_Research.png', alt: 'A comparative journey map of the observed session, tracking each step and emotional low as the shopper scanned an unrecognized product in Fig and in my build.' },
      { src: 'images_fl/fig_prompt.PNG', small: true, alt: 'Fig\'s screen asking the user to photograph the unrecognized product to help build its database, with no result shown in return.' },
    ],
    process: 'From the two participants who scanned products Fig didn\'t recognize: one backed out of the upload prompt and the other completed it and was returned to the camera with no confirmation. Neither knew Fig\'s manual search existed. Instead of relying on the database, I noticed that every package already has an ingredient label, so instead of waiting on a database, the app can read that label and flag ingredients based on the users profile. <span class="cs-highlight">So, should the fallback appear only when a scan fails, or keep it available from the start?</span>',
    steps: [
      {
        title: 'Offer it on failure',
        body: 'The fallback appears in the miss modal, at the moment when a user needs it',
        imgs: [{ src: 'images_fl/ideation1.png', alt: 'Wireframes of the barcode-first flow, where the ingredient-label option only appears after a scan fails.' }],
        tradeoffs: [
          { type: 'pro', text: 'It keeps the default path, barcode scan, simple and familiar for users' },
          { type: 'con', text: 'The user has to fail first to discover it. However, this risks losing the user.' },
        ],
      },
      {
        title: 'Keep it always available',
        body: 'Include barcode and ingredient-label scanning together, which is usable before any barcode scan attempt',
        imgs: [{ src: 'images_fl/ideation2.png', alt: 'Higher-fidelity screens of the hybrid flow, with barcode and ingredient-label scanning available side by side.' }],
        tradeoffs: [
          { type: 'pro', text: 'Users with unlabeled or unrecognized products can skip the barcode entirely' },
          { type: 'con', text: 'Risks pulling users onto the slower label scan when barcode would have worked in two seconds' },
        ],
      },
    ],
    outcome: 'Both participants stopped using Fig even though it had a search feature that would have answered their question. They didn\'t know it was there. So I put the label scan directly on the scanner screen instead of only showing it after a failed scan. The downside is that people might tap it when scanning the barcode would have been faster.',
    flowsStyle: 'flows-narrow',
    flows: [
      { title: 'Skip the barcode, read the ingredient label', body: '"Scan ingredients label instead" sits under the camera view. Tapping it photographs the ingredients label and reads it directly, with no barcode attempt needed.', img: 'images_fl/finalsolution1.gif', alt: 'The scanner screen with a "Scan ingredients label instead" button placed directly beneath the camera view.' },
      { title: 'Labels in other languages', body: 'If the label is in another language, the scan translates it, so imported products work the same as English ones.', img: 'images_fl/finalsolution2.gif', alt: 'An ingredient-label scan result for an imported product, translated into English as it is read.' },
    ],
  },
  {
    emoji: '👁️', bg: '#EEF0F9',
    heroImg: 'images_cw/heroicon.png',
    slug: 'co-op-watch',
    label: 'Interaction Design · UX Research · 2026',
    title: 'Co-op Watch',
    roleHighlight: 'Product Designer',
    role: ['Product Designer', 'UX Researcher', 'Product Management', 'Agentic Front-End Developer'],
    team: ['UI Developer', 'UI Designer', 'UX Research', 'Principal Investigator'],
    timeline: 'March 2026 – ongoing',
    preview: {
      company: 'Research lab project',
      role: 'Product Designer · UX Researcher',
      date: 'March 2026 – Present',
      did: 'Designed the interaction model for Co-op Watch, a cooperative surveillance game on a shared tabletop display, built as a research tool to study how groups discuss surveillance.',
      impact: 'Accepted as a poster at SIGGRAPH Asia 2026 and now running IRB-approved studies',
      keywords: ['Interaction design', 'Shared tabletop displays', 'Narrative & game design', 'Paper prototyping', 'Playtesting & observation', 'Research'],
      img: 'images_cw/mockup.jpg',
    },
    tools: ['Figma', 'Claude Code', 'GitHub'],
    subheads: {
      intro: 'A surveillance game played on an interactive tabletop display.',
      problem: 'Players were giving orders instead of talking or collaborating.',
      research: 'One player read the screen and everyone waited for instructions.',
      ideation: 'Ensuring players care about the discussion and not just answering it.',
      solution: 'Every game incident\'s consequences are decided by a discussion.',
      reflection: 'The narrative version hasn\'t been tested yet.',
    },
    overview: 'Co-op Watch is a cooperative game where players work together to remove surveillance devices spreading across their city before the community\'s trust collapses. It runs on a shared single-touch table, which means all four players see the same information at the same time, but only one can touch the screen at a time. The game was built as both a game and a research tool, to study how people talk about surveillance when they have to make decisions about it together.',
    hmw: 'How might we design game moments that require players to discuss with each other rather than just delivering instructions to each other?',
    problem: 'Co-op Watch is designed to spark discourse on surveillance through shared decision-making, but if players default to <span class="cs-highlight">delivering instructions</span> to each other, it loses its <span class="cs-highlight">conversational value</span>. In a cooperative game the fastest way to win is for one person to figure out the best move and tell everyone else what to do. In early playtests, players coordinated moves efficiently and never discussed the topic at all.',
    research: 'We started with a literature review on shared tabletop displays, cooperative game design, and surveillance as a discussion topic. Then we ran peer playtests with 2–4 players and took observation notes on how they communicated. Afterward we went back to the literature to check what we\'d seen, which made us explore using embedded narrative to facilitate discussion and collaboration.',
    insights: [
      { q: 'One player became the leader', a: 'A single player ended up telling everyone where to move, explaining the mechanics, and answering questions. Prior research on single-touch shared displays reports the same pattern regardless of the task, so the input model may be causing this as much as the game is.' },
      { q: 'Other players stopped making their own decisions', a: 'Players asked the leader what to do, and asked whether they were allowed to make certain moves.' },
      { q: 'Leading was tiring', a: 'The leading player showed visible fatigue but kept doing it.' },
      { q: 'The core mechanic gave players nothing to talk about', a: 'Removing devices was a placement decision, not a judgment call. Players said the game felt long and repetitive.' },
    ],
    researchVisual: { src: 'images_cw/Research.png', alt: 'Playtest observation notes grouped into themes about how one player took over and the others deferred to them.' },
    process: 'The second literature review allowed us to explore embedded narrative which means conveying information through the story of the game. Instead of verbally asking questions regarding surveillance while they are playing, we thought of ways we can include narrative elements in the game. We prototyped two ways to prompt discussion and tested both using paper prototyping.',
    steps: [
      {
        title: 'Direct Questions',
        body: 'Ask players a direct surveillance-related question each round. They engaged at first, but over time answered blindly just to get it out of the way.',
        imgs: [{ src: 'images_cw/ideation1.png', alt: 'Sketch of the direct-questions approach, where a surveillance question is posed to players each round.' }],
        tradeoffs: [
          { type: 'pro', text: 'Fast to prototype and easy for players to understand' },
          { type: 'con', text: 'Players engaged at first, then answered blindly to move the game along' },
        ],
      },
      {
        title: 'Narrative Events',
        body: 'Reframe the questions as narrative events tied to the game\'s surveillance incidents, so the discussion comes out of what\'s happening in the game.',
        imgs: [{ src: 'images_cw/ideation2.png', alt: 'Sketch of the narrative-events approach, where discussion prompts are tied to the game\'s surveillance incidents.' }],
        tradeoffs: [
          { type: 'pro', text: 'Discussion came from the game rather than interrupting the game flow' },
          { type: 'con', text: 'More design work to write events for every incident event' },
        ],
      },
    ],
    outcome: 'Once all players finish their turn, a surveillance incident comes up and the group decides together whether to approve the devices. Each choice comes with a cost by either adding surveillance devices and/or decreasing the privacy and trust meter, so players have a reason to talk it through.',
    flowsStyle: 'flows-compact',
    flows: [
      { title: 'Consequences stay hidden until the next board phase', body: 'Players can\'t see what either choice will cost while they\'re deciding. If the costs were visible, the discussion would be about optimizing numbers instead of what the group thinks should happen.', img: 'images_cw/solution.gif', alt: 'A surveillance incident screen where the cost of each option is concealed while players decide.' },
    ],
    solutionVideo: 'images_cw/Walkthrough.mp4',
    rulesTitle: 'How to Play Co-op Watch',
    rules: [
      { heading: 'How to play Co-op Watch', steps: [
        'Player turn: roll a die to get action points.',
        'Spend action points: move around the board, remove surveillance devices, or use your special ability.',
        'Draw cards at the end of your turn to add to your hand.',
        'Repeat steps 1–3 for every player.',
        'Surveillance incident occurs once all players have finished their turns.',
        'Board’s turn: the board places more surveillance devices and/or lowers the privacy and community trust meter.',
      ] },
      { heading: 'Players lose if', lose: [
        'Any surveillance devices remain on the board at the end of round 8.',
        'The privacy and community trust meter is depleted at any point.',
      ] },
    ],
    reflection: 'The pilot playtests ran on a version without the narrative or discussion prompts, so what we observed came from an incomplete design. The formal study is IRB-approved and testing begins in September 2026.',
    takeaways: [
      { title: 'What I\'d change', body: 'Run comparative playtests on two narrative framings instead of assuming one was right based on early feedback.' },
      { title: 'What\'s still open', body: 'Whether the narrative prompts change the leader dynamic at all.' },
      { title: 'Where this goes next', body: 'Observing 2–4 players across eight narrative rounds, with a post-game survey and a group debrief afterward.' },
    ],
    recognition: {
      note: 'Poster accepted to <span class="cs-recognition-highlight">SIGGRAPH Asia 2026: Weaving the Future</span>',
      file: 'images_cw/Abstract_NF.pdf',
      label: 'View Abstract',
    },
  },
  {
    emoji: '🤝', bg: '#EAF4F0',
    heroImg: 'images_mp/hero.png',
    slug: 'mentorship-platform',
    hmwFirst: true,
    problemTitle: 'Problems',
    hideFlows: true, // Final Designs flow cards (text + images) hidden for now; data kept in `flows`
    label: 'Product Design · UX Research · 2026',
    title: 'UCSC MS HCI Mentorship Platform',
    roleHighlight: 'Product Manager',
    role: ['UX Designer', 'UX Researcher', 'Product Manager', 'Agentic Front-End Developer'],
    team: ['2 Design Teams', '2 Developers', '1 UX Research', 'Chair of the MS HCI Department'],
    timeline: 'July 2026 – ongoing',
    preview: {
      company: 'UCSC MS HCI Department',
      role: 'UX Designer · Product Manager',
      date: 'July 2026 – Present',
      did: 'Led design of the admin experience for UCSC’s MS HCI mentorship platform, partnering with a second design team on the design system and onboarding while owning feature prioritization and the PRD.',
      impact: 'Cut manual matching by 25% by working with engineers to shape onboarding around the data the matching algorithm needed.',
      keywords: ['Admin dashboard design', 'Design systems', 'Designing for algorithms', 'PRD & feature prioritization', 'Cross-team collaboration', 'B2B / EdTech'],
      img: 'images_mp/hero.png',
    },
    tools: ['Figma', 'Figma MCP', 'Claude Code', 'VS Code', 'GitHub'],
    subheads: {
      intro: 'A platform that automates mentor–mentee matching while ensuring every mentee gets a mentor that fits their goals.',
      problem: '1. The program chair manages 30 forms each semester while verifying information from 50 mentors by hand one at a time.\n2. Mentorship lost momentum quickly due to lack of connection',
      research: 'Mentorship pairs lost momentum and mentees blamed the matches which led to high drop-off rates.',
      ideation: 'I wrote a PRD with one north star: no more than 25% should need to be reassigned.',
      solution: 'The chair and admin reviews every suggested match before it gets published to mentors and mentees.',
      reflection: 'Phase 1 replaces manual mentorship matching with one step.',
    },
    overview: 'The mentor coalition matches UX and HCI professionals from industry and non-profits with students in UC Santa Cruz\'s HCI master\'s program. This case study covers my role as a product manager. I led Phase 1 by writing the PRD, setting the success metrics, and shaping mentor and mentee onboarding and the admin dashboard around the matching algorithm, while managing two design teams and two developers.',
    hmw: 'How might we match mentors and mentees that grow into lasting mentorships by creating an intake process that is easy to manage for the chair of the program, and reflects the up to date information from mentors and mentees?',
    problem: 'The chair matches mentors and mentees by hand. Mentees submit a form with their basic information, but by matching time they often don\'t remember what they wrote, and there\'s no way to update it. Mentors never fill out a form, so their backgrounds are looked up on LinkedIn one by one.',
    problemVisual: { src: 'images_mp/userflow.png', alt: 'User flow of the chair\'s current by-hand matching process.' },
    research: 'In our survey, 100% of mentees said momentum was hard to keep going, and 67% asked for better mentor matching. One described running out of things to talk about until the relationship "fizzled out."<br><br>We surveyed mentees, interviewed mentors and mentees, and used affinity mapping to find patterns across both groups. To understand the process itself, we mapped how the chair matches people today and reviewed how other mentorship platforms handle onboarding.',
    insights: [
      { q: 'Mentors never submitted a form and their information was used from LinkedIn.' },
      { q: 'Mentees couldn\'t update their answers that reflect their interests and growth areas.' },
      { q: 'Mentors struggled to connect with mentees they had little in common with, and mentees dropped off when career paths didn\'t align.' },
    ],    researchVisual: { src: 'images_mp/affinitymap.png', label: 'Affinity map from the mentor and mentee interviews' },
    ideationTitle: 'Defining the MVP',
    mvp: {
      intro: 'Given our nine-week timeline, I prioritized three core features:',
      features: [
        { title: 'Standardized intake', body: 'Collect consistent participant information.' },
        { title: 'Automated matching', body: 'Generate matches with clear explanations.' },
        { title: 'Match dashboard', body: 'Allow participants to view their matches.' },
      ],
      algorithmTitle: 'Choosing the matching algorithm',
      options: [
        { status: 'Selected', title: 'Rule-based matching', selected: true, points: [
          { type: 'pro', text: 'Predictable results' },
          { type: 'pro', text: 'Transparent scoring' },
          { type: 'pro', text: 'Easier to implement and validate' },
          { type: 'con', text: 'Less flexible' },
        ] },
        { status: 'Deferred', title: 'AI-based matching', points: [
          { type: 'pro', text: 'More nuanced recommendations' },
          { type: 'pro', text: 'Flexible matching criteria' },
          { type: 'con', text: 'Harder to explain and validate' },
          { type: 'con', text: 'Additional testing required' },
        ] },
      ],
      algorithmNote: 'I chose rule-based matching for its transparency and implementation feasibility. It also established a baseline for evaluating AI-based matching in future phases.',
      phasesTitle: 'Prioritizing features',
      phases: [
        { label: 'Phase 1', tag: 'MVP', title: 'Complete the first mentorship cycle', body: 'Intake, matching, and dashboards.' },
        { label: 'Phase 2', title: 'Support ongoing mentorships', body: 'Returning and additional mentors, messaging, scheduling, availability, and pods.' },
        { label: 'Phases 3–4', title: 'Improve engagement', body: 'Video introductions and mentorship resources.' },
      ],
      capacityTitle: 'Managing engineering capacity',
      capacity: 'To meet our deadline, designers used AI-assisted coding to build the frontend while developers focused on the backend and matching algorithm. I also audited the design system and admin dashboard to maintain consistency across teams.',
    },
    process: 'The audio/video feature was asked for by the chair, who wanted it in the onboarding flow. I thought about using it as an intake method, but recording yourself early in the user flow is uncomfortable and speech can be hard to turn into profile fields.<br><br>Instead of dropping the audio/video feature, I suggested using it after a match is made: a short intro recording between mentor and mentee.',
    steps: [
      {
        title: 'Voice / video intake',
        body: 'People speak or record their background instead of typing it.',
        imgs: [{ src: 'images_mp/ideation1.gif', alt: 'Prototype of the voice / video intake flow.', small: true }],
        tradeoffs: [
          { type: 'pro', text: 'No typing, and people explain themselves more naturally out loud' },
          { type: 'con', text: 'Recording yourself early in onboarding is uncomfortable when trust is low, and details are harder to capture reliably' },
        ],
      },
      {
        title: 'Resume / LinkedIn import',
        body: 'Onboarding fields fill in automatically from an existing resume or LinkedIn profile.',
        imgs: [{ src: 'images_mp/ideation2.gif', alt: 'Prototype of the resume / LinkedIn import flow.', small: true }],
        tradeoffs: [
          { type: 'pro', text: 'Uses information people have already written and maintained' },
          { type: 'con', text: 'Only as accurate as the source, and raises consent questions about pulling data in' },
        ],
      },
    ],
    outcome: 'For mentors and mentees, they get to complete a short onboarding, and onboarding only asks what the algorithm needs. After mentorship matching is published, it is displayed in their dashboard. Mentors and mentees are able to edit their profile, so their information stays up to date for the next mentorship matching round.<br><br>Each match generated by the algorithm shows a score and a simple explanation, like “you both picked UX research.” The chair and admin can swap or pin any pair, and the tool flags weak or missing matches. Sensitive details or identity stay disclosed to admin unless mentors and mentees prefer to make it public.',
    flowsStyle: 'flows-centered',
    flows: [
      { title: 'Import says what it will take before it takes it', body: 'Before connecting, people see which fields will be filled and what won\'t be touched. The import is scoped to what the profile needs rather than everything the source has.', img: 'images_mp/ucscfinalsuccess.gif', alt: 'A pre-import screen listing the profile fields that will be filled and the ones that stay untouched.' },
      { title: 'Designing for Edge Cases', body: 'Designed an error screen for failed resume uploads, allowing users to retry or fill out their profile manually', img: 'images_mp/ucscfinalerror.gif', alt: 'An error screen shown when a resume upload fails, with options to retry or fill out the profile manually.' },
    ],
    takeaways: [
      { title: 'What I learned', body: 'I learned to consider both user needs and algorithm requirements early in the design process. Involving developers from the start helps identify technical constraints and prevent rework.' },
      { title: 'What I\'d change', body: 'I\'d document why the chair reassigns matches to inform future adjustments to the scoring weights.' },
      { title: 'What\'s still open', body: 'We\'re A/B testing which information should be required during onboarding versus collected later through the dashboard.' },
    ],
  },
];

/* ══ CAROUSEL ══ */
function buildCarousel(container, images) {
  const carousel = document.createElement('div');
  carousel.className = 'cs-carousel';
  const track = document.createElement('div');
  track.className = 'cs-carousel-track';
  images.forEach(({ src, alt }) => {
    const img = document.createElement('img');
    img.src = src; img.alt = alt; img.loading = 'lazy';
    track.appendChild(img);
  });
  const prev = document.createElement('button');
  prev.className = 'cs-carousel-btn cs-carousel-prev'; prev.innerHTML = '‹';
  const next = document.createElement('button');
  next.className = 'cs-carousel-btn cs-carousel-next'; next.innerHTML = '›';
  const dots = document.createElement('div'); dots.className = 'cs-carousel-dots';
  const caption = document.createElement('div'); caption.className = 'cs-carousel-caption'; caption.textContent = images[0].caption || '';
  const desc = document.createElement('div'); desc.className = 'cs-carousel-desc'; desc.textContent = images[0].description || '';
  let current = 0; const total = images.length;
  images.forEach((_, i) => {
    const dot = document.createElement('div');
    dot.className = 'cs-carousel-dot' + (i === 0 ? ' active' : '');
    dot.onclick = () => goTo(i); dots.appendChild(dot);
  });
  function goTo(idx) {
    current = (idx + total) % total;
    track.style.transform = `translateX(-${current * 100}%)`;
    dots.querySelectorAll('.cs-carousel-dot').forEach((d, i) => d.classList.toggle('active', i === current));
    caption.textContent = images[current].caption || '';
    desc.textContent = images[current].description || '';
  }
  prev.onclick = () => goTo(current - 1);
  next.onclick = () => goTo(current + 1);
  if (total > 1) { carousel.appendChild(prev); carousel.appendChild(next); }
  carousel.appendChild(track);
  const footer = document.createElement('div'); footer.className = 'cs-carousel-footer';
  const captionWrap = document.createElement('div');
  captionWrap.appendChild(caption); captionWrap.appendChild(desc);
  footer.appendChild(captionWrap); footer.appendChild(dots);
  carousel.appendChild(footer);
  container.appendChild(carousel);
}

/* ══ OPEN CASE ══ */
function openCase(i, push = true) {
  const p = cases[i];
  if (!p) return;
  if (push && p.slug) {
    history.pushState({ caseIndex: i }, '', '/' + p.slug);
  }
  document.title = p.title + ' · Nicole Fajardo';
  const cs = document.getElementById('case-study');
  if (!cs) return;

  cs.addEventListener('scroll', () => {
    const btn = document.getElementById('back-to-top');
    if (btn) {
      btn.onclick = () => cs.scrollTo({ top: 0, behavior: 'smooth' });
      btn.classList.toggle('visible', cs.scrollTop > 300);
}
  });
  
  const heroEl = cs.querySelector('.cs-hero');
  const phonesWrap = document.getElementById('cs-hero-phones-wrap');
  heroEl.classList.remove('cs-hero--phones');
  heroEl.style.cssText = ''; heroEl.innerHTML = '';
  phonesWrap.classList.remove('active'); phonesWrap.innerHTML = '';

  if (p.heroImgs && p.heroImgs.length) {
    heroEl.classList.add('cs-hero--phones');
    phonesWrap.classList.add('active');
    const mid = Math.floor(p.heroImgs.length / 2);
    phonesWrap.innerHTML = `<div class="cs-hero-phones-bg ${p.phonesStyle || ''}">${p.heroImgs.map((src, idx) => `<img class="${idx === mid ? 'ph-center' : 'ph-side'}" src="${src}" alt="${p.title} screen ${idx+1}">`).join('')}</div>`;
  } else if (p.heroImg) {
    heroEl.style.background = p.bg;
    heroEl.innerHTML = `<img class="cs-hero-img" src="${p.heroImg}" alt="${p.title}">`;
  } else {
    heroEl.style.background = p.bg;
    heroEl.innerHTML = `<span class="cs-hero-emoji">${p.emoji}</span>`;
  }

  if (p.timeline) {
    const host = (p.heroImgs && p.heroImgs.length) ? phonesWrap : heroEl;
    const year = (String(p.timeline).match(/\b20\d{2}\b/) || [p.timeline])[0];
    host.insertAdjacentHTML('beforeend',
      `<span class="cs-hero-timeline">` +
        `<span class="tl-seg tl-short"><span>${year}</span></span>` +
        `<span class="tl-seg tl-full"><span>${p.timeline}</span></span>` +
      `</span>`);
  }

  // cs.querySelector('.cs-label').textContent = p.label; // label hidden
  cs.querySelector('.cs-title').textContent = p.title;
  cs.querySelector('.cs-tags').innerHTML = (p.tags || []).map(t => `<span>${t}</span>`).join('');
  cs.querySelector('.cs-overview p').textContent = p.overview;

  const subheads = p.subheads || {};
  cs.querySelectorAll('.cs-section-sub').forEach(el => {
    const text = subheads[el.dataset.sub] || 'Work in progress';
    // a subhead with line breaks (e.g. numbered problems) renders one block per line so they can be spaced apart
    if (text.includes('\n')) {
      el.textContent = '';
      text.split('\n').forEach(line => {
        const span = document.createElement('span');
        span.className = 'cs-sub-line';
        span.textContent = line;
        el.appendChild(span);
      });
    } else {
      el.textContent = text;
    }
  });
  const problemTitle = p.problemTitle || 'Problem';
  const problemHeading = cs.querySelector('#cs-problem h3');
  const problemNav = cs.querySelector('.cs-sidenav [data-target="cs-problem"]');
  if (problemHeading) problemHeading.textContent = problemTitle;
  if (problemNav) problemNav.textContent = problemTitle;
  const factsEl = cs.querySelector('.cs-facts');
  if (factsEl) {
    const toolsHtml = Array.isArray(p.tools) && p.tools.length
      ? `<ul class="cs-fact-tools">${p.tools.map(t => `<li>${t}</li>`).join('')}</ul>` : '';
    const stack = (v, hl) => Array.isArray(v) ? { html: v.map(n => `<span${n === hl ? ' class="cs-highlight"' : ''}>${n}</span>`).join(''), stacked: true } : { html: v, stacked: false };
    const facts = [];
    if (toolsHtml) facts.push(`<div class="cs-fact cs-fact--tools"><dt class="eyebrow">Tools</dt><dd>${toolsHtml}</dd></div>`);
    facts.push(...[['Role', p.role], ['Team', p.team]].filter(([, v]) => v)
      .map(([k, v]) => {
        const { html, stacked } = stack(v, k === 'Role' ? p.roleHighlight : null);
        return `<div class="cs-fact${stacked ? ' cs-fact--stack' : ''}"><dt class="eyebrow">${k}</dt><dd>${html}</dd></div>`;
      }));
    factsEl.innerHTML = facts.join('');
    factsEl.style.display = facts.length ? '' : 'none';
  }
  const hmwEl = cs.querySelector('.cs-hmw');
  if (p.hmw) {
    cs.querySelector('.cs-hmw-text').innerHTML = p.hmw.replace(/^how might we\s+/i, '');
    hmwEl.style.display = '';
  } else { hmwEl.style.display = 'none'; }
  cs.querySelector('.cs-problem p').innerHTML = p.problem;
  // default order is paragraph, image, HMW; hmwFirst puts the HMW above the image
  const pvEl = cs.querySelector('.cs-problem-visual');
  if (pvEl && hmwEl) {
    if (p.hmwFirst) pvEl.before(hmwEl);
    else pvEl.after(hmwEl);
  }

  const problemVisualEl = cs.querySelector('.cs-problem-visual');
  if (problemVisualEl) {
    const pv = p.problemVisual
      ? (typeof p.problemVisual === 'string' ? { src: p.problemVisual, alt: '' } : p.problemVisual)
      : null;
    if (pv) {
      problemVisualEl.innerHTML = `
        <figure class="cs-rfig">
          <button type="button" class="cs-rfig-btn" aria-label="Expand image: ${pv.alt || 'problem visual'}">
            <img src="${pv.src}" alt="${pv.alt || 'Problem visual'}" loading="lazy" onerror="this.closest('.cs-rfig').classList.add('is-missing')">
            <span class="cs-rfig-zoom" aria-hidden="true">⤢</span>
          </button>
        </figure>`;
      problemVisualEl.style.display = '';
      const btn = problemVisualEl.querySelector('.cs-rfig-btn');
      const img = btn.querySelector('img');
      btn.addEventListener('click', () => {
        if (img && !btn.closest('.cs-rfig').classList.contains('is-missing')) openLightbox(img.src, img.alt);
      });
    } else {
      problemVisualEl.innerHTML = '';
      problemVisualEl.style.display = 'none';
    }
  }

  cs.querySelector('.cs-research p').innerHTML = p.research;

  const insightData = p.insights || [];
  const insightsLabel = cs.querySelector('.cs-insights-label');
  if (insightsLabel) insightsLabel.style.display = insightData.length ? '' : 'none';
  const insightsEl = cs.querySelector('.cs-insights');
  if (insightsEl) {
    insightsEl.innerHTML = insightData.map(ins => `
      <div class="cs-insight">
        <span class="cs-insight-num" aria-hidden="true">✦</span>
        <div class="cs-insight-body">
          <div class="cs-insight-q">${ins.q}</div>
          ${ins.a ? `<div class="cs-insight-a">${ins.a}</div>` : ''}
        </div>
      </div>`).join('');
  }

  const visualEl = cs.querySelector('.cs-research-visual');
  if (visualEl) {
    let rvRaw = p.researchVisual || (p.images && p.images.insights
      ? { src: p.images.insights, label: p.images.insightsCaption || '' } : null);
    const rvList = (Array.isArray(rvRaw) ? rvRaw : (rvRaw ? [rvRaw] : []))
      .map(v => typeof v === 'string' ? { src: v, label: '' } : v);
    if (rvList.length) {
      visualEl.innerHTML = rvList.map(rv => `
        <figure class="cs-rfig${rv.small ? ' cs-rfig--small' : ''}">
          <button type="button" class="cs-rfig-btn" aria-label="Expand image: ${rv.alt || rv.label || 'research visual'}">
            <img src="${rv.src}" alt="${rv.alt || rv.label || 'Research visual'}" loading="lazy" onerror="this.closest('.cs-rfig').classList.add('is-missing')">
            <span class="cs-rfig-zoom" aria-hidden="true">⤢</span>
          </button>
        </figure>`).join('');
      visualEl.classList.toggle('cs-research-visual--multi', rvList.length > 1);
      visualEl.style.display = '';
      visualEl.querySelectorAll('.cs-rfig-btn').forEach(btn => {
        const img = btn.querySelector('img');
        btn.addEventListener('click', () => {
          if (img && !btn.closest('.cs-rfig').classList.contains('is-missing')) openLightbox(img.src, img.alt);
        });
      });
    } else {
      visualEl.innerHTML = '';
      visualEl.style.display = 'none';
    }
  }

  const ideationIntro = cs.querySelector('.cs-ideation-intro');
  const ideationSection = document.getElementById('cs-ideation');
  const ideaListEl = cs.querySelector('.cs-idea-list, .cs-mvp');
  const ideationHeading = ideationSection && ideationSection.querySelector('h3');
  const ideationNav = cs.querySelector('.cs-sidenav [data-target="cs-ideation"]');
  const ideationTitle = p.ideationTitle || 'Ideation';
  if (ideationHeading) ideationHeading.textContent = ideationTitle;
  if (ideationNav) ideationNav.textContent = ideationTitle;
  if (ideationIntro) ideationIntro.innerHTML = (p.mvp ? p.mvp.intro : p.process) || '';
  if (ideaListEl) ideaListEl.className = p.mvp ? 'cs-mvp' : 'cs-idea-list';
  const stepData = p.steps || [];
  if (p.mvp && ideaListEl) {
    const v = p.mvp;
    ideaListEl.innerHTML = `
      <div class="cs-mvp-features">${v.features.map((f, n) => `
        <div class="cs-mvp-card">
          <span class="cs-mvp-num">0${n + 1}</span>
          <h4 class="cs-mvp-title">${f.title}</h4>
          <p>${f.body}</p>
        </div>`).join('')}</div>
      <h4 class="cs-mvp-heading">${v.algorithmTitle}</h4>
      <div class="cs-mvp-compare">${v.options.map(o => `
        <div class="cs-mvp-option${o.selected ? ' is-selected' : ''}">
          <span class="eyebrow cs-mvp-status">${o.status}</span>
          <h4 class="cs-mvp-title">${o.title}</h4>
          <ul class="cs-idea-tradeoffs-list">${o.points.map(t => `<li class="${t.type === 'pro' ? 'cs-to-pro' : 'cs-to-con'}">${t.text}</li>`).join('')}</ul>
        </div>`).join('')}</div>
      <p class="cs-mvp-note">${v.algorithmNote}</p>
      <h4 class="cs-mvp-heading">${v.phasesTitle}</h4>
      <div class="cs-mvp-phases">${v.phases.map(ph => `
        <div class="cs-mvp-phase${ph.tag ? ' is-mvp' : ''}">
          <div class="cs-mvp-phase-top"><span class="eyebrow">${ph.label}</span>${ph.tag ? `<span class="chip cs-mvp-tag">${ph.tag}</span>` : ''}</div>
          <h4 class="cs-mvp-title">${ph.title}</h4>
          <p>${ph.body}</p>
        </div>`).join('')}</div>
      <h4 class="cs-mvp-heading">${v.capacityTitle}</h4>
      <p class="cs-mvp-note">${v.capacity}</p>`;
    const trailEl = cs.querySelector('.cs-idea-trail');
    if (trailEl) trailEl.innerHTML = '';
    if (ideationSection) ideationSection.style.display = '';
  } else if (stepData.length && ideaListEl) {
    ideaListEl.innerHTML = stepData.map((s, idx) => {
      const rawImgs = s.imgs || (s.img ? [s.img] : []);
      const imgItems = rawImgs.map(it => typeof it === 'string' ? { src: it, label: '' } : it);
      const tradeoffs = s.tradeoffs || [];
      const hasDetail = s.body || tradeoffs.length;
      const imgsHtml = imgItems.length ? `<div class="cs-idea-imgs">${imgItems.map(im => `
        <figure class="cs-idea-fig${im.small ? ' cs-idea-fig--small' : ''}" role="img" aria-label="${(im.alt || im.label || s.title || '').replace(/"/g, '&quot;')}">
          <img src="${im.src}" alt="" loading="lazy" onerror="this.closest('.cs-idea-fig').classList.add('is-missing')">
        </figure>`).join('')}</div>` : '';
      return `
      <div class="cs-idea-card">
        ${imgsHtml}
        <div class="cs-idea-head">
          <span class="cs-idea-num">0${idx + 1}</span>
          <span class="cs-idea-title">${s.title}</span>
        </div>
        <div class="cs-idea-detail">
          ${!hasDetail ? '<p class="cs-idea-progress">In progress</p>' : ''}
          ${s.body ? `<p class="cs-idea-text">${s.body}</p>` : ''}
          ${tradeoffs.length ? `<div class="cs-idea-tradeoffs">
            <span class="eyebrow cs-idea-tradeoffs-label">Trade-offs</span>
            <ul>${tradeoffs.map(t => {
              const obj = t && typeof t === 'object';
              const kind = obj ? (t.type || '') : '';
              const text = obj ? t.text : t;
              return `<li class="${kind === 'pro' ? 'cs-to-pro' : kind === 'con' ? 'cs-to-con' : ''}">${text}</li>`;
            }).join('')}</ul>
          </div>` : ''}
        </div>
      </div>`;
    }).join('');
    const trailEl = cs.querySelector('.cs-idea-trail');
    if (trailEl) {
      const trailImgs = (p.ideationImgs || []).map(it => typeof it === 'string' ? { src: it, label: '' } : it);
      trailEl.innerHTML = trailImgs.map(im => `
        <figure class="cs-idea-fig" role="img" aria-label="${(im.alt || im.label || 'Ideation image').replace(/"/g, '&quot;')}">
          <img src="${im.src}" alt="" loading="lazy" onerror="this.closest('.cs-idea-fig').classList.add('is-missing')">
        </figure>`).join('');
    }
    cs.querySelectorAll('.cs-idea-fig img').forEach(img => {
      img.addEventListener('click', e => {
        e.stopPropagation();
        if (!img.closest('.cs-idea-fig').classList.contains('is-missing')) openLightbox(img.src, img.alt);
      });
    });
    if (ideationSection) ideationSection.style.display = '';
  } else if (ideationSection) {
    ideationSection.style.display = 'none';
  }

  cs.querySelector('.cs-solution p').innerHTML = p.outcome;
  const flowsEl = cs.querySelector('.cs-flows');
  flowsEl.className = 'cs-flows' + (p.flowsStyle ? ' ' + p.flowsStyle : '');
  flowsEl.innerHTML = '';
  const flowData = p.hideFlows ? [] : (p.flows || []);
  const flowMediaHtml = f => {
    const label = (f.alt || f.title || '').replace(/"/g, '&quot;');
    if (/\.(mp4|mov|webm)$/i.test(f.img || '')) {
      return `<figure class="cs-sol-fig cs-sol-fig--phone" role="img" aria-label="${label}"><video src="${f.img}" autoplay loop muted playsinline preload="auto"></video></figure>`;
    }
    return `<figure class="cs-sol-fig cs-sol-fig--phone" role="img" aria-label="${label}"><img src="${f.img || ''}" alt="" loading="lazy" onerror="this.closest('.cs-sol-fig').classList.add('is-missing')"></figure>`;
  };
  const flowItemsHtml = data => data.map(f => `<div class="cs-flow-item">
      ${('img' in f) ? flowMediaHtml(f) : ''}
      <div class="cs-flow-text"><div class="cs-flow-title">${f.title}</div><div class="cs-flow-body">${f.body}</div></div>
    </div>`).join('');
  if (p.solutionVideo) {
    // The video + Written Rules button live at the top of the page (see
    // the cs-top-video block below), not here — Final Designs just keeps
    // its flow items, if any.
    flowsEl.innerHTML = flowData.length ? flowItemsHtml(flowData) : '';
  } else if (p.solutionImg && !flowData.length) {
    flowsEl.innerHTML = `<img src="${p.solutionImg}" alt="${p.title} solution" style="width:100%;border-radius:var(--r-md);display:block;">`;
  } else {
    let html = p.flowsStyle === 'flows-free'
      ? `<div style="display:flex;gap:28px;align-items:flex-start;"><div style="flex:1;">${flowData.map(f=>`<div class="cs-flow-row"><div class="cs-flow-text"><div class="cs-flow-title">${f.title}</div><div class="cs-flow-body">${f.body}</div></div></div>`).join('')}</div><div class="cs-flow-img">${flowData.find(f=>f.img)?`<img src="${flowData.find(f=>f.img).img}" style="width:100%;border-radius:var(--r-md);">`:''}
</div></div>`
      : flowItemsHtml(flowData);
    if (p.solutionImg) {
      html += `<figure class="cs-sol-fig" role="img" aria-label="${p.title} final design"><img src="${p.solutionImg}" alt="" loading="lazy" onerror="this.closest('.cs-sol-fig').classList.add('is-missing')"></figure>`;
    }
    flowsEl.innerHTML = html;
  }
  flowsEl.querySelectorAll('.cs-sol-fig img').forEach(im => im.addEventListener('click', () => {
    if (!im.closest('.cs-sol-fig').classList.contains('is-missing')) openLightbox(im.src, im.alt);
  }));
  flowsEl.querySelectorAll('.cs-sol-fig video').forEach(v => {
    // `muted` set via innerHTML doesn't always stick as a property, which
    // blocks autoplay — force it before asking to play.
    v.muted = true;
    v.setAttribute('muted', '');
    const tryPlay = () => v.play().catch(() => {});
    v.addEventListener('loadeddata', tryPlay, { once: true });
    tryPlay();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        entries.forEach(e => e.isIntersecting ? tryPlay() : v.pause());
      }, { threshold: 0.2 }).observe(v);
    }
    v.addEventListener('click', () => {
      openLightbox(v.currentSrc || v.src, v.closest('.cs-sol-fig').getAttribute('aria-label'), true);
    });
  });

  const contribSection = document.getElementById('cs-contribution');
  if (contribSection) contribSection.style.display = 'none';

  // Remove any previously injected dynamic sections
  cs.querySelectorAll('.cs-dynamic-section').forEach(el => el.remove());
  cs.querySelectorAll('.cs-nav-link[data-dynamic]').forEach(el => el.remove());
  cs.querySelectorAll('.cs-nav-link.cs-nav-sub').forEach(a => a.classList.remove('cs-nav-sub'));

  const csBody = cs.querySelector('.cs-body');
  const solutionSection = document.getElementById('cs-solution');
  const reflectionSection = document.getElementById('cs-reflection');
  const researchSectionEl = document.getElementById('cs-research');
  const sidenav = cs.querySelector('.cs-sidenav');
  // Reset in case a previous case (FoodLens) hid these — either because its
  // Outcomes moved under Phone Experience, or because Phone Experience's
  // collapsible group hid its own Research/Ideation/Final Designs content.
  // Re-shown here, re-hidden below if this case needs it.
  reflectionSection.style.display = '';
  solutionSection.style.display = '';
  if (researchSectionEl) researchSectionEl.style.display = '';
  const reflectionNavStatic = sidenav.querySelector('.cs-nav-link[data-target="cs-reflection"]');
  if (reflectionNavStatic) reflectionNavStatic.style.display = '';

  // Solution video + Written Rules button, moved to the top of the page
  // (right above the Overview heading) instead of sitting in Final Designs.
  if (p.solutionVideo) {
    const introSection = document.getElementById('cs-intro');
    const topVideoSec = document.createElement('div');
    topVideoSec.id = 'cs-top-video';
    topVideoSec.className = 'cs-section cs-dynamic-section cs-top-video';
    topVideoSec.innerHTML = `
      ${p.recognition ? `<div class="cs-recognition">
        <p class="cs-recognition-note">${p.recognition.note}</p>
        ${p.recognition.file ? `<a class="cs-recognition-link" href="${p.recognition.file}" target="_blank" rel="noopener">${p.recognition.label || 'View'}</a>` : ''}
      </div>` : ''}
      <div class="cs-video-wrap">
        <span class="cs-video-badge">Video Tutorial</span>
        <video class="cs-video" controls playsinline preload="metadata"${p.solutionVideoPoster ? ` poster="${p.solutionVideoPoster}"` : ''}>
          <source src="${p.solutionVideo}" type="${/\.mov$/i.test(p.solutionVideo) ? 'video/mp4' : 'video/' + (p.solutionVideo.split('.').pop() || 'mp4')}">
          Your browser doesn&#39;t support embedded video.
        </video>
      </div>
      ${(p.rules && p.rules.length) ? `<button type="button" class="cs-rules-btn" onclick="openRules(${i})">Written Rules</button>` : ''}`;
    introSection.insertAdjacentElement('beforebegin', topVideoSec);
  }

  function buildDynamicSection(id, label, data) {
    const sec = document.createElement('div');
    sec.id = id;
    sec.className = 'cs-section cs-dynamic-section';

    const hasGif = !!data.gifPrototype;
    const isFindings = data.style === 'findings';

    let innerHTML = `<h3 class="eyebrow">${label}</h3><p>${data.intro}</p>`;

    if (isFindings) {
      // Finding cards: icon + title + observed → fixed
      innerHTML += `<div class="cs-findings">
        ${(data.findings || []).map((f, i) => `
          <div class="cs-finding">
            <div class="cs-finding-header">
              <span class="cs-finding-icon">${f.icon || '🔍'}</span>
              <span class="cs-finding-title">${f.title}</span>
            </div>
            <div class="cs-finding-body">
              <div class="cs-finding-row cs-finding-observed">
                <span class="cs-finding-badge cs-badge-observed">Observed</span>
                <p>${f.observed}</p>
              </div>
              <div class="cs-finding-row cs-finding-fixed">
                <span class="cs-finding-badge cs-badge-fixed">Fixed</span>
                <p>${f.fixed}</p>
              </div>
            </div>
          </div>`).join('')}
      </div>`;
    } else if (hasGif) {
      // Gif prototype display + changelog chips layout
      innerHTML += `
        <div class="cs-refinement-proto-wrap">
          <div class="cs-refinement-gif-frame">
            <img src="${data.gifPrototype}" alt="${label} prototype" class="cs-refinement-gif">
          </div>
          ${data.gifCaption ? `<p class="cs-refinement-gif-caption">${data.gifCaption}</p>` : ''}
        </div>
        <div class="cs-changelog">
          ${(data.flows || []).map(f => `
            <div class="cs-changelog-item">
              ${f.icon ? `<span class="cs-changelog-icon">${f.icon}</span>` : ''}
              <div class="cs-changelog-title">${f.title}</div>
              <div class="cs-changelog-body">${f.body}</div>
            </div>`).join('')}
        </div>`;
    } else {
      // Default: standard flow-rows
      innerHTML += `${data.img ? `<img src="${data.img}" alt="${label}" style="width:100%;border-radius:var(--r-md);display:block;margin-top:24px;">` : ''}
        <div class="cs-flows" style="margin-top:${data.img ? '28px' : '0'}">${
          (data.flows || []).map(f => `<div class="cs-flow-row"><div class="cs-flow-text"><div class="cs-flow-title">${f.title}</div><div class="cs-flow-body">${f.body}</div></div>${f.img ? `<div class="cs-flow-img"><img src="${f.img}" alt="${f.title}"></div>` : ''}</div>`).join('')
        }</div>`;
    }

    sec.innerHTML = innerHTML;
    // Add sidenav link
    const navLink = document.createElement('a');
    navLink.className = 'cs-nav-link';
    navLink.setAttribute('data-target', id);
    navLink.setAttribute('data-dynamic', '1');
    navLink.textContent = label;
    return { sec, navLink };
  }

  if (p.usability) {
    const { sec, navLink } = buildDynamicSection('cs-usability', 'Usability', p.usability);
    solutionSection.insertAdjacentElement('beforebegin', sec);
    const solutionNav = sidenav.querySelector('[data-target="cs-solution"]');
    if (solutionNav) solutionNav.insertAdjacentElement('beforebegin', navLink);
  }

  if (p.refinement) {
    const { sec, navLink } = buildDynamicSection('cs-refinement', 'Refinement', p.refinement);
    reflectionSection.insertAdjacentElement('beforebegin', sec);
    const reflectionNav = sidenav.querySelector('[data-target="cs-reflection"]');
    if (reflectionNav) reflectionNav.insertAdjacentElement('beforebegin', navLink);
  }

  // Phone / Smart Glasses experience grouping (FoodLens only): a "Phone
  // Experience" heading sits above Research/Ideation/Final Designs, whose
  // sidenav links get indented under it; a "Smart Glasses Experience" stub
  // follows Final Designs since that side isn't built out yet.
  if (p.experiences) {
    const researchSection = document.getElementById('cs-research');
    const researchNav = sidenav.querySelector('[data-target="cs-research"]');

    const phoneSec = document.createElement('div');
    phoneSec.id = 'cs-phone-experience';
    phoneSec.className = 'cs-section cs-dynamic-section cs-experience-header';
    phoneSec.innerHTML = `<div class="cs-experience-title" role="button" tabindex="0" aria-expanded="false" data-target="cs-phone-experience"><h3>Phone Experience</h3><span class="cs-exp-arrow" aria-hidden="true"></span></div><p>${p.experiences.phoneIntro}</p>`;
    researchSection.insertAdjacentElement('beforebegin', phoneSec);

    const phoneNav = document.createElement('a');
    phoneNav.className = 'cs-nav-link';
    phoneNav.setAttribute('data-target', 'cs-phone-experience');
    phoneNav.setAttribute('data-dynamic', '1');
    phoneNav.textContent = 'Phone Experience';
    if (researchNav) {
      researchNav.insertAdjacentElement('beforebegin', phoneNav);
      ['cs-research', 'cs-ideation', 'cs-solution'].forEach(id => {
        const link = sidenav.querySelector(`[data-target="${id}"]`);
        if (link) link.classList.add('cs-nav-sub');
      });
    }

    let lastPhoneSec = solutionSection;
    let lastPhoneNav = sidenav.querySelector('[data-target="cs-solution"]');

    if (p.experiences.phoneOutcomes) {
      const po = p.experiences.phoneOutcomes;
      const poTakeaways = po.takeaways || [];
      const poSec = document.createElement('div');
      poSec.id = 'cs-phone-outcomes';
      poSec.className = 'cs-section cs-dynamic-section';
      poSec.innerHTML = `
        <h3 class="eyebrow">Outcomes</h3>
        <div class="cs-section-sub">${po.subhead}</div>
        <p>${po.body}</p>
        ${poTakeaways.length ? `<div class="cs-takeaways">${poTakeaways.map(t => `
          <div class="cs-takeaway">
            <div>
              <div class="cs-takeaway-title">${t.title}</div>
              <div class="cs-takeaway-body">${t.body}</div>
            </div>
          </div>`).join('')}</div>` : ''}`;
      lastPhoneSec.insertAdjacentElement('afterend', poSec);

      if (lastPhoneNav) {
        const poNav = document.createElement('a');
        poNav.className = 'cs-nav-link cs-nav-sub';
        poNav.setAttribute('data-target', 'cs-phone-outcomes');
        poNav.setAttribute('data-dynamic', '1');
        poNav.textContent = 'Outcomes';
        lastPhoneNav.insertAdjacentElement('afterend', poNav);
        lastPhoneNav = poNav;
      }
      lastPhoneSec = poSec;

      // This content replaces the shared Outcomes section at the bottom of
      // the page — hide it and its nav link so it isn't shown twice.
      reflectionSection.style.display = 'none';
      if (reflectionNavStatic) reflectionNavStatic.style.display = 'none';
    }

    const glassesSec = document.createElement('div');
    glassesSec.id = 'cs-glasses-experience';
    glassesSec.className = 'cs-section cs-dynamic-section cs-experience-header';
    glassesSec.innerHTML = `<div class="cs-experience-title" role="button" tabindex="0" aria-expanded="false" data-target="cs-glasses-experience"><h3>Smart Glasses Experience</h3><span class="cs-exp-arrow" aria-hidden="true"></span></div><p>${p.experiences.glassesIntro}</p>`;
    lastPhoneSec.insertAdjacentElement('afterend', glassesSec);

    const glassesNav = document.createElement('a');
    glassesNav.className = 'cs-nav-link';
    glassesNav.setAttribute('data-target', 'cs-glasses-experience');
    glassesNav.setAttribute('data-dynamic', '1');
    glassesNav.textContent = 'Smart Glasses Experience';
    const reflectionNav2 = sidenav.querySelector('[data-target="cs-reflection"]');
    if (reflectionNav2) reflectionNav2.insertAdjacentElement('beforebegin', glassesNav);

    let lastGlassesSec = glassesSec;
    let lastGlassesNav = glassesNav;

    if (p.experiences.glassesResearch) {
      const gr = p.experiences.glassesResearch;
      const grVisual = gr.visual;
      const grSec = document.createElement('div');
      grSec.id = 'cs-glasses-research';
      grSec.className = 'cs-section cs-dynamic-section';
      grSec.innerHTML = `
        <h3 class="eyebrow">User Research</h3>
        <div class="cs-section-sub">${gr.subhead}</div>
        <p>${gr.body}</p>
        ${(gr.insights && gr.insights.length) ? `
          <div class="eyebrow cs-insights-label">What I found</div>
          <div class="cs-insights">${gr.insights.map(ins => `
            <div class="cs-insight">
              <span class="cs-insight-num" aria-hidden="true">✦</span>
              <div class="cs-insight-body">
                <div class="cs-insight-q">${ins.q}</div>
                ${ins.a ? `<div class="cs-insight-a">${ins.a}</div>` : ''}
              </div>
            </div>`).join('')}</div>` : ''}
        ${grVisual ? `
          <div class="cs-research-visual">
            <figure class="cs-rfig">
              <button type="button" class="cs-rfig-btn" aria-label="Expand image: ${(grVisual.alt || '').replace(/"/g, '&quot;')}">
                <img src="${grVisual.src}" alt="${(grVisual.alt || '').replace(/"/g, '&quot;')}" loading="lazy" onerror="this.closest('.cs-rfig').classList.add('is-missing')">
                <span class="cs-rfig-zoom" aria-hidden="true">⤢</span>
                ${grVisual.caption ? `<span class="cs-rfig-pill">${grVisual.caption}</span>` : ''}
              </button>
            </figure>
          </div>` : ''}`;
      lastGlassesSec.insertAdjacentElement('afterend', grSec);
      grSec.querySelectorAll('.cs-rfig-btn').forEach(btn => {
        const img = btn.querySelector('img');
        btn.addEventListener('click', () => {
          if (img && !btn.closest('.cs-rfig').classList.contains('is-missing')) openLightbox(img.src, img.alt);
        });
      });

      const grNav = document.createElement('a');
      grNav.className = 'cs-nav-link cs-nav-sub';
      grNav.setAttribute('data-target', 'cs-glasses-research');
      grNav.setAttribute('data-dynamic', '1');
      grNav.textContent = 'User Research';
      lastGlassesNav.insertAdjacentElement('afterend', grNav);

      lastGlassesSec = grSec;
      lastGlassesNav = grNav;
    }

    if (p.experiences.glassesIdeation) {
      const gi = p.experiences.glassesIdeation;
      const giSteps = gi.steps || [];
      const giSec = document.createElement('div');
      giSec.id = 'cs-glasses-ideation';
      giSec.className = 'cs-section cs-dynamic-section';
      giSec.innerHTML = `
        <h3 class="eyebrow">Ideation</h3>
        <div class="cs-section-sub">${gi.subhead || ''}</div>
        <p>${gi.body || ''}</p>
        <div class="cs-idea-list">${giSteps.map((s, idx) => {
          const tradeoffs = s.tradeoffs || [];
          const rawImgs = s.imgs || (s.img ? [s.img] : []);
          const imgItems = rawImgs.map(it => typeof it === 'string' ? { src: it, label: '' } : it);
          const imgsHtml = imgItems.length ? `<div class="cs-idea-imgs">${imgItems.map(im => `
            <figure class="cs-idea-fig${im.small ? ' cs-idea-fig--small' : ''}" role="img" aria-label="${(im.alt || im.label || s.title || '').replace(/"/g, '&quot;')}">
              <img src="${im.src}" alt="" loading="lazy" onerror="this.closest('.cs-idea-fig').classList.add('is-missing')">
            </figure>`).join('')}</div>` : '';
          return `
          <div class="cs-idea-card">
            ${imgsHtml}
            <div class="cs-idea-head">
              <span class="cs-idea-num">0${idx + 1}</span>
              <span class="cs-idea-title">${s.title}</span>
            </div>
            <div class="cs-idea-detail">
              ${s.body ? `<p class="cs-idea-text">${s.body}</p>` : ''}
              ${tradeoffs.length ? `<div class="cs-idea-tradeoffs">
                <span class="eyebrow cs-idea-tradeoffs-label">Trade-offs</span>
                <ul>${tradeoffs.map(t => `<li class="${t.type === 'pro' ? 'cs-to-pro' : t.type === 'con' ? 'cs-to-con' : ''}">${t.text}</li>`).join('')}</ul>
              </div>` : ''}
            </div>
          </div>`;
        }).join('')}</div>`;
      lastGlassesSec.insertAdjacentElement('afterend', giSec);
      giSec.querySelectorAll('.cs-idea-fig img').forEach(img => {
        img.addEventListener('click', e => {
          e.stopPropagation();
          if (!img.closest('.cs-idea-fig').classList.contains('is-missing')) openLightbox(img.src, img.alt);
        });
      });

      const giNav = document.createElement('a');
      giNav.className = 'cs-nav-link cs-nav-sub';
      giNav.setAttribute('data-target', 'cs-glasses-ideation');
      giNav.setAttribute('data-dynamic', '1');
      giNav.textContent = 'Ideation';
      lastGlassesNav.insertAdjacentElement('afterend', giNav);

      lastGlassesSec = giSec;
      lastGlassesNav = giNav;
    }

    if (p.experiences.glassesFinal) {
      const gf = p.experiences.glassesFinal;
      const gfImgs = gf.imgs || [];
      const gfSec = document.createElement('div');
      gfSec.id = 'cs-glasses-final';
      gfSec.className = 'cs-section cs-dynamic-section';
      gfSec.innerHTML = `
        <h3 class="eyebrow">Final Designs</h3>
        <div class="cs-section-sub">${gf.subhead}</div>
        <p>${gf.body}</p>
        ${gfImgs.length ? `<div class="cs-idea-imgs">${gfImgs.map(im => `
          <figure class="cs-idea-fig${im.small ? ' cs-idea-fig--small' : ''}${im.frame ? ' cs-idea-fig--framed' : ''}" role="img" aria-label="${(im.alt || '').replace(/"/g, '&quot;')}">
            <img src="${im.src}" alt="" loading="lazy" onerror="this.closest('.cs-idea-fig').classList.add('is-missing')">
            ${im.caption ? `<figcaption class="cs-idea-fig-caption">${im.caption}</figcaption>` : ''}
          </figure>`).join('')}</div>` : ''}`;
      lastGlassesSec.insertAdjacentElement('afterend', gfSec);
      gfSec.querySelectorAll('.cs-idea-fig img').forEach(img => {
        img.addEventListener('click', () => {
          if (!img.closest('.cs-idea-fig').classList.contains('is-missing')) openLightbox(img.src, img.alt);
        });
      });

      const gfNav = document.createElement('a');
      gfNav.className = 'cs-nav-link cs-nav-sub';
      gfNav.setAttribute('data-target', 'cs-glasses-final');
      gfNav.setAttribute('data-dynamic', '1');
      gfNav.textContent = 'Final Designs';
      lastGlassesNav.insertAdjacentElement('afterend', gfNav);

      lastGlassesSec = gfSec;
      lastGlassesNav = gfNav;
    }

    if (p.experiences.glassesOutcomes) {
      const go = p.experiences.glassesOutcomes;
      const goTakeaways = go.takeaways || [];
      const goSec = document.createElement('div');
      goSec.id = 'cs-glasses-outcomes';
      goSec.className = 'cs-section cs-dynamic-section';
      goSec.innerHTML = `
        <h3 class="eyebrow">Outcomes</h3>
        <div class="cs-section-sub">${go.subhead}</div>
        <p>${go.body}</p>
        ${goTakeaways.length ? `<div class="cs-takeaways">${goTakeaways.map(t => `
          <div class="cs-takeaway">
            <div>
              <div class="cs-takeaway-title">${t.title}</div>
              <div class="cs-takeaway-body">${t.body}</div>
            </div>
          </div>`).join('')}</div>` : ''}`;
      lastGlassesSec.insertAdjacentElement('afterend', goSec);

      const goNav = document.createElement('a');
      goNav.className = 'cs-nav-link cs-nav-sub';
      goNav.setAttribute('data-target', 'cs-glasses-outcomes');
      goNav.setAttribute('data-dynamic', '1');
      goNav.textContent = 'Outcomes';
      lastGlassesNav.insertAdjacentElement('afterend', goNav);

      lastGlassesSec = goSec;
      lastGlassesNav = goNav;
    }
  }

  reflectionSection.querySelector('.cs-reflection-text').textContent = p.reflection || '';
  reflectionSection.querySelector('.cs-takeaways').innerHTML = (p.takeaways||[]).map(t=>`
    <div class="cs-takeaway">
    <div><div class="cs-takeaway-title">${t.title}</div><div class="cs-takeaway-body">${t.body}</div></div></div>`).join('');

  const recognitionEl = reflectionSection.querySelector('.cs-recognition');
  if (recognitionEl) {
    if (p.recognition && !p.solutionVideo) {
      recognitionEl.innerHTML = `
        <p class="cs-recognition-note">${p.recognition.note}</p>
        ${p.recognition.file ? `<a class="cs-recognition-link" href="${p.recognition.file}" target="_blank" rel="noopener">${p.recognition.label || 'View'}</a>` : ''}`;
      recognitionEl.style.display = '';
    } else {
      recognitionEl.innerHTML = '';
      recognitionEl.style.display = 'none';
    }
  }
  const statData = p.stats || [];
  const statsWrap = cs.querySelector('.cs-stats-wrap');
  if (statData.length) {
    const rolestat = statData.find(s => s.lbl === 'My Role');
    const durstat = statData.find(s => s.lbl === 'Duration');
    const teamstat = statData.find(s => s.lbl === 'Team');
    cs.querySelector('.cs-stats').innerHTML = `
      <div class="cs-stat-row">
        ${teamstat ? `<div class="cs-stat"><span class="cs-stat-num">${teamstat.num}</span><span class="cs-stat-lbl">Team</span></div>` : ''}
        ${durstat ? `<div class="cs-stat"><span class="cs-stat-num">${durstat.num}</span><span class="cs-stat-lbl">Duration</span></div>` : ''}
      </div>
      ${rolestat ? `<div class="cs-stat cs-stat--full"><span class="cs-stat-num">${rolestat.num}</span><span class="cs-stat-lbl">My Role</span></div>` : ''}`;
    if (statsWrap) statsWrap.style.display = '';
  } else if (statsWrap) {
    statsWrap.style.display = 'none';
  }

  cs.querySelectorAll('.cs-section').forEach(s => s.classList.remove('cs-visible'));
  clearTimeout(cs._hideTimer);
  cs.hidden = false;
  void cs.offsetWidth; // flush so the slide-in transition still runs after un-hiding
  cs.classList.add('open');
  requestAnimationFrame(() => { cs.scrollTop = 0; });
  document.body.style.overflow = 'hidden';

  const progressEl = document.getElementById('cs-progress');
  cs.removeEventListener('scroll', cs._progressHandler);
  cs._progressHandler = () => { const max = cs.scrollHeight - cs.clientHeight; if (max > 0 && progressEl) progressEl.style.width = (cs.scrollTop/max*100)+'%'; };
  cs.addEventListener('scroll', cs._progressHandler);

  setTimeout(() => {
    // Not pre-filtered: sections collapsed under an experience group start
    // hidden and become visible later (on click), so "is this visible"
    // has to be checked live in the scrollspy below, not just once here.
    const allSectionIds = ['cs-top-video','cs-intro','cs-problem','cs-phone-experience','cs-research','cs-ideation','cs-usability','cs-solution','cs-phone-outcomes','cs-glasses-experience','cs-glasses-research','cs-glasses-ideation','cs-glasses-final','cs-glasses-outcomes','cs-refinement','cs-reflection'];
    function visibleSectionIds() {
      // Excludes display:none sections (e.g. the shared Outcomes section
      // when FoodLens moves its content under Phone Experience, or a
      // collapsed experience group's content) — a hidden element's rect is
      // all zeros, which would otherwise always look "above" the real
      // scroll position and hijack the scrollspy.
      return allSectionIds.filter(id => {
        const el = document.getElementById(id);
        return !!el && el.offsetParent !== null;
      });
    }
    const secObs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('cs-visible'); });
    }, { root: cs, threshold: 0 });
    cs.querySelectorAll('.cs-section').forEach(s => { secObs.observe(s); if (s.getBoundingClientRect().top < window.innerHeight) s.classList.add('cs-visible'); });

    // getBoundingClientRect is always accurate regardless of CSS positioning
    function getSectionScrollTarget(el) {
      return el.getBoundingClientRect().top - cs.getBoundingClientRect().top + cs.scrollTop;
    }

    cs._navScrolling = false;
    clearTimeout(cs._navScrollTimer);

    // Collapsible experience groups: "Phone Experience" / "Smart Glasses
    // Experience" start collapsed, hiding both their Research/Ideation/etc.
    // sub-links AND the matching content sections in the page itself, until
    // the group header is clicked (or scrolled into, for a sub-link).
    function setGroupExpanded(header, expanded) {
      header.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      const title = cs.querySelector(`.cs-experience-title[data-target="${header.getAttribute('data-target')}"]`);
      if (title) title.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      let sib = header.nextElementSibling;
      while (sib && sib.classList.contains('cs-nav-sub')) {
        sib.classList.toggle('cs-nav-collapsed', !expanded);
        const content = document.getElementById(sib.getAttribute('data-target'));
        if (content) content.style.display = expanded ? '' : 'none';
        sib = sib.nextElementSibling;
      }
    }
    function findGroupHeader(link) {
      let sib = link.previousElementSibling;
      while (sib && sib.classList.contains('cs-nav-sub')) sib = sib.previousElementSibling;
      return sib && sib.classList.contains('cs-nav-group') ? sib : null;
    }
    cs.querySelectorAll('.cs-nav-link[data-target="cs-phone-experience"], .cs-nav-link[data-target="cs-glasses-experience"]').forEach(header => {
      header.classList.add('cs-nav-group');
      setGroupExpanded(header, false);
    });
    // The arrow on the content header itself (not just the sidenav) toggles
    // the same group, so it also works for someone reading the page rather
    // than the sidenav.
    cs.querySelectorAll('.cs-experience-title').forEach(title => {
      const toggle = () => {
        const navHeader = cs.querySelector(`.cs-nav-link[data-target="${title.getAttribute('data-target')}"]`);
        if (navHeader) setGroupExpanded(navHeader, navHeader.getAttribute('aria-expanded') !== 'true');
      };
      title.onclick = toggle;
      title.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
    });

    cs.querySelectorAll('.cs-nav-link').forEach(a => a.classList.remove('cs-nav-active'));
    const firstNav = cs.querySelector('[data-target="cs-intro"]');
    if (firstNav) firstNav.classList.add('cs-nav-active');
    cs.querySelectorAll('.cs-nav-link').forEach(a => {
      a.onclick = () => {
        if (a.classList.contains('cs-nav-group')) {
          setGroupExpanded(a, a.getAttribute('aria-expanded') !== 'true');
        }
        const target = document.getElementById(a.getAttribute('data-target'));
        if (target) {
          cs.querySelectorAll('.cs-nav-link').forEach(l => l.classList.remove('cs-nav-active'));
          a.classList.add('cs-nav-active');
          cs._navScrolling = true;
          clearTimeout(cs._navScrollTimer);
          cs._navScrollTimer = setTimeout(() => { cs._navScrolling = false; }, 900);
          cs.scrollTo({ top: getSectionScrollTarget(target) - 32, behavior: 'smooth' });
        }
      };
    });
    cs.removeEventListener('scroll', cs._scrollSpy);
    function activateNav(id) {
      const link = cs.querySelector(`.cs-nav-link[data-target="${id}"]`);
      // Scrolled into a collapsed group's content without clicking its
      // header (e.g. via direct URL or plain scrolling) — expand it so the
      // active link is actually visible instead of just active-but-hidden.
      if (link && link.classList.contains('cs-nav-sub') && link.classList.contains('cs-nav-collapsed')) {
        const header = findGroupHeader(link);
        if (header) setGroupExpanded(header, true);
      }
      cs.querySelectorAll('.cs-nav-link').forEach(a => a.classList.toggle('cs-nav-active', a.getAttribute('data-target') === id));
    }
    cs._scrollSpy = () => {
      if (cs._navScrolling) return;
      const sectionIds = visibleSectionIds();
      // If near the bottom of the page, always highlight the last section
      if (cs.scrollTop + cs.clientHeight >= cs.scrollHeight - 80) {
        activateNav(sectionIds[sectionIds.length - 1]);
        return;
      }
      const csTop = cs.getBoundingClientRect().top;
      let current = sectionIds[0];
      sectionIds.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        // elOffset is how far the section top is from the visible top of the scroll container
        if (el.getBoundingClientRect().top - csTop <= 140) current = id;
      });
      activateNav(current);
    };
    cs.addEventListener('scroll', cs._scrollSpy);

    // Reveal each Research section's insights independently, keyed to that
    // section's own scroll position — not just the first one on the page.
    // A single shared trigger (tied to whichever Research came first) left
    // a later one's insights permanently invisible if its section starts
    // collapsed and the wearer expands it without ever passing the first.
    cs.querySelectorAll('.cs-insights').forEach(container => {
      if (!container.querySelector('.cs-insight')) return;
      const insightObs = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) { container.querySelectorAll('.cs-insight').forEach(c=>c.classList.add('visible')); insightObs.disconnect(); } });
      }, { root: cs, threshold: 0 });
      insightObs.observe(container);
    });
  }, 60);
}

function closeCase(push = true) {
  const cs = document.getElementById('case-study');
  if (!cs) return;
  cs.classList.remove('open');
  // hide once the slide-out finishes (matches the .45s transform transition)
  clearTimeout(cs._hideTimer);
  cs._hideTimer = setTimeout(() => { if (!cs.classList.contains('open')) cs.hidden = true; }, 500);
  cs.scrollTop = 0;
  document.body.style.overflow = '';
  const btn = document.getElementById('back-to-top');
  if (btn) btn.classList.remove('visible');
  document.title = 'Nicole Fajardo · Product Designer';
  if (push) {
    if (history.state && history.state.caseIndex != null) history.back();
    else if (location.pathname !== '/') history.pushState({}, '', '/');
  }
}

/* ══ ROUTING ══ */
function caseIndexForPath() {
  const slug = decodeURIComponent(location.pathname.replace(/^\/+|\/+$/g, ''));
  if (!slug) return -1;
  return cases.findIndex(c => c.slug === slug);
}
function syncRoute() {
  const i = caseIndexForPath();
  const cs = document.getElementById('case-study');
  if (i >= 0) {
    openCase(i, false);
  } else if (cs && cs.classList.contains('open')) {
    closeCase(false);
  } else {
    document.title = 'Nicole Fajardo · Product Designer';
  }
}
window.addEventListener('popstate', syncRoute);
syncRoute();
