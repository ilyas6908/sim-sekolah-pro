function verifySimSyncAccess_(p, ctx, token) {
  if (ctx && ['ADMIN', 'GURU', 'KEPSEK'].indexOf(ctx.role) >= 0) return ctx;
  if (token) {
    var sCtx = getSession_(token);
    if (sCtx && ['ADMIN', 'GURU', 'KEPSEK'].indexOf(sCtx.role) >= 0) {
      try { CacheService.getScriptCache().put('S:' + token, JSON.stringify(sCtx), 21600); } catch (e) {}
      return sCtx;
    }
  }
  var sentKey = String((p && (p.syncKey || p.sync_key)) || '').trim();
  var scopeKey = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var failSync = (typeof throttle_ === 'function') ? throttle_('SYNC:' + scopeKey) : null;
  var expected = getExistingSimSyncKey_();
  if (sentKey && expected && sentKey === expected) {
    return { role: 'SYNC_KEY', uid: 'sync_key', name: 'Perangkat Sinkron' };
  }
  if (failSync) { try { failSync(); } catch (e) {} }
  throw new Error('Autentikasi GAS atau Kunci Sinkron Sekolah tidak valid.');
}

function getQrHmacSecret_() {
  var props = PropertiesService.getScriptProperties();
  var sec = props.getProperty('QR_HMAC_SECRET');
  if (!sec) {
    sec = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    props.setProperty('QR_HMAC_SECRET', sec);
  }
  return sec;
}

function computeQrHmacHex_(payloadStr) {
  var raw = String(payloadStr || '').replace(/\|SIG:[0-9a-fA-F]+$/, '').trim();
  var sigBytes = Utilities.computeHmacSha256Signature(raw, getQrHmacSecret_());
  return sigBytes.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? ('0' + v) : v;
  }).join('').slice(0, 12).toUpperCase();
}

/** Menandatangani kode QR Surat / SK / Rapor dengan HMAC-SHA256 khusus sekolah (anti-pemalsuan). */
function simSignDocumentQr_(p, ctx) {
  var raw = String((p && p.payload) || '').replace(/\|SIG:[0-9a-fA-F]+$/, '').trim();
  if (!raw || raw.indexOf('SIMSEKOLAH|') !== 0) {
    throw new Error('Payload QR wajib diawali header SIMSEKOLAH|.');
  }
  var sig = computeQrHmacHex_(raw);
  log_(ctx, 'SIGN_DOCUMENT_QR', raw.slice(0, 80));
  return { payload: raw, sig: sig, signedQr: raw + '|SIG:' + sig };
}

/** Memverifikasi tanda tangan HMAC-SHA256 pada kode QR publik (untuk cek.html). */
function simVerifyDocumentQr_(p) {
  var raw = String((p && p.qr) || '').trim();
  if (!raw || raw.indexOf('SIMSEKOLAH|') !== 0) {
    return { valid: false, signed: false, reason: 'Format QR tidak diawali SIMSEKOLAH|.' };
  }
  var m = raw.match(/\|SIG:([0-9a-fA-F]{8,64})$/);
  if (!m) {
    return { valid: true, signed: false, reason: 'Format dokumen valid, namun belum memiliki tanda tangan kriptografi HMAC.' };
  }
  var provided = m[1].toUpperCase();
  var base = raw.replace(/\|SIG:[0-9a-fA-F]+$/, '').trim();
  var expected = computeQrHmacHex_(base);
  var ok = (provided === expected);
  return {
    valid: ok,
    signed: true,
    authentic: ok,
    sig: provided,
    reason: ok ? 'Tanda tangan digital HMAC-SHA256 ASLI & cocok dengan server sekolah.' : 'Tanda tangan digital HMAC TIDAK COCOK — dokumen berpotensi telah diubah.'
  };
}

function getSimSnapshotRev_(scope) {
  return Number(getSetting_('sim_snap_rev_' + (scope || 'simpro_default'), 0)) || 0;
}

function getNativeMasterRev_() {
  return Number(getSetting_('sim_native_master_rev', 0)) || 0;
}

function getMergedNativeRev_() {
  return Number(getSetting_('sim_snap_native_merged_rev', 0)) || 0;
}

function bumpNativeMasterRev_() {
  try {
    delete MEMO_.settings;
    var next = getNativeMasterRev_() + 1;
    setSetting_('sim_native_master_rev', next);
    return next;
  } catch (e) { return 0; }
}

function buildNativeMasterOverlay_() {
  var schRow = dbAll_('school_profiles')[0] || {};
  var per = schoolPeriod_();
  var ay = normYear_(schRow.academic_year || per.academic_year) || '2026/2027';
  var classes = classesInYear_(ay).sort(function (a, b) {
    return String(a.name || '').localeCompare(String(b.name || ''), 'id', { numeric: true });
  });
  var clsNameById = {};
  classes.forEach(function (c) { clsNameById[c.id] = c.name; });
  var students = studentsInYear_(ay).sort(function (a, b) {
    return String(clsNameById[a.class_id] || '').localeCompare(String(clsNameById[b.class_id] || ''), 'id', { numeric: true }) ||
      String(a.name || '').localeCompare(String(b.name || ''), 'id');
  }).map(function (s) {
    return {
      id: s.id,
      nis: String(s.nis || ''),
      nisn: String(s.nisn || ''),
      name: String(s.name || ''),
      gender: /^p/i.test(String(s.gender || '')) ? 'P' : 'L',
      className: String(clsNameById[s.class_id] || 'VII-A'),
      birthDate: '',
      parentPhone: String(s.parent_phone || ''),
      status: s.is_blocked ? 'Diblokir' : 'Aktif'
    };
  });
  return {
    school: {
      schoolName: String(schRow.school_name || ''),
      npsn: String(schRow.npsn || ''),
      address: String(schRow.address || ''),
      schoolCity: String(schRow.city || ''),
      principalName: String(schRow.headmaster_name || ''),
      principalNip: String(schRow.headmaster_nip || ''),
      academicYear: ay,
      semester: normSem_(schRow.semester || per.semester) || 'Ganjil'
    },
    classesList: classes.map(function (c) { return c.name; }).filter(Boolean),
    students: students
  };
}

/** Mengembalikan kunci sinkron undangan Guru/TU khusus Admin. */
function simSyncKeyInfo_(p, ctx) {
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  return {
    syncKey: ensureSimSyncKey_(),
    scope: scope,
    rev: getSimSnapshotRev_(scope)
  };
}

/** Memutar ulang kunci undangan sinkron sekolah (tautan lama otomatis tidak berlaku). */
function simSyncRotateKey_(p, ctx) {
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var nextKey = withLock_(function () {
    delete MEMO_.settings;
    var k = generateSyncKeyToken_();
    setSetting_('sim_sync_key', k);
    return k;
  });
  log_(ctx, 'ROTATE_SIM_SYNC_KEY', scope);
  return { syncKey: nextKey, scope: scope, rev: getSimSnapshotRev_(scope) };
}

/** Menyelaraskan Master Data SimStore (Sekolah, Periode, Kelas, Siswa & Jadwal Waka) ke tabel native 26. SmartEdu One. */
function normSimTeacherKey_(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/,\s*(s\.?pd\.?|m\.?pd\.?|s\.?ag\.?|s\.?kom\.?|s\.?e\.?|s\.?si\.?|s\.?h\.?|m\.?m\.?|m\.?si\.?|spd|mpd|gr\.?|dra\.?|drs\.?|hj\.?|h\.?)[\s,.]*/gi, ' ')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wakaDayNameToNum_(dayName) {
  var s = String(dayName || '').trim().toLowerCase();
  if (s.indexOf('senin') === 0 || s === '1') return 1;
  if (s.indexOf('selasa') === 0 || s === '2') return 2;
  if (s.indexOf('rabu') === 0 || s === '3') return 3;
  if (s.indexOf('kamis') === 0 || s === '4') return 4;
  if (s.indexOf('jum') === 0 || s === '5') return 5;
  if (s.indexOf('sabtu') === 0 || s === '6') return 6;
  return 0;
}

function buildSlotsFromWakaBell_(wb) {
  if (!wb || typeof wb !== 'object') return null;
  var startMin = t2m_(String(wb.startHm || '07:00').replace('.', ':'));
  if (startMin === null) startMin = 420;
  var jpMin = Math.min(60, Math.max(20, Number(wb.jpMinutes) || 40));
  var total = Math.min(14, Math.max(3, Number(wb.totalPeriods) || 8));
  var b1a = Number(wb.break1After) || 0, b1m = Number(wb.break1Min) || 0;
  var b2a = Number(wb.break2After) || 0, b2m = Number(wb.break2Min) || 0;
  var cur = startMin;
  if (wb.includeCeremony) cur += 30;
  var out = [];
  for (var p = 1; p <= total; p++) {
    var endP = cur + jpMin;
    out.push({ type: 'JP', start: m2t_(cur), end: m2t_(endP), label: '' });
    cur = endP;
    if (b1m > 0 && p === b1a && p < total) {
      var e1 = cur + Math.min(45, Math.max(5, b1m));
      out.push({ type: 'ISTIRAHAT', start: m2t_(cur), end: m2t_(e1), label: 'Istirahat 1' });
      cur = e1;
    }
    if (b2m > 0 && p === b2a && b2a !== b1a && p < total) {
      var e2 = cur + Math.min(45, Math.max(5, b2m));
      out.push({ type: 'ISTIRAHAT', start: m2t_(cur), end: m2t_(e2), label: 'Istirahat 2' });
      cur = e2;
    }
  }
  return out;
}

