import test from 'node:test';
import assert from 'node:assert/strict';
import careerviet from '../../src/gom/nguon/careerviet.js';
import careerlink from '../../src/gom/nguon/careerlink.js';
import ybox, { docDanhSach, xepBai } from '../../src/gom/nguon/ybox.js';
import vietnamworks from '../../src/gom/nguon/vietnamworks.js';
import { greenhouse, lever, oVietNam, smartrecruiters } from '../../src/gom/nguon/cong-ty.js';
import trang, { doanLinkTin, docTinLa, kiemLink } from '../../src/gom/nguon/trang-bat-ky.js';
import { BiChan, LoiTrang } from '../../src/gom/nguoi-di.js';
import { coTu, laThucTap, xepHang } from '../../src/gom/loc.js';
import { DAI, Y, layHet, phieu } from './giup.js';

test('xếp hàng tiêu đề: đúng từ khoá, gần ngành, chưa rõ, bỏ qua', () => {
  assert.equal(xepHang('Thực tập sinh Mua hàng', Y), 3);
  assert.equal(xepHang('THUC TAP SINH TON KHO', Y), 3);
  assert.equal(xepHang('Warehouse Intern', Y), 2);
  assert.equal(xepHang('Thực tập sinh Nhân sự', Y), 1);
  assert.equal(xepHang('Nhân viên mua hàng', Y), 0);
  assert.equal(xepHang('Nhân viên mua hàng', Y, 'Sinh viên / Thực tập sinh'), 3);
  assert.equal(xepHang('Nhân viên mua hàng', { ...Y, chiThucTap: false }), 3);
  assert.equal(xepHang('Thực tập sinh telesales mua hàng', Y), 0);
  assert.equal(xepHang('Đơn hàng Tokutei thực tập sinh kho', Y), 0);
  assert.equal(xepHang('', Y), 0);
  assert.equal(coTu('Khoa học', ['kho']), false);
  assert.ok(laThucTap('[HCM] Tuyển TTS') && laThucTap('Internship') && !laThucTap('Internal audit'));
});

const cvLink = (n) => `https://careerviet.vn/vi/tim-viec-lam/${n}.35C0${n.length.toString(16).padStart(4, '0').toUpperCase()}.html`;
const cvTim = (duoi) => `https://careerviet.vn/viec-lam/${duoi}vi.html`;
const cvTin = (ten) => `<html><h1>${ten}</h1>${phieu({ title: ten, hiringOrganization: { name: 'Công ty Hư Cấu Một' }, validThrough: '2027-01-15', datePosted: '2026-12-20', jobLocation: { address: { addressRegion: 'Bình Dương' } }, description: '<p>ngắn</p>' })}
  <div>Hình thức</div><p>Thực tập</p><h2>Chi tiết</h2><h2>Mô tả Công việc</h2><p>${DAI}</p><h2>Yêu Cầu Công Việc</h2><p>Biết Excel</p><h2>Tổng quan công ty</h2><p>Không lấy phần này</p></html>`;

test('CareerViet: gộp các trang danh sách, mở tin đúng ngành trước, bỏ tin đã có', async () => {
  const [a, b, c, d] = ['thuc-tap-sinh-mua-hang', 'thuc-tap-sinh-nhan-su', 'nhan-vien-kho', 'thuc-tap-sinh-kho-cu'].map(cvLink);
  const ds = `<a href="${b}">Thực Tập Sinh Nhân Sự</a><a href="${a}">Thực Tập Sinh Mua Hàng</a><a href="${c}">Nhân Viên Kho</a><a href="${d}">Thực Tập Sinh Tồn Kho</a><a href="/vi/nha-tuyen-dung/x.html">Công ty</a>`;
  const kq = await layHet(careerviet, { co: [d], trang: { [cvTim('thuc-tap-sinh-k-')]: ds, [cvTim('thuc-tap-sinh-k-trang-2-')]: ds, [cvTim('intern-k-')]: '<p>trống</p>', [a]: cvTin('Thực Tập Sinh Mua Hàng'), [b]: cvTin('Thực Tập Sinh Nhân Sự') } });
  assert.equal(kq.loi, null);
  assert.deepEqual(kq.tin.map((t) => t.link), [a, b]);
  assert.equal(kq.thay, 3);
  assert.equal(kq.daCo, 1);
  const t = kq.tin[0];
  assert.deepEqual([t.tieu_de, t.cong_ty, t.noi_lam, t.dang_ngay, t.goi_y.han_nop], ['Thực Tập Sinh Mua Hàng', 'Công ty Hư Cấu Một', 'Bình Dương', '2026-12-20', '2027-01-15']);
  assert.match(t.chu_goc, /Theo dõi tồn kho/);
  assert.match(t.chu_goc, /Biết Excel/);
  assert.doesNotMatch(t.chu_goc, /Không lấy phần này/);
});

