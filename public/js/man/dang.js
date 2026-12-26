import { h, thay, bt } from '../dom.js';
import { lay, gui, sua, xoa, kho } from '../goi.js';
import { hien, ngan, thu, cach } from '../ngay.js';
import { dayDau, hanTron, nhanTron, nut, chuNut, thaXuong, bao, ban, baoLoi, tai, trong, loiKhung, hop, hoi, o, oDai, oNgay, nhap, chonMot } from '../khung.js';
import { hopHoiLai, hopDaGui, mucLich } from '../viec-tin.js';

/** Trạng thái một nơi đã gửi: [chữ, màu nhãn] */
const DON = { dang_cho: ['Đang chờ', ''], phong_van: ['Mời phỏng vấn', 'tot'], nhan: ['Được nhận', 'tot'], tu_choi: ['Từ chối', 'im'], im_lang: ['Im lặng', 'im'], rut: ['Bạn đã rút', 'im'] };
const SK = { gui: 'Gửi hồ sơ', hoi_lai: 'Bạn hỏi lại', thu_tu_dong: 'Thư trả lời tự động', tra_loi: 'Họ trả lời', phong_van: 'Hẹn phỏng vấn', nhan: 'Được nhận', tu_choi: 'Họ từ chối', im_lang: 'Coi như im lặng', tu_im_lang: 'Quá lâu chưa trả lời', cho_tiep: 'Vẫn chờ', rut: 'Bạn rút hồ sơ', ghi_chu: 'Ghi chú' };
const XEM = [['gui', 'Đã gửi'], ['dang', 'Đã đăng'], ['phan-hoi', 'Phản hồi']];
const thuHoa = (d) => thu(d).replace(/^./, (c) => c.toLowerCase());
const sapToi = (n) => (n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : `Còn ${n} ngày`);
const doDay = (phan, kieu = '') => h('span', { class: `do-day ${kieu}`, 'aria-hidden': 'true', '--phan': `${Math.round(Math.min(1, phan) * 100)}%` }, h('i'));

