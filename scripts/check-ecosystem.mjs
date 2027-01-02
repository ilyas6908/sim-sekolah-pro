#!/usr/bin/env node
/**
 * scripts/check-ecosystem.mjs
 * Cek status live HTTP 200 OK & keselarasan versi seluruh ekosistem aplikasi
 * milik ilyas6908 berdasarkan ecosystem.json.
 *
 * Penggunaan:
 *   node scripts/check-ecosystem.mjs
 *   node scripts/check-ecosystem.mjs --timeout 15000
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const ecoPath = path.join(rootDir, "ecosystem.json");

const timeoutArgIdx = process.argv.indexOf("--timeout");
const TIMEOUT_MS =
  timeoutArgIdx > -1 && Number(process.argv[timeoutArgIdx + 1]) > 0
    ? Number(process.argv[timeoutArgIdx + 1])
    : 15000;

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

async function fetchWithTimeout(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  const start = Date.now();
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "cache-control": "no-cache" },
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, ms: Date.now() - start, text };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      ms: Date.now() - start,
      error: err.name === "AbortError" ? `timeout (${TIMEOUT_MS}ms)` : err.message,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const eco = readJson(ecoPath);
  const masterVer = readJson(path.join(rootDir, "version.json"));
  const expectedEngine = eco.master?.expectedEngineVersion || "";
  const expectedPip = eco.master?.expectedPipVersion || "";
  const apps = Array.isArray(eco.apps) ? eco.apps : [];

  console.log("=== CEK EKOSISTEM LIVE (ecosystem.json) ===");
  console.log(
    `Target induk: v${masterVer.version} (Build ${masterVer.build}) | Engine: v${expectedEngine} | PIP: v${expectedPip}\n`
  );

  let errors = 0;
  let warnings = 0;
  const rows = [];

  for (const app of apps) {
    const [pageRes, verRes] = await Promise.all([
      fetchWithTimeout(app.url),
      fetchWithTimeout(app.versionUrl),
    ]);

    let verLabel = "-";
    let note = "OK";
    let statusIcon = "OK";

    if (!pageRes.ok) {
      statusIcon = "ERR";
      note = `Halaman gagal (${pageRes.status || pageRes.error})`;
      errors++;
    } else if (!verRes.ok) {
      statusIcon = "ERR";
      note = `version.json gagal (${verRes.status || verRes.error})`;
      errors++;
    } else {
      let data = null;
      try {
        data = JSON.parse(verRes.text);
      } catch {
        statusIcon = "ERR";
        note = "version.json bukan JSON valid";
        errors++;
      }
      if (data) {
        verLabel = `v${data.version ?? "?"}${data.build != null ? ` (Build ${data.build})` : ""}`;
        if (app.id === "sim-sekolah-pro") {
          if (String(data.version) !== String(masterVer.version)) {
            statusIcon = "WARN";
            note = `Live v${data.version} != lokal v${masterVer.version}`;
            warnings++;
          }
        } else if (app.expectedField === "pipVersion" && expectedPip) {
          if (String(data.version) !== String(expectedPip)) {
            statusIcon = "WARN";
            note = `PIP v${data.version} != target v${expectedPip}`;
            warnings++;
          }
        } else if (app.expectedField === "engineVersion" && expectedEngine) {
          if (data.engineVersion && String(data.engineVersion) !== String(expectedEngine)) {
            statusIcon = "WARN";
            note = `Engine v${data.engineVersion} != target v${expectedEngine}`;
            warnings++;
          }
        }
      }
    }

    rows.push({
      Status: `[${statusIcon}]`,
      Aplikasi: app.name,
      HTTP: `${pageRes.status || "ERR"} (${pageRes.ms}ms)`,
      Versi: verLabel,
      Catatan: note,
      URL: app.url,
    });
  }

  for (const r of rows) {
    console.log(
      `${r.Status.padEnd(6)} ${r.Aplikasi.padEnd(28)} HTTP ${r.HTTP.padEnd(12)} ${r.Versi.padEnd(20)} ${r.Catatan}`
    );
  }

  // Tambahkan cek Modul Ajar BIN DL bila belum tercantum di ecosystem.json
  const hasBin = apps.some((a) => String(a.url || "").includes("modul-ajar-bahasa-indonesia-dl"));
  if (!hasBin) {
    const binUrl = "https://modul-ajar-bahasa-indonesia-dl.vercel.app/";
    const [p, v] = await Promise.all([
      fetchWithTimeout(binUrl),
      fetchWithTimeout(binUrl + "version.json"),
    ]);
    let vl = "-";
    let icon = p.ok && v.ok ? "OK" : "ERR";
    if (icon === "ERR") errors++;
    if (v.ok) {
      try {
        const d = JSON.parse(v.text);
        vl = `v${d.version ?? "?"}${d.build != null ? ` (Build ${d.build})` : ""}`;
      } catch {
        icon = "ERR";
        errors++;
      }
    }
    console.log(
      `[${icon}]`.padEnd(6) +
        " " +
        "31. Modul Ajar BIN DL".padEnd(28) +
        " HTTP " +
        `${p.status || "ERR"} (${p.ms}ms)`.padEnd(12) +
        " " +
        vl.padEnd(20) +
        " (extra)"
    );
  }

  console.log(`\n=== RINGKASAN ===\nErrors: ${errors} | Warnings: ${warnings}`);
  if (errors > 0) process.exit(1);
}

main();
