export const MUI_GIO = 'Asia/Ho_Chi_Minh';

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD. */
export function homNay(luc = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: MUI_GIO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(luc);
}

/** Kiểm YYYY-MM-DD có thật (31/02 là sai). */
export function ngayHopLe(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s ?? ''))) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s;
}

export function congNgay(ngay, n) {
  const d = new Date(ngay + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Số ngày từ a tới b (b trừ a). */
export const cachNgay = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);

/** "4 January 2027", cho thư tiếng Anh: 04/01 thì người đọc không biết ngày hay tháng trước. */
const THANG_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const ngayEn = (s) => (ngayHopLe(s) ? `${Number(s.slice(8))} ${THANG_EN[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : '');
export const hienNgay = (s) => (ngayHopLe(s) ? s.split('-').reverse().join('/') : '');
