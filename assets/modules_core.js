(function (global) {
  "use strict";

  function getStore() { return global.SimStore; }
  function ico(n, s) { return global.SimIcons ? global.SimIcons.get(n, s || 16) : ""; }
  function ui() {
    return global.SimUI || {
      toast: function (t, m) { if (typeof alert === "function") alert(t + (m ? "\n" + m : "")); },
      confirm: function (t, m, cb) { if (typeof confirm !== "function" || confirm(m || t)) cb(); },
      openEditModal: null
    };
  }

  var CoreModules = {};

  // =========================================================================
  // 1. STUDIO RPP+, LKPD PRO+, CP BANK, KKA & SLIDE 16:9
  // =========================================================================
  CoreModules.rpp = function (root, ctx) {
    var S = getStore();
    var st = S.getState();
    var sub = ctx.subTab || "editor";
    var canEditRpp = typeof S.canRole === "function" ? S.canRole("manageRpp") : true;
    var roleLbl = S.roleDisplayLabel ? S.roleDisplayLabel() : "Peran";
    if (!canEditRpp && (sub === "editor" || sub === "impor")) {
      sub = "koleksi";
    }
    var editingId = canEditRpp ? (ctx.editingId || null) : null;
    var activeDoc = st.documents.find(function (d) { return d.id === editingId; }) || null;

    var totalDlCount = ((global.BIN_DL_SEED && global.BIN_DL_SEED.length) || 33) + ((global.CROSS_MAPEL_DL_SEED && global.CROSS_MAPEL_DL_SEED.length) || 0);
    var customDlDocs = [];
    if (global.BinDeepLearningModule && typeof global.BinDeepLearningModule.queryDocuments === "function") {
      try {
        var dlSummary = global.BinDeepLearningModule.queryDocuments({ scope: "simpro_default", page: 1, limit: 500 });
        if (dlSummary && dlSummary.stats) totalDlCount = dlSummary.stats.totalAll;
        customDlDocs = (dlSummary && dlSummary.items || []).filter(function (x) { return x && (x._status === "custom" || x._status === "edited"); });
      } catch (e) {}
    }
    var html = '<div class="ws-subtabs">' +
      (canEditRpp ? '<button type="button" class="ws-subtab ' + (sub === "editor" ? "is-active" : "") + '" data-sub="editor">Studio RPP+ / LKPD / KKA</button>' : '') +
      '<button type="button" class="ws-subtab ' + (sub === "bin" ? "is-active" : "") + '" data-sub="bin">Bank Perangkat Semua Mapel (' + totalDlCount + ')</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "sampul" ? "is-active" : "") + '" data-sub="sampul">Template Sampul (1–6)</button>' +
      (canEditRpp ? '<button type="button" class="ws-subtab ' + (sub === "impor" ? "is-active" : "") + '" data-sub="impor">Impor PDF / Excel</button>' : '') +
      '<button type="button" class="ws-subtab ' + (sub === "cpbank" ? "is-active" : "") + '" data-sub="cpbank">Bank CP BSKAP 046/2025 (' + S.CP_BANK.length + ')</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "koleksi" ? "is-active" : "") + '" data-sub="koleksi">Koleksi &amp; Supervisi (' + (st.documents.length + customDlDocs.length) + ')</button>' +
      '</div>' +
      (!canEditRpp ? '<div class="sub-card" data-authority-banner="1" style="margin-bottom:12px;border-color:var(--accent);background:color-mix(in srgb,var(--accent) 8%,transparent);font-size:0.82rem;"><strong>Mode Supervisi / Baca (' + S.esc(roleLbl) + '):</strong> Penyusunan, edit &amp; hapus RPP/Perangkat Ajar dikelola oleh Guru &amp; Admin. Anda tetap dapat meninjau koleksi &amp; mencetak Bundel Supervisi PDF.</div>' : '');

    if (sub === "bin") {
      html += '<div id="binDlMountHost"><div class="sub-card">Menyiapkan Pustaka Modul Ajar &amp; ATP Deep Learning Lintas Mapel...</div></div>';
    } else if (sub === "sampul") {
      html += '<div id="coverStudioHost"><div class="sub-card">Menyiapkan Studio Template Sampul Perangkat Ajar (Template 1–6)...</div></div>';
    } else if (sub === "impor") {
      html += '<div id="rppImporHost"></div>' +
        '<div class="panel-card" style="margin-top:14px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<div><strong>Perangkat Ajar Hasil Impor / Kustom Guru (' + customDlDocs.length + ')</strong>' +
        '<div style="font-size:0.78rem;color:var(--text-muted);">Semua ATP, CP, KKTP, Prota, Promes &amp; Modul Ajar terkumpul &amp; tersinkron bersama Bank Modul Deep Learning.</div></div>' +
        '<button type="button" class="btn-outline btn-sm" id="btnViewAllBankFromImpor">Buka di Bank Perangkat (' + totalDlCount + ')</button>' +
        '</div>' +
        (customDlDocs.length
          ? '<div class="grid-2">' + customDlDocs.slice(0, 12).map(function (d) {
              return '<div class="sub-card">' +
                '<div style="display:flex;justify-content:space-between;gap:6px;"><span class="badge">' + S.esc(d.mapel || "-") + ' • ' + S.esc(d.jenisDokumen || "-") + '</span><code>' + S.esc(d.kodeDokumen) + '</code></div>' +
                '<div style="font-weight:700;margin:4px 0 2px;">' + S.esc(d.judul) + '</div>' +
                '<div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:6px;">Kelas ' + S.esc(d.kelas) + ' • ' + S.esc(d.alokasiWaktu || "-") + '</div>' +
                '<div class="action-row"><button type="button" class="btn-outline btn-sm" data-imp-open="bin">Lihat di Bank</button><button type="button" class="btn-danger btn-sm" data-imp-del="' + S.esc(d.kodeDokumen) + '">Hapus</button></div>' +
                '</div>';
            }).join("") + '</div>'
          : '<div class="sub-card" style="font-size:0.82rem;color:var(--text-muted);">Belum ada file PDF/DOCX/Excel yang diimpor. Unggah file perangkat ajar Anda di panel atas agar semua perangkat terkumpul dalam satu aplikasi.</div>') +
        '</div>';
    } else if (sub === "cpbank") {
      html += '<div class="sub-card" style="margin-bottom:12px;">' +
        '<strong>Bank Capaian Pembelajaran Resmi (BSKAP No. 046/H/KR/2025 &amp; KKA 127/P/2025)</strong>' +
        '<p style="font-size:0.82rem;color:var(--text-muted);margin-top:3px;">Pilih salah satu CP di bawah untuk langsung mengisi rancangan Modul Ajar / RPP+ Anda.</p>' +
        '</div>' +
        '<div class="grid-2">' +
        S.CP_BANK.map(function (c) {
          return '<div class="panel-card">' +
            '<span class="badge">' + S.esc(c.fase) + '</span>' +
            '<h4 style="margin:6px 0 4px;">' + S.esc(c.mapel) + '</h4>' +
            '<p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px;">' + S.esc(c.cp) + '</p>' +
            '<button type="button" class="btn-outline btn-sm" data-use-cp="' + S.esc(c.id) + '">' + ico("zap", 14) + ' Gunakan ke Studio RPP+</button>' +
            '</div>';
        }).join("") +
        '</div>';
    } else if (sub === "koleksi") {
      html += '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">' +
        '<button type="button" class="btn-primary btn-sm" id="btnNewDoc">' + ico("plus", 14) + ' Buat Perangkat Baru</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnGoImporKoleksi">' + ico("upload", 14) + ' Impor PDF / Excel</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnSupervisiBundle">' + ico("printer", 14) + ' Cetak Bundel Supervisi PDF</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnAuditExportPdf">' + ico("fileCheck", 14) + ' Rekap Audit PDF</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnAuditExportXlsx">' + ico("download", 14) + ' Rekap Audit Excel</button>' +
        '<label style="display:inline-flex;align-items:center;gap:5px;font-size:0.78rem;margin:0;cursor:pointer;"><input type="checkbox" id="chkCoverBundle" checked /> Sertakan Sampul di Hal. 1</label>' +
        '</div>';
      var audFilter = ctx.auditFilter || "all";
      var scoredDocs = st.documents.map(function (d) {
        var aud = (global.SimModulAiFree && typeof global.SimModulAiFree.auditDraft === "function") ? global.SimModulAiFree.auditDraft(d) : null;
        return { doc: d, aud: aud };
      });
      var readyCnt = scoredDocs.filter(function (x) { return x.aud && x.aud.score >= 85; }).length;
      var needCnt = scoredDocs.filter(function (x) { return x.aud && x.aud.score < 85; }).length;
      if (st.documents.length) {
        html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;align-items:center;">' +
          '<button type="button" class="ws-subtab ' + (audFilter === "all" ? "is-active" : "") + '" data-aud-flt="all">Semua (' + scoredDocs.length + ')</button>' +
          '<button type="button" class="ws-subtab ' + (audFilter === "need" ? "is-active" : "") + '" data-aud-flt="need">Perlu Revisi &lt;85 (' + needCnt + ')</button>' +
          '<button type="button" class="ws-subtab ' + (audFilter === "ready" ? "is-active" : "") + '" data-aud-flt="ready">Siap Cetak ≥85 (' + readyCnt + ')</button>' +
          '<button type="button" class="ws-subtab ' + (audFilter === "top" ? "is-active" : "") + '" data-aud-flt="top">Urutkan Skor Tertinggi</button>' +
          '</div>';
      }
      var visibleDocs = scoredDocs.slice();
      if (audFilter === "need") visibleDocs = visibleDocs.filter(function (x) { return !x.aud || x.aud.score < 85; });
      else if (audFilter === "ready") visibleDocs = visibleDocs.filter(function (x) { return x.aud && x.aud.score >= 85; });
      else if (audFilter === "top") visibleDocs.sort(function (a, b) { return ((b.aud && b.aud.score) || 0) - ((a.aud && a.aud.score) || 0); });
      if (customDlDocs.length) {
        html += '<div class="sub-card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<span>Terdapat <strong>' + customDlDocs.length + ' perangkat impor/kustom</strong> lintas mapel di Bank Perangkat Semua Mapel.</span>' +
          '<button type="button" class="btn-outline btn-sm" data-sub="bin">Buka Bank Perangkat</button></div>';
      }
      if (!st.documents.length && !customDlDocs.length) {
        html += '<div class="sub-card">Belum ada perangkat ajar tersimpan. Buat di tab Studio RPP+, Impor PDF/DOCX/Excel, atau buka Bank Perangkat Semua Mapel.</div>';
      } else if (!st.documents.length) {
        html += '<div class="sub-card">Belum ada draf Studio RPP+; seluruh perangkat impor tersimpan aman di tab Bank Perangkat Semua Mapel &amp; ikut tercetak di Bundel Supervisi PDF.</div>';
      } else if (!visibleDocs.length) {
        html += '<div class="sub-card">Tidak ada modul pada filter audit ini. Pilih <strong>Semua</strong> untuk melihat seluruh koleksi.</div>';
      } else {
        html += '<div class="grid-2">' +
          visibleDocs.map(function (entry) {
            var d = entry.doc, aud = entry.aud;
            var audBadge = aud ? '<span class="badge" title="' + S.esc(aud.status) + '" style="background:' + aud.color + '22;color:' + aud.color + ';border:1px solid ' + aud.color + '66;font-weight:800;">Audit ' + aud.score + '/100</span>' : '';
            return '<div class="panel-card">' +
              '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<span style="display:inline-flex;gap:5px;align-items:center;flex-wrap:wrap;"><span class="badge">' + S.esc(d.type) + '</span>' + audBadge + '</span>' +
              '<span style="font-size:0.75rem;color:var(--text-muted);">' + S.esc(d.createdAt || "") + '</span>' +
              '</div>' +
              '<h4 style="margin:6px 0 4px;">' + S.esc(d.title) + '</h4>' +
              '<p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px;">' + S.esc(d.subject) + ' • ' + S.esc(d.className) + ' • ' + S.esc(d.duration) + '</p>' +
              '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
              '<button type="button" class="btn-outline btn-sm" data-edit-doc="' + S.esc(d.id) + '">Sunting</button>' +
              '<button type="button" class="btn-outline btn-sm" data-dup-doc="' + S.esc(d.id) + '">Duplikasi</button>' +
              '<button type="button" class="btn-outline btn-sm" data-print-doc="' + S.esc(d.id) + '">' + ico("printer", 13) + ' PDF</button>' +
              '<button type="button" class="btn-outline btn-sm" data-slide-doc="' + S.esc(d.id) + '">' + ico("presentation", 13) + ' Slide 16:9</button>' +
              '<button type="button" class="btn-outline btn-sm" data-word-doc="' + S.esc(d.id) + '">Word</button>' +
              '<button type="button" class="btn-danger btn-sm" data-del-doc="' + S.esc(d.id) + '">Hapus</button>' +
              '</div></div>';
          }).join("") +
          '</div>';
      }
    } else {
      var seed = activeDoc || (ctx.cpDraft || {
        type: "MODUL_AJAR",
        title: "RPP+ Deep Learning Terstruktur",
        fase: "Fase D (SMP 7-9)",
        subject: st.school.defaultSubject || "IPA",
        className: "VII-A",
        duration: "2 x 40 Menit",
        objectives: "",
        steps: "",
        assessment: ""
      });
      var lowDrafts = (global.SimModulAiFree && typeof global.SimModulAiFree.auditDraft === "function")
        ? st.documents.filter(function (x) { return global.SimModulAiFree.auditDraft(x).score < 65; })
        : [];
      if (lowDrafts.length) {
        html += '<div class="sub-card" style="margin-bottom:10px;border-color:#ef4444;background:rgba(239,68,68,.08);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<span style="font-size:0.82rem;"><strong>⚠ Pengingat Audit Modul:</strong> Ada <strong>' + lowDrafts.length + ' draf modul</strong> ber-skor <strong>&lt; 65/100</strong> (' + S.esc(lowDrafts[0].title) + (lowDrafts.length > 1 ? ', dkk.' : '') + ').</span>' +
          '<button type="button" class="btn-primary btn-sm" id="btnAlertPolishRpp" data-polish-id="' + S.esc(lowDrafts[0].id) + '">Audit &amp; Poles Sekarang</button>' +
          '</div>';
      }
      html += '<form id="rppForm" class="panel-card">' +
        '<div class="grid-3">' +
        '<div class="field-group"><label class="field-label">Jenis Perangkat (7 Modul + KKA)</label>' +
        '<select id="rppType" class="select">' +
        ["MODUL_AJAR", "LKPD", "CP_TP_ATP", "ASESMEN", "PROSEM_PROTA", "KOKURIKULER", "JURNAL_REFLEKSI", "MODUL_KKA"].map(function (t) {
          return '<option value="' + t + '" ' + (seed.type === t ? "selected" : "") + '>' + t.replace(/_/g, " ") + '</option>';
        }).join("") +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">Fase / Jenjang</label>' +
        '<input id="rppFase" class="input" value="' + S.esc(seed.fase || "Fase D (SMP 7-9)") + '" required /></div>' +
        '<div class="field-group"><label class="field-label">Mata Pelajaran</label>' +
        '<input id="rppSubject" class="input" value="' + S.esc(seed.subject || "") + '" required /></div>' +
        '</div>' +
        '<div class="grid-3">' +
        '<div class="field-group"><label class="field-label">Judul / Topik Utama</label>' +
        '<input id="rppTitle" class="input" value="' + S.esc(seed.title || "") + '" required /></div>' +
        '<div class="field-group"><label class="field-label">Kelas</label>' +
        '<input id="rppClass" class="input" value="' + S.esc(seed.className || "VII-A") + '" /></div>' +
        '<div class="field-group"><label class="field-label">Alokasi Waktu</label>' +
        '<input id="rppDuration" class="input" value="' + S.esc(seed.duration || "2 x 40 Menit") + '" /></div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">' +
        '<button type="button" class="btn-outline btn-sm" id="btnAutoTemplateRpp">' + ico("sparkles", 14) + ' Isi Kerangka Deep Learning Otomatis</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnAiPromptFree">' + ico("sparkles", 14) + ' Prompt AI Gratis (0 Token)</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnModulTemplates">' + ico("book", 14) + ' Pustaka Template JSON</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnAuditModul">' + ico("fileCheck", 14) + ' Audit Kualitas Modul</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnAutoLkpdSvg">' + ico("image", 14) + ' Sisipkan Template LKPD Pro+ / KKA</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnGoImporRpp">' + ico("upload", 14) + ' Impor PDF / Excel</button>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">Tujuan Pembelajaran (TP) &amp; 8 Dimensi Profil Lulusan</label>' +
        '<textarea id="rppObjectives" class="textarea" rows="2" placeholder="Peserta didik mampu...">' + S.esc(seed.objectives || "") + '</textarea></div>' +
        '<div class="field-group"><label class="field-label">Langkah Pembelajaran Mendalam (Memahami • Mengaplikasi • Merefleksi)</label>' +
        '<textarea id="rppSteps" class="textarea" rows="4" placeholder="1. Awal ... 2. Memahami ... 3. Mengaplikasi ... 4. Merefleksi ...">' + S.esc(seed.steps || "") + '</textarea></div>' +
        '<div class="field-group"><label class="field-label">Asesmen Formatif/Sumatif &amp; Rubrik KKTP</label>' +
        '<textarea id="rppAssessment" class="textarea" rows="2" placeholder="Observasi proses, rubrik produk, tes lisan/tulis...">' + S.esc(seed.assessment || "") + '</textarea></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        '<button type="submit" class="btn-primary">' + ico("fileCheck", 15) + ' Simpan ke Koleksi</button>' +
        '<button type="button" class="btn-outline" id="btnPrintCurrentRpp">' + ico("printer", 15) + ' Pratinjau &amp; Cetak PDF A4</button>' +
        '<button type="button" class="btn-outline" id="btnWordCurrentRpp">' + ico("download", 15) + ' Ekspor Word (.doc)</button>' +
        '<button type="button" class="btn-outline" id="btnSlideCurrentRpp">' + ico("presentation", 15) + ' Slide Presentasi 16:9</button>' +
        '</div></form>';
    }

    root.innerHTML = html;

    if (!canEditRpp) {
      root.querySelectorAll("#btnNewDoc, #btnGoImporKoleksi, [data-edit-doc], [data-dup-doc], [data-del-doc], [data-imp-del], [data-use-cp]").forEach(function (el) {
        el.style.display = "none";
        el.disabled = true;
      });
    }

    root.querySelectorAll("[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-sub")); });
    });
    root.querySelector("#btnAlphaStreakCheck")?.addEventListener("click", function () {
      if (global.SimMenuAddons && typeof global.SimMenuAddons.openAlphaStreakModal === "function") {
        global.SimMenuAddons.openAlphaStreakModal();
      }
    });

    if (sub === "bin" && global.UnifiedBridge) {
      global.UnifiedBridge.mountBinLibrary(root.querySelector("#binDlMountHost"));
    }
    if (sub === "sampul" && global.SimCoverTemplates && typeof global.SimCoverTemplates.mountCoverStudio === "function") {
      global.SimCoverTemplates.mountCoverStudio(root.querySelector("#coverStudioHost"), {
        toast: function (t, m) { ui().toast(t, m, "SAMPUL"); }
      });
    }
    if (sub === "impor" && global.SimPerangkatImporter) {
      global.SimPerangkatImporter.renderInlinePanel(root.querySelector("#rppImporHost"), {
        scope: "simpro_default",
        sch: st.school,
        onSaved: function () { ctx.render(); }
      });
      var btnViewBank = root.querySelector("#btnViewAllBankFromImpor");
      if (btnViewBank) btnViewBank.addEventListener("click", function () { ctx.setSubTab("bin"); });
      root.querySelectorAll("[data-imp-open]").forEach(function (b) {
        b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-imp-open")); });
      });
      root.querySelectorAll("[data-imp-del]").forEach(function (b) {
        b.addEventListener("click", function () {
          if (!canEditRpp) return;
          var kode = b.getAttribute("data-imp-del");
          if (global.BinDeepLearningModule && typeof global.BinDeepLearningModule.deleteDoc === "function") {
            global.BinDeepLearningModule.deleteDoc("simpro_default", kode);
            ui().toast("Perangkat Dihapus", kode + " dihapus dari Bank Perangkat.", "HAPUS");
            ctx.render();
          }
        });
      });
    }
    var btnGoImpRpp = root.querySelector("#btnGoImporRpp");
    if (btnGoImpRpp) btnGoImpRpp.addEventListener("click", function () { ctx.setSubTab("impor"); });
    var btnAiFree = root.querySelector("#btnAiPromptFree");
    if (btnAiFree && global.SimModulAiFree) btnAiFree.addEventListener("click", function () { global.SimModulAiFree.openPromptBridgeModal(root); });
    var btnModTpl = root.querySelector("#btnModulTemplates");
    if (btnModTpl && global.SimModulAiFree) btnModTpl.addEventListener("click", function () { global.SimModulAiFree.openTemplateLibraryModal(root); });
    var btnAudMod = root.querySelector("#btnAuditModul");
    if (btnAudMod && global.SimModulAiFree) btnAudMod.addEventListener("click", function () { global.SimModulAiFree.openAuditModal(root); });
    root.querySelectorAll("[data-aud-flt]").forEach(function (b) {
      b.addEventListener("click", function () {
        ctx.auditFilter = b.getAttribute("data-aud-flt") || "all";
        ctx.render();
      });
    });
    root.querySelectorAll("[data-use-cp]").forEach(function (b) {
      b.addEventListener("click", function () {
        var cp = S.CP_BANK.find(function (x) { return x.id === b.getAttribute("data-use-cp"); });
        if (!cp) return;
        ctx.cpDraft = {
          type: cp.mapel.indexOf("KKA") >= 0 ? "MODUL_KKA" : "MODUL_AJAR",
          title: "Modul Ajar " + cp.mapel + " — " + cp.fase,
          fase: cp.fase,
          subject: cp.mapel,
          className: "VII-A",
          duration: "2 x 40 Menit",
          objectives: "Capaian BSKAP 046/2025: " + cp.cp,
          steps: "1. Pendahuluan Berkesadaran (Pemantik & Tujuan)\n2. Inti Memahami: Eksplorasi konsep & studi kasus bermakna\n3. Inti Mengaplikasi: Kolaborasi proyek/LKPD Pro+\n4. Inti Merefleksi: Umpan balik metakognitif & 7 Kebiasaan\n5. Penutup: Penguatan & tindak lanjut",
          assessment: "Asesmen Awal (Diagnostik), Asesmen Formatif (Observasi & Diskusi), Sumatif (Rubrik KKTP 4 Level: Baru Berkembang, Layak, Cakap, Mahir)."
        };
        ctx.editingId = null;
        ctx.setSubTab("editor");
      });
    });

    var btnAuto = root.querySelector("#btnAutoTemplateRpp");
    if (btnAuto) {
      btnAuto.addEventListener("click", function () {
        var subj = root.querySelector("#rppSubject").value.trim() || "Mata Pelajaran";
        var tit = root.querySelector("#rppTitle").value.trim() || "Topik Inti";
        root.querySelector("#rppObjectives").value = "Peserta didik mampu memahami konsep utama " + tit + " pada mapel " + subj + ", menerapkannya dalam konteks nyata secara kolaboratif (Dimensi Penalaran Kritis, Kreativitas, Kolaborasi & Kemandirian).";
        root.querySelector("#rppSteps").value = "A. Kegiatan Awal (10 mnt): Salam, doa, asesmen kesiapan & pertanyaan pemantik kontekstual.\nB. Memahami (20 mnt): Eksplorasi sumber belajar & diskusi terbimbing berkesadaran.\nC. Mengaplikasi (30 mnt): Praktik kolaboratif LKPD Pro+ / pemecahan masalah nyata.\nD. Merefleksi (15 mnt): Presentasi, umpan balik sejawat & refleksi kebermaknaan.\nE. Penutup (5 mnt): Simpulan bersama & penguatan 7 Kebiasaan Anak Indonesia Hebat.";
        root.querySelector("#rppAssessment").value = "Asesmen Formatif (lembar observasi & presentasi) + Asesmen Sumatif (rubrik KKTP skor >= " + st.kktpThreshold + ").";
      });
    }

    var btnLkpd = root.querySelector("#btnAutoLkpdSvg");
    if (btnLkpd) {
      btnLkpd.addEventListener("click", function () {
        root.querySelector("#rppType").value = "LKPD";
        var tit = root.querySelector("#rppTitle").value.trim() || "Aktivitas Eksplorasi";
        root.querySelector("#rppSteps").value = "[LKPD PRO+ BERGAMBAR TEMA]\nPetunjuk Kerja Kelompok:\n1. Amati diagram/ilustrasi konsep " + tit + ".\n2. Diskusikan 3 pertanyaan pemicu HOTS di bawah ini dan tuliskan jawabannya.\n3. Buat kesimpulan visual/mind-map pada kotak aktivitas.\n4. Lakukan penilaian diri (Ceklis Refleksi Deep Learning).";
        root.querySelector("#rppAssessment").value = "Penilaian LKPD: Ketepatan Konsep (40%), Analisis Masalah (35%), Kerja Sama & Kerapian (25%).";
      });
    }

    function readFormDoc() {
      return {
        id: editingId || S.uid("doc"),
        type: root.querySelector("#rppType").value,
        fase: root.querySelector("#rppFase").value.trim(),
        subject: root.querySelector("#rppSubject").value.trim(),
        title: root.querySelector("#rppTitle").value.trim(),
        className: root.querySelector("#rppClass").value.trim(),
        duration: root.querySelector("#rppDuration").value.trim(),
        objectives: root.querySelector("#rppObjectives").value.trim(),
        steps: root.querySelector("#rppSteps").value.trim(),
        assessment: root.querySelector("#rppAssessment").value.trim(),
        createdAt: S.todayIso()
      };
    }

    function buildDocBodyHtml(doc) {
      var diagramHtml = "";
      if (doc.type === "LKPD" || doc.type === "MODUL_KKA") {
        diagramHtml = '<div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px;margin:10px 0;text-align:center;background:#f8fafc;">' +
          '<svg width="420" height="86" viewBox="0 0 420 86" xmlns="http://www.w3.org/2000/svg">' +
          '<rect x="10" y="18" width="110" height="48" rx="10" fill="#e6f4f2" stroke="#0d6e66" stroke-width="1.5"/>' +
          '<text x="65" y="46" font-size="11" font-weight="bold" text-anchor="middle" fill="#0d6e66">1. MEMAHAMI</text>' +
          '<line x1="120" y1="42" x2="152" y2="42" stroke="#0d6e66" stroke-width="2"/>' +
          '<rect x="155" y="18" width="110" height="48" rx="10" fill="#fef3c7" stroke="#b45309" stroke-width="1.5"/>' +
          '<text x="210" y="46" font-size="11" font-weight="bold" text-anchor="middle" fill="#92400e">2. MENGAPLIKASI</text>' +
          '<line x1="265" y1="42" x2="297" y2="42" stroke="#0d6e66" stroke-width="2"/>' +
          '<rect x="300" y="18" width="110" height="48" rx="10" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.5"/>' +
          '<text x="355" y="46" font-size="11" font-weight="bold" text-anchor="middle" fill="#1e40af">3. MEREFLEKSI</text>' +
          '</svg><div style="font-size:8.5pt;color:#475569;">Alur Visual Pembelajaran Mendalam • ' + S.esc(doc.title) + '</div></div>';
      }
      return diagramHtml +
        '<h4>A. Tujuan Pembelajaran</h4><p style="white-space:pre-line">' + S.esc(doc.objectives || "-") + '</p>' +
        '<h4>B. Langkah Pembelajaran</h4><p style="white-space:pre-line">' + S.esc(doc.steps || "-") + '</p>' +
        '<h4>C. Asesmen &amp; Rubrik KKTP</h4><p style="white-space:pre-line">' + S.esc(doc.assessment || "-") + '</p>' +
        (doc.type === "LKPD" ? '<h4>D. Lembar Jawaban Peserta Didik</h4><div style="border:1px solid #94a3b8;height:95px;border-radius:6px;margin-top:6px;"></div>' : "");
    }

    var form = root.querySelector("#rppForm");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!canEditRpp) { ui().toast("Akses Dibatasi", "Hanya Guru atau Admin yang dapat menyimpan perangkat ajar.", "OTORITAS"); return; }
        var doc = readFormDoc();
        S.mutate(function (s) {
          var idx = s.documents.findIndex(function (x) { return x.id === doc.id; });
          if (idx >= 0) s.documents[idx] = doc;
          else s.documents.unshift(doc);
        }, "Simpan Perangkat Ajar", doc.type + ": " + doc.title);
        ctx.editingId = null;
        ctx.cpDraft = null;
        ctx.setSubTab("koleksi");
      });
      root.querySelector("#btnPrintCurrentRpp").addEventListener("click", function () {
        var d = readFormDoc();
        S.openPrintReport({
          title: d.title,
          docType: d.type,
          metaRows: [["Fase / Kelas", d.fase + " • " + d.className], ["Mata Pelajaran", d.subject], ["Alokasi Waktu", d.duration]],
          bodyHtml: buildDocBodyHtml(d)
        });
      });
      root.querySelector("#btnWordCurrentRpp").addEventListener("click", function () {
        var d = readFormDoc();
        S.exportWordDoc("Perangkat_" + d.subject + "_" + d.className, d.title, buildDocBodyHtml(d));
      });
      root.querySelector("#btnSlideCurrentRpp").addEventListener("click", function () {
        var d = readFormDoc();
        var slidesHtml = '<div style="border:2px solid #0d6e66;border-radius:12px;padding:18px;margin-bottom:14px;"><h3>Slide 1: ' + S.esc(d.title) + '</h3><p>' + S.esc(d.subject) + ' • ' + S.esc(d.className) + ' • ' + S.esc(d.duration) + '</p></div>' +
          '<div style="border:1px solid #94a3b8;border-radius:12px;padding:18px;margin-bottom:14px;"><h3>Slide 2: Tujuan Pembelajaran</h3><p style="white-space:pre-line">' + S.esc(d.objectives) + '</p></div>' +
          '<div style="border:1px solid #94a3b8;border-radius:12px;padding:18px;margin-bottom:14px;"><h3>Slide 3: Aktivitas Kelas (Deep Learning)</h3><p style="white-space:pre-line">' + S.esc(d.steps) + '</p></div>' +
          '<div style="border:1px solid #94a3b8;border-radius:12px;padding:18px;"><h3>Slide 4: Asesmen &amp; Refleksi</h3><p style="white-space:pre-line">' + S.esc(d.assessment) + '</p></div>';
        S.openPrintReport({ title: "Slide Presentasi 16:9 — " + d.title, docType: "SLIDE 16:9", landscape: true, bodyHtml: slidesHtml });
      });
    }

    var btnNew = root.querySelector("#btnNewDoc");
    if (btnNew) btnNew.addEventListener("click", function () { ctx.editingId = null; ctx.cpDraft = null; ctx.setSubTab("editor"); });

    var btnImpKol = root.querySelector("#btnGoImporKoleksi");
    if (btnImpKol) btnImpKol.addEventListener("click", function () { ctx.setSubTab("impor"); });

    var btnPolish = root.querySelector("#btnAlertPolishRpp");
    if (btnPolish) {
      btnPolish.addEventListener("click", function () {
        ctx.editingId = btnPolish.getAttribute("data-polish-id");
        ctx.render();
        setTimeout(function () {
          if (global.SimModulAiFree && typeof global.SimModulAiFree.openAuditModal === "function") {
            global.SimModulAiFree.openAuditModal(root);
          }
        }, 120);
      });
    }
    var btnSup = root.querySelector("#btnSupervisiBundle");
    if (btnSup) {
      btnSup.addEventListener("click", function () {
        var combined = st.documents.map(function (d) {
          return { jenis: d.type, judul: d.title, mapelKelas: d.subject + " / " + d.className, tgl: d.createdAt };
        }).concat(customDlDocs.map(function (d) {
          return { jenis: (d.jenisDokumen || "MODUL"), judul: d.judul + " [" + d.kodeDokumen + "]", mapelKelas: (d.mapel || "-") + " / " + (d.kelas || "-"), tgl: d.tanggalDiperbarui || "-" };
        }));
        var body = '<p><strong>Ringkasan Kelengkapan Administrasi Guru</strong></p><table class="rpt"><thead><tr><th>No</th><th>Jenis</th><th>Judul Perangkat</th><th>Mapel / Kelas</th><th>Tanggal</th></tr></thead><tbody>' +
          (combined.length ? combined.map(function (d, i) {
            return '<tr><td>' + (i + 1) + '</td><td>' + S.esc(d.jenis) + '</td><td>' + S.esc(d.judul) + '</td><td>' + S.esc(d.mapelKelas) + '</td><td>' + S.esc(d.tgl) + '</td></tr>';
          }).join("") : '<tr><td colspan="5">Belum ada dokumen tersimpan.</td></tr>') +
          '</tbody></table><p style="margin-top:10px;">Data Nilai Siswa Tercatat: <strong>' + st.grades.length + '</strong> • Catatan Kehadiran: <strong>' + st.attendance.length + '</strong> • Jurnal 7 Kebiasaan: <strong>' + st.habits.length + '</strong></p>';
        var incCover = Boolean(root.querySelector("#chkCoverBundle") && root.querySelector("#chkCoverBundle").checked);
        var coverPrefix = "";
        if (incCover && global.SimCoverTemplates && typeof global.SimCoverTemplates.buildCoverPageHtml === "function") {
          coverPrefix = '<div style="page-break-after:always;margin-bottom:18px;">' +
            global.SimCoverTemplates.buildCoverPageHtml({ docType: "BUNDEL SUPERVISI AKADEMIK", mapel: (st.school && st.school.teacherMapel) || "Bahasa Indonesia" }) +
            '</div>';
        }
        S.openPrintReport({ title: "Bundel Supervisi Akademik & Bukti Dukung", docType: "SUPERVISI AKADEMIK", approvalKey: "supervisi", bodyHtml: coverPrefix + body });
      });
    }
    function buildAuditRows() {
      return st.documents.map(function (d, i) {
        var a = (global.SimModulAiFree && typeof global.SimModulAiFree.auditDraft === "function")
          ? global.SimModulAiFree.auditDraft(d)
          : { score: 0, status: "-", checks: [] };
        var catatan = a.checks.filter(function (c) { return !c.ok; }).map(function (c) { return c.label; }).join("; ") || "Lengkap";
        return { No: i + 1, Jenis: d.type, Judul: d.title, Mapel: d.subject, Kelas: d.className, Alokasi: d.duration, Skor: a.score, Status: a.status, Catatan: catatan };
      });
    }
    var btnAudPdf = root.querySelector("#btnAuditExportPdf");
    if (btnAudPdf) {
      btnAudPdf.addEventListener("click", function () {
        var rows = buildAuditRows();
        if (!rows.length) { ui().toast("Belum Ada Modul", "Simpan minimal 1 draf di Studio RPP+ sebelum cetak rekap.", "INFO"); return; }
        var avg = Math.round(rows.reduce(function (s, r) { return s + r.Skor; }, 0) / rows.length);
        var tbl = '<p>Total Modul: <strong>' + rows.length + '</strong> • Rata-rata Skor Audit: <strong>' + avg + '/100</strong></p>' +
          '<table class="rpt"><thead><tr><th>No</th><th>Judul Modul</th><th>Mapel / Kelas</th><th>Alokasi</th><th>Skor</th><th>Status</th><th>Saran Perbaikan</th></tr></thead><tbody>' +
          rows.map(function (r) {
            return '<tr><td>' + r.No + '</td><td>' + S.esc(r.Judul) + '</td><td>' + S.esc(r.Mapel + " • " + r.Kelas) + '</td><td>' + S.esc(r.Alokasi) + '</td><td style="text-align:center;font-weight:700;">' + r.Skor + '</td><td>' + S.esc(r.Status) + '</td><td>' + S.esc(r.Catatan) + '</td></tr>';
          }).join("") + '</tbody></table>';
        S.openPrintReport({ title: "Rekap Audit Kesiapan Perangkat Ajar / Modul", docType: "REKAP AUDIT MODUL", approvalKey: "supervisi", landscape: true, bodyHtml: tbl });
      });
    }
    var btnAudXlsx = root.querySelector("#btnAuditExportXlsx");
    if (btnAudXlsx) {
      btnAudXlsx.addEventListener("click", function () {
        var rows = buildAuditRows();
        if (!rows.length) { ui().toast("Belum Ada Modul", "Simpan minimal 1 draf di Studio RPP+ sebelum ekspor Excel.", "INFO"); return; }
        if (global.XLSX && global.XLSX.utils) {
          var wb = global.XLSX.utils.book_new();
          var dataAoA = [
            ["REKAP AUDIT KESIAPAN PERANGKAT AJAR / MODUL — " + (st.school.schoolName || "SMPN 1 Gondang")],
            ["Tahun Pelajaran: " + (st.school.academicYear || "-")],
            [],
            ["No", "Jenis", "Judul Modul", "Mapel", "Kelas", "Alokasi", "Skor (0-100)", "Status", "Catatan Perbaikan"]
          ].concat(rows.map(function (r) { return [r.No, r.Jenis, r.Judul, r.Mapel, r.Kelas, r.Alokasi, r.Skor, r.Status, r.Catatan]; }));
          var lastR = dataAoA.length;
          dataAoA.push([]);
          dataAoA.push(["", "", "Rata-rata Skor", "", "", "", { f: "AVERAGE(G5:G" + lastR + ")" }, "", ""]);
          dataAoA.push(["SIM Sekolah Pro by Ilyas Auliya Alqarany @" + new Date().getFullYear()]);
          var ws = global.XLSX.utils.aoa_to_sheet(dataAoA);
          ws["!cols"] = [{ wch: 5 }, { wch: 14 }, { wch: 32 }, { wch: 18 }, { wch: 10 }, { wch: 14 }, { wch: 13 }, { wch: 22 }, { wch: 34 }];
          global.XLSX.utils.book_append_sheet(wb, ws, "RekapAuditModul");
          global.XLSX.writeFile(wb, "rekap-audit-modul-" + S.todayIso() + ".xlsx");
          ui().toast("Ekspor Excel Berhasil", rows.length + " modul diekspor ke RekapAuditModul (.xlsx).", "EXCEL");
        } else {
          var csv = "No,Jenis,Judul,Mapel,Kelas,Alokasi,Skor,Status,Catatan\n" + rows.map(function (r) {
            return [r.No, r.Jenis, '"' + String(r.Judul).replace(/"/g, '""') + '"', r.Mapel, r.Kelas, r.Alokasi, r.Skor, r.Status, '"' + String(r.Catatan).replace(/"/g, '""') + '"'].join(",");
          }).join("\n");
          var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "rekap-audit-modul-" + S.todayIso() + ".csv";
          a.click();
          ui().toast("Ekspor CSV Berhasil", "Pustaka XLSX belum siap, file disimpan sebagai CSV.", "CSV");
        }
      });
    }

    root.querySelectorAll("[data-edit-doc]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditRpp) return;
        ctx.editingId = b.getAttribute("data-edit-doc");
        ctx.setSubTab("editor");
        try { root.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
      });
    });
    root.querySelectorAll("[data-dup-doc]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditRpp) return;
        var src = st.documents.find(function (x) { return x.id === b.getAttribute("data-dup-doc"); });
        if (!src) return;
        var copy = Object.assign({}, src, { id: S.uid("doc"), title: src.title + " (Salinan)", createdAt: S.todayIso() });
        S.mutate(function (s) { s.documents.unshift(copy); }, "Duplikasi Dokumen", copy.title);
        ui().toast("Dokumen Diduplikasi", copy.title, "DUPLIKAT");
      });
    });
    root.querySelectorAll("[data-del-doc]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditRpp) return;
        var id = b.getAttribute("data-del-doc");
        var doc = st.documents.find(function (x) { return x.id === id; });
        ui().confirm("Hapus Perangkat Ajar", "Hapus perangkat \"" + (doc ? doc.title : id) + "\" dari koleksi?", function () {
          S.mutate(function (s) { s.documents = s.documents.filter(function (x) { return x.id !== id; }); }, "Hapus Dokumen", doc ? doc.title : id);
          ui().toast("Perangkat Dihapus", doc ? doc.title : id, "HAPUS");
        }, "Hapus");
      });
    });
    root.querySelectorAll("[data-print-doc]").forEach(function (b) {
      b.addEventListener("click", function () {
        var d = st.documents.find(function (x) { return x.id === b.getAttribute("data-print-doc"); });
        if (!d) return;
        S.openPrintReport({
          title: d.title, docType: d.type,
          metaRows: [["Fase / Kelas", d.fase + " • " + d.className], ["Mata Pelajaran", d.subject], ["Alokasi Waktu", d.duration]],
          bodyHtml: buildDocBodyHtml(d)
        });
      });
    });
    root.querySelectorAll("[data-word-doc]").forEach(function (b) {
      b.addEventListener("click", function () {
        var d = st.documents.find(function (x) { return x.id === b.getAttribute("data-word-doc"); });
        if (d) S.exportWordDoc("Perangkat_" + d.subject, d.title, buildDocBodyHtml(d));
      });
    });
    root.querySelectorAll("[data-slide-doc]").forEach(function (b) {
      b.addEventListener("click", function () {
        var d = st.documents.find(function (x) { return x.id === b.getAttribute("data-slide-doc"); });
        if (!d) return;
        S.openPrintReport({
          title: "Slide 16:9 — " + d.title, docType: "SLIDE PRESENTASI", landscape: true,
          bodyHtml: '<h3>1. Tujuan</h3><p>' + S.esc(d.objectives) + '</p><h3>2. Aktivitas</h3><p style="white-space:pre-line">' + S.esc(d.steps) + '</p><h3>3. Asesmen</h3><p>' + S.esc(d.assessment) + '</p>'
        });
      });
    });
  };

  // =========================================================================
  // 2. DAFTAR SISWA, BUKU INDUK (PPDB/MUTASI) & CETAK KARTU QR BATCH
  // =========================================================================
  CoreModules.students = function (root, ctx) {
    var S = getStore();
    var st = S.getState();
    var canEditStu = typeof S.canRole === "function" ? S.canRole("editStudents") : true;
    var canDelStu = typeof S.canRole === "function" ? S.canRole("deleteStudents") : true;
    var editStu = canEditStu && ctx.editStudentId ? st.students.find(function (x) { return x.id === ctx.editStudentId; }) : null;
    if (!canEditStu || (ctx.editStudentId && !editStu)) ctx.editStudentId = null;

    var q = String(ctx.stuQuery || "").trim().toLowerCase();
    var clsFilter = String(ctx.stuClass || "ALL");
    var readyFilter = String(ctx.stuReadyFilter || "ALL");
    var tScope = typeof S.getTeacherScope === "function" ? S.getTeacherScope() : { hasScope: false, classes: [] };
    var classList = Array.from(new Set(st.students.map(function (x) { return x.className; }).filter(Boolean))).sort();
    var baseClassStu = st.students.filter(function (s) {
      return clsFilter === "ALL" || (clsFilter === "__SCOPE__" ? (tScope.classes.length ? tScope.classes.indexOf(s.className) >= 0 : true) : s.className === clsFilter);
    });
    var waFreshCnt = 0, waStaleCnt = 0, waMissingCnt = 0, faceOkCnt = 0;
    baseClassStu.forEach(function (s) {
      var info = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(s.parentPhone, s.parentPhoneUpdatedAt) : { status: s.parentPhone ? "fresh" : "missing" };
      if (info.status === "fresh") waFreshCnt++;
      else if (info.status === "stale") waStaleCnt++;
      else waMissingCnt++;
      if (s.faceEnrolled || s.faceTemplateHash || s.faceTemplateJson) faceOkCnt++;
    });
    var denomStu = baseClassStu.length || 1;
    var waValidPct = Math.round(((waFreshCnt + waStaleCnt) / denomStu) * 100);
    var faceReadyPct = Math.round((faceOkCnt / denomStu) * 100);
    var filtered = baseClassStu.filter(function (s) {
      var info = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(s.parentPhone, s.parentPhoneUpdatedAt) : { status: s.parentPhone ? "fresh" : "missing", isValid: Boolean(s.parentPhone) };
      var faceOk = Boolean(s.faceEnrolled || s.faceTemplateHash || s.faceTemplateJson);
      var matchReady = readyFilter === "ALL" ||
        (readyFilter === "NO_WA" && info.status === "missing") ||
        (readyFilter === "STALE_WA" && info.status === "stale") ||
        (readyFilter === "NO_FACE" && !faceOk) ||
        (readyFilter === "FACE_OK" && faceOk) ||
        (readyFilter === "COMPLETE" && info.isValid && faceOk);
      var matchQ = !q || [s.name, s.nis, s.nisn, s.className, s.parentPhone].join(" ").toLowerCase().indexOf(q) >= 0;
      return matchReady && matchQ;
    });
    var malformedCount = canEditStu && typeof S.countMalformedStudents === "function" ? S.countMalformedStudents() : 0;

    var ub = global.UnifiedBridge;
    var hasSrv = Boolean(global.SEApi && global.SEApi.hasServer && global.SEApi.hasServer());
    var cloudSess = (ub && ub.getCloudSession) ? ub.getCloudSession() : null;
    var syncMeta = (ub && ub.getSyncConfig) ? ub.getSyncConfig() : { syncKey: "", remoteRev: 0, lastPullError: "" };
    var syncOk = hasSrv && Boolean((cloudSess && cloudSess.token) || syncMeta.syncKey);
    var stuAuthBanner = !canEditStu
      ? '<div id="stuAuthorityBanner" class="sub-card" style="margin-bottom:12px;border-color:var(--accent);background:color-mix(in srgb,var(--accent) 8%,transparent);font-size:0.82rem;"><strong>Mode Baca Otoritas (' + S.esc(S.roleDisplayLabel ? S.roleDisplayLabel() : "Non-Admin") + '):</strong> Tambah, edit &amp; hapus Buku Induk Siswa dikelola oleh Admin Lembaga' + (S.getAuthorityPolicy && S.getAuthorityPolicy().allowTuEditStudents !== false ? ' / TAS TU' : '') + '. Cetak Kartu QR, Buku Induk PDF &amp; Ekspor CSV tetap aktif.</div>'
      : '';
    var syncBarHtml = stuAuthBanner + '<div class="sub-card" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
      '<div style="font-size:0.82rem;">' +
      (syncOk
        ? ('<span class="badge badge-ok">Sinkron Siswa Aktif' + (syncMeta.remoteRev ? ' • Rev #' + syncMeta.remoteRev : '') + '</span> ' +
           (cloudSess && cloudSess.token ? 'Perubahan daftar siswa otomatis diteruskan ke Cloud &amp; perangkat Guru/TU.' : 'Daftar siswa otomatis mengikuti pembaruan Admin.') +
           (syncMeta.lastPullError ? ('<div style="color:var(--danger);margin-top:4px;">' + S.esc(syncMeta.lastPullError) + '</div>') : ''))
        : ('<span class="badge badge-warn">Sinkron Antar-HP Belum Terhubung</span> Data nama siswa di atas baru tersimpan di perangkat ini. Hubungkan Cloud GAS &amp; bagikan Link Undangan Guru agar tampil di HP lain.')) +
      '</div><div style="display:flex;flex-wrap:wrap;gap:6px;">' +
      (syncOk
        ? '<button type="button" class="btn-primary btn-sm" id="btnStuSyncNow">' + ico("refresh", 13) + ' Sinkron Siswa Sekarang</button>' +
          (cloudSess && cloudSess.token && syncMeta.syncKey ? '<button type="button" class="btn-outline btn-sm" id="btnStuCopyInvite">Salin Link Guru</button>' : '')
        : '<button type="button" class="btn-primary btn-sm" id="btnStuOpenCloud">Hubungkan Cloud GAS</button>') +
      '</div></div>';

    var html = syncBarHtml +
      '<div class="grid-kpi">' +
      '<div class="kpi-box"><div class="kpi-label">Total Siswa Terdata</div><div class="kpi-val">' + st.students.length + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">Siswa Aktif / PPDB</div><div class="kpi-val">' + st.students.filter(function (x) { return x.status !== "Pindah/Lulus"; }).length + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">Jumlah Rombel / Kelas</div><div class="kpi-val">' + classList.length + '</div></div>' +
      '</div>' +
      '<div id="stuReadinessStrip" class="sub-card" style="margin-bottom:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;font-size:0.8rem;">' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
      '<strong>Kesiapan Kontak &amp; Wajah' + (clsFilter !== "ALL" ? ' (' + S.esc(clsFilter === "__SCOPE__" ? "Kelas Ampu" : clsFilter) + ')' : '') + ':</strong>' +
      '<span class="badge badge-ok">WA Terisi: ' + waValidPct + '% (' + (waFreshCnt + waStaleCnt) + '/' + baseClassStu.length + ')</span>' +
      '<span class="badge" style="background:rgba(220,38,38,0.12);color:var(--danger);cursor:pointer;" data-stu-qready="NO_WA">Belum WA: ' + waMissingCnt + '</span>' +
      '<span class="badge badge-warn" style="cursor:pointer;" data-stu-qready="STALE_WA">Konfirmasi &gt;6 Bln: ' + waStaleCnt + '</span>' +
      '<span class="badge" style="background:rgba(15,118,110,0.12);color:var(--accent);cursor:pointer;" data-stu-qready="FACE_OK">Wajah Tersimpan: ' + faceReadyPct + '% (' + faceOkCnt + ')</span>' +
      '<span class="badge" style="cursor:pointer;" data-stu-qready="NO_FACE">Belum Wajah: ' + Math.max(0, baseClassStu.length - faceOkCnt) + '</span>' +
      '</div>' +
      '<button type="button" class="btn-outline btn-sm" id="btnExportStuIncompleteCsv">Ekspor Belum Lengkap CSV</button>' +
      '</div>' +
      (malformedCount > 0
        ? '<div class="sub-card" style="margin-bottom:14px;background:var(--warn-soft);border-color:rgba(180,83,9,0.35);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<div style="font-size:0.84rem;"><strong>Terdeteksi ' + malformedCount + ' Data Siswa dengan Kolom Tertukar</strong><br><span style="color:var(--text-muted);">Contoh: Nama lengkap masuk ke kolom NISN, Kelas masuk ke kolom Nama, atau L/P terisi "A" akibat pemisah/urutan kolom CSV impor.</span></div>' +
          '<button type="button" class="btn-primary btn-sm" id="btnFixCsvStudents">' + ico("refresh", 14) + ' Perbaiki Otomatis (' + malformedCount + ' Data)</button>' +
          '</div>'
        : "") +
      (canEditStu ? (
        '<form id="studentForm" class="sub-card ' + (editStu ? "edit-form-active" : "") + '" style="margin-bottom:14px;">' +
        (editStu ? '<div class="edit-banner"><span>Sedang Mengedit Siswa: ' + S.esc(editStu.name) + '</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditStu">Batal Edit</button></div>' : "") +
        '<h4 style="margin-bottom:8px;">' + (editStu ? "Edit Data Siswa (Sinkron Otomatis ke Nilai, Presensi &amp; 7 Kebiasaan)" : "Tambah Siswa / Buku Induk (Otomatis Sinkron ke Nilai, Presensi &amp; 7 Kebiasaan)") + '</h4>' +
        '<div class="grid-3">' +
        '<div class="field-group"><label class="field-label">Nama Lengkap Siswa</label><input id="stuName" class="input" required value="' + S.esc(editStu ? editStu.name : "") + '" placeholder="Contoh: Aisyah Rahmawati" /></div>' +
        '<div class="field-group"><label class="field-label">NIS</label><input id="stuNis" class="input" required value="' + S.esc(editStu ? editStu.nis : "") + '" placeholder="2401001" /></div>' +
        '<div class="field-group"><label class="field-label">NISN</label><input id="stuNisn" class="input" value="' + S.esc(editStu ? editStu.nisn : "") + '" placeholder="0091200001" /></div>' +
        '<div class="field-group"><label class="field-label">Kelas / Rombel</label><input id="stuClass" class="input" value="' + S.esc(editStu ? editStu.className : "VII-A") + '" required /></div>' +
        '<div class="field-group"><label class="field-label">Tgl Lahir (Login Ortu)</label><input id="stuDob" class="input" value="' + S.esc(editStu ? editStu.birthDate : "") + '" placeholder="15-08-2013" /></div>' +
        '<div class="field-group"><label class="field-label">No. WA Orang Tua</label><input id="stuWa" class="input" value="' + S.esc(editStu ? editStu.parentPhone : "") + '" placeholder="+628xxxxxxxxxx" /></div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
        '<select id="stuGender" class="select" style="width:90px;"><option value="L" ' + (editStu && editStu.gender === "L" ? "selected" : "") + '>L</option><option value="P" ' + (editStu && editStu.gender === "P" ? "selected" : "") + '>P</option></select>' +
        '<select id="stuStatus" class="select" style="width:140px;">' +
        ["Aktif", "PPDB Baru", "Pindah/Lulus"].map(function (opt) { return '<option value="' + opt + '" ' + (editStu && editStu.status === opt ? "selected" : "") + '>' + opt + '</option>'; }).join("") +
        '</select>' +
        '<button type="submit" class="btn-primary btn-sm">' + ico(editStu ? "checkCircle" : "plus", 14) + (editStu ? " Simpan Perubahan" : " Simpan Siswa") + '</button>' +
        '</div></form>' +
        '<div class="sub-card import-toolbar-card">' +
        '<div class="import-toolbar-group">' +
        '<strong style="font-size:0.8rem;">Impor Massal Siswa:</strong>' +
        '<select id="stuImportMode" class="select" style="width:155px;" title="Mode impor CSV/Excel"><option value="append">Impor: Tambah Baru</option><option value="replace">Impor: Ganti Semua</option></select>' +
        '<label class="btn-outline btn-sm" style="cursor:pointer;">' + ico("download", 14) + ' Impor CSV/XLSX<input type="file" id="stuCsvInput" accept=".csv,.tsv,.txt,.xlsx" style="display:none;" /></label>' +
        '</div><div class="import-toolbar-group">' +
        '<button type="button" class="btn-outline btn-sm" id="btnDlStuTpl">Template CSV</button>' +
        '<a class="btn-outline btn-sm" href="data/template-daftar-siswa-7A-9H.csv" download="template-daftar-siswa-7A-9H.csv">' + ico("fileText", 14) + ' Contoh 7A–9H</a>' +
        '</div></div>'
      ) : "") +
      '<div class="sub-card" style="margin-bottom:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;flex:1;">' +
      '<input id="stuSearchInp" class="input" style="max-width:260px;" value="' + S.esc(ctx.stuQuery || "") + '" placeholder="Cari nama, NIS, NISN, atau kelas..." />' +
      '<select id="stuClsFilter" class="select" style="width:170px;"><option value="ALL">Semua Kelas (' + st.students.length + ')</option>' +
      (tScope.hasScope && tScope.classes.length ? '<option value="__SCOPE__" ' + (clsFilter === "__SCOPE__" ? "selected" : "") + '>Kelas Ampu Saya (' + S.esc(tScope.classes.join(", ")) + ')</option>' : '') +
      classList.map(function (c) { return '<option value="' + S.esc(c) + '" ' + (clsFilter === c ? "selected" : "") + '>' + S.esc(c) + '</option>'; }).join("") +
      '</select>' +
      '<select id="stuReadyFilter" class="select" style="width:195px;">' +
      '<option value="ALL"' + (readyFilter === "ALL" ? " selected" : "") + '>Semua Status WA/Wajah</option>' +
      '<option value="NO_WA"' + (readyFilter === "NO_WA" ? " selected" : "") + '>Belum Ada No. WA (' + waMissingCnt + ')</option>' +
      '<option value="STALE_WA"' + (readyFilter === "STALE_WA" ? " selected" : "") + '>Perlu Konfirmasi &gt;6 Bln (' + waStaleCnt + ')</option>' +
      '<option value="NO_FACE"' + (readyFilter === "NO_FACE" ? " selected" : "") + '>Belum Verifikasi Wajah (' + Math.max(0, baseClassStu.length - faceOkCnt) + ')</option>' +
      '<option value="FACE_OK"' + (readyFilter === "FACE_OK" ? " selected" : "") + '>Wajah Tersimpan (' + faceOkCnt + ')</option>' +
      '<option value="COMPLETE"' + (readyFilter === "COMPLETE" ? " selected" : "") + '>Lengkap (WA + Wajah)</option>' +
      '</select>' +
      (tScope.hasScope && tScope.classes.length ? '<button type="button" id="btnStuToggleScope" class="ws-subtab ' + (clsFilter === "__SCOPE__" ? "is-active" : "") + '" title="Tampilkan hanya kelas ampu guru">' + ico("users", 13) + ' Kelas Ampu Saya</button>' : '') +
      '<span style="font-size:0.8rem;color:var(--text-muted);">Menampilkan <strong>' + filtered.length + '</strong> dari ' + st.students.length + ' siswa</span>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
      '<button type="button" class="btn-outline btn-sm" id="btnExportStuCsv">Ekspor CSV</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnPrintCardsQr">' + ico("idCard", 14) + ' Cetak Kartu KTP QR (A4 Presisi)</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnPrintStickerQr" title="Cetak Stiker QR kecil 3x8 (24 stiker/A4) untuk ditempel di kartu lama / buku penghubung">Stiker QR (3&times;8)</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnZipClassQr" title="Unduh semua QR Code PNG HD siswa yang sedang tampil ke dalam 1 file ZIP">Unduh ZIP QR Kelas</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnCheckDupNames" title="Deteksi nama siswa identik di kelas yang sama agar QR Nama | Kelas aman">Cek Nama Kembar</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnAuditNisnDapodik" title="Validasi NISN 10 digit, ganda &amp; ekspor Excel siap Dapodik">Audit NISN &amp; Dapodik</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnPrintBukuInduk">' + ico("printer", 14) + ' Cetak Buku Induk PDF</button>' +
      (canDelStu && st.students.length ? '<button type="button" class="btn-danger btn-sm" id="btnClearStuAll">' + ico("trash", 13) + ' Kosongkan Daftar</button>' : "") +
      '</div></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>NIS / NISN</th><th>Nama Siswa</th><th>L/P</th><th>Kelas</th><th>Tgl Lahir</th><th>WA Ortu &amp; Wajah</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
      (filtered.length ? filtered.map(function (s) {
        var waInfo = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(s.parentPhone, s.parentPhoneUpdatedAt) : { status: s.parentPhone ? "fresh" : "missing", isValid: Boolean(s.parentPhone), waMeDigits: "", shortLabel: s.parentPhone ? "WA Aktif" : "Belum WA" };
        var faceOk = Boolean(s.faceEnrolled || s.faceTemplateHash || s.faceTemplateJson);
        var waBadgeHtml = waInfo.status === "fresh"
          ? ' <span class="badge" style="background:rgba(15,118,110,0.12);color:var(--accent);font-size:0.68rem;">WA Aktif</span>'
          : (waInfo.status === "stale"
            ? ' <span class="badge badge-warn" style="font-size:0.68rem;">Konfirmasi &gt;6 bln</span>'
            : ' <span class="badge" style="background:rgba(220,38,38,0.12);color:var(--danger);font-size:0.68rem;">Belum WA</span>');
        var tesWaHtml = waInfo.waMeDigits
          ? ' <a href="https://wa.me/' + S.esc(waInfo.waMeDigits) + '?text=' + encodeURIComponent("Halo Bapak/Ibu Orang Tua dari " + s.name + " (" + (s.className || "-") + "), mohon konfirmasi bahwa nomor WhatsApp ini masih aktif. Terima kasih.") + '" target="_blank" rel="noopener noreferrer" style="font-size:0.68rem;font-weight:700;color:var(--accent);text-decoration:underline;">Tes WA</a>'
          : '';
        return '<tr><td><strong>' + S.esc(s.nis || "-") + '</strong><br><span style="color:var(--text-muted)">' + S.esc(s.nisn || "-") + '</span></td>' +
          '<td><strong>' + S.esc(s.name) + '</strong></td><td>' + S.esc(s.gender || "L") + '</td><td>' + S.esc(s.className || "-") + '</td>' +
          '<td>' + S.esc(s.birthDate || "-") + '</td><td>' +
          '<div>' + S.esc(s.parentPhone || "-") + waBadgeHtml + tesWaHtml + '</div>' +
          '<div style="margin-top:2px;font-size:0.7rem;color:' + (faceOk ? 'var(--accent)' : 'var(--text-muted)') + ';">' + (faceOk ? 'Wajah tersimpan ✓' : 'Belum verifikasi wajah') + '</div>' +
          '</td>' +
          '<td><span class="badge">' + S.esc(s.status || "Aktif") + '</span></td>' +
          '<td><div class="action-row">' +
          (canEditStu ? '<button type="button" class="btn-outline btn-sm" data-edit-stu="' + S.esc(s.id) + '">' + ico("edit", 13) + ' Edit</button>' : '') +
          (canEditStu && faceOk ? '<button type="button" class="btn-outline btn-sm" data-reset-face-stu="' + S.esc(s.id) + '" title="Kosongkan foto & ciri wajah agar siswa bisa rekam ulang">Reset Wajah</button>' : '') +
          '<button type="button" class="btn-outline btn-sm" data-card-stu="' + S.esc(s.id) + '" title="Cetak ulang 1 Kartu Pelajar QR ukuran KTP">' + ico("idCard", 13) + ' Kartu</button>' +
      '<button type="button" class="btn-outline btn-sm" data-mutasi-stu="' + S.esc(s.id) + '">Mutasi PDF</button>' +
          (canDelStu ? '<button type="button" class="btn-danger btn-sm" data-del-stu="' + S.esc(s.id) + '">' + ico("trash", 13) + ' Hapus</button>' : '') +
          '</div></td></tr>';
      }).join("") : '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:18px;">Belum ada data siswa yang cocok.</td></tr>') +
      '</tbody></table></div>';

    root.innerHTML = html;

    var btnStuOpenCloud = root.querySelector("#btnStuOpenCloud");
    if (btnStuOpenCloud) {
      btnStuOpenCloud.addEventListener("click", function () {
        if (typeof global.SimOpenWorkspace === "function") global.SimOpenWorkspace("governance", "cloud", true);
      });
    }
    var btnStuSyncNow = root.querySelector("#btnStuSyncNow");
    if (btnStuSyncNow && ub) {
      btnStuSyncNow.addEventListener("click", function () {
        var cs = ub.getCloudSession();
        var isAdminNow = S.getActiveRole() === "ADMIN" || (cs && cs.user && cs.user.role === "ADMIN");
        if (cs && cs.token && isAdminNow) {
          ub.pushCloudSnapshot({ silent: false, syncNative: true }).then(function (r) {
            ui().toast("Siswa Tersinkron", "Daftar siswa (Rev #" + ((r && r.rev) || 1) + ") sudah dikirim ke Cloud & HP Guru.", "CLOUD");
            ctx.render();
          }).catch(function (err) { ui().toast("Gagal Sinkron Siswa", err.message, "ERROR"); });
        } else {
          ub.checkAndPullCloudSnapshot({ force: true }).then(function (r) {
            if (r && r.error) return ui().toast("Gagal Tarik Siswa", r.error, "ERROR");
            if (r && r.updated) ui().toast("Daftar Siswa Diperbarui", "Nama siswa berhasil disinkronkan dari Admin (Rev #" + (r.rev || 1) + ").", "CLOUD");
            else ui().toast("Sudah Terbaru", "Daftar siswa di perangkat ini sudah sama dengan Cloud.", "INFO");
            ctx.render();
          });
        }
      });
    }
    var btnStuCopyInvite = root.querySelector("#btnStuCopyInvite");
    if (btnStuCopyInvite && ub) {
      btnStuCopyInvite.addEventListener("click", function () {
        var url = ub.buildInviteUrl({ role: "GURU", page: "index.html" });
        if (!url) return ui().toast("Link Belum Siap", "Buka Tata Kelola -> Cloud GAS untuk menerbitkan tautan.", "INFO");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            ui().toast("Link Guru Disalin", "Kirim link ini ke HP Guru/TU agar daftar siswa langsung tampil.", "CLOUD");
          }).catch(function () { ui().confirm("Salin Link Guru", url, function () {}, "Tutup"); });
        } else {
          ui().confirm("Salin Link Guru", url, function () {}, "Tutup");
        }
      });
    }

    var btnFixCsv = root.querySelector("#btnFixCsvStudents");
    if (btnFixCsv) {
      btnFixCsv.addEventListener("click", function () {
        var fixed = 0;
        S.mutate(function () { fixed = S.fixMalformedStudentsCascade(); }, "Perbaiki Kolom CSV Siswa");
        ui().toast("Data Siswa Dirapikan", fixed + " baris data siswa yang tertukar berhasil dinormalisasi & disinkronkan.", "SUKSES");
      });
    }

    var searchInp = root.querySelector("#stuSearchInp");
    if (searchInp) {
      searchInp.addEventListener("input", function () {
        ctx.stuQuery = searchInp.value;
        ctx.render();
        var nextInp = root.querySelector("#stuSearchInp");
        if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length); }
      });
    }

    var clsPick = root.querySelector("#stuClsFilter");
    if (clsPick) {
      clsPick.addEventListener("change", function () {
        ctx.stuClass = clsPick.value;
        ctx.render();
      });
    }
    var readyPick = root.querySelector("#stuReadyFilter");
    if (readyPick) {
      readyPick.addEventListener("change", function () {
        ctx.stuReadyFilter = readyPick.value;
        ctx.render();
      });
    }
    root.querySelectorAll("[data-stu-qready]").forEach(function (el) {
      el.addEventListener("click", function () {
        var val = el.getAttribute("data-stu-qready");
        ctx.stuReadyFilter = ctx.stuReadyFilter === val ? "ALL" : val;
        ctx.render();
      });
    });
    var btnExpIncStu = root.querySelector("#btnExportStuIncompleteCsv");
    if (btnExpIncStu) {
      btnExpIncStu.addEventListener("click", function () {
        var inc = baseClassStu.filter(function (s) {
          var info = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(s.parentPhone, s.parentPhoneUpdatedAt) : { status: s.parentPhone ? "fresh" : "missing" };
          var faceOk = Boolean(s.faceEnrolled || s.faceTemplateHash || s.faceTemplateJson);
          return info.status !== "fresh" || !faceOk;
        });
        if (!inc.length) { ui().toast("Data Lengkap", "Semua siswa pada filter ini memiliki WA aktif terbaru & wajah tersimpan.", "SUKSES"); return; }
        S.exportCsv("siswa_belum_lengkap_wa_wajah.csv", ["NIS", "Nama", "Kelas", "WAOrtu", "StatusWA", "TglUpdateWA", "StatusWajah"], inc.map(function (s) {
          var info = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(s.parentPhone, s.parentPhoneUpdatedAt) : { shortLabel: "-" };
          var faceOk = Boolean(s.faceEnrolled || s.faceTemplateHash || s.faceTemplateJson);
          return [s.nis, s.name, s.className, s.parentPhone || "", info.shortLabel, s.parentPhoneUpdatedAt || "", faceOk ? "Tersimpan" : "Belum"];
        }));
        ui().toast("Ekspor Selesai", inc.length + " siswa yang perlu dilengkapi/dikonfirmasi WA atau wajah diunduh.", "CSV");
      });
    }
    var btnStuScope = root.querySelector("#btnStuToggleScope");
    if (btnStuScope) {
      btnStuScope.addEventListener("click", function () {
        ctx.stuClass = ctx.stuClass === "__SCOPE__" ? "ALL" : "__SCOPE__";
        ctx.render();
      });
    }

    var btnClearAll = root.querySelector("#btnClearStuAll");
    if (btnClearAll) {
      btnClearAll.addEventListener("click", function () {
        if (!canDelStu) { ui().toast("Otoritas Dibatasi", "Pengosongan daftar siswa hanya dapat dilakukan oleh Admin.", "OTORITAS"); return; }
        ui().confirm("Kosongkan Daftar Siswa?", "Semua " + st.students.length + " data siswa akan dihapus agar Anda dapat mengimpor ulang daftar baru yang bersih.", function () {
          S.mutate(function (s) { s.students = []; ctx.editStudentId = null; }, "Kosongkan Daftar Siswa");
          ui().toast("Daftar Siswa Dikosongkan", "Silakan impor CSV/XLSX atau tambah siswa baru.", "BERSIH");
        }, "Ya, Kosongkan");
      });
    }

    var btnDlTpl = root.querySelector("#btnDlStuTpl");
    if (btnDlTpl) {
      btnDlTpl.addEventListener("click", function () {
        S.downloadBlob("template_impor_siswa.csv", S.sampleStudentCsvTemplate(), "text/csv;charset=utf-8");
        ui().toast("Template Diunduh", "Gunakan file template_impor_siswa.csv sebagai acuan kolom NIS;NISN;Nama;LP;Kelas;TglLahir;WAOrtu;Status.", "CSV");
      });
    }

    var btnCancelStu = root.querySelector("#btnCancelEditStu");
    if (btnCancelStu) btnCancelStu.addEventListener("click", function () { ctx.editStudentId = null; ctx.render(); });

    var stuFormEl = root.querySelector("#studentForm");
    if (stuFormEl) stuFormEl.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!canEditStu) { ui().toast("Otoritas Ditolak", "Hanya Admin/TU yang berhak mengubah data siswa.", "PERINGATAN"); return; }
      var rawWa = root.querySelector("#stuWa").value.trim();
      if (rawWa && typeof S.isValidWaNumber === "function" && !S.isValidWaNumber(rawWa)) {
        ui().toast("Nomor WA Tidak Valid", "Masukkan No. WA aktif 10–15 digit (misal 081234567890) atau kosongkan sementara.", "PERINGATAN");
        return;
      }
      var cleanWa = rawWa && typeof S.normalizeWaNumber === "function" ? S.normalizeWaNumber(rawWa) : rawWa;
      var rec = {
        id: editStu ? editStu.id : S.uid("stu"),
        name: root.querySelector("#stuName").value.trim(),
        nis: root.querySelector("#stuNis").value.trim(),
        nisn: root.querySelector("#stuNisn").value.trim(),
        className: root.querySelector("#stuClass").value.trim(),
        birthDate: root.querySelector("#stuDob").value.trim(),
        parentPhone: cleanWa,
        parentPhoneUpdatedAt: cleanWa ? ((editStu && editStu.parentPhone === cleanWa && editStu.parentPhoneUpdatedAt) ? editStu.parentPhoneUpdatedAt : S.todayIso()) : (editStu ? (editStu.parentPhoneUpdatedAt || "") : ""),
        faceEnrolled: editStu ? Boolean(editStu.faceEnrolled) : false,
        faceEnrolledAt: editStu ? (editStu.faceEnrolledAt || "") : "",
        faceTemplateHash: editStu ? (editStu.faceTemplateHash || "") : "",
        gender: root.querySelector("#stuGender").value,
        status: root.querySelector("#stuStatus").value
      };
      ctx.editStudentId = null;
      S.mutate(function (s) {
        if (editStu) {
          s.students = s.students.map(function (x) { return x.id === rec.id ? rec : x; });
          S.updateStudentCascade(rec.id, rec);
        } else {
          s.students.push(rec);
          S.syncStudentsToModules();
        }
      }, editStu ? "Edit Siswa" : "Tambah Siswa", rec.name + " (" + rec.className + ")");
      ui().toast(editStu ? "Data Siswa Diperbarui" : "Siswa Ditambahkan", rec.name + " (" + rec.className + ") disinkronkan ke Nilai & Presensi.", "SUKSES");
    });

    var stuCsvEl = root.querySelector("#stuCsvInput");
    if (stuCsvEl) stuCsvEl.addEventListener("change", function (e) {
      if (!canEditStu) return;
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var mode = (root.querySelector("#stuImportMode") && root.querySelector("#stuImportMode").value) || "append";
      function commitStuImport(parsed, selMode, dupPolicy) {
        if (!parsed || !parsed.students.length) {
          ui().toast("Impor Gagal / Kosong", "Tidak ada baris siswa valid ditemukan. Unduh Template CSV untuk format contoh.", "PERINGATAN");
          return;
        }
        var mergeRes = typeof S.mergeImportedStudents === "function"
          ? S.mergeImportedStudents(st.students, parsed.students, selMode, dupPolicy || "skip")
          : { list: selMode === "replace" ? parsed.students.slice() : st.students.concat(parsed.students), added: parsed.students.length, updated: 0, skippedDup: 0, updatedRecords: [], dupIssues: [] };
        ctx.stuReadyFilter = "ALL";
        ctx.stuClsFilter = "ALL";
        ctx.editStudentId = null;
        S.mutate(function (s) {
          s.students = mergeRes.list;
          (mergeRes.updatedRecords || []).forEach(function (ur) {
            if (typeof S.updateStudentCascade === "function") S.updateStudentCascade(ur.id, ur);
          });
          S.syncStudentsToModules();
        }, "Impor Siswa", (mergeRes.added + mergeRes.updated) + " siswa (" + selMode + ")");
        if (typeof global.SimClearWsFormDirty === "function") {
          global.SimClearWsFormDirty({ afterSave: true, clearDraftId: "stuForm", render: true });
        } else {
          ctx.render();
        }
        var parts = [];
        if (mergeRes.added) parts.push(mergeRes.added + " baru");
        if (mergeRes.updated) parts.push(mergeRes.updated + " diperbarui");
        if (mergeRes.skippedDup) parts.push(mergeRes.skippedDup + " duplikat dilewati");
        if (parsed.skipped) parts.push(parsed.skipped + " dilewati");
        if (parsed.noWa) parts.push(parsed.noWa + " WA belum valid");
        ui().toast("Impor Siswa Berhasil", (parts.length ? parts.join(" • ") : parsed.students.length + " siswa") + " & disinkronkan otomatis.", "IMPOR");
      }
      function applyParsed(parsed) {
        if (!parsed || !parsed.students.length) {
          ui().toast("Impor Gagal / Kosong", "Tidak ada baris siswa valid ditemukan. Unduh Template CSV untuk format contoh.", "PERINGATAN");
          return;
        }
        var u = ui();
        if (typeof u.openImportPreviewModal === "function" && parsed.rawRows && parsed.rawRows.length) {
          u.openImportPreviewModal({
            title: "Pratinjau Impor Siswa (" + file.name + ")",
            listKey: "students",
            rawRows: parsed.rawRows,
            headerIdx: parsed.headerIdx,
            initialMap: parsed.colMap,
            initialParsed: parsed,
            mode: mode,
            dupPolicy: "skip",
            logFilename: "log_impor_siswa_bermasalah.csv",
            fields: [
              { key: "name", label: "Nama Lengkap *" },
              { key: "nis", label: "NIS" },
              { key: "nisn", label: "NISN" },
              { key: "gender", label: "L / P" },
              { key: "className", label: "Kelas / Rombel" },
              { key: "birthDate", label: "Tgl Lahir" },
              { key: "parentPhone", label: "No. WA Ortu" },
              { key: "status", label: "Status" }
            ],
            columns: [
              { key: "nis", label: "NIS" },
              { key: "name", label: "Nama" },
              { key: "className", label: "Kelas" },
              { key: "parentPhone", label: "WA Ortu" }
            ],
            reparse: function (cmap) { return S.parseStudentRows(parsed.rawRows, cmap); },
            detectDuplicates: function (items) {
              return typeof S.detectStudentDuplicates === "function" ? S.detectStudentDuplicates(st.students, items) : { dupMap: {}, count: 0 };
            },
            onConfirm: function (res) { commitStuImport(res.parsed, res.mode, res.dupPolicy); }
          });
        } else {
          commitStuImport(parsed, mode, "skip");
        }
      }
      var resetStuInp = function () { try { e.target.value = ""; } catch (err) {} };
      if (/\.xlsx$/i.test(file.name)) {
        file.arrayBuffer().then(function (buf) { return S.readXlsxRowsFromArrayBuffer(buf); }).then(function (rows) {
          applyParsed(S.parseStudentRows(rows));
          resetStuInp();
        }).catch(function (err) {
          resetStuInp();
          ui().toast("Gagal Membaca Excel", err && err.message ? err.message : "Format .xlsx tidak terbaca.", "ERROR");
        });
      } else {
        var reader = new FileReader();
        reader.onload = function () {
          applyParsed(S.parseStudentsCsv(String(reader.result || "")));
          resetStuInp();
        };
        reader.onerror = function () {
          resetStuInp();
          ui().toast("Gagal Membaca CSV", "File CSV tidak dapat dibaca browser.", "ERROR");
        };
        reader.readAsText(file);
      }
    });

    root.querySelector("#btnExportStuCsv").addEventListener("click", function () {
      S.exportCsv("daftar_siswa.csv", ["NIS", "NISN", "Nama", "LP", "Kelas", "TglLahir", "WAOrtu", "Status"], st.students.map(function (x) {
        return [x.nis, x.nisn, x.name, x.gender, x.className, x.birthDate, x.parentPhone, x.status];
      }));
    });

    root.querySelector("#btnPrintCardsQr").addEventListener("click", function () {
      if (!st.students.length) { ui().toast("Data Kosong", "Tambahkan siswa terlebih dahulu sebelum mencetak kartu QR.", "INFO"); return; }
      var targetList = filtered.length ? filtered : st.students;
      if (typeof S.openStudentCardsPrint === "function") {
        S.openStudentCardsPrint({
          students: targetList,
          mode: "A4-P-2x5",
          cutMarks: true,
          titleSuffix: (clsFilter && clsFilter !== "ALL" && clsFilter !== "__SCOPE__") ? clsFilter : (clsFilter === "__SCOPE__" ? "Kelas Ampu" : "Semua Kelas")
        });
        return;
      }
      var cardsHtml = '<div style="display:grid;grid-template-columns:repeat(2,85.6mm);gap:2.2mm 6mm;justify-content:center;">' +
        targetList.map(function (x) {
          var qr = typeof S.buildStudentQrPayload === "function" ? S.buildStudentQrPayload(x) : ("SIMSEKOLAH|NIS:" + (x.nis || "-"));
          var qrSvg = typeof S.buildRealQrSvg === "function" ? S.buildRealQrSvg(qr, 58) : S.buildQrMatrixSvg(qr, 58);
          return '<div style="width:85.6mm;height:53.98mm;border:0.35mm solid #0d6e66;border-radius:2.8mm;padding:2mm;box-sizing:border-box;page-break-inside:avoid;"><strong>' + S.esc(x.name) + '</strong><br>' + qrSvg + '</div>';
        }).join("") + '</div>';
      S.openPrintReport({ title: "Cetak Batch Kartu Pelajar QR (KTP A4 2x5)", docType: "KARTU PELAJAR QR", bodyHtml: cardsHtml });
    });

    root.querySelector("#btnPrintStickerQr")?.addEventListener("click", function () {
      if (global.SimQrAddons && typeof global.SimQrAddons.openStickerQrPrint === "function") {
        var lbl = (clsFilter && clsFilter !== "ALL" && clsFilter !== "__SCOPE__") ? clsFilter : (clsFilter === "__SCOPE__" ? "Kelas Ampu" : "Semua Kelas");
        global.SimQrAddons.openStickerQrPrint(filtered, lbl);
      }
    });

    root.querySelector("#btnZipClassQr")?.addEventListener("click", function () {
      if (global.SimQrAddons && typeof global.SimQrAddons.downloadClassStudentsQrZip === "function") {
        var lbl = (clsFilter && clsFilter !== "ALL" && clsFilter !== "__SCOPE__") ? clsFilter : (clsFilter === "__SCOPE__" ? "Kelas_Ampu" : "Semua_Kelas");
        global.SimQrAddons.downloadClassStudentsQrZip(filtered, lbl);
      }
    });

    root.querySelector("#btnCheckDupNames")?.addEventListener("click", function () {
      if (global.SimQrAddons && typeof global.SimQrAddons.openDuplicateNamesModal === "function") {
        global.SimQrAddons.openDuplicateNamesModal();
      }
    });
    root.querySelector("#btnAuditNisnDapodik")?.addEventListener("click", function () {
      if (global.SimMenuAddons && typeof global.SimMenuAddons.openNisnAuditModal === "function") {
        global.SimMenuAddons.openNisnAuditModal();
      }
    });

    root.querySelector("#btnPrintBukuInduk").addEventListener("click", function () {
      var tbl = '<table class="rpt"><thead><tr><th>No</th><th>NIS</th><th>NISN</th><th>Nama Lengkap</th><th>L/P</th><th>Kelas</th><th>Status</th></tr></thead><tbody>' +
        filtered.map(function (x, i) {
          return '<tr><td>' + (i + 1) + '</td><td>' + S.esc(x.nis) + '</td><td>' + S.esc(x.nisn) + '</td><td>' + S.esc(x.name) + '</td><td>' + S.esc(x.gender) + '</td><td>' + S.esc(x.className) + '</td><td>' + S.esc(x.status) + '</td></tr>';
        }).join("") + '</tbody></table>';
      S.openPrintReport({ title: "Buku Induk Peserta Didik", docType: "BUKU INDUK", bodyHtml: tbl });
    });

    root.querySelectorAll("[data-card-stu]").forEach(function (b) {
      b.addEventListener("click", function () {
        var s = st.students.find(function (x) { return x.id === b.getAttribute("data-card-stu"); });
        if (s && typeof S.openStudentCardsPrint === "function") {
          S.openStudentCardsPrint({ students: [s], mode: "A4-P-2x5", cutMarks: true, titleSuffix: s.className || "Siswa" });
        }
      });
    });

    root.querySelectorAll("[data-mutasi-stu]").forEach(function (b) {
      b.addEventListener("click", function () {
        var s = st.students.find(function (x) { return x.id === b.getAttribute("data-mutasi-stu"); });
        if (!s) return;
        var lCfg = st.letterSettings || {};
        var srMod = global.SimSuratResmi;
        var noMut = srMod
          ? srMod.buildLetterNumber({ seq: st.outgoingMailSeq || 1, classCode: "422.1", schoolMailCode: lCfg.schoolMailCode || (st.school.npsn || "SEKOLAH"), dateIso: S.todayIso(), pattern: lCfg.numberPattern })
          : (String(st.outgoingMailSeq || 1).padStart(3, "0") + "/422.1/" + (st.school.npsn || "SIM") + "/" + new Date().getFullYear());
        var mutBody = srMod
          ? srMod.getTemplateById("mutasi").buildHtml({
              mailNumber: noMut, targetName: s.name, targetNis: (s.nis || "-") + (s.nisn ? " / " + s.nisn : ""),
              targetBirth: s.birthDate || "-", targetClass: s.className || "-",
              parentName: s.parentPhone ? ("Wali (" + s.parentPhone + ")") : "-",
              targetSchool: "Sekolah Tujuan / Sesuai Permohonan Wali",
              reason: "Mengikuti permohonan pindah / mutasi orang tua/wali peserta didik",
              penutup: "Peserta didik tersebut telah tercatat menyelesaikan administrasi sekolah dan dapat diproses mutasi pada aplikasi Dapodik. Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya."
            }, { school: st.school, settings: lCfg })
          : ('<p><strong>Nomor: ' + S.esc(noMut) + '</strong></p><p>Yang bertanda tangan di bawah ini Kepala ' + S.esc(st.school.schoolName || "Sekolah") + ' menerangkan bahwa peserta didik:</p><p><strong>Nama:</strong> ' + S.esc(s.name) + '<br><strong>NIS / NISN:</strong> ' + S.esc(s.nis + " / " + (s.nisn || "-")) + '<br><strong>Kelas:</strong> ' + S.esc(s.className) + '</p><p>Telah tercatat dan dinyatakan dapat melanjutkan administrasi pindah/mutasi sesuai ketentuan yang berlaku.</p>');
        S.openPrintReport({
          title: "Surat Keterangan Mutasi / Pindah Sekolah",
          docType: "SURAT MUTASI",
          qrPayload: "SIMSEKOLAH|MUTASI|NO:" + noMut + "|NIS:" + s.nis + "|NAMA:" + s.name,
          bodyHtml: mutBody
        });
      });
    });

    root.querySelectorAll("[data-reset-face-stu]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditStu) return;
        var sid = b.getAttribute("data-reset-face-stu");
        var target = st.students.find(function (x) { return x.id === sid; });
        if (!target) return;
        ui().confirm("Reset Wajah Siswa", "Hapus rekaman foto & ciri wajah milik \"" + target.name + "\" agar dapat merekam ulang dari awal?", function () {
          S.mutate(function (s) {
            s.students = s.students.map(function (x) {
              if (x.id !== sid) return x;
              return Object.assign({}, x, {
                faceEnrolled: false,
                faceEnrolledAt: "",
                faceTemplateHash: "",
                faceDescriptor: null,
                faceDescriptors: [],
                faceThumb: "",
                faceEngine: ""
              });
            });
          }, "Reset Wajah Siswa", target.name);
          ui().toast("Wajah Direset", "Rekaman wajah " + target.name + " telah dikosongkan.", "INFO");
          ctx.render();
        });
      });
    });

    root.querySelectorAll("[data-edit-stu]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditStu) { ui().toast("Otoritas Dibatasi", "Data siswa dikelola oleh Admin Sekolah.", "OTORITAS"); return; }
        var sid = b.getAttribute("data-edit-stu");
        var target = S.getState().students.find(function (x) { return x.id === sid; });
        if (!target) {
          ui().toast("Siswa Tidak Ditemukan", "Data siswa dengan ID tersebut tidak ditemukan.", "INFO");
          return;
        }
        var u = ui();
        if (typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Data Siswa — " + target.name,
            fields: [
              { id: "nis", label: "NIS", value: target.nis, required: true, placeholder: "Contoh: 10007" },
              { id: "nisn", label: "NISN", value: target.nisn, placeholder: "Contoh: 0091200001" },
              { id: "name", label: "Nama Lengkap Siswa", value: target.name, required: true, full: true },
              { id: "className", label: "Kelas / Rombel", value: target.className, required: true, placeholder: "VII-A / IX-D" },
              { id: "gender", label: "Jenis Kelamin (L/P)", type: "select", value: target.gender === "P" ? "P" : "L", options: [["L", "L (Laki-laki)"], ["P", "P (Perempuan)"]] },
              { id: "birthDate", label: "Tanggal Lahir (Login Ortu)", value: target.birthDate, placeholder: "15-08-2013" },
              { id: "parentPhone", label: "No. WA Orang Tua", value: target.parentPhone, placeholder: "+628xxxxxxxxxx" },
              { id: "status", label: "Status Siswa", type: "select", value: target.status || "Aktif", options: ["Aktif", "PPDB Baru", "Pindah/Lulus"], full: true }
            ],
            onSave: function (vals, setErr) {
              if (!vals.name || !vals.nis) {
                setErr("Nama Lengkap Siswa dan NIS wajib diisi.");
                return false;
              }
              if (vals.parentPhone && typeof S.isValidWaNumber === "function" && !S.isValidWaNumber(vals.parentPhone)) {
                setErr("No. WA Orang Tua tidak valid. Gunakan nomor aktif 10–15 digit (misal 081234567890).");
                return false;
              }
              var cleanWa = vals.parentPhone && typeof S.normalizeWaNumber === "function" ? S.normalizeWaNumber(vals.parentPhone) : (vals.parentPhone || "");
              var rec = {
                id: target.id,
                nis: vals.nis,
                nisn: vals.nisn || "",
                name: vals.name,
                className: vals.className || "VII-A",
                gender: vals.gender === "P" ? "P" : "L",
                birthDate: vals.birthDate || "",
                parentPhone: cleanWa,
                parentPhoneUpdatedAt: cleanWa ? ((target.parentPhone === cleanWa && target.parentPhoneUpdatedAt) ? target.parentPhoneUpdatedAt : S.todayIso()) : (target.parentPhoneUpdatedAt || ""),
                faceEnrolled: Boolean(target.faceEnrolled),
                faceEnrolledAt: target.faceEnrolledAt || "",
                faceTemplateHash: target.faceTemplateHash || "",
                status: vals.status || "Aktif"
              };
              S.mutate(function (s) {
                s.students = s.students.map(function (x) { return x.id === rec.id ? rec : x; });
                S.updateStudentCascade(rec.id, rec);
              }, "Edit Siswa", rec.name + " (" + rec.className + ")");
              u.toast("Data Siswa Diperbarui", rec.name + " (" + rec.className + ") disinkronkan ke Nilai, Presensi & 7 Kebiasaan.", "TERSIMPAN");
            }
          });
        } else {
          ctx.editStudentId = sid;
          ctx.render();
        }
      });
    });

    root.querySelectorAll("[data-del-stu]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canDelStu) { ui().toast("Otoritas Dibatasi", "Penghapusan data siswa hanya dapat dilakukan oleh Admin.", "OTORITAS"); return; }
        var id = b.getAttribute("data-del-stu");
        var target = st.students.find(function (x) { return x.id === id; });
        if (!target) return;
        ui().confirm("Hapus Data Siswa", "Hapus siswa \"" + target.name + "\" (" + target.className + ") dari Daftar Siswa?", function () {
          S.mutate(function (s) {
            s.students = s.students.filter(function (x) { return x.id !== id; });
            if (ctx.editStudentId === id) ctx.editStudentId = null;
          }, "Hapus Siswa", target.name);
          ui().toast("Siswa Dihapus", target.name, "HAPUS");
        }, "Hapus");
      });
    });
  };

  // =========================================================================
  // 3. ABSENSI QR + TTS KIOSK, MATRIKS 1-31 & IZIN ONLINE ORANG TUA
  // =========================================================================
  CoreModules.attendance = function (root, ctx) {
    var S = getStore();
    var st = S.getState();
    var sub = ctx.subTab || "daily";
    var dateIso = ctx.attDate || S.todayIso();
    var canEditAtt = typeof S.canRole === "function" ? S.canRole("manageAttendance") : true;
    var tScopeAtt = typeof S.getTeacherScope === "function" ? S.getTeacherScope() : { hasScope: false, classes: [] };
    var attClsFilter = String(ctx.attClass || "ALL");
    var attClassList = Array.from(new Set(st.students.map(function (x) { return x.className; }).filter(Boolean))).sort();
    var scopedAttStudents = st.students.filter(function (stu) {
      return attClsFilter === "ALL" || (attClsFilter === "__SCOPE__" ? (tScopeAtt.classes.length ? tScopeAtt.classes.indexOf(stu.className) >= 0 : true) : stu.className === attClsFilter);
    });
    var attFilterHtml = '<select id="attClsFilter" class="select" style="width:175px;"><option value="ALL">Semua Kelas (' + st.students.length + ')</option>' +
      (tScopeAtt.hasScope && tScopeAtt.classes.length ? '<option value="__SCOPE__" ' + (attClsFilter === "__SCOPE__" ? "selected" : "") + '>Kelas Ampu Saya (' + S.esc(tScopeAtt.classes.join(", ")) + ')</option>' : '') +
      attClassList.map(function (c) { return '<option value="' + S.esc(c) + '" ' + (attClsFilter === c ? "selected" : "") + '>' + S.esc(c) + '</option>'; }).join("") + '</select>';

    var html = '<div class="ws-subtabs">' +
      '<button type="button" class="ws-subtab ' + (sub === "daily" ? "is-active" : "") + '" data-sub="daily">Presensi Harian &amp; Mode Kiosk QR/TTS</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "matrix" ? "is-active" : "") + '" data-sub="matrix">Matriks 1–31 &amp; WA Belum Hadir</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "leave" ? "is-active" : "") + '" data-sub="leave">Izin &amp; Sakit Online (' + st.leaveRequests.filter(function (l) { return l.status === "PENDING"; }).length + ')</button>' +
      '</div>' +
      (!canEditAtt ? '<div class="sub-card" data-authority-banner="1" style="margin-bottom:12px;border-color:var(--accent);background:color-mix(in srgb,var(--accent) 8%,transparent);font-size:0.82rem;"><strong>Mode Baca Otoritas (' + S.esc(S.roleDisplayLabel ? S.roleDisplayLabel() : "Supervisi") + '):</strong> Pengubahan presensi &amp; persetujuan izin online hanya dilakukan oleh Guru / Wali Kelas &amp; Admin. Rekap matriks 1–31 tetap bisa dicetak.</div>' : '');

    if (sub === "matrix") {
      var monthPrefix = dateIso.slice(0, 7);
      var days = [];
      for (var d = 1; d <= 31; d++) days.push(String(d).padStart(2, "0"));
      html += '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">' +
        '<input type="month" id="attMonthPick" class="input" style="width:170px;" value="' + S.esc(monthPrefix) + '" />' +
        attFilterHtml +
        '<button type="button" class="btn-outline btn-sm" id="btnPrintMatrix">' + ico("printer", 14) + ' Cetak Matriks 1–31 PDF</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnCsvMatrix">Ekspor CSV Matriks</button>' +
        '<button type="button" class="btn-primary btn-sm" id="btnWaAbsent">' + ico("message", 14) + ' WA Semua Belum Hadir Hari Ini</button>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Siswa</th><th>Kls</th>' +
        days.map(function (dd) { return '<th style="padding:4px;text-align:center;">' + dd + '</th>'; }).join("") +
        '<th>H</th><th>S/I</th><th>A</th></tr></thead><tbody>' +
        scopedAttStudents.map(function (stu) {
          var map = {};
          st.attendance.filter(function (a) { return a.studentId === stu.id && a.date.indexOf(monthPrefix) === 0; }).forEach(function (a) {
            map[a.date.slice(8, 10)] = a.status;
          });
          var h = 0, si = 0, al = 0;
          var cells = days.map(function (dd) {
            var v = map[dd] || "-";
            if (v === "H" || v === "T") h++;
            else if (v === "S" || v === "I") si++;
            else if (v === "A") al++;
            return '<td style="padding:4px;text-align:center;font-weight:700;">' + S.esc(v) + '</td>';
          }).join("");
          return '<tr><td><strong>' + S.esc(stu.name) + '</strong></td><td>' + S.esc(stu.className) + '</td>' + cells + '<td>' + h + '</td><td>' + si + '</td><td>' + al + '</td></tr>';
        }).join("") +
        '</tbody></table></div>';
    } else if (sub === "leave") {
      html += '<div class="panel-card" style="margin-bottom:12px;"><h4>Antrean Pengajuan Izin / Sakit Orang Tua</h4>' +
        '<p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px;">Menyetujui pengajuan otomatis mencatat presensi siswa sebagai Izin (I) atau Sakit (S).</p>' +
        (st.leaveRequests.length ? st.leaveRequests.map(function (lr) {
          return '<div class="agenda-item" style="margin-bottom:8px;"><div>' +
            '<span class="badge">' + S.esc(lr.type) + ' • ' + S.esc(lr.status) + '</span>' +
            '<div style="font-weight:700;margin-top:3px;">' + S.esc(lr.studentName) + ' (' + S.esc(lr.className) + ') — ' + S.esc(lr.date) + '</div>' +
            '<div style="font-size:0.8rem;color:var(--text-muted);">Alasan: ' + S.esc(lr.reason) + '</div></div>' +
            '<div class="action-row">' +
            (lr.status === "PENDING" ? '<button type="button" class="btn-primary btn-sm" data-approve-lr="' + S.esc(lr.id) + '">Setujui</button><button type="button" class="btn-outline btn-sm" data-reject-lr="' + S.esc(lr.id) + '">Tolak</button>' : "") +
            '<button type="button" class="btn-danger btn-sm" data-del-lr="' + S.esc(lr.id) + '">' + ico("trash", 13) + ' Hapus</button></div>' +
            '</div>';
        }).join("") : '<div class="sub-card">Belum ada pengajuan izin/sakit. Orang tua dapat mengirimnya melalui Portal Siswa / Orang Tua.</div>') +
        '</div>';
    } else {
      var gCfg = st.gateConfig || {};
      var GSRef = global.SimGateScanner;
      var offlineQLen = (GSRef && typeof GSRef.getOfflineQueue === "function") ? GSRef.getOfflineQueue().length : 0;
      var devOptIn = (GSRef && typeof GSRef.isDeviceAutoOn === "function") ? GSRef.isDeviceAutoOn() : false;
      var schedInfo = (GSRef && typeof GSRef.getScheduleStatus === "function") ? GSRef.getScheduleStatus() : { label: "Jadwal Auto-ON non-aktif (manual).", active: false, enabled: false };
      var daysIsSix = !Array.isArray(gCfg.autoDays) || gCfg.autoDays.indexOf(6) >= 0;
      html += '<div class="panel-card" style="margin-bottom:12px;border-color:color-mix(in srgb,var(--accent) 45%,var(--border));">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<div><h4 style="margin:0;">Absensi Gerbang Pagi — Deteksi Wajah &amp; QR Kartu Pelajar (Semua Perangkat)</h4>' +
          '<div style="font-size:0.78rem;color:var(--text-muted);margin-top:3px;">Real-time otomatis tanpa klik ambil foto. Mendukung Android, iPhone/iPad, Tablet, Laptop &amp; Mac. Bila jaringan mati, masuk <strong>antrean offline otomatis</strong> &amp; sinkron saat online.</div></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="btn-primary btn-sm" id="btnOpenGateHybrid">' + ico("camera", 14) + ' Wajah &amp; QR Paralel</button>' +
            '<button type="button" class="btn-outline btn-sm" id="btnOpenGateFace">Kamera Wajah</button>' +
            '<button type="button" class="btn-outline btn-sm" id="btnOpenGateQr">' + ico("idCard", 14) + ' Scan QR Kartu</button>' +
            '<button type="button" class="btn-outline btn-sm" id="btnCopyAbsentPerClass">' + ico("message", 14) + ' WA Belum Hadir</button>' +
            '<button type="button" class="btn-outline btn-sm" id="btnPrintGatePdf">' + ico("printer", 14) + ' Rekap Pagi PDF</button>' +
            '<button type="button" class="btn-outline btn-sm" id="btnCsvGateDaily">Rekap Pagi CSV</button>' +
            '<button type="button" class="btn-outline btn-sm" id="btnAlphaStreakCheck" title="Deteksi siswa Alpha >=3 hari beruntun + draf WA/Surat">Cek Alpha ≥3 Hari</button>' +
            (offlineQLen > 0 ? '<button type="button" class="btn-outline btn-sm" id="btnFlushGateQueue">Sinkron Antrean (' + offlineQLen + ')</button>' : '') +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:10px;padding-top:8px;border-top:1px dashed var(--border);font-size:0.78rem;">' +
          '<label style="display:inline-flex;align-items:center;gap:5px;"><input type="checkbox" id="chkGateBilingualTts" ' + (gCfg.ttsBilingual !== false ? "checked" : "") + ' /> Sapaan Suara ID + EN</label>' +
          '<label style="display:inline-flex;align-items:center;gap:5px;"><input type="checkbox" id="chkGateFillLight" ' + (gCfg.fillLightDefault ? "checked" : "") + ' /> Lampu Layar Otomatis</label>' +
          '<label style="display:inline-flex;align-items:center;gap:5px;"><input type="checkbox" id="chkGateTatibLate" ' + (gCfg.tatibAutoLate ? "checked" : "") + ' /> Auto-Catat Poin TATIB jika telat &ge; <input id="inpGateTatibGrace" type="number" min="1" max="60" class="input" style="width:52px;padding:2px 6px;" value="' + (Number(gCfg.tatibLateGraceMin) || 10) + '" /> mnt</label>' +
        '</div>' +
        '<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--accent) 6%,var(--surface));border:1px solid color-mix(in srgb,var(--accent) 26%,var(--border));font-size:0.77rem;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<strong>Jadwal Kamera Auto-ON &amp; Privasi Perangkat Kiosk</strong>' +
            '<span id="gateSchedStatusBadge" class="badge ' + (schedInfo.active ? "badge-ok" : (schedInfo.enabled && devOptIn ? "badge-warn" : "")) + '" style="font-size:0.7rem;">' + S.esc(schedInfo.label) + '</span>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">' +
            '<label style="display:inline-flex;align-items:center;gap:5px;font-weight:700;"><input type="checkbox" id="chkGateAutoSched" ' + (gCfg.autoScheduleEnabled ? "checked" : "") + ' /> Aktifkan Jadwal Auto-ON</label>' +
            '<label style="display:inline-flex;align-items:center;gap:4px;">Mulai <input type="time" id="inpGateAutoStart" class="input" style="width:104px;padding:2px 6px;" value="' + S.esc(gCfg.autoStartHm || "06:15") + '" /></label>' +
            '<label style="display:inline-flex;align-items:center;gap:4px;">Tutup <input type="time" id="inpGateAutoEnd" class="input" style="width:104px;padding:2px 6px;" value="' + S.esc(gCfg.autoEndHm || "07:30") + '" /></label>' +
            '<select id="selGateAutoDays" class="select" style="width:auto;padding:3px 8px;font-size:0.76rem;"><option value="6"' + (daysIsSix ? " selected" : "") + '>Sen–Sab</option><option value="5"' + (!daysIsSix ? " selected" : "") + '>Sen–Jum</option></select>' +
            '<label style="display:inline-flex;align-items:center;gap:5px;"><input type="checkbox" id="chkGateAutoClose" ' + (gCfg.autoCloseOnEnd !== false ? "checked" : "") + ' /> Auto-OFF saat selesai</label>' +
            '<label style="display:inline-flex;align-items:center;gap:5px;"><input type="checkbox" id="chkGateSkipHoliday" ' + (gCfg.skipHolidays !== false ? "checked" : "") + ' /> Lewati Minggu &amp; Libur</label>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);">' +
            '<label style="display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--accent);"><input type="checkbox" id="chkGateDeviceOptIn" ' + (devOptIn ? "checked" : "") + ' /> Jadikan Perangkat Ini Kiosk Auto-ON Gerbang</label>' +
            '<span id="gateDeviceBadge" style="font-size:0.72rem;color:var(--text-muted);">' + (devOptIn ? "Aktif di perangkat ini saja (izin kamera 1× di browser)." : "Perangkat biasa — kamera tidak akan menyala sendiri.") + '</span>' +
            '<label style="display:inline-flex;align-items:center;gap:5px;margin-left:auto;">Engine Wajah: ' +
              '<select id="selGateFaceEngine" class="select" style="width:auto;padding:3px 8px;font-size:0.74rem;">' +
                '<option value="local96d"' + ((gCfg.faceEngineMode || "local96d") === "local96d" ? " selected" : "") + '>Local 96-D (100% Offline, Cepat)</option>' +
                '<option value="hybrid-neural"' + (gCfg.faceEngineMode === "hybrid-neural" ? " selected" : "") + '>Hybrid Neural 128-D + Fallback 96-D</option>' +
              '</select>' +
            '</label>' +
          '</div>' +
        '</div></div>' +
        '<div class="grid-2" style="margin-bottom:14px;">' +
        '<div class="sub-card"><h4>Mode Kiosk Gerbang (Scan QR / USB / Input NIS + Suara TTS)</h4>' +
        '<div style="display:flex;gap:8px;margin:8px 0;">' +
        '<input id="kioskInput" class="input" placeholder="Ketik/Scan NIS, NISN, atau Payload QR Kartu Pelajar..." />' +
        '<button type="button" class="btn-primary btn-sm" id="btnKioskCheckIn">' + ico("volume", 14) + ' Absen</button>' +
        '</div><div id="kioskStatus" style="font-size:0.8rem;color:var(--accent);font-weight:700;">Siap mencatat kehadiran &amp; menyapa suara siswa.</div></div>' +
        '<div class="sub-card"><h4>Tanggal Presensi &amp; Filter Kelas</h4>' +
        '<div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap;">' +
        '<input type="date" id="attDatePick" class="input" style="width:155px;" value="' + S.esc(dateIso) + '" />' +
        attFilterHtml +
        '<button type="button" class="btn-outline btn-sm" id="btnMarkAllHadir">Semua Hadir</button>' +
        '</div></div></div>' +
        (function () {
          var top5 = (global.SimGateScanner && typeof global.SimGateScanner.computeTopDisciplined === "function")
            ? global.SimGateScanner.computeTopDisciplined(30, 5)
            : [];
          if (!top5.length) return "";
          return '<div class="sub-card" style="margin-bottom:12px;border-color:rgba(245,158,11,0.45);background:color-mix(in srgb,#f59e0b 7%,var(--surface));">' +
            '<div style="font-size:0.78rem;font-weight:800;margin-bottom:6px;color:#d97706;">&#127942; Apresiasi Siswa Paling Disiplin (Top 5 Hadir Paling Awal — 30 Hari Terakhir)</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
            top5.map(function (t, i) {
              return '<span class="badge badge-ok" style="font-size:0.72rem;padding:4px 9px;">#' + (i + 1) + ' ' + S.esc(t.name) + ' (' + S.esc(t.className) + ') • ' + t.onTimeDays + ' hr' + (t.avgHm !== "-" ? (' • rata ' + t.avgHm) : '') + '</span>';
            }).join("") + '</div></div>';
        })() +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>NIS</th><th>Nama Siswa</th><th>Kelas</th><th>Status Hari Ini</th><th>Catatan &amp; Aksi</th></tr></thead><tbody>' +
        (scopedAttStudents.length ? scopedAttStudents.map(function (stu) {
          var rec = st.attendance.find(function (a) { return a.studentId === stu.id && a.date === dateIso; });
          var cur = rec ? rec.status : "-";
          var btns = ["H", "T", "I", "S", "A"].map(function (code) {
            return '<button type="button" class="ws-subtab ' + (cur === code ? "is-active" : "") + '" data-att-stu="' + S.esc(stu.id) + '" data-att-val="' + code + '">' + code + '</button>';
          }).join(" ");
          return '<tr><td>' + S.esc(stu.nis) + '</td><td><strong>' + S.esc(stu.name) + '</strong>' + (rec && rec.note ? '<br><small style="color:var(--text-muted);">' + S.esc(rec.note) + '</small>' : "") + '</td><td>' + S.esc(stu.className) + '</td><td>' + btns + '</td>' +
            '<td><div class="action-row"><button type="button" class="btn-outline btn-sm" data-edit-att="' + S.esc(stu.id) + '">' + ico("edit", 13) + ' Edit</button><button type="button" class="btn-outline btn-sm" data-wa-stu="' + S.esc(stu.id) + '">' + ico("message", 13) + ' WA Ortu</button></div></td></tr>';
        }).join("") : '<tr><td colspan="5" style="text-align:center;padding:16px;color:var(--text-muted);">Belum ada siswa. Tambahkan di modul Daftar Siswa.</td></tr>') +
        '</tbody></table></div>';
    }

    root.innerHTML = html;

    if (!canEditAtt) {
      root.querySelectorAll("#kioskInput, #btnKioskCheckIn, #btnMarkAllHadir, [data-att-stu], [data-edit-att], [data-approve-lr], [data-reject-lr], [data-del-lr]").forEach(function (el) {
        el.disabled = true;
        el.style.opacity = "0.55";
      });
    }

    root.querySelectorAll("[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-sub")); });
    });
    root.querySelector("#btnAlphaStreakCheck")?.addEventListener("click", function () {
      if (global.SimMenuAddons && typeof global.SimMenuAddons.openAlphaStreakModal === "function") {
        global.SimMenuAddons.openAlphaStreakModal();
      }
    });

    function speakIndo(txt) {
      try {
        if ("speechSynthesis" in window) {
          var u = new SpeechSynthesisUtterance(txt);
          u.lang = "id-ID";
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(u);
        }
      } catch (e) {}
    }

    function setAtt(stu, statusVal, noteTxt) {
      if (!canEditAtt) return;
      S.mutate(function (s) {
        s.attendance = s.attendance.filter(function (a) { return !(a.studentId === stu.id && a.date === dateIso); });
        s.attendance.unshift({ id: S.uid("att"), date: dateIso, studentId: stu.id, name: stu.name, nis: stu.nis, className: stu.className, status: statusVal, note: noteTxt || "" });
      }, "Presensi Siswa", stu.name + " -> " + statusVal + " (" + dateIso + ")");
    }

    var datePick = root.querySelector("#attDatePick");
    if (datePick) datePick.addEventListener("change", function () { ctx.attDate = datePick.value; ctx.render(); });

    var attClsPick = root.querySelector("#attClsFilter");
    if (attClsPick) attClsPick.addEventListener("change", function () { ctx.attClass = attClsPick.value; ctx.render(); });

    var btnAll = root.querySelector("#btnMarkAllHadir");
    if (btnAll) {
      btnAll.addEventListener("click", function () {
        if (!canEditAtt) return;
        S.mutate(function (s) {
          scopedAttStudents.forEach(function (stu) {
            s.attendance = s.attendance.filter(function (a) { return !(a.studentId === stu.id && a.date === dateIso); });
            s.attendance.unshift({ id: S.uid("att"), date: dateIso, studentId: stu.id, name: stu.name, nis: stu.nis, className: stu.className, status: "H", note: "" });
          });
        }, "Presensi Massal", "Semua siswa hadir pada " + dateIso);
      });
    }

    var btnOpenGH = root.querySelector("#btnOpenGateHybrid");
    if (btnOpenGH) btnOpenGH.addEventListener("click", function () {
      if (!canEditAtt) return;
      if (global.SimGateScanner && typeof global.SimGateScanner.openGateModal === "function") {
        global.SimGateScanner.openGateModal({ mode: "hybrid", dateIso: dateIso, onDone: function () { ctx.render(); } });
      }
    });
    var btnOpenGF = root.querySelector("#btnOpenGateFace");
    if (btnOpenGF) btnOpenGF.addEventListener("click", function () {
      if (!canEditAtt) return;
      if (global.SimGateScanner && typeof global.SimGateScanner.openGateModal === "function") {
        global.SimGateScanner.openGateModal({ mode: "face", dateIso: dateIso, onDone: function () { ctx.render(); } });
      }
    });
    var btnOpenGQ = root.querySelector("#btnOpenGateQr");
    if (btnOpenGQ) btnOpenGQ.addEventListener("click", function () {
      if (!canEditAtt) return;
      if (global.SimGateScanner && typeof global.SimGateScanner.openGateModal === "function") {
        global.SimGateScanner.openGateModal({ mode: "qr", dateIso: dateIso, onDone: function () { ctx.render(); } });
      }
    });
    var btnCopyAbs = root.querySelector("#btnCopyAbsentPerClass");
    if (btnCopyAbs) btnCopyAbs.addEventListener("click", function () {
      if (global.SimGateScanner && typeof global.SimGateScanner.buildAbsentWaRecap === "function") {
        var rep = global.SimGateScanner.buildAbsentWaRecap(dateIso);
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(rep.text).catch(function () {});
        }
        ui().toast("Rekap WA Disalin (" + rep.count + " siswa)", "Dikelompokkan per kelas — siap ditempel ke grup WA Wali Kelas.", "WA");
      }
    });
    var btnPrintGate = root.querySelector("#btnPrintGatePdf");
    if (btnPrintGate) btnPrintGate.addEventListener("click", function () {
      var rows = (global.SimGateScanner && typeof global.SimGateScanner.getDailyGateRows === "function")
        ? global.SimGateScanner.getDailyGateRows(dateIso, attClsFilter === "__SCOPE__" ? "ALL" : attClsFilter)
        : [];
      if (!rows.length) { ui().toast("Belum Ada Data", "Belum ada catatan kehadiran pada tanggal " + dateIso + ".", "INFO"); return; }
      var tbl = '<table class="rpt"><thead><tr><th>No</th><th>Jam Tiba</th><th>Nama Siswa</th><th>NIS</th><th>NISN</th><th>Kelas</th><th>Status</th><th>Metode</th><th>Keterangan</th></tr></thead><tbody>' +
        rows.map(function (r, idx) {
          return '<tr><td>' + (idx + 1) + '</td><td>' + S.esc(r.checkInTime) + '</td><td><strong>' + S.esc(r.name) + '</strong></td><td>' + S.esc(r.nis) + '</td><td>' + S.esc(r.nisn) + '</td><td>' + S.esc(r.className) + '</td><td>' + S.esc(r.status) + '</td><td>' + S.esc(r.method) + '</td><td>' + S.esc(r.note) + '</td></tr>';
        }).join("") + '</tbody></table>';
      S.openPrintReport({ title: "Rekap Harian Absensi Gerbang Pagi — " + dateIso, docType: "REKAP GERBANG PAGI", bodyHtml: tbl });
    });
    var btnCsvGate = root.querySelector("#btnCsvGateDaily");
    if (btnCsvGate) btnCsvGate.addEventListener("click", function () {
      var rows = (global.SimGateScanner && typeof global.SimGateScanner.getDailyGateRows === "function")
        ? global.SimGateScanner.getDailyGateRows(dateIso, attClsFilter === "__SCOPE__" ? "ALL" : attClsFilter)
        : [];
      if (!rows.length) { ui().toast("Belum Ada Data", "Belum ada catatan kehadiran pada tanggal " + dateIso + ".", "INFO"); return; }
      S.exportCsv("rekap_gerbang_pagi_" + dateIso + ".csv", ["JamTiba", "Nama", "NIS", "NISN", "Kelas", "Status", "Metode", "Keterangan"], rows.map(function (r) {
        return [r.checkInTime, r.name, r.nis, r.nisn, r.className, r.status, r.method, r.note];
      }));
      ui().toast("Ekspor Selesai", rows.length + " baris rekap gerbang pagi diunduh.", "CSV");
    });
    var btnFlushQ = root.querySelector("#btnFlushGateQueue");
    if (btnFlushQ) btnFlushQ.addEventListener("click", function () {
      if (global.SimGateScanner && typeof global.SimGateScanner.flushOfflineQueue === "function") {
        global.SimGateScanner.flushOfflineQueue({ force: true }).then(function () { ctx.render(); });
      }
    });
    var refreshSchedBadge = function () {
      var GSNow = global.SimGateScanner;
      var badge = root.querySelector("#gateSchedStatusBadge");
      var devB = root.querySelector("#gateDeviceBadge");
      if (!GSNow || typeof GSNow.getScheduleStatus !== "function") return;
      var ss = GSNow.getScheduleStatus();
      if (badge) {
        badge.textContent = ss.label;
        badge.className = "badge " + (ss.active ? "badge-ok" : (ss.enabled && ss.deviceOn ? "badge-warn" : ""));
      }
      if (devB) {
        devB.textContent = ss.deviceOn ? "Aktif di perangkat ini saja (izin kamera 1× di browser)." : "Perangkat biasa — kamera tidak akan menyala sendiri.";
      }
    };
    var saveGateCfg = function () {
      var daysVal = root.querySelector("#selGateAutoDays") ? root.querySelector("#selGateAutoDays").value : "6";
      var engVal = root.querySelector("#selGateFaceEngine") ? root.querySelector("#selGateFaceEngine").value : "local96d";
      S.mutate(function (s) {
        s.gateConfig = Object.assign({}, s.gateConfig || {}, {
          ttsBilingual: Boolean(root.querySelector("#chkGateBilingualTts") && root.querySelector("#chkGateBilingualTts").checked),
          fillLightDefault: Boolean(root.querySelector("#chkGateFillLight") && root.querySelector("#chkGateFillLight").checked),
          tatibAutoLate: Boolean(root.querySelector("#chkGateTatibLate") && root.querySelector("#chkGateTatibLate").checked),
          tatibLateGraceMin: Math.min(60, Math.max(1, Number(root.querySelector("#inpGateTatibGrace") && root.querySelector("#inpGateTatibGrace").value) || 10)),
          autoScheduleEnabled: Boolean(root.querySelector("#chkGateAutoSched") && root.querySelector("#chkGateAutoSched").checked),
          autoStartHm: (root.querySelector("#inpGateAutoStart") && root.querySelector("#inpGateAutoStart").value) || "06:15",
          autoEndHm: (root.querySelector("#inpGateAutoEnd") && root.querySelector("#inpGateAutoEnd").value) || "07:30",
          autoDays: daysVal === "5" ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6],
          autoCloseOnEnd: Boolean(root.querySelector("#chkGateAutoClose") && root.querySelector("#chkGateAutoClose").checked),
          skipHolidays: Boolean(root.querySelector("#chkGateSkipHoliday") && root.querySelector("#chkGateSkipHoliday").checked),
          faceEngineMode: engVal === "hybrid-neural" ? "hybrid-neural" : "local96d"
        });
      }, "Pengaturan Gerbang Pagi");
      if (engVal === "hybrid-neural" && global.SimGateScanner && typeof global.SimGateScanner.tryLoadNeuralEngine === "function") {
        global.SimGateScanner.tryLoadNeuralEngine();
      }
      refreshSchedBadge();
      if (global.SimGateScanner && typeof global.SimGateScanner.checkAutoScheduleTick === "function") {
        global.SimGateScanner.checkAutoScheduleTick();
      }
    };
    ["#chkGateBilingualTts", "#chkGateFillLight", "#chkGateTatibLate", "#inpGateTatibGrace", "#chkGateAutoSched", "#inpGateAutoStart", "#inpGateAutoEnd", "#selGateAutoDays", "#chkGateAutoClose", "#chkGateSkipHoliday", "#selGateFaceEngine"].forEach(function (sel) {
      var el = root.querySelector(sel); if (el) el.addEventListener("change", saveGateCfg);
    });
    var chkDevOpt = root.querySelector("#chkGateDeviceOptIn");
    if (chkDevOpt) chkDevOpt.addEventListener("change", function () {
      if (global.SimGateScanner && typeof global.SimGateScanner.setDeviceAutoOn === "function") {
        global.SimGateScanner.setDeviceAutoOn(Boolean(chkDevOpt.checked));
        if (chkDevOpt.checked && typeof global.SimGateScanner.startAutoScheduler === "function") {
          global.SimGateScanner.startAutoScheduler();
        }
      }
      refreshSchedBadge();
      ui().toast(chkDevOpt.checked ? "Kiosk Auto-ON Aktif" : "Kiosk Auto-ON Dimatikan", chkDevOpt.checked ? "Perangkat ini akan otomatis menyalakan kamera saat jadwal absensi aktif (izin kamera 1× di browser)." : "Kamera tidak akan menyala otomatis di perangkat ini.", chkDevOpt.checked ? "SUKSES" : "INFO");
      if (global.SimGateScanner && typeof global.SimGateScanner.checkAutoScheduleTick === "function") {
        global.SimGateScanner.checkAutoScheduleTick();
      }
    });

    var btnKiosk = root.querySelector("#btnKioskCheckIn");
    if (btnKiosk) {
      btnKiosk.addEventListener("click", function () {
        if (!canEditAtt) return;
        var raw = (root.querySelector("#kioskInput").value || "").trim();
        var stu = (global.SimGateScanner && typeof global.SimGateScanner.findStudentByCode === "function")
          ? global.SimGateScanner.findStudentByCode(raw)
          : (function () {
              var parsed = typeof S.parseStudentQrPayload === "function" ? S.parseStudentQrPayload(raw) : { nis: "", nisn: "", name: "", className: "", raw: raw };
              var key = (parsed.nis || parsed.nisn || parsed.name || raw).toLowerCase();
              var clsKey = String(parsed.className || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
              return st.students.find(function (x) {
                if (parsed.nis && x.nis && x.nis.toLowerCase() === parsed.nis.toLowerCase()) return true;
                if (parsed.nisn && x.nisn && x.nisn.toLowerCase() === parsed.nisn.toLowerCase()) return true;
                var xcls = String(x.className || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
                if (parsed.name && x.name.toLowerCase() === parsed.name.toLowerCase() && (!clsKey || xcls === clsKey)) return true;
                return x.name.toLowerCase().indexOf(key) >= 0 && (!clsKey || xcls === clsKey);
              });
            })();
        if (!stu) { ui().toast("Siswa Tidak Ditemukan", "Tidak ada siswa cocok dengan kode: " + raw, "INFO"); return; }
        var now = new Date();
        var startParts = (st.school.schoolStartHm || "07:00").split(":");
        var limitMin = Number(startParts[0] || 7) * 60 + Number(startParts[1] || 0);
        var nowMin = now.getHours() * 60 + now.getMinutes();
        var isLate = nowMin > limitMin;
        setAtt(stu, isLate ? "T" : "H", isLate ? "Terlambat Kiosk" : "Tepat waktu");
        var greet = "Selamat pagi " + stu.name + ", tercatat " + (isLate ? "terlambat" : "hadir tepat waktu");
        speakIndo(greet);
      });
    }

    root.querySelectorAll("[data-att-stu]").forEach(function (b) {
      b.addEventListener("click", function () {
        var stu = st.students.find(function (x) { return x.id === b.getAttribute("data-att-stu"); });
        if (stu) setAtt(stu, b.getAttribute("data-att-val"), "");
      });
    });

    root.querySelectorAll("[data-wa-stu]").forEach(function (b) {
      b.addEventListener("click", function () {
        var stu = st.students.find(function (x) { return x.id === b.getAttribute("data-wa-stu"); });
        if (!stu) return;
        var rec = st.attendance.find(function (a) { return a.studentId === stu.id && a.date === dateIso; });
        var stLabel = rec ? rec.status : "Belum Hadir";
        var msg = "Info Kehadiran " + (st.school.schoolName || "Sekolah") + " (" + dateIso + ")\nSiswa: " + stu.name + " (" + stu.className + ")\nStatus: " + stLabel;
        var phone = (stu.parentPhone || "").replace(/\D/g, "").replace(/^0/, "62");
        window.open("https://wa.me/" + (phone || "628315882350") + "?text=" + encodeURIComponent(msg), "_blank");
      });
    });

    var btnWaAbs = root.querySelector("#btnWaAbsent");
    if (btnWaAbs) {
      btnWaAbs.addEventListener("click", function () {
        var notPresent = st.students.filter(function (stu) {
          var rec = st.attendance.find(function (a) { return a.studentId === stu.id && a.date === dateIso; });
          return !rec || (rec.status !== "H" && rec.status !== "T");
        });
        var txt = "Daftar Siswa Belum Hadir (" + dateIso + "):\n" + (notPresent.length ? notPresent.map(function (x, i) { return (i + 1) + ". " + x.name + " (" + x.className + ")"; }).join("\n") : "Semua siswa hadir!");
        window.open("https://wa.me/628315882350?text=" + encodeURIComponent(txt), "_blank");
      });
    }

    var btnPrintM = root.querySelector("#btnPrintMatrix");
    if (btnPrintM) {
      btnPrintM.addEventListener("click", function () {
        var m = root.querySelector("#attMonthPick").value;
        var tbl = '<table class="rpt"><thead><tr><th>Nama</th><th>Kelas</th><th>Hadir</th><th>Sakit/Izin</th><th>Alpa</th></tr></thead><tbody>' +
          st.students.map(function (stu) {
            var list = st.attendance.filter(function (a) { return a.studentId === stu.id && a.date.indexOf(m) === 0; });
            return '<tr><td>' + S.esc(stu.name) + '</td><td>' + S.esc(stu.className) + '</td><td>' + list.filter(function (a) { return a.status === "H" || a.status === "T"; }).length + '</td><td>' + list.filter(function (a) { return a.status === "S" || a.status === "I"; }).length + '</td><td>' + list.filter(function (a) { return a.status === "A"; }).length + '</td></tr>';
          }).join("") + '</tbody></table>';
        S.openPrintReport({ title: "Rekap Kehadiran Bulanan (" + m + ")", docType: "MATRIKS PRESENSI", bodyHtml: tbl });
      });
    }

    var btnCsvM = root.querySelector("#btnCsvMatrix");
    if (btnCsvM) {
      btnCsvM.addEventListener("click", function () {
        var m = root.querySelector("#attMonthPick").value;
        S.exportCsv("matriks_absen_" + m + ".csv", ["Nama", "Kelas", "Tanggal", "Status"], st.attendance.filter(function (a) { return a.date.indexOf(m) === 0; }).map(function (a) { return [a.name, a.className, a.date, a.status]; }));
      });
    }

    root.querySelectorAll("[data-edit-att]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditAtt) return;
        var stuId = b.getAttribute("data-edit-att");
        var stu = st.students.find(function (x) { return x.id === stuId; });
        if (!stu) return;
        var rec = st.attendance.find(function (a) { return a.studentId === stu.id && a.date === dateIso; });
        var u = ui();
        if (typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Presensi — " + stu.name + " (" + dateIso + ")",
            fields: [
              { id: "status", label: "Status Kehadiran", type: "select", value: rec ? rec.status : "H", options: [["H", "H (Hadir)"], ["T", "T (Terlambat)"], ["I", "I (Izin)"], ["S", "S (Sakit)"], ["A", "A (Alpa)"]] },
              { id: "note", label: "Keterangan / Jam Datang", value: rec ? (rec.note || "") : "", full: true, placeholder: "Contoh: Hadir tepat waktu / Izin acara keluarga" }
            ],
            onSave: function (vals) {
              setAtt(stu, vals.status || "H", vals.note || "");
              u.toast("Presensi Diperbarui", stu.name + " -> " + (vals.status || "H"), "TERSIMPAN");
            }
          });
        }
      });
    });

    root.querySelectorAll("[data-approve-lr]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditAtt) return;
        var id = b.getAttribute("data-approve-lr");
        S.mutate(function (s) {
          var lr = s.leaveRequests.find(function (x) { return x.id === id; });
          if (!lr) return;
          lr.status = "DISETUJUI";
          var stu = s.students.find(function (x) { return x.nis === lr.nis || x.name.toLowerCase() === lr.studentName.toLowerCase(); });
          if (stu) {
            s.attendance = s.attendance.filter(function (a) { return !(a.studentId === stu.id && a.date === lr.date); });
            s.attendance.unshift({ id: S.uid("att"), date: lr.date, studentId: stu.id, name: stu.name, nis: stu.nis, className: stu.className, status: lr.type === "SAKIT" ? "S" : "I", note: lr.reason });
          }
        }, "Setujui Izin Siswa", id);
        ui().toast("Pengajuan Disetujui", "Presensi siswa otomatis diperbarui.", "DISETUJUI");
      });
    });

    root.querySelectorAll("[data-reject-lr]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditAtt) return;
        var id = b.getAttribute("data-reject-lr");
        S.mutate(function (s) {
          var lr = s.leaveRequests.find(function (x) { return x.id === id; });
          if (lr) lr.status = "DITOLAK";
        }, "Tolak Izin Siswa", id);
        ui().toast("Pengajuan Ditolak", "Status pengajuan diperbarui.", "DITOLAK");
      });
    });

    root.querySelectorAll("[data-del-lr]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!canEditAtt) return;
        var id = b.getAttribute("data-del-lr");
        ui().confirm("Hapus Pengajuan Izin", "Hapus catatan pengajuan izin/sakit ini?", function () {
          S.mutate(function (s) { s.leaveRequests = s.leaveRequests.filter(function (x) { return x.id !== id; }); }, "Hapus Pengajuan Izin", id);
          ui().toast("Pengajuan Dihapus", "Catatan izin dihapus.", "HAPUS");
        }, "Hapus");
      });
    });
  };

  // =========================================================================
  // 4. BUKU NILAI PRO, FORMATIF HARIAN, KATROL 5 METODE, LJK & ANALISIS REMEDIAL
  // =========================================================================
  CoreModules.gradebook = function (root, ctx) {
    var S = getStore();
    var st = S.getState();
    var sub = ctx.subTab || "rekap";
    var canTeach = typeof S.canRole === "function" ? S.canRole("manageTeachingWork") : true;
    var canEditWeights = typeof S.canRole === "function" ? S.canRole("editGradingPolicy") : true;

    var html = '<div class="ws-subtabs">' +
      '<button type="button" class="ws-subtab ' + (sub === "rekap" ? "is-active" : "") + '" data-sub="rekap">Rekap KKTP &amp; Multi-Kolom</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "harian" ? "is-active" : "") + '" data-sub="harian">Nilai Harian (Formatif)</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "katrol" ? "is-active" : "") + '" data-sub="katrol">Katrol Nilai (5 Metode)</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "ljk" ? "is-active" : "") + '" data-sub="ljk">Koreksi LJK &amp; Analisis Remedial</button>' +
      '<button type="button" class="ws-subtab ' + (sub === "omr" ? "is-active" : "") + '" data-sub="omr">Scanner LJK OMR Kamera + KR-20</button>' +
      '</div>' +
      (!canTeach ? '<div class="sub-card" style="margin-bottom:12px;border-color:var(--accent);background:color-mix(in srgb,var(--accent) 8%,transparent);font-size:0.82rem;"><strong>Mode Supervisi / Baca (' + S.esc(S.roleDisplayLabel ? S.roleDisplayLabel() : "Supervisi") + '):</strong> Anda dapat meninjau nilai &amp; mencetak Leger; penginputan nilai dikelola Guru pengampu.</div>' : '');

    if (sub === "omr") {
      html += '<div id="omrScannerHost"><div class="sub-card">Menyiapkan Scanner LJK OMR Kamera...</div></div>';
    } else if (sub === "harian") {
      var editFmt = ctx.editFmtId ? st.formativeSessions.find(function (x) { return x.id === ctx.editFmtId; }) : null;
      if (ctx.editFmtId && !editFmt) ctx.editFmtId = null;
      html += '<form id="fmtForm" class="sub-card ' + (editFmt ? "edit-form-active" : "") + '" style="margin-bottom:12px;">' +
        (editFmt ? '<div class="edit-banner"><span>Mengedit Sesi: ' + S.esc(editFmt.title) + '</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditFmt">Batal Edit</button></div>' : "") +
        '<h4>' + (editFmt ? "Edit Sesi Nilai Harian" : "Tambah Sesi Nilai Harian (Kuis / Tugas / UH)") + '</h4>' +
        '<div class="grid-3">' +
        '<div class="field-group"><label class="field-label">Judul Sesi</label><input id="fmtTitle" class="input" required value="' + S.esc(editFmt ? editFmt.title : "") + '" placeholder="Kuis Bab 1" /></div>' +
        '<div class="field-group"><label class="field-label">Kategori</label><select id="fmtCat" class="select">' +
        ["Kuis", "Tugas/PR", "Ulangan Harian", "Praktik"].map(function (c) { return '<option ' + (editFmt && editFmt.category === c ? "selected" : "") + '>' + c + '</option>'; }).join("") +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">Nilai Default Kelas</label><input id="fmtDef" type="number" class="input" value="80" min="0" max="100" ' + (editFmt ? "disabled" : "") + ' /></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="submit" class="btn-primary btn-sm">' + ico(editFmt ? "checkCircle" : "plus", 14) + (editFmt ? " Simpan Perubahan Sesi" : " Buat Sesi Harian") + '</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnSyncFmtToGradebook">' + ico("refresh", 14) + ' Sinkron Rata-Rata ke Kolom Formatif</button>' +
        '</div></form>' +
        (st.formativeSessions.length ? st.formativeSessions.map(function (fs) {
          return '<div class="panel-card" style="margin-bottom:10px;"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<strong>' + S.esc(fs.title) + ' (' + S.esc(fs.category) + ' • ' + S.esc(fs.date) + ')</strong>' +
            '<div class="action-row"><button type="button" class="btn-outline btn-sm" data-edit-fmt="' + S.esc(fs.id) + '">' + ico("edit", 13) + ' Edit</button>' +
            '<button type="button" class="btn-danger btn-sm" data-del-fmt="' + S.esc(fs.id) + '">' + ico("trash", 13) + ' Hapus</button></div></div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px;">' +
            st.students.map(function (stu) {
              var sc = fs.scores[stu.id] != null ? fs.scores[stu.id] : 80;
              return '<div class="sub-card" style="padding:8px;"><div style="font-size:0.75rem;font-weight:700;">' + S.esc(stu.name) + '</div>' +
                '<input type="number" min="0" max="100" class="input" style="margin-top:4px;padding:5px 8px;" data-fmt-sid="' + S.esc(fs.id) + '" data-fmt-stu="' + S.esc(stu.id) + '" value="' + S.esc(sc) + '" /></div>';
            }).join("") +
            '</div></div>';
        }).join("") : '<div class="sub-card">Belum ada sesi nilai harian. Buat sesi di atas lalu sinkronkan ke Buku Nilai!</div>');
    } else if (sub === "katrol") {
      html += '<div class="panel-card" style="margin-bottom:12px;">' +
        '<h4>Studio Katrol Nilai Transparan (Nilai Asli Terkunci Aman)</h4>' +
        '<p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px;">Pilih metode penyesuaian. Nilai asli tetap dipertahankan untuk transparansi supervisi dan dapat direset kapan saja.</p>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">' +
        '<button type="button" class="btn-outline btn-sm" data-curve="kktp">1. Tuntas Batas KKTP (' + st.kktpThreshold + ')</button>' +
        '<button type="button" class="btn-outline btn-sm" data-curve="minmax">2. Skala Linear (75–96)</button>' +
        '<button type="button" class="btn-outline btn-sm" data-curve="plus5">3. Tambah +5 Poin (Max 98)</button>' +
        '<button type="button" class="btn-outline btn-sm" data-curve="sqrt">4. Kurva Akar Kuadrat (√x × 10)</button>' +
        '<button type="button" class="btn-outline btn-sm" data-curve="att">5. Bonus Kehadiran (+3 jika ≥90%)</button>' +
        '<button type="button" class="btn-danger btn-sm" id="btnResetCurve">Reset ke Nilai Asli</button>' +
        '<button type="button" class="btn-primary btn-sm" id="btnPrintKatrol">' + ico("printer", 14) + ' Berita Acara Katrol PDF</button>' +
        '</div></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Siswa</th><th>Kelas</th><th>Nilai Asli</th><th>Nilai Akhir (Terkoreksi)</th><th>Selisih</th><th>Status KKTP</th></tr></thead><tbody>' +
        st.grades.map(function (g) {
          var raw = S.computeRawFinal(g);
          var fin = S.computeWeightedFinal(g);
          var diff = Math.round((fin - raw) * 10) / 10;
          var pass = fin >= st.kktpThreshold;
          return '<tr><td><strong>' + S.esc(g.name) + '</strong></td><td>' + S.esc(g.className) + '</td><td>' + raw + '</td><td><strong>' + fin + '</strong></td>' +
            '<td>' + (diff > 0 ? "+" + diff : diff) + '</td>' +
            '<td><span class="badge ' + (pass ? "badge-ok" : "badge-danger") + '">' + (pass ? "Tuntas" : "Remedial") + '</span></td></tr>';
        }).join("") + '</tbody></table></div>';
    } else if (sub === "ljk") {
      var editLjk = ctx.editLjkId ? st.ljkSessions.find(function (x) { return x.id === ctx.editLjkId; }) : null;
      if (ctx.editLjkId && !editLjk) ctx.editLjkId = null;
      html += '<div class="grid-2" style="margin-bottom:14px;">' +
        '<form id="ljkForm" class="panel-card ' + (editLjk ? "edit-form-active" : "") + '">' +
        (editLjk ? '<div class="edit-banner"><span>Edit LJK: ' + S.esc(editLjk.studentName) + '</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditLjk">Batal</button></div>' : "") +
        '<h4>' + (editLjk ? "Edit Lembar LJK Siswa" : "Koreksi LJK Pintar &amp; Analisis Butir") + '</h4>' +
        '<div class="field-group"><label class="field-label">Kunci Jawaban PG (contoh 10 soal: ABCDABCDAB)</label><input id="ljkKey" class="input" value="' + S.esc(editLjk ? editLjk.key : (ctx.ljkKey || "ABCDABCDAB")) + '" required /></div>' +
        '<div class="field-group"><label class="field-label">Pilih Siswa</label><select id="ljkStu" class="select">' +
        st.students.map(function (stu) { return '<option value="' + S.esc(stu.id) + '" ' + (editLjk && editLjk.studentId === stu.id ? "selected" : "") + '>' + S.esc(stu.name + " (" + stu.className + ")") + '</option>'; }).join("") +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">Jawaban Siswa (Ketik / Scan)</label><input id="ljkAns" class="input" value="' + S.esc(editLjk ? editLjk.answer : "") + '" placeholder="ABCDABCCAB" required /></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="submit" class="btn-primary btn-sm">' + (editLjk ? "Simpan Koreksi LJK" : "Koreksi &amp; Simpan LJK") + '</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPrintLjkBlank">' + ico("printer", 14) + ' Cetak Template LJK Kosong A4</button>' +
        '</div></form>' +
        '<div class="panel-card"><h4>Ringkasan Program Remedial &amp; Pengayaan (MAX)</h4>' +
        '<p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:8px;">Siswa di bawah KKTP (' + st.kktpThreshold + ') masuk daftar Remedial; nilai akhir menggunakan MAX(Awal, Remedial).</p>' +
        '<button type="button" class="btn-outline btn-sm" id="btnPrintRemedial">' + ico("printer", 14) + ' Cetak Analisis &amp; Remedial PDF</button> ' +
        '<button type="button" class="btn-outline btn-sm" id="btnSyncLjkToSas">' + ico("refresh", 14) + ' Sinkron Nilai LJK ke Kolom SAS</button>' +
        '<div style="margin-top:10px;max-height:220px;overflow-y:auto;">' +
        (st.ljkSessions.length ? st.ljkSessions.map(function (l) {
          return '<div class="sub-card" style="padding:8px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<div><strong>' + S.esc(l.studentName) + '</strong> • Skor: <strong>' + l.score + '</strong> (' + l.correct + '/' + l.total + ') ' +
            '<span class="badge ' + (l.score >= st.kktpThreshold ? "badge-ok" : "badge-warn") + '">' + (l.score >= st.kktpThreshold ? "Tuntas" : "Remedial") + '</span></div>' +
            '<div class="action-row"><button type="button" class="btn-outline btn-sm" data-edit-ljk="' + S.esc(l.id) + '">' + ico("edit", 13) + ' Edit</button>' +
            '<button type="button" class="btn-danger btn-sm" data-del-ljk="' + S.esc(l.id) + '">' + ico("trash", 13) + ' Hapus</button></div></div>';
        }).join("") : '<div style="font-size:0.8rem;color:var(--text-muted);">Belum ada lembar LJK dikoreksi.</div>') +
        '</div></div></div>';
    } else {
      var tScopeGrd = typeof S.getTeacherScope === "function" ? S.getTeacherScope() : { hasScope: false, classes: [] };
      var grdClsFilter = String(ctx.grdClass || "ALL");
      var grdClassList = Array.from(new Set(st.grades.map(function (x) { return x.className; }).filter(Boolean))).sort();
      var visibleGrades = st.grades.filter(function (g) {
        return grdClsFilter === "ALL" || (grdClsFilter === "__SCOPE__" ? (tScopeGrd.classes.length ? tScopeGrd.classes.indexOf(g.className) >= 0 : true) : g.className === grdClsFilter);
      });
      var avgClass = visibleGrades.length ? Math.round(visibleGrades.reduce(function (a, g) { return a + S.computeWeightedFinal(g); }, 0) / visibleGrades.length * 10) / 10 : 0;
      var passCount = visibleGrades.filter(function (g) { return S.computeWeightedFinal(g) >= st.kktpThreshold; }).length;
      html += '<div class="grid-kpi">' +
        '<div class="kpi-box"><div class="kpi-label">Siswa Dinilai</div><div class="kpi-val">' + visibleGrades.length + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Rata-Rata Kelas</div><div class="kpi-val">' + avgClass + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Ketuntasan (≥' + st.kktpThreshold + ')</div><div class="kpi-val">' + passCount + '/' + visibleGrades.length + '</div></div>' +
        '</div>' +
        '<div class="sub-card" style="margin-bottom:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
        '<select id="grdClsFilter" class="select" style="width:175px;"><option value="ALL">Semua Kelas (' + st.grades.length + ')</option>' +
        (tScopeGrd.hasScope && tScopeGrd.classes.length ? '<option value="__SCOPE__" ' + (grdClsFilter === "__SCOPE__" ? "selected" : "") + '>Kelas Ampu Saya (' + S.esc(tScopeGrd.classes.join(", ")) + ')</option>' : '') +
        grdClassList.map(function (c) { return '<option value="' + S.esc(c) + '" ' + (grdClsFilter === c ? "selected" : "") + '>' + S.esc(c) + '</option>'; }).join("") + '</select>' +
        '<label class="field-label">Batas KKTP:</label><input id="kktpInput" type="number" class="input" style="width:76px;" value="' + st.kktpThreshold + '" ' + (canEditWeights ? '' : 'disabled title="Batas KKTP dikelola oleh Admin"') + ' />' +
        (canTeach ? '<button type="button" class="btn-outline btn-sm" id="btnSyncStuGrades">Tarik dari Daftar Siswa</button>' : '') +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        '<button type="button" class="btn-outline btn-sm" id="btnExportGradeCsv">Ekspor CSV e-Rapor</button>' +
        '<button type="button" class="btn-outline btn-sm" id="btnGenEraporNarasi" title="Generator narasi deskripsi e-Rapor 0 token + daftar remedial">Narasi e-Rapor (0 Token)</button>' +
        '<button type="button" class="btn-primary btn-sm" id="btnPrintGradePdf">' + ico("printer", 14) + ' Cetak Leger Nilai PDF</button>' +
        '</div></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Siswa</th><th>Kls</th><th>Fmt</th><th>Tgs</th><th>Prk</th><th>STS</th><th>SAS</th><th>Pry</th><th>Akhir</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
        (visibleGrades.length ? visibleGrades.map(function (g, i) {
          var fin = S.computeWeightedFinal(g);
          var cols = ["formatif", "tugas", "praktik", "sts", "sas", "proyek"].map(function (k) {
            return '<td><input type="number" min="0" max="100" class="input" style="width:58px;padding:4px 6px;" data-grd-id="' + S.esc(g.id) + '" data-grd-col="' + k + '" value="' + S.esc(g[k] || 0) + '" ' + (canTeach ? '' : 'disabled') + ' /></td>';
          }).join("");
          return '<tr><td><strong>' + S.esc(g.name) + '</strong></td><td>' + S.esc(g.className) + '</td>' + cols +
            '<td><strong>' + fin + '</strong></td><td><span class="badge ' + (fin >= st.kktpThreshold ? "badge-ok" : "badge-danger") + '">' + (fin >= st.kktpThreshold ? "Tuntas" : "Remedial") + '</span></td>' +
            '<td><div class="action-row">' + (canTeach ? ('<button type="button" class="btn-outline btn-sm" data-edit-grd="' + S.esc(g.id) + '">' + ico("edit", 13) + ' Edit</button><button type="button" class="btn-danger btn-sm" data-del-grd="' + S.esc(g.id) + '">' + ico("trash", 13) + ' Hapus</button>') : '<span class="badge">Baca</span>') + '</div></td></tr>';
        }).join("") : '<tr><td colspan="11" style="text-align:center;padding:16px;color:var(--text-muted);">Belum ada data nilai untuk filter kelas ini.</td></tr>') + '</tbody></table></div>';
    }

    root.innerHTML = html;

    if (!canTeach) {
      root.querySelectorAll("#fmtForm, #ljkForm").forEach(function (f) { f.style.display = "none"; });
      root.querySelectorAll("[data-curve], #btnResetCurve, [data-edit-fmt], [data-del-fmt], [data-edit-ljk], [data-del-ljk], [data-fmt-sid]").forEach(function (el) { el.disabled = true; });
    }

    root.querySelectorAll("[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { ctx.setSubTab(b.getAttribute("data-sub")); });
    });
    root.querySelector("#btnAlphaStreakCheck")?.addEventListener("click", function () {
      if (global.SimMenuAddons && typeof global.SimMenuAddons.openAlphaStreakModal === "function") {
        global.SimMenuAddons.openAlphaStreakModal();
      }
    });

    if (sub === "omr" && global.UnifiedBridge) {
      var omrSub = ctx.omrSub || null;
      ctx.omrSub = null;
      global.UnifiedBridge.mountOmrScanner(root.querySelector("#omrScannerHost"), omrSub);
    }

    root.querySelectorAll("[data-grd-id]").forEach(function (inp) {
      inp.addEventListener("change", function () {
        var id = inp.getAttribute("data-grd-id");
        var col = inp.getAttribute("data-grd-col");
        var val = Math.min(100, Math.max(0, Number(inp.value) || 0));
        S.mutate(function (s) {
          var g = s.grades.find(function (x) { return x.id === id; });
          if (g) { g[col] = val; g.curved = null; }
        });
      });
    });

    var grdClsPick = root.querySelector("#grdClsFilter");
    if (grdClsPick) grdClsPick.addEventListener("change", function () { ctx.grdClass = grdClsPick.value; ctx.render(); });

    var kktpInp = root.querySelector("#kktpInput");
    if (kktpInp) kktpInp.addEventListener("change", function () {
      if (!canEditWeights) return;
      S.mutate(function (s) { s.kktpThreshold = Math.min(100, Math.max(1, Number(kktpInp.value) || 75)); }, "Ubah KKTP", "Batas KKTP: " + kktpInp.value);
    });

    var btnSyncStu = root.querySelector("#btnSyncStuGrades");
    if (btnSyncStu) btnSyncStu.addEventListener("click", function () {
      S.mutate(function () { S.syncStudentsToModules(); }, "Sinkron Daftar Siswa ke Nilai");
    });

    var btnCsv = root.querySelector("#btnExportGradeCsv");
    if (btnCsv) btnCsv.addEventListener("click", function () {
      S.exportCsv("rekap_nilai_kktp.csv", ["NIS", "Nama", "Kelas", "Formatif", "Tugas", "Praktik", "STS", "SAS", "Proyek", "NilaiAkhir", "Status"], st.grades.map(function (g) {
        var fin = S.computeWeightedFinal(g);
        return [g.nis, g.name, g.className, g.formatif, g.tugas, g.praktik, g.sts, g.sas, g.proyek, fin, fin >= st.kktpThreshold ? "Tuntas" : "Remedial"];
      }));
    });

    root.querySelector("#btnGenEraporNarasi")?.addEventListener("click", function () {
      if (global.SimMenuAddons && typeof global.SimMenuAddons.openEraporNarrativeModal === "function") {
        global.SimMenuAddons.openEraporNarrativeModal();
      }
    });
    var btnPrintG = root.querySelector("#btnPrintGradePdf");
    if (btnPrintG) btnPrintG.addEventListener("click", function () {
      var tbl = '<table class="rpt"><thead><tr><th>No</th><th>Nama</th><th>Kls</th><th>Fmt</th><th>Tgs</th><th>STS</th><th>SAS</th><th>Akhir</th><th>Ket</th></tr></thead><tbody>' +
        st.grades.map(function (g, i) {
          var fin = S.computeWeightedFinal(g);
          return '<tr><td>' + (i + 1) + '</td><td>' + S.esc(g.name) + '</td><td>' + S.esc(g.className) + '</td><td>' + g.formatif + '</td><td>' + g.tugas + '</td><td>' + g.sts + '</td><td>' + g.sas + '</td><td><strong>' + fin + '</strong></td><td>' + (fin >= st.kktpThreshold ? "Tuntas" : "Remedial") + '</td></tr>';
        }).join("") + '</tbody></table>';
      S.openPrintReport({ title: "Rekap Daftar Nilai & Ketuntasan KKTP", docType: "BUKU NILAI PRO", approvalKey: "leger", landscape: true, bodyHtml: tbl });
    });

    var btnCancelFmt = root.querySelector("#btnCancelEditFmt");
    if (btnCancelFmt) btnCancelFmt.addEventListener("click", function () { ctx.editFmtId = null; ctx.render(); });

    var fmtForm = root.querySelector("#fmtForm");
    if (fmtForm) {
      fmtForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var title = root.querySelector("#fmtTitle").value.trim();
        var cat = root.querySelector("#fmtCat").value;
        if (ctx.editFmtId) {
          var targetId = ctx.editFmtId;
          ctx.editFmtId = null;
          S.mutate(function (s) {
            var fs = s.formativeSessions.find(function (x) { return x.id === targetId; });
            if (fs) { fs.title = title; fs.category = cat; }
          }, "Edit Sesi Formatif", title);
          return;
        }
        var def = Number(root.querySelector("#fmtDef").value) || 80;
        var scores = {};
        st.students.forEach(function (stu) { scores[stu.id] = def; });
        S.mutate(function (s) {
          s.formativeSessions.unshift({
            id: S.uid("fmt"), title: title, category: cat, date: S.todayIso(), scores: scores
          });
        }, "Buat Sesi Formatif", title);
      });
    }

    root.querySelectorAll("[data-edit-fmt]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-edit-fmt");
        var fs = st.formativeSessions.find(function (x) { return x.id === id; });
        var u = ui();
        if (fs && typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Sesi Nilai Harian — " + fs.title,
            fields: [
              { id: "title", label: "Judul Sesi", value: fs.title, required: true, full: true },
              { id: "category", label: "Kategori", type: "select", value: fs.category, options: ["Kuis", "Tugas/PR", "Ulangan Harian", "Praktik"], full: true }
            ],
            onSave: function (vals, setErr) {
              if (!vals.title) { setErr("Judul sesi wajib diisi."); return false; }
              S.mutate(function (s) {
                var target = s.formativeSessions.find(function (x) { return x.id === id; });
                if (target) { target.title = vals.title; target.category = vals.category; }
              }, "Edit Sesi Formatif", vals.title);
              u.toast("Sesi Harian Diperbarui", vals.title, "TERSIMPAN");
            }
          });
        } else {
          ctx.editFmtId = id;
          ctx.render();
        }
      });
    });

    root.querySelectorAll("[data-fmt-sid]").forEach(function (inp) {
      inp.addEventListener("change", function () {
        var sid = inp.getAttribute("data-fmt-sid"), stuId = inp.getAttribute("data-fmt-stu");
        S.mutate(function (s) {
          var fs = s.formativeSessions.find(function (x) { return x.id === sid; });
          if (fs) fs.scores[stuId] = Math.min(100, Math.max(0, Number(inp.value) || 0));
        });
      });
    });

    root.querySelectorAll("[data-del-fmt]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-del-fmt");
        var fs = st.formativeSessions.find(function (x) { return x.id === id; });
        ui().confirm("Hapus Sesi Nilai Harian", "Hapus sesi \"" + (fs ? fs.title : id) + "\"?", function () {
          S.mutate(function (s) { s.formativeSessions = s.formativeSessions.filter(function (x) { return x.id !== id; }); if (ctx.editFmtId === id) ctx.editFmtId = null; }, "Hapus Sesi Formatif", id);
          ui().toast("Sesi Formatif Dihapus", fs ? fs.title : id, "HAPUS");
        }, "Hapus");
      });
    });

    root.querySelectorAll("[data-edit-grd]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-edit-grd");
        var g = st.grades.find(function (x) { return x.id === id; });
        var u = ui();
        if (!g || typeof u.openEditModal !== "function") return;
        u.openEditModal({
          title: "Edit Nilai Siswa — " + g.name + " (" + g.className + ")",
          fields: [
            { id: "formatif", label: "Formatif (0-100)", type: "number", min: 0, max: 100, value: g.formatif || 0 },
            { id: "tugas", label: "Tugas (0-100)", type: "number", min: 0, max: 100, value: g.tugas || 0 },
            { id: "praktik", label: "Praktik (0-100)", type: "number", min: 0, max: 100, value: g.praktik || 0 },
            { id: "sts", label: "STS / UTS (0-100)", type: "number", min: 0, max: 100, value: g.sts || 0 },
            { id: "sas", label: "SAS / UAS (0-100)", type: "number", min: 0, max: 100, value: g.sas || 0 },
            { id: "proyek", label: "Proyek / P5 (0-100)", type: "number", min: 0, max: 100, value: g.proyek || 0 }
          ],
          onSave: function (vals) {
            function clamp(v) { return Math.min(100, Math.max(0, Number(v) || 0)); }
            S.mutate(function (s) {
              var target = s.grades.find(function (x) { return x.id === id; });
              if (!target) return;
              target.formatif = clamp(vals.formatif);
              target.tugas = clamp(vals.tugas);
              target.praktik = clamp(vals.praktik);
              target.sts = clamp(vals.sts);
              target.sas = clamp(vals.sas);
              target.proyek = clamp(vals.proyek);
              target.curved = null;
            }, "Edit Nilai Siswa", g.name);
            u.toast("Nilai Diperbarui", g.name + " berhasil disimpan.", "TERSIMPAN");
          }
        });
      });
    });

    root.querySelectorAll("[data-del-grd]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-del-grd");
        var g = st.grades.find(function (x) { return x.id === id; });
        ui().confirm("Hapus Baris Nilai", "Hapus baris nilai milik \"" + (g ? g.name : id) + "\"?", function () {
          S.mutate(function (s) { s.grades = s.grades.filter(function (x) { return x.id !== id; }); }, "Hapus Baris Nilai", id);
          ui().toast("Baris Nilai Dihapus", g ? g.name : id, "HAPUS");
        }, "Hapus");
      });
    });

    var btnSyncFmt = root.querySelector("#btnSyncFmtToGradebook");
    if (btnSyncFmt) {
      btnSyncFmt.addEventListener("click", function () {
        S.mutate(function (s) {
          S.syncStudentsToModules();
          s.grades.forEach(function (g) {
            var vals = [];
            s.formativeSessions.forEach(function (fs) { if (fs.scores[g.studentId] != null) vals.push(Number(fs.scores[g.studentId])); });
            if (vals.length) g.formatif = Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length * 10) / 10;
          });
        }, "Sinkron Formatif ke Buku Nilai");
        ui().toast("Nilai Formatif Disinkronkan", "Rata-rata nilai harian berhasil disalin ke kolom Formatif Buku Nilai.", "SINKRON");
      });
    }

    root.querySelectorAll("[data-curve]").forEach(function (b) {
      b.addEventListener("click", function () {
        var mode = b.getAttribute("data-curve");
        S.mutate(function (s) {
          var raws = s.grades.map(function (g) { return S.computeRawFinal(g); });
          var minR = Math.min.apply(null, raws.length ? raws : [0]);
          var maxR = Math.max.apply(null, raws.length ? raws : [100]);
          s.grades.forEach(function (g) {
            var raw = S.computeRawFinal(g);
            if (mode === "kktp") g.curved = Math.max(raw, s.kktpThreshold);
            else if (mode === "minmax") g.curved = maxR === minR ? Math.max(raw, 75) : Math.round((75 + ((raw - minR) / (maxR - minR)) * 21) * 10) / 10;
            else if (mode === "plus5") g.curved = Math.min(98, raw + 5);
            else if (mode === "sqrt") g.curved = Math.min(100, Math.round(Math.sqrt(Math.max(0, raw)) * 10 * 10) / 10);
            else if (mode === "att") {
              var att = s.attendance.filter(function (a) { return a.studentId === g.studentId; });
              var pct = att.length ? (att.filter(function (a) { return a.status === "H" || a.status === "T"; }).length * 100) / att.length : 100;
              g.curved = Math.min(100, raw + (pct >= 90 ? 3 : 0));
            }
          });
        }, "Katrol Nilai", "Metode: " + mode);
      });
    });

    var btnResetC = root.querySelector("#btnResetCurve");
    if (btnResetC) btnResetC.addEventListener("click", function () {
      S.mutate(function (s) { s.grades.forEach(function (g) { g.curved = null; }); }, "Reset Katrol ke Nilai Asli");
    });

    var btnPrintKat = root.querySelector("#btnPrintKatrol");
    if (btnPrintKat) btnPrintKat.addEventListener("click", function () {
      var tbl = '<table class="rpt"><thead><tr><th>Nama</th><th>Kelas</th><th>Nilai Asli</th><th>Nilai Terkoreksi</th><th>Status</th></tr></thead><tbody>' +
        st.grades.map(function (g) {
          var fin = S.computeWeightedFinal(g);
          return '<tr><td>' + S.esc(g.name) + '</td><td>' + S.esc(g.className) + '</td><td>' + S.computeRawFinal(g) + '</td><td><strong>' + fin + '</strong></td><td>' + (fin >= st.kktpThreshold ? "Tuntas" : "Remedial") + '</td></tr>';
        }).join("") + '</tbody></table>';
      S.openPrintReport({ title: "Berita Acara Penyesuaian / Katrol Nilai Transparan", docType: "BERITA ACARA KATROL", bodyHtml: tbl });
    });

    var btnCancelLjk = root.querySelector("#btnCancelEditLjk");
    if (btnCancelLjk) btnCancelLjk.addEventListener("click", function () { ctx.editLjkId = null; ctx.render(); });

    var ljkForm = root.querySelector("#ljkForm");
    if (ljkForm) {
      ljkForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var key = root.querySelector("#ljkKey").value.trim().toUpperCase().replace(/[^A-E]/g, "");
        var ans = root.querySelector("#ljkAns").value.trim().toUpperCase().replace(/[^A-E]/g, "");
        var stuId = root.querySelector("#ljkStu").value;
        var stu = st.students.find(function (x) { return x.id === stuId; });
        if (!key || !stu) return;
        ctx.ljkKey = key;
        var correct = 0;
        for (var i = 0; i < key.length; i++) if (ans[i] === key[i]) correct++;
        var score = Math.round((correct / key.length) * 1000) / 10;
        var editId = ctx.editLjkId;
        ctx.editLjkId = null;
        S.mutate(function (s) {
          var rec = { id: editId || S.uid("ljk"), studentId: stu.id, studentName: stu.name, className: stu.className, key: key, answer: ans, correct: correct, total: key.length, score: score, date: S.todayIso() };
          if (editId) s.ljkSessions = s.ljkSessions.map(function (x) { return x.id === editId ? rec : x; });
          else s.ljkSessions.unshift(rec);
        }, editId ? "Edit LJK" : "Koreksi LJK", stu.name + ": " + score);
      });
    }

    root.querySelectorAll("[data-edit-ljk]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-edit-ljk");
        var l = st.ljkSessions.find(function (x) { return x.id === id; });
        var u = ui();
        if (l && typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Koreksi LJK — " + l.studentName,
            fields: [
              { id: "key", label: "Kunci Jawaban PG", value: l.key, required: true, full: true },
              { id: "answer", label: "Jawaban Siswa", value: l.answer, required: true, full: true }
            ],
            onSave: function (vals, setErr) {
              var k = String(vals.key || "").toUpperCase().replace(/[^A-E]/g, "");
              var a = String(vals.answer || "").toUpperCase().replace(/[^A-E]/g, "");
              if (!k) { setErr("Kunci jawaban wajib diisi huruf A–E."); return false; }
              var correct = 0;
              for (var i = 0; i < k.length; i++) if (a[i] === k[i]) correct++;
              var score = Math.round((correct / k.length) * 1000) / 10;
              S.mutate(function (s) {
                var target = s.ljkSessions.find(function (x) { return x.id === id; });
                if (target) { target.key = k; target.answer = a; target.correct = correct; target.total = k.length; target.score = score; }
              }, "Edit LJK", l.studentName + ": " + score);
              u.toast("Koreksi LJK Diperbarui", l.studentName + ": skor " + score, "TERSIMPAN");
            }
          });
        } else {
          ctx.editLjkId = id;
          ctx.render();
        }
      });
    });

    root.querySelectorAll("[data-del-ljk]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-del-ljk");
        var l = st.ljkSessions.find(function (x) { return x.id === id; });
        ui().confirm("Hapus Hasil LJK", "Hapus koreksi LJK milik \"" + (l ? l.studentName : id) + "\"?", function () {
          S.mutate(function (s) { s.ljkSessions = s.ljkSessions.filter(function (x) { return x.id !== id; }); if (ctx.editLjkId === id) ctx.editLjkId = null; }, "Hapus LJK", id);
          ui().toast("Hasil LJK Dihapus", l ? l.studentName : id, "HAPUS");
        }, "Hapus");
      });
    });

    var btnSyncLjk = root.querySelector("#btnSyncLjkToSas");
    if (btnSyncLjk) btnSyncLjk.addEventListener("click", function () {
      S.mutate(function (s) {
        S.syncStudentsToModules();
        s.ljkSessions.forEach(function (l) {
          var g = s.grades.find(function (x) { return x.studentId === l.studentId; });
          if (g) g.sas = l.score;
        });
      }, "Sinkron LJK ke Kolom SAS");
      ui().toast("Skor LJK Disinkronkan", "Skor LJK berhasil disinkronkan ke kolom SAS di Buku Nilai.", "SINKRON");
    });

    var btnLjkBlank = root.querySelector("#btnPrintLjkBlank");
    if (btnLjkBlank) btnLjkBlank.addEventListener("click", function () {
      var rows = "";
      for (var i = 1; i <= 30; i++) rows += '<tr><td>' + i + '</td><td>(A) (B) (C) (D)</td></tr>';
      S.openPrintReport({ title: "Lembar Jawaban Komputer (LJK) Standar ASAS/SAS", docType: "TEMPLATE LJK A4", bodyHtml: '<p>Nama: _______________________ | Kelas: _________ | No. Peserta: ____________</p><table class="rpt"><thead><tr><th>No</th><th>Pilihan Jawaban (Hitamkan Bulatan)</th></tr></thead><tbody>' + rows + '</tbody></table>' });
    });

    var btnRemPdf = root.querySelector("#btnPrintRemedial");
    if (btnRemPdf) btnRemPdf.addEventListener("click", function () {
      var rem = st.grades.filter(function (g) { return S.computeWeightedFinal(g) < st.kktpThreshold; });
      var peng = st.grades.filter(function (g) { return S.computeWeightedFinal(g) >= st.kktpThreshold; });
      var body = '<h4>1. Daftar Program Remedial (Nilai &lt; ' + st.kktpThreshold + ')</h4><table class="rpt"><thead><tr><th>Nama</th><th>Nilai Awal</th><th>Target KKTP</th><th>Tindak Lanjut</th></tr></thead><tbody>' +
        (rem.length ? rem.map(function (g) { return '<tr><td>' + S.esc(g.name) + '</td><td>' + S.computeWeightedFinal(g) + '</td><td>' + st.kktpThreshold + '</td><td>Bimbingan ulang &amp; tes perbaikan</td></tr>'; }).join("") : '<tr><td colspan="4">Semua siswa tuntas!</td></tr>') +
        '</tbody></table><h4>2. Daftar Program Pengayaan (≥ ' + st.kktpThreshold + ')</h4><p>' + (peng.map(function (g) { return S.esc(g.name) + " (" + S.computeWeightedFinal(g) + ")"; }).join(", ") || "-") + '</p>';
      S.openPrintReport({ title: "Analisis Hasil Ujian, Program Remedial & Pengayaan", docType: "KEMENDIKDASMEN", bodyHtml: body });
    });
  };

  // =========================================================================
  // 5. BANK SOAL HOTS, GENERATOR .CBT.JSON & INTEGRASI UJIAN.HTML
  // =========================================================================
  CoreModules.questionbank = function (root, ctx) {
    var S = getStore();
    var st = S.getState();
    var canManageQ = typeof S.canRole === "function" ? S.canRole("manageQuestionBank") : true;
    if (!canManageQ) {
      var roleNow = S.getActiveRole ? S.getActiveRole() : "";
      root.innerHTML = '<div class="panel-card" id="qbAuthorityLock" style="border-color:var(--warn);">' +
        '<h4>' + ico("lock", 16) + ' Bank Soal &amp; Kunci Jawaban Terlindungi (' + S.esc(S.roleDisplayLabel ? S.roleDisplayLabel() : roleNow) + ')</h4>' +
        '<p style="font-size:0.86rem;color:var(--text-muted);margin:8px 0 12px;">Demi menjaga kerahasiaan soal ujian &amp; kunci jawaban, modul Bank Soal HOTS hanya dapat dibuka oleh <strong>Guru Pengampu Mapel</strong> dan <strong>Admin Lembaga</strong>.</p>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        (roleNow === "SISWA_ORTU" ? '<a href="ujian.html" class="btn-primary btn-sm">Buka Portal Ujian CBT Siswa (ujian.html)</a>' : '') +
        '<button type="button" class="btn-outline btn-sm" id="btnQbGoGuide">Lihat Petunjuk Peran Saya</button>' +
        '</div></div>';
      var bGuide = root.querySelector("#btnQbGoGuide");
      if (bGuide) bGuide.addEventListener("click", function () {
        if (typeof global.SimOpenWorkspace === "function") global.SimOpenWorkspace("guide", "main", true);
      });
      return;
    }
    var editQ = ctx.editQId ? st.questions.find(function (x) { return x.id === ctx.editQId; }) : null;
    if (ctx.editQId && !editQ) ctx.editQId = null;

    var html = '<div class="grid-2" style="margin-bottom:14px;">' +
      '<form id="qForm" class="panel-card ' + (editQ ? "edit-form-active" : "") + '">' +
      (editQ ? '<div class="edit-banner"><span>Sedang Mengedit Soal</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditQ">Batal Edit</button></div>' : "") +
      '<h4>' + (editQ ? "Sunting Butir Soal HOTS / AKM" : "Tambah Butir Soal HOTS / AKM") + '</h4>' +
      '<div class="grid-3">' +
      '<div class="field-group"><label class="field-label">Tipe Soal</label><select id="qType" class="select">' +
      [["PG", "Pilihan Ganda"], ["BENAR_SALAH", "Benar-Salah"], ["ISIAN", "Isian Singkat"], ["URAIAN", "Uraian"]].map(function (t) {
        return '<option value="' + t[0] + '" ' + (editQ && editQ.type === t[0] ? "selected" : "") + '>' + t[1] + '</option>';
      }).join("") +
      '</select></div>' +
      '<div class="field-group"><label class="field-label">Mapel</label><input id="qSubj" class="input" value="' + S.esc(editQ ? editQ.subject : (st.school.defaultSubject || "IPA")) + '" /></div>' +
      '<div class="field-group"><label class="field-label">Level</label><input id="qLvl" class="input" value="' + S.esc(editQ ? editQ.level : "C4 (HOTS)") + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">Pertanyaan / Stimulus Soal</label><textarea id="qPrompt" class="textarea" rows="2" required>' + S.esc(editQ ? editQ.prompt : "") + '</textarea></div>' +
      '<div class="field-group"><label class="field-label">Opsi PG (pisahkan dengan | mis: Opsi A | Opsi B | Opsi C | Opsi D)</label><input id="qOpts" class="input" value="' + S.esc(editQ && editQ.options ? editQ.options.join(" | ") : "") + '" placeholder="Jawaban A | Jawaban B | Jawaban C | Jawaban D" /></div>' +
      '<div class="field-group"><label class="field-label">Kunci Jawaban (A/B/C/D atau Benar/Salah)</label><input id="qAns" class="input" value="' + S.esc(editQ ? editQ.answer : "A") + '" required /></div>' +
      '<button type="submit" class="btn-primary btn-sm">' + ico(editQ ? "checkCircle" : "plus", 14) + (editQ ? " Simpan Perubahan Soal" : " Simpan ke Bank Soal") + '</button>' +
      '</form>' +
      '<div class="panel-card">' +
      '<h4>Rilis Paket Ujian Online CBT (Terhubung ke ujian.html)</h4>' +
      '<div class="grid-2">' +
      '<div class="field-group"><label class="field-label">Judul Ujian</label><input id="cbtTitle" class="input" value="Sumatif Tengah Semester" /></div>' +
      '<div class="field-group"><label class="field-label">Token 6 Digit</label><input id="cbtToken" class="input" value="SIM26A" maxlength="8" /></div>' +
      '<div class="field-group"><label class="field-label">Durasi (Menit)</label><input id="cbtDur" type="number" class="input" value="60" /></div>' +
      '<div class="field-group"><label class="field-label">Maks Pindah Tab</label><input id="cbtMaxV" type="number" class="input" value="3" /></div>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;">' +
      '<button type="button" class="btn-primary btn-sm" id="btnLaunchCbt">' + ico("play", 14) + ' Buka &amp; Uji Langsung di Portal CBT</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnDlCbtJson">' + ico("download", 14) + ' Unduh .cbt.json</button>' +
      '<label class="btn-outline btn-sm" style="cursor:pointer;">Impor Hasil CBT (.json)<input type="file" id="cbtResImport" accept=".json" style="display:none;" /></label>' +
      '<button type="button" class="btn-outline btn-sm" id="btnAiPromptQ">' + ico("sparkles", 14) + ' Prompt Soal AI (0 Token)</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnPrintKisi">' + ico("printer", 14) + ' Cetak Kisi-Kisi PDF</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnCsvQuizizz">CSV Quizizz</button>' +
      '</div></div></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>No</th><th>Tipe / Level</th><th>Pertanyaan</th><th>Kunci</th><th>Aksi</th></tr></thead><tbody>' +
      (st.questions.length ? st.questions.map(function (q, i) {
        return '<tr><td>' + (i + 1) + '</td><td><span class="badge">' + S.esc(q.type) + '</span><br><small>' + S.esc(q.level || "") + '</small></td><td>' + S.esc(q.prompt) + '</td><td><strong>' + S.esc(q.answer) + '</strong></td>' +
          '<td><div class="action-row"><button type="button" class="btn-outline btn-sm" data-edit-q="' + S.esc(q.id) + '">' + ico("edit", 13) + ' Edit</button>' +
          '<button type="button" class="btn-danger btn-sm" data-del-q="' + S.esc(q.id) + '">' + ico("trash", 13) + ' Hapus</button></div></td></tr>';
      }).join("") : '<tr><td colspan="5" style="text-align:center;padding:16px;color:var(--text-muted);">Belum ada butir soal.</td></tr>') +
      '</tbody></table></div>';

    root.innerHTML = html;

    var btnCancelQ = root.querySelector("#btnCancelEditQ");
    if (btnCancelQ) btnCancelQ.addEventListener("click", function () { ctx.editQId = null; ctx.render(); });
    var btnAiQ = root.querySelector("#btnAiPromptQ");
    if (btnAiQ && global.SimModulAiFree && typeof global.SimModulAiFree.openQuestionPromptModal === "function") {
      btnAiQ.addEventListener("click", function () {
        global.SimModulAiFree.openQuestionPromptModal({
          subject: (root.querySelector("#qSubj") && root.querySelector("#qSubj").value) || (st.school.defaultSubject || "IPA"),
          onDone: function () { ctx.render(); }
        });
      });
    }

    root.querySelector("#qForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var optsRaw = root.querySelector("#qOpts").value.trim();
      var t = root.querySelector("#qType").value;
      var opts = t === "BENAR_SALAH" ? ["Benar", "Salah"] : (optsRaw ? optsRaw.split("|").map(function (s) { return s.trim(); }).filter(Boolean) : ["Opsi A", "Opsi B", "Opsi C", "Opsi D"]);
      var qId = ctx.editQId;
      ctx.editQId = null;
      S.mutate(function (s) {
        var rec = {
          id: qId || S.uid("q"), type: t, subject: root.querySelector("#qSubj").value.trim(),
          level: root.querySelector("#qLvl").value.trim(), prompt: root.querySelector("#qPrompt").value.trim(),
          options: opts, answer: root.querySelector("#qAns").value.trim()
        };
        if (qId) s.questions = s.questions.map(function (x) { return x.id === qId ? rec : x; });
        else s.questions.push(rec);
      }, qId ? "Edit Soal HOTS" : "Tambah Soal HOTS");
    });

    function buildCbtPkg() {
      return {
        sessionId: "cbt_" + Date.now(),
        schoolName: st.school.schoolName || "SIM Sekolah",
        title: root.querySelector("#cbtTitle").value.trim() || "Ujian Online",
        subject: st.school.defaultSubject || "Umum",
        className: "VII-A",
        token: (root.querySelector("#cbtToken").value.trim() || "SIM26A").toUpperCase(),
        durationMinutes: Math.max(5, Number(root.querySelector("#cbtDur").value) || 60),
        maxViolations: Math.max(1, Number(root.querySelector("#cbtMaxV").value) || 3),
        shuffleQuestions: true,
        shuffleOptions: true,
        teacherWhatsApp: "628315882350",
        questions: st.questions.map(function (q) {
          return { id: q.id, type: q.type, prompt: q.prompt, options: q.options || [], answerKey: q.answer };
        })
      };
    }

    root.querySelector("#btnLaunchCbt").addEventListener("click", function () {
      if (!st.questions.length) { ui().toast("Bank Soal Kosong", "Tambahkan minimal 1 butir soal terlebih dahulu.", "INFO"); return; }
      var pkg = buildCbtPkg();
      try { localStorage.setItem(S.CBT_LAUNCH_KEY, JSON.stringify(pkg)); } catch (e) {}
      window.open("ujian.html?bridge=1", "_blank");
    });

    root.querySelector("#btnDlCbtJson").addEventListener("click", function () {
      if (!st.questions.length) { ui().toast("Bank Soal Kosong", "Tambahkan minimal 1 butir soal terlebih dahulu.", "INFO"); return; }
      var pkg = buildCbtPkg();
      S.downloadBlob("PAKET_CBT_" + pkg.token + ".cbt.json", JSON.stringify(pkg, null, 2), "application/json");
    });

    root.querySelector("#cbtResImport").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var res = JSON.parse(String(r.result || "{}"));
          var totalObj = 0, correctObj = 0;
          st.questions.forEach(function (q) {
            if (q.type === "PG" || q.type === "BENAR_SALAH") {
              totalObj++;
              if (res.answers && String(res.answers[q.id] || "").toUpperCase() === String(q.answer).toUpperCase()) correctObj++;
            }
          });
          var score = totalObj ? Math.round((correctObj / totalObj) * 1000) / 10 : 0;
          S.mutate(function (s) {
            var stu = s.students.find(function (x) { return x.name.toLowerCase() === String(res.studentName || "").toLowerCase(); });
            if (stu) {
              S.syncStudentsToModules();
              var g = s.grades.find(function (x) { return x.studentId === stu.id; });
              if (g) g.sts = score;
            }
          }, "Impor Hasil CBT", (res.studentName || "Peserta") + " -> Skor " + score);
          ui().toast("Hasil CBT Dikoreksi", (res.studentName || "Peserta") + ": " + score + " (" + correctObj + "/" + totalObj + ") disinkronkan ke Buku Nilai.", "CBT");
        } catch (err) { ui().toast("File Tidak Valid", "File hasil CBT JSON tidak dapat dibaca.", "ERROR"); }
      };
      r.readAsText(file);
    });

    root.querySelector("#btnPrintKisi").addEventListener("click", function () {
      var tbl = '<table class="rpt"><thead><tr><th>No</th><th>Tipe</th><th>Level</th><th>Butir Soal</th><th>Kunci</th></tr></thead><tbody>' +
        st.questions.map(function (q, i) { return '<tr><td>' + (i + 1) + '</td><td>' + S.esc(q.type) + '</td><td>' + S.esc(q.level) + '</td><td>' + S.esc(q.prompt) + '</td><td>' + S.esc(q.answer) + '</td></tr>'; }).join("") +
        '</tbody></table>';
      S.openPrintReport({ title: "Kisi-Kisi & Kartu Soal HOTS", docType: "BANK SOAL", bodyHtml: tbl });
    });

    root.querySelector("#btnCsvQuizizz").addEventListener("click", function () {
      S.exportCsv("bank_soal_quizizz.csv", ["Question Text", "Question Type", "Option 1", "Option 2", "Option 3", "Option 4", "Correct Answer"], st.questions.map(function (q) {
        var o = q.options || [];
        return [q.prompt, q.type === "PG" ? "Multiple Choice" : q.type, o[0] || "", o[1] || "", o[2] || "", o[3] || "", q.answer];
      }));
    });

    root.querySelectorAll("[data-edit-q]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-edit-q");
        var q = st.questions.find(function (x) { return x.id === id; });
        var u = ui();
        if (q && typeof u.openEditModal === "function") {
          u.openEditModal({
            title: "Edit Butir Soal HOTS",
            fields: [
              { id: "type", label: "Tipe Soal", type: "select", value: q.type, options: [["PG", "Pilihan Ganda"], ["BENAR_SALAH", "Benar-Salah"], ["ISIAN", "Isian Singkat"], ["URAIAN", "Uraian"]] },
              { id: "subject", label: "Mata Pelajaran", value: q.subject || (st.school.defaultSubject || "IPA") },
              { id: "level", label: "Level Kognitif", value: q.level || "C4 (HOTS)" },
              { id: "answer", label: "Kunci Jawaban", value: q.answer, required: true },
              { id: "prompt", label: "Pertanyaan / Stimulus Soal", type: "textarea", value: q.prompt, required: true, full: true },
              { id: "options", label: "Opsi PG (pisahkan dengan |)", value: (q.options || []).join(" | "), full: true }
            ],
            onSave: function (vals, setErr) {
              if (!vals.prompt || !vals.answer) { setErr("Pertanyaan dan kunci jawaban wajib diisi."); return false; }
              var opts = vals.type === "BENAR_SALAH" ? ["Benar", "Salah"] : (vals.options ? vals.options.split("|").map(function (s) { return s.trim(); }).filter(Boolean) : ["Opsi A", "Opsi B", "Opsi C", "Opsi D"]);
              S.mutate(function (s) {
                var target = s.questions.find(function (x) { return x.id === id; });
                if (!target) return;
                target.type = vals.type; target.subject = vals.subject; target.level = vals.level;
                target.prompt = vals.prompt; target.options = opts; target.answer = vals.answer;
              }, "Edit Soal HOTS");
              u.toast("Butir Soal Diperbarui", vals.prompt.slice(0, 60), "TERSIMPAN");
            }
          });
        } else {
          ctx.editQId = id;
          ctx.render();
        }
      });
    });

    root.querySelectorAll("[data-del-q]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-del-q");
        ui().confirm("Hapus Butir Soal", "Hapus butir soal ini dari Bank Soal?", function () {
          S.mutate(function (s) { s.questions = s.questions.filter(function (x) { return x.id !== id; }); if (ctx.editQId === id) ctx.editQId = null; }, "Hapus Soal", id);
          ui().toast("Butir Soal Dihapus", "Soal dihapus dari Bank Soal.", "HAPUS");
        }, "Hapus");
      });
    });
  };

  global.SimCoreModules = CoreModules;
})(window);
