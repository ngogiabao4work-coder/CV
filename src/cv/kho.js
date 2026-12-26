// Kho việc đã làm và kỹ năng của người dùng. Không có gì ở đây rời khỏi máy.
import { sach, cat } from '../loi/chu.js';
import { Loi, khongThay } from '../loi/loi.js';
import { giaoDich } from '../loi/giao-dich.js';
import { DANH_MUC, kyNang, tenKyNang, tenThap } from '../doc/ky-nang.js';
import { baiCho } from './bai-bo-sung.js';

const KIEU = ['tu_lam', 'nhom', 'ai_ho_tro', 'chua_ro']; // chua_ro: đọc từ CV, CV không nói ai làm
const TRANG_THAI = ['cho_duyet', 'dung', 'sai'];
export const MUC = ['co', 'moi_hoc', 'chua_tung'];
const DAI = { ten: 200, mo_ta: 3000, so_lieu: 300, bang_chung: 1000 };
const TINH_THIEU = new Set(['cong_cu', 'cung', 'ngoai_ngu']);

const docMang = (s) => {
  try {
    const v = JSON.parse(s ?? '[]');
    return Array.isArray(v) ? v.filter((x) => kyNang(x)) : [];
  } catch {
    return [];
  }
};

// Biết VBA thì cũng biết Excel: đi hết các mắt xích.
const KEO = new Map(
  DANH_MUC.map((k) => {
    const ra = new Set();
    const di = (id) => (kyNang(id)?.keo_theo ?? []).forEach((x) => !ra.has(x) && (ra.add(x), di(x)));
    di(k.id);
    return [k.id, [...ra]];
  }),
);

