import { Loi } from './loi.js';
import { ngayHopLe } from './ngay.js';
import { giaoDich } from './giao-dich.js';

export const MAC_DINH = {
  // Gom
  tu_khoa: ['supply chain', 'chuỗi cung ứng', 'cung ứng', 'logistics', 'mua hàng', 'thu mua', 'sourcing', 'merchandise', 'merchandising', 'material planning', 'material control', 'purchasing', 'procurement', 'kế hoạch sản xuất', 'production planning', 'demand planning', 'tồn kho', 'inventory', 'kho vận', 'warehouse', 'xuất nhập khẩu', 'order management', 'quản lý đơn hàng', 'theo dõi đơn hàng', 'production control', 'supply planning', 'planning', 'spare part', 'process excellence', 'fulfillment', 'freight', 'giao nhận', 'vận tải', 'kho hàng'],
  tu_loai: ['kinh doanh bất động sản', 'telesales', 'bảo hiểm nhân thọ'],
  khu_vuc: ['hcm', 'dong_nai', 'binh_duong'],
  chi_thuc_tap: true,
  tu_gom: false,
  da_gieo: [], // các loại nguồn ra sau đã được thêm vào máy này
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
const laSo = (min, max) => (v) => Number.isInteger(v) && v >= min && v <= max;
const laMot = (...ds) => (v) => ds.includes(v);
const laDsChu = (toiDa) => (v) => Array.isArray(v) && v.length <= toiDa && v.every((x) => typeof x === 'string' && x.length <= 80);
const laChuNgan = (v) => typeof v === 'string' && /^[\w.:-]{1,80}$/.test(v);
const hoacNull = (f) => (v) => v === null || f(v);

const DIEU_KIEN = {
  bat_dau_tu: hoacNull(ngayHopLe),
  ngay_tuan: hoacNull(laSo(1, 7)),
  so_thang: hoacNull(laSo(1, 24)),
  khu_vuc: laDsChu(12),
  con_sv_toi: hoacNull(ngayHopLe),
  toan_thoi_gian: hoacNull((v) => typeof v === 'boolean'),
};
const KIEM = {
  tu_khoa: laDsChu(100),
  tu_loai: laDsChu(100),
  khu_vuc: laDsChu(12),
  da_gieo: laDsChu(50),
  ai_doc_tin: laMot('luat', 'claude', 'gemini'),
  gemini_model: laChuNgan,
  claude_model: laChuNgan,
  ai_toi_da_ngay: laSo(0, 1000),
  muc_an_toan: laSo(0, 50),
  hoi_lai_sau: laSo(1, 90),
  im_lang_sau: laSo(1, 365),
  bay_tin_moi_ngay: laSo(1, 100),
  dieu_kien: (v) => kieu(v) === 'object' && Object.entries(v).every(([k, x]) => Object.hasOwn(DIEU_KIEN, k) && DIEU_KIEN[k](x)),
};

export const laCaiDat = (k) => Object.hasOwn(MAC_DINH, k);
/** Giá trị này có dùng được cho cài đặt k không. */
export const caiDatDung = (k, v) => laCaiDat(k) && kieu(v) === kieu(MAC_DINH[k]) && (KIEM[k]?.(v) ?? true);

export function moCaiDat(db) {
  const doc = db.prepare('SELECT gia_tri FROM cai_dat WHERE khoa = ?');
  const ghi = db.prepare('INSERT INTO cai_dat (khoa, gia_tri) VALUES (?, ?) ON CONFLICT(khoa) DO UPDATE SET gia_tri = excluded.gia_tri');
  const lay = (k) => {
    const goc = structuredClone(MAC_DINH[k]);
    const r = doc.get(k);
    if (!r) return goc;
    let v;
    try {
      v = JSON.parse(r.gia_tri);
    } catch {
      return goc; // dòng hỏng thì về mặc định, không làm sập app
    }
    if (!caiDatDung(k, v)) return goc;
    return kieu(goc) === 'object' ? { ...goc, ...v } : v;
  };
  const kiem = (k, v) => {
    if (!laCaiDat(k)) throw new Loi('cai_dat_la', `Không có cài đặt "${k}".`);
    if (!caiDatDung(k, v)) throw new Loi('cai_dat_sai', `Giá trị của "${k}" chưa đúng.`);
  };
  return {
    lay,
    tatCa: () => Object.fromEntries(Object.keys(MAC_DINH).map((k) => [k, lay(k)])),
    dat(k, v) {
      kiem(k, v);
      ghi.run(k, JSON.stringify(v));
    },
    /** Kiểm hết rồi mới ghi; sai một cái là không ghi cái nào. */
    datNhieu(o) {
      for (const [k, v] of Object.entries(o)) kiem(k, v);
      giaoDich(db, () => {
        for (const [k, v] of Object.entries(o)) ghi.run(k, JSON.stringify(v));
      });
    },
  };
}
