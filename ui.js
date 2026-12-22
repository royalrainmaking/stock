// ============================================================
// ui.js – Global UI utilities (toast, modal, sidebar, etc.)
// ============================================================

// Global page registry – must be declared before any page files load
const PAGES = {};

// Global inline SVG placeholders to prevent quote-nesting conflicts in HTML attributes (e.g. onerror)
const userSvgRaw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="gu" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ea4335"/><stop offset="100%" stop-color="#a50e0e"/></linearGradient></defs><circle cx="50" cy="50" r="50" fill="url(#gu)"/><path d="M50 20a15 15 0 1 0 0 30 15 15 0 0 0 0-30zm0 37.5c-20 0-35 10-35 22.5h70c0-12.5-15-22.5-35-22.5z" fill="#ffffff"/></svg>`;

const whSvgRaw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="gw" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#1a73e8"/><stop offset="100%" stop-color="#0d47a1"/></linearGradient></defs><circle cx="50" cy="50" r="50" fill="url(#gw)"/><path d="M20 75h60V40L50 20 20 40v35zm10-25h12v12H30V50zm28 0h12v12H58V50z" fill="#ffffff"/></svg>`;

const productSvgRaw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="10" fill="#f1f3f4"/><path d="M35 30h30v40H35z" fill="none" stroke="#9e9e9e" stroke-width="4"/><path d="M50 18L25 35h50z" fill="none" stroke="#9e9e9e" stroke-width="4"/></svg>`;

window.DEFAULT_USER_SVG = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(userSvgRaw)));
window.DEFAULT_WH_SVG = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(whSvgRaw)));
window.DEFAULT_PRODUCT_SVG = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(productSvgRaw)));

const UI = {
  // ── Toast notifications ──────────────────────────────────
  toast(message, type = 'info', duration = 3500) {
    const icons = { success: 'check_circle', error: 'error', warning: 'warning', info: 'info' };
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `<span class="toast-icon"><span class="material-icons">${icons[type] || 'info'}</span></span><span>${message}</span>`;
    document.getElementById('toast-container').appendChild(el);
    setTimeout(() => {
      el.classList.add('hiding');
      setTimeout(() => el.remove(), 300);
    }, duration);
  },

  // ── Loading overlay ──────────────────────────────────────
  loading(show) {
    document.getElementById('loading-overlay').classList.toggle('hidden', !show);
  },

  // ── Number format ────────────────────────────────────────
  currency(n, decimals = 2) {
    if (isNaN(n) || n === null || n === '') return '—';
    return Number(n).toLocaleString('th-TH', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  },
  num(n) { return Number(n) || 0; },

  // ── Date format ──────────────────────────────────────────
  dateStr(d) {
    if (!d) return '';
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return String(d).split('T')[0];
    return dt.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' });
  },
  dateTimeStr(d) {
    const p = this.dateTimeParts(d);
    return p.date ? `${p.date} ${p.time}` : '-';
  },
  
  dateTimeParts(d) {
    if (!d) return { date: '', time: '' };
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return { date: String(d).split('T')[0], time: '' };
    return {
      date: dt.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      time: dt.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false })
    };
  },

  // แปลงเป็น YYYY-MM-DD ตามเวลาไทย (toISOString ให้วันตาม UTC ซึ่งช้ากว่า 7 ชม.)
  isoDate(d) {
    if (!d) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return '';
    return new Date(dt.getTime() + 7 * 3600 * 1000).toISOString().split('T')[0];
  },
  todayISO() { return this.isoDate(new Date()); },

  avatar(url, name, size = 40, type = 'user', className = '') {
    const placeholder = (type === 'warehouse' || type === 'store' || type === 'shop') ? window.DEFAULT_WH_SVG : window.DEFAULT_USER_SVG;
    const fallbackHTML = `<img src="${placeholder}" class="${className}" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex-shrink:0" />`;

    // ตรวจสอบค่าว่างหรือค่าที่ผิดพลาดจากระบบหลังบ้าน
    if (!url || typeof url !== 'string' || url.trim() === '' || url === 'null' || url === 'undefined') return fallbackHTML;
    
    const cleanUrl = url.trim();
    const isValidUrl = /^(http|https|\/|data:)/.test(cleanUrl);
    if (!isValidUrl) return fallbackHTML;

    let finalUrl = cleanUrl;
    // รองรับ Google Drive Link
    if (cleanUrl.includes('drive.google.com')) {
      const match = cleanUrl.match(/id=([a-zA-Z0-9_-]{15,})/ ) || cleanUrl.match(/file\/d\/([a-zA-Z0-9_-]{15,})/);
      if (match) {
        finalUrl = `https://lh3.googleusercontent.com/d/${match[1]}=w400-h400`;
      }
    }
    
    if (finalUrl.startsWith('http')) {
      window.__APP_SESSION_ID = window.__APP_SESSION_ID || Date.now();
      finalUrl += (finalUrl.includes('?') ? '&' : '?') + 'cb=' + window.__APP_SESSION_ID;
    }

    const placeholderVarName = (type === 'warehouse' || type === 'store' || type === 'shop') ? 'window.DEFAULT_WH_SVG' : 'window.DEFAULT_USER_SVG';
    return `<img src="${finalUrl}" class="${className}" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex-shrink:0" onerror="this.onerror=null; this.src=${placeholderVarName}" />`;
  },

  image(url, className = '', style = '') {
    if (!url || typeof url !== 'string' || url.trim() === '' || url === 'null') {
      return `<div class="product-img-placeholder ${className}" style="${style}"><span class="material-icons">inventory_2</span></div>`;
    }

    let finalUrl = url.trim();
    if (url.includes('drive.google.com')) {
      const match = url.match(/id=([a-zA-Z0-9_-]{15,})/ ) || url.match(/file\/d\/([a-zA-Z0-9_-]{15,})/);
      if (match) {
        finalUrl = `https://lh3.googleusercontent.com/d/${match[1]}=w400-h400`;
      }
    }
    
    if (finalUrl.startsWith('http')) {
      window.__APP_SESSION_ID = window.__APP_SESSION_ID || Date.now();
      finalUrl += (finalUrl.includes('?') ? '&' : '?') + 'cb=' + window.__APP_SESSION_ID;
    }

    return `<img src="${finalUrl}" class="${className}" style="${style}" onerror="this.onerror=null; this.src=window.DEFAULT_PRODUCT_SVG" />`;
  },

  // ── ข้อความจากผู้ใช้ก่อนใส่ลง HTML ──────────────────────
  esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },

  // ── ถามเหตุผลก่อนทำรายการที่ย้อนไม่ได้ (คืนค่า null = ไม่ทำ) ──
  askReason(title, bodyHTML, okLabel) {
    return new Promise(resolve => {
      openModal(title, `${bodyHTML}
        <div class="form-group" style="margin-top:16px"><label for="ask-reason">เหตุผล (จำเป็น)</label><input type="text" id="ask-reason" maxlength="200" /></div>`,
        `<button class="btn btn-secondary" id="ask-no">ไม่ทำรายการ</button><button class="btn btn-danger" id="ask-ok">${okLabel}</button>`);
      const done = v => { closeModal(); resolve(v); };
      document.getElementById('ask-no').onclick = () => done(null);
      document.getElementById('ask-ok').onclick = () => {
        const v = document.getElementById('ask-reason').value.trim();
        if (!v) { UI.toast('กรุณาระบุเหตุผล', 'warning'); document.getElementById('ask-reason').focus(); return; }
        done(v);
      };
      document.getElementById('ask-reason').focus();
    });
  },

  // ── เพิ่ม / ลบสินค้าในคลัง (เฉพาะแอดมิน) ────────────────────
  // warehouses: [{id, name}], selected: คลังที่เลือกไว้, withSets: คลังพนักงานเก็บเซ็ตได้, onDone: โหลดหน้าใหม่
  async addStock({ warehouses, selected, withSets, note, onDone }) {
    try {
      if (!MASTER_DATA._loaded) { UI.loading(true); await MASTER_DATA.load(); }
    } catch (e) { return UI.toast(e.message, 'error'); } finally { UI.loading(false); }
    const usable = x => x.active !== false && String(x.active).toUpperCase() !== 'FALSE';
    const opts = list => list.filter(usable).map(p => `<option value="${UI.esc(p.id)}">${UI.esc(p.code || '-')} ${UI.esc(p.name)}</option>`).join('');
    openModal('เพิ่มสินค้าเข้าคลัง', `
      <div class="form-group"><label for="as-wh">คลัง</label><select id="as-wh">
        ${selected ? '' : '<option value="">เลือกคลัง</option>'}${warehouses.map(w => `<option value="${UI.esc(w.id)}" ${w.id === selected ? 'selected' : ''}>${UI.esc(w.name)}</option>`).join('')}</select></div>
      <div class="form-group"><label for="as-product">สินค้า</label><select id="as-product"><option value="">เลือกสินค้า</option>
        <optgroup label="สินค้า">${opts(MASTER_DATA.products)}</optgroup>
        ${withSets && MASTER_DATA.sets.length ? `<optgroup label="เซ็ต">${opts(MASTER_DATA.sets)}</optgroup>` : ''}</select></div>
      <div class="form-group"><label for="as-qty">จำนวน</label><input type="number" id="as-qty" min="1" step="1" inputmode="numeric" /></div>
      <div class="form-group" id="as-exp-wrap"><label for="as-exp">วันหมดอายุ (เว้นว่างได้)</label><input type="date" id="as-exp" /></div>
      <div class="form-group"><label for="as-reason">เหตุผล (จำเป็น)</label><input type="text" id="as-reason" maxlength="200" /></div>
      <p class="text-muted" style="font-size:0.85rem">${note}</p>`,
      '<button class="btn btn-secondary" onclick="closeModal()">ยกเลิก</button><button class="btn btn-primary" id="as-save">เพิ่มเข้าคลัง</button>', '480px');
    const val = id => document.getElementById(id).value.trim();
    const isSet = () => MASTER_DATA.sets.some(s => s.id === val('as-product'));
    document.getElementById('as-product').onchange = () => { document.getElementById('as-exp-wrap').style.display = isSet() ? 'none' : ''; };
    document.getElementById('as-save').onclick = async () => {
      const qty = Number(val('as-qty'));
      if (!val('as-wh')) return UI.toast('กรุณาเลือกคลัง', 'warning');
      if (!val('as-product')) return UI.toast('กรุณาเลือกสินค้า', 'warning');
      if (!Number.isInteger(qty) || qty <= 0) return UI.toast('จำนวนต้องเป็นเลขจำนวนเต็มมากกว่า 0', 'warning');
      if (!val('as-reason')) return UI.toast('กรุณาระบุเหตุผล', 'warning');
      const data = { warehouseId: val('as-wh'), productId: val('as-product'), qty, expiryDate: (!isSet() && val('as-exp')) || '9999-12-31', reason: val('as-reason') };
      try {
        UI.loading(true);
        await API.addStockItem(data);
        closeModal();
        UI.toast('เพิ่มสินค้าเข้าคลังแล้ว', 'success');
        await onDone();
      } catch (e) { UI.toast(e.message, 'error', 6000); } finally { UI.loading(false); }
    };
  },

  // expiryDate = undefined คือลบทุกล็อตของสินค้านี้ในคลังนี้
  async removeStock({ warehouseId, warehouseName, productId, name, qty, expiryDate, onDone }) {
    const lot = expiryDate === undefined ? 'ทุกล็อต' : 'ล็อต ' + (expiryDate === '9999-12-31' ? 'ไม่ระบุวันหมดอายุ' : UI.dateStr(expiryDate));
    const reason = await UI.askReason('ลบสินค้าออกจากคลัง', `
      <p><b>${UI.esc(name)}</b><br><span class="text-muted">${UI.esc(warehouseName)} ${lot}</span></p>
      <p style="margin-top:12px">สินค้า <b>${UI.currency(qty, 0)}</b> หน่วยจะหายไปจากคลังนี้ และไม่ได้ย้ายไปคลังอื่น</p>`, 'ลบออกจากคลัง');
    if (!reason) return;
    try {
      UI.loading(true);
      await API.removeStockItem({ warehouseId, productId, originalQty: qty, expiryDate, reason });
      UI.toast('ลบสินค้าออกจากคลังแล้ว', 'success');
      await onDone();
    } catch (e) { UI.toast(e.message, 'error', 6000); } finally { UI.loading(false); }
  },

  // ── Debounce ─────────────────────────────────────────────
  debounce(fn, ms = 300) {
    let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  },

  // ── Build bar chart ─────────────────────────────────────
  barChart(data, opts = {}) {
    const max = Math.max(...data.map(d => d.value), 1);
    const color = opts.color || 'var(--primary)';
    const colorEnd = opts.colorEnd || 'var(--primary-dark)';
    return `<div class="chart-wrap" style="height:${opts.height || 200}px">
      ${data.map(d => `
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end;">
          <div style="font-size:0.8rem;color:var(--text-muted)">${UI.currency(d.value, 0)}</div>
          <div class="chart-bar" title="${d.label}: ${UI.currency(d.value, 0)}"
            style="width:100%;height:${Math.max(4, Math.round((d.value / max) * 100))}%;background:linear-gradient(180deg,${color},${colorEnd})"></div>
          <div style="font-size:0.85rem;color:var(--text-secondary);text-align:center">${d.label}</div>
        </div>
      `).join('')}
    </div>`;
  },

  // ── Confirm dialog ───────────────────────────────────────
  async confirm(title, message, dangerLabel = 'ยืนยัน') {
    return new Promise(resolve => {
      openModal(title, `
        <p style="color:var(--text-secondary);line-height:1.6">${message}</p>
      `, `
        <button class="btn btn-secondary" onclick="closeModal(); window._confirmRes(false)">ยกเลิก</button>
        <button class="btn btn-danger" onclick="closeModal(); window._confirmRes(true)">${dangerLabel}</button>
      `);
      window._confirmRes = resolve;
    });
  },

  // ── Role badge html ──────────────────────────────────────
  roleBadge(role) {
    const map = {
      admin: ['badge-admin', 'Admin'],
      stock: ['badge-stock', 'Stock'],
      cashier: ['badge-cashier', 'Cashier'],
      employee: ['badge-blue', 'Employee'],
      sell: ['badge-green', 'Sales'],
      customer: ['badge-yellow', 'Customer'],
      part_time: ['badge-gray', 'Part-time']
    };
    const [cls, label] = map[role] || ['badge-gray', role || 'User'];
    return `<span class="badge ${cls}">${label}</span>`;
  },

  // ── Format role for display ──────────────────────────────
  roleLabel(role) {
    const map = {
      admin: 'ผู้ดูแลระบบ',
      stock: 'พนักงานสต็อก',
      cashier: 'แคชเชียร์',
      employee: 'พนักงานทั่วไป',
      sell: 'พนักงานขาย',
      customer: 'ลูกค้า',
      part_time: 'พนักงานชั่วคราว'
    };
    return map[role] || role;
  },

  // ── Status badge ─────────────────────────────────────────
  statusBadge(billed) {
    return billed
      ? '<span class="badge badge-green"><span class="material-icons" style="font-size:12px;vertical-align:middle;margin-right:2px">check_circle</span>คิดเงินแล้ว</span>'
      : '<span class="badge badge-yellow"><span class="material-icons" style="font-size:12px;vertical-align:middle;margin-right:2px">schedule</span>รอคิดเงิน</span>';
  },

  // ── Empty state ──────────────────────────────────────────
  emptyState(icon, title, detail = '') {
    // icon can be a Material Icons name (string without emoji) or a full HTML span
    const iconHtml = icon.startsWith('<') ? icon : `<span class="material-icons">${icon}</span>`;
    return `<div class="empty-state"><div class="empty-icon">${iconHtml}</div><h4>${title}</h4><p>${detail}</p></div>`;
  },

  // ── Spinner / Skeleton inline ───────────────────────────
  spinner() {
    return `<div style="display:flex; flex-direction:column; justify-content:center; align-items:center; padding:48px; gap:16px; color:var(--primary)">
      <div class="spinner-ring primary" style="margin:0"></div>
      <span style="font-size:0.95rem; font-weight:600; letter-spacing:0.5px">กำลังโหลดข้อมูล...</span>
    </div>`;
  },

  skeletonTable(cols = 5, rows = 5) {
    return `<div class="card" style="min-height: 320px; display:flex; align-items:center; justify-content:center; box-shadow:none; border:none; background:transparent;">
      ${this.spinner('กำลังโหลดข้อมูล...')}
    </div>`;
  },

  // ── Simple paginator ─────────────────────────────────────
  paginator(current, total, onPage) {
    if (total <= 1) return '';
    const pages = Math.min(7, total);
    let html = '<div class="pagination">';
    html += `<button onclick="${onPage}(${Math.max(1, current - 1)})" ${current === 1 ? 'disabled' : ''}>‹</button>`;
    for (let i = 1; i <= total; i++) {
      if (total > 7 && i > 2 && i < total - 1 && Math.abs(i - current) > 2) {
        if (i === 3 || i === total - 2) html += '<span style="padding:0 4px;color:var(--text-muted)">…</span>';
        continue;
      }
      html += `<button class="${i === current ? 'active' : ''}" onclick="${onPage}(${i})">${i}</button>`;
    }
    html += `<button onclick="${onPage}(${Math.min(total, current + 1)})" ${current === total ? 'disabled' : ''}>›</button>`;
    html += '</div>';
    return html;
  },

  // ── Badges ──────────────────────────────────────────────
  _badges: {},
  setBadge(id, count) {
    this._badges[id] = count;
    const el = document.getElementById(`badge-${id}`);
    if (el) {
      el.textContent = count > 0 ? count : '';
      el.style.display = count > 0 ? 'inline-flex' : 'none';
      if (count > 0) el.classList.add('pulse');
      else el.classList.remove('pulse');
    }
  },

  // ── Background Refresh ──────────────────────────────────
  _refreshInterval: null,
  async refreshBadges() {
    const role = AUTH.getRole();
    if (!role || (role !== 'admin' && role !== 'stock')) return;
    try {
      const res = await API.getPickingTasks();
      const newTasks = res.tasks || [];
      const count = newTasks.length;
      this.setBadge('picking', count);
      this.setBadge('orders', res.pendingOrders || 0);

      // If currently on the picking queue page, update it instantly if there's any task list change
      if (currentPage === 'picking') {
        const pPage = PAGES['picking'];
        if (pPage) {
          const oldTaskIds = (pPage._tasks || []).map(t => t.id).sort().join(',');
          const newTaskIds = newTasks.map(t => t.id).sort().join(',');
          if (oldTaskIds !== newTaskIds) {
            await pPage.load();
          }
        }
      }
    } catch (e) { console.error('Badge refresh failed', e); }
  },

  startAutoRefresh(ms = 30000) { // Changed default interval to 30s for more responsive updates
    if (this._refreshInterval) clearInterval(this._refreshInterval);
    this.refreshBadges(); // First pull
    this._refreshInterval = setInterval(() => this.refreshBadges(), ms);
  },

  stopAutoRefresh() {
    if (this._refreshInterval) clearInterval(this._refreshInterval);
    this._refreshInterval = null;
  }
};

