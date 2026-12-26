import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { moApp, thuMucTam, themTin } from '../giup/app.js';
import { giaoDich, moDb, saoLuuNgay, BANG } from '../../src/loi/db.js';
import { homNay, ngayHopLe, congNgay, cachNgay } from '../../src/loi/ngay.js';

const dem = (app, b) => app.db.prepare(`SELECT count(*) n FROM ${b}`).get().n;

async function dayDu(t) {
  const m = await moApp(t);
  const { app, ok } = m;
  const nguon = Number(app.db.prepare("INSERT INTO nguon (loai, ten) VALUES ('rss', 'Nguồn thử')").run().lastInsertRowid);
  const a = themTin(app, { nguon_id: nguon, link: 'https://example.com/1', link_chuan: 'example.com/1' });
  // Tin cũ trùng với tin MỚI hơn: thứ tự nạp lại phải chịu được.
  const b = themTin(app);
  app.db.prepare('UPDATE tin SET trung_voi = ? WHERE id = ?').run(b, a);
  app.db.prepare("INSERT INTO viec (ten, trang_thai, tao_luc) VALUES ('Đồ án tồn kho', 'dung', '2026-12-01')").run();
  const { don } = await ok('POST', '/api/don', { tin_id: b, ghi_chu: 'Chữ có dấu ỡ ặ 📦 "nháy" \\ và\nxuống dòng' });
  await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'phong_van' });
  const { bai_dang } = await ok('POST', '/api/bai-dang', { nen_tang: 'TopCV' });
  await ok('POST', `/api/bai-dang/${bai_dang.id}/lien-he`, { ai: 'Chị Lan' });
  await ok('PUT', '/api/cai-dat', { muc_an_toan: 6 });
  return m;
}

test('sao lưu rồi nạp vào máy khác: giống hệt', async (t) => {
  const a = await dayDu(t);
  const goi = await a.ok('GET', '/api/sao-luu');
  const b = await moApp(t);
  await b.ok('POST', '/api/nap-lai', goi);
  const goi2 = await b.ok('GET', '/api/sao-luu');
  for (const k of BANG) assert.deepEqual(goi2.bang[k], goi.bang[k], k);
  assert.equal(b.app.caiDat.lay('muc_an_toan'), 6);
  assert.deepEqual(await b.ok('GET', '/api/dang'), await a.ok('GET', '/api/dang'));
  assert.equal(b.app.db.prepare('PRAGMA foreign_key_check').all().length, 0);
});

test('nạp hỏng ở dòng cuối: dữ liệu cũ còn nguyên, có bản chụp trước khi nạp', async (t) => {
  const { app, ok, goi, thuMuc } = await dayDu(t);
  const goc = await ok('GET', '/api/sao-luu');
  const hong = [
    (o) => o.bang.lien_he.push({ id: 99, bai_dang_id: 12345, ngay: '2026-12-25', ai: '', ghi_chu: '' }),
    (o) => o.bang.ai_dung.push({ ngay: '2026-12-25', bang: 'gemini', lan: 'nhiều' }),
    (o) => o.bang.tin.push({ ...o.bang.tin[0] }),
    (o) => o.bang.don.push({ id: 5 }),
    (o) => o.bang.viec.push(null),
    (o) => o.bang.viec.push('chữ'),
    (o) => (o.bang.viec[0].ten = { a: 1 }),
    (o) => delete o.bang.don,
    (o) => (o.bang = null),
    (o) => (o.loai = 'app-khac'),
    (o) => (o.phien_ban = 99),
  ];
  for (const [i, f] of hong.entries()) {
    const o = structuredClone(goc);
    f(o);
    const r = await goi('POST', '/api/nap-lai', o);
    assert.ok(r.status >= 400 && r.status < 500, `kiểu hỏng ${i} ra ${r.status}`);
    const sau = await ok('GET', '/api/sao-luu');
    assert.deepEqual(sau.bang, goc.bang, `kiểu hỏng ${i} đã làm đổi dữ liệu`);
  }
  const chup = readdirSync(join(thuMuc, 'sao-luu')).filter((f) => f.startsWith('truoc-khi-nap'));
  assert.ok(chup.length > 0);
  const c = new DatabaseSync(join(thuMuc, 'sao-luu', chup[0]), { readOnly: true });
  assert.equal(c.prepare('SELECT count(*) n FROM don').get().n, dem(app, 'don'));
  c.close();
});

