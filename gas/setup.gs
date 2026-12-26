/**
 * ============================================================================
 *  26. SmartEdu_Claude-Antigravity — setup.gs (Skema Database & Safe Migration)
 *  Menggabungkan SmartEdu Enterprise (29 tabel) + Modul Koreksi LJK OMR (5 tabel)
 *  Powered by Ilyas Auliya Alqarany Spensago @2026
 *
 *  CARA PAKAI (sekali saja):
 *   1. Jalankan setupDatabase() -> membuat/memigrasi Spreadsheet tanpa menghapus data lama
 *   2. (Opsional) setGeminiApiKey('API_KEY') -> mengaktifkan AI Generator Soal & Perangkat Ajar
 *   3. (Opsional) seedDemoData() -> contoh siswa uji coba
 *   4. Deploy -> New deployment -> Web app
 *        Execute as : Me   |   Who has access : Anyone
 * ============================================================================
 */

var SETUP_VERSION_ = '2.2.1';

/**
 * Skema 29 tabel SmartEdu (kompatibel 100% dengan versi sebelumnya — tidak mengubah nama tabel eksisting).
 */
function getSchema_() {
  return {
    users: { cols: 'id,name,nip,email,role,username,password_hash,salt,apps_script_url,is_active,created_at,assigned_classes', bool: 'is_active' },
    classes: { cols: 'id,name,grade_level,phase,academic_year,homeroom_teacher,homeroom_nip,homeroom_teacher_id', num: 'grade_level' },
    subjects: { cols: 'id,name,code' },
    students: { cols: 'id,user_id,class_id,academic_year,nis,nisn,name,gender,parent_phone,exam_username,exam_password,is_blocked,created_at', bool: 'is_blocked' },
    lesson_plans: { cols: 'id,teacher_id,subject_id,class_id,type,title,semester,file_url,notes,created_at' },
    teaching_journals: { cols: 'id,teacher_id,class_id,subject_id,academic_year,semester,date,lesson_hour,topic,reflection,incident_note,photo_url,created_at' },
    attendances: { cols: 'id,journal_id,student_id,status,note' },
    stimuli: { cols: 'id,subject_id,title,content_text,word_count,cognitive_level,created_by,created_at', num: 'word_count' },
    questions: {
      cols: 'id,subject_id,stimulus_id,cp_text,tp_text,material_topic,question_indicator,cognitive_level,question_type,question_text,options_json,answer_key_json,explanation_text,scoring_rubric,max_score,difficulty_index,discrimination_index,quality_status,created_by,created_at,set_name,grade_level',
      num: 'max_score,difficulty_index,discrimination_index', json: 'options_json,answer_key_json'
    },
    exam_packages: {
      cols: 'id,title,subject_id,class_id,academic_year,semester,exam_type,duration_minutes,kkm,token,token_interval,token_expires_at,start_at,end_at,status,shuffle_questions,shuffle_options,max_violations,show_result,google_form_url,created_by,created_at',
      num: 'duration_minutes,kkm,token_interval,max_violations', bool: 'shuffle_questions,shuffle_options,show_result'
    },
    exam_package_questions: { cols: 'id,package_id,question_id,weight_score,order_number', num: 'weight_score,order_number' },
    exam_sessions: {
      cols: 'id,package_id,student_id,status,cheat_count,device_id,start_time,end_time,extra_minutes,last_seen,answered_count,draft_json,order_json,violation_log,final_score,is_passed,needs_manual,submitted_at',
      num: 'cheat_count,extra_minutes,answered_count,final_score', bool: 'is_passed,needs_manual', json: 'draft_json,order_json,violation_log'
    },
    student_answers: { cols: 'id,session_id,question_id,answer_json,earned_score,max_score,is_graded', num: 'earned_score,max_score', bool: 'is_graded', json: 'answer_json' },
    remedial_programs: { cols: 'id,package_id,student_id,program_type,final_score,weak_indicators_json,recommendation,remedial_status,remedial_form,remedial_score,remedial_date,remedial_tp,enrichment_activity,enrichment_product,enrichment_note,created_at', num: 'final_score,remedial_score', json: 'weak_indicators_json' },
    school_profiles: { cols: 'id,school_name,npsn,address,headmaster_name,headmaster_nip,logo_url,city,academic_year,semester' },
    grade_sheets: { cols: 'id,teacher_id,class_id,subject_id,academic_year,semester,kkm,config_json,created_at,updated_at', num: 'kkm', json: 'config_json' },
    grades: { cols: 'id,sheet_id,student_id,scores_json,final_score,status,updated_at', num: 'final_score', json: 'scores_json' },
    notif_items: { cols: 'id,student_id,class_id,type,month,key,phone,message,status,error,created_at,sent_at' },
    cp_refs: { cols: 'id,subject_id,grade_level,cp_text,source,status,verified_by,verified_at,created_at,updated_at', num: 'grade_level' },
    ai_usage: { cols: 'id,day,user_id,calls,updated_at', num: 'calls' },
    teaching_doc_versions: { cols: 'id,doc_id,teacher_id,title,content_json,saved_at,seq', json: 'content_json', num: 'seq' },
    paket_jobs: { cols: 'id,teacher_id,subject_id,grade_level,academic_year,semester,rows_json,done_json,total,status,created_at,updated_at', num: 'grade_level,total', json: 'rows_json,done_json' },
    rapor_notes: { cols: 'id,student_id,class_id,academic_year,semester,note,attitude,ekskul,absen,updated_at', json: 'absen' },
    schedule_slots: { cols: 'id,ord,type,label,start_time,end_time,jp_no', num: 'ord,jp_no' },
    schedule_entries: { cols: 'id,academic_year,semester,teacher_id,class_id,subject_id,day,jp_no,created_by,created_at', num: 'day,jp_no' },
    teaching_docs: { cols: 'id,teacher_id,doc_type,title,subject_id,grade_level,semester,academic_year,content_json,created_at,updated_at', num: 'grade_level', json: 'content_json' },
    calendar_events: { cols: 'id,start_date,end_date,title,type,is_holiday,source,notes,created_by,created_at', bool: 'is_holiday' },
    activity_logs: { cols: 'id,time,user_id,user_name,action,detail' },
    settings: { cols: 'key,value' },
    academic_periods: { cols: 'id,academic_year,semester,is_active,opened_at,closed_at,note', bool: 'is_active' }
  };
}

