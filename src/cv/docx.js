// Đọc chữ trong tệp .docx: tự mở zip và XML bằng zlib của Node. Tệp là đồ người ngoài đưa vào nên mọi con số trong đó đều phải kiểm.
import { inflateRawSync } from 'node:zlib';
import { Loi } from '../loi/loi.js';

const TEP_TOI_DA = 8 * 1024 * 1024;
const XML_TOI_DA = 20 * 1024 * 1024; // word/document.xml sau khi giải nén; CV dày 50 trang cũng chưa tới 3 MB
const CHU_TOI_DA = 200_000;
const HONG = () => new Loi('docx_hong', 'Tệp này không mở được, có thể đã hỏng. Mở bằng Word rồi lưu lại, hoặc chép chữ rồi dán vào.');

/** Lấy một tệp trong zip. Chỉ tin bảng mục lục ở cuối tệp. */
function layTrongZip(b, ten) {
  let e = -1;
  for (let i = b.length - 22; i >= 0 && i >= b.length - 22 - 65535; i--) {
    if (b.readUInt32LE(i) === 0x06054b50) {
      e = i;
      break;
    }
  }
  if (e < 0) throw HONG();
  const so = b.readUInt16LE(e + 10);
  let p = b.readUInt32LE(e + 16);
  if (so === 0xffff || p === 0xffffffff) throw HONG(); // zip64: CV không bao giờ cần
  for (let n = 0; n < so; n++) {
    if (p + 46 > b.length || b.readUInt32LE(p) !== 0x02014b50) throw HONG();
    const co = b.readUInt16LE(p + 8);
    const cach = b.readUInt16LE(p + 10);
    const nen = b.readUInt32LE(p + 20);
    const that = b.readUInt32LE(p + 24);
    const dTen = b.readUInt16LE(p + 28);
    const tai = b.readUInt32LE(p + 42);
    const t = b.toString('utf8', p + 46, p + 46 + dTen).replace(/\\/g, '/');
    p += 46 + dTen + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
    if (t !== ten) continue;
    if (co & 1) throw new Loi('docx_khoa', 'Tệp này có mật khẩu. Bỏ mật khẩu trong Word rồi thử lại, hoặc chép chữ rồi dán vào.');
    if (that > XML_TOI_DA) throw new Loi('docx_lon', 'Tệp này bung ra lớn bất thường nên app không mở. Chép chữ rồi dán vào.', 413);
    if (tai + 30 > b.length || b.readUInt32LE(tai) !== 0x04034b50) throw HONG();
    const dau = tai + 30 + b.readUInt16LE(tai + 26) + b.readUInt16LE(tai + 28);
    const khuc = b.subarray(dau, dau + nen);
    if (khuc.length !== nen) throw HONG();
    if (cach === 0) return khuc;
    if (cach !== 8) throw HONG();
    try {
      // Kích thước ghi trong tệp có thể là số giả, nên chặn ngay lúc bung.
      return inflateRawSync(khuc, { maxOutputLength: XML_TOI_DA });
    } catch (x) {
      if (x?.code === 'ERR_BUFFER_TOO_LARGE') throw new Loi('docx_lon', 'Tệp này bung ra lớn bất thường nên app không mở. Chép chữ rồi dán vào.', 413);
      throw HONG();
    }
  }
  return null;
}

const TEN_KY_TU = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const giaiMa = (s) =>
  s.includes('&')
    ? s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,4});/gi, (m, k) => {
        if (k[0] !== '#') return TEN_KY_TU[k] ?? m;
        const n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1);
        return n > 8 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '';
      })
    : s;

/** XML của Word -> chữ, mỗi đoạn một dòng. Đi một lượt từ đầu tới cuối, không biểu thức lùi. */
export function xmlRaChu(xml) {
  let ra = '';
  let dong = '';
  let gach = false;
  let trongT = false;
  let boToi = 0; // đang trong mc:Fallback: bản chép thứ hai của hộp chữ
  let i = 0;
  const xuong = () => {
    const t = dong.trim();
    if (t) ra += (gach && !/^[-•*]/.test(t) ? '- ' : '') + t + '\n';
    else if (ra && !ra.endsWith('\n\n')) ra += '\n';
    dong = '';
    gach = false;
  };
  while (i < xml.length && ra.length < CHU_TOI_DA) {
    const a = xml.indexOf('<', i);
    if (a < 0) break;
    if (trongT && !boToi && a > i) dong += giaiMa(xml.slice(i, a));
    const b = xml.indexOf('>', a);
    if (b < 0) break;
    const the = xml.slice(a + 1, Math.min(b, a + 80));
    const tu = xml[b - 1] === '/';
    const ten = /^\/?[\w:]+/.exec(the)?.[0] ?? '';
    i = b + 1;
    if (ten === 'mc:Fallback') boToi += tu ? 0 : 1;
    else if (ten === '/mc:Fallback') boToi = Math.max(0, boToi - 1);
    if (boToi) continue;
    if (ten === 'w:t') trongT = !tu;
    else if (ten === '/w:t') trongT = false;
    else if (ten === 'w:tab') dong += ' ';
    else if (ten === 'w:noBreakHyphen') dong += '-';
    else if (ten === 'w:numPr' || (ten === 'w:pStyle' && /w:val="List(?:Bullet|Number|Paragraph)/.test(the))) gach = true;
    else if (ten === 'w:br' || ten === 'w:cr' || ten === '/w:p') xuong();
    else if (ten === 'w:txbxContent' && dong.trim()) xuong();
  }
  xuong();
  return ra.trim();
}

/** @param {string} base64 @returns {string} chữ trong CV */
export function docDocx(base64) {
  if (typeof base64 !== 'string' || base64.length < 8 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw HONG();
  if (base64.length * 0.75 > TEP_TOI_DA) throw new Loi('docx_lon', 'Tệp lớn hơn 8 MB. Chép chữ rồi dán vào ô trên.', 413);
  const b = Buffer.from(base64, 'base64');
  if (b.subarray(0, 4).toString('latin1') === '%PDF') throw new Loi('docx_pdf', 'Đây là tệp PDF. Mở ra, chép chữ rồi dán vào.');
  if (b.length > 4 && b.readUInt32BE(0) === 0xd0cf11e0) throw new Loi('docx_cu', 'Đây là tệp .doc đời cũ hoặc tệp có mật khẩu. Mở bằng Word, chọn Lưu thành .docx rồi thử lại.');
  if (b.length < 22 || b.readUInt16LE(0) !== 0x4b50) throw HONG();
  let xml;
  try {
    xml = layTrongZip(b, 'word/document.xml');
  } catch (e) {
    if (e instanceof Loi) throw e;
    throw HONG(); // đọc ra ngoài mép tệp
  }
  if (!xml) throw new Loi('docx_khac', 'Tệp này không phải văn bản Word. Chọn tệp .docx, hoặc chép chữ rồi dán vào.');
  const chu = xmlRaChu(xml.toString('utf8'));
  if (chu.length < 20) throw new Loi('docx_trong', 'Trong tệp không có chữ đọc được (có thể CV là ảnh). Gõ hoặc dán phần chữ vào.');
  return chu;
}
