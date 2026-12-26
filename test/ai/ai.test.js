// Cửa chung app.ai: khuôn, giới hạn mỗi ngày, ảnh, Gemini. AI đều là hàm giả.
import test from 'node:test';
import assert from 'node:assert/strict';
import { moApp } from '../giup/app.js';
import { moPhan, routes } from '../../src/ai/route.js';
import { hoiGemini } from '../../src/ai/gemini.js';
import { layJson, saiKhuon } from '../../src/ai/khuon.js';
import { Loi } from '../../src/loi/loi.js';

const KHUON = { type: 'object', properties: { a: { type: 'string', maxLength: 5 } }, required: ['a'], additionalProperties: false };

test('khuôn: kiểu, null, enum, mảng, trường thiếu; trường thừa bị bỏ', () => {
  const K = { type: 'object', additionalProperties: false, required: ['x'], properties: { x: { type: ['string', 'null'] }, y: { type: 'integer', minimum: 1, maximum: 7 }, z: { type: 'array', maxItems: 2, items: { enum: ['a', 'b'] } } } };
  const v = { x: null, y: 3, z: ['a'], la: '<script>' };
  assert.equal(saiKhuon(K, v), null);
  assert.deepEqual(v, { x: null, y: 3, z: ['a'] });
  for (const s of [{}, { x: 1 }, { x: 'a', y: 1.5 }, { x: 'a', y: 9 }, { x: 'a', z: ['c'] }, { x: 'a', z: ['a', 'a', 'a'] }, [], null, 'x']) assert.ok(saiKhuon(K, s), JSON.stringify(s));
  assert.equal(saiKhuon({ anyOf: [{ type: 'null' }, { const: 1 }] }, 1), null);
  assert.throws(() => saiKhuon({ pattern: 'x' }, 'x'), TypeError);
  assert.ok(saiKhuon({ type: 'object', required: ['toString'] }, {}));
});

test('lấy JSON từ chữ AI trả về', () => {
  assert.deepEqual(layJson('Đây:\n```json\n{"a":1}\n```\nxong'), { a: 1 });
  assert.deepEqual(layJson('kết quả {"a":{"b":2}} nhé'), { a: { b: 2 } });
  for (const x of ['', 'không có', '{"a":', '12', null]) assert.equal(layJson(x), null);
});

test('chỉ trả thứ đã khớp khuôn; mỗi lần hỏi tính một lượt; đủ lượt thì thôi', async (t) => {
  const { app } = await moApp(t);
  const tra = [{ chu: '', khoi: { a: 'được', thua: 1 } }, { chu: '{"a":"chữ"}', khoi: null }, { chu: '', khoi: { a: 'dài quá năm chữ' } }, { chu: 'xin lỗi', khoi: null }];
  const hoi = [];
  moPhan(app, { claude: async (o) => (hoi.push(o), tra.shift()), xem: async () => ({ co: true, phien_ban: '1.0.0', loi: null }) });
  app.caiDat.datNhieu({ ai_toi_da_ngay: 4 });
  const goi = () => app.ai.goi({ bang: 'claude', viec: 'thu', he_thong: 'dặn', du_lieu: 'x'.repeat(70000), khuon: KHUON });
  assert.deepEqual(await goi(), { a: 'được' });
  assert.deepEqual(await goi(), { a: 'chữ' });
  await assert.rejects(goi(), (e) => e.ma === 'ai_sai_khuon');
  await assert.rejects(goi(), (e) => e.ma === 'ai_sai_khuon');
  assert.equal((await app.ai.sanSang()).con_lai_hom_nay, 0);
  await assert.rejects(goi(), (e) => e.ma === 'ai_het_luot' && e.status === 429);
  assert.equal(hoi.length, 4);
  assert.ok(hoi[0].noi[0].text.length <= 60000 && hoi[0].he_thong === 'dặn');
  app.homNay = () => '2026-12-26';
  assert.equal((await app.ai.sanSang()).con_lai_hom_nay, 4);
  await assert.rejects(app.ai.goi({ bang: 'la', he_thong: '', du_lieu: '', khuon: KHUON }), /Claude hoặc Gemini/);
});

