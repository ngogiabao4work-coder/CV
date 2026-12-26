import { h, thay } from '../dom.js';
import { lay, gui, dat, kho, datCaiDat, khoiDong } from '../goi.js';
import { nut, chuNut, bao, ban, baoLoi, tai, hoi, nhap, taiTep, hoiGom } from '../khung.js';
import { bangPhim } from '../phim.js';

export function mo({ vo, signal }) {
  let ai = null;
  const oAi = h('section', { class: 'cd' });
  const oGom = h('section', { class: 'cd' });
  const oDang = h('section', { class: 'cd' });
  const oLuu = h('section', { class: 'cd' });
  thay(vo, h('div', { class: 'trang hep' }, h('div', { class: 'dau-trang' }, h('div', {}, h('h1', {}, 'Cài đặt'))), oAi, oGom, oDang, oLuu,
    h('section', { class: 'cd' }, h('h2', {}, 'Phím tắt'), bangPhim()),
    h('p', { class: 'nho' }, `Radar Thực Tập ${kho.phien_ban}. App chạy trên máy này, địa chỉ ${location.host}.`)));

  const luu = async (doi, sau) => {
    try {
      await datCaiDat(doi);
      bao('Đã lưu', { lau: 1800 });
    } catch (e) {
      baoLoi(e);
    }
    sau();
  };
  const muc = (ten, ...than) => h('div', { class: 'cd-muc' }, h('h3', {}, ten), h('div', { class: 'cd-than' }, than));

  /* ---------- AI ---------- */
  async function taiAi() {
    thay(oAi, h('h2', {}, 'Đọc tin bằng AI'), tai(3));
    try {
      ai = await lay('/api/ai', signal);
    } catch (e) {
      if (e.name === 'AbortError') return;
      ai = { loi: e.message };
    }
    veAi();
  }
  const kqThu = {};
  function veAi() {
    const cd = kho.cai_dat;
    const thu = (bang) => async (e) => {
      const r = await ban(e.currentTarget, 'Đang thử…', () => gui('/api/ai/thu', { bang }));
      if (r) { kqThu[bang] = r; veAi(); }
    };
    const kq = (bang) => kqThu[bang] && h('p', { role: 'status', class: kqThu[bang].ok ? '' : 'do' }, kqThu[bang].thong_bao);
    const chon = (gia, ten, ...mo1) => h('div', { class: `ai-chon ${cd.ai_doc_tin === gia ? 'dang' : ''}` }, h('label', { class: 'tick' }, h('input', { type: 'radio', name: 'ai', checked: cd.ai_doc_tin === gia, onchange: () => luu({ ai_doc_tin: gia }, veAi) }), h('strong', {}, ten)), h('div', { class: 'ai-mo' }, mo1));
    const khoa = nhap({ type: 'password', placeholder: kho.bi_mat.gemini_khoa ? 'Đã có khoá. Dán khoá mới để thay' : 'Dán khoá vào đây', 'aria-label': 'Khoá Gemini' });
    const luuKhoa = (gia) => async (e) => ban(e.currentTarget, null, async () => {
      const r = await dat('/api/bi-mat', { ten: 'gemini_khoa', gia_tri: gia() });
      kho.bi_mat = r.bi_mat;
      delete kqThu.gemini;
      khoa.value = '';
      bao(r.bi_mat.gemini_khoa ? 'Đã lưu khoá trên máy này.' : 'Đã xoá khoá.');
      veAi();
    });
    thay(oAi, h('h2', {}, 'Đọc tin bằng AI'),
      h('p', { class: 'cd-dan' }, 'AI giúp tách yêu cầu trong tin viết lộn xộn. Không bật thì app vẫn chạy bằng luật trên máy.'),
      ai?.loi && h('p', { class: 'do' }, ai.loi),
      h('div', { role: 'radiogroup', 'aria-label': 'Đọc tin bằng gì' },
        chon('luat', 'Không dùng AI', h('p', {}, 'Không gửi gì ra ngoài. Tin viết rõ ràng thì đọc tốt, tin viết liền một đoạn thì dễ sót. Dán ảnh chụp thì app hỏi bạn trước khi nhờ AI đọc.')),
        chon('claude', 'Claude Code trên máy này', h('p', {}, 'Dùng gói Claude bạn đang có, không cần khoá. Ăn chung hạn mức với lúc bạn viết code. Gửi đi: chữ của tin tuyển, ảnh tin bạn dán.'),
          h('p', {}, ai?.claude?.co ? `Đã thấy Claude Code${ai.claude.phien_ban ? ` ${ai.claude.phien_ban}` : ''}.` : h('span', { class: 'do' }, ai?.claude?.loi ?? 'Chưa thấy Claude Code trên máy.')), kq('claude'), h('div', { class: 'cum' }, nut('Thử', thu('claude')))),
        chon('gemini', 'Gemini của Google', h('p', {}, 'Cần khoá API lấy ở ', h('a', { href: 'https://aistudio.google.com/apikey' }, 'Google AI Studio'), '. Gửi đi: chữ của tin tuyển, ảnh tin bạn dán. Gói miễn phí thì Google có thể dùng những thứ đó để cải thiện dịch vụ của họ.'),
          h('div', { class: 'cum khoa' }, khoa, nut('Lưu khoá', (e) => (khoa.value.trim() ? luuKhoa(() => khoa.value)(e) : khoa.focus())), kho.bi_mat.gemini_khoa && chuNut('Xoá khoá', luuKhoa(() => ''))),
          kq('gemini'), h('div', { class: 'cum' }, nut('Thử', thu('gemini'), { disabled: !kho.bi_mat.gemini_khoa })))),
      muc('Mỗi ngày gọi AI tối đa', soO('ai_toi_da_ngay', 'Mỗi ngày gọi AI tối đa', 'lần', 0, 500, veAi), ai?.con_lai_hom_nay !== undefined && h('p', { class: 'nhat' }, `Hôm nay còn ${ai.con_lai_hom_nay} lần.`)),
      muc('Cho AI đọc kỹ năng trong CV',
        h('label', { class: 'tick' }, h('input', { type: 'checkbox', role: 'switch', checked: cd.ai_doc_cv, onchange: async (e) => {
          const bat = e.target.checked;
          if (bat && !(await hoi('Cho AI đọc kỹ năng trong CV?', 'Từ lúc này, khi bạn bấm “So kỹ với CV bằng AI” hoặc “Viết lại bằng AI”, app gửi kỹ năng và mô tả việc đã làm cho AI bạn chọn ở trên. App bỏ tên, số điện thoại, email, link và địa chỉ trước khi gửi, nhưng máy lọc có thể sót nếu bạn viết những thứ đó lẫn trong mô tả.', 'Cho phép'))) return veAi();
          luu({ ai_doc_cv: bat }, veAi);
        } }), h('span', {}, cd.ai_doc_cv ? 'Đang bật' : 'Đang tắt')),
        h('p', {}, 'Bật thì so tin với CV kỹ hơn và viết thư tự nhiên hơn. Thứ được gửi: kỹ năng, mô tả và con số của việc đã làm. Không gửi: tên, số điện thoại, email, link, địa chỉ, và nơi bạn đã nộp. Tắt thì mọi thứ so ngay trên máy.')));
  }

  function soO(khoa, ten, donVi, tu, den, sau) {
    const i = nhap({ value: kho.cai_dat[khoa], inputmode: 'numeric', class: 'nhap ngan', 'aria-label': `${ten} (${donVi})` });
    i.addEventListener('change', () => {
      const n = Number(i.value.trim());
      if (!Number.isInteger(n) || n < tu || n > den) {
        i.setAttribute('aria-invalid', 'true');
        return bao(`Nhập số từ ${tu} tới ${den}.`);
      }
      luu({ [khoa]: n }, sau);
    });
    return h('span', { class: 'cum' }, i, donVi);
  }

  /* ---------- Gom và Đăng ---------- */
  function veGom() {
    thay(oGom, h('h2', {}, 'Gom'), muc('Tự gom', h('label', { class: 'tick' }, h('input', { type: 'checkbox', role: 'switch', checked: kho.cai_dat.tu_gom, onchange: (e) => luu({ tu_gom: e.target.checked }, () => { veGom(); hoiGom(); }) }), h('span', {}, kho.cai_dat.tu_gom ? 'Đang bật' : 'Đang tắt')),
      h('p', {}, 'Bật thì app tự gom theo nhịp của từng nguồn, chỉ khi cửa sổ Radar đang mở. Nhịp chỉnh ở phần Gom, mục Sửa của mỗi nguồn. Nguồn nào chặn thì app dừng nguồn đó và báo, không cố vượt.')));
  }
  function veDang() {
    thay(oDang, h('h2', {}, 'Theo dõi hồ sơ'),
      muc('Giữ ít nhất', soO('muc_an_toan', 'Giữ ít nhất', 'nơi đang chờ trả lời', 1, 30, veDang), h('p', {}, 'Ít hơn số này thì app nhắc gửi thêm.')),
      muc('Nhắc hỏi lại sau', soO('hoi_lai_sau', 'Nhắc hỏi lại sau', 'ngày', 1, 60, veDang)),
      muc('Coi là im lặng sau', soO('im_lang_sau', 'Coi là im lặng sau', 'ngày', 7, 120, veDang)));
  }

  /* ---------- Sao lưu ---------- */
  function veLuu() {
    const tep = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => { const t = tep.files[0]; tep.value = ''; if (t) napLai(t); } });
    async function napLai(t) {
      let goi;
      try {
        if (t.size > 300 * 1024 * 1024) throw new Error('to');
        goi = JSON.parse(await t.text());
      } catch (e) {
        return bao(e.message === 'to' ? 'Tệp quá lớn, app nhận tối đa 300 MB.' : 'Tệp này không đọc được. Chọn đúng tệp .json do Radar tải ra.', { loi: true });
      }
      if (!(await hoi('Nạp lại từ tệp này?', `Mọi thứ đang có trong app được thay bằng dữ liệu trong “${t.name}”. App chụp lại bản hiện tại trước, để trong thư mục data/sao-luu.`, 'Nạp lại'))) return;
      try {
        const r = await gui('/api/nap-lai', goi);
        await khoiDong();
        bao(`Đã nạp lại. Bản trước đó nằm ở data/sao-luu/${r.ban_cu}`, { lau: 12000 });
        veGom(); veDang(); veAi();
      } catch (e) {
        baoLoi(e);
      }
    }
    thay(oLuu, h('h2', {}, 'Sao lưu'), h('p', { class: 'cd-dan' }, 'App tự chụp dữ liệu mỗi ngày vào thư mục data/sao-luu, giữ 7 bản. Tải thêm một tệp để cất chỗ khác, phòng khi hỏng máy. Tệp có cả kho việc và nơi đã nộp, nên đừng gửi cho người khác. Khoá Gemini không nằm trong tệp.'),
      h('div', { class: 'cum' }, nut('Tải tệp sao lưu', (e) => ban(e.currentTarget, 'Đang gói…', () => taiTep('/api/sao-luu', 'radar-thuc-tap.json'))), nut('Nạp lại từ tệp', () => tep.click()), tep));
  }
  taiAi();
  veGom();
  veDang();
  veLuu();
  return {};
}
