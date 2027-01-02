/* ============================================================================
 * SIM Sekolah Pro — Menu Addons Suite (8 Menu Enhancers, 100% Offline/0-Token)
 * 1) Siswa & Buku Induk   : Validasi NISN 10 digit/duplikat + Ekspor Excel Dapodik (.xlsx)
 * 2) Presensi & QR        : Deteksi Alpha >=3 hari + draf WA/Surat + Ringkasan Mingguan
 * 3) Nilai & LJK          : Generator Narasi e-Rapor Otomatis (0 Token) + Daftar Remedial
 * 4) 7 Kebiasaan & TATIB  : Leaderboard Siswa Teladan + Piagam PDF + Alarm TATIB >=50
 * 5) Waka Akademik        : Ekspor Jadwal Guru/Kelas ke Kalender .ics (Google Calendar/HP)
 * 6) GTK, Surat & Kas BOS : Rekap Realisasi Kas BOS (.xlsx + PDF + Peringatan Saldo)
 * 7) Alat Kelas           : Mode Layar Penuh Proyektor (Timer Diskusi + Spin Nama + Lonceng)
 * 8) Tata Kelola & Backup : Backup Terverifikasi Checksum SHA-256 (.json) + Cek Integritas
 * ============================================================================ */
(function (global) {
  "use strict";

  function S() { return global.SimStore; }
  function st() { return S() && S().getState ? S().getState() : {}; }
  function esc(v) {
    if (S() && typeof S().esc === "function") return S().esc(v);
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(title, msg, tag) {
    if (global.SimUI && typeof global.SimUI.toast === "function") {
      global.SimUI.toast(title, msg, tag || "MENU");
    }
  }
  function copyText(txt, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () {
        toast("Disalin!", label + " siap ditempel.", "SALIN");
      }).catch(function () { fallbackCopy(txt, label); });
    } else fallbackCopy(txt, label);
  }
  function fallbackCopy(txt, label) {
    var ta = document.createElement("textarea");
    ta.value = txt; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast("Disalin!", label, "SALIN"); } catch (e) {}
    ta.remove();
  }
  function openModal(id, title, bodyHtml, maxW) {
    var old = document.getElementById(id); if (old) old.remove();
    var wrap = document.createElement("div");
    wrap.id = id;
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.style.cssText = "position:fixed;inset:0;z-index:11600;background:rgba(2,6,23,.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px;";
    wrap.innerHTML =
      '<div class="panel-card" style="width:min(' + (maxW || 860) + 'px,100%);max-height:92vh;overflow:auto;margin:0;border-radius:16px;padding:18px 20px;box-shadow:0 24px 60px rgba(0,0,0,.48);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;border-bottom:1px solid var(--border);padding-bottom:10px;">' +
      '<h3 style="margin:0;font-size:1.03rem;">' + esc(title) + '</h3>' +
      '<button type="button" class="btn-outline btn-sm" data-ma-close="1">Tutup ✕</button>' +
      '</div>' + bodyHtml + '</div>';
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap || e.target.closest("[data-ma-close]")) wrap.remove();
    });
    document.body.appendChild(wrap);
    return wrap;
  }

  // -------------------------------------------------------------------------
  // 1. SISWA & BUKU INDUK: Audit NISN 10 Digit & Duplikat + Ekspor Dapodik
  // -------------------------------------------------------------------------
  function auditNisn(students) {
    var list = Array.isArray(students) ? students : (st().students || []);
    var seen = {}, dupes = [], invalid = [], empty = [];
    list.forEach(function (s) {
      var n = String(s.nisn || "").trim();
      if (!n) { empty.push(s); return; }
      if (!/^\d{10}$/.test(n)) invalid.push(s);
      if (seen[n]) dupes.push({ nisn: n, a: seen[n], b: s });
      else seen[n] = s;
    });
    return { total: list.length, empty: empty, invalid: invalid, dupes: dupes, ok: list.length - empty.length - invalid.length };
  }

  function openNisnAuditModal() {
    var state = st();
    var res = auditNisn(state.students);
    var issuesHtml = "";
    if (res.dupes.length) {
      issuesHtml += '<h4 style="margin:10px 0 4px;color:#ef4444;">NISN Ganda (' + res.dupes.length + ')</h4>' +
        res.dupes.map(function (d) {
          return '<div class="sub-card" style="margin-bottom:4px;font-size:0.8rem;"><code>' + esc(d.nisn) + '</code>: ' + esc(d.a.name) + ' (' + esc(d.a.className) + ') ↔ ' + esc(d.b.name) + ' (' + esc(d.b.className) + ')</div>';
        }).join("");
    }
    if (res.invalid.length) {
      issuesHtml += '<h4 style="margin:10px 0 4px;color:#f59e0b;">Format NISN Bukan 10 Digit (' + res.invalid.length + ')</h4>' +
        '<div style="font-size:0.8rem;">' + res.invalid.slice(0, 25).map(function (s) {
          return '<span class="badge" style="margin:2px;">' + esc(s.name) + ' (' + esc(s.className) + '): ' + esc(s.nisn) + '</span>';
        }).join("") + '</div>';
    }
    if (res.empty.length) {
      issuesHtml += '<h4 style="margin:10px 0 4px;color:#64748b;">NISN Kosong (' + res.empty.length + ')</h4>' +
        '<div style="font-size:0.8rem;">' + res.empty.slice(0, 25).map(function (s) {
          return '<span class="badge" style="margin:2px;">' + esc(s.name) + ' (' + esc(s.className) + ')</span>';
        }).join("") + '</div>';
    }
    if (!res.dupes.length && !res.invalid.length && !res.empty.length) {
      issuesHtml = '<div class="sub-card" style="border-color:#10b981;font-size:0.86rem;">✅ Seluruh <strong>' + res.total + ' siswa</strong> memiliki NISN 10 digit yang valid dan bebas duplikat!</div>';
    }
    var m = openModal("simMaNisnModal", "Audit NISN 10 Digit & Ekspor Kesiapan Dapodik (.xlsx)",
      '<div class="grid-3" style="margin-bottom:10px;">' +
      '<div class="kpi-box"><div class="kpi-label">Total Siswa</div><div class="kpi-val">' + res.total + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">NISN Ganda / Invalid</div><div class="kpi-val" style="color:' + ((res.dupes.length + res.invalid.length) ? '#ef4444' : '#10b981') + ';">' + (res.dupes.length + res.invalid.length) + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">NISN Kosong</div><div class="kpi-val">' + res.empty.length + '</div></div>' +
      '</div>' +
      issuesHtml +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">' +
      '<button type="button" class="btn-primary btn-sm" id="maDlDapodikXlsx">Unduh Buku Induk Siap Dapodik (.xlsx)</button>' +
      '</div>'
    );
    m.querySelector("#maDlDapodikXlsx").addEventListener("click", function () {
      if (!(global.XLSX && global.XLSX.utils)) { toast("XLSX Belum Siap", "Coba ulangi setelah pustaka Excel termuat.", "INFO"); return; }
      var rows = [
        ["BUKU INDUK & VALIDASI NISN SIAP DAPODIK — " + ((state.school && state.school.schoolName) || "SMPN 1 Gondang")],
        ["Tahun Pelajaran: " + ((state.school && state.school.academicYear) || "-")],
        [],
        ["No", "NIS", "NISN", "Status NISN", "Nama Lengkap", "L/P", "Kelas", "Nama Ortu / Wali", "No HP WA", "Status Siswa"]
      ];
      var seen = {};
      (state.students || []).forEach(function (s, i) {
        var n = String(s.nisn || "").trim();
        var stN = !n ? "KOSONG" : (!/^\d{10}$/.test(n) ? "BUKAN 10 DIGIT" : (seen[n] ? "GANDA" : "VALID"));
        if (n) seen[n] = true;
        rows.push([i + 1, s.nis || "", n, stN, s.name || "", s.gender || "", s.className || "", s.parentName || "", s.parentPhone || s.phone || "", s.status || "Aktif"]);
      });
      rows.push([]);
      rows.push(["SIM Sekolah Pro by Ilyas Auliya Alqarany @" + new Date().getFullYear()]);
      var wb = global.XLSX.utils.book_new();
      var ws = global.XLSX.utils.aoa_to_sheet(rows);
      ws["!cols"] = [{ wch: 5 }, { wch: 11 }, { wch: 13 }, { wch: 16 }, { wch: 28 }, { wch: 5 }, { wch: 10 }, { wch: 22 }, { wch: 15 }, { wch: 11 }];
      global.XLSX.utils.book_append_sheet(wb, ws, "BukuIndukDapodik");
      global.XLSX.writeFile(wb, "buku-induk-dapodik-" + S().todayIso() + ".xlsx");
      toast("Ekspor Berhasil", "File Excel validasi NISN siap digunakan.", "EXCEL");
    });
  }

  // -------------------------------------------------------------------------
  // 2. PRESENSI & QR: Deteksi Alpha Beruntun (>=3 Hari) + Rekap WA Mingguan
  // -------------------------------------------------------------------------
  function computeAlphaStreaks(attendance, students) {
    var att = Array.isArray(attendance) ? attendance : (st().attendance || []);
    var stuMap = {};
    (students || st().students || []).forEach(function (s) { stuMap[s.id] = s; });
    var byStu = {};
    att.forEach(function (r) {
      if (!r || !r.studentId || !r.date) return;
      var status = String(r.status || "").toUpperCase();
      if (!byStu[r.studentId]) byStu[r.studentId] = [];
      byStu[r.studentId].push({ date: String(r.date).slice(0, 10), status: status });
    });
    var flagged = [];
    Object.keys(byStu).forEach(function (sid) {
      var list = byStu[sid].sort(function (a, b) { return a.date.localeCompare(b.date); });
      var streak = 0, maxStreak = 0, totalAlpha = 0, lastAlpha = "";
      list.forEach(function (x) {
        if (x.status === "A" || x.status === "ALPHA" || x.status === "ALPA") {
          streak++; totalAlpha++; lastAlpha = x.date;
          if (streak > maxStreak) maxStreak = streak;
        } else {
          streak = 0;
        }
      });
      if (maxStreak >= 3) {
        var stu = stuMap[sid] || { name: sid, className: "-", parentPhone: "" };
        flagged.push({ id: sid, name: stu.name, className: stu.className || "-", phone: stu.parentPhone || stu.phone || "", maxStreak: maxStreak, totalAlpha: totalAlpha, lastAlpha: lastAlpha });
      }
    });
    return flagged.sort(function (a, b) { return b.maxStreak - a.maxStreak; });
  }

  function openAlphaStreakModal() {
    var state = st();
    var flagged = computeAlphaStreaks(state.attendance, state.students);
    var rowsHtml = flagged.length
      ? flagged.map(function (f) {
          var waMsg = "Assalamualaikum Bapak/Ibu Wali Murid dari " + f.name + " (" + f.className + "). Berdasarkan catatan presensi " + ((state.school && state.school.schoolName) || "sekolah") + ", ananda tercatat tidak hadir (Alpha) " + f.maxStreak + " hari beruntun (total " + f.totalAlpha + " hari). Mohon konfirmasi kepada Wali Kelas/BK. Terima kasih.";
          return '<div class="sub-card" style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<div><strong>' + esc(f.name) + '</strong> <span class="badge">' + esc(f.className) + '</span>' +
            '<div style="font-size:0.78rem;color:#ef4444;">Alpha beruntun: <strong>' + f.maxStreak + ' hari</strong> • Total Alpha: ' + f.totalAlpha + ' • Terakhir: ' + esc(f.lastAlpha) + '</div></div>' +
            '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="btn-outline btn-sm" data-alpha-copy="' + esc(waMsg) + '">Salin WA</button>' +
            '<button type="button" class="btn-primary btn-sm" data-alpha-pdf="' + esc(f.id) + '">Draf Surat PDF</button>' +
            '</div></div>';
        }).join("")
      : '<div class="sub-card" style="border-color:#10b981;">✅ Tidak ditemukan siswa dengan Alpha beruntun ≥ 3 hari!</div>';

    var m = openModal("simMaAlphaModal", "Deteksi Alpha Beruntun (≥3 Hari) & Rekap Mingguan",
      rowsHtml +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">' +
      '<button type="button" class="btn-outline btn-sm" id="maCopyWeeklyWa">Salin Rekap Mingguan ke WA</button>' +
      '</div>'
    );
    m.querySelectorAll("[data-alpha-copy]").forEach(function (b) {
      b.addEventListener("click", function () { copyText(b.getAttribute("data-alpha-copy"), "Pesan WA Pembinaan"); });
    });
    m.querySelectorAll("[data-alpha-pdf]").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = flagged.find(function (x) { return x.id === b.getAttribute("data-alpha-pdf"); });
        if (!f || !S().openPrintReport) return;
        S().openPrintReport({
          title: "Surat Pemberitahuan & Pembinaan Kehadiran Peserta Didik",
          docType: "SURAT PANGGILAN WALI",
          bodyHtml: '<p>Kepada Yth.<br>Bapak/Ibu Orang Tua / Wali Murid dari:<br><strong>Nama:</strong> ' + esc(f.name) + '<br><strong>Kelas:</strong> ' + esc(f.className) + '</p>' +
            '<p>Dengan hormat, berdasarkan buku presensi sekolah kami, putra/putri Bapak/Ibu tercatat tidak hadir tanpa keterangan (Alpha) sebanyak <strong>' + f.maxStreak + ' hari berturut-turut</strong> (total ' + f.totalAlpha + ' hari, terakhir tanggal ' + esc(f.lastAlpha) + ').</p>' +
            '<p>Sehubungan dengan hal tersebut, kami memohon kehadiran Bapak/Ibu untuk berkonsultasi dengan Wali Kelas / Guru BK demi kelancaran belajar ananda.</p>'
        });
      });
    });
    m.querySelector("#maCopyWeeklyWa").addEventListener("click", function () {
      var cutoff = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      var cnt = { H: 0, S: 0, I: 0, A: 0 };
      (state.attendance || []).forEach(function (r) {
        if (!r || String(r.date || "") < cutoff) return;
        var stU = String(r.status || "").toUpperCase();
        if (stU === "H" || stU === "HADIR") cnt.H++;
        else if (stU === "S" || stU === "SAKIT") cnt.S++;
        else if (stU === "I" || stU === "IZIN") cnt.I++;
        else if (stU === "A" || stU === "ALPHA" || stU === "ALPA") cnt.A++;
      });
      var txt = "*REKAP PRESENSI 7 HARI TERAKHIR*\n" + ((state.school && state.school.schoolName) || "SMPN 1 Gondang") + "\nHadir: " + cnt.H + " | Sakit: " + cnt.S + " | Izin: " + cnt.I + " | Alpha: " + cnt.A + "\nPerlu Tindak Lanjut (Alpha ≥3 hari): " + flagged.length + " siswa.";
      copyText(txt, "Rekap Presensi Mingguan WA");
    });
  }

  // -------------------------------------------------------------------------
  // 3. NILAI & LJK: Generator Narasi e-Rapor Otomatis (0 Token) + Remedial
  // -------------------------------------------------------------------------
  function buildEraporNarratives(grades, kktp) {
    var thr = Number(kktp || 75);
    return (grades || []).map(function (g) {
      var finalScore = (S() && S().computeWeightedFinal) ? S().computeWeightedFinal(g) : (Number(g.finalScore || g.score) || 0);
      var subj = g.subject || (st().school && st().school.defaultSubject) || "Mata Pelajaran";
      var tpHigh = g.bestTp || ("penguasaan materi inti " + subj);
      var tpLow = g.weakTp || ("pemahaman mendalam & ketelitian pada penerapan " + subj);
      var desc = finalScore >= 90
        ? "Sangat baik dan konsisten dalam " + tpHigh + ", serta mampu menerapkan konsep secara mandiri dan kreatif pada konteks nyata."
        : (finalScore >= thr
          ? "Menunjukkan penguasaan yang baik dalam " + tpHigh + "; disarankan terus berlatih untuk memantapkan " + tpLow + "."
          : "Memerlukan bimbingan dan penguatan remedial pada " + tpLow + ", sementara tetap menjaga semangat belajar.");
      return { name: g.studentName || g.name || "-", className: g.className || "-", score: finalScore, tuntas: finalScore >= thr, narasi: desc };
    });
  }

  function openEraporNarrativeModal() {
    var state = st();
    var rows = buildEraporNarratives(state.grades, state.kktpThreshold);
    var rem = rows.filter(function (r) { return !r.tuntas; });
    var m = openModal("simMaEraporModal", "Generator Narasi Deskripsi e-Rapor (0 Token) & Daftar Remedial",
      '<div class="sub-card" style="margin-bottom:10px;font-size:0.82rem;">Total Dinilai: <strong>' + rows.length + '</strong> • Tuntas (≥' + (state.kktpThreshold || 75) + '): <strong>' + (rows.length - rem.length) + '</strong> • Perlu Remedial: <strong style="color:#ef4444;">' + rem.length + '</strong></div>' +
      (rows.length
        ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Nama</th><th>Kelas</th><th>Nilai</th><th>Narasi Deskripsi e-Rapor</th></tr></thead><tbody>' +
          rows.slice(0, 80).map(function (r) {
            return '<tr><td>' + esc(r.name) + '</td><td>' + esc(r.className) + '</td><td><strong>' + r.score + '</strong></td><td style="font-size:0.78rem;">' + esc(r.narasi) + '</td></tr>';
          }).join("") + '</tbody></table></div>'
        : '<div class="sub-card">Belum ada data nilai. Tarik daftar siswa atau input nilai terlebih dahulu.</div>') +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px;flex-wrap:wrap;">' +
      (rows.length ? '<button type="button" class="btn-outline btn-sm" id="maCopyAllNar">Salin Semua Narasi</button><button type="button" class="btn-primary btn-sm" id="maPrintRem">Cetak Daftar Remedial PDF</button>' : '') +
      '</div>'
    );
    var cp = m.querySelector("#maCopyAllNar");
    if (cp) cp.addEventListener("click", function () {
      copyText(rows.map(function (r) { return r.name + " (" + r.className + ") [" + r.score + "]: " + r.narasi; }).join("\n"), "Narasi e-Rapor");
    });
    var pr = m.querySelector("#maPrintRem");
    if (pr) pr.addEventListener("click", function () {
      if (!S().openPrintReport) return;
      var tbl = '<table class="rpt"><thead><tr><th>No</th><th>Nama Siswa</th><th>Kelas</th><th>Nilai Akhir</th><th>Rekomendasi Remedial</th></tr></thead><tbody>' +
        (rem.length ? rem.map(function (r, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.className) + '</td><td>' + r.score + '</td><td>' + esc(r.narasi) + '</td></tr>'; }).join("") : '<tr><td colspan="5">Semua siswa sudah tuntas!</td></tr>') +
        '</tbody></table>';
      S().openPrintReport({ title: "Daftar Peserta Remedial & Tindak Lanjut KKTP", docType: "PROGRAM REMEDIAL", bodyHtml: tbl });
    });
  }

  // -------------------------------------------------------------------------
  // 4. 7 KEBIASAAN & TATIB: Leaderboard Teladan + Piagam PDF + Alarm >=50
  // -------------------------------------------------------------------------
  function openHabitLeaderboardModal() {
    var state = st();
    var stuMap = {};
    (state.students || []).forEach(function (s) { stuMap[s.id] = s; });
    var scores = {};
    (state.habits || []).forEach(function (h) {
      if (!h || !h.studentId) return;
      var cnt = Array.isArray(h.done) ? h.done.length : 0;
      scores[h.studentId] = (scores[h.studentId] || 0) + cnt;
    });
    var top = Object.keys(scores).map(function (sid) {
      var s = stuMap[sid] || { name: sid, className: "-" };
      return { id: sid, name: s.name, className: s.className || "-", pts: scores[sid] };
    }).sort(function (a, b) { return b.pts - a.pts; }).slice(0, 10);

    var bkAgg = {};
    (state.bkPoints || []).forEach(function (b) {
      if (!b || !b.studentId) return;
      var p = Number(b.points || b.point || 0);
      if (String(b.kind || b.type || "").toLowerCase().indexOf("prestasi") >= 0) return;
      bkAgg[b.studentId] = (bkAgg[b.studentId] || 0) + Math.abs(p);
    });
    var highTatib = Object.keys(bkAgg).filter(function (id) { return bkAgg[id] >= 50; }).map(function (id) {
      var s = stuMap[id] || { name: id, className: "-" };
      return { name: s.name, className: s.className || "-", pts: bkAgg[id] };
    }).sort(function (a, b) { return b.pts - a.pts; });

    var m = openModal("simMaHabitModal", "Leaderboard 7 Kebiasaan Hebat & Peringatan TATIB (≥50 Poin)",
      '<h4 style="margin:0 0 6px;">Top 10 Siswa Teladan 7 Kebiasaan</h4>' +
      (top.length
        ? top.map(function (t, i) {
            return '<div class="sub-card" style="margin-bottom:5px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span><strong>#' + (i + 1) + ' ' + esc(t.name) + '</strong> <span class="badge">' + esc(t.className) + '</span></span>' +
              '<span style="display:flex;align-items:center;gap:8px;"><strong>' + t.pts + ' poin</strong>' +
              '<button type="button" class="btn-outline btn-sm" data-piagam-idx="' + i + '">Piagam PDF</button></span></div>';
          }).join("")
        : '<div class="sub-card">Belum ada catatan ceklis 7 Kebiasaan.</div>') +
      '<h4 style="margin:12px 0 6px;color:#ef4444;">Alarm Poin TATIB ≥ 50 (' + highTatib.length + ' siswa)</h4>' +
      (highTatib.length
        ? highTatib.map(function (x) {
            return '<div class="sub-card" style="margin-bottom:4px;border-color:#ef4444;font-size:0.82rem;">⚠ <strong>' + esc(x.name) + '</strong> (' + esc(x.className) + ') — Akumulasi: <strong>' + x.pts + ' poin</strong></div>';
          }).join("")
        : '<div class="sub-card" style="border-color:#10b981;font-size:0.82rem;">✅ Tidak ada siswa yang mencapai batas 50 poin TATIB.</div>')
    );
    m.querySelectorAll("[data-piagam-idx]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = top[parseInt(b.getAttribute("data-piagam-idx"), 10)];
        if (!t || !S().openPrintReport) return;
        S().openPrintReport({
          title: "Piagam Penghargaan Siswa Teladan 7 Kebiasaan",
          docType: "PIAGAM APRESIASI",
          landscape: true,
          bodyHtml: '<div style="text-align:center;border:6px double #0d9488;padding:30px;border-radius:14px;">' +
            '<h2 style="margin:0;color:#0f766e;">PIAGAM PENGHARGAAN</h2>' +
            '<p style="margin:12px 0 4px;">Diberikan dengan bangga kepada:</p>' +
            '<h1 style="margin:6px 0;font-size:2rem;">' + esc(t.name) + '</h1>' +
            '<p style="margin:0 0 12px;">Kelas <strong>' + esc(t.className) + '</strong> • Total Capaian: <strong>' + t.pts + ' poin</strong></p>' +
            '<p>Atas keteladanan dalam mengamalkan <strong>7 Kebiasaan Anak Indonesia Hebat</strong>.</p></div>'
        });
      });
    });
  }

  // -------------------------------------------------------------------------
  // 5. WAKA AKADEMIK: Ekspor Jadwal ke .ics (Google Calendar / HP)
  // -------------------------------------------------------------------------
  function exportWakaIcs(filterTeacher) {
    var sched = (st().wakaSchedule || []).filter(function (w) {
      return !filterTeacher || String(w.teacher || "").toLowerCase().indexOf(filterTeacher.toLowerCase()) >= 0;
    });
    if (!sched.length) { toast("Jadwal Kosong", "Belum ada entri jadwal yang cocok.", "INFO"); return; }
    var dayMap = { Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6, Minggu: 0 };
    var now = new Date();
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SIM Sekolah Pro//Jadwal//ID"];
    sched.forEach(function (w, idx) {
      var target = dayMap[w.day] !== undefined ? dayMap[w.day] : 1;
      var d = new Date(now);
      var diff = (target - d.getDay() + 7) % 7;
      d.setDate(d.getDate() + diff);
      var ymd = d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
      var p = Math.max(1, Number(w.period) || 1);
      var startMin = 7 * 60 + (p - 1) * 40;
      var endMin = startMin + 40;
      var hhmm = function (m) { return String(Math.floor(m / 60)).padStart(2, "0") + String(m % 60).padStart(2, "0") + "00"; };
      lines.push("BEGIN:VEVENT");
      lines.push("UID:simwaka-" + idx + "-" + Date.now() + "@sim-sekolah-pro");
      lines.push("DTSTART:" + ymd + "T" + hhmm(startMin));
      lines.push("DTEND:" + ymd + "T" + hhmm(endMin));
      lines.push("RRULE:FREQ=WEEKLY");
      lines.push("SUMMARY:" + (w.subject || "Mengajar") + " (" + (w.className || "-") + ")");
      lines.push("DESCRIPTION:Guru: " + (w.teacher || "-") + " | Jam ke-" + p);
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    var blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "jadwal-mengajar-" + S().todayIso() + ".ics";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast("Ekspor .ics Berhasil", sched.length + " sesi jadwal siap diimpor ke Google Calendar/HP.", "WAKA");
  }

  // -------------------------------------------------------------------------
  // 6. GTK, SURAT & KAS BOS: Rekap Kas BOS (.xlsx + PDF + Peringatan Saldo)
  // -------------------------------------------------------------------------
  function openBosRecapModal() {
    var entries = st().financeEntries || [];
    var masuk = 0, keluar = 0, byCat = {};
    entries.forEach(function (f) {
      var amt = Number(f.amount || 0);
      var isIn = /masuk|in|terima/i.test(String(f.kind || f.type || ""));
      if (isIn) masuk += amt; else keluar += amt;
      var cat = f.category || "Operasional";
      byCat[cat] = (byCat[cat] || 0) + (isIn ? amt : -amt);
    });
    var saldo = masuk - keluar;
    var warnLow = masuk > 0 && saldo < masuk * 0.15;
    var fmt = function (n) { return "Rp " + Math.round(n).toLocaleString("id-ID"); };
    var m = openModal("simMaBosModal", "Rekap Realisasi Kas BOS & Peringatan Saldo",
      '<div class="grid-3" style="margin-bottom:10px;">' +
      '<div class="kpi-box"><div class="kpi-label">Total Masuk</div><div class="kpi-val" style="font-size:1.1rem;color:#10b981;">' + fmt(masuk) + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">Total Keluar</div><div class="kpi-val" style="font-size:1.1rem;color:#ef4444;">' + fmt(keluar) + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">Saldo Akhir</div><div class="kpi-val" style="font-size:1.1rem;">' + fmt(saldo) + '</div></div>' +
      '</div>' +
      (warnLow ? '<div class="sub-card" style="border-color:#ef4444;margin-bottom:8px;font-size:0.82rem;">⚠ <strong>Saldo Menipis (&lt;15%)!</strong> Harap jadwalkan pengajuan tahap berikutnya.</div>' : '') +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
      Object.keys(byCat).map(function (c) { return '<span class="badge">' + esc(c) + ': ' + fmt(byCat[c]) + '</span>'; }).join("") +
      '</div>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;">' +
      '<button type="button" class="btn-primary btn-sm" id="maBosXlsx">Ekspor Rekap BOS (.xlsx)</button>' +
      '</div>'
    );
    m.querySelector("#maBosXlsx").addEventListener("click", function () {
      if (!(global.XLSX && global.XLSX.utils)) { toast("XLSX Belum Siap", "Tunggu pustaka Excel termuat.", "INFO"); return; }
      var rows = [
        ["REKAP REALISASI KAS BOS — " + ((st().school && st().school.schoolName) || "SMPN 1 Gondang")],
        [],
        ["No", "Tanggal", "Jenis", "Kategori", "Uraian", "Nominal (Rp)"]
      ].concat(entries.map(function (f, i) { return [i + 1, f.date || "", f.kind || f.type || "", f.category || "", f.note || f.description || f.desc || "", Number(f.amount || 0)]; }));
      rows.push([], ["", "", "", "", "SALDO AKHIR", saldo], ["SIM Sekolah Pro by Ilyas Auliya Alqarany @" + new Date().getFullYear()]);
      var wb = global.XLSX.utils.book_new();
      global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.aoa_to_sheet(rows), "RekapBOS");
      global.XLSX.writeFile(wb, "rekap-kas-bos-" + S().todayIso() + ".xlsx");
      toast("Ekspor Berhasil", "Rekap Kas BOS tersimpan sebagai .xlsx.", "EXCEL");
    });
  }

  // -------------------------------------------------------------------------
  // 7. ALAT KELAS: Mode Layar Penuh Proyektor (Timer + Spin Nama + Lonceng)
  // -------------------------------------------------------------------------
  function openProjectorModeModal() {
    var names = (st().students || []).map(function (s) { return s.name; }).filter(Boolean);
    if (!names.length) names = ["Kelompok 1", "Kelompok 2", "Kelompok 3", "Kelompok 4", "Kelompok 5"];
    var secs = 300, timerId = null;
    var m = openModal("simMaProjModal", "Mode Layar Penuh Proyektor — Timer & Undian Adil",
      '<div style="text-align:center;padding:10px 6px;">' +
      '<div id="mpTimer" style="font-size:4.2rem;font-weight:900;letter-spacing:2px;font-variant-numeric:tabular-nums;margin:8px 0;">05:00</div>' +
      '<div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-bottom:14px;">' +
      '<button type="button" class="btn-outline btn-sm" data-mp-set="60">1 mnt</button>' +
      '<button type="button" class="btn-outline btn-sm" data-mp-set="300">5 mnt</button>' +
      '<button type="button" class="btn-outline btn-sm" data-mp-set="600">10 mnt</button>' +
      '<button type="button" class="btn-primary btn-sm" id="mpToggle">▶ Mulai</button>' +
      '<button type="button" class="btn-outline btn-sm" id="mpReset">Reset</button>' +
      '</div>' +
      '<div style="border-top:1px dashed var(--border);padding-top:14px;">' +
      '<div id="mpPickName" style="font-size:2rem;font-weight:800;min-height:48px;color:var(--accent);">Siap Memilih...</div>' +
      '<button type="button" class="btn-primary" id="mpSpinBtn" style="margin-top:8px;">🎲 Acak Nama Siswa (' + names.length + ')</button>' +
      '</div></div>', 680
    );
    function renderT() {
      m.querySelector("#mpTimer").textContent = String(Math.floor(secs / 60)).padStart(2, "0") + ":" + String(secs % 60).padStart(2, "0");
    }
    m.querySelectorAll("[data-mp-set]").forEach(function (b) {
      b.addEventListener("click", function () { secs = parseInt(b.getAttribute("data-mp-set"), 10); renderT(); });
    });
    m.querySelector("#mpToggle").addEventListener("click", function () {
      var btn = m.querySelector("#mpToggle");
      if (timerId) { clearInterval(timerId); timerId = null; btn.textContent = "▶ Mulai"; return; }
      btn.textContent = "⏸ Jeda";
      timerId = setInterval(function () {
        if (!document.getElementById("simMaProjModal")) { clearInterval(timerId); return; }
        if (secs > 0) { secs--; renderT(); }
        else {
          clearInterval(timerId); timerId = null; btn.textContent = "▶ Mulai";
          try { if ("speechSynthesis" in window) window.speechSynthesis.speak(new SpeechSynthesisUtterance("Waktu habis!")); } catch (e) {}
          toast("Waktu Habis!", "Timer proyektor selesai.", "TIMER");
        }
      }, 1000);
    });
    m.querySelector("#mpReset").addEventListener("click", function () {
      if (timerId) { clearInterval(timerId); timerId = null; m.querySelector("#mpToggle").textContent = "▶ Mulai"; }
      secs = 300; renderT();
    });
    m.querySelector("#mpSpinBtn").addEventListener("click", function () {
      var out = m.querySelector("#mpPickName");
      var k = 0;
      var iv = setInterval(function () {
        out.textContent = names[Math.floor(Math.random() * names.length)];
        if (++k >= 12) clearInterval(iv);
      }, 70);
    });
  }

  // -------------------------------------------------------------------------
  // 8. TATA KELOLA & BACKUP: Backup Terverifikasi Checksum SHA-256
  // -------------------------------------------------------------------------
  function sha256Hex(str) {
    if (global.crypto && global.crypto.subtle && typeof TextEncoder !== "undefined") {
      return global.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (buf) {
        return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      });
    }
    return Promise.resolve("legacy-" + str.length);
  }

  function downloadVerifiedBackupJson() {
    var raw = (S() && typeof S().exportAllJson === "function") ? S().exportAllJson() : JSON.stringify(st());
    sha256Hex(raw).then(function (hash) {
      var wrapped = JSON.stringify({ format: "SIM_SEKOLAH_PRO_VERIFIED_BACKUP_V1", createdAt: new Date().toISOString(), sha256: hash, payloadJson: raw }, null, 2);
      if (S() && S().downloadBlob) S().downloadBlob("SIM_Backup_SHA256_" + S().todayIso() + ".json", wrapped, "application/json");
      toast("Backup Terverifikasi Diunduh", "SHA-256: " + hash.slice(0, 12) + "…", "BACKUP");
    });
  }

  function verifyBackupFileModal() {
    var m = openModal("simMaVerifModal", "Uji Integritas Checksum Backup (SHA-256)",
      '<p style="font-size:0.84rem;margin:0 0 10px;">Pilih file <code>SIM_Backup_SHA256_*.json</code> untuk memverifikasi bahwa data tidak rusak atau berubah sebelum di-restore.</p>' +
      '<input type="file" id="maVerifFile" accept=".json" class="input" />' +
      '<div id="maVerifOut" class="sub-card" style="margin-top:10px;font-size:0.84rem;">Menunggu file dipilih...</div>', 560
    );
    m.querySelector("#maVerifFile").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        var out = m.querySelector("#maVerifOut");
        try {
          var obj = JSON.parse(String(fr.result || "{}"));
          if (!obj.sha256 || !obj.payloadJson) {
            out.innerHTML = "ℹ️ File JSON standar (tanpa pembungkus SHA-256), ukuran " + f.size + " byte.";
            return;
          }
          sha256Hex(obj.payloadJson).then(function (calc) {
            if (calc === obj.sha256) {
              out.innerHTML = "✅ <strong>UTUH &amp; VALID!</strong> Checksum SHA-256 cocok (<code>" + calc.slice(0, 16) + "…</code>).";
            } else {
              out.innerHTML = "⚠️ <strong>TIDAK COCOK!</strong> File mungkin rusak atau sudah diubah.";
            }
          });
        } catch (err) {
          out.innerHTML = "❌ Bukan file JSON valid: " + esc(err.message);
        }
      };
      fr.readAsText(f);
    });
  }

  global.SimMenuAddons = {
    auditNisn: auditNisn,
    openNisnAuditModal: openNisnAuditModal,
    computeAlphaStreaks: computeAlphaStreaks,
    openAlphaStreakModal: openAlphaStreakModal,
    buildEraporNarratives: buildEraporNarratives,
    openEraporNarrativeModal: openEraporNarrativeModal,
    openHabitLeaderboardModal: openHabitLeaderboardModal,
    exportWakaIcs: exportWakaIcs,
    openBosRecapModal: openBosRecapModal,
    openProjectorModeModal: openProjectorModeModal,
    downloadVerifiedBackupJson: downloadVerifiedBackupJson,
    verifyBackupFileModal: verifyBackupFileModal
  };
})(window);
