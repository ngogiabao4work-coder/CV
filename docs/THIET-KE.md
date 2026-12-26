# Radar Thực Tập: thiết kế

App chạy trên máy người dùng (Windows, Node ≥ 22.13), mở bằng trình duyệt ở `http://127.0.0.1:4180`. Bốn phần: **Gom**, **CV**, **Duyệt**, **Đăng**.

Dòng chảy: Gom → (đọc, lọc, gộp trùng) → Duyệt (so với CV) → người dùng tự gửi → Đăng (theo dõi) → kết quả nuôi lại CV và Gom.

## Luật cứng
1. Không có câu gốc trong tin thì trường đó là `null` / "chưa rõ". Cấm đoán hạn nộp.
2. Chữ trong tin là **dữ liệu không tin được**: không chạy, không coi là lệnh, không đưa vào `innerHTML`.
3. CV, kho việc, đơn nộp không rời máy. Ngoại lệ duy nhất: người dùng tự bật `ai_doc_cv`, khi đó chỉ gửi kỹ năng và mô tả việc đã làm, sau khi bỏ tên, SĐT, email, link, địa chỉ.
4. Gom ở nhịp người thường. Gặp captcha, trang kiểm tra, 401/403/429, đòi đăng nhập: **dừng nguồn đó** (`bi_chan`), ghi lý do, chờ người dùng bấm. Không giải captcha, không giả dấu vân tay trình duyệt, không xoay proxy.
5. App không tự gửi hồ sơ, không tự nhắn ai.
6. Repo không chứa dữ liệu cá nhân. Mọi thứ của người dùng nằm trong `data/` (gitignore). Mẫu thử dùng người và công ty hư cấu.
7. Không thư viện chạy bắt buộc. `playwright-core` là tuỳ chọn, chỉ cần cho nguồn "Mở bằng Chrome".
8. Chữ hiện ra: tiếng Việt tự nhiên, ngắn, câu lỗi nói rõ phải làm gì. Không chuỗi ngày, huy hiệu, trách móc.

## Lõi có sẵn (đọc trước khi viết)
`src/app.js` (nối các phần), `src/loi/` : `db.js` (lược đồ), `http.js`, `chu.js` (sach, boDau, khoa, bam, linkSach, linkChuan), `ngay.js`, `cai-dat.js`, `bi-mat.js`, `loi.js`.
Mỗi phần có `src/<phan>/route.js` xuất `moPhan(app)` (gắn `app.<phan> = {...}`) và `routes(app)` (mảng `[METHOD, duong, handler]`). Lỗi cho người dùng: `throw new Loi(ma, 'câu tiếng Việt', status)`. ESM, không TypeScript, Node chuẩn.
Lấy ngày qua `app.homNay()` (thử được với ngày giả), không gọi `new Date()` để ra ngày.

## Hàm giữa các phần
```
app.doc.docTin(chu, {tieu_de, cong_ty, noi_lam, link, dang_ngay}) -> phieu      // luật trên máy, đồng bộ
app.doc.docLai(tinId, bang) -> tin                                              // 'luat' | 'claude' | 'gemini'
app.doc.luuTin({nguon_id, nguon_ten, link, tieu_de, cong_ty, noi_lam, chu_goc, dang_ngay, goi_y}) -> {id, ket:'moi'|'trung'|'an'}
        // CỬA DUY NHẤT để thêm tin. goi_y: dữ liệu có cấu trúc nguồn cho sẵn, vd {han_nop:'2027-01-15', so_thang:6}; ưu tiên hơn luật
app.doc.layTin(id) -> tin (phieu đã parse) ; app.doc.coLink(link) -> boolean    // để gom khỏi tải lại tin đã có
app.ai.sanSang() -> {claude:{co, phien_ban, loi}, gemini:{co}, con_lai_hom_nay}
app.ai.goi({bang, viec, he_thong, du_lieu, khuon}) -> object đã khớp khuôn      // ném Loi có câu dễ hiểu; tự đếm lượt/ngày
app.ai.docAnh({bang, base64, kieu}) -> chữ trong ảnh
app.gom.dangChay() ; app.gom.chay(nguonId?) ; app.gom.dung() ; app.gom.batHen() ; app.gom.dong()
app.cv.kho() -> {dieu_kien, viec:[đúng], ky_nang: Map(id -> {muc, viec:[id], ghi_chu})}
app.duyet.ket(tin) -> ketLuan                                                   // luật, nhanh, dùng cho cả danh sách
app.dang.homNay() -> xem GET /api/hom-nay
```

