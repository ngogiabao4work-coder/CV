// Lỗi có câu tiếng Việt để hiện thẳng cho người dùng.
export class Loi extends Error {
  constructor(ma, thongBao, status = 400) {
    super(thongBao);
    this.ma = ma;
    this.status = status;
  }
}
export const khongThay = (ten = 'mục này') => new Loi('khong_thay', `Không tìm thấy ${ten}.`, 404);
