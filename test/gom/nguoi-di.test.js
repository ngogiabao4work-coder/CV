import test from 'node:test';
import assert from 'node:assert/strict';
import { BiChan, DaDung, DuTrang, LoiTrang, duocDi, lyDoChan, ngu, taoNguoiDi } from '../../src/gom/nguoi-di.js';

const tra = (than, status = 200, headers = {}) => new Response(status >= 300 && status < 400 ? null : than, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...headers } });
let soTrang = 0;
/** Mỗi bài thử một tên trang riêng, vì giờ gọi gần nhất dùng chung cho cả app. */
const trangMoi = () => `https://thu${++soTrang}.example`;
const tao = (goi, khac = {}) => {
  const ngh = [];
  return { ngh, di: taoNguoiDi({ ten: 'Trang Thử', goi, ngu: async (ms) => void ngh.push(ms), ...khac }) };
};

test('hai lần gọi cùng một trang cách nhau ít nhất 3 giây, kể cả khi đặt nhịp ngắn hơn', async () => {
  const g = trangMoi();
  const { di, ngh } = tao(async () => tra('<h1>ok</h1>'), { nghi: [0, 1] });
  await di.trang(`${g}/1`);
  await di.trang(`${g}/2`);
  await di.trang(`${g}/3`);
  assert.equal(ngh.length, 2);
  assert.ok(ngh[0] >= 2900 && ngh[1] >= 5900, String(ngh));
});

test('hai người đi khác nhau vẫn chung nhịp trên cùng một trang', async () => {
  const g = trangMoi();
  const a = tao(async () => tra('a'));
  const b = tao(async () => tra('b'));
  await a.di.trang(`${g}/1`);
  await b.di.trang(`${g.replace('https://', 'https://www.')}/1`);
  assert.ok(b.ngh[0] >= 2900);
});

test('đủ số trang thì dừng êm', async () => {
  const g = trangMoi();
  const { di } = tao(async () => tra('a'), { toiDa: 2 });
  await di.trang(`${g}/1`);
  await di.trang(`${g}/2`);
  await assert.rejects(di.trang(`${g}/3`), DuTrang);
  assert.equal(di.soLan, 2);
});

test('bị chặn: 401, 403, 429, trang kiểm tra, đòi đăng nhập đều dừng ngay, không thử lại', async () => {
  const kiemTra = '<!DOCTYPE html><html><head><title>Just a moment...</title></head><body><script>window._cf_chl_opt={}</script></body></html>';
  const ca = [
    [() => tra('', 401), /đăng nhập/],
    [() => tra('', 403), /403/],
    [() => tra('', 429), /429/],
    [() => tra(kiemTra, 200), /người thật/],
    [() => tra(kiemTra, 503), /người thật/],
    [() => tra('', 503, { 'cf-mitigated': 'challenge' }), /người thật/],
    [(u) => (u.endsWith('/ds') ? tra('', 302, { location: '/login?next=ds.html' }) : tra('<html><h1>Đăng nhập</h1></html>')), /đòi đăng nhập/],
  ];
  for (const [goi, cau] of ca) {
    let lan = 0;
    const { di } = tao(async (u) => (lan++, goi(u)));
    await assert.rejects(di.trang(`${trangMoi()}/ds`), (e) => e instanceof BiChan && cau.test(e.message) && /Trang Thử/.test(e.message));
    assert.ok(lan <= 2);
    assert.equal(di.soLan, 1);
  }
});

test('trang tin bình thường có nhắc captcha trong mã thì không coi là bị chặn', () => {
  const than = '<!doctype html><html><title>Thực tập sinh kho</title><h1>Thực tập sinh kho</h1><div class="g-recaptcha"></div></html>';
  assert.equal(lyDoChan({ ten: 'X', status: 200, than, url: 'https://a.example/1', url_xin: 'https://a.example/1' }), null);
  assert.equal(lyDoChan({ ten: 'X', status: 200, than, url: 'https://a.example/viec/author-login-kho', url_xin: 'https://a.example/1' }), null);
});

