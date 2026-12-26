// Đường Chrome với trình duyệt giả: mở, bị chặn, nhóm Facebook. Không mở Chrome thật.
import test from 'node:test';
import assert from 'node:assert/strict';
import { thuMucTam } from '../giup/app.js';
import { rmSync } from 'node:fs';
import { taoChrome, taoDiChrome } from '../../src/gom/chrome.js';
import facebook, { laBaiTuyen, linkBai, tieuDeBai } from '../../src/gom/nguon/facebook.js';
import { topcv, trangChrome } from '../../src/gom/nguon/chrome-viec.js';
import { BiChan, LoiTrang } from '../../src/gom/nguoi-di.js';
import { DAI, layHet } from './giup.js';

const ngu = async () => {};
/** Tab giả. trang: {địa chỉ: chữ HTML | {than, status, toi}}. tra(fn): câu trả lời cho evaluate. */
function tabGia({ trang = {}, tra = () => '' } = {}) {
  let dang = { url: 'about:blank', than: '' };
  const daMo = [];
  return {
    daMo,
    isClosed: () => false,
    url: () => dang.url,
    async goto(url) {
      daMo.push(url);
      const x = trang[url] ?? { than: '<p></p>', status: 404 };
      dang = { url: x.toi ?? url, than: x.than ?? x };
      return { status: () => x.status ?? 200, headers: () => ({}), headerValue: async () => null };
    },
    content: async () => dang.than,
    title: async () => /<title>(.*?)<\/title>/.exec(dang.than)?.[1] ?? '',
    evaluate: async (f, ...a) => tra(f, ...a),
    waitForLoadState: async () => {},
    mouse: { wheel: async () => {} },
  };
}
const diGia = (tab, ten = 'Trang Thử') => taoDiChrome({ ten, chrome: { tab: async () => tab }, ngu });

test('chưa cài playwright, chưa có Chrome, Chrome đang bận: mỗi chuyện một câu riêng', async (t) => {
  const thuMuc = thuMucTam();
  t.after(() => rmSync(thuMuc, { recursive: true, force: true }));
  const mo = (nap) => taoChrome({ thuMuc, nap }).tab();
  await assert.rejects(mo(async () => Promise.reject(new Error('Cannot find package'))), /Cai-them-Chrome\.bat/);
  const loi = (m) => async () => ({ chromium: { launchPersistentContext: async () => Promise.reject(new Error(m)) } });
  await assert.rejects(mo(loi("Chromium distribution 'chrome' is not found at C:\\x")), /chưa có Google Chrome hay Microsoft Edge/);
  await assert.rejects(mo(loi('Failed to create a ProcessSingleton for your profile directory')), /đang mở sẵn/);
  await assert.rejects(mo(loi('Target page crashed')), /Không mở được Chrome/);
});

test('không có Chrome thì thử Edge; cửa sổ thật (không ẩn), hồ sơ riêng trong data', async (t) => {
  const thuMuc = thuMucTam();
  t.after(() => rmSync(thuMuc, { recursive: true, force: true }));
  const xin = [];
  const cua = { on() {}, pages: () => [], newPage: async () => tabGia(), close: async () => xin.push('đóng') };
  const c = taoChrome({ thuMuc, nap: async () => ({ chromium: { launchPersistentContext: async (hoSo, o) => {
    xin.push([o.channel, o.headless, hoSo.startsWith(thuMuc)]);
    if (o.channel === 'chrome') throw new Error("Chromium distribution 'chrome' is not found");
    return cua;
  } } }) });
  await c.tab();
  await c.tab();
  assert.deepEqual(xin, [['chrome', false, true], ['msedge', false, true]]);
  assert.equal(c.dangMo, true);
  await assert.rejects(c.moCho('http://127.0.0.1:4180/'), /không mở được/);
  await c.dong();
  assert.deepEqual([c.dangMo, xin.at(-1)], [false, 'đóng']);
});

test('trang kiểm tra người thật: chờ một nhịp rồi dừng, dặn làm trong cửa sổ Chrome', async () => {
  const l = 'https://viec.example/ds';
  const di = diGia(tabGia({ trang: { [l]: { than: '<html><title>Just a moment...</title></html>', status: 403 } } }));
  await assert.rejects(di.trang(l), (e) => e instanceof BiChan && /cửa sổ/i.test(e.message));
  await assert.rejects(diGia(tabGia()).trang('http://192.168.1.1/'), LoiTrang);
});

test('trang từ chối thẳng (403) dừng luôn; trang chờ mà trình duyệt tự qua được thì đọc tiếp', async () => {
  const l = 'https://viec.example/ds';
  await assert.rejects(diGia(tabGia({ trang: { [l]: { than: '<html><h1>Không có quyền</h1></html>', status: 403 } } })).trang(l), (e) => e instanceof BiChan && /403/.test(e.message));
  const tab = tabGia({ trang: { [l]: { than: '<html><title>Just a moment...</title></html>', status: 403 } } });
  const xem = tab.content;
  let lan = 0;
  tab.content = async () => (++lan > 2 ? '<html><h1>Việc làm</h1></html>' : xem());
  assert.match((await diGia(tab).trang(l)).than, /Việc làm/);
});

