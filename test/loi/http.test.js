import test from 'node:test';
import assert from 'node:assert/strict';
import { connect } from 'node:net';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { moApp, tho } from '../giup/app.js';

test('chỉ nhận đúng Host của máy này (chặn DNS rebinding)', async (t) => {
  const { cong } = await moApp(t);
  for (const host of ['trang-la.example.com', `trang-la.example.com:${cong}`, '127.0.0.1', `127.0.0.1:${cong + 1}`, `127.0.0.1.example.com:${cong}`, `127.0.0.1:${cong}@example.com`, `[::1]:${cong}`, `0.0.0.0:${cong}`, `localhost.:${cong}`]) {
    for (const duong of ['/', '/api/song', '/api/khoi-dong', '/api/sao-luu']) assert.equal((await tho(cong, { duong, dau: { host } })).status, 403, `${host} ${duong}`);
  }
  for (const host of [`127.0.0.1:${cong}`, `localhost:${cong}`, `LOCALHOST:${cong}`]) assert.equal((await tho(cong, { duong: '/api/song', dau: { host } })).status, 200, host);
});

test('trang lạ không đọc được, kể cả GET (Origin, Sec-Fetch-Site)', async (t) => {
  const { cong } = await moApp(t);
  const ma = async (dau) => (await tho(cong, { duong: '/api/khoi-dong', dau })).status;
  assert.equal(await ma({ origin: 'https://trang-la.example.com' }), 403);
  assert.equal(await ma({ origin: 'null' }), 403);
  assert.equal(await ma({ origin: `http://127.0.0.1:${cong + 1}` }), 403, 'app khác trên cùng máy');
  assert.equal(await ma({ 'sec-fetch-site': 'cross-site' }), 403);
  assert.equal(await ma({ 'sec-fetch-site': 'same-site' }), 403);
  assert.equal(await ma({ 'sec-fetch-site': 'same-origin', origin: `http://127.0.0.1:${cong}` }), 200);
  assert.equal(await ma({ 'sec-fetch-site': 'none' }), 200);
});

