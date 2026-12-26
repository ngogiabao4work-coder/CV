// Đọc hộp thư qua IMAP, tối thiểu. Chỉ xem: mở bằng EXAMINE và lấy bằng BODY.PEEK nên không đổi gì trong hộp thư,
// kể cả dấu "đã đọc". Không có lệnh nào ghi, xoá hay chuyển thư.
import tls from 'node:tls';
import { BiChan, DaDung, LoiTrang } from './nguoi-di.js';

const MAY_CHU = { 'gmail.com': 'imap.gmail.com', 'googlemail.com': 'imap.gmail.com', 'yahoo.com': 'imap.mail.yahoo.com', 'yahoo.com.vn': 'imap.mail.yahoo.com', 'icloud.com': 'imap.mail.me.com', 'me.com': 'imap.mail.me.com' };
/** Máy chủ IMAP theo địa chỉ thư. Không biết thì null. */
export const doanMayChu = (email) => MAY_CHU[String(email).split('@')[1]?.toLowerCase()] ?? null;

const THANG = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ngayImap = (n) => `${Number(n.slice(8, 10))}-${THANG[Number(n.slice(5, 7)) - 1]}-${n.slice(0, 4)}`;
const TO_NHAT = 3 * 1024 * 1024;

/** Mở phiên, đăng nhập, gọi viec({timTu, layThu}), rồi luôn thoát. */
export async function quaImap({ may_chu, cong = 993, email, mat_khau, hieu, hanCho = 30000, noi = (o) => tls.connect(o) }, viec) {
  if (/[\r\n\0]/.test(email + mat_khau)) throw new LoiTrang('Địa chỉ thư hoặc mật khẩu có ký tự lạ.');
  const oDay = noi({ host: may_chu, port: cong, servername: may_chu, minVersion: 'TLSv1.2' });
  oDay.setTimeout(hanCho);
  let kho = Buffer.alloc(0);
  let cho = null; // {nhan, xong, hong}: câu trả lời đang đợi
  let hong = null;
  let gom = [];
  let so = 0;

  const thua = (e) => {
    hong ??= e;
    cho?.hong(hong);
    cho = null;
    oDay.destroy();
  };
  /** Cắt một câu trả lời trọn vẹn: một dòng, kèm các khối {n} byte nằm trong nó. Chưa đủ thì null. */
  const catMot = () => {
    const khoi = [];
    for (let i = 0; ; ) {
      const j = kho.indexOf('\r\n', i);
      if (j < 0) return null;
      const m = /\{(\d+)\}$/.exec(kho.subarray(Math.max(i, j - 20), j).toString('latin1'));
      if (!m) {
        const dong = kho.subarray(0, Math.min(j, 100000)).toString('latin1');
        kho = kho.subarray(j + 2);
        return { dong, khoi };
      }
      const n = Number(m[1]);
      if (n > TO_NHAT) throw new LoiTrang('Có lá thư quá nặng, app không đọc.');
      if (kho.length < j + 2 + n) return null;
      khoi.push(Buffer.from(kho.subarray(j + 2, j + 2 + n)));
      i = j + 2 + n;
    }
  };
  const xuLy = () => {
    try {
      for (let c; cho && (c = catMot()); ) {
        const { nhan, xong } = cho;
        if (!c.dong.startsWith(`${nhan} `)) {
          gom.push(c);
          continue;
        }
        cho = null;
        const kq = { ok: /^OK\b/i.test(c.dong.slice(nhan.length + 1)), gom };
        gom = [];
        xong(kq);
      }
    } catch (e) {
      thua(e);
    }
  };
  const doi = (nhan) =>
    new Promise((xong, h) => {
      if (hong) return h(hong);
      cho = { nhan, xong, hong: h };
      xuLy();
    });
  oDay.on('data', (m) => {
    kho = Buffer.concat([kho, m]);
    if (kho.length > TO_NHAT * 2) return thua(new LoiTrang('Hộp thư trả về quá nhiều dữ liệu.'));
    xuLy();
  });
  oDay.on('timeout', () => thua(new LoiTrang('Hộp thư trả lời quá lâu. Thử lại sau.')));
  oDay.on('error', () => thua(new LoiTrang(`Không nối được tới hộp thư (${may_chu}). Kiểm tra mạng và tên máy chủ.`)));
  oDay.on('close', () => thua(new LoiTrang('Hộp thư ngắt kết nối giữa chừng. Thử lại sau.')));
  const dungLai = () => thua(new DaDung());
  hieu?.addEventListener('abort', dungLai, { once: true });

  const lenh = (chu) => {
    const nhan = `r${++so}`;
    const kq = doi(nhan);
    if (!hong) oDay.write(`${nhan} ${chu}\r\n`);
    return kq;
  };
  const ngoac = (s) => `"${String(s).replace(/[\\"]/g, '\\$&')}"`;

  try {
    if (hieu?.aborted) throw new DaDung();
    await doi('*'); // lời chào của máy chủ
    const vao = await lenh(`LOGIN ${ngoac(email)} ${ngoac(mat_khau)}`);
    // không chép câu trả lời của máy chủ ra ngoài
    if (!vao.ok) throw new BiChan('Hộp thư không nhận mật khẩu này. Gmail, Yahoo và iCloud cần mật khẩu ứng dụng (không phải mật khẩu đăng nhập thường): tạo trong phần bảo mật của tài khoản, rồi dán lại.');
    if (!(await lenh('EXAMINE INBOX')).ok) throw new LoiTrang('Không mở được hộp thư đến.');
    return await viec({
      /** Số hiệu các thư từ ngày này, mới nhất trước. tieuChi: thêm điều kiện, ví dụ 'FROM "x"'. */
      async timTu(ngay, tieuChi = '') {
        const kq = await lenh(`UID SEARCH SINCE ${ngayImap(ngay)}${tieuChi ? ` ${tieuChi}` : ''}`);
        if (!kq.ok) throw new LoiTrang('Hộp thư không cho tìm thư.');
        return kq.gom.flatMap((g) => (/^\* SEARCH/i.test(g.dong) ? g.dong.slice(8).trim().split(/\s+/).filter(Boolean).map(Number) : [])).sort((a, b) => b - a);
      },
      /** Cả lá thư, tối đa 1 MB đầu. */
      async layThu(uid) {
        const kq = await lenh(`UID FETCH ${Number(uid)} (BODY.PEEK[]<0.1048576>)`);
        return kq.gom.find((g) => g.khoi.length)?.khoi[0] ?? null;
      },
    });
  } finally {
    hieu?.removeEventListener('abort', dungLai);
    if (!hong) {
      hong = new DaDung();
      oDay.end(`r${++so} LOGOUT\r\n`);
      setTimeout(() => oDay.destroy(), 2000).unref();
    }
  }
}
