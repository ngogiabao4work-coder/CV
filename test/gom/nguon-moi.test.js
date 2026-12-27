// Ba nguồn thêm sau (freehire, JobOKO, Vieclam24h), đọc danh sách tới khi hết, và việc thêm nguồn mới vào máy đang dùng app cũ.
import test from 'node:test';
import assert from 'node:assert/strict';
import freehire, { boBanSao, docMuc } from '../../src/gom/nguon/freehire.js';
import joboko from '../../src/gom/nguon/joboko.js';
import vieclam24h from '../../src/gom/nguon/vieclam24h.js';
import careerlink from '../../src/gom/nguon/careerlink.js';
import careerviet, { docTin } from '../../src/gom/nguon/careerviet.js';
import { linkLinkedin, linkTrongThu } from '../../src/gom/nguon/hop-thu.js';
import { ngoaiVung, xepHang } from '../../src/gom/loc.js';
import { BiChan, LoiTrang } from '../../src/gom/nguoi-di.js';
import { DAI, Y, layHet, phieu } from './giup.js';

test('ngoài vùng: chỉ bỏ khi nơi làm ghi rõ và không dính vùng nào đang tìm', () => {
  const k = Y.khuVuc;
  assert.ok(ngoaiVung('Bắc Ninh', k) && ngoaiVung('Hà Nội, Hải Phòng', k));
  assert.ok(!ngoaiVung('Hà Nội; TP.HCM', k) && !ngoaiVung('Việt Nam', k) && !ngoaiVung('', k) && !ngoaiVung('Hà Nội', []));
  assert.ok(!ngoaiVung('Material Intern (Củ Chi), Hà Nội', k)); // trang gắn sai tỉnh nhưng tiêu đề ghi đúng chỗ
});

test('tiêu đề gần ngành mà trước đây bị bỏ', () => {
  for (const t of ['Thực tập sinh theo dõi đơn hàng', 'Airfreight Intern', 'Process Excellence Intern (Fulfillment)']) assert.equal(xepHang(t, Y), 2, t);
  assert.equal(xepHang('Đơn hàng Nhật thực tập sinh', Y), 0);
});

const fh = (o) => ({ public_slug: 'a-1', title: 'Logistics Intern', company: 'Công ty Hư Cấu', location: 'Ho Chi Minh City, Vietnam', description: DAI, source_type: 'aggregator', posted_at: '2026-12-20T00:00:00Z', last_seen_at: '2026-12-24T00:00:00Z', closed_at: null, ...o });
const fhTrang = (loc, tu = 0) => `https://freehire.me/api/v1/agent/jobs/search?countries=vn&${loc}&sort=posted_at&order=desc&limit=100&offset=${tu}`;

test('freehire: bỏ tin đã đóng, tin cũ, tin ngoài vùng, vị trí cấp cao và bản sao', async () => {
  const data = [
    fh(),
    fh({ public_slug: 'a-2' }), // cùng việc, cùng công ty
    fh({ public_slug: 'b', title: 'Senior Planning Manager' }),
    fh({ public_slug: 'c', title: 'Warehouse Intern', closed_at: '2026-12-21T00:00:00Z' }),
    fh({ public_slug: 'd', title: 'Warehouse Intern', posted_at: '2026-09-01T00:00:00Z' }),
    fh({ public_slug: 'e', title: 'Warehouse Intern', last_seen_at: '2026-12-01T00:00:00Z' }),
    fh({ public_slug: 'f', title: 'Warehouse Intern', location: 'Hanoi, Vietnam' }),
    fh({ public_slug: 'g', title: 'Marketing Intern' }),
    fh({ public_slug: 'h', title: 'Business Intern', description: `${DAI} Hỗ trợ mua hàng và logistics.` }),
    fh({ public_slug: 'i', title: 'Procurement Intern', source_type: 'ats', posted_at: '2026-10-01T00:00:00Z', location: 'Tan Uyen, Binh Duong' }),
  ];
  const kq = await layHet(freehire, { trang: { [fhTrang('seniority=intern')]: { data }, [fhTrang('employment_type=internship')]: { data: [data[0]] } } });
  assert.equal(kq.loi, null);
  assert.deepEqual(kq.tin.map((t) => t.link.split('/').at(-1)).sort(), ['a-1', 'h', 'i']);
  assert.equal(kq.daGoi.length, 2);
  assert.match(kq.tin[0].chu_goc, /trang gốc/);
  assert.equal(docMuc(fh({ title: '' }), '2026-12-25'), null);
  assert.equal(boBanSao([]).length, 0);
  assert.ok((await layHet(freehire, { trang: { [fhTrang('seniority=intern')]: { loi: 1 } } })).loi instanceof LoiTrang);
});

