import { h, thay, bt } from '../dom.js';
import { lay, gui, sua, dat, xoa, kho, hoiChuoi } from '../goi.js';
import { hien, thu, luc, cach } from '../ngay.js';
import { catTheoCau } from '../chu.js';
import { MUC, nhanTron, nhanKetTron, hanTron, dau, nut, chuNut, thaXuong, bao, ban, baoLoi, tai, trong, loiKhung, chep, hoi, datSoTab } from '../khung.js';
import { hopHan, hopThu, hopDaGui, mucLich } from '../viec-tin.js';

/** Tin hay viết sẵn "Thời gian: ..."; bên trái đã có nhãn thì khỏi lặp. */
const boNhan = (v, ten) => (typeof v === 'string' && v.toLowerCase().startsWith(`${ten.toLowerCase()}:`) ? v.slice(ten.length + 1).trim() : v);

const LOC = [['can_xem', 'Cần xem'], ['se_nop', 'Sẽ nộp'], ['giu', 'Giữ']];
const LOC_KHAC = [['da_nop', 'Đã gửi', 'gui'], ['bo', 'Đã bỏ', 'dong'], ['bi_an', 'Bị ẩn', 'chinh']];
const TEN_LOC = Object.fromEntries([...LOC, ...LOC_KHAC]);
const TT = { moi: 'Cần xem', giu: 'Giữ', se_nop: 'Sẽ nộp', da_nop: 'Đã gửi', bo: 'Bỏ' };
const SAP = [['hop', 'Hợp nhất trước'], ['han', 'Sắp hết hạn trước'], ['moi', 'Mới thấy trước']];
const HEP = matchMedia('(max-width: 900px)');
const BA_COT = matchMedia('(min-width: 1500px)');

/**
 * Câu kết luận luôn mở bằng lời khuyên ("Cứ nộp, hỏi thêm: ..."). Tách ra để lời khuyên thành dòng to,
 * phần còn lại là lý do. Gặp câu lạ thì để nguyên cả câu.
 */
function tachCau(cau) {
  const m = /^(Khoan|Nên nộp|Cứ nộp, hỏi thêm|Hỏi thêm trước đã|Xem lại trước khi nộp|Trả lời vài câu trước đã|Cân nhắc rồi nộp)[.:]\s+(\S.*)$/s.exec(cau ?? '');
  return m ? [m[1] === 'Khoan' ? 'Khoan nộp' : m[1], m[2].charAt(0).toUpperCase() + m[2].slice(1)] : [cau, null];
}
const BIEU_KET = { nen_nop: 'dau', hoi_them: 'hoi', khoan: 'chu_y' };

