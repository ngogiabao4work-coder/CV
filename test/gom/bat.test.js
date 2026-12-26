// Tệp .bat không chạy được ngoài Windows, nên ở đây chỉ kiểm những thứ hay làm cmd đọc sai.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GOC } from '../../src/app.js';

for (const ten of ['Chay-Radar.bat', 'Cai-them-Chrome.bat']) {
  test(`${ten}: xuống dòng CRLF, không dấu, nhãn và tệp nhắc tới đều có`, () => {
    const s = readFileSync(join(GOC, ten), 'latin1');
    assert.ok(/^[\x20-\x7e\r\n]*$/.test(s), 'có ký tự ngoài ASCII');
    assert.equal(s.replaceAll('\r\n', '').search(/[\r\n]/), -1, 'có dòng không phải CRLF');
    const nhan = [...s.matchAll(/^:(\w+)\r$/gm)].map((m) => m[1]);
    for (const [, n] of s.matchAll(/goto (\w+)/g)) assert.ok(nhan.includes(n), `thiếu nhãn ${n}`);
    const chu = [...s.matchAll(/type "([^"]+)"/g)].map((m) => m[1]);
    assert.ok(chu.length > 1);
    for (const t of chu) {
      const p = join(GOC, ...t.split('\\'));
      assert.ok(existsSync(p), t);
      // lệnh type đọc theo khúc 512 byte: tệp dài hơn có thể cắt đôi một chữ có dấu
      assert.ok(readFileSync(p).length < 512, `${t} dài quá`);
    }
  });
}