const jk = (id, ten, tinh) => `<div class="item" data-jid="${id}"><a href="/viec-lam-x-xvi${id}" class="item-title" title="x">${ten}</a><div class="item-city">${tinh}</div><div class="item-tag" style="a">Thực tập</div><a href="/viec-lam-x-xvi${id}" class="item-view">Xem chi tiết</a></div>`;
test('JobOKO: lật trang tới khi hết tin mới, không mở tin ngoài vùng', async () => {
  const goc = 'https://vn.joboko.com';
  const tim = `${goc}/tim-viec-lam-thuc-tap-sinh-kho`;
  const chi = `<html><h1>x</h1>${phieu({ title: 'Thực tập sinh Kho', hiringOrganization: { name: 'Hư Cấu' }, description: DAI })}</html>`;
  const trang = { [tim]: jk(1, 'Thực tập sinh Kho', 'Hồ Chí Minh') + jk(2, 'Kho vận', 'Bắc Ninh'), [`${tim}?p=2`]: jk(1, 'Thực tập sinh Kho', 'Hồ Chí Minh'), [`${goc}/viec-lam-x-xvi1`]: chi };
  const kq = await layHet(joboko, { trang });
  assert.equal(kq.loi, null);
  assert.deepEqual(kq.tin.map((t) => [t.link, t.cong_ty]), [[`${goc}/viec-lam-x-xvi1`, 'Hư Cấu']]);
  assert.equal(kq.thay, 1);
  assert.ok(!kq.daGoi.includes(`${tim}?p=3`));
});

test('Vieclam24h: lấy đủ từ danh sách, không mở trang chi tiết, không giữ thông tin người liên hệ', async () => {
  const muc = (o) => ({ id: 7001, title: 'Thực Tập Sinh Kho', employer_info: { name: 'Hư Cấu', assigned_staff_username: 'ai-do@hucau.example' }, contact_name: 'Tên Riêng', province_ids: [1], places: '[{"address":"Số 1, Quận 7"}]', resume_apply_expired: Date.UTC(2027, 0, 10) / 1000, approved_at: Date.UTC(2026, 11, 20) / 1000, smart_tags: [{ name: 'Thực tập', category: 'WorkingMethod' }], salary_min: 3e6, salary_max: 4e6, other_requirement: `<p>${DAI}</p>`, ...o });
  const items = [muc(), muc({ id: 7002, province_ids: [2], places: 'hỏng' }), muc({ id: 7003 })];
  const html = `<a href="/kho/thuc-tap-c1id7001.html?open_from=1">x</a><a href="/kho/thuc-tap-c1id7002.html">y</a><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { initialState: { AuLocation: { provinces: [{ id: 1, name: 'TP.HCM' }, { id: 2, name: 'Hà Nội' }] } }, initialProps: { pageProps: { jobs: { data: { items } } } } } })}</script>`;
  const tim = 'https://vieclam24h.vn/vieclam/thuc-tap-sinh-kho';
  const kq = await layHet(vieclam24h, { trang: { [tim]: html, [`${tim}?page=2`]: html } });
  assert.equal(kq.loi, null);
  assert.equal(kq.tin.length, 1);
  const [t] = kq.tin;
  assert.deepEqual([t.link, t.cong_ty, t.noi_lam, t.goi_y.han_nop, t.dang_ngay], ['https://vieclam24h.vn/kho/thuc-tap-c1id7001.html', 'Hư Cấu', 'Số 1, Quận 7, TP.HCM', '2027-01-10', '2026-12-20']);
  assert.match(t.chu_goc, /3 đến 4 triệu[\s\S]*Theo dõi tồn kho/);
  assert.doesNotMatch(JSON.stringify(t), /Tên Riêng|ai-do@/);
  assert.ok(kq.daGoi.every((u) => u.includes('/vieclam/')));
  assert.ok((await layHet(vieclam24h, { trang: { [tim]: '<p>khác</p>' } })).loi instanceof LoiTrang);
  assert.ok((await layHet(vieclam24h, { trang: { 'https://vieclam24h.vn/vieclam/thuc-tap-sinh-logistics': 403 } })).loi instanceof BiChan);
});