/**
 * Skema tabel Modul Koreksi LJK OMR (TANPA karakter underscore "_").
 * Kolom periode (academicYear, semester) ditambahkan di akhir agar kompatibel penuh dengan data lama.
 */
function getLjkSheetDefs_() {
  return {
    LjkTemplates: ['id', 'kode', 'nama', 'configJson', 'createdBy', 'createdAt', 'updatedAt'],
    LjkKeys: ['id', 'kodeKunci', 'teacherId', 'mapelNama', 'paket', 'kunciJson', 'tpJson', 'isLocked', 'updatedBy', 'updatedAt', 'academicYear', 'semester'],
    LjkResults: ['id', 'kodeHasil', 'teacherId', 'studentId', 'nis', 'namaPeserta', 'kelas', 'mapelNama', 'paket', 'tglUjian', 'skorAwal', 'skorAkhir', 'katrolJson', 'remedialJson', 'jawabanJson', 'fotoDriveId', 'updatedAt', 'academicYear', 'semester'],
    LjkAuditLogs: ['id', 'kodeAudit', 'waktu', 'teacherId', 'guruNama', 'aksi', 'keterangan', 'academicYear', 'semester'],
    LjkPins: ['id', 'teacherId', 'salt', 'pinHash', 'updatedAt'],
    LjkWorkspaces: ['id', 'teacherId', 'chunkIndex', 'jsonChunk', 'updatedAt', 'academicYear', 'semester']
  };
}

/**
 * Skema tabel Persuratan Resmi Nasional & E-Disposisi (TANPA karakter underscore "_").
 */
function getSuratSheetDefs_() {
  return {
    SuratDinas: ['id', 'seq', 'mailNumber', 'classCode', 'templateId', 'sifat', 'lampiran', 'dateIso', 'recipient', 'subject', 'payloadJson', 'createdBy', 'createdAt', 'updatedAt'],
    DisposisiSurat: ['id', 'agendaNo', 'mailNumber', 'letterDate', 'receivedDate', 'classCode', 'urgency', 'sender', 'subject', 'target', 'instructionsJson', 'note', 'status', 'createdBy', 'updatedAt']
  };
}

