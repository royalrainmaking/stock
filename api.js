// ============================================================
// api.js – All Google Apps Script API calls
// ============================================================

const API = {
  _call(action, params = {}) {
    const url = new URL(CONFIG.GAS_URL);
    url.searchParams.set('action', action);
    url.searchParams.set('token', AUTH.getToken());
    url.searchParams.set('_t', Date.now());
    Object.entries(params).forEach(([k, v]) => {
      if (k === 'action' || k === 'token' || k === '_t') return;
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, typeof v === 'object' ? JSON.stringify(v) : v);
    });
    return fetch(url.toString())
      .then(r => r.json())
      .then(data => this._handleData(data));
  },

  _post(action, body = {}) {
    const url = new URL(CONFIG.GAS_URL);
    url.searchParams.set('action', action);
    url.searchParams.set('token', AUTH.getToken());
    return fetch(url.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(body),
    }).then(r => r.json())
      .then(data => this._handleData(data));
  },

  _handleData(data) {
    if (data.error) {
      if (data.error.includes('Unauthorized')) {
        setTimeout(() => typeof logout === 'function' && logout(), 500);
      }
      throw new Error(data.error);
    }
    return data;
  },

  // ── Auth ──────────────────────────────
  login(username, password) {
    return this._call('login', { username, password });
  },
  changePassword(oldPw, newPw) {
    return this._post('changePassword', { oldPw, newPw });
  },
  getProfile() {
    return this._call('getProfile');
  },

  // ── Users ─────────────────────────────
  getUsers() { return this._call('getUsers'); },
  createUser(data) { return this._post('createUser', data); },
  updateUser(data) { return this._post('updateUser', data); },
  deleteUser(userId) { return this._post('deleteUser', { userId }); },

  // ── Products ──────────────────────────
  getProducts() { return this._call('getProducts'); },
  createProduct(data) { return this._post('createProduct', data); },
  updateProduct(data) { return this._post('updateProduct', data); },
  deleteProduct(productId) { return this._post('deleteProduct', { productId }); },
  deleteProducts(productIds) { return this._post('deleteProducts', { productIds }); },
  saveProductOrder(productIds) { return this._post('saveProductOrder', { productIds }); },

  // ── Sets ──────────────────────────────
  getSets() { return this._call('getSets'); },
  createSet(data) { return this._post('createSet', data); },
  updateSet(data) { return this._post('updateSet', data); },
  deleteSet(setId) { return this._post('deleteSet', { setId }); },

  // ── Warehouses ────────────────────────
  getWarehouses() { return this._call('getWarehouses'); },
  createWarehouse(data) { return this._post('createWarehouse', data); },
  updateWarehouse(data) { return this._post('updateWarehouse', data); },
  deleteWarehouse(warehouseId) { return this._post('deleteWarehouse', { warehouseId }); },

  // ── Stock Operations ──────────────────
  getCentralReport(startDate, endDate) { return this._call('getCentralReport', { startDate, endDate }); },
  getCentralStock(warehouseId) { return this._call('getCentralStock', { warehouseId }); },
  getEmployeeStock(employeeId) { return this._call('getEmployeeStock', { employeeId }); },
  getEmployeeFinance(employeeId, startDate, endDate) { return this._call('getEmployeeFinance', { employeeId, startDate, endDate }); },
  getAllEmployeeStocks(date) { return this._call('getAllEmployeeStocks', { date }); },
  getMovementHistory(params) { return this._call('getMovementHistory', params); },

  receiveGoods(data) {
    return this._post('receiveGoods', data);
  },
  updateReceiveHistory(data) {
    return this._post('updateReceiveHistory', data);
  },
  getMasterData() { return this._call('getMasterData'); },
  requestTransfer(data) { return this._post('requestTransfer', data); },
  getPickingTasks() { return this._call('getPickingTasks'); },
  confirmPicking(id, items) { return this._post('confirmPicking', { id, items }); },
  rejectPicking(id) { return this._call('rejectPicking', { id }); },
  deletePicking(id) { return this._call('deletePicking', { id }); },
  consignFromEmployee(data) { return this._post('consignFromEmployee', data); },
  cancelConsign(data) { return this._post('cancelConsign', data); },
  moveStock(data) { return this._post('moveStock', data); },
  adjustStock(data) { return this._post('adjustStock', data); },
  addStockItem(data) { return this._post('addStockItem', data); },
  removeStockItem(data) { return this._post('removeStockItem', data); },
  adjustEmployeeStockBatch(data) { return this._post('adjustEmployeeStockBatch', data); },
  adjustCentralStockBatch(data) { return this._post('adjustCentralStockBatch', data); },
  saveStockCheck(data) { return this._post('saveStockCheck', data); },
  getStockChecks(warehouseId, startDate, endDate) { return this._call('getStockChecks', { warehouseId, startDate, endDate }); },
  applyStockCheck(data) { return this._post('applyStockCheck', data); },
  orderRequest(data) { return this._post('orderRequest', data); },

  // ── Billing ───────────────────────────
  getBillingList(date) { return this._call('getBillingList', { date }); },
  getBillingHistory(startDate, endDate) { return this._call('getBillingHistory', { startDate, endDate }); },
  doBilling(data) { return this._post('doBilling', data); },
  getBillingDetail(billingId) { return this._call('getBillingDetail', { billingId }); },
  updateBillingDate(billingId, newDate) { return this._post('updateBillingDate', { billingId, newDate }); },
  voidBilling(billingId, reason) { return this._post('voidBilling', { billingId, reason }); },
  getTaxInvoices(startDate, endDate) { return this._call('getTaxInvoices', { startDate, endDate }); },
  getTaxInvoice(id) { return this._call('getTaxInvoice', { id }); },
  issueTaxInvoice(data) { return this._post('issueTaxInvoice', data); },
  cancelTaxInvoice(id, reason) { return this._post('cancelTaxInvoice', { id, reason }); },

  // ── Reports ───────────────────────────
  getDashboard(period, year, month, day) { return this._call('getDashboard', { period, year, month, day }); },
  getSalesReport(startDate, endDate, warehouseId) { return this._call('getSalesReport', { startDate, endDate, warehouseId }); },
  getLogs(startDate, endDate, userId, filterAction, page, all) { return this._call('getLogs', { startDate, endDate, userId, filterAction, page, ...(all ? { all: 1 } : {}) }); },
  getOrders(startDate, endDate) { return this._call('getOrders', { startDate, endDate }); },
  getOrderRequests() { return this._call('getOrders', { kind: 'request' }); },
  reviewOrder(data) { return this._post('reviewOrder', data); },
  // ── Shops ────────────────────────────
  getShops() { return this._call('getShops'); },
  createShop(data) { return this._post('createShop', data); },
  updateShop(data) { return this._post('updateShop', data); },
  deleteShop(shopId) { return this._post('deleteShop', { shopId }); },
  getShopStock(shopId) { return this._call('getShopStock', { shopId }); },
  getShopHistory(shopId) { return this._call('getShopHistory', { shopId }); },
  moveToShop(data) { return this._post('moveToShop', data); },
  swapShopStock(data) { return this._post('swapShopStock', data); },
  returnFromShop(data) { return this._post('returnFromShop', data); },

  // ── Suppliers ──────────────────────────
  getSuppliers() { return this._call('getSuppliers'); },
  createSupplier(data) { return this._post('createSupplier', data); },
  updateSupplier(data) { return this._post('updateSupplier', data); },
  deleteSupplier(id) { return this._post('deleteSupplier', { id }); },

  // ── Company Info ───────────────────────
  getCompanyInfo() { return this._call('getCompanyInfo'); },
  saveCompanyInfo(data) { return this._post('saveCompanyInfo', data); },

  // ── Database ───────────────────────────
  backupDatabase() { return this._post('backupDatabase'); },
  getBackupList() { return this._call('getBackupList'); },
  restoreDatabase(fileId) { return this._post('restoreDatabase', { fileId }); },
};