// ── Sidebar ───────────────────────────────────────────────
let sidebarOpen = false;
function toggleSidebar() {
  sidebarOpen = !sidebarOpen;
  document.getElementById('sidebar').classList.toggle('open', sidebarOpen);
  document.getElementById('sidebar-overlay').classList.toggle('hidden', !sidebarOpen);
}

// ── User dropdown ─────────────────────────────────────────
let userMenuOpen = false;
function toggleUserMenu() {
  userMenuOpen = !userMenuOpen;
  document.getElementById('user-dropdown').classList.toggle('hidden', !userMenuOpen);
}
function closeUserMenu() {
  userMenuOpen = false;
  document.getElementById('user-dropdown').classList.add('hidden');
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.nav-user')) closeUserMenu();
  if (!e.target.closest('.sidebar') && !e.target.closest('#menu-toggle') && sidebarOpen && window.innerWidth <= 900) {
    toggleSidebar();
  }
});

// ── Modal ─────────────────────────────────────────────────
function openModal(title, bodyHTML, footerHTML = '', maxWidth = '560px') {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHTML;
  document.getElementById('modal-footer').innerHTML = footerHTML;
  document.querySelector('.modal-box').style.maxWidth = maxWidth;
  document.getElementById('modal-overlay').classList.remove('hidden');
}
function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

