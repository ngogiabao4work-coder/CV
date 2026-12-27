# Radar Thực Tập

App chạy trên máy bạn, giúp tìm chỗ thực tập: gom tin tuyển, so với CV, và nhớ giùm bạn đã nộp ở đâu.

App có đúng bốn phần:

| Phần | Làm gì |
|---|---|
| **Gom** | Lấy tin tuyển từ nhiều nơi về một chỗ, lọc theo ngành và khu vực, gộp tin trùng |
| **CV** | Cho thấy bạn đã có gì, nhà tuyển dụng cần gì, bạn đang thiếu gì và nên bù bằng việc nào |
| **Duyệt** | So một tin với CV của bạn, nói nên nộp hay khoan, chỉ ra câu gốc trong tin |
| **Đăng** | Ghi nơi đã đăng hồ sơ, nơi đã gửi, ai trả lời, và nói hôm nay nên làm việc gì |

App **không tự nộp hồ sơ** và không tự gửi thư. Bạn bấm gửi, app ghi nhớ.

## Cài trên Windows

1. Cài [Node.js bản LTS](https://nodejs.org/en/download) (cần 22.13 trở lên). Cứ bấm Next tới hết.
2. Tải mã của app (nút **Code → Download ZIP**, nhớ chọn nhánh `radar-thuc-tap`), bấm chuột phải vào tệp .zip, chọn **Extract All**.
3. Bấm đúp **`Chay-Radar.bat`**. Trình duyệt tự mở `http://127.0.0.1:4180`.

Windows có thể hiện bảng xanh "Windows protected your PC" vì tệp tải từ mạng: bấm **More info**, rồi **Run anyway**.

Cửa sổ đen là app. Đóng nó là tắt app. Bấm đúp lần nữa khi app đang chạy thì chỉ mở lại trang, không chạy hai bản.

Mac hoặc Linux: vào thư mục app rồi chạy `npm start`.

**Muốn đọc TopCV, JobsGO, 123job, nhóm Facebook** thì bấm đúp thêm **`Cai-them-Chrome.bat`** một lần. Các trang khác không cần bước này.

## Lần đầu dùng (khoảng 10 phút)

1. **CV → dán CV** (chữ hoặc tệp .docx). App tách ra từng việc, bạn bấm đúng hay sai. CV dạng PDF thì mở ra, chép chữ rồi dán.
2. **CV → Lịch của bạn**: đi làm từ ngày nào, mấy ngày một tuần, mấy tháng, ở đâu.
3. **Gom → Gom ngay**. Lượt đầu mất khoảng nửa tiếng vì app đi chậm như người đọc. Bạn làm việc khác trong lúc chờ.
4. **Duyệt**: xem từng tin, bấm `S` (sẽ nộp), `G` (giữ), `B` (bỏ).

Những ngày sau chỉ cần mở app và làm **một việc** ghi trên đầu màn Đăng.

## App tìm tin ở đâu

| Trang | Cách lấy | Ghi chú |
|---|---|---|
| YBox, CareerViet, VietnamWorks, CareerLink | Đọc thẳng | Bật sẵn |
| freehire.me | Cổng dữ liệu họ mở cho người tự tìm việc | Bật sẵn. Gom tin thực tập từ trang tuyển dụng của nhiều công ty lớn. Có tin cũ, nên mở trang gốc xem còn tuyển không |
| JobOKO | Đọc thẳng | Bật sẵn |
| Vieclam24h | Đọc trang danh sách | Bật sẵn. Trang không cho app mở từng tin, nên chỉ có phần yêu cầu |
| Bosch, Avery Dennison, SGS, Grab, Flexport, Lalamove... | Trang tuyển dụng của công ty | Bật sẵn, thêm công ty khác được |
| TopCV, JobsGO, 123job | Qua Chrome thật trên máy | Cần cài phần Chrome. Trang bắt kiểm tra thì bạn tự bấm qua |
| Nhóm Facebook | Qua Chrome, bạn tự đăng nhập | Không nên dùng: Facebook không cho máy đọc tự động và có thể khoá tài khoản. An toàn hơn là tự lướt rồi bấm nút **Lưu tin này** |
| Thư báo việc (LinkedIn, TopCV, Indeed...) | Đọc hộp thư qua IMAP | Chỉ xem, không đổi gì trong hộp thư. Cần mật khẩu ứng dụng. Tin LinkedIn chỉ có tên việc, công ty, nơi làm |
| Trang bất kỳ | Dán link trang danh sách việc | Được khi trang có ghi dữ liệu việc làm theo chuẩn chung |
| Dán tay | Dán chữ, ảnh chụp, hoặc nút trên thanh dấu trang | Đọc ảnh cần AI |

App đi chậm, cách ít nhất 3 giây một lần và có giới hạn số trang. **Trang nào chặn, hiện captcha hay đòi đăng nhập thì app dừng ở trang đó và báo bạn**, không tìm cách vượt. Bạn chịu trách nhiệm với điều khoản của những trang mình bật.

## AI

Không bật AI thì app vẫn chạy đủ bốn phần, đọc tin bằng luật ngay trên máy. Bật trong **Cài đặt** nếu muốn đọc kỹ hơn:

- **Claude Code trên máy**: dùng gói Claude bạn đang có, không cần khoá. Ăn chung hạn mức với lúc bạn viết code. Cách này để dùng cho chính mình; đưa app cho người khác thì họ dùng Claude Code hoặc khoá của họ.
- **Gemini**: cần khoá ở Google AI Studio. Gói miễn phí thì Google có thể dùng dữ liệu để cải thiện dịch vụ.

Đọc đúng tới đâu, đo trên 8 tin hư cấu mà người viết bộ đọc chưa thấy trước: luật trên máy đúng 87% số mục, Claude (haiku) đúng 92%, mỗi tin khoảng 10 giây. Đo xong còn sửa một lỗi lấy nhầm hạn nộp ở mục "Việc làm tương tự". Vì vậy app luôn bắt bạn **bấm xác nhận hạn nộp** trước khi đưa vào lịch, và luôn chỉ ra câu gốc.

Đổi cách đọc chỉ áp dụng cho tin mới. Tin đã lưu thì mở tin đó, bấm đọc lại.

Hai mức riêng nhau: AI đọc **tin tuyển** (chữ công khai), và AI đọc **kỹ năng trong CV** (mặc định tắt, bạn phải tự bật).

## Dữ liệu của bạn

- Mọi thứ nằm trong thư mục `data` trên máy bạn. Không có máy chủ nào của app, không có tài khoản.
- CV, nơi đã nộp và ghi chú không rời khỏi máy. Bật cho AI đọc CV thì app chỉ gửi kỹ năng và mô tả việc đã làm, bỏ tên, số điện thoại, email, link, địa chỉ. Bộ lọc này có thể sót nếu bạn viết những thứ đó lẫn trong mô tả.
- Khoá Gemini và mật khẩu thư nằm trong `data/bi-mat.json`, **dạng chữ thường, không mã hoá**. Đừng gửi thư mục `data` cho ai.
- App tự chụp dữ liệu mỗi ngày vào `data/sao-luu`, giữ 7 bản. Nên thỉnh thoảng vào **Cài đặt → Tải tệp sao lưu** để cất chỗ khác.
- Lên bản mới: giải nén bản mới ra thư mục khác, chép thư mục `data` cũ sang.

## Trục trặc

| Thấy | Làm |
|---|---|
| "Máy chưa có Node.js" | Cài Node rồi mở lại tệp .bat |
| "Cổng 4180 đang bị chương trình khác dùng" | Mở cửa sổ lệnh trong thư mục app, gõ `set RADAR_CONG=4190` rồi `Chay-Radar.bat` |
| Nguồn ghi "Bị chặn, đã dừng" | Để vài giờ, hoặc bấm Mở Chrome rồi tự qua bước kiểm tra |
| Một trang chạy tốt mà nhiều lượt liền 0 tin | Trang có thể đã đổi giao diện, bộ đọc cần sửa trong `src/gom/nguon` |
| App báo lỗi lạ | Xem `data/nhat-ky.log` |

## Cho người sửa mã

Node thuần, SQLite có sẵn trong Node, giao diện HTML/CSS/JS không cần dựng. Không có thư viện bắt buộc.

- `npm test`: chạy hết bài thử, không gọi mạng ngoài. Mỗi lần đẩy nhánh, GitHub chạy bài thử trên Windows thật (`.github/workflows/thu.yml`).
- `docs/THIET-KE.md`: luật của app, dạng dữ liệu, API.
- Thêm một nguồn: thêm một tệp trong `src/gom/nguon`, khai trong `index.js`. Giao diện chung ghi ở `chung.js`.
