import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { moApp } from '../giup/app.js';
import { docMau } from '../mau/cham.js';

// App chưa biết gì về người dùng thì không được khuyên nộp.
const RONG = { bat_dau_tu: '2027-01-04', ngay_tuan: 6, so_thang: 6, khu_vuc: ['hcm', 'binh_duong', 'dong_nai', 'long_an'], con_sv_toi: '2027-09-30', toan_thoi_gian: true };
const mau = docMau(join(import.meta.dirname, '../mau'));
const tin = (...yc) => `Công ty Hư Cấu Mây Trắng tuyển Thực tập sinh kho\nNơi làm: Quận 12, TP.HCM\nYêu cầu:\n${yc.map((x) => `- ${x}`).join('\n')}\nHạn nộp: 10/01/2027`;

test('kho trống: không mẫu nào có yêu cầu xét được mà ra "Nên nộp"', async (t) => {
  const { ok } = await moApp(t);
  await ok('PUT', '/api/cv/dieu-kien', RONG);
  let coXet = 0;
  for (const m of mau) {
    const { id } = await ok('POST', '/api/tin/dan', { chu: m.chu });
    const k = await ok('GET', `/api/duyet/${id}`);
    if (!k.dem.bat_buoc) continue;
    coXet++;
    assert.notEqual(k.ket, 'nen_nop', `${m.ten}: ${k.cau}`);
    assert.ok(!/nên nộp|cứ nộp/i.test(k.cau) || k.dieu_kien.some((d) => d.ket === 'vuong'), `${m.ten}: ${k.cau}`);
  }
  assert.ok(coXet >= 9, `mới xét được ${coXet} mẫu`);
  const { tin: ds } = await ok('GET', '/api/tin?loc=tat_ca');
  assert.ok(ds.every((x) => x.ket !== 'nen_nop' || !x.dem.bat_buoc), 'danh sách còn ghi Nên nộp');
});

test('biết đúng một nửa thì được khuyên nộp, chưa tới một nửa thì chưa', async (t) => {
  const { ok } = await moApp(t);
  await ok('PUT', '/api/cv/dieu-kien', RONG);
  await ok('PUT', '/api/cv/ky-nang/excel', { muc: 'co' });
  const xem = async (...yc) => ok('GET', `/api/duyet/${(await ok('POST', '/api/tin/dan', { chu: tin(...yc) })).id}`);
  const nua = await xem('Biết Excel', 'Biết SQL');
  assert.deepEqual([nua.dem.bat_buoc, nua.dem.co, nua.dem.chua_hoi, nua.ket], [2, 1, 1, 'nen_nop'], nua.cau);
  const it = await xem('Biết Excel', 'Biết SQL', 'Biết Python');
  assert.deepEqual([it.dem.bat_buoc, it.dem.co, it.dem.chua_hoi, it.ket], [3, 1, 2, 'hoi_them'], it.cau);
});

test('Hôm nay khi app chưa biết kỹ năng: vẫn gợi ý một tin, không hứa là hợp hay nên nộp', async (t) => {
  const { ok } = await moApp(t);
  await ok('PUT', '/api/cv/dieu-kien', RONG);
  for (const m of mau.slice(0, 7)) await ok('POST', '/api/tin/dan', { chu: m.chu });
  let nay = await ok('GET', '/api/hom-nay');
  assert.equal(nay.viec_chinh.loai, 'khai', 'chưa có việc nào thì mời dán CV trước');
  await ok('POST', '/api/viec', { ten: 'Phụ bán hàng ở hội chợ trường', ky_nang: [] });
  nay = await ok('GET', '/api/hom-nay');
  assert.equal(nay.viec_chinh.loai, 'xem');
  assert.ok(nay.viec_chinh.tin_id > 0, 'không gợi ý tin nào');
  assert.ok(!/nên nộp|hợp nhất|cứ nộp/i.test(`${nay.viec_chinh.tieu_de} ${nay.viec_chinh.mo_ta}`), nay.viec_chinh.mo_ta);
});

test('trả lời câu hỏi kỹ năng: kết luận, danh sách và Hôm nay đổi ngay', async (t) => {
  const { ok } = await moApp(t);
  await ok('PUT', '/api/cv/dieu-kien', RONG);
  await ok('POST', '/api/viec', { ten: 'Phụ bán hàng ở hội chợ trường', ky_nang: [] });
  const { id } = await ok('POST', '/api/tin/dan', { chu: tin('Biết Excel', 'Biết SQL') });
  const ketDs = async () => (await ok('GET', '/api/tin?loc=tat_ca')).tin[0].ket;
  assert.equal((await ok('GET', `/api/duyet/${id}`)).ket, 'hoi_them');
  assert.equal(await ketDs(), 'hoi_them');
  for (let i = 0; i < 2; i++) {
    const { cau_hoi } = await ok('GET', `/api/duyet/${id}/hoi`);
    assert.ok(cau_hoi, 'hết câu hỏi quá sớm');
    await ok('PUT', `/api/cv/ky-nang/${cau_hoi.id}`, { muc: 'co' });
  }
  assert.equal((await ok('GET', `/api/duyet/${id}/hoi`)).cau_hoi, null);
  assert.equal((await ok('GET', `/api/duyet/${id}`)).ket, 'nen_nop');
  assert.equal(await ketDs(), 'nen_nop');
  assert.match((await ok('GET', '/api/hom-nay')).viec_chinh.mo_ta, /hợp nhất/);
  // Trả lời "chưa từng" cũng là biết: phải khác với lúc chưa hỏi.
  for (const k of ['excel', 'sql']) await ok('PUT', `/api/cv/ky-nang/${k}`, { muc: 'chua_tung' });
  const k = await ok('GET', `/api/duyet/${id}`);
  assert.equal(k.ket, 'hoi_them');
  assert.equal(k.dem.thieu, 2);
  assert.ok(!/chưa biết|vài câu/.test(k.cau), k.cau);
});
