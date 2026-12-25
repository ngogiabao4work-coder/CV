import { spawn } from 'node:child_process';
import { join } from 'node:path';

const [lon, nho] = process.versions.node.split('.').map(Number);
if (lon < 22 || (lon === 22 && nho < 13)) {
  console.error(`App cần Node.js 22.13 trở lên, máy đang có ${process.versions.node}. Tải bản LTS ở https://nodejs.org rồi mở lại.`);
  process.exit(1);
}
const { taoApp, GOC } = await import('./src/app.js');

const cong = Number(process.env.RADAR_CONG) || 4180;
const thuMuc = process.env.RADAR_DATA || join(GOC, 'data');
const diaChi = `http://127.0.0.1:${cong}`;
const moTrinhDuyet = !process.argv.includes('--khong-mo');

function mo() {
  if (!moTrinhDuyet) return;
  const [lenh, ts] = process.platform === 'win32' ? ['explorer.exe', [diaChi]] : process.platform === 'darwin' ? ['open', [diaChi]] : ['xdg-open', [diaChi]];
  spawn(lenh, ts, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

// Đã có một cửa sổ app đang chạy thì chỉ mở trình duyệt, không chạy hai bản trên cùng dữ liệu.
const laAppMinh = () => fetch(`${diaChi}/api/song`, { signal: AbortSignal.timeout(1500) }).then((r) => r.json()).then((o) => o?.app === 'radar-thuc-tap').catch(() => false);
function dungBanDangChay() {
  console.log(`App đang chạy sẵn ở ${diaChi}`);
  mo();
  process.exit(0);
}
if (await laAppMinh()) dungBanDangChay();

let app;
try {
  app = taoApp({ thuMuc, cong });
} catch (e) {
  console.error('Không mở được dữ liệu:', e.message);
  process.exit(1);
}
app.may.on('error', async (e) => {
  // Bấm đúp hai lần thật nhanh: bản kia vừa chiếm cổng, chờ nó lên rồi dùng chung.
  if (e.code === 'EADDRINUSE') for (let i = 0; i < 5; i++) {
    if (await laAppMinh()) dungBanDangChay();
    await new Promise((r) => setTimeout(r, 300));
  }
  console.error(e.code === 'EADDRINUSE' ? `Cổng ${cong} đang bị chương trình khác dùng. Đặt biến RADAR_CONG sang số khác rồi mở lại.` : e.message);
  process.exit(1);
});
app.may.listen(cong, '127.0.0.1', () => {
  console.log(`Radar Thực Tập đang chạy ở ${diaChi}\nĐóng cửa sổ này là tắt app.`);
  app.gom?.batHen?.();
  mo();
});
const tat = async () => {
  await Promise.race([app.dong().catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
  process.exit(0);
};
process.on('SIGINT', tat);
process.on('SIGTERM', tat);
process.on('SIGHUP', tat);
