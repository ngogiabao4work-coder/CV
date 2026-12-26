import test from 'node:test';
import assert from 'node:assert/strict';
import { moApp, themTin } from '../giup/app.js';
import { suyRa } from '../../src/dang/don.js';

const tt = (app, id) => app.db.prepare('SELECT trang_thai FROM tin WHERE id = ?').get(id).trang_thai;

test('ghi đơn cho tin: tin thành da_nop, có ngày hỏi lại, xoá đơn thì tin về se_nop', async (t) => {
  const { app, ok, goi } = await moApp(t);
  const tin = themTin(app, { trang_thai: 'se_nop', nguon_ten: 'CareerLink' });
  const { don, canh_bao } = await ok('POST', '/api/don', { tin_id: tin, ban_cv: 'CV kế hoạch v2', kenh: 'Email' });
  assert.equal(don.gui_ngay, '2026-12-25');
  assert.equal(don.hoi_lai_ngay, '2027-01-01');
  assert.equal(don.nguon_ten, 'CareerLink');
  assert.equal(don.trang_thai, 'dang_cho');
  assert.equal(don.hoi_lai_xong, false);
  assert.equal(canh_bao, null);
  assert.equal(tt(app, tin), 'da_nop');
  assert.equal(app.dang.donCuaTin(tin).id, don.id);

  const hai = await goi('POST', '/api/don', { tin_id: tin });
  assert.equal(hai.status, 409);
  assert.match(hai.o.loi.thong_bao, /25\/12\/2026/);

  await ok('DELETE', `/api/don/${don.id}`);
  assert.equal(tt(app, tin), 'se_nop');
  assert.equal(app.dang.donCuaTin(tin), null);
});

test('xoá đơn không lôi lại tin mà người dùng đã bỏ', async (t) => {
  const { app, ok } = await moApp(t);
  const tin = themTin(app);
  const { don } = await ok('POST', '/api/don', { tin_id: tin });
  app.db.prepare("UPDATE tin SET trang_thai = 'bo' WHERE id = ?").run(tin);
  await ok('DELETE', `/api/don/${don.id}`);
  assert.equal(tt(app, tin), 'bo');
});

test('ghi đơn hỏng giữa chừng thì tin không đổi trạng thái', async (t) => {
  const { app, goi } = await moApp(t);
  const tin = themTin(app, { trang_thai: 'se_nop' });
  app.db.exec("CREATE TRIGGER hong BEFORE UPDATE OF trang_thai ON tin BEGIN SELECT RAISE(ABORT, 'giả lỗi'); END");
  assert.equal((await goi('POST', '/api/don', { tin_id: tin })).status, 500);
  assert.equal(app.db.prepare('SELECT count(*) n FROM don').get().n, 0);
  assert.equal(tt(app, tin), 'se_nop');
});

test('cùng một chỗ ở nguồn khác (tin trùng) thì không ghi gửi lần hai', async (t) => {
  const { app, ok, goi } = await moApp(t);
  const goc = themTin(app);
  const trung = themTin(app, { trung_voi: goc });
  await ok('POST', '/api/don', { tin_id: goc });
  assert.equal((await goi('POST', '/api/don', { tin_id: trung })).status, 409);
});

test('từng gửi công ty này rồi thì nhắc, nhưng vẫn cho ghi', async (t) => {
  const { ok } = await moApp(t);
  await ok('POST', '/api/don', { cong_ty: 'Kho Vận Cá Chép Bay', vi_tri: 'Kế hoạch', gui_ngay: '2026-12-01' });
  const r = await ok('POST', '/api/don', { cong_ty: 'Kho Vận Cá Chép Bay', vi_tri: 'Mua hàng' });
  assert.match(r.canh_bao, /01\/12\/2026 \(Kế hoạch\)/);
});

