{
  const $ = id => document.getElementById(id);

  const move = document.documentElement.classList.contains('move');
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  // ---------- hero film ----------
  const hero = $('heroFilm'), top = document.querySelector('.hero');
  if (!move) { hero.removeAttribute('autoplay'); hero.pause(); }

  // ---------- exploded robot (isometric SVG) ----------
  const C = .866, S = .5;
  const pt = (x, y, z) => [(x - y) * C, (x + y) * S - z];
  const poly = (pts, fill) => `<polygon points="${pts.map(p => pt(...p).map(n => n.toFixed(1)).join()).join(' ')}" fill="${fill}"/>`;
  // box: [top, left face, right face]
  const box = (x, y, z, w, d, h, [t, l, r]) =>
    poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], l) +
    poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], r) +
    poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], t);
  const cyl = (x, y, z, r, h, [t, , s]) => {
    const [cx, cy] = pt(x, y, z), a = r * 1.2247, b = r * .7071;
    return `<path d="M${cx - a} ${cy - h}v${h}a${a} ${b} 0 0 0 ${2 * a} 0v${-h}z" fill="${s}"/><ellipse cx="${cx}" cy="${cy - h}" rx="${a}" ry="${b}" fill="${t}"/>`;
  };
  // drawing on the long side of the robot (plane y = constant)
  const side = (y, svg) => { const [ox, oy] = pt(0, y, 0); return `<g transform="matrix(${C} ${S} 0 -1 ${ox} ${oy})">${svg}</g>`; };
  const wheel = (x, z, r) => side(126, `<circle cx="${x}" cy="${z}" r="${r}" fill="#0b0f13"/>`) + side(138, `<circle cx="${x}" cy="${z}" r="${r}" fill="#1d252d"/><circle cx="${x}" cy="${z}" r="${r * .55}" fill="#a9b3bd"/><circle cx="${x}" cy="${z}" r="${r * .2}" fill="#1d252d"/>`);

  const steel = ['#c9d2d8', '#8f9ca6', '#6d7a85'], dark = ['#3a4651', '#27313a', '#1a2129'],
        gold = ['#f0c46a', '#cf9b3c', '#a87826'], board = ['#a9d3ca', '#5e9c90', '#467c72'], shell = ['#f6f8f9', '#d5dce0', '#aeb9c0'];
  const parts = [
    { name: 'Drive unit', text: 'Two motors turn the main wheels. Small wheels keep the load stable.', z: 0,
      svg: box(0, 0, 14, 210, 138, 10, dark) + cyl(80, 45, 24, 16, 16, steel) + cyl(130, 45, 24, 16, 16, steel) + wheel(26, 12, 13) + wheel(105, 18, 25) + wheel(184, 12, 13) },
    { name: 'Battery', text: 'The heaviest part sits low, which helps the robot stay steady in turns.', z: 26,
      svg: box(45, 28, 0, 120, 84, 24, gold) + box(62, 45, 24, 14, 14, 5, dark) + box(62, 78, 24, 14, 14, 5, dark) + box(100, 42, 24, 48, 54, 2, shell) },
    { name: 'Controller', text: 'The computer reads the sensors and plans the route.', z: 54,
      svg: box(30, 18, 0, 150, 100, 4, board) + box(80, 48, 4, 40, 40, 7, dark) + box(45, 32, 4, 20, 12, 6, steel) + box(140, 32, 4, 20, 12, 6, steel) + box(45, 92, 4, 60, 9, 8, dark) + box(140, 70, 4, 22, 34, 6, gold) },
    { name: 'Body', text: 'The shell protects the electronics. A laser scanner looks out through the dark band.', z: 26,
      svg: box(-4, -4, 0, 218, 146, 46, shell) +
        poly([[-4, 142, 22], [214, 142, 22], [214, 142, 32], [-4, 142, 32]], '#1a2129') + poly([[214, -4, 22], [214, 142, 22], [214, 142, 32], [214, -4, 32]], '#11161c') +
        '<g class="glow">' + poly([[-4, 142, 5], [214, 142, 5], [214, 142, 9], [-4, 142, 9]], '#5fc4b1') + poly([[214, -4, 5], [214, 142, 5], [214, 142, 9], [214, -4, 9]], '#46a593') + '</g>' +
        cyl(105, 69, 46, 40, 0, dark) },
    { name: 'Lifting deck', text: 'The deck rises under a shelf and carries it to the picking station.', z: 72,
      svg: cyl(105, 69, 0, 32, 10, steel) + box(12, 10, 10, 186, 118, 8, dark) + box(24, 22, 18, 162, 12, 2, gold) + box(24, 104, 18, 162, 12, 2, gold) }
  ];
  const svg = $('robot'), bar = $('parts'), text = $('partText'), inside = $('inside');
  svg.innerHTML = '<ellipse id="shade" cx="230" cy="545" rx="190" ry="72" fill="#1f423c" opacity=".55"/>' + parts.map(p => `<g class="part">${p.svg}</g>`).join('');
  const groups = [...svg.querySelectorAll('.part')], shade = $('shade'), lift = [0, 58, 122, 240, 296];
  let chosen = null, open = 0, goal = 0, ticking = false;

  // open: 0 = assembled, 1 = pulled apart
  const place = t => {
    const base = 372 + 103 * t;
    groups.forEach((g, i) => g.setAttribute('transform', `translate(229 ${(base - parts[i].z - lift[i] * t).toFixed(1)})`));
    shade.setAttribute('cy', base + 92);
  };
  const step = () => {
    open += (goal - open) * .16;
    if (Math.abs(goal - open) < .002) open = goal;
    place(open);
    if (open !== goal) requestAnimationFrame(step); else ticking = false;
  };
  const pullTo = t => { goal = t; if (!ticking) { ticking = true; requestAnimationFrame(step); } };
  const choose = (i, idle) => {
    if (i < 0) text.textContent = idle;
    if (chosen === i) return;
    chosen = i;
    groups.forEach((g, k) => g.style.opacity = i < 0 || k === i ? 1 : .2);
    [...bar.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    if (i < 0) return;
    text.textContent = parts[i].text;
    const b = bar.children[i];
    bar.scrollTo({ left: b.offsetLeft - bar.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: move ? 'smooth' : 'auto' });
  };
  bar.innerHTML = parts.map(p => `<button type="button" aria-pressed="false">${p.name}</button>`).join('');

  // Scroll story: open the robot (0-25%), show each part (25-90%), close it again.
  // Short screens and visitors who ask for less motion get the open robot with plain buttons.
  const FROM = .25, TO = .9, tall = matchMedia('(min-height: 560px)');
  let pinned = false;
  const setPin = () => {
    pinned = move && tall.matches;
    document.documentElement.classList.toggle('pinned', pinned);
    if (!pinned) { goal = open = .95; place(open); choose(-1, 'Choose a part to see what it does.'); }
  };
  const story = () => {
    if (!pinned) return;
    const r = inside.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight), 0, 1);
    if (p < FROM) { pullTo(clamp(p / FROM * 1.15, 0, 1)); choose(-1, 'Keep scrolling to take this robot apart.'); }
    else if (p < TO) { pullTo(1); choose(Math.min(4, Math.floor((p - FROM) / (TO - FROM) * 5))); }
    else { pullTo(1 - (p - TO) / (1 - TO)); choose(-1, 'Closed again, and the viewer knows how it works.'); }
  };
  [...bar.children].forEach((b, i) => b.onclick = () => {
    if (!pinned) return choose(i);
    const y = scrollY + inside.getBoundingClientRect().top, len = inside.offsetHeight - innerHeight;
    scrollTo({ top: y + len * (FROM + (i + .5) / 5 * (TO - FROM)), behavior: 'smooth' });
  });

  // ---------- scroll: robot story, hero drift, phone bar ----------
  const dock = $('dock'), contact = $('contact');
  let queued = false;
  const onScroll = () => {
    queued = false;
    story();
    if (move && scrollY < innerHeight * 1.2) hero.style.transform = `translate3d(0,${(scrollY * .22).toFixed(1)}px,0) scale(${(1 + scrollY / innerHeight * .06).toFixed(4)})`;
    dock.classList.toggle('up', top.getBoundingClientRect().bottom < innerHeight * .45 && contact.getBoundingClientRect().top > innerHeight * .75);
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  tall.addEventListener('change', () => { setPin(); ask(); });
  setPin(); place(open); onScroll();

  // ---------- things that appear on scroll ----------
  if (move) {
    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-in], .steps').forEach(el => seen.observe(el));
  }

  // ---------- films: silent preview while visible, full film on tap ----------
  const screens = [...document.querySelectorAll('.screen')];
  const saving = navigator.connection && navigator.connection.saveData;
  const preview = new IntersectionObserver(es => es.forEach(({ target: s, isIntersecting: on }) => {
    const v = s.firstElementChild;
    if (s.classList.contains('on')) { if (!on && !document.fullscreenElement) v.pause(); return; }
    if (on) { if (!v.src) v.src = v.dataset.loop; v.play().catch(() => {}); } else v.pause();
  }), { threshold: .6 });
  screens.forEach(s => {
    const v = s.firstElementChild;
    if (move && !saving) preview.observe(s);
    s.querySelector('.play').onclick = () => {
      s.classList.add('on');
      v.loop = false; v.controls = true; if ('sound' in s.dataset) v.muted = false;
      v.src = s.dataset.phone && matchMedia('(max-width:860px)').matches ? s.dataset.phone : s.dataset.film;
      v.play().catch(() => {}); v.focus();
      screens.forEach(o => { if (o !== s && o.classList.contains('on')) o.firstElementChild.pause(); });
    };
  });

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
