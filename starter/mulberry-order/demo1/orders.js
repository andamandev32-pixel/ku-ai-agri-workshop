/* =====================================================================
   orders.js · S-03 รายการคำสั่งซื้อและสถานะ (ตัวอย่างประกอบ Workshop)
   อ่านคำสั่งซื้อที่หน้า S-02 บันทึกไว้ใน localStorage แล้วแสดงเป็นตาราง
   ปุ่มต่อแถวแสดงตามบทบาท: รับเงิน = ขาย/Admin · เปลี่ยนสถานะ = คลัง/Admin
   ใช้ค่าคงที่ ไอคอน และตัวช่วยจาก common.js (โหลดก่อนไฟล์นี้)
   ===================================================================== */

// ---------- BR-04 ลำดับสถานะ และหน้าตาของป้ายแต่ละสถานะ ----------
// [สีป้าย, ไอคอน] สถานะต้องมีไอคอน + คำเสมอ
const STATUS_STYLE = {
  'รอชำระมัดจำ':   ['warn', 'clock'],
  'ชำระมัดจำแล้ว': ['info', 'banknote'],
  'รอ Pack':       ['info', 'package'],
  'รอจัดส่ง':      ['info', 'package'],
  'ระหว่างจัดส่ง': ['info', 'truck'],
  'ชำระสมบูรณ์':   ['ok', 'ok'],
};

// ขั้นต่อไปของคำสั่งซื้อ: ใครทำ (permission) ปุ่มชื่ออะไร และไปสถานะไหน
function nextStep(order) {
  switch (order.status) {
    case 'รอชำระมัดจำ':     // (3) ขายรับมัดจำ 50%
      return { permission: 'record_payment', label: 'รับมัดจำ', to: 'ชำระมัดจำแล้ว',
               amount: order.deposit, waiting: 'รอฝ่ายขายรับมัดจำ' };
    case 'ระหว่างจัดส่ง':   // (3) ขายรับยอดคงเหลือเมื่อส่งของ
      return { permission: 'record_payment', label: 'รับยอดคงเหลือ', to: 'ชำระสมบูรณ์',
               amount: order.total - order.deposit, waiting: 'รอฝ่ายขายรับยอดคงเหลือ' };
    case 'ชำระมัดจำแล้ว':   // (4) คลังเตรียมสินค้า
      return { permission: 'change_status', label: 'เปลี่ยนเป็น รอ Pack', to: 'รอ Pack', waiting: 'รอคลังเตรียมสินค้า' };
    case 'รอ Pack':
      return { permission: 'change_status', label: 'เปลี่ยนเป็น รอจัดส่ง', to: 'รอจัดส่ง', waiting: 'รอคลัง Pack สินค้า' };
    case 'รอจัดส่ง':
      return { permission: 'change_status', label: 'เปลี่ยนเป็น ระหว่างจัดส่ง', to: 'ระหว่างจัดส่ง', waiting: 'รอคลังส่งสินค้า' };
    default:                   // ชำระสมบูรณ์ ไม่มีขั้นต่อไป
      return null;
  }
}

// ---------- อ้างถึงส่วนต่าง ๆ บนหน้าจอ ----------
const $ = (id) => document.getElementById(id);
const rows = $('rows');
const search = $('search');
const statusFilter = $('statusFilter');
const dateFilter = $('dateFilter');
const actionMsg = $('actionMsg');

function pill(type, icon, text) {
  return `<span class="pill pill-${type}">${ICONS[icon]}${esc(text)}</span>`;
}

// ---------- (1) กรองตามคำค้น สถานะ และวันที่รับ ----------
function matchesFilter(order) {
  const q = search.value.trim().toLowerCase();
  if (q && !order.order_id.toLowerCase().includes(q) && !order.customer_name.toLowerCase().includes(q)) return false;
  if (statusFilter.value && order.status !== statusFilter.value) return false;

  const d = order.need_date;
  switch (dateFilter.value) {
    case 'today':    return d === isoDate(0);
    case 'tomorrow': return d === isoDate(1);
    case 'week':     return !!d && d >= isoDate(0) && d <= isoDate(7);
    case 'none':     return !d;
    default:         return true;
  }
}

