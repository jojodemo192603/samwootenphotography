// Client galleries. Nothing is listed and no password is sent anywhere: what the client types is hashed in the
// browser into the name of the private folder their photos live in. Must match tools/gallery.py.
// - Emailed link (#KEY) + shoot date -> the gallery folder.
// - No link: email address + shoot date -> a pointer folder that holds the key.
(() => {
  const box = document.getElementById('gallery'), api = box.dataset.api;
  const form = document.getElementById('code-form'), msg = document.getElementById('code-msg');
  const dlg = document.querySelector('dialog.lightbox');
  const clean = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  // '9/4/26', '09-04-2026' or '09042026' -> '09042026'; '' if it isn't a date.
  const normDate = s => {
    let p = s.match(/\d+/g) || [];
    if (p.length === 1 && p[0].length === 8) p = [p[0].slice(0, 2), p[0].slice(2, 4), p[0].slice(4)];
    if (p.length !== 3) return '';
    const out = p[0].padStart(2, '0') + p[1].padStart(2, '0') + (p[2].length === 2 ? '20' + p[2] : p[2]);
    return out.length === 8 ? out : '';
  };
  const sha = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))]
    .map(b => b.toString(16).padStart(2, '0')).join('');
  const manifest = async id => {
    const r = await fetch(`${api}/${id}/manifest.json`).catch(() => null);
    return r && r.ok ? r.json() : (r && r.status === 404 ? null : undefined);  // null: no such gallery, undefined: storage unreachable
  };
  const linkKey = clean(location.hash);
  const size = b => b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(b / 1e6)) + ' MB';
  const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  let base = '', photos = [], zips = [], title = '';

  async function shareLink(btn) {
    const label = btn.textContent;
    try {
      if (navigator.share) return await navigator.share({ title, url: location.href });
      await navigator.clipboard.writeText(location.href);
      btn.textContent = 'Link copied';
    } catch (e) {
      if (e.name === 'AbortError') return;
      btn.textContent = 'Copy the page address';
    }
    setTimeout(() => { btn.textContent = label; }, 2500);
  }

  async function open() {
    msg.textContent = '';
    const date = normDate(form.date.value);
    if (!date) { msg.textContent = 'Please enter the shoot date as MM/DD/YYYY.'; return; }
    let key = linkKey;
    if (!key) {
      const found = await manifest(await sha(`sw-find:${form.email.value.trim().toLowerCase()}:${date}`));
      if (found === undefined) { msg.textContent = 'The gallery is not reachable right now. Please try again in a minute.'; return; }
      key = found && found.key;
    }
    const id = key && await sha(`sw-gallery:${key}:${date}`);
    const g = id && await manifest(id);
    if (!g) {
      msg.textContent = g === undefined && id ? 'The gallery is not reachable right now. Please try again in a minute.'
        : linkKey ? "That date didn't open this gallery. Check it and try again."
        : "That email and date didn't open a gallery. Check them and try again.";
      return;
    }
    base = `${api}/${id}`;
    title = g.name + ' | Sam Wooten Photography';
    document.title = title;
    history.replaceState(null, '', '#' + key);
    document.getElementById('g-name').textContent = g.name;
    document.getElementById('g-meta').textContent = [g.date, g.photos.length + ' photographs'].filter(Boolean).join(' · ');

    const share = el('button', { className: 'btn outline', type: 'button', onclick: () => shareLink(share) }, 'Share gallery');
    document.getElementById('g-actions').replaceChildren(...g.zips.map((z, i) => el('a', {
      className: 'btn', href: `${base}/z/${encodeURIComponent(z.f)}?dl=${encodeURIComponent(z.f)}`,
    }, (g.zips.length > 1 ? `Download part ${i + 1} of ${g.zips.length}` : 'Download all photos') + ` (${size(z.bytes)})`)),
      // Previews-only gallery: the full-resolution files stay in the photographer's album, opened in a new tab.
      ...[[g.link, 'Download all photos'], [g.link2, 'Second shooter download'],
        // Photos added after delivery, as their own zip, so the client doesn't download the whole gallery again.
        [g.added && `${base}/z/${encodeURIComponent(g.added.f)}?dl=${encodeURIComponent(g.added.f)}`, g.added && `Download new photos only (${size(g.added.bytes)})`]].filter(l => l[0])
        .map(([href, label], i) => el('a', { className: i ? 'btn outline' : 'btn', href, target: '_blank', rel: 'noopener' }, label)), share);
    dl.hidden = !g.zips.length;

    zips = g.zips;
    photos = g.photos.map(p => ({ ...p, big: `${base}/p/${p.n}.jpg` }));
    box.querySelector('.cg').replaceChildren(...photos.map((p, i) => {
      const a = el('a', { className: 'tile', href: p.big }, el('img', {
        src: `${base}/t/${p.n}.jpg`, width: p.w, height: p.h, loading: 'lazy', decoding: 'async', alt: `${g.name}, photograph ${i + 1}`,
      }));
      a.style.setProperty('--r', (p.w / p.h).toFixed(3));
      return a;
    }));
    document.getElementById('unlock').hidden = true;
    box.hidden = false;
  }

  form.addEventListener('submit', ev => { ev.preventDefault(); open(); });
  if (linkKey) {  // arrived from the emailed link: only the shoot date is needed
    form.email.hidden = true;
    form.email.required = false;
    document.getElementById('unlock-intro').textContent = 'Enter your shoot date to open your photographs.';
  }

  // Download and Share for the photo open in the viewer (site.js runs the viewer itself).
  const current = () => photos.find(p => p.big === dlg.querySelector('img').src);
  const dl = el('button', { type: 'button', onclick: () => {
    const p = current();  // the original is cut out of the zip part that holds it
    location.href = `${base}/z/${encodeURIComponent(zips[p.z].f)}?dl=${encodeURIComponent(p.f)}&off=${p.o}&len=${p.l}`;
  } }, 'Download');
  const sh = el('button', {
    type: 'button',
    onclick: async () => {
      const p = current();
      try {
        // Shares the screen-size copy: quick to fetch and plenty for texts and Instagram. Download gives the original.
        const file = new File([await (await fetch(p.big)).blob()], p.f.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' });
        if (!navigator.canShare || !navigator.canShare({ files: [file] })) throw new Error('no file sharing');
        await navigator.share({ files: [file] });
      } catch (e) {
        if (e.name !== 'AbortError') shareLink(sh);
      }
    },
  }, 'Share');
  dlg.append(el('div', { className: 'lb-tools' }, dl, sh));
})();