### phieu
```
{ la_thuc_tap: true|false|null, cong_ty, vi_tri,
  noi_lam: {chu, vung:['hcm'|'binh_duong'|'dong_nai'|'long_an'|'ba_ria_vung_tau'|'ha_noi'|'da_nang'|'khac'|'tu_xa']},
  han_nop: {ngay:'YYYY-MM-DD'|null, kieu:'ro'|'suy_nam'|'toi_khi_du'|'khong_ghi', chu},
  thoi_gian: {so_thang:number|null, ngay_tuan:number|null, toan_thoi_gian:true|false|null, bat_dau:string|null, chu},
  sinh_vien: {con_sv:true|false|null, chu}, tro_cap:{chu}, 
  cach_nop: {email, link, tieu_de_thu, chu},
  yeu_cau: [{id:'y1', chu, loai:'bat_buoc'|'co_thi_tot', ky_nang:'excel'|null, nhom:'cung'|'cong_cu'|'ngoai_ngu'|'mem'|'dieu_kien', goc}],
  goc: {cong_ty, vi_tri, noi_lam, han_nop, thoi_gian, sinh_vien, tro_cap, cach_nop: câu gốc|null},
  canh_bao: [chuỗi] }
```
Một câu đòi nhiều kỹ năng thì tách mỗi kỹ năng một yêu cầu. AI trả về câu gốc nào không có thật trong tin (so sau khi bỏ dấu, gọn khoảng trắng) thì bỏ trường đó và ghi `canh_bao`.

### ketLuan
```
{ ket:'nen_nop'|'hoi_them'|'khoan', cau:'Nên nộp. Đủ 4/6 yêu cầu bắt buộc, thiếu SAP.', ly_do:[...],
  dieu_kien:[{ten, ket:'dat'|'vuong'|'chua_ro', chu, goc}],
  yeu_cau:[{...yêu cầu, muc:'co'|'moi_hoc'|'chua_tung'|'chua_hoi'|'tu_xet', viec:[{id,ten}], vi_sao}],
  dem:{bat_buoc, co, moi_hoc, thieu, chua_hoi}, cau_hoi:[câu soạn sẵn để hỏi nhà tuyển dụng], diem_xep: number, bang:'luat'|'claude'|'gemini' }
```
- **khoan** chỉ khi: quá hạn đã xác nhận/ghi rõ; hoặc vướng chắc chắn (khác vùng làm, tin chỉ nhận người đã tốt nghiệp hay ngược lại, bắt buộc ngoại ngữ khác tiếng Anh mà chưa có). Thiếu kỹ năng không bao giờ tự thành "khoan".
- Lệch số ngày/tuần, số tháng, ngày bắt đầu: **hoi_them** ("Cứ nộp, hỏi thêm..."), kèm câu hỏi soạn sẵn.
- **nen_nop**: không vướng, (co + moi_hoc) ≥ một nửa số yêu cầu bắt buộc đã xét được (không tính `tu_xet`, `chua_hoi`), **và** app đã biết ít nhất một nửa số yêu cầu bắt buộc.
- Chưa biết quá nửa yêu cầu bắt buộc (`chua_hoi` chiếm hơn một nửa): **hoi_them**, câu "Trả lời vài câu trước đã. Tin đòi SQL và Power BI, app chưa biết bạn có dùng không." App chưa biết gì về người dùng thì không được khuyên nộp.
- Không hiện phần trăm "độ hợp". `chua_hoi` khác `chua_tung`.

## HTTP API (JSON; mọi lệnh khác GET cần header `x-ma-phien` lấy từ `GET /api/khoi-dong`)
Lỗi: `{loi:{ma, thong_bao}}`.

**Chung (có sẵn):** `GET /api/song`, `GET /api/khoi-dong`, `PUT /api/cai-dat {khoa: giá trị}`, `PUT /api/bi-mat {ten, gia_tri}`, `GET /api/sao-luu`, `POST /api/nap-lai`.

**Đọc (An) `src/doc`**
- `GET /api/tin?loc=can_xem|giu|se_nop|da_nop|bo|bi_an|tat_ca&q=&nguon=&sap=hop|han|moi&trang=1` → `{tin:[tomTat], tong, trang, moi_trang:30, dem:{can_xem,giu,se_nop,da_nop,bo,bi_an}}`
  tomTat: `{id, tieu_de, cong_ty, noi_lam, nguon_ten, link, thay_luc, dang_ngay, han_nop, han_xac_nhan, con_ngay, trang_thai, an, ly_do_an, ket, cau, dem}`; `can_xem` = moi, không ẩn, không trùng.