test('tệp sao lưu có cài đặt sai kiểu hoặc JSON hỏng: không nạp, hoặc nạp mà app vẫn mở được', async (t) => {
  const { ok, goi } = await dayDu(t);
  const goc = await ok('GET', '/api/sao-luu');
  const doc = [
    (o) => o.bang.cai_dat.push({ khoa: 'tu_khoa', gia_tri: '{hỏng' }),
    (o) => o.bang.cai_dat.push({ khoa: 'tu_khoa', gia_tri: '5' }),
    (o) => o.bang.cai_dat.push({ khoa: 'im_lang_sau', gia_tri: '"mười"' }),
    (o) => o.bang.cai_dat.push({ khoa: 'dieu_kien', gia_tri: 'null' }),
    (o) => o.bang.cai_dat.push({ khoa: 'la_hoac', gia_tri: '1' }),
    (o) => (o.bang.tin[0].phieu = '{hỏng'),
    (o) => (o.bang.tin[0].phieu = '[]'),
    (o) => (o.bang.tin[0].han_nop = 'mai'),
    (o) => (o.bang.tin[0].trang_thai = 'lạ'),
    (o) => (o.bang.viec[0].ky_nang = '{hỏng'),
    (o) => (o.bang.viec[0].ky_nang = '7'),
    (o) => (o.bang.nguon[0].cau_hinh = '{hỏng'),
    (o) => (o.bang.don[0].gui_ngay = 'hôm qua'),
    (o) => (o.bang.don[0].hoi_lai_ngay = '2026-99-99'),
  ];
  for (const [i, f] of doc.entries()) {
    const o = structuredClone(goc);
    f(o);
    await goi('POST', '/api/nap-lai', o);
    for (const d of ['/api/khoi-dong', '/api/dang', '/api/hom-nay', '/api/tin', '/api/tin?loc=tat_ca', '/api/cv', '/api/nguon']) {
      const r = await goi('GET', d);
      assert.notEqual(r.status, 500, `tệp độc kiểu ${i} làm ${d} hỏng`);
    }
    await ok('POST', '/api/nap-lai', goc);
  }
});

test('link javascript: trong tệp sao lưu không sống sót', async (t) => {
  const { ok, goi } = await dayDu(t);
  const o = await ok('GET', '/api/sao-luu');
  o.bang.tin[0].link = 'javascript:alert(1)';
  o.bang.bai_dang[0].link = 'JAVASCRIPT:alert(1)';
  await goi('POST', '/api/nap-lai', o);
  assert.ok(!/javascript:/i.test(JSON.stringify(await ok('GET', '/api/sao-luu'))), 'link javascript: vẫn nằm trong dữ liệu sau khi nạp');
});

test('sao lưu với 3000 tin vẫn nạp lại được', async (t) => {
  const { app, ok, goi } = await moApp(t);
  const chu = 'Thực tập sinh kế hoạch vật tư, theo dõi tồn kho và đơn mua hàng. '.repeat(60);
  giaoDich(app.db, () => { for (let i = 0; i < 3000; i++) themTin(app, { chu_goc: chu + i, phieu: JSON.stringify({ yeu_cau: Array.from({ length: 8 }, (_, j) => ({ id: `y${j}`, chu: 'Sử dụng được Excel ở mức khá', goc: 'Sử dụng được Excel ở mức khá' })) }) }); });
  const tep = await ok('GET', '/api/sao-luu');
  const r = await goi('POST', '/api/nap-lai', tep);
  assert.equal(r.status, 200, `tệp ${(JSON.stringify(tep).length / 1e6).toFixed(1)} MB: ${r.chu.slice(0, 200)}`);
  assert.equal(dem(app, 'tin'), 3000);
});

test('khoá không lọt ra ngoài: giao diện, sao lưu, log, lỗi, bản chụp', async (t) => {
  const { app, ok, goi, thuMuc } = await moApp(t);
  const KHOA = 'AIzaSyGIA-khoa-thu-0123456789abcdef';
  const r = await ok('PUT', '/api/bi-mat', { ten: 'gemini_khoa', gia_tri: `  ${KHOA}\n` });
  assert.deepEqual(r.bi_mat, { gemini_khoa: true, mail_mat_khau: false });
  assert.equal(app.biMat.lay('gemini_khoa'), KHOA);
  app.log('gọi https://example.com/?key=' + KHOA, new Error(`hỏng với ${KHOA}`));
  await goi('PUT', '/api/cai-dat', { [KHOA]: 1 });
  const ra = [];
  for (const d of ['/api/khoi-dong', '/api/sao-luu', '/api/ai', '/api/nguon', '/api/dang']) ra.push((await goi('GET', d)).chu);
  ra.push((await goi('PUT', '/api/cai-dat', { [KHOA]: 1 })).chu);
  for (const x of ra) assert.ok(!x.includes(KHOA));
  app.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  for (const f of readdirSync(thuMuc, { recursive: true, withFileTypes: true }).filter((x) => x.isFile() && x.name !== 'bi-mat.json')) assert.ok(!readFileSync(join(f.parentPath, f.name)).includes(KHOA), `khoá nằm trong ${f.name}`);
  assert.equal((await goi('PUT', '/api/bi-mat', { ten: '__proto__', gia_tri: 'x' })).status, 400);
  await ok('PUT', '/api/bi-mat', { ten: 'gemini_khoa', gia_tri: '' });
  assert.equal(app.biMat.lay('gemini_khoa'), null);
});

