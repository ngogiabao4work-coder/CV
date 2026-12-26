import { h, thay, bt } from '../dom.js';
import { lay, gui, sua, dat, xoa, kho } from '../goi.js';
import { hien } from '../ngay.js';
import { boDau } from '../chu.js';
import { VUNG, nut, chuNut, nhanTron, bao, ban, baoLoi, tai, loiKhung, hop, hoi, o, oDai, oNgay, nhap, chonMot } from '../khung.js';

const KIEU = [['tu_lam', 'Tự làm'], ['nhom', 'Làm nhóm'], ['ai_ho_tro', 'Có AI hỗ trợ']];
const TEN_KIEU = Object.fromEntries(KIEU);
const NHOM = { cung: 'Chuyên môn', cong_cu: 'Công cụ', ngoai_ngu: 'Ngoại ngữ', mem: 'Kỹ năng mềm', dieu_kien: 'Khác' };
// Bốn mức kỹ năng, dùng cùng một cách gọi ở mọi chỗ trong màn này.
const MUC = { co: ['Có rồi', 'tot'], moi_hoc: ['Mới học', ''], chua_tung: ['Còn thiếu', 'chu-y'], chua_hoi: ['Chưa trả lời', 'im'] };
const TRA_LOI = [['co', 'Có rồi'], ['moi_hoc', 'Mới học'], ['chua_tung', 'Chưa có']];
const SO_CAN = 8;
const SO_VIEC = 6;
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function mo({ vo, duong, signal }) {
  let d = null;
  let chonKn = null; // kỹ năng đang mở ra xem
  let hetCan = false;
  let hetViec = false;
  let suaLich = false;
  let lichTruoc = false; // bấm "Khai ngay" ở trang đầu: lịch đứng trên, dán CV để sau
  const oNut = h('div', { class: 'cum' });
  const oDk = h('section', { class: 'tam', 'aria-labelledby': 'td-dk' });
  const oThan = h('div', { class: 'cv-than' });
  const aiDoc = Boolean(kho.cai_dat.ai_doc_cv);
  const oChuDau = h('p', { class: 'nhat' }, aiDoc ? 'Bạn đang cho AI đọc kỹ năng và việc đã làm, sau khi bỏ tên, số điện thoại, email.' : 'Mọi thứ ở phần này nằm trên máy bạn, không gửi đi đâu.');
  thay(vo, h('div', { class: 'trang' },
    h('div', { class: 'dau-trang' }, h('div', {}, h('h1', {}, 'CV của bạn'), oChuDau), oNut),
    oThan));
  const viecCo = () => (d.viec ?? []).filter((v) => v.trang_thai !== 'sai');
  const veHet = () => { veDk(); veThan(); };
  let giuMau = false; // đang gõ dở lịch thì tải lại dữ liệu không được xoá mất chữ

  async function taiCv() {
    if (!d) thay(oThan, tai(5));
    try {
      d = await lay('/api/cv', signal);
      if (!giuMau || !oDk.querySelector('.dk-mau')) veDk();
      veThan();
    } catch (e) {
      if (e.name === 'AbortError') return;
      thay(oNut);
      thay(oThan, loiKhung(e, taiCv));
    }
  }

  /* ---------- Lịch của bạn ---------- */
  function veDk() {
    const k = d.dieu_kien ?? {};
    const trongHet = !k.bat_dau_tu && !k.ngay_tuan && !k.so_thang && !k.khu_vuc?.length;
    if (!trongHet && !suaLich) {
      const muc = [
        ['Bắt đầu từ', k.bat_dau_tu && hien(k.bat_dau_tu)],
        ['Mỗi tuần', k.ngay_tuan ? `${k.ngay_tuan} ngày${k.toan_thoi_gian === true ? ', cả ngày' : k.toan_thoi_gian === false ? ', nửa ngày' : ''}` : k.toan_thoi_gian === true ? 'làm cả ngày' : k.toan_thoi_gian === false ? 'làm nửa ngày' : null],
        ['Trong', k.so_thang && `${k.so_thang} tháng`],
        ['Ở', k.khu_vuc?.length && k.khu_vuc.map((v) => VUNG[v] ?? v).join(', ')],
        ['Còn là sinh viên tới', k.con_sv_toi && hien(k.con_sv_toi)],
      ];
      return thay(oDk, h('div', { class: 'lich' }, h('h2', { id: 'td-dk' }, 'Lịch của bạn'), h('dl', {}, muc.map(([t, v]) => h('div', {}, h('dt', {}, t), h('dd', { class: !v && 'nhat' }, v || 'chưa điền')))), nut('Sửa', () => { suaLich = true; veHet(); oDk.querySelector('input')?.focus(); }, { bieu: 'chinh', 'aria-label': 'Sửa lịch của bạn' })));
    }
    const bd = oNgay({ gia: k.bat_dau_tu, huong: 'toi', nhan: 'Đi làm được từ ngày' });
    const sv = oNgay({ gia: k.con_sv_toi, huong: 'toi', nhan: 'Còn là sinh viên tới' });
    const nt = chonMot('Số ngày mỗi tuần', [1, 2, 3, 4, 5, 6].map((n) => [n, String(n)]), k.ngay_tuan);
    const tg = chonMot('Làm cả ngày được không', [[true, 'Cả ngày'], [false, 'Chỉ nửa ngày']], k.toan_thoi_gian);
    const th = nhap({ value: k.so_thang ?? '', inputmode: 'numeric', class: 'nhap ngan', 'aria-label': 'Số tháng' });
    const kv = Object.entries(VUNG).filter(([v]) => v !== 'khac').map(([v, ten]) => [v, h('input', { type: 'checkbox', checked: (k.khu_vuc ?? []).includes(v) }), ten]);
    giuMau = true;
    thay(oDk, h('div', { class: 'dk-mau' },
      h('div', {}, h('h2', { id: 'td-dk' }, trongHet ? 'Bạn đi làm được khi nào, ở đâu?' : 'Lịch của bạn'), h('p', { class: 'nhat' }, 'Có lịch thì app báo được tin nào vướng ngày, vướng chỗ. Chưa chắc câu nào thì để trống.')),
      h('div', { class: 'luoi hai' },
        oDai('Đi làm được từ ngày', bd.el), oDai('Mỗi tuần mấy ngày', nt.el), oDai('Một ngày', tg.el),
        oDai('Làm được mấy tháng', th), oDai('Còn là sinh viên tới', sv.el, 'Ngày dự kiến tốt nghiệp')),
      oDai('Làm được ở', h('div', { class: 'cum thua' }, kv.map(([, i, ten]) => h('label', { class: 'tick' }, i, h('span', {}, ten))))),
      h('div', { class: 'cum' }, nut('Lưu', (e) => {
        if (!bd.hopLe()) return bd.chu.focus();
        if (!sv.hopLe()) return sv.chu.focus();
        const soThang = th.value.trim() ? Number(th.value) : null;
        if (soThang !== null && !(soThang > 0 && soThang <= 24)) { th.setAttribute('aria-invalid', 'true'); return th.focus(); }
        ban(e.currentTarget, 'Đang lưu…', async () => {
          await dat('/api/cv/dieu-kien', { bat_dau_tu: bd.lay(), ngay_tuan: nt.lay(), so_thang: soThang, khu_vuc: kv.filter(([, i]) => i.checked).map(([v]) => v), con_sv_toi: sv.lay(), toan_thoi_gian: tg.lay() });
          suaLich = false;
          lichTruoc = false;
          giuMau = false;
          await taiCv();
          bao('Đã lưu. Các tin được so lại theo lịch này.');
        });
      }, { kieu: 'luu-lich' }), !trongHet && nut('Thôi', () => { suaLich = false; veHet(); }))));
  }

  /* ---------- Phần thân ---------- */
  function veThan() {
    const viec = viecCo();
    const can = d.can ?? [];
    // Cả màn chỉ có một nút xanh đậm: đang khai lịch thì đó là nút Lưu.
    oDk.querySelector('.luu-lich')?.classList.toggle('chinh', viec.length > 0 || lichTruoc);
    thay(oNut, viec.length > 0 && [nut('Dán CV khác', () => hopNhap(), { bieu: 'tep' }), nut('Thêm việc đã làm', () => hopViec(null), { bieu: 'them', kieu: oDk.querySelector('.lich') ? 'chinh' : '' })]);
    oChuDau.hidden = !viec.length && !aiDoc; // lúc trống thì thẻ Dán CV đã nói rồi
    // Chưa có việc nào thì dán CV là bước đầu tiên; có rồi thì lịch đứng trên cùng.
    thay(oThan,
      !viec.length && !lichTruoc && oBuocDau(),
      oDk,
      !viec.length && lichTruoc && oBuocDau(),
      can.length > 0 && veHoi(can),
      (can.length > 0 || viec.length > 0) && h('div', { class: 'cv-doi' }, veCan(can), veThieu(can)),
      viec.length > 0 && veViec(viec));
  }
  const oBuocDau = () => h('section', { class: 'tam cv-dau', 'aria-labelledby': 'td-dau' },
    h('div', { class: 'cv-dau-chu' }, h('h2', { id: 'td-dau' }, lichTruoc ? 'Sau đó dán CV' : 'Bắt đầu bằng cách dán CV'), h('p', {}, 'App đọc CV rồi tách thành từng việc bạn đã làm, bạn chọn đúng hay sai. Sau đó app biết tin nào hợp và bạn còn thiếu gì.'), !aiDoc && h('p', { class: 'nhat' }, 'CV nằm trên máy bạn, app không gửi nó đi đâu.')),
    h('div', { class: 'cum' }, nut('Dán CV', () => hopNhap(), { kieu: lichTruoc ? '' : 'chinh to', bieu: 'tep' }), nut('Tự ghi từng việc', () => hopViec(null), { kieu: 'nhe' })));

  async function datMuc(c, muc) {
    try {
      await dat(`/api/cv/ky-nang/${encodeURIComponent(c.id)}`, { muc });
      await taiCv();
      return true;
    } catch (e) {
      baoLoi(e);
      return false;
    }
  }
  /** Nhiều tin đòi mà app chưa hỏi: phải hỏi ra, không được coi là "không thiếu". */
  const conHoi = (can) => can.filter((c) => !c.muc && c.bat_buoc > 0 && c.so_tin >= 2);
  function veHoi(can) {
    const het = conHoi(can);
    if (!het.length) return null;
    const traLoi = (c, muc, chu) => async (e) => {
      const nutBam = e.currentTarget;
      nutBam.closest('.hoi-nut').querySelectorAll('button').forEach((b) => { b.disabled = true; });
      if (!(await datMuc(c, muc))) return veThan();
      (oThan.querySelector('.hoi-nut button') ?? oThan.querySelector('#td-can'))?.focus();
      bao(`Đã ghi ${c.ten}: ${chu.toLowerCase()}.`, { nut: [['Hoàn tác', () => datMuc(c, null)]] });
    };
    return h('section', { class: 'tam cv-hoi', 'aria-labelledby': 'td-hoi' },
      h('div', {}, h('h2', { id: 'td-hoi' }, 'Bạn có những thứ này chưa?'), h('p', { class: 'nhat' }, `Còn ${het.length} câu, trả lời xong thì kết quả bên dưới mới đúng. Chỉ chọn “Có rồi” khi bạn đã dùng thật và kể lại được lúc phỏng vấn.`)),
      h('ul', { class: 'hoi-ds' }, het.slice(0, 3).map((c) => h('li', {}, h('h3', {}, c.ten), h('p', { class: 'nho' }, `${c.so_tin} tin cần`),
        h('div', { class: 'hoi-nut', role: 'group', 'aria-label': `Bạn có ${c.ten} chưa?` }, TRA_LOI.map(([m, chu]) => nut(chu, traLoi(c, m, chu))))))));
  }

  /* ---------- Nhà tuyển dụng hay cần ---------- */
  function veCan(can) {
    const mucKn = new Map((d.ky_nang ?? []).map((k) => [k.id, k]));
    const khac = (d.ky_nang ?? []).filter((k) => k.muc && !can.some((c) => c.id === k.id));
    const ds = hetCan ? can : can.slice(0, SO_CAN);
    return h('section', { class: 'tam', 'aria-labelledby': 'td-can' },
      h('div', { class: 'cv-muc-dau' }, h('h2', { id: 'td-can', tabindex: '-1' }, 'Nhà tuyển dụng hay cần'), can.length > 0 && h('p', { class: 'nhat' }, `Đếm từ ${d.so_tin_xet} tin hợp với bạn. Bấm vào từng dòng để xem kỹ hoặc sửa.`)),
      can.length ? h('ul', { class: 'can-ds' }, ds.map((c) => dongCan(c, mucKn.get(c.id)))) : [h('p', {}, 'Chưa có tin nào để đếm. Gom vài tin về thì phần này cho biết nhà tuyển dụng hay cần gì.'), h('div', { class: 'cum' }, h('a', { class: 'nut', href: '#/gom' }, 'Sang phần Gom'))],
      can.length > SO_CAN && nut(hetCan ? 'Thu gọn' : `Xem thêm ${can.length - SO_CAN} kỹ năng`, () => {
        hetCan = !hetCan;
        veThan();
        oThan.querySelector(hetCan ? `.can-ds > li:nth-child(${SO_CAN + 1}) button` : '#td-can')?.focus();
      }, { kieu: 'nhe' }),
      khac.length > 0 && h('details', {}, h('summary', {}, `Bạn còn có ${khac.length} kỹ năng chưa tin nào cần`), h('p', {}, khac.map((k) => k.ten).join(', '))));
  }
  function dongCan(c, kn) {
    const muc = c.muc ?? kn?.muc ?? 'chua_hoi';
    const mo1 = chonKn === c.id;
    const bb = c.bat_buoc ?? 0;
    const b = h('button', { type: 'button', class: 'can-dong', 'aria-expanded': String(mo1), onclick: () => {
      chonKn = mo1 ? null : c.id;
      veThan();
      oThan.querySelector(`[data-can="${CSS.escape(c.id)}"] .can-dong`)?.focus();
    } },
      h('span', { class: 'can-ten' }, c.ten), nhanTron(...MUC[muc]),
      h('span', { class: 'can-thanh', 'aria-hidden': 'true' }, h('i', { '--phan': c.so_tin / Math.max(1, d.so_tin_xet) })),
      h('span', { class: 'can-so nho' }, `${c.so_tin} tin cần, ${bb === c.so_tin ? 'đều bắt buộc' : bb ? `${bb} tin bắt buộc` : 'có thì tốt'}`), bt('mo_rong'));
    return h('li', { 'data-can': c.id, class: mo1 && 'dang-mo' }, b, mo1 && h('div', { class: 'can-than' },
      kn?.viec?.length ? h('div', {}, h('p', { class: 'nhat' }, 'Chứng minh bằng việc bạn đã làm:'), kn.viec.map((v) => chuNut(v.ten, () => toiViec(v.id)))) : h('p', { class: 'nhat' }, 'Chưa có việc nào bạn đã làm để chứng minh.'),
      h('div', { class: 'cum' }, chonMot(`Bạn có ${c.ten} chưa?`, TRA_LOI, c.muc ?? null, async (m) => {
        if (await datMuc(c, m)) oThan.querySelector(`[data-can="${CSS.escape(c.id)}"] input:checked`)?.focus();
        else veThan();
      }).el, nut('Thêm việc có dùng', () => hopViec(null, [c.id]), { kieu: 'nhe', bieu: 'them' }))));
  }

  /* ---------- Nên bổ sung ---------- */
  const KIEU_THIEU = { chua_ghi: 'Bạn có rồi, nhưng chưa ghi việc nào có dùng tới', chua_chung_minh: 'Chưa có con số hay tệp nào để chứng minh', chua_tung: 'Bạn chưa có' };
  function veThieu(can) {
    const ds = d.thieu ?? [];
    return h('section', { class: 'tam', 'aria-labelledby': 'td-thieu' },
      h('div', { class: 'cv-muc-dau' }, h('h2', { id: 'td-thieu' }, 'Nên bổ sung'), ds.length > 0 && h('p', { class: 'nhat' }, 'Làm cái nào trước cũng được. Thiếu một hai thứ vẫn nộp được, đừng chờ bù xong.')),
      ds.length ? h('ol', { class: 'thieu-ds' }, ds.map(dongThieu))
        : h('p', { class: 'nhat' }, conHoi(can).length ? 'Trả lời mấy câu ở trên xong app mới nói được bạn thiếu gì.' : can.length ? 'Chưa thấy thiếu thứ gì đáng kể. Cứ đi nộp.' : 'Có tin tuyển và có việc bạn đã làm thì app mới biết bạn thiếu gì.'));
  }
  function dongThieu(t) {
    const buoc = t.goi_y?.buoc ?? [];
    // Đã có việc dùng tới mà thiếu bằng chứng thì sửa chính việc đó, không ghi thêm việc mới.
    const san = t.kieu === 'chua_chung_minh' && viecCo().find((v) => v.ky_nang?.includes(t.id));
    return h('li', {},
      h('div', {}, h('h3', {}, t.ten), h('p', { class: 'nho' }, `${KIEU_THIEU[t.kieu] ?? ''}. ${t.so_tin} tin cần.`)),
      t.goi_y && h('p', {}, t.goi_y.ten, t.goi_y.gio && h('span', { class: 'nhat' }, `, khoảng ${t.goi_y.gio} giờ`)),
      t.goi_y && h('details', {}, h('summary', {}, `Xem cách làm, ${buoc.length} bước`), h('ol', { class: 'thieu-buoc' }, buoc.map((b) => h('li', {}, b))), t.goi_y.ra_gi && h('p', {}, h('span', { class: 'nhat' }, 'Xong thì có: '), t.goi_y.ra_gi)),
      h('div', {}, san ? nut('Bổ sung vào việc đã ghi', () => hopViec(san), { 'aria-label': `Bổ sung vào việc đã ghi: ${san.ten}` }) : nut(t.kieu === 'chua_tung' ? 'Làm xong rồi, ghi lại' : 'Ghi việc có dùng', () => hopViec(null, [t.id]), { 'aria-label': `Ghi việc có dùng ${t.ten}` })));
  }

  /* ---------- Việc bạn đã làm ---------- */
  function veViec(viec) {
    const ten = Object.fromEntries((d.danh_muc ?? []).map((k) => [k.id, k.ten]));
    return h('section', { class: 'tam', 'aria-labelledby': 'td-co' },
      h('div', { class: 'cv-muc-dau' }, h('h2', { id: 'td-co' }, `Việc bạn đã làm (${viec.length})`), h('p', { class: 'nhat' }, 'App chỉ lấy từ đây để viết thư và so với tin, nên ghi càng thật càng tốt.')),
      h('ul', { class: 'viec-ds' }, (hetViec ? viec : viec.slice(0, SO_VIEC)).map((v) => h('li', { class: 'viec', 'data-viec': v.id, tabindex: '-1' },
        h('div', { class: 'viec-dau' }, h('h3', {}, v.ten), nut('Sửa', () => hopViec(v), { kieu: 'nhe', 'aria-label': `Sửa ${v.ten}` })),
        v.mo_ta && h('p', { class: 'nhat' }, v.mo_ta),
        h('p', { class: 'nho' }, [TEN_KIEU[v.kieu], v.so_lieu, v.bang_chung ? `xem ở ${v.bang_chung}` : 'chưa có tệp hay link để xem'].filter(Boolean).join(' · ')),
        v.ky_nang?.length > 0 && h('p', { class: 'viec-kn' }, v.ky_nang.map((k) => nhanTron(ten[k] ?? k, 'im')))))),
      viec.length > SO_VIEC && nut(hetViec ? 'Thu gọn' : `Xem thêm ${viec.length - SO_VIEC} việc`, () => {
        hetViec = !hetViec;
        veThan();
        if (hetViec) oThan.querySelector(`.viec:nth-child(${SO_VIEC + 1})`)?.focus();
        else oThan.querySelector('#td-co')?.scrollIntoView({ block: 'center' });
      }, { kieu: 'nhe' }));
  }
  /** Cuộn tới một việc và làm nó nổi lên. */
  function toiViec(id) {
    if (viecCo().findIndex((v) => v.id === id) >= SO_VIEC && !hetViec) {
      hetViec = true;
      veThan();
    }
    const li = oThan.querySelector(`[data-viec="${id}"]`);
    for (const x of oThan.querySelectorAll('.chi-toi')) x.classList.remove('chi-toi');
    li?.classList.add('chi-toi');
    li?.focus({ preventScroll: true });
    li?.scrollIntoView({ block: 'center' });
  }

  /* ---------- Sửa một việc ---------- */
  /** Danh mục có hơn 80 kỹ năng: gập theo nhóm, chỉ mở nhóm đang có chọn; gõ để lọc. chon: Set, sửa tại chỗ. */
  function chonKyNang(chon) {
    const tim = nhap({ placeholder: 'Gõ để tìm, ví dụ: tồn kho', 'aria-label': 'Tìm kỹ năng' });
    const khong = h('p', { class: 'nhat', hidden: true, role: 'status' }, 'Không có kỹ năng nào khớp. Ghi nó vào ô mô tả ở trên cũng được.');
    const cac = Object.entries(Object.groupBy((d.danh_muc ?? []).filter((k) => k.nhom !== 'dieu_kien'), (k) => k.nhom)).map(([n, ks]) => {
      const so = h('span', { class: 'nhat' });
      const muc = ks.map((k) => ({ k, el: h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: chon.has(k.id), onchange: (e) => { if (e.target.checked) chon.add(k.id); else chon.delete(k.id); dem(); } }), h('span', {}, k.ten)) }));
      const dem = () => { const x = ks.filter((k) => chon.has(k.id)).length; so.textContent = x ? ` (${x} đã chọn)` : ''; };
      dem();
      const el = h('details', { class: 'kn-nhom', open: ks.some((k) => chon.has(k.id)) }, h('summary', {}, NHOM[n] ?? n, so), h('div', { class: 'cum thua' }, muc.map((m) => m.el)));
      return { el, muc };
    });
    tim.addEventListener('input', () => {
      const tu = boDau(tim.value.trim());
      let thay1 = 0;
      for (const { el, muc } of cac) {
        let co = 0;
        for (const { k, el: nhan } of muc) {
          nhan.hidden = Boolean(tu) && !boDau(k.ten).includes(tu);
          if (!nhan.hidden) co++;
        }
        el.hidden = !co;
        el.open = tu ? co > 0 : muc.some(({ k }) => chon.has(k.id));
        thay1 += co;
      }
      khong.hidden = thay1 > 0;
    });
    return h('fieldset', {}, h('legend', { class: 'nhan' }, 'Có dùng kỹ năng nào'), tim, cac.map((c) => c.el), khong);
  }
  function mauViec(v, knSan = []) {
    const f = { ten: nhap({ value: v?.ten ?? '', maxlength: 200, placeholder: 'ví dụ: Lập bảng theo dõi tồn kho cho đồ án' }), mo_ta: nhap({ rows: 3, value: v?.mo_ta ?? '' }), so_lieu: nhap({ value: v?.so_lieu ?? '', placeholder: 'ví dụ: 1.200 mã, 6 tháng dữ liệu' }), bang_chung: nhap({ value: v?.bang_chung ?? '', placeholder: 'tên tệp, link, trang trong báo cáo' }) };
    const kieu = chonMot('Ai làm', KIEU, v ? v.kieu : 'tu_lam');
    const chon = new Set([...(v?.ky_nang ?? []), ...knSan]);
    const el = h('div', { class: 'luoi' }, o('Việc đã làm', f.ten), o('Cụ thể bạn làm gì', f.mo_ta), h('div', { class: 'luoi hai' }, o('Con số', f.so_lieu, 'Chỉ ghi số có thật'), o('Mở ở đâu ra xem', f.bang_chung)), oDai('Ai làm', kieu.el, 'Ghi thật thì lúc phỏng vấn dễ kể'),
      chonKyNang(chon));
    return { el, f, lay: () => ({ ten: f.ten.value.trim(), mo_ta: f.mo_ta.value.trim(), so_lieu: f.so_lieu.value.trim(), bang_chung: f.bang_chung.value.trim(), kieu: kieu.lay() ?? 'chua_ro', ky_nang: [...chon] }) };
  }
  function hopViec(v, knSan = []) {
    const m = mauViec(v, knSan);
    hop(v ? 'Sửa việc đã làm' : 'Thêm việc đã làm', m.el, { rong: true, chan: (dong) => [
      nut('Lưu', (e) => {
        if (!m.lay().ten) return m.f.ten.focus();
        ban(e.currentTarget, 'Đang lưu…', async () => {
          await (v ? sua(`/api/viec/${v.id}`, m.lay()) : gui('/api/viec', { ...m.lay(), trang_thai: 'dung' }));
          dong();
          await taiCv();
        });
      }, { kieu: 'chinh' }),
      v && h('span', { class: 'day' }),
      v && nut('Xoá', async () => {
        if (!(await hoi('Xoá việc này?', `“${v.ten}” sẽ không còn dùng để chứng minh hay viết thư nữa.`, 'Xoá'))) return;
        try { await xoa(`/api/viec/${v.id}`); dong(); await taiCv(); } catch (e) { baoLoi(e); }
      }),
    ] });
  }

  /* ---------- Dán CV rồi tick ---------- */
  function hopNhap() {
    const chu = nhap({ rows: 10, placeholder: 'Dán toàn bộ chữ trong CV vào đây', 'aria-label': 'Chữ trong CV' });
    const tep = h('input', { type: 'file', accept: `.docx,${DOCX}`, hidden: true, onchange: () => tep.files[0] && docTep(tep.files[0]) });
    const than = h('div', { class: 'luoi vung-tha' }, h('p', {}, 'CV dạng PDF: mở tệp ra, nhấn Ctrl+A rồi Ctrl+C, sau đó dán vào ô dưới. CV dạng Word: bấm Chọn tệp .docx hoặc thả tệp vào đây.'), chu, h('p', { class: 'nhat' }, 'App đọc ngay trên máy bạn, không gửi đi đâu. Đọc xong bạn chọn việc nào đúng rồi mới lưu.'), tep);
    const chan = h('div', { class: 'cum rong-het' });
    const { dong } = hop('Dán CV', than, { rong: true, chan });
    const doc = (body) => async () => {
      const r = await gui('/api/cv/nhap', body);
      veNhap(r);
    };
    const nutDoc = nut('Đọc CV', () => (chu.value.trim() ? ban(nutDoc, 'Đang đọc…', doc({ chu: chu.value })) : chu.focus()), { kieu: 'chinh' });
    const nutTep = nut('Chọn tệp .docx', () => tep.click());
    thay(chan, nutDoc, nutTep);
    async function docTep(t) {
      tep.value = '';
      if (!/\.docx$/i.test(t.name)) return bao('Chỉ đọc được .docx. CV dạng PDF thì mở ra, chép chữ rồi dán.');
      if (t.size > 8 * 1024 * 1024) return bao('Tệp lớn hơn 8 MB. Chép chữ rồi dán vào ô trên.');
      const base64 = await new Promise((ra, hong) => {
        const r = new FileReader();
        r.onload = () => ra(String(r.result).split(',')[1]);
        r.onerror = () => hong(new Error('Không mở được tệp này.'));
        r.readAsDataURL(t);
      }).catch(baoLoi);
      if (base64) ban(nutTep, 'Đang đọc…', doc({ docx_base64: base64 }));
    }
    than.addEventListener('dragover', (e) => e.preventDefault());
    than.addEventListener('drop', (e) => { if (e.dataTransfer.files[0]) { e.preventDefault(); docTep(e.dataTransfer.files[0]); } });

    function veNhap(r) {
      const viec = r.viec.map((v) => ({ ...v, dung: null }));
      const kn = new Set(r.ky_nang ?? []);
      const ten = Object.fromEntries((d.danh_muc ?? []).map((k) => [k.id, k.ten]));
      // Chưa bấm việc nào thì nút chính nghĩa là "đúng hết", đừng để người vội lưu mỗi kỹ năng mà mất việc.
      const chuaBam = () => viec.length > 0 && viec.every((v) => v.dung === null);
      const seLuu = () => (chuaBam() ? viec : viec.filter((v) => v.dung));
      const nutLuu = nut('', () => ban(nutLuu, 'Đang lưu…', async () => {
        const giu = seLuu();
        const r2 = await gui('/api/cv/luu-nhap', { viec: giu.map(({ dung, ...v }) => v), ky_nang: [...kn] });
        dong();
        await taiCv();
        bao(`Đã lưu ${r2.so_viec ?? giu.length} việc.${r2.bo_trung ? ` Bỏ qua ${r2.bo_trung} việc đã có sẵn.` : ''}`);
      }), { kieu: 'chinh' });
      const dem = () => {
        const n = seLuu().length;
        nutLuu.textContent = chuaBam() ? `Đúng hết, lưu ${n} việc` : n ? `Lưu ${n} việc đã chọn` : kn.size ? 'Chỉ lưu kỹ năng' : 'Chưa chọn việc nào';
        nutLuu.disabled = !n && !kn.size;
      };
      const ds = h('ul', { class: 'nhap-ds' }, viec.map((v) => {
        const li = h('li', {});
        const ve = () => {
          li.className = v.dung === true ? 'dung' : v.dung === false ? 'sai' : '';
          thay(li, h('div', { class: 'nhap-chu' }, h('strong', {}, v.ten), v.mo_ta && h('p', {}, v.mo_ta), h('p', { class: 'nho' }, [v.so_lieu, (v.ky_nang ?? []).map((k) => ten[k] ?? k).join(', ')].filter(Boolean).join(' · '))),
            h('div', { class: 'cum' }, ...[[true, 'Đúng', 'dau'], [false, 'Sai', 'dong']].map(([g, chu1, b]) => h('button', { type: 'button', class: `nut ${v.dung === g ? 'dang-bat' : ''}`, 'aria-pressed': String(v.dung === g), onclick: () => { v.dung = v.dung === g ? null : g; ve(); dem(); li.querySelectorAll('button')[g ? 0 : 1].focus(); } }, bt(b), chu1)),
              chuNut('Sửa', () => {
                const m = mauViec(v);
                hop('Sửa trước khi lưu', m.el, { rong: true, chan: (d2) => nut('Xong', () => { Object.assign(v, m.lay(), { dung: true }); ve(); dem(); d2(); }, { kieu: 'chinh' }) });
              })));
        };
        ve();
        return li;
      }));
      thay(than,
        viec.length ? [h('p', {}, `Đọc được ${viec.length} việc. Đúng hết thì bấm nút xanh ở dưới. Có việc sai thì chọn từng việc.`), ds] : h('p', {}, 'Không tách được việc nào. Thử dán lại từng đoạn, hoặc thêm tay từng việc.'),
        kn.size > 0 && h('fieldset', {}, h('legend', { class: 'nhan' }, 'Kỹ năng thấy trong CV'), h('p', { class: 'nho' }, 'Bỏ dấu tick ở thứ bạn chưa thật sự dùng.'), h('div', { class: 'cum thua' }, [...kn].map((k) => h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: true, onchange: (e) => { if (e.target.checked) kn.add(k); else kn.delete(k); dem(); } }), h('span', {}, ten[k] ?? k))))),
        r.bo_qua?.length > 0 && h('details', {}, h('summary', {}, `${r.bo_qua.length} dòng app bỏ qua`), h('ul', { class: 'nho' }, r.bo_qua.map((x) => h('li', {}, x)))));
      thay(chan, nutLuu, nut('Thôi', dong));
      dem();
    }
  }

  function theoDuong(dd) {
    if (dd.hoi.viec && d) toiViec(Number(dd.hoi.viec));
    if (dd.hoi.dan && d) {
      history.replaceState(null, '', '#/cv');
      hopNhap();
    }
    if (dd.hoi.lich && d) {
      history.replaceState(null, '', '#/cv');
      suaLich = true;
      lichTruoc = true;
      veHet();
      scrollTo(0, 0);
      oDk.querySelector('input')?.focus({ preventScroll: true });
    }
    if (dd.hoi.them && d) {
      history.replaceState(null, '', '#/cv');
      hopViec(null, [dd.hoi.them]);
    }
  }
  taiCv().then(() => d && theoDuong(duong));
  return { capNhat: theoDuong };
}
