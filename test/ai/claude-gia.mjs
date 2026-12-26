// Claude Code giả cho bài thử: đọc một dòng stream-json từ stdin, làm theo chữ người dùng gửi.
import { spawn } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';

const ts = process.argv.slice(2);
if (ts.includes('--version')) {
  console.log('2.9.9 (Claude Code)');
  process.exit(0);
}
let vao = '';
for await (const m of process.stdin) vao += m;
const noi = JSON.parse(vao).message.content;
const chu = noi.find((x) => x.type === 'text').text;
const ra = (o) => console.log(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: '', ...o }));

console.log(JSON.stringify({ type: 'system', subtype: 'init', tools: [] }));
if (chu.startsWith('TREO ')) {
  const con = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
  writeFileSync(chu.slice(5), `${process.pid} ${con.pid}`);
  setInterval(() => {}, 1000);
} else if (chu.startsWith('XA ')) {
  const m = 'x'.repeat(65536);
  const xa = () => {
    while (process.stdout.write(m));
    process.stdout.once('drain', xa);
  };
  xa();
} else if (chu === 'LOI') {
  ra({ is_error: true, result: 'Invalid API key · Please run /login', api_error_status: 401 });
  process.exitCode = 1;
} else if (chu === 'RAC') {
  console.log('không phải json');
} else if (chu === 'SAI') ra({ structured_output: { la: 1 } });
else if (chu === 'CHU') ra({ result: '```json\n{"a":"từ chữ"}\n```' });
else ra({ result: 'xong', structured_output: { a: JSON.stringify({ ts, tep: readdirSync('.'), cwd: process.cwd(), anh: noi.filter((x) => x.type === 'image').length, nested: process.env.CLAUDECODE ?? null }) } });
