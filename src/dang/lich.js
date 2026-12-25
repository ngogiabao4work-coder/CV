import { congNgay } from '../loi/ngay.js';
import { cat } from '../loi/chu.js';

// Tệp lịch theo RFC 5545, mở được trên iPhone, Google Calendar và Outlook.

/** Chữ lấy từ tin tuyển không được phép tạo ra dòng lệnh mới trong tệp lịch. */
const thoat = (s) =>
  String(s ?? '')
    .normalize('NFC')
    .replace(/\r\n?|[\u0085\u2028\u2029\u000B\u000C]/g, '\n')
    .replace(/[\u0000-\u0009\u000E-\u001F\u007F]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');

/** Mỗi dòng tối đa 75 octet UTF-8, dòng nối bắt đầu bằng một khoảng trắng. Không cắt đôi một chữ. */
export function gapDong(dong) {
  const ra = [];
  let nay = '';
  let dai = 0;
  for (const c of dong) {
    const n = Buffer.byteLength(c);
    if (dai + n > 75) {
      ra.push(nay);
      nay = ' ';
      dai = 1;
    }
    nay += c;
    dai += n;
  }
  ra.push(nay);
  return ra.join('\r\n');
}

const gon = (ngay) => ngay.replaceAll('-', '');

/**
 * Sự kiện cả ngày. nhac: mảng TRIGGER so với 0 giờ ngày đó, vd '-PT15H' là 9 giờ sáng hôm trước.
 * link phải đã qua linkSach (URL chuẩn, chỉ còn ASCII).
 * uid phải giữ nguyên giữa các lần tải, để nhập lại thì cập nhật chứ không thêm bản thứ hai.
 */
export function taoIcs({ uid, ngay, ten, mo_ta = '', link = null, nhac = [], luc = new Date() }) {
  const dau = luc.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const dong = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Radar Thuc Tap//Lich nhac//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}@radar-thuc-tap.local`,
    `DTSTAMP:${dau}`,
    `LAST-MODIFIED:${dau}`,
    `DTSTART;VALUE=DATE:${gon(ngay)}`,
    `DTEND;VALUE=DATE:${gon(congNgay(ngay, 1))}`,
    `SUMMARY:${thoat(ten)}`,
    ...(mo_ta ? [`DESCRIPTION:${thoat(mo_ta)}`] : []),
    ...(link ? [`URL:${link}`] : []),
    'TRANSP:TRANSPARENT',
    ...nhac.flatMap((t) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${thoat(ten)}`, `TRIGGER:${t}`, 'END:VALARM']),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return dong.map(gapDong).join('\r\n') + '\r\n';
}

export function linkGoogle({ ngay, ten, mo_ta = '' }) {
  const u = new URL('https://calendar.google.com/calendar/render');
  u.searchParams.set('action', 'TEMPLATE');
  u.searchParams.set('text', cat(ten, 200));
  u.searchParams.set('dates', `${gon(ngay)}/${gon(congNgay(ngay, 1))}`);
  if (mo_ta) u.searchParams.set('details', cat(mo_ta, 800));
  return u.href;
}
