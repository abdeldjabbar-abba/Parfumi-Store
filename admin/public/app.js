/* Parfumi admin dashboard.
   Same logic as the admin side of the mobile app: products (add / edit / hide), orders in 3 phases
   (review -> ship -> history, then wait for the customer's delivery confirmation), customers, account. */
(() => {
  'use strict';

  // ---------------------------------------------------------------- config
  const API = location.protocol === 'file:' ? 'http://localhost:5000/api' : '/api';
  const TOKEN_KEY = 'parfumi_admin_token';
  const CURRENCY = 'DA';
  const LOW_STOCK = 5;
  const PAGE_SIZE = 24;
  const POLL_MS = 15000;

  const CONCENTRATIONS = [['Parfum', 'Parfum'], ['EDP', 'Eau de Parfum'], ['EDT', 'Eau de Toilette'], ['EDC', 'Eau de Cologne'], ['Other', 'Other']];
  const CONC_SHORT = { Parfum: 'Parfum', EDP: 'EDP', EDT: 'EDT', EDC: 'EDC', Other: 'Fragrance' };
  const GENDERS = ['Men', 'Women', 'Unisex'];
  const STATUS_LABEL = { pending: 'Pending', accepted: 'Accepted', shipped: 'Shipped', delivered: 'Delivered', rejected: 'Rejected', cancelled: 'Cancelled' };
  const SECTION_STATUS = { review: 'pending', ship: 'accepted', history: 'shipped,delivered,rejected,cancelled' };
  const EMPTY_ORDERS = {
    review: ['Nothing to review', 'New customer orders appear here.'],
    ship: ['Nothing to ship', 'Accepted orders wait here until you ship them.'],
    history: ['No history yet', 'Shipped, delivered, rejected and cancelled orders are listed here.'],
  };

  // ---------------------------------------------------------------- tiny helpers
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICONS = {
    package: '<path d="M16.5 9.4 7.5 4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96 12 12.01l8.73-5.05"/><path d="M12 22.08V12"/>',
    receipt: '<path d="M4 2v20l3-2 2 2 3-2 3 2 2-2 3 2V2l-3 2-2-2-3 2-3-2-2 2z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    mail: '<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M22 6l-10 7L2 6"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M10.85 12.15 19 4M18 5l3 3M15 8l2 2"/>',
    bottle: '<path d="M9 2h6v3H9z"/><path d="M8 5h8v3l2 3v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-9l2-3z"/>',
    refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    chevron: '<path d="M9 18l6-6-6-6"/>',
  };
  const icon = (name) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  const money = (v) => `${Math.round(Number(v) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${CURRENCY}`;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtDate = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  };
  const fmtDateTime = (iso) => {
    const d = iso ? new Date(iso) : null;
    if (!d || Number.isNaN(d.getTime())) return '';
    return `${fmtDate(iso)}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const orderRef = (n) => `#${String(n || '').split('-').pop().toUpperCase()}`;
  const initialOf = (name) => ((name || '').trim().charAt(0) || '?').toUpperCase();
  const accountAvatar = () => `
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path fill="currentColor" d="M12.5 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7m1.679-4.493-1.335 2.226a.75.75 0 0 1-1.174.144l-.774-.773a.5.5 0 0 1 .708-.708l.547.548 1.17-1.951a.5.5 0 1 1 .858.514M11 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4" />
    <path fill="currentColor" d="M8.256 14a4.5 4.5 0 0 1-.229-1.004H3c.001-.246.154-.986.832-1.664C4.484 10.68 5.711 10 8 10q.39 0 .74.025c.226-.341.496-.65.804-.918Q8.844 9.002 8 9c-5 0-6 3-6 4s1 1 1 1z" />
  </svg>`;
  const idOf = (v) => (v && typeof v === 'object' ? v._id : v) || '';
  const brandName = (b) => (b && typeof b === 'object' ? b.name || '' : '');
  const lineImage = (item) => (item && item.product_id && typeof item.product_id === 'object' ? item.product_id.image_url || '' : '');
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  const thumb = (url, extraClass = '') =>
    url
      ? `<div class="thumb ${extraClass}"><img src="${esc(url)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('ph');this.parentNode.innerHTML='${esc(icon('bottle')).replace(/'/g, '&#39;')}'" /></div>`
      : `<div class="thumb ph ${extraClass}">${icon('bottle')}</div>`;

  const pill = (status) => `<span class="pill ${esc(status)}">${esc(STATUS_LABEL[status] || status)}</span>`;
  const availability = (stock) => {
    if (stock <= 0) return { label: 'Out of stock', cls: 'out' };
    if (stock <= LOW_STOCK) return { label: `Only ${stock} left`, cls: 'low' };
    return { label: `${stock} in stock`, cls: 'ok' };
  };

  const toast = (message) => {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), 2800);
  };

  // ---------------------------------------------------------------- state + api
  const store = {
    get() { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
    set(v) { try { localStorage.setItem(TOKEN_KEY, v); } catch { /* storage blocked */ } },
    del() { try { localStorage.removeItem(TOKEN_KEY); } catch { /* storage blocked */ } },
  };

  const S = {
    token: store.get(),
    user: null,
    stats: null,
    route: 'products',
    poll: null,
    products: { items: [], page: 0, pages: 1, total: 0, search: '', status: 'all', loading: false, error: '', req: 0 },
    orders: { section: 'review', rows: null, error: '', busyId: '', req: 0 },
    customers: { search: '', rows: null, error: '', req: 0 },
  };

  async function api(path, { method = 'GET', body, auth = true, keepSession = false } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && S.token) headers.Authorization = `Bearer ${S.token}`;
    let res;
    try {
      res = await fetch(API + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch {
      throw new Error('Cannot reach the server. Make sure the backend is running.');
    }
    let data = null;
    try { data = await res.json(); } catch { /* empty body */ }
    if (!res.ok) {
      if (res.status === 401 && auth && S.token && !keepSession) logout('Your session expired. Please sign in again.');
      throw new Error((data && data.message) || `Request failed (${res.status})`);
    }
    return data || {};
  }

  // ---------------------------------------------------------------- modal system
  const modals = [];
  function openModal({ title, body = '', foot = '', narrow = false }) {
    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.innerHTML = `
      <div class="modal ${narrow ? 'narrow' : ''}" role="dialog" aria-modal="true">
        <div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div>
        <div class="modal-body">${body}</div>
        <div class="modal-foot" ${foot ? '' : 'hidden'}>${foot}</div>
      </div>`;
    document.body.appendChild(overlay);
    const handle = {
      el: overlay,
      body: $('.modal-body', overlay),
      foot: $('.modal-foot', overlay),
      setBody(html) { this.body.innerHTML = html; },
      setFoot(html) { this.foot.innerHTML = html; this.foot.hidden = !html; },
      close() {
        const i = modals.indexOf(this);
        if (i >= 0) modals.splice(i, 1);
        overlay.remove();
        if (this.onClose) this.onClose();
      },
    };
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) handle.close(); });
    $('[data-close]', overlay).addEventListener('click', () => handle.close());
    modals.push(handle);
    return handle;
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modals.length) modals[modals.length - 1].close();
  });

  function confirmDialog({ title, message, confirmLabel = 'Confirm', danger = false, cancelLabel = 'Cancel' }) {
    return new Promise((resolve) => {
      const m = openModal({
        title,
        narrow: true,
        body: `<p style="margin:0 0 6px;color:var(--text-dim);font-size:14px">${esc(message)}</p>`,
        foot: `<button class="btn secondary" data-no>${esc(cancelLabel)}</button><button class="btn ${danger ? 'danger' : ''}" data-yes>${esc(confirmLabel)}</button>`,
      });
      let settled = false;
      const done = (v) => { if (!settled) { settled = true; resolve(v); } m.close(); };
      m.onClose = () => { if (!settled) { settled = true; resolve(false); } };
      $('[data-no]', m.el).addEventListener('click', () => done(false));
      $('[data-yes]', m.el).addEventListener('click', () => done(true));
    });
  }

  async function busy(btn, fn) {
    if (!btn || btn.disabled) return;
    const html = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span>';
    try { return await fn(); } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = html; } }
  }

  // ---------------------------------------------------------------- auth screens
  function renderLogin(message = '') {
    stopPolling();
    $('#root').innerHTML = `
      <div class="login">
        <form class="login-card glass" id="login-form" novalidate>
          <h1>Parfumi</h1>
          <p class="lead">Admin Dashboard. Welcome Back.</p>
          ${message ? `<div class="form-error" id="login-err">${esc(message)}</div>` : '<div class="form-error" id="login-err" hidden></div>'}
          <label class="field"><span>Email</span><input class="input" type="email" name="email" autocomplete="username" required /></label>
          <label class="field"><span>Password</span><input class="input" type="password" name="password" autocomplete="current-password" required /></label>
          <button class="btn block" type="submit">Sign in</button>
        </form>
      </div>`;
    const form = $('#login-form');
    $('input[name=email]', form).focus();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = $('#login-err');
      err.hidden = true;
      const email = form.elements.email.value.trim();
      const password = form.elements.password.value;
      if (!email || !password) { err.textContent = 'Enter your email and password.'; err.hidden = false; return; }
      await busy($('button', form), async () => {
        try {
          const res = await api('/auth/login', { method: 'POST', body: { email, password }, auth: false });
          if (!res.user || res.user.role !== 'admin') throw new Error('This dashboard is for store administrators only.');
          S.token = res.token;
          store.set(res.token);
          S.user = res.user;
          await start();
        } catch (ex) {
          err.textContent = ex.message;
          err.hidden = false;
        }
      });
    });
  }

  function logout(message = '') {
    S.token = null;
    S.user = null;
    S.stats = null;
    S.products = { ...S.products, items: [], page: 0, pages: 1, total: 0 };
    S.orders.rows = null;
    S.customers.rows = null;
    store.del();
    modals.slice().forEach((m) => m.close());
    renderLogin(message);
  }

  // ---------------------------------------------------------------- shell
  const NAV = [
    ['products', 'Products', 'package'],
    ['orders', 'Orders', 'receipt'],
    ['customers', 'Customers', 'users'],
    ['account', 'Account', 'user'],
  ];

  function renderShell() {
    $('#root').innerHTML = `
      <div class="shell">
        <aside class="sidebar">
          <div class="logo">Parfumi</div>
          <nav class="nav">
            ${NAV.map(([key, label, ic]) => `<a href="#/${key}" data-nav="${key}">${icon(ic)}<span>${label}</span>${key === 'orders' ? '<em class="badge" id="orders-badge" hidden></em>' : ''}</a>`).join('')}
          </nav>
          <div class="side-foot">
            <div class="me"><div class="avatar" id="me-avatar"></div><div class="who"><b id="me-name"></b><small id="me-mail"></small></div>
              <button class="icon-btn" data-act="logout" title="Sign out" aria-label="Sign out">${icon('logout')}</button></div>
          </div>
        </aside>
        <main class="main"><div class="mobile-logo">Parfumi</div><div id="view"></div></main>
      </div>`;
    paintMe();
    paintBadge();
  }

  function paintMe() {
    const u = S.user;
    if (!u || !$('#me-name')) return;
    $('#me-avatar').innerHTML = accountAvatar();
    $('#me-name').textContent = u.full_name || '';
    $('#me-mail').textContent = u.email || '';
  }

  function paintBadge() {
    const el = $('#orders-badge');
    if (!el) return;
    const n = S.stats ? S.stats.pending_orders : 0;
    el.hidden = !n;
    el.textContent = n > 99 ? '99+' : String(n || '');
  }

  async function refreshStats() {
    try {
      const res = await api('/admin/dashboard');
      S.stats = res.stats;
      paintBadge();
      if (S.route === 'orders') paintOrderTabs();
      if (S.route === 'account') paintAccountStats();
    } catch { /* the badge simply stays as it was */ }
  }

  // ---------------------------------------------------------------- routing
  function stopPolling() { if (S.poll) { clearInterval(S.poll); S.poll = null; } }

  function currentRoute() {
    const r = (location.hash || '').replace(/^#\/?/, '');
    return NAV.some(([k]) => k === r) ? r : 'products';
  }

  function route() {
    if (!S.token || !S.user) return;
    S.route = currentRoute();
    stopPolling();
    $$('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.nav === S.route));
    ({ products: viewProducts, orders: viewOrders, customers: viewCustomers, account: viewAccount })[S.route]();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  const stateBlock = (ic, title, message, retry = false) =>
    `<div class="state"><div class="big">${icon(ic)}</div><h3>${esc(title)}</h3><p>${esc(message)}</p>${retry ? '<button class="btn secondary small" data-act="retry">Try again</button>' : ''}</div>`;
  const loader = '<div class="loader"><i></i></div>';

  // ================================================================ PRODUCTS
  function viewProducts() {
    const P = S.products;
    $('#view').innerHTML = `
      <div class="page-head"><h1>Products</h1><button class="btn" data-act="add-product">${icon('plus')} Add fragrance</button></div>
      <div class="toolbar">
        <div class="search">${icon('search')}<input class="input" id="p-search" type="search" placeholder="Search fragrances, brands, SKU…" value="${esc(P.search)}" /></div>
        <div class="chips" id="p-status">
          ${[['all', 'All'], ['active', 'Visible'], ['inactive', 'Hidden']].map(([k, l]) => `<button class="chip ${P.status === k ? 'on' : ''}" data-act="p-status" data-v="${k}">${l}</button>`).join('')}
        </div>
      </div>
      <div id="p-list">${loader}</div>`;
    loadProducts(true);
  }

  async function loadProducts(reset) {
    const P = S.products;
    const page = reset ? 1 : P.page + 1;
    const req = ++P.req;
    P.loading = true;
    P.error = '';
    if (reset) { P.items = []; paintProducts(); }
    try {
      const q = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), sort: 'newest' });
      if (P.search.trim()) q.set('search', P.search.trim());
      if (P.status !== 'all') q.set('status', P.status);
      const res = await api(`/admin/products?${q}`);
      if (req !== P.req) return;
      P.items = reset ? res.products : P.items.concat(res.products);
      P.page = res.pagination.page;
      P.pages = res.pagination.pages;
      P.total = res.pagination.total;
    } catch (e) {
      if (req !== P.req) return;
      P.error = e.message;
    }
    P.loading = false;
    paintProducts();
  }

  function productCard(p) {
    const a = availability(p.stock_quantity);
    const hidden = !p.is_active;
    return `
      <article class="pcard glass ${hidden ? 'hidden-product' : ''}">
        <div style="position:relative">${thumb(p.image_url)}<span class="tag">${hidden ? '<span class="pill neutral" style="position:absolute;top:8px;left:8px">Hidden</span>' : ''}</span></div>
        <div class="body">
          <div class="brand">${esc(brandName(p.brand_id) || 'No brand')}</div>
          <h3>${esc(p.name)}</h3>
          <div class="sub">${esc(CONC_SHORT[p.concentration] || p.concentration)} · ${esc(p.size_ml)} ml${p.fragrance_family ? ` · ${esc(p.fragrance_family)}` : ''}</div>
          <div class="meta"><span class="price">${money(p.price)}</span><span class="pill ${a.cls}">${esc(a.label)}</span></div>
          <div class="actions">
            <button class="btn secondary small" data-act="edit-product" data-id="${esc(p._id)}">${icon('edit')} Edit</button>
            <button class="btn secondary small" data-act="toggle-product" data-id="${esc(p._id)}">${hidden ? `${icon('eye')} Show` : `${icon('eyeoff')} Hide`}</button>
          </div>
        </div>
      </article>`;
  }

  function paintProducts() {
    const P = S.products;
    const box = $('#p-list');
    if (!box || S.route !== 'products') return;
    if (P.loading && !P.items.length) { box.innerHTML = loader; return; }
    if (P.error && !P.items.length) { box.innerHTML = stateBlock('refresh', 'Could not load products', P.error, true); return; }
    if (!P.items.length) {
      box.innerHTML = stateBlock('package', P.search || P.status !== 'all' ? 'No fragrances found' : 'No fragrances yet', P.search || P.status !== 'all' ? 'Try another search or filter.' : 'Add your first fragrance to start selling.');
      return;
    }
    box.innerHTML = `
      <div class="products">${P.items.map(productCard).join('')}</div>
      ${P.page < P.pages ? `<div class="more"><button class="btn secondary" data-act="more-products">${P.loading ? '<span class="spin"></span>' : `Show more (${P.items.length} of ${P.total})`}</button></div>` : ''}`;
  }

  async function toggleProduct(id, btn) {
    const p = S.products.items.find((x) => x._id === id);
    if (!p) return;
    const hide = p.is_active;
    if (hide) {
      const ok = await confirmDialog({ title: 'Hide this fragrance?', message: `${p.name} will no longer be shown to customers. You can show it again at any time.`, confirmLabel: 'Hide' });
      if (!ok) return;
    }
    await busy(btn, async () => {
      try {
        if (hide) await api(`/products/${id}`, { method: 'DELETE' });
        else await api(`/products/${id}`, { method: 'PATCH', body: { is_active: true } });
        p.is_active = !hide;
        toast(hide ? 'Fragrance hidden' : 'Fragrance is visible again');
        if (S.products.status !== 'all') await loadProducts(true);
        else paintProducts();
        refreshStats();
      } catch (e) { toast(e.message); }
    });
  }

  const toList = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);

  async function openProductForm(id) {
    const m = openModal({ title: id ? 'Edit fragrance' : 'Add fragrance', body: loader });
    let product = null;
    let brands = [];
    try {
      const jobs = [api('/brands')];
      if (id) jobs.push(api(`/admin/products/${id}`));
      const [b, p] = await Promise.all(jobs);
      brands = (b.brands || []).filter(Boolean);
      product = p ? p.product : null;
    } catch (e) {
      m.setBody(stateBlock('refresh', 'Could not load', e.message));
      return;
    }

    const v = product || { brand_id: '', name: '', sku: '', concentration: 'EDP', size_ml: 100, gender: 'Unisex', fragrance_family: '', price: '', stock_quantity: 0, image_url: '', description: '', top_notes: [], middle_notes: [], base_notes: [], is_active: true };
    const brandOptions = (selected) =>
      `<option value="">Choose a brand…</option>${brands.map((b) => `<option value="${esc(b._id)}" ${b._id === selected ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}`;

    m.setBody(`
      <form id="pf" novalidate>
        <div id="pf-preview">${thumb(v.image_url, 'preview')}</div>
        <div class="grid-2">
          <label class="field"><span>Brand</span><select class="input" name="brand_id">${brandOptions(idOf(v.brand_id))}</select><div class="err" data-err="brand_id"></div></label>
          <div class="brand-add"><label class="field"><span>New brand</span><input class="input" id="new-brand" placeholder="e.g. Dior" /></label><button type="button" class="btn secondary small" id="add-brand">Add</button></div>
        </div>
        <div class="grid-2">
          <label class="field"><span>Name</span><input class="input" name="name" value="${esc(v.name)}" /><div class="err" data-err="name"></div></label>
          <label class="field"><span>Reference (SKU)</span><input class="input" name="sku" value="${esc(v.sku)}" style="text-transform:uppercase" /><small>Must be unique. Shown in capitals.</small><div class="err" data-err="sku"></div></label>
        </div>
        <div class="grid-2">
          <div class="field"><p class="lbl">Concentration</p><div class="chips" data-group="concentration">${CONCENTRATIONS.map(([k, l]) => `<button type="button" class="chip ${v.concentration === k ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div></div>
          <div class="field"><p class="lbl">For</p><div class="chips" data-group="gender">${GENDERS.map((g) => `<button type="button" class="chip ${v.gender === g ? 'on' : ''}" data-v="${g}">${g}</button>`).join('')}</div></div>
        </div>
        <div class="grid-2">
          <label class="field"><span>Size (ml)</span><input class="input" name="size_ml" inputmode="numeric" value="${esc(v.size_ml)}" /><div class="err" data-err="size_ml"></div></label>
          <label class="field"><span>Price (${CURRENCY})</span><input class="input" name="price" inputmode="decimal" value="${esc(v.price)}" /><div class="err" data-err="price"></div></label>
        </div>
        <div class="grid-2">
          <label class="field"><span>Stock (units)</span><input class="input" name="stock_quantity" inputmode="numeric" value="${esc(v.stock_quantity)}" /><div class="err" data-err="stock_quantity"></div></label>
          <label class="field"><span>Fragrance family</span><input class="input" name="fragrance_family" value="${esc(v.fragrance_family)}" placeholder="Woody, Floral, Fresh…" /></label>
        </div>
        <label class="field"><span>Image URL</span><input class="input" name="image_url" value="${esc(v.image_url)}" placeholder="https://…" /><small>Images are stored as links. The preview above updates as you type.</small></label>
        <label class="field"><span>Description</span><textarea class="input" name="description">${esc(v.description)}</textarea></label>
        <div class="grid-2">
          <label class="field"><span>Top notes</span><input class="input" name="top_notes" value="${esc((v.top_notes || []).join(', '))}" /><small>Separate with commas</small></label>
          <label class="field"><span>Heart notes</span><input class="input" name="middle_notes" value="${esc((v.middle_notes || []).join(', '))}" /><small>Separate with commas</small></label>
        </div>
        <label class="field"><span>Base notes</span><input class="input" name="base_notes" value="${esc((v.base_notes || []).join(', '))}" /><small>Separate with commas</small></label>
        <div class="switch"><div class="txt"><b>Visible in store</b><small>Hidden fragrances are not shown to customers.</small></div><label class="toggle"><input type="checkbox" name="is_active" ${v.is_active ? 'checked' : ''} /><i></i></label></div>
        <div class="form-error" id="pf-error" hidden></div>
      </form>`);
    m.setFoot(`<button class="btn secondary" data-close-btn>Cancel</button><button class="btn" id="pf-save">${id ? 'Save changes' : 'Create fragrance'}</button>`);

    const form = $('#pf', m.el);
    const state = { concentration: v.concentration, gender: v.gender };
    $('[data-close-btn]', m.el).addEventListener('click', () => m.close());

    $$('.chips[data-group]', form).forEach((group) => {
      group.addEventListener('click', (e) => {
        const b = e.target.closest('.chip');
        if (!b) return;
        state[group.dataset.group] = b.dataset.v;
        $$('.chip', group).forEach((c) => c.classList.toggle('on', c === b));
      });
    });

    $('input[name=image_url]', form).addEventListener('input', (e) => {
      $('#pf-preview', m.el).innerHTML = thumb(e.target.value.trim(), 'preview');
    });

    $('#add-brand', m.el).addEventListener('click', async (e) => {
      const input = $('#new-brand', m.el);
      const name = input.value.trim();
      if (!name) return;
      await busy(e.currentTarget, async () => {
        try {
          const res = await api('/brands', { method: 'POST', body: { name } });
          const brand = res.brand;
          brands.push(brand);
          brands.sort((a, b) => a.name.localeCompare(b.name));
          $('select[name=brand_id]', form).innerHTML = brandOptions(brand._id);
          input.value = '';
          toast(`${brand.name} added`);
        } catch (ex) { toast(ex.message); }
      });
    });

    $('#pf-save', m.el).addEventListener('click', async (e) => {
      const f = form.elements;
      const errors = {};
      const size = Number(f.size_ml.value);
      const price = Number(f.price.value);
      const stock = Number(f.stock_quantity.value);
      if (!f.brand_id.value) errors.brand_id = 'Choose a brand (or add one).';
      if (!f.name.value.trim()) errors.name = 'Enter the fragrance name.';
      if (!f.sku.value.trim()) errors.sku = 'Enter a unique reference (SKU).';
      if (!Number.isFinite(size) || size <= 0) errors.size_ml = 'Enter the size in ml.';
      if (f.price.value.trim() === '' || !Number.isFinite(price) || price < 0) errors.price = 'Enter a valid price.';
      if (!Number.isInteger(stock) || stock < 0) errors.stock_quantity = 'Stock must be a whole number, 0 or more.';
      $$('[data-err]', form).forEach((el) => { el.textContent = errors[el.dataset.err] || ''; });
      const formErr = $('#pf-error', m.el);
      formErr.hidden = true;
      if (Object.keys(errors).length) { const first = $(`[name=${Object.keys(errors)[0]}]`, form); if (first) first.focus(); return; }

      const data = {
        brand_id: f.brand_id.value,
        name: f.name.value.trim(),
        sku: f.sku.value.trim(),
        concentration: state.concentration,
        size_ml: size,
        gender: state.gender,
        fragrance_family: f.fragrance_family.value.trim(),
        price,
        stock_quantity: stock,
        image_url: f.image_url.value.trim(),
        description: f.description.value.trim(),
        top_notes: toList(f.top_notes.value),
        middle_notes: toList(f.middle_notes.value),
        base_notes: toList(f.base_notes.value),
        is_active: f.is_active.checked,
      };
      await busy(e.currentTarget, async () => {
        try {
          if (id) await api(`/products/${id}`, { method: 'PATCH', body: data });
          else await api('/products', { method: 'POST', body: data });
          toast(id ? 'Fragrance updated' : 'Fragrance created');
          m.close();
          if (S.route === 'products') loadProducts(true);
          refreshStats();
        } catch (ex) {
          formErr.textContent = ex.message;
          formErr.hidden = false;
        }
      });
    });
  }

  // ================================================================ ORDERS
  function viewOrders() {
    $('#view').innerHTML = `
      <div class="page-head"><h1>Orders</h1><button class="icon-btn" data-act="refresh-orders" title="Refresh" aria-label="Refresh">${icon('refresh')}</button></div>
      <div class="toolbar orders-toolbar"><div class="seg" id="o-tabs"></div></div>
      <div id="o-list">${loader}</div>`;
    paintOrderTabs();
    loadOrders();
    refreshStats();
    S.poll = setInterval(() => { loadOrders(true); refreshStats(); }, POLL_MS);
  }

  function paintOrderTabs() {
    const box = $('#o-tabs');
    if (!box) return;
    const st = S.stats;
    const tabs = [['review', 'To review', st && st.pending_orders], ['ship', 'To ship', st && st.accepted_orders], ['history', 'History', 0]];
    box.innerHTML = tabs
      .map(([k, l, n]) => `<button class="${S.orders.section === k ? 'on' : ''}" data-act="o-section" data-v="${k}">${l}${n ? `<span class="count">${n}</span>` : ''}</button>`)
      .join('');
  }

  async function loadOrders(silent = false) {
    const O = S.orders;
    const req = ++O.req;
    const section = O.section;
    if (!silent) { O.rows = null; O.error = ''; paintOrders(); }
    try {
      const res = await api(`/admin/orders?status=${encodeURIComponent(SECTION_STATUS[section])}&limit=200`);
      if (req !== O.req || section !== O.section) return;
      O.rows = res.orders;
      O.error = '';
    } catch (e) {
      if (req !== O.req) return;
      if (!silent || !O.rows) O.error = e.message;
    }
    paintOrders();
  }

  function orderActions(order) {
    const busyNow = S.orders.busyId === order._id;
    const dis = busyNow ? 'disabled' : '';
    if (order.status === 'pending') {
      return `<div class="actions"><button class="btn danger small" ${dis} data-act="o-reject" data-id="${esc(order._id)}">Reject</button><button class="btn small" ${dis} data-act="o-accept" data-id="${esc(order._id)}">${busyNow ? '<span class="spin"></span>' : 'Accept order'}</button></div>`;
    }
    if (order.status === 'accepted') {
      return `<div class="actions"><button class="btn danger small" ${dis} data-act="o-reject" data-id="${esc(order._id)}">Reject</button><button class="btn small" ${dis} data-act="o-ship" data-id="${esc(order._id)}">${busyNow ? '<span class="spin"></span>' : 'Mark as shipped'}</button></div>`;
    }
    if (order.status === 'shipped') return '<div class="wait">Shipped. Waiting for the customer to confirm delivery.</div>';
    return '';
  }

  function orderCard({ order, items }) {
    const first = items[0];
    const units = items.reduce((s, i) => s + i.quantity, 0);
    const customer = order.user_id && typeof order.user_id === 'object' ? order.user_id : null;
    const addr = order.shipping_address_snapshot || {};
    const more = items.length > 1 ? ` <small>+${items.length - 1} more</small>` : '';
    return `
      <article class="ocard glass" data-act="o-detail" data-id="${esc(order._id)}">
        <div class="top-row">
          ${thumb(first ? lineImage(first) : '')}
          <div class="info">
            <div class="line1"><span class="ref">${esc(orderRef(order.order_number))}</span>${pill(order.status)}</div>
            <div class="name">${esc(first ? first.product_name_snapshot : 'Order')}${more}</div>
            <div class="l">${esc(customer ? customer.full_name : addr.recipient_name || '')}</div>
            <div class="l">${esc([addr.city, addr.wilaya].filter(Boolean).join(', '))}${addr.phone ? ` · ${esc(addr.phone)}` : ''}</div>
            ${order.customer_note ? `<div class="l">Note: ${esc(order.customer_note)}</div>` : ''}
            <div class="m">${units} item${units === 1 ? '' : 's'} · ${esc(fmtDate(order.placed_at))}</div>
            <div class="total">${money(order.total_amount)}</div>
          </div>
        </div>
        ${orderActions(order)}
      </article>`;
  }

  function paintOrders() {
    const O = S.orders;
    const box = $('#o-list');
    if (!box || S.route !== 'orders') return;
    if (O.rows === null && !O.error) { box.innerHTML = loader; return; }
    if (O.rows === null) { box.innerHTML = stateBlock('refresh', 'Could not load orders', O.error, true); return; }
    if (!O.rows.length) { const [t, msg] = EMPTY_ORDERS[O.section]; box.innerHTML = stateBlock('receipt', t, msg); return; }
    box.innerHTML = `<div class="orders">${O.rows.map(orderCard).join('')}</div>`;
  }

  async function changeOrder(id, status, doneMessage) {
    const O = S.orders;
    O.busyId = id;
    paintOrders();
    try {
      await api(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status } });
      toast(doneMessage);
      O.busyId = '';
      await Promise.all([loadOrders(true), refreshStats()]);
      return true;
    } catch (e) {
      toast(e.message);
      O.busyId = '';
      paintOrders();
      return false;
    }
  }

  async function rejectOrder(id) {
    const ok = await confirmDialog({ title: 'Reject this order?', message: 'The customer will see it as rejected and the items return to stock.', confirmLabel: 'Reject', danger: true, cancelLabel: 'Keep' });
    if (!ok) return false;
    return changeOrder(id, 'rejected', 'Order rejected');
  }

  function orderDetailHtml({ order, items }) {
    const customer = order.user_id && typeof order.user_id === 'object' ? order.user_id : null;
    const a = order.shipping_address_snapshot || {};
    const s = order.status;
    const reached = {
      placed: true,
      accepted: ['accepted', 'shipped', 'delivered'].includes(s),
      shipped: ['shipped', 'delivered'].includes(s),
      delivered: s === 'delivered',
    };
    const steps = ['placed', 'accepted', 'shipped', 'delivered'];
    const stamp = { placed: order.placed_at, accepted: order.accepted_at, shipped: order.shipped_at, delivered: order.delivered_at };
    const timeline = ['rejected', 'cancelled'].includes(s)
      ? ''
      : `<div class="steps">${steps.map((k) => `<div class="${reached[k] ? 'done' : ''}">${k[0].toUpperCase() + k.slice(1)}${stamp[k] && reached[k] ? `<br>${esc(fmtDate(stamp[k]))}` : ''}</div>`).join('')}</div>`;
    return `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px"><span class="ref" style="font-size:13px">${esc(orderRef(order.order_number))}</span>${pill(s)}<span style="color:var(--muted);font-size:12px;margin-left:auto">${esc(fmtDateTime(order.placed_at))}</span></div>
      ${timeline}
      <p class="section-title" style="margin-top:6px">Items</p>
      ${items.map((it) => `<div class="line-item">${thumb(lineImage(it))}<div class="nm">${esc(it.product_name_snapshot)}<small>${esc(it.concentration_snapshot || '')} · ${esc(it.size_ml_snapshot)} ml · ${esc(it.sku_snapshot || '')}</small><small>${esc(it.quantity)} × ${money(it.unit_price)}</small></div><div class="amt">${money(it.line_total)}</div></div>`).join('')}
      <div style="margin-top:10px">
        <div class="kv"><span>Subtotal</span><b>${money(order.subtotal)}</b></div>
        <div class="kv"><span>Delivery</span><b>${money(order.delivery_fee)}</b></div>
        <div class="kv total"><span>Total</span><b>${money(order.total_amount)}</b></div>
        <div class="kv"><span>Payment</span><b>Cash on delivery · ${order.payment_status === 'paid' ? 'Paid' : 'Unpaid'}</b></div>
      </div>
      <p class="section-title">Customer</p>
      <div class="addr"><b>${esc(customer ? customer.full_name : a.recipient_name || '')}</b>${customer ? `<p>${esc(customer.email)}${customer.phone ? ` · ${esc(customer.phone)}` : ''}</p>` : ''}</div>
      <p class="section-title" style="margin-top:18px">Delivery address</p>
      <div class="addr"><b>${esc(a.recipient_name || '')}</b><p>${esc([a.street_address, a.city, a.wilaya, a.postal_code].filter(Boolean).join(', '))}</p><p>${esc(a.phone || '')}</p>${a.delivery_instructions ? `<p>Instructions: ${esc(a.delivery_instructions)}</p>` : ''}</div>
      ${order.customer_note ? `<p class="section-title" style="margin-top:18px">Customer note</p><div class="addr"><p style="margin:0">${esc(order.customer_note)}</p></div>` : ''}
      ${s === 'shipped' ? '<div class="wait" style="margin-top:14px;font-size:12.5px;color:var(--accent-dark);background:var(--accent-soft);border-radius:11px;padding:9px 12px">Waiting for the customer to confirm delivery.</div>' : ''}`;
  }

  function openOrderDetail(id) {
    const row = (S.orders.rows || []).find((r) => r.order._id === id);
    if (!row) return;
    const m = openModal({ title: 'Order details', body: orderDetailHtml(row) });
    const s = row.order.status;
    if (s === 'pending' || s === 'accepted') {
      const next = s === 'pending' ? ['accepted', 'Accept order', 'Order accepted'] : ['shipped', 'Mark as shipped', 'Marked as shipped'];
      m.setFoot(`<button class="btn danger" data-r>Reject</button><button class="btn" data-n>${next[1]}</button>`);
      $('[data-r]', m.el).addEventListener('click', async (e) => {
        await busy(e.currentTarget, async () => { if (await rejectOrder(id)) m.close(); });
      });
      $('[data-n]', m.el).addEventListener('click', async (e) => {
        await busy(e.currentTarget, async () => { if (await changeOrder(id, next[0], next[2])) m.close(); });
      });
    }
  }

  // ================================================================ CUSTOMERS
  function viewCustomers() {
    $('#view').innerHTML = `
      <div class="page-head"><h1>Customers</h1></div>
      <div class="toolbar"><div class="search">${icon('search')}<input class="input" id="c-search" type="search" placeholder="Search name, email or phone…" value="${esc(S.customers.search)}" /></div></div>
      <div id="c-list">${loader}</div>`;
    loadCustomers();
  }

  async function loadCustomers() {
    const C = S.customers;
    const req = ++C.req;
    try {
      const q = new URLSearchParams({ role: 'customer', limit: '500' });
      if (C.search.trim()) q.set('search', C.search.trim());
      const res = await api(`/admin/users?${q}`);
      if (req !== C.req) return;
      C.rows = res.users;
      C.error = '';
    } catch (e) {
      if (req !== C.req) return;
      C.error = e.message;
      C.rows = null;
    }
    paintCustomers();
  }

  function paintCustomers() {
    const C = S.customers;
    const box = $('#c-list');
    if (!box || S.route !== 'customers') return;
    if (C.rows === null) { box.innerHTML = C.error ? stateBlock('refresh', 'Could not load customers', C.error, true) : loader; return; }
    if (!C.rows.length) { box.innerHTML = stateBlock('users', C.search ? 'No customers found' : 'No customers yet', C.search ? 'Try another search.' : 'New sign-ups will appear here.'); return; }
    box.innerHTML = `<div class="list">${C.rows.map((u) => `
      <article class="ccard glass" data-act="c-detail" data-id="${esc(u._id)}">
        <div class="avatar">${accountAvatar()}</div>
        <div class="t">
          <div class="nm"><b>${esc(u.full_name)}</b>${u.is_active ? '' : '<span class="pill rejected">Deactivated</span>'}</div>
          <div class="em">${esc(u.email)}</div>
          <div class="mt">${u.orders_count} order${u.orders_count === 1 ? '' : 's'} · ${money(u.total_spent)} delivered</div>
        </div>${icon('chevron')}
      </article>`).join('')}</div>`;
  }

  const detailRow = (ic, label, value) => `<div class="detail"><div class="ic">${icon(ic)}</div><div><div class="lb">${esc(label)}</div><div class="vl">${esc(value)}</div></div></div>`;

  async function openCustomer(id) {
    const m = openModal({ title: 'Customer', body: loader });
    let data;
    try { data = await api(`/admin/users/${id}`); } catch (e) { m.setBody(stateBlock('refresh', 'Could not load customer', e.message)); return; }
    const render = () => {
      const { user, addresses, orders } = data;
      m.setBody(`
        <div class="glass profile-card" style="padding:22px 16px;background:rgba(255,255,255,0.06)">
          <div class="avatar">${accountAvatar()}</div>
          <h2>${esc(user.full_name)}</h2><div class="em">${esc(user.email)}</div>
          <div class="role-pill ${user.is_active ? '' : 'off'}">${user.is_active ? 'ACTIVE CUSTOMER' : 'DEACTIVATED'}</div>
        </div>
        <div class="glass stats" style="background:rgba(255,255,255,0.06)">
          <div class="stat"><b class="sm">${user.orders_count}</b><span>ORDERS</span></div>
          <div class="stat"><b class="sm">${money(user.total_spent)}</b><span>DELIVERED</span></div>
          <div class="stat"><b class="sm">${addresses.length}</b><span>ADDRESSES</span></div>
        </div>
        <p class="section-title">Contact details</p>
        <div class="glass card-block" style="background:rgba(255,255,255,0.06)">
          ${detailRow('mail', 'Email address', user.email)}
          ${detailRow('phone', 'Phone', user.phone || 'Not provided')}
          ${detailRow('hash', 'Customer ID', user._id)}
          ${detailRow('calendar', 'Member since', fmtDate(user.created_at) || '—')}
        </div>
        <p class="section-title">Saved addresses</p>
        ${addresses.length ? addresses.map((a) => `<div class="addr"><b>${esc(a.label)}${a.is_default ? ' · Default' : ''} — ${esc(a.recipient_name)}</b><p>${esc([a.street_address, a.city, a.wilaya, a.postal_code].filter(Boolean).join(', '))}</p><p>${esc(a.phone)}</p></div>`).join('') : '<div class="empty-note">No saved addresses.</div>'}
        <p class="section-title">Order history</p>
        ${orders.length ? orders.map(({ order, items }) => `<div class="hist"><div class="t"><span class="ref">${esc(orderRef(order.order_number))}</span>${pill(order.status)}</div>${items.map((it) => `<p>${esc(it.quantity)} × ${esc(it.product_name_snapshot)}</p>`).join('')}<div class="b"><span>${esc(fmtDate(order.placed_at))}</span><b>${money(order.total_amount)}</b></div></div>`).join('') : '<div class="empty-note">This customer has not ordered yet.</div>'}`);
      m.setFoot(`<button class="btn ${user.is_active ? 'danger' : 'secondary'}" data-toggle>${user.is_active ? 'Deactivate account' : 'Reactivate account'}</button>`);
      $('[data-toggle]', m.el).addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        const next = !user.is_active;
        const ok = await confirmDialog({
          title: next ? 'Reactivate account?' : 'Deactivate account?',
          message: next ? `${user.full_name} will be able to sign in again.` : `${user.full_name} will no longer be able to sign in. Their orders are kept.`,
          confirmLabel: next ? 'Reactivate' : 'Deactivate',
          danger: !next,
        });
        if (!ok) return;
        await busy(btn, async () => {
          try {
            await api(`/admin/users/${user._id}/status`, { method: 'PATCH', body: { is_active: next } });
            data.user.is_active = next;
            toast(next ? 'Account reactivated' : 'Account deactivated');
            render();
            loadCustomers();
          } catch (ex) { toast(ex.message); }
        });
      });
    };
    render();
  }

  // ================================================================ ACCOUNT
  async function viewAccount() {
    $('#view').innerHTML = `<div class="page-head"><h1>Account</h1></div><div id="a-box">${loader}</div>`;
    try {
      const [me] = await Promise.all([api('/users/me'), refreshStats()]);
      S.user = { ...S.user, ...me.user };
      paintMe();
    } catch (e) {
      if (S.route === 'account') $('#a-box').innerHTML = stateBlock('refresh', 'Could not load your account', e.message, true);
      return;
    }
    if (S.route !== 'account') return;
    const u = S.user;
    $('#a-box').innerHTML = `
      <div class="account">
        <div class="glass profile-card"><div class="avatar">${accountAvatar()}</div><h2>${esc(u.full_name)}</h2><div class="em">${esc(u.email)}</div><div class="role-pill">STORE ADMINISTRATOR</div></div>
        <div class="glass stats" id="a-stats"></div>
        <p class="section-title">Account details</p>
        <div class="glass card-block">
          ${detailRow('mail', 'Email address', u.email)}
          ${detailRow('phone', 'Phone', u.phone || 'Not added yet')}
          ${detailRow('user', 'Full name', u.full_name)}
          ${detailRow('hash', 'Admin ID', u._id || u.id || '—')}
          ${detailRow('shield', 'Account type', 'Administrator')}
          ${detailRow('calendar', 'Member since', fmtDate(u.created_at) || '—')}
          <div id="a-revenue"></div>
        </div>
        <p class="section-title">Manage</p>
        <div class="glass card-block">
          <div class="detail click" data-act="edit-profile"><div class="ic">${icon('edit')}</div><div class="vl" style="margin:0;color:var(--text)">Personal information</div><span class="chev">${icon('chevron')}</span></div>
          <div class="detail click" data-act="change-password"><div class="ic">${icon('key')}</div><div class="vl" style="margin:0;color:var(--text)">Change password</div><span class="chev">${icon('chevron')}</span></div>
        </div>
        <button class="btn danger block" style="margin-top:18px;height:48px" data-act="logout">${icon('logout')} Sign out</button>
      </div>`;
    paintAccountStats();
  }

  function paintAccountStats() {
    const box = $('#a-stats');
    if (!box) return;
    const st = S.stats;
    const items = [[st ? st.customers : '—', 'CUSTOMERS'], [st ? st.active_products : '—', 'PRODUCTS'], [st ? st.pending_orders : '—', 'TO REVIEW']];
    box.innerHTML = items.map(([n, l]) => `<div class="stat"><b>${esc(n)}</b><span>${l}</span></div>`).join('');
    const rev = $('#a-revenue');
    if (rev) rev.innerHTML = st ? detailRow('cash', 'Revenue collected', money(st.paid_revenue)) : '';
  }

  function openEditProfile() {
    const u = S.user;
    const m = openModal({
      title: 'Personal information',
      narrow: true,
      body: `<form id="ef" novalidate>
        <label class="field"><span>Full name</span><input class="input" name="full_name" value="${esc(u.full_name)}" /><div class="err" data-err="full_name"></div></label>
        <label class="field"><span>Phone</span><input class="input" name="phone" value="${esc(u.phone || '')}" /></label>
        <label class="field"><span>Email</span><input class="input" value="${esc(u.email)}" disabled /><small>The email cannot be changed here.</small></label>
        <div class="form-error" id="ef-error" hidden></div></form>`,
      foot: '<button class="btn secondary" data-c>Cancel</button><button class="btn" data-s>Save changes</button>',
    });
    $('[data-c]', m.el).addEventListener('click', () => m.close());
    $('[data-s]', m.el).addEventListener('click', async (e) => {
      const f = $('#ef', m.el).elements;
      const err = $('#ef-error', m.el);
      err.hidden = true;
      if (!f.full_name.value.trim()) { $('[data-err=full_name]', m.el).textContent = 'Enter your name.'; return; }
      await busy(e.currentTarget, async () => {
        try {
          const res = await api('/users/me', { method: 'PATCH', body: { full_name: f.full_name.value.trim(), phone: f.phone.value.trim() || null } });
          S.user = { ...S.user, ...res.user };
          paintMe();
          toast('Profile updated');
          m.close();
          if (S.route === 'account') viewAccount();
        } catch (ex) { err.textContent = ex.message; err.hidden = false; }
      });
    });
  }

  function openChangePassword() {
    const m = openModal({
      title: 'Change password',
      narrow: true,
      body: `<form id="pw" novalidate>
        <label class="field"><span>Current password</span><input class="input" type="password" name="current" autocomplete="current-password" /></label>
        <label class="field"><span>New password</span><input class="input" type="password" name="next" autocomplete="new-password" /><small>At least 8 characters.</small></label>
        <label class="field"><span>Confirm new password</span><input class="input" type="password" name="again" autocomplete="new-password" /></label>
        <div class="form-error" id="pw-error" hidden></div></form>`,
      foot: '<button class="btn secondary" data-c>Cancel</button><button class="btn" data-s>Update password</button>',
    });
    $('[data-c]', m.el).addEventListener('click', () => m.close());
    $('[data-s]', m.el).addEventListener('click', async (e) => {
      const f = $('#pw', m.el).elements;
      const err = $('#pw-error', m.el);
      const fail = (msg) => { err.textContent = msg; err.hidden = false; };
      err.hidden = true;
      if (!f.current.value) return fail('Enter your current password.');
      if (f.next.value.length < 8) return fail('The new password must have at least 8 characters.');
      if (f.next.value !== f.again.value) return fail('The two new passwords do not match.');
      await busy(e.currentTarget, async () => {
        try {
          await api('/users/me/password', { method: 'PATCH', keepSession: true, body: { current_password: f.current.value, new_password: f.next.value } });
          toast('Password updated. Please sign in again.');
          m.close();
          setTimeout(() => logout(), 900);
        } catch (ex) { fail(ex.message); }
      });
    });
  }

  async function askLogout() {
    const ok = await confirmDialog({ title: 'Sign out', message: 'You will need to sign in again to manage the store.', confirmLabel: 'Sign out', danger: true });
    if (ok) logout();
  }

  // ---------------------------------------------------------------- events
  const ACTIONS = {
    'add-product': () => openProductForm(),
    'edit-product': (t) => openProductForm(t.dataset.id),
    'toggle-product': (t) => toggleProduct(t.dataset.id, t),
    'more-products': (t) => { if (!S.products.loading) { S.products.loading = true; paintProducts(); loadProducts(false); } },
    'p-status': (t) => {
      S.products.status = t.dataset.v;
      $$('#p-status .chip').forEach((c) => c.classList.toggle('on', c === t));
      loadProducts(true);
    },
    'o-section': (t) => { S.orders.section = t.dataset.v; paintOrderTabs(); loadOrders(); },
    'refresh-orders': () => { loadOrders(); refreshStats(); },
    'o-accept': (t) => changeOrder(t.dataset.id, 'accepted', 'Order accepted'),
    'o-ship': (t) => changeOrder(t.dataset.id, 'shipped', 'Marked as shipped'),
    'o-reject': (t) => rejectOrder(t.dataset.id),
    'o-detail': (t) => openOrderDetail(t.dataset.id),
    'c-detail': (t) => openCustomer(t.dataset.id),
    'edit-profile': () => openEditProfile(),
    'change-password': () => openChangePassword(),
    logout: () => askLogout(),
    retry: () => route(),
  };

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]');
    if (!t || !ACTIONS[t.dataset.act]) return;
    ACTIONS[t.dataset.act](t, e);
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'p-search') {
      S.products.search = e.target.value;
      debouncedProducts();
    } else if (e.target.id === 'c-search') {
      S.customers.search = e.target.value;
      debouncedCustomers();
    }
  });
  const debouncedProducts = debounce(() => loadProducts(true), 300);
  const debouncedCustomers = debounce(() => loadCustomers(), 300);

  // ---------------------------------------------------------------- start
  async function start() {
    renderShell();
    if (!location.hash) history.replaceState(null, '', '#/products');
    route();
    refreshStats();
  }

  async function boot() {
    if (!S.token) { renderLogin(); return; }
    $('#root').innerHTML = loader;
    try {
      const res = await api('/users/me');
      if (!res.user || res.user.role !== 'admin') { logout('This dashboard is for store administrators only.'); return; }
      S.user = res.user;
      await start();
    } catch (e) {
      if (S.token) renderLogin(e.message); // keep the saved session: only a 401 clears it
    }
  }

  boot();
})();
