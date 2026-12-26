import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, deflateRawSync } from 'node:zlib';
import { moApp } from '../giup/app.js';
import { docDocx } from '../../src/cv/docx.js';
import { nhapCv, laySoLieu } from '../../src/cv/nhap.js';
import { bai } from '../../src/cv/bai-bo-sung.js';
import { DANH_MUC } from '../../src/doc/ky-nang.js';

/** Đóng một tệp vào zip, đủ để thử bộ đọc .docx. */
function zip(ten, chu, { khai } = {}) {
  const tho = Buffer.from(chu);
  const nen = deflateRawSync(tho);
  const t = Buffer.from(ten);
  const dau = Buffer.alloc(30);
  dau.writeUInt32LE(0x04034b50, 0);
  dau.writeUInt16LE(8, 8);
  dau.writeUInt32LE(crc32(tho), 14);
  dau.writeUInt32LE(nen.length, 18);
  dau.writeUInt32LE(khai ?? tho.length, 22);
  dau.writeUInt16LE(t.length, 26);
  const muc = Buffer.alloc(46);
  muc.writeUInt32LE(0x02014b50, 0);
  dau.copy(muc, 10, 8, 30);
  const viTri = dau.length + t.length + nen.length;
  const cuoi = Buffer.alloc(22);
  cuoi.writeUInt32LE(0x06054b50, 0);
  cuoi.writeUInt16LE(1, 8);
  cuoi.writeUInt16LE(1, 10);
  cuoi.writeUInt32LE(muc.length + t.length, 12);
  cuoi.writeUInt32LE(viTri, 16);
  return Buffer.concat([dau, t, nen, muc, t, cuoi]).toString('base64');
}
const doan = (chu, kieu = '') => `<w:p>${kieu ? `<w:pPr><w:pStyle w:val="${kieu}"/></w:pPr>` : ''}<w:r><w:t>${chu}</w:t></w:r></w:p>`;
const word = (...d) => `<?xml version="1.0"?><w:document><w:body>${d.join('')}</w:body></w:document>`;

const CV = `NGUYỄN VĂN HƯ CẤU
Email: hucau@example.com | SĐT: 0900 000 000

DỰ ÁN
Đồ án phân loại ABC cho kho phụ tùng (nhóm 4 người)
- Lập bảng Excel theo dõi 320 mã hàng, dùng PivotTable
- Tính tồn kho an toàn cho 40 mã nhóm A

PROJECTS
Inventory Control Model | Mar 2026 – Jun 2026
- Built an ABC table for 320 SKUs in Excel

KỸ NĂNG
Excel, Power BI, Python, tiếng Anh TOEIC 700`;

test('.docx: giữ gạch đầu dòng, giải ký tự XML, đi thẳng được vào phần nhập', () => {
  const chu = docDocx(zip('word/document.xml', word(doan('DỰ ÁN'), doan('Bảng tồn kho &amp; đặt hàng'), doan('Lập bảng Excel cho 40 mã hàng', 'ListBullet'))));
  assert.match(chu, /tồn kho & đặt hàng/);
  assert.match(chu, /^- Lập bảng Excel/m);
  assert.ok(nhapCv(chu).viec.some((v) => /40 mã hàng/.test(v.ten)));
});

test('.docx xấu: PDF, .doc cũ, tệp cụt, zip bom, zip khác đều ra câu lỗi rõ', () => {
  const ma = (s, m) => assert.throws(() => docDocx(s), (e) => e.ma === m || assert.fail(`${m}: ${e.ma} ${e.message}`));
  const b64 = (x) => Buffer.from(x).toString('base64');
  ma(b64('%PDF-1.7 nội dung gì đó dài dài'), 'docx_pdf');
  ma(b64([0xd0, 0xcf, 0x11, 0xe0, ...Array(40).fill(0)]), 'docx_cu');
  ma(zip('khac.txt', 'x'.repeat(100)), 'docx_khac');
  const tot = zip('word/document.xml', word(doan('Lập bảng Excel cho 40 mã hàng')));
  ma(Buffer.from(tot, 'base64').subarray(0, 60).toString('base64'), 'docx_hong');
  const t0 = performance.now();
  // 60 MB số 0 nén còn vài chục KB, khai gian là 100 byte
  for (const khai of [undefined, 100]) assert.throws(() => docDocx(zip('word/document.xml', Buffer.alloc(60 * 1024 * 1024), { khai })), (e) => /^docx_/.test(e.ma));
  assert.ok(performance.now() - t0 < 4000);
});

