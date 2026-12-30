// npm run sync   เขียนเลขเวอร์ชันและรายชื่อไฟล์ให้ตรงกันทุกที่
// npm run check  ตรวจอย่างเดียว ไม่ตรงแล้วจบด้วย error (ใช้ก่อน deploy)
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url), dist = new URL('dist/', root), check = process.argv.includes('--check');
const { version } = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
const wrong = [];
async function put(name, next) {
  const url = new URL(name, dist), now = await readFile(url, 'utf8').catch(() => '');
  const want = next(now);
  if (want === now) return;
  if (check) wrong.push(name); else await writeFile(url, want);
}
const version3 = (re) => (t) => { if (!re.test(t)) throw new Error('ไม่พบเลขเวอร์ชันตาม ' + re); return t.replace(re, `$1${version}$2`); };
await put('data.mjs', version3(/(export const VERSION = ')[^']*(')/));
await put('index.html', version3(/(data-version=")[^"]*(")/));
await put('sw.js', version3(/(const VERSION = ')[^']*(')/));
const files = [];
for (const dir of ['', 'art/', 'font/', 'icon/']) for (const e of await readdir(new URL(dir || '.', dist), { withFileTypes: true })) if (e.isFile() && !['sw.js', 'files.json', 'OFL.txt', 'share.png', '.nojekyll'].includes(e.name) && !e.name.startsWith('.')) files.push(dir + e.name);
const sum = {}; // ลายนิ้วมือของไฟล์ ให้ sw.js รู้ว่าไฟล์ไหนไม่เปลี่ยน จะได้ไม่ต้องโหลดใหม่ตอนอัปเดต
for (const f of files.sort()) sum[f] = createHash('sha256').update(await readFile(new URL(f, dist))).digest('hex').slice(0, 16);
await put('files.json', () => JSON.stringify(sum).replaceAll(',', ',\n') + '\n');
for (const f of [...files.filter((x) => x.endsWith('.mjs')), 'sw.js']) execFileSync(process.execPath, ['--check', fileURLToPath(new URL(f, dist))]);
if (wrong.length) { console.error('ยังไม่ตรงกัน รัน npm run sync ก่อน: ' + wrong.join(', ')); process.exit(1); }
console.log(`เวอร์ชัน ${version} ไฟล์เกม ${files.length} ไฟล์ ${check ? 'ตรงกันแล้ว' : 'ปรับให้ตรงกันแล้ว'}`);
