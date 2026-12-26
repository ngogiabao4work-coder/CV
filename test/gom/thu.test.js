// Đọc thư: giải mã, và nói chuyện IMAP với một máy chủ giả chạy ngay trong máy.
import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { cacDiaChi, diaChi, docThu, giaiDau } from '../../src/gom/thu.js';
import { doanMayChu, quaImap } from '../../src/gom/imap.js';
import hopThu, { docTuGui, laTuGui, linkTrongThu } from '../../src/gom/nguon/hop-thu.js';
import { BiChan, LoiTrang } from '../../src/gom/nguoi-di.js';
import { DAI, layHet, phieu } from './giup.js';

const b64 = (s) => Buffer.from(s).toString('base64');
const TOI = 'sinhvien.hucau@gmail.com';

test('đọc thư nhiều phần: base64, quoted-printable, bảng mã khác, bỏ tệp đính kèm', () => {
  const t = docThu(Buffer.from([
    `From: =?UTF-8?B?${b64('Báo việc')}?= <Tin@Mail.CareerViet.vn>`,
    `To: "Ai, Đó" <${TOI}>`,
    `Subject: =?UTF-8?B?${b64('Việc mới ')}?=`,
    ` =?UTF-8?Q?h=C3=B4m_nay?=`,
    'Content-Type: multipart/mixed; boundary="ngoai"', '',
    '--ngoai', 'Content-Type: multipart/alternative; boundary=trong', '',
    '--trong', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64('Chào bạn'),
    '--trong', 'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: quoted-printable', '', '<p>Th=E1=BB=B1c t=E1=BA=ADp=', ' sinh</p>',
    '--trong--',
    '--ngoai', 'Content-Type: text/plain', 'Content-Disposition: attachment; filename=cv.txt', '', 'bí mật',
    '--ngoai--', '',
  ].join('\r\n'), 'utf8'));
  assert.deepEqual([t.tieu_de, t.tu, t.nhan], ['Việc mới hôm nay', 'tin@mail.careerviet.vn', [TOI]]);
  assert.equal(t.chu.trim(), 'Chào bạn');
  assert.match(t.html, /Thực tập sinh/);
  assert.equal(giaiDau('=?windows-1258?Q?=D0?='), 'Đ');
  assert.equal(giaiDau('=?bang-la?Q?a?='), 'a');
});

test('tên hiển thị, lời chú, hai người gửi: không giả được địa chỉ', () => {
  assert.equal(diaChi('xau@evil.example (<job@topcv.vn>)'), 'xau@evil.example');
  assert.equal(diaChi('xau@evil.example, job@topcv.vn'), '');
  assert.equal(diaChi('<xau@evil.example> <job@topcv.vn>'), '');
  assert.equal(diaChi('Nguyen, An <a@b.example>'), 'a@b.example');
  assert.deepEqual(cacDiaChi('a@x.example, "b@y.example" <c@z.example>'), ['a@x.example', 'c@z.example']);
});

test('chỉ nhận thư tự gửi khi không có người nhận nào khác', () => {
  assert.ok(laTuGui({ tu: TOI, nhan: [TOI] }, TOI));
  assert.ok(laTuGui({ tu: TOI, nhan: ['sinhvien.hucau+radar@gmail.com'] }, TOI));
  assert.ok(!laTuGui({ tu: TOI, nhan: ['ban@hucau.example', TOI] }, TOI));
  assert.ok(!laTuGui({ tu: TOI, nhan: [] }, TOI));
  assert.ok(!laTuGui({ tu: 'khac@hucau.example', nhan: [TOI] }, TOI));
});

test('link trong thư: chỉ mở link tin thực tập, không mở link nộp hồ sơ, đăng xuất, huỷ, kích hoạt', () => {
  const cam = ['ung-tuyen/nop?job=1', 'apply-now?x=1', 'viec?one_click=1', 'dang-xuat', 'huy_dang_ky', 'auth/callback?token=a', 'kich-hoat/1', 'dat-lai-mat-khau', 'x%C3%A1c-nh%E1%BA%ADn'];
  const duoc = ['viec-lam/design-intern-1', 'blog-internship-2', 'viec/kho-huyen-gia-tuong-3', 'jobs/key-account-intern-4'];
  const html = [...cam, ...duoc].map((x) => `<a href="https://viec.example/${x}">Thực tập sinh kho</a>`).join('') + '<a href="https://viec.example/z">Xác nhận thực tập sinh</a><a href="https://viec.example/k">Kế toán trưởng công ty</a>';
  assert.deepEqual(linkTrongThu({ html }).map((x) => x.link), duoc.map((x) => `https://viec.example/${x}`));
  const g = docTuGui({ chu: 'Tin hay https://viec.example/1. và https://viec.example/kich-hoat/2\n\nSent from my iPhone', html: '' });
  assert.deepEqual(g, { chu: 'Tin hay https://viec.example/1. và https://viec.example/kich-hoat/2', link: ['https://viec.example/1'], cam: true });
});

