// Soạn thư nộp từ việc có thật trong kho. Không có thì để [chỗ trống], không bịa. App chỉ soạn, người dùng tự gửi.
import { sach, cat } from '../loi/chu.js';
import { hienNgay, ngayEn } from '../loi/ngay.js';
import { gap } from '../doc/cau.js';

const MAILTO_TOI_DA = 1900;

// Chỗ trống trong mẫu tiêu đề -> nhãn. Nhãn giữ cố định để giao diện nhớ được giá trị đã điền.
const CHO = [
  [/(?:ho (?:va )?ten(?: (?:ung vien|day du|cua ban|sinh vien))?|ten (?:ung vien|cua ban|sinh vien|ban)|(?:your |candidate'?s? |applicant'?s? )?full ?name|your name|candidate(?:'s)? name|applicant(?:'s)? name)(?![a-z])/, '[Họ tên]'],
  [/(?:ten )?(?:vi tri|chuc danh)(?: (?:ung tuyen|thuc tap|du tuyen|apply|cong viec))*(?![a-z])|(?:the )?(?:job|position) (?:title|name|applied(?: for)?)(?![a-z])|applied position|(?<![a-z])position(?![a-z])/, 'VI_TRI'],
  [/ten truong(?: dai hoc)?(?![a-z])|(?<![a-z])truong(?: (?:dai hoc|dang hoc|hoc))?(?![a-z])|(?:your )?(?:university|school)(?: name)?(?![a-z])/, '[Trường]'],
  [/so dien thoai|(?<![a-z])sdt(?![a-z])|phone(?: number)?(?![a-z])/, '[Số điện thoại]'],
  [/nam sinh(?![a-z])|year of birth/, '[Năm sinh]'],
  [/(?:thoi gian|ngay) (?:co the )?bat dau(?: (?:lam|thuc tap))?(?![a-z])|start(?:ing)? date/, '[Ngày bắt đầu]'],
  [/(?:dia diem|noi|khu vuc|chi nhanh) (?:lam viec|lam|ung tuyen)(?![a-z])|(?:work(?:ing)? )?location(?![a-z])/, '[Nơi làm]'],
  [/chuyen nganh|nganh hoc|(?<![a-z])major(?![a-z])/, '[Ngành học]'],
];
const MO = /[[<({]\s*$/;
const DONG = /^\s*[\]>)}]/;

