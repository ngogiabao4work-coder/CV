import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, rmSync, existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { Loi } from './loi.js';
import { homNay, ngayHopLe } from './ngay.js';
import { linkSach, linkChuan } from './chu.js';
import { laCaiDat, caiDatDung } from './cai-dat.js';
import { giaoDich } from './giao-dich.js';

// Mỗi phần tử là một lần nâng cấp. Chỉ thêm vào cuối, không sửa cái cũ.
const NANG_CAP = [
  `
CREATE TABLE cai_dat (khoa TEXT PRIMARY KEY, gia_tri TEXT NOT NULL) STRICT;

-- 1. GOM
CREATE TABLE nguon (
  id INTEGER PRIMARY KEY,
  loai TEXT NOT NULL,                 -- tên khối trong src/gom/nguon
  ten TEXT NOT NULL,
  cau_hinh TEXT NOT NULL DEFAULT '{}',
  bat INTEGER NOT NULL DEFAULT 1,
  nhip_phut INTEGER NOT NULL DEFAULT 360,
  trang_thai TEXT NOT NULL DEFAULT 'chua_chay', -- chua_chay | ok | loi | bi_chan | nghi_hong
  ly_do TEXT,
  lan_cuoi TEXT, lan_ok TEXT,
  so_lan_0 INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TABLE luot_gom (
  id INTEGER PRIMARY KEY,
  nguon_id INTEGER REFERENCES nguon(id) ON DELETE CASCADE,
  bat_dau TEXT NOT NULL, ket_thuc TEXT,
  thay INTEGER NOT NULL DEFAULT 0, moi INTEGER NOT NULL DEFAULT 0, trung INTEGER NOT NULL DEFAULT 0, an INTEGER NOT NULL DEFAULT 0,
  loi TEXT
) STRICT;
CREATE TABLE tin (
  id INTEGER PRIMARY KEY,
  nguon_id INTEGER REFERENCES nguon(id) ON DELETE SET NULL,
  nguon_ten TEXT NOT NULL,            -- còn đọc được khi nguồn đã xoá
  link TEXT, link_chuan TEXT,
  tieu_de TEXT NOT NULL DEFAULT '', cong_ty TEXT NOT NULL DEFAULT '', noi_lam TEXT NOT NULL DEFAULT '',
  chu_goc TEXT NOT NULL,              -- nguyên văn tin, chỉ là dữ liệu, không bao giờ coi là lệnh
  van_tay TEXT NOT NULL,              -- băm nội dung, để gộp trùng
  thay_luc TEXT NOT NULL, dang_ngay TEXT,
  phieu TEXT, doc_bang TEXT, doc_luc TEXT, -- doc_bang: luat | claude | gemini | nguoi
  han_nop TEXT, han_xac_nhan INTEGER NOT NULL DEFAULT 0,
  trang_thai TEXT NOT NULL DEFAULT 'moi', -- moi | giu | se_nop | da_nop | bo
  an INTEGER NOT NULL DEFAULT 0, ly_do_an TEXT, -- bộ lọc giấu đi, luôn có lý do, xem lại được
  trung_voi INTEGER REFERENCES tin(id) ON DELETE SET NULL,
  ghi_chu TEXT NOT NULL DEFAULT ''
) STRICT;
CREATE UNIQUE INDEX tin_link ON tin(link_chuan) WHERE link_chuan IS NOT NULL;
CREATE INDEX tin_vantay ON tin(van_tay);
CREATE INDEX tin_loc ON tin(an, trang_thai, han_nop);

-- 2. CV
CREATE TABLE viec (
  id INTEGER PRIMARY KEY,
  ten TEXT NOT NULL, mo_ta TEXT NOT NULL DEFAULT '', so_lieu TEXT NOT NULL DEFAULT '', bang_chung TEXT NOT NULL DEFAULT '',
  kieu TEXT NOT NULL DEFAULT 'tu_lam', -- tu_lam | nhom | ai_ho_tro | chua_ro
  ky_nang TEXT NOT NULL DEFAULT '[]', -- mảng id kỹ năng
  trang_thai TEXT NOT NULL DEFAULT 'cho_duyet', -- cho_duyet | dung | sai
  tao_luc TEXT NOT NULL
) STRICT;
CREATE TABLE ky_nang_toi (
  id TEXT PRIMARY KEY,                -- id trong danh mục kỹ năng
  muc TEXT NOT NULL,                  -- co | moi_hoc | chua_tung (không có dòng = chưa hỏi)
  ghi_chu TEXT NOT NULL DEFAULT '', sua_luc TEXT NOT NULL
) STRICT;

-- 4. ĐĂNG
CREATE TABLE don (                    -- đã GỬI vào một tin hoặc một nơi
  id INTEGER PRIMARY KEY,
  tin_id INTEGER UNIQUE REFERENCES tin(id) ON DELETE SET NULL,
  cong_ty TEXT NOT NULL, vi_tri TEXT NOT NULL DEFAULT '', kenh TEXT NOT NULL DEFAULT '', nguon_ten TEXT NOT NULL DEFAULT '',
  gui_ngay TEXT NOT NULL, ban_cv TEXT NOT NULL DEFAULT '',
  trang_thai TEXT NOT NULL DEFAULT 'dang_cho', -- dang_cho | phong_van | nhan | tu_choi | im_lang | rut
  hoi_lai_ngay TEXT, hoi_lai_xong INTEGER NOT NULL DEFAULT 0,
  tra_loi_ngay TEXT, ghi_chu TEXT NOT NULL DEFAULT ''
) STRICT;
CREATE TABLE su_kien (
  id INTEGER PRIMARY KEY, don_id INTEGER NOT NULL REFERENCES don(id) ON DELETE CASCADE,
  ngay TEXT NOT NULL, loai TEXT NOT NULL, ghi_chu TEXT NOT NULL DEFAULT ''
) STRICT;
CREATE TABLE bai_dang (               -- đã ĐĂNG hồ sơ/bài tìm việc để người ta tìm mình
  id INTEGER PRIMARY KEY,
  nen_tang TEXT NOT NULL, loai TEXT NOT NULL DEFAULT 'ho_so', -- ho_so | bai_viet
  link TEXT, dang_ngay TEXT NOT NULL, lam_moi_ngay TEXT, dang_mo INTEGER NOT NULL DEFAULT 1, ghi_chu TEXT NOT NULL DEFAULT ''
) STRICT;
CREATE TABLE lien_he (                -- có người tìm tới từ một bài đăng
  id INTEGER PRIMARY KEY, bai_dang_id INTEGER NOT NULL REFERENCES bai_dang(id) ON DELETE CASCADE,
  ngay TEXT NOT NULL, ai TEXT NOT NULL DEFAULT '', ghi_chu TEXT NOT NULL DEFAULT ''
) STRICT;
CREATE TABLE ai_dung (ngay TEXT NOT NULL, bang TEXT NOT NULL, lan INTEGER NOT NULL, PRIMARY KEY (ngay, bang)) STRICT;
`,
];

