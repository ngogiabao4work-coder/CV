import { h, thay, bt } from '../dom.js';
import { lay, gui, sua, dat, xoa, kho } from '../goi.js';
import { hien } from '../ngay.js';
import { boDau } from '../chu.js';
import { VUNG, MUC, dau, nut, chuNut, bao, ban, baoLoi, tai, trong, loiKhung, hop, hoi, o, oDai, oNgay, nhap, chonMot } from '../khung.js';

const KIEU = [['tu_lam', 'Tự làm'], ['nhom', 'Làm nhóm'], ['ai_ho_tro', 'Có AI hỗ trợ']];
const TEN_KIEU = Object.fromEntries(KIEU);
const NHOM = { cung: 'Chuyên môn', cong_cu: 'Công cụ', ngoai_ngu: 'Ngoại ngữ', mem: 'Kỹ năng mềm', dieu_kien: 'Khác' };
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function mo({ vo, duong, signal }) {
  let d = null;
  let chonKn = null; // kỹ năng đang soi: sáng lên những việc chứng minh nó
  const oDk = h('section', { class: 'dk-khai', 'aria-labelledby': 'td-dk' });
  const oBa = h('div', { class: 'ba-cot' });
  thay(vo, h('div', { class: 'trang' },
    h('div', { class: 'dau-trang' }, h('div', {}, h('h1', {}, 'CV'), h('p', { class: 'nhat' }, kho.cai_dat.ai_doc_cv ? 'Bạn đang cho AI đọc kỹ năng và việc đã làm, sau khi bỏ tên, số điện thoại, email.' : 'Mọi thứ ở phần này nằm trên máy bạn, không gửi đi đâu.')),
      h('div', { class: 'cum' }, nut('Dán CV hoặc thả .docx', () => hopNhap(), { bieu: 'them' }), nut('Thêm một việc', () => hopViec(null)))),
    oDk, oBa));

  async function taiCv() {
    if (!d) thay(oBa, tai(5));
    try {
      d = await lay('/api/cv', signal);
      veDk();
      veBa();
    } catch (e) {
      if (e.name === 'AbortError') return;
      thay(oDk);
      thay(oBa, loiKhung(e, taiCv));
    }
  }

  /* ---------- Điều kiện đi làm ---------- */
  function veDk(suaDi = false) {
    const k = d.dieu_kien ?? {};
    const trongHet = !k.bat_dau_tu && !k.ngay_tuan && !k.so_thang && !k.khu_vuc?.length;
    if (!trongHet && !suaDi) {
      const muc = [
        ['Bắt đầu từ', k.bat_dau_tu && hien(k.bat_dau_tu)],
        ['Mỗi tuần', k.ngay_tuan && `${k.ngay_tuan} ngày${k.toan_thoi_gian ? ', cả ngày' : ''}`],
        ['Trong', k.so_thang && `${k.so_thang} tháng`],
        ['Ở', k.khu_vuc?.length && k.khu_vuc.map((v) => VUNG[v] ?? v).join(', ')],
        ['Còn là sinh viên tới', k.con_sv_toi && hien(k.con_sv_toi)],
      ];
      return thay(oDk, h('h2', { id: 'td-dk', class: 'an-chu' }, 'Điều kiện đi làm'), h('dl', { class: 'dk-dong' }, muc.map(([t, v]) => h('div', {}, h('dt', {}, t), h('dd', { class: !v && 'chua-ro' }, v || 'chưa khai')))), nut('Sửa', () => { veDk(true); oDk.querySelector('input')?.focus(); }));
    }
    const bd = oNgay({ gia: k.bat_dau_tu, huong: 'toi', nhan: 'Đi làm được từ ngày' });
    const sv = oNgay({ gia: k.con_sv_toi, huong: 'toi', nhan: 'Còn là sinh viên tới' });
    const nt = chonMot('Số ngày mỗi tuần', [1, 2, 3, 4, 5, 6].map((n) => [n, String(n)]), k.ngay_tuan);
    const tg = chonMot('Làm cả ngày được không', [[true, 'Cả ngày'], [false, 'Chỉ nửa ngày']], k.toan_thoi_gian);
    const th = nhap({ value: k.so_thang ?? '', inputmode: 'numeric', class: 'nhap ngan', 'aria-label': 'Số tháng' });
    const kv = Object.entries(VUNG).filter(([v]) => v !== 'khac').map(([v, ten]) => [v, h('input', { type: 'checkbox', checked: (k.khu_vuc ?? []).includes(v) }), ten]);
    thay(oDk, h('div', { class: 'dk-mau' },
      h('div', {}, h('h2', { id: 'td-dk' }, trongHet ? 'Bạn đi làm được khi nào, ở đâu?' : 'Điều kiện đi làm'), h('p', { class: 'nhat' }, 'App dùng mấy câu này để báo tin nào vướng ngày, vướng chỗ. Chưa chắc câu nào thì để trống.')),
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
          await taiCv();
          bao('Đã lưu. Các tin được so lại theo điều kiện này.');
        });
      }, { kieu: 'chinh' }), !trongHet && nut('Thôi', () => veDk()))));
  }

  /* ---------- Ba cột ---------- */
  function veBa() {
    const viec = (d.viec ?? []).filter((v) => v.trang_thai !== 'sai');
    const ten = Object.fromEntries((d.danh_muc ?? []).map((k) => [k.id, k.ten]));
    const can = d.can ?? [];
    const lonNhat = Math.max(1, ...can.map((c) => c.so_tin));
    const mucKn = new Map((d.ky_nang ?? []).map((k) => [k.id, k]));
    // Nhiều tin đòi mà app chưa hỏi: phải nói ra, không được coi là "không thiếu".
    const chuaHoi = can.filter((c) => !c.muc && c.bat_buoc > 0 && c.so_tin >= 2).slice(0, 3);
    const khac = (d.ky_nang ?? []).filter((k) => k.muc && !can.some((c) => c.id === k.id));
    thay(oBa,
      h('section', { class: 'cot-co', 'aria-labelledby': 'td-co' }, h('div', { class: 'cot-dau' }, h('h2', { id: 'td-co' }, 'Đã có'), h('span', { class: 'nhat' }, viec.length ? `${viec.length} việc đã làm` : '')),
        viec.length ? h('ul', { class: 'viec-ds' }, viec.map((v) => dongViec(v, ten))) : trong('Kho còn trống', 'Dán CV một lần, app tách ra từng việc để bạn tick đúng sai.', nut('Dán CV', () => hopNhap(), { kieu: 'chinh' }))),
      h('section', { class: 'cot-can', 'aria-labelledby': 'td-can' }, h('div', { class: 'cot-dau' }, h('h2', { id: 'td-can' }, 'Cần'), h('span', { class: 'nhat' }, d.so_tin_xet ? `đếm từ ${d.so_tin_xet} tin hợp với bạn` : '')),
        can.length ? [h('p', { class: 'chu-giai nho' }, ['co', 'moi_hoc', 'chua_tung', 'chua_hoi'].map((m) => h('span', {}, dau(m), MUC[m]))),
          h('ul', { class: 'can-ds' }, can.map((c) => dongCan(c, lonNhat, mucKn.get(c.id))))] : trong('Chưa có tin để đếm', 'Gom vài tin về, phần này sẽ cho biết nhà tuyển dụng đòi gì nhiều nhất.', h('a', { class: 'nut', href: '#/gom' }, 'Sang Gom')),
        khac.length > 0 && h('details', {}, h('summary', {}, `Bạn có thêm ${khac.length} kỹ năng chưa tin nào đòi`), h('p', {}, khac.map((k) => k.ten).join(', ')))),
      h('section', { class: 'cot-thieu', 'aria-labelledby': 'td-thieu' }, h('div', { class: 'cot-dau' }, h('h2', { id: 'td-thieu' }, 'Đang thiếu'), h('span', { class: 'nhat' }, d.thieu?.length ? 'bù cái nào cũng được, mỗi lúc một cái' : '')),
        chuaHoi.length > 0 && h('div', { class: 'bai chua-hoi' }, h('p', {}, 'App chưa biết bạn có dùng mấy thứ này không, bấm để trả lời:'),
          h('div', { class: 'cum' }, chuaHoi.map((c) => nut(`${c.ten} (${c.so_tin} tin đòi)`, () => {
            chonKn = c.id;
            veBa();
            const o = oBa.querySelector(`[data-can="${CSS.escape(c.id)}"]`);
            o?.scrollIntoView({ block: 'center' });
            o?.querySelector('.can-dong')?.focus();
          })))),
        d.thieu?.length ? h('ol', { class: 'thieu-ds' }, d.thieu.map(dongThieu)) : h('p', { class: 'nhat trong-nho' }, chuaHoi.length ? 'Trả lời xong app mới nói được bạn thiếu gì.' : can.length ? 'Chưa thấy thiếu thứ gì đáng kể. Cứ đi nộp.' : 'Có tin và có kho việc rồi thì app mới biết bạn thiếu gì.'),
        d.thieu?.length > 0 && h('p', { class: 'nhat' }, 'Thiếu một hai thứ vẫn nộp được, đừng chờ bù xong.')));
    soi();
  }
  function dongViec(v, ten) {
    return h('li', { class: 'viec', 'data-viec': v.id, 'data-kn': (v.ky_nang ?? []).join(' ') },
      h('div', { class: 'viec-dau' }, h('h3', {}, v.ten), chuNut('Sửa', () => hopViec(v), { 'aria-label': `Sửa ${v.ten}` })),
      v.mo_ta && h('p', {}, v.mo_ta),
      h('p', { class: 'nho' }, [TEN_KIEU[v.kieu], v.so_lieu].filter(Boolean).join(' · ')),
      h('p', { class: `nho ${v.bang_chung ? '' : 'chua-ro'}` }, v.bang_chung ? `Xem ở: ${v.bang_chung}` : 'Chưa có gì để chứng minh'),
      v.ky_nang?.length > 0 && h('p', { class: 'viec-kn nho' }, v.ky_nang.map((k) => ten[k] ?? k).join(', ')));
  }
  function dongCan(c, lonNhat, kn) {
    const muc = c.muc ?? kn?.muc ?? 'chua_hoi';
    const b = h('button', { type: 'button', class: 'can-dong', 'aria-expanded': String(chonKn === c.id), onclick: () => {
      chonKn = chonKn === c.id ? null : c.id;
      veBa();
      oBa.querySelector(`[data-can="${CSS.escape(c.id)}"] .can-dong`)?.focus();
    } },
      dau(muc), h('span', { class: 'can-ten' }, c.ten, h('span', { class: 'an-chu' }, `, ${MUC[muc]}`)),
      h('span', { class: 'can-so' }, h('b', { class: 'so' }, String(c.so_tin)), h('span', { class: 'nho' }, ` tin, ${c.bat_buoc ?? 0} bắt buộc`)),
      h('span', { class: 'can-thanh', 'aria-hidden': 'true' }, h('i', { class: 'tong', '--phan': c.so_tin / lonNhat }), h('i', { class: 'bat-buoc', '--phan': (c.bat_buoc ?? 0) / lonNhat })));
    return h('li', { 'data-can': c.id }, b, chonKn === c.id && h('div', { class: 'can-than' },
      kn?.viec?.length ? h('p', {}, 'Chứng minh bằng: ', kn.viec.map((v) => v.ten).join('; ')) : h('p', {}, 'Chưa có việc nào chứng minh.'),
      h('div', { class: 'cum' }, chonMot(`Mức ${c.ten}`, [['co', 'Có dùng thật'], ['moi_hoc', 'Mới học'], ['chua_tung', 'Chưa từng']], c.muc ?? null, async (m) => {
        try {
          await dat(`/api/cv/ky-nang/${encodeURIComponent(c.id)}`, { muc: m });
          await taiCv();
        } catch (e) {
          baoLoi(e);
        }
      }).el, chuNut('Thêm việc có dùng', () => hopViec(null, [c.id])))));
  }
  const KIEU_THIEU = { chua_ghi: 'Đã làm nhưng kho chưa ghi', chua_chung_minh: 'Có rồi nhưng chưa có gì chứng minh', chua_tung: 'Chưa từng làm' };
  const dongThieu = (t) => h('li', {},
    h('h3', {}, t.ten), h('p', { class: 'nho' }, `${KIEU_THIEU[t.kieu] ?? ''}, ${t.so_tin} tin đòi`),
    t.goi_y && h('div', { class: 'bai' },
      h('p', {}, h('strong', {}, t.goi_y.ten), t.goi_y.gio && h('span', { class: 'nhat' }, `, khoảng ${t.goi_y.gio} giờ`)),
      h('ol', { class: 'bai-buoc' }, (t.goi_y.buoc ?? []).map((b) => h('li', {}, b))),
      t.goi_y.ra_gi && h('p', {}, h('span', { class: 'nhat' }, 'Xong thì có: '), t.goi_y.ra_gi)),
    h('div', { class: 'cum' }, nut(t.kieu === 'chua_tung' ? 'Làm xong, ghi vào kho' : 'Ghi vào kho', () => hopViec(null, [t.id]))));
  /** Chọn một kỹ năng ở cột Cần thì việc chứng minh nó sáng lên ở cột Đã có. */
  function soi() {
    for (const li of oBa.querySelectorAll('.viec')) li.classList.toggle('mo-di', Boolean(chonKn) && !li.dataset.kn.split(' ').includes(chonKn));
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
    const kieu = chonMot('Ai làm', KIEU, v?.kieu ?? 'tu_lam');
    const chon = new Set([...(v?.ky_nang ?? []), ...knSan]);
        const el = h('div', { class: 'luoi' }, o('Việc đã làm', f.ten), o('Cụ thể bạn làm gì', f.mo_ta), h('div', { class: 'luoi hai' }, o('Con số', f.so_lieu, 'Chỉ ghi số có thật'), o('Mở ở đâu ra xem', f.bang_chung)), oDai('Ai làm', kieu.el, 'Ghi thật thì lúc phỏng vấn dễ kể'),
      chonKyNang(chon));
    return { el, f, lay: () => ({ ten: f.ten.value.trim(), mo_ta: f.mo_ta.value.trim(), so_lieu: f.so_lieu.value.trim(), bang_chung: f.bang_chung.value.trim(), kieu: kieu.lay(), ky_nang: [...chon] }) };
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
    const chu = nhap({ rows: 12, placeholder: 'Dán toàn bộ chữ trong CV vào đây', 'aria-label': 'Chữ trong CV' });
    const tep = h('input', { type: 'file', accept: `.docx,${DOCX}`, hidden: true, onchange: () => tep.files[0] && docTep(tep.files[0]) });
    const than = h('div', { class: 'luoi vung-tha' }, h('p', {}, 'App đọc bằng luật ngay trên máy, không gửi đi đâu. Đọc xong bạn tick từng việc.'), chu, tep);
    const chan = h('div', { class: 'cum rong-het' });
    const { dong } = hop('Dán CV', than, { rong: true, chan });
    const doc = (body) => async () => {
      const r = await gui('/api/cv/nhap', body);
      veNhap(r);
    };
    const nutDoc = nut('Đọc CV', () => (chu.value.trim() ? ban(nutDoc, 'Đang đọc…', doc({ chu: chu.value })) : chu.focus()), { kieu: 'chinh' });
    const nutTep = nut('Chọn tệp .docx', () => tep.click());
    thay(chan, nutDoc, nutTep, h('span', { class: 'nho' }, 'hoặc thả tệp .docx vào đây'));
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
      const nutLuu = nut('', () => ban(nutLuu, 'Đang lưu…', async () => {
        const giu = viec.filter((v) => v.dung);
        const r2 = await gui('/api/cv/luu-nhap', { viec: giu.map(({ dung, ...v }) => v), ky_nang: [...kn] });
        dong();
        await taiCv();
        bao(`Đã lưu ${r2.so_viec ?? giu.length} việc vào kho.${r2.bo_trung ? ` Bỏ qua ${r2.bo_trung} việc đã có sẵn.` : ''}`);
      }), { kieu: 'chinh' });
      const dem = () => {
        const n = viec.filter((v) => v.dung).length;
        nutLuu.textContent = n ? `Lưu ${n} việc` : kn.size ? 'Chỉ lưu kỹ năng' : 'Chưa chọn việc nào';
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
        viec.length ? [h('div', { class: 'td-hang' }, h('p', {}, `Đọc được ${viec.length} việc. Việc nào đúng là của bạn?`), chuNut('Đúng hết', () => { ds.querySelectorAll('li').forEach((li, i) => { if (viec[i].dung !== true) li.querySelector('button').click(); }); })), ds] : h('p', {}, 'Không tách được việc nào. Thử dán lại từng đoạn, hoặc thêm tay từng việc.'),
        kn.size > 0 && h('fieldset', {}, h('legend', { class: 'nhan' }, 'Kỹ năng thấy trong CV'), h('div', { class: 'cum thua' }, [...kn].map((k) => h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: true, onchange: (e) => { if (e.target.checked) kn.add(k); else kn.delete(k); dem(); } }), h('span', {}, ten[k] ?? k))))),
        r.bo_qua?.length > 0 && h('details', {}, h('summary', {}, `${r.bo_qua.length} dòng app bỏ qua`), h('ul', { class: 'nho' }, r.bo_qua.map((x) => h('li', {}, x)))));
      thay(chan, nutLuu, nut('Thôi', dong));
      dem();
    }
  }

  function theoDuong(dd) {
    if (dd.hoi.viec) {
      const li = oBa.querySelector(`[data-viec="${Number(dd.hoi.viec)}"]`);
      li?.scrollIntoView({ block: 'center' });
      li?.classList.add('chi-toi');
    }
    if (dd.hoi.dan && d) {
      history.replaceState(null, '', '#/cv');
      hopNhap();
    }
    if (dd.hoi.them && d) {
      history.replaceState(null, '', '#/cv');
      hopViec(null, [dd.hoi.them]);
    }
  }
  taiCv().then(() => d && theoDuong(duong));
  return { capNhat: theoDuong };
}
