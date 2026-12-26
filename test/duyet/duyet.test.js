import test from 'node:test';
import assert from 'node:assert/strict';
import { moApp } from '../giup/app.js';
import { anDanh, conRiengTu } from '../../src/duyet/an-danh.js';
import { dienTieuDe, mailto } from '../../src/duyet/thu.js';

const DK = { bat_dau_tu: '2027-01-04', ngay_tuan: 6, so_thang: 6, khu_vuc: ['hcm'], con_sv_toi: '2027-09-30', toan_thoi_gian: true };
const tin = (yc, them = '') => `Công ty TNHH Gỗ Mèo Lười\nThực tập sinh kế hoạch\nNơi làm: Quận 7, TP.HCM\nYêu cầu:\n${yc.map((x) => `- ${x}`).join('\n')}\n${them}\nHạn nộp: 15/01/2027`;
async function dung(t) {
  const m = await moApp(t);
  await m.ok('PUT', '/api/cv/dieu-kien', DK);
  return { ...m, xem: async (chu) => m.ok('GET', `/api/duyet/${(await m.ok('POST', '/api/tin/dan', { chu })).id}`) };
}

test('biết 1 trong 7 yêu cầu thì hỏi trước, không khuyên nộp', async (t) => {
  const { ok, xem } = await dung(t);
  await ok('PUT', '/api/cv/ky-nang/excel', { muc: 'co' });
  const k = await xem(tin(['Excel', 'SQL', 'Power BI', 'SAP', 'Python', 'AutoCAD', 'PowerPoint']));
  assert.deepEqual([k.dem.bat_buoc, k.dem.co, k.ket], [7, 1, 'hoi_them'], k.cau);
  assert.doesNotMatch(k.cau, /nên nộp|cứ nộp/i);
});

test('vướng cứng vẫn là "Khoan" dù chưa biết gì; không câu nào có phần trăm', async (t) => {
  const { xem } = await dung(t);
  const k = await xem(tin(['Excel', 'SQL']).replace('Quận 7, TP.HCM', 'Cầu Giấy, Hà Nội'));
  assert.equal(k.ket, 'khoan');
  assert.doesNotMatch(JSON.stringify([k.cau, k.ly_do]), /%/);
});

test('có một trong hai là đủ: "SAP hoặc Oracle"', async (t) => {
  const { ok, xem } = await dung(t);
  await ok('PUT', '/api/cv/ky-nang/tieng_anh', { muc: 'co' });
  const k = await xem(tin(['Biết tiếng Anh hoặc tiếng Nhật']));
  assert.deepEqual([k.dem.bat_buoc, k.dem.co, k.ket], [1, 1, 'nen_nop'], k.cau);
});

test('tin còn một ngày chưa hiểu thì kết luận nhắc xem lại', async (t) => {
  const { xem } = await dung(t);
  const k = await xem(tin(['Excel']).replace('Hạn nộp: 15/01/2027', 'Mốc cần nhớ 15/01/2027'));
  assert.ok(k.dieu_kien.some((d) => d.ten === 'Hạn nộp' && /xem lại/.test(d.chu)), JSON.stringify(k.dieu_kien));
});

test('thư: chỉ kể việc có thật, chỗ thiếu để [...], đúng tiêu đề tin đòi, Việt hay Anh theo tin', async (t) => {
  const { ok } = await dung(t);
  await ok('POST', '/api/viec', { ten: 'Lập bảng tồn kho Excel cho 40 mã hàng', ky_nang: ['excel'] });
  const viet = await ok('POST', '/api/tin/dan', { chu: tin(['Excel', 'SQL'], 'Gửi CV về tuyendung@gomeoluoi.example, tiêu đề: [Vị trí] - [Họ tên]') });
  const a = await ok('POST', `/api/duyet/${viet.id}/thu`, {});
  assert.equal(a.den, 'tuyendung@gomeoluoi.example');
  assert.match(a.tieu_de, /^Thực tập sinh kế hoạch - \[Họ tên\]$/);
  assert.match(a.noi_dung, /40 mã hàng/);
  assert.match(a.noi_dung, /\[Trường\]/);
  assert.doesNotMatch(a.noi_dung, /SQL/, 'không được nhận là biết SQL');
  const anh = await ok('POST', '/api/tin/dan', { chu: 'Blue Whale Trading is looking for a Supply Chain Intern to join our team in District 7.\nRequirements:\n- Good Excel skills\nApply by 15 Jan 2027 via hr@bluewhale.example' });
  assert.match((await ok('POST', `/api/duyet/${anh.id}/thu`, {})).noi_dung, /^Dear Blue Whale Trading/);
});

