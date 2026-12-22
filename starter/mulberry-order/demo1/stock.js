/* =====================================================================
   stock.js · S-04 สต็อกใบหม่อน (ตัวอย่างประกอบ Workshop)
   แสดงคงเหลือแยกตามชนิดใบ และให้คลัง/Admin ปรับสต็อก (รับเข้า / ตัดออก)
   ทุกครั้งที่ปรับ เก็บประวัติไว้ตรวจย้อนหลัง
   ใช้ค่าคงที่ ไอคอน และตัวช่วยจาก common.js (โหลดก่อนไฟล์นี้)
   ===================================================================== */

const LEAF_NAMES = { 'อ่อน': 'ใบอ่อน', 'แก่': 'ใบแก่' };

// ---------- อ้างถึงส่วนต่าง ๆ บนหน้าจอ ----------
const $ = (id) => document.getElementById(id);
const form = $('adjustForm');
const leaf = $('leaf');
const qty = $('qty');
const reason = $('reason');
const saveBtn = $('saveBtn');
const saveMsg = $('saveMsg');

function adjustType() {
  return form.querySelector('input[name="type"]:checked').value;
}
function markField(fieldId, errorId, invalid) {
  $(fieldId).classList.toggle('is-invalid', invalid);
  $(errorId).classList.toggle('hidden', !invalid);
}
function typePill(type) {
  return type === 'รับเข้า'
    ? `<span class="pill pill-ok">${ICONS.plus}รับเข้า</span>`
    : `<span class="pill pill-warn">${ICONS.minus}ตัดออก</span>`;
}

// ---------- (1) ตารางคงเหลือ + ประวัติ ----------
function render() {
  const stock = loadStock();
  const log = loadStockLog();

  $('stockRows').innerHTML = Object.keys(LEAF_NAMES).map((type) => {
    const last = log.filter((e) => e.leaf_type === type).pop();   // รายการปรับล่าสุดของชนิดนี้
    return `<tr>
      <td>${LEAF_NAMES[type]}</td>
      <td class="num">${kg(stock[type] ?? 0)}</td>
      <td>${last ? thaiDateTime(last.at) : '<span class="muted">ค่าเริ่มต้น ยังไม่เคยปรับ</span>'}</td>
    </tr>`;
  }).join('');

  $('logRows').innerHTML = log.slice().reverse().map((e) => `<tr>
      <td>${thaiDateTime(e.at)}</td>
      <td>${LEAF_NAMES[e.leaf_type]}</td>
      <td>${typePill(e.type)}</td>
      <td class="num">${kg(e.quantity)}</td>
      <td class="num">${kg(e.after)}</td>
      <td>${esc(e.reason)}</td>
      <td>${ROLES[e.by] || esc(e.by)}</td>
    </tr>`).join('') || '<tr><td colspan="7" class="muted">ยังไม่มีการปรับสต็อก</td></tr>';
}

// ---------- (2)→(4) ตรวจทุกครั้งที่พิมพ์ และแสดงผลหลังปรับ ----------
function check() {
  const current = loadStock()[leaf.value] ?? 0;
  const q = Number(qty.value);
  const isOut = adjustType() === 'ตัดออก';
  $('current').value = current;

  const qtyOk = qty.value !== '' && q > 0;
  markField('f-qty', 'qtyError', !qtyOk);
  const after = isOut ? current - q : current + q;
  const box = $('checkMsg');

  let valid = false;
  if (!qtyOk) {
    showMsg(box, 'err', 'กรุณากรอกจำนวนมากกว่า 0');
  } else if (isOut && q > current) {
    // (4) ห้ามตัดออกจนติดลบ
    showMsg(box, 'err', `ตัดออกมากกว่าคงเหลือไม่ได้ · ${LEAF_NAMES[leaf.value]}เหลือ ${kg(current)} กก.`);
  } else {
    valid = true;
    showMsg(box, 'info', `${LEAF_NAMES[leaf.value]} ${adjustType()} ${kg(q)} กก. · หลังปรับเหลือ ${kg(after)} กก.`);
  }
  $('after').value = valid ? kg(after) : '–';
  saveBtn.disabled = !valid;
  return { valid, q, current, after };
}

// ---------- (3) บันทึกการปรับสต็อก: FR-12 ----------
function saveAdjustment(event) {
  event.preventDefault();
  if (!can('adjust_stock')) return;            // ตรวจสิทธิ์ซ้ำก่อนบันทึก (SRS 6.10)

  const r = check();
  if (!r.valid) return;
  const why = reason.value.trim();
  markField('f-reason', 'reasonError', why === '');
  if (why === '') { reason.focus(); return; }

  const stock = loadStock();
  stock[leaf.value] = r.after;
  saveStock(stock);

  const log = loadStockLog();
  const entry = {
    leaf_type: leaf.value, type: adjustType(), quantity: r.q,
    before: r.current, after: r.after, reason: why,
    by: getSession().username, at: new Date().toISOString(),
  };
  log.push(entry);
  saveStockLog(log);

  form.reset();
  render();
  check();
  saveMsg.classList.remove('hidden');
  showMsg(saveMsg, 'ok',
    `บันทึกแล้ว · ${LEAF_NAMES[entry.leaf_type]} ${entry.type} ${kg(entry.quantity)} กก. · คงเหลือ ${kg(entry.after)} กก.`);
}

// ---------- เริ่มต้นหน้า ----------
renderShell();                                  // ชื่อบทบาท + เมนู (FR-10)
bindLogout();
render();

if (!can('adjust_stock')) {
  // เจ้าหน้าที่ขาย: ดูตารางได้อย่างเดียว ไม่แสดงฟอร์มปรับสต็อก
  form.classList.add('hidden');
  const ro = $('readOnlyMsg');
  ro.classList.remove('hidden');
  showMsg(ro, 'info', `${ROLES[currentRole()]} ดูได้อย่างเดียว · ปรับสต็อกได้เฉพาะเจ้าหน้าที่คลังและ Admin`);
} else {
  form.addEventListener('input', () => {
    saveMsg.classList.add('hidden');
    if (reason.value.trim() !== '') markField('f-reason', 'reasonError', false);
    check();
  });
  form.addEventListener('submit', saveAdjustment);
  form.addEventListener('reset', () => {
    setTimeout(() => { markField('f-reason', 'reasonError', false); check(); });
  });
  $('resetBtn').addEventListener('click', () => saveMsg.classList.add('hidden'));
  check();
}
