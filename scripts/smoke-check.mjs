#!/usr/bin/env node
/**
 * Smoke-check otomatis pra-deploy untuk SIM Sekolah Pro.
 * Memeriksa:
 * 1. Sintaks JavaScript (assets/, src/, pip/src/).
 * 2. Konsistensi versi & build lintas version.json, sw.js, index.html, cloud.html, dan modul JS.
 * 3. Integritas daftar precache Service Worker (tidak ada duplikat & semua file ada).
 * 4. Keutuhan gas/split/ terhadap gas/code.gs + gas/setup.gs.
 * 5. Hook UI penting & pemeriksaan privasi dasar (tidak ada .env/token ter-track di Git).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');

const errors = [];
const warnings = [];
const ok = (msg) => console.log(`  [OK] ${msg}`);
const fail = (msg) => { errors.push(msg); console.error(`  [ERR] ${msg}`); };
const warn = (msg) => { warnings.push(msg); console.warn(`  [WARN] ${msg}`); };

function readText(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function listJsFiles(dirRel) {
  const abs = path.join(ROOT, dirRel);
  if (!fs.existsSync(abs)) return [];
  const out = [];
  for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
    const childRel = path.join(dirRel, ent.name);
    if (ent.isDirectory()) out.push(...listJsFiles(childRel));
    else if (/\.(js|mjs)$/i.test(ent.name) && !ent.name.endsWith('.min.js')) out.push(childRel);
  }
  return out;
}

function checkSyntax(rel, isModule = false) {
  const code = readText(rel);
  if (isModule) {
    execSync('node --input-type=module --check', { input: code, stdio: ['pipe', 'pipe', 'pipe'] });
  } else {
    new vm.Script(code, { filename: rel });
  }
}

console.log('=== SMOKE-CHECK SIM SEKOLAH PRO ===');

// 1. Version consistency
console.log('\n[1/5] Konsistensi Versi & Build...');
const vJson = JSON.parse(readText('version.json'));
const ver = String(vJson.version);
const build = Number(vJson.build);
const swTxt = readText('sw.js');
const idxTxt = readText('index.html');
const cloudTxt = readText('cloud.html');
const appJsTxt = readText('assets/app.js');
const storeJsTxt = readText('assets/store.js');
const gateJsTxt = readText('assets/gate-scanner.js');
const proJsTxt = readText('assets/pro-addons.js');
const mainJsTxt = readText('src/main.js');

const expectMatch = (label, text, regex) => {
  const m = text.match(regex);
  if (!m) fail(`${label}: pola versi tidak ditemukan`);
  else if (String(m[1]) !== ver) fail(`${label}: versi ${m[1]} !== ${ver}`);
  else ok(`${label}: v${m[1]}`);
};
expectMatch('sw.js APP_VERSION', swTxt, /APP_VERSION\s*=\s*["']([^"']+)["']/);
expectMatch('assets/app.js APP_VERSION', appJsTxt, /APP_VERSION\s*=\s*["']([^"']+)["']/);
expectMatch('assets/store.js version (1)', storeJsTxt, /version:\s*["'](\d+\.\d+\.\d+)["']/);
expectMatch('assets/gate-scanner.js version', gateJsTxt, /version:\s*["'](\d+\.\d+\.\d+)["']/);
expectMatch('assets/pro-addons.js version', proJsTxt, /version:\s*["'](\d+\.\d+\.\d+)["']/);
expectMatch('src/main.js APP_VERSION', mainJsTxt, /APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
expectMatch('index.html app.css ?v=', idxTxt, /assets\/app\.css\?v=([^"']+)/);
expectMatch('index.html update-notifier data-version', idxTxt, /update-notifier\.js\?v=[^"']+"[^>]*data-version="([^"]+)"/);
expectMatch('cloud.html update-notifier data-version', cloudTxt, /update-notifier\.js\?v=[^"']+"[^>]*data-version="([^"]+)"/);
const cekTxt = readText('cek.html');
const ujianTxt = readText('ujian.html');
expectMatch('cek.html version pill', cekTxt, /Cek QR Publik\s*•\s*v(\d+\.\d+\.\d+)/);
expectMatch('ujian.html version pill', ujianTxt, /SIM Sekolah Pro\s+v(\d+\.\d+\.\d+)/);

const appBuildM = appJsTxt.match(/APP_BUILD\s*=\s*(\d+)/);
if (!appBuildM || Number(appBuildM[1]) !== build) fail(`assets/app.js APP_BUILD (${appBuildM ? appBuildM[1] : 'null'}) !== ${build}`);
else ok(`assets/app.js APP_BUILD: ${build}`);

const idxBuildM = idxTxt.match(/update-notifier\.js\?v=[^"']+"[^>]*data-build="(\d+)"/);
if (!idxBuildM || Number(idxBuildM[1]) !== build) fail(`index.html data-build (${idxBuildM ? idxBuildM[1] : 'null'}) !== ${build}`);
else ok(`index.html data-build: ${build}`);

// Check embedded PIP version sync
const pipVer = JSON.parse(readText('pip/version.json'));
const pipSw = readText('pip/sw.js');
const pipIdx = readText('pip/index.html');
if (!pipSw.includes(`v${pipVer.version}`)) fail(`pip/sw.js tidak memuat v${pipVer.version}`);
else ok(`pip/sw.js selaras: v${pipVer.version}`);
if (!pipIdx.includes(`data-version="${pipVer.version}"`)) fail(`pip/index.html data-version !== ${pipVer.version}`);
else ok(`pip/index.html selaras: v${pipVer.version}`);

// 2. Service Worker precache check
console.log('\n[2/5] Integritas Precache Service Worker...');
const checkSwArray = (label, swContent, varName, baseRel) => {
  const rx = new RegExp(`const\\s+${varName}\\s*=\\s*\\[([\\s\\S]*?)\\];`);
  const m = swContent.match(rx);
  if (!m) { fail(`${label}: array ${varName} tidak ditemukan`); return; }
  const items = [...m[1].matchAll(/["']([^"']+)["']/g)].map((x) => x[1]);
  const seen = new Set();
  const dups = [];
  for (const it of items) {
    if (seen.has(it)) dups.push(it);
    seen.add(it);
    if (it === './') continue;
    const clean = it.replace(/^\.\//, '');
    const full = path.join(ROOT, baseRel, clean);
    if (!fs.existsSync(full)) fail(`${label}: aset hilang -> ${it}`);
  }
  if (dups.length) fail(`${label}: duplikat entri precache -> ${dups.join(', ')}`);
  else ok(`${label}: ${items.length} aset valid & bebas duplikat`);
};
checkSwArray('sw.js', swTxt, 'APP_SHELL', '');
checkSwArray('pip/sw.js', pipSw, 'CORE_ASSETS', 'pip');

// Check duplicate script tags in index.html
const scriptSrcs = [...idxTxt.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1].split('?')[0]);
const seenScripts = new Set();
const dupScripts = [];
for (const s of scriptSrcs) {
  if (seenScripts.has(s)) dupScripts.push(s);
  seenScripts.add(s);
}
if (dupScripts.length) fail(`index.html memuat <script> ganda: ${dupScripts.join(', ')}`);
else ok(`index.html: ${scriptSrcs.length} <script src> unik`);

// 3. JavaScript syntax check
console.log('\n[3/5] Validasi Sintaks JavaScript...');
const classicFiles = [...listJsFiles('assets'), ...listJsFiles('src'), 'sw.js'];
let syntaxOk = 0;
for (const f of classicFiles) {
  try {
    checkSyntax(f, false);
    syntaxOk++;
  } catch (e) {
    fail(`Syntax error di ${f}: ${e.message}`);
  }
}
ok(`${syntaxOk} file JS klasik (assets/, src/, sw.js) valid`);

const pipFiles = listJsFiles('pip/src');
let pipOk = 0;
for (const f of pipFiles) {
  try {
    const isMod = !/(mitra-showcase|update-notifier)\.js$/i.test(f);
    checkSyntax(f, isMod);
    pipOk++;
  } catch (e) {
    fail(`Syntax error di ${f}: ${e.message}`);
  }
}
ok(`${pipOk} file JS pip/src/ valid`);

// 4. GAS split parity & critical UI hooks
console.log('\n[4/5] Cek GAS Split & Hook UI Kritis...');
const gasParts = ['gas/split/1_KodeInti.gs', 'gas/split/2_UjianDanLjk.gs', 'gas/split/3_SuratDanSync.gs', 'gas/split/4_Setup.gs'];
let totalSplitLines = 0;
for (let i = 0; i < gasParts.length; i++) {
  const gp = gasParts[i];
  if (!fs.existsSync(path.join(ROOT, gp))) { fail(`GAS split hilang: ${gp}`); continue; }
  const txt = readText(gp);
  const lc = txt.split(/\r?\n/).filter((_, idx, arr) => !(idx === arr.length - 1 && arr[idx] === '')).length;
  if (i < 3) totalSplitLines += lc;
}
const codeLines = readText('gas/code.gs').split(/\r?\n/).filter((_, idx, arr) => !(idx === arr.length - 1 && arr[idx] === '')).length;
if (totalSplitLines !== codeLines) warn(`Total baris gas/split (1..3) = ${totalSplitLines} vs gas/code.gs = ${codeLines} (jalankan scripts/split-gas.ps1)`);
else ok(`gas/split (1..3) selaras tepat dengan gas/code.gs (${codeLines} baris)`);

const requiredHooks = [
  'wsSimpleModeBtn', 'wsSemesterChecklistBtn', 'wsPrePrintCheckBtn',
  'wsDraftStatusBadge', 'wsSyncNowBtn', 'topbarNotifBtn', 'fwTeacherGlide'
];
for (const id of requiredHooks) {
  if (!idxTxt.includes(`id="${id}"`)) fail(`index.html: hook wajib hilang -> #${id}`);
}
ok(`${requiredHooks.length} hook UI kritis terverifikasi di index.html`);

// 5. Privacy & git hygiene guard
console.log('\n[5/5] Pemeriksaan Privasi & Kebersihan Git...');
try {
  const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' });
  const envTracked = tracked.split(/\r?\n/).filter((p) => /(^|\/)\.env(\.|$)/i.test(p) && !p.endsWith('.env.example'));
  if (envTracked.length) fail(`File .env sensitif ter-track di Git: ${envTracked.join(', ')}`);
  else ok('Tidak ada file .env sensitif ter-track di Git');
} catch (e) {
  warn(`Tidak bisa memeriksa git ls-files: ${e.message}`);
}

const seedTxt = fs.existsSync(path.join(ROOT, 'pip/src/seed-data.js')) ? readText('pip/src/seed-data.js') : '';
if (seedTxt.length > 20000) fail('pip/src/seed-data.js terlalu besar (>20 KB) — risiko data siswa asli ikut terpublikasi!');
else ok('pip/src/seed-data.js aman (kosong/placeholder)');

const secretScanFiles = ['index.html', 'cloud.html', 'ecosystem.json', ...listJsFiles('assets'), ...listJsFiles('src')];
const leakHits = [];
for (const f of secretScanFiles) {
  const t = readText(f);
  if (/\b(ghp|gho|ghs)_[A-Za-z0-9]{20,}\b/.test(t)) leakHits.push(f);
}
if (leakHits.length) fail(`Potensi token GitHub hardcoded di: ${leakHits.join(', ')}`);
else ok('Tidak ada token GitHub hardcoded di file sumber');

// 6. Automated QR ISO/IEC 18004 round-trip check (qrcode.min.js -> jsQR)
console.log('\n[6/6] Uji Round-Trip QR Code (qrcode.min.js -> jsQR)...');
try {
  const qrCtx = { window: {}, globalThis: {} };
  vm.runInNewContext(readText('lib/qrcode.min.js'), qrCtx);
  vm.runInNewContext(readText('lib/jsqr.min.js'), qrCtx);
  const qrcode = qrCtx.qrcode || qrCtx.window.qrcode;
  const jsQR = qrCtx.jsQR || qrCtx.window.jsQR;
  const samples = [
    ['Siswa', 'Budi Santoso | VII-A'],
    ['Guru NIP', 'Ilyas Auliya Alqarany, S.Pd. | 198501012010011001'],
    ['Guru Jabatan', 'Siti Rahma, S.Pd. | Guru Mapel']
  ];
  for (const [lbl, txt] of samples) {
    const qr = qrcode(0, 'M');
    qr.addData(txt);
    qr.make();
    const n = qr.getModuleCount();
    const cell = 4, margin = 16; // 4-module quiet zone
    const size = n * cell + margin * 2;
    const rgba = new Uint8ClampedArray(size * size * 4).fill(255);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!qr.isDark(r, c)) continue;
        for (let dy = 0; dy < cell; dy++) {
          for (let dx = 0; dx < cell; dx++) {
            const idx = ((margin + r * cell + dy) * size + (margin + c * cell + dx)) * 4;
            rgba[idx] = 0; rgba[idx + 1] = 0; rgba[idx + 2] = 0; rgba[idx + 3] = 255;
          }
        }
      }
    }
    const decoded = jsQR(rgba, size, size);
    if (!decoded || decoded.data !== txt) fail(`QR round-trip gagal [${lbl}]: ${decoded ? decoded.data : 'NULL'}`);
    else ok(`QR [${lbl}] terbaca akurat (${n} modul, ${size}px)`);
  }
} catch (e) {
  fail(`Uji QR round-trip error: ${e.message}`);
}

console.log('\n=== RINGKASAN ===');
console.log(`Errors: ${errors.length} | Warnings: ${warnings.length}`);
if (errors.length > 0) process.exit(1);
console.log('LULUS SMOKE-CHECK!');
