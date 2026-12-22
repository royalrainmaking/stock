// ============================================================
// pages/logs.js – System transaction log viewer
// ============================================================

PAGES['logs'] = {
  _logs: [],
  _total: 0,
  _page: 1,
  _users: [],
  // [ค่า action ในระบบ (คั่นด้วย ,), ชื่อที่แสดง]
  _types: [
    ['login', 'เข้าสู่ระบบ'],
    ['receive,updateReceive', 'รับสินค้า'],
    ['transfer_req,transfer_confirm,transfer_reject', 'เบิกสินค้า'],
    ['order,reviewOrder', 'คำสั่งซื้อ'],
    ['movement', 'ย้ายคลัง'],
    ['consign,cancel_consign', 'ฝากสินค้า'],
    ['billing,voidBilling,updateBillingDate', 'คิดเงิน / ยกเลิกบิล'],
    ['issueTaxInvoice,cancelTaxInvoice', 'ใบกำกับภาษี'],
    ['adjust,adjust_batch,adjust_emp,stock_add,stock_remove,applyStockCheck,stock_check,rebuild_central', 'เช็ค / ปรับยอดสต็อก'],
    ['returnFromShop,swapShopStock,createShop,updateShop,deleteShop', 'ร้านค้า'],
    ['createProduct,updateProduct,deleteProduct,deleteProducts,saveProductOrder,createSet,updateSet,deleteSet,create_set,update_set,delete_set', 'สินค้า / เซ็ต'],
    ['createUser,updateUser,deleteUser,changePassword,createWarehouse,updateWarehouse,deleteWarehouse', 'ผู้ใช้ / คลัง'],
    ['backup,restore', 'สำรอง / กู้คืนข้อมูล'],
  ],

  async render() {
    const el = document.getElementById('page-logs');
    el.innerHTML = `
      <div class="page-header">
        <div class="page-title-wrap">
          <div class="page-title-icon" style="background:#FCE8E6;color:var(--c-admin)">
            <span class="material-icons">history</span>
          </div>
          <div>
            <h2 class="page-title">บันทึกระบบ (Log)</h2>
            <p class="page-subtitle">ตรวจสอบการทำรายการทั้งหมด – user / วันที่ / เวลา / การกระทำ</p>
          </div>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary btn-sm" onclick="PAGES.logs.exportCSV()">
            <span class="material-icons">file_download</span> ส่งออก CSV
          </button>
        </div>
      </div>

      <div class="filter-card">
        <form onsubmit="PAGES.logs.load(1); event.preventDefault()">
          <div class="form-group" style="width:150px">
            <label>จากวันที่</label>
            <input type="date" id="log-start" value="${getDateStr(-7)}" />
          </div>
          <div class="form-group" style="width:150px">
            <label>ถึงวันที่</label>
            <input type="date" id="log-end" value="${UI.todayISO()}" />
          </div>
          <div class="form-group" style="width:180px">
            <label>ผู้ใช้</label>
            <select id="log-user"><option value="">-- ทุกผู้ใช้ --</option></select>
          </div>
          <div class="form-group" style="width:160px">
            <label>ประเภท</label>
            <select id="log-action">
              <option value="">-- ทุกประเภท --</option>
              ${this._types.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}
            </select>
          </div>
          <button type="submit" class="btn btn-primary" style="height:42px">
            <span class="material-icons">search</span> ค้นหา
          </button>
        </form>
      </div>

      <div class="card">
        <div id="log-table">${UI.skeletonTable(5, 8)}</div>
      </div>
    `;
    await this.loadUsers();
    await this.load(1);
  },

  async loadUsers() {
    try {
      const res = await API.getUsers();
      this._users = res.users || [];
      const sel = document.getElementById('log-user');
      if (sel) sel.innerHTML = '<option value="">-- ทุกผู้ใช้ --</option>' +
        this._users.map(u => `<option value="${u.username}">${u.displayName} (${u.username})</option>`).join('');
    } catch(e) {}
  },

  async load(page = 1) {
    this._page = page;
    const start = document.getElementById('log-start')?.value;
    const end = document.getElementById('log-end')?.value;
    const user = document.getElementById('log-user')?.value;
    const action = document.getElementById('log-action')?.value;
    try {
      document.getElementById('log-table').innerHTML = UI.spinner();
      const res = await API.getLogs(start, end, user, action, page);
      this._logs = res.logs || [];
      this._total = res.total || 0;
      this.renderTable();
    } catch(e) {
      document.getElementById('log-table').innerHTML = `<div class="alert alert-danger"><span class="material-icons" style="font-size:16px;vertical-align:middle;margin-right:4px">warning</span>${e.message}</div>`;
    }
  },

  renderTable() {
    if (!this._logs.length) {
      document.getElementById('log-table').innerHTML = UI.emptyState('history', 'ไม่พบข้อมูล Log', 'ลองเปลี่ยนช่วงเวลาหรือตัวกรอง');
      return;
    }

    const icon = (name) => `<span class="material-icons" style="font-size:16px;vertical-align:middle">${name}</span>`;
    const actionIcons = {
      login: icon('vpn_key'), logout: icon('logout'), receive: icon('move_to_inbox'), transfer: icon('swap_horiz'),
      consign: icon('undo'), billing: icon('payments'), adjust: icon('settings'), order: icon('shopping_cart'),
      create: icon('add'), update: icon('edit'), delete: icon('delete')
    };
    const actionColors = {
      login: 'badge-blue', receive: 'badge-green', transfer: 'badge-blue',
      consign: 'badge-yellow', billing: 'badge-green', adjust: 'badge-yellow',
      delete: 'badge-red', product: 'badge-blue', order: 'badge-accent'
    };

    const totalPages = Math.ceil(this._total / CONFIG.PAGE_SIZE);
    document.getElementById('log-table').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:8px">
        <span class="text-muted" style="font-size:0.82rem">พบ ${UI.currency(this._total, 0)} รายการ</span>
        <span class="text-muted" style="font-size:0.82rem">หน้า ${this._page} / ${totalPages || 1}</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>#</th><th>วันที่ / เวลา</th><th>ผู้ใช้</th><th>ประเภท</th><th>รายละเอียด</th>
          </tr></thead>
          <tbody>
            ${this._logs.map((log, i) => `
              <tr>
                <td class="text-muted">${(this._page - 1) * CONFIG.PAGE_SIZE + i + 1}</td>
                <td style="white-space:nowrap;font-size:0.82rem">${UI.dateTimeStr(log.ts)}</td>
                <td>
                  <div style="display:flex;align-items:center;gap:8px">
                    ${(() => {
                      const u = this._users.find(ux => ux.username === log.username);
                      return UI.avatar(u?.avatar, log.username, 24);
                    })()}
                    <div class="fw-bold" style="font-size:0.88rem">${log.username || '-'}</div>
                  </div>
                </td>
                <td>
                  <span class="badge ${actionColors[log.action] || 'badge-gray'}">
                    ${actionIcons[log.action] || '•'} ${log.action}
                  </span>
                </td>
                <td style="font-size:0.87rem;color:var(--text-secondary)">${log.detail || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${totalPages > 1 ? UI.paginator(this._page, totalPages, `PAGES.logs.load`) : ''}
    `;
  },

  async exportCSV() {
    if (!this._logs.length) return UI.toast('ไม่มีข้อมูล', 'warning');
    const val = id => document.getElementById(id)?.value;
    let all;
    try {
      UI.loading(true);
      all = (await API.getLogs(val('log-start'), val('log-end'), val('log-user'), val('log-action'), 1, true)).logs || [];
    } catch (e) { return UI.toast(e.message, 'error'); } finally { UI.loading(false); }
    const headers = ['วันที่/เวลา', 'ผู้ใช้', 'ประเภท', 'รายละเอียด'];
    const rows = all.map(l => [UI.dateTimeStr(l.ts), l.username, l.action, l.detail]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${(String(v)||'').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff'+csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `system_log_${UI.todayISO()}.csv`;
    link.click();
    UI.toast(`ส่งออก CSV ${UI.currency(all.length, 0)} รายการ ✅`, 'success');
  }
};
