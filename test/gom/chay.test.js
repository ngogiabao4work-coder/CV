// Phần chạy nguồn: một lượt một lúc, dừng, tắt giữa chừng, bị chặn, nghi hỏng, hẹn giờ, các đường API.
import test from 'node:test';
import assert from 'node:assert/strict';
import { moApp } from '../giup/app.js';
import { moPhan, routes } from '../../src/gom/route.js';
import { BiChan, LoiTrang, ngu } from '../../src/gom/nguoi-di.js';
import { NGUON } from '../../src/gom/nguon/index.js';
import { Loi } from '../../src/loi/loi.js';
import { DAI } from './giup.js';

const tin = (n, them) => ({ link: `https://hucau.example/tin/${n}`, tieu_de: `Thực tập sinh Mua hàng ${n}`, cong_ty: `Hư Cấu ${n}`, noi_lam: 'TP.HCM', chu_goc: `Thực tập sinh mua hàng ${n}. ${DAI}`, dang_ngay: null, goi_y: {}, ...them });

/** App thật, nguồn giả. lam(ctx, tên): hàm sinh tin của nguồn, đổi được giữa chừng qua o.lam. */
async function moGia(t, { gieo = ['A', 'B'], ngu = async () => {}, ...tuy } = {}) {
  const { app } = await moApp(t);
  const o = { lam: async function* () {}, mo: [] };
  const NGUON = [
    { loai: 'gia', ten: 'Giả', mo_ta: 'x', can_chrome: false, truong: [{ khoa: 'ten', ten: 'Tên', kieu: 'chu', bat_buoc: false }, { khoa: 'ma', ten: 'Mã', kieu: 'mat_khau' }], gieo: gieo.map((ten) => ({ ten, cau_hinh: { ten }, bat: true })), lay: (ctx) => o.lam(ctx) },
    { loai: 'gia_chrome', ten: 'Giả Chrome', mo_ta: 'x', can_chrome: true, trang_mo: 'https://hucau.example/', truong: [], gieo: [], lay: (ctx) => o.lam(ctx) },
  ];
  await app.gom.dong();
  app.db.exec('DELETE FROM nguon');
  o.chrome = { dong: async () => void o.mo.push('dong'), moCho: async (u) => void o.mo.push(u) };
  o.dungLai = () => moPhan(app, { NGUON, chrome: o.chrome, taoDiChr: () => ({}), taoDi: () => ({}), ngu, ...tuy });
  o.dungLai();
  o.app = app;
  o.goi = async (method, duong, body = {}) => {
    for (const [m, mau, f] of routes(app)) {
      const khop = m === method && new RegExp(`^${mau.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`).exec(duong);
      if (khop) return f({ params: { ...khop.groups }, body, query: {} });
    }
    throw new Error(`không có đường ${method} ${duong}`);
  };
  o.nguon = async () => Object.fromEntries((await o.goi('GET', '/api/nguon')).nguon.map((n) => [n.ten, n]));
  o.gomHet = async (id) => {
    app.gom.chay(id);
    await app.gom.xong();
  };
  return o;
}
const cho = async (dung) => {
  for (let i = 0; i < 200 && !dung(); i++) await new Promise((r) => setTimeout(r, 5));
  assert.ok(dung(), 'đợi mãi không thấy');
};

test('nguồn thật: gieo sẵn đúng, nguồn Chrome tắt, tự gom mặc định tắt, giao diện chung đủ phần', async (t) => {
  const { app, ok } = await moApp(t);
  const { nguon, loai } = await ok('GET', '/api/nguon');
  assert.ok(nguon.length >= 9);
  for (const n of nguon) assert.equal(n.bat, !NGUON.find((x) => x.loai === n.loai).can_chrome, n.ten);
  assert.equal(new Set(loai.map((l) => l.loai)).size, NGUON.length);
  for (const l of loai) for (const x of l.truong) assert.ok(['chu', 'link', 'so', 'doan', 'chon', 'co', 'mat_khau'].includes(x.kieu));
  assert.equal(app.gom.henKe(), null);
  for (const n of NGUON) for (const g of n.gieo ?? []) assert.deepEqual(n.kiem ? n.kiem(g.cau_hinh) : g.cau_hinh, n.kiem && 'link' in n.kiem(g.cau_hinh) ? { link: '' } : g.cau_hinh, g.ten);
});

