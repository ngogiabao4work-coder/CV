// Đọc bài trong nhóm Facebook mà người dùng ĐÃ vào, bằng cửa sổ Chrome họ tự đăng nhập.
// Chỉ lấy chữ của bài và link bài. Không lấy tên, ảnh, số điện thoại của người đăng thành trường riêng.
import { Loi } from '../../loi/loi.js';
import { cat, khoa, sach } from '../../loi/chu.js';
import { BiChan, LoiTrang, giuaKhoang } from '../nguoi-di.js';
import { coTu, xepHang } from '../loc.js';

const TU_CHAN = ['tạm thời bị chặn', 'temporarily blocked', 'bạn đã bị hạn chế', "you're restricted", 'xác nhận danh tính', 'confirm your identity', 'checkpoint', 'captcha', 'security check', 'kiểm tra bảo mật', 'tài khoản của bạn đã bị khóa', 'your account has been locked', 'xác minh tài khoản',
  'automated behavior', 'automated behaviour', 'hành vi tự động', 'unusual activity', 'hoạt động bất thường', 'suspicious activity', 'hoạt động đáng ngờ', "can't use this feature", 'không thể sử dụng tính năng này', 'không dùng được tính năng này', 'going too fast', 'quá nhanh', 'account restricted', 'tài khoản bị hạn chế', 'account suspended', 'đình chỉ', 'đã bị vô hiệu hóa', 'your account has been disabled', 'community standards', 'tiêu chuẩn cộng đồng', "confirm you're human", "confirm that you're human", 'xác nhận bạn là người', 'xác nhận rằng bạn là người', 'try again later', 'thử lại sau'];
const TRANG_DANG_NHAP = /facebook\.com\/(?:login(?:\.php|\/|\?)|checkpoint|two_step_verification)/;
const BAI = '[data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]';
const CUON_TOI_DA = 10;
const DU_QUEN = 6; // gặp chừng này bài cũ liền nhau thì thôi

/* Hai hàm dưới chạy trong trang, phải tự đứng một mình. */
function trongTrang_xemChan(tu) {
  if (document.querySelector('input[name="email"]') && document.querySelector('input[name="pass"]')) return 'dang_nhap';
  // trang không có bài nào thì cả trang có thể là lời cảnh báo; có bài thì chỉ nhìn hộp thoại, vì bài viết cũng hay nhắc mấy chữ này
  const coBai = document.querySelector('[role="feed"] [data-ad-rendering-role], [role="article"], [data-ad-preview="message"], [data-ad-comet-preview="message"]');
  const hop = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].map((d) => d.innerText || '');
  const chu = [document.title, ...hop, coBai ? '' : (document.body?.innerText || '').slice(0, 3000)].join(' ').toLowerCase().replaceAll('\u2019', "'");
  return tu.some((x) => chu.includes(x)) ? 'chan' : '';
}
async function trongTrang_layBai(chon) {
  const ra = [];
  for (const m of document.querySelectorAll(chon)) {
    if (m.dataset.radar) continue;
    m.dataset.radar = '1';
    const them = [...m.querySelectorAll('[role="button"]')].find((b) => /^(xem thêm|see more)$/i.test((b.innerText || '').trim()));
    if (them) {
      them.click();
      await new Promise((r) => setTimeout(r, 400 + Math.random() * 500));
    }
    let khung = m;
    while (khung.parentElement && !(khung.matches('[role="article"], [aria-posinset]') || khung.parentElement.getAttribute('role') === 'feed')) khung = khung.parentElement;
    const link = [...khung.querySelectorAll('a[href]')].map((a) => a.href).filter((h) => !/comment_id=/.test(h));
    ra.push({ chu: m.innerText || '', link });
  }
  return ra;
}

