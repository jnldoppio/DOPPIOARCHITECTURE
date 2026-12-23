/* =========================================================
   DOPPIO PLAYSHOP — moteur commun
   Lit window.PLAYSHOP (défini dans presentation.js) et construit
   la présentation : menu +, chapitres, modes d'affichage, navigation.

   À NE PAS OUVRIR PAR DOUBLE-CLIC : sous Windows, un fichier .js est
   alors lancé par « Windows Script Host » (erreur « window est indéfini »).
   C'est index.html qu'il faut ouvrir, dans le navigateur.
   ========================================================= */
(function () {
  'use strict';
  const P = window.PLAYSHOP;
  if (!P) { document.body.textContent = 'presentation.js introuvable.'; return; }
  const body = document.body;
  const CH = P.chapitres || [];
  const N = CH.length;
  /* « suite: true » : la page continue le chapitre précédent (même titre, même numéro, pas de ligne dans le menu) */
  const G = []; let ng = -1;
  CH.forEach((c, i) => { if (!c.suite || i === 0) ng++; G[i] = ng; });
  const NG = ng + 1;
  const HEAD = []; CH.forEach((c, i) => { if (HEAD[G[i]] === undefined) HEAD[G[i]] = i; });
  const titreDe = i => CH[HEAD[G[i]]].titre;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const paras = t => (Array.isArray(t) ? t : (t ? [t] : [])).map(x => x.startsWith('<') ? x : '<p>' + x + '</p>').join('');

  document.title = (P.projet || 'Présentation') + ' — Doppio';

  /* ---------- Squelette ---------- */
  /* nom du projet en haut à droite ; « entete: false » dans presentation.js pour le masquer */
  const head = el('h1', 'ps-head' + (P.entete === false ? ' is-hidden' : ''), esc(P.projet));
  const toggle = el('button', 'ps-toggle', '<span></span><span></span>');
  toggle.setAttribute('aria-label', 'Ouvrir le sommaire');
  toggle.setAttribute('aria-expanded', 'false');

  const menu = el('nav', 'ps-menu'); menu.setAttribute('aria-label', 'Chapitres');
  const ol = el('ol');
  CH.forEach((c, i) => {
    if (HEAD[G[i]] !== i) return;              /* page de suite : pas de ligne dans le menu */
    const li = el('li');
    const a = el('a', '', '<span class="rl">' + esc(c.titre) + '</span><span class="rl rl2" aria-hidden="true">' + esc(c.titre) + '</span>');
    a.href = '#' + (c.id || 'c' + i); a.dataset.i = i;
    a.addEventListener('click', e => { e.preventDefault(); setMenu(false); go(i, 0); });
    li.appendChild(a); ol.appendChild(li);
  });
  menu.appendChild(ol);

  const chapters = el('main', 'ps-chapters');
  const foot = el('footer', 'ps-foot');
  const where = el('div', 'ps-where');
  const nav = el('div', 'ps-nav', '<button type="button">← Précédent</button><span></span><button type="button">Suivant →</button>');
  const progress = el('div', 'ps-progress', '<i></i>');
  foot.append(where, nav, progress);
  const hint = el('div', 'ps-hint', 'Molette ou flèches pour avancer');

  const lb = el('div', 'ps-lb', '<img alt=""><button class="ps-lb-close" aria-label="Fermer"><span></span><span></span></button><p class="ps-lb-cap"></p>');
  lb.hidden = true;

  body.append(head, toggle, menu, chapters, foot, lb);   /* plus d'invitation « molette ou flèches » */

  /* ---------- Chapitres ---------- */
  const state = []; // par chapitre : { mode, steps, step, figs, ... }

  CH.forEach((c, i) => {
    const sec = el('section', 'ps-ch'); sec.dataset.i = i; sec.id = c.id || 'c' + i;
    const stage = el('div', 'ps-stage');
    const mode = c.mode || 'slide';
    const media = el('div', 'ps-media m-' + ({ ouverture: 'single', fin: 'single' }[mode] || mode) + (c.legendes ? ' has-cap' : ''));
    const imgs = c.images || [];
    const st = { mode, step: 0, steps: 1, figs: [] };

    const fig = (im, k) => {
      const f = el('figure');
      const img = el('img'); img.src = im.src; img.alt = im.legende || ''; img.loading = (i < 2 || k < 2) ? 'eager' : 'lazy';
      img.dataset.k = k;
      f.appendChild(img);
      if (c.legendes && im.legende) f.appendChild(el('figcaption', '', esc(im.legende)));
      return f;
    };

    if (mode === 'slide' || mode === 'cover') {
      imgs.forEach((im, k) => { const f = fig(im, k); media.appendChild(f); st.figs.push(f); });
      st.steps = Math.max(1, imgs.length);
    } else if (mode === 'ouverture' || mode === 'fin') {
      if (imgs[0]) media.appendChild(fig(imgs[0], 0));
    } else if (mode === 'grid') {
      const g = el('div', 'ps-grid' + (c.carre ? ' is-carre' : ''));
      imgs.forEach((im, k) => { const f = fig(im, k); f.style.transitionDelay = (k * 50) + 'ms'; g.appendChild(f); });
      media.appendChild(g);
    } else if (mode === 'plan') {
      const box = el('div', 'ps-planbox' + (c.rond ? ' is-round' : ''));
      const img = el('img'); img.src = imgs[0] && imgs[0].src; img.alt = (imgs[0] && imgs[0].legende) || ''; img.dataset.k = 0;
      box.appendChild(img);
      (c.reperes || []).forEach((r, k) => {
        const pin = el('button', 'ps-pin', String(k + 1));
        pin.style.left = (r.x * 100) + '%'; pin.style.top = (r.y * 100) + '%';
        pin.dataset.k = k; pin.setAttribute('aria-label', r.titre || ('Repère ' + (k + 1)));
        box.appendChild(pin);
      });
      media.appendChild(box); st.box = box; st.img = img;
    } else if (mode === 'variantes') {
      /* plusieurs variantes d'une même vue, avec onglets (A / B / C…) */
      const V = c.variantes || [];
      const tabs = el('div', 'ps-tabs'); tabs.setAttribute('role', 'tablist');
      const frame = el('div', 'ps-vframe');
      V.forEach((v, k) => {
        const b = el('button', 'ps-tab', esc(v.onglet || v.titre || String(k + 1)));
        b.type = 'button'; b.dataset.k = k; b.setAttribute('role', 'tab');
        tabs.appendChild(b);
        const f = fig({ src: v.src, legende: v.legende || v.titre }, k);
        frame.appendChild(f); st.figs.push(f);
      });
      media.append(tabs, frame);
      st.steps = Math.max(1, V.length); st.tabs = [...tabs.children];
      c.images = V.map(v => ({ src: v.src, legende: v.legende || v.titre }));
    } else if (mode === 'compare') {
      const a = c.avant || {}, b = c.apres || {};
      const box = el('div', 'ps-cmp',
        '<img class="ps-before" src="' + esc(a.src) + '" alt="' + esc(a.legende || 'Avant') + '">' +
        '<img class="ps-after" src="' + esc(b.src) + '" alt="' + esc(b.legende || 'Après') + '">' +
        '<span class="ps-bar"></span><span class="ps-tag ps-tag--a">' + esc(a.legende || 'Avant') + '</span><span class="ps-tag ps-tag--b">' + esc(b.legende || 'Après') + '</span>');
      media.appendChild(box); st.box = box; st.img = box.querySelector('.ps-before');
    }
    stage.appendChild(media);

    /* texte */
    const txt = el('div', 'ps-text');
    let h = '<span class="ps-num">' + pad(G[i] + 1) + ' / ' + pad(NG) + '</span>';
    h += '<h2 class="ps-chtitle">' + esc(titreDe(i)) + '</h2>';
    if (c.lead) h += '<p class="ps-lead">' + c.lead + '</p>';
    h += paras(c.texte);
    if (c.pastilles) h += '<ul class="ps-chips">' + c.pastilles.map(([col, lab]) => '<li><i style="background:' + esc(col) + '"></i>' + esc(lab) + '</li>').join('') + '</ul>';
    if (mode === 'variantes') h += '<div class="ps-vtexts">' + (c.variantes || []).map((v, k) =>
      '<div class="ps-vtext" data-k="' + k + '">' + (v.titre ? '<h3>' + esc(v.titre) + '</h3>' : '') + paras(v.texte) + '</div>').join('') + '</div>';
    if (c.infos) h += '<dl class="ps-facts">' + c.infos.map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>').join('') + '</dl>';
    if (c.tableau) {
      const T = c.tableau;
      h += '<table class="ps-table">' + (T.entetes ? '<thead><tr>' + T.entetes.map(x => '<th>' + esc(x) + '</th>').join('') + '</tr></thead>' : '') +
        '<tbody>' + (T.lignes || []).map(r => '<tr>' + r.map((x, j) => (j ? '<td>' : '<th scope="row">') + esc(x) + (j ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</tbody></table>';
      if (T.note) h += '<p class="ps-note">' + esc(T.note) + '</p>';
    }
    if (c.liste) h += '<ol class="ps-list">' + c.liste.map(x => '<li>' + x + '</li>').join('') + '</ol>';
    if (mode === 'plan' && c.reperes) h += '<ol class="ps-pinlist">' + c.reperes.map((r, k) => '<li data-k="' + k + '"><span><b>' + esc(r.titre) + '</b>' + (r.note ? ' — ' + esc(r.note) : '') + '</span></li>').join('') + '</ol>';
    txt.innerHTML = h;

    sec.append(stage, txt);
    chapters.appendChild(sec);
    st.sec = sec; st.media = media; st.stage = stage; st.text = txt; st.images = c.images || imgs;
    state.push(st);

    /* interactions propres au mode */
    if (mode === 'cover') {
      st.figs.forEach((f, k) => f.addEventListener('click', e => { if (k !== st.step) { e.stopPropagation(); setStep(i, k); } }, true));
    }
    if (mode === 'plan') {
      const pins = [...media.querySelectorAll('.ps-pin')], items = [...txt.querySelectorAll('.ps-pinlist li')];
      const hl = k => { pins.forEach(p => p.classList.toggle('is-on', +p.dataset.k === k)); items.forEach(l => l.classList.toggle('is-on', +l.dataset.k === k)); };
      pins.forEach(p => { p.addEventListener('mouseenter', () => hl(+p.dataset.k)); p.addEventListener('click', e => { e.stopPropagation(); hl(+p.dataset.k); }); });
      items.forEach(l => { l.addEventListener('mouseenter', () => hl(+l.dataset.k)); l.addEventListener('click', () => hl(+l.dataset.k)); });
      media.addEventListener('mouseleave', () => hl(-1));
    }
    if (mode === 'variantes') {
      st.tabs.forEach(b => b.addEventListener('click', e => { e.stopPropagation(); setStep(i, +b.dataset.k); }));
      st.vtexts = [...txt.querySelectorAll('.ps-vtext')];
    }
    if (mode === 'compare') {
      const box = st.box;
      const set = x => { const r = box.getBoundingClientRect(); const p = Math.max(0, Math.min(100, (x - r.left) / r.width * 100)); box.style.setProperty('--cut', p + '%'); };
      let drag = false;
      box.addEventListener('pointerdown', e => { drag = true; box.setPointerCapture(e.pointerId); set(e.clientX); });
      box.addEventListener('pointermove', e => { if (drag || e.pointerType === 'mouse') set(e.clientX); });
      box.addEventListener('pointerup', () => { drag = false; });
    }
  });

  /* ajuste les cadres (plan, avant/après) au format de l'image dans la scène */
  function fitBoxes() {
    state.forEach(st => {
      if (!st.box || !st.img || !st.img.naturalWidth) return;
      if (matchMedia('(max-width: 820px)').matches) { st.box.style.width = '100%'; st.box.style.height = 'auto'; return; }
      const r = st.img.naturalWidth / st.img.naturalHeight;
      const sw = st.stage.clientWidth, sh = st.stage.clientHeight;
      const w = Math.min(sw, sh * r);
      st.box.style.width = w + 'px'; st.box.style.height = (w / r) + 'px';
    });
  }
  state.forEach(st => { if (st.img) st.img.addEventListener('load', fitBoxes); });
  addEventListener('resize', fitBoxes);

  /* ---------- Navigation ---------- */
  let cur = -1;
  const links = [...ol.querySelectorAll('a')];
  const [btnPrev, , btnNext] = nav.children;
  const count = nav.querySelector('span');

  function setStep(i, k) {
    const st = state[i];
    st.step = Math.max(0, Math.min(st.steps - 1, k));
    if (st.mode === 'variantes') {
      st.figs.forEach((f, j) => f.classList.toggle('is-on', j === st.step));
      st.tabs.forEach((b, j) => { b.classList.toggle('is-on', j === st.step); b.setAttribute('aria-selected', String(j === st.step)); });
      st.vtexts.forEach((t, j) => t.classList.toggle('is-on', j === st.step));
    }
    if (st.mode === 'slide' || st.mode === 'cover') {
      st.figs.forEach((f, j) => {
        const d = j - st.step;
        f.classList.toggle('is-on', d === 0);
        f.classList.toggle('is-prev', d === -1); f.classList.toggle('is-next', d === 1);
        f.classList.toggle('is-prev2', d === -2); f.classList.toggle('is-next2', d === 2);
        if (Math.abs(d) <= 2) { const im = f.querySelector('img'); if (im) im.loading = 'eager'; }
      });
    }
    updateFoot();
  }

  function sweep(st) { /* petite démonstration du curseur avant/après à l'arrivée sur le chapitre */
    const t0 = performance.now(), D = 1400;
    const f = t => { const p = Math.min(1, (t - t0) / D); const v = 50 + 35 * Math.sin(p * Math.PI * 2) * (1 - p); st.box.style.setProperty('--cut', v + '%'); if (p < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }

  function go(i, step) {
    if (i < 0 || i >= N) return;
    const fromBefore = i > cur;
    cur = i;
    state.forEach((st, j) => {
      st.sec.classList.toggle('is-on', j === i);
      st.sec.classList.toggle('is-before', j < i);
    });
    const st = state[i];
    setStep(i, step === 'last' ? st.steps - 1 : (step || 0));
    links.forEach(a => a.classList.toggle('is-current', G[+a.dataset.i] === G[i]));
    if (st.mode === 'grid') st.media.scrollTop = fromBefore ? 0 : st.media.scrollHeight;
    if (st.mode === 'compare') setTimeout(() => sweep(st), 500);
    const id = CH[i].id || 'c' + i;
    if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
    fitBoxes();
  }

  function next() {
    const st = state[cur];
    if (st.step < st.steps - 1) setStep(cur, st.step + 1); else go(cur + 1, 0);
    body.classList.add('ps--moved');
  }
  function prev() {
    const st = state[cur];
    if (st.step > 0) setStep(cur, st.step - 1); else go(cur - 1, 'last');
    body.classList.add('ps--moved');
  }

  function updateFoot() {
    if (cur < 0) return;
    const st = state[cur];
    where.innerHTML = '<b>' + pad(G[cur] + 1) + '</b> — ' + esc(titreDe(cur)) + (st.steps > 1 ? ' · ' + (st.step + 1) + ' / ' + st.steps : '');
    count.textContent = pad(G[cur] + 1) + ' / ' + pad(NG);
    btnPrev.disabled = cur === 0 && st.step === 0;
    btnNext.disabled = cur === N - 1 && st.step === st.steps - 1;
    const frac = (cur + (st.step + 1) / st.steps) / N;
    progress.firstChild.style.width = (frac * 100) + '%';
  }

  btnPrev.addEventListener('click', prev);
  btnNext.addEventListener('click', next);

  /* ---------- Menu ---------- */
  function setMenu(open) {
    body.classList.toggle('ps--menu', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le sommaire' : 'Ouvrir le sommaire');
  }
  toggle.addEventListener('click', () => setMenu(!body.classList.contains('ps--menu')));

  /* ---------- Molette, clavier, toucher ---------- */
  const desktop = () => !matchMedia('(max-width: 820px)').matches;
  function canScroll(node, dy) {
    for (let n = node; n && n !== body; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) {
        if (dy > 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 2) return true;
        if (dy < 0 && n.scrollTop > 2) return true;
      }
    }
    return false;
  }
  let lock = false, acc = 0;
  addEventListener('wheel', e => {
    if (!desktop() || body.classList.contains('ps--menu') || !lb.hidden) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (canScroll(e.target, d)) return;            /* texte long ou planche : défilement normal */
    e.preventDefault();
    if (lock) return;
    acc += d;
    if (Math.abs(acc) < 30) return;
    (acc > 0 ? next : prev)(); acc = 0; lock = true;
    setTimeout(() => { lock = false; }, 700);
  }, { passive: false });

  addEventListener('keydown', e => {
    if (!lb.hidden) {
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowRight') lbStep(1);
      if (e.key === 'ArrowLeft') lbStep(-1);
      return;
    }
    if (e.key === 'Escape') { setMenu(false); return; }
    if (body.classList.contains('ps--menu') || !desktop()) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); next(); }
    if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
    if (e.key === 'Home') go(0, 0);
    if (e.key === 'End') go(N - 1, 'last');
  });

  let tx = null, ty = null;
  addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', e => {
    if (!desktop() || tx === null) return;
    const dx = tx - e.changedTouches[0].clientX, dy = ty - e.changedTouches[0].clientY;
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(d) > 50 && !e.target.closest('.ps-cmp')) (d > 0 ? next : prev)();
    tx = ty = null;
  });

  /* ---------- Visionneuse ---------- */
  const lbImg = lb.querySelector('img'), lbCap = lb.querySelector('.ps-lb-cap');
  let lbList = [], lbK = 0;
  function openLb(list, k) {
    lbList = list; lbK = k; lbShow(); lb.hidden = false;
  }
  function lbShow() { const im = lbList[lbK]; lbImg.src = im.src; lbCap.textContent = (im.legende ? im.legende + ' — ' : '') + (lbK + 1) + ' / ' + lbList.length; }
  function lbStep(d) { lbK = (lbK + d + lbList.length) % lbList.length; lbShow(); }
  function closeLb() { lb.hidden = true; }
  lb.addEventListener('click', e => { if (e.target === lb || e.target === lbImg || e.target.closest('.ps-lb-close')) closeLb(); });
  chapters.addEventListener('click', e => {
    const img = e.target.closest('.ps-media img');
    if (!img || img.closest('.ps-cmp')) return;
    const st = state[+img.closest('.ps-ch').dataset.i];
    if (st.mode === 'cover' && +img.dataset.k !== st.step) return;
    if (st.images.length) openLb(st.images, +img.dataset.k || 0);
  });

  /* pas de clic droit / glisser sur les images */
  document.addEventListener('contextmenu', e => { if (e.target.closest('img')) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (e.target.closest('img')) e.preventDefault(); });

  /* ---------- Démarrage ---------- */
  state.forEach((st, i) => setStep(i, 0));   /* état initial de chaque chapitre (utile en lecture mobile) */
  const start = Math.max(0, CH.findIndex((c, i) => (c.id || 'c' + i) === location.hash.slice(1)));
  go(start, 0);
  if (start > 0) body.classList.add('ps--moved');
  addEventListener('hashchange', () => {
    const k = CH.findIndex((c, i) => (c.id || 'c' + i) === location.hash.slice(1));
    if (k >= 0 && k !== cur) go(k, 0);
  });
})();