test('ô hộp thư: báo rõ với Outlook, máy chủ lạ; địa chỉ quen thì máy chủ cố định', () => {
  assert.deepEqual(hopThu.kiem({ email: ` ${TOI} `, may_chu: 'imap.ke-xau.example' }), { email: TOI });
  assert.deepEqual(hopThu.kiem({ email: 'a@truong.example', may_chu: 'IMAP.truong.example' }), { email: 'a@truong.example', may_chu: 'imap.truong.example' });
  assert.throws(() => hopThu.kiem({ email: 'a@outlook.com' }), /Outlook/);
  assert.throws(() => hopThu.kiem({ email: 'a@truong.example' }), /Máy chủ IMAP/);
  assert.throws(() => hopThu.kiem({ email: 'a@truong.example', may_chu: '127.0.0.1' }), /chưa đúng/);
  assert.throws(() => hopThu.kiem({ email: 'a"@b.example' }), /chưa đúng/);
  assert.equal(doanMayChu('X@Gmail.com'), 'imap.gmail.com');
});

/** Máy chủ IMAP giả. thu: {số: {tu (để tìm), tho}}. Ghi lại mọi lệnh nhận được. */
async function mayImap(t, { thu = {}, nhanMatKhau = true, im = false } = {}) {
  const lenh = [];
  const may = net.createServer((o) => {
    o.on('error', () => {});
    if (im) return;
    o.write('* OK san sang\r\n');
    let kho = '';
    o.on('data', (d) => {
      kho += d.toString('latin1');
      for (let i; (i = kho.indexOf('\r\n')) >= 0; ) {
        const dong = kho.slice(0, i);
        kho = kho.slice(i + 2);
        lenh.push(dong);
        const [nhan, ...con] = dong.split(' ');
        const l = con.join(' ');
        if (l.startsWith('LOGIN')) o.write(nhanMatKhau ? `${nhan} OK\r\n` : `${nhan} NO [AUTHENTICATIONFAILED] sai\r\n`);
        else if (l.startsWith('UID SEARCH')) o.write(`* SEARCH ${Object.keys(thu).filter((k) => l.includes(`FROM "${thu[k].tu}"`)).join(' ')}\r\n${nhan} OK\r\n`);
        else if (l.startsWith('UID FETCH')) {
          const tho = Buffer.from(thu[l.split(' ')[2]].tho, 'utf8');
          // chia nhỏ để thử việc ghép gói
          const tra = Buffer.concat([Buffer.from(`* 1 FETCH (UID 1 BODY[]<0> {${tho.length}}\r\n`), tho, Buffer.from(`)\r\n${nhan} OK\r\n`)]);
          o.write(tra.subarray(0, 25));
          setTimeout(() => o.write(tra.subarray(25)), 5);
        } else if (l === 'LOGOUT') o.end(`* BYE\r\n${nhan} OK\r\n`);
        else o.write(`${nhan} OK\r\n`);
      }
    });
  });
  await new Promise((r) => may.listen(0, '127.0.0.1', r));
  t.after(() => new Promise((r) => may.close(r)));
  return { lenh, noi: () => net.connect(may.address().port, '127.0.0.1') };
}

