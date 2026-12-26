import { Loi } from '../loi/loi.js';
import { sach } from '../loi/chu.js';
import { docTin } from './luat.js';
import { moKhoTin } from './kho-tin.js';
import { DANH_MUC } from './ky-nang.js';

export function moPhan(app) {
  app.doc = {
    docTin: (chu, meta = {}) => docTin(chu, meta, app.homNay()),
    danhMuc: DANH_MUC,
    ...moKhoTin(app),
  };
}

export const routes = (app) => [
  ['GET', '/api/tin', ({ query }) => app.doc.danhSach(query)],
  ['POST', '/api/tin/dan', async ({ body }) => {
    if (typeof body.chu !== 'string' || sach(body.chu).length < 20) throw new Loi('chu_ngan', 'Dán nguyên văn tin tuyển vào đây, ít nhất vài dòng.');
    const kq = app.doc.luuTin({ nguon_ten: 'Tự dán', link: body.link ?? null, tieu_de: typeof body.tieu_de === 'string' ? body.tieu_de : '', chu_goc: body.chu, tu_dan: true });
    const bang = app.caiDat.lay('ai_doc_tin');
    if (kq.ket === 'moi' && bang !== 'luat') {
      try {
        await app.doc.docLai(kq.id, bang);
      } catch (e) {
        if (!(e instanceof Loi)) app.log('DOC AI LOI', e?.stack ?? e);
        return { ...kq, luu_y: `Chưa đọc được bằng AI nên app dùng cách đọc trên máy. ${e instanceof Loi ? e.message : ''}`.trim() };
      }
    }
    return kq;
  }],
  ['POST', '/api/tin/anh', async ({ body }) => {
    if (typeof body.base64 !== 'string' || !body.base64) throw new Loi('anh_trong', 'Chưa có ảnh nào.');
    if (!/^image\/(?:png|jpeg|webp)$/.test(body.kieu ?? '')) throw new Loi('anh_kieu', 'Chỉ đọc được ảnh PNG, JPG hoặc WebP.');
    const chon = app.caiDat.lay('ai_doc_tin');
    const s = await app.ai.sanSang();
    const bang = chon !== 'luat' ? chon : s.gemini?.co ? 'gemini' : s.claude?.co ? 'claude' : null;
    if (!bang) throw new Loi('chua_co_ai', 'Đọc chữ trong ảnh cần AI. Thêm khoá Gemini trong Cài đặt, hoặc gõ lại phần chữ.');
    // Cài đặt đang là "không dùng AI": không tự gửi ảnh đi khi người dùng chưa đồng ý cho đúng lần này.
    if (chon === 'luat' && body.dong_y !== true) throw new Loi('can_dong_y', `Đọc ảnh thì app phải gửi ảnh cho ${bang === 'gemini' ? 'Gemini' : 'Claude'}, mà bạn đang chọn không dùng AI. Đồng ý gửi ảnh này thì bấm lại, hoặc gõ phần chữ vào.`, 409);
    return { chu: await app.ai.docAnh({ bang, base64: body.base64, kieu: body.kieu }) };
  }],
  ['POST', '/api/tin/nhieu', ({ body }) => app.doc.suaNhieu(body.ids, body.trang_thai)],
  ['GET', '/api/tin/:id', ({ params }) => app.doc.chiTiet(params.id)],
  ['PATCH', '/api/tin/:id', ({ params, body }) => ({ tin: app.doc.sua(params.id, body) })],
  ['POST', '/api/tin/:id/doc-lai', async ({ params, body }) => ({ tin: await app.doc.docLai(params.id, body.bang ?? 'luat') })],
  ['DELETE', '/api/tin/:id', ({ params }) => app.doc.xoa(params.id)],
];
