// Ba cổng tuyển dụng mà nhiều công ty nước ngoài dùng. Mỗi nguồn nhận nhiều công ty, mỗi dòng một mã.
import { Loi } from '../../loi/loi.js';
import { hienNgay } from '../../loi/ngay.js';
import { htmlRaChu, giaiThucThe, motDong, ngayTu } from '../html.js';
import { khoa } from '../../loi/chu.js';
import { LoiTrang } from '../nguoi-di.js';
import { dongThongTin, gopChu, moDan } from './chung.js';

const VIET_NAM = /\b(?:viet ?nam|vn|ho chi minh|hcmc?|sai ?gon|ha ?noi|binh duong|dong nai|long an|da nang|hai phong|bac ninh|vung tau)\b/;
export const oVietNam = (...noi) => noi.some((x) => VIET_NAM.test(khoa(x)));

const truong = (viDu, link) => [{ khoa: 'cong_ty', ten: 'Mã công ty', kieu: 'doan', bat_buoc: true, goi_y: `Mỗi dòng một mã. Mã nằm trong link tuyển dụng, ví dụ ${link} có mã là ${viDu}. Dán cả link cũng được.` }];

/** 'https://jobs.lever.co/abc/123' hoặc 'abc' thành 'abc'. */
function kiemTheo(mau, ten) {
  return (cauHinh) => {
    const ma = [...new Set(String(cauHinh?.cong_ty ?? '').split(/[\n,;]+/).map((d) => d.trim()).filter(Boolean).map((d) => mau.exec(d)?.[1] ?? d))];
    if (!ma.length) throw new Loi('thieu', 'Cần ít nhất một mã công ty.');
    const sai = ma.find((m) => !/^[\w.-]{2,60}$/.test(m));
    if (sai) throw new Loi('sai', `"${sai.slice(0, 40)}" không phải mã công ty trên ${ten}.`);
    if (ma.length > 25) throw new Loi('nhieu', 'Tối đa 25 công ty một nguồn. Tách thành hai nguồn.');
    return { cong_ty: ma.join('\n') };
  };
}
const dsMa = (ctx) => String(ctx.cau_hinh.cong_ty ?? '').split('\n').map((x) => x.trim()).filter(Boolean);

/** Hỏi lần lượt từng công ty. Mã sai thì ghi lại rồi đi tiếp; sai hết mới báo lỗi. */
async function hoiTungCongTy(ctx, ten, hoi) {
  const uv = [];
  const sai = [];
  const cac = dsMa(ctx);
  for (const [i, ma] of cac.entries()) {
    ctx.buoc(`Đang xem ${ma} (${i + 1}/${cac.length})`);
    try {
      uv.push(...(await hoi(ma)));
    } catch (e) {
      if (!(e instanceof LoiTrang)) throw e;
      if (e.status !== 404) throw e;
      sai.push(ma);
    }
  }
  if (sai.length === cac.length) throw new LoiTrang(`${ten} không có công ty nào mã ${sai.join(', ')}. Xem lại mã trong link tuyển dụng.`, 404);
  return uv;
}

// ---------- SmartRecruiters

export function docTinSmart(x) {
  const muc = x?.jobAd?.sections ?? {};
  const noi = [x.location?.city, x.location?.address].map((v) => motDong(v ?? '')).filter(Boolean).join(', ');
  const cty = (x.customField ?? []).find((f) => f?.fieldLabel === 'Legal Entity')?.valueLabel;
  const phan = ['jobDescription', 'qualifications', 'additionalInformation', 'companyDescription'].map((k) => muc[k]?.text && gopChu(motDong(muc[k].title ?? ''), htmlRaChu(muc[k].text)));
  return {
    tieu_de: motDong(x.name),
    cong_ty: motDong(cty || x.company?.name || ''),
    noi_lam: noi,
    chu_goc: gopChu(dongThongTin({ 'Nơi làm': noi, 'Hình thức': motDong(x.typeOfEmployment?.label ?? ''), 'Cấp bậc': motDong(x.experienceLevel?.label ?? '') }), ...phan),
    dang_ngay: ngayTu(x.releasedDate),
    goi_y: {},
  };
}