function syncSimMasterToNative_(parsedSnap, ctx) {
  var src = (parsedSnap && parsedSnap.data) ? parsedSnap.data : parsedSnap;
  if (!src || typeof src !== 'object') return { synced: false };
  var sch = src.school || {};
  var actPer = (src.activePeriod && src.activePeriod.academicYear) ? src.activePeriod : { academicYear: sch.academicYear, semester: sch.semester };
  var ay = normYear_(actPer.academicYear || sch.academicYear || schoolPeriod_().academic_year) || '2026/2027';
  var sem = normSem_(actPer.semester || sch.semester || schoolPeriod_().semester) || 'Ganjil';

  // 1) Profil Sekolah & Sinkron Periode Akademik (academic_periods)
  try { ensurePeriodTable_(); } catch (ePerTbl) {}
  ['classes', 'students', 'schedule_entries'].forEach(function (tn) {
    try { if (ss_().getSheetByName(tn)) ensureCol_(tn, 'academic_year'); } catch (eCol1) {}
  });
  try { if (ss_().getSheetByName('schedule_entries')) ensureCol_('schedule_entries', 'semester'); } catch (eCol2) {}
  var oldPer = schoolPeriod_();
  if (sch.schoolName || sch.npsn || sch.principalName || actPer.academicYear) {
    var curProf = dbAll_('school_profiles')[0];
    var profPatch = {};
    if (sch.schoolName) profPatch.school_name = String(sch.schoolName);
    if (sch.npsn !== undefined) profPatch.npsn = String(sch.npsn || '');
    if (sch.address !== undefined) profPatch.address = String(sch.address || '');
    if (sch.principalName !== undefined) profPatch.headmaster_name = String(sch.principalName || '');
    if (sch.principalNip !== undefined) profPatch.headmaster_nip = String(sch.principalNip || '');
    if (sch.schoolCity !== undefined) profPatch.city = String(sch.schoolCity || '');
    profPatch.academic_year = ay;
    profPatch.semester = sem;
    if (curProf) dbUpdate_('school_profiles', curProf.id, profPatch);
    else dbInsert_('school_profiles', profPatch);
  }
  if (!samePeriod_(oldPer.academic_year, oldPer.semester, ay, sem)) {
    dbWhere_('academic_periods', function (r) { return samePeriod_(r.academic_year, r.semester, oldPer.academic_year, oldPer.semester); })
      .forEach(function (r) { dbUpdate_('academic_periods', r.id, { is_active: false, closed_at: r.closed_at || now_() }); });
  }
  var exAp = dbWhere_('academic_periods', function (r) { return samePeriod_(r.academic_year, r.semester, ay, sem); })[0];
  if (exAp) {
    if (!exAp.is_active) dbUpdate_('academic_periods', exAp.id, { is_active: true, closed_at: '' });
  } else {
    dbInsert_('academic_periods', { academic_year: ay, semester: sem, is_active: true, opened_at: now_(), closed_at: '', note: 'Sinkron SIM Sekolah Pro' });
  }
  if (src.periodVault && typeof src.periodVault === 'object') {
    Object.keys(src.periodVault).forEach(function (pk) {
      var pv = src.periodVault[pk] || {};
      var pAy = normYear_(pv.academicYear || pk.split('|')[0]);
      var pSem = normSem_(pv.semester || pk.split('|')[1]);
      if (!pAy || !pSem || samePeriod_(pAy, pSem, ay, sem)) return;
      var hasRow = dbWhere_('academic_periods', function (r) { return samePeriod_(r.academic_year, r.semester, pAy, pSem); })[0];
      if (!hasRow) {
        dbInsert_('academic_periods', { academic_year: pAy, semester: pSem, is_active: false, opened_at: pv.updatedAt || now_(), closed_at: pv.archiveDate || now_(), note: pv.archiveCode ? ('Arsip ' + pv.archiveCode) : 'Periode Tersimpan' });
      }
    });
  }

  // 2) Kelas
  ensureClassHomeroomCol_();
  var classNamesSet = {};
  var wakaClasses = (src.wakaBell && Array.isArray(src.wakaBell.classesList)) ? src.wakaBell.classesList : [];
  wakaClasses.forEach(function (nm) { if (String(nm || '').trim()) classNamesSet[String(nm).trim()] = true; });
  (src.students || []).forEach(function (st) { if (st && String(st.className || '').trim()) classNamesSet[String(st.className).trim()] = true; });
  (src.wakaSchedule || []).forEach(function (wk) { if (wk && String(wk.className || '').trim()) classNamesSet[String(wk.className).trim()] = true; });
  var curClasses = classesInYear_(ay);
  var clsByNorm = {};
  curClasses.forEach(function (c) { clsByNorm[normClassKey_(c.name)] = c; });
  var newClasses = [];
  Object.keys(classNamesSet).forEach(function (nm) {
    var k = normClassKey_(nm);
    if (!k || clsByNorm[k]) return;
    var gr = gradeFromName_(nm);
    var obj = {
      id: uid_(),
      name: nm,
      grade_level: gr,
      phase: phaseForGrade_(gr),
      academic_year: ay,
      homeroom_teacher: '',
      homeroom_nip: '',
      homeroom_teacher_id: ''
    };
    newClasses.push(obj);
    clsByNorm[k] = obj;
  });
  if (newClasses.length) dbInsertMany_('classes', newClasses);

  // 3) Siswa
  ensureCol_('students', 'academic_year');
  var curStudents = studentsInYear_(ay);
  var byId = {}, byNis = {}, byNameCls = {};
  curStudents.forEach(function (s) {
    if (s.id) byId[String(s.id)] = s;
    var n = String(s.nis || '').trim();
    if (n) byNis[n] = s;
    byNameCls[String(s.name || '').trim().toLowerCase() + '|' + String(s.class_id || '')] = s;
  });
  var stuAdded = 0, stuUpdated = 0, toInsert = [];
  (src.students || []).forEach(function (st) {
    if (!st || !String(st.name || '').trim()) return;
    var clsObj = clsByNorm[normClassKey_(st.className || '')];
    var cid = clsObj ? clsObj.id : '';
    if (!cid) return;
    var nis = String(st.nis || '').trim();
    var nameClean = String(st.name).trim();
    var matched = (st.id && byId[String(st.id)]) || (nis && byNis[nis]) || byNameCls[nameClean.toLowerCase() + '|' + cid];
    var gender = /^p/i.test(String(st.gender || '')) ? 'P' : 'L';
    if (matched) {
      var patch = {};
      if (matched.name !== nameClean) patch.name = nameClean;
      if (nis && String(matched.nis || '') !== nis) patch.nis = nis;
      if (st.nisn && String(matched.nisn || '') !== String(st.nisn)) patch.nisn = String(st.nisn);
      if (matched.class_id !== cid) patch.class_id = cid;
      if (matched.gender !== gender) patch.gender = gender;
      if (st.parentPhone && String(matched.parent_phone || '') !== String(st.parentPhone)) patch.parent_phone = String(st.parentPhone);
      if (Object.keys(patch).length) { dbUpdate_('students', matched.id, patch); stuUpdated++; }
    } else {
      var creds = genCred_({ nis: nis, nisn: st.nisn, academic_year: ay });
      toInsert.push({
        id: String(st.id || uid_()),
        user_id: '',
        class_id: cid,
        academic_year: ay,
        nis: nis,
        nisn: String(st.nisn || ''),
        name: nameClean,
        gender: gender,
        parent_phone: String(st.parentPhone || ''),
        exam_username: creds.u,
        exam_password: creds.p,
        is_blocked: false,
        created_at: now_()
      });
      stuAdded++;
    }
  });
  if (toInsert.length) dbInsertMany_('students', toInsert);

  // 4) Jadwal Pelajaran Waka -> schedule_slots, subjects & schedule_entries (26. SmartEdu One)
  var schedSynced = 0;
  if (src.wakaBell && typeof src.wakaBell === 'object' && ss_().getSheetByName('schedule_slots')) {
    try {
      var builtSlots = buildSlotsFromWakaBell_(src.wakaBell);
      if (builtSlots && builtSlots.length) {
        var normSlotRows = normSlots_(builtSlots);
        dbDeleteWhere_('schedule_slots', function () { return true; });
        dbInsertMany_('schedule_slots', normSlotRows);
      }
    } catch (eBell) {}
  }
  if (Array.isArray(src.wakaSchedule) && src.wakaSchedule.length && ss_().getSheetByName('schedule_entries') && ss_().getSheetByName('subjects') && ss_().getSheetByName('users')) {
    try {
      var allUsers = dbAll_('users').filter(function (u) { return u.is_active !== false && u.role !== 'SISWA'; });
      var uByNip = {}, uByExact = {}, uByNorm = {};
      allUsers.forEach(function (u) {
        var nNip = normNip_(u.nip);
        if (nNip && nNip !== '-') uByNip[nNip] = u;
        var ex = String(u.name || '').trim().toLowerCase();
        if (ex) uByExact[ex] = u;
        var nk = normSimTeacherKey_(u.name);
        if (nk && !uByNorm[nk]) uByNorm[nk] = u;
      });
      var allSubjects = dbAll_('subjects');
      var subByKey = {}, newSubjects = [];
      allSubjects.forEach(function (sb) {
        if (sb && sb.name) subByKey[String(sb.name).trim().toLowerCase()] = sb;
      });
      src.wakaSchedule.forEach(function (wk) {
        var sName = String((wk && wk.subject) || '').trim();
        var sLow = sName.toLowerCase();
        if (!sName || subByKey[sLow]) return;
        var sCode = sName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6) || ('MP' + (newSubjects.length + 1));
        var newSub = { id: uid_(), name: sName, code: sCode };
        newSubjects.push(newSub);
        subByKey[sLow] = newSub;
      });
      if (newSubjects.length) dbInsertMany_('subjects', newSubjects);

      var maxSlotJp = scheduleSlots_().reduce(function (m, s) { return Math.max(m, s.jp_no || 0); }, 0) || 12;
      var newEntries = [], seenEntry = {};
      src.wakaSchedule.forEach(function (wk) {
        if (!wk || !wk.teacher || !wk.className || !wk.subject) return;
        var dNum = wakaDayNameToNum_(wk.day);
        if (!dNum) return;
        var clsMatch = clsByNorm[normClassKey_(wk.className)];
        var subMatch = subByKey[String(wk.subject).trim().toLowerCase()];
        var tNip = normNip_(wk.teacherNip);
        var uMatch = (tNip && tNip !== '-' && uByNip[tNip]) ||
          uByExact[String(wk.teacher).trim().toLowerCase()] ||
          uByNorm[normSimTeacherKey_(wk.teacher)];
        if (!clsMatch || !subMatch || !uMatch) return;
        var pStart = Math.max(1, Number(wk.period) || 1);
        var jpLen = Math.min(6, Math.max(1, Number(wk.jp) || 1));
        for (var k = 0; k < jpLen; k++) {
          var jn = pStart + k;
          if (jn > maxSlotJp) continue;
          var tk = dNum + '|' + jn + '|T|' + uMatch.id;
          var ck = dNum + '|' + jn + '|C|' + clsMatch.id;
          if (seenEntry[tk] || seenEntry[ck]) continue;
          seenEntry[tk] = 1; seenEntry[ck] = 1;
          newEntries.push({
            id: uid_(),
            academic_year: ay,
            semester: sem,
            teacher_id: uMatch.id,
            class_id: clsMatch.id,
            subject_id: subMatch.id,
            day: dNum,
            jp_no: jn,
            created_by: (ctx && ctx.uid) || 'sync',
            created_at: now_()
          });
        }
      });
      if (newEntries.length) {
        dbDeleteWhere_('schedule_entries', function (e) { return samePeriod_(e.academic_year, e.semester, ay, sem); });
        dbInsertMany_('schedule_entries', newEntries);
        schedSynced = newEntries.length;
      }
    } catch (eSched) {}
  }

  delete MEMO_.__periods; delete MEMO_.__schPer;
  log_(ctx, 'SIM_MASTER_TO_SHEETS', 'kelas +' + newClasses.length + ', siswa +' + stuAdded + '/upd ' + stuUpdated + ', jadwal ' + schedSynced + ' slot');
  return { synced: true, classesAdded: newClasses.length, studentsAdded: stuAdded, studentsUpdated: stuUpdated, scheduleEntriesSynced: schedSynced };
}

