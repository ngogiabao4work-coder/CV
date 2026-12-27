import { Loi } from '../loi/loi.js';
import { cat, sach } from '../loi/chu.js';
import { docCauHinh, donCauHinh, moGom } from './chay.js';

/** tuy: thay nguồn, mạng, Chrome bằng bản giả khi thử. */
export function moPhan(app, tuy) {
  app.gom = moGom(app, tuy);
}

const NHIP_IT_NHAT = 60;

export function routes(app) {
  const { db, gom } = app;
  const hien = (r) => ({ ...r, cau_hinh: docCauHinh(r.cau_hinh), bat: Boolean(r.bat) });
  const mot = (id) => hien(gom.layNguon(id));

  const kiemTen = (ten, thay) => cat(sach(ten ?? ''), 80) || thay;
  const kiemNhip = (n) => {
    if (!Number.isInteger(n) || n < NHIP_IT_NHAT || n > 10080) throw new Loi('sai', 'Nhịp gom phải từ 1 giờ tới 7 ngày.');
    return n;
  };
  const khongDangChay = (id) => {
    if (gom.dang()?.nguon_id === id) throw new Loi('dang_gom', 'Trang này đang gom. Bấm Dừng rồi hãy sửa.', 409);
  };

  return [
    ['GET', '/api/nguon', () => {
      const tuan = new Date(Date.now() - 7 * 864e5).toISOString();
      const cac = db.prepare(`SELECT n.*,
          (SELECT count(*) FROM tin t WHERE t.nguon_id = n.id AND t.thay_luc >= ?) AS tin_7_ngay,
          (SELECT count(*) FROM tin t WHERE t.nguon_id = n.id AND t.thay_luc >= ? AND t.an = 0 AND t.trung_voi IS NULL) AS tin_hop_7_ngay,
          (SELECT max(0, l.thay - l.moi - l.trung - l.an) FROM luot_gom l WHERE l.nguon_id = n.id AND l.ket_thuc IS NOT NULL ORDER BY l.id DESC LIMIT 1) AS con_lai
        FROM nguon n ORDER BY n.id`).all(tuan, tuan);
      // con_lai: lượt gần nhất thấy trong danh sách mà chưa mở kịp, hoặc mở không được
      return { nguon: cac.map(hien), loai: gom.loai.map(({ loai, ten, mo_ta, can_chrome, truong }) => ({ loai, ten, mo_ta, can_chrome, truong })) };
    }],
    ['POST', '/api/nguon', ({ body }) => {
      const loai = gom.timLoai(body.loai);
      if (!loai) throw new Loi('loai_la', 'Không có loại trang này.');
      const c = donCauHinh(loai, body.cau_hinh);
      const id = db.prepare('INSERT INTO nguon (loai, ten, cau_hinh, nhip_phut) VALUES (?, ?, ?, ?)').run(loai.loai, kiemTen(body.ten, loai.ten), JSON.stringify(c), kiemNhip(body.nhip_phut ?? 360)).lastInsertRowid;
      return { nguon: mot(id) };
    }],
    ['PATCH', '/api/nguon/:id', ({ params, body }) => {
      const r = gom.layNguon(params.id);
      const doi = {};
      if ('ten' in body) doi.ten = kiemTen(body.ten, r.ten);
      if ('bat' in body) {
        if (typeof body.bat !== 'boolean') throw new Loi('sai', 'Bật hay tắt phải là đúng hoặc sai.');
        doi.bat = body.bat ? 1 : 0;
      }
      if ('nhip_phut' in body) doi.nhip_phut = kiemNhip(body.nhip_phut);
      if ('cau_hinh' in body) {
        khongDangChay(r.id);
        const loai = gom.timLoai(r.loai);
        if (!loai) throw new Loi('loai_la', 'Bản app này không còn hỗ trợ trang này. Xoá rồi thêm lại.');
        // đổi cách điền thì kết quả cũ không còn nói lên điều gì
        Object.assign(doi, { cau_hinh: JSON.stringify(donCauHinh(loai, body.cau_hinh)), trang_thai: 'chua_chay', ly_do: null, so_lan_0: 0 });
      }
      const khoa = Object.keys(doi);
      if (khoa.length) db.prepare(`UPDATE nguon SET ${khoa.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...Object.values(doi), r.id);
      return { nguon: mot(r.id) };
    }],
    ['DELETE', '/api/nguon/:id', ({ params }) => {
      const r = gom.layNguon(params.id);
      khongDangChay(r.id);
      db.prepare('DELETE FROM nguon WHERE id = ?').run(r.id);
      return { ok: true };
    }],
    ['POST', '/api/nguon/:id/thu', ({ params }) => gom.thu(params.id)],
    ['POST', '/api/nguon/:id/mo-chrome', async ({ params }) => {
      const r = gom.layNguon(params.id);
      const loai = gom.timLoai(r.loai);
      if (!loai?.can_chrome) throw new Loi('khong_can', 'Trang này không cần Chrome.');
      if (gom.dangChay()) throw new Loi('dang_gom', 'Đang gom tin. Đợi xong hoặc bấm Dừng rồi hãy mở Chrome.', 409);
      const c = donCauHinh(loai, docCauHinh(r.cau_hinh));
      await gom.chrome.moCho(loai.trang_mo ?? c.link?.split('\n')[0]);
      return { ok: true, thong_bao: 'Đã mở cửa sổ Chrome của Radar. Đăng nhập hoặc làm bước kiểm tra trong đó, xong thì bấm gom lại.' };
    }],
    ['POST', '/api/gom/chay', ({ body }) => {
      gom.chay(body.nguon_id);
      return { ok: true };
    }],
    ['POST', '/api/gom/dung', () => {
      gom.dung();
      return { ok: true };
    }],
    ['GET', '/api/gom', () => ({
      dang_chay: gom.dangChay(),
      dang: gom.dang(),
      luot: db.prepare('SELECT l.*, n.ten AS nguon_ten FROM luot_gom l LEFT JOIN nguon n ON n.id = l.nguon_id ORDER BY l.id DESC LIMIT 20').all(),
      hen_ke: gom.henKe(),
    })],
  ];
}
