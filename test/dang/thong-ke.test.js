import test from 'node:test';
import assert from 'node:assert/strict';
import { thongKe } from '../../src/dang/thong-ke.js';
import { congNgay } from '../../src/loi/ngay.js';

const NAY = '2026-12-25';
const don = (truoc, d = {}) => ({ gui_ngay: congNgay(NAY, -truoc), trang_thai: 'dang_cho', tra_loi_ngay: null, nguon_ten: 'A', kenh: '', ban_cv: 'v1', su_kien: [], ...d });
const nhieu = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const tinh = (ds) => thongKe(ds, { homNay: NAY, imLangSau: 21, lienHe: 0 });

test('chưa gửi nơi nào: không chia cho 0', () => {
  const k = tinh([]);
  assert.equal(k.phan_tram, null);
  assert.equal(k.cau, 'Chưa gửi nơi nào');
});

test('câu đếm cộng lại đủ số nơi đã gửi', () => {
  const ds = [...nhieu(2, () => don(10, { tra_loi_ngay: '2026-12-20' })), ...nhieu(5, () => don(3)), don(30, { trang_thai: 'im_lang' })];
  const k = tinh(ds);
  assert.equal(k.cau, '2 trong 8 nơi đã trả lời, 5 nơi còn đang chờ, 1 nơi im lặng');
  assert.equal(k.da_tra_loi + k.dang_cho + k.im_lang + k.rut, k.da_gui);
});

test('19 nơi đủ ngày thì chưa có phần trăm, 20 nơi thì có', () => {
  assert.equal(tinh(nhieu(19, () => don(30, { trang_thai: 'im_lang' }))).phan_tram, null);
  assert.equal(tinh(nhieu(20, () => don(21, { trang_thai: 'im_lang' }))).phan_tram, 0);
  assert.equal(tinh(nhieu(20, () => don(20))).phan_tram, null, 'mới 20 ngày là chưa đủ ngày');
});

test('nơi mới gửi, kể cả nơi trả lời sớm, không làm đẹp hay làm xấu phần trăm', () => {
  const cu = nhieu(20, (i) => don(40, i < 5 ? { tra_loi_ngay: '2026-12-01' } : { trang_thai: 'im_lang' }));
  assert.equal(tinh(cu).phan_tram, 25);
  assert.equal(tinh([...cu, ...nhieu(10, () => don(2, { tra_loi_ngay: NAY }))]).phan_tram, 25);
  assert.equal(tinh([...cu, ...nhieu(10, () => don(2))]).phan_tram, 25);
  const [thap, cao] = tinh(cu).phan_tram_khoang;
  assert.ok(thap >= 10 && thap <= 12 && cao >= 46 && cao <= 48, `${thap}-${cao}`);
});

test('tự rút khi họ chưa trả lời thì không tính là họ im lặng', () => {
  const ds = [...nhieu(20, (i) => don(40, i < 10 ? { tra_loi_ngay: '2026-12-01' } : { trang_thai: 'im_lang' })), ...nhieu(5, () => don(40, { trang_thai: 'rut' }))];
  assert.equal(tinh(ds).phan_tram, 50);
});

test('đếm theo nguồn và theo bản CV, không có tên thì vẫn có nhãn', () => {
  const k = tinh([don(1), don(1, { tra_loi_ngay: NAY }), don(1, { nguon_ten: '', kenh: 'Email', ban_cv: '' }), don(1, { nguon_ten: '', ban_cv: '' })]);
  assert.deepEqual(k.theo_nguon.map((x) => ({ ...x })), [{ ten: 'A', da_gui: 2, da_tra_loi: 1 }, { ten: 'Email', da_gui: 1, da_tra_loi: 0 }, { ten: 'Tự thêm', da_gui: 1, da_tra_loi: 0 }]);
  assert.equal(k.theo_ban_cv.reduce((a, b) => a + b.da_gui, 0), 4);
});