export const PHIEN_BAN_DB = NANG_CAP.length;
export const BANG = ['cai_dat', 'nguon', 'luot_gom', 'tin', 'viec', 'ky_nang_toi', 'don', 'su_kien', 'bai_dang', 'lien_he', 'ai_dung'];

export function moDb(thuMuc) {
  mkdirSync(join(thuMuc, 'sao-luu'), { recursive: true });
  const db = new DatabaseSync(join(thuMuc, 'radar.db'), { timeout: 5000 });
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON;');
  const cu = db.prepare('PRAGMA user_version').get().user_version;
  if (cu > PHIEN_BAN_DB) {
    db.close();
    throw new Loi('db_moi_hon', 'Dữ liệu này thuộc bản app mới hơn. Hãy cập nhật app rồi mở lại.');
  }
  if (cu > 0 && cu < PHIEN_BAN_DB) chupLai(db, thuMuc, `truoc-nang-cap-${cu}`);
  for (let v = cu; v < PHIEN_BAN_DB; v++)
    giaoDich(db, () => {
      // Hai bản mở cùng lúc: bản kia có thể vừa nâng cấp xong trong lúc mình chờ khoá.
      if (db.prepare('PRAGMA user_version').get().user_version > v) return;
      db.exec(NANG_CAP[v] + `; PRAGMA user_version = ${v + 1};`);
    });
  return db;
}

export { giaoDich };

/** Chụp cả CSDL ra data/sao-luu. Trả về tên tệp. */
export function chupLai(db, thuMuc, nhan) {
  let ten = `${nhan}.db`;
  for (let i = 2; existsSync(join(thuMuc, 'sao-luu', ten)); i++) ten = `${nhan}-${i}.db`;
  // Ghi ra tên tạm trước: tắt máy giữa chừng thì không để lại bản dở mang tên thật.
  const tam = join(thuMuc, 'sao-luu', `${nhan}.dang-ghi`);
  rmSync(tam, { force: true });
  db.prepare('VACUUM INTO ?').run(tam);
  renameSync(tam, join(thuMuc, 'sao-luu', ten));
  return ten;
}

