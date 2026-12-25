import { Loi } from './loi.js';

export const MAC_DINH = {
  // Gom
  tu_khoa: ['supply chain', 'chuỗi cung ứng', 'logistics', 'mua hàng', 'purchasing', 'procurement', 'kế hoạch sản xuất', 'production planning', 'demand planning', 'tồn kho', 'inventory', 'kho vận', 'warehouse', 'xuất nhập khẩu'],
  tu_loai: ['kinh doanh bất động sản', 'telesales', 'bảo hiểm nhân thọ'],
  khu_vuc: ['hcm', 'dong_nai', 'binh_duong'],
  chi_thuc_tap: true,
  tu_gom: false,
  // Điều kiện đi làm (phần CV)
  dieu_kien: { bat_dau_tu: null, ngay_tuan: null, so_thang: null, khu_vuc: [], con_sv_toi: null, toan_thoi_gian: null },
  // AI
  ai_doc_tin: 'luat', // 'luat' | 'claude' | 'gemini'
  ai_doc_cv: false, // người dùng phải tự bật: cho AI đọc kỹ năng và việc đã làm (đã bỏ tên, số, email)
  gemini_model: 'gemini-flash-latest',
  claude_model: 'haiku',
  ai_toi_da_ngay: 40,
  // Đăng
  muc_an_toan: 4,
  hoi_lai_sau: 7,
  im_lang_sau: 21,
  bay_tin_moi_ngay: 10,
};

const kieu = (v) => (Array.isArray(v) ? 'mang' : v === null ? 'null' : typeof v);

export function moCaiDat(db) {
  const doc = db.prepare('SELECT gia_tri FROM cai_dat WHERE khoa = ?');
  const ghi = db.prepare('INSERT INTO cai_dat (khoa, gia_tri) VALUES (?, ?) ON CONFLICT(khoa) DO UPDATE SET gia_tri = excluded.gia_tri');
  const lay = (k) => {
    const r = doc.get(k);
    if (!r) return structuredClone(MAC_DINH[k]);
    const v = JSON.parse(r.gia_tri);
    return kieu(MAC_DINH[k]) === 'object' ? { ...MAC_DINH[k], ...v } : v;
  };
  return {
    lay,
    tatCa: () => Object.fromEntries(Object.keys(MAC_DINH).map((k) => [k, lay(k)])),
    dat(k, v) {
      if (!Object.hasOwn(MAC_DINH, k)) throw new Loi('cai_dat_la', `Không có cài đặt "${k}".`);
      if (kieu(v) !== kieu(MAC_DINH[k])) throw new Loi('cai_dat_sai', `Giá trị của "${k}" chưa đúng kiểu.`);
      ghi.run(k, JSON.stringify(v));
    },
  };
}
