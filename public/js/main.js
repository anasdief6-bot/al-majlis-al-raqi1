// ============ المجلس الراقي — Storefront logic ============

const ICONS = {
  sofa: '<path d="M4 12v-2a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v2"/><path d="M3 12h18v5a1 1 0 0 1-1 1h-1v2h-2v-2H7v2H5v-2H4a1 1 0 0 1-1-1z"/><path d="M5 12V9"/><path d="M19 12V9"/>',
  bed: '<path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7"/><path d="M3 18v2"/><path d="M21 18v2"/><path d="M3 13h18"/><path d="M7 9V6a1 1 0 0 1 1-1h3v4"/>',
  table: '<path d="M3 8h18"/><path d="M3 8l2 12"/><path d="M21 8l-2 12"/><path d="M8 8v-2a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  desk: '<path d="M3 10h18"/><path d="M5 10v9"/><path d="M19 10v9"/><path d="M3 19h18"/><path d="M9 10V6h6v4"/>',
  kids: '<path d="M4 20V10a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10"/><path d="M4 20h16"/><path d="M4 14h16"/><path d="M8 8V5"/><path d="M16 8V5"/><circle cx="12" cy="4" r="1"/>',
  majlis: '<path d="M3 16c0-1.5 1-2.5 2.5-2.5h13c1.5 0 2.5 1 2.5 2.5"/><path d="M3 16v3h18v-3"/><path d="M7 13.5V11a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v2.5"/>',
  lighting: '<path d="M8 4h8l-2 6H10z"/><path d="M12 10v7"/><path d="M8 21h8"/><path d="M9 21c0-1.5 1-3 3-3s3 1.5 3 3"/>',
  rug: '<rect x="3" y="5" width="18" height="14" rx="1"/><rect x="6" y="8" width="12" height="8" rx="0.5"/><path d="M3 12h3M18 12h3"/>',
  mirror: '<ellipse cx="12" cy="9" rx="6" ry="7"/><path d="M12 16v5"/><path d="M9 21h6"/>',
  decor: '<path d="M9 3h6l-1 4c2 1.5 3 3.5 3 6a5 5 0 0 1-10 0c0-2.5 1-4.5 3-6z"/><path d="M9 21h6"/>',
  outdoor: '<path d="M12 3c4 0 7 3 7 6H5c0-3 3-6 7-6z"/><path d="M12 3v15"/><path d="M9 21c0-1.5 1.5-3 3-3s3 1.5 3 3"/>',
  kitchen: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 4v16"/><circle cx="9" cy="12" r="0.6"/><circle cx="15" cy="12" r="0.6"/>',
  wardrobe: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M5 7h14"/><path d="M12 7v14"/><circle cx="9.5" cy="14" r="0.6"/><circle cx="14.5" cy="14" r="0.6"/>',
  'tv-unit': '<rect x="3" y="4" width="18" height="11" rx="1"/><path d="M8 15l-2 4M16 15l2 4"/><path d="M7 8h6M7 11h4"/>',
};

function iconSVG(name, size = 26) {
  const paths = ICONS[name] || ICONS.sofa;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

const SAR = (n) => `${Number(n).toLocaleString('ar-SA')} ر.س`;

/* ------------------------- State ------------------------- */

let categories = [];
let products = [];
let activeFilter = 'all';
let cart = JSON.parse(localStorage.getItem('majlis_cart') || '[]');

/* ------------------------- Fetch ------------------------- */

async function loadData() {
  try {
    const [catRes, prodRes] = await Promise.all([
      fetch('/api/categories'),
      fetch('/api/products'),
    ]);
    categories = await catRes.json();
    products = await prodRes.json();
    renderCategories();
    renderFilters();
    renderProducts();
    setupScrollReveal();
  } catch (err) {
    document.getElementById('categoryLoading').textContent = 'تعذر تحميل البيانات. تأكد من تشغيل الخادم وقاعدة البيانات.';
    document.getElementById('productLoading').textContent = 'تعذر تحميل المنتجات.';
    console.error(err);
  }
}

/* ------------------------- Render ------------------------- */

function renderCategories() {
  const grid = document.getElementById('categoryGrid');
  if (!categories.length) {
    grid.innerHTML = '<p class="loading-note">لا توجد تصنيفات بعد. أضِفها من لوحة التحكم.</p>';
    return;
  }
  grid.innerHTML = categories
    .map(
      (c) => `
      <a href="#products" class="category-card reveal" data-cat="${c._id}" onclick="setFilter('${c._id}')">
        ${iconSVG(c.icon, 34)}
        <h3>${c.nameAr}</h3>
        <p>${c.nameEn || ''}</p>
      </a>`
    )
    .join('');
}

function renderFilters() {
  const row = document.getElementById('filterRow');
  const chips = categories
    .map((c) => `<button class="filter-chip" data-filter="${c._id}">${c.nameAr}</button>`)
    .join('');
  row.innerHTML = `<button class="filter-chip active" data-filter="all">الكل</button>${chips}`;
  row.querySelectorAll('.filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
  });
}

function setFilter(id) {
  activeFilter = id;
  document.querySelectorAll('.filter-chip').forEach((b) => {
    b.classList.toggle('active', b.dataset.filter === id);
  });
  renderProducts();
  setupScrollReveal();
}
window.setFilter = setFilter;

