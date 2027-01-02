(function (global) {
  "use strict";

  var STORE_KEY = "simsekolah_unified_v2";
  var SCHOOL_KEY = "ajarmerdeka_school_identity_v1";
  var SCHOOL_LOGO_KEY = "ajarmerdeka_school_logo_v1";
  var SCHOOL_KAB_LOGO_KEY = "ajarmerdeka_school_kab_logo_v1";
  var PHOTO_KEY = "ajarmerdeka_teacher_photo_v1";
  var AGENDA_KEY = "ajarmerdeka_agenda_v1";
  var PORTAL_KEY = "simsekolah_web_portal_v2";
  var STUDENT_PORTAL_KEY = "simsekolah_student_auth_v1";
  var CBT_LAUNCH_KEY = "simsekolah_cbt_launch_pkg";
  var CBT_RESULTS_KEY = "simsekolah_cbt_results_v1";

  var CP_BANK = [
    { id: "cp-paud", fase: "Fondasi (PAUD)", mapel: "Nilai Agama, Jati Diri & Literasi-STEAM", cp: "Anak mengenal nilai agama, budi pekerti, jati diri, kesehatan fisik, serta dasar literasi, matematika, sains, teknologi, rekayasa, dan seni melalui bermain bermakna." },
    { id: "cp-a-bind", fase: "Fase A (SD 1-2)", mapel: "Bahasa Indonesia", cp: "Peserta didik mampu bersikap menjadi pendengar yang penuh perhatian, memahami pesan lisan, membaca teks sederhana, serta menulis kalimat pendek dengan ejaan yang tepat." },
    { id: "cp-b-mat", fase: "Fase B (SD 3-4)", mapel: "Matematika", cp: "Peserta didik menunjukkan pemahaman dan intuisi bilangan cacah sampai 10.000, operasi hitung, pecahan senilai, serta pengukuran panjang dan luas." },
    { id: "cp-c-ipas", fase: "Fase C (SD 5-6)", mapel: "IPAS", cp: "Peserta didik melakukan simulasi pemanfaatan energi, mengenal tata surya, sistem organ manusia, keragaman budaya, dan kegiatan ekonomi masyarakat sekitar." },
    { id: "cp-d-ipa", fase: "Fase D (SMP 7-9)", mapel: "IPA", cp: "Peserta didik mampu melakukan pengukuran, memahami sifat zat dan perubahannya, sistem organisasi kehidupan, interaksi ekosistem, gerak dan gaya, serta energi ramah lingkungan." },
    { id: "cp-d-bind", fase: "Fase D (SMP 7-9)", mapel: "Bahasa Indonesia", cp: "Peserta didik memahami informasi dari teks deskripsi, narasi, prosedur, dan eksplanasi, serta mempresentasikan gagasan secara kritis, santun, dan logis." },
    { id: "cp-d-mat", fase: "Fase D (SMP 7-9)", mapel: "Matematika", cp: "Peserta didik membaca, menulis, dan membandingkan bilangan rasional, menerapkan aljabar linier, teorema Pythagoras, serta menyajikan data statistika." },
    { id: "cp-d-kka", fase: "Fase D (SMP 7-9)", mapel: "Koding & Kecerdasan Artifisial (KKA)", cp: "Peserta didik menerapkan berpikir komputasional (dekomposisi, pola, abstraksi, algoritma), menyusun program blok/teks sederhana, serta memahami etika, bias, dan keamanan penggunaan Kecerdasan Artifisial sesuai Kepmendikdasmen No. 127/P/2025." },
    { id: "cp-e-inf", fase: "Fase E (SMA/SMK 10)", mapel: "Informatika & KKA", cp: "Peserta didik mampu merancang algoritma terstruktur, mengelola data, memahami jaringan komputer, serta mengaudit keandalan dan etika model Kecerdasan Artifisial." },
    { id: "cp-f-ppkn", fase: "Fase F (SMA/SMK 11-12)", mapel: "Pendidikan Pancasila", cp: "Peserta didik menganalisis dinamika Pancasila dalam kehidupan berbangsa, konstitusi UUD 1945, hak dan kewajiban warga negara, serta praktik demokrasi berkeadaban." }
  ];

  var ACCENT_OPTIONS = [
    { id: "teal", label: "Merdeka Teal" },
    { id: "blue", label: "Biru Nusantara" },
    { id: "green", label: "Hijau Madrasah" },
    { id: "indigo", label: "Indigo Akademik" },
    { id: "gold", label: "Emas Pramuka" },
    { id: "maroon", label: "Maroon Elegan" }
  ];

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function esc(val) {
    return String(val == null ? "" : val).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function uid(prefix) {
    return (prefix || "id") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
  }

  function defaultWakaBell() {
    return {
      startHm: "07:00",
      jpMinutes: 40,
      totalPeriods: 8,
      break1After: 4,
      break1Min: 15,
      break2After: 6,
      break2Min: 15,
      includeCeremony: true,
      fridayStartHm: "07:00",
      fridayJpMin: 35,
      fridayTotalPeriods: 5,
      fridayBreakAfter: 2,
      fridayBreakMin: 15,
      saturdayStartHm: "07:00",
      saturdayJpMin: 35,
      saturdayTotalPeriods: 6,
      saturdayBreakAfter: 3,
      saturdayBreakMin: 15,
      ramadanEnabled: false,
      ramadanStartHm: "07:30",
      ramadanJpMin: 30,
      ramadanBreakMin: 15,
      fiveDayWeek: false,
      classesList: ["VII-A", "VII-B", "VIII-A"],
      mode: "Normal"
    };
  }

  function defaultBellConfig() {
    return {
      enabled: false,
      chimeSound: true,
      voiceSpeech: true,
      voiceLangMode: "bilingual",
      voiceGender: "female",
      voiceTone: "melodious",
      voiceRate: 0.94,
      chimeStyle: "westminster",
      chimeVolume: 0.85,
      voiceVolume: 1.0,
      voiceIdUri: "",
      voiceEnUri: "",
      customGreetingId: "",
      customGreetingEn: "",
      customClosingId: "",
      customClosingEn: "",
      customScripts: {},
      customAudioMeta: {},
      customAnnouncements: [],
      repeatCount: 1,
      broadcastLog: [],
      warnBeforeMin: 5,
      teacherReminder: true,
      desktopNotify: false
    };
  }

  function defaultGateConfig() {
    return {
      tatibAutoLate: false,
      tatibLateGraceMin: 10,
      tatibLatePoints: 5,
      ttsBilingual: true,
      fillLightDefault: false,
      autoScheduleEnabled: false,
      autoStartHm: "06:15",
      autoEndHm: "07:30",
      autoDays: [1, 2, 3, 4, 5, 6],
      autoCloseOnEnd: true,
      skipHolidays: true,
      faceEngineMode: "local96d"
    };
  }

  function defaultState() {
    return {
      version: "3.63.0",
      build: 53,
      accentTheme: "teal",
      kktpThreshold: 75,
      gateConfig: defaultGateConfig(),
      weights: { formatif: 25, tugas: 15, praktik: 15, sts: 20, sas: 20, proyek: 5 },
      school: {
        schoolName: "",
        npsn: "",
        address: "",
        schoolCity: "",
        teacherName: "",
        teacherNip: "",
        teacherPhone: "",
        teacherPhoneUpdatedAt: "",
        principalName: "",
        principalNip: "",
        academicYear: "2026/2027",
        semester: "Ganjil",
        schoolStartHm: "07:00",
      schoolEndHm: "14:00",
      schoolEndFriHm: "11:30"
      },
      activePeriod: { academicYear: "2026/2027", semester: "Ganjil" },
      viewPeriod: { academicYear: "2026/2027", semester: "Ganjil" },
      archivePolicy: { lockArchiveForNonAdmin: true, allowAdminEditArchive: true },
      yearVault: {},
      periodVault: {},
      periodOrder: [],
      alumni: [],
      bellConfig: defaultBellConfig(),
      students: [],
      staff: [],
      documents: [],
      attendance: [],
      leaveRequests: [],
      habits: [],
      formativeSessions: [],
      grades: [],
      ljkSessions: [],
      questions: [],
      bkPoints: [],
      tatibLetters: [],
      tatibConfig: {
        coordinatorName: "Ratna Hastuti, S.Pd.",
        coordinatorNip: "19930424 202012 2 015",
        coordinatorStaffId: "",
        wakaName: "Ahmad Sukrisno A.H., S.Pd., M.H.",
        wakaNip: "19910222 202012 1 006",
        letterCounter: 0,
        customItems: []
      },
      anecdotes: [],
      journals: [],
      dispositions: [],
      outgoingLetters: [],
      outgoingMailSeq: 1,
      letterSettings: {
        instansiInduk: "",
        bidangDinas: "DINAS PENDIDIKAN",
        defaultClassCode: "400.3.5",
        schoolMailCode: "",
        numberPattern: "{SEQ}/{KLAS}/{KODE}/{BLN}/{THN}",
        phone: "",
        email: "",
        website: "",
        postalCode: ""
      },
      financeEntries: [],
      sarpras: [],
      wakaBell: defaultWakaBell(),
      wakaSchedule: [],
      wakaLoads: [],
      wakaUnavailabilities: [],
      substitutes: [],
      wakaConfig: { minJtm: 24, maxJtm: 40, skNumber: "" },
      announcements: [],
      agendas: [],
      partnerLinks: [],
      archives: [],
      auditLogs: [],
      effectiveWeeks: {
        totalWeeks: 20,
        holidayWeeks: 3,
        jpPerWeek: 4,
        academicYear: "2026/2027",
        version: 1,
        locked: false,
        lockedByRole: "",
        updatedBy: "",
        updatedAt: "",
        ganjil: { blocked: {}, effectiveCount: 30, totalSlots: 30 },
        genap: { blocked: {}, effectiveCount: 30, totalSlots: 30 },
        byGrade: {},
        prevSnapshot: null
      },
      authorityPolicy: {
        strictConfigured: false,
        allowTuEditStudents: true,
        allowTeacherEditStudents: false,
        allowTeacherEditSchedule: false,
        allowTeacherEditWeights: false,
        kepsekApprovalRequired: true,
        recoveryPukHash: ""
      },
      staffAttendance: [],
      kepsekApprovals: {}
    };
  }

  function safeParse(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed != null ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  var listeners = [];
  var YEAR_SCOPED_KEYS = ["students", "sarpras"];
  var PERIOD_SCOPED_KEYS = [
    "kktpThreshold", "weights", "attendance", "staffAttendance", "leaveRequests", "habits",
    "formativeSessions", "grades", "ljkSessions", "questions", "bkPoints", "tatibLetters", "anecdotes",
    "journals", "dispositions", "outgoingLetters", "outgoingMailSeq", "financeEntries",
    "wakaBell", "wakaSchedule", "wakaLoads", "wakaUnavailabilities", "substitutes",
    "wakaConfig", "announcements", "agendas", "effectiveWeeks", "kepsekApprovals"
  ];
  var state = loadState();

  function cloneDeep(obj) {
    try { return JSON.parse(JSON.stringify(obj)); } catch (e) { return obj; }
  }

  function normalizeAcademicYear(raw) {
    var s = String(raw || "").trim().replace(/\s+/g, "").replace(/-/g, "/");
    var mFull = s.match(/^(\d{4})\/(\d{4})$/);
    if (mFull) return mFull[1] + "/" + mFull[2];
    var mShort = s.match(/^(\d{4})\/(\d{2})$/);
    if (mShort) {
      var y1 = Number(mShort[1]);
      return y1 + "/" + (y1 + 1);
    }
    var mYear = s.match(/^(\d{4})$/);
    if (mYear) {
      var yStart = Number(mYear[1]);
      return yStart + "/" + (yStart + 1);
    }
    return s || "2026/2027";
  }

  function normalizeSemester(raw) {
    var s = String(raw || "").trim().toLowerCase();
    if (!s) return "Ganjil";
    if (s.indexOf("genap") >= 0 || /^2$/.test(s) || /\bii\b/.test(s)) return "Genap";
    return "Ganjil";
  }

  function makePeriodKey(ay, sem) {
    return normalizeAcademicYear(ay) + "|" + normalizeSemester(sem);
  }

  function parsePeriodKey(key) {
    var parts = String(key || "").split("|");
    return {
      academicYear: normalizeAcademicYear(parts[0] || "2026/2027"),
      semester: normalizeSemester(parts[1] || "Ganjil")
    };
  }

  function sortPeriodKeys(keys) {
    return (keys || []).slice().sort(function (a, b) {
      var pa = parsePeriodKey(a), pb = parsePeriodKey(b);
      var cmp = pa.academicYear.localeCompare(pb.academicYear);
      if (cmp !== 0) return cmp;
      return (pa.semester === "Ganjil" ? 0 : 1) - (pb.semester === "Ganjil" ? 0 : 1);
    });
  }

  function normalizeTeacherNameKey(name) {
    return String(name || "")
      .toLowerCase()
      .replace(/,\s*(s\.?pd\.?|m\.?pd\.?|s\.?ag\.?|s\.?kom\.?|s\.?e\.?|s\.?si\.?|s\.?h\.?|m\.?m\.?|m\.?si\.?|spd|mpd|gr\.?|dra\.?|drs\.?|hj\.?|h\.?)[\s,.]*/gi, " ")
      .replace(/[^\w\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function matchTeacherToStaff(teacherName, teacherStaffId, teacherNip, staffList) {
    var list = Array.isArray(staffList) ? staffList : [];
    if (!list.length) return null;
    if (teacherStaffId) {
      var byId = list.find(function (m) { return m && m.id === teacherStaffId; });
      if (byId) return byId;
    }
    var nipClean = String(teacherNip || "").trim();
    if (nipClean && nipClean !== "-") {
      var byNip = list.find(function (m) { return m && String(m.nip || "").trim() === nipClean; });
      if (byNip) return byNip;
    }
    var exactLow = String(teacherName || "").trim().toLowerCase();
    if (!exactLow) return null;
    var byExact = list.find(function (m) { return m && String(m.name || "").trim().toLowerCase() === exactLow; });
    if (byExact) return byExact;
    var baseKey = normalizeTeacherNameKey(teacherName);
    if (!baseKey) return null;
    var baseMatches = list.filter(function (m) { return m && normalizeTeacherNameKey(m.name) === baseKey; });
    return baseMatches.length === 1 ? baseMatches[0] : null;
  }

  function bindScheduleTeacherRefs(s) {
    if (!s || !Array.isArray(s.staff)) return;
    ["wakaSchedule", "wakaLoads", "wakaUnavailabilities"].forEach(function (col) {
      if (!Array.isArray(s[col])) return;
      s[col].forEach(function (it) {
        if (!it) return;
        var stf = matchTeacherToStaff(it.teacher, it.teacherStaffId, it.teacherNip, s.staff);
        if (stf) {
          it.teacherStaffId = stf.id;
          it.teacherNip = stf.nip || it.teacherNip || "";
        }
      });
    });
  }

  function exportCurrentDlBackup() {
    if (global.BinDeepLearningModule && typeof global.BinDeepLearningModule.exportScopeBackup === "function") {
      try { return JSON.parse(global.BinDeepLearningModule.exportScopeBackup("simpro_default")); } catch (e) {}
    }
    return null;
  }

  function applyDlBackup(dlBackup) {
    if (!global.BinDeepLearningModule) return;
    var payload = (dlBackup && typeof dlBackup === "object")
      ? dlBackup
      : { module: "BinDeepLearningModule", scope: "simpro_default", customDocs: [], editedDocs: {}, deletedCodes: [] };
    if (typeof global.BinDeepLearningModule.importScopeBackup === "function") {
      global.BinDeepLearningModule.importScopeBackup("simpro_default", JSON.stringify(payload));
    }
  }

  function syncCurrentStateIntoVault(s, opts) {
    opts = opts || {};
    if (!s || !s.school) return;
    var ay = normalizeAcademicYear((s.viewPeriod && s.viewPeriod.academicYear) || s.school.academicYear);
    var sem = normalizeSemester((s.viewPeriod && s.viewPeriod.semester) || s.school.semester);
    var key = makePeriodKey(ay, sem);
    s.school.academicYear = ay;
    s.school.semester = sem;
    s.viewPeriod = { academicYear: ay, semester: sem };
    if (!s.activePeriod || !s.activePeriod.academicYear) {
      s.activePeriod = { academicYear: ay, semester: sem };
    } else {
      s.activePeriod = {
        academicYear: normalizeAcademicYear(s.activePeriod.academicYear),
        semester: normalizeSemester(s.activePeriod.semester)
      };
    }
    if (!s.yearVault || typeof s.yearVault !== "object") s.yearVault = {};
    if (!s.periodVault || typeof s.periodVault !== "object") s.periodVault = {};
    if (!s.archivePolicy || typeof s.archivePolicy !== "object") {
      s.archivePolicy = { lockArchiveForNonAdmin: true, allowAdminEditArchive: true };
    }

    var yRec = s.yearVault[ay] && typeof s.yearVault[ay] === "object" ? Object.assign({}, s.yearVault[ay]) : { year: ay };
    YEAR_SCOPED_KEYS.forEach(function (k) { yRec[k] = cloneDeep(s[k] || []); });
    yRec.classesList = cloneDeep((s.wakaBell && s.wakaBell.classesList) || []);
    yRec.updatedAt = new Date().toISOString();
    s.yearVault[ay] = yRec;

    var prevMeta = s.periodVault[key] || {};
    var pData = {};
    PERIOD_SCOPED_KEYS.forEach(function (k) { pData[k] = cloneDeep(s[k]); });
    var dlBak = opts.skipDl ? (prevMeta.dlBackup || null) : (exportCurrentDlBackup() || prevMeta.dlBackup || null);
    s.periodVault[key] = {
      periodKey: key,
      academicYear: ay,
      semester: sem,
      updatedAt: new Date().toISOString(),
      archived: Boolean(prevMeta.archived),
      archiveCode: prevMeta.archiveCode || "",
      archiveDate: prevMeta.archiveDate || "",
      dlBackup: dlBak,
      data: pData
    };
    s.periodOrder = sortPeriodKeys(Object.keys(s.periodVault));
  }

  function promoteClassNameStr(name, step) {
    var s = String(name || "").trim();
    if (!s) return { name: "", graduated: false };
    var d = Number(step) || 1;
    var romMap = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
    var revRom = { 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI", 7: "VII", 8: "VIII", 9: "IX", 10: "X", 11: "XI", 12: "XII" };
    var mR = s.match(/^(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)([\s\-_.].*|$)/i);
    if (mR) {
      var g = romMap[mR[1].toUpperCase()] || 0;
      if (g === 6 || g === 9 || g === 12) return { name: s, graduated: true };
      var ng = g + d;
      if (revRom[ng]) return { name: revRom[ng] + mR[2], graduated: false };
    }
    var mN = s.match(/^(?:Kelas\s+)?(1[0-2]|[1-9])([\s\-_.A-Za-z].*|$)/i);
    if (mN) {
      var gn = Number(mN[1]) || 0;
      if (gn === 6 || gn === 9 || gn === 12) return { name: s, graduated: true };
      var pref = /^Kelas\s+/i.test(s) ? "Kelas " : "";
      return { name: pref + (gn + d) + mN[2], graduated: false };
    }
    return { name: s, graduated: false };
  }

  function buildYearDataForTarget(srcStudents, srcClassesList, srcSarpras, mode) {
    var m = mode || "copy";
    if (m === "fresh") {
      return {
        students: [],
        classesList: (srcClassesList && srcClassesList.length) ? cloneDeep(srcClassesList) : ["VII-A"],
        sarpras: cloneDeep(srcSarpras || []),
        promotedCount: 0,
        graduatedCount: 0
      };
    }
    if (m === "copy") {
      return {
        students: (srcStudents || []).map(function (st) { return Object.assign({}, cloneDeep(st), { id: uid("stu") }); }),
        classesList: cloneDeep(srcClassesList || ["VII-A"]),
        sarpras: cloneDeep(srcSarpras || []),
        promotedCount: (srcStudents || []).length,
        graduatedCount: 0
      };
    }
    var nextClsSet = {};
    var nextStudents = [];
    var graduatedRecords = [];
    var promoted = 0, graduated = 0;
    (srcClassesList || []).forEach(function (cName) {
      var resC = promoteClassNameStr(cName, 1);
      if (!resC.graduated && resC.name) nextClsSet[resC.name] = true;
      if (/^(VII|7|I|1|X|10)([\s\-_.]|$)/i.test(cName)) nextClsSet[cName] = true;
    });
    (srcStudents || []).forEach(function (st) {
      if (!st || st.status === "Pindah/Lulus") return;
      var pr = promoteClassNameStr(st.className || "", 1);
      if (pr.graduated) {
        graduated++;
        graduatedRecords.push(cloneDeep(st));
        return;
      }
      var newCls = pr.name || st.className;
      if (newCls) nextClsSet[newCls] = true;
      nextStudents.push(Object.assign({}, cloneDeep(st), { id: uid("stu"), className: newCls, status: "Aktif" }));
      promoted++;
    });
    var nextClasses = Object.keys(nextClsSet).sort();
    if (!nextClasses.length) nextClasses = ["VII-A"];
    return {
      students: nextStudents,
      classesList: nextClasses,
      sarpras: cloneDeep(srcSarpras || []),
      promotedCount: promoted,
      graduatedCount: graduated,
      graduatedRecords: graduatedRecords
    };
  }

  function archiveGraduatedStudentsToAlumni(targetState, records, gradYear) {
    if (!targetState || !Array.isArray(records) || !records.length) return 0;
    if (!Array.isArray(targetState.alumni)) targetState.alumni = [];
    var yr = normalizeAcademicYear(gradYear || (targetState.school && targetState.school.academicYear) || "2026/2027");
    var existingKeys = {};
    targetState.alumni.forEach(function (al) {
      if (!al) return;
      var ky = (String(al.nis || al.name || "").trim().toLowerCase()) + "|" + normalizeAcademicYear(al.graduationYear || yr);
      existingKeys[ky] = true;
    });
    var added = 0;
    records.forEach(function (st) {
      if (!st || !st.name) return;
      var ky = (String(st.nis || st.name || "").trim().toLowerCase()) + "|" + yr;
      if (existingKeys[ky]) return;
      existingKeys[ky] = true;
      targetState.alumni.unshift({
        id: uid("alm"),
        sourceStudentId: st.id || "",
        nis: String(st.nis || ""),
        nisn: String(st.nisn || ""),
        name: String(st.name || ""),
        gender: st.gender === "P" ? "P" : "L",
        lastClass: String(st.className || ""),
        graduationYear: yr,
        graduationDate: todayIso(),
        ijazahNumber: "",
        sklNumber: "",
        destinationSchool: "",
        parentPhone: String(st.parentPhone || ""),
        birthDate: String(st.birthDate || ""),
        status: "Lulus",
        note: "Lulus otomatis saat kenaikan tahun pelajaran"
      });
      added++;
    });
    return added;
  }

  function nextAcademicYearLabel(curAy) {
    var norm = normalizeAcademicYear(curAy);
    var m = norm.match(/^(\d{4})\/(\d{4})$/);
    if (!m) return "2027/2028";
    return (Number(m[1]) + 1) + "/" + (Number(m[2]) + 1);
  }

  function loadState() {
    var base = defaultState();
    var saved = safeParse(STORE_KEY, null);
    if (saved && typeof saved === "object") {
      Object.keys(base).forEach(function (k) {
        if (saved[k] !== undefined) {
          if (k === "wakaBell" && saved[k] && typeof saved[k] === "object") {
            base.wakaBell = Object.assign(defaultWakaBell(), saved[k]);
          } else if (k === "wakaConfig" && saved[k] && typeof saved[k] === "object") {
            base.wakaConfig = Object.assign({ minJtm: 24, maxJtm: 40, skNumber: "" }, saved[k]);
          } else if (k === "authorityPolicy" && saved[k] && typeof saved[k] === "object") {
            base.authorityPolicy = Object.assign(defaultState().authorityPolicy, saved[k]);
          } else if (k === "kepsekApprovals" && saved[k] && typeof saved[k] === "object") {
            base.kepsekApprovals = Object.assign({}, saved[k]);
          } else if (k === "letterSettings" && saved[k] && typeof saved[k] === "object") {
            base.letterSettings = Object.assign(defaultState().letterSettings, saved[k]);
          } else if (k === "archivePolicy" && saved[k] && typeof saved[k] === "object") {
            base.archivePolicy = Object.assign(defaultState().archivePolicy, saved[k]);
          } else if (k === "bellConfig" && saved[k] && typeof saved[k] === "object") {
          } else if (k === "gateConfig" && saved[k] && typeof saved[k] === "object") {
            base.gateConfig = Object.assign(defaultGateConfig(), saved[k]);
          } else if (k === "bellConfig" && saved[k] && typeof saved[k] === "object") {
            base.bellConfig = Object.assign(defaultBellConfig(), saved[k]);
          } else {
            base[k] = saved[k];
          }
        }
      });
    }
    base.version = "3.63.0";
    base.build = 61;
    if (base.wakaBell && base.wakaBell.mode === "Mode Ramadan") base.wakaBell.ramadanEnabled = true;
    ["students", "alumni", "staff", "documents", "attendance", "staffAttendance", "leaveRequests", "habits", "formativeSessions", "grades", "ljkSessions", "questions", "bkPoints", "tatibLetters", "anecdotes", "journals", "dispositions", "outgoingLetters", "financeEntries", "sarpras", "wakaSchedule", "wakaLoads", "wakaUnavailabilities", "substitutes", "announcements", "agendas"].forEach(function (colKey) {
      if (!Array.isArray(base[colKey])) base[colKey] = [];
      var seenIds = {};
      base[colKey].forEach(function (item, idx) {
        if (!item || typeof item !== "object") return;
        if (!item.id || seenIds[item.id]) item.id = uid(colKey.slice(0, 3) + "_" + idx);
        seenIds[item.id] = true;
      });
    });
    var legacySchool = safeParse(SCHOOL_KEY, null);
    if (legacySchool && typeof legacySchool === "object") {
      base.school.schoolName = legacySchool.schoolName || base.school.schoolName;
      base.school.npsn = legacySchool.npsn || base.school.npsn;
      base.school.address = legacySchool.address || base.school.address;
      base.school.teacherName = legacySchool.teacherName || base.school.teacherName;
      base.school.teacherNip = legacySchool.teacherNip || base.school.teacherNip;
      base.school.teacherPhone = legacySchool.teacherPhone || base.school.teacherPhone || "";
      base.school.teacherPhoneUpdatedAt = legacySchool.teacherPhoneUpdatedAt || base.school.teacherPhoneUpdatedAt || "";
      base.school.principalName = legacySchool.principalName || base.school.principalName;
      base.school.principalNip = legacySchool.principalNip || base.school.principalNip;
    }
    // Standarisasi semua nomor HP/WA lama ke format +628XXXXXX saat memuat state
    if (base.school && base.school.teacherPhone && isValidWaNumber(base.school.teacherPhone)) {
      base.school.teacherPhone = normalizeWaNumber(base.school.teacherPhone);
    }
    (base.staff || []).forEach(function (g) {
      if (g && g.phone && isValidWaNumber(g.phone)) g.phone = normalizeWaNumber(g.phone);
    });
    (base.students || []).forEach(function (st) {
      if (st && st.parentPhone && isValidWaNumber(st.parentPhone)) st.parentPhone = normalizeWaNumber(st.parentPhone);
    });
    (base.alumni || []).forEach(function (al) {
      if (al && al.parentPhone && isValidWaNumber(al.parentPhone)) al.parentPhone = normalizeWaNumber(al.parentPhone);
    });
    // Migrasi otomatis agenda lama dari localStorage ke SimStore agar tersinkron lintas perangkat
    var legacyAgendas = safeParse(AGENDA_KEY, []);
    if ((!base.agendas || !base.agendas.length) && Array.isArray(legacyAgendas) && legacyAgendas.length) {
      base.agendas = legacyAgendas.slice();
    }
    if (!Array.isArray(base.partnerLinks) || !base.partnerLinks.length) {
      base.partnerLinks = getDefaultPartnerLinks();
    } else {
      var pIds = {};
      base.partnerLinks.forEach(function (p) { if (p && p.id) pIds[p.id] = 1; });
      var defs = getDefaultPartnerLinks();
      ["sipintar_pip", "laporan_pip", "ipusnas", "belajar_id"].forEach(function (did) {
        if (!pIds[did]) {
          var foundDef = defs.find(function (d) { return d.id === did; });
          if (foundDef) base.partnerLinks.splice(did === "laporan_pip" ? 2 : 1, 0, foundDef);
        }
      });
      [
        "ai_arena", "ai_notebooklm", "ai_ollama", "ai_imagefree", "ai_jellykit",
        "ai_framepack", "ai_chotutts", "ai_autoclip", "ai_claudeskills", "ai_openvibes"
      ].forEach(function (aid) {
        if (!pIds[aid]) {
          var foundAi = defs.find(function (d) { return d.id === aid; });
          if (foundAi) base.partnerLinks.push(foundAi);
        }
      });
    }
    bindScheduleTeacherRefs(base);
    syncCurrentStateIntoVault(base, { skipDl: true });
    return base;
  }

  function persist() {
    syncCurrentStateIntoVault(state);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      try {
        var compact = cloneDeep(state);
        compact.yearVault = {};
        compact.periodVault = {};
        var curAy = normalizeAcademicYear(state.school && state.school.academicYear);
        var curKey = makePeriodKey(curAy, state.school && state.school.semester);
        if (state.yearVault && state.yearVault[curAy]) compact.yearVault[curAy] = state.yearVault[curAy];
        if (state.periodVault && state.periodVault[curKey]) compact.periodVault[curKey] = state.periodVault[curKey];
        localStorage.setItem(STORE_KEY, JSON.stringify(compact));
      } catch (e2) {}
    }
    if (global.SEStorage && typeof global.SEStorage.savePeriodVaultBackup === "function") {
      try {
        global.SEStorage.savePeriodVaultBackup({
          yearVault: state.yearVault,
          periodVault: state.periodVault,
          periodOrder: state.periodOrder,
          activePeriod: state.activePeriod,
          viewPeriod: state.viewPeriod
        });
      } catch (e3) {}
    }
    try {
      localStorage.setItem(SCHOOL_KEY, JSON.stringify({
        schoolName: state.school.schoolName,
        npsn: state.school.npsn,
        address: state.school.address,
        teacherName: state.school.teacherName,
        teacherNip: state.school.teacherNip,
        teacherPhone: state.school.teacherPhone || "",
        teacherPhoneUpdatedAt: state.school.teacherPhoneUpdatedAt || "",
        principalName: state.school.principalName,
        principalNip: state.school.principalNip
      }));
    } catch (e) {}
  }

  function hydrateVaultFromIdb() {
    if (!global.SEStorage || typeof global.SEStorage.loadPeriodVaultBackup !== "function") {
      return Promise.resolve(false);
    }
    return global.SEStorage.loadPeriodVaultBackup().then(function (bak) {
      if (!bak || typeof bak !== "object") return false;
      var changed = false;
      if (bak.yearVault && typeof bak.yearVault === "object") {
        Object.keys(bak.yearVault).forEach(function (ay) {
          if (!state.yearVault[ay]) { state.yearVault[ay] = bak.yearVault[ay]; changed = true; }
        });
      }
      if (bak.periodVault && typeof bak.periodVault === "object") {
        Object.keys(bak.periodVault).forEach(function (pk) {
          if (!state.periodVault[pk]) { state.periodVault[pk] = bak.periodVault[pk]; changed = true; }
        });
      }
      if (changed) {
        state.periodOrder = sortPeriodKeys(Object.keys(state.periodVault));
        listeners.forEach(function (fn) { try { fn(state); } catch (e) {} });
      }
      return changed;
    }).catch(function () { return false; });
  }

  function emit() {
    persist();
    listeners.forEach(function (fn) {
      try { fn(state); } catch (e) {}
    });
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (x) { return x !== fn; });
    };
  }

  function getState() { return state; }

  function addAudit(actorRole, action, detail) {
    state.auditLogs.unshift({
      id: uid("aud"),
      at: new Date().toISOString(),
      role: actorRole || "USER",
      action: action,
      detail: detail
    });
    if (state.auditLogs.length > 120) state.auditLogs.length = 120;
  }

  function mutate(mutator, auditAction, auditDetail, actorRole) {
    mutator(state);
    if (auditAction) addAudit(actorRole || getActiveRole(), auditAction, auditDetail || "");
    emit();
  }

  function getActiveRole() {
    var p = safeParse(PORTAL_KEY, { activeRole: "GURU" });
    return p.activeRole || "GURU";
  }

  function getAuthorityPolicy() {
    var base = Object.assign({
      strictConfigured: false,
      requirePinForGuru: false,
      allowTuEditStudents: true,
      allowTeacherEditStudents: false,
      allowTeacherEditSchedule: false,
      allowTeacherEditWeights: false,
      allowTeacherEditAnnouncements: false,
      allowTeacherEditPerangkat: true,
      allowTeacherDeletePerangkat: true,
      guruDeleteDocMode: "own",
      lockOfficialDocs: true,
      kepsekApprovalRequired: true,
      recoveryPukHash: ""
    }, state.authorityPolicy || {});
    if (!state.authorityPolicy || !state.authorityPolicy.guruDeleteDocMode) {
      base.guruDeleteDocMode = base.allowTeacherDeletePerangkat === false ? "none" : "own";
    }
    return base;
  }

  function getGuruDeleteDocMode(polOverride) {
    var pol = polOverride || getAuthorityPolicy();
    var m = String(pol.guruDeleteDocMode || "").toLowerCase();
    if (m === "none" || m === "own" || m === "all") return m;
    return pol.allowTeacherDeletePerangkat === false ? "none" : "own";
  }

  function isAuthorityEnforced() {
    var pol = getAuthorityPolicy();
    if (pol.strictConfigured || pol.recoveryPukHash || pol.requirePinForGuru) return true;
    var p = safeParse(PORTAL_KEY, { activeRole: "GURU", pins: {} }) || {};
    if (p.pins && p.pins.ADMIN) return true;
    var syncCfg = safeParse("se26_pro_sync_cfg_v1", {}) || {};
    if (syncCfg.masterLocked || syncCfg.syncKey) return true;
    var cloudSess = safeParse("se26_pro_cloud_session_v1", null);
    if (cloudSess && cloudSess.token) return true;
    try {
      var gasUrl = (localStorage.getItem("se26_gas_url") || "").trim();
      if (/^https:\/\//i.test(gasUrl)) return true;
    } catch (e) {}
    var role = p.activeRole || "GURU";
    return role === "KEPALA_SEKOLAH" || role === "TAS" || role === "SISWA_ORTU";
  }

  function isWakaAkademikActive() {
    var role = String(getActiveRole() || "").toUpperCase();
    if (role === "WAKA_AKADEMIK" || role === "WAKA" || role === "WAKA_KURIKULUM") return true;
    try {
      var st = getState();
      var activeName = String((st && st.school && st.school.teacherName) || "").trim().toLowerCase();
      var activeNip = String((st && st.school && st.school.teacherNip) || "").replace(/\s+/g, "");
      if (st && Array.isArray(st.staff) && (activeName || activeNip)) {
        return st.staff.some(function (m) {
          if (!m) return false;
          var mName = String(m.name || "").trim().toLowerCase();
          var mNip = String(m.nip || "").replace(/\s+/g, "");
          var matched = (activeNip && mNip && mNip === activeNip) || (activeName && mName === activeName);
          return matched && /waka\s*(akademik|kurikulum)|wakil\s*kepala/i.test(String(m.role || "") + " " + String(m.jabatan || ""));
        });
      }
    } catch (e) {}
    return false;
  }

  function canRole(permKey, roleOverride) {
    var role = roleOverride || getActiveRole();
    var pol = getAuthorityPolicy();
    var rUp = String(role || "").toUpperCase();
    // Admin memiliki akses penuh ke seluruh data aplikasi (edit, hapus, impor, kelola perangkat & data inti)
    // Pengesahan Kepala Sekolah (approveDocuments) tetap menghormati kebijakan kepsekApprovalRequired
    if (rUp === "ADMIN" && permKey !== "approveDocuments") return true;
    if (permKey === "editPerangkat") {
      if (rUp === "KEPALA_SEKOLAH" || rUp === "KEPSEK" || rUp === "WAKA_AKADEMIK" || rUp === "WAKA" || rUp === "WAKA_KURIKULUM") return true;
      if (!roleOverride && isWakaAkademikActive()) return true;
      if (rUp === "GURU") return pol.allowTeacherEditPerangkat !== false;
      return false;
    }
    if (permKey === "deletePerangkat") {
      if (rUp === "KEPALA_SEKOLAH" || rUp === "KEPSEK" || rUp === "WAKA_AKADEMIK" || rUp === "WAKA" || rUp === "WAKA_KURIKULUM") return true;
      if (!roleOverride && isWakaAkademikActive()) return true;
      if (rUp === "GURU") return getGuruDeleteDocMode(pol) !== "none";
      return false;
    }
    if (permKey === "resetOrDeletePerangkat") {
      if (rUp === "KEPALA_SEKOLAH" || rUp === "KEPSEK" || rUp === "WAKA_AKADEMIK" || rUp === "WAKA" || rUp === "WAKA_KURIKULUM") return true;
      return !roleOverride && isWakaAkademikActive();
    }
    if (!isAuthorityEnforced() && role === "GURU") {
      return permKey !== "approveDocuments";
    }
    switch (permKey) {
      case "manageSchoolIdentity":
      case "manageAuthority":
      case "manageCloudSync":
      case "manageGtk":
      case "manageArchiveCloseYear":
      case "managePeriod":
        return role === "ADMIN";
      case "manageRecoveryPuk":
        return role === "ADMIN" || role === "KEPALA_SEKOLAH";
      case "editStudents":
        return role === "ADMIN" || (role === "TAS" && pol.allowTuEditStudents !== false) || (role === "GURU" && Boolean(pol.allowTeacherEditStudents));
      case "deleteStudents":
        return role === "ADMIN" || (role === "TAS" && pol.allowTuEditStudents !== false);
      case "editWakaSchedule":
        return role === "ADMIN" || (role === "GURU" && Boolean(pol.allowTeacherEditSchedule));
      case "editGradingPolicy":
        return role === "ADMIN" || (role === "GURU" && Boolean(pol.allowTeacherEditWeights));
      case "manageTuOps":
        return role === "ADMIN" || role === "TAS";
      case "approveDocuments":
        return role === "KEPALA_SEKOLAH" || (role === "ADMIN" && !pol.kepsekApprovalRequired);
      case "manageTeachingWork":
      case "manageRpp":
      case "manageAttendance":
      case "manageQuestionBank":
      case "manageHabitsWali":
      case "manageToolkit":
        return role === "ADMIN" || role === "GURU";
      case "manageAnnouncements":
        return role === "ADMIN" || role === "KEPALA_SEKOLAH" || role === "TAS" || (role === "GURU" && Boolean(pol.allowTeacherEditAnnouncements));
      default:
        return role === "ADMIN";
    }
  }

  function getAllowedWorkspaces(roleOverride) {
    var role = roleOverride || getActiveRole();
    if (!isAuthorityEnforced() && role === "GURU") {
      return ["rpp", "students", "attendance", "gradebook", "questionbank", "habits_wali", "waka", "tu_ops", "toolkit", "governance", "guide"];
    }
    switch (role) {
      case "ADMIN":
        return ["rpp", "students", "attendance", "gradebook", "questionbank", "habits_wali", "waka", "tu_ops", "toolkit", "governance", "guide"];
      case "KEPALA_SEKOLAH":
        return ["governance", "waka", "students", "attendance", "gradebook", "habits_wali", "rpp", "tu_ops", "guide"];
      case "TAS":
        return ["tu_ops", "students", "waka", "governance", "guide"];
      case "GURU":
        return ["rpp", "students", "attendance", "gradebook", "questionbank", "habits_wali", "waka", "toolkit", "governance", "guide"];
      case "SISWA_ORTU":
        return ["governance", "guide"];
      default:
        return ["guide", "governance"];
    }
  }

  function canAccessWorkspace(wsId, subTab, roleOverride) {
    var role = roleOverride || getActiveRole();
    var allowed = getAllowedWorkspaces(role);
    if (allowed.indexOf(wsId) < 0) return false;
    if (role === "SISWA_ORTU" && wsId === "governance" && subTab) {
      return subTab === "ortu" || subTab === "pengumuman" || subTab === "mitra";
    }
    if (role === "TAS" && wsId === "governance" && subTab) {
      return subTab === "exec" || subTab === "pengumuman" || subTab === "ortu" || subTab === "mitra";
    }
    if (role === "KEPALA_SEKOLAH" && wsId === "rpp" && subTab) {
      return subTab === "koleksi" || subTab === "bin" || subTab === "cpbank" || subTab === "sampul";
    }
    return true;
  }

  function sanitizePartnerUrl(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    if (/^(javascript|data|vbscript):/i.test(s)) return "";
    if (/^https?:\/\//i.test(s)) return s;
    if (/^(cek|ujian|cloud)\.html(?:[?#].*)?$/i.test(s)) return s;
    if (/^pip\/index\.html(?:[?#].*)?$/i.test(s)) return s;
    return "";
  }

  var PARTNER_STATS_KEY = "sim_partner_clicks_v1";
  function getPartnerStats() {
    var obj = safeParse(PARTNER_STATS_KEY, {});
    return (obj && typeof obj === "object") ? obj : {};
  }
  function recordPartnerClick(partnerId) {
    var k = String(partnerId || "").trim();
    if (!k) return 0;
    var stats = getPartnerStats();
    stats[k] = (Number(stats[k] || 0) || 0) + 1;
    try { localStorage.setItem(PARTNER_STATS_KEY, JSON.stringify(stats)); } catch (e) {}
    return stats[k];
  }
  function getPartnerClickCount(partnerId) {
    var stats = getPartnerStats();
    return Number(stats[String(partnerId || "").trim()] || 0) || 0;
  }

  function getDefaultPartnerLinks() {
    var STAFF_ONLY = ["ADMIN", "KEPALA_SEKOLAH", "GURU", "TAS"];
    var EDU_ROLES = ["ADMIN", "KEPALA_SEKOLAH", "GURU"];
    var ADMIN_TAS = ["ADMIN", "KEPALA_SEKOLAH", "TAS"];
    return [
      { id: "kemendikdasmen", label: "Kemendikdasmen", category: "Resmi", desc: "Portal resmi Kementerian Pendidikan Dasar dan Menengah RI.", mode: "external", url: "https://kemendikdasmen.go.id/", ws: "", sub: "", color: "#0ea5e9", roles: ["ALL"], enabled: true },
      { id: "sipintar_pip", label: "SIPINTAR PIP", category: "Bantuan Siswa", desc: "Cek status penerima Program Indonesia Pintar (PIP) menggunakan NISN & NIK.", mode: "external", url: "https://pip.kemendikdasmen.go.id/", ws: "", sub: "", color: "#f97316", roles: ["ALL"], enabled: true },
      { id: "laporan_pip", label: "Laporan PIP & Berkas", category: "Bantuan Siswa", desc: "Modul terpadu SIM-PIP (ex-28. LAPORAN PIP): Pembukuan dana, foto pencairan, nota, KTP/KK/Akta & SK Aktivasi SimPel.", mode: "external", url: "pip/index.html", ws: "", sub: "", color: "#ea580c", roles: ["ALL"], enabled: true },
      { id: "rumah_pendidikan", label: "Rumah Pendidikan", category: "Ekosistem", desc: "Ruang Murid, Ruang GTK, Ruang Sekolah & Orang Tua terpadu Kemendikdasmen.", mode: "external", url: "https://rumah.pendidikan.go.id/", ws: "", sub: "", color: "#10b981", roles: ["ALL"], enabled: true },
      { id: "cek_nisn", label: "Cek NISN Resmi", category: "Layanan Siswa", desc: "Pencarian & verifikasi Nomor Induk Siswa Nasional (NISN) resmi Kemendikdasmen.", mode: "external", url: "https://nisn.data.kemendikdasmen.go.id/", ws: "", sub: "", color: "#06b6d4", roles: ["ALL"], enabled: true },
      { id: "sibi_buku", label: "Buku Digital SIBI", category: "Belajar", desc: "Perpustakaan buku teks pelajaran resmi gratis untuk siswa, guru & orang tua.", mode: "external", url: "https://buku.kemendikdasmen.go.id/", ws: "", sub: "", color: "#eab308", roles: ["ALL"], enabled: true },
      { id: "ipusnas", label: "iPusnas (Perpusnas)", category: "Literasi", desc: "Perpustakaan digital gratis Perpustakaan Nasional RI untuk menunjang literasi siswa.", mode: "external", url: "https://ipusnas.id/", ws: "", sub: "", color: "#16a34a", roles: ["ALL"], enabled: true },
      { id: "belajar_id", label: "Akun belajar.id", category: "Belajar", desc: "Portal akun pembelajaran resmi Kemendikdasmen untuk akses materi & kolaborasi.", mode: "external", url: "https://belajar.id/", ws: "", sub: "", color: "#2563eb", roles: ["ALL"], enabled: true },
      { id: "kurikulum", label: "Kurikulum Merdeka", category: "Kurikulum", desc: "Panduan resmi CP, ATP, Pembelajaran Mendalam & Kurikulum Nasional.", mode: "external", url: "https://kurikulum.kemendikdasmen.go.id/", ws: "", sub: "", color: "#14b8a6", roles: ["ALL"], enabled: true },
      { id: "ult_kemendikdasmen", label: "ULT Pengaduan", category: "Layanan Publik", desc: "Unit Layanan Terpadu & pengaduan resmi Kemendikdasmen (Hotline 177).", mode: "external", url: "https://ult.kemendikdasmen.go.id/", ws: "", sub: "", color: "#ec4899", roles: ["ALL"], enabled: true },
      { id: "sekolah", label: "Multi-Sekolah", category: "Sekolah", desc: "Situs resmi sekolah aktif (atur tautan di menu Atur Sekolah).", mode: "school", url: "", ws: "", sub: "", color: "#f59e0b", roles: ["ALL"], enabled: true },
      { id: "cek_qr", label: "Verifikasi Rapor QR", category: "Verifikasi", desc: "Validasi keaslian rapor, surat keterangan & SK sekolah via kode QR.", mode: "external", url: "cek.html", ws: "", sub: "", color: "#22c55e", roles: ["ALL"], enabled: true },
      { id: "dl_studio", label: "Deep Learning Studio", category: "Guru", desc: "Pustaka 57+ modul ajar Pembelajaran Mendalam lintas mapel (VII–IX).", mode: "internal", url: "", ws: "rpp", sub: "bin", color: "#8b5cf6", roles: EDU_ROLES, enabled: true },
      { id: "dapodik", label: "Dapodik Terpadu", category: "Pendataan", desc: "Portal resmi Data Pokok Pendidikan satuan pendidikan.", mode: "external", url: "https://dapo.kemendikdasmen.go.id/", ws: "", sub: "", color: "#d97706", roles: STAFF_ONLY, enabled: true },
      { id: "info_gtk", label: "Info GTK", category: "GTK", desc: "Cek validitas data kepegawaian & tunjangan profesi guru (TPG).", mode: "external", url: "https://info.gtk.kemendikdasmen.go.id/", ws: "", sub: "", color: "#0284c7", roles: EDU_ROLES, enabled: true },
      { id: "rapor_pendidikan", label: "Rapor Pendidikan", category: "Mutu Sekolah", desc: "Evaluasi mutu satuan pendidikan & perencanaan berbasis data.", mode: "external", url: "https://raporpendidikan.kemendikdasmen.go.id/", ws: "", sub: "", color: "#6366f1", roles: STAFF_ONLY, enabled: true },
      { id: "asn_digital", label: "ASN Digital (BKN)", category: "Kepegawaian", desc: "Portal layanan kepegawaian ASN & MyASN Badan Kepegawaian Negara.", mode: "external", url: "https://asndigital.bkn.go.id/", ws: "", sub: "", color: "#0f766e", roles: STAFF_ONLY, enabled: true },
      { id: "cloud_gas", label: "Google Workspace / GAS", category: "Cloud", desc: "Sinkronisasi data lintas perangkat & generator Gemini AI sekolah.", mode: "internal", url: "", ws: "governance", sub: "cloud", color: "#10b981", roles: STAFF_ONLY, enabled: true },
      { id: "pdf_kop", label: "PDF Kop Resmi A4", category: "Tata Naskah", desc: "Generator persuratan dinas resmi nasional & PDF berkop sekolah.", mode: "internal", url: "", ws: "tu_ops", sub: "surat", color: "#3b82f6", roles: ADMIN_TAS, enabled: true },
      {
        id: "ai_arena", label: "Arena.ai (LMArena)", category: "AI Gratis 2026",
        desc: "Uji & bandingkan jawaban berbagai model AI terbaik dunia (chat, koding, gambar, video) gratis lewat blind-test & leaderboard.",
        features: [
          "Blind Battle: ketik 1 prompt, 2 AI anonim menjawab berdampingan, lalu pilih yang terbaik.",
          "Leaderboard Elo: cek peringkat AI terkuat untuk Chat, Coding, WebDev, Vision, Gambar & Video.",
          "Direct Chat: pilih langsung model AI favorit untuk eksperimen tanpa biaya langganan.",
          "Cocok di sekolah: bandingkan mutu draf modul ajar, kuis, & penjelasan materi."
        ],
        mode: "external", url: "https://arena.ai/", ws: "", sub: "", color: "#6366f1", roles: ["ALL"], enabled: true
      },
      {
        id: "ai_notebooklm", label: "NotebookLM (Google)", category: "AI Gratis 2026",
        desc: "Asisten riset AI berbasis sumber sendiri (PDF, DOCX, Google Docs, YouTube, web) dengan ringkasan, FAQ & Audio Overview.",
        features: [
          "Berbasis sumber (anti-halusinasi): jawaban selalu disertai sitasi ke dokumen yang diunggah.",
          "Audio Overview: ubah modul/materi PDF panjang menjadi podcast diskusi suara otomatis.",
          "Panduan belajar instan: buat ringkasan, glosarium, FAQ, mind map & latihan soal.",
          "Cocok di sekolah: olah buku teks, CP/ATP, SK dinas & bahan presentasi rapat guru."
        ],
        mode: "external", url: "https://notebooklm.google.com/", ws: "", sub: "", color: "#0ea5e9", roles: ["ALL"], enabled: true
      },
      {
        id: "ai_ollama", label: "Ollama (AI Lokal)", category: "AI Gratis 2026",
        desc: "Jalankan model AI open-source langsung di laptop/PC secara offline & gratis tanpa mengirim data ke cloud.",
        features: [
          "100% lokal & privat: data siswa maupun administrasi sekolah tetap di perangkat sendiri.",
          "Dukung banyak model gratis: Llama, Gemma, Qwen, DeepSeek, Mistral & model coding.",
          "Mudah dipakai: instal di Windows/Mac/Linux lalu jalankan lewat perintah \"ollama run <model>\".",
          "API lokal kompatibel: bisa dihubungkan ke editor kode, Open WebUI & skrip otomasi."
        ],
        mode: "external", url: "https://ollama.com/", ws: "", sub: "", color: "#64748b", roles: ["ALL"], enabled: true
      },
      {
        id: "ai_imagefree", label: "ImageFree.net", category: "AI Gratis 2026",
        desc: "Generator gambar AI teks-ke-gambar gratis tanpa login, tanpa daftar akun & tanpa batas kredit rumit.",
        features: [
          "Tanpa akun / tanpa login: langsung ketik prompt, buat gambar & unduh hasilnya.",
          "Pilihan rasio aspek: sesuaikan ukuran untuk sampul modul, slide, poster & media sosial.",
          "Cocok di sekolah: bikin ilustrasi bahan ajar, LKPD & spanduk kegiatan dengan cepat.",
          "Tips prompt: tulis gaya (kartun/3D/foto), objek utama, pencahayaan & warna latar."
        ],
        mode: "external", url: "https://imagefree.net/", ws: "", sub: "", color: "#ec4899", roles: ["ALL"], enabled: true
      },
      {
        id: "ai_jellykit", label: "JellyKit (Toolkit Lokal)", category: "AI Gratis 2026",
        desc: "Ratusan utilitas gratis berbasis browser (PDF, gambar, teks, data & kode) yang diproses lokal tanpa unggah file.",
        features: [
          "Zero Upload (privasi tinggi): file tidak dikirim ke server, semua diproses di browser.",
          "Utilitas serbaguna: gabung/pisah/kompres PDF, edit/resize gambar, format teks & JSON/CSV.",
          "Gratis tanpa daftar: langsung pakai di HP maupun laptop tanpa instal aplikasi tambahan.",
          "Cocok di sekolah: rapikan scan berkas PIP, kompres foto KTP/KK & olah dokumen TU."
        ],
        mode: "external", url: "https://jellykit.site/", ws: "", sub: "", color: "#14b8a6", roles: ["ALL"], enabled: true
      },
      {
        id: "ai_framepack", label: "FramePack (Video AI)", category: "AI Gratis 2026",
        desc: "Framework open-source dari lllyasviel untuk membuat video AI panjang (image-to-video) di GPU hemat mulai 6 GB VRAM.",
        features: [
          "Hemat VRAM (mulai 6 GB): dirancang berjalan di GPU laptop gaming/PC kelas menengah.",
          "Frame Context Packing: mencegah penurunan kualitas pada video panjang (puluhan detik–menit).",
          "Antarmuka Gradio lokal: unggah gambar awal lalu atur prompt gerak & pratinjau hasil.",
          "Catatan teknis: repo kode terbuka di GitHub (membutuhkan Python & GPU NVIDIA lokal)."
        ],
        mode: "external", url: "https://github.com/lllyasviel/FramePack", ws: "", sub: "", color: "#8b5cf6", roles: ["ALL"], enabled: true
      },
      {
        id: "ai_chotutts", label: "Chotu-TTS (Suara AI)", category: "AI Gratis 2026",
        desc: "Model Text-to-Speech (TTS) super ringan (~1–2 MB ONNX) latensi rendah dengan dukungan multi-suara & voice cloning (Inggris).",
        features: [
          "Ukuran super mini (~1–2 MB INT8 ONNX): ideal untuk browser, aplikasi web & perangkat ringan.",
          "Streaming cepat: inferensi audio sangat cepat bahkan pada 1 thread CPU.",
          "Multi-suara & zero-shot cloning: pilih suara bawaan atau kloning dari file embedding kecil.",
          "Lisensi terbuka (Apache 2.0): mudah disematkan ke media belajar & asisten suara."
        ],
        mode: "external", url: "https://huggingface.co/KingNish/Chotu-TTS", ws: "", sub: "", color: "#f59e0b", roles: ["ALL"], enabled: true
      },
      {
        id: "ai_autoclip", label: "AutoClip (Klip Video)", category: "AI Gratis 2026",
        desc: "Alat open-source pemotong video panjang otomatis menjadi klip vertikal (Shorts/Reels/TikTok) lengkap highlight & subtitle AI.",
        features: [
          "Alternatif gratis OpusClip: ubah podcast, webinar & video materi panjang jadi klip pendek.",
          "Deteksi highlight otomatis: AI menyaring momen menarik, membuat transkrip, caption & sampul.",
          "Format siap unggah: rasio vertikal untuk YouTube Shorts, Instagram Reels & TikTok.",
          "Mendukung Desktop, CLI & MCP server untuk integrasi ke agen AI."
        ],
        mode: "external", url: "https://github.com/zhouxiaoka/autoclip", ws: "", sub: "", color: "#ef4444", roles: ["ALL"], enabled: true
      },
      {
        id: "ai_claudeskills", label: "ClaudeSkills.info", category: "AI Gratis 2026",
        desc: "Direktori & hub ribuan skill agen AI (SKILL.md), template prompt & alur kerja siap pakai untuk Claude Code, Cursor & agen AI.",
        features: [
          "Katalog terkurasi: saring skill per kategori (koding, dokumen, produktivitas, desain, SEO, otomasi).",
          "Format SKILL.md siap pakai: salin instruksi terstruktur untuk meningkatkan kemampuan agen AI.",
          "Ringkasan bahasa mudah: cek fungsi & contoh sebelum mengunduh dari GitHub.",
          "Cocok untuk pengembang & guru inovatif: percepat pembuatan aplikasi, laporan & template."
        ],
        mode: "external", url: "https://claudeskills.info/", ws: "", sub: "", color: "#d97706", roles: ["ALL"], enabled: true
      },
      {
        id: "ai_openvibes", label: "OpenVibes.si", category: "AI Gratis 2026",
        desc: "Direktori kurasi alat AI gratis, model open-weight, kredit cloud harian, VPS/hosting gratis & materi belajar keamanan siber.",
        features: [
          "Daftar terverifikasi: koleksi alat AI gratis (LLM, gambar, video, kode) yang rutin diperbarui.",
          "Kredit cloud & hosting gratis: info kuota API harian serta layanan cloud/VPS gratis.",
          "Sumber belajar gratis: rangkuman kursus daring termasuk dasar keamanan siber.",
          "Hemat waktu: satu pintu menemukan alternatif AI gratis terbaru tahun 2026."
        ],
        mode: "external", url: "https://openvibes.si/", ws: "", sub: "", color: "#22c55e", roles: ["ALL"], enabled: true
      }
    ];
  }

  function getVisiblePartnerLinks(roleOverride, includeDisabled) {
    var role = String(roleOverride || getActiveRole() || "GURU").toUpperCase();
    var src = (Array.isArray(state.partnerLinks) && state.partnerLinks.length) ? state.partnerLinks : getDefaultPartnerLinks();
    var scName = (state.school && state.school.schoolName) || "Multi-Sekolah";
    var scWeb = sanitizePartnerUrl((state.school && state.school.websiteUrl) || "");
    var stats = getPartnerStats();
    return src.filter(function (p) {
      if (!p || !p.label) return false;
      if (!includeDisabled && p.enabled === false) return false;
      var roles = Array.isArray(p.roles) && p.roles.length ? p.roles : ["ALL"];
      if (role === "ADMIN" || role === "KEPALA_SEKOLAH") return true;
      return roles.indexOf("ALL") >= 0 || roles.indexOf(role) >= 0;
    }).map(function (p) {
      var isSchool = p.id === "sekolah" || p.mode === "school";
      var cleanUrl = isSchool ? scWeb : sanitizePartnerUrl(p.url);
      if (p.id === "laporan_pip" && role === "SISWA_ORTU" && cleanUrl === "pip/index.html") {
        cleanUrl = "pip/index.html?mode=lapor";
      }
      return Object.assign({}, p, {
        label: isSchool ? scName : p.label,
        resolvedUrl: cleanUrl,
        clicks: Number(stats[p.id] || 0) || 0,
        isExternal: p.mode === "external" || (isSchool && Boolean(cleanUrl)),
        isInternal: p.mode === "internal"
      });
    });
  }

  function resetPartnerLinks() {
    mutate(function (s) {
      s.partnerLinks = getDefaultPartnerLinks();
    }, "Reset Daftar Mitra Pendidikan", "Default Resmi Kemendikdasmen");
    return state.partnerLinks;
  }

  function normalizeDobStr(raw) {
    var s = String(raw || "").trim().replace(/\//g, "-");
    var mYmd = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (mYmd) return mYmd[3].padStart(2, "0") + "-" + mYmd[2].padStart(2, "0") + "-" + mYmd[1];
    var mDmy = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
    if (mDmy) return mDmy[1].padStart(2, "0") + "-" + mDmy[2].padStart(2, "0") + "-" + mDmy[3];
    return s;
  }

  function normalizeWaNumber(raw) {
    var d = String(raw || "").trim().replace(/[^0-9+]/g, "").replace(/^\+/, "");
    if (!d) return "";
    if (d.indexOf("0062") === 0) d = d.slice(2);
    if (d.indexOf("620") === 0) d = "62" + d.slice(3);
    else if (d.indexOf("08") === 0) d = "62" + d.slice(1);
    else if (d.indexOf("8") === 0 && d.length >= 9) d = "62" + d;
    if (/^628\d+$/.test(d)) return "+" + d;
    return d;
  }

  function isValidWaNumber(raw) {
    var n = normalizeWaNumber(raw);
    if (!/^\+628\d{8,13}$/.test(n)) return false;
    if (/^\+628(\d)\1{6,}$/.test(n)) return false;
    return true;
  }

  function formatWaMeDigits(raw) {
    var n = normalizeWaNumber(raw);
    if (!n) return "";
    return n.replace(/^\+/, "");
  }

  var NOTIF_SEEN_KEY = "sim_notif_seen_ids_v1";
  var NOTIF_MUTE_KEY = "sim_notif_muted_v1";

  function isNotifMuted() {
    try { return localStorage.getItem(NOTIF_MUTE_KEY) === "1"; } catch (e) { return false; }
  }

  function setNotifMuted(muted) {
    try { localStorage.setItem(NOTIF_MUTE_KEY, muted ? "1" : "0"); } catch (e) {}
    return Boolean(muted);
  }

  function buildWaBroadcastList(target) {
    var tgt = String(target || "ALL_GTK").trim();
    var seen = {};
    var numbers = [];
    var addNum = function (raw) {
      var n = normalizeWaNumber(raw || "");
      if (isValidWaNumber(n) && !seen[n]) { seen[n] = 1; numbers.push(n); }
    };
    if (tgt === "ALL_GTK") {
      (state.staff || []).forEach(function (g) { addNum(g && g.phone); });
    } else if (tgt === "ALL_STU") {
      (state.students || []).forEach(function (s) { addNum(s && s.parentPhone); });
    } else {
      var normT = typeof normalizeClassKey === "function" ? normalizeClassKey(tgt) : tgt;
      (state.students || []).forEach(function (s) {
        var c = typeof normalizeClassKey === "function" ? normalizeClassKey(s && s.className) : String((s && s.className) || "");
        if (c.toLowerCase() === normT.toLowerCase()) addNum(s && s.parentPhone);
      });
    }
    return { target: tgt, count: numbers.length, numbers: numbers, text: numbers.join("\n") };
  }

  function getSeenNotificationIds() {
    var arr = safeParse(NOTIF_SEEN_KEY, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveSeenNotificationIds(ids) {
    try {
      var uniq = [];
      var seen = {};
      (ids || []).forEach(function (x) {
        var k = String(x || "");
        if (k && !seen[k]) { seen[k] = 1; uniq.push(k); }
      });
      localStorage.setItem(NOTIF_SEEN_KEY, JSON.stringify(uniq.slice(-200)));
    } catch (e) {}
  }

  function getActiveNotifications(opts) {
    opts = opts || {};
    var today = todayIso();
    var todayMs = Date.parse(today + "T00:00:00Z");
    var horizonMs = todayMs + (Number(opts.daysAhead || 7) * 86400000);
    var activeRole = String(opts.role || getActiveRole() || "GURU").toUpperCase();
    var isSuper = activeRole === "ADMIN" || activeRole === "KEPALA_SEKOLAH";
    var seenArr = getSeenNotificationIds();
    var seenMap = {};
    seenArr.forEach(function (id) { seenMap[id] = true; });
    var items = [];

    (state.announcements || []).forEach(function (a) {
      if (!a || !a.title) return;
      var exp = String(a.expiresAt || "").trim().slice(0, 10);
      if (exp && /^\d{4}-\d{2}-\d{2}$/.test(exp) && exp < today) return;
      var aud = String(a.audience || "Semua").trim().toUpperCase();
      if (!isSuper && aud !== "SEMUA" && aud !== "ALL" && aud !== activeRole) return;
      var prio = String(a.priority || "Info").trim().toUpperCase();
      var urgency = prio === "DARURAT" ? "urgent" : (prio === "PENTING" ? "important" : (a.pinned ? "high" : "info"));
      var kindLbl = prio === "DARURAT" ? "DARURAT" : (prio === "PENTING" ? "PENTING" : "PENGUMUMAN");
      var id = "ann:" + (a.id || a.title);
      items.push({
        id: id,
        kind: kindLbl,
        priority: prio,
        audience: a.audience || "Semua",
        expiresAt: exp,
        date: String(a.date || today).slice(0, 10),
        title: String(a.title || "").trim(),
        body: String(a.body || "").trim(),
        urgency: urgency,
        isRead: Boolean(seenMap[id]),
        target: "ann"
      });
    });

    var agendas = (Array.isArray(state.agendas) && state.agendas.length) ? state.agendas : safeParse(AGENDA_KEY, []);
    var pastLookbackMs = todayMs - (30 * 86400000);
    var calHorizonMs = todayMs + (Math.max(Number(opts.daysAhead || 7), 30) * 86400000);
    (Array.isArray(agendas) ? agendas : []).forEach(function (ag) {
      if (!ag || !ag.title || !ag.date) return;
      var dStr = String(ag.date).slice(0, 10);
      var dMs = Date.parse(dStr + "T00:00:00Z");
      if (isNaN(dMs)) return;
      var agTypeLow = String(ag.type || "").toLowerCase();
      var isCalAnn = agTypeLow.indexOf("pengumuman") >= 0;
      if (isCalAnn) {
        if (dMs < pastLookbackMs || dMs > calHorizonMs) return;
      } else {
        if (dMs < todayMs || dMs > calHorizonMs) return;
      }
      var daysDiff = Math.round((dMs - todayMs) / 86400000);
      var daysUntil = Math.max(0, daysDiff);
      var kindTxt = isCalAnn
        ? (daysDiff === 0 ? "PENGUMUMAN HARI INI" : "PENGUMUMAN")
        : (daysUntil === 0 ? "HARI INI" : (daysUntil === 1 ? "BESOK" : ("H-" + daysUntil)));
      var urgTxt = daysDiff === 0 ? "today" : (daysDiff === 1 ? "soon" : (isCalAnn ? "important" : "upcoming"));
      var id = "evt:" + (ag.id || (dStr + ":" + ag.title));
      items.push({
        id: id,
        kind: kindTxt,
        daysUntil: daysUntil,
        date: dStr,
        title: String(ag.title || "").trim(),
        body: String(ag.note || ag.type || "").trim(),
        urgency: urgTxt,
        isRead: Boolean(seenMap[id]),
        target: "agenda"
      });
    });

    // Cross-app bridge: merge public PIP notifications published by pip/index.html
    var pipBridge = safeParse("sim_pip_public_notifs_v1", null);
    if (pipBridge && Array.isArray(pipBridge.items)) {
      pipBridge.items.forEach(function (pi) {
        if (!pi || !pi.title || !pi.date) return;
        var pDate = String(pi.date).slice(0, 10);
        var pMs = Date.parse(pDate + "T00:00:00Z");
        if (isNaN(pMs)) return;
        if (pMs < todayMs || pMs > horizonMs) return;
        var daysUntilPip = Math.max(0, Math.round((pMs - todayMs) / 86400000));
        var pipId = "pip:" + (pi.id || (pDate + ":" + pi.title));
        var pipKind = daysUntilPip === 0 ? "PIP HARI INI" : (daysUntilPip === 1 ? "PIP BESOK" : ("PIP H-" + daysUntilPip));
        var pipUrg = daysUntilPip === 0 ? "today" : (pi.urgency === "important" ? "important" : (daysUntilPip === 1 ? "soon" : "upcoming"));
        items.push({
          id: pipId,
          kind: pipKind,
          daysUntil: daysUntilPip,
          date: pDate,
          title: String(pi.title || "").trim(),
          body: String(pi.body || "").trim(),
          urgency: pipUrg,
          isRead: Boolean(seenMap[pipId]),
          target: "pip"
        });
      });
    }

    items.sort(function (a, b) {
      var rank = { urgent: 0, today: 1, important: 2, soon: 3, high: 4, upcoming: 5, info: 6 };
      var ra = rank[a.urgency] != null ? rank[a.urgency] : 9;
      var rb = rank[b.urgency] != null ? rank[b.urgency] : 9;
      if (ra !== rb) return ra - rb;
      return String(b.date || "").localeCompare(String(a.date || ""));
    });

    var unread = items.filter(function (x) { return !x.isRead; });
    return {
      items: items,
      unread: unread,
      unreadCount: unread.length,
      urgentCount: items.filter(function (x) { return x.urgency === "urgent"; }).length,
      todayCount: items.filter(function (x) { return x.urgency === "today"; }).length,
      annCount: items.filter(function (x) { return x.target === "ann"; }).length
    };
  }

  function markNotificationRead(id) {
    if (!id) return;
    var cur = getSeenNotificationIds();
    if (cur.indexOf(id) < 0) {
      cur.push(id);
      saveSeenNotificationIds(cur);
    }
  }

  function markAllNotificationsRead() {
    var cur = getSeenNotificationIds();
    var res = getActiveNotifications({ daysAhead: 30 });
    res.items.forEach(function (it) { if (cur.indexOf(it.id) < 0) cur.push(it.id); });
    saveSeenNotificationIds(cur);
    return 0;
  }

  function getWaFreshnessInfo(rawPhone, updatedAtIso) {
    var norm = normalizeWaNumber(rawPhone || "");
    var valid = isValidWaNumber(norm);
    var waMeDigits = valid ? formatWaMeDigits(norm) : "";
    var stamp = String(updatedAtIso || "").trim();
    if (!valid) {
      return {
        status: "missing",
        isValid: false,
        isStale: false,
        daysOld: null,
        normalized: norm,
        waMeDigits: "",
        updatedAt: stamp,
        label: "Belum ada No. WA aktif",
        shortLabel: "Belum WA"
      };
    }
    var daysOld = null;
    if (/^\d{4}-\d{2}-\d{2}/.test(stamp)) {
      var thenMs = Date.parse(stamp.slice(0, 10) + "T00:00:00Z");
      var nowMs = Date.parse(todayIso() + "T00:00:00Z");
      if (!isNaN(thenMs) && !isNaN(nowMs)) {
        daysOld = Math.max(0, Math.floor((nowMs - thenMs) / 86400000));
      }
    }
    var stale = daysOld === null || daysOld > 180;
    if (stale) {
      return {
        status: "stale",
        isValid: true,
        isStale: true,
        daysOld: daysOld,
        normalized: norm,
        waMeDigits: waMeDigits,
        updatedAt: stamp,
        label: daysOld === null
          ? "Perlu Konfirmasi Ulang (tanggal update belum tercatat)"
          : ("Perlu Konfirmasi Ulang (" + daysOld + " hari • > 6 bln)"),
        shortLabel: "Konfirmasi >6 bln"
      };
    }
    return {
      status: "fresh",
      isValid: true,
      isStale: false,
      daysOld: daysOld,
      normalized: norm,
      waMeDigits: waMeDigits,
      updatedAt: stamp,
      label: daysOld === 0 ? "WA Aktif • Diperbarui hari ini" : ("WA Aktif • Update " + stamp),
      shortLabel: "WA Aktif"
    };
  }

  function verifyStudentCredentials(nisOrNisn, dob) {
    var q = String(nisOrNisn || "").trim();
    var dobNorm = normalizeDobStr(dob);
    if (!q || !dobNorm) return { ok: false, error: "Masukkan NIS/NISN dan Tanggal Lahir." };
    var stu = state.students.find(function (x) {
      return String(x.nis || "").trim() === q || String(x.nisn || "").trim() === q;
    });
    if (!stu) return { ok: false, error: "NIS / NISN tidak terdaftar dalam Buku Induk sekolah." };
    if (stu.birthDate && normalizeDobStr(stu.birthDate) !== dobNorm) {
      return { ok: false, error: "Tanggal lahir tidak sesuai dengan data Buku Induk." };
    }
    var hasFace = Boolean(stu.faceEnrolled || stu.faceTemplateHash || stu.faceTemplateJson);
    var existingSess = safeParse(STUDENT_PORTAL_KEY, null);
    var alreadyWaVerified = Boolean(existingSess && existingSess.studentId === stu.id && existingSess.waVerified && isValidWaNumber(stu.parentPhone));
    var sess = {
      studentId: stu.id,
      nis: stu.nis || q,
      nisn: stu.nisn || "",
      name: stu.name,
      className: stu.className || "",
      parentPhone: normalizeWaNumber(stu.parentPhone || ""),
      parentPhoneUpdatedAt: stu.parentPhoneUpdatedAt || "",
      faceEnrolled: hasFace,
      faceEnrolledAt: stu.faceEnrolledAt || "",
      waVerified: alreadyWaVerified,
      verifiedAt: new Date().toISOString()
    };
    try { localStorage.setItem(STUDENT_PORTAL_KEY, JSON.stringify(sess)); } catch (e) {}
    return { ok: true, student: sess };
  }

  function isStudentAccessComplete(stuOrId) {
    var sid = typeof stuOrId === "string" ? stuOrId : (stuOrId && (stuOrId.studentId || stuOrId.id || ""));
    var stu = sid ? state.students.find(function (x) { return x.id === sid; }) : null;
    if (!stu) return false;
    var sess = safeParse(STUDENT_PORTAL_KEY, null);
    return Boolean(isValidWaNumber(stu.parentPhone) && sess && sess.studentId === stu.id && sess.waVerified);
  }

  function completeStudentPortalAccess(studentId, opts) {
    opts = opts || {};
    var stu = state.students.find(function (x) { return x.id === studentId; });
    if (!stu) return { ok: false, error: "Data siswa tidak ditemukan di Buku Induk." };
    var waNorm = normalizeWaNumber(opts.waNumber || stu.parentPhone || "");
    if (!isValidWaNumber(waNorm)) {
      return { ok: false, error: "Masukkan No. WhatsApp aktif (10–15 digit, diawali 08 atau 62) agar selalu terhubung dengan wali kelas." };
    }
    var method = opts.accessMethod === "face" ? "face" : "alt";
    var hasStoredFace = Boolean(stu.faceEnrolled || stu.faceTemplateHash || stu.faceTemplateJson);
    var nextFaceEnrolled = Boolean(hasStoredFace || opts.faceCaptured || opts.faceTemplateHash);
    if (method === "face" && !nextFaceEnrolled) {
      return { ok: false, error: "Wajah belum direkam. Rekam wajah terlebih dahulu atau pilih jalur Akses Alternatif (Tanpa Verifikasi Wajah)." };
    }
    var stamp = todayIso();
    var nextFaceDate = (opts.faceCaptured || opts.faceTemplateHash) ? stamp : (stu.faceEnrolledAt || (hasStoredFace ? stamp : ""));
    var nextFaceHash = String(opts.faceTemplateHash || stu.faceTemplateHash || "");
    var nextFaceDesc = Array.isArray(opts.faceDescriptor) && opts.faceDescriptor.length
      ? opts.faceDescriptor.slice()
      : (Array.isArray(stu.faceDescriptor) ? stu.faceDescriptor.slice() : null);
    var nextFaceDescs = Array.isArray(opts.faceDescriptors) && opts.faceDescriptors.length
      ? opts.faceDescriptors.slice(0, 2)
      : (nextFaceDesc ? [nextFaceDesc] : (Array.isArray(stu.faceDescriptors) ? stu.faceDescriptors.slice(0, 2) : []));
    var nextFaceThumb = typeof opts.faceThumb === "string" && opts.faceThumb.indexOf("data:image/") === 0
      ? opts.faceThumb
      : (stu.faceThumb || "");
    var nextFaceEngine = String(opts.faceEngine || stu.faceEngine || (nextFaceDesc ? "local96d" : ""));
    mutate(function (s) {
      s.students = (s.students || []).map(function (x) {
        if (x.id !== stu.id) return x;
        return Object.assign({}, x, {
          parentPhone: waNorm,
          parentPhoneUpdatedAt: stamp,
          faceEnrolled: nextFaceEnrolled,
          faceEnrolledAt: nextFaceDate,
          faceTemplateHash: nextFaceHash,
          faceDescriptor: nextFaceDesc,
          faceDescriptors: nextFaceDescs,
          faceThumb: nextFaceThumb,
          faceEngine: nextFaceEngine
        });
      });
    }, "Verifikasi Akses & WA Ortu", stu.name + " (" + waNorm + ")");
    var sess = {
      studentId: stu.id,
      nis: stu.nis || "",
      nisn: stu.nisn || "",
      name: stu.name,
      className: stu.className || "",
      parentPhone: waNorm,
      parentPhoneUpdatedAt: stamp,
      faceEnrolled: nextFaceEnrolled,
      faceEnrolledAt: nextFaceDate,
      accessMethod: method,
      waVerified: true,
      verifiedAt: new Date().toISOString()
    };
    try { localStorage.setItem(STUDENT_PORTAL_KEY, JSON.stringify(sess)); } catch (e) {}
    if (global.UnifiedBridge && typeof global.UnifiedBridge.pushContactUpdate === "function") {
      try {
        global.UnifiedBridge.pushContactUpdate({
          type: "student",
          studentId: stu.id,
          nis: stu.nis || "",
          nisn: stu.nisn || "",
          birthDate: stu.birthDate || "",
          parentPhone: waNorm,
          parentPhoneUpdatedAt: stamp,
          faceEnrolled: nextFaceEnrolled,
          faceEnrolledAt: nextFaceDate,
          faceTemplateHash: nextFaceHash
        });
      } catch (e2) {}
    }
    return { ok: true, student: sess };
  }

  function getActiveTeacherRecord() {
    var ub = global.UnifiedBridge;
    var myCfg = (ub && typeof ub.getMyTeacherIdentity === "function") ? ub.getMyTeacherIdentity() : null;
    var tName = String((myCfg && myCfg.name) || (state.school && state.school.teacherName) || "").trim();
    var tId = (myCfg && myCfg.staffId) || "";
    var tNip = (myCfg && myCfg.nip) || (state.school && state.school.teacherNip) || "";
    var staffMatch = matchTeacherToStaff(tName, tId, tNip, state.staff);
    var tPhone = normalizeWaNumber((staffMatch && staffMatch.phone) || (myCfg && myCfg.phone) || (state.school && state.school.teacherPhone) || "");
    var tPhoneUpdatedAt = (staffMatch && staffMatch.phoneUpdatedAt) || (myCfg && myCfg.phoneUpdatedAt) || (state.school && state.school.teacherPhoneUpdatedAt) || "";
    return {
      staffId: (staffMatch && staffMatch.id) || tId || "",
      name: (staffMatch && staffMatch.name) || tName || "",
      nip: (staffMatch && staffMatch.nip) || tNip || "",
      phone: tPhone,
      phoneUpdatedAt: tPhoneUpdatedAt,
      staffMatch: staffMatch || null
    };
  }

  function isTeacherAccessComplete() {
    var rec = getActiveTeacherRecord();
    return Boolean(rec.name && rec.name.trim().length >= 2 && isValidWaNumber(rec.phone));
  }

  function completeTeacherPortalAccess(opts) {
    opts = opts || {};
    var staffList = Array.isArray(state.staff) ? state.staff : [];
    var picked = opts.staffId ? staffList.find(function (m) { return m && m.id === opts.staffId; }) : null;
    var tName = String(opts.teacherName || (picked && picked.name) || "").trim();
    var tNip = String(opts.teacherNip || (picked && picked.nip) || "").trim();
    var waNorm = normalizeWaNumber(opts.waNumber || (picked && picked.phone) || "");
    if (!tName || tName.length < 2) {
      return { ok: false, error: "Nama lengkap guru wajib diisi / dipilih sebelum melanjutkan." };
    }
    if (!isValidWaNumber(waNorm)) {
      return { ok: false, error: "No. WhatsApp aktif guru wajib diisi dengan format benar (10–15 digit, contoh 0812xxxxxxxx) untuk dapat melanjutkan." };
    }
    var stamp = todayIso();
    var matched = picked || matchTeacherToStaff(tName, "", tNip, staffList);
    mutate(function (s) {
      s.school.teacherName = (matched && matched.name) || tName;
      if (tNip) s.school.teacherNip = tNip;
      s.school.teacherPhone = waNorm;
      s.school.teacherPhoneUpdatedAt = stamp;
      if (matched) {
        s.staff = (s.staff || []).map(function (m) {
          if (m.id !== matched.id) return m;
          return Object.assign({}, m, { phone: waNorm, phoneUpdatedAt: stamp });
        });
      }
    }, "Konfirmasi Data & WA Guru", tName + " (" + waNorm + ")");
    if (global.UnifiedBridge && typeof global.UnifiedBridge.setMyTeacherIdentity === "function") {
      global.UnifiedBridge.setMyTeacherIdentity({
        id: (matched && matched.id) || "",
        name: (matched && matched.name) || tName,
        nip: (matched && matched.nip) || tNip || "-",
        phone: waNorm,
        phoneUpdatedAt: stamp
      });
    }
    if (global.UnifiedBridge && typeof global.UnifiedBridge.pushContactUpdate === "function") {
      try {
        global.UnifiedBridge.pushContactUpdate({
          type: "teacher",
          staffId: (matched && matched.id) || "",
          name: (matched && matched.name) || tName,
          nip: (matched && matched.nip) || tNip || "",
          phone: waNorm,
          phoneUpdatedAt: stamp
        });
      } catch (e3) {}
    }
    return {
      ok: true,
      teacher: { staffId: (matched && matched.id) || "", name: (matched && matched.name) || tName, nip: (matched && matched.nip) || tNip, phone: waNorm, phoneUpdatedAt: stamp }
    };
  }

  function getVerifiedStudentSession() {
    var sess = safeParse(STUDENT_PORTAL_KEY, null);
    if (!sess || !sess.studentId) return null;
    var exists = state.students.find(function (x) { return x.id === sess.studentId; });
    if (!exists) return null;
    return Object.assign({}, sess, {
      name: exists.name,
      nis: exists.nis,
      className: exists.className,
      parentPhone: exists.parentPhone || sess.parentPhone || "",
      parentPhoneUpdatedAt: exists.parentPhoneUpdatedAt || sess.parentPhoneUpdatedAt || "",
      faceEnrolled: Boolean(exists.faceEnrolled || exists.faceTemplateHash || exists.faceTemplateJson || sess.faceEnrolled),
      faceEnrolledAt: exists.faceEnrolledAt || sess.faceEnrolledAt || ""
    });
  }

  function clearVerifiedStudentSession() {
    try { localStorage.removeItem(STUDENT_PORTAL_KEY); } catch (e) {}
  }

  function getTeacherScope(nameOverride) {
    var ub = global.UnifiedBridge;
    var myCfg = (ub && typeof ub.getMyTeacherIdentity === "function") ? ub.getMyTeacherIdentity() : null;
    var tName = String(nameOverride || (myCfg && myCfg.name) || (state.school && state.school.teacherName) || "").trim();
    var tId = (myCfg && myCfg.staffId) || "";
    var tNip = (myCfg && myCfg.nip) || (state.school && state.school.teacherNip) || "";
    var staffMatch = matchTeacherToStaff(tName, tId, tNip, state.staff);
    if (staffMatch) {
      if (!tName) tName = staffMatch.name;
      if (!tId) tId = staffMatch.id;
      if (!tNip) tNip = staffMatch.nip || "";
    }
    var clsSet = {};
    var subjSet = {};
    if (staffMatch) {
      if (staffMatch.classWali) {
        String(staffMatch.classWali).split(/[,;]+/).forEach(function (c) {
          var v = c.trim();
          if (v && v !== "-") clsSet[v] = true;
        });
      }
      if (staffMatch.subject) subjSet[String(staffMatch.subject).trim()] = true;
    }
    function isEntryForTeacher(item) {
      if (!item) return false;
      if (tId && item.teacherStaffId && item.teacherStaffId === tId) return true;
      var m = matchTeacherToStaff(item.teacher, item.teacherStaffId, item.teacherNip, staffMatch ? [staffMatch] : []);
      if (m) return true;
      if (tName && item.teacher && String(item.teacher).trim().toLowerCase() === tName.toLowerCase()) return true;
      return Boolean(tName && normalizeTeacherNameKey(item.teacher) && normalizeTeacherNameKey(item.teacher) === normalizeTeacherNameKey(tName));
    }
    (state.wakaSchedule || []).forEach(function (w) {
      if (isEntryForTeacher(w)) {
        if (w.className) clsSet[String(w.className).trim()] = true;
        if (w.subject) subjSet[String(w.subject).trim()] = true;
      }
    });
    (state.wakaLoads || []).forEach(function (l) {
      if (isEntryForTeacher(l)) {
        if (l.className) clsSet[String(l.className).trim()] = true;
        if (l.subject) subjSet[String(l.subject).trim()] = true;
      }
    });
    var classes = Object.keys(clsSet).sort();
    var subjects = Object.keys(subjSet).sort();
    return {
      teacherName: tName || ((staffMatch && staffMatch.name) || ""),
      staffId: staffMatch ? staffMatch.id : (tId || ""),
      nip: tNip || ((staffMatch && staffMatch.nip) || ""),
      classWali: (staffMatch && staffMatch.classWali) || "",
      classes: classes,
      subjects: subjects,
      hasScope: classes.length > 0
    };
  }

  function resolveIndonesianDayName(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date();
    var map = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    return map[d.getDay()] || "Senin";
  }

  function activeBellPresetLabel(wb, dayName) {
    var b = wb || state.wakaBell || defaultWakaBell();
    if (b.ramadanEnabled || b.mode === "Mode Ramadan") return "Mode Ramadan (" + (b.ramadanJpMin || 30) + " mnt/JP)";
    if (dayName === "Jumat") return "Khusus Jumat (" + (b.fridayJpMin || 35) + " mnt/JP)";
    if (dayName === "Sabtu") return b.fiveDayWeek ? "Libur (5 Hari Sekolah)" : ("Khusus Sabtu (" + (b.saturdayJpMin || 35) + " mnt/JP)");
    if (dayName === "Minggu") return "Hari Libur (Minggu)";
    return "Normal Sen–Kam (" + (b.jpMinutes || 40) + " mnt/JP)";
  }

  function getMyDistributedSchedule(teacherOverride, dateObj) {
    var scope = getTeacherScope(teacherOverride);
    var tName = scope.teacherName || "";
    var tId = scope.staffId || "";
    var wb = state.wakaBell || defaultWakaBell();
    var dayOrd = { Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6 };
    var todayName = resolveIndonesianDayName(dateObj);
    var activeDays = activeWakaDays(wb);
    var isSchoolDay = activeDays.indexOf(todayName) >= 0;

    function matchesMe(nameVal, idVal, nipVal) {
      if (tId && idVal && idVal === tId) return true;
      if (scope.nip && nipVal && String(nipVal).trim() === String(scope.nip).trim()) return true;
      if (tName && nameVal && String(nameVal).trim().toLowerCase() === tName.toLowerCase()) return true;
      return Boolean(tName && normalizeTeacherNameKey(nameVal) && normalizeTeacherNameKey(nameVal) === normalizeTeacherNameKey(tName));
    }

    var weeklySlots = (state.wakaSchedule || [])
      .filter(function (w) { return matchesMe(w.teacher, w.teacherStaffId, w.teacherNip); })
      .map(function (w) {
        return Object.assign({}, w, { timeRange: timeRangeForWakaEntry(w, wb) });
      })
      .sort(function (a, b) {
        return (dayOrd[a.day] || 9) - (dayOrd[b.day] || 9) || Number(a.period) - Number(b.period) || String(a.className).localeCompare(String(b.className));
      });

    var todaySlots = weeklySlots.filter(function (w) { return w.day === todayName; });
    var totalJp = weeklySlots.reduce(function (acc, w) { return acc + (Number(w.jp) || 1); }, 0);
    var todayIsoVal = todayIso();
    var substituteAssignments = (state.substitutes || []).filter(function (sb) {
      return matchesMe(sb.substituteTeacher, sb.substituteStaffId, "");
    }).map(function (sb) {
      return Object.assign({}, sb, { isToday: (sb.day === todayName || sb.date === todayIsoVal) });
    });

    return {
      teacherName: tName,
      staffId: tId,
      nip: scope.nip || "",
      classWali: scope.classWali || "",
      todayName: todayName,
      isSchoolDay: isSchoolDay,
      activePresetLabel: activeBellPresetLabel(wb, todayName),
      todaySlots: todaySlots,
      weeklySlots: weeklySlots,
      substituteAssignments: substituteAssignments,
      totalJp: totalJp,
      classes: scope.classes,
      subjects: scope.subjects
    };
  }

  function listPeriods() {
    syncCurrentStateIntoVault(state, { skipDl: true });
    var actKey = makePeriodKey(state.activePeriod.academicYear, state.activePeriod.semester);
    var viewKey = makePeriodKey(state.viewPeriod.academicYear, state.viewPeriod.semester);
    var keys = sortPeriodKeys(Object.keys(state.periodVault || {}));
    return keys.map(function (pk) {
      var p = state.periodVault[pk] || {};
      var parsed = parsePeriodKey(pk);
      var ay = normalizeAcademicYear(p.academicYear || parsed.academicYear);
      var sem = normalizeSemester(p.semester || parsed.semester);
      var yv = (state.yearVault && state.yearVault[ay]) || {};
      var d = p.data || {};
      return {
        key: pk,
        academicYear: ay,
        semester: sem,
        isActive: pk === actKey,
        isViewing: pk === viewKey,
        updatedAt: p.updatedAt || "",
        archived: Boolean(p.archived),
        archiveCode: p.archiveCode || "",
        archiveDate: p.archiveDate || "",
        stats: {
          students: Array.isArray(yv.students) ? yv.students.length : 0,
          grades: Array.isArray(d.grades) ? d.grades.length : 0,
          journals: Array.isArray(d.journals) ? d.journals.length : 0,
          schedule: Array.isArray(d.wakaSchedule) ? d.wakaSchedule.length : 0,
          documents: Array.isArray(state.documents) ? state.documents.length : (Array.isArray(d.documents) ? d.documents.length : 0),
          agendas: Array.isArray(d.agendas) ? d.agendas.length : 0,
          letters: Array.isArray(d.outgoingLetters) ? d.outgoingLetters.length : 0
        }
      };
    });
  }

  function getPeriodContext() {
    syncCurrentStateIntoVault(state, { skipDl: true });
    var actKey = makePeriodKey(state.activePeriod.academicYear, state.activePeriod.semester);
    var viewKey = makePeriodKey(state.viewPeriod.academicYear, state.viewPeriod.semester);
    var pv = (state.periodVault && state.periodVault[viewKey]) || {};
    var isArchiveView = actKey !== viewKey;
    var isSealed = Boolean(pv.archived);
    var pol = state.archivePolicy || { lockArchiveForNonAdmin: true, allowAdminEditArchive: true };
    var role = getActiveRole();
    var canEditPeriod = true;
    if (isArchiveView || isSealed) {
      if (role === "ADMIN") canEditPeriod = pol.allowAdminEditArchive !== false;
      else canEditPeriod = pol.lockArchiveForNonAdmin === false;
    }
    return {
      active: Object.assign({}, state.activePeriod, { key: actKey }),
      view: Object.assign({}, state.viewPeriod, { key: viewKey }),
      isArchiveView: isArchiveView,
      isSealed: isSealed,
      archiveCode: pv.archiveCode || "",
      canEditPeriod: canEditPeriod,
      policy: pol,
      periods: listPeriods()
    };
  }

  function switchPeriodView(targetAy, targetSem, opts) {
    opts = opts || {};
    var nAy = normalizeAcademicYear(targetAy || state.school.academicYear);
    var nSem = normalizeSemester(targetSem || state.school.semester);
    var targetKey = makePeriodKey(nAy, nSem);
    var curAy = normalizeAcademicYear(state.school.academicYear);
    var curKey = makePeriodKey(curAy, state.school.semester);
    var resultMeta = { switchedFrom: curKey, switchedTo: targetKey, createdNew: false, promoted: 0, graduated: 0 };

    if (targetKey === curKey && !opts.force) {
      if (opts.setAsActive) {
        mutate(function (s) {
          s.activePeriod = { academicYear: nAy, semester: nSem };
          syncCurrentStateIntoVault(s);
        }, "Tetapkan Periode Aktif", nAy + " " + nSem);
      }
      return resultMeta;
    }

    mutate(function (s) {
      syncCurrentStateIntoVault(s);

      var yVault = s.yearVault || {};
      var pVault = s.periodVault || {};
      var sourceAy = normalizeAcademicYear(opts.sourceYear || curAy);
      var sourceYearData = yVault[sourceAy] || { students: s.students, classesList: (s.wakaBell && s.wakaBell.classesList) || ["VII-A"], sarpras: s.sarpras };

      // Lapis 2: Tangani perpindahan Tahun Pelajaran
      if (nAy !== curAy) {
        if (yVault[nAy] && !opts.rebuildYear) {
          s.students = cloneDeep(yVault[nAy].students || []);
          s.sarpras = cloneDeep(yVault[nAy].sarpras || []);
        } else {
          var yd = buildYearDataForTarget(sourceYearData.students, sourceYearData.classesList, sourceYearData.sarpras, opts.studentMode || "promote");
          s.students = yd.students;
          s.sarpras = yd.sarpras;
          yVault[nAy] = { year: nAy, students: cloneDeep(yd.students), classesList: cloneDeep(yd.classesList), sarpras: cloneDeep(yd.sarpras), updatedAt: new Date().toISOString() };
          resultMeta.promoted = yd.promotedCount;
          resultMeta.graduated = yd.graduatedCount;
          if (Array.isArray(yd.graduatedRecords) && yd.graduatedRecords.length) {
            resultMeta.alumniAdded = archiveGraduatedStudentsToAlumni(s, yd.graduatedRecords, sourceAy);
          }
        }
      }

      // Lapis 3: Tangani perpindahan Semester dalam Period Vault
      if (pVault[targetKey] && pVault[targetKey].data) {
        var savedPer = pVault[targetKey].data;
        PERIOD_SCOPED_KEYS.forEach(function (k) {
          if (savedPer[k] !== undefined) {
            if (k === "wakaBell" && savedPer[k] && typeof savedPer[k] === "object") {
              s.wakaBell = Object.assign(defaultWakaBell(), cloneDeep(savedPer[k]));
            } else {
              s[k] = cloneDeep(savedPer[k]);
            }
          }
        });
        if (yVault[nAy] && Array.isArray(yVault[nAy].classesList) && yVault[nAy].classesList.length) {
          s.wakaBell = Object.assign(defaultWakaBell(), s.wakaBell || {}, { classesList: cloneDeep(yVault[nAy].classesList) });
        }
        // Perangkat Ajar (s.documents & Bank Perangkat Deep Learning) sengaja dibiarkan terbuka lintas semester & TP
        if (opts.isolateDocuments === true) {
          if (savedPer.documents !== undefined) s.documents = cloneDeep(savedPer.documents);
          applyDlBackup(pVault[targetKey].dlBackup || null);
        }
      } else {
        resultMeta.createdNew = true;
        var prevVaultData = (pVault[curKey] && pVault[curKey].data) || {};
        var cleanBase = defaultState();
        s.grades = [];
        s.formativeSessions = [];
        s.ljkSessions = [];
        s.attendance = [];
        s.leaveRequests = [];
        s.habits = [];
        s.bkPoints = [];
        s.anecdotes = [];
        s.journals = [];
        s.dispositions = [];
        s.outgoingLetters = [];
        s.outgoingMailSeq = 1;
        s.financeEntries = [];
        s.announcements = [];
        s.agendas = [];
        s.kepsekApprovals = {};
        s.substitutes = [];
        s.effectiveWeeks = cloneDeep(prevVaultData.effectiveWeeks || cleanBase.effectiveWeeks);
        s.weights = cloneDeep(prevVaultData.weights || s.weights || cleanBase.weights);
        s.kktpThreshold = prevVaultData.kktpThreshold != null ? prevVaultData.kktpThreshold : s.kktpThreshold;
        s.wakaConfig = Object.assign({}, cloneDeep(prevVaultData.wakaConfig || cleanBase.wakaConfig), { skNumber: "" });

        if (opts.copySchedule !== false) {
          s.wakaBell = Object.assign(defaultWakaBell(), cloneDeep(prevVaultData.wakaBell || s.wakaBell || {}));
          s.wakaSchedule = (prevVaultData.wakaSchedule || []).map(function (w) { return Object.assign({}, cloneDeep(w), { id: uid("wk") }); });
          s.wakaLoads = (prevVaultData.wakaLoads || []).map(function (l) { return Object.assign({}, cloneDeep(l), { id: uid("ld") }); });
          s.wakaUnavailabilities = (prevVaultData.wakaUnavailabilities || []).map(function (u) { return Object.assign({}, cloneDeep(u), { id: uid("ua") }); });
        } else {
          s.wakaBell = Object.assign(defaultWakaBell(), { classesList: cloneDeep((yVault[nAy] && yVault[nAy].classesList) || ["VII-A"]) });
          s.wakaSchedule = [];
          s.wakaLoads = [];
          s.wakaUnavailabilities = [];
        }
        if (yVault[nAy] && Array.isArray(yVault[nAy].classesList) && yVault[nAy].classesList.length) {
          s.wakaBell.classesList = cloneDeep(yVault[nAy].classesList);
        }

        s.questions = opts.copyQuestions !== false
          ? (prevVaultData.questions || []).map(function (q) { return Object.assign({}, cloneDeep(q), { id: uid("q") }); })
          : [];
        // Perangkat Ajar (s.documents & Bank Perangkat Deep Learning) selalu terbuka lintas semester & tahun pelajaran
        if (opts.isolateDocuments === true) {
          s.documents = [];
          applyDlBackup(null);
        }
        syncStudentsToModules();
      }

      s.school.academicYear = nAy;
      s.school.semester = nSem;
      s.viewPeriod = { academicYear: nAy, semester: nSem };
      if (opts.setAsActive) {
        s.activePeriod = { academicYear: nAy, semester: nSem };
      }
      bindScheduleTeacherRefs(s);
      syncCurrentStateIntoVault(s);
      try { localStorage.setItem(AGENDA_KEY, JSON.stringify(Array.isArray(s.agendas) ? s.agendas : [])); } catch (e) {}
    }, opts.setAsActive ? "Aktifkan Periode Belajar" : "Lihat Periode Belajar", nAy + " " + nSem);

    if (typeof global.SimRefreshPeriodAgendas === "function") {
      try { global.SimRefreshPeriodAgendas(); } catch (e) {}
    }
    if (typeof global.SimRefreshWaNotif === "function") {
      try { global.SimRefreshWaNotif({ announceNew: false }); } catch (e) {}
    }
    if (typeof global.SimAppRefreshIdentity === "function") global.SimAppRefreshIdentity();
    if (global.UnifiedBridge && typeof global.UnifiedBridge.syncRosterToLjk === "function") {
      try { global.UnifiedBridge.syncRosterToLjk(true); } catch (e) {}
    }
    return resultMeta;
  }

  function sealPeriodArchive(ay, sem, code, unseal) {
    var nAy = normalizeAcademicYear(ay || state.school.academicYear);
    var nSem = normalizeSemester(sem || state.school.semester);
    var key = makePeriodKey(nAy, nSem);
    mutate(function (s) {
      syncCurrentStateIntoVault(s);
      if (s.periodVault && s.periodVault[key]) {
        s.periodVault[key].archived = !unseal;
        if (!unseal) {
          s.periodVault[key].archiveCode = code || s.periodVault[key].archiveCode || "";
          s.periodVault[key].archiveDate = todayIso();
        }
      }
      if (!unseal && code) {
        s.archives.unshift({ id: uid("arc"), year: nAy + " (" + nSem + ")", academicYear: nAy, semester: nSem, code: code, date: todayIso() });
      }
    }, unseal ? "Buka Kunci Arsip Periode" : "Kunci Arsip Periode", nAy + " " + nSem + (code ? " [" + code + "]" : ""));
  }

  function setArchivePolicy(patch) {
    mutate(function (s) {
      s.archivePolicy = Object.assign({ lockArchiveForNonAdmin: true, allowAdminEditArchive: true }, s.archivePolicy || {}, patch || {});
    }, "Ubah Kebijakan Arsip Periode");
  }

  function getApprovalStatus(docKey) {
    var map = state.kepsekApprovals || {};
    return (docKey && map[docKey]) ? map[docKey] : null;
  }

  function roleDisplayLabel(role) {
    var r = role || getActiveRole();
    return {
      ADMIN: "Admin Lembaga",
      KEPALA_SEKOLAH: "Kepala Sekolah",
      TAS: "TAS / Tata Usaha",
      GURU: "Guru / Wali Kelas",
      SISWA_ORTU: "Siswa / Orang Tua"
    }[r] || r;
  }

  function computeWeightedFinal(entry, weightsOverride) {
    var w = weightsOverride || state.weights || { formatif: 25, tugas: 15, praktik: 15, sts: 20, sas: 20, proyek: 5 };
    var sumW = Number(w.formatif) + Number(w.tugas) + Number(w.praktik) + Number(w.sts) + Number(w.sas) + Number(w.proyek);
    if (!sumW) sumW = 100;
    var raw = (
      (Number(entry.formatif || 0) * Number(w.formatif || 0)) +
      (Number(entry.tugas || 0) * Number(w.tugas || 0)) +
      (Number(entry.praktik || 0) * Number(w.praktik || 0)) +
      (Number(entry.sts || 0) * Number(w.sts || 0)) +
      (Number(entry.sas || 0) * Number(w.sas || 0)) +
      (Number(entry.proyek || 0) * Number(w.proyek || 0))
    ) / sumW;
    if (entry.curved != null && entry.curved !== "") return Number(entry.curved);
    return Math.round(raw * 10) / 10;
  }

  function computeRawFinal(entry, weightsOverride) {
    var w = weightsOverride || state.weights || { formatif: 25, tugas: 15, praktik: 15, sts: 20, sas: 20, proyek: 5 };
    var sumW = Number(w.formatif) + Number(w.tugas) + Number(w.praktik) + Number(w.sts) + Number(w.sas) + Number(w.proyek) || 100;
    var raw = (
      (Number(entry.formatif || 0) * Number(w.formatif || 0)) +
      (Number(entry.tugas || 0) * Number(w.tugas || 0)) +
      (Number(entry.praktik || 0) * Number(w.praktik || 0)) +
      (Number(entry.sts || 0) * Number(w.sts || 0)) +
      (Number(entry.sas || 0) * Number(w.sas || 0)) +
      (Number(entry.proyek || 0) * Number(w.proyek || 0))
    ) / sumW;
    return Math.round(raw * 10) / 10;
  }

  function syncStudentsToModules() {
    var existingGrades = {};
    state.grades.forEach(function (g) { existingGrades[String(g.studentId || g.name).toLowerCase()] = g; });
    state.students.forEach(function (s) {
      var key = String(s.id).toLowerCase();
      if (!existingGrades[key]) {
        state.grades.push({
          id: uid("grd"),
          studentId: s.id,
          name: s.name,
          nis: s.nis,
          className: s.className,
          subject: state.school.defaultSubject || "Mata Pelajaran",
          formatif: 0, tugas: 0, praktik: 0, sts: 0, sas: 0, proyek: 0, curved: null
        });
      } else {
        existingGrades[key].name = s.name;
        existingGrades[key].nis = s.nis;
        existingGrades[key].className = s.className;
      }
    });
  }

  function updateStudentCascade(studentId, nextStu) {
    state.grades.forEach(function (g) {
      if (g.studentId === studentId) {
        g.name = nextStu.name;
        g.nis = nextStu.nis;
        g.className = nextStu.className;
      }
    });
    state.attendance.forEach(function (a) {
      if (a.studentId === studentId) {
        a.name = nextStu.name;
        a.nis = nextStu.nis;
        a.className = nextStu.className;
      }
    });
    state.habits.forEach(function (h) {
      if (h.studentId === studentId) {
        h.name = nextStu.name;
        h.className = nextStu.className;
      }
    });
    state.bkPoints.forEach(function (p) {
      if (p.studentId === studentId) {
        p.studentName = nextStu.name;
        p.className = nextStu.className;
      }
    });
    state.ljkSessions.forEach(function (l) {
      if (l.studentId === studentId) {
        l.studentName = nextStu.name;
        l.className = nextStu.className;
      }
    });
    syncStudentsToModules();
  }

  function updateStaffCascade(oldName, nextStaff) {
    if (nextStaff && nextStaff.id) {
      var low = oldName ? oldName.trim().toLowerCase() : "";
      ["wakaSchedule", "wakaLoads", "wakaUnavailabilities"].forEach(function (col) {
        (state[col] || []).forEach(function (it) {
          var hitId = it.teacherStaffId && it.teacherStaffId === nextStaff.id;
          var hitName = low && it.teacher && it.teacher.trim().toLowerCase() === low;
          if (hitId || hitName) {
            it.teacher = nextStaff.name || it.teacher;
            it.teacherStaffId = nextStaff.id;
            it.teacherNip = nextStaff.nip || it.teacherNip || "";
          }
        });
      });
    } else if (oldName && nextStaff && nextStaff.name && oldName !== nextStaff.name) {
      var lowOnly = oldName.trim().toLowerCase();
      state.wakaSchedule.forEach(function (w) { if (w.teacher && w.teacher.trim().toLowerCase() === lowOnly) w.teacher = nextStaff.name; });
      state.wakaLoads.forEach(function (l) { if (l.teacher && l.teacher.trim().toLowerCase() === lowOnly) l.teacher = nextStaff.name; });
      state.wakaUnavailabilities.forEach(function (u) { if (u.teacher && u.teacher.trim().toLowerCase() === lowOnly) u.teacher = nextStaff.name; });
    }
  }

  function parseDelimitedText(text) {
    var cleanText = String(text || "").replace(/^\uFEFF/, "");
    var lines = cleanText.split(/\r?\n/).filter(function (l) { return l.trim().length > 0; });
    if (!lines.length) return [];
    var sample = lines.slice(0, 6).join("\n");
    var cTab = (sample.match(/\t/g) || []).length;
    var cSemi = (sample.match(/;/g) || []).length;
    var cComma = (sample.match(/,/g) || []).length;
    var sep = (cTab >= cSemi && cTab >= cComma && cTab > 0) ? "\t" : (cSemi >= cComma && cSemi > 0 ? ";" : ",");
    return lines.map(function (ln) {
      var out = [], cur = "", inQ = false;
      for (var i = 0; i < ln.length; i++) {
        var ch = ln[i];
        if (ch === '"') {
          if (inQ && ln[i + 1] === '"') { cur += '"'; i++; }
          else inQ = !inQ;
        } else if (ch === sep && !inQ) {
          out.push(cur.trim()); cur = "";
        } else {
          cur += ch;
        }
      }
      out.push(cur.trim());
      return out;
    });
  }

  function looksLikeClassCode(v) {
    var s = String(v || "").trim();
    if (!s || s.length > 16 || /^\d+$/.test(s)) return false;
    if (/^KELAS\s+[0-9IVX]+/i.test(s)) return true;
    if (/^(?:XII|XI|IX|VIII|VII|VI|IV|III|II)(?:[-\s.]+[A-Z0-9]+(?:\s+[A-Z0-9]+)?|[A-Z0-9])$/i.test(s)) return true;
    if (/^(?:X|V|I)(?:[-\s.]+[A-Z0-9]+(?:\s+[A-Z0-9]+)?|\d+[A-Z]?)$/i.test(s)) return true;
    return /^(?:1[0-2]|[1-9])(?:[-\s.]+[A-Z0-9]+(?:\s+[A-Z0-9]+)?|[A-Z][A-Z0-9-]{0,5})$/i.test(s);
  }

  function parseStudentRows(rows, customMap) {
    if (!Array.isArray(rows) || !rows.length) {
      return { students: [], skipped: 0, noWa: 0, issues: [], rawRows: [], headerIdx: -1, colMap: { nis: -1, nisn: -1, name: -1, gender: -1, className: -1, birthDate: -1, parentPhone: -1, status: -1 } };
    }
    var headerIdx = -1;
    var idxMap = { nis: -1, nisn: -1, name: -1, gender: -1, className: -1, birthDate: -1, parentPhone: -1, status: -1 };
    var hasCustom = Boolean(customMap && typeof customMap === "object");
    if (hasCustom) {
      idxMap = Object.assign({}, idxMap, customMap);
      var firstScan = Math.min(rows.length, 10);
      for (var cs = 0; cs < firstScan; cs++) {
        var cc = (rows[cs] || []).map(function (c) { return String(c == null ? "" : c).replace(/^\uFEFF/, "").trim().toLowerCase(); });
        if (cc.some(function (h) { return /nama|name|nis|nisn|kelas|rombel/.test(h); })) { headerIdx = cs; break; }
      }
      if (headerIdx < 0 && customMap._headerIdx >= 0) headerIdx = Number(customMap._headerIdx);
    } else {
      var scanLim = Math.min(rows.length, 10);
      for (var sr = 0; sr < scanLim; sr++) {
        var first = (rows[sr] || []).map(function (c) { return String(c == null ? "" : c).replace(/^\uFEFF/, "").trim().toLowerCase(); });
        if (first.length < 2) continue;
        var hits = 0;
        var cand = { nis: -1, nisn: -1, name: -1, gender: -1, className: -1, birthDate: -1, parentPhone: -1, status: -1 };
        first.forEach(function (h, i) {
          if (!h) return;
          if (cand.nisn < 0 && /nisn/.test(h)) { cand.nisn = i; hits++; }
          else if (cand.nis < 0 && /(\bnis\b|induk|nomor_induk)/.test(h)) { cand.nis = i; hits++; }
          else if (cand.name < 0 && /(nama|name|peserta|siswa)/.test(h)) { cand.name = i; hits++; }
          else if (cand.gender < 0 && /(kelamin|gender|\bl\/p\b|\blp\b|\bjk\b|^sex$)/.test(h)) { cand.gender = i; hits++; }
          else if (cand.className < 0 && /(kelas|rombel|class)/.test(h)) { cand.className = i; hits++; }
          else if (cand.birthDate < 0 && /(lahir|dob|ttl|birth)/.test(h)) { cand.birthDate = i; hits++; }
          else if (cand.parentPhone < 0 && /(wa|whatsapp|hp|telp|telepon|phone|ortu|wali|kontak)/.test(h)) { cand.parentPhone = i; hits++; }
          else if (cand.status < 0 && /status|ket/.test(h)) { cand.status = i; hits++; }
        });
        if (cand.name >= 0 && hits >= 2) {
          headerIdx = sr;
          idxMap = cand;
          break;
        }
      }
    }
    var hasHeader = headerIdx >= 0;
    var students = [], skipped = 0, noWa = 0, issues = [];
    var today = todayIso();
    for (var r = hasHeader ? headerIdx + 1 : 0; r < rows.length; r++) {
      var raw = (rows[r] || []).map(function (c) { return String(c == null ? "" : c).replace(/^"|"$/g, "").replace(/^\uFEFF/, "").trim(); });
      if (!raw.length || raw.every(function (c) { return !c; })) continue;
      var nis = "", nisn = "", name = "", gender = "L", className = "VII-A", birthDate = "", parentPhone = "", status = "Aktif";
      if ((hasHeader || hasCustom) && idxMap.name >= 0) {
        nis = idxMap.nis >= 0 ? (raw[idxMap.nis] || "") : "";
        nisn = idxMap.nisn >= 0 ? (raw[idxMap.nisn] || "") : "";
        name = raw[idxMap.name] || "";
        var gRaw = idxMap.gender >= 0 ? (raw[idxMap.gender] || "L").toUpperCase() : "L";
        gender = gRaw.indexOf("P") === 0 || gRaw.indexOf("W") === 0 ? "P" : "L";
        className = idxMap.className >= 0 ? (raw[idxMap.className] || "VII-A") : "VII-A";
        birthDate = idxMap.birthDate >= 0 ? (raw[idxMap.birthDate] || "") : "";
        parentPhone = idxMap.parentPhone >= 0 ? (raw[idxMap.parentPhone] || "") : "";
        status = idxMap.status >= 0 ? (raw[idxMap.status] || "Aktif") : "Aktif";
      } else {
        // Smart headerless detection (prevents NIS / Nama / Kelas shifting!)
        var cols = raw.slice();
        if (cols.length > 3 && /^\d{1,3}$/.test(cols[0]) && /^\d{4,}$/.test(cols[1])) cols.shift();
        cols.forEach(function (val) {
          if (!val) return;
          if (/^(aktif|ppdb|pindah|lulus)/i.test(val)) { status = val; return; }
          if (/^(l|p|laki.*|perempuan)$/i.test(val)) { gender = val.toUpperCase().indexOf("P") === 0 ? "P" : "L"; return; }
          if (/^(\+?62|0)8\d{6,}$/.test(val.replace(/[\s-]/g, ""))) { parentPhone = val; return; }
          if (/^\d{2,4}[-/]\d{1,2}[-/]\d{2,4}$/.test(val)) { birthDate = val; return; }
          if (looksLikeClassCode(val) && className === "VII-A") { className = val; return; }
          if (/^\d{10,}$/.test(val)) { if (!nisn) nisn = val; else if (!nis) nis = val; return; }
          if (/^\d{3,9}$/.test(val)) { if (!nis) nis = val; else if (!nisn) nisn = val; return; }
          if (/[a-zA-Z]{2,}/.test(val) && !name) { name = val; return; }
        });
        if (!name) name = cols.find(function (c) { return /[a-zA-Z]{2,}/.test(c); }) || cols[0] || "";
        if (!nis) nis = String(Date.now() + r).slice(-6);
      }
      if (!name || !/[a-zA-Z]/.test(name) || /^(no\.?|nama|daftar\s+siswa|rekap)/i.test(name)) {
        skipped++;
        issues.push({ row: r + 1, name: name || "-", reason: "Baris dilewati (nama kosong / bukan data siswa)", raw: raw.join(" | ") });
        continue;
      }
      var normCls = className ? (typeof normalizeClassKey === "function" ? normalizeClassKey(className) : className) : "VII-A";
      var normWa = parentPhone ? normalizeWaNumber(parentPhone) : "";
      var waValid = isValidWaNumber(normWa || parentPhone);
      if (!waValid) {
        noWa++;
        issues.push({ row: r + 1, name: name, reason: parentPhone ? "No. WA Ortu tidak valid (" + parentPhone + ")" : "No. WA Ortu kosong", raw: raw.join(" | ") });
      }
      students.push({
        id: uid("stu_" + r),
        nis: nis || String(Date.now() + r).slice(-6),
        nisn: /[a-zA-Z]{3,}/.test(nisn) ? "" : nisn,
        name: name,
        gender: gender === "P" ? "P" : "L",
        className: normCls || "VII-A",
        birthDate: birthDate,
        parentPhone: normWa || parentPhone,
        parentPhoneUpdatedAt: waValid ? today : "",
        status: status || "Aktif"
      });
    }
    return { students: students, skipped: skipped, noWa: noWa, issues: issues, rawRows: rows, headerIdx: headerIdx, colMap: idxMap };
  }

  function parseStudentsCsv(text) {
    return parseStudentRows(parseDelimitedText(text));
  }

  function sampleStudentCsvTemplate() {
    return "NIS;NISN;Nama;LP;Kelas;TglLahir;WAOrtu;Status\n" +
      "10007;0091200007;ANANDA LOVEY ANGGREINI;P;IX-D;15-08-2011;+6281234500007;Aktif\n" +
      "10008;0091200008;BAGAS PRATAMA;L;VII-A;21-03-2013;+6281234500008;Aktif\n";
  }

  function isMalformedStudent(stu) {
    if (!stu) return false;
    var nisnHasWords = stu.nisn && /[a-zA-Z]{3,}/.test(stu.nisn);
    var nameIsClass = looksLikeClassCode(stu.name);
    var badGender = stu.gender && stu.gender !== "L" && stu.gender !== "P";
    return Boolean(nisnHasWords || nameIsClass || badGender);
  }

  function countMalformedStudents() {
    return (state.students || []).filter(isMalformedStudent).length;
  }

  function fixMalformedStudentsCascade() {
    var fixed = 0;
    state.students.forEach(function (stu) {
      if (!isMalformedStudent(stu)) return;
      var changed = false;
      if (stu.nisn && /[a-zA-Z]{3,}/.test(stu.nisn) && looksLikeClassCode(stu.name)) {
        var realName = stu.nisn.trim();
        var realCls = stu.name.trim();
        stu.name = realName;
        stu.className = realCls;
        stu.nisn = "";
        changed = true;
      } else if (stu.nisn && /[a-zA-Z]{3,}/.test(stu.nisn) && (!stu.name || stu.name === stu.nis)) {
        stu.name = stu.nisn.trim();
        stu.nisn = "";
        changed = true;
      }
      if (stu.gender && stu.gender !== "L" && stu.gender !== "P") {
        var g = String(stu.gender).trim().toUpperCase();
        stu.gender = g.indexOf("P") === 0 ? "P" : "L";
        changed = true;
      }
      if (changed) {
        updateStudentCascade(stu.id, stu);
        fixed++;
      }
    });
    return fixed;
  }

  function parseStaffRows(rows, customMap) {
    if (!Array.isArray(rows) || !rows.length) {
      return { staff: [], skipped: 0, noWa: 0, issues: [], rawRows: [], headerIdx: -1, colMap: { name: -1, nip: -1, role: -1, subject: -1, classWali: -1, phone: -1 } };
    }
    var headerIdx = -1;
    var found = { name: -1, nip: -1, role: -1, subject: -1, classWali: -1, phone: -1 };
    var hasCustom = Boolean(customMap && typeof customMap === "object");
    var scanLimit = Math.min(rows.length, 10);
    for (var sr = 0; sr < scanLimit; sr++) {
      var cells = (rows[sr] || []).map(function (c) { return String(c == null ? "" : c).replace(/^\uFEFF/, "").trim().toLowerCase(); });
      if (cells.length < 2) continue;
      var hits = 0;
      var cand = { name: -1, nip: -1, role: -1, subject: -1, classWali: -1, phone: -1 };
      cells.forEach(function (h, i) {
        if (!h) return;
        if (cand.name < 0 && /(nama|name|guru|pegawai|ptk)/.test(h) && !/wali\s*kelas|kelas\s*wali/.test(h)) { cand.name = i; hits++; }
        else if (cand.nip < 0 && /(nip|nuptk|nik|nbm)/.test(h)) { cand.nip = i; hits++; }
        else if (cand.role < 0 && /(peran|jabatan|role|tugas|tendik|status\s*peg)/.test(h)) { cand.role = i; hits++; }
        else if (cand.subject < 0 && /(mapel|mata\s*pelajaran|unit|bidang|jurusan)/.test(h)) { cand.subject = i; hits++; }
        else if (cand.classWali < 0 && /(wali|kelas|rombel)/.test(h)) { cand.classWali = i; hits++; }
        else if (cand.phone < 0 && /(wa|whatsapp|hp|telp|telepon|phone|ponsel|kontak)/.test(h)) { cand.phone = i; hits++; }
      });
      if (cand.name >= 0 && hits >= 2) {
        headerIdx = sr;
        found = cand;
        break;
      }
    }
    var hasHeader = headerIdx >= 0;
    var m = hasCustom ? Object.assign({ name: -1, nip: -1, role: -1, subject: -1, classWali: -1, phone: -1 }, customMap) : (hasHeader ? found : { name: 0, nip: 1, role: 2, subject: 3, classWali: 4, phone: 5 });
    var startRow = hasHeader ? headerIdx + 1 : 0;
    var list = [], skipped = 0, noWa = 0, issues = [];
    var today = todayIso();
    for (var r = startRow; r < rows.length; r++) {
      var row = rows[r] || [];
      if (!row.length || row.every(function (c) { return !String(c == null ? "" : c).trim(); })) continue;
      var g = function (idx) { return idx >= 0 && row[idx] != null ? String(row[idx]).replace(/^"|"$/g, "").replace(/^\uFEFF/, "").trim() : ""; };
      var nm = g(m.name);
      if (!nm && !hasHeader && !hasCustom && row[1] && /[a-zA-Z]/.test(String(row[1]))) {
        nm = g(1);
        m = { name: 1, nip: 2, role: 3, subject: 4, classWali: 5, phone: 6 };
      }
      if (!nm || !/[a-zA-Z]/.test(nm) || /^(no\.?|nama|daftar\s+guru|rekap)/i.test(nm)) {
        skipped++;
        issues.push({ row: r + 1, name: nm || "-", reason: "Baris dilewati (nama kosong / bukan data GTK)", raw: row.join(" | ") });
        continue;
      }
      var rawPhone = g(m.phone);
      var normPhone = rawPhone ? normalizeWaNumber(rawPhone) : "";
      var waValid = isValidWaNumber(normPhone || rawPhone);
      if (!waValid) {
        noWa++;
        issues.push({ row: r + 1, name: nm, reason: rawPhone ? "No. WA tidak valid (" + rawPhone + ")" : "No. WA kosong", raw: row.join(" | ") });
      }
      list.push({
        id: uid("gtk_" + r),
        name: nm,
        nip: g(m.nip),
        role: g(m.role) || "Guru Mapel",
        subject: g(m.subject),
        classWali: g(m.classWali) || "-",
        phone: normPhone || rawPhone,
        phoneUpdatedAt: waValid ? today : ""
      });
    }
    return { staff: list, skipped: skipped, noWa: noWa, issues: issues, rawRows: rows, headerIdx: headerIdx, colMap: m };
  }

  function normNipKey(v) {
    var d = String(v || "").replace(/\D/g, "");
    return d.length >= 6 ? d : "";
  }

  function detectStaffDuplicates(existing, incoming) {
    var byNip = {}, byName = {};
    (existing || []).forEach(function (g) {
      var nk = normNipKey(g.nip);
      if (nk) byNip[nk] = g;
      var nm = String(g.name || "").trim().toLowerCase();
      if (nm) byName[nm] = g;
    });
    var dupMap = {};
    var count = 0;
    (incoming || []).forEach(function (inc, idx) {
      var nk = normNipKey(inc.nip);
      var nm = String(inc.name || "").trim().toLowerCase();
      var match = (nk && byNip[nk]) || (nm && byName[nm]) || null;
      if (match) { dupMap[idx] = match; count++; }
    });
    return { dupMap: dupMap, count: count };
  }

  function mergeImportedStaff(existing, incoming, mode, dupPolicy) {
    var src = Array.isArray(existing) ? existing.slice() : [];
    var inc = Array.isArray(incoming) ? incoming : [];
    var policy = dupPolicy || "skip";
    if (mode === "replace") {
      return { list: inc.slice(), added: inc.length, updated: 0, skippedDup: 0, dupIssues: [] };
    }
    var det = detectStaffDuplicates(src, inc);
    var added = 0, updated = 0, skippedDup = 0, dupIssues = [];
    inc.forEach(function (g, idx) {
      var match = det.dupMap[idx];
      if (!match) {
        src.push(g);
        added++;
      } else if (policy === "update") {
        var nextRec = Object.assign({}, match, g, {
          id: match.id,
          nip: g.nip || match.nip,
          role: g.role || match.role,
          subject: g.subject || match.subject,
          classWali: (g.classWali && g.classWali !== "-") ? g.classWali : match.classWali,
          phone: normalizeWaNumber(g.phone || match.phone),
          phoneUpdatedAt: g.phoneUpdatedAt || match.phoneUpdatedAt
        });
        src = src.map(function (x) { return x.id === match.id ? nextRec : x; });
        updated++;
      } else if (policy === "add") {
        src.push(g);
        added++;
      } else {
        skippedDup++;
        dupIssues.push({ row: idx + 1, name: g.name, reason: "Duplikat dilewati (cocok dengan " + match.name + ")", raw: [g.name, g.nip, g.phone].join(" | ") });
      }
    });
    return { list: src, added: added, updated: updated, skippedDup: skippedDup, dupIssues: dupIssues };
  }

  function detectStudentDuplicates(existing, incoming) {
    var byNisn = {}, byNis = {}, byNameCls = {};
    (existing || []).forEach(function (s) {
      var nisnK = normNipKey(s.nisn);
      if (nisnK) byNisn[nisnK] = s;
      var nisK = String(s.nis || "").trim().toLowerCase();
      if (nisK) byNis[nisK] = s;
      var ncK = String(s.name || "").trim().toLowerCase() + "|" + String(s.className || "").trim().toLowerCase();
      if (s.name) byNameCls[ncK] = s;
    });
    var dupMap = {};
    var count = 0;
    (incoming || []).forEach(function (inc, idx) {
      var nisnK = normNipKey(inc.nisn);
      var nisK = String(inc.nis || "").trim().toLowerCase();
      var ncK = String(inc.name || "").trim().toLowerCase() + "|" + String(inc.className || "").trim().toLowerCase();
      var match = (nisnK && byNisn[nisnK]) || (nisK && byNis[nisK]) || byNameCls[ncK] || null;
      if (match) { dupMap[idx] = match; count++; }
    });
    return { dupMap: dupMap, count: count };
  }

  function mergeImportedStudents(existing, incoming, mode, dupPolicy) {
    var src = Array.isArray(existing) ? existing.slice() : [];
    var inc = Array.isArray(incoming) ? incoming : [];
    var policy = dupPolicy || "skip";
    if (mode === "replace") {
      return { list: inc.slice(), added: inc.length, updated: 0, skippedDup: 0, updatedRecords: [], dupIssues: [] };
    }
    var det = detectStudentDuplicates(src, inc);
    var added = 0, updated = 0, skippedDup = 0, updatedRecords = [], dupIssues = [];
    inc.forEach(function (stu, idx) {
      var match = det.dupMap[idx];
      if (!match) {
        src.push(stu);
        added++;
      } else if (policy === "update") {
        var nextStu = Object.assign({}, match, stu, {
          id: match.id,
          nis: stu.nis || match.nis,
          nisn: stu.nisn || match.nisn,
          birthDate: stu.birthDate || match.birthDate,
          parentPhone: normalizeWaNumber(stu.parentPhone || match.parentPhone),
          parentPhoneUpdatedAt: stu.parentPhoneUpdatedAt || match.parentPhoneUpdatedAt,
          status: stu.status || match.status
        });
        src = src.map(function (x) { return x.id === match.id ? nextStu : x; });
        updatedRecords.push(nextStu);
        updated++;
      } else if (policy === "add") {
        src.push(stu);
        added++;
      } else {
        skippedDup++;
        dupIssues.push({ row: idx + 1, name: stu.name, reason: "Duplikat dilewati (cocok dengan " + match.name + " / " + match.className + ")", raw: [stu.nis, stu.nisn, stu.name, stu.className].join(" | ") });
      }
    });
    return { list: src, added: added, updated: updated, skippedDup: skippedDup, updatedRecords: updatedRecords, dupIssues: dupIssues };
  }

  function buildImportIssueCsv(issues) {
    var q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
    var lines = ["Baris;Nama;Alasan;DataMentah"];
    (issues || []).forEach(function (it) {
      lines.push([q(it.row || "-"), q(it.name || "-"), q(it.reason || ""), q(it.raw || "")].join(";"));
    });
    return "\uFEFF" + lines.join("\n");
  }

  function parseStaffCsv(text) {
    return parseStaffRows(parseDelimitedText(text));
  }

  function sampleStaffCsvTemplate() {
    return "Nama;NIP;Peran;Mapel;WaliKelas;WA\n" +
      "Ilyas, S.Pd.;196908052007011026;Guru Mapel;IPA;VII-A;+628315882350\n" +
      "Hendra Wijaya, S.E.;198807192015021002;TAS / Tendik;Tata Usaha;-;+6281300000004\n";
  }

  // =========================================================================
  // WAKA AKADEMIK ENGINE: BELL PRESETS (SEN-KAM / JUMAT / SABTU / RAMADAN),
  // 3-WAY CONFLICT DETECTION, AUTO-SOLVER, JTM VALIDATION, ASC IMPORTER, XLSX
  // =========================================================================
  function parseHmMin(hm) {
    var parts = String(hm || "07:00").trim().replace(".", ":").split(":");
    var h = Math.min(23, Math.max(0, Number(String(parts[0] || "7").replace(/\D/g, "")) || 7));
    var m = Math.min(59, Math.max(0, Number(String(parts[1] || "0").replace(/\D/g, "")) || 0));
    return h * 60 + m;
  }

  function formatMinHm(total) {
    var wrapped = ((total % 1440) + 1440) % 1440;
    return String(Math.floor(wrapped / 60)).padStart(2, "0") + ":" + String(wrapped % 60).padStart(2, "0");
  }

  function activeWakaDays(wb) {
    var b = wb || state.wakaBell || defaultWakaBell();
    return b.fiveDayWeek ? ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"] : ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  }

  function buildBellSlotList(opts) {
    var safeLesson = Math.min(60, Math.max(20, Number(opts.lessonMin) || 40));
    var safeTotal = Math.min(12, Math.max(3, Number(opts.totalPeriods) || 8));
    var cursor = parseHmMin(opts.startHm || "07:00");
    var slots = [];
    if (opts.includeCeremony) {
      var cEnd = cursor + 30;
      slots.push({ period: 0, label: opts.ceremonyLabel || "Upacara / Pembiasaan", startHm: formatMinHm(cursor), endHm: formatMinHm(cEnd), timeRange: formatMinHm(cursor) + "–" + formatMinHm(cEnd), type: "UPACARA" });
      cursor = cEnd;
    }
    for (var p = 1; p <= safeTotal; p++) {
      var end = cursor + safeLesson;
      slots.push({ period: p, label: "Jam ke-" + p, startHm: formatMinHm(cursor), endHm: formatMinHm(end), timeRange: formatMinHm(cursor) + "–" + formatMinHm(end), type: "PELAJARAN" });
      cursor = end;
      var b1a = Number(opts.break1After) || 0, b1m = Number(opts.break1Min) || 0;
      var b2a = Number(opts.break2After) || 0, b2m = Number(opts.break2Min) || 0;
      if (b1m > 0 && p === b1a && p < safeTotal) {
        var b1e = cursor + Math.min(45, Math.max(5, b1m));
        slots.push({ period: 0, label: "Istirahat 1", startHm: formatMinHm(cursor), endHm: formatMinHm(b1e), timeRange: formatMinHm(cursor) + "–" + formatMinHm(b1e), type: "ISTIRAHAT" });
        cursor = b1e;
      }
      if (b2m > 0 && p === b2a && b2a !== b1a && p < safeTotal) {
        var b2e = cursor + Math.min(45, Math.max(5, b2m));
        slots.push({ period: 0, label: "Istirahat 2", startHm: formatMinHm(cursor), endHm: formatMinHm(b2e), timeRange: formatMinHm(cursor) + "–" + formatMinHm(b2e), type: "ISTIRAHAT" });
        cursor = b2e;
      }
    }
    return slots;
  }

  function bellSlotsForPreset(wb, preset) {
    var b = Object.assign(defaultWakaBell(), wb || state.wakaBell || {});
    if (preset === "jumat") {
      var fLesson = b.ramadanEnabled ? Math.min(Number(b.ramadanJpMin) || 30, Number(b.fridayJpMin) || 35) : (Number(b.fridayJpMin) || 35);
      var fBrk = b.ramadanEnabled ? (Number(b.ramadanBreakMin) || 15) : (Number(b.fridayBreakMin) || 15);
      return buildBellSlotList({ startHm: b.fridayStartHm, lessonMin: fLesson, totalPeriods: b.fridayTotalPeriods, break1After: b.fridayBreakAfter, break1Min: fBrk, includeCeremony: false });
    }
    if (preset === "sabtu") {
      var sLesson = b.ramadanEnabled ? Math.min(Number(b.ramadanJpMin) || 30, Number(b.saturdayJpMin) || 35) : (Number(b.saturdayJpMin) || 35);
      var sBrk = b.ramadanEnabled ? (Number(b.ramadanBreakMin) || 15) : (Number(b.saturdayBreakMin) || 15);
      return buildBellSlotList({ startHm: b.saturdayStartHm, lessonMin: sLesson, totalPeriods: b.saturdayTotalPeriods, break1After: b.saturdayBreakAfter, break1Min: sBrk, includeCeremony: false });
    }
    if (preset === "ramadan") {
      return buildBellSlotList({ startHm: b.ramadanStartHm, lessonMin: b.ramadanJpMin, totalPeriods: b.totalPeriods, break1After: b.break1After, break1Min: b.ramadanBreakMin, includeCeremony: false });
    }
    return buildBellSlotList({ startHm: b.startHm, lessonMin: b.jpMinutes, totalPeriods: b.totalPeriods, break1After: b.break1After, break1Min: b.break1Min, break2After: b.break2After, break2Min: b.break2Min, includeCeremony: b.includeCeremony });
  }

  function bellSlotsForDay(wb, day) {
    var b = Object.assign(defaultWakaBell(), wb || state.wakaBell || {});
    if (day === "Jumat") return bellSlotsForPreset(b, "jumat");
    if (day === "Sabtu") return bellSlotsForPreset(b, "sabtu");
    if (b.ramadanEnabled) return bellSlotsForPreset(b, "ramadan");
    return bellSlotsForPreset(b, "normal");
  }

  function maxPeriodsForDay(wb, day) {
    var b = Object.assign(defaultWakaBell(), wb || state.wakaBell || {});
    if (day === "Jumat") return Math.min(12, Math.max(3, Number(b.fridayTotalPeriods) || 5));
    if (day === "Sabtu") return Math.min(12, Math.max(3, Number(b.saturdayTotalPeriods) || 6));
    return Math.min(12, Math.max(4, Number(b.totalPeriods) || 8));
  }

  function timeRangeForWakaEntry(entry, wb) {
    var slots = bellSlotsForDay(wb, entry.day);
    var pStart = Number(entry.period) || 1;
    var pEnd = pStart + Math.max(1, Number(entry.jp) || 1) - 1;
    var s1 = slots.find(function (x) { return x.type === "PELAJARAN" && x.period === pStart; });
    var s2 = slots.find(function (x) { return x.type === "PELAJARAN" && x.period === pEnd; });
    if (s1 && s2) return s1.startHm + "–" + s2.endHm;
    if (s1) return s1.timeRange;
    return "JP " + pStart + (pEnd > pStart ? "–" + pEnd : "");
  }

  function expandedWakaPeriods(entry) {
    var start = Number(entry.period) || 1;
    var count = Math.min(6, Math.max(1, Number(entry.jp) || 1));
    var arr = [];
    for (var k = 0; k < count; k++) arr.push(start + k);
    return arr;
  }

  function detectScheduleConflicts(entries) {
    var list = entries || [];
    var conflicts = [];
    var seen = {};
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      var rA = expandedWakaPeriods(a);
      for (var j = i + 1; j < list.length; j++) {
        var b = list[j];
        if (a.day !== b.day) continue;
        var rB = expandedWakaPeriods(b);
        var overlap = rA.find(function (p) { return rB.indexOf(p) >= 0; });
        if (overlap == null) continue;
        if (a.teacher && b.teacher && a.teacher.trim().toLowerCase() === b.teacher.trim().toLowerCase()) {
          var kt = "T|" + a.day + "|" + overlap + "|" + a.id + "|" + b.id;
          if (!seen[kt]) { seen[kt] = 1; conflicts.push("Bentrok Guru: " + a.teacher + " pada " + a.day + " JP " + overlap + " (" + a.className + " & " + b.className + ")"); }
        }
        if (a.className && b.className && a.className.trim().toLowerCase() === b.className.trim().toLowerCase()) {
          var kc = "C|" + a.day + "|" + overlap + "|" + a.id + "|" + b.id;
          if (!seen[kc]) { seen[kc] = 1; conflicts.push("Bentrok Kelas: " + a.className + " pada " + a.day + " JP " + overlap + " (" + a.subject + " & " + b.subject + ")"); }
        }
        if (a.room && b.room && a.room.trim().toLowerCase() === b.room.trim().toLowerCase()) {
          var kr = "R|" + a.day + "|" + overlap + "|" + a.id + "|" + b.id;
          if (!seen[kr]) { seen[kr] = 1; conflicts.push("Bentrok Ruang: " + a.room + " pada " + a.day + " JP " + overlap + " (" + a.className + " & " + b.className + ")"); }
        }
      }
    }
    return conflicts;
  }

  function conflictsForCandidate(candidate, existing) {
    var pool = (existing || []).filter(function (x) { return x.id !== candidate.id; }).concat([candidate]);
    var conflicts = [];
    for (var i = 0; i < pool.length - 1; i++) {
      var other = pool[i];
      if (other.day !== candidate.day) continue;
      var rA = expandedWakaPeriods(other);
      var rB = expandedWakaPeriods(candidate);
      var overlap = rA.find(function (p) { return rB.indexOf(p) >= 0; });
      if (overlap == null) continue;
      if (other.teacher && candidate.teacher && other.teacher.trim().toLowerCase() === candidate.teacher.trim().toLowerCase()) {
        conflicts.push("Bentrok Guru: " + candidate.teacher + " (" + candidate.day + " JP " + overlap + " dengan " + other.className + ")");
      }
      if (other.className && candidate.className && other.className.trim().toLowerCase() === candidate.className.trim().toLowerCase()) {
        conflicts.push("Bentrok Kelas: " + candidate.className + " (" + candidate.day + " JP " + overlap + " dengan " + other.subject + ")");
      }
      if (other.room && candidate.room && other.room.trim().toLowerCase() === candidate.room.trim().toLowerCase()) {
        conflicts.push("Bentrok Ruang: " + candidate.room + " (" + candidate.day + " JP " + overlap + " dipakai " + other.className + ")");
      }
    }
    return conflicts;
  }

  function solveWakaTimetable(loads, keepLocked) {
    var wb = state.wakaBell || defaultWakaBell();
    var days = activeWakaDays(wb);
    var unav = state.wakaUnavailabilities || [];
    var placed = keepLocked ? (state.wakaSchedule || []).filter(function (e) { return !!e.locked; }).map(function (e) { return Object.assign({}, e); }) : [];

    var teacherTot = {};
    (loads || []).forEach(function (l) {
      var k = String(l.teacher || "").trim().toLowerCase();
      teacherTot[k] = (teacherTot[k] || 0) + Math.max(1, Number(l.totalJp) || 2);
    });

    var blocks = [];
    (loads || []).forEach(function (l) {
      if (!l.teacher || !l.subject || !l.className) return;
      var rem = Math.min(20, Math.max(1, Number(l.totalJp) || 2));
      var bSize = Math.min(4, Math.max(1, Number(l.blockSize) || 2));
      var tTot = teacherTot[l.teacher.trim().toLowerCase()] || rem;
      while (rem > 0) {
        var chunk = Math.min(bSize, rem);
        blocks.push({ load: l, jp: chunk, teacherTotal: tTot });
        rem -= chunk;
      }
    });

    blocks.sort(function (a, b) {
      if (b.jp !== a.jp) return b.jp - a.jp;
      if (b.teacherTotal !== a.teacherTotal) return b.teacherTotal - a.teacherTotal;
      return String(a.load.className).localeCompare(String(b.load.className));
    });

    function isUnavailable(teacher, day, pStart, jp) {
      var tLow = String(teacher || "").trim().toLowerCase();
      return unav.some(function (u) {
        if (String(u.teacher || "").trim().toLowerCase() !== tLow || u.day !== day) return false;
        var up = Number(u.period) || 0;
        return up === 0 || (up >= pStart && up <= pStart + jp - 1);
      });
    }

    function tryPlace(block, pool) {
      var best = null, bestScore = 1e9;
      days.forEach(function (d) {
        var maxP = maxPeriodsForDay(wb, d);
        var sameDay = pool.filter(function (e) {
          return e.day === d && e.className.toLowerCase() === block.load.className.trim().toLowerCase() && e.subject.toLowerCase() === block.load.subject.trim().toLowerCase();
        }).length;
        var tLoadDay = pool.filter(function (e) { return e.day === d && e.teacher.toLowerCase() === block.load.teacher.trim().toLowerCase(); })
          .reduce(function (acc, e) { return acc + (Number(e.jp) || 1); }, 0);
        var cLoadDay = pool.filter(function (e) { return e.day === d && e.className.toLowerCase() === block.load.className.trim().toLowerCase(); })
          .reduce(function (acc, e) { return acc + (Number(e.jp) || 1); }, 0);
        for (var p = 1; p <= maxP - block.jp + 1; p++) {
          if (isUnavailable(block.load.teacher, d, p, block.jp)) continue;
          var cand = {
            id: uid("auto"),
            day: d,
            period: p,
            jp: block.jp,
            teacher: block.load.teacher.trim(),
            subject: block.load.subject.trim(),
            className: block.load.className.trim(),
            room: (block.load.room || "").trim(),
            locked: false
          };
          if (conflictsForCandidate(cand, pool).length === 0) {
            var score = sameDay * 100 + tLoadDay * 8 + cLoadDay * 4 + p;
            if (score < bestScore) { bestScore = score; best = cand; }
          }
        }
      });
      return best;
    }

    var unplaced = [], placedCount = 0;
    blocks.forEach(function (b) {
      var slot = tryPlace(b, placed);
      if (slot) {
        placed.push(slot);
        placedCount++;
      } else {
        var repaired = false;
        for (var idx = 0; idx < placed.length; idx++) {
          var blk = placed[idx];
          if (blk.locked) continue;
          var without = placed.filter(function (_, k) { return k !== idx; });
          var candSlot = tryPlace(b, without);
          if (!candSlot) continue;
          var movedBlk = tryPlace({ load: { teacher: blk.teacher, subject: blk.subject, className: blk.className, room: blk.room }, jp: blk.jp, teacherTotal: blk.jp }, without.concat([candSlot]));
          if (movedBlk) {
            placed[idx] = Object.assign({}, movedBlk, { id: blk.id });
            placed.push(candSlot);
            placedCount++;
            repaired = true;
            break;
          }
        }
        if (!repaired) unplaced.push(b.load.subject + " (" + b.load.className + ", " + b.load.teacher + ", " + b.jp + " JP)");
      }
    });

    var dayOrd = { Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6 };
    placed.sort(function (a, b) {
      return (dayOrd[a.day] || 9) - (dayOrd[b.day] || 9) || Number(a.period) - Number(b.period) || String(a.className).localeCompare(String(b.className));
    });
    return { generatedEntries: placed, placedBlocks: placedCount, totalBlocks: blocks.length, unplacedLoads: unplaced };
  }

  function buildJtmSummaries() {
    var byTeacher = {};
    var staffByName = {};
    (state.staff || []).forEach(function (s) {
      if (s.name) staffByName[s.name.trim().toLowerCase()] = s;
    });
    (state.wakaSchedule || []).forEach(function (w) {
      if (!w.teacher) return;
      var k = w.teacher.trim().toLowerCase();
      if (!byTeacher[k]) {
        var meta = staffByName[k] || {};
        byTeacher[k] = { teacher: w.teacher.trim(), nip: meta.nip || "", phone: meta.phone || "", totalJp: 0, classes: [], subjects: [] };
      }
      byTeacher[k].totalJp += Number(w.jp) || 1;
      if (w.className && byTeacher[k].classes.indexOf(w.className) < 0) byTeacher[k].classes.push(w.className);
      if (w.subject && byTeacher[k].subjects.indexOf(w.subject) < 0) byTeacher[k].subjects.push(w.subject);
    });
    return Object.keys(byTeacher).map(function (k) {
      var item = byTeacher[k];
      item.classes.sort();
      item.subjects.sort();
      return item;
    }).sort(function (a, b) { return b.totalJp - a.totalJp; });
  }

  function findFreeTeachersForSlot(day, startPeriod, jpCount, excludeTeacher, targetSubject) {
    var endPeriod = Number(startPeriod) + Math.max(1, Number(jpCount) || 1) - 1;
    var busy = {};
    (state.wakaSchedule || []).forEach(function (w) {
      if (w.day !== day) return;
      var overlap = expandedWakaPeriods(w).some(function (p) { return p >= startPeriod && p <= endPeriod; });
      if (overlap && w.teacher) busy[w.teacher.trim().toLowerCase()] = true;
    });
    var roster = {};
    (state.staff || []).forEach(function (st) {
      if (st.name) roster[st.name.trim().toLowerCase()] = { teacher: st.name.trim(), phone: st.phone || "", subject: st.subject || "", role: st.role || "Guru" };
    });
    (state.wakaSchedule || []).forEach(function (w) {
      if (w.teacher) {
        var k = w.teacher.trim().toLowerCase();
        if (!roster[k]) roster[k] = { teacher: w.teacher.trim(), phone: "", subject: w.subject || "", role: "Guru Mapel" };
      }
    });
    var exclLow = String(excludeTeacher || "").trim().toLowerCase();
    var subLow = String(targetSubject || "").trim().toLowerCase();
    return Object.keys(roster)
      .filter(function (k) { return k !== exclLow && !busy[k]; })
      .map(function (k) {
        var r = roster[k];
        return {
          teacher: r.teacher,
          phone: r.phone,
          subject: r.subject,
          role: r.role,
          sameSubject: Boolean(subLow && r.subject.toLowerCase().indexOf(subLow) >= 0)
        };
      })
      .sort(function (a, b) {
        if (b.sameSubject !== a.sameSubject) return b.sameSubject ? 1 : -1;
        return a.teacher.localeCompare(b.teacher);
      });
  }

  function normalizeWakaDay(raw) {
    var v = String(raw || "").trim().toLowerCase();
    if (/^(sen|mon|1$)/.test(v) || v.indexOf("senin") >= 0 || v.indexOf("monday") >= 0) return "Senin";
    if (/^(sel|tue|2$)/.test(v) || v.indexOf("selasa") >= 0 || v.indexOf("tuesday") >= 0) return "Selasa";
    if (/^(rab|wed|3$)/.test(v) || v.indexOf("rabu") >= 0 || v.indexOf("wednesday") >= 0) return "Rabu";
    if (/^(kam|thu|4$)/.test(v) || v.indexOf("kamis") >= 0 || v.indexOf("thursday") >= 0) return "Kamis";
    if (/^(jum|fri|5$)/.test(v) || v.indexOf("jumat") >= 0 || v.indexOf("jum'at") >= 0 || v.indexOf("friday") >= 0) return "Jumat";
    if (/^(sab|sat|6$)/.test(v) || v.indexOf("sabtu") >= 0 || v.indexOf("saturday") >= 0) return "Sabtu";
    return null;
  }

  function parseWakaScheduleRows(rows) {
    if (!Array.isArray(rows) || !rows.length) return { entries: [], skipped: 0 };
    var first = rows[0].map(function (c) { return String(c || "").trim().toLowerCase(); });
    var hasHeader = first.some(function (h) { return /hari|day|guru|teacher|mapel|subject|kelas|class|jam|period/.test(h); });
    var colMap = { day: 0, period: 1, jp: 2, className: 3, subject: 4, teacher: 5, room: 6 };
    if (hasHeader) {
      var found = { day: -1, period: -1, jp: -1, className: -1, subject: -1, teacher: -1, room: -1 };
      first.forEach(function (h, i) {
        if (found.day < 0 && /(hari|day)/.test(h)) found.day = i;
        else if (found.period < 0 && /(jam|period|ke)/.test(h) && !/jumlah|jp/.test(h)) found.period = i;
        else if (found.jp < 0 && /(^jp$|jumlah|durasi|lessons)/.test(h)) found.jp = i;
        else if (found.className < 0 && /(kelas|class|rombel)/.test(h)) found.className = i;
        else if (found.subject < 0 && /(mapel|pelajaran|subject)/.test(h)) found.subject = i;
        else if (found.teacher < 0 && /(guru|pengampu|teacher)/.test(h)) found.teacher = i;
        else if (found.room < 0 && /(ruang|room|lab)/.test(h)) found.room = i;
      });
      if (found.day >= 0 && found.teacher >= 0) colMap = found;
    }
    var entries = [], skipped = 0;
    for (var r = hasHeader ? 1 : 0; r < rows.length; r++) {
      var row = rows[r];
      if (!row || row.every(function (c) { return !String(c || "").trim(); })) continue;
      var get = function (idx) { return idx >= 0 && row[idx] != null ? String(row[idx]).replace(/^"|"$/g, "").trim() : ""; };
      var day = normalizeWakaDay(get(colMap.day));
      var teacher = get(colMap.teacher);
      var className = get(colMap.className);
      var subject = get(colMap.subject);
      if (!day || !teacher || (!className && !subject)) { skipped++; continue; }
      var rawP = get(colMap.period) || "1";
      var nums = rawP.match(/\d+/g) || ["1"];
      var pStart = Math.min(12, Math.max(1, Number(nums[0]) || 1));
      var rawJp = Number(get(colMap.jp));
      var jp = rawJp > 0 ? Math.min(6, rawJp) : (nums.length >= 2 && Number(nums[1]) >= pStart ? Math.min(6, Number(nums[1]) - pStart + 1) : 1);
      entries.push({
        id: uid("imp"),
        day: day,
        period: pStart,
        jp: jp,
        className: className || "Umum",
        subject: subject || "Mata Pelajaran",
        teacher: teacher,
        room: get(colMap.room),
        locked: false
      });
    }
    return { entries: entries, skipped: skipped };
  }

  function parseWakaScheduleCsv(text) {
    var lines = String(text || "").split(/\r?\n/).filter(function (l) { return l.trim().length > 0; });
    if (!lines.length) return { entries: [], skipped: 0 };
    var sep = lines[0].indexOf("\t") >= 0 ? "\t" : (lines[0].indexOf(";") >= 0 ? ";" : ",");
    var rows = lines.map(function (ln) {
      var out = [], cur = "", inQ = false;
      for (var i = 0; i < ln.length; i++) {
        var ch = ln[i];
        if (ch === '"') { inQ = !inQ; continue; }
        if (ch === sep && !inQ) { out.push(cur.trim()); cur = ""; }
        else cur += ch;
      }
      out.push(cur.trim());
      return out;
    });
    return parseWakaScheduleRows(rows);
  }

  function sampleWakaCsvTemplate() {
    return "Hari;Jam;JP;Kelas;Mapel;Guru;Ruang\n" +
      "Senin;1;2;VII-A;IPA;Ilyas, S.Pd.;Lab IPA\n" +
      "Senin;3;2;VII-B;Bahasa Indonesia;Siti Aminah, S.Pd.;R. VII-B\n" +
      "Jumat;1;2;VII-A;KKA;Ilyas, S.Pd.;Lab Komputer\n";
  }

  async function readXlsxRowsFromArrayBuffer(buf) {
    var u8 = new Uint8Array(buf);
    var dv = new DataView(buf);
    var entries = {};
    var pos = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 65536); i--) {
      if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) { pos = i; break; }
    }
    if (pos < 0) throw new Error("Berkas bukan arsip ZIP/.xlsx yang valid.");
    var cdOffset = dv.getUint32(pos + 16, true);
    var totalEntries = dv.getUint16(pos + 10, true);
    var ptr = cdOffset;
    var dec = new TextDecoder("utf-8");
    for (var k = 0; k < totalEntries && ptr + 46 <= u8.length; k++) {
      if (dv.getUint32(ptr, true) !== 0x02014b50) break;
      var compMethod = dv.getUint16(ptr + 10, true);
      var compSize = dv.getUint32(ptr + 20, true);
      var nameLen = dv.getUint16(ptr + 28, true);
      var extraLen = dv.getUint16(ptr + 30, true);
      var cmtLen = dv.getUint16(ptr + 32, true);
      var lhOff = dv.getUint32(ptr + 42, true);
      var name = dec.decode(u8.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + cmtLen;
      var lhNameLen = dv.getUint16(lhOff + 26, true);
      var lhExtraLen = dv.getUint16(lhOff + 28, true);
      var dataStart = lhOff + 30 + lhNameLen + lhExtraLen;
      entries[name] = { method: compMethod, bytes: u8.subarray(dataStart, dataStart + compSize) };
    }
    async function extractText(entry) {
      if (!entry) return "";
      if (entry.method === 0) return dec.decode(entry.bytes);
      if (entry.method === 8) {
        if (typeof DecompressionStream !== "function") throw new Error("Browser ini belum mendukung dekompresi .xlsx langsung. Simpan sebagai .csv dari Excel/aSc Timetables lalu impor ulang.");
        var ds = new DecompressionStream("deflate-raw");
        var w = ds.writable.getWriter();
        w.write(entry.bytes);
        w.close();
        var ab = await new Response(ds.readable).arrayBuffer();
        return dec.decode(ab);
      }
      throw new Error("Metode kompresi ZIP (" + entry.method + ") tidak didukung.");
    }
    var sstXml = await extractText(entries["xl/sharedStrings.xml"]);
    var shared = [];
    if (sstXml) {
      var sis = sstXml.match(/<si[\s\S]*?<\/si>/g) || [];
      shared = sis.map(function (si) {
        return (si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || []).map(function (t) {
          return t.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
        }).join("");
      });
    }
    var sheetName = Object.keys(entries).filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/i.test(n); }).sort()[0];
    if (!sheetName) throw new Error("Worksheet tidak ditemukan dalam file .xlsx.");
    var shXml = await extractText(entries[sheetName]);
    var rowMatches = shXml.match(/<row[\s\S]*?<\/row>/g) || [];
    return rowMatches.map(function (rm) {
      var cells = [], cMatches = rm.match(/<c\b[\s\S]*?(?:<\/c>|\/>)/g) || [];
      cMatches.forEach(function (cm) {
        var refM = cm.match(/\br="([A-Z]+)\d+"/);
        var colIdx = cells.length;
        if (refM) {
          colIdx = 0;
          for (var ci = 0; ci < refM[1].length; ci++) colIdx = colIdx * 26 + (refM[1].charCodeAt(ci) - 64);
          colIdx -= 1;
        }
        var typeM = cm.match(/\bt="([^"]+)"/);
        var tp = typeM ? typeM[1] : "";
        var val = "";
        if (tp === "s") {
          var vm = cm.match(/<v>([^<]*)<\/v>/);
          val = vm ? (shared[Number(vm[1])] || "") : "";
        } else if (tp === "inlineStr") {
          var tm = cm.match(/<t[^>]*>([\s\S]*?)<\/t>/);
          val = tm ? tm[1] : "";
        } else {
          var vm2 = cm.match(/<v>([^<]*)<\/v>/);
          val = vm2 ? vm2[1] : "";
        }
        while (cells.length <= colIdx) cells.push("");
        cells[colIdx] = val.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'");
      });
      return cells;
    });
  }

  // Offline Native OpenXML Multi-Sheet .xlsx Builder (PKZIP Store Method 0)
  var CRC_TABLE = null;
  function crc32Bytes(u8) {
    if (!CRC_TABLE) {
      CRC_TABLE = new Uint32Array(256);
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        CRC_TABLE[n] = c >>> 0;
      }
    }
    var crc = 0xffffffff;
    for (var i = 0; i < u8.length; i++) crc = CRC_TABLE[(crc ^ u8[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function buildZipStoreBytes(files) {
    var enc = new TextEncoder();
    var locals = [], centrals = [], offset = 0;
    files.forEach(function (f) {
      var nb = enc.encode(f.name);
      var db = typeof f.content === "string" ? enc.encode(f.content) : f.content;
      var crc = crc32Bytes(db);
      var lh = new Uint8Array(30 + nb.length);
      var ldv = new DataView(lh.buffer);
      ldv.setUint32(0, 0x04034b50, true); ldv.setUint16(4, 20, true); ldv.setUint16(6, 0x0800, true);
      ldv.setUint16(8, 0, true); ldv.setUint16(10, 0, true); ldv.setUint16(12, 0x5421, true);
      ldv.setUint32(14, crc, true); ldv.setUint32(18, db.length, true); ldv.setUint32(22, db.length, true);
      ldv.setUint16(26, nb.length, true); ldv.setUint16(28, 0, true);
      lh.set(nb, 30);
      locals.push(lh, db);

      var ch = new Uint8Array(46 + nb.length);
      var cdv = new DataView(ch.buffer);
      cdv.setUint32(0, 0x02014b50, true); cdv.setUint16(4, 20, true); cdv.setUint16(6, 20, true);
      cdv.setUint16(8, 0x0800, true); cdv.setUint16(10, 0, true); cdv.setUint16(12, 0, true);
      cdv.setUint16(14, 0x5421, true); cdv.setUint32(16, crc, true); cdv.setUint32(20, db.length, true);
      cdv.setUint32(24, db.length, true); cdv.setUint16(28, nb.length, true);
      cdv.setUint32(42, offset, true);
      ch.set(nb, 46);
      centrals.push(ch);
      offset += lh.length + db.length;
    });
    var cdSize = centrals.reduce(function (a, b) { return a + b.length; }, 0);
    var eocd = new Uint8Array(22);
    var edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(8, files.length, true); edv.setUint16(10, files.length, true);
    edv.setUint32(12, cdSize, true); edv.setUint32(16, offset, true);
    var total = offset + cdSize + 22;
    var out = new Uint8Array(total), p = 0;
    locals.forEach(function (a) { out.set(a, p); p += a.length; });
    centrals.forEach(function (a) { out.set(a, p); p += a.length; });
    out.set(eocd, p);
    return out;
  }

  function xlsxCol(n) {
    var s = "";
    while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }

  function xlsxEsc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function buildWorksheetXml(title, rows, widths) {
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>' +
      (widths || [14, 10, 16, 22, 22, 22, 22]).map(function (w, i) {
        return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>';
      }).join("") +
      '</cols><sheetData>' +
      '<row r="1"><c r="A1" t="inlineStr" s="2"><is><t>' + xlsxEsc(title) + '</t></is></c></row>';
    rows.forEach(function (rVals, idx) {
      var rNum = idx + 3;
      var styleId = idx === 0 ? 1 : 3;
      xml += '<row r="' + rNum + '">';
      rVals.forEach(function (val, cIdx) {
        var ref = xlsxCol(cIdx + 1) + rNum;
        if (typeof val === "number" && isFinite(val) && idx > 0) {
          xml += '<c r="' + ref + '" s="' + styleId + '"><v>' + val + '</v></c>';
        } else {
          var txt = String(val == null ? "" : val);
          if (/^[=+\-@\t\r]/.test(txt)) txt = "'" + txt;
          xml += '<c r="' + ref + '" t="inlineStr" s="' + styleId + '"><is><t>' + xlsxEsc(txt) + '</t></is></c>';
        }
      });
      xml += '</row>';
    });
    return xml + '</sheetData></worksheet>';
  }

  function buildWakaXlsxBytes() {
    var sc = state.school || {};
    var schoolName = sc.schoolName || "SIM Sekolah";
    var wb = state.wakaBell || defaultWakaBell();
    var days = activeWakaDays(wb);
    var entries = state.wakaSchedule || [];
    var clsSet = {};
    (wb.classesList || []).forEach(function (c) { if (c) clsSet[c] = true; });
    entries.forEach(function (e) { if (e.className) clsSet[e.className] = true; });
    var classes = Object.keys(clsSet).sort();
    if (!classes.length) classes = ["VII-A"];
    var jtm = buildJtmSummaries();
    var teachers = jtm.map(function (t) { return t.teacher; });
    var cfg = state.wakaConfig || { minJtm: 24, maxJtm: 40 };

    // Sheet 1: Matriks Per Kelas
    var s1Rows = [["Hari", "Jam", "Waktu"].concat(classes)];
    days.forEach(function (d) {
      var maxP = maxPeriodsForDay(wb, d);
      var slots = bellSlotsForDay(wb, d);
      for (var p = 1; p <= maxP; p++) {
        var sl = slots.find(function (x) { return x.type === "PELAJARAN" && x.period === p; });
        var row = [d, "JP " + p, sl ? sl.timeRange : "-"];
        classes.forEach(function (cls) {
          var match = entries.find(function (e) {
            return e.day === d && e.className.toLowerCase() === cls.toLowerCase() && p >= Number(e.period) && p <= Number(e.period) + (Number(e.jp) || 1) - 1;
          });
          row.push(match ? (match.subject + " (" + match.teacher + (match.room ? " - " + match.room : "") + ")") : "-");
        });
        s1Rows.push(row);
      }
    });

    // Sheet 2: Matriks Per Guru
    var tHeaders = teachers.length ? teachers : [sc.teacherName || "Guru"];
    var s2Rows = [["Hari", "Jam", "Waktu"].concat(tHeaders)];
    days.forEach(function (d) {
      var maxP = maxPeriodsForDay(wb, d);
      var slots = bellSlotsForDay(wb, d);
      for (var p = 1; p <= maxP; p++) {
        var sl = slots.find(function (x) { return x.type === "PELAJARAN" && x.period === p; });
        var row = [d, "JP " + p, sl ? sl.timeRange : "-"];
        tHeaders.forEach(function (tName) {
          var match = entries.find(function (e) {
            return e.day === d && e.teacher.toLowerCase() === tName.toLowerCase() && p >= Number(e.period) && p <= Number(e.period) + (Number(e.jp) || 1) - 1;
          });
          row.push(match ? (match.className + " • " + match.subject + (match.room ? " [" + match.room + "]" : "")) : "-");
        });
        s2Rows.push(row);
      }
    });

    // Sheet 3: Rekap JTM Guru
    var s3Rows = [["No", "Nama Guru", "NIP", "Total JTM", "Status (" + cfg.minJtm + "-" + cfg.maxJtm + " JP)", "Kelas Diampu", "Mata Pelajaran"]];
    jtm.forEach(function (item, idx) {
      var stTxt = item.totalJp < cfg.minJtm ? "Kurang" : item.totalJp > cfg.maxJtm ? "Kelebihan" : "Ideal";
      s3Rows.push([idx + 1, item.teacher, item.nip || "-", item.totalJp, stTxt, item.classes.join(", "), item.subjects.join(", ")]);
    });

    // Sheet 4: Preset Bel
    var s4Rows = [["Preset Hari", "Waktu", "Kegiatan / Jam", "Jenis"]];
    [
      ["Senin–Kamis (Normal)", bellSlotsForPreset(wb, "normal")],
      ["Khusus Jumat", bellSlotsForPreset(wb, "jumat")],
      ["Khusus Sabtu", bellSlotsForPreset(wb, "sabtu")]
    ].concat(wb.ramadanEnabled ? [["Mode Ramadan", bellSlotsForPreset(wb, "ramadan")]] : []).forEach(function (pair) {
      pair[1].forEach(function (sl) { s4Rows.push([pair[0], sl.timeRange, sl.label, sl.type]); });
    });

    var sheets = [
      { name: "Matriks Per Kelas", xml: buildWorksheetXml("MATRIKS JADWAL PER KELAS — " + schoolName, s1Rows, [12, 8, 14].concat(classes.map(function () { return 24; }))) },
      { name: "Matriks Per Guru", xml: buildWorksheetXml("MATRIKS JADWAL PER GURU — " + schoolName, s2Rows, [12, 8, 14].concat(tHeaders.map(function () { return 24; }))) },
      { name: "Rekap JTM Guru", xml: buildWorksheetXml("REKAP BEBAN JTM GURU — " + schoolName, s3Rows, [6, 26, 20, 12, 18, 22, 24]) },
      { name: "Preset Bel", xml: buildWorksheetXml("STRUKTUR BEL PER HARI — " + schoolName, s4Rows, [22, 15, 26, 14]) }
    ];

    var contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") +
      '</Types>';

    var rootRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>';

    var wbXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      sheets.map(function (sh, i) { return '<sheet name="' + xlsxEsc(sh.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") +
      '</sheets></workbook>';

    var wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '</Relationships>';

    var stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="3"><font><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FF0D6E66"/><name val="Calibri"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0D6E66"/></patternFill></fill></fills>' +
      '<borders count="2"><border/><border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="4">' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
      '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>' +
      '</cellXfs></styleSheet>';

    var zipFiles = [
      { name: "[Content_Types].xml", content: contentTypes },
      { name: "_rels/.rels", content: rootRels },
      { name: "xl/workbook.xml", content: wbXml },
      { name: "xl/_rels/workbook.xml.rels", content: wbRels },
      { name: "xl/styles.xml", content: stylesXml }
    ].concat(sheets.map(function (sh, i) { return { name: "xl/worksheets/sheet" + (i + 1) + ".xml", content: sh.xml }; }));

    return buildZipStoreBytes(zipFiles);
  }

  function sanitizeDocFilename(raw, fallback) {
    var clean = String(raw || "").replace(/[\\/:*?"<>|]+/g, " ").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
    clean = clean.replace(/^[.\s_-]+|[.\s_-]+$/g, "");
    if (clean.length > 96) clean = clean.slice(0, 96).trim();
    return clean || (fallback || "Dokumen_Resmi");
  }

  function formatDownloadTimestamp(dt) {
    var d = dt instanceof Date ? dt : new Date();
    var hh = String(d.getHours()).padStart(2, "0");
    var mm = String(d.getMinutes()).padStart(2, "0");
    return formatIndoLongDate(d) + ", " + hh + "." + mm + " WIB";
  }

  function buildDocFooterHtml(leftText, dt) {
    var d = dt instanceof Date ? dt : new Date();
    var hh = String(d.getHours()).padStart(2, "0");
    var mm = String(d.getMinutes()).padStart(2, "0");
    var timeTag = hh + "." + mm + " WIB";
    return '<table class="doc-foot-tbl" style="width:100%;border:0;border-top:1px solid #cbd5e1;border-collapse:collapse;margin-top:14pt;font-size:8pt;color:#475569;page-break-inside:avoid;break-inside:avoid;">' +
      '<tr><td style="border:0;padding:6pt 6pt 0 0;text-align:left;vertical-align:top;">' + esc(leftText) + '</td>' +
      '<td id="simFootDateText" data-time="' + esc(timeTag) + '" style="border:0;padding:6pt 0 0 6pt;text-align:right;vertical-align:top;white-space:nowrap;">Diunduh/Dicetak: ' + esc(formatDownloadTimestamp(d)) + '</td></tr></table>';
  }

  function exportWakaXlsx() {
    var bytes = buildWakaXlsxBytes();
    var sc = state.school || {};
    var docName = sanitizeDocFilename("Jadwal Pelajaran dan JTM " + (sc.schoolName || "Sekolah") + " " + (sc.academicYear || "2026-2027"), "Jadwal_Pelajaran");
    downloadBlob(docName + ".xlsx", bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  }

  function computeDataHealth() {
    var issues = [];
    var seenNis = {}, seenNisn = {}, seenNip = {};
    state.students.forEach(function (s) {
      if (!s.className) issues.push({ sev: "WARN", cat: "Siswa", msg: s.name + " belum memiliki kelas." });
      if (!s.birthDate) issues.push({ sev: "WARN", cat: "Siswa", msg: s.name + " belum memiliki tanggal lahir (login Portal Ortu)." });
      if (s.nis) {
        if (seenNis[s.nis]) issues.push({ sev: "CRITICAL", cat: "Duplikat NIS", msg: "NIS " + s.nis + " dipakai oleh " + seenNis[s.nis] + " dan " + s.name });
        seenNis[s.nis] = s.name;
      }
      if (s.nisn) {
        if (seenNisn[s.nisn]) issues.push({ sev: "CRITICAL", cat: "Duplikat NISN", msg: "NISN " + s.nisn + " ganda pada " + seenNisn[s.nisn] + " & " + s.name });
        seenNisn[s.nisn] = s.name;
      }
    });
    state.staff.forEach(function (st) {
      if (!st.phone) issues.push({ sev: "WARN", cat: "GTK", msg: st.name + " belum memiliki nomor WhatsApp." });
      if (st.nip) {
        if (seenNip[st.nip]) issues.push({ sev: "CRITICAL", cat: "Duplikat NIP", msg: "NIP " + st.nip + " ganda pada " + seenNip[st.nip] + " & " + st.name });
        seenNip[st.nip] = st.name;
      }
    });
    detectScheduleConflicts(state.wakaSchedule).forEach(function (c) {
      issues.push({ sev: "CRITICAL", cat: "Jadwal Waka", msg: c });
    });
    var totalChecked = state.students.length + state.staff.length + state.grades.length + state.wakaSchedule.length;
    var crit = issues.filter(function (i) { return i.sev === "CRITICAL"; }).length;
    var warn = issues.filter(function (i) { return i.sev === "WARN"; }).length;
    var score = totalChecked === 0 ? 100 : Math.max(0, 100 - crit * 18 - warn * 5);
    return { totalChecked: totalChecked, critical: crit, warning: warn, score: score, issues: issues };
  }

  function computeAccreditation8Snp() {
    return [
      { code: "SNP-1", name: "Standar Isi", evidence: "Dokumen RPP+, CP/ATP, KKA", ready: Math.min(8, state.documents.length), target: 8 },
      { code: "SNP-2", name: "Standar Proses", evidence: "Jurnal Mengajar, Jadwal & Presensi", ready: Math.min(8, state.journals.length + state.wakaSchedule.length + (state.attendance.length > 0 ? 2 : 0)), target: 8 },
      { code: "SNP-3", name: "Standar Kompetensi Lulusan", evidence: "Jurnal 7 Kebiasaan & E-Poin BK", ready: Math.min(8, state.habits.length + state.bkPoints.length), target: 8 },
      { code: "SNP-4", name: "Standar Penilaian", evidence: "Buku Nilai KKTP, LJK & Bank Soal", ready: Math.min(10, state.grades.length + state.questions.length + state.ljkSessions.length), target: 10 },
      { code: "SNP-5", name: "Standar GTK / Tendik", evidence: "Direktori GTK & Pembagian Tugas", ready: Math.min(6, state.staff.length), target: 6 },
      { code: "SNP-6", name: "Standar Sarpras", evidence: "Data Sarpras & Buku Induk Siswa", ready: Math.min(8, state.sarpras.length + state.students.length), target: 8 },
      { code: "SNP-7", name: "Standar Pengelolaan", evidence: "Disposisi, Pengumuman & Arsip Tahun", ready: Math.min(6, state.dispositions.length + state.announcements.length + state.archives.length), target: 6 },
      { code: "SNP-8", name: "Standar Pembiayaan", evidence: "Buku Kas Umum (BOS / Komite)", ready: Math.min(6, state.financeEntries.length), target: 6 }
    ];
  }

  function formatRupiah(n) {
    var num = Number(n || 0);
    return "Rp " + num.toLocaleString("id-ID");
  }

  function terbilang(n) {
    var num = Math.floor(Math.abs(Number(n || 0)));
    if (num === 0) return "nol rupiah";
    var words = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
    function rec(x) {
      if (x < 12) return words[x];
      if (x < 20) return rec(x - 10) + " belas";
      if (x < 100) return rec(Math.floor(x / 10)) + " puluh" + (x % 10 ? " " + rec(x % 10) : "");
      if (x < 200) return "seratus" + (x - 100 ? " " + rec(x - 100) : "");
      if (x < 1000) return rec(Math.floor(x / 100)) + " ratus" + (x % 100 ? " " + rec(x % 100) : "");
      if (x < 2000) return "seribu" + (x - 1000 ? " " + rec(x - 1000) : "");
      if (x < 1000000) return rec(Math.floor(x / 1000)) + " ribu" + (x % 1000 ? " " + rec(x % 1000) : "");
      if (x < 1000000000) return rec(Math.floor(x / 1000000)) + " juta" + (x % 1000000 ? " " + rec(x % 1000000) : "");
      return rec(Math.floor(x / 1000000000)) + " miliar" + (x % 1000000000 ? " " + rec(x % 1000000000) : "");
    }
    return (rec(num) + " rupiah").replace(/\s+/g, " ").trim();
  }

  function buildStudentQrPayload(stu) {
    stu = stu || {};
    var nama = String(stu.name || "-").replace(/[|\r\n]+/g, " ").replace(/\s+/g, " ").trim() || "-";
    var kelas = String(stu.className || "-").replace(/[|\r\n]+/g, " ").replace(/\s+/g, " ").trim() || "-";
    return nama + " | " + kelas;
  }

  function buildStaffQrPayload(staff) {
    staff = staff || {};
    var nama = String(staff.name || "-").replace(/[|\r\n]+/g, " ").replace(/\s+/g, " ").trim() || "-";
    var nip = String(staff.nip || "").replace(/^\.+/, "").trim();
    var role = String(staff.role || "Guru").replace(/[|\r\n]+/g, " ").trim() || "Guru";
    if (nip && nip !== "-" && nip.replace(/\D/g, "").length >= 6) {
      return nama + " | " + nip;
    }
    return nama + " | " + role;
  }

  function parseStudentQrPayload(raw) {
    var s = String(raw || "").trim();
    var out = { nis: "", nisn: "", name: "", className: "", npsn: "", raw: s };
    if (!s) return out;
    // Format lama: SIMSEKOLAH|NIS:...|NISN:...|NAMA:...|KELAS:...|NPSN:...
    if (/(?:^|\|)(?:NIS|NISN|NAMA|KELAS|NPSN):/i.test(s)) {
      var mNis = s.match(/(?:^|\|)NIS:([^|]+)/i);
      var mNisn = s.match(/(?:^|\|)NISN:([^|]+)/i);
      var mNama = s.match(/(?:^|\|)NAMA:([^|]+)/i);
      var mKelas = s.match(/(?:^|\|)KELAS:([^|]+)/i);
      var mNpsn = s.match(/(?:^|\|)NPSN:([^|]+)/i);
      if (mNis) out.nis = mNis[1].trim() === "-" ? "" : mNis[1].trim();
      if (mNisn) out.nisn = mNisn[1].trim() === "-" ? "" : mNisn[1].trim();
      if (mNama) out.name = mNama[1].trim() === "-" ? "" : mNama[1].trim();
      if (mKelas) out.className = mKelas[1].trim() === "-" ? "" : mKelas[1].trim();
      if (mNpsn) out.npsn = mNpsn[1].trim() === "-" ? "" : mNpsn[1].trim();
      return out;
    }
    // Format baru sederhana: "Nama Lengkap | Kelas" (juga dukung baris baru atau " - " bila berujung kelas)
    var parts = s.split(/\s*\|\s*|\r?\n+/).map(function (p) { return p.trim(); }).filter(Boolean);
    if (parts.length >= 2) {
      out.name = parts[0] === "-" ? "" : parts[0];
      out.className = parts[1] === "-" ? "" : parts[1];
      return out;
    }
    var dashM = s.match(/^(.+?)\s+-\s+([A-Za-z0-9IVX]+(?:-[A-Za-z0-9]+)?)$/i);
    if (dashM) {
      out.name = dashM[1].trim();
      out.className = dashM[2].trim();
      return out;
    }
    return out;
  }

  function buildRealQrSvg(payload, px) {
    var size = px || 72;
    var txt = String(payload || "").trim();
    try {
      if (typeof global.qrcode === "function" && txt) {
        var qr = global.qrcode(0, "M");
        qr.addData(txt);
        qr.make();
        if (typeof qr.createSvgTag === "function") {
          return qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true })
            .replace(/fill="white"/gi, 'fill="#ffffff"')
            .replace(/<path /i, '<path fill="#000000" stroke="none" ')
            .replace("<svg ", '<svg shape-rendering="crispEdges" style="width:' + size + 'px;height:' + size + 'px;display:block;background:#ffffff;image-rendering:-webkit-optimize-contrast;image-rendering:crisp-edges;image-rendering:pixelated;" ');
        }
      }
    } catch (e) {}
    return buildQrMatrixSvg(txt, size);
  }

  function buildQrMatrixSvg(seed, px) {
    var size = px || 76;
    var cells = 15;
    var hash = 2166136261;
    for (var i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = (hash * 16777619) >>> 0;
    }
    var rects = "";
    function isFinder(r, c) {
      return (r < 4 && c < 4) || (r < 4 && c >= cells - 4) || (r >= cells - 4 && c < 4);
    }
    for (var r = 0; r < cells; r++) {
      for (var c = 0; c < cells; c++) {
        var fill = false;
        if (isFinder(r, c)) {
          var lr = r >= cells - 4 ? r - (cells - 4) : r;
          var lc = c >= cells - 4 ? c - (cells - 4) : c;
          fill = lr === 0 || lr === 3 || lc === 0 || lc === 3 || ((lr === 1 || lr === 2) && (lc === 1 || lc === 2) && !(lr === 1 && lc === 2) ? true : (lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2));
        } else {
          var v = ((hash ^ (r * 31 + c * 17)) >>> ((r + c) % 16)) & 1;
          fill = v === 1;
        }
        if (fill) {
          rects += '<rect x="' + c + '" y="' + r + '" width="1" height="1" fill="#0f172a"/>';
        }
      }
    }
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + cells + ' ' + cells + '" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="' + cells + '" height="' + cells + '" fill="#ffffff"/>' + rects + '</svg>';
  }

  function formatIndoLongDate(dateObj) {
    var months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    var d = dateObj instanceof Date ? dateObj : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear();
  }

  function formatKopInstansi(explicitInst, schoolCity, address) {
    var exp = String(explicitInst || "").trim();
    if (exp) return exp.toUpperCase();
    var city = String(schoolCity || "").trim();
    if (!city) return "";
    if (/^(pemerintah|pemkab|pemkot)\b/i.test(city)) return city.toUpperCase();
    if (/^(kab\.?|kabupaten|kota)\b/i.test(city)) return ("PEMERINTAH " + city).toUpperCase();
    var addr = String(address || "");
    if (/\b(kab\.?|kabupaten)\b/i.test(addr)) return ("PEMERINTAH KABUPATEN " + city).toUpperCase();
    if (/\bkota\b/i.test(addr)) return ("PEMERINTAH KOTA " + city).toUpperCase();
    return ("PEMERINTAH " + city).toUpperCase();
  }

  function resolveStaffSubjects(staffRec) {
    if (!staffRec || typeof staffRec !== "object") return "-";
    var seen = {};
    var out = [];
    var addSubj = function (raw) {
      String(raw || "").split(/[,;/|]+/).forEach(function (part) {
        var clean = part.trim();
        if (!clean || clean === "-") return;
        var k = clean.toLowerCase();
        if (!seen[k]) { seen[k] = true; out.push(clean); }
      });
    };
    addSubj(staffRec.subject);
    var tName = String(staffRec.name || "").trim().toLowerCase();
    if (tName) {
      (state.wakaSchedule || []).forEach(function (sl) {
        if (String(sl.teacher || "").trim().toLowerCase() === tName && sl.subject) addSubj(sl.subject);
      });
      (state.wakaLoads || []).forEach(function (ld) {
        if (String(ld.teacher || "").trim().toLowerCase() === tName && ld.subject) addSubj(ld.subject);
      });
    }
    return out.length ? out.join(", ") : "-";
  }

  function computeKtpCardLayout(paper, landscape) {
    var p = String(paper || "A4").toUpperCase() === "F4" ? "F4" : "A4";
    var isLand = Boolean(landscape);
    var baseW = p === "F4" ? 215 : 210;
    var baseH = p === "F4" ? 330 : 297;
    var pageW = isLand ? baseH : baseW;
    var pageH = isLand ? baseW : baseH;
    var cardW = 85.6;
    var cardH = 53.98;
    var cols = 2;
    var marginX = 8;
    var marginY = 8;
    var sheetHeadH = 6;
    var gapX = 4;
    var gapY = 3.5;
    var usableH = pageH - (marginY * 2) - sheetHeadH;
    var rows = Math.max(1, Math.floor((usableH + gapY) / (cardH + gapY)));
    return {
      paper: p,
      landscape: isLand,
      pageW: pageW,
      pageH: pageH,
      pageSizeCss: p === "F4" ? (isLand ? "330mm 215mm" : "215mm 330mm") : ("A4 " + (isLand ? "landscape" : "portrait")),
      cardW: cardW,
      cardH: cardH,
      cols: cols,
      rows: rows,
      perPage: cols * rows,
      marginX: marginX,
      marginY: marginY,
      sheetHeadH: sheetHeadH,
      gapX: gapX,
      gapY: gapY
    };
  }

  function buildGtkKtpCardsPrintHtml(staffList, opts) {
    opts = opts || {};
    var sc = state.school || {};
    var lCfg = Object.assign({}, state.letterSettings || {});
    var schoolName = sc.schoolName || "SMP NEGERI 1 GONDANG";
    var npsn = sc.npsn || "-";
    var addr = sc.address || "";
    var kopInst = String(formatKopInstansi(lCfg.instansiInduk, sc.schoolCity, addr) || "").trim();
    var kopDin = String(lCfg.bidangDinas || "DINAS PENDIDIKAN").trim();
    var pName = sc.principalName || "Kepala Sekolah";
    var acadYear = sc.academicYear || "2026/2027";
    var list = Array.isArray(staffList) ? staffList : [];
    var layout = computeKtpCardLayout(opts.paper || "A4", opts.landscape);
    var cutMarks = opts.cutMarks !== false;
    var logoData = null, kabLogoData = null;
    try { logoData = localStorage.getItem(SCHOOL_LOGO_KEY); } catch (e) {}
    try { kabLogoData = localStorage.getItem(SCHOOL_KAB_LOGO_KEY); } catch (e) {}
    var leftKopSrc = (kabLogoData && /^data:image\//i.test(kabLogoData)) ? kabLogoData : "assets/logo-kab.png";
    var rightKopSrc = (logoData && /^data:image\//i.test(logoData)) ? logoData : "assets/logo-sekolah.png";
    var baseHref = "";
    try {
      if (typeof location !== "undefined" && /^https?:/i.test(location.protocol || "")) {
        baseHref = location.origin + String(location.pathname || "/").replace(/[^/]+$/, "");
      }
    } catch (e) {}
    var totalPages = Math.max(1, Math.ceil(list.length / layout.perPage));
    var cardItems = list.map(function (g) {
      var cleanNip = String(g.nip || "-").replace(/^\.+/, "").trim() || "-";
      var mapel = resolveStaffSubjects(g);
      var waliTxt = (g.classWali && g.classWali !== "-") ? (" • Wali " + g.classWali) : "";
      var qrPayload = buildStaffQrPayload(g);
      return '<div class="ktp-card' + (cutMarks ? ' has-cut' : '') + '">' +
        '<div class="ktp-kop">' +
          '<img class="ktp-logo" src="' + esc(leftKopSrc) + '" alt="Logo Kab" onerror="this.style.visibility=\'hidden\'" />' +
          '<div class="ktp-kop-txt">' +
            (kopInst ? '<div class="ktp-inst">' + esc(kopInst) + '</div>' : '') +
            '<div class="ktp-din">' + esc(kopDin) + '</div>' +
            '<div class="ktp-sch">' + esc(schoolName) + '</div>' +
            '<div class="ktp-addr">NPSN: ' + esc(npsn) + (addr ? ' • ' + esc(addr.slice(0, 48)) : '') + '</div>' +
          '</div>' +
          '<img class="ktp-logo" src="' + esc(rightKopSrc) + '" alt="Logo Sekolah" onerror="this.style.visibility=\'hidden\'" />' +
        '</div>' +
        '<div class="ktp-band">KARTU PEGAWAI / GTK &bull; TP ' + esc(acadYear) + '</div>' +
        '<div class="ktp-body">' +
          '<div class="ktp-info">' +
            '<div class="ktp-name">' + esc(g.name || "-") + '</div>' +
            '<div class="ktp-meta"><span class="k">NIP</span><span>: ' + esc(cleanNip) + '</span></div>' +
            '<div class="ktp-meta"><span class="k">Jabatan</span><span>: ' + esc((g.role || "Guru Mapel") + waliTxt) + '</span></div>' +
            '<div class="ktp-meta ktp-mapel"><span class="k">Mapel</span><span>: ' + esc(mapel) + '</span></div>' +
            (g.phone ? '<div class="ktp-meta"><span class="k">No. WA</span><span>: ' + esc(g.phone) + '</span></div>' : '') +
          '</div>' +
          '<div class="ktp-qr-wrap">' + buildRealQrSvg(qrPayload, 64) + '<div class="ktp-qr-cap">SCAN QR</div></div>' +
        '</div>' +
        '<div class="ktp-foot"><span>' + esc(sc.schoolCity || "Resmi") + ' • Berlaku Selama Menjabat</span><span>KS: ' + esc(pName) + '</span></div>' +
      '</div>';
    });

    function buildSheetsHtml(lay) {
      var pages = [];
      for (var p = 0; p < cardItems.length; p += lay.perPage) pages.push(cardItems.slice(p, p + lay.perPage));
      if (!pages.length) pages.push([]);
      return pages.map(function (chunk, pi) {
        return '<section class="ktp-sheet" data-page="' + (pi + 1) + '">' +
          '<div class="ktp-sheet-head"><span>KARTU PEGAWAI / GTK &bull; ' + esc(schoolName) + ' &bull; Ukuran KTP 85,6 &times; 53,98 mm (2 Kolom &times; ' + lay.rows + ' Baris = ' + lay.perPage + '/Hal)</span><span>Halaman ' + (pi + 1) + '/' + pages.length + '</span></div>' +
          '<div class="ktp-grid">' + chunk.join("") + '</div>' +
        '</section>';
      }).join("");
    }

    var safeInit = JSON.stringify({ paper: layout.paper, landscape: layout.landscape, cutMarks: cutMarks, count: list.length });
    return '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8">' +
      (baseHref ? '<base href="' + esc(baseHref) + '">' : '') +
      '<title>Kartu Pegawai GTK — ' + esc(schoolName) + '</title>' +
      '<style id="ktpPageCss">@page{size:' + layout.pageSizeCss + ';margin:0}</style>' +
      '<style>' +
      '*{box-sizing:border-box}' +
      'body{margin:0;padding:0;font-family:"Plus Jakarta Sans",Arial,sans-serif;background:#e2e8f0;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.ktp-bar{position:sticky;top:0;z-index:20;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:10px 14px;background:#0f172a;color:#fff;font-size:12px;box-shadow:0 4px 16px rgba(0,0,0,0.22)}' +
      '.ktp-bar-grp{display:flex;flex-wrap:wrap;gap:6px;align-items:center}' +
      '.ktp-btn{border:1px solid #334155;background:#1e293b;color:#f8fafc;border-radius:7px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer}' +
      '.ktp-btn.is-on{background:#0d9488;border-color:#14b8a6;color:#fff}' +
      '.ktp-btn-print{background:#14b8a6;border-color:#2dd4bf;color:#042f2e;border-radius:7px;padding:7px 12px;font-size:12px;font-weight:800;cursor:pointer}' +
      '.ktp-stage{padding:14px;display:flex;flex-direction:column;align-items:center;gap:14px}' +
      '.ktp-sheet{width:' + layout.pageW + 'mm;min-height:' + layout.pageH + 'mm;height:' + layout.pageH + 'mm;background:#fff;padding:' + layout.marginY + 'mm ' + layout.marginX + 'mm;box-shadow:0 8px 26px rgba(15,23,42,0.16);overflow:hidden;page-break-after:always;break-after:page;display:flex;flex-direction:column;align-items:center}' +
      '.ktp-sheet:last-child{page-break-after:auto;break-after:auto}' +
      '.ktp-sheet-head{width:175.2mm;height:' + layout.sheetHeadH + 'mm;display:flex;justify-content:space-between;align-items:center;font-size:6.2pt;font-weight:700;color:#475569;border-bottom:0.25mm solid #cbd5e1;margin-bottom:1.5mm;padding-bottom:0.8mm}' +
      '.ktp-grid{display:grid;grid-template-columns:85.6mm 85.6mm;column-gap:' + layout.gapX + 'mm;row-gap:' + layout.gapY + 'mm;justify-content:center;align-content:start}' +
      '.ktp-card{width:85.6mm;height:53.98mm;border:0.35mm solid #0d6e66;border-radius:2.6mm;background:#fff;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;page-break-inside:avoid;break-inside:avoid}' +
      '.ktp-card.has-cut{outline:0.2mm dashed #94a3b8;outline-offset:0.6mm}' +
      '.ktp-kop{display:flex;align-items:center;justify-content:space-between;gap:1.5mm;padding:1.2mm 2mm 1mm;border-bottom:0.45mm double #0f172a;background:linear-gradient(180deg,#f8fafc 0%,#fff 100%)}' +
      '.ktp-logo{width:9.2mm;height:9.2mm;object-fit:contain;flex-shrink:0;display:block}' +
      '.ktp-kop-txt{flex:1;min-width:0;text-align:center;line-height:1.15}' +
      '.ktp-inst{font-size:4.4pt;font-weight:700;text-transform:uppercase;color:#334155;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.ktp-din{font-size:4.5pt;font-weight:700;text-transform:uppercase;color:#334155;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.ktp-sch{font-size:6.4pt;font-weight:800;text-transform:uppercase;color:#0d6e66;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.ktp-addr{font-size:4pt;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.ktp-band{background:#0d6e66;color:#fff;text-align:center;font-size:5.1pt;font-weight:800;letter-spacing:.06em;padding:0.75mm 2mm;text-transform:uppercase}' +
      '.ktp-body{flex:1;min-height:0;display:flex;align-items:center;justify-content:space-between;gap:2mm;padding:1.5mm 2.2mm 1mm}' +
      '.ktp-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:0.55mm;overflow:hidden}' +
      '.ktp-name{font-size:7.6pt;font-weight:800;color:#0f172a;line-height:1.16;margin-bottom:0.5mm;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
      '.ktp-meta{display:flex;gap:1mm;font-size:5.5pt;line-height:1.2;color:#1e293b}' +
      '.ktp-meta .k{width:11.2mm;flex-shrink:0;font-weight:700;color:#475569}' +
      '.ktp-meta span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.ktp-mapel span:last-child{color:#0d6e66;font-weight:800}' +
      '.ktp-qr-wrap{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1mm;border:0.25mm solid #cbd5e1;border-radius:1.2mm;background:#ffffff;flex-shrink:0}' +
      '.ktp-qr-wrap svg{width:17mm;height:17mm;display:block;background:#ffffff;shape-rendering:crispEdges;image-rendering:pixelated}' +
      '.ktp-qr-cap{font-size:3.6pt;font-weight:800;color:#0d6e66;letter-spacing:.04em;margin-top:0.35mm}' +
      '.ktp-foot{display:flex;justify-content:space-between;align-items:center;padding:0.8mm 2.2mm;background:#f1f5f9;border-top:0.25mm solid #cbd5e1;font-size:4.1pt;font-weight:700;color:#334155}' +
      '.ktp-foot span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:48%}' +
      '@media print{body{background:#fff}.ktp-bar{display:none !important}.ktp-stage{padding:0;gap:0}.ktp-sheet{box-shadow:none;margin:0;border-radius:0}}' +
      '</style></head><body>' +
      '<div class="ktp-bar">' +
        '<div class="ktp-bar-grp">' +
          '<button type="button" class="ktp-btn' + (layout.paper === "A4" && !layout.landscape ? " is-on" : "") + '" data-mode="A4-P">A4 Portrait (8/hal)</button>' +
          '<button type="button" class="ktp-btn' + (layout.paper === "A4" && layout.landscape ? " is-on" : "") + '" data-mode="A4-L">A4 Landscape (6/hal)</button>' +
          '<button type="button" class="ktp-btn' + (layout.paper === "F4" && !layout.landscape ? " is-on" : "") + '" data-mode="F4-P">F4 Portrait (10/hal)</button>' +
          '<button type="button" class="ktp-btn' + (layout.paper === "F4" && layout.landscape ? " is-on" : "") + '" data-mode="F4-L">F4 Landscape (6/hal)</button>' +
          '<label style="display:inline-flex;align-items:center;gap:4px;margin-left:6px;cursor:pointer;"><input id="ktpCutChk" type="checkbox"' + (cutMarks ? " checked" : "") + '> Garis Potong</label>' +
        '</div>' +
        '<div class="ktp-bar-grp">' +
          '<span id="ktpSummaryLbl" style="color:#cbd5e1;">' + list.length + ' Kartu • ' + totalPages + ' Hal • ' + layout.perPage + '/Hal</span>' +
          '<button type="button" class="ktp-btn-print" onclick="window.print()">Cetak / PDF (Skala 100%)</button>' +
        '</div>' +
      '</div>' +
      '<div id="ktpStage" class="ktp-stage">' + buildSheetsHtml(layout) + '</div>' +
      '<script>(function(){' +
      'var st=' + safeInit + ';' +
      'var allCards=Array.prototype.slice.call(document.querySelectorAll(".ktp-card")).map(function(el){return el.outerHTML;});' +
      'var sch=' + JSON.stringify(schoolName) + ';' +
      'function layoutFor(paper,land){var bw=paper==="F4"?215:210,bh=paper==="F4"?330:297,pw=land?bh:bw,ph=land?bw:bh,usable=ph-16-6,rows=Math.max(1,Math.floor((usable+3.5)/57.48));return{paper:paper,land:land,pw:pw,ph:ph,rows:rows,per:rows*2,sz:paper==="F4"?(land?"330mm 215mm":"215mm 330mm"):("A4 "+(land?"landscape":"portrait"))};}' +
      'function render(){var l=layoutFor(st.paper,st.land);var pCss=document.getElementById("ktpPageCss");if(pCss)pCss.textContent="@page{size:"+l.sz+";margin:0}";var stage=document.getElementById("ktpStage");var pages=[];for(var i=0;i<allCards.length;i+=l.per)pages.push(allCards.slice(i,i+l.per));if(!pages.length)pages.push([]);stage.innerHTML=pages.map(function(ch,pi){var fixed=ch.map(function(c){return c.replace(/class="ktp-card(?:\\s+has-cut)?"/,"class=\\"ktp-card"+(st.cutMarks?" has-cut":"")+"\\"");});return "<section class=\\"ktp-sheet\\" style=\\"width:"+l.pw+"mm;min-height:"+l.ph+"mm;height:"+l.ph+"mm\\"><div class=\\"ktp-sheet-head\\"><span>KARTU PEGAWAI / GTK &bull; "+sch.replace(/</g,"&lt;")+" &bull; Ukuran KTP 85,6 &times; 53,98 mm (2 Kolom &times; "+l.rows+" Baris = "+l.per+"/Hal)</span><span>Halaman "+(pi+1)+"/"+pages.length+"</span></div><div class=\\"ktp-grid\\">"+fixed.join("")+"</div></section>";}).join("");document.getElementById("ktpSummaryLbl").textContent=allCards.length+" Kartu • "+pages.length+" Hal • "+l.per+"/Hal";document.querySelectorAll("[data-mode]").forEach(function(b){b.classList.toggle("is-on",b.getAttribute("data-mode")===(st.paper+"-"+(st.land?"L":"P")));});}' +
      'document.querySelectorAll("[data-mode]").forEach(function(b){b.addEventListener("click",function(){var parts=b.getAttribute("data-mode").split("-");st.paper=parts[0];st.land=parts[1]==="L";render();});});' +
      'var chk=document.getElementById("ktpCutChk");if(chk)chk.addEventListener("change",function(){st.cutMarks=chk.checked;render();});' +
      '})();<\/script>' +
      '</body></html>';
  }

  function computeStudentKtpLayout(paper, landscape, safeRows) {
    var p = String(paper || "A4").toUpperCase() === "F4" ? "F4" : "A4";
    var isLand = Boolean(landscape);
    var pageW = p === "F4" ? (isLand ? 330 : 215) : (isLand ? 297 : 210);
    var pageH = p === "F4" ? (isLand ? 215 : 330) : (isLand ? 210 : 297);
    var cardW = 85.6;
    var cardH = 53.98;
    var cols = isLand ? 3 : 2;
    var gapX = isLand ? 6 : 6;
    var marginX = Math.max(4, Number(((pageW - (cols * cardW) - ((cols - 1) * gapX)) / 2).toFixed(2)));
    var sheetHeadH = 4.5;
    var rows, gapY, marginY;
    if (!isLand && p === "A4") {
      if (safeRows === 4) {
        rows = 4; gapY = 6.0; marginY = 16.0;
      } else {
        // Presisi maksimum A4 Portrait: 2 kolom x 5 baris = 10 kartu ukuran KTP asli (85.6 x 53.98 mm)
        rows = 5; gapY = 2.2; marginY = 5.2;
      }
    } else if (!isLand && p === "F4") {
      rows = 5; gapY = 5.5; marginY = 13.0;
    } else {
      // A4 / F4 Landscape: 3 kolom x 3 baris = 9 kartu
      rows = 3; gapY = 5.5; marginY = 12.0;
    }
    return {
      paper: p,
      landscape: isLand,
      pageW: pageW,
      pageH: pageH,
      pageSizeCss: p === "F4" ? (isLand ? "330mm 215mm" : "215mm 330mm") : ("A4 " + (isLand ? "landscape" : "portrait")),
      cardW: cardW,
      cardH: cardH,
      cols: cols,
      rows: rows,
      perPage: cols * rows,
      marginX: marginX,
      marginY: marginY,
      sheetHeadH: sheetHeadH,
      gapX: gapX,
      gapY: gapY
    };
  }

  function buildStudentKtpCardsPrintHtml(studentList, opts) {
    opts = opts || {};
    var sc = state.school || {};
    var lCfg = Object.assign({}, state.letterSettings || {});
    var schoolName = sc.schoolName || "SMP NEGERI 1 GONDANG";
    var npsn = sc.npsn || "-";
    var addr = sc.address || "";
    var kopInst = String(formatKopInstansi(lCfg.instansiInduk, sc.schoolCity, addr) || "").trim();
    var kopDin = String(lCfg.bidangDinas || "DINAS PENDIDIKAN").trim();
    var pName = sc.principalName || "Kepala Sekolah";
    var acadYear = sc.academicYear || "2026/2027";
    var list = Array.isArray(studentList) ? studentList : [];
    var initMode = opts.mode || (opts.landscape ? "A4-L-3x3" : (opts.paper === "F4" ? "F4-P-2x5" : (opts.safeMargin ? "A4-P-2x4" : "A4-P-2x5")));
    var initPaper = initMode.indexOf("F4") === 0 ? "F4" : "A4";
    var initLand = initMode.indexOf("-L-") > -1;
    var initSafeRows = initMode === "A4-P-2x4" ? 4 : 0;
    var layout = computeStudentKtpLayout(initPaper, initLand, initSafeRows);
    var cutMarks = opts.cutMarks !== false;
    var titleSuffix = String(opts.titleSuffix || "").trim();
    var logoData = null, kabLogoData = null;
    try { logoData = localStorage.getItem(SCHOOL_LOGO_KEY); } catch (e) {}
    try { kabLogoData = localStorage.getItem(SCHOOL_KAB_LOGO_KEY); } catch (e) {}
    var leftKopSrc = (kabLogoData && /^data:image\//i.test(kabLogoData)) ? kabLogoData : "assets/logo-kab.png";
    var rightKopSrc = (logoData && /^data:image\//i.test(logoData)) ? logoData : "assets/logo-sekolah.png";
    var baseHref = "";
    try {
      if (typeof location !== "undefined" && /^https?:/i.test(location.protocol || "")) {
        baseHref = location.origin + String(location.pathname || "/").replace(/[^/]+$/, "");
      }
    } catch (e) {}
    var totalPages = Math.max(1, Math.ceil(list.length / layout.perPage));
    var cardItems = list.map(function (x) {
      var qrPayload = typeof buildStudentQrPayload === "function"
        ? buildStudentQrPayload(x)
        : ("SIMSEKOLAH|NIS:" + (x.nis || "-") + "|NISN:" + (x.nisn || "-") + "|NAMA:" + (x.name || "-") + "|KELAS:" + (x.className || "-") + "|NPSN:" + npsn);
      var qrSvg = typeof buildRealQrSvg === "function" ? buildRealQrSvg(qrPayload, 64) : buildQrMatrixSvg(qrPayload, 64);
      var initials = String(x.name || "?").trim().split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase() || "?";
      var photoHtml = x.faceThumb
        ? ('<img class="sktp-photo" src="' + esc(x.faceThumb) + '" alt="Foto" />')
        : ('<div class="sktp-photo sktp-init">' + esc(initials) + '</div>');
      return '<div class="sktp-card' + (cutMarks ? ' has-cut' : '') + '">' +
        '<div class="sktp-kop">' +
          '<img class="sktp-logo" src="' + esc(leftKopSrc) + '" alt="Logo Kab" onerror="this.style.visibility=\'hidden\'" />' +
          '<div class="sktp-kop-txt">' +
            (kopInst ? '<div class="sktp-inst">' + esc(kopInst) + '</div>' : '') +
            '<div class="sktp-din">' + esc(kopDin) + '</div>' +
            '<div class="sktp-sch">' + esc(schoolName) + '</div>' +
            '<div class="sktp-addr">NPSN: ' + esc(npsn) + (addr ? ' • ' + esc(addr.slice(0, 44)) : '') + '</div>' +
          '</div>' +
          '<img class="sktp-logo" src="' + esc(rightKopSrc) + '" alt="Logo Sekolah" onerror="this.style.visibility=\'hidden\'" />' +
        '</div>' +
        '<div class="sktp-band"><span>KARTU PELAJAR DIGITAL</span><span>TP ' + esc(acadYear) + '</span></div>' +
        '<div class="sktp-body">' +
          photoHtml +
          '<div class="sktp-info">' +
            '<div class="sktp-name">' + esc(x.name || "-") + '</div>' +
            '<div class="sktp-meta"><span class="k">NIS</span><span>: ' + esc(x.nis || "-") + '</span></div>' +
            '<div class="sktp-meta"><span class="k">NISN</span><span>: ' + esc(x.nisn || "-") + '</span></div>' +
            '<div class="sktp-meta sktp-cls"><span class="k">Kelas</span><span>: ' + esc(x.className || "-") + (x.gender ? ' (' + esc(x.gender) + ')' : '') + '</span></div>' +
          '</div>' +
          '<div class="sktp-qr-wrap">' + qrSvg + '<div class="sktp-qr-cap">SCAN ABSENSI</div></div>' +
        '</div>' +
        '<div class="sktp-foot"><span>' + esc(sc.schoolCity || "Resmi") + ' • Berlaku Selama Menjadi Siswa</span><span>KS: ' + esc(pName) + '</span></div>' +
      '</div>';
    });

    function buildSheetsHtml(lay) {
      var pages = [];
      for (var p = 0; p < cardItems.length; p += lay.perPage) pages.push(cardItems.slice(p, p + lay.perPage));
      if (!pages.length) pages.push([]);
      var headW = (lay.cols * lay.cardW + (lay.cols - 1) * lay.gapX).toFixed(2);
      return pages.map(function (chunk, pi) {
        return '<section class="sktp-sheet" data-page="' + (pi + 1) + '">' +
          '<div class="sktp-sheet-head" style="width:' + headW + 'mm"><span>KARTU PELAJAR QR' + (titleSuffix ? ' (' + esc(titleSuffix) + ')' : '') + ' &bull; ' + esc(schoolName) + ' &bull; Ukuran KTP 85,6 &times; 53,98 mm (' + lay.cols + '&times;' + lay.rows + ' = ' + lay.perPage + '/Hal)</span><span>Hal. ' + (pi + 1) + '/' + pages.length + '</span></div>' +
          '<div class="sktp-grid" style="grid-template-columns:repeat(' + lay.cols + ',85.6mm);column-gap:' + lay.gapX + 'mm;row-gap:' + lay.gapY + 'mm">' + chunk.join("") + '</div>' +
        '</section>';
      }).join("");
    }

    var safeInit = JSON.stringify({ mode: initMode, cutMarks: cutMarks, count: list.length, titleSuffix: titleSuffix });
    var headTitle = "Kartu Pelajar QR (KTP)" + (titleSuffix ? " " + titleSuffix : "") + " — " + schoolName;
    return '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8">' +
      (baseHref ? '<base href="' + esc(baseHref) + '">' : '') +
      '<title>' + esc(headTitle) + '</title>' +
      '<style id="sktpPageCss">@page{size:' + layout.pageSizeCss + ';margin:0}</style>' +
      '<style>' +
      '*{box-sizing:border-box;-webkit-print-color-adjust:exact !important;print-color-adjust:exact !important;color-adjust:exact !important}' +
      'body{margin:0;padding:0;font-family:"Plus Jakarta Sans",Arial,sans-serif;background:#e2e8f0;color:#0f172a}' +
      '.sktp-bar{position:sticky;top:0;z-index:20;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:10px 14px;background:#0f172a;color:#fff;font-size:12px;box-shadow:0 4px 16px rgba(0,0,0,0.22)}' +
      '.sktp-bar-grp{display:flex;flex-wrap:wrap;gap:6px;align-items:center}' +
      '.sktp-btn{border:1px solid #334155;background:#1e293b;color:#f8fafc;border-radius:7px;padding:6px 10px;font-size:11.5px;font-weight:700;cursor:pointer}' +
      '.sktp-btn.is-on{background:#0d9488;border-color:#14b8a6;color:#fff}' +
      '.sktp-btn-print{background:#14b8a6;border-color:#2dd4bf;color:#042f2e;border-radius:7px;padding:7px 12px;font-size:12px;font-weight:800;cursor:pointer}' +
      '.sktp-tip{background:#0c4a6e;color:#e0f2fe;font-size:11px;padding:6px 14px;text-align:center;font-weight:600}' +
      '.sktp-stage{padding:14px;display:flex;flex-direction:column;align-items:center;gap:14px}' +
      '.sktp-sheet{width:' + layout.pageW + 'mm;height:' + layout.pageH + 'mm;min-height:' + layout.pageH + 'mm;background:#fff;padding:' + layout.marginY + 'mm ' + layout.marginX + 'mm;box-shadow:0 8px 28px rgba(15,23,42,0.18);overflow:hidden;page-break-after:always;break-after:page;display:flex;flex-direction:column;align-items:center}' +
      '.sktp-sheet:last-child{page-break-after:auto;break-after:auto}' +
      '.sktp-sheet-head{height:' + layout.sheetHeadH + 'mm;display:flex;justify-content:space-between;align-items:center;font-size:6pt;font-weight:700;color:#475569;border-bottom:0.25mm solid #cbd5e1;margin-bottom:1.2mm;padding-bottom:0.6mm;flex-shrink:0}' +
      '.sktp-grid{display:grid;justify-content:center;align-content:start}' +
      '.sktp-card{width:85.6mm;height:53.98mm;border:0.35mm solid #0d6e66;border-radius:2.8mm;background:linear-gradient(180deg,#ffffff 0%,#f0fdfa 100%);overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;page-break-inside:avoid;break-inside:avoid;position:relative}' +
      '.sktp-card.has-cut{outline:0.2mm dashed #94a3b8;outline-offset:0.55mm}' +
      '.sktp-kop{display:flex;align-items:center;justify-content:space-between;gap:1.4mm;padding:1.1mm 2mm 0.9mm;border-bottom:0.45mm double #0f172a;background:#ffffff}' +
      '.sktp-logo{width:8.8mm;height:8.8mm;object-fit:contain;flex-shrink:0;display:block}' +
      '.sktp-kop-txt{flex:1;min-width:0;text-align:center;line-height:1.13}' +
      '.sktp-inst{font-size:4.2pt;font-weight:700;text-transform:uppercase;color:#334155;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.sktp-din{font-size:4.3pt;font-weight:700;text-transform:uppercase;color:#334155;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.sktp-sch{font-size:6.2pt;font-weight:800;text-transform:uppercase;color:#0d6e66;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.sktp-addr{font-size:3.8pt;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.sktp-band{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(90deg,#0d6e66 0%,#0284c7 100%);color:#fff;font-size:4.9pt;font-weight:800;letter-spacing:.05em;padding:0.75mm 2.2mm;text-transform:uppercase}' +
      '.sktp-body{flex:1;min-height:0;display:flex;align-items:center;justify-content:space-between;gap:2mm;padding:1.4mm 2.1mm 1mm}' +
      '.sktp-photo{width:15.5mm;height:19.5mm;border-radius:1.6mm;object-fit:cover;border:0.35mm solid #0d6e66;flex-shrink:0;display:block;background:#fff}' +
      '.sktp-init{display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#0d6e66 0%,#0284c7 100%);color:#fff;font-weight:800;font-size:10.5pt;letter-spacing:.04em}' +
      '.sktp-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:0.55mm;overflow:hidden}' +
      '.sktp-name{font-size:7.1pt;font-weight:800;color:#0f172a;line-height:1.15;margin-bottom:0.45mm;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-transform:uppercase}' +
      '.sktp-meta{display:flex;gap:0.8mm;font-size:5.4pt;line-height:1.22;color:#1e293b}' +
      '.sktp-meta .k{width:8.6mm;flex-shrink:0;font-weight:700;color:#475569}' +
      '.sktp-meta span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.sktp-cls span:last-child{color:#0d6e66;font-weight:800}' +
      '.sktp-qr-wrap{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1mm;border:0.25mm solid #cbd5e1;border-radius:1.2mm;background:#ffffff;flex-shrink:0}' +
      '.sktp-qr-wrap svg{width:17mm;height:17mm;display:block;background:#ffffff;shape-rendering:crispEdges;image-rendering:pixelated}' +
      '.sktp-qr-cap{font-size:3.5pt;font-weight:800;color:#0d6e66;letter-spacing:.04em;margin-top:0.3mm}' +
      '.sktp-foot{display:flex;justify-content:space-between;align-items:center;padding:0.75mm 2.1mm;background:#e2f5f2;border-top:0.25mm solid #99f6e4;font-size:3.9pt;font-weight:700;color:#0f172a}' +
      '.sktp-foot span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:49%}' +
      '@media print{html,body{width:auto !important;background:#fff !important;margin:0 !important;padding:0 !important}.sktp-bar,.sktp-tip{display:none !important}.sktp-stage{padding:0 !important;gap:0 !important;display:block !important}.sktp-sheet{box-shadow:none !important;margin:0 !important;border-radius:0 !important}}' +
      '</style></head><body>' +
      '<div class="sktp-bar">' +
        '<div class="sktp-bar-grp">' +
          '<button type="button" class="sktp-btn' + (initMode === "A4-P-2x5" ? " is-on" : "") + '" data-kmode="A4-P-2x5">A4 Portrait 2&times;5 (10/hal)</button>' +
          '<button type="button" class="sktp-btn' + (initMode === "A4-P-2x4" ? " is-on" : "") + '" data-kmode="A4-P-2x4">A4 Portrait 2&times;4 (8/hal Aman)</button>' +
          '<button type="button" class="sktp-btn' + (initMode === "F4-P-2x5" ? " is-on" : "") + '" data-kmode="F4-P-2x5">F4 Portrait 2&times;5 (10/hal)</button>' +
          '<button type="button" class="sktp-btn' + (initMode === "A4-L-3x3" ? " is-on" : "") + '" data-kmode="A4-L-3x3">A4 Landscape 3&times;3 (9/hal)</button>' +
          '<label style="display:inline-flex;align-items:center;gap:4px;margin-left:6px;cursor:pointer;"><input id="sktpCutChk" type="checkbox"' + (cutMarks ? " checked" : "") + '> Garis Potong</label>' +
        '</div>' +
        '<div class="sktp-bar-grp">' +
          '<span id="sktpSummaryLbl" style="color:#cbd5e1;">' + list.length + ' Kartu KTP &bull; ' + totalPages + ' Hal &bull; ' + layout.perPage + '/Hal</span>' +
          '<button type="button" class="sktp-btn-print" onclick="window.print()">Cetak / Simpan PDF (Skala 100%)</button>' +
        '</div>' +
      '</div>' +
      '<div class="sktp-tip">Tips Presisi KTP (85,6 &times; 53,98 mm): Di jendela cetak, set <strong>Skala = 100% / Ukuran Asli</strong>, <strong>Margin = Tidak Ada / None</strong>, dan centang <strong>Grafis Latar Belakang (Background Graphics)</strong> agar hasil cetak 100% sama persis tampilan kartu.</div>' +
      '<div id="sktpStage" class="sktp-stage">' + buildSheetsHtml(layout) + '</div>' +
      '<script>(function(){' +
      'var st=' + safeInit + ';' +
      'var allCards=Array.prototype.slice.call(document.querySelectorAll(".sktp-card")).map(function(el){return el.outerHTML;});' +
      'var sch=' + JSON.stringify(schoolName) + ';' +
      'function layFor(mode){var p=mode.indexOf("F4")===0?"F4":"A4";var land=mode.indexOf("-L-")>-1;var pw=p==="F4"?(land?330:215):(land?297:210);var ph=p==="F4"?(land?215:330):(land?210:297);var cols=land?3:2;var gx=6;var mx=Math.max(4,Number(((pw-cols*85.6-(cols-1)*gx)/2).toFixed(2)));var rows=5,gy=2.2,my=5.2;if(mode==="A4-P-2x4"){rows=4;gy=6.0;my=16.0;}else if(mode==="F4-P-2x5"){rows=5;gy=5.5;my=13.0;}else if(land){rows=3;gy=5.5;my=12.0;}return{p:p,land:land,pw:pw,ph:ph,cols:cols,rows:rows,per:cols*rows,gx:gx,gy:gy,mx:mx,my:my,sz:p==="F4"?(land?"330mm 215mm":"215mm 330mm"):("A4 "+(land?"landscape":"portrait"))};}' +
      'function render(){var l=layFor(st.mode);var pCss=document.getElementById("sktpPageCss");if(pCss)pCss.textContent="@page{size:"+l.sz+";margin:0}";var stage=document.getElementById("sktpStage");var pages=[];for(var i=0;i<allCards.length;i+=l.per)pages.push(allCards.slice(i,i+l.per));if(!pages.length)pages.push([]);var hw=(l.cols*85.6+(l.cols-1)*l.gx).toFixed(2);var sfx=st.titleSuffix?" ("+st.titleSuffix.replace(/</g,"&lt;")+")":"";stage.innerHTML=pages.map(function(ch,pi){var fixed=ch.map(function(c){return c.replace(/class="sktp-card(?:\\s+has-cut)?"/,"class=\\"sktp-card"+(st.cutMarks?" has-cut":"")+"\\"");});return "<section class=\\"sktp-sheet\\" style=\\"width:"+l.pw+"mm;height:"+l.ph+"mm;min-height:"+l.ph+"mm;padding:"+l.my+"mm "+l.mx+"mm\\"><div class=\\"sktp-sheet-head\\" style=\\"width:"+hw+"mm\\"><span>KARTU PELAJAR QR"+sfx+" &bull; "+sch.replace(/</g,"&lt;")+" &bull; Ukuran KTP 85,6 &times; 53,98 mm ("+l.cols+"&times;"+l.rows+" = "+l.per+"/Hal)</span><span>Hal. "+(pi+1)+"/"+pages.length+"</span></div><div class=\\"sktp-grid\\" style=\\"grid-template-columns:repeat("+l.cols+",85.6mm);column-gap:"+l.gx+"mm;row-gap:"+l.gy+"mm\\">"+fixed.join("")+"</div></section>";}).join("");document.getElementById("sktpSummaryLbl").textContent=allCards.length+" Kartu KTP • "+pages.length+" Hal • "+l.per+"/Hal";document.querySelectorAll("[data-kmode]").forEach(function(b){b.classList.toggle("is-on",b.getAttribute("data-kmode")===st.mode);});}' +
      'document.querySelectorAll("[data-kmode]").forEach(function(b){b.addEventListener("click",function(){st.mode=b.getAttribute("data-kmode");render();});});' +
      'var chk=document.getElementById("sktpCutChk");if(chk)chk.addEventListener("change",function(){st.cutMarks=chk.checked;render();});' +
      '})();<\/script>' +
      '</body></html>';
  }

  function openStudentCardsPrint(opts) {
    opts = opts || {};
    var stuList = Array.isArray(opts.students) ? opts.students : (state.students || []);
    if (!stuList.length) {
      if (global.SimUI && typeof global.SimUI.toast === "function") global.SimUI.toast("Data Kosong", "Belum ada data siswa untuk dicetak.", "INFO");
      return false;
    }
    var html = buildStudentKtpCardsPrintHtml(stuList, opts);
    var win = window.open("", "_blank", "width=1020,height=840");
    if (!win) {
      if (global.SimUI && typeof global.SimUI.toast === "function") global.SimUI.toast("Popup Diblokir", "Izinkan popup browser untuk membuka pratinjau cetak Kartu Pelajar ukuran KTP.", "INFO");
      return false;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    return true;
  }

  var MASTER_WEEKS_BRIDGE_KEY = "sim_master_effective_weeks_v1";

  function canManageMasterEffectiveWeeks(roleOpt) {
    var r = String(roleOpt || getActiveRole() || "").trim().toUpperCase();
    return r === "ADMIN" || r === "KEPSEK" || r === "KEPALA_SEKOLAH" || r === "WAKA" || r === "WAKA_AKADEMIK" || r === "WAKA_KURIKULUM" || r === "KURIKULUM";
  }

  function normalizeBlockedMap(raw) {
    var out = {};
    if (raw && typeof raw === "object") {
      Object.keys(raw).forEach(function (k) {
        var idx = parseInt(k, 10);
        if (!isNaN(idx) && idx >= 0 && idx < 30) {
          var v = String(raw[k] == null ? "" : raw[k]).trim();
          if (v !== "") out[String(idx)] = v;
        }
      });
    }
    return out;
  }

  function normalizeMasterEffectiveWeeks(raw, acadYearFallback) {
    var src = (raw && typeof raw === "object") ? raw : {};
    var gBlocked = normalizeBlockedMap(src.ganjil && src.ganjil.blocked);
    var nBlocked = normalizeBlockedMap(src.genap && src.genap.blocked);
    var gCnt = Math.max(0, 30 - Object.keys(gBlocked).length);
    var nCnt = Math.max(0, 30 - Object.keys(nBlocked).length);
    var byGrade = {};
    if (src.byGrade && typeof src.byGrade === "object") {
      ["VII", "VIII", "IX"].forEach(function (kl) {
        var g = src.byGrade[kl];
        if (!g || typeof g !== "object") return;
        var gb = normalizeBlockedMap(g.ganjil && g.ganjil.blocked);
        var nb = normalizeBlockedMap(g.genap && g.genap.blocked);
        byGrade[kl] = {
          ganjil: { blocked: gb, effectiveCount: Math.max(0, 30 - Object.keys(gb).length), totalSlots: 30 },
          genap: { blocked: nb, effectiveCount: Math.max(0, 30 - Object.keys(nb).length), totalSlots: 30 },
          updatedBy: String(g.updatedBy || ""),
          updatedAt: String(g.updatedAt || "")
        };
      });
    }
    var holDef = typeof src.holidayWeeks === "number" ? src.holidayWeeks : Math.max(0, 30 - gCnt);
    var totDef = typeof src.totalWeeks === "number" ? src.totalWeeks : 30;
    return {
      totalWeeks: totDef,
      holidayWeeks: holDef,
      jpPerWeek: Number(src.jpPerWeek) || 4,
      academicYear: String(src.academicYear || acadYearFallback || (state && state.school && state.school.academicYear) || "2026/2027"),
      version: Math.max(1, Number(src.version) || 1),
      locked: Boolean(src.locked),
      lockedByRole: String(src.lockedByRole || ""),
      updatedBy: String(src.updatedBy || ""),
      updatedAt: String(src.updatedAt || ""),
      ganjil: { blocked: gBlocked, effectiveCount: gCnt, totalSlots: 30 },
      genap: { blocked: nBlocked, effectiveCount: nCnt, totalSlots: 30 },
      byGrade: byGrade,
      prevSnapshot: src.prevSnapshot && typeof src.prevSnapshot === "object" ? src.prevSnapshot : null
    };
  }

  function syncEffectiveWeeksBridge(norm) {
    try {
      var copy = JSON.parse(JSON.stringify(norm));
      delete copy.prevSnapshot;
      localStorage.setItem(MASTER_WEEKS_BRIDGE_KEY, JSON.stringify(copy));
    } catch (e) {}
  }

  function getMasterEffectiveWeeks(opts) {
    opts = opts || {};
    var norm = normalizeMasterEffectiveWeeks(state && state.effectiveWeeks, state && state.school && state.school.academicYear);
    var k = String(opts.kelas || "").trim().toUpperCase();
    if (k && norm.byGrade && norm.byGrade[k]) {
      var ov = norm.byGrade[k];
      return Object.assign({}, norm, {
        scopeGrade: k,
        isGradeOverride: true,
        ganjil: ov.ganjil,
        genap: ov.genap,
        updatedBy: ov.updatedBy || norm.updatedBy,
        updatedAt: ov.updatedAt || norm.updatedAt
      });
    }
    return Object.assign({}, norm, { scopeGrade: "ALL", isGradeOverride: false });
  }

  function saveMasterEffectiveWeeks(patch, opts) {
    patch = patch || {};
    opts = opts || {};
    var role = String(opts.role || getActiveRole() || "GURU").toUpperCase();
    var actor = String(opts.actor || (state && state.auth && state.auth.activeUserName) || roleDisplayLabel(role) || role);
    var isPrivileged = canManageMasterEffectiveWeeks(role);
    var cur = normalizeMasterEffectiveWeeks(state && state.effectiveWeeks, state && state.school && state.school.academicYear);
    var targetGrade = String(opts.scopeGrade || "ALL").trim().toUpperCase();

    if (cur.locked && !isPrivileged && !opts.allowOverrideWhenLocked) {
      return { ok: false, locked: true, error: "Master Minggu Efektif sedang dikunci oleh " + (cur.lockedByRole || "Waka/Admin") + ". Perubahan disimpan sebagai catatan lokal dokumen saja." };
    }

    var prevSnap = JSON.parse(JSON.stringify(cur));
    delete prevSnap.prevSnapshot;

    var next = JSON.parse(JSON.stringify(cur));
    var nowIso = new Date().toISOString();
    if (targetGrade === "VII" || targetGrade === "VIII" || targetGrade === "IX") {
      if (!next.byGrade) next.byGrade = {};
      var gb = patch.ganjilBlocked !== undefined ? normalizeBlockedMap(patch.ganjilBlocked) : (next.byGrade[targetGrade] ? next.byGrade[targetGrade].ganjil.blocked : next.ganjil.blocked);
      var nb = patch.genapBlocked !== undefined ? normalizeBlockedMap(patch.genapBlocked) : (next.byGrade[targetGrade] ? next.byGrade[targetGrade].genap.blocked : next.genap.blocked);
      next.byGrade[targetGrade] = {
        ganjil: { blocked: gb, effectiveCount: Math.max(0, 30 - Object.keys(gb).length), totalSlots: 30 },
        genap: { blocked: nb, effectiveCount: Math.max(0, 30 - Object.keys(nb).length), totalSlots: 30 },
        updatedBy: actor,
        updatedAt: nowIso
      };
    } else {
      if (patch.ganjilBlocked !== undefined) {
        var gm = normalizeBlockedMap(patch.ganjilBlocked);
        next.ganjil = { blocked: gm, effectiveCount: Math.max(0, 30 - Object.keys(gm).length), totalSlots: 30 };
      }
      if (patch.genapBlocked !== undefined) {
        var nm = normalizeBlockedMap(patch.genapBlocked);
        next.genap = { blocked: nm, effectiveCount: Math.max(0, 30 - Object.keys(nm).length), totalSlots: 30 };
      }
      if (patch.clearGradeOverrides) next.byGrade = {};
      var activeIsGenap = String((state && state.school && state.school.semester) || "").toLowerCase().indexOf("genap") >= 0;
      var activeSem = activeIsGenap ? next.genap : next.ganjil;
      next.totalWeeks = 30;
      next.holidayWeeks = Math.max(0, 30 - activeSem.effectiveCount);
      if (typeof patch.totalWeeks === "number" && patch.totalWeeks > 0) next.totalWeeks = patch.totalWeeks;
      if (typeof patch.holidayWeeks === "number" && patch.holidayWeeks >= 0) next.holidayWeeks = patch.holidayWeeks;
    }
    if (patch.jpPerWeek !== undefined && Number(patch.jpPerWeek) > 0) next.jpPerWeek = Number(patch.jpPerWeek);
    next.version = (cur.version || 1) + 1;
    next.updatedBy = actor;
    next.updatedAt = nowIso;
    next.prevSnapshot = prevSnap;

    mutate(function (s) {
      s.effectiveWeeks = next;
    }, "Update Master Minggu Efektif (" + (targetGrade === "ALL" ? "Semua Tingkat" : ("Kelas " + targetGrade)) + " v" + next.version + ")");

    syncEffectiveWeeksBridge(next);
    try {
      if (typeof global.dispatchEvent === "function" && typeof global.CustomEvent === "function") {
        global.dispatchEvent(new global.CustomEvent("sim:effective-weeks-updated", { detail: next }));
      }
    } catch (e) {}
    return { ok: true, master: next, scopeGrade: targetGrade };
  }

  function undoMasterEffectiveWeeks() {
    var cur = normalizeMasterEffectiveWeeks(state && state.effectiveWeeks);
    if (!cur.prevSnapshot) return { ok: false, error: "Belum ada riwayat perubahan sebelumnya untuk diurungkan." };
    var restored = normalizeMasterEffectiveWeeks(cur.prevSnapshot);
    restored.version = (cur.version || 1) + 1;
    restored.prevSnapshot = null;
    restored.updatedAt = new Date().toISOString();
    restored.updatedBy = "Undo oleh " + roleDisplayLabel(getActiveRole());
    mutate(function (s) { s.effectiveWeeks = restored; }, "Urungkan Perubahan Master Minggu Efektif");
    syncEffectiveWeeksBridge(restored);
    try {
      if (typeof global.dispatchEvent === "function" && typeof global.CustomEvent === "function") {
        global.dispatchEvent(new global.CustomEvent("sim:effective-weeks-updated", { detail: restored }));
      }
    } catch (e) {}
    return { ok: true, master: restored };
  }

  function setMasterEffectiveWeeksLock(locked, opts) {
    opts = opts || {};
    var r = String(opts.role || getActiveRole() || "ADMIN").toUpperCase();
    if (!canManageMasterEffectiveWeeks(r)) {
      return { ok: false, error: "Kunci Master Minggu Efektif hanya untuk Admin, Kepala Sekolah, dan Waka Akademik." };
    }
    var cur = normalizeMasterEffectiveWeeks(state && state.effectiveWeeks);
    cur.locked = Boolean(locked);
    cur.lockedByRole = cur.locked ? roleDisplayLabel(r) : "";
    cur.version = (cur.version || 1) + 1;
    cur.updatedBy = roleDisplayLabel(r);
    cur.updatedAt = new Date().toISOString();
    mutate(function (s) { s.effectiveWeeks = cur; }, cur.locked ? "Kunci Master Minggu Efektif" : "Buka Kunci Master Minggu Efektif");
    syncEffectiveWeeksBridge(cur);
    return { ok: true, master: cur };
  }

  function applyKaldikJatimPreset(academicYearOpt, opts) {
    opts = opts || {};
    var yr = String(academicYearOpt || (state && state.school && state.school.academicYear) || "2026/2027").trim();
    var PPE = global.SimProtaPromesEngine;
    var preset = (PPE && typeof PPE.getKaldikJatimPreset === "function")
      ? PPE.getKaldikJatimPreset(yr)
      : {
          academicYear: "2026/2027",
          ganjil: { blocked: { "0": "L", "1": "L", "2": "MPLS", "15": "STS", "27": "SAS", "28": "L", "29": "L" } },
          genap: { blocked: { "0": "L", "11": "L", "27": "ASAT", "28": "L", "29": "L" } },
          holidays: [
            { date: "2026-07-13", title: "Hari Pertama Masuk Sekolah & MPLS TP 2026/2027", type: "MPLS", category: "Kaldik Jatim" },
            { date: "2026-08-17", title: "Libur Nasional HUT RI ke-81", type: "Libur", category: "Libur Nasional" },
            { date: "2026-12-21", title: "Libur Semester Ganjil (21–31 Des 2026)", type: "Libur", category: "Libur Kaldik Jatim" },
            { date: "2027-01-01", title: "Libur Tahun Baru 2027 Masehi", type: "Libur", category: "Libur Nasional" },
            { date: "2027-01-04", title: "Hari Pertama Masuk Sekolah Semester Genap", type: "Kegiatan", category: "Kaldik Jatim" },
            { date: "2027-03-08", title: "Libur Hari Suci Nyepi 1949", type: "Libur", category: "Libur Nasional" },
            { date: "2027-03-10", title: "Libur Hari Raya Idulfitri 1448 H (Hari 1)", type: "Libur", category: "Libur Nasional" },
            { date: "2027-05-17", title: "Libur Hari Raya Iduladha 1448 H", type: "Libur", category: "Libur Nasional" },
            { date: "2027-06-21", title: "Perkiraan Awal Libur Akhir Tahun Ajaran 2026/2027", type: "Libur", category: "Libur Kaldik Jatim" }
          ]
        };

    var saveRes = saveMasterEffectiveWeeks({
      ganjilBlocked: (preset.ganjil && preset.ganjil.blocked) || {},
      genapBlocked: (preset.genap && preset.genap.blocked) || {},
      jpPerWeek: opts.jpPerWeek
    }, {
      scopeGrade: opts.scopeGrade || "ALL",
      role: opts.role,
      actor: opts.actor || ("Preset Kaldik Jatim " + preset.academicYear)
    });

    if (!saveRes || !saveRes.ok) return saveRes;

    var addedAgendas = 0;
    if (opts.includeAgendas !== false && Array.isArray(preset.holidays) && preset.holidays.length) {
      mutate(function (s) {
        if (!Array.isArray(s.agendas)) s.agendas = [];
        var existingIds = {};
        s.agendas.forEach(function (a) { if (a && a.id) existingIds[a.id] = true; });
        preset.holidays.forEach(function (h) {
          if (!h || !h.date) return;
          var aid = "kaldik-jatim-" + h.date;
          if (existingIds[aid]) return;
          s.agendas.push({
            id: aid,
            date: h.date,
            title: h.title,
            type: h.type || "Libur",
            category: h.category || "Kaldik Jatim",
            audience: "ALL",
            priority: h.type === "Libur" ? "tinggi" : "normal",
            source: "KALDIK_JATIM_" + preset.academicYear,
            createdAt: new Date().toISOString()
          });
          existingIds[aid] = true;
          addedAgendas++;
        });
      }, "Impor " + addedAgendas + " Agenda Libur Resmi Kaldik Jatim " + preset.academicYear);
    }

    return {
      ok: true,
      master: saveRes.master,
      preset: preset,
      addedAgendas: addedAgendas
    };
  }

  function openGtkCardsPrint(opts) {
    opts = opts || {};
    var staffList = Array.isArray(opts.staff) ? opts.staff : (state.staff || []);
    if (!staffList.length) {
      if (global.SimUI && typeof global.SimUI.toast === "function") global.SimUI.toast("Data Kosong", "Belum ada data GTK untuk dicetak.", "INFO");
      return false;
    }
    var html = buildGtkKtpCardsPrintHtml(staffList, opts);
    var win = window.open("", "_blank", "width=1020,height=820");
    if (!win) {
      if (global.SimUI && typeof global.SimUI.toast === "function") global.SimUI.toast("Popup Diblokir", "Izinkan popup browser untuk membuka pratinjau cetak Kartu Pegawai.", "INFO");
      return false;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    return true;
  }

  var DOC_SIGN_PREFS_KEY = "sim_doc_sign_prefs_v1";
  function getDocSignPrefs(defaultCity) {
    var defC = String(defaultCity || ((state && state.school && state.school.schoolCity) || "")).trim();
    var defD = todayIso();
    try {
      var raw = localStorage.getItem(DOC_SIGN_PREFS_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === "object") {
          return {
            city: o.city !== undefined ? String(o.city).trim() : defC,
            dateIso: (o.dateIso && /^\d{4}-\d{2}-\d{2}$/.test(o.dateIso)) ? o.dateIso : defD
          };
        }
      }
    } catch (e) {}
    return { city: defC, dateIso: defD };
  }
  function setDocSignPrefs(city, dateIso) {
    try {
      localStorage.setItem(DOC_SIGN_PREFS_KEY, JSON.stringify({
        city: String(city || "").trim(),
        dateIso: String(dateIso || todayIso()).trim()
      }));
    } catch (e) {}
  }

  function openPrintReport(opts) {
    opts = opts || {};
    var sc = state.school || {};
    var schoolName = sc.schoolName || "SMPN 1 GONDANG KAB. MOJOKERTO";
    var npsn = sc.npsn || "-";
    var addr = sc.address || "Jalan Raya Karangkuten, Kec. Gondang, Kab. Mojokerto";
    var lCfg = Object.assign({}, (state.letterSettings || {}));
    var kopInst = String(opts.kopInstansi !== undefined ? opts.kopInstansi : formatKopInstansi(lCfg.instansiInduk, sc.schoolCity, addr)).trim();
    var kopDin = String(opts.kopDinas !== undefined ? opts.kopDinas : (lCfg.bidangDinas || "")).trim();
    var kopExtras = [];
    if (lCfg.postalCode) kopExtras.push("Kode Pos " + lCfg.postalCode);
    if (lCfg.phone) kopExtras.push("Telp. " + lCfg.phone);
    if (lCfg.email) kopExtras.push("Pos-el: " + lCfg.email);
    if (lCfg.website) kopExtras.push(lCfg.website);
    var tName = sc.teacherName || "Ilyas, S.Pd.";
    var tNip = sc.teacherNip || "-";
    var pName = sc.principalName || "Subai, S.Pd.";
    var pNip = sc.principalNip || "-";
    var signPrefs = getDocSignPrefs(sc.schoolCity || "");
    var rawCity = (opts.cityPrefix !== undefined ? String(opts.cityPrefix).trim() : signPrefs.city);
    var cityLabel = rawCity ? (rawCity + ", ") : "";
    var defaultPrintIso = opts.defaultDateIso || signPrefs.dateIso || todayIso();
    var dateDisplay = opts.dateText || formatIndoLongDate(new Date(defaultPrintIso + "T12:00:00"));
    var initPaper = String(opts.paper || "A4").toUpperCase() === "F4" ? "F4" : "A4";
    var initLand = Boolean(opts.landscape);
    var initMode = initPaper + "-" + (initLand ? "L" : "P");
    var initPageSize = initPaper === "F4" ? (initLand ? "330mm 215mm" : "215mm 330mm") : ("A4 " + (initLand ? "landscape" : "portrait"));
    var initWrapMax = initPaper === "F4" ? (initLand ? "330mm" : "215mm") : (initLand ? "297mm" : "210mm");
    var logoData = null;
    var kabLogoData = null;
    try { logoData = localStorage.getItem(SCHOOL_LOGO_KEY); } catch (e) {}
    try { kabLogoData = localStorage.getItem(SCHOOL_KAB_LOGO_KEY); } catch (e) {}
    var leftKopSrc = (kabLogoData && /^data:image\//i.test(kabLogoData)) ? kabLogoData : "assets/logo-kab.png";
    var rightKopSrc = (logoData && /^data:image\//i.test(logoData)) ? logoData : "assets/logo-sekolah.png";
    var appCreditTitle = sc.schoolName ? ("SIM " + sc.schoolName + " Pro") : "SIM Sekolah Pro";
    var year = new Date().getFullYear();
    var apprRec = opts.approvalKey ? getApprovalStatus(opts.approvalKey) : null;
    var apprLine = (apprRec && apprRec.approved)
      ? ('<br><strong style="color:#0d6e66;">&#10003; Disahkan Kepala Sekolah:</strong> ' + esc(apprRec.by || pName) + ' (' + esc(apprRec.date || '') + ') &bull; Kode: <code>' + esc(apprRec.code || '-') + '</code>')
      : '';
    var qrPayload = opts.qrPayload || ("SIMSEKOLAH|DOK:" + (opts.docType || "RESMI") + "|NPSN:" + npsn + "|TA:" + (sc.academicYear || "2026/2027") + (apprRec && apprRec.code ? ("|SAH:" + apprRec.code) : ""));
    var wm = opts.watermarkText || schoolName;
    var metaHtml = "";
    if (Array.isArray(opts.metaRows) && opts.metaRows.length) {
      metaHtml = '<table class="meta-tbl"><tbody>' + opts.metaRows.map(function (row) {
        return "<tr><th>" + esc(row[0]) + "</th><td>" + esc(row[1]) + "</td></tr>";
      }).join("") + "</tbody></table>";
    }
    var win = window.open("", "_blank", "width=980,height=800");
    if (!win) {
      if (global.SimUI && typeof global.SimUI.toast === "function") global.SimUI.toast("Popup Diblokir", "Izinkan popup browser untuk membuka pratinjau cetak PDF.", "INFO");
      return;
    }
    var docTitleClean = sanitizeDocFilename(opts.title || opts.docType || "Dokumen Resmi", "Dokumen_Resmi");
    var docHtml = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(docTitleClean) + '</title>' +
      '<style id="simPrintPageCss">@page{size:' + initPageSize + ';margin:14mm}</style>' +
      '<style>' +
      '*{box-sizing:border-box}' +
      'body{margin:0;padding:12px;font-family:"Plus Jakarta Sans",Arial,sans-serif;color:#0f172a;font-size:11pt;line-height:1.48;background:#f1f5f9}' +
      '.wm{position:fixed;top:46%;left:50%;transform:translate(-50%,-50%) rotate(-28deg);font-size:40pt;font-weight:800;color:rgba(15,23,42,0.045);white-space:nowrap;pointer-events:none;z-index:0}' +
      '.wrap{position:relative;z-index:1;max-width:' + initWrapMax + ';margin:0 auto;background:#fff;padding:14mm;border-radius:8px;box-shadow:0 4px 20px rgba(15,23,42,0.08)}' +
      '.kop{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:3px double #0f172a;padding-bottom:10px;margin-bottom:14px}' +
      '.kop-logo{width:76px;height:66px;display:flex;align-items:center;justify-content:center;flex-shrink:0}' +
      '.kop-logo img{width:64px;height:64px;max-width:64px;max-height:64px;object-fit:contain;display:block}' +
      '.kop-txt{flex:1;text-align:center;min-width:0;padding:0 6px;line-height:1.28}' +
      '.kop-inst{font-size:10.5pt;font-weight:700;text-transform:uppercase;color:#1e293b;letter-spacing:.03em}' +
      '.kop-din{font-size:11pt;font-weight:700;text-transform:uppercase;color:#1e293b;letter-spacing:.03em}' +
      '.kop-txt h1{font-size:14.5pt;font-weight:800;margin:2px 0 0;text-transform:uppercase;color:#0d6e66;letter-spacing:.02em;line-height:1.2}' +
      '.kop-txt p{font-size:9pt;margin:3px 0 0;color:#334155;line-height:1.35}' +
      '.doc-title{text-align:center;margin:10px 0 12px}' +
      '.doc-title span{display:inline-block;font-size:8.5pt;font-weight:700;padding:2px 10px;border-radius:999px;background:#e6f4f2;color:#0d6e66;text-transform:uppercase}' +
      '.doc-title h2{font-size:13pt;margin:6px 0 0}' +
      '.meta-tbl{width:100%;border-collapse:collapse;margin-bottom:12px;font-size:10pt}' +
      '.meta-tbl th,.meta-tbl td{border:1px solid #cbd5e1;padding:5px 8px;text-align:left;word-break:break-word}' +
      '.meta-tbl th{width:28%;background:#f8fafc;color:#334155}' +
      '.tbl-scroll{width:100%;overflow-x:auto}' +
      'table.rpt{width:100%;border-collapse:collapse;margin:10px 0;font-size:9.8pt;table-layout:auto}' +
      'table.rpt thead{display:table-header-group}' +
      'table.rpt tr{page-break-inside:avoid;break-inside:avoid}' +
      'table.rpt th,table.rpt td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left;overflow-wrap:break-word;word-break:break-word}' +
      'table.rpt th{background:#0d6e66;color:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      // Geser TTD Kepala Sekolah ke kanan 30mm (~3 cm) di semua ukuran Portrait & Landscape agar muat stempel sekolah
      '.sig-grid{display:grid;grid-template-columns:30mm minmax(0,1fr) minmax(0,1fr);gap:14mm 10mm;margin-top:24px;page-break-inside:avoid;break-inside:avoid;width:100%;align-items:start}' +
      '.sig-stamp-gap{min-height:1px}' +
      '.sig-box{min-width:0}' +
      '.sig-box p{margin:2px 0;overflow-wrap:break-word}' +
      '.sig-space{height:58px}' +
      '.qr-strip{display:flex;align-items:center;gap:12px;margin-top:18px;padding:10px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;page-break-inside:avoid;break-inside:avoid}' +
      '.foot{margin-top:14px;padding-top:0;font-size:8pt;color:#475569}' +
      '.no-print{position:sticky;top:0;z-index:25;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;padding:10px 12px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 4px 14px rgba(15,23,42,0.1)}' +
      '.no-print-ctrl{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:9.5pt}' +
      '.no-print select{padding:6px 10px;border:1px solid #94a3b8;border-radius:8px;font:inherit;background:#fff;color:#0f172a}' +
      '@media screen and (max-width:640px){body{padding:6px}.wrap{padding:10px}.sig-grid{grid-template-columns:16mm minmax(0,1fr) minmax(0,1fr);gap:8px 6px;font-size:9.5pt}}' +
      '@media print{body{padding:0;background:#fff}.no-print{display:none !important}.wrap{max-width:none !important;width:100% !important;padding:0;box-shadow:none;border-radius:0}.tbl-scroll{overflow:visible}.sig-grid{grid-template-columns:30mm minmax(0,1fr) minmax(0,1fr) !important;gap:14mm 10mm !important;font-size:11pt !important}}' +
      '</style></head><body>' +
      '<div class="wm">' + esc(wm) + '</div>' +
      '<div class="wrap" id="simPrintWrap">' +
      '<div class="no-print">' +
      '<div class="no-print-ctrl"><label for="simPrintOrient"><strong>Kertas:</strong></label>' +
      '<select id="simPrintOrient" onchange="(function(v){var m={\'A4-P\':[\'A4 portrait\',\'210mm\'],\'A4-L\':[\'A4 landscape\',\'297mm\'],\'F4-P\':[\'215mm 330mm\',\'215mm\'],\'F4-L\':[\'330mm 215mm\',\'330mm\']}[v];if(!m)return;document.getElementById(\'simPrintPageCss\').textContent=\'@page{size:\'+m[0]+\';margin:14mm}\';document.getElementById(\'simPrintWrap\').style.maxWidth=m[1];})(this.value)">' +
      '<option value="A4-P"' + (initMode === "A4-P" ? " selected" : "") + '>A4 Portrait (210 × 297 mm)</option>' +
      '<option value="A4-L"' + (initMode === "A4-L" ? " selected" : "") + '>A4 Landscape (297 × 210 mm)</option>' +
      '<option value="F4-P"' + (initMode === "F4-P" ? " selected" : "") + '>F4 Portrait (215 × 330 mm)</option>' +
      '<option value="F4-L"' + (initMode === "F4-L" ? " selected" : "") + '>F4 Landscape (330 × 215 mm)</option>' +
      '</select>' +
      '<label for="simPrintCityInp" style="margin-left:4px;"><strong>Tempat:</strong></label>' +
      '<input id="simPrintCityInp" type="text" value="' + esc(rawCity) + '" placeholder="Kota/Tempat" style="width:120px;padding:5px 8px;border:1px solid #94a3b8;border-radius:8px;font:inherit;background:#fff;color:#0f172a" oninput="window.__simUpdSig()" />' +
      '<label for="simPrintDateInp" style="margin-left:4px;"><strong>Tanggal:</strong></label>' +
      '<input id="simPrintDateInp" type="date" value="' + esc(defaultPrintIso) + '" style="padding:5px 8px;border:1px solid #94a3b8;border-radius:8px;font:inherit;background:#fff;color:#0f172a" onchange="window.__simUpdSig()" oninput="window.__simUpdSig()" />' +
      '<button type="button" id="simPrintTodayBtn" onclick="(function(){var d=new Date();var iso=d.getFullYear()+\'-\'+String(d.getMonth()+1).padStart(2,\'0\')+\'-\'+String(d.getDate()).padStart(2,\'0\');var el=document.getElementById(\'simPrintDateInp\');if(el){el.value=iso;window.__simUpdSig();}})()" style="padding:5px 9px;background:#e2e8f0;color:#0f172a;border:1px solid #94a3b8;border-radius:8px;font:inherit;font-size:8.5pt;font-weight:700;cursor:pointer">Hari Ini</button>' +
      '<script>window.__simUpdSig=function(){var ci=(document.getElementById(\'simPrintCityInp\')||{}).value||\'\';var v=(document.getElementById(\'simPrintDateInp\')||{}).value||\'\';var city=ci.trim();var m=[\'Januari\',\'Februari\',\'Maret\',\'April\',\'Mei\',\'Juni\',\'Juli\',\'Agustus\',\'September\',\'Oktober\',\'November\',\'Desember\'];var dTxt=\'\';if(v){var p=v.split(\'-\');dTxt=parseInt(p[2],10)+\' \'+(m[parseInt(p[1],10)-1]||p[1])+\' \'+p[0];}try{localStorage.setItem(\'sim_doc_sign_prefs_v1\',JSON.stringify({city:city,dateIso:v}));}catch(e){}document.querySelectorAll(\'#simSigDateText,.sim-sig-date\').forEach(function(el){var pref=city?(city+\', \'):\'\';el.setAttribute(\'data-city\',pref);el.textContent=pref+(dTxt||\'....................\');});};</script></div>' +
      '<button onclick="window.print()" style="padding:8px 16px;background:#0d6e66;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer">Cetak / Simpan PDF</button></div>' +
      '<div class="kop"><div class="kop-logo"><img src="' + esc(leftKopSrc) + '" alt="Logo Daerah" onerror="this.style.visibility=\'hidden\'"></div>' +
      '<div class="kop-txt">' +
      (kopInst ? '<div class="kop-inst">' + esc(kopInst) + '</div>' : '') +
      (kopDin ? '<div class="kop-din">' + esc(kopDin) + '</div>' : '') +
      '<h1>' + esc(schoolName) + '</h1><p>NPSN: ' + esc(npsn) + ' • ' + esc(addr) + (kopExtras.length ? '<br>' + esc(kopExtras.join(' • ')) : '') + '</p></div>' +
      '<div class="kop-logo"><img src="' + esc(rightKopSrc) + '" alt="Logo Sekolah" onerror="this.style.visibility=\'hidden\'"></div></div>' +
      (opts.hideDocTitle ? '' : '<div class="doc-title"><span>' + esc(opts.docType || "Dokumen Resmi") + '</span><h2>' + esc(opts.title || "") + '</h2></div>') +
      metaHtml + '<div class="tbl-scroll">' + (opts.bodyHtml || "") + '</div>' +
      (opts.hideSignatures ? '' :
        '<div class="sig-grid">' +
        '<div class="sig-stamp-gap" aria-hidden="true"></div>' +
        '<div class="sig-box"><p>Mengetahui,</p><p>Kepala ' + esc(schoolName) + '</p><div class="sig-space"></div><p><strong><u>' + esc(pName) + '</u></strong></p><p>NIP. ' + esc(pNip) + '</p></div>' +
        '<div class="sig-box"><p id="simSigDateText" data-city="' + esc(cityLabel) + '">' + esc(cityLabel + dateDisplay) + '</p><p>' + esc(opts.signerRole || "Guru / Petugas Penyusun") + '</p><div class="sig-space"></div><p><strong><u>' + esc(tName) + '</u></strong></p><p>NIP. ' + esc(tNip) + '</p></div>' +
        '</div>') +
      '<div class="qr-strip">' + buildRealQrSvg(qrPayload, 76) +
      '<div style="font-size:8.5pt"><strong>Verifikasi Keaslian Dokumen (QR)</strong>' + apprLine + '<br><code style="font-size:8pt">' + esc(qrPayload) + '</code><br>Cek validitas melalui halaman <em>cek.html</em> ' + esc(appCreditTitle) + '.</div></div>' +
      '<div class="foot">' + buildDocFooterHtml(appCreditTitle + ' • ' + (opts.title || opts.docType || 'Dokumen Resmi') + ' (v' + state.version + ')', new Date()) + '</div>' +
      '</div></body></html>';
    win.document.open();
    win.document.write(docHtml);
    win.document.close();
  }

  function exportWordDoc(filename, title, bodyHtml, opts) {
    opts = opts || {};
    var sc = state.school || {};
    var year = new Date().getFullYear();
    var wordPrefs = getDocSignPrefs(sc.schoolCity || "");
    var wordCity = opts.cityPrefix !== undefined ? String(opts.cityPrefix).trim() : wordPrefs.city;
    var cityLabel = wordCity ? (wordCity + ", ") : "";
    var wordDateIso = opts.defaultDateIso || wordPrefs.dateIso || todayIso();
    var wordDateTxt = formatIndoLongDate(new Date(wordDateIso + "T12:00:00"));
    var isLand = Boolean(opts.landscape);
    var pageRule = isLand ? "@page{size:A4 landscape;margin:1.5cm}" : "@page{size:A4 portrait;margin:2cm}";
    var appCreditTitle = sc.schoolName ? ("SIM " + sc.schoolName + " Pro") : "SIM Sekolah Pro";
    var safeWordName = sanitizeDocFilename(title || filename, "Dokumen_Resmi") + ".doc";
    var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>' + esc(title || safeWordName) + '</title>' +
      '<style>' + pageRule + ' body{font-family:Calibri,Arial,sans-serif;font-size:11pt}table.doc-tbl{border-collapse:collapse;width:100%}table.doc-tbl th,table.doc-tbl td{border:1px solid #94a3b8;padding:6px}table.doc-tbl th{background:#0d6e66;color:#fff}table{border-collapse:collapse;width:100%}th,td{border:1px solid #94a3b8;padding:6px}th{background:#0d6e66;color:#fff}table.doc-foot-tbl td{border:0;border-top:1px solid #cbd5e1;background:transparent;padding:6pt 0 0;font-size:8pt;color:#475569}</style></head><body>' +
      '<h2 style="margin:0">' + esc(sc.schoolName || "Satuan Pendidikan") + '</h2><p style="margin:2px 0 8px">NPSN: ' + esc(sc.npsn || "-") + ' • ' + esc(sc.address || "-") + '</p><hr>' +
      (opts.hideDocTitle ? '' : '<h3>' + esc(title) + '</h3>') + bodyHtml +
      (opts.hideSignatures ? '' :
        '<table style="width:100%;border:0;border-collapse:collapse;table-layout:fixed;margin-top:22pt"><tr>' +
        '<td style="width:30mm;border:0;padding:0">&nbsp;</td>' +
        '<td style="border:0;padding:0 8pt 0 0;vertical-align:top">Mengetahui,<br>Kepala Sekolah<br><br><br><br><strong><u>' + esc(sc.principalName || "-") + '</u></strong><br>NIP. ' + esc(sc.principalNip || "-") + '</td>' +
        '<td style="border:0;padding:0;vertical-align:top">' + esc(cityLabel + wordDateTxt) + '<br>Guru / Penyusun<br><br><br><br><strong><u>' + esc(sc.teacherName || "-") + '</u></strong><br>NIP. ' + esc(sc.teacherNip || "-") + '</td>' +
        '</tr></table>') +
      buildDocFooterHtml(appCreditTitle + ' • ' + (title || 'Dokumen Resmi'), new Date()) + '</body></html>';
    downloadBlob(safeWordName, html, "application/msword");
  }

  function exportCsv(filename, headers, rows) {
    var escCsv = function (cell) {
      var s = String(cell == null ? "" : cell);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    var lines = [headers.map(escCsv).join(",")].concat(rows.map(function (r) { return r.map(escCsv).join(","); }));
    downloadBlob(filename.endsWith(".csv") ? filename : filename + ".csv", "\uFEFF" + lines.join("\r\n"), "text/csv;charset=utf-8");
  }

  function downloadBlob(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType || "application/octet-stream" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  async function encryptTextAesGcm(plainText, password) {
    var enc = new TextEncoder();
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var keyMat = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
    var key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: 100000, hash: "SHA-256" }, keyMat, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
    var cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, enc.encode(plainText));
    function b64(buf) {
      var bytes = new Uint8Array(buf);
      var bin = "";
      for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin);
    }
    return JSON.stringify({ format: "simsekolah_aes256_v1", salt: b64(salt), iv: b64(iv), data: b64(cipher) });
  }

  async function decryptTextAesGcm(payloadStr, password) {
    var obj = JSON.parse(payloadStr);
    if (!obj || obj.format !== "simsekolah_aes256_v1") throw new Error("Format enkripsi tidak dikenali.");
    function unb64(s) {
      var bin = atob(s);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return arr;
    }
    var enc = new TextEncoder();
    var keyMat = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
    var key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: unb64(obj.salt), iterations: 100000, hash: "SHA-256" }, keyMat, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    var plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(obj.iv) }, key, unb64(obj.data));
    return new TextDecoder().decode(plain);
  }

  function getTodayBellSchedule(dateObj) {
    var d = dateObj instanceof Date && !isNaN(dateObj) ? dateObj : new Date();
    var dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    var dayName = dayNames[d.getDay()] || "Senin";
    var wb = Object.assign(defaultWakaBell(), state.wakaBell || {});
    var slots = bellSlotsForDay(wb, dayName).map(function (sl) {
      return Object.assign({}, sl, { startMin: parseHmMin(sl.startHm), endMin: parseHmMin(sl.endHm) });
    });
    var isSchoolDay = activeWakaDays(wb).indexOf(dayName) >= 0;
    return {
      dayName: dayName,
      presetLabel: activeBellPresetLabel(wb, dayName),
      isSchoolDay: isSchoolDay,
      slots: slots
    };
  }

  function getLiveKioskSnapshot(dateObj) {
    var d = dateObj instanceof Date && !isNaN(dateObj) ? dateObj : new Date();
    var nowMin = d.getHours() * 60 + d.getMinutes();
    var clockStr = formatMinHm(nowMin) + ":" + String(d.getSeconds()).padStart(2, "0");
    var todayInfo = getTodayBellSchedule(d);
    var slots = todayInfo.slots || [];
    var currentSlot = null, nextSlot = null;
    for (var i = 0; i < slots.length; i++) {
      if (nowMin >= slots[i].startMin && nowMin < slots[i].endMin) {
        currentSlot = slots[i];
      }
      if (!nextSlot && slots[i].startMin > nowMin) {
        nextSlot = slots[i];
      }
    }
    var minutesToNextBell = 0;
    if (nextSlot) minutesToNextBell = Math.max(0, nextSlot.startMin - nowMin);
    else if (currentSlot) minutesToNextBell = Math.max(0, currentSlot.endMin - nowMin);

    var statusCode = "OFF_DAY";
    var statusText = "Hari Libur / Non-KBM";
    if (todayInfo.isSchoolDay) {
      if (currentSlot) {
        statusCode = currentSlot.type;
        statusText = currentSlot.label + " (" + currentSlot.timeRange + ")";
      } else if (slots.length && nowMin < slots[0].startMin) {
        statusCode = "BEFORE_SCHOOL";
        statusText = "Menunggu Bel Masuk (" + slots[0].startHm + ")";
      } else {
        statusCode = "AFTER_SCHOOL";
        statusText = "Kegiatan Belajar Hari Ini Selesai";
      }
    }

    var dateIsoVal = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    var todaySubs = (state.substitutes || []).filter(function (sb) {
      return sb && (!sb.day || sb.day === todayInfo.dayName || sb.date === dateIsoVal);
    });
    var wb = state.wakaBell || defaultWakaBell();
    var classNames = Array.from(new Set([].concat(wb.classesList || [], (state.wakaSchedule || []).map(function (w) { return w.className; })).filter(Boolean))).sort();
    var activeRooms = classNames.map(function (clsName) {
      if (!todayInfo.isSchoolDay || !currentSlot || currentSlot.type !== "PELAJARAN") {
        return { className: clsName, subject: "", teacher: "", room: "", jpRange: "", isReplaced: false, substituteTeacher: "", status: currentSlot ? currentSlot.type : statusCode };
      }
      var match = (state.wakaSchedule || []).find(function (w) {
        if (!w || w.day !== todayInfo.dayName || w.className !== clsName) return false;
        var p0 = Number(w.period) || 1;
        var p1 = p0 + Math.max(1, Number(w.jp) || 1) - 1;
        return currentSlot.period >= p0 && currentSlot.period <= p1;
      });
      if (!match) {
        return { className: clsName, subject: "Jam Kosong / Mandiri", teacher: "-", room: "", jpRange: "", isReplaced: false, substituteTeacher: "", status: "KOSONG" };
      }
      var subMatch = todaySubs.find(function (sb) {
        return sb.className === clsName && (normalizeTeacherNameKey(sb.absentTeacher) === normalizeTeacherNameKey(match.teacher));
      });
      return {
        className: clsName,
        subject: match.subject || "-",
        teacher: subMatch ? subMatch.substituteTeacher : (match.teacher || "-"),
        originalTeacher: match.teacher || "",
        room: match.room || "",
        jpRange: timeRangeForWakaEntry(match, wb),
        isReplaced: Boolean(subMatch),
        substituteTeacher: subMatch ? subMatch.substituteTeacher : "",
        reason: subMatch ? (subMatch.reason || "") : "",
        status: "MENGAJAR"
      };
    });

    return {
      clockStr: clockStr,
      dateIso: dateIsoVal,
      dayName: todayInfo.dayName,
      presetLabel: todayInfo.presetLabel,
      isSchoolDay: todayInfo.isSchoolDay,
      statusCode: statusCode,
      statusText: statusText,
      currentSlot: currentSlot,
      nextSlot: nextSlot,
      minutesToNextBell: minutesToNextBell,
      allDaySlots: slots,
      activeRooms: activeRooms,
      todaySubstitutes: todaySubs,
      announcements: (state.announcements || []).slice(0, 6)
    };
  }

  function parseJournalHourSpan(raw) {
    var s = String(raw || "").trim();
    if (!s) return 2;
    var mRange = s.match(/(\d+)\s*[-–]\s*(\d+)/);
    if (mRange) {
      var a = Number(mRange[1]), b = Number(mRange[2]);
      if (b >= a && b - a < 10) return (b - a) + 1;
    }
    var mSingle = s.match(/^(\d+)\s*jp/i);
    if (mSingle) return Math.min(8, Math.max(1, Number(mSingle[1]) || 2));
    if (/^\d+$/.test(s)) return 1;
    return 2;
  }

  function computeJournalAttSummary(attRows, fallbackObj) {
    var sum = { H: 0, S: 0, I: 0, A: 0 };
    if (Array.isArray(attRows) && attRows.length) {
      attRows.forEach(function (a) {
        var stCode = String((a && a.status) || "H").toUpperCase();
        if (stCode === "T") stCode = "H";
        if (sum[stCode] !== undefined) sum[stCode] += 1;
      });
      return sum;
    }
    if (fallbackObj && typeof fallbackObj === "object") {
      ["H", "S", "I", "A"].forEach(function (k) { sum[k] = Number(fallbackObj[k] || 0) || 0; });
    }
    return sum;
  }

  function normalizeJournalRecord(raw) {
    raw = raw && typeof raw === "object" ? raw : {};
    var rawCls = String(raw.className || raw.class_name || raw.class_id || "").trim();
    var lessonHour = String(raw.lessonHour || raw.lesson_hour || raw.period || raw.jamKe || "").trim();
    var cleanCls = rawCls;
    var mSplit = rawCls.match(/^(.+?)\s*\(\s*(?:jam|jp)\s*(?:ke[- ]*)?([^)]+)\)\s*$/i);
    if (mSplit) {
      cleanCls = mSplit[1].trim();
      if (!lessonHour) lessonHour = mSplit[2].trim();
    }
    var attList = Array.isArray(raw.attendances) ? raw.attendances.map(function (a) {
      return {
        studentId: String(a.studentId || a.student_id || ""),
        nis: String(a.nis || ""),
        name: String(a.name || ""),
        status: String(a.status || "H").toUpperCase(),
        note: String(a.note || "")
      };
    }) : [];
    var attSum = computeJournalAttSummary(attList, raw.attSummary || raw.att);
    var tName = String(raw.teacherName || raw.teacher_name || raw.teacher || raw.author || "").trim();
    var tNip = String(raw.teacherNip || raw.teacher_nip || "").trim();
    var reflection = raw.reflection !== undefined ? String(raw.reflection || "") : String(raw.note || "");
    var incidentNote = raw.incidentNote !== undefined ? String(raw.incidentNote || "") : String(raw.incident_note || "");
    var photoUrl = String(raw.photoUrl || raw.photo_url || "").trim();
    var ay = String(raw.academicYear || raw.academic_year || (state.school && state.school.academicYear) || "2026/2027");
    var sem = normalizeSemester(raw.semester || (state.school && state.school.semester) || "Ganjil");
    return {
      id: String(raw.id || uid("jrn")),
      date: String(raw.date || todayIso()).slice(0, 10),
      lessonHour: lessonHour || "1-2",
      className: cleanCls,
      subject: String(raw.subject || raw.subject_name || raw.subject_id || "").trim(),
      teacherName: tName,
      teacherNip: tNip,
      teacherStaffId: String(raw.teacherStaffId || raw.teacher_staff_id || ""),
      topic: String(raw.topic || "").trim(),
      reflection: reflection,
      incidentNote: incidentNote,
      note: reflection,
      photoUrl: photoUrl,
      attendances: attList,
      attSummary: attSum,
      att: attSum,
      academicYear: ay,
      semester: sem,
      source: String(raw.source || "simpro"),
      updatedAt: String(raw.updatedAt || raw.created_at || new Date().toISOString())
    };
  }

  var STANDARD_CLASSES_SMP = [
    "VII-A", "VII-B", "VII-C", "VII-D", "VII-E", "VII-F", "VII-G", "VII-H",
    "VIII-A", "VIII-B", "VIII-C", "VIII-D", "VIII-E", "VIII-F", "VIII-G", "VIII-H",
    "IX-A", "IX-B", "IX-C", "IX-D", "IX-E", "IX-F", "IX-G", "IX-H"
  ];

  var KEMENDIKDASMEN_SUBJECT_GROUPS = [
    {
      label: "Mata Pelajaran Wajib (Permendikdasmen 10 & 13/2025)",
      items: [
        "Pendidikan Agama Islam dan Budi Pekerti (PAIBP)",
        "Pendidikan Agama Kristen dan Budi Pekerti",
        "Pendidikan Agama Katolik dan Budi Pekerti",
        "Pendidikan Agama Hindu dan Budi Pekerti",
        "Pendidikan Agama Buddha dan Budi Pekerti",
        "Pendidikan Agama Khonghucu dan Budi Pekerti",
        "Pendidikan Pancasila",
        "Bahasa Indonesia",
        "Matematika",
        "Ilmu Pengetahuan Alam (IPA)",
        "Ilmu Pengetahuan Sosial (IPS)",
        "Bahasa Inggris",
        "Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)",
        "Informatika",
        "Seni Musik",
        "Seni Rupa",
        "Seni Teater",
        "Seni Tari",
        "Prakarya"
      ]
    },
    {
      label: "Pilihan & Muatan Lokal (KKA 127/P/2025)",
      items: [
        "Koding dan Kecerdasan Artifisial (KKA)",
        "Muatan Lokal — Bahasa Jawa / Daerah",
        "Muatan Lokal — Lainnya"
      ]
    },
    {
      label: "Layanan, Kokurikuler & Pembiasaan",
      items: [
        "Bimbingan dan Konseling (BK)",
        "Kokurikuler / Penguatan Karakter (7 Kebiasaan)",
        "Upacara / Literasi & Numerasi"
      ]
    }
  ];

  function normalizeClassKey(raw) {
    var s = String(raw || "").trim().toUpperCase().replace(/^KELAS\s+/i, "").replace(/[\s_]+/g, "-").replace(/-+/g, "-");
    s = s.replace(/^7(?=-?[A-Z])/, "VII").replace(/^8(?=-?[A-Z])/, "VIII").replace(/^9(?=-?[A-Z])/, "IX");
    s = s.replace(/^(VII|VIII|IX)([A-Z])$/, "$1-$2");
    return s;
  }

  function getStandardClassList(extraClasses) {
    var out = STANDARD_CLASSES_SMP.slice();
    var seen = {};
    out.forEach(function (c) { seen[normalizeClassKey(c)] = c; });
    (Array.isArray(extraClasses) ? extraClasses : []).forEach(function (c) {
      var clean = String(c || "").trim();
      if (!clean) return;
      var k = normalizeClassKey(clean);
      if (!seen[k]) {
        seen[k] = clean;
        out.push(clean);
      }
    });
    return out;
  }

  function getKemendikdasmenSubjects() {
    var list = [];
    KEMENDIKDASMEN_SUBJECT_GROUPS.forEach(function (g) {
      g.items.forEach(function (it) { list.push(it); });
    });
    return list;
  }

  function matchSubjectToOfficial(raw) {
    var q = String(raw || "").trim();
    if (!q) return "";
    var ql = q.toLowerCase();
    var all = getKemendikdasmenSubjects();
    var exact = all.find(function (s) { return s.toLowerCase() === ql; });
    if (exact) return exact;
    var aliasMap = {
      "ipa": "Ilmu Pengetahuan Alam (IPA)",
      "ips": "Ilmu Pengetahuan Sosial (IPS)",
      "paibp": "Pendidikan Agama Islam dan Budi Pekerti (PAIBP)",
      "pai": "Pendidikan Agama Islam dan Budi Pekerti (PAIBP)",
      "pjok": "Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)",
      "pkn": "Pendidikan Pancasila",
      "ppkn": "Pendidikan Pancasila",
      "pancasila": "Pendidikan Pancasila",
      "bin": "Bahasa Indonesia",
      "b. indonesia": "Bahasa Indonesia",
      "bing": "Bahasa Inggris",
      "b. inggris": "Bahasa Inggris",
      "mtk": "Matematika",
      "mat": "Matematika",
      "kka": "Koding dan Kecerdasan Artifisial (KKA)",
      "bk": "Bimbingan dan Konseling (BK)",
      "bahasa jawa": "Muatan Lokal — Bahasa Jawa / Daerah",
      "b. jawa": "Muatan Lokal — Bahasa Jawa / Daerah",
      "seni budaya": "Seni Rupa"
    };
    if (aliasMap[ql]) return aliasMap[ql];
    var paren = all.find(function (s) { return s.toLowerCase().indexOf("(" + ql + ")") >= 0; });
    return paren || q;
  }

  function buildClassOptionsHtml(selectedVal, extraClasses, includeAllLabel) {
    var targetKey = selectedVal ? normalizeClassKey(selectedVal) : "";
    var merged = getStandardClassList(extraClasses);
    var groups = [
      { label: "Kelas VII (VII-A s.d. VII-H)", items: STANDARD_CLASSES_SMP.slice(0, 8) },
      { label: "Kelas VIII (VIII-A s.d. VIII-H)", items: STANDARD_CLASSES_SMP.slice(8, 16) },
      { label: "Kelas IX (IX-A s.d. IX-H)", items: STANDARD_CLASSES_SMP.slice(16, 24) }
    ];
    var extras = merged.filter(function (c) { return STANDARD_CLASSES_SMP.indexOf(c) < 0; });
    if (extras.length) groups.push({ label: "Kelas Lainnya (Buku Induk / Jadwal)", items: extras });
    var h = includeAllLabel ? ('<option value="ALL"' + (selectedVal === "ALL" ? " selected" : "") + '>' + esc(includeAllLabel) + '</option>') : "";
    groups.forEach(function (g) {
      h += '<optgroup label="' + esc(g.label) + '">' +
        g.items.map(function (c) {
          var sel = targetKey && normalizeClassKey(c) === targetKey;
          return '<option value="' + esc(c) + '"' + (sel ? " selected" : "") + '>' + esc(c) + '</option>';
        }).join("") + '</optgroup>';
    });
    return h;
  }

  function buildSubjectOptionsHtml(selectedVal, extraSubjects, includeAllLabel) {
    var matchedSel = selectedVal && selectedVal !== "ALL" ? matchSubjectToOfficial(selectedVal) : "";
    var allOfficial = getKemendikdasmenSubjects();
    var h = includeAllLabel ? ('<option value="ALL"' + (selectedVal === "ALL" ? " selected" : "") + '>' + esc(includeAllLabel) + '</option>') : "";
    KEMENDIKDASMEN_SUBJECT_GROUPS.forEach(function (g) {
      h += '<optgroup label="' + esc(g.label) + '">' +
        g.items.map(function (sb) {
          var sel = matchedSel && sb.toLowerCase() === matchedSel.toLowerCase();
          return '<option value="' + esc(sb) + '"' + (sel ? " selected" : "") + '>' + esc(sb) + '</option>';
        }).join("") + '</optgroup>';
    });
    var extras = [];
    var seen = {};
    allOfficial.forEach(function (s) { seen[s.toLowerCase()] = 1; });
    (Array.isArray(extraSubjects) ? extraSubjects : []).concat(matchedSel && !seen[matchedSel.toLowerCase()] ? [matchedSel] : []).forEach(function (s) {
      var clean = String(s || "").trim();
      if (!clean) return;
      var k = clean.toLowerCase();
      if (!seen[k] && !seen[matchSubjectToOfficial(clean).toLowerCase()]) {
        seen[k] = 1;
        extras.push(clean);
      }
    });
    if (extras.length) {
      h += '<optgroup label="Mapel Tambahan Sekolah">' +
        extras.map(function (sb) {
          var sel = matchedSel && sb.toLowerCase() === matchedSel.toLowerCase();
          return '<option value="' + esc(sb) + '"' + (sel ? " selected" : "") + '>' + esc(sb) + '</option>';
        }).join("") + '</optgroup>';
    }
    return h;
  }

  function buildJournalAttendanceSeed(className, dateIso, existingAttendances) {
    var cleanCls = String(className || "").trim();
    var targetKey = normalizeClassKey(cleanCls);
    var dIso = String(dateIso || todayIso()).slice(0, 10);
    var roster = (state.students || []).filter(function (s) {
      if (!s || s.status === "Pindah/Lulus") return false;
      return !targetKey || normalizeClassKey(s.className) === targetKey;
    }).sort(function (a, b) { return String(a.name || "").localeCompare(String(b.name || "")); });

    var existingMap = {};
    if (Array.isArray(existingAttendances) && existingAttendances.length) {
      existingAttendances.forEach(function (a) {
        if (a && (a.studentId || a.nis || a.name)) {
          existingMap[a.studentId || a.nis || a.name] = a;
        }
      });
    } else {
      (state.attendance || []).forEach(function (a) {
        if (a && a.date === dIso && (!targetKey || normalizeClassKey(a.className) === targetKey)) {
          existingMap[a.studentId || a.nis || a.name] = a;
        }
      });
    }
    return roster.map(function (s) {
      var prev = existingMap[s.id] || existingMap[s.nis] || existingMap[s.name] || null;
      var stCode = prev ? String(prev.status || "H").toUpperCase() : "H";
      if (stCode === "T") stCode = "H";
      if (["H", "S", "I", "A"].indexOf(stCode) < 0) stCode = "H";
      return {
        studentId: s.id,
        nis: s.nis || "",
        name: s.name || "",
        className: s.className || cleanCls,
        status: stCode,
        note: prev ? String(prev.note || "") : ""
      };
    });
  }

  function saveJournalWithAttendance(rawPayload, attRows, opts) {
    opts = opts || {};
    var tRec = typeof getActiveTeacherRecord === "function" ? getActiveTeacherRecord() : { name: "", nip: "", staffId: "" };
    var merged = Object.assign({}, rawPayload || {});
    if (!merged.teacherName && !merged.teacher_name) merged.teacherName = tRec.name || (state.school && state.school.teacherName) || "";
    if (!merged.teacherNip && !merged.teacher_nip) merged.teacherNip = tRec.nip || (state.school && state.school.teacherNip) || "";
    if (!merged.teacherStaffId) merged.teacherStaffId = tRec.staffId || "";
    if (Array.isArray(attRows)) merged.attendances = attRows;
    var rec = normalizeJournalRecord(merged);
    if (!rec.date || !rec.className || !rec.subject || !rec.topic) {
      return { ok: false, error: "Tanggal, Kelas, Mata Pelajaran, dan Materi wajib diisi." };
    }
    var isEdit = Boolean(rawPayload && rawPayload.id && (state.journals || []).some(function (x) { return x.id === rawPayload.id; }));
    mutate(function (s) {
      if (isEdit) {
        s.journals = (s.journals || []).map(function (x) { return x.id === rec.id ? rec : x; });
      } else {
        s.journals.unshift(rec);
      }
      if (opts.syncAttendance !== false && Array.isArray(rec.attendances) && rec.attendances.length) {
        rec.attendances.forEach(function (a) {
          if (!a || (!a.studentId && !a.name)) return;
          s.attendance = (s.attendance || []).filter(function (ex) {
            return !(ex.date === rec.date && ((a.studentId && ex.studentId === a.studentId) || (!a.studentId && ex.name === a.name)));
          });
          s.attendance.unshift({
            id: uid("att"),
            date: rec.date,
            studentId: a.studentId || "",
            nis: a.nis || "",
            name: a.name || "",
            className: rec.className,
            status: a.status || "H",
            note: a.note || ""
          });
        });
      }
    }, isEdit ? "Edit Jurnal Mengajar" : "Simpan Jurnal & Presensi", rec.className + " • " + rec.topic);
    return { ok: true, journal: rec, isEdit: isEdit };
  }

  function buildJournalTablePrintHtml(list, opts) {
    opts = opts || {};
    var hariArr = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    var normList = (Array.isArray(list) ? list : []).map(normalizeJournalRecord);
    var teachers = {};
    var subs = {};
    var tot = { H: 0, S: 0, I: 0, A: 0 };
    normList.forEach(function (j) {
      if (j.teacherName) teachers[j.teacherName] = j.teacherNip || "";
      if (j.subject) subs[j.subject] = 1;
      ["H", "S", "I", "A"].forEach(function (k) { tot[k] += Number((j.attSummary && j.attSummary[k]) || 0); });
    });
    var tNames = Object.keys(teachers);
    var singleT = tNames.length === 1;
    var gName = singleT ? tNames[0] : (tNames.length > 1 ? "Beberapa Guru (" + tNames.length + ")" : (state.school.teacherName || "-"));
    var gNip = singleT ? (teachers[tNames[0]] || state.school.teacherNip || "-") : (state.school.teacherNip || "-");
    var colInc = Boolean(opts.incident);
    var colPho = Boolean(opts.photo);
    var headCols = '<th>No</th><th>Hari / Tanggal</th><th>Jam ke</th><th>Kelas</th><th>Mata Pelajaran</th><th>Materi / Kegiatan Pembelajaran</th><th>Refleksi</th><th>Kehadiran<br>H · S · I · A</th>' +
      (colInc ? '<th>Catatan Kejadian</th>' : '') + (colPho ? '<th>Foto</th>' : '');
    var colCount = 8 + (colInc ? 1 : 0) + (colPho ? 1 : 0);
    var bodyRows = normList.length ? normList.map(function (j, idx) {
      var dObj = j.date ? new Date(j.date + "T00:00:00") : null;
      var dayLbl = dObj && !isNaN(dObj.getTime()) ? (hariArr[dObj.getDay()] + ",<br>") : "";
      var a = j.attSummary || { H: 0, S: 0, I: 0, A: 0 };
      var pImg = j.photoUrl ? ('<img src="' + esc(j.photoUrl) + '" style="width:62px;height:46px;object-fit:cover;border-radius:3px;" />') : "-";
      return '<tr><td style="text-align:center;">' + (idx + 1) + '</td><td>' + dayLbl + esc(j.date) + '</td>' +
        '<td style="text-align:center;">' + esc(j.lessonHour || "-") + '</td><td style="text-align:center;">' + esc(j.className || "-") + '</td>' +
        '<td>' + esc(j.subject || "-") + '</td><td>' + esc(j.topic || "-") + '</td><td>' + esc(j.reflection || "-") + '</td>' +
        '<td style="text-align:center;">' + a.H + ' · ' + a.S + ' · ' + a.I + ' · ' + a.A + '</td>' +
        (colInc ? '<td>' + esc(j.incidentNote || "-") + '</td>' : '') +
        (colPho ? '<td style="text-align:center;">' + pImg + '</td>' : '') + '</tr>';
    }).join("") : '<tr><td colspan="' + colCount + '" style="text-align:center;">Belum ada jurnal pada periode ini.</td></tr>';
    var identHtml = '<table style="border:0;font-size:9pt;margin-bottom:8px;width:auto;">' +
      '<tr><td style="border:0;padding:1px 8px 1px 0;">Nama Guru</td><td style="border:0;">: <strong>' + esc(gName) + '</strong></td></tr>' +
      '<tr><td style="border:0;padding:1px 8px 1px 0;">NIP</td><td style="border:0;">: ' + esc(gNip) + '</td></tr>' +
      '<tr><td style="border:0;padding:1px 8px 1px 0;">Mata Pelajaran</td><td style="border:0;">: ' + esc(Object.keys(subs).join(", ") || "-") + '</td></tr>' +
      '<tr><td style="border:0;padding:1px 8px 1px 0;">Tahun Pelajaran / Semester</td><td style="border:0;">: ' + esc((state.school && state.school.academicYear) || "-") + ' / ' + esc((state.school && state.school.semester) || "-") + '</td></tr>' +
      (opts.periodLabel ? '<tr><td style="border:0;padding:1px 8px 1px 0;">Periode</td><td style="border:0;">: ' + esc(opts.periodLabel) + '</td></tr>' : '') +
      '</table>';
    var tblHtml = identHtml + '<table class="rpt"><thead><tr>' + headCols + '</tr></thead><tbody>' + bodyRows + '</tbody>' +
      '<tfoot><tr><td colspan="7" style="text-align:right;font-weight:700;">Jumlah pertemuan: ' + normList.length + ' • Total kehadiran siswa</td>' +
      '<td style="text-align:center;font-weight:700;">' + tot.H + ' · ' + tot.S + ' · ' + tot.I + ' · ' + tot.A + '</td>' +
      (colInc ? '<td></td>' : '') + (colPho ? '<td></td>' : '') + '</tr></tfoot></table>';
    return { html: tblHtml, teacherName: gName, teacherNip: gNip, count: normList.length, totals: tot };
  }

  function computeTeacherTeachingRecap(opts) {
    opts = opts || {};
    var month = String(opts.month || "ALL").trim();
    var allJournals = (state.journals || []).filter(function (j) {
      if (!j) return false;
      if (month && month !== "ALL") return String(j.date || "").slice(0, 7) === month;
      return true;
    });
    var distinctMonths = new Set(allJournals.map(function (j) { return String(j.date || "").slice(0, 7); }).filter(Boolean)).size;
    var weeksCount = Number(opts.weeksCount) || (month && month !== "ALL" ? 4 : Math.max(1, distinctMonths ? distinctMonths * 4 : 4));

    var jtmList = buildJtmSummaries();
    var byKey = {};
    jtmList.forEach(function (t) {
      var k = normalizeTeacherNameKey(t.teacher);
      if (!k) return;
      var matchedStaff = matchTeacherToStaff(t.teacher, t.teacherStaffId, t.nip);
      byKey[k] = {
        key: k,
        staffId: matchedStaff ? matchedStaff.id : (t.teacherStaffId || ""),
        teacher: matchedStaff ? matchedStaff.name : t.teacher,
        nip: (matchedStaff && matchedStaff.nip) || t.nip || "",
        subjects: t.subjects || [],
        classes: t.classes || [],
        weeklyJp: t.totalJp || 0,
        targetJp: (t.totalJp || 0) * weeksCount,
        journalCount: 0,
        filledJp: 0,
        subCoveredCount: 0,
        absentCount: 0
      };
    });

    (state.staff || []).forEach(function (stf) {
      if (!stf || !stf.name) return;
      if (!/guru|wali|waka|kepala|pengajar/i.test(String(stf.role || ""))) return;
      var k = normalizeTeacherNameKey(stf.name);
      if (!k || byKey[k]) return;
      byKey[k] = {
        key: k,
        staffId: stf.id || "",
        teacher: stf.name,
        nip: stf.nip || "",
        subjects: stf.mapel ? [stf.mapel] : [],
        classes: stf.classWali ? [stf.classWali] : [],
        weeklyJp: 0,
        targetJp: 0,
        journalCount: 0,
        filledJp: 0,
        subCoveredCount: 0,
        absentCount: 0
      };
    });

    allJournals.forEach(function (jRaw) {
      var j = normalizeJournalRecord(jRaw);
      var author = j.teacherName || state.school.teacherName || "";
      var k = normalizeTeacherNameKey(author);
      if (!k) return;
      if (!byKey[k]) {
        byKey[k] = { key: k, staffId: j.teacherStaffId || "", teacher: author, nip: j.teacherNip || "", subjects: [], classes: [], weeklyJp: 0, targetJp: 0, journalCount: 0, filledJp: 0, subCoveredCount: 0, absentCount: 0 };
      }
      byKey[k].journalCount += 1;
      byKey[k].filledJp += parseJournalHourSpan(j.lessonHour);
    });

    (state.substitutes || []).forEach(function (sb) {
      if (!sb) return;
      if (month && month !== "ALL" && sb.date && String(sb.date).slice(0, 7) !== month) return;
      var kAbs = normalizeTeacherNameKey(sb.absentTeacher);
      if (kAbs && byKey[kAbs]) byKey[kAbs].absentCount += 1;
      var kSub = normalizeTeacherNameKey(sb.substituteTeacher);
      if (kSub && byKey[kSub]) {
        byKey[kSub].subCoveredCount += 1;
        byKey[kSub].filledJp += Math.max(1, Number(sb.jp) || 1);
      }
    });

    var rows = Object.keys(byKey).map(function (k) {
      var r = byKey[k];
      var pct = r.targetJp > 0 ? Math.min(100, Math.round((r.filledJp / r.targetJp) * 100)) : (r.journalCount > 0 ? 100 : 0);
      var statusLabel = pct >= 85 ? "Lengkap" : pct >= 55 ? "Cukup" : (r.targetJp === 0 ? "Non-Jadwal" : "Perlu Tindak Lanjut");
      return Object.assign({}, r, { weeksCount: weeksCount, compliancePct: pct, statusLabel: statusLabel });
    }).sort(function (a, b) {
      return b.weeklyJp - a.weeklyJp || b.compliancePct - a.compliancePct || a.teacher.localeCompare(b.teacher);
    });

    return { month: month, weeksCount: weeksCount, totalJournals: allJournals.length, rows: rows };
  }

  function extractGradeFinalForTranscript(g, weights) {
    if (!g) return 0;
    if (g.curved != null && g.curved !== "") return Number(g.curved) || 0;
    var compSum = Number(g.formatif || 0) + Number(g.tugas || 0) + Number(g.praktik || 0) + Number(g.sts || 0) + Number(g.sas || 0) + Number(g.proyek || 0);
    if (compSum > 0) return computeWeightedFinal(g, weights);
    if (g.score != null && g.score !== "") return Number(g.score) || 0;
    return 0;
  }

  function computeCrossSemesterTranscript(studentQuery) {
    syncCurrentStateIntoVault(state, { skipDl: true });
    var q = String(studentQuery || "").trim();
    var qLow = q.toLowerCase();
    var refStu = (state.students || []).find(function (x) {
      return x && (x.id === q || (x.nis && x.nis === q) || (x.nisn && x.nisn === q) || String(x.name || "").trim().toLowerCase() === qLow);
    }) || (state.alumni || []).find(function (al) {
      return al && (al.id === q || al.sourceStudentId === q || (al.nis && al.nis === q) || (al.nisn && al.nisn === q) || String(al.name || "").trim().toLowerCase() === qLow);
    });

    if (!refStu && q) {
      var yKeys = Object.keys(state.yearVault || {});
      for (var yi = 0; yi < yKeys.length && !refStu; yi++) {
        var ys = (state.yearVault[yKeys[yi]] && state.yearVault[yKeys[yi]].students) || [];
        refStu = ys.find(function (x) {
          return x && (x.id === q || (x.nis && x.nis === q) || (x.nisn && x.nisn === q) || String(x.name || "").trim().toLowerCase() === qLow);
        }) || null;
      }
    }
    if (!refStu) return null;

    var targetNis = String(refStu.nis || "").trim();
    var targetNisn = String(refStu.nisn || "").trim();
    var targetNameKey = String(refStu.name || "").trim().toLowerCase();
    var pKeys = sortPeriodKeys(Object.keys(state.periodVault || {}));
    var periods = [];
    var subjectMap = {};

    pKeys.forEach(function (pk) {
      var pv = state.periodVault[pk];
      if (!pv || !pv.data) return;
      var parsed = parsePeriodKey(pk);
      var ay = pv.academicYear || parsed.academicYear;
      var sem = pv.semester || parsed.semester;
      var yv = (state.yearVault && state.yearVault[ay]) || {};
      var pGrades = Array.isArray(pv.data.grades) ? pv.data.grades : [];
      var yStuIds = {};
      (yv.students || []).forEach(function (st) {
        if (!st) return;
        var hit = (targetNis && String(st.nis || "").trim() === targetNis) ||
          (targetNisn && String(st.nisn || "").trim() === targetNisn) ||
          (targetNameKey && String(st.name || "").trim().toLowerCase() === targetNameKey);
        if (hit && st.id) yStuIds[st.id] = st;
      });
      var matchedGrades = pGrades.filter(function (g) {
        if (!g) return false;
        if (g.studentId && yStuIds[g.studentId]) return true;
        if (targetNis && g.nis && String(g.nis).trim() === targetNis) return true;
        if (targetNameKey && String(g.name || "").trim().toLowerCase() === targetNameKey) return true;
        return false;
      });
      if (!matchedGrades.length && !Object.keys(yStuIds).length) return;

      var perWeights = pv.data.weights || state.weights;
      var vals = [];
      matchedGrades.forEach(function (g) {
        var subjName = String(g.subject || (state.school && state.school.defaultSubject) || "Nilai Umum / Leger").trim();
        var sc = extractGradeFinalForTranscript(g, perWeights);
        if (!subjectMap[subjName]) subjectMap[subjName] = { subject: subjName, byPeriod: {} };
        subjectMap[subjName].byPeriod[pk] = sc;
        if (sc > 0) vals.push(sc);
      });
      var semAvg = vals.length ? Math.round((vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) * 10) / 10 : 0;
      periods.push({
        key: pk,
        label: ay + " " + sem,
        shortLabel: ay.slice(2, 4) + "/" + ay.slice(7, 9) + " " + (sem === "Genap" ? "Gnp" : "Gnj"),
        semesterAvg: semAvg,
        kktp: Number(pv.data.kktpThreshold || state.kktpThreshold || 75)
      });
    });

    var subjects = Object.keys(subjectMap).map(function (sName) {
      var row = subjectMap[sName];
      var sVals = periods.map(function (p) { return row.byPeriod[p.key]; }).filter(function (v) { return typeof v === "number" && v > 0; });
      var avg = sVals.length ? Math.round((sVals.reduce(function (a, b) { return a + b; }, 0) / sVals.length) * 10) / 10 : 0;
      return { subject: sName, byPeriod: row.byPeriod, avg: avg };
    });
    var activeSubjectAvgs = subjects.map(function (s) { return s.avg; }).filter(function (v) { return v > 0; });
    var overallAvg = activeSubjectAvgs.length ? Math.round((activeSubjectAvgs.reduce(function (a, b) { return a + b; }, 0) / activeSubjectAvgs.length) * 10) / 10 : 0;

    return {
      student: refStu,
      periods: periods,
      subjects: subjects,
      overallAvg: overallAvg,
      kktpThreshold: Number(state.kktpThreshold || 75)
    };
  }

  function exportAllJson() {
    syncCurrentStateIntoVault(state);
    return JSON.stringify({
      format: "simsekolah_web_backup_v2",
      exportedAt: new Date().toISOString(),
      data: state,
      agendas: safeParse(AGENDA_KEY, [])
    }, null, 2);
  }

  function importAllJson(rawText) {
    var parsed = JSON.parse(rawText);
    var payload = parsed && parsed.data ? parsed.data : parsed;
    if (!payload || typeof payload !== "object" || !payload.school) {
      throw new Error("Berkas JSON cadangan tidak valid.");
    }
    mutate(function (s) {
      Object.keys(defaultState()).forEach(function (k) {
        if (payload[k] !== undefined) s[k] = payload[k];
      });
      if (!Array.isArray(s.alumni)) s.alumni = [];
      s.bellConfig = Object.assign(defaultBellConfig(), s.bellConfig || {});
      bindScheduleTeacherRefs(s);
      syncCurrentStateIntoVault(s);
    }, "Impor Backup", "Memulihkan seluruh data aplikasi dari file cadangan JSON.");
    if (Array.isArray(parsed.agendas)) {
      try { localStorage.setItem(AGENDA_KEY, JSON.stringify(parsed.agendas)); } catch (e) {}
    }
  }

  // =========================================================================
  // SECURITY HARDENING: PBKDF2 PIN, LOCKOUT, ENCRYPTED .simbak, HEALTH SCORE
  // =========================================================================
  var PIN_LOCKOUT_KEY = "simsekolah_pin_lockout_v1";
  var SECURITY_META_KEY = "simsekolah_security_meta_v1";
  var CUSTOM_LETTER_TPL_KEY = "simsekolah_custom_letter_templates_v1";
  var PIN_MAX_ATTEMPTS = 5;
  var PIN_LOCKOUT_MS = 5 * 60 * 1000;

  function getSecurityMeta() {
    var m = safeParse(SECURITY_META_KEY, {}) || {};
    return {
      autoLockMinutes: m.autoLockMinutes !== undefined ? Math.max(0, Number(m.autoLockMinutes) || 0) : 15,
      syncKeyCreatedAt: String(m.syncKeyCreatedAt || ""),
      lastBackupAt: String(m.lastBackupAt || ""),
      lastSyncDiff: m.lastSyncDiff && typeof m.lastSyncDiff === "object" ? m.lastSyncDiff : null,
      lastPrivacyAckAt: String(m.lastPrivacyAckAt || "")
    };
  }

  function updateSecurityMeta(patch) {
    var next = Object.assign({}, getSecurityMeta(), patch || {});
    try { localStorage.setItem(SECURITY_META_KEY, JSON.stringify(next)); } catch (e) {}
    return next;
  }

  function getPinLockoutMap() {
    var m = safeParse(PIN_LOCKOUT_KEY, {});
    return m && typeof m === "object" ? m : {};
  }

  function getPinLockoutState(role) {
    var k = String(role || "ADMIN").toUpperCase();
    var rec = getPinLockoutMap()[k] || { fails: 0, lockedUntil: 0 };
    var now = Date.now();
    var lockedUntil = Number(rec.lockedUntil || 0);
    var remainingMs = lockedUntil > now ? (lockedUntil - now) : 0;
    return {
      role: k,
      fails: Number(rec.fails || 0),
      locked: remainingMs > 0,
      remainingSec: Math.ceil(remainingMs / 1000),
      maxAttempts: PIN_MAX_ATTEMPTS
    };
  }

  function recordPinFailure(role) {
    var k = String(role || "ADMIN").toUpperCase();
    var map = getPinLockoutMap();
    var cur = map[k] || { fails: 0, lockedUntil: 0 };
    var fails = Number(cur.fails || 0) + 1;
    var lockedUntil = cur.lockedUntil || 0;
    if (fails >= PIN_MAX_ATTEMPTS) {
      lockedUntil = Date.now() + PIN_LOCKOUT_MS;
      fails = 0;
      mutate(function () {}, "Keamanan: Lockout PIN " + k, "5x percobaan PIN salah berturut-turut; portal dikunci 5 menit.");
    }
    map[k] = { fails: fails, lockedUntil: lockedUntil };
    try { localStorage.setItem(PIN_LOCKOUT_KEY, JSON.stringify(map)); } catch (e) {}
    return getPinLockoutState(k);
  }

  function clearPinFailure(role) {
    var k = String(role || "ADMIN").toUpperCase();
    var map = getPinLockoutMap();
    if (map[k]) {
      delete map[k];
      try { localStorage.setItem(PIN_LOCKOUT_KEY, JSON.stringify(map)); } catch (e) {}
    }
  }

  function bytesToHex(bytes) {
    return Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }

  function hexToBytes(hex) {
    var clean = String(hex || "").replace(/[^0-9a-f]/gi, "");
    var out = new Uint8Array(Math.floor(clean.length / 2));
    for (var i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
    return out;
  }

  async function legacySha256Hex(txt) {
    if (global.crypto && global.crypto.subtle) {
      var buf = await global.crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
      return bytesToHex(new Uint8Array(buf));
    }
    return txt;
  }

  async function hashPinPbkdf2(role, pin, saltHex) {
    var roleKey = String(role || "ADMIN").toUpperCase();
    var plain = "SIM:" + roleKey + ":" + String(pin || "");
    if (!(global.crypto && global.crypto.subtle && typeof global.crypto.subtle.importKey === "function")) {
      return await legacySha256Hex(plain);
    }
    var salt = saltHex ? hexToBytes(saltHex) : global.crypto.getRandomValues(new Uint8Array(16));
    var usedSaltHex = bytesToHex(salt);
    var enc = new TextEncoder();
    var keyMat = await global.crypto.subtle.importKey("raw", enc.encode(plain), "PBKDF2", false, ["deriveBits"]);
    var bits = await global.crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt, iterations: 100000, hash: "SHA-256" }, keyMat, 256);
    return "pbkdf2$100000$" + usedSaltHex + "$" + bytesToHex(new Uint8Array(bits));
  }

  async function verifyPinStored(role, pin, storedHash) {
    if (!storedHash) return { ok: false, needsUpgrade: false };
    var s = String(storedHash);
    if (s.indexOf("pbkdf2$") === 0) {
      var parts = s.split("$");
      if (parts.length !== 4) return { ok: false, needsUpgrade: false };
      var cand = await hashPinPbkdf2(role, pin, parts[2]);
      return { ok: cand === s, needsUpgrade: false };
    }
    var leg = await legacySha256Hex("SIM:" + String(role || "ADMIN").toUpperCase() + ":" + String(pin || ""));
    return { ok: leg === s, needsUpgrade: leg === s };
  }

  async function exportEncryptedBackup(passphrase) {
    var pw = String(passphrase || "");
    if (pw.length < 6) throw new Error("Passphrase backup minimal 6 karakter.");
    var raw = exportAllJson();
    var parsed = JSON.parse(raw);
    parsed.customLetterTemplates = safeParse(CUSTOM_LETTER_TPL_KEY, []);
    var env = await encryptTextAesGcm(JSON.stringify(parsed), pw);
    updateSecurityMeta({ lastBackupAt: new Date().toISOString() });
    return env;
  }

  async function importEncryptedBackup(payloadStr, passphrase) {
    var pw = String(passphrase || "");
    if (!pw) throw new Error("Masukkan passphrase dekripsi.");
    var plain = await decryptTextAesGcm(payloadStr, pw);
    var parsed = JSON.parse(plain);
    importAllJson(plain);
    if (Array.isArray(parsed && parsed.customLetterTemplates)) {
      try { localStorage.setItem(CUSTOM_LETTER_TPL_KEY, JSON.stringify(parsed.customLetterTemplates)); } catch (e) {}
    }
    return { ok: true, students: (parsed.data && parsed.data.students ? parsed.data.students.length : 0) };
  }

  function computeSecurityScore(syncCfg) {
    var portal = safeParse(PORTAL_KEY, { pins: {} }) || { pins: {} };
    var pins = portal.pins || {};
    var pol = getAuthorityPolicy();
    var meta = getSecurityMeta();
    var now = Date.now();
    var items = [];
    var push = function (id, label, pts, maxPts, ok, hint) {
      items.push({ id: id, label: label, pts: ok ? pts : 0, maxPts: maxPts, ok: Boolean(ok), hint: hint || "" });
    };
    push("pin_admin", "PIN Admin Lembaga aktif", 20, 20, Boolean(pins.ADMIN), "Aktifkan di Portal Admin Lembaga");
    push("pin_kepsek", "PIN Kepala Sekolah aktif", 10, 10, Boolean(pins.KEPALA_SEKOLAH), "Aktifkan di Portal Kepala Sekolah");
    push("pin_tas", "PIN TAS / TU aktif", 10, 10, Boolean(pins.TAS), "Aktifkan di Portal TAS / Tata Usaha");
    var pbkdfOk = !pins.ADMIN || String(pins.ADMIN).indexOf("pbkdf2$") === 0;
    push("pbkdf2", "Hash PIN PBKDF2-SHA256 (100k iterasi)", 15, 15, Boolean(pins.ADMIN && pbkdfOk), pins.ADMIN ? "Login ulang Admin untuk upgrade otomatis" : "Pasang PIN Admin");
    push("puk", "Kode Pemulihan Darurat (PUK) terpasang", 15, 15, Boolean(pol.recoveryPukHash), "Atur PUK di panel Tata Kelola Otoritas");
    push("autolock", "Auto-Lock layar idle aktif", 10, 10, meta.autoLockMinutes > 0 && meta.autoLockMinutes <= 30, "Setel jeda kunci otomatis 5–30 menit");
    var syncDays = meta.syncKeyCreatedAt ? Math.floor((now - Date.parse(meta.syncKeyCreatedAt)) / 86400000) : 0;
    var syncOk = !(syncCfg && syncCfg.syncKey) || syncDays <= 90;
    push("synckey_age", "Usia Link Undangan <= 90 hari", 10, 10, syncOk, "Putar ulang syncKey agar link lama kadaluarsa");
    var bakDays = meta.lastBackupAt ? Math.floor((now - Date.parse(meta.lastBackupAt)) / 86400000) : 999;
    push("backup", "Backup terenkripsi (.simbak) <= 14 hari", 10, 10, bakDays <= 14, bakDays === 999 ? "Belum pernah ekspor backup .simbak" : ("Terakhir " + bakDays + " hari lalu"));

    var total = items.reduce(function (a, b) { return a + b.pts; }, 0);
    var maxTotal = items.reduce(function (a, b) { return a + b.maxPts; }, 0);
    var grade = total >= 85 ? "Kuat" : (total >= 60 ? "Cukup" : "Perlu Penguatan");
    var tone = total >= 85 ? "good" : (total >= 60 ? "warn" : "bad");
    return { score: total, maxScore: maxTotal, grade: grade, tone: tone, items: items };
  }

  global.SimStore = {
    CP_BANK: CP_BANK,
    ACCENT_OPTIONS: ACCENT_OPTIONS,
    SCHOOL_KEY: SCHOOL_KEY,
    SCHOOL_LOGO_KEY: SCHOOL_LOGO_KEY,
    SCHOOL_KAB_LOGO_KEY: SCHOOL_KAB_LOGO_KEY,
    PHOTO_KEY: PHOTO_KEY,
    AGENDA_KEY: AGENDA_KEY,
    PORTAL_KEY: PORTAL_KEY,
    STUDENT_PORTAL_KEY: STUDENT_PORTAL_KEY,
    CBT_LAUNCH_KEY: CBT_LAUNCH_KEY,
    CBT_RESULTS_KEY: CBT_RESULTS_KEY,
    YEAR_SCOPED_KEYS: YEAR_SCOPED_KEYS,
    PERIOD_SCOPED_KEYS: PERIOD_SCOPED_KEYS,
    todayIso: todayIso,
    esc: esc,
    uid: uid,
    getState: getState,
    mutate: mutate,
    subscribe: subscribe,
    normalizeAcademicYear: normalizeAcademicYear,
    normalizeSemester: normalizeSemester,
    makePeriodKey: makePeriodKey,
    nextAcademicYearLabel: nextAcademicYearLabel,
    normalizeTeacherNameKey: normalizeTeacherNameKey,
    matchTeacherToStaff: matchTeacherToStaff,
    bindScheduleTeacherRefs: bindScheduleTeacherRefs,
    syncCurrentStateIntoVault: syncCurrentStateIntoVault,
    hydrateVaultFromIdb: hydrateVaultFromIdb,
    listPeriods: listPeriods,
    getPeriodContext: getPeriodContext,
    switchPeriodView: switchPeriodView,
    sealPeriodArchive: sealPeriodArchive,
    setArchivePolicy: setArchivePolicy,
    getActiveRole: getActiveRole,
    getAuthorityPolicy: getAuthorityPolicy,
    getGuruDeleteDocMode: getGuruDeleteDocMode,
    isAuthorityEnforced: isAuthorityEnforced,
    addAudit: function (actorRole, action, detail) { addAudit(actorRole, action, detail); emit(); },
    canRole: canRole,
    getAllowedWorkspaces: getAllowedWorkspaces,
    canAccessWorkspace: canAccessWorkspace,
    normalizeWaNumber: normalizeWaNumber,
    isValidWaNumber: isValidWaNumber,
    formatWaMeDigits: formatWaMeDigits,
    getWaFreshnessInfo: getWaFreshnessInfo,
    getActiveNotifications: getActiveNotifications,
    getSeenNotificationIds: getSeenNotificationIds,
    markNotificationRead: markNotificationRead,
    markAllNotificationsRead: markAllNotificationsRead,
    isNotifMuted: isNotifMuted,
    setNotifMuted: setNotifMuted,
    buildWaBroadcastList: buildWaBroadcastList,
    sanitizePartnerUrl: sanitizePartnerUrl,
    getDefaultPartnerLinks: getDefaultPartnerLinks,
    getVisiblePartnerLinks: getVisiblePartnerLinks,
    resetPartnerLinks: resetPartnerLinks,
    recordPartnerClick: recordPartnerClick,
    getPartnerClickCount: getPartnerClickCount,
    verifyStudentCredentials: verifyStudentCredentials,
    isStudentAccessComplete: isStudentAccessComplete,
    completeStudentPortalAccess: completeStudentPortalAccess,
    getActiveTeacherRecord: getActiveTeacherRecord,
    isTeacherAccessComplete: isTeacherAccessComplete,
    completeTeacherPortalAccess: completeTeacherPortalAccess,
    getVerifiedStudentSession: getVerifiedStudentSession,
    clearVerifiedStudentSession: clearVerifiedStudentSession,
    getTeacherScope: getTeacherScope,
    getMyDistributedSchedule: getMyDistributedSchedule,
    archiveGraduatedStudentsToAlumni: archiveGraduatedStudentsToAlumni,
    getTodayBellSchedule: getTodayBellSchedule,
    getLiveKioskSnapshot: getLiveKioskSnapshot,
    computeTeacherTeachingRecap: computeTeacherTeachingRecap,
    STANDARD_CLASSES_SMP: STANDARD_CLASSES_SMP,
    KEMENDIKDASMEN_SUBJECT_GROUPS: KEMENDIKDASMEN_SUBJECT_GROUPS,
    normalizeClassKey: normalizeClassKey,
    getStandardClassList: getStandardClassList,
    getKemendikdasmenSubjects: getKemendikdasmenSubjects,
    matchSubjectToOfficial: matchSubjectToOfficial,
    buildClassOptionsHtml: buildClassOptionsHtml,
    buildSubjectOptionsHtml: buildSubjectOptionsHtml,
    normalizeJournalRecord: normalizeJournalRecord,
    computeJournalAttSummary: computeJournalAttSummary,
    buildJournalAttendanceSeed: buildJournalAttendanceSeed,
    saveJournalWithAttendance: saveJournalWithAttendance,
    buildJournalTablePrintHtml: buildJournalTablePrintHtml,
    computeCrossSemesterTranscript: computeCrossSemesterTranscript,
    getApprovalStatus: getApprovalStatus,
    roleDisplayLabel: roleDisplayLabel,
    computeRawFinal: computeRawFinal,
    computeWeightedFinal: computeWeightedFinal,
    syncStudentsToModules: syncStudentsToModules,
    updateStudentCascade: updateStudentCascade,
    updateStaffCascade: updateStaffCascade,
    parseStudentRows: parseStudentRows,
    parseStudentsCsv: parseStudentsCsv,
    sampleStudentCsvTemplate: sampleStudentCsvTemplate,
    countMalformedStudents: countMalformedStudents,
    fixMalformedStudentsCascade: fixMalformedStudentsCascade,
    parseStaffRows: parseStaffRows,
    parseStaffCsv: parseStaffCsv,
    sampleStaffCsvTemplate: sampleStaffCsvTemplate,
    detectStaffDuplicates: detectStaffDuplicates,
    mergeImportedStaff: mergeImportedStaff,
    detectStudentDuplicates: detectStudentDuplicates,
    mergeImportedStudents: mergeImportedStudents,
    buildImportIssueCsv: buildImportIssueCsv,
    activeWakaDays: activeWakaDays,
    bellSlotsForPreset: bellSlotsForPreset,
    bellSlotsForDay: bellSlotsForDay,
    maxPeriodsForDay: maxPeriodsForDay,
    timeRangeForWakaEntry: timeRangeForWakaEntry,
    detectScheduleConflicts: detectScheduleConflicts,
    conflictsForCandidate: conflictsForCandidate,
    solveWakaTimetable: solveWakaTimetable,
    buildJtmSummaries: buildJtmSummaries,
    findFreeTeachersForSlot: findFreeTeachersForSlot,
    parseWakaScheduleRows: parseWakaScheduleRows,
    parseWakaScheduleCsv: parseWakaScheduleCsv,
    sampleWakaCsvTemplate: sampleWakaCsvTemplate,
    readXlsxRowsFromArrayBuffer: readXlsxRowsFromArrayBuffer,
    buildWakaXlsxBytes: buildWakaXlsxBytes,
    exportWakaXlsx: exportWakaXlsx,
    computeDataHealth: computeDataHealth,
    computeAccreditation8Snp: computeAccreditation8Snp,
    formatRupiah: formatRupiah,
    terbilang: terbilang,
    buildQrMatrixSvg: buildQrMatrixSvg,
    buildRealQrSvg: buildRealQrSvg,
    buildStudentQrPayload: buildStudentQrPayload,
    buildStaffQrPayload: buildStaffQrPayload,
    parseStudentQrPayload: parseStudentQrPayload,
    DOC_SIGN_PREFS_KEY: DOC_SIGN_PREFS_KEY,
    getDocSignPrefs: getDocSignPrefs,
    setDocSignPrefs: setDocSignPrefs,
    openPrintReport: openPrintReport,
    resolveStaffSubjects: resolveStaffSubjects,
    computeKtpCardLayout: computeKtpCardLayout,
    buildGtkKtpCardsPrintHtml: buildGtkKtpCardsPrintHtml,
    openGtkCardsPrint: openGtkCardsPrint,
    MASTER_WEEKS_BRIDGE_KEY: MASTER_WEEKS_BRIDGE_KEY,
    canManageMasterEffectiveWeeks: canManageMasterEffectiveWeeks,
    getMasterEffectiveWeeks: getMasterEffectiveWeeks,
    saveMasterEffectiveWeeks: saveMasterEffectiveWeeks,
    undoMasterEffectiveWeeks: undoMasterEffectiveWeeks,
    setMasterEffectiveWeeksLock: setMasterEffectiveWeeksLock,
    applyKaldikJatimPreset: applyKaldikJatimPreset,
    computeStudentKtpLayout: computeStudentKtpLayout,
    buildStudentKtpCardsPrintHtml: buildStudentKtpCardsPrintHtml,
    openStudentCardsPrint: openStudentCardsPrint,
    exportWordDoc: exportWordDoc,
    sanitizeDocFilename: sanitizeDocFilename,
    formatDownloadTimestamp: formatDownloadTimestamp,
    buildDocFooterHtml: buildDocFooterHtml,
    exportCsv: exportCsv,
    downloadBlob: downloadBlob,
    encryptTextAesGcm: encryptTextAesGcm,
    decryptTextAesGcm: decryptTextAesGcm,
    PIN_LOCKOUT_KEY: PIN_LOCKOUT_KEY,
    SECURITY_META_KEY: SECURITY_META_KEY,
    CUSTOM_LETTER_TPL_KEY: CUSTOM_LETTER_TPL_KEY,
    PIN_MAX_ATTEMPTS: PIN_MAX_ATTEMPTS,
    getSecurityMeta: getSecurityMeta,
    updateSecurityMeta: updateSecurityMeta,
    getPinLockoutState: getPinLockoutState,
    recordPinFailure: recordPinFailure,
    clearPinFailure: clearPinFailure,
    hashPinPbkdf2: hashPinPbkdf2,
    verifyPinStored: verifyPinStored,
    exportEncryptedBackup: exportEncryptedBackup,
    importEncryptedBackup: importEncryptedBackup,
    computeSecurityScore: computeSecurityScore,
    exportAllJson: exportAllJson,
    importAllJson: importAllJson,
    safeParse: safeParse
  };
})(window);
