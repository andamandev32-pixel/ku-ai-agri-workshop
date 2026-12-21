/* =====================================================================
   common.js · โค้ดที่ทุกหน้าใช้ร่วมกัน (โหลดก่อนไฟล์ JS ของแต่ละหน้า)
   - ชื่อคีย์ localStorage · ผู้ใช้ รหัสผ่าน (hash) และการเข้าสู่ระบบ · บทบาทและตารางสิทธิ์ · เมนูตามบทบาท
   - ไอคอน Lucide · รูปแบบตัวเลขเงินและวันที่
   ===================================================================== */

// ---------- คีย์ข้อมูลใน localStorage ----------
const ORDERS_KEY = 'mulberry_orders';   // รายการคำสั่งซื้อ
const STOCK_KEY = 'mulberry_stock';     // สต็อกแยกตามชนิดใบ
const SESSION_KEY = 'mulberry_session'; // ผู้ใช้ที่เข้าสู่ระบบอยู่ (หน้า S-01 เป็นผู้บันทึก)
const STOCK_LOG_KEY = 'mulberry_stock_log';  // ประวัติการปรับสต็อก (หน้า S-04)
const USERS_KEY = 'mulberry_users';     // รายชื่อผู้ใช้ (หน้า S-05)
const DEFAULT_STOCK = { 'อ่อน': 100, 'แก่': 60 };

// ---------- บทบาทและตารางสิทธิ์ (ตรงกับ SRS 6.10 / RBAC 13.3) ----------
const ROLES = {
  admin:     'Admin (เจ้าของร้าน)',
  sales:     'เจ้าหน้าที่ขาย',
  warehouse: 'เจ้าหน้าที่คลัง',
};
const PERMISSIONS = {
  view_orders:    ['admin', 'sales', 'warehouse'], // FR-05 ดูรายการคำสั่งซื้อ
  create_order:   ['admin', 'sales'],              // FR-01 บันทึกคำสั่งซื้อ
  record_payment: ['admin', 'sales'],              // FR-11 บันทึกรับเงิน
  change_status:  ['admin', 'warehouse'],          // FR-06 เปลี่ยนสถานะการเตรียมสินค้า
  adjust_stock:   ['admin', 'warehouse'],          // FR-12 ปรับสต็อก
  manage_users:   ['admin'],                       // FR-13 จัดการผู้ใช้
};

// หน้าแรกหลังเข้าสู่ระบบ (ตาม Wireframe S-01)
const HOME_PAGE = { admin: 'orders.html', sales: 'index.html', warehouse: 'stock.html' };

// ---------- ผู้ใช้ (หน้า S-05 จัดการ · หน้า S-01 ใช้ตรวจตอนเข้าสู่ระบบ) ----------
// ผู้ใช้ตัวอย่างตาม Wireframe S-05 (ชื่อสมมติ) · ยังไม่มี password_hash จึงใช้รหัสสาธิต
const SAMPLE_USERS = [
  { username: 'admin01', role: 'admin',     active: true,  must_change_password: false },
  { username: 'sale01',  role: 'sales',     active: true,  must_change_password: false },
  { username: 'stock01', role: 'warehouse', active: false, must_change_password: false },
];
function loadUsers() {
  const saved = JSON.parse(localStorage.getItem(USERS_KEY) || 'null');
  if (saved) return saved;
  saveUsers(SAMPLE_USERS);
  return SAMPLE_USERS.map((u) => ({ ...u }));
}
function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// ---------- รหัสผ่าน: เก็บเป็นค่า hash เท่านั้น ไม่เก็บตัวรหัส ----------
// บัญชีตัวอย่างที่ยังไม่มี password_hash ใช้รหัสสาธิต · บัญชีที่ Admin เพิ่ม/รีเซ็ต
// หรือที่ผู้ใช้ตั้งรหัสใหม่ (หน้า S-01b) จะมี password_salt + password_hash
// หมายเหตุ: SHA-256 ในเบราว์เซอร์ใช้สาธิตหลักการเท่านั้น
//           ระบบจริงต้อง hash ที่ Backend ด้วยวิธีที่ออกแบบมาสำหรับรหัสผ่าน เช่น bcrypt หรือ Argon2
const DEMO_PASSWORD = 'demo1234';   // รหัสสาธิตของบัญชีตัวอย่าง (ต้นแบบเท่านั้น)
const PASSWORD_MIN = 8;
const PASSWORD_PAGE = 'change-password.html';
const NO_CRYPTO_MSG = 'เบราว์เซอร์นี้เข้ารหัสไม่ได้ · เปิดไฟล์ตรง หรือเปิดผ่าน localhost';

const toHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
async function hashPassword(password, salt) {
  if (!window.crypto || !crypto.subtle) throw new Error(NO_CRYPTO_MSG); // ใช้ได้เฉพาะ https, localhost หรือไฟล์ในเครื่อง
  const data = new TextEncoder().encode(salt + ':' + password);
  return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', data)));
}
// ตั้งรหัสใหม่: สุ่ม salt ใหม่ทุกครั้ง แล้วเก็บแค่ salt + hash ในข้อมูลผู้ใช้
async function setPassword(user, password) {
  user.password_salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  user.password_hash = await hashPassword(password, user.password_salt);
  user.password_changed_at = new Date().toISOString();
}
async function checkPassword(user, password) {
  if (!user.password_hash) return password === DEMO_PASSWORD;
  return (await hashPassword(password, user.password_salt)) === user.password_hash;
}
// เงื่อนไขรหัสผ่านใหม่ (หน้า S-01b แสดงเป็นรายการที่ติ๊กผ่านขณะพิมพ์)
function passwordRules(password, username, current) {
  return {
    length: password.length >= PASSWORD_MIN,
    mix: /\p{L}/u.test(password) && /\d/.test(password),
    notName: !!password && !password.toLowerCase().includes(username),
    notSame: !!password && password !== current,
  };
}

// ---------- การเข้าสู่ระบบ: FR-09 ----------
// session = { username, role, at, must_change } · บทบาทถูกอ่านตอนเข้าสู่ระบบ
// Admin เปลี่ยนบทบาทใน S-05 จึง "มีผลเมื่อเข้าสู่ระบบครั้งถัดไป"
function getSession() {
  return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
}
function startSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({
    username: user.username, role: user.role, at: new Date().toISOString(),
    must_change: !!user.must_change_password,   // true = ต้องตั้งรหัสใหม่ก่อนใช้หน้าอื่น
  }));
}
function passwordChanged() {
  const session = getSession();
  session.must_change = false;
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}
function endSession() {
  localStorage.removeItem(SESSION_KEY);
}
function currentRole() {
  const session = getSession();
  return session && ROLES[session.role] ? session.role : null;
}

// ทุกหน้าต้องเข้าสู่ระบบก่อน ยกเว้นหน้าที่ <body data-public> (หน้า S-01)
// และผู้ที่ยังใช้รหัสชั่วคราว ต้องตั้งรหัสใหม่ก่อน (หน้า S-01b มี <body data-password-page>)
if (!document.body.hasAttribute('data-public')) {
  const guardSession = getSession();
  if (!currentRole()) {
    document.body.classList.add('hidden');       // ไม่ให้เห็นข้อมูลก่อนย้ายหน้า
    location.replace('login.html');
  } else if (guardSession.must_change && !document.body.hasAttribute('data-password-page')) {
    document.body.classList.add('hidden');
    location.replace(PASSWORD_PAGE);
  }
}
// ตรวจสิทธิ์ทุกครั้งก่อนบันทึก ไม่ใช่แค่ซ่อนปุ่ม
// หมายเหตุ: ต้นแบบนี้ตรวจในเบราว์เซอร์เท่านั้น ระบบจริงต้องตรวจซ้ำที่ Backend (NFR)
function can(permission, role = currentRole()) {
  return PERMISSIONS[permission].includes(role);
}

// ---------- เมนูตามบทบาท: FR-10 ----------
const MENU = [
  { href: 'index.html',  text: 'รับคำสั่งซื้อ',     permission: 'create_order' },
  { href: 'orders.html', text: 'รายการคำสั่งซื้อ',  permission: 'view_orders' },
  { href: 'stock.html',  text: 'สต็อก',            permission: 'view_orders' },  // ขายดูได้อย่างเดียว
  { href: 'users.html',  text: 'ผู้ใช้',            permission: 'manage_users' },
];

