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
