import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request } from 'node:http';
import { taoApp } from '../../src/app.js';

export const NAY = '2026-12-25';

export const thuMucTam = (ten = 'radar-thử nghiệm-') => mkdtempSync(join(tmpdir(), ten));

/** App thật trên thư mục tạm và cổng ngẫu nhiên. t: ngữ cảnh node:test, tự dọn khi xong. */
export async function moApp(t, { nay = NAY, thuMuc = thuMucTam(), ...khac } = {}) {
  const app = taoApp({ thuMuc, cong: 0, homNayGia: nay, ...khac });
  await new Promise((r) => app.may.listen(0, '127.0.0.1', r));
  const cong = app.may.address().port;
  let dong = false;
  const tat = async () => {
    if (dong) return;
    dong = true;
    await app.dong();
  };
  t?.after(async () => {
    await tat();
    rmSync(thuMuc, { recursive: true, force: true, maxRetries: 5 });
  });

  /** Gọi như giao diện: có mã phiên, đúng Host. Trả về {status, o, dau, chu}. */
  const goi = (method, duong, body, dau = {}) =>
    tho(cong, {
      method,
      duong,
      dau: method === 'GET' ? dau : { 'content-type': 'application/json', 'x-ma-phien': app.may.maThu, ...dau },
      than: body === undefined ? (method === 'GET' ? undefined : '{}') : JSON.stringify(body),
    });
  const ok = async (method, duong, body) => {
    const r = await goi(method, duong, body);
    if (r.status !== 200) throw new Error(`${method} ${duong} ra ${r.status}: ${r.chu.slice(0, 300)}`);
    return r.o;
  };
  return { app, cong, thuMuc, goi, ok, tat, datNgay: (n) => (app.homNay = () => n) };
}

/** Yêu cầu HTTP thô: đường dẫn và header đi nguyên như viết, không bị fetch sửa giùm. */
export function tho(cong, { method = 'GET', duong = '/', dau = {}, than } = {}) {
  return new Promise((xong, hong) => {
    const r = request({ host: '127.0.0.1', port: cong, method, path: duong, headers: { host: `127.0.0.1:${cong}`, ...(than === undefined ? {} : { 'content-length': Buffer.byteLength(than) }), ...dau }, agent: false }, (res) => {
      const m = [];
      res.on('data', (d) => m.push(d));
      res.on('error', hong);
      res.on('end', () => {
        const chu = Buffer.concat(m).toString('utf8');
        let o = null;
        try {
          o = JSON.parse(chu);
        } catch {}
        xong({ status: res.statusCode, dau: res.headers, chu, o });
      });
    });
    r.on('error', hong);
    r.end(than);
  });
}

let so = 0;
/** Thêm thẳng một tin vào CSDL, không qua bộ đọc. */
export function themTin(app, d = {}) {
  const n = ++so;
  const m = { nguon_ten: 'Thử', tieu_de: `Thực tập sinh ${n}`, cong_ty: `Công ty Hư Cấu ${n}`, noi_lam: 'TP.HCM', chu_goc: `tin thử ${n}`, van_tay: `vt${n}`, thay_luc: `2026-12-20T00:00:0${n % 10}.000Z`, phieu: '{}', trang_thai: 'moi', ...d };
  const cot = Object.keys(m);
  return Number(app.db.prepare(`INSERT INTO tin (${cot.join(',')}) VALUES (${cot.map(() => '?').join(',')})`).run(...Object.values(m)).lastInsertRowid);
}
