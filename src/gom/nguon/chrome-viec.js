// Các trang việc làm không cho app đọc thẳng (trang kiểm tra người thật). Mở bằng Chrome của người dùng.
// Mẫu link lấy theo cách các trang này đặt địa chỉ; nếu trang đổi, app vẫn tự đoán link tin như "Trang bất kỳ".
import { gomTuTrang, kiemLink, truongLink } from './trang-bat-ky.js';

const nguon = ({ loai, ten, link, linkTin, mo }) => ({
  loai,
  ten,
  mo_ta: `Mở ${ten} bằng Chrome trên máy bạn. Trang này hay bắt kiểm tra, gặp thì bạn tự bấm qua.`,
  can_chrome: true,
  trang_mo: mo,
  truong: [truongLink('Bỏ trống thì app tìm "thực tập sinh". Muốn sát hơn: tìm trên trang đó rồi dán link kết quả.', true)],
  kiem: (c) => kiemLink(c, { duocTrong: true }),
  gieo: [{ ten, cau_hinh: {}, bat: false }],
  async *lay(ctx) {
    yield* gomTuTrang(ctx, ctx.cau_hinh.link ? ctx.cau_hinh.link.split('\n') : link, { linkTin });
  },
});

export const topcv = nguon({
  loai: 'topcv',
  ten: 'TopCV',
  mo: 'https://www.topcv.vn/',
  link: ['https://www.topcv.vn/tim-viec-lam-thuc-tap-sinh-logistics', 'https://www.topcv.vn/tim-viec-lam-thuc-tap-sinh-mua-hang', 'https://www.topcv.vn/tim-viec-lam-thuc-tap-sinh-kho'],
  linkTin: /^https:\/\/www\.topcv\.vn\/(?:viec-lam\/[^/]+\/\d+\.html|brand\/[^/]+\/tuyen-dung\/[^/]+-j\d+\.html)/,
});
export const jobsgo = nguon({
  loai: 'jobsgo',
  ten: 'JobsGO',
  mo: 'https://jobsgo.vn/',
  link: ['https://jobsgo.vn/viec-lam-thuc-tap-sinh.html'],
  linkTin: /^https:\/\/jobsgo\.vn\/viec-lam\/[^/]+-\d+\.html/,
});
export const viec123 = nguon({
  loai: '123job',
  ten: '123job',
  mo: 'https://123job.vn/',
  link: ['https://123job.vn/tuyen-dung?q=th%E1%BB%B1c%20t%E1%BA%ADp%20sinh'],
  linkTin: /^https:\/\/123job\.vn\/viec-lam\/[^/]+-[A-Za-z0-9]{6,}/,
});
export const trangChrome = {
  loai: 'trang_chrome',
  ten: 'Trang bất kỳ, mở bằng Chrome',
  mo_ta: 'Dành cho trang phải đăng nhập hoặc hay bắt kiểm tra. Bạn đăng nhập một lần trong cửa sổ Chrome của Radar.',
  can_chrome: true,
  truong: [truongLink('Mỗi dòng một link trang danh sách việc làm.')],
  kiem: (c) => kiemLink(c),
  async *lay(ctx) {
    yield* gomTuTrang(ctx, ctx.cau_hinh.link.split('\n'));
  },
};
