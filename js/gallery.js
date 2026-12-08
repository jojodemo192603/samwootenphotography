// Lightbox for [data-gallery] grids: click a photo to view large, arrows/Esc to navigate.
(() => {
  const box = document.querySelector('dialog.lightbox');
  if (!box) return;
  const img = box.querySelector('img');
  let list = [], i = 0;
  const show = n => { i = (n + list.length) % list.length; img.src = list[i].href; img.alt = list[i].querySelector('img').alt; };
  document.querySelectorAll('[data-gallery]').forEach(g => g.addEventListener('click', ev => {
    const a = ev.target.closest('a.tile');
    if (!a) return;
    ev.preventDefault();
    list = [...g.querySelectorAll('a.tile')];
    show(list.indexOf(a));
    box.showModal();
  }));
  box.querySelector('.lb-close').onclick = () => box.close();
  box.querySelector('.lb-prev').onclick = () => show(i - 1);
  box.querySelector('.lb-next').onclick = () => show(i + 1);
  box.addEventListener('click', ev => { if (ev.target === box) box.close(); });
  document.addEventListener('keydown', ev => {
    if (!box.open) return;
    if (ev.key === 'ArrowLeft') show(i - 1);
    if (ev.key === 'ArrowRight') show(i + 1);
  });
})();
