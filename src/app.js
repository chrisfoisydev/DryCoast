{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { items, open, signup, drop } = JSON.parse($('#catalog').textContent);
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: cart lasts for this page */ } },
  };
  const clamp = n => Math.max(1, Math.min(99, Math.round(Number(n)) || 1));
  const say = t => { const l = $('[data-live]'); l.textContent = ''; setTimeout(() => { l.textContent = t; }, 50); };

  /* ---- Cart: [{ id, size, qty }] ---- */
  const load = () => { const c = store.get('dc-cart'); return (Array.isArray(c) ? c : []).filter(l => l && Object.hasOwn(items, l.id)).map(l => ({ id: l.id, size: l.size || '', qty: clamp(l.qty) })); };
  let cart = load();
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const todo = t => el('span', { className: 'todo', textContent: `[${t}]` });
  const money = n => `$${n.toFixed(2)}`;
  const dlg = $('#cart');
  const state = () => !drop?.opens || Date.now() < drop.opens ? 'soon' : drop.closes && Date.now() >= drop.closes ? 'over' : 'live';
  // Why a cart line can't be bought, or '' if it can. The server checks the same things.
  const isOut = l => { const { out: o, drop: d } = items[l.id]; return o === true || (Array.isArray(o) && o.includes(l.size)) ? 'Sold out' : d && state() !== 'live' ? (state() === 'soon' ? 'Not open yet' : 'Drop over') : ''; };

  function draw() {
    const n = cart.reduce((a, l) => a + l.qty, 0);
    $('[data-n]').textContent = n;
    $('[data-cart]').setAttribute('aria-label', `Cart, ${n} ${n === 1 ? 'item' : 'items'}`);
    $('[data-empty]').hidden = n > 0; $('[data-end]').hidden = !n; $('[data-checkout-note]').hidden = true;
    $('[data-lines]').replaceChildren(...cart.map((l, i) => {
      const it = items[l.id], name = it.name + (l.size ? `, ${l.size}` : '');
      const btn = (d, t, a) => { const b = el('button', { type: 'button', textContent: t }); b.dataset.line = i; b.dataset.by = d; b.setAttribute('aria-label', `${a} ${name}`); return b; };
      const rm = btn('x', 'Remove', 'Remove'); rm.className = 'rm';
      return el('li', {}, el('img', { src: it.img, alt: '', width: 84 }),
        el('div', {}, el('h3', { textContent: name }), el('p', {}, isOut(l) ? el('strong', { className: 'out', textContent: isOut(l) }) : it.price == null ? todo('add price') : money(it.price * l.qty)),
          ...(it.drop && drop?.ships && !isOut(l) ? [el('p', { textContent: `Printed to order. Ships ${drop.ships}.` })] : []),
          el('div', { className: 'ctl' }, el('div', { className: 'qty' }, btn(-1, '−', 'One less'), el('span', { textContent: l.qty, style: 'min-width:32px;align-self:center;text-align:center' }), Object.assign(btn(1, '+', 'One more'), { disabled: !!isOut(l) })), rm)));
    }));
    const buyable = cart.filter(l => !isOut(l)); $('[data-split]').hidden = !(drop?.ships && buyable.some(l => items[l.id].drop) && buyable.some(l => !items[l.id].drop));
    const live = buyable, unpriced = live.some(l => items[l.id].price == null);
    $('[data-total]').replaceChildren(unpriced ? todo('add prices') : money(live.reduce((a, l) => a + items[l.id].price * l.qty, 0)));
  }
  const save = () => { store.set('dc-cart', cart); draw(); };
  function add(id, size, qty) {
    if (isOut({ id, size })) return;
    const hit = cart.find(l => l.id === id && l.size === size);
    if (hit) hit.qty = clamp(hit.qty + qty); else cart.push({ id, size, qty });
    save(); say(`${items[id].name} added to cart.`); if (!dlg.open) dlg.showModal();
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('button,a'); 
    if (e.target === dlg) return dlg.close();
    if (!t) return;
    const d = t.dataset;
    if (d.jump) { const s = document.getElementById(d.jump); s.focus({ preventScroll: true }); s.scrollIntoView(); }
    if ('skip' in d) { e.preventDefault(); $('#main').focus(); $('#main').scrollIntoView(); }
    else if ('cart' in d) dlg.showModal();
    else if ('close' in d) dlg.close();
    else if ('add' in d) add(d.add, '', 1);
    else if ('line' in d) {
      const l = cart[d.line], name = items[l.id].name;
      if (d.by === 'x' || l.qty + +d.by < 1) { cart.splice(d.line, 1); save(); say(`${name} removed.`); $('[data-close]').focus(); }
      else { l.qty = clamp(l.qty + +d.by); save(); say(`${name}, ${l.qty}.`); $(`[data-line="${d.line}"][data-by="${d.by}"]`).focus(); }
    } else if ('step' in d) { const i = $('input', t.parentNode); i.value = clamp(clamp(i.value) + +d.step); }
    else if ('filter' in d) filter(d.filter, true);
    else if ('view' in d) { const v = $('.views'); v.scrollTo({ left: v.clientWidth * d.view }); }
    else if ('motion' in d) motion(t.getAttribute('aria-pressed') !== 'true');
    else if (t.matches('.menu')) menu(t.getAttribute('aria-expanded') !== 'true');
    else if ('checkout' in d) checkout(t);
    else if (t.closest('header nav')) menu(false);
  });

  document.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target;
    if (f.dataset.buy) {
      const need = items[f.dataset.buy].shirt, size = f.elements.size?.value || '';
      if (need && !size) { $('#size-note').hidden = false; $('.sizes input:enabled').focus(); $('.sizes').scrollIntoView({ block: 'center' }); return; }
      add(f.dataset.buy, size, clamp(f.elements.qty.value));
    } else if ('signup' in f.dataset) {
      const n = $('.note', f); let msg = 'Signup isn’t connected yet. Nothing was sent.';
      if (signup) try { const r = await fetch(signup, { method: 'POST', body: new FormData(f) }); if (!r.ok) throw 0; msg = 'You’re in. Stay hydrated.'; f.reset(); } catch { msg = 'That didn’t send. Try again.'; }
      n.textContent = msg; n.hidden = false;
    }
  });
  document.addEventListener('change', e => { if (e.target.name === 'size') $('#size-note').hidden = true; if (e.target.name === 'qty') e.target.value = clamp(e.target.value); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('header nav.open')) { menu(false); $('.menu').focus(); } });
  window.addEventListener('storage', e => { if (e.key === 'dc-cart') { cart = load(); draw(); } });

  function menu(open) { $('header nav').classList.toggle('open', open); const m = $('.menu'); m.setAttribute('aria-expanded', open); m.textContent = open ? 'Close' : 'Menu'; }

  /* ---- Checkout: the server sets prices and answers with a Stripe page ---- */
  async function checkout(btn) {
    const tell = m => { const n = $('[data-checkout-note]'); n.textContent = m; n.hidden = false; };
    if (cart.some(isOut)) return tell('Something in here can’t be bought right now. Remove it, then check out.');
    if (!open || cart.some(l => items[l.id].price == null)) return tell('Checkout isn’t open yet. Nothing was charged.');
    btn.disabled = true; btn.textContent = 'One second';
    try {
      const r = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: cart }) });
      const { url, error } = await r.json();
      if (error === 'sold_out') { tell('Something just sold out. Reload the page to see what. Nothing was charged.'); btn.disabled = false; btn.textContent = 'Check out'; return; }
      if (error === 'drop_closed') { tell('The drop isn’t open. Nothing was charged.'); btn.disabled = false; btn.textContent = 'Check out'; return; }
      if (!r.ok || !url) throw 0;
      location.assign(url);
    } catch { tell('Checkout didn’t answer. Nothing was charged. Try again.'); btn.disabled = false; btn.textContent = 'Check out'; }
  }
  window.addEventListener('pageshow', () => { const b = $('[data-checkout]'); b.disabled = false; b.textContent = 'Check out'; });
  async function order() {
    const out = $('[data-order]'); if (!out) return;
    const id = new URLSearchParams(location.search).get('session_id');
    if (!id) { out.textContent = 'No order here. Try the shop.'; return; }
    try {
      const r = await fetch(`/api/checkout?session_id=${encodeURIComponent(id)}`); if (!r.ok) throw 0;
      const { status } = await r.json();
      if (status === 'open') { out.textContent = 'This order isn’t finished. Nothing was charged.'; return; }
      if (status === 'expired') { out.textContent = 'This checkout expired. Nothing was charged.'; return; }
      out.textContent = status === 'paid' ? 'Paid. It’s ours to pack now.' : 'Order in. The payment is still clearing.';
      if (store.get('dc-order') !== id) { cart = []; save(); store.set('dc-order', id); }
    } catch { out.textContent = 'We couldn’t check this order. Don’t pay twice. Ask us first.'; }
  }

  /* ---- Ripples and videos: pause on request and off screen ---- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), still = () => calm.matches || document.documentElement.classList.contains('still');
  const roll = v => !still() && v.dataset.on ? v.play().catch(() => {}) : v.pause();
  function motion(stop) { document.documentElement.classList.toggle('still', stop); store.set('dc-still', stop); press(); $$('[data-film]').forEach(roll); }
  const press = () => $$('[data-motion]').forEach(b => b.setAttribute('aria-pressed', document.documentElement.classList.contains('still')));
  calm.addEventListener('change', () => $$('[data-film]').forEach(roll));
  const seen = new IntersectionObserver(es => es.forEach(({ target: t, isIntersecting: on }) => { t.classList.toggle('off', !on); if ('film' in t.dataset) { t.dataset.on = on ? 1 : ''; roll(t); } }));

  /* ---- Drop: countdown, and flip the page when it opens or closes ---- */
  function tick() {
    if (!drop) return;
    const now = state(), html = document.documentElement;
    if (html.dataset.drop !== now) { html.dataset.drop = now; draw(); say(now === 'live' ? 'The drop is open.' : 'The drop is over.'); }
    const s = Math.max(0, Math.ceil(((now === 'soon' ? drop.opens : drop.closes) - Date.now()) / 1000)), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
    const t = d ? `${d}d ${h}h ${m}m` : h ? `${h}h ${m}m` : `${m}m ${s % 60}s`;
    $$('[data-clock]').forEach(c => { if (c.textContent !== t) { c.textContent = t; c.title = new Date(now === 'soon' ? drop.opens : drop.closes).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' }); } });
  }

  /* ---- Shop filter ---- */
  function filter(kind, push) {
    const tabs = $$('[data-filter]'); if (!tabs.length) return;
    if (!tabs.some(b => b.dataset.filter === kind)) kind = 'all';
    tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === kind));
    let n = 0; $$('[data-list] .card').forEach(c => { c.hidden = kind !== 'all' && c.dataset.kind !== kind; n += !c.hidden && c.dataset.kind !== 'bundle'; });
    if (push) { $('[data-count]').textContent = `${n} ${n === 1 ? 'product' : 'products'}`; history.replaceState(null, '', routed ? `#shop-${kind}` : `#${kind}`); }
  }

  /* ---- Single-file preview only: swap pages on #hash ---- */
  const routed = !!$('template[data-page]');
  function route(first) {
    const h = location.hash.slice(1) || 'home', key = h.startsWith('shop') ? 'shop' : h, t = $(`template[data-page="${CSS.escape(key)}"]`) || $('template[data-page="404"]');
    if (first !== true || key !== 'home') {
      $('#main').replaceChildren(t.content.cloneNode(true)); $('header').className = t.dataset.theme;
      document.title = key === 'home' ? 'Dry Coast store' : t.dataset.title;
      $$('header nav a').forEach(a => a.hash === '#' + key ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
      menu(false); if (dlg.open) dlg.close(); window.scrollTo({ top: 0, behavior: 'instant' }); if (first !== true) $('#main').focus({ preventScroll: true });
    }
    page();
  }
  function page() {
    filter(location.hash.slice(1).replace('shop-', ''));
    seen.disconnect(); $$('.horizon,.sticker,[data-film]').forEach(s => { if (s.tagName === 'VIDEO') s.muted = true; seen.observe(s); }); press();
    order(); tick();
    const v = $('.views'); if (v) v.addEventListener('scroll', () => { const i = Math.round(v.scrollLeft / v.clientWidth); $$('[data-view]').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }, { passive: true });
  }
  draw(); if (drop) setInterval(tick, 1000); if (store.get('dc-still')) motion(true);
  if (routed) { window.addEventListener('hashchange', route); route(true); } else { window.addEventListener('hashchange', () => filter(location.hash.slice(1))); page(); }
}
