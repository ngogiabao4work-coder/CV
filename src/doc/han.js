// Hạn nộp: xem từng ngày trong tin đang nói về chuyện gì (nộp hồ sơ, phỏng vấn, bắt đầu làm...), không dựa vào một cách viết cố định.
import { cat } from '../loi/chu.js';
import { hienNgay } from '../loi/ngay.js';
import { timNgay, chotNgay } from './ngay-tin.js';

// Chữ đứng giữa giới từ và ngày: "trước 17h thứ Sáu, ngày 15/1"
const DEM = '(?:\\s|[,(:"\'~.-]|ngay|het|vao|luc|khoang|tam|hom|thu (?:hai|ba|tu|nam|sau|bay|[2-7])(?!\\d)|t[2-7](?!\\d)|chu nhat|cn(?![a-z])|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:mon|tue|wed|thu|fri|sat|sun)(?![a-z])|the(?![a-z])|end of|eod|cob|midnight|noon|[ap]m(?![a-z])|\\d{1,2}\\s?(?:h|g|gio|:)\\s?\\d{0,2}|cuoi|sang|trua|chieu|toi(?![a-z])|dem)*$';
const GIOI = new RegExp(`(?<![a-z])(?:truoc|den|toi|het|cham nhat|muon nhat|tre nhat|khong qua|by|before|until|till?|no later than|latest|through)(?: la| is)?${DEM}`);
const TU = new RegExp(`(?<![a-z])(?:tu|from|since|starting|ke tu)${DEM}`);
const NOP = /(?<![a-z])(?:nop|ung tuyen|ho so|cvs?|dang k[yi]|appl(?:y|ies|ying|ications?|icants?)|resumes?|gui|submit|send|inbox|ib|dm|nhan tin|nhan (?:minh|em|chi|anh|tui|cho|hr|don)|e?-?mail|lien he|reach out|drop (?:us|me)|tuyen|hiring|recruit(?:ing|ment)?)(?![a-z])/g;
const HAN = /(?<![a-z])(?:han(?: (?:chot|cuoi|cung|nop|nhan|ung tuyen|dang k[yi]|apply|gui|dong|cho))*|het han|deadlines?|dl|ddl|closing date|clos(?:es?|ed|ing)|expir(?:y|es|ed|ation)|due(?: date)?|last (?:day|date)|final (?:day|date)|cut-?off|ngay cuoi(?: cung)?|thoi (?:han|gian) (?:nop|nhan|ung tuyen|dang k[yi])|valid|appl(?:y|ications?) period)(?![a-z])/g;
const DONG = /(?<![a-z])(?:(?:dong|chot|ngung|ngang|dung|ket thuc|khoa|het|stop|close|end)(?: [a-z]+){0,3}? (?:nhan|tuyen|don|form|link|cong|ho so|cv|so|danh sach|dang k[yi]|taking|accepting|applications?|recruiting|recruitment|hiring)|(?:don|form|link|cong|portal|applications?|dang k[yi]|ho so)(?: (?:se|will|is|are))? (?:dong|khoa|chot|clos(?:e|es|ed|ing)|ends?)|chot)(?![a-z])/g;
// Chuyện khác có ngày: đứng gần ngày hơn chữ "nộp" thì ngày đó không phải hạn nộp.
const KHAC = /(?<![a-z])(?:phong van|interviews?|bat dau|start(?:s|ing)?|onboard(?:ing)?|nhan viec|di lam|vao lam|lam (?:viec )?(?:tu|den|toi)|commenc\w*|ket qua|results?|phan hoi|tra loi|lien he lai|se lien he|get back|respond|reply|thong bao|dang (?:ngay|luc|tin)|ngay dang|posted|cap nhat|updated|thanh lap|founded|established|khai giang|khai truong|hop dong|contract|thu viec|probation|workshop|webinar|su kien|events?|ngay hoi|hoi thao|talkshow|career fair|bai (?:kiem tra|test|thi)|kiem tra|tests?|assessment|thuc tap (?:tu|den|toi|trong)|ky thuc tap|internship (?:period|from|runs?|starts?|duration|program\w*|is)|runs? from|lasts?|keo dai|ket thuc|nghi|holiday|khuyen mai|tot nghiep|graduat\w*|sinh nam|ngay sinh|giao hang|van phong moi|hop le tu|visa|bao hanh|chung chi|certificate)(?![a-z])/g;
const KHAC1 = new RegExp(KHAC.source);
const NOP1 = new RegExp(NOP.source);
const SAU_LA_HAN = /^[\s),.:"'-]{0,4}(?:la |chinh la |se |is |will be |nhe |nha |thi |(?:ben |team |tui )?(?:chi|anh|em|minh|tui|toi|chung toi|hr|we|we'll) )*(?:(?:the |our )?(?:last|final) (?:day|date)|(?:the )?deadline|closing|han(?: (?:chot|cuoi|nop|nhan|ung tuyen|dang k[yi]))+|ngay cuoi|het (?:han|nhan)|dong (?:don|form|link|cong|dang k[yi])|chot|ngung nhan|khoa (?:form|so))/;
const SAU_LA_KHAC = /^[\s),.:"'-]{0,5}(?:la |se |is |will be )*(?:phong van|interview|bat dau|start|onboard|di lam|khai giang|ket qua|ngay (?:phong van|bat dau|di lam)|dien ra|to chuc|the (?:start|interview))/;
const TOI_KHI_DU = /(?:den|toi|cho den|cho toi) khi (?:tuyen )?(?:du|tim duoc|co nguoi)|khi (?:tuyen )?du (?:so luong|nguoi|chi tieu)|tuyen lien tuc|nhan ho so lien tuc|until (?:the )?(?:position|vacancy|role|suitable|it|we|filled)[^.]{0,40}|rolling basis|open until/;
const NOI_TUYEN = /nop|ung tuyen|tuyen|ho so|nhan|apply|application|deadline|han|until|open|rolling/;
// Hạn nói bằng lời, không có ngày để tính
const HAN_NOI = /(?<![a-z])(?:(?:het|trong|cuoi|dau) (?:tuan|thang) (?:nay|sau|toi)|(?:thu (?:hai|ba|tu|nam|sau|bay|[2-7])|chu nhat|cn) (?:tuan )?(?:nay|sau|toi)|cuoi tuan|ngay mai|ngay kia|hom nay|trong vong \d{1,2} (?:ngay|tuan)|\d{1,2} (?:ngay|tuan) (?:nua|ke tu)|(?:this|next) (?:week|friday|monday|weekend|month)|within \d{1,2} (?:days|weeks)|tomorrow)(?![a-z])/;

