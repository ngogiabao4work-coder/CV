// Gọi Gemini bằng khoá của người dùng. Khoá chỉ đi trong header, không nằm trong địa chỉ, không vào nhật ký hay câu lỗi.
import { Loi } from '../loi/loi.js';

const GOC = 'https://generativelanguage.googleapis.com/v1beta/models/';

export function cauLoiGemini(status, chu = '') {
  if (/api.?key/i.test(chu) || status === 401 || status === 403) return new Loi('gemini_khoa', 'Khoá Gemini không dùng được. Vào Cài đặt, dán lại khoá lấy từ aistudio.google.com.', 502);
  if (status === 404) return new Loi('ai_model', 'Gemini không có mẫu đang chọn. Vào Cài đặt, đổi mẫu về gemini-flash-latest.', 502);
  if (status === 429) return new Loi('gemini_het_luot', 'Khoá Gemini đã hết lượt miễn phí lúc này. Đợi rồi thử lại, hoặc đổi sang cách đọc bằng luật.', 502);
  if (status >= 500) return new Loi('ai_ban', 'Máy chủ Gemini đang bận. Thử lại sau vài phút.', 502);
  return new Loi('ai_loi', `Gemini không nhận yêu cầu này (mã ${status}).`, 502);
}

/** noi: mảng phần nội dung của Gemini ({text} hoặc {inlineData}). Trả về chữ. */
export async function hoiGemini({ noi, he_thong, khuon, model, khoa, hanCho = 90000, goi = fetch, log = () => {} }) {
  if (!khoa) throw new Loi('gemini_khong_khoa', 'Chưa có khoá Gemini. Vào Cài đặt, dán khoá lấy từ aistudio.google.com.', 502);
  const guiDi = async (kemKhuon) => {
    const than = {
      systemInstruction: { parts: [{ text: khuon ? `${he_thong}\n\nChỉ trả về một object JSON đúng JSON Schema sau, không kèm chữ nào khác:\n${JSON.stringify(khuon)}` : he_thong }] },
      contents: [{ role: 'user', parts: noi }],
      ...(khuon ? { generationConfig: { responseMimeType: 'application/json', ...(kemKhuon ? { responseJsonSchema: khuon } : {}) } } : {}),
    };
    let tra;
    try {
      tra = await goi(`${GOC}${encodeURIComponent(model)}:generateContent`, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(hanCho), headers: { 'content-type': 'application/json', 'x-goog-api-key': khoa }, body: JSON.stringify(than) });
      return { status: tra.status, ok: tra.ok, chu: await tra.text() };
    } catch (e) {
      // không chép lỗi gốc ra ngoài: nó có thể kèm nội dung yêu cầu
      log('gemini không nối được', e?.name ?? 'lỗi');
      throw e?.name === 'TimeoutError' ? new Loi('ai_lau', 'Gemini trả lời quá lâu nên app đã dừng. Thử lại sau.', 504) : new Loi('ai_mang', 'Không nối được tới Gemini. Kiểm tra mạng rồi thử lại.', 502);
    }
  };
  let r = await guiDi(Boolean(khuon));
  // tên trường khuôn hay đổi giữa các đời API: bị chê thì gửi lại, khuôn đã nằm trong lời dặn
  if (khuon && r.status === 400 && !/api.?key/i.test(r.chu)) r = await guiDi(false);
  if (!r.ok) {
    const loi = cauLoiGemini(r.status, r.chu);
    log('gemini lỗi', r.status, loi.ma);
    throw loi;
  }
  let o = null;
  try {
    o = JSON.parse(r.chu);
  } catch {}
  const uv = o?.candidates?.[0];
  const chu = (uv?.content?.parts ?? []).filter((p) => typeof p?.text === 'string' && !p.thought).map((p) => p.text).join('');
  if (chu) return chu;
  log('gemini không có chữ', uv?.finishReason ?? o?.promptFeedback?.blockReason ?? 'trống');
  throw new Loi('ai_trong', 'Gemini không trả lời nội dung này. Thử lại, hoặc đổi sang cách khác.', 502);
}
