// "Người đi lấy": mọi nguồn gọi mạng qua đây. Đi chậm như người, giới hạn số trang,
// thấy dấu hiệu bị chặn thì dừng hẳn. Không vượt captcha, không giả trình duyệt.
import { h1, tieuDeTrang } from './html.js';

/** Trang không cho lấy nữa. Nguồn phải dừng, chờ người dùng xử lý. message là câu hiện thẳng ra. */
export class BiChan extends Error {}
/** Trang lỗi hoặc không vào được. Có thể thử lại lần sau. */
export class LoiTrang extends Error {
  constructor(thongBao, status = 0) {
    super(thongBao);
    this.status = status;
  }
}
/** Người dùng bấm dừng, hoặc app đang tắt. */
export class DaDung extends Error {
  constructor() {
    super('Đã dừng.');
  }
}
/** Đủ số trang cho một lượt. Không phải lỗi. */
export class DuTrang extends Error {
  constructor() {
    super('Đã đủ số trang cho lượt này.');
  }
}

const TEN_APP = 'Mozilla/5.0 (compatible; RadarThucTap/1.0; ung dung tim viec ca nhan)';
const TO_NHAT = { html: 4 * 1024 * 1024, json: 16 * 1024 * 1024 };
const NGHI_IT_NHAT = 3000;
const ROT_MANG = -1; // status của LoiTrang khi chưa nhận được câu trả lời nào

export function ngu(ms, hieu) {
  return new Promise((xong, hong) => {
    if (hieu?.aborted) return hong(new DaDung());
    const thoi = () => {
      clearTimeout(hen);
      hong(new DaDung());
    };
    const hen = setTimeout(() => {
      hieu?.removeEventListener('abort', thoi);
      xong();
    }, Math.max(0, ms));
    hieu?.addEventListener('abort', thoi, { once: true });
  });
}

export const giuaKhoang = ([a, b]) => a + Math.random() * (b - a);

// Giờ gọi gần nhất của từng trang, chung cho cả app: hai nguồn cùng một trang vẫn cách nhau đủ xa.
const lanCuoi = new Map();
export const tenTrang = (url) => new URL(url).hostname.replace(/^www\./, '');

export async function doiLuot(url, nghi, hieu, ngu_ = ngu) {
  const trang = tenTrang(url);
  const luc = Math.max(Date.now(), (lanCuoi.get(trang) ?? 0) + Math.max(NGHI_IT_NHAT, giuaKhoang(nghi)));
  lanCuoi.set(trang, luc);
  if (luc > Date.now()) await ngu_(luc - Date.now(), hieu);
}