const cuoiCung = (s, re) => {
  let i = -1;
  for (const m of s.matchAll(re)) i = m.index + m[0].length;
  return i;
};
/** "han" không dấu có thể là "hạn" mà cũng có thể là "Hàn Quốc", "hân hạnh". Soi lại chữ gốc. */
const hanCuoi = (g, chu, lech) => {
  let i = -1;
  for (const m of g.matchAll(HAN)) {
    const sau = g.slice(m.index + m[0].length);
    if (m[0].startsWith('han') && (!/^h[aạ]n$/i.test(chu.slice(lech + m.index, lech + m.index + 3)) || /tieng $/.test(g.slice(0, m.index)) || /^ (?:quoc|hanh)/.test(sau))) continue;
    if (m[0] === 'het han' && /^ (?:hop dong|visa|bao hanh)/.test(sau)) continue;
    i = m.index + m[0].length;
  }
  return i;
};
const NOI_KHOANG = /^\s*(?:\([^)]{0,20}\)\s*)?(?:-|~|den|toi|to|until|till|through|>|→)+\s*(?:het\s*)?(?:ngay\s*)?$/;

/** Gộp "từ 02/01 đến 16/01/2027" thành một khoảng, mượn năm cho nhau. */
function gomKhoang(ds, g) {
  const ra = [];
  for (const x of ds) {
    const t = ra.at(-1);
    if (t && !t.dau && NOI_KHOANG.test(g.slice(t.den, x.tu))) {
      const muon = x.y === null && t.y !== null && x.m !== null;
      ra[ra.length - 1] = { ...x, ...(muon ? { y: x.m < t.m ? t.y + 1 : t.y, nam: true } : {}), tu: t.tu, dau: t, tuChu: x.tu };
    } else ra.push(x);
  }
  return ra;
}

