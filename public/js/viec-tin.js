// Những hộp thoại dùng ở cả Duyệt lẫn Đăng: hạn nộp, soạn thư, ghi đã gửi, hỏi lại, lịch.
import { h, thay } from './dom.js';
import { lay, gui, sua, kho } from './goi.js';
import { hien, thu } from './ngay.js';
import { hop, nut, chuNut, o, oDai, oNgay, nhap, bao, ban, chep, taiTep, baoLoi } from './khung.js';
import { choTrong, taoMailto, taoGmail } from './chu.js';

const dataList = (id, cac) => h('datalist', { id }, [...new Set(cac.filter(Boolean))].map((v) => h('option', { value: v })));

/* ---------- Hạn nộp ---------- */
export function hopHan(tin, xong) {
  const goc = tin.phieu?.goc?.han_nop || (!tin.han_nop && tin.phieu?.han_nop?.chu);
  const ngay = oNgay({ gia: tin.han_nop, huong: 'toi', nhan: 'Hạn nộp' });
  const luu = async (han, dong) => {
    await sua(`/api/tin/${tin.id}`, { han_nop: han, han_xac_nhan: true });
    dong();
    bao(han ? `Hạn nộp là ${hien(han)}` : 'Đã ghi là tin này không có hạn');
    xong?.();
  };
  hop('Hạn nộp', [
    goc ? h('p', {}, 'Trong tin có câu: ', h('mark', {}, goc)) : h('p', { class: 'nhat' }, 'Tin không ghi hạn. Nếu bạn biết hạn từ chỗ khác thì ghi vào đây.'),
    oDai('Hạn nộp', ngay.el),
  ], {
    chan: (dong) => [
      nut('Lưu hạn này', (e) => {
        if (!ngay.hopLe() || !ngay.lay()) return ngay.chu.focus();
        ban(e.currentTarget, 'Đang lưu…', () => luu(ngay.lay(), dong));
      }, { kieu: 'chinh' }),
      nut('Tin không có hạn', (e) => ban(e.currentTarget, null, () => luu(null, dong))),
    ],
  });
}

/* ---------- Lịch ---------- */
async function lichTep(loai, id, tin, xong) {
  try {
    await taiTep(`/api/lich/${loai}/${id}`, 'nhac.ics');
    bao('Đã tải tệp lịch. Mở tệp đó, hoặc gửi sang iPhone rồi chạm vào để thêm.');
  } catch (e) {
    if (e.ma !== 'han_chua_xac_nhan' || !tin) throw e;
    bao('Hạn này do máy đọc, xác nhận trước đã.');
    hopHan(tin, () => {
      xong?.();
      lichTep(loai, id, tin, xong).catch(baoLoi);
    });
  }
}
async function lichGoogle(loai, id) {
  // Mở tab ngay lúc bấm, nếu chờ API xong mới mở thì trình duyệt chặn.
  const w = open('about:blank', '_blank');
  try {
    const { link } = await lay(`/api/lich-google/${loai}/${id}`);
    const u = new URL(link);
    if (u.origin !== 'https://calendar.google.com') throw new Error('Link lịch không đúng.');
    if (!w) throw new Error('Trình duyệt chặn mở tab mới. Cho phép bật tab ở thanh địa chỉ rồi bấm lại.');
    w.opener = null;
    w.location.replace(u.href);
  } catch (e) {
    w?.close();
    throw e;
  }
}
export const mucLich = (loai, id, tin = null, xong = null) => [
  ['lich', 'Tải tệp lịch (iPhone, Outlook)', () => lichTep(loai, id, tin, xong).catch(baoLoi)],
  ['mo', 'Mở Google Calendar', () => lichGoogle(loai, id).catch(baoLoi)],
];

