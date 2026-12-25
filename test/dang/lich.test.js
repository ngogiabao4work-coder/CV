import test from 'node:test';
import assert from 'node:assert/strict';
import { taoIcs, gapDong, linkGoogle } from '../../src/dang/lich.js';

const mau = (them = {}) => taoIcs({ uid: 'han-1', ngay: '2027-01-15', ten: 'Hạn nộp: Công ty Hư Cấu', nhac: ['-PT15H'], luc: new Date('2026-12-25T03:04:05.678Z'), ...them });
const moDong = (s) => s.replace(/\r\n /g, '').split('\r\n');

test('khung tệp đúng chuẩn, cả ngày, kết thúc vào hôm sau', () => {
  const s = mau();
  const d = moDong(s);
  assert.equal(d[0], 'BEGIN:VCALENDAR');
  assert.equal(d.at(-1), '');
  assert.equal(d.at(-2), 'END:VCALENDAR');
  assert.ok(d.includes('VERSION:2.0'));
  assert.ok(d.includes('DTSTAMP:20261225T030405Z'));
  assert.ok(d.includes('DTSTART;VALUE=DATE:20270115'));
  assert.ok(d.includes('DTEND;VALUE=DATE:20270116'));
  assert.ok(d.includes('TRIGGER:-PT15H'));
  for (const [mo, dong] of [['BEGIN:VEVENT', 'END:VEVENT'], ['BEGIN:VALARM', 'END:VALARM']]) assert.ok(d.indexOf(mo) > 0 && d.indexOf(mo) < d.indexOf(dong));
});

test('chỉ có CRLF, không có xuống dòng lẻ', () => {
  const s = mau({ mo_ta: 'dòng 1\ndòng 2\r\ndòng 3\rdòng 4\u2028dòng 5' });
  assert.equal(s.replace(/\r\n/g, '').match(/[\r\n\u2028]/), null);
  assert.ok(moDong(s).includes('DESCRIPTION:dòng 1\\ndòng 2\\ndòng 3\\ndòng 4\\ndòng 5'));
});

test('hết tháng và hết năm', () => {
  assert.match(mau({ ngay: '2026-12-31' }), /DTEND;VALUE=DATE:20270101/);
  assert.match(mau({ ngay: '2028-02-28' }), /DTEND;VALUE=DATE:20280229/);
});

test('mỗi dòng tối đa 75 octet, chữ có dấu và emoji không bị cắt đôi, nối lại còn nguyên', () => {
  for (let lech = 0; lech < 8; lech++) {
    const ten = 'x'.repeat(lech) + 'Thực tập sinh kế hoạch chuỗi cung ứng 📦🚚 '.repeat(9);
    const s = mau({ ten, mo_ta: 'ỡ'.repeat(400) });
    for (const d of s.split('\r\n')) {
      assert.ok(Buffer.byteLength(d) <= 75, `${Buffer.byteLength(d)} octet`);
      assert.ok(d.isWellFormed());
      assert.ok(!d.includes('\uFFFD'));
    }
    assert.ok(moDong(s).includes(`SUMMARY:${ten}`));
  }
  assert.equal(gapDong('a'.repeat(75)), 'a'.repeat(75));
  assert.equal(gapDong('a'.repeat(76)), 'a'.repeat(75) + '\r\n a');
});

test('chữ trong tin không chèn được dòng lệnh vào tệp lịch', () => {
  const s = mau({ ten: 'A\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nSUMMARY:giả', mo_ta: 'a;b,c\\d\u0000\u0007e' });
  const d = moDong(s);
  assert.equal(d.filter((x) => x === 'BEGIN:VEVENT').length, 1);
  assert.ok(d.includes('SUMMARY:A\\nEND:VEVENT\\nBEGIN:VEVENT\\nSUMMARY:giả'));
  assert.ok(d.includes('DESCRIPTION:a\\;b\\,c\\\\d  e'));
});

test('link Google Calendar điền sẵn, chữ được mã hoá', () => {
  const u = new URL(linkGoogle({ ngay: '2026-12-31', ten: 'Hỏi lại A&B #1', mo_ta: 'x&action=khac' }));
  assert.equal(u.origin + u.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(u.searchParams.get('text'), 'Hỏi lại A&B #1');
  assert.equal(u.searchParams.get('dates'), '20261231/20270101');
  assert.deepEqual(u.searchParams.getAll('action'), ['TEMPLATE']);
});