test('mailto: mã hoá đúng, không chèn được đầu thư, dài mấy cũng cắt an toàn', () => {
  const m = mailto('hr@a.example', 'Ứng tuyển & hỏi?\r\nBcc: x@y.example', `Dòng một\n${'Kính gửi anh chị ạ. '.repeat(20)}\n`.repeat(30));
  assert.ok(m.length <= 1900);
  const u = new URL(m);
  assert.equal(u.pathname, 'hr@a.example');
  assert.deepEqual([...u.searchParams.keys()], ['subject', 'body']);
  assert.doesNotMatch(u.searchParams.get('subject'), /[\r\n]/);
  assert.doesNotMatch(mailto('a@b.example?bcc=x@y.example', 't', 'n'), /\?bcc=/);
});

test('điền tiêu đề thư theo mẫu của tin', () => {
  assert.equal(dienTieuDe('[Vị trí] - Họ tên', 'Thực tập sinh kho'), 'Thực tập sinh kho - [Họ tên]');
});

test('ẩn danh: SĐT, email, link, MSSV, ngày sinh, địa chỉ, họ tên viết hoa đều mất; số liệu công việc còn nguyên', () => {
  const kin = [['Mr. Lam 0987 654 321', /0987|Lam/], ['hu.cau@example.com', /hu\.cau/], ['hucau at gmail dot com', /hucau/], ['https://example.com/hu-cau', /example\.com/], ['MSSV B2212345', /2212345/], ['sinh 01/02/2005', /2005/], ['12/3 Nguyễn Trãi, phường 5, quận 10', /Trãi/], ['Làm cùng Nguyễn Văn Hư Cấu', /Hư Cấu/]];
  for (const [s, re] of kin) {
    const r = anDanh(s);
    assert.doesNotMatch(r, re, s);
    assert.equal(conRiengTu(r), false, r);
  }
  assert.equal(anDanh('Tính tồn kho an toàn 98% cho 1.200 mã'), 'Tính tồn kho an toàn 98% cho 1.200 mã');
});

test('"3-4 buổi" không bị nói chắc thành số ngày; điều chưa rõ nằm trong khung kết luận', async (t) => {
  const { ok, xem } = await dung(t);
  await ok('PUT', '/api/cv/ky-nang/excel', { muc: 'co' });
  const chu = (k) => k.dieu_kien.find((d) => d.ten === 'Số ngày mỗi tuần');
  assert.equal(chu(await xem(tin(['Excel'], 'Thời gian: 3-4 buổi/tuần'))).ket, 'dat', 'đi được 6 ngày thì rải kiểu nào cũng vừa');
  await ok('PUT', '/api/cv/dieu-kien', { ...DK, ngay_tuan: 3 });
  const k = await xem(tin(['Excel'], 'Lịch làm: 3-4 buổi/tuần, linh động'));
  assert.equal(chu(k).ket, 'chua_ro', chu(k).chu);
  assert.match(chu(k).chu, /3-4 buổi/);
  assert.ok(k.ly_do.some((x) => /^Chưa rõ: tin cần 3-4 buổi/.test(x)), JSON.stringify(k.ly_do));
});

test('thư tiếng Anh ghi ngày bằng chữ', async (t) => {
  const { ok } = await dung(t);
  const { id } = await ok('POST', '/api/tin/dan', { chu: 'Hu Cau Beverages Company\nSupply Chain Intern\nWe are looking for an intern to support our planning team.\nRequirements:\n- Good command of Excel\n- Able to work with the warehouse team every week\nSend your CV to hr@example.com' });
  const a = await ok('POST', `/api/duyet/${id}/thu`, {});
  assert.match(a.noi_dung, /from 4 January 2027/);
});