// ── Page navigation ───────────────────────────────────────
let currentPage = null;
function showPage(pageId) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  // Show target
  const target = document.getElementById('page-' + pageId);
  if (target) {
    target.classList.remove('hidden');
    currentPage = pageId;
    // Trigger render
    const fn = PAGES[pageId];
    if (fn && typeof fn.render === 'function') fn.render();
  }
  // Update sidebar active
  document.querySelectorAll('.sidebar-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === pageId);
  });
  // Close sidebar on mobile after nav
  if (window.innerWidth <= 900 && sidebarOpen) toggleSidebar();
}

// ── Sidebar menu builder ──────────────────────────────────
// Map section names to icon color classes
const SECTION_ICON_CLASS = {
  'ภาพรวม': 'ic-overview',
  'การทำรายการ': 'ic-transaction',
  'การเงิน': 'ic-finance',
  'ตรวจสอบสต็อก': 'ic-stock',
  'ประวัติรายการ': 'ic-history',
  'ระบบร้านค้า (Consignment)': 'ic-shop',
  'จัดการระบบ': 'ic-admin',
  'บัญชีผู้ใช้': 'ic-account',
};

function buildSidebar() {
  const role = AUTH.getRole();
  const menu = getSidebarMenu(role);
  const container = document.getElementById('sidebar-menu');
  container.innerHTML = menu.map(section => {
    const icClass = SECTION_ICON_CLASS[section.section] || '';
    return `
    <div class="sidebar-section ${icClass}">${section.section}</div>
    ${section.items.map(item => `
      <button class="sidebar-item ${icClass}" data-page="${item.page}" onclick="showPage('${item.page}')">
        <span class="sidebar-icon">
          <span class="material-icons">${item.icon}</span>
        </span>
        <span style="flex:1">${item.label}</span>
        ${item.badgeId ? `<span id="badge-${item.badgeId}" class="sidebar-badge" style="display:none"></span>` : ''}
      </button>
    `).join('')}
  `}).join('');
  // ไอคอนหัวหน้าเพจใช้สีเดียวกับหมวดในเมนู
  menu.forEach(section => section.items.forEach(item => {
    document.getElementById('page-' + item.page)?.classList.add(SECTION_ICON_CLASS[section.section]);
  }));
  UI.refreshBadges();
}

