import { h, thay } from './dom.js';
import { khoiDong, kho } from './goi.js';
import { veBia, chonTab, hoiGom, capNhatSo, loiKhung, hoanTac, hop, bao, PHAN } from './khung.js';
import { bangPhim } from './phim.js';
import * as dang from './man/dang.js';
import * as duyet from './man/duyet.js';
import * as gom from './man/gom.js';
import * as cv from './man/cv.js';
import * as caiDat from './man/cai-dat.js';

const MAN = { dang, duyet, gom, cv, 'cai-dat': caiDat };
const TEN = { ...Object.fromEntries(PHAN.map(([id, ten]) => [id, ten])), 'cai-dat': 'Cài đặt' };
const khung = document.getElementById('noi-dung');
let dangMo = null;

/** "#/duyet/12?loc=giu" -> {phan:'duyet', id:'12', hoi:{loc:'giu'}} */
function docDuong(hash) {
  const [duong, chuoi = ''] = hash.replace(/^#\/?/, '').split('?');
  const [phan, id = null] = duong.split('/');
  return { phan: Object.hasOwn(MAN, phan) ? phan : 'dang', id, hoi: Object.fromEntries(new URLSearchParams(chuoi)) };
}

function dongMan() {
  dangMo?.dung.abort();
  dangMo?.dong?.();
  dangMo = null;
}

function mo() {
  if (location.hash === '#noi-dung') return khung.focus();
  const d = docDuong(location.hash);
  document.title = `${TEN[d.phan]} · Radar Thực Tập`;
  if (dangMo?.phan === d.phan && dangMo.capNhat) return dangMo.capNhat(d);
  const lanDau = !dangMo;
  dongMan();
  for (const x of document.querySelectorAll('dialog[open]')) x.close();
  chonTab(d.phan);
  document.body.dataset.phan = d.phan;
  const dung = new AbortController();
  const vo = h('div', { class: `man man-${d.phan}` });
  khung.replaceChildren(vo);
  scrollTo(0, 0);
  dangMo = { phan: d.phan, dung, ...MAN[d.phan].mo({ vo, duong: d, signal: dung.signal }) };
  if (!lanDau) khung.focus({ preventScroll: true });
}

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || document.querySelector('dialog[open]')) return;
  if (e.target.matches?.('input:not([type=checkbox],[type=radio]), textarea, select')) return;
  if (/^[1-4]$/.test(e.key)) location.hash = `#/${PHAN[e.key - 1][0]}`;
  else if (e.key === '?') hop('Phím tắt', bangPhim());
  else if (e.key.toLowerCase() === 'z') {
    if (!hoanTac()) bao('Không có gì để hoàn tác', { lau: 2000 });
  } else if (!dangMo?.phim?.(e)) return;
  e.preventDefault();
});

let lucAn = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) {
    lucAn = Date.now();
    return;
  }
  hoiGom();
  // App để mở qua đêm: sang ngày mới thì số ngày còn lại đã khác, phải đọc lại.
  if (Date.now() - lucAn < 60_000) return;
  const cu = kho.hom_nay;
  await khoiDong().catch(() => {});
  if (kho.hom_nay !== cu && !document.querySelector('dialog[open]')) {
    dongMan();
    mo();
  }
});

async function batDau() {
  try {
    await khoiDong();
  } catch (e) {
    thay(khung, loiKhung(e, batDau));
    return;
  }
  veBia();
  addEventListener('hashchange', mo);
  mo();
  hoiGom();
  capNhatSo();
}
batDau();
