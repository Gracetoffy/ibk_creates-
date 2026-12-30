'use strict';

const state = {
  artworks: [],
  featured: null,
  settings: null,
  filter: 'All',
  bag: loadBag(),
  checkingOut: false,
};

function loadBag() {
  try {
    const raw = localStorage.getItem('ibk_bag');
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBag() {
  try {
    localStorage.setItem('ibk_bag', JSON.stringify(state.bag));
  } catch { /* ignore */ }
}

function formatNaira(amount) {
  const num = Number(amount) || 0;
  if (num <= 0) return 'Price on request';
  return `₦${num.toLocaleString('en-NG')}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-open');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-open'), 2800);
}

function isInBag(id) {
  return state.bag.includes(id);
}

function toggleBag(id) {
  const art = state.artworks.find((a) => a.id === id) || (state.featured && state.featured.id === id ? state.featured : null);
  if (art && art.status === 'Sold') return;
  if (isInBag(id)) {
    state.bag = state.bag.filter((itemId) => itemId !== id);
    showToast('Removed from your bag');
  } else {
    state.bag.push(id);
    showToast(art ? `Added “${art.title}” to your bag` : 'Added to your bag');
  }
  saveBag();
  updateBagCount();
  renderGallery();
  renderFeatured();
  renderBagDrawer();
}

function updateBagCount() {
  const validIds = state.bag.filter((id) => state.artworks.some((a) => a.id === id) || (state.featured && state.featured.id === id));
  const countEl = document.getElementById('bag-count');
  if (countEl) countEl.textContent = String(validIds.length);
}

function applySettings() {
  const s = state.settings;
  if (!s) return;
  const heroImg = document.getElementById('hero-image');
  if (heroImg && s.heroImage) {
    heroImg.src = s.heroImage;
    heroImg.alt = s.heroAlt || 'IBKCREATES featured painting';
  }
  const tagline = document.getElementById('hero-tagline');
  if (tagline) tagline.textContent = s.tagline || '';

  const custHeading = document.getElementById('custom-order-heading');
  if (custHeading) custHeading.textContent = s.customOrderHeading || 'Custom orders';
  const custText = document.getElementById('custom-order-text');
  if (custText) custText.textContent = s.customOrderText || '';

  const aboutHeading = document.getElementById('about-heading');
  if (aboutHeading) aboutHeading.textContent = s.aboutHeading || 'About IBKCREATES';
  const aboutText = document.getElementById('about-text');
  if (aboutText) aboutText.textContent = s.aboutText || '';

  const aboutPhoto = document.getElementById('about-photo');
  if (aboutPhoto) {
    if (s.aboutImage) {
      aboutPhoto.innerHTML = `<img src="${escapeHtml(s.aboutImage)}" alt="IBKCREATES artist at work in Lagos studio">`;
    } else {
      aboutPhoto.innerHTML = `<span>Photo of you at work — upload in Admin</span>`;
    }
  }

  const footerTag = document.getElementById('footer-tagline');
  if (footerTag) footerTag.textContent = s.footerTagline || 'Art that speaks';
  const footerCopy = document.getElementById('footer-copyright');
  if (footerCopy) footerCopy.textContent = s.copyright || '© 2026 IBKCREATES';

  const ig = document.getElementById('footer-instagram');
  if (ig && s.instagramUrl) ig.href = s.instagramUrl;

  const wa = document.getElementById('footer-whatsapp');
  if (wa) {
    const digits = (s.whatsapp || '').replace(/\D/g, '');
    if (digits) {
      wa.href = `https://wa.me/${digits}`;
      wa.target = '_blank';
      wa.rel = 'noopener';
      wa.style.display = 'inline';
    } else {
      wa.style.display = 'none';
    }
  }

  const em = document.getElementById('footer-email');
  if (em) {
    if (s.email) {
      em.href = `mailto:${s.email}`;
      em.textContent = 'Email';
      em.style.display = 'inline';
    } else {
      em.style.display = 'none';
    }
  }
}

