// Browser script for every page: menu, cart and forms. `node build.mjs` fills in the
// catalog below. Prices here are for display; the server sets the charge.
(() => {
  const { products, shipping, maxQty, email } = {"products":{"five-pack":{"title":"The 5-Pack","price":1000,"url":"/products/five-pack","image":"/assets/photos/five-pack-400.webp"},"starter-kit":{"title":"The 10-Pack Starter Kit","price":2100,"url":"/products/starter-kit","image":"/assets/photos/starter-kit-400.webp"},"refill":{"title":"The 10-Pack Refill","price":1600,"url":"/products/refill","image":"/assets/photos/botanicals-400.webp"},"single-sandalwood":{"title":"Sandalwood Incense","price":250,"url":"/products/sandalwood","image":"/assets/photos/sandalwood-400.webp"},"single-rudraksha":{"title":"Rudraksha Incense","price":250,"url":"/products/rudraksha","image":"/assets/photos/rudraksha-400.webp"},"single-loban":{"title":"Loban Incense","price":250,"url":"/products/loban","image":"/assets/photos/loban-400.webp"},"single-flora":{"title":"Flora Incense","price":250,"url":"/products/flora","image":"/assets/photos/flora-400.webp"},"single-bliss":{"title":"Bliss Incense","price":250,"url":"/products/bliss","image":"/assets/photos/bliss-400.webp"}},"shipping":{"flat":595,"freeFrom":5000,"label":"Standard US shipping"},"maxQty":12,"email":"hello@vyomaincense.com"};
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const money = (c) => (c % 100 === 0 ? `$${c / 100}` : `$${(c / 100).toFixed(2)}`);
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  // ── Cart storage ──
  const KEY = 'vyoma_cart', HOLD = 'vyoma_hold';
  const load = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
      return Object.fromEntries(Object.entries(saved).filter(([sku, n]) => Object.hasOwn(products, sku) && Number.isInteger(n) && n > 0 && n <= maxQty));
    } catch { return {}; }
  };
  let cart = load();
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch { /* private mode: the cart lasts for this page only */ }
    showCount();
  };
  const showCount = () => {
    const n = Object.values(cart).reduce((a, b) => a + b, 0);
    $$('[data-cart-count]').forEach((e) => { e.textContent = n; });
    $$('[data-cart-link]').forEach((e) => e.setAttribute('aria-label', `Cart, ${n} ${n === 1 ? 'item' : 'items'}`));
  };
  addEventListener('storage', (e) => { if (e.key === KEY) { cart = load(); showCount(); renderCart(); } });
  addEventListener('pageshow', (e) => { if (e.persisted) { cart = load(); showCount(); renderCart(); } });

  // ── Shop status: is checkout open, and what is sold out? ──
  let status = { open: false };
  const refreshStatus = async () => {
    try {
      const res = await fetch('/api/shop');
      if (res.ok) status = await res.json();
    } catch { /* stay closed */ }
    const limits = status.open ? status.limits : null;
    $$('[data-add]').forEach((b) => {
      if (limits && limits[b.dataset.add] === 0) { b.disabled = true; $('[data-label]', b).textContent = 'Sold out'; }
    });
    renderCart();
  };
  const limitFor = (sku) => (status.open ? Math.min(maxQty, status.limits[sku] ?? 0) : maxQty);

  // ── Add to cart ──
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-add]');
    if (!button) return;
    const sku = button.dataset.add;
    const wanted = Number($(`[data-qty-for="${sku}"]`)?.value ?? 1);
    const before = cart[sku] ?? 0;
    cart[sku] = Math.min(before + wanted, limitFor(sku));
    save();
    const added = cart[sku] - before;
    const note = $('[data-add-status]');
    if (note) {
      note.replaceChildren(added > 0 ? `${added} added. ` : `That’s the most one order can hold (${cart[sku]}). `, el('a', { href: '/cart', textContent: 'View cart' }));
    }
    clearTimeout(button.timer);
    const label = $('[data-label]', button);
    label.textContent = added > 0 ? 'Added' : 'Order limit reached';
    button.timer = setTimeout(() => { label.textContent = 'Add to cart'; }, 1800);
  });

  // ── Cart page ──
  const page = $('[data-cart]');
  function renderCart() {
    if (!page) return;
    const skus = Object.keys(products).filter((sku) => cart[sku]);
    $('[data-cart-empty]').hidden = skus.length > 0;
    page.hidden = skus.length === 0;
    if (!skus.length) return;

    let subtotal = 0, blocked = false;
    $('[data-cart-lines]').replaceChildren(...skus.map((sku) => {
      const p = products[sku], qty = cart[sku], limit = limitFor(sku);
      subtotal += p.price * qty;
      const select = el('select', { className: 'qty', id: `q-${sku}` });
      for (let n = 1; n <= Math.max(Math.min(limit, maxQty), qty); n++) select.append(el('option', { value: n, textContent: n, selected: n === qty }));
      select.addEventListener('change', () => { cart[sku] = Number(select.value); save(); renderCart(); $(`#q-${sku}`)?.focus(); });
      const remove = el('button', { type: 'button', className: 'line__remove' }, 'Remove', el('span', { className: 'sr-only', textContent: ` ${p.title}` }));
      remove.addEventListener('click', () => { delete cart[sku]; save(); renderCart(); say(`${p.title} removed.`); });
      const info = el('div', {},
        el('a', { className: 'line__name', href: p.url, textContent: p.title }),
        el('p', { className: 'line__each', textContent: `${money(p.price)} each` }),
        el('div', { className: 'line__controls' }, el('label', { className: 'sr-only', htmlFor: `q-${sku}`, textContent: `Quantity of ${p.title}` }), select, remove));
      if (qty > limit) {
        blocked = true;
        info.append(el('p', { className: 'line__warn', textContent: limit === 0 ? 'Sold out. Remove it to continue.' : `Only ${limit} left. Choose a smaller quantity.` }));
      }
      return el('li', { className: 'line' },
        el('img', { src: p.image, alt: '', width: 92, height: 92 }), info,
        el('p', { className: 'line__total', textContent: money(p.price * qty) }));
    }));

    const ship = subtotal >= shipping.freeFrom ? 0 : shipping.flat;
    $('[data-subtotal]').textContent = money(subtotal);
    $('[data-shipping]').textContent = ship ? money(ship) : 'Free';
    $('[data-total]').textContent = money(subtotal + ship);
    const gap = $('[data-free-gap]');
    gap.textContent = ship ? `Add ${money(shipping.freeFrom - subtotal)} more for free shipping.` : 'Your order ships free.';

    const button = $('[data-checkout]');
    button.disabled = !status.open || blocked;
    button.textContent = status.open ? 'Check out' : 'Opening soon';
    $('[data-closed-note]').hidden = status.open;
    $('[data-open-note]').hidden = !status.open;
  }
  const say = (text) => { const s = $('[data-cart-status]'); if (s) s.textContent = text; };

  $('[data-checkout]')?.addEventListener('click', async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    button.textContent = 'Opening secure checkout…';
    say('');
    let message = `Checkout isn’t responding. Please try again in a minute, or email ${email}.`;
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: Object.entries(cart).map(([sku, qty]) => ({ sku, qty })), previous: sessionStorage.getItem(HOLD) ?? undefined }),
      });
      const data = await res.json();
      if (res.ok) {
        sessionStorage.setItem(HOLD, data.hold);
        location.assign(data.url);
        return;
      }
      if (data.error === 'out_of_stock') message = 'Some items just sold out or are running low. We’ve updated your cart.';
      if (data.error === 'too_many') message = 'You’ve opened checkout several times. Please wait 30 minutes, then try again.';
      if (data.error === 'closed') message = 'Online checkout isn’t open yet.';
    } catch { /* keep the default message */ }
    await refreshStatus();
    say(message);
  });

  // ── Thank-you page: only clear the cart when arriving from a Stripe payment ──
  if ($('[data-thank-you]') && new URLSearchParams(location.search).has('session_id')) {
    cart = {};
    save();
    try { sessionStorage.removeItem(HOLD); } catch { /* nothing stored */ }
  }

  // ── Contact and waitlist forms (Formspree) ──
  $$('form[data-form]').forEach((form) => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = $('button[type=submit]', form), note = $('[data-form-status]', form.parentElement), label = button.textContent;
    button.disabled = true;
    button.textContent = 'Sending…';
    try {
      const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      note.textContent = form.dataset.form;
    } catch {
      note.textContent = `That didn’t send. Please try again, or email ${email}.`;
    }
    button.disabled = false;
    button.textContent = label;
  }));

  // ── Mobile menu ──
  const menu = $('#menu'), toggle = $('[data-menu]');
  toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', menu.classList.toggle('open')));
  menu.addEventListener('click', () => { menu.classList.remove('open'); toggle.setAttribute('aria-expanded', false); });

  showCount();
  renderCart();
  refreshStatus();
})();
