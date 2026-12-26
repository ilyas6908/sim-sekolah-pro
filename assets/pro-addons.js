(function (global) {
  "use strict";

  function S() { return global.SimStore; }
  function Ico() { return global.SimIcons; }
  function Ui() { return global.SimUi; }
  function ico(name, size) {
    return Ico() && typeof Ico().get === "function" ? Ico().get(name, size || 16) : "";
  }

  // =========================================================================
  // 1. ENGINE BEL SEKOLAH OTOMATIS (WEB AUDIO CHIME + SPEECH + NOTIFICATION)
  // =========================================================================
  var firedBellKeys = {};
  var _bellIntervalId = null;

  function playChimePattern(kind) {
    try {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;
      var ctx = new AudioCtx();
      var freqs = kind === "pulang"
        ? [523.25, 659.25, 783.99, 523.25]
        : kind === "istirahat"
          ? [659.25, 587.33, 523.25]
          : kind === "warning"
            ? [880, 1046.5]
            : [523.25, 659.25, 783.99, 1046.5];
      var now = ctx.currentTime;
      freqs.forEach(function (hz, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(hz, now + idx * 0.24);
        gain.gain.setValueAtTime(0.001, now + idx * 0.24);
        gain.gain.exponentialRampToValueAtTime(0.24, now + idx * 0.24 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.24 + 0.42);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.24);
        osc.stop(now + idx * 0.24 + 0.44);
      });
      setTimeout(function () { try { ctx.close(); } catch (e) {} }, 2500);
      return true;
    } catch (e) {
      return false;
    }
  }

  function speakAnnouncementId(text) {
    try {
      if (!global.speechSynthesis || typeof global.SpeechSynthesisUtterance !== "function") return false;
      global.speechSynthesis.cancel();
      var utter = new global.SpeechSynthesisUtterance(String(text || ""));
      utter.lang = "id-ID";
      utter.rate = 0.96;
      utter.pitch = 1.0;
      global.speechSynthesis.speak(utter);
      return true;
    } catch (e) {
      return false;
    }
  }

  function pushBellNotification(title, body) {
    if (Ui() && typeof Ui().toast === "function") {
      Ui().toast(title, body, "BEL SEKOLAH");
    }
    var st = S() && S().getState ? S().getState() : null;
    if (st && st.bellConfig && st.bellConfig.desktopNotify && global.Notification && global.Notification.permission === "granted") {
      try { new global.Notification(title, { body: body }); } catch (e) {}
    }
  }

  function ringBellEvent(kind, title, spokenText) {
    var st = S() && S().getState ? S().getState() : {};
    var cfg = st.bellConfig || {};
    if (cfg.chimeSound !== false) playChimePattern(kind || "masuk");
    if (cfg.voiceSpeech !== false && spokenText) {
      setTimeout(function () { speakAnnouncementId(spokenText); }, 650);
    }
    pushBellNotification(title || "Bel Sekolah", spokenText || title);
  }

  function tickBellEngine(testNow) {
    var store = S();
    if (!store || typeof store.getState !== "function" || typeof store.getTodayBellSchedule !== "function") return [];
    var st = store.getState();
    var cfg = st.bellConfig || {};
    if (!cfg.enabled && !testNow) return [];

    var d = testNow instanceof Date ? testNow : new Date();
    var sched = store.getTodayBellSchedule(d);
    if (!sched || !sched.isSchoolDay || !Array.isArray(sched.slots) || !sched.slots.length) return [];

    var nowMin = d.getHours() * 60 + d.getMinutes();
    var hhmm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    var dateKey = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    var fired = [];

    sched.slots.forEach(function (sl) {
      if (sl.startMin === nowMin) {
        var fKey = dateKey + "|" + hhmm + "|START|" + sl.label;
        if (!firedBellKeys[fKey]) {
          firedBellKeys[fKey] = true;
          var kind = sl.type === "ISTIRAHAT" ? "istirahat" : "masuk";
          var msg = sl.type === "ISTIRAHAT"
            ? ("Waktu " + sl.label + " dimulai, pukul " + sl.startHm)
            : ("Perhatian, bel " + sl.label + " dimulai, pukul " + sl.startHm);
          if (!testNow) ringBellEvent(kind, sl.label + " (" + sl.startHm + ")", msg);
          fired.push({ key: fKey, kind: kind, label: sl.label, msg: msg });
        }
      }
    });

    var lastSlot = sched.slots[sched.slots.length - 1];
    if (lastSlot && lastSlot.endMin === nowMin) {
      var pKey = dateKey + "|" + hhmm + "|PULANG";
      if (!firedBellKeys[pKey]) {
        firedBellKeys[pKey] = true;
        var endMsg = "Kegiatan belajar mengajar hari ini telah selesai, pukul " + lastSlot.endHm + ". Selamat pulang.";
        if (!testNow) ringBellEvent("pulang", "Bel Pulang (" + lastSlot.endHm + ")", endMsg);
        fired.push({ key: pKey, kind: "pulang", label: "Bel Pulang", msg: endMsg });
      }
    }

    var warnMin = Math.max(0, Number(cfg.warnBeforeMin) || 0);
    if (cfg.teacherReminder !== false && warnMin > 0 && typeof store.getMyDistributedSchedule === "function") {
      var myDist = store.getMyDistributedSchedule(null, d);
      (myDist.todaySlots || []).forEach(function (ts) {
        var targetSlot = sched.slots.find(function (sl) { return sl.type === "PELAJARAN" && sl.period === Number(ts.period); });
        if (targetSlot && targetSlot.startMin - warnMin === nowMin) {
          var wKey = dateKey + "|" + hhmm + "|WARN|" + ts.id;
          if (!firedBellKeys[wKey]) {
            firedBellKeys[wKey] = true;
            var wMsg = "Pengingat " + warnMin + " menit lagi: mengajar " + (ts.subject || "-") + " di kelas " + (ts.className || "-");
            if (!testNow) ringBellEvent("warning", "Pengingat Jam Mengajar Guru", wMsg);
            fired.push({ key: wKey, kind: "warning", label: "Pengingat Guru", msg: wMsg });
          }
        }
      });
    }
    return fired;
  }

  function ensureBellDaemon() {
    if (_bellIntervalId || typeof global.setInterval !== "function") return;
    _bellIntervalId = global.setInterval(function () {
      try { tickBellEngine(); } catch (e) {}
    }, 15000);
  }

  // =========================================================================
  // 2. BUKU INDUK ALUMNI & LULUSAN LINTAS TAHUN
  // =========================================================================
  function renderAlumniWorkspace(root, ctx) {
    var store = S();
    var st = store.getState();
    var alumni = Array.isArray(st.alumni) ? st.alumni : [];
    var canEditStu = typeof store.canRole === "function" ? store.canRole("editStudents") : true;
    var canDelStu = typeof store.canRole === "function" ? store.canRole("deleteStudents") : true;
    var yrFilter = String(ctx.almYear || "ALL");
    var q = String(ctx.almQuery || "").trim().toLowerCase();
    var years = Array.from(new Set(alumni.map(function (a) { return a.graduationYear; }).filter(Boolean))).sort().reverse();
    var filtered = alumni.filter(function (a) {
      var mYr = yrFilter === "ALL" || a.graduationYear === yrFilter;
      var mQ = !q || [a.name, a.nis, a.nisn, a.lastClass, a.graduationYear, a.destinationSchool, a.ijazahNumber, a.sklNumber].join(" ").toLowerCase().indexOf(q) >= 0;
      return mYr && mQ;
    });
    var editAlm = canEditStu && ctx.editAlumniId ? alumni.find(function (a) { return a.id === ctx.editAlumniId; }) : null;
    if (!canEditStu || (ctx.editAlumniId && !editAlm)) ctx.editAlumniId = null;

    var curStudentsCount = (st.students || []).length;
    var graduatedCandidates = (st.students || []).filter(function (stu) {
      return stu && (stu.status === "Pindah/Lulus" || /^(VI|IX|XII|6|9|12)([\s\-_.]|$)/i.test(String(stu.className || "")));
    });

    var html = '<div class="ws-subtabs">' +
      '<button type="button" class="ws-subtab" data-sub="main">Data Siswa Aktif (' + curStudentsCount + ')</button>' +
      '<button type="button" class="ws-subtab is-active" data-sub="alumni">Buku Induk Alumni &amp; Lulusan (' + alumni.length + ')</button>' +
      '</div>' +
      '<div class="grid-kpi">' +
      '<div class="kpi-box"><div class="kpi-label">Total Arsip Alumni</div><div class="kpi-val">' + alumni.length + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">Angkatan Kelulusan</div><div class="kpi-val">' + years.length + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">Kandidat Kelas Akhir Aktif</div><div class="kpi-val">' + graduatedCandidates.length + '</div></div>' +
      '</div>' +
      '<div class="sub-card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div style="font-size:0.82rem;">Data alumni tersimpan di <strong>Lapis 1 (Global Lembaga)</strong> sehingga tetap bisa dicari, dicetak SKL, dan dilihat transkrip nilainya lintas tahun.</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
      (canEditStu && graduatedCandidates.length ? '<button type="button" class="btn-primary btn-sm" id="btnAbsorbAlumniNow">' + ico("users", 13) + ' Serap Lulusan Kelas Akhir (' + graduatedCandidates.length + ')</button>' : "") +
      '<button type="button" class="btn-outline btn-sm" id="btnPrintAlumniBook">' + ico("printer", 13) + ' Cetak Buku Induk Alumni PDF</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnExportAlumniCsv">Ekspor CSV</button>' +
      '</div></div>';

    if (canEditStu) {
      html += '<form id="alumniForm" class="sub-card ' + (editAlm ? "edit-form-active" : "") + '" style="margin-bottom:14px;">' +
        (editAlm ? '<div class="edit-banner"><span>Mengedit Alumni: ' + store.esc(editAlm.name) + '</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditAlm">Batal</button></div>' : "") +
        '<h4 style="margin-bottom:8px;">' + (editAlm ? "Edit Arsip Alumni / Mutasi Keluar" : "Tambah Manual Alumni / Mutasi Keluar") + '</h4>' +
        '<div class="grid-3">' +
        '<div class="field-group"><label class="field-label">Nama Lengkap</label><input id="almName" class="input" required value="' + store.esc(editAlm ? editAlm.name : "") + '" placeholder="Nama Alumni" /></div>' +
        '<div class="field-group"><label class="field-label">NIS</label><input id="almNis" class="input" required value="' + store.esc(editAlm ? editAlm.nis : "") + '" placeholder="2301001" /></div>' +
        '<div class="field-group"><label class="field-label">NISN</label><input id="almNisn" class="input" value="' + store.esc(editAlm ? editAlm.nisn : "") + '" placeholder="0081200001" /></div>' +
        '<div class="field-group"><label class="field-label">Kelas Terakhir</label><input id="almClass" class="input" value="' + store.esc(editAlm ? editAlm.lastClass : "IX-A") + '" required /></div>' +
        '<div class="field-group"><label class="field-label">Tahun Lulus / Mutasi</label><input id="almGradYear" class="input" value="' + store.esc(editAlm ? editAlm.graduationYear : (st.school.academicYear || "2025/2026")) + '" required /></div>' +
        '<div class="field-group"><label class="field-label">Status Keluar</label><select id="almStatus" class="select">' +
        ["Lulus", "Mutasi Keluar"].map(function (opt) { return '<option value="' + opt + '" ' + (editAlm && editAlm.status === opt ? "selected" : "") + '>' + opt + '</option>'; }).join("") +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">Nomor SKL</label><input id="almSkl" class="input" value="' + store.esc(editAlm ? editAlm.sklNumber : "") + '" placeholder="400.3.5/012/SKL/2026" /></div>' +
        '<div class="field-group"><label class="field-label">Nomor Seri Ijazah</label><input id="almIjazah" class="input" value="' + store.esc(editAlm ? editAlm.ijazahNumber : "") + '" placeholder="DN-05/D-SMP/..." /></div>' +
        '<div class="field-group"><label class="field-label">Sekolah Lanjutan / Catatan</label><input id="almDest" class="input" value="' + store.esc(editAlm ? editAlm.destinationSchool : "") + '" placeholder="SMAN 1 / SMKN 1 ..." /></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
        '<select id="almGender" class="select" style="width:90px;"><option value="L" ' + (editAlm && editAlm.gender === "L" ? "selected" : "") + '>L</option><option value="P" ' + (editAlm && editAlm.gender === "P" ? "selected" : "") + '>P</option></select>' +
        '<input id="almWa" class="input" style="width:180px;" value="' + store.esc(editAlm ? editAlm.parentPhone : "") + '" placeholder="No. WA Ortu/Alumni" />' +
        '<button type="submit" class="btn-primary btn-sm">' + ico("checkCircle", 14) + (editAlm ? " Simpan Perubahan Alumni" : " Simpan ke Buku Induk Alumni") + '</button>' +
        '</div></form>';
    }

    html += '<div class="sub-card" style="margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
      '<select id="almYearSel" class="select" style="width:190px;"><option value="ALL">Semua Angkatan (' + alumni.length + ')</option>' +
      years.map(function (y) { return '<option value="' + store.esc(y) + '" ' + (yrFilter === y ? "selected" : "") + '>Angkatan ' + store.esc(y) + '</option>'; }).join("") +
      '</select>' +
      '<input id="almSearchInp" class="input" style="flex:1;min-width:210px;" value="' + store.esc(ctx.almQuery || "") + '" placeholder="Cari nama alumni, NIS/NISN, no ijazah, atau sekolah lanjutan..." />' +
      '</div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>Alumni</th><th>NIS / NISN</th><th>Angkatan &amp; Kelas</th><th>SKL &amp; Ijazah</th><th>Tujuan / Status</th><th>Aksi</th></tr></thead><tbody>' +
      (filtered.length ? filtered.map(function (a) {
        return '<tr><td><strong>' + store.esc(a.name) + '</strong> <small>(' + store.esc(a.gender || "L") + ')</small><br><small>' + store.esc(a.parentPhone || "-") + '</small></td>' +
          '<td>' + store.esc(a.nis || "-") + '<br><small>NISN: ' + store.esc(a.nisn || "-") + '</small></td>' +
          '<td><span class="badge badge-ok">' + store.esc(a.graduationYear || "-") + '</span><br><small>Eks ' + store.esc(a.lastClass || "-") + '</small></td>' +
          '<td><small>SKL: ' + store.esc(a.sklNumber || "-") + '<br>Ijazah: ' + store.esc(a.ijazahNumber || "-") + '</small></td>' +
          '<td>' + store.esc(a.destinationSchool || "-") + '<br><span class="badge ' + (a.status === "Lulus" ? "badge-ok" : "badge-warn") + '">' + store.esc(a.status || "Lulus") + '</span></td>' +
          '<td><div class="action-row">' +
          '<button type="button" class="btn-outline btn-sm" data-print-skl="' + store.esc(a.id) + '">' + ico("printer", 13) + ' SKL</button>' +
          '<button type="button" class="btn-outline btn-sm" data-alm-trans="' + store.esc(a.nis || a.name) + '">Transkrip</button>' +
          (canEditStu ? '<button type="button" class="btn-outline btn-sm" data-edit-alm="' + store.esc(a.id) + '">Edit</button>' : "") +
          (canDelStu ? '<button type="button" class="btn-danger btn-sm" data-del-alm="' + store.esc(a.id) + '">Hapus</button>' : "") +
          '</div></td></tr>';
      }).join("") : '<tr><td colspan="6" style="text-align:center;padding:16px;">Belum ada arsip alumni. Klik <em>Serap Lulusan Kelas Akhir</em> atau gunakan fitur Kenaikan Kelas otomatis saat pergantian Tahun Pelajaran.</td></tr>') +
      '</tbody></table></div>';

    root.innerHTML = html;

    root.querySelectorAll(".ws-subtab[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-sub")); });
    });
    var yrSel = root.querySelector("#almYearSel");
    if (yrSel) yrSel.addEventListener("change", function () { ctx.almYear = yrSel.value; ctx.render(); });
    var qInp = root.querySelector("#almSearchInp");
    if (qInp) qInp.addEventListener("input", function () { ctx.almQuery = qInp.value; ctx.render(); });
    var cBtn = root.querySelector("#btnCancelEditAlm");
    if (cBtn) cBtn.addEventListener("click", function () { ctx.editAlumniId = null; ctx.render(); });

    var form = root.querySelector("#alumniForm");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var rec = {
        id: editAlm ? editAlm.id : store.uid("alm"),
        sourceStudentId: editAlm ? (editAlm.sourceStudentId || "") : "",
        name: root.querySelector("#almName").value.trim(),
        nis: root.querySelector("#almNis").value.trim(),
        nisn: root.querySelector("#almNisn").value.trim(),
        lastClass: root.querySelector("#almClass").value.trim(),
        graduationYear: store.normalizeAcademicYear(root.querySelector("#almGradYear").value.trim()),
        graduationDate: editAlm ? (editAlm.graduationDate || store.todayIso()) : store.todayIso(),
        status: root.querySelector("#almStatus").value,
        sklNumber: root.querySelector("#almSkl").value.trim(),
        ijazahNumber: root.querySelector("#almIjazah").value.trim(),
        destinationSchool: root.querySelector("#almDest").value.trim(),
        gender: root.querySelector("#almGender").value === "P" ? "P" : "L",
        parentPhone: root.querySelector("#almWa").value.trim()
      };
      store.mutate(function (s) {
        if (!Array.isArray(s.alumni)) s.alumni = [];
        if (editAlm) s.alumni = s.alumni.map(function (x) { return x.id === rec.id ? rec : x; });
        else s.alumni.unshift(rec);
      }, editAlm ? "Edit Alumni" : "Tambah Alumni", rec.name);
      ctx.editAlumniId = null;
      if (Ui()) Ui().toast("Arsip Alumni Tersimpan", rec.name + " (" + rec.graduationYear + ")", "TERSIMPAN");
    });

    var absorbBtn = root.querySelector("#btnAbsorbAlumniNow");
    if (absorbBtn) absorbBtn.addEventListener("click", function () {
      var addedCount = 0;
      store.mutate(function (s) {
        var recs = (s.students || []).filter(function (stu) {
          return stu && (stu.status === "Pindah/Lulus" || /^(VI|IX|XII|6|9|12)([\s\-_.]|$)/i.test(String(stu.className || "")));
        });
        addedCount = store.archiveGraduatedStudentsToAlumni(s, recs, st.school.academicYear);
      }, "Serap Lulusan ke Alumni");
      if (Ui()) Ui().toast("Alumni Diserap", addedCount + " lulusan dicatat ke Buku Induk Alumni.", "SUKSES");
    });

    var printBookBtn = root.querySelector("#btnPrintAlumniBook");
    if (printBookBtn) printBookBtn.addEventListener("click", function () {
      var body = '<h3>Buku Induk Alumni &amp; Lulusan (' + (yrFilter === "ALL" ? "Semua Angkatan" : "TP " + store.esc(yrFilter)) + ')</h3>' +
        '<table class="rpt"><thead><tr><th>No</th><th>Nama Lengkap</th><th>NIS / NISN</th><th>L/P</th><th>Kelas Akhir</th><th>Tahun Lulus</th><th>No. SKL / Ijazah</th><th>Melanjutkan Ke</th></tr></thead><tbody>' +
        filtered.map(function (a, i) {
          return '<tr><td>' + (i + 1) + '</td><td><strong>' + store.esc(a.name) + '</strong></td><td>' + store.esc(a.nis) + ' / ' + store.esc(a.nisn || "-") + '</td><td>' + store.esc(a.gender || "L") + '</td><td>' + store.esc(a.lastClass || "-") + '</td><td>' + store.esc(a.graduationYear || "-") + '</td><td>SKL: ' + store.esc(a.sklNumber || "-") + '<br>Ijz: ' + store.esc(a.ijazahNumber || "-") + '</td><td>' + store.esc(a.destinationSchool || "-") + '</td></tr>';
        }).join("") +
        '</tbody></table>';
      store.openPrintReport({ title: "Buku Induk Alumni & Lulusan", docType: "ARSIPIJAZAH", landscape: true, qrPayload: "SIMSEKOLAH|ALUMNI|COUNT:" + filtered.length + "|NPSN:" + (st.school.npsn || "-"), bodyHtml: body });
    });

    var expCsvBtn = root.querySelector("#btnExportAlumniCsv");
    if (expCsvBtn) expCsvBtn.addEventListener("click", function () {
      var csvRows = [["Nama", "NIS", "NISN", "L/P", "Kelas Terakhir", "Tahun Lulus", "Status", "No SKL", "No Ijazah", "Melanjutkan Ke", "No WA"]].concat(
        filtered.map(function (a) {
          return [a.name, a.nis, a.nisn, a.gender, a.lastClass, a.graduationYear, a.status, a.sklNumber, a.ijazahNumber, a.destinationSchool, a.parentPhone];
        })
      );
      store.exportCsv("buku_induk_alumni.csv", csvRows);
    });

    root.querySelectorAll("[data-print-skl]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = alumni.find(function (x) { return x.id === b.getAttribute("data-print-skl"); });
        if (!a) return;
        var tr = typeof store.computeCrossSemesterTranscript === "function" ? store.computeCrossSemesterTranscript(a.nis || a.name) : null;
        var sklNo = a.sklNumber || ("400.3.5/" + String(Math.floor(Math.random() * 800 + 100)) + "/SKL/" + new Date().getFullYear());
        var avgTxt = tr && tr.overallAvg ? (" dengan nilai rata-rata transkrip lintas semester sebesar <strong>" + tr.overallAvg + "</strong>") : "";
        var body = '<div style="text-align:center;margin-bottom:14px;"><h3 style="text-decoration:underline;margin-bottom:4px;">SURAT KETERANGAN LULUS</h3><div>Nomor: <strong>' + store.esc(sklNo) + '</strong></div></div>' +
          '<p style="text-align:justify;">Kepala ' + store.esc(st.school.schoolName || "Satuan Pendidikan") + ' menerangkan dengan sesungguhnya bahwa peserta didik di bawah ini:</p>' +
          '<table class="rpt"><tbody>' +
          '<tr><td style="width:210px;">Nama Peserta Didik</td><td><strong>' + store.esc(a.name) + '</strong></td></tr>' +
          '<tr><td>NIS / NISN</td><td>' + store.esc(a.nis || "-") + ' / ' + store.esc(a.nisn || "-") + '</td></tr>' +
          '<tr><td>Kelas Terakhir / Angkatan</td><td>' + store.esc(a.lastClass || "-") + ' (Tahun Pelajaran ' + store.esc(a.graduationYear || "-") + ')</td></tr>' +
          '<tr><td>Status Kelulusan</td><td><strong>' + store.esc(String(a.status || "LULUS").toUpperCase()) + '</strong>' + (a.ijazahNumber ? (' • Seri Ijazah: ' + store.esc(a.ijazahNumber)) : "") + '</td></tr>' +
          '</tbody></table>' +
          '<p style="text-align:justify;margin-top:10px;">Dinyatakan <strong>' + store.esc(String(a.status || "LULUS").toUpperCase()) + '</strong> dari satuan pendidikan sesuai kriteria kelulusan Kurikulum Nasional' + avgTxt + '. Surat keterangan ini berlaku sebagai pengganti ijazah sementara hingga ijazah asli diterbitkan.</p>';
        store.openPrintReport({ title: "Surat Keterangan Lulus (SKL)", docType: "SKL RESMI", qrPayload: "SIMSEKOLAH|SKL:" + (a.nis || a.name) + "|TP:" + (a.graduationYear || "-") + "|NO:" + sklNo, bodyHtml: body });
      });
    });

    root.querySelectorAll("[data-alm-trans]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (typeof global.SimOpenWithPrefill === "function") {
          global.SimOpenWithPrefill("gradebook", "transkrip", { transStu: b.getAttribute("data-alm-trans") });
        }
      });
    });

    root.querySelectorAll("[data-edit-alm]").forEach(function (b) {
      b.addEventListener("click", function () {
        ctx.editAlumniId = b.getAttribute("data-edit-alm");
        ctx.render();
      });
    });

    root.querySelectorAll("[data-del-alm]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canDelStu) return;
        var id = b.getAttribute("data-del-alm");
        var target = alumni.find(function (x) { return x.id === id; });
        if (!target || !Ui()) return;
        Ui().confirm("Hapus Arsip Alumni", "Hapus \"" + target.name + "\" dari Buku Induk Alumni?", function () {
          store.mutate(function (s) {
            s.alumni = (s.alumni || []).filter(function (x) { return x.id !== id; });
          }, "Hapus Alumni", target.name);
        }, "Hapus");
      });
    });
  }

  // =========================================================================
  // 3. TRANSKRIP NILAI LINTAS SEMESTER (SEMESTER 1-6 / NILAI IJAZAH)
  // =========================================================================
  function renderTranscriptWorkspace(root, ctx) {
    var store = S();
    var st = store.getState();
    var allCandidates = [];
    var seenCand = {};
    (st.students || []).forEach(function (s) {
      var k = String(s.nis || s.id || s.name || "").trim();
      if (k && !seenCand[k]) { seenCand[k] = true; allCandidates.push({ key: s.nis || s.id, label: s.name + " (" + (s.className || "-") + " • Aktif)" }); }
    });
    (st.alumni || []).forEach(function (a) {
      var k = String(a.nis || a.id || a.name || "").trim();
      if (k && !seenCand[k]) { seenCand[k] = true; allCandidates.push({ key: a.nis || a.id, label: a.name + " (Eks " + (a.lastClass || "-") + " • Alumni " + (a.graduationYear || "") + ")" }); }
    });
    var selectedKey = ctx.transStu || (allCandidates[0] ? allCandidates[0].key : "");
    var tr = selectedKey && typeof store.computeCrossSemesterTranscript === "function" ? store.computeCrossSemesterTranscript(selectedKey) : null;

    var html = '<div class="ws-subtabs">' +
      '<button type="button" class="ws-subtab" data-sub="rekap">Rekap KKTP &amp; Multi-Kolom</button>' +
      '<button type="button" class="ws-subtab" data-sub="harian">Nilai Harian (Formatif)</button>' +
      '<button type="button" class="ws-subtab" data-sub="katrol">Katrol Nilai (5 Metode)</button>' +
      '<button type="button" class="ws-subtab" data-sub="ljk">Koreksi LJK &amp; Analisis Remedial</button>' +
      '<button type="button" class="ws-subtab" data-sub="omr">Scanner LJK OMR Kamera + KR-20</button>' +
      '<button type="button" class="ws-subtab is-active" data-sub="transkrip">Transkrip Lintas Semester (1–6)</button>' +
      '</div>' +
      '<div class="panel-card" style="margin-bottom:12px;">' +
      '<h4>Transkrip Nilai Gabungan Lintas Semester (Semester 1–6 / Nilai Ijazah)</h4>' +
      '<p style="font-size:0.8rem;color:var(--text-muted);margin:4px 0 10px;">Menarik otomatis riwayat nilai peserta didik atau alumni dari seluruh brankas semester &amp; tahun pelajaran tersimpan (<code>periodVault</code>).</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
      '<select id="transStuSel" class="select" style="flex:1;min-width:250px;">' +
      (allCandidates.length ? allCandidates.map(function (c) {
        return '<option value="' + store.esc(c.key) + '" ' + (selectedKey === c.key ? "selected" : "") + '>' + store.esc(c.label) + '</option>';
      }).join("") : '<option value="">Belum ada data siswa/alumni</option>') +
      '</select>' +
      (tr ? '<button type="button" class="btn-primary btn-sm" id="btnPrintTranskripPdf">' + ico("printer", 14) + ' Cetak Transkrip Nilai Lintas Semester PDF</button>' : "") +
      (tr ? '<button type="button" class="btn-outline btn-sm" id="btnExportTranskripCsv">Ekspor CSV</button>' : "") +
      '</div></div>';

    if (tr) {
      var colsHead = tr.periods.map(function (p) { return '<th>' + store.esc(p.shortLabel || p.label) + '</th>'; }).join("");
      html += '<div class="grid-kpi">' +
        '<div class="kpi-box"><div class="kpi-label">Siswa / Alumni</div><div class="kpi-val" style="font-size:1rem;">' + store.esc(tr.student.name) + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Semester Tercatat</div><div class="kpi-val">' + tr.periods.length + ' Sem</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Rata-Rata Akhir (Nilai Ijazah)</div><div class="kpi-val">' + tr.overallAvg + '</div></div>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Mata Pelajaran</th>' + colsHead + '<th>Rata-Rata Akhir</th><th>Status KKTP (' + tr.kktpThreshold + ')</th></tr></thead><tbody>' +
        (tr.subjects.length ? tr.subjects.map(function (subRow) {
          var tds = tr.periods.map(function (p) {
            var v = subRow.byPeriod[p.key];
            return '<td>' + (v !== undefined ? '<strong>' + v + '</strong>' : '<span style="color:var(--text-muted);">-</span>') + '</td>';
          }).join("");
          var okPass = subRow.avg >= tr.kktpThreshold;
          return '<tr><td><strong>' + store.esc(subRow.subject) + '</strong></td>' + tds +
            '<td><strong>' + subRow.avg + '</strong></td>' +
            '<td><span class="badge ' + (okPass ? "badge-ok" : "badge-warn") + '">' + (okPass ? "Tuntas" : "Perlu Pembinaan") + '</span></td></tr>';
        }).join("") : '<tr><td colspan="' + (tr.periods.length + 3) + '" style="text-align:center;padding:14px;">Belum ada nilai terekam di periode mana pun untuk siswa ini.</td></tr>') +
        (tr.periods.length ? '<tr style="background:var(--surface-soft);"><td><strong>RATA-RATA PER SEMESTER</strong></td>' +
          tr.periods.map(function (p) { return '<td><strong>' + p.semesterAvg + '</strong></td>'; }).join("") +
          '<td><strong>' + tr.overallAvg + '</strong></td><td><span class="badge badge-ok">Gabungan</span></td></tr>' : "") +
        '</tbody></table></div>';
    } else {
      html += '<div class="sub-card">Pilih siswa atau alumni pada daftar di atas untuk menampilkan rekap nilai gabungan lintas semester.</div>';
    }

    root.innerHTML = html;
    root.querySelectorAll(".ws-subtab[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-sub")); });
    });
    var sel = root.querySelector("#transStuSel");
    if (sel) sel.addEventListener("change", function () { ctx.transStu = sel.value; ctx.render(); });

    var btnPdf = root.querySelector("#btnPrintTranskripPdf");
    if (btnPdf && tr) btnPdf.addEventListener("click", function () {
      var perHeads = tr.periods.map(function (p) { return '<th>' + store.esc(p.label) + '</th>'; }).join("");
      var rowsHtml = tr.subjects.map(function (sr, idx) {
        return '<tr><td>' + (idx + 1) + '</td><td><strong>' + store.esc(sr.subject) + '</strong></td>' +
          tr.periods.map(function (p) { return '<td style="text-align:center;">' + (sr.byPeriod[p.key] !== undefined ? sr.byPeriod[p.key] : "-") + '</td>'; }).join("") +
          '<td style="text-align:center;"><strong>' + sr.avg + '</strong></td></tr>';
      }).join("");
      var body = '<div style="margin-bottom:10px;"><table class="rpt"><tbody>' +
        '<tr><td style="width:180px;">Nama Lengkap</td><td><strong>' + store.esc(tr.student.name) + '</strong></td><td style="width:160px;">NIS / NISN</td><td>' + store.esc(tr.student.nis || "-") + ' / ' + store.esc(tr.student.nisn || "-") + '</td></tr>' +
        '<tr><td>Kelas / Angkatan</td><td>' + store.esc(tr.student.className || tr.student.lastClass || "-") + '</td><td>Rata-Rata Gabungan</td><td><strong>' + tr.overallAvg + '</strong></td></tr>' +
        '</tbody></table></div>' +
        '<table class="rpt"><thead><tr><th>No</th><th>Mata Pelajaran</th>' + perHeads + '<th>Rata-Rata Akhir</th></tr></thead><tbody>' +
        rowsHtml +
        '<tr><td colspan="' + (tr.periods.length + 2) + '"><strong>RATA-RATA TRANSKRIP LINTAS SEMESTER (NILAI GABUNGAN)</strong></td><td style="text-align:center;"><strong>' + tr.overallAvg + '</strong></td></tr>' +
        '</tbody></table>';
      store.openPrintReport({ title: "Transkrip Nilai Gabungan Lintas Semester", docType: "TRANSKRIP RAPOR", landscape: tr.periods.length > 4, qrPayload: "SIMSEKOLAH|TRANSKRIP:" + (tr.student.nis || tr.student.name) + "|AVG:" + tr.overallAvg, bodyHtml: body });
    });

    var btnCsv = root.querySelector("#btnExportTranskripCsv");
    if (btnCsv && tr) btnCsv.addEventListener("click", function () {
      var headers = ["Mata Pelajaran"].concat(tr.periods.map(function (p) { return p.label; }), ["Rata-Rata Akhir"]);
      var rows = [headers].concat(tr.subjects.map(function (sr) {
        return [sr.subject].concat(tr.periods.map(function (p) { return sr.byPeriod[p.key] !== undefined ? sr.byPeriod[p.key] : ""; }), [sr.avg]);
      }));
      store.exportCsv("transkrip_" + (tr.student.nis || tr.student.name).replace(/\W+/g, "_") + ".csv", rows);
    });
  }

  // =========================================================================
  // 4. REKAP KEHADIRAN MENGAJAR GURU OTOMATIS (JURNAL VS JADWAL WAKA)
  // =========================================================================
  function renderTeacherRecapWorkspace(root, ctx) {
    var store = S();
    var st = store.getState();
    var months = Array.from(new Set((st.journals || []).map(function (j) { return String(j.date || "").slice(0, 7); }).filter(Boolean))).sort().reverse();
    var monthSel = ctx.rekapMonth || "ALL";
    var weeksVal = ctx.rekapWeeks || "";
    var recap = typeof store.computeTeacherTeachingRecap === "function"
      ? store.computeTeacherTeachingRecap({ month: monthSel, weeksCount: weeksVal ? Number(weeksVal) : undefined })
      : { month: monthSel, weeksCount: 4, totalJournals: 0, rows: [] };
    var rows = recap.rows || [];
    var avgPct = rows.length ? Math.round(rows.reduce(function (a, r) { return a + r.compliancePct; }, 0) / rows.length) : 0;
    var okCnt = rows.filter(function (r) { return r.compliancePct >= 85; }).length;
    var lowCnt = rows.filter(function (r) { return r.targetJp > 0 && r.compliancePct < 55; }).length;

    var html = '<div class="ws-subtabs">' +
      '<button type="button" class="ws-subtab" data-sub="bel">1. Preset Bel (Sen-Kam / Jumat / Sabtu / Ramadan)</button>' +
      '<button type="button" class="ws-subtab" data-sub="jadwal">2. Jadwal Anti-Bentrok &amp; Impor aSc (' + (st.wakaSchedule || []).length + ')</button>' +
      '<button type="button" class="ws-subtab" data-sub="solver">3. Auto-Solver Otomatis (' + (st.wakaLoads || []).length + ')</button>' +
      '<button type="button" class="ws-subtab" data-sub="jtm">4. Validasi JTM &amp; Guru Izin</button>' +
      '<button type="button" class="ws-subtab" data-sub="ekspor">5. Excel .xlsx &amp; SK JTM PDF</button>' +
      '<button type="button" class="ws-subtab is-active" data-sub="rekapguru">6. Rekap Mengajar Guru (Jurnal vs Jadwal)</button>' +
      '</div>' +
      '<div class="grid-kpi">' +
      '<div class="kpi-box"><div class="kpi-label">Rata-Rata Kepatuhan Jurnal</div><div class="kpi-val">' + avgPct + '%</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">Guru Lengkap (≥ 85%)</div><div class="kpi-val">' + okCnt + ' / ' + rows.length + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">Perlu Tindak Lanjut (&lt; 55%)</div><div class="kpi-val">' + lowCnt + '</div></div>' +
      '</div>' +
      '<div class="panel-card" style="margin-bottom:12px;">' +
      '<h4>Filter Periode Evaluasi &amp; Ekspor Supervisi Kinerja Mengajar Guru</h4>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:8px;">' +
      '<div class="field-group" style="margin:0;min-width:190px;"><label class="field-label">Bulan Jurnal</label><select id="rekapMonthSel" class="select"><option value="ALL">Semua Bulan Periode Aktif</option>' +
      months.map(function (m) { return '<option value="' + store.esc(m) + '" ' + (monthSel === m ? "selected" : "") + '>' + store.esc(m) + '</option>'; }).join("") +
      '</select></div>' +
      '<div class="field-group" style="margin:0;width:140px;"><label class="field-label">Minggu Efektif</label><input id="rekapWeeksInp" type="number" min="1" max="24" class="input" value="' + recap.weeksCount + '" /></div>' +
      '<button type="button" class="btn-primary btn-sm" id="btnPrintRecapGuru">' + ico("printer", 14) + ' Cetak Laporan Kinerja Guru PDF</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnExportRecapGuruCsv">Ekspor CSV</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnOpenKioskFromRecap">Buka Kiosk Piket Live</button>' +
      '</div></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>Guru</th><th>JTM/Mg</th><th>Target (' + recap.weeksCount + ' Mg)</th><th>Jurnal &amp; Pengganti</th><th>JP Terealisasi</th><th>Kepatuhan</th><th>Status</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (r) {
        var bCls = r.compliancePct >= 85 ? "badge-ok" : r.compliancePct >= 55 ? "badge-warn" : (r.targetJp === 0 ? "" : "badge-danger");
        return '<tr><td><strong>' + store.esc(r.teacher) + '</strong><br><small>' + store.esc((r.subjects || []).join(", ") || "-") + '</small></td>' +
          '<td>' + r.weeklyJp + ' JP</td>' +
          '<td>' + r.targetJp + ' JP</td>' +
          '<td>' + r.journalCount + ' jurnal' + (r.subCoveredCount ? (' (+' + r.subCoveredCount + ' gantikan)') : "") + '</td>' +
          '<td><strong>' + r.filledJp + ' JP</strong></td>' +
          '<td><strong>' + r.compliancePct + '%</strong></td>' +
          '<td><span class="badge ' + bCls + '">' + store.esc(r.statusLabel) + '</span></td></tr>';
      }).join("") : '<tr><td colspan="7" style="text-align:center;padding:14px;">Belum ada jadwal guru atau jurnal mengajar pada periode ini.</td></tr>') +
      '</tbody></table></div>';

    root.innerHTML = html;
    root.querySelectorAll(".ws-subtab[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-sub")); });
    });
    var mSel = root.querySelector("#rekapMonthSel");
    if (mSel) mSel.addEventListener("change", function () { ctx.rekapMonth = mSel.value; ctx.render(); });
    var wInp = root.querySelector("#rekapWeeksInp");
    if (wInp) wInp.addEventListener("change", function () { ctx.rekapWeeks = wInp.value; ctx.render(); });
    var kBtn = root.querySelector("#btnOpenKioskFromRecap");
    if (kBtn) kBtn.addEventListener("click", openKioskOverlay);

    var pBtn = root.querySelector("#btnPrintRecapGuru");
    if (pBtn) pBtn.addEventListener("click", function () {
      var body = '<p><strong>Periode Evaluasi:</strong> ' + (monthSel === "ALL" ? "Seluruh Semester Aktif" : store.esc(monthSel)) + ' &bull; <strong>Dasar Perhitungan:</strong> ' + recap.weeksCount + ' Minggu Efektif</p>' +
        '<table class="rpt"><thead><tr><th>No</th><th>Nama Guru &amp; NIP</th><th>Beban JTM</th><th>Target JP</th><th>Jurnal Terisi</th><th>Realisasi JP</th><th>%</th><th>Status</th></tr></thead><tbody>' +
        rows.map(function (r, idx) {
          return '<tr><td>' + (idx + 1) + '</td><td><strong>' + store.esc(r.teacher) + '</strong><br>NIP. ' + store.esc(r.nip || "-") + '</td><td>' + r.weeklyJp + ' JP/mg</td><td>' + r.targetJp + ' JP</td><td>' + r.journalCount + ' + ' + r.subCoveredCount + ' pgg</td><td><strong>' + r.filledJp + ' JP</strong></td><td><strong>' + r.compliancePct + '%</strong></td><td>' + store.esc(r.statusLabel) + '</td></tr>';
        }).join("") +
        '</tbody></table>';
      store.openPrintReport({ title: "Rekap Kehadiran & Kepatuhan Mengajar Guru", docType: "SUPERVISI WAKA", landscape: true, qrPayload: "SIMSEKOLAH|REKAP_GURU|AVG:" + avgPct + "%|NPSN:" + (st.school.npsn || "-"), bodyHtml: body });
    });

    var cBtn = root.querySelector("#btnExportRecapGuruCsv");
    if (cBtn) cBtn.addEventListener("click", function () {
      var csvRows = [["Nama Guru", "NIP", "JTM/Mg", "Target JP", "Jurnal", "Pengganti", "Realisasi JP", "Kepatuhan (%)", "Status"]].concat(
        rows.map(function (r) {
          return [r.teacher, r.nip, r.weeklyJp, r.targetJp, r.journalCount, r.subCoveredCount, r.filledJp, r.compliancePct, r.statusLabel];
        })
      );
      store.exportCsv("rekap_mengajar_guru.csv", csvRows);
    });
  }

  // =========================================================================
  // 5. BEL OTOMATIS PANEL DI WAKA -> PRESET BEL
  // =========================================================================
  function mountBellControlsInWakaBel(root) {
    var store = S();
    if (!store || !root) return;
    var st = store.getState();
    var cfg = st.bellConfig || {};
    var sched = typeof store.getTodayBellSchedule === "function" ? store.getTodayBellSchedule() : { dayName: "-", presetLabel: "Normal", slots: [] };
    var live = typeof store.getLiveKioskSnapshot === "function" ? store.getLiveKioskSnapshot() : null;

    var host = document.createElement("div");
    host.className = "panel-card";
    host.style.marginTop = "14px";
    host.id = "wakaAutoBellPanel";
    host.innerHTML = '<h4>Bel Sekolah Otomatis &amp; Pengingat Pergantian Jam (Audio + Suara)</h4>' +
      '<p style="font-size:0.8rem;color:var(--text-muted);margin:4px 0 10px;">Menggunakan <strong>' + store.esc(sched.presetLabel) + ' (' + store.esc(sched.dayName) + ')</strong> secara real-time selama halaman SIM Sekolah Pro dibuka di perangkat piket / ruang guru.</p>' +
      (live ? '<div class="sub-card" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
        '<div><strong>Status Saat Ini (' + store.esc(live.clockStr) + '):</strong> ' + store.esc(live.statusText) + '</div>' +
        '<span class="badge ' + (live.currentSlot ? "badge-ok" : "badge-warn") + '">' + (live.nextSlot ? ("Bel berikut: " + store.esc(live.nextSlot.label) + " (" + live.minutesToNextBell + " mnt lagi)") : "Tidak ada bel tersisa") + '</span>' +
        '</div>' : "") +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-bottom:10px;">' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;"><input type="checkbox" id="chkBellAuto" ' + (cfg.enabled ? "checked" : "") + ' /> <strong>Aktifkan Bel Sekolah Otomatis</strong></label>' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;"><input type="checkbox" id="chkBellChime" ' + (cfg.chimeSound !== false ? "checked" : "") + ' /> Putar Nada Bel Westminster (Audio)</label>' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;"><input type="checkbox" id="chkBellSpeech" ' + (cfg.voiceSpeech !== false ? "checked" : "") + ' /> Suara Pengumuman Bahasa Indonesia</label>' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;"><input type="checkbox" id="chkBellTeacherWarn" ' + (cfg.teacherReminder !== false ? "checked" : "") + ' /> Pengingat Guru <input id="inpBellWarnMin" type="number" min="1" max="30" class="input" style="width:58px;padding:3px 6px;" value="' + (Number(cfg.warnBeforeMin) || 5) + '" /> mnt sblm kelas</label>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
      '<button type="button" class="btn-outline btn-sm" id="btnTestBellMasuk">Uji Bel Masuk</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnTestBellIstirahat">Uji Bel Istirahat</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnTestBellPulang">Uji Bel Pulang</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnPermBellNotify">Izin Notifikasi Desktop/HP</button>' +
      '<button type="button" class="btn-primary btn-sm" id="btnOpenKioskFromBel">Buka Layar Kiosk Piket</button>' +
      '</div>';

    root.appendChild(host);

    function saveCfgPatch() {
      store.mutate(function (s) {
        s.bellConfig = Object.assign({}, s.bellConfig || {}, {
          enabled: Boolean(host.querySelector("#chkBellAuto").checked),
          chimeSound: Boolean(host.querySelector("#chkBellChime").checked),
          voiceSpeech: Boolean(host.querySelector("#chkBellSpeech").checked),
          teacherReminder: Boolean(host.querySelector("#chkBellTeacherWarn").checked),
          warnBeforeMin: Math.min(30, Math.max(1, Number(host.querySelector("#inpBellWarnMin").value) || 5))
        });
      }, "Ubah Pengaturan Bel Otomatis");
      ensureBellDaemon();
    }

    ["#chkBellAuto", "#chkBellChime", "#chkBellSpeech", "#chkBellTeacherWarn", "#inpBellWarnMin"].forEach(function (sel) {
      var el = host.querySelector(sel);
      if (el) el.addEventListener("change", saveCfgPatch);
    });
    var btnTm = host.querySelector("#btnTestBellMasuk");
    if (btnTm) btnTm.addEventListener("click", function () {
      ringBellEvent("masuk", "Uji Bel Masuk Kelas", "Perhatian, bel masuk jam pelajaran dimulai. Selamat belajar.");
    });
    var btnTi = host.querySelector("#btnTestBellIstirahat");
    if (btnTi) btnTi.addEventListener("click", function () {
      ringBellEvent("istirahat", "Uji Bel Istirahat", "Perhatian, waktu istirahat pertama dimulai.");
    });
    var btnTp = host.querySelector("#btnTestBellPulang");
    if (btnTp) btnTp.addEventListener("click", function () {
      ringBellEvent("pulang", "Uji Bel Pulang", "Kegiatan belajar mengajar hari ini selesai. Hati-hati di jalan.");
    });
    var btnPn = host.querySelector("#btnPermBellNotify");
    if (btnPn) btnPn.addEventListener("click", function () {
      if (!global.Notification || typeof global.Notification.requestPermission !== "function") {
        if (Ui()) Ui().toast("Notifikasi Browser", "Perangkat ini menggunakan toast in-app sebagai pengingat.", "INFO");
        return;
      }
      global.Notification.requestPermission().then(function (perm) {
        store.mutate(function (s) { s.bellConfig = Object.assign({}, s.bellConfig || {}, { desktopNotify: perm === "granted" }); });
        if (Ui()) Ui().toast("Izin Notifikasi", perm === "granted" ? "Notifikasi Desktop/HP aktif!" : "Izin ditolak browser; pengingat tetap tampil di layar aplikasi.", "INFO");
      });
    });
    var btnOkb = host.querySelector("#btnOpenKioskFromBel");
    if (btnOkb) btnOkb.addEventListener("click", openKioskOverlay);
  }

  // =========================================================================
  // 6. MODE KIOSK PIKET RUANG GURU FULLSCREEN (REAL-TIME WALLBOARD)
  // =========================================================================
  var _kioskTimer = null;
  var _kioskSimHm = "";

  function buildSimDate() {
    var d = new Date();
    if (_kioskSimHm && /^\d{2}:\d{2}$/.test(_kioskSimHm)) {
      var pts = _kioskSimHm.split(":");
      d.setHours(Number(pts[0]), Number(pts[1]), 0, 0);
    }
    return d;
  }

  function renderKioskContents(overlay) {
    var store = S();
    if (!overlay || !store || typeof store.getLiveKioskSnapshot !== "function") return;
    var st = store.getState();
    var snap = store.getLiveKioskSnapshot(buildSimDate());
    var bellOn = Boolean(st.bellConfig && st.bellConfig.enabled);

    var body = '<div class="kiosk-shell">' +
      '<div class="kiosk-topbar">' +
      '<div>' +
      '<div class="kiosk-brand">' + store.esc(st.school.schoolName || "SIM Sekolah Pro") + ' &bull; Mode Kiosk Piket Ruang Guru</div>' +
      '<div class="kiosk-sub">' + store.esc(snap.dayName) + ', ' + store.esc(snap.dateIso) + ' &bull; Preset Bel: <strong>' + store.esc(snap.presetLabel) + '</strong> &bull; TP ' + store.esc((st.school && st.school.academicYear) || "2026/2027") + ' (' + store.esc((st.school && st.school.semester) || "Ganjil") + ')</div>' +
      '</div>' +
      '<div class="kiosk-clock-box">' +
      '<div class="kiosk-clock">' + store.esc(snap.clockStr) + '</div>' +
      '<div class="kiosk-pill">' + store.esc(snap.statusText) + (snap.nextSlot ? (' • Berikutnya: ' + store.esc(snap.nextSlot.label) + ' (' + snap.minutesToNextBell + ' mnt)') : "") + '</div>' +
      '</div>' +
      '<div class="kiosk-controls">' +
      '<span class="kiosk-badge ' + (bellOn ? "is-on" : "") + '">' + (bellOn ? "Bel Otomatis Aktif" : "Bel Manual") + '</span>' +
      '<input id="kioskSimTimeInp" type="time" class="kiosk-time-inp" value="' + store.esc(_kioskSimHm) + '" title="Simulasi lihat jadwal pada jam tertentu" />' +
      (_kioskSimHm ? '<button type="button" class="btn-outline btn-sm" id="kioskResetSimBtn">Jam Asli</button>' : "") +
      '<button type="button" class="btn-danger btn-sm" id="kioskCloseBtn">Tutup Kiosk</button>' +
      '</div></div>' +

      '<div class="kiosk-main-grid">' +
      '<div>' +
      '<h3 class="kiosk-sec-title">Jadwal Mengajar Berjalan per Kelas (' + snap.activeRooms.length + ' Rombel)</h3>' +
      '<div class="kiosk-rooms-grid">' +
      (snap.activeRooms.length ? snap.activeRooms.map(function (rm) {
        var cardCls = rm.status !== "MENGAJAR" ? "is-idle" : (rm.isReplaced ? "is-replaced" : "is-active");
        var statusTag = rm.status !== "MENGAJAR"
          ? rm.status
          : (rm.isReplaced ? "DIGANTIKAN" : "MENGAJAR");
        return '<div class="kiosk-room-card ' + cardCls + '">' +
          '<div class="kiosk-room-head"><strong>Kelas ' + store.esc(rm.className) + '</strong><span class="kiosk-tag">' + store.esc(statusTag) + '</span></div>' +
          (rm.status === "MENGAJAR"
            ? ('<div class="kiosk-subj">' + store.esc(rm.subject) + '</div>' +
               '<div class="kiosk-teacher">' + store.esc(rm.teacher) + '</div>' +
               (rm.isReplaced ? ('<div class="kiosk-replace-note">Menggantikan: ' + store.esc(rm.originalTeacher) + ' (' + store.esc(rm.reason || "Izin") + ')</div>') : "") +
               '<div class="kiosk-time">' + store.esc(rm.jpRange || "") + (rm.room ? (" • R. " + store.esc(rm.room)) : "") + '</div>')
            : ('<div class="kiosk-empty">' + (rm.status === "ISTIRAHAT" ? "Jam Istirahat Sekolah" : rm.status === "KOSONG" ? "Tidak ada guru terjadwal" : store.esc(snap.statusText)) + '</div>')) +
          '</div>';
      }).join("") : '<div class="kiosk-empty">Belum ada kelas terdaftar di Preset Bel / Jadwal Waka.</div>') +
      '</div></div>' +

      '<div class="kiosk-sidebar">' +
      '<div class="kiosk-panel">' +
      '<h3 class="kiosk-sec-title">Guru Izin &amp; Pengganti Hari Ini (' + snap.todaySubstitutes.length + ')</h3>' +
      (snap.todaySubstitutes.length ? snap.todaySubstitutes.map(function (sb) {
        return '<div class="kiosk-sub-item"><strong>' + store.esc(sb.absentTeacher) + ' → ' + store.esc(sb.substituteTeacher) + '</strong><div>' + store.esc(sb.className + " • " + sb.subject + " (" + (sb.periodLabel || ("JP " + (sb.period || "-"))) + ")") + '</div><small>' + store.esc(sb.reason || "Izin") + '</small></div>';
      }).join("") : '<div class="kiosk-empty">Semua guru terjadwal hadir normal.</div>') +
      '</div>' +
      '<div class="kiosk-panel" style="margin-top:12px;">' +
      '<h3 class="kiosk-sec-title">Timeline Bel ' + store.esc(snap.dayName) + '</h3>' +
      '<div class="kiosk-slots-list">' +
      snap.allDaySlots.map(function (sl) {
        var cur = snap.currentSlot && snap.currentSlot.label === sl.label && snap.currentSlot.startHm === sl.startHm;
        return '<div class="kiosk-slot-row ' + (cur ? "is-now" : "") + '"><span>' + store.esc(sl.label) + '</span><strong>' + store.esc(sl.timeRange) + '</strong></div>';
      }).join("") +
      '</div></div></div></div>' +

      '<div class="kiosk-ticker">' +
      '<strong>PENGUMUMAN SEKOLAH:</strong> ' +
      (snap.announcements.length ? snap.announcements.map(function (a) { return store.esc((a.title || "Info") + ": " + (a.body || "")); }).join("  •  ") : "Selamat melaksanakan kegiatan pembelajaran. Pastikan jurnal mengajar diisi setelah jam pelajaran selesai.") +
      '</div></div>';

    overlay.innerHTML = body;
    var simInp = overlay.querySelector("#kioskSimTimeInp");
    if (simInp) simInp.addEventListener("change", function () { _kioskSimHm = simInp.value || ""; renderKioskContents(overlay); });
    var rstBtn = overlay.querySelector("#kioskResetSimBtn");
    if (rstBtn) rstBtn.addEventListener("click", function () { _kioskSimHm = ""; renderKioskContents(overlay); });
    var closeBtn = overlay.querySelector("#kioskCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeKioskOverlay);
  }

  function openKioskOverlay() {
    if (typeof global.document === "undefined") return;
    var doc = global.document;
    var overlay = doc.getElementById("kioskOverlay");
    if (!overlay) {
      overlay = doc.createElement("div");
      overlay.id = "kioskOverlay";
      overlay.className = "kiosk-backdrop";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-label", "Mode Kiosk Piket Ruang Guru");
      doc.body.appendChild(overlay);
    }
    overlay.style.display = "flex";
    renderKioskContents(overlay);
    if (_kioskTimer) global.clearInterval(_kioskTimer);
    if (typeof global.setInterval === "function") {
      _kioskTimer = global.setInterval(function () {
        if (!overlay || overlay.style.display === "none") return;
        renderKioskContents(overlay);
      }, 1000);
    }
  }

  function closeKioskOverlay() {
    if (_kioskTimer) { global.clearInterval(_kioskTimer); _kioskTimer = null; }
    if (typeof global.document === "undefined") return;
    var overlay = global.document.getElementById("kioskOverlay");
    if (overlay) overlay.style.display = "none";
  }

  // =========================================================================
  // 7. WRAP EXISTING WORKSPACE HANDLERS SEAMLESSLY (ZERO DUPLICATE CODE)
  // =========================================================================
  function installWorkspaceHooks() {
    var Core = global.SimCoreModules;
    var Ops = global.SimOpsModules;
    var store = S();
    if (!Core || !Ops || !store) return;

    if (typeof Core.students === "function" && !Core.students.__proV310) {
      var origStudents = Core.students;
      Core.students = function (root, ctx) {
        if (ctx && ctx.subTab === "alumni") return renderAlumniWorkspace(root, ctx);
        origStudents(root, ctx);
        var st = store.getState();
        var almCount = Array.isArray(st.alumni) ? st.alumni.length : 0;
        var stuCount = Array.isArray(st.students) ? st.students.length : 0;
        var navHtml = '<div class="ws-subtabs" id="stuProSubtabs">' +
          '<button type="button" class="ws-subtab is-active" data-sub="main">Data Siswa Aktif (' + stuCount + ')</button>' +
          '<button type="button" class="ws-subtab" data-sub="alumni">Buku Induk Alumni &amp; Lulusan (' + almCount + ')</button>' +
          '</div>';
        if (typeof root.insertAdjacentHTML === "function") {
          root.insertAdjacentHTML("afterbegin", navHtml);
        }
        root.querySelectorAll("#stuProSubtabs .ws-subtab[data-sub]").forEach(function (b) {
          b.addEventListener("click", function () { if (ctx && ctx.setSubTab) ctx.setSubTab(b.getAttribute("data-sub")); });
        });
      };
      Core.students.__proV310 = true;
    }

    if (typeof Core.gradebook === "function" && !Core.gradebook.__proV310) {
      var origGradebook = Core.gradebook;
      Core.gradebook = function (root, ctx) {
        if (ctx && ctx.subTab === "transkrip") return renderTranscriptWorkspace(root, ctx);
        origGradebook(root, ctx);
        var tabsBar = root.querySelector ? root.querySelector(".ws-subtabs") : null;
        if (tabsBar && typeof tabsBar.insertAdjacentHTML === "function") {
          tabsBar.insertAdjacentHTML("beforeend", '<button type="button" class="ws-subtab" data-sub="transkrip">6. Transkrip Lintas Semester (1–6)</button>');
          var newTab = tabsBar.querySelector('[data-sub="transkrip"]');
          if (newTab) newTab.addEventListener("click", function () { if (ctx && ctx.setSubTab) ctx.setSubTab("transkrip"); });
        }
      };
      Core.gradebook.__proV310 = true;
    }

    if (typeof Ops.waka === "function" && !Ops.waka.__proV310) {
      var origWaka = Ops.waka;
      Ops.waka = function (root, ctx) {
        if (ctx && ctx.subTab === "rekapguru") return renderTeacherRecapWorkspace(root, ctx);
        origWaka(root, ctx);
        var tabsBar = root.querySelector ? root.querySelector(".ws-subtabs") : null;
        if (tabsBar && typeof tabsBar.insertAdjacentHTML === "function") {
          tabsBar.insertAdjacentHTML("beforeend", '<button type="button" class="ws-subtab" data-sub="rekapguru">6. Rekap Mengajar Guru</button><button type="button" class="ws-subtab" id="btnWakaKioskTab">Mode Kiosk Piket</button>');
          var newTab = tabsBar.querySelector('[data-sub="rekapguru"]');
          if (newTab) newTab.addEventListener("click", function () { if (ctx && ctx.setSubTab) ctx.setSubTab("rekapguru"); });
          var kTab = tabsBar.querySelector("#btnWakaKioskTab");
          if (kTab) kTab.addEventListener("click", openKioskOverlay);
        }
        if (ctx && ctx.subTab === "bel") {
          mountBellControlsInWakaBel(root);
        }
      };
      Ops.waka.__proV310 = true;
    }
  }

  installWorkspaceHooks();
  ensureBellDaemon();

  global.SimProAddons = {
    version: "3.10.0",
    playChimePattern: playChimePattern,
    ringBellEvent: ringBellEvent,
    tickBellEngine: tickBellEngine,
    openKiosk: openKioskOverlay,
    closeKiosk: closeKioskOverlay,
    renderKioskContents: renderKioskContents,
    installWorkspaceHooks: installWorkspaceHooks
  };
})(window);
