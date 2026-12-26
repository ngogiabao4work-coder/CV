// Hàm xử lý chữ không đụng tới trang, để thử được bằng Node.

/** Bỏ dấu và gọn khoảng trắng, kèm bảng chỉ về vị trí trong chữ gốc. */
function gon(s) {
  const vt = [];
  let ra = '';
  let i = 0;
  for (const c of s) {
    const t = /\s/u.test(c) ? ' ' : c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
    for (const k of t) {
      if (k === ' ' && ra.endsWith(' ')) continue;
      ra += k;
      for (let u = 0; u < k.length; u++) vt.push([i, i + c.length]); // emoji chiếm hai chỗ trong chuỗi
    }
    // Dấu tổ hợp rời thuộc về chữ cái đứng trước.
    if (!t && vt.length) vt[vt.length - 1] = [vt[vt.length - 1][0], i + c.length];
    i += c.length;
  }
  return { ra, vt };
}

/** "Tồn kho" -> "ton kho", để gõ không dấu vẫn tìm ra. */
export const boDau = (s) => gon(String(s ?? '')).ra;

/** Tìm câu gốc trong tin, chịu được khác dấu và khoảng trắng. Trả về [đầu, cuối] hoặc null. */
export function timCau(chu, cau, san = gon(chu)) {
  const c = gon(String(cau ?? '').trim()).ra.trim();
  if (c.length < 2) return null;
  const k = san.ra.indexOf(c);
  return k < 0 ? null : [san.vt[k][0], san.vt[k + c.length - 1][1]];
}

/**
 * Cắt tin thành từng đoạn để tô vàng. cac: [{id, cau}]
 * Trả về [{chu, ids:[]}] nối lại đúng bằng chữ gốc; đoạn chồng nhau thì gộp.
 */
export function catTheoCau(chu, cac) {
  const san = gon(chu);
  const doan = [];
  for (const { id, cau } of cac) {
    const v = timCau(chu, cau, san);
    if (v) doan.push({ a: v[0], b: v[1], ids: [id] });
  }
  doan.sort((x, y) => x.a - y.a || y.b - x.b);
  const gop = [];
  for (const d of doan) {
    const t = gop.at(-1);
    if (t && d.a < t.b) {
      t.b = Math.max(t.b, d.b);
      t.ids.push(...d.ids);
    } else gop.push(d);
  }
  const ra = [];
  let i = 0;
  for (const d of gop) {
    if (d.a > i) ra.push({ chu: chu.slice(i, d.a), ids: [] });
    ra.push({ chu: chu.slice(d.a, d.b), ids: d.ids });
    i = d.b;
  }
  if (i < chu.length) ra.push({ chu: chu.slice(i), ids: [] });
  return ra;
}

/**
 * Link mở ứng dụng thư. Trình duyệt trên Windows bỏ qua link dài hơn khoảng 2.000 ký tự, mà chữ có dấu
 * phình ra gấp ba khi vào link, nên thư dài thì chỉ mang địa chỉ và tiêu đề (thân thư đã nằm trong bộ nhớ tạm).
 */
export function taoMailto({ den, tieu_de, noi_dung }) {
  const dau = `mailto:${encodeURIComponent(den ?? '').replaceAll('%40', '@')}?subject=${encodeURIComponent(tieu_de ?? '')}`;
  const du = `${dau}&body=${encodeURIComponent(String(noi_dung ?? '').replace(/\r?\n/g, '\r\n'))}`;
  return du.length <= 1900 ? { link: du, co_than: true } : { link: dau, co_than: false };
}

export const taoGmail = ({ den, tieu_de, noi_dung }) =>
  `https://mail.google.com/mail/?${new URLSearchParams({ view: 'cm', fs: '1', to: den ?? '', su: tieu_de ?? '', body: noi_dung ?? '' })}`;

/** Chỗ [...] còn phải điền trong thư. Thẻ viết hoa như [TTS] trong tiêu đề là chữ thật, không tính. */
export const choTrong = (s) =>
  [...String(s ?? '').matchAll(/\[[^\][\n]{1,80}\]/g)]
    .filter((m) => /\p{Ll}|\.\.\.|…/u.test(m[0]))
    .map((m) => ({ a: m.index, b: m.index + m[0].length, chu: m[0] }));

const LUU_DAI = 60_000;
/**
 * Kiểm gói mà nút "Lưu tin này" gửi sang. Bất kỳ trang nào cũng gửi được, nên chỉ nhận đúng khuôn
 * và chỉ điền sẵn vào ô dán; người dùng đọc rồi tự bấm lưu. Trả về null nếu sai khuôn.
 */
export function kiemGoiLuu(d) {
  if (!d || typeof d !== 'object' || d.loai !== 'radar-luu-tin') return null;
  if (typeof d.chu !== 'string' || typeof d.link !== 'string') return null;
  let link;
  try {
    const u = new URL(d.link.slice(0, 2000));
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    link = u.href;
  } catch {
    return null;
  }
  const sach = (s, n) => s.normalize('NFC').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '').replace(/[ \t\u00a0]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim().slice(0, n);
  const chu = sach(d.chu, LUU_DAI);
  return chu ? { chu, link, tieu_de: sach(typeof d.tieu_de === 'string' ? d.tieu_de : '', 200) } : null;
}

/** Mã của nút dấu trang. Nó mở app, chờ app báo sẵn sàng rồi mới gửi, và chỉ gửi cho đúng địa chỉ app. */
export function maDauTrang(goc) {
  const ma = `(()=>{const G=${JSON.stringify(goc)},c=String(getSelection()).trim()||document.body.innerText,w=open(G+'/#/gom?luu=1','_blank');let x=0;const t=setTimeout(()=>{removeEventListener('message',n);x||alert('Chưa gửi được sang Radar. Mở app Radar trước rồi bấm lại, hoặc bôi đen chữ tin rồi chép tay.')},8000);function n(e){if(e.origin!==G||e.source!==w||e.data!=='radar-san-sang')return;x=1;clearTimeout(t);removeEventListener('message',n);w.postMessage({loai:'radar-luu-tin',chu:c.slice(0,60000),link:location.href,tieu_de:document.title},G)}addEventListener('message',n)})()`;
  return `javascript:${encodeURIComponent(ma)}`;
}
