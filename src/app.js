import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appendFileSync, statSync, renameSync } from 'node:fs';
import { moDb, saoLuuNgay, xuatTatCa, napTatCa } from './loi/db.js';
import { moCaiDat } from './loi/cai-dat.js';
import { moBiMat } from './loi/bi-mat.js';
import { taoMayChu, Tep } from './loi/http.js';
import { homNay } from './loi/ngay.js';
import { Loi } from './loi/loi.js';
import * as doc from './doc/route.js';
import * as gom from './gom/route.js';
import * as cv from './cv/route.js';
import * as duyet from './duyet/route.js';
import * as dang from './dang/route.js';
import * as ai from './ai/route.js';

export const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PHIEN_BAN = '1.0.0';

/**
 * Dựng app. Các phần nói chuyện với nhau qua `app`:
 *   app.db, app.caiDat, app.biMat, app.log, app.thuMuc
 *   app.doc, app.gom, app.cv, app.duyet, app.dang, app.ai  (mỗi phần tự gắn trong moPhan)
 */
export function taoApp({ thuMuc = join(GOC, 'data'), cong = 4180, homNayGia = null, ghiLog = true } = {}) {
  const db = moDb(thuMuc);
  const biMat = moBiMat(thuMuc);
  const tepLog = join(thuMuc, 'nhat-ky.log');
  const log = (...a) => {
    if (!ghiLog) return;
    try {
      if ((statSync(tepLog, { throwIfNoEntry: false })?.size ?? 0) > 2e6) renameSync(tepLog, tepLog + '.cu');
      appendFileSync(tepLog, `${new Date().toISOString()} ${biMat.che(a.map(String).join(' '))}\n`);
    } catch {}
  };
  const app = { db, biMat, log, thuMuc, caiDat: moCaiDat(db), homNay: () => homNayGia ?? homNay() };
  const phan = [ai, doc, cv, duyet, dang, gom];
  for (const p of phan) p.moPhan?.(app);

  const routes = [
    ['GET', '/api/song', () => ({ app: 'radar-thuc-tap', phien_ban: PHIEN_BAN })],
    ['GET', '/api/khoi-dong', ({ ma }) => ({ ma_phien: ma, phien_ban: PHIEN_BAN, hom_nay: app.homNay(), cai_dat: app.caiDat.tatCa(), bi_mat: biMat.co() })],
    ['PUT', '/api/cai-dat', ({ body }) => {
      for (const [k, v] of Object.entries(body)) app.caiDat.dat(k, v);
      return { cai_dat: app.caiDat.tatCa() };
    }],
    ['PUT', '/api/bi-mat', ({ body }) => {
      biMat.dat(body.ten, body.gia_tri);
      return { bi_mat: biMat.co() };
    }],
    ['GET', '/api/sao-luu', () => new Tep(JSON.stringify(xuatTatCa(db)), { kieu: 'application/json; charset=utf-8', ten: `radar-thuc-tap-${app.homNay()}.json` })],
    ['POST', '/api/nap-lai', ({ body }) => {
      if (app.gom?.dangChay?.()) throw new Loi('dang_gom', 'Đang gom tin. Dừng gom rồi hãy nạp lại.', 409);
      return napTatCa(db, thuMuc, body);
    }],
    ...phan.flatMap((p) => p.routes(app)),
  ];
  const may = taoMayChu({ routes, thuMucTinh: join(GOC, 'public'), cong, log, che: biMat.che });
  app.may = may;
  app.dong = async () => {
    await app.gom?.dong?.();
    await new Promise((r) => {
      may.close(r);
      may.closeAllConnections?.();
    });
    db.close();
  };
  try {
    saoLuuNgay(db, thuMuc);
  } catch (e) {
    log('SAO LUU LOI', e);
  }
  return app;
}
