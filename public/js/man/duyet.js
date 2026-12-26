import { h, thay, bt } from '../dom.js';
import { lay, gui, sua, dat, xoa, kho, hoiChuoi } from '../goi.js';
import { hien, thu, luc, cach } from '../ngay.js';
import { catTheoCau } from '../chu.js';
import { MUC, nhanKet, dau, dayDau, conNgay, thuoc, thuocDau, nut, chuNut, thaXuong, bao, ban, baoLoi, tai, trong, loiKhung, chep, hoi, datSoTab } from '../khung.js';
import { hopHan, hopThu, hopDaGui, mucLich } from '../viec-tin.js';

/** Tin hay viết sẵn "Thời gian: ..."; bên trái đã có nhãn thì khỏi lặp. */
const boNhan = (v, ten) => (typeof v === 'string' && v.toLowerCase().startsWith(`${ten.toLowerCase()}:`) ? v.slice(ten.length + 1).trim() : v);

const LOC = [['can_xem', 'Cần xem'], ['giu', 'Giữ'], ['se_nop', 'Sẽ nộp'], ['da_nop', 'Đã gửi'], ['bo', 'Bỏ'], ['bi_an', 'Bị ẩn']];
const TEN_LOC = Object.fromEntries(LOC);
const TT = { moi: 'Cần xem', giu: 'Giữ', se_nop: 'Sẽ nộp', da_nop: 'Đã gửi', bo: 'Bỏ' };
const SAP = [['hop', 'Hợp nhất trước'], ['han', 'Sắp hết hạn trước'], ['moi', 'Mới thấy trước']];
const HEP = matchMedia('(max-width: 900px)');
const BA_COT = matchMedia('(min-width: 1320px)');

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

  /* ---------- Khung ---------- */
  const tim = h('input', { class: 'nhap', type: 'search', placeholder: 'Tìm công ty, vị trí', 'aria-label': 'Tìm tin' });
  const sap = h('select', { class: 'nhap', 'aria-label': 'Thứ tự' }, SAP.map(([v, t]) => h('option', { value: v }, t)));
  const thanhLoc = h('nav', { class: 'loc', 'aria-label': 'Lọc tin' });
  const thanhNhieu = h('div', { class: 'thanh-nhieu', hidden: true });
  const oDs = h('div', { class: 'ds-tin' });
  const oCt = h('section', { class: 'ct', 'aria-label': 'Tin đang xem', tabindex: '-1' });
  thay(vo, h('section', { class: 'cot-ds', 'aria-label': 'Danh sách tin' }, h('h1', { class: 'an-chu' }, 'Duyệt'), h('div', { class: 'ds-dau' }, thanhLoc, h('div', { class: 'ds-tim' }, tim, sap), thanhNhieu), oDs), oCt);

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
    thay(thanhLoc, LOC.map(([id, ten]) => h('a', { href: duongDi(null, { loc: id }), 'aria-current': q.loc === id && 'true' }, ten, ' ', h('span', { class: 'so' }, dem[id] ?? ''))));
    if (dem.can_xem !== undefined) datSoTab('duyet', dem.can_xem);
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
      veLoc();
      veDs();
      if (!noi && !HEP.matches && !chon && ds.length) chonTin(ds[0].id);
      else if (!ds.length && !chon) veTrongCt();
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
      h('span', { class: 'd1' }, h('strong', {}, t.tieu_de || 'Tin không có tiêu đề'), conNgay(t.con_ngay)),
      h('span', { class: 'd2' }, [t.cong_ty || 'Chưa rõ công ty', t.noi_lam].filter(Boolean).join(' · ')),
      h('span', { class: 'd3' }, t.an ? h('span', {}, t.ly_do_an) : [dayDau(t.dem), h('span', { class: `ket ${t.ket}` }, nhanKet(t.ket, t.cau)), h('span', { class: 'day' }, t.nguon_ten)]));
    return h('li', { class: nhieu?.has(t.id) && 'duoc-chon' }, nhieu && h('input', { type: 'checkbox', checked: nhieu.has(t.id), 'aria-label': `Chọn ${t.tieu_de}`, onchange: () => doiNhieu(t.id) }), nhan);
  };
  function veDs() {
    if (!ds.length) return thay(oDs, trongDs());
    thay(oDs,
      h('ul', {}, ds.map(dongTin)),
      h('div', { class: 'ds-cuoi' }, ds.length < tong
        ? nut(`Xem thêm (còn ${tong - ds.length})`, (e) => ban(e.currentTarget, 'Đang tải…', () => taiDs(true)))
        : h('span', { class: 'nho' }, `Hết danh sách, ${tong} tin`),
      !nhieu && ds.length > 1 && chuNut('Chọn nhiều', () => { nhieu = new Set(); veNhieu(); veDs(); })));
  }
  function trongDs() {
    if (q.q) return trong('Không thấy tin nào', `Không có tin nào khớp “${q.q}” trong mục ${TEN_LOC[q.loc]}.`, nut('Xoá ô tìm', () => { tim.value = ''; doiLoc({ q: '' }); }));
    const con = Object.values(dem).some(Boolean);
    if (q.loc === 'can_xem') return con ? trong('Xem hết rồi', 'Không còn tin nào chờ bạn xem.', dem.se_nop > 0 && h('a', { class: 'nut', href: duongDi(null, { loc: 'se_nop' }) }, `Tới ${dem.se_nop} tin Sẽ nộp`)) : trong('Chưa có tin nào', 'Gom tin về hoặc dán một tin bạn thấy ở đâu đó.', h('a', { class: 'nut chinh', href: '#/gom' }, 'Sang Gom'));
    return trong('Mục này đang trống', { giu: 'Bấm Giữ ở một tin để để dành xem sau.', se_nop: 'Bấm Sẽ nộp ở một tin, tin sẽ nằm ở đây theo hạn.', da_nop: 'Tin nào bạn ghi Đã gửi sẽ nằm ở đây.', bo: 'Chưa bỏ tin nào.', bi_an: 'Bộ lọc chưa ẩn tin nào.' }[q.loc]);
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
    }), h('span', { class: 'day' }), nut('Giữ', lam('giu')), nut('Bỏ', lam('bo')), nut('', () => { nhieu = null; veNhieu(); veDs(); }, { kieu: 'bieu', bieu: 'dong', 'aria-label': 'Thôi chọn nhiều' }));
  }

  /* ---------- Chi tiết ---------- */
  function veTrongCt() {
    ct = null;
    thay(oCt, !HEP.matches && ds.length > 0 && h('p', { class: 'dang-tai' }, 'Chọn một tin ở bên trái.'));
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
  const nutLui = () => h('a', { class: 'lui nut', href: duongDi(null) }, bt('lui'), 'Danh sách');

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

  function veCt(giuCho) {
    const { tin, ket_luan: k, trung = [], don } = ct;
    const p = tin.phieu ?? {};
    const cuonCu = oCt.querySelector('.ct-chinh')?.scrollTop ?? 0;
    const moCu = giuCho ? new Set([...oCt.querySelectorAll('.yc[aria-expanded="true"]')].map((b) => b.dataset.yc)) : new Set();
    const cauGoc = [...Object.values(p.goc ?? {}).filter(Boolean).map((cau) => ({ id: 'phieu', cau })), ...(p.yeu_cau ?? []).filter((y) => y.goc).map((y) => ({ id: y.id, cau: y.goc }))];
    const tinGoc = h('div', { class: 'tin-goc' }, catTheoCau(tin.chu_goc ?? '', cauGoc).map((d) => (d.ids.length ? h('mark', { 'data-ids': d.ids.join(' ') }, d.chu) : d.chu)));
    const goc = BA_COT.matches
      ? h('aside', { class: 'ct-goc', 'aria-label': 'Tin gốc', tabindex: '0' }, h('div', { class: 'goc-dau' }, h('h2', {}, 'Tin gốc'), h('span', { class: 'nho' }, 'Chỗ tô vàng là chỗ app dựa vào')), tinGoc)
      : h('details', { class: 'goc-gap' }, h('summary', {}, 'Đọc tin gốc'), tinGoc);

    /** Chỉ ra câu gốc trong tin khi cột tin gốc đang hiện. */
    const chiCau = (cau) => {
      const v = catTheoCau(tin.chu_goc ?? '', [{ id: 'x', cau }]).find((d) => d.ids.length)?.chu;
      let thay1 = null;
      for (const m of tinGoc.querySelectorAll('mark')) {
        const dung = Boolean(v) && (m.textContent.includes(v) || v.includes(m.textContent));
        m.classList.toggle('dang-chi', dung);
        thay1 ??= dung ? m : null;
      }
      if (BA_COT.matches) thay1?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };

    thay(oCt, h('div', { class: 'ct-chinh', tabindex: '-1' },
      h('div', { class: 'ct-dau' }, nutLui(), thanhNut()),
      h('div', { class: 'ct-than' },
        tin.an ? h('div', { class: 'dai-bao' }, h('p', {}, h('strong', {}, 'Bộ lọc đã ẩn tin này. '), tin.ly_do_an), nut('Cứu lại', (e) => ban(e.currentTarget, null, async () => {
          await sua(`/api/tin/${tin.id}`, { an: false });
          bao('Đã đưa lại vào Cần xem.');
          chon = null;
          await taiDs();
          if (!HEP.matches && ds.length) chonTin(ds[0].id);
        }))) : null,
        h('header', {},
          h('h2', { class: 'ct-ten' }, tin.tieu_de || 'Tin không có tiêu đề'),
          h('p', {}, h('strong', {}, tin.cong_ty || 'Chưa rõ công ty'), tin.noi_lam && `, ${tin.noi_lam}`),
          h('p', { class: 'nho' }, [tin.nguon_ten, tin.dang_ngay && `đăng ${hien(tin.dang_ngay)}`, tin.thay_luc && `gom ${luc(tin.thay_luc, kho.hom_nay)}`].filter(Boolean).join(' · '),
            trung.length > 0 && [' · cũng có ở ', trung.map((t, i) => [i > 0 && ', ', h('a', { href: t.link }, t.nguon_ten)])])),
        k && veKetLuan(k),
        k?.dem?.chua_hoi > 0 && oHoi(tin),
        veHan(tin, p, chiCau),
        don && h('p', { class: 'dai-bao' }, h('span', {}, `Đã gửi ${hien(don.gui_ngay)}${don.ban_cv ? `, ${don.ban_cv}` : ''}. `), h('a', { href: `#/dang?xem=gui&don=${don.id}` }, 'Xem ở Đăng')),
        k && veDieuKien(k, chiCau),
        k && veYeuCau(k, moCu, chiCau),
        k?.cau_hoi?.length > 0 && h('section', {}, h('h3', {}, 'Nên hỏi họ'), h('ul', { class: 'cau-hoi' }, k.cau_hoi.map((c) => h('li', {}, h('span', {}, c), chuNut('Chép', () => chep(c)))))),
        vePhu(p),
        p.canh_bao?.length > 0 && h('section', {}, h('h3', {}, 'App chưa chắc'), h('ul', { class: 'nho gach-dau' }, p.canh_bao.map((c) => h('li', {}, c)))),
        ghiChu(tin),
        !BA_COT.matches && goc)),
    BA_COT.matches && goc);
    oCt.querySelector('.ct-chinh').scrollTop = giuCho ? cuonCu : 0;
    if (HEP.matches && !giuCho) scrollTo(0, 0);
  }

  function thanhNut() {
    const { tin, don } = ct;
    const tt = tin.trang_thai;
    const phim = (c) => h('kbd', {}, c);
    const mo1 = (ten, moi, ky, kieu) => h('button', { type: 'button', class: `nut ${kieu}`, 'aria-pressed': String(tt === moi), onclick: () => datTrangThai(tt === moi ? 'moi' : moi), title: tt === moi ? 'Bấm lần nữa để đưa về Cần xem' : null }, tt === moi && bt('dau'), ten, phim(ky));
    const xongGui = () => { chon = null; taiDs(); };
    return h('div', { class: 'thanh-nut' },
      don ? null : tt === 'se_nop'
        ? [nut(['Soạn thư', phim('T')], () => hopThu(tin, xongGui), { kieu: 'chinh', bieu: 'thu' }), nut('Đã gửi', () => hopDaGui(tin, xongGui), { bieu: 'gui' }), mo1('Sẽ nộp', 'se_nop', 'S', 'dang-bat')]
        : [mo1('Sẽ nộp', 'se_nop', 'S', 'chinh'), mo1('Giữ', 'giu', 'G', tt === 'giu' ? 'dang-bat' : ''), mo1('Bỏ', 'bo', 'B', tt === 'bo' ? 'dang-bat' : '')],
      h('span', { class: 'day' }),
      tin.link && h('a', { class: 'nut mo-tin', href: tin.link, 'aria-label': 'Mở tin ở trang gốc' }, bt('mo'), h('span', { class: 'chu-rong' }, 'Mở tin')),
      thaXuong(h('button', { type: 'button', class: 'nut bieu', 'aria-label': 'Việc khác với tin này' }, bt('ba_cham')), () => [
        !don && tt !== 'se_nop' && ['thu', 'Soạn thư', () => hopThu(tin, xongGui)],
        !don && tt !== 'se_nop' && ['gui', 'Ghi là đã gửi', () => hopDaGui(tin, xongGui)],
        tt === 'se_nop' && ['chep', 'Chuyển sang Giữ', () => datTrangThai('giu')],
        tt === 'se_nop' && ['dong', 'Bỏ tin này', () => datTrangThai('bo')],
        ...(tin.han_nop ? mucLich('han', tin.id, tin, lamLai) : []),
        ['lam_moi', 'Đọc lại bằng AI', docLai],
        kho.cai_dat.ai_doc_cv && ['lam_moi', 'So kỹ với CV bằng AI', soKy],
        ['dong', 'Xoá hẳn tin', xoaTin],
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
    const el = h('div', { class: 'hoi-kn', role: 'group', 'aria-label': 'Câu hỏi về kỹ năng của bạn' });
    // Vừa trả lời một câu: giữ chỗ cho câu kế để trang khỏi giật, và đưa con trỏ bàn phím sang câu đó.
    const cu = oCt.querySelector('.hoi-kn');
    const tiep = Boolean(cu?.dataset.vuaTra);
    if (tiep) el.style.minHeight = `${cu.offsetHeight}px`;
    lay(`/api/duyet/${tin.id}/hoi`, signal).then(({ cau_hoi: c }) => {
      el.style.minHeight = '';
      if (!c || ct?.tin.id !== tin.id) return;
      thay(el, h('p', {}, c.cau), h('div', { class: 'cum' }, [['co', 'Có dùng thật'], ['moi_hoc', 'Mới học'], ['chua_tung', 'Chưa từng']].map(([m, chu]) => nut(chu, (e) => { el.dataset.vuaTra = '1'; ban(e.currentTarget, null, () => datMuc(c.id, m)); }, { kieu: 'nhe' }))));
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

  const BANG = { luat: 'So bằng luật trên máy', claude: 'So bằng Claude', gemini: 'So bằng Gemini' };
  const veKetLuan = (k) => h('section', { class: `ket-luan ${k.ket}`, 'aria-label': 'Kết luận' },
    dayDau(k.dem),
    h('p', { class: 'cau' }, k.cau),
    k.ly_do?.length > 0 && h('ul', { class: 'ly-do' }, k.ly_do.map((l) => h('li', {}, l))),
    h('p', { class: 'nho' }, BANG[k.bang] ?? ''));

  function veHan(tin, p, chiCau) {
    const ngayLa = !tin.han_nop && p.han_nop?.kieu === 'khong_ghi' && p.han_nop.chu; // có một ngày mà app chưa chắc là hạn
    const goc = p.goc?.han_nop || ngayLa;
    const con = tin.han_nop ? cach(kho.hom_nay, tin.han_nop) : null;
    const KIEU = { toi_khi_du: 'Nhận tới khi đủ người', khong_ghi: 'Tin không ghi hạn' };
    const xacNhan = Boolean(tin.han_xac_nhan);
    return h('section', { class: 'han' },
      h('div', { class: 'han-chu' }, h('h3', {}, 'Hạn nộp'),
        h('p', { class: 'han-ngay' }, tin.han_nop ? [h('b', { class: 'so' }, hien(tin.han_nop)), `${thu(tin.han_nop)}, ${con > 0 ? 'còn' : ''} `, conNgay(con)] : [h('b', {}, xacNhan ? 'Không có hạn' : 'Chưa rõ'), !xacNhan && (ngayLa ? 'Tin có nhắc một ngày, bạn xem lại' : KIEU[p.han_nop?.kieu] ?? 'Tin không ghi hạn')])),
      h('div', {}, thuocDau(), thuoc(con)),
      h('div', { class: 'han-xac' },
        goc && !xacNhan && h('p', {}, h('button', { type: 'button', class: 'cau-goc', onclick: () => chiCau(goc) }, h('mark', {}, goc))),
        h('div', { class: 'cum' },
          tin.han_nop && !xacNhan && nut('Đúng hạn này', (e) => ban(e.currentTarget, null, async () => { await sua(`/api/tin/${tin.id}`, { han_xac_nhan: true }); await lamLai(); }), { bieu: 'dau' }),
          chuNut(tin.han_nop ? 'Sửa hạn' : xacNhan ? 'Ghi hạn' : 'Ghi hạn nếu bạn biết', () => hopHan(tin, lamLai)),
          xacNhan && tin.han_nop && h('span', { class: 'nho' }, 'Bạn đã xác nhận'))));
  }

  const KQ = { dat: 'Được', vuong: 'Vướng', chua_ro: 'Chưa rõ' };
  function veDieuKien(k, chiCau) {
    if (!k.dieu_kien?.length) return null;
    return h('section', {}, h('h3', {}, 'Điều kiện đi làm'), h('ul', { class: 'dieu-kien' }, k.dieu_kien.map((d) => h('li', { class: d.ket },
      h('span', { class: `dk-dau ${d.ket === 'chua_ro' ? 'gach' : ''}`, 'aria-hidden': 'true' }, d.ket === 'dat' ? bt('dau') : d.ket === 'vuong' ? bt('chu_y') : null),
      h('span', { class: 'dk-ten' }, d.ten, h('span', { class: 'an-chu' }, `: ${KQ[d.ket] ?? ''}`)),
      h('span', {}, d.chu, d.goc && [' ', chuNut('câu gốc', () => chiGoc(d.goc, chiCau))])))));
  }
  /** Không có cột tin gốc thì mở phần tin gốc bên dưới rồi cuộn tới. */
  function chiGoc(cau, chiCau) {
    const gap = oCt.querySelector('.goc-gap');
    if (gap) gap.open = true;
    chiCau(cau);
    if (gap) (gap.querySelector('mark.dang-chi') ?? gap).scrollIntoView({ block: 'center' });
  }

  function veYeuCau(k, moCu, chiCau) {
    if (!k.yeu_cau?.length) return h('section', {}, h('h3', {}, 'Yêu cầu'), h('p', { class: 'nhat' }, 'App không tách được yêu cầu nào từ tin này. Đọc tin gốc, hoặc thử Đọc lại bằng AI ở nút ba chấm.'));
    const nhom = (ten, ds1) => ds1.length > 0 && h('div', {}, h('div', { class: 'yc-dau' }, h('h3', {}, ten)), h('ul', { class: 'yeu-cau' }, ds1.map((y) => dongYc(y))));
    function dongYc(y) {
      const id = `yc-${y.id}`;
      const than = h('div', { class: 'yc-than', id, hidden: !moCu.has(y.id) },
        y.goc && h('p', {}, h('mark', {}, y.goc)),
        y.vi_sao && h('p', {}, y.vi_sao),
        y.viec?.length > 0 && h('ul', { class: 'gach-dau' }, y.viec.map((v) => h('li', {}, h('a', { href: `#/cv?viec=${v.id}` }, v.ten)))),
        y.ky_nang && y.muc !== 'co' && h('div', { class: 'cum' }, h('span', {}, y.muc === 'chua_hoi' ? 'Bạn từng dùng chưa?' : 'Sửa lại:'),
          [['co', 'Có dùng thật'], ['moi_hoc', 'Mới học'], ['chua_tung', 'Chưa từng']].filter(([m]) => m !== y.muc).map(([m, chu]) => nut(chu, (e) => ban(e.currentTarget, null, () => datMuc(y.ky_nang, m))))));
      const b = h('button', { type: 'button', class: 'yc', 'data-yc': y.id, 'aria-expanded': String(moCu.has(y.id)), 'aria-controls': id, onclick: () => {
        const mo2 = than.hidden;
        than.hidden = !mo2;
        b.setAttribute('aria-expanded', String(mo2));
        if (mo2 && y.goc) chiCau(y.goc);
      } }, dau(y.muc), h('span', { class: 'yc-chu' }, y.chu), h('span', { class: `yc-muc ${y.muc}` }, MUC[y.muc] ?? ''), bt('mo_rong'));
      return h('li', {}, b, than);
    }
    return h('section', { class: 'cac-yc' }, nhom('Bắt buộc', k.yeu_cau.filter((y) => y.loai === 'bat_buoc')), nhom('Có thì tốt', k.yeu_cau.filter((y) => y.loai !== 'bat_buoc')));
  }

  function vePhu(p) {
    const muc = [['Thời gian', p.thoi_gian?.chu], ['Trợ cấp', p.tro_cap?.chu], ['Cách nộp', p.cach_nop?.email ? [p.cach_nop.email, ' ', chuNut('Chép', () => chep(p.cach_nop.email))] : p.cach_nop?.link ? h('a', { href: p.cach_nop.link }, 'Mở trang nộp') : p.cach_nop?.chu], ['Tiêu đề thư', p.cach_nop?.tieu_de_thu]].filter(([, v]) => v);
    return muc.length > 0 && h('dl', { class: 'phu' }, muc.map(([t, v]) => h('div', {}, h('dt', {}, t), h('dd', {}, boNhan(v, t)))));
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
    return h('section', {}, h('h3', {}, 'Ghi chú'), el);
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
    else if (k === 'o') oCt.querySelector('.thanh-nut a[href]')?.click();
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
  BA_COT.addEventListener('change', doiCo);
  capNhat(duong);
  return { capNhat, phim, dong: () => { BA_COT.removeEventListener('change', doiCo); document.body.classList.remove('dang-doc-tin'); clearTimeout(hen); } };
}