/* ------------------------------------------------------------------ */
/*  INISIALISASI UTAMA (SAFE MIGRATION / IDEMPOTEN)                    */
/* ------------------------------------------------------------------ */
function setupDatabase() {
  var props = PropertiesService.getScriptProperties();
  var ss = null, id = props.getProperty('SS_ID');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { ss = null; }
    if (ss) props.setProperty('SS_ID', ss.getId());
  }
  if (!ss) {
    ss = SpreadsheetApp.create('DATABASE - 26. SmartEdu One');
    props.setProperty('SS_ID', ss.getId());
  }
  ss.setSpreadsheetTimeZone('Asia/Jakarta');

  var sheetMap = {};
  ss.getSheets().forEach(function (s) { sheetMap[s.getName()] = s; });

  var schema = getSchema_();
  Object.keys(schema).forEach(function (name) { ensureSheet_(ss, name, schema[name].cols.split(','), sheetMap); });

  var ljkDefs = getLjkSheetDefs_();
  Object.keys(ljkDefs).forEach(function (name) { ensureSheet_(ss, name, ljkDefs[name], sheetMap); });

  var suratDefs = getSuratSheetDefs_();
  Object.keys(suratDefs).forEach(function (name) { ensureSheet_(ss, name, suratDefs[name], sheetMap); });

  var def = sheetMap['Sheet1'] || sheetMap['Sheet 1'] || sheetMap['Lembar1'];
  if (def && Object.keys(sheetMap).length > 1) ss.deleteSheet(def);

  if (!props.getProperty('TOKEN_SECRET')) props.setProperty('TOKEN_SECRET', Utilities.getUuid() + Utilities.getUuid());
  if (!props.getProperty('UPLOAD_FOLDER_ID')) props.setProperty('UPLOAD_FOLDER_ID', DriveApp.createFolder('SmartEdu Uploads').getId());
  props.setProperty('SETUP_VERSION', SETUP_VERSION_);
  if (typeof SpreadsheetApp !== 'undefined' && typeof SpreadsheetApp.flush === 'function') SpreadsheetApp.flush();

  MEMO_ = {}; SS_ = null;
  var created = seedBaseData_();
  if (typeof backfillLegacyPeriod_ === 'function') backfillLegacyPeriod_();

  Logger.log('============================================================');
  Logger.log(' SETUP SELESAI  •  26. SmartEdu One v' + SETUP_VERSION_);
  Logger.log(' Database  : ' + ss.getUrl());
  if (created.admin) Logger.log(' Login awal : username "admin"  |  password "admin123"  (WAJIB diganti setelah login)');
  Logger.log(' Berikutnya: (opsional) setGeminiApiKey(), authorizeAll(), lalu Deploy Web App.');
  Logger.log('============================================================');
  return ss.getUrl();
}

function setupSuratOnly() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SS_ID');
  var ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Spreadsheet belum terhubung. Jalankan setupDatabase() terlebih dahulu.');
  var sheetMap = {};
  ss.getSheets().forEach(function (s) { sheetMap[s.getName()] = s; });
  var suratDefs = getSuratSheetDefs_();
  Object.keys(suratDefs).forEach(function (name) { ensureSheet_(ss, name, suratDefs[name], sheetMap); });
  if (typeof SpreadsheetApp !== 'undefined' && typeof SpreadsheetApp.flush === 'function') SpreadsheetApp.flush();
  Logger.log('Tabel persuratan SuratDinas & DisposisiSurat siap dipakai.');
  return ss.getUrl();
}

function ensureSheet_(ss, name, cols, sheetMap) {
  var sh = (sheetMap && sheetMap[name]) ? sheetMap[name] : ss.getSheetByName(name);
  var created = false;
  if (!sh) {
    sh = ss.insertSheet(name);
    created = true;
    if (sheetMap) sheetMap[name] = sh;
  }
  var lastCol = sh.getLastColumn();
  var current = lastCol > 0 ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String).filter(function (x) { return x !== ''; }) : [];
  var changed = false;
  if (!current.length) {
    sh.getRange(1, 1, 1, cols.length).setValues([cols]);
    current = cols.slice();
    changed = true;
  } else {
    var missing = cols.filter(function (c) { return current.indexOf(c) < 0; });
    if (missing.length) {
      sh.getRange(1, current.length + 1, 1, missing.length).setValues([missing]);
      current = current.concat(missing);
      changed = true;
    }
  }
  // Fast path: sheet lama yang kolomnya sudah lengkap tidak diformat ulang agar terhindar dari timeout RPC Spreadsheet
  if (!created && !changed) return sh;

  var h = sh.getRange(1, 1, 1, current.length);
  h.setFontWeight('bold').setBackground('#1e293b').setFontColor('#ffffff').setHorizontalAlignment('center');
  sh.setFrozenRows(1);
  if (sh.getLastRow() <= 1) {
    var rows = Math.min(Math.max(sh.getMaxRows() - 1, 1), 100);
    sh.getRange(2, 1, rows, current.length).setNumberFormat('@');
  }
  if (!sheetMap && typeof SpreadsheetApp !== 'undefined' && typeof SpreadsheetApp.flush === 'function') SpreadsheetApp.flush();
  return sh;
}

