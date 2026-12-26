// Tách tin thành từng câu nhỏ, giữ được câu gốc để làm bằng chứng.
import { sach } from '../loi/chu.js';

const nho = new Map();
/** Bỏ dấu + chữ thường, GIỮ NGUYÊN độ dài để vị trí khớp với chữ gốc. */
export function gap(s) {
  let ra = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    let g = nho.get(c);
    if (g === undefined) {
      g = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      if (c === 'đ' || c === 'Đ') g = 'd';
      if (c === '–' || c === '—' || c === '−' || c === '‑') g = '-';
      if (c === '’' || c === '‘') g = "'";
      if (c === '“' || c === '”') g = '"';
      if (g.length !== 1) g = c;
      nho.set(c, g);
    }
    ra += g;
  }
  return ra;
}

// Bài Facebook/YBox hay dùng chữ đậm kiểu toán học (𝐇𝐚̣𝐧 𝐧𝐨̣̂𝐩) hoặc chữ rộng (Ｈ).
const CHU_KIEU = /[\u{1D400}-\u{1D7FF}\uFF01-\uFF5E]/u;
export const chuanDong = (s) => (CHU_KIEU.test(s) ? s.normalize('NFKC') : s);

const VIET_TAT = new Set('tp q p kcn st no mr ms mrs dr th ts gs vs v e g i t co ltd inc jsc etc dept min max approx jan feb mar apr jun jul aug sep sept oct nov dec tel sdt dt ext bldg'.split(' '));
const GACH = /[•●▪■◆♦✔✅☑➤►▶★☆✦➢❖◾🔹🔸🔶🔷📌📍📩📧⏰💰👉🎯🔥📅📆🕐💼🌟✨📝📮📬🎁✉☎📞💌⭐]/u;
const DAI_NHAT = 1200;

const laHoa = (c) => c !== undefined && c !== c.toLowerCase();
const laSo = (c) => c >= '0' && c <= '9';

/** Vị trí cắt trong một dòng. */
function choCat(s) {
  const cat = [];
  let moDau = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const cp = s.codePointAt(i);
    if (cp > 0x2000 && GACH.test(cp > 0xffff ? String.fromCodePoint(cp) : c)) {
      if (i > moDau) cat.push(i);
      moDau = i;
    } else if ((c === '.' || c === ';' || c === '!' || c === '?') && s[i + 1] === ' ') {
      if (c === '.') {
        let j = i - 1;
        while (j >= 0 && i - j < 40 && /[\p{L}\d]/u.test(s[j])) j--;
        const tu = gap(s.slice(j + 1, i));
        // "TP. HCM", "Q. 7", "1. Yêu cầu" không phải hết câu
        if (VIET_TAT.has(tu) || (tu.length === 1 && i - moDau < 4) || (/^\d{1,2}$/.test(tu) && i - moDau < 5)) continue;
        const sau = s[i + 2];
        if (sau !== undefined && !laHoa(sau) && !laSo(sau) && /\p{L}/u.test(sau)) continue;
      }
      cat.push(i + 1);
      moDau = i + 1;
    } else if ((c === '-' || c === '–' || c === '+' || c === '*') && s.length > 220 && s[i - 1] === ' ' && s[i + 1] === ' ' && laHoa(s[i + 2]) && i - moDau > 12 && !laSo(s[i - 2])) {
      // " - Hỗ trợ ..." khi web làm mất xuống dòng. Chỉ cắt khi dòng dài, để không vỡ "Công ty A - Chi nhánh B".
      cat.push(i);
      moDau = i;
    }
    if (i - moDau > DAI_NHAT) {
      cat.push(i + 1);
      moDau = i + 1;
    }
    if (cp > 0xffff) i++;
  }
  return cat;
}

const DAU_DONG = /^(?:[^\p{L}\d"“'\[(]{0,12})(?:(?:\d{1,2}|[a-zA-Z]|i{1,3}|iv|vi{0,3})[.)]\s{1,3})?/u;

/** Bỏ chú thích HTML, script, style: người đọc trang không thấy nên không phải nội dung tin. Dò bằng indexOf để tin dài mấy cũng nhanh. */
function boChuAn(s) {
  if (!s.includes('<')) return s;
  const thuong = s.toLowerCase();
  for (const [mo, dong] of [['<!--', '-->'], ['<script', '</script>'], ['<style', '</style>']]) {
    if (thuong.length === s.length && !thuong.includes(mo)) continue;
    const t = s.toLowerCase();
    let ra = '';
    let i = 0;
    for (;;) {
      const a = t.indexOf(mo, i);
      const b = a < 0 ? -1 : t.indexOf(dong, a + mo.length);
      if (b < 0) break;
      ra += s.slice(i, a) + ' ';
      i = b + dong.length;
    }
    s = ra + s.slice(i);
  }
  return s;
}

/** @returns [{dong, chu, gap, goc}]: chu đã chuẩn hoá kiểu chữ, gap cùng độ dài với chu, goc là đoạn có thật trong tin. */
export function tachCau(chuTho) {
  const ra = [];
  const dong = boChuAn(sach(chuTho)).split('\n');
  const THE = /<\/?[a-z][^<>]{0,300}>/gi; // dán cả HTML thì bỏ thẻ, giữ chữ
  for (let d = 0; d < dong.length; d++) {
    const goc = dong[d];
    if (!goc) continue;
    const c = chuanDong(goc.includes('<') ? goc.replace(THE, ' ').replace(/ {2,}/g, ' ').trim() : goc);
    if (!c) continue;
    const cat = [0, ...choCat(c), c.length];
    for (let k = 0; k < cat.length - 1; k++) {
      let s = c.slice(cat[k], cat[k + 1]);
      const bat = DAU_DONG.exec(s)?.[0].length ?? 0;
      s = s.slice(bat < s.length ? bat : 0).trim();
      if (!/[\p{L}\d]/u.test(s)) continue;
      ra.push({ dong: d, chu: s, gap: gap(s), goc: c === goc ? s : goc });
    }
  }
  return ra;
}

const TIN_KHAC = /^\W*(?:(?:cac |nhung |xem (?:them )?)*(?:viec lam|viec|cong viec|tin tuyen dung|tin|co hoi viec lam|co hoi)(?: lam)? (?:tuong tu|lien quan|goi y|khac (?:cua|cung|tai|tu) .*|cung (?:cong ty|nganh|nha tuyen dung).*|co the ban (?:quan tam|thich))|co the ban (?:quan tam|cung thich|se thich).*|goi y (?:viec lam|cho ban).*|(?:similar|related|recommended|more|other) (?:jobs?|positions?|openings?|roles?|opportunities)(?: (?:for you|at|from|you).*)?|(?:jobs?|people) (?:you (?:may|might)|also viewed).*|you (?:may|might) also (?:like|be interested).*)\W*(?:\(\d+\)\W*)?$/;
/** Chép cả trang thì cuối trang có "Việc làm tương tự": đó là tin của nơi khác, hạn và yêu cầu ở đó không được lẫn vào tin này. */
export function boTinKhac(chu) {
  const dong = String(chu ?? '').split('\n');
  let dai = 0;
  for (let i = 0; i < dong.length; i++) {
    const d = dong[i].trim();
    if (dai > 150 && d.length < 70 && TIN_KHAC.test(gap(d))) return dong.slice(0, i).join('\n');
    dai += d.length;
  }
  return chu;
}