function simSyncMasterSheets_(p, ctx) {
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var snap = p && (p.snapshot || p.snapshotJson);
  if (typeof snap === 'string') {
    try { snap = JSON.parse(snap); } catch (e) { snap = null; }
  }
  if (!snap) {
    var rec = simSnapshotGet_({ scope: scope }, ctx, null);
    if (rec && rec.exists && rec.snapshotJson) {
      snap = JSON.parse(rec.snapshotJson);
    }
  }
  if (!snap) throw new Error('Snapshot SimStore belum tersedia untuk diselaraskan ke Sheets.');
  return withLock_(function () {
    return syncSimMasterToNative_(snap, ctx);
  });
}

/** Cek revisi snapshot secara ringan tanpa mengunduh JSON penuh. */
function simSyncStatus_(p, ctx, token) {
  verifySimSyncAccess_(p, ctx, token);
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var snapRev = getSimSnapshotRev_(scope);
  var nativeRev = getNativeMasterRev_();
  var mergedNativeRev = getMergedNativeRev_();
  var nativeDelta = nativeRev > mergedNativeRev ? (nativeRev - mergedNativeRev) : 0;
  var sh = ss_().getSheetByName('SimProSnapshots');
  if (!sh || sh.getLastRow() < 2) {
    var hasNativeSeed = dbAll_('students').length > 0 || Boolean((dbAll_('school_profiles')[0] || {}).school_name);
    var initRev = (snapRev + nativeDelta) || (hasNativeSeed ? 1 : 0);
    return {
      exists: hasNativeSeed,
      scope: scope,
      rev: initRev,
      nativeMasterRev: nativeRev,
      updated_at: hasNativeSeed ? now_() : '',
      updated_by: hasNativeSeed ? 'Google Sheets SmartEdu' : '',
      meta: null
    };
  }
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).getValues();
  var headRow = null;
  var chunks = 0;
  for (var i = 0; i < vals.length; i++) {
    var r = vals[i];
    if (String(r[0] || '') !== '' && String(r[1] || '') === scope) {
      chunks++;
      if (!headRow || Number(r[2] || 0) < Number(headRow[2] || 0)) headRow = r;
    }
  }
  if (!headRow) {
    var hasNativeOnly = dbAll_('students').length > 0 || Boolean((dbAll_('school_profiles')[0] || {}).school_name);
    return {
      exists: hasNativeOnly,
      scope: scope,
      rev: (snapRev + nativeDelta) || (hasNativeOnly ? 1 : 0),
      nativeMasterRev: nativeRev,
      updated_at: hasNativeOnly ? now_() : '',
      updated_by: hasNativeOnly ? 'Google Sheets SmartEdu' : '',
      meta: null
    };
  }
  var metaObj = null;
  try { metaObj = headRow[6] ? JSON.parse(String(headRow[6])) : null; } catch (e) {}
  var effectiveRev = (snapRev || (metaObj && Number(metaObj.rev)) || 1) + nativeDelta;
  return {
    exists: true,
    scope: scope,
    rev: effectiveRev,
    nativeMasterRev: nativeRev,
    chunks: chunks,
    updated_at: String(headRow[4] || ''),
    updated_by: String(headRow[5] || ''),
    meta: metaObj
  };
}

/** Menyimpan snapshot penuh SimStore JSON + logo + modul kustom secara terpecah agar aman batas 50rb karakter Sheets. */
var SIM_ADMIN_MASTER_KEYS_ = [
  'accentTheme', 'kktpThreshold', 'weights', 'staff', 'students',
  'wakaBell', 'wakaSchedule', 'wakaLoads', 'wakaUnavailabilities',
  'substitutes', 'wakaConfig', 'letterSettings', 'announcements',
  'archives', 'effectiveWeeks', 'authorityPolicy', 'kepsekApprovals',
  'yearVault', 'periodVault', 'periodOrder', 'activePeriod', 'archivePolicy',
  'alumni', 'bellConfig'
];
var SIM_GURU_OP_KEYS_ = [
  'documents', 'attendance', 'staffAttendance', 'leaveRequests', 'habits',
  'formativeSessions', 'grades', 'ljkSessions', 'bkPoints',
  'anecdotes', 'journals', 'questions'
];
var SIM_TAS_OP_KEYS_ = [
  'staffAttendance', 'dispositions', 'outgoingLetters', 'financeEntries', 'sarpras'
];