function getSidebarMenu(role) {
  const all = [
    {
      section: 'ภาพรวม',
      roles: ['admin', 'stock', 'cashier'],
      items: [
        { page: 'dashboard', icon: 'dashboard', label: 'แดชบอร์ด', roles: ['admin'] },
        { page: 'sales-report', icon: 'bar_chart', label: 'รายงานยอดขาย', roles: ['admin', 'cashier'] },
        { page: 'central-report', icon: 'account_balance', label: 'รายงานสรุปคลังกลาง', roles: ['admin', 'stock'] },
        { page: 'stock-checks', icon: 'fact_check', label: 'ประวัตินับสต๊อก', roles: ['admin', 'stock', 'cashier'] },
      ]
    },
    {
      section: 'การทำรายการ',
      roles: ['admin', 'stock', 'cashier'],
      items: [
        { page: 'receive-goods', icon: 'add_shopping_cart', label: 'รับสินค้าเข้า', roles: ['admin', 'stock'] },
        { page: 'transfer', icon: 'swap_horiz', label: 'เบิกสินค้า', roles: ['admin', 'stock', 'cashier'] },
        { page: 'consign', icon: 'assignment_return', label: 'ฝากสินค้า', roles: ['admin', 'stock'] },
        { page: 'cancel-consign', icon: 'undo', label: 'ยกเลิกฝาก', roles: ['admin', 'stock'] },
        { page: 'movement', icon: 'sync_alt', label: 'ย้ายสต็อก', roles: ['admin', 'stock'] },
        { page: 'picking', icon: 'fact_check', label: 'รอจัดสินค้า', roles: ['admin', 'stock'], badgeId: 'picking' },
      ]
    },
    {
      section: 'การเงิน',
      roles: ['admin', 'cashier'],
      items: [
        { page: 'billing', icon: 'payments', label: 'คิดเงินพนักงาน', roles: ['admin', 'cashier'] },
        { page: 'finance', icon: 'account_balance_wallet', label: 'บัญชีพนักงาน', roles: ['admin', 'cashier'] },
        { page: 'tax-invoice', icon: 'receipt', label: 'ใบกำกับภาษี', roles: ['admin', 'cashier'] },
      ]
    },
    {
      section: 'ตรวจสอบสต็อก',
      roles: ['admin', 'stock', 'cashier'],
      items: [
        { page: 'central-stock', icon: 'warehouse', label: 'คลังสินค้ากลาง', roles: ['admin', 'stock', 'cashier'] },
        { page: 'employee-stock', icon: 'person_pin', label: 'คลังพนักงาน', roles: ['admin', 'stock', 'cashier'] },
        { page: 'order-request', icon: 'playlist_add_check', label: 'แจ้งสั่งสินค้า', roles: ['admin', 'stock', 'cashier'], badgeId: 'orders' },
      ]
    },
    {
      section: 'ประวัติรายการ',
      roles: ['admin', 'stock', 'cashier'],
      items: [
        { page: 'billing-history', icon: 'payments', label: 'ประวัติคิดเงิน', roles: ['admin', 'cashier'] },
        { page: 'receive-history', icon: 'history_edu', label: 'ประวัติรับสินค้า', roles: ['admin', 'stock'] },
        { page: 'transfer-history', icon: 'manage_search', label: 'ประวัติการเบิก', roles: ['admin', 'stock', 'cashier'] },
        { page: 'movement-history', icon: 'timeline', label: 'ประวัติย้ายคลัง', roles: ['admin', 'stock'] },
      ]
    },
    {
      section: 'ระบบร้านค้า (Consignment)',
      roles: ['admin', 'stock', 'sell'],
      items: [
        { page: 'shop-map', icon: 'map', label: 'แผนที่ร้านค้า', roles: ['admin', 'stock', 'sell'] },
        { page: 'shop-stock', icon: 'inventory_2', label: 'สต็อกร้านค้า', roles: ['admin', 'stock', 'sell'] },
      ]
    },
    {
      section: 'จัดการระบบ',
      roles: ['admin'],
      items: [
        { page: 'products', icon: 'inventory', label: 'จัดการสินค้า', roles: ['admin'] },
        { page: 'sets', icon: 'collections_bookmark', label: 'จัดการจัดเซ็ต', roles: ['admin'] },
        { page: 'warehouses', icon: 'store', label: 'จัดการคลัง', roles: ['admin'] },
        { page: 'users', icon: 'group', label: 'จัดการผู้ใช้', roles: ['admin'] },
        { page: 'logs', icon: 'history', label: 'บันทึกระบบ', roles: ['admin'] },
        { page: 'suppliers', icon: 'local_shipping', label: 'จัดการผู้จำหน่าย', roles: ['admin'] },
        { page: 'company-info', icon: 'business', label: 'ข้อมูลบริษัท', roles: ['admin'] },
        { page: 'backup', icon: 'cloud_sync', label: 'สำรองและกู้คืนข้อมูล', roles: ['admin'] },
      ]
    },
    {
      section: 'บัญชีผู้ใช้',
      roles: ['admin', 'stock', 'cashier'],
      items: [
        { page: 'change-password', icon: 'lock', label: 'เปลี่ยนรหัสผ่าน', roles: ['admin', 'stock', 'cashier'] },
      ]
    }
  ];

  return all.map(section => ({
    section: section.section,
    items: section.items.filter(item => item.roles.includes(role)),
  })).filter(section => section.items.length > 0);
}
