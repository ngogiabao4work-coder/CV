import { khoa } from '../../loi/chu.js';
import { catGiua, layLink } from '../html.js';
import { docCacTrang, docTinHtml, moDan } from './chung.js';

const GOC = 'https://careerviet.vn';
const TIN = /^https:\/\/careerviet\.vn\/(?:vi\/)?tim-viec-lam\/[^/]+\.[0-9A-F]{8}\.html$/i;
const trangTim = (tu, trang = 1) => `${GOC}/viec-lam/${khoa(tu).replace(/[ +#]+/g, '-')}-k-${trang > 1 ? `trang-${trang}-` : ''}vi.html`;

export const layDanhSach = (html) =>
  layLink(html, GOC)
    .filter((x) => TIN.test(x.link) && x.chu)
    .map((x) => ({ link: x.link, tieu_de: x.chu }));

export const docTin = (html) =>
  docTinHtml(html, {
    cat: (chu) => {
      const dau = catGiua(chu, /^Hình thức\b/m, [/^(?:- )*(?:Chi tiết|Mô tả Công việc)/m]);
      const than = catGiua(chu, /^(?:- )*Mô tả Công việc/im, [/^Tổng quan công ty/im, /^Từ khoá \/ Kỹ năng/im, /^Lưu việc làm/im]);
      return than && [dau, than].filter(Boolean).join('\n\n');
    },
  });

export default {
  loai: 'careerviet',
  ten: 'CareerViet',
  mo_ta: 'Tìm trên careerviet.vn. Nhiều tin thực tập của công ty sản xuất.',
  can_chrome: false,
  truong: [{ khoa: 'them_tu', ten: 'Tìm thêm chữ', kieu: 'chu', bat_buoc: false, goi_y: 'Bỏ trống cũng được. Ví dụ: material control' }],
  gieo: [{ ten: 'CareerViet', cau_hinh: {}, bat: true }],
  async *lay(ctx) {
    const cac = ctx.y.chiThucTap ? [trangTim('thực tập sinh'), trangTim('thực tập sinh', 2), trangTim('thực tập sinh', 3), trangTim('intern')] : ctx.y.tuKhoa.map((t) => trangTim(t));
    if (ctx.cau_hinh.them_tu) cac.unshift(trangTim(ctx.cau_hinh.them_tu));
    yield* moDan(ctx, await docCacTrang(ctx, cac, layDanhSach), async (uv) => docTin((await ctx.di.trang(uv.link)).than));
  },
};
