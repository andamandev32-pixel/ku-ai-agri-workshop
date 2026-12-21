// ตรวจ PIN ฝั่งเซิร์ฟเวอร์ (Vercel Routing Middleware) ก่อนเปิดทุกไฟล์ในเว็บนี้
// PIN ไม่อยู่ในหน้าเว็บ ผู้ใช้จึงหาจาก View Source ไม่ได้
export const config = { matcher: '/:path*' };

const PIN = '10210';
const COOKIE = 'ku_prep_pin';
const TOKEN = 'v1-7f3c9a2e4b81';   // ค่าที่เก็บในคุกกี้หลังใส่ PIN ถูก (เปลี่ยนค่านี้ = ทุกคนต้องใส่ PIN ใหม่)
const MAX_AGE = 60 * 60 * 24 * 30; // จำไว้ 30 วัน

const pass = () => new Response(null, { headers: { 'x-middleware-next': '1' } });

export default async function middleware(req) {
  const url = new URL(req.url);
  const cookies = (req.headers.get('cookie') || '').split(/;\s*/);
  if (cookies.includes(`${COOKIE}=${TOKEN}`)) return pass();

  if (url.pathname === '/favicon.ico') return new Response(null, { status: 404 });

  if (req.method === 'POST' && url.pathname === '/unlock') {
    let pin = '';
    try { pin = String((await req.formData()).get('pin') || '').trim(); } catch (e) {}
    if (pin === PIN) {
      return new Response(null, {
        status: 303,
        headers: {
          Location: '/',
          'Set-Cookie': `${COOKIE}=${TOKEN}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
          'Cache-Control': 'no-store',
        },
      });
    }
    await new Promise(r => setTimeout(r, 800)); // หน่วงเล็กน้อยเมื่อใส่ผิด
    return pinPage(true);
  }
  return pinPage(false);
}

function pinPage(wrong) {
  return new Response(PAGE.replace('{{ERR}}', wrong ? ERR : ''), {
    status: wrong ? 401 : 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

const ERR = `<p class="err" role="alert"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>PIN ไม่ถูกต้อง ลองอีกครั้ง</p>`;

const PAGE = `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>ใส่ PIN เพื่อเปิดเช็กลิสต์ | Farm Mechanics KU</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anuphan:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{--bg:#F5F5F5;--card:#FFFFFF;--ink:#111111;--ink2:#444444;--ink3:#666666;--line:#DFDFDF;--green:#06C755;--green-t:#058739;--warn:#B3261E;--warn-bg:#FDECEA}
@media (prefers-color-scheme:dark){:root{--bg:#14171A;--card:#23282D;--ink:#F5F5F5;--ink2:#D0D4D8;--ink3:#A7AEB5;--line:#343B42;--green-t:#3FD97F;--warn:#FF8A80;--warn-bg:#3A2222}}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{font-family:'Anuphan',system-ui,sans-serif;background:var(--bg);color:var(--ink);display:flex;align-items:center;justify-content:center;padding:24px}
.card{width:100%;max-width:400px;background:var(--card);border:.8px solid var(--line);border-radius:12px;padding:32px 28px}
.brand{display:flex;align-items:center;gap:10px;margin-bottom:24px}
.logo{width:36px;height:36px;border-radius:8px;background:var(--green);display:flex;align-items:center;justify-content:center}
.logo svg{width:20px;height:20px;stroke:#fff;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.brand b{display:block;font-size:15px;font-weight:700}
.brand span{display:block;font-size:12px;color:var(--ink3)}
h1{font-size:22px;font-weight:700;margin:0 0 6px}
p.sub{margin:0 0 22px;color:var(--ink2);font-size:15px;line-height:1.6}
label{display:block;font-size:14px;font-weight:600;margin-bottom:8px}
input{width:100%;font:inherit;font-size:26px;font-weight:600;letter-spacing:.35em;text-align:center;font-variant-numeric:tabular-nums;padding:12px;border:.8px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);outline:none;transition:border-color .15s}
input:focus{border-color:var(--green-t)}
button{margin-top:16px;width:100%;font:inherit;font-size:16px;font-weight:600;padding:13px;border:0;border-radius:8px;background:var(--green);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:background-color .15s}
button:hover{background:#05B34C}
button svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.err{display:flex;align-items:center;gap:8px;margin:0 0 16px;padding:10px 12px;border-radius:8px;background:var(--warn-bg);color:var(--warn);font-size:14px;font-weight:600}
.err svg{width:18px;height:18px;flex:none;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.foot{margin-top:20px;font-size:13px;color:var(--ink3);line-height:1.6}
</style>
</head>
<body>
<main class="card">
  <div class="brand">
    <div class="logo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg></div>
    <div><b>Farm Mechanics KU</b><span>AI-Assisted Agricultural Information System Development</span></div>
  </div>
  <h1>เช็กลิสต์เตรียมตัวก่อนวันเรียน</h1>
  <p class="sub">ใส่ PIN ที่ได้รับจากผู้สอน เพื่อเปิดเช็กลิสต์</p>
  {{ERR}}
  <form method="post" action="/unlock">
    <label for="pin">PIN</label>
    <input id="pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="10" autocomplete="off" required autofocus>
    <button type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>เปิดเช็กลิสต์</button>
  </form>
  <p class="foot">ใส่ครั้งเดียว เบราว์เซอร์นี้จะจำไว้ 30 วัน · ไม่มี PIN ให้ถามผู้สอน</p>
</main>
</body>
</html>`;