test('dữ liệu sai thì báo câu dễ hiểu, không lưu gì', async (t) => {
  const { app, goi } = await moApp(t);
  const sai = [
    {},
    { cong_ty: '   ' },
    { cong_ty: 'A', gui_ngay: '2026-12-26' },
    { cong_ty: 'A', gui_ngay: '2026-02-31' },
    { cong_ty: 'A', gui_ngay: '25/12/2026' },
    { cong_ty: { a: 1 } },
    { tin_id: 999 },
    { tin_id: 'abc' },
    { tin_id: 1.5 },
  ];
  for (const b of sai) {
    const r = await goi('POST', '/api/don', b);
    assert.ok(r.status >= 400 && r.status < 500, `${JSON.stringify(b)} ra ${r.status}`);
    assert.ok(r.o.loi.thong_bao.length > 5);
  }
  assert.equal(app.db.prepare('SELECT count(*) n FROM don').get().n, 0);
  for (const id of ['0', '-1', 'abc', '99', '1e9', '%00']) assert.equal((await goi('PATCH', `/api/don/${id}`, { kenh: 'x' })).status, 404, id);
});

test('đúng số ngày thì thành im_lang, chưa tới thì chưa', async (t) => {
  const { app, ok, datNgay } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  const xem = async () => (await ok('GET', '/api/dang')).don.find((d) => d.id === don.id);
  datNgay('2027-01-14');
  assert.equal((await xem()).trang_thai, 'dang_cho');
  datNgay('2027-01-15');
  assert.equal((await xem()).trang_thai, 'im_lang');
  assert.equal((await xem()).su_kien.length, 1, 'mở nhiều lần không ghi thêm sự kiện');
  await ok('PUT', '/api/cai-dat', { im_lang_sau: 30 });
  const lai = await xem();
  assert.equal(lai.trang_thai, 'dang_cho', 'tăng số ngày chờ thì quay lại đang chờ');
  assert.equal(lai.su_kien.length, 0);
  assert.equal(app.db.prepare('SELECT count(*) n FROM su_kien').get().n, 0);
});

test('họ trả lời trễ sau khi đã im_lang', async (t) => {
  const { ok, datNgay } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  datNgay('2027-02-01');
  assert.equal((await ok('GET', '/api/dang')).don[0].trang_thai, 'im_lang');
  const r = await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'phong_van' });
  assert.equal(r.don.trang_thai, 'phong_van');
  assert.equal(r.don.tra_loi_ngay, '2027-02-01');
  datNgay('2027-06-01');
  assert.equal((await ok('GET', '/api/dang')).don[0].trang_thai, 'phong_van', 'đã trả lời thì không tự thành im lặng nữa');
});

test('im_lang mà người dùng nói vẫn chờ: nghe theo, đếm lại từ hôm đó', async (t) => {
  const { ok, datNgay } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  datNgay('2027-02-01');
  await ok('GET', '/api/dang');
  assert.equal((await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'dang_cho' })).don.trang_thai, 'dang_cho');
  assert.equal((await ok('GET', '/api/dang')).don[0].trang_thai, 'dang_cho');
  datNgay('2027-02-22');
  assert.equal((await ok('GET', '/api/dang')).don[0].trang_thai, 'im_lang');
});

test('hỏi lại rồi thì thời gian chờ đếm từ lần hỏi, và không nhắc hỏi nữa', async (t) => {
  const { ok, datNgay } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  datNgay('2027-01-10');
  const r = await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'hoi_lai' });
  assert.equal(r.don.hoi_lai_xong, true);
  datNgay('2027-01-20');
  assert.equal((await ok('GET', '/api/dang')).don[0].trang_thai, 'dang_cho');
  assert.equal((await ok('GET', '/api/hom-nay')).hoi_lai.length, 0);
});

test('thư tự động không tính là trả lời', async (t) => {
  const { ok } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A', gui_ngay: '2026-12-20' });
  const r = await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'thu_tu_dong' });
  assert.equal(r.don.tra_loi_ngay, null);
  assert.equal((await ok('GET', '/api/dang')).thong_ke.da_tra_loi, 0);
});

