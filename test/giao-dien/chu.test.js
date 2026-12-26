import test from 'node:test';
import assert from 'node:assert/strict';
import { boDau, timCau, catTheoCau, taoMailto, taoGmail, choTrong, kiemGoiLuu, maDauTrang } from '../../public/js/chu.js';
import { nhanKet } from '../../public/js/khung.js';

test('tìm câu gốc dù khác hoa thường, dấu tổ hợp và khoảng trắng', () => {
  const tin = 'Yêu cầu:\n- Thành  thạo Excel.\nHạn nộp 05/01/2027';
  const [a, b] = timCau(tin, 'thành thạo EXCEL');
  assert.equal(tin.slice(a, b), 'Thành  thạo Excel');
  const nfd = tin.normalize('NFD');
  const [c, d] = timCau(nfd, 'Hạn nộp 05/01/2027');
  assert.equal(nfd.slice(c, d).normalize('NFC'), 'Hạn nộp 05/01/2027');
  assert.equal(timCau(tin, 'câu không có'), null);
  assert.equal(timCau(tin, ''), null);
  assert.equal(timCau(tin, null), null);
});

test('cắt tin để tô vàng: nối lại vẫn đúng từng chữ, đoạn chồng nhau thì gộp', () => {
  const tin = 'Cần Excel và tiếng Anh.\n<script>alert(1)</script> 😀 Gửi CV về a@b.example';
  const doan = catTheoCau(tin, [{ id: 'y1', cau: 'Cần Excel và tiếng Anh' }, { id: 'y2', cau: 'tiếng Anh.' }, { id: 'n', cau: 'Gửi CV về a@b.example' }, { id: 'la', cau: 'không có' }]);
  assert.equal(doan.map((d) => d.chu).join(''), tin);
  assert.deepEqual(doan.filter((d) => d.ids.length).map((d) => d.ids), [['y1', 'y2'], ['n']]);
  assert.equal(catTheoCau('', []).length, 0);
});

test('mailto: thư ngắn mang cả thân, thư dài chỉ mang địa chỉ và tiêu đề', () => {
  const ngan = taoMailto({ den: 'tuyen@vi-du.example', tieu_de: 'Ứng tuyển & hỏi', noi_dung: 'Chào\nchị' });
  assert.ok(ngan.co_than);
  assert.ok(ngan.link.startsWith('mailto:tuyen@vi-du.example?subject='));
  assert.match(ngan.link, /%0D%0A/);
  const dai = taoMailto({ den: 'tuyen@vi-du.example', tieu_de: 'A', noi_dung: 'ế'.repeat(900) });
  assert.equal(dai.co_than, false);
  assert.ok(dai.link.length < 2000);
});

test('mailto: địa chỉ lạ không chèn thêm được người nhận hay thân thư', () => {
  const { link } = taoMailto({ den: 'a@b.example?bcc=ke-xau@c.example&body=x', tieu_de: 't', noi_dung: '' });
  assert.equal(new URL(link).searchParams.get('bcc'), null);
  assert.equal(new URL(taoGmail({ den: 'a@b.example&bcc=x', tieu_de: 't', noi_dung: 'n' })).searchParams.get('bcc'), null);
});

test('chỗ còn phải điền: [họ tên] thì tính, [TTS] thì không', () => {
  assert.deepEqual(choTrong('[TTS] Em là [họ tên], số [...]').map((x) => x.chu), ['[họ tên]', '[...]']);
  assert.deepEqual(choTrong(null), []);
});

test('gói từ nút Lưu tin này: sai khuôn thì bỏ, đúng khuôn thì dọn', () => {
  const dung = { loai: 'radar-luu-tin', chu: ' Tuyển\u0000 thực\u202e tập ', link: 'https://viec.example/1', tieu_de: 5 };
  assert.deepEqual(kiemGoiLuu(dung), { chu: 'Tuyển thực tập', link: 'https://viec.example/1', tieu_de: '' });
  for (const x of [null, 'radar', {}, { ...dung, loai: 'khac' }, { ...dung, chu: 1 }, { ...dung, chu: '  ' }, { ...dung, link: 'javascript:alert(1)' }, { ...dung, link: 'data:text/html,x' }, { ...dung, link: 'x' }]) assert.equal(kiemGoiLuu(x), null);
  assert.equal(kiemGoiLuu({ ...dung, chu: 'a'.repeat(1e6) }).chu.length, 60_000);
});

test('nút dấu trang: mã chạy được, chỉ gửi cho đúng địa chỉ app', () => {
  const link = maDauTrang('http://127.0.0.1:4180');
  assert.ok(link.startsWith('javascript:'));
  const ma = decodeURIComponent(link.slice('javascript:'.length));
  assert.doesNotThrow(() => new Function(ma));
  assert.match(ma, /w\.postMessage\(\{.*\},G\)/);
  assert.match(ma, /e\.origin!==G/);
});

test('tin có emoji, hay gặp ở bài Facebook, vẫn tô đúng chỗ', () => {
  const tin = '🔥🔥 TUYỂN THỰC TẬP 👩‍💻\n📍 Thủ Đức\n⏰ Hạn: 05/01/2027 ✅';
  const [a, b] = timCau(tin, 'Hạn: 05/01/2027');
  assert.equal(tin.slice(a, b), 'Hạn: 05/01/2027');
  assert.equal(boDau('Tồn  kho, Đặt hàng'), 'ton kho, dat hang');
});

test('nhãn trong danh sách không nói khác câu kết luận', () => {
  assert.equal(nhanKet('nen_nop', 'Nên nộp. Đủ cả 3 yêu cầu bắt buộc.'), 'Nên nộp');
  assert.equal(nhanKet('khoan', 'Khoan. Hạn nộp đã qua.'), 'Khoan');
  assert.equal(nhanKet('hoi_them', 'Cứ nộp, hỏi thêm: tin cần 5 ngày.'), 'Nộp, hỏi thêm');
  assert.equal(nhanKet('hoi_them', 'Cân nhắc rồi nộp. Đủ 1/4.'), 'Cân nhắc');
  assert.equal(nhanKet('hoi_them', 'Xem lại trước khi nộp: hạn có thể đã qua.'), 'Xem lại');
  assert.equal(nhanKet('hoi_them', 'Trả lời vài câu trước đã. Tin đòi SAP, app chưa biết bạn có dùng không.'), 'Cần bạn trả lời');
  assert.equal(nhanKet('hoi_them', 'Hỏi thêm trước đã: tin cần 5 ngày.'), 'Hỏi thêm trước');
  assert.equal(nhanKet(undefined, null), '');
});
