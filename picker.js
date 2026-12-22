// ============================================================
// picker.js – ตัวเลือกแบบการ์ด/ปุ่ม แทน dropdown ทุกหน้า
// ทำงานเองกับ <select> ทุกตัว ตัว <select> เดิมยังอยู่ (ซ่อนไว้) โค้ดหน้าอื่นอ่าน/ตั้งค่าได้เหมือนเดิม
//   ตัวเลือกสั้นๆ ไม่กี่ข้อ (สถานะ, การชำระเงิน)        → ปุ่มเรียงให้กดเลย
//   สินค้า / พนักงาน / คลัง / ผู้จำหน่าย / รายการยาว  → ปุ่มเดียว กดแล้วเปิดการ์ดพร้อมรูปและช่องค้นหา
// ============================================================
const PICKER = {
  CHIP_MAX: 6,        // จำนวนข้อมากสุดที่แสดงเป็นปุ่มเรียง
  CHIP_CHARS: 60,     // ความยาวรวมของข้อความมากสุดที่แสดงเป็นปุ่มเรียง
  SEARCH_MIN: 9,      // มีช่องค้นหาเมื่อมีตั้งแต่กี่ข้อ

  KINDS: [
    ['product', /product/, 'สินค้า', 'inventory_2'],
    ['supplier', /supplier/, 'ผู้จำหน่าย', 'local_shipping'],
    ['customer', /cust-pick/, 'ลูกค้า', 'business'],
    ['person', /employee|user|sales|fin-emp/, 'พนักงาน', 'person'],
    ['warehouse', /wh$|warehouse/, 'คลัง', 'warehouse'],
  ],

  init() {
    this.injectStyles();
    this.scan(document.body);
    new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) this.scan(n); })))
      .observe(document.body, { childList: true, subtree: true });
  },

  scan(root) {
    if (root.matches('select')) this.enhance(root);
    root.querySelectorAll('select').forEach(s => this.enhance(s));
  },

  enhance(sel) {
    if (sel._pk || sel.multiple) return;
    const k = this.KINDS.find(x => x[1].test(sel.id)) || [];
    const box = document.createElement('div');
    box.className = 'pk';
    const label = (sel.id && document.querySelector(`label[for="${CSS.escape(sel.id)}"]`)) ||
      (sel.previousElementSibling?.tagName === 'LABEL' ? sel.previousElementSibling : null);
    const words = label?.cloneNode(true);
    words?.querySelectorAll('.material-icons').forEach(i => i.remove());
    sel._pk = { box, kind: k[0], icon: k[3], label: (words?.textContent || k[2] || 'ตัวเลือก').replace('*', '').trim() };
    if (sel.style.width && sel.style.width !== '100%') { box.style.width = sel.style.width; box.style.maxWidth = '100%'; }
    sel.classList.add('pk-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');
    sel.after(box);

    // โค้ดเดิมตั้งค่าตรงๆ ได้ (select.value = ...) โดยหน้าจอเปลี่ยนตาม
    ['value', 'selectedIndex'].forEach(prop => {
      const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, prop);
      Object.defineProperty(sel, prop, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); PICKER.draw(this); } });
    });
    sel.focus = () => (box.querySelector('[aria-pressed="true"]') || box.querySelector('button'))?.focus();
    sel.addEventListener('focus', () => sel.focus());
    sel.addEventListener('change', () => this.draw(sel));
    new MutationObserver(() => this.draw(sel)).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
    this.draw(sel);
  },

  clean(t) { return String(t || '').replace(/^[\s-]+|[\s-]+$/g, '').replace(/\s+/g, ' '); },

  // ข้อแรกที่ไม่มีค่าและเขียนว่า "เลือก..." เป็นแค่คำบอก ไม่ใช่ตัวเลือก
  isHint(o) { return o.value === '' && /^(กรุณา)?เลือก/.test(this.clean(o.text)); },
  options(sel) { return [...sel.options].filter(o => !this.isHint(o)); },

  // รูปและชื่อจริงของตัวเลือก หาจากข้อมูลหลัก
  info(sel, o) {
    const text = this.clean(o.text), kind = sel._pk.kind, M = MASTER_DATA, is = v => v != null && v !== '' && String(v) === o.value;
    const icon = name => `<span class="pk-ico"><span class="material-icons">${name}</span></span>`;
    if (o.value === '') return { name: text, art: icon(/ใหม่/.test(text) ? 'add' : 'apps') };
    if (kind === 'product') {
      const p = M.products.find(x => is(x.id)) || M.sets.find(x => is(x.id));
      return { name: p?.name || text, sub: p?.code || '', art: `<span class="pk-img">${UI.image(p?.imageUrl, '', 'width:100%;height:100%;object-fit:cover')}</span>` };
    }
    if (kind === 'person' || kind === 'warehouse') {
      const u = M.users.find(x => is(x.id) || is(x.username) || is(x.displayName));
      const w = u ? null : M.warehouses.find(x => is(x.id));
      const wh = w ? w.type === 'central' : kind === 'warehouse' && !u;
      return { name: text, art: UI.avatar(u?.avatar || w?.employeeAvatar || w?.avatar, text, 44, wh ? 'warehouse' : 'user') };
    }
    return { name: text, art: sel._pk.icon ? icon(sel._pk.icon) : '' };
  },

  draw(sel) {
    const { box, kind, label } = sel._pk, opts = this.options(sel);
    const chips = !kind && opts.length <= this.CHIP_MAX && opts.reduce((a, o) => a + this.clean(o.text).length, 0) <= this.CHIP_CHARS;
    const hadFocus = box.contains(document.activeElement);
    const cur = sel.options[Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex').get.call(sel)];
    const dis = sel.disabled ? 'disabled' : '';
    sel.closest('.form-group')?.classList.toggle('pk-has-chips', chips);
    sel.closest('.form-group')?.classList.toggle('pk-has-btn', !chips);
    box.classList.toggle('pk-chips', chips);
    if (chips) {
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', label);
      box.innerHTML = opts.map(o => `<button type="button" class="pk-chip" ${dis} aria-pressed="${o === cur}">${UI.esc(this.clean(o.text))}</button>`).join('');
      box.querySelectorAll('button').forEach((b, i) => { b.onclick = () => this.pick(sel, opts[i] === cur && sel.options[0] && this.isHint(sel.options[0]) ? sel.options[0] : opts[i]); });
    } else {
      box.removeAttribute('role');
      box.removeAttribute('aria-label');
      const none = !cur || this.isHint(cur), d = none ? null : this.info(sel, cur);
      box.innerHTML = `<button type="button" class="pk-btn" ${dis} aria-haspopup="dialog" aria-label="${UI.esc(label)}: ${UI.esc(d?.name || 'ยังไม่ได้เลือก')}">
        ${d?.art ? `<span class="pk-small">${d.art}</span>` : ''}<span class="pk-cur ${none ? 'pk-none' : ''}">${UI.esc(d ? d.name : this.clean(cur?.text) || 'เลือก' + label)}</span>
        <span class="material-icons pk-open" aria-hidden="true">grid_view</span></button>`;
      box.firstElementChild.onclick = () => this.open(sel);
    }
    if (hadFocus) (box.querySelector('[aria-pressed="true"]') || box.querySelector('button'))?.focus();
  },

  pick(sel, o) {
    if (o.selected) return;
    sel.value = o.value;
    if (!o.selected) { o.selected = true; this.draw(sel); }
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  },

  open(sel) {
    const all = this.options(sel), hint = [...sel.options].find(o => this.isHint(o));
    const dlg = document.createElement('dialog');
    dlg.className = 'pk-dlg';
    const title = /^เลือก/.test(sel._pk.label) ? sel._pk.label : 'เลือก' + sel._pk.label;
    dlg.setAttribute('aria-label', title);
    dlg.innerHTML = `
      <div class="pk-head"><b>${UI.esc(title)}</b>
        ${hint && !hint.selected ? '<button type="button" class="pk-clear">ล้างที่เลือก</button>' : ''}
        <button type="button" class="pk-x" aria-label="ปิด"><span class="material-icons">close</span></button></div>
      ${all.length >= this.SEARCH_MIN ? '<input type="search" class="pk-search" placeholder="พิมพ์ชื่อหรือรหัส" aria-label="ค้นหา" autocomplete="off" />' : ''}
      <div class="pk-list"></div>`;
    const list = dlg.querySelector('.pk-list'), search = dlg.querySelector('.pk-search');
    const close = () => dlg.close();
    const choose = o => { close(); this.pick(sel, o); };
    const render = () => {
      const q = (search?.value || '').toLowerCase().trim();
      const shown = all.map(o => ({ o, d: this.info(sel, o) })).filter(({ o, d }) => !q || `${o.text} ${d.name} ${d.sub || ''}`.toLowerCase().includes(q));
      const groups = [];
      shown.forEach(x => {
        const g = x.o.parentElement.tagName === 'OPTGROUP' ? x.o.parentElement.label : '';
        if (!groups.length || groups[groups.length - 1].g !== g) groups.push({ g, items: [] });
        groups[groups.length - 1].items.push(x);
      });
      list.innerHTML = groups.map(({ g, items }) => `${g ? `<div class="pk-group">${UI.esc(g)}</div>` : ''}
        <div class="pk-grid ${items.some(x => x.d.art) ? '' : 'pk-plain'}">${items.map(({ o, d }) => `<button type="button" class="pk-tile" aria-pressed="${o.selected}">
          ${d.art || ''}<span class="pk-name">${UI.esc(d.name)}</span>${d.sub ? `<span class="pk-sub">${UI.esc(d.sub)}</span>` : ''}</button>`).join('')}</div>`).join('') ||
        '<p class="pk-empty">ไม่พบรายการที่ค้นหา</p>';
      list.querySelectorAll('.pk-tile').forEach((b, i) => { b.onclick = () => choose(shown[i].o); });
      return shown;
    };
    let shown = render();
    if (search) {
      search.oninput = () => { shown = render(); };
      search.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (search.value.trim() && shown.length) choose(shown[0].o); } };
    }
    dlg.querySelector('.pk-x').onclick = close;
    dlg.querySelector('.pk-clear')?.addEventListener('click', () => choose(hint));
    dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
    dlg.addEventListener('keydown', e => e.stopPropagation());
    dlg.addEventListener('close', () => { dlg.remove(); if (sel.isConnected) sel.focus(); });
    document.body.appendChild(dlg);
    dlg.showModal();
    const now = list.querySelector('[aria-pressed="true"]');
    now?.scrollIntoView({ block: 'nearest' });
    // เครื่องที่ใช้เมาส์พิมพ์ค้นหาได้ทันที มือถือไม่เด้งแป้นพิมพ์
    (search && matchMedia('(pointer: fine)').matches ? search : now || list.querySelector('button') || dlg.querySelector('.pk-x')).focus();

    // ยังไม่มีข้อมูลรูป: โหลดแล้วค่อยเติม ระหว่างนั้นเลือกได้เลย
    if (['product', 'person', 'warehouse'].includes(sel._pk.kind) && !MASTER_DATA._loaded) {
      MASTER_DATA.load().then(() => { if (dlg.isConnected) { shown = render(); } if (sel.isConnected) this.draw(sel); }).catch(() => {});
    }
  },

  injectStyles() {
    const s = document.createElement('style');
    s.textContent = `
      .pk-native { position:absolute !important; width:1px !important; height:1px !important; min-width:0 !important; padding:0 !important; margin:0 !important; border:0 !important; opacity:0 !important; pointer-events:none !important; }
      .pk { width:100%; min-width:0; }
      .pk button { font-family:var(--font); }
      .pk-btn { display:flex; align-items:center; gap:8px; width:100%; min-height:44px; padding:5px 14px 5px 8px; border:1px solid var(--border); border-radius:9999px; background:var(--bg-surface); color:var(--text-primary); font-size:0.95rem; text-align:left; cursor:pointer; }
      .pk-btn:hover:not(:disabled), .pk-chip:hover:not(:disabled), .pk-tile:hover { border-color:var(--primary); }
      .pk button:disabled { opacity:0.55; cursor:not-allowed; }
      .pk button:focus-visible, .pk-dlg button:focus-visible, .pk-search:focus-visible { outline:3px solid rgba(0,102,204,0.45); outline-offset:1px; }
      .pk-cur { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; padding-left:6px; }
      .pk-none { color:#6b6b6b; }
      .pk-open { font-size:18px; color:var(--primary); flex-shrink:0; }
      .pk-small { display:flex; flex-shrink:0; }
      .pk-small img, .pk-small .pk-ico, .pk-small .pk-img { width:30px !important; height:30px !important; }
      .pk-small .pk-ico .material-icons { font-size:18px; }
      .pk-chips { display:flex; flex-wrap:wrap; gap:8px; }
      .pk-chip { min-height:44px; padding:8px 16px; border:1px solid var(--border); border-radius:9999px; background:var(--bg-surface); color:var(--text-primary); font-size:0.95rem; cursor:pointer; white-space:nowrap; }
      .pk-chip[aria-pressed="true"] { background:var(--primary); border-color:var(--primary); color:#fff; font-weight:600; }
      .form-group.pk-has-chips { width:auto !important; }
      .filter-card .form-group.pk-has-btn { min-width:210px; }
      .pk-dlg { width:min(760px, calc(100vw - 32px)); max-height:min(80vh, 720px); margin:auto; padding:0; border:0; border-radius:var(--radius); background:var(--bg-surface); color:var(--text-primary); font-family:var(--font); overflow:hidden; }
      .pk-dlg[open] { display:flex; flex-direction:column; }
      .pk-dlg::backdrop { background:rgba(0,0,0,0.5); }
      .pk-head { display:flex; align-items:center; gap:12px; padding:14px 12px 10px 20px; font-size:1.1rem; }
      .pk-head b { flex:1; }
      .pk-clear { min-height:44px; padding:0 12px; border:0; background:none; color:var(--primary); font:600 0.95rem var(--font); cursor:pointer; }
      .pk-x { width:44px; height:44px; border:0; border-radius:50%; background:var(--bg-card2); color:var(--text-primary); cursor:pointer; display:flex; align-items:center; justify-content:center; }
      .pk-search { margin:0 20px 12px; padding:11px 16px; border:1px solid var(--border); border-radius:var(--radius-sm); font:1rem var(--font); color:var(--text-primary); background:var(--bg-card2); }
      .pk-list { overflow-y:auto; padding:4px 20px 20px; }
      .pk-group { margin:14px 0 8px; font-weight:700; }
      .pk-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(130px, 1fr)); gap:10px; }
      .pk-tile { display:flex; flex-direction:column; align-items:center; justify-content:flex-start; gap:6px; min-height:112px; padding:14px 8px 12px; border:2px solid var(--border-light); border-radius:var(--radius-sm); background:var(--bg-surface); color:var(--text-primary); font-family:var(--font); cursor:pointer; text-align:center; }
      .pk-plain { grid-template-columns:repeat(auto-fill, minmax(170px, 1fr)); }
      .pk-plain .pk-tile { min-height:52px; justify-content:center; padding:10px; }
      .pk-tile[aria-pressed="true"] { border-color:var(--primary); background:var(--bg-hover); }
      .pk-name { font-size:0.95rem; font-weight:600; line-height:1.35; overflow-wrap:anywhere; }
      .pk-sub { font-size:0.85rem; color:#5f5f5f; }
      .pk-ico { width:44px; height:44px; border-radius:50%; background:var(--bg-hover); color:var(--primary); display:flex; align-items:center; justify-content:center; }
      .pk-img { width:56px; height:56px; border-radius:10px; overflow:hidden; background:var(--bg-card2); display:flex; align-items:center; justify-content:center; }
      .pk-empty { padding:28px 0; text-align:center; color:#5f5f5f; }
      @media (max-width:600px) {
        .pk-dlg { width:100vw; max-width:100vw; max-height:85vh; margin:auto 0 0; border-radius:var(--radius) var(--radius) 0 0; }
        .pk-grid { grid-template-columns:repeat(auto-fill, minmax(100px, 1fr)); }
        .pk-plain { grid-template-columns:1fr 1fr; }
      }`;
    document.head.appendChild(s);
  }
};
PICKER.init();
