// Bỏ thông tin cá nhân khỏi chữ trước khi đưa cho AI. Thà bỏ nhầm vài chữ còn hơn lọt tên hay số điện thoại.
import { sach } from '../loi/chu.js';

const EMAIL = /[\p{L}\d][\p{L}\d._%+-]{0,63}\s?(?:@|\(at\)|\[at\]|\(a còng\)|at(?=\s[\p{L}\d]{2,30}\s(?:dot|chấm)\s))\s?[\p{L}\d][\p{L}\d.-]{0,100}(?:\.|\s?\(dot\)\s?|\s(?:dot|chấm)\s)[a-z]{2,12}/giu;
const LINK = /\b(?:https?:\/\/|www\.)[^\s<>"')\]]{2,500}|(?<![\p{L}\d@.])(?:[a-z\d-]{1,40}\.){1,4}(?:com|vn|net|org|io|dev|me|app|info|edu|gov|co|site|page|link|gle|ly|xyz|ai)\b(?:\/[^\s<>"')\]]{0,400})?/giu;
const TEN_CONG_CU = /^draw\.io$/i; // công cụ có tên giống tên miền
// +84 912 345 678, 0912.345.678, (028) 3812 3456
const SDT = /(?<![\d.,])(?:\(?\+?84\)?|\(?0\d{0,3}\)?)(?:[\s.\-()]{0,3}\d){7,10}(?!\d)/g;
const MA_SO = /(?:mssv|msv|mã (?:số )?(?:sinh viên|sv)|ma (?:so )?(?:sinh vien|sv)|student (?:id|code|no\.?)|cccd|cmnd|căn cước|can cuoc|hộ chiếu|ho chieu|passport)(?:\s?(?:số|so|no\.?|number))?\s{0,2}[:#-]?\s{0,2}[a-z]{0,4}\d[\w-]{4,18}/giu;
// Mã sinh viên trần: B2212345, ILIU21001, 20110123. Năm và số lượng thường (1200, 2026) không dính.
const MA_TRAN = /(?<![\p{L}\d.,])(?:[A-Za-z]{1,8}\d{5,10}|(?:1[5-9]|2\d)\d{5,8})(?![\p{L}\d])/gu;
// Ngày đủ ngày tháng năm, năm sinh của người đi học hay đi làm
const NGAY_SINH = /(?<!\d)(?:0?[1-9]|[12]\d|3[01])\s?[/.-]\s?(?:0?[1-9]|1[0-2])\s?[/.-]\s?(?:19[5-9]\d|200\d|201[0-2])(?!\d)|(?<!\d)(?:19[5-9]\d|200\d|201[0-2])-\d{2}-\d{2}(?!\d)/g;
const SO_DAI = /(?<![\d.,])\d{9,14}(?![\d.,]?\d)/g;
const SINH = /(?:ngày sinh|ngay sinh|sinh ngày|sinh ngay|date of birth|\bdob\b|birthday)\s{0,2}[:-]?\s{0,2}[\d][\d/.\-\s]{5,12}/giu;
const TU_HOA = "[\\p{Lu}][\\p{L}'’]{0,14}";
const DIA_CHI = new RegExp(
  [
    `(?:địa chỉ|dia chi|address|nơi ở|noi o|thường trú|thuong tru|tạm trú|tam tru)\\s{0,2}[:-]\\s{0,2}[^\\n;]{3,160}`,
    `(?<![\\p{L}\\d])(?:số\\s|so\\s|No\\.?\\s)?\\d{1,4}[A-Za-z]?(?:\\/\\d{1,4}[A-Za-z]?){0,4},?\\s(?:(?:đường|duong|phố|pho|ngõ|ngo|hẻm|hem|Đường|Phố|Ngõ|Hẻm)\\s)(?:[\\p{Lu}\\d][\\p{L}\\d]{0,14}\\s?){1,5}`,
    `(?<![\\p{L}\\d])\\d{1,4}[A-Za-z]?(?:\\/\\d{1,4}[A-Za-z]?){1,4}\\s(?:${TU_HOA}\\s?){1,5}`,
    `(?<![\\p{L}\\d])\\d{1,4}\\s(?:${TU_HOA}\\s){1,4}(?:Street|Road|St\\.|Ward|District)`,
    `(?<!\\p{L})(?:phường|phuong|xã|khu phố|khu pho|kp|tổ dân phố|quận|quan|huyện|huyen|thị trấn|ấp|Phường|Phuong|Xã|Khu phố|KP|P\\.|Q\\.|Quận|Quan|Huyện|Huyen|Thị trấn|Ấp)\\s?(?:\\d{1,2}(?!\\d)|${TU_HOA}(?:\\s${TU_HOA}){0,3})`,
    `(?:Ward|District)\\s\\d{1,2}`,
  ].join('|'),
  'gu',
);
const HO = 'Nguyễn|Nguyen|NGUYỄN|NGUYEN|Trần|Tran|TRẦN|TRAN|Lê|LÊ|Phạm|Pham|PHẠM|PHAM|Hoàng|Hoang|HOÀNG|HOANG|Huỳnh|Huynh|HUỲNH|HUYNH|Vũ|VŨ|Võ|VÕ|Đặng|ĐẶNG|Bùi|Bui|BÙI|BUI|Đỗ|ĐỖ|Hồ|HỒ|Ngô|NGÔ|Dương|Duong|DƯƠNG|DUONG|Lý|LÝ|Đinh|Dinh|ĐINH|DINH|Trương|Truong|TRƯƠNG|TRUONG|Đoàn|Doan|ĐOÀN|DOAN|Lương|Luong|LƯƠNG|LUONG|Trịnh|Trinh|TRỊNH|TRINH|Đào|ĐÀO|Tô|TÔ|Lâm|LÂM|Tạ|TẠ|Tống|TỐNG|Quách|Quach|QUÁCH|QUACH|Diệp|Diep|DIỆP|DIEP|Kiều|Kieu|KIỀU|KIEU|Tăng|Tang|TĂNG|TANG|Lưu|Luu|LƯU|LUU|Triệu|Trieu|Nghiêm|Nghiem|Vương|Vuong|VƯƠNG|VUONG|Khổng|Khong|Phùng|Phung|PHÙNG|PHUNG|Mạc|Âu|Tôn|Hứa|Bạch|Đàm';
// Họ trùng với chữ hay gặp ("To Improve", "Cao Đẳng", "Hà Nội"): đòi thêm một chữ viết hoa nữa
const HO_LAN = 'Do|DO|To|TO|La|LA|Van|Ta|TA|Ha|HA|Ho|HO|Dam|Lam|LAM|Au|Mac|Tu|Chu|CHU|Lai|Luc|Ton|Tong|Dang|DANG|Dao|DAO|Mai|MAI|Vo|VO|Vu|VU|Le|LE|Ly|LY|Ngo|NGO|Phan|PHAN|Hua|Ong|Ông|Bach|Giang|Quang|Ninh|Văn|Từ|Viên|Vien|Lại|Tiêu|Tieu|Thạch|Thach|Lục|Nông|Nong|Cao|CAO|Châu|CHÂU|Chau|CHAU|Thai|THAI|Thái|THÁI|Hà|HÀ';
const TEN_NGUOI = new RegExp(`(?<![\\p{L}\\d])(?:(?:${HO})(?:\\s${TU_HOA}){1,4}|(?:${HO_LAN})(?:\\s${TU_HOA}){2,4})(?![\\p{L}])`, 'gu');
// "Họ tên: X", "tôi là X", "GVHD: ThS. X", "cùng bạn X", "với chị X"
const GIOI_THIEU = new RegExp(
  `((?<![\\p{L}])(?:[Hh]ọ (?:và )?tên|[Hh]o (?:va )?ten|HỌ (?:VÀ )?TÊN|[Ff]ull ?[Nn]ame|[Nn]ame|[Tt]ên(?: em| tôi| mình)?(?: là)?|(?:[Tt]ôi|[Ee]m|[Mm]ình|TÔI|EM) (?:tên )?là|[Mm]y name is|GVHD|[Gg]iảng viên(?: hướng dẫn)?|[Hh]ướng dẫn bởi|[Ss]upervis(?:or|ed by)|[Mm]entor|[Tt]hầy|[Cc]ô|(?<!iếng )(?<!ieng )[Aa]nh|[Cc]hị|[Bb]ạn|Mr\\.?|Ms\\.?|Mrs\\.?|(?:PGS|GS|TS|ThS|KS|CN)\\.?)\\s{0,2}[:.-]?\\s{0,2}(?:(?:PGS|GS|TS|ThS|KS|Mr|Ms|Mrs|Dr)\\.?\\s{0,2}){0,3})(${TU_HOA}(?:\\s${TU_HOA}){0,4})`,
  'gu',
);

// Tên gõ thường không nhãn ("làm cùng nguyễn hư cấu"): chỉ bắt được họ không trùng chữ thường nào khác
const TEN_THUONG = /(?<![\p{L}\d])(?:nguyễn|huỳnh|nguyen(?!\s(?:lieu|vat|nhan|tac|ly|ban|tu|kho|phu|tem|chiec|khoi|to|mau|ngay|gia))|huynh)(?:\s\p{Ll}{1,7}){1,3}/gu;

/**
 * @param {string} s
 * @param {string[]} ten những tên đã biết chắc (vd dòng đầu của CV)
 */
export function anDanh(s, ten = []) {
  let t = sach(s);
  for (const n of ten) {
    const k = sach(n);
    if (k.length >= 4) t = t.replaceAll(new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'), 'giu'), '[tên]');
  }
  return t
    .replace(EMAIL, '[email]')
    .replace(LINK, (m) => (TEN_CONG_CU.test(m) ? m : '[link]'))
    .replace(SINH, '[ngày sinh]')
    .replace(NGAY_SINH, '[ngày sinh]')
    .replace(MA_SO, '[mã số]')
    .replace(SDT, '[số điện thoại]')
    .replace(SO_DAI, '[số]')
    .replace(MA_TRAN, '[mã số]')
    .replace(DIA_CHI, '[địa chỉ]')
    .replace(GIOI_THIEU, '$1[tên]')
    .replace(TEN_NGUOI, '[tên]')
    .replace(TEN_THUONG, '[tên]');
}

/** Còn thứ gì trông như thông tin cá nhân không. Dùng làm chốt cuối trước khi gửi. */
export function conRiengTu(s) {
  const co = (re) => {
    re.lastIndex = 0;
    return re.test(s);
  };
  return co(EMAIL) || (s.match(LINK) ?? []).some((m) => !TEN_CONG_CU.test(m)) || co(SDT) || co(MA_SO) || co(SO_DAI) || co(NGAY_SINH) || co(MA_TRAN);
}
