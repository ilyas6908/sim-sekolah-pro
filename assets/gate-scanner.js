/* =========================================================================
 * SIM SEKOLAH PRO — MORNING GATE FACE & QR SCANNER (v3.38.1)
 * Hands-free dual engine:
 *  - Mode Hybrid (Wajah + QR Paralel), Face Only, or QR Only.
 *  - Live AR face tracking box + QR-synced identity tag (Nama, NIS, NISN,
 *    Kelas + mini foto) mirrored safely for front cameras.
 *  - Face Detection/Matching: Native FaceDetector (crop) + 96-D local
 *    luminance/gradient/color descriptor (100% offline on ALL devices)
 *    + optional lazy neural 128-D loader with automatic 96-D fallback
 *    + multi-pose averaging + 2-frame confirmation + 30s cooldown.
 *  - QR Scanning: Native BarcodeDetector -> Offline jsQR fallback
 *    (iOS Safari / Firefox / Mac) -> USB/Bluetooth / Manual input.
 *  - Auto-ON Attendance Schedule + per-device Kiosk opt-in + holiday skip
 *    + Screen Wake Lock + live frame indicator + queue pause + auto-retry.
 *  - Offline Queue: Auto-queues check-ins when offline/network fails and
 *    auto-flushes to Cloud GAS immediately on reconnect.
 * ========================================================================= */