function renderGallery() {
  const grid = document.getElementById('gallery-grid');
  if (!grid) return;
  const featuredId = state.featured ? state.featured.id : null;
  const list = state.artworks.filter((a) => {
    // Keep the featured story piece only in the story spotlight band if we have more than 8 pieces
    if (featuredId && a.id === featuredId && state.artworks.length > 8) return false;
    if (state.filter === 'All') return true;
    return a.category === state.filter;
  });

  if (!list.length) {
    grid.innerHTML = `<div class="empty-state">No ${state.filter === 'All' ? 'artwork' : state.filter.toLowerCase() + 's'} available just yet.</div>`;
    return;
  }

  grid.innerHTML = list.map((art) => {
    const inBag = isInBag(art.id);
    const sold = art.status === 'Sold';
    const fitClass = art.fit === 'cover' ? 'art-card__media--cover' : 'art-card__media--contain';
    const typeLabel = art.category === 'Drawing' ? 'Original drawing' : 'Original painting';
    return `
      <article class="art-card">
        <button type="button" class="art-card__media ${fitClass}" data-open-detail="${escapeHtml(art.id)}" aria-label="View details for ${escapeHtml(art.title)}">
          <img src="${escapeHtml(art.image)}" alt="${escapeHtml(art.alt || art.title)}" loading="lazy">
          ${sold ? `<span class="art-card__badge">Sold</span>` : ''}
        </button>
        <div>
          <h3 class="art-card__title">
            <button type="button" data-open-detail="${escapeHtml(art.id)}">${escapeHtml(art.title)}</button>
          </h3>
          <p class="art-card__meta">${escapeHtml(typeLabel)}, ${escapeHtml(art.size)}</p>
          <p class="art-card__price">${formatNaira(art.price)}</p>
          <button
            type="button"
            class="art-card__action"
            data-toggle-bag="${escapeHtml(art.id)}"
            ${sold ? 'disabled' : ''}
          >${sold ? 'Sold' : inBag ? 'In your bag' : 'Add to bag'}</button>
        </div>
      </article>
    `;
  }).join('');
}

function renderFeatured() {
  const container = document.getElementById('story-container');
  const section = document.getElementById('story');
  if (!container || !section) return;
  const f = state.featured;
  if (!f) {
    section.style.display = 'none';
    return;
  }
  section.style.display = 'block';
  const paragraphs = String(f.story || 'Every piece begins with a story worth keeping.')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const inBag = isInBag(f.id);
  const sold = f.status === 'Sold';
  const typeLabel = f.category === 'Drawing' ? 'Original drawing' : 'Original painting';

  container.innerHTML = `
    <div class="story-band__image">
      <img src="${escapeHtml(f.image)}" alt="${escapeHtml(f.alt || f.title)}" data-open-detail="${escapeHtml(f.id)}">
    </div>
    <div class="story-band__body">
      <h2 class="section-heading">${escapeHtml(f.title)}</h2>
      ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
      <p>${escapeHtml(typeLabel)}, ${escapeHtml(f.size)}, ${formatNaira(f.price)}</p>
      <button type="button" class="btn-primary" data-toggle-bag="${escapeHtml(f.id)}" ${sold ? 'disabled' : ''}>
        ${sold ? 'Sold' : inBag ? 'In your bag' : 'Add to bag'}
      </button>
    </div>
  `;
}

