// Đọc một lá thư (RFC 822/MIME), vừa đủ để lấy tiêu đề, người gửi, chữ và HTML. Không mở tệp đính kèm.
import { sach } from '../loi/chu.js';

const giaiBang = (buf, bang) => {
  try {
    return new TextDecoder(/^(?:us-ascii|ascii)?$/i.test(bang ?? '') ? 'utf-8' : bang).decode(buf);
  } catch {
    return buf.toString('utf8');
  }
};
const giaiQP = (s) => Buffer.from(s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1');

/** '=?UTF-8?B?...?=' thành chữ. */
export function giaiDau(s) {
  return sach(
    String(s ?? '')
      .replace(/\?=\s+=\?/g, '?==?')
      .replace(/=\?([\w-]+)(?:\*[\w-]*)?\?([bq])\?([^?]*)\?=/gi, (_, bang, kieu, noi) => giaiBang(/b/i.test(kieu) ? Buffer.from(noi, 'base64') : giaiQP(noi.replaceAll('_', ' ')), bang)),
  );
}

function docDau(khoi) {
  const dau = {};
  for (const d of khoi.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/)) {
    const i = d.indexOf(':');
    if (i > 0) dau[d.slice(0, i).trim().toLowerCase()] ??= d.slice(i + 1, i + 4000).trim();
  }
  return dau;
}
const thamSo = (s, ten) => {
  const m = new RegExp(`;\\s*${ten}\\s*=\\s*(?:"([^"]*)"|([^;\\s]+))`, 'i').exec(s ?? '');
  return m?.[1] ?? m?.[2] ?? '';
};

/** Mọi địa chỉ trong một dòng From/To/Cc. Tên hiển thị và lời chú do người gửi tự đặt nên bỏ đi trước, kể cả khi giống một địa chỉ. */
export const cacDiaChi = (s) =>
  String(s ?? '')
    .slice(0, 4000)
    .replace(/"(?:[^"\\]|\\.)*"/g, ' ')
    .replace(/\([^()]*\)/g, ' ')
    .split(/[,;]/)
    .flatMap((d) => {
      const t = d.slice(0, 1000);
      const ngoac = [...t.matchAll(/<([^<>\s]+@[^<>\s]+)>/g)].map((m) => m[1]);
      return ngoac.length ? ngoac : (/[^\s<>:]+@[^\s<>]+/.exec(t) ?? []);
    })
    .map((d) => d.toLowerCase());
/** Địa chỉ người gửi. Ghi từ hai địa chỉ khác nhau thì coi như không rõ ai gửi: ''. */
export const diaChi = (s) => {
  const ds = new Set(cacDiaChi(s));
  return ds.size === 1 ? [...ds][0] : '';
};

/** tho: Buffer hoặc chuỗi latin1 của cả lá thư. */
export function docThu(tho) {
  const s = Buffer.isBuffer(tho) ? tho.toString('latin1') : String(tho);
  let chu = '';
  let html = '';
  const di = (khoi, sau) => {
    const m = /\r?\n\r?\n/.exec(khoi);
    const dau = docDau(m ? khoi.slice(0, m.index) : khoi);
    const than = m ? khoi.slice(m.index + m[0].length) : '';
    const kieu = (dau['content-type'] ?? 'text/plain').toLowerCase();
    if (kieu.startsWith('multipart/') && sau < 6) {
      const bien = thamSo(dau['content-type'], 'boundary');
      if (bien) for (const p of than.split(`--${bien}`).slice(1)) if (!p.startsWith('--')) di(p.replace(/^[ \t]*\r?\n/, ''), sau + 1);
      return dau;
    }
    if (!/^text\/(?:plain|html)/.test(kieu) || /^attachment/i.test(dau['content-disposition'] ?? '')) return dau;
    const ma = (dau['content-transfer-encoding'] ?? '').toLowerCase();
    const buf = ma === 'base64' ? Buffer.from(than, 'base64') : ma === 'quoted-printable' ? giaiQP(than) : Buffer.from(than, 'latin1');
    const ra = giaiBang(buf, thamSo(dau['content-type'], 'charset'));
    if (kieu.startsWith('text/html')) html += ra;
    else chu += ra;
    return dau;
  };
  const dau = di(s, 0);
  // đọc địa chỉ trước khi giải mã, để tên hiển thị không giả được địa chỉ
  return { tieu_de: giaiDau(dau.subject), tu: diaChi(dau.from), nhan: [dau.to, dau.cc, dau.bcc].flatMap(cacDiaChi), chu, html };
}
