// Xếp tiêu đề trong trang danh sách để biết nên mở tin nào trước. Đây KHÔNG phải bộ lọc cuối:
// tin đã mở đều đưa vào app.doc.luuTin, phần Đọc tin mới là nơi quyết định ẩn hay hiện.
import { khoa } from '../loi/chu.js';
import { timVung } from '../doc/vung.js';

const THUC_TAP = /\b(?:thuc tap(?: sinh| vien)?|interns?|internships?|trainees?|tts|sinh vien|tap su)\b/;
// xuất khẩu lao động gắn chữ "thực tập sinh", không phải thực tập
const XUAT_KHAU_LAO_DONG = /\b(?:tokutei|tokuteigi\w*|ginou|ky nang dac dinh|xuat khau lao dong|xkld|don hang nhat|thuc tap sinh nhat ban)\b/;
// chữ hay gặp quanh mảng cung ứng, chỉ dùng để xếp trước
const GAN_NGANH = /\b(?:supply|cung ung|logistics?|kho|warehouse|inventory|ton kho|thu mua|mua hang|purchas\w*|procurement|sourcing|buyer|merchandis\w*|vat tu|material|planning|planner|ke hoach|dieu phoi|dieu do|van tai|transport\w*|fleet|shipping|forward\w*|giao nhan|hai quan|customs|chung tu|xuat nhap khau|import|export|xnk|operations?|van hanh|production|san xuat|demand|distribution|phan phoi|lean|\w*freight|haulage|fulfil\w*|don hang|orders?|capacity|process excellence|continuous improvement)\b/;

export const laThucTap = (tieuDe) => THUC_TAP.test(khoa(tieuDe));

/** Chữ s có chứa từ khoá nào không, tính theo cả từ ("kho" không khớp "khoa"). */
export const coTu = (s, tu) => {
  const t = ` ${khoa(s)} `;
  return tu.some((x) => {
    const k = khoa(x);
    return k && t.includes(` ${k} `);
  });
};

/** Chữ này nói rõ một nơi, và nơi đó nằm ngoài các vùng đang tìm. Không rõ nơi thì coi như trong vùng. */
export function ngoaiVung(chu, khuVuc = []) {
  const v = khuVuc.length ? timVung(chu) : [];
  return v.length > 0 && !v.includes('tu_xa') && !v.some((x) => khuVuc.includes(x));
}

/**
 * 3: đúng từ khoá, 2: gần ngành, 1: chưa rõ (chỉ mở một ít mỗi lượt), 0: bỏ qua.
 * capDo: chữ cấp bậc mà trang ghi kèm, ví dụ "Sinh viên / Thực tập sinh".
 */
export function xepHang(tieuDe, { tuKhoa = [], tuLoai = [], chiThucTap = true } = {}, capDo = '') {
  const t = khoa(tieuDe);
  if (!t || XUAT_KHAU_LAO_DONG.test(t) || coTu(t, tuLoai)) return 0;
  if (chiThucTap && !THUC_TAP.test(t) && !THUC_TAP.test(khoa(capDo))) return 0;
  return coTu(t, tuKhoa) ? 3 : GAN_NGANH.test(t) ? 2 : 1;
}