test('bấm nhầm Từ chối rồi sửa lại: thống kê trở về như chưa trả lời', async (t) => {
  const { ok } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'tu_choi' });
  assert.equal((await ok('GET', '/api/dang')).thong_ke.da_tra_loi, 1);
  const r = await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'dang_cho' });
  assert.equal(r.don.tra_loi_ngay, null);
  assert.equal(r.don.su_kien.length, 0);
  assert.equal((await ok('GET', '/api/dang')).thong_ke.da_tra_loi, 0);
});

test('phỏng vấn rồi mới bị từ chối: vẫn đếm là đã từng phỏng vấn; lùi lại thì về phỏng vấn', async (t) => {
  const { ok } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'phong_van' });
  await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'tu_choi' });
  const k = (await ok('GET', '/api/dang')).thong_ke;
  assert.deepEqual([k.phong_van, k.tu_choi, k.da_tra_loi], [1, 1, 1]);
  assert.equal((await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'phong_van' })).don.trang_thai, 'phong_van');
});

test('phỏng vấn ở ngày sau: ngày trả lời là hôm nay và không trôi theo ngày mở app', async (t) => {
  const { ok, goi, datNgay } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  const r = await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'phong_van', ngay: '2027-01-08', ghi_chu: '9 giờ, tầng 5' });
  assert.equal(r.don.tra_loi_ngay, '2026-12-25');
  datNgay('2027-01-03');
  const r2 = await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'ghi_chu', ghi_chu: 'mang laptop' });
  assert.equal(r2.don.tra_loi_ngay, '2026-12-25');
  const huy = await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'tu_choi' });
  assert.equal(huy.don.trang_thai, 'tu_choi', 'bị từ chối trước ngày phỏng vấn thì kết quả vẫn là từ chối');
  assert.equal((await goi('POST', `/api/don/${don.id}/su-kien`, { loai: 'tu_choi', ngay: '2027-05-01' })).status, 400);
  assert.equal((await goi('POST', `/api/don/${don.id}/su-kien`, { loai: 'tra_loi', ngay: '2026-01-01' })).status, 400);
  assert.equal((await goi('POST', `/api/don/${don.id}/su-kien`, { loai: 'xoa_het' })).status, 400);
});

test('ghi bù sự kiện cũ không làm lùi trạng thái', () => {
  const s = (id, ngay, loai) => ({ id, ngay, loai });
  const nay = '2026-12-31';
  assert.equal(suyRa([s(1, '2026-12-20', 'tu_choi'), s(2, '2026-12-10', 'phong_van')], nay).trang_thai, 'tu_choi');
  assert.equal(suyRa([s(1, '2026-12-20', 'phong_van'), s(2, '2026-12-10', 'tra_loi')], nay).trang_thai, 'phong_van');
  assert.equal(suyRa([s(1, '2026-12-20', 'phong_van'), s(2, '2026-12-10', 'tra_loi')], nay).tra_loi_ngay, '2026-12-10');
  assert.equal(suyRa([s(1, '2026-12-10', 'tu_choi'), s(2, '2026-12-20', 'phong_van')], nay).trang_thai, 'phong_van', 'từ chối rồi gọi lại phỏng vấn');
});

test('sửa ngày gửi thì ngày hỏi lại đi theo, trừ khi đã tự chỉnh', async (t) => {
  const { ok } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  assert.equal((await ok('PATCH', `/api/don/${don.id}`, { gui_ngay: '2026-12-20' })).don.hoi_lai_ngay, '2026-12-27');
  await ok('PATCH', `/api/don/${don.id}`, { hoi_lai_ngay: '2027-01-05' });
  assert.equal((await ok('PATCH', `/api/don/${don.id}`, { gui_ngay: '2026-12-21' })).don.hoi_lai_ngay, '2027-01-05');
});