test('gom một lượt: lưu tin, đếm đúng mới, trùng, ẩn; ghi lượt cho từng nguồn', async (t) => {
  const o = await moGia(t);
  o.lam = async function* (ctx) {
    ctx.thay(3);
    if (ctx.cau_hinh.ten === 'B') return;
    yield tin(1);
    yield tin(2, { tieu_de: 'Nhân viên bán hàng', chu_goc: 'Nhân viên bán hàng toàn thời gian, yêu cầu 3 năm kinh nghiệm bán lẻ tại cửa hàng.' });
    yield tin(3, { link: 'khong phai link', tieu_de: '', chu_goc: '' }); // hỏng: bỏ qua, không làm dừng nguồn
    yield tin(1);
  };
  await o.gomHet();
  const { luot, dang_chay, dang } = await o.goi('GET', '/api/gom');
  assert.deepEqual([dang_chay, dang, luot.length], [false, null, 2]);
  const a = luot.find((l) => l.nguon_ten === 'A');
  assert.deepEqual([a.thay, a.moi, a.loi, a.ket_thuc !== null], [3, 1, null, true]);
  assert.equal(a.moi + a.an + a.trung, o.app.db.prepare('SELECT count(*) n FROM tin').get().n + a.trung);
  const n = await o.nguon();
  assert.deepEqual([n.A.trang_thai, n.A.tin_hop_7_ngay, n.B.trang_thai], ['ok', 1, 'ok']);
});

test('mỗi lúc một lượt; đang gom thì báo 409; Dừng thì dừng, trạng thái cũ giữ nguyên', async (t) => {
  const o = await moGia(t, { ngu });
  o.lam = async function* (ctx) {
    ctx.buoc('Đang chờ lâu');
    await ctx.ngu(60000);
  };
  await o.goi('POST', '/api/gom/chay');
  await cho(() => o.app.gom.dang()?.buoc === 'Đang chờ lâu');
  const d = await o.goi('GET', '/api/gom');
  assert.deepEqual([d.dang_chay, d.dang.nguon], [true, 'A']);
  const { A } = await o.nguon();
  await assert.rejects(o.goi('POST', '/api/gom/chay'), (e) => e instanceof Loi && e.status === 409);
  await assert.rejects(o.goi('POST', `/api/nguon/${A.id}/thu`), (e) => e.status === 409);
  await assert.rejects(o.goi('DELETE', `/api/nguon/${A.id}`), (e) => e.status === 409);
  await assert.rejects(o.goi('PATCH', `/api/nguon/${A.id}`, { cau_hinh: {} }), (e) => e.status === 409);
  await o.goi('POST', '/api/gom/dung');
  await o.app.gom.xong();
  const { luot } = await o.goi('GET', '/api/gom');
  assert.deepEqual([luot.length, luot[0].loi], [1, 'Đã dừng.']);
  assert.equal((await o.nguon()).A.trang_thai, 'chua_chay');
});

test('đang nhờ AI đọc tin mà bấm Dừng thì không phải đợi AI', async (t) => {
  const o = await moGia(t, { gieo: ['A'] });
  o.app.caiDat.datNhieu({ ai_doc_tin: 'claude' });
  o.app.doc.docLai = () => new Promise(() => {});
  o.lam = async function* () {
    yield tin(1);
    yield tin(2);
  };
  o.app.gom.chay();
  await cho(() => o.app.gom.dang()?.buoc === 'Đang nhờ AI đọc tin');
  o.app.gom.dung();
  await o.app.gom.xong();
  assert.equal(o.app.gom.dangChay(), false);
});