test('lệnh ghi cần đúng mã phiên và đúng kiểu JSON', async (t) => {
  const { app, cong } = await moApp(t);
  const than = JSON.stringify({ muc_an_toan: 9 });
  const goi = async (dau) => (await tho(cong, { method: 'PUT', duong: '/api/cai-dat', dau, than })).status;
  const json = { 'content-type': 'application/json' };
  assert.equal(await goi(json), 403);
  assert.equal(await goi({ ...json, 'x-ma-phien': '' }), 403);
  assert.equal(await goi({ ...json, 'x-ma-phien': 'a'.repeat(48) }), 403);
  assert.equal(await goi({ ...json, 'x-ma-phien': app.may.maThu.slice(0, -1) }), 403);
  assert.equal(await goi({ ...json, 'x-ma-phien': 'ế'.repeat(24).normalize('NFC').replace(/./g, 'z') }), 403);
  for (const kieu of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=x', '']) assert.equal(await goi({ 'content-type': kieu, 'x-ma-phien': app.may.maThu }), 415, kieu);
  assert.equal(app.caiDat.lay('muc_an_toan'), 4, 'chưa lệnh nào được lọt');
  assert.equal(await goi({ ...json, 'x-ma-phien': app.may.maThu }), 200);
  assert.equal(app.caiDat.lay('muc_an_toan'), 9);
});

test('mỗi lần mở app là một mã phiên khác', async (t) => {
  const a = await moApp(t);
  const b = await moApp(t);
  assert.notEqual(a.app.may.maThu, b.app.may.maThu);
  assert.ok(a.app.may.maThu.length >= 32);
});

test('không thoát được khỏi thư mục public, không đọc được tệp của app', async (t) => {
  const { cong } = await moApp(t);
  const duong = [
    '/../server.js', '/../package.json', '/..%2fserver.js', '/..%2Fpackage.json', '/%2e%2e/package.json', '/%2e%2e%2fpackage.json',
    '/..%5cpackage.json', '/..\\package.json', '/%5c..%5c..%5cpackage.json', '/x/../../package.json', '/x/..%2f..%2fpackage.json', '/..%252fpackage.json',
    '/....//package.json', '/%2fetc/passwd', '/C:/Windows/win.ini', '/c:%5cwindows%5cwin.ini', '/%00', '/index.html%00.png', '/index.html::$DATA',
    '/con', '/nul', '/CON.js', '/aux.txt', '/com1', '/lpt1.html', '/%', '/%zz', '/%c0%ae%c0%ae/package.json', '/../data/radar.db', '/../data/bi-mat.json',
  ];
  for (const d of duong) {
    const r = await tho(cong, { duong: d });
    assert.ok([400, 403, 404].includes(r.status), `${d} ra ${r.status}`);
    assert.ok(!r.chu.includes('radar-thuc-tap"') && !r.chu.includes('createServer'), d);
  }
  assert.equal((await tho(cong, { duong: '/' })).status, 200);
});

test('phục vụ tệp tĩnh: chỉ GET/HEAD, có đủ header chặn', async (t) => {
  const { cong } = await moApp(t);
  assert.equal((await tho(cong, { method: 'POST', duong: '/index.html' })).status, 405);
  const r = await tho(cong, { duong: '/' });
  const csp = r.dau['content-security-policy'];
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(csp, /unsafe|https?:/);
  assert.equal(r.dau['x-content-type-options'], 'nosniff');
  assert.equal(r.dau['access-control-allow-origin'], undefined);
  assert.equal((await tho(cong, { duong: '/api/song' })).dau['access-control-allow-origin'], undefined);
});

test('giao diện chịu được CSP: không script/style viết thẳng trong HTML, không tải từ ngoài', () => {
  const goc = join(import.meta.dirname, '../../public');
  for (const f of readdirSync(goc, { recursive: true }).filter((x) => /\.(html|js|css)$/.test(x))) {
    const s = readFileSync(join(goc, f), 'utf8');
    if (f.endsWith('.html')) {
      assert.doesNotMatch(s, /<script(?![^>]*\bsrc=)[^>]*>/i, `${f}: script viết thẳng`);
      assert.doesNotMatch(s, /<style|\sstyle=|\son[a-z]+=/i, `${f}: style hoặc on... viết thẳng`);
      assert.doesNotMatch(s, /(src|href)=["']?(https?:)?\/\//i, `${f}: tải từ ngoài`);
    }
    if (f.endsWith('.js')) assert.doesNotMatch(s, /\beval\(|new Function\(|\.outerHTML\s*=|insertAdjacentHTML|document\.write/, f);
    if (f.endsWith('.css')) assert.doesNotMatch(s, /@import|url\(\s*["']?(https?:)?\/\//i, f);
  }
});

test('thân hỏng, sai dạng, quá lớn: báo lỗi và app vẫn sống', async (t) => {
  const { app, cong, goi } = await moApp(t);
  const dau = { 'content-type': 'application/json', 'x-ma-phien': app.may.maThu };
  for (const than of ['{', 'null', '[]', '"a"', '1', '{"a":1}}', '\uFFFD']) assert.equal((await tho(cong, { method: 'PUT', duong: '/api/cai-dat', dau, than })).status, 400, than);
  // Quá lớn: hoặc nhận được 413, hoặc bị ngắt giữa chừng, nhưng không được treo hay sập.
  const lon = await tho(cong, { method: 'PUT', duong: '/api/cai-dat', dau, than: `{"a":"${'x'.repeat(200 * 1024 * 1024)}"}` }).then((r) => r.status, (e) => e.code);
  assert.ok([413, 'ECONNRESET', 'EPIPE'].includes(lon), String(lon));
  assert.equal((await goi('GET', '/api/song')).status, 200);
});

test('yêu cầu méo mó không làm sập app', async (t) => {
  const { cong, goi } = await moApp(t);
  const gui = (s) => new Promise((r) => {
    let ra = '';
    const c = connect(cong, '127.0.0.1', () => c.write(s));
    c.on('data', (d) => (ra += d));
    c.on('close', () => r(ra));
    c.on('error', () => r(ra));
    setTimeout(() => c.destroy(), 400);
  });
  const h = `Host: 127.0.0.1:${cong}\r\nConnection: close\r\n\r\n`;
  for (const s of ['GET /api/khoi-dong HTTP/1.0\r\n\r\n', 'GET /api/khoi-dong HTTP/1.1\r\nHost:\r\nConnection: close\r\n\r\n', `GET //[ HTTP/1.1\r\n${h}`, `GET /\\\\ HTTP/1.1\r\n${h}`, `GET http:// HTTP/1.1\r\n${h}`, `OPTIONS * HTTP/1.1\r\n${h}`, 'rác\r\n\r\n', `GET / HTTP/1.1\r\nHost: 127.0.0.1:${cong}\r\nHost: x\r\n\r\n`]) {
    const ra = await gui(s);
    assert.ok(!ra.includes('ma_phien'), s);
    assert.doesNotMatch(ra, /HTTP\/1\.1 500/, `lỗi 500 với: ${s.split('\r\n')[0]}`);
  }
  assert.equal((await goi('GET', '/api/song')).status, 200);
});

test('đường API lạ ra 404, sai cách gọi ra 405, id méo ra 4xx', async (t) => {
  const { goi } = await moApp(t);
  assert.equal((await goi('GET', '/api/khong-co')).status, 404);
  assert.equal((await goi('POST', '/api/song')).status, 405);
  assert.equal((await goi('DELETE', '/api/don/%zz')).status, 400);
  assert.equal((await goi('DELETE', '/api/don/1%2f2')).status, 404);
});
