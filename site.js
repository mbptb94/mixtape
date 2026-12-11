(() => {
  const en = document.documentElement.lang === 'en';
  const t = en
    ? { play: 'Play', pause: 'Pause', fold: 'Fold', unfold: 'Unfold', folded: 'Folded', unfolded: 'Unfolded',
        store: 'Download on the App Store', storeNote: 'Free · iPhone and iPad',
        tags: { neige: 'Snow / 90', pluie: 'Rain / 90', orage: 'Ocean Drive / 90', brouillard: 'Mist / 90', soleil: 'Summer / 90' },
        songs: { neige: 'Winter Tape', pluie: 'Rain on the Window', brouillard: 'Early Morning' } }
    : { play: 'Lecture', pause: 'Pause', fold: 'Plier', unfold: 'Déplier', folded: 'Plié', unfolded: 'Déplié',
        store: 'Télécharger dans l’App Store', storeNote: 'Gratuit · iPhone et iPad',
        tags: { neige: 'Neige / 90', pluie: 'Pluie / 90', orage: 'Ocean Drive / 90', brouillard: 'Brume / 90', soleil: 'Été / 90' },
        songs: { neige: 'Cassette d’hiver', pluie: 'Gouttes sur la vitre', brouillard: 'Petit matin' } };
  // Images live next to this script, whichever page loads it.
  const base = new URL('.', document.currentScript.src).href;

  const moods = {
    neige:      { bg: '#12261f', accent: '#f2c46d', shell: ['#b33a3a', '#8e2c2c'], ink: '#f5ebd9', muted: '#b9b3a3', song: t.songs.neige, artist: 'Lune Rousse' },
    pluie:      { bg: '#111314', accent: '#d9c27a', shell: ['#4a4f55', '#33373b'], ink: '#f5ebd9', muted: '#a9a294', song: t.songs.pluie, artist: 'Les Ondes Pastel' },
    orage:      { bg: '#0d1020', accent: '#9fb4ff', shell: ['#e8467c', '#9c2f6a'], ink: '#eef0ff', muted: '#a3a8c8', song: 'Neon Harbor', artist: 'Midnight Memories' },
    brouillard: { bg: '#2a2e31', accent: '#e7dcc6', shell: ['#7c8186', '#5d6166'], ink: '#f2ede4', muted: '#bdb8ae', song: t.songs.brouillard, artist: 'Dimanche lo-fi' },
    soleil:     { bg: '#f3eddf', accent: '#b8462d', shell: ['#e8833a', '#c9662a'], ink: '#292d29', muted: '#6b6b63', song: 'Summer of ’86', artist: 'Les Ondes Pastel' },
  };
  const root = document.documentElement.style;
  const $ = id => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mood = 'neige', intensity = .7, playing = !reduce, particles = [];

  // Language switch: remember the visitor's choice so the automatic redirect never fights it.
  document.querySelectorAll('[data-lang]').forEach(a => a.addEventListener('click', () => {
    try { localStorage.setItem('mixtape.lang', a.dataset.lang); } catch (e) {}
  }));

  // App Store button: turns into a real link by itself once Apple lists the app.
  window.mixtapeStore = r => {
    const app = r && r.resultCount > 0 && r.results[0];
    const btn = $('store');
    if (!app || !btn) return;
    const link = document.createElement('a');
    link.className = 'btn primary'; link.id = 'store';
    link.href = 'https://apps.apple.com/app/id6839250062';
    link.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.4 12.6c0-2.5 2-3.7 2.1-3.7-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9s-2-.9-3.3-.8C6.1 7 4.6 8 3.7 9.5c-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.3.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.9-4.3ZM14 5.1c.7-.9 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4Z"/></svg>';
    const text = document.createElement('span');
    text.textContent = t.store;
    const note = document.createElement('small'); note.textContent = t.storeNote;
    text.appendChild(note); link.appendChild(text);
    btn.replaceWith(link);
  };
  const lookup = document.createElement('script');
  lookup.src = 'https://itunes.apple.com/lookup?id=6839250062&callback=mixtapeStore';
  document.head.appendChild(lookup);

  // Tape: the left reel empties into the right one as the song plays, as in the app.
  const songLength = 212; let position = 67, lastTick = performance.now();
  const packSvg = $('pack'), windowEl = $('window');
  const ns = 'http://www.w3.org/2000/svg';
  function el(name, attrs) { const e = document.createElementNS(ns, name); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function drawTape() {
    const box = windowEl.getBoundingClientRect();
    const reels = windowEl.querySelectorAll('.reel');
    if (!box.width || reels.length < 2) return;
    const centre = r => { const b = r.getBoundingClientRect(); return { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2, size: b.width }; };
    const L = centre(reels[0]), R = centre(reels[1]);
    const hub = L.size * 0.34, full = box.height * 0.47, p = position / songLength;
    const radius = share => Math.sqrt(hub * hub + (full * full - hub * hub) * Math.min(1, Math.max(0, share)));
    const rl = radius(1 - p), rr = radius(p);
    packSvg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    packSvg.replaceChildren();
    // Strands over and under the packs: the common tangents of both circles.
    const nx = (rl - rr) / Math.max(1, R.x - L.x), ny = Math.sqrt(1 - nx * nx);
    for (const s of [1, -1]) {
      const line = { x1: L.x + rl * nx, y1: L.y + rl * ny * s, x2: R.x + rr * nx, y2: R.y + rr * ny * s };
      packSvg.appendChild(el('line', { ...line, stroke: '#3e3128', 'stroke-width': Math.max(2, hub * .2) }));
      packSvg.appendChild(el('line', { ...line, stroke: '#8c7058', 'stroke-width': Math.max(1.2, hub * .12) }));
    }
    for (const [c, r] of [[L, rl], [R, rr]]) {
      packSvg.appendChild(el('circle', { cx: c.x, cy: c.y, r, fill: '#6a5544' }));
      // One ring per layer of wound tape.
      const step = Math.max(1.6, hub * .14);
      for (let k = hub + step, i = 0; k < r - step * .4; k += step, i++)
        packSvg.appendChild(el('circle', { cx: c.x, cy: c.y, r: k, fill: 'none', stroke: i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.22)', 'stroke-width': Math.max(.6, step * .35) }));
      packSvg.appendChild(el('circle', { cx: c.x, cy: c.y, r, fill: 'none', stroke: 'rgba(0,0,0,.35)', 'stroke-width': 1 }));
    }
    $('progressFill').style.width = (p * 100) + '%';
    const s = Math.floor(position);
    $('elapsed').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function tick(now) {
    // Four times real speed, so a visitor sees the tape move in a few seconds.
    if (playing && !reduce) { position += (now - lastTick) / 1000 * 4; if (position >= songLength) position = 0; }
    lastTick = now; drawTape(); requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function setPlaying(on) {
    playing = on;
    $('tape').classList.toggle('playing', on);
    $('deck').classList.toggle('playing', on);
    $('playIcon').setAttribute('d', on ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4.5v15l13-7.5z');
    $('play').setAttribute('aria-label', on ? t.pause : t.play);
  }
  $('play').onclick = () => setPlaying(!playing);
  setPlaying(playing);

  function applyMood(name) {
    mood = name; const m = moods[name];
    root.setProperty('--bg', m.bg); root.setProperty('--accent', m.accent); root.setProperty('--ink', m.ink); root.setProperty('--muted', m.muted);
    root.setProperty('--shell', m.shell[0]); root.setProperty('--shell2', m.shell[1]);
    root.setProperty('--card', name === 'soleil' ? 'rgba(0,0,0,.04)' : 'rgba(255,255,255,.06)');
    root.setProperty('--line', name === 'soleil' ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.12)');
    if (!reduce) position = 0; // a new song starts at the beginning of the tape
    $('tag').textContent = t.tags[name]; $('song').textContent = m.song; $('artist').textContent = m.artist;
    document.querySelectorAll('#chips .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.mood === name));
    seed();
  }
  $('chips').onclick = e => { const c = e.target.closest('.chip'); if (c) applyMood(c.dataset.mood); };
  $('intensity').oninput = e => { intensity = e.target.value / 100; $('pct').textContent = e.target.value + ' %'; seed(); };

  // Weather canvas
  const cv = $('sky'), ctx = cv.getContext('2d'); let W, H, dpr;
  function resize() { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W*dpr; cv.height = H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0); seed(); }
  function seed() {
    if (!W) return;
    const area = W*H/12000, n = {neige: 2.2, pluie: 3.2, orage: 3.8, brouillard: .12, soleil: .5}[mood];
    particles = Array.from({length: Math.round(area * n * intensity)}, () => spawn(true));
  }
  function spawn(anywhere) {
    const y = anywhere ? Math.random()*H : -20;
    switch (mood) {
      case 'neige': return { x: Math.random()*W, y, r: 1 + Math.random()*3, s: .4 + Math.random()*1.1, d: Math.random()*6 };
      case 'pluie': case 'orage': return { x: Math.random()*W*1.2, y, l: 12 + Math.random()*18, s: 9 + Math.random()*8 };
      case 'brouillard': return { x: Math.random()*W, y: Math.random()*H, r: 140 + Math.random()*220, s: .15 + Math.random()*.35 };
      case 'soleil': return { x: Math.random()*W, y: Math.random()*H, r: 1 + Math.random()*2.5, s: .15 + Math.random()*.3, d: Math.random()*6 };
    }
  }
  let nextFlash = 0;
  function frame(time) {
    ctx.clearRect(0, 0, W, H);
    if (mood === 'soleil') {
      const g = ctx.createRadialGradient(W*.85, -40, 10, W*.85, -40, Math.max(W, H)*.8);
      g.addColorStop(0, `rgba(255,190,90,${.55*intensity})`); g.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    for (const p of particles) {
      switch (mood) {
        case 'neige':
          p.y += p.s; p.x += Math.sin(time/1200 + p.d) * .5;
          ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
          if (p.y > H + 5) Object.assign(p, spawn(false)); break;
        case 'pluie': case 'orage':
          p.y += p.s; p.x -= p.s*.18;
          ctx.strokeStyle = mood === 'orage' ? 'rgba(190,205,255,.45)' : 'rgba(220,225,230,.35)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.l*.18, p.y - p.l); ctx.stroke();
          if (p.y > H + 20) Object.assign(p, spawn(false)); break;
        case 'brouillard': {
          p.x += p.s; if (p.x - p.r > W) p.x = -p.r;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, `rgba(235,235,230,${.14*intensity + .04})`); g.addColorStop(1, 'rgba(235,235,230,0)');
          ctx.fillStyle = g; ctx.fillRect(p.x - p.r, p.y - p.r, p.r*2, p.r*2); break; }
        case 'soleil':
          p.y -= p.s; p.x += Math.sin(time/1500 + p.d)*.3; if (p.y < -5) p.y = H + 5;
          ctx.fillStyle = 'rgba(232,131,58,.35)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); break;
      }
    }
    if (mood === 'orage' && time > nextFlash) {
      nextFlash = time + 2500 + Math.random()*4500 / intensity;
      const f = $('flash'); f.animate([{opacity: 0}, {opacity: .35*intensity}, {opacity: 0}, {opacity: .2*intensity}, {opacity: 0}], {duration: 600});
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', resize);
  applyMood('neige'); resize();
  if (!reduce) requestAnimationFrame(frame); else frame(0);

  // iPhone Duo: folds and unfolds on its own while visible, until the visitor takes over.
  const stage = $('duoStage'), foldBtn = $('duoFold');
  let duoAuto = !reduce, duoVisible = false;
  function setFolded(closed) {
    stage.classList.toggle('closed', closed);
    foldBtn.textContent = closed ? t.unfold : t.fold;
    $('duoState').textContent = closed ? t.folded : t.unfolded;
  }
  const takeOver = () => { duoAuto = false; setFolded(!stage.classList.contains('closed')); };
  foldBtn.onclick = takeOver; $('duoDevice').onclick = takeOver;
  new IntersectionObserver(es => duoVisible = es[0].isIntersecting, {threshold: .4}).observe(stage);
  setInterval(() => { if (duoAuto && duoVisible && !document.hidden) setFolded(!stage.classList.contains('closed')); }, 3200);
  document.querySelector('.duo-switch').onclick = e => {
    const c = e.target.closest('.chip'); if (!c || c.getAttribute('aria-pressed') === 'true') return;
    document.querySelectorAll('.duo-switch .chip').forEach(b => b.setAttribute('aria-pressed', b === c));
    const theme = c.dataset.theme, imgs = stage.querySelectorAll('img');
    imgs.forEach(img => img.classList.add('fade'));
    setTimeout(() => imgs.forEach(img => {
      img.onload = () => img.classList.remove('fade');
      img.src = `${base}img/duo-${img.classList.contains('closed') ? 'closed' : 'open'}-${theme}.jpg`;
    }), 300);
  };

  // Reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), {threshold: .15});
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
})();