/* ---------- Ghi đã gửi ---------- */
export async function hopDaGui(tin, xong) {
  const cu = await lay('/api/dang').then((r) => r.don ?? []).catch(() => []);
  const f = {
    cong_ty: nhap({ value: '', maxlength: 200 }),
    vi_tri: nhap({ value: '', maxlength: 200 }),
    kenh: nhap({ value: tin?.phieu?.cach_nop?.email ? 'Email' : tin ? tin.nguon_ten : '', list: 'ds-kenh', maxlength: 80 }),
    ban_cv: nhap({ value: cu.find((d) => d.ban_cv)?.ban_cv ?? '', list: 'ds-cv', maxlength: 120, placeholder: 'ví dụ: CV Kho v2' }),
    ghi_chu: nhap({ rows: 2, maxlength: 4000 }),
  };
  const ngay = oNgay({ gia: kho.hom_nay, huong: 'lui', toiDa: kho.hom_nay, nhan: 'Ngày gửi' });
  hop(tin ? 'Ghi là đã gửi' : 'Ghi một nơi đã gửi', [
    tin?.cong_ty ? h('p', {}, h('strong', {}, tin.cong_ty), h('br'), tin.tieu_de)
      : tin ? [h('p', {}, h('strong', {}, tin.tieu_de)), o('Công ty', f.cong_ty, 'App không thấy tên công ty trong tin. Ghi vào để sau này dễ nhận ra.')] : h('div', { class: 'luoi hai' }, o('Công ty', f.cong_ty), o('Vị trí', f.vi_tri)),
    h('div', { class: 'luoi hai' }, oDai('Ngày gửi', ngay.el), o('Gửi qua', f.kenh), o('Bản CV đã gửi', f.ban_cv, 'Ghi để sau này biết bản nào được trả lời nhiều hơn')),
    o('Ghi chú', f.ghi_chu),
    dataList('ds-kenh', ['Email', 'Trang công ty', 'Người quen', ...cu.map((d) => d.kenh)]),
    dataList('ds-cv', cu.map((d) => d.ban_cv)),
  ], {
    chan: (dong) => nut('Lưu', (e) => {
      if (!ngay.hopLe()) return ngay.chu.focus();
      if (!tin && !f.cong_ty.value.trim()) return f.cong_ty.focus();
      ban(e.currentTarget, 'Đang lưu…', async () => {
        const than = { gui_ngay: ngay.lay() ?? kho.hom_nay, kenh: f.kenh.value, ban_cv: f.ban_cv.value, ghi_chu: f.ghi_chu.value };
        const r = await gui('/api/don', tin ? { ...than, tin_id: tin.id, ...(f.cong_ty.value.trim() ? { cong_ty: f.cong_ty.value } : {}) } : { ...than, cong_ty: f.cong_ty.value, vi_tri: f.vi_tri.value });
        dong();
        const d = r.don ?? r;
        bao([d.hoi_lai_ngay ? `Đã ghi. Tới ${thu(d.hoi_lai_ngay).toLowerCase()} ${hien(d.hoi_lai_ngay)} app sẽ nhắc hỏi lại.` : 'Đã ghi.', r.canh_bao && ` ${r.canh_bao}`].filter(Boolean).join(''), {
          lau: 12000,
          nut: d.hoi_lai_ngay ? [['Đưa vào lịch', () => lichTep('hoi-lai', d.id).catch(baoLoi)]] : [],
        });
        xong?.(d);
      });
    }, { kieu: 'chinh' }),
  });
}

/* ---------- Soạn thư ---------- */
const NHO = 'radar-dien-san';
const docNho = () => {
  try {
    return JSON.parse(localStorage.getItem(NHO)) ?? {};
  } catch {
    return {};
  }
};
const ghiNho = (k, v) => {
  try {
    localStorage.setItem(NHO, JSON.stringify({ ...docNho(), [k]: v }));
  } catch {
    // Không nhớ được cũng không sao, lần sau gõ lại.
  }
};
const khoaCho = (s) => s.slice(1, -1).trim().toLowerCase().normalize('NFC');

