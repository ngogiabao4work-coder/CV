import { h, bt, thay, them } from './dom.js';
import { lay, kho } from './goi.js';
import { hien, thu, docNgay, conLai, cong, laNghi } from './ngay.js';

/* ---------- Bìa và bốn tab ---------- */
export const PHAN = [
  ['gom', 'Gom', 'tim'],
  ['cv', 'CV', 'nguoi'],
  ['duyet', 'Duyệt', 'dau'],
  ['dang', 'Đăng', 'gui'],
];
const soTab = {};
let dongGom;

function veDau() {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 34 34');
  s.setAttribute('aria-hidden', 'true');
  for (const [d, lop] of [['M10 0h14a10 10 0 0 1 10 10v14a10 10 0 0 1-10 10H10A10 10 0 0 1 0 24V10A10 10 0 0 1 10 0z', 'dau-nen'], ['M9 17a8 8 0 0 1 8 8M9 10a15 15 0 0 1 15 15', 'dau-net'], ['M11 21a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z', 'dau-to']]) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('class', lop);
    s.append(p);
  }
  return s;
}
export function veBia() {
  dongGom = h('span', { class: 'dang-gom', role: 'status' });
  thay(
    document.getElementById('bia'),
    h('a', { class: 'ten-app', href: '#/dang', 'aria-label': 'Radar Thực Tập, về việc hôm nay' }, veDau(), h('span', {}, 'Radar Thực Tập')),
    h('nav', { class: 'tab', 'aria-label': 'Bốn phần' }, PHAN.map(([id, ten, bieu]) => {
      soTab[id] = h('span', { class: 'so' });
      return h('a', { href: `#/${id}`, 'data-phan': id }, bt(bieu), h('span', {}, ten), soTab[id]);
    })),
    h('div', { class: 'bia-phai' }, dongGom, h('a', { href: '#/cai-dat', 'data-phan': 'cai-dat', 'aria-label': 'Cài đặt' }, bt('chinh'), h('span', { class: 'chu-dai' }, 'Cài đặt'))),
  );
}
export function chonTab(id) {
  for (const a of document.querySelectorAll('#bia [data-phan]')) {
    if (a.dataset.phan === id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}
export const datSoTab = (id, n) => {
  if (soTab[id]) soTab[id].textContent = n ? (n > 999 ? '999+' : String(n)) : '';
};

/* ---------- Trạng thái gom, dùng chung cho bìa và màn Gom ---------- */
const nghe = new Set();
export const gom = { moi: null, loi: null };
let hen = 0;
let luotHoi = 0;
export async function hoiGom() {
  clearTimeout(hen);
  const luot = ++luotHoi;
  const truoc = gom.moi?.dang_chay;
  try {
    const moi = await lay('/api/gom');
    if (luot !== luotHoi) return;
    gom.moi = moi;
    gom.loi = null;
  } catch (e) {
    if (luot !== luotHoi) return;
    gom.loi = e;
  }
  const d = gom.moi?.dang_chay && !gom.loi;
  if (truoc && !d) capNhatSo();
  const chu = d ? `Đang gom ${gom.moi.dang?.nguon ?? ''}` : '';
  if (dongGom.dataset.chu !== chu) {
    dongGom.dataset.chu = chu;
    thay(dongGom, d && h('a', { href: '#/gom', 'aria-label': chu }, h('i', { class: 'cham chay' }), h('span', { class: 'chu-dai' }, chu)));
  }
  for (const f of nghe) f(gom, Boolean(truoc && !d));
  if (!document.hidden) hen = setTimeout(hoiGom, d ? 1500 : 20000);
}
export function ngheGom(f) {
  nghe.add(f);
  return () => nghe.delete(f);
}
export async function capNhatSo() {
  try {
    const r = await lay('/api/tin?loc=can_xem&trang=1');
    datSoTab('duyet', r.dem?.can_xem);
  } catch {
    // Số trên tab chỉ là phụ; màn đang mở sẽ tự báo lỗi.
  }
}

/* ---------- Báo ngắn, có hoàn tác ---------- */
let baoDang = null;
export function bao(chu, { nut = [], lau = 7000, loi = false } = {}) {
  baoDang?.dong();
  let t;
  const dong = () => {
    clearTimeout(t);
    el.remove();
    if (baoDang?.el === el) baoDang = null;
  };
  const chay = () => {
    clearTimeout(t);
    t = setTimeout(dong, lau);
  };
  const el = h('div', { class: 'bao', role: loi ? 'alert' : 'status', onmouseenter: () => clearTimeout(t), onmouseleave: chay, onfocusin: () => clearTimeout(t), onfocusout: chay },
    h('span', {}, chu),
    nut.map(([ten, lam]) => h('button', { type: 'button', onclick: () => { dong(); lam(); } }, ten)),
    h('button', { type: 'button', class: 'dong', 'aria-label': 'Đóng thông báo', onclick: dong }, bt('dong')));
  // Hộp thoại đang mở nằm ở lớp trên cùng, thông báo phải nằm trong đó mới thấy được.
  ([...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body).append(el);
  baoDang = { el, dong, nut };
  chay();
  return dong;
}
export const baoLoi = (e) => {
  if (e?.name !== 'AbortError') bao(e?.message || 'Có lỗi lạ, thử lại.', { loi: true, lau: 10000 });
};
/** Phím Z: bấm nút Hoàn tác đang hiện, nếu có. */
export function hoanTac() {
  const n = baoDang?.nut.find(([ten]) => ten === 'Hoàn tác');
  if (!n) return false;
  baoDang.dong();
  n[1]();
  return true;
}

/** Nút chạy việc lâu: khoá nút, đổi chữ, báo lỗi, rồi trả lại như cũ. */
export async function ban(nut, chu, viec) {
  if (nut.disabled) return undefined;
  const cu = [...nut.childNodes];
  const coTieuDiem = document.activeElement === nut;
  nut.disabled = true;
  nut.setAttribute('aria-busy', 'true');
  if (chu) nut.replaceChildren(chu);
  try {
    return await viec();
  } catch (e) {
    baoLoi(e);
    return undefined;
  } finally {
    nut.replaceChildren(...cu);
    nut.disabled = false;
    nut.removeAttribute('aria-busy');
    if (coTieuDiem && nut.isConnected && document.activeElement === document.body) nut.focus();
  }
}

/* ---------- Hộp thoại ---------- */
/** than, chan: phần tử, hoặc hàm (dong) => phần tử. Trả về {el, dong}. */
export function hop(ten, than, { chan = null, rong = false, khiDong = null } = {}) {
  const truoc = document.activeElement;
  const id = `ht-${Math.random().toString(36).slice(2)}`;
  const el = h('dialog', { class: rong && 'rong', 'aria-labelledby': id });
  const dong = () => el.close();
  them(el, [
    h('div', { class: 'ht-dau' }, h('h2', { id }, ten), h('button', { class: 'nut bieu', type: 'button', 'aria-label': 'Đóng', onclick: dong }, bt('dong'))),
    h('div', { class: 'ht-than' }, typeof than === 'function' ? than(dong) : than),
    chan && h('div', { class: 'ht-chan' }, typeof chan === 'function' ? chan(dong) : chan),
  ]);
  el.addEventListener('close', () => {
    const baoCon = el.querySelector('.bao');
    if (baoCon) document.body.append(baoCon);
    el.remove();
    if (truoc?.isConnected) truoc.focus({ preventScroll: true });
    khiDong?.();
  });
  document.body.append(el);
  el.showModal();
  el.querySelector('.ht-than :is(input, textarea, select):not([tabindex="-1"])')?.focus();
  return { el, dong };
}
export const hoi = (ten, chu, nutChu) =>
  new Promise((ra) => {
    let kq = false;
    const { el } = hop(ten, h('p', {}, chu), {
      chan: (dong) => [h('button', { class: 'nut chinh', type: 'button', onclick: () => { kq = true; dong(); } }, nutChu), h('button', { class: 'nut', type: 'button', onclick: dong }, 'Thôi')],
      khiDong: () => ra(kq),
    });
    el.querySelector('.ht-chan .chinh').focus();
  });

/* ---------- Thực đơn nhỏ ---------- */
export function thaXuong(nutMo, muc, { trai = false } = {}) {
  const goc = h('div', { class: 'tha' }, nutMo);
  nutMo.setAttribute('aria-expanded', 'false');
  let ds = null;
  const dong = (ve) => {
    if (!ds) return;
    ds.remove();
    ds = null;
    nutMo.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', ngoai, true);
    if (ve) nutMo.focus();
  };
  const ngoai = (e) => {
    if (!goc.contains(e.target)) dong();
  };
  nutMo.addEventListener('click', () => {
    if (ds) return dong(true);
    ds = h('div', { class: `tha-ds ${trai ? 'trai' : ''}` }, muc().filter(Boolean).map(([bieu, chu, lam]) =>
      typeof lam === 'string'
        ? h('a', { href: lam, onclick: () => setTimeout(dong) }, bt(bieu), chu)
        : h('button', { type: 'button', onclick: () => { dong(true); lam(); } }, bt(bieu), chu)));
    goc.append(ds);
    const day = document.querySelector('.tab')?.getBoundingClientRect();
    const san = day && day.top > innerHeight / 2 ? day.top : innerHeight; // màn hẹp có thanh tab nằm ở đáy
    const v = ds.getBoundingClientRect();
    if (v.bottom > san && nutMo.getBoundingClientRect().top > v.height + 8) ds.classList.add('len');
    nutMo.setAttribute('aria-expanded', 'true');
    ds.querySelector('button, a')?.focus();
    document.addEventListener('pointerdown', ngoai, true);
  });
  goc.addEventListener('keydown', (e) => {
    if (!ds) return;
    const cac = [...ds.children];
    const i = cac.indexOf(document.activeElement);
    if (e.key === 'Tab') return dong();
    if (e.key === 'Escape') dong(true);
    else if (e.key === 'ArrowDown') cac[(i + 1) % cac.length].focus();
    else if (e.key === 'ArrowUp') cac[(i - 1 + cac.length) % cac.length].focus();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  return goc;
}

/* ---------- Mảnh dùng chung ---------- */
export const MUC = { co: 'có dùng thật', moi_hoc: 'mới học', chua_tung: 'còn thiếu', chua_hoi: 'chưa hỏi', tu_xet: 'bạn tự xét' };
const KET = { nen_nop: 'Nên nộp', hoi_them: 'Nộp, hỏi thêm', khoan: 'Khoan' };
/** Nhãn ngắn trong danh sách, không được nói khác câu kết luận đầy đủ. */
export function nhanKet(ket, cau) {
  if (ket !== 'hoi_them') return KET[ket] ?? '';
  const dau1 = /^(?:Cân nhắc|Xem lại|Trả lời vài câu)/.exec(cau ?? '')?.[0];
  return dau1 === 'Trả lời vài câu' ? 'Chưa đủ để nói' : (dau1 ?? KET.hoi_them);
}
/** Nhãn tròn. kieu: '' (xanh), 'tot', 'chu-y', 'gap', 'im'. */
export const nhanTron = (chu, kieu = '', bieu = null) => h('span', { class: `nhan-tron ${kieu}` }, bieu && bt(bieu), chu);
/** Kết luận của một tin, dạng nhãn tròn. */
export const nhanKetTron = (ket, cau) => (KET[ket] ? nhanTron(nhanKet(ket, cau), { nen_nop: 'tot', hoi_them: 'chu-y', khoan: 'im' }[ket]) : null);
/** Hạn nộp bằng lời, dạng nhãn tròn: còn 3 ngày trở xuống thì đỏ, một tuần thì vàng cam. */
export function hanTron(n) {
  if (n === null || n === undefined) return nhanTron('Chưa rõ hạn', 'im');
  if (n < 0) return nhanTron('Hết hạn', 'im');
  return nhanTron(n === 0 ? 'Hạn hôm nay' : `Còn ${n} ngày`, n <= 3 ? 'gap' : n <= 7 ? 'chu-y' : 'im');
}
export const VUNG = { hcm: 'TP.HCM', binh_duong: 'Bình Dương', dong_nai: 'Đồng Nai', long_an: 'Long An', ba_ria_vung_tau: 'Bà Rịa Vũng Tàu', ha_noi: 'Hà Nội', da_nang: 'Đà Nẵng', tu_xa: 'Làm từ xa', khac: 'Nơi khác' };
export const dau = (muc) => h('span', { class: `dau ${muc in MUC ? muc : 'chua_hoi'}`, 'aria-hidden': 'true' });
export function dayDau(dem) {
  if (!dem?.bat_buoc) return null;
  const cac = [['co', dem.co], ['moi_hoc', dem.moi_hoc], ['chua_tung', dem.thieu], ['chua_hoi', dem.chua_hoi]].flatMap(([m, n]) => Array(Math.min(n || 0, 8)).fill(m));
  const chu = `${dem.bat_buoc} yêu cầu bắt buộc: ${dem.co} có dùng thật, ${dem.moi_hoc} mới học, ${dem.thieu} thiếu, ${dem.chua_hoi} chưa hỏi`;
  return h('span', { class: 'day-dau', role: 'img', 'aria-label': chu, title: chu }, h('span', {}, cac.map((m) => h('i', { class: m }))), `Có ${dem.co + dem.moi_hoc}/${dem.bat_buoc} yêu cầu`);
}
export const o = (nhan, dieuKhien, phu) => h('label', { class: 'o' }, h('span', {}, nhan), dieuKhien, phu && h('span', { class: 'nho' }, phu));
/** Như o() nhưng cho cụm nhiều ô bên trong, nơi thẻ label không bọc được. */
export const oDai = (nhan, dieuKhien, phu) => h('div', { class: 'o', role: 'group', 'aria-label': nhan }, h('span', { class: 'nhan' }, nhan), dieuKhien, phu && h('span', { class: 'nho' }, phu));
export const nhap = (k = {}) => h(k.rows ? 'textarea' : 'input', { class: 'nhap', ...(k.rows ? {} : { type: 'text', autocomplete: 'off' }), ...k });

/** Nhóm chọn một. cac: [[gia, chữ]] */
export function chonMot(ten, cac, gia, khiDoi = () => {}) {
  const nhom = `n${Math.random().toString(36).slice(2)}`;
  const el = h('div', { class: 'chan-doan', role: 'radiogroup', 'aria-label': ten }, cac.map(([v, chu]) =>
    h('label', {}, h('input', { type: 'radio', name: nhom, value: String(v), checked: v === gia, onchange: () => khiDoi(v) }), h('span', {}, chu))));
  return { el, lay: () => cac[[...el.querySelectorAll('input')].findIndex((i) => i.checked)]?.[0] ?? null, dat: (v) => el.querySelectorAll('input').forEach((i, k) => (i.checked = cac[k][0] === v)) };
}

/**
 * Ô ngày gõ theo kiểu Việt Nam. Ô ngày có sẵn của trình duyệt hiện tháng trước ngày khi máy để tiếng Anh,
 * dễ đọc nhầm 05/01 thành 1 tháng 5, nên chỉ mượn cuốn lịch của nó.
 */
export function oNgay({ gia = null, huong = 'toi', toiDa = null, nhan = 'Ngày' } = {}) {
  const chu = h('input', { class: 'nhap', type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: 'ngày/tháng/năm', 'aria-label': nhan, value: hien(gia) });
  const an = h('input', { class: 'an-ngay', type: 'date', tabindex: '-1', 'aria-hidden': 'true', value: gia ?? '', max: toiDa });
  const ghi = h('span', { class: 'nho', 'aria-live': 'polite' });
  const doc = () => (chu.value.trim() ? docNgay(chu.value, kho.hom_nay, huong) : null);
  const hopLe = () => {
    const v = doc();
    const coChu = Boolean(chu.value.trim());
    const muon = Boolean(v && toiDa && v > toiDa);
    chu.setAttribute('aria-invalid', String(coChu && (!v || muon)));
    ghi.textContent = !coChu ? '' : !v ? 'Chưa đọc được. Gõ kiểu 05/01/2027.' : muon ? 'Ngày này chưa tới.' : `${thu(v)}, ${hien(v)}`;
    return !coChu || Boolean(v && !muon);
  };
  const moLich = () => {
    an.value = doc() ?? '';
    try {
      an.showPicker();
    } catch {
      chu.focus();
    }
  };
  const el = h('div', { class: 'o' }, h('span', { class: 'o-ngay' }, chu, an, h('button', { type: 'button', 'aria-label': 'Chọn trên lịch', onclick: moLich }, bt('lich'))), ghi);
  chu.addEventListener('input', hopLe);
  chu.addEventListener('blur', () => {
    const v = doc();
    if (v) chu.value = hien(v);
  });
  an.addEventListener('change', () => {
    if (!an.value) return;
    chu.value = hien(an.value);
    hopLe();
  });
  hopLe();
  return { el, chu, lay: doc, hopLe };
}

/** Thước 14 ngày: hôm nay ở mép trái, thanh chạy tới hạn. Chưa rõ hạn thì gạch chéo cả thước. */
export const SO_NGAY = 14;
export function thuoc(con, { rong = false } = {}) {
  const nen = Array.from({ length: SO_NGAY }, (_, i) => h('i', { class: laNghi(cong(kho.hom_nay, i)) && 'nghi' }));
  if (con === null || con === undefined) return h('div', { class: 'thuoc', 'aria-hidden': 'true' }, nen, h('span', { class: 'thanh chua gach' }));
  const xa = con >= SO_NGAY;
  return h('div', { class: 'thuoc', 'aria-hidden': 'true' }, nen, con >= 0 && h('span', { class: `thanh ${con <= 3 ? 'gap' : ''} ${rong ? 'rong-ruot' : ''} ${xa ? 'xa' : ''}`, '--den': xa ? SO_NGAY : con + 1 }));
}
export const thuocDau = () => h('div', { class: 'thuoc-dau so', 'aria-hidden': 'true' }, Array.from({ length: SO_NGAY }, (_, i) => {
  const d = cong(kho.hom_nay, i);
  return h('span', { class: !i && 'hom' }, i === 0 ? 'nay' : d.endsWith('-01') ? `1/${Number(d.slice(5, 7))}` : d.slice(8));
}));

export function conNgay(n) {
  if (n === null || n === undefined) return h('span', { class: 'con nhat' }, 'chưa rõ');
  if (n === 0) return h('span', { class: 'con do' }, h('b', {}, 'hôm nay'));
  return h('span', { class: `con ${n < 0 ? 'nhat' : n <= 3 ? 'do' : ''}`, title: conLai(n) }, n < 0 && 'quá ', h('b', { class: 'so' }, String(Math.abs(n))), ' ngày');
}

export async function chep(chu, xong = 'Đã chép') {
  try {
    await navigator.clipboard.writeText(chu);
    if (xong) bao(xong, { lau: 2500 });
    return true;
  } catch {
    hop('Trình duyệt chưa cho chép', [h('p', {}, 'Bấm vào ô dưới, nhấn Ctrl+C để chép.'), h('textarea', { class: 'nhap', rows: '12', readOnly: true, value: chu, onfocus: (e) => e.target.select() })]);
    return false;
  }
}

export const tai = (n = 5) => h('div', { class: 'khung-xuong', role: 'status', 'aria-label': 'Đang tải' }, Array.from({ length: n }, () => h('i')));
export const loiKhung = (e, thuLai) => h('div', { class: 'bao-loi', role: 'alert' }, h('h2', {}, 'Chưa mở được phần này'), h('p', {}, e.message), h('div', { class: 'cum' }, h('button', { class: 'nut chinh', type: 'button', onclick: thuLai }, 'Thử lại')));
export const trong = (ten, chu, ...nutKem) => h('div', { class: 'trong' }, h('h2', {}, ten), chu && h('p', { class: 'nhat' }, chu), nutKem.length > 0 && h('div', { class: 'cum' }, nutKem));
export const nut = (chu, lam, { kieu = '', bieu = null, ...k } = {}) => h('button', { type: 'button', class: `nut ${kieu}`, onclick: lam, ...k }, bieu && bt(bieu), chu);
export const chuNut = (chu, lam, k = {}) => h('button', { type: 'button', class: 'chu-nut', onclick: lam, ...k }, chu);

/** Tải một tệp từ API. Đi qua fetch để lỗi hiện ra được thành câu, không mở ra trang JSON. */
export async function taiTep(duong, tenMacDinh) {
  const r = await fetch(duong);
  if (!r.ok) {
    const o = await r.json().catch(() => null);
    throw Object.assign(new Error(o?.loi?.thong_bao ?? 'Chưa tải được tệp.'), { ma: o?.loi?.ma });
  }
  const ten = /filename="([\w.-]+)"/.exec(r.headers.get('content-disposition') ?? '')?.[1] ?? tenMacDinh;
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = ten;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
