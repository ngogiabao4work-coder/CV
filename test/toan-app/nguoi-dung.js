// Một người dùng mới bấm qua cả app bằng trình duyệt thật, từ lúc trống tới lúc có người trả lời.
// Chạy: node test/toan-app/nguoi-dung.js [thư mục ảnh]   (cần Playwright cài chung trên máy)
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { docMau } from '../mau/cham.js';
import { thuMucTam } from '../giup/app.js';
import { moThat } from './trinh-duyet.js';

const anh = process.argv[2];
if (anh) mkdirSync(anh, { recursive: true });
const CV = `NGUYỄN HƯ CẤU
Email: hu.cau@example.com | 0900 000 000

HỌC VẤN
Trường Đại học Hư Cấu, ngành Kỹ thuật hệ thống công nghiệp, dự kiến tốt nghiệp 09/2027

DỰ ÁN
Đồ án quản lý tồn kho cho cửa hàng tạp hoá (03/2026 - 06/2026)
- Phân loại ABC cho 320 mã hàng bằng Excel, dùng PivotTable
- Tính điểm đặt hàng lại và tồn kho an toàn cho 40 mã nhóm A
- Làm báo cáo tồn kho hằng tuần bằng Power BI

Bài tập lớn cân bằng chuyền may
- Bấm giờ 12 công đoạn, đề xuất chia lại 3 trạm

HOẠT ĐỘNG
Ban hậu cần câu lạc bộ học thuật: đặt mua và giao nhận vật dụng cho 5 sự kiện

KỸ NĂNG
Excel, Power BI, tiếng Anh đọc hiểu`;

const m = await moThat({});
const { p, goc, api, soat } = m;
p.setDefaultTimeout(5000);
const kq = [];
let so = 0;
/** Mỗi bước tự đứng riêng: hỏng một bước thì ghi lại rồi đi tiếp. */
async function buoc(ten, lam) {
  so++;
  let loi = null;
  try {
    await lam();
  } catch (e) {
    loi = e.message.split('\n').slice(0, 6).join(' | ').slice(0, 600);
  }
  const sai = await soat(ten).catch((e) => [`${ten}: không soát được, ${e.message}`]);
  if (anh) await p.screenshot({ path: join(anh, `${String(so).padStart(2, '0')}.png`), fullPage: false }).catch(() => {});
  kq.push({ so, ten, loi, sai });
  console.log(`${loi || sai.length ? 'SAI ' : 'ĐẠT '} ${so}. ${ten}${loi ? `\n     ${loi}` : ''}${sai.map((s) => `\n     ${s}`).join('')}`);
  if (loi) await p.keyboard.press('Escape').catch(() => {});
}
const di = async (duong) => { await p.goto(`${goc}/#/${duong}`); await p.waitForLoadState('networkidle'); };
const hop = () => p.locator('dialog[open]').last();
const nut = (ten, trong = p) => trong.getByRole('button', { name: ten });
const thay = (chu, trong = p) => trong.getByText(chu).first().waitFor();
const mau = Object.fromEntries(docMau(join(import.meta.dirname, '../mau')).map((x) => [x.ten, x]));
const lichChep = () => p.evaluate(() => navigator.clipboard.readText());
const mauChu = (dau) => Object.entries(mau).find(([k]) => k.startsWith(dau))[1].chu;
let idTin = null;

