import { createHash } from 'node:crypto';

const VO_HINH = /[\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF\u00AD]/g;

/** Chữ sạch để lưu và hiện: NFC, bỏ ký tự vô hình, gọn khoảng trắng, giữ xuống dòng. */
export function sach(s) {
  return String(s ?? '')
    .normalize('NFC')
    .replace(VO_HINH, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/[ \t\u00A0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Bỏ dấu tiếng Việt, chữ thường. Giữ nguyên độ dài từng dòng gần nhất có thể. */
export function boDau(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/** Dạng để so sánh: không dấu, chỉ còn chữ số và một khoảng trắng. */
export const khoa = (s) => boDau(sach(s)).replace(/[^a-z0-9+#]+/g, ' ').trim();

export const bam = (s) => createHash('sha256').update(String(s)).digest('hex').slice(0, 32);

export const cat = (s, n) => {
  const t = String(s ?? '');
  return t.length <= n ? t : t.slice(0, n - 1).trimEnd() + '…';
};

/** Chỉ nhận link http/https. Trả về null nếu không hợp lệ. */
export function linkSach(u) {
  try {
    const x = new URL(String(u ?? '').trim());
    if (x.protocol !== 'http:' && x.protocol !== 'https:') return null;
    x.username = '';
    x.password = '';
    return x.href;
  } catch {
    return null;
  }
}

const THAM_SO_RAC = /^(utm_|fbclid|gclid|ref|refid|src|source|trk|tracking|ssid|mibextid|__|_rsc|s_cid)/i;

/** Link để so trùng: bỏ phần theo dõi, neo, www, gạch chéo cuối. */
export function linkChuan(u) {
  const s = linkSach(u);
  if (!s) return null;
  const x = new URL(s);
  x.hash = '';
  for (const k of [...x.searchParams.keys()]) if (THAM_SO_RAC.test(k)) x.searchParams.delete(k);
  x.searchParams.sort();
  const duong = x.pathname.replace(/\/+$/, '') || '/';
  return `${x.hostname.toLowerCase().replace(/^www\./, '')}${duong}${x.search}`;
}
