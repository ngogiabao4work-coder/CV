import test from 'node:test';
import assert from 'node:assert/strict';
import { moApp, themTin } from '../giup/app.js';

const TIN = 'Công ty TNHH Gỗ Mèo Lười\nThực tập sinh mua hàng\nNơi làm: Quận 7, TP.HCM\nYêu cầu:\n- Excel\n- SAP là lợi thế\nHạn nộp: 15/01/2027';

test('phieu null, rỗng, hỏng: danh sách, chi tiết, kết luận đều chạy', async (t) => {
  const { app, goi } = await moApp(t);
  for (const phieu of ['{}', 'null', '', '[]', '{hỏng', '{"yeu_cau":3,"han_nop":"x"}']) {
    const id = themTin(app, { phieu });
    for (const d of [`/api/tin/${id}`, `/api/duyet/${id}`, `/api/duyet/${id}/hoi`]) assert.equal((await goi('GET', d)).status, 200, `${phieu} ${d}`);
    assert.ok(Array.isArray(app.doc.layTin(id).phieu.yeu_cau));
  }
  for (const d of ['/api/tin?loc=tat_ca', '/api/hom-nay', '/api/cv']) assert.equal((await goi('GET', d)).status, 200, d);
});

test('tin còn một ngày chưa hiểu: danh sách có cờ han_chua_ro; người dùng xác nhận rồi thì thôi', async (t) => {
  const { ok } = await moApp(t);
  const { id } = await ok('POST', '/api/tin/dan', { chu: TIN.replace('Hạn nộp:', 'Nhớ mốc') });
  const lay = async () => (await ok('GET', '/api/tin?loc=tat_ca')).tin[0];
  assert.deepEqual([(await lay()).han_nop, (await lay()).han_chua_ro], [null, true]);
  await ok('PATCH', `/api/tin/${id}`, { han_nop: '2027-01-15' });
  assert.deepEqual([(await lay()).han_nop, (await lay()).han_chua_ro], ['2027-01-15', false]);
});

test('cùng một tin từ hai nơi: gộp; xoá tin gốc thì bản trùng không hiện lại', async (t) => {
  const { app, ok } = await moApp(t);
  const a = app.doc.luuTin({ nguon_ten: 'Trang A', tieu_de: 'Thực tập sinh mua hàng', cong_ty: 'Công ty TNHH Gỗ Mèo Lười', chu_goc: TIN, link: 'https://a.example/1' });
  app.doc.luuTin({ nguon_ten: 'Trang B', tieu_de: 'Thực tập sinh mua hàng', cong_ty: 'Gỗ Mèo Lười', chu_goc: `${TIN}\nNguồn: trang B`, link: 'https://b.example/2' });
  assert.equal(a.ket, 'moi');
  const so = async () => (await ok('GET', '/api/tin?loc=tat_ca')).tin.length;
  assert.equal(await so(), 1);
  await ok('DELETE', `/api/tin/${a.id}`);
  assert.equal(await so(), 0);
});

test('đọc ảnh khi đang chọn không dùng AI: phải đồng ý trước, chưa đồng ý thì không gửi gì', async (t) => {
  const { app, goi } = await moApp(t);
  let gui = 0;
  app.ai.sanSang = async () => ({ claude: { co: false }, gemini: { co: true }, con_lai_hom_nay: 5 });
  app.ai.docAnh = async () => (gui++, 'chữ trong ảnh');
  const anh = { base64: 'iVBORw0KGgo=', kieu: 'image/png' };
  const r = await goi('POST', '/api/tin/anh', anh);
  assert.equal(r.status, 409);
  assert.match(r.chu, /can_dong_y/);
  assert.equal(gui, 0);
  assert.equal((await goi('POST', '/api/tin/anh', { ...anh, dong_y: true })).o.chu, 'chữ trong ảnh');
  assert.equal(gui, 1);
});

