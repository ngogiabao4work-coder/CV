import test from 'node:test';
import assert from 'node:assert/strict';
import { docNgay, ngayHopLe, hien, ngan, thu, laNghi, cong, cach, conLai, luc } from '../../public/js/ngay.js';
import { linkAnToan } from '../../public/js/dom.js';

const NAY = '2026-12-25';

test('đọc ngày gõ tay theo thứ tự ngày trước, tháng sau', () => {
  for (const s of ['5/1/2027', '05/01/2027', '5.1.27', '5-1-2027', ' 05 / 01 / 2027 ', '2027-01-05']) assert.equal(docNgay(s, NAY), '2027-01-05', s);
});

test('gõ thiếu năm: hạn thì đoán về sau, ngày đã gửi thì đoán về trước', () => {
  assert.equal(docNgay('5/1', NAY, 'toi'), '2027-01-05');
  assert.equal(docNgay('5/1', NAY, 'lui'), '2026-01-05');
  assert.equal(docNgay('20/12', NAY, 'lui'), '2026-12-20');
  assert.equal(docNgay('25/12', NAY, 'toi'), NAY);
  assert.equal(docNgay('25/12', NAY, 'lui'), NAY);
});

test('ngày không có thật thì không nhận', () => {
  for (const s of ['31/02/2027', '0/1/2027', '1/13/2027', 'mai', '', null, undefined, '5', '5/1/202']) assert.equal(docNgay(s, NAY), null, String(s));
  assert.equal(ngayHopLe('2027-02-29'), false);
  assert.equal(ngayHopLe('2028-02-29'), true);
});

test('hiện ngày kiểu Việt Nam, cộng trừ qua năm', () => {
  assert.equal(hien('2027-01-05'), '05/01/2027');
  assert.equal(hien(null), '');
  assert.equal(ngan('2027-01-05'), '05/01');
  assert.equal(thu(NAY), 'Thứ Sáu');
  assert.ok(laNghi('2026-12-26') && !laNghi(NAY));
  assert.equal(cong('2026-12-31', 1), '2027-01-01');
  assert.equal(cach(NAY, '2027-01-05'), 11);
  assert.deepEqual([null, -1, 0, 3].map(conLai), ['chưa rõ hạn', 'quá hạn 1 ngày', 'hết hạn hôm nay', 'còn 3 ngày']);
});

test('giờ luôn theo Việt Nam dù máy để múi giờ khác', () => {
  assert.equal(luc('2026-12-25T01:05:00.000Z', NAY), '08:05 hôm nay');
  assert.equal(luc('2026-12-24T16:59:00.000Z', NAY), '23:59 hôm qua');
  assert.equal(luc('2026-12-24T17:00:00.000Z', NAY), '00:00 hôm nay');
  assert.equal(luc('hỏng', NAY), '');
});

test('link: chỉ http, https, mailto và đường trong app', () => {
  assert.equal(linkAnToan('https://vi-du.example/a b'), 'https://vi-du.example/a%20b');
  assert.equal(linkAnToan('mailto:a@b.example'), 'mailto:a@b.example');
  assert.equal(linkAnToan('#/duyet/1'), '#/duyet/1');
  for (const s of ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', 'vbscript:x', 'file:///c:/x', '//la.example', '/\\la.example', 'blob:x', '', null]) assert.equal(linkAnToan(s), null, String(s));
});
