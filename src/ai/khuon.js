// Kiểm một giá trị theo JSON Schema (phần hay dùng). AI trả gì cũng phải qua đây.
const kieuCua = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
const dungKieu = (v, k) => {
  const t = kieuCua(v);
  return k === t || (k === 'integer' && Number.isInteger(v)) || (k === 'number' && t === 'number' && Number.isFinite(v));
};
const HIEU = new Set(['type', 'properties', 'required', 'additionalProperties', 'items', 'enum', 'const', 'anyOf', 'minItems', 'maxItems', 'minLength', 'maxLength', 'minimum', 'maximum', 'description', 'title', '$schema']);

/** Trả về câu mô tả chỗ sai đầu tiên, hoặc null nếu khớp. Trường thừa bị bỏ khỏi v khi khuôn cấm. */
export function saiKhuon(khuon, v, cho = 'kết quả') {
  for (const k of Object.keys(khuon)) if (!HIEU.has(k)) throw new TypeError(`Khuôn dùng từ khoá chưa hỗ trợ: ${k}`);
  if (khuon.anyOf) {
    const loi = khuon.anyOf.map((k) => saiKhuon(k, v, cho));
    if (loi.every(Boolean)) return loi[0];
  }
  if (khuon.type && ![].concat(khuon.type).some((k) => dungKieu(v, k))) return `${cho} phải là ${[].concat(khuon.type).join(' hoặc ')}`;
  if (khuon.enum && !khuon.enum.includes(v)) return `${cho} nằm ngoài danh sách cho phép`;
  if ('const' in khuon && khuon.const !== v) return `${cho} không đúng giá trị`;
  if (typeof v === 'string') {
    if (v.length < (khuon.minLength ?? 0)) return `${cho} quá ngắn`;
    if (v.length > (khuon.maxLength ?? Infinity)) return `${cho} quá dài`;
  }
  if (typeof v === 'number' && (v < (khuon.minimum ?? -Infinity) || v > (khuon.maximum ?? Infinity))) return `${cho} ngoài khoảng`;
  if (Array.isArray(v)) {
    if (v.length < (khuon.minItems ?? 0)) return `${cho} thiếu mục`;
    if (v.length > (khuon.maxItems ?? Infinity)) return `${cho} thừa mục`;
    if (khuon.items) {
      for (const [i, x] of v.entries()) {
        const loi = saiKhuon(khuon.items, x, `${cho}[${i}]`);
        if (loi) return loi;
      }
    }
  } else if (kieuCua(v) === 'object') {
    const biet = khuon.properties ?? {};
    for (const k of khuon.required ?? []) if (!Object.hasOwn(v, k)) return `${cho} thiếu ${k}`;
    for (const k of Object.keys(v)) {
      if (Object.hasOwn(biet, k)) {
        const loi = saiKhuon(biet[k], v[k], `${cho}.${k}`);
        if (loi) return loi;
      } else if (khuon.additionalProperties === false) delete v[k];
    }
  }
  return null;
}

/** Lấy object JSON từ chữ AI trả về, kể cả khi nó bọc trong ```json. Không được thì null. */
export function layJson(chu) {
  const t = String(chu ?? '').trim();
  const thu = [t, /```(?:json)?\s*([\s\S]*?)```/i.exec(t)?.[1], t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)];
  for (const s of thu) {
    if (!s) continue;
    try {
      const o = JSON.parse(s);
      if (o && typeof o === 'object') return o;
    } catch {}
  }
  return null;
}
