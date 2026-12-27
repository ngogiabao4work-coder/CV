// freehire.me gom sẵn tin từ cổng tuyển dụng của công ty (Workday, Taleo, SmartRecruiters...) và vài trang việc làm.
// Họ mở API đọc miễn phí cho người tự tìm việc: https://freehire.me/docs/api
import { cachNgay } from '../../loi/ngay.js';
import { khoa } from '../../loi/chu.js';
import { cungCongTy, khoaCongTy } from '../../doc/trung.js';
import { htmlRaChu, motDong, ngayTu } from '../html.js';
import { coTu, ngoaiVung, xepHang } from '../loc.js';
import { LoiTrang } from '../nguoi-di.js';
import { dongThongTin, gopChu, moDan } from './chung.js';

const TIM = 'https://freehire.me/api/v1/agent/jobs/search';
const MOI_TRANG = 100;
const TRANG_TOI_DA = 12;
// Trang gom hay giữ tin đã đóng: quá hạn này thì coi như tin cũ. Cổng của chính công ty đáng tin hơn nên cho lâu hơn.
const TUOI = { ats: 150, khac: 60 };
const VANG_TOI_DA = 14; // số ngày không còn thấy tin ở nơi đăng
const CAP_CAO = /\b(?:senior|manager|lead(?!.*\bintern)|head|director|officer|specialist|executive|expert|agent|truong phong|giam doc)\b/;

export function docMuc(x, homNay) {
  if (!x?.public_slug || !x.title || x.closed_at) return null;
  const dang = ngayTu(x.posted_at);
  const conThay = ngayTu(x.last_seen_at);
  if (dang && cachNgay(dang, homNay) > (x.source_type === 'ats' ? TUOI.ats : TUOI.khac)) return null;
  if (conThay && cachNgay(conThay, homNay) > VANG_TOI_DA) return null;
  const tieu_de = motDong(x.title);
  const noi = motDong(x.location ?? '');
  const mo_ta = htmlRaChu(x.description ?? '');
  return {
    link: `https://freehire.me/jobs/${x.public_slug}`,
    tieu_de,
    noi,
    // nhãn "intern" của trang do máy gắn, hay dính cả "Senior Manager"
    cap_do: CAP_CAO.test(khoa(tieu_de)) ? '' : 'intern',
    tin: {
      tieu_de,
      cong_ty: motDong(x.company ?? ''),
      noi_lam: noi,
      chu_goc: gopChu(dongThongTin({ 'Nơi làm': noi }), mo_ta, '(Tin do freehire.me gom lại. Mở link, bấm sang trang gốc của công ty xem còn tuyển không rồi hãy nộp.)'),
      dang_ngay: dang,
      goi_y: {},
    },
  };
}

/** Cùng một việc mà trang giữ hai bản (hai cổng của một công ty): giữ bản đầu. */
export function boBanSao(cac) {
  const ra = [];
  for (const x of cac) {
    const td = khoa(x.tieu_de);
    const ct = khoaCongTy(x.tin.cong_ty);
    if (!ra.some((y) => y.td === td && cungCongTy(ct, y.ct))) ra.push({ ...x, td, ct });
  }
  return ra.map(({ td, ct, ...x }) => x);
}

export default {
  loai: 'freehire',
  ten: 'Trang công ty (freehire.me)',
  mo_ta: 'Tin thực tập ở Việt Nam gom từ trang tuyển dụng của nhiều công ty lớn. Đọc qua cổng dữ liệu trang này mở miễn phí cho người tự tìm việc.',
  can_chrome: false,
  truong: [],
  gieo: [{ ten: 'Trang công ty (freehire.me)', cau_hinh: {}, bat: true }],
  gieo_sau: true,
  async *lay(ctx) {
    const uv = new Map();
    for (const loc of ['seniority=intern', 'employment_type=internship']) {
      for (let trang = 0; trang < TRANG_TOI_DA; trang++) {
        ctx.buoc(`Đang xem danh sách, trang ${trang + 1}`);
        const kq = await ctx.di.json(`${TIM}?countries=vn&${loc}&sort=posted_at&order=desc&limit=${MOI_TRANG}&offset=${trang * MOI_TRANG}`);
        if (!Array.isArray(kq?.data)) throw new LoiTrang('freehire.me trả lời lạ, app không đọc được. Có thể trang đã đổi cách làm.');
        for (const x of kq.data) {
          const m = docMuc(x, ctx.homNay);
          if (m) uv.set(m.link, m);
        }
        const cu = ngayTu(kq.data.at(-1)?.posted_at);
        if (kq.data.length < MOI_TRANG || (cu && cachNgay(cu, ctx.homNay) > TUOI.ats)) break;
      }
    }
    const chon = [];
    for (const x of uv.values()) {
      if (ngoaiVung(`${x.tieu_de}, ${x.noi}`, ctx.y.khuVuc)) continue;
      let hang = xepHang(x.tieu_de, ctx.y, x.cap_do);
      // trang này có đủ mọi ngành: tiêu đề chung chung thì phải thấy ít nhất hai từ khoá trong mô tả
      if (hang === 1) hang = ctx.y.tuKhoa.filter((t) => coTu(x.tin.chu_goc, [t])).length >= 2 ? 2 : 0;
      if (hang) chon.push({ ...x, hang });
    }
    yield* moDan(ctx, boBanSao(chon), async (x) => x.tin);
  },
};