function openDetailModal(id) {
  const art = state.artworks.find((a) => a.id === id) || (state.featured && state.featured.id === id ? state.featured : null);
  if (!art) return;
  const inBag = isInBag(art.id);
  const sold = art.status === 'Sold';
  const typeLabel = art.category === 'Drawing' ? 'Original drawing' : 'Original painting';
  const paragraphs = String(art.story || 'Original piece created in Lagos, Nigeria.')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const content = document.getElementById('detail-content');
  content.innerHTML = `
    <div class="detail-layout">
      <div class="detail-layout__img">
        <img src="${escapeHtml(art.image)}" alt="${escapeHtml(art.alt || art.title)}">
      </div>
      <div class="detail-layout__body">
        <h2 id="detail-title" class="section-heading">${escapeHtml(art.title)}</h2>
        <p style="font-size: 15px; opacity: 0.85;">${escapeHtml(typeLabel)} &middot; ${escapeHtml(art.size)}</p>
        <p style="font-size: 20px; font-weight: 500;">${formatNaira(art.price)}</p>
        ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        <div style="margin-top: 10px; display: flex; flex-wrap: wrap; gap: 12px;">
          <button type="button" class="btn-primary" id="detail-bag-btn" ${sold ? 'disabled' : ''}>
            ${sold ? 'Sold' : inBag ? 'In your bag' : 'Add to bag'}
          </button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('detail-bag-btn').addEventListener('click', () => {
    toggleBag(art.id);
    const btn = document.getElementById('detail-bag-btn');
    if (btn && !sold) btn.textContent = isInBag(art.id) ? 'In your bag' : 'Add to bag';
  });
  document.getElementById('detail-backdrop').classList.add('is-open');
}

function closeDetailModal() {
  document.getElementById('detail-backdrop').classList.remove('is-open');
}

function openCustomModal() {
  document.getElementById('custom-order-msg').innerHTML = '';
  document.getElementById('custom-backdrop').classList.add('is-open');
}

function closeCustomModal() {
  document.getElementById('custom-backdrop').classList.remove('is-open');
}

function openBagDrawer() {
  state.checkingOut = false;
  renderBagDrawer();
  document.getElementById('bag-backdrop').classList.add('is-open');
  const drawer = document.getElementById('bag-drawer');
  drawer.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
}

function closeBagDrawer() {
  document.getElementById('bag-backdrop').classList.remove('is-open');
  const drawer = document.getElementById('bag-drawer');
  drawer.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
}

function getBagItems() {
  return state.bag
    .map((id) => state.artworks.find((a) => a.id === id) || (state.featured && state.featured.id === id ? state.featured : null))
    .filter(Boolean);
}

function renderBagDrawer() {
  const body = document.getElementById('bag-body');
  const footer = document.getElementById('bag-footer');
  if (!body || !footer) return;
  const items = getBagItems();
  const total = items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

  if (!items.length) {
    body.innerHTML = `<p style="margin: 24px 0; text-align: center; opacity: 0.78;">Your bag is empty. Explore the gallery to find a piece that speaks to you.</p>`;
    footer.innerHTML = `<button type="button" class="btn-outline" style="width: 100%;" id="bag-browse-btn">Browse artwork</button>`;
    const browse = document.getElementById('bag-browse-btn');
    if (browse) browse.addEventListener('click', closeBagDrawer);
    return;
  }

  if (!state.checkingOut) {
    body.innerHTML = items.map((item) => `
      <div class="bag-item">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}">
        <div class="bag-item__info">
          <h4>${escapeHtml(item.title)}</h4>
          <p>${escapeHtml(item.size)} &middot; ${formatNaira(item.price)}</p>
        </div>
        <button type="button" class="bag-item__remove" data-remove-bag="${escapeHtml(item.id)}">Remove</button>
      </div>
    `).join('');

    footer.innerHTML = `
      <div class="drawer__total">
        <span>Total (${items.length} ${items.length === 1 ? 'piece' : 'pieces'})</span>
        <span>${formatNaira(total)}</span>
      </div>
      <button type="button" class="btn-primary" style="width: 100%; margin-top: 0;" id="bag-checkout-btn">Proceed to order</button>
    `;
    document.getElementById('bag-checkout-btn').addEventListener('click', () => {
      state.checkingOut = true;
      renderBagDrawer();
    });
  } else {
    body.innerHTML = `
      <p style="margin: 0; font-size: 14px;">Leave your details below and IBK will confirm availability, framing, and delivery in Lagos or worldwide.</p>
      <form id="bag-order-form" class="form-stack">
        <div class="field">
          <label for="ord-name">Full name</label>
          <input id="ord-name" name="name" type="text" required placeholder="Your full name">
        </div>
        <div class="field">
          <label for="ord-email">Email</label>
          <input id="ord-email" name="email" type="email" required placeholder="you@example.com">
        </div>
        <div class="field">
          <label for="ord-phone">Phone / WhatsApp</label>
          <input id="ord-phone" name="phone" type="tel" placeholder="+234 ...">
        </div>
        <div class="field">
          <label for="ord-address">Delivery address / city</label>
          <input id="ord-address" name="address" type="text" placeholder="e.g. Lekki, Lagos">
        </div>
        <div class="field">
          <label for="ord-notes">Notes (optional)</label>
          <textarea id="ord-notes" name="notes" placeholder="Framing preference or gift note..."></textarea>
        </div>
        <div id="bag-order-msg"></div>
        <button type="submit" class="btn-primary" style="width: 100%; margin-top: 0;" id="ord-submit-btn">Place order inquiry</button>
        <button type="button" class="btn-outline" style="width: 100%;" id="ord-back-btn">Back to bag</button>
      </form>
    `;
    footer.innerHTML = `
      <div class="drawer__total" style="margin-bottom: 0;">
        <span>Order total</span>
        <span>${formatNaira(total)}</span>
      </div>
    `;
    document.getElementById('ord-back-btn').addEventListener('click', () => {
      state.checkingOut = false;
      renderBagDrawer();
    });
    document.getElementById('bag-order-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const btn = document.getElementById('ord-submit-btn');
      const msg = document.getElementById('bag-order-msg');
      btn.disabled = true;
      btn.textContent = 'Sending...';
      msg.innerHTML = '';
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name.value,
            email: form.email.value,
            phone: form.phone.value,
            address: form.address.value,
            notes: form.notes.value,
            itemIds: items.map((i) => i.id),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not submit order');
        state.bag = [];
        saveBag();
        updateBagCount();
        renderGallery();
        renderFeatured();
        body.innerHTML = `
          <div class="form-msg" style="margin-top: 24px;">
            <strong>Thank you!</strong><br>
            Your order inquiry has been received. IBK will reach out shortly to confirm delivery and payment details.
          </div>
        `;
        footer.innerHTML = `<button type="button" class="btn-primary" style="width: 100%; margin-top: 0;" id="bag-done-btn">Done</button>`;
        document.getElementById('bag-done-btn').addEventListener('click', closeBagDrawer);
        showToast('Order inquiry sent');
      } catch (err) {
        msg.innerHTML = `<div class="form-msg form-msg--error">${escapeHtml(err.message)}</div>`;
        btn.disabled = false;
        btn.textContent = 'Place order inquiry';
      }
    });
  }
}

async function loadGallery() {
  try {
    const res = await fetch('/api/gallery');
    const data = await res.json();
    state.settings = data.settings;
    state.artworks = data.artworks || [];
    state.featured = data.featured || null;
    applySettings();
    updateBagCount();
    renderGallery();
    renderFeatured();
  } catch (err) {
    console.error('Failed to load gallery:', err);
    showToast('Could not load artwork. Please refresh.');
  }
}

function bindEvents() {
  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter;
      document.querySelectorAll('.filter-btn').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      renderGallery();
    });
  });

  // Delegated clicks for gallery, story, and bag drawer
  document.addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-toggle-bag]');
    if (toggleBtn) {
      toggleBag(toggleBtn.dataset.toggleBag);
      return;
    }
    const detailTrigger = e.target.closest('[data-open-detail]');
    if (detailTrigger) {
      openDetailModal(detailTrigger.dataset.openDetail);
      return;
    }
    const removeBtn = e.target.closest('[data-remove-bag]');
    if (removeBtn) {
      toggleBag(removeBtn.dataset.removeBag);
      return;
    }
  });

  // Bag drawer
  document.getElementById('open-bag-btn').addEventListener('click', openBagDrawer);
  document.getElementById('bag-close').addEventListener('click', closeBagDrawer);
  document.getElementById('bag-backdrop').addEventListener('click', closeBagDrawer);

  // Detail modal
  document.getElementById('detail-close').addEventListener('click', closeDetailModal);
  document.getElementById('detail-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'detail-backdrop') closeDetailModal();
  });

  // Custom order modal
  document.getElementById('open-custom-order-btn').addEventListener('click', openCustomModal);
  document.getElementById('custom-close').addEventListener('click', closeCustomModal);
  document.getElementById('custom-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'custom-backdrop') closeCustomModal();
  });

  // Escape key closes overlays
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDetailModal();
      closeCustomModal();
      closeBagDrawer();
    }
  });

  // Custom order submit
  document.getElementById('custom-order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const btn = document.getElementById('custom-submit-btn');
    const msg = document.getElementById('custom-order-msg');
    btn.disabled = true;
    btn.textContent = 'Sending...';
    msg.innerHTML = '';
    try {
      const res = await fetch('/api/custom-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.value,
          email: form.email.value,
          phone: form.phone.value,
          size: form.size.value,
          idea: form.idea.value,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send request');
      form.reset();
      msg.innerHTML = `<div class="form-msg">Thank you! I’ve received your idea and will reply soon with next steps.</div>`;
      showToast('Custom order request sent');
    } catch (err) {
      msg.innerHTML = `<div class="form-msg form-msg--error">${escapeHtml(err.message)}</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Send custom order request';
    }
  });

  // Newsletter submit
  document.getElementById('newsletter-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('newsletter-email');
    const btn = document.getElementById('newsletter-btn');
    btn.disabled = true;
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: input.value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not subscribe');
      btn.textContent = 'Thank you';
      input.value = '';
      showToast('Welcome to the IBKCREATES studio list');
    } catch (err) {
      showToast(err.message);
      btn.disabled = false;
    }
  });
}

bindEvents();
loadGallery();
