import test from 'node:test';
import assert from 'node:assert/strict';
import { moApp } from '../giup/app.js';

const TIN = 'Công ty Hư Cấu Mây Trắng tuyển Thực tập sinh kho\nNơi làm: Quận 12, TP.HCM\nYêu cầu: biết Excel';

test('Hôm nay phân biệt tin không ghi hạn với tin có ngày app chưa hiểu', async (t) => {
  for (const chuaRo of [false, true]) {
    const { app, ok } = await moApp(t);
    await ok('PUT', '/api/cv/dieu-kien', { ngay_tuan: 5, khu_vuc: ['hcm'] });
    await ok('POST', '/api/viec', { ten: 'Lập bảng tồn kho', ky_nang: ['excel'] });
    const { id } = await ok('POST', '/api/tin/dan', { chu: TIN });
    if (chuaRo) {
      const phieu = JSON.parse(app.db.prepare('SELECT phieu FROM tin WHERE id = ?').get(id).phieu);
      phieu.han_nop = { ngay: null, kieu: 'khong_ghi', chu: '05/01' };
      app.db.prepare('UPDATE tin SET phieu = ? WHERE id = ?').run(JSON.stringify(phieu), id);
    }
    await ok('PATCH', `/api/tin/${id}`, { trang_thai: 'se_nop' });
    const { mo_ta } = (await ok('GET', '/api/hom-nay')).viec_chinh;
    assert.match(mo_ta, chuaRo ? /chưa chắc là hạn nộp/ : /Tin không ghi hạn nộp/);
  }
});
