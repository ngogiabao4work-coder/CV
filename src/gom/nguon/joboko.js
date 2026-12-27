import { motDong } from '../html.js';
import { khoa } from '../../loi/chu.js';
import { docTinHtml, docToiHet, moDan } from './chung.js';

const GOC = 'https://vn.joboko.com';
const trangTim = (tu) => (trang) => `${GOC}/tim-viec-lam-${khoa(tu).replaceAll(' ', '-')}${trang > 1 ? `?p=${trang}` : ''}`;
const TU = ['thực tập sinh logistics', 'thực tập sinh kho', 'thực tập sinh mua hàng', 'thực tập sinh thu mua', 'thực tập sinh xuất nhập khẩu', 'thực tập sinh kế hoạch', 'thực tập sinh chuỗi cung ứng', 'supply chain intern'];

/** Mỗi tin trong danh sách là một khối data-jid, có sẵn tên tỉnh. */
export function layDanhSach(html) {
  return String(html ?? '')
    .split(/<div class="item" data-jid=/)
    .slice(1)
    .map((khoi) => {
      const a = /<a[^>]+href="(\/viec-lam-[^"?#]+-xvi\d+)"[^>]*class="item-title"[^>]*>([\s\S]*?)<\/a>/.exec(khoi);
      return a && { link: GOC + a[1], tieu_de: motDong(a[2]), noi: motDong(/class="item-city">([^<]*)</.exec(khoi)?.[1] ?? ''), cap_do: /class="item-tag"[^>]*>\s*Thực tập\s*</.test(khoi) ? 'Thực tập sinh' : '' };
    })
    .filter((x) => x?.tieu_de);
}

export default {
  loai: 'joboko',
  ten: 'JobOKO',
  mo_ta: 'Tìm trên vn.joboko.com. Có nhiều tin thực tập kho, xuất nhập khẩu của công ty vừa và nhỏ.',
  can_chrome: false,
  truong: [{ khoa: 'them_tu', ten: 'Tìm thêm chữ', kieu: 'chu', bat_buoc: false, goi_y: 'Bỏ trống cũng được. Ví dụ: thực tập chứng từ' }],
  gieo: [{ ten: 'JobOKO', cau_hinh: {}, bat: true }],
  gieo_sau: true,
  async *lay(ctx) {
    const tu = [ctx.cau_hinh.them_tu, ...(ctx.y.chiThucTap ? TU : ctx.y.tuKhoa.slice(0, 12))].filter(Boolean);
    const uv = await docToiHet(ctx, tu.map((t) => ({ url: trangTim(t), toiDa: 3 })), layDanhSach);
    yield* moDan(ctx, uv, async (x) => docTinHtml((await ctx.di.trang(x.link)).than));
  },
};