/** Mỗi ngày một bản, giữ 7 bản gần nhất. */
export function saoLuuNgay(db, thuMuc) {
  const kho = join(thuMuc, 'sao-luu');
  const ten = `ngay-${homNay()}`;
  if (!existsSync(join(kho, ten + '.db'))) chupLai(db, thuMuc, ten);
  const cu = readdirSync(kho).filter((f) => /^ngay-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
  for (const f of cu.slice(0, -7)) rmSync(join(kho, f), { force: true });
}

export function xuatTatCa(db) {
  return { loai: 'radar-thuc-tap', phien_ban: PHIEN_BAN_DB, xuat_luc: new Date().toISOString(), bang: Object.fromEntries(BANG.map((b) => [b, db.prepare(`SELECT * FROM ${b}`).all()])) };
}

const hong = (b) => new Loi('nap_hong', `Tệp sao lưu có chỗ hỏng ở phần "${b}" nên chưa nạp gì. Dữ liệu cũ còn nguyên.`);
const laObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const COT_JSON = { nguon: { cau_hinh: laObj }, tin: { phieu: laPhieu }, viec: { ky_nang: (v) => Array.isArray(v) && v.every((x) => typeof x === 'string') } };
const COT_NGAY = { tin: ['han_nop', 'dang_ngay'], don: ['gui_ngay', 'hoi_lai_ngay', 'tra_loi_ngay'], su_kien: ['ngay'], bai_dang: ['dang_ngay', 'lam_moi_ngay'], lien_he: ['ngay'], ai_dung: ['ngay'] };
const COT_LUC = { nguon: ['lan_cuoi', 'lan_ok'], luot_gom: ['bat_dau', 'ket_thuc'], tin: ['thay_luc', 'doc_luc'], viec: ['tao_luc'], ky_nang_toi: ['sua_luc'] };

function laPhieu(v) {
  return laObj(v) && (v.yeu_cau === undefined || (Array.isArray(v.yeu_cau) && v.yeu_cau.every(laObj))) && ['noi_lam', 'han_nop', 'thoi_gian', 'sinh_vien', 'tro_cap', 'cach_nop', 'goc'].every((k) => v[k] === undefined || v[k] === null || laObj(v[k]));
}

/** Tệp nạp vào là dữ liệu lạ: kiểm từng dòng, sai thì từ chối cả tệp. Trả về dòng đã dọn. */
function kiemDong(b, dong) {
  if (!laObj(dong)) throw hong(b);
  const d = { ...dong };
  for (const [c, dung] of Object.entries(COT_JSON[b] ?? {})) {
    if (d[c] === null || d[c] === undefined) continue;
    let v;
    try {
      v = JSON.parse(d[c]);
    } catch {
      throw hong(b);
    }
    if (!dung(v)) throw hong(b);
  }
  for (const c of COT_NGAY[b] ?? []) if (d[c] !== null && d[c] !== undefined && !ngayHopLe(d[c])) throw hong(b);
  for (const c of COT_LUC[b] ?? []) if (d[c] !== null && d[c] !== undefined && (typeof d[c] !== 'string' || Number.isNaN(Date.parse(d[c])))) throw hong(b);
  if ((b === 'tin' || b === 'bai_dang') && d.link) d.link = linkSach(d.link);
  if (b === 'tin') d.link_chuan = d.link ? linkChuan(d.link) : null;
  // Tệp bị sửa có thể trỏ hộp thư sang máy chủ lạ, mà mật khẩu thư thì vẫn nằm trên máy này: tắt, chờ người dùng xem rồi tự bật.
  if (b === 'nguon' && d.loai === 'hop_thu') Object.assign(d, { bat: 0, ly_do: 'Tắt sau khi nạp lại dữ liệu. Xem địa chỉ thư và máy chủ có đúng của bạn không rồi hãy bật.' });
  if (b === 'cai_dat') {
    if (!laCaiDat(d.khoa)) return null; // cài đặt của bản khác: bỏ qua
    let v;
    try {
      v = JSON.parse(d.gia_tri);
    } catch {
      throw hong(b);
    }
    if (!caiDatDung(d.khoa, v)) throw hong(b);
  }
  return d;
}

/** Nạp lại từ tệp xuất. Kiểm hết, chụp bản hiện tại, rồi mới thay; sai một dòng là giữ nguyên dữ liệu cũ. */
export function napTatCa(db, thuMuc, goi) {
  if (goi?.loai !== 'radar-thuc-tap' || !laObj(goi.bang)) throw new Loi('tep_la', 'Đây không phải tệp sao lưu của Radar Thực Tập.');
  if (goi.phien_ban !== PHIEN_BAN_DB) throw new Loi('khac_ban', 'Tệp sao lưu thuộc bản app khác, chưa nạp được.');
  const sachSe = {};
  for (const b of BANG) {
    if (!Array.isArray(goi.bang[b])) throw new Loi('tep_thieu', `Tệp sao lưu thiếu phần "${b}".`);
    sachSe[b] = goi.bang[b].map((d) => kiemDong(b, d)).filter(Boolean);
  }
  const banCu = chupLai(db, thuMuc, `truoc-khi-nap-${homNay()}`);
  let dangGhi = '';
  try {
    giaoDich(db, () => {
      db.exec('PRAGMA defer_foreign_keys = ON');
      for (const b of [...BANG].reverse()) db.exec(`DELETE FROM ${b}`);
      for (const b of BANG) {
        dangGhi = b;
        const cot = db.prepare(`PRAGMA table_info(${b})`).all().map((c) => c.name);
        const them = db.prepare(`INSERT INTO ${b} (${cot.join(',')}) VALUES (${cot.map(() => '?').join(',')})`);
        for (const d of sachSe[b]) them.run(...cot.map((c) => (d[c] === undefined ? null : d[c])));
      }
    });
  } catch {
    throw hong(dangGhi);
  }
  return { ban_cu: banCu };
}