// ---------- (2) วาดตาราง ----------
function render() {
  const all = loadOrders();
  const empty = all.length === 0;
  $('emptyState').classList.toggle('hidden', !empty);
  $('tableWrap').classList.toggle('hidden', empty);
  $('summary').classList.toggle('hidden', empty);
  $('goCreate').classList.toggle('hidden', !can('create_order'));
  if (empty) return;

  const list = all.filter(matchesFilter);
  rows.innerHTML = list.map((o) => {
    const [type, icon] = STATUS_STYLE[o.status] || ['info', 'info'];
    return `<tr>
      <td>${esc(o.order_id)}</td>
      <td>${esc(o.customer_name)}</td>
      <td>${thaiDate(o.need_date)}</td>
      <td class="num">${kg(o.quantity)}</td>
      <td class="num">${baht(o.total)}</td>
      <td>${pill(type, icon, o.status)}</td>
      <td>${actionCell(o)}</td>
    </tr>`;
  }).join('') || '<tr><td colspan="7" class="muted">ไม่พบรายการตามเงื่อนไข</td></tr>';

  // สรุปท้ายตาราง: นับและรวมยอดเฉพาะรายการที่แสดง
  const sum = list.reduce((s, o) => s + o.total, 0);
  $('summary').textContent = `รวม ${list.length} รายการ · ยอดรวม ${baht(sum)}`
    + (list.length < all.length ? ` (จากทั้งหมด ${all.length} รายการ)` : '');
}

// (3)(4) ช่อง "การทำงาน": มีสิทธิ์ = ปุ่ม · ไม่มีสิทธิ์ = บอกว่ารอใคร
function actionCell(order) {
  const step = nextStep(order);
  if (!step) return '<span class="muted">เสร็จสิ้น</span>';
  if (!can(step.permission)) return `<span class="muted">${step.waiting}</span>`;
  const icon = step.permission === 'record_payment' ? ICONS.banknote : ICONS.arrow;
  return `<button class="btn btn-sm" type="button" data-id="${esc(order.order_id)}">${icon}${step.label}</button>`;
}

// ---------- กดปุ่มในตาราง: บันทึกรับเงิน / เปลี่ยนสถานะ ----------
rows.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-id]');
  if (!button) return;

  const orders = loadOrders();
  const order = orders.find((o) => o.order_id === button.dataset.id);
  const step = order && nextStep(order);
  if (!step || !can(step.permission)) return;   // ตรวจสิทธิ์ซ้ำก่อนบันทึก (SRS 6.10)

  const from = order.status;
  order.status = step.to;
  if (step.amount) order.paid = (order.paid || 0) + step.amount;
  order.history = [...(order.history || []),
    { from, to: step.to, by: getSession().username, at: new Date().toISOString() }];
  saveOrders(orders);

  actionMsg.classList.remove('hidden');
  showMsg(actionMsg, 'ok', step.amount
    ? `${order.order_id} ${step.label} ${baht(step.amount)} แล้ว · สถานะ ${step.to}`
    : `${order.order_id} เปลี่ยนสถานะเป็น ${step.to} แล้ว`);
  render();
});

// ---------- สาธิต: เพิ่มข้อมูลตัวอย่าง 3 รายการ (ลูกค้าสมมติ ตาม Wireframe) ----------
$('demoBtn').addEventListener('click', () => {
  const sample = [
    ['ลูกค้า ก', 10, 'ชำระมัดจำแล้ว', 0],
    ['ลูกค้า ข', 20, 'ระหว่างจัดส่ง', 1],
    ['ลูกค้า ค', 5, 'รอชำระมัดจำ', 3],
  ];
  const orders = loadOrders();
  sample.forEach(([name, q, status, days]) => {
    const total = q * 50;
    orders.push({
      order_id: nextOrderId(orders), customer_name: name, phone: '', channel: 'โทรสั่ง',
      leaf_type: 'อ่อน', quantity: q, unit_price: 50, need_date: isoDate(days), delivery: 'ส่ง',
      total, deposit: total * 0.5, paid: status === 'รอชำระมัดจำ' ? 0 : total * 0.5,
      status, created_at: new Date().toISOString(),
    });
  });
  saveOrders(orders);
  render();
});

// ---------- เริ่มต้นหน้า ----------
[search, statusFilter, dateFilter].forEach((el) => el.addEventListener('input', render));
renderShell();                                  // ชื่อผู้ใช้ + เมนูตามบทบาท (FR-10)
bindLogout();
render();
