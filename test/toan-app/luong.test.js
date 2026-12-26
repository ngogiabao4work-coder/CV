import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { moApp } from '../giup/app.js';
import { docMau } from '../mau/cham.js';

// Một buổi dùng app từ đầu tới cuối, qua đúng API mà giao diện gọi. Không ra mạng, không gọi AI.

const CV = `NGUYỄN VĂN HƯ CẤU
Email: hucau@example.com | SĐT: 0900 000 000

HỌC VẤN
Kỹ thuật hệ thống công nghiệp, năm cuối

DỰ ÁN
Đồ án phân loại ABC cho kho phụ tùng (nhóm 4 người)
- Lập bảng Excel theo dõi 320 mã hàng, dùng PivotTable và VLOOKUP
- Tính tồn kho an toàn và điểm đặt hàng cho 40 mã nhóm A

Bài tập lớn dự báo nhu cầu
- Dự báo nhu cầu 12 tháng bằng Python, so sai số giữa 3 cách

KỸ NĂNG
Excel, Power BI, Python, tiếng Anh TOEIC 700`;

test('từ lúc mở lần đầu tới lúc có người trả lời', async (t) => {
  const { app, ok, goi, datNgay } = await moApp(t);
  const mau = docMau(join(import.meta.dirname, '../mau'));

  assert.equal((await ok('GET', '/api/hom-nay')).viec_chinh.loai, 'khai');
  await ok('PUT', '/api/cv/dieu-kien', { bat_dau_tu: '2027-01-04', ngay_tuan: 4, so_thang: 3, khu_vuc: ['hcm', 'dong_nai'], toan_thoi_gian: false });

  const nhap = await ok('POST', '/api/cv/nhap', { chu: CV });
  assert.ok(nhap.viec.length >= 2, `tách được ${nhap.viec.length} việc`);
  assert.ok(!JSON.stringify(nhap.viec).includes('0900 000 000'), 'số điện thoại không phải việc đã làm');
  await ok('POST', '/api/cv/luu-nhap', { viec: nhap.viec.map((v) => ({ ...v, trang_thai: 'dung' })), ky_nang: nhap.ky_nang });
  const cv = await ok('GET', '/api/cv');
  for (const k of ['excel', 'python']) assert.equal(cv.ky_nang.find((x) => x.id === k)?.muc, 'co', k);

  const id = {};
  for (const m of mau) {
    const r = await ok('POST', '/api/tin/dan', { chu: m.chu });
    id[m.ten.slice(0, 2)] = r.id;
    assert.equal(r.ket === 'trung', false, m.ten);
  }
  assert.equal((await ok('POST', '/api/tin/dan', { chu: mau[0].chu })).ket, 'trung', 'dán lại đúng tin cũ');
  assert.equal((await ok('POST', '/api/tin/dan', { chu: mau[4].chu.normalize('NFC') })).ket, 'trung', 'cùng một tin, khác kiểu dấu');

  const ds = await ok('GET', '/api/tin?loc=can_xem');
  assert.ok(ds.tin.length >= 8);
  for (const x of ds.tin) assert.ok(['nen_nop', 'hoi_them', 'khoan'].includes(x.ket) && x.cau, JSON.stringify(x));
  assert.equal(ds.dem.can_xem, ds.tong);

  const quaHan = await ok('GET', `/api/tin/${id['08']}`);
  assert.equal(quaHan.ket_luan.ket, 'khoan', 'tin quá hạn');
  const nen = await ok('GET', `/api/tin/${id['01']}`);
  assert.notEqual(nen.ket_luan.ket, 'khoan');
  assert.equal(nen.don, null);
  const excel = nen.ket_luan.yeu_cau.find((y) => /^excel/.test(y.ky_nang ?? ''));
  assert.ok(excel.viec.length > 0, 'có bằng chứng thì chỉ ra việc nào');
  assert.doesNotMatch(JSON.stringify(ds.tin.map((x) => x.cau)), /%/, 'không hiện phần trăm độ hợp');

  await ok('PATCH', `/api/tin/${id['01']}`, { trang_thai: 'se_nop' });
  const thu = await ok('POST', `/api/duyet/${id['01']}/thu`, {});
  assert.equal(thu.den, 'tuyendung.cachepbay@example.com');
  assert.match(thu.mailto, /^mailto:tuyendung\.cachepbay@example\.com\?/);
  assert.doesNotMatch(thu.noi_dung, /SAP/i, 'thư không được nhận kỹ năng chưa có');

  const lich = await goi('GET', `/api/lich/han/${id['01']}`);
  if (lich.status === 409) await ok('PATCH', `/api/tin/${id['01']}`, { han_xac_nhan: true });
  assert.match((await goi('GET', `/api/lich/han/${id['01']}`)).chu, /DTSTART;VALUE=DATE:20270110/);

  const { don } = await ok('POST', '/api/don', { tin_id: id['01'], kenh: 'Email', ban_cv: 'CV kế hoạch' });
  const sau = await ok('GET', `/api/tin/${id['01']}`);
  assert.equal(sau.tin.trang_thai, 'da_nop');
  assert.equal(sau.don.id, don.id);

  datNgay('2027-01-02');
  const h = await ok('GET', '/api/hom-nay');
  assert.equal(h.hoi_lai[0].id, don.id);
  await ok('POST', `/api/don/${don.id}/su-kien`, { loai: 'phong_van', ngay: '2027-01-06' });
  assert.equal((await ok('GET', '/api/dang')).thong_ke.cau, '1 trong 1 nơi đã trả lời');

  const goiSaoLuu = await ok('GET', '/api/sao-luu');
  const moi = await moApp(t, { nay: '2027-01-02' });
  await moi.ok('POST', '/api/nap-lai', goiSaoLuu);
  assert.deepEqual(await moi.ok('GET', '/api/hom-nay'), await ok('GET', '/api/hom-nay'));
  assert.deepEqual(await moi.ok('GET', '/api/tin?loc=tat_ca'), await ok('GET', '/api/tin?loc=tat_ca'));
  assert.equal(app.db.prepare('PRAGMA foreign_key_check').all().length, 0);
});

