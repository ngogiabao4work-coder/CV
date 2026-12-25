import { Loi, khongThay } from '../loi/loi.js';
import { cachNgay, hienNgay } from '../loi/ngay.js';
import { bam } from '../loi/chu.js';
import { Tep } from '../loi/http.js';
import * as kiem from './kiem.js';
import { moDon } from './don.js';
import { moBaiDang } from './bai-dang.js';
import { moHomNay } from './hom-nay.js';
import { thongKe } from './thong-ke.js';
import { taoIcs, linkGoogle } from './lich.js';

export function moPhan(app) {
  const don = moDon(app);
  const bai = moBaiDang(app);
  const homNay = moHomNay(app, don);

  /** Dữ liệu cho một lời nhắc trong lịch. */
  function nhac(loai, id) {
    if (loai === 'han') {
      const t = app.doc.layTin(kiem.so(id, 'tin này'));
      if (!t) throw khongThay('tin này');
      if (!t.han_nop) throw new Loi('chua_co_han', 'Tin này chưa có hạn nộp. Ghi hạn vào rồi thêm vào lịch.');
      if (!t.han_xac_nhan) throw new Loi('han_chua_xac_nhan', `Hạn ${hienNgay(t.han_nop)} do máy đọc. Bấm xác nhận hạn trước khi thêm vào lịch.`, 409);
      const con = cachNgay(app.homNay(), t.han_nop);
      if (con < 0) throw new Loi('qua_han', `Tin này đã hết hạn từ ${hienNgay(t.han_nop)}.`, 409);
      return {
        uid: `han-${t.id}-${bam(t.thay_luc).slice(0, 8)}`,
        ngay: t.han_nop,
        ten: `Hạn nộp: ${t.cong_ty || t.tieu_de || 'tin thực tập'}`,
        mo_ta: [t.cong_ty && t.tieu_de, `Hạn nộp ${hienNgay(t.han_nop)}.`, t.link && `Tin: ${t.link}`].filter(Boolean).join('\n'),
        link: t.link,
        // 9 giờ sáng hai hôm trước, 9 giờ sáng hôm trước; hạn sát quá thì 8 giờ sáng ngày cuối.
        nhac: con >= 3 ? ['-PT39H', '-PT15H'] : con >= 1 ? ['-PT15H', 'PT8H'] : ['PT8H'],
        tep: `han-nop-${t.id}.ics`,
      };
    }
    if (loai === 'hoi-lai') {
      const d = don.lay(id);
      if (!d.hoi_lai_ngay) throw new Loi('chua_co_ngay', 'Đơn này chưa có ngày hỏi lại.');
      return {
        uid: `hoi-lai-${d.id}`,
        ngay: d.hoi_lai_ngay,
        ten: `Hỏi lại ${d.cong_ty}`,
        mo_ta: [d.vi_tri, `Đã gửi ngày ${hienNgay(d.gui_ngay)}${d.kenh ? ` qua ${d.kenh}` : ''}.`].filter(Boolean).join('\n'),
        nhac: ['PT9H'],
        tep: `hoi-lai-${d.id}.ics`,
      };
    }
    if (loai === 'phong-van') {
      const s = app.db.prepare("SELECT * FROM su_kien WHERE id = ? AND loai = 'phong_van'").get(kiem.so(id, 'lịch phỏng vấn này'));
      if (!s) throw khongThay('lịch phỏng vấn này');
      const d = don.lay(s.don_id);
      return { uid: `phong-van-${s.id}`, ngay: s.ngay, ten: `Phỏng vấn ${d.cong_ty}`, mo_ta: [d.vi_tri, s.ghi_chu].filter(Boolean).join('\n'), nhac: ['-PT15H', 'PT7H'], tep: `phong-van-${s.id}.ics` };
    }
    throw khongThay('loại lịch này');
  }

  app.dang = {
    homNay,
    donCuaTin: don.cuaTin,
    don,
    bai,
    nhac,
    tatCa() {
      const ds = don.tatCa();
      return { don: ds, bai_dang: bai.tatCa(), thong_ke: thongKe(ds, { homNay: app.homNay(), imLangSau: app.caiDat.lay('im_lang_sau'), lienHe: bai.soLienHe() }) };
    },
  };
}

export const routes = (app) => {
  const { dang } = app;
  return [
    ['GET', '/api/hom-nay', () => dang.homNay()],
    ['GET', '/api/dang', () => dang.tatCa()],

    ['POST', '/api/don', ({ body }) => dang.don.them(body)],
    ['PATCH', '/api/don/:id', ({ params, body }) => dang.don.sua(params.id, body)],
    ['DELETE', '/api/don/:id', ({ params }) => dang.don.xoa(params.id)],
    ['POST', '/api/don/:id/su-kien', ({ params, body }) => dang.don.themSuKien(params.id, body)],
    ['DELETE', '/api/don/:id/su-kien/:sk', ({ params }) => dang.don.xoaSuKien(params.id, params.sk)],

    ['POST', '/api/bai-dang', ({ body }) => dang.bai.them(body)],
    ['PATCH', '/api/bai-dang/:id', ({ params, body }) => dang.bai.sua(params.id, body)],
    ['DELETE', '/api/bai-dang/:id', ({ params }) => dang.bai.xoa(params.id)],
    ['POST', '/api/bai-dang/:id/lien-he', ({ params, body }) => dang.bai.themLienHe(params.id, body)],
    ['DELETE', '/api/bai-dang/:id/lien-he/:lh', ({ params }) => dang.bai.xoaLienHe(params.id, params.lh)],

    ['GET', '/api/lich/:loai/:id', ({ params }) => {
      const n = dang.nhac(params.loai, params.id);
      return new Tep(taoIcs(n), { kieu: 'text/calendar; charset=utf-8; method=PUBLISH', ten: n.tep });
    }],
    ['GET', '/api/lich-google/:loai/:id', ({ params }) => ({ link: linkGoogle(dang.nhac(params.loai, params.id)) })],
  ];
};
