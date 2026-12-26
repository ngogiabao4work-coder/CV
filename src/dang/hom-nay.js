import { cachNgay, hienNgay } from '../loi/ngay.js';

// Màn Hôm nay: đúng một việc nên làm, theo thứ tự ghi trong docs/THIET-KE.md.

const HANG = { nen_nop: 0, hoi_them: 1, khoan: 2 };
const theoHop = (a, b) => (HANG[a.ket] ?? 1) - (HANG[b.ket] ?? 1) || (b.diem_xep ?? 0) - (a.diem_xep ?? 0) || (a.con_ngay ?? 999) - (b.con_ngay ?? 999) || b.id - a.id;
const theoHan = (a, b) => (a.con_ngay ?? 999) - (b.con_ngay ?? 999) || theoHop(a, b);

const conMay = (n) => (n === 0 ? 'hôm nay là hạn cuối' : n === 1 ? 'mai hết hạn' : `còn ${n} ngày`);
/** Chưa biết quá nửa yêu cầu bắt buộc thì chưa được nói là tin hợp. */
const chuaBiet = (t) => (t.dem?.chua_hoi ?? 0) * 2 > (t.dem?.bat_buoc ?? 0);
const tenTin = (t) => [t.tieu_de || 'Tin chưa rõ vị trí', t.cong_ty].filter(Boolean).join(', ');

function khaiDieuKien(dk) {
  return Object.values(dk ?? {}).some((v) => (Array.isArray(v) ? v.length > 0 : v !== null && v !== undefined && v !== ''));
}

