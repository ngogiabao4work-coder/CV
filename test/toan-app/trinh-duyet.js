import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { thuMucTam } from '../giup/app.js';

const GOC = join(import.meta.dirname, '../..');

/** Playwright không phải thư viện của app: lấy bản cài chung trên máy nếu có. */
export function layPlaywright() {
  const noi = [join(GOC, 'x.js')];
  try {
    noi.push(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8', shell: process.platform === 'win32' }).trim(), 'x.js'));
  } catch {}
  for (const n of noi) for (const ten of ['playwright', 'playwright-core']) {
    try {
      return createRequire(n)(ten);
    } catch {}
  }
  return null;
}

/** Bật server.js thật trên thư mục dữ liệu tạm và mở trình duyệt. Tự gom lỗi ở mọi trang. */
export async function moThat({ cong = 4300 + (process.pid % 500), thuMuc = thuMucTam(), rong = 1280, cao = 800, toi = false } = {}) {
  const pw = layPlaywright();
  if (!pw) throw new Error('Chưa có Playwright trên máy này.');
  let may;
  const batMay = async () => {
    may = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(GOC, 'server.js'), '--khong-mo'], { env: { ...process.env, RADAR_CONG: String(cong), RADAR_DATA: thuMuc }, stdio: 'inherit' });
    for (let i = 0; i < 100; i++) {
      if (await fetch(`http://127.0.0.1:${cong}/api/song`).then((r) => r.ok, () => false)) return;
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error('app không lên');
  };
  const tatMay = () => new Promise((r) => { may.once('exit', r); may.kill('SIGTERM'); });
  await batMay();
  const coSan = '/opt/pw-browsers/chromium';
  const tb = await pw.chromium.launch(existsSync(coSan) ? { executablePath: coSan } : { channel: 'chrome' });
  const nc = await tb.newContext({ viewport: { width: rong, height: cao }, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', colorScheme: toi ? 'dark' : 'light', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const loi = [];
  const goc = `http://127.0.0.1:${cong}`;
  const p = await nc.newPage();
  p.on('pageerror', (e) => loi.push(`lỗi JS: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) loi.push(`console: ${m.text()}`); });
  p.on('request', (r) => { if (!r.url().startsWith(goc) && !/^(blob|data):/.test(r.url())) loi.push(`gọi ra ngoài: ${r.url()}`); });
  p.on('response', (r) => { if (r.status() >= 500) loi.push(`${r.status()} ở ${r.url()}`); });
  p.on('dialog', (d) => { loi.push(`hộp thoại lạ: ${d.message()}`); d.dismiss(); });

  const api = async (cach, duong, than) => {
    const { ma_phien } = await (await fetch(`${goc}/api/khoi-dong`)).json();
    const r = await fetch(goc + duong, { method: cach, headers: cach === 'GET' ? {} : { 'content-type': 'application/json', 'x-ma-phien': ma_phien }, body: cach === 'GET' ? undefined : JSON.stringify(than ?? {}) });
    const o = await r.json();
    if (!r.ok) throw new Error(`${cach} ${duong}: ${o.loi?.thong_bao}`);
    return o;
  };

  /** Những điều phải đúng ở MỌI màn hình. Trả về danh sách chỗ sai. */
  const soat = async (ten) => {
    const sai = await p.evaluate(() => {
      const ra = [];
      const d = document.documentElement;
      if (d.scrollWidth > d.clientWidth + 1) ra.push(`tràn ngang ${d.scrollWidth - d.clientWidth}px`);
      if (/XSS/.test(document.title)) ra.push('chữ trong tin đã chạy thành lệnh');
      if (document.querySelector('main script, main iframe, main svg[onload], main img[onerror]')) ra.push('thẻ lạ trong nội dung');
      // Nút dấu trang "Lưu tin này" của chính app là link javascript duy nhất được phép.
      const dauTrang = `javascript:${encodeURIComponent(`(()=>{const G=${JSON.stringify(location.origin)},`)}`;
      for (const a of document.querySelectorAll('a[href]')) if (/^\s*(javascript|data|vbscript):/i.test(a.getAttribute('href')) && !a.getAttribute('href').startsWith(dauTrang)) ra.push(`link lạ ${a.getAttribute('href').slice(0, 40)}`);
      const hien = (e) => e.checkVisibility?.() ?? true;
      for (const e of document.querySelectorAll('button, a[href], input, select, textarea')) {
        if (!hien(e) || e.type === 'hidden' || e.getAttribute('aria-hidden') === 'true') continue;
        const co = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.textContent.trim() || e.labels?.length || e.title;
        if (!co) ra.push(`không có tên: ${e.outerHTML.slice(0, 100)}`);
      }
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
      for (const i of new Set(ids.filter((x, k) => ids.indexOf(x) !== k))) ra.push(`trùng id ${i}`);
      const chu = document.body.innerText;
      for (const x of ['undefined', 'NaN', '[object', 'Invalid Date']) if (chu.includes(x)) ra.push(`hiện chữ "${x}"`);
      if (/\bnull\b/.test(chu)) ra.push('hiện chữ "null"');
      return ra;
    });
    return [...sai, ...loi.splice(0)].map((x) => `${ten}: ${x}`);
  };
  return { p, nc, tb, goc, api, soat, loi, thuMuc, tatMay, batMay, dong: async () => { await tb.close(); await tatMay(); } };
}
