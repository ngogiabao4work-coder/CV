import test from 'node:test';
import assert from 'node:assert/strict';
import { docTin } from '../../src/doc/luat.js';
import { boTinKhac } from '../../src/doc/cau.js';

const THAN = `Thực tập sinh Mua hàng
Công ty TNHH Hư Cấu Sao Mai
Mô tả công việc
- Theo dõi đơn đặt hàng với nhà cung cấp, cập nhật bảng giá hằng tuần
- Đối chiếu hoá đơn và phiếu nhập kho
Yêu cầu
- Thành thạo Excel
Hạn nộp hồ sơ: 20/01/2027
`;
const DUOI = 'Nhân viên kho SAP - Công ty CP Hư Cấu Khác - Hạn 28/12/2026\n';

for (const dau of ['Việc làm tương tự', 'VIỆC LÀM LIÊN QUAN', 'Các việc làm khác của công ty', 'Có thể bạn quan tâm:', 'Viec lam tuong tu (12)', 'Similar jobs', 'Jobs you may be interested in']) {
  test(`chép cả trang: bỏ tin của nơi khác sau "${dau}"`, () => {
    const p = docTin(`${THAN}${dau}\n${DUOI}`, {}, '2026-12-25');
    assert.equal(p.han_nop.ngay, '2027-01-20');
    assert.ok(!p.yeu_cau.some((y) => y.ky_nang === 'sap'));
    assert.deepEqual(p.canh_bao.filter((c) => /hạn nộp khác nhau/.test(c)), []);
  });
}

test('câu bình thường có chữ giống thì không cắt', () => {
  for (const d of ['- Có kinh nghiệm ở công việc tương tự là lợi thế', '- Làm các công việc liên quan theo phân công của trưởng bộ phận', '- Các công việc khác theo yêu cầu của quản lý', 'Công việc khác theo phân công']) {
    assert.equal(boTinKhac(`${THAN}${d}\n${DUOI}`), `${THAN}${d}\n${DUOI}`, d);
  }
});
