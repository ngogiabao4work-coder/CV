// Danh mục kỹ năng cho thực tập chuỗi cung ứng, và bộ tìm kỹ năng trong chữ.
// Cách viết: ghi có dấu; chữ không dấu và viết hoa/thường tự khớp. Dấu ! ở đầu nghĩa là phải VIẾT HOA (tránh "PO", "R", "QC" khớp nhầm).
import { gap } from './cau.js';

// [id, tên hiện ra, nhóm, cách viết, có cái này thì coi như có luôn...]
const BANG = [
  // Công cụ
  ['excel', 'Excel', 'cong_cu', ['excel', 'ms excel', 'microsoft excel', 'bảng tính excel', 'excell'], ['van_phong']],
  ['excel_nang_cao', 'Excel nâng cao (pivot, tra cứu)', 'cong_cu', ['pivot', 'pivot table', 'pivot tables', 'pivottable', 'vlookup', 'xlookup', 'hlookup', 'index match', 'sumif', 'sumifs', 'hàm excel', 'excel nâng cao', 'advanced excel', 'excel advanced', 'advanced ms excel', 'advanced microsoft excel', 'excel formulas', 'excel functions'], ['excel', 'van_phong']],
  ['vba', 'VBA / Macro', 'cong_cu', ['vba', 'excel macro', 'excel macros', 'macro excel', 'viết macro', '!Macro', '!Macros'], ['excel', 'van_phong']],
  ['power_query', 'Power Query', 'cong_cu', ['power query', 'powerquery', 'power pivot', 'powerpivot'], ['excel']],
  ['power_bi', 'Power BI', 'cong_cu', ['power bi', 'powerbi', 'pbi', 'ms power bi', 'microsoft power bi', '!DAX'], ['truc_quan']],
  ['truc_quan', 'Làm dashboard, biểu đồ', 'cong_cu', ['tableau', 'looker', 'looker studio', 'data studio', 'google data studio', 'qlik', 'qlikview', 'qlik sense', 'dashboard', 'dashboards', 'bi tools', 'bi tool', 'data visualization', 'data visualisation', 'trực quan hóa dữ liệu', 'trực quan dữ liệu', 'công cụ bi']],
  ['google_sheets', 'Google Sheets', 'cong_cu', ['google sheet', 'google sheets', 'gg sheet', 'gg sheets', 'ggsheet', 'google trang tính', 'spreadsheet', 'spreadsheets', 'google workspace', 'g suite', 'google suite', 'google docs']],
  ['powerpoint', 'PowerPoint', 'cong_cu', ['powerpoint', 'power point', 'ms powerpoint', 'microsoft powerpoint', '!PPT', 'làm slide', 'thiết kế slide'], ['van_phong']],
  ['van_phong', 'Tin học văn phòng (Word, Excel...)', 'cong_cu', ['ms office', 'microsoft office', 'office 365', 'microsoft 365', 'ms offices', 'microsoft offices', 'tin học văn phòng', 'vi tính văn phòng', 'phần mềm văn phòng', 'office skills', 'office software', 'ms word', 'microsoft word', 'word', 'outlook', 'microsoft suite', 'office suite', 'ms suite', 'công cụ văn phòng', 'kỹ năng văn phòng', 'kỹ năng tin học', 'tin học cơ bản', 'vi tính', 'computer skills', 'computer literacy', 'computer literate', 'computer proficiency', 'kỹ năng máy tính', 'msoffice', 'microsoft applications']],
  ['sql', 'SQL', 'cong_cu', ['sql', 'mysql', 'sql server', 'postgresql', 'bigquery', 'truy vấn sql', 'truy vấn dữ liệu']],
  ['python', 'Python', 'cong_cu', ['python', 'pandas']],
  ['r', 'R', 'cong_cu', ['!R', 'rstudio', 'r studio', 'r programming', 'ngôn ngữ r']],
  ['sap', 'SAP', 'cong_cu', ['sap', 'sap erp', 'sap mm', 'sap sd', 'sap hana', 'sap s 4hana', 's 4hana', 's4hana', 'sap b1', 'sap business one', 'sap ariba', 'ariba', 'phần mềm sap', 'hệ thống sap'], ['erp']],
  ['erp', 'Hệ thống ERP', 'cong_cu', ['erp', 'erp system', 'erp systems', 'hệ thống erp', 'phần mềm erp', 'oracle', 'oracle erp', 'netsuite', 'odoo', 'dynamics 365', 'microsoft dynamics', 'bravo', 'misa', 'fast accounting', 'infor', 'epicor']],
  ['wms', 'Phần mềm kho (WMS)', 'cong_cu', ['wms', 'warehouse management system', 'warehouse management systems', 'phần mềm quản lý kho', 'hệ thống quản lý kho', 'phần mềm kho']],
  ['tms', 'Phần mềm vận tải (TMS)', 'cong_cu', ['tms', 'transport management system', 'transportation management system', 'phần mềm quản lý vận tải', 'hệ thống quản lý vận tải']],
  ['hai_quan_dien_tu', 'Khai hải quan điện tử (ECUS, VNACCS)', 'cong_cu', ['ecus', 'ecus5', 'vnaccs', 'vnaccs vcis', 'hải quan điện tử', 'phần mềm khai báo hải quan', 'phần mềm hải quan'], ['hai_quan']],
  ['autocad', 'AutoCAD / vẽ kỹ thuật', 'cong_cu', ['autocad', 'auto cad', '!CAD', 'solidworks', 'sketchup', 'bản vẽ kỹ thuật', 'đọc bản vẽ', 'technical drawing', 'technical drawings']],
  ['minitab', 'Minitab / SPSS', 'cong_cu', ['minitab', 'spss', 'phần mềm thống kê', 'statistical software']],
  ['mo_phong', 'Mô phỏng (Arena, FlexSim...)', 'cong_cu', ['arena simulation', 'phần mềm arena', '!Arena', 'flexsim', 'anylogic', 'plant simulation', 'mô phỏng', 'simulation', 'simulation software']],
  ['ms_project', 'MS Project / công cụ quản lý việc', 'cong_cu', ['ms project', 'microsoft project', 'jira', 'trello', 'asana', 'clickup', 'gantt chart', 'biểu đồ gantt', 'sơ đồ gantt']],
  ['visio', 'Visio / vẽ sơ đồ', 'cong_cu', ['visio', 'ms visio', 'draw io', 'lucidchart']],
  ['canva', 'Canva, thiết kế', 'cong_cu', ['canva', 'photoshop', 'illustrator', 'adobe photoshop']],
  ['ai_tool', 'Dùng công cụ AI', 'cong_cu', ['chatgpt', 'chat gpt', 'ai tools', 'ai tool', 'công cụ ai', 'generative ai', 'genai', 'gen ai', 'copilot', 'ứng dụng ai', 'prompt engineering', 'gemini']],
  ['tu_dong_hoa', 'Tự động hoá (Power Automate, Apps Script)', 'cong_cu', ['power automate', 'power apps', 'powerapps', 'power platform', 'apps script', 'google apps script', 'google app script', 'rpa', 'uipath', 'n8n', 'zapier', 'tự động hóa quy trình', 'process automation']],

  // Kỹ năng cứng
  ['kien_thuc_sc', 'Kiến thức chuỗi cung ứng, logistics', 'cung', ['chuỗi cung ứng', 'quản lý chuỗi cung ứng', 'quản trị chuỗi cung ứng', 'supply chain', 'supply chain management', 'scm', 'logistics', 'nghiệp vụ logistics', 'logistic', 'supply chain operations']],
  ['du_bao', 'Dự báo nhu cầu', 'cung', ['dự báo nhu cầu', 'dự báo', 'demand planning', 'demand forecasting', 'demand forecast', 'forecasting', 'forecast', 'sales forecast', 'kế hoạch nhu cầu', 'hoạch định nhu cầu', 'forecasts', 'demand planner']],
  ['ke_hoach_sx', 'Kế hoạch sản xuất', 'cung', ['kế hoạch sản xuất', 'lập kế hoạch sản xuất', 'điều độ sản xuất', 'production planning', 'production plan', 'production schedule', 'production scheduling', 'master production schedule', 'supply planning', 'capacity planning', 'hoạch định sản xuất', '!PPC', 'theo dõi tiến độ sản xuất']],
  ['mrp', 'Hoạch định vật tư (MRP, BOM)', 'cung', ['mrp', 'material requirement planning', 'material requirements planning', 'material planning', 'materials planning', 'hoạch định vật tư', 'kế hoạch vật tư', 'hoạch định nguyên vật liệu', 'kế hoạch nguyên vật liệu', 'kế hoạch nguyên phụ liệu', 'bill of material', 'bill of materials', '!BOM', 'định mức nguyên vật liệu', 'định mức vật tư']],
  ['ton_kho', 'Quản lý tồn kho', 'cung', ['tồn kho', 'quản lý tồn kho', 'hàng tồn kho', 'inventory', 'inventory management', 'inventory control', 'stock control', 'stock management', 'inventory planning', 'nhập xuất tồn', 'xuất nhập tồn', 'kiểm kê', 'kiểm kê hàng hóa', 'cycle count', 'stocktake', 'stock take', 'safety stock', 'replenishment', 'fifo', 'reorder point']],
  ['sop', 'S&OP', 'cung', ['s&op', 'sales and operations planning', 'sales operations planning', 'sales & operations planning', '!IBP']],
  ['mua_hang', 'Nghiệp vụ mua hàng', 'cung', ['mua hàng', 'thu mua', 'nghiệp vụ mua hàng', 'quy trình mua hàng', 'purchasing', 'procurement', 'purchasing process', 'procurement process', 'cung ứng vật tư', 'mua sắm']],
  ['nha_cung_cap', 'Tìm và đánh giá nhà cung cấp', 'cung', ['nhà cung cấp', 'đánh giá nhà cung cấp', 'tìm kiếm nhà cung cấp', 'quản lý nhà cung cấp', 'làm việc với nhà cung cấp', 'supplier', 'suppliers', 'vendor', 'vendors', 'supplier management', 'vendor management', 'supplier evaluation', 'sourcing', 'strategic sourcing', '!NCC']],
  ['bao_gia', 'Hỏi giá, so sánh báo giá', 'cung', ['báo giá', 'hỏi giá', 'so sánh giá', 'so sánh báo giá', 'rfq', 'rfqs', 'quotation', 'quotations', 'request for quotation', 'price comparison', 'đấu thầu', 'bidding', 'tender', 'rfp']],
  ['don_mua', 'Xử lý đơn hàng (PO, PR)', 'cung', ['!PO', '!POs', '!PO/PR', '!PR/PO', 'đơn mua hàng', 'đơn đặt hàng', 'purchase order', 'purchase orders', 'purchase requisition', 'moq', 'theo dõi đơn hàng', 'xử lý đơn hàng', 'order processing', 'order fulfillment', 'order fulfilment', 'order management', 'quản lý đơn hàng', 'theo dõi tiến độ đơn hàng']],
  ['hop_dong', 'Hợp đồng, hồ sơ thanh toán', 'cung', ['soạn hợp đồng', 'soạn thảo hợp đồng', 'quản lý hợp đồng', 'contract management', 'theo dõi hợp đồng', 'hồ sơ thanh toán', 'đề nghị thanh toán', 'payment documents', 'theo dõi công nợ', 'công nợ', 'invoice', 'invoices', 'hóa đơn']],
  ['kho_van', 'Vận hành kho', 'cung', ['quản lý kho', 'vận hành kho', 'nghiệp vụ kho', 'kho vận', 'kho bãi', 'kho hàng', 'sắp xếp kho', 'warehouse', 'warehousing', 'warehouse operations', 'warehouse management', 'soạn hàng', 'nhập kho', 'xuất kho', 'xuất nhập kho', 'nhập xuất kho', 'trung tâm phân phối']],
  ['van_tai', 'Vận tải, giao hàng', 'cung', ['vận tải', 'điều phối vận tải', 'vận chuyển', 'giao nhận', 'điều phối giao hàng', 'transportation', 'transport', 'freight', 'freight forwarding', 'forwarding', 'forwarder', 'shipping', 'shipment', 'shipments', 'last mile', 'điều xe', 'điều phối xe', 'cước vận chuyển', 'vận tải quốc tế']],
  ['xnk', 'Xuất nhập khẩu', 'cung', ['xuất nhập khẩu', 'xuất khẩu', 'nhập khẩu', 'nghiệp vụ xuất nhập khẩu', 'import export', 'import and export', 'export import', 'xnk', 'ngoại thương', 'nghiệp vụ ngoại thương', 'import', 'export', 'thanh toán quốc tế']],
  ['chung_tu', 'Chứng từ xuất nhập khẩu', 'cung', ['chứng từ', 'bộ chứng từ', 'chứng từ xuất nhập khẩu', 'chứng từ xnk', 'làm chứng từ', 'shipping documents', 'shipping document', 'import export documents', 'bill of lading', 'packing list', 'commercial invoice', 'certificate of origin', '!C/O', 'air waybill', 'documentation', 'manifest']],
  ['hai_quan', 'Thủ tục hải quan', 'cung', ['hải quan', 'thủ tục hải quan', 'khai báo hải quan', 'khai hải quan', 'thông quan', 'customs', 'customs clearance', 'customs declaration', 'hs code', 'mã hs', 'áp mã hs']],
  ['incoterms', 'Incoterms', 'cung', ['incoterms', 'incoterm', 'incoterms 2020']],
  ['phan_tich_dl', 'Phân tích dữ liệu', 'cung', ['phân tích dữ liệu', 'phân tích số liệu', 'xử lý dữ liệu', 'xử lý số liệu', 'tổng hợp số liệu', 'tổng hợp dữ liệu', 'data analysis', 'data analytics', 'analyze data', 'analyse data', 'analyzing data', 'data processing', 'data-driven', 'làm việc với số liệu', 'làm việc với dữ liệu', 'làm việc với con số', 'work with data', 'working with data', 'working with numbers', 'work with numbers', 'numerical skills', 'data skills', 'data management', 'nhạy bén với số liệu', 'nhạy bén với con số', 'nhạy với con số', 'tư duy số liệu']],
  ['bao_cao', 'Lập báo cáo', 'cung', ['lập báo cáo', 'làm báo cáo', 'viết báo cáo', 'báo cáo số liệu', 'tổng hợp báo cáo', 'kỹ năng báo cáo', 'reporting', 'reporting skills', 'prepare reports', 'preparing reports', 'report preparation', 'report writing']],
  ['chi_phi', 'Phân tích chi phí', 'cung', ['phân tích chi phí', 'tính giá thành', 'giá thành', 'cost analysis', 'cost saving', 'cost savings', 'cost reduction', 'tiết kiệm chi phí', 'tối ưu chi phí', 'giảm chi phí', 'kiểm soát chi phí', 'cost control', 'costing', 'cost optimization', 'cost breakdown']],
  ['master_data', 'Quản lý dữ liệu gốc, nhập liệu', 'cung', ['master data', 'dữ liệu gốc', 'nhập liệu', 'nhập dữ liệu', 'data entry', 'cập nhật dữ liệu', 'cập nhật số liệu', 'material master', 'item master', 'data input']],
  ['lean', 'Lean, 5S, Kaizen', 'cung', ['lean manufacturing', 'lean production', 'lean six sigma', '!Lean', '!LEAN', 'sản xuất tinh gọn', 'tinh gọn', '!5S', 'kaizen', 'kanban', 'cải tiến liên tục', 'continuous improvement', '!VSM', 'value stream mapping', 'just in time', '!JIT', '!OEE', '!TPM', '!TPS']],
  ['six_sigma', 'Six Sigma, thống kê chất lượng', 'cung', ['six sigma', '6 sigma', '6sigma', 'dmaic', '!SPC', 'statistical process control', 'yellow belt', 'green belt', '7 công cụ chất lượng', '7 qc tools']],
  ['chat_luong', 'Kiểm soát chất lượng (QC, QA, ISO)', 'cung', ['kiểm soát chất lượng', 'quản lý chất lượng', 'kiểm tra chất lượng', 'quality control', 'quality assurance', 'quality management', '!QC', '!QA', '!QA/QC', 'qa qc', 'iso', 'iso 9001', 'haccp', 'gmp', 'fssc']],
  ['cai_tien', 'Cải tiến, vẽ quy trình', 'cung', ['cải tiến quy trình', 'process improvement', 'process optimization', 'process mapping', 'tối ưu quy trình', 'tối ưu hóa quy trình', 'xây dựng quy trình', 'viết quy trình', 'sơ đồ quy trình', 'flowchart', 'lưu đồ', 'bpmn', '!SOP', '!SOPs', 'quy trình vận hành chuẩn', 'process excellence', 'operational excellence']],
  ['ie', 'Kỹ thuật công nghiệp (đo thời gian, cân bằng chuyền)', 'cung', ['time study', 'đo thời gian', 'bấm giờ', 'cân bằng chuyền', 'line balancing', 'bố trí mặt bằng', 'layout', 'factory layout', 'thao tác chuẩn', 'định mức lao động', 'standard time', 'work measurement', 'industrial engineering', 'motion study', 'năng suất lao động']],
  ['toi_uu', 'Tối ưu, vận trù học', 'cung', ['vận trù học', 'operations research', 'quy hoạch tuyến tính', 'linear programming', 'tối ưu tuyến đường', 'route optimization', 'optimization models', 'excel solver']],
  ['quan_ly_da', 'Quản lý dự án', 'cung', ['quản lý dự án', 'project management', 'điều phối dự án', 'project coordination', 'project planning']],
  ['ke_toan', 'Kế toán cơ bản', 'cung', ['kế toán', 'accounting', 'tài chính kế toán']],
  ['nghien_cuu', 'Nghiên cứu thị trường', 'cung', ['nghiên cứu thị trường', 'khảo sát thị trường', 'phân tích thị trường', 'market research', 'market analysis', 'khảo sát giá']],
  ['tmdt', 'Thương mại điện tử', 'cung', ['thương mại điện tử', 'e-commerce', 'ecommerce', 'sàn thương mại điện tử', 'sàn tmđt', 'tmđt', 'shopee', 'lazada', 'tiktok shop']],
  ['cskh', 'Chăm sóc khách hàng', 'cung', ['chăm sóc khách hàng', 'customer service', 'dịch vụ khách hàng', 'cskh', 'customer support']],
  ['an_toan', 'An toàn lao động', 'cung', ['an toàn lao động', '!HSE', '!EHS', 'pccc', 'occupational safety']],

  // Ngoại ngữ
  ['tieng_anh', 'Tiếng Anh', 'ngoai_ngu', ['tiếng anh', 'anh ngữ', 'anh văn', 'english', 'toeic', 'ielts', 'toefl', 'english communication', 'business english']],
  ['tieng_trung', 'Tiếng Trung', 'ngoai_ngu', ['tiếng trung', 'tiếng hoa', 'chinese', 'mandarin', 'hsk', 'hsk3', 'hsk4', 'hsk5', 'trung văn', 'hoa ngữ', 'tiếng trung quốc']],
  ['tieng_nhat', 'Tiếng Nhật', 'ngoai_ngu', ['tiếng nhật', 'japanese', 'jlpt', 'nhật ngữ', '!N1', '!N2', '!N3']],
  ['tieng_han', 'Tiếng Hàn', 'ngoai_ngu', ['tiếng hàn', 'korean', 'topik', 'hàn ngữ', 'tiếng hàn quốc']],
  ['tieng_duc', 'Tiếng Đức', 'ngoai_ngu', ['tiếng đức', 'german language', 'german', 'deutsch']],
  ['tieng_phap', 'Tiếng Pháp', 'ngoai_ngu', ['tiếng pháp', 'french']],
  ['tieng_thai', 'Tiếng Thái', 'ngoai_ngu', ['tiếng thái']],
  ['tieng_viet', 'Tiếng Việt', 'ngoai_ngu', ['tiếng việt', 'vietnamese']],

  // Mềm
  ['giao_tiep', 'Giao tiếp', 'mem', ['giao tiếp', 'kỹ năng giao tiếp', 'giao tiếp tốt', 'communication', 'communication skills', 'communicate', 'communicator', 'interpersonal', 'interpersonal skills']],
  ['nhom', 'Làm việc nhóm', 'mem', ['làm việc nhóm', 'làm việc theo nhóm', 'hoạt động nhóm', 'tinh thần đồng đội', 'teamwork', 'team work', 'team player', 'team spirit', 'work in a team', 'work in team', 'working in a team', 'collaborative', 'collaboration']],
  ['doc_lap', 'Làm việc độc lập, chủ động', 'mem', ['làm việc độc lập', 'chủ động', 'work independently', 'independently', 'proactive', 'self-motivated', 'self motivated', 'self-starter', 'tự giác', 'initiative', 'can-do attitude']],
  ['can_than', 'Cẩn thận, tỉ mỉ', 'mem', ['cẩn thận', 'tỉ mỉ', 'tỷ mỉ', 'chú ý chi tiết', 'chú ý đến chi tiết', 'chỉn chu', 'attention to detail', 'attention to details', 'detail-oriented', 'detail oriented', 'detailed-oriented', 'careful', 'meticulous', 'tính chính xác', 'accuracy', 'eye for detail']],
  ['ap_luc', 'Chịu áp lực', 'mem', ['chịu áp lực', 'chịu được áp lực', 'áp lực công việc', 'áp lực cao', 'dưới áp lực', 'under pressure', 'work under pressure', 'fast-paced', 'high pressure', 'tight deadlines']],
  ['trach_nhiem', 'Trách nhiệm, trung thực', 'mem', ['tinh thần trách nhiệm', 'có trách nhiệm', 'trách nhiệm cao', 'trung thực', 'responsible', 'sense of responsibility', 'honest', 'integrity', 'reliable', 'kỷ luật']],
  ['ham_hoc', 'Ham học hỏi', 'mem', ['ham học hỏi', 'học hỏi', 'cầu tiến', 'cầu thị', 'tinh thần học hỏi', 'eager to learn', 'willing to learn', 'willingness to learn', 'fast learner', 'quick learner', 'desire to learn', 'learning attitude', 'learning mindset', 'tiếp thu nhanh', 'ham học']],
  ['giai_quyet_vd', 'Giải quyết vấn đề', 'mem', ['giải quyết vấn đề', 'xử lý vấn đề', 'xử lý tình huống', 'problem solving', 'problem-solving', 'solve problems', 'troubleshooting']],
  ['tu_duy', 'Tư duy phân tích, logic', 'mem', ['tư duy phân tích', 'kỹ năng phân tích', 'khả năng phân tích', 'tư duy logic', 'tư duy phản biện', 'logic', 'analytical', 'analytical skills', 'analytical thinking', 'critical thinking', 'logical thinking', 'analytical mindset', 'tư duy hệ thống', 'phân tích tốt']],
  ['to_chuc', 'Sắp xếp công việc, thời gian', 'mem', ['quản lý thời gian', 'sắp xếp công việc', 'tổ chức công việc', 'time management', 'organizational skills', 'organisational skills', 'organization skills', 'organized', 'well-organized', 'planning skills', 'multitask', 'multi-task', 'multitasking', 'multi-tasking', 'prioritize', 'kỹ năng tổ chức', 'lập kế hoạch công việc']],
  ['thuyet_trinh', 'Thuyết trình', 'mem', ['thuyết trình', 'kỹ năng trình bày', 'presentation', 'presentation skills', 'presenting']],
  ['dam_phan', 'Đàm phán', 'mem', ['đàm phán', 'thương lượng', 'thương thảo', 'negotiation', 'negotiation skills', 'negotiate', 'negotiating', 'thuyết phục']],
  ['linh_hoat', 'Linh hoạt, thích nghi', 'mem', ['linh hoạt', 'thích nghi', 'nhanh nhẹn', 'năng động', 'adaptable', 'adaptability', 'flexible', 'flexibility', 'dynamic', 'hoạt bát', 'agile mindset', 'open-minded']],

  // Điều kiện đi kèm
  ['laptop', 'Có laptop riêng', 'dieu_kien', ['laptop cá nhân', 'có laptop', 'laptop riêng', 'own laptop', 'personal laptop', 'máy tính cá nhân', 'tự trang bị laptop', 'mang theo laptop']],
  ['xe_may', 'Có xe máy, bằng lái', 'dieu_kien', ['xe máy', 'có xe', 'bằng lái', 'bằng lái xe', 'driving license', 'phương tiện đi lại', 'motorbike', 'phương tiện cá nhân']],
  ['lam_ca', 'Làm ca, làm cuối tuần', 'dieu_kien', ['làm ca', 'xoay ca', 'theo ca', 'ca đêm', 'làm việc theo ca', 'night shift', 'shift work', 'tăng ca', 'overtime']],
  ['cong_tac', 'Đi công tác, đi nhà máy', 'dieu_kien', ['đi công tác', 'công tác xa', 'business trip', 'business trips', 'willing to travel', 'đi tỉnh']],
  ['suc_khoe', 'Sức khoẻ tốt', 'dieu_kien', ['sức khỏe tốt', 'có sức khỏe', 'good health', 'physically fit', 'bốc xếp', 'heavy lifting']],
];

