import test from 'node:test';
import assert from 'node:assert/strict';
import { moApp, themTin } from '../giup/app.js';
import { cachNgay, congNgay } from '../../src/loi/ngay.js';

// Bộ đọc và bộ duyệt được thay bằng bản giả: ở đây chỉ thử thứ tự chọn việc.
async function dung(t, { khai = true } = {}) {
  const m = await moApp(t);
  const { app } = m;
  app.doc = {
    ...app.doc,
    locLai: () => {},
    tomTatNhieu: (ids) => ids.map((id) => app.db.prepare('SELECT * FROM tin WHERE id = ?').get(id)).map((r) => ({ ...r, phieu: JSON.parse(r.phieu) })).map((x) => ({ id: x.id, tieu_de: x.tieu_de, cong_ty: x.cong_ty, trang_thai: x.trang_thai, han_nop: x.han_nop, han_xac_nhan: x.han_xac_nhan, con_ngay: x.han_nop ? cachNgay(app.homNay(), x.han_nop) : null, ket: x.phieu.ket ?? 'nen_nop', diem_xep: x.phieu.diem ?? 0, cau: x.phieu.cau ?? 'Nên nộp.' })),
  };
  if (khai) {
    await m.ok('PUT', '/api/cai-dat', { dieu_kien: { ngay_tuan: 4, so_thang: 3 } });
    app.db.prepare("INSERT INTO viec (ten, trang_thai, tao_luc) VALUES ('Đồ án', 'dung', '2026-12-01')").run();
  }
  const tin = (d, ket = {}) => themTin(app, { ...d, phieu: JSON.stringify(ket) });
  return { ...m, tin, xem: () => m.ok('GET', '/api/hom-nay') };
}

test('chưa khai gì thì việc đầu tiên là khai; khai điều kiện xong thì tới dán CV', async (t) => {
  const { ok, xem, tin } = await dung(t, { khai: false });
  tin({ trang_thai: 'se_nop', han_nop: '2026-12-26' });
  const a = (await xem()).viec_chinh;
  assert.equal(a.loai, 'khai');
  await ok('PUT', '/api/cai-dat', { dieu_kien: { so_thang: 3 } });
  const b = (await xem()).viec_chinh;
  assert.equal(b.loai, 'khai');
  assert.notEqual(a.tieu_de, b.tieu_de);
});

test('việc còn chờ duyệt chưa tính là đã khai', async (t) => {
  const { app, ok, xem } = await dung(t, { khai: false });
  await ok('PUT', '/api/cai-dat', { dieu_kien: { so_thang: 3 } });
  app.db.prepare("INSERT INTO viec (ten, trang_thai, tao_luc) VALUES ('Nháp', 'cho_duyet', '2026-12-01')").run();
  assert.equal((await xem()).viec_chinh.loai, 'khai');
});

test('đi hết thang ưu tiên từ trên xuống', async (t) => {
  const { app, ok, xem, tin } = await dung(t);
  assert.equal((await xem()).viec_chinh.loai, 'gom', 'chưa có tin nào');

  const la = tin({}, { ket: 'khoan' });
  assert.deepEqual([(await xem()).viec_chinh.loai, (await xem()).viec_chinh.tin_id], ['xem', undefined], 'chỉ có tin nên khoan thì không đẩy đích danh');
  const kem = tin({}, { ket: 'hoi_them', diem: 90 });
  assert.equal((await xem()).viec_chinh.tin_id, kem);
  const hop = tin({}, { ket: 'nen_nop', diem: 10 });
  assert.equal((await xem()).viec_chinh.tin_id, hop, 'nên nộp đứng trước hỏi thêm dù điểm thấp hơn');

  const s1 = tin({ trang_thai: 'se_nop', han_nop: '2027-01-20' }, { diem: 1 });
  assert.deepEqual([(await xem()).viec_chinh.loai, (await xem()).viec_chinh.tin_id], ['nop', s1]);
  const s2 = tin({ trang_thai: 'se_nop' }, { diem: 5 });
  assert.equal((await xem()).viec_chinh.tin_id, s2, 'hợp nhất trước');

  const { don } = await ok('POST', '/api/don', { cong_ty: 'Cầu Vồng', gui_ngay: '2026-12-18' });
  const h = (await xem()).viec_chinh;
  assert.deepEqual([h.loai, h.don_id], ['hoi_lai', don.id]);
  assert.match(h.mo_ta, /18\/12\/2026, 7 ngày/);

  const gap = tin({ trang_thai: 'se_nop', han_nop: '2026-12-28' }, { ket: 'hoi_them' });
  const g = (await xem()).viec_chinh;
  assert.deepEqual([g.loai, g.tin_id], ['nop', gap]);
  assert.match(g.mo_ta, /chưa xác nhận/);
  const gap2 = tin({ trang_thai: 'se_nop', han_nop: '2026-12-25', han_xac_nhan: 1 }, { ket: 'hoi_them' });
  assert.equal((await xem()).viec_chinh.tin_id, gap2);
  assert.match((await xem()).viec_chinh.mo_ta, /hôm nay là hạn cuối/);

  // Gửi hết, xem hết: nghỉ.
  for (const id of [gap, gap2, s1, s2]) await ok('POST', '/api/don', { tin_id: id });
  await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'hoi_lai' });
  assert.equal((await xem()).viec_chinh.loai, 'xem', 'đủ mức an toàn nhưng còn tin chưa xem');
  for (const id of [la, kem, hop]) app.db.prepare("UPDATE tin SET trang_thai = 'bo' WHERE id = ?").run(id);
  assert.equal((await xem()).viec_chinh.loai, 'nghi');
});