test('5.000 tin: lọc danh sách dưới 1,5 giây, lần sau dưới 0,5 giây', async (t) => {
  const { app, ok } = await moApp(t);
  const phieu = JSON.stringify(app.doc.docTin(TIN));
  app.db.exec('BEGIN');
  for (let i = 0; i < 5000; i++) themTin(app, { phieu });
  app.db.exec('COMMIT');
  const do1 = async () => {
    const t0 = performance.now();
    await ok('GET', '/api/tin?loc=can_xem');
    return performance.now() - t0;
  };
  const lan1 = await do1();
  const lan2 = await do1();
  assert.ok(lan1 < 1500 && lan2 < 500, `${Math.round(lan1)} ms rồi ${Math.round(lan2)} ms`);
});

test('trang ghi một nơi, tiêu đề ghi nơi khác trong khu vực đã chọn: không giấu, có nhắc xem lại', async (t) => {
  const { app } = await moApp(t);
  app.caiDat.dat('khu_vuc', ['hcm']);
  const luu = (tieu_de, link) => app.doc.luuTin({ nguon_ten: 'Trang A', tieu_de, cong_ty: 'Gỗ Mèo Lười', noi_lam: 'Hà Nội', chu_goc: `Theo dõi vật tư, mua hàng, tồn kho\n${link}`, link });
  const a = luu('Thực tập sinh kho (Củ Chi, có xe đưa đón)', 'https://a.example/1');
  assert.equal(a.ket, 'moi');
  assert.ok(app.doc.layTin(a.id).phieu.canh_bao.some((c) => /Nơi làm chưa khớp/.test(c)));
  assert.equal(luu('Thực tập sinh mua hàng', 'https://a.example/2').ket, 'an');
});

test('đọc lại bằng AI: tên đúng hơn vào cả danh sách; trường người dùng sửa tay còn nguyên', async (t) => {
  const { app, ok } = await moApp(t);
  const chu = 'Mèo Mun và những người bạn\nTuyển thực tập sinh kho lạnh ca sáng\nBiết Excel';
  const { id } = await ok('POST', '/api/tin/dan', { chu });
  app.ai.goi = async () => ({ cong_ty: { chu: 'Mèo Mun', goc: 'Mèo Mun và những người bạn' }, vi_tri: { chu: 'thực tập sinh kho lạnh', goc: 'Tuyển thực tập sinh kho lạnh ca sáng' } });
  let tin = (await ok('POST', `/api/tin/${id}/doc-lai`, { bang: 'claude' })).tin;
  assert.deepEqual([tin.cong_ty, tin.phieu.cong_ty, tin.tieu_de], ['Mèo Mun', 'Mèo Mun', 'Thực tập sinh kho lạnh']);
  await ok('PATCH', `/api/tin/${id}`, { phieu: { cong_ty: 'Tiệm Mèo Mun' } });
  for (const bang of ['claude', 'luat']) tin = (await ok('POST', `/api/tin/${id}/doc-lai`, { bang })).tin;
  assert.deepEqual([tin.cong_ty, tin.phieu.cong_ty], ['Tiệm Mèo Mun', 'Tiệm Mèo Mun']);
});

test('nguồn cho sẵn tên công ty thì AI không thay', async (t) => {
  const { app, ok } = await moApp(t);
  const { id } = app.doc.luuTin({ nguon_ten: 'Trang A', tieu_de: 'Thực tập sinh kho lạnh', cong_ty: 'Công ty TNHH Mèo Mun', chu_goc: 'Mèo Mun và những người bạn tìm thực tập sinh kho\nBiết Excel', link: 'https://a.example/9' });
  app.ai.goi = async () => ({ cong_ty: { chu: 'Mèo Mun', goc: 'Mèo Mun và những người bạn tìm thực tập sinh kho' } });
  assert.equal((await ok('POST', `/api/tin/${id}/doc-lai`, { bang: 'claude' })).tin.cong_ty, 'Công ty TNHH Mèo Mun');
});
