import { Loi, khongThay } from '../loi/loi.js';
import { giaoDich } from '../loi/db.js';
import { congNgay } from '../loi/ngay.js';
import * as kiem from './kiem.js';

// Đơn đã gửi. Trạng thái luôn suy ra từ các sự kiện, nên ghi bù hay xoá nhầm một sự kiện vẫn ra đúng.

export const TRANG_THAI = ['dang_cho', 'phong_van', 'nhan', 'tu_choi', 'im_lang', 'rut'];

/** Sự kiện người dùng ghi được. `cho_tiep`, `tu_im_lang` do app tự ghi. */
export const SU_KIEN = ['hoi_lai', 'thu_tu_dong', 'tra_loi', 'phong_van', 'nhan', 'tu_choi', 'im_lang', 'rut', 'ghi_chu'];

const LA_TRA_LOI = new Set(['tra_loi', 'phong_van', 'nhan', 'tu_choi']); // thư tự động không tính
const KET_THUC = new Set(['nhan', 'tu_choi', 'rut']);
const BAC = { dang_cho: 0, phong_van: 1, nhan: 2, tu_choi: 2, im_lang: 2, rut: 2 };

/** Chạy lại các sự kiện để ra trạng thái. */
export function suyRa(suKien, homNay) {
  const kq = { trang_thai: 'dang_cho', tra_loi_ngay: null, hoi_lai_xong: 0, moc_cho: null };
  let idKetThuc = 0;
  for (const s of [...suKien].sort((a, b) => (a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : a.id - b.id))) {
    // Lịch phỏng vấn có thể ở tương lai, nhưng họ đã trả lời từ lúc này rồi.
    if (LA_TRA_LOI.has(s.loai) && !kq.tra_loi_ngay) kq.tra_loi_ngay = s.ngay < homNay ? s.ngay : homNay;
    switch (s.loai) {
      case 'hoi_lai':
        kq.hoi_lai_xong = 1;
        kq.moc_cho = s.ngay;
        if (kq.trang_thai === 'im_lang') kq.trang_thai = 'dang_cho';
        break;
      case 'cho_tiep':
        kq.moc_cho = s.ngay;
        if (kq.trang_thai === 'im_lang') kq.trang_thai = 'dang_cho';
        break;
      case 'tra_loi':
        if (kq.trang_thai === 'im_lang') kq.trang_thai = 'dang_cho';
        break;
      case 'im_lang':
      case 'tu_im_lang':
        if (!KET_THUC.has(kq.trang_thai)) kq.trang_thai = 'im_lang';
        break;
      case 'phong_van':
        // Đã có kết quả mà lịch phỏng vấn được ghi TRƯỚC đó thì kết quả vẫn thắng, dù ngày phỏng vấn muộn hơn.
        if (!KET_THUC.has(kq.trang_thai) || s.id > idKetThuc) kq.trang_thai = 'phong_van';
        break;
      case 'nhan':
      case 'tu_choi':
      case 'rut':
        kq.trang_thai = s.loai;
        idKetThuc = s.id;
        break;
    }
  }
  return kq;
}