function seedBaseData_() {
  var out = { admin: false };
  if (!dbAll_('users').length) {
    var salt = uid_() + uid_();
    dbInsert_('users', { name: 'Administrator', nip: '', email: '', role: 'ADMIN', username: 'admin', salt: salt, password_hash: hash_(salt, 'admin123'), apps_script_url: '', is_active: true });
    out.admin = true;
  }
  if (!dbAll_('school_profiles').length) {
    dbInsert_('school_profiles', { school_name: 'SMP Negeri 1 Gondang', npsn: '', address: 'Gondang, Kab. Mojokerto, Jawa Timur', headmaster_name: "SUBA'I, S.Pd.", headmaster_nip: '196812071997031003', logo_url: '', city: 'Mojokerto', academic_year: '2026/2027', semester: 'Ganjil' });
  }
  if (!dbAll_('academic_periods').length) {
    var sp0 = dbAll_('school_profiles')[0] || {};
    dbInsert_('academic_periods', { academic_year: sp0.academic_year || '2026/2027', semester: sp0.semester || 'Ganjil', is_active: true, opened_at: now_(), closed_at: '', note: 'Periode awal' });
  }
  if (!dbAll_('subjects').length) {
    var subs = [
      ['Bahasa Indonesia', 'BIN'], ['PAIBP', 'PAI'], ['Matematika', 'MTK'], ['Seni Budaya', 'SBD'],
      ['Ilmu Pengetahuan Alam', 'IPA'], ['Pendidikan Pancasila', 'PPKN'], ['Ilmu Pengetahuan Sosial', 'IPS'],
      ['Bahasa Jawa', 'BJW'], ['Bahasa Inggris', 'BIG'], ['Informatika', 'INF'], ['PJOK', 'PJOK'], ['Prakarya', 'PRK']
    ];
    dbInsertMany_('subjects', subs.map(function (s) { return { name: s[0], code: s[1] }; }));
  }
  if (!dbAll_('classes').length) {
    var cls = [];
    [['VII', 7], ['VIII', 8], ['IX', 9]].forEach(function (g) {
      ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].forEach(function (r) {
        cls.push({ name: g[0] + ' ' + r, grade_level: g[1], phase: 'D', academic_year: '2026/2027', homeroom_teacher: '' });
      });
    });
    dbInsertMany_('classes', cls);
  }
  ensureDefaultSlots_();
  var defaults = { gemini_model: 'gemini-2.5-flash', kkm_default: '75', max_violations: '3', token_interval: '15' };
  Object.keys(defaults).forEach(function (k) {
    if (!dbWhere_('settings', function (s) { return s.key === k; }).length) dbInsert_('settings', { key: k, value: defaults[k] });
  });
  return out;
}

/* ------------------------------------------------------------------ */
/*  FUNGSI BANTU ADMIN                                                 */
/* ------------------------------------------------------------------ */
function setGeminiApiKey(key) {
  key = key || 'TEMPEL_API_KEY_DI_SINI';
  if (key === 'TEMPEL_API_KEY_DI_SINI') throw new Error('Isi parameter key, mis. setGeminiApiKey("AIza..."), atau atur lewat menu Pengaturan di aplikasi.');
  PropertiesService.getScriptProperties().setProperty('GEMINI_API_KEY', key);
  Logger.log('API Key Gemini tersimpan.');
}

function resetAdminPassword() {
  var u = dbWhere_('users', function (x) { return x.username === 'admin'; })[0];
  if (!u) throw new Error('User admin tidak ditemukan.');
  setPassword_(u.id, 'admin123');
  Logger.log('Password admin direset menjadi: admin123');
}