/** "[Vị trí] - Họ tên" -> "Thực tập sinh mua hàng - [Họ tên]" */
export function dienTieuDe(mau, viTri) {
  let con = sach(mau).replace(/\s*\n\s*/g, ' ').replace(/^["“'‘]+|["”'’.]+$/g, '').slice(0, 160);
  let ra = '';
  for (let vong = 0; vong < 12 && con; vong++) {
    const g = gap(con);
    let nhat = null;
    for (const [re, nhan] of CHO) {
      const m = re.exec(g);
      if (m && (!nhat || m.index < nhat.i || (m.index === nhat.i && m[0].length > nhat.d))) nhat = { i: m.index, d: m[0].length, nhan };
    }
    if (!nhat) break;
    let truoc = con.slice(0, nhat.i);
    let sau = con.slice(nhat.i + nhat.d);
    if (MO.test(truoc) && DONG.test(sau)) {
      truoc = truoc.replace(MO, '');
      sau = sau.replace(DONG, '');
    }
    ra += truoc + (nhat.nhan === 'VI_TRI' ? viTri : nhat.nhan);
    con = sau;
  }
  return cat((ra + con).replace(/ {2,}/g, ' ').trim(), 200);
}

/** Link mailto đúng chuẩn, cắt theo dòng để không vỡ ký tự đã mã hoá. */
export function mailto(den, tieu_de, noi_dung) {
  const dau = `mailto:${encodeURIComponent(den ?? '').replaceAll('%40', '@')}?subject=${encodeURIComponent(cat(sach(tieu_de).replace(/\n/g, ' '), 120))}`;
  let than = '';
  for (const d of sach(noi_dung).split('\n').map(encodeURIComponent)) {
    const tiep = than ? `${than}%0D%0A${d}` : d;
    if (dau.length + 6 + tiep.length > MAILTO_TOI_DA) break;
    than = tiep;
  }
  return than ? `${dau}&body=${than}` : dau;
}

const VIET = /\b(?:lap|tinh|theo doi|phan tich|lam|bang|dung|cho|kho|hang|xay dung|quan ly|thiet ke|du bao|nhom|do an|bai tap)\b/g;
export const laTiengViet = (s) => gap(s) !== s.normalize('NFC').toLowerCase() || (gap(s).match(VIET) ?? []).length >= 2;

/** Việc hợp với tin nhất đứng đầu; không việc nào dính tới thì lấy việc có số liệu. */
export function chonViec(kl, kho, toiDa = 3) {
  const diem = new Map();
  for (const y of kl.yeu_cau) for (const v of y.viec) diem.set(v.id, (diem.get(v.id) ?? 0) + (y.loai === 'bat_buoc' ? 2 : 1));
  const hop = kho.viec.filter((v) => diem.has(v.id));
  const co = (s) => Number(Boolean(s));
  return [...(hop.length ? hop : kho.viec)].sort((a, b) => (diem.get(b.id) ?? 0) - (diem.get(a.id) ?? 0) || co(b.so_lieu) - co(a.so_lieu) || co(b.bang_chung) - co(a.bang_chung) || b.id - a.id).slice(0, hop.length ? toiDa : 2);
}

export const ngoac = (s) => s.replace(/\[/g, '(').replace(/\]/g, ')'); // [ ] trong thư chỉ dành cho chỗ trống
const hoaDau = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Câu kể một việc, chỉ dùng chữ người dùng đã ghi. */
export function cauViec(v, en) {
  const ten = ngoac(v.ten).replace(/[.…]+$/, '');
  if (en && laTiengViet(v.ten)) return `[Viết tiếng Anh: ${ten}]`;
  const kem = [];
  const thieuSo = v.so_lieu.split(/,\s+/).filter((s) => s && !gap(v.ten).includes(gap(s)));
  if (thieuSo.length && !(en && laTiengViet(v.so_lieu))) kem.push(ngoac(thieuSo.join(', ')));
  if (v.kieu === 'nhom' && !/\b(?:nhom|team|group)\b/.test(gap(v.ten))) kem.push(en ? 'team project' : 'làm cùng nhóm');
  return `${hoaDau(ten)}${kem.length ? ` (${kem.join('; ')})` : ''}.`;
}

export const viTriTrongThu = (p, tin) => {
  const v = ngoac(sach(p.vi_tri || tin.tieu_de || '')).replace(/\s*\n\s*/g, ' ');
  return v.length > 2 ? cat(v, 100) : null;
};

/**
 * @param {{y?: string[], mo?: string, ket?: string}} viet đoạn AI viết, đã được kiểm. Thiếu phần nào thì dùng câu có sẵn.
 * @returns {{den, tieu_de, noi_dung, mailto, nhac: string[]}}
 */
export function soanThu(tin, kl, kho, viet = {}) {
  const p = tin.phieu;
  const en = p.ngon_ngu === 'en';
  const viTri = viTriTrongThu(p, tin);
  const congTy = ngoac(sach(tin.cong_ty || p.cong_ty || '')).replace(/\s*\n\s*/g, ' ');
  const viec = chonViec(kl, kho);
  const cau = viet.y?.length ? viet.y : viec.map((v) => cauViec(v, en));
  const dk = kho.dieu_kien;
  const moiHoc = [...new Set(kl.yeu_cau.filter((y) => y.muc === 'moi_hoc' && y.nhom !== 'mem').map((y) => y.chu))].filter((c) => c.length <= 40 && !(en && laTiengViet(c))).slice(0, 2).map(ngoac);
  const muc = (cau.length ? cau : ['[Một việc bạn đã làm]']).map((c) => `- ${c}`);
  const d = [];
  if (en) {
    const tg = [dk.bat_dau_tu && `from ${ngayEn(dk.bat_dau_tu)}`, dk.ngay_tuan && `${dk.ngay_tuan} days per week`, dk.so_thang && `for ${dk.so_thang} months`].filter(Boolean);
    d.push(`Dear ${congTy ? `${congTy} Recruitment Team` : 'Hiring Team'},`, '');
    d.push(`My name is [Họ tên], a student of [Ngành học] at [Trường]. ${viet.mo ?? `I am writing to apply for the ${viTri ?? 'internship'} position.`}`, '');
    d.push('Related work I have done:', ...muc, '');
    if (moiHoc.length) d.push(`I am also learning ${moiHoc.join(' and ')}.`, '');
    d.push(viet.ket ?? `${tg.length ? `I am available ${tg.join(', ')}. ` : ''}My CV is attached. I would be glad to share more details in an interview.`, '');
    d.push('Best regards,', '[Họ tên]', '[Số điện thoại]');
  } else {
    const tg = [dk.bat_dau_tu && `từ ngày ${hienNgay(dk.bat_dau_tu)}`, dk.ngay_tuan && `${dk.ngay_tuan} ngày mỗi tuần`, dk.so_thang && `trong ${dk.so_thang} tháng`].filter(Boolean);
    d.push(`Kính gửi anh/chị phụ trách tuyển dụng${congTy ? ` ${congTy}` : ''},`, '');
    d.push(`Em là [Họ tên], sinh viên ngành [Ngành học], [Trường]. ${viet.mo ?? `Em viết thư này để ứng tuyển ${viTri ? `vị trí ${viTri}` : 'vị trí thực tập'}.`}`, '');
    d.push('Những việc em đã làm gần với vị trí này:', ...muc, '');
    if (moiHoc.length) d.push(`Em cũng đang học thêm ${moiHoc.join(' và ')}.`, '');
    d.push(viet.ket ?? `${tg.length ? `Em đi làm được ${tg.join(', ')}. ` : ''}Em gửi kèm CV. Anh/chị cần thêm thông tin gì em xin gửi ngay ạ.`, '');
    d.push('Em cảm ơn anh/chị.', '[Họ tên]', '[Số điện thoại]');
  }
  const noi_dung = d.join('\n');
  const c = p.cach_nop;
  const tenVt = viTri ?? (en ? 'Internship' : 'Thực tập sinh');
  const tieu_de = c.tieu_de_thu ? dienTieuDe(c.tieu_de_thu, tenVt) : en ? `Application for ${tenVt} - [Họ tên]` : `Ứng tuyển ${tenVt} - [Họ tên]`;
  const den = c.email ?? '';

  const nhac = ['Nhớ đính kèm CV'];
  if (c.tieu_de_thu) nhac.push(`Tin đòi tiêu đề đúng mẫu: ${c.tieu_de_thu}`);
  const cach = gap(`${c.chu ?? ''} ${p.goc.cach_nop ?? ''}`);
  if (/(?:cv|resume|ho so)[^.\n]{0,40}(?:tieng anh|in english)|english (?:cv|resume)/.test(cach)) nhac.push('Tin đòi CV tiếng Anh');
  if (/bang diem|transcript/.test(cach)) nhac.push('Tin có nhắc bảng điểm, xem lại có phải gửi kèm không');
  if (!den) nhac.push(c.link ? 'Tin nhận hồ sơ qua trang web, dùng thư này cho ô giới thiệu' : 'Tin không ghi email, xem lại cách nộp trong tin');
  if (!kho.viec.length) nhac.push('Bạn chưa ghi việc đã làm nào. Thêm ở phần CV thì thư tự có nội dung');
  else if (!viec.some((v) => kl.yeu_cau.some((y) => y.viec.some((x) => x.id === v.id)))) nhac.push('Chưa có việc nào khớp yêu cầu của tin, xem lại phần đã làm trước khi gửi');
  if (viec.some((v) => v.kieu === 'ai_ho_tro')) nhac.push('Có việc làm với AI hỗ trợ, được hỏi thì nói rõ phần nào bạn tự làm');
  return { den, tieu_de, noi_dung, mailto: mailto(den, tieu_de, noi_dung), nhac };
}
