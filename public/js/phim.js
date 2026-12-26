import { h } from './dom.js';
const PHIM = [
  ['Ở mọi phần', [
    ['1 2 3 4', 'Sang Gom, CV, Duyệt, Đăng'],
    ['z', 'Hoàn tác việc vừa làm'],
    ['?', 'Mở bảng phím tắt này'],
  ]],
  ['Ở phần Duyệt', [
    ['j k', 'Tin kế tiếp, tin trước đó'],
    ['Enter', 'Đọc tin đang chọn'],
    ['s', 'Sẽ nộp'],
    ['g', 'Giữ lại xem sau'],
    ['b', 'Bỏ'],
    ['t', 'Soạn thư'],
    ['o', 'Mở tin gốc'],
    ['/', 'Tìm trong danh sách'],
  ]],
];
export const bangPhim = () => h('div', { class: 'luoi' }, PHIM.map(([ten, cac]) => h('div', {}, h('h3', {}, ten), h('dl', { class: 'phim' }, cac.map(([p, c]) => [h('dt', {}, p.split(' ').map((x) => h('kbd', {}, x))), h('dd', {}, c)])))));
