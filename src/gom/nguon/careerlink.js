import { hienNgay } from '../../loi/ngay.js';
import { catGiua, htmlRaChu, layLink } from '../html.js';
import { TIM_INTERN, docTinHtml, docToiHet, dongThongTin, gopChu, moDan } from './chung.js';

const GOC = 'https://www.careerlink.vn';
const TIN = /^https:\/\/www\.careerlink\.vn\/tim-viec-lam\/[^/]+\/\d+$/;
const trangTim = (tu, trang = 1) => `${GOC}/vieclam/tim-kiem-viec-lam?keyword=${encodeURIComponent(tu)}${trang > 1 ? `&page=${trang}` : ''}`;

const tim = (tu, toiDa = 1) => ({ url: (trang) => trangTim(tu, trang), toiDa });
const MUC_THUC_TAP = { url: (trang) => `${GOC}/viec-lam/thuc-tap${trang > 1 ? `?page=${trang}` : ''}`, toiDa: 12 };
const TIM_VIET = ['thực tập mua hàng', 'thực tập kho', 'thực tập xuất nhập khẩu', 'thực tập kế hoạch'];

export function layDanhSach(html) {
  // cấp bậc nằm ngay dưới tiêu đề trong danh sách, nhờ đó biết tin thực tập dù tiêu đề không ghi
  const cap = new Map();
  const vt = [...html.matchAll(/data-split-view-job="\d+"[^>]*href="(\/tim-viec-lam\/[^"]+)"/g)];
  vt.forEach((m, i) => {
    const muc = htmlRaChu(html.slice(m.index, Math.min(vt[i + 1]?.index ?? Infinity, m.index + 6000)));
    if (/Sinh viên \/ Thực tập sinh/i.test(muc)) cap.set(GOC + m[1], 'Thực tập sinh');
  });
  // mỗi tin còn một link "Mở trong tab mới" cùng địa chỉ: bỏ đi kẻo nó lấn mất tiêu đề ngắn
  return layLink(html.replace(/>\s*Mở trong tab mới\s*</g, '><'), GOC)
    .filter((x) => TIN.test(x.link) && x.chu)
    .map((x) => ({ link: x.link, tieu_de: x.chu.replace(/^Mới\s*:?\s*(?=[[\p{Lu}\d])/u, ''), cap_do: cap.get(x.link) ?? '' }));
}

export function docTin(html) {
  const tin = docTinHtml(html, {
    cat: (chu) => catGiua(chu, /^Tổng quan$/m, [/^Vui lòng lưu ý rằng quá trình/m, /^Nhận hồ sơ bằng ngôn ngữ/m, /^Về công ty$/m, /^Việc cùng công ty$/m]),
  });
  // trang chỉ viết "Hết hạn trong 14 ngày" nên ghi rõ ngày lấy từ phiếu tin
  if (tin) tin.chu_goc = gopChu(dongThongTin({ 'Nơi làm': tin.noi_lam, 'Hạn nộp': hienNgay(tin.goi_y.han_nop) }), tin.chu_goc);
  return tin;
}

export default {
  loai: 'careerlink',
  ten: 'CareerLink',
  mo_ta: 'Tìm trên careerlink.vn, mục thực tập và tin gắn cấp bậc thực tập sinh.',
  can_chrome: false,
  truong: [{ khoa: 'them_tu', ten: 'Tìm thêm chữ', kieu: 'chu', bat_buoc: false, goi_y: 'Bỏ trống cũng được. Ví dụ: chứng từ' }],
  gieo: [{ ten: 'CareerLink', cau_hinh: {}, bat: true }],
  async *lay(ctx) {
    const cac = ctx.y.chiThucTap ? [MUC_THUC_TAP, tim('thực tập', 3), ...[...TIM_VIET, ...TIM_INTERN].map((t) => tim(t))] : ctx.y.tuKhoa.map((t) => tim(t));
    if (ctx.cau_hinh.them_tu) cac.unshift(tim(ctx.cau_hinh.them_tu, 2));
    yield* moDan(ctx, await docToiHet(ctx, cac, layDanhSach), async (uv) => docTin((await ctx.di.trang(uv.link)).than));
  },
};