(function (global) {
  "use strict";

  var QUEUE_KEY = "sim_gate_offline_queue_v1";
  var DEVICE_AUTO_KEY = "sim_gate_device_auto_on_v1";
  var COOLDOWN_MS = 30000;
  var QUEUE_PAUSE_MS = 1600;
  var CAM_RETRY_MS = 5000;
  var CAM_MAX_RETRIES = 12;
  var FACE_MATCH_THRESHOLD = 0.84;
  var FACE_STABLE_FRAMES = 2;
  var NEURAL_CDN_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/dist/face-api.js";

  var _cooldownMap = {};
  var _cooldownMeta = {};
  var _activeModal = null;
  var _activeStream = null;
  var _scanRaf = null;
  var _scanBusy = false;
  var _stableCandidateId = "";
  var _stableCount = 0;
  var _qrLastHintAt = 0;
  var _currentFacing = "user";
  var _currentDeviceId = "";
  var _fillLightOn = false;
  var _torchOn = false;
  var _mode = "hybrid"; // "hybrid" | "face" | "qr"
  var _pauseUntilMs = 0;
  var _wakeLock = null;
  var _camRetryTimer = null;
  var _camRetryCount = 0;
  var _schedulerTimer = null;
  var _autoOpened = false;
  var _dismissedWindowKey = "";
  var _neuralState = { status: "idle", tried: false }; // idle | loading | ready | fallback

  function S() { return global.SimStore; }
  function Ui() { return global.SimUi; }
  function esc(s) {
    var st = S();
    return (st && typeof st.esc === "function") ? st.esc(s) : String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  // --- Sound & Bilingual TTS Feedback ---
  function playGateChime(ok) {
    try {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var notes = ok ? [587.33, 880, 1174.66] : [330, 261.63];
      var now = ctx.currentTime;
      notes.forEach(function (hz, idx) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = ok ? "sine" : "triangle";
        o.frequency.setValueAtTime(hz, now + idx * 0.11);
        g.gain.setValueAtTime(0.001, now + idx * 0.11);
        g.gain.linearRampToValueAtTime(0.18, now + idx * 0.11 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.28);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + idx * 0.11);
        o.stop(now + idx * 0.11 + 0.3);
      });
      setTimeout(function () { try { ctx.close(); } catch (e) {} }, 1200);
    } catch (e) {}
  }

  function speakGreeting(stu, statusCode, timeStr, bilingual) {
    try {
      if (!global.speechSynthesis || typeof global.SpeechSynthesisUtterance !== "function") return;
      var isLate = statusCode === "T";
      var idTxt = isLate
        ? ("Selamat pagi " + stu.name + ", kelas " + (stu.className || "") + ". Tercatat hadir terlambat pukul " + timeStr + ".")
        : ("Selamat pagi " + stu.name + ", kelas " + (stu.className || "") + ". Hadir tepat waktu. Selamat belajar!");
      var enTxt = isLate
        ? ("Good morning " + stu.name + ". Checked in late at " + timeStr + ".")
        : ("Good morning " + stu.name + ". On time. Have a great day!");
      global.speechSynthesis.cancel();
      var u1 = new global.SpeechSynthesisUtterance(idTxt);
      u1.lang = "id-ID";
      u1.rate = 0.98;
      if (bilingual !== false) {
        u1.onend = function () {
          try {
            var u2 = new global.SpeechSynthesisUtterance(enTxt);
            u2.lang = "en-US";
            u2.rate = 0.96;
            global.speechSynthesis.speak(u2);
          } catch (e) {}
        };
      }
      global.speechSynthesis.speak(u1);
    } catch (e) {}
  }

  // --- Lightweight 96-D Offline Face Descriptor (Color + Luma Grid + Gradients) ---
  function l2Normalize(arr) {
    var sum = 0;
    for (var i = 0; i < arr.length; i++) sum += arr[i] * arr[i];
    var norm = Math.sqrt(sum) || 1;
    var out = new Array(arr.length);
    for (var j = 0; j < arr.length; j++) out[j] = Number((arr[j] / norm).toFixed(4));
    return out;
  }

  function cosineSimilarity(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || !a.length || a.length !== b.length) return 0;
    var dot = 0, na = 0, nb = 0;
    for (var i = 0; i < a.length; i++) {
      var x = Number(a[i]) || 0;
      var y = Number(b[i]) || 0;
      dot += x * y;
      na += x * x;
      nb += y * y;
    }
    var den = Math.sqrt(na) * Math.sqrt(nb);
    return den > 0 ? (dot / den) : 0;
  }

  function extractDescriptorFromCanvas(sourceCanvas, box) {
    var sw = sourceCanvas.width || 0;
    var sh = sourceCanvas.height || 0;
    if (!sw || !sh) return null;

    // Default central oval crop when FaceDetector box is absent
    var sx, sy, cw, ch;
    if (box && box.width > 20 && box.height > 20) {
      sx = Math.max(0, Math.floor(box.x));
      sy = Math.max(0, Math.floor(box.y));
      cw = Math.min(sw - sx, Math.floor(box.width));
      ch = Math.min(sh - sy, Math.floor(box.height));
    } else {
      cw = Math.floor(Math.min(sw, sh) * 0.62);
      ch = Math.floor(cw * 1.12);
      if (ch > sh) { ch = sh; cw = Math.floor(sh / 1.12); }
      sx = Math.floor((sw - cw) / 2);
      sy = Math.floor((sh - ch) / 2);
    }

    var SZ = 32;
    var tmp = document.createElement("canvas");
    tmp.width = SZ;
    tmp.height = SZ;
    var tctx = tmp.getContext("2d", { willReadFrequently: true });
    if (!tctx) return null;
    tctx.drawImage(sourceCanvas, sx, sy, cw, ch, 0, 0, SZ, SZ);
    var data = tctx.getImageData(0, 0, SZ, SZ).data;

    // Check average brightness & variance to reject black/blank/blocked frames
    var luma = new Float32Array(SZ * SZ);
    var sumL = 0;
    for (var i = 0; i < SZ * SZ; i++) {
      var r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
      var y = 0.299 * r + 0.587 * g + 0.114 * b;
      luma[i] = y;
      sumL += y;
    }
    var meanL = sumL / (SZ * SZ);
    var varSum = 0;
    for (var k = 0; k < SZ * SZ; k++) {
      var diff = luma[k] - meanL;
      varSum += diff * diff;
    }
    var stdL = Math.sqrt(varSum / (SZ * SZ));
    if (meanL < 18 || stdL < 8) return null; // too dark or flat/covered lens

    // 4x4 grid (16 cells) x 6 features = 96-D descriptor:
    // [normLuma, gradX, gradY, edgeMag, rgChroma, ybChroma]
    var feat = [];
    var cell = SZ / 4;
    for (var cy = 0; cy < 4; cy++) {
      for (var cx = 0; cx < 4; cx++) {
        var sY = 0, sGx = 0, sGy = 0, sEm = 0, sRG = 0, sYB = 0, cnt = 0;
        for (var py = cy * cell; py < (cy + 1) * cell; py++) {
          for (var px = cx * cell; px < (cx + 1) * cell; px++) {
            var idx = py * SZ + px;
            var pIdx = idx * 4;
            var cr = data[pIdx], cg = data[pIdx + 1], cb = data[pIdx + 2];
            sY += (luma[idx] - meanL) / (stdL || 1);
            var gx = (px + 1 < SZ ? luma[idx + 1] : luma[idx]) - (px > 0 ? luma[idx - 1] : luma[idx]);
            var gy = (py + 1 < SZ ? luma[idx + SZ] : luma[idx]) - (py > 0 ? luma[idx - SZ] : luma[idx]);
            sGx += gx / (stdL || 1);
            sGy += gy / (stdL || 1);
            sEm += Math.sqrt(gx * gx + gy * gy) / (stdL || 1);
            sRG += (cr - cg) / 255;
            sYB += ((cr + cg) * 0.5 - cb) / 255;
            cnt++;
          }
        }
        feat.push(sY / cnt, sGx / cnt, sGy / cnt, sEm / cnt, (sRG / cnt) * 1.4, (sYB / cnt) * 1.4);
      }
    }
    return {
      descriptor: l2Normalize(feat),
      brightness: Math.round(meanL),
      contrast: Math.round(stdL),
      box: { x: sx, y: sy, width: cw, height: ch }
    };
  }

  function makeFaceThumbnail(sourceCanvas, box) {
    var sw = sourceCanvas.width || 0;
    var sh = sourceCanvas.height || 0;
    if (!sw || !sh) return "";
    var sx = 0, sy = 0, cw = sw, ch = sh;
    if (box && box.width > 20 && box.height > 20) {
      var pad = Math.round(Math.max(box.width, box.height) * 0.14);
      sx = Math.max(0, box.x - pad);
      sy = Math.max(0, box.y - pad);
      cw = Math.min(sw - sx, box.width + pad * 2);
      ch = Math.min(sh - sy, box.height + pad * 2);
    }
    var t = document.createElement("canvas");
    t.width = 128;
    t.height = 128;
    var ctx = t.getContext("2d", { willReadFrequently: true });
    if (!ctx) return "";
    ctx.drawImage(sourceCanvas, sx, sy, cw, ch, 0, 0, 128, 128);
    try { return t.toDataURL("image/jpeg", 0.65); } catch (e) { return ""; }
  }

  var _faceDetInstance = null;
  function detectFaceBox(canvas) {
    if (typeof global.FaceDetector !== "function") return Promise.resolve(null);
    try {
      if (!_faceDetInstance) _faceDetInstance = new global.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      return _faceDetInstance.detect(canvas).then(function (faces) {
        if (Array.isArray(faces) && faces.length && faces[0].boundingBox) return faces[0].boundingBox;
        return null;
      }).catch(function () { return null; });
    } catch (e) {
      return Promise.resolve(null);
    }
  }

  function getStudentQrIdentity(stu) {
    var s = stu || {};
    var store = S();
    var parsed = {};
    if (store && typeof store.buildStudentQrPayload === "function" && typeof store.parseStudentQrPayload === "function") {
      try {
        var payload = store.buildStudentQrPayload(s);
        parsed = store.parseStudentQrPayload(payload) || {};
      } catch (e) { parsed = {}; }
    }
    var nm = String(parsed.name || s.name || "-").trim();
    var cls = String(parsed.className || s.className || "-").trim();
    return {
      name: nm,
      nis: String(parsed.nis || s.nis || "-"),
      nisn: String(parsed.nisn || s.nisn || "-"),
      className: cls,
      qrLabel: nm + " | " + cls,
      thumb: String(s.faceThumb || "")
    };
  }

  function ensureGateFxStyles() {
    if (typeof document === "undefined" || !document.head || document.getElementById("simGateFxStyle")) return;
    var st = document.createElement("style");
    st.id = "simGateFxStyle";
    st.textContent =
      "@keyframes simGatePulse{0%{transform:scale(0.96);box-shadow:0 0 0 0 rgba(16,185,129,0.75);}60%{transform:scale(1.02);box-shadow:0 0 0 14px rgba(16,185,129,0);}100%{transform:scale(1);box-shadow:0 0 0 0 rgba(16,185,129,0);}}" +
      ".sim-gate-face-box{position:absolute;pointer-events:none;border:3px solid #f59e0b;border-radius:14px;transition:left .14s linear,top .14s linear,width .14s linear,height .14s linear,border-color .2s ease;z-index:2;display:none;}" +
      ".sim-gate-face-box.is-success{border-color:#10b981;animation:simGatePulse .65s ease-out 1;}" +
      ".sim-gate-face-box.is-cooldown{border-color:#0ea5e9;}" +
      ".sim-gate-face-box.is-warn{border-color:#fb923c;border-style:dashed;}" +
      ".sim-gate-face-tag{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(100% + 8px);pointer-events:none;z-index:3;min-width:clamp(185px,58vw,285px);max-width:min(92vw,310px);padding:6px 10px;border-radius:12px;background:rgba(15,23,42,0.9);color:#f8fafc;border:2px solid #f59e0b;box-shadow:0 8px 24px rgba(0,0,0,0.45);backdrop-filter:blur(6px);display:none;align-items:center;gap:8px;text-align:left;line-height:1.25;font-size:clamp(0.66rem,2.4vw,0.76rem);}" +
      ".sim-gate-face-tag.is-inside{top:10px;bottom:auto;}" +
      ".sim-gate-face-tag.is-success{background:rgba(6,78,59,0.94);border-color:#34d399;animation:simGatePulse .65s ease-out 1;}" +
      ".sim-gate-face-tag.is-cooldown{background:rgba(12,74,110,0.93);border-color:#38bdf8;}" +
      ".sim-gate-face-tag.is-warn{background:rgba(124,45,18,0.9);border-color:#fb923c;}" +
      ".sim-gate-face-tag img{width:clamp(34px,9vw,44px);height:clamp(34px,9vw,44px);border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.9);flex-shrink:0;}" +
      ".sim-gate-tag-badge{font-size:clamp(0.58rem,2vw,0.66rem);font-weight:800;letter-spacing:.04em;text-transform:uppercase;opacity:.95;}" +
      ".sim-gate-tag-name{font-size:clamp(0.76rem,2.8vw,0.88rem);font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px;}" +
      ".sim-gate-tag-meta{font-size:clamp(0.62rem,2.1vw,0.71rem);opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px;}";
    document.head.appendChild(st);
  }

  function extractFaceFromCanvas(canvas) {
    return detectFaceBox(canvas).then(function (box) {
      var info = extractDescriptorFromCanvas(canvas, box);
      if (!info) return null;
      return {
        descriptor: info.descriptor,
        thumb: makeFaceThumbnail(canvas, info.box),
        brightness: info.brightness,
        contrast: info.contrast,
        detectedNative: Boolean(box),
        box: info.box,
        srcWidth: canvas.width || 0,
        srcHeight: canvas.height || 0,
        engine: box ? "native-crop+local96d" : "local96d"
      };
    });
  }

  function extractFaceFromImageFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file) { resolve(null); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var maxDim = 480;
          var w = img.naturalWidth || img.width || 320;
          var h = img.naturalHeight || img.height || 320;
          if (w > maxDim || h > maxDim) {
            var scale = maxDim / Math.max(w, h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }
          var cvs = document.createElement("canvas");
          cvs.width = w;
          cvs.height = h;
          var ctx = cvs.getContext("2d", { willReadFrequently: true });
          if (ctx) ctx.drawImage(img, 0, 0, w, h);
          extractFaceFromCanvas(cvs).then(resolve).catch(reject);
        };
        img.onerror = function () { reject(new Error("File gambar tidak dapat dibaca.")); };
        img.src = String(reader.result || "");
      };
      reader.onerror = function () { reject(new Error("Gagal membaca file foto.")); };
      reader.readAsDataURL(file);
    });
  }

  function matchFaceDescriptor(probeDesc, students, threshold) {
    if (!Array.isArray(probeDesc) || !probeDesc.length || !Array.isArray(students)) return null;
    var minScore = Number(threshold) || FACE_MATCH_THRESHOLD;
    var bestStu = null;
    var bestScore = 0;
    var secondScore = 0;
    students.forEach(function (stu) {
      if (!stu) return;
      var pools = [];
      if (Array.isArray(stu.faceDescriptors) && stu.faceDescriptors.length) {
        stu.faceDescriptors.forEach(function (d) { if (Array.isArray(d) && d.length === probeDesc.length) pools.push(d); });
      }
      if (Array.isArray(stu.faceDescriptor) && stu.faceDescriptor.length === probeDesc.length) {
        pools.push(stu.faceDescriptor);
      }
      if (!pools.length) return;
      var stuBest = 0;
      pools.forEach(function (vec) {
        var sc = cosineSimilarity(probeDesc, vec);
        if (sc > stuBest) stuBest = sc;
      });
      if (stuBest > bestScore) {
        secondScore = bestScore;
        bestScore = stuBest;
        bestStu = stu;
      } else if (stuBest > secondScore) {
        secondScore = stuBest;
      }
    });
    if (!bestStu || bestScore < minScore) return { matched: false, score: bestScore, bestCandidate: bestStu };
    // Avoid ambiguous near-ties
    if (secondScore > 0 && (bestScore - secondScore) < 0.02 && bestScore < 0.92) {
      return { matched: false, score: bestScore, ambiguous: true, bestCandidate: bestStu };
    }
    return { matched: true, student: bestStu, score: bestScore };
  }

  // --- QR Decoder (Native BarcodeDetector -> Offline jsQR fallback) ---
  var _barcodeDet = null;
  function decodeQrFromCanvas(canvas) {
    var tryJsQr = function () {
      try {
        if (typeof global.jsQR !== "function") return null;
        var ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx || !canvas.width || !canvas.height) return null;
        var imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        var res = global.jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: "attemptBoth" });
        return (res && res.data) ? String(res.data).trim() : null;
      } catch (e) {
        return null;
      }
    };
    if (typeof global.BarcodeDetector === "function") {
      try {
        if (!_barcodeDet) _barcodeDet = new global.BarcodeDetector({ formats: ["qr_code"] });
        return _barcodeDet.detect(canvas).then(function (codes) {
          if (Array.isArray(codes) && codes.length && codes[0].rawValue) return String(codes[0].rawValue).trim();
          return tryJsQr();
        }).catch(function () { return tryJsQr(); });
      } catch (e) {
        return Promise.resolve(tryJsQr());
      }
    }
    return Promise.resolve(tryJsQr());
  }

  // --- Persistent Offline Queue & Auto-Sync on Reconnect ---
  function getOfflineQueue() {
    try {
      var raw = localStorage.getItem(QUEUE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveOfflineQueue(arr) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(Array.isArray(arr) ? arr.slice(-200) : [])); } catch (e) {}
  }

  function enqueueOfflineCheckIn(rec) {
    var q = getOfflineQueue();
    q.push(rec);
    saveOfflineQueue(q);
    return q.length;
  }

  function flushOfflineQueue(opts) {
    opts = opts || {};
    var q = getOfflineQueue();
    if (!q.length) return Promise.resolve({ flushed: 0, remaining: 0 });
    if (typeof navigator !== "undefined" && navigator.onLine === false && !opts.force) {
      return Promise.resolve({ flushed: 0, remaining: q.length, offline: true });
    }
    var store = S();
    var bridge = global.UnifiedBridge;
    if (bridge && typeof bridge.flushAfterUserSave === "function") {
      return Promise.resolve(bridge.flushAfterUserSave()).then(function () {
        saveOfflineQueue([]);
        if (Ui() && typeof Ui().toast === "function" && q.length) {
          Ui().toast("Antrean Gerbang Tersinkron", q.length + " presensi offline berhasil dikirim ke Cloud GAS.", "ONLINE");
        }
        return { flushed: q.length, remaining: 0 };
      }).catch(function () {
        return { flushed: 0, remaining: q.length, failed: true };
      });
    }
    // No cloud bridge connected: data is already saved inside SimStore locally
    if (store && typeof store.getState === "function") {
      return Promise.resolve({ flushed: 0, remaining: q.length, localOnly: true });
    }
    return Promise.resolve({ flushed: 0, remaining: q.length });
  }

  if (typeof global.addEventListener === "function") {
    global.addEventListener("online", function () {
      setTimeout(function () { flushOfflineQueue(); }, 1200);
    });
  }

  // --- Record Morning Check-In (Shared by Face, QR, USB & Manual) ---
  function recordGateCheckIn(stu, method, opts) {
    opts = opts || {};
    var store = S();
    if (!store || !stu) return { ok: false, error: "Data siswa tidak ditemukan." };
    var nowMs = Date.now();
    if (!opts.skipCooldown && _cooldownMap[stu.id] && (nowMs - _cooldownMap[stu.id]) < COOLDOWN_MS) {
      return { ok: false, cooldown: true, student: stu, lastMeta: _cooldownMeta[stu.id] || null };
    }
    _cooldownMap[stu.id] = nowMs;

    var st = store.getState();
    var gCfg = st.gateConfig || {};
    var dateIso = opts.dateIso || store.todayIso();
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, "0");
    var mm = String(now.getMinutes()).padStart(2, "0");
    var ss = String(now.getSeconds()).padStart(2, "0");
    var timeStr = hh + ":" + mm + ":" + ss;
    var startParts = String((st.school && st.school.schoolStartHm) || "07:00").split(":");
    var limitMin = Number(startParts[0] || 7) * 60 + Number(startParts[1] || 0);
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var lateMin = Math.max(0, nowMin - limitMin);
    var statusCode = lateMin > 0 ? "T" : "H";
    var isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
    var note = "Gerbang Pagi (" + method + ") " + timeStr + (lateMin > 0 ? (" • Telat " + lateMin + " mnt") : " • Tepat Waktu") + (isOffline ? " [Offline]" : "");

    var rec = {
      id: store.uid("att"),
      date: dateIso,
      studentId: stu.id,
      name: stu.name,
      nis: stu.nis || "",
      nisn: stu.nisn || "",
      className: stu.className || "",
      status: statusCode,
      method: method || "QR",
      checkInTime: timeStr,
      lateMinutes: lateMin,
      confidence: opts.confidence ? Math.round(opts.confidence * 100) : null,
      gateOfflineQueued: isOffline,
      note: note
    };

    var tatibLogged = false;
    store.mutate(function (s) {
      s.attendance = (s.attendance || []).filter(function (a) { return !(a.studentId === stu.id && a.date === dateIso); });
      s.attendance.unshift(rec);
      // Optional auto-TATIB late point
      var grace = Number(gCfg.tatibLateGraceMin);
      if (!isFinite(grace)) grace = 10;
      if (gCfg.tatibAutoLate && statusCode === "T" && lateMin >= grace) {
        var already = (s.bkPoints || []).some(function (p) { return p.studentId === stu.id && p.date === dateIso && /terlambat.*gerbang/i.test(p.desc || ""); });
        if (!already) {
          s.bkPoints = Array.isArray(s.bkPoints) ? s.bkPoints : [];
          s.bkPoints.unshift({
            id: store.uid("bk"),
            studentId: stu.id,
            studentName: stu.name,
            className: stu.className || "",
            type: "PELANGGARAN",
            code: "B1",
            points: Number(gCfg.tatibLatePoints) || 5,
            category: "Kategori B (Kedisiplinan)",
            desc: "Terlambat masuk gerbang pagi " + lateMin + " menit (" + timeStr + ")",
            date: dateIso
          });
          tatibLogged = true;
        }
      }
    }, "Presensi Gerbang (" + method + ")", stu.name + " -> " + statusCode + " (" + timeStr + ")");

    if (isOffline) enqueueOfflineCheckIn(rec);
    else if (global.UnifiedBridge && typeof global.UnifiedBridge.flushAfterUserSave === "function") {
      Promise.resolve(global.UnifiedBridge.flushAfterUserSave()).catch(function () { enqueueOfflineCheckIn(rec); });
    }

    playGateChime(statusCode === "H");
    speakGreeting(stu, statusCode, hh + ":" + mm, gCfg.ttsBilingual !== false);
    var idInfo = getStudentQrIdentity(stu);
    _cooldownMeta[stu.id] = { timeStr: timeStr, status: statusCode, lateMinutes: lateMin, method: method || "QR" };
    var toastMsg = "Nama: " + idInfo.name + " | NIS: " + idInfo.nis + " | NISN: " + idInfo.nisn + " | Kelas: " + idInfo.className + " (" + timeStr + " • " + (statusCode === "T" ? ("Telat " + lateMin + " mnt") : "Tepat Waktu") + ")";
    if (Ui() && typeof Ui().toast === "function") {
      Ui().toast("ABSENSI BERHASIL ✓ (" + method + ")", toastMsg, statusCode === "T" ? "TERLAMBAT" : "SUKSES");
    }
    return { ok: true, record: rec, student: stu, identity: idInfo, lateMinutes: lateMin, offline: isOffline, tatibLogged: tatibLogged };
  }

  function computeMorningRecap(dateIso, classFilter) {
    var store = S();
    if (!store) return { total: 0, onTime: 0, late: 0, absent: 0, absentList: [] };
    var st = store.getState();
    var targetDate = dateIso || store.todayIso();
    var cls = classFilter && classFilter !== "ALL" ? String(classFilter) : "";
    var students = (Array.isArray(st.students) ? st.students : []).filter(function (s) {
      return !cls || String(s.className || "") === cls;
    });
    var attMap = {};
    (st.attendance || []).forEach(function (a) {
      if (a && a.date === targetDate && a.studentId) attMap[a.studentId] = a;
    });
    var onTime = 0, late = 0, absentList = [];
    students.forEach(function (s) {
      var rec = attMap[s.id];
      if (!rec) absentList.push(s);
      else if (rec.status === "T") late++;
      else if (rec.status === "H") onTime++;
      else absentList.push(s);
    });
    return { total: students.length, onTime: onTime, late: late, absent: absentList.length, absentList: absentList };
  }

  function buildAbsentWaRecap(dateIso, classFilter) {
    var recap = computeMorningRecap(dateIso, classFilter);
    var clsLbl = classFilter && classFilter !== "ALL" ? (" (Kelas " + classFilter + ")") : "";
    if (!recap.absentList.length) return { count: 0, text: "Semua siswa" + clsLbl + " sudah tercatat hadir pada " + (dateIso || "") + "." };
    var byCls = {};
    recap.absentList.forEach(function (s) {
      var c = s.className || "Tanpa Kelas";
      if (!byCls[c]) byCls[c] = [];
      byCls[c].push(s);
    });
    var lines = ["*REKAP SISWA BELUM ABSEN PAGI*" + clsLbl, "Tanggal: " + (dateIso || ""), "Total belum tercatat: " + recap.absent + " siswa", ""];
    Object.keys(byCls).sort().forEach(function (cls) {
      lines.push("*Kelas " + cls + " (" + byCls[cls].length + "):*");
      byCls[cls].forEach(function (s, idx) {
        lines.push((idx + 1) + ". " + s.name + " (NIS: " + (s.nis || "-") + ")");
      });
      lines.push("");
    });
    lines.push("_Mohon tindak lanjut wali kelas / petugas piket._");
    return { count: recap.absent, text: lines.join("\n") };
  }

  function timeHmToSec(t) {
    var m = String(t || "").match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!m) return 99999;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] || 0);
  }

  function getDailyGateRows(dateIso, classFilter) {
    var store = S();
    if (!store) return [];
    var st = store.getState();
    var targetDate = dateIso || store.todayIso();
    var cls = classFilter && classFilter !== "ALL" ? String(classFilter) : "";
    var stuMap = {};
    (st.students || []).forEach(function (s) { if (s && s.id) stuMap[s.id] = s; });
    return (st.attendance || []).filter(function (a) {
      if (!a || a.date !== targetDate) return false;
      var s = stuMap[a.studentId];
      var cname = a.className || (s ? s.className : "");
      return !cls || cname === cls;
    }).map(function (a) {
      var s = stuMap[a.studentId] || {};
      return {
        checkInTime: a.checkInTime || "-",
        name: a.name || s.name || "-",
        nis: a.nis || s.nis || "-",
        nisn: a.nisn || s.nisn || "-",
        className: a.className || s.className || "-",
        status: a.status || "-",
        method: a.method || "MANUAL",
        note: a.note || "",
        _sec: timeHmToSec(a.checkInTime)
      };
    }).sort(function (a, b) { return a._sec - b._sec || a.name.localeCompare(b.name); });
  }

  function computeTopDisciplined(daysBack, limit) {
    var store = S();
    if (!store) return [];
    var st = store.getState();
    var days = Number(daysBack) || 30;
    var maxN = Number(limit) || 5;
    var cutoff = new Date(Date.now() - days * 86400000);
    var cutoffIso = cutoff.getFullYear() + "-" + String(cutoff.getMonth() + 1).padStart(2, "0") + "-" + String(cutoff.getDate()).padStart(2, "0");
    var stats = {};
    (st.attendance || []).forEach(function (a) {
      if (!a || !a.studentId || a.date < cutoffIso || a.status !== "H") return;
      if (!stats[a.studentId]) {
        stats[a.studentId] = { studentId: a.studentId, name: a.name || "-", className: a.className || "-", nis: a.nis || "-", onTimeDays: 0, secSum: 0, secCnt: 0 };
      }
      stats[a.studentId].onTimeDays++;
      var sec = timeHmToSec(a.checkInTime);
      if (sec < 90000) { stats[a.studentId].secSum += sec; stats[a.studentId].secCnt++; }
    });
    return Object.keys(stats).map(function (k) {
      var it = stats[k];
      var avgSec = it.secCnt ? Math.round(it.secSum / it.secCnt) : 99999;
      var avgHm = avgSec < 90000 ? (String(Math.floor(avgSec / 3600)).padStart(2, "0") + ":" + String(Math.floor((avgSec % 3600) / 60)).padStart(2, "0")) : "-";
      return { studentId: it.studentId, name: it.name, className: it.className, nis: it.nis, onTimeDays: it.onTimeDays, avgSec: avgSec, avgHm: avgHm };
    }).sort(function (a, b) {
      return (b.onTimeDays - a.onTimeDays) || (a.avgSec - b.avgSec);
    }).slice(0, maxN);
  }

  function findStaffByCode(raw) {
    var store = S();
    if (!store) return null;
    var st = store.getState();
    var s = String(raw || "").trim();
    if (!s) return null;
    var list = st.staff || [];
    var nipM = s.match(/(?:^|\|)NIP:([^|]+)/i);
    var nmM = s.match(/(?:^|\|)NAMA:([^|]+)/i);
    var cleanDigits = function (v) { return String(v || "").replace(/\D/g, ""); };
    var targetNip = nipM ? cleanDigits(nipM[1]) : "";
    var targetName = nmM ? nmM[1].trim().toLowerCase() : "";
    // Format baru sederhana: "Nama Lengkap | NIP" atau "Nama Lengkap | Jabatan"
    if (!targetName) {
      var parts = s.split(/\s*\|\s*|\r?\n+/).map(function (p) { return p.trim(); }).filter(Boolean);
      if (parts.length >= 2) {
        targetName = parts[0].toLowerCase();
        var d2 = cleanDigits(parts[1]);
        if (d2.length >= 6) targetNip = d2;
      }
    }
    if (targetNip && targetNip.length >= 6) {
      var hitNip = list.find(function (g) { return g && cleanDigits(g.nip) === targetNip; });
      if (hitNip) return hitNip;
    }
    if (targetName) {
      var hitNm = list.find(function (g) { return g && String(g.name || "").trim().toLowerCase() === targetName; });
      if (hitNm) return hitNm;
    }
    var rawDigits = cleanDigits(s);
    if (rawDigits.length >= 10) {
      var hitRaw = list.find(function (g) { return g && cleanDigits(g.nip) === rawDigits; });
      if (hitRaw) return hitRaw;
    }
    return null;
  }

  function recordStaffGateCheckIn(staff, method, opts) {
    opts = opts || {};
    var store = S();
    if (!store || !staff) return { ok: false, error: "Data GTK tidak ditemukan." };
    var cdKey = "staff:" + staff.id;
    var nowMs = Date.now();
    if (!opts.skipCooldown && _cooldownMap[cdKey] && (nowMs - _cooldownMap[cdKey]) < COOLDOWN_MS) {
      return { ok: false, cooldown: true, staff: staff };
    }
    _cooldownMap[cdKey] = nowMs;
    var dateIso = opts.dateIso || store.todayIso();
    var now = new Date();
    var timeStr = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0") + ":" + String(now.getSeconds()).padStart(2, "0");
    var phase = "DATANG";
    var savedRec = null;

    store.mutate(function (s) {
      if (!Array.isArray(s.staffAttendance)) s.staffAttendance = [];
      var existing = s.staffAttendance.find(function (a) { return a && a.staffId === staff.id && a.date === dateIso; });
      if (!existing) {
        savedRec = {
          id: store.uid("satt"),
          date: dateIso,
          staffId: staff.id,
          name: staff.name,
          nip: staff.nip || "",
          role: staff.role || "Guru",
          method: method || "QR",
          checkInTime: timeStr,
          checkOutTime: ""
        };
        s.staffAttendance.unshift(savedRec);
        phase = "DATANG";
      } else if (!existing.checkOutTime) {
        existing.checkOutTime = timeStr;
        savedRec = existing;
        phase = "PULANG";
      } else {
        existing.checkOutTime = timeStr;
        savedRec = existing;
        phase = "PULANG";
      }
    }, "Presensi QR GTK (" + phase + ")", staff.name + " • " + timeStr);

    playGateChime(true);
    try {
      if (global.speechSynthesis && typeof global.SpeechSynthesisUtterance === "function") {
        var u = new global.SpeechSynthesisUtterance((phase === "DATANG" ? "Selamat datang, " : "Terima kasih, selamat pulang, ") + String(staff.name || "Bapak atau Ibu Guru"));
        u.lang = "id-ID";
        global.speechSynthesis.cancel();
        global.speechSynthesis.speak(u);
      }
    } catch (e) {}
    if (Ui() && typeof Ui().toast === "function") {
      Ui().toast("PRESENSI GTK " + phase + " ✓", staff.name + " (" + (staff.nip || staff.role || "GTK") + ") • " + timeStr, phase === "DATANG" ? "GTK DATANG" : "GTK PULANG");
    }
    return { ok: true, isStaff: true, phase: phase, staff: staff, record: savedRec };
  }

  function findStudentByCode(raw) {
    var store = S();
    if (!store) return null;
    var st = store.getState();
    var parsed = typeof store.parseStudentQrPayload === "function"
      ? store.parseStudentQrPayload(raw)
      : { nis: "", nisn: "", name: "", className: "", raw: String(raw || "").trim() };
    var normCls = function (v) { return String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); };
    var nisLow = String(parsed.nis || "").toLowerCase();
    var nisnLow = String(parsed.nisn || "").toLowerCase();
    var nmLow = String(parsed.name || "").trim().toLowerCase();
    var clsNorm = normCls(parsed.className || "");
    var rawLow = String(parsed.raw || "").trim().toLowerCase();
    if (!nisLow && !nisnLow && !nmLow && !rawLow) return null;
    var list = st.students || [];
    // 1. Prioritas NIS / NISN tepat (mendukung kartu QR lama & ketik manual)
    var hit = list.find(function (x) {
      if (!x) return false;
      var xn = String(x.nis || "").toLowerCase();
      var xsn = String(x.nisn || "").toLowerCase();
      if (nisLow && xn === nisLow) return true;
      if (nisnLow && xsn === nisnLow) return true;
      if (rawLow && (xn === rawLow || xsn === rawLow)) return true;
      return false;
    });
    if (hit) return hit;
    // 2. Cocokkan format QR baru sederhana: "Nama Lengkap | Kelas"
    if (nmLow) {
      hit = list.find(function (x) {
        if (!x) return false;
        var xnm = String(x.name || "").trim().toLowerCase();
        var xcls = normCls(x.className || "");
        return xnm === nmLow && (!clsNorm || xcls === clsNorm);
      });
      if (hit) return hit;
      hit = list.find(function (x) {
        if (!x) return false;
        var xnm = String(x.name || "").trim().toLowerCase();
        var xcls = normCls(x.className || "");
        return xnm.indexOf(nmLow) >= 0 && (!clsNorm || xcls === clsNorm);
      });
      if (hit) return hit;
    }
    return list.find(function (x) {
      if (!x) return false;
      var xnm = String(x.name || "").toLowerCase();
      return rawLow && rawLow.length >= 3 && xnm.indexOf(rawLow) >= 0;
    }) || null;
  }

  // --- Per-Device Kiosk Opt-In, Schedule, Holidays, Wake Lock & Neural Fallback ---
  function isDeviceAutoOn() {
    try { return localStorage.getItem(DEVICE_AUTO_KEY) === "1"; } catch (e) { return false; }
  }

  function setDeviceAutoOn(flag) {
    try { localStorage.setItem(DEVICE_AUTO_KEY, flag ? "1" : "0"); } catch (e) {}
    return isDeviceAutoOn();
  }

  function parseHmToMin(hm, fallbackMin) {
    var m = String(hm || "").trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return Number(fallbackMin) || 0;
    var h = Math.max(0, Math.min(23, Number(m[1])));
    var mm = Math.max(0, Math.min(59, Number(m[2])));
    return h * 60 + mm;
  }

  function formatMinDiff(mins) {
    var m = Math.max(0, Math.round(mins));
    var h = Math.floor(m / 60);
    var r = m % 60;
    if (h > 0 && r > 0) return h + " jam " + r + " mnt";
    if (h > 0) return h + " jam";
    return r + " mnt";
  }

  function isHolidayDate(st, dateIso) {
    if (!st || !dateIso) return false;
    var rx = /\b(libur|hari raya|cuti bersama|idul\s*fitri|idul\s*adha|natal|nyepi|waisak|imlek|tahun baru|isra\s*mi'?raj|maulid|wafat yesus|kenaikan yesus)\b/i;
    var list = Array.isArray(st.agendas) ? st.agendas : [];
    return list.some(function (it) {
      if (!it || typeof it !== "object") return false;
      var d = String(it.date || it.dateIso || it.startDate || "").slice(0, 10);
      if (d !== dateIso) return false;
      var typ = String(it.type || it.category || "").toLowerCase();
      if (typ === "libur" || typ === "holiday") return true;
      return rx.test(String(it.title || ""));
    });
  }

  function getScheduleStatus(nowDate) {
    var store = S();
    var st = (store && typeof store.getState === "function") ? store.getState() : {};
    var gCfg = st.gateConfig || {};
    var now = nowDate instanceof Date ? nowDate : new Date();
    var dateIso = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    var startHm = /^\d{1,2}:\d{2}$/.test(String(gCfg.autoStartHm || "")) ? String(gCfg.autoStartHm) : "06:15";
    var endHm = /^\d{1,2}:\d{2}$/.test(String(gCfg.autoEndHm || "")) ? String(gCfg.autoEndHm) : "07:30";
    var days = Array.isArray(gCfg.autoDays) && gCfg.autoDays.length ? gCfg.autoDays.map(Number) : [1, 2, 3, 4, 5, 6];
    var dow = now.getDay(); // 0=Min .. 6=Sab
    var dayAllowed = days.indexOf(dow) >= 0;
    var skipHol = gCfg.skipHolidays !== false;
    var isHol = skipHol && isHolidayDate(st, dateIso);
    var enabled = Boolean(gCfg.autoScheduleEnabled);
    var deviceOn = isDeviceAutoOn();
    var startMin = parseHmToMin(startHm, 375);
    var endMin = parseHmToMin(endHm, 450);
    if (endMin <= startMin) endMin = startMin + 60;
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var inRange = nowMin >= startMin && nowMin < endMin;
    var active = enabled && deviceOn && dayAllowed && !isHol && inRange;
    var minsToStart = nowMin < startMin ? (startMin - nowMin) : 0;
    var minsToEnd = inRange ? (endMin - nowMin) : 0;
    var windowKey = dateIso + "|" + startHm + "-" + endHm;

    var label = "";
    if (!enabled) label = "Jadwal Auto-ON non-aktif (manual).";
    else if (!deviceOn) label = "Jadwal aktif (" + startHm + "–" + endHm + "), perangkat ini belum di-set sebagai Kiosk Auto-ON.";
    else if (isHol) label = "Hari ini libur kalender — kamera Auto-ON dilewati.";
    else if (!dayAllowed) label = "Hari ini di luar jadwal aktif (" + (days.indexOf(6) >= 0 ? "Sen–Sab" : "Sen–Jum") + ").";
    else if (active) label = "Auto-ON AKTIF • Sisa waktu absensi: " + formatMinDiff(minsToEnd) + " (tutup " + endHm + ")";
    else if (nowMin < startMin) label = "Kamera otomatis aktif dalam " + formatMinDiff(minsToStart) + " (" + startHm + "–" + endHm + ").";
    else label = "Jam absensi hari ini (" + startHm + "–" + endHm + ") sudah selesai.";

    return {
      enabled: enabled,
      deviceOn: deviceOn,
      active: active,
      dayAllowed: dayAllowed,
      isHoliday: isHol,
      inRange: inRange,
      startHm: startHm,
      endHm: endHm,
      days: days,
      dateIso: dateIso,
      windowKey: windowKey,
      minsToStart: minsToStart,
      minsToEnd: minsToEnd,
      label: label
    };
  }

  function requestWakeLock(onStatus) {
    try {
      if (typeof navigator === "undefined" || !navigator.wakeLock || typeof navigator.wakeLock.request !== "function") {
        if (typeof onStatus === "function") onStatus(false);
        return Promise.resolve(false);
      }
      if (_wakeLock) { if (typeof onStatus === "function") onStatus(true); return Promise.resolve(true); }
      return navigator.wakeLock.request("screen").then(function (wl) {
        _wakeLock = wl;
        if (wl && typeof wl.addEventListener === "function") {
          wl.addEventListener("release", function () {
            _wakeLock = null;
            if (typeof onStatus === "function") onStatus(false);
          });
        }
        if (typeof onStatus === "function") onStatus(true);
        return true;
      }).catch(function () {
        if (typeof onStatus === "function") onStatus(false);
        return false;
      });
    } catch (e) {
      if (typeof onStatus === "function") onStatus(false);
      return Promise.resolve(false);
    }
  }

  function releaseWakeLock() {
    try {
      if (_wakeLock && typeof _wakeLock.release === "function") {
        _wakeLock.release().catch(function () {});
      }
    } catch (e) {}
    _wakeLock = null;
  }

  function tryLoadNeuralEngine() {
    var store = S();
    var gCfg = (store && typeof store.getState === "function" && store.getState().gateConfig) || {};
    if (gCfg.faceEngineMode !== "hybrid-neural") {
      _neuralState = { status: "idle", tried: false };
      return Promise.resolve(_neuralState);
    }
    if (global.faceapi && global.faceapi.nets) {
      _neuralState = { status: "ready", tried: true };
      return Promise.resolve(_neuralState);
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      _neuralState = { status: "fallback", tried: true };
      return Promise.resolve(_neuralState);
    }
    if (_neuralState.status === "loading") return Promise.resolve(_neuralState);
    if (_neuralState.tried && _neuralState.status === "fallback") return Promise.resolve(_neuralState);
    if (typeof document === "undefined" || !document.head) return Promise.resolve(_neuralState);

    _neuralState = { status: "loading", tried: true };
    return new Promise(function (resolve) {
      var settled = false;
      var done = function (status) {
        if (settled) return;
        settled = true;
        _neuralState = { status: status, tried: true };
        resolve(_neuralState);
      };
      var timer = setTimeout(function () { done("fallback"); }, 6000);
      var sc = document.createElement("script");
      sc.src = NEURAL_CDN_URL;
      sc.async = true;
      sc.crossOrigin = "anonymous";
      sc.onload = function () { clearTimeout(timer); done(global.faceapi ? "ready" : "fallback"); };
      sc.onerror = function () { clearTimeout(timer); done("fallback"); };
      document.head.appendChild(sc);
    });
  }

  function getEngineStatusLabel() {
    var store = S();
    var gCfg = (store && typeof store.getState === "function" && store.getState().gateConfig) || {};
    if (gCfg.faceEngineMode !== "hybrid-neural") return "Local 96-D (100% Offline)";
    if (_neuralState.status === "ready") return "Neural 128-D + Fallback 96-D";
    if (_neuralState.status === "loading") return "Memuat Neural... (96-D aktif)";
    return "Fallback Local 96-D (Offline/CDN)";
  }

  // --- Fullscreen Morning Gate Camera Modal ---
  function clearCamRetry() {
    if (_camRetryTimer) { clearTimeout(_camRetryTimer); _camRetryTimer = null; }
  }

  function stopActiveCam() {
    clearCamRetry();
    if (_scanRaf) { cancelAnimationFrame(_scanRaf); _scanRaf = null; }
    if (_activeStream && _activeStream.getTracks) {
      _activeStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
    }
    _activeStream = null;
    _torchOn = false;
    _scanBusy = false;
    _stableCandidateId = "";
    _stableCount = 0;
  }

  function closeGateModal(reason) {
    stopActiveCam();
    releaseWakeLock();
    if (_activeModal && _activeModal.parentNode) _activeModal.parentNode.removeChild(_activeModal);
    _activeModal = null;
    _autoOpened = false;
    if (reason === "auto-end" && Ui() && typeof Ui().toast === "function") {
      Ui().toast("Jam Absensi Selesai", "Kamera gerbang dimatikan otomatis sesuai jadwal.", "INFO");
    }
  }

  function openGateModal(opts) {
    opts = opts || {};
    var store = S();
    if (!store || typeof document === "undefined" || !document.body) return;
    ensureGateFxStyles();
    closeGateModal();
    _autoOpened = Boolean(opts.autoOpened);
    _mode = (opts.mode === "qr" || opts.mode === "face" || opts.mode === "hybrid") ? opts.mode : "hybrid";
    _pauseUntilMs = 0;
    _camRetryCount = 0;
    var dateIso = opts.dateIso || store.todayIso();
    var gCfg = (store.getState().gateConfig) || {};
    _fillLightOn = Boolean(gCfg.fillLightDefault);
    if (gCfg.faceEngineMode === "hybrid-neural") tryLoadNeuralEngine();
    var _lockPin = "";
    var _isFullscreen = false;
    var _watchClass = String(opts.classFilter || "ALL");
    var allClasses = Array.from(new Set((store.getState().students || []).map(function (x) { return x.className; }).filter(Boolean))).sort();

    var ov = document.createElement("div");
    ov.id = "simGateScannerModal";
    ov.className = "imp-preview-backdrop";
    ov.style.cssText = "z-index:11500;padding:12px;";
    ov.innerHTML =
      '<div id="gateCardBox" class="imp-preview-modal" style="max-width:740px;width:100%;max-height:95vh;overflow-y:auto;padding:16px;transition:box-shadow 0.25s ease,border-color 0.25s ease;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<div><h3 style="margin:0;font-size:1.05rem;">Absensi Gerbang Pagi — Wajah &amp; QR Kartu Pelajar</h3>' +
          '<div id="gateNetStatus" style="font-size:0.75rem;color:var(--text-muted);margin-top:2px;"></div>' +
          '<div id="gateSchedPill" style="font-size:0.72rem;color:var(--accent);font-weight:700;margin-top:2px;"></div></div>' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">' +
            '<span id="gateWakePill" style="display:none;font-size:0.68rem;font-weight:700;padding:3px 8px;border-radius:999px;background:rgba(16,185,129,0.14);color:#10b981;border:1px solid rgba(16,185,129,0.35);">Layar Tetap Menyala</span>' +
            '<button type="button" class="btn-outline btn-sm" id="btnGatePinLock">Kunci PIN</button>' +
            '<button type="button" class="btn-outline btn-sm" id="btnGateClose">&times; Tutup</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
          '<span style="font-size:0.74rem;font-weight:700;color:var(--text-muted);">Pantauan Rekap Pagi:</span>' +
          '<select id="selGateClassFilter" class="select" style="width:auto;min-width:150px;font-size:0.75rem;padding:4px 8px;">' +
            '<option value="ALL">Semua Kelas</option>' +
            allClasses.map(function (c) { return '<option value="' + esc(c) + '"' + (_watchClass === c ? ' selected' : '') + '>Kelas ' + esc(c) + '</option>'; }).join("") +
          '</select>' +
        '</div>' +
        '<div id="gateRecapStrip" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:10px;">' +
          '<div style="padding:8px 10px;border-radius:10px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.35);text-align:center;"><div style="font-size:0.68rem;font-weight:700;color:var(--text-muted);">TEPAT WAKTU</div><div id="gateCntOnTime" style="font-size:1.25rem;font-weight:800;color:#10b981;">0</div></div>' +
          '<div style="padding:8px 10px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);text-align:center;"><div style="font-size:0.68rem;font-weight:700;color:var(--text-muted);">TERLAMBAT</div><div id="gateCntLate" style="font-size:1.25rem;font-weight:800;color:#f59e0b;">0</div></div>' +
          '<div style="padding:8px 10px;border-radius:10px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);text-align:center;"><div style="font-size:0.68rem;font-weight:700;color:var(--text-muted);">BELUM ABSEN</div><div id="gateCntAbsent" style="font-size:1.25rem;font-weight:800;color:#ef4444;">0</div></div>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<button type="button" class="btn-sm ' + (_mode === "hybrid" ? "btn-primary" : "btn-outline") + '" id="btnGateModeHybrid">Wajah + QR Paralel</button>' +
          '<button type="button" class="btn-sm ' + (_mode === "face" ? "btn-primary" : "btn-outline") + '" id="btnGateModeFace">Deteksi Wajah</button>' +
          '<button type="button" class="btn-sm ' + (_mode === "qr" ? "btn-primary" : "btn-outline") + '" id="btnGateModeQr">Scan QR Kartu</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnGateFlipCam">Balik Kamera</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnGateFillLight">Lampu Layar: ' + (_fillLightOn ? "ON" : "OFF") + '</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnGateTorch" style="display:none;">Senter: OFF</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnGateFullscreen">Layar Penuh</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnGateWaAbsent">Salin WA Belum Hadir</button>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">' +
          '<select id="selGateCamera" class="select" style="flex:1;min-width:190px;font-size:0.78rem;padding:5px 8px;"><option value="">Kamera Otomatis (Semua Perangkat)</option></select>' +
          '<label class="btn-outline btn-sm" style="cursor:pointer;font-size:0.75rem;">Ambil Foto / Upload<input id="inpGateFileFallback" type="file" accept="image/*" capture="environment" style="display:none;" /></label>' +
        '</div>' +
        '<div id="gateVideoStage" style="position:relative;border-radius:14px;overflow:hidden;background:#0b1220;aspect-ratio:4/3;max-height:360px;margin:0 auto;display:flex;align-items:center;justify-content:center;">' +
          '<video id="gateVideoEl" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;"></video>' +
          '<div id="gateGuideOverlay" style="position:absolute;inset:0;pointer-events:none;display:flex;align-items:center;justify-content:center;">' +
            '<div id="gateGuideFrame" style="width:52%;height:72%;border:3px dashed rgba(45,212,191,0.92);border-radius:50%;box-shadow:0 0 0 9999px rgba(2,6,23,0.38);transition:border-color 0.2s ease,border-style 0.2s ease,box-shadow 0.2s ease;"></div>' +
          '</div>' +
          '<div id="gateFaceBox" class="sim-gate-face-box"></div>' +
          '<div id="gateFaceTag" class="sim-gate-face-tag"></div>' +
          '<div id="gateSuccessOverlay" style="display:none;position:absolute;inset:0;background:rgba(6,78,59,0.88);backdrop-filter:blur(4px);color:#fff;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:16px;z-index:4;"></div>' +
          '<div id="gateLivePill" style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.84);color:#f8fafc;padding:5px 14px;border-radius:999px;font-size:0.76rem;font-weight:700;max-width:92%;text-align:center;">Menyiapkan kamera...</div>' +
        '</div>' +
        '<div id="gateResultCard" style="margin-top:10px;"></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">' +
          '<input id="inpGateManualCode" class="input" style="flex:1;min-width:190px;font-size:0.82rem;" placeholder="Scanner USB / ketik NIS, NISN, atau Nama..." />' +
          '<button type="button" class="btn-primary btn-sm" id="btnGateManualSubmit">Catat Manual/USB</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);
    _activeModal = ov;

    var videoEl = ov.querySelector("#gateVideoEl");
    var videoStage = ov.querySelector("#gateVideoStage");
    var guideFrame = ov.querySelector("#gateGuideFrame");
    var faceBoxEl = ov.querySelector("#gateFaceBox");
    var faceTagEl = ov.querySelector("#gateFaceTag");
    var livePill = ov.querySelector("#gateLivePill");
    var resultCard = ov.querySelector("#gateResultCard");
    var netStatus = ov.querySelector("#gateNetStatus");
    var schedPill = ov.querySelector("#gateSchedPill");
    var wakePill = ov.querySelector("#gateWakePill");
    var camSel = ov.querySelector("#selGateCamera");
    var cardBox = ov.querySelector("#gateCardBox");
    var cvs = document.createElement("canvas");
    var ctx = cvs.getContext("2d", { willReadFrequently: true });
    var _unmatchedSince = 0;

    function applyVideoMirror() {
      if (!videoEl) return;
      videoEl.style.transform = (_currentFacing === "user" && _mode !== "qr") ? "scaleX(-1)" : "none";
    }

    function hideFaceOverlay() {
      if (faceBoxEl) { faceBoxEl.style.display = "none"; faceBoxEl.className = "sim-gate-face-box"; }
      if (faceTagEl) { faceTagEl.style.display = "none"; faceTagEl.className = "sim-gate-face-tag"; }
    }

    function mapFaceBoxToStage(probe) {
      if (!probe || !probe.box || !probe.srcWidth || !probe.srcHeight || !videoStage) return null;
      var sw = videoStage.clientWidth || 0;
      var sh = videoStage.clientHeight || 0;
      if (!sw || !sh) return null;
      var scale = Math.max(sw / probe.srcWidth, sh / probe.srcHeight);
      var dispW = probe.srcWidth * scale;
      var dispH = probe.srcHeight * scale;
      var offX = (sw - dispW) / 2;
      var offY = (sh - dispH) / 2;
      var x = probe.box.x * scale + offX;
      var y = probe.box.y * scale + offY;
      var w = probe.box.width * scale;
      var h = probe.box.height * scale;
      if (_currentFacing === "user" && _mode !== "qr") {
        x = sw - (x + w);
      }
      return {
        left: Math.max(4, Math.min(sw - 36, Math.round(x))),
        top: Math.max(4, Math.min(sh - 36, Math.round(y))),
        width: Math.max(32, Math.min(sw - 8, Math.round(w))),
        height: Math.max(32, Math.min(sh - 8, Math.round(h))),
        stageW: sw,
        stageH: sh
      };
    }

    function updateFaceOverlay(kind, stu, probe, extra) {
      extra = extra || {};
      if (!faceTagEl || !faceBoxEl) return;
      if (kind === "idle") { hideFaceOverlay(); return; }

      var rect = probe && probe.detectedNative ? mapFaceBoxToStage(probe) : null;
      if (rect) {
        faceBoxEl.style.left = rect.left + "px";
        faceBoxEl.style.top = rect.top + "px";
        faceBoxEl.style.width = rect.width + "px";
        faceBoxEl.style.height = rect.height + "px";
        faceBoxEl.style.display = "block";
        faceBoxEl.className = "sim-gate-face-box" + (kind === "success" ? " is-success" : (kind === "cooldown" ? " is-cooldown" : (kind === "warn" ? " is-warn" : "")));
      } else {
        faceBoxEl.style.display = "none";
      }

      if (kind === "warn") {
        faceTagEl.className = "sim-gate-face-tag is-inside is-warn";
        faceTagEl.style.top = "10px";
        faceTagEl.style.bottom = "auto";
        faceTagEl.style.left = "50%";
        faceTagEl.style.transform = "translateX(-50%)";
        faceTagEl.innerHTML = '<div><div class="sim-gate-tag-badge">Wajah Belum Dikenali</div><div class="sim-gate-tag-meta">Arahkan QR Kartu Pelajar untuk absen cepat.</div></div>';
        faceTagEl.style.display = "flex";
        return;
      }

      if (!stu) { hideFaceOverlay(); return; }
      var idInfo = getStudentQrIdentity(stu);
      var badgeTxt = extra.badge || (kind === "success" ? "ABSENSI FACE BERHASIL ✓" : (kind === "cooldown" ? "SUDAH TERCATAT ✓" : "MENGENALI"));
      var footLine = extra.foot || ("Kelas " + idInfo.className + (extra.scorePct ? (" • " + extra.scorePct + "%") : ""));
      var thumbHtml = idInfo.thumb ? ('<img src="' + esc(idInfo.thumb) + '" alt="" />') : '';
      faceTagEl.innerHTML = thumbHtml +
        '<div style="min-width:0;flex:1;">' +
          '<div class="sim-gate-tag-badge">' + esc(badgeTxt) + '</div>' +
          '<div class="sim-gate-tag-name">' + esc(idInfo.name) + '</div>' +
          '<div class="sim-gate-tag-meta" style="font-weight:800;font-size:clamp(0.68rem,2.4vw,0.79rem);color:#a7f3d0;">Kelas: ' + esc(idInfo.className) + '</div>' +
          '<div class="sim-gate-tag-meta">' + esc(footLine) + '</div>' +
        '</div>';
      var cls = "sim-gate-face-tag" + (kind === "success" ? " is-success" : (kind === "cooldown" ? " is-cooldown" : ""));
      if (rect && rect.top > 92) {
        faceTagEl.className = cls;
        faceTagEl.style.top = Math.max(6, rect.top - 82) + "px";
        faceTagEl.style.bottom = "auto";
        faceTagEl.style.left = Math.round(rect.left + rect.width / 2) + "px";
        faceTagEl.style.transform = "translateX(-50%)";
      } else {
        faceTagEl.className = cls + " is-inside";
        faceTagEl.style.top = "10px";
        faceTagEl.style.bottom = "auto";
        faceTagEl.style.left = "50%";
        faceTagEl.style.transform = "translateX(-50%)";
      }
      faceTagEl.style.display = "flex";
    }

    function setGuideState(kind) {
      if (!guideFrame) return;
      if (kind === "success") {
        guideFrame.style.borderStyle = "solid";
        guideFrame.style.borderColor = "#10b981";
        guideFrame.style.boxShadow = "0 0 0 9999px rgba(2,6,23,0.34), 0 0 28px rgba(16,185,129,0.85)";
      } else if (kind === "locking") {
        guideFrame.style.borderStyle = "solid";
        guideFrame.style.borderColor = "#f59e0b";
        guideFrame.style.boxShadow = "0 0 0 9999px rgba(2,6,23,0.34), 0 0 24px rgba(245,158,11,0.75)";
      } else if (kind === "warn") {
        guideFrame.style.borderStyle = "dashed";
        guideFrame.style.borderColor = "#fb923c";
        guideFrame.style.boxShadow = "0 0 0 9999px rgba(2,6,23,0.42)";
      } else {
        guideFrame.style.borderStyle = "dashed";
        guideFrame.style.borderColor = _mode === "qr" ? "rgba(56,189,248,0.92)" : (_mode === "hybrid" ? "rgba(52,211,153,0.92)" : "rgba(45,212,191,0.92)");
        guideFrame.style.boxShadow = "0 0 0 9999px rgba(2,6,23,0.38)";
      }
    }

    function updateNetBadge() {
      var qLen = getOfflineQueue().length;
      var online = typeof navigator === "undefined" || navigator.onLine !== false;
      var faceCnt = (store.getState().students || []).filter(function (x) {
        return x && (Array.isArray(x.faceDescriptors) && x.faceDescriptors.length || Array.isArray(x.faceDescriptor) && x.faceDescriptor.length);
      }).length;
      netStatus.innerHTML = (online ? '<span style="color:var(--ok,#10b981);font-weight:700;">&#9679; Online (Auto-Sync)</span>' : '<span style="color:#f59e0b;font-weight:700;">&#9679; Offline (Antrean Lokal Aktif)</span>') +
        ' &bull; Engine: <strong>' + esc(getEngineStatusLabel()) + '</strong>' +
        ' &bull; Wajah siap: <strong>' + faceCnt + '</strong> siswa' +
        (qLen ? (' &bull; Antrean: <strong>' + qLen + '</strong>') : '');
      if (schedPill) {
        var ss = getScheduleStatus();
        schedPill.textContent = (_autoOpened ? "Dibuka otomatis oleh jadwal • " : "") + ss.label;
      }
      var rc = computeMorningRecap(dateIso, _watchClass);
      var cOn = ov.querySelector("#gateCntOnTime"); if (cOn) cOn.textContent = String(rc.onTime);
      var cLt = ov.querySelector("#gateCntLate"); if (cLt) cLt.textContent = String(rc.late);
      var cAb = ov.querySelector("#gateCntAbsent"); if (cAb) cAb.textContent = String(rc.absent);
    }

    function applyFillLight() {
      if (!cardBox) return;
      if (_fillLightOn) {
        cardBox.style.boxShadow = "0 0 0 10px rgba(255,255,255,0.92), 0 0 60px rgba(255,255,255,0.65)";
        cardBox.style.borderColor = "#ffffff";
      } else {
        cardBox.style.boxShadow = "";
        cardBox.style.borderColor = "";
      }
      var btn = ov.querySelector("#btnGateFillLight");
      if (btn) btn.textContent = "Lampu Layar: " + (_fillLightOn ? "ON" : "OFF");
    }

    function syncModeUi() {
      var bh = ov.querySelector("#btnGateModeHybrid");
      var bf = ov.querySelector("#btnGateModeFace");
      var bq = ov.querySelector("#btnGateModeQr");
      if (bh) bh.className = "btn-sm " + (_mode === "hybrid" ? "btn-primary" : "btn-outline");
      if (bf) bf.className = "btn-sm " + (_mode === "face" ? "btn-primary" : "btn-outline");
      if (bq) bq.className = "btn-sm " + (_mode === "qr" ? "btn-primary" : "btn-outline");
      if (guideFrame) {
        if (_mode === "qr") {
          guideFrame.style.borderRadius = "14px";
          guideFrame.style.width = "58%";
          guideFrame.style.height = "62%";
        } else if (_mode === "hybrid") {
          guideFrame.style.borderRadius = "28%";
          guideFrame.style.width = "56%";
          guideFrame.style.height = "72%";
        } else {
          guideFrame.style.borderRadius = "50%";
          guideFrame.style.width = "48%";
          guideFrame.style.height = "72%";
        }
      }
      setGuideState("idle");
      hideFaceOverlay();
      applyVideoMirror();
      _unmatchedSince = 0;
      _stableCandidateId = "";
      _stableCount = 0;
      _qrLastHintAt = Date.now();
      if (livePill) {
        livePill.textContent = _mode === "qr"
          ? "Arahkan QR Kartu Pelajar ke dalam kotak..."
          : (_mode === "hybrid" ? "Wajah & QR aktif paralel — hadapkan wajah atau kartu..." : "Posisikan wajah di dalam bingkai oval...");
      }
    }

    var _succOverlayTimer = null;
    function flashSuccessOverlay(stu, rec) {
      var sov = ov.querySelector("#gateSuccessOverlay");
      if (!sov) return;
      _pauseUntilMs = Date.now() + QUEUE_PAUSE_MS;
      setGuideState("success");
      var idInfo = getStudentQrIdentity(stu);
      var isLate = rec.status === "T";
      sov.style.background = isLate ? "rgba(146,64,14,0.9)" : "rgba(6,78,59,0.9)";
      sov.innerHTML =
        '<div style="font-size:0.78rem;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;background:rgba(255,255,255,0.2);padding:3px 12px;border-radius:999px;margin-bottom:8px;animation:simGatePulse .65s ease-out 1;">ABSENSI ' + esc(rec.method) + ' BERHASIL &#10003;</div>' +
        (idInfo.thumb ? ('<img src="' + esc(idInfo.thumb) + '" alt="" style="width:68px;height:68px;border-radius:50%;object-fit:cover;border:3px solid #fff;margin-bottom:8px;animation:simGatePulse .65s ease-out 1;" />') : '') +
        '<div style="font-size:1.3rem;font-weight:800;line-height:1.2;">' + esc(idInfo.name) + '</div>' +
        '<div style="margin-top:4px;font-size:1.02rem;font-weight:800;color:#d1fae5;letter-spacing:0.02em;">Kelas ' + esc(idInfo.className) + '</div>' +
        '<div style="margin-top:4px;font-size:0.8rem;line-height:1.45;opacity:0.9;">' +
          '<strong>Jam:</strong> ' + esc(rec.checkInTime || "-") + ' &nbsp;|&nbsp; <strong>NIS:</strong> ' + esc(idInfo.nis) +
        '</div>' +
        '<div style="margin-top:8px;font-size:0.8rem;font-weight:700;padding:4px 12px;border-radius:999px;background:rgba(0,0,0,0.25);">' +
          (isLate ? ('HADIR TERLAMBAT (' + rec.lateMinutes + ' mnt)') : 'HADIR TEPAT WAKTU') +
        '</div>' +
        '<div style="margin-top:10px;width:64%;height:4px;border-radius:999px;background:rgba(255,255,255,0.24);overflow:hidden;"><div id="gateNextBar" style="height:100%;width:100%;background:#fff;transition:width ' + QUEUE_PAUSE_MS + 'ms linear;"></div></div>' +
        '<div style="font-size:0.68rem;opacity:0.85;margin-top:4px;">Siap siswa berikutnya...</div>';
      sov.style.display = "flex";
      setTimeout(function () {
        var bar = sov.querySelector("#gateNextBar");
        if (bar) bar.style.width = "0%";
      }, 30);
      if (_succOverlayTimer) clearTimeout(_succOverlayTimer);
      _succOverlayTimer = setTimeout(function () {
        sov.style.display = "none";
        hideFaceOverlay();
        setGuideState("idle");
      }, Math.max(QUEUE_PAUSE_MS + 400, 2400));
    }

    function renderResult(res) {
      if (!resultCard) return;
      if (!res || !res.ok) {
        if (res && res.cooldown && res.student) {
          livePill.textContent = res.student.name + " sudah tercatat baru saja.";
        }
        return;
      }
      var s = res.student;
      var r = res.record;
      flashSuccessOverlay(s, r);
      var waNum = typeof store.normalizeWaNumber === "function" ? store.normalizeWaNumber(s.parentPhone || "") : "";
      var waDigits = waNum.replace(/\D/g, "");
      var waMsg = encodeURIComponent("Assalamu'alaikum, Bapak/Ibu. Ananda " + s.name + " (NIS: " + (s.nis || "-") + ", NISN: " + (s.nisn || "-") + ", Kelas: " + (s.className || "-") + ") telah tiba di sekolah pukul " + r.checkInTime + " (" + (r.status === "T" ? ("Terlambat " + r.lateMinutes + " mnt") : "Tepat Waktu") + ") melalui " + r.method + ".");
      var waLink = waDigits.length >= 10 ? ('https://wa.me/' + waDigits + '?text=' + waMsg) : "";
      resultCard.innerHTML =
        '<div class="sub-card" style="border-color:' + (r.status === "T" ? "#f59e0b" : "#10b981") + ';background:color-mix(in srgb,' + (r.status === "T" ? "#f59e0b" : "#10b981") + ' 10%,var(--surface));display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            (s.faceThumb ? ('<img src="' + esc(s.faceThumb) + '" alt="" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #10b981;" />') : '') +
            '<div>' +
              '<div style="font-weight:800;font-size:0.9rem;color:' + (r.status === "T" ? "#d97706" : "#059669") + ';">ABSENSI ' + esc(r.method) + ' BERHASIL &#10003; <span class="badge ' + (r.status === "T" ? "badge-warn" : "badge-ok") + '">' + (r.status === "T" ? ("TERLAMBAT " + r.lateMinutes + " mnt") : "TEPAT WAKTU") + '</span></div>' +
              '<div style="font-size:0.86rem;font-weight:700;margin-top:2px;">Nama: ' + esc(s.name || "-") + '</div>' +
              '<div style="font-size:0.76rem;color:var(--text-muted);"><strong>NIS:</strong> ' + esc(s.nis || "-") + ' &bull; <strong>NISN:</strong> ' + esc(s.nisn || "-") + ' &bull; <strong>Kelas:</strong> ' + esc(s.className || "-") + ' &bull; ' + esc(r.checkInTime) + (r.confidence ? (' (' + r.confidence + '%)') : '') + (res.offline ? ' • Offline' : '') + (res.tatibLogged ? ' • +TATIB' : '') + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="btn-outline btn-sm" id="btnQuickEnrollFace">Simpan Wajah Siswa Ini</button>' +
            (waLink ? ('<a href="' + esc(waLink) + '" target="_blank" rel="noopener noreferrer" class="btn-primary btn-sm">WA Ortu Tiba &#8599;</a>') : '') +
          '</div>' +
        '</div>';
      var qBtn = resultCard.querySelector("#btnQuickEnrollFace");
      if (qBtn) qBtn.addEventListener("click", function () {
        if (!videoEl || videoEl.readyState < 2 || !videoEl.videoWidth) {
          if (Ui()) Ui().toast("Kamera Belum Siap", "Pastikan kamera menyala lalu posisikan wajah siswa di bingkai.", "INFO");
          return;
        }
        cvs.width = Math.min(640, videoEl.videoWidth);
        cvs.height = Math.round((videoEl.videoHeight / videoEl.videoWidth) * cvs.width);
        ctx.drawImage(videoEl, 0, 0, cvs.width, cvs.height);
        extractFaceFromCanvas(cvs).then(function (probe) {
          if (!probe) {
            if (Ui()) Ui().toast("Cahaya Kurang", "Aktifkan Lampu Layar atau arahkan siswa ke cahaya.", "PERINGATAN");
            return;
          }
          store.mutate(function (stMut) {
            stMut.students = (stMut.students || []).map(function (item) {
              if (item.id !== s.id) return item;
              var arr = Array.isArray(item.faceDescriptors) ? item.faceDescriptors.slice(-1) : [];
              arr.push(probe.descriptor);
              return Object.assign({}, item, {
                faceEnrolled: true,
                faceEnrolledAt: store.todayIso(),
                faceDescriptor: probe.descriptor,
                faceDescriptors: arr.slice(0, 2),
                faceThumb: probe.thumb || item.faceThumb || "",
                faceEngine: probe.engine || "local96d"
              });
            });
          }, "Rekam Wajah Cepat Gerbang", s.name);
          updateNetBadge();
          if (Ui()) Ui().toast("Wajah Disimpan ✓", "Wajah " + s.name + " berhasil diperbarui untuk absensi pagi berikutnya.", "SUKSES");
        });
      });
      updateNetBadge();
      if (typeof opts.onDone === "function") opts.onDone(res);
    }

    function listCameras() {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== "function") return;
      navigator.mediaDevices.enumerateDevices().then(function (devs) {
        var vids = (devs || []).filter(function (d) { return d.kind === "videoinput"; });
        if (!vids.length || !camSel) return;
        camSel.innerHTML = vids.map(function (v, idx) {
          var sel = _currentDeviceId && v.deviceId === _currentDeviceId ? " selected" : "";
          return '<option value="' + esc(v.deviceId) + '"' + sel + '>' + esc(v.label || ("Kamera " + (idx + 1))) + '</option>';
        }).join("");
      }).catch(function () {});
    }

    function runFaceProbe() {
      return extractFaceFromCanvas(cvs).then(function (probe) {
        if (!probe) {
          setGuideState("warn");
          hideFaceOverlay();
          _unmatchedSince = 0;
          livePill.textContent = "Pencahayaan kurang — aktifkan Lampu Layar atau arahkan QR.";
          _stableCandidateId = "";
          _stableCount = 0;
          return false;
        }
        var students = store.getState().students || [];
        var match = matchFaceDescriptor(probe.descriptor, students, FACE_MATCH_THRESHOLD);
        if (match && match.matched) {
          _unmatchedSince = 0;
          var stu = match.student;
          var idInfo = getStudentQrIdentity(stu);
          var scorePct = Math.round(match.score * 100);
          var lastTime = _cooldownMap[stu.id] || 0;
          if (lastTime && (Date.now() - lastTime) < COOLDOWN_MS) {
            var meta = _cooldownMeta[stu.id] || {};
            setGuideState("idle");
            updateFaceOverlay("cooldown", stu, probe, {
              badge: "SUDAH TERCATAT ✓ (" + (meta.timeStr || "baru saja") + ")",
              foot: "Kelas: " + idInfo.className + " • " + (meta.status === "T" ? "Terlambat" : "Hadir Tepat Waktu")
            });
            livePill.textContent = idInfo.name + " (" + idInfo.className + ") sudah tercatat pukul " + (meta.timeStr || "baru saja") + ".";
            _stableCandidateId = "";
            _stableCount = 0;
            return false;
          }
          if (_stableCandidateId === stu.id) _stableCount++;
          else { _stableCandidateId = stu.id; _stableCount = 1; }
          setGuideState("locking");
          updateFaceOverlay("locking", stu, probe, {
            badge: "MENGENALI (" + _stableCount + "/" + FACE_STABLE_FRAMES + ") • " + scorePct + "%",
            foot: "Kelas: " + idInfo.className + " • Tahan sebentar..."
          });
          livePill.textContent = idInfo.name + " • NIS " + idInfo.nis + " • " + idInfo.className + " (" + _stableCount + "/" + FACE_STABLE_FRAMES + ")";
          if (_stableCount >= FACE_STABLE_FRAMES) {
            var res = recordGateCheckIn(stu, "FACE", { dateIso: dateIso, confidence: match.score });
            renderResult(res);
            if (res.ok) {
              updateFaceOverlay("success", stu, probe, {
                badge: "ABSENSI FACE BERHASIL ✓",
                foot: "Kelas: " + idInfo.className + " • Jam: " + res.record.checkInTime + (res.record.status === "T" ? " (Telat)" : " (Tepat Waktu)")
              });
              livePill.textContent = "BERHASIL: " + idInfo.name + " | NIS " + idInfo.nis + " | " + idInfo.className + " ✓";
            }
            _stableCount = 0;
            return Boolean(res.ok);
          }
          return false;
        }
        setGuideState("idle");
        _stableCandidateId = "";
        _stableCount = 0;
        if (!_unmatchedSince) _unmatchedSince = Date.now();
        var waitSec = Math.round((Date.now() - _unmatchedSince) / 1000);
        if (probe.detectedNative && waitSec >= 3) {
          updateFaceOverlay("warn", null, probe);
        } else if (waitSec >= 4) {
          updateFaceOverlay("warn", null, probe);
        } else {
          hideFaceOverlay();
        }
        var hintSec = Math.round((Date.now() - _qrLastHintAt) / 1000);
        livePill.textContent = _mode === "hybrid"
          ? (match && match.ambiguous ? "Wajah mirip >1 siswa — geser sedikit atau arahkan QR." : (waitSec >= 3 ? "Wajah belum dikenali — arahkan QR Kartu Pelajar." : "Wajah & QR aktif — posisikan wajah atau kartu pelajar..."))
          : (hintSec >= 5
            ? "Sulit cocok? Klik 'Wajah + QR Paralel' atau 'Scan QR Kartu'!"
            : (match && match.ambiguous ? "Wajah mirip >1 siswa — geser sedikit atau pakai QR." : "Mencari kecocokan wajah siswa..."));
        return false;
      });
    }

    function scanTick() {
      if (!_activeModal || !_activeStream) return;
      var nowMs = Date.now();
      if (nowMs < _pauseUntilMs) {
        _scanRaf = requestAnimationFrame(function () { setTimeout(scanTick, 200); });
        return;
      }
      if (!_scanBusy && videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
        _scanBusy = true;
        var vw = Math.min(640, videoEl.videoWidth);
        var vh = Math.round((videoEl.videoHeight / videoEl.videoWidth) * vw);
        cvs.width = vw;
        cvs.height = vh;
        ctx.drawImage(videoEl, 0, 0, vw, vh);

        if (_mode === "qr") {
          decodeQrFromCanvas(cvs).then(function (qrText) {
            if (qrText) {
              var stu = findStudentByCode(qrText);
              if (stu) {
                var r = recordGateCheckIn(stu, "QR", { dateIso: dateIso });
                if (r.ok) {
                  livePill.textContent = "QR OK: " + stu.name + " • " + (stu.className || "-") + " (" + r.record.checkInTime + ")";
                  renderResult(r);
                }
              } else {
                var gtk = findStaffByCode(qrText);
                if (gtk) {
                  var rg = recordStaffGateCheckIn(gtk, "QR", { dateIso: dateIso });
                  if (rg.ok) {
                    setGuideState("success");
                    livePill.textContent = "GTK " + rg.phase + ": " + gtk.name + " (" + (rg.phase === "DATANG" ? rg.record.checkInTime : rg.record.checkOutTime) + ")";
                    if (resultCard) {
                      resultCard.innerHTML = '<div class="sub-card" style="border-color:#0ea5e9;background:color-mix(in srgb,#0ea5e9 10%,var(--surface));">' +
                        '<div style="font-weight:800;font-size:0.9rem;color:#0284c7;">PRESENSI QR GURU/GTK — ' + esc(rg.phase) + ' &#10003;</div>' +
                        '<div style="font-size:0.9rem;font-weight:800;margin-top:2px;">' + esc(gtk.name) + '</div>' +
                        '<div style="font-size:0.78rem;color:var(--text-muted);">' + esc((gtk.nip ? ("NIP " + gtk.nip + " • ") : "") + (gtk.role || "GTK") + " • " + (rg.phase === "DATANG" ? rg.record.checkInTime : rg.record.checkOutTime)) + '</div></div>';
                    }
                    if (typeof opts.onDone === "function") opts.onDone(rg);
                  }
                } else {
                  setGuideState("warn");
                  livePill.textContent = "QR terbaca, belum terdaftar di Siswa/GTK.";
                }
              }
            }
            _scanBusy = false;
          }).catch(function () { _scanBusy = false; });
        } else if (_mode === "hybrid") {
          decodeQrFromCanvas(cvs).then(function (qrText) {
            if (qrText) {
              var stuQr = findStudentByCode(qrText);
              if (stuQr) {
                var rQr = recordGateCheckIn(stuQr, "QR", { dateIso: dateIso });
                if (rQr.ok) {
                  livePill.textContent = "QR OK: " + stuQr.name + " • " + (stuQr.className || "-") + " (" + rQr.record.checkInTime + ")";
                  renderResult(rQr);
                }
                return;
              }
              var gtkQr = findStaffByCode(qrText);
              if (gtkQr) {
                var rgQr = recordStaffGateCheckIn(gtkQr, "QR", { dateIso: dateIso });
                if (rgQr.ok) {
                  setGuideState("success");
                  livePill.textContent = "GTK " + rgQr.phase + ": " + gtkQr.name + " (" + (rgQr.phase === "DATANG" ? rgQr.record.checkInTime : rgQr.record.checkOutTime) + ")";
                }
                return;
              }
            }
            return runFaceProbe();
          }).then(function () { _scanBusy = false; }).catch(function () { _scanBusy = false; });
        } else {
          runFaceProbe().then(function () { _scanBusy = false; }).catch(function () { _scanBusy = false; });
        }
      }
      _scanRaf = requestAnimationFrame(function () {
        setTimeout(scanTick, _mode === "qr" ? 180 : (_mode === "hybrid" ? 230 : 280));
      });
    }

    function scheduleCamRetry() {
      clearCamRetry();
      if (!_activeModal || _camRetryCount >= CAM_MAX_RETRIES) return;
      _camRetryCount++;
      livePill.textContent = "Kamera sibuk / menunggu siap — coba ulang otomatis (" + _camRetryCount + "/" + CAM_MAX_RETRIES + ", 5 dtk)...";
      _camRetryTimer = setTimeout(function () {
        if (_activeModal && !_activeStream) startCamera();
      }, CAM_RETRY_MS);
    }

    function startCamera() {
      stopActiveCam();
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
        livePill.textContent = "Kamera live tidak tersedia — pakai 'Ambil Foto / Upload' atau Scanner USB.";
        return;
      }
      var videoCfg = _currentDeviceId
        ? { deviceId: { exact: _currentDeviceId }, width: { ideal: 640 }, height: { ideal: 480 } }
        : { facingMode: { ideal: _currentFacing }, width: { ideal: 640 }, height: { ideal: 480 } };
      navigator.mediaDevices.getUserMedia({ video: videoCfg, audio: false }).then(function (stream) {
        _camRetryCount = 0;
        clearCamRetry();
        _activeStream = stream;
        if (videoEl) {
          videoEl.srcObject = stream;
          if (typeof videoEl.play === "function") videoEl.play().catch(function () {});
        }
        listCameras();
        syncModeUi();
        requestWakeLock(function (active) {
          if (wakePill) wakePill.style.display = active ? "inline-flex" : "none";
        });
        // Rear LED torch support (Android Chrome / supported rear cameras)
        var torchBtn = ov.querySelector("#btnGateTorch");
        if (torchBtn) {
          var vTrack = stream.getVideoTracks && stream.getVideoTracks()[0];
          var caps = (vTrack && typeof vTrack.getCapabilities === "function") ? vTrack.getCapabilities() : null;
          if (caps && caps.torch) {
            torchBtn.style.display = "inline-flex";
            torchBtn.textContent = "Senter: OFF";
            torchBtn.onclick = function () {
              _torchOn = !_torchOn;
              vTrack.applyConstraints({ advanced: [{ torch: _torchOn }] }).then(function () {
                torchBtn.textContent = "Senter: " + (_torchOn ? "ON" : "OFF");
              }).catch(function () {
                _torchOn = false;
                torchBtn.textContent = "Senter: OFF";
              });
            };
          } else {
            torchBtn.style.display = "none";
          }
        }
        scanTick();
      }).catch(function () {
        scheduleCamRetry();
      });
    }

    var tryCloseGate = function () {
      if (_lockPin) {
        var entered = (typeof global.prompt === "function") ? global.prompt("Mode Kiosk Gerbang dikunci. Masukkan PIN untuk keluar:") : "";
        if (String(entered || "").trim() !== _lockPin) {
          if (Ui()) Ui().toast("PIN Salah", "Layar Gerbang tetap terkunci demi keamanan.", "PERINGATAN");
          return;
        }
        _lockPin = "";
      }
      if (_autoOpened) {
        _dismissedWindowKey = getScheduleStatus().windowKey;
      }
      if (_isFullscreen && document.fullscreenElement && typeof document.exitFullscreen === "function") {
        document.exitFullscreen().catch(function () {});
      }
      closeGateModal("manual");
    };
    ov.querySelector("#btnGateClose").addEventListener("click", tryCloseGate);
    ov.addEventListener("click", function (ev) { if (ev.target === ov && !_lockPin) tryCloseGate(); });
    ov.querySelector("#btnGatePinLock").addEventListener("click", function () {
      var btnLock = ov.querySelector("#btnGatePinLock");
      if (_lockPin) {
        var chk = (typeof global.prompt === "function") ? global.prompt("Masukkan PIN untuk membuka kunci:") : "";
        if (String(chk || "").trim() === _lockPin) {
          _lockPin = "";
          if (btnLock) btnLock.textContent = "Kunci PIN";
          if (Ui()) Ui().toast("Kunci Dibuka", "Mode Kiosk Gerbang dapat ditutup kembali.", "INFO");
        } else if (Ui()) {
          Ui().toast("PIN Salah", "Kunci tetap aktif.", "PERINGATAN");
        }
        return;
      }
      var setPin = (typeof global.prompt === "function") ? global.prompt("Buat PIN sementara (4–6 digit) untuk mengunci layar gerbang:") : "";
      setPin = String(setPin || "").trim();
      if (setPin.length >= 4 && /^\d{4,6}$/.test(setPin)) {
        _lockPin = setPin;
        if (btnLock) btnLock.textContent = "Terkunci (Buka)";
        if (Ui()) Ui().toast("Layar Dikunci", "Siswa tidak dapat menutup layar tanpa PIN.", "SUKSES");
      } else if (setPin) {
        if (Ui()) Ui().toast("Format PIN", "Masukkan 4–6 angka saja.", "PERINGATAN");
      }
    });
    ov.querySelector("#btnGateFullscreen").addEventListener("click", function () {
      if (!document.fullscreenElement && typeof cardBox.requestFullscreen === "function") {
        cardBox.requestFullscreen().then(function () { _isFullscreen = true; }).catch(function () {});
      } else if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        document.exitFullscreen().then(function () { _isFullscreen = false; }).catch(function () {});
      }
    });
    var clsWatchSel = ov.querySelector("#selGateClassFilter");
    if (clsWatchSel) clsWatchSel.addEventListener("change", function () {
      _watchClass = clsWatchSel.value || "ALL";
      updateNetBadge();
    });
    ov.querySelector("#btnGateWaAbsent").addEventListener("click", function () {
      var rep = buildAbsentWaRecap(dateIso, _watchClass);
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(rep.text).catch(function () {});
      }
      if (Ui()) Ui().toast("Rekap WA Disalin (" + rep.count + " siswa)", "Siap ditempel ke grup WA Wali Kelas / Piket.", "WA");
    });
    ov.querySelector("#btnGateModeHybrid").addEventListener("click", function () { _mode = "hybrid"; _currentFacing = "user"; _currentDeviceId = ""; startCamera(); });
    ov.querySelector("#btnGateModeFace").addEventListener("click", function () { _mode = "face"; _currentFacing = "user"; _currentDeviceId = ""; startCamera(); });
    ov.querySelector("#btnGateModeQr").addEventListener("click", function () { _mode = "qr"; _currentFacing = "environment"; _currentDeviceId = ""; startCamera(); });
    ov.querySelector("#btnGateFlipCam").addEventListener("click", function () {
      _currentDeviceId = "";
      _currentFacing = _currentFacing === "user" ? "environment" : "user";
      startCamera();
    });
    ov.querySelector("#btnGateFillLight").addEventListener("click", function () { _fillLightOn = !_fillLightOn; applyFillLight(); });
    camSel.addEventListener("change", function () { _currentDeviceId = camSel.value || ""; startCamera(); });

    ov.querySelector("#btnGateManualSubmit").addEventListener("click", function () {
      var inp = ov.querySelector("#inpGateManualCode");
      var raw = (inp ? inp.value : "").trim();
      if (!raw) return;
      var stu = findStudentByCode(raw);
      if (!stu) {
        if (Ui()) Ui().toast("Tidak Ditemukan", "Tidak ada siswa cocok dengan: " + raw, "INFO");
        return;
      }
      var res = recordGateCheckIn(stu, /SIMSEKOLAH\|/i.test(raw) ? "QR" : "MANUAL", { dateIso: dateIso, skipCooldown: true });
      renderResult(res);
      if (inp) inp.value = "";
    });
    ov.querySelector("#inpGateManualCode").addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") { ev.preventDefault(); ov.querySelector("#btnGateManualSubmit").click(); }
    });

    ov.querySelector("#inpGateFileFallback").addEventListener("change", function (ev) {
      var file = ev.target && ev.target.files && ev.target.files[0];
      if (!file) return;
      if (_mode === "qr") {
        var r = new FileReader();
        r.onload = function () {
          var img = new Image();
          img.onload = function () {
            cvs.width = img.naturalWidth || 640; cvs.height = img.naturalHeight || 480;
            ctx.drawImage(img, 0, 0, cvs.width, cvs.height);
            decodeQrFromCanvas(cvs).then(function (txt) {
              var stu = txt ? findStudentByCode(txt) : null;
              if (stu) renderResult(recordGateCheckIn(stu, "QR", { dateIso: dateIso, skipCooldown: true }));
              else if (Ui()) Ui().toast("QR Tidak Terbaca", "Pastikan foto QR Kartu Pelajar jelas & tidak silau.", "INFO");
            });
          };
          img.src = String(r.result || "");
        };
        r.readAsDataURL(file);
      } else {
        extractFaceFromImageFile(file).then(function (probe) {
          if (!probe) { if (Ui()) Ui().toast("Foto Kurang Jelas", "Coba ambil ulang di tempat terang atau pakai QR.", "INFO"); return; }
          var match = matchFaceDescriptor(probe.descriptor, store.getState().students || [], Math.max(0.78, FACE_MATCH_THRESHOLD - 0.04));
          if (match && match.matched) renderResult(recordGateCheckIn(match.student, "FACE", { dateIso: dateIso, confidence: match.score, skipCooldown: true }));
          else if (Ui()) Ui().toast("Wajah Belum Cocok", "Pastikan siswa sudah rekam wajah atau gunakan Scan QR Kartu Pelajar.", "INFO");
        }).catch(function () {});
      }
      ev.target.value = "";
    });

    updateNetBadge();
    applyFillLight();
    syncModeUi();
    startCamera();
  }

  // --- Auto-ON Scheduler (Only triggers when global schedule AND per-device Kiosk opt-in are ON) ---
  function checkAutoScheduleTick(nowDate) {
    var store = S();
    if (!store || typeof store.getState !== "function") return { action: "noop" };
    var st = store.getState();
    var gCfg = st.gateConfig || {};
    var sched = getScheduleStatus(nowDate);

    if (sched.active) {
      if (!_activeModal && _dismissedWindowKey !== sched.windowKey) {
        if (typeof document !== "undefined" && document.body) {
          openGateModal({ mode: "hybrid", dateIso: sched.dateIso, autoOpened: true });
        }
        return { action: "opened", sched: sched };
      }
      var pill = _activeModal && _activeModal.querySelector ? _activeModal.querySelector("#gateSchedPill") : null;
      if (pill) pill.textContent = (_autoOpened ? "Dibuka otomatis oleh jadwal • " : "") + sched.label;
      return { action: "active", sched: sched };
    }
    if (_activeModal && _autoOpened && gCfg.autoCloseOnEnd !== false) {
      closeGateModal("auto-end");
      return { action: "closed", sched: sched };
    }
    return { action: "idle", sched: sched };
  }

  function startAutoScheduler() {
    if (_schedulerTimer) return;
    _schedulerTimer = setInterval(function () { checkAutoScheduleTick(); }, 10000);
    setTimeout(function () { checkAutoScheduleTick(); }, 1500);
  }

  function stopAutoScheduler() {
    if (_schedulerTimer) { clearInterval(_schedulerTimer); _schedulerTimer = null; }
  }

  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && _activeModal && _activeStream) {
        requestWakeLock();
      }
    });
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () { setTimeout(startAutoScheduler, 2500); });
    } else {
      setTimeout(startAutoScheduler, 2500);
    }
  }

  global.SimGateScanner = {
    version: "3.56.0",
    FACE_MATCH_THRESHOLD: FACE_MATCH_THRESHOLD,
    getStudentQrIdentity: getStudentQrIdentity,
    extractFaceFromCanvas: extractFaceFromCanvas,
    extractFaceFromImageFile: extractFaceFromImageFile,
    matchFaceDescriptor: matchFaceDescriptor,
    cosineSimilarity: cosineSimilarity,
    decodeQrFromCanvas: decodeQrFromCanvas,
    findStudentByCode: findStudentByCode,
    findStaffByCode: findStaffByCode,
    recordGateCheckIn: recordGateCheckIn,
    recordStaffGateCheckIn: recordStaffGateCheckIn,
    computeMorningRecap: computeMorningRecap,
    buildAbsentWaRecap: buildAbsentWaRecap,
    getDailyGateRows: getDailyGateRows,
    computeTopDisciplined: computeTopDisciplined,
    getOfflineQueue: getOfflineQueue,
    flushOfflineQueue: flushOfflineQueue,
    isDeviceAutoOn: isDeviceAutoOn,
    setDeviceAutoOn: setDeviceAutoOn,
    isHolidayDate: isHolidayDate,
    getScheduleStatus: getScheduleStatus,
    getEngineStatusLabel: getEngineStatusLabel,
    tryLoadNeuralEngine: tryLoadNeuralEngine,
    checkAutoScheduleTick: checkAutoScheduleTick,
    startAutoScheduler: startAutoScheduler,
    stopAutoScheduler: stopAutoScheduler,
    openGateModal: openGateModal,
    closeGateModal: closeGateModal
  };
})(window);