test('CareerLink: nhận tin thực tập nhờ cấp bậc ghi trong danh sách; ghi rõ ngày hết hạn', async () => {
  const goc = 'https://www.careerlink.vn';
  const ds = `<a data-split-view-job="11" href="/tim-viec-lam/nhan-vien-mua-hang/11">Mới Nhân viên Mua hàng</a><span>Sinh viên / Thực tập sinh</span>
    <a data-split-view-job="12" href="/tim-viec-lam/truong-phong-mua-hang/12">Trưởng phòng Mua hàng</a><span>Trưởng phòng</span>`;
  const chi = `<html>${phieu({ title: 'Nhân viên Mua hàng', hiringOrganization: { name: 'Công ty Hư Cấu Hai' }, validThrough: '2027-01-08', description: 'x' })}<h2>Tổng quan</h2><p>Hết hạn trong 14 ngày</p><p>${DAI}</p><h2>Về công ty</h2><p>bỏ</p></html>`;
  const kq = await layHet(careerlink, { trang: { [`${goc}/viec-lam/thuc-tap`]: ds, [`${goc}/tim-viec-lam/nhan-vien-mua-hang/11`]: chi } });
  assert.equal(kq.loi, null);
  assert.equal(kq.tin.length, 1);
  assert.equal(kq.tin[0].goi_y.han_nop, '2027-01-08');
  assert.match(kq.tin[0].chu_goc, /Hạn nộp: 0?8\/0?1\/2027/);
  assert.doesNotMatch(kq.tin[0].chu_goc, /bỏ/);
});

test('mọi trang danh sách đều hỏng thì báo lỗi; một trang hỏng thì vẫn chạy', async () => {
  assert.ok((await layHet(careerlink)).loi instanceof LoiTrang);
  const kq = await layHet(careerlink, { trang: { 'https://www.careerlink.vn/viec-lam/thuc-tap?page=2': '<p></p>' } });
  assert.equal(kq.loi, null);
});

const id = (n) => String(n).padStart(24, 'a');
const yb = (muc, ten, n) => `https://ybox.vn/${muc}/${ten}-${id(n)}`;
const dong = (l, sua) => `<url><loc>${l}</loc><lastmod>${sua}T08:00:00Z</lastmod></url>`;