test('tin quá hạn, tin ẩn, tin trùng không bao giờ được đề nghị', async (t) => {
  const { xem, tin } = await dung(t);
  const goc = tin({ trang_thai: 'bo' });
  tin({ trang_thai: 'se_nop', han_nop: '2026-12-24' });
  tin({ trang_thai: 'se_nop', an: 1 });
  tin({ trung_voi: goc });
  const h = await xem();
  assert.deepEqual([h.viec_chinh.tin_id, h.cho_nop.length, h.sap_het_han.length], [undefined, 0, 0]);
  assert.equal(h.viec_chinh.loai, 'gom', 'đang thiếu nơi chờ mà hết tin thì gom thêm');
});

test('sắp hết hạn: trong 7 ngày, gần nhất trước, tối đa 10', async (t) => {
  const { xem, tin } = await dung(t);
  for (let i = 15; i >= 0; i--) tin({ han_nop: congNgay('2026-12-25', i % 9) });
  const ds = (await xem()).sap_het_han;
  assert.equal(ds.length, 10);
  assert.equal(ds[0].con_ngay, 0);
  assert.ok(ds.every((x, i) => x.con_ngay <= 7 && (!i || ds[i - 1].con_ngay <= x.con_ngay)));
});

test('kho hồ sơ: phỏng vấn vẫn là đang chờ, từ chối và im lặng thì không, có nơi nhận thì thôi đẩy', async (t) => {
  const { ok, xem, datNgay } = await dung(t);
  const ids = [];
  for (const c of ['A', 'B', 'C']) ids.push((await ok('POST', '/api/don', { cong_ty: c })).don.id);
  let k = (await xem()).kho;
  assert.deepEqual([k.dang_cho, k.can_them], [3, 1]);
  await ok('PATCH', `/api/don/${ids[0]}`, { trang_thai: 'phong_van' });
  await ok('PATCH', `/api/don/${ids[1]}`, { trang_thai: 'tu_choi' });
  k = (await xem()).kho;
  assert.deepEqual([k.dang_cho, k.can_them], [2, 2]);
  assert.match(k.cau, /phỏng vấn 1 nơi/);
  datNgay('2027-02-01');
  assert.equal((await xem()).kho.dang_cho, 1, 'nơi im lặng không còn là hàng tồn');
  await ok('PATCH', `/api/don/${ids[0]}`, { trang_thai: 'nhan' });
  assert.equal((await xem()).kho.can_them, 0);
});

test('lịch phỏng vấn sắp tới hiện ở Hôm nay, qua rồi thì hết', async (t) => {
  const { ok, xem, datNgay } = await dung(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'phong_van', ngay: '2026-12-28' });
  assert.equal((await xem()).sap_phong_van[0].con_ngay, 3);
  datNgay('2026-12-29');
  assert.equal((await xem()).sap_phong_van.length, 0);
});

test('được mời phỏng vấn thì đó là việc chính, trước mọi tin khác', async (t) => {
  const { ok, xem, tin } = await dung(t);
  tin({ trang_thai: 'se_nop', han_nop: '2026-12-27' });
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  await ok('PATCH', `/api/don/${don.id}`, { trang_thai: 'phong_van' });
  const a = await xem();
  assert.deepEqual([a.viec_chinh.loai, a.viec_chinh.chua_hen, a.viec_chinh.don_id], ['phong_van', true, don.id]);
  await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'phong_van', ngay: '2026-12-26', ghi_chu: '9 giờ' });
  const b = await xem();
  assert.equal(b.sap_phong_van.length, 1, 'có ngày hẹn thật thì mốc mời hôm nay phải mất');
  assert.match(b.viec_chinh.tieu_de, /Chuẩn bị phỏng vấn A/);
  assert.match(b.viec_chinh.mo_ta, /26\/12\/2026.*9 giờ/);
});

test('phỏng vấn còn 3 ngày nhường chỗ cho tin hết hạn hôm nay', async (t) => {
  const { ok, xem, tin } = await dung(t);
  const { don } = await ok('POST', '/api/don', { cong_ty: 'A' });
  await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'phong_van', ngay: '2026-12-28', ghi_chu: '9 giờ' });
  assert.equal((await xem()).viec_chinh.loai, 'phong_van');
  const gap = tin({ trang_thai: 'se_nop', han_nop: '2026-12-25' });
  assert.equal((await xem()).viec_chinh.tin_id, gap);
});
