// Lấy tin từ hộp thư: thư báo việc của các trang, và thư người dùng tự gửi cho mình (chia sẻ từ điện thoại).
import { Loi } from '../../loi/loi.js';
import { boDau, cat, khoa, linkSach, sach } from '../../loi/chu.js';
import { congNgay } from '../../loi/ngay.js';
import { htmlRaChu, layLink } from '../html.js';
import { docThu } from '../thu.js';
import { doanMayChu, quaImap } from '../imap.js';
import { BiChan, LoiTrang, duocDi } from '../nguoi-di.js';
import { laThucTap } from '../loc.js';
import { gopChu, moDan } from './chung.js';
import { docTinLa } from './trang-bat-ky.js';

const TRANG_BAO_VIEC = ['careerviet.vn', 'careerlink.vn', 'vietnamworks.com', 'topcv.vn', 'ybox.vn', 'jobsgo.vn', '123job.vn', 'linkedin.com', 'indeed.com', 'glints.com', 'joboko.com', 'smartrecruiters.com'];
const SO_NGAY = 14;
const THU_TOI_DA = 40;
// mở nhầm mấy link này là huỷ đăng ký, nộp hồ sơ hoặc đổi tài khoản của người dùng: không bao giờ mở.
// Trước khi so, mọi dấu "_" đổi thành "-".
const LINK_CAM = new RegExp(
  [
    'unsub|opt-?out|huy-?(?:dang|nhan|theo)|preferences|verif|confirm|xac-?(?:nhan|minh)|activat|kich-?hoat|passw|mat-?khau|dang-?(?:nhap|xuat)|one-?click',
    '(?<![a-z])(?:settings?|reset|log-?in|sign-?in|log-?out|sign-?out|delete|magic|sso|oauth\\d?)(?![a-z])',
    '\\/(?:(?:my-?)?accounts?|auth|(?:apply|ung-?tuyen|nop-?(?:ho-?so|cv))(?:-(?:now|ngay|nhanh))?)(?:[/?#.]|$)',
  ].join('|'),
  'i',
);
const CHU_CAM = /\b(?:huy (?:dang ky|nhan|theo doi)|unsubscribe|xac (?:nhan|minh)|kich hoat|mat khau|password|dang nhap|log ?in|sign ?in|verify|confirm|activate|reset)\b/;
const khongMo = (link, chu = '') => [link, giaiPhanTram(link)].some((l) => LINK_CAM.test(boDau(l).replaceAll('_', '-'))) || CHU_CAM.test(khoa(chu));
const giaiPhanTram = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

const cuaTrang = (tu) => TRANG_BAO_VIEC.some((t) => tu.endsWith(`@${t}`) || tu.endsWith(`.${t}`));

/** Link đáng mở trong thư báo việc: chữ trên link phải giống tên một tin thực tập. */
export function linkTrongThu(thu) {
  return layLink(thu.html, 'https://khong.co/')
    .filter((x) => duocDi(x.link) && !x.link.startsWith('https://khong.co/') && !khongMo(x.link, x.chu) && x.chu.length >= 8 && laThucTap(x.chu))
    .map((x) => ({ link: linkLinkedin(x.link) ?? x.link, tieu_de: cat(x.chu, 200), the: theTrongThu(thu, x.chu) }));
}

