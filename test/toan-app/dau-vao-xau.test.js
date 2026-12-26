import test from 'node:test';
import assert from 'node:assert/strict';
import { moApp } from '../giup/app.js';

// Tin dán vào có thể là bất cứ thứ gì: rất dài, toàn ký tự lạ, cố tình làm biểu thức tìm kiếm chạy mãi.
const n = 60_000;
const XAU = {
  trong: '   \n\n\t ',
  mot_chu: 'a',
  toan_cach: ' '.repeat(n),
  toan_xuong_dong: '\n'.repeat(n),
  toan_so: '1'.repeat(n),
  so_gach: '01/'.repeat(n / 3),
  so_cham: '1.'.repeat(n / 2),
  a_cong: 'a@'.repeat(n / 2),
  email_dai: `${'a.'.repeat(n / 2)}@example`,
  mo_ngoac: '('.repeat(n),
  the_mo: '<'.repeat(n),
  the_do: '<a '.repeat(n / 3),
  chu_thich: '<!--'.repeat(n / 4),
  gach: '-'.repeat(n),
  dau_cong: '• '.repeat(n / 2),
  tu_lien: 'thực tập sinh '.repeat(n / 14),
  yeu_cau_lien: 'yêu cầu: '.repeat(n / 9),
  tuyen_lien: 'tuyển '.repeat(n / 6),
  ngay_lien: 'ngày 12 tháng 01 '.repeat(n / 17),
  ngay_tuan: '3-4-5-6 ngày/tuần '.repeat(n / 18),
  tu_hop: 'e\u0301'.repeat(n / 2),
  dau_chong: 'a' + '\u0301'.repeat(n),
  emoji: '👩‍💻'.repeat(n / 5),
  nua_emoji: '\uD83D'.repeat(n),
  dao_chieu: '\u202Eabc\u202C'.repeat(n / 5),
  khong_byte: '\u0000'.repeat(n),
  ngay_sai: 'Hạn nộp: 45/13/2026, 30/02/2027, 00/00/0000, 31/04, 99.99.99',
  json: '{"han_nop":"2030-01-01"}'.repeat(1000),
  mot_dong_dai: 'yêu cầu excel hoặc sap và python '.repeat(n / 34),
  phay: 'excel, '.repeat(n / 7),
  ma: '__proto__ constructor toString hasOwnProperty',
};

test('đầu vào xấu: không ném lỗi lạ, không treo, hạn nộp không bịa', async (t) => {
  const { app } = await moApp(t);
  for (const [ten, chu] of Object.entries(XAU)) {
    await t.test(ten, () => {
      const t0 = performance.now();
      const p = app.doc.docTin(chu, {});
      const ms = performance.now() - t0;
      assert.ok(ms < 1500, `mất ${Math.round(ms)} ms cho ${chu.length} ký tự`);
      assert.ok(Array.isArray(p.yeu_cau));
      if (p.han_nop.ngay) assert.match(p.han_nop.ngay, /^20\d\d-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/);
      if (ten !== 'ngay_lien') assert.equal(p.han_nop.ngay, null);
      assert.doesNotThrow(() => JSON.stringify(p));
    });
  }
});

test('dán chữ xấu qua API: ra 200 hoặc câu lỗi, không bao giờ 500', async (t) => {
  const { goi } = await moApp(t);
  for (const [ten, chu] of Object.entries(XAU)) {
    const r = await goi('POST', '/api/tin/dan', { chu });
    assert.ok(r.status < 500, `${ten} ra ${r.status}`);
  }
  for (const b of [{}, { chu: null }, { chu: 5 }, { chu: ['a'] }, { chu: { a: 1 } }, { chu: 'Thực tập sinh kho', link: 'javascript:alert(1)' }, { chu: 'Thực tập sinh kho 2', link: 7 }]) {
    const r = await goi('POST', '/api/tin/dan', b);
    assert.ok(r.status < 500, `${JSON.stringify(b)} ra ${r.status}`);
  }
  for (const q of ['%', '_', "'", '"', '\\', 'a%00', '*', '(', '%25%25', 'x'.repeat(5000)]) {
    const r = await goi('GET', `/api/tin?loc=tat_ca&q=${encodeURIComponent(q)}`);
    assert.ok(r.status < 500, `tìm ${q.slice(0, 5)} ra ${r.status}`);
  }
  for (const d of ['?trang=-1', '?trang=abc', '?trang=1e99', '?loc=la', '?sap=la', '?nguon=abc', '/0', '/-1', '/abc', '/999999999999999999999']) {
    const r = await goi('GET', `/api/tin${d}`);
    assert.ok(r.status < 500, `/api/tin${d} ra ${r.status}`);
  }
  const ds = await goi('GET', '/api/tin?loc=tat_ca');
  assert.doesNotMatch(ds.chu, /javascript:alert/);
});
