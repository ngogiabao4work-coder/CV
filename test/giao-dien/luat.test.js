import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';

// Soi mã giao diện để giữ mấy luật cứng: không biến chuỗi thành HTML, không lấy gì từ ngoài, không inline.
const GOC = join(import.meta.dirname, '../../public');
const TEP = readdirSync(GOC, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));
const ten = (t) => relative(GOC, t).replaceAll('\\', '/');
const js = TEP.filter((t) => t.endsWith('.js')).map((t) => [ten(t), readFileSync(t, 'utf8'), t]);
const css = TEP.filter((t) => t.endsWith('.css')).map((t) => [ten(t), readFileSync(t, 'utf8'), t]);
const html = readFileSync(join(GOC, 'index.html'), 'utf8');

test('không có chỗ nào biến chuỗi thành HTML hay thành mã', () => {
  for (const [f, s] of js) {
    const cam = s.match(/\.(?:innerHTML|outerHTML)\b|insertAdjacentHTML|document\.write|createContextualFragment|DOMParser|setHTMLUnsafe|\beval\(|new Function|setAttribute\(\s*['"]on/);
    assert.equal(cam, null, `${f}: ${cam?.[0]}`);
  }
});

test('javascript: chỉ có ở nút dấu trang', () => {
  assert.deepEqual(js.filter(([, s]) => /`javascript:|['"]javascript:/.test(s)).map(([f]) => f), ['js/chu.js']);
});

test('index.html không có script, style inline và không gọi ra ngoài', () => {
  assert.doesNotMatch(html, /<style|\sstyle=|\son[a-z]+=|<base|https?:\/\//i);
  for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) assert.equal(m[1].trim(), '');
  for (const m of html.matchAll(/(?:src|href)="(\/[^"]+)"/g)) assert.ok(existsSync(join(GOC, m[1])), m[1]);
});

test('css không lấy gì từ ngoài', () => {
  for (const [f, s] of css) assert.doesNotMatch(s, /@import|url\(\s*['"]?(?:https?:)?\/\//i, f);
});

test('js chỉ gọi máy chủ của app', () => {
  const duocGoi = ['js/goi.js', 'js/khung.js']; // khung.js: hàm taiTep, chỉ để tải tệp .ics và bản sao lưu
  for (const [f, s] of js) {
    assert.doesNotMatch(s, duocGoi.includes(f) ? /XMLHttpRequest|WebSocket|EventSource|sendBeacon/ : /\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/, f);
    for (const m of s.matchAll(/(?<!function )\btaiTep\((.{6})/g)) assert.match(m[1], /^['"`]\/api\//, `${f}: taiTep(${m[1]}`);
  }
  assert.doesNotMatch(js.find(([f]) => f === 'js/goi.js')[1], /https?:\/\//);
});

test('mọi import trỏ tới tệp có thật và tên có thật', () => {
  for (const [f, s, t] of js) for (const m of s.matchAll(/import\s+(\*\s+as\s+\w+|\{[^}]*\})\s+from\s+'([^']+)'/g)) {
    assert.ok(m[2].startsWith('.'), `${f}: ${m[2]}`);
    const dich = join(dirname(t), m[2]);
    assert.ok(existsSync(dich), `${f}: ${m[2]}`);
    if (m[1].startsWith('*')) continue;
    const co = readFileSync(dich, 'utf8');
    for (const x of m[1].slice(1, -1).split(',').map((y) => y.trim().split(/\s+as\s+/)[0]).filter(Boolean)) {
      assert.match(co, new RegExp(`export (?:async )?(?:function|const|let|class) ${x}\\b`), `${f} lấy ${x} từ ${m[2]}`);
      const dung = s.replace(m[0], '').match(new RegExp(`\\b${x}\\b`));
      assert.ok(dung || / as /.test(m[0]), `${f} nhập ${x} mà không dùng`);
    }
  }
});

test('máy chủ nhận mọi đuôi tệp trong public', () => {
  const http = readFileSync(join(GOC, '../src/loi/http.js'), 'utf8');
  for (const t of TEP) assert.ok(http.includes(`'${extname(t)}'`), ten(t));
});