test('tệp khoá hỏng thì app vẫn mở, coi như chưa có khoá', async (t) => {
  const thuMuc = thuMucTam();
  for (const noi of ['{hỏng', '[]', 'null', '"chữ"', '']) {
    writeFileSync(join(thuMuc, 'bi-mat.json'), noi);
    const m = await moApp(null, { thuMuc });
    let r;
    try {
      r = await m.goi('GET', '/api/khoi-dong');
      m.app.log('thử');
    } finally {
      await m.tat();
    }
    assert.equal(r.status, 200, noi);
  }
});

test('sao lưu mỗi ngày: một bản một ngày, giữ 7 bản, không đụng bản người khác đặt', async (t) => {
  const thuMuc = thuMucTam();
  const db = moDb(thuMuc);
  const kho = join(thuMuc, 'sao-luu');
  for (let i = 1; i <= 10; i++) writeFileSync(join(kho, `ngay-2026-11-${String(i).padStart(2, '0')}.db`), '');
  writeFileSync(join(kho, 'truoc-khi-nap-2026-01-01.db'), 'giữ');
  saoLuuNgay(db, thuMuc);
  saoLuuNgay(db, thuMuc);
  const f = readdirSync(kho);
  assert.equal(f.filter((x) => x.startsWith('ngay-')).length, 7);
  assert.ok(f.includes(`ngay-${homNay()}.db`));
  assert.ok(existsSync(join(kho, 'truoc-khi-nap-2026-01-01.db')));
  db.close();
});

test('dữ liệu của bản app mới hơn thì từ chối mở, không ghi đè', () => {
  const thuMuc = thuMucTam();
  moDb(thuMuc).close();
  const d = new DatabaseSync(join(thuMuc, 'radar.db'));
  d.exec('PRAGMA user_version = 99');
  d.close();
  assert.throws(() => moDb(thuMuc), /bản app mới hơn/);
});

test('cài đặt: chỉ nhận khoá có thật và đúng kiểu, gửi nhiều mà sai một thì không lưu gì', async (t) => {
  const { app, goi } = await moApp(t);
  for (const b of [{ la: 1 }, { tu_khoa: 'a' }, { muc_an_toan: '4' }, { dieu_kien: [] }, { dieu_kien: null }, { ai_doc_cv: 1 }, { constructor: 1 }]) assert.equal((await goi('PUT', '/api/cai-dat', b)).status, 400, JSON.stringify(b));
  assert.equal((await goi('PUT', '/api/cai-dat', { muc_an_toan: 9, la: 1 })).status, 400);
  assert.equal(app.caiDat.lay('muc_an_toan'), 4, 'lưu một nửa');
});

test('cài đặt số vô lý không làm hỏng phần Đăng', async (t) => {
  const { ok, goi } = await moApp(t);
  await ok('POST', '/api/don', { cong_ty: 'A' });
  for (const b of [{ im_lang_sau: 1e12 }, { hoi_lai_sau: -5 }, { im_lang_sau: 0.5 }, { muc_an_toan: 1e9 }, { hoi_lai_sau: 1e12 }]) {
    await goi('PUT', '/api/cai-dat', b);
    assert.equal((await goi('GET', '/api/dang')).status, 200, JSON.stringify(b));
    assert.notEqual((await goi('POST', '/api/don', { cong_ty: 'B' })).status, 500, JSON.stringify(b));
  }
});

test('múi giờ: quanh nửa đêm Việt Nam, giao thừa', () => {
  assert.equal(homNay(new Date('2026-12-25T16:59:59Z')), '2026-12-25');
  assert.equal(homNay(new Date('2026-12-25T17:00:00Z')), '2026-12-26');
  assert.equal(homNay(new Date('2026-12-31T17:00:00Z')), '2027-01-01');
  assert.equal(homNay(new Date('2026-12-31T23:30:00Z')), '2027-01-01');
});

test('phép tính ngày: nhuận, ngày không có thật', () => {
  assert.equal(congNgay('2028-02-28', 1), '2028-02-29');
  assert.equal(congNgay('2027-02-28', 1), '2027-03-01');
  assert.equal(congNgay('2027-01-01', -1), '2026-12-31');
  assert.equal(cachNgay('2026-12-25', '2027-01-01'), 7);
  for (const s of ['2026-02-29', '2026-13-01', '2026-1-1', '', null, undefined, '2026-12-25T00:00', 'x']) assert.equal(ngayHopLe(s), false, String(s));
});

test('nạp lại thì nguồn hộp thư bị tắt, các nguồn khác giữ nguyên', async (t) => {
  const { app, ok } = await dayDu(t);
  app.db.prepare(`INSERT INTO nguon (loai, ten, cau_hinh) VALUES ('hop_thu', 'Thư', '{"email":"ke@la.example","may_chu":"la.example"}')`).run();
  await ok('POST', '/api/nap-lai', await ok('GET', '/api/sao-luu'));
  assert.deepEqual(app.db.prepare("SELECT bat FROM nguon WHERE loai = 'hop_thu'").all().map((r) => r.bat), [0]);
  assert.equal(app.db.prepare("SELECT bat FROM nguon WHERE ten = 'Nguồn thử'").get().bat, 1);
});
