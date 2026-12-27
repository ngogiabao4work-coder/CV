// Bộ lọc: giấu tin không hợp, nhưng luôn nói lý do để xem lại được.
import { khoa } from '../loi/chu.js';
import { hienNgay } from '../loi/ngay.js';
import { TEN_VUNG } from './vung.js';

/** Phần vị trí trong tiêu đề, bỏ tên công ty đứng trước chữ "tuyển dụng". */
const viTri = (tieuDe) => khoa(tieuDe).replace(/^.*?\btuyen(?: dung)? /, '');

const nhoTu = new WeakMap();
function dsKhoa(ds) {
  let r = nhoTu.get(ds);
  if (!r) nhoTu.set(ds, (r = ds.map((t) => ({ chu: t, k: ` ${khoa(t)} ` })).filter((t) => t.k.trim())));
  return r;
}
/** Từ khoá có mặt (khớp trọn từ, không phân biệt dấu). than phải có dấu cách hai đầu. */
const co = (than, ds) => dsKhoa(ds).filter((t) => than.includes(t.k));

function soLan(than, k, toiDa) {
  let n = 0;
  for (let i = than.indexOf(k); i >= 0 && n < toiDa; i = than.indexOf(k, i + k.length - 1)) n++;
  return n;
}

// Công ty logistics cũng tuyển nhân sự, marketing: mô tả đầy chữ "logistics" nhưng việc thì không phải.
const NGANH_KHAC = /\b(?:hr|hrbp|human resources?|nhan su|tuyen dung nhan|talent|recruiter|marketing|ke toan|accounting|accountant|kiem toan|livestream|design(?:er)?|thiet ke|content|media|truyen thong|social|photo\w*|finance|tai chinh|legal|phap che|developer|software|partnerships?)\b/;

/**
 * @param tin {tieu_de, cong_ty, chu_goc}
 * @param dat {tu_khoa, tu_loai, khu_vuc, chi_thuc_tap}
 * @returns lý do giấu (chuỗi) hoặc null
 */
export function lyDoAn(tin, phieu, dat, homNay) {
  const { ngay, kieu } = phieu.han_nop;
  if (ngay && ngay < homNay && kieu === 'ro') return `Đã quá hạn nộp (${hienNgay(ngay)})`;
  if (dat.chi_thuc_tap && phieu.la_thuc_tap === false) return 'Không phải tin thực tập';
  const { vung } = phieu.noi_lam;
  if (dat.khu_vuc.length && vung.length && !vung.includes('tu_xa') && !vung.some((v) => dat.khu_vuc.includes(v))) return `Khác khu vực: ${vung.map((v) => TEN_VUNG[v]).join(', ')}`;
  const dau = ` ${khoa(`${tin.tieu_de} ${phieu.vi_tri ?? ''}`)} `;
  const loaiDau = co(`${dau}${khoa(tin.cong_ty)} `, dat.tu_loai)[0];
  if (loaiDau) return `Có từ bạn muốn loại: "${loaiDau.chu}"`;
  if (!dat.tu_khoa.length) return null;
  const viec = viTri(tin.tieu_de);
  const khac = NGANH_KHAC.exec(viec);
  if (khac && !co(` ${viec} `, dat.tu_khoa).length) return `Tiêu đề là việc ngành khác (${khac[0]})`;
  if (co(dau, dat.tu_khoa).length) return null;
  const than = ` ${khoa(tin.chu_goc)} `;
  const loaiThan = co(than, dat.tu_loai)[0];
  if (loaiThan) return `Có từ bạn muốn loại: "${loaiThan.chu}"`;
  const thay = co(than, dat.tu_khoa);
  if (thay.length >= 2 || (thay.length === 1 && soLan(than, thay[0].k, 3) >= 3)) return null;
  return 'Không thấy từ khoá ngành bạn tìm';
}