test('nhập CV song ngữ: ra đúng việc, kỹ năng, không giữ tên, SĐT, email', () => {
  const k = nhapCv(CV);
  const chu = JSON.stringify({ viec: k.viec, ky_nang: k.ky_nang });
  assert.ok(k.viec.some((v) => /320 mã hàng/.test(v.ten)) && k.viec.some((v) => /320 SKUs/.test(v.ten)), chu);
  assert.doesNotMatch(chu, /hucau|0900|HƯ CẤU/i);
  for (const id of ['excel', 'power_bi', 'python', 'tieng_anh']) assert.ok(chu.includes(`"${id}"`), id);
  assert.match(laySoLieu('Giảm sai lệch tồn từ 5% xuống 2%'), /5%.*2%/);
});

test('kỹ năng nào chưa có cũng có bài làm nhỏ, đủ bước và ra được thứ cụ thể', () => {
  for (const k of DANH_MUC) {
    if (!['cong_cu', 'cung', 'ngoai_ngu'].includes(k.nhom) || k.id === 'tieng_viet') continue;
    const b = bai(k.id);
    assert.ok(b?.ten && b.gio > 0 && b.buoc.length >= 2 && b.ra_gi, k.id);
  }
});

test('Thiếu: nhiều nhất 3 thứ, đếm từ tin nộp được, bỏ dần khi đã có việc chứng minh', async (t) => {
  const { ok } = await moApp(t);
  await ok('PUT', '/api/cv/dieu-kien', { bat_dau_tu: '2027-01-04', ngay_tuan: 6, so_thang: 6, khu_vuc: ['hcm'], con_sv_toi: '2027-09-30' });
  for (const [i, x] of ['Gấu Nâu', 'Cá Voi', 'Rùa Biển'].entries()) await ok('POST', '/api/tin/dan', { chu: `Công ty TNHH ${x}\nThực tập sinh kho ${i}\nNơi làm: Quận ${i + 3}, TP.HCM\nYêu cầu:\n- Excel\n- SQL\n- Power BI\n- SAP\n- Python\nHạn nộp: ${10 + i}/01/2027` });
  let cv = await ok('GET', '/api/cv');
  assert.equal(cv.so_tin_xet, 3);
  assert.equal(cv.can.find((c) => c.id === 'excel').so_tin, 3);
  assert.ok(cv.thieu.length <= 3);
  await ok('POST', '/api/viec', { ten: 'Lập bảng tồn kho Excel cho 40 mã hàng', so_lieu: '40 mã hàng', bang_chung: 'Tệp trong máy', ky_nang: ['excel'] });
  cv = await ok('GET', '/api/cv');
  assert.ok(!cv.thieu.some((x) => x.id === 'excel'), JSON.stringify(cv.thieu.map((x) => [x.id, x.kieu])));
});

test('số liệu giữ đơn vị tiền, bỏ chữ nối; dấu [ ] và thời gian của CV', () => {
  assert.equal(laySoLieu('Saved ~VND 230M in stock cost'), '~VND 230M');
  assert.equal(laySoLieu('Reduced error to 8.57% vs last year'), '8.57%');
  assert.match(laySoLieu('Tiết kiệm 230tr so với năm trước'), /230tr$/);
  const [v] = nhapCv('PROJECTS\nInventory Model | Late 2025 – Present\n- [Built] an ABC table for [320] SKUs in Excel').viec;
  assert.equal(v.ten, 'Built an ABC table for 320 SKUs in Excel');
  assert.equal(v.so_lieu, '320 SKUs');
  assert.match(v.mo_ta, /Late 2025 – Present/);
});

test('Excel Solver cũng là Excel; CV không nói ai làm thì không tự gắn "tự làm"', () => {
  const { viec } = nhapCv('PROJECTS\n- Used Excel Solver to schedule 12 trucks for a course project\n- Teamwork: built a warehouse layout with a team of 4');
  assert.ok(viec[0].ky_nang.includes('excel') && viec[0].ky_nang.includes('toi_uu'), JSON.stringify(viec[0]));
  assert.equal(viec[0].kieu, 'chua_ro');
  assert.equal(viec[1].kieu, 'nhom');
});