function mergeSnapRowsByIdGas_(baseArr, incomingArr) {
  var out = [];
  var seen = {};
  (Array.isArray(baseArr) ? baseArr : []).forEach(function (it) {
    if (!it || typeof it !== 'object') return;
    var k = String(it.id || '');
    if (k) seen[k] = out.length;
    out.push(it);
  });
  (Array.isArray(incomingArr) ? incomingArr : []).forEach(function (it) {
    if (!it || typeof it !== 'object') return;
    var k = String(it.id || '');
    if (k && seen[k] !== undefined) {
      var cur = out[seen[k]];
      var cTs = String((cur && (cur.updatedAt || cur.createdAt || cur.date)) || '');
      var nTs = String(it.updatedAt || it.createdAt || it.date || '');
      if (!cTs || (nTs && nTs >= cTs)) out[seen[k]] = it;
    } else {
      if (k) seen[k] = out.length;
      out.push(it);
    }
  });
  return out;
}

function syncPresensiGtkSheet_(snap) {
  var data = (snap && snap.data) ? snap.data : snap;
  var rows = (data && Array.isArray(data.staffAttendance)) ? data.staffAttendance : [];
  if (!rows.length) return 0;
  var cols = ['id', 'date', 'staffId', 'name', 'nip', 'role', 'method', 'status', 'checkInTime', 'checkOutTime', 'note'];
  var sh = ensureSheet_(ss_(), 'PresensiGTK', cols);
  var out = rows.slice(0, 5000).map(function (r) {
    return [
      String(r.id || ''), String(r.date || ''), String(r.staffId || ''),
      String(r.name || ''), String(r.nip || ''), String(r.role || ''),
      String(r.method || ''), String(r.status || 'HADIR'),
      String(r.checkInTime || ''), String(r.checkOutTime || ''), String(r.note || '')
    ];
  });
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, cols.length).clearContent();
  }
  if (out.length) {
    sh.getRange(2, 1, out.length, cols.length).setNumberFormat('@').setValues(out);
  }
  SpreadsheetApp.flush();
  return out.length;
}

function simSnapshotSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var rawJson = typeof p.snapshotJson === 'string'
    ? p.snapshotJson
    : (p && p.snapshot !== undefined ? JSON.stringify(p.snapshot) : '');
  if (!rawJson) throw new Error('Data snapshot SIM Sekolah Pro kosong.');
  var parsed;
  try {
    parsed = JSON.parse(rawJson);
  } catch (e) {
    throw new Error('Format JSON snapshot tidak valid.');
  }
  if (!parsed || typeof parsed !== 'object' || (!parsed.data && !parsed.state && !parsed.school)) {
    throw new Error('Struktur snapshot SIM Sekolah Pro tidak dikenali.');
  }
  var metaObj = (p && p.meta && typeof p.meta === 'object') ? Object.assign({}, p.meta) : {};
  var stamp = now_();
  var by = String((ctx && ctx.name) || 'GTK') + ' (' + String((ctx && ctx.role) || 'GURU') + ')';
  var syncKey = ensureSimSyncKey_();

  return withLock_(function () {
    delete MEMO_.settings;
    var nextRev = getSimSnapshotRev_(scope) + 1;
    metaObj.rev = nextRev;
    metaObj.publisherRole = String((ctx && ctx.role) || 'GURU');
    metaObj.publisherName = String((ctx && ctx.name) || 'GTK');

    var sh = ensureSheet_(ss_(), 'SimProSnapshots', SIM_SNAPSHOT_COLS_);
    var keepRows = [];
    var existingScopeRows = [];
    if (sh.getLastRow() > 1) {
      var vals = sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).getValues();
      vals.forEach(function (r) {
        if (!r[0]) return;
        if (String(r[1] || '') !== scope) {
          keepRows.push(r.slice(0, SIM_SNAPSHOT_COLS_.length));
        } else {
          existingScopeRows.push(r);
        }
      });
    }

    var existingSnap = null;
    if (existingScopeRows.length) {
      existingScopeRows.sort(function (a, b) { return Number(a[2] || 0) - Number(b[2] || 0); });
      try {
        var existingRaw = existingScopeRows.map(function (r) { return String(r[3] || ''); }).join('');
        existingSnap = existingRaw ? JSON.parse(existingRaw) : null;
      } catch (e) { existingSnap = null; }
    }

    var finalSnap = parsed;
    if (!isAdmin_(ctx)) {
      if (!existingSnap || (!existingSnap.data && !existingSnap.school)) {
        throw new Error('Data inti sekolah belum dipublikasikan oleh Admin. Hubungi Admin untuk Kirim Update terlebih dahulu.');
      }
      var baseData = Object.assign({}, existingSnap.data || existingSnap);
      var incData = Object.assign({}, parsed.data || parsed);
      // Pertahankan seluruh data inti milik Admin (Identitas sekolah, Siswa, GTK/Guru, TAS, Jadwal, Bobot, Kebijakan)
      var roleOps = ctx.role === 'TAS' ? SIM_TAS_OP_KEYS_ : SIM_GURU_OP_KEYS_;
      roleOps.forEach(function (k) {
        if (incData[k] !== undefined) {
          baseData[k] = mergeSnapRowsByIdGas_(baseData[k], incData[k]);
        }
      });
      if (ctx.role === 'TAS' && incData.outgoingMailSeq !== undefined) {
        baseData.outgoingMailSeq = Math.max(Number(baseData.outgoingMailSeq || 1), Number(incData.outgoingMailSeq || 1));
      }
      var nextAgendas = ctx.role === 'TAS' && Array.isArray(parsed.agendas)
        ? mergeSnapRowsByIdGas_(existingSnap.agendas, parsed.agendas)
        : (existingSnap.agendas || []);
      // Jaga agar periodVault / yearVault milik Admin juga tetap menyimpan pembaruan operasional guru periode aktif
      var basePv = (baseData.periodVault && typeof baseData.periodVault === 'object') ? baseData.periodVault : {};
      var curActPer = baseData.activePeriod || baseData.school || { academicYear: '2026/2027', semester: 'Ganjil' };
      var pKeyAct = normYear_(curActPer.academicYear || '2026/2027') + '|' + normSem_(curActPer.semester || 'Ganjil');
      if (basePv[pKeyAct] && basePv[pKeyAct].data && typeof basePv[pKeyAct].data === 'object') {
        roleOps.forEach(function (k) {
          if (baseData[k] !== undefined) basePv[pKeyAct].data[k] = baseData[k];
        });
        basePv[pKeyAct].updatedAt = stamp;
        baseData.periodVault = basePv;
      }
      var baseSyncPol = Object.assign({}, existingSnap.syncPolicy || {}, {
        masterLockedForNonAdmin: true,
        lastOpRole: ctx.role,
        lastOpName: String((ctx && ctx.name) || 'GTK')
      });
      finalSnap = Object.assign({}, existingSnap, {
        savedAt: stamp,
        rev: nextRev,
        data: baseData,
        agendas: nextAgendas,
        syncPolicy: baseSyncPol
      });
      metaObj = Object.assign({}, existingSnap.summary || metaObj, {
        rev: nextRev,
        publisherRole: baseSyncPol.publisherRole || 'ADMIN',
        publisherName: baseSyncPol.publisherName || 'Admin',
        lastOpRole: ctx.role,
        lastOpName: String((ctx && ctx.name) || 'GTK'),
        students: (baseData.students || []).length,
        staff: (baseData.staff || []).length,
        grades: (baseData.grades || []).length,
        documents: (baseData.documents || []).length
      });
    } else {
      finalSnap.rev = nextRev;
    }

    var finalJson = JSON.stringify(finalSnap);
    setSetting_('sim_snap_rev_' + scope, nextRev);
    var metaStr = clip_(JSON.stringify(metaObj));
    var chunks = [];
    for (var i = 0; i < finalJson.length; i += SIM_CHUNK_SIZE_) {
      var idx = Math.floor(i / SIM_CHUNK_SIZE_);
      chunks.push([
        uid_(),
        scope,
        String(idx),
        finalJson.substr(i, SIM_CHUNK_SIZE_),
        stamp,
        by,
        idx === 0 ? metaStr : ''
      ]);
    }
    var allOut = keepRows.concat(chunks);
    if (sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).clearContent();
    }
    if (allOut.length) {
      if (allOut.length + 1 > sh.getMaxRows()) {
        sh.insertRowsAfter(sh.getMaxRows(), allOut.length + 1 - sh.getMaxRows() + 50);
      }
      var rng = sh.getRange(2, 1, allOut.length, SIM_SNAPSHOT_COLS_.length);
      rng.setNumberFormat('@');
      rng.setValues(allOut);
    }
    var nativeRes = null;
    if (p && p.syncNative && isAdmin_(ctx)) {
      try { nativeRes = syncSimMasterToNative_(finalSnap, ctx); } catch (e) {}
    }
    try { syncPresensiGtkSheet_(finalSnap); } catch (e) {}
    setSetting_('sim_snap_native_merged_rev', getNativeMasterRev_());
    log_(ctx, 'SIM_SNAPSHOT_SYNC', scope + ' rev#' + nextRev + ' (' + chunks.length + ' chunk, ' + finalJson.length + 'B)');
    return {
      ok: true,
      scope: scope,
      rev: nextRev,
      syncKey: isAdmin_(ctx) ? syncKey : undefined,
      chunks: chunks.length,
      bytes: finalJson.length,
      updated_at: stamp,
      updated_by: by,
      meta: metaObj,
      nativeSync: nativeRes
    };
  });
}

