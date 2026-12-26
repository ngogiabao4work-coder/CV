// So một tin với kho của người dùng, bằng luật. Không chấm phần trăm: chỉ nói vướng gì, có gì, thiếu gì.
import { bam } from '../loi/chu.js';
import { congNgay, hienNgay, ngayEn, ngayHopLe } from '../loi/ngay.js';
import { kyNang, tenKyNang, tenThap } from '../doc/ky-nang.js';
import { TEN_VUNG } from '../doc/vung.js';

const BAC = { co: 3, moi_hoc: 2, chua_hoi: 1, chua_tung: 0 };
const so = (n) => String(n).replace('.', ',');
export const noi = (ds, toiDa = 3) => {
  const d = ds.length > toiDa ? [...ds.slice(0, toiDa), `${ds.length - toiDa} thứ nữa`] : ds;
  return d.length < 2 ? (d[0] ?? '') : `${d.slice(0, -1).join(', ')} và ${d.at(-1)}`;
};
/** 'YYYY-MM' -> ngày đầu, ngày cuối tháng. */
const dau = (bd) => (ngayHopLe(bd) ? bd : `${bd}-01`);
const cuoi = (bd) => {
  if (ngayHopLe(bd)) return bd;
  const [n, t] = bd.split('-').map(Number);
  return congNgay(`${t === 12 ? n + 1 : n}-${String((t % 12) + 1).padStart(2, '0')}-01`, -1);
};
const hienBd = (bd) => (ngayHopLe(bd) ? hienNgay(bd) : `tháng ${+bd.slice(5)}/${bd.slice(0, 4)}`);

/**
 * Từng điều kiện đi làm. muc: 'cung' thì vướng là khoan; 'mem' thì vẫn nộp, hỏi thêm.
 * @returns {{ten, ket:'dat'|'vuong'|'chua_ro', chu, goc, muc?, hoi?}[]}
 */
