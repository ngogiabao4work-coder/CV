import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname, sep } from 'node:path';
import { Loi } from './loi.js';

const KIEU = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const TOI_DA = 12 * 1024 * 1024;
const TOI_DA_RIENG = { '/api/nap-lai': 300 * 1024 * 1024 }; // tệp sao lưu có thể lớn
const TEN_THIET_BI = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i; // Windows mở nhầm thành thiết bị

const DAU = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cache-Control': 'no-store',
};

/** Trả về từ một handler khi muốn gửi tệp thay vì JSON. */
export class Tep {
  constructor(noiDung, { kieu = 'application/octet-stream', ten = null } = {}) {
    Object.assign(this, { noiDung, kieu, ten });
  }
}

/**
 * routes: mảng [METHOD, '/api/duong/:thamSo', async ({ params, query, body }) => ketQua]
 * Ai cũng thêm route qua src/<phan>/route.js, không sửa tệp này.
 */
export function taoMayChu({ routes, thuMucTinh, cong, log = () => {}, che = (s) => s }) {
  const ma = randomBytes(24).toString('hex');
  const bang = routes.map(([m, duong, fn]) => {
    const ten = [];
    const re = new RegExp('^' + duong.replace(/:([a-z_]+)/gi, (_, t) => (ten.push(t), '([^/]+)')) + '$');
    return { m, re, ten, fn, duong };
  });

  const gui = (res, status, noi, dau = {}) => {
    res.writeHead(status, { ...DAU, ...dau });
    res.end(noi);
  };
  const guiJson = (res, status, o) => gui(res, status, JSON.stringify(o), { 'Content-Type': 'application/json; charset=utf-8' });

  const may = createServer(async (req, res) => {
    try {
      // Chặn DNS rebinding: chỉ nhận đúng tên máy này.
      const congThat = may.address()?.port ?? cong;
      const host = String(req.headers.host ?? '').toLowerCase();
      if (host !== `127.0.0.1:${congThat}` && host !== `localhost:${congThat}`) return guiJson(res, 403, { loi: { ma: 'host_la', thong_bao: 'Địa chỉ không được phép.' } });

      // Trình duyệt thật không bao giờ gửi mấy kiểu này.
      const tho = req.url.split('?')[0];
      if (!/^\/(?!\/)/.test(tho) || tho.includes('\\') || /\/\.{1,2}(\/|$)/.test(tho)) throw new Loi('duong_sai', 'Đường dẫn sai.', 400);
      const url = new URL(req.url, `http://${host}`);
      if (!url.pathname.startsWith('/api/')) return await tinh(req, res, url.pathname);

      // Chặn trang lạ gọi vào.
      const site = req.headers['sec-fetch-site'];
      if (site && site !== 'same-origin' && site !== 'none') throw new Loi('trang_la', 'Trang khác không được gọi vào app.', 403);
      const goc = req.headers.origin;
      if (goc && goc !== `http://${host}`) throw new Loi('trang_la', 'Trang khác không được gọi vào app.', 403);
      if (req.method !== 'GET') {
        const gui1 = Buffer.from(String(req.headers['x-ma-phien'] ?? ''));
        const that = Buffer.from(ma);
        if (gui1.length !== that.length || !timingSafeEqual(gui1, that)) throw new Loi('ma_phien', 'Trang đã cũ. Tải lại trang rồi thử lại.', 403);
      }

      let duongCo = false;
      for (const r of bang) {
        const k = r.re.exec(url.pathname);
        if (!k) continue;
        duongCo = true;
        if (r.m !== req.method) continue;
        const params = Object.fromEntries(r.ten.map((t, i) => [t, giaiMa(k[i + 1])]));
        const body = req.method === 'GET' ? null : await docThan(req, TOI_DA_RIENG[r.duong] ?? TOI_DA);
        const kq = await r.fn({ params, query: Object.fromEntries(url.searchParams), body, ma });
        if (kq instanceof Tep) {
          const dau = { 'Content-Type': kq.kieu };
          if (kq.ten) dau['Content-Disposition'] = `attachment; filename="${kq.ten.replace(/[^\w.-]/g, '_')}"`;
          return gui(res, 200, kq.noiDung, dau);
        }
        return guiJson(res, 200, kq ?? { ok: true });
      }
      throw duongCo ? new Loi('sai_cach', 'Cách gọi này không được hỗ trợ.', 405) : new Loi('khong_co', 'Không có đường dẫn này.', 404);
    } catch (e) {
      try {
        if (res.headersSent) return res.end();
        if (e instanceof Loi) return guiJson(res, e.status, { loi: { ma: e.ma, thong_bao: che(e.message) } });
        log('LOI', req.method, String(req.url).split('?')[0], che(e?.stack ?? e));
        guiJson(res, 500, { loi: { ma: 'loi_app', thong_bao: 'App gặp lỗi. Chi tiết nằm trong data/nhat-ky.log.' } });
      } catch {
        res.destroy(); // không để một lỗi trong lúc báo lỗi làm sập cả app
      }
    }
  });
  may.requestTimeout = 60_000;
  may.maThu = ma; // chỉ dùng trong bài thử

  async function tinh(req, res, duong) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return gui(res, 405, '');
    const p = normalize(giaiMa(duong === '/' ? '/index.html' : duong));
    const tep = join(thuMucTinh, p);
    if (!tep.startsWith(thuMucTinh + sep) || p.includes('\0')) return gui(res, 403, '');
    const kieuTep = KIEU[extname(tep).toLowerCase()];
    if (!kieuTep || p.split(/[\\/]/).some((x) => TEN_THIET_BI.test(x))) return gui(res, 404, 'Không có tệp này.', { 'Content-Type': 'text/plain; charset=utf-8' });
    try {
      gui(res, 200, await readFile(tep), { 'Content-Type': kieuTep });
    } catch {
      gui(res, 404, 'Không có tệp này.', { 'Content-Type': 'text/plain; charset=utf-8' });
    }
  }
  return may;
}

function giaiMa(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    throw new Loi('duong_sai', 'Đường dẫn sai.', 400);
  }
}

async function docThan(req, toiDa) {
  if (!String(req.headers['content-type'] ?? '').startsWith('application/json')) throw new Loi('kieu_sai', 'Dữ liệu gửi lên phải là JSON.', 415);
  const manh = [];
  let dai = 0;
  for await (const m of req) {
    dai += m.length;
    if (dai > toiDa) throw new Loi('qua_lon', 'Dữ liệu gửi lên quá lớn (một tệp tối đa khoảng 8 MB).', 413);
    manh.push(m);
  }
  if (!dai) return {};
  let o;
  try {
    o = JSON.parse(Buffer.concat(manh).toString('utf8'));
  } catch {
    throw new Loi('json_hong', 'Dữ liệu gửi lên bị hỏng.');
  }
  if (typeof o !== 'object' || o === null || Array.isArray(o)) throw new Loi('json_hong', 'Dữ liệu gửi lên bị hỏng.');
  return o;
}
