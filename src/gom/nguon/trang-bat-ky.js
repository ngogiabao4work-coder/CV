// Dán link một trang danh sách việc làm bất kỳ: tự đoán link nào là tin, rồi đọc từng tin.
import { Loi } from '../../loi/loi.js';
import { cat, linkSach } from '../../loi/chu.js';
import { chuChinh, h1, layLink, tieuDeTrang } from '../html.js';
import { duocDi, tenTrang } from '../nguoi-di.js';
import { laThucTap } from '../loc.js';
import { docCacTrang, docTinHtml, moDan } from './chung.js';

const CHU_VIEC = /job|viec-?lam|tuyen-?dung|career|recruit|posting|position|vacanc|opening|intern|thuc-tap/i;
const KHONG_PHAI_TIN = /\/(?:login|sign-?in|register|dang-(?:nhap|ky)|cong-ty|company|companies|employer|blog|cam-nang|tag|category|privacy|terms|cv)(?:[/?.]|$)/i;

/** Hình dạng đường dẫn: '/viec-lam/ke-toan-kho-123.html' thành '/viec-lam/*'. Các tin trong một trang luôn cùng hình dạng. */
const hinhDang = (u) => {
  const doan = u.pathname.split('/').filter(Boolean);
  return doan.map((d, i) => (/\d{3,}/.test(d) || d.split('-').length > 3 || i === doan.length - 1 ? '*' : d)).join('/');
};

/** Từ mọi link trong trang, chọn nhóm link giống tin tuyển nhất. */
export function doanLinkTin(links, trang) {
  const nhom = new Map();
  for (const x of links) {
    const u = new URL(x.link);
    if (tenTrang(x.link) !== tenTrang(trang) || x.link === trang || x.chu.length < 8 || KHONG_PHAI_TIN.test(u.pathname)) continue;
    const cuoi = u.pathname.split('/').filter(Boolean).at(-1) ?? '';
    if (!/\d{3,}/.test(u.pathname + u.search) && cuoi.split('-').length < 4) continue;
    const k = hinhDang(u);
    nhom.set(k, [...(nhom.get(k) ?? []), x]);
  }
  const diem = ([k, ds]) => ds.length + (CHU_VIEC.test(k) ? 20 : 0) + 3 * ds.filter((x) => laThucTap(x.chu)).length;
  return [...nhom].sort((a, b) => diem(b) - diem(a))[0]?.[1].map((x) => ({ link: x.link, tieu_de: cat(x.chu, 200) })) ?? [];
}

/** Đọc một trang tin lạ: phiếu JobPosting nếu có, không thì chữ chính của trang. */
export function docTinLa(html, tieuDe = '') {
  const tin = docTinHtml(html);
  if (tin) return tin;
  const chu = cat(chuChinh(html), 20000);
  if (chu.length < 200) return null;
  return { tieu_de: h1(html) || tieuDe || tieuDeTrang(html), cong_ty: '', noi_lam: '', chu_goc: chu, dang_ngay: null, goi_y: {} };
}

/** Khung chung cho nguồn đọc một trang danh sách: dùng cho trang bất kỳ và các trang mở bằng Chrome. */
export async function* gomTuTrang(ctx, cac, { linkTin } = {}) {
  const uv = await docCacTrang(ctx, cac, (html, url) => {
    const links = layLink(html, url);
    if (linkTin) {
      const dung = links.filter((x) => linkTin.test(x.link) && x.chu).map((x) => ({ link: x.link, tieu_de: x.chu }));
      if (dung.length) return dung;
    }
    const ds = doanLinkTin(links, url);
    // người dùng dán thẳng link của một tin
    const mot = ds.length < 3 && docTinHtml(html);
    return mot ? [{ link: url, tieu_de: mot.tieu_de, hang: 3 }] : ds;
  });
  yield* moDan(ctx, uv, async (x) => docTinLa((await ctx.di.trang(x.link)).than, x.tieu_de));
}

export const truongLink = (goiY, macDinh) => ({ khoa: 'link', ten: 'Link trang danh sách', kieu: 'doan', bat_buoc: !macDinh, goi_y: goiY });

export function kiemLink(cauHinh, { duocTrong = false } = {}) {
  const cac = String(cauHinh?.link ?? '').split(/\s+/).filter(Boolean);
  if (!cac.length && !duocTrong) throw new Loi('thieu', 'Cần dán ít nhất một link.');
  if (cac.length > 5) throw new Loi('nhieu', 'Tối đa 5 link một nguồn. Tách thành hai nguồn.');
  for (const l of cac) if (!linkSach(l) || !duocDi(l)) throw new Loi('link_sai', `Link này không mở được: ${cat(l, 60)}. Chép lại cả dòng bắt đầu bằng https://`);
  return { link: cac.map(linkSach).join('\n') };
}

export default {
  loai: 'trang',
  ten: 'Trang bất kỳ',
  mo_ta: 'Dán link trang tuyển dụng của một công ty hay trang việc làm khác. App tự tìm các tin trong đó.',
  can_chrome: false,
  truong: [truongLink('Mỗi dòng một link. Tìm và lọc trên trang đó trước, rồi chép link trên thanh địa chỉ.')],
  kiem: (c) => kiemLink(c),
  async *lay(ctx) {
    yield* gomTuTrang(ctx, ctx.cau_hinh.link.split('\n'));
  },
};