/** Ngày x trong câu c nói về chuyện gì: 'han' | 'khac' | 'la' (chưa hiểu). L là phần chữ đứng trước ngày. */
function vaiTro(c, x, truoc, ke, L, chuL, lech) {
  const R = c.gap.slice(x.den, x.den + 70);
  if (SAU_LA_HAN.test(R)) return 'han';
  const khac = cuoiCung(L, KHAC);
  const dong = cuoiCung(L, DONG);
  const han = Math.max(hanCuoi(L, chuL, lech), dong);
  const nop = cuoiCung(L, NOP);
  const gioi = Boolean(x.dau) || GIOI.test(L);
  const tuLuc = !x.dau && TU.test(L);
  if (han >= 0 && han > khac && (!tuLuc || dong >= 0)) return 'han';
  // "nhận tới 25/1, phỏng vấn từ 27/1": chuyện sau dấu phẩy đã có ngày riêng của nó
  if (SAU_LA_KHAC.test(R) && !(/^\s*[,.;(]/.test(R) && timNgay(R).length)) return 'khac';
  if (khac >= 0 && khac > nop) return 'khac';
  if (tuLuc) return 'khac'; // "nhận hồ sơ từ 05/01": ngày mở, không phải ngày đóng
  if (gioi && nop >= 0) return 'han';
  if (gioi && khac < 0) {
    const n = R.search(NOP1);
    const k = R.search(KHAC1);
    if (n >= 0 && (k < 0 || n < k)) return 'han';
    // Câu ngắn đứng cạnh câu nói cách nộp: "Gửi CV về a@b.com. Trước 15/1 nhé"
    const canh = (o) => o && Math.abs(o.dong - c.dong) <= 1 && NOP1.test(o.gap) && !KHAC1.test(o.gap);
    if (c.muc === 'cach_nop' || (c.gap.length < 70 && (canh(truoc) || canh(ke)))) return 'han';
  }
  return khac >= 0 ? 'khac' : 'la';
}

/**
 * @returns {{ngay, kieu: 'ro'|'suy_nam'|'toi_khi_du'|'khong_ghi', chu, goc}}
 * kieu 'khong_ghi' mà chu khác null: trong tin còn một ngày app chưa hiểu, người dùng phải tự xem.
 */
export function docHan(cau, neo, canhBao) {
  const thay = [];
  const la = [];
  let toiKhiDu = null;
  let noiMieng = null;
  for (let i = 0; i < cau.length; i++) {
    const c = cau[i];
    const g = c.gap;
    const du = TOI_KHI_DU.exec(g);
    if (du && !toiKhiDu && NOI_TUYEN.test(g)) toiKhiDu = { chu: c.chu.slice(du.index, du.index + du[0].length), goc: c.goc };
    const ds = gomKhoang(timNgay(g), g);
    if (!ds.length) {
      const m = !noiMieng && HAN_NOI.exec(g);
      if (m) {
        const lech = Math.max(0, m.index - 110);
        const L = g.slice(lech, m.index);
        const h = Math.max(hanCuoi(L, c.chu, lech), cuoiCung(L, DONG), GIOI.test(L) || /^(?:het|trong|cuoi)/.test(m[0]) ? cuoiCung(L, NOP) : -1);
        if (h >= 0 && h > cuoiCung(L, KHAC)) noiMieng = { chu: c.chu.slice(m.index, m.index + m[0].length), goc: c.goc };
      }
      continue;
    }
    let tu0 = 0;
    for (const [n, x] of ds.entries()) {
      // Phần đứng trước ngày này, không lấn sang ngày trước đó
      let lech = Math.max(tu0, x.tu - 120);
      let L = g.slice(lech, x.tu);
      let chuL = c.chu;
      const nhan = cau[i - 1];
      // Nhãn một dòng, ngày ở dòng dưới: "Hạn nộp" / "15/01/2027"
      if (n === 0 && x.tu < 14 && nhan && nhan.gap.length < 45 && c.dong - nhan.dong <= 1 && !timNgay(nhan.gap).length) {
        L = `${nhan.gap} ${L}`;
        chuL = `${nhan.chu} ${c.chu}`;
        lech = 0;
      }
      tu0 = x.den;
      const vai = vaiTro(c, x, cau[i - 1], cau[i + 1], L, chuL, lech);
      const ngay = chotNgay(x, neo);
      if (!ngay || vai === 'khac') continue;
      const m = { ngay, kieu: x.nam ? 'ro' : 'suy_nam', chu: c.chu.slice(x.tuChu ?? x.tu, x.den).trim(), goc: c.goc };
      if (vai === 'han') thay.push(m);
      else if (c.muc !== 'cong_ty' && c.muc !== 'quyen_loi' && ngay >= neo.homNay) la.push(m);
    }
  }
  const khac = [...new Map(thay.map((t) => [t.ngay, t])).values()];
  if (!khac.length) {
    if (toiKhiDu) return { ngay: null, kieu: 'toi_khi_du', ...toiKhiDu };
    const nghi = noiMieng ?? la[0];
    if (!nghi) return { ngay: null, kieu: 'khong_ghi', chu: null, goc: null };
    canhBao.push(noiMieng ? `Tin nói hạn là "${noiMieng.chu}", app không biết tính từ ngày nào. Bạn xem lại tin gốc.` : `Tin có nhắc ngày ${hienNgay(nghi.ngay)} mà app chưa chắc là hạn nộp. Bạn xem lại câu: "${cat(nghi.goc, 120)}"`);
    return { ngay: null, kieu: 'khong_ghi', chu: nghi.chu, goc: nghi.goc };
  }
  // Ghi rõ năm đáng tin hơn suy năm. Hai ngày khác nhau: lấy ngày sớm nhất chưa qua, và báo.
  const ro = khac.filter((t) => t.kieu === 'ro');
  const xet = (ro.length ? ro : khac).sort((a, b) => (a.ngay < b.ngay ? -1 : 1));
  const chon = xet.find((t) => t.ngay >= neo.homNay) ?? xet.at(-1);
  if (xet.length > 1) canhBao.push(`Tin ghi ${xet.length} hạn nộp khác nhau: ${xet.map((t) => hienNgay(t.ngay)).join(', ')}. App lấy ${hienNgay(chon.ngay)}, bạn xem lại tin gốc.`);
  return chon;
}
