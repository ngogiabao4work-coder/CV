// Giữ cho phiếu luôn đúng khuôn, dù tới từ luật, AI, người dùng sửa hay tệp sao lưu cũ thiếu trường.
import { sach, cat, linkSach } from '../loi/chu.js';
import { ngayHopLe } from '../loi/ngay.js';
import { kyNang } from './ky-nang.js';
import { TEN_VUNG } from './vung.js';

export const PHIEU_TRONG = () => ({
  la_thuc_tap: null, cong_ty: null, vi_tri: null, ngon_ngu: 'vi',
  noi_lam: { chu: null, vung: [] },
  han_nop: { ngay: null, kieu: 'khong_ghi', chu: null },
  thoi_gian: { so_thang: null, ngay_tuan: null, buoi_tuan: null, toan_thoi_gian: null, bat_dau: null, chu: null },
  sinh_vien: { con_sv: null, chu: null },
  tro_cap: { chu: null },
  cach_nop: { email: null, link: null, tieu_de_thu: null, chu: null },
  yeu_cau: [],
  goc: { cong_ty: null, vi_tri: null, noi_lam: null, han_nop: null, thoi_gian: null, sinh_vien: null, tro_cap: null, cach_nop: null },
  canh_bao: [],
});

const chuoi = (v, n = 300) => (typeof v === 'string' && v ? cat(sach(v), n) || null : null);
const batKy = (v) => (typeof v === 'boolean' ? v : null);
const soTrong = (v, a, b) => (typeof v === 'number' && v >= a && v <= b ? v : null);
const NHOM = new Set(['cung', 'cong_cu', 'ngoai_ngu', 'mem', 'dieu_kien']);
const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{3,150}$/;

const SUA_DUOC = new Set(['la_thuc_tap', 'cong_ty', 'vi_tri', 'noi_lam', 'thoi_gian', 'sinh_vien', 'tro_cap', 'cach_nop', 'yeu_cau']);

export function chuanPhieu(o) {
  const p = PHIEU_TRONG();
  if (!o || typeof o !== 'object') return p;
  p.la_thuc_tap = batKy(o.la_thuc_tap);
  p.cong_ty = chuoi(o.cong_ty, 200);
  p.vi_tri = chuoi(o.vi_tri, 200);
  p.ngon_ngu = o.ngon_ngu === 'en' ? 'en' : 'vi';
  p.noi_lam.chu = chuoi(o.noi_lam?.chu, 200);
  if (Array.isArray(o.noi_lam?.vung)) p.noi_lam.vung = [...new Set(o.noi_lam.vung.filter((v) => typeof v === 'string' && Object.hasOwn(TEN_VUNG, v)))];
  const h = o.han_nop ?? {};
  const ngay = ngayHopLe(h.ngay) ? h.ngay : null;
  p.han_nop = { ngay, kieu: ngay ? (h.kieu === 'suy_nam' ? 'suy_nam' : 'ro') : h.kieu === 'toi_khi_du' ? 'toi_khi_du' : 'khong_ghi', chu: chuoi(h.chu, 160) };
  const t = o.thoi_gian ?? {};
  const bd = typeof t.bat_dau === 'string' && (ngayHopLe(t.bat_dau) || /^20\d{2}-(?:0[1-9]|1[0-2])$/.test(t.bat_dau) || t.bat_dau === 'som_nhat') ? t.bat_dau : null;
  const buoi = Array.isArray(t.buoi_tuan) && t.buoi_tuan.length === 2 && t.buoi_tuan.every((n) => soTrong(n, 1, 14) !== null) ? [...t.buoi_tuan] : null;
  p.thoi_gian = { so_thang: soTrong(t.so_thang, 0.5, 36), ngay_tuan: soTrong(t.ngay_tuan, 1, 7), buoi_tuan: buoi, toan_thoi_gian: batKy(t.toan_thoi_gian), bat_dau: bd, chu: chuoi(t.chu, 300) };
  p.sinh_vien = { con_sv: batKy(o.sinh_vien?.con_sv), chu: chuoi(o.sinh_vien?.chu) };
  p.tro_cap.chu = chuoi(o.tro_cap?.chu, 200);
  const c = o.cach_nop ?? {};
  p.cach_nop = { email: typeof c.email === 'string' && EMAIL.test(c.email) ? c.email : null, link: linkSach(c.link), tieu_de_thu: chuoi(c.tieu_de_thu, 160), chu: chuoi(c.chu) };
  p.yeu_cau = (Array.isArray(o.yeu_cau) ? o.yeu_cau : [])
    .slice(0, 60)
    .flatMap((y) => {
      const kn = typeof y?.ky_nang === 'string' ? kyNang(y.ky_nang) : null;
      const chu = chuoi(y?.chu, 200) ?? kn?.ten;
      if (!chu) return [];
      return [{ chu, loai: y.loai === 'co_thi_tot' ? 'co_thi_tot' : 'bat_buoc', ky_nang: kn?.id ?? null, nhom: kn?.nhom ?? (NHOM.has(y.nhom) ? y.nhom : 'mem'), goc: chuoi(y.goc, 1300), ...(typeof y.mot_trong === 'string' ? { mot_trong: y.mot_trong.slice(0, 8) } : {}) }];
    })
    .map((y, i) => ({ id: `y${i + 1}`, ...y }));
  // Trường người dùng đã sửa tay: đọc lại tin không được ghi đè
  const tay = Array.isArray(o.sua_tay) ? o.sua_tay.filter((k) => SUA_DUOC.has(k)) : [];
  if (tay.length) p.sua_tay = [...new Set(tay)];
  for (const k of Object.keys(p.goc)) p.goc[k] = chuoi(o.goc?.[k], 1300);
  p.canh_bao = (Array.isArray(o.canh_bao) ? o.canh_bao : []).map((x) => chuoi(x)).filter(Boolean).slice(0, 12);
  return p;
}

export function docPhieu(chuJson) {
  try {
    return chuanPhieu(JSON.parse(chuJson ?? 'null'));
  } catch {
    return PHIEU_TRONG();
  }
}