test('AI hết lượt thì các tin sau vẫn được lưu, không hỏi AI thêm', async (t) => {
  const o = await moGia(t, { gieo: ['A'] });
  o.app.caiDat.datNhieu({ ai_doc_tin: 'claude' });
  let hoi = 0;
  o.app.doc.docLai = async () => {
    hoi++;
    throw new Loi('claude_het_luot', 'hết lượt');
  };
  o.lam = async function* () {
    for (const n of [1, 2, 3]) yield tin(n, { cong_ty: `Khác hẳn ${'abc'[n - 1]}`, tieu_de: `Thực tập sinh ${['Mua hàng', 'Tồn kho', 'Logistics'][n - 1]}`, chu_goc: `${['Mua hàng', 'Tồn kho', 'Logistics'][n - 1]} ${n} ${DAI}` });
  };
  await o.gomHet();
  assert.equal(hoi, 1);
  assert.equal(o.app.db.prepare('SELECT count(*) n FROM tin').get().n, 3);
});

test('bị chặn: ghi lý do, gom chung bỏ qua, bấm gom riêng thì thử lại', async (t) => {
  const o = await moGia(t);
  let lan = 0;
  o.lam = async function* (ctx) {
    if (ctx.cau_hinh.ten === 'A' && ++lan === 1) throw new BiChan('A không cho vào (mã 403).');
    ctx.thay(1);
  };
  await o.gomHet();
  let n = await o.nguon();
  assert.deepEqual([n.A.trang_thai, n.A.ly_do, n.A.lan_ok, n.B.trang_thai], ['bi_chan', 'A không cho vào (mã 403).', null, 'ok']);
  await o.gomHet();
  assert.equal(lan, 1);
  await o.gomHet(n.A.id);
  n = await o.nguon();
  assert.deepEqual([lan, n.A.trang_thai, n.A.ly_do], [2, 'ok', null]);
});

test('nghi hỏng: từng có tin mà ba lượt liền ra 0; chưa từng có thì không', async (t) => {
  const o = await moGia(t);
  let co = 5;
  o.lam = async function* (ctx) {
    ctx.thay(ctx.cau_hinh.ten === 'A' ? co : 0);
  };
  await o.gomHet();
  co = 0;
  await o.gomHet();
  await o.gomHet();
  assert.equal((await o.nguon()).A.trang_thai, 'ok');
  await o.gomHet();
  let n = await o.nguon();
  assert.deepEqual([n.A.trang_thai, n.B.trang_thai], ['nghi_hong', 'ok']);
  assert.match(n.A.ly_do, /3 lượt liền/);
  co = 2;
  await o.gomHet();
  n = await o.nguon();
  assert.deepEqual([n.A.trang_thai, n.A.so_lan_0], ['ok', 0]);
});

test('lỗi mã trong một nguồn không làm hỏng nguồn khác; câu báo không lộ chi tiết và không lộ mật khẩu', async (t) => {
  const o = await moGia(t);
  o.app.biMat.dat('mail_mat_khau', 'mat-khau-gia');
  o.lam = async function* (ctx) {
    if (ctx.cau_hinh.ten === 'A') throw new TypeError('x is not a function');
    throw new LoiTrang('Hỏng với mat-khau-gia');
  };
  await o.gomHet();
  const n = await o.nguon();
  assert.deepEqual([n.A.trang_thai, n.B.trang_thai], ['loi', 'loi']);
  assert.match(n.A.ly_do, /nhat-ky\.log/);
  assert.equal(n.B.ly_do, 'Hỏng với •••');
  assert.ok(!JSON.stringify(await o.goi('GET', '/api/gom')).includes('mat-khau-gia'));
});

