// ============ المجلس الراقي — Admin panel logic ============

// ---- Cloudinary config ----
// Fill these in after creating a free Cloudinary account (cloudinary.com).
// CLOUD_NAME: your "Cloud name" from the Cloudinary dashboard.
// UPLOAD_PRESET: an UNSIGNED upload preset you create under Settings → Upload.
// Both values are safe to keep in this public file — they are not secret keys.
const CLOUDINARY_CLOUD_NAME = 'whk9wkrm';
const CLOUDINARY_UPLOAD_PRESET = 'majlis-products';

let token = sessionStorage.getItem('majlis_admin_token') || null;
let categories = [];
let products = [];

const SAR = (n) => `${Number(n).toLocaleString('ar-SA')} ر.س`;

/* ------------------------- Auth ------------------------- */

const loginScreen = document.getElementById('loginScreen');
const adminWrap = document.getElementById('adminWrap');

function showDashboard() {
  loginScreen.hidden = true;
  adminWrap.hidden = false;
  loadAll();
}

function showLogin() {
  loginScreen.hidden = false;
  adminWrap.hidden = true;
}

if (token) showDashboard();

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = document.getElementById('passwordInput').value;
  const errEl = document.getElementById('loginError');
  errEl.textContent = '';
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) {
      errEl.textContent = data.error || 'تعذر تسجيل الدخول';
      return;
    }
    token = data.token;
    sessionStorage.setItem('majlis_admin_token', token);
    showDashboard();
  } catch (err) {
    errEl.textContent = 'تعذر الاتصال بالخادم';
  }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  sessionStorage.removeItem('majlis_admin_token');
  token = null;
  showLogin();
});

function authHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

async function authFetch(url, options = {}) {
  const res = await fetch(url, { ...options, headers: authHeaders() });
  if (res.status === 401) {
    sessionStorage.removeItem('majlis_admin_token');
    token = null;
    showLogin();
    throw new Error('unauthorized');
  }
  return res;
}

/* ------------------------- Tabs ------------------------- */

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.tab-panel').forEach((p) => (p.hidden = true));
    document.getElementById(`tab-${btn.dataset.tab}`).hidden = false;
  });
});

/* ------------------------- Load data ------------------------- */

async function loadAll() {
  const [catRes, prodRes] = await Promise.all([fetch('/api/categories'), fetch('/api/products')]);
  categories = await catRes.json();
  products = await prodRes.json();
  renderProductsTable();
  renderCategoriesTable();
  populateCategorySelect();
}

/* ------------------------- Products table ------------------------- */

function renderProductsTable() {
  const tbody = document.getElementById('productsTbody');
  if (!products.length) {
    tbody.innerHTML = '<tr><td colspan="6">لا توجد منتجات بعد.</td></tr>';
    return;
  }
  tbody.innerHTML = products
    .map((p) => {
      const catName = p.category && p.category.nameAr ? p.category.nameAr : '—';
      return `
      <tr>
        <td>
          <div class="table-product-cell">
            ${p.imageUrl ? `<img src="${p.imageUrl}" class="table-thumb" alt="" />` : '<span class="table-thumb table-thumb-empty"></span>'}
            <span>${p.nameAr}</span>
          </div>
        </td>
        <td>${catName}</td>
        <td>${SAR(p.price)}</td>
        <td><span class="pill ${p.inStock ? 'pill-yes' : 'pill-no'}">${p.inStock ? 'متوفر' : 'غير متوفر'}</span></td>
        <td><span class="pill ${p.featured ? 'pill-yes' : 'pill-no'}">${p.featured ? 'نعم' : 'لا'}</span></td>
        <td>
          <div class="row-actions">
            <button class="edit-btn" onclick="openProductModal('${p._id}')">تعديل</button>
            <button class="delete-btn" onclick="deleteProduct('${p._id}')">حذف</button>
          </div>
        </td>
      </tr>`;
    })
    .join('');
}

async function deleteProduct(id) {
  if (!confirm('هل تريد حذف هذا المنتج؟')) return;
  await authFetch(`/api/products/${id}`, { method: 'DELETE' });
  await loadAll();
}
window.deleteProduct = deleteProduct;

/* ------------------------- Categories table ------------------------- */