/** Mengambil dan menggabungkan snapshot SIM Sekolah Pro terbaru dari Google Sheets. */
function simSnapshotGet_(p, ctx, token) {
  verifySimSyncAccess_(p, ctx, token);
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var snapRev = getSimSnapshotRev_(scope);
  var nativeRev = getNativeMasterRev_();
  var mergedNativeRev = getMergedNativeRev_();
  var nativeDelta = nativeRev > mergedNativeRev ? (nativeRev - mergedNativeRev) : 0;
  var sh = ss_().getSheetByName('SimProSnapshots');
  var rows = [];
  if (sh && sh.getLastRow() >= 2) {
    var vals = sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).getValues();
    rows = vals.filter(function (r) {
      return String(r[0] || '') !== '' && String(r[1] || '') === scope;
    }).sort(function (a, b) {
      return Number(a[2] || 0) - Number(b[2] || 0);
    });
  }
  var includeNative = nativeDelta > 0 || !rows.length;
  var nativeOverlay = includeNative ? buildNativeMasterOverlay_() : null;
  if (!rows.length) {
    var hasNativeData = nativeOverlay && ((nativeOverlay.students && nativeOverlay.students.length > 0) || Boolean(nativeOverlay.school && nativeOverlay.school.schoolName));
    if (!hasNativeData) {
      return { exists: false, scope: scope, rev: snapRev, snapshotJson: '', updated_at: '', updated_by: '', meta: null };
    }
    var synthSnap = {
      format: 'SIM_SEKOLAH_PRO_CLOUD_V2',
      savedAt: now_(),
      rev: snapRev + nativeDelta || 1,
      data: {
        school: nativeOverlay.school,
        wakaBell: { classesList: nativeOverlay.classesList },
        students: nativeOverlay.students
      },
      summary: {
        schoolName: nativeOverlay.school.schoolName || 'Multi-Sekolah',
        students: nativeOverlay.students.length
      }
    };
    return {
      exists: true,
      scope: scope,
      rev: synthSnap.rev,
      nativeMasterRev: nativeRev,
      nativeMaster: nativeOverlay,
      snapshotJson: JSON.stringify(synthSnap),
      chunks: 0,
      updated_at: synthSnap.savedAt,
      updated_by: 'Google Sheets SmartEdu',
      meta: synthSnap.summary
    };
  }
  var jsonStr = rows.map(function (r) { return String(r[3] || ''); }).join('');
  var metaObj = null;
  try { metaObj = rows[0][6] ? JSON.parse(String(rows[0][6])) : null; } catch (e) {}
  var effectiveRev = (snapRev || (metaObj && Number(metaObj.rev)) || 1) + nativeDelta;
  return {
    exists: Boolean(jsonStr),
    scope: scope,
    rev: effectiveRev,
    nativeMasterRev: nativeRev,
    nativeMaster: nativeOverlay,
    snapshotJson: jsonStr,
    chunks: rows.length,
    updated_at: String(rows[0][4] || ''),
    updated_by: String(rows[0][5] || ''),
    meta: metaObj
  };
}

function normSimPhoneWa_(raw) {
  var d = String(raw || '').trim().replace(/[^0-9+]/g, '').replace(/^\+/, '');
  if (!d) return '';
  if (d.indexOf('0062') === 0) d = d.slice(2);
  if (d.indexOf('620') === 0) d = '62' + d.slice(3);
  else if (d.indexOf('08') === 0) d = '62' + d.slice(1);
  else if (d.indexOf('8') === 0 && d.length >= 9) d = '62' + d;
  if (!/^628\d{8,13}$/.test(d)) return '';
  return '+' + d;
}

/** Mengizinkan Guru & Siswa/Ortu memutakhirkan No. WA aktif & status wajah miliknya tanpa membuka izin ubah data inti sekolah. */
function simUpdateContactProfile_(p, ctx, token) {
  verifySimSyncAccess_(p, ctx, token);
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var contact = (p && p.contact && typeof p.contact === 'object') ? p.contact : null;
  if (!contact || !contact.type) throw new Error('Data pembaruan kontak tidak lengkap.');
  var cType = String(contact.type).trim().toLowerCase();
  if (cType !== 'student' && cType !== 'teacher') throw new Error('Tipe kontak tidak dikenali.');

  var cleanWa = normSimPhoneWa_(contact.parentPhone || contact.phone || '');
  if (!cleanWa) throw new Error('Nomor WhatsApp aktif harus berupa 10–15 digit angka valid (diawali 08 atau 62).');

  return withLock_(function () {
    delete MEMO_.settings;
    var sh = ss_().getSheetByName('SimProSnapshots');
    if (!sh || sh.getLastRow() < 2) throw new Error('Snapshot sekolah belum tersedia di server.');
    var vals = sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).getValues();
    var keepRows = [], scopeRows = [];
    vals.forEach(function (r) {
      if (!r[0]) return;
      if (String(r[1] || '') === scope) scopeRows.push(r);
      else keepRows.push(r.slice(0, SIM_SNAPSHOT_COLS_.length));
    });
    if (!scopeRows.length) throw new Error('Snapshot scope sekolah tidak ditemukan.');
    scopeRows.sort(function (a, b) { return Number(a[2] || 0) - Number(b[2] || 0); });
    var rawSnap = scopeRows.map(function (r) { return String(r[3] || ''); }).join('');
    var parsed = rawSnap ? JSON.parse(rawSnap) : null;
    if (!parsed || typeof parsed !== 'object') throw new Error('Format snapshot server rusak.');

    var baseData = Object.assign({}, parsed.data || parsed);
    var stamp = now_();
    var updated = false;
    var actorLabel = 'Kontak Terverifikasi';

    if (cType === 'student') {
      var sid = String(contact.studentId || '').trim();
      var nis = String(contact.nis || '').trim();
      var nisn = String(contact.nisn || '').trim();
      var dobClean = String(contact.birthDate || '').trim();
      var patchStu = function (list) {
        if (!Array.isArray(list)) return list;
        return list.map(function (st) {
          if (!st) return st;
          var match = (sid && String(st.id || '') === sid) ||
            (nis && String(st.nis || '').trim() === nis) ||
            (nisn && String(st.nisn || '').trim() === nisn);
          if (!match) return st;
          if (!ctx && st.birthDate && (!dobClean || String(st.birthDate).trim() !== dobClean)) {
            return st;
          }
          updated = true;
          actorLabel = 'Ortu/Siswa: ' + String(st.name || nis);
          return Object.assign({}, st, {
            parentPhone: cleanWa,
            parentPhoneUpdatedAt: contact.parentPhoneUpdatedAt || stamp.slice(0, 10),
            faceEnrolled: Boolean(st.faceEnrolled || contact.faceEnrolled),
            faceEnrolledAt: contact.faceEnrolledAt || st.faceEnrolledAt || '',
            faceTemplateHash: contact.faceTemplateHash || st.faceTemplateHash || '',
            faceDescriptor: Array.isArray(contact.faceDescriptor) ? contact.faceDescriptor : (Array.isArray(st.faceDescriptor) ? st.faceDescriptor : null),
            faceDescriptors: Array.isArray(contact.faceDescriptors) ? contact.faceDescriptors.slice(0, 2) : (Array.isArray(st.faceDescriptors) ? st.faceDescriptors.slice(0, 2) : []),
            faceThumb: (typeof contact.faceThumb === 'string' && contact.faceThumb.indexOf('data:image/') === 0) ? contact.faceThumb : (st.faceThumb || ''),
            faceEngine: contact.faceEngine || st.faceEngine || ''
          });
        });
      };
      baseData.students = patchStu(baseData.students);
      if (baseData.yearVault && typeof baseData.yearVault === 'object') {
        Object.keys(baseData.yearVault).forEach(function (ay) {
          if (baseData.yearVault[ay] && Array.isArray(baseData.yearVault[ay].students)) {
            baseData.yearVault[ay].students = patchStu(baseData.yearVault[ay].students);
          }
        });
      }
      if (ss_().getSheetByName('students')) {
        try {
          var natStu = dbAll_('students').find(function (s) {
            return (sid && String(s.id || '') === sid) || (nis && String(s.nis || '').trim() === nis);
          });
          if (natStu) dbUpdate_('students', natStu.id, { parent_phone: cleanWa });
        } catch (eNat) {}
      }
    } else if (cType === 'teacher') {
      var tId = String(contact.staffId || '').trim();
      var tNip = String(contact.nip || '').trim();
      var tKey = normSimTeacherKey_(contact.name || '');
      if (Array.isArray(baseData.staff)) {
        baseData.staff = baseData.staff.map(function (m) {
          if (!m) return m;
          var matchT = (tId && String(m.id || '') === tId) ||
            (tNip && tNip !== '-' && String(m.nip || '').trim() === tNip) ||
            (tKey && normSimTeacherKey_(m.name || '') === tKey);
          if (!matchT) return m;
          updated = true;
          actorLabel = 'Guru: ' + String(m.name || contact.name || '-');
          return Object.assign({}, m, {
            phone: cleanWa,
            phoneUpdatedAt: contact.phoneUpdatedAt || stamp.slice(0, 10)
          });
        });
      }
    }

    if (!updated) throw new Error('Data target tidak ditemukan atau tidak cocok dengan Buku Induk / GTK.');

    var nextRev = getSimSnapshotRev_(scope) + 1;
    setSetting_('sim_snap_rev_' + scope, nextRev);
    var nextMeta = Object.assign({}, parsed.summary || {}, {
      rev: nextRev,
      lastOpRole: cType === 'student' ? 'SISWA_ORTU' : 'GURU',
      lastOpName: actorLabel
    });
    var nextSnap = Object.assign({}, parsed, {
      savedAt: stamp,
      rev: nextRev,
      data: baseData
    });
    var finalJson = JSON.stringify(nextSnap);
    var metaStr = clip_(JSON.stringify(nextMeta));
    var chunks = [];
    for (var i = 0; i < finalJson.length; i += SIM_CHUNK_SIZE_) {
      var idx = Math.floor(i / SIM_CHUNK_SIZE_);
      chunks.push([uid_(), scope, String(idx), finalJson.substr(i, SIM_CHUNK_SIZE_), stamp, actorLabel, idx === 0 ? metaStr : '']);
    }
    var allOut = keepRows.concat(chunks);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).clearContent();
    if (allOut.length) {
      if (allOut.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), allOut.length + 1 - sh.getMaxRows() + 50);
      var rng = sh.getRange(2, 1, allOut.length, SIM_SNAPSHOT_COLS_.length);
      rng.setNumberFormat('@');
      rng.setValues(allOut);
    }
    log_(ctx || { uid: actorLabel, name: actorLabel }, 'SIM_CONTACT_UPDATE', cType + ' -> ' + cleanWa);
    return { ok: true, rev: nextRev, updated: true, phone: cleanWa };
  });
}

