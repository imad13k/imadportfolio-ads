{
  const $ = id => document.getElementById(id);

  const move = document.documentElement.classList.contains('move');
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  // ---------- hero film ----------
  const hero = $('heroFilm'), top = document.querySelector('.hero');
  if (!move) { hero.removeAttribute('autoplay'); hero.pause(); }

  // ---------- machine that opens on scroll (54 frames of the 3D film, drawn on a canvas) ----------
  const LAST = 53, canvas = $('machine'), g = canvas.getContext('2d');
  // x, y: centre of the part in the picture (0 to 1), s: how close the camera goes
  const parts = [
    { name: 'Clamp', text: 'Steel arms lock the mould shut before the plastic comes in.', x: .285, y: .47, s: 1.7 },
    { name: 'Mould', text: 'Two halves meet here. The space between them is the cup.', x: .42, y: .47, s: 1.9 },
    { name: 'Heated barrel', text: 'Heater bands melt the grains while a screw moves them forward.', x: .585, y: .46, s: 1.9 },
    { name: 'Hopper', text: 'The plastic grains wait here and fall onto the screw.', x: .703, y: .35, s: 1.9 },
    { name: 'Drive', text: 'It turns the screw, then pushes the melt into the mould.', x: .8, y: .41, s: 1.8 }
  ];
  const bar = $('parts'), text = $('partText'), inside = $('inside'), frames = [];
  let full = null, chosen = null, asked = false, ticking = false;
  const cam = { f: 0, x: .5, y: .5, s: 1 }, to = { f: 0, x: .5, y: .5, s: 1 };

  const load = () => {
    if (asked) return; asked = true;
    const get = (src, done) => { const i = new Image(); i.onload = done; i.src = src; return i; };
    full = get('assets/open/full.webp', () => paint());
    // every fourth frame first, so the machine can already move on a slow connection
    const order = [...Array(LAST + 1).keys()].sort((a, b) => (a % 4 > 0) - (b % 4 > 0) || a - b);
    const from = pinned ? order : [LAST];
    from.forEach(n => { frames[n] = get(`assets/open/${String(n).padStart(2, '0')}.webp`, () => { if (Math.abs(n - cam.f) < 4) paint(); }); });
  };
  const ready = i => i && i.complete && i.naturalWidth;
  const nearest = n => { for (let d = 0; d <= LAST; d++) { if (ready(frames[n - d])) return frames[n - d]; if (ready(frames[n + d])) return frames[n + d]; } return null; };
  const paint = () => {
    const n = Math.round(cam.f), img = n === LAST && ready(full) ? full : nearest(n);
    if (!img) return;
    const w = canvas.width, h = canvas.height, k = Math.max(w / 16, h / 9) * cam.s, iw = 16 * k, ih = 9 * k;
    const x = clamp(w / 2 - cam.x * iw, w - iw, 0), y = clamp(h * .46 - cam.y * ih, h - ih, 0);
    g.drawImage(img, x, y, iw, ih);
  };
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
    if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; paint(); }
  };
  const step = () => {
    let busy = false;
    for (const k in to) { const d = to[k] - cam[k]; if (Math.abs(d) > (k === 'f' ? .3 : .001)) { cam[k] += d * (k === 'f' ? .28 : .09); busy = true; } else cam[k] = to[k]; }
    paint();
    if (busy) requestAnimationFrame(step); else ticking = false;
  };
  const go = t => { Object.assign(to, t); if (!move) { Object.assign(cam, to); paint(); } else if (!ticking) { ticking = true; requestAnimationFrame(step); } };
  const choose = (i, idle) => {
    if (i < 0) text.textContent = idle;
    if (chosen === i) return;
    chosen = i;
    [...bar.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    if (i < 0) return;
    text.textContent = parts[i].text;
    const b = bar.children[i];
    bar.scrollTo({ left: b.offsetLeft - bar.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: move ? 'smooth' : 'auto' });
  };
  bar.innerHTML = parts.map(p => `<button type="button" aria-pressed="false">${p.name}</button>`).join('');
  // narrow screens already see the machine close up
  const near = i => { const { x, y, s } = parts[i]; return { f: LAST, x, y, s: canvas.width < canvas.height ? 1.05 : s }; };
  const wide = f => ({ f, x: canvas.width < canvas.height ? .36 : .5, y: .5, s: 1 });

  // Scroll story: open the machine (0-25%), show each part (25-92%), step back at the end.
  // Short screens and visitors who ask for less motion get the open machine with plain buttons.
  const FROM = .25, TO = .92, high = matchMedia('(min-height: 560px)');
  let pinned = false;
  const setPin = () => {
    pinned = move && high.matches;
    document.documentElement.classList.toggle('pinned', pinned);
    size();
    if (!pinned) { choose(-1, 'Choose a part to see what it does.'); go(wide(LAST)); }
  };
  const story = () => {
    const r = inside.getBoundingClientRect();
    if (r.top < innerHeight * 2.5 && r.bottom > 0) load();
    if (!pinned) return;
    const p = clamp(-r.top / (r.height - innerHeight), 0, 1);
    if (p < FROM) { choose(-1, p < FROM * .8 ? 'Keep scrolling to open the machine.' : 'Open. Now look at each part.'); go(wide(clamp(p / FROM * 1.2, 0, 1) * LAST)); }
    else if (p < TO) { const i = Math.min(4, Math.floor((p - FROM) / (TO - FROM) * 5)); choose(i); go(near(i)); }
    else { choose(-1, 'Your product can be explained like this.'); go(wide(LAST)); }
  };
  [...bar.children].forEach((b, i) => b.onclick = () => {
    if (!pinned) { choose(i); return go(near(i)); }
    const y = scrollY + inside.getBoundingClientRect().top, len = inside.offsetHeight - innerHeight;
    scrollTo({ top: y + len * (FROM + (i + .5) / 5 * (TO - FROM)), behavior: 'smooth' });
  });

  // ---------- scroll: machine story, menu, phone bar ----------
  const menu = document.querySelector('nav');
  const dock = $('dock'), contact = $('contact');
  let queued = false;
  const onScroll = () => {
    queued = false;
    story();
    menu.classList.toggle('solid', scrollY > innerHeight * .5);
    dock.classList.toggle('up', top.getBoundingClientRect().bottom < innerHeight * .45 && contact.getBoundingClientRect().top > innerHeight * .75);
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { size(); ask(); });
  high.addEventListener('change', () => { setPin(); ask(); });
  setPin(); onScroll();

  // ---------- things that appear on scroll ----------
  if (move) {
    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-in], .steps').forEach(el => seen.observe(el));
  }

  // ---------- films: silent preview while visible ----------
  const saving = navigator.connection && navigator.connection.saveData;
  if (move && !saving) {
    const preview = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => {
      if (on && !player.open) { if (!v.src) v.src = v.dataset.loop; v.play().catch(() => {}); } else v.pause();
    }), { threshold: .5 });
    document.querySelectorAll('.screen video').forEach(v => preview.observe(v));
  }

  // ---------- film viewer. Each film has its own link: /#watch-timber-saw ----------
  const player = $('player'), video = $('pVideo'), list = [...document.querySelectorAll('.play')];
  let now = -1, pushed = false;
  // what the viewer says about each film: moments are [name, second]
  const about = {
    "carbosoil": { "about": "Two blocks of desert sand get the same rain, one plain and one mixed with Carbosoil. The film goes underground to show where the water stays, while the data sheet builds itself on screen.", "note": "Unofficial concept, not made for or approved by the company.", "moments": [ [ "Two soils", 0 ], [ "The material", 6 ], [ "Same rain", 10.5 ], [ "Where water goes", 16 ], [ "Water held", 20 ], [ "Results", 27 ] ], "facts": [ [ "Type", "Technical film with animated data" ], [ "Length", "30 seconds" ], [ "Format", "Full HD, 16:9" ], [ "Sound", "Music and rain" ], [ "Made with", "Blender, Python, Claude (AI assistant)" ] ], "more": "The water effect is exaggerated to show the idea. The figures come from terraxy.com." },
    "injection-moulding": { "about": "A cutaway follows red plastic grains through a concept machine: they melt, fill a mould, cool and come out as cups. Each step has a name and one sentence.", "moments": [ [ "The machine", 5 ], [ "Parts", 11.5 ], [ "Melt", 15.3 ], [ "Collect", 23.8 ], [ "Lock", 29.3 ], [ "Fill", 34.8 ], [ "Cool", 42.3 ], [ "Release", 47.3 ] ], "facts": [ [ "Type", "Machine explainer" ], [ "Length", "1 minute 3 seconds" ], [ "Format", "Full HD, 16:9" ], [ "Sound", "English voice-over, music, machine sounds" ], [ "Made with", "Bob (3D modeller and renderer), Claude (AI assistant)" ] ], "more": "Concept machine. Some parts are simplified." },
    "timber-saw": { "about": "A cross-cut line scans a board, finds the knot, cuts it out and sorts the good wood. The film also gives a buyer the sizes, the saw unit and a data sheet.", "moments": [ [ "Drawing", 8 ], [ "Scanner", 15 ], [ "Saw unit", 21 ], [ "The cut", 27 ], [ "Sorting", 32.5 ], [ "Exploded view", 39 ], [ "Data", 47.5 ] ], "facts": [ [ "Type", "Technical product film" ], [ "Length", "60 seconds" ], [ "Format", "Full HD, 16:9" ], [ "Sound", "Music and machine sounds" ], [ "Made with", "Blender, Claude (AI assistant), ElevenLabs Music, FFmpeg" ] ], "more": "Concept machine. ", "link": [ "timber-saw/", "See how it was made" ] },
    "tlemcen": { "about": "The history of an Algerian city in one camera move: from the Lalla Setti cliffs and the Roman outpost of Pomaria to the great siege that ended in 1307. The city builds itself as the camera passes.", "moments": [ [ "Lalla Setti", 5 ], [ "Pomaria", 7.5 ], [ "Tagrart, 1082", 12.5 ], [ "Capital, 1236", 15 ], [ "The siege", 22.5 ], [ "The city endures", 30 ], [ "Title", 36 ] ], "facts": [ [ "Type", "3D title film" ], [ "Length", "40 seconds" ], [ "Format", "HD, 16:9" ], [ "Sound", "No sound here" ], [ "Text", "English and Arabic" ], [ "Made with", "Blender, After Effects" ] ] },
    "ombrelune": { "about": "A night cream told as an eclipse. A black box opens like a flower, silk circles the jar, then light bursts around the lid and shows the cream. The jar lands on dark water under a black moon.", "note": "Concept film. Ombrélune is an invented brand, not a real product.", "moments": [ [ "The box", 0 ], [ "Silk", 3.5 ], [ "The lid", 6.5 ], [ "The name", 7.75 ], [ "Eclipse", 9 ], [ "On water", 12.5 ] ], "facts": [ [ "Type", "Vertical beauty film" ], [ "Length", "18 seconds" ], [ "Format", "Full HD, 9:16" ], [ "Sound", "Original sound, AI voice" ], [ "Made with", "Bob (3D modeller), Blender, Claude (AI assistant), voice from ElevenLabs" ] ] },
    "lexquise": { "about": "A slow film for a blackcurrant soda. The bottle floats in window light, the camera moves close to the label and the drops, then the fruit joins it.", "note": "Unofficial concept, not made for or approved by the brand.", "moments": [ [ "The bottle", 0 ], [ "The label", 4.6 ], [ "On the stand", 7.5 ], [ "The drops", 11.7 ], [ "The fruit", 14.6 ], [ "Logo", 19 ] ], "facts": [ [ "Type", "Vertical product film" ], [ "Length", "22 seconds" ], [ "Format", "Full HD, 9:16" ], [ "Sound", "Original music" ], [ "Made with", "Blender, Claude (AI assistant), music from Magnific" ] ] } };
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const seek = t => { const go = () => { video.currentTime = t; }; if (video.readyState) go(); else video.addEventListener('loadedmetadata', go, { once: true }); video.play().catch(() => {}); };
  const put = i => {
    now = (i + list.length) % list.length;
    shareReset();
    const b = list[now], f = b.closest('figure'), d = about[b.dataset.id];
    $('pTitle').textContent = f.querySelector('b').textContent;
    $('pText').textContent = d.about;
    $('pNote').textContent = d.note || '';
    $('pMore').textContent = d.more || '';
    if (d.link) { const a = document.createElement('a'); [a.href, a.textContent] = d.link; $('pMore').append(a); }
    $('pMoments').replaceChildren(...d.moments.map(([name, t]) => { const m = document.createElement('button'); m.type = 'button'; m.innerHTML = `<span>${clock(t)}</span>${name}`; m.onclick = () => seek(t); return m; }));
    $('pFacts').innerHTML = d.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    player.classList.toggle('vertical', f.classList.contains('tall'));
    document.querySelector('.about').scrollTop = document.querySelector('.room').scrollTop = 0;
    video.poster = f.querySelector('video').poster;
    video.src = matchMedia('(max-width:860px)').matches ? b.dataset.phone : b.dataset.film;
    video.play().catch(() => {});
  };
  const show = i => {
    document.querySelectorAll('.screen video').forEach(v => v.pause());
    hero.pause();
    if (!player.open) { player.showModal(); document.documentElement.style.overflow = 'hidden'; }
    put(i);
  };
  const link = () => '#watch-' + list[now].dataset.id;
  const open = i => { show(i); history.pushState(null, '', link()); pushed = true; };
  const turn = d => { put(now + d); history.replaceState(null, '', link()); };
  // the browser's Back button also closes the film
  const shut = () => { if (pushed) history.back(); else { history.replaceState(null, '', location.pathname); player.close(); } };
  player.addEventListener('close', () => {
    video.pause(); video.removeAttribute('src'); video.load();
    document.documentElement.style.overflow = ''; pushed = false;
    if (move) hero.play().catch(() => {});
    document.querySelectorAll('.screen video').forEach(v => { const r = v.getBoundingClientRect(); if (v.src && r.bottom > 0 && r.top < innerHeight) v.play().catch(() => {}); });
  });
  player.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  player.addEventListener('click', e => { if (e.target === player) shut(); });
  $('pClose').onclick = shut; $('pPrev').onclick = () => turn(-1); $('pNext').onclick = () => turn(1);
  // Share: the phone's own share menu, or copy the link. The link is always shown, so it can also be copied by hand.
  let shareTimer;
  const shareReset = () => { clearTimeout(shareTimer); $('pShareText').textContent = 'Share film'; $('pLink').hidden = true; };
  $('pShare').onclick = async () => {
    const url = location.origin + location.pathname + link(), title = $('pTitle').textContent, box = $('pLink');
    shareReset();
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      try { await navigator.share({ title, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    box.value = url; box.hidden = false; box.focus({ preventScroll: true }); box.select(); box.setSelectionRange(0, url.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    if (!ok && navigator.clipboard) {
      // some browsers wait for a permission answer that never comes
      ok = await Promise.race([navigator.clipboard.writeText(url).then(() => true, () => false), new Promise(r => setTimeout(r, 1500, false))]);
    }
    if (box.hidden || box.value !== url) return;
    $('pShareText').textContent = ok ? 'Link copied' : 'Copy this link';
    if (ok) shareTimer = setTimeout(() => { $('pShareText').textContent = 'Share film'; }, 2500);
  };
  $('pAsk').onclick = e => {
    e.preventDefault();
    const m = $('fMsg'), name = $('pTitle').textContent;
    if (!m.value.trim()) m.value = `I would like a film like "${name}" for: `;
    history.replaceState(null, '', location.pathname); player.close();
    contact.scrollIntoView({ behavior: move ? 'smooth' : 'auto' }); $('fName').focus({ preventScroll: true });
  };
  const fromLink = () => {
    const i = list.findIndex(b => location.hash === '#watch-' + b.dataset.id);
    if (i >= 0) { if (i !== now || !player.open) show(i); } else if (player.open) player.close();
  };
  addEventListener('popstate', fromLink);
  list.forEach((b, i) => b.onclick = () => open(i));
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => open(list.findIndex(p => p.dataset.id === b.dataset.open)));
  canvas.onclick = () => open(list.findIndex(p => p.dataset.id === 'injection-moulding'));
  fromLink();

  // On phones the package row opens on the recommended one
  const row = $('packRow'), pick = row.querySelector('.pick');
  if (row.scrollWidth > row.clientWidth) row.scrollLeft = pick.offsetLeft - row.offsetLeft - (row.clientWidth - pick.offsetWidth) / 2;

  // ---------- contact: opens the visitor's email app ----------
  document.querySelectorAll('[data-pack]').forEach(a => a.addEventListener('click', () => { $('fPack').value = a.dataset.pack; }));
  $('ask').onsubmit = e => {
    e.preventDefault();
    const v = id => $(id).value.trim(), co = v('fCo');
    const subject = `3D product film${co ? ' for ' + co : ''}`;
    const body = `Hello Imad,\n\n${v('fMsg')}\n\nPackage: ${v('fPack')}\n\n${v('fName')}${co ? '\n' + co : ''}`;
    location.href = `mailto:khaldimad013@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    $('formNote').textContent = 'If your email app did not open, write to khaldimad013@gmail.com.';
  };
}
