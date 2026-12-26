// CV (chữ dán hoặc .docx) -> việc nháp để người dùng tick. Chạy hết trên máy, không lưu gì cho tới khi người dùng bấm lưu.
import { sach, cat, linkSach } from '../loi/chu.js';
import { gap, chuanDong } from '../doc/cau.js';
import { timKyNang, kyNang } from '../doc/ky-nang.js';

const DAI = 100_000;
const NHIEU_NHAT = 60;

// Tên mục, tiếng Việt và tiếng Anh. CV song ngữ hay ghi "KINH NGHIỆM / EXPERIENCE".
const MUC = [
  ['viec', /kinh nghiem|du an|do an|hoat dong|thuc tap|cong viec|thanh tich|tinh nguyen|ngoai khoa|nghien cuu|bai tap lon|experience|employment|projects?|activit|work history|internships?|volunteer|extracurricular|research|leadership|achievements?/],
  ['ky_nang', /ky nang|cong cu|phan mem|tin hoc|ngoai ngu|ngon ngu|chung chi|chung nhan|bang cap|skills?|tools?|software|languages?|certificat|competenc|technical/],
  ['hoc', /hoc van|trinh do|qua trinh hoc|education|academic|coursework|mon hoc/],
  ['bo', /thong tin (?:ca nhan|lien he)|lien he|muc tieu|gioi thieu|so thich|nguoi (?:tham chieu|gioi thieu)|tham chieu|giai thuong|danh hieu|personal|contact|objective|summary|profile|about me|interests?|hobbies|references?|awards?|honou?rs?/],
];
const TU_MUC = new Set('kinh nghiem du an do an hoat dong thuc tap cong viec lam thanh tich tinh nguyen ngoai khoa nghien cuu bai tap lon mon hoc tieu bieu ca nhan nhom noi bat da tham gia lien quan chuyen ky nang cung mem cong cu phan mem tin hoc van phong ngoai ngu ngon chung chi nhan bang cap hoc van trinh do qua trinh thong tin lien he muc tieu nghe nghiep gioi thieu ban than so thich nguoi tham chieu giai thuong danh hieu va cac khac cua toi experience employment project projects activity activities work history internship internships volunteer volunteering extracurricular research leadership achievement achievements skill skills tool tools software language languages certificate certificates certification certifications competency competencies technical education academic background coursework relevant personal contact objective objectives career professional summary profile about me interest interests hobby hobbies reference references award awards honor honors honours and other others key selected soft hard information the my computer'.split(' '));

