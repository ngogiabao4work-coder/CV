// Địa danh -> vùng. Từ 01/07/2025: Bình Dương, Bà Rịa - Vũng Tàu nhập vào TP.HCM; Long An nhập Tây Ninh; Bình Phước nhập Đồng Nai.
// Người đi làm cần biết chỗ thật ở đâu, nên vẫn giữ vùng cũ: "phường Dĩ An, TP.HCM" là binh_duong.
import { gap } from './cau.js';

export const TEN_VUNG = { hcm: 'TP.HCM', binh_duong: 'Bình Dương', dong_nai: 'Đồng Nai', long_an: 'Long An', ba_ria_vung_tau: 'Bà Rịa - Vũng Tàu', ha_noi: 'Hà Nội', da_nang: 'Đà Nẵng', khac: 'tỉnh khác', tu_xa: 'làm từ xa' };

const NOI = {
  // tên cấp tỉnh
  hcm: 'ho chi minh|hcmc|tphcm|tp hcm|hcm|sai gon|saigon|hochiminh',
  binh_duong: 'binh duong',
  dong_nai: 'dong nai',
  long_an: 'long an|tay ninh',
  ba_ria_vung_tau: 'vung tau|ba ria|brvt',
  ha_noi: 'ha noi|hanoi',
  da_nang: 'da nang|danang',
  khac: 'bac ninh|hai phong|hai duong|hung yen|vinh phuc|thai nguyen|bac giang|quang ninh|nam dinh|ha nam|ninh binh|thai binh|thanh hoa|nghe an|vinh city|ha tinh|quang binh|quang tri|quang nam|quang ngai|binh dinh|quy nhon|phu yen|khanh hoa|nha trang|lam dong|da lat|dak lak|gia lai|kon tum|binh thuan|phan thiet|ninh thuan|binh phuoc|can tho|tien giang|ben tre|vinh long|tra vinh|dong thap|an giang|kien giang|phu quoc|soc trang|hau giang|bac lieu|ca mau|phu tho|hoa binh|lang son|lao cai',
  tu_xa: 'remote|lam viec tu xa|lam tu xa|work from home|fully remote',
};
const QUAN = {
  hcm: 'thu duc|binh tan|tan binh|tan phu|go vap|binh thanh|phu nhuan|nha be|cu chi|hoc mon|binh chanh|can gio|tan tao|tan thuan|phu my hung|hiep phuoc|cat lai|le minh xuan|vinh loc|linh trung|linh xuan|tan thoi hiep|tay thanh|thao dien|an phu|hiep binh|tan son nhat|ben nghe|ben thanh|dien bien phu|truong tho|long binh tan phu',
  binh_duong: 'di an|thuan an|thu dau mot|ben cat|tan uyen|my phuoc|song than|bau bang|nam tan uyen|vsip binh duong|dau tieng|phu giao|lai thieu|thoi hoa|hoa phu|an phu thuan an',
  dong_nai: 'bien hoa|long thanh|nhon trach|amata|trang bom|long khanh|vinh cuu|loteco|agtex|tam phuoc|dau giay|long duc',
  long_an: 'ben luc|duc hoa|can giuoc|can duoc|trang bang|moc bai|go dau|thu thua|xuyen a',
  ba_ria_vung_tau: 'phu my town|tan thanh ba ria|cai mep|thi vai|chau duc|phu my 1|phu my 3|xuyen moc|long hai',
  ha_noi: 'cau giay|dong da|nam tu liem|bac tu liem|long bien|hoang mai|ba dinh|hoan kiem|ha dong|gia lam|dong anh|me linh|thang long|my dinh|hoai duc',
  da_nang: 'lien chieu|hai chau|ngu hanh son|son tra|cam le',
};

const TRA = new Map();
let DAI = 1;
const them = (bang, cap) => {
  for (const [v, ds] of Object.entries(bang)) for (const t of ds.split('|')) {
    TRA.set(t, { v, cap });
    DAI = Math.max(DAI, t.split(' ').length);
  }
};
them(NOI, 'tinh');
them(QUAN, 'quan');

const DUONG = /(?:xa lo|duong|street|highway|(?<!thanh )pho|cau|dai lo|ngo|hem)\s{1,2}$/;
// "Q1" đứng cạnh năm là quý 1, không phải Quận 1
const QUAN_SO = /(?<![a-z0-9])(?:quan|q\.?|district|dist\.?)\s?(?:1[0-2]|[1-9])(?![0-9a-z])(?!\s?[/-]?\s?20\d{2})/;

/** @returns {string[]} các vùng có trong đoạn chữ. */
export function timVung(chu) {
  const g = gap(String(chu ?? '').normalize('NFC')).slice(0, 4000);
  const tinh = new Set();
  const quan = new Set();
  const tu = [...g.matchAll(/[a-z0-9]+/g)];
  for (let i = 0; i < tu.length; ) {
    let nhay = 1;
    for (let n = Math.min(DAI, tu.length - i); n >= 1; n--) {
      const a = tu[i].index;
      const cuoi = tu[i + n - 1];
      const doan = g.slice(a, cuoi.index + cuoi[0].length);
      if (/[,;:\n|()]/.test(doan)) continue;
      const k = TRA.get(tu.slice(i, i + n).map((m) => m[0]).join(' '));
      if (!k) continue;
      nhay = n;
      if (DUONG.test(g.slice(Math.max(0, a - 12), a))) break; // "Xa lộ Hà Nội", "đường Trường Sơn"
      (k.cap === 'tinh' ? tinh : quan).add(k.v);
      break;
    }
    i += nhay;
  }
  if (QUAN_SO.test(g)) quan.add('hcm');
  if (/\bvsip\b/.test(g) && !tinh.size) quan.add('binh_duong');
  // "Dĩ An, TP.HCM" sau sáp nhập: chỗ thật là Bình Dương, chữ TP.HCM chỉ là tên tỉnh mới.
  if (tinh.has('hcm') && !quan.has('hcm') && [...quan].some((v) => v === 'binh_duong' || v === 'ba_ria_vung_tau') && !tinh.has('binh_duong') && !tinh.has('ba_ria_vung_tau') && tu.length < 40) tinh.delete('hcm');
  if (/hybrid|1 ngay|2 ngay/.test(g)) tinh.delete('tu_xa');
  return [...new Set([...tinh, ...quan])];
}