test('nguồn mở bằng Chrome: dùng link bạn dán, đọc như trang bất kỳ', async () => {
  const [ds, a] = ['https://www.topcv.vn/tim-viec-lam-kho', 'https://www.topcv.vn/viec-lam/thuc-tap-sinh-kho/123.html'];
  const tab = tabGia({ trang: { [ds]: `<a href="${a}">Thực tập sinh kho</a><a href="/cong-ty/x/1.html">Công ty X</a>`, [a]: `<main><h1>Thực tập sinh kho</h1><p>${DAI}${DAI}</p></main>` } });
  const kq = await layHet(topcv, { cau_hinh: { link: ds }, di: diGia(tab, 'TopCV') });
  assert.equal(kq.loi, null);
  assert.deepEqual(kq.tin.map((t) => t.link), [a]);
  assert.deepEqual(topcv.kiem({}), { link: '' });
  assert.throws(() => trangChrome.kiem({}), /ít nhất một link/);
});

const NHOM = 'https://www.facebook.com/groups/nhomhucau';
const bai = (n, chu) => ({ chu, link: [`${NHOM}/posts/${n}/?comment_id=9`, `${NHOM}/posts/${n}/?__cft__=x`] });
const TUYEN = `🔥 [HCM] CÔNG TY HƯ CẤU TUYỂN THỰC TẬP SINH MUA HÀNG\n${DAI}`;

test('nhóm Facebook: lấy bài tuyển đúng ngành, bỏ bài tìm việc và bài đã có', async () => {
  const luot = [[bai(1, TUYEN), bai(2, `Em đang tìm chỗ thực tập logistics, ai tuyển thì nhắn em ạ. ${DAI}`), bai(3, `Tuyển thực tập sinh marketing. ${'Viết bài. '.repeat(20)}`), bai(4, TUYEN), bai(5, 'ngắn')]];
  const tab = tabGia({ trang: { [`${NHOM}?sorting_setting=CHRONOLOGICAL`]: '<p></p>' }, tra: (f, x) => (Array.isArray(x) ? '' : (luot.shift() ?? [])) });
  const kq = await layHet(facebook, { cau_hinh: { nhom: NHOM }, di: diGia(tab, 'Facebook'), co: [`${NHOM}/posts/4/`] });
  assert.equal(kq.loi, null);
  assert.deepEqual(kq.tin.map((t) => [t.link, t.tieu_de]), [[`${NHOM}/posts/1/`, '[HCM] CÔNG TY HƯ CẤU TUYỂN THỰC TẬP SINH MUA HÀNG']]);
  assert.deepEqual([kq.thay, kq.daCo], [2, 1]);
});

test('Facebook đòi đăng nhập hoặc cảnh báo: dừng ngay, không đọc bài nào', async () => {
  const dau = `${NHOM}?sorting_setting=CHRONOLOGICAL`;
  const thu = async (trang, ly) => (await layHet(facebook, { cau_hinh: { nhom: NHOM }, di: diGia(tabGia({ trang: { [dau]: trang }, tra: (f, x) => (Array.isArray(x) ? ly : [bai(1, TUYEN)]) }), 'Facebook') }));
  for (const [trang, ly, cau] of [['<p></p>', 'dang_nhap', /đăng nhập/], ['<p></p>', 'chan', /nghỉ vài ngày/], [{ than: '<p></p>', toi: 'https://www.facebook.com/login/?next=x' }, '', /đăng nhập/]]) {
    const kq = await thu(trang, ly);
    assert.ok(kq.loi instanceof BiChan, String(kq.loi));
    assert.match(kq.loi.message, cau);
    assert.equal(kq.tin.length, 0);
  }
});

test('Facebook: ô link nhóm, link bài, tiêu đề bài', () => {
  assert.deepEqual(facebook.kiem({ nhom: 'https://m.facebook.com/groups/nhomhucau/?ref=share\nhttps://facebook.com/groups/nhomhucau' }), { nhom: NHOM });
  for (const x of ['', 'https://facebook.com/trang', 'https://www.facebook.com/groups/feed', 'https://ke-xau.example/facebook.com/groups/a']) assert.throws(() => facebook.kiem({ nhom: x }), undefined, x);
  assert.equal(linkBai([`https://www.facebook.com/photo/?set=gm.77&x=1`], 'nhomhucau'), `${NHOM}/posts/77/`);
  assert.equal(linkBai(['https://ke-xau.example/'], 'x'), null);
  assert.equal(tieuDeBai('✨✨\n📌 Hư Cấu cần tuyển intern kho\nabc'), 'Hư Cấu cần tuyển intern kho');
  assert.ok(laBaiTuyen('We are looking for a Supply Chain Intern') && !laBaiTuyen('Em đang tìm việc logistics, ai tuyển không ạ'));
});
