import { cachNgay } from '../loi/ngay.js';

export const DU_DE_TINH = 20;

/** Khoảng tin cậy 95% kiểu Wilson, ra phần trăm nguyên. */
function khoang(k, n) {
  const z = 1.96;
  const p = k / n;
  const giua = p + (z * z) / (2 * n);
  const lech = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  const m = 1 + (z * z) / n;
  return [Math.max(0, Math.round((100 * (giua - lech)) / m)), Math.min(100, Math.round((100 * (giua + lech)) / m))];
}

const gomTheo = (don, ten) =>
  [...Map.groupBy(don, ten)]
    .map(([t, ds]) => ({ ten: t, da_gui: ds.length, da_tra_loi: ds.filter((d) => d.tra_loi_ngay).length }))
    .sort((a, b) => b.da_gui - a.da_gui || b.da_tra_loi - a.da_tra_loi || a.ten.localeCompare(b.ten, 'vi'));

/**
 * Số đếm trước, phần trăm sau. Phần trăm chỉ tính trên nơi đã gửi đủ lâu để có thể trả lời:
 * gộp nơi trả lời sớm với nơi mới gửi hôm qua sẽ ra con số đẹp hơn hoặc xấu hơn thật.
 */
export function thongKe(don, { homNay, imLangSau, lienHe }) {
  const dem = (f) => don.filter(f).length;
  const da_gui = don.length;
  const da_tra_loi = dem((d) => d.tra_loi_ngay);
  const dang_cho = dem((d) => !d.tra_loi_ngay && d.trang_thai === 'dang_cho');
  const im_lang = dem((d) => !d.tra_loi_ngay && d.trang_thai === 'im_lang');
  const rut = dem((d) => !d.tra_loi_ngay && d.trang_thai === 'rut');

  const duNgay = don.filter((d) => cachNgay(d.gui_ngay, homNay) >= imLangSau && (d.tra_loi_ngay || d.trang_thai !== 'rut'));
  const duTraLoi = duNgay.filter((d) => d.tra_loi_ngay).length;
  const du = duNgay.length >= DU_DE_TINH;

  const cau = da_gui
    ? [`${da_tra_loi} trong ${da_gui} nơi đã trả lời`, dang_cho && `${dang_cho} nơi còn đang chờ`, im_lang && `${im_lang} nơi im lặng`, rut && `${rut} nơi bạn đã rút`].filter(Boolean).join(', ')
    : 'Chưa gửi nơi nào';

  return {
    da_gui, da_tra_loi, dang_cho, im_lang, rut,
    phong_van: dem((d) => d.trang_thai === 'phong_van' || d.su_kien.some((s) => s.loai === 'phong_van')),
    tu_choi: dem((d) => d.trang_thai === 'tu_choi'),
    nhan: dem((d) => d.trang_thai === 'nhan'),
    cau,
    du_ngay: duNgay.length,
    phan_tram: du ? Math.round((100 * duTraLoi) / duNgay.length) : null,
    phan_tram_khoang: du ? khoang(duTraLoi, duNgay.length) : null,
    theo_nguon: gomTheo(don, (d) => d.nguon_ten || d.kenh || 'Tự thêm'),
    theo_ban_cv: gomTheo(don, (d) => d.ban_cv || 'Không ghi bản CV'),
    lien_he_tu_bai_dang: lienHe,
  };
}