function xetDieuKien(tin, p, dk, nay) {
  const en = p.ngon_ngu === 'en';
  const ra = [];
  const them = (ten, ket, chu, goc, o = {}) => ra.push({ ten, ket, chu, goc: goc ?? null, ...o });

  const h = p.han_nop;
  if (h.ngay && h.ngay < nay) {
    if (tin.han_xac_nhan || h.kieu === 'ro') them('Hạn nộp', 'vuong', `Hạn nộp ${hienNgay(h.ngay)} đã qua.`, p.goc.han_nop, { muc: 'cung' });
    else them('Hạn nộp', 'chua_ro', `Hạn ${hienNgay(h.ngay)} có thể đã qua. Tin không ghi năm nên bạn xem lại.`, p.goc.han_nop, { muc: 'mem', hoi: en ? 'Is this position still open for applications?' : 'Dạ cho em hỏi vị trí này còn nhận hồ sơ không ạ?' });
  } else if (h.ngay) them('Hạn nộp', 'dat', `Còn nhận tới ${hienNgay(h.ngay)}${h.kieu === 'suy_nam' && !tin.han_xac_nhan ? ' (tin không ghi năm, app tự suy)' : ''}.`, p.goc.han_nop);
  else if (h.kieu === 'toi_khi_du') them('Hạn nộp', 'dat', 'Nhận tới khi đủ người, nộp sớm thì hơn.', p.goc.han_nop);
  else if (h.chu || p.goc.han_nop) them('Hạn nộp', 'chua_ro', 'Tin có nhắc một ngày mà app chưa chắc là hạn nộp, bạn xem lại.', p.goc.han_nop ?? h.chu);

  const v = p.noi_lam.vung;
  const kv = dk.khu_vuc ?? [];
  const tenV = v.map((x) => TEN_VUNG[x]).filter(Boolean).join(', ');
  const noiCo = p.noi_lam.chu ?? tenV;
  if (!v.length) them('Nơi làm', 'chua_ro', noiCo ? `Tin ghi "${noiCo}", app chưa rõ là vùng nào.` : 'Tin không ghi rõ nơi làm.', p.goc.noi_lam);
  else if (v.includes('tu_xa')) them('Nơi làm', 'dat', v.length > 1 ? `Có phần làm từ xa (${tenV}).` : 'Làm từ xa.', p.goc.noi_lam);
  else if (!kv.length) them('Nơi làm', 'chua_ro', `Làm ở ${tenV}. Bạn chưa khai đi làm được ở đâu.`, p.goc.noi_lam);
  else if (v.some((x) => kv.includes(x))) them('Nơi làm', 'dat', `Làm ở ${tenV}.`, p.goc.noi_lam);
  else them('Nơi làm', 'vuong', `Làm ở ${noiCo}, ngoài vùng bạn khai (${kv.map((x) => TEN_VUNG[x] ?? x).join(', ')}).`, p.goc.noi_lam, { muc: 'cung' });

  const t = p.thoi_gian;
  const bdTin = t.bat_dau && t.bat_dau !== 'som_nhat' ? t.bat_dau : null;
  const luc = bdTin && dau(bdTin) > nay ? dau(bdTin) : (dk.bat_dau_tu ?? nay) > nay ? dk.bat_dau_tu : nay;
  const sv = p.sinh_vien;
  if (sv.con_sv === true) {
    if (!dk.con_sv_toi) them('Còn là sinh viên', 'chua_ro', 'Tin chỉ nhận người còn đi học. Bạn chưa khai còn là sinh viên tới khi nào.', p.goc.sinh_vien);
    else if (dk.con_sv_toi < nay) them('Còn là sinh viên', 'vuong', `Tin chỉ nhận người còn đi học, bạn khai là sinh viên tới ${hienNgay(dk.con_sv_toi)}.`, p.goc.sinh_vien, { muc: 'cung' });
    else if (dk.con_sv_toi < luc) them('Còn là sinh viên', 'chua_ro', `Tin cần người còn đi học, mà tới lúc bắt đầu có thể bạn đã xong (${hienNgay(dk.con_sv_toi)}).`, p.goc.sinh_vien, { muc: 'mem', hoi: en ? `I expect to graduate around ${dk.con_sv_toi.slice(0, 7)}. Would I still be eligible?` : `Dạ em dự kiến tốt nghiệp khoảng tháng ${+dk.con_sv_toi.slice(5, 7)}/${dk.con_sv_toi.slice(0, 4)}, như vậy em còn đủ điều kiện không ạ?` });
    else them('Còn là sinh viên', 'dat', 'Tin nhận sinh viên, bạn còn đang học.', p.goc.sinh_vien);
  } else if (sv.con_sv === false) {
    if (!dk.con_sv_toi) them('Đã tốt nghiệp', 'chua_ro', 'Tin chỉ nhận người đã tốt nghiệp. Bạn chưa khai ngày dự kiến tốt nghiệp.', p.goc.sinh_vien);
    else if (dk.con_sv_toi > luc) them('Đã tốt nghiệp', 'vuong', `Tin chỉ nhận người đã tốt nghiệp, bạn còn đi học tới ${hienNgay(dk.con_sv_toi)}.`, p.goc.sinh_vien, { muc: 'cung' });
    else them('Đã tốt nghiệp', 'dat', 'Tới lúc bắt đầu thì bạn đã tốt nghiệp.', p.goc.sinh_vien);
  } else if (sv.chu) them('Sinh viên', 'dat', 'Tin nhận cả người còn học lẫn người vừa tốt nghiệp.', p.goc.sinh_vien);

  const n = t.ngay_tuan ?? (t.toan_thoi_gian ? 5 : null);
  if (n) {
    const [it, nhieu] = t.buoi_tuan ?? [];
    const canChu = it ? `${it === nhieu ? it : `${it}-${nhieu}`} buổi mỗi tuần` : t.ngay_tuan ? `${so(n)} ngày mỗi tuần` : 'người làm toàn thời gian';
    if (!dk.ngay_tuan) them('Số ngày mỗi tuần', 'chua_ro', `Tin cần ${canChu}. Bạn chưa khai đi làm được mấy ngày.`, p.goc.thoi_gian);
    else if (dk.ngay_tuan < Math.floor(n)) them('Số ngày mỗi tuần', 'vuong', `Tin cần ${canChu}, bạn khai ${dk.ngay_tuan} ngày.`, p.goc.thoi_gian, { muc: 'mem', hoi: en ? `I can work ${dk.ngay_tuan} days per week. Would that be possible for this position?` : `Dạ em đi làm được ${dk.ngay_tuan} ngày mỗi tuần, vị trí này có sắp xếp được không ạ?` });
    else if (it && dk.ngay_tuan < nhieu) them('Số ngày mỗi tuần', 'chua_ro', `Tin cần ${canChu}, có thể gom lại hoặc rải ra nhiều ngày. Bạn đi được ${dk.ngay_tuan} ngày, nên hỏi họ xếp buổi ra sao.`, p.goc.thoi_gian, { hoi: en ? `The posting mentions ${it === nhieu ? it : `${it}-${nhieu}`} sessions per week. How many days would that be?` : `Dạ ${canChu} thì xếp vào mấy ngày ạ? Em đi làm được ${dk.ngay_tuan} ngày mỗi tuần.` });
    else them('Số ngày mỗi tuần', 'dat', `Tin cần ${canChu}, bạn đi được ${dk.ngay_tuan} ngày.`, p.goc.thoi_gian);
  }
  if (t.toan_thoi_gian === true && dk.toan_thoi_gian === false) them('Làm cả ngày', 'vuong', 'Tin cần làm cả ngày, bạn khai chỉ làm được nửa ngày.', p.goc.thoi_gian, { muc: 'mem', hoi: en ? 'I am available for half days. Is a part-time schedule possible?' : 'Dạ em chỉ sắp xếp được nửa ngày, bên mình có nhận làm bán thời gian không ạ?' });
  if (t.so_thang) {
    if (!dk.so_thang) them('Số tháng', 'chua_ro', `Tin cần ${so(t.so_thang)} tháng. Bạn chưa khai làm được mấy tháng.`, p.goc.thoi_gian);
    else if (dk.so_thang < t.so_thang) them('Số tháng', 'vuong', `Tin cần ${so(t.so_thang)} tháng, bạn khai ${dk.so_thang} tháng.`, p.goc.thoi_gian, { muc: 'mem', hoi: en ? `I am available for ${dk.so_thang} months. Could the internship length be adjusted?` : `Dạ em thực tập được ${dk.so_thang} tháng, bên mình có linh động thời gian không ạ?` });
    else them('Số tháng', 'dat', `Tin cần ${so(t.so_thang)} tháng, bạn làm được ${dk.so_thang} tháng.`, p.goc.thoi_gian);
  }
  if (t.bat_dau) {
    const muon = dk.bat_dau_tu;
    const hoiBd = muon && (en ? `I can start from ${ngayEn(muon)}. Would that work for your team?` : `Dạ em bắt đầu được từ ngày ${hienNgay(muon)}, như vậy có kịp không ạ?`);
    if (!muon) them('Ngày bắt đầu', 'chua_ro', `${bdTin ? `Tin ghi bắt đầu ${hienBd(bdTin)}` : 'Tin cần người vào sớm'}. Bạn chưa khai đi làm được từ khi nào.`, p.goc.thoi_gian);
    else if (!bdTin) {
      if (muon > congNgay(nay, 30)) them('Ngày bắt đầu', 'vuong', `Tin cần người vào sớm, bạn khai từ ${hienNgay(muon)}.`, p.goc.thoi_gian, { muc: 'mem', hoi: hoiBd });
      else them('Ngày bắt đầu', 'dat', 'Tin cần người vào sớm, bạn vào được trong tháng tới.', p.goc.thoi_gian);
    } else if (muon <= cuoi(bdTin)) them('Ngày bắt đầu', 'dat', `Tin ghi bắt đầu ${hienBd(bdTin)}, bạn kịp.`, p.goc.thoi_gian);
    else them('Ngày bắt đầu', 'vuong', `Tin ghi bắt đầu ${hienBd(bdTin)}, bạn khai từ ${hienNgay(muon)}.`, p.goc.thoi_gian, { muc: 'mem', hoi: hoiBd });
  }
  if (p.la_thuc_tap === false) them('Loại việc', 'vuong', 'Tin này tuyển nhân viên, không phải thực tập.', null, { muc: 'mem', hoi: en ? 'Would you consider an intern for this position?' : 'Dạ vị trí này có nhận sinh viên thực tập không ạ?' });
  return ra;
}

