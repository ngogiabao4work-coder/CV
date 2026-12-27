// Chạy các nguồn: mỗi lúc một lượt, từng nguồn một, ghi lại kết quả. Không giữ khoá nào trên đĩa,
// nên tắt máy giữa chừng thì lần mở sau chỉ khép lại lượt dở rồi chạy tiếp như thường.
import { Loi, khongThay } from '../loi/loi.js';
import { cat, sach } from '../loi/chu.js';
import { NGUON as TAT_CA } from './nguon/index.js';
import { taoChrome, taoDiChrome } from './chrome.js';
import { BiChan, DaDung, DuTrang, LoiTrang, ngu as nguThat, taoNguoiDi } from './nguoi-di.js';

const TOI_DA_TIN = 80; // số tin mở trong một lượt của một nguồn; còn lại để lượt sau
const TOI_DA_GOI = 130; // cả trang danh sách lẫn trang tin, vẫn đi từng trang một, cách nhau vài giây
const TOI_DA_LAU = 20 * 60000;
const LAN_0_LA_HONG = 3;

export function moGom(app, { NGUON = TAT_CA, taoDi = taoNguoiDi, chrome = taoChrome({ thuMuc: app.thuMuc, log: app.log }), taoDiChr = taoDiChrome, ngu = nguThat, noiThu } = {}) {
  const { db } = app;
  const q = {
    mot: db.prepare('SELECT * FROM nguon WHERE id = ?'),
    batDau: db.prepare('INSERT INTO luot_gom (nguon_id, bat_dau) VALUES (?, ?)'),
    xongLuot: db.prepare('UPDATE luot_gom SET ket_thuc = ?, thay = ?, moi = ?, trung = ?, an = ?, loi = ? WHERE id = ?'),
    xongNguon: db.prepare('UPDATE nguon SET trang_thai = ?, ly_do = ?, lan_cuoi = ?, lan_ok = COALESCE(?, lan_ok), so_lan_0 = ? WHERE id = ?'),
    tungCo: db.prepare('SELECT 1 FROM luot_gom WHERE nguon_id = ? AND thay > 0 LIMIT 1'),
  };
  const bayGio = () => new Date().toISOString();
  const timLoai = (loai) => NGUON.find((n) => n.loai === loai) ?? null;
  const nho = new Map(); // nguồn -> Set link đã xem, tới khi tắt app

  db.prepare("UPDATE luot_gom SET ket_thuc = bat_dau, loi = 'App tắt giữa chừng.' WHERE ket_thuc IS NULL").run();
  if (!db.prepare('SELECT 1 FROM nguon LIMIT 1').get()) {
    const them = db.prepare('INSERT INTO nguon (loai, ten, cau_hinh, bat) VALUES (?, ?, ?, ?)');
    for (const n of NGUON) for (const g of n.gieo ?? []) them.run(n.loai, g.ten, JSON.stringify(g.cau_hinh), g.bat ? 1 : 0);
  }

  // nguồn ra sau: máy đã có dữ liệu từ bản cũ thì thêm đúng một lần, người dùng xoá rồi thì thôi
  const daGieo = app.caiDat.lay('da_gieo');
  const chuaGieo = NGUON.filter((n) => n.gieo_sau && !daGieo.includes(n.loai));
  if (chuaGieo.length) {
    const them = db.prepare('INSERT INTO nguon (loai, ten, cau_hinh, bat) SELECT ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM nguon WHERE loai = ?)');
    for (const n of chuaGieo) for (const g of n.gieo) them.run(n.loai, g.ten, JSON.stringify(g.cau_hinh), g.bat ? 1 : 0, n.loai);
    app.caiDat.dat('da_gieo', [...daGieo, ...chuaGieo.map((n) => n.loai)]);
  }

  let dang = null; // {nguon_id, nguon, buoc, thay, moi}: đang chạy
  let huy = null;
  let viecDangChay = Promise.resolve();
  let hen = null;

  const layNguon = (id) => {
    const n = Number(id);
    const r = Number.isSafeInteger(n) && n > 0 ? q.mot.get(n) : null;
    if (!r) throw khongThay('trang này');
    return r;
  };

  /** Chạy một nguồn, đưa từng tin cho nhan(tin). Trả về {thay, daCo, loi}: loi là lỗi làm nguồn dừng, null nếu êm. */
  async function chayNguon(r, { toiDaTin, thu = false, nhan }) {
    const loai = timLoai(r.loai);
    if (!loai) return { thay: 0, daCo: 0, loi: new LoiTrang('Bản app này không còn hỗ trợ trang này. Xoá rồi thêm lại.') };
    const dem = { thay: 0, daCo: 0 };
    const hieu = AbortSignal.any([huy.signal, AbortSignal.timeout(TOI_DA_LAU)]);
    const cd = (k) => app.caiDat.lay(k);
    if (!nho.has(r.id)) nho.set(r.id, new Set());
    const tuyDi = { ten: loai.ten, hieu, ngu };
    const ctx = {
      cau_hinh: null,
      di: loai.can_chrome ? taoDiChr({ ...tuyDi, chrome }) : taoDi({ ...tuyDi, toiDa: TOI_DA_GOI }),
      coLink: thu ? () => false : (link) => app.doc.coLink(link),
      thay: (n) => (dang.thay = dem.thay += n),
      daCo: () => dem.daCo++,
      buoc: (cau) => (dang.buoc = cat(cau, 160)),
      y: { tuKhoa: cd('tu_khoa'), tuLoai: cd('tu_loai'), khuVuc: cd('khu_vuc'), chiThucTap: cd('chi_thuc_tap') },
      toiDaTin,
      nho: thu ? new Set() : nho.get(r.id),
      matKhau: (ten) => app.biMat.lay(ten),
      homNay: app.homNay(),
      ngu: (ms) => ngu(ms, hieu),
      hieu,
      noiThu,
    };
    let loi = null;
    let suongSe = true;
    try {
      // kiểm lại mỗi lượt: cấu hình có thể đến từ tệp sao lưu chứ không qua ô điền
      ctx.cau_hinh = donCauHinh(loai, docCauHinh(r.cau_hinh));
      let n = 0;
      for await (const tin of loai.lay(ctx)) {
        await nhan(tin);
        if (++n >= toiDaTin) break;
      }
    } catch (e) {
      if (!(e instanceof DuTrang)) loi = e;
      suongSe = !(e instanceof BiChan);
    }
    // bị chặn thì để cửa sổ Chrome mở cho người dùng tự xử lý
    if (loai.can_chrome && suongSe) await chrome.dong();
    if (loi && !(loi instanceof BiChan || loi instanceof LoiTrang || loi instanceof DaDung || loi instanceof Loi)) {
      app.log('gom', r.loai, loi?.stack ?? loi);
      loi = new LoiTrang('App đọc trang này bị lỗi. Chi tiết nằm trong data/nhat-ky.log.');
    }
    return { ...dem, loi };
  }

  async function motNguon(r) {
    const batDau = bayGio();
    const luot = Number(q.batDau.run(r.id, batDau).lastInsertRowid);
    dang = { nguon_id: r.id, nguon: r.ten, buoc: 'Đang bắt đầu', thay: 0, moi: 0 };
    const dem = { moi: 0, trung: 0, an: 0 };
    let aiHong = false;
    const { signal } = huy;
    const khiDung = new Promise((_, hong) => signal.addEventListener('abort', () => hong(new DaDung()), { once: true }));
    khiDung.catch(() => {});
    const kq = await chayNguon(r, {
      toiDaTin: TOI_DA_TIN,
      async nhan({ tieu_de, cong_ty, noi_lam, chu_goc, link, dang_ngay, goi_y, tu_dan }) {
        let luu;
        try {
          luu = app.doc.luuTin({ nguon_id: r.id, nguon_ten: r.ten, link, tieu_de, cong_ty, noi_lam, chu_goc, dang_ngay, goi_y, ...(tu_dan ? { tu_dan } : {}) });
        } catch (e) {
          if (!(e instanceof Loi)) app.log('lưu tin lỗi', r.loai, link, e?.stack ?? e);
          return;
        }
        dem[luu.ket]++;
        dang.moi = dem.moi;
        const bang = app.caiDat.lay('ai_doc_tin');
        if (luu.ket !== 'moi' || bang === 'luat' || aiHong) return;
        dang.buoc = 'Đang nhờ AI đọc tin';
        try {
          // bấm Dừng thì không bắt đợi AI trả lời xong
          await Promise.race([app.doc.docLai(luu.id, bang), khiDung]);
        } catch (e) {
          if (e instanceof DaDung) return;
          // tin vẫn còn bản đọc bằng luật. Hết lượt hay chưa đăng nhập thì các tin sau cũng vậy, khỏi hỏi nữa
          app.log('AI đọc tin lỗi', e?.ma ?? '', e?.message);
          if (e?.ma !== 'ai_sai_khuon') aiHong = true;
        }
      },
    });
    const { trang_thai, ly_do, so_lan_0, ok } = ketLuan(r, kq);
    const luc = bayGio();
    q.xongLuot.run(luc, kq.thay, dem.moi, dem.trung + kq.daCo, dem.an, kq.loi ? app.biMat.che(kq.loi.message) : null, luot);
    q.xongNguon.run(trang_thai, ly_do && app.biMat.che(ly_do), luc, ok ? luc : null, so_lan_0, r.id);
  }

  function ketLuan(r, { thay, loi }) {
    if (loi instanceof DaDung) return { trang_thai: r.trang_thai, ly_do: r.ly_do, so_lan_0: r.so_lan_0 };
    if (loi instanceof BiChan) return { trang_thai: 'bi_chan', ly_do: loi.message, so_lan_0: r.so_lan_0 };
    if (loi) return { trang_thai: 'loi', ly_do: loi.message, so_lan_0: r.so_lan_0 };
    const so_lan_0 = thay ? 0 : r.so_lan_0 + 1;
    if (so_lan_0 >= LAN_0_LA_HONG && q.tungCo.get(r.id)) return { trang_thai: 'nghi_hong', ly_do: `${so_lan_0} lượt liền không thấy tin nào, dù trước đó có. Có thể trang đã đổi cách hiện. Mở thử trang đó xem còn tin không.`, so_lan_0 };
    return { trang_thai: 'ok', ly_do: null, so_lan_0, ok: true };
  }

  /** Chiếm chỗ chạy rồi làm viec ở nền. */
  function chiem(viec) {
    if (dang) throw new Loi('dang_gom', 'Đang gom rồi. Đợi xong hoặc bấm Dừng.', 409);
    dang = { nguon_id: null, nguon: '', buoc: 'Đang bắt đầu', thay: 0, moi: 0 };
    huy = new AbortController();
    const p = (async () => {
      try {
        return await viec();
      } finally {
        dang = null;
      }
    })();
    viecDangChay = p.catch((e) => app.log('gom lỗi', e?.stack ?? e));
    return p;
  }

  const chayNhieu = (cac) =>
    void chiem(async () => {
      for (const r of cac) {
        if (huy.signal.aborted) break;
        // đọc lại: người dùng có thể vừa tắt, sửa hay xoá nguồn trong lúc các nguồn trước chạy
        const nay = q.mot.get(r.id);
        if (nay) await motNguon(nay);
      }
    }).catch(() => {});

  const denHan = (r, luc) => !r.lan_cuoi || Date.parse(r.lan_cuoi) + r.nhip_phut * 60000 <= luc;
  const tuChay = () => db.prepare("SELECT * FROM nguon WHERE bat = 1 AND trang_thai <> 'bi_chan' ORDER BY id").all();

  const gom = {
    timLoai,
    chrome,
    loai: NGUON,
    layNguon,
    dangChay: () => Boolean(dang),
    dang: () => dang && { nguon: dang.nguon, nguon_id: dang.nguon_id, buoc: dang.buoc, thay: dang.thay, moi: dang.moi },

    /** Gom ở nền. Có nguonId: chạy đúng nguồn đó, kể cả đang bị chặn hay đang tắt (người dùng bấm). Không có: mọi nguồn đang bật, trừ nguồn bị chặn. */
    chay(nguonId) {
      const cac = nguonId === undefined || nguonId === null ? tuChay() : [layNguon(nguonId)];
      if (!cac.length) throw new Loi('khong_nguon', 'Chưa có trang nào gom được. Bật một trang, hoặc xử lý trang đang bị chặn.');
      chayNhieu(cac);
    },
    /** Gom thử, không lưu: {tin: tối đa 5, loi} */
    thu(id) {
      const r = layNguon(id);
      return chiem(async () => {
        dang.nguon = r.ten;
        const tin = [];
        const kq = await chayNguon(r, { toiDaTin: 5, thu: true, nhan: (t) => void tin.push(t) });
        if (kq.loi instanceof BiChan) q.xongNguon.run('bi_chan', app.biMat.che(kq.loi.message), r.lan_cuoi, null, r.so_lan_0, r.id);
        else if (tin.length && r.trang_thai !== 'ok') q.xongNguon.run('ok', null, r.lan_cuoi, null, 0, r.id);
        const gon = tin.map(({ link, tieu_de, cong_ty, noi_lam, dang_ngay, goi_y, chu_goc }) => ({ link, tieu_de, cong_ty, noi_lam, dang_ngay, han_nop: goi_y?.han_nop ?? null, trich: cat(chu_goc, 300) }));
        return { tin: gon, loi: kq.loi ? app.biMat.che(kq.loi.message) : tin.length ? null : 'Vào được trang nhưng không thấy tin nào hợp từ khoá.' };
      });
    },
    dung() {
      huy?.abort();
    },
    xong: () => viecDangChay,

    henKe() {
      if (!app.caiDat.lay('tu_gom')) return null;
      const cac = tuChay().map((r) => (r.lan_cuoi ? Date.parse(r.lan_cuoi) + r.nhip_phut * 60000 : Date.now()));
      return cac.length ? new Date(Math.max(Date.now(), Math.min(...cac))).toISOString() : null;
    },
    /** Mỗi phút xem có nguồn nào tới giờ không. Máy ngủ dậy thì lần xem kế tiếp tự bắt kịp. */
    batHen(moiMs = 60000) {
      clearInterval(hen);
      hen = setInterval(() => {
        try {
          if (dang || !app.caiDat.lay('tu_gom')) return;
          const cac = tuChay().filter((r) => denHan(r, Date.now()));
          if (cac.length) chayNhieu(cac);
        } catch (e) {
          app.log('hẹn giờ lỗi', e?.stack ?? e);
        }
      }, moiMs);
      hen.unref();
    },
    async dong() {
      clearInterval(hen);
      huy?.abort();
      app.ai?.dong?.();
      await Promise.race([viecDangChay, nguThat(2500)]);
      await Promise.race([chrome.dong(), nguThat(1000)]);
    },
  };
  return gom;
}

/** Dọn cấu hình theo các trường loại đó khai báo. Mật khẩu không bao giờ nằm trong cấu hình. */
export function donCauHinh(loai, vao) {
  if (vao !== undefined && (typeof vao !== 'object' || vao === null || Array.isArray(vao))) throw new Loi('sai', 'Phần điền của trang bị hỏng. Tải lại trang rồi thử lại.');
  const c = {};
  for (const t of loai.truong) {
    if (t.kieu === 'mat_khau') continue;
    const v = vao?.[t.khoa];
    if (t.kieu === 'co') c[t.khoa] = v === true;
    else {
      const chu = cat(sach(v ?? ''), 4000);
      if (chu) c[t.khoa] = chu;
      else if (t.bat_buoc) throw new Loi('thieu', `Chưa điền: ${t.ten}.`);
    }
  }
  return loai.kiem ? loai.kiem(c) : c;
}

export function docCauHinh(s) {
  try {
    const o = JSON.parse(s);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch {
    return {};
  }
}
