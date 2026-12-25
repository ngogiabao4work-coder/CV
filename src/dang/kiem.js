import { Loi, khongThay } from '../loi/loi.js';
import { sach, cat, linkSach } from '../loi/chu.js';
import { ngayHopLe } from '../loi/ngay.js';

// Kiểm dữ liệu người dùng gửi lên cho phần Đăng.

export function so(id, ten = 'mục này') {
  const n = Number(id);
  if (!Number.isSafeInteger(n) || n <= 0) throw khongThay(ten);
  return n;
}

export function chu(v, ten, { dai = 200, batBuoc = false } = {}) {
  if (v !== null && v !== undefined && typeof v !== 'string') throw new Loi('chu_sai', `${ten} phải là chữ.`);
  const s = cat(sach(v), dai);
  if (batBuoc && !s) throw new Loi('thieu', `Chưa ghi ${ten.toLowerCase()}.`);
  return s;
}

/** Ngày YYYY-MM-DD. `toi` là ngày muộn nhất được nhận. */
export function ngay(v, ten, { macDinh, toi } = {}) {
  if (v === undefined || v === null || v === '') {
    if (macDinh !== undefined) return macDinh;
    throw new Loi('thieu', `Chưa ghi ${ten.toLowerCase()}.`);
  }
  if (!ngayHopLe(v)) throw new Loi('ngay_sai', `${ten} không phải ngày có thật.`);
  if (toi && v > toi) throw new Loi('ngay_sau', `${ten} chưa tới. Kiểm lại ngày.`);
  return v;
}

export function chon(v, ds, ten) {
  if (!ds.includes(v)) throw new Loi('chon_sai', `${ten} không có lựa chọn này.`);
  return v;
}

export function link(v) {
  const s = chu(v, 'Link', { dai: 2000 });
  if (!s) return null;
  const l = linkSach(s);
  if (!l) throw new Loi('link_sai', 'Link phải bắt đầu bằng http:// hoặc https://.');
  return l;
}
