// Mỗi kỹ năng một bài làm nhỏ, xong là có thứ mở ra cho người phỏng vấn xem.
// Dữ liệu tự bịa thì phải ghi rõ là dữ liệu tự tạo. Chỗ học chỉ ghi khi chắc là có thật và miễn phí.

// [mã]: [tên bài, số giờ, [các bước], xong thì có gì]
const BAI = {
  excel: ['Bảng tính tồn kho an toàn cho 30 mã hàng', 5, [
    'Tạo một trang tính 30 mã hàng với bán trung bình mỗi ngày, độ dao động, số ngày chờ hàng. Ghi rõ đây là dữ liệu tự tạo.',
    'Thêm cột tồn kho an toàn = Z × độ lệch chuẩn × căn bậc hai của số ngày chờ, với Z lấy từ mức phục vụ bằng NORM.S.INV.',
    'Tính điểm đặt hàng, tô màu mã nào đang dưới mức đó bằng định dạng có điều kiện.',
    'Đổi mức phục vụ từ 90% lên 98% và ghi hai câu: tồn tăng bao nhiêu, có đáng không.',
  ], 'Một tệp Excel đổi được mức phục vụ, kèm hai câu nhận xét.'],
  excel_nang_cao: ['Bảng điều khiển mua hàng bằng Pivot và XLOOKUP', 5, [
    'Tạo 300 dòng đơn mua gồm ngày, nhà cung cấp, mã hàng, số lượng, đơn giá, ngày giao. Ghi rõ là dữ liệu tự tạo.',
    'Dùng XLOOKUP (hoặc INDEX và MATCH) lấy tên và nhóm hàng từ bảng danh mục riêng.',
    'Lập ba PivotTable: chi theo tháng, theo nhà cung cấp, tỷ lệ giao trễ. Gắn Slicer để lọc.',
    'Viết ba dòng: nhà cung cấp nào đáng chú ý nhất và vì sao.',
  ], 'Một tệp Excel có trang tổng hợp bấm lọc được.'],
  vba: ['Macro gộp báo cáo của nhiều tệp', 6, [
    'Tạo năm tệp Excel nhỏ cùng cột, coi như báo cáo kho của năm ngày.',
    'Ghi macro cho thao tác chép tay một tệp, mở mã ra đọc từng dòng.',
    'Sửa thành vòng lặp mở lần lượt mọi tệp trong thư mục và chép vào một bảng.',
    'Bấm giờ: làm tay mất bao lâu, chạy macro mất bao lâu.',
  ], 'Một tệp .xlsm chạy được và con số phút tiết kiệm được.'],
  power_query: ['Dọn dữ liệu bẩn bằng Power Query', 4, [
    'Tạo ba tệp CSV cùng loại nhưng lệch tên cột, ngày sai dạng, có dòng trùng.',
    'Trong Excel, vào Data, Get Data, lấy cả thư mục rồi gộp lại.',
    'Sửa kiểu ngày, bỏ dòng trùng, tách cột, đặt tên từng bước cho dễ đọc.',
    'Thêm một tệp thứ tư vào thư mục rồi bấm Refresh xem bảng có tự chạy không.',
  ], 'Một tệp Excel tự làm mới khi có tệp mới.'],
  power_bi: ['Dashboard giao hàng đúng hẹn (OTIF)', 8, [
    'Tạo bảng 500 đơn gồm ngày hẹn, ngày giao, số đặt, số giao, khách, kho. Ghi rõ là dữ liệu tự tạo.',
    'Trong Power BI Desktop (tải miễn phí), viết công thức DAX tính đơn vừa đúng ngày vừa đủ số.',
    'Vẽ OTIF theo tuần, theo kho và 10 khách bị trễ nhiều nhất, thêm bộ lọc theo tháng.',
    'Viết ba câu kết luận ở góc trang: chỗ nào tệ nhất, nên hỏi ai, làm gì trước.',
    'Kẹt chỗ nào thì xem bài Power BI miễn phí trên Microsoft Learn.',
  ], 'Một tệp .pbix và ảnh chụp trang dashboard để gắn vào CV.'],
  truc_quan: ['Trang theo dõi tồn kho bằng Looker Studio', 5, [
    'Tạo Google Sheets có 200 dòng nhập xuất kho, ghi rõ là dữ liệu tự tạo.',
    'Nối vào Looker Studio (miễn phí với tài khoản Google).',
    'Vẽ đúng ba hình: tồn theo nhóm hàng, mã sắp hết, vòng quay theo tháng.',
    'Đưa một người bạn xem 30 giây rồi hỏi họ hiểu gì. Sửa chỗ họ hiểu sai.',
  ], 'Một link dashboard mở được trên điện thoại.'],
  google_sheets: ['Bảng theo dõi đơn hàng dùng chung', 3, [
    'Lập bảng 50 đơn với cột trạng thái chọn từ danh sách có sẵn.',
    'Dùng QUERY để ra trang riêng cho từng trạng thái, FILTER cho đơn quá hẹn.',
    'Khoá các cột công thức để người khác không xoá nhầm.',
  ], 'Một link Google Sheets có trang tổng hợp tự cập nhật.'],
  powerpoint: ['Năm trang thuyết trình một đề xuất giảm tồn', 4, [
    'Chọn một bài tập hay đồ án bạn đã làm có số liệu.',
    'Viết tiêu đề mỗi trang thành một câu kết luận, không phải tên mục.',
    'Mỗi trang một hình hoặc một bảng, ghi nguồn số ở dưới.',
    'Tự nói trong năm phút, ghi âm, cắt trang nào nói thừa.',
  ], 'Một tệp 5 trang để mở khi phỏng vấn.'],
  van_phong: ['Bộ hồ sơ một chuyến nhập kho', 3, [
    'Soạn bằng Word một biên bản giao nhận có bảng và mục lục tự tạo.',
    'Lập bằng Excel danh sách hàng, cộng tổng và in vừa một trang A4.',
    'Trộn thư để ra 10 giấy báo giao hàng từ một danh sách.',
  ], 'Ba tệp gọn gàng, in ra được ngay.'],
  sql: ['Mười câu hỏi trên dữ liệu bán hàng', 8, [
    'Học phần SELECT, WHERE, JOIN, GROUP BY trên SQLBolt (miễn phí, làm ngay trong trình duyệt).',
    'Tạo cơ sở dữ liệu SQLite ba bảng: đơn hàng, sản phẩm, khách. Tự sinh 1.000 đơn và ghi rõ là dữ liệu tự tạo.',
    'Viết 10 câu hỏi như người quản lý kho hỏi, ví dụ mã nào 60 ngày không bán.',
    'Trả lời từng câu bằng một câu SQL, dán kết quả bên dưới.',
  ], 'Một tệp .sql có 10 câu hỏi, câu lệnh và kết quả.'],
  python: ['Dự báo nhu cầu 12 tháng bằng pandas', 8, [
    'Làm phần Python và Pandas trên Kaggle Learn (miễn phí) nếu chưa quen.',
    'Mở Google Colab, nạp một bảng doanh số theo tháng (dữ liệu mở hoặc tự tạo, ghi rõ).',
    'So ba cách: lặp lại tháng trước, trung bình trượt, san bằng mũ. Giữ 6 tháng cuối để chấm.',
    'Ghi sai số MAPE của từng cách và một câu chọn cách nào.',
  ], 'Một notebook chạy lại được, có bảng so sai số.'],
  r: ['Phân tích thời gian giao hàng bằng R', 6, [
    'Cài R và RStudio Desktop (đều miễn phí).',
    'Tạo 300 chuyến giao với tuyến, quãng đường, số phút. Ghi rõ là dữ liệu tự tạo.',
    'Vẽ biểu đồ hộp theo tuyến, chạy một hồi quy đơn giản xem quãng đường giải thích được bao nhiêu.',
    'Viết ba câu kết luận bằng lời thường.',
  ], 'Một báo cáo R Markdown xuất ra HTML.'],
  sap: ['Vẽ lại luồng mua hàng trong SAP', 5, [
    'Học bài nhập môn miễn phí trên learning.sap.com, phần mua hàng (procure to pay).',
    'Vẽ luồng yêu cầu mua, đơn mua, nhận hàng, hoá đơn. Ở mỗi bước ghi tên giao dịch hay gặp như ME51N, ME21N, MIGO, MIRO.',
    'Ghi mỗi bước cần dữ liệu gì và sai ở đâu thì kẹt cả luồng.',
    'Trong CV ghi "đã học luồng mua hàng trên SAP", không ghi là đã dùng.',
  ], 'Một trang sơ đồ luồng mua hàng, đủ để nói chuyện khi phỏng vấn.'],
  erp: ['Chạy thử một vòng mua, nhập, bán trên Odoo', 6, [
    'Đăng ký bản dùng thử của Odoo hoặc cài bản Community (mã nguồn mở, miễn phí).',
    'Tạo 5 sản phẩm, 2 nhà cung cấp, đặt mức tồn tối thiểu cho từng mã.',
    'Chạy đủ vòng: đơn mua, nhận hàng, đơn bán, xuất kho. Chụp màn hình từng bước.',
    'Ghi lại hai chỗ dễ nhập sai và hậu quả.',
  ], 'Một tài liệu 2 trang có ảnh từng bước.'],
  wms: ['Thiết kế luồng quét mã cho một kho nhỏ', 5, [
    'Vẽ mặt bằng kho giả định 100 ô, đặt mã vị trí theo dãy, kệ, tầng.',
    'Viết từng bước nhập, cất, lấy, đóng gói: ở bước nào quét mã gì.',
    'Lập bảng Excel mô phỏng: nhập mã hàng thì ra vị trí cất.',
    'Nêu ba lỗi hay gặp khi không quét mã.',
  ], 'Sơ đồ kho, bảng mã vị trí và luồng thao tác một trang.'],
  tms: ['Bảng xếp chuyến và tính cước', 5, [
    'Lập 40 điểm giao có khối lượng và khung giờ, 5 xe có tải trọng. Ghi rõ là dữ liệu tự tạo.',
    'Xếp tay một phương án, tính tỷ lệ đầy tải và cước mỗi kg.',
    'Xếp lại phương án thứ hai, so hai phương án bằng số.',
  ], 'Một tệp Excel có hai phương án và phần so sánh.'],
  hai_quan_dien_tu: ['Điền thử một tờ khai nhập khẩu', 5, [
    'Lấy một lô hàng giả định: hoá đơn, phiếu đóng gói, vận đơn.',
    'Tra mã HS và thuế trên cổng thông tin của Hải quan Việt Nam.',
    'Lập bảng đối chiếu từng ô của tờ khai lấy từ chứng từ nào.',
    'Ghi rõ đây là bài tập, chưa khai thật.',
  ], 'Bảng đối chiếu tờ khai và bộ chứng từ mẫu.'],
  autocad: ['Bản vẽ mặt bằng kho 500 m²', 7, [
    'Đăng ký bản AutoCAD cho sinh viên của Autodesk (miễn phí khi xác minh được là sinh viên).',
    'Vẽ kho 20 × 25 m với cửa nhập, cửa xuất, kệ, lối xe nâng rộng khoảng 3 m.',
    'Chia lớp nét, ghi kích thước, xuất PDF khổ A3.',
  ], 'Một bản vẽ PDF có kích thước.'],
  minitab: ['Phân tích năng lực một công đoạn', 5, [
    'Đo hoặc tự tạo 100 giá trị kích thước, chia thành 20 nhóm. Ghi rõ nguồn.',
    'Vẽ biểu đồ kiểm soát X-bar R và tính Cp, Cpk (bản dùng thử Minitab hoặc làm bằng Excel).',
    'Kết luận: công đoạn có ổn định không, có đạt yêu cầu không.',
  ], 'Một trang phân tích có biểu đồ và kết luận.'],
  mo_phong: ['Mô phỏng một quầy đóng gói', 8, [
    'Cài AnyLogic PLE (miễn phí cho việc học) hoặc dùng thư viện SimPy của Python.',
    'Dựng mô hình: đơn đến, chờ, đóng gói, ra. Chọn thời gian đến và thời gian làm.',
    'Chạy với 2, 3 và 4 người, mỗi trường hợp 20 lần.',
    'So thời gian chờ trung bình và chọn số người hợp lý.',
  ], 'Mô hình chạy được và bảng so ba phương án.'],
  ms_project: ['Kế hoạch chuyển kho trong 6 tuần', 4, [
    'Liệt kê 20 đầu việc của một lần chuyển kho, ghi việc nào phải xong trước.',
    'Vẽ biểu đồ Gantt trong MS Project, Trello hoặc Excel, tìm đường găng.',
    'Thử cho một việc trễ 3 ngày và ghi cả dự án trễ bao nhiêu.',
  ], 'Một biểu đồ Gantt và ghi chú về đường găng.'],
  visio: ['Sơ đồ quy trình nhập kho', 3, [
    'Mở draw.io (miễn phí, chạy trong trình duyệt).',
    'Vẽ quy trình nhập kho theo làn: nhà cung cấp, bảo vệ, thủ kho, kế toán.',
    'Đánh dấu chỗ chờ lâu nhất và đề xuất một thay đổi.',
  ], 'Một sơ đồ trước và một sơ đồ sau.'],
  canva: ['Tờ hướng dẫn an toàn dán ở kho', 2, [
    'Chọn một quy tắc cụ thể, ví dụ xếp hàng không quá vạch.',
    'Làm một tờ A4 đọc được từ xa hai mét, tối đa 25 chữ.',
    'Xuất PDF và in thử đen trắng xem còn rõ không.',
  ], 'Một tờ A4 in được.'],
  ai_tool: ['Dùng AI dọn một danh sách hàng, có kiểm lại', 3, [
    'Tạo 100 tên hàng viết lộn xộn, tự bạn ghi trước nhóm đúng của từng dòng.',
    'Nhờ AI xếp nhóm, ghi lại đúng câu lệnh bạn dùng.',
    'Đếm AI đúng bao nhiêu trên 100, xem sai kiểu gì.',
    'Viết quy tắc kiểm lại để lần sau không lọt lỗi đó.',
  ], 'Bảng đối chiếu và câu lệnh dùng lại được.'],
  tu_dong_hoa: ['Tự gửi nhắc khi hàng sắp hết', 5, [
    'Lập Google Sheets 30 mã với tồn hiện tại và mức tối thiểu.',
    'Viết Apps Script lọc mã dưới mức và gửi một thư tổng hợp cho chính bạn.',
    'Đặt lịch chạy mỗi sáng, thử thêm trường hợp không có mã nào thì không gửi.',
  ], 'Một bảng tính tự gửi thư và đoạn mã có ghi chú.'],

  kien_thuc_sc: ['Vẽ chuỗi cung ứng của một món đồ quanh bạn', 4, [
    'Chọn một món thật, ví dụ chai nước hoặc đôi giày.',
    'Tìm hiểu nguyên liệu, nơi làm, kho, nơi bán. Ghi nguồn cho từng ý, chỗ nào đoán thì ghi là đoán.',
    'Vẽ dòng hàng, dòng tiền, dòng thông tin trên một trang.',
    'Chỉ ra điểm dễ đứt nhất và một cách giảm rủi ro.',
  ], 'Một trang sơ đồ có nguồn.'],
  du_bao: ['So ba cách dự báo cho 5 mã hàng', 6, [
    'Lấy hoặc tự tạo 24 tháng doanh số của 5 mã có kiểu khác nhau: đều, có mùa, thất thường.',
    'Dự báo bằng trung bình trượt, san bằng mũ và Holt-Winters trong Excel.',
    'Giữ 6 tháng cuối để tính MAPE và độ lệch.',
    'Ghi mã nào hợp cách nào, vì sao không dùng một cách cho tất cả.',
  ], 'Một tệp Excel có bảng sai số và kết luận theo từng mã.'],
  ke_hoach_sx: ['Lịch sản xuất 4 tuần cho 6 mã hàng', 6, [
    'Cho sẵn nhu cầu tuần, năng lực máy, thời gian đổi mã. Ghi rõ là số giả định.',
    'Lập lịch chính (MPS) trong Excel, kiểm tuần nào quá tải.',
    'Đổi thứ tự mã để giảm thời gian đổi khuôn, so trước và sau.',
  ], 'Lịch 4 tuần và con số giờ đổi mã giảm được.'],
  mrp: ['Bảng MRP cho một chiếc ghế', 5, [
    'Vẽ cây vật tư (BOM) hai cấp: ghế, khung, ốc, đệm.',
    'Lập bảng nhu cầu gộp, tồn có sẵn, đang về, nhu cầu ròng, lệnh đặt theo từng tuần.',
    'Cho nhà cung cấp ốc trễ một tuần và xem đơn nào bị ảnh hưởng.',
  ], 'Một tệp Excel tự tính lại khi đổi nhu cầu.'],
  ton_kho: ['Phân loại ABC-XYZ cho 100 mã', 5, [
    'Tạo 100 mã với giá, lượng bán 12 tháng. Ghi rõ là dữ liệu tự tạo.',
    'Xếp ABC theo giá trị, XYZ theo độ dao động.',
    'Đề xuất cách đặt hàng khác nhau cho nhóm AX và nhóm CZ.',
    'Tính số ngày tồn trước và sau đề xuất.',
  ], 'Một ma trận 9 ô và đề xuất cho từng nhóm.'],
  sop: ['Một vòng họp S&OP thu nhỏ', 5, [
    'Lập bảng 6 tháng: dự báo bán, năng lực sản xuất, tồn dự kiến.',
    'Tìm tháng thiếu hàng, đưa hai phương án (làm trước hoặc thuê ngoài) kèm chi phí.',
    'Viết biên bản nửa trang: chọn phương án nào, ai làm gì.',
  ], 'Bảng cân đối 6 tháng và biên bản quyết định.'],
  mua_hang: ['Hồ sơ mua một món hàng từ đầu tới cuối', 5, [
    'Chọn món thật dễ hỏi giá, ví dụ thùng carton.',
    'Viết yêu cầu kỹ thuật một trang, lấy giá công khai của 3 nơi.',
    'So giá, thời gian giao, điều kiện thanh toán, chọn một nơi.',
    'Soạn đơn mua (PO) mẫu cho nơi đó.',
  ], 'Bộ 3 tờ: yêu cầu kỹ thuật, bảng so, đơn mua mẫu.'],
  nha_cung_cap: ['Chấm điểm 3 nhà cung cấp', 4, [
    'Chọn 3 nhà cung cấp có thật cho cùng một mặt hàng, chỉ dùng thông tin công khai và ghi nguồn.',
    'Đặt 5 tiêu chí với trọng số: giá, chất lượng, giao hàng, năng lực, thanh toán.',
    'Chấm điểm, rồi đổi trọng số xem kết quả có lật không.',
    'Viết nửa trang đề xuất và thứ cần hỏi thêm trước khi chọn.',
  ], 'Bảng chấm điểm và đề xuất nửa trang.'],
  bao_gia: ['Bảng so sánh báo giá quy về cùng điều kiện', 4, [
    'Soạn một thư hỏi giá (RFQ) đủ quy cách, số lượng, nơi giao, hạn trả lời.',
    'Lập 3 báo giá giả định khác nhau về điều kiện giao và thanh toán.',
    'Quy cả ba về giá giao tận kho, cộng cước, thuế, chi phí trả chậm.',
    'Chỉ ra vì sao nơi rẻ nhất trên giấy chưa chắc rẻ nhất.',
  ], 'Thư hỏi giá mẫu và bảng so giá đã quy đổi.'],
  don_mua: ['Bảng theo dõi đơn mua', 3, [
    'Lập 40 đơn mua với ngày đặt, ngày hẹn, số đặt, số đã nhận.',
    'Tự tính đơn trễ, đơn giao thiếu, tô màu theo mức gấp.',
    'Viết sẵn thư nhắc nhà cung cấp cho đơn trễ, tiếng Việt và tiếng Anh.',
  ], 'Bảng theo dõi và hai thư mẫu.'],
  hop_dong: ['Danh sách kiểm một hợp đồng mua bán', 4, [
    'Tìm một mẫu hợp đồng mua bán hàng hoá công khai và đọc hết.',
    'Tóm mỗi điều khoản thành một câu dễ hiểu.',
    'Lập danh sách kiểm: giao hàng, thanh toán, phạt, bảo hành, chấm dứt.',
    'Đánh dấu 3 chỗ bên mua dễ thiệt.',
  ], 'Một trang danh sách kiểm dùng lại được.'],
  kho_van: ['Đo và cải thiện đường đi lấy hàng', 5, [
    'Vẽ một kho 60 ô và 20 đơn hàng, mỗi đơn 4 mã. Ghi rõ là giả định.',
    'Tính quãng đường lấy hàng khi xếp ngẫu nhiên.',
    'Đưa hàng chạy nhanh về gần cửa rồi tính lại.',
    'Viết hai câu: giảm bao nhiêu, đổi lại phải làm gì.',
  ], 'Sơ đồ trước, sau và số mét giảm được.'],
  van_tai: ['So xe tải, tàu hoả và tàu biển cho một tuyến', 4, [
    'Chọn tuyến TP.HCM đi Hà Nội, một lô 5 tấn.',
    'Tìm giá cước công khai, thời gian, rủi ro cho từng cách. Ghi nguồn và ngày tra.',
    'Tính cả chi phí hàng nằm trên đường.',
    'Chọn cho hai trường hợp: hàng gấp và hàng không gấp.',
  ], 'Bảng so một trang có nguồn.'],
  xnk: ['Kế hoạch nhập một container 20 feet', 6, [
    'Chọn mặt hàng và nước xuất, tra mã HS, thuế, giấy phép cần có.',
    'Vẽ dòng thời gian từ đặt hàng tới kho, ghi ai làm bước nào.',
    'Tính giá về tới kho: hàng, cước, bảo hiểm, thuế, phí tại cảng.',
    'Ghi ba chỗ dễ trễ và cách phòng.',
  ], 'Dòng thời gian và bảng tính giá về kho.'],
  chung_tu: ['Lập bộ chứng từ khớp nhau cho một lô hàng', 4, [
    'Soạn hoá đơn thương mại, phiếu đóng gói và hướng dẫn làm vận đơn cho cùng một lô giả định.',
    'Đối chiếu từng ô: tên hàng, số kiện, trọng lượng, điều kiện giao.',
    'Cố ý sửa sai 3 chỗ, nhờ bạn học tìm, ghi lại danh sách kiểm.',
  ], 'Bộ 3 chứng từ mẫu và danh sách kiểm chéo.'],
  hai_quan: ['Sơ đồ thông quan luồng xanh, vàng, đỏ', 4, [
    'Đọc phần thủ tục trên cổng thông tin của Hải quan Việt Nam.',
    'Vẽ các bước từ khai tới lấy hàng, tách ba luồng.',
    'Ở mỗi bước ghi giấy tờ cần có và ai giữ.',
  ], 'Một sơ đồ một trang có dẫn văn bản.'],
  incoterms: ['Bảng Incoterms 2020 của riêng bạn', 3, [
    'Lập bảng 11 điều kiện, mỗi dòng: ai thuê tàu, ai mua bảo hiểm, rủi ro chuyển ở đâu.',
    'Lấy một lô hàng và tính bên mua trả gì khi mua EXW, FOB, CIF, DDP.',
    'Tự đặt 5 câu hỏi tình huống và trả lời.',
  ], 'Một bảng tra và ví dụ tính bốn điều kiện.'],
  phan_tich_dl: ['Tìm nguyên nhân giao trễ trong 500 đơn', 6, [
    'Tạo hoặc tải một bảng đơn giao có ngày hẹn, ngày giao, tuyến, kho, hãng xe. Ghi rõ nguồn.',
    'Dọn dữ liệu, ghi lại đã bỏ bao nhiêu dòng và vì sao.',
    'Cắt theo từng chiều, vẽ biểu đồ Pareto nguyên nhân.',
    'Viết một trang: thấy gì, chắc tới đâu, nên làm gì.',
  ], 'Tệp phân tích và báo cáo một trang.'],
  bao_cao: ['Báo cáo tuần của một kho, gói trong một trang', 3, [
    'Chọn 5 chỉ số: nhập, xuất, tồn, đơn trễ, hàng hỏng.',
    'Lập mẫu một trang, số tự lấy từ trang dữ liệu.',
    'Viết hai câu nhận xét và một việc cần người quyết.',
  ], 'Mẫu báo cáo đổi dữ liệu là dùng được.'],
  chi_phi: ['Tính tổng chi phí sở hữu của hai loại xe nâng', 4, [
    'Tìm giá, điện hoặc dầu, bảo trì của hai loại. Ghi nguồn, chỗ giả định thì ghi rõ.',
    'Tính chi phí 5 năm cho mỗi loại.',
    'Đổi số giờ chạy mỗi ngày, tìm điểm hai loại bằng nhau.',
  ], 'Bảng tính có điểm hoà vốn.'],
  master_data: ['Dọn một danh mục vật tư 200 dòng', 4, [
    'Tạo 200 dòng vật tư có tên trùng, đơn vị lệch, thiếu mã.',
    'Viết quy tắc đặt mã và đặt tên trên nửa trang.',
    'Dọn theo quy tắc, đếm số dòng trùng, số dòng sửa.',
    'Thêm kiểm tra để dòng mới sai quy tắc bị báo ngay.',
  ], 'Danh mục sạch, bản quy tắc và số lỗi đã sửa.'],
  lean: ['Một lần 5S có ảnh trước và sau', 4, [
    'Chọn một góc thật: bàn học, tủ dụng cụ của phòng thí nghiệm, kệ hàng nhà quen.',
    'Chụp ảnh, bấm giờ tìm 5 món.',
    'Làm đủ 5 bước, dán nhãn chỗ để.',
    'Một tuần sau bấm giờ lại.',
  ], 'Ảnh trước, sau và số giây giảm được.'],
  six_sigma: ['Một vòng DMAIC nhỏ', 6, [
    'Chọn việc lặp lại hay lỗi, ví dụ đi trễ hoặc đơn in sai.',
    'Đo 30 lần, ghi tỷ lệ lỗi.',
    'Vẽ xương cá và Pareto, chọn một nguyên nhân để sửa.',
    'Đo lại 30 lần, nói thẳng có khá hơn không.',
  ], 'Báo cáo 2 trang đủ 5 bước.'],
  chat_luong: ['Phiếu kiểm hàng nhập theo AQL', 4, [
    'Chọn một mặt hàng, viết 6 điểm kiểm và ảnh thế nào là đạt.',
    'Tra bảng lấy mẫu theo ISO 2859-1 cho lô 1.200 cái.',
    'Kiểm thử 20 món thật cùng loại quanh bạn, điền phiếu.',
    'Vẽ Pareto lỗi.',
  ], 'Phiếu kiểm đã điền và biểu đồ lỗi.'],
  cai_tien: ['Rút ngắn một quy trình bạn đang làm', 4, [
    'Chọn việc thật ở trường, câu lạc bộ hoặc chỗ làm thêm.',
    'Vẽ quy trình hiện tại, bấm giờ từng bước, đánh dấu bước chờ.',
    'Bỏ hoặc gộp ít nhất một bước rồi làm thử.',
    'So thời gian trước và sau.',
  ], 'Hai sơ đồ và số phút giảm được.'],
  ie: ['Bấm giờ và cân bằng một công đoạn', 5, [
    'Chọn việc có 5 tới 8 thao tác, ví dụ đóng gói quà.',
    'Quay video, bấm giờ 10 lần, tính thời gian chuẩn có cộng hao phí.',
    'Chia thao tác cho 3 người, tính hiệu suất chuyền.',
    'Đổi cách chia và so lại.',
  ], 'Bảng thời gian chuẩn và biểu đồ cân bằng chuyền.'],
  toi_uu: ['Bài toán xếp tuyến 15 điểm giao', 7, [
    'Lấy 15 địa điểm công cộng trong thành phố, lập bảng khoảng cách.',
    'Giải bằng Excel Solver hoặc thư viện OR-Tools của Google (miễn phí).',
    'So với tuyến bạn xếp tay.',
    'Thêm giới hạn tải trọng và giải lại.',
  ], 'Tệp giải được và số km giảm so với xếp tay.'],
  quan_ly_da: ['Hồ sơ một dự án nhỏ', 4, [
    'Lấy một đồ án nhóm đã làm.',
    'Viết lại mục tiêu, phạm vi, danh sách việc, người chịu trách nhiệm trên một trang.',
    'Lập bảng rủi ro 5 dòng, ghi cái nào đã xảy ra thật.',
    'Viết ba điều lần sau làm khác.',
  ], 'Bộ 3 trang: kế hoạch, rủi ro, rút kinh nghiệm.'],
  ke_toan: ['Theo một lô hàng qua sổ sách', 4, [
    'Cho một lô mua 100 cái, bán 70 cái.',
    'Ghi các bút toán mua, nhập kho, bán, giá vốn.',
    'Tính giá vốn theo FIFO và bình quân, so lãi gộp.',
  ], 'Một tệp Excel có hai cách tính và phần giải thích.'],
  nghien_cuu: ['Khảo sát giá một mặt hàng ở 10 nơi', 4, [
    'Chọn mặt hàng, ghi trước câu hỏi cần trả lời.',
    'Thu giá, quy cách, thời gian giao từ 10 nơi công khai. Ghi ngày và nguồn.',
    'Vẽ khoảng giá, giải thích chỗ chênh.',
  ], 'Báo cáo một trang có bảng nguồn.'],
  tmdt: ['Theo dõi tồn cho một gian hàng 20 mã', 4, [
    'Chọn 20 mã của một gian hàng công khai, ghi giá và lượng bán hiện trên trang trong 7 ngày.',
    'Ước lượng tốc độ bán, ghi rõ là ước lượng.',
    'Tính nên nhập bao nhiêu cho đợt giảm giá sắp tới.',
  ], 'Bảng theo dõi 7 ngày và đề xuất nhập hàng.'],
  cskh: ['Bộ trả lời khi giao hàng trễ', 3, [
    'Liệt kê 5 tình huống trễ hay gặp.',
    'Viết câu trả lời cho từng tình huống: nói thật, nêu thời hạn, nêu cách bù.',
    'Nhờ một người đóng vai khách khó tính và sửa lại.',
  ], 'Một trang mẫu trả lời.'],
  an_toan: ['Phiếu đánh giá rủi ro một khu làm việc', 3, [
    'Chọn một khu thật được phép vào, ví dụ phòng thí nghiệm.',
    'Ghi 8 mối nguy, chấm khả năng và mức nặng từ 1 tới 5.',
    'Đề xuất cách giảm cho 3 mối cao nhất.',
  ], 'Phiếu đánh giá một trang có ảnh.'],

  tieng_anh: ['Ba thư công việc và một đoạn tự giới thiệu', 5, [
    'Viết ba thư ngắn: hỏi giá, nhắc giao trễ, báo thiếu hàng.',
    'Nhờ người giỏi hơn hoặc công cụ sửa lỗi, chép lại chỗ sai của mình.',
    'Ghi âm 90 giây kể một đồ án bằng tiếng Anh, nghe lại và nói lại lần hai.',
    'Có điểm TOEIC hay IELTS thì ghi luôn điểm và ngày thi vào phần CV.',
  ], 'Ba thư mẫu và một bản ghi âm nghe được.'],
  tieng_trung: ['Bảng 60 từ mua hàng và một hội thoại hỏi giá', 8, [
    'Lập bảng 60 từ hay gặp: báo giá, số lượng tối thiểu, thời gian giao, mẫu.',
    'Viết một đoạn hỏi giá 8 câu, nhờ người biết tiếng sửa.',
    'Ghi âm lại đoạn đó.',
    'Trong CV ghi đúng mức đang có, ví dụ "đang học, HSK 2".',
  ], 'Bảng từ và bản ghi âm.'],
};
const NGON_NGU = { tieng_nhat: 'tiếng Nhật', tieng_han: 'tiếng Hàn', tieng_duc: 'tiếng Đức', tieng_phap: 'tiếng Pháp', tieng_thai: 'tiếng Thái' };
for (const [id, ten] of Object.entries(NGON_NGU)) {
  BAI[id] = [`Đoạn tự giới thiệu và 40 từ công việc bằng ${ten}`, 8, [
    'Lập bảng 40 từ về kho, giao hàng, mua hàng.',
    `Viết 6 câu tự giới thiệu bằng ${ten}, nhờ người biết tiếng sửa.`,
    'Ghi âm lại. Trong CV ghi đúng mức đang có, đừng ghi quá.',
  ], 'Bảng từ và bản ghi âm.'];
}

