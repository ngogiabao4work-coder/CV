import { Loi } from '../loi/loi.js';
import { sach } from '../loi/chu.js';
import { docDocx } from './docx.js';
import { nhapCv } from './nhap.js';
import { moKho } from './kho.js';

export function moPhan(app) {
  app.cv = moKho(app);
}

function nhap({ chu, docx_base64 }) {
  if (docx_base64 !== undefined) return nhapCv(docDocx(docx_base64));
  if (typeof chu !== 'string' || sach(chu).length < 10) throw new Loi('cv_trong', 'Dán chữ trong CV vào, hoặc chọn tệp .docx.');
  return nhapCv(chu);
}

export const routes = (app) => [
  ['GET', '/api/cv', () => app.cv.xem()],
  ['PUT', '/api/cv/dieu-kien', ({ body }) => ({ dieu_kien: app.cv.datDieuKien(body) })],
  ['POST', '/api/cv/nhap', ({ body }) => nhap(body)],
  ['POST', '/api/cv/luu-nhap', ({ body }) => app.cv.luuNhap(body)],
  ['PUT', '/api/cv/ky-nang/:id', ({ params, body }) => {
    app.cv.datKyNang(params.id, body);
    return { ok: true };
  }],
  ['POST', '/api/viec', ({ body }) => ({ viec: app.cv.themViec(body) })],
  ['PATCH', '/api/viec/:id', ({ params, body }) => ({ viec: app.cv.suaViec(params.id, body) })],
  ['DELETE', '/api/viec/:id', ({ params }) => {
    app.cv.xoaViec(params.id);
    return { ok: true };
  }],
];
