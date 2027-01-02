(function (global) {
  "use strict";

  function getStore() { return global.SimStore; }
  function ico(n, s) { return global.SimIcons ? global.SimIcons.get(n, s || 16) : ""; }
  function ui() {
    return global.SimUI || {
      toast: function (t, m) { if (global.console && console.info) console.info("[SIM]", t, m || ""); },
      confirm: function (t, m, cb) { if (typeof confirm !== "function" || confirm(m || t)) cb(); },
      openEditModal: null
    };
  }

  function lockControls(root, selectors) {
    if (!root || !Array.isArray(selectors)) return;
    selectors.forEach(function (sel) {
      root.querySelectorAll(sel).forEach(function (el) {
        if (!el) return;
        el.disabled = true;
        if (el.tagName === "A" || el.tagName === "LABEL") {
          el.style.pointerEvents = "none";
          el.style.opacity = "0.55";
        } else {
          el.style.opacity = "0.62";
          if (el.type === "file" && el.parentElement && el.parentElement.tagName === "LABEL") {
            el.parentElement.style.pointerEvents = "none";
            el.parentElement.style.opacity = "0.55";
          }
        }
      });
    });
  }

  function authorityBannerHtml(roleLabel, msg) {
    return '<div class="sub-card" data-authority-banner="1" style="margin-bottom:12px;border-color:var(--warn);background:rgba(245,158,11,0.08);">' +
      '<strong>Mode Otoritas Terbatas (' + getStore().esc(roleLabel) + '):</strong> ' + msg +
      '</div>';
  }

  var SEVEN_HABITS = [
    "Bangun Pagi",
    "Beribadah",
    "Berolahraga",
    "Makan Sehat & Bergizi",
    "Gemar Belajar",
    "Bermasyarakat",
    "Tidur Cepat"
  ];

  var OpsModules = {};

  function buildBarSvgHtml(labels, datasets, maxY) {
    if (!labels || !labels.length) {
      return '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:0.8rem;">Belum ada data statistik untuk ditampilkan.</div>';
    }
    var S = getStore();
    var w = 480, h = 175, padL = 34, padR = 14, padT = 18, padB = 30;
    var plotW = w - padL - padR, plotH = h - padT - padB;
    var topVal = Math.max(10, maxY || 100);
    var groupW = plotW / labels.length;
    var colors = ["#0f766e", "#2563eb", "#d97706"];
    var barsHtml = "";
    labels.forEach(function (lbl, idx) {
      var x0 = padL + idx * groupW + Math.max(4, groupW * 0.14);
      var innerW = Math.max(10, groupW * 0.72);
      var dsCount = datasets.length || 1;
      var bw = Math.max(6, (innerW - (dsCount - 1) * 3) / dsCount);
      datasets.forEach(function (ds, di) {
        var val = Math.max(0, Number(ds.data[idx]) || 0);
        var bh = Math.round((Math.min(topVal, val) / topVal) * plotH);
        var bx = x0 + di * (bw + 3);
        var by = padT + plotH - bh;
        barsHtml += '<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(2, bh) + '" rx="3" fill="' + (ds.color || colors[di % colors.length]) + '"><title>' + S.esc(lbl + " • " + ds.label + ": " + val) + '</title></rect>';
        if (labels.length <= 8) {
          barsHtml += '<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + Math.max(10, by - 3).toFixed(1) + '" text-anchor="middle" font-size="9" fill="currentColor" opacity="0.8">' + S.esc(String(Math.round(val))) + '</text>';
        }
      });
      var lx = padL + idx * groupW + groupW / 2;
      barsHtml += '<text x="' + lx.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-size="10" font-weight="600" fill="currentColor" opacity="0.85">' + S.esc(String(lbl).slice(0, 9)) + '</text>';
    });
    var legend = '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:6px;font-size:0.75rem;color:var(--text-muted);">' +
      datasets.map(function (ds, di) {
        return '<span style="display:inline-flex;align-items:center;gap:5px;"><i style="width:10px;height:10px;border-radius:3px;display:inline-block;background:' + (ds.color || colors[di % colors.length]) + ';"></i>' + S.esc(ds.label) + '</span>';
      }).join("") + '</div>';
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" style="max-height:190px;display:block;overflow:visible;" role="img" aria-label="Grafik Analitik">' +
      '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (w - padR) + '" y2="' + (padT + plotH) + '" stroke="currentColor" stroke-opacity="0.2" stroke-width="1" />' +
      barsHtml + '</svg>' + legend;
  }

  function renderAnalyticsWidget(canvasEl, fallbackEl, cfg, ctx) {
    if (!fallbackEl) return;
    fallbackEl.innerHTML = buildBarSvgHtml(cfg.labels, cfg.datasets, cfg.maxY);
    fallbackEl.style.display = "block";
    if (canvasEl) canvasEl.style.display = "none";
    if (!canvasEl || typeof global.SELoadLibs !== "function") return;
    try {
      var p = global.SELoadLibs("chart");
      if (!p || typeof p.then !== "function") return;
      p.then(function () {
        if (typeof global.Chart !== "function" || !canvasEl.isConnected) return;
        if (!ctx._chartInstances) ctx._chartInstances = {};
        if (ctx._chartInstances[cfg.key] && typeof ctx._chartInstances[cfg.key].destroy === "function") {
          ctx._chartInstances[cfg.key].destroy();
        }
        canvasEl.style.display = "block";
        fallbackEl.style.display = "none";
        var chartCtx = canvasEl.getContext("2d");
        ctx._chartInstances[cfg.key] = new global.Chart(chartCtx, {
          type: "bar",
          data: {
            labels: cfg.labels,
            datasets: cfg.datasets.map(function (d) {
              return { label: d.label, data: d.data, backgroundColor: d.color || "#0f766e", borderRadius: 5 };
            })
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 11 } } } },
            scales: { y: { beginAtZero: true } }
          }
        });
      }).catch(function () {});
    } catch (e) {}
  }

  function computeClassMetrics(students, st) {
    var S = getStore();
    var clsMap = {};
    students.forEach(function (stu) {
      var cls = stu.className || "Umum";
      if (!clsMap[cls]) clsMap[cls] = { cls: cls, scores: [], attSum: 0, attCnt: 0, habSum: 0, habCnt: 0 };
      var g = st.grades.find(function (x) { return x.studentId === stu.id; });
      if (g) clsMap[cls].scores.push(S.computeWeightedFinal(g));
      var att = st.attendance.filter(function (a) { return a.studentId === stu.id; });
      var attPct = att.length ? Math.round((att.filter(function (a) { return a.status === "H" || a.status === "T"; }).length * 100) / att.length) : 100;
      clsMap[cls].attSum += attPct;
      clsMap[cls].attCnt += 1;
      var hab = st.habits.filter(function (h) { return h.studentId === stu.id; });
      var habPct = hab.length ? Math.round((hab[0].done.length * 100) / 7) : 0;
      clsMap[cls].habSum += habPct;
      clsMap[cls].habCnt += 1;
    });
    var keys = Object.keys(clsMap).sort().slice(0, 10);
    return {
      labels: keys,
      avgScores: keys.map(function (k) {
        var s = clsMap[k].scores;
        return s.length ? Math.round((s.reduce(function (a, b) { return a + b; }, 0) / s.length) * 10) / 10 : 0;
      }),
      avgAtt: keys.map(function (k) {
        return clsMap[k].attCnt ? Math.round(clsMap[k].attSum / clsMap[k].attCnt) : 100;
      }),
      avgHab: keys.map(function (k) {
        return clsMap[k].habCnt ? Math.round(clsMap[k].habSum / clsMap[k].habCnt) : 0;
      })
    };
  }

  // =========================================================================
  // 6. JURNAL 7 KEBIASAAN, E-POIN BK, WALI KELAS, E-RAPOR & JURNAL MENGAJAR
  // =========================================================================
  OpsModules.habits_wali = function (root, ctx) {
    var S = getStore();
    var st = S.getState();
    var sub = ctx.subTab || "habits";
    var dateIso = ctx.habDate || S.todayIso();
    var canHabits = typeof S.canRole === "function" ? S.canRole("manageHabitsWali") : true;

    var html = '<div class="ws-subtabs">' +
      '<button type="button" class="ws-subtab ' + (sub === "habits" ? "is-active" : "") + '" data-sub="habits">7 Kebiasaan Anak Hebat</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "wali" ? "is-active" : "") + '" data-sub="wali">Wali Kelas &amp; Narasi e-Rapor</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "labelrapor" ? "is-active" : "") + '" data-sub="labelrapor">Label Rapor (18/Hal)</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "tandaterima" ? "is-active" : "") + '" data-sub="tandaterima">Tanda Terima Rapor</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "bk" ? "is-active" : "") + '" data-sub="bk">E-Poin TATIB &amp; Surat Ortu</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "jurnal" ? "is-active" : "") + '" data-sub="jurnal">Jurnal Mengajar Harian (SKP)</button>' +
      '</div>' +
      (!canHabits ? authorityBannerHtml(S.roleDisplayLabel(), "Input 7 Kebiasaan, E-Poin TATIB &amp; Jurnal Mengajar dikelola oleh <strong>Guru / Wali Kelas</strong> &amp; Admin. Anda tetap dapat meninjau &amp; mencetak PDF/e-Rapor.") : "");

    if (sub === "labelrapor" || sub === "tandaterima") {
      html += '<div id="raporHost"><div class="sub-card">Menyiapkan modul cetak rapor...</div></div>';
    } else if (sub === "wali") {
      var tScopeWali = typeof S.getTeacherScope === "function" ? S.getTeacherScope() : { hasScope: false, classes: [] };
      var waliClsFilter = String(ctx.waliClass || "ALL");
      var waliClassList = Array.from(new Set(st.students.map(function (x) { return x.className; }).filter(Boolean))).sort();
      var scopedWaliStudents = st.students.filter(function (stu) {
        return waliClsFilter === "ALL" || (waliClsFilter === "__SCOPE__" ? (tScopeWali.classes.length ? tScopeWali.classes.indexOf(stu.className) >= 0 : true) : stu.className === waliClsFilter);
      });
      var rows = scopedWaliStudents.map(function (stu) {
        var grd = st.grades.find(function (g) { return g.studentId === stu.id; });
        var score = grd ? S.computeWeightedFinal(grd) : 0;
        var att = st.attendance.filter(function (a) { return a.studentId === stu.id; });
        var attPct = att.length ? Math.round((att.filter(function (a) { return a.status === "H" || a.status === "T"; }).length * 100) / att.length) : 100;
        var hab = st.habits.filter(function (h) { return h.studentId === stu.id; });
        var habPct = hab.length ? Math.round((hab[0].done.length * 100) / 7) : 0;
        var warn = (attPct < 85 || (grd && score < st.kktpThreshold));
        var narasi = stu.name + " menunjukkan capaian kompetensi " + (score >= 88 ? "sangat baik" : score >= st.kktpThreshold ? "baik dan tuntas" : "perlu bimbingan lanjutan") +
          " (nilai akhir " + score + ") dengan kehadiran " + attPct + "% serta pembiasaan karakter " + habPct + "%.";
        return { stu: stu, score: score, attPct: attPct, habPct: habPct, warn: warn, narasi: narasi };
      }).sort(function (a, b) { return b.score - a.score; });

      html += '<div id="waliChartsHost" class="panel-card" style="margin-bottom:14px;"><h4>Grafik Nilai, Kehadiran &amp; 7 Kebiasaan per Kelas</h4>' +
        '<div class="chart-card-canvas"><canvas id="chartWaliCanvas" height="190" style="display:none;"></canvas><div id="chartWaliFallback"></div></div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px;">' +
        '<select id="waliClsFilter" class="select" style="width:175px;"><option value="ALL">Semua Kelas (' + st.students.length + ')</option>' +
        (tScopeWali.hasScope && tScopeWali.classes.length ? '<option value="__SCOPE__" ' + (waliClsFilter === "__SCOPE__" ? "selected" : "") + '>Kelas Ampu Saya (' + S.esc(tScopeWali.classes.join(", ")) + ')</option>' : '') +
        waliClassList.map(function (c) { return '<option value="' + S.esc(c) + '" ' + (waliClsFilter === c ? "selected" : "") + '>' + S.esc(c) + '</option>'; }).join("") + '</select>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPrintLeger">' + ico("printer", 14) + ' Cetak Leger &amp; Deskripsi e-Rapor PDF</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnCsvErapor">Ekspor Deskripsi e-Rapor CSV</button>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Peringkat &amp; Siswa</th><th>Nilai</th><th>Hadir</th><th>7 Kebiasaan</th><th>Status Early Warning</th><th>Draf Narasi e-Rapor</th><th>Aksi</th></tr></thead><tbody>' +
        (rows.length ? rows.map(function (r, idx) {
          return '<tr><td>#' + (idx + 1) + ' <strong>' + S.esc(r.stu.name) + '</strong><br><small>' + S.esc(r.stu.className) + '</small></td>' +
            '<td><strong>' + r.score + '</strong></td><td>' + r.attPct + '%</td><td>' + r.habPct + '%</td>' +
            '<td><span class="badge ' + (r.warn ? "badge-danger" : "badge-ok") + '">' + (r.warn ? "Perlu Pantauan" : "Aman") + '</span></td>' +
            '<td style="font-size:0.78em;max-width:260px;">' + S.esc(r.narasi) + '</td>' +
            '<td><button type="button" class="btn-outline btn-sm" data-wa-progress="' + S.esc(r.stu.id) + '">' + ico("message", 13) + ' WA Ortu</button></td></tr>';
        }).join("") : '<tr><td colspan="7" style="text-align:center;padding:16px;">Belum ada siswa untuk filter kelas ini.</td></tr>') +
        '</tbody></table></div>';
    } else if (sub === "bk") {
      var TD = global.SimTatibData || null;
      var tCfg = st.tatibConfig || { coordinatorName: "", coordinatorNip: "", coordinatorStaffId: "", customItems: [] };
      var editBk = ctx.editBkId ? st.bkPoints.find(function (x) { return x.id === ctx.editBkId; }) : null;
      if (ctx.editBkId && !editBk) ctx.editBkId = null;

      var bkTypeVal = editBk ? editBk.type : (ctx.bkDraftType || "PELANGGARAN");
      var bkSearchQ = String(ctx.bkStuSearch || "").trim();
      var bkSearchLow = bkSearchQ.toLowerCase();
      var matchedStudents = st.students.filter(function (stu) {
        if (!bkSearchLow) return true;
        return [stu.name, stu.nis, stu.nisn, stu.className].join(" ").toLowerCase().indexOf(bkSearchLow) >= 0;
      });
      var bkBulkMode = Boolean(ctx.bkBulkMode && !editBk);
      var tMode = ctx.tatibChartMode || "semester";
      var tRefDay = ctx.tatibRefDay || S.todayIso();
      var tRefMonth = ctx.tatibRefMonth || S.todayIso().slice(0, 7);
      var tRefVal = tMode === "harian" ? tRefDay : (tMode === "bulanan" ? tRefMonth : "");
      var tPeriodLabel = tMode === "harian"
        ? ("Harian — " + tRefDay)
        : (tMode === "bulanan" ? ("Bulanan — " + tRefMonth) : ("Semester " + (st.school.semester || "Ganjil") + " TP " + (st.school.academicYear || "2026/2027")));

      var catalog = TD ? TD.getCatalog(tCfg.customItems) : [];
      var catA = catalog.filter(function (x) { return x.type === "PELANGGARAN" && /^A\d+/.test(x.code); });
      var catB = catalog.filter(function (x) { return x.type === "PELANGGARAN" && /^B\d+/.test(x.code); });
      var catCustNeg = catalog.filter(function (x) { return x.type === "PELANGGARAN" && x.isCustom; });
      var catPos = catalog.filter(function (x) { return x.type === "PRESTASI"; });

      var itemOptionsHtml = '<option value="">-- Pilih Item Disiplin Positif / Prestasi --</option>';
      if (bkTypeVal === "PELANGGARAN") {
        itemOptionsHtml += '<optgroup label="Kategori A — Perilaku Berat (A1–A13)">' +
          catA.map(function (it) { return '<option value="' + S.esc(it.code) + '">[' + S.esc(it.code) + ' | -' + it.points + '] ' + S.esc(it.violationLabel.slice(0, 72)) + '</option>'; }).join("") +
          '</optgroup><optgroup label="Kategori B — Kedisiplinan &amp; Seragam (B1–B12)">' +
          catB.map(function (it) { return '<option value="' + S.esc(it.code) + '">[' + S.esc(it.code) + ' | -' + it.points + '] ' + S.esc(it.violationLabel.slice(0, 72)) + '</option>'; }).join("") +
          '</optgroup>';
        if (catCustNeg.length) {
          itemOptionsHtml += '<optgroup label="Item Kustom Sekolah">' +
            catCustNeg.map(function (it) { return '<option value="' + S.esc(it.code) + '">[' + S.esc(it.code) + ' | -' + it.points + '] ' + S.esc(it.violationLabel.slice(0, 72)) + '</option>'; }).join("") +
            '</optgroup>';
        }
      } else {
        itemOptionsHtml += '<optgroup label="Prestasi Akademik, Non-Akademik &amp; Karakter">' +
          catPos.map(function (it) { return '<option value="' + S.esc(it.code) + '">[' + S.esc(it.code) + ' | +' + it.points + '] ' + S.esc(it.label.slice(0, 72)) + '</option>'; }).join("") +
          '</optgroup>';
      }
      itemOptionsHtml += '<option value="__OTHER__">&#10133; Item Lainnya (Ketik Sendiri)</option>';

      var bkByStu = {};
      st.bkPoints.forEach(function (p) {
        var k = p.studentName + "|" + p.className;
        if (!bkByStu[k]) bkByStu[k] = { studentId: p.studentId || "", name: p.studentName, cls: p.className, pos: 0, neg: 0, lastCode: "", lastDesc: "", lastDate: "" };
        if (p.type === "PRESTASI") bkByStu[k].pos += Number(p.points || 0);
        else {
          bkByStu[k].neg += Number(p.points || 0);
          if (!bkByStu[k].lastCode && p.code) bkByStu[k].lastCode = p.code;
          if (!bkByStu[k].lastDesc && p.desc) bkByStu[k].lastDesc = p.desc;
          if (!bkByStu[k].lastDate && p.date) bkByStu[k].lastDate = p.date;
        }
      });
      var threshList = Object.keys(bkByStu).map(function (k) { return bkByStu[k]; }).sort(function (a, b) { return b.neg - a.neg; });

      var analytics = TD ? TD.computeAnalytics(st.bkPoints, st.students, tMode, tRefVal) : { scoped: st.bkPoints, classes: [], categories: [], totalCases: 0, totalNeg: 0, totalPos: 0, focusClass: null, bestClass: null };
      var tblSearchLow = String(ctx.bkTblSearch || "").trim().toLowerCase();
      var tblClsF = String(ctx.bkTblCls || "ALL");
      var tblTypeF = String(ctx.bkTblType || "ALL");
      var filteredRows = st.bkPoints.filter(function (p) {
        if (tblClsF !== "ALL" && p.className !== tblClsF) return false;
        if (tblTypeF !== "ALL" && p.type !== tblTypeF) return false;
        if (tblSearchLow && [p.studentName, p.className, p.code, p.category, p.desc, p.date].join(" ").toLowerCase().indexOf(tblSearchLow) < 0) return false;
        return true;
      });
      var allClassNames = Array.from(new Set(st.students.map(function (x) { return x.className; }).concat(st.bkPoints.map(function (x) { return x.className; })).filter(Boolean))).sort(function (a, b) { return a.localeCompare(b, "id", { numeric: true }); });

      var activeTatibView = ctx.tatibView || "dashboard";
      var tatibLetters = Array.isArray(st.tatibLetters) ? st.tatibLetters : [];
      var dashCharts = TD && typeof TD.computeDashboardCharts === "function"
        ? TD.computeDashboardCharts(st.bkPoints, st.students, st.school.semester || "Ganjil")
        : { totalCases: 0, totalNeg: 0, totalPos: 0, attentionCount: 0, avgPoints: 0, perMonth: [], perCode: [], perClassStudents: [], perClassPoints: [], stuNegMap: {} };
      var picList = (tCfg && Array.isArray(tCfg.picList) && tCfg.picList.length) ? tCfg.picList : ((TD && TD.DEFAULT_PENANGGUNG_JAWAB_TATIB) || []);
      var waliList24 = (tCfg && Array.isArray(tCfg.waliList) && tCfg.waliList.length) ? tCfg.waliList : ((TD && TD.DEFAULT_WALI_KELAS_24) || []);
      var wakaDef = (TD && TD.DEFAULT_WAKA_KESISWAAN) || { name: "Ahmad Sukrisno A.H., S.Pd., M.H.", nip: "19910222 202012 1 006" };
      var wakaActiveName = tCfg.wakaName || wakaDef.name;
      var wakaActiveNip = tCfg.wakaNip || wakaDef.nip;
      var secCls = function (v) { return "tatib-section" + (activeTatibView === v ? "" : " is-hidden"); };
      var navItems = [
        ["dashboard", "Dashboard"],
        ["siswa", "Data Siswa"],
        ["input", "Input Pelanggaran"],
        ["riwayat", "Riwayat Pelanggaran"],
        ["konsekuensi", "Konsekuensi"],
        ["surat", "Surat (" + tatibLetters.length + ")"],
        ["laporan", "Laporan"],
        ["log", "Log Aktivitas"],
        ["master", "Master Data"]
      ];
      var globalQ = String(ctx.tatibGlobalQ || "").trim().toLowerCase();
      var stuRowsForTatib = st.students.filter(function (stu) {
        if (!globalQ) return true;
        return [stu.name, stu.nis, stu.nisn, stu.className].join(" ").toLowerCase().indexOf(globalQ) >= 0;
      });
      var semPeriodLbl = (st.school.semester || "Ganjil") + " " + (st.school.academicYear || "2026/2027");
      var tatibLogs = (Array.isArray(st.auditLogs) ? st.auditLogs : []).filter(function (a) {
        return /tatib|poin|pernyataan|undangan/i.test(String(a.action || "") + " " + String(a.detail || ""));
      }).slice(0, 40);

      // Header bar + Search + 9 Sub-Menu bergaya tatatertib.cipta.app
      html += '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<div><strong style="font-size:1.05rem;">Tata Tertib / E-Poin TATIB &amp; Surat Ortu</strong><div style="font-size:0.75rem;color:var(--text-muted);">Semester Aktif: <strong>' + S.esc(semPeriodLbl) + '</strong> • Sinkron Brankas Periode</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
        '<input id="tatibGlobalSearch" class="input" style="min-width:220px;width:250px;" value="' + S.esc(ctx.tatibGlobalQ || "") + '" placeholder="Cari siswa (nama / NIS)..." />' +
        '<button type="button" class="btn-outline btn-sm" id="btnTatibQuickReset" style="' + (globalQ ? "" : "display:none;") + '">Reset</button>' +
        '</div></div>' +
        '<div class="tatib-nav-bar" id="tatibNavBar">' +
        navItems.map(function (nv) {
          return '<button type="button" class="tatib-nav-btn' + (activeTatibView === nv[0] ? " is-active" : "") + '" data-tatib-view="' + nv[0] + '"><span class="tatib-dot"></span>' + nv[1] + '</button>';
        }).join("") +
        '</div>';

      // === 1. DASHBOARD: 4 KPI + 4 GRAFIK (Per Bulan, Per Kode, Per Kelas, Per Total Poin) ===
      html += '<div class="' + secCls("dashboard") + '" data-tatib-sec="dashboard">' +
        '<div class="tatib-kpi-grid">' +
        '<div class="tatib-kpi-card"><div class="tatib-kpi-label">Total Pelanggaran</div><div class="tatib-kpi-val">' + dashCharts.totalCases + '</div><div class="tatib-kpi-sub">' + S.esc(semPeriodLbl) + '</div></div>' +
        '<div class="tatib-kpi-card"><div class="tatib-kpi-label">Siswa Perlu Perhatian</div><div class="tatib-kpi-val is-warn">' + dashCharts.attentionCount + '</div><div class="tatib-kpi-sub">&ge; 20 poin minus</div></div>' +
        '<div class="tatib-kpi-card"><div class="tatib-kpi-label">Surat Terbit</div><div class="tatib-kpi-val">' + tatibLetters.length + '</div><div class="tatib-kpi-sub">Semester berjalan</div></div>' +
        '<div class="tatib-kpi-card"><div class="tatib-kpi-label">Rata-rata Poin / Siswa</div><div class="tatib-kpi-val is-red">' + dashCharts.avgPoints + '</div><div class="tatib-kpi-sub">' + S.esc(semPeriodLbl) + '</div></div>' +
        '</div>' +
        '<div class="tatib-charts-grid">' +
        '<div class="panel-card"><h4 style="margin:0 0 8px;">Tren Pelanggaran per Bulan</h4>' + (TD && TD.buildMonthlyTrendChartSvg ? TD.buildMonthlyTrendChartSvg(dashCharts.perMonth) : "") + '</div>' +
        '<div class="panel-card"><h4 style="margin:0 0 8px;">Distribusi Kode Pelanggaran</h4>' + (TD && TD.buildCodeDistBarsHtml ? TD.buildCodeDistBarsHtml(dashCharts.perCode) : "") + '</div>' +
        '<div class="panel-card"><h4 style="margin:0 0 2px;">Siswa Melanggar per Kelas</h4><div style="font-size:0.74rem;color:var(--text-muted);margin-bottom:8px;">Jumlah siswa tercatat melanggar • ' + S.esc(semPeriodLbl) + '</div>' + (TD && TD.buildClassStudentsBarsHtml ? TD.buildClassStudentsBarsHtml(dashCharts.perClassStudents) : "") + '</div>' +
        '<div class="panel-card"><h4 style="margin:0 0 2px;">Total Poin Minus per Kelas</h4><div style="font-size:0.74rem;color:var(--text-muted);margin-bottom:8px;">Akumulasi poin pelanggaran • ' + S.esc(semPeriodLbl) + '</div>' + (TD && TD.buildClassPointsBarsHtml ? TD.buildClassPointsBarsHtml(dashCharts.perClassPoints) : "") + '</div>' +
        '</div></div>';

      // === 2. DATA SISWA ===
      html += '<div class="' + secCls("siswa") + '" data-tatib-sec="siswa">' +
        '<div class="panel-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<h4 style="margin:0;">Data Siswa &amp; Akumulasi Poin TATIB (' + stuRowsForTatib.length + ')</h4>' +
        '<small style="color:var(--text-muted);">Gunakan kolom "Cari siswa (nama / NIS)" di atas untuk filter cepat.</small></div>' +
        '<div class="table-wrap" style="max-height:460px;overflow-y:auto;"><table class="data-table"><thead><tr><th>NIS / Nama</th><th>Kelas</th><th>Wali Kelas</th><th>Poin (-/+)</th><th>Status</th><th>Aksi Cepat</th></tr></thead><tbody>' +
        (stuRowsForTatib.length ? stuRowsForTatib.slice(0, 120).map(function (stu) {
          var sKey = String(stu.name + "|" + stu.className);
          var bkInf = bkByStu[sKey] || { neg: 0, pos: 0 };
          var kiS = TD ? TD.getKonsekuensiForPoints(bkInf.neg) : { label: "Aman", tone: "ok" };
          var wk = TD && TD.getHomeroomForClass ? TD.getHomeroomForClass(stu.className, tCfg, st.staff) : null;
          return '<tr><td><strong>' + S.esc(stu.name) + '</strong><br><small>' + S.esc(stu.nis || stu.nisn || "-") + '</small></td>' +
            '<td>' + S.esc(stu.className || "-") + '</td>' +
            '<td><small>' + S.esc(wk ? wk.name : "-") + '</small></td>' +
            '<td><span class="badge ' + (bkInf.neg >= 20 ? "badge-danger" : (bkInf.neg > 0 ? "badge-warn" : "badge-ok")) + '">-' + bkInf.neg + ' / +' + bkInf.pos + '</span></td>' +
            '<td><small>' + S.esc(kiS.label) + '</small></td>' +
            '<td><div class="action-row">' +
            '<button type="button" class="btn-outline btn-sm" data-tatib-pick-input="' + S.esc(stu.id) + '">+ Poin</button>' +
            '<button type="button" class="btn-primary btn-sm" data-tatib-pick-und="' + S.esc(stu.id) + '">Undangan</button>' +
            '</div></td></tr>';
        }).join("") : '<tr><td colspan="6" style="text-align:center;padding:16px;">Tidak ada siswa cocok dengan pencarian.</td></tr>') +
        '</tbody></table></div></div></div>';

      // === 3. INPUT PELANGGARAN ===
      html += '<div class="' + secCls("input") + '" data-tatib-sec="input">' +
        '<div class="grid-2" style="margin-bottom:14px;align-items:start;">' +
        '<form id="bkForm" class="panel-card ' + (editBk ? "edit-form-active" : "") + '">' +
        (editBk ? '<div class="edit-banner"><span>Mengedit Poin TATIB: ' + S.esc(editBk.studentName) + '</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditBk">Batal</button></div>' : "") +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<h4 style="margin:0;">' + (editBk ? "Edit Poin TATIB" : "Catat E-Poin TATIB (Disiplin Positif &amp; Prestasi)") + '</h4>' +
        (!editBk ? '<button type="button" class="' + (bkBulkMode ? "btn-primary" : "btn-outline") + ' btn-sm" id="btnBkBulkToggle">' + (bkBulkMode ? "Mode Massal: AKTIF" : "Mode Massal (Razia)") + '</button>' : "") +
        '</div>' +
        '<div class="field-group" style="margin-bottom:8px;"><label class="field-label">Pencarian Cepat Nama Siswa / NIS / Kelas</label>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
        '<input id="bkStuSearch" class="input" style="flex:1;min-width:170px;" value="' + S.esc(bkSearchQ) + '" placeholder="Ketik nama, NIS, atau kelas (mis: VII-A)..." />' +
        '<button type="button" class="btn-primary btn-sm" id="btnBkStuSearch">Cari</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnBkStuReset">Reset</button>' +
        '<span class="badge" id="bkStuMatchBadge">' + matchedStudents.length + ' siswa</span>' +
        '</div></div>' +
        (bkBulkMode ? (
          '<div class="sub-card" style="margin-bottom:8px;max-height:155px;overflow-y:auto;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:0.78rem;"><strong>Centang siswa (hasil filter):</strong><button type="button" class="btn-outline btn-sm" id="btnBkBulkAll" style="padding:2px 8px;">Pilih Semua</button></div>' +
          (matchedStudents.length ? matchedStudents.map(function (stu) {
            return '<label style="display:flex;align-items:center;gap:6px;font-size:0.8rem;padding:2px 0;cursor:pointer;"><input type="checkbox" class="bk-bulk-chk" value="' + S.esc(stu.id) + '" /> ' + S.esc(stu.name + " (" + stu.className + ")") + '</label>';
          }).join("") : '<div style="font-size:0.78rem;color:var(--text-muted);">Tidak ada siswa cocok dengan pencarian.</div>') +
          '</div>'
        ) : (
          '<div class="field-group" style="margin-bottom:8px;"><label class="field-label">Siswa</label><select id="bkStu" class="select">' +
          (matchedStudents.length ? matchedStudents.map(function (stu) { return '<option value="' + S.esc(stu.id) + '" ' + (editBk && editBk.studentId === stu.id ? "selected" : "") + '>' + S.esc(stu.name + " (" + stu.className + ")") + '</option>'; }).join("") : '<option value="">-- Tidak ada siswa cocok --</option>') +
          '</select></div>'
        )) +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Jenis</label><select id="bkType" class="select"><option value="PELANGGARAN" ' + (bkTypeVal === "PELANGGARAN" ? "selected" : "") + '>Pelanggaran (-)</option><option value="PRESTASI" ' + (bkTypeVal === "PRESTASI" ? "selected" : "") + '>Prestasi (+)</option></select></div>' +
        '<div class="field-group"><label class="field-label">Tanggal Kejadian</label><input id="bkDate" type="date" class="input" value="' + S.esc(editBk ? (editBk.date || S.todayIso()) : S.todayIso()) + '" /></div>' +
        '</div>' +
        '<div class="field-group" style="margin-top:6px;"><label class="field-label">Pilih Item &amp; Kode Poin Disiplin Positif (Sesuai PDF Sekolah)</label>' +
        '<select id="bkItemSel" class="select">' + itemOptionsHtml + '</select></div>' +
        '<div class="grid-2" style="margin-top:6px;">' +
        '<div class="field-group"><label class="field-label">Kode &amp; Poin</label><div style="display:flex;gap:6px;"><input id="bkCode" class="input" style="width:76px;font-family:var(--font-mono);font-weight:700;" value="' + S.esc(editBk ? (editBk.code || "") : "") + '" placeholder="A1/B9" /><input id="bkPts" type="number" class="input" value="' + (editBk ? editBk.points : 5) + '" min="1" max="100" /></div></div>' +
        '<div class="field-group"><label class="field-label">Kategori</label><input id="bkCat" class="input" value="' + S.esc(editBk ? editBk.category : "Kategori B (Kedisiplinan)") + '" /></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">Keterangan Kejadian / Prestasi</label><input id="bkDesc" class="input" required value="' + S.esc(editBk ? editBk.desc : "") + '" placeholder="Uraian kejadian sesuai item tatib atau prestasi..." /></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="submit" class="btn-primary btn-sm">' + ico(editBk ? "checkCircle" : "plus", 14) + (editBk ? " Simpan Perubahan Poin" : (bkBulkMode ? " Simpan Massal ke TATIB" : " Simpan Poin TATIB")) + '</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnShowTatibRules">Tabel Konsekuensi</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnManageTatibItems">Atur Daftar Poin</button>' +
        '</div></form>' +
        '<div style="display:flex;flex-direction:column;gap:12px;">' +
        '<div class="panel-card"><h4>Pejabat Laporan Akhir TATIB</h4>' +
        '<div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:6px;">Kepala Sekolah: <strong>' + S.esc(st.school.principalName || "Belum diisi") + '</strong> (NIP. ' + S.esc(st.school.principalNip || "-") + ')</div>' +
        '<div class="field-group"><label class="field-label">Pilih Koordinator TATIB (dari Data GTK/Guru)</label><select id="tatibCoordPick" class="select"><option value="">-- Pilih Guru / Koordinator TATIB --</option>' +
        st.staff.map(function (g) { return '<option value="' + S.esc(g.id) + '" ' + (tCfg.coordinatorStaffId === g.id ? "selected" : "") + '>' + S.esc(g.name + (g.nip ? " — " + g.nip : "")) + '</option>'; }).join("") +
        '</select></div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Nama Koordinator TATIB</label><input id="tatibCoordName" class="input" value="' + S.esc(tCfg.coordinatorName || "") + '" placeholder="Nama lengkap &amp; gelar" /></div>' +
        '<div class="field-group"><label class="field-label">NIP Koordinator TATIB</label><input id="tatibCoordNip" class="input" value="' + S.esc(tCfg.coordinatorNip || "") + '" placeholder="NIP / -" /></div>' +
        '</div>' +
        '<button type="button" class="btn-outline btn-sm" id="btnSaveTatibCoord" style="margin-top:6px;">Simpan Pejabat Laporan</button></div>' +
        '<div class="panel-card"><h4>Rekap Ambang Konsekuensi (PDF Sekolah)</h4>' +
        '<div style="max-height:280px;overflow-y:auto;">' +
        (threshList.length ? threshList.map(function (v) {
          var ki = TD ? TD.getKonsekuensiForPoints(v.neg) : { label: v.neg >= 75 ? "Panggilan Ortu" : "Aman", tone: v.neg >= 30 ? "danger" : (v.neg >= 10 ? "warn" : "ok"), needPernyataan: v.neg >= 30 };
          var stuObj = st.students.find(function (x) { return x.name === v.name && x.className === v.cls; }) || st.students.find(function (x) { return x.name === v.name; }) || {};
          var waNum = (stuObj.parentPhone && typeof S.formatWaMeDigits === "function") ? S.formatWaMeDigits(stuObj.parentPhone) : "";
          return '<div class="sub-card" style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;' + (ki.tone === "danger" ? "border-color:var(--danger);" : (ki.tone === "warn" ? "border-color:var(--warn);" : "")) + '">' +
            '<div><strong>' + S.esc(v.name) + '</strong> (' + S.esc(v.cls) + ')<br><small>+' + v.pos + ' / -' + v.neg + ' • <span class="badge badge-' + (ki.tone === "danger" ? "danger" : (ki.tone === "warn" ? "warn" : "ok")) + '">' + S.esc(ki.label) + '</span></small></div>' +
            (v.neg >= 10 ? '<div class="action-row">' +
              '<button type="button" class="btn-primary btn-sm" data-print-pernyataan="' + S.esc(v.name + "|" + v.cls) + '">Surat Pernyataan</button>' +
              (v.neg >= 25 ? '<button type="button" class="btn-outline btn-sm" data-print-sp="' + S.esc(v.name) + '">Surat Panggilan</button>' : '') +
              (waNum ? '<button type="button" class="btn-outline btn-sm" data-wa-tatib="' + S.esc(waNum + "|" + v.name + "|" + v.neg + "|" + ki.label) + '">WA Ortu</button>' : '') +
              (v.neg >= 25 && S.canRole("manageTuOps") ? '<button type="button" class="btn-outline btn-sm" data-open-sp-editor="' + S.esc(v.name) + '">Editor Dinas</button>' : '') +
              '</div>' : "") +
            '</div>';
        }).join("") : '<div class="sub-card">Belum ada catatan poin TATIB.</div>') +
        '</div></div></div></div></div>';

      // === 6. SURAT: 2 DRAF UNDANGAN WALI MURID (PDF) + ARSIP SURAT + SURAT PERNYATAAN ===
      var undD = ctx.undDraft || {};
      var defUndStu = matchedStudents[0] || st.students[0] || {};
      var defUndType = undD.draftType === "tatib_hp" ? "tatib_hp" : "bk";
      var defUndCls = undD.className !== undefined ? undD.className : (defUndStu.className || "");
      var defWaliObj = (TD && TD.getHomeroomForClass ? TD.getHomeroomForClass(defUndCls, tCfg, st.staff) : null) || { name: "", nip: "" };
      var defPicObj = defUndType === "tatib_hp" ? (picList[0] || { name: "Ratna Hastuti, S.Pd.", nip: "19930424 202012 2 015", role: "Koordinator Tatib" }) : (picList[2] || picList[0] || { name: "Rizqi Puspita Dewi, S.Pd.", nip: "19940625 202012 2 014", role: "Guru BK" });
      var undState = {
        draftType: defUndType,
        nomor: undD.nomor || (TD && TD.formatNextLetterNumber ? TD.formatNextLetterNumber(tCfg, new Date().getFullYear()) : "420/001/416-101.47/2026"),
        hal: undD.hal || "Undangan Wali Murid",
        studentId: undD.studentId || defUndStu.id || "",
        studentName: undD.studentName !== undefined ? undD.studentName : (defUndStu.name || ""),
        className: defUndCls,
        meetDateIso: undD.meetDateIso || S.todayIso(),
        meetTime: undD.meetTime || (defUndType === "tatib_hp" ? "08.00 WIB" : "10.00 WIB"),
        meetPlace: undD.meetPlace || (defUndType === "tatib_hp" ? "Ruang Tatib" : "Ruang Kepala Sekolah"),
        meetWith: undD.meetWith || (defUndType === "tatib_hp" ? "Koordinator Tatib & Wali Kelas" : "Guru BK & Wali Kelas"),
        purpose: undD.purpose || (defUndType === "tatib_hp" ? "Pengembalian HP" : "Koordinasi tentang perkembangan putra/putri"),
        signPlace: undD.signPlace || st.school.schoolCity || "Gondang",
        signDateIso: undD.signDateIso || S.todayIso(),
        homeroomName: undD.homeroomName !== undefined ? undD.homeroomName : defWaliObj.name,
        homeroomNip: undD.homeroomNip !== undefined ? undD.homeroomNip : defWaliObj.nip,
        picName: undD.picName !== undefined ? undD.picName : defPicObj.name,
        picNip: undD.picNip !== undefined ? undD.picNip : defPicObj.nip,
        picRole: undD.picRole !== undefined ? undD.picRole : defPicObj.role,
        wakaName: undD.wakaName !== undefined ? undD.wakaName : wakaActiveName,
        wakaNip: undD.wakaNip !== undefined ? undD.wakaNip : wakaActiveNip,
        tembusan: undD.tembusan !== undefined ? undD.tembusan : (defUndType === "tatib_hp" ? "Penanggung Jawab Tatib" : "")
      };
      ctx.undDraft = undState;
      var undInitHtml = TD && TD.buildUndanganWaliMuridHtml ? TD.buildUndanganWaliMuridHtml(Object.assign({}, undState, { school: st.school })) : "";

      html += '<div class="' + secCls("surat") + '" data-tatib-sec="surat">' +
        '<div class="panel-card" id="tatibUndanganPanel" style="margin-bottom:14px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<div><h4 style="margin:0;">Undangan Wali Murid (2 Draf Resmi PDF SMPN 1 Gondang)</h4>' +
        '<small style="color:var(--text-muted);">Otomatis menarik Wali Kelas (24 rombel), 5 Penanggung Jawab Tatib, Waka Kesiswaan &amp; No. WA Ortu.</small></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        '<button type="button" class="' + (undState.draftType === "bk" ? "btn-primary" : "btn-outline") + ' btn-sm" data-und-draft="bk">Draf 1: BK &amp; Wali Kelas (3 TTD)</button>' +
        '<button type="button" class="' + (undState.draftType === "tatib_hp" ? "btn-primary" : "btn-outline") + ' btn-sm" data-und-draft="tatib_hp">Draf 2: Pengembalian HP / Tatib (2 TTD)</button>' +
        '</div></div>' +
        '<div class="grid-2" style="align-items:start;gap:14px;">' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<div class="field-group"><label class="field-label">Pilih Siswa (Otomatis Isi Kelas &amp; Wali Kelas)</label><select id="undStuPick" class="select"><option value="">-- Pilih Siswa / Isi Manual --</option>' +
        st.students.map(function (s) { return '<option value="' + S.esc(s.id) + '"' + (undState.studentId === s.id ? " selected" : "") + '>' + S.esc(s.name + " (" + s.className + ")") + '</option>'; }).join("") +
        '</select></div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Nomor Surat</label><input id="undNomor" class="input" value="' + S.esc(undState.nomor) + '" /></div>' +
        '<div class="field-group"><label class="field-label">Hal</label><input id="undHal" class="input" value="' + S.esc(undState.hal) + '" /></div>' +
        '</div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Nama Siswa</label><input id="undStuName" class="input" value="' + S.esc(undState.studentName) + '" /></div>' +
        '<div class="field-group"><label class="field-label">Kelas</label><input id="undClass" class="input" value="' + S.esc(undState.className) + '" /></div>' +
        '</div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Hari &amp; Tanggal Pertemuan</label><input id="undMeetDate" type="date" class="input" value="' + S.esc(undState.meetDateIso) + '" /></div>' +
        '<div class="field-group"><label class="field-label">Pukul</label><input id="undMeetTime" class="input" value="' + S.esc(undState.meetTime) + '" placeholder="10.00 WIB" /></div>' +
        '</div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Tempat</label><input id="undMeetPlace" class="input" value="' + S.esc(undState.meetPlace) + '" /></div>' +
        '<div class="field-group"><label class="field-label">Untuk Menemui</label><input id="undMeetWith" class="input" value="' + S.esc(undState.meetWith) + '" /></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">Keperluan</label><input id="undPurpose" class="input" value="' + S.esc(undState.purpose) + '" /></div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Penanggung Jawab / Guru BK / Tatib</label><select id="undPicPick" class="select">' +
        picList.map(function (pc, idx) { return '<option value="' + idx + '"' + (pc.name === undState.picName ? " selected" : "") + '>' + S.esc(pc.name + " (" + pc.role + ")") + '</option>'; }).join("") +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">Wali Kelas (Otomatis 24 Rombel)</label><input id="undWaliName" class="input" value="' + S.esc(undState.homeroomName) + '" /></div>' +
        '</div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Tempat Surat (Editable)</label><input id="undSignPlace" class="input" value="' + S.esc(undState.signPlace) + '" /></div>' +
        '<div class="field-group"><label class="field-label">Tanggal Surat (Editable)</label><input id="undSignDate" type="date" class="input" value="' + S.esc(undState.signDateIso) + '" /></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">Tembusan</label><input id="undTembusan" class="input" value="' + S.esc(undState.tembusan) + '" placeholder="Penanggung Jawab Tatib / kosongkan" /></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn-primary btn-sm" id="btnUndPrintSave">Cetak PDF &amp; Simpan Terbit</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnUndExportDoc">Unduh Word (.doc)</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnUndWaOrtu">Kirim WA Ortu (+628...)</button>' +
        '</div></div>' +
        '<div style="background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:10px;padding:18px 20px;box-shadow:0 2px 10px rgba(15,23,42,.08);max-height:660px;overflow:auto;">' +
        '<div id="undLivePreview">' + undInitHtml + '</div>' +
        '</div></div></div>' +
        '<div class="panel-card" style="margin-bottom:14px;"><h4 style="margin:0 0 8px;">Arsip Surat Terbit TATIB (' + tatibLetters.length + ')</h4>' +
        (tatibLetters.length ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Nomor Surat</th><th>Jenis Draf</th><th>Siswa / Kelas</th><th>Keperluan</th><th>Aksi</th></tr></thead><tbody>' +
        tatibLetters.map(function (lt) {
          return '<tr><td>' + S.esc(lt.signDateIso || "-") + '</td><td><code>' + S.esc(lt.nomor || "-") + '</code></td><td>' + S.esc(lt.draftType === "tatib_hp" ? "Undangan Tatib/HP" : "Undangan BK") + '</td><td><strong>' + S.esc(lt.studentName) + '</strong> (' + S.esc(lt.className) + ')</td><td>' + S.esc(lt.purpose || "-") + '</td><td><button type="button" class="btn-danger btn-sm" data-del-tatib-letter="' + S.esc(lt.id) + '">Hapus</button></td></tr>';
        }).join("") + '</tbody></table></div>' : '<div class="sub-card" style="font-size:0.82rem;color:var(--text-muted);">Belum ada surat undangan diterbitkan pada semester ini.</div>') +
        '</div>';

      // Panel Terpadu: Surat Pernyataan Siswa (sesuai format PDF sekolah) — tempat & tanggal editable
      var spD = ctx.spDraft || {};
      var defSpStu = matchedStudents[0] || st.students[0] || {};
      var spDraftState = {
        blankMode: Boolean(spD.blankMode),
        studentName: spD.studentName !== undefined ? spD.studentName : (editBk ? editBk.studentName : (defSpStu.name || "")),
        className: spD.className !== undefined ? spD.className : (editBk ? editBk.className : (defSpStu.className || "")),
        address: spD.address !== undefined ? spD.address : (defSpStu.address || ""),
        statementText: spD.statementText !== undefined ? spD.statementText : (editBk ? (editBk.desc || "") : ""),
        code: spD.code !== undefined ? spD.code : (editBk ? (editBk.code || "") : ""),
        incidentDateIso: spD.incidentDateIso !== undefined ? spD.incidentDateIso : (editBk ? (editBk.date || S.todayIso()) : S.todayIso()),
        konsekuensiText: spD.konsekuensiText !== undefined ? spD.konsekuensiText : "",
        signPlace: spD.signPlace !== undefined ? spD.signPlace : (st.school.schoolCity || "Mojokerto"),
        signDateIso: spD.signDateIso !== undefined ? spD.signDateIso : S.todayIso(),
        parentName: spD.parentName !== undefined ? spD.parentName : (defSpStu.parentName || ""),
        homeroomName: spD.homeroomName !== undefined ? spD.homeroomName : "",
        coordinatorName: spD.coordinatorName !== undefined ? spD.coordinatorName : (tCfg.coordinatorName || st.school.teacherName || ""),
        coordinatorNip: spD.coordinatorNip !== undefined ? spD.coordinatorNip : (tCfg.coordinatorNip || st.school.teacherNip || "")
      };
      ctx.spDraft = spDraftState;
      var spInitHtml = TD ? TD.buildSuratPernyataanHtml(Object.assign({}, spDraftState, { school: st.school, tatibConfig: tCfg })) : "";

      html += '<div class="panel-card" id="tatibSuratPernyataanPanel" style="margin-bottom:14px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<div><h4 style="margin:0;">Surat Pernyataan Siswa (Format Resmi Disiplin Positif)</h4>' +
        '<small style="color:var(--text-muted);">Terpadu di E-Poin TATIB &amp; Surat Ortu — <strong>Tempat &amp; Tanggal dapat diedit</strong> bebas, lengkap dengan pratinjau langsung, Cetak PDF &amp; Word (.doc).</small></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        '<button type="button" class="btn-outline btn-sm" id="btnSpFillSelected">Tarik dari Siswa &amp; Form E-Poin</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnSpBlank">Blanko Kosong (Siap Tulis)</button>' +
        '</div></div>' +
        '<div class="grid-2" style="align-items:start;gap:14px;">' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Nama Siswa</label><input id="spName" class="input" value="' + S.esc(spDraftState.studentName) + '" placeholder="Nama lengkap siswa" /></div>' +
        '<div class="field-group"><label class="field-label">Kelas</label><input id="spClass" class="input" value="' + S.esc(spDraftState.className) + '" placeholder="mis: IX-A" /></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">Alamat Rumah</label><input id="spAddress" class="input" value="' + S.esc(spDraftState.address) + '" placeholder="Alamat lengkap siswa..." /></div>' +
        '<div class="field-group"><label class="field-label">Menyatakan telah melakukan</label><textarea id="spStatement" class="textarea" rows="2" placeholder="Uraian perbuatan / pelanggaran disiplin positif...">' + S.esc(spDraftState.statementText) + '</textarea></div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Kode Disiplin Positif</label><input id="spCode" class="input" value="' + S.esc(spDraftState.code) + '" placeholder="mis: A4 / B9" style="font-family:var(--font-mono);font-weight:700;" /></div>' +
        '<div class="field-group"><label class="field-label">Tanggal Kejadian (Hari &amp; Tgl)</label><input id="spIncidentDate" type="date" class="input" value="' + S.esc(spDraftState.incidentDateIso) + '" /></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">Konsekuensi Apabila Mengulangi</label><textarea id="spConsequence" class="textarea" rows="2" placeholder="Contoh: Pembinaan khusus / Undangan Orang Tua ke-1...">' + S.esc(spDraftState.konsekuensiText) + '</textarea></div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label"><strong>Tempat Surat (Editable)</strong></label><input id="spSignPlace" class="input" value="' + S.esc(spDraftState.signPlace) + '" placeholder="mis: Mojokerto" /></div>' +
        '<div class="field-group"><label class="field-label"><strong>Tanggal Surat (Editable)</strong></label><input id="spSignDate" type="date" class="input" value="' + S.esc(spDraftState.signDateIso) + '" /></div>' +
        '</div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Orangtua / Wali (Opsional)</label><input id="spParentName" class="input" value="' + S.esc(spDraftState.parentName) + '" placeholder="Kosongkan untuk titik-titik" /></div>' +
        '<div class="field-group"><label class="field-label">Wali Kelas (Opsional)</label><input id="spWaliName" class="input" value="' + S.esc(spDraftState.homeroomName) + '" placeholder="Kosongkan untuk titik-titik" /></div>' +
        '</div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Koordinator TATIB / Guru BK</label><input id="spCoordName" class="input" value="' + S.esc(spDraftState.coordinatorName) + '" placeholder="Nama lengkap &amp; gelar" /></div>' +
        '<div class="field-group"><label class="field-label">NIP Guru BK / TATIB (Opsional)</label><input id="spCoordNip" class="input" value="' + S.esc(spDraftState.coordinatorNip) + '" placeholder="NIP / -" /></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">' +
        '<button type="button" class="btn-primary btn-sm" id="btnSpPrintPdf">Cetak / Simpan PDF</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnSpExportDoc">Unduh Word (.doc)</button>' +
        '</div></div>' +
        '<div style="background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:10px;padding:18px 20px;box-shadow:0 2px 10px rgba(15,23,42,.08);max-height:660px;overflow:auto;">' +
        '<div id="spLivePreview">' + spInitHtml + '</div>' +
        '</div></div></div></div>';

      // === 7. LAPORAN: Grafik & Laporan Akhir TATIB ===
      html += '<div class="' + secCls("laporan") + '" data-tatib-sec="laporan">' +
        '<div class="panel-card" style="margin-bottom:14px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<div><h4 style="margin:0;">Grafik &amp; Diagram Pelanggaran Kelas (' + S.esc(tPeriodLabel) + ')</h4>' +
        '<small style="color:var(--text-muted);">Pilih tampilan Harian, Bulanan, atau Semester — otomatis mengikuti data Brankas Periode aktif.</small></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
        '<select id="tatibChartMode" class="select" style="width:auto;min-width:125px;">' +
        '<option value="harian"' + (tMode === "harian" ? " selected" : "") + '>Harian</option>' +
        '<option value="bulanan"' + (tMode === "bulanan" ? " selected" : "") + '>Bulanan</option>' +
        '<option value="semester"' + (tMode === "semester" ? " selected" : "") + '>Semester</option>' +
        '</select>' +
        (tMode === "harian" ? '<input id="tatibRefDay" type="date" class="input" style="width:auto;" value="' + S.esc(tRefDay) + '" />' : '') +
        (tMode === "bulanan" ? '<input id="tatibRefMonth" type="month" class="input" style="width:auto;" value="' + S.esc(tRefMonth) + '" />' : '') +
        '<button type="button" class="btn-primary btn-sm" id="btnPrintTatibReport">Cetak Laporan Akhir TATIB (PDF)</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnExportTatibCsv">Ekspor CSV</button>' +
        '</div></div>' +
        '<div class="grid-4" style="margin-bottom:12px;">' +
        '<div class="sub-card"><div style="font-size:0.72rem;color:var(--text-muted);">Total Kasus Pelanggaran</div><strong style="font-size:1.35rem;">' + analytics.totalCases + '</strong></div>' +
        '<div class="sub-card"><div style="font-size:0.72rem;color:var(--text-muted);">Total Poin Pelanggaran (-)</div><strong style="font-size:1.35rem;color:var(--danger);">-' + analytics.totalNeg + '</strong></div>' +
        '<div class="sub-card"><div style="font-size:0.72rem;color:var(--text-muted);">Kelas Paling Tertib</div><strong style="font-size:1rem;color:var(--ok);">' + (analytics.bestClass ? S.esc(analytics.bestClass.className) : "-") + '</strong></div>' +
        '<div class="sub-card"><div style="font-size:0.72rem;color:var(--text-muted);">Kelas Perlu Pembinaan</div><strong style="font-size:1rem;color:var(--danger);">' + (analytics.focusClass ? S.esc(analytics.focusClass.className + " (-" + analytics.focusClass.points + ")") : "Aman") + '</strong></div>' +
        '</div>' +
        '<div class="grid-2" style="align-items:center;">' +
        '<div class="sub-card"><div style="font-size:0.78rem;font-weight:700;margin-bottom:6px;">Diagram Batang Poin Pelanggaran per Kelas</div>' + (TD ? TD.buildClassBarChartSvg(analytics.classes) : '') + '</div>' +
        '<div class="sub-card"><div style="font-size:0.78rem;font-weight:700;margin-bottom:6px;">Diagram Kategori Pelanggaran Terbesar</div>' + (TD ? TD.buildCategoryDonutSvg(analytics.categories) : '') + '</div>' +
        '</div></div></div>';

      // === 4. RIWAYAT PELANGGARAN ===
      html += '<div class="' + secCls("riwayat") + '" data-tatib-sec="riwayat">' +
        '<div class="sub-card" style="margin-bottom:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
        '<input id="bkTblSearch" class="input" style="flex:1;min-width:180px;" value="' + S.esc(ctx.bkTblSearch || "") + '" placeholder="Cari riwayat (nama, kode A1/B9, kategori, keterangan)..." />' +
        '<select id="bkTblCls" class="select" style="width:auto;min-width:120px;"><option value="ALL">Semua Kelas</option>' +
        allClassNames.map(function (c) { return '<option value="' + S.esc(c) + '"' + (tblClsF === c ? " selected" : "") + '>' + S.esc(c) + '</option>'; }).join("") +
        '</select>' +
        '<select id="bkTblType" class="select" style="width:auto;min-width:130px;"><option value="ALL"' + (tblTypeF === "ALL" ? " selected" : "") + '>Semua Jenis</option><option value="PELANGGARAN"' + (tblTypeF === "PELANGGARAN" ? " selected" : "") + '>Pelanggaran (-)</option><option value="PRESTASI"' + (tblTypeF === "PRESTASI" ? " selected" : "") + '>Prestasi (+)</option></select>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Siswa</th><th>Kode / Poin</th><th>Kategori &amp; Keterangan</th><th>Aksi</th></tr></thead><tbody>' +
        (filteredRows.length ? filteredRows.map(function (p) {
          return '<tr><td>' + S.esc(p.date) + '</td><td><strong>' + S.esc(p.studentName) + '</strong><br><small>' + S.esc(p.className) + '</small></td>' +
            '<td><span class="badge ' + (p.type === "PRESTASI" ? "badge-ok" : "badge-danger") + '">' + (p.code ? S.esc(p.code) + " • " : "") + (p.type === "PRESTASI" ? "+" : "-") + p.points + '</span></td>' +
            '<td><strong>' + S.esc(p.category) + '</strong><br>' + S.esc(p.desc) + '</td>' +
            '<td><div class="action-row">' +
            (p.type !== "PRESTASI" ? '<button type="button" class="btn-outline btn-sm" data-print-pernyataan-rec="' + S.esc(p.id) + '">Pernyataan</button>' : '') +
            '<button type="button" class="btn-outline btn-sm" data-edit-bk="' + S.esc(p.id) + '">' + ico("edit", 13) + ' Edit</button>' +
            '<button type="button" class="btn-danger btn-sm" data-del-bk="' + S.esc(p.id) + '">' + ico("trash", 13) + ' Hapus</button></div></td></tr>';
        }).join("") : '<tr><td colspan="5" style="text-align:center;padding:16px;">Belum ada riwayat catatan TATIB yang cocok.</td></tr>') +
        '</tbody></table></div></div>';

      // === 5. KONSEKUENSI ===
      html += '<div class="' + secCls("konsekuensi") + '" data-tatib-sec="konsekuensi">' +
        '<div class="panel-card" style="margin-bottom:14px;"><h4 style="margin:0 0 8px;">Tabel Konsekuensi Disiplin Positif Resmi (PDF Sekolah)</h4>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Rentang Poin</th><th>Tindak Lanjut / Konsekuensi</th><th>Pelaksana</th></tr></thead><tbody>' +
        ((TD && TD.KONSEKUENSI_TABLE) || []).map(function (k) {
          return '<tr><td><strong>' + k.min + (k.max >= 9999 ? "+" : (" – " + k.max)) + '</strong></td><td>' + S.esc(k.label) + '</td><td>' + S.esc(k.pelaksana) + '</td></tr>';
        }).join("") + '</tbody></table></div></div>' +
        '<div class="panel-card"><h4 style="margin:0 0 8px;">Siswa Mencapai Ambang Pembinaan (&ge; 10 Poin Minus)</h4>' +
        (threshList.filter(function (v) { return v.neg >= 10; }).length ? threshList.filter(function (v) { return v.neg >= 10; }).map(function (v) {
          var kiC = TD ? TD.getKonsekuensiForPoints(v.neg) : { label: "Pembinaan", tone: "warn" };
          return '<div class="sub-card" style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<div><strong>' + S.esc(v.name) + '</strong> (' + S.esc(v.cls) + ') — <strong style="color:var(--danger);">-' + v.neg + ' poin</strong> • <span class="badge badge-' + (kiC.tone === "danger" ? "danger" : "warn") + '">' + S.esc(kiC.label) + '</span></div>' +
            '<div class="action-row"><button type="button" class="btn-primary btn-sm" data-tatib-und-name="' + S.esc(v.name + "|" + v.cls) + '">Buat Surat Undangan</button></div></div>';
        }).join("") : '<div class="sub-card" style="font-size:0.82rem;color:var(--text-muted);">Belum ada siswa mencapai ambang konsekuensi (&ge;10 poin minus).</div>') +
        '</div></div>';

      // === 8. LOG AKTIVITAS ===
      html += '<div class="' + secCls("log") + '" data-tatib-sec="log">' +
        '<div class="panel-card"><h4 style="margin:0 0 8px;">Log Aktivitas TATIB &amp; Surat (' + tatibLogs.length + ')</h4>' +
        (tatibLogs.length ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Waktu</th><th>Peran</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>' +
        tatibLogs.map(function (a) {
          return '<tr><td><small>' + S.esc(String(a.at || "").replace("T", " ").slice(0, 16)) + '</small></td><td><span class="badge">' + S.esc(a.role || "-") + '</span></td><td><strong>' + S.esc(a.action || "-") + '</strong></td><td>' + S.esc(a.detail || "-") + '</td></tr>';
        }).join("") + '</tbody></table></div>' : '<div class="sub-card" style="font-size:0.82rem;color:var(--text-muted);">Belum ada aktivitas TATIB tercatat.</div>') +
        '</div></div>';

      // === 9. MASTER DATA (5 Penanggung Jawab Tatib + Waka Kesiswaan + 24 Wali Kelas + Kode A1–B12) ===
      html += '<div class="' + secCls("master") + '" data-tatib-sec="master">' +
        '<div class="grid-2" style="margin-bottom:14px;align-items:start;">' +
        '<div class="panel-card"><h4 style="margin:0 0 8px;">Penanggung Jawab Tatib (5 Orang — PDF Hal. 2)</h4>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>No</th><th>Nama</th><th>NIP</th><th>Peran</th></tr></thead><tbody>' +
        picList.map(function (pc, i) { return '<tr><td>' + (i + 1) + '</td><td><strong>' + S.esc(pc.name) + '</strong></td><td><small>' + S.esc(pc.nip || "-") + '</small></td><td>' + S.esc(pc.role || "-") + '</td></tr>'; }).join("") +
        '</tbody></table></div>' +
        '<div class="sub-card" style="margin-top:10px;font-size:0.82rem;"><strong>Pejabat Mengetahui (Waka Kesiswaan):</strong><br>' + S.esc(wakaActiveName) + ' — NIP. ' + S.esc(wakaActiveNip) + '</div></div>' +
        '<div class="panel-card"><h4 style="margin:0 0 8px;">Daftar 24 Wali Kelas VII-A s.d. IX-H (PDF Hal. 2)</h4>' +
        '<div class="table-wrap" style="max-height:360px;overflow-y:auto;"><table class="data-table"><thead><tr><th>No</th><th>Kelas</th><th>Nama Wali Kelas</th><th>NIP</th><th>Gol</th></tr></thead><tbody>' +
        waliList24.map(function (w, i) { return '<tr><td>' + (w.no || i + 1) + '</td><td><strong>' + S.esc(w.className) + '</strong></td><td>' + S.esc(w.name) + '</td><td><small>' + S.esc(w.nip) + '</small></td><td>' + S.esc(w.gol || "-") + '</td></tr>'; }).join("") +
        '</tbody></table></div></div></div>' +
        '<div class="panel-card"><h4 style="margin:0 0 8px;">Daftar Kode Pelanggaran Resmi (A1–A13 &amp; B1–B12)</h4>' +
        '<div class="table-wrap" style="max-height:300px;overflow-y:auto;"><table class="data-table"><thead><tr><th>Kode</th><th>Kategori</th><th>Uraian</th><th>Poin</th></tr></thead><tbody>' +
        ((TD ? TD.getCatalog(tCfg.customItems) : []).map(function (it) {
          return '<tr><td><strong>' + S.esc(it.code) + '</strong></td><td><small>' + S.esc(it.category) + '</small></td><td>' + S.esc(it.label) + '</td><td><span class="badge ' + (it.type === "PRESTASI" ? "badge-ok" : "badge-danger") + '">' + (it.type === "PRESTASI" ? "+" : "-") + it.points + '</span></td></tr>';
        }).join("")) + '</tbody></table></div></div></div>';
    } else if (sub === "jurnal") {
      var rawJrnList = Array.isArray(st.journals) ? st.journals : [];
      var normJrnList = rawJrnList.map(function (item) {
        return typeof S.normalizeJournalRecord === "function" ? S.normalizeJournalRecord(item) : item;
      });
      var editJrnRaw = ctx.editJrnId ? normJrnList.find(function (x) { return x.id === ctx.editJrnId; }) : null;
      if (ctx.editJrnId && !editJrnRaw) ctx.editJrnId = null;
      var jPre = !editJrnRaw && ctx.journalPrefill ? ctx.journalPrefill : null;
      ctx.journalPrefill = null;
      var jPreNorm = jPre && typeof S.normalizeJournalRecord === "function" ? S.normalizeJournalRecord(jPre) : jPre;

      var allClassesJ = typeof S.getStandardClassList === "function"
        ? S.getStandardClassList((st.students || []).map(function (x) { return x.className; }).concat(normJrnList.map(function (j) { return j.className; })))
        : Array.from(new Set((st.students || []).map(function (x) { return x.className; }).concat(normJrnList.map(function (j) { return j.className; })).filter(Boolean))).sort();
      var extraSubjJ = Array.from(new Set(normJrnList.map(function (j) { return j.subject; }).concat((st.wakaSchedule || []).map(function (w) { return w.subject; })).filter(Boolean)));
      var allTeachersJ = Array.from(new Set(normJrnList.map(function (j) { return j.teacherName; }).filter(Boolean))).sort();

      var jfMonth = ctx.jrnFilterMonth !== undefined ? String(ctx.jrnFilterMonth) : "";
      var jfCls = String(ctx.jrnFilterClass || "ALL");
      var jfSubj = String(ctx.jrnFilterSubj || "ALL");
      var jfTeacher = String(ctx.jrnFilterTeacher || "ALL");
      var curRoleJ = typeof S.getActiveRole === "function" ? S.getActiveRole() : "GURU";
      var isSupRole = curRoleJ === "ADMIN" || curRoleJ === "KEPALA_SEKOLAH";

      var normKeyCls = typeof S.normalizeClassKey === "function" ? S.normalizeClassKey : function (v) { return String(v || "").trim().toLowerCase(); };
      var normSubjMatch = typeof S.matchSubjectToOfficial === "function" ? S.matchSubjectToOfficial : function (v) { return String(v || "").trim(); };

      var filteredJrn = normJrnList.filter(function (j) {
        if (jfMonth && String(j.date || "").slice(0, 7) !== jfMonth) return false;
        if (jfCls !== "ALL" && normKeyCls(j.className) !== normKeyCls(jfCls)) return false;
        if (jfSubj !== "ALL" && normSubjMatch(j.subject).toLowerCase() !== normSubjMatch(jfSubj).toLowerCase()) return false;
        if (isSupRole && jfTeacher !== "ALL" && String(j.teacherName || "").toLowerCase() !== jfTeacher.toLowerCase()) return false;
        return true;
      }).sort(function (a, b) {
        return String(b.date + " " + b.lessonHour).localeCompare(String(a.date + " " + a.lessonHour), "id", { numeric: true });
      });

      var initDateJ = editJrnRaw ? editJrnRaw.date : (jPreNorm && jPreNorm.date ? jPreNorm.date : S.todayIso());
      var initHourJ = editJrnRaw ? (editJrnRaw.lessonHour || "1-2") : (jPreNorm && jPreNorm.lessonHour ? jPreNorm.lessonHour : "1-2");
      var initClsJ = editJrnRaw ? editJrnRaw.className : (jPreNorm && jPreNorm.className ? jPreNorm.className : (allClassesJ[0] || "VII-A"));
      var initSubjJ = editJrnRaw ? editJrnRaw.subject : (jPreNorm && jPreNorm.subject ? jPreNorm.subject : (st.school.defaultSubject || "Ilmu Pengetahuan Alam (IPA)"));
      var initPhotoJ = editJrnRaw ? (editJrnRaw.photoUrl || "") : "";
      var initRefJ = editJrnRaw ? (editJrnRaw.reflection || editJrnRaw.note || "") : "";
      var initIncJ = editJrnRaw ? (editJrnRaw.incidentNote || "") : "";
      var attSeedJ = typeof S.buildJournalAttendanceSeed === "function"
        ? S.buildJournalAttendanceSeed(initClsJ, initDateJ, editJrnRaw ? editJrnRaw.attendances : null)
        : [];
      var attCntInit = typeof S.computeJournalAttSummary === "function" ? S.computeJournalAttSummary(attSeedJ) : { H: 0, S: 0, I: 0, A: 0 };
      var hasGasJ = Boolean(global.SEApi && global.SEApi.hasServer && global.SEApi.hasServer() && global.UnifiedBridge && global.UnifiedBridge.getCloudSession && global.UnifiedBridge.getCloudSession());
      var hariArrJ = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

      function renderAttSeedRows(seedArr) {
        if (!seedArr.length) return '<div style="padding:10px;color:var(--text-muted);font-size:0.8rem;">Belum ada siswa terdaftar di kelas ini. Tambahkan siswa di Buku Induk atau pilih kelas lain.</div>';
        return '<div class="table-wrap" style="max-height:260px;overflow:auto;"><table class="data-table"><thead><tr><th style="width:32px;">No</th><th>Siswa</th><th style="width:165px;">Status (H/S/I/A)</th><th>Keterangan</th></tr></thead><tbody>' +
          seedArr.map(function (a, i) {
            var btns = ["H", "S", "I", "A"].map(function (code) {
              var on = a.status === code;
              var bg = on ? (code === "H" ? "#16a34a" : code === "S" ? "#2563eb" : code === "I" ? "#d97706" : "#dc2626") : "transparent";
              var col = on ? "#fff" : "var(--text)";
              return '<button type="button" class="btn-outline btn-sm" data-jatt-code="' + code + '" data-jatt-on="' + (on ? "1" : "0") + '" data-jatt-sid="' + S.esc(a.studentId || a.nis || a.name) + '" style="min-width:30px;padding:3px 7px;background:' + bg + ';color:' + col + ';border-color:' + (on ? bg : 'var(--border)') + ';">' + code + '</button>';
            }).join(" ");
            return '<tr data-jatt-row="' + S.esc(a.studentId || a.nis || a.name) + '" data-jatt-id="' + S.esc(a.studentId || "") + '" data-jatt-nis="' + S.esc(a.nis || "") + '" data-jatt-name="' + S.esc(a.name || "") + '">' +
              '<td>' + (i + 1) + '</td><td><strong>' + S.esc(a.name) + '</strong></td><td style="white-space:nowrap;">' + btns + '</td>' +
              '<td><input class="input" data-jatt-note="1" style="padding:4px 8px;font-size:0.78rem;" value="' + S.esc(a.note || "") + '" placeholder="Catatan..." /></td></tr>';
          }).join("") + '</tbody></table></div>';
      }

      var jrnAppr = typeof S.getApprovalStatus === "function" ? S.getApprovalStatus("jurnal") : null;
      var clsOptsForm = typeof S.buildClassOptionsHtml === "function" ? S.buildClassOptionsHtml(initClsJ, allClassesJ) : allClassesJ.map(function (c) { return '<option value="' + S.esc(c) + '">' + S.esc(c) + '</option>'; }).join("");
      var subjOptsForm = typeof S.buildSubjectOptionsHtml === "function" ? S.buildSubjectOptionsHtml(initSubjJ, extraSubjJ) : extraSubjJ.map(function (sb) { return '<option value="' + S.esc(sb) + '">' + S.esc(sb) + '</option>'; }).join("");
      var clsOptsFilter = typeof S.buildClassOptionsHtml === "function" ? S.buildClassOptionsHtml(jfCls, allClassesJ, "Semua Kelas (VII-A–IX-H)") : ('<option value="ALL">Semua Kelas</option>');
      var subjOptsFilter = typeof S.buildSubjectOptionsHtml === "function" ? S.buildSubjectOptionsHtml(jfSubj, extraSubjJ, "Semua Mapel (Kemendikdasmen)") : ('<option value="ALL">Semua Mapel</option>');
      var clsOptsPrint = typeof S.buildClassOptionsHtml === "function" ? S.buildClassOptionsHtml("ALL", allClassesJ, "Semua Kelas (VII-A–IX-H)") : ('<option value="ALL">Semua Kelas</option>');
      var subjOptsPrint = typeof S.buildSubjectOptionsHtml === "function" ? S.buildSubjectOptionsHtml("ALL", extraSubjJ, "Semua Mapel (Kemendikdasmen)") : ('<option value="ALL">Semua Mapel</option>');

      html += '<form id="jurnalForm" class="sub-card ' + ((editJrnRaw || jPreNorm) ? "edit-form-active" : "") + '" style="margin-bottom:12px;">' +
        (editJrnRaw ? '<div class="edit-banner"><span>Mengedit Jurnal Mengajar (' + S.esc(editJrnRaw.date + " • " + editJrnRaw.className + " Jam " + editJrnRaw.lessonHour) + ')</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditJrn">Batal Edit</button></div>' : "") +
        (jPreNorm ? '<div class="edit-banner"><span>Terisi Otomatis dari Jadwal Mengajar Waka: <strong>' + S.esc(jPreNorm.className + " • Jam " + jPreNorm.lessonHour + " • " + jPreNorm.subject) + '</strong></span></div>' : "") +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
        '<h4>' + (editJrnRaw ? "Edit Jurnal Mengajar &amp; Presensi (Model Terpadu SmartEdu One)" : "Jurnal Mengajar &amp; Presensi Siswa (1-Form Terpadu • Setara SmartEdu One)") + '</h4>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
        (jrnAppr && jrnAppr.approved ? '<span class="badge badge-ok" style="font-size:0.68rem;">Disahkan Kepsek • ' + S.esc(jrnAppr.code) + '</span>' : '<span class="badge badge-warn" style="font-size:0.68rem;">Belum Disahkan Kepsek</span>') +
        '<span class="badge badge-ok" style="font-size:0.68rem;">Sinkron 2 Arah • SKP &amp; Supervisi</span></div></div>' +
        '<p class="muted-note" style="margin:0 0 10px;font-size:0.78rem;">Ketik manual atau tekan tombol <strong>Dikte Suara</strong> untuk mendiktekan materi, refleksi &amp; catatan kelas dalam Bahasa Indonesia.</p>' +
        '<div class="grid-3">' +
        '<div class="field-group"><label class="field-label">Tanggal</label><input id="jDate" type="date" class="input" value="' + S.esc(initDateJ) + '" /><div id="jDateHolWarn" style="font-size:0.72rem;color:#b45309;font-weight:600;margin-top:3px;"></div></div>' +
        '<div class="field-group"><label class="field-label">Jam Ke- (terpisah)</label><input id="jHour" class="input" value="' + S.esc(initHourJ) + '" placeholder="Contoh: 1-2" /></div>' +
        '<div class="field-group"><label class="field-label">Kelas / Rombel (VII-A – IX-H)</label><select id="jCls" class="select" required>' + clsOptsForm + '</select></div>' +
        '</div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Mata Pelajaran (Standar Kemendikdasmen)</label><select id="jSubj" class="select" required>' + subjOptsForm + '</select></div>' +
        '<div class="field-group"><label class="field-label">Foto Kegiatan (Bukti SKP / Supervisi)</label><div style="display:flex;gap:6px;align-items:center;"><input id="jPhotoUrl" class="input" value="' + S.esc(initPhotoJ) + '" placeholder="URL foto / klik tombol kamera" /><label class="btn-outline btn-sm" style="cursor:pointer;white-space:nowrap;">Foto<input id="jPhotoFile" type="file" accept="image/*" capture="environment" style="display:none;" /></label></div></div>' +
        '</div>' +
        '<div class="field-group"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;"><label class="field-label" style="margin:0;">Materi / Kegiatan Pembelajaran (Wajib)</label><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;"><button type="button" class="sim-voice-btn" data-voice-target="#jTopic">Dikte Suara</button><button type="button" class="btn-outline btn-sm" id="btnPickJrnTp">Pilih TP dari Bank Perangkat</button></div></div>' +
        '<div id="jrnTpPickerBox" style="display:none;margin-bottom:8px;padding:8px;border-radius:10px;border:1px solid var(--accent);background:var(--surface-soft);max-height:210px;overflow:auto;"></div>' +
        '<textarea id="jTopic" class="textarea" rows="2" required placeholder="Contoh: Ekosistem & Interaksi Makhluk Hidup">' + S.esc(editJrnRaw ? editJrnRaw.topic : "") + '</textarea></div>' +
        '<div class="grid-2">' +
        '<div class="field-group"><div class="sim-voice-label-row"><label class="field-label" style="margin:0;">Refleksi Pembelajaran</label><button type="button" class="sim-voice-btn" data-voice-target="#jRef">Dikte Suara</button></div><textarea id="jRef" class="textarea" rows="2" placeholder="Capaian, antusiasme &amp; tindak lanjut...">' + S.esc(initRefJ) + '</textarea></div>' +
        '<div class="field-group"><div class="sim-voice-label-row"><label class="field-label" style="margin:0;">Catatan Kejadian / Kendala Kelas</label><button type="button" class="sim-voice-btn" data-voice-target="#jInc">Dikte Suara</button></div><textarea id="jInc" class="textarea" rows="2" placeholder="Opsional: kendala perangkat, perilaku siswa...">' + S.esc(initIncJ) + '</textarea></div>' +
        '</div>' +
        '<div id="jAttSection" class="sub-card" style="margin:8px 0 10px;background:var(--surface-soft);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
        '<strong style="font-size:0.84rem;">Presensi Siswa Kelas ' + S.esc(initClsJ) + ' (Otomatis Tersinkron ke Menu Presensi)</strong>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
        '<span id="jAttCounter" style="font-size:0.78rem;font-weight:700;color:var(--accent);">H ' + attCntInit.H + ' • S ' + attCntInit.S + ' • I ' + attCntInit.I + ' • A ' + attCntInit.A + '</span>' +
        '<button type="button" class="btn-outline btn-sm" id="btnJrnAllHadir">Semua Hadir</button>' +
        '</div></div>' +
        '<div id="jAttBox">' + renderAttSeedRows(attSeedJ) + '</div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
        '<button type="submit" class="btn-primary btn-sm">' + ico(editJrnRaw ? "checkCircle" : "plus", 14) + (editJrnRaw ? " Simpan Perubahan Jurnal &amp; Presensi" : " Simpan Jurnal &amp; Presensi") + '</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPrintJurnal">' + ico("printer", 14) + ' Cetak Jurnal Resmi (Pekan / Bulan)</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnExportJurnalExcel">Ekspor Excel (.xls)</button>' +
        (hasGasJ ? '<button type="button" class="btn-outline btn-sm" id="btnSyncJrnGas">' + ico("refresh", 13) + ' Sinkron Jurnal SmartEdu One</button>' : '') +
        '</div></form>' +
        '<div class="sub-card" style="margin-bottom:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
        '<input type="month" id="jrnFilterMonth" class="input" style="width:155px;" value="' + S.esc(jfMonth) + '" title="Filter bulan" />' +
        '<select id="jrnFilterClass" class="select" style="width:185px;">' + clsOptsFilter + '</select>' +
        '<select id="jrnFilterSubj" class="select" style="width:225px;">' + subjOptsFilter + '</select>' +
        (isSupRole && allTeachersJ.length ? '<select id="jrnFilterTeacher" class="select" style="width:170px;"><option value="ALL">Semua Guru</option>' + allTeachersJ.map(function (t) { return '<option value="' + S.esc(t) + '"' + (jfTeacher === t ? " selected" : "") + '>' + S.esc(t) + '</option>'; }).join("") + '</select>' : '') +
        '</div><span style="font-size:0.78rem;color:var(--text-muted);">Menampilkan <strong>' + filteredJrn.length + '</strong> dari ' + normJrnList.length + ' jurnal</span></div>' +
        '<div id="jrnPrintOptsPanel" class="sub-card" style="display:none;margin-bottom:10px;border-color:var(--accent);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><strong>Opsi Cetak Jurnal Mengajar (Standar SmartEdu One)</strong><button type="button" class="btn-outline btn-sm" id="btnCloseJrnPrintOpts">Tutup</button></div>' +
        '<div class="grid-3">' +
        '<div class="field-group"><label class="field-label">Mode Periode</label><select id="jpModeSel" class="select"><option value="all">Sesuai Filter Tabel</option><option value="week">Per Pekan Ini</option><option value="month">Per Bulan Ini</option></select></div>' +
        '<div class="field-group"><label class="field-label">Filter Kelas Cetak</label><select id="jpClassSel" class="select">' + clsOptsPrint + '</select></div>' +
        '<div class="field-group"><label class="field-label">Filter Mapel Cetak</label><select id="jpSubjSel" class="select">' + subjOptsPrint + '</select></div>' +
        '</div><div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin:6px 0 10px;font-size:0.82rem;">' +
        '<label style="display:flex;gap:6px;align-items:center;cursor:pointer;"><input type="checkbox" id="jpIncChk" checked /> Sertakan Catatan Kejadian</label>' +
        '<label style="display:flex;gap:6px;align-items:center;cursor:pointer;"><input type="checkbox" id="jpPhoChk" checked /> Sertakan Foto Kegiatan</label>' +
        '</div><div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn-primary btn-sm" id="btnRunJrnPrintPdf">' + ico("printer", 14) + ' Cetak / PDF Sekarang</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnRunJrnExportXls">Ekspor Excel (.xls)</button>' +
        '</div></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Hari/Tgl &amp; Jam</th>' + (isSupRole ? '<th>Guru</th>' : '') + '<th>Kelas</th><th>Mapel</th><th>Materi &amp; Refleksi</th><th>Kehadiran (H·S·I·A)</th><th>Foto</th><th>Aksi</th></tr></thead><tbody>' +
        (filteredJrn.length ? filteredJrn.map(function (j) {
          var dObj = j.date ? new Date(j.date + "T00:00:00") : null;
          var dayTxt = dObj && !isNaN(dObj.getTime()) ? (hariArrJ[dObj.getDay()] + ", ") : "";
          var a = j.attSummary || { H: 0, S: 0, I: 0, A: 0 };
          var phoCell = j.photoUrl ? ('<img src="' + S.esc(j.photoUrl) + '" alt="Foto" style="width:42px;height:42px;object-fit:cover;border-radius:6px;" />') : "-";
          return '<tr><td><strong>' + S.esc(dayTxt + j.date) + '</strong><br><small style="color:var(--text-muted);">Jam ke-' + S.esc(j.lessonHour || "-") + '</small></td>' +
            (isSupRole ? '<td><strong>' + S.esc(j.teacherName || "-") + '</strong></td>' : '') +
            '<td>' + S.esc(j.className) + '</td><td>' + S.esc(j.subject) + '</td>' +
            '<td><strong>' + S.esc(j.topic) + '</strong>' + (j.reflection ? '<div style="font-size:0.74rem;color:var(--text-muted);">' + S.esc(j.reflection.slice(0, 100)) + '</div>' : '') + (j.incidentNote ? '<div style="font-size:0.72rem;color:#b45309;">Kejadian: ' + S.esc(j.incidentNote.slice(0, 80)) + '</div>' : '') + '</td>' +
            '<td style="white-space:nowrap;">' +
            '<span class="badge" style="background:rgba(22,163,74,0.14);color:#15803d;font-size:0.68rem;">H ' + a.H + '</span> ' +
            '<span class="badge" style="background:rgba(37,99,235,0.14);color:#1d4ed8;font-size:0.68rem;">S ' + a.S + '</span> ' +
            '<span class="badge badge-warn" style="font-size:0.68rem;">I ' + a.I + '</span> ' +
            '<span class="badge" style="background:rgba(220,38,38,0.14);color:#dc2626;font-size:0.68rem;">A ' + a.A + '</span></td>' +
            '<td style="text-align:center;">' + phoCell + '</td>' +
            '<td><div class="action-row"><button type="button" class="btn-outline btn-sm" data-edit-jrn="' + S.esc(j.id) + '">' + ico("edit", 13) + ' Edit</button>' +
            '<button type="button" class="btn-danger btn-sm" data-del-jrn="' + S.esc(j.id) + '">' + ico("trash", 13) + ' Hapus</button></div></td></tr>';
        }).join("") : '<tr><td colspan="' + (isSupRole ? 8 : 7) + '" style="text-align:center;padding:16px;">Belum ada jurnal mengajar yang cocok dengan filter.</td></tr>') +
        '</tbody></table></div>';
    } else {
      html += '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">' +
        '<input type="date" id="habDatePick" class="input" style="width:170px;" value="' + S.esc(dateIso) + '" />' +
        '<button type="button" class="btn-outline btn-sm" id="btnPrintHabits">' + ico("printer", 14) + ' Cetak Rekap 7 Kebiasaan PDF</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnHabitLeaderboard" title="Leaderboard Siswa Teladan + Piagam PDF + Alarm TATIB >=50">Leaderboard &amp; Piagam</button>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Siswa</th>' +
        SEVEN_HABITS.map(function (h, i) { return '<th title="' + S.esc(h) + '">' + (i + 1) + '. ' + S.esc(h.split(" ")[0]) + '</th>'; }).join("") +
        '<th>%</th></tr></thead><tbody>' +
        (st.students.length ? st.students.map(function (stu) {
          var rec = st.habits.find(function (h) { return h.studentId === stu.id && h.date === dateIso; });
          var done = rec ? rec.done : [];
          var pct = Math.round((done.length / 7) * 100);
          var boxes = SEVEN_HABITS.map(function (_, idx) {
            var chk = done.indexOf(idx) >= 0;
            return '<td style="text-align:center;"><input type="checkbox" data-hab-stu="' + S.esc(stu.id) + '" data-hab-idx="' + idx + '" ' + (chk ? "checked" : "") + ' /></td>';
          }).join("");
          return '<tr><td><strong>' + S.esc(stu.name) + '</strong><br><small>' + S.esc(stu.className) + '</small></td>' + boxes + '<td><strong>' + pct + '%</strong></td></tr>';
        }).join("") : '<tr><td colspan="9" style="text-align:center;padding:16px;">Belum ada siswa.</td></tr>') +
        '</tbody></table></div>';
    }

    root.innerHTML = html;

    if (!canHabits) {
      lockControls(root, [
        "[data-hab-stu]",
        "#bkForm input, #bkForm select, #bkForm button[type='submit']",
        "[data-edit-bk], [data-del-bk]",
        "#jurnalForm input, #jurnalForm textarea, #jurnalForm button[type='submit']",
        "[data-edit-jrn], [data-del-jrn]"
      ]);
    }

    root.querySelectorAll("[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-sub")); });
    });
    if (sub === "labelrapor" && global.SimRaporPrints) {
      global.SimRaporPrints.renderLabelRapor(root.querySelector("#raporHost"));
    } else if (sub === "tandaterima" && global.SimRaporPrints) {
      global.SimRaporPrints.renderTandaTerima(root.querySelector("#raporHost"));
    }
    var habPick = root.querySelector("#habDatePick");
    if (habPick) habPick.addEventListener("change", function () { ctx.habDate = habPick.value; ctx.render(); });

    root.querySelectorAll("[data-hab-stu]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        if (!canHabits) return;
        var stuId = cb.getAttribute("data-hab-stu");
        var idx = Number(cb.getAttribute("data-hab-idx"));
        var stu = st.students.find(function (x) { return x.id === stuId; });
        if (!stu) return;
        S.mutate(function (s) {
          var rec = s.habits.find(function (h) { return h.studentId === stuId && h.date === dateIso; });
          if (!rec) {
            rec = { id: S.uid("hbt"), date: dateIso, studentId: stu.id, name: stu.name, className: stu.className, done: [] };
            s.habits.push(rec);
          }
          if (cb.checked && rec.done.indexOf(idx) < 0) rec.done.push(idx);
          if (!cb.checked) rec.done = rec.done.filter(function (x) { return x !== idx; });
        });
      });
    });

    root.querySelector("#btnHabitLeaderboard")?.addEventListener("click", function () {
      if (global.SimMenuAddons && typeof global.SimMenuAddons.openHabitLeaderboardModal === "function") {
        global.SimMenuAddons.openHabitLeaderboardModal();
      }
    });
    var btnPrintHab = root.querySelector("#btnPrintHabits");
    if (btnPrintHab) btnPrintHab.addEventListener("click", function () {
      var tbl = '<table class="rpt"><thead><tr><th>Nama</th><th>Kelas</th><th>Kebiasaan Tercapai</th><th>%</th></tr></thead><tbody>' +
        st.students.map(function (stu) {
          var rec = st.habits.find(function (h) { return h.studentId === stu.id && h.date === dateIso; });
          var d = rec ? rec.done.length : 0;
          return '<tr><td>' + S.esc(stu.name) + '</td><td>' + S.esc(stu.className) + '</td><td>' + d + ' / 7</td><td>' + Math.round((d / 7) * 100) + '%</td></tr>';
        }).join("") + '</tbody></table>';
      S.openPrintReport({ title: "Jurnal 7 Kebiasaan Anak Indonesia Hebat (" + dateIso + ")", docType: "KOKURIKULER KARAKTER", bodyHtml: tbl });
    });

    root.querySelectorAll("[data-wa-progress]").forEach(function (b) {
      b.addEventListener("click", function () {
        var stu = st.students.find(function (x) { return x.id === b.getAttribute("data-wa-progress"); });
        if (!stu) return;
        var grd = st.grades.find(function (g) { return g.studentId === stu.id; });
        var score = grd ? S.computeWeightedFinal(grd) : 0;
        var msg = "Kartu Kemajuan Siswa — " + (st.school.schoolName || "SIM Sekolah") + "\nNama: " + stu.name + " (" + stu.className + ")\nRata-rata Nilai: " + score + "\nTerima kasih atas pendampingan Bapak/Ibu di rumah.";
        var phone = (stu.parentPhone || "").replace(/\D/g, "").replace(/^0/, "62");
        window.open("https://wa.me/" + (phone || "628315882350") + "?text=" + encodeURIComponent(msg), "_blank");
      });
    });

    if (sub === "wali") {
      var wm = computeClassMetrics(scopedWaliStudents, st);
      renderAnalyticsWidget(root.querySelector("#chartWaliCanvas"), root.querySelector("#chartWaliFallback"), {
        key: "wali", labels: wm.labels, maxY: 100,
        datasets: [
          { label: "Rata Nilai", data: wm.avgScores, color: "#0f766e" },
          { label: "Kehadiran %", data: wm.avgAtt, color: "#2563eb" },
          { label: "7 Kebiasaan %", data: wm.avgHab, color: "#d97706" }
        ]
      }, ctx);
      var waliClsPick = root.querySelector("#waliClsFilter");
      if (waliClsPick) waliClsPick.addEventListener("change", function () { ctx.waliClass = waliClsPick.value; ctx.render(); });
    }

    var btnLeger = root.querySelector("#btnPrintLeger");
    if (btnLeger) btnLeger.addEventListener("click", function () {
      var tbl = '<table class="rpt"><thead><tr><th>Rank</th><th>Nama</th><th>Kelas</th><th>Nilai Akhir</th><th>Status</th></tr></thead><tbody>' +
        st.students.map(function (stu) {
          var g = st.grades.find(function (x) { return x.studentId === stu.id; });
          return { n: stu.name, c: stu.className, s: g ? S.computeWeightedFinal(g) : 0 };
        }).sort(function (a, b) { return b.s - a.s; }).map(function (r, i) {
          return '<tr><td>' + (i + 1) + '</td><td>' + S.esc(r.n) + '</td><td>' + S.esc(r.c) + '</td><td><strong>' + r.s + '</strong></td><td>' + (r.s >= st.kktpThreshold ? "Tuntas" : "Perlu Pendampingan") + '</td></tr>';
        }).join("") + '</tbody></table>';
      S.openPrintReport({ title: "Leger Kelas & Capaian e-Rapor", docType: "WALI KELAS", bodyHtml: tbl });
    });

    var btnCsvEr = root.querySelector("#btnCsvErapor");
    if (btnCsvEr) btnCsvEr.addEventListener("click", function () {
      S.exportCsv("draf_erapor.csv", ["NIS", "Nama", "Kelas", "NilaiAkhir", "DeskripsiKompetensi"], st.students.map(function (stu) {
        var g = st.grades.find(function (x) { return x.studentId === stu.id; });
        var sc = g ? S.computeWeightedFinal(g) : 0;
        return [stu.nis, stu.name, stu.className, sc, stu.name + " mencapai nilai akhir " + sc + " (" + (sc >= st.kktpThreshold ? "Tuntas KKTP" : "Perlu Bimbingan") + ")."];
      }));
    });

    var btnCancelBk = root.querySelector("#btnCancelEditBk");
    if (btnCancelBk) btnCancelBk.addEventListener("click", function () { ctx.editBkId = null; ctx.render(); });

    // TATIB: Pencarian siswa cepat, Mode Massal, Dropdown Item PDF, Pejabat, Grafik, Laporan & Surat Pernyataan
    var bkStuSearch = root.querySelector("#bkStuSearch");
    var btnBkStuSearch = root.querySelector("#btnBkStuSearch");
    var btnBkStuReset = root.querySelector("#btnBkStuReset");
    function applyBkStudentSearch() {
      ctx.bkStuSearch = bkStuSearch ? bkStuSearch.value : "";
      ctx.render();
      var nx = root.querySelector("#bkStuSearch");
      if (nx) { nx.focus(); nx.setSelectionRange(nx.value.length, nx.value.length); }
    }
    if (btnBkStuSearch) btnBkStuSearch.addEventListener("click", applyBkStudentSearch);
    if (bkStuSearch) bkStuSearch.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); applyBkStudentSearch(); }
    });
    if (btnBkStuReset) btnBkStuReset.addEventListener("click", function () {
      ctx.bkStuSearch = "";
      ctx.render();
    });

    var btnBulkToggle = root.querySelector("#btnBkBulkToggle");
    if (btnBulkToggle) btnBulkToggle.addEventListener("click", function () {
      ctx.bkBulkMode = !ctx.bkBulkMode;
      ctx.render();
    });
    var btnBulkAll = root.querySelector("#btnBkBulkAll");
    if (btnBulkAll) btnBulkAll.addEventListener("click", function () {
      var chks = Array.prototype.slice.call(root.querySelectorAll(".bk-bulk-chk"));
      var allChecked = chks.length > 0 && chks.every(function (c) { return c.checked; });
      chks.forEach(function (c) { c.checked = !allChecked; });
    });

    var bkTypeSel = root.querySelector("#bkType");
    if (bkTypeSel) bkTypeSel.addEventListener("change", function () {
      ctx.bkDraftType = bkTypeSel.value;
      if (!ctx.editBkId) ctx.render();
    });

    var bkItemSel = root.querySelector("#bkItemSel");
    if (bkItemSel) bkItemSel.addEventListener("change", function () {
      var v = bkItemSel.value;
      var TDRef = global.SimTatibData;
      var codeEl = root.querySelector("#bkCode");
      var ptsEl = root.querySelector("#bkPts");
      var catEl = root.querySelector("#bkCat");
      var descEl = root.querySelector("#bkDesc");
      if (!v) return;
      if (v === "__OTHER__") {
        if (codeEl) codeEl.value = "";
        if (catEl) { catEl.value = ""; catEl.focus(); }
        return;
      }
      var found = TDRef ? TDRef.getCatalog((st.tatibConfig && st.tatibConfig.customItems) || []).find(function (x) { return x.code === v; }) : null;
      if (found) {
        if (codeEl) codeEl.value = found.code;
        if (ptsEl) ptsEl.value = found.points;
        if (catEl) catEl.value = found.category;
        if (descEl) descEl.value = found.violationLabel || found.label;
      }
    });

    var coordPick = root.querySelector("#tatibCoordPick");
    if (coordPick) coordPick.addEventListener("change", function () {
      var g = st.staff.find(function (x) { return x.id === coordPick.value; });
      if (!g) return;
      var cn = root.querySelector("#tatibCoordName");
      var cip = root.querySelector("#tatibCoordNip");
      if (cn) cn.value = g.name || "";
      if (cip) cip.value = g.nip || "-";
    });

    var btnSaveCoord = root.querySelector("#btnSaveTatibCoord");
    if (btnSaveCoord) btnSaveCoord.addEventListener("click", function () {
      if (!canHabits) return;
      var cid = (root.querySelector("#tatibCoordPick") || {}).value || "";
      var cname = ((root.querySelector("#tatibCoordName") || {}).value || "").trim();
      var cnip = ((root.querySelector("#tatibCoordNip") || {}).value || "").trim();
      S.mutate(function (s) {
        s.tatibConfig = Object.assign({ coordinatorName: "", coordinatorNip: "", coordinatorStaffId: "", customItems: [] }, s.tatibConfig || {}, {
          coordinatorStaffId: cid, coordinatorName: cname, coordinatorNip: cnip
        });
      }, "Simpan Pejabat TATIB", cname || "-");
      ui().toast("Pejabat TATIB Disimpan", cname || "Koordinator TATIB diperbarui", "TERSIMPAN");
    });

    var btnShowRules = root.querySelector("#btnShowTatibRules");
    if (btnShowRules) btnShowRules.addEventListener("click", function () {
      var TDRef = global.SimTatibData;
      if (!TDRef || !ui().openModal) return;
      var rows = TDRef.KONSEKUENSI_TABLE.map(function (r) {
        return '<tr><td>' + r.no + '</td><td><strong>' + (r.min >= 90 ? ">=90" : r.min) + '</strong></td><td>' + S.esc(r.label) + '</td><td>' + S.esc(r.pelaksana) + '</td></tr>';
      }).join("") + TDRef.SPECIAL_RULES.map(function (r) {
        return '<tr><td>' + r.no + '</td><td>' + S.esc(r.kategori) + '</td><td>' + S.esc(r.konsekuensi) + '</td><td>' + S.esc(r.pelaksana) + '</td></tr>';
      }).join("");
      ui().openModal("Tabel Penerapan Konsekuensi (Sesuai PDF Sekolah)", '<div class="table-wrap"><table class="data-table"><thead><tr><th>No</th><th>Minus Poin</th><th>Konsekuensi</th><th>Pelaksana</th></tr></thead><tbody>' + rows + '</tbody></table></div>');
    });

    var btnManageItems = root.querySelector("#btnManageTatibItems");
    if (btnManageItems) btnManageItems.addEventListener("click", function () {
      if (!canHabits || !ui().openEditModal) return;
      ui().openEditModal({
        title: "Tambah Item Kustom Poin TATIB Sekolah",
        fields: [
          { id: "type", label: "Jenis", type: "select", value: "PELANGGARAN", options: [["PELANGGARAN", "Pelanggaran (-)"], ["PRESTASI", "Prestasi (+)"]] },
          { id: "code", label: "Kode (mis: B13 / K1)", value: "K" + (((st.tatibConfig && st.tatibConfig.customItems) || []).length + 1), required: true },
          { id: "points", label: "Poin", type: "number", min: 1, max: 100, value: 10 },
          { id: "category", label: "Kategori", value: "Kategori B (Kedisiplinan)", full: true },
          { id: "label", label: "Uraian Item", value: "", required: true, full: true }
        ],
        onSave: function (vals, setErr) {
          if (!vals.label) { setErr("Uraian item wajib diisi."); return false; }
          S.mutate(function (s) {
            if (!s.tatibConfig) s.tatibConfig = { coordinatorName: "", coordinatorNip: "", coordinatorStaffId: "", customItems: [] };
            if (!Array.isArray(s.tatibConfig.customItems)) s.tatibConfig.customItems = [];
            s.tatibConfig.customItems.push({
              id: S.uid("tci"), code: vals.code || "K1", type: vals.type === "PRESTASI" ? "PRESTASI" : "PELANGGARAN",
              points: Math.max(1, Number(vals.points) || 5), category: vals.category || "Item Kustom Sekolah",
              label: vals.label, violationLabel: vals.label
            });
          }, "Tambah Item TATIB", vals.code + " — " + vals.label);
          ui().toast("Item Kustom Ditambahkan", vals.code + " siap dipilih di dropdown.", "TERSIMPAN");
        }
      });
    });

    var chartModeSel = root.querySelector("#tatibChartMode");
    if (chartModeSel) chartModeSel.addEventListener("change", function () { ctx.tatibChartMode = chartModeSel.value; ctx.render(); });
    var refDayInp = root.querySelector("#tatibRefDay");
    if (refDayInp) refDayInp.addEventListener("change", function () { ctx.tatibRefDay = refDayInp.value; ctx.render(); });
    var refMonthInp = root.querySelector("#tatibRefMonth");
    if (refMonthInp) refMonthInp.addEventListener("change", function () { ctx.tatibRefMonth = refMonthInp.value; ctx.render(); });

    var bkTblSearch = root.querySelector("#bkTblSearch");
    if (bkTblSearch) bkTblSearch.addEventListener("input", function () {
      ctx.bkTblSearch = bkTblSearch.value; ctx.render();
      var nx = root.querySelector("#bkTblSearch"); if (nx) { nx.focus(); nx.setSelectionRange(nx.value.length, nx.value.length); }
    });
    var bkTblCls = root.querySelector("#bkTblCls");
    if (bkTblCls) bkTblCls.addEventListener("change", function () { ctx.bkTblCls = bkTblCls.value; ctx.render(); });
    var bkTblType = root.querySelector("#bkTblType");
    if (bkTblType) bkTblType.addEventListener("change", function () { ctx.bkTblType = bkTblType.value; ctx.render(); });

    // === Handler Navigasi 9 Sub-Menu TATIB, Chart Drilldown, & Undangan Wali Murid (PDF) ===
    var switchTatibView = function (v) {
      ctx.tatibView = v || "dashboard";
      root.querySelectorAll("[data-tatib-view]").forEach(function (btn) {
        btn.classList.toggle("is-active", btn.getAttribute("data-tatib-view") === ctx.tatibView);
      });
      root.querySelectorAll("[data-tatib-sec]").forEach(function (sec) {
        sec.classList.toggle("is-hidden", sec.getAttribute("data-tatib-sec") !== ctx.tatibView);
      });
    };
    root.querySelectorAll("[data-tatib-view]").forEach(function (btn) {
      btn.addEventListener("click", function () { switchTatibView(btn.getAttribute("data-tatib-view")); });
    });

    var tGlobalInp = root.querySelector("#tatibGlobalSearch");
    var tGlobalRst = root.querySelector("#btnTatibQuickReset");
    if (tGlobalInp) {
      tGlobalInp.addEventListener("input", function () {
        ctx.tatibGlobalQ = tGlobalInp.value;
        ctx.bkSearchQ = tGlobalInp.value;
        ctx.bkTblSearch = tGlobalInp.value;
        if (tGlobalRst) tGlobalRst.style.display = tGlobalInp.value ? "" : "none";
      });
      tGlobalInp.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") {
          ev.preventDefault();
          ctx.tatibGlobalQ = tGlobalInp.value;
          ctx.bkSearchQ = tGlobalInp.value;
          ctx.bkTblSearch = tGlobalInp.value;
          if (ctx.tatibView === "dashboard") ctx.tatibView = "siswa";
          ctx.render();
        }
      });
    }
    if (tGlobalRst) {
      tGlobalRst.addEventListener("click", function () {
        ctx.tatibGlobalQ = ""; ctx.bkSearchQ = ""; ctx.bkTblSearch = "";
        ctx.render();
      });
    }

    root.querySelectorAll("[data-tatib-jump-code]").forEach(function (b) {
      b.addEventListener("click", function () {
        ctx.bkTblSearch = b.getAttribute("data-tatib-jump-code") || "";
        ctx.bkTblCls = "ALL";
        ctx.tatibView = "riwayat";
        ctx.render();
      });
    });
    root.querySelectorAll("[data-tatib-jump-cls]").forEach(function (b) {
      b.addEventListener("click", function () {
        ctx.bkTblCls = b.getAttribute("data-tatib-jump-cls") || "ALL";
        ctx.bkTblSearch = "";
        ctx.tatibView = "riwayat";
        ctx.render();
      });
    });
    root.querySelectorAll("[data-tatib-pick-input]").forEach(function (b) {
      b.addEventListener("click", function () {
        var sid = b.getAttribute("data-tatib-pick-input");
        var stu = st.students.find(function (x) { return x.id === sid; });
        if (stu) ctx.bkSearchQ = stu.name;
        ctx.tatibView = "input";
        ctx.render();
        var sel = root.querySelector("#bkStu");
        if (sel && sid) sel.value = sid;
      });
    });
    root.querySelectorAll("[data-tatib-pick-und]").forEach(function (b) {
      b.addEventListener("click", function () {
        var sid = b.getAttribute("data-tatib-pick-und");
        var stu = st.students.find(function (x) { return x.id === sid; });
        if (stu) {
          var TDx = global.SimTatibData;
          var wk = TDx && TDx.getHomeroomForClass ? TDx.getHomeroomForClass(stu.className, st.tatibConfig || {}, st.staff) : null;
          ctx.undDraft = Object.assign({}, ctx.undDraft || {}, {
            studentId: stu.id, studentName: stu.name, className: stu.className,
            homeroomName: (wk && wk.name) || "", homeroomNip: (wk && wk.nip) || ""
          });
        }
        ctx.tatibView = "surat";
        ctx.render();
      });
    });
    root.querySelectorAll("[data-tatib-und-name]").forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = String(b.getAttribute("data-tatib-und-name") || "").split("|");
        var nm = parts[0] || "", cl = parts[1] || "";
        var stu = st.students.find(function (x) { return x.name === nm && (!cl || x.className === cl); }) || { id: "", name: nm, className: cl };
        var TDx = global.SimTatibData;
        var wk = TDx && TDx.getHomeroomForClass ? TDx.getHomeroomForClass(stu.className || cl, st.tatibConfig || {}, st.staff) : null;
        ctx.undDraft = Object.assign({}, ctx.undDraft || {}, {
          studentId: stu.id || "", studentName: stu.name || nm, className: stu.className || cl,
          homeroomName: (wk && wk.name) || "", homeroomNip: (wk && wk.nip) || ""
        });
        ctx.tatibView = "surat";
        ctx.render();
      });
    });

    // Undangan Wali Murid live preview & actions
    var undPreviewEl = root.querySelector("#undLivePreview");
    var syncUndPreview = function () {
      var TDx = global.SimTatibData;
      if (!TDx || !TDx.buildUndanganWaliMuridHtml) return;
      var cur = ctx.undDraft || {};
      var valOf = function (id, fb) { var el = root.querySelector("#" + id); return el ? el.value : fb; };
      cur.nomor = valOf("undNomor", cur.nomor);
      cur.hal = valOf("undHal", cur.hal);
      cur.studentName = valOf("undStuName", cur.studentName);
      cur.className = valOf("undClass", cur.className);
      cur.meetDateIso = valOf("undMeetDate", cur.meetDateIso);
      cur.meetTime = valOf("undMeetTime", cur.meetTime);
      cur.meetPlace = valOf("undMeetPlace", cur.meetPlace);
      cur.meetWith = valOf("undMeetWith", cur.meetWith);
      cur.purpose = valOf("undPurpose", cur.purpose);
      cur.homeroomName = valOf("undWaliName", cur.homeroomName);
      cur.signPlace = valOf("undSignPlace", cur.signPlace);
      cur.signDateIso = valOf("undSignDate", cur.signDateIso);
      cur.tembusan = valOf("undTembusan", cur.tembusan);
      ctx.undDraft = cur;
      if (undPreviewEl) undPreviewEl.innerHTML = TDx.buildUndanganWaliMuridHtml(Object.assign({}, cur, { school: st.school }));
    };

    root.querySelectorAll("[data-und-draft]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var dtype = btn.getAttribute("data-und-draft") === "tatib_hp" ? "tatib_hp" : "bk";
        var TDx = global.SimTatibData;
        var pArr = ((st.tatibConfig && st.tatibConfig.picList) || (TDx && TDx.DEFAULT_PENANGGUNG_JAWAB_TATIB) || []);
        var picObj = dtype === "tatib_hp" ? (pArr[0] || { name: "Ratna Hastuti, S.Pd.", nip: "19930424 202012 2 015", role: "Koordinator Tatib" }) : (pArr[2] || pArr[0] || { name: "Rizqi Puspita Dewi, S.Pd.", nip: "19940625 202012 2 014", role: "Guru BK" });
        ctx.undDraft = Object.assign({}, ctx.undDraft || {}, {
          draftType: dtype,
          meetTime: dtype === "tatib_hp" ? "08.00 WIB" : "10.00 WIB",
          meetPlace: dtype === "tatib_hp" ? "Ruang Tatib" : "Ruang Kepala Sekolah",
          meetWith: dtype === "tatib_hp" ? "Koordinator Tatib & Wali Kelas" : "Guru BK & Wali Kelas",
          purpose: dtype === "tatib_hp" ? "Pengembalian HP" : "Koordinasi tentang perkembangan putra/putri",
          picName: picObj.name, picNip: picObj.nip, picRole: picObj.role,
          tembusan: dtype === "tatib_hp" ? "Penanggung Jawab Tatib" : ""
        });
        ctx.tatibView = "surat";
        ctx.render();
      });
    });

    var undStuPick = root.querySelector("#undStuPick");
    if (undStuPick) undStuPick.addEventListener("change", function () {
      var sid = undStuPick.value;
      var stu = st.students.find(function (x) { return x.id === sid; });
      if (!stu) return;
      var TDx = global.SimTatibData;
      var wk = TDx && TDx.getHomeroomForClass ? TDx.getHomeroomForClass(stu.className, st.tatibConfig || {}, st.staff) : null;
      ctx.undDraft = Object.assign({}, ctx.undDraft || {}, {
        studentId: stu.id, studentName: stu.name, className: stu.className,
        homeroomName: (wk && wk.name) || "", homeroomNip: (wk && wk.nip) || ""
      });
      var nEl = root.querySelector("#undStuName"), cEl = root.querySelector("#undClass"), wEl = root.querySelector("#undWaliName");
      if (nEl) nEl.value = stu.name;
      if (cEl) cEl.value = stu.className;
      if (wEl && wk) wEl.value = wk.name;
      syncUndPreview();
    });

    var undPicPick = root.querySelector("#undPicPick");
    if (undPicPick) undPicPick.addEventListener("change", function () {
      var TDx = global.SimTatibData;
      var pArr = ((st.tatibConfig && st.tatibConfig.picList) || (TDx && TDx.DEFAULT_PENANGGUNG_JAWAB_TATIB) || []);
      var pc = pArr[parseInt(undPicPick.value, 10)];
      if (!pc) return;
      ctx.undDraft = Object.assign({}, ctx.undDraft || {}, { picName: pc.name, picNip: pc.nip, picRole: pc.role });
      syncUndPreview();
    });

    ["undNomor", "undHal", "undStuName", "undClass", "undMeetDate", "undMeetTime", "undMeetPlace", "undMeetWith", "undPurpose", "undWaliName", "undSignPlace", "undSignDate", "undTembusan"].forEach(function (id) {
      var el = root.querySelector("#" + id);
      if (!el) return;
      el.addEventListener("input", syncUndPreview);
      el.addEventListener("change", syncUndPreview);
    });

    var btnUndPrint = root.querySelector("#btnUndPrintSave");
    if (btnUndPrint) btnUndPrint.addEventListener("click", function () {
      var TDx = global.SimTatibData;
      if (!TDx || !TDx.buildUndanganWaliMuridHtml) return;
      syncUndPreview();
      var d = Object.assign({}, ctx.undDraft || {});
      var htmlUnd = TDx.buildUndanganWaliMuridHtml(Object.assign({}, d, { school: st.school }));
      S.mutate(function (s) {
        if (!Array.isArray(s.tatibLetters)) s.tatibLetters = [];
        if (!s.tatibConfig) s.tatibConfig = {};
        s.tatibConfig.letterCounter = Math.max(0, Number(s.tatibConfig.letterCounter || 0)) + 1;
        s.tatibLetters.unshift({
          id: S.uid("tlt"), draftType: d.draftType, nomor: d.nomor, hal: d.hal,
          studentName: d.studentName, className: d.className, purpose: d.purpose,
          meetDateIso: d.meetDateIso, meetTime: d.meetTime, meetPlace: d.meetPlace,
          signDateIso: d.signDateIso || S.todayIso(), picName: d.picName, homeroomName: d.homeroomName
        });
      }, "Terbitkan Undangan Wali Murid", (d.nomor || "-") + " • " + (d.studentName || "-") + " (" + (d.className || "-") + ")");
      S.openPrintReport({
        title: "Undangan Wali Murid — " + (d.studentName || "Siswa"),
        docType: "UNDANGAN WALI MURID",
        hideHeader: true,
        hideSignatures: true,
        hideDocTitle: true,
        cityPrefix: d.signPlace || "Gondang",
        defaultDateIso: d.signDateIso || S.todayIso(),
        bodyHtml: htmlUnd
      });
      ui().toast("Surat Tercatat & Siap Cetak", (d.nomor || "") + " ditambahkan ke Arsip Surat Terbit.", "SURAT");
    });

    var btnUndDoc = root.querySelector("#btnUndExportDoc");
    if (btnUndDoc) btnUndDoc.addEventListener("click", function () {
      var TDx = global.SimTatibData;
      if (!TDx || !TDx.buildUndanganWaliMuridHtml) return;
      syncUndPreview();
      var d = Object.assign({}, ctx.undDraft || {});
      var htmlUnd = TDx.buildUndanganWaliMuridHtml(Object.assign({}, d, { school: st.school }));
      S.exportWordDoc("Undangan_Wali_Murid_" + (d.studentName || "Siswa"), "Undangan Wali Murid", htmlUnd);
      ui().toast("Word Diunduh", "Undangan Wali Murid (.doc) berhasil dibuat.", "WORD");
    });

    var btnUndWa = root.querySelector("#btnUndWaOrtu");
    if (btnUndWa) btnUndWa.addEventListener("click", function () {
      syncUndPreview();
      var d = ctx.undDraft || {};
      var stu = st.students.find(function (x) { return x.id === d.studentId || x.name === d.studentName; }) || {};
      var waDigits = (stu.parentPhone && typeof S.formatWaMeDigits === "function") ? S.formatWaMeDigits(stu.parentPhone) : "";
      var msg = "Assalamu'alaikum Wr. Wb.\nYth. Bapak/Ibu Orang Tua/Wali dari *" + (d.studentName || "-") + "* (" + (d.className || "-") + ").\n" +
        "Mengharap kehadiran Bapak/Ibu di *" + (st.school.schoolName || "SMPN 1 Gondang") + "* pada:\n" +
        "• Tanggal: " + (d.meetDateIso || "-") + "\n• Pukul: " + (d.meetTime || "-") + "\n• Tempat: " + (d.meetPlace || "-") +
        "\n• Menemui: " + (d.meetWith || "-") + "\n• Keperluan: " + (d.purpose || "-") +
        "\nNomor Surat: " + (d.nomor || "-") + "\nTerima kasih atas kerja samanya.";
      var url = waDigits ? ("https://wa.me/" + waDigits + "?text=" + encodeURIComponent(msg)) : ("https://wa.me/?text=" + encodeURIComponent(msg));
      if (typeof global.open === "function") global.open(url, "_blank", "noopener,noreferrer");
    });

    root.querySelectorAll("[data-del-tatib-letter]").forEach(function (b) {
      b.addEventListener("click", function () {
        var lid = b.getAttribute("data-del-tatib-letter");
        var rec = (st.tatibLetters || []).find(function (x) { return x.id === lid; });
        var snap = rec ? Object.assign({}, rec) : null;
        ui().confirm("Hapus Arsip Surat TATIB?", "Pastikan Anda yakin ingin menghapus arsip surat \"" + ((rec && rec.nomor) || lid) + "\"?", function () {
          S.mutate(function (s) { s.tatibLetters = (s.tatibLetters || []).filter(function (x) { return x.id !== lid; }); }, "Hapus Arsip Surat TATIB", (rec && rec.nomor) || lid);
          if (snap && typeof ui().toastUndo === "function") {
            ui().toastUndo("Arsip Surat Dihapus", snap.nomor || snap.studentName, function () {
              S.mutate(function (s) { if (!Array.isArray(s.tatibLetters)) s.tatibLetters = []; s.tatibLetters.unshift(snap); }, "Pulihkan Arsip Surat TATIB", snap.nomor || snap.id);
              ctx.render();
            }, 10000);
          }
          ctx.tatibView = "surat";
          ctx.render();
        }, "Ya, Hapus");
      });
    });

    var btnPrintTatib = root.querySelector("#btnPrintTatibReport");
    if (btnPrintTatib) btnPrintTatib.addEventListener("click", function () {
      var TDRef = global.SimTatibData;
      if (!TDRef) return;
      var tm = ctx.tatibChartMode || "semester";
      var trv = tm === "harian" ? (ctx.tatibRefDay || S.todayIso()) : (tm === "bulanan" ? (ctx.tatibRefMonth || S.todayIso().slice(0, 7)) : "");
      var pl = tm === "harian" ? ("Harian — " + trv) : (tm === "bulanan" ? ("Bulanan — " + trv) : ("Semester " + (st.school.semester || "Ganjil") + " TP " + (st.school.academicYear || "2026/2027")));
      var anObj = TDRef.computeAnalytics(st.bkPoints, st.students, tm, trv);
      var byS = {};
      anObj.scoped.forEach(function (p) {
        var k = p.studentName + "|" + p.className;
        if (!byS[k]) byS[k] = { name: p.studentName, cls: p.className, pos: 0, neg: 0 };
        if (p.type === "PRESTASI") byS[k].pos += Number(p.points || 0);
        else byS[k].neg += Number(p.points || 0);
      });
      var thr = Object.keys(byS).map(function (k) { return byS[k]; }).filter(function (x) { return x.neg >= 10; }).sort(function (a, b) { return b.neg - a.neg; });
      S.openPrintReport({
        title: "Laporan Akhir TATIB & Disiplin Positif (" + pl + ")",
        docType: "LAPORAN TATIB",
        hideSignatures: true,
        hideDocTitle: true,
        qrPayload: "SIMSEKOLAH|TATIB:" + tm + "|TA:" + (st.school.academicYear || "2026/2027") + "|KASUS:" + anObj.totalCases,
        bodyHtml: TDRef.buildLaporanAkhirTatibHtml({ school: st.school, tatibConfig: st.tatibConfig || {}, analytics: anObj, periodLabel: pl, thresholds: thr, dateIso: S.todayIso() })
      });
    });

    // Terpadu: Surat Pernyataan Siswa live editor + Tempat/Tanggal editable
    function readSpDraftFromDom() {
      var prev = ctx.spDraft || {};
      var val = function (sel, fb) { var el = root.querySelector(sel); return el ? el.value : (fb || ""); };
      var d = {
        blankMode: false,
        studentName: val("#spName", prev.studentName),
        className: val("#spClass", prev.className),
        address: val("#spAddress", prev.address),
        statementText: val("#spStatement", prev.statementText),
        code: String(val("#spCode", prev.code) || "").trim().toUpperCase(),
        incidentDateIso: val("#spIncidentDate", prev.incidentDateIso),
        konsekuensiText: val("#spConsequence", prev.konsekuensiText),
        signPlace: String(val("#spSignPlace", prev.signPlace || st.school.schoolCity || "Mojokerto")).trim(),
        signDateIso: val("#spSignDate", prev.signDateIso),
        parentName: val("#spParentName", prev.parentName),
        homeroomName: val("#spWaliName", prev.homeroomName),
        coordinatorName: val("#spCoordName", prev.coordinatorName),
        coordinatorNip: val("#spCoordNip", prev.coordinatorNip)
      };
      ctx.spDraft = d;
      return d;
    }
    function refreshSpLivePreview(overrideDraft) {
      var TDRef = global.SimTatibData;
      var box = root.querySelector("#spLivePreview");
      if (!TDRef || !box) return;
      var d = overrideDraft || readSpDraftFromDom();
      box.innerHTML = TDRef.buildSuratPernyataanHtml(Object.assign({}, d, { school: st.school, tatibConfig: st.tatibConfig || {} }));
    }
    function fillSpFormFromDraft(d) {
      var setV = function (sel, v) { var el = root.querySelector(sel); if (el) el.value = v || ""; };
      setV("#spName", d.studentName);
      setV("#spClass", d.className);
      setV("#spAddress", d.address);
      setV("#spStatement", d.statementText);
      setV("#spCode", d.code);
      setV("#spIncidentDate", d.incidentDateIso);
      setV("#spConsequence", d.konsekuensiText);
      setV("#spSignPlace", d.signPlace);
      setV("#spSignDate", d.signDateIso);
      setV("#spParentName", d.parentName);
      setV("#spWaliName", d.homeroomName);
      setV("#spCoordName", d.coordinatorName);
      setV("#spCoordNip", d.coordinatorNip);
      ctx.spDraft = d;
      refreshSpLivePreview(d);
    }
    ["#spName", "#spClass", "#spAddress", "#spStatement", "#spCode", "#spIncidentDate", "#spConsequence", "#spSignPlace", "#spSignDate", "#spParentName", "#spWaliName", "#spCoordName", "#spCoordNip"].forEach(function (sel) {
      var el = root.querySelector(sel);
      if (!el) return;
      el.addEventListener("input", function () { refreshSpLivePreview(); });
      el.addEventListener("change", function () { refreshSpLivePreview(); });
    });
    var btnSpFillSelected = root.querySelector("#btnSpFillSelected");
    if (btnSpFillSelected) btnSpFillSelected.addEventListener("click", function () {
      var stuSel = root.querySelector("#bkStu");
      var stuId = stuSel ? stuSel.value : "";
      var stuObj = st.students.find(function (x) { return x.id === stuId; }) || st.students[0] || {};
      var recs = st.bkPoints.filter(function (p) { return p.studentName === stuObj.name && p.type !== "PRESTASI"; });
      var totNeg = recs.reduce(function (s, r) { return s + Number(r.points || 0); }, 0);
      var lastRec = recs[0] || {};
      var bkCodeV = root.querySelector("#bkCode") ? root.querySelector("#bkCode").value.trim() : "";
      var bkDescV = root.querySelector("#bkDesc") ? root.querySelector("#bkDesc").value.trim() : "";
      var bkDateV = root.querySelector("#bkDate") ? root.querySelector("#bkDate").value : "";
      var TDRef = global.SimTatibData;
      var kInfo = TDRef ? TDRef.getKonsekuensiForPoints(totNeg || 10) : { label: "" };
      var curPlace = (root.querySelector("#spSignPlace") && root.querySelector("#spSignPlace").value.trim()) || st.school.schoolCity || "Mojokerto";
      var curSignDate = (root.querySelector("#spSignDate") && root.querySelector("#spSignDate").value) || S.todayIso();
      fillSpFormFromDraft({
        blankMode: false,
        studentName: stuObj.name || "",
        className: stuObj.className || "",
        address: stuObj.address || "",
        statementText: bkDescV || lastRec.desc || "",
        code: (bkCodeV || lastRec.code || "").toUpperCase(),
        incidentDateIso: bkDateV || lastRec.date || S.todayIso(),
        konsekuensiText: kInfo.label && kInfo.label !== "Baik / Aman" ? kInfo.label : "",
        signPlace: curPlace,
        signDateIso: curSignDate,
        parentName: stuObj.parentName || "",
        homeroomName: "",
        coordinatorName: (st.tatibConfig && st.tatibConfig.coordinatorName) || st.school.teacherName || "",
        coordinatorNip: (st.tatibConfig && st.tatibConfig.coordinatorNip) || st.school.teacherNip || ""
      });
      ui().toast("Surat Pernyataan Diisi", stuObj.name || "Siswa terpilih", "SIAP CETAK");
    });
    var btnSpBlank = root.querySelector("#btnSpBlank");
    if (btnSpBlank) btnSpBlank.addEventListener("click", function () {
      var curPlace = (root.querySelector("#spSignPlace") && root.querySelector("#spSignPlace").value.trim()) || st.school.schoolCity || "Mojokerto";
      fillSpFormFromDraft({
        blankMode: true,
        studentName: "", className: "", address: "", statementText: "", code: "",
        incidentDateIso: "", konsekuensiText: "", signPlace: curPlace, signDateIso: "",
        parentName: "", homeroomName: "", coordinatorName: "", coordinatorNip: ""
      });
    });
    var btnSpPrintPdf = root.querySelector("#btnSpPrintPdf");
    if (btnSpPrintPdf) btnSpPrintPdf.addEventListener("click", function () {
      var TDRef = global.SimTatibData;
      if (!TDRef) return;
      var d = (ctx.spDraft && ctx.spDraft.blankMode) ? Object.assign({}, ctx.spDraft, { signPlace: (root.querySelector("#spSignPlace") && root.querySelector("#spSignPlace").value.trim()) || st.school.schoolCity || "Mojokerto" }) : readSpDraftFromDom();
      var titleTxt = d.studentName ? ("Surat Pernyataan Siswa — " + d.studentName) : "Surat Pernyataan Siswa (Blanko)";
      S.openPrintReport({
        title: titleTxt,
        docType: "SURAT PERNYATAAN TATIB",
        hideSignatures: true,
        hideDocTitle: true,
        cityPrefix: d.signPlace || st.school.schoolCity || "Mojokerto",
        defaultDateIso: d.signDateIso || S.todayIso(),
        qrPayload: "SIMSEKOLAH|PERNYATAAN:" + (d.studentName || "BLANKO") + "|KODE:" + (d.code || "-"),
        bodyHtml: TDRef.buildSuratPernyataanHtml(Object.assign({}, d, { school: st.school, tatibConfig: st.tatibConfig || {} }))
      });
    });
    var btnSpExportDoc = root.querySelector("#btnSpExportDoc");
    if (btnSpExportDoc) btnSpExportDoc.addEventListener("click", function () {
      var TDRef = global.SimTatibData;
      if (!TDRef) return;
      var d = (ctx.spDraft && ctx.spDraft.blankMode) ? Object.assign({}, ctx.spDraft, { signPlace: (root.querySelector("#spSignPlace") && root.querySelector("#spSignPlace").value.trim()) || st.school.schoolCity || "Mojokerto" }) : readSpDraftFromDom();
      var titleTxt = d.studentName ? ("Surat Pernyataan Siswa — " + d.studentName) : "Surat Pernyataan Siswa (Blanko)";
      S.exportWordDoc(titleTxt + ".doc", titleTxt, TDRef.buildSuratPernyataanHtml(Object.assign({}, d, { school: st.school, tatibConfig: st.tatibConfig || {} })), { hideSignatures: true, hideDocTitle: true });
    });

    var btnCsvTatib = root.querySelector("#btnExportTatibCsv");
    if (btnCsvTatib) btnCsvTatib.addEventListener("click", function () {
      S.exportCsv("rekap_tatib_" + S.todayIso() + ".csv", ["Tanggal", "Siswa", "Kelas", "Kode", "Jenis", "Poin", "Kategori", "Keterangan"], st.bkPoints.map(function (p) {
        return [p.date || "", p.studentName || "", p.className || "", p.code || "", p.type || "", p.points || 0, p.category || "", p.desc || ""];
      }));
    });

    root.querySelectorAll("[data-print-pernyataan]").forEach(function (b) {
      b.addEventListener("click", function () {
        var TDRef = global.SimTatibData;
        if (!TDRef) return;
        var parts = b.getAttribute("data-print-pernyataan").split("|");
        var nm = parts[0], cl = parts[1] || "";
        var stuObj = st.students.find(function (x) { return x.name === nm && (!cl || x.className === cl); }) || { name: nm, className: cl };
        var recs = st.bkPoints.filter(function (p) { return p.studentName === nm && p.type !== "PRESTASI"; });
        var totNeg = recs.reduce(function (s, r) { return s + Number(r.points || 0); }, 0);
        var lastRec = recs[0] || { studentName: nm, className: cl, code: "", desc: "", date: S.todayIso() };
        var curPlace = (root.querySelector("#spSignPlace") && root.querySelector("#spSignPlace").value.trim()) || st.school.schoolCity || "Mojokerto";
        var curSignDate = (root.querySelector("#spSignDate") && root.querySelector("#spSignDate").value) || S.todayIso();
        S.openPrintReport({
          title: "Surat Pernyataan Disiplin Positif — " + nm,
          docType: "SURAT PERNYATAAN TATIB",
          hideSignatures: true,
          hideDocTitle: true,
          cityPrefix: curPlace,
          defaultDateIso: curSignDate,
          qrPayload: "SIMSEKOLAH|PERNYATAAN:" + nm + "|KODE:" + (lastRec.code || "-") + "|POIN:-" + totNeg,
          bodyHtml: TDRef.buildSuratPernyataanHtml({ student: stuObj, record: lastRec, school: st.school, tatibConfig: st.tatibConfig || {}, totalNeg: totNeg, incidentDateIso: lastRec.date || S.todayIso(), signPlace: curPlace, signDateIso: curSignDate })
        });
      });
    });

    root.querySelectorAll("[data-print-pernyataan-rec]").forEach(function (b) {
      b.addEventListener("click", function () {
        var TDRef = global.SimTatibData;
        if (!TDRef) return;
        var rec = st.bkPoints.find(function (x) { return x.id === b.getAttribute("data-print-pernyataan-rec"); });
        if (!rec) return;
        var stuObj = st.students.find(function (x) { return x.id === rec.studentId || x.name === rec.studentName; }) || { name: rec.studentName, className: rec.className };
        var totNeg = st.bkPoints.filter(function (p) { return p.studentName === rec.studentName && p.type !== "PRESTASI"; }).reduce(function (s, r) { return s + Number(r.points || 0); }, 0);
        var curPlace = (root.querySelector("#spSignPlace") && root.querySelector("#spSignPlace").value.trim()) || st.school.schoolCity || "Mojokerto";
        var curSignDate = (root.querySelector("#spSignDate") && root.querySelector("#spSignDate").value) || S.todayIso();
        S.openPrintReport({
          title: "Surat Pernyataan Disiplin Positif — " + rec.studentName,
          docType: "SURAT PERNYATAAN TATIB",
          hideSignatures: true,
          hideDocTitle: true,
          cityPrefix: curPlace,
          defaultDateIso: curSignDate,
          qrPayload: "SIMSEKOLAH|PERNYATAAN:" + rec.studentName + "|KODE:" + (rec.code || "-") + "|POIN:-" + totNeg,
          bodyHtml: TDRef.buildSuratPernyataanHtml({ student: stuObj, record: rec, school: st.school, tatibConfig: st.tatibConfig || {}, totalNeg: totNeg, incidentDateIso: rec.date || S.todayIso(), signPlace: curPlace, signDateIso: curSignDate })
        });
      });
    });

    root.querySelectorAll("[data-wa-tatib]").forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.getAttribute("data-wa-tatib").split("|");
        var wa = parts[0], nm = parts[1], neg = parts[2], lbl = parts[3];
        var msg = "Assalamu'alaikum Wr. Wb.\nYth. Orang Tua/Wali dari *" + nm + "*.\nKami dari Tim TATIB " + (st.school.schoolName || "Sekolah") + " menginformasikan akumulasi poin disiplin positif saat ini: *-" + neg + " poin* (" + lbl + ").\nMohon sinergi pembinaan di rumah. Terima kasih.";
        if (typeof global.open === "function") global.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(msg), "_blank", "noopener,noreferrer");
      });
    });

    var bkForm = root.querySelector("#bkForm");
    if (bkForm) bkForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canHabits) return;
      var typ = root.querySelector("#bkType").value;
      var pts = Math.max(1, Number(root.querySelector("#bkPts").value) || 5);
      var code = (root.querySelector("#bkCode").value || "").trim().toUpperCase();
      var cat = (root.querySelector("#bkCat").value || "").trim() || "Kategori B (Kedisiplinan)";
      var desc = (root.querySelector("#bkDesc").value || "").trim();
      var dt = (root.querySelector("#bkDate") && root.querySelector("#bkDate").value) || S.todayIso();
      if (ctx.bkBulkMode && !ctx.editBkId) {
        var chks = Array.prototype.slice.call(root.querySelectorAll(".bk-bulk-chk:checked"));
        if (!chks.length) { ui().toast("Pilih Siswa", "Centang minimal 1 siswa untuk mode massal.", "INFO"); return; }
        S.mutate(function (s) {
          chks.forEach(function (chk) {
            var stu = s.students.find(function (x) { return x.id === chk.value; });
            if (!stu) return;
            s.bkPoints.unshift({ id: S.uid("bk"), studentId: stu.id, studentName: stu.name, className: stu.className, type: typ, code: code, points: pts, category: cat, desc: desc, date: dt });
          });
        }, "Input Massal TATIB", chks.length + " siswa");
        ui().toast("Input Massal Tersimpan", chks.length + " siswa dicatat (" + (typ === "PRESTASI" ? "+" : "-") + pts + " poin).", "TERSIMPAN");
        return;
      }
      var stu = st.students.find(function (x) { return x.id === root.querySelector("#bkStu").value; });
      if (!stu) return;
      var eId = ctx.editBkId;
      ctx.editBkId = null;
      S.mutate(function (s) {
        var rec = {
          id: eId || S.uid("bk"), studentId: stu.id, studentName: stu.name, className: stu.className,
          type: typ, code: code, points: pts, category: cat, desc: desc, date: dt
        };
        if (eId) s.bkPoints = s.bkPoints.map(function (x) { return x.id === eId ? rec : x; });
        else s.bkPoints.unshift(rec);
      }, eId ? "Edit E-Poin TATIB" : "Catat E-Poin TATIB", stu.name);
      ui().toast("Poin TATIB Disimpan", stu.name + " (" + (code ? code + " • " : "") + (typ === "PRESTASI" ? "+" : "-") + pts + ")", "TERSIMPAN");
    });

    root.querySelectorAll("[data-edit-bk]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canHabits) return;
        var id = b.getAttribute("data-edit-bk");
        var p = st.bkPoints.find(function (x) { return x.id === id; });
        var u = ui();
        if (p && typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit E-Poin TATIB — " + p.studentName,
            fields: [
              { id: "type", label: "Jenis Poin", type: "select", value: p.type, options: [["PELANGGARAN", "Pelanggaran (-)"], ["PRESTASI", "Prestasi (+)"]] },
              { id: "code", label: "Kode (A1-B12)", value: p.code || "" },
              { id: "points", label: "Jumlah Poin", type: "number", min: 1, max: 100, value: p.points },
              { id: "date", label: "Tanggal Kejadian", type: "date", value: p.date || S.todayIso() },
              { id: "category", label: "Kategori", value: p.category, full: true },
              { id: "desc", label: "Keterangan", value: p.desc, required: true, full: true }
            ],
            onSave: function (vals, setErr) {
              if (!vals.desc) { setErr("Keterangan poin TATIB wajib diisi."); return false; }
              S.mutate(function (s) {
                var target = s.bkPoints.find(function (x) { return x.id === id; });
                if (!target) return;
                target.type = vals.type === "PELANGGARAN" ? "PELANGGARAN" : "PRESTASI";
                target.code = String(vals.code || "").trim().toUpperCase();
                target.points = Math.max(1, Number(vals.points) || 5);
                target.date = vals.date || target.date;
                target.category = vals.category || "Kategori B (Kedisiplinan)";
                target.desc = vals.desc;
              }, "Edit E-Poin TATIB", p.studentName);
              u.toast("Poin TATIB Diperbarui", p.studentName + " (" + (vals.type === "PELANGGARAN" ? "-" : "+") + vals.points + ")", "TERSIMPAN");
            }
          });
        } else {
          ctx.editBkId = id;
          ctx.render();
        }
      });
    });

    root.querySelectorAll("[data-del-bk]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canHabits) return;
        var id = b.getAttribute("data-del-bk");
        var p = st.bkPoints.find(function (x) { return x.id === id; });
        var backupRec = p ? Object.assign({}, p) : null;
        ui().confirm("Hapus Catatan E-Poin TATIB", "Pastikan Anda yakin ingin menghapus catatan poin TATIB milik \"" + (p ? p.studentName : id) + "\"?", function () {
          S.mutate(function (s) { s.bkPoints = s.bkPoints.filter(function (x) { return x.id !== id; }); if (ctx.editBkId === id) ctx.editBkId = null; }, "Hapus Poin TATIB", id);
          if (backupRec && typeof ui().toastUndo === "function") {
            ui().toastUndo("Poin TATIB Dihapus", backupRec.studentName + " (" + (backupRec.code || backupRec.points) + ")", function () {
              S.mutate(function (s) { s.bkPoints.unshift(backupRec); }, "Urungkan Hapus Poin TATIB", backupRec.id);
              ui().toast("Poin TATIB Dipulihkan", backupRec.studentName, "UNDO");
              ctx.render();
            }, 10000);
          } else {
            ui().toast("Poin TATIB Dihapus", p ? p.studentName : id, "HAPUS");
          }
        }, "Ya, Hapus");
      });
    });

    root.querySelectorAll("[data-print-sp]").forEach(function (b) {
      b.addEventListener("click", function () {
        var nm = b.getAttribute("data-print-sp");
        var stuObj = st.students.find(function (x) { return x.name === nm; }) || {};
        var lCfg = st.letterSettings || {};
        var srMod = global.SimSuratResmi;
        var noSurat = srMod
          ? srMod.buildLetterNumber({ seq: st.outgoingMailSeq || 1, classCode: "400.3.10", schoolMailCode: lCfg.schoolMailCode || (st.school.npsn || "SEKOLAH"), dateIso: S.todayIso(), pattern: lCfg.numberPattern })
          : (String(st.outgoingMailSeq || 1).padStart(3, "0") + "/400.3.10/" + (st.school.npsn || "SIM") + "/" + new Date().getFullYear());
        var bodySp = srMod
          ? srMod.getTemplateById("panggilan_ortu").buildHtml({
              mailNumber: noSurat, sifat: "Penting", lampiran: "-",
              subject: "Undangan Konsultasi / Pembinaan Peserta Didik",
              dateIso: S.todayIso(), cityPrefix: st.school.schoolCity || "",
              recipient: "Bapak/Ibu Orang Tua / Wali dari " + nm, recipientPlace: "Tempat",
              targetName: nm, targetClass: stuObj.className || "-",
              hariTanggal: S.todayIso(), waktu: "09.00 WIB",
              tempat: "Ruang Bimbingan Konseling (BK) " + (st.school.schoolName || "Sekolah"),
              menghadap: "Wali Kelas & Guru BK",
              keperluan: "Konsultasi pembinaan kedisiplinan, kehadiran, dan perkembangan belajar peserta didik sesuai catatan layanan BK.",
              penutup: "Kehadiran Bapak/Ibu tepat waktu sangat kami harapkan demi kebaikan bersama ananda."
            }, { school: st.school, settings: lCfg })
          : ('<p><strong>Nomor: ' + S.esc(noSurat) + '</strong></p><p>Dengan hormat, kami mengundang Orang Tua/Wali dari ananda <strong>' + S.esc(nm) + '</strong> untuk hadir berkonsultasi bersama Wali Kelas &amp; Guru BK terkait pembinaan kedisiplinan dan perkembangan belajar peserta didik.</p>');
        S.openPrintReport({
          title: "Surat Panggilan Orang Tua / Wali Peserta Didik",
          docType: "NASKAH DINAS BK",
          signerRole: "Wali Kelas / Guru BK",
          qrPayload: "SIMSEKOLAH|BK:" + nm + "|NO:" + noSurat + "|TGL:" + S.todayIso(),
          bodyHtml: bodySp
        });
      });
    });
    root.querySelectorAll("[data-open-sp-editor]").forEach(function (b) {
      b.addEventListener("click", function () {
        var nm = b.getAttribute("data-open-sp-editor");
        var stuObj = st.students.find(function (x) { return x.name === nm; }) || {};
        if (typeof global.SimOpenWorkspace === "function") {
          ctx.suratPrefill = {
            subTab: "buat", tplId: "panggilan_ortu",
            targetName: nm, targetClass: stuObj.className || "-",
            recipient: "Bapak/Ibu Orang Tua / Wali dari " + nm
          };
          global.SimOpenWorkspace("tu_ops", "surat", true);
        }
      });
    });

    var btnCancelJrn = root.querySelector("#btnCancelEditJrn");
    if (btnCancelJrn) btnCancelJrn.addEventListener("click", function () { ctx.editJrnId = null; ctx.render(); });

    function updateJrnDateWarning() {
      var dInp = root.querySelector("#jDate");
      var wEl = root.querySelector("#jDateHolWarn");
      if (!dInp || !wEl) return;
      var val = dInp.value;
      if (!val) { wEl.textContent = ""; return; }
      var dObj = new Date(val + "T00:00:00");
      var isSun = !isNaN(dObj.getTime()) && dObj.getDay() === 0;
      var agendas = typeof S.safeParse === "function" ? S.safeParse(S.AGENDA_KEY, []) : [];
      var hol = Array.isArray(agendas) ? agendas.find(function (a) { return a && a.date === val && /libur|cuti|tanggal merah/i.test((a.title || "") + " " + (a.category || "")); }) : null;
      if (hol) wEl.textContent = "⚠ " + hol.title + " — tanggal libur di Kalender.";
      else if (isSun) wEl.textContent = "⚠ Tanggal ini hari Minggu.";
      else wEl.textContent = "";
    }
    updateJrnDateWarning();

    function refreshJrnAttCounter() {
      var cEl = root.querySelector("#jAttCounter");
      if (!cEl) return;
      var cnt = { H: 0, S: 0, I: 0, A: 0 };
      root.querySelectorAll("[data-jatt-row]").forEach(function (tr) {
        var onBtn = tr.querySelector("[data-jatt-code][data-jatt-on='1']");
        var code = onBtn ? onBtn.getAttribute("data-jatt-code") : "H";
        if (cnt[code] !== undefined) cnt[code] += 1;
      });
      cEl.textContent = "H " + cnt.H + " • S " + cnt.S + " • I " + cnt.I + " • A " + cnt.A;
    }

    function markJrnAttButton(btnEl) {
      if (!btnEl) return;
      var row = btnEl.closest("[data-jatt-row]");
      if (!row) return;
      var colors = { H: "#16a34a", S: "#2563eb", I: "#d97706", A: "#dc2626" };
      row.querySelectorAll("[data-jatt-code]").forEach(function (b) {
        var isTarget = b === btnEl;
        var code = b.getAttribute("data-jatt-code");
        b.setAttribute("data-jatt-on", isTarget ? "1" : "0");
        b.style.background = isTarget ? (colors[code] || "var(--accent)") : "transparent";
        b.style.color = isTarget ? "#fff" : "var(--text)";
        b.style.borderColor = isTarget ? (colors[code] || "var(--accent)") : "var(--border)";
      });
    }

    function bindJrnAttRows() {
      root.querySelectorAll("[data-jatt-row]").forEach(function (tr) {
        var btns = tr.querySelectorAll("[data-jatt-code]");
        var active = null;
        btns.forEach(function (b) {
          if (b.style.color === "rgb(255, 255, 255)" || b.style.color === "#fff") active = b;
          b.addEventListener("click", function () {
            markJrnAttButton(b);
            refreshJrnAttCounter();
          });
        });
        if (active) active.setAttribute("data-jatt-on", "1");
      });
      refreshJrnAttCounter();
    }
    bindJrnAttRows();

    var jDateEl = root.querySelector("#jDate");
    if (jDateEl) jDateEl.addEventListener("change", updateJrnDateWarning);

    var jClsEl = root.querySelector("#jCls");
    if (jClsEl) jClsEl.addEventListener("change", function () {
      var box = root.querySelector("#jAttBox");
      if (!box || typeof S.buildJournalAttendanceSeed !== "function") return;
      var newCls = jClsEl.value.trim();
      var newDate = (root.querySelector("#jDate") && root.querySelector("#jDate").value) || S.todayIso();
      var seed = S.buildJournalAttendanceSeed(newCls, newDate, null);
      if (!seed.length) {
        box.innerHTML = '<div style="padding:10px;color:var(--text-muted);font-size:0.8rem;">Belum ada siswa terdaftar di kelas ' + S.esc(newCls || "-") + '.</div>';
      } else {
        box.innerHTML = '<div class="table-wrap" style="max-height:260px;overflow:auto;"><table class="data-table"><thead><tr><th style="width:32px;">No</th><th>Siswa</th><th style="width:165px;">Status (H/S/I/A)</th><th>Keterangan</th></tr></thead><tbody>' +
          seed.map(function (a, i) {
            var btns = ["H", "S", "I", "A"].map(function (code) {
              var on = a.status === code;
              var bg = on ? (code === "H" ? "#16a34a" : code === "S" ? "#2563eb" : code === "I" ? "#d97706" : "#dc2626") : "transparent";
              var col = on ? "#fff" : "var(--text)";
              return '<button type="button" class="btn-outline btn-sm" data-jatt-code="' + code + '" data-jatt-on="' + (on ? "1" : "0") + '" data-jatt-sid="' + S.esc(a.studentId || a.nis || a.name) + '" style="min-width:30px;padding:3px 7px;background:' + bg + ';color:' + col + ';border-color:' + (on ? bg : 'var(--border)') + ';">' + code + '</button>';
            }).join(" ");
            return '<tr data-jatt-row="' + S.esc(a.studentId || a.nis || a.name) + '" data-jatt-id="' + S.esc(a.studentId || "") + '" data-jatt-nis="' + S.esc(a.nis || "") + '" data-jatt-name="' + S.esc(a.name || "") + '">' +
              '<td>' + (i + 1) + '</td><td><strong>' + S.esc(a.name) + '</strong></td><td style="white-space:nowrap;">' + btns + '</td>' +
              '<td><input class="input" data-jatt-note="1" style="padding:4px 8px;font-size:0.78rem;" value="' + S.esc(a.note || "") + '" placeholder="Catatan..." /></td></tr>';
          }).join("") + '</tbody></table></div>';
      }
      bindJrnAttRows();
    });

    var btnJAllHadir = root.querySelector("#btnJrnAllHadir");
    if (btnJAllHadir) btnJAllHadir.addEventListener("click", function () {
      root.querySelectorAll("[data-jatt-code='H']").forEach(function (b) { markJrnAttButton(b); });
      refreshJrnAttCounter();
    });

    var btnPickTp = root.querySelector("#btnPickJrnTp");
    var tpBox = root.querySelector("#jrnTpPickerBox");
    if (btnPickTp && tpBox) {
      btnPickTp.addEventListener("click", function () {
        if (tpBox.style.display === "block") { tpBox.style.display = "none"; return; }
        var subjQ = String((root.querySelector("#jSubj") && root.querySelector("#jSubj").value) || "").trim().toLowerCase();
        var items = [];
        (st.documents || []).forEach(function (d) {
          if (!d) return;
          var label = [d.subject, d.className || d.phase].filter(Boolean).join(" • ");
          var tpTxt = d.tp || d.topic || d.title || "";
          if (tpTxt) items.push({ source: "RPP+", subject: d.subject || "", label: label || "RPP+", text: tpTxt });
        });
        if (global.BinDeepLearningModule && typeof global.BinDeepLearningModule.queryDocuments === "function") {
          try {
            var qRes = global.BinDeepLearningModule.queryDocuments({ scope: "simpro_default", page: 1, limit: 200 });
            ((qRes && qRes.rows) || []).forEach(function (m) {
              var tpTxt = (m.judul || m.title || m.materiPokok || "").trim();
              if (tpTxt) items.push({ source: m.jenisDokumen || "Modul DL", subject: m.mapel || m.subject || "", label: [m.mapel || "", m.kelas || ""].filter(Boolean).join(" • "), text: tpTxt });
            });
          } catch (errQ) {}
        }
        var matched = subjQ ? items.filter(function (x) { return String(x.subject || "").toLowerCase().indexOf(subjQ) >= 0 || x.text.toLowerCase().indexOf(subjQ) >= 0; }) : items;
        var listUse = matched.length ? matched : items;
        if (!listUse.length) {
          tpBox.innerHTML = '<div style="font-size:0.78rem;color:var(--text-muted);">Belum ada dokumen perangkat/TP tersimpan. Tambahkan di menu RPP+ &amp; Perangkat.</div>';
        } else {
          tpBox.innerHTML = '<div style="font-size:0.74rem;font-weight:700;margin-bottom:6px;">Klik TP / Materi untuk mengisi otomatis (' + listUse.length + ' tersedia' + (subjQ && matched.length ? ' • cocok mapel' : '') + '):</div>' +
            listUse.slice(0, 30).map(function (it, idx) {
              return '<button type="button" class="btn-outline btn-sm" data-jrn-tp-idx="' + idx + '" style="display:block;width:100%;text-align:left;margin-bottom:4px;white-space:normal;">' +
                '<span class="badge" style="font-size:0.65rem;margin-right:4px;">' + S.esc(it.source) + '</span> ' +
                '<strong>' + S.esc(it.label) + '</strong> — ' + S.esc(it.text.slice(0, 120)) + '</button>';
            }).join("");
          tpBox.querySelectorAll("[data-jrn-tp-idx]").forEach(function (btn) {
            btn.addEventListener("click", function () {
              var chosen = listUse[Number(btn.getAttribute("data-jrn-tp-idx"))];
              var topicEl = root.querySelector("#jTopic");
              if (chosen && topicEl) topicEl.value = chosen.text;
              tpBox.style.display = "none";
            });
          });
        }
        tpBox.style.display = "block";
      });
    }

    var jPhotoFile = root.querySelector("#jPhotoFile");
    if (jPhotoFile) jPhotoFile.addEventListener("change", function (e) {
      var f = e.target && e.target.files && e.target.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var maxW = 720;
          var scale = img.width > maxW ? (maxW / img.width) : 1;
          var cvs = document.createElement("canvas");
          cvs.width = Math.max(1, Math.round(img.width * scale));
          cvs.height = Math.max(1, Math.round(img.height * scale));
          var c2d = cvs.getContext("2d");
          if (c2d) c2d.drawImage(img, 0, 0, cvs.width, cvs.height);
          var dataUrl = cvs.toDataURL("image/jpeg", 0.65);
          var urlInp = root.querySelector("#jPhotoUrl");
          if (urlInp) urlInp.value = dataUrl;
          if (global.UnifiedBridge && typeof global.UnifiedBridge.uploadJournalPhotoToDrive === "function") {
            global.UnifiedBridge.uploadJournalPhotoToDrive(dataUrl, "jurnal_" + S.todayIso() + ".jpg").then(function (up) {
              if (up && up.ok && up.url) {
                if (urlInp) urlInp.value = up.url;
                ui().toast("Foto Tersimpan di Google Drive", "Tautan Drive dipakai agar ringan & tampil lintas HP.", "DRIVE");
              } else {
                ui().toast("Foto Jurnal Siap (Lokal)", "Foto terkompresi ringan siap disimpan di jurnal.", "FOTO");
              }
            });
          } else {
            ui().toast("Foto Jurnal Siap", "Foto kegiatan berhasil dikompresi ringan & siap disimpan.", "FOTO");
          }
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(f);
      e.target.value = "";
    });

    var jForm = root.querySelector("#jurnalForm");
    if (jForm) jForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canHabits) return;
      var eId = ctx.editJrnId;
      ctx.editJrnId = null;
      var attRows = [];
      root.querySelectorAll("[data-jatt-row]").forEach(function (tr) {
        var onBtn = tr.querySelector("[data-jatt-code][data-jatt-on='1']");
        var noteInp = tr.querySelector("[data-jatt-note]");
        attRows.push({
          studentId: tr.getAttribute("data-jatt-id") || "",
          nis: tr.getAttribute("data-jatt-nis") || "",
          name: tr.getAttribute("data-jatt-name") || "",
          status: onBtn ? onBtn.getAttribute("data-jatt-code") : "H",
          note: noteInp ? noteInp.value.trim() : ""
        });
      });
      var payload = {
        id: eId || undefined,
        date: root.querySelector("#jDate").value,
        lessonHour: (root.querySelector("#jHour") && root.querySelector("#jHour").value.trim()) || "1-2",
        className: root.querySelector("#jCls").value.trim(),
        subject: root.querySelector("#jSubj").value.trim(),
        topic: root.querySelector("#jTopic").value.trim(),
        reflection: (root.querySelector("#jRef") && root.querySelector("#jRef").value.trim()) || "",
        incidentNote: (root.querySelector("#jInc") && root.querySelector("#jInc").value.trim()) || "",
        photoUrl: (root.querySelector("#jPhotoUrl") && root.querySelector("#jPhotoUrl").value.trim()) || ""
      };
      if (typeof S.saveJournalWithAttendance === "function") {
        var saved = S.saveJournalWithAttendance(payload, attRows, { syncAttendance: true });
        if (!saved.ok) { ui().toast("Jurnal Belum Lengkap", saved.error, "VALIDASI"); return; }
        ui().toast(saved.isEdit ? "Jurnal & Presensi Diperbarui" : "Jurnal & Presensi Tersimpan", saved.journal.className + " Jam " + saved.journal.lessonHour + " • " + saved.journal.topic, "TERSIMPAN");
        if (global.UnifiedBridge && typeof global.UnifiedBridge.pushJournalToGas === "function") {
          global.UnifiedBridge.pushJournalToGas(saved.journal, attRows).catch(function () {});
        }
        if (typeof global.SimClearWsFormDirty === "function") {
          global.SimClearWsFormDirty({ afterSave: true, clearDraftId: "jurnalForm", render: false });
        }
      }
      ctx.render();
    });

    ["#jrnFilterMonth", "#jrnFilterClass", "#jrnFilterSubj", "#jrnFilterTeacher"].forEach(function (sel) {
      var el = root.querySelector(sel);
      if (!el) return;
      el.addEventListener("change", function () {
        if (sel === "#jrnFilterMonth") ctx.jrnFilterMonth = el.value;
        if (sel === "#jrnFilterClass") ctx.jrnFilterClass = el.value;
        if (sel === "#jrnFilterSubj") ctx.jrnFilterSubj = el.value;
        if (sel === "#jrnFilterTeacher") ctx.jrnFilterTeacher = el.value;
        ctx.render();
      });
    });

    var btnSyncJrnGas = root.querySelector("#btnSyncJrnGas");
    if (btnSyncJrnGas && global.UnifiedBridge && typeof global.UnifiedBridge.pullJournalsFromGas === "function") {
      btnSyncJrnGas.addEventListener("click", function () {
        global.UnifiedBridge.pullJournalsFromGas({ month: ctx.jrnFilterMonth || "" }).then(function (r) {
          if (r && r.ok) ui().toast("Sinkron Jurnal Selesai", r.merged + " jurnal dari 26. SmartEdu One disinkronkan.", "CLOUD");
          else ui().toast("Info Sinkron Jurnal", (r && r.error) || "Tidak ada jurnal baru di server.", "INFO");
          ctx.render();
        });
      });
    }

    root.querySelectorAll("[data-edit-jrn]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canHabits) return;
        ctx.editJrnId = b.getAttribute("data-edit-jrn");
        ctx.render();
      });
    });

    root.querySelectorAll("[data-del-jrn]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canHabits) return;
        var id = b.getAttribute("data-del-jrn");
        var j = st.journals.find(function (x) { return x.id === id; });
        ui().confirm("Hapus Jurnal Mengajar", "Hapus catatan jurnal \"" + (j ? j.topic : id) + "\"?", function () {
          S.mutate(function (s) { s.journals = s.journals.filter(function (x) { return x.id !== id; }); if (ctx.editJrnId === id) ctx.editJrnId = null; }, "Hapus Jurnal Mengajar", id);
          ui().toast("Jurnal Dihapus", j ? j.topic : id, "HAPUS");
        }, "Hapus");
      });
    });

    function collectJournalsForPrint() {
      var mode = (root.querySelector("#jpModeSel") && root.querySelector("#jpModeSel").value) || "all";
      var pCls = (root.querySelector("#jpClassSel") && root.querySelector("#jpClassSel").value) || "ALL";
      var pSubj = (root.querySelector("#jpSubjSel") && root.querySelector("#jpSubjSel").value) || "ALL";
      var allN = (st.journals || []).map(function (x) { return typeof S.normalizeJournalRecord === "function" ? S.normalizeJournalRecord(x) : x; });
      var now = new Date();
      var lbl = "Sesuai Filter";
      var base = allN;
      if (mode === "week") {
        var mon = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
        var sun = new Date(mon); sun.setDate(mon.getDate() + 6);
        var from = mon.toISOString().slice(0, 10), to = sun.toISOString().slice(0, 10);
        base = allN.filter(function (j) { return j.date >= from && j.date <= to; });
        lbl = "Pekan " + from + " s.d. " + to;
      } else if (mode === "month") {
        var ym = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
        base = allN.filter(function (j) { return String(j.date || "").slice(0, 7) === ym; });
        lbl = "Bulan " + ym;
      }
      base = base.filter(function (j) {
        if (pCls !== "ALL" && normKeyCls(j.className) !== normKeyCls(pCls)) return false;
        if (pSubj !== "ALL" && normSubjMatch(j.subject).toLowerCase() !== normSubjMatch(pSubj).toLowerCase()) return false;
        return true;
      }).sort(function (a, b) { return String(a.date + a.lessonHour).localeCompare(String(b.date + b.lessonHour), "id", { numeric: true }); });
      return {
        list: base,
        label: lbl,
        incident: Boolean(root.querySelector("#jpIncChk") ? root.querySelector("#jpIncChk").checked : true),
        photo: Boolean(root.querySelector("#jpPhoChk") ? root.querySelector("#jpPhoChk").checked : true)
      };
    }

    function exportJournalsXls(pack) {
      if (typeof S.buildJournalTablePrintHtml !== "function") return;
      var built = S.buildJournalTablePrintHtml(pack.list, { periodLabel: pack.label, incident: pack.incident, photo: false });
      var xlsDoc = '<html><head><meta charset="utf-8" /></head><body><h2>JURNAL MENGAJAR GURU</h2>' + built.html + '</body></html>';
      S.downloadBlob("jurnal_mengajar_" + S.todayIso() + ".xls", xlsDoc, "application/vnd.ms-excel;charset=utf-8");
      ui().toast("Ekspor Excel Selesai", pack.list.length + " baris jurnal diekspor (.xls).", "EXCEL");
    }

    var btnPJ = root.querySelector("#btnPrintJurnal");
    if (btnPJ) btnPJ.addEventListener("click", function () {
      var panel = root.querySelector("#jrnPrintOptsPanel");
      if (panel) panel.style.display = panel.style.display === "none" ? "block" : "none";
    });
    var btnCloseJP = root.querySelector("#btnCloseJrnPrintOpts");
    if (btnCloseJP) btnCloseJP.addEventListener("click", function () {
      var panel = root.querySelector("#jrnPrintOptsPanel");
      if (panel) panel.style.display = "none";
    });
    var btnRunJP = root.querySelector("#btnRunJrnPrintPdf");
    if (btnRunJP) btnRunJP.addEventListener("click", function () {
      var pack = collectJournalsForPrint();
      var built = S.buildJournalTablePrintHtml(pack.list, { periodLabel: pack.label, incident: pack.incident, photo: pack.photo });
      S.openPrintReport({
        title: "Jurnal Mengajar Guru (" + pack.label + ")",
        docType: "JURNAL MENGAJAR",
        approvalKey: "jurnal",
        qrPayload: "SIMSEKOLAH|ARSIP:JURNAL|PERIODE:" + pack.label + "|TOTAL:" + pack.list.length + "|NPSN:" + (st.school.npsn || "-"),
        bodyHtml: built.html,
        orient: "landscape"
      });
    });
    var btnRunJXls = root.querySelector("#btnRunJrnExportXls");
    if (btnRunJXls) btnRunJXls.addEventListener("click", function () { exportJournalsXls(collectJournalsForPrint()); });
    var btnExpJXls = root.querySelector("#btnExportJurnalExcel");
    if (btnExpJXls) btnExpJXls.addEventListener("click", function () {
      var listNow = (st.journals || []).map(function (x) { return typeof S.normalizeJournalRecord === "function" ? S.normalizeJournalRecord(x) : x; });
      exportJournalsXls({ list: listNow, label: "Semua Jurnal", incident: true, photo: false });
    });
  };

  // =========================================================================
  // 7. WAKA AKADEMIK PRO: BEL PER HARI (SEN-KAM / JUMAT / SABTU / RAMADAN),
  // JADWAL ANTI-BENTROK 3-ARAH, AUTO-SOLVER, VALIDASI JTM, PENGGANTI, ASC & XLSX
  // =========================================================================
  OpsModules.waka = function (root, ctx) {
    var S = getStore();
    var st = S.getState();
    var sub = ctx.subTab || "jadwal";
    if (["bel", "jadwal", "solver", "jtm", "ekspor"].indexOf(sub) < 0) sub = "jadwal";
    var wb = st.wakaBell || {};
    var cfg = st.wakaConfig || { minJtm: 24, maxJtm: 40, skNumber: "" };
    var activeDays = S.activeWakaDays(wb);
    var conflicts = S.detectScheduleConflicts(st.wakaSchedule);
    var jtmSummaries = S.buildJtmSummaries();
    var canEditWaka = S.canRole("editWakaSchedule");
    var skAppr = S.getApprovalStatus("sk_jtm");

    var html = '<div class="ws-subtabs">' +
      '<button type="button" class="ws-subtab ' + (sub === "bel" ? "is-active" : "") + '" data-sub="bel">1. Preset Bel (Sen-Kam / Jumat / Sabtu / Ramadan)</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "jadwal" ? "is-active" : "") + '" data-sub="jadwal">2. Jadwal Anti-Bentrok &amp; Impor aSc (' + st.wakaSchedule.length + ')</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "solver" ? "is-active" : "") + '" data-sub="solver">3. Auto-Solver Otomatis (' + (st.wakaLoads || []).length + ')</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "jtm" ? "is-active" : "") + '" data-sub="jtm">4. Validasi JTM &amp; Guru Izin</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "ekspor" ? "is-active" : "") + '" data-sub="ekspor">5. Excel .xlsx &amp; SK JTM PDF</button>' +
      '</div>' +
      (!canEditWaka ? authorityBannerHtml(S.roleDisplayLabel(), "Pengaturan Preset Bel, Jadwal Pelajaran, Auto-Solver &amp; Guru Pengganti hanya dapat diubah oleh <strong>Admin Lembaga</strong> (kecuali diizinkan di Pengaturan Otoritas). Anda tetap bisa memfilter, mencetak PDF/Excel &amp; kirim WA.") : "") +
      (sub === "ekspor" && skAppr && skAppr.approved ? '<div class="sub-card" style="margin-bottom:10px;border-color:var(--ok);"><strong>SK JTM Disahkan Kepala Sekolah:</strong> ' + S.esc(skAppr.by || "Kepala Sekolah") + ' (' + S.esc(skAppr.date || "-") + ') &bull; Kode <code>' + S.esc(skAppr.code || "-") + '</code></div>' : "");

    if (sub === "bel") {
      var previewPreset = ctx.wakaBellPreview || "normal";
      var previewSlots = S.bellSlotsForPreset(wb, previewPreset);
      html += '<form id="wakaBellForm" class="panel-card" style="margin-bottom:14px;">' +
        '<h4>Pengaturan Tabel Jam / Bel Terpisah per Hari &amp; Mode Ramadan</h4>' +
        '<div class="grid-3" style="margin-top:10px;">' +
        '<div class="sub-card"><h5>A. Normal (Senin – Kamis)</h5>' +
        '<div class="field-group"><label class="field-label">Jam Mulai</label><input id="wbStart" class="input" value="' + S.esc(wb.startHm || "07:00") + '" /></div>' +
        '<div class="grid-2"><div class="field-group"><label class="field-label">Mnt / JP</label><input id="wbJp" type="number" class="input" value="' + (wb.jpMinutes || 40) + '" min="20" max="60" /></div>' +
        '<div class="field-group"><label class="field-label">Total JP</label><input id="wbTot" type="number" class="input" value="' + (wb.totalPeriods || 8) + '" min="4" max="12" /></div></div>' +
        '<div class="grid-2"><div class="field-group"><label class="field-label">Ist.1 stlh JP</label><input id="wbB1A" type="number" class="input" value="' + (wb.break1After || 4) + '" min="0" max="10" /></div>' +
        '<div class="field-group"><label class="field-label">Mnt Ist.1</label><input id="wbB1M" type="number" class="input" value="' + (wb.break1Min || 15) + '" min="0" max="45" /></div></div>' +
        '<div class="grid-2"><div class="field-group"><label class="field-label">Ist.2 stlh JP</label><input id="wbB2A" type="number" class="input" value="' + (wb.break2After || 6) + '" min="0" max="10" /></div>' +
        '<div class="field-group"><label class="field-label">Mnt Ist.2</label><input id="wbB2M" type="number" class="input" value="' + (wb.break2Min || 15) + '" min="0" max="45" /></div></div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;margin-top:4px;"><input type="checkbox" id="wbCer" ' + (wb.includeCeremony ? "checked" : "") + ' /> Upacara / Pembiasaan Pagi (30 mnt)</label></div>' +

        '<div class="sub-card"><h5>B. Khusus Hari Jumat (Durasi Pendek)</h5>' +
        '<div class="field-group"><label class="field-label">Mulai Jumat</label><input id="wbFStart" class="input" value="' + S.esc(wb.fridayStartHm || "07:00") + '" /></div>' +
        '<div class="grid-2"><div class="field-group"><label class="field-label">Mnt / JP Jumat</label><input id="wbFJp" type="number" class="input" value="' + (wb.fridayJpMin || 35) + '" min="20" max="60" /></div>' +
        '<div class="field-group"><label class="field-label">Total JP Jumat</label><input id="wbFTot" type="number" class="input" value="' + (wb.fridayTotalPeriods || 5) + '" min="3" max="10" /></div></div>' +
        '<div class="grid-2"><div class="field-group"><label class="field-label">Istirahat stlh JP</label><input id="wbFBA" type="number" class="input" value="' + (wb.fridayBreakAfter || 2) + '" min="0" max="8" /></div>' +
        '<div class="field-group"><label class="field-label">Durasi Istirahat</label><input id="wbFBM" type="number" class="input" value="' + (wb.fridayBreakMin || 15) + '" min="0" max="45" /></div></div></div>' +

        '<div class="sub-card"><h5>C. Khusus Sabtu &amp; Mode Ramadan</h5>' +
        '<div class="field-group"><label class="field-label">Mulai Sabtu</label><input id="wbSStart" class="input" value="' + S.esc(wb.saturdayStartHm || "07:00") + '" /></div>' +
        '<div class="grid-2"><div class="field-group"><label class="field-label">Mnt / JP Sabtu</label><input id="wbSJp" type="number" class="input" value="' + (wb.saturdayJpMin || 35) + '" min="20" max="60" /></div>' +
        '<div class="field-group"><label class="field-label">Total JP Sabtu</label><input id="wbSTot" type="number" class="input" value="' + (wb.saturdayTotalPeriods || 6) + '" min="3" max="10" /></div></div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;margin:6px 0;"><input type="checkbox" id="wbRamadan" ' + (wb.ramadanEnabled ? "checked" : "") + ' /> <strong>Aktifkan Mode Ramadan</strong></label>' +
        '<div class="grid-3"><input id="wbRStart" class="input" value="' + S.esc(wb.ramadanStartHm || "07:30") + '" title="Jam Mulai Ramadan" />' +
        '<input id="wbRJp" type="number" class="input" value="' + (wb.ramadanJpMin || 30) + '" title="Menit/JP Ramadan" />' +
        '<input id="wbRBrk" type="number" class="input" value="' + (wb.ramadanBreakMin || 15) + '" title="Istirahat Ramadan" /></div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;margin-top:8px;"><input type="checkbox" id="wbFiveDay" ' + (wb.fiveDayWeek ? "checked" : "") + ' /> Sekolah 5 Hari (Senin–Jumat saja)</label></div>' +
        '</div>' +
        '<div class="grid-2" style="margin-top:10px;align-items:end;">' +
        '<div class="field-group" style="margin-bottom:0;"><label class="field-label">Daftar Kelas Resmi (pisahkan koma)</label><input id="wbClasses" class="input" value="' + S.esc((wb.classesList || ["VII-A", "VII-B", "VIII-A"]).join(", ")) + '" /></div>' +
        '<button type="submit" class="btn-primary">' + ico("checkCircle", 15) + ' Simpan &amp; Terapkan Preset Bel</button>' +
        '</div></form>' +
        '<div class="panel-card"><h4>Pratinjau Struktur Waktu per Hari</h4>' +
        '<div class="ws-subtabs" style="margin-top:8px;">' +
        [["normal", "Senin–Kamis"], ["jumat", "Khusus Jumat"], ["sabtu", "Khusus Sabtu"], ["ramadan", "Mode Ramadan"]].map(function (p) {
          return '<button type="button" class="ws-subtab ' + (previewPreset === p[0] ? "is-active" : "") + '" data-bell-prev="' + p[0] + '">' + p[1] + '</button>';
        }).join("") +
        '</div><div class="table-wrap"><table class="data-table"><thead><tr><th>Rentang Waktu</th><th>Periode / Kegiatan</th><th>Jenis</th></tr></thead><tbody>' +
        previewSlots.map(function (sl) {
          return '<tr><td><strong>' + S.esc(sl.timeRange) + '</strong></td><td>' + S.esc(sl.label) + '</td><td><span class="badge ' + (sl.type === "PELAJARAN" ? "badge-ok" : "badge-warn") + '">' + S.esc(sl.type) + '</span></td></tr>';
        }).join("") +
        '</tbody></table></div></div>';
    } else if (sub === "solver") {
      var loads = st.wakaLoads || [];
      var unav = st.wakaUnavailabilities || [];
      var editLoad = ctx.editLoadId ? loads.find(function (x) { return x.id === ctx.editLoadId; }) : null;
      if (ctx.editLoadId && !editLoad) ctx.editLoadId = null;

      var staffDatalist = '<datalist id="wkStaffDatalist">' + (st.staff || []).map(function (m) { return '<option value="' + S.esc(m.name) + '"></option>'; }).join("") + '</datalist>';
      html += staffDatalist + '<div class="grid-2" style="margin-bottom:14px;">' +
        '<form id="loadForm" class="panel-card ' + (editLoad ? "edit-form-active" : "") + '">' +
        (editLoad ? '<div class="edit-banner"><span>Edit Beban Ajar: ' + S.esc(editLoad.teacher) + '</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditLoad">Batal</button></div>' : "") +
        '<h4>' + (editLoad ? "Edit Beban Mengajar Auto-Solver" : "1. Input Beban Mengajar Guru – Kelas – Mapel") + '</h4>' +
        '<div class="grid-2">' +
        '<div class="field-group"><label class="field-label">Guru (GTK Terdaftar)</label><input id="ldTeacher" list="wkStaffDatalist" class="input" required value="' + S.esc(editLoad ? editLoad.teacher : (st.school.teacherName || (st.staff[0] ? st.staff[0].name : "Ilyas, S.Pd."))) + '" /></div>' +
        '<div class="field-group"><label class="field-label">Mata Pelajaran</label><input id="ldSubj" class="input" required value="' + S.esc(editLoad ? editLoad.subject : (st.school.defaultSubject || "IPA")) + '" /></div>' +
        '<div class="field-group"><label class="field-label">Kelas</label><input id="ldCls" class="input" required value="' + S.esc(editLoad ? editLoad.className : "VII-A") + '" /></div>' +
        '<div class="field-group"><label class="field-label">Ruang / Lab (Opsional)</label><input id="ldRoom" class="input" value="' + S.esc(editLoad ? editLoad.room : "R. VII-A") + '" /></div>' +
        '<div class="field-group"><label class="field-label">Total JP / Minggu</label><input id="ldTot" type="number" class="input" min="1" max="20" value="' + (editLoad ? editLoad.totalJp : 4) + '" /></div>' +
        '<div class="field-group"><label class="field-label">Ukuran Blok JP</label><select id="ldBlk" class="select">' +
        [1, 2, 3].map(function (b) { return '<option value="' + b + '" ' + ((editLoad ? editLoad.blockSize : 2) === b ? "selected" : "") + '>' + b + ' JP per temu</option>'; }).join("") +
        '</select></div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="submit" class="btn-primary btn-sm">' + ico(editLoad ? "checkCircle" : "plus", 14) + (editLoad ? " Simpan Beban" : " Tambah Beban Ajar") + '</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPullLoads">Tarik Beban dari Jadwal Eksisting</button>' +
        '</div></form>' +
        '<div class="panel-card"><h4>2. Jalankan Auto-Solver Bebas Bentrok</h4>' +
        '<p style="font-size:0.8rem;color:var(--text-muted);margin:6px 0 10px;">Total paket: <strong>' + loads.length + '</strong> • Total beban: <strong>' + loads.reduce(function (a, b) { return a + (Number(b.totalJp) || 2); }, 0) + ' JP</strong>. Mematuhi hari aktif (' + activeDays.length + ' hari) &amp; jadwal tidak tersedia guru.</p>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin-bottom:10px;"><input type="checkbox" id="chkKeepLocked" checked /> Pertahankan slot jadwal yang dikunci (Lock)</label>' +
        '<button type="button" class="btn-primary" id="btnRunAutoSolver" style="width:100%;">' + ico("sparkles", 16) + ' Generate Jadwal Otomatis Sekali Klik</button>' +
        (ctx.solverReport ? '<div class="sub-card" style="margin-top:10px;font-size:0.8rem;"><strong>' + S.esc(ctx.solverReport.summary) + '</strong>' + (ctx.solverReport.unplaced.length ? '<br><span style="color:var(--danger)">Belum muat: ' + S.esc(ctx.solverReport.unplaced.join(", ")) + '</span>' : "") + '</div>' : "") +
        '<hr style="border:none;border-top:1px solid var(--border);margin:12px 0;">' +
        '<h5>Hari / Jam Tidak Tersedia Guru</h5>' +
        '<form id="uaForm" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' +
        '<input id="uaTeacher" class="input" style="flex:1 1 130px;" placeholder="Nama Guru" value="' + S.esc(st.staff[0] ? st.staff[0].name : "") + '" />' +
        '<select id="uaDay" class="select" style="width:100px;">' + activeDays.map(function (d) { return '<option>' + d + '</option>'; }).join("") + '</select>' +
        '<input id="uaPer" type="number" class="input" style="width:74px;" value="0" min="0" max="10" title="0 = seharian" />' +
        '<button type="submit" class="btn-outline btn-sm">Tambah</button></form>' +
        '<div style="margin-top:8px;">' + unav.map(function (u) {
          return '<div class="sub-card" style="padding:6px 10px;margin-bottom:4px;display:flex;justify-content:space-between;align-items:center;font-size:0.78rem;">' +
            '<span>' + S.esc(u.teacher) + ' • ' + S.esc(u.day) + ' (' + (Number(u.period) === 0 ? "Seharian" : "JP " + u.period) + ')</span>' +
            '<button type="button" class="btn-danger btn-sm" data-del-ua="' + S.esc(u.id) + '">Hapus</button></div>';
        }).join("") + '</div></div></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Guru</th><th>Mapel &amp; Kelas</th><th>Beban / Blok</th><th>Ruang</th><th>Aksi</th></tr></thead><tbody>' +
        (loads.length ? loads.map(function (l) {
          return '<tr><td><strong>' + S.esc(l.teacher) + '</strong></td><td>' + S.esc(l.subject + " • " + l.className) + '</td><td>' + l.totalJp + ' JP (Blok ' + l.blockSize + ' JP)</td><td>' + S.esc(l.room || "-") + '</td>' +
            '<td><div class="action-row"><button type="button" class="btn-outline btn-sm" data-edit-load="' + S.esc(l.id) + '">' + ico("edit", 13) + ' Edit</button>' +
            '<button type="button" class="btn-danger btn-sm" data-del-load="' + S.esc(l.id) + '">' + ico("trash", 13) + ' Hapus</button></div></td></tr>';
        }).join("") : '<tr><td colspan="5" style="text-align:center;padding:16px;">Belum ada daftar beban mengajar. Tambah beban atau klik "Tarik Beban dari Jadwal Eksisting".</td></tr>') +
        '</tbody></table></div>';
    } else if (sub === "jtm") {
      var minJtm = Number(cfg.minJtm) || 24, maxJtm = Number(cfg.maxJtm) || 40;
      var absDay = ctx.subAbsDay || activeDays[0];
      var absTeacher = ctx.subAbsTeacher || (jtmSummaries[0] ? jtmSummaries[0].teacher : "");
      var affectedSlots = absTeacher ? st.wakaSchedule.filter(function (w) { return w.day === absDay && w.teacher.toLowerCase() === absTeacher.toLowerCase(); }).sort(function (a, b) { return a.period - b.period; }) : [];
      var subs = st.substitutes || [];
      var editSub = ctx.editSubId ? subs.find(function (x) { return x.id === ctx.editSubId; }) : null;
      if (ctx.editSubId && !editSub) ctx.editSubId = null;

      html += '<div class="grid-2" style="margin-bottom:14px;">' +
        '<div class="panel-card"><h4>Validasi Beban JTM Guru (' + minJtm + '–' + maxJtm + ' JP)</h4>' +
        '<form id="jtmLimitForm" style="display:flex;gap:8px;align-items:end;margin:8px 0 12px;flex-wrap:wrap;">' +
        '<div class="field-group" style="margin:0;width:90px;"><label class="field-label">Min JP</label><input id="jtmMinInp" type="number" class="input" value="' + minJtm + '" min="1" max="48" /></div>' +
        '<div class="field-group" style="margin:0;width:90px;"><label class="field-label">Max JP</label><input id="jtmMaxInp" type="number" class="input" value="' + maxJtm + '" min="12" max="60" /></div>' +
        '<button type="submit" class="btn-outline btn-sm">Set Ambang JTM</button></form>' +
        (jtmSummaries.length ? jtmSummaries.map(function (t) {
          var cls = t.totalJp >= minJtm && t.totalJp <= maxJtm ? "badge-ok" : t.totalJp > maxJtm ? "badge-danger" : "badge-warn";
          var statusTxt = t.totalJp >= minJtm && t.totalJp <= maxJtm ? "Ideal (" + minJtm + "-" + maxJtm + " JP)" : t.totalJp > maxJtm ? "Kelebihan > " + maxJtm + " JP" : "Kurang < " + minJtm + " JP";
          return '<div class="sub-card" style="margin-bottom:8px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<strong>' + S.esc(t.teacher) + '</strong><span class="badge ' + cls + '">' + t.totalJp + ' JP • ' + statusTxt + '</span></div>' +
            '<div style="font-size:0.78rem;color:var(--text-muted);margin:4px 0 8px;">Mapel: ' + S.esc(t.subjects.join(", ")) + ' • Kelas: ' + S.esc(t.classes.join(", ")) + '</div>' +
            '<button type="button" class="btn-outline btn-sm" data-wa-teacher="' + S.esc(t.teacher) + '">' + ico("message", 13) + ' Kirim Jadwal Lengkap ke WA</button></div>';
        }).join("") : '<div class="sub-card">Belum ada jadwal guru tersimpan.</div>') +
        '</div>' +
        '<div class="panel-card"><h4>Deteksi Guru Izin &amp; Penugasan Pengganti</h4>' +
        '<div class="grid-2" style="margin-top:8px;">' +
        '<div class="field-group"><label class="field-label">Hari Guru Izin</label><select id="subAbsDaySel" class="select">' + activeDays.map(function (d) { return '<option ' + (d === absDay ? "selected" : "") + '>' + d + '</option>'; }).join("") + '</select></div>' +
        '<div class="field-group"><label class="field-label">Guru Berhalangan</label><select id="subAbsTeacherSel" class="select">' +
        (jtmSummaries.length ? jtmSummaries.map(function (t) { return '<option ' + (t.teacher === absTeacher ? "selected" : "") + '>' + S.esc(t.teacher) + '</option>'; }).join("") : '<option value="">Belum ada guru terjadwal</option>') +
        '</select></div></div>' +
        '<div class="field-group"><label class="field-label">Alasan Izin / Cuti</label><input id="subReasonInp" class="input" value="' + S.esc(ctx.subReason || "Izin / Dinas Luar") + '" /></div>' +
        (affectedSlots.length ? affectedSlots.map(function (sl) {
          var tRange = S.timeRangeForWakaEntry(sl, wb);
          var frees = S.findFreeTeachersForSlot(sl.day, sl.period, sl.jp, sl.teacher, sl.subject);
          return '<div class="sub-card" style="margin-bottom:8px;">' +
            '<strong>' + S.esc(sl.className) + ' • ' + S.esc(sl.subject) + ' (JP ' + sl.period + ', ' + S.esc(tRange) + ')</strong>' +
            '<div style="font-size:0.75rem;color:var(--text-muted);margin:4px 0 6px;">Guru kosong di jam ini (★ = mapel sama):</div>' +
            (frees.length ? '<div class="action-row">' + frees.slice(0, 5).map(function (f) {
              return '<button type="button" class="btn-outline btn-sm" data-assign-sub-slot="' + S.esc(sl.id) + '" data-sub-teacher="' + S.esc(f.teacher) + '">' + (f.sameSubject ? "★ " : "") + S.esc(f.teacher.split(",")[0]) + ' + WA</button>';
            }).join("") + '</div>' : '<span style="font-size:0.76rem;color:var(--danger);">Semua guru sedang mengajar di jam ini.</span>') +
            '</div>';
        }).join("") : '<div class="sub-card">' + (absTeacher ? S.esc(absTeacher) + ' tidak memiliki jadwal pada hari ' + S.esc(absDay) + '.' : "Tambahkan jadwal terlebih dahulu.") + '</div>') +
        '</div></div>' +
        (editSub ? '<form id="editSubForm" class="sub-card edit-form-active" style="margin-bottom:12px;"><div class="edit-banner"><span>Edit Catatan Pengganti</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditSub">Batal</button></div><div class="grid-3"><input id="esSubT" class="input" value="' + S.esc(editSub.substituteTeacher) + '" required /><input id="esReason" class="input" value="' + S.esc(editSub.reason) + '" /><button type="submit" class="btn-primary btn-sm">Simpan Pengganti</button></div></form>' : "") +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal &amp; Jam</th><th>Guru Izin</th><th>Pengganti</th><th>Kelas &amp; Mapel</th><th>Aksi</th></tr></thead><tbody>' +
        (subs.length ? subs.map(function (sb) {
          return '<tr><td>' + S.esc(sb.date) + '<br><small>' + S.esc(sb.day + " • " + sb.periodLabel + " (" + sb.timeRange + ")") + '</small></td><td><strong>' + S.esc(sb.absentTeacher) + '</strong><br><small>' + S.esc(sb.reason) + '</small></td><td><strong>' + S.esc(sb.substituteTeacher) + '</strong></td><td>' + S.esc(sb.className + " • " + sb.subject + " (" + sb.jp + " JP)") + '</td>' +
            '<td><div class="action-row"><button type="button" class="btn-outline btn-sm" data-edit-sub="' + S.esc(sb.id) + '">' + ico("edit", 13) + ' Edit</button><button type="button" class="btn-danger btn-sm" data-del-sub="' + S.esc(sb.id) + '">' + ico("trash", 13) + ' Hapus</button></div></td></tr>';
        }).join("") : '<tr><td colspan="5" style="text-align:center;padding:14px;">Belum ada penugasan guru pengganti.</td></tr>') +
        '</tbody></table></div>';
    } else if (sub === "ekspor") {
      html += '<div class="grid-2">' +
        '<div class="panel-card"><h4>Ekspor Matriks Jadwal Excel (.xlsx) 4-Sheet</h4>' +
        '<p style="font-size:0.8rem;color:var(--text-muted);margin:8px 0 12px;">Menghasilkan file Excel <strong>.xlsx</strong> asli offline berisi 4 sheet: <em>Matriks Per Kelas</em>, <em>Matriks Per Guru</em>, <em>Rekap JTM Guru</em>, dan <em>Preset Bel Senin–Kamis/Jumat/Sabtu</em>.</p>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        '<button type="button" class="btn-primary" id="btnExportWakaXlsx">' + ico("table", 15) + ' Unduh Matriks Excel (.xlsx)</button>' +
        '<button type="button" class="btn-outline" id="btnPrintMasterPdf">' + ico("printer", 15) + ' Cetak PDF Jadwal Induk &amp; Bel</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnExportWakaIcs" title="Ekspor jadwal mengajar ke file .ics (Google Calendar/HP)">Ekspor Kalender .ics</button>' +
        '</div></div>';
      var defSkNum = cfg.skNumber || (global.SimSuratResmi
        ? global.SimSuratResmi.buildLetterNumber({ seq: st.outgoingMailSeq || 1, classCode: (st.letterSettings && st.letterSettings.defaultClassCode) || "400.3.5", schoolMailCode: (st.letterSettings && st.letterSettings.schoolMailCode) || st.school.npsn || "SEKOLAH", dateIso: S.todayIso(), pattern: st.letterSettings && st.letterSettings.numberPattern })
        : ("400.3.5/001/SK-JTM/" + (st.school.academicYear || "2026-2027")));
      html += '<form id="skJtmForm" class="panel-card"><h4>Cetak SK Pembagian Tugas Mengajar PDF Resmi</h4>' +
        '<div class="grid-2" style="margin-top:8px;">' +
        '<div class="field-group"><label class="field-label">Nomor SK Resmi (Bisa Diisi Sendiri)</label><input id="skNumInp" class="input" value="' + S.esc(defSkNum) + '" /></div>' +
        '<div class="field-group"><label class="field-label">Tanggal Penetapan SK</label><input id="skDateInp" type="date" class="input" value="' + S.todayIso() + '" /></div>' +
        '</div>' +
        '<p style="font-size:0.78rem;color:var(--text-muted);margin-bottom:10px;">Otomatis menarik ' + jtmSummaries.length + ' guru (Nama, NIP, Mapel, Rombel, Total JTM) beserta Menimbang/Mengingat/Memutuskan, tanda tangan Kepala Sekolah, watermark &amp; QR verifikasi.</p>' +
        '<button type="submit" class="btn-primary">' + ico("printer", 15) + ' Cetak SK Pembagian Tugas PDF</button>' +
        '</form></div>';
    } else {
      var editWk = ctx.editWakaId ? st.wakaSchedule.find(function (x) { return x.id === ctx.editWakaId; }) : null;
      if (ctx.editWakaId && !editWk) ctx.editWakaId = null;
      var dayFilter = ctx.wakaDayFilter || "Semua";
      var clsFilter = ctx.wakaClassFilter || "Semua";
      var tScopeWk = typeof S.getTeacherScope === "function" ? S.getTeacherScope() : { teacherName: "", classes: [], hasScope: false };
      var onlyMyTeacher = Boolean(ctx.wakaMyTeacherOnly && tScopeWk.teacherName);
      var allClasses = Array.from(new Set((wb.classesList || []).concat(st.wakaSchedule.map(function (w) { return w.className; })).filter(Boolean))).sort();
      var dayOrd = { Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6 };
      var visibleSched = st.wakaSchedule.filter(function (w) {
        var matchDay = dayFilter === "Semua" || w.day === dayFilter;
        var matchCls = clsFilter === "Semua" || (clsFilter === "__SCOPE__" ? (tScopeWk.classes.length ? tScopeWk.classes.indexOf(w.className) >= 0 : true) : w.className === clsFilter);
        var matchTeacher = !onlyMyTeacher || String(w.teacher || "").trim().toLowerCase() === tScopeWk.teacherName.toLowerCase();
        return matchDay && matchCls && matchTeacher;
      }).slice().sort(function (a, b) {
        return (dayOrd[a.day] || 9) - (dayOrd[b.day] || 9) || Number(a.period) - Number(b.period) || String(a.className).localeCompare(String(b.className));
      });

      var staffDatalistWk = '<datalist id="wkStaffDatalist">' + (st.staff || []).map(function (m) { return '<option value="' + S.esc(m.name) + '"></option>'; }).join("") + '</datalist>';
      html += staffDatalistWk + '<div class="grid-2" style="margin-bottom:14px;">' +
        '<form id="wakaForm" class="panel-card ' + (editWk ? "edit-form-active" : "") + '">' +
        (editWk ? '<div class="edit-banner"><span>Mengedit Jadwal: ' + S.esc(editWk.day + " JP " + editWk.period + " — " + editWk.teacher) + '</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditWk">Batal Edit</button></div>' : "") +
        '<h4>' + (editWk ? "Edit Slot Jadwal Mengajar" : "Tambah Slot Jadwal Anti-Bentrok 3-Arah (Guru • Kelas • Ruang)") + '</h4>' +
        '<div class="grid-3">' +
        '<div class="field-group"><label class="field-label">Hari</label><select id="wkDay" class="select">' +
        ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"].map(function (d) { return '<option ' + ((editWk ? editWk.day : "Senin") === d ? "selected" : "") + '>' + d + '</option>'; }).join("") +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">JP Ke-</label><input id="wkPeriod" type="number" class="input" value="' + (editWk ? editWk.period : 1) + '" min="1" max="12" /></div>' +
        '<div class="field-group"><label class="field-label">Jumlah JP</label><input id="wkJp" type="number" class="input" value="' + (editWk ? editWk.jp : 2) + '" min="1" max="6" /></div>' +
        '<div class="field-group"><label class="field-label">Guru (Pilih GTK / Ketik)</label>' +
        (st.staff && st.staff.length ? '<select id="wkTeacherPick" class="select" style="margin-bottom:4px;"><option value="">-- Pilih Guru dari Direktori GTK --</option>' + st.staff.map(function (m) { var mSel = (editWk ? editWk.teacherStaffId === m.id || editWk.teacher === m.name : st.school.teacherName === m.name); return '<option value="' + S.esc(m.id) + '"' + (mSel ? ' selected' : '') + '>' + S.esc(m.name) + (m.subject ? ' • ' + S.esc(m.subject) : '') + '</option>'; }).join("") + '</select>' : '') +
        '<input id="wkTeacher" list="wkStaffDatalist" class="input" value="' + S.esc(editWk ? editWk.teacher : (st.school.teacherName || "Ilyas, S.Pd.")) + '" required /></div>' +
        '<div class="field-group"><label class="field-label">Mapel</label><input id="wkSubj" class="input" value="' + S.esc(editWk ? editWk.subject : (st.school.defaultSubject || "IPA")) + '" required /></div>' +
        '<div class="field-group"><label class="field-label">Kelas</label><input id="wkClass" class="input" value="' + S.esc(editWk ? editWk.className : "VII-A") + '" required /></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
        '<input id="wkRoom" class="input" style="width:130px;" value="' + S.esc(editWk ? editWk.room : "R. VII-A") + '" placeholder="Ruang / Lab" />' +
        '<label style="display:flex;align-items:center;gap:5px;font-size:0.78rem;"><input type="checkbox" id="wkLock" ' + (editWk && editWk.locked ? "checked" : "") + ' /> Kunci Slot</label>' +
        '<button type="submit" class="btn-primary btn-sm">' + ico(editWk ? "checkCircle" : "plus", 14) + (editWk ? " Simpan Perubahan" : " Cek Bentrok &amp; Tambah") + '</button>' +
        '</div></form>' +
        '<div class="panel-card"><h4>Impor Jadwal dari aSc Timetables / CSV / Excel (.xlsx)</h4>' +
        '<p style="font-size:0.8rem;color:var(--text-muted);margin:6px 0 10px;">Impor file <code>.csv</code>, <code>.tsv</code>, atau <code>.xlsx</code> (kolom Hari/Day, Jam/Period, JP, Kelas, Mapel, Guru, Ruang) tanpa input ulang.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<label class="btn-primary btn-sm" style="cursor:pointer;">' + ico("upload", 14) + ' Impor aSc CSV / .xlsx<input type="file" id="wkImportFile" accept=".csv,.tsv,.txt,.xlsx" style="display:none;" /></label>' +
        '<button type="button" class="btn-outline btn-sm" id="btnDlWkTpl">' + ico("download", 14) + ' Unduh Template CSV</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnGoEx">' + ico("table", 14) + ' Ekspor Excel / SK PDF</button>' +
        '</div>' +
        '<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap;">' +
        '<select id="wkFilterDay" class="select" style="width:130px;"><option value="Semua">Semua Hari</option>' + ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"].map(function (d) { return '<option ' + (dayFilter === d ? "selected" : "") + '>' + d + '</option>'; }).join("") + '</select>' +
        '<select id="wkFilterCls" class="select" style="width:155px;"><option value="Semua">Semua Kelas</option>' +
        (tScopeWk.hasScope && tScopeWk.classes.length ? '<option value="__SCOPE__" ' + (clsFilter === "__SCOPE__" ? "selected" : "") + '>Kelas Ampu Saya (' + S.esc(tScopeWk.classes.join(", ")) + ')</option>' : '') +
        allClasses.map(function (c) { return '<option ' + (clsFilter === c ? "selected" : "") + '>' + S.esc(c) + '</option>'; }).join("") + '</select>' +
        (tScopeWk.teacherName ? '<button type="button" id="btnWkMyTeacher" class="ws-subtab ' + (onlyMyTeacher ? "is-active" : "") + '">Jadwal Saya (' + S.esc(tScopeWk.teacherName) + ')</button>' : '') +
        '</div></div></div>' +
        (conflicts.length ? '<div class="sub-card" style="border-color:var(--danger);margin-bottom:12px;"><strong>Peringatan Bentrok Jadwal (' + conflicts.length + '):</strong><br>' + conflicts.map(function (c) { return "• " + S.esc(c); }).join("<br>") + '</div>' : '<div class="sub-card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><span style="color:var(--ok);font-weight:700;">Status Jadwal (' + S.esc((st.school.semester || "Ganjil") + " " + (st.school.academicYear || "2026/2027")) + '): 0 Bentrok • Terdistribusi Otomatis ke ' + jtmSummaries.length + ' Guru</span>' + (canEditWaka && jtmSummaries.length ? '<button type="button" class="btn-outline btn-sm" id="btnWkDistSummary">Lihat Rekap Distribusi &amp; Kirim WA</button>' : '') + '</div>') +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Hari / JP &amp; Waktu</th><th>Guru</th><th>Mapel &amp; Kelas</th><th>Ruang</th><th>Aksi</th></tr></thead><tbody>' +
        (visibleSched.length ? visibleSched.map(function (w) {
          var tRange = S.timeRangeForWakaEntry(w, wb);
          return '<tr><td><strong>' + S.esc(w.day) + '</strong> JP ' + w.period + (w.jp > 1 ? '–' + (Number(w.period) + Number(w.jp) - 1) : '') + ' (' + w.jp + ' JP)<br><small style="color:var(--text-muted)">' + S.esc(tRange) + '</small></td>' +
            '<td>' + S.esc(w.teacher) + '</td><td>' + S.esc(w.subject + " • " + w.className) + (w.locked ? ' <span class="badge">Locked</span>' : '') + '</td><td>' + S.esc(w.room || "-") + '</td>' +
            '<td><div class="action-row"><button type="button" class="btn-outline btn-sm" data-edit-wk="' + S.esc(w.id) + '">' + ico("edit", 13) + ' Edit</button>' +
            '<button type="button" class="btn-outline btn-sm" data-lock-wk="' + S.esc(w.id) + '">' + ico("lock", 13) + (w.locked ? " Buka" : " Kunci") + '</button>' +
            '<button type="button" class="btn-danger btn-sm" data-del-wk="' + S.esc(w.id) + '">' + ico("trash", 13) + ' Hapus</button></div></td></tr>';
        }).join("") : '<tr><td colspan="5" style="text-align:center;padding:16px;">Belum ada jadwal sesuai filter.</td></tr>') +
        '</tbody></table></div>';
    }

    root.innerHTML = html;

    if (!canEditWaka) {
      lockControls(root, [
        "#wakaBellForm input, #wakaBellForm select, #wakaBellForm button",
        "#wakaForm input, #wakaForm select, #wakaForm button",
        "#wkImportFile",
        "#loadForm input, #loadForm select, #loadForm button",
        "#uaForm input, #uaForm select, #uaForm button",
        "#btnRunAutoSolver, #chkKeepLocked",
        "#jtmLimitForm input, #jtmLimitForm button",
        "[data-edit-wk], [data-lock-wk], [data-del-wk], [data-edit-load], [data-del-load], [data-del-ua], [data-assign-sub-slot], [data-edit-sub], [data-del-sub]"
      ]);
    }

    root.querySelectorAll("[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-sub")); });
    });
    root.querySelectorAll("[data-bell-prev]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.wakaBellPreview = b.getAttribute("data-bell-prev"); ctx.render(); });
    });

    var bellForm = root.querySelector("#wakaBellForm");
    if (bellForm) bellForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canEditWaka) { ui().toast("Akses Dibatasi", "Preset bel hanya dapat diubah oleh Admin Lembaga.", "OTORITAS"); return; }
      var classes = root.querySelector("#wbClasses").value.split(",").map(function (c) { return c.trim(); }).filter(Boolean);
      S.mutate(function (s) {
        s.wakaBell = {
          startHm: root.querySelector("#wbStart").value.trim() || "07:00",
          jpMinutes: Math.min(60, Math.max(20, Number(root.querySelector("#wbJp").value) || 40)),
          totalPeriods: Math.min(12, Math.max(4, Number(root.querySelector("#wbTot").value) || 8)),
          break1After: Number(root.querySelector("#wbB1A").value) || 0,
          break1Min: Number(root.querySelector("#wbB1M").value) || 0,
          break2After: Number(root.querySelector("#wbB2A").value) || 0,
          break2Min: Number(root.querySelector("#wbB2M").value) || 0,
          includeCeremony: !!root.querySelector("#wbCer").checked,
          fridayStartHm: root.querySelector("#wbFStart").value.trim() || "07:00",
          fridayJpMin: Math.min(60, Math.max(20, Number(root.querySelector("#wbFJp").value) || 35)),
          fridayTotalPeriods: Math.min(10, Math.max(3, Number(root.querySelector("#wbFTot").value) || 5)),
          fridayBreakAfter: Number(root.querySelector("#wbFBA").value) || 0,
          fridayBreakMin: Number(root.querySelector("#wbFBM").value) || 0,
          saturdayStartHm: root.querySelector("#wbSStart").value.trim() || "07:00",
          saturdayJpMin: Math.min(60, Math.max(20, Number(root.querySelector("#wbSJp").value) || 35)),
          saturdayTotalPeriods: Math.min(10, Math.max(3, Number(root.querySelector("#wbSTot").value) || 6)),
          saturdayBreakAfter: 3,
          saturdayBreakMin: 15,
          ramadanEnabled: !!root.querySelector("#wbRamadan").checked,
          ramadanStartHm: root.querySelector("#wbRStart").value.trim() || "07:30",
          ramadanJpMin: Math.min(45, Math.max(20, Number(root.querySelector("#wbRJp").value) || 30)),
          ramadanBreakMin: Number(root.querySelector("#wbRBrk").value) || 15,
          fiveDayWeek: !!root.querySelector("#wbFiveDay").checked,
          classesList: classes.length ? Array.from(new Set(classes)) : ["VII-A"],
          mode: root.querySelector("#wbRamadan").checked ? "Mode Ramadan" : "Normal"
        };
      }, "Simpan Preset Bel Per Hari");
      ui().toast("Preset Bel Disimpan", "Struktur waktu Senin–Kamis, Jumat, Sabtu" + (root.querySelector("#wbRamadan").checked ? " & Mode Ramadan" : "") + " aktif.", "BEL PER HARI");
    });

    var btnCancelWk = root.querySelector("#btnCancelEditWk");
    if (btnCancelWk) btnCancelWk.addEventListener("click", function () { ctx.editWakaId = null; ctx.render(); });

    var wkTeacherPickEl = root.querySelector("#wkTeacherPick");
    if (wkTeacherPickEl) {
      wkTeacherPickEl.addEventListener("change", function () {
        var matchedSt = (st.staff || []).find(function (m) { return m.id === wkTeacherPickEl.value; });
        if (!matchedSt) return;
        var tInp = root.querySelector("#wkTeacher");
        var sInp = root.querySelector("#wkSubj");
        if (tInp) tInp.value = matchedSt.name || "";
        if (sInp && matchedSt.subject && !editWk) sInp.value = matchedSt.subject;
      });
    }
    var btnWkDistSum = root.querySelector("#btnWkDistSummary");
    if (btnWkDistSum) btnWkDistSum.addEventListener("click", function () { ctx.setSubTab("jtm"); });

    var wkForm = root.querySelector("#wakaForm");
    if (wkForm) wkForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canEditWaka) { ui().toast("Akses Dibatasi", "Jadwal Waka hanya dapat diubah oleh Admin Lembaga.", "OTORITAS"); return; }
      var editId = ctx.editWakaId;
      var tVal = root.querySelector("#wkTeacher").value.trim();
      var pickVal = wkTeacherPickEl ? wkTeacherPickEl.value : "";
      var matchedGtk = typeof S.matchTeacherToStaff === "function" ? S.matchTeacherToStaff(tVal, pickVal, "", st.staff) : null;
      var item = {
        id: editId || S.uid("wk"),
        day: root.querySelector("#wkDay").value,
        period: Math.min(12, Math.max(1, Number(root.querySelector("#wkPeriod").value) || 1)),
        jp: Math.min(6, Math.max(1, Number(root.querySelector("#wkJp").value) || 1)),
        teacher: tVal,
        teacherStaffId: matchedGtk ? matchedGtk.id : "",
        teacherNip: matchedGtk ? (matchedGtk.nip || "") : "",
        subject: root.querySelector("#wkSubj").value.trim(),
        className: root.querySelector("#wkClass").value.trim(),
        room: root.querySelector("#wkRoom").value.trim(),
        locked: !!root.querySelector("#wkLock").checked
      };
      var clashes = S.conflictsForCandidate(item, st.wakaSchedule);
      if (clashes.length) {
        ui().toast("Bentrok 3-Arah Terdeteksi", clashes.join(" | "), "BENTROK");
        return;
      }
      ctx.editWakaId = null;
      S.mutate(function (s) {
        if (editId) s.wakaSchedule = s.wakaSchedule.map(function (x) { return x.id === editId ? item : x; });
        else s.wakaSchedule.push(item);
        if (s.wakaBell && Array.isArray(s.wakaBell.classesList) && s.wakaBell.classesList.indexOf(item.className) < 0) {
          s.wakaBell.classesList.push(item.className);
        }
      }, editId ? "Edit Jadwal Waka" : "Tambah Jadwal Waka", item.day + " JP " + item.period + " - " + item.teacher);
      ui().toast("Slot Jadwal Disimpan", item.day + " JP " + item.period + " (" + item.className + " • " + item.subject + ")", "JADWAL");
    });

    root.querySelectorAll("[data-edit-wk]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditWaka) return;
        var id = b.getAttribute("data-edit-wk");
        var w = st.wakaSchedule.find(function (x) { return x.id === id; });
        var u = ui();
        if (w && typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Slot Jadwal — " + w.day + " JP " + w.period,
            fields: [
              { id: "day", label: "Hari", type: "select", value: w.day, options: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] },
              { id: "period", label: "JP Ke-", type: "number", min: 1, max: 12, value: w.period },
              { id: "jp", label: "Jumlah JP", type: "number", min: 1, max: 6, value: w.jp || 1 },
              { id: "room", label: "Ruang / Lab", value: w.room || "" },
              { id: "teacher", label: "Guru Pengajar", value: w.teacher, required: true, full: true },
              { id: "subject", label: "Mata Pelajaran", value: w.subject, required: true },
              { id: "className", label: "Kelas / Rombel", value: w.className, required: true },
              { id: "locked", label: "Kunci Slot Auto-Solver", type: "checkbox", value: !!w.locked, checkLabel: "Kunci slot ini agar tidak dipindah oleh Auto-Solver", full: true }
            ],
            onSave: function (vals, setErr) {
              if (!vals.teacher || !vals.subject || !vals.className) {
                setErr("Guru, Mata Pelajaran, dan Kelas wajib diisi.");
                return false;
              }
              var cand = {
                id: w.id,
                day: vals.day || w.day,
                period: Math.min(12, Math.max(1, Number(vals.period) || 1)),
                jp: Math.min(6, Math.max(1, Number(vals.jp) || 1)),
                teacher: vals.teacher,
                subject: vals.subject,
                className: vals.className,
                room: vals.room || "",
                locked: !!vals.locked
              };
              var clashes = S.conflictsForCandidate(cand, S.getState().wakaSchedule);
              if (clashes.length) {
                setErr("BENTROK 3-ARAH: " + clashes.join("; "));
                return false;
              }
              S.mutate(function (s) {
                s.wakaSchedule = s.wakaSchedule.map(function (x) { return x.id === w.id ? cand : x; });
                if (s.wakaBell && Array.isArray(s.wakaBell.classesList) && s.wakaBell.classesList.indexOf(cand.className) < 0) {
                  s.wakaBell.classesList.push(cand.className);
                }
              }, "Edit Jadwal Waka", cand.day + " JP " + cand.period + " - " + cand.teacher);
              u.toast("Jadwal Diperbarui", cand.day + " JP " + cand.period + " • " + cand.className + " (" + cand.subject + ")", "TERSIMPAN");
            }
          });
        } else {
          ctx.editWakaId = id;
          ctx.render();
        }
      });
    });
    root.querySelectorAll("[data-lock-wk]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditWaka) return;
        var id = b.getAttribute("data-lock-wk");
        S.mutate(function (s) {
          var it = s.wakaSchedule.find(function (x) { return x.id === id; });
          if (it) it.locked = !it.locked;
        }, "Toggle Kunci Slot Jadwal", id);
      });
    });
    root.querySelectorAll("[data-del-wk]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditWaka) return;
        var id = b.getAttribute("data-del-wk");
        var w = st.wakaSchedule.find(function (x) { return x.id === id; });
        ui().confirm("Hapus Slot Jadwal", "Hapus slot " + (w ? (w.day + " JP " + w.period + " (" + w.subject + " • " + w.className + ")") : id) + "?", function () {
          S.mutate(function (s) { s.wakaSchedule = s.wakaSchedule.filter(function (x) { return x.id !== id; }); if (ctx.editWakaId === id) ctx.editWakaId = null; }, "Hapus Slot Jadwal", id);
          ui().toast("Slot Jadwal Dihapus", w ? (w.day + " JP " + w.period) : id, "HAPUS");
        }, "Hapus");
      });
    });

    var fDaySel = root.querySelector("#wkFilterDay");
    if (fDaySel) fDaySel.addEventListener("change", function () { ctx.wakaDayFilter = fDaySel.value; ctx.render(); });
    var fClsSel = root.querySelector("#wkFilterCls");
    if (fClsSel) fClsSel.addEventListener("change", function () { ctx.wakaClassFilter = fClsSel.value; ctx.render(); });
    var btnMyWk = root.querySelector("#btnWkMyTeacher");
    if (btnMyWk) btnMyWk.addEventListener("click", function () { ctx.wakaMyTeacherOnly = !ctx.wakaMyTeacherOnly; ctx.render(); });
    var btnGoEx = root.querySelector("#btnGoEx");
    if (btnGoEx) btnGoEx.addEventListener("click", function () { ctx.setSubTab("ekspor"); });

    var btnTpl = root.querySelector("#btnDlWkTpl");
    if (btnTpl) btnTpl.addEventListener("click", function () {
      S.downloadBlob("Template_Jadwal_aSc_SIM_Sekolah.csv", S.sampleWakaCsvTemplate(), "text/csv;charset=utf-8");
      ui().toast("Template Diunduh", "Template_Jadwal_aSc_SIM_Sekolah.csv siap diisi atau diimpor ulang.", "CSV");
    });

    var impInp = root.querySelector("#wkImportFile");
    if (impInp) impInp.addEventListener("change", function (e) {
      if (!canEditWaka) return;
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var isXlsx = /\.xlsx$/i.test(f.name);
      var r = new FileReader();
      r.onload = async function () {
        try {
          var res = isXlsx
            ? S.parseWakaScheduleRows(await S.readXlsxRowsFromArrayBuffer(r.result))
            : S.parseWakaScheduleCsv(String(r.result || ""));
          if (!res.entries.length) { ui().toast("Impor Jadwal Kosong", "Tidak ada baris jadwal yang terbaca. Pastikan kolom Hari, Jam, Kelas, Mapel, Guru sesuai.", "INFO"); return; }
          S.mutate(function (s) {
            s.wakaSchedule = s.wakaSchedule.concat(res.entries);
            res.entries.forEach(function (it) {
              if (s.wakaBell && Array.isArray(s.wakaBell.classesList) && s.wakaBell.classesList.indexOf(it.className) < 0) {
                s.wakaBell.classesList.push(it.className);
              }
            });
            if (typeof S.bindScheduleTeacherRefs === "function") S.bindScheduleTeacherRefs(s);
          }, "Impor Jadwal aSc/CSV", res.entries.length + " sesi diimpor (dilewati: " + res.skipped + ")");
          ui().toast("Impor Jadwal Berhasil", res.entries.length + " sesi jadwal masuk" + (res.skipped ? " (" + res.skipped + " dilewati)" : "") + ".", "IMPOR");
        } catch (err) { ui().toast("Gagal Impor Jadwal", err.message, "ERROR"); }
      };
      if (isXlsx) r.readAsArrayBuffer(f); else r.readAsText(f);
    });

    // Subtab Auto-Solver handlers
    var btnCancelLoad = root.querySelector("#btnCancelEditLoad");
    if (btnCancelLoad) btnCancelLoad.addEventListener("click", function () { ctx.editLoadId = null; ctx.render(); });

    var loadForm = root.querySelector("#loadForm");
    if (loadForm) loadForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canEditWaka) return;
      var editId = ctx.editLoadId;
      ctx.editLoadId = null;
      S.mutate(function (s) {
        if (!Array.isArray(s.wakaLoads)) s.wakaLoads = [];
        var tNm = root.querySelector("#ldTeacher").value.trim();
        var mGtk = typeof S.matchTeacherToStaff === "function" ? S.matchTeacherToStaff(tNm, "", "", s.staff) : null;
        var rec = {
          id: editId || S.uid("ld"),
          teacher: tNm,
          teacherStaffId: mGtk ? mGtk.id : "",
          teacherNip: mGtk ? (mGtk.nip || "") : "",
          subject: root.querySelector("#ldSubj").value.trim(),
          className: root.querySelector("#ldCls").value.trim(),
          room: root.querySelector("#ldRoom").value.trim(),
          totalJp: Math.min(20, Math.max(1, Number(root.querySelector("#ldTot").value) || 2)),
          blockSize: Math.min(4, Math.max(1, Number(root.querySelector("#ldBlk").value) || 2))
        };
        if (editId) s.wakaLoads = s.wakaLoads.map(function (x) { return x.id === editId ? rec : x; });
        else s.wakaLoads.push(rec);
      }, editId ? "Edit Beban Ajar" : "Tambah Beban Ajar");
    });

    root.querySelectorAll("[data-edit-load]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditWaka) return;
        var id = b.getAttribute("data-edit-load");
        var ld = (st.wakaLoads || []).find(function (x) { return x.id === id; });
        var u = ui();
        if (ld && typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Beban Ajar — " + ld.teacher,
            fields: [
              { id: "teacher", label: "Nama Guru", value: ld.teacher, required: true },
              { id: "subject", label: "Mata Pelajaran", value: ld.subject, required: true },
              { id: "className", label: "Kelas / Rombel", value: ld.className, required: true },
              { id: "room", label: "Ruang / Lab", value: ld.room || "" },
              { id: "totalJp", label: "Total JP / Minggu", type: "number", min: 1, max: 20, value: ld.totalJp || 4 },
              { id: "blockSize", label: "Ukuran Blok JP", type: "select", value: String(ld.blockSize || 2), options: [["1", "1 JP"], ["2", "2 JP"], ["3", "3 JP"], ["4", "4 JP"]] }
            ],
            onSave: function (vals, setErr) {
              if (!vals.teacher || !vals.subject || !vals.className) { setErr("Guru, Mapel, dan Kelas wajib diisi."); return false; }
              S.mutate(function (s) {
                s.wakaLoads = (s.wakaLoads || []).map(function (x) {
                  return x.id === id ? {
                    id: id, teacher: vals.teacher, subject: vals.subject, className: vals.className,
                    room: vals.room || "", totalJp: Math.min(20, Math.max(1, Number(vals.totalJp) || 2)),
                    blockSize: Math.min(4, Math.max(1, Number(vals.blockSize) || 2))
                  } : x;
                });
              }, "Edit Beban Ajar", vals.teacher);
              u.toast("Beban Ajar Diperbarui", vals.teacher + " • " + vals.subject + " (" + vals.totalJp + " JP)", "TERSIMPAN");
            }
          });
        } else {
          ctx.editLoadId = id;
          ctx.render();
        }
      });
    });
    root.querySelectorAll("[data-del-load]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditWaka) return;
        var id = b.getAttribute("data-del-load");
        var ld = (st.wakaLoads || []).find(function (x) { return x.id === id; });
        ui().confirm("Hapus Beban Mengajar", "Hapus beban ajar \"" + (ld ? ld.teacher + " — " + ld.subject + " (" + ld.className + ")" : id) + "\"?", function () {
          S.mutate(function (s) { s.wakaLoads = (s.wakaLoads || []).filter(function (x) { return x.id !== id; }); if (ctx.editLoadId === id) ctx.editLoadId = null; });
          ui().toast("Beban Dihapus", ld ? ld.teacher : id, "HAPUS");
        }, "Hapus");
      });
    });

    var btnPullLoads = root.querySelector("#btnPullLoads");
    if (btnPullLoads) btnPullLoads.addEventListener("click", function () {
      if (!canEditWaka) return;
      if (!st.wakaSchedule.length) { ui().toast("Jadwal Kosong", "Belum ada jadwal untuk ditarik menjadi daftar beban.", "INFO"); return; }
      var grp = {};
      st.wakaSchedule.forEach(function (w) {
        var k = w.teacher.toLowerCase() + "|" + w.subject.toLowerCase() + "|" + w.className.toLowerCase();
        if (!grp[k]) grp[k] = { id: S.uid("ld"), teacher: w.teacher, subject: w.subject, className: w.className, totalJp: 0, blockSize: Math.min(3, Math.max(1, Number(w.jp) || 2)), room: w.room || "" };
        grp[k].totalJp += Number(w.jp) || 1;
      });
      var list = Object.keys(grp).map(function (k) { return grp[k]; });
      S.mutate(function (s) { s.wakaLoads = list; }, "Tarik Beban dari Jadwal", list.length + " paket");
      ui().toast("Beban Ajar Ditarik", list.length + " paket beban berhasil ditarik dari jadwal eksisting.", "SINKRON");
    });

    var uaForm = root.querySelector("#uaForm");
    if (uaForm) uaForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canEditWaka) return;
      var tc = root.querySelector("#uaTeacher").value.trim();
      if (!tc) return;
      S.mutate(function (s) {
        if (!Array.isArray(s.wakaUnavailabilities)) s.wakaUnavailabilities = [];
        s.wakaUnavailabilities.push({ id: S.uid("ua"), teacher: tc, day: root.querySelector("#uaDay").value, period: Number(root.querySelector("#uaPer").value) || 0 });
      });
    });
    root.querySelectorAll("[data-del-ua]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditWaka) return;
        var id = b.getAttribute("data-del-ua");
        ui().confirm("Hapus Batasan Guru", "Hapus aturan jam tidak tersedia ini?", function () {
          S.mutate(function (s) { s.wakaUnavailabilities = (s.wakaUnavailabilities || []).filter(function (x) { return x.id !== id; }); });
        }, "Hapus");
      });
    });

    var btnRunSolver = root.querySelector("#btnRunAutoSolver");
    if (btnRunSolver) btnRunSolver.addEventListener("click", function () {
      if (!canEditWaka) return;
      var loads = st.wakaLoads || [];
      if (!loads.length) { ui().toast("Daftar Beban Kosong", "Tambahkan beban mengajar atau klik Tarik Beban dari Jadwal terlebih dahulu.", "INFO"); return; }
      var keepLocked = !!root.querySelector("#chkKeepLocked").checked;
      var res = S.solveWakaTimetable(loads, keepLocked);
      ctx.solverReport = { summary: res.placedBlocks + "/" + res.totalBlocks + " blok berhasil disusun (0 bentrok).", unplaced: res.unplacedLoads };
      S.mutate(function (s) {
        s.wakaSchedule = res.generatedEntries;
        res.generatedEntries.forEach(function (it) {
          if (s.wakaBell && Array.isArray(s.wakaBell.classesList) && s.wakaBell.classesList.indexOf(it.className) < 0) s.wakaBell.classesList.push(it.className);
        });
        if (typeof S.bindScheduleTeacherRefs === "function") S.bindScheduleTeacherRefs(s);
      }, "Jalankan Auto-Solver", ctx.solverReport.summary);
      ui().toast("Auto-Solver Selesai", ctx.solverReport.summary, "AUTO-SOLVER");
    });

    // Subtab Validasi JTM & Guru Pengganti
    var jtmLimitForm = root.querySelector("#jtmLimitForm");
    if (jtmLimitForm) jtmLimitForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canEditWaka) return;
      var minV = Math.min(48, Math.max(1, Number(root.querySelector("#jtmMinInp").value) || 24));
      var maxV = Math.max(minV, Number(root.querySelector("#jtmMaxInp").value) || 40);
      S.mutate(function (s) { s.wakaConfig = Object.assign({}, s.wakaConfig, { minJtm: minV, maxJtm: maxV }); }, "Ubah Ambang JTM", minV + "-" + maxV + " JP");
    });

    root.querySelectorAll("[data-wa-teacher]").forEach(function (b) {
      b.addEventListener("click", function () {
        var tName = b.getAttribute("data-wa-teacher");
        var sum = jtmSummaries.find(function (x) { return x.teacher === tName; });
        var rows = st.wakaSchedule.filter(function (w) { return w.teacher === tName; }).sort(function (a, b) { return a.period - b.period; });
        var msg = "*JADWAL MENGAJAR — " + (st.school.schoolName || "SIM Sekolah") + "*\nGuru: " + tName + " (" + (sum ? sum.totalJp : 0) + " JP/mgg)\n" +
          rows.map(function (r) { return "• " + r.day + " JP " + r.period + " (" + S.timeRangeForWakaEntry(r, wb) + "): " + r.subject + " - " + r.className + (r.room ? " [" + r.room + "]" : ""); }).join("\n");
        var phone = (sum && sum.phone ? sum.phone : "").replace(/\D/g, "").replace(/^0/, "62");
        window.open("https://wa.me/" + (phone || "628315882350") + "?text=" + encodeURIComponent(msg), "_blank");
      });
    });

    var subAbsDaySel = root.querySelector("#subAbsDaySel");
    if (subAbsDaySel) subAbsDaySel.addEventListener("change", function () { ctx.subAbsDay = subAbsDaySel.value; ctx.render(); });
    var subAbsTeacherSel = root.querySelector("#subAbsTeacherSel");
    if (subAbsTeacherSel) subAbsTeacherSel.addEventListener("change", function () { ctx.subAbsTeacher = subAbsTeacherSel.value; ctx.render(); });
    var subReasonInp = root.querySelector("#subReasonInp");
    if (subReasonInp) subReasonInp.addEventListener("input", function () { ctx.subReason = subReasonInp.value; });

    root.querySelectorAll("[data-assign-sub-slot]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditWaka) return;
        var sl = st.wakaSchedule.find(function (x) { return x.id === b.getAttribute("data-assign-sub-slot"); });
        var subT = b.getAttribute("data-sub-teacher");
        if (!sl || !subT) return;
        var tRange = S.timeRangeForWakaEntry(sl, wb);
        var reason = (root.querySelector("#subReasonInp") ? root.querySelector("#subReasonInp").value.trim() : "") || "Izin";
        var subMember = (st.staff || []).find(function (x) { return x.name.toLowerCase() === subT.toLowerCase(); });
        S.mutate(function (s) {
          if (!Array.isArray(s.substitutes)) s.substitutes = [];
          s.substitutes.unshift({
            id: S.uid("sub"), date: S.todayIso(), day: sl.day, periodLabel: "JP " + sl.period,
            timeRange: tRange, absentTeacher: sl.teacher, reason: reason,
            substituteTeacher: subT, substituteStaffId: subMember ? subMember.id : "", subject: sl.subject, className: sl.className, jp: sl.jp
          });
        }, "Tugaskan Guru Pengganti", sl.teacher + " -> " + subT + " (" + sl.className + ")");
        var stMember = subMember;
        var phone = (stMember && stMember.phone ? stMember.phone : "").replace(/\D/g, "").replace(/^0/, "62");
        var msg = "*PENUGASAN GURU PENGGANTI — " + (st.school.schoolName || "SIM Sekolah") + "*\nYth. " + subT + ", mohon menggantikan " + sl.teacher + " (" + reason + ").\nHari/Jam: " + sl.day + " JP " + sl.period + " (" + tRange + ")\nKelas/Mapel: " + sl.className + " - " + sl.subject + " (" + sl.jp + " JP).";
        window.open("https://wa.me/" + (phone || "628315882350") + "?text=" + encodeURIComponent(msg), "_blank");
      });
    });

    var btnCancelSub = root.querySelector("#btnCancelEditSub");
    if (btnCancelSub) btnCancelSub.addEventListener("click", function () { ctx.editSubId = null; ctx.render(); });
    var editSubForm = root.querySelector("#editSubForm");
    if (editSubForm) editSubForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var id = ctx.editSubId;
      ctx.editSubId = null;
      S.mutate(function (s) {
        s.substitutes = (s.substitutes || []).map(function (x) {
          return x.id === id ? Object.assign({}, x, { substituteTeacher: root.querySelector("#esSubT").value.trim(), reason: root.querySelector("#esReason").value.trim() }) : x;
        });
      }, "Edit Catatan Pengganti", id);
    });
    root.querySelectorAll("[data-edit-sub]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditWaka) return;
        var id = b.getAttribute("data-edit-sub");
        var sb = (st.substitutes || []).find(function (x) { return x.id === id; });
        var u = ui();
        if (sb && typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Penugasan Guru Pengganti — " + sb.absentTeacher,
            fields: [
              { id: "substituteTeacher", label: "Nama Guru Pengganti", value: sb.substituteTeacher, required: true, full: true },
              { id: "reason", label: "Alasan Izin / Cuti", value: sb.reason || "", full: true },
              { id: "subject", label: "Mata Pelajaran", value: sb.subject },
              { id: "className", label: "Kelas", value: sb.className }
            ],
            onSave: function (vals, setErr) {
              if (!vals.substituteTeacher) { setErr("Nama guru pengganti wajib diisi."); return false; }
              S.mutate(function (s) {
                s.substitutes = (s.substitutes || []).map(function (x) {
                  return x.id === id ? Object.assign({}, x, {
                    substituteTeacher: vals.substituteTeacher,
                    reason: vals.reason || "",
                    subject: vals.subject || x.subject,
                    className: vals.className || x.className
                  }) : x;
                });
              }, "Edit Catatan Pengganti", vals.substituteTeacher);
              u.toast("Penugasan Pengganti Diperbarui", sb.absentTeacher + " -> " + vals.substituteTeacher, "TERSIMPAN");
            }
          });
        } else {
          ctx.editSubId = id;
          ctx.render();
        }
      });
    });
    root.querySelectorAll("[data-del-sub]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditWaka) return;
        var id = b.getAttribute("data-del-sub");
        ui().confirm("Hapus Guru Pengganti", "Hapus catatan penugasan guru pengganti ini?", function () {
          S.mutate(function (s) { s.substitutes = (s.substitutes || []).filter(function (x) { return x.id !== id; }); });
          ui().toast("Catatan Pengganti Dihapus", "Data penugasan dihapus.", "HAPUS");
        }, "Hapus");
      });
    });

    // Subtab Ekspor Excel .xlsx & SK JTM PDF Resmi
    var btnXlsx = root.querySelector("#btnExportWakaXlsx");
    if (btnXlsx) btnXlsx.addEventListener("click", function () { S.exportWakaXlsx(); });

    root.querySelector("#btnExportWakaIcs")?.addEventListener("click", function () {
      if (global.SimMenuAddons && typeof global.SimMenuAddons.exportWakaIcs === "function") {
        global.SimMenuAddons.exportWakaIcs("");
      }
    });
    var btnMasterPdf = root.querySelector("#btnPrintMasterPdf");
    if (btnMasterPdf) btnMasterPdf.addEventListener("click", function () {
      var tbl = '<h4>1. Distribusi Jadwal Pelajaran Resmi</h4><table class="rpt"><thead><tr><th>Hari</th><th>JP &amp; Waktu</th><th>Kelas</th><th>Mapel</th><th>Guru</th><th>Ruang</th></tr></thead><tbody>' +
        st.wakaSchedule.map(function (w) { return '<tr><td>' + S.esc(w.day) + '</td><td>JP ' + w.period + ' (' + S.esc(S.timeRangeForWakaEntry(w, wb)) + ')</td><td>' + S.esc(w.className) + '</td><td>' + S.esc(w.subject) + '</td><td>' + S.esc(w.teacher) + '</td><td>' + S.esc(w.room || "-") + '</td></tr>'; }).join("") +
        '</tbody></table>';
      S.openPrintReport({ title: "Jadwal Pelajaran Induk & Preset Bel Resmi", docType: "WAKA AKADEMIK", landscape: true, qrPayload: "SIMSEKOLAH|ARSIP:JADWAL|NPSN:" + (st.school.npsn || "-"), bodyHtml: tbl });
    });

    var skForm = root.querySelector("#skJtmForm");
    if (skForm) skForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var skNo = root.querySelector("#skNumInp").value.trim() || "400.3.5/001/SK-JTM/2026";
      var skDt = root.querySelector("#skDateInp").value || S.todayIso();
      if (canEditWaka) S.mutate(function (s) { s.wakaConfig = Object.assign({}, s.wakaConfig, { skNumber: skNo }); }, "Cetak SK JTM PDF", skNo);
      var minJ = Number(cfg.minJtm) || 24, maxJ = Number(cfg.maxJtm) || 40;
      var body = '<div style="text-align:center;line-height:1.35;margin-bottom:10px;">' +
        '<div style="font-weight:800;">KEPUTUSAN KEPALA ' + S.esc((st.school.schoolName || "SATUAN PENDIDIKAN").toUpperCase()) + '</div>' +
        '<div><strong>Nomor: ' + S.esc(skNo) + '</strong></div>' +
        '<div style="margin-top:6px;font-weight:700;">TENTANG</div>' +
        '<div style="font-weight:800;">PEMBAGIAN TUGAS MENGAJAR GURU TAHUN PELAJARAN ' + S.esc(st.school.academicYear || "2026/2027") + '</div></div>' +
        '<p style="text-align:justify;"><strong>Menimbang:</strong> Bahwa untuk kelancaran proses pembelajaran di ' + S.esc(st.school.schoolName || "Satuan Pendidikan") + ' Tahun Pelajaran ' + S.esc(st.school.academicYear || "2026/2027") + ', perlu menetapkan Pembagian Tugas Mengajar Guru.<br>' +
        '<strong>Mengingat:</strong> 1. UU No. 20 Tahun 2003 tentang Sisdiknas; 2. Permendikdasmen Kurikulum &amp; Standar Proses Tahun 2025; 3. Keputusan BSKAP Capaian Pembelajaran Tahun 2025.<br>' +
        '<strong>Memutuskan / Menetapkan:</strong> Menugaskan guru di bawah ini melaksanakan pembelajaran sesuai beban JTM standar (' + minJ + '–' + maxJ + ' JP/minggu) terhitung tanggal ' + S.esc(skDt) + '.</p>' +
        '<table class="rpt"><thead><tr><th>No</th><th>Nama Guru</th><th>NIP</th><th>Mapel Diampu</th><th>Kelas / Rombel</th><th>Total JTM</th><th>Status</th></tr></thead><tbody>' +
        jtmSummaries.map(function (t, i) {
          var stLbl = t.totalJp >= minJ && t.totalJp <= maxJ ? "Ideal" : t.totalJp > maxJ ? "Kelebihan" : "Kurang";
          return '<tr><td>' + (i + 1) + '</td><td><strong>' + S.esc(t.teacher) + '</strong></td><td>' + S.esc(t.nip || "-") + '</td><td>' + S.esc(t.subjects.join(", ")) + '</td><td>' + S.esc(t.classes.join(", ")) + '</td><td><strong>' + t.totalJp + ' JP</strong></td><td>' + stLbl + '</td></tr>';
        }).join("") +
        '<tr><td colspan="5"><strong>TOTAL JTM KESELURUHAN</strong></td><td><strong>' + jtmSummaries.reduce(function (a, b) { return a + b.totalJp; }, 0) + ' JP</strong></td><td><strong>' + jtmSummaries.length + ' Guru</strong></td></tr>' +
        '</tbody></table>';
      S.openPrintReport({ title: "Surat Keputusan Pembagian Tugas Mengajar (SK JTM)", docType: "SK KEPALA SEKOLAH", approvalKey: "sk_jtm", qrPayload: "SIMSEKOLAH|ARSIP:SK_JTM|NO:" + skNo + "|NPSN:" + (st.school.npsn || "-"), bodyHtml: body });
    });
  };

  // =========================================================================
  // 8. DIREKTORI GTK, SURAT RESMI & E-DISPOSISI, KAS BOS & SARPRAS (TU)
  // =========================================================================
  OpsModules.tu_ops = function (root, ctx) {
    var S = getStore();
    var st = S.getState();
    var sub = ctx.subTab || "gtk";
    var canManageGtk = S.canRole("manageGtk");
    var canManageTuOps = S.canRole("manageTuOps");
    var bosAppr = S.getApprovalStatus("bos");

    var html = '<div class="ws-subtabs">' +
      '<button type="button" class="ws-subtab ' + (sub === "gtk" ? "is-active" : "") + '" data-sub="gtk">Direktori GTK &amp; Tendik</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "surat" ? "is-active" : "") + '" data-sub="surat">E-Disposisi &amp; Surat Resmi</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "bos" ? "is-active" : "") + '" data-sub="bos">Keuangan Kas BOS &amp; Kuitansi</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "pip" ? "is-active" : "") + '" data-sub="pip">Laporan PIP &amp; Berkas</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "sarpras" ? "is-active" : "") + '" data-sub="sarpras">Sarpras &amp; Inventaris</button>' +
      '</div>' +
      (sub === "gtk" && !canManageGtk ? authorityBannerHtml(S.roleDisplayLabel(), "Penambahan, impor, edit &amp; hapus <strong>Direktori GTK</strong> hanya dapat dilakukan oleh <strong>Admin Lembaga</strong>. Guru masih dapat menekan <em>Jadikan Aktif</em> pada nama sendiri untuk tanda tangan perangkat.") : "") +
      (sub !== "gtk" && sub !== "pip" && !canManageTuOps ? authorityBannerHtml(S.roleDisplayLabel(), "Pengelolaan surat, transaksi BKU BOS &amp; inventaris Sarpras dilakukan oleh <strong>Admin Lembaga</strong> atau <strong>TAS / Tata Usaha</strong>. Anda tetap dapat mencetak PDF &amp; ekspor CSV.") : "") +
      (sub === "bos" && bosAppr && bosAppr.approved ? '<div class="sub-card" style="margin-bottom:10px;border-color:var(--ok);"><strong>BKU BOS Disahkan Kepala Sekolah:</strong> ' + S.esc(bosAppr.by || "Kepala Sekolah") + ' (' + S.esc(bosAppr.date || "-") + ') &bull; Kode <code>' + S.esc(bosAppr.code || "-") + '</code></div>' : "");

    if (sub === "surat") {
      html += '<div id="suratResmiHost"><div class="sub-card">Menyiapkan modul Persuratan Resmi Nasional &amp; E-Disposisi...</div></div>';
    } else if (sub === "pip") {
      var pipUrlLapor = (typeof global.location !== "undefined" && /^https?:/i.test(global.location.protocol || ""))
        ? (global.location.origin + String(global.location.pathname || "/").replace(/[^/]+$/, "") + "pip/index.html?mode=lapor")
        : "https://sim-sekolah-pro.vercel.app/pip/index.html?mode=lapor";
      html += '<div class="panel-card" style="margin-bottom:12px;">' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">' +
          '<div><span class="badge badge-ok" style="margin-bottom:4px;">TERINTEGRASI EX-28. LAPORAN PIP</span>' +
          '<h4 style="margin:0;">Pusat Laporan &amp; Administrasi PIP (SIM-PIP Terpadu)</h4>' +
          '<p class="muted-note" style="margin:4px 0 0;">Menyatukan seluruh fitur <strong>28. LAPORAN PIP</strong>: pembukuan penggunaan dana Anti-Temuan Monev, 4 foto pencairan/nota/barang, KTP Ayah &amp; Ibu (atas-bawah), KK, Akta Lahir, SK Aktivasi SimPel, serta ekspor PDF/ZIP, Word (.docx) &amp; Excel (.xlsx).</p></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
            '<a class="btn-primary btn-sm" href="pip/index.html" target="_blank" rel="noopener noreferrer">Buka Dashboard Operator PIP (PIN) &#8599;</a>' +
            '<a class="btn-outline btn-sm" href="pip/index.html?mode=lapor" target="_blank" rel="noopener noreferrer">Buka Portal Lapor Siswa &#8599;</a>' +
            '<a class="btn-outline btn-sm" href="https://pip.kemendikdasmen.go.id/" target="_blank" rel="noopener noreferrer">SIPINTAR PIP &#8599;</a>' +
          '</div>' +
        '</div>' +
        '<div class="grid-3" style="margin-top:12px;">' +
          '<div class="sub-card"><strong>1. SK &amp; Aktivasi Rekening</strong><br><small>SK Penerima PIP, Surat Keterangan Aktivasi SimPel (BRI/BNI/BSI), Tanda Terima Bank &amp; SK Tim.</small></div>' +
          '<div class="sub-card"><strong>2. Pembukuan &amp; 4 Foto Laporan</strong><br><small>Rincian belanja (otomatis hitung saldo), foto pegang uang + ATM/tabungan, struk, nota &amp; barang.</small></div>' +
          '<div class="sub-card"><strong>3. Berkas Pendukung Melekat</strong><br><small>KTP Ayah &amp; Ibu (tersusun atas–bawah otomatis), Kartu Keluarga (KK), Akta Lahir &amp; TTD Wali.</small></div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:center;">' +
          '<button type="button" class="btn-outline btn-sm" id="btnCopyPipPortalLink">Salin Link Portal Lapor PIP Siswa</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnPipOpenSuratSimpel">Buat Surat Keterangan SimPel / Pencairan</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnTogglePipFrame">' + (ctx.showPipFrame ? "Sembunyikan Frame" : "Tampilkan Modul PIP di Sini") + '</button>' +
        '</div>' +
        '<div class="sub-card" style="margin-top:10px;font-size:0.78rem;border-color:var(--warn);"><strong>Catatan Privasi &amp; Data 55 Penerima:</strong> Demi keamanan data pribadi siswa (repo GitHub bersifat publik), daftar awal 55 siswa dikosongkan. Gunakan tombol <em>Impor Excel/CSV</em> atau <em>Restore Backup JSON</em> di dalam aplikasi SIM-PIP untuk memasukkan data penerima secara lokal / ke Google Drive sekolah sendiri (<code>pip/gas-receiver/Code.gs</code>).</div>' +
        '<div id="pipLinkValueBox" style="display:none;margin-top:6px;font-size:0.76rem;color:var(--text-muted);">Link Siswa: <code>' + S.esc(pipUrlLapor) + '</code></div>' +
      '</div>' +
      (ctx.showPipFrame ? '<div class="panel-card" style="padding:8px;"><iframe src="pip/index.html" title="SIM-PIP Terpadu" style="width:100%;height:760px;border:1px solid var(--border);border-radius:12px;background:#fff;"></iframe></div>' : '');
    } else if (sub === "bos") {
      var editFin = ctx.editFinId ? st.financeEntries.find(function (x) { return x.id === ctx.editFinId; }) : null;
      if (ctx.editFinId && !editFin) ctx.editFinId = null;
      var masuk = st.financeEntries.filter(function (f) { return f.type === "MASUK"; }).reduce(function (a, b) { return a + Number(b.amount || 0); }, 0);
      var keluar = st.financeEntries.filter(function (f) { return f.type === "KELUAR"; }).reduce(function (a, b) { return a + Number(b.amount || 0); }, 0);
      html += '<div class="grid-kpi">' +
        '<div class="kpi-box"><div class="kpi-label">Total Pemasukan</div><div class="kpi-val">' + S.formatRupiah(masuk) + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Total Pengeluaran</div><div class="kpi-val">' + S.formatRupiah(keluar) + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Saldo Kas BOS/Komite</div><div class="kpi-val">' + S.formatRupiah(masuk - keluar) + '</div></div>' +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;margin-bottom:8px;"><button type="button" class="btn-outline btn-sm" id="btnOpenBosRecap">Rekap Kas BOS (.xlsx) &amp; Alarm Saldo</button></div>' +
        '<form id="finForm" class="sub-card ' + (editFin ? "edit-form-active" : "") + '" style="margin-bottom:12px;">' +
        (editFin ? '<div class="edit-banner"><span>Mengedit Transaksi Kas BOS: ' + S.esc(editFin.desc) + '</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditFin">Batal Edit</button></div>' : "") +
        '<h4>' + (editFin ? "Edit Transaksi BKU" : "Catat Transaksi BKU &amp; Cetak Kuitansi Terbilang") + '</h4>' +
        '<div class="grid-3">' +
        '<select id="fType" class="select"><option value="MASUK" ' + (editFin && editFin.type === "MASUK" ? "selected" : "") + '>Pemasukan (+)</option><option value="KELUAR" ' + (editFin && editFin.type === "KELUAR" ? "selected" : "") + '>Pengeluaran (-)</option></select>' +
        '<input id="fCat" class="input" value="' + S.esc(editFin ? editFin.category : "Dana BOS") + '" placeholder="Kategori" />' +
        '<input id="fAmt" type="number" class="input" required value="' + (editFin ? editFin.amount : "") + '" placeholder="Nominal (Rp)" min="1" />' +
        '</div><div class="grid-2" style="margin-top:8px;">' +
        '<input id="fDesc" class="input" required value="' + S.esc(editFin ? editFin.desc : "") + '" placeholder="Uraian transaksi..." />' +
        '<input id="fParty" class="input" value="' + S.esc(editFin ? editFin.party : "") + '" placeholder="Penyetor / Penerima" />' +
        '</div><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">' +
        '<button type="submit" class="btn-primary btn-sm">' + ico(editFin ? "checkCircle" : "plus", 14) + (editFin ? " Simpan Perubahan Transaksi" : " Simpan Transaksi") + '</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPrintBku">' + ico("printer", 14) + ' Cetak Laporan BKU PDF</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnExportBkuCsv">Ekspor CSV BKU</button>' +
        '</div></form>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Uraian &amp; Pihak</th><th>Nominal</th><th>Aksi</th></tr></thead><tbody>' +
        st.financeEntries.map(function (f) {
          return '<tr><td>' + S.esc(f.date) + '</td><td><strong>' + S.esc(f.desc) + '</strong><br><small>' + S.esc(f.category + " • " + (f.party || "-")) + '</small></td>' +
            '<td style="font-weight:700;color:' + (f.type === "MASUK" ? "var(--ok)" : "var(--danger)") + '">' + (f.type === "MASUK" ? "+ " : "- ") + S.formatRupiah(f.amount) + '</td>' +
            '<td><div class="action-row"><button type="button" class="btn-outline btn-sm" data-kuitansi="' + S.esc(f.id) + '">Kuitansi PDF</button>' +
            '<button type="button" class="btn-outline btn-sm" data-edit-fin="' + S.esc(f.id) + '">' + ico("edit", 13) + ' Edit</button>' +
            '<button type="button" class="btn-danger btn-sm" data-del-fin="' + S.esc(f.id) + '">' + ico("trash", 13) + ' Hapus</button></div></td></tr>';
        }).join("") + '</tbody></table></div>';
    } else if (sub === "sarpras") {
      var editSr = ctx.editSrId ? st.sarpras.find(function (x) { return x.id === ctx.editSrId; }) : null;
      if (ctx.editSrId && !editSr) ctx.editSrId = null;
      html += '<form id="sarForm" class="sub-card ' + (editSr ? "edit-form-active" : "") + '" style="margin-bottom:12px;">' +
        (editSr ? '<div class="edit-banner"><span>Mengedit Sarpras: ' + S.esc(editSr.name) + '</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditSr">Batal Edit</button></div>' : "") +
        '<h4>' + (editSr ? "Edit Inventaris Sarpras" : "Inventaris Sarana &amp; Prasarana Sekolah") + '</h4>' +
        '<div class="grid-3">' +
        '<input id="srName" class="input" required value="' + S.esc(editSr ? editSr.name : "") + '" placeholder="Nama Barang / Ruang" />' +
        '<input id="srQty" type="number" class="input" value="' + (editSr ? editSr.qty : 1) + '" min="1" />' +
        '<select id="srCond" class="select">' + ["Baik", "Rusak Ringan", "Rusak Berat"].map(function (c) { return '<option ' + (editSr && editSr.cond === c ? "selected" : "") + '>' + c + '</option>'; }).join("") + '</select>' +
        '</div><div style="display:flex;gap:8px;margin-top:8px;">' +
        '<button type="submit" class="btn-primary btn-sm">' + ico(editSr ? "checkCircle" : "plus", 14) + (editSr ? " Simpan Perubahan" : " Tambah Inventaris") + '</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPrintSarpras">Cetak Laporan Sarpras PDF</button>' +
        '</div></form>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Barang / Aset</th><th>Jumlah</th><th>Kondisi</th><th>Aksi</th></tr></thead><tbody>' +
        (st.sarpras.length ? st.sarpras.map(function (sr) {
          return '<tr><td><strong>' + S.esc(sr.name) + '</strong></td><td>' + sr.qty + '</td><td>' + S.esc(sr.cond) + '</td>' +
            '<td><div class="action-row"><button type="button" class="btn-outline btn-sm" data-edit-sr="' + S.esc(sr.id) + '">' + ico("edit", 13) + ' Edit</button>' +
            '<button type="button" class="btn-danger btn-sm" data-del-sr="' + S.esc(sr.id) + '">' + ico("trash", 13) + ' Hapus</button></div></td></tr>';
        }).join("") : '<tr><td colspan="4" style="text-align:center;padding:16px;">Belum ada data sarpras.</td></tr>') + '</tbody></table></div>';
    } else {
      var editGtk = ctx.editGtkId ? st.staff.find(function (x) { return x.id === ctx.editGtkId; }) : null;
      if (ctx.editGtkId && !editGtk) ctx.editGtkId = null;
      var gtkReadyFilter = String(ctx.gtkReadyFilter || "ALL");
      var gFresh = 0, gStale = 0, gMissing = 0;
      st.staff.forEach(function (g) {
        var gi = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(g.phone, g.phoneUpdatedAt) : { status: g.phone ? "fresh" : "missing" };
        if (gi.status === "fresh") gFresh++;
        else if (gi.status === "stale") gStale++;
        else gMissing++;
      });
      var gPct = Math.round(((gFresh + gStale) / (st.staff.length || 1)) * 100);
      var filteredStaff = st.staff.filter(function (g) {
        var gi = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(g.phone, g.phoneUpdatedAt) : { status: g.phone ? "fresh" : "missing" };
        if (gtkReadyFilter === "NO_WA") return gi.status === "missing";
        if (gtkReadyFilter === "STALE_WA") return gi.status === "stale";
        if (gtkReadyFilter === "FRESH_WA") return gi.status === "fresh";
        return true;
      });
      html += '<form id="gtkForm" class="sub-card ' + (editGtk ? "edit-form-active" : "") + '" style="margin-bottom:12px;">' +
        (editGtk ? '<div class="edit-banner"><span>Mengedit Data GTK: ' + S.esc(editGtk.name) + '</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditGtk">Batal Edit</button></div>' : "") +
        '<h4>' + (editGtk ? "Edit Data Guru, Wali Kelas &amp; Tendik" : "Direktori Guru, Wali Kelas &amp; Tendik (GTK)") + '</h4>' +
        '<div class="grid-3">' +
        '<input id="gName" class="input" required value="' + S.esc(editGtk ? editGtk.name : "") + '" placeholder="Nama & Gelar" />' +
        '<input id="gNip" class="input" value="' + S.esc(editGtk ? editGtk.nip : "") + '" placeholder="NIP / NUPTK" />' +
        '<select id="gRole" class="select">' + ["Guru Mapel", "Wali Kelas", "Kepala Sekolah", "TAS / Tendik"].map(function (r) { return '<option ' + (editGtk && editGtk.role === r ? "selected" : "") + '>' + r + '</option>'; }).join("") + '</select>' +
        '<input id="gSubj" class="input" value="' + S.esc(editGtk ? editGtk.subject : "") + '" placeholder="Mapel / Unit" />' +
        '<input id="gWali" class="input" value="' + S.esc(editGtk ? editGtk.classWali : "") + '" placeholder="Wali Kelas (mis VII-A)" />' +
        '<input id="gPhone" class="input" required value="' + S.esc(editGtk ? editGtk.phone : "") + '" placeholder="No. WA Aktif (+628xxxxxxxxxx)" />' +
        '</div><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">' +
        '<button type="submit" class="btn-primary btn-sm">' + ico(editGtk ? "checkCircle" : "plus", 14) + (editGtk ? " Simpan Perubahan GTK" : " Simpan GTK") + '</button>' +
        '</div></form>' +
        '<div class="sub-card import-toolbar-card">' +
        '<div class="import-toolbar-group">' +
        '<strong style="font-size:0.8rem;">Impor / Ekspor GTK:</strong>' +
        '<select id="gtkImportMode" class="select" style="width:155px;" title="Mode impor GTK"><option value="append">Impor: Tambah Baru</option><option value="replace">Impor: Ganti Semua</option></select>' +
        '<label class="btn-outline btn-sm" style="cursor:pointer;">' + ico("upload", 14) + ' Impor GTK CSV/XLSX<input type="file" id="gtkCsvInput" accept=".csv,.tsv,.txt,.xlsx" style="display:none;" /></label>' +
        '<button type="button" class="btn-outline btn-sm" id="btnDlGtkTpl">Template CSV</button>' +
        '</div><div class="import-toolbar-group">' +
        '<button type="button" class="btn-outline btn-sm" id="btnExportGtkCsv">Ekspor CSV GTK</button>' +
        '<button type="button" class="btn-primary btn-sm" id="btnOpenStaffAttRecap">' + ico("camera", 14) + ' Presensi QR Guru</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnZipGtkQr" title="Unduh semua QR Code PNG HD GTK dalam 1 file ZIP">ZIP QR GTK</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnGtkStickerQr" title="Cetak Stiker QR GTK 3x8 (24 stiker/A4)">Stiker GTK (3&times;8)</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPrintGtkCards">' + ico("idCard", 14) + ' Cetak Kartu Pegawai QR PDF</button>' +
        '</div></div>' +
        '<div id="gtkReadinessStrip" class="sub-card" style="margin-bottom:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;font-size:0.8rem;">' +
        '<div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;">' +
        '<strong>Kelengkapan WA GTK:</strong>' +
        '<span class="badge badge-ok">Terisi: ' + gPct + '% (' + (gFresh + gStale) + '/' + st.staff.length + ')</span>' +
        '<span class="badge" style="background:rgba(220,38,38,0.12);color:var(--danger);cursor:pointer;" data-gtk-qready="NO_WA">Belum WA: ' + gMissing + '</span>' +
        '<span class="badge badge-warn" style="cursor:pointer;" data-gtk-qready="STALE_WA">Konfirmasi &gt;6 Bln: ' + gStale + '</span>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
        '<select id="gtkReadyFilter" class="select" style="width:190px;">' +
        '<option value="ALL"' + (gtkReadyFilter === "ALL" ? " selected" : "") + '>Semua GTK (' + st.staff.length + ')</option>' +
        '<option value="NO_WA"' + (gtkReadyFilter === "NO_WA" ? " selected" : "") + '>Belum Ada No. WA (' + gMissing + ')</option>' +
        '<option value="STALE_WA"' + (gtkReadyFilter === "STALE_WA" ? " selected" : "") + '>Perlu Konfirmasi &gt;6 Bln (' + gStale + ')</option>' +
        '<option value="FRESH_WA"' + (gtkReadyFilter === "FRESH_WA" ? " selected" : "") + '>WA Aktif Terbaru (' + gFresh + ')</option>' +
        '</select>' +
        '<button type="button" class="btn-outline btn-sm" id="btnExportGtkIncompleteCsv">Ekspor Belum Lengkap</button>' +
        '</div></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Nama &amp; NIP</th><th>Peran</th><th>Mapel / Wali</th><th>No. WA Aktif</th><th>Aksi</th></tr></thead><tbody>' +
        (filteredStaff.length ? filteredStaff.map(function (g) {
          var gi = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(g.phone, g.phoneUpdatedAt) : { status: g.phone ? "fresh" : "missing", waMeDigits: "", updatedAt: g.phoneUpdatedAt || "" };
          var badgeHtml = gi.status === "fresh"
            ? '<span class="badge badge-ok">WA Aktif' + (g.phoneUpdatedAt ? ' • ' + S.esc(g.phoneUpdatedAt) : '') + '</span>'
            : (gi.status === "stale"
              ? '<span class="badge badge-warn">Konfirmasi &gt;6 bln</span>'
              : '<span class="badge" style="background:rgba(220,38,38,0.12);color:var(--danger);">WA Belum Lengkap</span>');
          var tesGtk = gi.waMeDigits
            ? ' <a href="https://wa.me/' + S.esc(gi.waMeDigits) + '?text=' + encodeURIComponent("Halo Bapak/Ibu " + g.name + ", tes konfirmasi No. WhatsApp aktif SIM Sekolah Pro.") + '" target="_blank" rel="noopener noreferrer" style="font-size:0.7rem;font-weight:700;color:var(--accent);text-decoration:underline;">Tes WA</a>'
            : '';
          return '<tr><td><strong>' + S.esc(g.name) + '</strong><br><small>NIP: ' + S.esc(g.nip || "-") + '</small></td>' +
            '<td><span class="badge">' + S.esc(g.role) + '</span></td><td>' + S.esc(g.subject || "-") + ' • Wali: ' + S.esc(g.classWali || "-") + '</td>' +
            '<td><strong>' + S.esc(g.phone || "-") + '</strong>' + tesGtk + '<br>' + badgeHtml + '</td>' +
            '<td><div class="action-row">' +
            '<button type="button" class="btn-outline btn-sm" data-activate-gtk="' + S.esc(g.id) + '">Jadikan Aktif</button>' +
            '<button type="button" class="btn-outline btn-sm" data-card-gtk="' + S.esc(g.id) + '" title="Cetak ulang 1 Kartu Pegawai GTK QR ukuran KTP">Kartu</button>' +
            '<button type="button" class="btn-outline btn-sm" data-qr-png-gtk="' + S.esc(g.id) + '" title="Unduh QR Code PNG HD (600x680)">QR PNG</button>' +
            '<button type="button" class="btn-outline btn-sm" data-qr-wa-gtk="' + S.esc(g.id) + '" title="Kirim kartu QR ke WhatsApp GTK">QR WA</button>' +
            '<button type="button" class="btn-outline btn-sm" data-edit-gtk="' + S.esc(g.id) + '">' + ico("edit", 13) + ' Edit</button>' +
            '<button type="button" class="btn-danger btn-sm" data-del-gtk="' + S.esc(g.id) + '">' + ico("trash", 13) + ' Hapus</button>' +
            '</div></td></tr>';
        }).join("") : '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:16px;">Tidak ada data GTK yang cocok dengan filter.</td></tr>') + '</tbody></table></div>';
    }

    root.innerHTML = html;

    var btnCopyPip = root.querySelector("#btnCopyPipPortalLink");
    if (btnCopyPip) btnCopyPip.addEventListener("click", function () {
      var pipUrl = (typeof global.location !== "undefined" && /^https?:/i.test(global.location.protocol || ""))
        ? (global.location.origin + String(global.location.pathname || "/").replace(/[^/]+$/, "") + "pip/index.html?mode=lapor")
        : "https://sim-sekolah-pro.vercel.app/pip/index.html?mode=lapor";
      if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === "function") {
        global.navigator.clipboard.writeText(pipUrl).catch(function () {});
      }
      var vb = root.querySelector("#pipLinkValueBox");
      if (vb) vb.style.display = "block";
      ui().toast("Link PIP Disalin", "Link Portal Lapor PIP Siswa siap dibagikan ke grup WA orang tua penerima PIP.", "PIP");
    });
    var btnPipSurat = root.querySelector("#btnPipOpenSuratSimpel");
    if (btnPipSurat) btnPipSurat.addEventListener("click", function () { ctx.setSubTab("surat"); });
    var btnTogPip = root.querySelector("#btnTogglePipFrame");
    if (btnTogPip) btnTogPip.addEventListener("click", function () { ctx.showPipFrame = !ctx.showPipFrame; ctx.render(); });

    if (sub === "surat" && global.SimSuratResmi) {
      var srHost = root.querySelector("#suratResmiHost");
      var srPre = ctx.suratPrefill || null;
      ctx.suratPrefill = null;
      global.SimSuratResmi.mount(srHost, { store: S, hostCtx: ctx, prefill: srPre });
    }

    if (sub === "gtk" && !canManageGtk) {
      lockControls(root, [
        "#gtkForm input, #gtkForm select, #gtkForm button[type='submit']",
        "#gtkCsvInput",
        "[data-edit-gtk], [data-del-gtk]"
      ]);
    }
    if (sub !== "gtk" && !canManageTuOps) {
      lockControls(root, [
        "#btnNextMailNo",
        "#dispForm input, #dispForm select, #dispForm button[type='submit']",
        "[data-adv-disp], [data-edit-disp], [data-del-disp]",
        "#finForm input, #finForm select, #finForm button[type='submit']",
        "[data-edit-fin], [data-del-fin]",
        "#sarForm input, #sarForm select, #sarForm button[type='submit']",
        "[data-edit-sr], [data-del-sr]"
      ]);
    }

    root.querySelectorAll("[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-sub")); });
    });

    var btnCancelGtk = root.querySelector("#btnCancelEditGtk");
    if (btnCancelGtk) btnCancelGtk.addEventListener("click", function () { ctx.editGtkId = null; ctx.render(); });

    var gtkForm = root.querySelector("#gtkForm");
    if (gtkForm) gtkForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canManageGtk) { ui().toast("Akses Dibatasi", "Data GTK hanya dapat dikelola oleh Admin Lembaga.", "OTORITAS"); return; }
      var rawPhone = root.querySelector("#gPhone").value.trim();
      if (typeof S.isValidWaNumber === "function" && !S.isValidWaNumber(rawPhone)) {
        ui().toast("No. WA Guru Belum Lengkap", "Masukkan No. WhatsApp aktif (10–15 digit awalan 08/62) sebelum menyimpan GTK.", "VALIDASI");
        return;
      }
      var normPhone = typeof S.normalizeWaNumber === "function" ? S.normalizeWaNumber(rawPhone) : rawPhone;
      var gId = ctx.editGtkId;
      var oldRec = gId ? st.staff.find(function (x) { return x.id === gId; }) : null;
      ctx.editGtkId = null;
      var rec = {
        id: gId || S.uid("gtk"), name: root.querySelector("#gName").value.trim(), nip: root.querySelector("#gNip").value.trim(),
        role: root.querySelector("#gRole").value, subject: root.querySelector("#gSubj").value.trim(),
        classWali: root.querySelector("#gWali").value.trim(), phone: normPhone, phoneUpdatedAt: normPhone ? S.todayIso() : ""
      };
      S.mutate(function (s) {
        if (gId) {
          s.staff = s.staff.map(function (x) { return x.id === gId ? rec : x; });
          if (oldRec && typeof S.updateStaffCascade === "function") S.updateStaffCascade(oldRec.name, rec);
        } else {
          s.staff.push(rec);
        }
      }, gId ? "Edit Data GTK" : "Tambah Data GTK", rec.name);
      ui().toast(gId ? "Data GTK Diperbarui" : "GTK Ditambahkan", rec.name, "GTK");
    });

    var btnDlGtkTpl = root.querySelector("#btnDlGtkTpl");
    if (btnDlGtkTpl) btnDlGtkTpl.addEventListener("click", function () {
      S.downloadBlob("template_impor_gtk.csv", S.sampleStaffCsvTemplate(), "text/csv;charset=utf-8");
      ui().toast("Template GTK Diunduh", "Gunakan file template_impor_gtk.csv untuk impor Guru & Tendik.", "CSV");
    });

    var gtkCsvInp = root.querySelector("#gtkCsvInput");
    if (gtkCsvInp) gtkCsvInp.addEventListener("change", function (e) {
      if (!canManageGtk) return;
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var mode = (root.querySelector("#gtkImportMode") && root.querySelector("#gtkImportMode").value) || "append";
      function commitStaffImport(parsed, selMode, dupPolicy) {
        if (!parsed || !parsed.staff.length) {
          ui().toast("Impor GTK Kosong", "Tidak ada baris GTK valid ditemukan. Pastikan kolom Nama/NIP tersedia atau unduh Template CSV.", "INFO");
          return;
        }
        var mergeRes = typeof S.mergeImportedStaff === "function"
          ? S.mergeImportedStaff(st.staff, parsed.staff, selMode, dupPolicy || "skip")
          : { list: selMode === "replace" ? parsed.staff.slice() : st.staff.concat(parsed.staff), added: parsed.staff.length, updated: 0, skippedDup: 0, dupIssues: [] };
        ctx.gtkReadyFilter = "ALL";
        ctx.editGtkId = null;
        S.mutate(function (s) {
          s.staff = mergeRes.list;
        }, "Impor Data GTK", (mergeRes.added + mergeRes.updated) + " GTK");
        if (typeof global.SimClearWsFormDirty === "function") {
          global.SimClearWsFormDirty({ afterSave: true, clearDraftId: "gtkForm", render: true });
        } else {
          ctx.render();
        }
        var extraMsg = [];
        if (mergeRes.added) extraMsg.push(mergeRes.added + " baru");
        if (mergeRes.updated) extraMsg.push(mergeRes.updated + " diperbarui");
        if (mergeRes.skippedDup) extraMsg.push(mergeRes.skippedDup + " duplikat dilewati");
        if (parsed.skipped) extraMsg.push(parsed.skipped + " baris dilewati");
        if (parsed.noWa) extraMsg.push(parsed.noWa + " belum WA valid");
        ui().toast("Impor GTK Berhasil", (extraMsg.length ? extraMsg.join(" • ") : parsed.staff.length + " GTK masuk ke tabel") + ".", "IMPOR");
      }
      function applyStaff(parsed) {
        if (!parsed || !parsed.staff.length) {
          ui().toast("Impor GTK Kosong", "Tidak ada baris GTK valid ditemukan. Pastikan kolom Nama/NIP tersedia atau unduh Template CSV.", "INFO");
          return;
        }
        var u = ui();
        if (typeof u.openImportPreviewModal === "function" && parsed.rawRows && parsed.rawRows.length) {
          u.openImportPreviewModal({
            title: "Pratinjau Impor GTK (" + file.name + ")",
            listKey: "staff",
            rawRows: parsed.rawRows,
            headerIdx: parsed.headerIdx,
            initialMap: parsed.colMap,
            initialParsed: parsed,
            mode: mode,
            dupPolicy: "skip",
            logFilename: "log_impor_gtk_bermasalah.csv",
            fields: [
              { key: "name", label: "Nama & Gelar *" },
              { key: "nip", label: "NIP / NUPTK" },
              { key: "role", label: "Peran / Jabatan" },
              { key: "subject", label: "Mapel / Unit" },
              { key: "classWali", label: "Wali Kelas" },
              { key: "phone", label: "No. WA Aktif" }
            ],
            columns: [
              { key: "name", label: "Nama" },
              { key: "nip", label: "NIP" },
              { key: "role", label: "Peran" },
              { key: "subject", label: "Mapel" },
              { key: "phone", label: "WA" }
            ],
            reparse: function (cmap) { return S.parseStaffRows(parsed.rawRows, cmap); },
            detectDuplicates: function (items) {
              return typeof S.detectStaffDuplicates === "function" ? S.detectStaffDuplicates(st.staff, items) : { dupMap: {}, count: 0 };
            },
            onConfirm: function (res) { commitStaffImport(res.parsed, res.mode, res.dupPolicy); }
          });
        } else {
          commitStaffImport(parsed, mode, "skip");
        }
      }
      var resetInput = function () { try { e.target.value = ""; } catch (err) {} };
      if (/\.xlsx$/i.test(file.name)) {
        file.arrayBuffer().then(function (buf) { return S.readXlsxRowsFromArrayBuffer(buf); }).then(function (rows) {
          applyStaff(S.parseStaffRows(rows));
          resetInput();
        }).catch(function (err) {
          resetInput();
          ui().toast("Gagal Baca Excel GTK", err.message, "ERROR");
        });
      } else {
        var r = new FileReader();
        r.onload = function () {
          applyStaff(S.parseStaffCsv(String(r.result || "")));
          resetInput();
        };
        r.onerror = function () {
          resetInput();
          ui().toast("Gagal Baca File GTK", "File CSV tidak dapat dibaca browser.", "ERROR");
        };
        r.readAsText(file);
      }
    });

    root.querySelectorAll("[data-edit-gtk]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canManageGtk) return;
        var id = b.getAttribute("data-edit-gtk");
        var g = st.staff.find(function (x) { return x.id === id; });
        var u = ui();
        if (g && typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Data GTK — " + g.name,
            fields: [
              { id: "name", label: "Nama & Gelar", value: g.name, required: true, full: true },
              { id: "nip", label: "NIP / NUPTK", value: g.nip || "" },
              { id: "role", label: "Peran / Jabatan", type: "select", value: g.role, options: ["Guru Mapel", "Wali Kelas", "Kepala Sekolah", "TAS / Tendik"] },
              { id: "subject", label: "Mata Pelajaran / Unit", value: g.subject || "" },
              { id: "classWali", label: "Wali Kelas", value: g.classWali || "", placeholder: "VII-A" },
              { id: "phone", label: "No. WhatsApp", value: g.phone || "", full: true }
            ],
            onSave: function (vals, setErr) {
              if (!vals.name) { setErr("Nama GTK wajib diisi."); return false; }
              if (typeof S.isValidWaNumber === "function" && !S.isValidWaNumber(vals.phone)) {
                setErr("Masukkan No. WA aktif yang valid (contoh: 081234567890, 10–15 digit) agar GTK dapat lanjut memakai portal.");
                return false;
              }
              var cleanPhone = typeof S.normalizeWaNumber === "function" ? S.normalizeWaNumber(vals.phone) : String(vals.phone || "").trim();
              var rec = {
                id: g.id, name: vals.name, nip: vals.nip || "", role: vals.role || "Guru Mapel",
                subject: vals.subject || "", classWali: vals.classWali || "", phone: cleanPhone,
                phoneUpdatedAt: S.todayIso()
              };
              S.mutate(function (s) {
                s.staff = s.staff.map(function (x) { return x.id === g.id ? rec : x; });
                if (typeof S.updateStaffCascade === "function") S.updateStaffCascade(g.name, rec);
              }, "Edit Data GTK", rec.name);
              if (global.SimAppRefreshIdentity) global.SimAppRefreshIdentity();
              u.toast("Data GTK Diperbarui", rec.name + " disinkronkan ke jadwal & profil kop sekolah.", "TERSIMPAN");
            }
          });
        } else {
          ctx.editGtkId = id;
          ctx.render();
        }
      });
    });

    root.querySelectorAll("[data-activate-gtk]").forEach(function (b) {
      b.addEventListener("click", function () {
        var g = st.staff.find(function (x) { return x.id === b.getAttribute("data-activate-gtk"); });
        if (!g) return;
        if (!canManageGtk) {
          if (g.role === "Kepala Sekolah") {
            ui().toast("Akses Dibatasi", "Identitas Kepala Sekolah resmi hanya dapat ditetapkan oleh Admin Lembaga.", "OTORITAS");
            return;
          }
          if (global.UnifiedBridge && typeof global.UnifiedBridge.setMyTeacherIdentity === "function") {
            global.UnifiedBridge.setMyTeacherIdentity(g);
            ui().toast("Identitas Perangkat Diperbarui", g.name + " ditetapkan sebagai tanda tangan guru pada perangkat ini.", "OK");
          }
          return;
        }
        S.mutate(function (s) {
          if (g.role === "Kepala Sekolah") { s.school.principalName = g.name; s.school.principalNip = g.nip || s.school.principalNip; }
          else { s.school.teacherName = g.name; s.school.teacherNip = g.nip || s.school.teacherNip; }
        }, "Aktifkan Profil GTK", g.name);
        if (global.SimAppRefreshIdentity) global.SimAppRefreshIdentity();
        ui().toast("Profil Aktif Diperbarui", g.name + " ditetapkan sebagai " + (g.role === "Kepala Sekolah" ? "Kepala Sekolah" : "Guru") + " aktif di Kop Surat.", "AKTIF");
      });
    });

    root.querySelectorAll("[data-del-gtk]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canManageGtk) return;
        var id = b.getAttribute("data-del-gtk");
        var g = st.staff.find(function (x) { return x.id === id; });
        ui().confirm("Hapus Data GTK", "Hapus \"" + (g ? g.name : id) + "\" dari direktori GTK?", function () {
          S.mutate(function (s) { s.staff = s.staff.filter(function (x) { return x.id !== id; }); if (ctx.editGtkId === id) ctx.editGtkId = null; }, "Hapus Data GTK", g ? g.name : id);
          ui().toast("GTK Dihapus", g ? g.name : id, "HAPUS");
        }, "Hapus");
      });
    });

    var btnGtkCsv = root.querySelector("#btnExportGtkCsv");
    if (btnGtkCsv) btnGtkCsv.addEventListener("click", function () {
      S.exportCsv("direktori_gtk.csv", ["Nama", "NIP", "Peran", "Mapel", "WaliKelas", "WA", "TglUpdateWA"], st.staff.map(function (g) { return [g.name, g.nip, g.role, g.subject, g.classWali, g.phone, g.phoneUpdatedAt || ""]; }));
    });
    var gtkReadyPick = root.querySelector("#gtkReadyFilter");
    if (gtkReadyPick) gtkReadyPick.addEventListener("change", function () { ctx.gtkReadyFilter = gtkReadyPick.value; ctx.render(); });
    root.querySelectorAll("[data-gtk-qready]").forEach(function (el) {
      el.addEventListener("click", function () {
        var val = el.getAttribute("data-gtk-qready");
        ctx.gtkReadyFilter = ctx.gtkReadyFilter === val ? "ALL" : val;
        ctx.render();
      });
    });
    var btnGtkIncCsv = root.querySelector("#btnExportGtkIncompleteCsv");
    if (btnGtkIncCsv) btnGtkIncCsv.addEventListener("click", function () {
      var inc = st.staff.filter(function (g) {
        var gi = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(g.phone, g.phoneUpdatedAt) : { status: g.phone ? "fresh" : "missing" };
        return gi.status !== "fresh";
      });
      if (!inc.length) { ui().toast("WA GTK Lengkap", "Seluruh GTK memiliki nomor WA aktif terbaru.", "SUKSES"); return; }
      S.exportCsv("gtk_belum_lengkap_wa.csv", ["Nama", "NIP", "Peran", "WA", "StatusWA", "TglUpdateWA"], inc.map(function (g) {
        var gi = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(g.phone, g.phoneUpdatedAt) : { shortLabel: "-" };
        return [g.name, g.nip, g.role, g.phone || "", gi.shortLabel, g.phoneUpdatedAt || ""];
      }));
      ui().toast("Ekspor Selesai", inc.length + " GTK yang belum/perlu konfirmasi WA diunduh.", "CSV");
    });

    var btnZipGtkQr = root.querySelector("#btnZipGtkQr");
    if (btnZipGtkQr) btnZipGtkQr.addEventListener("click", function () {
      if (global.SimQrAddons && typeof global.SimQrAddons.downloadStaffQrZip === "function") {
        global.SimQrAddons.downloadStaffQrZip(filteredStaff.length ? filteredStaff : st.staff);
      }
    });

    var btnGtkStickerQr = root.querySelector("#btnGtkStickerQr");
    if (btnGtkStickerQr) btnGtkStickerQr.addEventListener("click", function () {
      if (global.SimQrAddons && typeof global.SimQrAddons.openStaffStickerQrPrint === "function") {
        global.SimQrAddons.openStaffStickerQrPrint(filteredStaff.length ? filteredStaff : st.staff);
      }
    });

    var btnOpenStaffAttRecap = root.querySelector("#btnOpenStaffAttRecap");
    if (btnOpenStaffAttRecap) btnOpenStaffAttRecap.addEventListener("click", function () {
      if (global.SimQrAddons && typeof global.SimQrAddons.openStaffAttendanceRecapModal === "function") {
        global.SimQrAddons.openStaffAttendanceRecapModal();
      }
    });

    root.querySelectorAll("[data-card-gtk]").forEach(function (b) {
      b.addEventListener("click", function () {
        var g = st.staff.find(function (x) { return x.id === b.getAttribute("data-card-gtk"); });
        if (g && typeof S.openGtkCardsPrint === "function") {
          S.openGtkCardsPrint({ staff: [g], paper: "A4", landscape: false, cutMarks: true });
        }
      });
    });

    root.querySelectorAll("[data-qr-png-gtk]").forEach(function (b) {
      b.addEventListener("click", function () {
        var g = st.staff.find(function (x) { return x.id === b.getAttribute("data-qr-png-gtk"); });
        if (!g || !global.SimQrAddons) return;
        var p = typeof S.buildStaffQrPayload === "function" ? S.buildStaffQrPayload(g) : (g.name + " | " + (g.nip || g.role || "GTK"));
        global.SimQrAddons.downloadQrPngHd({ payload: p, labelTop: g.name, labelSub: (g.nip ? ("NIP: " + g.nip) : (g.role || "GTK")), filename: "GTK_" + g.name });
      });
    });

    root.querySelectorAll("[data-qr-wa-gtk]").forEach(function (b) {
      b.addEventListener("click", function () {
        var g = st.staff.find(function (x) { return x.id === b.getAttribute("data-qr-wa-gtk"); });
        if (!g || !global.SimQrAddons) return;
        var p = typeof S.buildStaffQrPayload === "function" ? S.buildStaffQrPayload(g) : (g.name + " | " + (g.nip || g.role || "GTK"));
        global.SimQrAddons.shareQrViaWa({ phone: g.phone || "", payload: p, roleLabel: "GTK / Pegawai", labelTop: g.name, labelSub: (g.nip ? ("NIP: " + g.nip) : (g.role || "GTK")) });
      });
    });

    var btnGtkCards = root.querySelector("#btnPrintGtkCards");
    if (btnGtkCards) btnGtkCards.addEventListener("click", function () {
      if (!st.staff.length) {
        ui().toast("Data GTK Kosong", "Tambahkan atau impor data GTK terlebih dahulu sebelum mencetak Kartu Pegawai.", "INFO");
        return;
      }
      var u = ui();
      var launchPrint = function (paper, landscape, roleFilter, cutMarks) {
        var list = st.staff.filter(function (g) {
          if (roleFilter === "GURU") return /guru|wali/i.test(g.role || "");
          if (roleFilter === "WALI") return g.classWali && g.classWali !== "-";
          if (roleFilter === "TAS") return /tas|tendik|tu\b/i.test(g.role || "");
          return true;
        });
        if (!list.length) {
          u.toast("Tidak Ada GTK", "Tidak ada pegawai yang sesuai filter cetak tersebut.", "INFO");
          return;
        }
        if (typeof S.openGtkCardsPrint === "function") {
          S.openGtkCardsPrint({ staff: list, paper: paper, landscape: landscape, cutMarks: cutMarks });
        }
      };
      if (typeof u.openEditModal === "function") {
        u.openEditModal({
          title: "Pengaturan Cetak Kartu Pegawai GTK (Ukuran KTP 85,6 × 53,98 mm)",
          fields: [
            { id: "orient", label: "Orientasi Kertas", type: "select", value: "P", options: [["P", "Portrait (Tegak)"], ["L", "Landscape (Mendatar)"]] },
            { id: "paper", label: "Ukuran Kertas", type: "select", value: "A4", options: [["A4", "A4 — Portrait 8/hal • Landscape 6/hal"], ["F4", "F4 / Folio — Portrait 10/hal • Landscape 6/hal"]] },
            { id: "roleFilter", label: "Filter Pegawai", type: "select", value: "ALL", options: [["ALL", "Semua GTK (" + st.staff.length + ")"], ["GURU", "Guru Mapel & Wali Kelas"], ["WALI", "Khusus Wali Kelas"], ["TAS", "Khusus TAS / Tendik"]], full: true },
            { id: "cutMarks", label: "Garis Potong", type: "checkbox", value: true, checkLabel: "Tampilkan garis potong putus-putus (ukuran pas KTP 85,6 × 53,98 mm, cetak skala 100%)", full: true }
          ],
          onSave: function (vals) {
            launchPrint(vals.paper || "A4", vals.orient === "L", vals.roleFilter || "ALL", vals.cutMarks !== false);
          }
        });
      } else {
        launchPrint("A4", false, "ALL", true);
      }
    });

    var btnCancelFin = root.querySelector("#btnCancelEditFin");
    if (btnCancelFin) btnCancelFin.addEventListener("click", function () { ctx.editFinId = null; ctx.render(); });

    root.querySelector("#btnOpenBosRecap")?.addEventListener("click", function () {
      if (global.SimMenuAddons && typeof global.SimMenuAddons.openBosRecapModal === "function") {
        global.SimMenuAddons.openBosRecapModal();
      }
    });
    var fForm = root.querySelector("#finForm");
    if (fForm) fForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canManageTuOps) return;
      var fId = ctx.editFinId;
      ctx.editFinId = null;
      S.mutate(function (s) {
        var old = fId ? s.financeEntries.find(function (x) { return x.id === fId; }) : null;
        var rec = {
          id: fId || S.uid("fin"), date: old ? old.date : S.todayIso(), type: root.querySelector("#fType").value,
          category: root.querySelector("#fCat").value.trim(), amount: Number(root.querySelector("#fAmt").value) || 0,
          desc: root.querySelector("#fDesc").value.trim(), party: root.querySelector("#fParty").value.trim()
        };
        if (fId) s.financeEntries = s.financeEntries.map(function (x) { return x.id === fId ? rec : x; });
        else s.financeEntries.unshift(rec);
      }, fId ? "Edit Transaksi Kas BOS" : "Catat Transaksi Kas BOS");
    });

    root.querySelectorAll("[data-edit-fin]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canManageTuOps) return;
        var id = b.getAttribute("data-edit-fin");
        var f = st.financeEntries.find(function (x) { return x.id === id; });
        var u = ui();
        if (f && typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Transaksi Kas BOS — " + f.desc,
            fields: [
              { id: "type", label: "Jenis Transaksi", type: "select", value: f.type, options: [["MASUK", "Pemasukan (+)"], ["KELUAR", "Pengeluaran (-)"]] },
              { id: "category", label: "Kategori", value: f.category },
              { id: "amount", label: "Nominal (Rp)", type: "number", min: 1, value: f.amount, required: true },
              { id: "party", label: "Penyetor / Penerima", value: f.party || "" },
              { id: "desc", label: "Uraian Transaksi", value: f.desc, required: true, full: true }
            ],
            onSave: function (vals, setErr) {
              if (!vals.desc || Number(vals.amount) <= 0) { setErr("Uraian dan nominal > 0 wajib diisi."); return false; }
              S.mutate(function (s) {
                s.financeEntries = s.financeEntries.map(function (x) {
                  return x.id === id ? Object.assign({}, x, { type: vals.type, category: vals.category, amount: Number(vals.amount), party: vals.party, desc: vals.desc }) : x;
                });
              }, "Edit Transaksi Kas BOS", vals.desc);
              u.toast("Transaksi BKU Diperbarui", vals.desc + " (" + S.formatRupiah(vals.amount) + ")", "TERSIMPAN");
            }
          });
        } else {
          ctx.editFinId = id;
          ctx.render();
        }
      });
    });
    root.querySelectorAll("[data-del-fin]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canManageTuOps) return;
        var id = b.getAttribute("data-del-fin");
        var f = st.financeEntries.find(function (x) { return x.id === id; });
        ui().confirm("Hapus Transaksi BKU", "Hapus transaksi \"" + (f ? f.desc : id) + "\"?", function () {
          S.mutate(function (s) { s.financeEntries = s.financeEntries.filter(function (x) { return x.id !== id; }); if (ctx.editFinId === id) ctx.editFinId = null; });
          ui().toast("Transaksi Dihapus", f ? f.desc : id, "HAPUS");
        }, "Hapus");
      });
    });

    root.querySelectorAll("[data-kuitansi]").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = st.financeEntries.find(function (x) { return x.id === b.getAttribute("data-kuitansi"); });
        if (!f) return;
        S.openPrintReport({
          title: "Kuitansi Pembayaran Resmi", docType: "KUITANSI BOS",
          metaRows: [["Tanggal", f.date], ["Sudah Terima Dari / Untuk", f.party || "-"], ["Terbilang", S.terbilang(f.amount)]],
          bodyHtml: '<p><strong>Uraian Pembayaran:</strong> ' + S.esc(f.desc) + ' (' + S.esc(f.category) + ')</p><h3 style="margin-top:8px;">Jumlah: ' + S.formatRupiah(f.amount) + '</h3>'
        });
      });
    });

    var btnBku = root.querySelector("#btnPrintBku");
    if (btnBku) btnBku.addEventListener("click", function () {
      var tbl = '<table class="rpt"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Uraian</th><th>Nominal</th></tr></thead><tbody>' +
        st.financeEntries.map(function (f) { return '<tr><td>' + S.esc(f.date) + '</td><td>' + S.esc(f.type) + '</td><td>' + S.esc(f.desc) + '</td><td>' + S.formatRupiah(f.amount) + '</td></tr>'; }).join("") + '</tbody></table>';
      S.openPrintReport({ title: "Buku Kas Umum (BKU) Sekolah", docType: "KEUANGAN BOS", approvalKey: "bos", bodyHtml: tbl });
    });

    var btnBkuCsv = root.querySelector("#btnExportBkuCsv");
    if (btnBkuCsv) btnBkuCsv.addEventListener("click", function () {
      S.exportCsv("bku_kas_bos.csv", ["Tanggal", "Jenis", "Kategori", "Uraian", "Pihak", "Nominal"], st.financeEntries.map(function (f) {
        return [f.date, f.type, f.category, f.desc, f.party, f.amount];
      }));
    });

    var btnCancelSr = root.querySelector("#btnCancelEditSr");
    if (btnCancelSr) btnCancelSr.addEventListener("click", function () { ctx.editSrId = null; ctx.render(); });

    var srForm = root.querySelector("#sarForm");
    if (srForm) srForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canManageTuOps) return;
      var srId = ctx.editSrId;
      ctx.editSrId = null;
      S.mutate(function (s) {
        var rec = { id: srId || S.uid("sr"), name: root.querySelector("#srName").value.trim(), qty: Number(root.querySelector("#srQty").value) || 1, cond: root.querySelector("#srCond").value };
        if (srId) s.sarpras = s.sarpras.map(function (x) { return x.id === srId ? rec : x; });
        else s.sarpras.push(rec);
      }, srId ? "Edit Sarpras" : "Tambah Sarpras");
    });

    root.querySelectorAll("[data-edit-sr]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canManageTuOps) return;
        var id = b.getAttribute("data-edit-sr");
        var sr = st.sarpras.find(function (x) { return x.id === id; });
        var u = ui();
        if (sr && typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Inventaris Sarpras — " + sr.name,
            fields: [
              { id: "name", label: "Nama Barang / Ruang", value: sr.name, required: true, full: true },
              { id: "qty", label: "Jumlah", type: "number", min: 1, value: sr.qty },
              { id: "cond", label: "Kondisi", type: "select", value: sr.cond, options: ["Baik", "Rusak Ringan", "Rusak Berat"] }
            ],
            onSave: function (vals, setErr) {
              if (!vals.name) { setErr("Nama barang/ruang wajib diisi."); return false; }
              S.mutate(function (s) {
                s.sarpras = s.sarpras.map(function (x) {
                  return x.id === id ? { id: id, name: vals.name, qty: Math.max(1, Number(vals.qty) || 1), cond: vals.cond || "Baik" } : x;
                });
              }, "Edit Sarpras", vals.name);
              u.toast("Sarpras Diperbarui", vals.name + " (" + vals.qty + ")", "TERSIMPAN");
            }
          });
        } else {
          ctx.editSrId = id;
          ctx.render();
        }
      });
    });

    root.querySelectorAll("[data-del-sr]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canManageTuOps) return;
        var id = b.getAttribute("data-del-sr");
        var sr = st.sarpras.find(function (x) { return x.id === id; });
        ui().confirm("Hapus Sarpras", "Hapus item \"" + (sr ? sr.name : id) + "\" dari inventaris?", function () {
          S.mutate(function (s) { s.sarpras = s.sarpras.filter(function (x) { return x.id !== id; }); if (ctx.editSrId === id) ctx.editSrId = null; });
          ui().toast("Sarpras Dihapus", sr ? sr.name : id, "HAPUS");
        }, "Hapus");
      });
    });

    var btnSarP = root.querySelector("#btnPrintSarpras");
    if (btnSarP) btnSarP.addEventListener("click", function () {
      var tbl = '<table class="rpt"><thead><tr><th>Aset</th><th>Jumlah</th><th>Kondisi</th></tr></thead><tbody>' +
        st.sarpras.map(function (sr) { return '<tr><td>' + S.esc(sr.name) + '</td><td>' + sr.qty + '</td><td>' + S.esc(sr.cond) + '</td></tr>'; }).join("") + '</tbody></table>';
      S.openPrintReport({ title: "Laporan Inventaris Sarana Prasarana", docType: "SARPRAS", bodyHtml: tbl });
    });
  };

  // =========================================================================
  // 9. ALAT MENGAJAR KELAS (SPIN WHEEL, PEMBAGI KELOMPOK, TIMER, MINGGU EFEKTIF)
  // =========================================================================
  OpsModules.toolkit = function (root, ctx) {
    var S = getStore();
    var st = S.getState();
    var sub = ctx.subTab || "wheel";
    var pool = ctx.wheelPool || st.students.map(function (s) { return s.name; });
    if (!pool.length) pool = ["Aisyah", "Bagas", "Citra", "Dimas", "Eka", "Fajar"];

    var html = '<div class="ws-subtabs">' +
      '<button type="button" class="ws-subtab ' + (sub === "wheel" ? "is-active" : "") + '" data-sub="wheel">Spin Wheel Undian Siswa</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "groups" ? "is-active" : "") + '" data-sub="groups">Pembagi Kelompok Otomatis</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "timer" ? "is-active" : "") + '" data-sub="timer">Timer Diskusi Kelas</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "minggu" ? "is-active" : "") + '" data-sub="minggu">Kalkulator Minggu Efektif &amp; JP</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "phosphor" ? "is-active" : "") + '" data-sub="phosphor">Koleksi Ikon Phosphor</button>' +
      '</div>';

    if (sub === "phosphor") {
      html += '<div id="toolkitPhosphorHost"><div class="sub-card">Menyiapkan Koleksi Ikon Phosphor...</div></div>';
    } else if (sub === "groups") {
      html += '<div class="panel-card"><h4>Pembagi Kelompok Otomatis (Acak / Berimbang Nilai)</h4>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;">' +
        '<input id="grpCount" type="number" class="input" style="width:140px;" value="3" min="2" max="12" />' +
        '<button type="button" class="btn-primary btn-sm" id="btnGenGroupsRand">Bagi Acak</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnGenGroupsBal">Bagi Berimbang Nilai</button>' +
        '</div><div id="grpResult" class="grid-3"></div></div>';
    } else if (sub === "timer") {
      html += '<div class="panel-card" style="max-width:460px;margin:0 auto;text-align:center;">' +
        '<h4>Timer Aktivitas Diskusi Kelas</h4>' +
        '<div id="timerDisplay" class="timer-display" style="margin:12px 0;">05:00</div>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
        '<button type="button" class="btn-outline btn-sm" data-set-t="180">3 Mnt</button>' +
        '<button type="button" class="btn-outline btn-sm" data-set-t="300">5 Mnt</button>' +
        '<button type="button" class="btn-outline btn-sm" data-set-t="600">10 Mnt</button>' +
        '<button type="button" class="btn-primary btn-sm" id="btnStartTimer">Mulai</button>' +
        '<button type="button" class="btn-danger btn-sm" id="btnStopTimer">Jeda</button>' +
        '</div></div>';
    } else if (sub === "minggu") {
      var ew = (typeof S.getMasterEffectiveWeeks === "function") ? S.getMasterEffectiveWeeks() : st.effectiveWeeks;
      var eff = Math.max(0, Number(ew.totalWeeks) - Number(ew.holidayWeeks));
      var gEff = (ew.ganjil && typeof ew.ganjil.effectiveCount === "number") ? ew.ganjil.effectiveCount : eff;
      var nEff = (ew.genap && typeof ew.genap.effectiveCount === "number") ? ew.genap.effectiveCount : eff;
      var canLockEw = typeof S.canManageMasterEffectiveWeeks === "function" ? S.canManageMasterEffectiveWeeks() : false;
      var ewMeta = (ew.updatedBy ? ('Diperbarui oleh <strong>' + S.esc(ew.updatedBy) + '</strong>' + (ew.updatedAt ? ' (' + S.esc(String(ew.updatedAt).slice(0, 10)) + ')' : '')) : 'Standar Awal Sekolah');
      html += '<form id="ewForm" class="panel-card">' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
          '<h4 style="margin:0;">Kalkulator &amp; Master Minggu Efektif Sekolah (Terpadu)</h4>' +
          '<span class="badge ' + (ew.locked ? 'badge-warn' : 'badge-ok') + '">' + (ew.locked ? '🔒 Terkunci (' + S.esc(ew.lockedByRole || 'Waka/Admin') + ')' : 'Master v' + (ew.version || 1) + ' • Terbuka') + '</span>' +
        '</div>' +
        '<p class="muted-note" style="margin:0 0 10px;font-size:0.78rem;">' + ewMeta + ' &bull; Terhubung otomatis dengan seluruh <strong>Promes (14 Mapel)</strong>, <strong>Prota/Promes Otomatis</strong>, <strong>Rekap Jurnal</strong>, &amp; <strong>26. SmartEdu One</strong>.<br>Ganjil: <strong>' + gEff + ' mgg efektif</strong> &bull; Genap: <strong>' + nEff + ' mgg efektif</strong>.</p>' +
        '<div class="grid-3">' +
        '<div class="field-group"><label class="field-label">Total Pekan dalam 1 Semester</label><input id="ewTot" type="number" class="input" value="' + ew.totalWeeks + '" /></div>' +
        '<div class="field-group"><label class="field-label">Pekan Tidak Efektif (Libur/Ujian)</label><input id="ewHol" type="number" class="input" value="' + ew.holidayWeeks + '" /></div>' +
        '<div class="field-group"><label class="field-label">JP per Minggu</label><input id="ewJp" type="number" class="input" value="' + ew.jpPerWeek + '" /></div>' +
        '</div>' +
        '<div class="grid-kpi"><div class="kpi-box"><div class="kpi-label">Pekan Efektif</div><div class="kpi-val">' + eff + ' Pekan</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Total Alokasi JP Semester</div><div class="kpi-val">' + (eff * Number(ew.jpPerWeek)) + ' JP</div></div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
        '<button type="submit" class="btn-primary btn-sm">Simpan ke Master Sekolah</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnApplyKaldikEw">Preset Kaldik Jatim 2026/2027</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPrintEw">Cetak Lampiran Minggu Efektif PDF</button>' +
        (canLockEw ? '<button type="button" class="btn-outline btn-sm" id="btnLockMasterEw">' + (ew.locked ? 'Buka Kunci Master' : 'Kunci Master') + '</button>' : '') +
        (typeof S.undoMasterEffectiveWeeks === "function" ? '<button type="button" class="btn-outline btn-sm" id="btnUndoMasterEw">Urungkan (Undo)</button>' : '') +
        '</div></form>';
    } else {
      var allStuRaw = st.students.length
        ? st.students.map(function (s) { return { name: s.name, className: s.className || "-", nis: s.nis || "-" }; })
        : ["Aisyah", "Bagas", "Citra", "Dimas", "Eka", "Fajar"].map(function (nm, idx) { return { name: nm, className: "Demo", nis: "D0" + (idx + 1) }; });
      var wheelClassOpts = [];
      allStuRaw.forEach(function (s) { if (s.className && wheelClassOpts.indexOf(s.className) === -1) wheelClassOpts.push(s.className); });
      wheelClassOpts.sort();
      var wheelClass = ctx.wheelClass || "ALL";
      if (wheelClass !== "ALL" && wheelClassOpts.indexOf(wheelClass) === -1) wheelClass = "ALL";
      var baseWheelList = wheelClass === "ALL" ? allStuRaw : allStuRaw.filter(function (s) { return s.className === wheelClass; });
      if (!ctx.wheelPoolItems || ctx.wheelPoolKey !== wheelClass) {
        ctx.wheelPoolKey = wheelClass;
        ctx.wheelPoolItems = baseWheelList.slice();
        ctx.wheelPickedHist = [];
      }
      var poolItems = ctx.wheelPoolItems;
      var pickedHist = ctx.wheelPickedHist || [];
      var soundOn = ctx.wheelSound !== false;
      var ledBulbs = "";
      for (var bi = 0; bi < 24; bi++) {
        ledBulbs += '<span class="wheel-bulb" style="--bi:' + bi + ';"></span>';
      }
      var MAX_VIS_SLICES = 24;
      var showCnt = Math.min(poolItems.length, MAX_VIS_SLICES);
      var poolInfoTxt = poolItems.length > MAX_VIS_SLICES
        ? ('Acak adil dari <strong>' + poolItems.length + '</strong> siswa (tampilan roda <strong>' + showCnt + ' juring</strong> agar nama selalu terbaca tajam)')
        : ('Tersisa <strong>' + poolItems.length + '</strong> dari <strong>' + baseWheelList.length + '</strong> siswa siap diundi');
      html += '<div class="panel-card wheel-modern-card">' +
        '<div class="wheel-head-row">' +
          '<div>' +
            '<h4 style="margin:0;">Spin Wheel Undian Nama Siswa Adil (Tanpa Pengulangan)</h4>' +
            '<p class="muted-note" style="margin:2px 0 0;font-size:0.78rem;">' + poolInfoTxt + '</p>' +
          '</div>' +
          '<div class="wheel-controls-top">' +
            '<select id="wheelClassFilter" class="select" style="width:auto;min-width:148px;" aria-label="Filter kelas undian">' +
              '<option value="ALL"' + (wheelClass === "ALL" ? " selected" : "") + '>Semua Kelas (' + allStuRaw.length + ')</option>' +
              wheelClassOpts.map(function (c) {
                var cnt = allStuRaw.filter(function (x) { return x.className === c; }).length;
                return '<option value="' + S.esc(c) + '"' + (wheelClass === c ? " selected" : "") + '>Kelas ' + S.esc(c) + ' (' + cnt + ')</option>';
              }).join("") +
            '</select>' +
            '<button type="button" class="btn-outline btn-sm" id="wheelSoundToggle">' + (soundOn ? 'Suara: ON' : 'Suara: OFF') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="wheel-stage" id="wheelStage">' +
          '<div class="wheel-confetti-host" id="wheelConfettiHost" aria-hidden="true"></div>' +
          '<div class="wheel-outer-bezel" id="wheelBezel">' +
            '<div class="wheel-rim-lights" aria-hidden="true">' + ledBulbs + '</div>' +
            '<canvas id="wheelCanvas" width="340" height="340"></canvas>' +
            '<button type="button" class="wheel-hub-btn" id="btnWheelHub" title="Klik untuk memutar roda">PUTAR</button>' +
            '<div class="wheel-pointer" id="wheelPointer" aria-hidden="true"></div>' +
          '</div>' +
        '</div>' +
        '<div class="wheel-winner-card" id="wheelWinnerCard">' +
          '<div class="wheel-win-kicker" id="wheelWinKicker">SIAP MENGUNDI</div>' +
          '<div class="wheel-pick-result" id="wheelPickResult">' + poolItems.length + ' siswa menunggu giliran</div>' +
          '<div class="wheel-win-meta" id="wheelWinMeta">Pilih kelas lalu tekan PUTAR di tengah roda atau tombol di bawah.</div>' +
        '</div>' +
        '<div class="wheel-actions-row">' +
          '<button type="button" class="btn-primary" id="btnSpinWheel">Putar Roda Undian</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnResetWheel">Reset Daftar (' + baseWheelList.length + ')</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnOpenProjMode" title="Timer besar + acak nama untuk layar proyektor">Mode Proyektor</button>' +
        '</div>' +
        '<div class="wheel-history-wrap" id="wheelHistWrap"' + (pickedHist.length ? '' : ' style="display:none;"') + '>' +
          '<div class="wheel-hist-title">Riwayat Terpilih (' + pickedHist.length + '):</div>' +
          '<div class="wheel-hist-chips" id="wheelHistChips">' +
            pickedHist.slice(0, 14).map(function (h, hi) {
              return '<span class="wheel-hist-chip">#' + (pickedHist.length - hi) + ' ' + S.esc(h.name) + ' <small>(' + S.esc(h.className) + ')</small></span>';
            }).join("") +
          '</div>' +
        '</div>' +
      '</div>';
    }

    root.innerHTML = html;

    root.querySelectorAll("[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-sub")); });
    });

    if (sub === "phosphor" && global.SimPhosphorGallery) {
      global.SimPhosphorGallery.render(root.querySelector("#toolkitPhosphorHost"), {
        variant: "inline",
        syncWithCurrent: true,
        initialIcon: (typeof global.SimPhosphorGallery.getActiveIcon === "function" && global.SimPhosphorGallery.getActiveIcon()) || "ph-sparkle",
        onNavigate: global.SimNavigateByTarget
      });
    }

    var wheelCanvas = root.querySelector("#wheelCanvas");
    if (wheelCanvas) {
      var MAX_SLICES = 24;
      var wheelPalette = [
        "#0d9488", "#2563eb", "#7c3aed", "#db2777",
        "#ea580c", "#059669", "#0284c7", "#9333ea",
        "#e11d48", "#d97706", "#0891b2", "#4f46e5"
      ];
      var wPool = ctx.wheelPoolItems || [];
      var wAngle = 0;
      var wSpinning = false;
      var wLastIdx = -1;
      var wAudioCtx = null;

      function pickDisplaySlices(srcList, forcedWinner) {
        if (!srcList.length) return [{ name: "Kosong", className: "", nis: "" }];
        if (srcList.length <= MAX_SLICES) return srcList.slice();
        var picks = [];
        var used = {};
        if (forcedWinner) {
          picks.push(forcedWinner);
          used[forcedWinner.name + "|" + forcedWinner.nis] = true;
        }
        var poolCopy = srcList.filter(function (x) { return !used[x.name + "|" + x.nis]; });
        for (var k = poolCopy.length - 1; k > 0; k--) {
          var j = Math.floor(Math.random() * (k + 1));
          var tmp = poolCopy[k]; poolCopy[k] = poolCopy[j]; poolCopy[j] = tmp;
        }
        while (picks.length < MAX_SLICES && poolCopy.length) picks.push(poolCopy.shift());
        // Shuffle final visual order so winner isn't always slice 0
        for (var m = picks.length - 1; m > 0; m--) {
          var n = Math.floor(Math.random() * (m + 1));
          var t2 = picks[m]; picks[m] = picks[n]; picks[n] = t2;
        }
        return picks;
      }

      var displaySlices = pickDisplaySlices(wPool, null);
      var dpr = Math.min(2, (global.devicePixelRatio || 1));
      var cssSize = 340;
      wheelCanvas.width = cssSize * dpr;
      wheelCanvas.height = cssSize * dpr;
      wheelCanvas.style.width = cssSize + "px";
      wheelCanvas.style.height = cssSize + "px";

      function playWheelTone(freq, dur, type, vol) {
        if (ctx.wheelSound === false) return;
        try {
          var AC = global.AudioContext || global.webkitAudioContext;
          if (!AC) return;
          if (!wAudioCtx) wAudioCtx = new AC();
          if (wAudioCtx.state === "suspended") wAudioCtx.resume();
          var osc = wAudioCtx.createOscillator();
          var g = wAudioCtx.createGain();
          osc.type = type || "triangle";
          osc.frequency.setValueAtTime(freq, wAudioCtx.currentTime);
          g.gain.setValueAtTime(vol || 0.05, wAudioCtx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.0001, wAudioCtx.currentTime + dur);
          osc.connect(g); g.connect(wAudioCtx.destination);
          osc.start(); osc.stop(wAudioCtx.currentTime + dur);
        } catch (e) {}
      }

      function playFanfare() {
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
          setTimeout(function () { playWheelTone(f, 0.28, "sine", 0.07); }, i * 85);
        });
      }

      function burstConfetti() {
        var host = root.querySelector("#wheelConfettiHost");
        if (!host) return;
        host.innerHTML = "";
        var cols = ["#facc15", "#f43f5e", "#22d3ee", "#10b981", "#a855f7", "#fb923c", "#ffffff"];
        for (var i = 0; i < 32; i++) {
          var sp = document.createElement("span");
          sp.className = "wheel-confetti";
          var ang = (Math.PI * 2 * i) / 32 + (Math.random() - 0.5) * 0.25;
          var dist = 95 + Math.random() * 115;
          sp.style.setProperty("--cx", Math.round(Math.cos(ang) * dist) + "px");
          sp.style.setProperty("--cy", Math.round(Math.sin(ang) * dist - 20) + "px");
          sp.style.setProperty("--cc", cols[i % cols.length]);
          sp.style.setProperty("--cr", Math.round(Math.random() * 360) + "deg");
          host.appendChild(sp);
        }
        setTimeout(function () { if (host) host.innerHTML = ""; }, 1800);
      }

      function drawWheel(rot) {
        var c2 = wheelCanvas.getContext("2d");
        if (!c2) return;
        c2.save();
        if (typeof c2.scale === "function") c2.scale(dpr, dpr);
        var cx = cssSize / 2, cy = cssSize / 2, r = cssSize / 2 - 6;
        c2.clearRect(0, 0, cssSize, cssSize);

        var cnt = Math.max(1, displaySlices.length);
        var slice = (Math.PI * 2) / cnt;
        for (var i = 0; i < cnt; i++) {
          var a0 = rot + i * slice, a1 = a0 + slice;
          c2.beginPath(); c2.moveTo(cx, cy); c2.arc(cx, cy, r, a0, a1); c2.closePath();
          var baseCol = wheelPalette[i % wheelPalette.length];
          c2.fillStyle = baseCol;
          c2.fill();
          c2.strokeStyle = "rgba(255,255,255,0.42)";
          c2.lineWidth = cnt <= 12 ? 2 : 1.25;
          c2.stroke();

          var item = displaySlices[i] || { name: "" };
          var nm = String(item.name || "");
          var maxChars = cnt <= 8 ? 17 : (cnt <= 14 ? 14 : (cnt <= 20 ? 12 : 10));
          var lbl = nm.length > maxChars ? (nm.slice(0, maxChars - 1) + "…") : nm;
          var fontSize = cnt <= 8 ? 13 : (cnt <= 14 ? 11.5 : (cnt <= 20 ? 10 : 9.2));
          c2.save();
          c2.translate(cx, cy);
          c2.rotate(a0 + slice / 2);
          c2.fillStyle = "#ffffff";
          c2.shadowColor = "rgba(15,23,42,0.55)";
          c2.shadowBlur = 3;
          c2.font = "800 " + fontSize + "px 'Plus Jakarta Sans', system-ui, sans-serif";
          c2.textAlign = "right";
          c2.textBaseline = "middle";
          c2.fillText(lbl, r - 12, 0);
          c2.restore();
        }
        // Subtle glossy sheen overlay
        if (typeof c2.createRadialGradient === "function") {
          var sheen = c2.createRadialGradient(cx - 48, cy - 58, 10, cx, cy, r);
          sheen.addColorStop(0, "rgba(255,255,255,0.20)");
          sheen.addColorStop(0.5, "rgba(255,255,255,0.03)");
          sheen.addColorStop(1, "rgba(15,23,42,0.18)");
          c2.beginPath(); c2.arc(cx, cy, r, 0, Math.PI * 2);
          c2.fillStyle = sheen; c2.fill();
        }

        // Crisp inner ring around hub
        c2.beginPath(); c2.arc(cx, cy, 42, 0, Math.PI * 2);
        c2.strokeStyle = "rgba(255,255,255,0.65)";
        c2.lineWidth = 2.5; c2.stroke();
        c2.restore();
      }

      drawWheel(wAngle);

      function triggerSpin() {
        if (wSpinning || !wPool.length) return;
        wSpinning = true;
        var winIdxPool = Math.floor(Math.random() * wPool.length);
        var winner = wPool[winIdxPool];
        displaySlices = pickDisplaySlices(wPool, winner);
        var winSliceIdx = displaySlices.findIndex(function (d) { return d.name === winner.name && d.nis === winner.nis; });
        if (winSliceIdx < 0) winSliceIdx = 0;

        var slice = (Math.PI * 2) / displaySlices.length;
        // Pointer sits at angle 0 (right side, 3 o'clock). Center winner slice exactly at 0.
        var desiredCenter = winSliceIdx * slice + slice / 2;
        var targetNorm = (Math.PI * 2 - desiredCenter) % (Math.PI * 2);
        var curNorm = ((wAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        var deltaNorm = (targetNorm - curNorm + Math.PI * 2) % (Math.PI * 2);
        var fullTurns = Math.PI * 2 * (7 + Math.floor(Math.random() * 3));
        var startA = wAngle;
        var targetA = startA + fullTurns + deltaNorm;
        var dur = 4200;
        var t0 = performance.now();

        var bezel = root.querySelector("#wheelBezel");
        var ptr = root.querySelector("#wheelPointer");
        var btnSpin = root.querySelector("#btnSpinWheel");
        var hubBtn = root.querySelector("#btnWheelHub");
        var winCard = root.querySelector("#wheelWinnerCard");
        if (bezel) bezel.classList.add("is-spinning");
        if (bezel) bezel.classList.remove("is-celebrate");
        if (winCard) winCard.classList.remove("is-won");
        if (btnSpin) btnSpin.disabled = true;
        if (hubBtn) hubBtn.disabled = true;
        var kEl = root.querySelector("#wheelWinKicker");
        var rEl = root.querySelector("#wheelPickResult");
        var mEl = root.querySelector("#wheelWinMeta");
        if (kEl) kEl.textContent = "SEDANG MENGUNDI...";
        if (rEl) rEl.textContent = "Mengacak secara adil…";
        if (mEl) mEl.textContent = "Siapa yang akan terpilih dari " + wPool.length + " siswa?";

        function frame(now) {
          var p = Math.min(1, (now - t0) / dur);
          var ease = 1 - Math.pow(1 - p, 5);
          wAngle = startA + (targetA - startA) * ease;
          drawWheel(wAngle);

          var normNow = ((Math.PI * 2 - (wAngle % (Math.PI * 2))) + Math.PI * 2) % (Math.PI * 2);
          var curSlice = Math.floor(normNow / slice) % displaySlices.length;
          if (curSlice !== wLastIdx) {
            wLastIdx = curSlice;
            if (ptr) {
              ptr.classList.remove("is-tick");
              void ptr.offsetWidth;
              ptr.classList.add("is-tick");
            }
            if (p < 0.96) playWheelTone(420 + (1 - p) * 280, 0.04, "triangle", 0.032);
          }

          if (p < 1) {
            requestAnimationFrame(frame);
          } else {
            wSpinning = false;
            if (bezel) bezel.classList.remove("is-spinning");
            if (bezel) bezel.classList.add("is-celebrate");
            if (btnSpin) btnSpin.disabled = false;
            if (hubBtn) hubBtn.disabled = false;

            // Remove chosen student from pool (fair non-repeat!)
            wPool.splice(winIdxPool, 1);
            ctx.wheelPoolItems = wPool;
            if (!ctx.wheelPickedHist) ctx.wheelPickedHist = [];
            ctx.wheelPickedHist.unshift(winner);

            if (kEl) kEl.textContent = "TERPILIH ✓";
            if (rEl) rEl.textContent = winner.name;
            if (mEl) mEl.textContent = "Kelas " + (winner.className || "-") + (winner.nis && winner.nis !== "-" ? " • NIS " + winner.nis : "") + " • Sisa " + wPool.length + " siswa";
            if (winCard) winCard.classList.add("is-won");
            playFanfare();
            burstConfetti();

            var histWrap = root.querySelector("#wheelHistWrap");
            var histChips = root.querySelector("#wheelHistChips");
            if (histWrap && histChips) {
              histWrap.style.display = "";
              histWrap.querySelector(".wheel-hist-title").textContent = "Riwayat Terpilih (" + ctx.wheelPickedHist.length + "):";
              histChips.innerHTML = ctx.wheelPickedHist.slice(0, 14).map(function (h, hi) {
                return '<span class="wheel-hist-chip">#' + (ctx.wheelPickedHist.length - hi) + ' ' + S.esc(h.name) + ' <small>(' + S.esc(h.className) + ')</small></span>';
              }).join("");
            }
            if (!wPool.length) {
              if (mEl) mEl.textContent = "Semua siswa sudah mendapat giliran! Daftar otomatis siap di-reset.";
              var curCls = ctx.wheelClass || "ALL";
              var resetBase = st.students.length
                ? st.students.map(function (s) { return { name: s.name, className: s.className || "-", nis: s.nis || "-" }; })
                : ["Aisyah", "Bagas", "Citra", "Dimas", "Eka", "Fajar"].map(function (nm, idx) { return { name: nm, className: "Demo", nis: "D0" + (idx + 1) }; });
              ctx.wheelPoolItems = curCls === "ALL" ? resetBase : resetBase.filter(function (x) { return x.className === curCls; });
            }
          }
        }
        requestAnimationFrame(frame);
      }

      root.querySelector("#btnSpinWheel").addEventListener("click", triggerSpin);
      root.querySelector("#btnOpenProjMode")?.addEventListener("click", function () {
        if (global.SimMenuAddons && typeof global.SimMenuAddons.openProjectorModeModal === "function") {
          global.SimMenuAddons.openProjectorModeModal();
        }
      });
      var hubEl = root.querySelector("#btnWheelHub");
      if (hubEl) hubEl.addEventListener("click", triggerSpin);
      var clsSel = root.querySelector("#wheelClassFilter");
      if (clsSel) clsSel.addEventListener("change", function () {
        ctx.wheelClass = clsSel.value;
        ctx.wheelPoolKey = null;
        ctx.render();
      });
      var sndBtn = root.querySelector("#wheelSoundToggle");
      if (sndBtn) sndBtn.addEventListener("click", function () {
        ctx.wheelSound = (ctx.wheelSound === false);
        sndBtn.textContent = ctx.wheelSound ? "Suara: ON" : "Suara: OFF";
      });
      root.querySelector("#btnResetWheel").addEventListener("click", function () {
        ctx.wheelPoolKey = null;
        ctx.wheelPickedHist = [];
        ctx.render();
      });
    }

    function buildGroups(balanced) {
      var n = Math.max(2, Number(root.querySelector("#grpCount").value) || 3);
      var list = st.students.length ? st.students.slice() : [{ name: "Siswa 1" }, { name: "Siswa 2" }, { name: "Siswa 3" }, { name: "Siswa 4" }];
      if (balanced) {
        list.sort(function (a, b) {
          var ga = st.grades.find(function (g) { return g.studentId === a.id; });
          var gb = st.grades.find(function (g) { return g.studentId === b.id; });
          return (gb ? S.computeWeightedFinal(gb) : 0) - (ga ? S.computeWeightedFinal(ga) : 0);
        });
      } else {
        for (var i = list.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = list[i]; list[i] = list[j]; list[j] = tmp;
        }
      }
      var buckets = [];
      for (var k = 0; k < n; k++) buckets.push([]);
      list.forEach(function (item, idx) { buckets[idx % n].push(item.name); });
      root.querySelector("#grpResult").innerHTML = buckets.map(function (b, idx) {
        return '<div class="sub-card"><h5>Kelompok ' + (idx + 1) + '</h5><ul style="padding-left:16px;font-size:0.84rem;margin-top:6px;">' +
          b.map(function (nm) { return '<li>' + S.esc(nm) + '</li>'; }).join("") + '</ul></div>';
      }).join("");
    }
    var btnGR = root.querySelector("#btnGenGroupsRand");
    if (btnGR) btnGR.addEventListener("click", function () { buildGroups(false); });
    var btnGB = root.querySelector("#btnGenGroupsBal");
    if (btnGB) btnGB.addEventListener("click", function () { buildGroups(true); });

    var tDisp = root.querySelector("#timerDisplay");
    if (tDisp) {
      if (ctx.timerSec == null) ctx.timerSec = 300;
      function paintTimer() {
        var m = String(Math.floor(ctx.timerSec / 60)).padStart(2, "0");
        var s = String(ctx.timerSec % 60).padStart(2, "0");
        tDisp.textContent = m + ":" + s;
      }
      paintTimer();
      root.querySelectorAll("[data-set-t]").forEach(function (b) {
        b.addEventListener("click", function () { clearInterval(ctx.timerHandle); ctx.timerSec = Number(b.getAttribute("data-set-t")); paintTimer(); });
      });
      root.querySelector("#btnStartTimer").addEventListener("click", function () {
        clearInterval(ctx.timerHandle);
        ctx.timerHandle = setInterval(function () {
          if (ctx.timerSec > 0) { ctx.timerSec--; paintTimer(); }
          else { clearInterval(ctx.timerHandle); tDisp.textContent = "00:00 (SELESAI)"; }
        }, 1000);
      });
      root.querySelector("#btnStopTimer").addEventListener("click", function () { clearInterval(ctx.timerHandle); });
    }

    var canToolkit = typeof S.canRole === "function" ? S.canRole("manageToolkit") : true;
    var ewForm = root.querySelector("#ewForm");
    if (ewForm) {
      if (!canToolkit) lockControls(root, ["#ewForm input, #ewForm button[type='submit']"]);
      ewForm.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!canToolkit) return;
        var patchEw = {
          totalWeeks: Number(root.querySelector("#ewTot").value) || 20,
          holidayWeeks: Number(root.querySelector("#ewHol").value) || 0,
          jpPerWeek: Number(root.querySelector("#ewJp").value) || 4
        };
        if (typeof S.saveMasterEffectiveWeeks === "function") {
          var r = S.saveMasterEffectiveWeeks(patchEw);
          if (!r || !r.ok) {
            ui().toast("Terkunci", (r && r.error) || "Master Minggu Efektif sedang dikunci.", "WARN");
            return;
          }
          ui().toast("Master Diperbarui", "Minggu Efektif tersinkron ke seluruh Promes & program terkait (v" + r.master.version + ").", "OK");
          ctx.render();
          return;
        }
        S.mutate(function (s) { s.effectiveWeeks = patchEw; }, "Hitung Minggu Efektif");
      });
    }
    var btnKaldikEw = root.querySelector("#btnApplyKaldikEw");
    if (btnKaldikEw && typeof S.applyKaldikJatimPreset === "function") {
      btnKaldikEw.addEventListener("click", function () {
        var r = S.applyKaldikJatimPreset((st.school && st.school.academicYear) || "2026/2027", { includeAgendas: true });
        if (r && r.ok) {
          ui().toast("Kaldik Jatim Diterapkan", "Ganjil " + r.master.ganjil.effectiveCount + " mgg / Genap " + r.master.genap.effectiveCount + " mgg + " + r.addedAgendas + " agenda libur masuk Kalender.", "OK");
          ctx.render();
        } else {
          ui().toast("Info", (r && r.error) || "Master sedang terkunci.", "WARN");
        }
      });
    }
    var btnLockEw = root.querySelector("#btnLockMasterEw");
    if (btnLockEw && typeof S.setMasterEffectiveWeeksLock === "function") {
      btnLockEw.addEventListener("click", function () {
        var curE = S.getMasterEffectiveWeeks();
        var lr = S.setMasterEffectiveWeeksLock(!curE.locked);
        if (lr && lr.ok) {
          ui().toast(lr.master.locked ? "Master Dikunci" : "Kunci Dibuka", lr.master.locked ? "Hanya Admin/Kepsek/Waka yang dapat mengubah Master." : "Guru kini dapat ikut memperbarui Master.", "OK");
          ctx.render();
        }
      });
    }
    var btnUndoEw = root.querySelector("#btnUndoMasterEw");
    if (btnUndoEw && typeof S.undoMasterEffectiveWeeks === "function") {
      btnUndoEw.addEventListener("click", function () {
        var ur = S.undoMasterEffectiveWeeks();
        if (ur && ur.ok) {
          ui().toast("Berhasil Diurungkan", "Master Minggu Efektif kembali ke snapshot sebelumnya (v" + ur.master.version + ").", "UNDO");
          ctx.render();
        } else {
          ui().toast("Info", (ur && ur.error) || "Tidak ada riwayat sebelumnya.", "INFO");
        }
      });
    }
    var btnEwP = root.querySelector("#btnPrintEw");
    if (btnEwP) btnEwP.addEventListener("click", function () {
      var ew = st.effectiveWeeks;
      var eff = Math.max(0, ew.totalWeeks - ew.holidayWeeks);
      S.openPrintReport({
        title: "Rincian Pekan Efektif & Jam Pelajaran Semester", docType: "PROTA / PROSEM",
        bodyHtml: '<p>Total Pekan: <strong>' + ew.totalWeeks + '</strong><br>Pekan Tidak Efektif: <strong>' + ew.holidayWeeks + '</strong><br>Pekan Efektif: <strong>' + eff + ' pekan</strong><br>Total Alokasi Jam Pelajaran: <strong>' + (eff * ew.jpPerWeek) + ' JP</strong></p>'
      });
    });
  };

  // =========================================================================
  // 10. TATA KELOLA, KESEHATAN DATA, 8 SNP, PORTAL ORTU & BACKUP AES-256
  // =========================================================================
  OpsModules.governance = function (root, ctx) {
    var S = getStore();
    var st = S.getState();
    var roleNow = typeof S.getActiveRole === "function" ? S.getActiveRole() : "GURU";
    var sub = ctx.subTab || (roleNow === "SISWA_ORTU" ? "ortu" : "exec");
    if (["exec", "otoritas", "cloud", "ortu", "pengumuman", "mitra", "backup"].indexOf(sub) < 0) sub = "exec";
    if (typeof S.canAccessWorkspace === "function" && !S.canAccessWorkspace("governance", sub, roleNow)) {
      sub = roleNow === "SISWA_ORTU" ? "ortu" : "exec";
    }
    var health = S.computeDataHealth();
    var snps = S.computeAccreditation8Snp();
    var pol = S.getAuthorityPolicy();
    var canAuthority = S.canRole("manageAuthority");
    var canPuk = S.canRole("manageRecoveryPuk");
    var canApprove = S.canRole("approveDocuments");
    var canCloud = S.canRole("manageCloudSync");
    var canBackup = S.canRole("manageArchiveCloseYear");
    var canAnnounce = S.canRole("manageAnnouncements");
    var snp8Appr = S.getApprovalStatus("snp8");
    var curGasConnected = global.SEApi ? global.SEApi.hasServer() : false;
    var curSyncMeta = (global.UnifiedBridge && global.UnifiedBridge.getSyncConfig) ? global.UnifiedBridge.getSyncConfig() : {};

    var govTabs = [
      ["exec", "Eksekutif, Kesehatan Data &amp; 8 SNP"],
      ["otoritas", "Otoritas &amp; Approval Kepsek"],
      ["cloud", "Cloud GAS &amp; AI Gemini"],
      ["ortu", "Portal Siswa &amp; Orang Tua"],
      ["pengumuman", "Pengumuman &amp; Audit Log"],
      ["mitra", "Mitra &amp; Tautan Pendidikan"],
      ["backup", "Backup AES-256 &amp; Tutup Tahun"]
    ].filter(function (tb) {
      return typeof S.canAccessWorkspace !== "function" || S.canAccessWorkspace("governance", tb[0], roleNow);
    });

    var html = '<div class="ws-subtabs">' +
      govTabs.map(function (tb) {
        return '<button type="button" class="ws-subtab ' + (sub === tb[0] ? "is-active" : "") + '" data-sub="' + tb[0] + '">' + tb[1] + '</button>';
      }).join("") +
      '</div>';

    if (sub === "otoritas") {
      var enforced = S.isAuthorityEnforced();
      var docs = [
        { key: "sk_jtm", title: "SK Pembagian Tugas Mengajar (SK JTM)", owner: "Waka Kurikulum / Admin", summary: st.wakaSchedule.length + " sesi jadwal • " + ((st.wakaConfig && st.wakaConfig.skNumber) || "Draft SK") },
        { key: "jurnal", title: "Supervisi Jurnal Mengajar Mingguan / Bulanan", owner: "Guru Mapel / Wali Kelas", summary: st.journals.length + " entri jurnal mengajar (H·S·I·A & bukti foto)" },
        { key: "supervisi", title: "Bundel Supervisi Akademik & Perangkat", owner: "Guru Mapel", summary: st.documents.length + " modul/perangkat • " + st.grades.length + " nilai" },
        { key: "leger", title: "Leger Nilai Akhir & Ketuntasan KKTP", owner: "Guru / Wali Kelas", summary: st.grades.length + " siswa dinilai (KKTP " + (st.kktpThreshold || 75) + ")" },
        { key: "snp8", title: "Laporan Kesiapan Akreditasi 8 SNP", owner: "Tim Mutu Sekolah", summary: "Skor kesehatan data " + health.score + "%" },
        { key: "bos", title: "Buku Kas Umum (BKU) & Keuangan BOS", owner: "TAS / Bendahara", summary: st.financeEntries.length + " transaksi tercatat" }
      ];
      var secScore = typeof S.computeSecurityScore === "function"
        ? S.computeSecurityScore(global.UnifiedBridge && global.UnifiedBridge.getSyncConfig ? global.UnifiedBridge.getSyncConfig() : {})
        : { score: 0, maxScore: 100, grade: "-", tone: "warn", items: [] };
      var secMeta = typeof S.getSecurityMeta === "function" ? S.getSecurityMeta() : { autoLockMinutes: 15, lastBackupAt: "", lastSyncDiff: null };
      var diffTxt = "";
      if (secMeta.lastSyncDiff) {
        var df = secMeta.lastSyncDiff;
        var dfParts = [];
        if (df.students) dfParts.push((df.students > 0 ? "+" : "") + df.students + " siswa");
        if (df.staff) dfParts.push((df.staff > 0 ? "+" : "") + df.staff + " GTK");
        if (df.schedule) dfParts.push((df.schedule > 0 ? "+" : "") + df.schedule + " jadwal");
        if (df.agendas) dfParts.push((df.agendas > 0 ? "+" : "") + df.agendas + " agenda");
        if (df.templates) dfParts.push((df.templates > 0 ? "+" : "") + df.templates + " template surat");
        diffTxt = dfParts.length ? dfParts.join(" • ") : "Tidak ada perubahan jumlah entri";
      }
      html += '<div class="panel-card" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">' +
        '<div><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
        '<span class="badge badge-ok">Peran Aktif: ' + S.esc(S.roleDisplayLabel()) + '</span>' +
        '<span class="badge ' + (enforced ? "badge-ok" : "badge-warn") + '">' + (enforced ? "Penegakan Otoritas AKTIF" : "Mode Lokal Default") + '</span>' +
        '</div><p style="margin:0;font-size:0.8rem;color:var(--text-muted);">Aturan otoritas &amp; status pengesahan Kepala Sekolah otomatis tersinkron ke seluruh HP/laptop Guru &amp; TU saat terhubung Cloud GAS.</p></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn-outline btn-sm" id="btnOpenPrivacyModal">Kebijakan Privasi &amp; UU PDP</button>' +
        (canAuthority ? '<button type="button" class="btn-primary btn-sm" id="btnAuthShareLinks">Bagikan Link Portal per Peran &rarr;</button>' : '') +
        '<button type="button" class="btn-outline btn-sm" id="btnAuthOpenPortal">' + ico("shield", 14) + ' Pindah / Atur PIN Portal</button></div></div>' +
        '<div id="securityScoreCard" class="panel-card sec-score-card sec-' + S.esc(secScore.tone) + '" style="margin-bottom:14px;">' +
        '<div class="sec-score-head">' +
        '<div><div class="sec-kicker">Skor Kesehatan Keamanan Sekolah</div>' +
        '<div class="sec-score-line"><strong class="sec-score-num">' + secScore.score + '</strong><span class="sec-score-max">/' + secScore.maxScore + '</span> <span class="sec-grade-pill sec-' + S.esc(secScore.tone) + '">' + S.esc(secScore.grade) + '</span></div>' +
        (diffTxt ? '<div style="font-size:0.74rem;color:var(--text-muted);margin-top:4px;">Sinkron terakhir: <strong>' + S.esc(diffTxt) + '</strong></div>' : '') +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
        '<select id="secAutoLockSel" class="select" style="width:auto;min-width:130px;padding:6px 8px;font-size:0.78rem;">' +
        [0, 5, 10, 15, 30].map(function (m) { return '<option value="' + m + '"' + (secMeta.autoLockMinutes === m ? ' selected' : '') + '>' + (m === 0 ? 'Auto-Lock: Nonaktif' : ('Auto-Lock: ' + m + ' mnt')) + '</option>'; }).join('') +
        '</select>' +
        '<button type="button" class="btn-outline btn-sm" id="btnSaveAutoLock">Simpan Jeda</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnSecLockNow">Kunci Layar</button>' +
        '<button type="button" class="btn-primary btn-sm" id="btnExportSimbak">Ekspor Backup .simbak</button>' +
        '<label class="btn-outline btn-sm" style="cursor:pointer;margin:0;">Pulihkan .simbak<input id="inpImportSimbak" type="file" accept=".simbak,.json" style="display:none;" /></label>' +
        '</div></div>' +
        '<div class="sec-meter"><div class="sec-meter-fill sec-' + S.esc(secScore.tone) + '" style="width:' + Math.min(100, secScore.score) + '%;"></div></div>' +
        '<div class="sec-check-grid">' +
        secScore.items.map(function (it) {
          return '<div class="sec-check-item ' + (it.ok ? 'is-ok' : 'is-warn') + '"><span>' + (it.ok ? '&#10003;' : '&#9888;') + '</span><div><strong>' + S.esc(it.label) + '</strong>' + (!it.ok && it.hint ? '<small>' + S.esc(it.hint) + '</small>' : '') + '</div></div>';
        }).join('') +
        '</div></div>' +
        '<div class="grid-2" style="margin-bottom:14px;">' +
        '<form id="authorityPolicyForm" class="panel-card">' +
        '<h4>1. Kebijakan Kewenangan (Admin Lembaga)</h4>' +
        (!canAuthority ? '<div class="sub-card" style="margin-bottom:8px;border-color:var(--warn);font-size:0.78rem;">Hanya <strong>Admin Lembaga</strong> yang dapat mengubah kebijakan otoritas ini.</div>' : '') +
        '<div class="sub-card" style="margin-bottom:8px;padding:8px 10px;">' +
        '<div style="font-size:0.72rem;font-weight:700;color:var(--text-muted);margin-bottom:5px;">PRESET OTORITAS 1-KLIK:</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
        '<button type="button" class="btn-outline btn-sm" data-auth-preset="strict" title="Keamanan maksimal untuk sekolah besar">Mode Ketat</button>' +
        '<button type="button" class="btn-outline btn-sm" data-auth-preset="collab" title="Standar aman: Guru hapus milik sendiri &amp; bank resmi terkunci">Mode Kolaboratif</button>' +
        '<button type="button" class="btn-outline btn-sm" data-auth-preset="small" title="Fleksibel untuk tim kecil">Mode Tim Kecil</button>' +
        '</div></div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin:6px 0;"><input type="checkbox" id="polStrict" ' + (pol.strictConfigured ? "checked" : "") + ' /> Aktifkan penegakan otoritas ketat untuk semua peran</label>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin:6px 0;"><input type="checkbox" id="polPinGuru" ' + (pol.requirePinForGuru ? "checked" : "") + ' /> Wajibkan <strong>PIN 6 Digit</strong> untuk masuk Portal Guru (aman di PC bersama)</label>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin:6px 0;"><input type="checkbox" id="polTuStu" ' + (pol.allowTuEditStudents !== false ? "checked" : "") + ' /> Izinkan <strong>TAS / TU</strong> tambah, edit &amp; hapus Data Siswa</label>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin:6px 0;"><input type="checkbox" id="polGuruStu" ' + (pol.allowTeacherEditStudents ? "checked" : "") + ' /> Izinkan <strong>Guru / Wali</strong> tambah &amp; edit Data Siswa</label>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin:6px 0;"><input type="checkbox" id="polGuruWaka" ' + (pol.allowTeacherEditSchedule ? "checked" : "") + ' /> Izinkan <strong>Guru</strong> mengedit Jadwal Waka &amp; Preset Bel</label>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin:6px 0;"><input type="checkbox" id="polGuruWeight" ' + (pol.allowTeacherEditWeights ? "checked" : "") + ' /> Izinkan <strong>Guru</strong> mengubah bobot penilaian &amp; KKTP</label>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin:6px 0;"><input type="checkbox" id="polGuruAnn" ' + (pol.allowTeacherEditAnnouncements ? "checked" : "") + ' /> Izinkan <strong>Guru</strong> menerbitkan Agenda &amp; Pengumuman</label>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin:6px 0;"><input type="checkbox" id="polGuruEditDocs" ' + (pol.allowTeacherEditPerangkat !== false ? "checked" : "") + ' /> Izinkan <strong>Guru</strong> tambah, impor &amp; edit dokumen Perangkat Ajar</label>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:0.82rem;margin:6px 0;">' +
        '<label for="polGuruDelDocsMode" style="margin:0;">Izin <strong>Guru</strong> hapus dokumen Perangkat Ajar:</label>' +
        '<select id="polGuruDelDocsMode" class="select" style="width:auto;min-width:210px;padding:4px 8px;font-size:0.78rem;">' +
        '<option value="none"' + ((S.getGuruDeleteDocMode ? S.getGuruDeleteDocMode(pol) : (pol.allowTeacherDeletePerangkat === false ? "none" : "own")) === "none" ? " selected" : "") + '>Nonaktif (khusus Admin/Kepsek/Waka)</option>' +
        '<option value="own"' + ((S.getGuruDeleteDocMode ? S.getGuruDeleteDocMode(pol) : (pol.allowTeacherDeletePerangkat === false ? "none" : "own")) === "own" ? " selected" : "") + '>Hanya dokumen milik sendiri</option>' +
        '<option value="all"' + ((S.getGuruDeleteDocMode ? S.getGuruDeleteDocMode(pol) : (pol.allowTeacherDeletePerangkat === false ? "none" : "own")) === "all" ? " selected" : "") + '>Semua dokumen (kecuali yang dikunci)</option>' +
        '</select></div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin:6px 0;"><input type="checkbox" id="polLockOfficial" ' + (pol.lockOfficialDocs !== false ? "checked" : "") + ' /> Kunci <strong>Dokumen Bank Resmi</strong> (hanya Admin/Kepsek/Waka boleh edit/hapus)</label>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin:6px 0 10px;"><input type="checkbox" id="polKepsekApp" ' + (pol.kepsekApprovalRequired !== false ? "checked" : "") + ' /> Wajibkan pengesahan resmi oleh <strong>Kepala Sekolah</strong></label>' +
        '<button type="submit" class="btn-primary btn-sm" id="btnSaveAuthorityPolicy">Simpan &amp; Terapkan Otoritas</button></form>' +
        '<form id="recoveryPukForm" class="panel-card">' +
        '<h4>2. Kode Pemulihan Darurat / PUK (Admin &amp; Kepsek)</h4>' +
        '<p class="muted-note" style="margin-bottom:8px;">Status PUK: <strong id="pukStatusLbl">' + (pol.recoveryPukHash ? "Aktif (Terenkripsi SHA-256)" : "Belum Diatur") + '</strong>. PUK digunakan untuk mereset PIN portal jika Admin/Kepsek/TU lupa PIN.</p>' +
        (!canPuk ? '<div class="sub-card" style="margin-bottom:8px;border-color:var(--warn);font-size:0.78rem;">Hanya <strong>Admin Lembaga</strong> atau <strong>Kepala Sekolah</strong> yang dapat mengatur PUK darurat.</div>' : '') +
        '<div class="field-group"><label class="field-label">Kode PUK Baru (min. 6 karakter)</label>' +
        '<input id="pukInput" class="input" placeholder="Klik Buat Acak PUK atau ketik manual" /></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        '<button type="button" class="btn-outline btn-sm" id="btnGenRandomPuk">Buat Acak PUK</button>' +
        '<button type="submit" class="btn-primary btn-sm" id="btnSaveRecoveryPuk">Simpan Hash PUK Darurat</button>' +
        '</div></form></div>' +
        '<div class="panel-card" style="margin-bottom:14px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<h4>3. Meja Pengesahan Digital Kepala Sekolah (5 Dokumen Utama)</h4>' +
        '<span class="badge ' + (canApprove ? "badge-ok" : "badge-warn") + '">' + (canApprove ? "Hak Sah Aktif" : "Eksklusif Portal Kepala Sekolah") + '</span>' +
        '</div><div class="grid-2">' +
        docs.map(function (d) {
          var ap = S.getApprovalStatus(d.key);
          return '<div class="sub-card" style="' + (ap && ap.approved ? 'border-color:var(--ok);' : '') + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
            '<strong>' + S.esc(d.title) + '</strong>' +
            (ap && ap.approved ? '<span class="badge badge-ok">&#10003; SAH • ' + S.esc(ap.code) + '</span>' : '<span class="badge badge-warn">Menunggu Pengesahan</span>') +
            '</div><div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:8px;">Penyusun: ' + S.esc(d.owner) + ' &bull; ' + S.esc(d.summary) + '</div>' +
            (ap && ap.approved ? '<div style="font-size:0.77rem;margin-bottom:8px;color:var(--ok);">Disahkan oleh <strong>' + S.esc(ap.by || "Kepala Sekolah") + '</strong> (' + S.esc(ap.date || "-") + ')' + (ap.note ? ' &mdash; "' + S.esc(ap.note) + '"' : '') + '</div>' : '') +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<input class="input" data-app-note="' + S.esc(d.key) + '" placeholder="Catatan pengesahan..." value="' + S.esc((ap && ap.note) || "") + '" style="flex:1 1 150px;" />' +
            '<button type="button" class="btn-primary btn-sm" data-approve-doc="' + S.esc(d.key) + '">Sahkan PDF &amp; QR</button>' +
            (ap && ap.approved ? '<button type="button" class="btn-outline btn-sm" data-unapprove-doc="' + S.esc(d.key) + '">Cabut</button>' : '') +
            '</div></div>';
        }).join("") +
        '</div></div>' +
        '<div class="panel-card"><h4>4. Referensi Matriks Kewenangan 5 Peran</h4>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Area Kewenangan</th><th>Admin Lembaga</th><th>Kepala Sekolah</th><th>TAS / TU</th><th>Guru / Wali</th><th>Siswa / Ortu</th></tr></thead><tbody>' +
        '<tr><td><strong>Identitas Sekolah, Otoritas, PUK, GTK, Cloud &amp; Tutup Tahun</strong></td><td>Penuh</td><td>PUK &amp; Pantau</td><td>Lihat Saja</td><td>TTD Sendiri</td><td>Lihat Kop</td></tr>' +
        '<tr><td><strong>Pengesahan Resmi Dokumen &amp; QR (<code>|SAH:</code>)</strong></td><td>' + (pol.kepsekApprovalRequired !== false ? 'Diatur Kepsek' : 'Opsional') + '</td><td><strong>Eksklusif Penuh</strong></td><td>Tidak</td><td>Tidak</td><td>Verifikasi QR</td></tr>' +
        '<tr><td><strong>Data Siswa &amp; Buku Induk</strong></td><td>Penuh</td><td>Supervisi</td><td>' + (pol.allowTuEditStudents !== false ? 'Tambah/Edit/Hapus' : 'Dikunci Admin') + '</td><td>' + (pol.allowTeacherEditStudents ? 'Tambah &amp; Edit' : 'Lihat/Cetak QR') + '</td><td>Portal NIS</td></tr>' +
        '<tr><td><strong>Jadwal Waka, Preset Bel &amp; Auto-Solver</strong></td><td>Penuh</td><td>Lihat/Cetak SK</td><td>Lihat</td><td>' + (pol.allowTeacherEditSchedule ? 'Edit Jadwal' : 'Lihat/Cetak/WA') + '</td><td>-</td></tr>' +
        '<tr><td><strong>Administrasi TU (Surat, BOS, Sarpras)</strong></td><td>Penuh</td><td>Audit &amp; Sah BOS</td><td>Penuh</td><td>Lihat</td><td>-</td></tr>' +
        '<tr><td><strong>RPP+, Bank Soal, Absensi, Nilai, LJK &amp; Wali Kelas</strong></td><td>Penuh</td><td>Supervisi</td><td>Baca Saja</td><td>Penuh</td><td>Izin &amp; Rapor</td></tr>' +
        '</tbody></table></div></div>';
    } else if (sub === "cloud") {
      var curGasUrl = global.SEApi ? global.SEApi.getGasUrl() : "";
      var gasHosted = global.SEApi ? global.SEApi.isGasHosted() : false;
      var gasConnected = global.SEApi ? global.SEApi.hasServer() : false;
      var ub = global.UnifiedBridge;
      var cloudSess = ub && ub.getCloudSession ? ub.getCloudSession() : null;
      var syncMeta = ub && ub.getSyncConfig ? ub.getSyncConfig() : { syncKey: "", scope: "simpro_default", autoPull: true, masterLocked: false, remoteRev: 0, remoteUpdatedAt: "", remoteUpdatedBy: "", lastPullAt: "", myName: "" };
      var syncCfg = ub && ub.getAutoSyncConfig ? ub.getAutoSyncConfig() : { enabled: false, pending: false, syncNative: false, lastSyncAt: "", lastSyncStatus: "", lastRestoreAt: "", lastError: "" };
      var sessUserName = (cloudSess && cloudSess.user && cloudSess.user.name) || "Pengguna GAS";
      var sessUserRole = (cloudSess && cloudSess.user && cloudSess.user.role) || "GTK";
      var isAdminSess = Boolean(cloudSess && cloudSess.token && sessUserRole === "ADMIN");
      var guruInviteUrl = (gasConnected && ub && ub.buildInviteUrl && syncMeta.syncKey) ? ub.buildInviteUrl({ role: "GURU", page: "index.html" }) : "";
      var tuInviteUrl = (gasConnected && ub && ub.buildInviteUrl && syncMeta.syncKey) ? ub.buildInviteUrl({ role: "TAS", page: "index.html" }) : "";
      var cloudInviteUrl = (gasConnected && ub && ub.buildInviteUrl) ? ub.buildInviteUrl({ page: "cloud.html" }) : "";
      var qrInviteHtml = guruInviteUrl && typeof S.buildRealQrSvg === "function" ? S.buildRealQrSvg(guruInviteUrl, 136) : (guruInviteUrl && typeof S.buildQrMatrixSvg === "function" ? S.buildQrMatrixSvg(guruInviteUrl, 128) : "");
      var modeBadgeText = isAdminSess
        ? "Mode Admin (Penerbit Data Sekolah)"
        : ((cloudSess && cloudSess.token) ? ("Mode " + sessUserRole + " (Sesi GAS)") : (syncMeta.syncKey ? "Mode Guru / TU (Ikut Otomatis dari Admin)" : "Mode Lokal (Belum Terhubung)"));

      html += (!canCloud ? authorityBannerHtml(S.roleDisplayLabel(), "Konfigurasi URL Cloud Sekolah, Kunci Master &amp; Pengiriman Snapshot Master dikelola oleh <strong>Admin Lembaga</strong>. Guru &amp; TU tetap dapat memilih Identitas Perangkat, Menguji Koneksi &amp; Tarik Update Terbaru.") : "") +
        '<div class="panel-card" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">' +
        '<div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
        '<span class="badge ' + ((gasConnected && (cloudSess || syncMeta.syncKey)) ? "badge-ok" : "badge-warn") + '">' + S.esc(modeBadgeText) + '</span>' +
        (syncMeta.remoteRev ? '<span class="badge">Revisi Cloud #' + syncMeta.remoteRev + '</span>' : '') +
        (syncMeta.masterLocked ? '<span class="badge badge-warn">Master Terkunci oleh Admin</span>' : '') +
        '</div>' +
        '<div style="font-size:0.8rem;color:var(--text-muted);">' +
        (syncMeta.remoteUpdatedAt ? ('Update Admin terakhir: <strong>' + S.esc(syncMeta.remoteUpdatedAt.slice(0, 19).replace("T", " ")) + '</strong>' + (syncMeta.remoteUpdatedBy ? ' oleh ' + S.esc(syncMeta.remoteUpdatedBy) : '')) : 'Belum pernah tersinkronisasi dengan Cloud sekolah.') +
        '</div></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        '<button type="button" class="btn-outline btn-sm" id="btnCheckAiProviders" title="Cek status Gemini Free / OpenRouter :free / Groq di Cloud GAS">Status AI Gratis</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnCopySplitGasHint" title="Salin perintah PowerShell untuk copy gas/split (termasuk tab PresensiGTK)">Salin Panduan Split GAS (PresensiGTK)</button>' +
        '<button type="button" class="btn-primary btn-sm" id="btnForceSyncNow">Cek &amp; Sinkronkan Sekarang</button>' +
        '</div></div>';

      html += '<div class="grid-2">' +
        '<div class="panel-card">' +
        '<h4>1. Koneksi Server &amp; Gabung Link Sekolah</h4>' +
        '<p class="muted-note" style="margin-bottom:8px;">Admin mengisi URL <code>/exec</code> &amp; login sekali. Guru/TU cukup tempel <strong>Link Undangan</strong> dari Admin atau scan QR — langsung sinkron tanpa isi ulang data.</p>' +
        '<div style="margin-bottom:10px;"><span class="badge ' + (gasConnected ? "badge-ok" : "badge-warn") + '">' + (gasHosted ? "Mode GAS Terhost" : (gasConnected ? "URL Web App Tersimpan" : "Mode Offline Lokal")) + '</span></div>' +
        '<form id="gasUrlForm">' +
        '<div class="field-group"><label class="field-label">URL Web App Google Apps Script (/exec) atau Link Undangan Lengkap</label>' +
        '<input id="gasUrlInput" class="input" type="text" value="' + S.esc(curGasUrl) + '" placeholder="https://script.google.com/macros/s/.../exec atau tempel Link Undangan" /></div>' +
        '<div class="field-group"><label class="field-label">Kunci Sinkron Sekolah (<code>sync_key</code> — otomatis terisi via Link Undangan)</label>' +
        '<input id="syncKeyInput" class="input" type="text" value="' + S.esc(syncMeta.syncKey) + '" placeholder="sk_... (opsional jika Guru/TU tidak login GAS)" /></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        '<button type="submit" class="btn-primary btn-sm">Simpan &amp; Hubungkan</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnTestGasUrl">Uji Koneksi Server</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnClearGasUrl">Putuskan (Offline)</button>' +
        '</div><div id="gasStatusBox" style="margin-top:10px;font-size:0.8rem;"></div></form>' +
        (st.staff.length ? (
          '<hr style="border:0;border-top:1px solid var(--border);margin:12px 0;" />' +
          '<h4>Identitas Perangkat Ini (Dari Daftar GTK Admin)</h4>' +
          '<p class="muted-note" style="margin-bottom:8px;">Pilih nama Anda agar tanda tangan RPP, Jurnal &amp; Rapor memakai NIP Anda, sementara Sekolah &amp; Kepsek tetap mengikuti Admin.</p>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
          '<select id="selMyGtkIdentity" class="select" style="flex:1 1 180px;">' +
          '<option value="">-- Gunakan Default Sekolah (' + S.esc(st.school.teacherName || "Admin") + ') --</option>' +
          st.staff.map(function (m) {
            var sel = (syncMeta.myStaffId && syncMeta.myStaffId === m.id) || (syncMeta.myName && syncMeta.myName === m.name);
            return '<option value="' + S.esc(m.id) + '"' + (sel ? ' selected' : '') + '>' + S.esc(m.name) + (m.nip ? ' • NIP ' + S.esc(m.nip) : '') + '</option>';
          }).join("") +
          '</select><button type="button" class="btn-outline btn-sm" id="btnApplyMyGtkIdentity">Terapkan Nama Saya</button></div>'
        ) : '') +
        '</div>' +
        '<div class="panel-card">' +
        '<h4>2. Kontrol Admin: Auto-Sync &amp; Undangan Guru / TU</h4>' +
        '<p class="muted-note" style="margin-bottom:10px;">Masuk dengan akun <strong>Admin / Guru GAS</strong> untuk mengirim pembaruan ke seluruh perangkat secara otomatis.</p>' +
        (cloudSess && cloudSess.token
          ? ('<div class="sub-card" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
             '<div><span class="badge badge-ok">Sesi Aktif</span> <strong>' + S.esc(sessUserName) + '</strong> <small>(' + S.esc(sessUserRole) + ')</small></div>' +
             '<button type="button" class="btn-outline btn-sm" id="btnGasLogout">Keluar Sesi</button></div>')
          : ('<form id="gasLoginForm" style="margin-bottom:10px;">' +
             '<div class="grid-2" style="margin-bottom:8px;">' +
             '<input id="gasLoginUser" class="input" required placeholder="Username / NIP GAS (Admin/Guru)" />' +
             '<input id="gasLoginPass" type="password" class="input" required placeholder="Kata Sandi GAS" />' +
             '</div><button type="submit" class="btn-primary btn-sm">Masuk Sesi Cloud GAS</button></form>')) +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.84rem;font-weight:700;margin:8px 0;cursor:pointer;">' +
        '<input type="checkbox" id="chkAutoCloudSync" ' + (syncCfg.enabled ? "checked" : "") + ' /> ' + (isAdminSess ? 'Aktifkan Auto-Push setiap perubahan Admin' : 'Auto-Push Data Kerja Saya (Data Siswa/GTK/Jadwal tetap dikunci Admin)') + '</label>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;font-weight:600;margin:6px 0;cursor:pointer;">' +
        '<input type="checkbox" id="chkMasterLockSync" ' + (syncMeta.masterLocked ? "checked" : "") + ' /> Kunci Edit Identitas Sekolah di HP Guru/TU (Read-Only Master)</label>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;font-weight:600;margin:6px 0;cursor:pointer;">' +
        '<input type="checkbox" id="chkSyncNativeSheets" ' + (syncCfg.syncNative ? "checked" : "") + ' /> Selaraskan juga ke tabel Sheets <code>26. SmartEdu One</code></label>' +
        '<div id="cloudSyncMeta" style="font-size:0.78rem;color:var(--text-muted);margin:8px 0 10px;">' +
        'Status: <strong>' + S.esc(syncCfg.lastSyncStatus || (syncCfg.pending ? "Menunggu unggah otomatis..." : (syncMeta.syncKey ? "Terhubung Sync Otomatis" : "Siap"))) + '</strong>' +
        (syncCfg.lastSyncAt ? (' &bull; Kirim terakhir: ' + S.esc(syncCfg.lastSyncAt.slice(0, 19).replace("T", " "))) : "") +
        (syncCfg.lastError ? ('<div style="color:var(--danger);margin-top:4px;">Catatan Push: ' + S.esc(syncCfg.lastError) + '</div>') : "") +
        (syncMeta.lastPullError ? ('<div style="color:var(--danger);margin-top:4px;">Catatan Pull: ' + S.esc(syncMeta.lastPullError) + '</div>') : "") +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">' +
        '<button type="button" class="btn-primary btn-sm" id="btnPushCloudSnapshot">' + (isAdminSess ? 'Kirim Update ke Semua Device' : 'Kirim Data Kerja Saya (Tanpa Ubah Data Inti)') + '</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPullCloudSnapshot">Tarik Update (Smart Merge)</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPullReplaceSnapshot">Timpa Penuh dari Cloud</button>' +
        (isAdminSess ? '<button type="button" class="btn-outline btn-sm" id="btnPushMasterNative">Selaraskan ke Sheets (cloud.html)</button>' : '') +
        '</div>' +
        (gasConnected && (isAdminSess || syncMeta.syncKey)
          ? ('<div class="sub-card" style="margin:10px 0;">' +
             '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
             '<strong style="font-size:0.86rem;">Bagikan Cepat ke HP / Laptop (1-Klik Tanpa Isi Data)</strong>' +
             (isAdminSess ? '<button type="button" class="btn-outline btn-sm" id="btnRotateSyncKey">Putar Kunci</button>' : '') +
             '</div>' +
             (syncMeta.syncKey
               ? ('<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">' +
                  (qrInviteHtml ? '<div style="background:#fff;padding:6px;border-radius:8px;border:1px solid #cbd5e1;flex-shrink:0;">' + qrInviteHtml + '</div>' : '') +
                  '<div style="flex:1 1 200px;min-width:0;">' +
                  '<p style="font-size:0.77rem;color:var(--text-muted);margin:0 0 8px;">Scan QR Guru atau gunakan <strong>Pusat Distribusi Link Lengkap</strong> di bawah untuk Kepsek, Guru, TU/TAS, Ujian CBT Siswa &amp; Portal Orang Tua.</p>' +
                  '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
                  '<button type="button" class="btn-primary btn-sm" id="btnCopyGuruInvite">Salin Link Guru</button>' +
                  '<button type="button" class="btn-outline btn-sm" id="btnCopyTuInvite">Salin Link TU / TAS</button>' +
                  '<button type="button" class="btn-outline btn-sm" id="btnCopyCloudInvite">Salin Link cloud.html</button>' +
                  '</div></div></div>')
               : ('<p style="font-size:0.78rem;color:var(--text-muted);margin:0;">Klik <strong>Kirim Update ke Semua Device</strong> atau tombol <button type="button" class="btn-outline btn-sm" id="btnFetchSyncKey">Buat Link Undangan Sekolah</button> untuk menerbitkan QR &amp; Tautan Lengkap per Peran.</p>')) +
             '</div>')
          : '') +
        '<hr style="border:0;border-top:1px solid var(--border);margin:10px 0;" />' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<a href="' + S.esc(cloudInviteUrl || "cloud.html") + '" class="btn-outline btn-sm" target="_blank" rel="noopener" style="text-align:center;">Buka Portal SmartEdu Cloud &amp; Gemini AI (cloud.html)</a>' +
        '<div class="sub-card" style="padding:10px;border-color:color-mix(in srgb,var(--accent) 45%,var(--border));">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
        '<strong style="font-size:0.84rem;">Bridge Bolak-Balik 34. SiAdmin BI SMP</strong>' +
        '<a id="btnOpenSiAdminAuto" href="' + S.esc((ub && typeof ub.getSiAdminAutoConnectUrl === "function") ? ub.getSiAdminAutoConnectUrl() : "https://siadmin-bi-smp.vercel.app/") + '" target="_blank" rel="noopener" class="btn-primary btn-sm">Buka SiAdmin BI (Auto-Connect) ↗</a>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
        '<button type="button" class="btn-outline btn-sm" id="btnCopySiAdminAuto">Salin Link Auto-Connect (?gas=&amp;sync=)</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnExpSiAdminJson">Ekspor Paket SiAdmin (.json)</button>' +
        '<label class="btn-outline btn-sm" style="cursor:pointer;margin:0;">Impor JSON SiAdmin BI<input type="file" accept=".json,application/json" id="inpImpSiAdminJson" class="hidden" /></label>' +
        '</div></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        '<button type="button" class="btn-outline btn-sm" id="btnSyncLjkPull">Tarik LJK dari GAS</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnSyncLjkPush">Kirim LJK ke GAS</button>' +
        '</div></div></div></div>' +
        (canCloud && ub && typeof ub.buildInviteBundle === "function"
          ? (function () {
              var domainPref = String(ctx.inviteDomain || "");
              var tidPref = String(ctx.inviteGuruTid || "");
              var bundle = ub.buildInviteBundle({ origin: domainPref || undefined, guruTid: tidPref || undefined });
              var staffCards = bundle.filter(function (x) { return x.group === "pimpinan_staf"; });
              var stuCards = bundle.filter(function (x) { return x.group === "siswa_ortu"; });
              var guruList = (st.staff || []).filter(function (m) { return !/kepala\s*sekolah|tas|tata\s*usaha|tendik/i.test(String(m.role || "")); });
              function renderLinkCard(it) {
                var waHref = it.url ? ("https://wa.me/?text=" + encodeURIComponent(it.waText)) : "#";
                var guruPickerHtml = it.id === "guru" && guruList.length
                  ? '<div style="margin:6px 0 8px;"><label style="font-size:0.74rem;font-weight:700;display:block;margin-bottom:3px;">Personalisasi Nama Guru (Jadwal Pribadi Langsung Muncul):</label>' +
                    '<select id="selInviteGuruTid" class="select" style="font-size:0.77rem;">' +
                    '<option value=""' + (!tidPref ? ' selected' : '') + '>Semua Guru (Pilih Nama Sendiri saat Buka)</option>' +
                    guruList.map(function (g) { return '<option value="' + S.esc(g.id) + '"' + (tidPref === g.id ? ' selected' : '') + '>' + S.esc(g.name) + (g.subject ? ' • ' + S.esc(g.subject) : '') + '</option>'; }).join("") +
                    '</select></div>'
                  : '';
                return '<div class="sub-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:8px;">' +
                  '<div>' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
                  '<span class="badge ' + (it.ready ? "badge-ok" : "badge-warn") + '">' + S.esc(it.badge) + '</span>' +
                  '<span style="font-size:0.74rem;color:' + (it.ready ? "var(--ok)" : "var(--warn)") + ';font-weight:700;">' + (it.ready ? "Siap Dibagikan" : (it.requiresGas && !gasConnected ? "Butuh URL GAS" : "Butuh Kunci Sync")) + '</span>' +
                  '</div>' +
                  '<strong style="font-size:0.9rem;display:block;margin-bottom:2px;">' + S.esc(it.title) + '</strong>' +
                  '<div style="font-size:0.77rem;color:var(--text-muted);margin-bottom:6px;">Untuk: <strong>' + S.esc(it.audience) + '</strong> &bull; ' + S.esc(it.desc) + '</div>' +
                  guruPickerHtml +
                  '<input class="input" readonly data-invite-inp="' + S.esc(it.id) + '" value="' + S.esc(it.url || "(Hubungkan Server GAS & klik Buat Link Undangan terlebih dahulu)") + '" onclick="this.select()" style="font-family:monospace;font-size:0.74rem;" />' +
                  '</div>' +
                  '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
                  '<button type="button" class="btn-primary btn-sm" data-copy-invite="' + S.esc(it.id) + '" ' + (it.url ? '' : 'disabled') + '>Salin Link</button>' +
                  '<button type="button" class="btn-outline btn-sm" data-copy-wa="' + S.esc(it.id) + '" ' + (it.url ? '' : 'disabled') + '>Salin Pesan + Link WA</button>' +
                  (it.url ? '<a class="btn-outline btn-sm" href="' + S.esc(waHref) + '" target="_blank" rel="noopener">Kirim WA</a>' : '') +
                  '<button type="button" class="btn-outline btn-sm" data-qr-invite="' + S.esc(it.id) + '" ' + (it.url ? '' : 'disabled') + '>Lihat QR</button>' +
                  '</div></div>';
              }
              return '<div id="inviteHubPanel" class="panel-card" style="margin-top:14px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
                '<div><h4 style="margin-bottom:2px;">3. Pusat Distribusi Link Resmi Sekolah (Admin Tinggal Kirim)</h4>' +
                '<p class="muted-note" style="margin:0;">Pilih domain, lalu klik <strong>Salin Pesan + Link WA</strong> atau <strong>Kirim WA</strong> sesuai penerima agar tidak tertukar.</p></div>' +
                '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
                '<select id="selInviteDomain" class="select" style="width:auto;min-width:210px;">' +
                '<option value=""' + (!domainPref ? ' selected' : '') + '>Domain Saat Ini (Otomatis)</option>' +
                '<option value="https://sim-sekolah-pro.vercel.app/"' + (domainPref === "https://sim-sekolah-pro.vercel.app/" ? ' selected' : '') + '>Vercel Utama (sim-sekolah-pro.vercel.app)</option>' +
                '<option value="https://ilyas6908.github.io/sim-sekolah-pro/"' + (domainPref === "https://ilyas6908.github.io/sim-sekolah-pro/" ? ' selected' : '') + '>GitHub Pages (ilyas6908.github.io)</option>' +
                '</select>' +
                '<button type="button" class="btn-primary btn-sm" id="btnCopyAllInvites">Salin Semua Paket Link (Arsip Admin)</button>' +
                '</div></div>' +
                '<h5 style="margin:8px 0 8px;font-size:0.85rem;color:var(--accent);">A. Link untuk Pimpinan, Guru &amp; TU / TAS (Otomatis Sinkron Data Sekolah)</h5>' +
                '<div class="grid-2" style="margin-bottom:14px;">' + staffCards.map(renderLinkCard).join("") + '</div>' +
                '<h5 style="margin:8px 0 8px;font-size:0.85rem;color:var(--accent);">B. Link untuk Siswa &amp; Orang Tua (Ujian CBT, Nilai, Izin Online &amp; Cek QR)</h5>' +
                '<div class="grid-2">' + stuCards.map(renderLinkCard).join("") + '</div>' +
                '<div id="inviteQrPreviewBox" class="sub-card" style="display:none;margin-top:12px;text-align:center;"></div>' +
                '</div>';
            })()
          : '') +
        '<div id="ecosystemVersionPanel" class="panel-card" style="margin-top:14px;"></div>';
    } else if (sub === "ortu") {
      var verifiedStu = typeof S.getVerifiedStudentSession === "function" ? S.getVerifiedStudentSession() : null;
      var stuForCard = verifiedStu ? st.students.find(function (x) { return x.id === verifiedStu.studentId; }) : null;
      var cardHtml = "";
      if (stuForCard) {
        var grdStu = st.grades.find(function (g) { return g.studentId === stuForCard.id; });
        var scoreStu = grdStu ? S.computeWeightedFinal(grdStu) : 0;
        var attStu = st.attendance.filter(function (a) { return a.studentId === stuForCard.id; });
        var hCnt = attStu.filter(function (a) { return a.status === "H" || a.status === "T"; }).length;
        var siCnt = attStu.filter(function (a) { return a.status === "S" || a.status === "I"; }).length;
        var qrStu = typeof S.buildStudentQrPayload === "function"
          ? S.buildStudentQrPayload(stuForCard)
          : (String(stuForCard.name || "-") + " | " + String(stuForCard.className || "-"));
        var qrStuSvg = typeof S.buildRealQrSvg === "function" ? S.buildRealQrSvg(qrStu, 108) : S.buildQrMatrixSvg(qrStu, 108);
        var hasFaceStu = Boolean(stuForCard.faceEnrolled || stuForCard.faceTemplateHash || stuForCard.faceTemplateJson);
        var hasWaStu = typeof S.isValidWaNumber === "function" ? S.isValidWaNumber(stuForCard.parentPhone) : Boolean(stuForCard.parentPhone);
        cardHtml = '<div class="panel-card" style="margin-bottom:14px;border-color:var(--ok);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
          (stuForCard.faceThumb ? ('<img src="' + S.esc(stuForCard.faceThumb) + '" alt="Foto Wajah" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid var(--accent);" />') : '') +
          '<div><span class="badge badge-ok">Terverifikasi NIS • ' + S.esc(stuForCard.nis) + '</span> <h4 style="display:inline-block;margin:0 0 0 6px;">' + S.esc(stuForCard.name) + ' (' + S.esc(stuForCard.className) + ')</h4></div></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;"><a class="btn-outline btn-sm" href="ujian.html">Buka Ujian CBT</a><button type="button" class="btn-outline btn-sm" id="btnStuPortalLogout">Keluar Akun Siswa</button></div>' +
          '</div>' +
          '<div class="sub-card" style="margin-bottom:10px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;font-size:0.8rem;border-color:color-mix(in srgb,var(--accent) 40%,var(--border));">' +
            '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">' +
              '<div style="background:#ffffff;padding:6px;border-radius:8px;border:1px solid #cbd5e1;flex-shrink:0;">' + qrStuSvg + '</div>' +
              '<div><div style="font-weight:800;font-size:0.88rem;color:var(--accent);">Kartu Pelajar QR Digital (Bersih &amp; Semua Kamera)</div>' +
              '<div><strong>Isi QR:</strong> ' + S.esc(qrStu) + '</div>' +
              '<div><strong>NIS:</strong> ' + S.esc(stuForCard.nis || "-") + ' &bull; <strong>NISN:</strong> ' + S.esc(stuForCard.nisn || "-") + '</div>' +
              '<div style="font-size:0.72rem;color:var(--text-muted);margin-top:2px;">Tunjukkan QR ini ke kamera absensi gerbang sekolah bila deteksi wajah terkendala.</div></div>' +
            '</div>' +
          '</div>' +
          '<div class="sub-card" style="margin-bottom:10px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:center;font-size:0.8rem;">' +
          '<div>' +
          '<div style="margin-bottom:4px;"><strong>Status Wajah:</strong> ' + (hasFaceStu ? '<span class="badge badge-ok">Wajah Anda sudah tersimpan ✓' + (stuForCard.faceEnrolledAt ? ' (' + S.esc(stuForCard.faceEnrolledAt) + ')' : '') + '</span>' : '<span class="badge badge-warn">Belum pernah verifikasi wajah</span>') + '</div>' +
          (function () {
            var ortuWaInfo = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(stuForCard.parentPhone, stuForCard.parentPhoneUpdatedAt) : { status: hasWaStu ? "fresh" : "missing", label: "", waMeDigits: "" };
            var clsB = ortuWaInfo.status === "fresh" ? "badge-ok" : (ortuWaInfo.status === "stale" ? "badge-warn" : "badge-danger");
            return '<div><strong>No. WA Aktif Ortu/Siswa:</strong> <span class="badge ' + clsB + '">' + (hasWaStu ? S.esc(stuForCard.parentPhone) + ' • ' + S.esc(ortuWaInfo.label) : 'Belum diisi — wajib lengkapi!') + '</span></div>';
          })() +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
          '<input id="ortuQuickWaInp" class="input" style="width:175px;" value="' + S.esc(stuForCard.parentPhone || "") + '" placeholder="No. WA aktif 08..." />' +
          '<button type="button" class="btn-primary btn-sm" id="btnOrtuSaveWa">Simpan / Update No. WA</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnOrtuTestWa">Tes WA</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnOrtuOpenVerifyModal">' + (hasFaceStu ? "Perbarui Wajah" : "Rekam Wajah Sekarang") + '</button>' +
          '</div></div>' +
          '<div class="grid-3">' +
          '<div class="kpi-box"><div class="kpi-label">Nilai Akhir Terbobot</div><div class="kpi-val">' + scoreStu + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">Status KKTP (' + st.kktpThreshold + ')</div><div class="kpi-val" style="font-size:1rem;">' + (scoreStu >= st.kktpThreshold ? "Tuntas" : "Pendampingan") + '</div></div>' +
          '<div class="kpi-box"><div class="kpi-label">Kehadiran Tercatat</div><div class="kpi-val" style="font-size:1rem;">' + hCnt + ' Hadir • ' + siCnt + ' S/I</div></div>' +
          '</div><div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;"><a class="btn-outline btn-sm" href="cek.html?data=' + encodeURIComponent(qrStu) + '">Verifikasi Keaslian Laporan QR (cek.html)</a>' +
          (stuForCard.nisn ? '<button type="button" class="btn-outline btn-sm" id="btnOrtuCopyNisn" data-nisn="' + S.esc(stuForCard.nisn) + '">Salin NISN Saya (' + S.esc(stuForCard.nisn) + ')</button>' : '') +
          '<button type="button" class="btn-primary btn-sm" id="btnOrtuPrintKtpCard">' + ico("idCard", 14) + ' Cetak Kartu Saya (Ukuran KTP)</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnOrtuDownloadQrPng">Unduh QR PNG HD</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnOrtuShareQrWa">Kirim QR ke WA</button>' +
          '</div></div>';
      }
      var pipStuHref = stuForCard && stuForCard.nisn ? ("pip/index.html?mode=lapor&nisn=" + encodeURIComponent(stuForCard.nisn)) : "pip/index.html?mode=lapor";
      var pipHelpCard = '<div class="panel-card" style="margin-bottom:12px;">' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
          '<div><h4 style="margin:0;">Layanan Bantuan PIP, Aktivasi SimPel &amp; Laporan Dana</h4>' +
          '<small style="color:var(--text-muted);">Cek status penerima PIP dengan NISN + NIK, lalu lengkapi laporan dana &amp; foto berkas secara mandiri.</small></div>' +
          '<span class="badge badge-ok">Siswa &amp; Orang Tua</span>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:8px;">' +
          '<a class="btn-primary btn-sm" href="' + pipStuHref + '" target="_blank" rel="noopener noreferrer">Lapor Dana &amp; Unggah Foto PIP &#8599;</a>' +
          '<a class="btn-outline btn-sm" href="https://pip.kemendikdasmen.go.id/" target="_blank" rel="noopener noreferrer">Cek Penerima SIPINTAR PIP &#8599;</a>' +
          '<a class="btn-outline btn-sm" href="https://nisn.data.kemendikdasmen.go.id/" target="_blank" rel="noopener noreferrer">Cek NISN Resmi &#8599;</a>' +
          '<a class="btn-outline btn-sm" href="https://ipusnas.id/" target="_blank" rel="noopener noreferrer">iPusnas Gratis &#8599;</a>' +
        '</div>' +
        '<div class="sub-card" style="font-size:0.78rem;"><strong>Panduan Aktivasi Rekening SimPel (BRI/BNI/BSI) &amp; Berkas Laporan Dinas:</strong><br>' +
        '1. Surat Keterangan Pencairan / Aktivasi Rekening dari sekolah &bull; 2. Fotokopi KK &bull; 3. Fotokopi KTP Ayah &amp; Ibu (atas–bawah) &bull; 4. Fotokopi Akta Lahir &bull; 5. Foto anak pegang uang saat pencairan, foto barang &amp; nota pembelian.</div>' +
      '</div>';
      html += cardHtml + pipHelpCard + '<div class="grid-2">' +
        (roleNow === "SISWA_ORTU" && stuForCard
          ? '<div class="panel-card"><h4>Akun Siswa &amp; Orang Tua Aktif</h4><p class="muted-note" style="margin:6px 0 10px;">Data laporan ditampilkan khusus untuk peserta didik yang sedang login agar privasi antarsiswa tetap terjaga.</p><a class="btn-primary btn-sm" href="ujian.html">Masuk Ruang Ujian Online (CBT)</a></div>'
          : ('<form id="webParentForm" class="panel-card"><h4>Masuk Portal Siswa / Orang Tua (NIS + Tanggal Lahir)</h4>' +
             '<div class="field-group"><label class="field-label">NIS / NISN</label><input id="wpNis" class="input" required placeholder="Contoh: 2401001" /></div>' +
             '<div class="field-group"><label class="field-label">Tanggal Lahir (HH-BB-TTTT)</label><input id="wpDob" class="input" required placeholder="Contoh: 15-08-2013" /></div>' +
             '<button type="submit" class="btn-primary btn-sm">Lihat Laporan Siswa</button></form>')) +
        '<form id="leaveSubmitForm" class="panel-card"><h4>Ajukan Izin / Sakit Online ke Wali Kelas</h4>' +
        '<div class="grid-2"><input id="lvName" class="input" required value="' + S.esc(stuForCard ? stuForCard.name : "") + '" ' + (stuForCard ? "readonly" : "") + ' placeholder="Nama Siswa" /><input id="lvNis" class="input" required value="' + S.esc(stuForCard ? stuForCard.nis : "") + '" ' + (stuForCard ? "readonly" : "") + ' placeholder="NIS" /></div>' +
        '<div class="grid-2" style="margin-top:8px;"><select id="lvType" class="select"><option value="IZIN">Izin</option><option value="SAKIT">Sakit</option></select><input id="lvDate" type="date" class="input" value="' + S.todayIso() + '" /></div>' +
        '<input id="lvReason" class="input" style="margin-top:8px;" required placeholder="Keterangan singkat..." />' +
        '<button type="submit" class="btn-outline btn-sm" style="margin-top:8px;">Kirim Pengajuan</button></form></div>' +
        '<div id="wpResultBox" style="margin-top:12px;"></div>';
    } else if (sub === "pengumuman") {
      var editAnn = canAnnounce && ctx.editAnnId ? st.announcements.find(function (x) { return x.id === ctx.editAnnId; }) : null;
      if (!canAnnounce || (ctx.editAnnId && !editAnn)) ctx.editAnnId = null;
      html += '<div class="grid-2">' +
        (canAnnounce
          ? ('<form id="annForm" class="panel-card ' + (editAnn ? "edit-form-active" : "") + '">' +
             (editAnn ? '<div class="edit-banner"><span>Mengedit Pengumuman</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditAnn">Batal</button></div>' : "") +
             '<h4>' + (editAnn ? "Edit Pengumuman Sekolah" : "Terbitkan Pengumuman Sekolah") + '</h4>' +
             '<input id="anTitle" class="input" required value="' + S.esc(editAnn ? editAnn.title : "") + '" placeholder="Judul Pengumuman" style="margin-bottom:8px;" />' +
             '<textarea id="anBody" class="textarea" rows="2" required placeholder="Isi pengumuman...">' + S.esc(editAnn ? editAnn.body : "") + '</textarea>' +
             '<div class="grid-3" style="margin-top:8px;">' +
             '<select id="anPrio" class="select" title="Prioritas pengumuman">' +
             ["Info", "Penting", "Darurat"].map(function (p) { return '<option value="' + p + '"' + ((editAnn ? editAnn.priority : "Info") === p ? ' selected' : '') + '>Prioritas: ' + p + '</option>'; }).join("") +
             '</select>' +
             '<select id="anAud" class="select" title="Target audiens">' +
             [["Semua", "Semua Peran"], ["GURU", "Khusus Guru"], ["SISWA_ORTU", "Khusus Siswa/Ortu"], ["TAS", "Khusus TAS/TU"]].map(function (o) { return '<option value="' + o[0] + '"' + ((editAnn ? editAnn.audience : "Semua") === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join("") +
             '</select>' +
             '<input id="anExp" class="input" type="date" value="' + S.esc(editAnn ? (editAnn.expiresAt || "") : "") + '" title="Masa berlaku pengumuman (kosongkan bila permanen)" />' +
             '</div>' +
             '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">' +
             '<button type="submit" class="btn-primary btn-sm">' + (editAnn ? "Simpan Perubahan" : "Terbitkan Pengumuman") + '</button>' +
             '<button type="button" class="btn-outline btn-sm" id="btnCopyWaBroadcastAnn">Salin WA Massal (+628...)</button>' +
             '</div>')
          : '<div id="annForm" class="panel-card"><h4>Papan Pengumuman Sekolah (' + S.esc(S.roleDisplayLabel()) + ')</h4><p class="muted-note" style="margin:4px 0 8px;">Mode baca pengumuman resmi sekolah.</p>') +
        '<div style="margin-top:12px;">' + (st.announcements.length ? st.announcements.map(function (a) {
          var pBadge = a.priority === "Darurat"
            ? '<span class="badge" style="background:#dc2626;color:#fff;">DARURAT</span> '
            : (a.priority === "Penting" ? '<span class="badge badge-warn">PENTING</span> ' : '<span class="badge">INFO</span> ');
          var audBadge = a.audience && a.audience !== "Semua" ? (' <span class="badge">' + S.esc(a.audience) + '</span>') : '';
          var expTxt = a.expiresAt ? (' • s.d. ' + S.esc(a.expiresAt)) : '';
          return '<div class="sub-card" style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:start;gap:8px;flex-wrap:wrap;"><div>' + pBadge + '<strong>' + S.esc(a.title) + '</strong>' + audBadge + '<br><small>' + S.esc(a.body) + '</small><br><small style="color:var(--text-muted);">' + S.esc(a.date || "") + expTxt + '</small></div>' +
            (canAnnounce ? ('<div class="action-row"><button type="button" class="btn-outline btn-sm" data-edit-ann="' + S.esc(a.id) + '">' + ico("edit", 13) + ' Edit</button>' +
            '<button type="button" class="btn-danger btn-sm" data-del-ann="' + S.esc(a.id) + '">' + ico("trash", 13) + ' Hapus</button></div>') : '') + '</div>';
        }).join("") : '<div class="sub-card">Belum ada pengumuman sekolah.</div>') + '</div>' + (canAnnounce ? '</form>' : '</div>') +
        (roleNow === "SISWA_ORTU"
          ? ('<div class="panel-card"><h4>Informasi Ujian &amp; Verifikasi Dokumen</h4><p class="muted-note" style="margin:8px 0 12px;">Gunakan tautan di bawah untuk membuka ruang ujian CBT resmi atau memvalidasi keaslian rapor/surat sekolah.</p><div style="display:flex;flex-wrap:wrap;gap:8px;"><a href="ujian.html" class="btn-primary btn-sm">Portal Ujian CBT</a><a href="cek.html" class="btn-outline btn-sm">Cek Keaslian QR</a></div></div>')
          : ('<div class="panel-card"><h4>Audit Log Aktivitas (' + st.auditLogs.length + ')</h4>' +
             '<div style="max-height:280px;overflow-y:auto;">' +
             (st.auditLogs.length ? st.auditLogs.slice(0, 30).map(function (l) {
               return '<div class="sub-card" style="padding:8px;margin-bottom:6px;font-size:0.78rem;"><strong>[' + S.esc(l.role) + '] ' + S.esc(l.action) + '</strong><br>' + S.esc(l.detail) + '<br><small style="color:var(--text-muted)">' + S.esc(l.at.slice(0, 19).replace("T", " ")) + '</small></div>';
             }).join("") : '<div class="sub-card">Belum ada aktivitas tercatat.</div>') +
             '</div></div>')) + '</div>';
    } else if (sub === "mitra") {
      var canManagePartners = roleNow === "ADMIN" || (typeof S.canRole === "function" && S.canRole("manageSchoolIdentity"));
      var mitraList = typeof S.getVisiblePartnerLinks === "function" ? S.getVisiblePartnerLinks(roleNow, canManagePartners) : [];
      var mitraAiCount = mitraList.filter(function (p) { return p.category === "AI Gratis 2026"; }).length;
      var mitraEduCount = mitraList.length - mitraAiCount;
      html += '<div class="panel-card" style="margin-bottom:12px;">' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">' +
          '<div><h4 style="margin:0;">Mitra, Tautan Pendidikan &amp; Alat AI Gratis 2026 (' + mitraList.length + ')</h4>' +
          '<p class="muted-note" style="margin:3px 0 0;">Sekali klik langsung menuju portal resmi (SIPINTAR PIP, Kemendikdasmen, Rumah Pendidikan, NISN, SIBI) serta <strong>10 Alat AI Gratis 2026</strong> lengkap dengan tombol <em>Petunjuk Fitur</em>.' + (roleNow === "SISWA_ORTU" ? ' Ditampilkan khusus layanan yang relevan bagi Siswa &amp; Orang Tua.' : '') + '</p></div>' +
          (canManagePartners
            ? '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
                '<button type="button" class="btn-primary btn-sm" id="btnAddPartnerLink">' + ico("plus", 14) + ' Tambah Mitra</button>' +
                '<button type="button" class="btn-outline btn-sm" id="btnResetPartnerLinks">Reset Default Resmi</button>' +
              '</div>'
            : '<span class="badge">' + S.esc(S.roleDisplayLabel()) + '</span>') +
        '</div>' +
        (mitraAiCount > 0
          ? '<div class="partner-filter-bar" role="tablist" aria-label="Filter kategori mitra">' +
              '<button type="button" class="partner-filter-chip is-active" data-ws-mitra-filter="all">Semua (' + mitraList.length + ')</button>' +
              '<button type="button" class="partner-filter-chip" data-ws-mitra-filter="edu">Resmi &amp; Pendidikan (' + mitraEduCount + ')</button>' +
              '<button type="button" class="partner-filter-chip" data-ws-mitra-filter="ai">Alat AI Gratis 2026 (' + mitraAiCount + ')</button>' +
            '</div>'
          : '') +
        '<div class="partner-cards-grid" id="wsMitraCardsGrid">' +
        mitraList.map(function (p) {
          var isOff = p.enabled === false;
          var isAi = p.category === "AI Gratis 2026";
          var hasFeat = Array.isArray(p.features) && p.features.length > 0;
          var featHtml = hasFeat
            ? '<details class="partner-features"><summary>Petunjuk Fitur (' + p.features.length + ')</summary><ul>' +
              p.features.map(function (f) { return '<li>' + S.esc(f) + '</li>'; }).join("") +
              '</ul></details>'
            : '';
          var roleHint = (!Array.isArray(p.roles) || p.roles.indexOf("ALL") >= 0) ? "Semua Peran" : "Khusus " + p.roles.join("/");
          var actionBtn = (p.isExternal && p.resolvedUrl)
            ? '<a class="btn-primary btn-sm" href="' + S.esc(p.resolvedUrl) + '" target="_blank" rel="noopener noreferrer">Buka &#8599;</a>'
            : (p.isInternal ? '<button type="button" class="btn-primary btn-sm" data-open-partner-ws="' + S.esc(p.ws) + '" data-open-partner-sub="' + S.esc(p.sub || "") + '">Buka &#8594;</button>'
              : (p.resolvedUrl ? '<a class="btn-primary btn-sm" href="' + S.esc(p.resolvedUrl) + '" target="_blank" rel="noopener noreferrer">Buka &#8599;</a>' : '<span class="badge">Isi di Atur Sekolah</span>'));
          return '<div class="partner-card-tile" data-mitra-grp="' + (isAi ? "ai" : "edu") + '"' + (isOff ? ' style="opacity:0.55;"' : '') + '>' +
            '<div><strong><span class="partner-dot" style="background:' + S.esc(p.color || "#0ea5e9") + ';color:' + S.esc(p.color || "#0ea5e9") + ';"></span>' + S.esc(p.label) + (isOff ? ' <span class="badge">Nonaktif</span>' : '') + '</strong>' +
            '<p style="margin-top:5px;">' + S.esc(p.desc || "") + '</p>' + featHtml + '</div>' +
            '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-top:6px;">' +
              '<div style="display:flex;gap:4px;flex-wrap:wrap;"><span class="badge' + (isAi ? ' partner-badge-ai' : '') + '">' + S.esc(p.category || "Mitra") + '</span>' + (p.clicks > 0 ? '<span class="badge badge-ok" style="font-size:0.62rem;">' + p.clicks + '&times; dibuka</span>' : '') + (canManagePartners ? '<span class="badge" style="font-size:0.62rem;">' + S.esc(roleHint) + '</span>' : '') + '</div>' +
              actionBtn +
            '</div>' +
            (canManagePartners && p.id !== "sekolah"
              ? '<div class="action-row" style="margin-top:6px;border-top:1px dashed var(--border);padding-top:6px;">' +
                '<button type="button" class="btn-outline btn-sm" data-edit-partner="' + S.esc(p.id) + '">' + ico("edit", 12) + ' Edit</button>' +
                '<button type="button" class="btn-outline btn-sm" data-toggle-partner="' + S.esc(p.id) + '">' + (isOff ? "Aktifkan" : "Nonaktifkan") + '</button>' +
                '<button type="button" class="btn-danger btn-sm" data-del-partner="' + S.esc(p.id) + '">' + ico("trash", 12) + ' Hapus</button>' +
                '</div>'
              : '') +
          '</div>';
        }).join("") +
        '</div></div>';
    } else if (sub === "backup") {
      var perCtxBak = typeof S.getPeriodContext === "function" ? S.getPeriodContext() : { periods: [], active: {}, view: {}, policy: {} };
      var perPolicy = perCtxBak.policy || { lockArchiveForNonAdmin: true, allowAdminEditArchive: true };
      html += (!canBackup ? authorityBannerHtml(S.roleDisplayLabel(), "Pemulihan Backup (Restore Timpa Database) dan <strong>Tutup Tahun / Kunci Periode</strong> hanya dapat dijalankan oleh <strong>Admin Lembaga</strong>. Unduh cadangan tetap tersedia.") : "") +
        '<div class="grid-2">' +
        '<div class="panel-card"><h4>Backup &amp; Restore Data (JSON &amp; AES-256-GCM)</h4>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;">' +
        '<button type="button" class="btn-primary btn-sm" id="btnDlBackupJson">' + ico("download", 14) + ' Unduh Backup .json</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnDlBackupSha">Backup + SHA-256</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnVerifyBackupSha">Cek Integritas</button>' +
        '<label class="btn-outline btn-sm" style="cursor:pointer;">Pulihkan .json<input type="file" id="inpRestoreJson" accept=".json" style="display:none;" /></label>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">Kata Sandi Enkripsi AES-256-GCM</label><input id="aesPass" type="password" class="input" placeholder="Minimal 6 karakter" /></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        '<button type="button" class="btn-outline btn-sm" id="btnDlAes">' + ico("lock", 14) + ' Unduh Cadangan Terenkripsi (.simbackup)</button>' +
        '<label class="btn-outline btn-sm" style="cursor:pointer;">Buka .simbackup<input type="file" id="inpRestoreAes" accept=".simbackup,.json" style="display:none;" /></label>' +
        '</div></div>' +
        '<div class="panel-card"><h4>Brankas Lintas Semester &amp; Tutup Tahun Pelajaran</h4>' +
        '<p style="font-size:0.8rem;color:var(--text-muted);margin:6px 0 8px;">Periode Aktif: <strong>' + S.esc((st.activePeriod ? st.activePeriod.semester + " " + st.activePeriod.academicYear : (st.school.semester + " " + st.school.academicYear))) + '</strong>. Semua data semester/tahun sebelumnya tersimpan aman dan dapat dipanggil kapan saja.</p>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">' +
        '<button type="button" class="btn-primary btn-sm" id="btnOpenPerMgr">+ Buka Semester / TP Baru</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnCloseYear">Kunci Arsip Periode &amp; Berita Acara QR</button>' +
        '</div>' +
        (canBackup ? ('<div style="font-size:0.78rem;margin-bottom:8px;padding:8px;border-radius:8px;background:var(--surface-soft);">' +
          '<label style="display:flex;align-items:center;gap:6px;margin-bottom:4px;cursor:pointer;"><input type="checkbox" id="chkLockArchNonAdm" ' + (perPolicy.lockArchiveForNonAdmin !== false ? 'checked' : '') + ' /> Mode Baca Aman untuk Guru/TAS saat membuka periode lama</label>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="chkAllowAdmEditArch" ' + (perPolicy.allowAdminEditArchive !== false ? 'checked' : '') + ' /> Izinkan Admin mengedit/melengkapi data periode sebelumnya</label>' +
          '</div>') : '') +
        '<div style="max-height:175px;overflow-y:auto;">' + (perCtxBak.periods || []).map(function (p) {
          return '<div class="period-vault-row ' + (p.isViewing ? 'is-viewing' : '') + '">' +
            '<div><strong>TP ' + S.esc(p.academicYear) + ' • ' + S.esc(p.semester) + '</strong> ' +
            (p.isActive ? '<span class="badge badge-ok">Aktif</span> ' : '') +
            (p.isViewing ? '<span class="badge">Dibuka</span> ' : '') +
            (p.archived ? '<span class="badge badge-warn">Terkunci' + (p.archiveCode ? ' ' + S.esc(p.archiveCode) : '') + '</span>' : '') +
            '<div style="font-size:0.72rem;color:var(--text-muted);">Siswa ' + p.stats.students + ' • Nilai ' + p.stats.grades + ' • Jurnal ' + p.stats.journals + ' • Jadwal ' + p.stats.schedule + '</div></div>' +
            '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
            (!p.isViewing ? '<button type="button" class="btn-outline btn-sm" data-bak-open="' + S.esc(p.key) + '">Panggil</button>' : '') +
            (!p.isActive && canBackup ? '<button type="button" class="btn-primary btn-sm" data-bak-act="' + S.esc(p.key) + '">Aktifkan</button>' : '') +
            (p.archived && canBackup ? '<button type="button" class="btn-outline btn-sm" data-bak-unseal="' + S.esc(p.key) + '">Buka Kunci</button>' : '') +
            '</div></div>';
        }).join("") + '</div>' +
        (st.archives.length ? '<div style="margin-top:8px;font-size:0.75rem;color:var(--text-muted);">Kode Berita Acara: ' + st.archives.slice(0, 4).map(function (ar) { return '<code>' + S.esc(ar.code) + '</code> (' + S.esc(ar.year) + ')'; }).join(", ") + '</div>' : '') +
        '</div></div>';
    } else {
      html += '<div class="grid-kpi">' +
        '<div class="kpi-box"><div class="kpi-label">Skor Kesehatan Data</div><div class="kpi-val">' + health.score + '%</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Siswa / GTK</div><div class="kpi-val">' + st.students.length + ' / ' + st.staff.length + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Perangkat / Soal</div><div class="kpi-val">' + st.documents.length + ' / ' + st.questions.length + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Nilai / Jadwal</div><div class="kpi-val">' + st.grades.length + ' / ' + st.wakaSchedule.length + '</div></div>' +
        '</div>' +
        (function () {
          var kpi = (global.SimQrAddons && typeof global.SimQrAddons.getMonthlySummaryKpi === "function")
            ? global.SimQrAddons.getMonthlySummaryKpi(S.todayIso().slice(0, 7))
            : null;
          if (!kpi) return '';
          return '<div class="panel-card" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">' +
            '<div><h4 style="margin:0 0 3px;">Presensi QR Guru / GTK Bulan ' + S.esc(kpi.ym) + '</h4>' +
            '<div style="font-size:0.82rem;color:var(--text-muted);">Rata-rata Hadir: <strong style="color:var(--accent);">' + kpi.avgPct + '%</strong> &bull; Total Scan Hadir: <strong>' + kpi.totalHadir + '</strong> &bull; DL: <strong>' + kpi.totalDl + '</strong> &bull; Izin/Sakit: <strong>' + kpi.totalIzinSakit + '</strong> &bull; Telat: <strong>' + kpi.totalTelat + '</strong> (' + kpi.activeDaysCount + ' hari aktif)</div></div>' +
            '<button type="button" class="btn-outline btn-sm" id="btnExecOpenStaffAtt">Buka Rekap Presensi QR Guru &rarr;</button>' +
          '</div>';
        })() +
        (function () {
          var docs = Array.isArray(st.documents) ? st.documents : [];
          if (!global.SimModulAiFree || typeof global.SimModulAiFree.auditDraft !== "function") return '';
          var total = docs.length;
          var sum = 0, ready = 0;
          docs.forEach(function (d) {
            var a = global.SimModulAiFree.auditDraft(d);
            sum += a.score;
            if (a.score >= 85) ready++;
          });
          var avg = total ? Math.round(sum / total) : 0;
          var col = !total ? "var(--text-muted)" : (avg >= 85 ? "#10b981" : (avg >= 65 ? "#f59e0b" : "#ef4444"));
          return '<div class="panel-card" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">' +
            '<div><h4 style="margin:0 0 3px;">Kesiapan Perangkat Ajar / Modul (Audit Otomatis)</h4>' +
            '<div style="font-size:0.82rem;color:var(--text-muted);">' +
            (total
              ? 'Rata-rata Skor: <strong style="color:' + col + ';">' + avg + '/100</strong> &bull; <strong>' + ready + '</strong> dari <strong>' + total + '</strong> modul Siap Cetak Supervisi (&ge;85).'
              : 'Belum ada draf perangkat ajar di Studio RPP+. Gunakan tombol <strong>Prompt AI Gratis / Pustaka Template</strong> untuk memulai.') +
            '</div></div>' +
            '<button type="button" class="btn-outline btn-sm" id="btnExecOpenRppKoleksi">Tinjau Koleksi &amp; Supervisi &rarr;</button>' +
          '</div>';
        })() +
        '<div id="execAnalyticsCharts" class="grid-2" style="margin-bottom:14px;">' +
        '<div class="panel-card"><h4>Grafik Rata-Rata Nilai &amp; Kehadiran per Kelas</h4><div class="chart-card-canvas"><canvas id="chartExecGradesCanvas" height="190" style="display:none;"></canvas><div id="chartExecGradesFallback"></div></div></div>' +
        '<div class="panel-card"><h4>Ringkasan Arus Kas BOS &amp; Komposisi Data</h4><div class="chart-card-canvas"><canvas id="chartExecFinanceCanvas" height="190" style="display:none;"></canvas><div id="chartExecFinanceFallback"></div></div></div>' +
        '</div>' +
        '<div class="panel-card" style="margin-bottom:14px;"><h4>Kustomisasi Tema Aksen Sekolah</h4>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">' +
        S.ACCENT_OPTIONS.map(function (opt) {
          return '<button type="button" class="ws-subtab ' + (st.accentTheme === opt.id ? "is-active" : "") + '" data-accent-pick="' + opt.id + '">' + S.esc(opt.label) + '</button>';
        }).join("") +
        '</div>' +
        '<div style="margin-top:10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
        '<span style="font-size:0.78rem;font-weight:700;color:var(--text-muted);">Gaya Garis Menyala Navbar 4 Warna:</span>' +
        (function () {
          var gCur = "normal";
          try { gCur = localStorage.getItem("sim_nav_glow_mode_v1") || "normal"; } catch (e) {}
          return [["calm", "Tenang"], ["normal", "Sedang"], ["vivid", "Menyala"]].map(function (g) {
            return '<button type="button" class="ws-subtab ' + (gCur === g[0] ? "is-active" : "") + '" data-nav-glow-pick="' + g[0] + '">' + g[1] + '</button>';
          }).join("");
        })() +
        '</div></div>' +
        '<div class="grid-2">' +
        '<div class="panel-card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><h4>Kesehatan Data &amp; Duplikat</h4>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPrintHealth">Cetak PDF</button></div>' +
        (health.issues.length ? health.issues.slice(0, 6).map(function (i) {
          return '<div class="sub-card" style="margin-bottom:6px;font-size:0.8rem;"><span class="badge ' + (i.sev === "CRITICAL" ? "badge-danger" : "badge-warn") + '">' + S.esc(i.cat) + '</span> ' + S.esc(i.msg) + '</div>';
        }).join("") : '<div class="sub-card" style="color:var(--ok);font-weight:700;">Semua data bersih (0 duplikat NIS/NISN/NIP, 0 bentrok jadwal).</div>') +
        '</div>' +
        '<div class="panel-card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><h4>Kesiapan Akreditasi 8 SNP</h4>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPrint8Snp">Cetak 8 SNP PDF</button></div>' +
        (snp8Appr && snp8Appr.approved ? '<div class="sub-card" style="margin-bottom:8px;border-color:var(--ok);font-size:0.78rem;"><strong>Disahkan Kepala Sekolah:</strong> ' + S.esc(snp8Appr.by || "Kepala Sekolah") + ' &bull; Kode <code>' + S.esc(snp8Appr.code || "-") + '</code></div>' : '') +
        snps.map(function (s8) {
          var pct = Math.min(100, Math.round((s8.ready / s8.target) * 100));
          return '<div style="margin-bottom:6px;font-size:0.78rem;"><div style="display:flex;justify-content:space-between;"><span><strong>' + s8.code + " " + S.esc(s8.name) + '</strong></span><span>' + pct + '%</span></div>' +
            '<div style="height:6px;background:var(--surface-soft);border-radius:999px;overflow:hidden;"><div style="width:' + pct + '%;height:100%;background:var(--accent);"></div></div></div>';
        }).join("") +
        '</div></div>';
    }

    root.innerHTML = html;

    if (sub === "otoritas") {
      if (!canAuthority) lockControls(root, ["#authorityPolicyForm input, #authorityPolicyForm button"]);
      if (!canPuk) lockControls(root, ["#recoveryPukForm input, #recoveryPukForm button"]);
      if (!canApprove) lockControls(root, ["[data-app-note], [data-approve-doc], [data-unapprove-doc]"]);
    }
    if (sub === "cloud" && !canCloud) {
      var cloudLockList = [
        "#chkAutoCloudSync", "#chkMasterLockSync", "#chkSyncNativeSheets",
        "#btnPushCloudSnapshot", "#btnPushMasterNative", "#btnRotateSyncKey", "#btnFetchSyncKey"
      ];
      if (curGasConnected && curSyncMeta.syncKey) {
        cloudLockList.push("#gasUrlInput, #syncKeyInput, #gasUrlForm button[type='submit'], #btnClearGasUrl");
      }
      lockControls(root, cloudLockList);
    }
    if (sub === "backup" && !canBackup) {
      lockControls(root, ["#inpRestoreJson, #inpRestoreAes, #btnCloseYear"]);
    }
    if (sub === "cloud") {
      var ecoHost = root.querySelector("#ecosystemVersionPanel");
      if (ecoHost) mountEcosystemVersionPanel(ecoHost);
    }

    root.querySelectorAll("[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-sub")); });
    });

    var btnAuthOpenPortal = root.querySelector("#btnAuthOpenPortal");
    if (btnAuthOpenPortal) btnAuthOpenPortal.addEventListener("click", function () {
      var pBtn = document.getElementById("btnPortalModal");
      if (pBtn) pBtn.click();
    });

    var btnSaveAutoLock = root.querySelector("#btnSaveAutoLock");
    if (btnSaveAutoLock) btnSaveAutoLock.addEventListener("click", function () {
      var sel = root.querySelector("#secAutoLockSel");
      var mins = sel ? Math.max(0, Number(sel.value) || 0) : 15;
      if (typeof S.updateSecurityMeta === "function") S.updateSecurityMeta({ autoLockMinutes: mins });
      if (typeof global.SimResetIdleTimer === "function") global.SimResetIdleTimer();
      ui().toast("AUTO-LOCK DISIMPAN", "Penguncian layar otomatis", mins > 0 ? ("Aktif setelah " + mins + " menit idle.") : "Dinonaktifkan.");
      ctx.render();
    });

    var btnSecLockNow = root.querySelector("#btnSecLockNow");
    if (btnSecLockNow) btnSecLockNow.addEventListener("click", function () {
      if (typeof global.SimTriggerIdleLock === "function") global.SimTriggerIdleLock(true);
    });

    var btnExportSimbak = root.querySelector("#btnExportSimbak");
    if (btnExportSimbak) btnExportSimbak.addEventListener("click", async function () {
      var pw = typeof global.prompt === "function" ? global.prompt("Buat passphrase enkripsi Backup .simbak (minimal 6 karakter):") : "";
      if (!pw) return;
      try {
        var encPayload = await S.exportEncryptedBackup(pw);
        var dtTag = (S.todayIso ? S.todayIso() : "backup").replace(/-/g, "");
        S.downloadBlob("simsekolah-backup-" + dtTag + ".simbak", encPayload, "application/json");
        ui().toast("BACKUP TERENKRIPSI", "AES-256-GCM selesai", "File .simbak aman disimpan di Drive/flashdisk.");
        ctx.render();
      } catch (err) {
        ui().toast("GAGAL ENKRIPSI", "Backup .simbak dibatalkan", (err && err.message) || String(err));
      }
    });

    var inpImportSimbak = root.querySelector("#inpImportSimbak");
    if (inpImportSimbak) inpImportSimbak.addEventListener("change", function () {
      var f = inpImportSimbak.files && inpImportSimbak.files[0];
      if (!f) return;
      var pw = typeof global.prompt === "function" ? global.prompt("Masukkan passphrase untuk membuka " + f.name + ":") : "";
      if (!pw) { inpImportSimbak.value = ""; return; }
      var fr = new FileReader();
      fr.onload = async function () {
        try {
          var res = await S.importEncryptedBackup(String(fr.result || ""), pw);
          ui().toast("BACKUP DIPULIHKAN", "Dekripsi .simbak berhasil", (res && res.students ? res.students : 0) + " siswa dipulihkan.");
          ctx.render();
        } catch (err) {
          ui().toast("GAGAL DEKRIPSI", "Passphrase salah atau file rusak", (err && err.message) || String(err));
        } finally {
          inpImportSimbak.value = "";
        }
      };
      fr.readAsText(f, "utf-8");
    });

    var btnOpenPrivacy = root.querySelector("#btnOpenPrivacyModal");
    if (btnOpenPrivacy) btnOpenPrivacy.addEventListener("click", function () {
      var body = '<div style="font-size:0.84rem;line-height:1.55;display:grid;gap:10px;">' +
        '<p style="margin:0;"><strong>Kepatuhan Perlindungan Data Pribadi (UU No. 27 Tahun 2022 / UU PDP)</strong> untuk lingkungan satuan pendidikan.</p>' +
        '<ul style="margin:0;padding-left:18px;display:grid;gap:4px;">' +
        '<li><strong>Data yang diproses:</strong> Identitas sekolah, data GTK/NIP, data siswa/NISN/kelas, presensi, nilai, surat resmi, dan nomor WA aktif untuk pemberitahuan agenda.</li>' +
        '<li><strong>Biometrik &amp; lokalitas:</strong> Fitur verifikasi wajah hanya menyimpan hash/status lokal di perangkat dan tidak dibagikan ke pihak ketiga.</li>' +
        '<li><strong>Kontrol akses:</strong> Otoritas inti dikunci untuk Admin Lembaga &amp; Kepala Sekolah, sementara Guru/TAS/Siswa hanya mengakses data sesuai perannya.</li>' +
        '<li><strong>Backup &amp; retensi:</strong> Gunakan ekspor terenkripsi <code>.simbak</code> (AES-256-GCM) dan rotasi <code>syncKey</code> setiap maksimal 90 hari.</li>' +
        '<li><strong>Hak pemilik data:</strong> Siswa, orang tua, dan GTK berhak meminta pembaruan atau penghapusan nomor WA / data pribadi melalui Admin sekolah.</li>' +
        '</ul></div>';
      if (ui().openModal) {
        ui().openModal("Kebijakan Privasi &amp; Retensi Data Sekolah", body);
      } else {
        ui().toast("PRIVASI UU PDP", "Data sekolah terlindungi", "Kontrol akses peran & enkripsi .simbak aktif.");
      }
      if (typeof S.updateSecurityMeta === "function") S.updateSecurityMeta({ lastPrivacyAckAt: new Date().toISOString() });
    });
    var btnAuthShareLinks = root.querySelector("#btnAuthShareLinks");
    if (btnAuthShareLinks) btnAuthShareLinks.addEventListener("click", function () {
      ctx.setSubTab("cloud");
      setTimeout(function () {
        var el = root.querySelector("#inviteHubPanel");
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    });

    var PRESET_DEFS = {
      strict: { label: "Mode Ketat (Sekolah Besar)", polStrict: true, polPinGuru: true, polTuStu: true, polGuruStu: false, polGuruWaka: false, polGuruWeight: false, polGuruAnn: false, polGuruEditDocs: true, polGuruDelDocsMode: "none", polLockOfficial: true, polKepsekApp: true },
      collab: { label: "Mode Kolaboratif (Standar)", polStrict: true, polPinGuru: false, polTuStu: true, polGuruStu: false, polGuruWaka: false, polGuruWeight: false, polGuruAnn: false, polGuruEditDocs: true, polGuruDelDocsMode: "own", polLockOfficial: true, polKepsekApp: true },
      small: { label: "Mode Tim Kecil", polStrict: false, polPinGuru: false, polTuStu: true, polGuruStu: true, polGuruWaka: true, polGuruWeight: true, polGuruAnn: true, polGuruEditDocs: true, polGuruDelDocsMode: "all", polLockOfficial: false, polKepsekApp: false }
    };
    root.querySelectorAll("[data-auth-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!canAuthority) { ui().toast("Akses Dibatasi", "Login sebagai Admin Lembaga untuk memilih preset otoritas.", "OTORITAS"); return; }
        var pKey = btn.getAttribute("data-auth-preset");
        var pDef = PRESET_DEFS[pKey];
        if (!pDef) return;
        ["polStrict", "polPinGuru", "polTuStu", "polGuruStu", "polGuruWaka", "polGuruWeight", "polGuruAnn", "polGuruEditDocs", "polLockOfficial", "polKepsekApp"].forEach(function (id) {
          var el = root.querySelector("#" + id);
          if (el) el.checked = !!pDef[id];
        });
        var modeSel = root.querySelector("#polGuruDelDocsMode");
        if (modeSel) modeSel.value = pDef.polGuruDelDocsMode;
        ui().toast("Preset Dimuat", pDef.label + " diterapkan ke formulir. Klik 'Simpan & Terapkan Otoritas' untuk mengaktifkan.", "OTORITAS");
      });
    });

    var authPolForm = root.querySelector("#authorityPolicyForm");
    if (authPolForm) authPolForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canAuthority) { ui().toast("Akses Dibatasi", "Login sebagai Admin Lembaga untuk mengubah kebijakan otoritas.", "OTORITAS"); return; }
      var delMode = String((root.querySelector("#polGuruDelDocsMode") && root.querySelector("#polGuruDelDocsMode").value) || "own");
      if (delMode !== "none" && delMode !== "own" && delMode !== "all") delMode = "own";
      S.mutate(function (s) {
        s.authorityPolicy = Object.assign({}, s.authorityPolicy || {}, {
          strictConfigured: !!root.querySelector("#polStrict").checked,
          requirePinForGuru: !!(root.querySelector("#polPinGuru") && root.querySelector("#polPinGuru").checked),
          allowTuEditStudents: !!root.querySelector("#polTuStu").checked,
          allowTeacherEditStudents: !!root.querySelector("#polGuruStu").checked,
          allowTeacherEditSchedule: !!root.querySelector("#polGuruWaka").checked,
          allowTeacherEditWeights: !!root.querySelector("#polGuruWeight").checked,
          allowTeacherEditAnnouncements: !!(root.querySelector("#polGuruAnn") && root.querySelector("#polGuruAnn").checked),
          allowTeacherEditPerangkat: !!(root.querySelector("#polGuruEditDocs") && root.querySelector("#polGuruEditDocs").checked),
          guruDeleteDocMode: delMode,
          allowTeacherDeletePerangkat: delMode !== "none",
          lockOfficialDocs: !!(root.querySelector("#polLockOfficial") && root.querySelector("#polLockOfficial").checked),
          kepsekApprovalRequired: !!root.querySelector("#polKepsekApp").checked
        });
      }, "Perbarui Kebijakan Otoritas", S.roleDisplayLabel() + " (Hapus Guru: " + delMode + ")");
      if (global.UnifiedBridge && global.UnifiedBridge.notifyExternalChange) global.UnifiedBridge.notifyExternalChange("authority");
      ui().toast("Otoritas Disimpan", "Kebijakan otoritas peran aktif dan siap disinkronkan ke perangkat Guru & TU.", "OTORITAS");
    });

    var btnGenPuk = root.querySelector("#btnGenRandomPuk");
    if (btnGenPuk) btnGenPuk.addEventListener("click", function () {
      if (!canPuk) return;
      var rnd = Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
      var inp = root.querySelector("#pukInput");
      if (inp) inp.value = "PUK-" + rnd;
    });

    var pukForm = root.querySelector("#recoveryPukForm");
    if (pukForm) pukForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!canPuk) { ui().toast("Akses Dibatasi", "Hanya Admin atau Kepala Sekolah yang dapat mengatur PUK darurat.", "OTORITAS"); return; }
      var rawPuk = String((root.querySelector("#pukInput") && root.querySelector("#pukInput").value) || "").trim().toUpperCase();
      if (rawPuk.length < 6) { ui().toast("PUK Terlalu Pendek", "Masukkan kode PUK darurat minimal 6 karakter.", "INFO"); return; }
      var h = typeof global.SimHashSha256Hex === "function" ? await global.SimHashSha256Hex("SIM:PUK:" + rawPuk) : ("SIM:PUK:" + rawPuk);
      S.mutate(function (s) {
        s.authorityPolicy = Object.assign({}, s.authorityPolicy || {}, { recoveryPukHash: h, strictConfigured: true });
      }, "Atur Hash PUK Darurat", S.roleDisplayLabel());
      if (global.UnifiedBridge && global.UnifiedBridge.notifyExternalChange) global.UnifiedBridge.notifyExternalChange("authority");
      ui().toast("PUK Darurat Aktif", "Catat kode PUK Anda: " + rawPuk + " (tidak disimpan terbuka di browser).", "PUK");
    });

    root.querySelectorAll("[data-approve-doc]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canApprove) { ui().toast("Akses Dibatasi", "Pengesahan dokumen hanya dapat dilakukan di Portal Kepala Sekolah.", "OTORITAS"); return; }
        var key = b.getAttribute("data-approve-doc");
        var noteEl = root.querySelector('[data-app-note="' + key + '"]');
        var note = noteEl ? noteEl.value.trim() : "";
        var sc = st.school || {};
        var code = "KEP-" + S.todayIso().replace(/-/g, "").slice(2) + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
        S.mutate(function (s) {
          if (!s.kepsekApprovals || typeof s.kepsekApprovals !== "object") s.kepsekApprovals = {};
          s.kepsekApprovals[key] = {
            approved: true,
            by: sc.principalName || "Kepala Sekolah",
            nip: sc.principalNip || "-",
            date: S.todayIso(),
            code: code,
            note: note
          };
        }, "Pengesahan Kepala Sekolah", key + " • " + code);
        if (global.UnifiedBridge && global.UnifiedBridge.notifyExternalChange) global.UnifiedBridge.notifyExternalChange("authority");
        ui().toast("Dokumen Disahkan", "Kode verifikasi QR " + code + " tersemat di cetakan PDF resmi.", "DISAHKAN");
      });
    });

    root.querySelectorAll("[data-unapprove-doc]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canApprove) return;
        var key = b.getAttribute("data-unapprove-doc");
        S.mutate(function (s) {
          if (s.kepsekApprovals) delete s.kepsekApprovals[key];
        }, "Cabut Pengesahan Kepsek", key);
        if (global.UnifiedBridge && global.UnifiedBridge.notifyExternalChange) global.UnifiedBridge.notifyExternalChange("authority");
        ui().toast("Pengesahan Dicabut", "Status dokumen dikembalikan ke Menunggu Pengesahan.", "INFO");
      });
    });

    var gasForm = root.querySelector("#gasUrlForm");
    if (gasForm && global.SEApi) {
      var gasStatus = root.querySelector("#gasStatusBox");
      gasForm.addEventListener("submit", function (e) {
        e.preventDefault();
        try {
          var rawUrlInp = String(root.querySelector("#gasUrlInput").value || "").trim();
          var rawKeyInp = String((root.querySelector("#syncKeyInput") && root.querySelector("#syncKeyInput").value) || "").trim();
          var finalUrl = rawUrlInp;
          var finalKey = rawKeyInp;
          var inviteRole = "";
          var inviteScope = "";
          var candidateLink = (rawUrlInp.indexOf("?") >= 0 || rawUrlInp.indexOf("sync=") >= 0) ? rawUrlInp : (rawKeyInp.indexOf("http") === 0 ? rawKeyInp : "");
          if (candidateLink) {
            try {
              var uObj = new URL(candidateLink);
              if (uObj.searchParams.get("gas")) finalUrl = uObj.searchParams.get("gas");
              if (uObj.searchParams.get("sync") || uObj.searchParams.get("synckey")) finalKey = uObj.searchParams.get("sync") || uObj.searchParams.get("synckey");
              if (uObj.searchParams.get("scope")) inviteScope = uObj.searchParams.get("scope");
              if (uObj.searchParams.get("role")) inviteRole = uObj.searchParams.get("role").toUpperCase();
            } catch (parseErr) {}
          }
          var savedUrl = global.SEApi.setGasUrl(finalUrl);
          if (global.UnifiedBridge) {
            global.UnifiedBridge.setSyncKey(finalKey, { scope: inviteScope || undefined, autoPull: true, resetRev: Boolean(finalKey) });
            if (inviteRole && ["GURU", "TAS", "KEPALA_SEKOLAH"].indexOf(inviteRole) >= 0) {
              var pState = S.safeParse(S.PORTAL_KEY, { activeRole: "GURU", pins: {} }) || { activeRole: "GURU", pins: {} };
              pState.activeRole = inviteRole;
              try { localStorage.setItem(S.PORTAL_KEY, JSON.stringify(pState)); } catch (x) {}
            }
            if (savedUrl && finalKey) {
              global.UnifiedBridge.checkAndPullCloudSnapshot({ force: true }).then(function (r) {
                if (r && r.updated) {
                  global.SimUI.toast("Tersinkron dengan Admin", "Data sekolah & daftar GTK berhasil ditarik otomatis (Rev #" + (r.rev || 1) + ").", "CLOUD");
                }
                ctx.render();
              });
              return;
            }
          }
          global.SimUI.toast("Server Cloud Disimpan", savedUrl ? "Koneksi GAS tersimpan dan siap sinkron." : "Aplikasi berjalan dalam Mode Offline.", "CLOUD");
          ctx.render();
        } catch (err) {
          global.SimUI.toast("URL Tidak Valid", err.message, "ERROR");
        }
      });
      var btnClearGas = root.querySelector("#btnClearGasUrl");
      if (btnClearGas) btnClearGas.addEventListener("click", function () {
        if (!canCloud && curGasConnected && curSyncMeta.syncKey) {
          global.SimUI.toast("Akses Dibatasi", "Koneksi Cloud sekolah yang sudah tersinkron hanya dapat diputuskan oleh Admin.", "OTORITAS");
          return;
        }
        global.SEApi.setGasUrl("");
        if (global.UnifiedBridge) global.UnifiedBridge.setSyncKey("", { resetRev: true });
        global.SimUI.toast("Mode Offline Aktif", "URL Cloud GAS & kunci sinkron dihapus.", "OFFLINE");
        ctx.render();
      });
      var btnTestGas = root.querySelector("#btnTestGasUrl");
      if (btnTestGas) btnTestGas.addEventListener("click", function () {
        if (!global.SEApi.hasServer()) {
          if (gasStatus) gasStatus.innerHTML = '<span style="color:var(--warn);font-weight:700;">Masukkan dan simpan URL GAS (/exec) terlebih dahulu.</span>';
          return;
        }
        if (gasStatus) gasStatus.textContent = "Menghubungi Web App Google Apps Script...";
        global.SEApi.call(null, "publicInfo", {}).then(function (d) {
          if (gasStatus) gasStatus.innerHTML = '<span style="color:var(--ok);font-weight:700;">Terhubung! Sekolah: ' + S.esc((d && (d.school_name || (d.school && d.school.school_name))) || "OK") + '</span>';
        }).catch(function (err) {
          if (gasStatus) gasStatus.innerHTML = '<span style="color:var(--danger);font-weight:700;">Gagal: ' + S.esc(err.message) + '</span>';
        });
      });
    }
    var btnForceSyncNow = root.querySelector("#btnForceSyncNow");
    if (btnForceSyncNow && global.UnifiedBridge) {
      btnForceSyncNow.addEventListener("click", function () {
        var sess = global.UnifiedBridge.getCloudSession();
        if (sess && sess.token && (S.getActiveRole() === "ADMIN" || (sess.user && sess.user.role === "ADMIN"))) {
          global.UnifiedBridge.pushCloudSnapshot({ silent: false }).then(function (res) {
            global.SimUI.toast("Sinkron Terkirim", "Update Admin (Rev #" + ((res && res.rev) || 1) + ") disebar ke Cloud.", "CLOUD");
            ctx.render();
          }).catch(function (err) { global.SimUI.toast("Gagal Kirim Update", err.message, "ERROR"); });
        } else {
          global.UnifiedBridge.checkAndPullCloudSnapshot({ force: true }).then(function (res) {
            if (res && res.error) return global.SimUI.toast("Gagal Cek Sinkron", res.error, "ERROR");
            if (res && res.updated) global.SimUI.toast("Data Diperbarui", "Mengikuti update terbaru dari Admin (Rev #" + (res.rev || 1) + ").", "CLOUD");
            else global.SimUI.toast("Sudah Paling Baru", "Data perangkat ini sudah sama dengan Admin (Rev #" + ((res && res.rev) || 0) + ").", "CLOUD");
            ctx.render();
          });
        }
      });
    }
    var btnApplyMyGtk = root.querySelector("#btnApplyMyGtkIdentity");
    if (btnApplyMyGtk && global.UnifiedBridge) {
      btnApplyMyGtk.addEventListener("click", function () {
        var sel = root.querySelector("#selMyGtkIdentity");
        var chosenId = sel ? sel.value : "";
        if (!chosenId) {
          global.UnifiedBridge.setMyTeacherIdentity(null);
          global.SimUI.toast("Identitas Default", "Tanda tangan menggunakan default sekolah.", "INFO");
          ctx.render();
          return;
        }
        var found = st.staff.find(function (m) { return m.id === chosenId; });
        if (found) {
          global.UnifiedBridge.setMyTeacherIdentity(found);
          global.SimUI.toast("Identitas Guru Diterapkan", "TTD perangkat ini memakai nama " + found.name + ".", "OK");
          ctx.render();
        }
      });
    }
    var btnLjkPull = root.querySelector("#btnSyncLjkPull");
    if (btnLjkPull) btnLjkPull.addEventListener("click", function () {
      if (!global.SEApi || !global.SEApi.hasServer()) return global.SimUI.toast("Butuh Server GAS", "Simpan URL Web App GAS terlebih dahulu.", "INFO");
      if (!global.LjkModule) return;
      global.LjkModule.pullFromCloud(true).then(function () {
        global.SimUI.toast("LJK Sinkron", "Data kunci & LJK berhasil ditarik dari Cloud GAS.", "CLOUD");
      }).catch(function (err) { global.SimUI.toast("Gagal Tarik Cloud", err.message, "ERROR"); });
    });
    var btnLjkPush = root.querySelector("#btnSyncLjkPush");
    if (btnLjkPush) btnLjkPush.addEventListener("click", function () {
      if (!global.SEApi || !global.SEApi.hasServer()) return global.SimUI.toast("Butuh Server GAS", "Simpan URL Web App GAS terlebih dahulu.", "INFO");
      if (!global.LjkModule) return;
      global.LjkModule.syncToCloud(false).then(function () {
        global.SimUI.toast("LJK Terkirim", "Antrean LJK lokal berhasil dikirim ke Cloud GAS.", "CLOUD");
      }).catch(function (err) { global.SimUI.toast("Gagal Kirim Cloud", err.message, "ERROR"); });
    });

    var gasLoginForm = root.querySelector("#gasLoginForm");
    if (gasLoginForm && global.UnifiedBridge) {
      gasLoginForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var uVal = root.querySelector("#gasLoginUser").value;
        var pVal = root.querySelector("#gasLoginPass").value;
        global.UnifiedBridge.loginCloudGas(uVal, pVal).then(function (sess) {
          global.SimUI.toast("Login Cloud Berhasil", "Masuk sebagai " + ((sess.user && sess.user.name) || uVal) + ".", "CLOUD");
          ctx.render();
        }).catch(function (err) { global.SimUI.toast("Gagal Login GAS", err.message, "ERROR"); });
      });
    }
    var btnGasLogout = root.querySelector("#btnGasLogout");
    if (btnGasLogout && global.UnifiedBridge) {
      btnGasLogout.addEventListener("click", function () {
        global.UnifiedBridge.logoutCloudGas().then(function () {
          global.SimUI.toast("Keluar Sesi Cloud", "Token sesi Cloud GAS telah dihapus dari perangkat ini.", "CLOUD");
          ctx.render();
        });
      });
    }
    var chkAutoSync = root.querySelector("#chkAutoCloudSync");
    if (chkAutoSync && global.UnifiedBridge) {
      chkAutoSync.addEventListener("change", function () {
        if (!canCloud) return;
        global.UnifiedBridge.setAutoSyncEnabled(chkAutoSync.checked, { explicit: true });
        global.SimUI.toast("Sinkron Otomatis", chkAutoSync.checked ? "Auto-Push ke Google Sheets (SimProSnapshots) diaktifkan." : "Auto-Push dinonaktifkan.", "CLOUD");
      });
    }
    var chkMasterLock = root.querySelector("#chkMasterLockSync");
    if (chkMasterLock && global.UnifiedBridge) {
      chkMasterLock.addEventListener("change", function () {
        if (!canCloud) return;
        global.UnifiedBridge.updateSyncConfig({ masterLocked: chkMasterLock.checked });
        global.UnifiedBridge.notifyExternalChange("master_lock");
        global.SimUI.toast("Kunci Master Diperbarui", chkMasterLock.checked ? "Identitas Sekolah di perangkat Guru/TU akan bersifat Read-Only." : "Kunci Master dilepas.", "CLOUD");
      });
    }
    var chkSyncNative = root.querySelector("#chkSyncNativeSheets");
    if (chkSyncNative && global.UnifiedBridge) {
      chkSyncNative.addEventListener("change", function () {
        if (!canCloud) return;
        global.UnifiedBridge.updateAutoSyncConfig({ syncNative: chkSyncNative.checked });
        global.SimUI.toast("Selaras Tabel 26. SmartEdu One", chkSyncNative.checked ? "Update Admin akan ikut memperbarui tabel Google Sheets." : "Hanya simpan ke SimProSnapshots.", "CLOUD");
      });
    }
    var btnPushSnap = root.querySelector("#btnPushCloudSnapshot");
    if (btnPushSnap && global.UnifiedBridge) {
      btnPushSnap.addEventListener("click", function () {
        if (!canCloud) return;
        global.UnifiedBridge.pushCloudSnapshot({ silent: false }).then(function (res) {
          global.SimUI.toast("Update Terkirim (Rev #" + ((res && res.rev) || 1) + ")", "Database tersimpan ke Cloud (" + ((res && res.chunks) || 1) + " chunk) & siap diikuti HP Guru/TU.", "CLOUD");
          ctx.render();
        }).catch(function (err) { global.SimUI.toast("Gagal Kirim Snapshot", err.message, "ERROR"); });
      });
    }
    var btnPushNative = root.querySelector("#btnPushMasterNative");
    if (btnPushNative && global.UnifiedBridge) {
      btnPushNative.addEventListener("click", function () {
        if (!canCloud) return;
        global.UnifiedBridge.pushMasterToNativeSheets().then(function (res) {
          global.SimUI.toast("Tabel Sheets Selaras", "Kelas +" + ((res && res.classesAdded) || 0) + ", Siswa +" + ((res && res.studentsAdded) || 0) + " / upd " + ((res && res.studentsUpdated) || 0) + ".", "CLOUD");
        }).catch(function (err) { global.SimUI.toast("Gagal Selaras Sheets", err.message, "ERROR"); });
      });
    }
    var btnPullSnap = root.querySelector("#btnPullCloudSnapshot");
    if (btnPullSnap && global.UnifiedBridge) {
      btnPullSnap.addEventListener("click", function () {
        global.UnifiedBridge.checkAndPullCloudSnapshot({ force: true, replace: false }).then(function (res) {
          if (res && res.error) return global.SimUI.toast("Gagal Tarik Update", res.error, "ERROR");
          if (res && res.updated) global.SimUI.toast("Diselaraskan dengan Admin", "Master Data diperbarui & catatan lokal digabung aman (Rev #" + (res.rev || 1) + ").", "CLOUD");
          else global.SimUI.toast("Sudah Mutakhir", "Belum ada revisi lebih baru di Cloud GAS.", "INFO");
          ctx.render();
        });
      });
    }
    var btnPullReplace = root.querySelector("#btnPullReplaceSnapshot");
    if (btnPullReplace && global.UnifiedBridge) {
      btnPullReplace.addEventListener("click", function () {
        global.UnifiedBridge.pullCloudSnapshot().then(function (res) {
          if (!res || !res.exists || !res.snapshot) {
            return global.SimUI.toast("Snapshot Kosong", "Belum ada snapshot tersimpan di Cloud GAS untuk sekolah ini.", "INFO");
          }
          var sm = res.meta || {};
          var msg = "Timpa seluruh data lokal dengan snapshot Cloud (" + (sm.schoolName || "Sekolah") + " • " +
            (sm.students || 0) + " siswa, " + (sm.staff || 0) + " GTK, " + (sm.schedule || 0) + " jadwal)?";
          global.SimUI.confirm("Timpa Penuh dari Cloud GAS", msg, function () {
            global.UnifiedBridge.applyUnifiedSnapshot(res.snapshot, { mode: "replace", remoteRev: res.rev, updatedAt: res.updated_at, updatedBy: res.updated_by });
            global.SimUI.toast("Snapshot Dipulihkan Penuh", "Seluruh data aplikasi disamakan persis dengan Cloud Admin.", "CLOUD");
            ctx.render();
          }, "Ya, Timpa Lokal");
        }).catch(function (err) { global.SimUI.toast("Gagal Tarik Snapshot", err.message, "ERROR"); });
      });
    }
    function copyInvite(url, label) {
      if (!url) return global.SimUI.toast("Link Belum Siap", "Kirim update atau buat Kunci Undangan terlebih dahulu.", "INFO");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          global.SimUI.toast("Link " + label + " Disalin", "Bagikan link ini ke grup WA " + label + ". Guru/TU tinggal klik tanpa isi ulang data.", "CLOUD");
        }).catch(function () {
          global.SimUI.confirm("Salin Tautan " + label, url, function () {}, "Tutup");
        });
      } else {
        global.SimUI.confirm("Salin Tautan " + label, url, function () {}, "Tutup");
      }
    }
    var btnCopyGuru = root.querySelector("#btnCopyGuruInvite");
    if (btnCopyGuru && global.UnifiedBridge) btnCopyGuru.addEventListener("click", function () {
      copyInvite(global.UnifiedBridge.buildInviteUrl({ role: "GURU", page: "index.html" }), "Guru");
    });
    var btnCopyTu = root.querySelector("#btnCopyTuInvite");
    if (btnCopyTu && global.UnifiedBridge) btnCopyTu.addEventListener("click", function () {
      copyInvite(global.UnifiedBridge.buildInviteUrl({ role: "TAS", page: "index.html" }), "TU / TAS");
    });
    var btnCopyCloud = root.querySelector("#btnCopyCloudInvite");
    if (btnCopyCloud && global.UnifiedBridge) btnCopyCloud.addEventListener("click", function () {
      copyInvite(global.UnifiedBridge.buildInviteUrl({ page: "cloud.html" }), "SmartEdu Cloud");
    });
    var btnCopySiAdminAuto = root.querySelector("#btnCopySiAdminAuto");
    if (btnCopySiAdminAuto && global.UnifiedBridge && typeof global.UnifiedBridge.getSiAdminAutoConnectUrl === "function") {
      btnCopySiAdminAuto.addEventListener("click", function () {
        copyInvite(global.UnifiedBridge.getSiAdminAutoConnectUrl(), "SiAdmin BI SMP (Auto-Connect)");
      });
    }
    var btnExpSiAdminJson = root.querySelector("#btnExpSiAdminJson");
    if (btnExpSiAdminJson && global.UnifiedBridge && typeof global.UnifiedBridge.exportSiAdminBridgeJson === "function") {
      btnExpSiAdminJson.addEventListener("click", function () {
        var payload = global.UnifiedBridge.exportSiAdminBridgeJson();
        if (!payload) return;
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "SiAdmin_Bridge_" + (S.todayIso ? S.todayIso() : "sync") + ".json";
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
        global.SimUI.toast("Paket Bridge Diunduh", payload.students.length + " siswa & " + ((payload.webExtra && payload.webExtra.teachingSchedule && payload.webExtra.teachingSchedule.length) || 0) + " jadwal BI siap dipulihkan di SiAdmin BI SMP.", "CLOUD");
      });
    }
    var inpImpSiAdminJson = root.querySelector("#inpImpSiAdminJson");
    if (inpImpSiAdminJson && global.UnifiedBridge && typeof global.UnifiedBridge.importSiAdminBridgeJson === "function") {
      inpImpSiAdminJson.addEventListener("change", function (ev) {
        var f = ev.target.files && ev.target.files[0]; if (!f) return;
        var fr = new FileReader();
        fr.onload = function () {
          try {
            var res = global.UnifiedBridge.importSiAdminBridgeJson(String(fr.result || "{}"));
            global.SimUI.toast("Data SiAdmin BI Masuk", "+" + res.stuAdded + " siswa, " + res.gradeUpdated + " nilai SAS, +" + res.jourAdded + " jurnal tersinkron.", "CLOUD");
            ctx.render();
          } catch (err) {
            global.SimUI.toast("Gagal Impor JSON SiAdmin", err.message, "ERROR");
          }
        };
        fr.readAsText(f);
      });
    }
    var selInvDom = root.querySelector("#selInviteDomain");
    if (selInvDom) selInvDom.addEventListener("change", function () {
      ctx.inviteDomain = selInvDom.value || "";
      ctx.render();
    });
    var selInvTid = root.querySelector("#selInviteGuruTid");
    if (selInvTid) selInvTid.addEventListener("change", function () {
      ctx.inviteGuruTid = selInvTid.value || "";
      ctx.render();
    });
    var btnCopyAllInv = root.querySelector("#btnCopyAllInvites");
    if (btnCopyAllInv && global.UnifiedBridge && typeof global.UnifiedBridge.buildBulkShareText === "function") {
      btnCopyAllInv.addEventListener("click", function () {
        var txt = global.UnifiedBridge.buildBulkShareText({ origin: ctx.inviteDomain || undefined, guruTid: ctx.inviteGuruTid || undefined });
        copyInvite(txt, "Semua Paket Link Sekolah");
      });
    }
    root.querySelectorAll("[data-copy-invite], [data-copy-wa], [data-qr-invite]").forEach(function (el) {
      el.addEventListener("click", function () {
        if (!global.UnifiedBridge || typeof global.UnifiedBridge.buildInviteBundle !== "function") return;
        var list = global.UnifiedBridge.buildInviteBundle({ origin: ctx.inviteDomain || undefined, guruTid: ctx.inviteGuruTid || undefined });
        var idCopy = el.getAttribute("data-copy-invite");
        var idWa = el.getAttribute("data-copy-wa");
        var idQr = el.getAttribute("data-qr-invite");
        var targetId = idCopy || idWa || idQr;
        var item = list.find(function (x) { return x.id === targetId; });
        if (!item || !item.url) return global.SimUI.toast("Link Belum Siap", "Hubungkan URL GAS & Kunci Sinkron terlebih dahulu.", "INFO");
        if (idCopy) copyInvite(item.url, item.title);
        else if (idWa) copyInvite(item.waText, "Pesan WA " + item.badge);
        else if (idQr) {
          var box = root.querySelector("#inviteQrPreviewBox");
          if (box && typeof S.buildQrMatrixSvg === "function") {
            box.style.display = "block";
            box.innerHTML = '<div style="margin-bottom:8px;"><strong>QR Code: ' + S.esc(item.title) + '</strong> (' + S.esc(item.audience) + ')</div>' +
              '<div style="display:inline-block;background:#fff;padding:10px;border-radius:10px;border:1px solid #cbd5e1;">' + S.buildQrMatrixSvg(item.url, 180) + '</div>' +
              '<div style="font-size:0.75rem;color:var(--text-muted);margin-top:6px;word-break:break-all;">' + S.esc(item.url) + '</div>';
            if (box.scrollIntoView) box.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
        }
      });
    });
    var btnFetchKey = root.querySelector("#btnFetchSyncKey");
    if (btnFetchKey && global.UnifiedBridge) btnFetchKey.addEventListener("click", function () {
      if (!canCloud) return;
      global.UnifiedBridge.fetchAdminSyncKeyInfo().then(function () {
        global.SimUI.toast("Link Undangan Siap", "QR Code & Tautan Undangan Guru/TU berhasil diterbitkan.", "CLOUD");
        ctx.render();
      }).catch(function (err) { global.SimUI.toast("Gagal Buat Kunci", err.message, "ERROR"); });
    });
    var btnRotateKey = root.querySelector("#btnRotateSyncKey");
    if (btnRotateKey && global.UnifiedBridge) btnRotateKey.addEventListener("click", function () {
      if (!canCloud) return;
      global.SimUI.confirm("Putar Ulang Kunci Undangan?", "Tautan undangan Guru/TU lama tidak akan bisa menarik data baru setelah kunci diputar ulang. Lanjutkan?", function () {
        global.UnifiedBridge.rotateAdminSyncKey().then(function () {
          global.SimUI.toast("Kunci Diperbarui", "Silakan bagikan tautan/QR undangan yang baru ke Guru & TU.", "CLOUD");
          ctx.render();
        }).catch(function (err) { global.SimUI.toast("Gagal Putar Kunci", err.message, "ERROR"); });
      }, "Ya, Putar Kunci");
    });

    root.querySelector("#btnCheckAiProviders")?.addEventListener("click", function () {
      if (global.SimModulAiFree && typeof global.SimModulAiFree.openAiProvidersPanelModal === "function") {
        global.SimModulAiFree.openAiProvidersPanelModal();
      } else {
        ui().toast("Modul Belum Dimuat", "Segarkan halaman (Ctrl+Shift+R) untuk memuat panel Status AI Gratis.", "INFO");
      }
    });

    root.querySelector("#btnCopySplitGasHint")?.addEventListener("click", function () {
      var cmd = 'Get-Content -Raw -Encoding UTF8 "sim-sekolah-pro\\gas\\split\\1_KodeInti.gs" | Set-Clipboard # -> Kode.gs\n' +
        'Get-Content -Raw -Encoding UTF8 "sim-sekolah-pro\\gas\\split\\2_UjianDanLjk.gs" | Set-Clipboard # -> UjianDanLjk.gs\n' +
        'Get-Content -Raw -Encoding UTF8 "sim-sekolah-pro\\gas\\split\\3_SuratDanSync.gs" | Set-Clipboard # -> SuratDanSync.gs (termasuk PresensiGTK)\n' +
        'Get-Content -Raw -Encoding UTF8 "sim-sekolah-pro\\gas\\split\\4_Setup.gs" | Set-Clipboard # -> Setup.gs';
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cmd).catch(function () {}); } catch (e) {}
      ui().toast("Panduan Split GAS Disalin", "Tempel berurutan 4 file split (termasuk tab PresensiGTK) ke Apps Script lalu Deploy Versi Baru.", "GAS");
    });

    root.querySelectorAll("[data-nav-glow-pick]").forEach(function (b) {
      b.addEventListener("click", function () {
        var mode = b.getAttribute("data-nav-glow-pick") || "normal";
        try { localStorage.setItem("sim_nav_glow_mode_v1", mode); } catch (e) {}
        document.documentElement.setAttribute("data-nav-glow", mode);
        root.querySelectorAll("[data-nav-glow-pick]").forEach(function (x) { x.classList.toggle("is-active", x === b); });
        ui().toast("Gaya Glow Rail Diubah", "Mode animasi navbar diatur ke: " + b.textContent + ".", "TEMA");
      });
    });

    root.querySelectorAll("[data-accent-pick]").forEach(function (b) {
      b.addEventListener("click", function () {
        var ac = b.getAttribute("data-accent-pick");
        S.mutate(function (s) { s.accentTheme = ac; }, "Ubah Tema Aksen", ac);
        document.documentElement.setAttribute("data-accent", ac);
      });
    });

    if (sub === "exec") {
      var em = computeClassMetrics(st.students, st);
      root.querySelector("#btnExecOpenStaffAtt")?.addEventListener("click", function () {
        if (global.SimQrAddons && typeof global.SimQrAddons.openStaffAttendanceRecapModal === "function") {
          global.SimQrAddons.openStaffAttendanceRecapModal();
        }
      });
      root.querySelector("#btnExecOpenRppKoleksi")?.addEventListener("click", function () {
        if (typeof global.SimOpenWorkspace === "function") {
          global.SimOpenWorkspace("rpp", "koleksi", true);
        }
      });
    renderAnalyticsWidget(root.querySelector("#chartExecGradesCanvas"), root.querySelector("#chartExecGradesFallback"), {
        key: "execGrades", labels: em.labels.length ? em.labels : ["Kelas"], maxY: 100,
        datasets: [
          { label: "Rata Nilai", data: em.avgScores.length ? em.avgScores : [0], color: "#0f766e" },
          { label: "Kehadiran %", data: em.avgAtt.length ? em.avgAtt : [0], color: "#2563eb" }
        ]
      }, ctx);
      var bosIn = (st.finance || []).filter(function (f) { return f.type === "MASUK"; }).reduce(function (a, b) { return a + (Number(b.amount) || 0); }, 0);
      var bosOut = (st.finance || []).filter(function (f) { return f.type === "KELUAR"; }).reduce(function (a, b) { return a + (Number(b.amount) || 0); }, 0);
      var bosLabels = ["Kas Masuk (rb)", "Kas Keluar (rb)", "Siswa", "GTK", "Perangkat"];
      var bosVals = [Math.round(bosIn / 1000), Math.round(bosOut / 1000), st.students.length, st.staff.length, st.documents.length];
      var bosMax = Math.max.apply(null, bosVals.concat([10]));
      renderAnalyticsWidget(root.querySelector("#chartExecFinanceCanvas"), root.querySelector("#chartExecFinanceFallback"), {
        key: "execFinance", labels: bosLabels, maxY: Math.ceil(bosMax * 1.15),
        datasets: [{ label: "Total Agregat", data: bosVals, color: "#0d9488" }]
      }, ctx);
    }

    var btnHealth = root.querySelector("#btnPrintHealth");
    if (btnHealth) btnHealth.addEventListener("click", function () {
      var body = '<p>Skor Kesehatan Data: <strong>' + health.score + '%</strong> (' + health.critical + ' kritis, ' + health.warning + ' peringatan)</p><ul>' +
        (health.issues.length ? health.issues.map(function (i) { return '<li>[' + S.esc(i.sev) + '] ' + S.esc(i.cat) + ': ' + S.esc(i.msg) + '</li>'; }).join("") : '<li>Tidak ditemukan masalah integritas data.</li>') + '</ul>';
      S.openPrintReport({ title: "Audit Kesehatan Data & Deteksi Duplikat", docType: "KESEHATAN DATA", bodyHtml: body });
    });

    var btnSnp = root.querySelector("#btnPrint8Snp");
    if (btnSnp) btnSnp.addEventListener("click", function () {
      var tbl = '<table class="rpt"><thead><tr><th>Kode</th><th>Standar</th><th>Bukti</th><th>Kesiapan</th></tr></thead><tbody>' +
        snps.map(function (s8) { return '<tr><td>' + s8.code + '</td><td>' + S.esc(s8.name) + '</td><td>' + S.esc(s8.evidence) + '</td><td>' + Math.round((s8.ready / s8.target) * 100) + '%</td></tr>'; }).join("") + '</tbody></table>';
      S.openPrintReport({ title: "Dasbor Kesiapan Akreditasi 8 Standar Nasional Pendidikan", docType: "AKREDITASI 8 SNP", approvalKey: "snp8", bodyHtml: tbl });
    });

    var btnStuLogout = root.querySelector("#btnStuPortalLogout");
    if (btnStuLogout && typeof S.clearVerifiedStudentSession === "function") {
      btnStuLogout.addEventListener("click", function () {
        S.clearVerifiedStudentSession();
        ui().toast("Keluar Sesi Siswa", "Silakan masukkan NIS & Tanggal Lahir siswa berikutnya.", "INFO");
        ctx.render();
      });
    }

    var btnOrtuCopyNisn = root.querySelector("#btnOrtuCopyNisn");
    if (btnOrtuCopyNisn) btnOrtuCopyNisn.addEventListener("click", function () {
      var val = btnOrtuCopyNisn.getAttribute("data-nisn") || "";
      if (val && global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === "function") {
        global.navigator.clipboard.writeText(val).catch(function () {});
      }
      ui().toast("NISN Disalin", "NISN " + val + " siap ditempel di SIPINTAR PIP.", "DISALIN");
    });

    var btnOrtuPrintKtpCard = root.querySelector("#btnOrtuPrintKtpCard");
    if (btnOrtuPrintKtpCard && stuForCard && typeof S.openStudentCardsPrint === "function") {
      btnOrtuPrintKtpCard.addEventListener("click", function () {
        S.openStudentCardsPrint({ students: [stuForCard], mode: "A4-P-2x5", cutMarks: true, titleSuffix: stuForCard.className || "Siswa" });
      });
    }
    var btnOrtuDlQr = root.querySelector("#btnOrtuDownloadQrPng");
    if (btnOrtuDlQr && stuForCard && global.SimQrAddons) {
      btnOrtuDlQr.addEventListener("click", function () {
        var p = typeof S.buildStudentQrPayload === "function" ? S.buildStudentQrPayload(stuForCard) : (stuForCard.name + " | " + (stuForCard.className || "-"));
        global.SimQrAddons.downloadQrPngHd({ payload: p, labelTop: stuForCard.name, labelSub: "Kelas: " + (stuForCard.className || "-"), filename: "Siswa_" + stuForCard.name + "_" + (stuForCard.className || "") });
      });
    }
    var btnOrtuWaQr = root.querySelector("#btnOrtuShareQrWa");
    if (btnOrtuWaQr && stuForCard && global.SimQrAddons) {
      btnOrtuWaQr.addEventListener("click", function () {
        var p = typeof S.buildStudentQrPayload === "function" ? S.buildStudentQrPayload(stuForCard) : (stuForCard.name + " | " + (stuForCard.className || "-"));
        global.SimQrAddons.shareQrViaWa({ phone: stuForCard.parentPhone || "", payload: p, roleLabel: "Siswa", labelTop: stuForCard.name, labelSub: "Kelas: " + (stuForCard.className || "-") });
      });
    }

    var btnOrtuSaveWa = root.querySelector("#btnOrtuSaveWa");
    if (btnOrtuSaveWa && typeof S.completeStudentPortalAccess === "function") {
      btnOrtuSaveWa.addEventListener("click", function () {
        var curSess = S.getVerifiedStudentSession ? S.getVerifiedStudentSession() : null;
        var inpEl = root.querySelector("#ortuQuickWaInp");
        if (!curSess || !inpEl) return;
        var res = S.completeStudentPortalAccess(curSess.studentId, { waNumber: inpEl.value, accessMethod: "alt" });
        if (!res.ok) { ui().toast("No. WA Belum Valid", res.error, "VALIDASI"); return; }
        ui().toast("No. WA Diperbarui", "No. WA aktif " + res.student.parentPhone + " disimpan & disinkronkan agar selalu terbarui.", "TERSIMPAN");
        ctx.render();
      });
    }
    var btnOrtuTestWa = root.querySelector("#btnOrtuTestWa");
    if (btnOrtuTestWa) {
      btnOrtuTestWa.addEventListener("click", function () {
        var inpEl = root.querySelector("#ortuQuickWaInp");
        var raw = inpEl ? inpEl.value : "";
        if (typeof S.isValidWaNumber === "function" && !S.isValidWaNumber(raw)) {
          ui().toast("No. WA Belum Valid", "Masukkan No. WA aktif 10–15 digit terlebih dahulu untuk tes kirim.", "VALIDASI");
          return;
        }
        var digits = typeof S.formatWaMeDigits === "function" ? S.formatWaMeDigits(raw) : "";
        if (digits && typeof global.open === "function") {
          global.open("https://wa.me/" + digits + "?text=" + encodeURIComponent("Tes konfirmasi No. WhatsApp aktif Portal Siswa/Orang Tua."), "_blank", "noopener,noreferrer");
        }
      });
    }
    var btnOrtuVerifyModal = root.querySelector("#btnOrtuOpenVerifyModal");
    if (btnOrtuVerifyModal) {
      btnOrtuVerifyModal.addEventListener("click", function () {
        if (typeof global.SimOpenPortalModal === "function") global.SimOpenPortalModal("SISWA_ORTU", { directStep2: true });
      });
    }

    var wpForm = root.querySelector("#webParentForm");
    if (wpForm) wpForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var nis = root.querySelector("#wpNis").value.trim();
      var dob = root.querySelector("#wpDob").value.trim();
      var resStu = typeof S.verifyStudentCredentials === "function" ? S.verifyStudentCredentials(nis, dob) : { ok: false, error: "Data siswa tidak ditemukan." };
      var box = root.querySelector("#wpResultBox");
      if (!resStu.ok) {
        box.innerHTML = '<div class="sub-card" style="border-color:var(--danger);">' + S.esc(resStu.error || ("Data siswa dengan NIS " + nis + " tidak ditemukan.")) + '</div>';
        return;
      }
      var stu = resStu.student;
      var hasFace = Boolean(stu.faceEnrolled);
      var grd = st.grades.find(function (g) { return g.studentId === stu.studentId; });
      var score = grd ? S.computeWeightedFinal(grd) : 0;
      var qr = "SIMSEKOLAH|LAPORAN|NIS:" + stu.nis + "|RATA:" + score;
      box.innerHTML = '<div class="panel-card"><h4>Laporan Kemajuan: ' + S.esc(stu.name) + ' (' + S.esc(stu.className) + ')</h4>' +
        '<p>Status Wajah: <strong>' + (hasFace ? "Wajah Anda sudah tersimpan ✓" : "Belum pernah verifikasi wajah") + '</strong> &bull; No. WA Terdaftar: <strong>' + S.esc(stu.parentPhone || "Belum diisi") + '</strong></p>' +
        '<p>Nilai Akhir Terbobot: <strong>' + score + '</strong> • Status KKTP: <strong>' + (score >= st.kktpThreshold ? "Tuntas" : "Perlu Pendampingan") + '</strong></p>' +
        '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;align-items:center;">' +
        '<button type="button" class="btn-primary btn-sm" id="btnWpConfirmModal">Lengkapi / Update No. WA &amp; Verifikasi Wajah</button>' +
        '<a class="btn-outline btn-sm" href="cek.html?data=' + encodeURIComponent(qr) + '">Verifikasi QR di cek.html</a>' +
        '</div></div>';
      var btnWpMod = box.querySelector("#btnWpConfirmModal");
      if (btnWpMod) btnWpMod.addEventListener("click", function () {
        if (typeof global.SimOpenPortalModal === "function") global.SimOpenPortalModal("SISWA_ORTU");
      });
    });

    var lvForm = root.querySelector("#leaveSubmitForm");
    if (lvForm) lvForm.addEventListener("submit", function (e) {
      e.preventDefault();
      S.mutate(function (s) {
        s.leaveRequests.unshift({
          id: S.uid("lv"), studentName: root.querySelector("#lvName").value.trim(),
          nis: root.querySelector("#lvNis").value.trim(), className: "Siswa",
          type: root.querySelector("#lvType").value, date: root.querySelector("#lvDate").value,
          reason: root.querySelector("#lvReason").value.trim(), status: "PENDING"
        });
      }, "Ajukan Izin/Sakit Ortu", root.querySelector("#lvName").value.trim());
      ui().toast("Pengajuan Terkirim", "Pengajuan izin/sakit berhasil dikirim ke Guru & Wali Kelas.", "TERKIRIM");
    });

    var btnCancelAnn = root.querySelector("#btnCancelEditAnn");
    if (btnCancelAnn) btnCancelAnn.addEventListener("click", function () { ctx.editAnnId = null; ctx.render(); });

    var btnBcastAnn = root.querySelector("#btnCopyWaBroadcastAnn");
    if (btnBcastAnn) btnBcastAnn.addEventListener("click", function () {
      if (typeof global.SimOpenWaBroadcastPicker === "function") global.SimOpenWaBroadcastPicker();
    });

    var annForm = root.querySelector("#annForm");
    if (annForm && canAnnounce && annForm.tagName === "FORM") annForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canAnnounce) return;
      var aId = ctx.editAnnId;
      ctx.editAnnId = null;
      var prioVal = (root.querySelector("#anPrio") && root.querySelector("#anPrio").value) || "Info";
      var audVal = (root.querySelector("#anAud") && root.querySelector("#anAud").value) || "Semua";
      var expVal = (root.querySelector("#anExp") && root.querySelector("#anExp").value) || "";
      S.mutate(function (s) {
        var rec = { id: aId || S.uid("ann"), date: S.todayIso(), title: root.querySelector("#anTitle").value.trim(), body: root.querySelector("#anBody").value.trim(), priority: prioVal, audience: audVal, expiresAt: expVal, pinned: prioVal !== "Info" };
        if (aId) s.announcements = s.announcements.map(function (x) { return x.id === aId ? rec : x; });
        else s.announcements.unshift(rec);
      }, aId ? "Edit Pengumuman" : "Terbitkan Pengumuman");
      if (typeof global.SimRefreshWaNotif === "function") global.SimRefreshWaNotif({ announceNew: true });
    });

    root.querySelectorAll("[data-edit-ann]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canAnnounce) return;
        var id = b.getAttribute("data-edit-ann");
        var a = st.announcements.find(function (x) { return x.id === id; });
        var u = ui();
        if (a && typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Pengumuman Sekolah",
            fields: [
              { id: "title", label: "Judul Pengumuman", value: a.title, required: true, full: true },
              { id: "body", label: "Isi Pengumuman", type: "textarea", value: a.body, required: true, full: true },
              { id: "priority", label: "Prioritas", type: "select", value: a.priority || "Info", options: ["Info", "Penting", "Darurat"] },
              { id: "audience", label: "Target Audiens", type: "select", value: a.audience || "Semua", options: [["Semua", "Semua Peran"], ["GURU", "Khusus Guru"], ["SISWA_ORTU", "Khusus Siswa/Ortu"], ["TAS", "Khusus TAS/TU"]] },
              { id: "expiresAt", label: "Berlaku s.d. Tanggal", type: "date", value: a.expiresAt || "", full: true }
            ],
            onSave: function (vals, setErr) {
              if (!vals.title || !vals.body) { setErr("Judul dan isi pengumuman wajib diisi."); return false; }
              S.mutate(function (s) {
                s.announcements = s.announcements.map(function (x) { return x.id === id ? Object.assign({}, x, { title: vals.title, body: vals.body, priority: vals.priority || "Info", audience: vals.audience || "Semua", expiresAt: vals.expiresAt || "", pinned: (vals.priority || "Info") !== "Info" }) : x; });
              }, "Edit Pengumuman", vals.title);
              u.toast("Pengumuman Diperbarui", vals.title, "TERSIMPAN");
            }
          });
        } else {
          ctx.editAnnId = id;
          ctx.render();
        }
      });
    });

    root.querySelectorAll("[data-del-ann]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canAnnounce) return;
        var id = b.getAttribute("data-del-ann");
        var a = st.announcements.find(function (x) { return x.id === id; });
        ui().confirm("Hapus Pengumuman", "Hapus pengumuman \"" + (a ? a.title : id) + "\"?", function () {
          S.mutate(function (s) { s.announcements = s.announcements.filter(function (x) { return x.id !== id; }); if (ctx.editAnnId === id) ctx.editAnnId = null; });
          ui().toast("Pengumuman Dihapus", a ? a.title : id, "HAPUS");
        }, "Hapus");
      });
    });

    root.querySelectorAll("[data-open-partner-ws]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (typeof global.SimNavigateByTarget === "function") {
          global.SimNavigateByTarget({ ws: b.getAttribute("data-open-partner-ws"), sub: b.getAttribute("data-open-partner-sub") || null });
        }
      });
    });

    root.querySelectorAll("[data-ws-mitra-filter]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var mode = chip.getAttribute("data-ws-mitra-filter") || "all";
        root.querySelectorAll("[data-ws-mitra-filter]").forEach(function (c) { c.classList.toggle("is-active", c === chip); });
        root.querySelectorAll("#wsMitraCardsGrid [data-mitra-grp]").forEach(function (card) {
          var g = card.getAttribute("data-mitra-grp");
          card.style.display = (mode === "all" || g === mode) ? "" : "none";
        });
      });
    });

    var canManagePartnersBtn = roleNow === "ADMIN" || (typeof S.canRole === "function" && S.canRole("manageSchoolIdentity"));
    var btnResetPartners = root.querySelector("#btnResetPartnerLinks");
    if (btnResetPartners && canManagePartnersBtn) btnResetPartners.addEventListener("click", function () {
      ui().confirm("Reset Mitra Pendidikan", "Kembalikan seluruh daftar Mitra ke tautan resmi bawaan Kemendikdasmen (termasuk SIPINTAR PIP)?", function () {
        if (typeof S.resetPartnerLinks === "function") S.resetPartnerLinks();
        if (typeof global.SimRenderPartners === "function") global.SimRenderPartners();
        ui().toast("Mitra Direset", "Daftar mitra dikembalikan ke bawaan resmi.", "SUKSES");
      });
    });

    var openPartnerEditor = function (existing) {
      var u = ui();
      if (typeof u.openEditModal !== "function") return;
      var roleVal = (!existing || !Array.isArray(existing.roles) || existing.roles.indexOf("ALL") >= 0)
        ? "ALL"
        : (existing.roles.indexOf("TAS") >= 0 && existing.roles.indexOf("GURU") >= 0 ? "STAFF" : "EDU");
      u.openEditModal({
        title: existing ? ("Edit Mitra — " + existing.label) : "Tambah Mitra / Tautan Pendidikan Baru",
        fields: [
          { id: "label", label: "Nama Mitra", value: existing ? existing.label : "", required: true },
          { id: "category", label: "Kategori", value: existing ? (existing.category || "Mitra") : "Layanan", placeholder: "Bantuan Siswa / Kurikulum / Sekolah" },
          { id: "url", label: "URL Website (https://...)", value: existing ? (existing.url || "") : "https://", required: true, full: true, placeholder: "https://pip.kemendikdasmen.go.id/" },
          { id: "desc", label: "Deskripsi Singkat", type: "textarea", value: existing ? (existing.desc || "") : "", full: true },
          { id: "access", label: "Akses Peran", type: "select", value: roleVal, options: [["ALL", "Semua Peran (termasuk Siswa/Ortu)"], ["STAFF", "Staf, Guru, TAS, Kepsek & Admin"], ["EDU", "Guru, Kepsek & Admin"]] },
          { id: "color", label: "Warna Titik", type: "select", value: existing ? (existing.color || "#0ea5e9") : "#0ea5e9", options: [["#0ea5e9", "Biru Langit"], ["#f97316", "Oranye"], ["#10b981", "Hijau"], ["#8b5cf6", "Ungu"], ["#14b8a6", "Teal"], ["#ec4899", "Merah Muda"], ["#f59e0b", "Amber"]] }
        ],
        onSave: function (vals, setErr) {
          var cleanUrl = typeof S.sanitizePartnerUrl === "function" ? S.sanitizePartnerUrl(vals.url) : vals.url;
          if (!vals.label) { setErr("Nama mitra wajib diisi."); return false; }
          if (!cleanUrl) { setErr("URL tidak valid. Gunakan awalan https:// atau http://."); return false; }
          var nextRoles = vals.access === "STAFF" ? ["ADMIN", "KEPALA_SEKOLAH", "GURU", "TAS"] : (vals.access === "EDU" ? ["ADMIN", "KEPALA_SEKOLAH", "GURU"] : ["ALL"]);
          var rec = {
            id: existing ? existing.id : S.uid("mitra"),
            label: vals.label,
            category: vals.category || "Mitra",
            desc: vals.desc || "",
            features: (existing && Array.isArray(existing.features)) ? existing.features.slice() : undefined,
            mode: "external",
            url: cleanUrl,
            ws: "",
            sub: "",
            color: vals.color || "#0ea5e9",
            roles: nextRoles,
            enabled: existing ? (existing.enabled !== false) : true
          };
          S.mutate(function (s) {
            if (!Array.isArray(s.partnerLinks)) s.partnerLinks = S.getDefaultPartnerLinks();
            if (existing) s.partnerLinks = s.partnerLinks.map(function (x) { return x.id === existing.id ? rec : x; });
            else s.partnerLinks.push(rec);
          }, existing ? "Edit Mitra" : "Tambah Mitra", rec.label);
          if (typeof global.SimRenderPartners === "function") global.SimRenderPartners();
          u.toast(existing ? "Mitra Diperbarui" : "Mitra Ditambahkan", rec.label, "TERSIMPAN");
        }
      });
    };

    var btnAddPartner = root.querySelector("#btnAddPartnerLink");
    if (btnAddPartner && canManagePartnersBtn) btnAddPartner.addEventListener("click", function () { openPartnerEditor(null); });
    root.querySelectorAll("[data-edit-partner]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canManagePartnersBtn) return;
        var found = (st.partnerLinks || []).find(function (x) { return x.id === b.getAttribute("data-edit-partner"); });
        if (found) openPartnerEditor(found);
      });
    });
    root.querySelectorAll("[data-toggle-partner]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canManagePartnersBtn) return;
        var pid = b.getAttribute("data-toggle-partner");
        S.mutate(function (s) {
          s.partnerLinks = (s.partnerLinks || []).map(function (x) { return x.id === pid ? Object.assign({}, x, { enabled: x.enabled === false }) : x; });
        }, "Ubah Status Mitra", pid);
        if (typeof global.SimRenderPartners === "function") global.SimRenderPartners();
      });
    });
    root.querySelectorAll("[data-del-partner]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canManagePartnersBtn) return;
        var pid = b.getAttribute("data-del-partner");
        var found = (st.partnerLinks || []).find(function (x) { return x.id === pid; });
        ui().confirm("Hapus Mitra", "Hapus tautan mitra \"" + (found ? found.label : pid) + "\"?", function () {
          S.mutate(function (s) { s.partnerLinks = (s.partnerLinks || []).filter(function (x) { return x.id !== pid; }); }, "Hapus Mitra", pid);
          if (typeof global.SimRenderPartners === "function") global.SimRenderPartners();
        });
      });
    });

    root.querySelector("#btnDlBackupSha")?.addEventListener("click", function () {
      if (global.SimMenuAddons && typeof global.SimMenuAddons.downloadVerifiedBackupJson === "function") {
        global.SimMenuAddons.downloadVerifiedBackupJson();
      }
    });
    root.querySelector("#btnVerifyBackupSha")?.addEventListener("click", function () {
      if (global.SimMenuAddons && typeof global.SimMenuAddons.verifyBackupFileModal === "function") {
        global.SimMenuAddons.verifyBackupFileModal();
      }
    });
    var btnDlJ = root.querySelector("#btnDlBackupJson");
    if (btnDlJ) btnDlJ.addEventListener("click", function () {
      S.downloadBlob("SIM_Sekolah_Backup_" + S.todayIso() + ".json", S.exportAllJson(), "application/json");
    });

    var inpRJ = root.querySelector("#inpRestoreJson");
    if (inpRJ) inpRJ.addEventListener("change", function (e) {
      if (!canBackup) return;
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try { S.importAllJson(String(r.result || "")); ui().toast("Restore Berhasil", "Data cadangan JSON berhasil dipulihkan.", "RESTORE"); }
        catch (err) { ui().toast("Restore Gagal", err.message, "ERROR"); }
      };
      r.readAsText(f);
    });

    var btnDlAes = root.querySelector("#btnDlAes");
    if (btnDlAes) btnDlAes.addEventListener("click", async function () {
      var pass = (root.querySelector("#aesPass").value || "").trim();
      if (pass.length < 6) { ui().toast("Kata Sandi Terlalu Pendek", "Masukkan sandi enkripsi minimal 6 karakter.", "INFO"); return; }
      var cipher = await S.encryptTextAesGcm(S.exportAllJson(), pass);
      S.downloadBlob("SIM_Sekolah_Terenkripsi_" + S.todayIso() + ".simbackup", cipher, "application/json");
      ui().toast("Cadangan Terenkripsi Diunduh", "File .simbackup AES-256-GCM siap disimpan.", "AES-256");
    });

    var inpRAes = root.querySelector("#inpRestoreAes");
    if (inpRAes) inpRAes.addEventListener("change", function (e) {
      if (!canBackup) return;
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var pass = (root.querySelector("#aesPass").value || "").trim();
      if (!pass) { ui().toast("Sandi Kosong", "Isi kata sandi dekripsi terlebih dahulu.", "INFO"); return; }
      var r = new FileReader();
      r.onload = async function () {
        try {
          var plain = await S.decryptTextAesGcm(String(r.result || ""), pass);
          S.importAllJson(plain);
          ui().toast("Cadangan Dibuka", "Cadangan terenkripsi AES-256 berhasil dipulihkan.", "RESTORE");
        } catch (err) { ui().toast("Dekripsi Gagal", "Kata sandi salah atau file rusak.", "ERROR"); }
      };
      r.readAsText(f);
    });

    var btnOpenPerMgr = root.querySelector("#btnOpenPerMgr");
    if (btnOpenPerMgr) btnOpenPerMgr.addEventListener("click", function () {
      if (typeof global.SimOpenPeriodManager === "function") global.SimOpenPeriodManager();
    });
    var chkLockArchNonAdm = root.querySelector("#chkLockArchNonAdm");
    if (chkLockArchNonAdm) chkLockArchNonAdm.addEventListener("change", function () {
      if (typeof S.setArchivePolicy === "function") S.setArchivePolicy({ lockArchiveForNonAdmin: !!chkLockArchNonAdm.checked });
    });
    var chkAllowAdmEditArch = root.querySelector("#chkAllowAdmEditArch");
    if (chkAllowAdmEditArch) chkAllowAdmEditArch.addEventListener("change", function () {
      if (typeof S.setArchivePolicy === "function") S.setArchivePolicy({ allowAdminEditArchive: !!chkAllowAdmEditArch.checked });
    });
    root.querySelectorAll("[data-bak-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.getAttribute("data-bak-open").split("|");
        if (typeof S.switchPeriodView === "function") {
          S.switchPeriodView(parts[0], parts[1], { setAsActive: false });
          ui().toast("Periode Dibuka", parts[1] + " " + parts[0] + " dipulihkan penuh ke layar.", "PERIODE");
        }
      });
    });
    root.querySelectorAll("[data-bak-act]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canBackup) return;
        var parts = b.getAttribute("data-bak-act").split("|");
        if (typeof S.switchPeriodView === "function") {
          S.switchPeriodView(parts[0], parts[1], { setAsActive: true });
          ui().toast("Periode Aktif", parts[1] + " " + parts[0] + " ditetapkan sebagai Periode Aktif.", "AKTIF");
        }
      });
    });
    root.querySelectorAll("[data-bak-unseal]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canBackup) return;
        var parts = b.getAttribute("data-bak-unseal").split("|");
        if (typeof S.sealPeriodArchive === "function") {
          S.sealPeriodArchive(parts[0], parts[1], "", true);
          ui().toast("Arsip Dibuka", "Kunci arsip " + parts[1] + " " + parts[0] + " dibuka kembali.", "PERIODE");
        }
      });
    });

    var btnCloseYr = root.querySelector("#btnCloseYear");
    if (btnCloseYr) btnCloseYr.addEventListener("click", function () {
      if (!canBackup) return;
      var code = "SIM-" + Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
      var curAy = (st.school && st.school.academicYear) || "2026/2027";
      var curSem = (st.school && st.school.semester) || "Ganjil";
      if (typeof S.sealPeriodArchive === "function") {
        S.sealPeriodArchive(curAy, curSem, code, false);
      } else {
        S.mutate(function (s) {
          s.archives.unshift({ id: S.uid("arc"), year: curAy, code: code, date: S.todayIso() });
        }, "Tutup Tahun Pelajaran", code);
      }
      S.openPrintReport({
        title: "Berita Acara Tutup Periode " + curSem + " TP " + curAy,
        docType: "ARSIP TERKUNCI",
        qrPayload: "SIMSEKOLAH|ARSIP:" + code + "|TA:" + curAy + "|SEM:" + curSem + "|NPSN:" + (st.school.npsn || "-"),
        bodyHtml: '<p><strong>Kode Verifikasi Arsip:</strong> <code>' + S.esc(code) + '</code></p><p>Periode <strong>' + S.esc(curSem + " " + curAy) + '</strong> telah disimpan aman ke Brankas Periode. Rekap akhir: Siswa <strong>' + st.students.length + '</strong>, GTK <strong>' + st.staff.length + '</strong>, Perangkat Ajar <strong>' + st.documents.length + '</strong>, Entri Nilai <strong>' + st.grades.length + '</strong>.</p>'
      });
    });
  };

  // =========================================================================
  // 11. MENU PETUNJUK INTERAKTIF PER PERAN (ADMIN / KEPSEK / TAS / GURU / SISWA)
  // =========================================================================
  var ROLE_GUIDES = {
    ADMIN: {
      title: "Admin Lembaga / Operator Sekolah",
      ico: "shield",
      tagline: "Pengendali pusat identitas sekolah, GTK, siswa, jadwal induk, PIN otoritas & sinkron Cloud GAS.",
      steps: [
        { title: "Atur Identitas, Logo Kop & Daerah", desc: "Lengkapi nama sekolah, NPSN, kabupaten/kota, guru aktif, kepala sekolah, serta unggah logo resmi.", action: "school", btn: "Buka Identitas Sekolah" },
        { title: "Isi Direktori GTK, Impor Siswa & Reset Wajah", desc: "Masukkan daftar Guru, Wali Kelas & Tendik/TAS serta impor CSV/Excel Buku Induk siswa. Admin dapat menggunakan tombol Reset Wajah pada baris siswa bila ada salah rekam foto, lalu cetak Kartu Pelajar QR berfoto.", ws: "tu_ops", sub: "gtk", btn: "Kelola GTK" },
        { title: "Atur Jadwal Waka, Bel Trilingual & SK JTM", desc: "Pisahkan bel Senin–Kamis/Jumat/Ramadan, aktifkan Bel Sekolah Trilingual (ID+EN+Jawa Halus, Suara Wanita/Pria merdu, Jumat Bersih/Beribadah, Upload MP3, Panggil Cepat & Log Siaran), jalankan Auto-Solver bebas bentrok, dan cetak SK JTM PDF.", ws: "waka", sub: "bel", btn: "Buka Waka Akademik" },
        { title: "Kunci Otoritas, PIN 5 Portal & PUK Darurat", desc: "Pastikan data inti Siswa, GTK (Guru/TAS) & Jadwal dikelola Admin, wajibkan PIN portal bila perlu, dan terbitkan hash PUK cadangan.", ws: "governance", sub: "otoritas", btn: "Atur Otoritas" },
        { title: "Hubungkan Cloud GAS & Bagikan 9 Link Resmi", desc: "Login Cloud GAS, tekan Kirim Update ke Semua Device, lalu salin/kirim link WA per penerima (Kepsek, Guru, TU/TAS, Siswa CBT, Ortu & Lapor PIP).", ws: "governance", sub: "cloud", btn: "Buka Pusat Link" },
        { title: "Kelola Mitra Pendidikan, SIPINTAR PIP, Laporan PIP & Alat AI 2026", desc: "Atur tautan mitra resmi (SIPINTAR PIP, Rumah Pendidikan, Dapodik, Info GTK, iPusnas, belajar.id) serta 10 Alat AI Gratis 2026 (Arena.ai, NotebookLM, Ollama, ImageFree, JellyKit, FramePack, Chotu-TTS, AutoClip, ClaudeSkills, OpenVibes) lengkap dengan Petunjuk Fitur.", ws: "governance", sub: "mitra", btn: "Kelola Mitra & AI" },
        { title: "Gunakan Mode Ringkas, Siap Semester & Cek Pra-Cetak", desc: "Gunakan tombol 'Mode Ringkas' di bar atas workspace untuk fokus 4–5 menu inti harian, 'Siap Semester' untuk checklist 5 langkah awal semester (termasuk Kaldik Jatim), serta 'Cek Pra-Cetak' untuk mendeteksi data bolong sebelum cetak Rapor/Supervisi massal.", ws: "governance", sub: "exec", btn: "Buka Dasbor" }
      ],
      can: ["Memegang kendali penuh Data Inti: Identitas Sekolah, Logo, Siswa, GTK (Guru & TAS), Jadwal Waka, Bobot KKTP, Mitra Pendidikan & Otoritas", "Hubungkan Cloud GAS, Putar Kunci Undangan & bagikan 9 Link Resmi (termasuk Link Lapor PIP)", "Cetak Kartu Pegawai/GTK ukuran KTP (2 kolom berkop), pantau analitik klik mitra & backup/restore AES-256"],
      cant: ["Pengesahan resmi dokumen PDF (SK JTM, Supervisi, Leger, 8 SNP, BOS) tetap eksklusif di Portal Kepala Sekolah bila aturan Wajib Sah aktif"]
    },
    KEPALA_SEKOLAH: {
      title: "Kepala Sekolah / Pimpinan",
      ico: "graduation",
      tagline: "Pengawas eksekutif mutu 8 SNP, pemegang Kode Pemulihan (PUK), dan pemberi pengesahan digital QR resmi.",
      steps: [
        { title: "Pantau Dasbor Eksekutif & Kesiapan 8 SNP", desc: "Periksa skor kesehatan data, deteksi duplikat NIS/NIP, bentrok jadwal, serta persentase bukti 8 SNP.", ws: "governance", sub: "exec", btn: "Lihat Eksekutif & 8 SNP" },
        { title: "Simpan Kode Pemulihan Darurat (PUK)", desc: "Buat PUK darurat untuk membuka PIN Admin/Kepsek/TU bila suatu saat ada staf yang lupa PIN.", ws: "governance", sub: "otoritas", btn: "Atur PUK Darurat" },
        { title: "Tinjau Supervisi Perangkat, Leger & SK JTM", desc: "Periksa koleksi RPP/perangkat ajar guru, leger nilai ketuntasan KKTP, dan rekap beban JTM.", ws: "rpp", sub: "koleksi", btn: "Lihat Supervisi" },
        { title: "Sahkan 5 Dokumen Utama (+ QR |SAH:)", desc: "Beri catatan dan tekan Sahkan PDF & QR pada SK JTM, Supervisi, Leger Nilai, 8 SNP, dan Kas BOS.", ws: "governance", sub: "otoritas", btn: "Meja Pengesahan" },
        { title: "Cek Keaslian Surat & Berita Acara QR", desc: "Validasi payload QR pada dokumen fisik maupun arsip tahun pelajaran kapan saja.", href: "cek.html", btn: "Buka Verifikasi QR" }
      ],
      can: ["Pengesahan resmi 5 dokumen utama beserta kode verifikasi QR (|SAH:)", "Atur Kode Pemulihan Darurat (PUK) & baca Audit Log aktivitas", "Supervisi baca & cetak PDF pada Buku Induk, RPP+, Absensi, Nilai, Waka & BKU BOS", "Terbitkan Pengumuman & Agenda Sekolah"],
      cant: ["Tidak mengubah/menghapus data mentah transaksi, nilai siswa, atau pengaturan Cloud (menjaga objektivitas audit)"]
    },
    TAS: {
      title: "TAS / Tata Usaha Sekolah",
      ico: "briefcase",
      tagline: "Pengelola Buku Induk siswa, nomor surat keluar & disposisi, Buku Kas Umum BOS, serta inventaris sarpras.",
      steps: [
        { title: "Kelola Buku Induk Siswa & Kartu QR", desc: "Tambah/perbarui data siswa aktif/PPDB, cetak surat mutasi PDF, dan cetak Kartu Pelajar QR batch.", ws: "students", sub: "main", btn: "Buka Buku Induk" },
        { title: "Ambil Nomor Surat & Catat E-Disposisi", desc: "Terbitkan nomor surat otomatis, catat surat masuk, lalu cetak 4 template surat resmi berkop sekolah.", ws: "tu_ops", sub: "surat", btn: "Buka Surat & Disposisi" },
        { title: "Catat Buku Kas Umum (BKU BOS) & Kuitansi", desc: "Input pemasukan/pengeluaran kas BOS dan cetak kuitansi terbilang otomatis ber-QR.", ws: "tu_ops", sub: "bos", btn: "Buka Kas BOS" },
        { title: "Perbarui Inventaris Sarana & Prasarana", desc: "Catat kondisi barang/aset sekolah (Baik/Rusak Ringan/Berat) serta cetak laporan aset.", ws: "tu_ops", sub: "sarpras", btn: "Buka Sarpras" },
        { title: "Terbitkan Pengumuman, Agenda & Cek Notif WA", desc: "Publikasikan pengumuman (Info/Penting/Darurat + target peran + batas tayang) agar muncul otomatis di gelembung WA (titik merah + angka) dengan tombol Salin WA +628.", ws: "governance", sub: "pengumuman", btn: "Buka Pengumuman" },
        { title: "Kelola Laporan PIP & Berkas Dinas (2 Arah)", desc: "Buka hub Laporan PIP untuk checklist 6 berkas wajib, SK Aktivasi SimPel, serta sinkron 2 arah MasterPIP antara 28. LAPORAN PIP dan SIM Sekolah Pro.", ws: "tu_ops", sub: "pip", btn: "Buka Hub PIP" }
      ],
      can: ["Kelola Surat Resmi, E-Disposisi, Kas BOS/BKU, Sarpras & Laporan PIP (pip/index.html)", "Tambah/Edit/Hapus Siswa & Cetak Kartu/Mutasi (jika diizinkan Admin)", "Terbitkan Pengumuman & Agenda Sekolah (otomatis masuk notifikasi gelembung WA)", "Lihat Jadwal Waka & Rekap Presensi"],
      cant: ["Tidak mengubah Identitas Sekolah, GTK, Kebijakan Otoritas, Cloud GAS, Bank Soal CBT, Nilai Siswa, maupun Tutup Tahun"]
    },
    GURU: {
      title: "Guru & Wali Kelas",
      ico: "book",
      tagline: "Tinggal pakai data Siswa, Guru/TAS & Jadwal dari Admin (Read-Only), fokus kelola RPP+, Presensi, Nilai, LJK OMR, Bank Soal & Wali Kelas.",
      steps: [
        { title: "Buka Link Guru, Pilih Nama & Wajib Isi No. WA Aktif", desc: "Saat membuka Portal Guru, pilih nama Anda dan masukkan No. WhatsApp aktif (Simpan nomor yang sudah ada atau Update baru). Jika No. WA aktif belum lengkap, sistem menahan sebelum lanjut ke ruang kerja.", action: "school", btn: "Lengkapi Identitas & WA" },
        { title: "Susun / Impor Perangkat Ajar (PDF/Excel), Sampul & Promes Kunci Merah", desc: "Buka Studio RPP+, Pustaka 267+ Modul DL, impor ATP/CP/KKTP/Prota/Promes fokus PDF & Excel (.xlsx/.xls/.csv), atau klik 'Prota/Promes Otomatis'. Pada Promes, kolom merah otomatis menggeser angka JP lama (mis. Juli 1–2 → mulai Juli 3) saat pratinjau/cetak/Word/Excel, sel merah dikunci dari angka (bebas isi teks keterangan seperti Libur Semester 1/2, MPLS, STS, SAS, ASAT), & tersedia Grid Toggle per bulan. Di Pratinjau, centang 'Sampul Hal. 1' + pilih Sampul #1–#6: saat Cetak / Unduh PDF, halaman PDF asli dirender utuh resolusi tinggi tepat di belakang sampul (tanpa halaman kosong, tanpa border merah, tanpa Kop/TTD ganda, dan tanpa teks OCR acak), serta Unduh Word (.doc) menjaga format dokumen asli.", ws: "rpp", sub: "impor", btn: "Buka Studio & Impor" },
        { title: "Catat Presensi Gerbang Pagi (Auto-ON Wajah & QR Paralel)", desc: "Gunakan mode Wajah & QR Paralel tanpa klik ambil foto: kotak pelacak wajah hidup menampilkan kartu identitas lengkap sesuai QR Code (Nama, NIS, NISN, Kelas + foto mini) baik saat mengenali (1/2 kuning), sudah tercatat (cooldown biru), maupun otomatis ABSENSI BERHASIL ✓ (hijau + animasi pulse). Video kamera depan di-mirror nyaman namun teks tetap normal, ukuran responsif di HP kecil, dan petunjuk QR muncul jika >3 dtk belum cocok. Lengkap dengan Jadwal Auto-ON (06:15–07:30, lewati Minggu & Libur), opt-in Kiosk per perangkat, Wake Lock, Auto-Retry 5 dtk, Senter Android, Rekap PDF/CSV, Top 5 Disiplin, & WA Belum Hadir.", ws: "attendance", sub: "daily", btn: "Buka Presensi Gerbang" },
        { title: "Input Nilai, Scan LJK OMR & Bank Soal CBT", desc: "Catat nilai formatif, jalankan katrol nilai, pindai LJK kamera, atau rilis ujian CBT dari Bank Soal.", ws: "gradebook", sub: "omr", btn: "Buka Nilai & LJK" },
        { title: "Isi Jurnal Harian, 7 Kebiasaan, BK & Cetak Rapor", desc: "Catat jurnal mengajar SKP (form otomatis menyimpan draft lokal & sinkron sesudah klik Simpan), ceklis 7 Kebiasaan, pantau poin BK serta cetak Label & Tanda Terima Rapor.", ws: "habits_wali", sub: "jurnal", btn: "Buka Jurnal & Wali" },
        { title: "Akses Mitra Pendidikan, Alat AI Gratis 2026 & Notif WA", desc: "Gunakan pita mitra berjalan di bawah Hero (Dapodik, Info GTK, Rapor Pendidikan, ASN Digital, iPusnas, belajar.id + 10 Alat AI Gratis 2026 seperti NotebookLM, Arena.ai, Ollama, ImageFree & JellyKit lengkap dengan Petunjuk Fitur) serta cek gelembung WA.", ws: "governance", sub: "mitra", btn: "Lihat Semua Mitra" }
      ],
      can: ["Pakai langsung daftar Siswa, GTK (Guru/TAS) & Jadwal dari Admin + perbarui No. WA aktif pribadi ke Direktori GTK", "Kelola penuh Studio RPP+, Pustaka 57 Modul & Impor Perangkat Ajar", "Kelola Presensi QR, Persetujuan Izin Siswa, Nilai, LJK/OMR, Bank Soal CBT & Wali Kelas", "Tarik update terbaru dari Admin otomatis tanpa menimpa jurnal/nilai pribadi"],
      cant: ["Tidak dapat masuk sebelum Nama & No. WA aktif Guru terisi lengkap", "Tidak dapat mengubah/menghapus Data Inti Sekolah: Data Siswa, Data Guru/TAS lain, Identitas/Logo Sekolah, Jadwal Waka Induk, Bobot KKTP & Pengaturan Cloud Admin"]
    },
    SISWA_ORTU: {
      title: "Siswa & Orang Tua / Wali",
      ico: "users",
      tagline: "Akses aman khusus siswa & orang tua: masuk selain verifikasi wajah dengan status wajah tersimpan/belum & wajib konfirmasi/update No. WA aktif.",
      steps: [
        { title: "1. Masuk Portal Siswa/Ortu (NIS/NISN + Tgl Lahir)", desc: "Buka Link Portal Siswa & Ortu dari Admin, masukkan NIS/NISN serta Tanggal Lahir sesuai Buku Induk untuk melihat status wajah dan kontak Anda.", ws: "governance", sub: "ortu", btn: "Buka Portal Siswa" },
        { title: "2. Cek Status Wajah, Pratinjau Foto & Edit/Lanjut", desc: "Sistem menampilkan status 'Wajah Anda sudah tersimpan ✓' lengkap dengan pratinjau foto (1–2 pose biometrik) untuk absen gerbang pagi. Jika sudah ada, Anda bebas memilih Edit / Rekam Ulang Wajah atau langsung Lanjut Langkah Berikutnya. Tersedia pula jalur Alternatif tanpa kamera.", ws: "governance", sub: "ortu", btn: "Cek Status Wajah" },
        { title: "3. Wajib Simpan / Update No. WA Aktif", desc: "Klik 'Simpan No. WA yang Sudah Ada' bila nomor masih aktif, atau klik 'Update No. WA Baru' jika berganti nomor. Jika No. WA aktif belum lengkap, portal tidak dapat dibuka.", ws: "governance", sub: "ortu", btn: "Update No. WA" },
        { title: "4. Kartu Pelajar QR Digital, Nilai, Kehadiran & CBT", desc: "Tampilkan Kartu Pelajar QR Digital asli (memuat Nama, NIS, NISN, Kelas) untuk cadangan scan absensi pagi di gerbang sekolah, pantau Nilai Akhir/KKTP, ajukan Izin/Sakit online, atau masuk Ujian CBT Online & Paket.", href: "ujian.html", btn: "Buka Ruang Ujian CBT" },
        { title: "5. Lapor Dana PIP, SimPel & Mitra Belajar", desc: "Salin NISN Anda 1 klik, ikuti panduan aktivasi rekening SimPel, unggah 6 berkas laporan PIP di pip/index.html?mode=lapor, serta akses SIPINTAR PIP, iPusnas & Akun belajar.id.", href: "pip/index.html?mode=lapor", btn: "Lapor Dana & Foto PIP" },
        { title: "6. Baca Pengumuman, Notif WA & Cek QR", desc: "Pantau pengumuman resmi dan agenda PIP pada gelembung WA (titik merah + angka, tombol mute tersedia), atau validasi keaslian surat & rapor QR melalui cek.html.", href: "cek.html", btn: "Buka Cek QR" }
      ],
      can: ["Akses melalui Verifikasi Wajah maupun Jalur Alternatif (NIS/NISN + Tgl Lahir + No. WA Aktif)", "Memperbarui No. WhatsApp aktif (+628...) & merekam status verifikasi wajah ('Wajah Anda sudah tersimpan') secara mandiri", "Salin NISN, akses SIPINTAR PIP, Lapor Dana & Foto PIP (?mode=lapor), iPusnas, SIBI, belajar.id & Cek QR", "Masuk Ujian CBT Online & Paket, lihat nilai & kehadiran milik sendiri, ajukan Izin/Sakit, serta terima notif agenda di gelembung WA"],
      cant: ["Tidak dapat melanjutkan masuk bila data No. WA aktif belum lengkap", "Dilarang membuka Bank Soal/Kunci Jawaban, data siswa lain, input nilai/absen, data Guru/TAS, Kas BOS, Jadwal Waka, maupun pengaturan Admin"]
    }
  };

  OpsModules.guide = function (root, ctx) {
    var S = getStore();
    var st = S.getState();
    var activeRole = typeof S.getActiveRole === "function" ? S.getActiveRole() : "GURU";
    var viewRole = ctx.guideRole && ROLE_GUIDES[ctx.guideRole] ? ctx.guideRole : activeRole;
    if (!ROLE_GUIDES[viewRole]) viewRole = "GURU";
    var g = ROLE_GUIDES[viewRole];
    var isCurrent = viewRole === activeRole;

    var pillsHtml = ["ADMIN", "KEPALA_SEKOLAH", "TAS", "GURU", "SISWA_ORTU"].map(function (rKey) {
      var item = ROLE_GUIDES[rKey];
      var act = rKey === viewRole;
      var curMark = rKey === activeRole ? " (Aktif)" : "";
      return '<button type="button" class="guide-role-pill' + (act ? " is-active" : "") + '" data-guide-role="' + rKey + '">' +
        ico(item.ico, 15) + '<span>' + S.esc(S.roleDisplayLabel ? S.roleDisplayLabel(rKey) : rKey) + S.esc(curMark) + '</span></button>';
    }).join("");

    var stepsHtml = g.steps.map(function (sp, idx) {
      var canGo = sp.href || sp.action || (typeof S.canAccessWorkspace !== "function") || S.canAccessWorkspace(sp.ws, sp.sub, activeRole);
      var btnHtml = sp.href
        ? '<a class="btn-outline btn-sm" href="' + S.esc(sp.href) + '">' + S.esc(sp.btn) + ' &rarr;</a>'
        : (sp.action === "school"
          ? '<button type="button" class="btn-outline btn-sm" data-guide-school="1">' + S.esc(sp.btn) + ' &rarr;</button>'
          : (canGo
            ? '<button type="button" class="btn-primary btn-sm" data-guide-ws="' + S.esc(sp.ws) + '" data-guide-sub="' + S.esc(sp.sub || "") + '">' + S.esc(sp.btn) + ' &rarr;</button>'
            : '<button type="button" class="btn-outline btn-sm" data-guide-portal="' + S.esc(viewRole) + '">Pindah ke Portal ' + S.esc(S.roleDisplayLabel(viewRole)) + '</button>'));
      return '<article class="guide-step-card">' +
        '<div><div class="guide-step-head"><span class="guide-step-num">' + (idx + 1) + '</span><div><strong style="font-size:0.9rem;">' + S.esc(sp.title) + '</strong></div></div>' +
        '<p style="font-size:0.8rem;color:var(--text-muted);margin:8px 0 0;line-height:1.45;">' + S.esc(sp.desc) + '</p></div>' +
        '<div style="display:flex;justify-content:flex-end;">' + btnHtml + '</div>' +
        '</article>';
    }).join("");

    root.innerHTML =
      '<div class="guide-hero-card">' +
      '<div>' +
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
      '<span class="badge ' + (isCurrent ? "badge-ok" : "badge-warn") + '">' + (isCurrent ? "Panduan Peran Anda Saat Ini" : "Pratinjau Peran Lain") + '</span>' +
      '<span class="badge">Peran Aktif: ' + S.esc(S.roleDisplayLabel(activeRole)) + '</span>' +
      (st.school.schoolName ? '<span class="badge">' + S.esc(st.school.schoolName) + '</span>' : '') +
      '</div>' +
      '<h3 style="margin:2px 0 4px;font-size:1.12rem;">' + S.esc(g.title) + '</h3>' +
      '<p style="margin:0;font-size:0.84rem;color:var(--text-muted);max-width:680px;">' + S.esc(g.tagline) + '</p>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      (!isCurrent ? '<button type="button" class="btn-primary btn-sm" data-guide-portal="' + S.esc(viewRole) + '">Masuk ke Portal Ini</button>' : '') +
      '<a href="#portal-akses" class="btn-outline btn-sm">Ganti Peran Portal</a>' +
      '</div></div>' +
      '<div class="guide-role-pills" role="tablist" aria-label="Pilih panduan peran">' + pillsHtml + '</div>' +
      '<div class="guide-steps-grid">' + stepsHtml + '</div>' +
      '<div class="guide-perm-split">' +
      '<div class="panel-card" style="border-color:color-mix(in srgb,var(--ok) 35%,var(--border));">' +
      '<h4 style="color:var(--ok);margin-bottom:8px;">' + ico("checkCircle", 15) + ' Bisa Dikelola (' + S.esc(S.roleDisplayLabel(viewRole)) + ')</h4>' +
      '<ul style="padding-left:18px;font-size:0.81rem;line-height:1.55;margin:0;">' +
      g.can.map(function (c) { return '<li>' + S.esc(c) + '</li>'; }).join("") +
      '</ul></div>' +
      '<div class="panel-card" style="border-color:color-mix(in srgb,var(--warn) 35%,var(--border));">' +
      '<h4 style="color:var(--warn);margin-bottom:8px;">' + ico("lock", 15) + ' Dibatasi / Terlindungi</h4>' +
      '<ul style="padding-left:18px;font-size:0.81rem;line-height:1.55;margin:0;">' +
      g.cant.map(function (c) { return '<li>' + S.esc(c) + '</li>'; }).join("") +
      '</ul></div></div>' +
      (function () {
        var canShareHub = typeof S.canRole === "function" ? S.canRole("manageCloudSync") : (activeRole === "ADMIN");
        var ub = global.UnifiedBridge;
        var adminBundle = (canShareHub && ub && typeof ub.buildInviteBundle === "function") ? ub.buildInviteBundle({}) : [];
        var linkRows = [
          { id: "kepsek", who: "Kepala Sekolah", path: "?gas=<URL_GAS>&sync=<KUNCISYNC>&role=KEPALA_SEKOLAH&ws=governance&sub=otoritas", use: "Dasbor 8 SNP, Meja Pengesahan PDF & QR (|SAH:), Supervisi & PUK Darurat (Data inti Read-Only)." },
          { id: "guru", who: "Guru & Wali Kelas", path: "?gas=<URL_GAS>&sync=<KUNCISYNC>&role=GURU&ws=rpp&sub=editor", use: "Tinggal pakai data Siswa, GTK (Guru/TAS) & Jadwal dari Admin; penuh di RPP+, Presensi, Nilai, LJK OMR & CBT." },
          { id: "siadmin_bi", who: "Guru Bahasa Indonesia — SiAdmin BI SMP", path: "https://siadmin-bi-smp.vercel.app/?gas=<URL_GAS>&sync=<KUNCISYNC>", use: "Auto-Connect ke 33 Perangkat BI Deep Learning, Tarik/Dorong Nilai SAS, Jadwal Mengajar & Kaldik Jatim 2026/2027." },
          { id: "tas", who: "TU / TAS", path: "?gas=<URL_GAS>&sync=<KUNCISYNC>&role=TAS&ws=tu_ops&sub=surat", use: "Persuratan Resmi Nasional (10 Template), E-Disposisi, Buku Kas BOS & Sarpras." },
          { id: "cloud_staff", who: "Staf Cloud (26. SmartEdu One)", path: "cloud.html?gas=<URL_GAS>&sync=<KUNCISYNC>", use: "Login memakai Username & Password akun masing-masing staf untuk input langsung ke Google Sheets." },
          { id: "siswa_cbt_cloud", who: "Siswa — Ujian CBT Online", path: "cloud.html?gas=<URL_GAS>&mode=siswa", use: "Peserta ujian CBT Online via Server GAS (Username & Password Kartu Peserta, tanpa syncKey staf)." },
          { id: "siswa_cbt_paket", who: "Siswa — Ujian CBT Paket", path: "ujian.html?gas=<URL_GAS>", use: "Ruang ujian cepat untuk file paket .cbt.json + Token Guru (dilengkapi tautan ke Ujian Online)." },
          { id: "siswa_ortu", who: "Siswa & Ortu — Nilai, Izin & Info", path: "?gas=<URL_GAS>&sync=<KUNCISYNC>&role=SISWA_ORTU&ws=governance&sub=ortu", use: "Login NIS/NISN + Tgl Lahir untuk cek nilai KKTP & kehadiran anaknya, ajukan izin online, Salin NISN, panduan SimPel & baca pengumuman." },
          { id: "siswa_pip_lapor", who: "Siswa & Ortu — Lapor Dana & Foto PIP", path: "pip/index.html?mode=lapor", use: "Verifikasi NISN + Tgl Lahir (mendukung cek Cloud verifyStudent) untuk mengisi laporan dana & unggah 6 berkas PIP wajib." },
          { id: "cek_qr", who: "Publik — Verifikasi QR Rapor/Surat", path: "cek.html", use: "Scan atau validasi keaslian Surat Dinas, Rapor QR, SK JTM & Berita Acara sekolah." }
        ];
        var adminById = {};
        adminBundle.forEach(function (it) { adminById[it.id] = it; });
        return '<div id="guideLinkDistCard" class="panel-card" style="margin-bottom:14px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<div><h4 style="margin-bottom:2px;">Panduan 9 Link Resmi Sekolah &amp; Aturan Data Inti</h4>' +
          '<p class="muted-note" style="margin:0;">Data inti (<strong>Siswa, Guru/GTK, TAS, Identitas Sekolah &amp; Jadwal Induk</strong>) dipegang eksklusif oleh <strong>Admin</strong>; peran lain tinggal pakai link di bawah sesuai tugasnya.</p></div>' +
          (canShareHub ? '<button type="button" class="btn-primary btn-sm" id="btnGuideOpenShareHub">Buka Pusat Salin &amp; Kirim Link WA &rarr;</button>' : '') +
          '</div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Penerima / Tujuan</th><th>Format Link Resmi (Tinggal Klik)</th><th>Fungsi &amp; Batas Akses</th>' + (canShareHub ? '<th>Aksi Cepat Admin</th>' : '') + '</tr></thead><tbody>' +
          linkRows.map(function (lr) {
            var live = adminById[lr.id];
            var actionTd = '';
            if (canShareHub) {
              if (live && live.url) {
                var waUrl = 'https://wa.me/?text=' + encodeURIComponent(live.waText);
                actionTd = '<td><div class="action-row"><button type="button" class="btn-primary btn-sm" data-guide-copy="' + S.esc(lr.id) + '">Salin Link</button>' +
                  '<button type="button" class="btn-outline btn-sm" data-guide-wa="' + S.esc(lr.id) + '">Salin WA</button>' +
                  '<a class="btn-outline btn-sm" href="' + S.esc(waUrl) + '" target="_blank" rel="noopener">WA</a></div></td>';
              } else {
                actionTd = '<td><button type="button" class="btn-outline btn-sm" id="btnGuideSetupCloud-' + S.esc(lr.id) + '" data-guide-ws="governance" data-guide-sub="cloud">Siapkan di Cloud</button></td>';
              }
            }
            return '<tr><td><strong>' + S.esc(lr.who) + '</strong></td>' +
              '<td><code style="font-size:0.74rem;word-break:break-all;">' + S.esc((live && live.url) ? live.url : lr.path) + '</code></td>' +
              '<td style="font-size:0.78rem;">' + S.esc(lr.use) + '</td>' + actionTd + '</tr>';
          }).join("") +
          '</tbody></table></div></div>';
      })() +
      '<div class="sub-card" style="font-size:0.8rem;line-height:1.5;">' +
      '<strong>Tips Supaya Lancar:</strong> (1) Gunakan <em>Bilah Navigasi Bawah</em> untuk pindah cepat &amp; ketuk <b>Lainnya</b> untuk semua menu; (2) <strong>Guru, Kepsek, TAS &amp; Siswa/Ortu</strong> cukup klik 1x Link Resmi dari Admin di atas agar data sekolah langsung tersinkron tanpa isi ulang; (3) Instal aplikasi ke Layar Utama HP (PWA) agar tetap cepat &amp; aman; (4) Admin dapat memantau sinkronisasi kode &amp; versi <strong>SIM Sekolah Pro</strong>, <strong>26. SmartEdu One</strong>, dan <strong>SIM-PIP</strong> melalui panel <b>Status Versi Ekosistem</b> di menu <em>Cloud &amp; Sinkron</em> (didukung skrip <code>scripts/sync-ecosystem.ps1</code> &amp; GitHub Actions secret <code>ECOSYSTEM_SYNC_TOKEN</code>).' +
      '</div>';

    root.querySelectorAll("[data-guide-role]").forEach(function (b) {
      b.addEventListener("click", function () {
        ctx.guideRole = b.getAttribute("data-guide-role");
        ctx.render();
      });
    });
    root.querySelectorAll("[data-guide-ws]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (typeof global.SimOpenWorkspace === "function") {
          global.SimOpenWorkspace(b.getAttribute("data-guide-ws"), b.getAttribute("data-guide-sub") || null, true);
        }
      });
    });
    root.querySelectorAll("[data-guide-school]").forEach(function (b) {
      b.addEventListener("click", function () {
        var btnSch = document.getElementById("openSchoolModalBtn");
        if (btnSch) btnSch.click();
      });
    });
    var btnGuideShareHub = root.querySelector("#btnGuideOpenShareHub");
    if (btnGuideShareHub) btnGuideShareHub.addEventListener("click", function () {
      if (typeof global.SimOpenWorkspace === "function") {
        global.SimOpenWorkspace("governance", "cloud", true);
        setTimeout(function () {
          var el = document.getElementById("inviteHubPanel");
          if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      }
    });
    root.querySelectorAll("[data-guide-copy], [data-guide-wa]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!global.UnifiedBridge || typeof global.UnifiedBridge.buildInviteBundle !== "function") return;
        var idC = b.getAttribute("data-guide-copy");
        var idW = b.getAttribute("data-guide-wa");
        var targetId = idC || idW;
        var found = global.UnifiedBridge.buildInviteBundle({}).find(function (x) { return x.id === targetId; });
        if (!found || !found.url) return ui().toast("Link Belum Siap", "Hubungkan URL GAS & Kunci Sinkron di Tata Kelola -> Cloud GAS.", "INFO");
        var payloadTxt = idC ? found.url : found.waText;
        var lblTxt = idC ? found.title : ("Pesan WA " + found.badge);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(payloadTxt).then(function () {
            ui().toast(lblTxt + " Disalin", "Tinggal tempel (Paste) dan kirim ke grup atau kontak penerima.", "CLOUD");
          }).catch(function () { ui().confirm("Salin " + lblTxt, payloadTxt, function () {}, "Tutup"); });
        } else {
          ui().confirm("Salin " + lblTxt, payloadTxt, function () {}, "Tutup");
        }
      });
    });
    root.querySelectorAll("[data-guide-portal]").forEach(function (b) {
      b.addEventListener("click", function () {
        var r = b.getAttribute("data-guide-portal");
        var pBtn = document.querySelector('[data-portal-id="' + r + '"]');
        if (pBtn) pBtn.click();
        else {
          var sec = document.getElementById("portal-akses");
          if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });
  };

  // =========================================================================
  // 50 COMPLETE CATALOG MENUS (100% WIRED TO LIVE WORKSPACES)
  // =========================================================================
  var ALL_MENUS = [
    { ico: "globe", name: "Multi-Bahasa & Kesehatan Data v3.1", cat: "Portal & Tata Kelola", badge: "PRO", isNew: true, desc: "Audit duplikat NIS/NISN/NIP, kontak kosong, bentrok jadwal, serta cetak laporan kesehatan data PDF.", ws: "governance", sub: "exec" },
    { ico: "palette", name: "Tema Sekolah & Eksekutif KPI", cat: "Portal & Tata Kelola", badge: "PRO", isNew: true, desc: "6 pilihan tema warna aksen sekolah yang sinkron dengan tampilan aplikasi & dokumen cetak.", ws: "governance", sub: "exec" },
    { ico: "shield", name: "Laporan Pimpinan & Audit Log", cat: "Portal & Tata Kelola", badge: "PRO", isNew: true, desc: "Rekap KPI lembaga, riwayat aktivitas Audit Log & tutup tahun pelajaran berkode verifikasi QR.", ws: "governance", sub: "pengumuman" },
    { ico: "clock", name: "Preset Bel Per Hari (Sen-Kam / Jumat / Sabtu)", cat: "Portal & Tata Kelola", badge: "PRO", isNew: true, desc: "Pisahkan tabel jam Senin–Kamis, Jumat pendek, Sabtu, Mode Ramadan & sekolah 5/6 hari.", ws: "waka", sub: "bel" },
    { ico: "cpu", name: "Auto-Solver Jadwal & Anti-Bentrok 3-Arah", cat: "Portal & Tata Kelola", badge: "PRO", isNew: true, desc: "Susun jadwal otomatis bebas bentrok sekali klik (lock slot) serta Edit/Impor aSc Timetables.", ws: "waka", sub: "solver" },
    { ico: "calendar", name: "Ekspor Excel .xlsx & SK Tugas JTM PDF", cat: "Portal & Tata Kelola", badge: "PRO", isNew: true, desc: "Unduh Matriks Jadwal Excel 4-Sheet (.xlsx) & cetak SK Pembagian Tugas Mengajar ber-QR.", ws: "waka", sub: "ekspor" },
    { ico: "shield", name: "Pusat Akses 5 Portal (PIN SHA-256)", cat: "Portal & Tata Kelola", badge: "5 Peran", isNew: false, desc: "Akses Admin, Kepala Sekolah, TAS/TU, Guru & Siswa/Ortu (NIS + Tgl Lahir).", href: "#portal-akses" },
    { ico: "search", name: "Pencarian Menu & Navigasi Cepat", cat: "Portal & Tata Kelola", badge: "Cepat", isNew: false, desc: "Filter instan seluruh 50 modul pembelajaran, asesmen, absensi & administrasi sekolah.", href: "#semua-menu" },
    { ico: "award", name: "E-Poin TATIB & Surat Panggilan Ortu", cat: "Kesiswaan & Wali", badge: "TATIB", isNew: true, desc: "Disiplin Positif (A1–B12), Grafik Harian/Bulanan/Semester, Surat Pernyataan & Laporan Akhir.", ws: "habits_wali", sub: "bk" },
    { ico: "mail", name: "E-Disposisi & Nomor Surat Otomatis", cat: "Operasional & TU", badge: "TU", isNew: true, desc: "Generator nomor surat keluar, Edit/Hapus surat & pelacakan disposisi surat masuk.", ws: "tu_ops", sub: "surat" },
    { ico: "refresh", name: "Validasi JTM (24–40 JP) & Guru Pengganti", cat: "Absensi Wajah & QR", badge: "JTM", isNew: false, desc: "Indikator hijau/kuning/merah beban JTM, deteksi guru izin & penugasan pengganti via WA.", ws: "waka", sub: "jtm" },
    { ico: "checkCircle", name: "Dasbor Kesiapan Akreditasi (8 SNP)", cat: "Portal & Tata Kelola", badge: "8 SNP", isNew: true, desc: "Hitung otomatis persentase bukti fisik lintas 8 Standar Nasional Pendidikan + PDF asesor.", ws: "governance", sub: "exec" },
    { ico: "lock", name: "Backup JSON & Enkripsi AES-256", cat: "Portal & Tata Kelola", badge: "AES-256", isNew: true, desc: "Ekspor/pulihkan seluruh database browser dalam JSON maupun file terenkripsi sandi.", ws: "governance", sub: "backup" },
    { ico: "image", name: "Kartu Laporan & Watermark PDF", cat: "Absensi Wajah & QR", badge: "Watermark", isNew: true, desc: "Dokumen cetak PDF A4 dilengkapi kop resmi sekolah, watermark & QR verifikasi keaslian.", ws: "habits_wali", sub: "wali" },
    { ico: "chart", name: "Dasbor Eksekutif & Tutup Tahun", cat: "Portal & Tata Kelola", badge: "Grafik", isNew: false, desc: "KPI pimpinan real-time, kas BOS & kunci arsip Tutup Tahun Pelajaran ber-QR.", ws: "governance", sub: "backup" },
    { ico: "megaphone", name: "Papan Pengumuman Sekolah", cat: "Portal & Tata Kelola", badge: "Publik", isNew: false, desc: "Terbitkan pengumuman sekolah yang langsung tampil untuk GTK, Siswa & Orang Tua.", ws: "governance", sub: "pengumuman" },
    { ico: "qr", name: "Cek Keaslian Surat & Dokumen QR", cat: "Portal & Tata Kelola", badge: "Publik", isNew: false, desc: "Validasi payload QR pada Berita Acara, Laporan Ortu, Surat & Kartu Pelajar.", href: "cek.html" },
    { ico: "building", name: "Profil Identitas & Kop Sekolah", cat: "Portal & Tata Kelola", badge: "Multi-Sekolah", isNew: false, desc: "Ubah nama sekolah, NPSN, alamat, logo, guru & kepala sekolah di seluruh aplikasi.", action: "school" },
    { ico: "camera", name: "Mode Kiosk Gerbang (QR + Suara TTS)", cat: "Absensi Wajah & QR", badge: "TTS Audio", isNew: true, desc: "Check-in cepat NIS/QR dengan deteksi keterlambatan & sapaan suara Bahasa Indonesia.", ws: "attendance", sub: "daily" },
    { ico: "table", name: "Matriks Absensi Tanggal 1–31 (CSV/PDF)", cat: "Absensi Wajah & QR", badge: "Matriks", isNew: false, desc: "Rekap kehadiran H/T/I/S/A per tanggal 1-31 siap cetak PDF & ekspor CSV.", ws: "attendance", sub: "matrix" },
    { ico: "send", name: "Izin & Sakit Online Orang Tua", cat: "Absensi Wajah & QR", badge: "Ortu", isNew: true, desc: "Pengajuan izin/sakit dari Portal Ortu yang langsung sinkron ke presensi saat disetujui.", ws: "attendance", sub: "leave" },
    { ico: "idCard", name: "Cetak Batch Kartu Pelajar & GTK QR", cat: "Absensi Wajah & QR", badge: "2x4 A4", isNew: false, desc: "Cetak massal kartu identitas QR ber-watermark siap potong ukuran A4.", ws: "students", sub: "main" },
    { ico: "message", name: "Notifikasi WA Ortu & Belum Hadir", cat: "Absensi Wajah & QR", badge: "1-Klik WA", isNew: false, desc: "Kirim laporan hadir atau daftar siswa belum hadir langsung ke WhatsApp.", ws: "attendance", sub: "matrix" },
    { ico: "calendar", name: "Jadwal Mengajar & Kalender Agenda", cat: "Absensi Wajah & QR", badge: "Agenda", isNew: false, desc: "Kalender interaktif 1 bulan + pencatatan agenda mengajar & pengumuman.", href: "#agenda" },
    { ico: "sparkles", name: "Studio RPP+ Deep Learning", cat: "Pembelajaran & AI", badge: "RPP+", isNew: false, desc: "Susun Modul Ajar (Memahami-Mengaplikasi-Merefleksi), cetak PDF A4 & ekspor Word.", ws: "rpp", sub: "editor" },
    { ico: "book", name: "Studio LKPD Pro+ Bergambar Tema", cat: "Pembelajaran & AI", badge: "LKPD", isNew: false, desc: "Template LKPD visual pembelajaran mendalam lengkap dengan lembar jawaban siswa.", ws: "rpp", sub: "editor" },
    { ico: "zap", name: "Generator 7 Perangkat Ajar", cat: "Pembelajaran & AI", badge: "7 Modul", isNew: false, desc: "Buat RPP+, CP/ATP, LKPD, Asesmen, Prosem, Kokurikuler & Jurnal dalam satu studio.", ws: "rpp", sub: "editor" },
    { ico: "book", name: "Bank CP BSKAP No. 046/H/KR/2025", cat: "Pembelajaran & AI", badge: "Offline", isNew: false, desc: "Referensi CP resmi Fase Fondasi hingga Fase F siap pakai langsung ke RPP+.", ws: "rpp", sub: "cpbank" },
    { ico: "code", name: "Studio KKA (127/P/2025)", cat: "Pembelajaran & AI", badge: "Koding & AI", isNew: false, desc: "Modul ajar Koding & Kecerdasan Artifisial sesuai Kepmendikdasmen terbaru.", ws: "rpp", sub: "cpbank" },
    { ico: "presentation", name: "Slide Presentasi Kelas 16:9 PDF", cat: "Pembelajaran & AI", badge: "Proyektor", isNew: false, desc: "Konversi perangkat ajar menjadi slide presentasi lanskap 16:9 siap tampil.", ws: "rpp", sub: "koleksi" },
    { ico: "folder", name: "Bundel Supervisi Akademik PDF", cat: "Pembelajaran & AI", badge: "Supervisi", isNew: false, desc: "Kompilasi perangkat ajar, nilai, kehadiran & refleksi ke satu laporan supervisi PDF.", ws: "rpp", sub: "koleksi" },
    { ico: "fileCheck", name: "Koreksi LJK Pintar & Template A4", cat: "Asesmen, LJK & CBT", badge: "LJK", isNew: false, desc: "Koreksi otomatis lembar jawaban PG sesuai kunci, cetak LJK kosong & sinkron ke SAS.", ws: "gradebook", sub: "ljk" },
    { ico: "trending", name: "Analisis Butir, Remedial & Pengayaan", cat: "Asesmen, LJK & CBT", badge: "MAX Rule", isNew: false, desc: "Identifikasi siswa remedial & pengayaan serta cetak laporan sesuai Kemendikdasmen.", ws: "gradebook", sub: "ljk" },
    { ico: "monitor", name: "Ujian Online CBT (Anti-Curang)", cat: "Asesmen, LJK & CBT", badge: "CBT", isNew: false, desc: "Portal ujian layar penuh, timer, acak soal/opsi, deteksi pindah tab & hasil JSON/WA.", href: "ujian.html" },
    { ico: "sliders", name: "Buku Nilai KKTP & Katrol 5 Metode", cat: "Asesmen, LJK & CBT", badge: "Katrol", isNew: false, desc: "Multi-kolom berbobot dinamis, 5 metode katrol transparan & cetak Berita Acara PDF.", ws: "gradebook", sub: "katrol" },
    { ico: "checkCircle", name: "Nilai Harian (Formatif) Multi-Sesi", cat: "Asesmen, LJK & CBT", badge: "Formatif", isNew: false, desc: "Catat nilai kuis/tugas/UH harian per siswa lalu sinkron 1-klik ke kolom Formatif.", ws: "gradebook", sub: "harian" },
    { ico: "help", name: "Bank Soal HOTS & Paket .cbt.json", cat: "Asesmen, LJK & CBT", badge: "Quizizz", isNew: false, desc: "Buat soal HOTS, kirim langsung ke ujian.html atau ekspor CSV format Quizizz.", ws: "questionbank", sub: "main" },
    { ico: "sparkles", name: "e-Rapor AI (Narasi & Leger Kelas)", cat: "Asesmen, LJK & CBT", badge: "Otomatis", isNew: false, desc: "Susun kalimat deskripsi capaian kompetensi & ekspor CSV siap salin ke e-Rapor.", ws: "habits_wali", sub: "wali" },
    { ico: "users", name: "Daftar Siswa & Buku Induk (CSV)", cat: "Kesiswaan & Wali", badge: "Sinkron", isNew: false, desc: "Kelola siswa PPDB/Aktif/Mutasi dengan impor CSV yang langsung sinkron lintas modul.", ws: "students", sub: "main" },
    { ico: "sprout", name: "Jurnal 7 Kebiasaan Anak Hebat", cat: "Kesiswaan & Wali", badge: "Karakter", isNew: false, desc: "Ceklis 7 Kebiasaan harian siswa terhubung dengan persentase rapor wali kelas.", ws: "habits_wali", sub: "habits" },
    { ico: "users", name: "Dasbor Wali Kelas & Early Warning", cat: "Kesiswaan & Wali", badge: "Wali", isNew: false, desc: "Deteksi dini kehadiran < 85% atau nilai < KKTP serta kirim laporan WA orang tua.", ws: "habits_wali", sub: "wali" },
    { ico: "zap", name: "Alat Kelas (Spin Wheel, Kelompok & Timer)", cat: "Kesiswaan & Wali", badge: "Interaktif", isNew: false, desc: "Roda undian siswa tanpa pengulangan, pembagi kelompok nilai berimbang & timer kelas.", ws: "toolkit", sub: "wheel" },
    { ico: "briefcase", name: "Data GTK, Wali Kelas & Sarpras", cat: "Operasional & TU", badge: "GTK & TU", isNew: false, desc: "Direktori guru/tendik, penetapan wali kelas aktif & inventaris sarpras sekolah.", ws: "tu_ops", sub: "gtk" },
    { ico: "wallet", name: "Keuangan Kas BOS, Kuitansi & Surat Resmi", cat: "Operasional & TU", badge: "BOS/BKU", isNew: false, desc: "Buku Kas Umum BOS, cetak kuitansi terbilang otomatis & 4 template surat resmi PDF.", ws: "tu_ops", sub: "bos" },
    { ico: "book", name: "Pustaka BIN & Lintas Mapel DL (57 File)", cat: "Pembelajaran & AI", badge: "BARU", isNew: true, desc: "Bank 57 Modul Ajar & ATP Deep Learning: Bahasa Indonesia (33), Matematika, IPA, IPS, Pancasila, B. Inggris & KKA.", ws: "rpp", sub: "bin" },
    { ico: "camera", name: "Scanner LJK OMR Kamera & Analisis KR-20", cat: "Asesmen, LJK & CBT", badge: "BARU", isNew: true, desc: "Pindai LJK via kamera (warp 1132x1600 Otsu), analisis KR-20/TK/DP & sinkron ke nilai SAS.", ws: "gradebook", sub: "omr" },
    { ico: "printer", name: "Cetak Label (18/Hal) & Tanda Terima Rapor", cat: "Kesiswaan & Wali", badge: "BARU", isNew: true, desc: "Cetak label sampul rapor F4/A4 & daftar tanda terima rapor zig-zag L/P langsung dari Buku Induk.", ws: "habits_wali", sub: "labelrapor" },
    { ico: "cloud", name: "Cloud Google Apps Script & Sinkron Otomatis", cat: "Portal & Tata Kelola", badge: "BARU", isNew: true, desc: "Sinkron otomatis SimStore <-> Cloud GAS (SimProSnapshots), sync LJK OMR, rekap kepsek & AI Gemini.", ws: "governance", sub: "cloud" },
    { ico: "sparkles", name: "Navigasi Dock Bar & Drawer Menu Cepat", cat: "Kesiswaan & Wali", badge: "UI Kit", isNew: true, desc: "Bilah navigasi 5 tombol (Beranda, Jurnal, Nilai, Scan LJK, Lainnya) persisten di semua perangkat dengan drawer menu lengkap.", ws: "toolkit", sub: "phosphor" },
    { ico: "folder", name: "Impor Perangkat Ajar Semua Mapel (PDF/DOCX/Excel)", cat: "Pembelajaran & AI", badge: "BARU", isNew: true, desc: "Impor & satukan ATP, CP, KKTP, Prota, Promes, Modul Ajar & LKPD semua mapel standar Kemendikdasmen (PDF, Word .docx, Excel .xlsx/.csv).", ws: "rpp", sub: "impor" },
    { ico: "wallet", name: "Laporan PIP, Berkas Dinas & SK Aktivasi SimPel", cat: "Operasional & TU", badge: "BARU", isNew: true, desc: "Integrasi 28. LAPORAN PIP: pembukuan dana Anti-Monev, 4 foto pencairan/nota/barang, KTP Ayah & Ibu (atas-bawah), KK, Akta Lahir & ekspor PDF/DOCX/XLSX.", ws: "tu_ops", sub: "pip" },
    { ico: "book", name: "SiAdmin BI SMP (Administrasi Bahasa Indonesia DL)", cat: "Portal & Tata Kelola", badge: "TERHUBUNG", isNew: true, desc: "Akses bolak-balik ke aplikasi khusus Guru Bahasa Indonesia SMP (33 Perangkat DL, Jurnal, LJK, LKPD QR & Sync 2-Arah GAS).", href: "https://siadmin-bi-smp.vercel.app/" }
  ];

  function mountEcosystemVersionPanel(hostEl) {
    if (!hostEl) return;
    var S = global.SimStore;
    var escEco = (S && typeof S.esc === "function") ? S.esc : function (v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
    var defaultManifest = {
      master: { expectedEngineVersion: "1.1.0", expectedPipVersion: "1.12.4" },
      apps: [
        { id: "sim-sekolah-pro", name: "SIM Sekolah Pro (Induk)", role: "Master & Portal Utama", repoUrl: "https://github.com/ilyas6908/sim-sekolah-pro", url: "https://sim-sekolah-pro.vercel.app/", versionUrl: "https://sim-sekolah-pro.vercel.app/version.json", expectedField: "version" },
        { id: "sim-pip-embedded", name: "SIM-PIP Terpadu (/pip/)", role: "Modul PIP di SIM Utama", repoUrl: "https://github.com/ilyas6908/sim-sekolah-pro/tree/main/pip", url: "https://sim-sekolah-pro.vercel.app/pip/", versionUrl: "https://sim-sekolah-pro.vercel.app/pip/version.json", expectedField: "pipVersion" },
        { id: "smartedu-one", name: "26. SmartEdu One", role: "Platform Evaluasi & Perangkat Ajar", repoUrl: "https://github.com/ilyas6908/26.SmartEdu-Claude-Antigravity-Pak-Ilyas", url: "https://smartedu-one-three.vercel.app/", versionUrl: "https://smartedu-one-three.vercel.app/version.json", expectedField: "engineVersion" },
        { id: "sim-pip-standalone", name: "SIM-PIP SMPN 1 Gondang", role: "Aplikasi Laporan PIP Mandiri", repoUrl: "https://github.com/ilyas6908/28.-LAPORAN-PIP-SMPN-1-GONDANG", url: "https://sim-pip-smpn1-gondang.vercel.app/", versionUrl: "https://sim-pip-smpn1-gondang.vercel.app/version.json", expectedField: "pipVersion" },
        { id: "siadmin-bi-smp", name: "34. SiAdmin BI SMP", role: "Administrasi Bahasa Indonesia DL & LJK", repoUrl: "https://github.com/ilyas6908/34.-SiAdmin-BI-SMP", url: "https://siadmin-bi-smp.vercel.app/", versionUrl: "https://siadmin-bi-smp.vercel.app/version.json", expectedField: "version" }
      ]
    };

    function renderSkeleton(statusText) {
      hostEl.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<div><h4 style="margin-bottom:2px;">Status Versi Ekosistem (4 Aplikasi Terpadu)</h4>' +
        '<p class="muted-note" style="margin:0;">Memantau versi live <strong>SIM Sekolah Pro</strong>, <strong>26. SmartEdu One</strong>, <strong>SIM-PIP SMPN 1 Gondang</strong>, dan <strong>34. SiAdmin BI SMP</strong>. ' + S.esc(statusText || "") + '</p></div>' +
        '<button type="button" class="btn-primary btn-sm" id="btnEcoRefresh">Cek Ulang Sekarang</button>' +
        '</div>' +
        '<div id="ecoCardsGrid" class="grid-2" style="margin-bottom:10px;">' +
        '<div class="sub-card" style="font-size:0.8rem;color:var(--text-muted);">Memeriksa versi live aplikasi...</div>' +
        '</div>' +
        '<div class="sub-card" style="font-size:0.78rem;line-height:1.5;">' +
        '<strong>Cara Update Kode Otomatis (Aman Tanpa Token di Browser):</strong><br/>' +
        '1) <strong>1-Klik Lokal:</strong> jalankan <code>scripts\\sync-ecosystem.ps1</code> (tersedia mode <code>-DryRun</code>) untuk menyalin modul bersama, menjalankan <code>verify_pro.js</code>, push GitHub &amp; deploy Vercel.<br/>' +
        '2) <strong>Otomatis Cloud (GitHub Actions):</strong> simpan PAT fine-grained di <em>GitHub Secrets</em> repo ini dengan nama <code>ECOSYSTEM_SYNC_TOKEN</code>. File privat <code>seed-data.js</code> selalu diblokir otomatis dari sinkronisasi.' +
        '</div>';
      var rBtn = hostEl.querySelector("#btnEcoRefresh");
      if (rBtn) rBtn.addEventListener("click", function () { checkLive(); });
    }

    function checkLive() {
      var grid = hostEl.querySelector("#ecoCardsGrid");
      if (grid) grid.innerHTML = '<div class="sub-card" style="font-size:0.8rem;color:var(--text-muted);">Menghubungi endpoint version.json...</div>';
      var fetchManifest = (typeof fetch === "function")
        ? fetch("ecosystem.json?t=" + Date.now(), { cache: "no-store" })
            .then(function (r) { return r.ok ? r.json() : defaultManifest; })
            .catch(function () { return defaultManifest; })
        : Promise.resolve(defaultManifest);

      fetchManifest.then(function (manifest) {
        var apps = (manifest && Array.isArray(manifest.apps) && manifest.apps.length) ? manifest.apps : defaultManifest.apps;
        var master = (manifest && manifest.master) || defaultManifest.master;
        return Promise.all(apps.map(function (app) {
          if (typeof fetch !== "function") return Promise.resolve({ app: app, ok: false, err: "Offline" });
          return fetch(app.versionUrl + "?t=" + Date.now(), { cache: "no-store" })
            .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
            .then(function (data) { return { app: app, ok: true, data: data }; })
            .catch(function (e) { return { app: app, ok: false, err: (e && e.message) || "Tidak terjangkau" }; });
        })).then(function (results) {
          var hostGrid = hostEl.querySelector("#ecoCardsGrid");
          if (!hostGrid) return;
          hostGrid.innerHTML = results.map(function (res) {
            var a = res.app;
            var badgeCls = "badge-warn";
            var badgeTxt = "Offline / Cek Koneksi";
            var verLine = "-";
            if (res.ok && res.data) {
              var d = res.data;
              if (a.expectedField === "engineVersion") {
                var engOk = String(d.engineVersion || "") === String(master.expectedEngineVersion || "");
                badgeCls = engOk ? "badge-ok" : "badge-warn";
                badgeTxt = engOk ? "Tersinkron ✓" : "Perlu Update";
                verLine = "SW v" + S.esc(d.version || d.swVersion || "-") + " • Engine v" + S.esc(d.engineVersion || "-");
              } else if (a.expectedField === "pipVersion") {
                var pipOk = String(d.version || "") === String(master.expectedPipVersion || "");
                badgeCls = pipOk ? "badge-ok" : "badge-warn";
                badgeTxt = pipOk ? "Tersinkron ✓" : "Perlu Update";
                verLine = "v" + S.esc(d.version || "-") + (d.releasedAt ? " (" + S.esc(d.releasedAt) + ")" : "");
              } else {
                badgeCls = "badge-ok";
                badgeTxt = "Aktif ✓";
                verLine = "v" + S.esc(d.version || "-") + (d.build ? " • Build " + S.esc(d.build) : "");
              }
            }
            return '<div class="sub-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:8px;">' +
              '<div>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
              '<strong style="font-size:0.88rem;">' + S.esc(a.name) + '</strong>' +
              '<span class="badge ' + badgeCls + '">' + S.esc(badgeTxt) + '</span>' +
              '</div>' +
              '<div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:3px;">' + S.esc(a.role) + '</div>' +
              '<div style="font-size:0.78rem;"><strong>Versi Live:</strong> <code>' + verLine + '</code>' + (!res.ok ? (' <span style="color:var(--warn);">(' + S.esc(res.err) + ')</span>') : '') + '</div>' +
              '</div>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<a class="btn-outline btn-sm" href="' + S.esc((a.id === "siadmin-bi-smp" && global.UnifiedBridge && typeof global.UnifiedBridge.getSiAdminAutoConnectUrl === "function") ? global.UnifiedBridge.getSiAdminAutoConnectUrl() : a.url) + '" target="_blank" rel="noopener">Buka Web ↗</a>' +
              '<a class="btn-outline btn-sm" href="' + S.esc(a.repoUrl) + '" target="_blank" rel="noopener">GitHub ↗</a>' +
              '</div></div>';
          }).join("");
        });
      });
    }

    renderSkeleton("Terakhir dicek: " + new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }));
    checkLive();
  }

  OpsModules.mountEcosystemVersionPanel = mountEcosystemVersionPanel;
  global.SimMountEcosystemPanel = mountEcosystemVersionPanel;

  OpsModules.ALL_MENUS = ALL_MENUS;
  global.SimOpsModules = OpsModules;
})(window);