const xetDuoc = (y) => Boolean(y.ky_nang) && !['mem', 'dieu_kien'].includes(y.nhom) && y.ky_nang !== 'tieng_viet';

/** Mức của từng yêu cầu. ghiDe: Map(id yêu cầu -> {muc, viec, vi_sao}) khi AI đọc thêm. */
function xetYeuCau(p, kho, ghiDe) {
  const ten = new Map(kho.viec.map((v) => [v.id, v.ten]));
  const viecCua = (ids) => ids.filter((i) => ten.has(i)).map((i) => ({ id: i, ten: ten.get(i) }));
  return p.yeu_cau.map((y) => {
    const k = y.ky_nang ? kho.ky_nang.get(y.ky_nang) : null;
    const muc = k?.muc ?? (xetDuoc(y) ? 'chua_hoi' : 'tu_xet');
    const g = ghiDe?.get(y.id);
    if (g && (muc === 'chua_hoi' || muc === 'tu_xet')) return { ...y, muc: g.muc, viec: viecCua(g.viec), vi_sao: g.vi_sao };
    const viec = !k || muc === 'chua_tung' ? [] : viecCua(k.viec);
    const nho = k?.tu ? `Bạn có dùng ${tenThap(k.tu)}, vậy là đủ. ` : '';
    let vi_sao;
    if (muc === 'co') vi_sao = viec.length ? `${nho}Thấy ở: ${viec.slice(0, 2).map((v) => `“${v.ten}”`).join(', ')}.` : nho.trim() || 'Bạn nói có dùng, nhưng chưa ghi việc nào có dùng tới.';
    else if (muc === 'moi_hoc') vi_sao = 'Bạn ghi là mới học. Được hỏi thì nói đúng mức đó.';
    else if (muc === 'chua_tung') vi_sao = 'Bạn chưa từng dùng.';
    else if (muc === 'chua_hoi') vi_sao = 'App chưa biết bạn có dùng thứ này không.';
    else vi_sao = 'Câu này app không chấm được, bạn tự xét.';
    return { ...y, muc, viec, vi_sao };
  });
}

