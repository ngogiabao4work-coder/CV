// Nói chuyện với máy chủ của app trên máy này.
export class LoiGoi extends Error {
  constructor(ma, cau, status = 0) {
    super(cau);
    this.ma = ma;
    this.status = status;
  }
}
const MAT_NOI = 'Không nối được tới app. Xem cửa sổ Radar (nền đen) còn mở không, rồi thử lại.';
export const kho = { hom_nay: null, cai_dat: {}, bi_mat: {}, phien_ban: '' };
let ma = null;

export async function khoiDong() {
  const r = await tho('GET', '/api/khoi-dong');
  ma = r.ma_phien;
  Object.assign(kho, { hom_nay: r.hom_nay, cai_dat: r.cai_dat, bi_mat: r.bi_mat, phien_ban: r.phien_ban });
  return kho;
}

async function tho(cach, duong, than, signal) {
  let r;
  try {
    r = await fetch(duong, {
      method: cach,
      signal,
      headers: cach === 'GET' ? {} : { 'content-type': 'application/json', 'x-ma-phien': ma ?? '' },
      body: cach === 'GET' ? undefined : JSON.stringify(than ?? {}),
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new LoiGoi('mat_noi', MAT_NOI);
  }
  const o = await r.json().catch(() => null);
  if (!r.ok) throw new LoiGoi(o?.loi?.ma ?? 'loi', o?.loi?.thong_bao ?? `App trả lời lỗi ${r.status}.`, r.status);
  return o;
}

async function goi(cach, duong, than, signal) {
  try {
    return await tho(cach, duong, than, signal);
  } catch (e) {
    // App vừa khởi động lại thì mã phiên cũ hết dùng được: lấy mã mới rồi gửi lại đúng một lần.
    if (e.ma !== 'ma_phien') throw e;
    await khoiDong();
    return tho(cach, duong, than, signal);
  }
}
export const lay = (duong, signal) => goi('GET', duong, undefined, signal);
export const gui = (duong, than) => goi('POST', duong, than);
export const sua = (duong, than) => goi('PATCH', duong, than);
export const dat = (duong, than) => goi('PUT', duong, than);
export const xoa = (duong) => goi('DELETE', duong, {});

export async function datCaiDat(o) {
  const r = await dat('/api/cai-dat', o);
  kho.cai_dat = r.cai_dat;
  return r.cai_dat;
}
export const hoiChuoi = (o) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v !== '' && v !== null && v !== undefined) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : '';
};