// ── Master Data Store ────────────────────────────────────────
// Fetches Products + Warehouses + Suppliers + Users in ONE request.
// Pages read from this instead of making individual API calls.
// Data is always fresh (no caching): call loadMasterData() each time a page needs it.
const MASTER_DATA = {
  products: [],
  sets: [],
  warehouses: [],
  suppliers: [],
  users: [],
  _loaded: false,

  async load() {
    const res = await API.getMasterData();
    this.products = res.products || [];
    this.sets = res.sets || [];
    this.warehouses = res.warehouses || [];
    this.suppliers = res.suppliers || [];
    this.users = res.users || [];
    this._loaded = true;
    return res;
  }
};

// ── Demo/local mode when GAS not configured ──────────────────
const DEMO_DATA = {
  users: [
    { id: 'U001', username: 'admin', displayName: 'ผู้ดูแลระบบ', role: ROLES.ADMIN, email: 'admin@test.com', active: true },
    { id: 'U002', username: 'stock01', displayName: 'สต็อก อรุณ', role: ROLES.STOCK, email: 'stock@test.com', active: true },
    { id: 'U003', username: 'cashier01', displayName: 'แคชเชียร์ สมศรี', role: ROLES.CASHIER, email: 'cash@test.com', active: true },
    { id: 'U004', username: 'emp01', displayName: 'นาย ก. ทดสอบ', role: ROLES.STOCK, email: 'emp@test.com', active: true, isEmployee: true },
    { id: 'U005', username: 'emp02', displayName: 'นางสาว ข. ทดสอบ', role: ROLES.STOCK, email: 'emp2@test.com', active: true, isEmployee: true },
  ],
  products: [
    { id: 'P001', code: 'P10400', name: '100ml DR-1 M&M', category: '100ml', unit: 'ขวด', unitsPerCase: 64, costNoVat: 270.00, costVat: 289.00, empNoVat: 297.60, empVat: 318.43, fridgeNoVat: 310.00, fridgeVat: 331.70, sellPrice: 350.00, imageUrl: '' },
    { id: 'P002', code: 'P11100', name: '150ml ผลไม้รวม', category: '150ml', unit: 'ขวด', unitsPerCase: 24, costNoVat: 260.00, costVat: 278.20, empNoVat: 297.43, empVat: 318.25, fridgeNoVat: 320.00, fridgeVat: 342.40, sellPrice: 380.00, imageUrl: '' },
    { id: 'P003', code: 'P11501', name: '150ml ดีไลท์ น้ำตาลน้อย', category: '150ml', unit: 'ขวด', unitsPerCase: 24, costNoVat: 260.00, costVat: 278.20, empNoVat: 295.00, empVat: 315.65, fridgeNoVat: 318.00, fridgeVat: 340.26, sellPrice: 380.00, imageUrl: '' },
    { id: 'P004', code: 'P12100', name: '400ml บูลเบอร์รี่', category: '400ml', unit: 'ขวด', unitsPerCase: 12, costNoVat: 420.00, costVat: 449.40, empNoVat: 480.00, empVat: 513.60, fridgeNoVat: 510.00, fridgeVat: 545.70, sellPrice: 550.00, imageUrl: '' },
    { id: 'P005', code: 'P20100', name: '80g วุ้นมะพร้าว', category: '80g', unit: 'ถุง', unitsPerCase: 50, costNoVat: 100.00, costVat: 107.00, empNoVat: 115.00, empVat: 123.05, fridgeNoVat: 125.00, fridgeVat: 133.75, sellPrice: 140.00, imageUrl: '' },
  ],
  sets: [
    { id: 'SET1', code: 'SET-001', name: 'Set 1 (85ml 9ขวด + 200ml 2ขวด)', items: [{ category: '85ml', qty: 9, unit: 'ขวด' }, { category: '200ml', qty: 2, unit: 'ขวด' }] }
  ],
  warehouses: [
    { id: 'W001', name: 'คลัง 1 (สาขา 00001)', type: 'central', location: 'DMP', active: true },
    { id: 'W002', name: 'คลัง 2 (สาขา 00002)', type: 'central', location: 'DMP', active: true },
    { id: 'EW001', name: 'คลังพนักงาน – นาย ก. ทดสอบ', type: 'employee', employeeId: 'U004', location: 'DMP', active: true },
    { id: 'EW002', name: 'คลังพนักงาน – นางสาว ข. ทดสอบ', type: 'employee', employeeId: 'U005', location: 'DMP', active: true },
  ],
  centralStock: [
    { productId: 'P001', warehouseId: 'W001', qty: 150, unit: 'ขวด' },
    { productId: 'P002', warehouseId: 'W001', qty: 80, unit: 'ขวด' },
    { productId: 'P003', warehouseId: 'W001', qty: 60, unit: 'ขวด' },
    { productId: 'P004', warehouseId: 'W001', qty: 24, unit: 'ขวด' },
    { productId: 'P005', warehouseId: 'W001', qty: 200, unit: 'ถุง' },
    { productId: 'P001', warehouseId: 'W002', qty: 96, unit: 'ขวด' },
    { productId: 'P002', warehouseId: 'W002', qty: 48, unit: 'ขวด' },
  ],
  employeeStock: [
    { productId: 'P001', warehouseId: 'EW001', qty: 20, consigned: 0, unit: 'ขวด' },
    { productId: 'P002', warehouseId: 'EW001', qty: 14, consigned: 0, unit: 'ขวด' },
    { productId: 'P005', warehouseId: 'EW001', qty: 45, consigned: 0, unit: 'ถุง' },
    { productId: 'P002', warehouseId: 'EW002', qty: 10, consigned: 2, unit: 'ขวด' },
    { productId: 'P004', warehouseId: 'EW002', qty: 7, consigned: 0, unit: 'ขวด' },
  ],
  transactions: [],
  billing: [],
  logs: [],
  suppliers: [
    { id: 'S001', name: 'บริษัท ซัพพลายเออร์ เอ จำกัด', address: '123 ถนนสุขุมวิท กทม.', phone: '02-111-2222', fax: '02-111-2223', taxId: '0105555555555' }
  ],
  companyInfo: {
    name: 'บริษัท สต๊อกแฟรงกี้ จำกัด',
    address: '99/9 ถนนพัฒนาการ กรุงเทพฯ 10250',
    phone: '02-999-9999',
    fax: '02-999-9998',
    taxId: '0105556667778'
  },
};