export function moHomNay(app, don) {
  const { db } = app;
  const q = {
    tin: db.prepare(`SELECT id FROM tin WHERE an = 0 AND trung_voi IS NULL AND trang_thai IN ('moi', 'giu', 'se_nop') AND (han_nop IS NULL OR han_nop >= ?) ORDER BY id DESC`),
    coTin: db.prepare('SELECT 1 AS co FROM tin WHERE an = 0 AND trung_voi IS NULL LIMIT 1'),
    coViec: db.prepare("SELECT 1 AS co FROM viec WHERE trang_thai = 'dung' LIMIT 1"),
  };

  /** Hồ sơ còn sống: đang chờ trả lời hoặc đang phỏng vấn. */
  function kho(ds) {
    const cho = ds.filter((d) => d.trang_thai === 'dang_cho').length;
    const pv = ds.filter((d) => d.trang_thai === 'phong_van').length;
    const muc_an_toan = Math.max(0, app.caiDat.lay('muc_an_toan'));
    const dang_cho = cho + pv;
    if (ds.some((d) => d.trang_thai === 'nhan')) return { dang_cho, muc_an_toan, can_them: 0, cau: 'Đã có nơi nhận bạn. Không cần gửi thêm nếu bạn chọn chỗ đó.' };
    const can_them = Math.max(0, muc_an_toan - dang_cho);
    const co = pv ? `Đang chờ ${cho} nơi, phỏng vấn ${pv} nơi` : dang_cho ? `Đang chờ ${cho} nơi` : 'Chưa có nơi nào đang chờ trả lời';
    return { dang_cho, muc_an_toan, can_them, cau: can_them ? `${co}. Mức an toàn là ${muc_an_toan}, nên gửi thêm ${can_them} nơi.` : `${co}. Đủ mức an toàn (${muc_an_toan}).` };
  }

  return function homNay() {
    const nay = app.homNay();
    const ds = don.tatCa();
    app.doc.locLai(); // vừa đổi từ khoá hay khu vực thì tin bị giấu cũng phải đổi theo
    const tin = app.doc.tomTatNhieu(q.tin.all(nay).map((r) => r.id));
    const seNop = tin.filter((t) => t.trang_thai === 'se_nop');
    const canXem = tin.filter((t) => t.trang_thai === 'moi');
    const giu = tin.filter((t) => t.trang_thai === 'giu');

    const hoi_lai = ds
      .filter((d) => d.trang_thai === 'dang_cho' && !d.tra_loi_ngay && !d.hoi_lai_xong && d.hoi_lai_ngay && d.hoi_lai_ngay <= nay)
      .sort((a, b) => (a.hoi_lai_ngay < b.hoi_lai_ngay ? -1 : a.hoi_lai_ngay > b.hoi_lai_ngay ? 1 : a.id - b.id));
    const sap_phong_van = ds
      .filter((d) => d.trang_thai === 'phong_van')
      .flatMap((d) => d.su_kien.filter((s) => s.loai === 'phong_van' && s.ngay >= nay).map((s) => ({ don_id: d.id, tin_id: d.tin_id, su_kien_id: s.id, chua_hen: s.ngay === nay && !s.ghi_chu && d.tra_loi_ngay === s.ngay, cong_ty: d.cong_ty, vi_tri: d.vi_tri, ngay: s.ngay, con_ngay: cachNgay(nay, s.ngay), ghi_chu: s.ghi_chu })))
      // Bấm "họ mời" mà chưa có ngày hẹn thì mốc mang ngày hôm nay (chua_hen). Đã có ngày hẹn thật thì bỏ mốc đó.
      .filter((p, _, het) => !p.chua_hen || !het.some((x) => x.don_id === p.don_id && !x.chua_hen))
      .sort((a, b) => b.chua_hen - a.chua_hen || a.con_ngay - b.con_ngay);
    const k = kho(ds);

    const viecTin = (t, loai, mo_ta, nut) => ({ loai, tieu_de: tenTin(t), mo_ta, tin_id: t.id, nut });
    const chuHan = (t) => (t.han_nop ? `Hạn ${hienNgay(t.han_nop)}, ${conMay(t.con_ngay)}${t.han_xac_nhan ? '' : ' (hạn này bạn chưa xác nhận)'}.` : t.toi_khi_du ? 'Tin nhận tới khi đủ người.' : t.han_chua_ro ? 'Tin có nhắc một ngày mà app chưa chắc là hạn nộp, bạn xem lại.' : 'Tin không ghi hạn nộp.');

    function chon() {
      if (!khaiDieuKien(app.caiDat.lay('dieu_kien'))) return { loai: 'khai', tieu_de: 'Khai điều kiện đi làm', mo_ta: 'Đi làm được từ khi nào, mấy ngày một tuần, mấy tháng, ở đâu. Có những thứ này app mới biết tin nào hợp.', nut: 'Khai ngay' };
      if (!q.coViec.get()) return { loai: 'khai', tieu_de: 'Thêm việc bạn đã làm', mo_ta: 'Dán CV vào là app tách thành từng việc để bạn chọn đúng hay sai.', nut: 'Dán CV' };

      const pv = (toi) => {
        const p = sap_phong_van.find((x) => !x.chua_hen && x.con_ngay <= toi);
        return p && { loai: 'phong_van', tieu_de: `Chuẩn bị phỏng vấn ${p.cong_ty}`, mo_ta: `Hẹn ${hienNgay(p.ngay)}, ${p.con_ngay === 0 ? 'là hôm nay' : conMay(p.con_ngay)}. ${p.ghi_chu ? `${p.ghi_chu}. ` : ''}Đọc lại tin và mấy việc bạn đã làm có liên quan.`, don_id: p.don_id, ...(p.tin_id ? { tin_id: p.tin_id } : {}), nut: p.tin_id ? 'Đọc lại tin' : null };
      };
      const moi = sap_phong_van.find((p) => p.chua_hen);
      if (moi) return { loai: 'phong_van', tieu_de: `${moi.cong_ty} mời bạn phỏng vấn`, mo_ta: 'Trả lời họ để chốt ngày, rồi ghi ngày hẹn vào đây để app nhắc.', don_id: moi.don_id, chua_hen: true, nut: 'Ghi ngày hẹn' };
      const ganPv = pv(1);
      if (ganPv) return ganPv;

      const gap = seNop.filter((t) => t.han_nop && t.con_ngay <= 3).sort(theoHan)[0];
      if (gap) return viecTin(gap, 'nop', `${chuHan(gap)} ${gap.cau ?? ''}`.trim(), 'Mở để nộp');

      const sapPv = pv(3);
      if (sapPv) return sapPv;

      const h = hoi_lai[0];
      if (h) return { loai: 'hoi_lai', tieu_de: `Hỏi lại ${h.cong_ty}`, mo_ta: `Gửi ngày ${hienNgay(h.gui_ngay)}, ${cachNgay(h.gui_ngay, nay)} ngày rồi chưa thấy trả lời.`, don_id: h.id, ...(h.tin_id ? { tin_id: h.tin_id } : {}), nut: 'Mở để hỏi lại' };

      const nop = [...seNop].sort(theoHop)[0];
      if (nop) return viecTin(nop, 'nop', `${nop.cau ?? ''} ${chuHan(nop)}`.trim(), 'Mở để nộp');

      if (k.can_them) {
        const hop = (l) => l.filter((t) => t.ket !== 'khoan').sort(theoHop)[0];
        const t = hop(canXem) ?? hop(giu);
        if (t) {
          const nhom = t.trang_thai === 'giu' ? 'bạn đang giữ' : 'chưa xem';
          return viecTin(t, 'xem', `${k.cau} ${chuaBiet(t) ? `Xem tin này trước trong các tin ${nhom}` : `Tin này hợp nhất trong các tin ${nhom}`}. ${t.cau ?? ''}`.trim(), 'Xem tin này');
        }
      }
      if (canXem.length) return { loai: 'xem', tieu_de: `Còn ${canXem.length} tin chưa xem`, mo_ta: 'Xem nhanh, tin nào được thì chuyển sang "Sẽ nộp".', nut: 'Xem tin' };
      if (!q.coTin.get()) return { loai: 'gom', tieu_de: 'Chưa có tin nào', mo_ta: 'Bấm gom để app đi tìm, hoặc dán một tin bạn đã thấy.', nut: 'Gom tin' };
      if (k.can_them) return { loai: 'gom', tieu_de: 'Hết tin để chọn', mo_ta: `${k.cau} Gom thêm hoặc dán một tin bạn đã thấy.`, nut: 'Gom tin' };
      return { loai: 'nghi', tieu_de: 'Hôm nay xong rồi', mo_ta: k.cau, nut: null };
    }

    return {
      viec_chinh: chon(),
      sap_het_han: tin.filter((t) => t.han_nop && t.con_ngay <= 7).sort(theoHan).slice(0, 10),
      hoi_lai,
      cho_nop: seNop.sort(theoHan),
      sap_phong_van,
      kho: k,
    };
  };
}
