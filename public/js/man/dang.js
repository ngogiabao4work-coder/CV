import { h, thay, bt } from '../dom.js';
import { lay, gui, sua, xoa, kho } from '../goi.js';
import { hien, ngan, thu, cach } from '../ngay.js';
import { dayDau, conNgay, thuoc, thuocDau, nut, chuNut, thaXuong, bao, ban, baoLoi, tai, trong, loiKhung, hop, hoi, o, oDai, oNgay, nhap, chonMot } from '../khung.js';
import { hopHoiLai, hopDaGui, mucLich } from '../viec-tin.js';

const DON = { dang_cho: 'Đang chờ', phong_van: 'Mời phỏng vấn', nhan: 'Nhận', tu_choi: 'Từ chối', im_lang: 'Im lặng', rut: 'Đã rút' };
const SK = { gui: 'Gửi hồ sơ', hoi_lai: 'Mình hỏi lại', thu_tu_dong: 'Thư tự động', tra_loi: 'Họ trả lời', phong_van: 'Phỏng vấn', nhan: 'Được nhận', tu_choi: 'Họ từ chối', im_lang: 'Coi như im lặng', tu_im_lang: 'Quá lâu chưa trả lời', cho_tiep: 'Vẫn chờ', rut: 'Mình rút', ghi_chu: 'Ghi chú' };
const XEM = [['gui', 'Đã gửi'], ['dang', 'Đã đăng'], ['phan-hoi', 'Phản hồi']];
const TT_TIN = { moi: 'chưa xem', giu: 'đang giữ', se_nop: 'sẽ nộp' };