export function moKho(app) {
  const { db } = app;
  const q = {
    viec: db.prepare('SELECT * FROM viec ORDER BY id DESC'),
    motViec: db.prepare('SELECT * FROM viec WHERE id = ?'),
    them: db.prepare('INSERT INTO viec (ten, mo_ta, so_lieu, bang_chung, kieu, ky_nang, trang_thai, tao_luc) VALUES (?,?,?,?,?,?,?,?)'),
    sua: db.prepare('UPDATE viec SET ten = ?, mo_ta = ?, so_lieu = ?, bang_chung = ?, kieu = ?, ky_nang = ?, trang_thai = ? WHERE id = ?'),
    xoa: db.prepare('DELETE FROM viec WHERE id = ?'),
    kn: db.prepare('SELECT id, muc, ghi_chu FROM ky_nang_toi ORDER BY id'),
    datKn: db.prepare('INSERT INTO ky_nang_toi (id, muc, ghi_chu, sua_luc) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET muc = excluded.muc, ghi_chu = excluded.ghi_chu, sua_luc = excluded.sua_luc'),
    xoaKn: db.prepare('DELETE FROM ky_nang_toi WHERE id = ?'),
    tinXet: db.prepare("SELECT id FROM tin WHERE an = 0 AND trung_voi IS NULL AND trang_thai <> 'bo' ORDER BY id"),
    phieu: db.prepare('SELECT phieu FROM tin WHERE id = ?'),
  };
  const luc = () => new Date().toISOString();
  const hang = (r) => ({ id: r.id, ten: r.ten, mo_ta: r.mo_ta, so_lieu: r.so_lieu, bang_chung: r.bang_chung, kieu: KIEU.includes(r.kieu) ? r.kieu : 'tu_lam', ky_nang: docMang(r.ky_nang), trang_thai: r.trang_thai });
  const viecTatCa = () => q.viec.all().map(hang);

  /**
   * Thứ phần Duyệt cần: điều kiện, việc đã xác nhận đúng, mức từng kỹ năng.
   * Người dùng tự chọn mức thì theo người dùng; chưa chọn mà có việc dùng tới thì là "có".
   */
  function kho() {
    const viec = viecTatCa().filter((v) => v.trang_thai === 'dung');
    const kn = new Map();
    const o = (id) => kn.get(id) ?? (kn.set(id, { muc: null, viec: [], ghi_chu: '', tu: null }), kn.get(id));
    for (const v of viec) for (const id of v.ky_nang) o(id).viec.push(v.id);
    for (const r of q.kn.all()) if (kyNang(r.id) && MUC.includes(r.muc)) Object.assign(o(r.id), { muc: r.muc, ghi_chu: r.ghi_chu });
    for (const k of kn.values()) if (!k.muc && k.viec.length) k.muc = 'co';
    const goc = [...kn].filter(([, k]) => k.muc === 'co' || k.muc === 'moi_hoc');
    for (const [id, k] of goc) {
      for (const x of KEO.get(id) ?? []) {
        const c = o(x);
        // "Mới học SAP" chưa đủ để nói là có dùng ERP, nên giữ nguyên mức
        if (!c.muc || (c.tu && c.muc === 'moi_hoc' && k.muc === 'co')) Object.assign(c, { muc: k.muc, tu: id });
        if (c.muc !== 'chua_tung') c.viec = [...new Set([...c.viec, ...k.viec])];
      }
    }
    return { dieu_kien: app.caiDat.lay('dieu_kien'), viec, ky_nang: kn };
  }

  function kiemViec(o, cu = null) {
    if (typeof o !== 'object' || !o || Array.isArray(o)) throw new Loi('viec_sai', 'Việc gửi lên chưa đúng dạng.');
    const v = cu ? { ...cu } : { ten: '', mo_ta: '', so_lieu: '', bang_chung: '', kieu: 'tu_lam', ky_nang: [], trang_thai: 'dung' };
    for (const [k, n] of Object.entries(DAI)) {
      if (o[k] === undefined || o[k] === null) continue;
      if (typeof o[k] !== 'string') throw new Loi('viec_sai', 'Việc gửi lên chưa đúng dạng.');
      v[k] = cat(sach(o[k]), n);
    }
    v.ten = v.ten.replace(/\s*\n\s*/g, ' ');
    if (!v.ten) throw new Loi('viec_thieu_ten', 'Ghi tên việc đã làm, ví dụ "Lập bảng theo dõi tồn kho cho đồ án".');
    if (o.kieu !== undefined) {
      if (!KIEU.includes(o.kieu)) throw new Loi('viec_kieu', 'Chọn một trong ba: tự làm, làm nhóm, có AI hỗ trợ.');
      v.kieu = o.kieu;
    }
    if (o.trang_thai !== undefined) {
      if (!TRANG_THAI.includes(o.trang_thai)) throw new Loi('viec_trang_thai', 'Trạng thái của việc chưa đúng.');
      v.trang_thai = o.trang_thai;
    }
    if (o.ky_nang !== undefined) {
      if (!Array.isArray(o.ky_nang) || o.ky_nang.length > 60) throw new Loi('viec_ky_nang', 'Danh sách kỹ năng của việc chưa đúng dạng.');
      if (!o.ky_nang.every((x) => kyNang(x))) throw new Loi('ky_nang_la', 'Có kỹ năng không nằm trong danh mục của app.');
      v.ky_nang = [...new Set(o.ky_nang)];
    }
    return v;
  }
  /** Vừa ghi một việc có dùng tới thì không thể còn là "chưa từng". */
  function boChuaTung(v) {
    if (v.trang_thai !== 'dung') return;
    const chua = new Map(q.kn.all().filter((r) => r.muc === 'chua_tung').map((r) => [r.id, r]));
    for (const id of v.ky_nang) if (chua.has(id)) q.datKn.run(id, 'co', chua.get(id).ghi_chu, luc());
  }
  function layViec(id) {
    const n = Number(id);
    const r = Number.isSafeInteger(n) && n > 0 ? q.motViec.get(n) : null;
    if (!r) throw khongThay('việc này');
    return hang(r);
  }
  function themViec(o) {
    const v = kiemViec(o);
    const id = Number(q.them.run(v.ten, v.mo_ta, v.so_lieu, v.bang_chung, v.kieu, JSON.stringify(v.ky_nang), v.trang_thai, luc()).lastInsertRowid);
    boChuaTung(v);
    return layViec(id);
  }
  function suaViec(id, o) {
    const cu = layViec(id);
    const v = kiemViec(o, cu);
    q.sua.run(v.ten, v.mo_ta, v.so_lieu, v.bang_chung, v.kieu, JSON.stringify(v.ky_nang), v.trang_thai, cu.id);
    boChuaTung({ ...v, ky_nang: v.ky_nang.filter((x) => !cu.ky_nang.includes(x)) });
    return layViec(cu.id);
  }
  const xoaViec = (id) => void q.xoa.run(layViec(id).id);

  function datKyNang(id, { muc, ghi_chu } = {}) {
    if (!kyNang(id)) throw khongThay('kỹ năng này');
    if (muc === null) return void q.xoaKn.run(id);
    const cu = q.kn.all().find((r) => r.id === id);
    const m = muc ?? cu?.muc;
    if (!MUC.includes(m)) throw new Loi('muc_sai', 'Chọn một trong ba: có dùng thật, mới học, chưa từng.');
    q.datKn.run(id, m, ghi_chu === undefined ? (cu?.ghi_chu ?? '') : cat(sach(ghi_chu), 500), luc());
  }

  function luuNhap({ viec = [], ky_nang = [] } = {}) {
    if (!Array.isArray(viec) || viec.length > 200 || !Array.isArray(ky_nang) || ky_nang.length > 200) throw new Loi('nhap_sai', 'Danh sách việc gửi lên chưa đúng dạng.');
    const sachSe = viec.map((v) => kiemViec({ ...v, trang_thai: 'dung' }));
    if (!ky_nang.every((x) => kyNang(x))) throw new Loi('ky_nang_la', 'Có kỹ năng không nằm trong danh mục của app.');
    const daCo = new Map(q.kn.all().map((r) => [r.id, r]));
    const viecCu = new Set(viecTatCa().filter((v) => v.trang_thai !== 'sai').map((v) => `${v.ten}\n${v.mo_ta}`));
    let so = 0;
    giaoDich(db, () => {
      for (const v of sachSe) {
        if (viecCu.has(`${v.ten}\n${v.mo_ta}`)) continue; // dán lại CV cũ thì không nhân đôi việc
        viecCu.add(`${v.ten}\n${v.mo_ta}`);
        themViec(v);
        so++;
      }
      // Tick một kỹ năng trong CV là tự nói "có". Mức đã tự chọn trước đó (vd "mới học") thì giữ.
      for (const id of new Set(ky_nang)) if ((daCo.get(id)?.muc ?? 'chua_tung') === 'chua_tung') q.datKn.run(id, 'co', daCo.get(id)?.ghi_chu ?? '', luc());
    });
    return { so_viec: so, bo_trung: sachSe.length - so, so_ky_nang: ky_nang.length };
  }

  /** Đếm kỹ năng từ những tin hợp với người dùng: không bị giấu, không trùng, chưa bỏ, không vướng điều kiện. */
  function demCan(k) {
    const ids = app.doc.tomTatNhieu(q.tinXet.all().map((r) => r.id)).filter((t) => t.ket !== 'khoan').map((t) => t.id);
    const dem = new Map();
    for (const id of ids) {
      let p;
      try {
        p = JSON.parse(q.phieu.get(id).phieu);
      } catch {
        continue;
      }
      const cua = new Map(); // một tin nhắc Excel ba lần vẫn là một tin
      for (const y of Array.isArray(p?.yeu_cau) ? p.yeu_cau : []) if (y?.ky_nang && kyNang(y.ky_nang)) cua.set(y.ky_nang, cua.get(y.ky_nang) || y.loai !== 'co_thi_tot');
      for (const [kn, bb] of cua) {
        const d = dem.get(kn) ?? { so_tin: 0, bat_buoc: 0 };
        d.so_tin++;
        if (bb) d.bat_buoc++;
        dem.set(kn, d);
      }
    }
    const can = [...dem]
      .filter(([id]) => kyNang(id).nhom !== 'dieu_kien')
      .map(([id, d]) => ({ id, ten: tenKyNang(id), ...d, muc: k.ky_nang.get(id)?.muc ?? null }))
      .sort((a, b) => b.so_tin - a.so_tin || b.bat_buoc - a.bat_buoc || (a.ten < b.ten ? -1 : 1));
    return { can, so: ids.length };
  }

  function tinhThieu(can, so, k) {
    const theoId = new Map(k.viec.map((v) => [v.id, v]));
    const kieu = (c) => {
      const t = k.ky_nang.get(c.id);
      if (!t?.muc) return null; // chưa hỏi thì chưa biết, không gọi là thiếu
      if (t.muc === 'chua_tung') return 'chua_tung';
      if (!t.viec.length) return t.muc === 'moi_hoc' ? 'chua_chung_minh' : 'chua_ghi';
      return t.viec.some((id) => theoId.get(id)?.bang_chung || theoId.get(id)?.so_lieu) ? null : 'chua_chung_minh';
    };
    const it = so >= 10 ? 2 : 1; // chỉ một tin trong cả chục tin đòi thì chưa đáng bỏ công
    const ra = [];
    for (const c of [...can].sort((a, b) => b.bat_buoc * 2 + b.so_tin - (a.bat_buoc * 2 + a.so_tin))) {
      if (c.so_tin < it || !TINH_THIEU.has(kyNang(c.id).nhom)) continue;
      const kk = kieu(c);
      const goi_y = kk && baiCho(kk, c.id, tenThap(c.id));
      if (!goi_y) continue;
      ra.push({ id: c.id, ten: c.ten, so_tin: c.so_tin, kieu: kk, goi_y });
      if (ra.length === 3) break;
    }
    return ra;
  }

  let nho = null;
  function xem() {
    const dau = `${db.prepare('SELECT total_changes() AS n').get().n}|${app.homNay()}`;
    if (nho?.dau === dau) return nho.kq;
    const k = kho();
    const viec = viecTatCa();
    const ten = new Map(viec.map((v) => [v.id, v.ten]));
    const { can, so } = demCan(k);
    const canId = new Set(can.map((c) => c.id));
    const ky_nang = [...k.ky_nang]
      .filter(([id, x]) => x.muc && (!x.tu || canId.has(id)))
      .map(([id, x]) => ({ id, ten: tenKyNang(id), nhom: kyNang(id).nhom, muc: x.muc, viec: x.viec.map((v) => ({ id: v, ten: ten.get(v) })), ghi_chu: x.ghi_chu }));
    const kq = { dieu_kien: k.dieu_kien, viec, ky_nang, can, so_tin_xet: so, thieu: tinhThieu(can, so, k), danh_muc: DANH_MUC.map(({ id, ten: t, nhom }) => ({ id, ten: t, nhom })) };
    nho = { dau, kq };
    return kq;
  }

  const datDieuKien = (o) => {
    const cu = app.caiDat.lay('dieu_kien');
    const moi = { ...cu, ...o };
    if (Array.isArray(moi.khu_vuc)) moi.khu_vuc = [...new Set(moi.khu_vuc)];
    app.caiDat.dat('dieu_kien', moi);
    return app.caiDat.lay('dieu_kien');
  };

  return { kho, xem, layViec, themViec, suaViec, xoaViec, datKyNang, luuNhap, datDieuKien };
}