test('3000 tin: danh sách và Hôm nay vẫn nhanh', async (t) => {
  const { app, ok } = await moApp(t);
  await ok('PUT', '/api/cv/dieu-kien', { ngay_tuan: 4, so_thang: 3, khu_vuc: ['hcm'] });
  await ok('POST', '/api/viec', { ten: 'Đồ án tồn kho', ky_nang: ['excel'], trang_thai: 'dung' });
  const chu = docMau(join(import.meta.dirname, '../mau'))[0].chu;
  for (let i = 0; i < 3000; i++) app.doc.luuTin({ nguon_id: null, nguon_ten: 'Thử', link: `https://example.com/tin/${i}`, tieu_de: `Thực tập sinh kế hoạch ${i}`, cong_ty: `Công ty Hư Cấu ${i}`, noi_lam: 'TP.HCM', chu_goc: `${chu}\nMã tin ${i * 7919}`, dang_ngay: '2026-12-20' });
  for (const d of ['/api/hom-nay', '/api/tin?loc=can_xem&sap=hop', '/api/tin?loc=can_xem&sap=han&trang=5', `/api/tin?loc=tat_ca&q=${encodeURIComponent('kế hoạch')}`, '/api/cv']) {
    // Lần đầu app phải đọc lại cả 3000 tin (khoảng 1 giây khi máy rảnh); giới hạn rộng vì các bài thử chạy song song.
    for (const [lan, toiDa] of [['lần đầu', 5000], ['lần sau', 700]]) {
      const t0 = performance.now();
      await ok('GET', d);
      const ms = performance.now() - t0;
      t.diagnostic(`${d} ${lan}: ${Math.round(ms)} ms`);
      assert.ok(ms < toiDa, `${d} ${lan} mất ${Math.round(ms)} ms`);
    }
  }
});

test('nạp lại ngay trong app đang chạy: không còn sót kết quả nhớ tạm của dữ liệu cũ', async (t) => {
  const { app, ok } = await moApp(t);
  const them = (cong_ty, tieu_de, nguon_ten = 'A') => app.doc.luuTin({ nguon_id: null, nguon_ten, link: `https://example.com/${encodeURIComponent(nguon_ten + cong_ty)}`, tieu_de, cong_ty, noi_lam: 'TP.HCM', chu_goc: `${tieu_de} tại ${cong_ty}. Yêu cầu: Excel, tiếng Anh. Từ khoá logistics, tồn kho.`, dang_ngay: '2026-12-20' });
  them('Cá Chép Bay', 'Thực tập sinh kế hoạch vật tư');
  await ok('GET', '/api/tin');
  const banA = await ok('GET', '/api/sao-luu');
  const banB = structuredClone(banA);
  Object.assign(banB.bang.tin[0], { cong_ty: 'Rùa Tốc Hành', tieu_de: 'Thực tập sinh điều phối vận tải', van_tay: 'khac', link: 'https://example.com/khac' });
  await ok('POST', '/api/nap-lai', banB);
  assert.equal((await ok('GET', '/api/tin')).tin[0].cong_ty, 'Rùa Tốc Hành');
  // Tin này từng có trong dữ liệu cũ, giờ không còn: phải là tin mới, không phải tin trùng.
  assert.notEqual(them('Cá Chép Bay', 'Thực tập sinh kế hoạch vật tư', 'B').ket, 'trung');
});