function renderCategoriesTable() {
  const tbody = document.getElementById('categoriesTbody');
  if (!categories.length) {
    tbody.innerHTML = '<tr><td colspan="5">لا توجد تصنيفات بعد.</td></tr>';
    return;
  }
  tbody.innerHTML = categories
    .map(
      (c) => `
      <tr>
        <td>${c.nameAr}</td>
        <td>${c.nameEn}</td>
        <td>${c.icon}</td>
        <td>${c.sortOrder}</td>
        <td>
          <div class="row-actions">
            <button class="edit-btn" onclick="openCategoryModal('${c._id}')">تعديل</button>
            <button class="delete-btn" onclick="deleteCategory('${c._id}')">حذف</button>
          </div>
        </td>
      </tr>`
    )
    .join('');
}

async function deleteCategory(id) {
  if (!confirm('هل تريد حذف هذا التصنيف؟ (لن يمكن حذفه إذا كان يحتوي على منتجات)')) return;
  const res = await authFetch(`/api/categories/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) {
    alert(data.error || 'تعذر الحذف');
    return;
  }
  await loadAll();
}
window.deleteCategory = deleteCategory;

function populateCategorySelect() {
  const select = document.getElementById('productCategory');
  select.innerHTML = categories.map((c) => `<option value="${c._id}">${c.nameAr}</option>`).join('');
}

/* ------------------------- Product modal ------------------------- */

const productModalOverlay = document.getElementById('productModalOverlay');
const productForm = document.getElementById('productForm');
const productImageFile = document.getElementById('productImageFile');
const productImageUrl = document.getElementById('productImageUrl');
const productImagePreview = document.getElementById('productImagePreview');
const productImageRemoveBtn = document.getElementById('productImageRemoveBtn');

function setImagePreview(url) {
  if (url) {
    productImagePreview.src = url;
    productImagePreview.hidden = false;
    productImageRemoveBtn.hidden = false;
    productImageUrl.value = url;
  } else {
    productImagePreview.src = '';
    productImagePreview.hidden = true;
    productImageRemoveBtn.hidden = true;
    productImageUrl.value = '';
  }
}

productImageFile.addEventListener('change', async () => {
  const file = productImageFile.files[0];
  if (!file) return;

  if (CLOUDINARY_CLOUD_NAME === 'YOUR_CLOUD_NAME') {
    alert(
      'رفع الصور لسه مش مُفعّل. لازم أولًا تحط بيانات حساب Cloudinary في أعلى ملف admin.js (CLOUDINARY_CLOUD_NAME و CLOUDINARY_UPLOAD_PRESET).'
    );
    productImageFile.value = '';
    return;
  }

  // Generous client-side sanity limit; Cloudinary's free plan allows large files,
  // this just avoids someone accidentally uploading something huge.
  if (file.size > 10 * 1024 * 1024) {
    alert('حجم الصورة كبير جدًا (الحد الأقصى 10 ميجابايت).');
    productImageFile.value = '';
    return;
  }

  productImagePreview.hidden = true;
  const statusEl = document.getElementById('productImageStatus');
  if (statusEl) statusEl.textContent = 'جاري رفع الصورة...';

  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();

    if (!res.ok || !data.secure_url) {
      throw new Error(data.error?.message || 'فشل رفع الصورة');
    }

    setImagePreview(data.secure_url);
    if (statusEl) statusEl.textContent = '';
  } catch (err) {
    alert('تعذر رفع الصورة: ' + err.message);
    productImageFile.value = '';
    if (statusEl) statusEl.textContent = '';
  }
});

productImageRemoveBtn.addEventListener('click', () => {
  productImageFile.value = '';
  setImagePreview('');
});

document.getElementById('newProductBtn').addEventListener('click', () => openProductModal(null));
document.getElementById('productCancelBtn').addEventListener('click', () => (productModalOverlay.hidden = true));

function openProductModal(id) {
  document.getElementById('productError').textContent = '';
  populateCategorySelect();
  const product = products.find((p) => p._id === id);
  document.getElementById('productModalTitle').textContent = product ? 'تعديل منتج' : 'منتج جديد';
  document.getElementById('productId').value = id || '';
  document.getElementById('productNameAr').value = product ? product.nameAr : '';
  document.getElementById('productNameEn').value = product ? product.nameEn || '' : '';
  document.getElementById('productDesc').value = product ? product.descriptionAr || '' : '';
  document.getElementById('productPrice').value = product ? product.price : '';
  document.getElementById('productComparePrice').value = product && product.compareAtPrice ? product.compareAtPrice : '';
  document.getElementById('productCategory').value = product && product.category ? product.category._id || product.category : (categories[0] && categories[0]._id) || '';
  document.getElementById('productIcon').value = product ? product.icon : 'sofa';
  document.getElementById('productInStock').checked = product ? product.inStock : true;
  document.getElementById('productFeatured').checked = product ? product.featured : false;
  productImageFile.value = '';
  setImagePreview(product && product.imageUrl ? product.imageUrl : '');
  productModalOverlay.hidden = false;
}
window.openProductModal = openProductModal;

productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('productId').value;
  const payload = {
    nameAr: document.getElementById('productNameAr').value.trim(),
    nameEn: document.getElementById('productNameEn').value.trim(),
    descriptionAr: document.getElementById('productDesc').value.trim(),
    imageUrl: productImageUrl.value || '',
    price: Number(document.getElementById('productPrice').value),
    compareAtPrice: document.getElementById('productComparePrice').value
      ? Number(document.getElementById('productComparePrice').value)
      : null,
    category: document.getElementById('productCategory').value,
    icon: document.getElementById('productIcon').value,
    inStock: document.getElementById('productInStock').checked,
    featured: document.getElementById('productFeatured').checked,
  };
  try {
    const url = id ? `/api/products/${id}` : '/api/products';
    const method = id ? 'PUT' : 'POST';
    const res = await authFetch(url, { method, body: JSON.stringify(payload) });
    let data;
    try {
      data = await res.json();
    } catch {
      // Non-JSON response (e.g. a 413 "payload too large" from the server) has no JSON body.
      document.getElementById('productError').textContent =
        res.status === 413
          ? 'الصورة كبيرة جدًا على السيرفر. جرّب صورة أصغر (أقل من 1 ميجابايت تقريبًا).'
          : 'حدث خطأ غير متوقع أثناء الحفظ. حاول مرة أخرى.';
      return;
    }
    if (!res.ok) {
      document.getElementById('productError').textContent = data.error || 'تعذر الحفظ';
      return;
    }
    productModalOverlay.hidden = true;
    await loadAll();
  } catch (err) {
    /* unauthorized already handled */
  }
});

/* ------------------------- Category modal ------------------------- */

const categoryModalOverlay = document.getElementById('categoryModalOverlay');
const categoryForm = document.getElementById('categoryForm');

document.getElementById('newCategoryBtn').addEventListener('click', () => openCategoryModal(null));
document.getElementById('categoryCancelBtn').addEventListener('click', () => (categoryModalOverlay.hidden = true));

function openCategoryModal(id) {
  document.getElementById('categoryError').textContent = '';
  const category = categories.find((c) => c._id === id);
  document.getElementById('categoryModalTitle').textContent = category ? 'تعديل تصنيف' : 'تصنيف جديد';
  document.getElementById('categoryId').value = id || '';
  document.getElementById('categoryNameAr').value = category ? category.nameAr : '';
  document.getElementById('categoryNameEn').value = category ? category.nameEn : '';
  document.getElementById('categorySlug').value = category ? category.slug : '';
  document.getElementById('categoryIcon').value = category ? category.icon : 'sofa';
  document.getElementById('categorySort').value = category ? category.sortOrder : 0;
  categoryModalOverlay.hidden = false;
}
window.openCategoryModal = openCategoryModal;

categoryForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('categoryId').value;
  const payload = {
    nameAr: document.getElementById('categoryNameAr').value.trim(),
    nameEn: document.getElementById('categoryNameEn').value.trim(),
    slug: document.getElementById('categorySlug').value.trim().toLowerCase(),
    icon: document.getElementById('categoryIcon').value,
    sortOrder: Number(document.getElementById('categorySort').value) || 0,
  };
  try {
    const url = id ? `/api/categories/${id}` : '/api/categories';
    const method = id ? 'PUT' : 'POST';
    const res = await authFetch(url, { method, body: JSON.stringify(payload) });
    const data = await res.json();
    if (!res.ok) {
      document.getElementById('categoryError').textContent = data.error || 'تعذر الحفظ';
      return;
    }
    categoryModalOverlay.hidden = true;
    await loadAll();
  } catch (err) {
    /* unauthorized already handled */
  }
});
