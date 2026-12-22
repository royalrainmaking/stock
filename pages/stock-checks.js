// ============================================================
// pages/stock-checks.js – History of Stock Checks
// ============================================================

PAGES['stock-checks'] = {
  _checks: [],
  _products: [],
  _warehouses: [],
  _filters: {
    startDate: '',
    endDate: '',
    warehouseId: ''
  },

  async render() {
    const el = document.getElementById('page-stock-checks');
    el.innerHTML = `
      <div class="page-header">
        <div class="page-title-wrap">
          <div class="page-title-icon" style="background:#E3F2FD;color:#1976D2">
            <span class="material-icons">fact_check</span>
          </div>
          <div>
            <h2 class="page-title">ประวัตินับสต๊อก</h2>
            <p class="page-subtitle">ดูประวัติการบันทึกยอดนับจริง (ผลต่างระหว่างระบบและยอดจริง)</p>
          </div>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary btn-sm" onclick="PAGES['stock-checks'].load()">
            <span class="material-icons">refresh</span> โหลดใหม่
          </button>
        </div>
      </div>

      <div class="card mb-4">
        <div style="display:flex; flex-wrap:wrap; gap:16px; align-items:flex-end;">
          <div style="flex:1; min-width:200px;">
            <label class="form-label">ตั้งแต่วันที่</label>
            <input type="date" class="form-control" id="sc-start" onchange="PAGES['stock-checks'].updateFilters()">
          </div>
          <div style="flex:1; min-width:200px;">
            <label class="form-label">ถึงวันที่</label>
            <input type="date" class="form-control" id="sc-end" onchange="PAGES['stock-checks'].updateFilters()">
          </div>
          <div style="flex:1; min-width:200px;">
            <label class="form-label">คลังสินค้า</label>
            <select class="form-control" id="sc-wh" onchange="PAGES['stock-checks'].updateFilters()">
              <option value="">ทั้งหมด</option>
            </select>
          </div>
          <div style="flex:none;">
            <button class="btn btn-primary" onclick="PAGES['stock-checks'].loadData()">ค้นหา</button>
          </div>
        </div>
      </div>

      <div id="sc-content"></div>
    `;

    // Set default dates (Today)
    const today = UI.todayISO();
    document.getElementById('sc-start').value = today;
    document.getElementById('sc-end').value = today;
    this._filters.startDate = today;
    this._filters.endDate = today;

    await this.load();
  },

  updateFilters() {
    this._filters.startDate = document.getElementById('sc-start').value;
    this._filters.endDate = document.getElementById('sc-end').value;
    this._filters.warehouseId = document.getElementById('sc-wh').value;
  },

  async load() {
    try {
      UI.loading(true);
      const [pRes, wRes] = await Promise.all([
        API.getProducts(),
        API.getWarehouses()
      ]);
      this._products = pRes.products || [];
      this._warehouses = (wRes.warehouses || []).filter(w => w.type === 'central');

      const whSelect = document.getElementById('sc-wh');
      whSelect.innerHTML = '<option value="">คลังกลางทั้งหมด</option>';
      this._warehouses.forEach(w => {
        const opt = document.createElement('option');
        opt.value = w.id;
        opt.textContent = w.name;
        whSelect.appendChild(opt);
      });

      if (this._warehouses.length > 0) {
        whSelect.value = this._warehouses[0].id;
        this._filters.warehouseId = this._warehouses[0].id;
      }

      await this.loadData();
    } catch (e) {
      UI.toast('เกิดข้อผิดพลาดในการโหลดข้อมูลตั้งต้น', 'error');
    } finally {
      UI.loading(false);
    }
  },

  async loadData() {
    try {
      UI.loading(true);
      const { startDate, endDate, warehouseId } = this._filters;
      const [res, cs] = await Promise.all([API.getStockChecks(warehouseId, startDate, endDate), API.getCentralStock()]);
      this._checks = res.checks || [];
      this._central = (cs.stock || []).filter(x => x.warehouse?.type === 'central');
      this.renderList();
    } catch (e) {
      document.getElementById('sc-content').innerHTML = `<div class="alert alert-danger">${e.message}</div>`;
    } finally {
      UI.loading(false);
    }
  },

  renderList() {
    const container = document.getElementById('sc-content');
    if (this._checks.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <span class="material-icons" style="font-size: 64px; color: #ccc;">history</span>
          <h3>ไม่พบประวัตินับสต๊อก</h3>
          <p class="text-muted">ในวันที่และคลังที่คุณเลือก</p>
        </div>
      `;
      return;
    }

    let html = '';
    this._checks.forEach(check => {
      const dateStr = new Date(check.date).toLocaleString('th-TH');
      const whName = (this._warehouses.find(w => String(w.id) === String(check.warehouseId)) || {}).name || check.warehouseId;
      
      let items = [];
      try { items = JSON.parse(check.items || '[]'); } catch(e) {}

      let itemsHtml = `
        <table class="table" style="margin-top: 12px; font-size: 0.95em;">
          <thead>
            <tr>
              <th style="width:50px;">ลำดับ</th>
              <th>สินค้า</th>
              <th style="text-align:right;">ยอดในระบบ</th>
              <th style="text-align:right;">ยอดนับจริง</th>
              <th style="text-align:right;">ผลต่าง</th>
            </tr>
          </thead>
          <tbody>
      `;

      items.forEach((it, idx) => {
        const prod = this._products.find(p => String(p.id) === String(it.productId)) || { name: 'ไม่ทราบชื่อ', code: '' };
        const codeStr = prod.code ? `[${prod.code}] ` : '';
        const diffColor = it.diff === 0 ? '#555' : (it.diff > 0 ? 'var(--success)' : 'var(--danger)');
        const diffText = it.diff === 0 ? '-' : (it.diff > 0 ? '+' + UI.currency(it.diff, 0) : UI.currency(it.diff, 0));

        itemsHtml += `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td>${codeStr}${prod.name}</td>
            <td style="text-align:right;">${UI.currency(it.expected, 0)}</td>
            <td style="text-align:right; font-weight:600; color:var(--primary);">${UI.currency(it.actual, 0)}</td>
            <td style="text-align:right; font-weight:600; color:${diffColor}">${diffText}</td>
          </tr>
        `;
      });

      itemsHtml += '</tbody></table>';

      html += `
        <div class="card mb-4">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #eee; padding-bottom: 12px; margin-bottom: 12px;">
            <div>
              <div style="font-weight: 600; font-size: 1.1em; color: var(--primary);">
                <span class="material-icons" style="font-size: 18px; vertical-align: text-bottom;">store</span> ${whName}
              </div>
              <div class="text-muted" style="font-size: 0.9em;">
                <span class="material-icons" style="font-size: 14px; vertical-align: text-bottom;">event</span> ${dateStr}
              </div>
            </div>
            <div style="text-align: right;">
              ${this.adjustState(check, items)}
              <span class="badge" style="background: #E3F2FD; color: #1976D2;">${check.id}</span><br>
              <small class="text-muted">โดย: ${check.username}</small>
            </div>
          </div>
          ${check.note ? `<div style="margin-bottom: 12px; color: #666;"><strong>หมายเหตุ:</strong> ${check.note}</div>` : ''}
          ${itemsHtml}
        </div>
      `;
    });

    container.innerHTML = html;
  },

  _central: [],
  REASONS: ['แตก / เสียหาย', 'สูญหาย', 'หมดอายุ', 'รับเข้าไม่ครบหรือคีย์ผิด', 'เบิกแล้วไม่ได้บันทึก', 'อื่นๆ'],

  _left(check, items) {
    let done = [];
    try { done = JSON.parse(check.adjusted || '[]'); } catch (e) {}
    const diffs = items.filter(it => Number(it.diff));
    return { diffs, done, left: diffs.filter(it => !done.some(d => d.productId === it.productId)) };
  },

  adjustState(check, items) {
    const { diffs, done, left } = this._left(check, items);
    if (!diffs.length) return '<div style="margin-bottom:8px"><span class="badge badge-green">ยอดตรง</span></div>';
    if (!left.length) return '<div style="margin-bottom:8px"><span class="badge badge-green">ปรับยอดแล้ว</span></div>';
    return `<div style="margin-bottom:8px"><span class="badge badge-yellow">${done.length ? `เหลือ ${left.length} รายการยังไม่ปรับ` : `มีผลต่าง ${left.length} รายการ`}</span></div>
      ${AUTH.hasRole('admin', 'stock') ? `<button class="btn btn-primary btn-sm" style="margin-bottom:8px" onclick="PAGES['stock-checks'].openAdjust('${check.id}')">ปรับยอดตามที่นับ</button><br>` : ''}`;
  },

  openAdjust(id) {
    const check = this._checks.find(c => c.id === id);
    if (!check) return;
    const { left } = this._left(check, JSON.parse(check.items || '[]'));
    const rows = left.map(it => {
      const p = this._products.find(x => String(x.id) === String(it.productId)) || {};
      const lots = {};
      this._central.filter(x => String(x.productId) === String(it.productId)).forEach(x => {
        const exp = UI.isoDate(x.expiryDate) || '9999-12-31';
        const k = String(x.warehouseId).trim() + '|' + exp;
        if (!lots[k]) lots[k] = { k, exp, wh: x.warehouse?.name || x.warehouseId, qty: 0 };
        lots[k].qty += Number(x.qty) || 0;
      });
      const list = Object.values(lots).sort((a, b) => a.exp.localeCompare(b.exp));
      const now = list.reduce((a, l) => a + l.qty, 0);
      const moved = now !== Number(it.expected);
      const diff = Number(it.diff);
      const usable = list.filter(l => diff > 0 || l.qty >= -diff);
      return `
        <div class="sc-row" data-pid="${it.productId}" data-diff="${diff}" style="padding:14px 0;border-bottom:1px solid var(--border-light)">
          <label style="display:flex;gap:12px;align-items:flex-start;cursor:pointer">
            <input type="checkbox" class="sc-pick" ${moved ? '' : 'checked'} onchange="PAGES['stock-checks'].sumAdjust()" style="width:22px;height:22px;margin-top:2px;flex-shrink:0" />
            <span style="flex:1"><b>${UI.esc(p.name || it.productId)}</b><br>
              <span style="font-size:0.92rem;color:var(--text-secondary)">ระบบ ${UI.currency(it.expected, 0)} นับได้ ${UI.currency(it.actual, 0)}</span>
              ${moved ? `<br><span style="font-size:0.92rem;color:#92400E">มีของเข้าออกหลังนับ ตอนนี้ระบบมี ${UI.currency(now, 0)} ควรนับใหม่ก่อนปรับ</span>` : ''}</span>
            <span style="text-align:right;white-space:nowrap"><b style="font-size:1.15rem;color:${diff < 0 ? '#B3261E' : '#1B6E33'}">${diff > 0 ? '+' : ''}${UI.currency(diff, 0)}</b><br><span style="font-size:0.88rem;color:var(--text-muted)">จะเป็น ${UI.currency(now + diff, 0)}</span></span>
          </label>
          <div class="form-row" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0 0 34px">
            <div class="form-group"><label>สาเหตุ</label><select class="sc-reason"><option value="">เลือกสาเหตุ</option>${this.REASONS.map(r => `<option>${r}</option>`).join('')}</select></div>
            <div class="form-group"><label>ล็อตที่จะปรับ</label><select class="sc-lot"><option value="">${diff < 0 ? 'อัตโนมัติ (ใกล้หมดอายุก่อน)' : 'อัตโนมัติ (ล็อตใหม่สุด)'}</option>${usable.map(l => `<option value="${UI.esc(l.k)}">${l.exp.startsWith('9999') ? 'ไม่ระบุวันหมดอายุ' : 'หมดอายุ ' + UI.dateStr(l.exp)} เหลือ ${l.qty} (${UI.esc(l.wh)})</option>`).join('')}</select></div>
          </div>
        </div>`;
    }).join('');
    openModal('ปรับยอดตามที่นับ', `
      <p style="color:var(--text-secondary)">นับเมื่อ ${UI.dateTimeStr(check.date)} โดย ${UI.esc(check.username)}</p>
      ${rows}
      <p id="sc-sum" style="margin-top:14px;font-weight:600"></p>
      <p style="font-size:0.92rem;color:var(--text-muted)">ยอดคลังกลางเปลี่ยนทันที และเก็บประวัติว่าใครปรับ เมื่อไร เพราะอะไร</p>`, `
      <button class="btn btn-secondary" onclick="closeModal()">ยังไม่ปรับ</button>
      <button class="btn btn-primary" id="sc-apply" onclick="PAGES['stock-checks'].applyAdjust('${id}')">ปรับยอด</button>`, '680px');
    this.sumAdjust();
  },

  _picked() { return [...document.querySelectorAll('.sc-row')].filter(r => r.querySelector('.sc-pick').checked); },

  sumAdjust() {
    const rows = this._picked();
    const net = rows.reduce((a, r) => a + Number(r.dataset.diff), 0);
    document.getElementById('sc-sum').textContent = rows.length ? `จะปรับ ${rows.length} รายการ รวม ${net > 0 ? '+' : ''}${net}` : 'ยังไม่ได้เลือกรายการ';
    document.getElementById('sc-apply').disabled = !rows.length;
  },

  async applyAdjust(id) {
    const items = this._picked().map(r => ({ productId: r.dataset.pid, reason: r.querySelector('.sc-reason').value, lot: r.querySelector('.sc-lot').value }));
    if (items.some(i => !i.reason)) return UI.toast('กรุณาเลือกสาเหตุให้ครบทุกรายการที่ติ๊กไว้', 'warning');
    try {
      UI.loading(true);
      await API.applyStockCheck({ checkId: id, items });
      closeModal();
      UI.toast(`ปรับยอด ${items.length} รายการแล้ว`, 'success');
      await this.loadData();
    } catch (e) { UI.toast(e.message, 'error', 6000); } finally { UI.loading(false); }
  }
};