/** Link đếm lượt bấm của LinkedIn thành link tin gọn, để thư nào cũng ra một địa chỉ. */
export const linkLinkedin = (link) => {
  const m = /^https:\/\/(?:[a-z]+\.)?linkedin\.com\/(?:comm\/)?jobs\/view\/(?:[^/?#]*-)?(\d{6,})/i.exec(link);
  return m && `https://www.linkedin.com/jobs/view/${m[1]}/`;
};

/** Vài dòng ngay dưới tên việc trong thư (công ty, nơi làm), dừng khi tới tên việc khác. */
function theTrongThu(thu, ten) {
  const dong = htmlRaChu(thu.html).split('\n').map((d) => d.replace(/^- /, '').trim()).filter(Boolean);
  const i = dong.findIndex((d) => d.includes(ten));
  if (i < 0) return [];
  const sau = dong.slice(i + 1, i + 4);
  const het = sau.findIndex((d) => laThucTap(d) || d.length > 120);
  return het < 0 ? sau : sau.slice(0, het);
}

/** Thư người dùng tự gửi cho mình và không gửi thêm ai. Thư gửi người khác là chuyện riêng, app không đụng tới. */
export const laTuGui = (thu, email) => {
  const gon = (d) => d.toLowerCase().replace(/\+[^@]*(?=@)/, '');
  return gon(thu.tu) === gon(email) && thu.nhan.length > 0 && thu.nhan.every((d) => gon(d) === gon(email));
};

/** Thư tự gửi: mọi link web trong chữ, bỏ chữ ký điện thoại. cam: có link không được mở (kích hoạt, đặt lại mật khẩu). */
export function docTuGui(thu) {
  const chu = sach(thu.chu || htmlRaChu(thu.html)).replace(/^(?:Sent from my|Đã gửi từ|Gửi từ|Được gửi từ)[^\n]*$/gim, '').trim();
  const cac = [...new Set([...chu.matchAll(/https?:\/\/[^\s<>"')\]]+/g)].map((m) => linkSach(m[0].replace(/[.,;:!?]+$/, ''))).filter((l) => l && duocDi(l)))];
  const link = cac.filter((l) => !khongMo(l));
  return { chu, link: link.slice(0, 5), cam: link.length < cac.length };
}

export default {
  loai: 'hop_thu',
  ten: 'Hộp thư',
  mo_ta: 'Đọc thư báo việc và thư bạn tự gửi cho mình từ điện thoại (chia sẻ tin, chọn Mail, gửi chính mình). Chỉ đọc, không đổi gì trong hộp thư.',
  can_chrome: false,
  truong: [
    { khoa: 'email', ten: 'Địa chỉ thư', kieu: 'chu', bat_buoc: true, goi_y: 'ten@gmail.com' },
    { khoa: 'mail_mat_khau', ten: 'Mật khẩu ứng dụng', kieu: 'mat_khau', bat_buoc: true, goi_y: 'Gmail: bật xác minh 2 bước, rồi vào myaccount.google.com/apppasswords để tạo. Không dùng mật khẩu thường.' },
    { khoa: 'may_chu', ten: 'Máy chủ IMAP', kieu: 'chu', bat_buoc: false, goi_y: 'Gmail, Yahoo, iCloud thì bỏ trống. Thư của trường thì hỏi phòng CNTT.' },
  ],
  kiem(c) {
    const email = String(c?.email ?? '').trim();
    if (!/^[^\s@"\\]+@[^\s@"\\]+\.[^\s@"\\]+$/.test(email)) throw new Loi('sai', 'Địa chỉ thư chưa đúng, ví dụ ten@gmail.com.');
    const mayChu = String(c?.may_chu ?? '').trim().toLowerCase();
    if (mayChu && (!/^[a-z0-9.-]+$/.test(mayChu) || !duocDi(`https://${mayChu}/`))) throw new Loi('sai', 'Tên máy chủ IMAP chưa đúng, ví dụ imap.gmail.com.');
    if (!mayChu && /@(?:outlook|hotmail|live|msn)\./i.test(email)) throw new Loi('khong_ho_tro', 'Outlook và Hotmail không cho app đọc thư bằng mật khẩu. Dùng Gmail, hoặc đặt Outlook tự chuyển thư báo việc sang Gmail.');
    if (!mayChu && !doanMayChu(email)) throw new Loi('thieu', 'App chưa biết máy chủ của địa chỉ này. Điền thêm ô Máy chủ IMAP.');
    // địa chỉ quen thì máy chủ cố định, không để mật khẩu đi tới chỗ khác
    return { email, ...(mayChu && !doanMayChu(email) ? { may_chu: mayChu } : {}) };
  },
  async *lay(ctx) {
    const { email, may_chu } = ctx.cau_hinh;
    const matKhau = ctx.matKhau('mail_mat_khau');
    if (!matKhau) throw new LoiTrang('Chưa có mật khẩu ứng dụng của hộp thư. Bấm sửa rồi điền vào.');
    const tu = congNgay(ctx.homNay, -SO_NGAY);
    ctx.buoc('Đang mở hộp thư');
    const thu = await quaImap({ may_chu: doanMayChu(email) ?? may_chu, email, mat_khau: matKhau.replace(/\s+/g, ''), hieu: ctx.hieu, noi: ctx.noiThu }, async (h) => {
      // hỏi máy chủ thư nào đáng đọc thay vì tải cả hộp thư
      const so = new Set();
      for (const tim of [`FROM "${email}" TO "${email}"`, ...TRANG_BAO_VIEC.map((t) => `FROM "${t}"`)]) for (const u of await h.timTu(tu, tim)) so.add(u);
      const doc = [...so].sort((a, b) => b - a).slice(0, THU_TOI_DA);
      const ra = [];
      for (const [i, u] of doc.entries()) {
        ctx.buoc(`Đang đọc thư ${i + 1}/${doc.length}`);
        const t = await h.layThu(u);
        if (t) ra.push(docThu(t));
      }
      return ra;
    });

    const uv = [];
    for (const t of thu) {
      if (laTuGui(t, email)) {
        const { chu, link, cam } = docTuGui(t);
        for (const l of link) if (!ctx.nho.has(l)) uv.push({ link: l, tieu_de: t.tieu_de || l, hang: 3, tu_gui: chu });
        if (!link.length && !cam && chu.length >= 200) {
          ctx.thay(1);
          yield { link: null, tieu_de: t.tieu_de, cong_ty: '', noi_lam: '', chu_goc: chu, dang_ngay: null, goi_y: {}, tu_dan: true };
        }
      } else if (cuaTrang(t.tu)) uv.push(...linkTrongThu(t).filter((x) => !ctx.nho.has(x.link)));
    }
    yield* moDan(ctx, uv, async (x) => {
      // LinkedIn không cho máy đọc trang: chỉ dùng phần đã nằm trong thư
      if (linkLinkedin(x.link)) return 'tu_gui' in x ? khongDoc(x) : tinTuThu(x);
      try {
        const { than, url } = await ctx.di.trang(x.link);
        const tin = docTinLa(than, x.tieu_de);
        // link trong thư báo việc là link đếm lượt bấm: giữ địa chỉ thật sau khi chuyển hướng
        ctx.nho.add(x.link);
        if (tin) return { ...tin, link: url, tu_dan: 'tu_gui' in x };
      } catch (e) {
        if (!(e instanceof BiChan || e instanceof LoiTrang)) throw e;
      }
      return 'tu_gui' in x ? khongDoc(x) : tinTuThu(x);
    });
  },
};

/** Trang không cho đọc: vẫn giữ link người dùng tự gửi để khỏi mất, họ mở xem sau. */
const khongDoc = (x) => ({ tieu_de: x.tieu_de, cong_ty: '', noi_lam: '', chu_goc: `${x.tieu_de}\n${x.tu_gui}\n(App không đọc được trang này. Mở link để xem.)`, dang_ngay: null, goi_y: {}, tu_dan: true });

/** Tin chỉ có tên việc, công ty, nơi làm lấy từ thư báo việc. */
function tinTuThu(x) {
  const [cong_ty = '', noi_lam = ''] = (x.the ?? []).flatMap((d) => d.split(/\s+·\s+/)).map((d) => cat(d, 200));
  return { tieu_de: x.tieu_de, cong_ty, noi_lam, chu_goc: gopChu(x.tieu_de, (x.the ?? []).join('\n'), '(Lấy từ thư báo việc, chưa có mô tả. Mở link để đọc đủ.)'), dang_ngay: null, goi_y: {} };
}
