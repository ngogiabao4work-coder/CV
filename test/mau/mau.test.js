import test from 'node:test';
import assert from 'node:assert/strict';
import { moApp } from '../giup/app.js';
import { docMau, cham } from './cham.js';

// Thêm một thư mục mẫu khác (vd bộ giấu) bằng biến RADAR_MAU.
const thuMuc = process.env.RADAR_MAU || import.meta.dirname;
const mau = docMau(thuMuc);

test('bộ đọc bằng luật: không lỗi nặng, đúng ít nhất 85% số mục', async (t) => {
  const { app, datNgay } = await moApp(t);
  let tong = 0;
  let dung = 0;
  for (const m of mau) {
    await t.test(m.ten, () => {
      datNgay(m.dap.hom_nay);
      const k = cham(m, app.doc.docTin(m.chu, m.dap.cho_san));
      tong += k.tong;
      dung += k.dung;
      t.diagnostic(`${m.ten}: ${k.dung}/${k.tong}${k.nhe.length ? '\n    ' + k.nhe.join('\n    ') : ''}`);
      assert.deepEqual(k.nang, []);
    });
  }
  t.diagnostic(`Tổng: ${dung}/${tong} (${Math.round((100 * dung) / tong)}%)`);
  assert.ok(dung / tong >= 0.85, `mới đúng ${dung}/${tong}`);
});

test('mẫu nào cũng là hư cấu', () => {
  for (const m of mau) for (const e of m.chu.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? []) assert.match(e, /@example\.com$/, m.ten);
});
