/* =====================================================================
   change-password.js · S-01b ตั้งรหัสผ่านใหม่ (ตัวอย่างประกอบ Workshop)
   ตรวจรหัสเดิม → ตรวจเงื่อนไขรหัสใหม่ → เก็บ salt + hash ใหม่ → ยกเลิกสถานะ "รอเปลี่ยนรหัส"
   ความปลอดภัย: ไม่เก็บตัวรหัสผ่าน (ดู setPassword / checkPassword ใน common.js)
                ระบบจริงต้องส่งรหัสไปตรวจและ hash ที่ Backend เท่านั้น
   ใช้ค่าคงที่ ไอคอน และตัวช่วยจาก common.js (โหลดก่อนไฟล์นี้)
   ===================================================================== */

// ---------- อ้างถึงส่วนต่าง ๆ บนหน้าจอ ----------
const $ = (id) => document.getElementById(id);
const form = $('pwForm');
const current = $('current');
const newPw = $('newPw');
const confirmPw = $('confirmPw');
const session = getSession();               // common.js พาไปหน้า S-01 แล้วถ้ายังไม่เข้าสู่ระบบ
const forced = !!(session && session.must_change);

function setError(name, message) {
  $('f-' + name).classList.toggle('is-invalid', !!message);
  $(name + 'Error').classList.toggle('hidden', !message);
  $(name + 'Error').textContent = message || '';
}
function clearErrors() {
  ['current', 'newPw', 'confirmPw'].forEach((name) => setError(name, ''));
}

// ---------- (3) เงื่อนไขรหัสใหม่: ติ๊กผ่านทีละข้อขณะพิมพ์ ----------
function checkRules() {
  const rules = passwordRules(newPw.value, session.username, current.value);
  document.querySelectorAll('#pwRules li').forEach((li) => {
    const met = rules[li.dataset.rule];
    li.classList.toggle('is-met', met);
    li.firstElementChild.innerHTML = met ? ICONS.ok : ICONS.circle;
  });
  return Object.values(rules).every(Boolean);
}

// ---------- (4) บันทึกรหัสผ่านใหม่ ----------
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearErrors();

  let firstBad = null;
  const bad = (name, message) => { setError(name, message); firstBad = firstBad || $(name); };
  if (current.value === '') bad('current', forced ? 'กรุณากรอกรหัสผ่านชั่วคราว' : 'กรุณากรอกรหัสผ่านปัจจุบัน');
  if (newPw.value === '') bad('newPw', 'กรุณากรอกรหัสผ่านใหม่');
  else if (!checkRules()) bad('newPw', 'รหัสผ่านใหม่ยังไม่ผ่านเงื่อนไขด้านล่าง');
  if (confirmPw.value === '') bad('confirmPw', 'กรุณากรอกรหัสผ่านใหม่อีกครั้ง');
  else if (confirmPw.value !== newPw.value) bad('confirmPw', 'รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน');
  if (firstBad) return firstBad.focus();

  // บัญชีถูกปิดใช้งานระหว่างนี้ → ออกจากระบบ
  const users = loadUsers();
  const user = users.find((u) => u.username === session.username);
  if (!user || !user.active) {
    endSession();
    return location.replace('login.html');
  }

  try {
    // (2) ยืนยันว่าเป็นเจ้าของบัญชี ก่อนยอมให้เปลี่ยนรหัส
    if (!(await checkPassword(user, current.value))) {
      current.value = '';
      setError('current', forced ? 'รหัสผ่านชั่วคราวไม่ถูกต้อง' : 'รหัสผ่านปัจจุบันไม่ถูกต้อง');
      checkRules();
      return current.focus();
    }
    await setPassword(user, newPw.value);     // salt ใหม่ + hash ใหม่ รหัสเดิมใช้ไม่ได้ทันที
  } catch (error) {
    return setError('current', error.message);
  }
  user.must_change_password = false;
  saveUsers(users);
  passwordChanged();                          // session: ไม่ต้องบังคับตั้งรหัสแล้ว

  // (5) แจ้งผล แล้วให้กดไปหน้าแรกเอง
  form.reset();
  form.classList.add('hidden');
  $('doneCard').classList.remove('hidden');
  showMsg($('doneMsg'), 'ok', 'ตั้งรหัสผ่านใหม่แล้ว · ครั้งถัดไปใช้รหัสนี้เข้าสู่ระบบ');
  $('homeLink').focus();
});

form.addEventListener('input', (event) => {
  if (event.target.id) setError(event.target.id, '');   // เริ่มแก้ช่องไหน ล้างข้อความผิดของช่องนั้น
  if (event.target === newPw || event.target === current) checkRules();
});

// ---------- เริ่มต้นหน้า ----------
if (session && ROLES[session.role]) {
  const home = HOME_PAGE[session.role];
  const homeName = MENU.find((item) => item.href === home).text;
  $('who').textContent = `บัญชี ${session.username} · ${ROLES[session.role]}`;
  $('homeLink').href = home;
  $('homeLink').innerHTML = ICONS.arrow + '<span></span>';
  $('homeLink').lastChild.textContent = `ไปหน้า${homeName}`;
  $('cancelLink').href = home;

  if (forced) {
    // (1) ถูกบังคับ: ไปหน้าอื่นไม่ได้จนกว่าจะตั้งรหัสใหม่ จึงมีแค่ปุ่มออกจากระบบ
    $('forceMsg').classList.remove('hidden');
    showMsg($('forceMsg'), 'info', 'บัญชีนี้ใช้รหัสผ่านชั่วคราวที่ Admin ตั้งให้ · ตั้งรหัสผ่านใหม่ก่อนเริ่มใช้งาน');
    $('currentLabel').textContent = 'รหัสผ่านชั่วคราว';
    $('logoutBtn').classList.remove('hidden');
    bindLogout();
  } else {
    $('cancelLink').classList.remove('hidden');
  }
  checkRules();
  current.focus();
}
