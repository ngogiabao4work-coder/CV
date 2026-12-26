// Bộ đọc tin bằng luật: chạy trên máy, đồng bộ, không tốn gì. Không thấy trong tin thì để null, không đoán.
import { sach, cat, linkSach } from '../loi/chu.js';
import { ngayHopLe, hienNgay } from '../loi/ngay.js';
import { boTinKhac, gap, tachCau } from './cau.js';
import { timTrongCau, kyNang, tenKyNang } from './ky-nang.js';
import { timNgay, chotNgay, timThang, chotThang } from './ngay-tin.js';
import { docHan } from './han.js';
import { tachTen, tenTrongCau, viTriTrongCau, laCauVan, congTyLamGi } from './ten-tin.js';
import { timVung, TEN_VUNG } from './vung.js';
import { PHIEU_TRONG } from './phieu.js';

// ---------- Tiêu đề mục ----------
const MUC = [
  ['co_thi_tot', /^(?:(?:(?:se )?(?:la |co )?(?:mot )?(?:diem cong|loi the)|(?:se )?(?:duoc )?uu tien|nice[ -]to[ -]haves?|preferred(?: qualifications?| skills?)?|good to have|bonus(?: points)?|it would be a plus|plus points?|desirable)\b)/],
  ['yeu_cau', /^(?:yeu cau|(?:ho so|ung vien) phu hop|requirements?|job requirements?|qualifications?|minimum qualifications?|basic qualifications?|tieu chi|tieu chuan|dieu kien|ky nang|skills?|must[ -]haves?|who you are|who are you|who we are looking for|what you(?:'ll)? (?:will )?(?:need|bring)|what we(?:'re| are)? look(?:ing)? for|who (?:are|do) we look(?:ing)? for|what we need|your profile|your qualifications?|your skills|about you|profile|candidate|ung vien|chan dung|ban (?:can|la|co)\b|chung toi (?:can|tim|mong)|doi tuong|trinh do|education|experience|kinh nghiem|kien thuc|who can apply|we are looking for|you (?:have|are|should)|ideal candidate|eligibility|mong doi|key competenc|competenc|job specification)/],
  ['quyen_loi', /^(?:quyen loi|loi ich|phuc loi|che do|dai ngo|benefits?|perks|what we offer|we offer|what you(?:'ll)? (?:will )?(?:get|gain|receive|learn)|what(?:'s| is) in it for you|why\b|additional information|internship benefits|you will (?:get|gain|receive)|tai sao|ban (?:se )?(?:duoc|nhan|hoc)|our offer|reasons to|luong va|salary (?:and|&)|compensation|co hoi|working at|your benefits?|top 3)/],
  ['mo_ta', /^(?:mo ta|job description|description|responsibilit|key responsibilit|main responsibilit|main duties|duties|key duties|trach nhiem|nhiem vu|cong viec|noi dung cong viec|chi tiet cong viec|what you(?:'ll)? (?:will )?do|what will you do|your role|your tasks?|your (?:main )?responsibilit|about the (?:role|job|position)|the role|role overview|job (?:summary|purpose|overview|details?)|overview|main tasks?|key tasks?|tasks?\b|job scope|scope of work|vi tri tuyen dung|position)/],
  ['cach_nop', /^(?:cach (?:thuc )?(?:ung tuyen|nop|dang ky)|how to apply|ho so|hinh thuc (?:nop|ung)|ung tuyen|apply|application|thong tin (?:lien he|ung tuyen|nop)|lien he|contact|nop ho so|quy trinh (?:tuyen|ung)|recruitment process|selection process|gui (?:cv|ho so)|thoi gian nhan)/],
  ['cong_ty', /^(?:gioi thieu|ve chung toi|ve cong ty|about (?:us|the company|company|our)|company (?:description|overview|profile|info)|who we are|thong tin (?:cong ty|chung|doanh nghiep|khac)|our company|tong quan (?:ve )?cong ty|dia diem|location|noi lam viec|disclaimer|important notes?|equal opportunit|luu y chung|tu khoa|keywords?|viec lam (?:lien quan|tuong tu|khac)|similar jobs|related jobs)/],
];
const TU_MUC = new Set(('yeu cau cong viec ung vien ung cu mo ta va doi voi chi tiet quyen loi duoc huong phuc che do dai ngo cua ban ve chung toi co can la gi se nhan lam nhiem vu trach chinh cac ky nang chuyen mon mem khac tuyen dung nop ho so cach thuc cong ty gioi thieu thong tin lien he diem cong uu tien loi the tieu chi chuan dieu kien tro thanh trinh do kinh nghiem kien hoc van noi dung bang cap vi tri thuc tap sinh khi tham gia bat buoc toi thieu neu mot tai sao nen chon moi truong hinh thoi gian dia lam viec'
  + ' job description descriptions requirement requirements qualification qualifications and the a an of for to is are we you your our us what who how why will ll re be need bring looking look skills skill experience education preferred minimum basic key main responsibilities responsibility duties tasks task role roles position about summary overview benefits benefit perks offer offers company profile candidate ideal must have should nice good plus bonus apply application contact do get gain receive learn join in intern internship at with this us details detail general technical soft language specific core other others competencies knowledge scope work compensation package process purpose specification additional information disclaimer important notes note equal opportunity opportunities looking internship intern').split(' '));

// Nhãn thông tin của trang ("Kinh nghiệm: Không cần"): chỉ nói về chính nó, không mở ra mục mới.
const NHAN_LE = /^(?:kinh nghiem|trinh do|hoc van|bang cap|education|experience|dia diem|location|noi lam viec|position|vi tri tuyen dung|tu khoa|keywords?|thong tin chung|luong va|thoi gian nhan)\b/;

// Tiêu đề không nằm trong danh sách trên ("Hành trang cần có:", "What makes you a good match:"): đoán theo chữ chính, chỉ khi cả dòng rõ là tiêu đề
const DOAN_MUC = [
  ['quyen_loi', /nhan duoc|duoc gi|quyen loi|phuc loi|dai ngo|\bcho ban\b|\b(?:we|our) offer|benefit|perks|you(?:'ll| will)? (?:get|gain|receive|enjoy)|in return/],
  ['cach_nop', /\bnop\b|documents?\b|giay to|ho so (?:gom|can|bao gom)|ung tuyen (?:the nao|ra sao|bang|qua)|to apply|gui ve/],
  ['mo_ta', /lam (?:nhung )?gi|cong viec|hang ngay|day[- ]to[- ]day|you(?:'ll| will)? (?:be )?do|nhiem vu|a typical day/],
  ['co_thi_tot', /uu tien|diem cong|cong diem|\bthi (?:quy|tot|mung|hay|tuyet)|(?:co|biet) them|loi the|cang tot|khong bat buoc|nice|\bplus\b|bonus|prefer|extra|optional/],
  ['yeu_cau', /ly tuong|\bideal\b|\bcan (?:co|o|gi|chuan bi|mang)\b|cho doi|mong (?:doi|muon|cho)|tim (?:o|kiem)|phu hop|hop (?:voi|neu)|hanh trang|mang (?:theo|gi)|chuan bi|yeu cau|doi hoi|ky nang|to chat|can thiet|\bneed|look(?:ing)? for|requir|\bbring|good (?:match|fit)|right (?:person|fit)|\bfit\b|skills?\b|expect|qualif|thrive|succeed|you(?:'re| are)\b/],
];
function doanTieuDe(c) {
  const g = c.gap;
  if (g.length > 70 || g.split(' ').length > 10 || /\d{3}|@/.test(g)) return null;
  const hoa = c.chu.length > 6 && c.chu === c.chu.toUpperCase() && /\p{Lu}/u.test(c.chu);
  if (!/[:?]$/.test(g) && !hoa) return null;
  if (/\?$/.test(g) && !/^(?:what (?:makes|you|we|do)|who (?:are|is|do|fits)|ban (?:la|co|can|nen|se)|(?:em |ban )?mang|can (?:gi|nhung gi)|ai )/.test(g)) return null; // câu hỏi mời chào thì không phải tiêu đề
  if (LA_TT.test(g) && hoa && !/[:?]$/.test(g)) return null; // "THỰC TẬP SINH KHO" là tên vị trí
  for (const [ten, re] of DOAN_MUC) if (re.test(g)) return { ten, sau: g.length };
  return null;
}

function laTieuDe(c) {
  // Song ngữ "Ưu tiên / Nice to have:": hai bên đều phải là tiêu đề; bên nào nói "có thì tốt" thì theo bên đó
  const song = /^([^/|():]{3,40})\s?[/|(]\s?([^/|():]{3,40})\)?\s*(?::|$)/.exec(c.gap);
  if (song) {
    const [a, b] = [song[1], song[2]].map((x) => laTieuDeMot({ gap: `${x.trim()}:`, chu: '' }));
    if (a && b) return { ten: [a, b].some((x) => x.ten === 'co_thi_tot') ? 'co_thi_tot' : a.ten, sau: song[0].length };
  }
  return laTieuDeMot(c) ?? doanTieuDe(c);
}
function laTieuDeMot(c) {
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

// ---------- Thời gian ----------
const SO_CHU = { mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
const so = (s) => (s === undefined ? null : /^\d/.test(s) ? parseFloat(s.replace(',', '.')) : (SO_CHU[s] ?? null));
const SO = '(\\d{1,2}(?:[.,]5)?|mot|hai|ba|bon|sau|one|two|three|four|five|six|seven|eight|nine|ten|twelve)';
const NOI = '\\s{0,2}(?:-|~|den|toi|to|or|hoac|\\/|and|va)\\s{0,2}';
const RE_THANG = new RegExp(`(?<![\\d/.,a-z])${SO}(?:\\s?\\([a-z0-9]{1,6}\\))?(?:\\s{0,2}(?:thang|months?))?(?:${NOI}${SO})?(?:\\s?\\+)?[\\s-]{0,2}(?:thang|months?)\\b(?!\\s{0,2}(?:\\d|\\/\\s?\\d))`, 'g');
// "12 weeks", "nửa năm"
const RE_KY_KHAC = new RegExp(`(?<![\\d/.,a-z])(?:${SO}(?:${NOI}${SO})?\\s?\\+?[\\s-]{0,2}(?:tuan|weeks?)\\b|nua nam(?! (?:dau|cuoi))|(?<=(?:trong|khoang|it nhat|toi thieu|\\bdu|duoc|\\btam|keo dai|thuc tap|:) )(nam thang|(?:mot|1) quy)\\b(?! \\d)|half a year|half[ -]year)`, 'g');
const RE_NGAY_TUAN = new RegExp(`(?<![\\d/.,a-z])${SO}(?:${NOI}${SO})?\\s?\\+?\\s{0,2}(?:full[ -]?|working |lam viec |work )?(?:ngay|days?|buoi|sessions?)(?: lam(?: viec)?| lien tuc| co dinh| full| tro len)?\\s{0,2}(?:\\/|\\/\\s?1|mot|moi|1|per|a|each|every|in a|trong|tren|trong 1|trong mot)?\\s{0,2}(?:tuan|weeks?|wk)\\b`, 'g');
// "tuần lên kho được 4 ngày", "mỗi tuần đi làm 3 buổi"
const RE_TUAN_NGAY = new RegExp(`\\btuan\\s(?!nay|sau|truoc|toi|dau)[a-z ]{0,24}?${SO}(?:${NOI}${SO})?\\s(ngay|buoi)\\b`, 'g');
const THU = { 'thu 2': 2, 'thu hai': 2, t2: 2, monday: 2, mon: 2, 'thu 3': 3, 'thu 6': 6, 'thu sau': 6, t6: 6, friday: 6, fri: 6, 'thu 7': 7, 'thu bay': 7, t7: 7, saturday: 7, sat: 7, 'thu 5': 5, thursday: 5, 'chu nhat': 8, cn: 8, sunday: 8 };
const RE_THU = /\b(thu 2|thu hai|t2|monday|mon|thu 3)\b\s{0,2}(?:-|~|den|toi|to|through|->|→)\s{0,2}(?:het\s)?(?:sang\s|trua\s|chieu\s)?(thu 5|thursday|thu 6|thu sau|t6|friday|fri|thu 7|thu bay|t7|saturday|sat|chu nhat|cn|sunday)\b/;
const KHONG_PHAI_KY = /kinh nghiem|experience|thu viec|probation|bao hiem|luong thang|thang luong|thang 13|review|danh gia|xet tang|moi \d|every \d|\/\s?lan|bao hanh|cam ket hoan|nam thanh lap|trong vong|within|gan nhat|recent|past|last \d|toeic|ielts|chung chi|certificate|co hieu luc|valid/;
const LA_KY = /thuc tap|intern|cam ket|commit|thoi gian|duration|period|hop dong|contract|toi thieu|it nhat|at least|minimum|lam viec|full[ -]?time|toan thoi gian|part|ky han|thoi han|available|availability|lien tuc|theo hoc|program|chuong trinh|tro len|keo dai|theo (?:duoc|du)|gan bo|dong hanh|\bstay|\blasts?\b|months? long|placement|rotation|with us|di lam|(?:full|ca|tron) ky|\blam (?:duoc|du|nua|trong|khoang|\d)|di duoc|di (?:lam )?duoc/;

function docThoiGian(cau, neo, tieuDe) {
  const r = { so_thang: null, ngay_tuan: null, buoi_tuan: null, toan_thoi_gian: null, bat_dau: null, chu: null };
  const goc = [];
  const ghi = (c, doan) => {
    if (!goc.some((x) => x.goc === c.goc)) goc.push({ goc: c.goc, chu: doan });
  };
  const tatCa = tieuDe ? [{ chu: tieuDe, gap: gap(tieuDe), goc: tieuDe, muc: 'tieu_de' }, ...cau] : cau;
  let khoang = null;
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
    if (LA_KY.test(g) && c.muc !== 'cong_ty') {
      for (const m of g.matchAll(RE_KY_KHAC)) {
        const quanh = g.slice(Math.max(0, m.index - 45), m.index + m[0].length + 30);
        if (KHONG_PHAI_KY.test(quanh) || /dao tao|training|dau tien|first/.test(quanh) || /(?:sau|after|moi|every|each|\/)\s*$/.test(g.slice(Math.max(0, m.index - 14), m.index))) continue;
        const a = m[1] ? Math.min(so(m[1]) ?? 99, so(m[2]) ?? 99) : null;
        if (m[1] && (a < 4 || a > 52)) continue;
        // 4 tuần tính tròn 1 tháng, làm tròn tới nửa tháng
        diemThang.push({ diem: 1 + (/thuc tap|intern|thoi gian|duration|period/.test(quanh) ? 2 : 0) - (c.muc === 'quyen_loi' ? 3 : 0), thang: m[1] ? Math.round((a / 4.345) * 2) / 2 : m[3] ? (/quy/.test(m[3]) ? 3 : 5) : 6, c, doan: m[0] });
      }
      // "Thực tập từ 05/01/2027 đến 05/04/2027"
      if (!khoang && /thuc tap|intern|duration|period|program|placement|thoi gian lam/.test(g) && !/nop|ung tuyen|apply|application|dang k[yi]|phong van|interview/.test(g)) {
        const ds = timNgay(g).filter((x) => x.d !== null);
        for (let i = 0; i + 1 < ds.length && !khoang; i++) {
          if (!/^\s*(?:-|~|den|toi|to|until|till|through|→|het|ngay|\s)+$/.test(g.slice(ds[i].den, ds[i + 1].tu))) continue;
          const y = ds[i + 1].y ?? ds[i].y ?? 2027;
          const n1 = Date.UTC(ds[i].y ?? (ds[i].m > ds[i + 1].m ? y - 1 : y), ds[i].m - 1, ds[i].d);
          const thang = Math.round(((Date.UTC(y, ds[i + 1].m - 1, ds[i + 1].d) - n1) / 864e5 / 30.4) * 2) / 2;
          if (thang >= 1 && thang <= 12) khoang = { diem: 2, thang, c, doan: g.slice(ds[i].tu, ds[i + 1].den) };
        }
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
        if (buoi) r.buoi_tuan = b ? [Math.min(a, b), Math.max(a, b)] : [a, a]; // một buổi là nửa ngày, nhưng họ có thể rải ra nhiều ngày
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
    if (!full && !hua && /full[ -]?time|toan thoi gian|toan (?:bo )?thoi gian|40 (?:hours|gio)|(?:lam|di lam|lam viec) (?:ca|nguyen|tron) ngay|\bfull (?:working )?days?\b|all day/.test(g)) full = c;
    if (!part && !hua && /part[ -]?time|ban thoi gian/.test(g)) part = c;
  }
  if (khoang) diemThang.push(khoang);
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
const LA_TN = /moi (?:ra truong|tot nghiep)|vua (?:moi )?(?:ra truong|tot nghiep)|da tot nghiep|fresh[ -]?(?:graduates?|er)|(?:recent|new|newly)[ -]?graduat|\bgraduates?\b(?! school)|sinh vien (?:da |moi )?tot nghiep|just graduated|tot nghiep (?:dai hoc|cao dang|dh|cd|cac)|(?:recently|newly|just) graduated|completed (?:their |your |the |all )?(?:academic|university|coursework|degree)|hoan thanh (?:chuong trinh|khoa hoc|het mon|cac mon)/;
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
    // "Đóng BHXH trên lương gross" nói về bảo hiểm, không phải trợ cấp
    if (!tien && /\b(?:shui|bhxh|bao hiem|insurance)\b/.test(g) && !/tro cap|allowance|stipend/.test(g)) continue;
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
      // 'tiêu đề mail ghi giúp mình "TTS kho - Họ tên"', '"X" as the subject'
      const q = /(?:tieu de|subject|title)[^"“”:.]{0,45}["“]([^"“”]{4,120})["”]/.exec(c.gap) ?? /["“]([^"“”]{4,120})["”][^"“”.]{0,25}(?:lam tieu de|(?:as|in) (?:the |your )?(?:email |mail )?(?:subject|title))/.exec(c.gap);
      if (q) {
        const o = q.index + q[0].indexOf(q[1]);
        tieuDeThu = tachTieuDe(`"${c.chu.slice(o, o + q[1].length)}"`);
        if (tieuDeThu) gocNop ??= c.goc;
      }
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
/** "TUYỂN DỤNG: Thực tập sinh X" -> "Thực tập sinh X" */
function gonViTri(s) {
  s = s.replace(/^(?:(?:cần|tìm|can|tim)\s(?:gấp\s|thêm\s|gap\s|them\s)?)?(?:(?:0\d|\d{1,2}|một|mot)\s(?:bạn\s|ban\s)?)?(?=(?:thực tập|thuc tap|tts|intern))/i, '').replace(/^(?:0\d|\d{1,2})\s(?=\p{L}{3})/u, ''); // "01 thực tập sinh kho"
  const m = /^(?:\[[^\]]{1,40}\]\s{0,2})?(?:(?:can |thong bao )?tuyen(?: dung| gap)?|vi tri(?: tuyen dung| ung tuyen| tuyen)?|position|we are hiring|hiring|urgent(?:ly)?(?: hiring)?)\s{0,2}[:|-]?\s{0,2}(?:\d{1,2}\s)?(?=\S)/.exec(gap(s));
  const con = m ? s.slice(m[0].length).trim() : s;
  const gon = con.replace(/\s?(?:[([]\s?(?:x|sl:?|số lượng:?)?\s?\d{1,2}\s?(?:người|bạn|vị trí|slots?|persons?|people|pax|nguoi|ban|vi tri)?\s?[)\]]|x\s?\d{1,2}|[-–,]?\s?(?:sl|số lượng|so luong):?\s?\d{1,2}|[-–,]?\s?\d{1,2}\s?(?:người|bạn|slots?|persons?|people|pax|nguoi|ban))$/i, '').replace(/\s(?:năm |nam |đợt \d,? ?)?20\d\d$/i, '');
  return gon.length >= 5 ? gon : s;
}
const PHAP_NHAN = /^(?:cong ty|cty|tap doan|tong cong ty|company|cong ty co phan|cong ty tnhh)\b/;

// Nhãn một thứ tiếng hoặc song ngữ: "Vị trí:", "Vị trí / Position:", "Tên đơn vị (Company name):"
const NHAN_VT = /^(?:vi tri(?: tuyen(?: dung)?| ung tuyen| cong viec| can tuyen)?|position|job title|title|role|chuc danh)(?:\s?[/(|-]\s?[a-z ]{3,30}\)?)?\s{0,2}:\s{0,2}(.{3,120})$/;
const NHAN_CTY = /^(?:ten (?:cong ty|don vi|doanh nghiep)|cong ty|don vi(?: tuyen dung)?|doanh nghiep|company(?: name)?|employer|nha tuyen dung)(?:\s?[/(|-]\s?[a-z ]{3,30}\)?)?\s{0,2}:\s{0,2}(.{2,120})$/;
// Dòng đầu là tựa chung của bài đăng, không phải tên công ty
const TUA_BAI = /(?<![a-z])(?:co hoi|loi ich|chao|xin chao|tin|thong bao|thong tin|gioi thieu|viec lam|thuc tap|interns?(?:hips?)?|jobs?|opportunit\w*|recruit\w*|careers?|vacanc\w*|hot|gap|urgent|tim nguoi|dau nam|cuoi nam|thang \d+|20\d\d)(?![a-z])/;

// "Trợ cấp thực tập: 2 triệu", "Internship Opportunities 2027": có chữ thực tập mà không phải tên việc
const KHONG_LA_TEN_VIEC = /^(?:muc )?(?:tro cap|phu cap|luong|thoi gian|xac nhan|dia diem|ho tro|quyen loi|yeu cau|chuong trinh thuc tap$|dau moc)|^(?:(?:internships?|interns?|thuc tap(?: sinh)?|co hoi|viec lam|opportunit\w*|program\w*|recruitment|tuyen dung|jobs?|dot|he|nam|mua|summer|spring|fall|winter|20\d\d|\d+|[-–|!:])\s*)+$/;

/** Bước kiểm cuối: chữ này đi thẳng vào lời chào của thư, nên không chắc là tên thì bỏ. */
function tenDungDuoc(ten) {
  const g = gap(ten).trim();
  if (ten.length < 2 || ten.length > 110 || TUA_BAI.test(g) && !/^(?:cong ty|cty|tap doan)/.test(g)) return false;
  if (/^(?:tai|ben|cua|cho|o|voi|ve|trong|at|in|for|with|by|from|to)\s/.test(g) && !/^(?:tai|ben) (?:loc|nguyen|xe)/.test(g)) return false;
  if (congTyLamGi(ten) || /[?!]$|,.*\b(?:cong ty|minh|ban)\b/.test(g)) return false;
  if (laTieuDeMot({ gap: `${g}:`, chu: ten }) || (g.match(/[a-z0-9]+/g) ?? []).every((t) => TU_MUC.has(t))) return false;
  return !/(?<![a-z])(?:hien tai|cua ban|cua chung toi|chung toi|cac ban|moi nguoi|o day|nay|do|kia|we|you|our)$/.test(g);
}

const boNhan = (s, re) => {
  const m = re.exec(gap(s));
  return m ? s.slice(s.length - m[1].length).trim() : s;
};
/** Làm gọn và kiểm lần cuối, dùng chung cho luật và AI. Không dùng được thì trả null. */
export const chotCongTy = (s) => {
  const t = boNhan(s, NHAN_CTY).replace(/^[\s"“'‘]+|[\s"”'’,;:]+$/g, '');
  return tenDungDuoc(t) ? t : null;
};
export const chotViTri = (s) => {
  const t = gonViTri(boNhan(s, NHAN_VT)).replace(/[\s,;:.]+$/, '');
  const g = gap(t);
  if (t.length < 3 || KHONG_LA_TEN_VIEC.test(g) || (laTieuDeMot({ gap: `${g}:`, chu: '' }) && !LA_TT.test(g))) return null;
  return t.replace(/^\p{Ll}/u, (x) => x.toUpperCase());
};

function docDauTin(cau, meta) {
  const ra = { cong_ty: null, vi_tri: null, goc_cong_ty: null, goc_vi_tri: null };
  const nguon = [];
  if (meta.tieu_de) nguon.push({ chu: meta.tieu_de, gap: gap(meta.tieu_de), goc: null });
  nguon.push(...cau.slice(0, 25));
  // Kiểu YBox: "[HCM] Công Ty X Tuyển Dụng Thực Tập Sinh Y Full-time 2026"
  for (const c of nguon.slice(0, 4)) {
    if ((laCauVan(c.gap) && !/^\[/.test(c.gap)) || NHAN_VT.test(c.gap) || NHAN_CTY.test(c.gap)) continue; // câu văn thì đọc bằng cách khác bên dưới
    const m = /^(?:\[[^\]]{1,40}\]\s{0,2})?(.{3,120}?)\s(?:tuyen dung|tuyen|is (?:hiring|looking for)|recruit(?:s|ing)?|hiring)\s(.{3,140})$/.exec(c.gap);
    if (!m) continue;
    const bat = c.gap.indexOf(m[1], c.gap.startsWith('[') ? c.gap.indexOf(']') : 0);
    const batViTri = c.gap.length - m[2].length;
    if (/cong ty|tap doan|group|corp|company|ngan hang|he thong|chuoi|thuong hieu|vietnam|viet nam/.test(m[1]) || LA_TT.test(m[2])) {
      const ten = c.chu.slice(bat, bat + m[1].length).replace(/\s(?:(?:hiện |đang )*(?:cần|mở đợt|mở|thông báo|dang can|can|thong bao)|hiện|đang)$/i, '').trim();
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
      const m = NHAN_VT.exec(c.gap);
      if (m) {
        ra.vi_tri = c.chu.slice(c.chu.length - m[1].length).trim();
        ra.goc_vi_tri = c.goc;
      }
    }
    if (!ra.cong_ty) {
      const m = NHAN_CTY.exec(c.gap);
      if (m) {
        ra.cong_ty = c.chu.slice(c.chu.length - m[1].length).trim();
        ra.goc_cong_ty = c.goc;
      }
    }
  }
  // Dòng đầu là tên công ty, dòng kế là vị trí
  const laViTri = (x) => x && !KHONG_LA_TEN_VIEC.test(x.gap) && x.gap.length < 110 && (LA_TT.test(x.gap) || LA_CHUC.test(gap(gonViTri(x.chu)))) && !NHAN_TRANG.test(x.gap) && !/kinh nghiem|khong|yeu cau|[.!?;]$|^(?:nhan )?(?:thuc tap(?: sinh)?|tts|interns?(?:hip)?)$|your (?:name|cv)|tieu de|subject/.test(x.gap);
  const [d0, d1, d2] = cau;
  if (!ra.cong_ty && d0 && !meta.tieu_de && d0.gap.length <= 80 && !d0.tieuDe && !TUA_BAI.test(d0.gap) && !LA_TT.test(d0.gap) && !LA_CHUC.test(d0.gap) && !/[:!?@]|\b(?:tuyen|hiring|chao|hello|hi|can|tim|minh|ban)\b/.test(d0.gap) && laViTri(d1)) Object.assign(ra, { cong_ty: d0.chu, goc_cong_ty: d0.goc });
  if (!ra.cong_ty) {
    const c = cau.slice(0, 15).find((x) => PHAP_NHAN.test(x.gap) && x.gap.length < 110 && !/ (?:dang|can|tuyen|chung toi|is|are|la) /.test(x.gap) && x.muc !== 'quyen_loi' && !congTyLamGi(x.chu));
    if (c) Object.assign(ra, { cong_ty: laCauVan(c.gap) ? tachTen(c.chu, 0, { phapNhan: true }) : c.chu.replace(/[.,:]$/, ''), goc_cong_ty: c.goc });
  }
  if (!ra.cong_ty) {
    // Một dòng chỉ có tên pháp nhân, thường nằm cuối tin ở phần liên hệ
    const c = cau.find((x) => /^(?:tong )?(?:cong ty|cty) (?:tnhh|co phan|cp|trach nhiem|mtv)\s/.test(x.gap) && x.gap.length < 100 && !/[!?]$/.test(x.gap) && x.muc !== 'yeu_cau');
    const ten = c && tachTen(c.chu, 0, { phapNhan: true });
    if (ten && ten.length > 14) Object.assign(ra, { cong_ty: ten, goc_cong_ty: c.goc });
  }
  if (!ra.cong_ty) {
    // "Supply Chain Intern - Hu Cau Beverages Vietnam": vế sau chỉ nhận khi trông rõ là tên công ty, không phải nơi làm.
    for (const c of nguon.slice(0, 2)) {
      const m = /^(.{3,90}?)\s[-–—|]\s([^-–—|,()]{4,70})$/.exec(c.chu.trim());
      if (!m) continue;
      const g = gap(m[2]);
      if (!LA_TT.test(gap(m[1])) || LA_TT.test(g) || g.split(' ').length < 2) continue;
      if (!/\b(?:vietnam|viet nam|vn|group|corp(?:oration)?|company|co\.?|ltd|jsc|holdings?|logistics|cong ty|cty|tap doan)\b/.test(g)) continue;
      if (/ho chi minh|ha noi|hanoi|hcm|sai ?gon|da nang|binh duong|dong nai|quan \d|district|\b(?:in|at|tai|o|for)\b|salary|luong|thang|full|part/.test(g)) continue;
      Object.assign(ra, { cong_ty: m[2].trim(), goc_cong_ty: c.goc });
      break;
    }
  }
  if (ra.cong_ty && !chotCongTy(ra.cong_ty)) ra.cong_ty = null; // chữ vừa nhặt không phải tên thì tìm tiếp trong câu văn
  if (!ra.cong_ty) {
    const t = tenTrongCau(cau);
    if (t) Object.assign(ra, { cong_ty: t.ten, goc_cong_ty: t.goc });
  }
  if (!ra.vi_tri) {
    const dauTien = cau.slice(0, 15);
    const c = dauTien.find((x) => laViTri(x) && !laCauVan(x.gap));
    if (c) Object.assign(ra, { vi_tri: c.chu, goc_vi_tri: c.goc });
    else {
      let tot = null;
      for (const x of dauTien) {
        if (x.muc === 'quyen_loi' || /khong (?:nhan|tinh|tuyen)|(?:your|ten) cv|your name|tieu de/.test(x.gap)) continue;
        const v = viTriTrongCau(x.chu.slice(0, 900));
        if (v && (!tot || v.diem > tot.diem + 0.6)) tot = { ...v, goc: x.goc };
      }
      if (tot) Object.assign(ra, { vi_tri: tot.t, goc_vi_tri: tot.goc });
    }
  }
  if (ra.cong_ty) ra.cong_ty = chotCongTy(ra.cong_ty);
  if (!ra.cong_ty) ra.goc_cong_ty = null;
  if (ra.vi_tri) ra.vi_tri = chotViTri(ra.vi_tri);
  if (!ra.vi_tri) ra.goc_vi_tri = null;
  return ra;
}

/** Nơi làm nằm trong câu văn: chỉ giữ cụm có địa danh, không lôi cả câu chào vào ô "nơi làm". */
function gonNoi(chu) {
  const dai = chu.length > 70 || laCauVan(gap(chu));
  if (!dai) return cat(chu, 160);
  const ve = chu.split(/(?<=[,;!?()|])|(?<=\.)\s|\s[-–]\s/);
  const co = ve.map((v) => timVung(v).length > 0 || /^\s?(?:\d+[a-z]?\s|số \d|phường|quận|huyện|kcn|khu công nghiệp|p\.|q\.|đường|tòa|lầu|tầng)/i.test(v));
  const i = ve.findIndex((v) => timVung(v).length > 0);
  if (i < 0) return timVung(chu).map((v) => TEN_VUNG[v]).join(', ') || cat(chu, 160);
  let a = i;
  let b = i;
  while (a > 0 && co[a - 1]) a--;
  while (b + 1 < ve.length && co[b + 1]) b++;
  const doan = ve.slice(a, b + 1).join(' ').replace(/\s{2,}/g, ' ').trim();
  const g = gap(doan);
  // Bắt đầu sau chữ "tại", "ở", "in" gần địa danh nhất
  let bat = 0;
  for (const m of g.matchAll(/(?<![a-z])(?:tai|o|in|at|khu vuc|based in|noi lam viec)\s/g)) if (timVung(doan.slice(m.index + m[0].length)).length) bat = m.index + m[0].length;
  const ra = doan.slice(bat).replace(/^[\s(,.;:-]+|[\s),.;:!?-]+$/g, '').replace(/\s(?:nha|nhé|nhe|ạ|nè)$|\s(?:to|for|and|with|để|cho|từ)\s.*$/i, '');
  return ra.length <= 90 && ra.length > 1 ? ra : timVung(chu).map((v) => TEN_VUNG[v]).join(', ');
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
    // Trang ghi Hà Nội mà tiêu đề ghi Củ Chi: giữ cả hai để không giấu nhầm, và nhắc người dùng xem lại
    const tdVung = timVung(meta.tieu_de ?? '').filter((v) => v !== 'tu_xa');
    if (tdVung.length && !tdVung.some((v) => metaVung.includes(v))) return { chu: cat(`${sach(meta.noi_lam)} (tiêu đề ghi ${tdVung.map((v) => TEN_VUNG[v]).join(', ')})`, 160), vung: [...tdVung, ...metaVung], goc: null, lech: true };
    // Nguồn đã cho nơi làm. Tin ghi quận/huyện cụ thể hơn thì dùng để chỉnh "TP.HCM" mới sáp nhập.
    const chiTiet = hop.find((h) => h.v.length === 1 && metaVung.length === 1 && metaVung[0] === 'hcm' && ['binh_duong', 'ba_ria_vung_tau'].includes(h.v[0]));
    return { chu: chiTiet ? cat(chiTiet.c.chu, 160) : sach(meta.noi_lam), vung: chiTiet ? chiTiet.v : metaVung, goc: (chiTiet ?? hop[0])?.c.goc ?? null };
  }
  if (hop.length) return { chu: gonNoi(hop[0].c.chu.replace(/^[^:]{3,30}:\s*/, '')), vung: [...new Set(hop.flatMap((h) => h.v))], goc: hop[0].c.goc };
  if (meta.noi_lam && sach(meta.noi_lam)) return { chu: sach(meta.noi_lam), vung: [], goc: null };
  const dau = [...(meta.tieu_de ? [{ chu: meta.tieu_de, goc: null, muc: 'dau' }] : []), ...cau.filter((c, i) => i < 12 || (c.muc !== 'cong_ty' && c.muc !== 'quyen_loi'))];
  for (const c of dau) {
    if (/tru so|head office/.test(c.gap ?? '')) continue;
    const v = timVung(c.chu);
    if (v.length && v.length <= 3) return { chu: gonNoi(c.chu), vung: v, goc: c.goc };
  }
  return { chu: null, vung: [], goc: null };
}

// ---------- Yêu cầu ----------
// Chữ báo "có thì tốt" đứng TRƯỚC kỹ năng: tính từ đó tới hết vế
const COT_TRUOC = /(?:if you(?:'ve| have)|neu (?:ban |em |cac ban )?(?:da |tung )+)\s?(?:ever |already |also |previously |some )*(?:used|worked|touched|played|tried|dung|lam|biet|hoc|xai|been)\b|if you happen to|uu tien|preferred|preferabl[ey]|preference|nice[ -]to[ -]haves?|good[ -]to[ -]have|bonus(?: points?)?(?: if| for| skills?|\s?:)|extra credit(?: if| for)|(?:brownie |extra )points (?:if|for)|khong bat buoc|not (?:required|mandatory|compulsory)|desirable|desired|optional|diem cong|cong diem|loi the|ideally|even better if|(?:tot|hay|tuyet) (?:hon|nhat) (?:neu|la)/g;
// ... hoặc đứng SAU: tính ngược về đầu vế
const COT_SAU = /loi the|preferabl[ey]|preference|(?:cong|\+) (?:them )?(?:\d )?diem|diem (?:cong|\+)|\bplus\b|preferred|advantage|nice to have|good to have|khong bat buoc|not (?:strictly )?(?:required|mandatory|compulsory|essential|a must)|(?:a|big|huge|real|great|nice|definite) bonus|is an? (?:\w+ )?asset|desirable|optional|(?:cang|thi|se|la|qua|rat) (?:cang |rat |qua |that )?(?:tot|tuyet|hay|ngon|xin|quy|mung|thich|ngon lanh)\b(?! (?:roi|lam))|duoc uu tien|\bthi cang\b|\b(?:thi|se) (?:[a-z]+ ){1,2}(?:thich|quy|mung)\b|(?:co ich|huu ich|loi hon|thich hon|co loi)\b|se duoc danh gia|(?:would|will|'d) be (?:a |an |very |really |so |even )*(?:great|nice|helpful|good|useful|ideal|awesome|lovely|better|appreciated|welcome|beneficial|fantastic|cool)|(?:is|are) (?:highly |much |also |more than )?(?:welcome|appreciated|helpful|beneficial)|even better|(?:khong|chua) (?:co|biet|dung|thao|ranh|gioi)?[a-z ]{0,14}(?:cung|van) (?:duoc|khong sao|ok|oke|okay|on|nhan)|khong sao|no worries|don't worry if|(?:will|would|also|can|really|definitely) help(?!s? (?:us|the|with|you))\b|\bhelps\b(?=\W*$)/g;
const BO_QUA = /khong (?:can|yeu cau|doi hoi)|(?:no|without) (?:prior )?(?:experience|knowledge)|se duoc (?:dao tao|huong dan)|duoc (?:dao tao|huong dan|hoc)|will be trained|training (?:will be )?provided/;
const DOI = /yeu cau|thanh thao|su dung (?:tot|thanh thao|duoc|co ban)|co kha nang|kha nang|ky nang|biet |hieu biet|co kien thuc|proficien|knowledge|skills?\b|ability|able to|familiar|experience|required|must|fluent|good (?:at|command|in)|strong|giao tiep|tot nghiep|sinh vien|excellent|competent|can than|bat buoc|can (?:ban|nguoi|co|biet)\b|should (?:know|have|be)|chi can|la du\b|you(?:'ll| will)? (?:know|need|have)|(?:dieu|thu|cai|nguoi) [a-z ]{0,20}(?:can|tim|muon|mong)\b|what we (?:really |actually )?(?:need|want)|\b(?:phai|doi hoi|quen (?:voi|dung)|ranh|dung duoc)\b|\b(?:need|want|expect)s?\b|comfortable|comfortable (?:with|using)/;
const CHUYEN_NGANH = /nganh|major|degree|student|bachelor|sinh vien|tot nghiep|graduate|field of|studying|undergraduate|specializ|faculty|khoa /;
const NHAN_THONG_TIN = /^(?:dia diem|noi lam|thoi gian|luong|muc luong|so luong|hinh thuc|han nop|han chot|deadline|location|salary|working (?:time|hours?)|email|lien he|website|cap bac|nganh nghe|gioi tinh|do tuoi|loai hinh|job type|level|quantity|department|phong ban|report(?:s|ing)? to|duration|ngay dang|kinh nghiem|so nam kinh nghiem|years? of experience|tu khoa|gio lam)\b[^:]{0,30}:/;
const DIEU_KIEN = /sinh vien|student|tot nghiep|graduat|nganh|major|degree|bachelor|gpa|ngay\/tuan|days?\/? ?(?:per|a)? ?week|thang|months?|full[ -]?time|toan thoi gian|part[ -]?time|do tuoi|gioi tinh|nam \/ nu|cam ket|commit|internship|thuc tap|available|enrolled|cong dan|citizen|chuyen can|di lam|tuoi/;
const VE = /[,;()]|\bva\b|\band\b|\bbut\b|\bnhung\b/g;
const DONG_TU = /(?:biet|co kinh nghiem|kinh nghiem|co kien thuc|kien thuc|co the|co chung chi|su dung|thanh thao|hieu biet|hieu|co ky nang|knowledge|experience|familiar\w*|proficien\w*|understanding|good|fluen\w*|ability|exposure|skills?|certificat\w*|having)\b/g;

const HET_VE = /[;.]\s|\bnhung\b|\bbut\b|\bbat buoc\b|(?<!not )\b(?:must|required)\b/;
const DAU_NEU = /(?:^|[\s,;(])(?:neu|if|ai|ban nao|bn nao|ung vien nao|anyone|those who|candidates? (?:with|who))\s/g;

/** Những đoạn trong câu chỉ là "có thì tốt". Trả về [[tu, den]]. */
function vungCot(g) {
  const ra = [];
  for (const m of g.matchAll(COT_TRUOC)) {
    const tu = m.index;
    const sau = tu + m[0].length;
    // Đứng cuối vế, hoặc sau "là", "is": đó là kiểu đứng sau, xét ở dưới
    if (/^\s*(?:$|[.,;)\]!])/.test(g.slice(sau)) || /(?:la|a|an|highly|strongly|is|are|se duoc|duoc|la mot|but|nhung|,) $/.test(g.slice(Math.max(0, tu - 9), tu)) && !/^(?:uu tien|nice|good|bonus|ideally|preferabl|even|extra|brownie|if|neu)/.test(m[0])) continue;
    if (/(?:duoc|se duoc|is|are) $/.test(g.slice(Math.max(0, tu - 8), tu))) continue;
    // "Tiếng Trung không bắt buộc nhưng...": thứ được nói tới đứng trước, để phần sau xét
    if (/^khong bat buoc|^not /.test(m[0]) && /\p{L}{2}[^.;,(]*$/u.test(g.slice(0, tu))) continue;
    if (/^khong bat buoc|^not /.test(m[0]) && !/^[^,;]{0,25}(?:nhung|but|:|co|biet)/.test(g.slice(sau))) continue;
    const het = g.slice(sau).search(HET_VE);
    ra.push([tu, het < 0 || /^(?:khong bat buoc|not )/.test(m[0]) ? g.length : sau + het]);
  }
  for (const m of g.matchAll(COT_SAU)) {
    let het = m.index;
    // "It would be helpful if you speak Japanese": điều được khen nằm phía sau
    const nua = /^,?\s(?:if|neu|khi|to have|to know)\s/.exec(g.slice(het + m[0].length));
    if (nua && !/\p{L}{3}.*,/u.test(g.slice(0, het))) {
      ra.push([het, g.length]);
      continue;
    }
    if (ra.some(([a, b]) => het >= a && het < b)) continue;
    // "SAP (có thì tốt)": trong ngoặc chỉ có lời khen, phần được khen nằm trước ngoặc
    const mo = g.lastIndexOf('(', het);
    const trongNgoac = mo >= 0 && !g.slice(mo, het).includes(')');
    if (trongNgoac && /^\((?:co|la|neu co|is|a|an|not|\s)*$/.test(g.slice(mo, het))) het = mo;
    const truoc = g.slice(0, het);
    let bat = -1;
    for (const d of truoc.matchAll(DAU_NEU)) bat = d.index;
    if (bat < 0) for (const d of truoc.matchAll(DONG_TU)) if (/(?:^|[,;(.]|\bva|\band|\bbut|\bnhung)\s*(?:co |a |an |basic |any |some |prior |previous |them )*$/.test(truoc.slice(0, d.index))) bat = d.index;
    if (bat < 0) bat = Math.max(0, truoc.lastIndexOf(';'), truoc.lastIndexOf('. '), truoc.lastIndexOf(' nhung '), truoc.lastIndexOf(' but '), trongNgoac && het > mo ? mo : 0);
    if (/khong sao|cung|van |no worries/.test(m[0])) bat = Math.max(bat, truoc.lastIndexOf(','));
    // "Python thì tuỳ, biết thì tốt": vế có lời khen không nêu tên gì, điều được khen nằm ở vế trước
    if (bat > 0 && /^[\s,;(]*(?:(?:neu|if|ai|co|biet|dung duoc|lam duoc|you|do|know|have|it|them|that|no|thi|la|cung)[\s,]*)*$/.test(g.slice(bat, het))) bat = Math.max(0, truoc.lastIndexOf('. ', bat - 1), truoc.lastIndexOf(';', bat - 1), truoc.lastIndexOf(',', bat - 3));
    // "Yêu cầu tiếng Anh, tiếng Nhật là lợi thế": trước dấu phẩy đã là đòi hỏi. "Biết SAP, Oracle là lợi thế" thì cả hai là lợi thế.
    // "dùng được Excel, còn AutoCAD thì không bắt buộc": chữ "còn" mở vế mới
    for (const d of truoc.matchAll(/[,;]\s(?:con|rieng|while|whereas|as for)\s/g)) if (d.index > bat) bat = d.index;
    const phay = truoc.lastIndexOf(',');
    if (phay > bat && (het === mo || /yeu cau|\bcan\b|\bmust\b|\bneed|required|thanh thao|bat buoc|la du\b|should/.test(truoc.slice(bat, phay)))) bat = phay;
    ra.push([bat, m.index + m[0].length]);
  }
  return ra;
}

/** Bài đăng ngắn không chia mục mà nhắc tên phần mềm hay ngoại ngữ thì gần như luôn là đòi hỏi. */
const nhacCongCu = (c, g) => timTrongCau(c.chu, g).some((k) => ['cong_cu', 'ngoai_ngu'].includes(kyNang(k.id).nhom) && k.id !== 'tieng_viet');

function docYeuCau(cau) {
  const coMuc = cau.some((c) => c.muc === 'yeu_cau' && !c.tieuDe);
  const theoKn = new Map();
  const cauRieng = [];
  let nhomHoac = 0;
  for (const c of cau) {
    if (c.tieuDe || c.gap.length < 3) continue;
    const g = c.gap;
    const trongMuc = c.muc === 'yeu_cau' || c.muc === 'co_thi_tot';
    const cot = vungCot(g);
    let chiCot = false; // câu ngoài mục Yêu cầu: chỉ lấy phần nói rõ là "có thì tốt"
    if (!trongMuc) {
      if (c.muc === 'quyen_loi' || c.muc === 'cong_ty' || c.muc === 'cach_nop') continue;
      if (cot.length) chiCot = coMuc || !(DOI.test(g) || (c.muc === 'dau' && nhacCongCu(c, g)));
      else {
      if (coMuc || c.muc === 'mo_ta' ? !/yeu cau (?:ung vien|phai|biet|thanh)|bat buoc|(?:phai|can) (?:biet|ranh|co kha nang|thanh thao|su dung|dung duoc)|you (?:must|need to|should)|what we (?:really )?need|(?:is|are) (?:required|a must)|must have/.test(g) : !DOI.test(g) && !(c.muc === 'dau' && nhacCongCu(c, g))) continue;
      if (coMuc && c.muc === 'dau') continue;
      }
    }
    if (NHAN_THONG_TIN.test(g) || /^(?:han|thoi han|ngay cuoi)\s(?:nop|nhan|chot|cuoi|ung tuyen|dang ky)|^(?:deadline|cach (?:nop|ung tuyen)|(?:nop|gui) (?:cv|ho so)|how to apply|apply (?:by|before|via|now))/.test(g)) continue;
    const kn = timTrongCau(c.chu, g);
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
      if (chiCot && !tot) continue;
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
      cauRieng.push({ chu: cat(c.chu, 200), loai: c.muc === 'co_thi_tot' || (cot.length && cot[0][0] < 5) ? 'co_thi_tot' : 'bat_buoc', ky_nang: null, nhom: laDk ? 'dieu_kien' : 'mem', goc: c.goc, thu: theoKn.size + cauRieng.length });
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
export function docTin(caTrang, meta = {}, homNay) {
  const chu = boTinKhac(caTrang);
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
  if (noi.lech) p.canh_bao.push(`Nơi làm chưa khớp: ${noi.chu}. Bạn xem lại tin gốc.`);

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
    p.canh_bao = p.canh_bao.filter((c) => !/^Tin (?:có nhắc ngày|nói hạn là)/.test(c));
    if (p.han_nop.ngay && p.han_nop.ngay !== han) p.canh_bao.push(`Trang tuyển dụng ghi hạn ${hienNgay(han)} nhưng trong tin ghi ${p.han_nop.chu}. Xem lại tin gốc.`);
    // Trong tin ghi sớm hơn và chưa qua thì theo ngày sớm hơn, để không lỡ.
    if (p.han_nop.ngay === han) p.han_nop.kieu = 'ro';
    else if (!(p.han_nop.ngay && p.han_nop.kieu === 'ro' && p.han_nop.ngay < han && p.han_nop.ngay >= homNay)) {
      p.han_nop = { ngay: han, kieu: 'ro', chu: hienNgay(han) };
      p.goc.han_nop = `Trang tuyển dụng ghi hạn nộp: ${hienNgay(han)}`;
    }
  }
  if (Number.isFinite(so_thang) && so_thang > 0 && so_thang <= 24) p.thoi_gian.so_thang = so_thang;
  if (Number.isInteger(ngay_tuan) && ngay_tuan >= 1 && ngay_tuan <= 7) Object.assign(p.thoi_gian, { ngay_tuan, buoi_tuan: null });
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
