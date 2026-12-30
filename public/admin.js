'use strict';

const adminState = {
  artworks: [],
  orders: [],
  customOrders: [],
  subscribers: [],
  settings: null,
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatNaira(amount) {
  const num = Number(amount) || 0;
  return num > 0 ? `₦${num.toLocaleString('en-NG')}` : 'Price on request';
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
}

let toastTimer = null;
function showToast(text) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('is-open');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-open'), 2800);
}

function showMsg(containerId, text, isError = false) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = text ? `<div class="msg ${isError ? 'msg--error' : ''}">${escapeHtml(text)}</div>` : '';
}

function showAdminShell(authenticated) {
  document.getElementById('login-view').classList.toggle('hidden', authenticated);
  document.getElementById('admin-app').classList.toggle('hidden', !authenticated);
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, options);
  if (res.status === 401 && url !== '/api/admin/login') {
    showAdminShell(false);
    throw new Error('Session expired. Please sign in again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

async function loadOverview() {
  const data = await apiFetch('/api/admin/overview');
  adminState.artworks = data.artworks || [];
  adminState.orders = data.orders || [];
  adminState.customOrders = data.customOrders || [];
  adminState.subscribers = data.subscribers || [];
  adminState.settings = data.settings || {};
  renderStats();
  renderGallery();
  renderOrders();
  renderSubscribers();
  populateSettings();
}

function renderStats() {
  const avail = adminState.artworks.filter((a) => a.status === 'Available').length;
  const sold = adminState.artworks.filter((a) => a.status === 'Sold').length;
  const inquiries = adminState.orders.length + adminState.customOrders.length;
  document.getElementById('stats-row').innerHTML = `
    <div class="stat-tile">
      <div class="stat-tile__label">Total artworks</div>
      <div class="stat-tile__value">${adminState.artworks.length}</div>
    </div>
    <div class="stat-tile">
      <div class="stat-tile__label">Available</div>
      <div class="stat-tile__value">${avail}</div>
    </div>
    <div class="stat-tile">
      <div class="stat-tile__label">Sold</div>
      <div class="stat-tile__value">${sold}</div>
    </div>
    <div class="stat-tile">
      <div class="stat-tile__label">Orders &amp; requests</div>
      <div class="stat-tile__value">${inquiries}</div>
    </div>
    <div class="stat-tile">
      <div class="stat-tile__label">Subscribers</div>
      <div class="stat-tile__value">${adminState.subscribers.length}</div>
    </div>
  `;
}

function renderGallery() {
  const grid = document.getElementById('admin-gallery-grid');
  if (!adminState.artworks.length) {
    grid.innerHTML = `<p style="opacity:0.75;">No artworks yet. Upload your first piece above.</p>`;
    return;
  }
  grid.innerHTML = adminState.artworks.map((art) => {
    const imgClass = art.fit === 'cover' ? 'art-manage-card__img--cover' : 'art-manage-card__img--contain';
    const isSold = art.status === 'Sold';
    return `
      <article class="art-manage-card">
        <div class="art-manage-card__img ${imgClass}">
          <img src="${escapeHtml(art.image)}" alt="${escapeHtml(art.title)}" loading="lazy">
          <div class="badges">
            ${art.featured ? `<span class="badge">Story Spotlight</span>` : ''}
            ${isSold ? `<span class="badge badge--sold">Sold</span>` : ''}
            ${art.status === 'Draft' ? `<span class="badge badge--blush">Draft</span>` : ''}
          </div>
        </div>
        <div class="art-manage-card__body">
          <h3>${escapeHtml(art.title)}</h3>
          <div class="art-manage-card__meta">${escapeHtml(art.category)} &middot; ${escapeHtml(art.size)}</div>
          <div class="art-manage-card__meta" style="font-weight:500;">${formatNaira(art.price)}</div>
          <div class="art-manage-card__actions">
            <button type="button" class="btn-ghost" data-edit="${escapeHtml(art.id)}">Edit</button>
            ${!art.featured ? `<button type="button" class="btn-ghost" data-feature="${escapeHtml(art.id)}">Feature</button>` : ''}
            <button type="button" class="btn-ghost" data-toggle-sold="${escapeHtml(art.id)}">${isSold ? 'Mark available' : 'Mark sold'}</button>
            <button type="button" class="btn-ghost btn-danger" data-delete="${escapeHtml(art.id)}">Delete</button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function renderOrders() {
  const ordersEl = document.getElementById('orders-list');
  if (!adminState.orders.length) {
    ordersEl.innerHTML = `<p style="opacity:0.75; margin:0;">No bag orders yet.</p>`;
  } else {
    ordersEl.innerHTML = adminState.orders.map((ord) => `
      <div class="record-card">
        <div class="record-card__main">
          <h4>${escapeHtml(ord.name)} &mdash; ${formatNaira(ord.total)}</h4>
          <p>${escapeHtml(ord.email)}${ord.phone ? ` &middot; ${escapeHtml(ord.phone)}` : ''}${ord.address ? ` &middot; ${escapeHtml(ord.address)}` : ''}</p>
          <p><strong>Pieces:</strong> ${(ord.items || []).map((i) => escapeHtml(i.title)).join(', ')}</p>
          ${ord.notes ? `<p><strong>Notes:</strong> ${escapeHtml(ord.notes)}</p>` : ''}
          <p style="font-size:12px; opacity:0.65;">${formatDate(ord.createdAt)}</p>
        </div>
        <div class="record-card__controls">
          <select data-order-status="${escapeHtml(ord.id)}" aria-label="Order status">
            ${['Pending', 'Confirmed', 'Shipped', 'Completed'].map((st) => `<option value="${st}" ${ord.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
          <button type="button" class="btn-ghost btn-danger" data-delete-order="${escapeHtml(ord.id)}">Delete</button>
        </div>
      </div>
    `).join('');
  }

  const custEl = document.getElementById('custom-orders-list');
  if (!adminState.customOrders.length) {
    custEl.innerHTML = `<p style="opacity:0.75; margin:0;">No custom order requests yet.</p>`;
  } else {
    custEl.innerHTML = adminState.customOrders.map((c) => `
      <div class="record-card">
        <div class="record-card__main">
          <h4>${escapeHtml(c.name)} ${c.size ? `<span style="font-weight:400; opacity:0.75;">(${escapeHtml(c.size)})</span>` : ''}</h4>
          <p>${escapeHtml(c.email)}${c.phone ? ` &middot; ${escapeHtml(c.phone)}` : ''}</p>
          <p style="margin-top:6px;">${escapeHtml(c.idea)}</p>
          <p style="font-size:12px; opacity:0.65;">${formatDate(c.createdAt)}</p>
        </div>
        <div class="record-card__controls">
          <select data-custom-status="${escapeHtml(c.id)}" aria-label="Custom order status">
            ${['New', 'Sketch sent', 'In progress', 'Completed'].map((st) => `<option value="${st}" ${c.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
          <button type="button" class="btn-ghost btn-danger" data-delete-custom="${escapeHtml(c.id)}">Delete</button>
        </div>
      </div>
    `).join('');
  }
}

function renderSubscribers() {
  const wrap = document.getElementById('subscribers-wrap');
  if (!adminState.subscribers.length) {
    wrap.innerHTML = `<p style="opacity:0.75; margin:0;">No subscribers yet. Anyone who joins from the footer appears here.</p>`;
    return;
  }
  wrap.innerHTML = `
    <ul class="sub-list">
      ${adminState.subscribers.map((s) => `
        <li>
          <span>${escapeHtml(s.email)} <span style="opacity:0.6; font-size:12px;">&middot; ${formatDate(s.createdAt)}</span></span>
          <button type="button" class="btn-ghost btn-danger" data-delete-sub="${escapeHtml(s.id)}">Remove</button>
        </li>
      `).join('')}
    </ul>
  `;
}

function populateSettings() {
  const s = adminState.settings || {};
  document.getElementById('set-tagline').value = s.tagline || '';
  document.getElementById('set-custom-text').value = s.customOrderText || '';
  document.getElementById('set-about-text').value = s.aboutText || '';
  document.getElementById('set-instagram').value = s.instagramUrl || '';
  document.getElementById('set-whatsapp').value = s.whatsapp || '';
  document.getElementById('set-email').value = s.email || '';
  document.getElementById('set-footer-tag').value = s.footerTagline || '';

  const heroBox = document.getElementById('hero-preview-box');
  heroBox.innerHTML = s.heroImage ? `<img src="${escapeHtml(s.heroImage)}" alt="Current hero painting">` : 'No hero image';

  const aboutBox = document.getElementById('about-preview-box');
  aboutBox.innerHTML = s.aboutImage ? `<img src="${escapeHtml(s.aboutImage)}" alt="Current studio photo">` : 'No studio photo yet';
}

function openEditModal(id) {
  const art = adminState.artworks.find((a) => a.id === id);
  if (!art) return;
  document.getElementById('edit-id').value = art.id;
  document.getElementById('edit-title').value = art.title;
  document.getElementById('edit-category').value = art.category;
  document.getElementById('edit-price').value = art.price || '';
  document.getElementById('edit-size').value = art.size || '';
  document.getElementById('edit-fit').value = art.fit || 'contain';
  document.getElementById('edit-status').value = art.status || 'Available';
  document.getElementById('edit-featured').checked = Boolean(art.featured);
  document.getElementById('edit-story').value = art.story || '';
  document.getElementById('edit-image').value = '';
  showMsg('edit-msg', '');
  document.getElementById('edit-backdrop').classList.add('is-open');
}

function closeEditModal() {
  document.getElementById('edit-backdrop').classList.remove('is-open');
}

function bindEvents() {
  // Login
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    showMsg('login-msg', '');
    const pw = document.getElementById('login-password').value;
    try {
      await apiFetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw }),
      });
      document.getElementById('login-password').value = '';
      showAdminShell(true);
      await loadOverview();
    } catch (err) {
      showMsg('login-msg', err.message, true);
    }
  });

  // Logout
  document.getElementById('logout-btn').addEventListener('click', async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    showAdminShell(false);
  });

  // Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('is-active', p.id === `tab-${target}`));
    });
  });

  // Upload preview + drag & drop
  const fileInput = document.getElementById('art-image');
  const previewImg = document.getElementById('upload-preview');
  const dropzone = document.getElementById('upload-dropzone');

  function updatePreview(file) {
    if (!file) {
      previewImg.classList.add('hidden');
      previewImg.src = '';
      return;
    }
    const url = URL.createObjectURL(file);
    previewImg.src = url;
    previewImg.classList.remove('hidden');
  }

  fileInput.addEventListener('change', () => updatePreview(fileInput.files[0]));
  ['dragenter', 'dragover'].forEach((ev) => {
    dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropzone.classList.add('is-drag');
    });
  });
  ['dragleave', 'drop'].forEach((ev) => {
    dropzone.addEventListener(ev, () => dropzone.classList.remove('is-drag'));
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    if (e.dataTransfer && e.dataTransfer.files.length) {
      fileInput.files = e.dataTransfer.files;
      updatePreview(fileInput.files[0]);
    }
  });

  // Upload form submit
  document.getElementById('upload-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const btn = document.getElementById('upload-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Uploading...';
    showMsg('upload-msg', '');
    try {
      const fd = new FormData(form);
      fd.set('featured', document.getElementById('art-featured').checked ? 'true' : 'false');
      await apiFetch('/api/admin/artworks', { method: 'POST', body: fd });
      form.reset();
      updatePreview(null);
      showMsg('upload-msg', 'Artwork uploaded and published to your gallery!');
      showToast('New artwork published');
      await loadOverview();
    } catch (err) {
      showMsg('upload-msg', err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Upload to gallery';
    }
  });

  // Delegated gallery & list actions
  document.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) {
      openEditModal(editBtn.dataset.edit);
      return;
    }

    const featBtn = e.target.closest('[data-feature]');
    if (featBtn) {
      try {
        await apiFetch(`/api/admin/artworks/${featBtn.dataset.feature}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ featured: true }),
        });
        showToast('Featured in Story Spotlight');
        await loadOverview();
      } catch (err) {
        showToast(err.message);
      }
      return;
    }

    const soldBtn = e.target.closest('[data-toggle-sold]');
    if (soldBtn) {
      const art = adminState.artworks.find((a) => a.id === soldBtn.dataset.toggleSold);
      if (!art) return;
      const nextStatus = art.status === 'Sold' ? 'Available' : 'Sold';
      try {
        await apiFetch(`/api/admin/artworks/${art.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus }),
        });
        showToast(`Marked as ${nextStatus}`);
        await loadOverview();
      } catch (err) {
        showToast(err.message);
      }
      return;
    }

    const delBtn = e.target.closest('[data-delete]');
    if (delBtn) {
      const art = adminState.artworks.find((a) => a.id === delBtn.dataset.delete);
      if (!art || !confirm(`Delete “${art.title}”? This removes it from your live gallery.`)) return;
      try {
        await apiFetch(`/api/admin/artworks/${art.id}`, { method: 'DELETE' });
        showToast('Artwork deleted');
        await loadOverview();
      } catch (err) {
        showToast(err.message);
      }
      return;
    }

    const delOrd = e.target.closest('[data-delete-order]');
    if (delOrd && confirm('Delete this order inquiry?')) {
      await apiFetch(`/api/admin/orders/${delOrd.dataset.deleteOrder}`, { method: 'DELETE' });
      showToast('Order removed');
      await loadOverview();
      return;
    }

    const delCust = e.target.closest('[data-delete-custom]');
    if (delCust && confirm('Delete this custom order request?')) {
      await apiFetch(`/api/admin/custom-orders/${delCust.dataset.deleteCustom}`, { method: 'DELETE' });
      showToast('Request removed');
      await loadOverview();
      return;
    }

    const delSub = e.target.closest('[data-delete-sub]');
    if (delSub) {
      await apiFetch(`/api/admin/subscribers/${delSub.dataset.deleteSub}`, { method: 'DELETE' });
      showToast('Subscriber removed');
      await loadOverview();
      return;
    }
  });

  // Order status changes
  document.addEventListener('change', async (e) => {
    const ordSel = e.target.closest('[data-order-status]');
    if (ordSel) {
      await apiFetch(`/api/admin/orders/${ordSel.dataset.orderStatus}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: ordSel.value }),
      });
      showToast('Order status updated');
      return;
    }
    const custSel = e.target.closest('[data-custom-status]');
    if (custSel) {
      await apiFetch(`/api/admin/custom-orders/${custSel.dataset.customStatus}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: custSel.value }),
      });
      showToast('Request status updated');
    }
  });

  // Edit modal
  document.getElementById('edit-close').addEventListener('click', closeEditModal);
  document.getElementById('edit-cancel-btn').addEventListener('click', closeEditModal);
  document.getElementById('edit-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'edit-backdrop') closeEditModal();
  });
  document.getElementById('edit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const btn = document.getElementById('edit-save-btn');
    btn.disabled = true;
    showMsg('edit-msg', '');
    try {
      const fd = new FormData(e.currentTarget);
      fd.set('featured', document.getElementById('edit-featured').checked ? 'true' : 'false');
      await apiFetch(`/api/admin/artworks/${id}`, { method: 'PATCH', body: fd });
      closeEditModal();
      showToast('Artwork updated');
      await loadOverview();
    } catch (err) {
      showMsg('edit-msg', err.message, true);
    } finally {
      btn.disabled = false;
    }
  });

  // Copy emails
  document.getElementById('copy-emails-btn').addEventListener('click', async () => {
    const emails = adminState.subscribers.map((s) => s.email).join(', ');
    if (!emails) return showToast('No emails to copy');
    try {
      await navigator.clipboard.writeText(emails);
      showToast('All subscriber emails copied');
    } catch {
      showToast('Could not copy automatically');
    }
  });

  // Site settings form
  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('settings-save-btn');
    btn.disabled = true;
    showMsg('settings-msg', '');
    try {
      const fd = new FormData(e.currentTarget);
      await apiFetch('/api/admin/settings', { method: 'PUT', body: fd });
      document.getElementById('set-hero-file').value = '';
      document.getElementById('set-about-file').value = '';
      showMsg('settings-msg', 'Site settings saved!');
      showToast('Site settings updated');
      await loadOverview();
    } catch (err) {
      showMsg('settings-msg', err.message, true);
    } finally {
      btn.disabled = false;
    }
  });

  // Change password form
  document.getElementById('password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    showMsg('password-msg', '');
    try {
      await apiFetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: form.currentPassword.value,
          newPassword: form.newPassword.value,
        }),
      });
      form.reset();
      showMsg('password-msg', 'Studio password updated.');
      showToast('Password updated');
    } catch (err) {
      showMsg('password-msg', err.message, true);
    }
  });
}

async function init() {
  bindEvents();
  try {
    const res = await fetch('/api/admin/session');
    const data = await res.json();
    if (data.authenticated) {
      showAdminShell(true);
      await loadOverview();
    } else {
      showAdminShell(false);
    }
  } catch {
    showAdminShell(false);
  }
}

init();