export const smartrecruiters = {
  loai: 'smartrecruiters',
  ten: 'Trang công ty (SmartRecruiters)',
  mo_ta: 'Tin ở Việt Nam trên trang tuyển dụng của chính công ty, ví dụ Bosch.',
  can_chrome: false,
  truong: truong('BoschGroup', 'jobs.smartrecruiters.com/BoschGroup'),
  kiem: kiemTheo(/smartrecruiters\.com\/(?:v1\/companies\/)?([\w.-]+)/i, 'SmartRecruiters'),
  // các mã này đã thử thật, đều có tin ở Việt Nam
  gieo: [{ ten: 'Bosch, Avery Dennison, SGS và vài công ty lớn', cau_hinh: { cong_ty: 'BoschGroup\nAveryDennison\nSGS\nGrab\nEurofins\nNielsenIQ\nHMGroup' }, bat: true }],
  async *lay(ctx) {
    const goc = (ma) => `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(ma)}/postings`;
    const uv = await hoiTungCongTy(ctx, 'SmartRecruiters', async (ma) => {
      const ra = [];
      for (let tu = 0; tu < 300; tu += 100) {
        const kq = await ctx.di.json(`${goc(ma)}?country=vn&limit=100&offset=${tu}`);
        ra.push(...(kq.content ?? []));
        if (tu + 100 >= (kq.totalFound ?? 0)) break;
      }
      return ra.map((x) => ({ link: `https://jobs.smartrecruiters.com/${ma}/${x.id}`, tieu_de: motDong(x.name), cap_do: x.typeOfEmployment?.id === 'intern' || x.experienceLevel?.id === 'internship' ? 'intern' : '', hoi: `${goc(ma)}/${x.id}` }));
    });
    yield* moDan(ctx, uv, async (x) => docTinSmart(await ctx.di.json(x.hoi)));
  },
};

// ---------- Greenhouse

export function docMucGreenhouse(x) {
  const noi = [x.location?.name, ...(x.offices ?? []).map((o) => o?.name)].map((v) => motDong(v ?? '')).filter(Boolean);
  const link = String(x.absolute_url ?? '');
  if (!/^https?:/.test(link) || !oVietNam(...noi)) return null;
  const noiLam = noi[0] ?? '';
  const han = ngayTu(x.application_deadline);
  return {
    link,
    tieu_de: motDong(x.title),
    tin: {
      tieu_de: motDong(x.title),
      cong_ty: motDong(x.company_name ?? ''),
      noi_lam: noiLam,
      chu_goc: gopChu(dongThongTin({ 'Nơi làm': noiLam, 'Hạn nộp': hienNgay(han) }), htmlRaChu(giaiThucThe(x.content))),
      dang_ngay: ngayTu(x.first_published ?? x.updated_at),
      goi_y: han ? { han_nop: han } : {},
    },
  };
}

export const greenhouse = {
  loai: 'greenhouse',
  ten: 'Trang công ty (Greenhouse)',
  mo_ta: 'Tin ở Việt Nam trên trang tuyển dụng của chính công ty, cổng Greenhouse.',
  can_chrome: false,
  truong: truong('tencongty', 'boards.greenhouse.io/tencongty'),
  kiem: kiemTheo(/greenhouse\.io\/(?:v1\/boards\/|embed\/job_board\?for=)?([\w.-]+)/i, 'Greenhouse'),
  gieo: [{ ten: 'Flexport', cau_hinh: { cong_ty: 'flexport' }, bat: true }],
  async *lay(ctx) {
    const uv = await hoiTungCongTy(ctx, 'Greenhouse', async (ma) => ((await ctx.di.json(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(ma)}/jobs?content=true`)).jobs ?? []).map(docMucGreenhouse).filter(Boolean));
    yield* moDan(ctx, uv, async (x) => x.tin);
  },
};

// ---------- Lever

export function docMucLever(x, ma) {
  const noi = [...new Set([x.categories?.location, ...(x.categories?.allLocations ?? [])].map((v) => motDong(v ?? '')).filter(Boolean))];
  const link = String(x.hostedUrl ?? '');
  if (!/^https?:/.test(link) || !(oVietNam(...noi) || x.country === 'VN')) return null;
  const kieu = motDong(x.categories?.commitment ?? '');
  return {
    link,
    tieu_de: motDong(x.text),
    cap_do: kieu,
    tin: {
      tieu_de: motDong(x.text),
      cong_ty: ma,
      noi_lam: noi.join('; '),
      chu_goc: gopChu(dongThongTin({ 'Nơi làm': noi.join('; '), 'Hình thức': kieu }), x.descriptionPlain, ...(x.lists ?? []).map((l) => gopChu(motDong(l?.text ?? ''), htmlRaChu(l?.content))), x.additionalPlain),
      dang_ngay: ngayTu(x.createdAt),
      goi_y: {},
    },
  };
}

export const lever = {
  loai: 'lever',
  ten: 'Trang công ty (Lever)',
  mo_ta: 'Tin ở Việt Nam trên trang tuyển dụng của chính công ty, cổng Lever.',
  can_chrome: false,
  truong: truong('tencongty', 'jobs.lever.co/tencongty'),
  kiem: kiemTheo(/lever\.co\/(?:v0\/postings\/)?([\w.-]+)/i, 'Lever'),
  gieo: [{ ten: 'Lalamove', cau_hinh: { cong_ty: 'lalamove' }, bat: true }],
  async *lay(ctx) {
    const uv = await hoiTungCongTy(ctx, 'Lever', async (ma) => {
      const kq = await ctx.di.json(`https://api.lever.co/v0/postings/${encodeURIComponent(ma)}?mode=json`);
      return (Array.isArray(kq) ? kq : []).map((x) => docMucLever(x, ma)).filter(Boolean);
    });
    yield* moDan(ctx, uv, async (x) => x.tin);
  },
};