function renderProducts() {
  const grid = document.getElementById('productGrid');
  const list =
    activeFilter === 'all'
      ? products
      : products.filter((p) => (p.category && (p.category._id || p.category)) === activeFilter);

  if (!list.length) {
    grid.innerHTML = '<p class="loading-note">لا توجد منتجات في هذا التصنيف بعد.</p>';
    return;
  }

  grid.innerHTML = list
    .map((p) => {
      const catName = p.category && p.category.nameAr ? p.category.nameAr : '';
      const compare =
        p.compareAtPrice && p.compareAtPrice > p.price
          ? `<span class="product-compare">${SAR(p.compareAtPrice)}</span>`
          : '';
      return `
      <div class="product-card reveal">
        <div class="product-visual">
          ${p.featured ? '<span class="product-badge-tag">مميز</span>' : ''}
          ${p.imageUrl ? `<img src="${p.imageUrl}" alt="${p.nameAr}" class="product-image" />` : iconSVG(p.icon, 60)}
        </div>
        <div class="product-body">
          <span class="product-cat">${catName}</span>
          <h3 class="product-name">${p.nameAr}</h3>
          <p class="product-desc">${p.descriptionAr || ''}</p>
          <div class="product-price-row">
            <span>${compare}<span class="product-price">${SAR(p.price)}</span></span>
          </div>
          <button class="add-to-cart-btn" ${p.inStock ? '' : 'disabled'} onclick="addToCart('${p._id}')">
            ${p.inStock ? 'أضف إلى السلة' : 'غير متوفر حاليًا'}
          </button>
        </div>
      </div>`;
    })
    .join('');
}

/* ------------------------- Cart ------------------------- */

function saveCart() {
  localStorage.setItem('majlis_cart', JSON.stringify(cart));
  renderCart();
}

function addToCart(productId) {
  const product = products.find((p) => p._id === productId);
  if (!product) return;
  const existing = cart.find((i) => i.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: productId, nameAr: product.nameAr, price: product.price, icon: product.icon, qty: 1 });
  }
  saveCart();
  openCart();
}
window.addToCart = addToCart;

function changeQty(id, delta) {
  const item = cart.find((i) => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter((i) => i.id !== id);
  saveCart();
}
window.changeQty = changeQty;

function removeFromCart(id) {
  cart = cart.filter((i) => i.id !== id);
  saveCart();
}
window.removeFromCart = removeFromCart;

function renderCart() {
  const itemsEl = document.getElementById('cartItems');
  const countEl = document.getElementById('cartCount');
  const totalEl = document.getElementById('cartTotal');

  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = cart.reduce((sum, i) => sum + i.qty * i.price, 0);
  countEl.textContent = totalQty;
  totalEl.textContent = SAR(totalPrice);

  if (!cart.length) {
    itemsEl.innerHTML = '<p class="cart-empty">السلة فارغة حاليًا</p>';
    return;
  }

  itemsEl.innerHTML = cart
    .map(
      (i) => `
      <div class="cart-line">
        <div class="cart-line-icon">${iconSVG(i.icon, 24)}</div>
        <div class="cart-line-info">
          <strong>${i.nameAr}</strong>
          <span>${SAR(i.price)}</span>
          <div class="cart-line-qty">
            <button onclick="changeQty('${i.id}', -1)">-</button>
            <span>${i.qty}</span>
            <button onclick="changeQty('${i.id}', 1)">+</button>
            <button class="cart-line-remove" onclick="removeFromCart('${i.id}')">إزالة</button>
          </div>
        </div>
      </div>`
    )
    .join('');
}

function openCart() {
  document.getElementById('cartDrawer').classList.add('open');
  document.getElementById('cartOverlay').classList.add('open');
}
function closeCart() {
  document.getElementById('cartDrawer').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('open');
}

/* ------------------------- Scroll reveal ------------------------- */

function setupScrollReveal() {
  const items = document.querySelectorAll('.reveal:not(.in-view)');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('in-view'));
    return;
  }

  const groups = new Map(); // parent element -> running stagger index

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const parent = el.parentElement;
        const idx = groups.get(parent) || 0;
        groups.set(parent, idx + 1);
        el.style.transitionDelay = `${Math.min(idx, 8) * 70}ms`;
        el.classList.add('in-view');
        observer.unobserve(el);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  items.forEach((el) => observer.observe(el));
}

/* ------------------------- UI wiring ------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('year').textContent = new Date().getFullYear();
  document.getElementById('cartToggle').addEventListener('click', openCart);
  document.getElementById('cartClose').addEventListener('click', closeCart);
  document.getElementById('cartOverlay').addEventListener('click', closeCart);
  document.getElementById('menuToggle').addEventListener('click', () => {
    document.getElementById('mainNav').classList.toggle('open');
  });
  document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (!cart.length) return;
    const totalPrice = cart.reduce((sum, i) => sum + i.qty * i.price, 0);
    const lines = cart.map((i) => `• ${i.nameAr} × ${i.qty} — ${SAR(i.qty * i.price)}`);
    const message = [
      'السلام عليكم، أحب أأكد طلب جديد من المجلس الراقي:',
      '',
      ...lines,
      '',
      `الإجمالي: ${SAR(totalPrice)}`,
    ].join('\n');
    const whatsappUrl = `https://wa.me/966564744855?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  });

  renderCart();
  loadData();
});
