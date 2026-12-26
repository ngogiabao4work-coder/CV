// Gộp trùng: cùng link, cùng nội dung, hoặc cùng công ty + tiêu đề gần giống ở nguồn khác.
import { bam, khoa } from '../loi/chu.js';
import { cachNgay } from '../loi/ngay.js';

const BO_CTY = new Set('cong ty cty tnhh cp co phan mtv mot thanh vien tap doan tong viet nam vietnam vn group jsc ltd co corp corporation inc llc limited company the chi nhanh tai thuong mai dich vu san xuat dau tu tm dv sx xnk quoc te international'.split(' '));
const BO_TD = new Set('thuc tap sinh tts intern interns internship tuyen dung can gap nhan vien vi tri full part time fulltime parttime toan ban thoi gian nam month months thang hcm hcmc hn tphcm tp ho chi minh hot new va the and for of program chuong trinh'.split(' '));

export function vanTay({ tieu_de = '', cong_ty = '', chu_goc = '', link = '' }) {
  const k = khoa(chu_goc);
  // Tin quá ngắn ("Chi tiết trong ảnh") mà chỉ băm nội dung thì hai tin khác nhau thành một.
  return bam(k.length >= 200 ? k : `${khoa(tieu_de)}|${khoa(cong_ty)}|${link ?? ''}|${k}`);
}

export function khoaCongTy(s) {
  const t = khoa(s).split(' ').filter((x) => x && !BO_CTY.has(x));
  return t.length ? t.join(' ') : khoa(s);
}
export const tuTieuDe = (s) => new Set(khoa(s).split(' ').filter((x) => x && !BO_TD.has(x) && !/^(?:20)?2\d$/.test(x)));

export function cungCongTy(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const [n, d] = a.length < b.length ? [a, b] : [b, a];
  return n.length >= 5 && ` ${d} `.includes(` ${n} `);
}

export function ganGiong(a, b) {
  if (!a.size || !b.size) return a.size === b.size;
  let chung = 0;
  for (const x of a) if (b.has(x)) chung++;
  const it = Math.min(a.size, b.size);
  return chung / (a.size + b.size - chung) >= 0.6 || (chung === it && it >= 2);
}

/** Hai đợt tuyển cách nhau xa thì là hai tin, không gộp. */
export function cungDot(x, y) {
  if (x.han_nop && y.han_nop) return Math.abs(cachNgay(x.han_nop, y.han_nop)) <= 45;
  const a = x.dang_ngay ?? x.thay_luc?.slice(0, 10);
  const b = y.dang_ngay ?? y.thay_luc?.slice(0, 10);
  return !a || !b || Math.abs(cachNgay(a, b)) <= 60;
}
