/* =====================================================================
   users.js · S-05 จัดการผู้ใช้และสิทธิ์ (ตัวอย่างประกอบ Workshop)
   Admin เพิ่มผู้ใช้ เปลี่ยนบทบาท รีเซ็ตรหัสผ่าน และเปิด/ปิดใช้งาน
   กติกา: 1 คน = 1 บทบาท · ปิดใช้งานแทนการลบ · ต้องมี Admin ที่ใช้งานอย่างน้อย 1 คน
   ความปลอดภัย: ไม่เก็บตัวรหัสผ่าน เก็บแค่ salt + hash ของรหัสชั่วคราว (setPassword ใน common.js)
                และ must_change_password = true ให้ผู้ใช้ตั้งรหัสใหม่ที่หน้า S-01b
                ระบบจริงต้อง hash ที่ Backend และตรวจสิทธิ์ที่ Backend
   ใช้ค่าคงที่ ไอคอน และตัวช่วยจาก common.js (โหลดก่อนไฟล์นี้)
   ===================================================================== */

const USERNAME_RULE = /^[a-z0-9_]{3,20}$/;

// ---------- อ้างถึงส่วนต่าง ๆ บนหน้าจอ ----------
const $ = (id) => document.getElementById(id);
const form = $('userForm');
const username = $('username');
const role = $('role');
const password = $('password');
const resultMsg = $('resultMsg');
let editing = null;     // null = โหมดเพิ่มผู้ใช้ · 'sale01' = กำลังแก้ไขผู้ใช้นี้

// loadUsers() / saveUsers() อยู่ใน common.js เพราะหน้า S-01 ใช้ด้วย
// Admin คนสุดท้ายที่ยังใช้งาน: ห้ามปิดใช้งาน และห้ามเปลี่ยนเป็นบทบาทอื่น
function isLastAdmin(user, users) {
  const activeAdmins = users.filter((u) => u.role === 'admin' && u.active).length;
  return user.role === 'admin' && user.active && activeAdmins === 1;
}

// ---------- ตัวช่วยฟอร์ม ----------
function setError(name, message) {
  $('f-' + name).classList.toggle('is-invalid', !!message);
  $(name + 'Error').classList.toggle('hidden', !message);
  $(name + 'Error').textContent = message || '';
}
function clearErrors() {
  ['username', 'role', 'password'].forEach((name) => setError(name, ''));
}
function passwordProblem() {
  if (password.value === '') return 'กรุณากรอกรหัสผ่านชั่วคราว';
  if (password.value.length < PASSWORD_MIN) return `รหัสผ่านต้องยาวอย่างน้อย ${PASSWORD_MIN} ตัว`;
  return '';
}
function report(type, message) {
  resultMsg.classList.remove('hidden');
  showMsg(resultMsg, type, message);
}

// สลับโหมดฟอร์ม: เพิ่มผู้ใช้ ↔ แก้ไขผู้ใช้
function setMode(user) {
  editing = user ? user.username : null;
  form.reset();
  clearErrors();
  $('formTitle').textContent = user ? `แก้ไขผู้ใช้ ${user.username}` : 'เพิ่มผู้ใช้';
  username.readOnly = !!user;
  username.value = user ? user.username : '';
  role.value = user ? user.role : '';
  $('usernameHelp').textContent = user ? 'เปลี่ยนชื่อผู้ใช้ไม่ได้' : 'a–z, 0–9 หรือ _ ยาว 3–20 ตัว';
  $('passwordHelp').textContent = user
    ? 'กรอกเมื่อต้องการรีเซ็ตรหัสผ่าน แล้วกดปุ่มรีเซ็ต'
    : 'ผู้ใช้ต้องเปลี่ยนเมื่อเข้าสู่ระบบครั้งแรก';
  $('submitIcon').innerHTML = user ? ICONS.ok : ICONS.plus;
  $('submitText').textContent = user ? 'บันทึกการแก้ไข' : 'เพิ่มผู้ใช้';
  $('resetPwBtn').classList.toggle('hidden', !user);
  $('resetPwBtn').innerHTML = ICONS.key + 'รีเซ็ตรหัสผ่าน';
  $('cancelBtn').textContent = user ? 'ยกเลิก' : 'ล้างค่า';
}

// ---------- (1) ตารางผู้ใช้ ----------
function render() {
  const users = loadUsers();
  $('userRows').innerHTML = users.map((u) => {
    const status = (u.active
      ? `<span class="pill pill-ok">${ICONS.ok}ใช้งาน</span>`
      : `<span class="pill pill-warn">${ICONS.lock}ปิดใช้งาน</span>`)
      + (u.must_change_password ? ` <span class="pill pill-info">${ICONS.key}รอเปลี่ยนรหัส</span>` : '');
    const toggle = isLastAdmin(u, users) ? ''      // Admin คนสุดท้าย ไม่มีปุ่มปิดใช้งาน
      : `<button class="btn btn-sm" type="button" data-act="toggle" data-user="${esc(u.username)}">${u.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}</button>`;
    return `<tr>
      <td>${esc(u.username)}</td>
      <td>${ROLES[u.role]}</td>
      <td>${status}</td>
      <td>
        <button class="btn btn-sm" type="button" data-act="edit" data-user="${esc(u.username)}">${ICONS.pencil}แก้ไข</button>
        ${toggle}
      </td>
    </tr>`;
  }).join('');
}