export function mo({ vo, duong, signal }) {
  let xem = 'gui';
  let moDon = new Set();
  let hn = null;
  let dg = null;
  let loiNay = false;
  const oNay = h('section', { class: 'nay', 'aria-label': 'Việc hôm nay' });
  const oHan = h('div', { class: 'nay-duoi' });
  const thanh = h('nav', { class: 'muc-con', 'aria-label': 'Đã gửi, đã đăng, phản hồi' });
  const oDuoi = h('div', { class: 'muc-than' });
  thay(vo, h('div', { class: 'trang' }, oNay, oHan, h('section', { class: 'so-theo-doi' }, thanh, oDuoi)));

  async function taiNay() {
    if (!hn) thay(oNay, tai(2));
    try {
      loiNay = false;
      hn = await lay('/api/hom-nay', signal);
      veNay();
      veHan();
    } catch (e) {
      if (e.name === 'AbortError') return;
      // Cả trang hỏng thì báo một lần thôi.
      loiNay = true;
      thay(oNay, loiKhung(e, taiHet));
      thay(oHan);
      if (!dg) thay(oDuoi);
    }
  }
  async function taiDang() {
    if (!dg) thay(oDuoi, tai(4));
    try {
      dg = await lay('/api/dang', signal);
      veDuoi();
    } catch (e) {
      if (e.name !== 'AbortError') thay(oDuoi, !loiNay && loiKhung(e, taiDang));
    }
  }
  const taiHet = () => Promise.all([taiNay(), taiDang()]);

  /* ---------- Việc hôm nay ---------- */
  function veNay() {
    const v = hn.viec_chinh;
    const di = { khai: v.nut === 'Dán CV' ? '#/cv?dan=1' : '#/cv', gom: '#/gom', nop: `#/duyet/${v.tin_id}?loc=se_nop&thu=1`, xem: v.tin_id ? `#/duyet/${v.tin_id}` : '#/duyet' }[v.loai];
    const nutChinh = !v.nut ? null : v.loai === 'hoi_lai'
      ? h('button', { type: 'button', class: 'nut chinh to', onclick: () => {
        const d = [...(hn.hoi_lai ?? []), ...(dg?.don ?? [])].find((x) => x.id === v.don_id);
        if (d) hopHoiLai(d, taiHet);
        else location.hash = `#/dang?xem=gui&don=${v.don_id}`;
      } }, v.nut)
      : di && h('a', { class: 'nut chinh to', href: di }, v.nut);
    thay(oNay,
      h('div', { class: 'nay-chu' },
        h('p', { class: 'nhat' }, `${thu(kho.hom_nay)}, ${hien(kho.hom_nay)}`),
        h('h1', { tabindex: '-1' }, v.tieu_de),
        v.mo_ta && h('p', { class: 'nay-mo-ta' }, v.mo_ta)),
      nutChinh && h('div', { class: 'nay-nut' }, nutChinh, v.loai === 'nop' && h('a', { class: 'nut to', href: `#/duyet/${v.tin_id}?loc=se_nop` }, 'Xem lại tin')));
  }

  function veHan() {
    const dong = new Map();
    for (const t of [...(hn.cho_nop ?? []), ...(hn.sap_het_han ?? [])]) if (!dong.has(t.id)) dong.set(t.id, t);
    const cac = [...dong.values()].sort((a, b) => (a.con_ngay ?? 1e6) - (b.con_ngay ?? 1e6));
    const ds = cac.filter((t) => t.trang_thai !== 'moi');
    // Tin chưa xem mà sắp hết hạn: nhắc vài tin, đừng để lấn mất những tin đã quyết nộp.
    const chuaXem = cac.filter((t) => t.trang_thai === 'moi');
    const nayMai = hn.sap_phong_van ?? [];
    const hoiLai = hn.hoi_lai ?? [];
    thay(oHan,
      h('section', { class: 'theo-han', 'aria-labelledby': 'td-han' },
        h('div', { class: 'theo-han-dau' }, h('h2', { id: 'td-han' }, 'Còn phải nộp, theo hạn'), ds.length > 0 && thuocDau()),
        ds.length ? h('ul', {}, ds.map(dongHan)) : h('p', { class: 'nhat trong-nho' }, 'Chưa có tin nào chờ nộp. Ở phần Duyệt, bấm Sẽ nộp thì tin hiện ở đây kèm hạn.'),
        chuaXem.length > 0 && [h('div', { class: 'theo-han-dau phu-dau' }, h('h3', {}, 'Sắp hết hạn, bạn chưa xem'), chuaXem.length > 3 && h('a', { href: '#/duyet?sap=han' }, 'Xem hết theo hạn')), h('ul', {}, chuaXem.slice(0, 3).map(dongHan))]),
      h('aside', { class: 'ben-phai' },
        veKho(hn.kho),
        nayMai.length > 0 && h('section', {}, h('h2', {}, 'Sắp phỏng vấn'), h('ul', { class: 'nho-ds' }, nayMai.map((p) => h('li', {}, h('div', {}, h('strong', {}, p.cong_ty), h('br'), h('span', { class: 'nhat' }, `${thu(p.ngay)} ${hien(p.ngay)}${p.ghi_chu ? `. ${p.ghi_chu}` : ''}`)), p.su_kien_id && thaXuong(h('button', { type: 'button', class: 'nut bieu', 'aria-label': `Thêm phỏng vấn ${p.cong_ty} vào lịch` }, bt('lich')), () => mucLich('phong-van', p.su_kien_id)))))),
        hoiLai.length > 0 && h('section', {}, h('h2', {}, 'Tới ngày hỏi lại'), h('ul', { class: 'nho-ds' }, hoiLai.map((d) => h('li', {}, h('div', {}, h('strong', {}, d.cong_ty), h('br'), h('span', { class: 'nhat' }, `Gửi ${ngan(d.gui_ngay)}, đã ${cach(d.gui_ngay, kho.hom_nay)} ngày`)), nut('Hỏi lại', () => hopHoiLai(d, taiHet))))))));
  }
  const dongHan = (t) => h('li', { class: 'han-dong' },
    conNgay(t.con_ngay),
    h('div', { class: 'han-ten' }, h('a', { href: `#/duyet/${t.id}${t.trang_thai === 'se_nop' ? '?loc=se_nop' : t.trang_thai === 'giu' ? '?loc=giu' : ''}` }, t.cong_ty || 'Chưa rõ công ty'), h('span', { class: 'nho' }, t.tieu_de)),
    h('div', { class: 'han-khop' }, dayDau(t.dem), h('span', { class: 'nho' }, TT_TIN[t.trang_thai] ?? '', !t.han_xac_nhan && t.han_nop && ', hạn máy đọc')),
    thuoc(t.con_ngay, { rong: t.trang_thai !== 'se_nop' }));

  function veKho(k) {
    if (!k) return null;
    const so = Math.max(k.dang_cho, k.muc_an_toan);
    const hienO = Math.min(so, 14);
    return h('section', { class: 'kho' }, h('h2', {}, 'Kho hồ sơ đang chờ trả lời'),
      so > 0 && h('div', { class: 'kho-o', role: 'img', 'aria-label': `Đang chờ ${k.dang_cho} nơi, mức an toàn ${k.muc_an_toan}` },
        Array.from({ length: hienO }, (_, i) => h('i', { class: `${i < k.dang_cho ? 'day-o' : ''} ${i === k.muc_an_toan - 1 ? 'muc' : ''}` })), so > hienO && h('span', { class: 'nho' }, `+${so - hienO}`)),
      h('p', {}, k.cau));
  }

  /* ---------- Phần dưới: đã gửi, đã đăng, phản hồi ---------- */
  function veDuoi() {
    if (!dg) return;
    const so = { gui: dg.don.length, dang: dg.bai_dang.length };
    thay(thanh, XEM.map(([id, ten]) => h('a', { href: `#/dang?xem=${id}`, 'aria-current': id === xem && 'true' }, ten, so[id] > 0 && h('span', { class: 'so' }, ` ${so[id]}`))),
      h('span', { class: 'day' }),
      xem === 'gui' && nut('Ghi nơi đã gửi', () => hopDaGui(null, taiHet), { bieu: 'them' }),
      xem === 'dang' && nut('Ghi nơi đã đăng', () => hopBai(null), { bieu: 'them' }));
    thay(oDuoi, xem === 'gui' ? veDon() : xem === 'dang' ? veBai() : vePhanHoi());
  }

  function veDon() {
    if (!dg.don.length) return trong('Chưa ghi nơi nào', 'Gửi hồ sơ xong, bấm Đã gửi ở tin đó. Nơi gửi ngoài app thì ghi tay ở đây.');
    const THU_TU = { phong_van: 0, nhan: 1, dang_cho: 2, im_lang: 3, tu_choi: 4, rut: 5 };
    const ds = [...dg.don].sort((a, b) => THU_TU[a.trang_thai] - THU_TU[b.trang_thai] || (a.gui_ngay < b.gui_ngay ? 1 : -1));
    return h('ul', { class: 'don-ds' }, ds.map(dongDon));
  }
  const ngayHoi = (d) => {
    if (d.trang_thai !== 'dang_cho' || d.tra_loi_ngay || d.hoi_lai_xong || !d.hoi_lai_ngay) return null;
    const n = cach(kho.hom_nay, d.hoi_lai_ngay);
    return n <= 0 ? h('strong', {}, 'tới ngày hỏi lại') : `hỏi lại ${ngan(d.hoi_lai_ngay)}`;
  };
  function dongDon(d) {
    const moRa = moDon.has(d.id);
    const doi = (tt) => async (e) => {
      const cu = d.trang_thai;
      const moi = await ban(e.currentTarget, null, () => sua(`/api/don/${d.id}`, { trang_thai: tt }));
      if (!moi) return;
      await taiHet();
      bao(`${d.cong_ty}: ${DON[tt].toLowerCase()}`, { nut: [
        tt === 'phong_van' && ['Ghi ngày hẹn', () => hopSuKien(d, 'phong_van')],
        ['Hoàn tác', () => sua(`/api/don/${d.id}`, { trang_thai: cu }).then(taiHet).catch(baoLoi)]].filter(Boolean) });
    };
    const mot = { dang_cho: ['phong_van', 'tu_choi'], im_lang: ['phong_van', 'tu_choi'], phong_van: ['nhan', 'tu_choi'] }[d.trang_thai] ?? [];
    const CHU = { phong_van: 'Họ mời phỏng vấn', tu_choi: 'Họ từ chối', nhan: 'Được nhận', dang_cho: 'Vẫn đang chờ', im_lang: 'Coi như im lặng', rut: 'Mình rút hồ sơ' };
    const id = `don-${d.id}`;
    return h('li', { class: `don ${d.trang_thai}`, 'data-don': d.id },
      h('div', { class: 'don-dong' },
        h('button', { type: 'button', class: 'don-mo', 'aria-expanded': String(moRa), 'aria-controls': id, 'aria-label': `Chi tiết ${d.cong_ty}`, onclick: () => {
          if (moRa) moDon.delete(d.id);
          else moDon.add(d.id);
          const moi = dongDon(d);
          document.querySelector(`[data-don="${d.id}"]`).replaceWith(moi);
          moi.querySelector('.don-mo').focus();
        } }, bt('mo_rong')),
        h('span', { class: 'don-ngay so' }, ngan(d.gui_ngay)),
        h('div', { class: 'don-ten' }, h('strong', {}, d.cong_ty), h('span', { class: 'nho' }, [d.vi_tri, d.kenh, d.ban_cv].filter(Boolean).join(' · '))),
        h('div', { class: 'don-tt' }, h('span', { class: `don-nhan ${d.trang_thai}` }, DON[d.trang_thai]), h('span', { class: 'nho' }, ngayHoi(d) ?? (d.tra_loi_ngay ? `trả lời ${ngan(d.tra_loi_ngay)}` : `đã ${cach(d.gui_ngay, kho.hom_nay)} ngày`))),
        h('div', { class: 'don-nut' }, mot.map((tt) => nut(CHU[tt], doi(tt), { kieu: 'nhe' })),
          thaXuong(h('button', { type: 'button', class: 'nut bieu', 'aria-label': `Việc khác với ${d.cong_ty}` }, bt('ba_cham')), () => [
            ...['dang_cho', 'im_lang', 'rut', 'phong_van', 'nhan', 'tu_choi'].filter((t) => t !== d.trang_thai && !mot.includes(t)).map((t) => ['gui', CHU[t], () => doi(t)({ currentTarget: h('button') })]),
            d.trang_thai === 'dang_cho' && ['thu', 'Soạn câu hỏi lại', () => hopHoiLai(d, taiHet)],
            ['them', 'Ghi thêm một việc', () => hopSuKien(d)],
            ['chinh', 'Sửa', () => hopSuaDon(d)],
            ...(d.hoi_lai_ngay && !d.hoi_lai_xong ? mucLich('hoi-lai', d.id) : []),
            ['dong', 'Xoá', async () => {
              if (!(await hoi(`Xoá ${d.cong_ty} khỏi danh sách đã gửi?`, 'Các mốc đã ghi của nơi này cũng mất. Tin tuyển vẫn còn, quay về mục Sẽ nộp.', 'Xoá'))) return;
              xoa(`/api/don/${d.id}`).then(taiHet).then(() => bao('Đã xoá.')).catch(baoLoi);
            }],
          ]))),
      h('div', { class: 'don-than', id, hidden: !moRa },
        h('ol', { class: 'dong-tg' }, [...(d.su_kien.some((s) => s.loai === 'gui') ? [] : [{ ngay: d.gui_ngay, loai: 'gui', ghi_chu: '' }]), ...d.su_kien].map((s) => h('li', {},
          h('span', { class: 'so' }, ngan(s.ngay)), h('span', {}, SK[s.loai] ?? s.loai, s.ghi_chu && h('span', { class: 'nhat' }, `: ${s.ghi_chu}`)),
          s.id && s.loai !== 'gui' && h('button', { type: 'button', class: 'xoa-nho', 'aria-label': `Xoá mốc ${SK[s.loai] ?? ''} ${ngan(s.ngay)}`, onclick: () => xoa(`/api/don/${d.id}/su-kien/${s.id}`).then(taiHet).catch(baoLoi) }, bt('dong'))))),
        d.ghi_chu && h('p', { class: 'xuong-dong' }, d.ghi_chu),
        h('div', { class: 'cum thua' }, chuNut('Ghi thêm một việc', () => hopSuKien(d)), chuNut('Sửa', () => hopSuaDon(d)), d.tin_id && h('a', { href: `#/duyet/${d.tin_id}?loc=da_nop` }, 'Xem tin'))));
  }

  function hopSuKien(d, loai = 'tra_loi') {
    const CHON = [['tra_loi', 'Họ trả lời'], ['phong_van', 'Hẹn phỏng vấn'], ['thu_tu_dong', 'Thư tự động'], ['hoi_lai', 'Mình hỏi lại'], ['ghi_chu', 'Ghi chú']];
    const chon = h('select', { class: 'nhap' }, CHON.map(([v, t]) => h('option', { value: v, selected: v === loai }, t)));
    const cho = h('div');
    let ngay;
    // Phỏng vấn là ngày hẹn sắp tới, mọi chuyện khác đã xảy ra: gõ thiếu năm thì đoán về hai phía khác nhau.
    const doiNgay = () => {
      const hen = chon.value === 'phong_van';
      ngay = oNgay({ gia: hen ? null : kho.hom_nay, huong: hen ? 'toi' : 'lui', toiDa: hen ? null : kho.hom_nay, nhan: hen ? 'Ngày hẹn' : 'Ngày' });
      thay(cho, oDai(hen ? 'Hẹn ngày nào' : 'Ngày', ngay.el));
    };
    chon.addEventListener('change', doiNgay);
    doiNgay();
    const gc = nhap({ rows: 3, placeholder: 'ví dụ: 9 giờ, qua Teams, gặp trưởng phòng kho' });
    hop(d.cong_ty, [h('div', { class: 'luoi hai' }, o('Chuyện gì', chon), cho), o('Ghi chú', gc)], {
      chan: (dong) => nut('Lưu', (e) => {
        if (!ngay.hopLe() || !ngay.lay()) return ngay.chu.focus();
        ban(e.currentTarget, 'Đang lưu…', async () => {
          await gui(`/api/don/${d.id}/su-kien`, { loai: chon.value, ngay: ngay.lay(), ghi_chu: gc.value });
          dong();
          moDon.add(d.id);
          await taiHet();
          bao('Đã ghi.', { lau: 2500 });
        });
      }, { kieu: 'chinh' }),
    });
  }
  function hopSuaDon(d) {
    const f = { cong_ty: nhap({ value: d.cong_ty }), vi_tri: nhap({ value: d.vi_tri }), kenh: nhap({ value: d.kenh }), ban_cv: nhap({ value: d.ban_cv }), ghi_chu: nhap({ rows: 3, value: d.ghi_chu }) };
    const g = oNgay({ gia: d.gui_ngay, huong: 'lui', toiDa: kho.hom_nay, nhan: 'Ngày gửi' });
    const hl = oNgay({ gia: d.hoi_lai_ngay, huong: 'toi', nhan: 'Ngày hỏi lại' });
    hop('Sửa nơi đã gửi', [h('div', { class: 'luoi hai' }, o('Công ty', f.cong_ty), o('Vị trí', f.vi_tri), oDai('Ngày gửi', g.el), oDai('Ngày hỏi lại', hl.el), o('Gửi qua', f.kenh), o('Bản CV', f.ban_cv)), o('Ghi chú', f.ghi_chu)], {
      chan: (dong) => nut('Lưu', (e) => {
        if (!g.hopLe() || !g.lay()) return g.chu.focus();
        if (!hl.hopLe()) return hl.chu.focus();
        const than = { ...Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value])), gui_ngay: g.lay() };
        if (hl.lay() !== d.hoi_lai_ngay) than.hoi_lai_ngay = hl.lay();
        ban(e.currentTarget, 'Đang lưu…', async () => { await sua(`/api/don/${d.id}`, than); dong(); await taiHet(); });
      }, { kieu: 'chinh' }),
    });
  }

  /* ---------- Đã đăng ---------- */
  const LOAI_BAI = { ho_so: 'Hồ sơ trên trang việc làm', bai_viet: 'Bài tìm việc' };
  function veBai() {
    const dau = h('p', { class: 'nhat doan' }, 'Chỗ bạn để hồ sơ hoặc bài tìm thực tập cho người ta tự tìm tới. Không tính chung với nơi đã gửi, vì không biết bao nhiêu người đã đọc.');
    if (!dg.bai_dang.length) return [dau, trong('Chưa ghi chỗ nào', 'Hồ sơ trên trang việc làm, bài trong nhóm, đều ghi được ở đây.')];
    return [dau, h('ul', { class: 'bai-ds' }, dg.bai_dang.map((b) => {
      const tuoi = cach(b.lam_moi_ngay ?? b.dang_ngay, kho.hom_nay);
      return h('li', { class: !b.dang_mo && 'da-dong' },
        h('div', { class: 'bai-ten' }, h('strong', {}, b.link ? h('a', { href: b.link }, b.nen_tang) : b.nen_tang), h('span', { class: 'nho' }, `${LOAI_BAI[b.loai] ?? ''}, đăng ${hien(b.dang_ngay)}`)),
        h('div', {}, !b.dang_mo ? 'Đã đóng' : [b.lam_moi_ngay ? `Làm mới ${ngan(b.lam_moi_ngay)}` : 'Chưa làm mới lần nào', h('span', { class: 'nho khoi' }, !tuoi ? 'hôm nay' : b.lam_moi_ngay ? `${tuoi} ngày trước` : `để đó ${tuoi} ngày rồi`)]),
        h('div', {}, h('strong', { class: 'so' }, String(b.so_lien_he ?? b.lien_he.length)), ' người liên hệ', b.lien_he.length > 0 && h('ul', { class: 'nho' }, b.lien_he.map((l) => h('li', {}, h('span', {}, `${ngan(l.ngay)} ${l.ai || 'không rõ ai'}${l.ghi_chu ? `: ${l.ghi_chu}` : ''}`), h('button', { type: 'button', class: 'xoa-nho', 'aria-label': `Xoá liên hệ ${l.ai || 'không rõ ai'} ngày ${ngan(l.ngay)}`, onclick: () => xoa(`/api/bai-dang/${b.id}/lien-he/${l.id}`).then(taiDang).catch(baoLoi) }, bt('dong')))))),
        h('div', { class: 'don-nut' }, b.dang_mo ? nut('Vừa làm mới', (e) => ban(e.currentTarget, null, () => sua(`/api/bai-dang/${b.id}`, { lam_moi_ngay: kho.hom_nay }).then(taiDang)), { kieu: 'nhe' }) : null, nut('Có người liên hệ', () => hopLienHe(b), { kieu: 'nhe' }),
          thaXuong(h('button', { type: 'button', class: 'nut bieu', 'aria-label': `Việc khác với ${b.nen_tang}` }, bt('ba_cham')), () => [
            ['chinh', 'Sửa', () => hopBai(b)],
            ['dong', b.dang_mo ? 'Đánh dấu đã đóng' : 'Mở lại', () => sua(`/api/bai-dang/${b.id}`, { dang_mo: !b.dang_mo }).then(taiDang).catch(baoLoi)],
            ['dong', 'Xoá', async () => { if (await hoi(`Xoá ${b.nen_tang}?`, 'Những người đã liên hệ từ chỗ này cũng mất khỏi danh sách.', 'Xoá')) xoa(`/api/bai-dang/${b.id}`).then(taiDang).catch(baoLoi); }],
          ])));
    }))];
  }
  function hopBai(b) {
    const f = { nen_tang: nhap({ value: b?.nen_tang ?? '', placeholder: 'ví dụ: TopCV, nhóm Thực tập Logistics' }), link: nhap({ value: b?.link ?? '', inputmode: 'url', placeholder: 'https://' }), ghi_chu: nhap({ rows: 2, value: b?.ghi_chu ?? '' }) };
    const loai = chonMot('Loại', [['ho_so', 'Hồ sơ'], ['bai_viet', 'Bài viết']], b?.loai ?? 'ho_so');
    const ngay = oNgay({ gia: b?.dang_ngay ?? kho.hom_nay, huong: 'lui', toiDa: kho.hom_nay, nhan: 'Ngày đăng' });
    hop(b ? 'Sửa nơi đã đăng' : 'Ghi nơi đã đăng', [h('div', { class: 'luoi hai' }, o('Đăng ở đâu', f.nen_tang), oDai('Loại', loai.el), oDai('Ngày đăng', ngay.el), o('Link', f.link)), o('Ghi chú', f.ghi_chu)], {
      chan: (dong) => nut('Lưu', (e) => {
        if (!f.nen_tang.value.trim()) return f.nen_tang.focus();
        if (!ngay.hopLe() || !ngay.lay()) return ngay.chu.focus();
        const than = { nen_tang: f.nen_tang.value, loai: loai.lay(), dang_ngay: ngay.lay(), link: f.link.value, ghi_chu: f.ghi_chu.value };
        ban(e.currentTarget, 'Đang lưu…', async () => { await (b ? sua(`/api/bai-dang/${b.id}`, than) : gui('/api/bai-dang', than)); dong(); await taiDang(); });
      }, { kieu: 'chinh' }),
    });
  }
  function hopLienHe(b) {
    const ai = nhap({ placeholder: 'tên công ty hoặc người liên hệ' });
    const gc = nhap({ rows: 2 });
    const ngay = oNgay({ gia: kho.hom_nay, huong: 'lui', toiDa: kho.hom_nay, nhan: 'Ngày' });
    hop(`Có người liên hệ từ ${b.nen_tang}`, [h('div', { class: 'luoi hai' }, o('Ai', ai), oDai('Ngày', ngay.el)), o('Họ nói gì', gc)], {
      chan: (dong) => nut('Lưu', (e) => {
        if (!ngay.hopLe() || !ngay.lay()) return ngay.chu.focus();
        ban(e.currentTarget, 'Đang lưu…', async () => { await gui(`/api/bai-dang/${b.id}/lien-he`, { ngay: ngay.lay(), ai: ai.value, ghi_chu: gc.value }); dong(); await taiDang(); });
      }, { kieu: 'chinh' }),
    });
  }

  /* ---------- Phản hồi ---------- */
  function vePhanHoi() {
    const t = dg.thong_ke;
    if (!t?.da_gui) return trong('Chưa có gì để đếm', 'Ghi nơi đầu tiên bạn đã gửi, phần này sẽ đếm giúp.');
    const nhom = (d) => (d.trang_thai === 'dang_cho' && d.tra_loi_ngay ? 'tra_loi' : d.trang_thai);
    const LOAI = [['phong_van', 'mời phỏng vấn'], ['nhan', 'nhận'], ['tra_loi', 'đã trả lời, chưa có kết quả'], ['tu_choi', 'từ chối'], ['dang_cho', 'đang chờ'], ['im_lang', 'im lặng'], ['rut', 'mình rút']];
    const THU = LOAI.map(([k]) => k);
    const o1 = [...dg.don].sort((a, b) => THU.indexOf(nhom(a)) - THU.indexOf(nhom(b)));
    const bang = (ten, ds) => ds?.length > 0 && h('section', {}, h('h3', {}, ten), h('ul', { class: 'dem-ds' }, ds.map((x) => h('li', {}, h('span', {}, x.ten),
      h('span', { class: 'dem-o', 'aria-hidden': 'true' }, Array.from({ length: Math.min(x.da_gui, 24) }, (_, i) => h('i', { class: i < x.da_tra_loi && 'tl' })), x.da_gui > 24 && '…'),
      h('span', { class: 'nhat' }, h('b', { class: 'so' }, `${x.da_tra_loi}/${x.da_gui}`), ' trả lời')))));
    return h('div', { class: 'phan-hoi' },
      h('p', { class: 'ph-cau' }, t.cau),
      h('div', { class: 'ph-o', 'aria-hidden': 'true' }, o1.slice(0, 80).map((d) => h('i', { class: nhom(d), title: `${d.cong_ty}: ${DON[d.trang_thai]}` }))),
      h('ul', { class: 'ph-chu' }, LOAI.map(([k, ten]) => { const n = dg.don.filter((d) => nhom(d) === k).length; return n > 0 && h('li', {}, h('i', { class: k }), h('b', { class: 'so' }, String(n)), ` ${ten}`); })),
      t.phan_tram !== null && t.phan_tram !== undefined
        ? h('p', {}, h('strong', {}, `Khoảng ${t.phan_tram}% trả lời`), t.phan_tram_khoang && ` (từ ${t.phan_tram_khoang[0]} tới ${t.phan_tram_khoang[1]}%)`, t.du_ngay && `, tính trên ${t.du_ngay} nơi đã gửi đủ lâu.`)
        : h('p', { class: 'nhat' }, 'Chưa tính phần trăm. Đủ khoảng 20 nơi đã gửi đủ lâu thì con số mới đáng tin.'),
      h('div', { class: 'ph-hai' }, bang('Theo nguồn tin', t.theo_nguon), bang('Theo bản CV', t.theo_ban_cv)),
      h('p', { class: 'nhat' }, t.lien_he_tu_bai_dang ? `Ngoài ra có ${t.lien_he_tu_bai_dang} người tự liên hệ từ chỗ bạn đã đăng.` : 'Chưa có ai tự liên hệ từ chỗ bạn đã đăng.'));
  }

  function capNhat(d) {
    xem = XEM.some(([id]) => id === d.hoi.xem) ? d.hoi.xem : 'gui';
    if (/^\d+$/.test(d.hoi.don ?? '')) moDon.add(Number(d.hoi.don));
    veDuoi();
    if (d.hoi.don) vo.querySelector(`[data-don="${Number(d.hoi.don)}"]`)?.scrollIntoView({ block: 'center' });
    else if (d.hoi.xem && dg) thanh.scrollIntoView({ block: 'nearest' });
  }
  taiNay();
  taiDang().then(() => capNhat(duong));
  return { capNhat };
}