const TRANG_KIEM_TRA = /just a moment|attention required|access denied|are you (?:a )?(?:human|robot)|verify you are human|security check|xác minh (?:bạn|rằng bạn)|kiểm tra bảo mật|captcha|pardon our interruption|ddos-guard/i;
const DAU_HIEU_MAY_CHAN = /_cf_chl_opt|challenges\.cloudflare\.com\/[^"']*challenge|cf-challenge|px-captcha|captcha-delivery\.com|_Incapsula_Resource|g-recaptcha/i;
const DUONG_DANG_NHAP = /\/(?:log-?in|sign-?in|dang-?nhap|auth|sso|checkpoint|account\/login)(?:[/?.#]|$)/i;

const DAN = 'App đã dừng nguồn này. Bạn mở trang đó bằng trình duyệt xem còn vào được không, rồi bấm gom lại.';

/** Nhìn câu trả lời xem có bị chặn không. Trả về câu lý do, hoặc null. */
export function lyDoChan({ ten, status, dau, than, url, url_xin, dan = DAN }) {
  if (dau?.get?.('cf-mitigated') === 'challenge') return `${ten} đang bắt kiểm tra xem có phải người thật không. ${dan}`;
  if (status === 429) return `${ten} báo vào quá nhiều lần (mã 429). Để vài giờ rồi hãy gom lại.`;
  if (status === 401) return `${ten} đòi đăng nhập (mã 401). ${dan}`;
  if (status === 403) return `${ten} không cho vào (mã 403). ${dan}`;
  if (url && url_xin && url !== url_xin && DUONG_DANG_NHAP.test(new URL(url).pathname) && !DUONG_DANG_NHAP.test(new URL(url_xin).pathname)) return `${ten} đòi đăng nhập. ${dan}`;
  if (than && /<html|<!doctype/i.test(than.slice(0, 2000))) {
    const tieuDe = `${tieuDeTrang(than)} ${h1(than)}`;
    // trang bình thường cũng có thể nhắc captcha trong mã, nên chỉ tin khi trang ngắn hoặc tiêu đề nói thẳng
    if (TRANG_KIEM_TRA.test(tieuDe) || (than.length < 60000 && DAU_HIEU_MAY_CHAN.test(than) && !/JobPosting/.test(than) && !/<h1/i.test(than))) return `${ten} đang bắt kiểm tra xem có phải người thật không. ${dan}`;
  }
  return null;
}

const NOI_BO = /^(?:localhost|.*\.(?:local|internal|lan)|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|\[)/i;

/** Chỉ đi tới trang công khai: không gọi vào máy mình hay mạng trong nhà, kể cả khi bị chuyển hướng. */
export function duocDi(url) {
  try {
    const x = new URL(url);
    return /^https?:$/.test(x.protocol) && !NOI_BO.test(x.hostname) && x.hostname.includes('.');
  } catch {
    return false;
  }
}

async function docThan(tra, toNhat) {
  const manh = [];
  let tong = 0;
  for await (const m of tra.body ?? []) {
    tong += m.length;
    if (tong > toNhat) throw new LoiTrang('Trang này nặng quá, app không đọc.');
    manh.push(m);
  }
  const buf = Buffer.concat(manh);
  const bang = /charset\s*=\s*["']?([\w-]+)/i.exec(tra.headers.get('content-type') ?? '')?.[1] ?? /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(buf.subarray(0, 3000).toString('latin1'))?.[1];
  try {
    return new TextDecoder(bang || 'utf-8').decode(buf);
  } catch {
    return buf.toString('utf8');
  }
}

/**
 * Tạo người đi lấy cho MỘT lượt gom của MỘT nguồn.
 *   ten       tên nguồn, dùng trong câu báo
 *   toiDa     số lần gọi tối đa trong lượt
 *   nghi      [ít nhất, nhiều nhất] mili giây giữa hai lần gọi cùng một trang (không bao giờ dưới 3 giây)
 *   hieu      AbortSignal để dừng
 *   goi, ngu  thay được khi thử
 */
export function taoNguoiDi({ ten, toiDa = 40, nghi = [3200, 7000], hanCho = 25000, hieu, goi = (...a) => fetch(...a), ngu: ngu_ = ngu }) {
  let soLan = 0;

  async function motLan(url, { method = 'GET', body, headers = {}, toNhat = TO_NHAT.html }) {
    let toi = url;
    for (let buoc = 0; buoc < 6; buoc++) {
      if (!duocDi(toi)) throw new LoiTrang('Link này không phải trang web công khai nên app không mở.');
      if (hieu?.aborted) throw new DaDung();
      const het = AbortSignal.timeout(hanCho);
      const chung = hieu ? AbortSignal.any([hieu, het]) : het;
      let tra, than;
      try {
        tra = await goi(toi, { method, body, redirect: 'manual', signal: chung, headers: { 'user-agent': TEN_APP, 'accept-language': 'vi,en;q=0.8', ...headers } });
        const den = tra.status >= 300 && tra.status < 400 && tra.headers.get('location');
        if (den) {
          await tra.body?.cancel?.().catch(() => {});
          toi = new URL(den, toi).href;
          if (tra.status !== 307 && tra.status !== 308) [method, body] = ['GET', undefined];
          continue;
        }
        than = await docThan(tra, toNhat);
      } catch (e) {
        if (hieu?.aborted) throw new DaDung();
        if (e instanceof LoiTrang) throw e;
        throw new LoiTrang(het.aborted ? `${ten} trả lời quá lâu.` : `Không vào được ${ten}. Kiểm tra mạng rồi gom lại.`, ROT_MANG);
      }
      const chan = lyDoChan({ ten, status: tra.status, dau: tra.headers, than, url: toi, url_xin: url });
      if (chan) throw new BiChan(chan);
      if (!tra.ok) throw new LoiTrang(tra.status === 404 || tra.status === 410 ? `${ten} không còn trang này.` : `${ten} đang lỗi (mã ${tra.status}). Để lúc khác gom lại.`, tra.status);
      return { than, url: toi };
    }
    throw new LoiTrang(`${ten} chuyển trang vòng vòng.`);
  }

  async function lay(url, tuy = {}) {
    for (let lan = 1; ; lan++) {
      if (soLan >= toiDa) throw new DuTrang();
      soLan++;
      await doiLuot(url, nghi, hieu, ngu_);
      try {
        return await motLan(url, tuy);
      } catch (e) {
        // máy chủ lỗi hoặc rớt mạng thì thử lại đúng một lần
        if (!(e instanceof LoiTrang) || lan > 1 || !(e.status === ROT_MANG || e.status >= 500)) throw e;
      }
    }
  }

  return {
    get soLan() {
      return soLan;
    },
    get conLai() {
      return toiDa - soLan;
    },
    trang: lay,
    async json(url, { gui, ...tuy } = {}) {
      const { than } = await lay(url, {
        toNhat: TO_NHAT.json,
        ...tuy,
        ...(gui ? { method: 'POST', body: JSON.stringify(gui) } : {}),
        headers: { accept: 'application/json', ...(gui ? { 'content-type': 'application/json' } : {}), ...tuy.headers },
      });
      try {
        return JSON.parse(than);
      } catch {
        throw new LoiTrang(`${ten} trả lời lạ, app không đọc được. Có thể trang đã đổi cách làm.`);
      }
    },
  };
}
