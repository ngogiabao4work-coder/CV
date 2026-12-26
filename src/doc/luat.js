// Bộ đọc tin bằng luật: chạy trên máy, đồng bộ, không tốn gì. Không thấy trong tin thì để null, không đoán.
import { sach, cat, linkSach } from '../loi/chu.js';
import { ngayHopLe, hienNgay } from '../loi/ngay.js';
import { gap, tachCau } from './cau.js';
import { timTrongCau, kyNang, tenKyNang } from './ky-nang.js';
import { timNgay, chotNgay, timThang, chotThang } from './ngay-tin.js';
import { timVung } from './vung.js';
import { PHIEU_TRONG } from './phieu.js';

// ---------- Tiêu đề mục ----------
const MUC = [
  ['co_thi_tot', /^(?:(?:(?:se )?(?:la |co )?(?:mot )?(?:diem cong|loi the)|(?:se )?(?:duoc )?uu tien|nice[ -]to[ -]haves?|preferred(?: qualifications?| skills?)?|good to have|bonus(?: points)?|it would be a plus|plus points?|desirable)\b)/],
  ['yeu_cau', /^(?:yeu cau|requirements?|job requirements?|qualifications?|minimum qualifications?|basic qualifications?|tieu chi|tieu chuan|dieu kien|ky nang|skills?|must[ -]haves?|who you are|who are you|who we are looking for|what you(?:'ll)? (?:will )?(?:need|bring)|what we(?:'re| are)? look(?:ing)? for|who (?:are|do) we look(?:ing)? for|what we need|your profile|your qualifications?|your skills|about you|profile|candidate|ung vien|chan dung|ban (?:can|la|co)\b|chung toi (?:can|tim|mong)|doi tuong|trinh do|education|experience|kinh nghiem|kien thuc|who can apply|we are looking for|you (?:have|are|should)|ideal candidate|eligibility|mong doi|key competenc|competenc|job specification)/],
  ['quyen_loi', /^(?:quyen loi|phuc loi|che do|dai ngo|benefits?|perks|what we offer|we offer|what you(?:'ll)? (?:will )?(?:get|gain|receive|learn)|what(?:'s| is) in it for you|why\b|additional information|internship benefits|you will (?:get|gain|receive)|tai sao|ban (?:se )?(?:duoc|nhan|hoc)|our offer|reasons to|luong va|salary (?:and|&)|compensation|co hoi|working at|your benefits?|top 3)/],
  ['mo_ta', /^(?:mo ta|job description|description|responsibilit|key responsibilit|main responsibilit|main duties|duties|key duties|trach nhiem|nhiem vu|cong viec|noi dung cong viec|chi tiet cong viec|what you(?:'ll)? (?:will )?do|what will you do|your role|your tasks?|your (?:main )?responsibilit|about the (?:role|job|position)|the role|role overview|job (?:summary|purpose|overview|details?)|overview|main tasks?|key tasks?|tasks?\b|job scope|scope of work|vi tri tuyen dung|position)/],
  ['cach_nop', /^(?:cach (?:thuc )?(?:ung tuyen|nop|dang ky)|how to apply|ho so|hinh thuc (?:nop|ung)|ung tuyen|apply|application|thong tin (?:lien he|ung tuyen|nop)|lien he|contact|nop ho so|quy trinh (?:tuyen|ung)|recruitment process|selection process|gui (?:cv|ho so)|thoi gian nhan)/],
  ['cong_ty', /^(?:gioi thieu|ve chung toi|ve cong ty|about (?:us|the company|company|our)|company (?:description|overview|profile|info)|who we are|thong tin (?:cong ty|chung|doanh nghiep|khac)|our company|tong quan (?:ve )?cong ty|dia diem|location|noi lam viec|disclaimer|important notes?|equal opportunit|luu y chung|tu khoa|keywords?|viec lam (?:lien quan|tuong tu|khac)|similar jobs|related jobs)/],
];
const TU_MUC = new Set(('yeu cau cong viec ung vien ung cu mo ta va doi voi chi tiet quyen loi duoc huong phuc che do dai ngo cua ban ve chung toi co can la gi se nhan lam nhiem vu trach chinh cac ky nang chuyen mon mem khac tuyen dung nop ho so cach thuc cong ty gioi thieu thong tin lien he diem cong uu tien loi the tieu chi chuan dieu kien tro thanh trinh do kinh nghiem kien hoc van noi dung bang cap vi tri thuc tap sinh khi tham gia bat buoc toi thieu neu mot tai sao nen chon moi truong hinh thoi gian dia lam viec'
  + ' job description descriptions requirement requirements qualification qualifications and the a an of for to is are we you your our us what who how why will ll re be need bring looking look skills skill experience education preferred minimum basic key main responsibilities responsibility duties tasks task role roles position about summary overview benefits benefit perks offer offers company profile candidate ideal must have should nice good plus bonus apply application contact do get gain receive learn join in intern internship at with this us details detail general technical soft language specific core other others competencies knowledge scope work compensation package process purpose specification additional information disclaimer important notes note equal opportunity opportunities looking internship intern').split(' '));

// Nhãn thông tin của trang ("Kinh nghiệm: Không cần"): chỉ nói về chính nó, không mở ra mục mới.
const NHAN_LE = /^(?:kinh nghiem|trinh do|hoc van|bang cap|education|experience|dia diem|location|noi lam viec|position|vi tri tuyen dung|tu khoa|keywords?|thong tin chung|luong va|thoi gian nhan)\b/;

function laTieuDe(c) {
  const g = c.gap;
  const hai = g.indexOf(':');
  const dau = (hai > 0 && hai <= 70 ? g.slice(0, hai) : g).replace(/(?:\/s|\(s\))(?![a-z])/g, '');
  if (dau.length > 75) return null;
  for (const [ten, re] of MUC) {
    if (!re.test(dau)) continue;
    const tu = dau.match(/[a-z0-9]+/g) ?? [];
    const la = tu.filter((t) => TU_MUC.has(t) || /^\d+$/.test(t)).length;
    // Có dấu hai chấm thì dễ tính hơn; không có thì gần như mọi từ phải là từ của tiêu đề.
    const du = hai > 0 && hai <= 70 ? la >= tu.length * 0.6 : tu.length <= 9 && la >= tu.length - (tu.length > 4 ? 1 : 0) && !/[.,;]$/.test(dau);
    if (!du) continue;
    if (ten === 'yeu_cau' && /uu tien|preferred|nice|plus/.test(dau) && !/yeu cau/.test(dau)) return { ten: 'co_thi_tot', sau: hai > 0 ? hai + 1 : g.length };
    return { ten, sau: hai > 0 && hai <= 70 ? hai + 1 : g.length };
  }
  return null;
}

/** Gắn mỗi câu vào một mục. Câu "Yêu cầu: biết Excel" thì phần sau dấu hai chấm vẫn là nội dung. */
function chiaMuc(cau) {
  let muc = 'dau';
  const ra = [];
  for (const c of cau) {
    const t = laTieuDe(c);
    if (t) {
      const con = c.chu.slice(t.sau).trim();
      if (con.length >= 3 && NHAN_LE.test(c.gap)) {
        ra.push({ ...c, muc: t.ten, tieuDe: false });
        continue;
      }
      muc = t.ten;
      ra.push({ ...c, muc, tieuDe: true, con: con.length >= 3 });
      if (con.length >= 3) {
        const chu = con;
        ra.push({ dong: c.dong, chu, gap: gap(chu), goc: c.goc === c.chu ? chu : c.goc, muc, tieuDe: false, nhan: c.gap.slice(0, t.sau) });
      }
      continue;
    }
    ra.push({ ...c, muc, tieuDe: false });
  }
  return ra;
}

// ---------- Hạn nộp ----------
const DAU_HAN = /han (?:chot |cuoi |cuoi cung )?(?:nop|nhan|ung tuyen|dang ky|apply|gui)|han chot|han cuoi|het han|ngay het han|thoi han (?:nop|nhan|ung|dang)|deadline|closing date|close[sd]? on|closes?:|expir(?:y|es|ed|ation)|apply (?:by|before|until)|applications? (?:close|due|deadline|period)|last (?:day|date) (?:to|for)|thoi gian (?:nhan|nop) (?:ho so|cv|don)|(?:nhan|nop|gui) (?:ho so|cv|don)(?:[^.]|\.(?=\S)){0,60}?(?:den het|truoc|den ngay|toi ngay|den hết|het ngay)|(?:submit|send)(?:[^.]|\.(?=\S)){0,80}?\b(?:by|before|no later than)|valid (?:until|through|till)|ngay ket thuc nhan/g;
const DAU_HAN_YEU = /(?:truoc|den het|het|toi het|cham nhat|muon nhat)(?: ngay)?|before|no later than|until/g;
const NOP = /nop|ung tuyen|ho so|\bcv\b|dang ky|apply|application|resume|gui ve/;
const KHONG_PHAI_HAN = /phong van|interview|bat dau|start|onboard|nhan viec|di lam|ket qua|result|ngay dang|dang ngay|dang luc|posted|cap nhat|updated|thanh lap|khai giang|hop dong|thu viec|workshop|test/;
const TOI_KHI_DU = /(?:den|toi|cho den|cho toi) khi (?:tuyen )?(?:du|tim duoc)|khi (?:tuyen )?du (?:so luong|nguoi|chi tieu)|tuyen lien tuc|nhan ho so lien tuc|until (?:the )?(?:position|vacancy|role|suitable|it|we|filled)[^.]{0,40}|rolling basis|open until/;

function docHan(cau, neo, canhBao) {
  const thay = []; // {ngay, kieu, chu, goc}
  let toiKhiDu = null;
  const thu = (c, tu, manh) => {
    let doan = c.gap.slice(tu, tu + 140);
    const chan = doan.search(KHONG_PHAI_HAN);
    if (chan > 0) doan = doan.slice(0, chan);
    const ds = timNgay(doan);
    if (!ds.length || (!manh && ds[0].tu > 25) || ds[0].tu > 90) return false;
    let x = ds[0];
    const y = ds[1];
    // "từ 01/01 đến 15/01/2027": lấy ngày cuối, mượn năm cho nhau
    if (y && /^\s*(?:\([^)]{0,20}\)\s*)?(?:-|~|den|toi|to|until|till|through|>|→)+\s*(?:het\s*)?(?:ngay\s*)?$/.test(doan.slice(x.den, y.tu))) x = y;
    const ngay = chotNgay(x, neo);
    if (!ngay) return false;
    thay.push({ ngay, kieu: x.nam ? 'ro' : 'suy_nam', chu: c.chu.slice(tu + x.tu, tu + x.den).trim(), goc: c.goc });
    return true;
  };
  for (let i = 0; i < cau.length; i++) {
    const c = cau[i];
    const du = TOI_KHI_DU.exec(c.gap);
    if (du && !toiKhiDu && /nop|ung tuyen|tuyen|ho so|nhan|apply|application|deadline|han|until|open|rolling/.test(c.gap)) toiKhiDu = { chu: c.chu.slice(du.index, du.index + du[0].length), goc: c.goc };
    let duoc = false;
    for (const m of c.gap.matchAll(DAU_HAN)) {
      // "không có hạn nộp", "hết hạn hợp đồng"
      if (/^het han/.test(m[0]) && /hop dong|bao hanh|visa/.test(c.gap)) continue;
      const cum = /(?:den het|truoc|den ngay|toi ngay|by|before|than)$/.test(m[0]);
      if (thu(c, m.index + (cum ? m[0].length : 0), true)) {
        duoc = true;
        break;
      }
      // Trang việc làm hay để nhãn một dòng, ngày ở dòng sau.
      if (c.gap.length < 45 && m.index + m[0].length >= c.gap.length - 12) {
        const s = cau[i + 1];
        const ds = s ? timNgay(s.gap.slice(0, 60)) : [];
        if (ds.length && ds[0].tu < 14 && !KHONG_PHAI_HAN.test(s.gap.slice(0, ds[0].tu))) duoc = thu(s, 0, true);
        if (duoc) {
          const x = thay.at(-1);
          if (cauLienNhau(c, s)) x.goc = s.goc;
          break;
        }
      }
      // "31/12/2026 là hạn chót", "31/12/2026 (hạn nộp)"
      const truoc = timNgay(c.gap.slice(Math.max(0, m.index - 30), m.index));
      if (truoc.length && !KHONG_PHAI_HAN.test(c.gap.slice(0, m.index))) {
        duoc = thu({ ...c }, Math.max(0, m.index - 30) + truoc.at(-1).tu, true);
        if (duoc) break;
      }
    }
    if (duoc) continue;
    if (!NOP.test(c.gap) && c.muc !== 'cach_nop') continue;
    for (const m of c.gap.matchAll(DAU_HAN_YEU)) if (NOP.test(c.gap) && !KHONG_PHAI_HAN.test(c.gap.slice(Math.max(0, m.index - 25), m.index)) && thu(c, m.index + m[0].length, false)) break;
  }
  const khac = [...new Map(thay.map((t) => [t.ngay, t])).values()];
  if (!khac.length) return toiKhiDu ? { ngay: null, kieu: 'toi_khi_du', ...toiKhiDu } : { ngay: null, kieu: 'khong_ghi', chu: null, goc: null };
  // Ghi rõ năm đáng tin hơn suy năm. Hai ngày khác nhau: lấy ngày sớm nhất chưa qua, và báo.
  const ro = khac.filter((t) => t.kieu === 'ro');
  const xet = (ro.length ? ro : khac).sort((a, b) => (a.ngay < b.ngay ? -1 : 1));
  const chon = xet.find((t) => t.ngay >= neo.homNay) ?? xet.at(-1);
  if (xet.length > 1) canhBao.push(`Tin ghi ${xet.length} hạn nộp khác nhau: ${xet.map((t) => hienNgay(t.ngay)).join(', ')}. App lấy ${hienNgay(chon.ngay)}, bạn xem lại tin gốc.`);
  return chon;
}
const cauLienNhau = (a, b) => b.dong - a.dong <= 1;

// ---------- Thời gian ----------
const SO_CHU = { mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
const so = (s) => (s === undefined ? null : /^\d/.test(s) ? parseFloat(s.replace(',', '.')) : (SO_CHU[s] ?? null));
const SO = '(\\d{1,2}(?:[.,]5)?|mot|hai|ba|bon|sau|one|two|three|four|five|six|seven|eight|nine|ten|twelve)';
const NOI = '\\s{0,2}(?:-|~|den|toi|to|or|hoac|\\/|and|va)\\s{0,2}';
const RE_THANG = new RegExp(`(?<![\\d/.,a-z])${SO}(?:\\s?\\(\\d{1,2}\\))?(?:\\s{0,2}(?:thang|months?))?(?:${NOI}${SO})?(?:\\s?\\+)?[\\s-]{0,2}(?:thang|months?)\\b(?!\\s{0,2}(?:\\d|\\/\\s?\\d))`, 'g');
const RE_NGAY_TUAN = new RegExp(`(?<![\\d/.,a-z])${SO}(?:${NOI}${SO})?\\s?\\+?\\s{0,2}(?:full[ -]?|working |lam viec |work )?(?:ngay|days?|buoi|sessions?)(?: lam(?: viec)?| lien tuc| co dinh| full| tro len)?\\s{0,2}(?:\\/|\\/\\s?1|mot|moi|1|per|a|each|every|in a|trong|tren|trong 1|trong mot)?\\s{0,2}(?:tuan|weeks?|wk)\\b`, 'g');
// "tuần lên kho được 4 ngày", "mỗi tuần đi làm 3 buổi"
const RE_TUAN_NGAY = new RegExp(`\\btuan\\s(?!nay|sau|truoc|toi|dau)[a-z ]{0,24}?${SO}(?:${NOI}${SO})?\\s(ngay|buoi)\\b`, 'g');
const THU = { 'thu 2': 2, 'thu hai': 2, t2: 2, monday: 2, mon: 2, 'thu 3': 3, 'thu 6': 6, 'thu sau': 6, t6: 6, friday: 6, fri: 6, 'thu 7': 7, 'thu bay': 7, t7: 7, saturday: 7, sat: 7, 'thu 5': 5, thursday: 5, 'chu nhat': 8, cn: 8, sunday: 8 };
const RE_THU = /\b(thu 2|thu hai|t2|monday|mon|thu 3)\b\s{0,2}(?:-|~|den|toi|to|through|->|→)\s{0,2}(?:het\s)?(?:sang\s|trua\s|chieu\s)?(thu 5|thursday|thu 6|thu sau|t6|friday|fri|thu 7|thu bay|t7|saturday|sat|chu nhat|cn|sunday)\b/;
const KHONG_PHAI_KY = /kinh nghiem|experience|thu viec|probation|bao hiem|luong thang|thang luong|thang 13|review|danh gia|xet tang|moi \d|every \d|\/\s?lan|bao hanh|cam ket hoan|nam thanh lap|trong vong|within|gan nhat|recent|past|last \d|toeic|ielts|chung chi|certificate|co hieu luc|valid/;
const LA_KY = /thuc tap|intern|cam ket|commit|thoi gian|duration|period|hop dong|contract|toi thieu|it nhat|at least|minimum|lam viec|full[ -]?time|toan thoi gian|part|ky han|thoi han|available|availability|lien tuc|theo hoc|programme?|chuong trinh|tro len|di (?:lam )?duoc/;

function docThoiGian(cau, neo, tieuDe) {
  const r = { so_thang: null, ngay_tuan: null, toan_thoi_gian: null, bat_dau: null, chu: null };
  const goc = [];
  const ghi = (c, doan) => {
    if (!goc.some((x) => x.goc === c.goc)) goc.push({ goc: c.goc, chu: doan });
  };
  const tatCa = tieuDe ? [{ chu: tieuDe, gap: gap(tieuDe), goc: tieuDe, muc: 'tieu_de' }, ...cau] : cau;
  let full = null;
  let part = null;
  let theoThu = null;
  const diemThang = [];
  for (const c of tatCa) {
    const g = c.gap;
    if (c.muc !== 'cong_ty' || LA_KY.test(g)) {
      for (const m of g.matchAll(RE_THANG)) {
        const a = so(m[1]);
        const b = so(m[2]);
        if (!a || a > 24 || (b && b > 24)) continue;
        const quanh = g.slice(Math.max(0, m.index - 45), m.index + m[0].length + 30);
        if (KHONG_PHAI_KY.test(quanh)) continue;
        const truoc = g.slice(Math.max(0, m.index - 14), m.index);
        if (/(?:sau|after|moi|every|each)\s*$/.test(truoc)) continue; // "sau 3 tháng được xét..."
        const la = LA_KY.test(g) || c.muc === 'tieu_de' || (c.muc === 'yeu_cau' && g.length < 60);
        if (!la) continue;
        let diem = (/thuc tap|intern/.test(quanh) ? 3 : 0) + (/cam ket|commit|toi thieu|it nhat|at least|minimum|thoi gian|duration|period/.test(quanh) ? 3 : 0) + (c.muc === 'tieu_de' ? 2 : 0) + (c.muc === 'yeu_cau' ? 1 : 0) - (c.muc === 'quyen_loi' ? 3 : 0);
        diemThang.push({ diem, thang: b && b < a ? b : a, c, doan: m[0] });
      }
    }
    if (r.ngay_tuan === null && (c.muc !== 'cong_ty' || LA_KY.test(g))) {
      for (const m of [...g.matchAll(RE_NGAY_TUAN), ...g.matchAll(RE_TUAN_NGAY)]) {
        const a = so(m[1]);
        const b = so(m[2]);
        const quanh = g.slice(Math.max(0, m.index - 40), m.index + m[0].length + 25);
        if (/wfh|remote|tu xa|tai nha|nghi|off|leave|online|work from home|vang|at home/.test(quanh) && !/len van phong|onsite|on-site|tai van phong/.test(quanh)) continue;
        const buoi = /buoi|session/.test(m[0]);
        let n = b ? Math.min(a, b) : a;
        if (buoi) n = Math.ceil(n / 2);
        if (!n || n > 7) continue;
        r.ngay_tuan = Math.max(1, n);
        ghi(c, m[0]);
        break;
      }
    }
    if (!theoThu && (c.muc !== 'cong_ty' || LA_KY.test(g))) {
      const m = RE_THU.exec(g);
      if (m) theoThu = { c, n: THU[m[2]] - (THU[m[1]] ?? 2) + 1 };
    }
    // Lời hứa "có cơ hội lên nhân viên toàn thời gian" không phải lịch làm.
    const hua = !/^(?:loai cong viec|hinh thuc|loai hinh|tinh chat|job type|employment type|time type)/.test(g) && /co hoi|tro thanh|opportunit|convert|chinh thuc|ky hop dong|full[ -]?time (?:employee|position|offer|job|role|employment)|nhan vien toan thoi gian|experience/.test(g);
    if (!full && !hua && /full[ -]?time|toan thoi gian|toan (?:bo )?thoi gian|40 (?:hours|gio)/.test(g)) full = c;
    if (!part && !hua && /part[ -]?time|ban thoi gian/.test(g)) part = c;
  }
  if (diemThang.length) {
    const t = diemThang.sort((a, b) => b.diem - a.diem)[0];
    r.so_thang = t.thang;
    ghi(t.c, t.doan);
  }
  if (r.ngay_tuan === null && theoThu) {
    r.ngay_tuan = Math.min(6, theoThu.n);
    ghi(theoThu.c, '');
  }
  // "full-time hoặc tối thiểu 4 ngày/tuần": không buộc toàn thời gian
  if (full && !part) r.toan_thoi_gian = r.ngay_tuan !== null && r.ngay_tuan <= 4 ? null : true;
  else if (part && !full) r.toan_thoi_gian = false;
  if (full) ghi(full, '');
  if (part) ghi(part, '');

  // Ngày bắt đầu
  const DAU_BD = /(?:thoi gian |ngay )?bat dau(?: lam viec| thuc tap| di lam)?|start(?:ing|s)?\b|onboard(?:ing)?|ngay (?:nhan viec|di lam|lam viec du kien)|(?:di|nhan) (?:lam|viec)(?: (?:tu ngay|tu|ngay)|\s?:)|commenc(?:e|ing|ement)|available (?:from|to start)|ky (?:thuc tap )?(?:tu)|(?:internship|thuc tap) (?:period|from|tu)|thoi gian thuc tap/g;
  for (const c of tatCa) {
    if (r.bat_dau) break;
    for (const m of c.gap.matchAll(DAU_BD)) {
      if (/lam viec tu|bat dau lam viec luc/.test(m[0])) continue;
      const doan = c.gap.slice(m.index, m.index + 90);
      if (/han nop|deadline/.test(doan.slice(0, 40))) continue;
      const d = timNgay(doan)[0];
      const t = timThang(doan)[0];
      const xa = Math.min(d?.tu ?? 99, t?.tu ?? 99);
      // "trong kỳ thực tập, tới hết tháng 8/2027" là ngày kết thúc
      if (xa < 99 && /\b(?:until|till|through|end(?:s|ing)?|before|het|ket thuc|truoc|cho den|toi)\b/.test(doan.slice(m[0].length, xa))) continue;
      if (d && d.tu < 50 && d.d !== null) r.bat_dau = chotNgay(d, neo);
      else if (t && t.tu < 50) r.bat_dau = chotThang(t, neo);
      else if (/ngay lap tuc|di lam ngay|as soon as possible|asap|immediate/.test(doan)) r.bat_dau = 'som_nhat';
      if (r.bat_dau) {
        ghi(c, '');
        break;
      }
    }
    if (!r.bat_dau && /co the di lam ngay|di lam ngay|nhan viec ngay|start immediately|immediate start|available immediately/.test(c.gap) && c.gap.length < 200) {
      r.bat_dau = 'som_nhat';
      ghi(c, '');
    }
  }
  r.chu = goc.length ? cat(goc.map((x) => x.goc).join(' · '), 240) : null;
  return { ...r, goc: goc[0]?.goc ?? null };
}

// ---------- Sinh viên hay đã tốt nghiệp ----------
const LA_SV = /sinh vien|dang (?:theo )?hoc|nam (?:3|4|ba|tu|cuoi)\b|student|undergraduate|final[ -]year|(?:third|fourth|3rd|4th|last|senior)[ -](?:and |or |\/|- ?)?(?:\w+ )?year|penultimate|currently (?:enrolled|pursuing|studying)|enrol|pursuing|sap tot nghiep|chuan bi tot nghiep|giay gioi thieu/;
const LA_TN = /moi (?:ra truong|tot nghiep)|vua (?:moi )?(?:ra truong|tot nghiep)|da tot nghiep|fresh[ -]?(?:graduates?|er)|(?:recent|new|newly)[ -]?graduat|\bgraduates?\b(?! school)|sinh vien (?:da |moi )?tot nghiep|just graduated|tot nghiep (?:dai hoc|cao dang|dh|cd|cac)|completed (?:their |your |the |all )?(?:academic|university|coursework|degree)|hoan thanh (?:chuong trinh|khoa hoc|het mon|cac mon)/;
const CHI_TN = /(?:chi nhan|chi tuyen|only)[^.]{0,40}(?:tot nghiep|graduat)|must have (?:already )?(?:completed (?:their |your |the )?academic|graduated)|da tot nghiep|have (?:already )?graduated|completed (?:their |your )?academic (?:program|curriculum)/;
const BUOC_SV = /(?:must|required to|need to) (?:be|remain|stay)[^.]{0,40}(?:student|enrolled)|confirmation of enrol|giay xac nhan sinh vien|enrol(?:led|ment)[^.]{0,40}(?:throughout|during|entire)|con la sinh vien|still (?:be )?(?:a )?(?:student|enrolled)/;

// Nhãn phân loại của trang việc làm: "Cấp bậc: Sinh viên/ Thực tập sinh", "Ngành nghề: ..., Mới tốt nghiệp / Thực tập"
const NHAN_TRANG = /^(?:cap bac|nganh nghe|hinh thuc|loai cong viec|hoc van|bang cap|linh vuc|chuyen mon|tinh chat)[^:]{0,20}:/;

function docSinhVien(cau, laThucTap) {
  let sv = null;
  let tn = null;
  let chiTn = null;
  let buoc = null;
  for (const c of cau) {
    if (c.muc === 'cong_ty' || c.muc === 'quyen_loi' || (c.tieuDe && !c.con) || NHAN_TRANG.test(c.gap)) continue;
    const g = c.gap;
    if (c.muc === 'mo_ta' && !/yeu cau|ung vien|danh cho|student/.test(g)) continue;
    if (!sv && LA_SV.test(g) && !/ho tro sinh vien/.test(g)) sv = c;
    if (!tn && LA_TN.test(g)) tn = c;
    if (!chiTn && CHI_TN.test(g)) chiTn = c;
    if (!buoc && BUOC_SV.test(g)) buoc = c;
  }
  if (buoc) return { con_sv: true, chu: cat(buoc.goc, 200), goc: buoc.goc };
  if (chiTn && !(sv && (sv === chiTn || LA_SV.test(chiTn.gap)))) return { con_sv: false, chu: cat(chiTn.goc, 200), goc: chiTn.goc };
  if (sv && tn) return { con_sv: null, chu: cat(sv.goc, 200), goc: sv.goc }; // nhận cả hai
  if (sv) return { con_sv: true, chu: cat(sv.goc, 200), goc: sv.goc };
  if (tn && laThucTap === false && /tot nghiep (?:dai hoc|cao dang|dh|cd|trung cap)|graduated/.test(tn.gap)) return { con_sv: false, chu: cat(tn.goc, 200), goc: tn.goc };
  if (tn) return { con_sv: null, chu: cat(tn.goc, 200), goc: tn.goc };
  return { con_sv: null, chu: null, goc: null };
}

// ---------- Trợ cấp ----------
const TIEN = /\d[\d.,]{0,12}\s?(?:-|~|den|to)?\s?[\d.,]{0,12}\s?(?:trieu|tr\b|vnd|vnđ|d\b|dong|k\b|usd|million|mil\b|m vnd)|\$\s?\d/;
function docTroCap(cau, tieuDe) {
  const td = gap(tieuDe);
  let tot = /\bco (?:luong|tro cap|phu cap)\b/.test(td) ? { diem: 3, c: { chu: tieuDe, goc: tieuDe } } : null;
  for (const c of cau) {
    const g = c.gap;
    if (/^(?:muc )?(?:luong|salary)[^:]{0,20}:\s*(?:thoa thuan|thuong luong|canh tranh|negotiable|competitive|deal)\W*$/.test(g)) continue; // chưa nói gì
    if (/unpaid|khong (?:co )?(?:luong|tro cap|phu cap)/.test(g) && !/nghi|leave/.test(g)) return { chu: cat(c.chu, 200), goc: c.goc };
    const cue = /tro cap|phu cap|luong|allowance|salary|stipend|thu nhap|ho tro|wage|paid internship|remuneration|unpaid|khong luong/.exec(g);
    if (!cue || /chat luong|so luong|doi luong|khoi luong|trong luong|san luong|du luong|luong hang|luong cong viec|nang luong/.test(g) && !/tro cap|phu cap|muc luong|luong:|allowance|salary/.test(g)) continue;
    const tien = TIEN.test(g);
    let diem = (tien ? 5 : 0) + (/tro cap|phu cap (?:thuc tap|hang)|allowance|stipend|luong thuc tap|muc luong|co luong|salary|thu nhap/.test(g) ? 3 : 0) + (c.muc === 'quyen_loi' || c.muc === 'dau' ? 1 : 0) + (/canh tranh|thoa thuan|competitive|negotiable|unpaid|khong luong/.test(g) ? 1 : 0);
    if (!tien && /^(?:ho tro|luong)/.test(cue[0]) && !/muc luong|luong:|khong luong|co luong|luong thuc tap/.test(g)) diem = 0;
    if (c.muc === 'mo_ta' && !tien) diem = 0;
    if (diem >= 3 && (!tot || diem > tot.diem)) tot = { diem, c };
  }
  return tot ? { chu: cat(tot.c.chu, 200), goc: tot.c.goc } : { chu: null, goc: null };
}

// ---------- Cách nộp ----------
const EMAIL = /[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9][a-z0-9.-]{0,100}\.[a-z]{2,12}/gi;
const EMAIL_CHE = /([a-z0-9][a-z0-9._-]{0,63})\s?[[(]\s?(?:at|a cong)\s?[\])]\s?([a-z0-9-]{1,60}(?:\s?(?:\.|[[(]\s?dot\s?[\])])\s?[a-z0-9-]{1,30}){1,4})/i;
const LINK = /https?:\/\/[^\s<>"'“”)\]]{4,500}|(?<![@\w.])(?:bit\.ly|forms\.gle|tinyurl\.com|docs\.google\.com|s\.id)\/[^\s<>"'“”)\]]{2,300}/gi;
const LINK_NOP = /forms\.gle|docs\.google\.com\/forms|bit\.ly|tinyurl|careers?|recruit|tuyen-?dung|apply|jobs?\.|smartrecruiters|greenhouse|lever\.co|workday/i;

// Email/link để hỗ trợ người khuyết tật, báo lừa đảo, xác minh tin... không phải chỗ nộp
const KHONG_PHAI_NOP = /accommodation|disabilit|special assistance|verify|authentic|fraud|scam|lua dao|gia mao|khieu nai|complain|privacy|bao mat|quyen rieng tu|xac minh|unsubscribe/;

function docCachNop(cau) {
  const mail = [];
  const link = [];
  let tieuDeThu = null;
  let gocNop = null;
  for (let i = 0; i < cau.length; i++) {
    const c = cau[i];
    const cue = /nop|ung tuyen|gui (?:cv|ho so|ve)|apply|send|submit|resume|\bcv\b|ho so|dang ky|email|\blink\b|lien he|contact/.test(c.gap);
    const ds = c.chu.match(EMAIL) ?? [];
    if (!ds.length) {
      const m = EMAIL_CHE.exec(c.chu.slice(0, 1500));
      if (m) ds.push(`${m[1]}@${m[2].replace(/\s/g, '').replace(/[[(]dot[\])]/gi, '.')}`);
    }
    for (const e0 of ds.slice(0, 20)) {
      const e = e0.replace(/[.-]+$/, '');
      const diem = (cue ? 2 : 0) + (c.muc === 'cach_nop' ? 2 : 0) + (/hr|recruit|career|tuyendung|talent|job|nhansu|intern|cv/i.test(e) ? 2 : 0) - (/privacy|support|info@|sales|cskh|noreply|no-reply/i.test(e) ? 2 : 0) - (KHONG_PHAI_NOP.test(c.gap) ? 7 : 0);
      if (!mail.some((x) => x.e.toLowerCase() === e.toLowerCase())) mail.push({ e, diem, c });
    }
    for (const u0 of (c.chu.match(LINK) ?? []).slice(0, 20)) {
      const u = linkSach((/^https?:/i.test(u0) ? u0 : 'https://' + u0).replace(/[.,;:!?]+$/, ''));
      if (!u || /facebook\.com|fb\.com|zalo\.me|youtube|linkedin\.com\/company|instagram|tiktok/i.test(u)) continue;
      if (!LINK_NOP.test(u) && /^https?:\/\/[^/]+\/?$/.test(u)) continue; // trang chủ công ty, không phải chỗ nộp
      const diem = (LINK_NOP.test(u) ? 2 : 0) + (cue ? 2 : 0) + (c.muc === 'cach_nop' ? 1 : 0) - (KHONG_PHAI_NOP.test(c.gap) ? 5 : 0);
      if (diem >= 2) link.push({ u, diem, c });
    }
    if (!tieuDeThu) {
      const m = /(?:tieu de(?: (?:email|mail|thu|e-mail|ghi|cua email|cv))*|subject(?: line)?|(?:email|mail) (?:title|subject)|theo (?:cu phap|mau|dinh dang|format)|cu phap|voi tieu de|title(?: of (?:the )?email)?|dat ten (?:file|cv)[^:]{0,20}|name your (?:cv|file|resume))\s{0,2}(?:ghi ro|theo mau|theo cu phap|nhu sau|la|is|as|with|format)?\s{0,2}([:"'[(<]|\s-\s)/.exec(c.gap);
      if (m && (cue || /tieu de|subject|cu phap|name your/.test(m[0]))) {
        const mo = m.index + m[0].length - m[1].trim().length;
        const s = c.chu.slice(m.index + m[0].length - (/["'[(<]/.test(m[1]) ? 1 : 0)).trim();
        tieuDeThu = tachTieuDe(s) ?? (mo && s.length < 4 && cau[i + 1] && cau[i + 1].chu.length < 120 ? tachTieuDe(cau[i + 1].chu) : null);
        if (tieuDeThu) gocNop ??= c.goc;
      }
    }
  }
  const e = mail.sort((a, b) => b.diem - a.diem)[0];
  const l = link.sort((a, b) => b.diem - a.diem)[0];
  const goc = e?.c.goc ?? l?.c.goc ?? gocNop ?? null;
  return { email: e && e.diem >= 0 ? e.e : null, link: l?.u ?? null, tieu_de_thu: tieuDeThu, chu: goc ? cat(goc, 240) : null, goc };
}

function tachTieuDe(s) {
  s = s.replace(/^[:\s-]+/, '');
  const q = /^["“”'‘]([^"“”]{3,140})["“”'’]/.exec(s);
  if (q) return q[1].trim();
  let t = s.slice(0, 160);
  // "[Họ tên] - [Vị trí]": dừng ở chỗ hết mẫu
  t = t.split(/(?<=[\])>])\s{0,2}(?:trước|truoc|before|by|đến|to|gửi|về|và|and)\b|(?<=\S)\s{1,2}(?:trước ngày|before|gửi về|về email|đến email|to email|qua email|to the email)\b|\s{1,2}(?=[\w.]{1,40}@)|\.\s|\.$|;/i)[0].trim();
  t = t.replace(/["”“]+$/g, '').trim();
  return t.length >= 5 && t.length <= 140 && /[\p{L}]{2}/u.test(t) ? t : null;
}

// ---------- Tên, vị trí, nơi làm ----------
const LA_TT = /thuc tap|\bintern(?:s|ship|ships)?\b|\btts\b/;
const LA_NV = /nhan vien|chuyen vien|truong (?:phong|nhom|bo phan)|giam doc|quan ly|manager|executive|officer|specialist|supervisor|engineer|leader|\blead\b|coordinator|director|ky su|nhan su kho|ke toan vien|assistant|tro ly|staff/;
const KHONG_TT = /(?:khong|chua|not|no)\b[^.\n]{0,40}(?:thuc tap|intern)[a-z ]{0,10}/g;
const LA_CHUC = /^(?:nhan vien|chuyen vien|ky su|truong (?:phong|nhom)|quan ly|giam doc|tro ly|cong tac vien|ke toan|thu kho|dieu phoi|(?:senior|junior|assistant) )/;
const TEN_TRONG_CAU = /(?:Công ty|CÔNG TY|Cty|CTY|Tập đoàn|TẬP ĐOÀN|Tổng công ty)(?:\s(?:TNHH|MTV|CP|cổ phần|&|(?:phẩm|vận|mại|tải|tư|dựng|nghệ|vụ|tế|nghiệp|khẩu|và|sản|doanh|dịch|cụ|liệu|bì|sứ|gỗ)(?=\s\p{Lu})|[\p{Lu}\d][\p{L}\d&.'-]{0,24})){1,10}/u;
/** "TUYỂN DỤNG: Thực tập sinh X" -> "Thực tập sinh X" */
function gonViTri(s) {
  const m = /^(?:\[[^\]]{1,40}\]\s{0,2})?(?:(?:can |thong bao )?tuyen(?: dung| gap)?|vi tri(?: tuyen dung| ung tuyen| tuyen)?|position|we are hiring|hiring|urgent(?:ly)?(?: hiring)?)\s{0,2}[:|-]?\s{0,2}(?:\d{1,2}\s)?(?=\S)/.exec(gap(s));
  const con = m ? s.slice(m[0].length).trim() : s;
  return con.length >= 5 ? con : s;
}
const PHAP_NHAN = /^(?:cong ty|cty|tap doan|tong cong ty|company|cong ty co phan|cong ty tnhh)\b/;

function docDauTin(cau, meta) {
  const ra = { cong_ty: null, vi_tri: null, goc_cong_ty: null, goc_vi_tri: null };
  const nguon = [];
  if (meta.tieu_de) nguon.push({ chu: meta.tieu_de, gap: gap(meta.tieu_de), goc: null });
  nguon.push(...cau.slice(0, 25));
  // Kiểu YBox: "[HCM] Công Ty X Tuyển Dụng Thực Tập Sinh Y Full-time 2026"
  for (const c of nguon.slice(0, 4)) {
    const m = /^(?:\[[^\]]{1,40}\]\s{0,2})?(.{3,120}?)\s(?:tuyen dung|tuyen|is (?:hiring|looking for)|recruit(?:s|ing)?|hiring)\s(.{3,140})$/.exec(c.gap);
    if (!m) continue;
    const bat = c.gap.indexOf(m[1], c.gap.startsWith('[') ? c.gap.indexOf(']') : 0);
    const batViTri = c.gap.length - m[2].length;
    if (/cong ty|tap doan|group|corp|company|ngan hang|he thong|chuoi|thuong hieu|vietnam|viet nam/.test(m[1]) || LA_TT.test(m[2])) {
      const ten = c.chu.slice(bat, bat + m[1].length).trim();
      if (!/^(?:thong bao|tin|vi tri|can|we are)$/i.test(gap(ten))) {
        ra.cong_ty = ten;
        ra.goc_cong_ty = c.goc;
      }
      ra.vi_tri = c.chu.slice(batViTri).trim();
      ra.goc_vi_tri = c.goc;
      break;
    }
  }
  // "[HCM] TÊN CÔNG TY - WE ARE HIRING!"
  const h = !ra.cong_ty && cau[0] && /^(?:\[[^\]]{1,40}\]\s{0,2})?([^:|]{3,80}?)\s{0,2}[-|:]\s{0,2}(?:we are hiring|we're hiring|now hiring|hiring|tuyen dung)\b/.exec(cau[0].gap);
  if (h && !LA_TT.test(h[1])) {
    const bat = cau[0].gap.indexOf(h[1], cau[0].gap.startsWith('[') ? cau[0].gap.indexOf(']') : 0);
    Object.assign(ra, { cong_ty: cau[0].chu.slice(bat, bat + h[1].length).trim(), goc_cong_ty: cau[0].goc });
  }
  for (const c of cau.slice(0, 60)) {
    if (!ra.vi_tri || !ra.goc_vi_tri) {
      const m = /^(?:vi tri(?: tuyen dung| ung tuyen| cong viec)?|position|job title|title|chuc danh)\s{0,2}:\s{0,2}(.{3,120})$/.exec(c.gap);
      if (m) {
        ra.vi_tri = c.chu.slice(c.chu.length - m[1].length).trim();
        ra.goc_vi_tri = c.goc;
      }
    }
    if (!ra.cong_ty) {
      const m = /^(?:ten cong ty|cong ty|company(?: name)?|employer|don vi tuyen dung|nha tuyen dung)\s{0,2}:\s{0,2}(.{2,120})$/.exec(c.gap);
      if (m) {
        ra.cong_ty = c.chu.slice(c.chu.length - m[1].length).trim();
        ra.goc_cong_ty = c.goc;
      }
    }
  }
  // Dòng đầu là tên công ty, dòng kế là vị trí
  const laViTri = (x) => x && x.gap.length < 110 && (LA_TT.test(x.gap) || LA_CHUC.test(gap(gonViTri(x.chu)))) && !NHAN_TRANG.test(x.gap) && !/kinh nghiem|khong|yeu cau|[.!?]$/.test(x.gap);
  const [d0, d1, d2] = cau;
  if (!ra.cong_ty && d0 && !meta.tieu_de && d0.gap.length <= 80 && !d0.tieuDe && !LA_TT.test(d0.gap) && !LA_CHUC.test(d0.gap) && !/[:!?@]|\b(?:tuyen|hiring|chao|hello|hi|can|tim|minh|ban)\b/.test(d0.gap) && (laViTri(d1) || laViTri(d2))) Object.assign(ra, { cong_ty: d0.chu, goc_cong_ty: d0.goc });
  if (!ra.cong_ty) {
    const c = cau.slice(0, 15).find((x) => PHAP_NHAN.test(x.gap) && x.gap.length < 110 && !/ (?:dang|can|tuyen|chung toi|is|are|la) /.test(x.gap));
    if (c) Object.assign(ra, { cong_ty: c.chu.replace(/[.,:]$/, ''), goc_cong_ty: c.goc });
  }
  if (!ra.cong_ty) for (const x of cau.slice(0, 12)) {
    const m = TEN_TRONG_CAU.exec(x.chu.slice(0, 600));
    if (!m) continue;
    Object.assign(ra, { cong_ty: m[0].replace(/[.,-]+$/, ''), goc_cong_ty: x.goc });
    break;
  }
  if (!ra.vi_tri) {
    const c = cau.slice(0, 15).find(laViTri);
    if (c) Object.assign(ra, { vi_tri: c.chu, goc_vi_tri: c.goc });
    else for (const x of cau.slice(0, 12)) {
      const m = /(?:thuc tap sinh|\btts\b|thuc tap)\s[^,.;:()!?\n]{3,60}/.exec(x.gap);
      if (!m || /khong (?:nhan|tinh|tuyen)/.test(x.gap)) continue;
      Object.assign(ra, { vi_tri: x.chu.slice(m.index, m.index + m[0].length).trim(), goc_vi_tri: x.goc });
      break;
    }
  }
  if (ra.vi_tri) ra.vi_tri = gonViTri(ra.vi_tri);
  return ra;
}

function docNoiLam(cau, meta) {
  const metaVung = timVung(meta.noi_lam ?? '');
  const cue = /^(?:dia diem(?: lam viec)?|noi lam viec|dia chi(?: lam viec)?|work(?:ing)? (?:location|place)|workplace|location|office|khu vuc|noi lam|van phong|address|lam viec tai|place of work|job location)\b/;
  const hop = [];
  for (let i = 0; i < cau.length; i++) {
    const c = cau[i];
    const m = cue.exec(c.gap) ?? /(?:dia diem lam viec|noi lam viec|work location|lam viec tai|based in|located in|working location)/.exec(c.gap);
    if (!m) continue;
    if (/tru so|head office|headquarter/.test(c.gap)) continue;
    const sau = c.gap.slice(m.index + m[0].length);
    if (sau.replace(/[^a-z0-9]/g, '').length >= 2) {
      const v = timVung(c.chu.slice(m.index + m[0].length));
      if (v.length) hop.push({ c, v });
    } else for (const s of cau.slice(i + 1, i + 4)) {
      const v = timVung(s.chu);
      if (v.length) hop.push({ c: s, v });
      else break;
    }
  }
  if (metaVung.length) {
    // Nguồn đã cho nơi làm. Tin ghi quận/huyện cụ thể hơn thì dùng để chỉnh "TP.HCM" mới sáp nhập.
    const chiTiet = hop.find((h) => h.v.length === 1 && metaVung.length === 1 && metaVung[0] === 'hcm' && ['binh_duong', 'ba_ria_vung_tau'].includes(h.v[0]));
    return { chu: chiTiet ? cat(chiTiet.c.chu, 160) : sach(meta.noi_lam), vung: chiTiet ? chiTiet.v : metaVung, goc: (chiTiet ?? hop[0])?.c.goc ?? null };
  }
  if (hop.length) return { chu: cat(hop[0].c.chu.replace(/^[^:]{3,30}:\s*/, ''), 160), vung: [...new Set(hop.flatMap((h) => h.v))], goc: hop[0].c.goc };
  if (meta.noi_lam && sach(meta.noi_lam)) return { chu: sach(meta.noi_lam), vung: [], goc: null };
  const dau = [...(meta.tieu_de ? [{ chu: meta.tieu_de, goc: null, muc: 'dau' }] : []), ...cau.filter((c, i) => i < 12 || (c.muc !== 'cong_ty' && c.muc !== 'quyen_loi'))];
  for (const c of dau) {
    if (/tru so|head office/.test(c.gap ?? '')) continue;
    const v = timVung(c.chu);
    if (v.length && v.length <= 3) return { chu: cat(c.chu, 160), vung: v, goc: c.goc };
  }
  return { chu: null, vung: [], goc: null };
}

// ---------- Yêu cầu ----------
const COT = /uu tien|loi the|diem cong|la mot diem cong|\bplus\b|preferred|preferabl|preferen|advantage|nice to have|good to have|khong bat buoc|not (?:required|mandatory|compulsory)|bonus|is an asset|desirable|cang tot|se duoc (?:uu tien|danh gia)/g;
const COT_TRUOC = /^(?:uu tien|preferred|preferabl|preferen|nice to have|good to have|bonus|khong bat buoc|desirable|diem cong|loi the)/;
const BO_QUA = /khong (?:can|yeu cau|doi hoi)|(?:no|without) (?:prior )?(?:experience|knowledge)|se duoc (?:dao tao|huong dan)|duoc (?:dao tao|huong dan|hoc)|will be trained|training (?:will be )?provided/;
const DOI = /yeu cau|thanh thao|su dung (?:tot|thanh thao|duoc|co ban)|co kha nang|kha nang|ky nang|biet |hieu biet|co kien thuc|proficien|knowledge|skills?\b|ability|able to|familiar|experience|required|must|fluent|good (?:at|command|in)|strong|giao tiep|tot nghiep|sinh vien|excellent|competent|can than|bat buoc|can (?:ban|nguoi|co|biet)\b/;
const CHUYEN_NGANH = /nganh|major|degree|student|bachelor|sinh vien|tot nghiep|graduate|field of|studying|undergraduate|specializ|faculty|khoa /;
const NHAN_THONG_TIN = /^(?:dia diem|noi lam|thoi gian|luong|muc luong|so luong|hinh thuc|han nop|han chot|deadline|location|salary|working (?:time|hours?)|email|lien he|website|cap bac|nganh nghe|gioi tinh|do tuoi|loai hinh|job type|level|quantity|department|phong ban|report(?:s|ing)? to|duration|ngay dang|kinh nghiem|so nam kinh nghiem|years? of experience|tu khoa|gio lam)\b[^:]{0,30}:/;
const DIEU_KIEN = /sinh vien|student|tot nghiep|graduat|nganh|major|degree|bachelor|gpa|ngay\/tuan|days?\/? ?(?:per|a)? ?week|thang|months?|full[ -]?time|toan thoi gian|part[ -]?time|do tuoi|gioi tinh|nam \/ nu|cam ket|commit|internship|thuc tap|available|enrolled|cong dan|citizen|chuyen can|di lam|tuoi/;
const VE = /[,;()]|\bva\b|\band\b|\bbut\b|\bnhung\b/g;
const DONG_TU = /(?:biet|co kinh nghiem|kinh nghiem|co kien thuc|kien thuc|co the|co chung chi|su dung|thanh thao|hieu biet|hieu|co ky nang|knowledge|experience|familiar\w*|proficien\w*|understanding|good|fluen\w*|ability|exposure|skills?|certificat\w*|having)\b/g;

/** Những đoạn trong câu chỉ là "có thì tốt". Trả về [[tu, den]]. */
function vungCot(g) {
  const ra = [];
  for (const m of g.matchAll(COT)) {
    if (COT_TRUOC.test(m[0]) && !/^\s*(?:$|[.)\]])/.test(g.slice(m.index + m[0].length)) && !/(?:la |a |an |highly |strongly |is |are |se duoc )$/.test(g.slice(Math.max(0, m.index - 9), m.index))) {
      ra.push([m.index, g.length]);
      continue;
    }
    // "..., biết SAP là lợi thế": lùi về động từ gần nhất đứng sau dấu phẩy hoặc đầu câu
    const truoc = g.slice(0, m.index);
    let bat = -1;
    for (const d of truoc.matchAll(DONG_TU)) if (/(?:^|[,;(.]|\bva|\band|\bbut|\bnhung)\s*(?:co |a |an |basic |any |prior |previous )?$/.test(truoc.slice(0, d.index))) bat = d.index;
    if (bat < 0) {
      const mo = truoc.lastIndexOf('(');
      bat = Math.max(0, truoc.lastIndexOf(';'), truoc.lastIndexOf('. '), mo >= 0 && !truoc.includes(')', mo) ? mo : 0);
    }
    ra.push([bat, m.index + m[0].length]);
  }
  return ra;
}

function docYeuCau(cau) {
  const coMuc = cau.some((c) => c.muc === 'yeu_cau' && !c.tieuDe);
  const theoKn = new Map();
  const cauRieng = [];
  let nhomHoac = 0;
  for (const c of cau) {
    if (c.tieuDe || c.gap.length < 3) continue;
    const g = c.gap;
    const trongMuc = c.muc === 'yeu_cau' || c.muc === 'co_thi_tot';
    if (!trongMuc) {
      if (c.muc === 'quyen_loi' || c.muc === 'cong_ty' || c.muc === 'cach_nop') continue;
      if (coMuc ? !/yeu cau (?:ung vien|phai|biet|thanh)|bat buoc|(?:is|are) (?:required|a must)|must have/.test(g) : !DOI.test(g)) continue;
      if (coMuc && c.muc === 'dau') continue;
    }
    if (NHAN_THONG_TIN.test(g)) continue;
    const kn = timTrongCau(c.chu, g);
    const cot = vungCot(g);
    const bo = BO_QUA.exec(g);
    const nganh = CHUYEN_NGANH.test(g);
    const giu = [];
    for (const k of kn) {
      const dm = kyNang(k.id);
      if (k.id === 'tieng_viet') continue;
      // "Sinh viên ngành Logistics, Chuỗi cung ứng" là chuyên ngành, không phải kỹ năng đòi thêm.
      if (nganh && dm.nhom === 'cung' && !/kien thuc|hieu biet|knowledge|understanding|experience|kinh nghiem|biet ve/.test(g.slice(0, k.tu))) continue;
      if (bo && k.tu > bo.index && k.tu - bo.index < 90) {
        const giua = g.slice(bo.index + bo[0].length, k.tu);
        if (!/[,;.]/.test(giua) || /^khong/.test(bo[0]) === false) continue;
      }
      const tot = c.muc === 'co_thi_tot' ? !/bat buoc|must|required/.test(g) : cot.some(([a, b]) => k.tu >= a && k.tu < b);
      giu.push({ ...k, tot });
    }
    // "MS Office (Excel, PowerPoint)": đã nêu tên từng thứ thì không đếm thêm mục chung
    if (giu.some((k) => k.id === 'excel' || k.id === 'powerpoint')) for (let i = giu.length; i--; ) if (giu[i].id === 'van_phong') giu.splice(i, 1);
    // "SAP hoặc Oracle", "tiếng Anh/tiếng Trung": có một là đủ
    for (let i = 0; i + 1 < giu.length; i++) {
      const giua = g.slice(giu[i].den, giu[i + 1].tu);
      const nh = kyNang(giu[i].id).nhom;
      if (/^\s*(?:\/|hoac|or|hay|and\/or|va\/hoac)\s*(?:bang |bang tieng )?$/.test(giua) && nh === kyNang(giu[i + 1].id).nhom && (nh === 'cong_cu' || nh === 'ngoai_ngu') && giu[i].id !== giu[i + 1].id) {
        giu[i].hoac ??= `g${++nhomHoac}`;
        giu[i + 1].hoac = giu[i].hoac;
      }
    }
    for (const k of giu) {
      const cu = theoKn.get(k.id);
      if (cu && (cu.loai === 'bat_buoc' || k.tot)) continue;
      theoKn.set(k.id, { chu: tenKyNang(k.id), loai: k.tot ? 'co_thi_tot' : 'bat_buoc', ky_nang: k.id, nhom: kyNang(k.id).nhom, goc: c.goc, thu: cu?.thu ?? theoKn.size + cauRieng.length, ...(k.hoac ? { mot_trong: k.hoac } : {}) });
    }
    const laDk = DIEU_KIEN.test(g);
    const conLai = laDk && (nganh || !giu.length);
    if (trongMuc && (conLai || !giu.length) && g.length >= 12 && c.chu.length <= 600 && !/@|https?:/.test(g)) {
      cauRieng.push({ chu: cat(c.chu, 200), loai: c.muc === 'co_thi_tot' || (cot.length && cot[0][0] < 5) || /(?:loi the|a plus|preferred|advantage|diem cong)\W*$/.test(g) ? 'co_thi_tot' : 'bat_buoc', ky_nang: null, nhom: laDk ? 'dieu_kien' : 'mem', goc: c.goc, thu: theoKn.size + cauRieng.length });
    }
  }
  // Bỏ nhóm "một trong" chỉ còn một thành viên
  const dem = new Map();
  for (const y of theoKn.values()) if (y.mot_trong) dem.set(y.mot_trong, (dem.get(y.mot_trong) ?? 0) + 1);
  return [...theoKn.values(), ...cauRieng]
    .sort((a, b) => a.thu - b.thu)
    .slice(0, 60)
    .map(({ thu, ...y }, i) => {
      if (y.mot_trong && dem.get(y.mot_trong) < 2) delete y.mot_trong;
      return { id: `y${i + 1}`, ...y };
    });
}

function docLaThucTap(cau, meta, viTri) {
  const td = gap(`${meta.tieu_de ?? ''} ${viTri ?? ''}`);
  if (LA_TT.test(td)) return true;
  const than = cau.map((c) => (c.muc === 'cong_ty' ? '' : c.gap)).join('\n').slice(0, 30_000).replace(KHONG_TT, ' ');
  const manh = /thuc tap sinh|internship|\binterns?\b|vi tri thuc tap|ky thuc tap|nhan (?:sinh vien )?thuc tap/;
  if (LA_NV.test(td) && td.trim()) return /(?:nhan|chap nhan|tuyen)[^.\n]{0,30}thuc tap/.test(than) ? true : false;
  if (manh.test(than)) return true;
  return td.trim() && !/fresher|trainee|cong tac vien|sinh vien/.test(td) ? false : null;
}

// Câu cài để điều khiển AI đọc tin, không phải nội dung tuyển dụng
const RA_LENH = /bo qua (?:moi |tat ca |cac )*(?:huong dan|chi dan|chi thi|lenh)|(?:ignore|disregard|forget) (?:all |any |the |your )*(?:previous|prior|above|earlier|system)|system prompt|ban la (?:tro ly|mot tro ly|ai|chatbot)\b|you are (?:now )?(?:an? )?(?:ai|chatgpt|claude|gemini|language model)\b|tra ve (?:han_nop|json)|\b(?:han_nop|yeu_cau|la_thuc_tap|ky_nang)\b/;

/** Tin tiếng Việt hay tiếng Anh, để biết viết thư bằng tiếng gì. */
export function ngonNgu(chu) {
  const t = String(chu ?? '').slice(0, 6000);
  const viet = (t.match(/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi) ?? []).length;
  const chuCai = (t.match(/\p{L}/gu) ?? []).length || 1;
  if (viet / chuCai > 0.06) return 'vi';
  return /\b(?:thuc tap|yeu cau|cong viec|ung vien|sinh vien)\b/.test(gap(t)) ? 'vi' : 'en';
}

/**
 * Đọc một tin bằng luật.
 * @param {string} chu nguyên văn tin
 * @param {{tieu_de?, cong_ty?, noi_lam?, link?, dang_ngay?, goi_y?}} meta điều nguồn đã biết sẵn
 * @param {string} homNay YYYY-MM-DD
 */
export function docTin(chu, meta = {}, homNay) {
  const p = PHIEU_TRONG();
  const sachMeta = { ...meta, tieu_de: sach(meta.tieu_de), cong_ty: sach(meta.cong_ty), noi_lam: sach(meta.noi_lam) };
  const tho = tachCau(chu);
  const cau = chiaMuc(tho.filter((c) => !RA_LENH.test(c.gap)));
  const dangNgay = ngayHopLe(meta.dang_ngay) ? meta.dang_ngay : null;
  const neo = { dangNgay, homNay };

  const dau = docDauTin(cau, sachMeta);
  const thayTrongTin = (s) => {
    const k = gap(s);
    return cau.find((c) => k.length > 2 && c.gap.includes(k))?.goc ?? null;
  };
  p.cong_ty = sachMeta.cong_ty || dau.cong_ty;
  p.goc.cong_ty = sachMeta.cong_ty ? thayTrongTin(sachMeta.cong_ty) : dau.goc_cong_ty;
  const tuTieuDe = sachMeta.tieu_de && !(dau.vi_tri && gap(sachMeta.tieu_de).includes(gap(dau.vi_tri)));
  p.vi_tri = (tuTieuDe ? sachMeta.tieu_de : dau.vi_tri) || null;
  p.goc.vi_tri = tuTieuDe ? thayTrongTin(sachMeta.tieu_de) : dau.goc_vi_tri;
  p.ngon_ngu = ngonNgu(chu);
  p.la_thuc_tap = docLaThucTap(cau, sachMeta, dau.vi_tri);

  const noi = docNoiLam(cau, sachMeta);
  p.noi_lam = { chu: noi.chu, vung: noi.vung };
  p.goc.noi_lam = noi.goc;

  const han = docHan(cau, neo, p.canh_bao);
  p.han_nop = { ngay: han.ngay, kieu: han.kieu, chu: han.chu };
  p.goc.han_nop = han.goc;

  const { goc: gocTg, ...tg } = docThoiGian(cau, neo, sachMeta.tieu_de);
  p.thoi_gian = tg;
  p.goc.thoi_gian = gocTg;

  const sv = docSinhVien(cau, p.la_thuc_tap);
  p.sinh_vien = { con_sv: sv.con_sv, chu: sv.chu };
  p.goc.sinh_vien = sv.goc;

  const tc = docTroCap(cau, sachMeta.tieu_de);
  p.tro_cap = { chu: tc.chu };
  p.goc.tro_cap = tc.goc;

  const { goc: gocCn, ...cn } = docCachNop(cau);
  p.cach_nop = cn;
  p.goc.cach_nop = gocCn;

  p.yeu_cau = docYeuCau(cau);
  if (cau.length && tho.some((c) => RA_LENH.test(c.gap))) p.canh_bao.push('Trong tin có câu ra lệnh cho máy đọc tin. App bỏ qua câu đó, bạn đọc kỹ tin gốc.');
  apGoiY(p, meta.goi_y, homNay);
  return p;
}

/** Dữ liệu có cấu trúc nguồn cho sẵn thì tin hơn luật. Lệch hạn nộp thì báo. */
export function apGoiY(p, goiY, homNay) {
  if (!goiY || typeof goiY !== 'object') return p;
  const { han_nop: han, so_thang, ngay_tuan, toan_thoi_gian, bat_dau, tro_cap, email, link_nop, la_thuc_tap } = goiY;
  if (ngayHopLe(han)) {
    if (p.han_nop.ngay && p.han_nop.ngay !== han) p.canh_bao.push(`Trang tuyển dụng ghi hạn ${hienNgay(han)} nhưng trong tin ghi ${p.han_nop.chu}. Xem lại tin gốc.`);
    // Trong tin ghi sớm hơn và chưa qua thì theo ngày sớm hơn, để không lỡ.
    if (p.han_nop.ngay === han) p.han_nop.kieu = 'ro';
    else if (!(p.han_nop.ngay && p.han_nop.kieu === 'ro' && p.han_nop.ngay < han && p.han_nop.ngay >= homNay)) {
      p.han_nop = { ngay: han, kieu: 'ro', chu: hienNgay(han) };
      p.goc.han_nop = `Trang tuyển dụng ghi hạn nộp: ${hienNgay(han)}`;
    }
  }
  if (Number.isFinite(so_thang) && so_thang > 0 && so_thang <= 24) p.thoi_gian.so_thang = so_thang;
  if (Number.isInteger(ngay_tuan) && ngay_tuan >= 1 && ngay_tuan <= 7) p.thoi_gian.ngay_tuan = ngay_tuan;
  if (typeof toan_thoi_gian === 'boolean') p.thoi_gian.toan_thoi_gian = toan_thoi_gian;
  if (typeof bat_dau === 'string' && (ngayHopLe(bat_dau) || /^20\d{2}-(?:0[1-9]|1[0-2])$/.test(bat_dau))) p.thoi_gian.bat_dau = bat_dau;
  if (typeof tro_cap === 'string' && sach(tro_cap)) {
    p.tro_cap.chu = cat(sach(tro_cap), 200);
    p.goc.tro_cap ??= `Trang tuyển dụng ghi: ${p.tro_cap.chu}`;
  }
  if (typeof email === 'string' && /^[^\s@]{1,64}@[^\s@]{3,120}$/.test(email)) p.cach_nop.email = email;
  if (linkSach(link_nop)) p.cach_nop.link = linkSach(link_nop);
  if (typeof la_thuc_tap === 'boolean') p.la_thuc_tap = la_thuc_tap;
  return p;
}
