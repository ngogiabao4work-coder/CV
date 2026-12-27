import { hienNgay } from '../../loi/ngay.js';
import { khoa } from '../../loi/chu.js';
import { htmlRaChu, motDong, ngayTu } from '../html.js';
import { LoiTrang } from '../nguoi-di.js';
import { dongThongTin, docToiHet, gopChu, moDan } from './chung.js';

// Trang chi tiết của Vieclam24h không cho app vào (mã 403), nên app chỉ dùng phần đã có trong trang danh sách.
const GOC = 'https://vieclam24h.vn';
const trangTim = (tu) => (trang) => `${GOC}/vieclam/${khoa(tu).replaceAll(' ', '-')}${trang > 1 ? `?page=${trang}` : ''}`;
const TU = ['thực tập sinh logistics', 'thực tập sinh kho', 'thực tập sinh mua hàng', 'thực tập sinh xuất nhập khẩu', 'thực tập sinh chuỗi cung ứng', 'thực tập sinh kế hoạch'];

function diaChi(x, tinh) {
  let cho = [];
  try {
    cho = JSON.parse(x.places || '[]').map((p) => motDong(p?.address ?? ''));
  } catch {}
  const ten = (x.province_ids ?? []).map((i) => tinh.get(i)).filter(Boolean);
  const chu = [...new Set(cho.filter(Boolean))].slice(0, 3).join('; ');
  return [chu, ...ten.filter((t) => !khoa(chu).includes(khoa(t)))].filter(Boolean).join(', ');
}
const ngayGiay = (s) => (Number.isFinite(s) && s > 0 ? ngayTu(new Date(s * 1000).toISOString()) : null);

export function layDanhSach(html) {
  const m = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(String(html ?? ''));
  let p;
  try {
    p = JSON.parse(m?.[1]).props;
  } catch {}
  const cac = p?.initialProps?.pageProps?.jobs?.data?.items;
  if (!Array.isArray(cac)) throw new LoiTrang('Vieclam24h trả lời lạ, app không đọc được. Có thể trang đã đổi cách làm.');
  const tinh = new Map((p.initialState?.AuLocation?.provinces ?? []).map((t) => [t?.id, motDong(t?.name ?? '')]));
  const link = new Map([...html.matchAll(/href="(\/[a-z0-9-]+\/[^"?#]+id(\d+)\.html)/g)].map((a) => [Number(a[2]), GOC + a[1]]));
  return cac.flatMap((x) => {
    const l = link.get(x?.id);
    if (!l || !x.title) return [];
    const tieu_de = motDong(x.title);
    const noi = diaChi(x, tinh);
    const han = ngayGiay(x.resume_apply_expired);
    const thucTap = (x.smart_tags ?? []).some((t) => t?.category === 'WorkingMethod' && t.name === 'Thực tập');
    const luong = x.salary_min > 0 ? `${Math.round(x.salary_min / 1e5) / 10} đến ${Math.round((x.salary_max || x.salary_min) / 1e5) / 10} triệu` : '';
    return [{
      link: l,
      tieu_de,
      noi,
      cap_do: thucTap ? 'Thực tập sinh' : '',
      tin: {
        tieu_de,
        cong_ty: motDong(x.employer_info?.name ?? ''),
        noi_lam: noi,
        chu_goc: gopChu(dongThongTin({ 'Hình thức': thucTap ? 'Thực tập' : '', 'Nơi làm': noi, Lương: luong, 'Hạn nộp': hienNgay(han) }), 'Yêu cầu công việc', htmlRaChu(x.job_requirement || ''), htmlRaChu(x.other_requirement || ''), '(Trang chỉ cho app xem phần yêu cầu. Mở link để đọc mô tả công việc.)'),
        dang_ngay: ngayGiay(x.approved_at),
        goi_y: { ...(han ? { han_nop: han } : {}), ...(thucTap ? { la_thuc_tap: true } : {}) },
      },
    }];
  });
}

export default {
  loai: 'vieclam24h',
  ten: 'Vieclam24h',
  mo_ta: 'Tìm trên vieclam24h.vn. Trang chỉ cho app xem phần yêu cầu, bạn mở link để đọc mô tả đầy đủ.',
  can_chrome: false,
  truong: [{ khoa: 'them_tu', ten: 'Tìm thêm chữ', kieu: 'chu', bat_buoc: false, goi_y: 'Bỏ trống cũng được. Ví dụ: thực tập sinh vận tải' }],
  gieo: [{ ten: 'Vieclam24h', cau_hinh: {}, bat: true }],
  gieo_sau: true,
  async *lay(ctx) {
    const tu = [ctx.cau_hinh.them_tu, ...(ctx.y.chiThucTap ? TU : ctx.y.tuKhoa.slice(0, 8))].filter(Boolean);
    const uv = await docToiHet(ctx, tu.map((t) => ({ url: trangTim(t), toiDa: 3 })), layDanhSach);
    yield* moDan(ctx, uv, async (x) => x.tin);
  },
};
