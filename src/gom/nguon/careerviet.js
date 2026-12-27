import { khoa } from '../../loi/chu.js';
import { catGiua, layLink } from '../html.js';
import { TIM_INTERN, docTinHtml, docToiHet, moDan } from './chung.js';

const GOC = 'https://careerviet.vn';
const TIN = /^https:\/\/careerviet\.vn\/(?:vi\/)?tim-viec-lam\/[^/]+\.[0-9A-F]{8}\.html$/i;
const trangTim = (tu, trang = 1) => `${GOC}/viec-lam/${khoa(tu).replace(/[ +#]+/g, '-')}-k-${trang > 1 ? `trang-${trang}-` : ''}vi.html`;

const tim = (tu, toiDa = 1) => ({ url: (trang) => trangTim(tu, trang), toiDa });

export const layDanhSach = (html) =>
  layLink(html, GOC)
    .filter((x) => TIN.test(x.link) && x.chu)
    .map((x) => ({ link: x.link, tieu_de: x.chu }));

export const docTin = (html) =>
  docTinHtml(html, {
    cat: (chu) => {
      const dau = catGiua(chu, /^Hình thức\b/m, [/^(?:- )*(?:Chi tiết|Mô tả Công việc)/m]);
      const than = catGiua(chu, /^(?:- )*Mô tả Công việc/im, [/^Tổng quan công ty/im, /^Từ khoá \/ Kỹ năng/im, /^Gợi ý hồ sơ$/im, /^JOB TAGS/im, /^Giới thiệu về công ty$/im, /^Các công việc tương tự$/im, /^Lưu việc làm/im]);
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
    const cac = ctx.y.chiThucTap ? [tim('thực tập sinh', 10), tim('intern', 4), ...TIM_INTERN.map((t) => tim(t))] : ctx.y.tuKhoa.map((t) => tim(t));
    if (ctx.cau_hinh.them_tu) cac.unshift(tim(ctx.cau_hinh.them_tu, 2));
    yield* moDan(ctx, await docToiHet(ctx, cac, layDanhSach), async (uv) => docTin((await ctx.di.trang(uv.link)).than));
  },
};