export const DANH_MUC = BANG.map(([id, ten, nhom, cach_viet, keo_theo = []]) => ({ id, ten, nhom, cach_viet, keo_theo }));
const THEO_ID = new Map(DANH_MUC.map((k) => [k.id, k]));
export const kyNang = (id) => THEO_ID.get(id) ?? null;
export const tenKyNang = (id) => THEO_ID.get(id)?.ten ?? id;

const TU = /[a-z0-9+#]+/g;

/** Chữ ký có dấu của một từ, không phụ thuộc chỗ đặt dấu (hoá = hóa) và kỹ/kĩ. */
const nhoKy = new Map();
function chuKy(tu) {
  let k = nhoKy.get(tu);
  if (k === undefined) {
    const d = tu.toLowerCase().normalize('NFD');
    const dau = (d.match(/[\u0300-\u036f]/g) ?? []).sort().join('');
    k = d.replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/y/g, 'i') + '|' + dau + (d.includes('đ') ? 'đ' : '');
    if (nhoKy.size > 50_000) nhoKy.clear();
    nhoKy.set(tu, k);
  }
  return k;
}

// Tra cứu: chuỗi từ không dấu -> các cách viết. Không dùng biểu thức chính quy ghép dài nên tin 200.000 chữ vẫn chạy tuyến tính.
const TRA = new Map();
let DAI_NHAT = 1;
for (const k of DANH_MUC) {
  for (const v0 of k.cach_viet) {
    const hoa = v0.startsWith('!');
    const v = (hoa ? v0.slice(1) : v0).normalize('NFC');
    const tu = [...gap(v).matchAll(TU)].map((m) => ({ g: m[0], ky: chuKy(v.slice(m.index, m.index + m[0].length)) }));
    const khoaTra = tu.map((t) => t.g).join(' ').replace(/y/g, 'i');
    DAI_NHAT = Math.max(DAI_NHAT, tu.length);
    if (!TRA.has(khoaTra)) TRA.set(khoaTra, []);
    TRA.get(khoaTra).push({ id: k.id, hoa: hoa ? v : null, ky: tu.map((t) => t.ky) });
  }
}

