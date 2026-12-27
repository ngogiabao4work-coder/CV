// GIAO DIỆN CHUNG CỦA MỘT NGUỒN
//
//   export default {
//     loai: 'careerviet',            // khoá, lưu trong bảng nguon.loai
//     ten: 'CareerViet',
//     mo_ta: 'một câu cho người dùng',
//     can_chrome: false,             // true: ctx.di mở trang bằng cửa sổ Chrome thật
//     truong: [{khoa, ten, kieu, bat_buoc, goi_y, lua_chon?}],   // kieu: chu|link|so|doan|chon|co|mat_khau
//     gieo: [{ten, cau_hinh, bat}],  // nguồn gieo sẵn lần đầu (có thể bỏ trống)
//     gieo_sau: true,                // nguồn ra sau: máy đang dùng app bản cũ cũng được thêm một lần
//     kiem(cau_hinh) -> cau_hinh     // tuỳ chọn: dọn và kiểm lúc lưu, sai thì ném Loi
//     async *lay(ctx) { yield tin }
//   }
//
//   tin = {link, tieu_de, cong_ty, noi_lam, chu_goc, dang_ngay, goi_y}
//     chu_goc: chữ của tin như trang viết. goi_y: chỉ những gì trang ghi rõ trong dữ liệu có cấu trúc.
//     Thêm tu_dan: true nếu chính người dùng gửi tin này vào (thư tự gửi), để bộ lọc không giấu.
//
//   ctx = {
//     cau_hinh,
//     di,                 // người đi lấy (nguoi-di.js): di.trang(url) -> {than, url}, di.json(url, {gui})
//     coLink(link),       // đã có tin này trong máy chưa
//     thay(n),            // cộng thêm n tin đúng ý đã thấy trong danh sách, kể cả tin cũ (để biết nguồn hỏng hay chỉ là hết tin mới)
//     daCo(),             // vừa bỏ qua một tin đã có trong máy
//     buoc(cau),          // câu đang hiện cho người dùng
//     y: {tuKhoa, tuLoai, chiThucTap, khuVuc},
//     toiDaTin,           // số tin mở tối đa trong lượt
//     nho,                // Set nhớ tới khi tắt app, riêng từng nguồn
//     matKhau(ten), hieu, homNay, ngu(ms),
//     // nguồn can_chrome: di là người đi lấy bằng Chrome (chrome.js), có thêm di.tab
//   }
//
// Gặp chặn: di.trang/di.json tự ném BiChan, nguồn cứ để nó bay lên cho phần chạy (chay.js) lo.
import { sach } from '../../loi/chu.js';
import { hienNgay } from '../../loi/ngay.js';
import { docJobPosting, h1, htmlRaChu, jsonLd, laTinTuyen } from '../html.js';
import { ngoaiVung, xepHang } from '../loc.js';
import { LoiTrang } from '../nguoi-di.js';

const MO_HO_TOI_DA = 15;

/** Các dòng "Nhãn: giá trị" từ dữ liệu trang đã ghi, bỏ dòng trống. */
export const dongThongTin = (o) =>
  Object.entries(o)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');

export const gopChu = (...phan) => sach(phan.filter(Boolean).join('\n\n'));

/** Đọc trang chi tiết nhờ phiếu JobPosting; phần chữ nhìn thấy trên trang do từng nguồn cắt. */
export function docTinHtml(html, { cat } = {}) {
  const o = jsonLd(html).find(laTinTuyen);
  if (!o) return null;
  const p = docJobPosting(o);
  const thay = cat?.(htmlRaChu(html));
  const dau = dongThongTin({ 'Nơi làm': p.noi_lam, 'Hạn nộp': hienNgay(p.goi_y.han_nop) });
  return { tieu_de: p.tieu_de || h1(html), cong_ty: p.cong_ty, noi_lam: p.noi_lam, dang_ngay: p.dang_ngay, goi_y: p.goi_y, chu_goc: thay && thay.length > 200 ? thay : gopChu(dau, p.mo_ta) };
}

