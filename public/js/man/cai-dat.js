import { h, thay } from '../dom.js';
import { lay, gui, dat, kho, datCaiDat, khoiDong } from '../goi.js';
import { nut, chuNut, nhanTron, bao, ban, baoLoi, tai, hoi, nhap, taiTep, hoiGom } from '../khung.js';
import { bangPhim } from '../phim.js';

export function mo({ vo, signal }) {
  let ai = null;
  const the = () => h('section', { class: 'tam' });
  const oAi = the();
  const oCv = the();
  const oGom = the();
  const oDang = the();
  const oLuu = the();
  thay(vo, h('div', { class: 'trang hep' },
    h('div', { class: 'dau-trang' }, h('div', {}, h('h1', {}, 'Cài đặt'), h('p', { class: 'nhat' }, 'Đổi gì thì app lưu ngay, không cần bấm lưu.'))),
    h('div', { class: 'cd' }, oAi, oCv, oGom, oDang, oLuu,
      h('section', { class: 'tam' }, h('h2', {}, 'Phím tắt'), h('p', { class: 'nhat' }, 'Dành cho lúc dùng máy tính có bàn phím. Không nhớ cũng không sao, việc nào cũng có nút bấm.'), h('details', {}, h('summary', {}, 'Xem các phím tắt'), bangPhim()))),
    h('p', { class: 'nho cd-cuoi' }, `Radar Thực Tập ${kho.phien_ban}. App chạy trên máy này, địa chỉ ${location.host}.`)));

  /** Lưu rồi vẽ lại thẻ; ô đang bấm được trả lại tiêu điểm vì phần tử cũ đã bị thay. */
  const luu = async (doi, sau) => {
    try {
      await datCaiDat(doi);
      bao('Đã lưu', { lau: 1800 });
    } catch (e) {
      baoLoi(e);
    }
    const o = document.activeElement?.dataset.o;
    sau?.();
    if (o) vo.querySelector(`[data-o="${o}"]`)?.focus();
  };
  const muc = (ten, phu, dieuKhien) => h('div', { class: 'cd-muc' }, h('div', {}, h('h3', {}, ten), phu && h('p', { class: 'nho' }, phu)), dieuKhien);
  /** Công tắc bật tắt, kèm chữ nói đang bật hay tắt. */
  const congTac = (khoa, ten, khiDoi) => h('label', { class: 'cd-tac' },
    h('span', {}, kho.cai_dat[khoa] ? 'Đang bật' : 'Đang tắt'),
    h('input', { type: 'checkbox', role: 'switch', 'data-o': khoa, 'aria-label': ten, checked: kho.cai_dat[khoa], onchange: (e) => khiDoi(e.target.checked) }));
  function soO(khoa, ten, donVi, tu, den, sau) {
    const i = nhap({ value: kho.cai_dat[khoa], inputmode: 'numeric', class: 'nhap ngan', 'data-o': khoa, 'aria-label': `${ten} (${donVi})` });
    i.addEventListener('change', () => {
      const n = Number(i.value.trim());
      const sai = !i.value.trim() || !Number.isInteger(n) || n < tu || n > den;
      i.setAttribute('aria-invalid', String(sai));
      if (sai) return bao(`Nhập số từ ${tu} tới ${den}.`);
      luu({ [khoa]: n }, sau);
    });
    return h('span', { class: 'cd-so' }, i, donVi);
  }

  /* ---------- AI đọc tin ---------- */
  async function hoiAi() {
    try {
      ai = await lay('/api/ai', signal);
    } catch (e) {
      if (e.name === 'AbortError') return;
      ai = { loi: e.message };
    }
    veAi();
  }
  const kqThu = {};
  const moRa = new Set([kho.cai_dat.ai_doc_tin]);
  function veAi() {
    const cd = kho.cai_dat;
    const thu = (bang) => async (e) => {
      const r = await ban(e.currentTarget, 'Đang thử…', () => gui('/api/ai/thu', { bang }));
      if (r) { kqThu[bang] = r; veAi(); }
    };
    const kq = (bang) => kqThu[bang] && h('p', { role: 'status', class: kqThu[bang].ok ? 'cd-duoc' : 'do' }, kqThu[bang].thong_bao);
    const chon = (gia, ten, mo1, guiDi, caiThem) => h('div', { class: `ai-chon ${cd.ai_doc_tin === gia ? 'dang' : ''}` },
      h('label', { class: 'tick' }, h('input', { type: 'radio', name: 'ai', 'data-o': `ai-${gia}`, checked: cd.ai_doc_tin === gia, onchange: () => { moRa.add(gia); luu({ ai_doc_tin: gia }, veAi); } }), h('span', {}, h('strong', {}, ten), h('span', { class: 'khoi' }, mo1))),
      h('div', { class: 'ai-mo' },
        h('p', { class: 'gui-di' }, nhanTron(gia === 'luat' ? 'Không gửi gì ra ngoài' : 'Có gửi ra ngoài', gia === 'luat' ? 'tot' : 'chu-y'), h('span', { class: 'nho' }, guiDi)),
        caiThem && h('details', { open: moRa.has(gia), ontoggle: (e) => (e.target.open ? moRa.add(gia) : moRa.delete(gia)) }, h('summary', {}, caiThem[0]), h('div', { class: 'ai-cai' }, caiThem.slice(1)))));
    const khoa = nhap({ type: 'password', placeholder: kho.bi_mat.gemini_khoa ? 'Đã có khoá. Dán khoá mới để thay' : 'Dán khoá vào đây', 'aria-label': 'Khoá Gemini' });
    const luuKhoa = (gia) => async (e) => ban(e.currentTarget, null, async () => {
      const r = await dat('/api/bi-mat', { ten: 'gemini_khoa', gia_tri: gia() });
      kho.bi_mat = r.bi_mat;
      delete kqThu.gemini;
      khoa.value = '';
      bao(r.bi_mat.gemini_khoa ? 'Đã lưu khoá trên máy này.' : 'Đã xoá khoá.');
      veAi();
    });
    thay(oAi, h('h2', {}, 'Nhờ AI đọc tin'),
      h('p', { class: 'cd-dan' }, 'AI giúp tách yêu cầu trong những tin viết lộn xộn. Không dùng AI thì app vẫn chạy bình thường, tự đọc ngay trên máy bạn.'),
      ai?.loi && h('p', { class: 'do' }, ai.loi),
      h('div', { class: 'ai-ds', role: 'radiogroup', 'aria-label': 'Đọc tin bằng gì' },
        chon('luat', 'Không dùng AI', 'Tin viết rõ ràng thì đọc tốt, tin viết liền một đoạn thì dễ sót.', 'Khi bạn dán ảnh chụp, app hỏi bạn trước rồi mới nhờ AI đọc.'),
        chon('claude', 'Claude Code trên máy này', 'Dùng gói Claude bạn đang có, không cần khoá. Tính chung hạn mức với lúc bạn dùng Claude Code.', 'Chữ của tin tuyển, ảnh tin bạn dán.', ['Kiểm tra Claude Code',
          h('p', {}, !ai ? 'Đang xem máy có Claude Code không…' : ai.claude?.co ? `Đã thấy Claude Code${ai.claude.phien_ban ? ` ${ai.claude.phien_ban}` : ''} trên máy.` : h('span', { class: 'do' }, ai.claude?.loi ?? 'Chưa thấy Claude Code trên máy.')), h('div', { class: 'cum' }, nut('Thử', thu('claude'), { 'aria-label': 'Thử Claude Code' }), kq('claude'))]),
        chon('gemini', 'Gemini của Google', 'Cần một mã khoá riêng của bạn, gọi là khoá API.', 'Chữ của tin tuyển, ảnh tin bạn dán. Gói miễn phí thì Google có thể dùng những thứ đó để cải thiện dịch vụ của họ.', [kho.bi_mat.gemini_khoa ? 'Khoá Gemini, đã có' : 'Khoá Gemini, chưa có',
          h('p', {}, 'Lấy khoá ở ', h('a', { href: 'https://aistudio.google.com/apikey' }, 'Google AI Studio'), ', rồi dán vào đây.'),
          h('div', { class: 'cum khoa' }, khoa, nut('Lưu khoá', (e) => (khoa.value.trim() ? luuKhoa(() => khoa.value)(e) : khoa.focus()))),
          h('div', { class: 'cum' }, nut('Thử', thu('gemini'), { disabled: !kho.bi_mat.gemini_khoa, 'aria-label': 'Thử Gemini' }), kho.bi_mat.gemini_khoa && chuNut('Xoá khoá', luuKhoa(() => '')), kq('gemini'))])),
      muc('Mỗi ngày hỏi AI tối đa', ['Để không tốn quá hạn mức của bạn.', ai?.con_lai_hom_nay !== undefined && ` Hôm nay còn ${ai.con_lai_hom_nay} lần.`], soO('ai_toi_da_ngay', 'Mỗi ngày hỏi AI tối đa', 'lần', 0, 500, hoiAi)));
  }

  /* ---------- CV và AI ---------- */
  function veCv() {
    const TEN = 'Cho AI đọc kỹ năng trong CV';
    thay(oCv, h('h2', {}, 'CV của bạn và AI'),
      muc(TEN, 'Bật thì so tin với CV kỹ hơn và viết thư tự nhiên hơn. Tắt thì mọi thứ so ngay trên máy, CV không đi đâu cả.', congTac('ai_doc_cv', TEN, async (bat) => {
        if (bat && !(await hoi('Cho AI đọc kỹ năng trong CV?', 'Từ lúc này, khi bạn bấm “So kỹ với CV bằng AI” hoặc “Viết lại bằng AI”, app gửi kỹ năng và mô tả việc đã làm cho AI bạn chọn ở trên. App bỏ tên, số điện thoại, email, link và địa chỉ trước khi gửi, nhưng máy lọc có thể sót nếu bạn viết những thứ đó lẫn trong mô tả.', 'Cho phép'))) return veCv();
        luu({ ai_doc_cv: bat }, veCv);
      })),
      h('div', { class: 'cv-hai' },
        h('div', {}, h('h3', {}, kho.cai_dat.ai_doc_cv ? 'App gửi khi bạn bấm nhờ AI' : 'Nếu bật, app gửi khi bạn bấm nhờ AI'), h('ul', { class: 'gach-dau' }, ['Kỹ năng', 'Mô tả việc đã làm', 'Con số trong việc đã làm'].map((x) => h('li', {}, x)))),
        h('div', {}, h('h3', {}, 'App không gửi'), h('ul', { class: 'gach-dau' }, ['Tên, số điện thoại, email, link, địa chỉ', 'Những nơi bạn đã nộp'].map((x) => h('li', {}, x))))),
      h('p', { class: 'nho' }, 'App tự lọc tên và cách liên lạc trước khi gửi. Máy lọc vẫn có thể sót nếu bạn viết những thứ đó lẫn trong phần mô tả.'));
  }

  /* ---------- Gom và Đăng ---------- */
  function veGom() {
    thay(oGom, h('h2', {}, 'Tìm tin mới'),
      muc('Tự gom tin', 'Bật thì app tự đi tìm tin theo nhịp của từng trang, chỉ khi cửa sổ Radar đang mở. Nhịp chỉnh ở phần Gom, mục Sửa của mỗi trang.', congTac('tu_gom', 'Tự gom tin', (bat) => luu({ tu_gom: bat }, () => { veGom(); hoiGom(); }))),
      h('p', { class: 'nho' }, 'Trang nào chặn thì app dừng ở trang đó và báo cho bạn, không cố vượt.'));
  }
  function veDang() {
    thay(oDang, h('h2', {}, 'Nhắc việc sau khi nộp'),
      muc('Nên có ít nhất bao nhiêu nơi đang chờ', 'Ít hơn số này thì app nhắc bạn nộp thêm.', soO('muc_an_toan', 'Nên có ít nhất', 'nơi', 1, 30)),
      muc('Nhắc hỏi lại sau', 'Tính từ ngày gửi hồ sơ mà họ chưa trả lời.', soO('hoi_lai_sau', 'Nhắc hỏi lại sau', 'ngày', 1, 60)),
      muc('Coi là im lặng sau', 'Quá số ngày này không ai trả lời thì app chuyển nơi đó sang “Im lặng”.', soO('im_lang_sau', 'Coi là im lặng sau', 'ngày', 7, 120)));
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
        veGom(); veDang(); veCv(); veAi();
      } catch (e) {
        baoLoi(e);
      }
    }
    thay(oLuu, h('h2', {}, 'Sao lưu dữ liệu'),
      h('p', { class: 'cd-dan' }, 'App tự cất một bản mỗi ngày trong thư mục data/sao-luu, giữ 7 bản gần nhất. Bạn nên tải thêm một tệp để cất chỗ khác, phòng khi hỏng máy.'),
      h('div', { class: 'cum' }, nut('Tải tệp sao lưu', (e) => ban(e.currentTarget, 'Đang gói…', () => taiTep('/api/sao-luu', 'radar-thuc-tap.json'))), nut('Nạp lại từ tệp', () => tep.click()), tep),
      h('p', { class: 'nho' }, 'Tệp có cả việc bạn đã làm và nơi đã nộp, nên đừng gửi cho người khác. Khoá Gemini không nằm trong tệp.'));
  }
  thay(oAi, h('h2', {}, 'Nhờ AI đọc tin'), tai(3));
  hoiAi();
  veCv();
  veGom();
  veDang();
  veLuu();
  return {};
}