/** Mỗi nhóm "có một trong các thứ này" tính là một yêu cầu, lấy mức tốt nhất. */
function gomNhom(yeuCau, loai) {
  const ra = new Map();
  for (const y of yeuCau) {
    if (y.loai !== loai || y.muc === 'tu_xet' || !xetDuoc(y)) continue;
    const k = y.mot_trong ? `g:${y.mot_trong}` : `k:${y.ky_nang}`;
    const cu = ra.get(k);
    if (!cu) ra.set(k, { muc: y.muc, ids: [y.ky_nang] });
    else {
      if (!cu.ids.includes(y.ky_nang)) cu.ids.push(y.ky_nang);
      if (BAC[y.muc] > BAC[cu.muc]) cu.muc = y.muc;
    }
  }
  return [...ra.values()].map((x) => ({ ...x, ten: x.ids.map(tenThap).join(' hoặc ') }));
}

const giuaCau = (s) => s.charAt(0).toLowerCase() + s.slice(1).replace(/\.$/, '');

function cauKyNang(bb, dem, duoc, xet) {
  if (!dem.bat_buoc) return 'Tin không đòi kỹ năng nào mà app xét được';
  if (duoc === dem.bat_buoc) return dem.bat_buoc === 1 ? `Có ${bb[0].ten}, yêu cầu bắt buộc duy nhất` : `Đủ cả ${dem.bat_buoc} yêu cầu bắt buộc`;
  const thieu = bb.filter((x) => x.muc === 'chua_tung').map((x) => x.ten);
  const chua = bb.filter((x) => x.muc === 'chua_hoi').map((x) => x.ten);
  if (!xet) return `Tin đòi ${noi(chua)}, app chưa biết bạn có dùng không`;
  return [`Đủ ${duoc}/${dem.bat_buoc} yêu cầu bắt buộc`, thieu.length && `thiếu ${noi(thieu)}`, chua.length && `chưa biết bạn có ${noi(chua, 2)} không`].filter(Boolean).join(', ');
}