test('app tắt giữa chừng: lượt dở được khép lại, gom tiếp bình thường, nguồn không gieo lại', async (t) => {
  const o = await moGia(t);
  const { A } = await o.nguon();
  o.app.db.prepare('INSERT INTO luot_gom (nguon_id, bat_dau) VALUES (?, ?)').run(A.id, '2026-12-25T01:00:00.000Z');
  o.dungLai();
  const { luot, dang_chay } = await o.goi('GET', '/api/gom');
  assert.deepEqual([dang_chay, luot[0].loi, luot[0].ket_thuc !== null], [false, 'App tắt giữa chừng.', true]);
  assert.equal(Object.keys(await o.nguon()).length, 2);
  await o.gomHet();
  assert.equal((await o.nguon()).A.trang_thai, 'ok');
});

test('máy dùng app bản cũ: nguồn ra sau được thêm đúng một lần, xoá rồi thì không mọc lại', async (t) => {
  const { app } = await moApp(t);
  await app.gom.dong();
  const cac = () => app.db.prepare('SELECT loai FROM nguon ORDER BY id').all().map((r) => r.loai);
  const moi = NGUON.filter((n) => n.gieo_sau).map((n) => n.loai);
  assert.deepEqual(moi, ['freehire', 'joboko', 'vieclam24h']);
  // như dữ liệu của bản cũ: chưa có nguồn mới, chưa có dấu đã thêm; người dùng đã tự tắt YBox
  app.db.exec("DELETE FROM nguon WHERE loai IN ('freehire','joboko','vieclam24h'); DELETE FROM cai_dat WHERE khoa = 'da_gieo'; UPDATE nguon SET bat = 0 WHERE loai = 'ybox'");
  const cu = cac();
  moPhan(app);
  assert.deepEqual(cac(), [...cu, ...moi]);
  assert.equal(app.db.prepare("SELECT bat FROM nguon WHERE loai = 'ybox'").get().bat, 0);
  app.db.exec("DELETE FROM nguon WHERE loai = 'joboko'");
  moPhan(app);
  assert.ok(!cac().includes('joboko'));
  assert.equal(cac().length, cu.length + 2);
});

test('màn Gom biết mỗi trang còn bao nhiêu tin thấy mà chưa mở', async (t) => {
  const o = await moGia(t, { gieo: ['A'] });
  o.lam = async function* (ctx) {
    ctx.thay(10);
    ctx.daCo();
    yield tin(1);
  };
  assert.equal((await o.nguon()).A.con_lai, null);
  await o.gomHet();
  assert.equal((await o.nguon()).A.con_lai, 8);
});

test('gom thử: trả tối đa 5 tin, không lưu gì', async (t) => {
  const o = await moGia(t);
  const { A } = await o.nguon();
  o.lam = async function* (ctx) {
    ctx.thay(9);
    for (let i = 0; i < 9; i++) yield tin(i, { goi_y: { han_nop: '2027-01-10' } });
  };
  const kq = await o.goi('POST', `/api/nguon/${A.id}/thu`);
  assert.deepEqual([kq.loi, kq.tin.length, kq.tin[0].han_nop], [null, 5, '2027-01-10']);
  assert.equal(o.app.db.prepare('SELECT (SELECT count(*) FROM tin) + (SELECT count(*) FROM luot_gom) n').get().n, 0);
  o.lam = async function* () {
    throw new BiChan('Đòi đăng nhập.');
  };
  assert.deepEqual(await o.goi('POST', `/api/nguon/${A.id}/thu`), { tin: [], loi: 'Đòi đăng nhập.' });
  assert.equal((await o.nguon()).A.trang_thai, 'bi_chan');
});