/* ------------------------------------------------------------------ */
/*  21. PERSURATAN RESMI NASIONAL & E-DISPOSISI (26. SMARTEDU ONE)    */
/* ------------------------------------------------------------------ */
var SURAT_COLS_ = ['id', 'seq', 'mailNumber', 'classCode', 'templateId', 'sifat', 'lampiran', 'dateIso', 'recipient', 'subject', 'payloadJson', 'createdBy', 'createdAt', 'updatedAt'];
var COL_SURAT_ = { ID: 0, SEQ: 1, MAIL_NO: 2, CLASS_CODE: 3, TPL_ID: 4, SIFAT: 5, LAMPIRAN: 6, DATE_ISO: 7, RECIPIENT: 8, SUBJECT: 9, PAYLOAD: 10, CREATED_BY: 11, CREATED_AT: 12, UPDATED_AT: 13 };
var DISP_COLS_ = ['id', 'agendaNo', 'mailNumber', 'letterDate', 'receivedDate', 'classCode', 'urgency', 'sender', 'subject', 'target', 'instructionsJson', 'note', 'status', 'createdBy', 'updatedAt'];
var COL_DISP_ = { ID: 0, AGENDA_NO: 1, MAIL_NO: 2, LETTER_DATE: 3, RECV_DATE: 4, CLASS_CODE: 5, URGENCY: 6, SENDER: 7, SUBJECT: 8, TARGET: 9, INSTR_JSON: 10, NOTE: 11, STATUS: 12, CREATED_BY: 13, UPDATED_AT: 14 };

function nowJakarta_() {
  return Utilities.formatDate(new Date(), TZ_, 'yyyy-MM-dd HH:mm:ss');
}

function readSheetDisplayRows_(sheetName, cols) {
  var sh = ensureSheet_(ss_(), sheetName, cols);
  var lastRow = sh.getLastRow();
  if (lastRow <= 1) return { sh: sh, rows: [] };
  var vals = sh.getRange(2, 1, lastRow - 1, cols.length).getDisplayValues();
  var out = [];
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim() === '') continue;
    out.push({ rIdx: i + 2, row: vals[i] });
  }
  return { sh: sh, rows: out };
}

function parseSuratRow_(r) {
  var rec = {};
  try { rec = r[COL_SURAT_.PAYLOAD] ? JSON.parse(String(r[COL_SURAT_.PAYLOAD])) : {}; } catch (e) { rec = {}; }
  rec.id = String(r[COL_SURAT_.ID] || '');
  rec.seq = Number(r[COL_SURAT_.SEQ]) || 1;
  rec.mailNumber = String(r[COL_SURAT_.MAIL_NO] || rec.mailNumber || '');
  rec.classCode = String(r[COL_SURAT_.CLASS_CODE] || rec.classCode || '');
  rec.tplId = String(r[COL_SURAT_.TPL_ID] || rec.tplId || 'undangan');
  rec.templateId = rec.tplId;
  rec.sifat = String(r[COL_SURAT_.SIFAT] || rec.sifat || 'Biasa');
  rec.lampiran = String(r[COL_SURAT_.LAMPIRAN] || rec.lampiran || '-');
  rec.dateIso = String(r[COL_SURAT_.DATE_ISO] || rec.dateIso || today_());
  rec.recipient = String(r[COL_SURAT_.RECIPIENT] || rec.recipient || '');
  rec.subject = String(r[COL_SURAT_.SUBJECT] || rec.subject || '');
  rec.createdBy = String(r[COL_SURAT_.CREATED_BY] || '');
  rec.createdAt = String(r[COL_SURAT_.CREATED_AT] || '');
  rec.updatedAt = String(r[COL_SURAT_.UPDATED_AT] || '');
  return rec;
}

function parseDispRow_(r) {
  var instrs = [];
  try { instrs = r[COL_DISP_.INSTR_JSON] ? JSON.parse(String(r[COL_DISP_.INSTR_JSON])) : []; } catch (e) { instrs = []; }
  return {
    id: String(r[COL_DISP_.ID] || ''),
    agendaNo: String(r[COL_DISP_.AGENDA_NO] || ''),
    mailNumber: String(r[COL_DISP_.MAIL_NO] || ''),
    letterDate: String(r[COL_DISP_.LETTER_DATE] || ''),
    receivedDate: String(r[COL_DISP_.RECV_DATE] || ''),
    classCode: String(r[COL_DISP_.CLASS_CODE] || ''),
    urgency: String(r[COL_DISP_.URGENCY] || 'Biasa'),
    sender: String(r[COL_DISP_.SENDER] || ''),
    subject: String(r[COL_DISP_.SUBJECT] || ''),
    target: String(r[COL_DISP_.TARGET] || ''),
    instructions: Array.isArray(instrs) ? instrs : [],
    note: String(r[COL_DISP_.NOTE] || ''),
    status: String(r[COL_DISP_.STATUS] || 'Baru'),
    createdBy: String(r[COL_DISP_.CREATED_BY] || ''),
    updatedAt: String(r[COL_DISP_.UPDATED_AT] || '')
  };
}

function mailList_(p, ctx) {
  var res = readSheetDisplayRows_('SuratDinas', SURAT_COLS_);
  var maxSeq = 0;
  var rows = res.rows.map(function (entry) {
    var obj = parseSuratRow_(entry.row);
    if (obj.seq > maxSeq) maxSeq = obj.seq;
    return obj;
  }).reverse();
  var cfg = null;
  try {
    var rawCfg = getSetting_('sim_letter_cfg', '');
    if (rawCfg) cfg = JSON.parse(rawCfg);
  } catch (e) { cfg = null; }
  return { rows: rows, seq: maxSeq + 1, settings: cfg };
}

function mailNextNumber_(p, ctx) {
  return withLock_(function () {
    var res = readSheetDisplayRows_('SuratDinas', SURAT_COLS_);
    var maxSeq = 0;
    res.rows.forEach(function (entry) {
      var n = Number(entry.row[COL_SURAT_.SEQ]) || 0;
      if (n > maxSeq) maxSeq = n;
    });
    return { seq: maxSeq + 1 };
  });
}

function mailConfigSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var cfg = (p && p.settings && typeof p.settings === 'object') ? p.settings : {};
  return withLock_(function () {
    setSetting_('sim_letter_cfg', JSON.stringify(cfg));
    SpreadsheetApp.flush();
    log_(ctx, 'SIMPAN_KOP_SURAT', String(cfg.numberPattern || ''));
    return { ok: true, settings: cfg };
  });
}

function mailSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var item = (p && p.item && typeof p.item === 'object') ? Object.assign({}, p.item) : {};
  var subj = String(item.subject || '').trim();
  if (!subj) throw new Error('Perihal / Hal surat wajib diisi.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('SuratDinas', SURAT_COLS_);
    var maxSeq = 0, matchEntry = null;
    var targetId = String(item.id || '').trim();
    res.rows.forEach(function (entry) {
      var n = Number(entry.row[COL_SURAT_.SEQ]) || 0;
      if (n > maxSeq) maxSeq = n;
      if (targetId && String(entry.row[COL_SURAT_.ID]) === targetId) matchEntry = entry;
    });
    var id = targetId || ('ltr_' + uid_());
    var seq = Number(item.seq) > 0 ? Number(item.seq) : (matchEntry ? (Number(matchEntry.row[COL_SURAT_.SEQ]) || 1) : (maxSeq + 1));
    var stamp = nowJakarta_();
    item.id = id;
    item.seq = seq;
    item.updatedAt = stamp;
    if (!item.createdAt) item.createdAt = stamp;
    var rowOut = new Array(SURAT_COLS_.length);
    rowOut[COL_SURAT_.ID] = id;
    rowOut[COL_SURAT_.SEQ] = String(seq);
    rowOut[COL_SURAT_.MAIL_NO] = String(item.mailNumber || '-').trim();
    rowOut[COL_SURAT_.CLASS_CODE] = String(item.classCode || '').trim();
    rowOut[COL_SURAT_.TPL_ID] = String(item.tplId || item.templateId || 'undangan').trim();
    rowOut[COL_SURAT_.SIFAT] = String(item.sifat || 'Biasa').trim();
    rowOut[COL_SURAT_.LAMPIRAN] = String(item.lampiran || '-').trim();
    rowOut[COL_SURAT_.DATE_ISO] = String(item.dateIso || today_()).trim();
    rowOut[COL_SURAT_.RECIPIENT] = String(item.recipient || '').trim();
    rowOut[COL_SURAT_.SUBJECT] = subj;
    rowOut[COL_SURAT_.PAYLOAD] = clip_(JSON.stringify(item));
    rowOut[COL_SURAT_.CREATED_BY] = String((matchEntry && matchEntry.row[COL_SURAT_.CREATED_BY]) || (ctx && ctx.name) || '');
    rowOut[COL_SURAT_.CREATED_AT] = String((matchEntry && matchEntry.row[COL_SURAT_.CREATED_AT]) || stamp);
    rowOut[COL_SURAT_.UPDATED_AT] = stamp;

    var writeRow = matchEntry ? matchEntry.rIdx : (res.sh.getLastRow() + 1);
    if (writeRow > res.sh.getMaxRows()) res.sh.insertRowsAfter(res.sh.getMaxRows(), 50);
    var rng = res.sh.getRange(writeRow, 1, 1, SURAT_COLS_.length);
    rng.setNumberFormat('@');
    rng.setValues([rowOut]);
    SpreadsheetApp.flush();
    log_(ctx, 'SIMPAN_SURAT', rowOut[COL_SURAT_.MAIL_NO] + ' — ' + subj);
    return { ok: true, item: item };
  });
}

function mailDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var id = String((p && p.id) || '').trim();
  if (!id) throw new Error('ID surat tidak valid.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('SuratDinas', SURAT_COLS_);
    for (var i = res.rows.length - 1; i >= 0; i--) {
      if (String(res.rows[i].row[COL_SURAT_.ID]) === id) {
        res.sh.deleteRow(res.rows[i].rIdx);
        SpreadsheetApp.flush();
        log_(ctx, 'HAPUS_SURAT', id);
        return { ok: true };
      }
    }
    return { ok: true };
  });
}

function dispList_(p, ctx) {
  var res = readSheetDisplayRows_('DisposisiSurat', DISP_COLS_);
  var rows = res.rows.map(function (entry) { return parseDispRow_(entry.row); }).reverse();
  return { rows: rows };
}

function dispSave_(p, ctx) {
  var item = (p && p.item && typeof p.item === 'object') ? Object.assign({}, p.item) : {};
  var subj = String(item.subject || '').trim();
  if (!subj) throw new Error('Perihal surat masuk wajib diisi.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('DisposisiSurat', DISP_COLS_);
    var maxAgd = 0, matchEntry = null;
    var targetId = String(item.id || '').trim();
    res.rows.forEach(function (entry) {
      var m = String(entry.row[COL_DISP_.AGENDA_NO] || '').match(/(\d+)$/);
      if (m) {
        var num = Number(m[1]);
        if (!isNaN(num) && num > maxAgd) maxAgd = num;
      }
      if (targetId && String(entry.row[COL_DISP_.ID]) === targetId) matchEntry = entry;
    });
    var id = targetId || ('dsp_' + uid_());
    var ym = Utilities.formatDate(new Date(), TZ_, 'yyyyMM');
    var agendaNo = String(item.agendaNo || '').trim() || ('AGD-' + ym + '-' + String(maxAgd + 1).padStart(3, '0'));
    var stamp = nowJakarta_();
    var rowOut = new Array(DISP_COLS_.length);
    rowOut[COL_DISP_.ID] = id;
    rowOut[COL_DISP_.AGENDA_NO] = agendaNo;
    rowOut[COL_DISP_.MAIL_NO] = String(item.mailNumber || '-').trim();
    rowOut[COL_DISP_.LETTER_DATE] = String(item.letterDate || today_()).trim();
    rowOut[COL_DISP_.RECV_DATE] = String(item.receivedDate || today_()).trim();
    rowOut[COL_DISP_.CLASS_CODE] = String(item.classCode || '').trim();
    rowOut[COL_DISP_.URGENCY] = String(item.urgency || 'Biasa').trim();
    rowOut[COL_DISP_.SENDER] = String(item.sender || 'Eksternal').trim();
    rowOut[COL_DISP_.SUBJECT] = subj;
    rowOut[COL_DISP_.TARGET] = String(item.target || '').trim();
    rowOut[COL_DISP_.INSTR_JSON] = clip_(JSON.stringify(Array.isArray(item.instructions) ? item.instructions : []));
    rowOut[COL_DISP_.NOTE] = String(item.note || '').trim();
    rowOut[COL_DISP_.STATUS] = String(item.status || 'Baru').trim();
    rowOut[COL_DISP_.CREATED_BY] = String((matchEntry && matchEntry.row[COL_DISP_.CREATED_BY]) || (ctx && ctx.name) || '');
    rowOut[COL_DISP_.UPDATED_AT] = stamp;

    var writeRow = matchEntry ? matchEntry.rIdx : (res.sh.getLastRow() + 1);
    if (writeRow > res.sh.getMaxRows()) res.sh.insertRowsAfter(res.sh.getMaxRows(), 50);
    var rng = res.sh.getRange(writeRow, 1, 1, DISP_COLS_.length);
    rng.setNumberFormat('@');
    rng.setValues([rowOut]);
    SpreadsheetApp.flush();
    log_(ctx, 'SIMPAN_DISPOSISI', agendaNo + ' — ' + subj);
    return { ok: true, item: parseDispRow_(rowOut) };
  });
}

function dispDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var id = String((p && p.id) || '').trim();
  if (!id) throw new Error('ID disposisi tidak valid.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('DisposisiSurat', DISP_COLS_);
    for (var i = res.rows.length - 1; i >= 0; i--) {
      if (String(res.rows[i].row[COL_DISP_.ID]) === id) {
        res.sh.deleteRow(res.rows[i].rIdx);
        SpreadsheetApp.flush();
        log_(ctx, 'HAPUS_DISPOSISI', id);
        return { ok: true };
      }
    }
    return { ok: true };
  });
}

/* ------------------------------------------------------------------ */
/*  MULTI-PROVIDER FREE AI FALLBACK & BANK MODUL BERSAMA (BankModul)   */
/* ------------------------------------------------------------------ */
var MODUL_BANK_COLS_ = ['id', 'type', 'fase', 'subject', 'class_name', 'duration', 'title', 'objectives', 'steps', 'assessment', 'author', 'source', 'updated_at'];

function aiProvidersStatus_() {
  var props = PropertiesService.getScriptProperties();
  return {
    gemini: !!props.getProperty('GEMINI_API_KEY'),
    geminiModel: geminiModel_(),
    openrouter: !!props.getProperty('OPENROUTER_API_KEY'),
    openrouterModel: String(props.getProperty('OPENROUTER_FREE_MODEL') || 'openrouter/free'),
    groq: !!props.getProperty('GROQ_API_KEY'),
    groqModel: String(props.getProperty('GROQ_MODEL') || 'llama-3.3-70b-versatile')
  };
}