// วาดชื่อผู้ใช้ + บทบาทบนแถบบน และเมนูเฉพาะที่บทบาทนี้เข้าได้
function renderShell() {
  const role = currentRole();
  if (!role) return;
  document.getElementById('userChip').textContent = `${getSession().username} · ${ROLES[role]}`;

  const page = location.pathname.split('/').pop() || 'index.html';
  const nav = document.getElementById('menu');
  nav.innerHTML = '';
  MENU.filter((item) => can(item.permission, role)).forEach((item) => {
    const a = document.createElement('a');
    a.href = item.href;
    a.textContent = item.text;
    if (item.href === page) a.setAttribute('aria-current', 'page');
    nav.appendChild(a);
  });
}

// ---------- อ่าน/เขียนข้อมูล ----------
function loadOrders() {
  return JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
}
function saveOrders(orders) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}
function loadStock() {
  const saved = JSON.parse(localStorage.getItem(STOCK_KEY) || 'null');
  if (saved) return saved;
  localStorage.setItem(STOCK_KEY, JSON.stringify(DEFAULT_STOCK));
  return { ...DEFAULT_STOCK };
}
function saveStock(stock) {
  localStorage.setItem(STOCK_KEY, JSON.stringify(stock));
}
function loadStockLog() {
  return JSON.parse(localStorage.getItem(STOCK_LOG_KEY) || '[]');
}
function saveStockLog(log) {
  localStorage.setItem(STOCK_LOG_KEY, JSON.stringify(log));
}
// เลขที่ถัดไป: ORD-001, ORD-002, ... (ต่อจากเลขที่มากที่สุด)
function nextOrderId(orders) {
  const max = orders.reduce((m, o) => Math.max(m, Number(o.order_id.slice(4)) || 0), 0);
  return 'ORD-' + String(max + 1).padStart(3, '0');
}

// ---------- ไอคอน Lucide (สถานะต้องมีไอคอน + คำเสมอ) ----------
const svg = (paths) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ICONS = {
  ok:       svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),                                             // circle-check
  circle:   svg('<circle cx="12" cy="12" r="10"/>'),                                                                      // circle (ยังไม่ผ่าน)
  warn:     svg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'), // triangle-alert
  err:      svg('<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>'),                              // circle-x
  info:     svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),                             // info
  clock:    svg('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  banknote: svg('<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>'),
  package:  svg('<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>'),
  truck:    svg('<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>'),
  arrow:    svg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'),
  plus:     svg('<path d="M5 12h14"/><path d="M12 5v14"/>'),
  minus:    svg('<path d="M5 12h14"/>'),
  lock:     svg('<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
  pencil:   svg('<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>'),
  key:      svg('<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>'),
};

// ข้อความที่ผู้ใช้กรอกเอง ต้องแปลงก่อนใส่ใน HTML กันโค้ดแปลกปลอม
const esc = (text) => String(text).replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// แสดงข้อความสถานะในกล่อง .msg: type = ok | warn | err | info
function showMsg(box, type, message) {
  box.className = 'msg msg-' + type;
  box.innerHTML = ICONS[type] + '<span></span>';
  box.lastChild.textContent = message;      // textContent กันโค้ดแปลกปลอมจากข้อมูลที่ผู้ใช้กรอก
}

// ---------- รูปแบบตัวเลขและวันที่ ----------
const baht = (n) =>
  '฿' + n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const kg = (n) => n.toLocaleString('th-TH', { maximumFractionDigits: 2 });

// 'YYYY-MM-DD' → '18 ธ.ค. 2569'
function thaiDate(iso) {
  if (!iso) return 'ไม่ระบุ';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
}
// เวลาแบบ ISO → '19 ธ.ค. 2569 14:30'
function thaiDateTime(iso) {
  return new Date(iso).toLocaleString('th-TH',
    { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
// วันที่วันนี้ + n วัน ในรูป 'YYYY-MM-DD' (ตามเวลาเครื่อง)
function isoDate(addDays = 0) {
  const t = new Date();
  t.setDate(t.getDate() + addDays);
  return [t.getFullYear(), String(t.getMonth() + 1).padStart(2, '0'), String(t.getDate()).padStart(2, '0')].join('-');
}

// ปุ่มออกจากระบบ: ล้าง session แล้วกลับหน้า S-01
function bindLogout() {
  document.getElementById('logoutBtn').addEventListener('click', () => {
    endSession();
    location.href = 'login.html';
  });
}
