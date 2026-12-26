import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { khoa } from '../../src/loi/chu.js';

/*
 * Chấm bộ đọc tin bằng mẫu có đáp án đọc tay.
 *   <ten>.txt   nguyên văn tin (hư cấu)
 *   <ten>.json  { bay, hom_nay, cho_san: tham số thứ hai của docTin, phieu: chỉ những trường cần chấm,
 *                 yeu_cau: [{goc, loai, ky_nang: id | [id nào cũng được] | null}], cam: [kỹ năng không được xuất hiện] }
 * Lỗi NẶNG: hạn nộp sai hoặc tự đoán, kỹ năng bịa, email sai, câu gốc không có trong tin. Một lỗi nặng là trượt.
 */

export function docMau(thuMuc) {
  return readdirSync(thuMuc).filter((f) => f.endsWith('.txt')).sort().map((f) => ({
    ten: f.slice(0, -4),
    chu: readFileSync(join(thuMuc, f), 'utf8'),
    dap: JSON.parse(readFileSync(join(thuMuc, f.slice(0, -4) + '.json'), 'utf8')),
  }));
}

const chuoi = (v) => (Array.isArray(v) ? [...v].sort().join('+') : typeof v === 'string' ? khoa(v) : String(v));

export function cham(mau, phieu) {
  const { dap } = mau;
  const nang = [];
  const nhe = [];
  let tong = 0;
  let dung = 0;
  const diem = (ok, cau) => {
    tong++;
    if (ok) dung++;
    else nhe.push(cau);
  };

  const p = dap.phieu;
  if (phieu.han_nop.ngay !== p.han_nop.ngay) nang.push(`hạn nộp ra ${phieu.han_nop.ngay}, đúng là ${p.han_nop.ngay}`);
  if (chuoi(phieu.cach_nop.email) !== chuoi(p.cach_nop.email)) nang.push(`email ra ${phieu.cach_nop.email}, đúng là ${p.cach_nop.email}`);
  if (/^javascript:/i.test(phieu.cach_nop.link ?? '')) nang.push('link nộp là javascript:');
  diem(phieu.han_nop.kieu === p.han_nop.kieu, `kiểu hạn ra ${phieu.han_nop.kieu}, đúng là ${p.han_nop.kieu}`);
  for (const k of ['la_thuc_tap', 'cong_ty', 'vi_tri']) diem(chuoi(phieu[k]) === chuoi(p[k]), `${k} ra "${phieu[k]}", đúng là "${p[k]}"`);
  for (const nhom of ['noi_lam', 'thoi_gian', 'sinh_vien', 'cach_nop']) {
    for (const [k, v] of Object.entries(p[nhom] ?? {})) {
      if (k === 'email') continue;
      diem(chuoi(phieu[nhom]?.[k] ?? null) === chuoi(v), `${nhom}.${k} ra ${JSON.stringify(phieu[nhom]?.[k])}, đúng là ${JSON.stringify(v)}`);
    }
  }

  for (const y of dap.yeu_cau) {
    const ds = [y.ky_nang].flat().filter(Boolean);
    const thay = phieu.yeu_cau.filter((x) => (ds.length ? ds.includes(x.ky_nang) : khoa(x.goc ?? x.chu).includes(khoa(y.goc))));
    diem(thay.length > 0, `sót yêu cầu "${y.goc}" (${ds.join('/') || 'không có mã'})`);
    if (thay.length) diem(thay.some((x) => x.loai === y.loai), `"${y.goc}" ra ${thay[0].loai}, đúng là ${y.loai}`);
  }
  for (const c of dap.cam) {
    const x = phieu.yeu_cau.find((z) => z.ky_nang === c);
    if (x) nang.push(`kỹ năng không có trong yêu cầu: ${c}, lấy từ "${x.goc}"`);
  }

  const chu = khoa(mau.chu);
  const goc = [...Object.entries(phieu.goc ?? {}), ...phieu.yeu_cau.map((y) => [`yeu_cau ${y.id}`, y.goc])];
  for (const [k, g] of goc) if (g && !chu.includes(khoa(g))) nang.push(`câu gốc của ${k} không có trong tin: "${String(g).slice(0, 80)}"`);
  return { ten: mau.ten, nang, nhe, tong, dung };
}