try {
  await buoc('Mở lần đầu: app mời khai điều kiện, bấm là tới đúng chỗ', async () => {
    await di('');
    await p.getByRole('heading', { level: 1, name: /ba bước/i }).waitFor();
    await p.getByRole('heading', { level: 2, name: /khai/i }).waitFor();
    await p.locator('.nay-nut a, .nay-nut button').first().click();
    await p.getByRole('heading', { level: 1, name: 'CV' }).waitFor();
    await p.getByLabel('Đi làm được từ ngày').first().waitFor();
  });
  await buoc('Khai điều kiện, gõ ngày kiểu Việt Nam thiếu năm', async () => {
    const o = p.getByRole('textbox', { name: 'Đi làm được từ ngày' });
    await o.fill('4/1');
    await thay(/Thứ Hai, 04\/01\/2027/);
    await p.getByRole('radiogroup', { name: 'Số ngày mỗi tuần' }).getByRole('radio', { name: '4' }).check();
    await p.getByRole('radiogroup', { name: 'Làm cả ngày được không' }).getByRole('radio', { name: 'Cả ngày' }).check();
    await p.getByLabel('Số tháng').fill('3');
    await p.getByText('TP.HCM').first().click();
    await p.getByRole('textbox', { name: 'Còn là sinh viên tới' }).fill('30/9/2027');
    await nut('Lưu').click();
    await thay('Đã lưu. Các tin được so lại');
    await thay('04/01/2027');
  });
  await buoc('Dán CV, tick đúng hết, lưu vào kho', async () => {
    await nut('Dán CV').click();
    await hop().getByRole('textbox', { name: 'Chữ trong CV' }).fill(CV);
    await nut('Đọc CV', hop()).click();
    await thay(/Đọc được \d+ việc/, hop());
    const chu = await hop().innerText();
    assert.ok(!/hu\.cau@example|0900 000 000/.test(chu.split('dòng app bỏ qua')[0]), 'email hoặc số điện thoại lọt vào việc đã làm');
    await hop().getByRole('button', { name: /^Đúng hết, lưu \d+ việc/ }).click();
    await thay(/Đã lưu \d+ việc/);
    assert.ok(await p.locator('.viec').count() >= 2, 'kho có dưới 2 việc');
  });
  await buoc('Tải lại trang: điều kiện và việc đã làm vẫn còn', async () => {
    await p.reload();
    await thay('04/01/2027');
    assert.ok(await p.locator('.viec').count() >= 2);
  });
  await buoc('Dán tin 01: app đọc và mở kết luận', async () => {
    await di('gom');
    await p.getByRole('textbox', { name: 'Chữ của tin' }).fill(mauChu('01'));
    await nut('Lưu và so với CV').click();
    await p.waitForURL(/#\/duyet\/\d+/);
    idTin = Number(/duyet\/(\d+)/.exec(p.url())[1]);
    await p.locator('.ket-luan').waitFor();
    await thay('10/01/2027');
    assert.match(await p.locator('.ct').innerText(), /cá chép bay/i);
  });
  await buoc('Dán lại đúng tin đó: app nói đã có, không tạo tin thứ hai', async () => {
    await di('gom');
    await p.getByRole('textbox', { name: 'Chữ của tin' }).fill(mauChu('01'));
    await nut('Lưu và so với CV').click();
    await thay('Tin này đã có sẵn');
    assert.equal((await api('GET', '/api/tin?loc=tat_ca')).tong, 1);
  });
  await buoc('Dán mọi mẫu còn lại, có cả tin chứa HTML và câu lệnh cài', async () => {
    for (const [ten, x] of Object.entries(mau)) {
      if (ten.startsWith('01')) continue;
      await di('gom');
      await p.getByRole('textbox', { name: 'Chữ của tin' }).fill(x.chu);
      await nut('Lưu và so với CV').click();
      await p.waitForURL(/#\/duyet\/\d+/);
      await p.locator('.ct-ten').waitFor();
    }
    assert.equal(await p.evaluate(() => document.title.includes('XSS')), false);
  });
  await buoc('Bấm câu gốc: đoạn đó sáng lên trong tin gốc', async () => {
    await di(`duyet/${idTin}`);
    await p.locator('.yc').first().click();
    await p.locator('.yc-than:not([hidden])').first().waitFor();
    await p.locator('.goc-gap summary').click();
    assert.ok(await p.locator('.tin-goc mark').count() > 0, 'tin gốc không tô chỗ nào');
    await di('duyet');
    await di(`duyet/${idTin}`);
    await p.locator('.dieu-kien').getByRole('button', { name: /^Xem câu gốc/ }).first().click();
    assert.ok(await p.locator('.goc-gap .tin-goc mark.dang-chi').first().isVisible(), 'bấm Câu gốc mà tin gốc không mở ra đúng câu');
  });
  await buoc('Trả lời một kỹ năng "chưa hỏi" ngay trong tin, kết luận tính lại', async () => {
    const chua = p.locator('.yc', { has: p.locator('.yc-muc.chua_hoi') }).first();
    if (!(await chua.count())) return;
    if ((await chua.getAttribute('aria-expanded')) !== 'true') await chua.click();
    await p.locator('.yc-than:not([hidden])').getByRole('button', { name: 'Mới học' }).first().click();
    await thay('Đã ghi vào CV');
  });
  await buoc('Phím S để sẽ nộp, Z để hoàn tác, S lại', async () => {
    await di(`duyet/${idTin}`);
    await p.locator('.ket-luan').waitFor();
    await p.keyboard.press('s');
    await thay(/^Sẽ nộp: /);
    assert.equal((await api('GET', `/api/tin/${idTin}`)).tin.trang_thai, 'se_nop');
    await p.keyboard.press('z');
    await p.waitForTimeout(400);
    assert.equal((await api('GET', `/api/tin/${idTin}`)).tin.trang_thai, 'moi');
    await p.keyboard.press('s');
    await thay(/^Sẽ nộp: /);
  });
  await buoc('Lịch hạn nộp: chưa xác nhận thì hỏi trước, xác nhận xong mới tải', async () => {
    await di(`duyet/${idTin}?loc=se_nop`);
    await p.locator('.ket-luan').waitFor();
    await nut('Việc khác với tin này').click();
    await nut('Tải tệp lịch (iPhone, Outlook)').click();
    await hop().getByText('Trong tin có câu').waitFor();
    const tai = p.waitForEvent('download');
    await nut('Lưu hạn này', hop()).click();
    const ics = readFileSync(await (await tai).path(), 'utf8');
    assert.match(ics, /DTSTART;VALUE=DATE:20270110\r\n/);
    assert.match(ics, /BEGIN:VALARM/);
  });
  await buoc('Soạn thư: thư chỉ dùng việc có thật, còn chỗ trống thì chưa cho mở Gmail', async () => {
    await p.keyboard.press('t');
    await hop().locator('.thu-than').waitFor();
    assert.match(await hop().getByLabel('Gửi tới').inputValue(), /tuyendung\.cachepbay@example\.com/);
    const con = hop().locator('[data-cho]');
    if (await con.count()) {
      await nut('Mở Gmail', hop()).click();
      await thay('chưa điền');
      await nut('Chép thư', hop()).click();
      await thay(/Đã chép, nhưng còn \d+ chỗ/);
      // Gõ từng phím rồi Tab sang ô kế: ô vừa điền phải còn nguyên và con trỏ phải nằm ở ô sau.
      const n = await con.count();
      await con.first().click();
      for (let i = 0; i < n; i++) {
        await p.keyboard.type(`Điền ${i + 1}`);
        if (i + 1 < n) await p.keyboard.press('Tab');
      }
      assert.deepEqual(await con.evaluateAll((ds) => ds.map((x) => x.value)), Array.from({ length: n }, (_, i) => `Điền ${i + 1}`), 'gõ ô sau làm mất chữ ở ô trước');
      await thay('Đã điền đủ');
    }
    await nut('Chép thư', hop()).click();
    await thay('Đã chép thư');
    const thu = await lichChep();
    assert.ok(!/\[[^\]]+\]/.test(thu), 'thư chép ra còn ngoặc vuông');
    // Bước 9 khai "mới học" một thứ, nên thư chỉ được nhắc thứ đó trong câu "đang học thêm".
    for (const cau of thu.split('\n')) assert.ok(!/SAP|SQL/.test(cau) || /đang học thêm/.test(cau), `thư khoe thứ kho không có: ${cau}`);
  });
  await buoc('Bấm Đã gửi rồi, Lưu hai lần liền: chỉ có một đơn, tin rời mục Sẽ nộp', async () => {
    await nut('Đã gửi rồi', hop()).click();
    await hop().getByLabel('Bản CV đã gửi').fill('CV kho v1');
    await nut('Lưu', hop()).dblclick();
    await thay(/app sẽ nhắc hỏi lại/);
    const { don } = await api('GET', '/api/dang');
    assert.equal(don.length, 1);
    assert.equal(don[0].ban_cv, 'CV kho v1');
    assert.equal((await api('GET', '/api/tin?loc=se_nop')).tong, 0);
  });
  await buoc('Màn Đăng: ghi thêm nơi gửi ngoài app, tên có HTML', async () => {
    await di('dang?xem=gui');
    await nut('Ghi nơi đã gửi').click();
    await hop().getByLabel('Công ty').fill('<img src=x onerror=document.title="XSS"> & Con');
    await hop().getByLabel('Vị trí').fill('Kho vận');
    await hop().getByRole('textbox', { name: 'Ngày gửi' }).fill('20/12');
    await nut('Lưu', hop()).click();
    await thay('<img src=x onerror');
    assert.equal(await p.locator('.don').count(), 2);
  });
  await buoc('Bấm nhầm Họ từ chối rồi hoàn tác: về đúng như cũ', async () => {
    const dong = p.locator('.don', { hasText: 'Kho vận' }).last();
    await dong.getByRole('button', { name: /^Cập nhật kết quả/ }).click();
    await nut(/^Họ từ chối/, hop()).click();
    await nut('Hoàn tác').click();
    await p.waitForTimeout(400);
    const { don } = await api('GET', '/api/dang');
    assert.ok(don.every((d) => d.trang_thai === 'dang_cho' && d.tra_loi_ngay === null), JSON.stringify(don.map((d) => [d.trang_thai, d.tra_loi_ngay])));
  });
  await buoc('Họ mời phỏng vấn, ghi ngày hẹn tương lai, thêm vào lịch', async () => {
    const dong = p.locator('.don', { hasText: /cá chép bay/i });
    await dong.getByRole('button', { name: /^Cập nhật kết quả/ }).click();
    await nut(/^Họ mời phỏng vấn/, hop()).click();
    await nut('Chưa có ngày hẹn', hop()).click();
    await thay(/mời bạn phỏng vấn/, p.locator('.viec-nay'));
    await p.locator('.bao').getByRole('button', { name: 'Ghi ngày hẹn' }).click();
    await hop().getByRole('textbox', { name: 'Ngày hẹn' }).fill('5/1');
    await hop().getByRole('textbox', { name: 'Ghi chú' }).fill('9 giờ, qua Teams');
    await nut('Lưu', hop()).click();
    await thay('05/01/2027', p.locator('.pv'));
    await thay('Sắp phỏng vấn');
    assert.equal(await p.getByText('mời bạn phỏng vấn').count(), 0, 'có ngày hẹn rồi mà còn nhắc ghi');
    await p.locator('.pv').getByRole('button', { name: /vào lịch$/ }).click();
    const tai = p.waitForEvent('download');
    await nut('Tải tệp lịch (iPhone, Outlook)').click();
    assert.match(readFileSync(await (await tai).path(), 'utf8'), /DTSTART;VALUE=DATE:20270105\r\n/);
    const { don } = await api('GET', '/api/dang');
    const d = don.find((x) => /cá chép bay/i.test(x.cong_ty));
    assert.equal(d.trang_thai, 'phong_van');
    assert.ok(d.su_kien.some((s) => s.ngay === '2027-01-05'));
  });
  await buoc('Đã đăng: ghi chỗ đăng, ghi người liên hệ', async () => {
    await di('dang?xem=dang');
    await nut('Ghi nơi đã đăng').click();
    await hop().getByLabel('Đăng ở đâu').fill('Nhóm thực tập hư cấu');
    await hop().getByLabel('Link').fill('https://example.com/bai');
    await nut('Lưu', hop()).click();
    await nut('Có người liên hệ').click();
    await hop().getByLabel('Ai').fill('Công ty Rùa');
    await nut('Lưu', hop()).click();
    await thay('1 người liên hệ');
  });
  await buoc('Phản hồi: đếm khớp, chưa có phần trăm khi mới 2 nơi', async () => {
    await di('dang?xem=phan-hoi');
    const chu = await p.locator('.phan-hoi').innerText();
    assert.match(chu, /1 trong 2 nơi/);
    assert.ok(!/\d%/.test(chu), 'đã hiện phần trăm khi mới gửi 2 nơi');
  });
  await buoc('Sao lưu ra tệp, xoá một việc, nạp lại thì việc đó về', async () => {
    const truoc = (await api('GET', '/api/cv')).viec.length;
    await di('cai-dat');
    const tai = p.waitForEvent('download');
    await nut('Tải tệp sao lưu').click();
    const tep = join(thuMucTam('radar-tai-'), 'sao-luu.json');
    writeFileSync(tep, readFileSync(await (await tai).path()));
    await di('cv');
    await p.locator('.viec').first().getByRole('button', { name: /^Sửa/ }).click();
    await nut('Xoá', hop()).click();
    await nut('Xoá', hop()).click();
    await p.waitForTimeout(400);
    assert.equal((await api('GET', '/api/cv')).viec.length, truoc - 1);
    await di('cai-dat');
    await p.locator('input[type=file]').setInputFiles(tep);
    await nut('Nạp lại', hop()).click();
    await thay('Đã nạp lại');
    assert.equal((await api('GET', '/api/cv')).viec.length, truoc);
  });
  await buoc('Nạp tệp rác: báo một câu, dữ liệu còn nguyên', async () => {
    const rac = join(thuMucTam('radar-tai-'), 'rac.json');
    writeFileSync(rac, '{"khong":"phai"}');
    await p.locator('input[type=file]').setInputFiles(rac);
    await nut('Nạp lại', hop()).click();
    await p.locator('.bao[role=alert]').waitFor();
    assert.equal((await api('GET', '/api/dang')).don.length, 2);
  });
  await buoc('Tắt cửa sổ đen giữa chừng: báo câu dễ hiểu; mở lại thì bấm tiếp được, không cần tải lại trang', async () => {
    await di('duyet');
    await p.locator('.ds-tin a').first().click();
    await p.locator('.ket-luan').waitFor();
    await m.tatMay();
    await p.keyboard.press('g');
    await thay('Không nối được tới app');
    await m.batMay();
    m.loi.splice(0); // lỗi mạng lúc app tắt là đúng
    await p.keyboard.press('g');
    await thay(/^Giữ: /);
  });
  await buoc('Màn CV: trả lời câu app hỏi ngay trên thẻ, rồi hoàn tác', async () => {
    await di('cv');
    const the = p.locator('.hoi-ds li').first();
    const ten = await the.getByRole('heading').innerText();
    const muc = async () => (await api('GET', '/api/cv')).can.find((c) => c.ten === ten).muc;
    assert.equal(await muc(), null);
    await the.getByRole('button', { name: 'Chưa có' }).click();
    await thay(`Đã ghi ${ten}: chưa có.`);
    assert.equal(await muc(), 'chua_tung');
    await nut('Hoàn tác').click();
    await p.locator('.hoi-ds').getByRole('heading', { name: ten, exact: true }).waitFor();
    assert.equal(await muc(), null);
  });
  await buoc('Màn Gom: thêm rồi bỏ một từ khoá, tắt rồi bật lại một trang', async () => {
    await di('gom');
    const dat = async () => (await api('GET', '/api/khoi-dong')).cai_dat.tu_khoa;
    const truoc = await dat();
    await nut('Chỉnh từ khoá và khu vực').click();
    const o = hop().getByRole('textbox', { name: 'Thêm: Lấy tin có' });
    await o.fill('điều phối hư cấu');
    await o.press('Enter');
    await nut('Bỏ điều phối hư cấu', hop()).click();
    await nut('Bỏ điều phối hư cấu', hop()).waitFor({ state: 'detached' });
    assert.deepEqual(await dat(), truoc);
    await nut('Xong', hop()).click();
    const cong = p.getByRole('switch', { name: 'Tìm ở YBox' });
    const bat = async () => (await api('GET', '/api/nguon')).nguon.find((n) => n.ten === 'YBox').bat;
    await cong.press('Space');
    await p.locator('.nguon-tat .nguon', { hasText: 'YBox' }).waitFor();
    assert.equal(await bat(), false);
    await cong.press('Space');
    await p.locator('.nguon-ds:not(.nguon-tat *) .nguon', { hasText: 'YBox' }).waitFor();
    assert.equal(await bat(), true);
  });
  await buoc('Đường dẫn lạ không làm trắng màn hình', async () => {
    for (const d of ['duyet/99999', 'duyet/abc', 'lung-tung', 'dang?xem=la&don=abc', 'cv?viec=abc', 'duyet?loc=la&sap=la&q=%25']) {
      await di(d);
      await p.waitForFunction(() => document.querySelector('main').innerText.trim().length > 20 && !document.querySelector('main [aria-busy=true]'), null, { timeout: 3000 }).catch(() => assert.fail(`#/${d} trắng`));
    }
  });
  await buoc('Điện thoại: mở tin, lùi về danh sách, sang tab khác', async () => {
    await p.setViewportSize({ width: 390, height: 844 });
    await di('duyet?loc=tat_ca');
    await p.locator('.ds-tin a').first().click();
    await p.locator('.ct-ten').waitFor();
    assert.ok(await p.locator('.ket-luan').isVisible());
    await p.goBack();
    await p.locator('.ds-tin a').first().waitFor();
    assert.ok(await p.locator('.ds-tin a').first().isVisible(), 'lùi lại mà danh sách không hiện');
    await p.getByRole('navigation', { name: 'Bốn phần' }).getByText('Đăng').click();
    await p.locator('.nay h1').waitFor();
    await p.setViewportSize({ width: 1280, height: 800 });
  });
  await buoc('Chỉ dùng bàn phím: tab vào hộp thoại, Escape thoát, tiêu điểm về nút cũ', async () => {
    await di('dang?xem=gui');
    const b = nut('Ghi nơi đã gửi');
    await b.focus();
    await p.keyboard.press('Enter');
    await hop().waitFor();
    for (let i = 0; i < 25; i++) {
      await p.keyboard.press('Tab');
      assert.ok(await p.evaluate(() => document.activeElement === document.body || Boolean(document.activeElement.closest('dialog'))), 'tiêu điểm lọt ra sau hộp thoại');
    }
    await p.keyboard.press('Escape');
    await p.waitForTimeout(100);
    assert.ok(await b.evaluate((e) => e === document.activeElement), 'đóng hộp xong tiêu điểm không về nút cũ');
  });
} finally {
  await m.dong();
}
const hong = kq.filter((x) => x.loi || x.sai.length);
console.log(`\n${kq.length} bước, ${kq.length - hong.length} đạt, ${hong.length} sai.`);
process.exitCode = hong.length ? 1 : 0;