export async function hopThu(tin, xong) {
  const than = h('div', { class: 'luoi' }, h('p', { class: 'nhat', role: 'status' }, 'Đang ghép thư từ những việc bạn đã làm…'));
  const chan = h('div', { class: 'cum rong-het' });
  const { dong } = hop('Soạn thư', than, { rong: true, chan });
  const coAi = kho.cai_dat.ai_doc_cv && kho.cai_dat.ai_doc_tin !== 'luat';

  async function soan(bang) {
    const t = await gui(`/api/duyet/${tin.id}/thu`, bang ? { bang } : {});
    const nho = docNho();
    const dienSan = (s) => choTrong(s).reduceRight((r, c) => {
      const v = nho[khoaCho(c.chu)];
      return v ? r.slice(0, c.a) + v + r.slice(c.b) : r;
    }, String(s ?? ''));
    const f = { den: nhap({ value: t.den ?? '', inputmode: 'email' }), tieu_de: nhap({ value: dienSan(t.tieu_de) }), noi_dung: nhap({ rows: 14, value: dienSan(t.noi_dung) }) };
    f.noi_dung.classList.add('thu-than');
    const oTrong = h('div', { class: 'cho-trong' });
    const lay3 = () => ({ den: f.den.value.trim(), tieu_de: f.tieu_de.value.trim(), noi_dung: f.noi_dung.value });

    // goc: chữ còn nguyên chỗ [trong ngoặc]. dien: thứ bạn gõ vào từng chỗ. Thư luôn là goc ghép với dien,
    // nên gõ tới đâu thư đổi tới đó mà các ô vẫn đứng yên, sửa lại hay xoá đi cũng được.
    const goc = new Map([[f.tieu_de, f.tieu_de.value], [f.noi_dung, f.noi_dung.value]]);
    const dien = new Map();
    const demTrong = h('strong', {});
    const conLai = () => new Set([f.tieu_de, f.noi_dung].flatMap((el) => choTrong(el.value).map((c) => c.chu))).size;
    const ghiDem = () => {
      const n = conLai();
      demTrong.textContent = n ? `Còn ${n} chỗ cần bạn điền` : 'Đã điền đủ';
    };
    function ghep() {
      for (const [el, g] of goc) el.value = choTrong(g).reduceRight((r, c) => r.slice(0, c.a) + (dien.get(c.chu) || c.chu) + r.slice(c.b), g);
      ghiDem();
    }
    function veTrong() {
      const cac = [...new Set([...goc.values()].flatMap((g) => choTrong(g).map((c) => c.chu)))];
      thay(oTrong, cac.length > 0 && [
        h('p', { role: 'status' }, demTrong),
        h('div', { class: 'luoi hai' }, cac.map((c) => {
          const i = nhap({ 'data-cho': c });
          i.addEventListener('input', () => {
            dien.set(c, i.value.trim());
            ghep();
          });
          i.addEventListener('change', () => i.value.trim() && khoaCho(c).length <= 30 && ghiNho(khoaCho(c), i.value.trim()));
          i.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            const o1 = [...oTrong.querySelectorAll('input')];
            (o1[o1.indexOf(i) + 1] ?? f.noi_dung).focus();
          });
          return h('label', { class: `o ${c.length > 32 ? 'ca-hang' : ''}` }, h('span', {}, c.slice(1, -1)), i);
        })),
        h('p', { class: 'nho' }, 'Điền một lần, app nhớ trên trình duyệt này cho thư sau.'),
      ]);
      ghiDem();
    }
    // Sửa thẳng trong thư: chữ đang có thành gốc mới, chỗ nào còn ngoặc thì còn ô.
    for (const el of goc.keys()) el.addEventListener('input', () => {
      for (const x of goc.keys()) goc.set(x, x.value);
      dien.clear();
      veTrong();
    });

    thay(than,
      h('div', { class: 'luoi hai' }, o('Gửi tới', f.den, !t.den && 'Tin không ghi email. Có thể phải nộp qua trang của họ.'), o('Tiêu đề', f.tieu_de)),
      oTrong,
      o('Thư', f.noi_dung),
      t.nhac?.length > 0 && h('ul', { class: 'nhac' }, t.nhac.map((x) => h('li', {}, x))));
    veTrong();

    const conTrong = () => {
      if (!conLai()) return false;
      [...oTrong.querySelectorAll('input')].find((i) => !i.value.trim())?.focus();
      bao('Thư còn chỗ trong ngoặc vuông chưa điền.');
      return true;
    };
    thay(chan,
      nut('Mở ứng dụng thư', async () => {
        if (conTrong()) return;
        const { link, co_than } = taoMailto(lay3());
        if (!co_than && !(await chep(f.noi_dung.value, null))) return;
        location.href = link;
        bao(co_than ? 'Đã mở thư. Nhớ đính kèm CV.' : 'Đã mở thư và chép sẵn nội dung. Bấm vào thân thư, nhấn Ctrl+V, rồi đính kèm CV.', { lau: 15000 });
      }, { kieu: 'chinh', bieu: 'thu' }),
      nut('Mở Gmail', () => {
        if (conTrong()) return;
        open(taoGmail(lay3()), '_blank', 'noopener,noreferrer');
        bao('Đã mở Gmail. Nhớ đính kèm CV.', { lau: 12000 });
      }, { bieu: 'mo' }),
      nut('Chép thư', () => chep(f.noi_dung.value, conLai() ? `Đã chép, nhưng còn ${conLai()} chỗ trong ngoặc vuông chưa điền. Điền rồi hãy gửi.` : 'Đã chép thư'), { bieu: 'chep' }),
      coAi && nut('Viết lại bằng AI', (e) => ban(e.currentTarget, 'Đang viết…', () => soan(kho.cai_dat.ai_doc_tin))),
      h('span', { class: 'day' }),
      nut('Đã gửi rồi', () => {
        dong();
        hopDaGui(tin, xong);
      }));
  }
  try {
    await soan();
  } catch (e) {
    thay(than, h('p', { role: 'alert' }, e.message), h('div', {}, chuNut('Thử lại', () => { dong(); hopThu(tin, xong); })));
  }
}