/**
 * Mở dần các tin tìm thấy: bỏ tin đã có, đúng ngành trước, tin chưa rõ chỉ mở một ít.
 *   ungVien: [{link, tieu_de, cap_do?, hang?, noi?}]     mo(uv) -> tin | null
 */
export async function* moDan(ctx, ungVien, mo) {
  const roi = new Set();
  const chon = [];
  let co = 0;
  for (const uv of ungVien) {
    if (roi.has(uv.link)) continue;
    roi.add(uv.link);
    const hang = uv.hang ?? xepHang(uv.tieu_de, ctx.y, uv.cap_do);
    // trang đã ghi nơi làm trong danh sách thì khỏi mở tin ngoài vùng
    if (!hang || (uv.noi && ngoaiVung(`${uv.tieu_de}, ${uv.noi}`, ctx.y.khuVuc))) continue;
    co++;
    if (!ctx.coLink(uv.link)) chon.push({ ...uv, hang });
    else ctx.daCo();
  }
  ctx.thay(co);
  chon.sort((a, b) => b.hang - a.hang);
  let moHo = 0;
  let daMo = 0;
  let hongLien = 0;
  for (const uv of chon) {
    if (daMo >= ctx.toiDaTin) return;
    if (uv.hang === 1 && ++moHo > MO_HO_TOI_DA) return;
    ctx.buoc(`Đang đọc: ${uv.tieu_de}`);
    try {
      const tin = await mo(uv);
      daMo++;
      hongLien = 0;
      if (tin) yield { link: uv.link, ...tin };
    } catch (e) {
      // một tin hỏng thì bỏ qua; bốn tin hỏng liền là trang có chuyện
      if (!(e instanceof LoiTrang) || ++hongLien >= 4) throw e;
    }
  }
}

/** Làm lần lượt từng mục, gộp kết quả. Một mục hỏng thì đi tiếp; mọi mục đều hỏng mới báo lỗi. */
export async function lanLuot(ctx, cac, lam) {
  const ra = [];
  let duoc = 0;
  let hong = null;
  for (const [i, x] of cac.entries()) {
    ctx.buoc(`Đang xem danh sách, trang ${i + 1}/${cac.length}`);
    try {
      ra.push(...(await lam(x)));
      duoc++;
    } catch (e) {
      if (!(e instanceof LoiTrang)) throw e;
      hong = e;
    }
  }
  if (hong && !duoc) throw hong;
  return ra;
}

/**
 * Lật từng danh sách tới khi hết tin mới.   cac: [{url: (trang) -> link, toiDa}]
 * Trang nào không thêm được link nào thì coi như hết; mọi danh sách đều hỏng mới báo lỗi.
 */
export async function docToiHet(ctx, cac, doc) {
  const ra = new Map();
  let duoc = 0;
  let hong = null;
  for (const [i, { url, toiDa }] of cac.entries()) {
    const daThay = new Set();
    let hongLien = 0;
    for (let trang = 1; trang <= toiDa && hongLien < 2; trang++) {
      ctx.buoc(`Đang xem danh sách ${i + 1}/${cac.length}, trang ${trang}`);
      let ds;
      try {
        const kq = await ctx.di.trang(url(trang));
        ds = doc(kq.than, kq.url);
        duoc++;
        hongLien = 0;
      } catch (e) {
        if (!(e instanceof LoiTrang)) throw e;
        hong = e;
        hongLien++;
        continue;
      }
      const cu = daThay.size;
      for (const x of ds) {
        daThay.add(x.link);
        if (!ra.has(x.link)) ra.set(x.link, x);
      }
      if (daThay.size === cu) break;
    }
  }
  if (hong && !duoc) throw hong;
  return [...ra.values()];
}

/** Gọi tên tiếng Anh thì các trang mới lòi ra nhiều tin của công ty nước ngoài. */
export const TIM_INTERN = ['supply chain intern', 'logistics intern', 'purchasing intern', 'procurement intern', 'planning intern', 'warehouse intern'];

export const docCacTrang = (ctx, cac, doc) =>
  lanLuot(ctx, cac, async (url) => {
    const kq = await ctx.di.trang(url);
    return doc(kq.than, kq.url);
  });
