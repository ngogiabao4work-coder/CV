import { h, thay, bt } from '../dom.js';
import { lay, gui, sua, xoa, dat, kho, datCaiDat, hoiChuoi } from '../goi.js';
import { hien, luc } from '../ngay.js';
import { kiemGoiLuu, maDauTrang } from '../chu.js';
import { VUNG, nut, chuNut, thaXuong, bao, ban, baoLoi, tai, trong, loiKhung, hop, hoi, o, nhap, gom, hoiGom, ngheGom, capNhatSo } from '../khung.js';

const TT = { ok: 'Chạy tốt', loi: 'Lần trước lỗi', bi_chan: 'Bị chặn, đã dừng', nghi_hong: 'Nghi hỏng', chua_chay: 'Chưa chạy' };
const NHIP = [[180, '3 giờ'], [360, '6 giờ'], [720, '12 giờ'], [1440, 'mỗi ngày'], [4320, '3 ngày']];
const ANH_TOI_DA = 5 * 1024 * 1024;

export function mo({ vo, duong, signal }) {
  let ng = null;
  let an = { ds: [], tong: 0, trang: 1 };
  const oTrangThai = h('div', { class: 'gom-tt', 'aria-live': 'polite' });
  const oNutGom = h('div', { class: 'cum' });
  const oNguon = h('section', { class: 'gom-nguon', 'aria-labelledby': 'td-nguon' });
  const oTuKhoa = h('section', { class: 'gom-loc' });
  const oAn = h('section', { class: 'gom-an' });
  const oLuot = h('section', { class: 'gom-luot' });
  const dan = oDan();
  thay(vo, h('div', { class: 'trang' },
    h('div', { class: 'dau-trang' }, h('div', {}, h('h1', {}, 'Gom tin'), oTrangThai), oNutGom),
    h('div', { class: 'hai-ben' }, h('div', { class: 'ben-chinh' }, oNguon, oAn, oLuot), h('div', { class: 'ben-phu' }, dan.el, oTuKhoa))));

  /* ---------- Trạng thái chạy ---------- */
  function veChay(g, vuaXong) {
    const m = g.moi;
    if (g.loi && !m) thay(oTrangThai, h('p', { class: 'nhat' }, g.loi.message));
    else if (m?.dang_chay) {
      const d = m.dang ?? {};
      thay(oTrangThai, h('p', {}, h('i', { class: 'cham chay' }), ' ', h('strong', {}, d.nguon ?? 'Đang chuẩn bị'), d.buoc && `: ${d.buoc}`, '. Thấy ', h('b', { class: 'so' }, String(d.thay ?? 0)), ' tin, ', h('b', { class: 'so' }, String(d.moi ?? 0)), ' tin mới.'));
    } else {
      const cuoi = m?.luot?.[0]?.ket_thuc;
      thay(oTrangThai, h('p', { class: 'nhat' }, [cuoi ? `Gom lần cuối ${luc(cuoi, kho.hom_nay)}.` : 'Chưa gom lần nào.', m?.hen_ke ? `Lần tới ${luc(m.hen_ke, kho.hom_nay)}.` : 'Đang để gom tay.'].join(' ')));
    }
    const chay = Boolean(m?.dang_chay);
    if (oNutGom.dataset.chay !== String(chay)) {
      oNutGom.dataset.chay = String(chay);
      thay(oNutGom, chay
        ? nut('Dừng', (e) => ban(e.currentTarget, 'Đang dừng…', async () => { await gui('/api/gom/dung'); await hoiGom(); }), { kieu: 'to' })
        : nut('Gom ngay', (e) => ban(e.currentTarget, 'Đang mở…', async () => { await gui('/api/gom/chay'); await hoiGom(); }), { kieu: 'chinh to' }));
    }
    veLuot(m);
    if (vuaXong) {
      taiNguon();
      taiAn();
      // Bấm Thử cũng làm trạng thái "đang chạy" bật lên rồi tắt, nhưng không sinh lượt gom nào.
      const lan = (m?.luot ?? []).filter((l) => l.ket_thuc > (mocNghi ?? mocMo));
      const moi = lan.reduce((s, l) => s + (l.moi ?? 0), 0);
      const cau = !mocNghi ? 'Gom xong.' : moi ? `Gom xong, có ${moi} tin mới.` : 'Gom xong, chưa có tin nào mới.';
      if (lan.length) bao(cau, { nut: moi || !mocNghi ? [['Sang Duyệt', () => (location.hash = '#/duyet')]] : [], lau: 10000 });
    }
    if (m && !m.dang_chay) mocNghi = new Date().toISOString();
  }
  const mocMo = new Date().toISOString();
  let mocNghi = null; // lần gần nhất thấy app không gom gì; null là vào màn khi đang gom dở
  let chuKyLuot = '';
  function veLuot(m) {
    const ds = m?.luot ?? [];
    const ky = JSON.stringify(ds);
    if (ky === chuKyLuot) return;
    chuKyLuot = ky;
    const ten = (l) => l.nguon_ten ?? l.nguon ?? ng?.nguon.find((n) => n.id === l.nguon_id)?.ten ?? 'Nguồn đã xoá';
    thay(oLuot, ds.length > 0 && h('details', {}, h('summary', {}, 'Các lượt gom gần đây'), h('div', { class: 'cuon-ngang', tabindex: '0', role: 'region', 'aria-label': 'Các lượt gom' }, h('table', {}, h('thead', {}, h('tr', {}, ['Lúc', 'Nguồn', 'Thấy', 'Mới', 'Trùng', 'Ẩn', 'Lỗi'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, ds.map((l) => h('tr', {}, h('td', { class: 'so' }, luc(l.bat_dau, kho.hom_nay)), h('td', {}, ten(l)), [l.thay, l.moi, l.trung, l.an].map((n) => h('td', { class: 'so' }, String(n ?? 0))), h('td', {}, l.loi ?? ''))))))));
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
  function veNguon() {
    const THU = { bi_chan: 0, nghi_hong: 1, loi: 2 };
    const ds = [...ng.nguon].sort((a, b) => (b.bat - a.bat) || (THU[a.trang_thai] ?? 3) - (THU[b.trang_thai] ?? 3));
    thay(oNguon, h('div', { class: 'td-hang' }, h('h2', { id: 'td-nguon' }, 'Nguồn'), nut('Thêm nguồn', () => hopNguon(null), { bieu: 'them' })),
      ds.length ? h('ul', { class: 'nguon-ds' }, ds.map(dongNguon)) : trong('Chưa có nguồn nào', 'Thêm một trang việc làm để app tự gom, hoặc dán tin ở ô bên cạnh.', nut('Thêm nguồn', () => hopNguon(null), { kieu: 'chinh' })));
  }
  const loaiCua = (n) => ng.loai.find((l) => l.loai === n.loai);
  function dongNguon(n) {
    const canChrome = loaiCua(n)?.can_chrome;
    const hong = Boolean(n.bat) && ['bi_chan', 'nghi_hong', 'loi'].includes(n.trang_thai);
    const chayMot = (e) => ban(e.currentTarget, null, async () => { await gui('/api/gom/chay', { nguon_id: n.id }); await hoiGom(); });
    const moChrome = (e) => ban(e.currentTarget, 'Đang mở…', async () => { const r = await gui(`/api/nguon/${n.id}/mo-chrome`); bao(r.thong_bao ?? 'Đã mở Chrome.', { lau: 15000 }); });
    const CACH = {
      bi_chan: n.loai === 'hop_thu' ? 'Bấm Sửa để dán lại mật khẩu ứng dụng.' : canChrome ? 'App không tự vượt giúp.' : 'Để một hai ngày rồi thử lại, hoặc dán tay tin từ trang này.',
      nghi_hong: 'Trang có thể vừa đổi giao diện, hoặc từ khoá không ra tin nào. Bấm Thử để xem app đọc được gì.',
      loi: 'Thử lại một lần. Vẫn lỗi thì bấm Sửa, xem lại phần đã điền.',
    };
    return h('li', { class: `nguon ${n.bat ? n.trang_thai : 'tat'}` },
      h('div', { class: 'nguon-dong' },
        h('label', { class: 'cong-tac' }, h('input', { type: 'checkbox', role: 'switch', checked: Boolean(n.bat), 'aria-label': `Gom từ ${n.ten}`, onchange: async (e) => {
          const bat = e.target.checked;
          try {
            await sua(`/api/nguon/${n.id}`, { bat });
            n.bat = bat ? 1 : 0;
            veNguon();
          } catch (loi) {
            e.target.checked = !bat;
            baoLoi(loi);
          }
        } }), h('i', { 'aria-hidden': 'true' })),
        h('div', { class: 'nguon-ten' }, h('strong', {}, n.ten), h('span', { class: 'nho' }, n.bat ? TT[n.trang_thai] ?? n.trang_thai : 'Đang tắt', n.lan_cuoi && `, ${luc(n.lan_cuoi, kho.hom_nay)}`)),
        h('div', { class: 'nguon-so' }, h('b', { class: 'so' }, String(n.tin_hop_7_ngay ?? 0)), h('span', { class: 'nho' }, ` hợp / ${n.tin_7_ngay ?? 0} tin trong 7 ngày`)),
        thaXuong(h('button', { type: 'button', class: 'nut bieu', 'aria-label': `Việc khác với ${n.ten}` }, bt('ba_cham')), () => [
          ['tim', 'Thử, không lưu', () => hopThu(n)],
          ['gui', 'Gom nguồn này', () => gui('/api/gom/chay', { nguon_id: n.id }).then(hoiGom).catch(baoLoi)],
          canChrome && ['mo', 'Mở Chrome', () => gui(`/api/nguon/${n.id}/mo-chrome`).then((r) => bao(r.thong_bao ?? 'Đã mở Chrome.', { lau: 15000 })).catch(baoLoi)],
          ['chinh', 'Sửa', () => hopNguon(n)],
          ['dong', 'Xoá nguồn', async () => {
            if (await hoi(`Xoá nguồn ${n.ten}?`, 'Tin đã gom từ nguồn này vẫn còn. Muốn tạm nghỉ thì chỉ cần tắt.', 'Xoá nguồn')) xoa(`/api/nguon/${n.id}`).then(taiNguon).catch(baoLoi);
          }],
        ])),
      hong && h('div', { class: 'nguon-hong' }, h('p', {}, n.ly_do && h('strong', {}, n.ly_do), ' ', CACH[n.trang_thai]), h('div', { class: 'cum' },
        n.trang_thai === 'bi_chan' && canChrome && nut('Mở Chrome', moChrome, { bieu: 'mo' }),
        n.trang_thai === 'nghi_hong' && nut('Thử', () => hopThu(n), { bieu: 'tim' }),
        (n.trang_thai === 'loi' || n.loai === 'hop_thu') && nut('Sửa', () => hopNguon(n), { bieu: 'chinh' }),
        nut('Gom lại nguồn này', chayMot))));
  }
  function hopThu(n) {
    const than = h('div', { class: 'luoi' }, tai(3));
    hop(`Thử ${n.ten}`, than);
    gui(`/api/nguon/${n.id}/thu`).then((r) => thay(than,
      r.loi && h('p', { role: 'alert' }, h('strong', {}, r.loi)),
      r.tin?.length ? [h('p', {}, `Đọc được ${r.tin.length} tin đầu tiên, chưa lưu gì:`), h('ul', { class: 'thu-ds' }, r.tin.map((t) => h('li', {}, h('strong', {}, t.tieu_de), h('span', { class: 'nho' }, [t.cong_ty, t.noi_lam, t.han_nop && `hạn ${hien(t.han_nop)}`].filter(Boolean).join(' · ')), t.link && h('a', { href: t.link }, 'Mở tin'))))] : !r.loi && h('p', {}, 'Nguồn trả lời bình thường nhưng không có tin nào khớp từ khoá.')))
      .catch((e) => thay(than, h('p', { role: 'alert' }, e.message)));
  }
  function hopNguon(n) {
    const than = h('div', { class: 'luoi' });
    let loai = n ? loaiCua(n) : null;
    let f = {};
    const chon = h('select', { class: 'nhap' }, h('option', { value: '' }, 'Chọn một loại'), ng.loai.map((l) => h('option', { value: l.loai, selected: l.loai === n?.loai }, l.ten)));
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
    thay(than, !n && o('Loại nguồn', chon), oCh);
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
    hop(n ? `Sửa ${n.ten}` : 'Thêm nguồn', than, { chan: (dong) => [nut('Lưu và thử', luu(true)(dong), { kieu: 'chinh' }), nut('Chỉ lưu', luu(false)(dong))] });
  }

  /* ---------- Dán tin ---------- */
  function oDan() {
    const chu = nhap({ rows: 9, placeholder: 'Dán chữ của tin, hoặc Ctrl+V một ảnh chụp màn hình', 'aria-label': 'Chữ của tin' });
    const link = nhap({ inputmode: 'url', placeholder: 'https://', 'aria-label': 'Link tin' });
    const tb = h('div', { 'aria-live': 'polite' });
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
        capNhatSo();
        if (r.ket === 'trung') bao('Tin này đã có sẵn, mở lại tin cũ.');
        else if (r.ket === 'an') bao('Đã lưu, nhưng bộ lọc thấy tin này không hợp. Lý do nằm ở đầu tin.');
        location.hash = `#/duyet/${r.id}${r.ket === 'an' ? '?loc=bi_an' : ''}`;
      });
    }, { kieu: 'chinh' });
    const el = h('section', { class: 'dan', 'aria-labelledby': 'td-dan' }, h('h2', { id: 'td-dan' }, 'Dán một tin'),
      chu, o('Link, nếu có', link), tb, chonAnh,
      h('div', { class: 'cum' }, luu, nut('Chọn ảnh', () => chonAnh.click(), { bieu: 'anh' })),
      h('details', { class: 'dau-trang-lnk' }, h('summary', {}, 'Lưu tin ngay từ trang đang đọc'), h('div', { class: 'luoi' },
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

  /* ---------- Từ khoá và vùng ---------- */
  function veTuKhoa() {
    const cd = kho.cai_dat;
    const luu = async (doi) => {
      try {
        await datCaiDat(doi);
        // Bộ lọc áp ngay cho tin chưa xem, nên danh sách ẩn và số trên tab đổi theo.
        taiAn();
        capNhatSo();
      } catch (e) {
        baoLoi(e);
      }
      veTuKhoa();
    };
    const the = (khoa, ten, goiY) => {
      const ds = cd[khoa] ?? [];
      const i = nhap({ placeholder: goiY, 'aria-label': `Thêm: ${ten}` });
      const them1 = async () => {
        const moi = i.value.split(',').map((s) => s.trim()).filter((s) => s && !ds.some((x) => x.toLowerCase() === s.toLowerCase()));
        if (!moi.length) return;
        await luu({ [khoa]: [...ds, ...moi] });
        oTuKhoa.querySelector(`[data-the="${khoa}"] input`)?.focus();
      };
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter') them1(); });
      return h('div', { class: 'the', 'data-the': khoa }, h('h3', {}, ten), h('ul', {}, ds.map((t) => h('li', {}, t, h('button', { type: 'button', 'aria-label': `Bỏ ${t}`, onclick: () => luu({ [khoa]: ds.filter((x) => x !== t) }) }, bt('dong'))))), h('div', { class: 'the-them' }, i, nut('Thêm', them1)));
    };
    thay(oTuKhoa, h('h2', {}, 'Lọc theo'),
      the('tu_khoa', 'Có một trong các chữ', 'thêm từ khoá'),
      the('tu_loai', 'Ẩn tin có chữ', 'thêm chữ muốn ẩn'),
      h('fieldset', { class: 'the' }, h('legend', {}, h('h3', {}, 'Vùng')), h('div', { class: 'cum thua' }, Object.entries(VUNG).filter(([k]) => k !== 'khac').map(([k, ten]) => h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: (cd.khu_vuc ?? []).includes(k), onchange: (e) => luu({ khu_vuc: e.target.checked ? [...cd.khu_vuc, k] : cd.khu_vuc.filter((x) => x !== k) }) }), h('span', {}, ten))))),
      h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: cd.chi_thuc_tap, onchange: (e) => luu({ chi_thuc_tap: e.target.checked }) }), h('span', {}, 'Chỉ lấy tin thực tập')),
      h('p', { class: 'nho' }, 'Áp dụng ngay cho tin bạn chưa xem, và cho các lần gom sau.'));
  }

  /* ---------- Tin bị ẩn ---------- */
  async function taiAn(noi = false) {
    try {
      const trang = noi ? an.trang + 1 : 1;
      const r = await lay(`/api/tin${hoiChuoi({ loc: 'bi_an', sap: 'moi', trang })}`, signal);
      an = { ds: [...(noi ? an.ds : []), ...r.tin], tong: r.tong, trang };
      veAn();
    } catch (e) {
      if (e.name !== 'AbortError') thay(oAn, h('h2', {}, 'Tin bị ẩn'), h('p', { class: 'nhat' }, e.message));
    }
  }
  const soHien = { n: 6 };
  function veAn() {
    if (!an.tong) return thay(oAn, h('h2', {}, 'Tin bị ẩn'), h('p', { class: 'nhat trong-nho' }, 'Bộ lọc chưa ẩn tin nào.'));
    const ds = an.ds.slice(0, soHien.n);
    thay(oAn, h('h2', {}, 'Tin bị ẩn ', h('span', { class: 'so nhat' }, String(an.tong))), h('p', { class: 'nhat' }, 'App giấu những tin này. Thấy giấu nhầm thì cứu lại.'),
      h('ul', { class: 'an-ds' }, ds.map((t) => h('li', {}, h('div', {}, h('a', { href: `#/duyet/${t.id}?loc=bi_an` }, t.tieu_de || 'Tin không có tiêu đề'), h('span', { class: 'nho' }, t.cong_ty)), h('span', { class: 'an-ly' }, t.ly_do_an), nut('Cứu lại', (e) => ban(e.currentTarget, null, async () => {
        await sua(`/api/tin/${t.id}`, { an: false });
        an.ds = an.ds.filter((x) => x.id !== t.id);
        an.tong--;
        veAn();
        capNhatSo();
        bao('Đã đưa vào Cần xem.', { nut: [['Mở tin', () => (location.hash = `#/duyet/${t.id}`)]] });
      }), { kieu: 'nhe' })))),
      ds.length < an.tong && chuNut(`Xem thêm (còn ${an.tong - ds.length})`, async () => {
        soHien.n += 24;
        if (an.ds.length < Math.min(soHien.n, an.tong)) await taiAn(true);
        else veAn();
      }));
  }

  const boNghe = ngheGom(veChay);
  veChay(gom, false);
  taiNguon();
  taiAn();
  veTuKhoa();
  hoiGom();
  if (duong.hoi.luu !== undefined) nhanTuTrang();
  return { capNhat: (d) => { if (d.hoi.luu !== undefined) nhanTuTrang(); }, dong: () => { boNghe(); boNhan(); } };
}
