import { h, thay, bt } from '../dom.js';
import { lay, gui, sua, xoa, dat, kho, datCaiDat, hoiChuoi } from '../goi.js';
import { hien, luc } from '../ngay.js';
import { kiemGoiLuu, maDauTrang } from '../chu.js';
import { VUNG, nut, chuNut, nhanTron, thaXuong, bao, ban, baoLoi, tai, loiKhung, hop, hoi, o, nhap, gom, hoiGom, ngheGom, capNhatSo } from '../khung.js';

const HONG = { bi_chan: 'Đang bị chặn', loi: 'Lần trước bị lỗi', nghi_hong: 'Có thể đã hỏng' };
const NHIP = [[180, '3 giờ'], [360, '6 giờ'], [720, '12 giờ'], [1440, 'mỗi ngày'], [4320, '3 ngày']];
const ANH_TOI_DA = 5 * 1024 * 1024;

export function mo({ vo, duong, signal }) {
  let ng = null;
  let an = { ds: [], tong: 0, trang: 1 };
  const tieuDe = h('h1', {}, 'Gom tin');
  const oTrangThai = h('div', { class: 'gom-tt', role: 'status' });
  const oNutGom = h('div', { class: 'gom-nut' });
  const sangDuyet = h('a', { class: 'nut nhe', href: '#/duyet', hidden: true }, 'Xem tin đã gom', bt('gui'));
  const oNguon = h('section', { class: 'tam gom-nguon', 'aria-labelledby': 'td-nguon' });
  const oTuKhoa = h('section', { class: 'tam gom-loc', 'aria-labelledby': 'td-loc' });
  const oAn = h('section', { class: 'tam gom-an', hidden: true });
  const oLuot = h('section', { class: 'gom-luot' });
  const dan = oDan();
  thay(vo, h('div', { class: 'trang' },
    h('section', { class: 'tam gom-dau' }, h('div', { class: 'gom-chu' }, tieuDe, oTrangThai), oNutGom),
    h('div', { class: 'gom-luoi' }, h('div', { class: 'ben-phu' }, dan.el, oTuKhoa), h('div', { class: 'ben-chinh' }, oNguon, oAn, oLuot))));

  /* ---------- Trạng thái chạy ---------- */
  const canXuLy = (n) => Boolean(n.bat) && n.trang_thai in HONG;
  /** Mỗi trang một lượt, chạy nối nhau. Các lượt sát nhau là một lần bấm Gom. */
  function lanCuoi(luot) {
    const ds = [];
    for (const l of luot) {
      if (!l.ket_thuc || (ds.length && Date.parse(ds.at(-1).bat_dau) - Date.parse(l.ket_thuc) > 5000)) break;
      ds.push(l);
    }
    return ds.length ? { luc: ds[0].ket_thuc, moi: ds.reduce((s, l) => s + (l.moi ?? 0), 0) } : null;
  }
  let chuDau = '';
  function veDau(m) {
    let ten = 'Gom tin';
    let cau = [];
    if (gom.loi && !m) cau = [gom.loi.message];
    else if (m?.dang_chay) {
      const d = m.dang ?? {};
      ten = d.nguon ? `Đang tìm ở ${d.nguon}` : 'Đang chuẩn bị tìm';
      cau = [d.buoc && `${d.buoc.replace(/[.…]+$/, '')}.`, `Đã thấy ${d.thay ?? 0} tin, thêm ${d.moi ?? 0} tin mới.`, 'Bạn cứ sang phần khác, app vẫn tìm tiếp.'];
    } else if (m && ng) {
      const bat = ng.nguon.filter((n) => n.bat && n.trang_thai !== 'bi_chan').length;
      const hopLe = ng.nguon.reduce((s, n) => s + (n.tin_hop_7_ngay ?? 0), 0);
      const hong = ng.nguon.filter(canXuLy).length;
      const cuoi = lanCuoi(m.luot ?? []);
      const lanDau = !cuoi && !hopLe;
      sangDuyet.hidden = lanDau;
      ten = lanDau ? 'Chưa gom lần nào' : hopLe ? `7 ngày qua có ${hopLe} tin hợp` : '7 ngày qua chưa có tin nào hợp';
      cau = [
        lanDau && bat > 0 && `Bấm Gom ngay, app sẽ vào ${bat} trang bên dưới tìm tin giúp bạn. Lần đầu mất khoảng nửa tiếng, bạn cứ làm việc khác.`,
        !bat && 'Chưa có trang nào để tìm. Bật ít nhất một trang bên dưới.',
        cuoi && `Lần gom gần nhất: ${luc(cuoi.luc, kho.hom_nay)}, ${cuoi.moi ? `thêm ${cuoi.moi} tin mới` : 'không có tin mới'}.`,
        hong > 0 && `${hong} trang đang trục trặc, xem cách xử lý bên dưới.`,
        m.hen_ke ? `App tự gom lần tới lúc ${luc(m.hen_ke, kho.hom_nay)}.` : !lanDau && !kho.cai_dat.tu_gom && 'App chỉ gom khi bạn bấm.',
      ];
    }
    cau = cau.filter(Boolean);
    const chay = Boolean(m?.dang_chay);
    const ky = JSON.stringify([ten, cau, chay]);
    if (ky === chuDau) return;
    chuDau = ky;
    thay(tieuDe, chay && h('i', { class: 'cham chay' }), ten);
    thay(oTrangThai, h('p', {}, cau.join(' ')));
  }
  function veChay(g, vuaXong) {
    const m = g.moi;
    veDau(m);
    const chay = Boolean(m?.dang_chay);
    for (const li of oNguon.querySelectorAll('[data-nguon]')) li.classList.toggle('dang-chay', chay && Number(li.dataset.nguon) === m.dang?.nguon_id);
    if (oNutGom.dataset.chay !== String(chay)) {
      oNutGom.dataset.chay = String(chay);
      thay(oNutGom, chay
        ? nut('Dừng', (e) => ban(e.currentTarget, 'Đang dừng…', async () => { await gui('/api/gom/dung'); await hoiGom(); }), { kieu: 'to' })
        : nut('Gom ngay', (e) => ban(e.currentTarget, 'Đang mở…', async () => { await gui('/api/gom/chay'); await hoiGom(); }), { kieu: 'chinh to', bieu: 'lam_moi' }),
      sangDuyet);
    }
    veLuot(m);
    if (vuaXong) {
      taiNguon();
      taiAn();
      // Bấm Xem thử cũng làm trạng thái "đang chạy" bật lên rồi tắt, nhưng không sinh lượt gom nào.
      const lan = (m?.luot ?? []).filter((l) => l.ket_thuc > (mocNghi ?? mocMo));
      const moi = lan.reduce((s, l) => s + (l.moi ?? 0), 0);
      const cau = !mocNghi ? 'Gom xong.' : moi ? `Gom xong, có ${moi} tin mới.` : 'Gom xong, chưa có tin nào mới.';
      if (lan.length) bao(cau, { nut: moi || !mocNghi ? [['Xem tin', () => (location.hash = '#/duyet')]] : [], lau: 10000 });
    }
    if (m && !m.dang_chay) mocNghi = new Date().toISOString();
  }
  const mocMo = new Date().toISOString();
  let mocNghi = null; // lần gần nhất thấy app không gom gì; null là vào màn khi đang gom dở
  let chuKyLuot = '';
  let moLuot = false;
  function veLuot(m) {
    const ds = m?.luot ?? [];
    const ky = JSON.stringify(ds);
    if (ky === chuKyLuot) return;
    chuKyLuot = ky;
    const ten = (l) => l.nguon_ten ?? l.nguon ?? ng?.nguon.find((n) => n.id === l.nguon_id)?.ten ?? 'Trang đã xoá';
    const dem = (l) => (l.ket_thuc ? [`thấy ${l.thay ?? 0} tin`, `${l.moi ?? 0} tin mới`, l.trung > 0 && `${l.trung} tin đã có`, l.an > 0 && `${l.an} tin bị ẩn`].filter(Boolean).join(', ') : 'đang gom');
    thay(oLuot, ds.length > 0 && h('details', { open: moLuot, ontoggle: (e) => { moLuot = e.target.open; } }, h('summary', {}, `Nhật ký ${ds.length} lượt gom gần đây`), h('ul', { class: 'luot-ds' }, ds.map((l) =>
      h('li', {}, h('span', { class: 'nho so' }, luc(l.bat_dau, kho.hom_nay)), h('div', {}, h('strong', {}, ten(l)), h('span', { class: 'nhat' }, `: ${dem(l)}`), l.loi && h('p', { class: 'nho do' }, l.loi)))))));
  }

  /* ---------- Nguồn ---------- */
  async function taiNguon() {
    if (!ng) thay(oNguon, tai(4));
    try {
      ng = await lay('/api/nguon', signal);
      veNguon();
    } catch (e) {
      if (e.name !== 'AbortError') thay(oNguon, loiKhung(e, taiNguon));
    }
  }
  let moTat = false;
  function veNguon() {
    const THU = { bi_chan: 0, nghi_hong: 1, loi: 2 };
    const bat = ng.nguon.filter((n) => n.bat).sort((a, b) => (THU[a.trang_thai] ?? 3) - (THU[b.trang_thai] ?? 3));
    const tat = ng.nguon.filter((n) => !n.bat);
    thay(oNguon, h('div', { class: 'tam-dau' }, h('div', {}, h('h2', { id: 'td-nguon' }, 'App tìm tin ở đâu'), ng.nguon.length > 0 && h('p', { class: 'nhat' }, 'Tắt trang nào thì app thôi tìm ở trang đó, tin cũ vẫn còn.')), nut('Thêm trang', () => hopNguon(null), { bieu: 'them' })),
      !ng.nguon.length ? h('p', { class: 'nhat' }, 'Chưa có trang nào. Thêm một trang việc làm để app tự tìm, hoặc dán từng tin vào ô “Dán một tin”.')
        : bat.length ? h('ul', { class: 'nguon-ds' }, bat.map(dongNguon)) : h('p', { class: 'nhat trong-nho' }, 'Đang tắt hết. Bật ít nhất một trang để app có chỗ tìm.'),
      tat.length > 0 && h('details', { class: 'nguon-tat', open: moTat || !bat.length, ontoggle: (e) => { moTat = e.target.open; } }, h('summary', {}, `Đang tắt ${tat.length} trang`, h('span', { class: 'nhat' }, `: ${tat.map((n) => n.ten).join(', ')}`)), h('ul', { class: 'nguon-ds' }, tat.map(dongNguon))));
    veDau(gom.moi);
    if (gom.moi?.dang_chay) oNguon.querySelector(`[data-nguon="${gom.moi.dang?.nguon_id}"]`)?.classList.add('dang-chay');
  }
  const loaiCua = (n) => ng.loai.find((l) => l.loai === n.loai);
  function dongNguon(n) {
    const canChrome = loaiCua(n)?.can_chrome;
    const hong = canXuLy(n);
    const chayMot = (e) => ban(e.currentTarget, null, async () => { await gui('/api/gom/chay', { nguon_id: n.id }); await hoiGom(); });
    const moChrome = (e) => ban(e.currentTarget, 'Đang mở…', async () => { const r = await gui(`/api/nguon/${n.id}/mo-chrome`); bao(r.thong_bao ?? 'Đã mở Chrome.', { lau: 15000 }); });
    const CACH = {
      bi_chan: n.loai === 'hop_thu' ? 'Bấm Sửa để dán lại mật khẩu ứng dụng.' : canChrome ? 'App tạm bỏ qua trang này. Bấm Mở Chrome, tự làm bước kiểm tra ở đó, rồi bấm Gom lại.' : 'Để một hai ngày rồi thử lại, hoặc dán tay tin từ trang này.',
      nghi_hong: 'Cũng có thể từ khoá của bạn không ra tin nào. Bấm Xem thử để coi app còn đọc được gì.',
      loi: 'Bấm Gom lại một lần. Vẫn lỗi thì bấm Sửa, xem lại phần đã điền.',
    };
    const chu = !n.lan_cuoi && !n.tin_7_ngay ? (canChrome ? 'Cần Chrome trên máy bạn' : n.bat ? 'Chưa gom lần nào' : '')
      : n.tin_hop_7_ngay ? `${n.tin_hop_7_ngay} tin hợp trong 7 ngày` : 'Chưa có tin hợp nào';
    const phu = [n.tin_7_ngay > 0 && `Đã xem ${n.tin_7_ngay} tin`, n.con_lai > 0 && `còn ${n.con_lai} tin chưa mở`, n.lan_cuoi && luc(n.lan_cuoi, kho.hom_nay)].filter(Boolean).join(', ');
    return h('li', { class: `nguon ${n.bat ? '' : 'tat'} ${hong ? 'hong' : ''}`, 'data-nguon': n.id },
      h('div', { class: 'nguon-dong' },
        h('label', { class: 'cong-tac' }, h('input', { type: 'checkbox', role: 'switch', checked: Boolean(n.bat), 'aria-label': `Tìm ở ${n.ten}`, onchange: async (e) => {
          const bat = e.target.checked;
          try {
            await sua(`/api/nguon/${n.id}`, { bat });
            n.bat = bat;
            if (!bat) moTat = true; // để thấy trang vừa tắt đã dời đi đâu
            veNguon();
            oNguon.querySelector(`[data-nguon="${n.id}"] input`)?.focus();
          } catch (loi) {
            e.target.checked = !bat;
            baoLoi(loi);
          }
        } }), h('i', { 'aria-hidden': 'true' })),
        h('div', { class: 'nguon-ten' }, h('div', { class: 'cum nguon-dau' }, h('strong', {}, n.ten), hong && nhanTron(HONG[n.trang_thai], 'chu-y')), chu && h('span', { class: n.tin_hop_7_ngay ? 'nguon-so' : 'nhat' }, chu), phu && h('span', { class: 'nho' }, phu), h('span', { class: 'nguon-chay' }, nhanTron('Đang tìm ở đây'))),
        thaXuong(h('button', { type: 'button', class: 'nut bieu', 'aria-label': `Việc khác với ${n.ten}` }, bt('ba_cham')), () => [
          ['tim', 'Xem thử, chưa lưu gì', () => hopThu(n)],
          ['lam_moi', 'Chỉ gom trang này', () => gui('/api/gom/chay', { nguon_id: n.id }).then(hoiGom).catch(baoLoi)],
          canChrome && ['mo', 'Mở trang này bằng Chrome', () => gui(`/api/nguon/${n.id}/mo-chrome`).then((r) => bao(r.thong_bao ?? 'Đã mở Chrome.', { lau: 15000 })).catch(baoLoi)],
          ['chinh', 'Sửa', () => hopNguon(n)],
          ['thung', 'Xoá trang này', async () => {
            if (await hoi(`Xoá trang ${n.ten}?`, 'Tin đã gom từ trang này vẫn còn. Muốn tạm nghỉ thì chỉ cần tắt.', 'Xoá trang này')) xoa(`/api/nguon/${n.id}`).then(taiNguon).catch(baoLoi);
          }],
        ])),
      hong && h('div', { class: 'nguon-hong' }, h('p', {}, n.ly_do && `${n.ly_do} `, CACH[n.trang_thai]), h('div', { class: 'cum' },
        n.trang_thai === 'bi_chan' && canChrome && nut('Mở Chrome', moChrome, { bieu: 'mo' }),
        n.trang_thai === 'nghi_hong' && nut('Xem thử', () => hopThu(n), { bieu: 'tim' }),
        (n.trang_thai === 'loi' || n.loai === 'hop_thu') && nut('Sửa', () => hopNguon(n), { bieu: 'chinh' }),
        nut('Gom lại', chayMot, { bieu: 'lam_moi' }))));
  }
  function hopThu(n) {
    const than = h('div', { class: 'luoi' }, tai(3));
    hop(`Xem thử ${n.ten}`, than);
    gui(`/api/nguon/${n.id}/thu`).then((r) => thay(than,
      r.loi && h('p', { role: 'alert' }, h('strong', {}, r.loi)),
      r.tin?.length ? [h('p', {}, `Đọc được ${r.tin.length} tin đầu tiên, chưa lưu gì:`), h('ul', { class: 'thu-ds' }, r.tin.map((t) => h('li', {}, h('strong', {}, t.tieu_de), h('span', { class: 'nho' }, [t.cong_ty, t.noi_lam, t.han_nop && `hạn ${hien(t.han_nop)}`].filter(Boolean).join(' · ')), t.link && h('a', { href: t.link }, 'Mở tin'))))] : !r.loi && h('p', {}, 'Trang này vào được nhưng không có tin nào khớp từ khoá.')))
      .catch((e) => thay(than, h('p', { role: 'alert' }, e.message)));
  }
  function hopNguon(n) {
    const than = h('div', { class: 'luoi' });
    let loai = n ? loaiCua(n) : null;
    let f = {};
    const chon = h('select', { class: 'nhap' }, h('option', { value: '' }, 'Chọn một nơi'), ng.loai.map((l) => h('option', { value: l.loai, selected: l.loai === n?.loai }, l.ten)));
    const oCh = h('div', { class: 'luoi' });
    function veTruong() {
      f = {};
      if (!loai) return thay(oCh);
      const ten = nhap({ value: n?.ten ?? loai.ten, maxlength: 120 });
      const nhip = h('select', { class: 'nhap' }, (NHIP.some(([v]) => v === (n?.nhip_phut ?? 360)) ? NHIP : [...NHIP, [n.nhip_phut, `${n.nhip_phut} phút`]]).map(([v, t]) => h('option', { value: v, selected: v === (n?.nhip_phut ?? 360) }, t)));
      f = { ten, nhip, truong: {} };
      thay(oCh, h('p', { class: 'nhat' }, loai.mo_ta, loai.can_chrome && ' Cần Chrome trên máy.'),
        h('div', { class: 'luoi hai' }, o('Tên hiện trong app', ten), o('Gom cách nhau', nhip)),
        (loai.truong ?? []).map((t) => {
          const v = n?.cau_hinh?.[t.khoa];
          let el;
          if (t.kieu === 'co') {
            el = h('input', { type: 'checkbox', checked: Boolean(v) });
            f.truong[t.khoa] = { t, lay: () => el.checked };
            return h('label', { class: 'tick' }, el, h('span', {}, t.ten, t.goi_y && h('span', { class: 'nho khoi' }, t.goi_y)));
          }
          if (t.kieu === 'chon') el = h('select', { class: 'nhap' }, (t.lua_chon ?? []).map((x) => h('option', { value: x.gia_tri, selected: x.gia_tri === v }, x.ten)));
          else el = nhap({ value: Array.isArray(v) ? v.join('\n') : v ?? '', 'aria-required': t.bat_buoc && 'true', ...(t.kieu === 'doan' ? { rows: 4 } : { type: t.kieu === 'mat_khau' ? 'password' : 'text', inputmode: { so: 'numeric', link: 'url' }[t.kieu] }) });
          f.truong[t.khoa] = { t, el, lay: () => { const s = el.value.trim(); return t.kieu === 'so' ? (s === '' ? null : Number(s)) : s; } };
          return o(t.bat_buoc ? t.ten : `${t.ten} (không bắt buộc)`, el, [t.goi_y, t.kieu === 'mat_khau' && `Lưu riêng trên máy này, không hiện lại, không nằm trong bản sao lưu.${kho.bi_mat?.mail_mat_khau ? ' Đã có mật khẩu, để trống thì giữ nguyên.' : ''}`].filter(Boolean).join(' ') || null);
        }));
    }
    chon.addEventListener('change', () => { loai = ng.loai.find((l) => l.loai === chon.value) ?? null; veTruong(); });
    veTruong();
    thay(than, !n && o('Tìm ở đâu', chon), oCh);
    const luu = (thuLuon) => (dong) => async (e) => {
      if (!loai) return chon.focus();
      const cau_hinh = {};
      let matKhau = null;
      for (const [k, { t, el, lay: l }] of Object.entries(f.truong)) {
        const v = l();
        const thieu = t.bat_buoc && (v === '' || v === null) && !(t.kieu === 'mat_khau' && kho.bi_mat?.mail_mat_khau);
        if (thieu) {
          el?.setAttribute('aria-invalid', 'true');
          el?.focus();
          return bao(`Chưa điền: ${t.ten}.`, { loi: true });
        }
        if (t.kieu === 'mat_khau') { matKhau = v || null; continue; }
        if (t.kieu === 'so' && Number.isNaN(v)) return el.focus();
        if (v !== '' && v !== null) cau_hinh[k] = v;
      }
      ban(e.currentTarget, 'Đang lưu…', async () => {
        const than1 = { ten: f.ten.value.trim() || loai.ten, cau_hinh, nhip_phut: Number(f.nhip.value) };
        const r = await (n ? sua(`/api/nguon/${n.id}`, than1) : gui('/api/nguon', { ...than1, loai: loai.loai }));
        // Nguồn được nhận rồi mới cất mật khẩu, để điền sai thì không có mật khẩu nào nằm lại trên máy.
        if (matKhau) kho.bi_mat = (await dat('/api/bi-mat', { ten: 'mail_mat_khau', gia_tri: matKhau })).bi_mat;
        dong();
        await taiNguon();
        const moi = ng.nguon.find((x) => x.id === (n?.id ?? r?.id ?? r?.nguon?.id));
        if (thuLuon && moi) hopThu(moi);
      });
    };
    hop(n ? `Sửa ${n.ten}` : 'Thêm trang để tìm', than, { chan: (dong) => [nut('Lưu và xem thử', luu(true)(dong), { kieu: 'chinh' }), nut('Chỉ lưu', luu(false)(dong))] });
  }

  /* ---------- Dán tin ---------- */
  function oDan() {
    const chu = nhap({ rows: 3, class: 'nhap dan-chu', placeholder: 'Dán chữ của tin vào đây, hoặc Ctrl+V một ảnh chụp màn hình', 'aria-label': 'Chữ của tin', oninput: () => hienLink() });
    const link = nhap({ inputmode: 'url', placeholder: 'https://', 'aria-label': 'Link tin' });
    const oLink = o('Link của tin, nếu có', link);
    // Ô link chỉ hiện khi đã có chữ, để lúc chưa dùng tới thì ô dán gọn.
    const hienLink = () => { oLink.hidden = !chu.value.trim() && !link.value.trim(); };
    hienLink();
    const tb = h('div', { class: 'dan-tb', 'aria-live': 'polite' });
    const chonAnh = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true, onchange: () => { if (chonAnh.files[0]) docAnh(chonAnh.files[0]); chonAnh.value = ''; } });
    let tieuDe = '';
    async function docAnh(tep) {
      if (!/^image\/(png|jpeg|webp)$/.test(tep.type)) return bao('Chỉ đọc được ảnh PNG, JPG, WebP.');
      if (tep.size > ANH_TOI_DA) return bao('Ảnh lớn hơn 5 MB. Cắt bớt rồi thử lại.');
      // Đang để "Không dùng AI" mà ảnh thì chỉ AI đọc được: phải hỏi trước khi có thứ gì rời máy.
      let dong_y = false;
      if (kho.cai_dat.ai_doc_tin === 'luat') {
        const s = await lay('/api/ai').catch(() => null);
        const ai = s?.gemini?.co ? 'Gemini' : s?.claude?.co ? 'Claude' : null;
        dong_y = Boolean(ai) && await hoi('Nhờ AI đọc chữ trong ảnh?', `Bạn đang để “Không dùng AI”, mà máy không tự đọc được chữ trong ảnh. Đồng ý thì app gửi đúng một ảnh này cho ${ai}.`, `Gửi cho ${ai}`);
        if (ai && !dong_y) return;
      }
      const url = URL.createObjectURL(tep);
      thay(tb, h('div', { class: 'anh-dang' }, h('img', { src: url, alt: 'Ảnh vừa dán' }), h('p', {}, 'Đang đọc chữ trong ảnh…')));
      try {
        const base64 = await new Promise((ra, hong) => {
          const r = new FileReader();
          r.onload = () => ra(String(r.result).split(',')[1]);
          r.onerror = () => hong(new Error('Không mở được ảnh này.'));
          r.readAsDataURL(tep);
        });
        const kq = await gui('/api/tin/anh', { base64, kieu: tep.type, ...(dong_y && { dong_y }) });
        chu.value = [chu.value.trim(), kq.chu].filter(Boolean).join('\n\n');
        hienLink();
        thay(tb, h('div', { class: 'anh-dang' }, h('img', { src: url, alt: 'Ảnh vừa dán' }), h('p', {}, h('strong', {}, 'Đọc xong. '), 'So lại hạn nộp và email với ảnh trước khi lưu.')));
        chu.focus();
      } catch (e) {
        thay(tb, h('p', { role: 'alert' }, e.message));
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    }
    const luu = nut('Lưu và so với CV', (e) => {
      if (!chu.value.trim()) return chu.focus();
      ban(e.currentTarget, 'Đang đọc tin…', async () => {
        const r = await gui('/api/tin/dan', { chu: chu.value, link: link.value.trim() || undefined, tieu_de: tieuDe || undefined });
        chu.value = '';
        link.value = '';
        tieuDe = '';
        hienLink();
        capNhatSo();
        if (r.ket === 'trung') bao('Tin này đã có sẵn, mở lại tin cũ.');
        else if (r.ket === 'an') bao('Đã lưu, nhưng bộ lọc thấy tin này không hợp. Lý do nằm ở đầu tin.');
        location.hash = `#/duyet/${r.id}${r.ket === 'an' ? '?loc=bi_an' : ''}`;
      });
    });
    const el = h('section', { class: 'tam dan', 'aria-labelledby': 'td-dan' }, h('div', {}, h('h2', { id: 'td-dan' }, 'Dán một tin'), h('p', { class: 'nhat' }, 'Thấy tin ở Facebook, Zalo hay nhóm trường thì dán vào đây.')),
      chu, oLink, tb, chonAnh,
      h('div', { class: 'cum' }, luu, nut('Chọn ảnh', () => chonAnh.click(), { bieu: 'anh' })),
      h('details', {}, h('summary', {}, 'Lưu tin nhanh từ trình duyệt'), h('div', { class: 'luoi' },
        h('p', {}, 'Kéo nút dưới đây lên thanh dấu trang của trình duyệt (Ctrl+Shift+B để hiện thanh đó). Gặp tin hay thì bấm nó, chữ của trang được điền sẵn vào ô trên để bạn xem rồi lưu.'),
        nutDauTrang(), h('p', { class: 'nho' }, 'Bôi đen phần tin trước khi bấm thì chỉ lấy phần đó.'))));
    el.addEventListener('paste', (e) => {
      const tep = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'));
      if (!tep) return;
      e.preventDefault();
      docAnh(tep);
    });
    el.addEventListener('dragover', (e) => {
      if (![...e.dataTransfer.types].includes('Files')) return;
      e.preventDefault();
      el.classList.add('tha-vao');
    });
    el.addEventListener('dragleave', (e) => { if (!el.contains(e.relatedTarget)) el.classList.remove('tha-vao'); });
    el.addEventListener('drop', (e) => {
      el.classList.remove('tha-vao');
      if (!e.dataTransfer.files.length) return;
      e.preventDefault();
      docAnh(e.dataTransfer.files[0]);
    });
    return { el, dien: (g) => {
      chu.value = g.chu;
      link.value = g.link;
      tieuDe = g.tieu_de;
      hienLink();
      thay(tb, h('p', { class: 'dai-bao' }, h('span', {}, `Lấy từ ${new URL(g.link).hostname}. Xoá phần thừa rồi bấm Lưu.`)));
      chu.focus();
      chu.setSelectionRange(0, 0);
      chu.scrollTop = 0;
      el.scrollIntoView({ block: 'start' });
    }, cho: () => thay(tb, h('p', { class: 'nhat' }, 'Đang chờ chữ từ trang kia…')), thoi: () => thay(tb, h('p', { class: 'nhat' }, 'Chưa nhận được gì. Quay lại trang đó, bôi đen tin, chép rồi dán vào đây.')) };
  }
  function nutDauTrang() {
    const a = h('a', { class: 'nut nut-keo', draggable: 'true', onclick: (e) => { e.preventDefault(); bao('Kéo nút này lên thanh dấu trang, đừng bấm ở đây.'); } }, 'Lưu tin này');
    // Link javascript: duy nhất trong app; mã do app tự sinh, không chứa dữ liệu của tin.
    a.setAttribute('href', maDauTrang(location.origin));
    return a;
  }
  let boNhan = () => {};
  /** Trang gọi nút "Lưu tin này" mở app ở #/gom?luu=1: báo sẵn sàng, nhận đúng một gói rồi thôi nghe. */
  function nhanTuTrang() {
    history.replaceState(null, '', '#/gom');
    const nguoi = window.opener;
    if (!nguoi) return dan.thoi();
    dan.cho();
    const het = setTimeout(() => { boNhan(); dan.thoi(); }, 8000);
    const nhan = (e) => {
      if (e.source !== nguoi) return;
      const g = kiemGoiLuu(e.data);
      if (!g || new URL(g.link).origin !== e.origin) return;
      boNhan();
      dan.dien(g);
    };
    boNhan = () => { clearTimeout(het); removeEventListener('message', nhan); boNhan = () => {}; try { window.opener = null; } catch {} };
    addEventListener('message', nhan);
    nguoi.postMessage('radar-san-sang', '*');
  }

  /* ---------- Bộ lọc: một thẻ tóm tắt, chỉnh trong hộp thoại ---------- */
  const thanLoc = h('div', { class: 'luoi loc-than' });
  const keDs = (ds, n) => (ds.length > n + 1 ? `${ds.slice(0, n).join(', ')} và ${ds.length - n} từ nữa` : ds.join(', '));
  function veLoc() {
    const cd = kho.cai_dat;
    const vung = Object.entries(VUNG).filter(([k]) => (cd.khu_vuc ?? []).includes(k)).map(([, ten]) => ten);
    const muc = [
      ['Có chữ', cd.tu_khoa?.length ? keDs(cd.tu_khoa, 4) : 'gì cũng được, bạn chưa đặt từ khoá'],
      ['Ở', vung.length ? vung.join(', ') : 'mọi nơi'],
      ['Loại tin', cd.chi_thuc_tap ? 'chỉ tin thực tập' : 'cả thực tập lẫn việc chính thức'],
      cd.tu_loai?.length > 0 && ['Bỏ qua', `tin có chữ ${keDs(cd.tu_loai, 3)}`],
    ];
    thay(oTuKhoa, h('div', { class: 'tam-dau' }, h('h2', { id: 'td-loc' }, 'App đang tìm tin'), nut('Chỉnh', moLoc, { bieu: 'chinh', 'aria-label': 'Chỉnh từ khoá và khu vực' })),
      h('dl', { class: 'loc-tom' }, muc.filter(Boolean).map(([t, v]) => h('div', {}, h('dt', {}, t), h('dd', {}, v)))));
  }
  function moLoc() {
    veThanLoc();
    hop('Chỉnh từ khoá và khu vực', thanLoc, { rong: true, chan: (dong) => [nut('Xong', dong, { kieu: 'chinh' }), h('span', { class: 'nho loc-ghi' }, 'Đổi tới đâu app lưu tới đó, áp dụng cho tin bạn chưa xem và các lần gom sau.')] });
  }
  function veThanLoc() {
    const cd = kho.cai_dat;
    /** toi: chỗ trả tiêu điểm về sau khi vẽ lại, để người dùng bàn phím không bị rớt ra ngoài. */
    const luu = async (doi, toi) => {
      try {
        await datCaiDat(doi);
        // Bộ lọc áp ngay cho tin chưa xem, nên danh sách ẩn và số trên tab đổi theo.
        taiAn();
        capNhatSo();
      } catch (e) {
        baoLoi(e);
      }
      veLoc();
      veThanLoc();
      thanLoc.querySelector(toi)?.focus();
    };
    const the = (khoa, ten, goiY) => {
      const ds = cd[khoa] ?? [];
      const toi = `[data-the="${khoa}"] input`;
      const i = nhap({ placeholder: goiY, 'aria-label': `Thêm: ${ten}` });
      const them1 = async () => {
        const moi = i.value.split(',').map((s) => s.trim()).filter((s) => s && !ds.some((x) => x.toLowerCase() === s.toLowerCase()));
        if (moi.length) await luu({ [khoa]: [...ds, ...moi] }, toi);
        else i.focus();
      };
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter') them1(); });
      return h('div', { class: 'the', 'data-the': khoa }, h('h3', {}, ten), h('div', { class: 'the-them' }, i, nut('Thêm', them1)),
        ds.length > 0 && h('ul', {}, ds.map((t) => h('li', {}, t, h('button', { type: 'button', 'aria-label': `Bỏ ${t}`, onclick: () => luu({ [khoa]: ds.filter((x) => x !== t) }, toi) }, bt('dong'))))));
    };
    thay(thanLoc,
      the('tu_khoa', 'Lấy tin có một trong các chữ này', 'ví dụ: điều phối, vận tải'),
      h('fieldset', { class: 'the' }, h('legend', {}, h('h3', {}, 'Làm ở')), h('div', { class: 'cum thua' }, Object.entries(VUNG).filter(([k]) => k !== 'khac').map(([k, ten]) => h('label', { class: 'tick' }, h('input', { type: 'checkbox', 'data-vung': k, checked: (cd.khu_vuc ?? []).includes(k), onchange: (e) => luu({ khu_vuc: e.target.checked ? [...cd.khu_vuc, k] : cd.khu_vuc.filter((x) => x !== k) }, `[data-vung="${k}"]`) }), h('span', {}, ten))))),
      h('label', { class: 'tick' }, h('input', { type: 'checkbox', 'data-tt': '', checked: cd.chi_thuc_tap, onchange: (e) => luu({ chi_thuc_tap: e.target.checked }, '[data-tt]') }), h('span', {}, 'Chỉ lấy tin thực tập')),
      the('tu_loai', 'Bỏ qua tin có chữ này', 'ví dụ: bán hàng qua điện thoại'));
  }

  /* ---------- Tin bị ẩn ---------- */
  async function taiAn(noi = false) {
    try {
      const trang = noi ? an.trang + 1 : 1;
      const r = await lay(`/api/tin${hoiChuoi({ loc: 'bi_an', sap: 'moi', trang })}`, signal);
      an = { ds: [...(noi ? an.ds : []), ...r.tin], tong: r.tong, trang };
      veAn();
    } catch (e) {
      if (e.name === 'AbortError') return;
      oAn.hidden = false;
      thay(oAn, h('h2', {}, 'Tin bị ẩn'), h('p', { class: 'nhat' }, e.message));
    }
  }
  const soHien = { n: 6 };
  let moAn = false;
  function veAn() {
    oAn.hidden = !an.tong;
    if (!an.tong) return thay(oAn);
    const ds = an.ds.slice(0, soHien.n);
    // Đếm lý do chỉ đúng khi đã cầm đủ mọi tin; chưa đủ thì kể tên lý do thôi.
    const theoLy = Object.entries(Object.groupBy(an.ds, (t) => (t.ly_do_an ?? 'Không rõ lý do').split(/[:(]/)[0].trim())).sort((a, b) => b[1].length - a[1].length);
    const du = an.ds.length >= an.tong;
    const ly = theoLy.map(([l, x]) => { const chu = l[0].toLowerCase() + l.slice(1); return du ? `${x.length} tin ${chu}` : chu; }).join(', ');
    thay(oAn, h('details', { open: moAn, ontoggle: (e) => { moAn = e.target.open; } }, h('summary', {}, `App đã ẩn ${an.tong} tin không hợp`), h('p', { class: 'nhat' }, 'Ẩn nhầm tin nào thì bấm Hiện lại, tin đó sẽ sang phần Duyệt.'),
      h('ul', { class: 'an-ds' }, ds.map((t) => h('li', {}, h('div', {}, h('a', { href: `#/duyet/${t.id}?loc=bi_an` }, t.tieu_de || 'Tin không có tiêu đề'), h('span', { class: 'nho' }, t.cong_ty)), h('span', { class: 'an-ly nho' }, t.ly_do_an), nut('Hiện lại', (e) => ban(e.currentTarget, null, async () => {
        await sua(`/api/tin/${t.id}`, { an: false });
        an.ds = an.ds.filter((x) => x.id !== t.id);
        an.tong--;
        veAn();
        capNhatSo();
        bao('Đã đưa sang phần Duyệt.', { nut: [['Mở tin', () => (location.hash = `#/duyet/${t.id}`)]] });
      }), { 'aria-label': `Hiện lại ${t.tieu_de || 'tin không có tiêu đề'}` })))),
      ds.length < an.tong && chuNut(`Xem thêm (còn ${an.tong - ds.length})`, async () => {
        soHien.n += 24;
        if (an.ds.length < Math.min(soHien.n, an.tong)) await taiAn(true);
        else veAn();
      })), h('p', { class: 'nho an-tom' }, `Vì sao: ${ly}.`));
  }

  const boNghe = ngheGom(veChay);
  veChay(gom, false);
  taiNguon();
  taiAn();
  veLoc();
  hoiGom();
  if (duong.hoi.luu !== undefined) nhanTuTrang();
  return { capNhat: (d) => { if (d.hoi.luu !== undefined) nhanTuTrang(); }, dong: () => { boNghe(); boNhan(); } };
}
