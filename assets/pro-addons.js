(function (global) {
  "use strict";

  function S() { return global.SimStore; }
  function Ico() { return global.SimIcons; }
  function Ui() { return global.SimUi; }
  function ico(name, size) {
    return Ico() && typeof Ico().get === "function" ? Ico().get(name, size || 16) : "";
  }

  // =========================================================================
  // 1. ENGINE BEL SEKOLAH OTOMATIS (HARMONIC CHIME + BILINGUAL ID/EN TTS)
  // =========================================================================
  var firedBellKeys = {};
  var _bellIntervalId = null;
  var _speechSeqToken = 0;
  var _activeAudioEl = null;

  // --- IndexedDB Vault for Custom MP3/WAV/OGG School Bell Audio ---
  var BELL_DB_NAME = "sim_bell_audio_v1";
  var BELL_STORE_NAME = "audio_clips";
  var _bellDbPromise = null;

  function openBellDb() {
    if (_bellDbPromise) return _bellDbPromise;
    _bellDbPromise = new Promise(function (resolve, reject) {
      if (!global.indexedDB || typeof global.indexedDB.open !== "function") {
        reject(new Error("IndexedDB tidak tersedia"));
        return;
      }
      var req = global.indexedDB.open(BELL_DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(BELL_STORE_NAME)) {
          db.createObjectStore(BELL_STORE_NAME);
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error("Gagal membuka DB audio")); };
    });
    return _bellDbPromise;
  }

  var BellAudioVault = {
    save: function (slot, fileOrBlob) {
      return openBellDb().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(BELL_STORE_NAME, "readwrite");
          tx.objectStore(BELL_STORE_NAME).put(fileOrBlob, String(slot));
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { reject(tx.error || new Error("Gagal menyimpan audio")); };
        });
      });
    },
    get: function (slot) {
      return openBellDb().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(BELL_STORE_NAME, "readonly");
          var req = tx.objectStore(BELL_STORE_NAME).get(String(slot));
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { reject(req.error || new Error("Gagal membaca audio")); };
        });
      }).catch(function () { return null; });
    },
    remove: function (slot) {
      return openBellDb().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(BELL_STORE_NAME, "readwrite");
          tx.objectStore(BELL_STORE_NAME).delete(String(slot));
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { reject(tx.error || new Error("Gagal menghapus audio")); };
        });
      }).catch(function () { return false; });
    }
  };

  function clamp01(v, fallback) {
    var n = Number(v);
    if (!isFinite(n)) return fallback;
    return Math.min(1, Math.max(0, n));
  }

  function applyPlaceholders(tpl, vars) {
    return String(tpl || "").replace(/\{(label|enLabel|hhmm|subject|className|warnMin)\}/g, function (_, k) {
      return vars && vars[k] !== undefined ? String(vars[k]) : "";
    });
  }

  var FEMALE_VOICE_HINTS = /gadis|damayanti|aria|jenny|sonia|libby|samantha|victoria|karen|moira|tessa|fiona|zira|ava|emma|clara|maya|sari|female|woman|girl|indonesia female|english.*female|google bahasa indonesia|google uk english female|google us english/i;
  var MALE_VOICE_HINTS = /ardi|david|mark|george|ryan|guy|daniel|alex|oliver|thomas|lee|rishi|james|male|man|boy|google uk english male/i;
  var NATURAL_HINTS = /natural|neural|online|enhanced|premium|google|microsoft/i;

  function getAvailableVoices() {
    try {
      if (!global.speechSynthesis || typeof global.speechSynthesis.getVoices !== "function") return [];
      return global.speechSynthesis.getVoices() || [];
    } catch (e) {
      return [];
    }
  }

  function scoreVoice(v, langPrefix, gender) {
    if (!v) return -999;
    var lang = String(v.lang || "").toLowerCase();
    var name = String(v.name || "") + " " + String(v.voiceURI || "");
    var score = 0;
    if (lang.indexOf(langPrefix) === 0) score += 100;
    else if (langPrefix === "id" && /bahasa|indo|ms-my/i.test(name + " " + lang)) score += 35;
    else return -500;

    if (NATURAL_HINTS.test(name)) score += 28;
    if (/online|neural|natural/i.test(name)) score += 22;
    if (langPrefix === "en" && /en-gb|en-us/i.test(lang)) score += 10;

    var isF = FEMALE_VOICE_HINTS.test(name);
    var isM = MALE_VOICE_HINTS.test(name);
    if (gender === "female") {
      if (isF) score += 40;
      if (isM && !/female/i.test(name)) score -= 35;
    } else if (gender === "male") {
      if (isM) score += 40;
      if (isF && !/male/i.test(name)) score -= 30;
    }
    return score;
  }

  function pickBestVoice(langPrefix, gender, preferredUri) {
    var voices = getAvailableVoices();
    if (!voices.length) return null;
    if (preferredUri) {
      var exact = voices.find(function (v) { return v.voiceURI === preferredUri || v.name === preferredUri; });
      if (exact) return exact;
    }
    var best = null;
    var bestScore = -400;
    voices.forEach(function (v) {
      var sc = scoreVoice(v, langPrefix, gender);
      if (sc > bestScore) { bestScore = sc; best = v; }
    });
    return best;
  }

  function getPitchForVoice(gender, tone, hasNativeGenderMatch) {
    if (tone === "formal") {
      if (gender === "male") return hasNativeGenderMatch ? 0.92 : 0.78;
      return hasNativeGenderMatch ? 1.01 : 1.08;
    }
    if (tone === "warm") {
      if (gender === "male") return hasNativeGenderMatch ? 0.96 : 0.84;
      return hasNativeGenderMatch ? 1.06 : 1.14;
    }
    // melodious (default)
    if (gender === "male") return hasNativeGenderMatch ? 0.95 : 0.82;
    return hasNativeGenderMatch ? 1.05 : 1.12;
  }

  function translateSlotLabelToEn(label, kind) {
    var s = String(label || "").trim();
    if (kind === "pulang" || /pulang/i.test(s)) return "dismissal";
    var mJam = s.match(/jam\s*(?:ke[- ]?)?(\d+)/i);
    if (mJam) return "Period " + mJam[1];
    var mIst = s.match(/istirahat\s*(?:ke[- ]?)?(\d+|pertama|kedua|ketiga)?/i);
    if (mIst) {
      var idx = mIst[1] ? (" " + mIst[1].replace(/pertama/i, "1").replace(/kedua/i, "2").replace(/ketiga/i, "3")) : "";
      return "break time" + idx;
    }
    if (/upacara/i.test(s)) return "the flag ceremony";
    if (/literasi|tadarus|pembiasaan/i.test(s)) return "morning literacy session";
    if (/sholat|shalat|dzuhur|zuhur|jumat/i.test(s)) return "prayer break";
    return s || "the next lesson";
  }

  function buildBellAnnouncement(kind, meta, cfgOverride) {
    var st = S() && S().getState ? S().getState() : {};
    var cfg = cfgOverride || st.bellConfig || {};
    var tone = cfg.voiceTone || "melodious";
    var mode = cfg.voiceLangMode || "bilingual";
    meta = meta || {};
    var label = meta.label || (kind === "istirahat" ? "Istirahat Pertama" : kind === "pulang" ? "Pulang" : "Jam Pelajaran");
    var enLabel = translateSlotLabelToEn(label, kind);
    var hhmm = meta.hhmm || "";
    var timeId = hhmm ? (", pukul " + hhmm) : "";
    var timeEn = hhmm ? (" at " + hhmm) : "";

    var idText = "";
    var enText = "";
    var jvText = "";
    if (kind === "warning") {
      var wm = meta.warnMin || 5;
      var subj = meta.subject || "mata pelajaran";
      var cls = meta.className || "kelas Anda";
      idText = "Pengingat " + wm + " menit lagi, jadwal mengajar " + subj + " di kelas " + cls + ".";
      enText = "Gentle reminder. In " + wm + " minutes, " + subj + " class begins in " + cls + ".";
      jvText = "Nuwun sewu, " + wm + " menit malih wanci mulang " + subj + " wonten kelas " + cls + ".";
    } else if (kind === "upacara") {
      idText = "Perhatian. Seluruh peserta didik, guru, dan tenaga kependidikan dimohon segera menuju lapangan untuk mengikuti Upacara Bendera hari Senin dengan tertib.";
      enText = "Attention, please. All students, teachers, and staff, please gather at the school yard for the Monday flag ceremony promptly and respectfully.";
      jvText = "Nuwun sewu, sugeng enjang. Sedaya siswa, bapak ibu guru, lan karyawan kasuwun enggal tindak dhateng lapangan kangge ndherek Upacara Bendera kanthi tertib.";
    } else if (kind === "tadarus") {
      idText = "Perhatian. Saatnya pembiasaan pagi, literasi, dan tadarus sesuai agama dan kepercayaan masing-masing. Mari mengawali hari dengan penuh ketenangan.";
      enText = "Attention, please. It is time for our morning literacy, prayer, and character reflection session. Let us begin the day calmly and positively.";
      jvText = "Nuwun sewu, sugeng enjang. Wekdal pembiasaan enjang, literasi, lan ndedonga sesarengan sampun dipunwiwiti. Mugi dinten menika pinaringan berkah.";
    } else if (kind === "jumat_bersih") {
      idText = "Perhatian. Saatnya kegiatan Jumat Bersih. Seluruh peserta didik, guru, dan karyawan dimohon bersama-sama membersihkan ruang kelas, halaman, dan lingkungan sekolah agar tetap sehat dan nyaman.";
      enText = "Attention, please. It is time for Clean Friday. All students, teachers, and staff are invited to clean our classrooms, yard, and campus together so we can keep a healthy and pleasant school.";
      jvText = "Nuwun sewu, sugeng enjang. Wekdal kegiatan Jumat Bersih sampun dipunwiwiti. Sedaya siswa, bapak ibu guru, lan karyawan kasuwun sesarengan ngresiki kelas saha lingkungan sekolah.";
    } else if (kind === "jumat_beribadah") {
      idText = "Perhatian. Saatnya kegiatan Jumat Beribadah sesuai agama dan kepercayaan masing-masing. Mari mengikuti dengan tertib, khusyuk, dan penuh rasa syukur.";
      enText = "Attention, please. It is time for Friday Worship according to your faith and beliefs. Let us participate respectfully, calmly, and with gratitude.";
      jvText = "Nuwun sewu. Wekdal kegiatan Jumat Beribadah miturut agami saha kapitadosan piyambak-piyambak sampun dipunwiwiti. Mangga dipundhereki kanthi tertib lan khusyuk.";
    } else if (kind === "jumat") {
      idText = "Perhatian. Waktu istirahat dan persiapan ibadah Sholat Jumat maupun kegiatan Imtaq telah tiba. Dimohon menjaga ketertiban dan kekhusyukan.";
      enText = "Attention, please. It is time to prepare for Friday prayers and character reflection. Kindly proceed calmly and respectfully.";
      jvText = "Nuwun sewu. Sampun wekdalipun siap-siap nindakaken ibadah Sholat Jumat saha kegiatan Imtaq. Kasuwun tansah njagi ketertiban.";
    } else if (kind === "ramadan") {
      idText = "Marhaban ya Ramadan. Selamat menjalankan ibadah puasa. Tetap semangat belajar, saling menghormati, dan jaga kesehatan.";
      enText = "Warm Ramadan greetings to everyone. May this blessed month bring peace, kindness, and steady focus to our studies.";
      jvText = "Sugeng nindakaken ibadah siyam Ramadan. Mugi tansah pinaringan kesehatan, semangat sinau, lan katentreman.";
    } else if (kind === "ujian") {
      idText = "Perhatian. Asesmen atau ujian akan segera dimulai. Dimohon menjaga ketenangan di lingkungan sekolah dan siapkan perlengkapan ujian dengan jujur dan percaya diri.";
      enText = "Attention, please. An assessment is about to begin. Please keep the school quiet and prepare your materials with honesty and confidence.";
      jvText = "Nuwun sewu. Wekdal asesmen utawi ujian badhe dipunwiwiti. Kasuwun njagi katentreman sekolah lan nggarap kanthi jujur.";
    } else if (kind === "istirahat") {
      if (tone === "formal") {
        idText = "Perhatian. Waktu " + label + " telah dimulai" + timeId + ". Dimohon menjaga ketertiban dan kebersihan lingkungan sekolah.";
        enText = "Attention, please. " + enLabel + " begins now" + timeEn + ". Kindly keep our school clean and orderly.";
      } else if (tone === "warm") {
        idText = "Halo semuanya. Saatnya " + label + timeId + ". Selamat beristirahat, jangan lupa minum dan tetap ramah ya.";
        enText = "Hello everyone. It is now " + enLabel + timeEn + ". Enjoy your break, stay hydrated, and take care.";
      } else {
        idText = "Perhatian. Waktu " + label + " dimulai" + timeId + ". Selamat beristirahat dengan tertib dan ceria.";
        enText = "Attention, please. It is time for " + enLabel + timeEn + ". Have a refreshing and pleasant break.";
      }
      jvText = "Nuwun sewu. Wekdal " + label + " sampun dipunwiwiti" + (hhmm ? (" pukul " + hhmm) : "") + ". Sugeng ngaso kanthi tertib lan tansah njagi karesikan.";
    } else if (kind === "pulang") {
      if (tone === "formal") {
        idText = "Perhatian. Kegiatan belajar mengajar hari ini telah berakhir" + timeId + ". Terima kasih, selamat pulang dan semoga selamat sampai tujuan.";
        enText = "Attention, please. School activities for today have concluded" + timeEn + ". Thank you, and have a safe journey home.";
      } else if (tone === "warm") {
        idText = "Terima kasih atas semangat belajar hari ini. Bel pulang berbunyi" + timeId + ". Hati-hati di jalan dan sampai jumpa besok!";
        enText = "Thank you for your wonderful energy today. It is dismissal time" + timeEn + ". Stay safe on your way home, and see you tomorrow!";
      } else {
        idText = "Perhatian. Kegiatan belajar mengajar hari ini selesai" + timeId + ". Terima kasih atas kerja kerasnya, hati-hati di jalan.";
        enText = "Attention, please. Today's lessons have ended" + timeEn + ". Thank you for your great effort today. Have a safe trip home.";
      }
      jvText = "Nuwun sewu. Pasinaon dinten menika sampun rampung" + (hhmm ? (" pukul " + hhmm) : "") + ". Sugeng kondur, ngatos-atos wonten margi.";
    } else {
      // masuk
      if (tone === "formal") {
        idText = "Perhatian. Bel masuk " + label + " telah berbunyi" + timeId + ". Seluruh peserta didik dimohon segera memasuki ruang kelas.";
        enText = "Attention, please. " + enLabel + " starts now" + timeEn + ". All students, please enter your classrooms promptly.";
      } else if (tone === "warm") {
        idText = "Selamat belajar semuanya! Saatnya " + label + timeId + ". Mari kita mulai dengan senyum dan semangat baru.";
        enText = "Welcome back, everyone! " + enLabel + " begins now" + timeEn + ". Let's start with positivity and curiosity.";
      } else {
        idText = "Perhatian. Bel masuk " + label + " dimulai" + timeId + ". Selamat belajar dan tetap semangat!";
        enText = "Attention, please. " + enLabel + " begins now" + timeEn + ". Stay focused and enjoy your lesson.";
      }
      jvText = "Nuwun sewu, sugeng enjang. Bel mlebet " + label + " sampun mungel" + (hhmm ? (" pukul " + hhmm) : "") + ". Sugeng sinau kanthi semangat.";
    }

    // Apply optional custom script overrides & school greeting/closing
    var vars = { label: label, enLabel: enLabel, hhmm: hhmm, subject: meta.subject || "", className: meta.className || "", warnMin: meta.warnMin || 5 };
    var customScripts = (cfg.customScripts && typeof cfg.customScripts === "object") ? cfg.customScripts : {};
    if (customScripts[kind + "_id"]) idText = applyPlaceholders(customScripts[kind + "_id"], vars);
    if (customScripts[kind + "_en"]) enText = applyPlaceholders(customScripts[kind + "_en"], vars);
    if (customScripts[kind + "_jv"]) jvText = applyPlaceholders(customScripts[kind + "_jv"], vars);

    var gId = String(cfg.customGreetingId || "").trim();
    var cId = String(cfg.customClosingId || "").trim();
    var gEn = String(cfg.customGreetingEn || "").trim();
    var cEn = String(cfg.customClosingEn || "").trim();
    if (gId && kind !== "warning") idText = gId + " " + idText;
    if (cId && kind !== "warning") idText = idText + " " + cId;
    if (gEn && kind !== "warning") enText = gEn + " " + enText;
    if (cEn && kind !== "warning") enText = enText + " " + cEn;

    var segments = [];
    if (mode === "id" || mode === "bilingual" || mode === "trilingual") segments.push({ lang: "id-ID", prefix: "id", text: idText });
    if (mode === "en" || mode === "bilingual" || mode === "trilingual") segments.push({ lang: "en-US", prefix: "en", text: enText });
    if (mode === "jv" || mode === "trilingual") segments.push({ lang: "id-ID", prefix: "id", text: jvText, isJv: true });
    var combined = segments.map(function (seg) { return seg.text; }).join("  •  ");
    return { idText: idText, enText: enText, jvText: jvText, segments: segments, combined: combined, mode: mode };
  }

  function playChimePattern(kind, styleOverride, volOverride) {
    try {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;
      var st = S() && S().getState ? S().getState() : {};
      var style = styleOverride || (st.bellConfig && st.bellConfig.chimeStyle) || "westminster";
      var vol = clamp01(volOverride !== undefined ? volOverride : (st.bellConfig && st.bellConfig.chimeVolume), 0.85);
      if (vol <= 0.001) return true;
      var ctx = new AudioCtx();
      var notes;
      if (style === "modern_harp") {
        notes = kind === "pulang"
          ? [783.99, 659.25, 587.33, 523.25, 392.0]
          : kind === "istirahat"
            ? [523.25, 659.25, 783.99, 987.77]
            : kind === "warning"
              ? [659.25, 987.77]
              : [523.25, 659.25, 783.99, 1046.5, 1318.5];
      } else if (style === "soft_piano") {
        notes = kind === "pulang"
          ? [587.33, 523.25, 440.0, 392.0]
          : kind === "istirahat"
            ? [440.0, 523.25, 659.25]
            : kind === "warning"
              ? [783.99, 1046.5]
              : [392.0, 493.88, 587.33, 783.99];
      } else {
        // classic Westminster harmonic chime
        notes = kind === "pulang"
          ? [659.25, 523.25, 587.33, 392.0]
          : kind === "istirahat"
            ? [659.25, 587.33, 523.25]
            : kind === "warning"
              ? [880, 1046.5]
              : [523.25, 659.25, 783.99, 1046.5];
      }
      var step = style === "modern_harp" ? 0.16 : (style === "soft_piano" ? 0.28 : 0.27);
      var dur = style === "modern_harp" ? 0.95 : (style === "soft_piano" ? 0.85 : 0.72);
      var now = ctx.currentTime;

      notes.forEach(function (hz, idx) {
        var t0 = now + idx * step;
        var osc1 = ctx.createOscillator();
        var osc2 = ctx.createOscillator();
        var gain = ctx.createGain();
        var subGain = ctx.createGain();
        osc1.type = style === "modern_harp" ? "sine" : "triangle";
        osc2.type = "sine";
        osc1.frequency.setValueAtTime(hz, t0);
        osc2.frequency.setValueAtTime(hz * 2, t0);
        subGain.gain.setValueAtTime(style === "modern_harp" ? 0.08 : 0.055, t0);
        gain.gain.setValueAtTime(0.0008, t0);
        gain.gain.linearRampToValueAtTime(0.24 * vol, t0 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
        osc1.connect(gain);
        osc2.connect(subGain);
        subGain.connect(gain);
        gain.connect(ctx.destination);
        osc1.start(t0);
        osc2.start(t0);
        osc1.stop(t0 + dur + 0.05);
        osc2.stop(t0 + dur + 0.05);
      });
      setTimeout(function () { try { ctx.close(); } catch (e) {} }, Math.ceil((notes.length * step + dur + 0.6) * 1000));
      return true;
    } catch (e) {
      return false;
    }
  }

  function stopBellSpeech() {
    _speechSeqToken++;
    try {
      if (_activeAudioEl) {
        _activeAudioEl.pause();
        _activeAudioEl.currentTime = 0;
        _activeAudioEl = null;
      }
    } catch (e) {}
    try {
      if (global.speechSynthesis && typeof global.speechSynthesis.cancel === "function") {
        global.speechSynthesis.cancel();
      }
    } catch (e) {}
  }

  function playCustomAudioClip(slot, vol, onDone) {
    return BellAudioVault.get(slot).then(function (blob) {
      if (!blob || typeof global.Audio !== "function" || !global.URL || !global.URL.createObjectURL) {
        if (typeof onDone === "function") onDone(false);
        return false;
      }
      return new Promise(function (resolve) {
        try {
          if (_activeAudioEl) { try { _activeAudioEl.pause(); } catch (e) {} }
          var url = global.URL.createObjectURL(blob);
          var aud = new global.Audio(url);
          aud.volume = clamp01(vol, 0.85);
          _activeAudioEl = aud;
          var done = false;
          var finish = function (ok) {
            if (done) return;
            done = true;
            try { global.URL.revokeObjectURL(url); } catch (e) {}
            if (_activeAudioEl === aud) _activeAudioEl = null;
            if (typeof onDone === "function") onDone(ok);
            resolve(ok);
          };
          aud.onended = function () { finish(true); };
          aud.onerror = function () { finish(false); };
          var p = aud.play();
          if (p && typeof p.catch === "function") p.catch(function () { finish(false); });
        } catch (err) {
          if (typeof onDone === "function") onDone(false);
          resolve(false);
        }
      });
    });
  }

  function speakSegments(segments, cfgOverride) {
    try {
      if (!global.speechSynthesis || typeof global.SpeechSynthesisUtterance !== "function") return false;
      var st = S() && S().getState ? S().getState() : {};
      var cfg = cfgOverride || st.bellConfig || {};
      var gender = cfg.voiceGender || "female";
      var tone = cfg.voiceTone || "melodious";
      var baseRate = Math.min(1.2, Math.max(0.75, Number(cfg.voiceRate) || 0.94));
      var vVol = clamp01(cfg.voiceVolume, 1.0);
      if (vVol <= 0.001) return true;
      var baseList = Array.isArray(segments) ? segments.filter(function (s) { return s && s.text; }) : [];
      if (!baseList.length) return false;
      var repeats = Math.min(3, Math.max(1, Number(cfg.repeatCount) || 1));
      var list = [];
      for (var rp = 0; rp < repeats; rp++) {
        baseList.forEach(function (item, idx2) {
          list.push(Object.assign({}, item, { _pauseBefore: (rp > 0 && idx2 === 0) ? 900 : 420 }));
        });
      }

      _speechSeqToken++;
      var myToken = _speechSeqToken;
      global.speechSynthesis.cancel();

      var playIdx = function (idx) {
        if (myToken !== _speechSeqToken || idx >= list.length) return;
        var seg = list[idx];
        var prefUri = seg.prefix === "en" ? cfg.voiceEnUri : cfg.voiceIdUri;
        var voice = pickBestVoice(seg.prefix, gender, prefUri);
        var hasGenderHint = voice && (gender === "female" ? FEMALE_VOICE_HINTS.test(voice.name) : MALE_VOICE_HINTS.test(voice.name));
        var utter = new global.SpeechSynthesisUtterance(String(seg.text));
        if (voice) utter.voice = voice;
        utter.lang = (voice && voice.lang) ? voice.lang : seg.lang;
        utter.rate = seg.isJv ? Math.max(0.78, baseRate - 0.06) : (seg.prefix === "en" ? Math.max(0.8, baseRate - 0.02) : baseRate);
        utter.pitch = getPitchForVoice(gender, tone, Boolean(hasGenderHint));
        utter.volume = vVol;
        utter.onend = function () {
          if (myToken !== _speechSeqToken || idx + 1 >= list.length) return;
          var nextPause = list[idx + 1]._pauseBefore || 420;
          setTimeout(function () { playIdx(idx + 1); }, nextPause);
        };
        utter.onerror = function () {
          if (myToken !== _speechSeqToken || idx + 1 >= list.length) return;
          setTimeout(function () { playIdx(idx + 1); }, 250);
        };
        global.speechSynthesis.speak(utter);
      };
      playIdx(0);
      return true;
    } catch (e) {
      return false;
    }
  }

  function speakAnnouncementId(text, cfgOverride) {
    return speakSegments([{ lang: "id-ID", prefix: "id", text: String(text || "") }], cfgOverride);
  }

  function recordBroadcastLog(kind, title, text) {
    try {
      var store = S();
      if (!store || typeof store.mutate !== "function") return;
      var d = new Date();
      var hhmmss = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0");
      var dtIso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      var entry = {
        id: "bl_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        date: dtIso,
        time: hhmmss,
        kind: String(kind || "bell"),
        title: String(title || "Siaran Bel"),
        text: String(text || "").slice(0, 180)
      };
      store.mutate(function (s) {
        var bc = Object.assign({}, s.bellConfig || {});
        var arr = Array.isArray(bc.broadcastLog) ? bc.broadcastLog.slice() : [];
        arr.unshift(entry);
        bc.broadcastLog = arr.slice(0, 40);
        s.bellConfig = bc;
      });
    } catch (e) {}
  }

  var _liveBannerTimer = null;
  function showLiveBroadcastBanner(title, body) {
    try {
      if (typeof document === "undefined" || !document.body) return;
      var old = document.getElementById("simLiveBroadcastBanner");
      if (old && old.parentNode) old.parentNode.removeChild(old);
      var kOv = document.getElementById("kioskOverlay");
      var tvOv = document.getElementById("tvDisplayOverlay");
      var mountHost = (kOv && kOv.style.display !== "none") ? kOv : ((tvOv && tvOv.style.display !== "none") ? tvOv : null);
      if (!mountHost) return; // keep normal pages clean (toast handles it)
      var bar = document.createElement("div");
      bar.id = "simLiveBroadcastBanner";
      bar.style.cssText = "position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:13000;max-width:92vw;min-width:280px;padding:10px 18px;border-radius:999px;background:linear-gradient(90deg,#0f766e,#0284c7,#0f766e);color:#fff;box-shadow:0 12px 32px rgba(2,6,23,.55);border:1.5px solid rgba(153,246,228,.75);display:flex;align-items:center;gap:10px;font-size:0.86rem;font-weight:700;animation:pulse 1.6s ease-in-out infinite;";
      var dot = document.createElement("span");
      dot.style.cssText = "width:10px;height:10px;border-radius:50%;background:#ef4444;box-shadow:0 0 0 4px rgba(239,68,68,.35);flex-shrink:0;";
      var txt = document.createElement("span");
      txt.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
      txt.textContent = "SEDANG DISIARKAN • " + String(title || "Bel Sekolah") + (body ? (": " + String(body).slice(0, 120)) : "");
      bar.appendChild(dot);
      bar.appendChild(txt);
      document.body.appendChild(bar);
      if (_liveBannerTimer) clearTimeout(_liveBannerTimer);
      _liveBannerTimer = setTimeout(function () {
        var el = document.getElementById("simLiveBroadcastBanner");
        if (el && el.parentNode) el.parentNode.removeChild(el);
      }, 12000);
    } catch (e) {}
  }

  function pushBellNotification(title, body, kind) {
    if (Ui() && typeof Ui().toast === "function") {
      Ui().toast(title, body, "BEL SEKOLAH");
    }
    showLiveBroadcastBanner(title, body);
    recordBroadcastLog(kind || "bell", title, body);
    var st = S() && S().getState ? S().getState() : null;
    if (st && st.bellConfig && st.bellConfig.desktopNotify && global.Notification && global.Notification.permission === "granted") {
      try { new global.Notification(title, { body: body }); } catch (e) {}
    }
  }

  function ringBellEvent(kind, title, spokenInput, meta) {
    var st = S() && S().getState ? S().getState() : {};
    var cfg = st.bellConfig || {};
    var built = null;
    if (Array.isArray(spokenInput)) {
      built = { segments: spokenInput, combined: spokenInput.map(function (s) { return s.text; }).join("  •  ") };
    } else if (typeof spokenInput === "object" && spokenInput && Array.isArray(spokenInput.segments)) {
      built = spokenInput;
    } else if (meta) {
      built = buildBellAnnouncement(kind, meta, cfg);
    } else {
      built = buildBellAnnouncement(kind, {}, cfg);
      if (spokenInput && cfg.voiceLangMode === "id") {
        built = { segments: [{ lang: "id-ID", prefix: "id", text: String(spokenInput) }], combined: String(spokenInput) };
      }
    }
    var cVol = clamp01(cfg.chimeVolume, 0.85);
    var audioSlot = (kind === "istirahat" || kind === "pulang" || kind === "masuk") ? kind : (kind === "upacara" || kind === "tadarus" ? "jingle" : "");
    var metaMap = (cfg.customAudioMeta && typeof cfg.customAudioMeta === "object") ? cfg.customAudioMeta : {};
    var hasCustomClip = Boolean(audioSlot && metaMap[audioSlot]);

    var triggerSpeech = function (delayMs) {
      if (cfg.voiceSpeech !== false && built.segments.length) {
        setTimeout(function () { speakSegments(built.segments, cfg); }, delayMs);
      }
    };

    if (cfg.chimeSound !== false) {
      if (hasCustomClip) {
        playCustomAudioClip(audioSlot, cVol, function (played) {
          if (!played) {
            playChimePattern(kind || "masuk", cfg.chimeStyle, cVol);
            triggerSpeech(1050);
          } else {
            triggerSpeech(250);
          }
        });
      } else {
        playChimePattern(kind || "masuk", cfg.chimeStyle, cVol);
        triggerSpeech(1050);
      }
    } else {
      triggerSpeech(60);
    }
    pushBellNotification(title || "Bel Sekolah", built.combined || String(spokenInput || title), kind || "bell");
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
          var kind = sl.type === "ISTIRAHAT" ? "istirahat"
            : /upacara/i.test(sl.label || "") ? "upacara"
              : /jumat\s*bersih/i.test(sl.label || "") ? "jumat_bersih"
                : /jumat\s*beribadah/i.test(sl.label || "") ? "jumat_beribadah"
                  : /tadarus|literasi|pembiasaan/i.test(sl.label || "") ? "tadarus"
                    : /sholat|shalat|jumat|imtaq/i.test(sl.label || "") ? "jumat"
                      : "masuk";
          var built = buildBellAnnouncement(kind, { label: sl.label, hhmm: sl.startHm }, cfg);
          if (!testNow) ringBellEvent(kind, sl.label + " (" + sl.startHm + ")", built);
          fired.push({ key: fKey, kind: kind, label: sl.label, msg: built.combined });
        }
      }
    });

    var lastSlot = sched.slots[sched.slots.length - 1];
    if (lastSlot && lastSlot.endMin === nowMin) {
      var pKey = dateKey + "|" + hhmm + "|PULANG";
      if (!firedBellKeys[pKey]) {
        firedBellKeys[pKey] = true;
        var builtEnd = buildBellAnnouncement("pulang", { label: "Pulang", hhmm: lastSlot.endHm }, cfg);
        if (!testNow) ringBellEvent("pulang", "Bel Pulang (" + lastSlot.endHm + ")", builtEnd);
        fired.push({ key: pKey, kind: "pulang", label: "Bel Pulang", msg: builtEnd.combined });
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
            var builtWarn = buildBellAnnouncement("warning", { warnMin: warnMin, subject: ts.subject || "-", className: ts.className || "-" }, cfg);
            if (!testNow) ringBellEvent("warning", "Pengingat Jam Mengajar Guru", builtWarn);
            fired.push({ key: wKey, kind: "warning", label: "Pengingat Guru", msg: builtWarn.combined });
          }
        }
      });
    }

    // Scheduled custom announcements (day: "ALL" | "1".."6", time: "HH:MM")
    var dayIdxStr = String(d.getDay()); // 0=Sun..6=Sat
    var customAnns = Array.isArray(cfg.customAnnouncements) ? cfg.customAnnouncements : [];
    customAnns.forEach(function (ann) {
      if (!ann || !ann.id || !ann.time || ann.enabled === false) return;
      if (ann.time !== hhmm) return;
      var targetDay = String(ann.day || "ALL");
      if (targetDay !== "ALL" && targetDay !== dayIdxStr) return;
      var cKey = dateKey + "|" + hhmm + "|CUSTOM|" + ann.id;
      if (!firedBellKeys[cKey]) {
        firedBellKeys[cKey] = true;
        if (!testNow) playCustomAnnouncement(ann);
        fired.push({ key: cKey, kind: "custom", label: ann.title || "Pengumuman", msg: ann.textId || ann.textEn || ann.title || "" });
      }
    });
    return fired;
  }

  function playCustomAnnouncement(ann) {
    if (!ann) return false;
    var st = S() && S().getState ? S().getState() : {};
    var baseCfg = st.bellConfig || {};
    var effCfg = Object.assign({}, baseCfg);
    if (ann.voiceGender === "female" || ann.voiceGender === "male") effCfg.voiceGender = ann.voiceGender;
    if (ann.repeatCount) effCfg.repeatCount = Math.min(3, Math.max(1, Number(ann.repeatCount) || 1));
    var mode = baseCfg.voiceLangMode || "bilingual";
    var gId = String(baseCfg.customGreetingId || "").trim();
    var cId = String(baseCfg.customClosingId || "").trim();
    var gEn = String(baseCfg.customGreetingEn || "").trim();
    var cEn = String(baseCfg.customClosingEn || "").trim();

    var segs = [];
    var tId = String(ann.textId || "").trim();
    var tEn = String(ann.textEn || "").trim();
    var tJv = String(ann.textJv || "").trim();
    if (tId && (mode === "id" || mode === "bilingual" || mode === "trilingual" || (!tEn && !tJv))) {
      segs.push({ lang: "id-ID", prefix: "id", text: [gId, tId, cId].filter(Boolean).join(" ") });
    }
    if (tEn && (mode === "en" || mode === "bilingual" || mode === "trilingual")) {
      segs.push({ lang: "en-US", prefix: "en", text: [gEn, tEn, cEn].filter(Boolean).join(" ") });
    }
    if (tJv && (mode === "jv" || mode === "trilingual")) {
      segs.push({ lang: "id-ID", prefix: "id", text: tJv, isJv: true });
    }
    if (!segs.length && (tId || tEn || tJv)) {
      segs.push({ lang: "id-ID", prefix: "id", text: tId || tEn || tJv });
    }
    var combined = segs.map(function (s) { return s.text; }).join("  •  ");
    var cVol = clamp01(baseCfg.chimeVolume, 0.85);
    var cStyle = (ann.chimeStyle && ann.chimeStyle !== "default") ? ann.chimeStyle : (baseCfg.chimeStyle || "westminster");
    var audioSlot = "custom_" + ann.id;
    var hasClip = Boolean(ann.audioMeta && ann.audioMeta.name);

    var triggerSpeech = function (delayMs) {
      if (baseCfg.voiceSpeech !== false && segs.length) {
        setTimeout(function () { speakSegments(segs, effCfg); }, delayMs);
      }
    };

    if (baseCfg.chimeSound !== false && cStyle !== "none") {
      if (hasClip) {
        playCustomAudioClip(audioSlot, cVol, function (played) {
          if (!played) { playChimePattern("masuk", cStyle, cVol); triggerSpeech(1050); }
          else { triggerSpeech(250); }
        });
      } else {
        playChimePattern("masuk", cStyle, cVol);
        triggerSpeech(1050);
      }
    } else {
      triggerSpeech(60);
    }
    pushBellNotification("Pengumuman: " + (ann.title || "Khusus"), combined || ann.title || "Siaran Pengumuman", "custom");
    return true;
  }

  function quickBroadcast(text, opts) {
    opts = opts || {};
    var cleanTxt = String(text || "").trim();
    if (!cleanTxt) return false;
    var st = S() && S().getState ? S().getState() : {};
    var baseCfg = st.bellConfig || {};
    var effCfg = Object.assign({}, baseCfg);
    if (opts.voiceGender === "female" || opts.voiceGender === "male") effCfg.voiceGender = opts.voiceGender;
    effCfg.repeatCount = Math.min(3, Math.max(1, Number(opts.repeatCount) || Number(baseCfg.repeatCount) || 1));
    var cVol = clamp01(baseCfg.chimeVolume, 0.85);
    var cStyle = (opts.chimeStyle && opts.chimeStyle !== "default") ? opts.chimeStyle : (baseCfg.chimeStyle || "westminster");
    var segs = [{ lang: opts.lang || "id-ID", prefix: (opts.lang && /^en/i.test(opts.lang)) ? "en" : "id", text: cleanTxt }];
    if (baseCfg.chimeSound !== false && cStyle !== "none") {
      playChimePattern("warning", cStyle, cVol);
      setTimeout(function () { speakSegments(segs, effCfg); }, 950);
    } else {
      speakSegments(segs, effCfg);
    }
    pushBellNotification("Panggil Cepat / Siaran Langsung", cleanTxt, "quick");
    return true;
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

    var vMode = cfg.voiceLangMode || "bilingual";
    var vGender = cfg.voiceGender || "female";
    var vTone = cfg.voiceTone || "melodious";
    var vRate = Number(cfg.voiceRate) || 0.94;
    var cStyle = cfg.chimeStyle || "westminster";
    var cVol = clamp01(cfg.chimeVolume, 0.85);
    var vVol = clamp01(cfg.voiceVolume, 1.0);
    var aMeta = (cfg.customAudioMeta && typeof cfg.customAudioMeta === "object") ? cfg.customAudioMeta : {};
    var cScripts = (cfg.customScripts && typeof cfg.customScripts === "object") ? cfg.customScripts : {};
    var previewBuilt = buildBellAnnouncement("masuk", { label: "Jam ke-1", hhmm: "07:00" }, cfg);
    var audioSlotRow = function (slot, label) {
      var info = aMeta[slot];
      return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 8px;border:1px dashed var(--border);border-radius:10px;font-size:0.76rem;">' +
        '<div><strong>' + store.esc(label) + ':</strong> ' + (info ? ('<span class="badge badge-ok">' + store.esc(info.name) + ' (' + Math.max(1, Math.round((info.size || 0) / 1024)) + ' KB)</span>') : '<span style="color:var(--text-muted);">Gunakan Nada Harmonis Bawaan</span>') + '</div>' +
        '<div style="display:flex;gap:5px;align-items:center;">' +
        '<label class="btn-outline btn-sm" style="cursor:pointer;padding:3px 8px;font-size:0.72rem;">Upload MP3/WAV<input type="file" data-bell-upload="' + slot + '" accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a" style="display:none;" /></label>' +
        (info ? ('<button type="button" class="btn-outline btn-sm" style="padding:3px 8px;font-size:0.72rem;" data-bell-play="' + slot + '">Putar</button><button type="button" class="btn-danger btn-sm" style="padding:3px 8px;font-size:0.72rem;" data-bell-del="' + slot + '">Hapus</button>') : '') +
        '</div></div>';
    };

    var host = document.createElement("div");
    host.className = "panel-card";
    host.style.marginTop = "14px";
    host.id = "wakaAutoBellPanel";
    host.innerHTML = '<h4>Bel Sekolah Otomatis &amp; Pengingat Pergantian Jam (ID / EN / Jawa Halus)</h4>' +
      '<p style="font-size:0.8rem;color:var(--text-muted);margin:4px 0 10px;">Menggunakan <strong>' + store.esc(sched.presetLabel) + ' (' + store.esc(sched.dayName) + ')</strong> • audio MP3/WAV kustom, volume terpisah, teks kustom, jadwal khusus &amp; mode <strong>Trilingual (ID + EN + Jawa Halus)</strong>.</p>' +
      (live ? '<div class="sub-card" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
        '<div><strong>Status Saat Ini (' + store.esc(live.clockStr) + '):</strong> ' + store.esc(live.statusText) + '</div>' +
        '<span class="badge ' + (live.currentSlot ? "badge-ok" : "badge-warn") + '">' + (live.nextSlot ? ("Bel berikut: " + store.esc(live.nextSlot.label) + " (" + live.minutesToNextBell + " mnt lagi)") : "Tidak ada bel tersisa") + '</span>' +
        '</div>' : "") +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:12px;">' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;"><input type="checkbox" id="chkBellAuto" ' + (cfg.enabled ? "checked" : "") + ' /> <strong>Aktifkan Bel Sekolah Otomatis</strong></label>' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;"><input type="checkbox" id="chkBellChime" ' + (cfg.chimeSound !== false ? "checked" : "") + ' /> Putar Nada Bel / Audio Kustom</label>' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;"><input type="checkbox" id="chkBellSpeech" ' + (cfg.voiceSpeech !== false ? "checked" : "") + ' /> Suara Pengumuman Otomatis</label>' +
      '<label style="display:flex;align-items:center;gap:6px;flex-wrap:nowrap;white-space:nowrap;font-size:0.82rem;"><input type="checkbox" id="chkBellTeacherWarn" ' + (cfg.teacherReminder !== false ? "checked" : "") + ' /> Pengingat Guru <input id="inpBellWarnMin" type="number" min="1" max="30" class="input" style="width:54px;padding:3px 6px;" value="' + (Number(cfg.warnBeforeMin) || 5) + '" /> mnt sblm</label>' +
      '</div>' +
      '<div class="sub-card" style="margin-bottom:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;">' +
      '<div><label class="field-label" style="font-size:0.74rem;margin-bottom:4px;display:block;">Bahasa Pengumuman</label>' +
      '<select id="selBellLangMode" class="input" style="padding:6px 8px;font-size:0.81rem;">' +
      '<option value="bilingual" ' + (vMode === "bilingual" ? "selected" : "") + '>Indonesia + English (Bilingual)</option>' +
      '<option value="trilingual" ' + (vMode === "trilingual" ? "selected" : "") + '>ID + EN + Jawa Halus (Trilingual)</option>' +
      '<option value="id" ' + (vMode === "id" ? "selected" : "") + '>Bahasa Indonesia Saja</option>' +
      '<option value="en" ' + (vMode === "en" ? "selected" : "") + '>English Only</option>' +
      '<option value="jv" ' + (vMode === "jv" ? "selected" : "") + '>Bahasa Jawa Halus (Krama)</option>' +
      '</select></div>' +
      '<div><label class="field-label" style="font-size:0.74rem;margin-bottom:4px;display:block;">Karakter Suara Merdu</label>' +
      '<select id="selBellVoiceGender" class="input" style="padding:6px 8px;font-size:0.81rem;">' +
      '<option value="female" ' + (vGender === "female" ? "selected" : "") + '>Wanita — Merdu &amp; Jernih</option>' +
      '<option value="male" ' + (vGender === "male" ? "selected" : "") + '>Pria — Hangat &amp; Berwibawa</option>' +
      '</select></div>' +
      '<div><label class="field-label" style="font-size:0.74rem;margin-bottom:4px;display:block;">Gaya Pembawaan</label>' +
      '<select id="selBellTone" class="input" style="padding:6px 8px;font-size:0.81rem;">' +
      '<option value="melodious" ' + (vTone === "melodious" ? "selected" : "") + '>Merdu &amp; Modern</option>' +
      '<option value="formal" ' + (vTone === "formal" ? "selected" : "") + '>Resmi &amp; Berwibawa</option>' +
      '<option value="warm" ' + (vTone === "warm" ? "selected" : "") + '>Ramah &amp; Hangat</option>' +
      '</select></div>' +
      '<div><label class="field-label" style="font-size:0.74rem;margin-bottom:4px;display:block;">Nada Lonceng / Chime</label>' +
      '<select id="selBellChimeStyle" class="input" style="padding:6px 8px;font-size:0.81rem;">' +
      '<option value="westminster" ' + (cStyle === "westminster" ? "selected" : "") + '>Westminster Klasik (Harmonis)</option>' +
      '<option value="modern_harp" ' + (cStyle === "modern_harp" ? "selected" : "") + '>Modern Harp (Kekinian)</option>' +
      '<option value="soft_piano" ' + (cStyle === "soft_piano" ? "selected" : "") + '>Soft Piano (Hangat)</option>' +
      '</select></div>' +
      '<div><label class="field-label" style="font-size:0.74rem;margin-bottom:4px;display:block;">Volume Nada Bel / MP3: <strong id="lblBellChimeVol">' + Math.round(cVol * 100) + '%</strong></label>' +
      '<input id="rngBellChimeVol" type="range" min="0" max="100" step="5" value="' + Math.round(cVol * 100) + '" style="width:100%;" /></div>' +
      '<div><label class="field-label" style="font-size:0.74rem;margin-bottom:4px;display:block;">Volume Suara Pengumuman: <strong id="lblBellVoiceVol">' + Math.round(vVol * 100) + '%</strong></label>' +
      '<input id="rngBellVoiceVol" type="range" min="0" max="100" step="5" value="' + Math.round(vVol * 100) + '" style="width:100%;" /></div>' +
      '<div><label class="field-label" style="font-size:0.74rem;margin-bottom:4px;display:block;">Kecepatan Bicara: <strong id="lblBellRate">' + vRate.toFixed(2) + 'x</strong></label>' +
      '<input id="rngBellRate" type="range" min="0.80" max="1.15" step="0.02" value="' + vRate.toFixed(2) + '" style="width:100%;" /></div>' +
      '<div><label class="field-label" style="font-size:0.74rem;margin-bottom:4px;display:block;">Pengulangan Suara</label>' +
      '<select id="selBellRepeat" class="input" style="padding:6px 8px;font-size:0.81rem;">' +
      '<option value="1" ' + ((Number(cfg.repeatCount) || 1) === 1 ? "selected" : "") + '>1x Putar (Normal)</option>' +
      '<option value="2" ' + (Number(cfg.repeatCount) === 2 ? "selected" : "") + '>2x Ulang (Jelas &amp; Tegas)</option>' +
      '<option value="3" ' + (Number(cfg.repeatCount) === 3 ? "selected" : "") + '>3x Ulang (Pesan Penting)</option>' +
      '</select></div>' +
      '<div><label class="field-label" style="font-size:0.74rem;margin-bottom:4px;display:block;">Suara Perangkat (Indonesia)</label>' +
      '<select id="selBellVoiceId" class="input" style="padding:6px 8px;font-size:0.78rem;"><option value="">Otomatis Terbaik (Rekomendasi)</option></select></div>' +
      '<div><label class="field-label" style="font-size:0.74rem;margin-bottom:4px;display:block;">Suara Perangkat (English)</label>' +
      '<select id="selBellVoiceEn" class="input" style="padding:6px 8px;font-size:0.78rem;"><option value="">Auto Best Natural Voice</option></select></div>' +
      '</div>' +
      '<div id="bellScriptPreview" class="sub-card" style="margin-bottom:10px;font-size:0.77rem;line-height:1.5;color:var(--text-muted);">' +
      '<strong style="color:var(--text);">Pratinjau Pengumuman:</strong><br/>' +
      (previewBuilt.mode === "id" || previewBuilt.mode === "bilingual" || previewBuilt.mode === "trilingual" ? ('<span><strong>ID:</strong> ' + store.esc(previewBuilt.idText) + '</span><br/>') : '') +
      (previewBuilt.mode === "en" || previewBuilt.mode === "bilingual" || previewBuilt.mode === "trilingual" ? ('<span><strong>EN:</strong> ' + store.esc(previewBuilt.enText) + '</span><br/>') : '') +
      (previewBuilt.mode === "jv" || previewBuilt.mode === "trilingual" ? ('<span><strong>JV:</strong> ' + store.esc(previewBuilt.jvText) + '</span>') : '') +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
      '<button type="button" class="btn-outline btn-sm" id="btnTestBellMasuk">Uji Bel Masuk</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnTestBellIstirahat">Uji Bel Istirahat</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnTestBellPulang">Uji Bel Pulang</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnTestBellStop">Hentikan Suara</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnPermBellNotify">Izin Notifikasi Desktop/HP</button>' +
      '<button type="button" class="btn-primary btn-sm" id="btnOpenKioskFromBel">Buka Layar Kiosk Piket</button>' +
      '</div>' +
      '<div class="sub-card" style="margin-bottom:10px;border-color:color-mix(in srgb,var(--accent) 42%,var(--border));">' +
      '<div style="font-size:0.78rem;font-weight:800;margin-bottom:6px;">Panggil Cepat / Siaran Langsung (Tanpa Simpan):</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
      '<input id="inpQuickCastText" class="input" style="flex:1;min-width:220px;font-size:0.8rem;" placeholder="Misal: Dimohon kepada siswa kelas VII-A menuju ruang UKS..." />' +
      '<select id="selQuickCastGender" class="input" style="width:auto;font-size:0.76rem;padding:6px 8px;">' +
      '<option value="default">Suara Utama</option><option value="female">Wanita Merdu</option><option value="male">Pria Berwibawa</option></select>' +
      '<select id="selQuickCastRepeat" class="input" style="width:auto;font-size:0.76rem;padding:6px 8px;">' +
      '<option value="1">1x</option><option value="2" selected>2x</option><option value="3">3x</option></select>' +
      '<button type="button" class="btn-primary btn-sm" id="btnQuickCastSpeak">Siarkan Sekarang</button>' +
      '</div></div>' +
      '<div class="sub-card" style="margin-bottom:10px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
      '<div style="font-size:0.78rem;font-weight:700;">Siaran Pengumuman Khusus 1-Klik (Otomatis juga saat slot jadwal cocok):</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:5px;">' +
      '<button type="button" class="btn-outline btn-sm" id="btnExportBellPack" style="font-size:0.72rem;">Ekspor .json</button>' +
      '<label class="btn-outline btn-sm" style="cursor:pointer;font-size:0.72rem;">Impor .json<input type="file" id="inpImportBellPack" accept=".json,application/json" style="display:none;" /></label>' +
      '<button type="button" class="btn-primary btn-sm" id="btnToggleCustomAnnForm">+ Tambah Pengumuman (Isi Sendiri)</button>' +
      '</div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
      '<button type="button" class="btn-outline btn-sm" data-bell-special="upacara">Upacara Senin</button>' +
      '<button type="button" class="btn-outline btn-sm" data-bell-special="tadarus">Tadarus / Literasi</button>' +
      '<button type="button" class="btn-outline btn-sm" data-bell-special="jumat">Sholat Jumat / Imtaq</button>' +
      '<button type="button" class="btn-outline btn-sm" data-bell-special="jumat_bersih">Jumat Bersih</button>' +
      '<button type="button" class="btn-outline btn-sm" data-bell-special="jumat_beribadah">Jumat Beribadah</button>' +
      '<button type="button" class="btn-outline btn-sm" data-bell-special="ramadan">Sapaan Ramadan</button>' +
      '<button type="button" class="btn-outline btn-sm" data-bell-special="ujian">Pengumuman Ujian</button>' +
      '</div>' +
      (function () {
        var cList = Array.isArray(cfg.customAnnouncements) ? cfg.customAnnouncements : [];
        if (!cList.length) return "";
        var dayLbl = { ALL: "Setiap Hari", "1": "Sen", "2": "Sel", "3": "Rab", "4": "Kam", "5": "Jum", "6": "Sab" };
        return '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--border);">' +
          '<div style="font-size:0.72rem;font-weight:700;color:var(--text-muted);margin-bottom:6px;">Pengumuman Buatan Sendiri (' + cList.length + '):</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
          cList.map(function (a) {
            var metaTag = [];
            if (a.voiceGender === "female") metaTag.push("Wanita");
            else if (a.voiceGender === "male") metaTag.push("Pria");
            if (a.time) metaTag.push((dayLbl[a.day || "ALL"] || "Harian") + " " + a.time);
            if (a.audioMeta && a.audioMeta.name) metaTag.push("MP3");
            return '<div style="display:inline-flex;align-items:center;gap:3px;border:1px solid var(--border);border-radius:10px;padding:3px 5px;background:var(--surface-soft);">' +
              '<button type="button" class="btn-outline btn-sm" style="padding:3px 8px;font-size:0.76rem;border:none;" data-bell-custom-play="' + store.esc(a.id) + '">' + store.esc(a.title || "Pengumuman") + (metaTag.length ? (' <span style="opacity:0.72;font-size:0.68rem;">(' + store.esc(metaTag.join(" • ")) + ')</span>') : '') + '</button>' +
              '<button type="button" class="btn-outline btn-sm" style="padding:2px 6px;font-size:0.68rem;" title="Edit pengumuman" data-bell-custom-edit="' + store.esc(a.id) + '">Edit</button>' +
              '<button type="button" class="btn-danger btn-sm" style="padding:2px 6px;font-size:0.68rem;" title="Hapus pengumuman" data-bell-custom-del="' + store.esc(a.id) + '">&times;</button>' +
              '</div>';
          }).join("") +
          '</div></div>';
      })() +
      '<div id="bellCustomAnnFormWrap" style="display:none;margin-top:10px;padding:12px;border:1px solid var(--accent);border-radius:12px;background:var(--surface-soft);">' +
      '<input type="hidden" id="inpCannId" value="" />' +
      '<div style="font-size:0.8rem;font-weight:800;margin-bottom:8px;" id="lblCannFormTitle">Tambah Pengumuman Kustom (Siapkan Suara Sesuai Kebutuhan)</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;">' +
      '<div><label class="field-label" style="font-size:0.72rem;">Judul / Nama Tombol *</label><input id="inpCannTitle" class="input" style="font-size:0.79rem;" placeholder="Misal: Senam Sehat Pagi / Rapat Guru" /></div>' +
      '<div><label class="field-label" style="font-size:0.72rem;">Suara Khusus</label><select id="selCannGender" class="input" style="font-size:0.79rem;padding:6px 8px;">' +
      '<option value="default">Ikuti Pengaturan Utama</option>' +
      '<option value="female">Wanita — Merdu &amp; Jernih</option>' +
      '<option value="male">Pria — Hangat &amp; Berwibawa</option>' +
      '</select></div>' +
      '<div><label class="field-label" style="font-size:0.72rem;">Nada Pembuka</label><select id="selCannChime" class="input" style="font-size:0.79rem;padding:6px 8px;">' +
      '<option value="default">Ikuti Pengaturan Utama</option>' +
      '<option value="westminster">Westminster Klasik</option>' +
      '<option value="modern_harp">Modern Harp (Kekinian)</option>' +
      '<option value="soft_piano">Soft Piano (Hangat)</option>' +
      '<option value="none">Tanpa Nada Pembuka</option>' +
      '</select></div>' +
      '<div><label class="field-label" style="font-size:0.72rem;">Jadwal Otomatis (Opsional)</label><div style="display:flex;gap:5px;">' +
      '<select id="selCannDay" class="input" style="font-size:0.76rem;padding:5px 6px;flex:1;">' +
      '<option value="ALL">Setiap Hari</option><option value="1">Senin</option><option value="2">Selasa</option><option value="3">Rabu</option><option value="4">Kamis</option><option value="5">Jumat</option><option value="6">Sabtu</option>' +
      '</select>' +
      '<input id="inpCannTime" type="time" class="input" style="font-size:0.76rem;padding:5px 6px;width:105px;" />' +
      '</div></div>' +
      '<div style="grid-column:1/-1;"><label class="field-label" style="font-size:0.72rem;">Teks Pengumuman Bahasa Indonesia *</label><textarea id="inpCannTextId" class="input" rows="2" style="font-size:0.79rem;min-height:58px;" placeholder="Contoh: Perhatian. Seluruh siswa menuju lapangan untuk senam sehat pagi bersama..."></textarea></div>' +
      '<div><label class="field-label" style="font-size:0.72rem;">Teks English (Opsional — untuk Bilingual/Trilingual)</label><textarea id="inpCannTextEn" class="input" rows="2" style="font-size:0.79rem;min-height:54px;" placeholder="Optional English announcement text..."></textarea></div>' +
      '<div><label class="field-label" style="font-size:0.72rem;">Teks Jawa Halus / Krama (Opsional)</label><textarea id="inpCannTextJv" class="input" rows="2" style="font-size:0.79rem;min-height:54px;" placeholder="Opsional basa Jawi alus..."></textarea></div>' +
      '<div style="grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">' +
      '<label class="btn-outline btn-sm" style="cursor:pointer;font-size:0.75rem;">Upload Audio MP3/WAV Khusus (Opsional)<input id="inpCannAudioFile" type="file" accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a" style="display:none;" /></label>' +
      '<span id="lblCannAudioPicked" style="font-size:0.73rem;color:var(--text-muted);">Belum ada file audio dipilih.</span>' +
      '</div>' +
      '<div style="grid-column:1/-1;display:flex;gap:6px;flex-wrap:wrap;">' +
      '<button type="button" class="btn-primary btn-sm" id="btnSaveCustomAnn">Simpan Pengumuman</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnPreviewCustomAnn">Uji Putar Suara</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnCancelCustomAnn">Tutup</button>' +
      '</div></div></div></div>' +
      '<details class="sub-card" style="margin-bottom:10px;"><summary style="cursor:pointer;font-size:0.8rem;font-weight:700;color:var(--accent);">Upload Audio Bel Sendiri (MP3 / WAV / OGG — Disimpan Lokal di Perangkat)</summary>' +
      '<div style="display:grid;gap:6px;margin-top:8px;">' +
      '<div style="font-size:0.72rem;color:var(--text-muted);">Maks. 12 MB per file. Disimpan di IndexedDB perangkat piket; otomatis kembali ke nada harmonis jika kosong.</div>' +
      audioSlotRow("masuk", "Audio Bel Masuk") +
      audioSlotRow("istirahat", "Audio Bel Istirahat") +
      audioSlotRow("pulang", "Audio Bel Pulang") +
      audioSlotRow("jingle", "Jingle Pagi / Upacara / Indonesia Raya") +
      '</div></details>' +
      '<details class="sub-card"><summary style="cursor:pointer;font-size:0.8rem;font-weight:700;color:var(--accent);">Editor Kalimat Pengumuman Kustom (Slogan Sekolah &amp; Override Naskah)</summary>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-top:8px;">' +
      '<div><label class="field-label" style="font-size:0.72rem;">Sapaan Pembuka (ID)</label><input id="inpBellGreetId" class="input" style="font-size:0.78rem;" placeholder="Contoh: SMP Negeri 1 Gondang." value="' + store.esc(cfg.customGreetingId || "") + '" /></div>' +
      '<div><label class="field-label" style="font-size:0.72rem;">Opening Greeting (EN)</label><input id="inpBellGreetEn" class="input" style="font-size:0.78rem;" placeholder="Example: SMP Negeri 1 Gondang." value="' + store.esc(cfg.customGreetingEn || "") + '" /></div>' +
      '<div><label class="field-label" style="font-size:0.72rem;">Kalimat Penutup / Slogan (ID)</label><input id="inpBellCloseId" class="input" style="font-size:0.78rem;" placeholder="Contoh: Disiplin, peduli, berprestasi." value="' + store.esc(cfg.customClosingId || "") + '" /></div>' +
      '<div><label class="field-label" style="font-size:0.72rem;">Closing Slogan (EN)</label><input id="inpBellCloseEn" class="input" style="font-size:0.78rem;" placeholder="Example: Stay kind and keep shining." value="' + store.esc(cfg.customClosingEn || "") + '" /></div>' +
      '<div style="grid-column:1/-1;"><label class="field-label" style="font-size:0.72rem;">Override Naskah Bel Masuk (ID, opsional — placeholder: <code>{label}</code>, <code>{hhmm}</code>)</label><input id="inpBellScriptMasukId" class="input" style="font-size:0.78rem;" placeholder="Kosongkan untuk memakai naskah otomatis bawaan" value="' + store.esc(cScripts.masuk_id || "") + '" /></div>' +
      '<div style="grid-column:1/-1;"><label class="field-label" style="font-size:0.72rem;">Override Naskah Bel Masuk (EN, opsional — placeholder: <code>{enLabel}</code>, <code>{hhmm}</code>)</label><input id="inpBellScriptMasukEn" class="input" style="font-size:0.78rem;" placeholder="Leave empty to use default English script" value="' + store.esc(cScripts.masuk_en || "") + '" /></div>' +
      '<div style="grid-column:1/-1;display:flex;gap:6px;flex-wrap:wrap;">' +
      '<button type="button" class="btn-primary btn-sm" id="btnSaveBellCustomText">Simpan Teks Kustom</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnResetBellCustomText">Reset ke Default</button>' +
      '</div></div></details>' +
      (function () {
        var logs = Array.isArray(cfg.broadcastLog) ? cfg.broadcastLog : [];
        return '<details class="sub-card" style="margin-top:10px;"><summary style="cursor:pointer;font-size:0.8rem;font-weight:700;color:var(--accent);">Riwayat Siaran Bel &amp; Pengumuman (' + logs.length + ')</summary>' +
          '<div style="margin-top:8px;">' +
          (logs.length
            ? ('<div style="display:flex;justify-content:flex-end;margin-bottom:6px;"><button type="button" class="btn-outline btn-sm" id="btnClearBellLog" style="font-size:0.7rem;padding:2px 8px;">Bersihkan Log</button></div>' +
               '<div style="max-height:180px;overflow-y:auto;display:grid;gap:4px;">' +
               logs.slice(0, 20).map(function (lg) {
                 return '<div style="font-size:0.73rem;padding:5px 8px;border-radius:8px;background:var(--surface-soft);display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
                   '<div><strong>' + store.esc(lg.title || "Bel") + '</strong> — <span style="color:var(--text-muted);">' + store.esc(lg.text || "") + '</span></div>' +
                   '<span class="badge" style="font-size:0.65rem;">' + store.esc((lg.date || "") + " " + (lg.time || "")) + '</span></div>';
               }).join("") + '</div>')
            : '<div style="font-size:0.74rem;color:var(--text-muted);">Belum ada riwayat siaran bel/pengumuman tercatat.</div>') +
          '</div></details>';
      })();

    root.appendChild(host);

    function populateVoiceSelects() {
      var voices = getAvailableVoices();
      var curCfg = (store.getState().bellConfig) || {};
      var fill = function (selId, prefix, savedUri, autoLbl) {
        var el = host.querySelector(selId);
        if (!el) return;
        var matched = voices.filter(function (v) {
          var l = String(v.lang || "").toLowerCase();
          return l.indexOf(prefix) === 0 || (prefix === "id" && /bahasa|indo|ms-my/i.test(String(v.name || "") + " " + l));
        }).sort(function (a, b) { return scoreVoice(b, prefix, curCfg.voiceGender || "female") - scoreVoice(a, prefix, curCfg.voiceGender || "female"); });
        el.innerHTML = '<option value="">' + autoLbl + '</option>' + matched.map(function (v) {
          var isSel = savedUri && (v.voiceURI === savedUri || v.name === savedUri) ? "selected" : "";
          var gTag = FEMALE_VOICE_HINTS.test(v.name) ? " • Wanita" : (MALE_VOICE_HINTS.test(v.name) ? " • Pria" : "");
          return '<option value="' + store.esc(v.voiceURI) + '" ' + isSel + '>' + store.esc(v.name) + ' (' + store.esc(v.lang) + gTag + ')</option>';
        }).join("");
      };
      fill("#selBellVoiceId", "id", curCfg.voiceIdUri, "Otomatis Terbaik (Rekomendasi)");
      fill("#selBellVoiceEn", "en", curCfg.voiceEnUri, "Auto Best Natural Voice");
    }
    populateVoiceSelects();
    try {
      if (global.speechSynthesis && typeof global.speechSynthesis.addEventListener === "function") {
        global.speechSynthesis.addEventListener("voiceschanged", populateVoiceSelects);
      }
    } catch (e) {}

    function refreshPreview(nextCfg) {
      var pv = host.querySelector("#bellScriptPreview");
      if (!pv) return;
      var built = buildBellAnnouncement("masuk", { label: "Jam ke-1", hhmm: "07:00" }, nextCfg);
      pv.innerHTML = '<strong style="color:var(--text);">Pratinjau Pengumuman:</strong><br/>' +
        (built.mode === "id" || built.mode === "bilingual" || built.mode === "trilingual" ? ('<span><strong>ID:</strong> ' + store.esc(built.idText) + '</span><br/>') : '') +
        (built.mode === "en" || built.mode === "bilingual" || built.mode === "trilingual" ? ('<span><strong>EN:</strong> ' + store.esc(built.enText) + '</span><br/>') : '') +
        (built.mode === "jv" || built.mode === "trilingual" ? ('<span><strong>JV:</strong> ' + store.esc(built.jvText) + '</span>') : '');
    }

    function readCurrentPatch() {
      var rateVal = Number(host.querySelector("#rngBellRate").value) || 0.94;
      var cvPct = Number(host.querySelector("#rngBellChimeVol").value);
      var vvPct = Number(host.querySelector("#rngBellVoiceVol").value);
      var cur = (store.getState().bellConfig) || {};
      var nextScripts = Object.assign({}, cur.customScripts || {}, {
        masuk_id: (host.querySelector("#inpBellScriptMasukId").value || "").trim(),
        masuk_en: (host.querySelector("#inpBellScriptMasukEn").value || "").trim()
      });
      return {
        enabled: Boolean(host.querySelector("#chkBellAuto").checked),
        chimeSound: Boolean(host.querySelector("#chkBellChime").checked),
        voiceSpeech: Boolean(host.querySelector("#chkBellSpeech").checked),
        teacherReminder: Boolean(host.querySelector("#chkBellTeacherWarn").checked),
        warnBeforeMin: Math.min(30, Math.max(1, Number(host.querySelector("#inpBellWarnMin").value) || 5)),
        voiceLangMode: host.querySelector("#selBellLangMode").value || "bilingual",
        voiceGender: host.querySelector("#selBellVoiceGender").value || "female",
        voiceTone: host.querySelector("#selBellTone").value || "melodious",
        chimeStyle: host.querySelector("#selBellChimeStyle").value || "westminster",
        chimeVolume: clamp01(isFinite(cvPct) ? cvPct / 100 : 0.85, 0.85),
        voiceVolume: clamp01(isFinite(vvPct) ? vvPct / 100 : 1.0, 1.0),
        repeatCount: Math.min(3, Math.max(1, Number(host.querySelector("#selBellRepeat").value) || 1)),
        voiceRate: Math.min(1.15, Math.max(0.8, rateVal)),
        voiceIdUri: host.querySelector("#selBellVoiceId").value || "",
        voiceEnUri: host.querySelector("#selBellVoiceEn").value || "",
        customGreetingId: (host.querySelector("#inpBellGreetId").value || "").trim(),
        customGreetingEn: (host.querySelector("#inpBellGreetEn").value || "").trim(),
        customClosingId: (host.querySelector("#inpBellCloseId").value || "").trim(),
        customClosingEn: (host.querySelector("#inpBellCloseEn").value || "").trim(),
        customScripts: nextScripts
      };
    }

    function saveCfgPatch() {
      var patch = readCurrentPatch();
      var lblR = host.querySelector("#lblBellRate");
      if (lblR) lblR.textContent = patch.voiceRate.toFixed(2) + "x";
      var lblCv = host.querySelector("#lblBellChimeVol");
      if (lblCv) lblCv.textContent = Math.round(patch.chimeVolume * 100) + "%";
      var lblVv = host.querySelector("#lblBellVoiceVol");
      if (lblVv) lblVv.textContent = Math.round(patch.voiceVolume * 100) + "%";
      store.mutate(function (s) {
        s.bellConfig = Object.assign({}, s.bellConfig || {}, patch);
      }, "Ubah Pengaturan Bel Otomatis");
      refreshPreview(patch);
      ensureBellDaemon();
    }

    [
      "#chkBellAuto", "#chkBellChime", "#chkBellSpeech", "#chkBellTeacherWarn", "#inpBellWarnMin",
      "#selBellLangMode", "#selBellVoiceGender", "#selBellTone", "#selBellChimeStyle", "#rngBellRate",
      "#rngBellChimeVol", "#rngBellVoiceVol", "#selBellRepeat", "#selBellVoiceId", "#selBellVoiceEn"
    ].forEach(function (sel) {
      var el = host.querySelector(sel);
      if (el) el.addEventListener("change", saveCfgPatch);
    });
    var bindRangeLbl = function (id, lblId, fmt) {
      var r = host.querySelector(id);
      if (r) r.addEventListener("input", function () {
        var l = host.querySelector(lblId);
        if (l) l.textContent = fmt(Number(r.value));
      });
    };
    bindRangeLbl("#rngBellRate", "#lblBellRate", function (v) { return (v || 0.94).toFixed(2) + "x"; });
    bindRangeLbl("#rngBellChimeVol", "#lblBellChimeVol", function (v) { return Math.round(isFinite(v) ? v : 85) + "%"; });
    bindRangeLbl("#rngBellVoiceVol", "#lblBellVoiceVol", function (v) { return Math.round(isFinite(v) ? v : 100) + "%"; });

    var btnSaveTxt = host.querySelector("#btnSaveBellCustomText");
    if (btnSaveTxt) btnSaveTxt.addEventListener("click", function () {
      saveCfgPatch();
      if (Ui()) Ui().toast("Teks Bel Tersimpan", "Sapaan, slogan & naskah kustom berhasil diterapkan.", "TERSIMPAN");
    });
    var btnResetTxt = host.querySelector("#btnResetBellCustomText");
    if (btnResetTxt) btnResetTxt.addEventListener("click", function () {
      ["#inpBellGreetId", "#inpBellGreetEn", "#inpBellCloseId", "#inpBellCloseEn", "#inpBellScriptMasukId", "#inpBellScriptMasukEn"].forEach(function (sel) {
        var el = host.querySelector(sel); if (el) el.value = "";
      });
      saveCfgPatch();
      if (Ui()) Ui().toast("Naskah Direset", "Kembali ke naskah pengumuman bawaan modern.", "INFO");
    });

    var btnQuickCast = host.querySelector("#btnQuickCastSpeak");
    if (btnQuickCast) btnQuickCast.addEventListener("click", function () {
      var inpQ = host.querySelector("#inpQuickCastText");
      var qTxt = (inpQ ? inpQ.value : "").trim();
      if (!qTxt) { if (Ui()) Ui().toast("Teks Kosong", "Ketik pengumuman cepat yang ingin disiarkan.", "PERINGATAN"); return; }
      quickBroadcast(qTxt, {
        voiceGender: host.querySelector("#selQuickCastGender").value || "default",
        repeatCount: Number(host.querySelector("#selQuickCastRepeat").value) || 2
      });
    });

    var btnExportPack = host.querySelector("#btnExportBellPack");
    if (btnExportPack) btnExportPack.addEventListener("click", function () {
      var curCfg = store.getState().bellConfig || {};
      var payload = JSON.stringify({
        type: "sim_bell_pack_v1",
        exportedAt: new Date().toISOString(),
        customGreetingId: curCfg.customGreetingId || "",
        customGreetingEn: curCfg.customGreetingEn || "",
        customClosingId: curCfg.customClosingId || "",
        customClosingEn: curCfg.customClosingEn || "",
        customScripts: curCfg.customScripts || {},
        customAnnouncements: Array.isArray(curCfg.customAnnouncements) ? curCfg.customAnnouncements : []
      }, null, 2);
      if (store.downloadText) store.downloadText("paket-pengumuman-bel.json", payload, "application/json");
      else if (Ui() && typeof Ui().download === "function") Ui().download("paket-pengumuman-bel.json", payload, "application/json");
      else {
        var blob = new Blob([payload], { type: "application/json" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a"); a.href = url; a.download = "paket-pengumuman-bel.json";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }
      if (Ui()) Ui().toast("Paket Diekspor", "paket-pengumuman-bel.json siap dibagikan ke perangkat piket.", "SUKSES");
    });

    var inpImportPack = host.querySelector("#inpImportBellPack");
    if (inpImportPack) inpImportPack.addEventListener("change", function () {
      var f = inpImportPack.files && inpImportPack.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var d = JSON.parse(String(reader.result || "{}"));
          if (!d || !Array.isArray(d.customAnnouncements)) throw new Error("Format paket tidak sesuai.");
          store.mutate(function (s) {
            var bc = Object.assign({}, s.bellConfig || {});
            var existing = Array.isArray(bc.customAnnouncements) ? bc.customAnnouncements.slice() : [];
            var byId = {}; existing.forEach(function (x, i) { if (x && x.id) byId[x.id] = i; });
            d.customAnnouncements.forEach(function (it) {
              if (!it || !it.title || !it.textId) return;
              var cid = String(it.id || ("cann_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)));
              var rec = Object.assign({}, it, { id: cid, audioMeta: null });
              if (byId[cid] !== undefined) existing[byId[cid]] = rec;
              else existing.push(rec);
            });
            bc.customAnnouncements = existing;
            if (d.customGreetingId) bc.customGreetingId = String(d.customGreetingId);
            if (d.customGreetingEn) bc.customGreetingEn = String(d.customGreetingEn);
            if (d.customClosingId) bc.customClosingId = String(d.customClosingId);
            if (d.customClosingEn) bc.customClosingEn = String(d.customClosingEn);
            s.bellConfig = bc;
          }, "Impor Paket Pengumuman Bel", d.customAnnouncements.length + " item");
          if (Ui()) Ui().toast("Impor Berhasil", d.customAnnouncements.length + " pengumuman dimuat ke perangkat ini.", "SUKSES");
        } catch (err) {
          if (Ui()) Ui().toast("Gagal Impor", String(err && err.message || err), "ERROR");
        }
        inpImportPack.value = "";
      };
      reader.readAsText(f);
    });

    var btnClearLog = host.querySelector("#btnClearBellLog");
    if (btnClearLog) btnClearLog.addEventListener("click", function () {
      store.mutate(function (s) {
        s.bellConfig = Object.assign({}, s.bellConfig || {}, { broadcastLog: [] });
      }, "Bersihkan Log Siaran Bel");
      if (Ui()) Ui().toast("Log Dibersihkan", "Riwayat siaran bel telah dikosongkan.", "INFO");
    });

    host.querySelectorAll("[data-bell-special]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sk = btn.getAttribute("data-bell-special");
        ringBellEvent(sk, "Pengumuman Khusus: " + btn.textContent, null, { label: btn.textContent, hhmm: "" });
      });
    });

    // --- Custom Self-Filled Announcement Builder ---
    var cFormWrap = host.querySelector("#bellCustomAnnFormWrap");
    var cAudioPending = null;
    var cAudioLbl = host.querySelector("#lblCannAudioPicked");
    var resetCannForm = function (item) {
      host.querySelector("#inpCannId").value = item ? item.id : "";
      host.querySelector("#lblCannFormTitle").textContent = item ? ("Edit Pengumuman: " + (item.title || "")) : "Tambah Pengumuman Kustom (Siapkan Suara Sesuai Kebutuhan)";
      host.querySelector("#inpCannTitle").value = item ? (item.title || "") : "";
      host.querySelector("#selCannGender").value = item ? (item.voiceGender || "default") : "default";
      host.querySelector("#selCannChime").value = item ? (item.chimeStyle || "default") : "default";
      host.querySelector("#selCannDay").value = item ? (item.day || "ALL") : "ALL";
      host.querySelector("#inpCannTime").value = item ? (item.time || "") : "";
      host.querySelector("#inpCannTextId").value = item ? (item.textId || "") : "";
      host.querySelector("#inpCannTextEn").value = item ? (item.textEn || "") : "";
      host.querySelector("#inpCannTextJv").value = item ? (item.textJv || "") : "";
      cAudioPending = null;
      var fi = host.querySelector("#inpCannAudioFile"); if (fi) fi.value = "";
      if (cAudioLbl) cAudioLbl.textContent = (item && item.audioMeta && item.audioMeta.name) ? ("Audio aktif: " + item.audioMeta.name) : "Belum ada file audio dipilih.";
    };
    var btnToggleCann = host.querySelector("#btnToggleCustomAnnForm");
    if (btnToggleCann && cFormWrap) btnToggleCann.addEventListener("click", function () {
      var opening = cFormWrap.style.display === "none";
      if (opening) { resetCannForm(null); cFormWrap.style.display = "block"; host.querySelector("#inpCannTitle").focus(); }
      else { cFormWrap.style.display = "none"; }
    });
    var btnCancelCann = host.querySelector("#btnCancelCustomAnn");
    if (btnCancelCann && cFormWrap) btnCancelCann.addEventListener("click", function () { cFormWrap.style.display = "none"; });
    var inpCannFile = host.querySelector("#inpCannAudioFile");
    if (inpCannFile) inpCannFile.addEventListener("change", function () {
      var f = inpCannFile.files && inpCannFile.files[0];
      if (!f) { cAudioPending = null; return; }
      if (f.size > 12 * 1024 * 1024) {
        if (Ui()) Ui().toast("File Terlalu Besar", "Ukuran maksimal audio 12 MB.", "PERINGATAN");
        inpCannFile.value = ""; cAudioPending = null; return;
      }
      cAudioPending = f;
      if (cAudioLbl) cAudioLbl.textContent = "Siap disimpan: " + f.name + " (" + Math.max(1, Math.round(f.size / 1024)) + " KB)";
    });
    var btnPreviewCann = host.querySelector("#btnPreviewCustomAnn");
    if (btnPreviewCann) btnPreviewCann.addEventListener("click", function () {
      var tId = (host.querySelector("#inpCannTextId").value || "").trim();
      var tEn = (host.querySelector("#inpCannTextEn").value || "").trim();
      var tJv = (host.querySelector("#inpCannTextJv").value || "").trim();
      if (!tId && !tEn && !tJv) {
        if (Ui()) Ui().toast("Teks Kosong", "Isi minimal teks pengumuman Bahasa Indonesia untuk uji putar.", "PERINGATAN");
        return;
      }
      playCustomAnnouncement({
        id: (host.querySelector("#inpCannId").value || "preview"),
        title: (host.querySelector("#inpCannTitle").value || "Uji Pengumuman").trim(),
        textId: tId, textEn: tEn, textJv: tJv,
        voiceGender: host.querySelector("#selCannGender").value || "default",
        chimeStyle: host.querySelector("#selCannChime").value || "default"
      });
    });
    var btnSaveCann = host.querySelector("#btnSaveCustomAnn");
    if (btnSaveCann) btnSaveCann.addEventListener("click", function () {
      var title = (host.querySelector("#inpCannTitle").value || "").trim();
      var textId = (host.querySelector("#inpCannTextId").value || "").trim();
      if (!title) { if (Ui()) Ui().toast("Judul Wajib", "Isi judul / nama tombol pengumuman terlebih dahulu.", "PERINGATAN"); return; }
      if (!textId) { if (Ui()) Ui().toast("Teks Wajib", "Isi teks pengumuman Bahasa Indonesia.", "PERINGATAN"); return; }
      var editId = (host.querySelector("#inpCannId").value || "").trim();
      var recId = editId || ("cann_" + Date.now().toString(36));
      var curList = ((store.getState().bellConfig || {}).customAnnouncements) || [];
      var prev = editId ? curList.find(function (x) { return x.id === editId; }) : null;
      var saveMeta = function (audioMetaObj) {
        var rec = {
          id: recId,
          title: title,
          textId: textId,
          textEn: (host.querySelector("#inpCannTextEn").value || "").trim(),
          textJv: (host.querySelector("#inpCannTextJv").value || "").trim(),
          voiceGender: host.querySelector("#selCannGender").value || "default",
          chimeStyle: host.querySelector("#selCannChime").value || "default",
          day: host.querySelector("#selCannDay").value || "ALL",
          time: (host.querySelector("#inpCannTime").value || "").trim(),
          audioMeta: audioMetaObj !== undefined ? audioMetaObj : (prev ? prev.audioMeta : null),
          enabled: true
        };
        store.mutate(function (s) {
          var bc = Object.assign({}, s.bellConfig || {});
          var arr = Array.isArray(bc.customAnnouncements) ? bc.customAnnouncements.slice() : [];
          var ix = arr.findIndex(function (x) { return x.id === recId; });
          if (ix >= 0) arr[ix] = rec; else arr.push(rec);
          bc.customAnnouncements = arr;
          s.bellConfig = bc;
        }, editId ? "Edit Pengumuman Bel" : "Tambah Pengumuman Bel", title);
        ensureBellDaemon();
        if (Ui()) Ui().toast("Pengumuman Tersimpan", "\"" + title + "\" siap disiarkan 1-klik" + (rec.time ? (" & otomatis pukul " + rec.time) : "") + ".", "TERSIMPAN");
      };
      if (cAudioPending) {
        BellAudioVault.save("custom_" + recId, cAudioPending).then(function () {
          saveMeta({ name: cAudioPending.name, size: cAudioPending.size, type: cAudioPending.type || "audio/mpeg", at: new Date().toISOString() });
        }).catch(function () { saveMeta(null); });
      } else {
        saveMeta(undefined);
      }
    });
    host.querySelectorAll("[data-bell-custom-play]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cid = btn.getAttribute("data-bell-custom-play");
        var list = ((store.getState().bellConfig || {}).customAnnouncements) || [];
        var found = list.find(function (x) { return x.id === cid; });
        if (found) playCustomAnnouncement(found);
      });
    });
    host.querySelectorAll("[data-bell-custom-edit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cid = btn.getAttribute("data-bell-custom-edit");
        var list = ((store.getState().bellConfig || {}).customAnnouncements) || [];
        var found = list.find(function (x) { return x.id === cid; });
        if (found && cFormWrap) {
          resetCannForm(found);
          cFormWrap.style.display = "block";
          cFormWrap.scrollIntoView && cFormWrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    });
    host.querySelectorAll("[data-bell-custom-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cid = btn.getAttribute("data-bell-custom-del");
        var list = ((store.getState().bellConfig || {}).customAnnouncements) || [];
        var found = list.find(function (x) { return x.id === cid; });
        var doDel = function () {
          BellAudioVault.remove("custom_" + cid);
          store.mutate(function (s) {
            var bc = Object.assign({}, s.bellConfig || {});
            bc.customAnnouncements = (Array.isArray(bc.customAnnouncements) ? bc.customAnnouncements : []).filter(function (x) { return x.id !== cid; });
            s.bellConfig = bc;
          }, "Hapus Pengumuman Bel", found ? found.title : cid);
          if (Ui()) Ui().toast("Pengumuman Dihapus", (found ? found.title : "Item") + " telah dihapus.", "INFO");
        };
        if (Ui() && typeof Ui().confirm === "function") Ui().confirm("Hapus Pengumuman", "Hapus pengumuman \"" + (found ? found.title : cid) + "\"?", doDel);
        else doDel();
      });
    });

    host.querySelectorAll("[data-bell-upload]").forEach(function (inp) {
      inp.addEventListener("change", function () {
        var file = inp.files && inp.files[0];
        var slot = inp.getAttribute("data-bell-upload");
        if (!file || !slot) return;
        if (file.size > 12 * 1024 * 1024) {
          if (Ui()) Ui().toast("File Terlalu Besar", "Ukuran maksimal audio 12 MB.", "PERINGATAN");
          inp.value = "";
          return;
        }
        BellAudioVault.save(slot, file).then(function () {
          store.mutate(function (s) {
            var bc = Object.assign({}, s.bellConfig || {});
            bc.customAudioMeta = Object.assign({}, bc.customAudioMeta || {});
            bc.customAudioMeta[slot] = { name: file.name, size: file.size, type: file.type || "audio/mpeg", at: new Date().toISOString() };
            s.bellConfig = bc;
          }, "Upload Audio Bel Kustom", slot + ": " + file.name);
          if (Ui()) Ui().toast("Audio Tersimpan", file.name + " siap dipakai untuk slot " + slot + ".", "SUKSES");
        }).catch(function (err) {
          if (Ui()) Ui().toast("Gagal Menyimpan Audio", String(err && err.message || err), "ERROR");
        });
      });
    });
    host.querySelectorAll("[data-bell-play]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var slot = btn.getAttribute("data-bell-play");
        var vol = clamp01((store.getState().bellConfig || {}).chimeVolume, 0.85);
        playCustomAudioClip(slot, vol, function (ok) {
          if (!ok && Ui()) Ui().toast("Audio Tidak Ditemukan", "File audio tidak dapat diputar di perangkat ini.", "INFO");
        });
      });
    });
    host.querySelectorAll("[data-bell-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var slot = btn.getAttribute("data-bell-del");
        BellAudioVault.remove(slot).then(function () {
          store.mutate(function (s) {
            var bc = Object.assign({}, s.bellConfig || {});
            var m = Object.assign({}, bc.customAudioMeta || {});
            delete m[slot];
            bc.customAudioMeta = m;
            s.bellConfig = bc;
          }, "Hapus Audio Bel Kustom", slot);
          if (Ui()) Ui().toast("Audio Dihapus", "Slot " + slot + " kembali memakai nada harmonis bawaan.", "INFO");
        });
      });
    });

    var btnTm = host.querySelector("#btnTestBellMasuk");
    if (btnTm) btnTm.addEventListener("click", function () {
      ringBellEvent("masuk", "Uji Bel Masuk Kelas", null, { label: "Jam ke-1", hhmm: "07:00" });
    });
    var btnTi = host.querySelector("#btnTestBellIstirahat");
    if (btnTi) btnTi.addEventListener("click", function () {
      ringBellEvent("istirahat", "Uji Bel Istirahat", null, { label: "Istirahat Pertama", hhmm: "09:40" });
    });
    var btnTp = host.querySelector("#btnTestBellPulang");
    if (btnTp) btnTp.addEventListener("click", function () {
      ringBellEvent("pulang", "Uji Bel Pulang", null, { label: "Pulang", hhmm: "13:20" });
    });
    var btnTs = host.querySelector("#btnTestBellStop");
    if (btnTs) btnTs.addEventListener("click", function () {
      stopBellSpeech();
      if (Ui()) Ui().toast("Suara Dihentikan", "Pemutaran pengumuman suara bel telah dihentikan.", "INFO");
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
    version: "3.49.0",
    playChimePattern: playChimePattern,
    ringBellEvent: ringBellEvent,
    tickBellEngine: tickBellEngine,
    buildBellAnnouncement: buildBellAnnouncement,
    playCustomAnnouncement: playCustomAnnouncement,
    quickBroadcast: quickBroadcast,
    pickBestVoice: pickBestVoice,
    stopBellSpeech: stopBellSpeech,
    BellAudioVault: BellAudioVault,
    openKiosk: openKioskOverlay,
    closeKiosk: closeKioskOverlay,
    renderKioskContents: renderKioskContents,
    installWorkspaceHooks: installWorkspaceHooks
  };
})(window);
