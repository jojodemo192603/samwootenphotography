// Site behaviour: entrances, the lens slideshow, the show finder, the photo viewer.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Entrances: stagger the children of each [data-reveal] block, wipe [data-wipe] photos, rise wall tiles.
  document.querySelectorAll('[data-reveal]').forEach(b => [...b.children].forEach((c, i) => c.style.setProperty('--i', i)));
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    io.unobserve(en.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal], .grid .tile').forEach(el => io.observe(el));

  // Home slideshows: each column crossfades through its photographs, one column at a time.
  if (!reduce) document.querySelectorAll('.slides').forEach((box, n) => {
    const imgs = [...box.querySelectorAll('img')];
    if (imgs.length < 2) return;
    let i = 0;
    setTimeout(() => setInterval(() => { imgs[i].classList.remove('on'); i = (i + 1) % imgs.length; imgs[i].classList.add('on'); }, 5400), n * 1800);
  });

  // Show finder: filter Diamond Back albums as you type.
  const input = document.querySelector('[data-finder]');
  if (input) {
    const box = input.closest('.finder').querySelector('.finder-list');
    const items = [...box.querySelectorAll('li')];
    const none = box.querySelector('.none');
    const more = box.querySelector('[data-more]');
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      box.classList.toggle('searching', !!q);
      let hits = 0;
      items.forEach(li => { const m = !q || li.textContent.toLowerCase().includes(q); li.classList.toggle('miss', !m); hits += m; });
      none.hidden = hits > 0;
      more.hidden = !!q || box.classList.contains('all');
    });
    more.addEventListener('click', () => { box.classList.add('all'); more.hidden = true; });
  }

  // Photo viewer for [data-gallery] walls.
  const dlg = document.querySelector('dialog.lightbox');
  if (dlg) {
    const im = dlg.querySelector('img');
    let list = [], k = 0;
    const show = n => { k = (n + list.length) % list.length; im.src = list[k].href; im.alt = list[k].querySelector('img').alt; };
    document.querySelectorAll('[data-gallery]').forEach(g => g.addEventListener('click', ev => {
      const a = ev.target.closest('a.tile');
      if (!a) return;
      ev.preventDefault();
      list = [...g.querySelectorAll('a.tile')];
      show(list.indexOf(a));
      dlg.showModal();
    }));
    dlg.querySelector('.lb-close').onclick = () => dlg.close();
    dlg.querySelector('.lb-prev').onclick = () => show(k - 1);
    dlg.querySelector('.lb-next').onclick = () => show(k + 1);
    dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); });
    document.addEventListener('keydown', ev => {
      if (!dlg.open) return;
      if (ev.key === 'ArrowLeft') show(k - 1);
      if (ev.key === 'ArrowRight') show(k + 1);
    });
  }
})();

// Highlight reels: always moving; drag, swipe or side-scroll to push them forwards or backwards.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // the first photos load with the page, the rest right after it, so nothing is blank when it scrolls in
  addEventListener('load', () => document.querySelectorAll('.reel img[loading=lazy]').forEach(i => { i.loading = 'eager'; }));
  document.querySelectorAll('.reel-track').forEach(track => {
    track.classList.add('live');
    const BASE = track.closest('.back') ? -42 : 42;   // resting speed, px per second: leftwards, or rightwards for a .back row
    let x = 0, v = 0, period = 1, last = performance.now();
    const reading = track.closest('.reviews') && matchMedia('(hover: hover)').matches;   // reviews hold still while a mouse is on them
    let down = false, px = 0, moved = 0, lastMove = 0;
    const measure = () => { period = Math.max(1, (track.scrollWidth + 10) / 2); };
    measure(); addEventListener('resize', measure); addEventListener('load', measure);
    const frame = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!down) { x -= ((reading && track.matches(':hover') ? 0 : BASE) + v) * dt; v *= Math.pow(0.12, dt); if (Math.abs(v) < 2) v = 0; }
      x = ((x % period) - period) % period;          // keep within one loop
      track.style.transform = `translate3d(${x}px,0,0)`;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    track.addEventListener('pointerdown', ev => { down = true; px = ev.clientX; moved = 0; v = 0; lastMove = performance.now(); });
    addEventListener('pointermove', ev => {
      if (!down) return;
      const dx = ev.clientX - px, now = performance.now(); px = ev.clientX;
      x += dx; moved += Math.abs(dx);
      v = -dx / Math.max(0.008, (now - lastMove) / 1000) * 0.9;   // a flick carries on, then eases back to resting speed
      lastMove = now;
    });
    const up = () => { if (down && performance.now() - lastMove > 120) v = 0; down = false; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    // a drag is not a tap: don't open the photo viewer after one
    track.addEventListener('click', ev => { if (moved > 8) { ev.preventDefault(); ev.stopPropagation(); } }, true);
    track.addEventListener('dragstart', ev => ev.preventDefault());
    track.addEventListener('wheel', ev => {
      if (Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;     // leave normal page scrolling alone
      ev.preventDefault(); x -= ev.deltaX; v = ev.deltaX * 6;
    }, { passive: false });
  });
})();