test('đọc ảnh: kiểm đúng loại ảnh trước khi tốn lượt; ảnh không chữ thì báo', async (t) => {
  const { app } = await moApp(t);
  let chu = 'Tuyển thực tập sinh kho';
  const hoi = [];
  moPhan(app, { claude: async (o) => (hoi.push(o), { chu, khoi: null }) });
  const png = 'iVBORw0KGgo' + 'A'.repeat(40);
  assert.equal(await app.ai.docAnh({ bang: 'claude', base64: `data:image/png;base64,${png}`, kieu: 'image/png' }), chu);
  assert.deepEqual(hoi[0].noi[0].source, { type: 'base64', media_type: 'image/png', data: png });
  chu = 'KHONG_CO_CHU.';
  await assert.rejects(app.ai.docAnh({ bang: 'claude', base64: png }), (e) => e.ma === 'anh_khong_chu');
  for (const b of ['', 'PHN2Zz4=', `${png}<script>`]) await assert.rejects(app.ai.docAnh({ bang: 'claude', base64: b, kieu: 'image/png' }), (e) => e.ma === 'anh_sai');
  await assert.rejects(app.ai.docAnh({ bang: 'claude', base64: png + 'A'.repeat(7_000_000) }), (e) => e.ma === 'anh_lon');
  assert.equal(hoi.length, 2);
});

test('nút Thử: báo được hay không bằng câu, không ném lỗi ra ngoài', async (t) => {
  const { app } = await moApp(t);
  let co = false;
  moPhan(app, { claude: async () => ({ chu: '', khoi: { tra_loi: 'được' } }), xem: async () => ({ co, phien_ban: null, loi: co ? null : 'Máy chưa có Claude Code.' }) });
  const thu = (body) => routes(app).find((r) => r[1] === '/api/ai/thu')[2]({ body });
  assert.deepEqual(await thu({ bang: 'claude' }), { ok: false, thong_bao: 'Máy chưa có Claude Code.' });
  co = true;
  assert.deepEqual(await thu({ bang: 'claude' }), { ok: true, thong_bao: 'Dùng được.' });
  const g = await thu({ bang: 'gemini' });
  assert.equal(g.ok, false);
  assert.match(g.thong_bao, /Chưa có khoá Gemini/);
});

const gm = (status, o) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status });
const chuGm = (text) => gm(200, { candidates: [{ content: { parts: [{ text: 'nghĩ', thought: true }, { text }] } }] });
const hoiG = (goi, them) => hoiGemini({ noi: [{ text: 'x' }], he_thong: 'dặn', khuon: KHUON, model: 'gemini-flash-latest', khoa: 'khoa-gia-123456', goi, ...them });

test('Gemini: khoá đi trong header; bị chê khuôn thì gửi lại không kèm khuôn', async () => {
  const xin = [];
  const kq = await hoiG(async (u, o) => (xin.push([u, o]), xin.length === 1 ? gm(400, { error: { message: 'Unknown name "responseJsonSchema"' } }) : chuGm('{"a":"ok"}')));
  assert.equal(kq, '{"a":"ok"}');
  assert.equal(xin.length, 2);
  for (const [u, o] of xin) assert.ok(!u.includes('khoa-gia') && !o.body.includes('khoa-gia') && o.headers['x-goog-api-key'] === 'khoa-gia-123456' && o.redirect === 'error');
  assert.ok(xin[0][1].body.includes('responseJsonSchema') && !JSON.parse(xin[1][1].body).generationConfig.responseJsonSchema);
});

test('Gemini: mỗi loại lỗi một câu, không kèm chữ của máy chủ', async () => {
  for (const [status, chu, ma] of [[400, 'API key not valid', 'gemini_khoa'], [403, '', 'gemini_khoa'], [404, '', 'ai_model'], [429, '', 'gemini_het_luot'], [503, '', 'ai_ban'], [418, 'BI MAT', 'ai_loi']]) {
    let lan = 0;
    await assert.rejects(hoiG(async () => (lan++, gm(status, chu))), (e) => e instanceof Loi && e.ma === ma && !e.message.includes('BI MAT'));
    assert.equal(lan, 1);
  }
  await assert.rejects(hoiG(async () => gm(200, { promptFeedback: { blockReason: 'SAFETY' } })), (e) => e.ma === 'ai_trong');
  await assert.rejects(hoiG(async () => Promise.reject(new TypeError('fetch failed khoa-gia-123456'))), (e) => e.ma === 'ai_mang' && !e.message.includes('khoa-gia'));
  await assert.rejects(hoiG(async () => {}, { khoa: null }), (e) => e.ma === 'gemini_khong_khoa');
});