const tap = (s) => new Set(s.split(' '));
const SAU_SAP = tap('xep toi het den nhap ra dien khai tot sang sua dat bay');
const TRUOC_SAP = tap('mem thong dung biet erp use using with in on system software module of excel tren va and');
const SAU_EXCEL = tap('in at as through beyond within your their academically professionally');
const TRUOC_EXCEL = tap('to you can will we who help must');
const CANH_R = tap('python sql sas stata spss matlab studio language programming ngu vba java');
const laThuong = (t) => t === t.toLowerCase();

// Chặn khớp nhầm. c: {t: chữ gốc đoạn khớp, truoc, sau: từ liền kề không dấu, cau: cả câu không dấu, vet: đoạn ngay trước}
const CHAN = {
  sap: (c) => !SAU_SAP.has(c.sau) && (c.t !== 'sap' || TRUOC_SAP.has(c.truoc) || /^(?:erp|hana|mm|sd|b1|s4|system)$/.test(c.sau)),
  excel: (c) => {
    if (c.t === 'excel') return !SAU_EXCEL.has(c.sau) && !TRUOC_EXCEL.has(c.truoc);
    return !(c.t === 'Excel' && c.truoc === '' && (c.sau === 'at' || c.sau === 'in'));
  },
  r: (c) => c.t !== 'R' || CANH_R.has(c.truoc) || CANH_R.has(c.sau),
  van_phong: (c) => {
    if (/^word$/i.test(c.t)) return laThuong(c.t) ? /excel|power ?point/.test(c.cau) : /excel|power ?point|office|outlook/.test(c.cau);
    if (/^outlook$/i.test(c.t)) return !laThuong(c.t) && /excel|word|office|mail|teams/.test(c.cau);
    return true;
  },
  don_mua: (c) => !(/^POs?$/.test(c.t) && /product owner|p\.?o\.? ?box/.test(c.cau)),
  mua_hang: (c) => c.truoc !== 'khach' && c.truoc !== 'nguoi',
  van_tai: (c) => !(/^transport$/i.test(c.t) && /allowance|own|personal|public/.test(c.truoc + ' ' + c.sau)),
  xnk: (c) => !(/^(?:import|export)$/i.test(c.t) && /(?:data|file|excel|report)/.test(c.sau + ' ' + c.truoc)),
  bao_cao: (c) => !/^(?:thuc|tot)$/.test(c.sau) && !(/^reporting$/i.test(c.t) && c.sau === 'to'),
  chat_luong: (c) => !(/^qc$/i.test(c.t) && /quang cao/.test(c.cau)),
  chung_tu: (c) => !(/^documentation$/i.test(c.t) && !/shipping|import|export|logistic|customs/.test(c.cau)),
  tieng_nhat: (c) => !/^N[123]$/.test(c.t) || /jlpt|nhat|japan/.test(c.cau),
  tieng_duc: (c) => !(/^german$/i.test(c.t) && !/language|speak|fluent|english|proficien/.test(c.cau)),
  tieng_phap: (c) => !(/^french$/i.test(c.t) && !/language|speak|fluent|english|proficien/.test(c.cau)),
  giao_tiep: (c) => !(/^giao tiep/.test(gap(c.t)) && /(?:tieng (?:anh|trung|hoa|nhat|han|duc|phap)|anh van|anh ngu)\s*$/.test(c.vet)),
  laptop: (c) => !/(?:cap|cung cap|trang bi cho|provided?|provides)\s*$/.test(c.vet),
  linh_hoat: (c) => !(/^(?:linh hoat|flexible|flexibility)$/.test(gap(c.t)) && /thoi gian|gio lam|working (?:time|hours?)|schedule|lich lam/.test(c.cau)) && !(/^(?:dynamic|nang dong)$/.test(gap(c.t)) && /environment|company|workplace|moi truong/.test(c.cau)),
  ie: (c) => !(/^layout$/i.test(c.t) && /thiet ke|design|web|slide/.test(c.vet)) && !(/^industrial engineering$/i.test(c.t) && /major|student|degree|nganh/.test(c.cau)),
};