test('không vào máy mình hay mạng trong nhà, kể cả qua chuyển hướng', async () => {
  for (const u of ['http://127.0.0.1:4180/api/tin', 'http://localhost/', 'http://192.168.1.1/', 'http://10.0.0.2/', 'http://172.20.0.1/', 'http://169.254.169.254/', 'http://[::1]/', 'http://may-in/', 'http://2130706433/', 'file:///etc/passwd', 'ftp://a.example/', 'khong phai link']) assert.equal(duocDi(u), false, u);
  assert.equal(duocDi('https://vieclam.example/a'), true);
  let lan = 0;
  const { di } = tao(async () => (lan++, tra('', 302, { location: 'http://127.0.0.1:4180/api/tin' })));
  await assert.rejects(di.trang(`${trangMoi()}/a`), LoiTrang);
  assert.equal(lan, 1);
});

test('chuyển hướng: theo tới nơi, trả địa chỉ cuối; vòng vòng thì bỏ', async () => {
  const g = trangMoi();
  const { di } = tao(async (u) => (u.endsWith('/1') ? tra('', 301, { location: '/2' }) : tra('<p>tới</p>')));
  assert.deepEqual(await di.trang(`${g}/1`), { than: '<p>tới</p>', url: `${g}/2` });
  const v = tao(async (u) => tra('', 302, { location: u }));
  await assert.rejects(v.di.trang(`${trangMoi()}/a`), /vòng vòng/);
});

test('máy chủ lỗi hoặc rớt mạng thì thử lại đúng một lần; 404 thì không', async () => {
  let lan = 0;
  const a = tao(async () => (++lan === 1 ? tra('', 502) : tra('<p>ok</p>')));
  assert.equal((await a.di.trang(`${trangMoi()}/a`)).than, '<p>ok</p>');
  lan = 0;
  const b = tao(async () => {
    lan++;
    throw new TypeError('fetch failed');
  });
  await assert.rejects(b.di.trang(`${trangMoi()}/a`), (e) => e instanceof LoiTrang && /Kiểm tra mạng/.test(e.message));
  assert.equal(lan, 2);
  lan = 0;
  const c = tao(async () => (lan++, tra('', 404)));
  await assert.rejects(c.di.trang(`${trangMoi()}/a`), (e) => e.status === 404);
  assert.equal(lan, 1);
});

test('json: gửi POST đúng kiểu; trả lời không phải JSON thì báo rõ', async () => {
  let thay;
  const { di } = tao(async (u, o) => ((thay = o), tra('{"a":1}', 200, { 'content-type': 'application/json' })));
  assert.deepEqual(await di.json(`${trangMoi()}/tim`, { gui: { q: 'kho' } }), { a: 1 });
  assert.equal(thay.method, 'POST');
  assert.equal(thay.body, '{"q":"kho"}');
  assert.equal(thay.headers['content-type'], 'application/json');
  assert.match(thay.headers['user-agent'], /RadarThucTap/);
  const x = tao(async () => tra('<html>'));
  await assert.rejects(x.di.json(`${trangMoi()}/tim`), /trả lời lạ/);
});

test('trang nặng quá thì không đọc; bảng mã khác utf-8 vẫn đúng chữ', async () => {
  const { di } = tao(async () => tra('x'.repeat(5 * 1024 * 1024)));
  await assert.rejects(di.trang(`${trangMoi()}/a`), /nặng quá/);
  const b = tao(async () => new Response(Buffer.from([0xd0, 0x61]), { headers: { 'content-type': 'text/html; charset=windows-1258' } }));
  assert.equal((await b.di.trang(`${trangMoi()}/a`)).than, 'Đa');
});

test('bấm dừng: đang nghỉ hay đang tải đều dừng', async () => {
  const huy = new AbortController();
  const p = ngu(60000, huy.signal);
  huy.abort();
  await assert.rejects(p, DaDung);
  await assert.rejects(ngu(1, huy.signal), DaDung);
  const huy2 = new AbortController();
  const { di } = tao((u, o) => new Promise((_, hong) => o.signal.addEventListener('abort', () => hong(o.signal.reason))), { hieu: huy2.signal });
  const q = di.trang(`${trangMoi()}/a`);
  setTimeout(() => huy2.abort(), 20);
  await assert.rejects(q, DaDung);
});