test('CareerLink: giữ tiêu đề ngắn, lật trang tới khi trang không thêm tin nào', async () => {
  const goc = 'https://www.careerlink.vn';
  const tin = (n) => `<a data-split-view-job="${n}" href="/tim-viec-lam/kho/${n}">Kho Intern</a><a href="/tim-viec-lam/kho/${n}">Mở trong tab mới</a>`;
  const muc = `${goc}/viec-lam/thuc-tap`;
  const chi = `<html>${phieu({ title: 'Kho Intern', hiringOrganization: { name: 'Hư Cấu' }, description: DAI })}</html>`;
  const trang = { [muc]: tin(1), [`${muc}?page=2`]: tin(2), [`${muc}?page=3`]: tin(3), [`${muc}?page=4`]: tin(3) };
  for (const n of [1, 2, 3]) trang[`${goc}/tim-viec-lam/kho/${n}`] = chi;
  const kq = await layHet(careerlink, { trang });
  assert.equal(kq.tin.length, 3);
  assert.ok(!kq.daGoi.includes(`${muc}?page=5`));
});

test('CareerViet: không kéo phần chân trang vào tin', () => {
  const t = docTin(`<html>${phieu({ title: 'Thực tập sinh', description: 'x' })}<h2>Mô tả Công việc</h2><p>${DAI}</p><h2>Gợi ý hồ sơ</h2><p>JOB TAGS / SKILLS:</p><h2>Việc làm theo ngành nghề</h2><p>Việc làm Thu mua</p></html>`);
  assert.match(t.chu_goc, /tồn kho/);
  assert.doesNotMatch(t.chu_goc, /Thu mua|JOB TAGS/);
  assert.equal(careerviet.loai, 'careerviet');
});

test('thư báo việc LinkedIn: một địa chỉ gọn cho mỗi tin, kèm công ty và nơi làm ghi dưới tên việc', () => {
  assert.equal(linkLinkedin('https://www.linkedin.com/comm/jobs/view/4012345678/?trackingId=abc'), 'https://www.linkedin.com/jobs/view/4012345678/');
  assert.equal(linkLinkedin('https://vn.linkedin.com/jobs/view/logistics-intern-at-hu-cau-4012345678'), 'https://www.linkedin.com/jobs/view/4012345678/');
  assert.equal(linkLinkedin('https://ke-xau.example/linkedin.com/jobs/view/4012345678'), null);
  const html = '<p><a href="https://www.linkedin.com/comm/jobs/view/4012345678/?t=1">Logistics Intern</a></p><p>Công ty Hư Cấu · Bình Dương</p><p><a href="https://www.linkedin.com/comm/jobs/view/4012345679/?t=1">Purchasing Intern</a></p>';
  assert.deepEqual(linkTrongThu({ html }).map((x) => [x.link.at(-2), x.the]), [['8', ['Công ty Hư Cấu · Bình Dương']], ['9', []]]);
});

test('bộ lọc: việc ngành khác ở công ty logistics thì ẩn, có lý do; việc đúng ngành thì giữ', async () => {
  const { lyDoAn } = await import('../../src/doc/loc.js');
  const { MAC_DINH } = await import('../../src/loi/cai-dat.js');
  const phieu = { han_nop: {}, noi_lam: { vung: ['hcm'] }, la_thuc_tap: true };
  const an = (tieu_de) => lyDoAn({ tieu_de, cong_ty: 'Hư Cấu Logistics', chu_goc: 'logistics warehouse logistics supply chain' }, phieu, MAC_DINH, '2026-12-27');
  for (const t of ['[HCM] Công ty Hư Cấu Logistics Tuyển Dụng Thực Tập Sinh HRBP', 'Marketing Intern', 'Thực tập sinh Kế toán']) assert.match(an(t), /ngành khác/, t);
  for (const t of ['Intern, Planning', 'Operations Intern', 'Thực tập sinh Mua hàng', 'Công ty Truyền Thông Hư Cấu tuyển thực tập sinh Kho']) assert.equal(an(t), null, t);
});