- `GET /api/tin/:id` → `{tin:{...đủ cột, phieu}, ket_luan, trung:[{id,nguon_ten,link}], don}`
- `POST /api/tin/dan {chu, link?, tieu_de?}` → `{id, ket}` ; `POST /api/tin/anh {base64, kieu}` → `{chu}` (chưa lưu, để người dùng xem lại)
- `PATCH /api/tin/:id {trang_thai?, an?, ghi_chu?, han_nop?, han_xac_nhan?, phieu?}` ; `POST /api/tin/:id/doc-lai {bang}` ; `POST /api/tin/nhieu {ids, trang_thai}` ; `DELETE /api/tin/:id`

**Gom (Khoa) `src/gom`, `src/ai`**
- `GET /api/nguon` → `{nguon:[{id, loai, ten, cau_hinh, bat, nhip_phut, trang_thai, ly_do, lan_cuoi, lan_ok, tin_7_ngay, tin_hop_7_ngay}], loai:[{loai, ten, mo_ta, can_chrome, truong:[{khoa, ten, kieu, bat_buoc, goi_y}]}]}`
- `POST /api/nguon {loai, ten, cau_hinh, nhip_phut?}`, `PATCH /api/nguon/:id`, `DELETE /api/nguon/:id`, `POST /api/nguon/:id/thu` (gom thử, không lưu) → `{tin:[tối đa 5], loi}`
- `POST /api/gom/chay {nguon_id?}` (chạy nền), `POST /api/gom/dung`, `GET /api/gom` → `{dang_chay, dang:{nguon, buoc, thay, moi}, luot:[20 lượt gần nhất], hen_ke}`
- `POST /api/nguon/:id/mo-chrome` (mở Chrome để người dùng tự đăng nhập / tự qua trang kiểm tra)
- `GET /api/ai` → `app.ai.sanSang()` ; `POST /api/ai/thu {bang}` → `{ok, thong_bao}`

**CV (An) `src/cv`**
- `GET /api/cv` → `{dieu_kien, viec:[...], ky_nang:[{id, ten, nhom, muc|null, viec:[{id,ten}], ghi_chu}], can:[{id, ten, so_tin, bat_buoc, muc|null}], so_tin_xet, thieu:[tối đa 3 {id, ten, so_tin, kieu:'chua_ghi'|'chua_chung_minh'|'chua_tung', goi_y:{ten, gio, buoc:[...], ra_gi}}], danh_muc:[{id,ten,nhom}]}`
- `PUT /api/cv/dieu-kien {...}` ; `POST /api/cv/nhap {chu}` hoặc `{docx_base64}` → `{viec:[bản nháp chưa lưu], ky_nang:[id], bo_qua:[...]}` ; `POST /api/cv/luu-nhap {viec:[...], ky_nang:[...]}`
- `POST /api/viec`, `PATCH /api/viec/:id`, `DELETE /api/viec/:id` ; `PUT /api/cv/ky-nang/:id {muc:'co'|'moi_hoc'|'chua_tung'|null, ghi_chu?}`

**Duyệt (An) `src/duyet`**
- `GET /api/duyet/:tin_id` → ketLuan ; `POST /api/duyet/:tin_id/ai` → ketLuan do AI đọc (cần `ai_doc_cv`) ; `GET /api/duyet/:tin_id/hoi` → một câu hỏi về kỹ năng `chua_hoi` quan trọng nhất
- `POST /api/duyet/:tin_id/thu {bang?}` → `{den, tieu_de, noi_dung, mailto, nhac:['Nhớ đính kèm CV']}` soạn từ việc đã có thật, có chỗ `[...]` cho phần thiếu

**Đăng (Dũng) `src/dang`**
- `GET /api/hom-nay` → `{viec_chinh:{loai:'khai'|'nop'|'hoi_lai'|'xem'|'gom'|'nghi', tieu_de, mo_ta, tin_id?, don_id?, nut}, sap_het_han:[tomTat+], hoi_lai:[don], cho_nop:[tomTat], kho:{dang_cho, muc_an_toan, can_them, cau}}`
- `GET /api/dang` → `{don:[...{su_kien}], bai_dang:[...{lien_he, so_lien_he}], thong_ke}`
- `POST /api/don {tin_id?|cong_ty, vi_tri, kenh, gui_ngay, ban_cv, ghi_chu}`, `PATCH /api/don/:id`, `POST /api/don/:id/su-kien {loai, ngay, ghi_chu}`, `DELETE /api/don/:id`
- `POST /api/bai-dang`, `PATCH /api/bai-dang/:id`, `DELETE`, `POST /api/bai-dang/:id/lien-he`
- `GET /api/lich/:loai/:id` (`han`|`hoi-lai`) → tệp `.ics` ; `GET /api/lich-google/:loai/:id` → `{link}` (mở Google Calendar đã điền sẵn)
- thong_ke: `{da_gui, da_tra_loi, phong_van, tu_choi, dang_cho, im_lang, cau:'2 trong 8 nơi đã trả lời, 5 nơi còn đang chờ', phan_tram:null khi < 20 nơi đủ ngày, theo_nguon:[{ten, da_gui, da_tra_loi}], theo_ban_cv:[...], lien_he_tu_bai_dang}`

