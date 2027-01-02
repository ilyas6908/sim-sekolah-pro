const APP_VERSION = "3.64.0";
const CACHE_NAME = "simsekolah-pro-pwa-v" + APP_VERSION;
const APP_SHELL = [
  "./",
  "./index.html",
  "./cloud.html",
  "./ujian.html",
  "./cek.html",
  "./assets/app.css",
  "./assets/omr-bindl.css",
  "./assets/icons.js",
  "./assets/store.js",
  "./assets/unified-bridge.js",
  "./assets/modules_core.js",
  "./assets/modules_ops.js",
  "./assets/pro-addons.js",
  "./assets/gate-scanner.js",
  "./assets/update-notifier.js",
  "./lib/qrcode.min.js",
  "./lib/jsqr.min.js",
  "./assets/app.js",
  "./assets/logo-kab.png",
  "./assets/logo-sekolah.png",
  "./assets/logos/kab-mojokerto.png",
  "./assets/logos/dies-natalis-44.png",
  "./assets/logos/smpn1-gondang.png",
  "./lib/pdf.min.js",
  "./lib/pdf.worker.min.js",
  "./src/app.css",
  "./src/core/storage-idb.js",
  "./src/core/api-bridge.js",
  "./src/core/ui-kit.js",
  "./src/modules/analisis-km.js",
  "./src/modules/kurikulum-bin-dl.js",
  "./src/modules/kurikulum-lintas-mapel-dl.js",
  "./src/modules/perangkat-importer.js",
  "./src/modules/prota-promes-engine.js",
  "./src/modules/kurikulum-semua-mapel-dl.js",
  "./src/modules/bin-deeplearning.js",
  "./src/modules/ljk-omr.js",
  "./src/modules/ljk-ui.js",
  "./src/modules/rapor-prints.js",
  "./src/modules/phosphor-gallery.js",
  "./src/modules/surat-resmi.js",
  "./src/modules/cover-templates.js",
  "./src/modules/tatib-data.js",
  "./src/modules/smartedu-views.js",
  "./src/modules/qr-addons.js",
  "./src/modules/ux-addons.js",
  "./src/modules/modul-ai-free.js",
  "./src/modules/menu-addons.js",
  "./src/main.js",
  "./data/template-daftar-siswa-7A-9H.csv",
  "./manifest.webmanifest",
  "./curriculum-manifest.json",
  "./kaldik-jatim.json",
  "./icons/apple-touch-icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(APP_SHELL.map((u) => cache.add(u).catch(() => null)))
    )
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
    }).then(() => self.clients.claim()).then(() => {
      return self.clients.matchAll({ type: "window" }).then((clients) => {
        clients.forEach((client) => client.postMessage({ type: "SW_UPDATED", version: APP_VERSION }));
      });
    })
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.pathname.endsWith("/version.json") || url.pathname === "/version.json") {
    event.respondWith(fetch(req, { cache: "no-store" }).catch(() => caches.match(req)));
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
