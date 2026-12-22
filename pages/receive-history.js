// ============================================================
// pages/receive-history.js – History of goods received
// ============================================================

PAGES['receive-history'] = {
  _logs: [],
  _history: [],
  _products: [],
  _warehouses: [],
  _filters: {
    startDate: '',
    endDate: '',
    warehouseId: '',
    query: ''
  },
  _users: [],

  async render() {
    const el = document.getElementById('page-receive-history');
    el.innerHTML = `
      <div class="page-header">
        <div class="page-title-wrap">
          <div class="page-title-icon" style="background:#F3E5F5;color:var(--c-history)">
            <span class="material-icons">history_edu</span>
          </div>
          <div>
            <h2 class="page-title">ประวัติการรับสินค้า</h2>
            <p class="page-subtitle">ตรวจสอบรายการรับสินค้าเข้าคลังกลางและการนำเข้าย้อนหลัง</p>
          </div>
        </div>
        <div class="page-actions">
           <button class="btn btn-secondary" onclick="PAGES['receive-history'].load()">
            <span class="material-icons">refresh</span> รีเฟรช
          </button>
        </div>
      </div>

      <div id="rh-summary-ribbon" class="grid-3 mb-16">
        <div class="stat-card blue" style="cursor:pointer; transition:transform 0.2s" onpointerenter="this.style.transform='scale(1.02)'" onpointerleave="this.style.transform='none'" onclick="PAGES['receive-history'].viewBillSummary()">
          <div class="stat-bg-icon"><span class="material-icons">receipt_long</span></div>
          <div class="stat-label">จำนวนบิลทั้งหมด (คลิกเพื่อดู)</div>
          <div id="rh-sum-count" class="stat-value">0</div>
        </div>
        <div class="stat-card green" style="cursor:pointer; transition:transform 0.2s" onpointerenter="this.style.transform='scale(1.02)'" onpointerleave="this.style.transform='none'" onclick="PAGES['receive-history'].viewAggregateSummary()">
          <div class="stat-bg-icon"><span class="material-icons">inventory_2</span></div>
          <div class="stat-label">จำนวนสินค้าที่รับเข้า (คลิกเพื่อดู)</div>
          <div id="rh-sum-units" class="stat-value">0</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-bg-icon"><span class="material-icons">payments</span></div>
          <div class="stat-label">รวมมูลค่าสินค้าประมาณการ</div>
          <div id="rh-sum-value" class="stat-value">฿0</div>
        </div>
      </div>

      <div class="filter-card">
        <form id="rh-filter-form" onsubmit="PAGES['receive-history'].applyFilters(event)">
          <div class="form-group" style="width:150px">
            <label>วันที่เริ่มต้น</label>
            <input type="date" id="rh-start-date" onchange="PAGES['receive-history'].applyFilters()" />
          </div>
          <div class="form-group" style="width:150px">
            <label>วันที่สิ้นสุด</label>
            <input type="date" id="rh-end-date" onchange="PAGES['receive-history'].applyFilters()" />
          </div>
          <div class="form-group" style="width:180px">
            <label>เลือกคลัง</label>
            <select id="rh-warehouse" onchange="PAGES['receive-history'].applyFilters()">
              <option value="">ทุกคลังสินค้า</option>
              ${this._warehouses.map(w => `<option value="${w.id}">${w.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="width:160px">
            <label>ผู้ทำรายการ</label>
            <select id="rh-employee" onchange="PAGES['receive-history'].applyFilters()">
              <option value="">-- ทั้งหมด --</option>
            </select>
          </div>
          <div class="form-group" style="flex:1;min-width:200px">
            <label>ค้นหา (เลขอ้างอิง, พาร์ทเนอร์)</label>
            <input type="text" id="rh-query" placeholder="ระบุคำค้นหา..." oninput="PAGES['receive-history'].searchSoon()" />
          </div>
          <button type="submit" class="btn btn-primary" style="height:42px">
            <span class="material-icons">search</span> ค้นหา
          </button>
          ${AUTH.isAdmin() ? `<button type="button" class="btn btn-secondary" style="height:42px" onclick="PAGES['receive-history'].migrateCosts()"><span class="material-icons">sync</span> ดึงราคาบิลเก่า</button>` : ''}
          <button type="button" class="btn btn-warning" style="height:42px" onclick="PAGES['receive-history'].checkMismatches()"><span class="material-icons">troubleshoot</span> วิเคราะห์ส่วนต่าง</button>
        </form>
      </div>

      <div id="rh-content">
        ${UI.skeletonTable(6, 8)}
      </div>
    `;

    // Set default dates (last 30 days)
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);
    document.getElementById('rh-start-date').value = UI.isoDate(start);
    document.getElementById('rh-end-date').value = UI.isoDate(end);
    
    await this.load();
  },

  async load() {
    try {
      const [prodRes, whRes, userRes, supRes] = await Promise.all([
        API.getProducts(),
        API.getWarehouses(),
        API.getUsers(),
        API.getSuppliers ? API.getSuppliers() : Promise.resolve({ suppliers: [] })
      ]);
      
      this._products = prodRes.products || [];
      this._warehouses = whRes.warehouses || [];
      this._users = userRes.users || [];
      this._suppliers = supRes.suppliers || [];
      
      const whSelect = document.getElementById('rh-warehouse');
      if (whSelect) {
        whSelect.innerHTML = '<option value="">ทุกคลังสินค้า</option>' + 
          this._warehouses.filter(w => w.type === 'central').map(w => `<option value="${w.id}">${w.name}</option>`).join('');
      }

      await this.fetchAndRender();
    } catch (e) {
      document.getElementById('rh-content').innerHTML = `<div class="alert alert-danger">${e.message}</div>`;
    }
  },

  async fetchAndRender() {
    const el = document.getElementById('rh-content');
    el.innerHTML = UI.skeletonTable(6, 8);
    const filters = {
      startDate: document.getElementById('rh-start-date').value,
      endDate: document.getElementById('rh-end-date').value,
      warehouseId: document.getElementById('rh-warehouse').value,
      query: (document.getElementById('rh-query')?.value || '').toLowerCase().trim()
    };

    try {
      const seq = this._seq = (this._seq || 0) + 1;
      const res = await API._call('getReceiveHistory', filters);
      if (seq !== this._seq) return; // มีการค้นใหม่กว่านี้แล้ว
      let data = res.history || [];

      // Manual client-side filter for query and employee
      const emp = document.getElementById('rh-employee')?.value;
      if (filters.query || emp) {
        data = data.filter(h => {
          const matchQuery = !filters.query || [h.docNo, h.poNo, h.taxInvoiceNo, h.supplier].some(v => String(v || '').toLowerCase().includes(filters.query));
          const matchEmp = !emp || h.username === emp;
          return matchQuery && matchEmp;
        });
      }

      // Populate employee dropdown if it's the first time
      const empSelect = document.getElementById('rh-employee');
      if (empSelect && empSelect.options.length <= 1) {
        const emps = Array.from(new Set((res.history || []).map(h => h.username))).filter(Boolean).sort();
        empSelect.innerHTML = '<option value="">-- ทั้งหมด --</option>' + 
          emps.map(e => `<option value="${e}">${e}</option>`).join('');
      }

      this._history = data;
      if (!data.length) {
        el.innerHTML = UI.emptyState('history', 'ไม่พบประวัติการรับสินค้า', 'ลองเปลี่ยนเงื่อนไขการค้นหาหรือช่วงวันที่');
        document.getElementById('rh-sum-count').textContent = '0';
        document.getElementById('rh-sum-units').textContent = '0';
        document.getElementById('rh-sum-value').textContent = '฿0';
        return;
      }

      this.renderTable(data);
    } catch(e) {
       el.innerHTML = `<div class="alert alert-danger">Error: ${e.message}</div>`;
    }
  },

  renderTable(history) {
    let totalValue = 0;
    let totalUnits = 0;
    history.forEach(h => {
      h.items.forEach(it => {
        const p = this._products.find(x => x.id === it.productId) || {};
        totalUnits += Number(it.qty) || 0;
        const cNoVat = it.costNoVat || p.costNoVat || 0;
        const disc = it.discount || 0;
        totalValue += (Number(it.qty) || 0) * Math.max(0, cNoVat - disc) * (1 + (CONFIG.VAT_RATE || 0.07));
      });
    });
    
    document.getElementById('rh-sum-count').textContent = history.length;
    document.getElementById('rh-sum-units').textContent = UI.currency(totalUnits, 0);
    document.getElementById('rh-sum-value').textContent = `฿${UI.currency(totalValue, 2)}`;

    const el = document.getElementById('rh-content');
    el.innerHTML = `
      <div class="table-wrap card" style="padding:0">
        <table style="border:none">
          <thead>
            <tr>
              <th>วันที่/เวลา</th>
              <th>รายละเอียด/เลขที่เอกสาร</th>
              <th>คลังที่รับ</th>
              <th>ผู้จำหน่าย (Supplier)</th>
              <th class="td-right">สินค้า</th>
              <th class="td-right">มูลค่ารวม</th>
              <th class="td-center"></th>
            </tr>
          </thead>
          <tbody>
            ${history.map((h, idx) => {
              const wh = this._warehouses.find(w => w.id === h.toWarehouseId) || { name: h.toWarehouseId };
              const dateStr = UI.dateTimeStr(h.createdAt);
              const items = h.items || [];
              const totalVal = items.reduce((sum, item) => {
                 const p = this._products.find(x => x.id === item.productId) || {};
                 const cNoVat = item.costNoVat || p.costNoVat || 0;
                 const disc = item.discount || 0;
                 return sum + (Number(item.qty) * Math.max(0, cNoVat - disc) * (1 + (CONFIG.VAT_RATE || 0.07)));
              }, 0);
              const totalQty = items.reduce((a, b) => a + Number(b.qty), 0);

              return `
                <tr class="animate-in" style="animation-delay: ${idx * 0.03}s; border-bottom:1px solid var(--border-light)">
                  <td style="font-size:0.8rem">
                    <div class="fw-bold">${dateStr.split(' ')[0]}</div>
                    <div style="color:var(--text-muted)">${dateStr.split(' ')[1]} น.</div>
                  </td>
                  <td>
                    <div class="fw-bold" style="color:var(--primary)">${h.docNo || h.poNo || 'ไม่มีเลขอ้างอิง'}</div>
                    <div style="display:flex;align-items:center;gap:8px">
                      ${(() => {
                        const u = this._users.find(ux => ux.username === h.username);
                        return UI.avatar(u?.avatar, h.username, 24);
                      })()}
                      <div style="font-size:0.7rem;color:var(--text-muted)">โดย: ${h.username}</div>
                    </div>
                  </td>
                  <td style="font-size:0.85rem">
                    <div style="display:flex;align-items:center;gap:6px">
                      ${UI.avatar(wh.avatar, wh.name, 24, 'warehouse')}
                      <span>${wh.name}</span>
                    </div>
                  </td>
                  <td style="font-size:0.85rem">
                    <div class="fw-bold">
                      ${(() => {
                        if (h.supplier) return h.supplier;
                        if (h.supplierId) {
                          const sup = this._suppliers.find(s => s.id === h.supplierId);
                          return sup ? sup.name : h.supplierId;
                        }
                        return 'ไม่ระบุ';
                      })()}
                    </div>
                    ${h.note ? `<div class="text-muted" style="font-size:0.75rem">${h.note}</div>` : ''}
                  </td>
                  <td class="td-right">
                     <div class="fw-bold" style="color:var(--primary)">${UI.currency(totalQty, 0)}</div>
                     <div class="text-muted" style="font-size:0.7rem">${items.length} ชนิด</div>
                  </td>
                  <td class="td-right">
                    <div class="fw-bold" style="color:var(--success)">฿${UI.currency(totalVal, 2)}</div>
                  </td>
                  <td class="td-center">
                    <button class="btn btn-secondary btn-xs" onclick="PAGES['receive-history'].viewDetail(${idx})">
                      <span class="material-icons">visibility</span> รายละเอียด
                    </button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  },

  // รอให้พิมพ์เสร็จก่อนค่อยเรียกข้อมูล
  searchSoon() {
    clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => this.fetchAndRender(), 350);
  },

  applyFilters(e) {
    clearTimeout(this._searchTimer);
    if (e) e.preventDefault();
    this.fetchAndRender();
  },

  viewBillSummary() {
    if (!this._history || this._history.length === 0) {
      return UI.toast('ไม่มีข้อมูลบิลสำหรับแสดง', 'warning');
    }

    let totalValue = 0;
    const rowsHtml = this._history.map((h, idx) => {
      const wh = this._warehouses.find(w => w.id === h.toWarehouseId) || { name: h.toWarehouseId };
      const dateStr = UI.dateTimeStr(h.createdAt);
      const items = h.items || [];
      const billVal = items.reduce((sum, item) => {
          const p = this._products.find(x => x.id === item.productId) || {};
          const cNoVat = item.costNoVat || p.costNoVat || 0;
          const disc = item.discount || 0;
          return sum + (Number(item.qty) * Math.max(0, cNoVat - disc) * (1 + (CONFIG.VAT_RATE || 0.07)));
      }, 0);
      totalValue += billVal;
      let supName = 'ไม่ระบุ';
      if (h.supplier) supName = h.supplier;
      else if (h.supplierId) {
        const sup = this._suppliers.find(s => s.id === h.supplierId);
        supName = sup ? sup.name : h.supplierId;
      }
      return `
      <tr onpointerenter="this.style.background='var(--bg-hover)'" onpointerleave="this.style.background='transparent'" style="cursor:pointer" onclick="PAGES['receive-history'].viewDetail(${idx})">
        <td class="text-muted">${idx + 1}</td>
        <td style="font-size:0.85rem">${dateStr}</td>
        <td class="fw-bold" style="color:var(--primary)">${h.docNo || h.poNo || '-'}</td>
        <td style="font-size:0.85rem">${wh.name}</td>
        <td style="font-size:0.85rem">${supName}</td>
        <td class="td-right fw-bold" style="color:var(--success)">฿${UI.currency(billVal, 2)}</td>
      </tr>
      `;
    }).join('');

    const html = `
      <div style="margin-bottom:16px; display:flex; gap:16px; flex-wrap:wrap">
         <div class="badge badge-blue" style="font-size:1rem; padding:8px 16px;"><span class="material-icons" style="font-size:18px;margin-right:6px">receipt_long</span> รวมบิล: ${this._history.length} ใบ</div>
      </div>
      <div class="table-wrap" style="max-height:500px; overflow-y:auto; border:1px solid var(--border); border-radius:8px">
        <table class="table" style="margin:0">
          <thead style="position:sticky;top:0;z-index:10;background:var(--bg-card)">
            <tr>
              <th>ลำดับ</th>
              <th>วันที่/เวลา</th>
              <th>เลขที่บิล / PO</th>
              <th>คลังที่รับ</th>
              <th>ผู้จำหน่าย (Supplier)</th>
              <th class="td-right">ยอดรวม (EST)</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot style="position:sticky;bottom:0;background:var(--bg-card);border-top:2px solid var(--border)">
            <tr>
              <td colspan="5" class="td-right fw-bold">รวมมูลค่าทั้งหมด</td>
              <td class="td-right fw-bold" style="color:var(--primary)">฿${UI.currency(totalValue, 2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div class="text-muted" style="font-size:0.8rem; margin-top:8px">💡 คลิกที่แถวเพื่อดูรายละเอียดของบิลนั้นๆ</div>
    `;

    openModal('สรุปรายการบิลทั้งหมด', html, `<button class="btn btn-secondary" onclick="closeModal()">ปิดหน้าต่าง</button>`, '900px');
  },

  viewAggregateSummary() {
    if (!this._history || this._history.length === 0) {
      return UI.toast('ไม่มีข้อมูลสำหรับสรุป', 'warning');
    }

    const summary = {};
    let totalQty = 0;
    let totalValue = 0;

    this._history.forEach(h => {
      (h.items || []).forEach(it => {
        if (!summary[it.productId]) {
          const p = this._products.find(x => x.id === it.productId) || {};
          summary[it.productId] = {
            id: p.id || it.productId,
            code: p.code || '-',
            name: p.name || it.productId,
            category: p.category || '-',
            unit: p.unit || it.unit || '',
            qty: 0,
            totalValue: 0
          };
        }
        const p = this._products.find(x => x.id === it.productId) || {};
        const cNoVat = it.costNoVat || p.costNoVat || 0;
        const disc = it.discount || 0;
        const val = Number(it.qty) * Math.max(0, cNoVat - disc) * (1 + (CONFIG.VAT_RATE || 0.07));
        
        summary[it.productId].qty += Number(it.qty);
        summary[it.productId].totalValue += val;
        
        totalQty += Number(it.qty);
        totalValue += val;
      });
    });

    const sortedList = Object.values(summary).sort((a, b) => b.qty - a.qty);

    const html = `
      <div style="margin-bottom:16px; display:flex; gap:16px; flex-wrap:wrap">
         <div class="badge badge-blue" style="font-size:1rem; padding:8px 16px;"><span class="material-icons" style="font-size:18px;margin-right:6px">receipt_long</span> รวมบิล: ${this._history.length} ใบ</div>
         <div class="badge badge-green" style="font-size:1rem; padding:8px 16px;"><span class="material-icons" style="font-size:18px;margin-right:6px">inventory_2</span> รวมสินค้า: ${UI.currency(totalQty, 0)} ชิ้น</div>
         <div class="badge badge-purple" style="font-size:1rem; padding:8px 16px;"><span class="material-icons" style="font-size:18px;margin-right:6px">payments</span> มูลค่ารวม: ฿${UI.currency(totalValue, 2)}</div>
      </div>
      <div class="table-wrap" style="max-height:500px; overflow-y:auto; border:1px solid var(--border); border-radius:8px">
        <table class="table" style="margin:0">
          <thead style="position:sticky;top:0;z-index:10;background:var(--bg-card)">
            <tr>
              <th>รหัสสินค้า</th>
              <th>ชื่อสินค้า</th>
              <th>หมวดหมู่</th>
              <th class="td-right">จำนวนรับเข้าทั้งหมด</th>
              <th class="td-right">มูลค่ารวมโดยประมาณ</th>
            </tr>
          </thead>
          <tbody>
            ${sortedList.map(item => `
              <tr onpointerenter="this.style.background='var(--bg-hover)'" onpointerleave="this.style.background='transparent'">
                <td style="font-family:monospace; font-weight:bold; color:var(--text-secondary)">${item.code}</td>
                <td class="fw-bold">${item.name}</td>
                <td><span class="badge badge-gray" style="font-size:0.75rem">${item.category}</span></td>
                <td class="td-right fw-bold" style="color:var(--primary); font-size:1.05rem">${UI.currency(item.qty, 0)} <span style="font-size:0.8rem;color:var(--text-muted)">${item.unit}</span></td>
                <td class="td-right fw-bold" style="color:var(--success)">฿${UI.currency(item.totalValue, 2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    openModal('สรุปยอดสินค้ารับเข้าทั้งหมด (รวมจากบิลที่ค้นหา)', html, `<button class="btn btn-secondary" onclick="closeModal()">ปิดหน้าต่าง</button>`, '900px');
  },

  async viewDetail(indexOrId) {
    if (typeof indexOrId === 'number' && this._history[indexOrId]) {
      this._renderDetail(this._history[indexOrId]);
      return;
    }
    UI.loading(true);
    try {
      const res = await API._call('getReceiveHistoryDetail', { id: indexOrId });
      if (res.record) this._renderDetail(res.record);
      else throw new Error('ไม่พบข้อมูล');
    } catch(e) {
      UI.toast(e.message, 'error');
    } finally {
      UI.loading(false);
    }
  },

  async migrateCosts() {
    if (!confirm('ยืนยันการดึงราคาทุนปัจจุบันจากข้อมูลสินค้า เพื่ออัปเดตรายการประวัติการรับสินค้าเก่าที่ราคาเป็น 0 (ที่ยังไม่ได้ถูกบันทึกราคาไว้) หรือไม่?')) return;
    try {
      UI.loading(true);
      const res = await API._call('migrateOldCosts');
      UI.toast(`ดึงข้อมูลและอัปเดตราคาบิลเก่าสำเร็จ ${res.updated} รายการ ✅`, 'success');
      this.fetchAndRender();
    } catch(e) {
      UI.toast('เกิดข้อผิดพลาด: ' + e.message, 'error');
    } finally {
      UI.loading(false);
    }
  },

  async checkMismatches() {
    UI.loading(true);
    try {
      const [rh, cs, es] = await Promise.all([
        API._call('getReceiveHistory', {}),
        API.getCentralStock(),
        API.getAllEmployeeStocks()
      ]);
      const history = rh.history || [];
      const central = cs.stock || [];
      const empWh = es.warehouses || [];

      const summary = {};
      history.forEach(h => {
        (h.items || []).forEach(it => {
          if (!summary[it.productId]) summary[it.productId] = { id: it.productId, received: 0, current: 0, rVal:0, cVal:0 };
          summary[it.productId].received += Number(it.qty) || 0;
          const p = this._products.find(x => x.id === it.productId) || {};
          summary[it.productId].rVal += (Number(it.qty) || 0) * Math.max(0, (it.costNoVat || p.costNoVat || 0) - (it.discount || 0)) * (1 + (CONFIG.VAT_RATE || 0.07));
        });
      });

      central.forEach(s => {
        if (!summary[s.productId]) summary[s.productId] = { id: s.productId, received: 0, current: 0, rVal:0, cVal:0 };
        summary[s.productId].current += Number(s.qty) || 0;
      });

      empWh.forEach(wh => {
        (wh.stock || []).forEach(s => {
          if (!summary[s.productId]) summary[s.productId] = { id: s.productId, received: 0, current: 0, rVal:0, cVal:0 };
          summary[s.productId].current += Number(s.qty) || 0;
        });
      });

      const diffs = [];
      Object.values(summary).forEach(s => {
        const p = this._products.find(x => x.id === s.id) || { name: s.id, code: s.id };
        s.cVal = s.current * (Number(p.costVat) || 0);
        s.diffQty = s.received - s.current;
        s.diffVal = s.rVal - s.cVal;
        s.name = p.name;
        s.code = p.code;
        if (s.diffQty !== 0 || Math.abs(s.diffVal) > 1) diffs.push(s);
      });

      diffs.sort((a, b) => b.diffQty - a.diffQty);

      let html = '<div style="max-height:600px;overflow-y:auto;border:1px solid var(--border);border-radius:8px;"><table class="table" style="margin:0"><thead><tr style="position:sticky;top:0;background:var(--bg-card);z-index:10"><th>สินค้า</th><th class="td-right">รับเข้า(ยอดสะสม)</th><th class="td-right">เหลือปัจจุบัน(รวมพนักงาน)</th><th class="td-right">ส่วนต่าง(จำนวน)</th><th class="td-right">ส่วนต่าง(มูลค่า)</th></tr></thead><tbody>';
      diffs.forEach(d => {
        html += `<tr>
          <td>${d.name}<br><small class="text-muted" style="font-family:monospace">${d.code}</small></td>
          <td class="td-right fw-bold" style="color:var(--primary)">${UI.currency(d.received, 0)}</td>
          <td class="td-right fw-bold" style="color:var(--text-secondary)">${UI.currency(d.current, 0)}</td>
          <td class="td-right fw-bold" style="color:${d.diffQty > 0 ? 'var(--danger)' : (d.diffQty < 0 ? 'var(--warning)' : 'var(--success)')}">${UI.currency(d.diffQty, 0)}</td>
          <td class="td-right fw-bold" style="color:${d.diffVal > 0 ? 'var(--danger)' : 'var(--success)'}">${UI.currency(d.diffVal, 2)}</td>
        </tr>`;
      });
      html += '</tbody></table></div><div class="text-muted" style="font-size:0.85rem;margin-top:16px;background:var(--bg-card2);padding:12px;border-radius:8px"><b>ความหมายของส่วนต่าง:</b><br>🔸 <b>ส่วนต่างจำนวน (บวก):</b> สินค้าหายไปจากคลัง (ถูกคิดเงินขายออก, พนักงานคีย์ปรับลดยอดทิ้ง, นำไปประกอบเป็นสินค้าจัดเซ็ต)<br>🔸 <b>ส่วนต่างจำนวน (ลบ):</b> สินค้างอกเพิ่มมาโดยไม่ได้ผ่านการรับเข้า (เช่น พนักงานแอดสต็อกให้เองด้วยปุ่มแก้ไข หรือยกเลิกบิลขาย)<br>🔸 <b>ส่วนต่างมูลค่า:</b> ราคาทุนที่รับเข้าในอดีต (หรือได้ส่วนลด) ไม่ตรงกับราคาต้นทุนปัจจุบันเป๊ะๆ, หรือเป็นสินค้าที่ถูกลบออกจากระบบแล้ว</div>';
      
      openModal('วิเคราะห์ส่วนต่าง (ประวัติรับเข้า vs สต็อกคงเหลือปัจจุบัน)', html, '<button class="btn btn-secondary" onclick="closeModal()">ปิดหน้าต่าง</button>', '900px');
    } catch(e) {
      UI.toast(e.message, 'error');
    } finally {
      UI.loading(false);
    }
  },

  _renderDetail(record) {
    const items = record.items || [];
    const wh = this._warehouses.find(w => w.id === record.toWarehouseId) || {};

    let html = `
      <div style="display:flex; flex-wrap:wrap; gap:6px 20px; padding:10px 14px; background:var(--bg-app); border-radius:8px; margin-bottom:14px; font-size:0.82rem; border:1px solid var(--border-light)">
        <div><span class="text-muted">PO/เลขที่:</span> <b style="color:var(--primary)">${record.docNo || record.poNo || '-'}</b></div>
        <div><span class="text-muted">Tax Invoice:</span> <b>${record.taxInvoiceNo || '-'}</b></div>
        <div><span class="text-muted">คลัง:</span> <b>${wh.name || record.toWarehouseId || '-'}</b></div>
        <div><span class="text-muted">Supplier:</span> <b>${(() => {
          if (record.supplier) return record.supplier;
          if (record.supplierId) { const sup = this._suppliers?.find(s => s.id === record.supplierId); return sup ? sup.name : record.supplierId; }
          return '-';
        })()}</b></div>
        <div><span class="text-muted">วันที่:</span> <b>${UI.dateTimeStr(record.createdAt)}</b></div>
        <div><span class="text-muted">โดย:</span> <b>${record.username}</b></div>
        ${record.note ? `<div style="width:100%"><span class="text-muted">หมายเหตุ:</span> ${record.note}</div>` : ''}
      </div>
      <div class="table-wrap" style="max-height:400px;overflow-y:auto">
        <table class="table table-sm">
          <thead>
            <tr>
              <th width="40">รูป</th>
              <th>สินค้า</th>
              <th width="80" class="td-right">จำนวน</th>
              <th width="110" class="td-right">ทุน(ไม่รวมVat)</th>
              <th width="90" class="td-right">ส่วนลด/ชิ้น</th>
              <th width="110" class="td-right">รวมเงิน</th>
              <th width="100" class="td-center">วันหมดอายุ</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(it => {
              const p = this._products.find(x => x.id === it.productId) || {};
              const costNoVat = it.costNoVat || p.costNoVat || 0;
              const discount = it.discount || 0;
              const totalItem = it.qty * Math.max(0, costNoVat - discount);
              return `
                <tr>
                  <td>
                    ${UI.image(p.imageUrl, '', 'width:34px;height:34px;border-radius:4px;object-fit:contain;background:#fff;border:1px solid #eee')}
                  </td>
                  <td>
                    <div class="td-bold" style="font-size:0.85rem">${p.name || it.productId}</div>
                    <div style="font-size:0.7rem;color:var(--text-muted);font-weight:normal;margin-top:2px;">
                      <span style="color:var(--primary);font-weight:bold">${p.category || '-'}</span> | รหัส: ${p.code || '-'}
                    </div>
                  </td>
                  <td class="td-right"><b>${UI.currency(it.qty, 0)}</b> ${p.unit || ''}</td>
                  <td class="td-right">${UI.currency(costNoVat, 2)}</td>
                  <td class="td-right" style="color:var(--danger)">${discount > 0 ? '-' + UI.currency(discount, 2) : '-'}</td>
                  <td class="td-right fw-bold" style="color:var(--primary)">฿${UI.currency(totalItem, 2)}</td>
                  <td class="td-center">
                    <span class="badge" style="background:#f1f3f4;color:#5f6368;font-size:0.7rem">${UI.dateStr(it.expiryDate) || '-'}</span>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    openModal('รายละเอียดการรับสินค้า', html, `
      ${AUTH.isAdmin() ? `<button class="btn btn-warning" onclick="PAGES['receive-history'].openEdit('${record.groupKey || record.docNo || record.id}')"><span class="material-icons">edit</span> แก้ไขข้อมูล</button>` : ''}
      <button class="btn btn-secondary" onclick="closeModal()">ปิด</button>
    `, '1200px');
  },

  openEdit(id) {
    const record = this._history.find(h => String(h.groupKey) === String(id) || String(h.docNo) === String(id) || String(h.id) === String(id));
    if (!record) return;
    this._editingRecord = JSON.parse(JSON.stringify(record));
    this._renderEditModal();
  },

  _renderEditModal() {
    const record = this._editingRecord;
    const wh = this._warehouses.find(w => w.id === record.toWarehouseId) || {};
    
    // Header Inputs
    let html = `
      <div style="background:var(--bg-app); padding:16px; border-radius:8px; margin-bottom:16px;">
        <div class="grid-2 mb-16">
          <div class="form-group">
            <label>วันที่รับสินค้า</label>
            <input type="text" value="${UI.dateTimeStr(record.createdAt)}" disabled class="input" style="background:#f1f3f4" />
            <input type="hidden" id="rh-edit-createdAt" value="${record.createdAt}" />
            <input type="hidden" id="rh-edit-originalKey" value="${record.groupKey || record.docNo || (record.createdAt + '_' + record.username)}" />
            <input type="hidden" id="rh-edit-warehouseId" value="${record.toWarehouseId}" />
          </div>
          <div class="form-group">
            <label>คลังสินค้า</label>
            <input type="text" value="${wh.name || record.toWarehouseId}" disabled class="input" style="background:#f1f3f4" />
          </div>
        </div>
        <div class="grid-2 mb-16">
          <div class="form-group">
            <label>ใบสั่งซื้อเลขที่ [P/O No.]</label>
            <input type="text" id="rh-edit-poNo" value="${record.poNo || ''}" class="input" />
          </div>
          <div class="form-group">
            <label>ใบกำกับภาษีเลขที่</label>
            <input type="text" id="rh-edit-taxInvoiceNo" value="${record.taxInvoiceNo || ''}" class="input" />
          </div>
        </div>
        <div class="grid-2 mb-16">
          <div class="form-group">
            <label>ผู้จำหน่าย (Supplier)</label>
            <select id="rh-edit-supplier" class="input">
              <option value="">-- ไม่ระบุ --</option>
              ${this._suppliers.map(s => `<option value="${s.id}" ${record.supplierId === s.id ? 'selected' : ''}>${s.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>หมายเหตุ</label>
            <input type="text" id="rh-edit-note" value="${record.note || ''}" class="input" />
          </div>
        </div>
      </div>
      
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3 style="margin:0;font-size:1.1rem;color:var(--primary)">รายการสินค้า</h3>
        <button class="btn btn-primary btn-sm" onclick="PAGES['receive-history'].openEditProductPicker()">
          <span class="material-icons">add</span> เพิ่มสินค้า
        </button>
      </div>

      <div class="table-wrap" style="flex:1;min-height:300px;overflow-y:auto;border:1px solid var(--border);border-radius:8px">
        <table class="table table-sm" style="margin:0">
          <thead style="position:sticky;top:0;z-index:10;background:var(--bg-card)">
            <tr>
              <th width="40">รูป</th>
              <th>สินค้า</th>
              <th width="120" class="td-right">จำนวน</th>
              <th width="110" class="td-right">ราคาทุน(ไม่รวมVat)</th>
              <th width="90" class="td-right">ส่วนลด/ชิ้น</th>
              <th width="110" class="td-right">รวมเงิน</th>
              <th width="140" class="td-center">วันหมดอายุ</th>
              <th width="60" class="td-center">ลบ</th>
            </tr>
          </thead>
          <tbody id="rh-edit-items-tbody">
            ${this._renderEditItems()}
          </tbody>
        </table>
      </div>
      <div id="rh-edit-summary" style="margin-top:16px;text-align:right;font-size:1.1rem;font-weight:bold;color:var(--primary)">
        ${this._renderEditSummary()}
      </div>
    `;

    openModal('แก้ไขประวัติการรับสินค้า (Edit Receive)', html, `
      <button class="btn btn-secondary" onclick="PAGES['receive-history'].viewDetail('${record.groupKey || record.docNo || record.id}')">ยกเลิก</button>
      <button class="btn btn-primary" onclick="PAGES['receive-history'].saveEdit()">บันทึกการเปลี่ยนแปลง</button>
    `, '1200px');
  },

  _renderEditItems() {
    const items = this._editingRecord.items || [];
    if (!items.length) {
      return `<tr><td colspan="5" class="td-center text-muted" style="padding:24px">ไม่มีรายการสินค้า</td></tr>`;
    }
    return items.map((it, idx) => {
      const p = this._products.find(x => x.id === it.productId) || {};
      const costNoVat = it.costNoVat || p.costNoVat || 0;
      const discount = it.discount || 0;
      const totalItem = it.qty * Math.max(0, costNoVat - discount);
      return `
        <tr>
          <td>
            ${UI.image(p.imageUrl, '', 'width:34px;height:34px;border-radius:4px;object-fit:contain;background:#fff;border:1px solid #eee')}
          </td>
          <td>
            <div class="td-bold" style="font-size:0.85rem">${p.name || it.productId}</div>
            <div style="font-size:0.7rem;color:var(--text-muted);font-weight:normal;margin-top:2px;">
              <span style="color:var(--primary);font-weight:bold">${p.category || '-'}</span> | รหัส: ${p.code || '-'}
            </div>
          </td>
          <td class="td-right">
            <div style="display:flex;align-items:center;justify-content:flex-end;gap:4px">
              <input type="number" min="0" value="${it.qty}" style="width:70px;height:30px;padding:4px;text-align:center;border:1px solid var(--border);border-radius:4px" onchange="PAGES['receive-history'].updateEditItem(${idx}, 'qty', this.value)" />
              <span>${p.unit || ''}</span>
            </div>
          </td>
          <td class="td-right">
            <input type="number" min="0" step="0.01" value="${costNoVat}" disabled style="width:80px;height:30px;padding:4px;text-align:right;border:1px solid var(--border);border-radius:4px;background:#f5f5f5;cursor:not-allowed" onchange="PAGES['receive-history'].updateEditItem(${idx}, 'costNoVat', this.value)" />
          </td>
          <td class="td-right">
            <input type="number" min="0" step="0.01" value="${discount}" style="width:70px;height:30px;padding:4px;text-align:right;border:1px solid var(--border);border-radius:4px" onchange="PAGES['receive-history'].updateEditItem(${idx}, 'discount', this.value)" />
          </td>
          <td class="td-right fw-bold" id="rh-edit-tot-${idx}" style="font-size:0.95rem">฿${UI.currency(totalItem, 2)}</td>
          <td class="td-center">
            <input type="date" value="${UI.isoDate(it.expiryDate)}" style="width:125px;height:30px;padding:4px;font-size:0.8rem;border:1px solid var(--border);border-radius:4px" onchange="PAGES['receive-history'].updateEditItem(${idx}, 'expiryDate', this.value)" />
          </td>
          <td class="td-center">
            <button type="button" class="btn btn-danger btn-icon" style="width:26px;height:26px;padding:0;min-width:auto" onclick="PAGES['receive-history'].removeEditItem(${idx})"><span class="material-icons" style="font-size:14px">close</span></button>
          </td>
        </tr>
      `;
    }).join('');
  },

  updateEditItem(idx, field, val) {
    const item = this._editingRecord.items[idx];
    if (!item) return;

    item[field] = (field === 'costNoVat' || field === 'discount' || field === 'qty') ? Number(val) : val;

    if (field === 'qty' || field === 'costNoVat' || field === 'discount') {
      const p = this._products.find(x => x.id === item.productId) || {};
      const costNoVat = item.costNoVat || p.costNoVat || 0;
      const discount = item.discount || 0;
      const totalItem = (item.qty || 0) * Math.max(0, costNoVat - discount);
      
      const totEl = document.getElementById(`rh-edit-tot-${idx}`);
      if (totEl) totEl.textContent = '฿' + UI.currency(totalItem, 2);
      
      const summaryEl = document.getElementById('rh-edit-summary');
      if (summaryEl) summaryEl.innerHTML = this._renderEditSummary();
    }
  },

  removeEditItem(idx) {
    this._editingRecord.items.splice(idx, 1);
    document.getElementById('rh-edit-items-tbody').innerHTML = this._renderEditItems();
    const summaryEl = document.getElementById('rh-edit-summary');
    if (summaryEl) summaryEl.innerHTML = this._renderEditSummary();
  },

  openEditProductPicker() {
    const html = `
      <div class="mb-16">
        <div class="search-bar">
          <span class="search-icon"><span class="material-icons">search</span></span>
          <input type="text" id="rh-picker-search" placeholder="พิมพ์ชื่อ, รหัส เพื่อค้นหาสินค้า..." oninput="PAGES['receive-history'].filterEditPicker(this.value)" />
        </div>
      </div>
      <div class="product-picker-grid" id="rh-picker-grid" style="position:relative">
        ${this._products.map(p => `
          <div class="picker-item" onclick="PAGES['receive-history'].addEditItem('${p.id}')">
            ${UI.image(p.imageUrl, 'p-img')}
            <div class="p-info">
              <div class="p-code">${p.code}</div>
              <div class="p-name">${p.name}</div>
              <div class="p-cat">${p.category || '-'}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    
    const div = document.createElement('div');
    div.id = 'rh-edit-picker-overlay';
    div.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px);';
    div.innerHTML = `
      <div style="background:var(--bg-card);border-radius:12px;width:900px;max-width:95%;max-height:90vh;display:flex;flex-direction:column;box-shadow:var(--shadow-lg);overflow:hidden">
        <div style="padding:16px 20px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center">
          <h3 style="margin:0">เลือกสินค้าเพิ่ม</h3>
          <button class="btn btn-icon" onclick="document.getElementById('rh-edit-picker-overlay').remove()"><span class="material-icons">close</span></button>
        </div>
        <div style="padding:20px;overflow-y:auto;flex:1">
          ${html}
        </div>
      </div>
    `;
    document.body.appendChild(div);
    setTimeout(() => document.getElementById('rh-picker-search')?.focus(), 100);
  },

  filterEditPicker(q) {
    q = q.toLowerCase();
    const grid = document.getElementById('rh-picker-grid');
    grid.innerHTML = this._products.filter(p =>
      String(p.name || '').toLowerCase().includes(q) ||
      String(p.code || '').toLowerCase().includes(q) ||
      String(p.category || '').toLowerCase().includes(q)
    ).map(p => `
      <div class="picker-item" onclick="PAGES['receive-history'].addEditItem('${p.id}')">
        ${UI.image(p.imageUrl, 'p-img')}
        <div class="p-info">
          <div class="p-code">${p.code}</div>
          <div class="p-name">${p.name}</div>
          <div class="p-cat">${p.category || '-'}</div>
        </div>
      </div>
    `).join('');
  },

  addEditItem(productId) {
    const p = this._products.find(x => x.id === productId);
    if (!p) return;
    this._editingRecord.items.push({
      productId: p.id,
      qty: 1,
      unit: p.unit || 'หน่วย',
      expiryDate: ''
    });
    document.getElementById('rh-edit-items-tbody').innerHTML = this._renderEditItems();
    const summaryEl = document.getElementById('rh-edit-summary');
    if (summaryEl) summaryEl.innerHTML = this._renderEditSummary();
    document.getElementById('rh-edit-picker-overlay').remove();
  },

  _renderEditSummary() {
    const items = this._editingRecord?.items || [];
    const totalVal = items.reduce((sum, item) => {
      const p = this._products.find(x => x.id === item.productId) || {};
      const costNoVat = item.costNoVat || p.costNoVat || 0;
      const discount = item.discount || 0;
      const netCostNoVat = Math.max(0, costNoVat - discount);
      const costVat = netCostNoVat * (1 + (CONFIG.VAT_RATE || 0.07));
      return sum + (Number(item.qty) * costVat);
    }, 0);
    return `ยอดเงินรวมแบบรวมภาษี: ฿${UI.currency(totalVal, 2)}`;
  },

  async saveEdit() {
    const originalKey = document.getElementById('rh-edit-originalKey').value;
    const poNo = document.getElementById('rh-edit-poNo').value.trim();
    const taxInvoiceNo = document.getElementById('rh-edit-taxInvoiceNo').value.trim();
    const note = document.getElementById('rh-edit-note').value.trim();
    const supplierId = document.getElementById('rh-edit-supplier').value;
    const createdAt = document.getElementById('rh-edit-createdAt').value;
    const warehouseId = document.getElementById('rh-edit-warehouseId').value;
    
    let supplierName = '';
    if (supplierId) {
      const sup = this._suppliers.find(s => s.id === supplierId);
      supplierName = sup ? sup.name : '';
    }

    const items = this._editingRecord.items.filter(it => Number(it.qty) > 0).map(it => {
      // Ensure we calculate and pass the correct costVat if costNoVat or discount was edited
      if (it.costNoVat !== undefined || it.discount !== undefined) {
         const costNoVat = it.costNoVat !== undefined ? it.costNoVat : 0;
         const discount = it.discount || 0;
         it.costVat = Math.max(0, costNoVat - discount) * (1 + (CONFIG.VAT_RATE || 0.07));
      }
      return it;
    });
    if (items.length === 0) {
      return UI.toast('ไม่สามารถบันทึกบิลที่ไม่มีสินค้าได้ (หากต้องการลบ ให้ใช้การปรับสต๊อก)', 'warning');
    }

    const newRecord = {
      poNo, taxInvoiceNo, note, supplierId, supplier: supplierName,
      createdAt, toWarehouseId: warehouseId, items
    };

    UI.loading(true);
    try {
      await API.updateReceiveHistory({ originalKey, newRecord });
      UI.toast('บันทึกการแก้ไขเรียบร้อยแล้ว', 'success');
      closeModal();
      this.fetchAndRender(); // refresh table
    } catch(e) {
      UI.toast(e.message, 'error');
    } finally {
      UI.loading(false);
    }
  }
};
