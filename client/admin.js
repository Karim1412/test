/* ========================================
   منصة المرأة المتحجبة - لوحة التحكم
   Hijab Platform - Admin Dashboard Script
   ======================================== */

let currentPage = 1;
let currentSearch = '';
let currentDeleteId = null;
let searchTimeout = null;

/* ----- Toast ----- */
function showAdminToast(message, type = 'success') {
  const toast = document.getElementById('adminToast');
  const msgEl = document.getElementById('adminToastMessage');
  const iconEl = document.getElementById('adminToastIcon');
  iconEl.textContent = type === 'success' ? '✅' : '❌';
  msgEl.textContent = message;
  toast.style.display = 'block';
  setTimeout(() => { toast.style.display = 'none'; }, 3500);
}

/* ========================================
   PHOTOS - LOAD
   ======================================== */
async function loadPhotos(page = 1) {
  currentPage = page;
  const grid = document.getElementById('photosGrid');
  grid.innerHTML = `<div class="loading-photos"><div class="spinner"></div><p>جاري تحميل الصور...</p></div>`;

  try {
    let url = `/api/photos?page=${page}&limit=20`;
    if (currentSearch) url += `&search=${encodeURIComponent(currentSearch)}`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    const result = await response.json();

    if (result.success) {
      renderPhotos(result);
    } else {
      grid.innerHTML = `<div class="empty-state"><span class="empty-icon">❌</span><p>${result.message}</p></div>`;
    }
  } catch (err) {
    console.error('Admin Error:', err);
    grid.innerHTML = `<div class="empty-state"><span class="empty-icon">❌</span><p>فشل الاتصال بالخادم (${err.message})</p></div>`;
  }
}

/* ========================================
   PHOTOS - RENDER
   ======================================== */
function renderPhotos(data) {
  const grid = document.getElementById('photosGrid');
  const totalEl = document.getElementById('totalPhotos');
  const todayEl = document.getElementById('todayPhotos');

  totalEl.textContent = data.total || 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayCount = (data.photos || []).filter(p => {
    const d = new Date(p.uploadedAt);
    return d >= today;
  }).length;
  todayEl.textContent = todayCount;

  if (!data.photos || data.photos.length === 0) {
    grid.innerHTML = `<div class="empty-state"><span class="empty-icon">📸</span><p>لا توجد صور مرفوعة بعد</p></div>`;
    renderPagination(data);
    return;
  }

  grid.innerHTML = data.photos.filter(photo => photo.imageData).map(photo => `
    <div class="photo-card" onclick="openLightbox('${photo._id}', '${photo.imageData.replace(/'/g, "\\'")}', '${formatDate(photo.uploadedAt)}', '${(photo.deviceInfo || '').replace(/'/g, "\\'")}')">
      <img src="${photo.imageData}" alt="صورة مرفوعة" loading="lazy">
      <div class="photo-card-overlay">
        <span class="photo-date">${formatDate(photo.uploadedAt)}</span>
      </div>
    </div>
  `).join('');

  renderPagination(data);
}

/* ========================================
   PAGINATION
   ======================================== */
function renderPagination(data) {
  const el = document.getElementById('pagination');
  if (!data.totalPages || data.totalPages <= 1) {
    el.innerHTML = '';
    return;
  }

  let html = '';
  const current = data.currentPage || 1;

  if (current > 1) {
    html += `<button onclick="loadPhotos(${current - 1})">السابق</button>`;
  }

  for (let i = 1; i <= data.totalPages; i++) {
    if (i === current || i === 1 || i === data.totalPages || Math.abs(i - current) <= 2) {
      html += `<button class="${i === current ? 'active' : ''}" onclick="loadPhotos(${i})">${i}</button>`;
    } else if (!html.endsWith('<span>...</span>') && (i === current - 3 || i === current + 3)) {
      html += `<span style="padding:0 8px;color:var(--medium-text)">...</span>`;
    }
  }

  if (current < data.totalPages) {
    html += `<button onclick="loadPhotos(${current + 1})">التالي</button>`;
  }

  el.innerHTML = html;
}

/* ========================================
   SEARCH
   ======================================== */
function debounceSearch() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    currentSearch = document.getElementById('searchInput').value.trim();
    loadPhotos(1);
  }, 400);
}

/* ========================================
   LIGHTBOX
   ======================================== */
let lightboxPhotoId = null;

function openLightbox(id, imageData, date, device) {
  lightboxPhotoId = id;
  document.getElementById('lightboxImg').src = imageData;
  document.getElementById('lightboxDate').textContent = date;
  document.getElementById('lightboxDevice').textContent = device || 'غير معروف';
  document.getElementById('lightbox').style.display = 'flex';
}

function closeLightbox(event) {
  if (event && event.target !== event.currentTarget && event.target.closest('.lightbox-close') === null) return;
  document.getElementById('lightbox').style.display = 'none';
  lightboxPhotoId = null;
}

async function deleteFromLightbox() {
  if (!lightboxPhotoId) return;

  if (!confirm('هل أنت متأكد من حذف هذه الصورة؟')) return;

  try {
    const response = await fetch(`/api/photos/${lightboxPhotoId}`, { method: 'DELETE' });
    const result = await response.json();

    if (result.success) {
      showAdminToast('تم حذف الصورة بنجاح');
      closeLightbox();
      loadPhotos(currentPage);
    } else {
      showAdminToast(result.message || 'فشل الحذف', 'error');
    }
  } catch (err) {
    showAdminToast('فشل الاتصال بالخادم', 'error');
  }
}

/* ========================================
   UTILITIES
   ======================================== */
function formatDate(dateString) {
  const d = new Date(dateString);
  const options = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  return d.toLocaleDateString('ar-SA', options);
}

/* ========================================
   INIT
   ======================================== */
document.addEventListener('DOMContentLoaded', () => loadPhotos());
