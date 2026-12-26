// Đầu vào do người lạ viết: thư giả người gửi, trang chuyển hướng vào mạng trong nhà, AI trả bậy, khoá lọt ra ngoài.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { moApp } from '../giup/app.js';
import { docThu, diaChi } from '../../src/gom/thu.js';
import { docTuGui, linkTrongThu } from '../../src/gom/nguon/hop-thu.js';
import { duocDi, taoNguoiDi } from '../../src/gom/nguoi-di.js';
import * as H from '../../src/gom/html.js';
import { hoiGemini } from '../../src/ai/gemini.js';
import { cauLoi } from '../../src/ai/claude.js';

const nhanh = (ten, f, ms = 1500) => {
  const t = performance.now();
  const kq = f();
  const mat = performance.now() - t;
  assert.ok(mat < ms, `${ten} mất ${Math.round(mat)} ms`);
  return kq;
};

test('thư: tên hiển thị có sẵn địa chỉ khác không giả được người gửi', () => {
  assert.equal(diaChi('"Viec moi <job@topcv.vn>" <ke-xau@evil.example>'), 'ke-xau@evil.example');
  assert.equal(diaChi('job@topcv.vn <ke-xau@evil.example>'), 'ke-xau@evil.example');
  assert.equal(diaChi('=?UTF-8?B?PGpvYkB0b3Bjdi52bj4=?= <ke-xau@evil.example>'), 'ke-xau@evil.example');
  assert.equal(diaChi('"A" <a@example.com>'), 'a@example.com');
  assert.equal(diaChi('a@example.com'), 'a@example.com');
});

test('thư: đầu thư dài bất thường không làm app đứng', () => {
  const n = 200_000;
  nhanh('From dài', () => docThu(Buffer.from(`From: ${'a'.repeat(n)}\r\n\r\nabc`)));
  nhanh('From toàn <', () => docThu(Buffer.from(`From: ${'<a'.repeat(n / 2)}\r\n\r\nabc`)));
  nhanh('Subject dài', () => docThu(Buffer.from(`From: a@example.com\r\nSubject: ${'=?a?q?'.repeat(n / 6)}\r\n\r\nabc`)));
  nhanh('nhiều phần lồng nhau', () => docThu(Buffer.from(`Content-Type: multipart/mixed; boundary=a\r\n\r\n${'--a\r\nContent-Type: multipart/mixed; boundary=a\r\n\r\n'.repeat(n / 50)}`)));
});

test('thư: không bao giờ mở link huỷ đăng ký, xác nhận, đăng nhập', () => {
  const thu = { html: ['https://topcv.vn/unsubscribe?x=1', 'https://topcv.vn/a?confirm=1', 'https://topcv.vn/login', 'http://127.0.0.1:4180/api/don', 'http://192.168.1.1/', 'javascript:alert(1)'].map((l) => `<a href="${l}">Thực tập sinh kho vận</a>`).join('') + '<a href="https://topcv.vn/viec-lam/1.html">Thực tập sinh kho vận</a>' };
  assert.deepEqual(linkTrongThu(thu).map((x) => x.link), ['https://topcv.vn/viec-lam/1.html']);
  assert.deepEqual(docTuGui({ chu: 'xem http://localhost:4180/ và http://10.0.0.5/x và https://example.com/tin.', html: '' }).link, ['https://example.com/tin']);
});

test('người đi lấy: không vào máy mình hay mạng trong nhà, kể cả khi bị chuyển hướng', async () => {
  for (const u of ['http://localhost/', 'http://localhost./', 'http://127.0.0.1/', 'http://2130706433/', 'http://0x7f.1/', 'http://[::1]/', 'http://[::ffff:127.0.0.1]/', 'http://192.168.0.1/', 'http://172.20.0.1/', 'http://169.254.169.254/latest', 'http://may-in.local/', 'http://may-in/', 'file:///etc/passwd', 'ftp://example.com/']) assert.equal(duocDi(u), false, u);
  assert.equal(duocDi('https://example.com/viec'), true);
  const daGoi = [];
  const di = taoNguoiDi({ ten: 'Thử', ngu: async () => {}, goi: async (u) => {
    daGoi.push(u);
    return new Response(null, { status: 302, headers: { location: 'http://127.0.0.1:4180/api/sao-luu' } });
  } });
  await assert.rejects(di.trang('https://example.com/a'), /không phải trang web công khai/);
  assert.deepEqual([...new Set(daGoi)], ['https://example.com/a']);
});

test('trang HTML cố tình hỏng: đọc 500 KB không quá 1,5 giây', () => {
  const n = 500_000;
  const X = { script: '<script ', chuThich: '<!--', be: '<', a: '<a ', a2: '<a>', la: 'a<b>', href: '<a href=', ngoac: '<a href="', tieuDe: '<title>', h1: '<h1>', nav: '<nav>', khoang: ' ', va: '&', ld: '<script type="application/ld+json">' };
  for (const [ten, m] of Object.entries(X)) {
    const trang = m.repeat(n / m.length);
    for (const f of ['htmlRaChu', 'layLink', 'jsonLd', 'tieuDeTrang', 'chuChinh']) nhanh(`${f} với ${ten}`, () => H[f](trang, 'https://example.com'));
  }
});

test('khoá Gemini chỉ đi trong header, không lọt vào địa chỉ, câu lỗi hay nhật ký', async () => {
  const khoa = 'AIza-khoa-gia-123456';
  const ghi = [];
  let xin;
  const goi = async (u, o) => {
    xin = { u, o };
    return new Response(JSON.stringify({ error: { message: `API key not valid: ${khoa}` } }), { status: 400 });
  };
  const e = await hoiGemini({ noi: [{ text: 'x' }], he_thong: 'y', model: 'gemini-flash-latest', khoa, goi, log: (...a) => ghi.push(a.join(' ')) }).catch((x) => x);
  assert.equal(xin.o.headers['x-goog-api-key'], khoa);
  assert.ok(!xin.u.includes(khoa) && !xin.o.body.includes(khoa));
  assert.ok(!`${e.message} ${ghi.join(' ')}`.includes(khoa));
  assert.ok(!cauLoi(`401 invalid api key ${khoa}`).message.includes(khoa));
});

test('khoá không về giao diện, không vào sao lưu, không vào nhật ký', async (t) => {
  const { app, goi, thuMuc } = await moApp(t);
  const khoa = 'mat-khau-gia-987654';
  await goi('PUT', '/api/bi-mat', { ten: 'mail_mat_khau', gia_tri: khoa });
  await goi('PUT', '/api/bi-mat', { ten: 'gemini_khoa', gia_tri: `${khoa}-g` });
  app.log('lỗi có khoá', khoa);
  for (const d of ['/api/khoi-dong', '/api/sao-luu', '/api/nguon', '/api/gom']) assert.ok(!(await goi('GET', d)).chu.includes(khoa), d);
  assert.ok(!readFileSync(join(thuMuc, 'nhat-ky.log'), 'utf8').includes(khoa));
});
