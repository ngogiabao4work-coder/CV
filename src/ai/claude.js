// Gọi Claude Code đã cài trên máy người dùng (claude -p), dùng gói thuê bao của họ.
// Claude ở đây chỉ được đọc chữ và trả JSON: không công cụ, không cấu hình, không hook, không MCP, không lưu phiên.
import { spawn } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { Loi } from '../loi/loi.js';

const WIN = process.platform === 'win32';
const laTep = (p) => {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
};

/**
 * Gói npm đặt claude.cmd trong PATH. Chạy .cmd phải qua cmd.exe, dấu ngoặc kép và ký tự lạ trong tham số dễ bị hiểu sai,
 * nên đọc xem nó trỏ tới tệp nào rồi chạy thẳng tệp đó. Trả về {tep, truoc} hoặc null.
 */
export function giaiCmd(cmd, { doc = (p) => readFileSync(p, 'utf8'), co = laTep, node = process.execPath } = {}) {
  let noi;
  try {
    noi = doc(cmd);
  } catch {
    return null;
  }
  const thuMuc = dirname(cmd);
  for (const m of noi.matchAll(/"?%(?:~dp0|dp0%)\\?([^"%\r\n]+?\.(?:exe|c?js|mjs))"?/gi)) {
    if (/(?:^|\\)node\.exe$/i.test(m[1])) continue;
    const tep = resolve(thuMuc, ...m[1].split('\\').filter(Boolean));
    if (co(tep)) return /\.exe$/i.test(tep) ? { tep, truoc: [] } : { tep: node, truoc: [tep] };
  }
  return null;
}