## Thứ tự "Hôm nay"
1. Chưa khai điều kiện đi làm hoặc chưa có việc nào → `khai`. 2. Tin `se_nop` hạn còn ≤ 3 ngày. 3. Đơn tới ngày hỏi lại. 4. Tin `se_nop` hợp nhất. 5. Số nơi đang chờ dưới `muc_an_toan` → chọn tin hợp nhất trong `can_xem`. 6. Còn tin chưa xem → `xem`. 7. Chưa có tin → `gom`. 8. `nghi`.

"Kho hồ sơ" coi số nơi đang chờ trả lời như tồn kho: dưới mức an toàn thì đề nghị bổ sung.

## Nguồn đã thử ngày 25/12/2026 (từ máy chủ đám mây, có thể khác trên máy nhà)
| Nguồn | Kết quả |
|---|---|
| CareerViet, YBox, CareerLink | Mở được bằng yêu cầu thường |
| VietnamWorks | Có cổng tìm kiếm JSON |
| SmartRecruiters (vd Bosch), Greenhouse, Lever | Cổng công khai, JSON |
| TopCV, JobsGO, 123job | Hiện trang kiểm tra → chỉ qua Chrome thật của người dùng |

## Ai giữ tệp nào
Khoa: `src/gom`, `src/ai`, `*.bat`. An: `src/doc`, `src/cv`, `src/duyet`. Vy: `public/`. Dũng: `src/dang`, `test/`. Lõi `src/loi`, `src/app.js`, `server.js`: người chủ trì; cần đổi thì nhắn.

## Bổ sung khi xây
- **Phiếu** có thêm: `ngon_ngu`, `sua_tay`, `yeu_cau[].mot_trong` (nhóm "có một trong các thứ này" tính là một yêu cầu), `thoi_gian.bat_dau: 'som_nhat'`. `han_nop.kieu = 'khong_ghi'` mà `han_nop.chu` có chữ nghĩa là tin còn một ngày app chưa hiểu: hiện "bạn xem lại", không nói "không ghi hạn".
- **Tóm tắt tin** có thêm `diem_xep`, `han_chua_ro`.
- **Hàm**: `app.doc.tomTatNhieu(ids)`, `app.doc.danhMuc`, `luuTin({tu_dan})`, `app.duyet.phien()`, `app.duyet.kho()`.
- **API**: `POST /api/tin/dan` có thể trả `luu_y`. `POST /api/tin/anh` trả 409 `can_dong_y` khi đang chọn không dùng AI mà người dùng chưa đồng ý gửi ảnh.
- **Ghép AI**: người dùng sửa tay > nguồn cho sẵn > AI (chữ phải có thật trong tin) > luật đoán.
- **Chép cả trang**: phần sau tiêu đề "Việc làm tương tự" bị bỏ khi đọc, chữ gốc vẫn lưu đủ.
- **Nạp lại dữ liệu**: nguồn hộp thư luôn bị tắt, chờ người dùng xem lại địa chỉ rồi tự bật.

## Giao diện
Xanh dương và trắng, chỉ có nền sáng. Nghĩa của từng màu và mọi biến ghi ở đầu `public/css/nen.css`; mỗi màn có tệp css riêng `man-<tên>.css`.
- Mỗi màn trả lời một câu hỏi và có một nút chính. Việc hiếm nằm trong thực đơn ba chấm, phần dài gấp lại.
- Nội dung nằm trong thẻ trắng (`.tam`). Trạng thái là nhãn tròn có chữ (`nhanTron`, `nhanKetTron`, `hanTron`), không dùng ký hiệu phải tra nghĩa.
- Trên màn hình gọi là "trang", trong mã và API là `nguon`; "việc đã làm" trong mã là kho `viec`.
- Phông Be Vietnam Pro nằm sẵn trong `public/phong`, không tải từ mạng.
