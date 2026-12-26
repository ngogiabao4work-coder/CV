import { Loi } from '../loi/loi.js';
import { kyNang, tenThap } from '../doc/ky-nang.js';
import { moKet } from './ket.js';
import { soBangAi, vietThuAi } from './ai.js';
import { soanThu } from './thu.js';

export function moPhan(app) {
  app.duyet = moKet(app);
}

/** Kỹ năng chưa hỏi đáng hỏi nhất: bắt buộc trước, rồi thứ nhiều tin khác cũng đòi. */
function hoi(app, tin) {
  const chua = app.duyet.ket(tin).yeu_cau.filter((y) => y.muc === 'chua_hoi');
  if (!chua.length) return { cau_hoi: null };
  const dem = new Map(app.cv.xem().can.map((c) => [c.id, c.so_tin]));
  const [y] = [...chua].sort((a, b) => Number(b.loai === 'bat_buoc') - Number(a.loai === 'bat_buoc') || Number(Boolean(a.mot_trong)) - Number(Boolean(b.mot_trong)) || (dem.get(b.ky_nang) ?? 0) - (dem.get(a.ky_nang) ?? 0));
  return { cau_hoi: { id: y.ky_nang, ten: kyNang(y.ky_nang).ten, cau: `Bạn đã từng dùng ${tenThap(y.ky_nang)} trong bài tập, đồ án hay chỗ làm nào chưa?`, goc: y.goc } };
}

async function thu(app, tin, body) {
  if (body.bang !== undefined && !['luat', 'claude', 'gemini', null].includes(body.bang)) throw new Loi('bang_la', 'Chỉ viết được bằng luật, Claude hoặc Gemini.');
  const kl = app.duyet.ket(tin);
  const viet = body.bang && body.bang !== 'luat' ? await vietThuAi(app, tin, kl, body.bang) : {};
  return soanThu(tin, kl, app.duyet.kho(), viet);
}

export const routes = (app) => [
  ['GET', '/api/duyet/:id', ({ params }) => app.duyet.ket(app.doc.layTin(params.id))],
  ['GET', '/api/duyet/:id/hoi', ({ params }) => hoi(app, app.doc.layTin(params.id))],
  ['POST', '/api/duyet/:id/ai', ({ params, body }) => soBangAi(app, app.doc.layTin(params.id), body.bang)],
  ['POST', '/api/duyet/:id/thu', ({ params, body }) => thu(app, app.doc.layTin(params.id), body)],
];
