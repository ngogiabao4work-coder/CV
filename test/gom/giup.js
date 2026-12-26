// Mạng giả cho phần Gom: không bài thử nào trong thư mục này gọi ra ngoài. Mọi công ty đều hư cấu.
import { taoNguoiDi } from '../../src/gom/nguoi-di.js';

export const Y = { tuKhoa: ['tồn kho', 'mua hàng', 'logistics', 'supply chain', 'kế hoạch sản xuất'], tuLoai: ['telesales'], chiThucTap: true, khuVuc: ['hcm', 'dong_nai', 'binh_duong'] };
const la = (x) => typeof x === 'object' && x !== null && !(x instanceof Response);

/** trang: {địa chỉ: chữ | object (JSON) | số (mã lỗi) | hàm(url, tuỳ chọn)}. Địa chỉ lạ ra 404. */
export function mangGia(trang) {
  const daGoi = [];
  const goi = async (url, o) => {
    daGoi.push(url);
    let x = trang[url] ?? 404;
    if (typeof x === 'function') x = await x(url, o);
    if (x instanceof Response) return x;
    if (typeof x === 'number') return new Response('', { status: x, headers: { 'content-type': 'text/html' } });
    return new Response(la(x) ? JSON.stringify(x) : x, { headers: { 'content-type': la(x) ? 'application/json' : 'text/html; charset=utf-8' } });
  };
  return { goi, daGoi };
}

/** Chạy một nguồn với mạng giả, trả về {tin, thay, daCo, daGoi, loi}. */
export async function layHet(nguon, { trang = {}, cau_hinh = {}, y = {}, co = [], toiDaTin = 25, homNay = '2026-12-25', ...khac } = {}) {
  const { goi, daGoi } = mangGia(trang);
  const kq = { tin: [], thay: 0, daCo: 0, daGoi, loi: null, buoc: [] };
  const ngu = async () => {};
  const ctx = { cau_hinh, di: taoNguoiDi({ ten: nguon.ten, goi, ngu }), coLink: (l) => co.includes(l), thay: (n) => (kq.thay += n), daCo: () => kq.daCo++, buoc: (c) => kq.buoc.push(c), y: { ...Y, ...y }, toiDaTin, nho: new Set(), matKhau: () => null, homNay, ngu, ...khac };
  try {
    for await (const t of nguon.lay(ctx)) kq.tin.push(t);
  } catch (e) {
    kq.loi = e;
  }
  return kq;
}

export const phieu = (o) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'JobPosting', ...o })}</script>`;
export const DAI = 'Theo dõi tồn kho hằng ngày, đối chiếu số liệu với kho và báo cáo cho trưởng nhóm. '.repeat(4).trim();