test('YBox: đọc sitemap mới nhất, xét theo vị trí chứ không theo tên công ty, bỏ bài cũ và bài Hà Nội', async () => {
  const dung = yb('tuyen-dung', 'hcm-cong-ty-hu-cau-tuyen-dung-thuc-tap-sinh-mua-hang-full-time-2027', 1);
  const xml = [dong(dung, '2026-12-24'), dong(yb('tuyen-dung', 'hn-cong-ty-hu-cau-tuyen-dung-thuc-tap-sinh-ton-kho', 2), '2026-12-24'), dong(yb('tuyen-dung', 'hcm-cong-ty-hu-cau-tuyen-dung-thuc-tap-sinh-nhan-su', 3), '2026-12-24'), dong(yb('tuyen-dung', 'hcm-hu-cau-tuyen-dung-thuc-tap-sinh-logistics', 4), '2026-10-01'), dong(yb('ky-nang', 'thuc-tap-sinh-logistics', 5), '2026-12-24')].join('');
  const trang = {
    'https://ybox.vn/sitemap.xml': '<sitemapindex><loc>https://ybox.vn/sitemap/1.xml</loc><loc>https://ybox.vn/sitemap/2.xml</loc></sitemapindex>',
    'https://ybox.vn/sitemap/2.xml': xml,
    [dung]: `<html><h1>[HCM] Hư Cấu tuyển</h1>${phieu({ title: 'Thực tập sinh Mua hàng', hiringOrganization: { name: 'Hư Cấu' }, description: 'x' })}<p>GIỚI THIỆU CÔNG TY</p><p>${DAI}</p><p>123 lượt xem</p></html>`,
  };
  const kq = await layHet(ybox, { trang });
  assert.equal(kq.loi, null);
  assert.deepEqual(kq.tin.map((t) => t.link), [dung]);
  assert.ok(!kq.daGoi.includes('https://ybox.vn/sitemap/1.xml'));
  assert.equal((await layHet(ybox, { trang, y: { khuVuc: ['ha_noi'] } })).thay, 2);
  assert.equal(docDanhSach(xml, '2026-11-25').tin.length, 3);
  assert.equal(xepBai('hcm cong ty logistics hu cau tuyen dung thuc tap sinh nhan su', Y), 2);
  assert.equal(xepBai('hcm cong ty hu cau tuyen dung nhan vien kho', Y), 0);
});

test('VietnamWorks: hỏi bằng POST, đọc trang chi tiết; không đọc được thì nói rõ là tin rút gọn', async () => {
  const muc = (n, them) => ({ jobId: n, jobTitle: `Supply Chain Intern ${n}`, jobUrl: `https://www.vietnamworks.com/supply-chain-${n}-jv?source=x`, companyName: 'Hư Cấu Ba', jobLevelId: 8, jobLevelVI: 'Thực tập sinh/Sinh viên', workingLocations: [{ cityNameVI: 'Hồ Chí Minh' }], jobDescription: '<p>Mô tả ngắn...</p>', jobRequirement: 'Excel', expiredOn: '2027-01-20T23:59:59+07:00', approvedOn: '2026-12-21T10:00:00+07:00', ...them });
  let hoi;
  const kq = await layHet(vietnamworks, {
    trang: {
      'https://ms.vietnamworks.com/job-search/v1.0/search': (u, o) => ((hoi = o), { data: [muc(1), muc(2, { typeWorkingId: 3 }), { jobTitle: 'hỏng' }, muc(3, { jobUrl: 'https://la.example/x' })] }),
      'https://www.vietnamworks.com/supply-chain-1-jv': `<h2>Mô tả công việc</h2><p>${DAI}</p><p>Trang chủ Việc làm</p><p>bỏ</p>`,
      'https://www.vietnamworks.com/supply-chain-2-jv': '<p>khác lạ</p>',
    },
  });
  assert.equal(kq.loi, null);
  assert.equal(hoi.method, 'POST');
  assert.equal(kq.tin.length, 2);
  assert.deepEqual([kq.tin[0].goi_y.han_nop, kq.tin[0].noi_lam, kq.tin[1].goi_y.la_thuc_tap], ['2027-01-20', 'Hồ Chí Minh', true]);
  assert.match(kq.tin[0].chu_goc, /Theo dõi tồn kho/);
  assert.match(kq.tin[1].chu_goc, /Trang chỉ cho xem một phần/);
  assert.match((await layHet(vietnamworks, { trang: { 'https://ms.vietnamworks.com/job-search/v1.0/search': { loi: 1 } } })).loi.message, /trả lời lạ/);
});