export function moDon(app) {
  const { db } = app;
  const q = {
    mot: db.prepare('SELECT * FROM don WHERE id = ?'),
    theoTin: db.prepare('SELECT * FROM don WHERE tin_id = ?'),
    tatCa: db.prepare('SELECT * FROM don ORDER BY gui_ngay DESC, id DESC'),
    sk: db.prepare('SELECT id, ngay, loai, ghi_chu FROM su_kien WHERE don_id = ? ORDER BY ngay, id'),
    moiSk: db.prepare('SELECT id, don_id, ngay, loai, ghi_chu FROM su_kien ORDER BY ngay, id'),
    themSk: db.prepare('INSERT INTO su_kien (don_id, ngay, loai, ghi_chu) VALUES (?, ?, ?, ?)'),
    xoaSk: db.prepare('DELETE FROM su_kien WHERE id = ?'),
    ghiSuyRa: db.prepare('UPDATE don SET trang_thai = ?, tra_loi_ngay = ?, hoi_lai_xong = ? WHERE id = ?'),
    tin: db.prepare('SELECT id, tieu_de, cong_ty, nguon_ten, trang_thai, trung_voi, phieu FROM tin WHERE id = ?'),
    datTin: db.prepare('UPDATE tin SET trang_thai = ? WHERE id = ?'),
    traTin: db.prepare("UPDATE tin SET trang_thai = 'se_nop' WHERE id = ? AND trang_thai = 'da_nop'"),
    donCungTin: db.prepare('SELECT d.* FROM don d JOIN tin t ON t.id = d.tin_id WHERE t.id = ?1 OR t.trung_voi = ?1 LIMIT 1'),
    cungCongTy: db.prepare('SELECT gui_ngay, vi_tri FROM don WHERE cong_ty = ? COLLATE NOCASE AND id <> ? ORDER BY gui_ngay DESC LIMIT 1'),
    them: db.prepare('INSERT INTO don (tin_id, cong_ty, vi_tri, kenh, nguon_ten, gui_ngay, ban_cv, hoi_lai_ngay, ghi_chu) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    xoa: db.prepare('DELETE FROM don WHERE id = ?'),
    canXet: db.prepare("SELECT * FROM don WHERE tra_loi_ngay IS NULL AND trang_thai IN ('dang_cho', 'im_lang')"),
  };
  const hien = (d, su_kien) => ({ ...d, hoi_lai_xong: Boolean(d.hoi_lai_xong), su_kien });
  const lay = (id) => q.mot.get(kiem.so(id, 'đơn này')) ?? (() => { throw khongThay('đơn này'); })();
  const xem = (id) => hien(lay(id), q.sk.all(id));

  /** Sự kiện đã đổi thì tính lại đơn. Trả về trạng thái mới. */
  function tinhLai(id) {
    const cu = q.mot.get(id);
    let sk = q.sk.all(id);
    // Ghi bù "họ trả lời ngày 10" sau khi app đã tự ghi im lặng ngày 15: mốc im lặng đó sai từ đầu, bỏ đi.
    const traLoi = sk.find((s) => LA_TRA_LOI.has(s.loai));
    const thua = traLoi ? sk.filter((s) => s.loai === 'tu_im_lang' && traLoi.ngay < s.ngay) : [];
    if (thua.length) {
      for (const s of thua) q.xoaSk.run(s.id);
      sk = sk.filter((s) => !thua.includes(s));
    }
    const m = suyRa(sk, app.homNay());
    // Lịch phỏng vấn ở tương lai: giữ ngày họ trả lời đã ghi lần đầu, đừng trôi theo ngày mở app.
    if (m.tra_loi_ngay && cu.tra_loi_ngay && cu.tra_loi_ngay < m.tra_loi_ngay) m.tra_loi_ngay = cu.tra_loi_ngay;
    q.ghiSuyRa.run(m.trang_thai, m.tra_loi_ngay, m.hoi_lai_xong, id);
    return m;
  }

  /** Đã quá số ngày chờ tính từ lần liên lạc cuối (ngày gửi hoặc ngày hỏi lại). */
  function quaLau(d, sk) {
    const nay = app.homNay();
    const { moc_cho } = suyRa(sk, nay);
    const moc = moc_cho && moc_cho > d.gui_ngay ? moc_cho : d.gui_ngay;
    return congNgay(moc, app.caiDat.lay('im_lang_sau')) <= nay;
  }

  /** Đơn quá lâu không trả lời thành im_lang; đổi số ngày trong Cài đặt thì tự quay lại. Gọi trước khi đọc. */
  function capNhat() {
    const nay = app.homNay();
    const doi = [];
    for (const d of q.canXet.all()) {
      const sk = q.sk.all(d.id);
      const qua = quaLau(d, sk);
      const tu = sk.filter((s) => s.loai === 'tu_im_lang');
      if (d.trang_thai === 'dang_cho' && qua) doi.push(() => q.themSk.run(d.id, nay, 'tu_im_lang', ''), () => tinhLai(d.id));
      else if (d.trang_thai === 'im_lang' && !qua && tu.length && !sk.some((s) => s.loai === 'im_lang')) doi.push(...tu.map((s) => () => q.xoaSk.run(s.id)), () => tinhLai(d.id));
    }
    if (doi.length) giaoDich(db, () => doi.forEach((f) => f()));
  }

  function tatCa() {
    capNhat();
    const theoDon = Map.groupBy(q.moiSk.all(), (s) => s.don_id);
    return q.tatCa.all().map((d) => hien(d, (theoDon.get(d.id) ?? []).map(({ don_id, ...s }) => s)));
  }

  function them(b) {
    const nay = app.homNay();
    const gui = kiem.ngay(b.gui_ngay, 'Ngày gửi', { macDinh: nay, toi: nay });
    let tin = null;
    if (b.tin_id !== undefined && b.tin_id !== null) {
      tin = q.tin.get(kiem.so(b.tin_id, 'tin này'));
      if (!tin) throw khongThay('tin này');
      // Cùng một chỗ có thể nằm ở nhiều nguồn: đừng để gửi hai lần.
      const da = q.donCungTin.get(tin.trung_voi ?? tin.id);
      if (da) throw new Loi('da_co_don', `Chỗ này đã ghi là gửi ngày ${da.gui_ngay.split('-').reverse().join('/')}. Sửa đơn đó trong phần Đăng.`, 409);
    }
    const cong_ty = kiem.chu(b.cong_ty, 'Tên công ty') || tin?.cong_ty || (tin ? 'Chưa rõ công ty' : kiem.chu('', 'Tên công ty', { batBuoc: true }));
    const vi_tri = kiem.chu(b.vi_tri, 'Vị trí') || tin?.tieu_de || '';
    const kenh = kiem.chu(b.kenh, 'Kênh gửi', { dai: 80 });
    const ban_cv = kiem.chu(b.ban_cv, 'Bản CV', { dai: 120 });
    const ghi_chu = kiem.chu(b.ghi_chu, 'Ghi chú', { dai: 4000 });
    const id = giaoDich(db, () => {
      const r = q.them.run(tin?.id ?? null, cong_ty, vi_tri, kenh, tin?.nguon_ten ?? '', gui, ban_cv, congNgay(gui, app.caiDat.lay('hoi_lai_sau')), ghi_chu);
      if (tin) q.datTin.run('da_nop', tin.id);
      return Number(r.lastInsertRowid);
    });
    capNhat();
    const cu = q.cungCongTy.get(cong_ty, id);
    return { don: xem(id), canh_bao: cu && cong_ty !== 'Chưa rõ công ty' ? `Bạn từng gửi ${cong_ty} ngày ${cu.gui_ngay.split('-').reverse().join('/')}${cu.vi_tri ? ` (${cu.vi_tri})` : ''}.` : null };
  }

  /** Người dùng sửa thẳng trạng thái: lùi lại thì gỡ sự kiện ghi nhầm, tiến tới thì thêm sự kiện mới. */
  function datTrangThai(d, moi) {
    const nay = app.homNay();
    const sk = q.sk.all(d.id);
    // Vừa ghi hôm nay mà đổi về đúng trạng thái trước đó là bấm nhầm: gỡ sự kiện ấy, không thì "họ đã trả lời" còn lại và thống kê sai.
    const cuoi = sk.filter((s) => s.loai in BAC).reduce((a, s) => (!a || s.id > a.id ? s : a), null);
    if (moi !== 'dang_cho' && cuoi && cuoi.ngay >= nay && suyRa(sk.filter((s) => s !== cuoi), nay).trang_thai === moi) {
      q.xoaSk.run(cuoi.id);
      db.prepare('UPDATE don SET tra_loi_ngay = NULL WHERE id = ?').run(d.id);
      return;
    }
    if (BAC[moi] < BAC[d.trang_thai]) {
      const con = [...sk];
      const go = [];
      while (con.length && suyRa(con, nay).trang_thai !== moi) {
        const i = con.findLastIndex((s) => s.loai === 'tu_im_lang' || s.loai in BAC);
        if (i < 0) break;
        go.push(...con.splice(i, 1));
      }
      if (suyRa(con, nay).trang_thai === moi) {
        for (const s of go) q.xoaSk.run(s.id);
        // Người dùng nói còn chờ thì nghe theo, đừng tự chuyển lại thành im lặng ngay sau đó.
        if (moi === 'dang_cho' && quaLau(d, con)) q.themSk.run(d.id, nay, 'cho_tiep', '');
        db.prepare('UPDATE don SET tra_loi_ngay = NULL WHERE id = ?').run(d.id);
        return;
      }
    }
    q.themSk.run(d.id, nay, moi === 'dang_cho' ? 'cho_tiep' : moi, '');
  }

  function sua(id, b) {
    const d = lay(id);
    const nay = app.homNay();
    const m = {};
    if (b.cong_ty !== undefined) m.cong_ty = kiem.chu(b.cong_ty, 'Tên công ty', { batBuoc: true });
    if (b.vi_tri !== undefined) m.vi_tri = kiem.chu(b.vi_tri, 'Vị trí');
    if (b.kenh !== undefined) m.kenh = kiem.chu(b.kenh, 'Kênh gửi', { dai: 80 });
    if (b.ban_cv !== undefined) m.ban_cv = kiem.chu(b.ban_cv, 'Bản CV', { dai: 120 });
    if (b.ghi_chu !== undefined) m.ghi_chu = kiem.chu(b.ghi_chu, 'Ghi chú', { dai: 4000 });
    if (b.gui_ngay !== undefined) {
      m.gui_ngay = kiem.ngay(b.gui_ngay, 'Ngày gửi', { toi: nay });
      const sau = app.caiDat.lay('hoi_lai_sau');
      if (d.hoi_lai_ngay === congNgay(d.gui_ngay, sau)) m.hoi_lai_ngay = congNgay(m.gui_ngay, sau);
    }
    if (b.hoi_lai_ngay !== undefined) m.hoi_lai_ngay = kiem.ngay(b.hoi_lai_ngay, 'Ngày hỏi lại', { macDinh: null });
    const trangThai = b.trang_thai === undefined ? d.trang_thai : kiem.chon(b.trang_thai, TRANG_THAI, 'Trạng thái');
    if (b.hoi_lai_xong !== undefined && typeof b.hoi_lai_xong !== 'boolean') throw new Loi('chon_sai', 'Đã hỏi lại chỉ nhận đúng hoặc sai.');
    giaoDich(db, () => {
      const cot = Object.keys(m);
      if (cot.length) db.prepare(`UPDATE don SET ${cot.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`).run(...Object.values(m), d.id);
      if (trangThai !== d.trang_thai) datTrangThai(d, trangThai);
      if (b.hoi_lai_xong !== undefined && b.hoi_lai_xong !== Boolean(d.hoi_lai_xong)) {
        if (b.hoi_lai_xong) q.themSk.run(d.id, nay, 'hoi_lai', '');
        else for (const s of q.sk.all(d.id)) if (s.loai === 'hoi_lai') q.xoaSk.run(s.id);
      }
      tinhLai(d.id);
    });
    capNhat();
    return { don: xem(d.id) };
  }

  function themSuKien(id, b) {
    const d = lay(id);
    const nay = app.homNay();
    const loai = kiem.chon(b.loai, SU_KIEN, 'Loại sự kiện');
    // Chỉ lịch phỏng vấn được nằm ở tương lai.
    const ngay = kiem.ngay(b.ngay, 'Ngày', { macDinh: nay, toi: loai === 'phong_van' ? undefined : nay });
    if (ngay < d.gui_ngay) throw new Loi('ngay_truoc', 'Ngày này trước cả ngày gửi hồ sơ. Kiểm lại.');
    const ghi_chu = kiem.chu(b.ghi_chu, 'Ghi chú', { dai: 4000 });
    if (loai === 'ghi_chu' && !ghi_chu) throw new Loi('thieu', 'Chưa ghi nội dung.');
    giaoDich(db, () => {
      q.themSk.run(d.id, ngay, loai, ghi_chu);
      tinhLai(d.id);
    });
    capNhat();
    return { don: xem(d.id) };
  }

  function xoaSuKien(id, skId) {
    const d = lay(id);
    const s = q.sk.all(d.id).find((x) => x.id === kiem.so(skId, 'sự kiện này'));
    if (!s) throw khongThay('sự kiện này');
    giaoDich(db, () => {
      q.xoaSk.run(s.id);
      if (s.loai === 'tu_im_lang') q.themSk.run(d.id, app.homNay(), 'cho_tiep', '');
      db.prepare('UPDATE don SET tra_loi_ngay = NULL WHERE id = ?').run(d.id);
      tinhLai(d.id);
    });
    capNhat();
    return { don: xem(d.id) };
  }

  function xoa(id) {
    const d = lay(id);
    giaoDich(db, () => {
      q.xoa.run(d.id);
      if (d.tin_id) q.traTin.run(d.tin_id);
    });
    return { ok: true };
  }

  function cuaTin(tinId) {
    capNhat();
    const d = q.theoTin.get(kiem.so(tinId, 'tin này'));
    return d ? xem(d.id) : null;
  }

  return { lay: xem, tatCa, them, sua, themSuKien, xoaSuKien, xoa, cuaTin, capNhat };
}