export function mo({ vo, duong, signal }) {
  let xem = 'gui';
  let moDon = new Set();
  let hn = null;
  let dg = null;
  let tinChinh = null;
  let hienHet = false;
  const oNay = h('section', { class: 'nay', 'aria-label': 'Việc nên làm hôm nay' });
  const oBen = h('aside', { class: 'ben', 'aria-label': 'Phỏng vấn, hỏi lại và số nơi đang chờ' });
  const oTin = h('div', { class: 'cho-nop' });
  const thanh = h('div', { class: 'td-thanh' });
  const oDuoi = h('div');
  const oTheoDoi = h('section', { class: 'theo-doi', 'aria-labelledby': 'td-ten', hidden: true }, h('h2', { id: 'td-ten' }, 'Theo dõi hồ sơ'), thanh, oDuoi);
  const luoi = h('div', { class: 'luoi-nay' }, oNay, oBen, oTin);
  thay(vo, h('div', { class: 'trang' }, luoi, oTheoDoi));

  async function taiHet() {
    if (!hn) thay(oNay, tai(3));
    const [a, b] = await Promise.allSettled([lay('/api/hom-nay', signal), lay('/api/dang', signal)]);
    if (signal.aborted) return;
    if (b.status === 'fulfilled') dg = b.value;
    if (a.status === 'fulfilled') {
      hn = a.value;
      const { tin_id } = hn.viec_chinh;
      tinChinh = !tin_id || hn.viec_chinh.loai === 'phong_van' ? null : [...hn.cho_nop, ...hn.sap_het_han].find((t) => t.id === tin_id) ?? (await lay(`/api/tin/${tin_id}`, signal).then((r) => r.tin, () => null));
      if (signal.aborted) return;
      veNay();
      veBen();
      veTin();
    } else {
      // Cả trang hỏng thì báo một lần thôi.
      thay(oNay, loiKhung(a.reason, taiHet));
      thay(oBen);
      thay(oTin);
    }
    oTheoDoi.hidden = !dg && a.status !== 'fulfilled';
    if (b.status === 'fulfilled') veDuoi();
    else if (a.status === 'fulfilled') thay(oDuoi, loiKhung(b.reason, taiHet));
  }
  const taiDang = async () => {
    dg = await lay('/api/dang', signal);
    veDuoi();
  };

  /* ---------- Việc nên làm hôm nay ---------- */
  const diToi = (v) => ({ khai: v.nut === 'Dán CV' ? '#/cv?dan=1' : '#/cv?lich=1', phong_van: `#/duyet/${v.tin_id}`, gom: '#/gom', nop: `#/duyet/${v.tin_id}?loc=se_nop&thu=1`, xem: v.tin_id ? `#/duyet/${v.tin_id}` : '#/duyet' }[v.loai]);
  /** Người mới tinh: chưa khai xong hoặc chưa có tin nào, và chưa gửi hồ sơ ở đâu. */
  const moiTinh = () => !dg?.don.length && !hn.cho_nop.length && (hn.viec_chinh.loai === 'khai' || hn.viec_chinh.tieu_de === 'Chưa có tin nào');

  function veNay() {
    const v = hn.viec_chinh;
    luoi.classList.toggle('moi-tinh', moiTinh());
    if (moiTinh()) return veBaBuoc(v);
    // Câu về số nơi đang chờ đã có thẻ riêng bên cạnh, không nói hai lần.
    const moTa = (v.mo_ta ?? '').replace(hn.kho.cau, '').trim();
    const viec = { phong_van: 'phỏng vấn', nop: 'nộp hồ sơ', xem: v.tin_id ? 'xem tin này' : '' }[v.loai];
    const cuaDon = () => dg?.don.find((x) => x.id === v.don_id);
    const nutChinh = !v.nut ? null : v.chua_hen
      ? nut(v.nut, () => (cuaDon() ? hopPhongVan(cuaDon()) : (location.hash = `#/dang?xem=gui&don=${v.don_id}`)), { kieu: 'chinh to', bieu: 'lich' })
      : v.loai === 'hoi_lai'
      ? nut(v.nut, () => {
        const d = [...hn.hoi_lai, ...(dg?.don ?? [])].find((x) => x.id === v.don_id);
        if (d) hopHoiLai(d, taiHet);
        else location.hash = `#/dang?xem=gui&don=${v.don_id}`;
      }, { kieu: 'chinh to' })
      : h('a', { class: 'nut chinh to', href: diToi(v) }, v.nut);
    thay(oNay,
      h('h1', { tabindex: '-1' }, `Chào bạn, hôm nay là ${thuHoa(kho.hom_nay)} ${ngan(kho.hom_nay)}`),
      h('div', { class: 'viec-nay' },
        h('div', { class: 'vn-dau' }, h('p', {}, `Việc nên làm hôm nay${viec ? `: ${viec}` : ''}`), tinChinh && hanTron(tinChinh.con_ngay, tinChinh.toi_khi_du)),
        h('h2', {}, tinChinh ? tinChinh.tieu_de || 'Tin chưa rõ vị trí' : v.tieu_de),
        tinChinh && h('p', { class: 'vn-cty' }, tinChinh.cong_ty || 'Chưa rõ công ty'),
        (moTa || v.loai === 'nghi') && h('p', { class: 'vn-mo-ta' }, moTa || 'Không có việc gì gấp. App sẽ nhắc khi có tin sắp hết hạn hoặc tới ngày hỏi lại.'),
        nutChinh && h('div', { class: 'nay-nut' }, nutChinh, v.loai === 'nop' && h('a', { class: 'nut to', href: `#/duyet/${v.tin_id}?loc=se_nop` }, 'Xem lại tin'))));
  }

  function veBaBuoc(v) {
    const dang = v.loai === 'gom' ? 2 : 1;
    const BUOC = [
      ['Cho app biết về bạn', 'Khai lịch đi làm và dán CV, để app biết tin nào hợp với bạn.', '#/cv', 'Mở phần CV'],
      ['Tìm tin thực tập', 'App tìm trên các trang tuyển dụng. Bạn cũng có thể dán một tin mình đã thấy.', '#/gom', 'Mở phần Gom'],
      ['Chọn nơi để nộp', 'Xem từng tin hợp với bạn tới đâu, rồi để app ghép sẵn thư cho bạn gửi.', '#/duyet', 'Mở phần Duyệt'],
    ];
    thay(oNay,
      h('h1', { tabindex: '-1' }, 'Chào bạn, mình bắt đầu bằng ba bước'),
      h('p', { class: 'nhat' }, 'Làm lần lượt từng bước. Sau đó, trang này sẽ cho bạn biết mỗi ngày nên làm gì.'),
      h('ol', { class: 'ba-buoc' }, BUOC.map(([ten, chu, di, chuDi], i) => {
        const so = i + 1;
        if (so === dang) return h('li', { class: 'viec-nay', 'aria-current': 'step' },
          h('div', { class: 'vn-dau' }, h('p', {}, `Bước ${so}${v.nut === 'Dán CV' ? ', còn một việc nữa' : ', làm ngay bây giờ'}`)),
          h('h2', {}, so === 1 ? v.tieu_de : ten), h('p', { class: 'vn-mo-ta' }, so === 1 ? v.mo_ta : chu),
          h('div', { class: 'nay-nut' }, h('a', { class: 'nut chinh to', href: diToi(v) }, v.nut)));
        return h('li', { class: 'tam' },
          h('div', { class: 'vn-dau' }, h('p', { class: 'nhat' }, `Bước ${so}`), so < dang && nhanTron('Đã xong', 'tot', 'dau')),
          h('h2', {}, ten), h('p', { class: 'nhat' }, chu), h('a', { class: 'bb-di', href: di }, chuDi));
      })));
  }

  /* ---------- Cột bên: phỏng vấn, hỏi lại, số nơi đang chờ ---------- */
  function veBen() {
    const hoiLai = hn.hoi_lai.filter((d) => d.id !== hn.viec_chinh.don_id);
    const cuaDon = (id) => dg?.don.find((d) => d.id === id);
    // Nơi mới mời đang nằm ở thẻ việc chính thì khỏi lặp ở đây.
    const pv = hn.sap_phong_van.filter((p) => !(p.chua_hen && hn.viec_chinh.chua_hen && p.don_id === hn.viec_chinh.don_id));
    thay(oBen,
      pv.length > 0 && h('section', { class: 'tam pv' }, h('h2', {}, 'Sắp phỏng vấn'), h('ul', {}, pv.map((p) => p.chua_hen
        ? h('li', {}, h('strong', {}, p.cong_ty), h('p', {}, 'Họ vừa mời bạn hôm nay. Biết ngày hẹn thì ghi vào để app nhắc.'), nut('Ghi ngày hẹn', () => hopPhongVan(cuaDon(p.don_id)), { bieu: 'lich' }))
        : h('li', {},
          h('div', { class: 'pv-ngay' }, h('strong', {}, `${thu(p.ngay)}, ${hien(p.ngay)}`), nhanTron(sapToi(p.con_ngay), p.con_ngay <= 1 ? 'gap' : p.con_ngay <= 3 ? 'chu-y' : '')),
          h('p', {}, h('strong', {}, p.cong_ty), p.vi_tri && h('span', { class: 'khoi' }, p.vi_tri), p.ghi_chu && h('span', { class: 'khoi nhat' }, p.ghi_chu)),
          p.su_kien_id && thaXuong(h('button', { type: 'button', class: 'nut', 'aria-label': `Thêm phỏng vấn ${p.cong_ty} vào lịch` }, bt('lich'), 'Thêm vào lịch'), () => mucLich('phong-van', p.su_kien_id), { trai: true }))))),
      hoiLai.length > 0 && h('section', { class: 'tam hl' }, h('h2', {}, 'Nên hỏi lại'), h('ul', {}, hoiLai.map((d) => h('li', {},
        h('div', {}, h('strong', {}, d.cong_ty), h('span', { class: 'khoi nho' }, `Gửi ${ngan(d.gui_ngay)}, ${cach(d.gui_ngay, kho.hom_nay)} ngày chưa trả lời`)), nut('Hỏi lại', () => hopHoiLai(d, taiHet), { 'aria-label': `Hỏi lại ${d.cong_ty}` }))))),
      !moiTinh() && veKho(hn.kho));
  }

  function veKho(k) {
    const pv = dg?.don.filter((d) => d.trang_thai === 'phong_van').length ?? 0;
    const duocNhan = !k.can_them && k.dang_cho < k.muc_an_toan;
    const cau = duocNhan ? k.cau
      : !k.dang_cho ? `Chưa có nơi nào đang chờ trả lời${k.muc_an_toan ? `, nên có khoảng ${k.muc_an_toan}` : ''}.`
        : k.can_them ? `Đang chờ ${k.dang_cho} nơi trả lời, nên có khoảng ${k.muc_an_toan}.` : `Đang chờ ${k.dang_cho} nơi trả lời, vậy là đủ.`;
    return h('section', { class: 'tam kho' }, h('h2', {}, 'Hồ sơ đang chờ'),
      h('p', {}, cau),
      !duocNhan && k.muc_an_toan > 0 && h('div', { class: 'kho-do' }, doDay(k.dang_cho / k.muc_an_toan, k.can_them ? '' : 'du'), k.can_them > 0 && h('span', { class: 'so', 'aria-hidden': 'true' }, `${k.dang_cho}/${k.muc_an_toan}`)),
      h('p', { class: 'nho' }, [pv > 0 && `Tính cả ${pv} nơi đã mời phỏng vấn.`, k.can_them > 0 && `Gửi thêm ${k.can_them} nơi để không phải trông vào một chỗ.`].filter(Boolean).join(' ')),
      k.can_them > 0 && h('a', { class: 'nho', href: '#/cai-dat' }, `Đổi con số ${k.muc_an_toan} này`));
  }

  /* ---------- Tin chờ nộp ---------- */
  function veTin() {
    const dong = new Map();
    for (const t of [...hn.cho_nop, ...hn.sap_het_han]) if (t.id !== tinChinh?.id && !dong.has(t.id)) dong.set(t.id, t);
    const cac = [...dong.values()].sort((a, b) => (a.con_ngay ?? 1e6) - (b.con_ngay ?? 1e6));
    const ds = cac.filter((t) => t.trang_thai !== 'moi');
    // Tin chưa xem mà sắp hết hạn: nhắc vài tin, đừng để lấn mất những tin đã quyết nộp.
    const chuaXem = cac.filter((t) => t.trang_thai === 'moi');
    const vuaDu = hienHet || ds.length <= 6 ? ds : ds.slice(0, 5);
    const dangNop = hn.viec_chinh.loai === 'nop';
    if (moiTinh() && !cac.length) return thay(oTin);
    thay(oTin,
      (ds.length > 0 || !moiTinh()) && h('section', { class: 'tam' },
        h('div', { class: 'tam-dau' }, h('h2', {}, dangNop && ds.length ? 'Các tin khác chờ bạn nộp' : 'Tin chờ bạn nộp'), ds.length > 1 && h('span', { class: 'nho' }, 'Gần hạn xếp trước')),
        ds.length ? h('ul', { class: 'tin-ds' }, vuaDu.map(dongTin))
          : h('p', { class: 'nhat' }, dangNop ? 'Ngoài tin ở trên thì không còn tin nào. ' : 'Chưa có tin nào. ', 'Khi xem tin ở phần ', h('a', { href: '#/duyet' }, 'Duyệt'), ', bấm “Sẽ nộp” thì tin đó nằm ở đây kèm hạn.'),
        vuaDu.length < ds.length && chuNut(`Hiện thêm ${ds.length - vuaDu.length} tin`, () => {
          hienHet = true;
          veTin();
          oTin.querySelectorAll('.tin-ds a')[vuaDu.length]?.focus();
        })),
      chuaXem.length > 0 && h('section', { class: 'tam' },
        h('div', { class: 'tam-dau' }, h('h2', {}, 'Sắp hết hạn mà bạn chưa xem'), chuaXem.length > 3 && h('a', { href: '#/duyet?sap=han' }, 'Xem hết theo hạn')),
        h('ul', { class: 'tin-ds' }, chuaXem.slice(0, 3).map(dongTin))));
  }
  const dongTin = (t) => h('li', {},
    h('div', { class: 'tin-ten' },
      h('a', { href: `#/duyet/${t.id}${t.trang_thai === 'se_nop' ? '?loc=se_nop' : t.trang_thai === 'giu' ? '?loc=giu' : ''}` }, t.tieu_de || 'Tin chưa rõ vị trí'),
      h('span', { class: 'nho' }, t.cong_ty || 'Chưa rõ công ty')),
    h('div', { class: 'tin-han' }, hanTron(t.con_ngay, t.toi_khi_du), !t.han_xac_nhan && t.han_nop && h('span', { class: 'nho' }, 'App tự đọc, chưa chắc')),
    h('div', { class: 'tin-khop' }, dayDau(t.dem), t.trang_thai === 'giu' && h('span', { class: 'nho' }, 'Bạn đang giữ lại xem sau')));

  /* ---------- Theo dõi hồ sơ: đã gửi, đã đăng, phản hồi ---------- */
  function veDuoi() {
    if (!dg) return;
    const so = { gui: dg.don.length, dang: dg.bai_dang.length };
    thay(thanh,
      h('nav', { class: 'td-tab', 'aria-label': 'Đã gửi, đã đăng, phản hồi' }, XEM.map(([id, ten]) => h('a', { href: `#/dang?xem=${id}`, 'aria-current': id === xem && 'true' }, ten, so[id] > 0 && h('span', { class: 'so' }, String(so[id]))))),
      xem === 'gui' && nut('Ghi nơi đã gửi', () => hopDaGui(null, taiHet), { bieu: 'them' }),
      xem === 'dang' && nut('Ghi nơi đã đăng', () => hopBai(null), { bieu: 'them' }));
    thay(oDuoi, xem === 'gui' ? veDon() : xem === 'dang' ? veBai() : vePhanHoi());
  }

  function veDon() {
    if (!dg.don.length) return h('div', { class: 'tam' }, trong('Bạn chưa ghi nơi nào', 'Nộp qua app thì bấm “Đã gửi rồi” ở tin đó. Nộp ở ngoài thì bấm “Ghi nơi đã gửi”. App sẽ nhắc bạn hỏi lại đúng ngày.'));
    const THU_TU = { phong_van: 0, nhan: 1, dang_cho: 2, im_lang: 3, tu_choi: 4, rut: 5 };
    const ds = [...dg.don].sort((a, b) => THU_TU[a.trang_thai] - THU_TU[b.trang_thai] || (a.gui_ngay < b.gui_ngay ? 1 : -1));
    return h('ul', { class: 'don-ds' }, ds.map(dongDon));
  }
  /** Một câu ngắn dưới nhãn trạng thái: chuyện gì tới, hoặc đã chờ bao lâu. */
  function tiepTheo(d) {
    const daCho = `Đã ${cach(d.gui_ngay, kho.hom_nay)} ngày`;
    if (d.trang_thai === 'dang_cho' && !d.tra_loi_ngay && !d.hoi_lai_xong && d.hoi_lai_ngay) return d.hoi_lai_ngay <= kho.hom_nay ? h('strong', { class: 'toi-ngay' }, 'Nên hỏi lại hôm nay') : `Hỏi lại ngày ${ngan(d.hoi_lai_ngay)}`;
    if (d.trang_thai === 'phong_van') {
      const hen = d.su_kien.filter((s) => s.loai === 'phong_van' && s.ngay > kho.hom_nay)[0];
      if (hen) return `Hẹn ngày ${ngan(hen.ngay)}`;
    }
    return d.tra_loi_ngay ? `Trả lời ngày ${ngan(d.tra_loi_ngay)}` : daCho;
  }

  /** Kết quả họ báo, và chuyện từ phía bạn. */
  const HO_BAO = { phong_van: ['lich', 'Họ mời phỏng vấn', 'Bước sau ghi ngày hẹn để app nhắc'], nhan: ['dau', 'Được nhận', 'Họ đồng ý cho bạn vào thực tập'], tu_choi: ['dong', 'Họ từ chối', 'Chuyển xuống cuối danh sách'] };
  const CHUA_BAO = { dang_cho: 'Vẫn đang chờ', im_lang: 'Coi như im lặng', rut: 'Bạn rút hồ sơ' };
  /** Vẽ lại xong thì nút cũ đã mất, đưa tiêu điểm về đúng hàng vừa đổi. */
  const veHang = (id) => vo.querySelector(`[data-don="${id}"] .don-nut .nut`)?.focus({ preventScroll: true });
  async function doiKetQua(d, tt, dong) {
    const cu = d.trang_thai;
    await sua(`/api/don/${d.id}`, { trang_thai: tt });
    dong();
    await taiHet();
    veHang(d.id);
    bao(`${d.cong_ty}: ${DON[tt][0].toLowerCase()}`, { nut: [
      tt === 'phong_van' && ['Ghi ngày hẹn', () => hopPhongVan(dg.don.find((x) => x.id === d.id) ?? d)],
      ['Hoàn tác', () => sua(`/api/don/${d.id}`, { trang_thai: cu }).then(taiHet).catch(baoLoi)]].filter(Boolean) });
  }
  function hopKetQua(d) {
    const chon = (bieu, ten, phu, lam) => h('li', {}, h('button', { type: 'button', class: 'kq', onclick: lam }, bt(bieu), h('span', {}, h('strong', {}, ten), h('span', { class: 'nho khoi' }, phu))));
    const doi = (tt) => (e) => ban(e.currentTarget, null, () => doiKetQua(d, tt, dong));
    const { dong } = hop('Họ trả lời sao rồi?', [
      h('p', {}, h('strong', {}, d.cong_ty), d.vi_tri && h('span', { class: 'khoi nhat' }, d.vi_tri)),
      h('p', { class: 'cum' }, 'Đang ghi là', nhanTron(...DON[d.trang_thai])),
      h('ul', { class: 'kq-ds' },
        d.trang_thai === 'phong_van' && chon('lich', 'Ghi ngày hẹn phỏng vấn', 'Ngày hẹn đầu tiên, hoặc vòng tiếp theo', () => { dong(); hopPhongVan(d); }),
        Object.entries(HO_BAO).filter(([tt]) => tt !== d.trang_thai).map(([tt, [bieu, ten, phu]]) => chon(bieu, ten, phu, tt === 'phong_van' ? () => { dong(); hopPhongVan(d); } : doi(tt))),
        chon('thu', 'Họ trả lời chuyện khác', 'Hỏi thêm thông tin, hẹn trả lời sau, thư tự động', () => { dong(); hopSuKien(d); })),
      h('div', {}, h('p', { class: 'nho' }, 'Họ chưa trả lời, hoặc bạn đổi ý'), h('div', { class: 'cum kq-khac' }, Object.entries(CHUA_BAO).filter(([tt]) => tt !== d.trang_thai).map(([tt, ten]) => nut(ten, doi(tt))))),
    ]);
  }
  /** Mời phỏng vấn: có ngày hẹn thì ghi luôn, chưa có thì chỉ đổi trạng thái. */
  function hopPhongVan(d) {
    const ngay = oNgay({ huong: 'toi', nhan: 'Ngày hẹn' });
    const gc = nhap({ rows: 2, placeholder: 'ví dụ: 9 giờ, qua Teams, gặp trưởng phòng kho' });
    hop('Hẹn phỏng vấn ngày nào?', [h('p', {}, h('strong', {}, d.cong_ty), d.vi_tri && h('span', { class: 'khoi nhat' }, d.vi_tri)), oDai('Ngày hẹn', ngay.el), o('Ghi chú', gc, 'Giờ, chỗ gặp, cần mang theo gì')], {
      chan: (dong) => [nut('Lưu', (e) => {
        if (!ngay.hopLe() || !ngay.lay()) return ngay.chu.focus();
        ban(e.currentTarget, 'Đang lưu…', async () => {
          const cu = new Set(d.su_kien.map((s) => s.id));
          const r = await gui(`/api/don/${d.id}/su-kien`, { loai: 'phong_van', ngay: ngay.lay(), ghi_chu: gc.value });
          const moi = r.don.su_kien.find((s) => !cu.has(s.id));
          dong();
          await taiHet();
          veHang(d.id);
          bao(`Đã ghi hẹn phỏng vấn ${thuHoa(ngay.lay())} ${hien(ngay.lay())}.`, { nut: moi ? [['Hoàn tác', () => xoa(`/api/don/${d.id}/su-kien/${moi.id}`).then(taiHet).catch(baoLoi)]] : [] });
        });
      }, { kieu: 'chinh' }), d.trang_thai !== 'phong_van' && nut('Chưa có ngày hẹn', (e) => ban(e.currentTarget, 'Đang lưu…', () => doiKetQua(d, 'phong_van', dong)))],
    });
  }

  function dongDon(d) {
    const moRa = moDon.has(d.id);
    const id = `don-${d.id}`;
    const xong = ['nhan', 'tu_choi', 'rut'].includes(d.trang_thai);
    const lichSap = d.su_kien.filter((s) => s.loai === 'phong_van' && s.ngay >= kho.hom_nay).at(-1);
    const lich = (ten, loai, so) => mucLich(loai, so).map(([b, , lam], i) => [b, `${ten} (${i ? 'Google' : 'iPhone, Outlook'})`, lam]);
    return h('li', { class: `tam don ${['tu_choi', 'rut'].includes(d.trang_thai) ? 'xong' : ''}`, 'data-don': d.id },
      h('div', { class: 'don-dong' },
        h('div', { class: 'don-ten' }, h('strong', {}, d.cong_ty), d.vi_tri && h('span', {}, d.vi_tri), h('span', { class: 'nho' }, [`Gửi ${ngan(d.gui_ngay)}${d.kenh ? ` qua ${d.kenh}` : ''}`, d.ban_cv && `bản CV: ${d.ban_cv}`].filter(Boolean).join(', '))),
        h('div', { class: 'don-tt' }, nhanTron(...DON[d.trang_thai]), h('span', { class: 'nho' }, tiepTheo(d))),
        h('div', { class: 'don-nut' },
          nut(xong ? 'Sửa kết quả' : 'Cập nhật kết quả', () => hopKetQua(d), { 'aria-label': `${xong ? 'Sửa' : 'Cập nhật'} kết quả ${d.cong_ty}` }),
          thaXuong(h('button', { type: 'button', class: 'nut bieu nhe', 'aria-label': `Việc khác với ${d.cong_ty}` }, bt('ba_cham')), () => [
            d.trang_thai === 'dang_cho' && ['thu', 'Soạn câu hỏi lại', () => hopHoiLai(d, taiHet)],
            d.tin_id && ['tep', 'Xem lại tin', `#/duyet/${d.tin_id}?loc=da_nop`],
            ['them', 'Ghi thêm một việc', () => hopSuKien(d)],
            ['chinh', 'Sửa thông tin', () => hopSuaDon(d)],
            ...(d.trang_thai === 'phong_van' && lichSap ? lich('Lịch phỏng vấn', 'phong-van', lichSap.id) : d.hoi_lai_ngay && !d.hoi_lai_xong ? lich('Lịch nhắc hỏi lại', 'hoi-lai', d.id) : []),
            ['thung', 'Xoá', async () => {
              if (!(await hoi(`Xoá ${d.cong_ty} khỏi danh sách đã gửi?`, 'Các mốc đã ghi của nơi này cũng mất. Tin tuyển vẫn còn, quay về mục Sẽ nộp.', 'Xoá'))) return;
              xoa(`/api/don/${d.id}`).then(taiHet).then(() => bao('Đã xoá.')).catch(baoLoi);
            }],
          ]),
          h('button', { type: 'button', class: 'nut bieu nhe don-mo', 'aria-expanded': String(moRa), 'aria-controls': id, 'aria-label': `Diễn biến ở ${d.cong_ty}`, title: 'Xem diễn biến', onclick: () => {
            if (moRa) moDon.delete(d.id);
            else moDon.add(d.id);
            const moi = dongDon(d);
            document.querySelector(`[data-don="${d.id}"]`).replaceWith(moi);
            moi.querySelector('.don-mo').focus();
          } }, bt('mo_rong')))),
      h('div', { class: 'don-than', id, hidden: !moRa },
        h('ol', { class: 'dien-bien' }, [...(d.su_kien.some((s) => s.loai === 'gui') ? [] : [{ ngay: d.gui_ngay, loai: 'gui', ghi_chu: '' }]), ...d.su_kien].map((s) => h('li', {},
          h('span', { class: 'so' }, ngan(s.ngay)), h('span', {}, s.loai === 'phong_van' && !s.ghi_chu && s.ngay === d.tra_loi_ngay ? 'Họ mời phỏng vấn' : SK[s.loai] ?? s.loai, s.ghi_chu && h('span', { class: 'nhat' }, `: ${s.ghi_chu}`)),
          s.id && s.loai !== 'gui' && nutXoaNho(`Xoá mốc ${SK[s.loai] ?? ''} ${ngan(s.ngay)}`, () => xoa(`/api/don/${d.id}/su-kien/${s.id}`).then(taiHet).catch(baoLoi))))),
        d.ghi_chu && h('p', { class: 'xuong-dong' }, d.ghi_chu),
        h('div', { class: 'cum thua' }, chuNut('Ghi thêm một việc', () => hopSuKien(d)), chuNut('Sửa thông tin', () => hopSuaDon(d)), d.tin_id && h('a', { href: `#/duyet/${d.tin_id}?loc=da_nop` }, 'Xem lại tin'))));
  }
  const nutXoaNho = (ten, lam) => h('button', { type: 'button', class: 'nut bieu nhe xoa-nho', 'aria-label': ten, title: 'Xoá', onclick: lam }, bt('dong'));

  function hopSuKien(d, loai = 'tra_loi') {
    const CHON = [['tra_loi', 'Họ trả lời'], ['phong_van', 'Hẹn phỏng vấn'], ['thu_tu_dong', 'Thư tự động'], ['hoi_lai', 'Bạn hỏi lại'], ['ghi_chu', 'Ghi chú']];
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
          veHang(d.id);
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
        ban(e.currentTarget, 'Đang lưu…', async () => { await sua(`/api/don/${d.id}`, than); dong(); await taiHet(); veHang(d.id); });
      }, { kieu: 'chinh' }),
    });
  }

  /* ---------- Đã đăng ---------- */
  const LOAI_BAI = { ho_so: 'Hồ sơ trên trang việc làm', bai_viet: 'Bài tìm việc' };
  function veBai() {
    const dau = h('p', { class: 'nhat td-dan' }, 'Nơi bạn để sẵn hồ sơ hoặc bài tìm thực tập cho nhà tuyển dụng tự tìm tới, ví dụ TopCV hay một nhóm Facebook. Lâu lâu vào đó cập nhật lại, rồi bấm “Vừa làm mới” để app nhớ ngày.');
    if (!dg.bai_dang.length) return [dau, h('div', { class: 'tam' }, trong('Bạn chưa ghi nơi nào', 'Đăng hồ sơ ở đâu thì ghi vào đây, để biết chỗ nào có người liên hệ và chỗ nào đã để lâu.'))];
    return [dau, h('ul', { class: 'bai-ds' }, dg.bai_dang.map((b) => {
      const tuoi = cach(b.lam_moi_ngay ?? b.dang_ngay, kho.hom_nay);
      const so = b.so_lien_he ?? b.lien_he.length;
      return h('li', { class: 'tam' },
        h('div', { class: 'don-dong' },
          h('div', { class: 'don-ten' }, h('strong', {}, b.link ? h('a', { href: b.link }, b.nen_tang) : b.nen_tang), h('span', { class: 'nho' }, `${LOAI_BAI[b.loai] ?? ''}, đăng ${hien(b.dang_ngay)}`),
            b.dang_mo && h('span', { class: 'nho' }, b.lam_moi_ngay ? `Làm mới ${tuoi ? `${tuoi} ngày trước` : 'hôm nay'}` : tuoi ? `Chưa làm mới lần nào, đã ${tuoi} ngày` : 'Mới đăng hôm nay')),
          h('div', { class: 'don-tt' }, b.dang_mo ? nhanTron(`${so} người liên hệ`, so ? 'tot' : 'im') : nhanTron('Đã đóng', 'im'), !b.dang_mo && h('span', { class: 'nho' }, `${so} người liên hệ`)),
          h('div', { class: 'don-nut' }, nut('Có người liên hệ', () => hopLienHe(b)), b.dang_mo && nut('Vừa làm mới', (e) => ban(e.currentTarget, null, () => sua(`/api/bai-dang/${b.id}`, { lam_moi_ngay: kho.hom_nay }).then(taiDang).then(() => bao('Đã ghi là làm mới hôm nay.', { lau: 2500 })))),
            thaXuong(h('button', { type: 'button', class: 'nut bieu nhe', 'aria-label': `Việc khác với ${b.nen_tang}` }, bt('ba_cham')), () => [
              ['chinh', 'Sửa thông tin', () => hopBai(b)],
              [b.dang_mo ? 'dong' : 'lam_moi', b.dang_mo ? 'Đánh dấu đã đóng' : 'Mở lại', () => sua(`/api/bai-dang/${b.id}`, { dang_mo: !b.dang_mo }).then(taiDang).catch(baoLoi)],
              ['thung', 'Xoá', async () => { if (await hoi(`Xoá ${b.nen_tang}?`, 'Những người đã liên hệ từ chỗ này cũng mất khỏi danh sách.', 'Xoá')) xoa(`/api/bai-dang/${b.id}`).then(taiDang).catch(baoLoi); }],
            ]))),
        b.lien_he.length > 0 && h('ul', { class: 'dien-bien' }, b.lien_he.map((l) => h('li', {}, h('span', { class: 'so' }, ngan(l.ngay)), h('span', {}, l.ai || 'Không rõ ai', l.ghi_chu && h('span', { class: 'nhat' }, `: ${l.ghi_chu}`)),
          nutXoaNho(`Xoá liên hệ ${l.ai || 'không rõ ai'} ngày ${ngan(l.ngay)}`, () => xoa(`/api/bai-dang/${b.id}/lien-he/${l.id}`).then(taiDang).catch(baoLoi))))));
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
    if (!t?.da_gui) return h('div', { class: 'tam' }, trong('Chưa có gì để đếm', 'Khi bạn ghi nơi đầu tiên đã gửi, phần này cho biết bao nhiêu nơi trả lời, và nguồn nào, bản CV nào được trả lời nhiều hơn.'));
    const nhom = (d) => (d.trang_thai === 'dang_cho' && d.tra_loi_ngay ? 'tra_loi' : d.trang_thai);
    const LOAI = [['nhan', 'Được nhận', 'tot'], ['phong_van', 'Mời phỏng vấn', 'tot'], ['tra_loi', 'Đã trả lời, chưa có kết quả', ''], ['dang_cho', 'Đang chờ', ''], ['tu_choi', 'Từ chối', 'im'], ['im_lang', 'Im lặng', 'im'], ['rut', 'Bạn đã rút', 'im']];
    const hang = (ten, phan, chu, kieu) => h('li', {}, h('span', {}, ten), doDay(phan, kieu), h('span', { class: 'so' }, chu));
    const bang = (ten, ds) => ds?.length > 0 && h('section', { class: 'tam' }, h('h3', {}, ten), h('ul', { class: 'dem-ds' }, ds.map((x) => hang(x.ten, x.da_tra_loi / x.da_gui, `${x.da_tra_loi} trên ${x.da_gui}`, 'tot'))));
    return h('div', { class: 'phan-hoi' },
      h('section', { class: 'tam ph-chinh' },
        h('p', { class: 'ph-cau' }, `${t.cau}.`),
        h('ul', { class: 'dem-ds' }, LOAI.map(([k, ten, kieu]) => { const n = dg.don.filter((d) => nhom(d) === k).length; return n > 0 && hang(ten, n / dg.don.length, `${n} nơi`, kieu); })),
        t.phan_tram !== null && t.phan_tram !== undefined
          ? h('p', {}, h('strong', {}, `Khoảng ${t.phan_tram}% trả lời`), t.phan_tram_khoang && ` (từ ${t.phan_tram_khoang[0]} tới ${t.phan_tram_khoang[1]}%)`, t.du_ngay && `, tính trên ${t.du_ngay} nơi đã gửi đủ lâu.`)
          : h('p', { class: 'nhat' }, 'Chưa tính phần trăm. Đủ khoảng 20 nơi đã gửi đủ lâu thì con số mới đáng tin.'),
        h('p', { class: 'nhat' }, t.lien_he_tu_bai_dang ? `Ngoài ra có ${t.lien_he_tu_bai_dang} người tự liên hệ từ chỗ bạn đã đăng.` : 'Chưa có ai tự liên hệ từ chỗ bạn đã đăng.')),
      bang('Nguồn tin nào được trả lời', t.theo_nguon), bang('Bản CV nào được trả lời', t.theo_ban_cv));
  }

  function capNhat(d) {
    xem = XEM.some(([id]) => id === d.hoi.xem) ? d.hoi.xem : 'gui';
    if (/^\d+$/.test(d.hoi.don ?? '')) moDon.add(Number(d.hoi.don));
    veDuoi();
    if (d.hoi.don) vo.querySelector(`[data-don="${Number(d.hoi.don)}"]`)?.scrollIntoView({ block: 'center' });
    else if (d.hoi.xem && dg) oTheoDoi.scrollIntoView({ block: 'nearest' });
  }
  taiHet().then(() => !signal.aborted && capNhat(duong));
  return { capNhat };
}
