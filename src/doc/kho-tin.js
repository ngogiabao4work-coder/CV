// Kho tin: cửa duy nhất để thêm tin, lọc, gộp trùng, liệt kê nhanh.
import { sach, cat, khoa, linkSach, linkChuan, bam } from '../loi/chu.js';
import { ngayHopLe, cachNgay, hienNgay } from '../loi/ngay.js';
import { Loi, khongThay } from '../loi/loi.js';
import { giaoDich } from '../loi/giao-dich.js';
import { docTin } from './luat.js';
import { chuanPhieu, docPhieu } from './phieu.js';
import { docBangAi } from './ai-doc.js';
import { lyDoAn } from './loc.js';
import { vanTay, khoaCongTy, tuTieuDe, cungCongTy, ganGiong, cungDot } from './trung.js';

export const TRANG_THAI = ['moi', 'giu', 'se_nop', 'da_nop', 'bo'];
const TU_AN = 'Bạn đã giấu tin này';
const TU_MO = 'Bạn đã mở lại tin này';
const DAI_TIN = 200_000;
const MOI_TRANG = 30;
const COT_GON = 'id, tieu_de, cong_ty, noi_lam, nguon_id, nguon_ten, link, thay_luc, dang_ngay, han_nop, han_xac_nhan, trang_thai, an, ly_do_an, trung_voi, doc_luc, length(phieu) AS dai_phieu';