test('xoá một sự kiện ghi nhầm', async (t) => {
  const { ok, goi } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  const r = await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'nhan' });
  const s = await ok('DELETE', `/api/don/${don.id}/su-kien/${r.don.su_kien[0].id}`);
  assert.equal(s.don.trang_thai, 'dang_cho');
  assert.equal(s.don.tra_loi_ngay, null);
  assert.equal((await goi('DELETE', `/api/don/${don.id}/su-kien/77`)).status, 404);
});

test('xoá tin thì đơn đã gửi vẫn còn', async (t) => {
  const { app, ok } = await moApp(t);
  const tin = themTin(app);
  await ok('POST', '/api/don', { tin_id: tin });
  app.db.prepare('DELETE FROM tin WHERE id = ?').run(tin);
  const { don } = await ok('GET', '/api/dang');
  assert.equal(don.length, 1);
  assert.equal(don[0].tin_id, null);
});

test('bài đã đăng và người liên hệ', async (t) => {
  const { ok, goi } = await moApp(t);
  const { bai_dang: b } = await ok('POST', '/api/bai-dang', { nen_tang: 'TopCV', link: 'https://example.com/ho-so' });
  assert.equal(b.dang_mo, true);
  assert.equal(b.loai, 'ho_so');
  assert.equal((await goi('POST', '/api/bai-dang', { nen_tang: 'X', link: 'javascript:alert(1)' })).status, 400);
  assert.equal((await goi('PATCH', `/api/bai-dang/${b.id}`, { link: 'JaVaScRiPt:alert(1)' })).status, 400);
  assert.equal((await goi('POST', '/api/bai-dang', { link: 'https://example.com' })).status, 400);
  await ok('POST', `/api/bai-dang/${b.id}/lien-he`, { ai: 'Chị nhân sự Gốm Con Ốc Vàng' });
  assert.equal((await goi('POST', `/api/bai-dang/${b.id}/lien-he`, {})).status, 400);
  const d = await ok('GET', '/api/dang');
  assert.equal(d.bai_dang[0].so_lien_he, 1);
  assert.equal(d.thong_ke.lien_he_tu_bai_dang, 1);
  assert.equal(d.thong_ke.da_gui, 0, 'bài đăng không lẫn với nơi đã gửi');
  await ok('PATCH', `/api/bai-dang/${b.id}`, { dang_mo: false, lam_moi_ngay: '2026-12-25' });
  await ok('DELETE', `/api/bai-dang/${b.id}/lien-he/${d.bai_dang[0].lien_he[0].id}`);
  await ok('DELETE', `/api/bai-dang/${b.id}`);
  assert.equal((await ok('GET', '/api/dang')).bai_dang.length, 0);
});

test('lịch: hạn phải xác nhận trước, đơn và phỏng vấn tải được tệp .ics', async (t) => {
  const { app, ok, goi } = await moApp(t);
  const lay = (id) => { const r = app.db.prepare('SELECT * FROM tin WHERE id = ?').get(id); return r ? { ...r, phieu: JSON.parse(r.phieu) } : null; };
  app.doc = { ...app.doc, layTin: app.doc?.layTin ?? lay };
  const chua = themTin(app, { han_nop: '2027-01-10' });
  const khong = themTin(app);
  const qua = themTin(app, { han_nop: '2026-12-20', han_xac_nhan: 1 });
  const duoc = themTin(app, { han_nop: '2027-01-10', han_xac_nhan: 1, link: 'https://example.com/tin?id=1' });
  assert.equal((await goi('GET', `/api/lich/han/${chua}`)).status, 409);
  assert.equal((await goi('GET', `/api/lich/han/${khong}`)).status, 400);
  assert.equal((await goi('GET', `/api/lich/han/${qua}`)).status, 409);
  assert.equal((await goi('GET', '/api/lich/han/999')).status, 404);
  assert.equal((await goi('GET', '/api/lich/la/1')).status, 404);
  const a = await goi('GET', `/api/lich/han/${duoc}`);
  assert.equal(a.status, 200);
  assert.match(a.dau['content-type'], /^text\/calendar/);
  assert.match(a.dau['content-disposition'], /attachment; filename="han-nop-\d+\.ics"/);
  assert.match(a.chu, /URL:https:\/\/example\.com\/tin\?id=1\r\n/);
  const b = await goi('GET', `/api/lich/han/${duoc}`);
  const uid = (s) => /UID:(.+)\r\n/.exec(s)[1];
  assert.equal(uid(a.chu), uid(b.chu), 'tải lại phải ra cùng UID');
  const { don } = await ok('POST', '/api/don', { cong_ty: 'Gấu Trúc; Đội, Nón', kenh: 'Email' });
  assert.match((await goi('GET', `/api/lich/hoi-lai/${don.id}`)).chu, /SUMMARY:Hỏi lại Gấu Trúc\\; Đội\\, Nón\r\n/);
  const pv = await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'phong_van', ngay: '2027-01-08' });
  assert.match((await goi('GET', `/api/lich/phong-van/${pv.don.su_kien[0].id}`)).chu, /DTSTART;VALUE=DATE:20270108/);
  assert.match((await ok('GET', `/api/lich-google/hoi-lai/${don.id}`)).link, /^https:\/\/calendar\.google\.com\//);
});