/* ---------- Hỏi lại ---------- */
export function hopHoiLai(d, xong) {
  const chu = nhap({
    rows: 9,
    value: `Kính gửi bộ phận tuyển dụng ${d.cong_ty},\n\nNgày ${hien(d.gui_ngay)} em có gửi hồ sơ${d.vi_tri ? ` cho vị trí ${d.vi_tri}` : ''}. Em xin phép hỏi hồ sơ của em đã tới bên mình chưa, và nếu cần bổ sung gì thì em gửi ngay ạ.\n\nEm cảm ơn anh chị.`,
  });
  hop('Hỏi lại', [
    h('p', {}, h('strong', {}, d.cong_ty), d.vi_tri && `, ${d.vi_tri}`, h('br'), h('span', { class: 'nhat' }, `Gửi ${hien(d.gui_ngay)}${d.kenh ? ` qua ${d.kenh}` : ''}`)),
    o('Câu hỏi soạn sẵn', chu, 'Trả lời ngay trong thư cũ thì họ dễ tìm lại hồ sơ của bạn.'),
  ], {
    chan: (dong) => [
      nut('Chép', () => chep(chu.value, 'Đã chép, dán vào thư cũ'), { kieu: 'chinh', bieu: 'chep' }),
      nut('Đã hỏi lại', (e) => ban(e.currentTarget, 'Đang lưu…', async () => {
        await gui(`/api/don/${d.id}/su-kien`, { loai: 'hoi_lai', ngay: kho.hom_nay, ghi_chu: '' });
        dong();
        bao('Đã ghi là hỏi lại hôm nay.');
        xong?.();
      })),
    ],
  });
}
