// Quét mọi màn hình ở ba cỡ, sáng và tối, khi trống và khi có dữ liệu.
// Chạy: node test/toan-app/quet.js [thư mục ảnh]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { docMau } from '../mau/cham.js';
import { moThat } from './trinh-duyet.js';

const anh = process.argv[2];
if (anh) mkdirSync(anh, { recursive: true });
const sai = [];
const m = await moThat({});
const { p, goc, api, soat } = m;

async function motVong(nhan, ids = []) {
  for (const [co, rong, cao] of [['may-tinh', 1280, 800], ['iphone', 390, 844], ['hep', 320, 640]]) {
    for (const mau of ['light', 'dark']) {
      await p.setViewportSize({ width: rong, height: cao });
      await p.emulateMedia({ colorScheme: mau });
      for (const man of ['dang', 'gom', 'cv', 'duyet', 'cai-dat', ...ids.map((i) => `duyet/${i}`)]) {
        await p.goto(`${goc}/#/${man}`);
        await p.waitForLoadState('networkidle');
        await p.waitForTimeout(150);
        sai.push(...(await soat(`${nhan} ${co} ${mau} ${man}`)));
        if (anh) await p.screenshot({ path: join(anh, `${nhan}-${co}-${mau}-${man.replace('/', '-')}.png`), fullPage: true });
      }
    }
  }
}

try {
  await motVong('trong');
  await api('PUT', '/api/cv/dieu-kien', { bat_dau_tu: '2027-01-04', ngay_tuan: 4, so_thang: 3, khu_vuc: ['hcm'] });
  await api('POST', '/api/viec', { ten: 'Đồ án phân loại ABC', mo_ta: 'Lập bảng theo dõi 320 mã hàng', ky_nang: ['excel', 'ton_kho'], trang_thai: 'dung' });
  const ids = [];
  for (const x of docMau(join(import.meta.dirname, '../mau'))) ids.push((await api('POST', '/api/tin/dan', { chu: x.chu })).id);
  await api('POST', '/api/tin/dan', { chu: `Thực tập sinh ${'x'.repeat(300)}\nCông ty ${'KhôngCóKhoảngTrắng'.repeat(20)}\nhttps://example.com/${'a'.repeat(400)}` });
  await api('PATCH', `/api/tin/${ids[0]}`, { trang_thai: 'se_nop' });
  const { don } = await api('POST', '/api/don', { tin_id: ids[1], kenh: 'Email', ban_cv: 'v1' });
  await api('POST', `/api/don/${don.id}/su-kien`, { loai: 'phong_van' });
  await api('POST', '/api/don', { cong_ty: 'Công ty <b>Hư Cấu</b> <img src=x onerror=alert(1)>', gui_ngay: '2026-12-01' });
  await api('POST', '/api/bai-dang', { nen_tang: 'TopCV', link: 'https://example.com/ho-so' });
  await motVong('co-du-lieu', [ids[0], ids[1], ids[9]]);
} finally {
  await m.dong();
}
const gop = [...new Set(sai)];
console.log(gop.length ? `${gop.length} chỗ sai:\n${gop.join('\n')}` : 'Không thấy chỗ sai.');
process.exitCode = gop.length ? 1 : 0;
