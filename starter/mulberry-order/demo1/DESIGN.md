]# DESIGN.md · ระบบรับคำสั่งซื้อใบหม่อน

Design System ของระบบนี้ ใช้คู่กับไฟล์ `style.css`
ทุกหน้าจอ (S-01 ถึง S-05 และ S-01b) ต้องหน้าตาเป็นธีมเดียวกันตามไฟล์นี้

**วิธีใช้กับ AI:** แนบ `DESIGN.md` + `style.css` + Text Wireframe ของหน้าจอ ทุกครั้งที่สั่งสร้างหรือแก้หน้าจอ
และบอกว่า "ใช้ตัวแปรและคลาสใน style.css เท่านั้น ห้ามกำหนดสี ฟอนต์ ขนาด หรือเงาใหม่เอง"

---

## 1. กติกา (ต้องทำตามทุกข้อ)

1. ใช้สีจากตัวแปรใน `style.css` เท่านั้น เช่น `var(--primary)` ห้ามพิมพ์รหัสสีใหม่ใน HTML หรือ CSS อื่น
2. ฟอนต์ Anuphan ตัวเดียวทั้งระบบ · ตัวเลขยอดเงินใช้คลาส `num` หรือ `amount-value` ให้ตัวเลขกว้างเท่ากัน
3. ไม่มีเงา ไม่มีสีไล่ระดับ แยกส่วนด้วยเส้นขอบ 0.8px สี `--border`
4. มุม 8px สำหรับปุ่ม ช่องกรอก ข้อความสถานะ · 12px สำหรับการ์ดและตาราง
5. ปุ่มหลัก (`btn-primary` สีเขียวทึบ) ไม่เกิน 1 ปุ่มต่อหน้าจอ ปุ่มอื่นใช้ `btn`
6. ข้อความสถานะต้องมีไอคอนและคำเสมอ ห้ามบอกสถานะด้วยสีอย่างเดียว
7. ชี้เมาส์แล้วเปลี่ยนแค่สี ไม่ขยับ ไม่ขยาย (ใช้ transition 150ms ที่มีอยู่แล้ว)
8. ทุกหน้าใช้แถบบน (`topbar`) และเมนู (`menu`) ชุดเดียวกัน เมนูแสดงตามบทบาทในตารางสิทธิ์
9. ข้อความบนหน้าจอเป็นภาษาไทย สั้น ตรง ปุ่มเป็นคำกริยาที่บอกผล เช่น "บันทึกคำสั่งซื้อ" ไม่ใช่ "ตกลง"
10. บนมือถือ (กว้างไม่เกิน 640px) ช่องกรอกและการ์ดยอดเงินเรียงเป็นคอลัมน์เดียว (มีใน `style.css` แล้ว)
11. ไอคอนใช้ชุด Lucide (https://lucide.dev) แบบ SVG ฝังในหน้า ห้ามใช้ emoji
12. ใช้ข้อมูลสมมติเท่านั้น ห้ามใส่ชื่อ เบอร์โทร หรือรหัสผ่านจริง

---

## 2. Tokens: ค่าพื้นฐาน

### สี

| ตัวแปร | ค่า | ใช้กับ | ห้าม |
|---|---|---|---|
| `--brand` | #06C755 | แถบสีบนสุด โลโก้ | ห้ามใช้เป็นสีตัวอักษร (อ่านยาก) |
| `--primary` | #058739 | ปุ่มหลัก ตัวอักษรสีเขียว เมนูที่เลือก | |
| `--primary-hover` | #047A33 | ปุ่มหลักตอนชี้เมาส์ | |
| `--on-primary` | #FFFFFF | ตัวอักษรและไอคอนบนปุ่มหลักและโลโก้ | |
| `--blue` | #3579EA | ขอบช่องกรอกตอนกำลังพิมพ์ แถบสีครึ่งขวา | ห้ามใช้เป็นสีปุ่ม |
| `--ink` | #111111 | ตัวอักษรหลัก หัวข้อ ยอดเงิน | |
| `--text2` | #444444 | ป้ายช่องกรอก | |
| `--muted` | #666666 | คำอธิบาย หัวตาราง | |
| `--light` | #888888 | ข้อความตัวอย่างในช่องกรอก | ห้ามใช้กับข้อความสำคัญ |
| `--border` | #DFDFDF | เส้นขอบทุกชิ้น | |
| `--bg` | #F5F5F5 | พื้นหน้าจอ | |
| `--card` | #FFFFFF | การ์ด ช่องกรอก แถบบน | |
| `--surface` | #FAFAFA | หัวตาราง ช่องอ่านอย่างเดียว | |
| `--divider` | #E8E8E8 | เส้นคั่นแถวในตาราง | |
| `--err-field` | #FFF8F8 | พื้นช่องกรอกที่กรอกผิด | |

> ทำไมปุ่มใช้ `--primary` (#058739) ไม่ใช้ `--brand` (#06C755):
> ตัวอักษรขาวบน #058739 อ่านง่ายกว่ามาก (ความต่างสีประมาณ 4.6:1 เทียบกับ 2.3:1)

### สีสถานะ (พื้น / ขอบ / ตัวอักษร)

| สถานะ | ใช้เมื่อ | พื้น | ขอบ | ตัวอักษร | ไอคอน Lucide |
|---|---|---|---|---|---|
| สำเร็จ `ok` | สต็อกเพียงพอ ชำระมัดจำแล้ว | #EFFBF4 | #CDEBD9 | #058739 | circle-check |
| เตือน `warn` | สต็อกไม่พอ รอชำระมัดจำ | #FEF3C7 | #F3D98B | #92400E | triangle-alert |
| ผิดพลาด `err` | กรอกข้อมูลไม่ถูกต้อง ไม่มีสิทธิ์ | #FEE2E2 | #F5C2C2 | #991B1B | circle-x |
| ข้อมูล `info` | บันทึกแล้ว ระหว่างจัดส่ง | #EEF4FE | #C9DCFB | #1E5BC6 | info / truck |

### ตัวอักษร (Anuphan)

| ใช้กับ | ตัวแปร | ขนาด / น้ำหนัก | คลาส |
|---|---|---|---|
| หัวข้อหน้า | `--fs-page` | 26px / 700 | `page-title` |
| หัวข้อส่วน | `--fs-section` | 17px / 700 | `section-title` |
| ช่องกรอก ปุ่ม เมนู | `--fs-control` | 15px / 500–700 | (อยู่ในคลาสของแต่ละชิ้นแล้ว) |
| เนื้อหา ตาราง | `--fs-body` | 14px / 400 | (ค่าเริ่มต้นของหน้า) |
| ป้ายช่องกรอก หัวตาราง | `--fs-label` | 13px / 600 | `field label` |
| ยอดเงิน | `--fs-amount` | 34px / 800 | `amount-value` |

### ระยะ มุม เส้น

- ระยะ: `--space-1` 4px · `--space-2` 8px · `--space-3` 16px · `--space-4` 24px · `--space-5` 32px
- มุม: `--r-btn` 8px · `--r-card` 12px · `--r-pill` 999px
- เส้น: `--line` = 0.8px solid #DFDFDF
- เงา: ไม่มี ยกเว้นวงสีฟ้าจางรอบช่องกรอกตอนพิมพ์ (`--focus-ring`)

---

## 3. Components: ชิ้นส่วนที่ใช้ซ้ำ

### โครงหน้า (ทุกหน้า ยกเว้น S-01 และ S-01b)

```html
<header class="topbar">
  <span class="logo"><!-- ไอคอน Lucide: leaf --></span>
  <span class="app-name"><b>ระบบรับคำสั่งซื้อใบหม่อน</b><small>Mulberry Order</small></span>
  <span class="spacer"></span>
  <span class="user-chip">เจ้าหน้าที่ขาย</span>
  <!-- ปุ่มบนแถบบน: ไอคอน + คำใน .btn-label (มือถือเหลือแค่ไอคอน จึงต้องมี aria-label) -->
  <a class="btn btn-sm" href="change-password.html" aria-label="เปลี่ยนรหัสผ่าน"><!-- svg key --><span class="btn-label">เปลี่ยนรหัสผ่าน</span></a>
  <button class="btn btn-sm" type="button" aria-label="ออกจากระบบ"><!-- svg log-out --><span class="btn-label">ออกจากระบบ</span></button>
</header>
<nav class="menu" aria-label="เมนูหลัก">
  <a href="index.html" aria-current="page">รับคำสั่งซื้อ</a>
  <a href="orders.html">รายการคำสั่งซื้อ</a>
  <a href="stock.html">สต็อก</a>
</nav>
<main class="page">
  <h1 class="page-title">รับคำสั่งซื้อ</h1>
  <section class="card"> ... </section>
</main>
```

### โครงหน้า S-01 เข้าสู่ระบบ และ S-01b ตั้งรหัสผ่านใหม่ (ไม่มีแถบเมนู)

```html
<body data-public>            <!-- S-01: เปิดได้โดยไม่ต้องเข้าสู่ระบบ -->
<body data-password-page>     <!-- S-01b: ผู้ที่ยังใช้รหัสชั่วคราวเปิดได้หน้าเดียวนี้ -->
<main class="auth">
  <div class="auth-box">
    <div class="auth-brand">
      <span class="logo"><!-- ไอคอน Lucide: leaf --></span>
      <span class="app-name"><b>ระบบรับคำสั่งซื้อใบหม่อน</b><small>Mulberry Order</small></span>
    </div>
    <form class="card"> ... ช่องกรอก + ปุ่มหลัก 1 ปุ่ม ... </form>
  </div>
</main>
```

### ปุ่ม

```html
<button class="btn-primary" type="button">บันทึกคำสั่งซื้อ</button>  <!-- ปุ่มหลัก หน้าละ 1 ปุ่ม -->
<button class="btn" type="button">ล้างค่า</button>                   <!-- ปุ่มรอง -->
<button class="btn btn-sm" type="button">แก้ไข</button>             <!-- ปุ่มเล็กในตาราง -->
<div class="actions"> ...วางปุ่มเรียงกัน... </div>
```

### ช่องกรอก

```html
<div class="form-grid">                       <!-- 3 คอลัมน์ · มือถือเหลือ 1 -->
  <div class="field">
    <label for="qty">จำนวน (กก.)</label>
    <input id="qty" type="number" min="1" value="10">
  </div>
  <div class="field">
    <label for="stock">สต็อกปัจจุบัน (กก.)</label>
    <input id="stock" type="number" value="100" readonly>   <!-- อ่านอย่างเดียว -->
  </div>
  <div class="field is-invalid">                             <!-- กรอกผิด -->
    <label for="price">ราคา/กก. (บาท)</label>
    <input id="price" type="number" value="-5" aria-invalid="true">
    <span class="field-error">ราคาต้องมากกว่า 0</span>
  </div>
</div>

<!-- เงื่อนไขที่ติ๊กผ่านขณะพิมพ์ (S-01b) · ยังไม่ผ่าน = svg circle · ผ่าน = svg circle-check + .is-met -->
<ul class="checklist">
  <li class="is-met"><!-- svg circle-check -->ยาวอย่างน้อย 8 ตัว</li>
  <li><!-- svg circle -->มีทั้งตัวอักษรและตัวเลข</li>
</ul>

<!-- เลือกแบบปุ่มติดกัน -->
<div class="field">
  <span class="label">ชนิดใบ</span>
  <div class="segmented">
    <input type="radio" name="leaf" id="leaf-young" checked><label for="leaf-young">ใบอ่อน</label>
    <input type="radio" name="leaf" id="leaf-old"><label for="leaf-old">ใบแก่</label>
  </div>
</div>
```

### ข้อความสถานะ (ไอคอน + คำ)

```html
<div class="msg msg-ok"><!-- svg circle-check --><span>สต็อกเพียงพอ · หลังจองเหลือ 90 กก.</span></div>
<div class="msg msg-warn"><!-- svg triangle-alert --><span>สต็อกไม่พอ ต้องจัดหาเพิ่ม 10 กก.</span></div>
<div class="msg msg-err"><!-- svg circle-x --><span>กรอกข้อมูลไม่ถูกต้อง</span></div>
<div class="msg msg-info"><!-- svg info --><span>บันทึกแล้ว ORD-004</span></div>
```

### การ์ดยอดเงิน

```html
<div class="amounts">
  <div class="amount"><span class="amount-label">ยอดคำสั่งซื้อ</span><b class="amount-value">฿500.00</b></div>
  <div class="amount"><span class="amount-label">มัดจำ 50%</span><b class="amount-value">฿250.00</b></div>
  <div class="amount"><span class="amount-label">ยอดคงเหลือ</span><b class="amount-value">฿250.00</b></div>
</div>
```

### ตาราง + ป้ายสถานะ

```html
<div class="table-wrap">
  <table class="table">
    <thead><tr><th>เลขที่</th><th>ลูกค้า</th><th class="num">ยอดรวม</th><th>สถานะ</th><th></th></tr></thead>
    <tbody>
      <tr>
        <td>ORD-001</td><td>ลูกค้า ก</td><td class="num">500</td>
        <td><span class="pill pill-ok"><!-- svg --> ชำระมัดจำแล้ว</span></td>
        <td><button class="btn btn-sm" type="button">เปลี่ยนสถานะ</button></td>
      </tr>
    </tbody>
  </table>
</div>
```

---

## 4. หน้าจอ ↔ ชิ้นส่วน ↔ บทบาท

| หน้าจอ | ชิ้นส่วนหลัก | เมนูที่แสดง / ใครเห็น |
|---|---|---|
| S-01 เข้าสู่ระบบ | auth, card, field, btn-primary, msg-err | ไม่มีเมนู · ทุกบทบาท · ขาย → S-02, คลัง → S-04, Admin → S-03 · ยังใช้รหัสชั่วคราว → S-01b |
| S-01b ตั้งรหัสผ่านใหม่ | auth, card, field, checklist, msg-info, btn-primary | ไม่มีเมนู · ทุกบทบาท · บังคับเมื่อ Admin เพิ่มผู้ใช้/รีเซ็ตรหัส หรือกด "เปลี่ยนรหัสผ่าน" บนแถบบน |
| S-02 รับคำสั่งซื้อ | topbar, menu, form-grid, segmented, msg, amounts, btn-primary | ขาย · Admin |
| S-03 รายการคำสั่งซื้อ | topbar, menu, form-grid (ค้นหา), table, pill, btn-sm | ทุกบทบาท · ปุ่ม [รับเงิน] ขาย/Admin · [เปลี่ยนสถานะ] คลัง/Admin |
| S-04 สต็อกใบหม่อน | topbar, menu, table, form-grid, btn-primary, msg-warn | คลัง · Admin · ขายดูตารางได้อย่างเดียว |
| S-05 จัดการผู้ใช้ | topbar, menu, table, form-grid, btn-primary, msg-info | Admin เท่านั้น |

เมนูตามบทบาท: ขาย = รับคำสั่งซื้อ · รายการคำสั่งซื้อ · สต็อก | คลัง = รายการคำสั่งซื้อ · สต็อก | Admin = ทุกเมนู + ผู้ใช้

---

## 5. ตรวจผลงานที่ AI สร้างก่อนรับ

- [ ] หน้าลิงก์ `style.css` และไม่มี `<style>` หรือ `style="color:..."` ที่ตั้งสีเอง
- [ ] ไม่มีรหัสสี (#xxxxxx) ใหม่นอกเหนือจากตารางในข้อ 2
- [ ] มีปุ่มหลักสีเขียวไม่เกิน 1 ปุ่ม
- [ ] ข้อความสถานะทุกอันมีไอคอนและคำ
- [ ] ส่วนประกอบครบตามหมายเลขใน Text Wireframe และไม่มีช่องหรือปุ่มที่เพิ่มเอง
- [ ] เมนูและปุ่มตรงกับบทบาทในตารางสิทธิ์
- [ ] ลองย่อหน้าจอให้แคบเท่ามือถือ ช่องกรอกเรียงเป็นคอลัมน์เดียว ไม่มีอะไรล้นจอ