/** Tìm lệnh claude. Trả về {tep, truoc: [tham số đứng trước]} hoặc null. */
export function timClaude({ env = process.env, win = WIN, nha = homedir(), co = laTep, giai = giaiCmd } = {}) {
  const duong = String(env.PATH ?? env.Path ?? '').split(win ? ';' : delimiter).map((d) => d.replace(/^"|"$/g, '')).filter(Boolean);
  // cửa sổ mở app có thể có PATH cũ, nên thử thêm các chỗ cài quen thuộc
  const them = win ? [join(nha, '.local', 'bin'), env.APPDATA && join(env.APPDATA, 'npm'), env.LOCALAPPDATA && join(env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links')] : [join(nha, '.local', 'bin'), join(nha, '.claude', 'local'), '/usr/local/bin', '/opt/homebrew/bin'];
  for (const d of [...duong, ...them.filter(Boolean)]) {
    if (!win) {
      if (co(join(d, 'claude'))) return { tep: join(d, 'claude'), truoc: [] };
      continue;
    }
    if (co(join(d, 'claude.exe'))) return { tep: join(d, 'claude.exe'), truoc: [] };
    if (co(join(d, 'claude.cmd'))) {
      const g = giai(join(d, 'claude.cmd'));
      if (g) return g;
    }
  }
  return null;
}

/** Môi trường cho tiến trình con: bỏ dấu vết của phiên Claude Code khác nếu app được mở từ trong đó. */
function moiTruong() {
  const env = { ...process.env, DISABLE_AUTOUPDATER: '1', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', CLAUDE_CODE_DISABLE_TERMINAL_TITLE: '1' };
  for (const k of ['CLAUDECODE', 'CLAUDE_CODE_CHILD_SESSION', 'CLAUDE_CODE_SESSION_ID', 'CLAUDE_CODE_ENTRYPOINT', 'NODE_OPTIONS']) delete env[k];
  return env;
}

const dangChay = new Set();

function gietCay(p) {
  if (p.pid === undefined) return;
  if (WIN) {
    // claude mở thêm tiến trình con, kill() của Node chỉ giết tiến trình cha
    spawn('taskkill', ['/PID', String(p.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }).on('error', () => p.kill());
    return;
  }
  try {
    process.kill(-p.pid, 'SIGKILL');
  } catch {
    p.kill('SIGKILL');
  }
}

/** Chạy một tiến trình, đưa dữ liệu qua stdin, gom stdout/stderr, quá giờ thì giết cả cây. */
export function chayLenh(tep, thamSo, { vao = '', cwd, hanCho = 120000, toiDa = 4 * 1024 * 1024, env = moiTruong() } = {}) {
  return new Promise((xong, hong) => {
    // windowsHide: không nháy cửa sổ đen. detached (không phải Windows): để giết được cả nhóm tiến trình.
    const p = spawn(tep, thamSo, { cwd, env, windowsHide: true, detached: !WIN, shell: false, stdio: ['pipe', 'pipe', 'pipe'] });
    dangChay.add(p);
    const ra = [];
    const loi = [];
    let dai = 0;
    let quaGio = false;
    const hen = setTimeout(() => {
      quaGio = true;
      gietCay(p);
    }, hanCho);
    p.stdout.on('data', (m) => {
      dai += m.length;
      if (dai > toiDa) gietCay(p);
      else ra.push(m);
    });
    p.stderr.on('data', (m) => loi.length < 200 && loi.push(m));
    p.stdin.on('error', () => {}); // tiến trình thoát sớm thì ghi stdin sẽ lỗi, mã thoát đã đủ để biết
    p.on('error', (e) => {
      clearTimeout(hen);
      dangChay.delete(p);
      hong(e);
    });
    p.on('close', (ma) => {
      clearTimeout(hen);
      dangChay.delete(p);
      xong({ ma, quaGio, ra: Buffer.concat(ra).toString('utf8'), loi: Buffer.concat(loi).toString('utf8') });
    });
    p.stdin.end(vao);
  });
}

export const dungHet = () => dangChay.forEach(gietCay);

/** Đổi lời báo lỗi của claude thành câu người dùng làm theo được. */
export function cauLoi(chu, { quaGio = false } = {}) {
  const t = String(chu ?? '');
  if (quaGio) return new Loi('ai_lau', 'Claude trả lời quá lâu nên app đã dừng. Thử lại sau.', 504);
  if (/unknown option|unknown argument|unrecognized/i.test(t)) return new Loi('claude_cu', 'Claude Code trên máy đã cũ. Mở cửa sổ lệnh, gõ: claude update, rồi thử lại.', 502);
  if (/\/login|not logged in|log ?in to|invalid api key|authentication|oauth|unauthorized|\b401\b/i.test(t)) return new Loi('claude_dang_nhap', 'Claude Code chưa đăng nhập. Mở cửa sổ lệnh, gõ: claude, đăng nhập xong rồi thử lại.', 502);
  if (/credit balance/i.test(t)) return new Loi('claude_het_tien', 'Tài khoản API của Claude hết tiền. Nếu bạn dùng gói thuê bao, hãy xoá biến ANTHROPIC_API_KEY trên máy rồi mở lại app.', 502);
  if (/(?:usage|session|weekly|5-hour|rate).{0,20}limit|limit reached|hit your limit|out of .{0,20}usage|\b429\b/i.test(t)) return new Loi('claude_het_luot', 'Gói Claude của bạn đã hết lượt lúc này. Đợi vài giờ rồi thử lại, hoặc đổi sang cách đọc bằng luật.', 502);
  if (/overloaded|\b5\d\d\b|temporarily/i.test(t)) return new Loi('ai_ban', 'Máy chủ Claude đang bận. Thử lại sau vài phút.', 502);
  if (/model/i.test(t) && /not (?:found|exist|available)|invalid|issue with the selected/i.test(t)) return new Loi('ai_model', 'Claude không có mẫu đang chọn. Vào Cài đặt, đổi mẫu về haiku.', 502);
  if (/ENOTFOUND|ECONN|network|connection|fetch failed|unable to connect/i.test(t)) return new Loi('ai_mang', 'Không nối được tới Claude. Kiểm tra mạng rồi thử lại.', 502);
  return new Loi('ai_loi', 'Claude Code báo lỗi. Mở cửa sổ lệnh, gõ: claude, xem nó có chạy bình thường không.', 502);
}

/** Dòng kết quả cuối trong đầu ra stream-json. */
export function dongKetQua(ra) {
  for (const d of ra.trim().split('\n').reverse()) {
    try {
      const o = JSON.parse(d);
      if (o?.type === 'result') return o;
    } catch {}
  }
  return null;
}

const CHUNG = ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--tools', '', '--safe-mode', '--strict-mcp-config', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence', '--no-chrome', '--permission-mode', 'dontAsk'];

let xepHang = Promise.resolve();
/** Mỗi lúc chỉ một lần gọi, để máy yếu không bị nặng. */
const lanLuot = (viec) => {
  const p = xepHang.then(viec, viec);
  xepHang = p.catch(() => {});
  return p;
};

/** noi: mảng khối nội dung theo Messages API (text, image). Trả về {chu, khoi} */
export function hoiClaude({ noi, he_thong, khuon, model, hanCho, lenh = timClaude(), log = () => {} }) {
  if (!lenh) throw new Loi('claude_khong_co', 'Máy chưa có Claude Code. Cài theo claude.com/claude-code, hoặc dùng cách đọc bằng luật.', 502);
  return lanLuot(async () => {
    // thư mục trống riêng: không có CLAUDE.md, không có tệp nào của người dùng ở quanh
    const cwd = await mkdtemp(join(tmpdir(), 'radar-ai-'));
    try {
      const thamSo = [...lenh.truoc, ...CHUNG, '--model', model, '--system-prompt', he_thong];
      if (khuon) thamSo.push('--json-schema', JSON.stringify(khuon));
      const vao = JSON.stringify({ type: 'user', message: { role: 'user', content: noi } }) + '\n';
      let kq;
      try {
        kq = await chayLenh(lenh.tep, thamSo, { vao, cwd, hanCho });
      } catch (e) {
        log('claude không chạy được', e.code ?? e.message);
        throw new Loi('claude_khong_chay', 'Không mở được Claude Code trên máy. Mở cửa sổ lệnh, gõ: claude, xem nó có chạy không.', 502);
      }
      const o = dongKetQua(kq.ra);
      if (kq.quaGio || !o || o.is_error) {
        const chu = o ? `${o.api_error_status ?? ''} ${o.result ?? ''} ${(o.errors ?? []).join(' ')}` : `${kq.loi} ${kq.ra}`;
        const loi = cauLoi(chu, kq);
        log('claude lỗi', loi.ma, 'mã thoát', kq.ma, o?.subtype ?? '');
        throw loi;
      }
      return { chu: String(o.result ?? ''), khoi: o.structured_output ?? null };
    } finally {
      await rm(cwd, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
    }
  });
}

let nho = null;
/** {co, phien_ban, loi}. Nhớ 5 phút để khỏi mở claude liên tục. */
export async function xemClaude({ moi = false } = {}) {
  if (!moi && nho && Date.now() - nho.luc < 300000) return nho.kq;
  const lenh = timClaude();
  let kq = { co: false, phien_ban: null, loi: 'Máy chưa có Claude Code.' };
  if (lenh) {
    try {
      const r = await chayLenh(lenh.tep, [...lenh.truoc, '--version'], { hanCho: 20000 });
      const ban = /\d+\.\d+\.\d+/.exec(r.ra)?.[0] ?? null;
      kq = ban ? { co: true, phien_ban: ban, loi: null } : { co: false, phien_ban: null, loi: 'Có Claude Code nhưng không chạy được. Mở cửa sổ lệnh, gõ: claude, xem nó báo gì.' };
    } catch {
      kq = { co: false, phien_ban: null, loi: 'Có Claude Code nhưng không mở được. Cài lại theo claude.com/claude-code.' };
    }
  }
  if (kq.co && process.env.ANTHROPIC_API_KEY) kq.loi = 'Máy đang có biến ANTHROPIC_API_KEY, nên Claude sẽ tính tiền theo khoá đó chứ không dùng gói thuê bao. Muốn dùng gói thì xoá biến này rồi mở lại app.';
  nho = { luc: Date.now(), kq };
  return kq;
}
