import { hienNgay } from '../../loi/ngay.js';
import { catGiua, htmlRaChu, motDong, ngayTu } from '../html.js';
import { LoiTrang } from '../nguoi-di.js';
import { dongThongTin, gopChu, moDan } from './chung.js';

// Trang tìm kiếm của VietnamWorks chạy bằng mã, nên app hỏi đúng chỗ mà trang đó hỏi.
const TIM = 'https://ms.vietnamworks.com/job-search/v1.0/search';
const LAY = ['jobId', 'jobTitle', 'jobUrl', 'companyName', 'address', 'jobLevelVI', 'jobLevelId', 'typeWorkingId', 'workingLocations', 'jobDescription', 'jobRequirement', 'prettySalary', 'approvedOn', 'onlineOn', 'expiredOn', 'skills', 'alias'];
const cauHoi = (tu, loc = []) => ({ userId: 0, query: tu, filter: loc, ranges: [], order: [], hitsPerPage: 50, page: 0, retrieveFields: LAY, summaryVersion: '' });
const CAP_THUC_TAP = { field: 'jobLevelId', value: '8' };
const HINH_THUC_THUC_TAP = { field: 'typeWorkingId', value: '3' };

/** Một mục trong kết quả tìm thành ứng viên + phần tin rút gọn. */
export function docMuc(x) {
  const link = typeof x?.jobUrl === 'string' ? x.jobUrl : '';
  if (!/^https:\/\/www\.vietnamworks\.com\//.test(link) || !x.jobTitle) return null;
  const noi = [...new Set((x.workingLocations ?? []).map((w) => motDong(w?.cityNameVI || w?.cityName || '')).filter(Boolean))].join(', ');
  const han = ngayTu(x.expiredOn);
  const luong = motDong(x.prettySalary ?? '');
  const dau = dongThongTin({ 'Cấp bậc': motDong(x.jobLevelVI ?? ''), 'Nơi làm': noi, Lương: luong, 'Hạn nộp': hienNgay(han) });
  return {
    link: link.replace(/[?#].*$/, ''),
    tieu_de: motDong(x.jobTitle),
    cap_do: x.jobLevelId === 8 || x.typeWorkingId === 3 ? 'Thực tập sinh' : '',
    dau,
    gon: gopChu('Mô tả công việc', htmlRaChu(x.jobDescription), 'Yêu cầu công việc', htmlRaChu(x.jobRequirement)),
    tin: { tieu_de: motDong(x.jobTitle), cong_ty: motDong(x.companyName ?? ''), noi_lam: noi, dang_ngay: ngayTu(x.approvedOn), goi_y: { ...(han ? { han_nop: han } : {}), ...(x.typeWorkingId === 3 ? { la_thuc_tap: true } : {}) } },
  };
}

/** Phần tin trong trang chi tiết: từ "Mô tả công việc" tới hết yêu cầu. */
export const catThan = (html) => catGiua(htmlRaChu(html), /^Mô tả công việc$/m, [/^Trang chủ Việc làm\b/m, /^Nhận diện một số hình thức lừa đảo/m, /^Trang Văn hóa công ty$/m]);

export default {
  loai: 'vietnamworks',
  ten: 'VietnamWorks',
  mo_ta: 'Tin cấp thực tập sinh trên vietnamworks.com, nhiều công ty lớn.',
  can_chrome: false,
  truong: [{ khoa: 'them_tu', ten: 'Tìm thêm chữ', kieu: 'chu', bat_buoc: false, goi_y: 'Bỏ trống cũng được. Ví dụ: material planner' }],
  gieo: [{ ten: 'VietnamWorks', cau_hinh: {}, bat: true }],
  async *lay(ctx) {
    const hoi = ctx.y.chiThucTap ? [cauHoi('', [CAP_THUC_TAP]), cauHoi('', [HINH_THUC_THUC_TAP]), cauHoi('thực tập'), cauHoi('intern')] : ctx.y.tuKhoa.map((t) => cauHoi(t));
    if (ctx.cau_hinh.them_tu) hoi.unshift(cauHoi(ctx.cau_hinh.them_tu));
    const uv = [];
    for (const [i, gui] of hoi.entries()) {
      ctx.buoc(`Đang tìm, lần ${i + 1}/${hoi.length}`);
      const kq = await ctx.di.json(TIM, { gui });
      if (!Array.isArray(kq?.data)) throw new LoiTrang('VietnamWorks trả lời lạ, app không đọc được. Có thể trang đã đổi cách làm.');
      uv.push(...kq.data.map(docMuc).filter(Boolean));
    }
    yield* moDan(ctx, uv, async (x) => {
      const than = catThan((await ctx.di.trang(x.link)).than);
      return { ...x.tin, chu_goc: gopChu(x.dau, than && than.length > 100 ? than : `${x.gon}\n(Trang chỉ cho xem một phần. Mở link để đọc đủ.)`) };
    });
  },
};