const CO_ROI = {
  chua_ghi: (ten) => ({ ten: `Ghi lại một lần bạn đã dùng ${ten}`, gio: 1, buoc: ['Nhớ lại đồ án, bài tập lớn hay chỗ làm thêm nào có dùng tới.', 'Ghi một việc vào phần CV: làm gì, bao nhiêu dòng dữ liệu hay bao nhiêu mã, kết quả ra sao.', 'Còn giữ tệp thì ghi luôn nó nằm ở đâu.'], ra_gi: 'Một việc có thật ở phần CV, dùng được cho CV và thư.' }),
  chua_chung_minh: (ten) => ({ ten: `Kiếm thứ mở ra xem được cho ${ten}`, gio: 1, buoc: ['Tìm lại tệp, ảnh chụp, slide hoặc báo cáo của việc đã ghi.', 'Bỏ thông tin riêng của người khác rồi để vào một thư mục hay một link.', 'Sửa việc đó ở phần CV: thêm một con số có thật và chỗ mở ra xem.'], ra_gi: 'Một link hoặc tệp đưa ra được khi phỏng vấn.' }),
};

/** Bài cho một kỹ năng. @returns {{ten, gio, buoc: string[], ra_gi}|null} */
export function bai(id) {
  const b = Object.hasOwn(BAI, id) ? BAI[id] : null;
  return b && { ten: b[0], gio: b[1], buoc: b[2], ra_gi: b[3] };
}
/** Đã có kỹ năng nhưng thiếu ghi chép hay bằng chứng: việc cần làm nhẹ hơn hẳn. */
export const baiCho = (kieu, id, ten) => (kieu === 'chua_tung' ? bai(id) : (CO_ROI[kieu]?.(ten) ?? null));