test('SmartRecruiters: đi hết các trang, chỉ mở tin thực tập, mã sai thì bỏ qua', async () => {
  const goc = 'https://api.smartrecruiters.com/v1/companies/HuCau/postings';
  const muc = (n, ten, kieu) => ({ id: `${n}`, name: ten, typeOfEmployment: { id: kieu } });
  const kq = await layHet(smartrecruiters, {
    cau_hinh: { cong_ty: 'KhongCo\nHuCau' },
    trang: {
      [`${goc}?country=vn&limit=100&offset=0`]: { totalFound: 101, content: [muc(1, 'Logistics Specialist', 'permanent'), muc(2, 'Purchasing Student', 'intern')] },
      [`${goc}?country=vn&limit=100&offset=100`]: { totalFound: 101, content: [muc(3, 'Inventory Internship', 'permanent')] },
      [`${goc}/2`]: { name: 'Purchasing Student', company: { name: 'Hư Cấu Toàn Cầu' }, customField: [{ fieldLabel: 'Legal Entity', valueLabel: 'Hư Cấu Việt Nam' }], location: { city: 'Dong Nai' }, releasedDate: '2026-12-01T01:00:00.000Z', jobAd: { sections: { jobDescription: { title: 'Job Description', text: '<ul><li>Track orders</li></ul>' } } } },
      [`${goc}/3`]: { name: 'Inventory Internship', company: { name: 'Hư Cấu Toàn Cầu' }, jobAd: {} },
    },
  });
  assert.equal(kq.loi, null);
  assert.deepEqual(kq.tin.map((t) => [t.link, t.cong_ty]).sort(), [['https://jobs.smartrecruiters.com/HuCau/2', 'Hư Cấu Việt Nam'], ['https://jobs.smartrecruiters.com/HuCau/3', 'Hư Cấu Toàn Cầu']]);
  assert.match(kq.tin.find((t) => t.link.endsWith('/2')).chu_goc, /Job Description\n+- Track orders/);
  assert.match((await layHet(smartrecruiters, { cau_hinh: { cong_ty: 'KhongCo' } })).loi.message, /không có công ty nào mã KhongCo/);
});

test('Greenhouse và Lever: chỉ lấy tin ở Việt Nam', async () => {
  const g = await layHet(greenhouse, {
    cau_hinh: { cong_ty: 'hucau' },
    trang: { 'https://boards-api.greenhouse.io/v1/boards/hucau/jobs?content=true': { jobs: [{ title: 'Logistics Intern', absolute_url: 'https://boards.greenhouse.io/hucau/jobs/1', location: { name: 'Ho Chi Minh City' }, company_name: 'Hư Cấu', content: '&lt;p&gt;Book shipments&lt;/p&gt;', first_published: '2026-12-01T00:00:00-05:00' }, { title: 'Logistics Intern', absolute_url: 'https://boards.greenhouse.io/hucau/jobs/2', location: { name: 'Singapore' }, content: '' }] } },
  });
  assert.deepEqual(g.tin.map((t) => [t.link, /Book shipments/.test(t.chu_goc)]), [['https://boards.greenhouse.io/hucau/jobs/1', true]]);
  const l = await layHet(lever, {
    cau_hinh: { cong_ty: 'hucau' },
    trang: { 'https://api.lever.co/v0/postings/hucau?mode=json': [{ text: 'Operations Associate', hostedUrl: 'https://jobs.lever.co/hucau/a', categories: { location: 'Hanoi', commitment: 'Internship' }, descriptionPlain: 'Plan routes', lists: [{ text: 'You will', content: '<li>Call drivers</li>' }], createdAt: Date.UTC(2026, 11, 1) }, { text: 'Operations Intern', hostedUrl: 'https://jobs.lever.co/hucau/b', categories: { location: 'Manila' } }] },
  });
  assert.equal(l.tin.length, 1);
  assert.match(l.tin[0].chu_goc, /Plan routes[\s\S]*You will[\s\S]*- Call drivers/);
  assert.ok(oVietNam('Bình Dương') && !oVietNam('Vienna', 'Hanover'));
});

test('ô mã công ty: nhận cả link, chặn chữ lạ', () => {
  assert.deepEqual(smartrecruiters.kiem({ cong_ty: 'https://jobs.smartrecruiters.com/HuCau/123\nHuCau\nKhac' }), { cong_ty: 'HuCau\nKhac' });
  assert.deepEqual(greenhouse.kiem({ cong_ty: 'https://boards.greenhouse.io/hucau/jobs/1' }), { cong_ty: 'hucau' });
  assert.deepEqual(lever.kiem({ cong_ty: 'jobs.lever.co/hucau' }), { cong_ty: 'hucau' });
  assert.throws(() => lever.kiem({ cong_ty: '../../x' }), /không phải mã công ty/);
  assert.throws(() => lever.kiem({ cong_ty: ' ' }), /ít nhất một/);
});