/** Link gốc của một bài từ các link quanh bài; nhom là phần sau /groups/. */
export function linkBai(link, nhom) {
  for (const l of link) {
    const m = /facebook\.com\/groups\/([^/?#]+)\/(?:posts|permalink)\/(\d+)/.exec(l);
    if (m) return `https://www.facebook.com/groups/${m[1]}/posts/${m[2]}/`;
  }
  for (const l of link) {
    const m = /[?&](?:set=gm\.|multi_permalinks=)(\d+)/.exec(l);
    if (m) return `https://www.facebook.com/groups/${nhom}/posts/${m[1]}/`;
  }
  return null;
}

/** Dòng đầu có nghĩa của bài, làm tiêu đề. */
export function tieuDeBai(chu) {
  const dong = sach(chu).split('\n').map((d) => d.replace(/^[^\p{L}\d[(]+/u, '').trim());
  return cat(dong.find((d) => laTieuDe(d)) ?? dong.find((d) => d.length > 5) ?? '', 140);
}
const laTieuDe = (d) => d.length >= 12 && /tuy[eể]n|intern|th[uự]c t[aậ]p|hiring|recruit/i.test(d);

/** Bài tuyển người, không phải bài đi tìm việc. */
export const laBaiTuyen = (chu) => /\b(?:tuyen|hiring|recruit\w*|we are looking|apply|ung tuyen|jd)\b/.test(khoa(chu)) && !/\b(?:em|minh) (?:dang )?(?:can )?tim (?:viec|cho thuc tap|noi thuc tap)\b/.test(khoa(chu));

export default {
  loai: 'facebook',
  ten: 'Nhóm Facebook',
  mo_ta: 'Đọc bài mới trong các nhóm bạn đã vào, bằng Chrome bạn tự đăng nhập. Facebook không cho máy đọc tự động và có thể khoá tài khoản của bạn. An toàn hơn: tự lướt, gặp bài hay thì bấm nút Lưu tin này.',
  can_chrome: true,
  trang_mo: 'https://www.facebook.com/groups/feed/',
  truong: [{ khoa: 'nhom', ten: 'Link các nhóm', kieu: 'doan', bat_buoc: true, goi_y: 'Mỗi dòng một link, dạng https://www.facebook.com/groups/tennhom' }],
  kiem(c) {
    const ds = String(c?.nhom ?? '').split(/\s+/).filter(Boolean);
    const nhom = ds.map((d) => /^https?:\/\/(?:www\.|m\.|web\.)?facebook\.com\/groups\/([\w.-]+)/i.exec(d)?.[1]);
    const sai = nhom.findIndex((x) => !x || x === 'feed');
    if (!ds.length) throw new Loi('thieu', 'Cần ít nhất một link nhóm.');
    if (sai >= 0) throw new Loi('link_sai', `Đây không phải link nhóm Facebook: ${cat(ds[sai], 60)}`);
    if (ds.length > 10) throw new Loi('nhieu', 'Tối đa 10 nhóm. Đọc nhiều hơn dễ bị Facebook chú ý.');
    return { nhom: [...new Set(nhom)].map((x) => `https://www.facebook.com/groups/${x}`).join('\n') };
  },
  async *lay(ctx) {
    const { di } = ctx;
    const chan = async () => {
      const ly = TRANG_DANG_NHAP.test(di.tab.url()) ? 'dang_nhap' : await di.tab.evaluate(trongTrang_xemChan, TU_CHAN);
      if (ly === 'dang_nhap') throw new BiChan('Facebook đòi đăng nhập. Bấm Mở Chrome, tự đăng nhập trong cửa sổ đó, rồi bấm gom lại.');
      if (ly) throw new BiChan('Facebook đang cảnh báo hoặc bắt xác minh. App đã dừng. Bạn xem cửa sổ Chrome, làm theo Facebook, và nghỉ vài ngày rồi hãy gom lại.');
    };
    const cac = ctx.cau_hinh.nhom.split('\n');
    const moiNhom = Math.ceil(ctx.toiDaTin / cac.length); // chia đều, không để nhóm đầu ăn hết
    let thayBai = 0;
    for (const [i, nhom] of cac.entries()) {
      ctx.buoc(`Đang đọc nhóm ${i + 1}/${cac.length}`);
      await di.trang(`${nhom}?sorting_setting=CHRONOLOGICAL`, { cuon: 1 });
      await chan();
      let quen = 0;
      let lay = 0;
      for (let c = 0; c < CUON_TOI_DA && quen < DU_QUEN && lay < moiNhom; c++) {
        for (const b of await di.tab.evaluate(trongTrang_layBai, BAI)) {
          thayBai++;
          const chu = sach(b.chu);
          const link = linkBai(b.link, nhom.split('/').pop());
          if (link && ctx.coLink(link)) {
            quen++;
            ctx.thay(1);
            ctx.daCo();
            continue;
          }
          quen = 0;
          if (chu.length < 80 || !laBaiTuyen(chu) || coTu(chu, ctx.y.tuLoai) || xepHang(chu, ctx.y) < 2) continue;
          ctx.thay(1);
          lay++;
          yield { link, tieu_de: tieuDeBai(chu), cong_ty: '', noi_lam: '', chu_goc: chu, dang_ngay: null, goi_y: {} };
        }
        await di.tab.mouse.wheel(0, giuaKhoang([600, 1400]));
        await ctx.ngu(giuaKhoang([2500, 6000]));
        await chan();
      }
    }
    if (!thayBai) throw new LoiTrang('App không đọc được bài nào. Có thể bạn chưa được duyệt vào nhóm, hoặc Facebook đã đổi cách hiện.');
  },
};