/**
 * Tìm kỹ năng trong một câu. chu và g (= gap(chu)) cùng độ dài.
 * @returns [{id, tu, den}] theo thứ tự xuất hiện, ưu tiên cụm dài nhất.
 */
export function timTrongCau(chu, g = gap(chu)) {
  const tu = [];
  for (const m of g.matchAll(TU)) tu.push({ y: m[0].replace(/y/g, 'i'), g: m[0], a: m.index, b: m.index + m[0].length });
  const ra = [];
  for (let i = 0; i < tu.length; ) {
    let buoc = 1;
    let khoaTra = '';
    let tot = null;
    for (let n = 1; n <= DAI_NHAT && i + n <= tu.length; n++) {
      if (n > 1) {
        const giua = g.slice(tu[i + n - 2].b, tu[i + n - 1].a);
        if (giua.length > 3 || /[,;:()\n]/.test(giua)) break;
      }
      khoaTra = n === 1 ? tu[i].y : khoaTra + ' ' + tu[i + n - 1].y;
      const uv = TRA.get(khoaTra);
      if (!uv) continue;
      const a = tu[i].a;
      const b = tu[i + n - 1].b;
      const t = chu.slice(a, b);
      const ky = tu.slice(i, i + n).map((x) => chuKy(chu.slice(x.a, x.b)));
      const coDau = ky.some((k) => !k.endsWith('|'));
      for (const v of uv) {
        if (v.hoa && t !== v.hoa) continue;
        if (coDau && ky.some((k, j) => k !== v.ky[j])) continue; // "sắp" không phải "SAP", "tổn kho" không phải "tồn kho"
        const c = { t, truoc: tu[i - 1]?.g ?? '', sau: tu[i + n]?.g ?? '', cau: g.length > 1500 ? g.slice(Math.max(0, a - 500), b + 500) : g, vet: g.slice(Math.max(0, a - 24), a) };
        if (CHAN[v.id] && !CHAN[v.id](c)) continue;
        tot = { id: v.id, tu: a, den: b };
        buoc = n;
        break;
      }
    }
    if (tot) ra.push(tot);
    i += buoc;
  }
  return ra;
}

/** Danh sách id kỹ năng có trong một đoạn chữ bất kỳ (dùng cho CV). */
export function timKyNang(chu) {
  const co = new Set();
  for (const d of String(chu ?? '').normalize('NFC').split('\n')) for (const k of timTrongCau(d)) co.add(k.id);
  if (co.has('toi_uu') && /excel\s+solver/i.test(chu)) co.add('excel'); // Solver nằm trong Excel, dùng nó là có dùng Excel
  return [...co];
}

/** Tên kỹ năng khi đứng giữa câu: "tiếng Anh", "quản lý tồn kho", nhưng "Power BI", "SQL". */
export const tenThap = (id) => {
  const t = tenKyNang(id).replace(/ \(.*\)$/, '');
  const chu = t.split(' ')[0];
  return kyNang(id)?.nhom === 'cong_cu' && !/^(?:Làm|Dùng|Tin|Phần|Khai|Hệ|Tự|Mô)$/.test(chu) ? t : /^\p{Lu}\p{Ll}*$/u.test(chu) && !/^(?:Incoterms|Lean|Six)$/.test(chu) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
};