// ---------- ปุ่มในตาราง: แก้ไข / ปิดใช้งาน / เปิดใช้งาน ----------
$('userRows').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-act]');
  if (!button || !can('manage_users')) return;
  const users = loadUsers();
  const user = users.find((u) => u.username === button.dataset.user);
  if (!user) return;

  if (button.dataset.act === 'edit') {
    resultMsg.classList.add('hidden');
    setMode(user);
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    role.focus({ preventScroll: true });
    return;
  }

  // ปิด/เปิดใช้งาน (ไม่ลบ เพื่อให้ประวัติที่ผู้ใช้คนนี้บันทึกไว้ยังตรวจย้อนหลังได้)
  if (user.active && isLastAdmin(user, users)) return;
  user.active = !user.active;
  user.updated_at = new Date().toISOString();
  saveUsers(users);
  report(user.active ? 'ok' : 'warn', user.active
    ? `เปิดใช้งาน ${user.username} แล้ว · เข้าสู่ระบบได้ตามบทบาท ${ROLES[user.role]}`
    : `ปิดใช้งาน ${user.username} แล้ว · เข้าสู่ระบบไม่ได้จนกว่าจะเปิดใช้งาน`);
  render();
});

// ---------- (3) ปุ่มหลัก: เพิ่มผู้ใช้ / บันทึกการแก้ไข ----------
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!can('manage_users')) return;            // ตรวจสิทธิ์ซ้ำก่อนบันทึก (SRS 6.10)
  clearErrors();
  const users = loadUsers();

  if (editing) {
    const user = users.find((u) => u.username === editing);
    if (!role.value) return setError('role', 'กรุณาเลือกบทบาท');
    if (role.value === user.role) return report('info', `${user.username} ใช้บทบาท ${ROLES[user.role]} อยู่แล้ว ไม่มีการเปลี่ยนแปลง`);
    if (isLastAdmin(user, users)) return setError('role', 'ต้องมี Admin ที่ใช้งานอย่างน้อย 1 คน');
    user.role = role.value;                      // 1 คน = 1 บทบาท
    user.updated_at = new Date().toISOString();
    saveUsers(users);
    setMode(null);
    render();
    // (4) ข้อความตาม Wireframe
    return report('ok', `เปลี่ยนบทบาท ${user.username} เป็น ${ROLES[user.role]} แล้ว · มีผลเมื่อเข้าสู่ระบบครั้งถัดไป`);
  }

  // โหมดเพิ่มผู้ใช้
  const name = username.value.trim().toLowerCase();
  let ok = true;
  if (name === '') { setError('username', 'กรุณากรอกชื่อผู้ใช้'); ok = false; }
  else if (!USERNAME_RULE.test(name)) { setError('username', 'ชื่อผู้ใช้ไม่ตรงเงื่อนไขด้านล่าง'); ok = false; }
  else if (users.some((u) => u.username === name)) { setError('username', `มีผู้ใช้ ${name} อยู่แล้ว`); ok = false; }
  if (!role.value) { setError('role', 'กรุณาเลือกบทบาท'); ok = false; }
  const pwProblem = passwordProblem();
  if (pwProblem) { setError('password', pwProblem); ok = false; }
  if (!ok) return;

  // เก็บ hash ของรหัสชั่วคราว (ไม่เก็บตัวรหัส) และบังคับตั้งรหัสใหม่เมื่อเข้าครั้งแรก
  const user = { username: name, role: role.value, active: true, must_change_password: true,
                 created_at: new Date().toISOString() };
  try {
    await setPassword(user, password.value);
  } catch (error) {
    return report('err', error.message);
  }
  users.push(user);
  saveUsers(users);
  setMode(null);
  render();
  report('ok', `เพิ่มผู้ใช้ ${name} (${ROLES[user.role]}) แล้ว · แจ้งรหัสผ่านชั่วคราวให้ผู้ใช้ ระบบจะให้ตั้งรหัสใหม่เมื่อเข้าสู่ระบบครั้งแรก`);
});

// ---------- (3) รีเซ็ตรหัสผ่าน (โหมดแก้ไข) ----------
$('resetPwBtn').addEventListener('click', async () => {
  if (!can('manage_users') || !editing) return;
  clearErrors();
  const pwProblem = passwordProblem();
  if (pwProblem) { setError('password', pwProblem); password.focus(); return; }

  const users = loadUsers();
  const user = users.find((u) => u.username === editing);
  try {
    await setPassword(user, password.value);    // รหัสเดิมใช้ไม่ได้ทันที
  } catch (error) {
    return report('err', error.message);
  }
  user.must_change_password = true;
  user.updated_at = new Date().toISOString();
  saveUsers(users);
  password.value = '';
  render();
  report('ok', `รีเซ็ตรหัสผ่าน ${user.username} แล้ว · ใช้รหัสชั่วคราวเข้าสู่ระบบ แล้วตั้งรหัสใหม่ทันที`);
});

$('cancelBtn').addEventListener('click', () => {
  resultMsg.classList.add('hidden');
  setMode(null);
});
form.addEventListener('input', (event) => {
  if (event.target.id) setError(event.target.id, '');   // เริ่มแก้ช่องไหน ล้างข้อความผิดของช่องนั้น
});

// ---------- เริ่มต้นหน้า ----------
renderShell();                                  // ชื่อบทบาท + เมนู (FR-10)

if (!can('manage_users')) {
  // บทบาทอื่น: ไม่แสดงข้อมูลผู้ใช้เลย
  document.querySelectorAll('[data-admin-only]').forEach((el) => el.classList.add('hidden'));
  const access = $('accessMsg');
  access.classList.remove('hidden');
  showMsg(access, 'err', `ไม่มีสิทธิ์ใช้หน้านี้ · จัดการผู้ใช้ได้เฉพาะ Admin`);
  bindLogout();
} else {
  bindLogout();
  setMode(null);
  render();
}
