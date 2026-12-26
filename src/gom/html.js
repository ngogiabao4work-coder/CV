// Đọc HTML bằng tay, đủ cho trang việc làm: lấy chữ, lấy link, lấy phiếu tin (JSON-LD JobPosting).
// Chữ lấy ra chỉ là dữ liệu: không chạy script, không dựng DOM.
import { sach, linkSach } from '../loi/chu.js';
import { ngayHopLe, homNay } from '../loi/ngay.js';

const TEN_KY_TU = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', bull: '•', middot: '·', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', deg: '°', trade: '™', reg: '®', copy: '©', times: '×', rarr: '→', laquo: '«', raquo: '»', sbquo: '‚', zwnj: '', zwj: '', shy: '', ensp: ' ', emsp: ' ', thinsp: ' ', euro: '€', ge: '≥', le: '≤',
  aacute: 'á', agrave: 'à', acirc: 'â', atilde: 'ã', eacute: 'é', egrave: 'è', ecirc: 'ê', iacute: 'í', igrave: 'ì', oacute: 'ó', ograve: 'ò', ocirc: 'ô', otilde: 'õ', uacute: 'ú', ugrave: 'ù', yacute: 'ý',
  Aacute: 'Á', Agrave: 'À', Acirc: 'Â', Atilde: 'Ã', Eacute: 'É', Egrave: 'È', Ecirc: 'Ê', Iacute: 'Í', Igrave: 'Ì', Oacute: 'Ó', Ograve: 'Ò', Ocirc: 'Ô', Otilde: 'Õ', Uacute: 'Ú', Ugrave: 'Ù', Yacute: 'Ý',
};

export function giaiThucThe(s) {
  return String(s ?? '').replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z][a-z0-9]{1,30}));?/gi, (nguyen, hex, so, ten) => {
    if (ten) return Object.hasOwn(TEN_KY_TU, ten) ? TEN_KY_TU[ten] : nguyen;
    const n = hex ? parseInt(hex, 16) : Number(so);
    return n > 8 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '';
  });
}

// Mọi hàm ở đây đi qua trang đúng một lượt. App chỉ có một luồng: một trang viết hỏng (thẻ mở mà không đóng,
// HTML bị cắt giữa chừng) không được phép làm nó đứng.

/** Tách trang thành các mảnh {the, dong, tt, dau, cuoi} (thẻ) hoặc {chu, dau, cuoi}. Chú thích và nội dung script/style bị bỏ. */
function* tachManh(html) {
  let i = 0;
  let tinNgoac = true;
  while (i < html.length) {
    const j = html.indexOf('<', i);
    if (j < 0) return yield { chu: html.slice(i), dau: i, cuoi: html.length };
    if (j > i) yield { chu: html.slice(i, j), dau: i, cuoi: j };
    if (html.startsWith('<!--', j)) {
      const k = html.indexOf('-->', j + 4);
      if (k < 0) return;
      i = k + 3;
      continue;
    }
    const m = /^<(\/?)([a-z][a-z0-9:-]*)/i.exec(html.slice(j, j + 40));
    if (!m) {
      const laLenh = html[j + 1] === '!' || html[j + 1] === '?';
      const k = laLenh ? html.indexOf('>', j) : j;
      if (k < 0) return;
      if (!laLenh) yield { chu: '<', dau: j, cuoi: j + 1 };
      i = k + 1;
      continue;
    }
    let k = tinNgoac ? hetThe(html, j + m[0].length) : html.indexOf('>', j);
    if (k < 0 && tinNgoac) {
      tinNgoac = false; // dấu ngoặc mở mà không đóng: từ đây chỉ tìm dấu >
      k = html.indexOf('>', j);
    }
    if (k < 0) return;
    const the = m[2].toLowerCase();
    const manh = { the, dong: m[1] === '/', tt: html.slice(j + m[0].length, k), dau: j, cuoi: k + 1 };
    i = k + 1;
    if (!manh.dong && (the === 'script' || the === 'style')) {
      const het = the === 'script' ? /<\/script/gi : /<\/style/gi;
      het.lastIndex = i;
      const h = het.exec(html);
      manh.trong = html.slice(i, h ? h.index : html.length);
      yield manh;
      if (!h) return;
      const x = html.indexOf('>', h.index);
      if (x < 0) return;
      i = x + 1;
    } else yield manh;
  }
}

