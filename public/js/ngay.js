const MUI = 'Asia/Ho_Chi_Minh';
const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const utc = (s) => new Date(s + 'T00:00:00Z');

export function ngayHopLe(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s ?? ''))) return false;
  const d = utc(s);
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s;
}
export const hien = (s) => (ngayHopLe(s) ? s.split('-').reverse().join('/') : '');
export const ngan = (s) => hien(s).slice(0, 5);
export const thu = (s) => (ngayHopLe(s) ? THU[utc(s).getUTCDay()] : '');
export const laNghi = (s) => [0, 6].includes(utc(s).getUTCDay());
export const cong = (s, n) => new Date(+utc(s) + n * 864e5).toISOString().slice(0, 10);
export const cach = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);

export function conLai(n) {
  if (n === null || n === undefined) return 'chưa rõ hạn';
  if (n < 0) return `quá hạn ${-n} ngày`;
  return n === 0 ? 'hết hạn hôm nay' : `còn ${n} ngày`;
}

/** ISO có giờ -> "10:15 hôm nay", "10:15 hôm qua", "10:15 21/12". */
export function luc(iso, homNay) {
  const d = new Date(iso ?? '');
  if (Number.isNaN(+d)) return '';
  const ngay = new Intl.DateTimeFormat('en-CA', { timeZone: MUI, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const gio = new Intl.DateTimeFormat('en-GB', { timeZone: MUI, hour: '2-digit', minute: '2-digit' }).format(d);
  const n = cach(ngay, homNay);
  return `${gio} ${n === 0 ? 'hôm nay' : n === 1 ? 'hôm qua' : n === -1 ? 'ngày mai' : ngan(ngay)}`;
}

/**
 * Đọc ngày người dùng gõ: "5/1", "05/01/2027", "5.1.27", "5-1-2027".
 * Thiếu năm thì lấy ngày gần nhất về phía `huong`: 'toi' (hạn) hoặc 'lui' (ngày đã gửi).
 * Trả về YYYY-MM-DD, hoặc null nếu không phải ngày có thật.
 */
export function docNgay(chu, homNay, huong = 'toi') {
  const m = /^\s*(\d{1,2})\s*[/.\- ]\s*(\d{1,2})(?:\s*[/.\- ]\s*(\d{4}|\d{2}))?\s*$/.exec(chu ?? '');
  if (!m) return ngayHopLe(chu) ? chu : null;
  const dung = (nam) => {
    const s = `${nam}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return ngayHopLe(s) ? s : null;
  };
  if (m[3]) return dung(m[3].length === 2 ? `20${m[3]}` : m[3]);
  const nam = Number(homNay.slice(0, 4));
  const ung = [nam - 1, nam, nam + 1].map(dung).filter(Boolean);
  return (huong === 'lui' ? ung.filter((s) => s <= homNay).at(-1) : ung.find((s) => s >= homNay)) ?? null;
}
