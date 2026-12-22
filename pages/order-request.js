// ============================================================
// pages/order-request.js – Request product orders
// ============================================================

PAGES['order-request'] = {
  _products: [],
  _items: [],
  _orders: [],
  _users: [],

  async render() {
    const el = document.getElementById('page-order-request');
    el.innerHTML = `
      <div class="page-header">
        <div class="page-title-wrap">
          <div class="page-title-icon" style="background:#FFF8E1;color:var(--c-stock)">
            <span class="material-icons">playlist_add_check</span>
          </div>
          <div>
            <h2 class="page-title">แจ้งสั่งสินค้า</h2>
            <p class="page-subtitle">แจ้งความต้องการสั่งสินค้าเข้าคลังล่วงหน้า</p>
          </div>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary btn-sm" onclick="PAGES['order-request'].loadData()">
            <span class="material-icons">refresh</span> รีเฟรช
          </button>
        </div>
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="card-title">สร้างใบสั่งสินค้า</div>
          <div class="form-group"><label>สินค้า</label>
            <select id="or-product"><option value="">-- เลือกสินค้า --</option></select>
          </div>
          <div class="form-row">
            <div class="form-group"><label>จำนวน (ลัง)</label><input type="number" id="or-cases" value="0" min="0" /></div>
            <div class="form-group"><label>จำนวน (หน่วย)</label><input type="number" id="or-units" value="0" min="0" /></div>
          </div>
          <div class="form-group"><label>วันที่ต้องการ</label>
            <input type="date" id="or-date" value="${getDateStr(3)}" />
          </div>
          <div class="form-group"><label>หมายเหตุ</label>
            <textarea id="or-note" rows="2" placeholder="เหตุผลหรือรายละเอียดเพิ่มเติม..."></textarea>
          </div>
          <button class="btn btn-accent btn-full" onclick="PAGES['order-request'].addItem()"><span class="material-icons">add</span> เพิ่มรายการ</button>

          <div id="or-items-list" class="mt-16"></div>
          <button class="btn btn-primary btn-full mt-8" id="or-submit-btn" onclick="PAGES['order-request'].submit()" style="display:none">
          <span class="material-icons">send</span> ส่งใบสั่งสินค้า
          </button>
        </div>

        <!-- Previous Orders -->
        <div class="card">
          <div class="card-title">ใบสั่งสินค้า</div>
          <div id="or-tabs" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px"></div>
          <div id="or-history">${UI.spinner()}</div>
        </div>
      </div>
    `;
    await this.loadData();
  },

  async loadData() {
    try {
      const [pr, or, ur, cs] = await Promise.all([API.getProducts(), API.getOrderRequests(), API.getUsers(), AUTH.hasRole('admin', 'stock') ? API.getCentralStock() : Promise.resolve({ stock: [] })]);
      this._products = pr.products || [];
      this._orders = or.orders || [];
      this._users = ur.users || [];
      this._central = {};
      (cs.stock || []).forEach(s => this._central[s.productId] = (this._central[s.productId] || 0) + (Number(s.qty) || 0));
      const sel = document.getElementById('or-product');
      if (sel) sel.innerHTML = '<option value="">-- เลือกสินค้า --</option>' +
        this._products.map(p => `<option value="${p.id}" data-upc="${p.unitsPerCase||1}">[${p.code||'-'}] ${p.name} (${p.category||''})</option>`).join('');
      this.renderHistory();
    } catch(e) { UI.toast('โหลดข้อมูลไม่สำเร็จ: ' + e.message, 'error'); }
  },

  addItem() {
    const pid = document.getElementById('or-product')?.value;
    const cases = parseInt(document.getElementById('or-cases')?.value) || 0;
    const units = parseInt(document.getElementById('or-units')?.value) || 0;
    const sel = document.getElementById('or-product');
    const opt = sel?.options[sel.selectedIndex];
    const upc = parseInt(opt?.dataset.upc) || 1;
    const total = cases * upc + units;
    if (!pid) return UI.toast('กรุณาเลือกสินค้า', 'warning');
    if (total <= 0) return UI.toast('กรุณากรอกจำนวน', 'warning');
    const product = this._products.find(p => p.id === pid);
    const existing = this._items.find(i => i.productId === pid);
    if (existing) existing.qty += total;
    else this._items.push({ productId: pid, qty: total, unit: product?.unit || 'หน่วย', product });
    this.renderItems();
    document.getElementById('or-product').value = '';
    document.getElementById('or-cases').value = '0';
    document.getElementById('or-units').value = '0';
  },

  removeItem(idx) { this._items.splice(idx, 1); this.renderItems(); },

  renderItems() {
    const el = document.getElementById('or-items-list');
    const btn = document.getElementById('or-submit-btn');
    if (!this._items.length) {
      el.innerHTML = '';
      if (btn) btn.style.display = 'none';
      return;
    }
    if (btn) btn.style.display = '';
    el.innerHTML = `
      <div class="card-title" style="font-size:0.88rem;margin-bottom:8px">รายการที่จะสั่ง</div>
      <div class="table-wrap">
        <table><thead><tr><th>สินค้า</th><th class="td-right">จำนวน</th><th></th></tr></thead>
        <tbody>
          ${this._items.map((item, i) => `
            <tr>
              <td class="td-bold">
                <div>${item.product?.name||item.productId}</div>
                <div style="font-size:0.75rem; color:var(--text-muted); font-weight:normal"><span style="font-family:monospace">[${item.product?.code||'-'}]</span> ${item.product?.category||''}</div>
              </td>
              <td class="td-right">${UI.currency(item.qty,0)} ${item.unit}</td>
              <td><button class="btn btn-danger btn-xs" onclick="PAGES['order-request'].removeItem(${i})"><span class="material-icons">close</span></button></td>
            </tr>
          `).join('')}
        </tbody>
        </table>
      </div>
    `;
  },

  async submit() {
    if (!this._items.length) return UI.toast('กรุณาเพิ่มรายการสินค้า', 'warning');
    try {
      UI.loading(true);
      await API.orderRequest({
        date: document.getElementById('or-date')?.value,
        note: document.getElementById('or-note')?.value,
        requestedBy: AUTH.getUser()?.displayName,
        items: this._items.map(i => ({ productId: i.productId, qty: i.qty, unit: i.unit })),
      });
      UI.toast('ส่งใบสั่งสินค้าเรียบร้อย ✅', 'success');
      this._items = [];
      this.renderItems();
      document.getElementById('or-note').value = '';
      await this.loadData();
    } catch(e) {
      UI.toast('เกิดข้อผิดพลาด: ' + e.message, 'error');
    } finally { UI.loading(false); }
  },

  _tab: 'pending',
  _central: {},
  TABS: [
    { key: 'pending', label: 'รออนุมัติ', badge: 'badge-yellow', has: ['pending'] },
    { key: 'approved', label: 'รอของเข้า', badge: 'badge-blue', has: ['approved'] },
    { key: 'received', label: 'รับครบแล้ว', badge: 'badge-green', has: ['received', 'completed'] },
    { key: 'rejected', label: 'ไม่อนุมัติ', badge: 'badge-red', has: ['rejected'] },
  ],

  setTab(k) { this._tab = k; this.renderHistory(); },

  renderHistory() {
    const el = document.getElementById('or-history');
    if (!el) return;
    const count = t => this._orders.filter(o => t.has.includes(o.status)).length;
    document.getElementById('or-tabs').innerHTML = this.TABS.map(t => `
      <button class="btn btn-sm ${t.key === this._tab ? 'btn-accent' : 'btn-secondary'}" onclick="PAGES['order-request'].setTab('${t.key}')">${t.label}${count(t) ? ' ' + count(t) : ''}</button>`).join('');

    const tab = this.TABS.find(t => t.key === this._tab);
    const list = this._orders.filter(o => tab.has.includes(o.status));
    if (!list.length) { el.innerHTML = UI.emptyState('add_shopping_cart', 'ไม่มีใบสั่งในกลุ่มนี้'); return; }

    const canReview = AUTH.hasRole('admin', 'stock');
    const today = UI.todayISO();
    el.innerHTML = list.map(o => {
      const u = this._users.find(ux => ux.id === o.userId);
      const need = UI.isoDate(o.date);
      const late = need && need < today && ['pending', 'approved'].includes(o.status);
      const editable = canReview && o.status === 'pending';
      const showOk = o.status !== 'pending' && o.approvedItems;
      return `
      <div class="card mb-16" style="padding:16px" data-order="${o.id}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div style="display:flex;align-items:center;gap:10px">
            ${UI.avatar(u?.avatar, '', 36)}
            <div>
              <div class="fw-bold">${UI.esc(o.requestedBy || '-')}</div>
              <div style="font-size:0.88rem;color:${late ? '#B3261E' : 'var(--text-muted)'};${late ? 'font-weight:600' : ''}">ต้องการภายใน ${UI.dateStr(o.date)}${late ? ' (เลยกำหนด)' : ''}</div>
            </div>
          </div>
          <span class="badge ${tab.badge}">${tab.label}</span>
        </div>
        <table style="margin-top:10px;font-size:0.92rem">
          <thead><tr>
            <th style="padding:6px 0">สินค้า</th>
            ${editable ? '<th class="td-right" style="padding:6px">ในคลัง</th>' : ''}
            <th class="td-right" style="padding:6px">ขอสั่ง</th>
            ${editable || showOk ? '<th class="td-right" style="padding:6px 0">อนุมัติ</th>' : ''}
          </tr></thead>
          <tbody>${(o.items || []).map(it => {
            const p = this._products.find(x => x.id === it.productId) || {};
            const ok = showOk ? o.approvedItems.find(x => x.productId === it.productId) : null;
            return `<tr>
              <td style="padding:8px 0">${UI.esc(p.name || it.productId)}<div style="font-size:0.8rem;color:var(--text-muted)">${UI.esc(p.code || '')}</div></td>
              ${editable ? `<td class="td-right" style="padding:8px">${UI.currency(this._central[it.productId] || 0, 0)}</td>` : ''}
              <td class="td-right" style="padding:8px">${UI.currency(it.qty, 0)}</td>
              ${editable ? `<td class="td-right" style="padding:8px 0"><input type="number" min="0" step="1" class="or-ok" data-pid="${it.productId}" value="${it.qty}" aria-label="จำนวนอนุมัติ ${UI.esc(p.name || '')}" style="width:80px;height:40px;text-align:right;padding:0 10px;border:1px solid var(--border);border-radius:10px;font-size:1rem" /></td>` : ''}
              ${showOk ? `<td class="td-right fw-bold" style="padding:8px 0">${UI.currency(ok ? ok.qty : 0, 0)}</td>` : ''}
            </tr>`;
          }).join('')}</tbody>
        </table>
        ${o.note ? `<div style="font-size:0.9rem;margin-top:8px;padding:10px 12px;background:var(--bg-card2);border-radius:10px">หมายเหตุ: ${UI.esc(o.note)}</div>` : ''}
        ${o.reviewedBy ? `<div style="font-size:0.88rem;color:var(--text-muted);margin-top:8px">${tab.label} โดย ${UI.esc(o.reviewedBy)} ${UI.dateTimeStr(o.reviewedAt)}${o.reviewNote ? `<br>ข้อความ: ${UI.esc(o.reviewNote)}` : ''}</div>` : ''}
        ${editable ? `
          <div class="form-group" style="margin-top:12px"><label>ข้อความถึงผู้สั่ง (จำเป็นเมื่อไม่อนุมัติ)</label><input type="text" class="or-review-note" maxlength="200" /></div>
          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px">
            <button class="btn btn-secondary" style="color:var(--danger);border-color:var(--danger)" onclick="PAGES['order-request'].review('${o.id}','rejected')">ไม่อนุมัติ</button>
            <button class="btn btn-primary" onclick="PAGES['order-request'].review('${o.id}','approved')">อนุมัติ</button>
          </div>` : ''}
        ${canReview && o.status === 'approved' ? `
          <div style="display:flex;justify-content:flex-end;margin-top:12px"><button class="btn btn-primary" onclick="PAGES['order-request'].review('${o.id}','received')">รับของครบแล้ว</button></div>` : ''}
      </div>`;
    }).join('');
  },

  async review(id, status) {
    const card = document.querySelector(`[data-order="${id}"]`);
    const note = card?.querySelector('.or-review-note')?.value.trim() || '';
    if (status === 'rejected' && !note) {
      card.querySelector('.or-review-note').focus();
      return UI.toast('กรุณาบอกเหตุผลที่ไม่อนุมัติ', 'warning');
    }
    const items = [...(card?.querySelectorAll('.or-ok') || [])].map(i => ({ productId: i.dataset.pid, qty: i.value === '' ? NaN : Number(i.value) }));
    if (status === 'approved' && items.some(i => !Number.isInteger(i.qty) || i.qty < 0)) return UI.toast('กรุณาตรวจจำนวนที่อนุมัติ', 'warning');
    if (status === 'received' && !await UI.confirm('ปิดใบสั่งนี้', 'การกดนี้ปิดใบสั่งเท่านั้น ยอดคลังจะเพิ่มเมื่อบันทึกที่หน้า "รับสินค้าเข้า"', 'รับของครบแล้ว')) return;
    try {
      UI.loading(true);
      await API.reviewOrder({ orderId: id, status, items, note });
      UI.toast({ approved: 'อนุมัติใบสั่งแล้ว', rejected: 'บันทึกว่าไม่อนุมัติแล้ว', received: 'ปิดใบสั่งแล้ว' }[status], 'success');
      await this.loadData();
      UI.refreshBadges();
    } catch (e) { UI.toast(e.message, 'error', 6000); } finally { UI.loading(false); }
  }
};
