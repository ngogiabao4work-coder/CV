// Mở Chrome thật của máy (có cửa sổ, hồ sơ riêng trong data/chrome) cho những trang không cho app đọc thẳng.
// Không sửa dấu vân tay, không giải captcha: gặp trang kiểm tra thì dừng, người dùng tự làm trong cửa sổ đó.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Loi } from '../loi/loi.js';
import { BiChan, DaDung, DuTrang, LoiTrang, doiLuot, duocDi, giuaKhoang, lyDoChan, ngu } from './nguoi-di.js';

const loiMo = (e) => {
  const t = String(e?.message ?? e);
  if (/ProcessSingleton|SingletonLock|already in use|user data directory/i.test(t)) return new Loi('chrome_ban', 'Cửa sổ Chrome của Radar đang mở sẵn. Đóng cửa sổ đó rồi thử lại.', 409);
  if (/distribution .* not found|Executable doesn't exist|ENOENT/i.test(t)) return null;
  return new Loi('chrome_loi', 'Không mở được Chrome. Đóng hết cửa sổ Chrome của Radar rồi thử lại.', 502);
};

export function taoChrome({ thuMuc, log = () => {}, nap = () => import('playwright-core'), tuy = {}, duoc = duocDi }) {
  let cua = null; // BrowserContext đang mở
  let dangMo = null;

  async function mo() {
    if (cua) return cua;
    dangMo ??= (async () => {
      let chromium;
      try {
        const m = await nap();
        chromium = m.chromium ?? m.default?.chromium;
      } catch {}
      if (!chromium) throw new Loi('thieu_chrome', 'Phần mở bằng Chrome chưa được cài. Tắt app, bấm đúp Cai-them-Chrome.bat trong thư mục app, đợi báo xong rồi mở lại app.', 502);
      const hoSo = join(thuMuc, 'chrome');
      mkdirSync(hoSo, { recursive: true });
      for (const channel of tuy.executablePath ? [undefined] : ['chrome', 'msedge']) {
        try {
          const c = await chromium.launchPersistentContext(hoSo, { channel, headless: false, viewport: null, acceptDownloads: false, ...tuy });
          c.on('close', () => {
            if (cua === c) cua = null;
          });
          return (cua = c);
        } catch (e) {
          log('mở', channel ?? 'chrome', 'lỗi', String(e?.message ?? e).split('\n')[0]);
          const loi = loiMo(e);
          if (loi) throw loi;
        }
      }
      throw new Loi('khong_co_chrome', 'Máy chưa có Google Chrome hay Microsoft Edge. Cài một trong hai rồi thử lại.', 502);
    })().finally(() => {
      dangMo = null;
    });
    return dangMo;
  }

  const dong = async () => {
    const c = cua;
    cua = null;
    await c?.close().catch(() => {});
  };

  return {
    get dangMo() {
      return Boolean(cua);
    },
    /** Mở một trang cho người dùng tự đăng nhập hoặc tự qua bước kiểm tra. Cửa sổ để nguyên đó. */
    async moCho(url) {
      if (!duoc(url)) throw new Loi('link_sai', 'Link của nguồn này không mở được. Sửa lại link rồi thử.');
      const c = await mo();
      const t = c.pages().find((p) => p.url() === 'about:blank') ?? (await c.newPage());
      await t.bringToFront().catch(() => {});
      t.goto(url).catch(() => {}); // không chờ: người dùng nhìn thấy trang tự hiện
    },
    async tab() {
      const c = await mo();
      return c.pages().find((p) => p.url() === 'about:blank') ?? (await c.newPage());
    },
    dong,
  };
}

/** "Người đi lấy" bằng Chrome: cùng cách dùng với taoNguoiDi(...).trang. */
export function taoDiChrome({ ten, chrome, toiDa = 30, nghi = [4000, 9000], hanCho = 45000, hieu, ngu: ngu_ = ngu, duoc = duocDi }) {
  let soLan = 0;
  let tab = null;
  const dan = 'Cửa sổ Chrome vẫn mở: bạn tự làm bước đó trong cửa sổ ấy, xong thì bấm gom lại.';

  /** Ném BiChan nếu trang đang hiện là trang kiểm tra hoặc đăng nhập. */
  async function xemChan(status, url) {
    const kiem = async (ma) => lyDoChan({ ten, status: ma, than: await tab.content(), url: tab.url(), url_xin: url, dan });
    const ly = await kiem(status);
    if (!ly) return;
    // trang từ chối thẳng thì dừng luôn
    if (!(await kiem(200))) throw new BiChan(ly);
    // trang "đợi một chút" thì trình duyệt thật thường tự qua sau vài giây
    await ngu_(9000, hieu);
    const con = await kiem(200);
    if (con) throw new BiChan(con);
  }

  return {
    get soLan() {
      return soLan;
    },
    get tab() {
      return tab;
    },
    xemChan,
    async trang(url, { cuon = 2 } = {}) {
      if (soLan >= toiDa) throw new DuTrang();
      if (!duoc(url)) throw new LoiTrang('Link này không phải trang web công khai nên app không mở.');
      soLan++;
      await doiLuot(url, nghi, hieu, ngu_);
      if (!tab || tab.isClosed()) tab = await chrome.tab();
      try {
        const tra = await tab.goto(url, { waitUntil: 'domcontentloaded', timeout: hanCho });
        await ngu_(giuaKhoang([1500, 3000]), hieu);
        await xemChan(tra?.status() ?? 200, url);
        for (let i = 0; i < cuon; i++) {
          await tab.mouse.wheel(0, giuaKhoang([500, 1100]));
          await ngu_(giuaKhoang([700, 1600]), hieu);
        }
        return { than: await tab.content(), url: tab.url() };
      } catch (e) {
        if (hieu?.aborted) throw new DaDung();
        if (e instanceof BiChan || e instanceof DaDung || e instanceof Loi) throw e;
        if (/closed/i.test(String(e?.message))) throw new LoiTrang('Cửa sổ Chrome đã bị đóng giữa chừng. Bấm gom lại, để yên cửa sổ đó tới khi xong.');
        throw new LoiTrang(e?.name === 'TimeoutError' ? `${ten} mở quá lâu.` : `Không vào được ${ten}. Kiểm tra mạng rồi gom lại.`);
      }
    },
  };
}