export function moKhoTin(app) {
  const { db } = app;
  // Đếm số lần có tin bị xoá (kể cả khi nạp lại bản sao lưu): số này đổi thì mọi thứ nhớ tạm bên dưới bỏ hết.
  db.exec(`CREATE TEMP TABLE IF NOT EXISTS dem_xoa_tin (n INTEGER NOT NULL); DELETE FROM temp.dem_xoa_tin; INSERT INTO temp.dem_xoa_tin VALUES (0);
    CREATE TEMP TRIGGER IF NOT EXISTS sau_xoa_tin AFTER DELETE ON main.tin BEGIN UPDATE dem_xoa_tin SET n = n + 1; END;`);
  const doi = db.prepare('SELECT n FROM temp.dem_xoa_tin');
  const q = {
    lay: db.prepare('SELECT * FROM tin WHERE id = ?'),
    theoLink: db.prepare('SELECT id, trung_voi FROM tin WHERE link_chuan = ?'),
    theoVanTay: db.prepare('SELECT id, trung_voi, link_chuan FROM tin WHERE van_tay = ? ORDER BY trung_voi IS NOT NULL, id LIMIT 1'),
    them: db.prepare(`INSERT INTO tin (nguon_id, nguon_ten, link, link_chuan, tieu_de, cong_ty, noi_lam, chu_goc, van_tay, thay_luc, dang_ngay, phieu, doc_bang, doc_luc, han_nop, an, ly_do_an, trung_voi)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`),
    ghiPhieu: db.prepare('UPDATE tin SET phieu = ?, doc_bang = ?, doc_luc = ?, han_nop = ? WHERE id = ?'),
    ghiAn: db.prepare('UPDATE tin SET an = ?, ly_do_an = ? WHERE id = ?'),
    gon: db.prepare('SELECT id, tieu_de, cong_ty, nguon_id, nguon_ten, han_nop, dang_ngay, thay_luc FROM tin WHERE trung_voi IS NULL AND id > ? ORDER BY id'),
    demGon: db.prepare('SELECT count(*) AS n, coalesce(max(id), 0) AS cuoi FROM tin WHERE trung_voi IS NULL'),
  };
  const luc = () => new Date().toISOString();
  const datLoc = () => ({ tu_khoa: app.caiDat.lay('tu_khoa'), tu_loai: app.caiDat.lay('tu_loai'), khu_vuc: app.caiDat.lay('khu_vuc'), chi_thuc_tap: app.caiDat.lay('chi_thuc_tap') });

  function layTin(id) {
    const n = Number(id);
    const r = Number.isSafeInteger(n) && n > 0 ? q.lay.get(n) : null;
    if (!r) throw khongThay('tin này');
    return { ...r, phieu: docPhieu(r.phieu) };
  }

  const coLink = (link) => {
    const k = linkChuan(link);
    return Boolean(k && q.theoLink.get(k));
  };

  // ---- Gộp trùng gần giống: giữ sẵn khoá công ty và từ trong tiêu đề của các tin gốc ----
  let gon = [];
  let gonDau = '';
  function danhSachGon() {
    const d = q.demGon.get();
    const dau = `${doi.get().n}:${d.n}:${d.cuoi}`;
    if (dau !== gonDau) {
      if (dau.split(':')[0] !== gonDau.split(':')[0]) gon = [];
      const cuoiCu = gon.at(-1)?.id ?? 0;
      const them = q.gon.all(cuoiCu);
      const lay = (ds) => ds.map((r) => ({ ...r, ct: khoaCongTy(r.cong_ty), td: tuTieuDe(r.tieu_de) }));
      gon = gon.length + them.length === d.n ? [...gon, ...lay(them)] : lay(q.gon.all(0));
      gonDau = dau;
    }
    return gon;
  }
  function timGanGiong(t) {
    const ct = khoaCongTy(t.cong_ty);
    if (!t.cong_ty || ct.length < 3) return null;
    const td = tuTieuDe(t.tieu_de);
    // Cùng một nguồn mà khác link thì là hai tin thật (hai vị trí, hai đợt).
    return danhSachGon().find((x) => x.nguon_ten !== t.nguon_ten && cungCongTy(ct, x.ct) && ganGiong(td, x.td) && cungDot(t, x)) ?? null;
  }

  /** CỬA DUY NHẤT để thêm tin. tu_dan: người dùng tự dán thì không bao giờ giấu. */
  function luuTin({ nguon_id = null, nguon_ten, link = null, tieu_de = '', cong_ty = '', noi_lam = '', chu_goc = '', dang_ngay = null, goi_y = null, tu_dan = false }) {
    const chu = sach(chu_goc).slice(0, DAI_TIN);
    if (khoa(chu).length < 20 && khoa(tieu_de).length < 5) throw new Loi('tin_trong', 'Tin này gần như không có chữ. Dán nguyên phần mô tả và yêu cầu.');
    const lk = linkSach(link);
    const lc = linkChuan(link);
    if (lc) {
      const cu = q.theoLink.get(lc);
      if (cu) return { id: cu.trung_voi ?? cu.id, ket: 'trung' };
    }
    const nay = app.homNay();
    const dang = ngayHopLe(dang_ngay) && dang_ngay <= nay ? dang_ngay : null;
    const phieu = chuanPhieu(docTin(chu, { tieu_de, cong_ty, noi_lam, link: lk, dang_ngay: dang, goi_y }, nay));
    const t = {
      nguon_ten: sach(nguon_ten) || 'Tự dán', tieu_de: cat(sach(tieu_de) || phieu.vi_tri || chu.split('\n')[0], 200), cong_ty: cat(sach(cong_ty) || phieu.cong_ty || '', 200),
      noi_lam: cat(sach(noi_lam) || phieu.noi_lam.chu || '', 200), han_nop: phieu.han_nop.ngay, dang_ngay: dang, thay_luc: luc(), chu_goc: chu,
    };
    const vt = vanTay({ ...t, link: lc });
    let goc = q.theoVanTay.get(vt);
    if (goc && !lc) return { id: goc.trung_voi ?? goc.id, ket: 'trung' }; // dán lại đúng tin cũ
    goc = goc ? { id: goc.trung_voi ?? goc.id } : timGanGiong(t);
    const lyDo = goc || tu_dan ? null : lyDoAn(t, phieu, datLoc(), nay);
    const id = Number(q.them.run(nguon_id, t.nguon_ten, lk, lc, t.tieu_de, t.cong_ty, t.noi_lam, chu, vt, t.thay_luc, dang, JSON.stringify(phieu), 'luat', t.thay_luc, phieu.han_nop.ngay, lyDo ? 1 : 0, lyDo, goc?.id ?? null).lastInsertRowid);
    if (goc) {
      soHan(goc.id, t.nguon_ten, phieu.han_nop);
      return { id: goc.id, ket: 'trung' };
    }
    return { id, ket: lyDo ? 'an' : 'moi' };
  }

  /** Cùng một tin ở hai trang mà ghi hạn khác nhau: báo ở tin gốc, không tự đổi. */
  function soHan(gocId, tenNguon, han) {
    if (!han.ngay || han.kieu !== 'ro') return;
    const g = layTin(gocId);
    if (g.han_xac_nhan || g.phieu.han_nop.ngay === han.ngay) return;
    g.phieu.canh_bao.push(g.phieu.han_nop.ngay ? `Cùng tin này, ${tenNguon} ghi hạn ${hienNgay(han.ngay)}, khác hạn ở đây.` : `Tin này không ghi hạn, nhưng bản trên ${tenNguon} ghi hạn ${hienNgay(han.ngay)}.`);
    q.ghiPhieu.run(JSON.stringify(chuanPhieu(g.phieu)), g.doc_bang, luc(), g.han_nop, gocId);
  }

  async function docLai(id, bang = 'luat') {
    const t = layTin(id);
    const nay = app.homNay();
    // Tên công ty, vị trí nào chỉ là app đoán lúc lưu (nguồn không cho sẵn) thì lần đọc này được đoán lại và AI được thay
    const tran = docTin(t.chu_goc, {}, nay);
    const doan = [];
    if (t.nguon_ten === 'Tự dán' || !t.cong_ty || t.cong_ty === tran.cong_ty) doan.push('cong_ty');
    if ([tran.vi_tri, cat(t.chu_goc.split('\n')[0], 200)].includes(t.tieu_de) || (t.nguon_ten === 'Tự dán' && t.phieu.goc.vi_tri && t.phieu.vi_tri === t.tieu_de)) doan.push('vi_tri');
    const neo = { dangNgay: t.dang_ngay, homNay: nay, doan };
    const luat = chuanPhieu(docTin(t.chu_goc, { tieu_de: doan.includes('vi_tri') ? '' : t.tieu_de, cong_ty: doan.includes('cong_ty') ? '' : t.cong_ty, noi_lam: t.noi_lam, link: t.link, dang_ngay: t.dang_ngay }, nay));
    // Hạn mà trang nguồn cho sẵn không nằm trong chữ tin: đọc lại không được làm mất.
    if (/^Trang tuyển dụng ghi/.test(t.phieu.goc.han_nop ?? '') && !luat.han_nop.ngay) {
      luat.han_nop = t.phieu.han_nop;
      luat.goc.han_nop = t.phieu.goc.han_nop;
    }
    if (!['luat', 'claude', 'gemini'].includes(bang)) throw new Loi('bang_la', 'Chỉ đọc được bằng luật, Claude hoặc Gemini.');
    const p = bang === 'luat' ? luat : await docBangAi(app, bang, t.chu_goc, luat, neo);
    const moi = layTin(id); // có thể đã đổi trong lúc chờ AI
    if (moi.han_xac_nhan) {
      p.han_nop = moi.phieu.han_nop;
      p.goc.han_nop = moi.phieu.goc.han_nop;
    }
    const tay = moi.phieu.sua_tay ?? [];
    for (const k of tay) {
      p[k] = moi.phieu[k];
      if (k in p.goc) p.goc[k] = moi.phieu.goc[k];
    }
    if (tay.length) p.sua_tay = tay;
    ghiPhieu(id, p, bang);
    // Danh sách và lời chào trong thư lấy từ hai cột này
    const cot = { cong_ty: doan.includes('cong_ty') || tay.includes('cong_ty') ? (p.cong_ty ?? '') : moi.cong_ty, tieu_de: (doan.includes('vi_tri') || tay.includes('vi_tri')) && p.vi_tri ? p.vi_tri : moi.tieu_de };
    if (cot.cong_ty !== moi.cong_ty || cot.tieu_de !== moi.tieu_de) db.prepare('UPDATE tin SET cong_ty = ?, tieu_de = ? WHERE id = ?').run(cot.cong_ty, cot.tieu_de, moi.id);
    return layTin(id);
  }

  function ghiPhieu(id, p, bang) {
    const c = chuanPhieu(p);
    q.ghiPhieu.run(JSON.stringify(c), bang, luc(), c.han_nop.ngay, id);
  }

  // ---- Lọc lại khi đổi cài đặt hoặc sang ngày mới. Không đụng tin người dùng đã tự giấu/mở. ----
  let daLoc = '';
  function locLai() {
    const dat = datLoc();
    const nay = app.homNay();
    const khoaCaiDat = bam(JSON.stringify([dat, doi.get().n]));
    if (daLoc === khoaCaiDat + nay) return;
    const doiCaiDat = !daLoc.startsWith(khoaCaiDat);
    const ds = db.prepare(`SELECT id, tieu_de, cong_ty, ${doiCaiDat ? 'chu_goc,' : ''} phieu, an, ly_do_an, han_nop, han_xac_nhan FROM tin
      WHERE trang_thai = 'moi' AND trung_voi IS NULL AND nguon_ten <> 'Tự dán' AND (ly_do_an IS NULL OR ly_do_an NOT LIKE 'Bạn đã %') ${doiCaiDat ? '' : "AND an = 0 AND han_nop < ?"}`).all(...(doiCaiDat ? [] : [nay]));
    giaoDich(db, () => {
      for (const t of ds) {
        const p = docPhieu(t.phieu);
        if (t.han_xac_nhan) p.han_nop = { ngay: t.han_nop, kieu: t.han_nop ? 'ro' : 'khong_ghi', chu: null };
        const ly = lyDoAn(doiCaiDat ? t : { ...t, chu_goc: '' }, p, doiCaiDat ? dat : { ...dat, tu_khoa: [] }, nay);
        if ((ly ? 1 : 0) !== t.an || (ly ?? null) !== t.ly_do_an) q.ghiAn.run(ly ? 1 : 0, ly, t.id);
      }
    });
    daLoc = khoaCaiDat + nay;
  }

  // ---- Tóm tắt và danh sách ----
  const nho = new Map(); // id -> {dau, kl}; ket() của 5.000 tin chỉ tính một lần
  let nhoDoi = -1;
  function ketNho(r, layPhieu) {
    const n = doi.get().n;
    if (n !== nhoDoi) {
      nho.clear();
      nhoDoi = n;
    }
    const dau = `${app.duyet.phien()}|${r.doc_luc}|${r.han_nop}|${r.han_xac_nhan}|${r.dai_phieu ?? ''}`;
    const cu = nho.get(r.id);
    if (cu?.dau === dau) return cu.kl;
    const tin = layPhieu();
    const { ket, cau, dem, diem_xep } = app.duyet.ket(tin);
    const h = tin.phieu.han_nop;
    // han_chua_ro: tin còn nhắc một ngày app chưa hiểu, nên đừng nói "không ghi hạn"
    const kl = { ket, cau, dem, diem_xep, han_chua_ro: !r.han_nop && !r.han_xac_nhan && h.kieu === 'khong_ghi' && Boolean(h.chu), toi_khi_du: !r.han_nop && !r.han_xac_nhan && h.kieu === 'toi_khi_du' };
    if (nho.size > 20_000) nho.clear();
    nho.set(r.id, { dau, kl });
    return kl;
  }
  const gonTin = (r, kl) => ({
    id: r.id, tieu_de: r.tieu_de, cong_ty: r.cong_ty, noi_lam: r.noi_lam, nguon_ten: r.nguon_ten, link: r.link, thay_luc: r.thay_luc, dang_ngay: r.dang_ngay,
    han_nop: r.han_nop, han_xac_nhan: r.han_xac_nhan, con_ngay: r.han_nop ? cachNgay(app.homNay(), r.han_nop) : null, trang_thai: r.trang_thai, an: r.an, ly_do_an: r.an ? r.ly_do_an : null, ...kl,
  });
  /** Nhận hàng tin đã qua layTin. */
  const tomTat = (tin) => gonTin(tin, ketNho(tin, () => tin));
  /** Nhanh hơn khi có nhiều tin: chỉ mở phiếu của tin chưa tính. */
  function tomTatNhieu(ids) {
    const lay = db.prepare(`SELECT ${COT_GON} FROM tin WHERE id = ?`);
    return ids.map((id) => lay.get(id)).filter(Boolean).map((r) => gonTin(r, ketNho(r, () => layTin(r.id))));
  }

  const DK = {
    can_xem: "trang_thai = 'moi' AND an = 0 AND trung_voi IS NULL",
    giu: "trang_thai = 'giu' AND trung_voi IS NULL", se_nop: "trang_thai = 'se_nop' AND trung_voi IS NULL", da_nop: "trang_thai = 'da_nop'", bo: "trang_thai = 'bo' AND trung_voi IS NULL",
    bi_an: "trang_thai = 'moi' AND an = 1 AND trung_voi IS NULL", tat_ca: 'trung_voi IS NULL',
  };
  const dem = db.prepare(`SELECT ${Object.entries(DK).filter(([k]) => k !== 'tat_ca').map(([k, v]) => `coalesce(sum(${v}), 0) AS ${k}`).join(', ')} FROM tin`);

  function danhSach({ loc = 'can_xem', q: tim = '', nguon = '', sap = 'hop', trang = '1' } = {}) {
    if (!Object.hasOwn(DK, loc)) throw new Loi('loc_la', 'Không có bộ lọc này.');
    if (!['hop', 'han', 'moi'].includes(sap)) throw new Loi('sap_la', 'Không có cách sắp xếp này.');
    locLai();
    let ds = db.prepare(`SELECT ${COT_GON} FROM tin WHERE ${DK[loc]} ${nguon ? 'AND (nguon_ten = ? OR nguon_id = ?)' : ''} ORDER BY id DESC`).all(...(nguon ? [String(nguon), Number(nguon) || -1] : []));
    const tu = khoa(tim).split(' ').filter(Boolean);
    if (tu.length) {
      ds = ds.filter((r) => {
        const k = ` ${khoa(`${r.tieu_de} ${r.cong_ty} ${r.noi_lam} ${r.nguon_ten}`)}`;
        return tu.every((t) => k.includes(t));
      });
    }
    const nay = app.homNay();
    // Hạn đã qua thì xuống cuối; không ghi hạn thì đứng giữa.
    const hang = (r) => (r.han_nop ? (r.han_nop < nay ? 3e6 + cachNgay(r.han_nop, nay) : cachNgay(nay, r.han_nop)) : 1e6);
    if (sap === 'han') ds.sort((a, b) => hang(a) - hang(b) || b.id - a.id);
    else if (sap === 'moi') ds.sort((a, b) => ((b.dang_ngay ?? b.thay_luc) < (a.dang_ngay ?? a.thay_luc) ? -1 : 1) || b.id - a.id);
    else {
      const diem = new Map(ds.map((r) => [r.id, ketNho(r, () => layTin(r.id)).diem_xep]));
      ds.sort((a, b) => diem.get(b.id) - diem.get(a.id) || hang(a) - hang(b) || b.id - a.id);
    }
    const soTrang = Math.max(1, Math.ceil(ds.length / MOI_TRANG));
    const tr = Math.min(soTrang, Math.max(1, Math.trunc(Number(trang)) || 1));
    const tin = ds.slice((tr - 1) * MOI_TRANG, tr * MOI_TRANG).map((r) => gonTin(r, ketNho(r, () => layTin(r.id))));
    return { tin, tong: ds.length, trang: tr, moi_trang: MOI_TRANG, dem: { ...dem.get() } };
  }

  // ---- Sửa ----
  function kiemDoiTrangThai(id, tu, sang) {
    if (!TRANG_THAI.includes(sang)) throw new Loi('trang_thai_la', 'Không có trạng thái này.');
    if (tu === sang) return;
    const don = app.dang?.donCuaTin?.(id) ?? null;
    if (tu === 'da_nop' && don) throw new Loi('co_don', 'Tin này đang có đơn đã gửi. Muốn đổi thì xoá đơn ở phần Đăng trước.', 409);
    if (sang === 'da_nop' && !don) throw new Loi('chua_co_don', 'Ghi đơn ở phần Đăng (ngày gửi, bản CV) thì tin sẽ tự chuyển sang "Đã nộp".', 409);
  }

  function sua(id, o) {
    const t = layTin(id);
    const dat = {};
    if (o.trang_thai !== undefined) {
      kiemDoiTrangThai(t.id, t.trang_thai, o.trang_thai);
      dat.trang_thai = o.trang_thai;
    }
    if (o.an !== undefined) {
      if (typeof o.an !== 'boolean') throw new Loi('an_sai', 'Giá trị giấu/hiện chưa đúng.');
      Object.assign(dat, { an: o.an ? 1 : 0, ly_do_an: o.an ? TU_AN : TU_MO });
    }
    if (o.ghi_chu !== undefined) dat.ghi_chu = cat(sach(o.ghi_chu), 5000);
    let phieu = null;
    if (o.phieu !== undefined) {
      if (typeof o.phieu !== 'object' || !o.phieu || Array.isArray(o.phieu)) throw new Loi('phieu_sai', 'Phiếu tin chưa đúng dạng.');
      phieu = chuanPhieu({ ...t.phieu, ...o.phieu, goc: { ...t.phieu.goc, ...(o.phieu.goc ?? {}) }, sua_tay: t.phieu.sua_tay });
      const doiTay = Object.keys(o.phieu).filter((k) => JSON.stringify(phieu[k]) !== JSON.stringify(t.phieu[k]));
      phieu = chuanPhieu({ ...phieu, sua_tay: [...(t.phieu.sua_tay ?? []), ...doiTay] });
      if (doiTay.includes('cong_ty')) dat.cong_ty = phieu.cong_ty ?? '';
      if (doiTay.includes('vi_tri') && phieu.vi_tri) dat.tieu_de = phieu.vi_tri;
      dat.doc_bang = 'nguoi';
      dat.han_nop = phieu.han_nop.ngay;
    }
    if (o.han_nop !== undefined) {
      if (o.han_nop !== null && !ngayHopLe(o.han_nop)) throw new Loi('ngay_sai', 'Hạn nộp chưa đúng dạng ngày.');
      phieu ??= t.phieu;
      const doi = o.han_nop !== t.phieu.han_nop.ngay;
      phieu.han_nop = o.han_nop ? { ngay: o.han_nop, kieu: 'ro', chu: doi ? `${hienNgay(o.han_nop)} (bạn đặt)` : t.phieu.han_nop.chu } : { ngay: null, kieu: 'khong_ghi', chu: null };
      if (doi) phieu.goc.han_nop = null;
      dat.han_nop = o.han_nop;
      dat.han_xac_nhan = 1;
    }
    if (o.han_xac_nhan !== undefined) {
      if (typeof o.han_xac_nhan !== 'boolean') throw new Loi('xac_nhan_sai', 'Giá trị xác nhận chưa đúng.');
      dat.han_xac_nhan = o.han_xac_nhan ? 1 : 0;
    }
    if (phieu) Object.assign(dat, { phieu: JSON.stringify(phieu), doc_luc: luc() });
    const cot = Object.keys(dat);
    if (cot.length) db.prepare(`UPDATE tin SET ${cot.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`).run(...Object.values(dat), t.id);
    return layTin(t.id);
  }

  function suaNhieu(ids, trangThai) {
    if (!Array.isArray(ids) || !ids.length || ids.length > 500 || !ids.every((x) => Number.isSafeInteger(x))) throw new Loi('ids_sai', 'Chọn từ 1 đến 500 tin.');
    giaoDich(db, () => {
      for (const id of ids) sua(id, { trang_thai: trangThai });
    });
    return { so: ids.length };
  }

  function xoa(id) {
    const t = layTin(id);
    // Bản trùng đi theo tin gốc, không thì nó hiện lại thành tin mới
    db.prepare('DELETE FROM tin WHERE id = ? OR trung_voi = ?').run(t.id, t.id);
  }

  function chiTiet(id) {
    const tin = layTin(id);
    const trung = db.prepare('SELECT id, nguon_ten, link FROM tin WHERE trung_voi = ? OR (id = ? AND id <> ?) ORDER BY id').all(tin.id, tin.trung_voi ?? -1, tin.id);
    return { tin, ket_luan: app.duyet.ket(tin), trung, don: app.dang?.donCuaTin?.(tin.id) ?? null };
  }

  return { layTin, coLink, luuTin, docLai, locLai, tomTat, tomTatNhieu, danhSach, sua, suaNhieu, xoa, chiTiet };
}