function callGeminiOnly_(system, prompt, jsonMode) {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('GEMINI_API_KEY belum diatur.');
  var body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.75, maxOutputTokens: 8192, responseMimeType: jsonMode ? 'application/json' : 'text/plain' }
  };
  var candidates = [geminiModel_(), GEMINI_DEFAULT_, 'gemini-flash-latest'].filter(function (m, i, a) { return a.indexOf(m) === i; });
  var lastErr = '';
  for (var c = 0; c < candidates.length; c++) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + candidates[c] + ':generateContent';
    var res = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true });
    var code = res.getResponseCode();
    var json = {}; try { json = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
    if (code === 200) {
      var parts = (((json.candidates || [])[0] || {}).content || {}).parts || [];
      var text = parts.filter(function (x) { return !x.thought && x.text; }).map(function (x) { return x.text; }).join('');
      if (!text) throw new Error('Gemini tidak mengembalikan teks.');
      return { text: text, provider: 'Gemini Free', model: candidates[c] };
    }
    lastErr = 'Gemini ' + code + ' (' + candidates[c] + '): ' + ((json.error && json.error.message) || 'gagal');
    if (code !== 404 && code !== 400) break;
  }
  throw new Error(lastErr);
}

function callOpenAiCompat_(url, apiKey, model, providerName, system, prompt, jsonMode, extraHeaders) {
  var hdr = { Authorization: 'Bearer ' + apiKey };
  if (extraHeaders) { Object.keys(extraHeaders).forEach(function (k) { hdr[k] = extraHeaders[k]; }); }
  var payload = {
    model: model,
    temperature: 0.7,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: prompt }
    ]
  };
  if (jsonMode) payload.response_format = { type: 'json_object' };
  var res = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', headers: hdr, payload: JSON.stringify(payload), muteHttpExceptions: true });
  var code = res.getResponseCode();
  var json = {}; try { json = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (code !== 200) {
    throw new Error(providerName + ' ' + code + ': ' + ((json.error && json.error.message) || 'gagal'));
  }
  var msg = (((json.choices || [])[0] || {}).message || {}).content || '';
  if (!msg) throw new Error(providerName + ' tidak mengembalikan teks.');
  return { text: msg, provider: providerName, model: model };
}

/** Fallback berantai: Gemini Free -> OpenRouter (:free) -> Groq Free. */
function callAiMultiProvider_(system, prompt, jsonMode) {
  var props = PropertiesService.getScriptProperties();
  var errs = [];
  if (props.getProperty('GEMINI_API_KEY') || props.getProperty('OPENROUTER_API_KEY') || props.getProperty('GROQ_API_KEY')) {
    aiQuotaCheck_();
  } else {
    throw new Error('Belum ada API Key AI (GEMINI_API_KEY / OPENROUTER_API_KEY / GROQ_API_KEY). Gunakan mode 0-Token Salin Prompt Super.');
  }
  if (props.getProperty('GEMINI_API_KEY')) {
    try { return callGeminiOnly_(system, prompt, jsonMode); } catch (e1) { errs.push(String(e1.message || e1)); }
  }
  var orKey = props.getProperty('OPENROUTER_API_KEY');
  if (orKey) {
    try {
      var orModel = String(props.getProperty('OPENROUTER_FREE_MODEL') || 'openrouter/free').trim();
      return callOpenAiCompat_('https://openrouter.ai/api/v1/chat/completions', orKey, orModel, 'OpenRouter Free', system, prompt, false, { 'HTTP-Referer': 'https://sim-sekolah-pro.vercel.app', 'X-Title': 'SIM Sekolah Pro' });
    } catch (e2) { errs.push(String(e2.message || e2)); }
  }
  var gqKey = props.getProperty('GROQ_API_KEY');
  if (gqKey) {
    try {
      var gqModel = String(props.getProperty('GROQ_MODEL') || 'llama-3.3-70b-versatile').trim();
      return callOpenAiCompat_('https://api.groq.com/openai/v1/chat/completions', gqKey, gqModel, 'Groq Free', system, prompt, jsonMode, null);
    } catch (e3) { errs.push(String(e3.message || e3)); }
  }
  throw new Error('Semua provider AI gratis gagal: ' + errs.join(' | '));
}

function modulBankList_(p) {
  var res = readSheetDisplayRows_('BankModul', MODUL_BANK_COLS_);
  var q = String((p && p.q) || '').toLowerCase().trim();
  var subj = String((p && p.subject) || '').toLowerCase().trim();
  var items = res.rows.map(function (entry) {
    var r = entry.row;
    return {
      id: String(r[0] || ''), type: String(r[1] || 'MODUL_AJAR'), fase: String(r[2] || ''),
      subject: String(r[3] || ''), className: String(r[4] || ''), duration: String(r[5] || ''),
      title: String(r[6] || ''), objectives: String(r[7] || ''), steps: String(r[8] || ''),
      assessment: String(r[9] || ''), author: String(r[10] || ''), source: String(r[11] || 'BankModul'),
      updatedAt: String(r[12] || '')
    };
  }).filter(function (x) {
    if (!x.title) return false;
    if (subj && x.subject.toLowerCase().indexOf(subj) < 0) return false;
    if (q && (x.title + ' ' + x.subject + ' ' + x.objectives).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
  return { items: items.reverse() };
}

function modulBankSave_(p, ctx) {
  var m = (p && p.module) || p || {};
  var title = String(m.title || '').trim();
  if (!title) throw new Error('Judul modul wajib diisi.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('BankModul', MODUL_BANK_COLS_);
    var id = String(m.id || ('mb-' + new Date().getTime())).trim();
    var match = null;
    for (var i = 0; i < res.rows.length; i++) {
      if (String(res.rows[i].row[0]) === id) { match = res.rows[i]; break; }
    }
    var rowOut = [
      id, String(m.type || 'MODUL_AJAR'), String(m.fase || 'Fase D (SMP 7-9)'),
      String(m.subject || ''), String(m.className || ''), String(m.duration || '2 x 40 Menit'),
      title, String(m.objectives || ''), String(m.steps || ''), String(m.assessment || ''),
      String((ctx && ctx.name) || m.author || 'Guru'), String(m.source || 'BankModul'), nowJakarta_()
    ];
    var writeRow = match ? match.rIdx : (res.sh.getLastRow() + 1);
    if (writeRow > res.sh.getMaxRows()) res.sh.insertRowsAfter(res.sh.getMaxRows(), 50);
    var rng = res.sh.getRange(writeRow, 1, 1, MODUL_BANK_COLS_.length);
    rng.setNumberFormat('@');
    rng.setValues([rowOut]);
    SpreadsheetApp.flush();
    return { ok: true, id: id, title: title };
  });
}

function modulBankDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var id = String((p && p.id) || '').trim();
  if (!id) throw new Error('ID modul tidak valid.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('BankModul', MODUL_BANK_COLS_);
    for (var i = res.rows.length - 1; i >= 0; i--) {
      if (String(res.rows[i].row[0]) === id) {
        res.sh.deleteRow(res.rows[i].rIdx);
        SpreadsheetApp.flush();
        return { ok: true };
      }
    }
    return { ok: true };
  });
}

function aiModulFree_(p, ctx) {
  var d = (p && p.doc) || {};
  var lokal = String((p && p.localContext) || 'SMPN 1 Gondang, Kab. Mojokerto').trim();
  var dif = String((p && p.diffMode) || 'Reguler + Remedial + Pengayaan').trim();
  var extra = String((p && p.extra) || '').trim();
  var sys = 'Anda adalah pakar Kurikulum Merdeka & Pembelajaran Mendalam (Deep Learning) SMP Indonesia. Balas HANYA JSON murni sesuai skema.';
  var prompt = 'Susun 1 perangkat ajar lengkap tanpa data pribadi siswa.\n' +
    '- Jenis: ' + (d.type || 'MODUL_AJAR') + '\n- Mapel: ' + (d.subject || 'Bahasa Indonesia') +
    '\n- Fase/Kelas: ' + (d.fase || 'Fase D') + ' / ' + (d.className || 'VII-A') +
    '\n- Topik: ' + (d.title || 'Materi Inti') + '\n- Alokasi: ' + (d.duration || '2 x 40 Menit') +
    '\n- Konteks Lokal: ' + lokal + '\n- Diferensiasi: ' + dif + (extra ? '\n- Catatan: ' + extra : '') +
    '\n\nKunci JSON wajib: {"type":"","fase":"","subject":"","title":"","className":"","duration":"","objectives":"","steps":"","assessment":""}';
  var out = callAiMultiProvider_(sys, prompt, true);
  var parsed = parseJson_(out.text);
  var saved = false;
  if (p && p.saveToBank && parsed && parsed.title) {
    try {
      modulBankSave_({ module: Object.assign({}, parsed, { source: out.provider }) }, ctx);
      saved = true;
    } catch (e) {}
  }
  return { module: parsed, provider: out.provider, model: out.model, savedToBank: saved };
}
