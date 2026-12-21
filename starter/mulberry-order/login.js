/* =====================================================================
   login.js · S-01 เข้าสู่ระบบ (ตัวอย่างประกอบ Workshop)
   ตรวจชื่อผู้ใช้จากรายชื่อที่หน้า S-05 จัดการ แล้วพาไปหน้าแรกตามบทบาท
   ความปลอดภัย: ต้นแบบนี้ไม่เก็บตัวรหัสผ่าน ตรวจกับค่า hash ด้วย checkPassword() ใน common.js
                บัญชีตัวอย่างที่ยังไม่ได้ตั้งรหัสใช้รหัสสาธิต demo1234
                ระบบจริงต้องส่งรหัสไปตรวจกับค่า hash ที่ Backend เท่านั้น
                ห้ามเขียนรหัสผ่านจริงไว้ในโค้ดหน้าเว็บ
   ใช้ค่าคงที่ ไอคอน และตัวช่วยจาก common.js (โหลดก่อนไฟล์นี้)
   ===================================================================== */

// ---------- อ้างถึงส่วนต่าง ๆ บนหน้าจอ ----------
const $ = (id) => document.getElementById(id);
const form = $('loginForm');
const username = $('username');
const password = $('password');
const loginMsg = $('loginMsg');

function markInvalid(fieldId, invalid) {
  $(fieldId).classList.toggle('is-invalid', invalid);
}
function fail(message, focusEl) {
  loginMsg.classList.remove('hidden');
  showMsg(loginMsg, 'err', message);
  password.value = '';                          // ล้างรหัสทุกครั้งที่เข้าไม่สำเร็จ
  focusEl.focus();
}

// ---------- (2) กดเข้าสู่ระบบ ----------
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = username.value.trim().toLowerCase();
  const pw = password.value;

  // ช่องว่าง: บอกให้กรอก
  markInvalid('f-username', name === '');
  markInvalid('f-password', pw === '');
  if (name === '' || pw === '') {
    return fail('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน', name === '' ? username : password);
  }

  // (3) ไม่บอกว่าผิดที่ชื่อหรือรหัส เพื่อไม่ให้คนเดาชื่อผู้ใช้ได้
  const user = loadUsers().find((u) => u.username === name);
  let correct = false;
  try {
    correct = !!user && await checkPassword(user, pw);
  } catch (error) {
    return fail(error.message, password);       // เบราว์เซอร์คำนวณ hash ไม่ได้
  }
  if (!correct) {
    return fail('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', password);
  }
  // รหัสถูกแต่บัญชีถูกปิดใช้งาน (Admin ปิดไว้ที่หน้า S-05)
  if (!user.active) {
    return fail('บัญชีนี้ถูกปิดใช้งาน · ติดต่อ Admin', username);
  }

  startSession(user);
  // ยังใช้รหัสชั่วคราวที่ Admin ตั้งให้ → ตั้งรหัสใหม่ก่อน (S-01b)
  // ไม่ใช่ → หน้าแรกตามบทบาท: ขาย → S-02 · คลัง → S-04 · Admin → S-03
  location.href = user.must_change_password ? PASSWORD_PAGE : HOME_PAGE[user.role];
});

// เริ่มพิมพ์ใหม่: ล้างกรอบแดง (ข้อความผิดพลาดยังอยู่จนกดเข้าสู่ระบบอีกครั้ง)
form.addEventListener('input', (event) => {
  if (event.target === username) markInvalid('f-username', false);
  if (event.target === password) markInvalid('f-password', false);
});

// ---------- สาธิต: รายชื่อบัญชี กดแล้วกรอกให้ ----------
// บัญชีที่ยังใช้รหัสสาธิต: กรอกให้ทั้งชื่อและรหัส
// บัญชีที่มีรหัสของตัวเองแล้ว: กรอกให้แค่ชื่อ เพราะระบบไม่รู้รหัส (เก็บแค่ hash)
function renderDemo() {
  $('demoRows').innerHTML = loadUsers().map((u) => {
    const action = !u.active
      ? `<span class="pill pill-warn">${ICONS.lock}ปิดใช้งาน</span>`
      : u.password_hash
        ? `<button class="btn btn-sm" type="button" data-user="${esc(u.username)}">กรอกชื่อ</button>`
        : `<button class="btn btn-sm" type="button" data-user="${esc(u.username)}" data-demo>กรอกให้</button>`;
    return `<tr>
      <td>${esc(u.username)}</td>
      <td>${ROLES[u.role]}</td>
      <td>${action}</td>
    </tr>`;
  }).join('');
}
$('demoRows').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-user]');
  if (!button) return;
  const demo = button.hasAttribute('data-demo');
  username.value = button.dataset.user;
  password.value = demo ? DEMO_PASSWORD : '';
  markInvalid('f-username', false);
  markInvalid('f-password', false);
  loginMsg.classList.add('hidden');
  (demo ? form.querySelector('[type="submit"]') : password).focus();
});

// ---------- เริ่มต้นหน้า ----------
const session = getSession();
if (session && HOME_PAGE[session.role]) {
  // เข้าสู่ระบบอยู่แล้ว ไปหน้าแรกเลย (หรือหน้าตั้งรหัสใหม่ ถ้ายังไม่ได้ตั้ง)
  location.replace(session.must_change ? PASSWORD_PAGE : HOME_PAGE[session.role]);
} else {
  renderDemo();
  username.focus();
}