const GACH = /^\s*(?:[-–—•●▪■◆♦✔✅☑➤►▶★✦➢❖◾·*+o]|\d{1,2}[.)])\s+/u;
const EMAIL = /[\p{L}\d._%+-]{1,64}@[\p{L}\d.-]{1,100}\.[a-z]{2,12}/giu;
const LINK = /\b(?:https?:\/\/|www\.)[^\s<>"')\]]{2,500}/gi;
const LINK_HO_SO = /(?:linkedin|facebook|fb|zalo|instagram|github|behance)\.(?:com|me|net)\/[^\s|,;]{1,120}/gi;
const SDT = /(?<![\d.,/])(?:\(?\+84\)?|\(?0\d{1,3}\)?)(?:[\s.\-()]{0,3}\d){6,9}(?![\d/])/g;
const laSdt = (s) => {
  const so = s.replace(/\D/g, '');
  // "09.2025 - 2026" là ngày tháng, không phải số điện thoại
  return so.length >= 9 && so.length <= 12 && !/(?<!\d)(?:0?[1-9]|1[0-2])[\s.-]{1,3}20[0-3]\d(?!\d)/.test(s);
};
const RIENG = /(?:ngay sinh|sinh ngay|date of birth|\bdob\b|gioi tinh|gender|dia chi|address|dien thoai|\bsdt\b|\bphone\b|\bmobile\b|\btel\b|e-?mail|mssv|ma so sinh vien|student id|ho (?:va )?ten|full name|cccd|cmnd|tinh trang hon nhan|quoc tich|nationality|marital)\s{0,2}[:.|]/;
const MOC = '(?:(?:early|mid|late|spring|summer|fall|autumn|winter|đầu|giữa|cuối|dau|giua|cuoi)[ -](?:năm |nam )?)?(?:(?:(?:0?[1-9]|1[0-2])\\s?[/.-]|(?:tháng|thang|t)\\s?(?:0?[1-9]|1[0-2])\\s?[/.,-]?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,6}\\.?,?)\\s?)?20[0-3]\\d';
const THOI_GIAN = new RegExp(`(?<![\\p{L}\\d])(?:${MOC}(?:\\s?(?:-|–|—|to|den|đến|~|→)\\s?(?:${MOC}|nay|hien tai|hiện tại|present|now))?|(?:hoc ky|học kỳ|semester)\\s\\d)(?!\\d)`, 'iu');
const DONG_TU = /^(?:da |duoc )?(?:lap|tinh|xay dung|phan tich|thiet ke|theo doi|ho tro|thuc hien|lam|viet|tong hop|thu thap|khao sat|du bao|toi uu|cai tien|to chuc|quan ly|phoi hop|nhap|xu ly|soan|tham gia|de xuat|kiem|so sanh|trinh bay|ve|do(?! an)|mo phong|dung|su dung|ung dung|lien he|tim|dat|sap xep|giam|tang|hoan thanh|dam nhan|phu trach|nghien cuu|danh gia|len|chuan bi|cap nhat|ban|tu van|dieu phoi|built|created|developed|designed|analy[sz]ed|managed|led|supported|assisted|prepared|collected|calculated|conducted|coordinated|improved|reduced|increased|optimi[sz]ed|implemented|organi[sz]ed|wrote|forecast(?:ed)?|used|performed|monitored|tracked|maintained|updated|researched|compared|proposed|presented|collaborated|participated|worked|handled|achieved|automated|modell?ed|simulated|evaluated|identified)\b/;
const NHOM = /\bnhom\b(?! [a-z]\b)|\bteam\b|\bgroup\b|cung (?:cac )?ban|thanh vien/;
const CO_AI = /chatgpt|chat gpt|copilot|gemini|\bclaude\b|(?:nho|co|dung|voi|bang) (?:su )?(?:ho tro (?:cua )?)?ai\b|ai[- ](?:ho tro|assisted)/;

function laTieuDe(dong) {
  if (dong.length > 70 || GACH.test(dong)) return null;
  const g = gap(dong).replace(/[^a-z0-9&/ ]+/g, ' ').replace(/ +/g, ' ').trim();
  if (!g || /\d{3}/.test(g)) return null;
  const tu = g.split(/[ /&]+/).filter((t) => t && !/^(?:\d{1,2}|i{1,3}|iv|vi{0,3})$/.test(t));
  if (!tu.length || tu.length > 9 || !tu.every((t) => TU_MUC.has(t))) return null;
  return MUC.find(([, re]) => re.test(g))?.[0] ?? null;
}

const SO_DON_VI = /(?:(?:giảm|tăng|tiết kiệm|đạt|hơn|khoảng|trên|dưới|top|reduced by|increased by|over|about)\s)?(?:[~≈]\s?)?(?:(?:VND|USD|EUR|US\$|\$|€)\s?)?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?(?:\s?[%+])?(?:\s?(?:triệu|tỷ|nghìn|ngàn|million|billion|tr|bn|[MKB])(?![\p{L}\d]))?(?:\s?(?:VND|USD|đồng|đ)(?![\p{L}\d]))?(?:\s[\p{L}]{1,12}(?![\p{L}])){0,2}/giu;
const NGAT = new Set('trong cho tu den va voi cua tai o la bang de theo tren duoi co duoc in for from to and with of at on by the a an using within per sang giua ve so nhu cung khi thi nhom xuong len con thanh vs versus or hoac than compared which'.split(' '));
/** Con số có thật trong câu, kèm một hai chữ đứng sau cho biết đếm cái gì. */
export function laySoLieu(chu) {
  const s = chu.slice(0, 1500).replace(new RegExp(THOI_GIAN.source, 'giu'), (m) => ' '.repeat(m.length));
  const ra = [];
  for (const m of s.matchAll(SO_DON_VI)) {
    if (/[\p{L}\d]/u.test(s[m.index - 1] ?? ' ')) continue; // "A4", "T6", "N2"
    const tu = m[0].trim().split(/\s+/);
    const iSo = tu.findIndex((t) => /\d/.test(t));
    const dung = tu.findIndex((t, i) => i > iSo && NGAT.has(gap(t)));
    const c = (dung > 0 ? tu.slice(0, dung) : tu).join(' ').replace(/[.,]$/, '');
    if (/^\d$/.test(c)) continue; // số lẻ trơ trọi không nói lên gì
    if (!ra.includes(c)) ra.push(c);
    if (ra.length >= 5) break;
  }
  return ra.join(', ');
}

/** Bỏ email, số điện thoại, link hồ sơ và tên chủ CV khỏi một dòng. */
function boRieng(s, ten) {
  let t = s.replace(EMAIL, ' ').replace(LINK_HO_SO, ' ').replace(SDT, (m) => (laSdt(m) ? ' ' : m));
  if (ten) t = t.replaceAll(ten, ' ');
  return t.replace(/\s{2,}/g, ' ').replace(/^[\s|,;:–]+|[\s|,;:–-]+$/g, '').trim();
}

const laTen = (s) => {
  const tu = s.split(' ');
  return tu.length >= 2 && tu.length <= 6 && s.length <= 45 && tu.every((t) => /^\p{Lu}[\p{L}'’]*$/u.test(t)) && !laTieuDe(s) && !/\b(?:cv|resume|curriculum|vitae|so yeu|ly lich|ho so|intern|thuc tap|sinh vien|student)\b/.test(gap(s)) && !timKyNang(s).length;
};

/** "Excel, Power BI, tiếng Anh IELTS 6.0" là kể kỹ năng, không phải một việc đã làm. */
const chiKeKyNang = (s) => s.split(/[,;|/•]+/).filter((x) => x.trim()).every((x) => x.trim().length < 40 && !DONG_TU.test(gap(x).trim()) && timKyNang(x).some((id) => ['cong_cu', 'ngoai_ngu', 'mem'].includes(kyNang(id).nhom)));

/** Tên việc ngắn gọn từ một gạch đầu dòng dài. */
function gonTen(s) {
  if (s.length <= 110) return s.replace(/[.;,]$/, '');
  const k = s.slice(0, 110);
  const n = Math.max(k.lastIndexOf(', '), k.lastIndexOf('; '), k.lastIndexOf('. '), k.lastIndexOf(' ('), k.lastIndexOf(': '));
  return (n > 35 ? k.slice(0, n) : `${k.slice(0, Math.max(k.lastIndexOf(' '), 60))}…`).trim();
}

/**
 * @param {string} chuTho
 * @returns {{viec: {ten, mo_ta, so_lieu, bang_chung, kieu, ky_nang}[], ky_nang: string[], bo_qua: string[]}}
 */
export function nhapCv(chuTho) {
  const dong = sach(String(chuTho ?? '').slice(0, DAI)).split('\n').map((d) => cat(chuanDong(d).trim(), 1200)).filter(Boolean);
  const viec = [];
  const daCo = new Set();
  const kn = new Set();
  const boQua = [];
  let rieng = 0;
  const coMuc = dong.some((d) => laTieuDe(d) === 'viec');
  let muc = coMuc ? 'dau' : 'viec';
  const ten = dong.slice(0, 6).find(laTen) ?? null;
  let me = null; // dòng đầu của một dự án/nơi làm: {chu, tg, coGach, dong}

  const chot = () => {
    if (me && !me.coGach && chiKeKyNang(me.chu)) for (const id of timKyNang(me.chu)) kn.add(id);
    else if (me && !me.coGach) them(me.chu, me.link ? { link: me.link } : null);
    me = null;
  };
  function them(chu, trong) {
    const s = boRieng(chu, ten).replace(/[[\]]/g, '').replace(/\s{2,}/g, ' ').trim(); // [ ] là chỗ người viết đánh dấu để điền
    if (s.length < 8 || !/\p{L}{2}/u.test(s)) return;
    const link = linkSach((s.match(LINK) ?? [])[0] ?? null) ?? trong?.link;
    const khongLink = s.replace(LINK, ' ').replace(/\s{2,}/g, ' ').replace(/[\s,;:|]+$/, '').trim() || s;
    const t = cat(gonTen(khongLink), 200);
    if (daCo.has(gap(t))) return;
    if (viec.length >= NHIEU_NHAT) return void boQua.push(cat(khongLink, 160));
    daCo.add(gap(t));
    const kem = trong?.chu ? [`Trong: ${trong.chu}`, trong.tg].filter(Boolean).join(', ') : '';
    const g = gap(`${khongLink} ${trong?.chu ?? ''}`);
    const k = timKyNang(khongLink).filter((id) => kyNang(id).nhom !== 'dieu_kien');
    viec.push({
      ten: t,
      mo_ta: cat([t.length < khongLink.replace(/[.;,]$/, '').length ? khongLink : '', kem].filter(Boolean).join('\n'), 1500),
      so_lieu: cat(laySoLieu(khongLink), 300),
      bang_chung: link ?? '',
      kieu: CO_AI.test(g) ? 'ai_ho_tro' : NHOM.test(g) ? 'nhom' : 'chua_ro',
      ky_nang: k,
    });
    for (const id of k) kn.add(id);
  }

  for (const [i, d] of dong.entries()) {
    const td = laTieuDe(d);
    if (td) {
      chot();
      muc = td;
      continue;
    }
    if (d === ten) {
      rieng++;
      continue;
    }
    // "Kỹ năng: Excel, SQL" ngay trên một dòng
    const hai = d.indexOf(':');
    if (hai > 0 && hai < 45 && laTieuDe(d.slice(0, hai).replace(GACH, '')) === 'ky_nang') {
      for (const id of timKyNang(d.slice(hai + 1))) kn.add(id);
      continue;
    }
    const s = boRieng(d, ten);
    if (RIENG.test(gap(d)) || (s.length < d.length * 0.6 && s.length < 40)) {
      rieng++;
      continue;
    }
    const than = s.replace(GACH, '').trim();
    const g = gap(than);
    if (muc === 'ky_nang') {
      const co = timKyNang(than);
      for (const id of co) kn.add(id);
      if (!co.length) boQua.push(cat(than, 160));
    } else if (muc === 'viec') {
      const dongTu = DONG_TU.test(g);
      // Dòng kể việc ("Lập bảng...", "Built a...") là việc dù không có gạch; không bao giờ là tên dự án
      const laDauMuc = !GACH.test(d) && GACH.test(dong[i + 1] ?? '') && than.length < 120; // dòng trơn ngay trên một loạt gạch
      if (GACH.test(d) || (dongTu && than.length > 12 && !laDauMuc)) {
        if (me) me.coGach = true;
        them(than, me);
        continue;
      }
      const tg = THOI_GIAN.exec(than)?.[0].trim() ?? null;
      const conLai = than.replace(THOI_GIAN, ' ').replace(/\(\s*\)/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s|,;:–-]+|[\s|,;:–(-]+$/g, '').trim();
      if (!conLai) {
        if (me) me.tg ??= tg; // dòng chỉ có thời gian
        continue;
      }
      // Dòng thứ hai của cùng một mục ("Vai trò: ...", "Công ty X") thì ghép vào dòng đầu
      if (me && !me.coGach && me.dong < 2 && !me.tg && conLai.length < 90 && !laDauMuc && !chiKeKyNang(conLai)) {
        me.chu = `${me.chu}, ${conLai}`;
        me.tg = tg;
        me.dong++;
        continue;
      }
      chot();
      const link = linkSach((conLai.match(LINK) ?? [])[0] ?? null);
      me = { chu: link ? conLai.replace(LINK, ' ').replace(/[\s,;:|]+$/, '') : conLai, tg, link, coGach: false, dong: 1 };
    } else if (muc === 'hoc' && (GACH.test(d) ? DONG_TU.test(g) || /do an|bai tap lon|project/.test(g) : /^(?:do an|bai tap lon|capstone|final project)/.test(g))) {
      them(than, null); // phần học vấn vẫn có thể có đồ án làm thật
    } else {
      if (muc !== 'hoc') for (const id of timKyNang(than)) if (['cong_cu', 'ngoai_ngu'].includes(kyNang(id).nhom)) kn.add(id);
      boQua.push(cat(than, 160));
    }
  }
  chot();
  if (rieng) boQua.unshift(`${rieng} dòng có tên hoặc thông tin liên hệ, app không lấy`);
  return { viec, ky_nang: [...kn].filter((id) => kyNang(id).nhom !== 'dieu_kien'), bo_qua: boQua.filter(Boolean).slice(0, 80) };
}
