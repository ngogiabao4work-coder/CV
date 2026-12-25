import { readFileSync, writeFileSync, renameSync, existsSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { Loi } from './loi.js';

// Khoá và mật khẩu nằm riêng ở data/bi-mat.json: không vào CSDL, không vào file sao lưu, không trả về giao diện.
const TEN = new Set(['gemini_khoa', 'mail_mat_khau']);

export function moBiMat(thuMuc) {
  const tep = join(thuMuc, 'bi-mat.json');
  const doc = () => {
    try {
      const o = JSON.parse(readFileSync(tep, 'utf8'));
      if (typeof o !== 'object' || o === null || Array.isArray(o)) return {};
      return Object.fromEntries(Object.entries(o).filter(([k, v]) => TEN.has(k) && typeof v === 'string'));
    } catch {
      return {};
    }
  };
  const kiem = (ten) => {
    if (!TEN.has(ten)) throw new Loi('bi_mat_la', 'Không có loại khoá này.');
  };
  return {
    lay: (ten) => doc()[ten] || null,
    co: () => Object.fromEntries([...TEN].map((t) => [t, Boolean(doc()[t])])),
    dat(ten, giaTri) {
      kiem(ten);
      const o = existsSync(tep) ? doc() : {};
      const v = String(giaTri ?? '').trim();
      if (v) o[ten] = v;
      else delete o[ten];
      writeFileSync(tep + '.tam', JSON.stringify(o), { mode: 0o600 });
      renameSync(tep + '.tam', tep);
      try {
        chmodSync(tep, 0o600);
      } catch {}
    },
    /** Xoá mọi khoá khỏi một chuỗi trước khi ghi log hoặc báo lỗi. */
    che(s) {
      let t = String(s ?? '');
      for (const v of Object.values(doc())) if (v && v.length > 3) t = t.split(v).join('•••');
      return t;
    },
  };
}
