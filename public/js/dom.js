// Dựng giao diện. Chữ của tin tuyển là dữ liệu không tin được, nên mọi chữ đều đi qua text node;
// trong cả thư mục này không có chỗ nào biến chuỗi thành HTML.

const CAM = new Set(['style', 'srcdoc', 'innerhtml', 'outerhtml', 'srcset', 'formaction', 'action']);
const LA_TINH = new Set(['value', 'checked', 'disabled', 'selected', 'indeterminate', 'readOnly', 'hidden', 'open']);

/** Chỉ cho http, https, mailto và đường trong app. Còn lại trả null. */
export function linkAnToan(u) {
  const s = String(u ?? '').trim();
  if (/^#[^\s]*$/.test(s) || /^\/(?!\/|\\)[^\s\\]*$/.test(s)) return s;
  try {
    const x = new URL(s);
    return ['http:', 'https:', 'mailto:'].includes(x.protocol) ? x.href : null;
  } catch {
    return null;
  }
}

export function h(the, thuoc = {}, ...con) {
  const el = document.createElement(the);
  for (const [k, v] of Object.entries(thuoc ?? {})) {
    if (v === null || v === undefined || v === false && !LA_TINH.has(k)) continue;
    if (CAM.has(k.toLowerCase())) throw new Error(`Không được đặt ${k} qua h()`);
    if (k.startsWith('on')) {
      if (typeof v !== 'function') throw new Error(`${k} phải là hàm`);
      el.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (k.startsWith('--')) el.style.setProperty(k, String(v));
    else if (k === 'href') {
      const l = linkAnToan(v);
      if (!l) continue;
      el.setAttribute('href', l);
      if (/^https?:/.test(l)) {
        el.target = '_blank';
        el.rel = 'noopener noreferrer';
      }
    } else if (k === 'src') {
      if (/^(blob:|data:image\/|\/(?!\/))/.test(String(v))) el.src = v;
    } else if (LA_TINH.has(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  them(el, con);
  return el;
}

export function them(el, con) {
  for (const c of con.flat(Infinity)) if (c !== null && c !== undefined && c !== false && c !== true) el.append(c);
  return el;
}

export const thay = (el, ...con) => {
  el.replaceChildren();
  return them(el, con);
};

// Vài biểu tượng nét tròn, vẽ tay trên lưới 20.
const NET = {
  tim: 'M9 3a6 6 0 1 0 0 12A6 6 0 0 0 9 3M13.5 13.5 18 18',
  lich: 'M3 5h14v12H3zM3 9h14M7 2.5v4M13 2.5v4',
  mo: 'M8 4H3v13h13v-5M11 3h6v6M17 3l-8 8',
  chep: 'M7 7h10v10H7zM13 7V3H3v10h4',
  dong: 'M4 4l12 12M16 4 4 16',
  lui: 'M12 4l-6 6 6 6',
  them: 'M10 4v12M4 10h12',
  ba_cham: 'M4 10h.01M10 10h.01M16 10h.01',
  thu: 'M2.5 4.5h15v11h-15zM3 5l7 6 7-6',
  dau: 'M3.5 10.5l4.5 4.5 8.5-10',
  chu_y: 'M10 4v8M10 15.5v.5',
  chinh: 'M3 6h8M15 6h2M3 14h2M9 14h8M11 4v4h4V4zM5 12v4h4v-4z',
  gui: 'M3 10h13M11 5l5 5-5 5',
  mo_rong: 'M5 8l5 5 5-5',
  anh: 'M3 4h14v12H3zM3 13l4-4 4 4 2-2 4 4M13 7.5h.01',
  nguoi: 'M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M3.5 17c.5-3.2 3.2-5 6.5-5s6 1.8 6.5 5',
  tep: 'M5 2.5h7l3.5 3.5v11.5h-10.5zM12 2.5V6h3.5M8 10h5M8 13.5h5',
  sao: 'M10 2.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2L2.5 8l5.2-.7z',
  thung: 'M4 6h12M8 6V3.5h4V6M5.5 6l.8 11h7.4l.8-11',
  hoi: 'M7.5 7.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.9-1.1 1.800M10 14.5v.1',
  lam_moi: 'M16 10a6 6 0 1 1-2-4.5M16 3v4h-4',
};
export function bt(ten) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 20 20');
  s.setAttribute('class', 'bt');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', NET[ten]);
  if (ten === 'ba_cham') p.setAttribute('stroke-width', '3');
  s.append(p);
  return s;
}
