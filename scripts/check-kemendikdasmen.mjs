/**
 * Pemantau Regulasi Kurikulum Kemendikdasmen (Read-Only, Zero Dependencies)
 * Memeriksa halaman resmi BSKAP/JDIH/Kurikulum untuk mendeteksi nomor SK CP
 * yang lebih baru dari curriculum-manifest.json (saat ini 046/H/KR/2025).
 *
 * Output env/file untuk GitHub Actions:
 *   - detected_newer: true|false
 *   - report_md: ringkasan markdown untuk GITHUB_STEP_SUMMARY & Issue
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, 'curriculum-manifest.json');
const REPORT_PATH = path.join(ROOT, '.kemendikdasmen-check-report.md');

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const currentCode = String(manifest.regulationShort || '046/H/KR/2025').trim();
const curMatch = currentCode.match(/^(\d+)\/H\/KR\/(\d{4})$/i);
const curNum = curMatch ? Number(curMatch[1]) : 46;
const curYear = curMatch ? Number(curMatch[2]) : 2025;

const TARGETS = [
  { name: 'Kurikulum Kemendikdasmen', url: 'https://kurikulum.kemendikdasmen.go.id/' },
  { name: 'Kurikulum (Alias Kemdikbud)', url: 'https://kurikulum.kemdikbud.go.id/' },
  { name: 'JDIH Kemendikdasmen', url: 'https://jdih.kemendikdasmen.go.id/' },
  { name: 'SIBI Buku Kemendikdasmen', url: 'https://buku.kemendikdasmen.go.id/' }
];

const SK_REGEX = /\b(\d{1,3})\/H\/KR\/(20\d{2})\b/gi;

function isNewerSk(num, year) {
  if (year > curYear) return true;
  if (year === curYear && num > curNum) return true;
  return false;
}

async function fetchPage(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SIM-Sekolah-Pro-Curriculum-Monitor/1.0)',
        'Accept': 'text/html,application/xhtml+xml,*/*;q=0.8'
      },
      redirect: 'follow'
    });
    if (!res.ok) return { ok: false, status: res.status, text: '' };
    const text = await res.text();
    return { ok: true, status: res.status, text: text.slice(0, 350000) };
  } catch (err) {
    return { ok: false, status: 0, error: String(err && err.message || err), text: '' };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const findings = [];
  const statusRows = [];

  for (const tgt of TARGETS) {
    const res = await fetchPage(tgt.url);
    if (!res.ok) {
      statusRows.push(`| ${tgt.name} | ${tgt.url} | Tidak terjangkau (${res.status || res.error || 'timeout'}) | - |`);
      continue;
    }
    const foundSet = new Set();
    let m;
    while ((m = SK_REGEX.exec(res.text)) !== null) {
      const n = Number(m[1]);
      const y = Number(m[2]);
      const code = `${String(n).padStart(3, '0')}/H/KR/${y}`;
      foundSet.add(code);
      if (isNewerSk(n, y)) {
        findings.push({ code, source: tgt.name, url: tgt.url });
      }
    }
    const listTxt = foundSet.size ? Array.from(foundSet).slice(0, 6).join(', ') : 'Tidak ada SK eksplisit di beranda';
    statusRows.push(`| ${tgt.name} | ${tgt.url} | HTTP ${res.status} | ${listTxt} |`);
  }

  const uniqueNew = Array.from(new Map(findings.map(f => [f.code, f])).values());
  const hasNewer = uniqueNew.length > 0;

  const lines = [
    `### Laporan Pemantauan Regulasi Kemendikdasmen (${today})`,
    '',
    `- **Regulasi aktif di Bank Modul:** \`${manifest.regulationCode}\``,
    `- **Versi manifest:** \`v${manifest.manifestVersion}\` (${manifest.totalSubjects} mapel / ${manifest.totalDocs} dokumen)`,
    `- **Hasil deteksi:** ${hasNewer ? `**DITEMUKAN ${uniqueNew.length} kandidat SK lebih baru!**` : 'Belum terdeteksi SK BSKAP baru di atas `' + currentCode + '`.'}`,
    '',
    '| Sumber Resmi | URL | Status | Temuan Kode SK |',
    '| :--- | :--- | :--- | :--- |',
    ...statusRows,
    ''
  ];

  if (hasNewer) {
    lines.push('#### Kandidat Regulasi Lebih Baru:');
    for (const f of uniqueNew) {
      lines.push(`- **\`BSKAP No. ${f.code}\`** — terdeteksi di ${f.source} (${f.url})`);
    }
    lines.push('');
    lines.push('#### Tindak Lanjut Admin / Waka Akademik:');
    lines.push('1. Verifikasi naskah resmi PDF di [JDIH Kemendikdasmen](https://jdih.kemendikdasmen.go.id/) atau [Kurikulum Kemendikdasmen](https://kurikulum.kemdikbud.go.id/).');
    lines.push('2. Jika valid, perbarui `curriculum-manifest.json` (naikkan `manifestVersion` & `regulationCode`), lalu sinkronkan paket dokumen `🔒 Resmi` ke Bank Modul.');
    lines.push('3. Modul kustom/hasil edit guru **tidak akan terhapus** saat pembaruan manifest dijalankan.');
  } else {
    lines.push('> Catatan: skrip ini bersifat *read-only* dan **tidak mengubah** data modul guru secara otomatis.');
  }

  const md = lines.join('\n') + '\n';
  fs.writeFileSync(REPORT_PATH, md, 'utf8');
  console.log(md);

  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md, 'utf8');
  }
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `detected_newer=${hasNewer ? 'true' : 'false'}\n`, 'utf8');
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `candidate_codes=${uniqueNew.map(x => x.code).join(', ')}\n`, 'utf8');
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `checked_date=${today}\n`, 'utf8');
  }
}

main().catch(err => {
  console.error('Monitor error:', err);
  process.exit(0);
});