test('IMAP: chỉ xem, không đổi gì trong hộp thư; tham số có dấu ngoặc kép vẫn đúng', async (t) => {
  const { lenh, noi } = await mayImap(t, { thu: { 7: { tu: 'a.example', tho: 'Subject: x\r\n\r\nthân {5}\r\nr3 NO' } } });
  const tho = await quaImap({ may_chu: 'imap.hucau.example', email: TOI, mat_khau: 'a"b\\c', noi }, async (h) => {
    assert.deepEqual(await h.timTu('2026-12-05', 'FROM "a.example"'), [7]);
    return h.layThu(7);
  });
  assert.equal(tho.toString(), 'Subject: x\r\n\r\nthân {5}\r\nr3 NO');
  assert.equal(lenh[0], `r1 LOGIN "${TOI}" "a\\"b\\\\c"`);
  assert.ok(lenh.some((l) => l.includes('SINCE 5-Dec-2026')));
  assert.ok(lenh.every((l) => /^r\d+ (?:LOGIN|EXAMINE|UID SEARCH|UID FETCH \d+ \(BODY\.PEEK|LOGOUT)/.test(l)), lenh.join('\n'));
});

test('IMAP: sai mật khẩu, máy chủ im lặng, không nối được đều báo câu dễ hiểu và không lộ mật khẩu', async (t) => {
  const a = await mayImap(t, { nhanMatKhau: false });
  const chung = { may_chu: 'imap.hucau.example', email: TOI, mat_khau: 'mat-khau-gia' };
  await assert.rejects(quaImap({ ...chung, noi: a.noi }, async () => {}), (e) => e instanceof BiChan && /mật khẩu ứng dụng/.test(e.message) && !e.message.includes('mat-khau-gia'));
  const b = await mayImap(t, { im: true });
  await assert.rejects(quaImap({ ...chung, noi: b.noi, hanCho: 60 }, async () => {}), (e) => e instanceof LoiTrang && /quá lâu/.test(e.message));
  await assert.rejects(quaImap({ ...chung, noi: () => net.connect(1, '127.0.0.1') }, async () => {}), /Không nối được/);
  await assert.rejects(quaImap({ ...chung, mat_khau: 'a\r\nr9 DELETE INBOX', noi: a.noi }, async () => {}), /ký tự lạ/);
});

const la = (tu, nhan, tieuDe, than, kieu = 'text/plain') => `From: <${tu}>\r\nTo: <${nhan}>\r\nSubject: ${tieuDe}\r\nContent-Type: ${kieu}; charset=utf-8\r\n\r\n${than}`;

test('nguồn Hộp thư: thư báo việc và thư tự gửi thành tin, thư riêng thì không', async (t) => {
  const bao = 'https://click.topcv.vn/abc123';
  const thu = {
    1: { tu: 'topcv.vn', tho: la('viec@mail.topcv.vn', TOI, 'Viec moi', `<a href="${bao}">Thực tập sinh tồn kho</a><a href="https://topcv.vn/unsubscribe?u=1">Hủy nhận tin thực tập sinh</a>`, 'text/html') },
    2: { tu: TOI, tho: la(TOI, TOI, 'xem tin nay', 'https://hucau.example/tin/9\r\n\r\nSent from my iPhone') },
    3: { tu: TOI, tho: la(TOI, TOI, 'TTS mua hang', DAI) },
    4: { tu: TOI, tho: la(TOI, 'ban-than@hucau.example', 'chuyen rieng', DAI) },
    5: { tu: 'topcv.vn', tho: la('gia@topcv.vn.ke-xau.example', TOI, 'gia', '<a href="https://ke-xau.example/1">Thực tập sinh kho vận</a>', 'text/html') },
  };
  const { noi } = await mayImap(t, { thu });
  const that = 'https://viec.example/tin/5';
  const kq = await layHet(hopThu, {
    cau_hinh: { email: TOI },
    matKhau: () => 'abcd efgh',
    noiThu: noi,
    trang: { [bao]: () => new Response(null, { status: 302, headers: { location: that } }), [that]: `<html>${phieu({ title: 'Thực tập sinh Tồn kho', description: DAI })}</html>`, 'https://hucau.example/tin/9': 403 },
  });
  assert.equal(kq.loi, null);
  const theo = Object.fromEntries(kq.tin.map((x) => [x.tieu_de, x]));
  assert.deepEqual(Object.keys(theo).sort(), ['TTS mua hang', 'Thực tập sinh Tồn kho', 'xem tin nay']);
  assert.deepEqual([theo['Thực tập sinh Tồn kho'].link, theo['Thực tập sinh Tồn kho'].tu_dan], [that, false]);
  assert.match(theo['xem tin nay'].chu_goc, /App không đọc được trang này/);
  assert.equal(theo['TTS mua hang'].link, null);
  assert.ok(!kq.daGoi.some((u) => /unsub|ke-xau/.test(u)));
  assert.match((await layHet(hopThu, { cau_hinh: { email: TOI } })).loi.message, /Chưa có mật khẩu/);
});