// Local demo API when DEMO_MODE is enabled or GAS_URL is placeholder
const IS_DEMO = CONFIG.DEMO_MODE || CONFIG.GAS_URL.includes('YOUR_SCRIPT_ID');

if (IS_DEMO) {
  console.info('🎮 Running in DEMO mode. Login: admin / cashier01 / stock01 with password "1234"');
  // Patch API to use demo data
  API.login = (username, password) => {
    const user = DEMO_DATA.users.find(u => u.username === username);
    if (!user) return Promise.reject(new Error('ไม่พบชื่อผู้ใช้'));
    if (password !== '1234') return Promise.reject(new Error('รหัสผ่านไม่ถูกต้อง'));
    return Promise.resolve({ token: 'demo-token-' + user.id, user });
  };
  API.saveProductOrder = (productIds) => {
    const reordered = [];
    productIds.forEach(id => {
      const p = DEMO_DATA.products.find(x => x.id === id);
      if (p) reordered.push(p);
    });
    DEMO_DATA.products.forEach(p => {
      if (!reordered.find(x => x.id === p.id)) reordered.push(p);
    });
    DEMO_DATA.products = reordered;
    return Promise.resolve({ success: true });
  };
  API.getUsers = () => Promise.resolve({ users: DEMO_DATA.users });
  API.getProducts = () => Promise.resolve({ products: DEMO_DATA.products });
  API.getSets = () => Promise.resolve({ sets: DEMO_DATA.sets });
  API.getWarehouses = () => Promise.resolve({ warehouses: DEMO_DATA.warehouses });
  API.getCentralStock = (wid) => Promise.resolve({
    stock: DEMO_DATA.centralStock.filter(s => !wid || s.warehouseId === wid).map(s => ({
      ...s,
      product: DEMO_DATA.products.find(p => p.id === s.productId) || {},
      warehouse: DEMO_DATA.warehouses.find(w => w.id === s.warehouseId) || {},
    }))
  });
  API.getEmployeeStock = (eid) => Promise.resolve({
    stock: DEMO_DATA.employeeStock.filter(s => {
      const wh = DEMO_DATA.warehouses.find(w => w.id === s.warehouseId);
      return !eid || (wh && wh.employeeId === eid);
    }).map(s => ({
      ...s,
      product: DEMO_DATA.products.find(p => p.id === s.productId) || {},
      warehouse: DEMO_DATA.warehouses.find(w => w.id === s.warehouseId) || {},
    }))
  });
  API.getAllEmployeeStocks = () => Promise.resolve({
    warehouses: DEMO_DATA.warehouses.filter(w => w.type === 'employee').map(wh => ({
      warehouse: wh,
      employee: DEMO_DATA.users.find(u => u.id === wh.employeeId),
      stock: DEMO_DATA.employeeStock.filter(s => s.warehouseId === wh.id).map(s => ({
        ...s,
        product: DEMO_DATA.products.find(p => p.id === s.productId) || {},
      })),
      billed: false,
    }))
  });
  API.getDashboard = () => Promise.resolve({
    totalSalesToday: 18540,
    totalUnitsToday: 87,
    activeEmployees: 2,
    lowStockCount: 1,
    topProducts: [
      { name: '100ml DR-1 M&M', units: 32, revenue: 11200 },
      { name: '150ml ผลไม้รวม', units: 24, revenue: 9120 },
      { name: '80g วุ้นมะพร้าว', units: 31, revenue: 4340 },
    ],
    salesByDay: [
      { label: 'จ', value: 15200 }, { label: 'อ', value: 22400 }, { label: 'พ', value: 18900 },
      { label: 'พฤ', value: 27100 }, { label: 'ศ', value: 31500 }, { label: 'ส', value: 12800 }, { label: 'อา', value: 18540 },
    ],
    salesByMonth: Array.from({length: 12}, (_, i) => ({
      label: ['ม.ค','ก.พ','มี.ค','เม.ย','พ.ค','มิ.ย','ก.ค','ส.ค','ก.ย','ต.ค','พ.ย','ธ.ค'][i],
      value: Math.floor(Math.random() * 600000 + 200000)
    })),
    forecastNextDays: [
      { date: getDateStr(1), forecast: 21000 },
      { date: getDateStr(2), forecast: 23500 },
      { date: getDateStr(3), forecast: 19800 },
    ],
  });
  API.getBillingList = (date) => Promise.resolve({
    billings: DEMO_DATA.warehouses.filter(w => w.type === 'employee').map(wh => ({
      warehouseId: wh.id, warehouseName: wh.name,
      employee: DEMO_DATA.users.find(u => u.id === wh.employeeId),
      date, billed: false, billedAt: null, totalAmt: 0, totalUnits: 0,
    }))
  });
  API.getSalesReport = () => Promise.resolve({
    rows: [
      { date: todayStr(), product: '100ml DR-1 M&M', units: 32, revenue: 11200, warehouseName: 'คลังพนักงาน – นาย ก.' },
      { date: todayStr(), product: '150ml ผลไม้รวม', units: 24, revenue: 9120, warehouseName: 'คลังพนักงาน – นาย ก.' },
      { date: todayStr(), product: '80g วุ้นมะพร้าว', units: 31, revenue: 4340, warehouseName: 'คลังพนักงาน – นางสาว ข.' },
    ]
  });
  API.getBillingHistory = (startDate, endDate) => Promise.resolve({
    billings: [
      { id: 'B001', date: todayStr(), warehouseId: 'EW001', warehouseName: 'คลังพนักงาน – นาย ก.', employee: DEMO_DATA.users[0], totalAmt: 15400, totalUnits: 45, createdAt: new Date().toISOString() },
      { id: 'B002', date: todayStr(), warehouseId: 'EW002', warehouseName: 'คลังพนักงาน – นางสาว ข.', employee: DEMO_DATA.users[1], totalAmt: 8200, totalUnits: 28, createdAt: new Date(Date.now()-3600000).toISOString() },
    ]
  });
  API.getBillingDetail = (id) => Promise.resolve({
    billing: {
       id: id, date: todayStr(), warehouseId: 'EW001', warehouseName: 'คลังพนักงาน – นาย ก.', employee: DEMO_DATA.users[0],
       totalAmt: 15400, totalUnits: 45, createdAt: new Date().toISOString(),
       items: JSON.stringify([
         { productId: 'P001', sold: 30, pricePerUnit: 350 },
         { productId: 'P002', sold: 15, pricePerUnit: 380 }
       ])
    }
  });
  API.getLogs = () => Promise.resolve({
    logs: [
      { ts: new Date().toISOString(), username: 'admin',     action: 'login',    detail: 'เข้าสู่ระบบ' },
      { ts: new Date().toISOString(), username: 'stock01',   action: 'transfer', detail: 'เบิก 100ml DR-1 M&M x20 → คลังพนักงาน นาย ก.' },
      { ts: new Date().toISOString(), username: 'cashier01', action: 'billing',  detail: 'คิดเงิน นาย ก. วันนี้' },
      { ts: new Date(Date.now() - 3600000).toISOString(), username: 'stock01',   action: 'receive',  detail: 'รับสินค้าเข้าคลัง 1 – 100ml DR-1 M&M x100' },
      { ts: new Date(Date.now() - 7200000).toISOString(), username: 'admin',     action: 'adjust',   detail: 'ปรับยอด P001 คลัง W001' },
    ],
    total: 5
  });
  API.receiveGoods = (data) => {
    data.items.forEach(item => {
      const existing = DEMO_DATA.centralStock.find(s => s.productId === item.productId && s.warehouseId === data.warehouseId);
      if (existing) existing.qty += item.qty;
      else DEMO_DATA.centralStock.push({ productId: item.productId, warehouseId: data.warehouseId, qty: item.qty, unit: item.unit });
    });
    return Promise.resolve({ success: true });
  };
  API.transferToEmployee = (data) => {
    data.items.forEach(item => {
      const cs = DEMO_DATA.centralStock.find(s => s.productId === item.productId && s.warehouseId === data.fromWarehouseId);
      if (cs) cs.qty = Math.max(0, cs.qty - item.qty);
      const es = DEMO_DATA.employeeStock.find(s => s.productId === item.productId && s.warehouseId === data.toWarehouseId);
      if (es) es.qty += item.qty;
      else DEMO_DATA.employeeStock.push({ productId: item.productId, warehouseId: data.toWarehouseId, qty: item.qty, consigned: 0, unit: item.unit });
    });
    return Promise.resolve({ success: true });
  };
  API.returnGoods = (data) => Promise.resolve({ success: true });
  API.moveStock = (data) => {
    data.items.forEach(item => {
      // Find source
      let src = DEMO_DATA.centralStock.find(s => s.productId === item.productId && s.warehouseId === data.fromWhId)
             || DEMO_DATA.employeeStock.find(s => s.productId === item.productId && s.warehouseId === data.fromWhId);
      if (src) src.qty = Math.max(0, src.qty - item.qty);
      
      // Find or create target
      const tWh = DEMO_DATA.warehouses.find(w => w.id === data.toWhId);
      if (tWh?.type === 'central') {
        let tgt = DEMO_DATA.centralStock.find(s => s.productId === item.productId && s.warehouseId === data.toWhId);
        if (tgt) tgt.qty += item.qty;
        else DEMO_DATA.centralStock.push({ productId: item.productId, warehouseId: data.toWhId, qty: item.qty, unit: item.unit });
      } else {
        let tgt = DEMO_DATA.employeeStock.find(s => s.productId === item.productId && s.warehouseId === data.toWhId);
        if (tgt) tgt.qty += item.qty;
        else DEMO_DATA.employeeStock.push({ productId: item.productId, warehouseId: data.toWhId, qty: item.qty, consigned: 0, unit: item.unit });
      }
    });
    return Promise.resolve({ success: true });
  };
  API.consignFromEmployee = (data) => {
    data.items.forEach(item => {
      const es = DEMO_DATA.employeeStock.find(s => s.productId === item.productId && s.warehouseId === data.fromWarehouseId);
      if (es) es.consigned += item.qty;
    });
    return Promise.resolve({ success: true });
  };
  API.doBilling = (data) => {
    if (data.items) {
      data.items.forEach(item => {
        const es = DEMO_DATA.employeeStock.find(s => s.productId === item.productId && s.warehouseId === data.warehouseId && s.expiryDate === item.expiryDate);
        if (es) {
          es.qty -= Number(item.sold) || 0;
          es.consigned = 0;
        }
      });
      // Remove items with zero quantity
      DEMO_DATA.employeeStock = DEMO_DATA.employeeStock.filter(s => s.qty > 0);
    }
    return Promise.resolve({ success: true, billingId: 'B' + Date.now(), totalAmt: data.totalAmt || 0 });
  };
  API.updateReceiveHistory = (data) => Promise.resolve({ success: true });
  API.createUser = (data) => {
    const user = { id: 'U' + Date.now(), ...data, active: true };
    DEMO_DATA.users.push(user);
    return Promise.resolve({ success: true, user });
  };
  API.updateUser = (data) => {
    const idx = DEMO_DATA.users.findIndex(u => u.id === data.id);
    if (idx >= 0) DEMO_DATA.users[idx] = { ...DEMO_DATA.users[idx], ...data };
    return Promise.resolve({ success: true });
  };
  API.deleteUser = (userId) => {
    DEMO_DATA.users = DEMO_DATA.users.filter(u => u.id !== userId);
    return Promise.resolve({ success: true });
  };
  API.createProduct = (data) => {
    const product = { id: 'P' + Date.now(), ...data };
    DEMO_DATA.products.push(product);
    return Promise.resolve({ success: true, product });
  };
  API.updateProduct = (data) => {
    const idx = DEMO_DATA.products.findIndex(p => p.id === data.id);
    if (idx >= 0) DEMO_DATA.products[idx] = { ...DEMO_DATA.products[idx], ...data };
    return Promise.resolve({ success: true });
  };
  API.deleteProduct = (productId) => {
    DEMO_DATA.products = DEMO_DATA.products.filter(p => p.id !== productId);
    return Promise.resolve({ success: true });
  };
  API.createWarehouse = (data) => {
    const wh = { id: 'W' + Date.now(), ...data, active: true };
    DEMO_DATA.warehouses.push(wh);
    return Promise.resolve({ success: true, warehouse: wh });
  };
  API.updateWarehouse = (data) => {
    const idx = DEMO_DATA.warehouses.findIndex(w => w.id === data.id);
    if (idx >= 0) DEMO_DATA.warehouses[idx] = { ...DEMO_DATA.warehouses[idx], ...data };
    return Promise.resolve({ success: true });
  };
  API.deleteWarehouse = (wid) => {
    DEMO_DATA.warehouses = DEMO_DATA.warehouses.filter(w => w.id !== wid);
    return Promise.resolve({ success: true });
  };
  API.changePassword = (op, np) => Promise.resolve({ success: true });
  API.adjustCentralStockBatch = (data) => {
    const { warehouseId, productId, originalExpiry, newExpiry, newQty } = data;
    const batchIndex = DEMO_DATA.centralStock.findIndex(s => 
      s.warehouseId === warehouseId && 
      s.productId === productId && 
      (s.expiryDate || '9999-12-31') === originalExpiry
    );
    if (batchIndex >= 0) {
      if (newQty <= 0) {
        DEMO_DATA.centralStock.splice(batchIndex, 1);
      } else {
        DEMO_DATA.centralStock[batchIndex].qty = newQty;
        DEMO_DATA.centralStock[batchIndex].expiryDate = newExpiry;
      }
    } else if (newQty > 0) {
      DEMO_DATA.centralStock.push({
        warehouseId, productId, qty: newQty, expiryDate: newExpiry, unit: data.unit || ''
      });
    }
    return Promise.resolve({ success: true });
  };
  API.orderRequest = (data) => Promise.resolve({ success: true });
  API.getOrders = () => Promise.resolve({ orders: [] });
  API.generateTaxInvoice = (bid) => Promise.resolve({ invoiceNumber: 'INV-' + Date.now(), items: [] });
  
  API.getSuppliers = () => Promise.resolve({ suppliers: DEMO_DATA.suppliers });
  API.createSupplier = (data) => {
    const supplier = { id: 'S' + Date.now(), ...data };
    DEMO_DATA.suppliers.push(supplier);
    return Promise.resolve({ success: true, supplier });
  };
  API.updateSupplier = (data) => {
    const idx = DEMO_DATA.suppliers.findIndex(s => s.id === data.id);
    if (idx >= 0) DEMO_DATA.suppliers[idx] = { ...DEMO_DATA.suppliers[idx], ...data };
    return Promise.resolve({ success: true });
  };
  API.deleteSupplier = (id) => {
    DEMO_DATA.suppliers = DEMO_DATA.suppliers.filter(s => s.id !== id);
    return Promise.resolve({ success: true });
  };
  API.getCompanyInfo = () => Promise.resolve({ companyInfo: DEMO_DATA.companyInfo });
  API.saveCompanyInfo = (data) => {
    DEMO_DATA.companyInfo = { ...DEMO_DATA.companyInfo, ...data };
    return Promise.resolve({ success: true, companyInfo: DEMO_DATA.companyInfo });
  };
  API.backupDatabase = () => new Promise(resolve => setTimeout(() => resolve({ success: true, url: 'https://docs.google.com/spreadsheets/d/demo' }), 2000));
  API.getBackupList = () => Promise.resolve({ success: true, backups: [] });
  API.restoreDatabase = (fileId) => new Promise(resolve => setTimeout(() => resolve({ success: true }), 2000));
}

// Helpers
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function getDateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
