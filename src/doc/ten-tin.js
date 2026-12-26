// Tên công ty và vị trí nằm trong câu văn: "bên mình là X đang tìm 2 bạn thực tập sinh Y làm ở quận 7", "Join X as a Y Intern".
// Đi từng chữ: tên riêng thì chữ viết hoa, gặp chữ nối câu thì dừng.
import { gap } from './cau.js';
import { timVung } from './vung.js';

const tapHop = (s) => new Set(s.split(/\s+/));

// Chữ thường vẫn nằm trong tên doanh nghiệp: "Công ty Cổ phần Kho vận Ong Vàng"
const CHU_DN = tapHop('tnhh mtv cp cty jsc ltd llc inc corp co cong ty tap doan tong trach nhiem huu han mot hai thanh vien co phan thuong mai dich vu san xuat xuat nhap khau van tai kho bai giao nhan tiep van logistics bao bi thuc pham duoc my dien tu co khi dau tu xay dung phat trien giai phap noi that hoa chat nhua may mac thoi trang nong thuy hai san thiet bi quoc te toan cau phan phoi ban le sieu thi nha hang giao duc dao tao tu van truyen thong quang cao moi truong nang luong vat lieu chi nhanh he thong chuoi cua sua go cong nghe nghiep ky thuat che bien do uong giay dep det nhuom in an phu tung o oto xe may tin hoc vien vang bac da quy khoang san kinh doanh va lien doanh hop tac xa doanh ngoai the gioi viet nam');
// Gặp chữ này là hết tên. Có dấu thì so nguyên dấu để "Hiền", "Cần Thơ", "Mở" không bị cắt nhầm.
const DUNG_CD = tapHop('đang cần hiện tuyển tìm là mở thông muốn xin mời nhận chào kiếm chuyên tại ở có sẽ vừa đã với cho để trong từ chúng mình em anh chị bạn các những này nha nhé ạ ơi thực hợp hoạt được và nên thì mà hay sắp thiếu tổ về hỗ');
const DUNG_KD = tapHop('dang can hien tuyen tim la muon xin nhan chuyen tai o se vua voi cho de trong chung minh em anh chi ban cac nhung nay nha nhe a oi thuc duoc thi ma sap thieu ve ho');
const DUNG_EN = tapHop('is are was has have looking seeking seeks hiring hires recruiting recruits invites needs need wants welcomes offers offering provides as to who that which where with for from in at on this our your we you and job internship intern interns recruitment careers opportunity a an the will can currently now');
// Viết Hoa Từng Chữ thì phải nhìn cả cặp: "Thực Phẩm", "Cần Thơ", "Hiện Đại" vẫn là tên; "Thực Tập", "Cần Tuyển", "Hiện Đang" thì không
const HOA_DUNG = tapHop('tuyen dang tim muon kiem moi is are');
const HOA_CAP = /^(?:thuc tap|can (?:tuyen|tim|them|gap)|hien (?:dang|can|tuyen|co)|thong bao|mo (?:dot|don)|nhan (?:thuc|sinh|ho so|cv|don)|co (?:hoi|nhu)|chao (?:don|cac)|tai (?:tp|quan|hcm|ha noi|binh|dong)|cho (?:sinh|vi|bo)|la (?:mot|cong|doanh|don)|job (?:fair|description)|internship|interns?$|recruitment)/;
const LA_HOA = /^[("“'‘[]*[\p{Lu}\d]/u;
const HET_CAU = /[,;:!?)\]”"|]$|(?<!\b(?:Co|Corp|Inc|Ltd|St|JSC))\.$/;

const tachChu = (s) => [...s.matchAll(/\S+/g)].map((m) => ({ t: m[0], i: m.index }));
const tran = (t) => t.replace(/^[("“'‘[]+|[)"”'’\],.;:!?|]+$/g, '');
const coDauViet = (s) => /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹáàãéèíìĩóòõúùũý]/i.test(s);

/**
 * Đọc tên doanh nghiệp bắt đầu ở vị trí bat trong câu.
 * @param {{phapNhan: boolean}} o phapNhan: bắt đầu bằng "Công ty..." nên chữ thường quen thuộc vẫn được nhận
 */
export function tachTen(chu, bat, { phapNhan = false } = {}) {
  const ds = tachChu(chu.slice(bat, bat + 200));
  const dau = coDauViet(chu);
  // "công ty tnhh bao bì sao mai cần tuyển": gõ thường hết, nên nhận chữ thường tới khi gặp chữ nối câu
  const thuong = phapNhan && (!dau || /^(?:tong )?(?:cong ty|cty|tap doan) (?:tnhh|cp|co phan|mtv)\s/.test(gap(ds.slice(0, 5).map((x) => x.t).join(' '))) && !/\p{Lu}/u.test(ds.slice(1, 8).map((x) => x.t.replace(/^(?:TNHH|CP|MTV)$/, '')).join(' ')));
  const lay = [];
  for (const [n, x] of ds.entries()) {
    const t = tran(x.t);
    const low = t.toLowerCase().normalize('NFC');
    const g = gap(t);
    if (!t) {
      if (x.t === '&' || (x.t === '-' && LA_HOA.test(ds[n + 1]?.t ?? '') && phapNhan && n < 3)) {
        lay.push(x);
        continue;
      }
      break;
    }
    const hoa = LA_HOA.test(x.t);
    const quen = phapNhan && CHU_DN.has(g);
    const noi = /^(?:&|và|va|and|of|the|de|du)$/.test(low);
    if (/^[([“"]/.test(x.t) && n > 0) break;
    if (noi && n > 0) {
      if (low !== '&' && !(LA_HOA.test(ds[n + 1]?.t ?? '') && !DUNG_EN.has(gap(tran(ds[n + 1].t))))) break;
      if (/^(?:và|va|and)$/.test(low) && lay.length < 2 && !phapNhan) break;
    } else {
      const cap = `${g} ${gap(tran(ds[n + 1]?.t ?? ''))}`.trim();
      const dung = hoa
        ? n > 0 && (HOA_CAP.test(cap) || (HOA_DUNG.has(g) && (!dau || !coDauViet(low) || DUNG_CD.has(low))) || (!coDauViet(low) && DUNG_EN.has(low)))
        : !quen && (dau ? DUNG_CD.has(low) : DUNG_KD.has(g)) || DUNG_EN.has(low) || HOA_CAP.test(cap);
      if (dung) break;
      if (!hoa && !quen && !thuong) break; // chữ thường lạ: hết tên
    }
    lay.push(x);
    if (/^(?:Co|Corp|Inc)\.?,?$/.test(x.t) && /^(?:Ltd|LLC|JSC|Inc)/i.test(ds[n + 1]?.t ?? '')) continue; // "Co., Ltd."
    if (HET_CAU.test(x.t) || lay.length >= 12) break;
  }
  while (lay.length && /^(?:&|-|và|va|and|of|the)$/i.test(tran(lay.at(-1).t) || lay.at(-1).t)) lay.pop();
  if (!lay.length) return null;
  const cuoi = lay.at(-1);
  const ten = chu.slice(bat + lay[0].i, bat + cuoi.i + cuoi.t.length).replace(/^[("“'‘[]+|[)"”'’\],;:!?|]+$|(?<!\b(?:Co|Corp|Inc|Ltd))\.$/g, '').trim();
  return ten || null;
}

// "Công ty có máy lạnh", "công ty ở gần chợ", "công ty mình": công ty là chủ ngữ hay từ chung, không phải mở đầu của một cái tên.
// So có dấu khi câu có dấu, để "Công ty Minh Long", "Công ty Đông Á" không bị loại nhầm.
const SAU_CTY_CD = tapHop('hỗ cung cấp đóng tặng lo trả bao đài tổ tạo sẽ danh có luôn đã đang cam chi mong rất chuyên hoạt được vẫn không ở tại cho với về trong của mình em bên này là cần tuyển gần cách đặt chúng tụi tôi nào hàng lớn nước hiện chị anh sắp muốn mở tìm và thì mà nên');
const SAU_CTY_KD = tapHop('ho cung tang dai se co luon da dang cam rat hoat duoc van khong o tai cho voi ve trong cua em ben nay la chung tui toi nao hang lon nuoc hien muon tim va thi ma nen dat provides provide offers offer will has is with in at for');
export function congTyLamGi(chu) {
  const m = /^(?:tổng |tong )?(?:công ty|cong ty|công ti|cty|tập đoàn|tap doan|company)\s+(\S+)(?:\s+(\S+))?/i.exec(chu);
  if (!m) return false;
  const t = tran(m[1]).normalize('NFC');
  const sau = gap(tran(m[2] ?? ''));
  if (/^(?:bao bi|co phan|co khi|co dien|duoc pham|duoc lieu|van tai|van chuyen|van phuc|da giay|dai ly|trong suot|tang truong)$/.test(`${gap(t)} ${sau}`)) return false;
  const toanHoa = chu === chu.toUpperCase();
  if (/^\p{Lu}/u.test(t) && !toanHoa) return false;
  if (coDauViet(chu.slice(m[0].indexOf(m[1])))) return SAU_CTY_CD.has(t.toLowerCase());
  return SAU_CTY_KD.has(gap(t));
}

const CHUNG = tapHop('cong ty cty tap doan tong tnhh mtv cp co phan trach nhiem huu han mot thanh vien minh chung toi em ben nay dang la doanh nghiep nuoc ngoai lon va san xuat thuong mai dich vu');
const KHONG_LA_TEN = /^(?:hiring|tai|company|employer|about|thuc tap|tts|intern|nhan vien|chuyen vien|team|department|phong|bo phan|ban|khoa|truong|dai hoc|university|college|linkedin|facebook|zalo|email|cv|job|we|our|you|your|this|that|it|they|he|she|i|hi|hello|dear|chao|cac ban|minh|em|anh|chi|tui|toi|ben|chung|moi nguoi|co hoi|yeu cau|mo ta|quyen loi|lam viec|sinh vien|student|dia diem|vi tri|must|requirements?|interested|supply chain|logistics|procurement|purchasing|planning|warehouse|operations?|excel|power bi|sap|english|tieng|full|part|tuyen|can|hot|gap|urgent|new|the|a|an|all|if|please|for|are|do|what|who|when|where|how|why|here|at|in|on|as|and|or|with|from|to|by|quan|thang|nam|summer|spring|winter|fall|[a-z]*day)(?![a-z])/;
const LA_NOI = (t) => {
  const v = timVung(t);
  return v.length > 0 && gap(t).split(' ').length <= 5 && !/(?:logistics|trading|foods?|group|corp|company|express|vietnam$)/.test(gap(t));
};
function hopLe(ten, phapNhan) {
  if (!ten) return false;
  const g = gap(ten);
  const tu = g.split(' ');
  if (phapNhan) {
    const rieng = tu.filter((t) => !CHUNG.has(t) && !/^(?:viet|nam|viec|tnhh)$/.test(t));
    // "công ty xuất nhập khẩu", "Công ty Việt Nam": nói loại hình, không phải tên
    return rieng.length > 0 && (rieng.some((t) => !CHU_DN.has(t)) || (/\p{Lu}/u.test(ten.replace(/^\S+\s\S+/, '')) && rieng.length >= 2));
  }
  return ten.length >= 3 && ten.length <= 90 && !KHONG_LA_TEN.test(g) && !LA_NOI(ten) && (tu.length >= 2 || (ten.length >= 4 && /\p{Lu}/u.test(ten)));
}

// Chữ dẫn vào tên công ty, chắc nhất đứng trước. Chạy trên câu đã bỏ dấu; chữ ngay sau phải viết hoa.
const DAN = [
  [4, /(?<![a-z])(?:la )?(?:hr|recruiter|tuyen dung|nhan su)(?: (?:cua|ben|tai|at|from|of|for))\s/g],
  [4, /(?<![a-z])(?:ben|cong ty|cty|cong ti) (?:minh|em|chi|anh|tui|toi|chung (?:toi|minh|em)|tui minh)(?: (?:ten )?la)?\s/g],
  [4, /(?<![a-z])(?:chung toi|tui minh|minh|em|chi|anh) (?:la|o ben|ben)\s/g],
  [4, /(?<![a-z])(?:our (?:client|company|partner)|(?:ben|cong ty|cty|team) (?:minh|em|chi|anh|tui)|khach hang (?:cua )?(?:minh|ben em|chung toi)),?\s/g], // "Our client, X, wants..."
  [4, /(?<![a-z])(?:we are|we're|this is|i am from|i'm from|i work (?:at|for)|on behalf of|greetings from|den tu|thuong hieu|nhan hang)\s(?:[a-z]+\s){0,3}?/g],
  [3, /(?<![a-z])(?:join|here at|team at|ve voi|gia nhap|dong hanh cung|gioi thieu ve|about|ve)\s/g],
  [2, /(?<![a-z])(?:tai|at|ben|cua|thuoc|o)\s/g],
  [0.5, /(?<![a-z])(?:with|for|by)\s/g], // chỉ đủ điểm khi ngay sau tên là "is hiring", "đang tuyển"
];
const SAU_LA_TEN = /^[\s,]{0,2}(?:\([^)]{1,40}\)\s?)?(?:hien |dang |can |hien dang |is |are |currently |now |also |muon |vua |tiep tuc |se )*(?:tuyen|tim|can|mo|thieu|muon|hiring|looking|seeking|seeks|recruit\w*|invit\w*|welcom\w*|offer\w*|needs?|wants?|la (?:mot |cong ty|doanh|thuong|don)|(?:a|an|one|the) |chuyen|has )/;
const CHAO = /^(?:hi|hello|dear|chao|xin chao|hey|greetings|good (?:morning|afternoon)|em oi|moi nguoi oi|cac ban oi)[^,.!:]{0,40}[,.!:]\s*/;

/** Tên công ty trong câu văn. @returns {{ten, goc}|null} */
export function tenTrongCau(cau) {
  let tot = null;
  const xet = (diem, ten, c, phapNhan = false) => {
    if (!hopLe(ten, phapNhan)) return;
    if (!tot || diem > tot.diem) tot = { diem, ten, goc: c.goc };
  };
  for (const [i, c] of cau.slice(0, 14).entries()) {
    if (c.tieuDe || c.gap.length > 900 || c.muc === 'quyen_loi' || c.muc === 'yeu_cau' || c.muc === 'uu_tien') continue;
    const g = c.gap;
    const xa = Math.min(i, 6) * 0.25;
    for (const m of g.matchAll(/(?<![a-z])(?:tong )?(?:cong ty|cty|cong ti|tap doan)\s/g)) if (!congTyLamGi(c.chu.slice(m.index, m.index + 60))) xet(5 - xa, tachTen(c.chu, m.index, { phapNhan: true }), c, true);
    for (const [diem, re] of DAN) {
      for (const m of g.matchAll(re)) {
        const b = m.index + m[0].length;
        if (!/[\p{Lu}]/u.test(c.chu[b] ?? '')) continue;
        const ten = tachTen(c.chu, b);
        if (!ten) continue;
        const sau = SAU_LA_TEN.test(g.slice(b + ten.length));
        xet(diem - xa + (sau ? 1 : 0) - (diem === 2 && ten.split(' ').length < 2 ? 1 : 0), ten, c);
      }
    }
    // "Thương hiệu giày X", "chuỗi cà phê X": bỏ qua chữ thường nói loại hình rồi mới tới tên
    for (const m of g.matchAll(/(?<![a-z])(?:thuong hieu|nhan hang|chuoi|he thong|cua hang|xuong|nha may|startup|sieu thi|san|kho|brand|company|doanh nghiep)\s/g)) {
      const doan = c.chu.slice(m.index + m[0].length, m.index + m[0].length + 60);
      const k = /^(?:\p{Ll}+\s){0,4}(?=\p{Lu})/u.exec(doan);
      const b = k ? m.index + m[0].length + k[0].length : -1;
      const ten = k && tachTen(c.chu, b);
      if (ten && SAU_LA_TEN.test(g.slice(b + ten.length))) xet(4 - xa, ten, c);
    }
    // Đơn vị không bắt đầu bằng "công ty": "Hợp tác xã X", "Xí nghiệp X", "Nhà máy X"
    for (const m of g.matchAll(/(?<![a-z])(?:hop tac xa|xi nghiep|nha may|xuong|trung tam|vien|tong kho|cua hang|sieu thi|benh vien|co so)\s/g)) {
      if (!/\p{Lu}/u.test(c.chu[m.index]) || !/\p{Lu}/u.test(c.chu[m.index + m[0].length] ?? '')) continue;
      const than = tachTen(c.chu, m.index + m[0].length);
      const ten = than && c.chu.slice(m.index, m.index + m[0].length) + than;
      if (ten && (m.index < 3 || SAU_LA_TEN.test(g.slice(m.index + ten.length)))) xet(5 - xa, ten, c);
    }
    // Chủ ngữ của "đang tuyển", "is looking for"
    const chao = CHAO.exec(g)?.[0].length ?? 0;
    if (/\p{Lu}/u.test(c.chu[chao] ?? '')) {
      const ten = tachTen(c.chu, chao);
      const sau = ten ? g.slice(chao + ten.length) : '';
      // Tên một chữ dễ lẫn với động từ đầu câu ("Support needs..."), nên đòi chữ tuyển ngay sau
      if (ten && SAU_LA_TEN.test(sau) && (/\s/.test(ten) || /^[\s,]{0,2}(?:[a-z]+ ){0,3}(?:tuyen|tim|hiring|looking|seeking|recruiting)/.test(sau))) xet(4.5 - xa, ten, c);
    }
  }
  return tot && tot.diem >= 1 ? tot : null;
}

// ---------- Vị trí ----------
const TT_VI = /(?<![a-z])(?:thuc tap sinh|tts|thuc tap vien|sinh vien thuc tap|thuc tap|intern)(?![a-z])/g;
const HET_VT_CD = tapHop('tại ở làm cho để có với trong mức lương đi năm đợt khoá khóa tham đang cần sẽ được là nhé nha ạ nhận gấp ngay hoặc biết biết, giúp cùng mà thì hiện full-time part-time fulltime parttime full part và,');
const HET_VT_KD = tapHop('o de voi trong muc di nam dot dang can se duoc la nhe nha nhan gap ngay hoac giup ma thi hien full-time part-time fulltime parttime full part');
const HET_VT_KD2 = { tai: /^(?:chinh|lieu|san|xe|khoan)/, lam: /^(?:$)/, cho: /^(?:$)/, co: /^(?:khi|dien|so)/, tu: /^(?!\d|ngay|thang|thu |dau|nay|quan|bay gio|xa)/, luong: /^$/, khoa: /^hoc/ };
// Chữ dừng nhưng nằm trong từ ghép tên việc: "giao nhận", "hiện trường"
const CAP_VT = /^(?:giao|tiep|xac|don) nhan |^\S* (?:hien truong|co (?:khi|dien|so)|lam san)/;
const DON_VI = /^(?:bo phan|phong|team|khoi|mang|nhom)(?![a-z])/;
const TRAI_EN = tapHop('a an the for our as hiring seeking need needs looking of one two three is are this that talented motivated passionate enthusiastic dynamic new join your paid to in at with offers offering open exciting wanted be become recruiting recruit currently now some several more 01 02 an available we you i role position urgent:');

const KHONG_LA_VT = /^(?:thuc tap(?: sinh)?|tts|intern(?:ship)?) (?:nay|it nhat|toi thieu|toi da|tu|den|trong|khoang|tren|duoi|full|part|\d|co luong|huong luong|khong luong|tot nghiep$|chinh thuc|thuc te|that|bat buoc|moi|cung|vui|dau|sau|truoc|phai|se|duoc)|^(?:\d+[- ]?(?:month|week|thang)s?|(?:full|part)[- ]?time|paid|unpaid|summer|spring|winter|fall|\W)*[- ]*(?:(?:full|part)[- ]?time |paid |unpaid |month )*(?:interns?|internships?|trainees?)$|your (?:name|cv)|\[|\]/;

/** Vị trí thực tập nằm trong câu văn. @returns {{diem, t}|null} */
export function viTriTrongCau(chu) {
  const g = gap(chu);
  const dau = coDauViet(chu);
  let tot = null;
  const xet = (diem, s) => {
    const t = s.replace(/[\s,.;:!?–-]+$/, '').trim();
    if (t.length >= 6 && !KHONG_LA_VT.test(gap(t)) && (!tot || diem > tot.diem)) tot = { diem, t };
  };
  for (const m of g.matchAll(TT_VI)) {
    if (/(?:khong|chua)(?: [a-z]+){0,3} $/.test(g.slice(0, m.index)) || (m[0] === 'thuc tap' && /(?:ky|co hoi|thoi gian|tro cap|luong|dot|chuong trinh|xac nhan|bao cao|hop dong) $/.test(g.slice(0, m.index)))) continue;
    const bat = m.index + m[0].length;
    if (!/^[\s(]/.test(chu[bat] ?? '')) continue;
    const ds = tachChu(chu.slice(bat, bat + 160));
    const lay = [];
    for (const [n, x] of ds.entries()) {
      const t = tran(x.t);
      const low = t.toLowerCase().normalize('NFC');
      const kg = gap(t);
      const sau = gap(ds.slice(n + 1, n + 3).map((y) => y.t).join(' '));
      if (/^[-–|/(]/.test(x.t) && x.t.length < 2) break;
      if (/^\(/.test(x.t)) break;
      if (/^(?:20\d\d|\d{1,2}\/)/.test(x.t)) break;
      if (kg === 'cho' && DON_VI.test(sau)) {
        lay.push(x);
        continue;
      }
      if (dau ? (HET_VT_CD.has(low) && !CAP_VT.test(`${gap(lay.at(-1)?.t ?? '')} ${kg} ${sau}`)) || (low === 'tháng' && /\d/.test(sau)) || (low === 'từ' && /^(?:\d|ngay|thang|thu |dau|nay|bay gio|xa|$)/.test(sau)) || (low === 'và' && /^(?:hoc|lam|duoc|co|tham|biet)/.test(sau)) : (HET_VT_KD.has(kg) && !CAP_VT.test(`${gap(lay.at(-1)?.t ?? '')} ${kg} ${sau}`)) || (Object.hasOwn(HET_VT_KD2, kg) && !HET_VT_KD2[kg].test(sau)) || (kg === 'thang' && /\d/.test(sau))) break;
      if (!dau && /^(?:to|for|in|at|with|who|and|as|on|from|is|are|will|role|position|join|based)$/.test(low)) break;
      lay.push(x);
      if (/[,.;:!?)|]$/.test(x.t) || lay.length >= 10) break;
    }
    if (lay.length) xet((m[0] === 'thuc tap' ? 2 : 3) + (lay.length > 1 ? 0.5 : 0) - m.index / 2000, chu.slice(m.index, bat + lay.at(-1).i + lay.at(-1).t.length));
  }
  for (const m of g.matchAll(/(?<![a-z])(?:interns?|internships?|trainees?)(?![a-z])/g)) {
    const truoc = tachChu(chu.slice(Math.max(0, m.index - 90), m.index));
    const lech = Math.max(0, m.index - 90);
    let bat = m.index;
    let so = 0;
    for (let n = truoc.length - 1; n >= 0 && so < 6; n--) {
      const x = truoc[n];
      const low = tran(x.t).toLowerCase();
      if (!low && !/^[&/–-]$/.test(x.t)) break;
      if (TRAI_EN.has(low) || /^\d+$/.test(low) || /[.,;:!?)]$/.test(x.t) || coDauViet(low)) break;
      if (lech > 0 && n === 0) break; // có thể là nửa chữ
      bat = lech + x.i;
      so++;
      if (/^["“([]/.test(x.t)) break;
    }
    while (/^(?:and|&|\/|-|–|or)\s/i.test(chu.slice(bat, m.index))) bat += chu.slice(bat).search(/\s/) + 1;
    const den = m.index + m[0].length;
    if (bat < m.index) xet(4 - m.index / 2000, chu.slice(bat, den));
    else {
      const s = /^(?:\s?[-–,(:]\s?|\s(?:in|for|on)\s(?:the |our |a )?)((?:[\p{Lu}&][\p{L}&/]*\s?(?:and\s)?){1,5})/u.exec(chu.slice(den, den + 90));
      if (s && !timVung(s[1]).length) xet(3 - m.index / 2000, chu.slice(m.index, den + s[0].length).replace(/\s(?:and)\s*$/, ''));
    }
  }
  return tot;
}

/** Câu văn (có chủ ngữ, động từ) hay chỉ là một dòng tiêu đề. */
export const laCauVan = (g) => /[.!?]$/.test(g) || g.length > 90 || /(?<![a-z])(?:dang (?:can|tim|tuyen|thieu|mo)|minh|cac ban|chung toi|ben (?:em|chi|tui)|is|are|we|our|you|join|looking|seeking|cho sinh vien|co hoi|lam (?:viec )?(?:tai|o)|nhe|nha|hello|hi|chao|can (?:tuyen|tim)|muon tim|(?<=[a-z] )(?:can|tim) (?:gap |them )?(?:\d{1,2}|mot|ban|thuc tap|tts))(?![a-z])/.test(g);