test('đơn đã im lặng, bấm nhầm Phỏng vấn rồi hoàn tác: không còn dấu "họ đã trả lời"', async (t) => {
  const { ok } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'Cá Chép Bay', gui_ngay: '2026-10-01' });
  assert.equal(don.trang_thai, 'im_lang');
  assert.equal((await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'phong_van' })).don.trang_thai, 'phong_van');
  const ve = (await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'im_lang' })).don;
  assert.equal(ve.trang_thai, 'im_lang');
  assert.equal(ve.tra_loi_ngay, null);
  assert.ok(!ve.su_kien.some((s) => s.loai === 'phong_van'));
  const nham = (await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'phong_van', ngay: '2027-01-05' })).don;
  assert.equal(nham.trang_thai, 'phong_van');
  assert.equal((await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'im_lang' })).don.tra_loi_ngay, null);
});

test('phỏng vấn thật từ trước rồi mới im lặng: vẫn giữ là họ đã trả lời', async (t) => {
  const { ok } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'Cá Chép Bay', gui_ngay: '2026-11-20' });
  await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'phong_van', ngay: '2026-12-01' });
  const ve = (await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'im_lang' })).don;
  assert.equal(ve.trang_thai, 'im_lang');
  assert.equal(ve.tra_loi_ngay, '2026-12-01');
});

test('nhận rồi bấm nhầm Từ chối, hoàn tác về Nhận: không thừa sự kiện', async (t) => {
  const { ok } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'Cá Chép Bay', gui_ngay: '2026-12-01' });
  await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'nhan', ngay: '2026-12-20' });
  await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'tu_choi' });
  const ve = (await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'nhan' })).don;
  assert.deepEqual(ve.su_kien.map((s) => s.loai), ['nhan']);
});

test('ghi bù "họ trả lời" cho đơn app đã tự cho là im lặng: đơn sống lại, mốc im lặng biến mất', async (t) => {
  const { ok } = await moApp(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'Cá Chép Bay', gui_ngay: '2026-11-01' });
  assert.equal(don.trang_thai, 'im_lang');
  const bu = (await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'tra_loi', ngay: '2026-11-10' })).don;
  assert.equal(bu.trang_thai, 'dang_cho');
  assert.equal(bu.tra_loi_ngay, '2026-11-10');
  assert.deepEqual(bu.su_kien.map((s) => s.loai), ['tra_loi']);
  const xoa = (await ok('DELETE', `/api/don/${don.id}/su-kien/${bu.su_kien[0].id}`)).don;
  assert.equal(xoa.trang_thai, 'im_lang');
  assert.equal(xoa.tra_loi_ngay, null);
});
