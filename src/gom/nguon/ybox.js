import { congNgay } from '../../loi/ngay.js';
import { catGiua } from '../html.js';
import { xepHang } from '../loc.js';
import { docTinHtml, moDan } from './chung.js';

// Ô tìm kiếm của YBox chạy bằng mã trong trình duyệt, nên app đọc danh sách bài (sitemap) mà trang công bố cho máy tìm kiếm.
// Tệp cuối trong mục lục là bài mới nhất, khoảng một tháng.
const MUC_LUC = 'https://ybox.vn/sitemap.xml';
const SO_NGAY = 30;

/** [{link, tieu_de (không dấu, lấy từ link), sua}] của các bài tuyển dụng sửa từ ngày tu trở đi. */
export function docDanhSach(xml, tu) {
  const ra = [];
  let cuNhat = null;
  for (const m of xml.matchAll(/<loc>\s*(https:\/\/ybox\.vn\/([a-z0-9-]+)\/([^<\s]+?)-[0-9a-f]{24})\s*<\/loc>\s*<lastmod>(\d{4}-\d{2}-\d{2})/g)) {
    const [, link, muc, duoi, sua] = m;
    if (!cuNhat || sua < cuNhat) cuNhat = sua;
    if (muc === 'tuyen-dung' && sua >= tu) ra.push({ link, tieu_de: duoi.replaceAll('-', ' '), sua });
  }
  return { tin: ra.sort((a, b) => b.sua.localeCompare(a.sua)), cuNhat };
}

const CONG_TY_VAN_TAI = /\b(?:logistics?|forwarding|giao nhan|van tai|cung ung|supply chain|tiep van|express)\b/;

/** Tiêu đề YBox dạng "[HCM] Công ty X tuyển dụng thực tập sinh Y": xét theo Y, rồi mới tới X. */
export function xepBai(tieuDe, y) {
  const m = /^(.*?)\btuyen(?: dung)? (.*)$/.exec(tieuDe);
  if (!m) return xepHang(tieuDe, y);
  const hang = xepHang(m[2], y);
  return hang === 1 && CONG_TY_VAN_TAI.test(m[1]) ? 2 : hang;
}

export const docTin = (html) =>
  docTinHtml(html, { cat: (chu) => catGiua(chu, /^(?:- )*GIỚI THIỆU CÔNG TY|^Hạn cuối:/m, [/^(?:- )*Lưu ý: Do hạn chế về mặt thời gian/m, /^ỨNG TUYỂN ONLINE$/m, /^\d+ lượt xem/m]) });

export default {
  loai: 'ybox',
  ten: 'YBox',
  mo_ta: 'Bài tuyển thực tập sinh trên ybox.vn trong 30 ngày gần nhất.',
  can_chrome: false,
  truong: [],
  gieo: [{ ten: 'YBox', cau_hinh: {}, bat: true }],
  async *lay(ctx) {
    const tu = congNgay(ctx.homNay, -SO_NGAY);
    ctx.buoc('Đang xem danh sách bài');
    const tep = [...(await ctx.di.trang(MUC_LUC)).than.matchAll(/<loc>\s*(https:\/\/ybox\.vn\/sitemap\/[\w.-]+\.xml)\s*<\/loc>/g)].map((m) => m[1]);
    const bai = [];
    for (const t of tep.slice(-2).reverse()) {
      const { tin, cuNhat } = docDanhSach((await ctx.di.trang(t)).than, tu);
      bai.push(...tin);
      // tệp cuối vừa sang trang mới thì còn ít bài: đọc thêm tệp ngay trước
      if (!cuNhat || cuNhat <= congNgay(ctx.homNay, -14)) break;
    }
    const boHaNoi = ctx.y.khuVuc?.length && !ctx.y.khuVuc.some((k) => /ha_?noi|^hn$/.test(k));
    // bài YBox có đủ mọi ngành, nên tin không dính chữ nào của ngành thì không mở
    const uv = bai.map((b) => ({ ...b, hang: xepBai(b.tieu_de, ctx.y) })).filter((b) => b.hang >= 2 && !(boHaNoi && /^(?:online |startup )*hn /.test(b.tieu_de)));
    yield* moDan(ctx, uv, async (x) => docTin((await ctx.di.trang(x.link)).than));
  },
};