test('thêm, sửa, xoá nguồn: kiểm chỗ điền, không nhận mật khẩu vào cấu hình, xoá nguồn vẫn giữ tin', async (t) => {
  const o = await moGia(t);
  const { nguon } = await o.goi('POST', '/api/nguon', { loai: 'gia', ten: ' Mới ', cau_hinh: { ten: ' x ', ma: 'bi-mat', la: 1 } });
  assert.deepEqual([nguon.ten, nguon.cau_hinh, nguon.bat, nguon.nhip_phut], ['Mới', { ten: 'x' }, true, 360]);
  for (const b of [{ loai: 'khong-co' }, { loai: 'gia', nhip_phut: 5 }, { loai: 'gia', cau_hinh: [] }]) await assert.rejects(o.goi('POST', '/api/nguon', b), Loi);
  for (const b of [{ bat: 'co' }, { nhip_phut: 1.5 }, { cau_hinh: null }]) await assert.rejects(o.goi('PATCH', `/api/nguon/${nguon.id}`, b), Loi);
  assert.equal((await o.goi('PATCH', `/api/nguon/${nguon.id}`, { bat: false, nhip_phut: 60 })).nguon.bat, false);
  o.lam = async function* () {
    yield tin(1);
  };
  await o.gomHet(nguon.id);
  await o.goi('DELETE', `/api/nguon/${nguon.id}`);
  assert.equal(o.app.db.prepare('SELECT nguon_id FROM tin').get().nguon_id, null);
  for (const id of [nguon.id, 'abc', '1e3', '-1']) await assert.rejects(o.goi('DELETE', `/api/nguon/${id}`), (e) => e.status === 404);
  o.app.db.exec('UPDATE nguon SET bat = 0');
  await assert.rejects(o.goi('POST', '/api/gom/chay'), /Chưa có trang nào/);
});

test('nguồn Chrome: xong thì đóng cửa sổ, bị chặn thì để mở; nút Mở Chrome', async (t) => {
  const o = await moGia(t);
  const { nguon: c } = await o.goi('POST', '/api/nguon', { loai: 'gia_chrome' });
  await o.gomHet(c.id);
  assert.deepEqual(o.mo.splice(0), ['dong']);
  o.lam = async function* () {
    throw new BiChan('Bắt kiểm tra.');
  };
  await o.gomHet(c.id);
  assert.deepEqual(o.mo.splice(0), []);
  assert.match((await o.goi('POST', `/api/nguon/${c.id}/mo-chrome`)).thong_bao, /Đã mở/);
  assert.deepEqual(o.mo, ['https://hucau.example/']);
  await assert.rejects(o.goi('POST', `/api/nguon/${(await o.nguon()).A.id}/mo-chrome`), /không cần Chrome/);
});

test('hẹn giờ: chỉ chạy khi bật tự gom, đúng nhịp, bỏ nguồn bị chặn', async (t) => {
  const o = await moGia(t);
  const chay = [];
  o.lam = async function* (ctx) {
    chay.push(ctx.cau_hinh.ten);
    ctx.thay(1);
  };
  o.app.gom.batHen(10);
  await new Promise((r) => setTimeout(r, 60));
  assert.deepEqual(chay, []);
  o.app.caiDat.datNhieu({ tu_gom: true });
  assert.ok(Date.parse(o.app.gom.henKe()) <= Date.now() + 1000);
  await cho(() => chay.length === 2);
  await new Promise((r) => setTimeout(r, 60));
  assert.deepEqual(chay, ['A', 'B']);
  const ke = Date.parse(o.app.gom.henKe()) - Date.now();
  assert.ok(ke > 350 * 60000 && ke <= 360 * 60000);
  o.app.db.prepare('UPDATE nguon SET lan_cuoi = ?').run(new Date(Date.now() - 361 * 60000).toISOString());
  o.app.db.exec("UPDATE nguon SET trang_thai = 'bi_chan' WHERE ten = 'A'");
  await cho(() => chay.length === 3);
  assert.equal(chay[2], 'B');
});

test('cấu hình đến từ tệp sao lưu bị sửa vẫn được kiểm lại trước khi gom', async (t) => {
  const { app } = await moApp(t);
  const id = Number(app.db.prepare("INSERT INTO nguon (loai, ten, cau_hinh, bat) VALUES ('trang', 'x', ?, 1)").run(JSON.stringify({ link: 'http://127.0.0.1:4180/api/sao-luu' })).lastInsertRowid);
  app.gom.chay(id);
  await app.gom.xong();
  assert.match(app.db.prepare('SELECT ly_do FROM nguon WHERE id = ?').get(id).ly_do, /Link này không mở được/);
});
