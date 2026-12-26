import test from 'node:test';
import assert from 'node:assert/strict';
import { moApp } from '../giup/app.js';

// Mọi đường có tham số phải trả câu lỗi đàng hoàng khi mã không tồn tại, không được sập thành 500.
test('đường nào có :tham_so cũng chịu được mã lạ', async (t) => {
  const { goi } = await moApp(t);
  const duong = [
    ['GET', '/api/tin/X'], ['PATCH', '/api/tin/X', { trang_thai: 'giu' }], ['DELETE', '/api/tin/X'],
    ['PATCH', '/api/viec/X', { ten: 'Lập bảng' }], ['DELETE', '/api/viec/X'], ['PUT', '/api/cv/ky-nang/X', { muc: 'co' }],
    ['GET', '/api/duyet/X'], ['GET', '/api/duyet/X/hoi'], ['POST', '/api/duyet/X/thu', {}], ['POST', '/api/duyet/X/ai', {}],
    ['PATCH', '/api/don/X', { ghi_chu: 'a' }], ['DELETE', '/api/don/X'], ['POST', '/api/don/X/su-kien', { loai: 'tra_loi' }],
    ['PATCH', '/api/bai-dang/X', { ghi_chu: 'a' }], ['DELETE', '/api/bai-dang/X'], ['POST', '/api/bai-dang/X/lien-he', {}],
    ['GET', '/api/lich/han/X'], ['GET', '/api/lich-google/hoi-lai/X'], ['PATCH', '/api/nguon/X', { bat: true }], ['DELETE', '/api/nguon/X'],
  ];
  for (const [cach, d, than] of duong) for (const x of ['999999', 'abc', '-1', '1.5', '%00', '__proto__', '9'.repeat(40)]) {
    const r = await goi(cach, d.replace('X', x), than);
    assert.ok(r.status >= 400 && r.status < 500, `${cach} ${d.replace('X', x)} trả ${r.status}`);
  }
});

test('sửa, chọn mức, xoá trong phần CV chạy qua đúng đường mạng', async (t) => {
  const { ok } = await moApp(t);
  const { viec } = await ok('POST', '/api/viec', { ten: 'Lập bảng tồn kho', ky_nang: ['excel'] });
  assert.equal((await ok('PATCH', `/api/viec/${viec.id}`, { ten: 'Lập bảng tồn kho tuần' })).viec.ten, 'Lập bảng tồn kho tuần');
  await ok('PUT', '/api/cv/ky-nang/sap', { muc: 'moi_hoc' });
  assert.equal((await ok('GET', '/api/cv')).ky_nang.find((k) => k.id === 'sap').muc, 'moi_hoc');
  await ok('DELETE', `/api/viec/${viec.id}`);
  assert.equal((await ok('GET', '/api/cv')).viec.length, 0);
});
