import test from 'node:test';
import assert from 'node:assert/strict';
import { catGiua, chuChinh, docJobPosting, giaiThucThe, h1, htmlRaChu, jsonLd, laTinTuyen, layLink, ngayTu, tieuDeTrang } from '../../src/gom/html.js';

test('htmlRaChu: mỗi khối một dòng, gạch đầu dòng, chừa dòng trước tiêu đề', () => {
  const chu = htmlRaChu('<h2>Mô tả</h2><ul><li><p>Kiểm kê kho</p></li><li>- Nhập liệu</li><li></li></ul><h2>Yêu cầu</h2><p>Excel &amp; tiếng Anh<br>Tối thiểu 3 tháng</p>');
  assert.equal(chu, 'Mô tả\n- Kiểm kê kho\n- Nhập liệu\n\nYêu cầu\nExcel & tiếng Anh\nTối thiểu 3 tháng');
});

test('htmlRaChu: nhãn và giá trị ở hai thẻ sát nhau không dính vào nhau', () => {
  assert.equal(htmlRaChu('<div><b>Hạn nộp</b><span>10/01/2027</span></div><div><span>Cấp bậc</span><span>Nhân viên</span></div>'), 'Hạn nộp: 10/01/2027\nCấp bậc: Nhân viên');
  assert.equal(htmlRaChu('<p>Hư<b>ng</b> Yên</p>'), 'Hưng Yên');
});

test('htmlRaChu: bỏ script, style, nút, biểu tượng, chú thích; dấu > trong thuộc tính không làm lạc', () => {
  assert.equal(htmlRaChu('<style>.a{}</style><script>alert("<p>x</p>")</script><!-- <p>ẩn</p> --><span class="material-icons">event</span><p class="[&>svg]:w-4">Kho Bình Dương</p><button>Nộp ngay</button>'), 'Kho Bình Dương');
});

test('chữ không có thẻ thì giữ nguyên xuống dòng', () => {
  assert.equal(htmlRaChu('Mô tả\n- Kiểm kê\n- A < B'), 'Mô tả\n- Kiểm kê\n- A < B');
});

test('thực thể HTML: có tên, số, hỏng', () => {
  assert.equal(giaiThucThe('A&amp;B &#7871; &#x1EBF; &khongco; &#0; &#xD800;'), 'A&B ế ế &khongco;  ');
});

test('layLink: ghép địa chỉ, gộp trùng, bỏ javascript:, giữ chữ dài nhất', () => {
  const l = layLink('<a href="/viec/1#a"><img></a><a href=\'/viec/1\'>Thực tập sinh kho</a><a href="javascript:alert(1)">x</a><a href="//khac.vn/a?b=1&amp;c=2" title="Mua hàng"></a><a>không link</a><a href="/het">chưa đóng', 'https://vieclam.example/ds');
  assert.deepEqual(l, [
    { link: 'https://vieclam.example/viec/1', chu: 'Thực tập sinh kho' },
    { link: 'https://khac.vn/a?b=1&c=2', chu: 'Mua hàng' },
    { link: 'https://vieclam.example/het', chu: 'chưa đóng' },
  ]);
});

test('tiêu đề trang và h1', () => {
  const t = '<head><title>Việc làm &amp; kho</title></head><h1 class="a">Thực tập <b>sinh</b></h1><h1>hai</h1>';
  assert.equal(tieuDeTrang(t), 'Việc làm & kho');
  assert.equal(h1(t), 'Thực tập sinh');
  assert.equal(h1('<p>không có</p>'), '');
});

test('jsonLd: @graph, khối hỏng, xuống dòng thô trong chuỗi', () => {
  const ds = jsonLd('<script type="application/ld+json">{hỏng</script><script type="application/ld+json">{"@graph":[{"@type":"Organization"},{"@type":["JobPosting"],"title":"A"}]}</script><script type=\'application/ld+json\'>{"@type":"JobPosting","title":"B\nC"}</script>');
  assert.deepEqual(ds.filter(laTinTuyen).map((x) => x.title), ['A', 'B C']);
});

test('docJobPosting: chỉ gợi ý thứ trang ghi rõ', () => {
  const p = docJobPosting({ title: 'TTS Mua hàng', hiringOrganization: { name: 'Công ty Hư Cấu' }, validThrough: '2027-01-14T17:00:00Z', datePosted: '2026-12-20', description: '&lt;p&gt;Theo dõi đơn&lt;/p&gt;', jobLocation: [{ address: { addressLocality: 'Dĩ An', addressRegion: 'Bình Dương' } }, { address: 'Hà Nội' }] });
  assert.deepEqual(p, { tieu_de: 'TTS Mua hàng', cong_ty: 'Công ty Hư Cấu', noi_lam: 'Dĩ An, Bình Dương; Hà Nội', mo_ta: 'Theo dõi đơn', dang_ngay: '2026-12-20', goi_y: { han_nop: '2027-01-15' } });
  assert.deepEqual(docJobPosting({ title: 'x' }).goi_y, {});
});

test('ngayTu: nhiều dạng, ngày không có thật thì null', () => {
  assert.equal(ngayTu('2027-01-10T23:59:00+07:00'), '2027-01-10');
  assert.equal(ngayTu('2027-01-10 23:59:59'), '2027-01-10');
  assert.equal(ngayTu('5/1/2027'), '2027-01-05');
  assert.equal(ngayTu(Date.UTC(2027, 0, 1, 20)), '2027-01-02');
  for (const x of ['2027-02-31', '31/02/2027', 'sớm', '', null, undefined, NaN, {}]) assert.equal(ngayTu(x), null);
});

test('catGiua và chuChinh', () => {
  assert.equal(catGiua('a\nMô tả\nb\nCông ty\nc', /^Mô tả$/m, [/^Công ty$/m]), 'Mô tả\nb');
  assert.equal(catGiua('a', /^Mô tả$/m), null);
  const dai = 'Theo dõi tồn kho hằng ngày. '.repeat(20).trim();
  assert.equal(chuChinh(`<nav>Trang chủ</nav><main><p>${dai}</p><aside>Tin khác</aside></main><footer>Liên hệ</footer>`), dai);
});

test('trang viết hỏng 1 MB vẫn đọc xong nhanh', () => {
  for (const mau of ['<!--', '<a ', '<script ', '<a href="', '<a \'">', 'a<b>', '<li>a', '<button>', '\n\n \n', '&#', '<article>x']) {
    const t = mau.repeat(Math.ceil(1e6 / mau.length));
    const luc = performance.now();
    htmlRaChu(t);
    layLink(t, 'https://a.example/');
    jsonLd(t);
    chuChinh(t);
    const ms = performance.now() - luc;
    assert.ok(ms < 4000, `${JSON.stringify(mau)} mất ${Math.round(ms)} ms`);
  }
});
