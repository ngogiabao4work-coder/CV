// Đọc ngày tháng trong chữ (Việt/Anh). Mọi biểu thức đều có giới hạn độ dài, chạy trên từng câu đã bỏ dấu.
import { ngayHopLe, cachNgay } from '../loi/ngay.js';

const THANG_ANH = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const TA = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';

const MAU = [
  // 2027-01-15
  [/(?<![\d/.-])(20\d{2})\s?[-/.]\s?(\d{1,2})\s?[-/.]\s?(\d{1,2})(?!\d)/g, (m) => [+m[1], +m[2], +m[3]]],
  // 15/01/2027, 15-1-27, 15.01.2027
  [/(?<![\d/.])(\d{1,2})\s?([/.-])\s?(\d{1,2})\s?\2\s?(20\d{2}|\d{2})(?![\d]|\s?\/)/g, (m) => {
    const nam = m[4].length === 2 ? 2000 + +m[4] : +m[4];
    return +m[3] > 12 && +m[1] <= 12 ? [nam, +m[1], +m[3]] : [nam, +m[3], +m[1]];
  }],
  // 15 tháng 1 năm 2027, ngày 15 tháng 01
  [/(?<!\d)(\d{1,2})\s{0,2}thang\s{0,2}(\d{1,2})(?:\s{0,2}(?:nam|,|\/|-|\.)?\s{0,2}(20\d{2}))?(?!\d)/g, (m) => [m[3] ? +m[3] : null, +m[2], +m[1]]],
  // 15th January 2027, 15 Jan
  [new RegExp(`(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?[\\s-]{0,2}(?:of )?${TA}\\b\\.?,?[\\s-]{0,2}(20\\d{2})?(?!\\d)`, 'g'), (m) => [m[3] ? +m[3] : null, THANG_ANH[m[2].slice(0, 3)], +m[1]]],
  // January 15, 2027
  [new RegExp(`\\b${TA}\\.?\\s{0,2}(\\d{1,2})(?:st|nd|rd|th)?(?!\\d)(?:,?\\s{0,2}(20\\d{2}))?(?!\\d)`, 'g'), (m) => [m[3] ? +m[3] : null, THANG_ANH[m[1].slice(0, 3)], +m[2]]],
  // 15/01 (không năm)
  [/(?<![\d/.,])(\d{1,2})\s?\/\s?(\d{1,2})(?![\d/]|\s?\/\s?\d|[.,]\d)/g, (m) => [null, +m[2], +m[1]]],
  // Thiếu năm, viết gạch hay chấm: chỉ nhận ngay sau chữ báo ngày ("trước 15-1", "ngày 15.01"), không phải khoảng số ("đến 2-3 tháng", "tới 6.5")
  [/(?<=(?:ngay|truoc|den|toi|het|han|deadline|before|by|until)(?: ngay)?:? )(\d{1,2})\s?([-.])\s?(\d{1,2})(?!\d|\s?[/.-]\s?\d|\s?(?:trieu|tr\b|thang|ngay|nam\b|gio|buoi|nguoi|ban\b|km|%|k\b|diem|ielts|months?|days?|years?|hours?|weeks?|tuan|people|vnd|usd|m\b))/g, (m) => (m[2] === '.' && /^[05]$/.test(m[3]) ? [null, 0, 0] : [null, +m[3], +m[1]])],
];

const cuoiThang = (nam, thang) => new Date(Date.UTC(nam, thang, 0)).toISOString().slice(0, 10);
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/**
 * Tìm mọi ngày trong một câu đã bỏ dấu.
 * @returns [{tu, den, nam: có ghi năm không, y, m, d}] theo vị trí, không chồng nhau.
 */