/** Vị trí dấu > đóng thẻ, bỏ qua dấu > nằm trong ngoặc kép (class="[&>svg]:w-4"). */
function hetThe(html, tu) {
  for (let i = tu; i < html.length; i++) {
    const c = html[i];
    if (c === '>') return i;
    if (c === '"' || c === "'") {
      i = html.indexOf(c, i + 1);
      if (i < 0) return -1;
    }
  }
  return -1;
}

function thuocTinh(tt, ten) {
  const m = new RegExp(`(?:^|[\\s"'])${ten}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(tt);
  return m ? giaiThucThe(m[1] ?? m[2] ?? m[3]) : '';
}

const BO_KHOI = ['noscript', 'svg', 'template', 'iframe', 'head', 'select', 'textarea', 'button'];
const BO_VIEN = ['nav', 'footer', 'aside', 'header'];
const THE_KHOI = new Set('p div ul ol li table thead tbody tr section article header footer main aside nav form fieldset figure blockquote pre dl dt dd h1 h2 h3 h4 h5 h6 hr br'.split(' '));

/** HTML thành chữ: mỗi khối một dòng, <li> có gạch đầu dòng, trước mỗi tiêu đề chừa một dòng trống. */
export function htmlRaChu(html, boThem = []) {
  const goc = String(html ?? '');
  if (!/<[a-z!/]/i.test(goc)) return sach(giaiThucThe(goc)); // chữ thường, giữ nguyên xuống dòng
  const thuong = goc.toLowerCase();
  const boThe = new Map([...BO_KHOI, ...boThem].map((t) => [t, thuong.lastIndexOf(`</${t}`)]));
  const dong = [];
  let nay = []; // các mảnh chữ của dòng đang gom
  let chuCuoi = '';
  let kieu = ''; // 'li' hoặc 'h': dòng sắp tới là gạch đầu dòng hay tiêu đề
  let quaThe = false;
  let boToi = -1; // đang bỏ qua khối, tới vị trí này
  const xuongDong = () => {
    const t = chuCuoi ? sach(nay.join('')) : '';
    nay = [];
    chuCuoi = '';
    if (!t) return;
    const gach = /^(?:[-–•*+·]\s+|[•·])+/.exec(t)?.[0] ?? '';
    const chu = t.slice(gach.length);
    if (chu) dong.push((kieu === 'h' && dong.length ? '\n' : '') + (gach || kieu === 'li' ? '- ' : '') + chu);
    kieu = '';
  };
  let sauBo = 0;
  let theBo = '';
  for (const m of tachManh(goc)) {
    if (theBo) {
      if (m.the === theBo) sauBo += m.dong ? -1 : 1;
      if (sauBo <= 0 || m.dau >= boToi) theBo = '';
      continue;
    }
    if (m.chu !== undefined) {
      let c = giaiThucThe(m.chu).replace(/\s+/g, ' ');
      if (quaThe && chuCuoi && c) {
        // nhãn và giá trị nằm ở hai thẻ sát nhau: <b>Hạn nộp</b><span>10/01</span>
        const [a, b] = [chuCuoi, c[0]];
        if ((/\p{L}/u.test(a) && /\d/.test(b)) || (/\p{Ll}/u.test(a) && /\p{Lu}/u.test(b))) c = `: ${c}`;
        else if (/\d/.test(a) && /\p{L}/u.test(b)) c = ` ${c}`;
      }
      if (!c) continue;
      quaThe = false;
      nay.push(c);
      chuCuoi = c.at(-1);
      continue;
    }
    quaThe = true;
    if (!m.dong && boThe.get(m.the) > m.dau && !m.tt.endsWith('/')) {
      [theBo, sauBo, boToi] = [m.the, 1, boThe.get(m.the)];
      nay.push(' ');
      continue;
    }
    if (m.the === 'td' || m.the === 'th') nay.push(' ');
    if (!THE_KHOI.has(m.the)) {
      // chữ làm biểu tượng (Material Icons): <span class="material-icons">event</span>
      if (!m.dong && /^(?:span|i|em)$/.test(m.the) && /material|mdi|icon/i.test(thuocTinh(m.tt, 'class'))) {
        const bt = /^[a-z_ \n]{1,40}<\//.exec(goc.slice(m.cuoi, m.cuoi + 44));
        if (bt) [theBo, sauBo, boToi] = [m.the, 1, m.cuoi + bt[0].length - 2];
      }
      continue;
    }
    xuongDong();
    if (m.the === 'li') kieu = m.dong ? '' : 'li';
    else if (/^h[1-6]$/.test(m.the)) kieu = m.dong ? '' : 'h';
  }
  xuongDong();
  return dong.join('\n').trim();
}

/** Chữ của một thẻ nhỏ, gọn trên một dòng. */
export const motDong = (html) => htmlRaChu(html).replace(/\s+/g, ' ').replace(/^- /, '').trim();

/** Mọi link trong trang: [{link, chu}], đã ghép đủ địa chỉ, mỗi link một lần, giữ chữ dài nhất. */
export function layLink(html, goc) {
  const trang = String(html ?? '');
  const ra = new Map();
  let mo = null;
  const dong = (cuoi) => {
    if (!mo) return;
    const { link, nhan, tu } = mo;
    mo = null;
    const chu = motDong(trang.slice(tu, cuoi)) || sach(nhan);
    if (!ra.has(link) || chu.length > ra.get(link).length) ra.set(link, chu);
  };
  for (const m of tachManh(trang)) {
    if (m.the !== 'a') continue;
    dong(m.dau);
    if (m.dong) continue;
    try {
      const link = linkSach(new URL(thuocTinh(m.tt, 'href').trim(), goc).href);
      if (link && thuocTinh(m.tt, 'href')) mo = { link: link.replace(/#.*$/, ''), nhan: thuocTinh(m.tt, 'title') || thuocTinh(m.tt, 'aria-label'), tu: m.cuoi };
    } catch {}
  }
  dong(trang.length);
  return [...ra].map(([link, chu]) => ({ link, chu }));
}

/** Chữ trong thẻ đầu tiên tên là `the`. */
function theDau(html, the) {
  let tu = -1;
  for (const m of tachManh(String(html ?? ''))) {
    if (m.the !== the) continue;
    if (!m.dong) tu = m.cuoi;
    else if (tu >= 0) return motDong(html.slice(tu, m.dau));
  }
  return '';
}
export const tieuDeTrang = (html) => theDau(html, 'title');
export const h1 = (html) => theDau(html, 'h1');

/** Mọi khối JSON-LD trong trang, trải phẳng cả @graph. Khối hỏng thì bỏ qua. */
export function jsonLd(html) {
  const ra = [];
  const trai = (o, sau = 0) => {
    if (sau > 4 || !o || typeof o !== 'object') return;
    if (Array.isArray(o)) return void o.forEach((x) => trai(x, sau + 1));
    ra.push(o);
    if (o['@graph']) trai(o['@graph'], sau + 1);
  };
  for (const m of tachManh(String(html ?? ''))) {
    if (m.the !== 'script' || m.dong || !/ld\+json/i.test(thuocTinh(m.tt, 'type'))) continue;
    const chu = m.trong.trim();
    for (const thu of [chu, chu.replace(/[\u0000-\u001f]+/g, ' ')]) {
      try {
        trai(JSON.parse(thu));
        break;
      } catch {}
    }
  }
  return ra;
}

export const laTinTuyen = (o) => [].concat(o?.['@type'] ?? []).includes('JobPosting');

/** '2027-01-10T23:59:00+07:00', '2027-01-10', '10/01/2027' hoặc số mili giây thành ngày Việt Nam. Sai thì null. */
export function ngayTu(s) {
  if (typeof s === 'number') return Number.isFinite(s) && s > 0 ? homNay(new Date(s)) : null;
  const t = String(s ?? '').trim();
  // không ghi múi giờ thì tin phần ngày như trang viết
  if (/^\d{4}-\d{2}-\d{2}(?:[T ][\d:.]+)?$/.test(t)) return ngayHopLe(t.slice(0, 10)) ? t.slice(0, 10) : null;
  const m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(t);
  if (m) {
    const n = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return ngayHopLe(n) ? n : null;
  }
  const d = /^\d{4}-\d{2}-\d{2}T/.test(t) ? new Date(t) : null;
  return d && !Number.isNaN(+d) ? homNay(d) : null;
}

const mang = (x) => (x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]);
const chuGon = (x) => (typeof x === 'string' || typeof x === 'number' ? motDong(String(x)) : '');

// vài trang mã hoá HTML hai lớp: &lt;p&gt;
const moTa = (s) => htmlRaChu(/&lt;\/?[a-z]/i.test(s) && !/<[a-z]/i.test(s) ? giaiThucThe(s) : s);

/** Nơi làm trong JobPosting: 'Điện Bàn, Đà Nẵng; Hà Nội'. */
function noiLam(o) {
  const ra = [];
  for (const p of mang(o.jobLocation)) {
    const a = p?.address ?? p;
    const phan = typeof a === 'string' ? [a] : [a?.addressLocality, a?.addressRegion].map(chuGon);
    const s = [...new Set(phan.filter(Boolean))].join(', ');
    if (s && !ra.includes(s)) ra.push(s);
  }
  if (/TELECOMMUTE/i.test(String(o.jobLocationType ?? ''))) ra.push('Làm từ xa');
  return ra.join('; ');
}

/**
 * JobPosting thành {tieu_de, cong_ty, noi_lam, mo_ta, dang_ngay, goi_y}.
 * goi_y chỉ gồm thứ trang ghi rõ. Trang không ghi thì không có khoá đó.
 */
export function docJobPosting(o) {
  const goi_y = {};
  const han = ngayTu(o.validThrough);
  if (han) goi_y.han_nop = han;
  return {
    tieu_de: chuGon(o.title ?? o.name),
    cong_ty: chuGon(typeof o.hiringOrganization === 'string' ? o.hiringOrganization : o.hiringOrganization?.name),
    noi_lam: noiLam(o),
    mo_ta: ['description', 'responsibilities', 'qualifications', 'skills'].map((k) => (typeof o[k] === 'string' ? moTa(o[k].slice(0, 200000)) : '')).filter(Boolean).join('\n\n'),
    dang_ngay: ngayTu(o.datePosted),
    goi_y,
  };
}

/** Cắt phần chữ từ mốc đầu tới mốc cuối gần nhất. Không thấy mốc đầu thì null; không thấy mốc cuối thì lấy tới hết. */
export function catGiua(chu, dau, cuoi = []) {
  const i = chu.search(dau);
  if (i < 0) return null;
  let t = chu.slice(i);
  for (const c of cuoi) {
    const j = t.search(c);
    if (j > 0) t = t.slice(0, j);
  }
  return t.trim();
}

/** Chữ chính của một trang lạ: thử <article>, <main>, không có thì cả trang trừ đầu, chân, thanh bên. */
export function chuChinh(html) {
  const trang = String(html ?? '');
  for (const the of ['article', 'main']) {
    let dau = -1;
    let cuoi = -1;
    for (const m of tachManh(trang)) {
      if (m.the !== the) continue;
      if (!m.dong && dau < 0) dau = m.dau;
      else if (m.dong) cuoi = m.cuoi;
    }
    const t = dau >= 0 && cuoi > dau ? htmlRaChu(trang.slice(dau, cuoi), BO_VIEN) : '';
    if (t.length > 400) return t;
  }
  return htmlRaChu(trang, BO_VIEN);
}
