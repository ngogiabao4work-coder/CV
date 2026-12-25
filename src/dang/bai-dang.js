import { khongThay, Loi } from '../loi/loi.js';
import * as kiem from './kiem.js';

// Hồ sơ hoặc bài tìm việc đã ĐĂNG để người ta tìm mình, và ai đã liên hệ từ đó.

const LOAI = ['ho_so', 'bai_viet'];

export function moBaiDang(app) {
  const { db } = app;
  const q = {
    mot: db.prepare('SELECT * FROM bai_dang WHERE id = ?'),
    tatCa: db.prepare('SELECT * FROM bai_dang ORDER BY dang_mo DESC, COALESCE(lam_moi_ngay, dang_ngay) DESC, id DESC'),
    lh: db.prepare('SELECT id, ngay, ai, ghi_chu FROM lien_he WHERE bai_dang_id = ? ORDER BY ngay DESC, id DESC'),
    them: db.prepare('INSERT INTO bai_dang (nen_tang, loai, link, dang_ngay, ghi_chu) VALUES (?, ?, ?, ?, ?)'),
    xoa: db.prepare('DELETE FROM bai_dang WHERE id = ?'),
    themLh: db.prepare('INSERT INTO lien_he (bai_dang_id, ngay, ai, ghi_chu) VALUES (?, ?, ?, ?)'),
    xoaLh: db.prepare('DELETE FROM lien_he WHERE id = ? AND bai_dang_id = ?'),
    demLh: db.prepare('SELECT count(*) AS n FROM lien_he'),
  };
  const hien = (b) => {
    const lien_he = q.lh.all(b.id);
    return { ...b, dang_mo: Boolean(b.dang_mo), lien_he, so_lien_he: lien_he.length };
  };
  const lay = (id) => {
    const b = q.mot.get(kiem.so(id, 'bài đăng này'));
    if (!b) throw khongThay('bài đăng này');
    return b;
  };

  return {
    tatCa: () => q.tatCa.all().map(hien),
    soLienHe: () => q.demLh.get().n,
    them(b) {
      const nay = app.homNay();
      const r = q.them.run(
        kiem.chu(b.nen_tang, 'Nơi đăng', { dai: 80, batBuoc: true }),
        kiem.chon(b.loai ?? 'ho_so', LOAI, 'Loại'),
        kiem.link(b.link),
        kiem.ngay(b.dang_ngay, 'Ngày đăng', { macDinh: nay, toi: nay }),
        kiem.chu(b.ghi_chu, 'Ghi chú', { dai: 4000 }),
      );
      return { bai_dang: hien(q.mot.get(r.lastInsertRowid)) };
    },
    sua(id, b) {
      const cu = lay(id);
      const nay = app.homNay();
      const m = {};
      if (b.nen_tang !== undefined) m.nen_tang = kiem.chu(b.nen_tang, 'Nơi đăng', { dai: 80, batBuoc: true });
      if (b.loai !== undefined) m.loai = kiem.chon(b.loai, LOAI, 'Loại');
      if (b.link !== undefined) m.link = kiem.link(b.link);
      if (b.dang_ngay !== undefined) m.dang_ngay = kiem.ngay(b.dang_ngay, 'Ngày đăng', { toi: nay });
      if (b.lam_moi_ngay !== undefined) m.lam_moi_ngay = kiem.ngay(b.lam_moi_ngay, 'Ngày làm mới', { macDinh: null, toi: nay });
      if (b.ghi_chu !== undefined) m.ghi_chu = kiem.chu(b.ghi_chu, 'Ghi chú', { dai: 4000 });
      if (b.dang_mo !== undefined) {
        if (typeof b.dang_mo !== 'boolean') throw new Loi('chon_sai', 'Đang mở chỉ nhận đúng hoặc sai.');
        m.dang_mo = b.dang_mo ? 1 : 0;
      }
      const cot = Object.keys(m);
      if (cot.length) db.prepare(`UPDATE bai_dang SET ${cot.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`).run(...Object.values(m), cu.id);
      return { bai_dang: hien(q.mot.get(cu.id)) };
    },
    xoa(id) {
      q.xoa.run(lay(id).id);
      return { ok: true };
    },
    themLienHe(id, b) {
      const cu = lay(id);
      const nay = app.homNay();
      const ai = kiem.chu(b.ai, 'Ai liên hệ', { dai: 200 });
      const ghi_chu = kiem.chu(b.ghi_chu, 'Ghi chú', { dai: 4000 });
      if (!ai && !ghi_chu) throw new Loi('thieu', 'Ghi ai đã liên hệ, hoặc họ nhắn gì.');
      q.themLh.run(cu.id, kiem.ngay(b.ngay, 'Ngày', { macDinh: nay, toi: nay }), ai, ghi_chu);
      return { bai_dang: hien(q.mot.get(cu.id)) };
    },
    xoaLienHe(id, lhId) {
      const cu = lay(id);
      if (!q.xoaLh.run(kiem.so(lhId, 'liên hệ này'), cu.id).changes) throw khongThay('liên hệ này');
      return { bai_dang: hien(q.mot.get(cu.id)) };
    },
  };
}
