import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { thuMucTam } from '../giup/app.js';

const GOC = join(import.meta.dirname, '../..');
const congTrong = () => new Promise((r) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });

/** Chạy server.js thật như khi bấm đúp .bat (không mở trình duyệt). */
function chay(cong, thuMuc, env = {}) {
  const p = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(GOC, 'server.js'), '--khong-mo'], { cwd: thuMuc, env: { ...process.env, RADAR_CONG: String(cong), RADAR_DATA: thuMuc, ...env } });
  p.ra = '';
  p.stdout.on('data', (d) => (p.ra += d));
  p.stderr.on('data', (d) => (p.ra += d));
  p.xong = new Promise((r) => p.on('exit', (ma, tinHieu) => r(ma ?? tinHieu)));
  return p;
}
const len = async (cong) => {
  for (let i = 0; i < 100; i++) {
    if (await fetch(`http://127.0.0.1:${cong}/api/song`).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('app không lên');
};

test('thư mục có dấu cách và dấu tiếng Việt, mở hai lần, tắt gọn', async () => {
  const goc = thuMucTam();
  const thuMuc = join(goc, 'Thư mục của tôi & (1) 100%');
  mkdirSync(thuMuc);
  const cong = await congTrong();
  const a = chay(cong, thuMuc);
  await len(cong);
  const b = chay(cong, thuMuc);
  assert.equal(await b.xong, 0, 'bấm đúp lần hai không phải là lỗi');
  assert.match(b.ra, /đang chạy sẵn/);
  assert.equal((await fetch(`http://127.0.0.1:${cong}/api/song`)).status, 200, 'bản đầu vẫn sống');
  a.kill('SIGTERM');
  const ma = await a.xong;
  // Windows không có SIGTERM: Node giết thẳng, coi như đóng cửa sổ
  assert.equal(ma, process.platform === 'win32' ? 'SIGTERM' : 0);
});

test('bấm đúp hai lần thật nhanh: đúng một bản chạy, bản kia không báo nhầm là chương trình khác', async () => {
  const thuMuc = thuMucTam();
  const cong = await congTrong();
  const p = [chay(cong, thuMuc), chay(cong, thuMuc)];
  await len(cong);
  const xong = await Promise.race([Promise.race(p.map((x) => x.xong.then(() => x))), new Promise((r) => setTimeout(r, 6000, null))]);
  assert.ok(xong, 'một trong hai bản phải tự thoát');
  p.forEach((x) => x.kill('SIGKILL'));
  assert.doesNotMatch(xong.ra, /chương trình khác/);
});

test('cổng bị chương trình khác chiếm: báo rõ, không treo', async () => {
  const cong = await congTrong();
  const la = createServer((_, r) => r.end('chương trình lạ')).listen(cong, '127.0.0.1');
  await new Promise((r) => la.on('listening', r));
  const p = chay(cong, thuMucTam());
  assert.equal(await p.xong, 1);
  assert.match(p.ra, /RADAR_CONG/);
  la.close();
});

test('tắt ngang khi đang ghi (kill -9): CSDL không hỏng, đơn nào đã báo xong thì còn đủ', async () => {
  const thuMuc = thuMucTam();
  let daBao = 0;
  for (let vong = 0; vong < 5; vong++) {
    const cong = await congTrong();
    const p = chay(cong, thuMuc);
    await len(cong);
    const goc = `http://127.0.0.1:${cong}`;
    const { ma_phien } = await (await fetch(`${goc}/api/khoi-dong`)).json();
    let dung = false;
    const ghi = async () => {
      while (!dung) {
        const r = await fetch(`${goc}/api/don`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-ma-phien': ma_phien }, body: JSON.stringify({ cong_ty: `Hư Cấu ${vong}`, ghi_chu: 'x'.repeat(3000) }) }).catch(() => null);
        if (!r) return;
        if (r.ok && (await r.json().catch(() => null))?.don) daBao++;
      }
    };
    const viec = Promise.all([ghi(), ghi(), ghi(), ghi()]);
    await new Promise((r) => setTimeout(r, 250 + vong * 60));
    p.kill('SIGKILL');
    await p.xong;
    dung = true;
    await viec;
    const db = new DatabaseSync(join(thuMuc, 'radar.db'));
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    const n = db.prepare('SELECT count(*) n FROM don').get().n;
    assert.ok(n >= daBao, `còn ${n}, đã báo ${daBao}`);
    db.close();
  }
  assert.ok(daBao > 20, `chỉ ghi được ${daBao} đơn, bài thử chưa đủ nặng`);
});