export function ketLuan(tin, kho, nay, { ghiDe = null, bang = 'luat' } = {}) {
  const p = tin.phieu;
  const dk = xetDieuKien(tin, p, kho.dieu_kien, nay);
  const yeu_cau = xetYeuCau(p, kho, ghiDe);
  const bb = gomNhom(yeu_cau, 'bat_buoc');
  const tot = gomNhom(yeu_cau, 'co_thi_tot');
  const dem = { bat_buoc: bb.length, co: 0, moi_hoc: 0, thieu: 0, chua_hoi: 0 };
  for (const x of bb) dem[x.muc === 'chua_tung' ? 'thieu' : x.muc]++;

  // Ngoại ngữ khác tiếng Anh mà bắt buộc: thiếu là vướng thật, không học kịp trong vài tuần.
  for (const x of bb) {
    if (!x.ids.every((id) => kyNang(id).nhom === 'ngoai_ngu' && id !== 'tieng_anh')) continue;
    const goc = yeu_cau.find((y) => x.ids.includes(y.ky_nang))?.goc ?? null;
    if (x.muc === 'chua_tung') dk.push({ ten: 'Ngoại ngữ', ket: 'vuong', chu: `Tin bắt buộc ${x.ten}, bạn chưa biết.`, goc, muc: 'cung' });
    else if (x.muc === 'chua_hoi') dk.push({ ten: 'Ngoại ngữ', ket: 'chua_ro', chu: `Tin bắt buộc ${x.ten}, bạn chưa nói có biết không.`, goc, muc: 'mem' });
  }

  const cung = dk.filter((d) => d.muc === 'cung');
  const mem = dk.filter((d) => d.muc === 'mem');
  const duoc = dem.co + dem.moi_hoc;
  const xet = duoc + dem.thieu;
  const chuaBiet = dem.chua_hoi * 2 > dem.bat_buoc; // chưa biết quá nửa thì không có gì để nói "nên nộp"
  const ket = cung.length ? 'khoan' : mem.length || chuaBiet || duoc * 2 < xet ? 'hoi_them' : 'nen_nop';
  const cauKn = cauKyNang(bb, dem, duoc, xet);

  let cau;
  if (ket === 'khoan') cau = `Khoan. ${cung[0].chu}`;
  else if (ket === 'nen_nop') cau = `Nên nộp. ${cauKn}.`;
  else if (mem.length) cau = mem[0].hoi ? `${chuaBiet ? 'Hỏi thêm trước đã' : 'Cứ nộp, hỏi thêm'}: ${giuaCau(mem[0].chu)}.` : `Xem lại trước khi nộp: ${giuaCau(mem[0].chu)}.`;
  else cau = `${chuaBiet ? 'Trả lời vài câu trước đã' : 'Cân nhắc rồi nộp'}. ${cauKn}.`;

  const ly_do = [...cung.slice(1), ...(ket === 'khoan' ? mem : mem.slice(1))].map((d) => d.chu);
  // Điều còn chưa rõ phải nằm ngay trong khung kết luận, không để người đọc cuộn xuống mới biết.
  if (ket !== 'khoan') ly_do.push(...dk.filter((d) => d.ket === 'chua_ro' && !mem.includes(d)).slice(0, 3).map((d) => `Chưa rõ: ${giuaCau(d.chu)}.`));
  if (dem.bat_buoc && !cau.includes(cauKn)) ly_do.push(`${cauKn}.`);
  const them = tot.filter((x) => x.muc === 'co' || x.muc === 'moi_hoc').map((x) => x.ten);
  if (them.length) ly_do.push(`Có ${noi(them)}, tin ghi là ưu tiên.`);
  const chuaCo = [...new Set(yeu_cau.filter((y) => y.loai === 'bat_buoc' && y.muc === 'co' && !y.viec.length && xetDuoc(y)).map((y) => tenThap(y.ky_nang)))];
  if (chuaCo.length && ket !== 'khoan') ly_do.push(`Bạn có ${noi(chuaCo)} nhưng chưa ghi việc nào có dùng tới.`);

  const en = p.ngon_ngu === 'en';
  const cau_hoi = dk.filter((d) => d.muc === 'mem' || d.ket === 'chua_ro').map((d) => d.hoi).filter(Boolean);
  if (ket !== 'khoan') {
    if (!p.noi_lam.vung.length && !p.noi_lam.chu) cau_hoi.push(en ? 'Where is the workplace for this position?' : 'Dạ cho em hỏi vị trí này làm ở đâu ạ?');
    if (!p.thoi_gian.ngay_tuan && p.thoi_gian.toan_thoi_gian === null) cau_hoi.push(en ? 'How many days per week are interns expected to work?' : 'Dạ vị trí này cần đi làm mấy ngày mỗi tuần ạ?');
    if (!p.tro_cap.chu && p.la_thuc_tap !== false) cau_hoi.push(en ? 'Is there an allowance for this internship?' : 'Dạ cho em hỏi vị trí thực tập này có trợ cấp không ạ?');
  }

  const HANG = { nen_nop: 200, hoi_them: 100, khoan: 0 };
  const diem_xep =
    HANG[ket] +
    Math.max(-40, Math.min(60, dem.co * 10 + dem.moi_hoc * 5 - dem.thieu * 6 - dem.chua_hoi * 2)) +
    Math.min(12, them.length * 3) +
    dk.filter((d) => d.ket === 'dat').length * 2 -
    mem.length * 4;
  return { ket, cau, ly_do, dieu_kien: dk.map(({ ten, ket: k, chu, goc }) => ({ ten, ket: k, chu, goc })), yeu_cau, dem, cau_hoi: [...new Set(cau_hoi)].slice(0, 5), diem_xep, bang };
}

export function moKet(app) {
  const dem = app.db.prepare('SELECT total_changes() AS n');
  let nho = null;
  function hienTai() {
    const nay = app.homNay();
    const dau = dem.get().n;
    if (nho && nho.dau === dau && nho.nay === nay) return nho;
    const kho = app.cv.kho();
    const phien = bam(JSON.stringify([nay, kho.dieu_kien, kho.viec.map((v) => [v.id, v.ten]), [...kho.ky_nang]]));
    return (nho = { dau, nay, kho, phien });
  }
  return {
    /** Đổi khi kho, điều kiện hoặc ngày đổi: kết quả nhớ tạm theo nó thì không bao giờ cũ. */
    phien: () => hienTai().phien,
    kho: () => hienTai().kho,
    ket: (tin, tuy) => ketLuan(tin, hienTai().kho, hienTai().nay, tuy),
  };
}