export function timNgay(g) {
  const ra = [];
  const chiem = (a, b) => ra.some((x) => a < x.den && b > x.tu);
  for (const [re, lay] of MAU) {
    re.lastIndex = 0;
    for (const m of g.matchAll(re)) {
      const tu = m.index;
      const den = tu + m[0].trimEnd().length;
      if (chiem(tu, den)) continue;
      const [y, th, d] = lay(m);
      if (!(th >= 1 && th <= 12 && d >= 1 && d <= 31)) continue;
      if (y !== null && !ngayHopLe(iso(y, th, d))) continue;
      if (y === null && !ngayHopLe(iso(2028, th, d))) continue; // 2028 nhuận: cho qua 29/02
      if (y === null && th === 7 && d === 24 && !/ngay\s*$/.test(g.slice(Math.max(0, tu - 6), tu))) continue; // "24/7"
      ra.push({ tu, den, nam: y !== null, y, m: th, d });
    }
  }
  // "hết tháng 1/2027", "cuối tháng 01", "end of January 2027"
  for (const m of g.matchAll(/(?:het|cuoi)\s{1,2}thang\s{0,2}(\d{1,2})(?!\s?\/\s?\d{1,2}(?!\d))(?:\s{0,2}(?:nam|\/|-|,|\.)?\s{0,2}(20\d{2}))?(?!\d)/g)) {
    const th = +m[1];
    if (th < 1 || th > 12 || chiem(m.index, m.index + m[0].length)) continue;
    ra.push({ tu: m.index, den: m.index + m[0].length, nam: Boolean(m[2]), y: m[2] ? +m[2] : null, m: th, d: null });
  }
  for (const m of g.matchAll(new RegExp(`end of ${TA}\\b\\.?,?\\s{0,2}(20\\d{2})?`, 'g'))) {
    if (chiem(m.index, m.index + m[0].length)) continue;
    ra.push({ tu: m.index, den: m.index + m[0].trimEnd().length, nam: Boolean(m[2]), y: m[2] ? +m[2] : null, m: THANG_ANH[m[1].slice(0, 3)], d: null });
  }
  // "15 tháng này", "ngày 5 tháng sau"
  for (const m of g.matchAll(/(?<!\d)(\d{1,2})\s{0,2}thang\s(nay|sau|toi)(?![a-z])/g)) {
    if (+m[1] < 1 || +m[1] > 31 || chiem(m.index, m.index + m[0].length)) continue;
    ra.push({ tu: m.index, den: m.index + m[0].length, nam: false, y: null, m: null, d: +m[1], sau: m[2] === 'nay' ? 0 : 1 });
  }
  return ra.sort((a, b) => a.tu - b.tu);
}

const dung = (y, x) => (x.d === null ? cuoiThang(y, x.m) : iso(y, x.m, x.d));

/**
 * Ra YYYY-MM-DD. Không ghi năm thì suy: có ngày đăng thì lấy lần tới gần nhất kể từ ngày đăng;
 * không có thì lấy năm nay, trừ khi đã qua quá 120 ngày thì coi là năm sau.
 */
export function chotNgay(x, { dangNgay = null, homNay }) {
  if (x.nam) return dung(x.y, x);
  const neo = dangNgay ?? homNay;
  const nam = +neo.slice(0, 4);
  if (x.m === null) {
    const t = +neo.slice(5, 7) + x.sau;
    const n = iso(t > 12 ? nam + 1 : nam, t > 12 ? t - 12 : t, x.d);
    return ngayHopLe(n) ? n : null;
  }
  const thu = [nam, nam + 1].map((y) => dung(y, x)).filter(ngayHopLe);
  const lui = dangNgay ? 0 : 120;
  return thu.find((n) => cachNgay(neo, n) >= -lui) ?? thu.at(-1) ?? null;
}

// Tháng + năm, dùng cho ngày bắt đầu: "tháng 1/2027", "01/2027", "January 2027", "từ tháng 2"
export function timThang(g) {
  const ra = [];
  for (const m of g.matchAll(/thang\s{0,2}(\d{1,2})(?:\s{0,2}(?:nam|\/|-|,|\.)?\s{0,2}(20\d{2}))?(?!\d)/g)) if (+m[1] >= 1 && +m[1] <= 12) ra.push({ tu: m.index, y: m[2] ? +m[2] : null, m: +m[1] });
  for (const m of g.matchAll(/(?<![\d/.-])(\d{1,2})\s?[/-]\s?(20\d{2})(?!\d)/g)) if (+m[1] >= 1 && +m[1] <= 12 && !ra.some((x) => Math.abs(x.tu - m.index) < 12)) ra.push({ tu: m.index, y: +m[2], m: +m[1] });
  for (const m of g.matchAll(new RegExp(`\\b${TA}\\b\\.?,?\\s{0,2}(20\\d{2})?`, 'g'))) {
    if (m[1] === 'may' && !m[2] && !/(?:in|from|start|since|early|by|until) $/.test(g.slice(Math.max(0, m.index - 8), m.index))) continue; // "may" = có thể
    ra.push({ tu: m.index, y: m[2] ? +m[2] : null, m: THANG_ANH[m[1].slice(0, 3)] });
  }
  return ra.sort((a, b) => a.tu - b.tu);
}

export function chotThang(x, { dangNgay = null, homNay }) {
  const neo = (dangNgay ?? homNay).slice(0, 7);
  let y = x.y ?? +neo.slice(0, 4);
  if (x.y === null && `${y}-${String(x.m).padStart(2, '0')}` < neo) y++;
  return `${y}-${String(x.m).padStart(2, '0')}`;
}
