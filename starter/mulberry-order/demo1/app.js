/* =====================================================================
   app.js · S-02 รับคำสั่งซื้อ (ตัวอย่างประกอบ Workshop)
   Input → Process → Decision → Output ตามที่วิเคราะห์ไว้ในบทที่ 06–07
   ใช้ค่าคงที่ ไอคอน และตัวช่วยจาก common.js (โหลดก่อนไฟล์นี้)
   ข้อมูลเก็บใน localStorage ของเบราว์เซอร์ (ข้อมูลสมมติเท่านั้น)
   ===================================================================== */

const DEPOSIT_RATE = 0.5;                     // BR-01 มัดจำ 50%

// ---------- อ้างถึงช่องต่าง ๆ บนหน้าจอ ----------
const $ = (id) => document.getElementById(id);
const form = $('orderForm');
const qty = $('qty');
const price = $('price');
const stock = $('stock');
const customer = $('customer');
const saveBtn = $('saveBtn');
const saveMsg = $('saveMsg');

function leafType() {
  return form.querySelector('input[name="leaf_type"]:checked').value;
}

// ทำเครื่องหมายช่องที่กรอกผิด (กรอบแดง + ข้อความใต้ช่อง)
function markField(fieldId, errorId, invalid) {
  $(fieldId).classList.toggle('is-invalid', invalid);
  $(errorId).classList.toggle('hidden', !invalid);
}

// ---------- (2)→(3)(4) คำนวณทุกครั้งที่พิมพ์หรือเปลี่ยนชนิดใบ ----------
function calculate() {
  // Input: อ่านค่าและแปลงเป็นตัวเลข
  const s = loadStock()[leafType()] ?? 0;
  stock.value = s;
  $('stockHelp').textContent = 'อ่านอย่างเดียว · ใบ' + leafType() + ' · ปรับได้ที่หน้าสต็อก';

  const q = Number(qty.value);
  const p = Number(price.value);

  // Condition: BR-02 จำนวน > 0 และราคา > 0 · สต็อก ≥ 0
  const qtyOk = qty.value !== '' && q > 0;
  const priceOk = price.value !== '' && p > 0;
  const valid = qtyOk && priceOk && s >= 0;
  markField('f-qty', 'qtyError', !qtyOk);
  markField('f-price', 'priceError', !priceOk);

  // Process: FR-02 ยอดรวม · FR-03 มัดจำ 50%
  const total = valid ? q * p : 0;
  const deposit = total * DEPOSIT_RATE;

  // Decision + Output (3): FR-04 เทียบจำนวนกับสต็อก
  const box = $('stockMsg');
  if (!valid) {
    showMsg(box, 'err', 'กรุณากรอกข้อมูลให้ถูกต้อง');
  } else if (q > s) {
    showMsg(box, 'warn', `สต็อกไม่เพียงพอ · ต้องจัดหาเพิ่ม ${kg(q - s)} กก.`);   // BR-03
  } else {
    showMsg(box, 'ok', `สต็อกเพียงพอ · หลังจองเหลือ ${kg(s - q)} กก.`);
  }

  // Output (4): ยอดเงิน
  $('total').textContent = baht(total);
  $('deposit').textContent = baht(deposit);
  $('balance').textContent = baht(total - deposit);

  // ข้อมูลไม่ถูกต้อง ห้ามบันทึก (TC-05)
  saveBtn.disabled = !valid;
  return { valid, q, p, s, total, deposit };
}

// ---------- (5) บันทึกคำสั่งซื้อ: FR-01 ----------
function saveOrder(event) {
  event.preventDefault();
  if (!can('create_order')) return;            // ตรวจสิทธิ์ทุกครั้งที่บันทึก (SRS 6.10)

  const r = calculate();
  if (!r.valid) return;                         // TC-05 ข้อมูลผิด ไม่บันทึก

  const name = customer.value.trim();
  markField('f-customer', 'customerError', name === '');
  if (name === '') { customer.focus(); return; }

  const orders = loadOrders();
  const order = {                               // ชื่อฟิลด์ตาม Data Dictionary
    order_id: nextOrderId(orders),
    customer_name: name,
    phone: $('phone').value.trim(),
    channel: $('channel').value,
    leaf_type: leafType(),
    quantity: r.q,
    unit_price: r.p,
    need_date: $('needDate').value,
    delivery: $('delivery').value,
    total: r.total,
    deposit: r.deposit,
    paid: 0,                                    // ยอดที่รับเงินแล้ว (หน้า S-03 เป็นผู้บันทึก)
    status: 'รอชำระมัดจำ',                     // BR-04 สถานะแรก
    created_at: new Date().toISOString(),
  };
  orders.push(order);
  saveOrders(orders);                           // TC-06 ปิดแล้วเปิดใหม่ ข้อมูลยังอยู่

  form.reset();
  calculate();
  saveMsg.classList.remove('hidden');
  showMsg(saveMsg, 'info',
    `บันทึกแล้ว ${order.order_id} · ${order.customer_name} · ${baht(order.total)} · สถานะ รอชำระมัดจำ · ทั้งหมด ${orders.length} รายการ`);
}

// ---------- เริ่มต้นหน้า ----------
renderShell();                                  // ชื่อบทบาท + เมนูตามบทบาท (FR-10)
bindLogout();

if (!can('create_order')) {
  // Given เป็นเจ้าหน้าที่คลัง · When เปิด S-02 · Then แจ้งไม่มีสิทธิ์ ไม่แสดงฟอร์ม
  form.classList.add('hidden');
  const access = $('accessMsg');
  access.classList.remove('hidden');
  showMsg(access, 'err', `ไม่มีสิทธิ์ใช้หน้านี้ · ${ROLES[currentRole()]} ดูงานได้ที่หน้ารายการคำสั่งซื้อ`);
} else {
  form.addEventListener('input', () => {
    saveMsg.classList.add('hidden');            // เริ่มรายการใหม่ ซ่อนผลการบันทึกเดิม
    if (customer.value.trim() !== '') markField('f-customer', 'customerError', false);
    calculate();
  });
  form.addEventListener('submit', saveOrder);
  form.addEventListener('reset', () => {
    // รอให้เบราว์เซอร์คืนค่าเริ่มต้นก่อน แล้วค่อยคำนวณใหม่
    setTimeout(() => {
      markField('f-customer', 'customerError', false);
      calculate();
    });
  });
  $('resetBtn').addEventListener('click', () => saveMsg.classList.add('hidden'));
  calculate();                                  // แสดงผลครั้งแรกตอนเปิดหน้า
}
