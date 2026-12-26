import { h } from './dom.js';
const PHIM = [
  ['1 2 3 4', 'Sang Gom, CV, Duyệt, Đăng'],
  ['j k', 'Duyệt: tin kế, tin trước'],
  ['Enter', 'Duyệt: vào đọc tin đang chọn'],
  ['s', 'Duyệt: Sẽ nộp'],
  ['g', 'Duyệt: Giữ lại xem sau'],
  ['b', 'Duyệt: Bỏ'],
  ['t', 'Duyệt: Soạn thư'],
  ['o', 'Duyệt: Mở tin gốc'],
  ['/', 'Duyệt: Tìm'],
  ['z', 'Hoàn tác'],
  ['?', 'Mở bảng này'],
];
export const bangPhim = () => h('dl', { class: 'phim' }, PHIM.map(([p, c]) => [h('dt', {}, p.split(' ').map((x) => h('kbd', {}, x))), h('dd', {}, c)]));