function authorizeAll() {
  DriveApp.getRootFolder().getName();
  DocumentApp.getActiveDocument;
  FormApp.getActiveForm;
  UrlFetchApp.fetch('https://www.google.com', { muteHttpExceptions: true });
  ScriptApp.getProjectTriggers();
  Logger.log('Semua izin sudah diberikan.');
}

function seedDemoData() {
  if (!PropertiesService.getScriptProperties().getProperty('SS_ID')) throw new Error('Jalankan setupDatabase() lebih dulu.');
  var cls = dbWhere_('classes', function (c) { return c.name === 'VII A'; })[0];
  if (!cls) throw new Error('Kelas VII A tidak ditemukan.');
  if (dbWhere_('students', function (s) { return s.class_id === cls.id; }).length) { Logger.log('Kelas VII A sudah berisi siswa. Seed dilewati.'); return; }
  var names = ['Ahmad Fauzan', 'Bunga Lestari', 'Citra Ayu Pratiwi', 'Dimas Aryo Saputra', 'Eka Putri Ramadhani', 'Fajar Nugroho', 'Gita Permata Sari', 'Hafidz Maulana'];
  var rows = names.map(function (n, i) {
    var nis = '2026' + ('000' + (i + 1)).slice(-4);
    return { class_id: cls.id, academic_year: cls.academic_year || '2026/2027', nis: nis, nisn: '', name: n, gender: i % 2 ? 'P' : 'L', parent_phone: '', exam_username: nis, exam_password: String(100000 + Math.floor(Math.random() * 899999)), is_blocked: false };
  });
  dbInsertMany_('students', rows);
  Logger.log('8 siswa demo ditambahkan ke VII A.');
}

function setupStatus() {
  var p = PropertiesService.getScriptProperties();
  var ss = p.getProperty('SS_ID') ? SpreadsheetApp.openById(p.getProperty('SS_ID')) : null;
  Logger.log('Database      : ' + (ss ? ss.getUrl() : 'BELUM DIBUAT'));
  Logger.log('Versi setup   : ' + (p.getProperty('SETUP_VERSION') || '-'));
  Logger.log('API Gemini    : ' + (p.getProperty('GEMINI_API_KEY') ? 'terpasang' : 'belum diatur'));
  Logger.log('Folder upload : ' + (p.getProperty('UPLOAD_FOLDER_ID') || '-'));
}

function testDocExport() {
  var doc = DocumentApp.create('uji-ekspor-' + Date.now());
  doc.getBody().appendParagraph('Uji ekspor 26. SmartEdu One');
  doc.saveAndClose();
  var file = DriveApp.getFileById(doc.getId());
  try {
    var docx = exportDocBytes_(doc.getId(), 'docx');
    var pdf = exportDocBytes_(doc.getId(), 'pdf');
    Logger.log('OK — DOCX ' + docx.length + ' byte, PDF ' + pdf.length + ' byte.');
  } finally { file.setTrashed(true); }
}

function installBackupTrigger() {
  var info = backupTrigger_({ enable: true, hour: 2 }, null);
  Logger.log('Cadangan harian aktif (jam ' + info.hour + ', zona waktu: ' + info.tz + '). Folder: ' + info.folder_url);
}
function backupNow() { var i = doBackup_('manual', null); Logger.log('Cadangan dibuat: ' + i.name + '  ' + i.url); }
function restoreFromBackup(fileId) {
  if (!fileId) throw new Error('Isi parameter: restoreFromBackup("ID_FILE_CADANGAN").');
  var ss = SpreadsheetApp.openById(fileId);
  ['users', 'students', 'questions'].forEach(function (n) { if (!ss.getSheetByName(n)) throw new Error('Berkas ini bukan cadangan SmartEdu.'); });
  var p = PropertiesService.getScriptProperties();
  p.setProperty('PREV_SS_ID', p.getProperty('SS_ID') || '');
  p.setProperty('SS_ID', fileId);
  MEMO_ = {}; SS_ = null;
  setupDatabase();
  Logger.log('Database aktif sekarang: ' + ss.getUrl());
}
function installNotifTrigger() {
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'notifDaily'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('notifDaily').timeBased().everyDays(1).atHour(7).create();
  Logger.log('Pemicu notifikasi harian aktif.');
}