test('trang bất kỳ: đoán đúng nhóm link tin, đọc được cả trang không có phiếu JobPosting', async () => {
  const g = 'https://tuyendung.hucau.example';
  const ds = `<nav><a href="/gioi-thieu">Giới thiệu chung</a><a href="/blog/bai-viet-hay-cho-nguoi-moi-1">Bài viết hay cho người mới</a></nav>
    ${[1, 2, 3].map((n) => `<a href="/viec-lam/thuc-tap-sinh-kho-${n}-100${n}.html">Thực tập sinh kho số ${n}</a>`).join('')}<a href="https://khac.example/viec-lam/abc-1234">Trang khác hẳn</a>`;
  const kq = await layHet(trang, { cau_hinh: { link: `${g}/viec-lam` }, trang: { [`${g}/viec-lam`]: ds, [`${g}/viec-lam/thuc-tap-sinh-kho-1-1001.html`]: `<main><h1>Thực tập sinh kho 1</h1><p>${DAI}${DAI}</p></main>`, [`${g}/viec-lam/thuc-tap-sinh-kho-2-1002.html`]: '<p>trống</p>' } });
  assert.equal(kq.loi, null);
  assert.equal(kq.thay, 3);
  assert.deepEqual(kq.tin.map((t) => t.tieu_de), ['Thực tập sinh kho 1']);
  assert.deepEqual(doanLinkTin([], g), []);
  assert.equal(docTinLa('<p>ngắn</p>'), null);
});

test('trang bất kỳ: dán thẳng link một tin cũng được', async () => {
  const l = 'https://hucau.example/tin/1';
  const kq = await layHet(trang, { cau_hinh: { link: l }, trang: { [l]: `<html>${phieu({ title: 'Nhân viên kho', description: DAI })}</html>` } });
  assert.deepEqual(kq.tin.map((t) => [t.link, t.tieu_de]), [[l, 'Nhân viên kho']]);
});

test('ô link: chặn link lạ và địa chỉ trong nhà', () => {
  for (const x of ['', 'abc', 'javascript:alert(1)', 'http://localhost:4180/', 'http://192.168.1.1/', Array(6).fill('https://a.example/x').join('\n')]) assert.throws(() => kiemLink({ link: x }), undefined, x);
  assert.deepEqual(kiemLink({ link: ' https://a.example/x \n\n https://b.example/y' }), { link: 'https://a.example/x\nhttps://b.example/y' });
  assert.deepEqual(kiemLink({ link: '' }, { duocTrong: true }), { link: '' });
});

test('đang mở tin mà bị chặn thì dừng ngay; bốn tin hỏng liền cũng dừng; tin chưa rõ chỉ mở một ít', async () => {
  const nhieu = (n, ten) => Array.from({ length: n }, (_, i) => `<a href="${cvLink('x'.repeat(i + 1))}">${ten} ${i}</a>`).join('');
  const [mo, ds] = [cvLink('x'), cvTim('thuc-tap-sinh-k-')];
  const chan = await layHet(careerviet, { trang: { [ds]: nhieu(5, 'Thực tập sinh kho'), [mo]: 403 } });
  assert.ok(chan.loi instanceof BiChan);
  assert.equal(chan.daGoi.at(-1), mo);
  const hong = await layHet(careerviet, { trang: { [ds]: nhieu(9, 'Thực tập sinh kho') } });
  assert.ok(hong.loi instanceof LoiTrang);
  assert.equal(hong.daGoi.filter((u) => u.includes('/tim-viec-lam/')).length, 4);
  const trang = { [ds]: nhieu(20, 'Thực tập sinh nhân sự') };
  for (let i = 1; i <= 20; i++) trang[cvLink('x'.repeat(i))] = cvTin(`Tin ${i}`);
  assert.equal((await layHet(careerviet, { trang })).tin.length, 15);
  trang[ds] = nhieu(20, 'Thực tập sinh mua hàng');
  assert.equal((await layHet(careerviet, { trang, toiDaTin: 3 })).tin.length, 3);
});
