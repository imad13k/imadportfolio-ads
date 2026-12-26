{
  const $ = id => document.getElementById(id), v = $('v'), screen = $('screen');
  const move = document.documentElement.classList.contains('move'), saving = navigator.connection && navigator.connection.saveData;

  // silent preview while visible; the full film, with sound, on tap
  const play = t => {
    if (!screen.classList.contains('on')) {
      screen.classList.add('on');
      v.loop = false; v.muted = false; v.controls = true;
      v.src = matchMedia('(max-width:860px)').matches ? v.dataset.phone : v.dataset.film;
    }
    const go = () => { v.currentTime = t; };
    if (v.readyState) go(); else if (t) v.addEventListener('loadedmetadata', go, { once: true });
    v.play().catch(() => {});
    v.focus({ preventScroll: true });
  };
  $('play').onclick = () => play(0);
  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    play(+b.dataset.t);
    screen.scrollIntoView({ behavior: move ? 'smooth' : 'auto', block: 'start' });
  });
  if (move && !saving) new IntersectionObserver(([e]) => {
    if (screen.classList.contains('on')) return;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.loop; v.play().catch(() => {}); } else v.pause();
  }, { threshold: .4 }).observe(screen);

  const box = $('compare');
  box.querySelector('input').oninput = e => box.style.setProperty('--x', e.target.value + '%');

  if (move) {
    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-in]').forEach(el => seen.observe(el));
  }
}