export function mo({ vo, duong, signal }) {
  let q = {};
  let ds = [];
  let tong = 0;
  let dem = {};
  let chon = null;
  let luotTai = 0;
  let luotXem = 0;
  let ct = null; // chi tiết đang mở: {tin, ket_luan, trung, don}
  let nhieu = null; // Set id khi đang chọn nhiều
  let daTai = false; // danh sách đã về lần đầu, để không báo "trống" lúc còn đang tải

  /* ---------- Khung ---------- */
  const tim = h('input', { class: 'nhap', type: 'search', placeholder: 'Tìm công ty, vị trí', 'aria-label': 'Tìm tin' });
  const sap = h('select', { 'aria-label': 'Xếp danh sách theo' }, SAP.map(([v, t]) => h('option', { value: v }, t)));
  const thanhLoc = h('nav', { class: 'loc', 'aria-label': 'Lọc tin' });
  const thanhXep = h('div', { class: 'ds-xep' });
  const thanhNhieu = h('div', { class: 'thanh-nhieu', role: 'group', 'aria-label': 'Việc với các tin đã chọn', hidden: true });
  const oDs = h('div', { class: 'ds-tin' });
  const oCt = h('section', { class: 'ct', 'aria-label': 'Tin đang xem', tabindex: '-1' });
  thay(vo, h('section', { class: 'cot-ds', 'aria-label': 'Danh sách tin' }, h('h1', { class: 'an-chu' }, 'Duyệt'), h('div', { class: 'ds-dau' }, thanhLoc, h('div', { class: 'o-tim' }, bt('tim'), tim), thanhXep, thanhNhieu), oDs), oCt);

  const duongDi = (id, doi = {}) => {
    const o = { ...q, ...doi };
    return `#/duyet${id ? `/${id}` : ''}${hoiChuoi({ loc: o.loc === 'can_xem' ? '' : o.loc, q: o.q, sap: o.sap === 'hop' ? '' : o.sap })}`;
  };
  let hen = 0;
  tim.addEventListener('input', () => {
    clearTimeout(hen);
    hen = setTimeout(() => doiLoc({ q: tim.value.trim() }), 250);
  });
  sap.addEventListener('change', () => doiLoc({ sap: sap.value }));
  const doiLoc = (doi) => {
    history.replaceState(null, '', duongDi(null, doi));
    capNhat({ id: null, hoi: { ...q, ...doi } });
  };

  /* ---------- Danh sách ---------- */
  function veLoc() {
    const so = (id) => dem[id] > 0 && h('span', { class: 'so' }, dem[id]);
    const khac = LOC_KHAC.find(([id]) => id === q.loc);
    thay(thanhLoc,
      LOC.map(([id, ten]) => h('a', { href: duongDi(null, { loc: id }), 'aria-current': q.loc === id && 'true' }, ten, so(id))),
      thaXuong(h('button', { type: 'button', 'aria-current': khac && 'true', 'aria-label': khac ? `${khac[1]}, đổi mục khác` : 'Mục khác: đã gửi, đã bỏ, bị ẩn' }, khac ? khac[1] : 'Khác', bt('mo_rong')),
        () => LOC_KHAC.map(([id, ten, bieu]) => [bieu, `${ten} (${dem[id] ?? 0})`, duongDi(null, { loc: id })])));
    if (dem.can_xem !== undefined) datSoTab('duyet', dem.can_xem);
  }
  function veXep() {
    thanhXep.hidden = Boolean(nhieu) || ds.length < 2;
    thay(thanhXep, h('label', {}, sap, bt('mo_rong')), q.loc !== 'da_nop' && chuNut('Chọn nhiều', () => { nhieu = new Set(); veNhieu(); veDs(); thanhNhieu.querySelector('button').focus(); }));
  }
  async function taiDs(noi = false) {
    const luot = ++luotTai;
    if (!noi) thay(oDs, tai(7));
    try {
      // Tin đã xử lý rời khỏi danh sách trên máy chủ, nên tính lại trang theo số còn giữ rồi bỏ trùng.
      const r = await lay(`/api/tin${hoiChuoi({ ...q, trang: noi ? Math.floor(ds.length / 30) + 1 : 1 })}`, signal);
      if (luot !== luotTai) return;
      const co = new Set(noi ? ds.map((t) => t.id) : []);
      ds = [...(noi ? ds : []), ...r.tin.filter((t) => !co.has(t.id))];
      tong = r.tong;
      dem = r.dem ?? {};
      daTai = true;
      veLoc();
      veDs();
      if (!noi && !HEP.matches && !chon && ds.length) chonTin(ds[0].id);
      else if (!chon) veTrongCt();
    } catch (e) {
      if (e.name === 'AbortError' || luot !== luotTai) return;
      if (noi) baoLoi(e);
      else {
        thay(oDs, loiKhung(e, () => taiDs()));
        thay(oCt);
      }
    }
  }
  const dongTin = (t) => {
    const nhan = h('a', { href: duongDi(t.id), 'data-id': t.id, 'aria-current': t.id === chon && 'true', onclick: (e) => {
      if (nhieu) {
        e.preventDefault();
        doiNhieu(t.id);
      }
    } },
      h('strong', {}, t.tieu_de || 'Tin không có tiêu đề'),
      h('span', { class: 'the-noi' }, [t.cong_ty || 'Chưa rõ công ty', t.noi_lam].filter(Boolean).join(' · ')),
      t.an ? h('span', { class: 'nho' }, t.ly_do_an) : h('span', { class: 'the-nhan' }, t.trang_thai === 'da_nop' ? nhanTron('Đã gửi', 'tot', 'dau') : [nhanKetTron(t.ket, t.cau), hanTron(t.con_ngay, t.toi_khi_du)]));
    return h('li', { class: nhieu?.has(t.id) && 'duoc-chon' }, nhieu && h('input', { type: 'checkbox', checked: nhieu.has(t.id), 'aria-label': `Chọn ${t.tieu_de}`, onchange: () => doiNhieu(t.id) }), nhan);
  };
  const chuaCoTin = () => daTai && !ds.length && !q.q && !Object.values(dem).some(Boolean);
  function veDs() {
    veXep();
    vo.classList.toggle('chua-co-tin', chuaCoTin() && !chon);
    // Máy tính: lời dẫn nằm ở khung lớn bên phải, cột trái chỉ cần một dòng.
    if (!ds.length) return thay(oDs, HEP.matches || q.q || chuaCoTin() ? trongDs() : h('p', { class: 'ds-het nhat' }, 'Không có tin nào ở mục này.'));
    thay(oDs,
      h('ul', {}, ds.map(dongTin)),
      h('div', { class: 'ds-cuoi' }, ds.length < tong
        ? nut(`Xem thêm ${Math.min(30, tong - ds.length)} tin`, (e) => ban(e.currentTarget, 'Đang tải…', () => taiDs(true)))
        : h('span', { class: 'nho' }, `Hết danh sách, ${tong} tin`)));
  }
  function trongDs() {
    if (q.q) return trong('Không thấy tin nào', `Không có tin nào khớp “${q.q}” trong mục ${TEN_LOC[q.loc] ?? 'này'}.`, nut('Xoá ô tìm', () => { tim.value = ''; doiLoc({ q: '' }); }));
    if (chuaCoTin()) {
      return trong('Chưa có tin nào để duyệt', 'Ở đây app so từng tin tuyển với CV của bạn, rồi nói tin nào đáng nộp và vì sao. Trước hết cần có vài tin đã.',
        h('a', { class: 'nut chinh', href: '#/gom' }, 'Sang Gom lấy tin'), h('a', { class: 'nut', href: '#/cv' }, 'Khai CV của bạn'));
    }
    const veCanXem = q.loc !== 'can_xem' && dem.can_xem > 0 && h('a', { class: 'nut chinh', href: duongDi(null, { loc: 'can_xem' }) }, `Xem ${dem.can_xem} tin đang chờ`);
    if (q.loc === 'can_xem') {
      return dem.se_nop > 0
        ? trong('Bạn đã xem hết tin', `Còn ${dem.se_nop} tin bạn định nộp mà chưa gửi.`, h('a', { class: 'nut chinh', href: duongDi(null, { loc: 'se_nop' }) }, 'Tới các tin sẽ nộp'), h('a', { class: 'nut', href: '#/gom' }, 'Gom thêm tin'))
        : trong('Bạn đã xem hết tin', 'Gom thêm tin mới thì tin sẽ hiện ở đây.', h('a', { class: 'nut chinh', href: '#/gom' }, 'Gom thêm tin'));
    }
    const [ten, chu] = {
      giu: ['Chưa giữ tin nào', 'Gặp tin còn phân vân, bấm Giữ để cất vào đây xem sau.'],
      se_nop: ['Chưa có tin nào chờ nộp', 'Gặp tin muốn nộp, bấm Sẽ nộp. Tin sẽ nằm ở đây cho tới khi bạn gửi hồ sơ.'],
      da_nop: ['Chưa gửi hồ sơ nào', 'Gửi hồ sơ xong, bấm Đã gửi rồi ở tin đó. App sẽ nhắc bạn ngày nên hỏi lại.'],
      bo: ['Chưa bỏ tin nào', 'Tin bạn bấm Bỏ sẽ nằm ở đây, đổi ý thì lấy lại được.'],
      bi_an: ['Không có tin nào bị ẩn', 'Tin nào không qua được bộ lọc bạn đặt ở phần Gom sẽ nằm ở đây.'],
    }[q.loc] ?? ['Mục này đang trống', ''];
    return trong(ten, chu, veCanXem);
  }
  const danhDau = () => {
    for (const a of oDs.querySelectorAll('a[data-id]')) {
      if (Number(a.dataset.id) === chon) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  };

  /* ---------- Chọn nhiều ---------- */
  function doiNhieu(id) {
    if (!nhieu.delete(id)) nhieu.add(id);
    veNhieu();
    const li = oDs.querySelector(`a[data-id="${id}"]`).parentElement;
    li.classList.toggle('duoc-chon', nhieu.has(id));
    li.querySelector('input').checked = nhieu.has(id);
  }
  function veNhieu() {
    thanhNhieu.hidden = !nhieu;
    veXep();
    if (!nhieu) return;
    const lam = (tt) => async () => {
      const ids = [...nhieu];
      if (!ids.length) return bao('Chưa chọn tin nào.', { lau: 2500 });
      const cu = new Map(ds.filter((t) => nhieu.has(t.id)).map((t) => [t.id, t.trang_thai]));
      try {
        await gui('/api/tin/nhieu', { ids, trang_thai: tt });
      } catch (e) {
        return baoLoi(e);
      }
      nhieu = null;
      veNhieu();
      if (ids.includes(chon)) chon = null;
      await taiDs();
      bao(`${TT[tt]}: ${ids.length} tin`, { nut: [['Hoàn tác', async () => {
        const theo = Map.groupBy(ids, (id) => cu.get(id));
        await Promise.all([...theo].map(([t, x]) => gui('/api/tin/nhieu', { ids: x, trang_thai: t }))).catch(baoLoi);
        taiDs();
      }]] });
    };
    thay(thanhNhieu, h('strong', {}, `Đã chọn ${nhieu.size}`), chuNut(nhieu.size === ds.length ? 'Bỏ chọn hết' : 'Chọn hết', () => {
      nhieu = new Set(nhieu.size === ds.length ? [] : ds.map((t) => t.id));
      veNhieu();
      veDs();
    }), h('span', { class: 'day' }), nut('Giữ', lam('giu')), nut('Bỏ', lam('bo')), nut('', () => { nhieu = null; veNhieu(); veDs(); }, { kieu: 'bieu nhe', bieu: 'dong', 'aria-label': 'Thôi chọn nhiều' }));
  }

  /* ---------- Chi tiết ---------- */
  function veTrongCt() {
    ct = null;
    thay(oCt, !HEP.matches && daTai && !chuaCoTin() && (ds.length ? h('p', { class: 'dang-tai' }, 'Chọn một tin ở bên trái.') : !q.q && h('div', { class: 'tam ct-trong' }, trongDs())));
  }
  /** Chọn tin mà không làm dày lịch sử lùi của trình duyệt. */
  function chonTin(id, { cuon = false } = {}) {
    history.replaceState(null, '', duongDi(id));
    xem(id);
    if (cuon) oDs.querySelector(`a[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
  }
  async function xem(id, { giuCho = false } = {}) {
    const luot = ++luotXem;
    chon = id;
    if (id) vo.classList.remove('chua-co-tin');
    vo.classList.toggle('dang-doc', Boolean(id));
    document.body.classList.toggle('dang-doc-tin', Boolean(id));
    danhDau();
    if (!id) return veTrongCt();
    // Chỉ hiện khung xám khi tải lâu, để lướt j/k không nhấp nháy.
    const henXam = giuCho ? 0 : setTimeout(() => luot === luotXem && thay(oCt, tai(6)), 180);
    try {
      const r = await lay(`/api/tin/${id}`, signal);
      if (luot !== luotXem) return;
      ct = r;
      veCt(giuCho);
      dongBo();
    } catch (e) {
      if (luot === luotXem && e.name !== 'AbortError') {
        ct = null;
        thay(oCt, nutLui(), loiKhung(e, () => xem(id)));
      }
    } finally {
      clearTimeout(henXam);
    }
  }
  /** Chi tiết vừa đổi thì sửa luôn dòng tương ứng bên trái. */
  function dongBo() {
    const i = ds.findIndex((t) => t.id === ct.tin.id);
    if (i < 0) return;
    const { tin, ket_luan: k } = ct;
    Object.assign(ds[i], { han_nop: tin.han_nop, han_xac_nhan: tin.han_xac_nhan, con_ngay: tin.han_nop ? cach(kho.hom_nay, tin.han_nop) : null, trang_thai: tin.trang_thai, an: tin.an, ket: k?.ket, cau: k?.cau, dem: k?.dem });
    const cu = oDs.querySelector(`a[data-id="${tin.id}"]`)?.parentElement;
    const coTieuDiem = cu?.contains(document.activeElement);
    if (!cu) return;
    const moi = dongTin(ds[i]);
    cu.replaceWith(moi);
    if (coTieuDiem) moi.querySelector('a').focus();
  }
  /** Trả lời một kỹ năng thì tin nào cũng so lại: sửa nhãn tại chỗ, giữ nguyên thứ tự và chỗ đang cuộn. */
  async function soLaiDs() {
    const luot = luotTai;
    const moi = new Map();
    try {
      for (let trang = 1; trang <= Math.min(10, Math.ceil(tong / 30)); trang++) for (const t of (await lay(`/api/tin${hoiChuoi({ ...q, trang })}`, signal)).tin) moi.set(t.id, t);
    } catch {
      return; // nhãn cũ thêm một lúc cũng không sao, lần tải sau sẽ đúng
    }
    if (luot !== luotTai) return;
    for (const t of ds) {
      const m = moi.get(t.id);
      if (!m || (m.cau === t.cau && m.ket === t.ket)) continue;
      Object.assign(t, m);
      const li = oDs.querySelector(`a[data-id="${t.id}"]`)?.parentElement;
      if (li && !li.contains(document.activeElement)) li.replaceWith(dongTin(t));
    }
  }
  const nutLui = () => h('a', { class: 'lui', href: duongDi(null) }, bt('lui'), 'Danh sách');

  const lamLai = () => ct && xem(ct.tin.id, { giuCho: true });

  async function datTrangThai(tt) {
    if (!ct) return;
    const { tin } = ct;
    const cu = { trang_thai: tin.trang_thai, an: Boolean(tin.an) };
    if (cu.trang_thai === tt) return;
    const i = ds.findIndex((t) => t.id === tin.id);
    const ke = ds[i + 1] ?? ds[i - 1] ?? null;
    try {
      await sua(`/api/tin/${tin.id}`, { trang_thai: tt });
    } catch (e) {
      return baoLoi(e);
    }
    const roi = i >= 0 && !(q.loc === 'tat_ca');
    if (roi) {
      ds.splice(i, 1);
      tong = Math.max(0, tong - 1);
      const tu = q.loc;
      if (dem[tu] !== undefined) dem[tu]--;
      const den = tt === 'moi' ? 'can_xem' : tt;
      if (dem[den] !== undefined) dem[den]++;
      veLoc();
      veDs();
    }
    bao(`${TT[tt]}: ${tin.tieu_de}`, { nut: [
      tt === 'se_nop' && ['Soạn thư', () => hopThu(tin, () => taiDs())],
      ['Hoàn tác', async () => {
        try {
          await sua(`/api/tin/${tin.id}`, { trang_thai: cu.trang_thai });
          chon = tin.id;
          await taiDs();
          chonTin(tin.id, { cuon: true });
        } catch (e) {
          baoLoi(e);
        }
      }],
    ].filter(Boolean) });
    if (!roi) return lamLai();
    if (HEP.matches) {
      location.hash = duongDi(null);
      return;
    }
    if (ke) chonTin(ke.id, { cuon: true });
    else {
      chon = null;
      history.replaceState(null, '', duongDi(null));
      xem(null);
    }
    if (ds.length < 12 && ds.length < tong) taiDs(true);
  }

  /** Phần gấp lại được. Vẽ lại tin đang đọc thì phần nào đang mở vẫn mở. */
  let moGap = new Set();
  const gap = (ma, ten, { mo: moSan = false, lop = '' } = {}, ...con) => h('details', { class: `tam gap ${lop}`, 'data-gap': ma, open: moSan || moGap.has(ma) }, h('summary', {}, ten, bt('mo_rong')), con);

  function veCt(giuCho) {
    const { tin, ket_luan: k, trung = [], don } = ct;
    const p = tin.phieu ?? {};
    const cuonCu = oCt.querySelector('.ct-chinh')?.scrollTop ?? 0;
    const moCu = giuCho ? new Set([...oCt.querySelectorAll('.yc[aria-expanded="true"]')].map((b) => b.dataset.yc)) : new Set();
    moGap = giuCho ? new Set([...oCt.querySelectorAll('details[data-gap][open]')].map((d) => d.dataset.gap)) : new Set();
    const cauGoc = [...Object.values(p.goc ?? {}).filter(Boolean).map((cau) => ({ id: 'phieu', cau })), ...(p.yeu_cau ?? []).filter((y) => y.goc).map((y) => ({ id: y.id, cau: y.goc }))];
    const tinGoc = h('div', { class: 'tin-goc' }, catTheoCau(tin.chu_goc ?? '', cauGoc).map((d) => (d.ids.length ? h('mark', { 'data-ids': d.ids.join(' ') }, d.chu) : d.chu)));
    const ghiVang = h('p', { class: 'nho' }, 'Chỗ tô vàng là chỗ app dựa vào để so.');
    const goc = BA_COT.matches
      ? h('aside', { class: 'tam ct-goc', 'aria-label': 'Tin gốc', tabindex: '0' }, h('h3', {}, 'Tin gốc'), ghiVang, tinGoc)
      : gap('goc', 'Đọc nguyên văn tin gốc', { lop: 'goc-gap' }, ghiVang, tinGoc);

    /** Sáng câu gốc lên trong tin. Tin gốc đang gấp thì mở ra rồi cuộn tới, trừ khi chỉ cần sáng sẵn (cuon = false). */
    const chiCau = (cau, cuon = true) => {
      const v = catTheoCau(tin.chu_goc ?? '', [{ id: 'x', cau }]).find((d) => d.ids.length)?.chu;
      let thay1 = null;
      for (const m of tinGoc.querySelectorAll('mark')) {
        const dung = Boolean(v) && (m.textContent.includes(v) || v.includes(m.textContent));
        m.classList.toggle('dang-chi', dung);
        thay1 ??= dung ? m : null;
      }
      if (!BA_COT.matches) {
        if (!cuon) return;
        goc.open = true;
      }
      (thay1 ?? goc).scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    const xac = Boolean(tin.han_xac_nhan) || Boolean(don);
    const nhacHan = xac ? [] : (p.canh_bao ?? []).filter((c) => /\bhạn\b/iu.test(c));
    const nhacKhac = (p.canh_bao ?? []).filter((c) => !nhacHan.includes(c));

    thay(oCt, h('div', { class: 'ct-chinh', tabindex: '-1' }, h('div', { class: 'ct-than' },
      h('header', { class: 'ct-dau' },
        nutLui(),
        h('h2', { class: 'ct-ten' }, tin.tieu_de || 'Tin không có tiêu đề'),
        h('p', { class: 'ct-noi' }, h('strong', {}, tin.cong_ty || 'Chưa rõ công ty'), tin.noi_lam && ` · ${tin.noi_lam}`),
        h('div', { class: 'ct-nguon nho' },
          h('span', {}, [tin.nguon_ten, tin.dang_ngay && `đăng ${hien(tin.dang_ngay)}`, tin.thay_luc && `app thấy ${luc(tin.thay_luc, kho.hom_nay)}`].filter(Boolean).join(' · ')),
          tin.link && h('a', { class: 'mo-tin', href: tin.link }, bt('mo'), 'Mở trang đăng tin'),
          trung.some((t) => t.link) && h('span', {}, 'Cũng có ở ', trung.filter((t) => t.link).map((t, i) => [i > 0 && ', ', h('a', { href: t.link }, t.nguon_ten)])))),
      tin.an ? h('div', { class: 'dai-bao' }, h('p', {}, h('strong', {}, 'Tin này đang bị ẩn. '), tin.ly_do_an), nut('Đưa lại vào Cần xem', (e) => ban(e.currentTarget, null, async () => {
        await sua(`/api/tin/${tin.id}`, { an: false });
        bao('Đã đưa lại vào Cần xem.');
        chon = null;
        await taiDs();
        if (!HEP.matches && ds.length) chonTin(ds[0].id);
      }))) : null,
      h('section', { class: `tam ket-luan ${don ? 'da-gui' : k?.ket ?? ''}`, 'aria-label': 'Kết luận' },
        don ? veDaGui(don, k) : k && veKetLuan(k),
        !don && veHan(tin, p, nhacHan, chiCau),
        thanhNut()),
      k?.dem?.chua_hoi > 0 && oHoi(tin),
      k && veYeuCau(k, moCu, chiCau),
      k && veDieuKien(k, chiCau),
      k?.cau_hoi?.length > 0 && h('section', { class: 'tam' }, h('h3', {}, 'Nên hỏi lại công ty'), h('ul', { class: 'cau-hoi' }, k.cau_hoi.map((c) => h('li', {}, h('span', {}, c), chuNut([bt('chep'), 'Chép'], () => chep(c), { 'aria-label': `Chép câu: ${c}` }))))),
      vePhu(p),
      nhacKhac.length > 0 && h('section', { class: 'tam' }, h('h3', {}, 'Chỗ app chưa chắc'), h('ul', { class: 'gach-dau' }, nhacKhac.map((c) => h('li', {}, c)))),
      ghiChu(tin),
      !BA_COT.matches && goc)),
    BA_COT.matches && goc);
    oCt.querySelector('.ct-chinh').scrollTop = giuCho ? cuonCu : 0;
    if (HEP.matches && !giuCho) scrollTo(0, 0);
  }

  function thanhNut() {
    const { tin, don, ket_luan: k } = ct;
    const tt = tin.trang_thai;
    // App khuyên khoan thì nút nổi là Bỏ, còn lại là Sẽ nộp. Chỗ đứng của ba nút không đổi để khỏi bấm nhầm.
    const nenBam = k?.ket === 'khoan' ? 'bo' : 'se_nop';
    const mo1 = (ten, moi) => {
      const dang = tt === moi;
      return h('button', { type: 'button', class: `nut ${dang ? 'dang-bat' : moi === nenBam ? 'chinh' : ''}`, 'aria-pressed': String(dang), onclick: () => datTrangThai(dang ? 'moi' : moi), title: dang ? 'Bấm lần nữa để đưa về Cần xem' : null }, dang && bt('dau'), ten);
    };
    const xongGui = () => { chon = null; taiDs(); };
    return h('div', { class: 'thanh-nut' },
      don ? h('a', { class: 'nut chinh', href: `#/dang?xem=gui&don=${don.id}` }, 'Theo dõi ở phần Đăng')
        : tt === 'se_nop'
          ? [nut('Soạn thư', () => hopThu(tin, xongGui), { kieu: 'chinh', bieu: 'thu' }), nut('Đã gửi rồi', () => hopDaGui(tin, xongGui), { bieu: 'dau' })]
          : [mo1('Sẽ nộp', 'se_nop'), mo1('Giữ', 'giu'), mo1('Bỏ', 'bo')],
      thaXuong(h('button', { type: 'button', class: 'nut bieu', 'aria-label': 'Việc khác với tin này' }, bt('ba_cham')), () => [
        !don && tt !== 'se_nop' && ['thu', 'Soạn thư', () => hopThu(tin, xongGui)],
        !don && tt !== 'se_nop' && ['gui', 'Ghi là đã gửi', () => hopDaGui(tin, xongGui)],
        tt === 'se_nop' && ['chep', 'Chuyển sang Giữ', () => datTrangThai('giu')],
        tt === 'se_nop' && ['lui', 'Đưa về Cần xem', () => datTrangThai('moi')],
        tt === 'se_nop' && ['dong', 'Bỏ tin này', () => datTrangThai('bo')],
        don && ['lich', 'Sửa hạn nộp', () => hopHan(tin, lamLai)],
        ...(tin.han_nop ? mucLich('han', tin.id, tin, lamLai) : []),
        ['lam_moi', 'Đọc lại bằng AI', docLai],
        kho.cai_dat.ai_doc_cv && ['sao', 'So kỹ với CV bằng AI', soKy],
        ['thung', 'Xoá hẳn tin', xoaTin],
      ]));
  }
  async function docLai() {
    const bang = kho.cai_dat.ai_doc_tin === 'luat' ? null : kho.cai_dat.ai_doc_tin;
    if (!bang) return bao('Chưa chọn AI nào để đọc tin.', { nut: [['Mở Cài đặt', () => (location.hash = '#/cai-dat')]] });
    const id = ct.tin.id;
    const tat = bao(`${bang === 'claude' ? 'Claude' : 'Gemini'} đang đọc lại tin, có thể mất nửa phút…`, { lau: 120_000 });
    try {
      await gui(`/api/tin/${id}/doc-lai`, { bang });
      tat();
      bao('Đã đọc lại tin.');
      if (chon === id) lamLai();
    } catch (e) {
      tat();
      baoLoi(e);
    }
  }
  async function soKy() {
    const id = ct.tin.id;
    const tat = bao('AI đang so tin này với CV…', { lau: 120_000 });
    try {
      const k = await gui(`/api/duyet/${id}/ai`, {});
      tat();
      bao('Đã so xong bằng AI.');
      if (chon !== id || !ct) return;
      ct.ket_luan = k;
      veCt(true);
      dongBo();
    } catch (e) {
      tat();
      baoLoi(e);
    }
  }
  async function xoaTin() {
    const { tin } = ct;
    if (!(await hoi('Xoá hẳn tin này?', 'Xoá rồi không lấy lại được, và lần gom sau có thể mang tin này về lại. Nếu chỉ không muốn thấy nữa thì bấm Bỏ.', 'Xoá hẳn'))) return;
    try {
      await xoa(`/api/tin/${tin.id}`);
      bao('Đã xoá tin.');
      if (HEP.matches) return void (location.hash = duongDi(null));
      chon = null;
      history.replaceState(null, '', duongDi(null));
      taiDs();
    } catch (e) {
      baoLoi(e);
    }
  }

  /** Hỏi một kỹ năng chưa biết, thứ đáng hỏi nhất. Trả lời một lần, tin nào cũng dùng lại. */
  function oHoi(tin) {
    const el = h('div', { class: 'tam hoi-kn', role: 'group', 'aria-label': 'Câu hỏi về kỹ năng của bạn' });
    // Vừa trả lời một câu: giữ chỗ cho câu kế để trang khỏi giật, và đưa con trỏ bàn phím sang câu đó.
    const cu = oCt.querySelector('.hoi-kn');
    const tiep = Boolean(cu?.dataset.vuaTra);
    if (tiep) el.style.minHeight = `${cu.offsetHeight}px`;
    lay(`/api/duyet/${tin.id}/hoi`, signal).then(({ cau_hoi: c }) => {
      el.style.minHeight = '';
      if (!c || ct?.tin.id !== tin.id) return;
      thay(el,
        h('div', {}, h('p', { class: 'hoi-cau' }, c.cau), h('p', { class: 'nho' }, 'Trả lời một lần, app dùng cho mọi tin.')),
        h('div', { class: 'ba-nut' }, TRA_LOI.map(([m, chu]) => nut(chu, (e) => { el.dataset.vuaTra = '1'; ban(e.currentTarget, null, () => datMuc(c.id, m)); }))));
      if (tiep) el.querySelector('button').focus({ preventScroll: true });
    }).catch(() => { el.style.minHeight = ''; }); // câu hỏi thêm thôi, không có cũng dùng được
    return el;
  }
  async function datMuc(kyNang, m) {
    await dat(`/api/cv/ky-nang/${encodeURIComponent(kyNang)}`, { muc: m });
    bao(m === 'co' ? 'Đã ghi. Thêm một việc đã làm để có thứ chứng minh.' : 'Đã ghi vào CV, các tin khác cũng dùng lại.', { nut: m === 'co' ? [['Thêm việc', () => (location.hash = `#/cv?them=${encodeURIComponent(kyNang)}`)]] : [] });
    await lamLai();
    if (!oCt.querySelector('.hoi-kn') && !oCt.contains(document.activeElement)) oCt.querySelector('.ct-chinh')?.focus({ preventScroll: true });
    soLaiDs();
  }

  const veKetLuan = (k) => {
    const [khuyen, vi] = tachCau(k.cau);
    return h('div', { class: 'kl-loi' },
      h('span', { class: 'kl-dau', 'aria-hidden': 'true' }, bt(BIEU_KET[k.ket] ?? 'hoi')),
      h('div', {}, h('p', { class: 'kl-khuyen' }, khuyen), vi && h('p', { class: 'kl-vi' }, vi), k.ly_do?.length > 0 && h('ul', { class: 'gach-dau' }, k.ly_do.map((l) => h('li', {}, l)))));
  };
  const veDaGui = (don, k) => h('div', { class: 'kl-loi' },
    h('span', { class: 'kl-dau', 'aria-hidden': 'true' }, bt('gui')),
    h('div', {}, h('p', { class: 'kl-khuyen' }, 'Bạn đã gửi hồ sơ'), h('p', { class: 'kl-vi' }, `Gửi ngày ${hien(don.gui_ngay)}${don.ban_cv ? `, bản CV: ${don.ban_cv}` : ''}.`), k && h('p', { class: 'nho' }, `App nhận xét tin này: ${k.cau}`)));

  /** Hạn bằng lời. Hạn do app tự đọc thì nói rõ đọc từ câu nào và để người dùng chốt. */
  function veHan(tin, p, nhac, chiCau) {
    const kieu = p.han_nop?.kieu;
    const toiKhiDu = !tin.han_nop && kieu === 'toi_khi_du';
    const cau = p.goc?.han_nop || (!tin.han_nop && kieu === 'khong_ghi' && p.han_nop.chu) || null;
    const xac = Boolean(tin.han_xac_nhan);
    const con = tin.han_nop ? cach(kho.hom_nay, tin.han_nop) : null;
    const chu = tin.han_nop ? `${thu(tin.han_nop)}, ${hien(tin.han_nop)}` : xac ? 'Không có hạn' : toiKhiDu ? 'Nhận tới khi đủ người' : cau ? 'Chưa rõ' : 'Tin không ghi hạn';
    const trich = cau && h('button', { type: 'button', class: 'trich', title: 'Xem câu này trong tin gốc', onclick: () => chiCau(cau) }, h('mark', {}, cau.length > 160 ? `${cau.slice(0, 150)}…` : cau));
    const loi = xac ? null
      : tin.han_nop ? [cau ? ['App tự đọc hạn này từ câu ', trich, ' '] : 'App tự đọc hạn này trong tin. ', kieu === 'suy_nam' && `Tin không ghi năm, app đoán là ${tin.han_nop.slice(0, 4)}. `, 'Bạn xem có đúng không nhé.']
        : cau && !toiKhiDu ? ['Tin có câu ', trich, ' nhưng app chưa chắc đó là hạn nộp.'] : null;
    return h('div', { class: 'kl-han' },
      h('p', { class: 'han-chu' }, bt('lich'), h('span', {}, h('span', { class: 'nhat' }, 'Hạn nộp: '), h('strong', {}, chu)), con !== null && hanTron(con)),
      loi && h('p', { class: 'han-loi' }, loi),
      nhac.map((c) => h('p', { class: 'han-loi' }, c)),
      h('div', { class: 'cum' },
        tin.han_nop && !xac && nut('Đúng hạn này', (e) => ban(e.currentTarget, null, async () => { await sua(`/api/tin/${tin.id}`, { han_xac_nhan: true }); await lamLai(); }), { bieu: 'dau' }),
        xac && tin.han_nop && h('span', { class: 'nho' }, 'Bạn đã xác nhận hạn này.'),
        chuNut(tin.han_nop ? 'Sửa hạn' : xac || (cau && !toiKhiDu) ? 'Ghi hạn' : 'Ghi hạn nếu bạn biết', () => hopHan(tin, lamLai))));
  }

  const KQ = { dat: ['Hợp', 'dau'], vuong: ['Vướng', 'chu_y'], chua_ro: ['Chưa rõ', 'hoi'] };
  function veDieuKien(k, chiCau) {
    const THU_TU = ['vuong', 'chua_ro', 'dat'];
    // Hạn còn thì thẻ kết luận đã nói, ở đây khỏi lặp.
    const ds1 = (k.dieu_kien ?? []).filter((d) => !(d.ten === 'Hạn nộp' && d.ket === 'dat')).sort((a, b) => THU_TU.indexOf(a.ket) - THU_TU.indexOf(b.ket));
    if (!ds1.length) return null;
    return h('section', { class: 'tam' },
      h('h3', {}, 'Điều kiện đi làm'),
      h('ul', { class: 'dieu-kien' }, ds1.map((d) => h('li', { class: d.ket },
        h('span', { class: 'dk-dau', 'aria-hidden': 'true' }, bt(KQ[d.ket]?.[1] ?? 'hoi')),
        h('div', {}, h('p', { class: 'nho' }, d.ten, h('span', { class: 'an-chu' }, `: ${KQ[d.ket]?.[0] ?? ''}`)), h('p', {}, d.chu)),
        d.goc && chuNut('Câu gốc', () => chiCau(d.goc), { 'aria-label': `Xem câu gốc về ${d.ten.toLowerCase()}` })))),
      ds1.some((d) => /[Bb]ạn chưa khai/.test(d.chu)) && h('a', { class: 'chu-nut', href: '#/cv' }, 'Khai điều kiện ở phần CV'));
  }

  const TRA_LOI = [['co', 'Có dùng thật'], ['moi_hoc', 'Mới học'], ['chua_tung', 'Chưa từng']];
  const BANG = { luat: 'App tự so trên máy của bạn, không dùng AI.', claude: 'Claude đã giúp so tin này với CV của bạn.', gemini: 'Gemini đã giúp so tin này với CV của bạn.' };
  function veYeuCau(k, moCu, chiCau) {
    if (!k.yeu_cau?.length) return h('section', { class: 'tam' }, h('h3', {}, 'So với yêu cầu của tin'), h('p', { class: 'nhat' }, 'App không tách được yêu cầu nào từ tin này. Bạn đọc tin gốc ở cuối trang, hoặc bấm nút ba chấm rồi chọn Đọc lại bằng AI.'));
    const biet = (y) => y.muc === 'co' || y.muc === 'moi_hoc';
    const cungNhom = (y) => (y.mot_trong ? k.yeu_cau.filter((x) => x !== y && x.mot_trong === y.mot_trong && x.loai === y.loai) : []);
    // Tin ghi "Excel hoặc SPSS" mà bạn có Excel thì SPSS không phải thứ còn thiếu.
    const duRoi = (y) => !biet(y) && cungNhom(y).find(biet);
    const loai = (y) => (biet(y) || duRoi(y) ? 'co' : y.muc === 'chua_tung' ? 'thieu' : y.muc === 'chua_hoi' ? 'hoi' : 'xet');
    const xep = [...k.yeu_cau].sort((a, b) => Number(a.loai !== 'bat_buoc') - Number(b.loai !== 'bat_buoc'));
    const lay1 = (l) => xep.filter((y) => loai(y) === l);
    const nhom = (ten, mau, ds1) => ds1.length > 0 && h('div', {}, h('h4', {}, nhanTron(`${ten}: ${ds1.length}`, mau)), h('ul', { class: 'yeu-cau' }, ds1.map(dongYc)));
    function dongYc(y) {
      const id = `yc-${y.id}`;
      const du = duRoi(y);
      const khac = !du && !biet(y) && cungNhom(y);
      const phu = [y.loai !== 'bat_buoc' && 'Có thì tốt, không bắt buộc', du && `Không cần thêm, bạn đã có ${du.chu}`, khac?.length > 0 && `Hoặc ${khac.map((x) => x.chu).join(', ')}, một thứ là đủ`].filter(Boolean).join('. ');
      const than = h('div', { class: 'yc-than', id, hidden: !moCu.has(y.id) },
        y.goc && h('p', {}, 'Tin ghi: ', h('mark', {}, y.goc)),
        y.vi_sao && h('p', {}, y.vi_sao),
        y.viec?.length > 0 && h('ul', { class: 'gach-dau' }, y.viec.map((v) => h('li', {}, h('a', { href: `#/cv?viec=${v.id}` }, v.ten)))),
        y.ky_nang && y.muc !== 'co' && h('div', { class: 'cum' }, h('span', { class: 'nhan' }, y.muc === 'chua_hoi' ? 'Bạn từng dùng chưa?' : 'Sửa lại:'),
          TRA_LOI.filter(([m]) => m !== y.muc).map(([m, chu]) => nut(chu, (e) => ban(e.currentTarget, null, () => datMuc(y.ky_nang, m))))));
      const b = h('button', { type: 'button', class: 'yc', 'data-yc': y.id, 'aria-expanded': String(moCu.has(y.id)), 'aria-controls': id, onclick: () => {
        const mo2 = than.hidden;
        than.hidden = !mo2;
        b.setAttribute('aria-expanded', String(mo2));
        if (mo2 && y.goc) chiCau(y.goc, false);
      } }, dau(y.muc), h('span', { class: 'yc-chu' }, y.chu, phu && h('span', { class: 'nho' }, phu)), h('span', { class: `yc-muc ${y.muc}` }, biet(y) ? MUC[y.muc] : y.muc === 'chua_hoi' && !du ? 'Trả lời' : ''), bt('mo_rong'));
      return h('li', {}, b, than);
    }
    const xet = lay1('xet');
    const chinh = [nhom('Bạn đã có', 'tot', lay1('co')), nhom('Còn thiếu', 'chu-y', lay1('thieu')), nhom('Chưa rõ', 'im', lay1('hoi'))].filter(Boolean);
    return h('section', { class: 'tam cac-yc' },
      h('div', { class: 'yc-ten' }, h('h3', {}, 'So với yêu cầu của tin'), h('p', { class: 'nho' }, 'Bấm vào từng dòng để xem tin ghi gì và vì sao app nói vậy.')),
      chinh,
      xet.length > 0 && h('details', { class: 'gap', 'data-gap': 'xet', open: !chinh.length || moGap.has('xet') }, h('summary', {}, `${xet.length} điều app không chấm được, bạn tự xét`, bt('mo_rong')), h('ul', { class: 'yeu-cau' }, xet.map(dongYc))),
      BANG[k.bang] && h('p', { class: 'nho' }, BANG[k.bang]));
  }

  function vePhu(p) {
    const nop = p.cach_nop ?? {};
    const muc = [['Thời gian', p.thoi_gian?.chu], ['Trợ cấp', p.tro_cap?.chu], ['Cách nộp', nop.email ? [h('span', {}, nop.email), chuNut([bt('chep'), 'Chép'], () => chep(nop.email), { 'aria-label': 'Chép địa chỉ email' })] : nop.link ? h('a', { href: nop.link }, 'Mở trang nộp hồ sơ') : nop.chu], ['Tiêu đề thư', nop.tieu_de_thu]].filter(([, v]) => v);
    return muc.length > 0 && h('section', { class: 'tam' }, h('h3', {}, 'Tin còn ghi'), h('dl', { class: 'phu' }, muc.map(([t, v]) => h('div', {}, h('dt', {}, t), h('dd', {}, boNhan(v, t))))));
  }
  function ghiChu(tin) {
    const el = h('textarea', { class: 'nhap', rows: '2', value: tin.ghi_chu ?? '', placeholder: 'Ghi chú riêng của bạn', 'aria-label': 'Ghi chú', maxlength: 4000 });
    el.addEventListener('change', async () => {
      try {
        await sua(`/api/tin/${tin.id}`, { ghi_chu: el.value });
        tin.ghi_chu = el.value;
        bao('Đã lưu ghi chú', { lau: 2000 });
      } catch (e) {
        baoLoi(e);
      }
    });
    return gap('ghi-chu', tin.ghi_chu ? 'Ghi chú của bạn' : 'Thêm ghi chú cho riêng bạn', { mo: Boolean(tin.ghi_chu) }, el);
  }

  /* ---------- Phím và đường dẫn ---------- */
  function phim(e) {
    const k = e.key.toLowerCase();
    if (k === 'j' || k === 'k') {
      if (!ds.length) return true;
      const i = ds.findIndex((t) => t.id === chon);
      const ke = Math.min(ds.length - 1, Math.max(0, i < 0 ? 0 : i + (k === 'j' ? 1 : -1)));
      if (ds[ke].id !== chon) chonTin(ds[ke].id, { cuon: true });
      if (ke >= ds.length - 3 && ds.length < tong) taiDs(true);
      return true;
    }
    if (k === '/') {
      tim.focus();
      return true;
    }
    if (k === 'enter') {
      if (e.target.closest?.('button, a, summary')) return false;
      oCt.querySelector('.ct-chinh')?.focus();
      return Boolean(ct);
    }
    if (!ct) return false;
    const coDon = Boolean(ct.don);
    if (k === 's' && !coDon) datTrangThai('se_nop');
    else if (k === 'g' && !coDon) datTrangThai('giu');
    else if (k === 'b' && !coDon) datTrangThai('bo');
    else if (k === 't' && !coDon) hopThu(ct.tin, () => { chon = null; taiDs(); });
    else if (k === 'o') oCt.querySelector('.mo-tin')?.click();
    else return false;
    return true;
  }

  function capNhat(d) {
    const moi = { loc: Object.hasOwn(TEN_LOC, d.hoi.loc) || d.hoi.loc === 'tat_ca' ? d.hoi.loc : 'can_xem', q: d.hoi.q ?? '', sap: SAP.some(([v]) => v === d.hoi.sap) ? d.hoi.sap : 'hop' };
    const id = /^\d+$/.test(d.id ?? '') ? Number(d.id) : null;
    const doi = ['loc', 'q', 'sap'].some((k) => moi[k] !== q[k]);
    q = moi;
    if (document.activeElement !== tim) tim.value = q.q;
    sap.value = q.sap;
    if (id !== chon || !id) xem(id);
    if (doi) {
      nhieu = null;
      veNhieu();
      veLoc();
      taiDs();
    }
    if (d.hoi.thu && id) lay(`/api/tin/${id}`, signal).then((r) => !r.don && hopThu(r.tin, () => { chon = null; taiDs(); })).catch(baoLoi);
  }
  const doiCo = () => ct && veCt(true);
  const doiHep = () => daTai && !ds.length && (veDs(), chon || veTrongCt());
  BA_COT.addEventListener('change', doiCo);
  HEP.addEventListener('change', doiHep);
  capNhat(duong);
  return { capNhat, phim, dong: () => { BA_COT.removeEventListener('change', doiCo); HEP.removeEventListener('change', doiHep); document.body.classList.remove('dang-doc-tin'); clearTimeout(hen); } };
}
