/**
 * 26. SmartEdu_Claude-Antigravity — UI Kit & Inline SVG Vector Icons
 * Menjamin tampilan Anti-AI yang bersih, tajam, bebas emoji berlebihan,
 * dan 100% bebas ketergantungan CDN FontAwesome saat mode offline.
 */
(function (global) {
  'use strict';

  var SVG_PATHS = {
    'gauge-high': '<path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    'user-check': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>',
    'book-open': '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    'calendar-check': '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/>',
    'table-cells': '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/>',
    'clipboard-check': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    'award': '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    'folder-open': '<path d="m6 14 1.45-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.55 6a2 2 0 0 1-1.94 1.5H4a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 0 1 1.66.9l.82 1.2a2 2 0 0 0 1.66.9H18a2 2 0 0 1 2 2v2"/>',
    'file-lines': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    'school': '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    'chalkboard': '<rect x="2" y="4" width="20" height="12" rx="2"/><path d="M6 20h12"/><path d="M12 16v4"/>',
    'book': '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    'calendar-days': '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    'users': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'chalkboard-user': '<rect x="2" y="3" width="20" height="12" rx="2"/><circle cx="9" cy="18" r="2.5"/><path d="M4.5 22a4.5 4.5 0 0 1 9 0"/><path d="M13 15v6"/>',
    'user-tie': '<circle cx="12" cy="7" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/><path d="m12 15-1 3 1 2 1-2-1-3"/>',
    'user-shield': '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M20 8v4c0 2.5-1.5 4-3 5-1.5-1-3-2.5-3-5V8l3-1.5z"/>',
    'wand-magic-sparkles': '<path d="m15 4-1 1 4 4 1-1a2.828 2.828 0 1 0-4-4z"/><path d="m13 6-9 9a2.828 2.828 0 1 0 4 4l9-9"/><path d="m5 6 1-3 1 3 3 1-3 1-1 3-1-3-3-1z"/>',
    'database': '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    'clipboard-list': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    'tower-broadcast': '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>',
    'pen-to-square': '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    'chart-column': '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    'life-ring': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><line x1="4.93" y1="4.93" x2="9.17" y2="9.17"/><line x1="14.83" y1="14.83" x2="19.07" y2="19.07"/><line x1="14.83" y1="9.17" x2="19.07" y2="4.93"/><line x1="4.93" y1="19.07" x2="9.17" y2="14.83"/>',
    'shield-halved': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    'gear': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    'clock-rotate-left': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    'camera': '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    'scan': '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/>',
    'key': '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    'bars': '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
    'plus': '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    'trash': '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    'pen': '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    'upload': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    'print': '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    'rotate': '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    'right-from-bracket': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    'floppy-disk': '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
    'lock': '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'eye': '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    'copy': '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    'check': '<polyline points="20 6 9 17 4 12"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    'circle-info': '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    'triangle-exclamation': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    'cloud-check': '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/><path d="m9 13 2 2 4-4"/>',
    'cloud-arrow-up': '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/><polyline points="12 16 12 10"/><polyline points="9 13 12 10 15 13"/>',
    'moon': '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    'sun': '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>',
    'smartphone': '<rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
    'grid': '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    'chevron-left': '<polyline points="15 18 9 12 15 6"/>',
    'chevron-right': '<polyline points="9 18 15 12 9 6"/>',
    'arrow-left': '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    'arrow-right': '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    'arrow-up': '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
    'arrow-down': '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
    'xmark': '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    'bell': '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    'megaphone': '<path d="m3 11 18-5v12L3 13v-2z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    'tags': '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    'file-signature': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 18h2"/><path d="M14.5 12.5a1.5 1.5 0 0 1 2.12 2.12L11.5 19.7 9 20l.3-2.5z"/>',
    'external-link': '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    'globe': '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    'building': '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
    'message-circle': '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    'whatsapp': '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><path d="M9.5 8.8c.2-.5.4-.5.6-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.4.5c-.1.1-.2.3-.1.5.3.6.9 1.4 1.8 1.9.2.1.4.1.5 0l.6-.7c.2-.2.4-.2.6-.1l1.5.7c.2.1.4.3.4.5 0 .7-.4 1.3-1.1 1.6-.6.2-1.4.2-2.6-.3-1.6-.7-2.9-2.1-3.5-3.6-.5-1.1-.4-1.9-.1-2.6z"/>',
    'flag': '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
    'id-card': '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M14 10h4"/><path d="M14 14h4"/>',
    'paper-plane': '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    'shuffle': '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    'rocket': '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>'
  };

  var ALIAS = {
    'file-excel': 'table-cells',
    'file-pdf': 'file-lines',
    'file-word': 'file-lines',
    'file-import': 'upload',
    'file-circle-plus': 'plus',
    'cloud-arrow-down': 'download',
    'box-archive': 'folder-open',
    'chart-pie': 'chart-column',
    'chart-simple': 'chart-column',
    'diagram-project': 'grid',
    'table-list': 'clipboard-list',
    'list-check': 'clipboard-check',
    'calculator': 'clipboard-check',
    'calendar': 'calendar-days',
    'calendar-plus': 'calendar-days',
    'forward-step': 'arrow-right',
    'graduation-cap': 'school',
    'clock': 'clock-rotate-left',
    'rotate-left': 'rotate',
    'spinner': 'rotate',
    'circle-xmark': 'xmark',
    'user-graduate': 'users',
    'clipboard': 'clipboard-list',
    'link': 'cloud-check',
    'google': 'cloud-check',
    'pause': 'clock-rotate-left',
    'arrow-up-right-from-square': 'external-link'
  };

  function ico(name, size) {
    var sz = size || 16;
    var key = SVG_PATHS[name] ? name : (ALIAS[name] || 'circle-info');
    var body = SVG_PATHS[key] || SVG_PATHS['circle-info'];
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;vertical-align:-0.15em">' + body + '</svg>';
  }

  /** Konversi otomatis elemen <i class="fa-..."> menjadi SVG vektor lokal. */
  function hydrateIcons(root) {
    if (!root || !root.querySelectorAll) return;
    var nodes = root.querySelectorAll('i[class*="fa-"]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var cls = el.className || '';
      var m = cls.match(/fa-([a-z0-9-]+)/g) || [];
      var iconName = 'circle-info';
      for (var j = 0; j < m.length; j++) {
        var cand = m[j].slice(3);
        if (cand !== 'solid' && cand !== 'regular' && cand !== 'brands' && cand !== 'spin') {
          iconName = cand;
          break;
        }
      }
      var wrap = document.createElement('span');
      wrap.className = 'nav-ico';
      wrap.innerHTML = ico(iconName, 16);
      if (el.parentNode) el.parentNode.replaceChild(wrap, el);
    }
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }

  function fmtDate(d) {
    if (!d) return '-';
    var s = String(d).slice(0, 10).split('-');
    if (s.length !== 3) return String(d);
    return s[2] + '/' + s[1] + '/' + s[0];
  }

  function fmtDT(d) {
    if (!d) return '-';
    try {
      return new Date(d).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
    } catch (e) { return String(d); }
  }

  function toast(msg, type, opts) {
    var box = document.getElementById('toasts');
    if (!box) return;
    opts = opts || {};
    var isObj = msg && typeof msg === 'object';
    var kind = type || (isObj ? (msg.type || 'agenda') : '');
    var title = isObj ? (msg.title || '') : (opts.title || '');
    var body = isObj ? (msg.body || msg.text || '') : String(msg === null || msg === undefined ? '' : msg);
    var sub = isObj ? (msg.sub || '') : (opts.sub || '');
    var onClick = (isObj ? msg.onClick : opts.onClick) || null;
    var dur = Number(isObj ? msg.duration : opts.duration) || (kind === 'err' ? 5200 : ((kind === 'agenda' || kind === 'info') ? 6500 : 2800));

    var t = document.createElement('div');
    t.className = 'toast ' + kind + (onClick ? ' toast-clickable' : '');
    if (title || kind === 'agenda' || kind === 'info') {
      var icName = kind === 'agenda' ? 'bell' : (kind === 'err' ? 'triangle-exclamation' : (kind === 'ok' ? 'circle-check' : 'circle-info'));
      t.innerHTML =
        '<div class="toast-row">' +
        '<span class="toast-ico">' + ico(icName, 17) + '</span>' +
        '<div class="toast-body">' +
        (title ? '<div class="toast-title">' + esc(title) + '</div>' : '') +
        (body ? '<div class="toast-txt">' + nl2br(body) + '</div>' : '') +
        (sub ? '<div class="toast-sub">' + esc(sub) + '</div>' : '') +
        '</div>' +
        '<button type="button" class="toast-x" aria-label="Tutup notifikasi">' + ico('xmark', 14) + '</button>' +
        '</div>';
    } else {
      t.textContent = body;
    }

    var closed = false;
    function dismiss() {
      if (closed) return;
      closed = true;
      t.style.opacity = '0';
      t.style.transition = '.25s';
      setTimeout(function () { if (t.parentNode) t.remove(); }, 260);
    }
    var timer = setTimeout(dismiss, dur);
    var closeBtn = t.querySelector('.toast-x');
    if (closeBtn) {
      closeBtn.onclick = function (ev) {
        ev.stopPropagation();
        clearTimeout(timer);
        dismiss();
      };
    }
    if (onClick) {
      t.onclick = function () {
        clearTimeout(timer);
        dismiss();
        try { onClick(); } catch (e) {}
      };
    }
    box.appendChild(t);
  }

  function busy(on, msg) {
    var el = document.getElementById('busy');
    if (!el) return;
    el.classList.toggle('hidden', !on);
    var m = document.getElementById('busymsg');
    if (m) m.textContent = msg || 'Memproses...';
  }

  function pageHead(title, sub, actions) {
    return '<div class="pagehead"><div><h2>' + esc(title) + '</h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' + (actions ? '<div class="row-wrap">' + actions + '</div>' : '') + '</div>';
  }

  function modal(opts) {
    var root = document.getElementById('modal-root');
    if (!root) return;
    var okTxt = opts.okLabel || 'Simpan';
    var cancelTxt = opts.cancelLabel || 'Batal';
    var html = '<div class="mback" id="mback"><div class="mbox' + (opts.wide ? ' wide' : '') + '">' +
      '<div class="mhead"><h3>' + esc(opts.title || 'Dialog') + '</h3><button class="mx" type="button" id="mclose" aria-label="Tutup">' + ico('xmark', 18) + '</button></div>' +
      '<div class="mbody">' + (opts.body || '') + '</div>' +
      (opts.noFooter ? '' : '<div class="mfoot"><button class="btn" type="button" id="mcancel">' + esc(cancelTxt) + '</button>' + (opts.onOk ? '<button class="btn btn-p" type="button" id="mok">' + esc(okTxt) + '</button>' : '') + '</div>') +
      '</div></div>';
    root.innerHTML = html;
    hydrateIcons(root);
    document.body.classList.add('noscroll');
    function close() {
      root.innerHTML = '';
      document.body.classList.remove('noscroll');
      if (opts.onClose) opts.onClose();
    }
    var mclose = document.getElementById('mclose');
    var mcancel = document.getElementById('mcancel');
    var mback = document.getElementById('mback');
    if (mclose) mclose.onclick = close;
    if (mcancel) mcancel.onclick = close;
    if (mback) mback.onclick = function (e) { if (e.target === mback) close(); };
    var mok = document.getElementById('mok');
    if (mok && opts.onOk) {
      mok.onclick = function () {
        mok.disabled = true;
        Promise.resolve().then(function () { return opts.onOk(); }).then(function (keepOpen) {
          if (keepOpen !== false) close();
          else mok.disabled = false;
        }).catch(function (err) {
          mok.disabled = false;
          toast((err && err.message) || String(err), 'err');
        });
      };
    }
    if (opts.onOpen) opts.onOpen(root, close);
    return { close: close, root: root };
  }

  function confirmBox(msg, onYes) {
    modal({
      title: 'Konfirmasi',
      body: '<p style="margin:8px 0">' + esc(msg) + '</p>',
      okLabel: 'Ya, Lanjutkan',
      onOk: function () { return onYes(); }
    });
  }

  /* Deteksi Perangkat & PWA Install Helper (Android / iOS / Tablet / Desktop) */
  var deferredPrompt = null;
  global.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var btn = document.getElementById('hdr-install');
    if (btn) btn.classList.remove('hidden');
  });

  function isStandalone() {
    return (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) || global.navigator.standalone === true;
  }

  function isIOS() {
    return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function promptInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      return deferredPrompt.userChoice.catch(function () {}).then(function () {
        deferredPrompt = null;
        var btn = document.getElementById('hdr-install');
        if (btn) btn.classList.add('hidden');
      });
    }
    if (isIOS()) {
      modal({
        title: 'Pasang di iPhone / iPad (iOS)',
        body: '<ol style="padding-left:18px;margin:8px 0;line-height:1.7"><li>Pastikan halaman ini dibuka menggunakan browser <b>Safari</b>.</li><li>Ketuk ikon <b>Bagikan (Share)</b> di bilah bawah/atas Safari.</li><li>Pilih <b>Tambahkan ke Layar Utama (Add to Home Screen)</b>.</li><li>Ketuk <b>Tambah</b>. Ikon <b>SmartEdu One</b> akan muncul seperti aplikasi native.</li></ol>',
        noFooter: true
      });
    } else {
      modal({
        title: 'Cara Pasang Aplikasi (PWA)',
        body: '<p class="hint">Aplikasi ini dapat dipasang di HP Android, Tablet, Laptop Windows, dan Mac:</p><ul style="padding-left:18px;line-height:1.7"><li><b>Android (Chrome):</b> Ketuk menu titik tiga di kanan atas, lalu pilih <b>Pasang aplikasi / Tambahkan ke layar utama</b>.</li><li><b>PC / Laptop (Chrome / Edge):</b> Klik ikon instalasi di ujung kanan kolom alamat URL, atau buka menu browser lalu pilih <b>Instal SmartEdu One</b>.</li></ul>',
        noFooter: true
      });
    }
    return Promise.resolve();
  }

  function pwaInstallCard() {
    var msg;
    if (isStandalone()) {
      msg = '<span class="badge b-green">' + ico('circle-check', 13) + ' Terpasang</span> Aplikasi sudah berjalan dalam mode terinstal (Standalone).';
    } else if (deferredPrompt) {
      msg = 'Pasang aplikasi ini ke layar utama agar dapat dibuka langsung seperti aplikasi native dan siap offline.<div style="margin-top:10px"><button class="btn btn-p" type="button" onclick="SEUi.promptInstall()">' + ico('smartphone', 15) + ' Pasang Aplikasi Sekarang</button></div>';
    } else if (isIOS()) {
      msg = '<b>Pengguna iPhone / iPad (iOS):</b> Buka lewat <b>Safari</b>, ketuk ikon <b>Bagikan (Share)</b>, lalu pilih <b>Tambahkan ke Layar Utama</b>.<div style="margin-top:8px"><button class="btn sm" type="button" onclick="SEUi.promptInstall()">Lihat Panduan iOS</button></div>';
    } else {
      msg = 'Buka lewat Chrome/Edge di Android, Tablet, atau Laptop untuk memasang ke layar utama / menu Start.<div style="margin-top:8px"><button class="btn sm" type="button" onclick="SEUi.promptInstall()">Panduan Instalasi</button></div>';
    }
    return '<div class="card"><h3>' + ico('smartphone', 16) + ' Pasang di Multi-Device (HP, Tablet, iOS, PC)</h3><p class="hint" style="margin-top:6px">' + msg + '</p></div>';
  }

  /* ============================================================================
     KOMPONEN EKOSISTEM BAR ATAS, CALENDAR GRID 1 BULAN, LOGO SLIDER & WA CTA
     ============================================================================ */
  var PORTALS = [
    { id: 'asn', label: 'ASN DIGITAL', desc: 'Portal Layanan ASN BKN', url: 'https://asndigital.bkn.go.id/', icon: 'user-shield', tone: 'indigo' },
    { id: 'gtk', label: 'INFO GTK', desc: 'Info Validasi Tunjangan & GTK', url: 'https://info.gtk.kemendikdasmen.go.id/', icon: 'chalkboard-user', tone: 'sky' },
    { id: 'rpk', label: 'Rumah Pendidikan', desc: 'Portal Rumah Pendidikan Kemendikdasmen', url: 'https://rumah.pendidikan.go.id/', icon: 'school', tone: 'emerald' }
  ];

  var CAL_MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var CAL_DAYS_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var CAL_DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  function calYmd(dt) {
    return dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2);
  }

  /**
   * Render sistem Calendar Grid 1 bulan interaktif berdesain modern (Min–Sab, 7 kolom).
   * @param {HTMLElement|string} target Container element atau selector CSS.
   * @param {object} [opts] { year, month, selectedDate, eventsMap, fiveDayWeek, onSelect, showDetail, actionHtml }
   */
  function calendarGrid1M(target, opts) {
    var root = typeof target === 'string' ? document.querySelector(target) : target;
    if (!root) return null;
    opts = opts || {};
    var now = new Date();
    var todayKey = calYmd(now);
    var initDate = opts.selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(opts.selectedDate)
      ? opts.selectedDate
      : todayKey;
    var parts = initDate.split('-');
    var state = {
      year: opts.year !== undefined ? Number(opts.year) : Number(parts[0]),
      month: opts.month !== undefined ? Number(opts.month) : (Number(parts[1]) - 1),
      selected: initDate,
      eventsMap: opts.eventsMap || {},
      fiveDayWeek: !!opts.fiveDayWeek
    };

    function shiftMonth(delta) {
      var d = new Date(state.year, state.month + delta, 1);
      state.year = d.getFullYear();
      state.month = d.getMonth();
      render();
    }

    function renderDetail() {
      if (opts.showDetail === false) return '';
      var p = state.selected.split('-');
      var dt = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
      var evs = state.eventsMap[state.selected] || [];
      var hol = evs.filter(function (e) { return e.is_holiday; })[0];
      var dow = dt.getDay();
      var isWeekend = dow === 0 || (state.fiveDayWeek && dow === 6);
      var statusBadge = hol
        ? '<span class="badge b-red">' + esc(hol.title || 'Hari Libur') + '</span>'
        : (isWeekend
          ? '<span class="badge b-gray">Akhir Pekan</span>'
          : '<span class="badge b-green">Hari Efektif</span>');
      var todayTag = state.selected === todayKey ? '<span class="badge b-indigo">Hari Ini</span>' : '';
      var evList = evs.length
        ? '<div class="cal1m-evlist">' + evs.map(function (e) {
            var dotCls = e.type === 'LIBUR_NASIONAL' ? 'b-red' : (e.type === 'CUTI_BERSAMA' ? 'b-amber' : (e.type === 'LIBUR_SEKOLAH' ? 'b-purple' : (e.type === 'PENGUMUMAN' ? 'b-teal' : 'b-blue')));
            return '<div class="cal1m-evrow"><span class="badge ' + dotCls + '">' + esc(e.title) + '</span>' + (e.notes ? '<span class="hint" style="margin:0">' + esc(e.notes) + '</span>' : '') + '</div>';
          }).join('') + '</div>'
        : '<div class="hint" style="margin:4px 0 0">' + (Object.keys(state.eventsMap).length ? 'Tidak ada catatan libur atau agenda khusus pada tanggal ini.' : 'Klik tanggal lain untuk melihat detail hari, atau buka Kalender Akademik.') + '</div>';
      var dynActs = typeof opts.renderDetailActions === 'function' ? opts.renderDetailActions(state.selected, evs) : '';
      return '<div class="cal1m-detail">' +
        '<div class="cal1m-detail-top"><div><div class="cal1m-detail-lbl">Tanggal Dipilih</div><b class="cal1m-detail-date">' +
        CAL_DAYS_FULL[dow] + ', ' + dt.getDate() + ' ' + CAL_MONTHS[dt.getMonth()] + ' ' + dt.getFullYear() +
        '</b></div><div class="row-wrap" style="gap:5px">' + todayTag + statusBadge + '</div></div>' +
        evList +
        (dynActs || opts.actionHtml || '') +
        '</div>';
    }

    function render() {
      var first = new Date(state.year, state.month, 1);
      var startDow = first.getDay(); // 0 = Minggu (Min–Sab)
      var gridStart = new Date(state.year, state.month, 1 - startDow);
      var cells = [];
      for (var i = 0; i < 42; i++) {
        var cur = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
        var key = calYmd(cur);
        var inMonth = cur.getMonth() === state.month;
        var dow = cur.getDay();
        var evs = state.eventsMap[key] || [];
        var hol = evs.filter(function (e) { return e.is_holiday; })[0];
        var hasAnn = evs.some(function (e) { return e.type === 'PENGUMUMAN'; });
        var hasAgenda = evs.some(function (e) { return !e.is_holiday; });
        var cls = ['cal1m-day'];
        if (!inMonth) cls.push('is-out');
        if (dow === 0) cls.push('is-sun');
        if (dow === 6) cls.push('is-sat');
        if (key === todayKey) cls.push('is-today');
        if (key === state.selected) cls.push('is-selected');
        if (hol) cls.push(hol.type === 'CUTI_BERSAMA' ? 'is-cb' : (hol.type === 'LIBUR_SEKOLAH' ? 'is-ls' : 'is-hol'));
        else if (hasAnn) cls.push('is-ann');
        else if (hasAgenda) cls.push('has-evt');
        var dotHtml = (hol || hasAgenda)
          ? '<span class="cal1m-dot"></span>'
          : '';
        var tip = evs.length ? (' title="' + esc(evs.map(function (e) { return e.title; }).join(' • ')) + '"') : '';
        cells.push(
          '<button type="button" class="' + cls.join(' ') + '" data-cal-date="' + key + '" data-in-month="' + (inMonth ? '1' : '0') + '" aria-pressed="' + (key === state.selected ? 'true' : 'false') + '"' + tip + '>' +
          '<span>' + cur.getDate() + '</span>' + dotHtml + '</button>'
        );
      }

      if (!root.querySelector('.cal1m')) {
        root.innerHTML =
          '<div class="cal1m">' +
          '<div class="cal1m-head">' +
          '<div><h4 class="cal1m-title"></h4><div class="cal1m-sub">Kalender Interaktif · Min – Sab</div></div>' +
          '<div class="cal1m-nav">' +
          '<button type="button" class="btn sm cal1m-today-btn" data-cal-nav="today">Hari Ini</button>' +
          '<button type="button" class="btn sm cal1m-arrow" data-cal-nav="-1" aria-label="Bulan sebelumnya">' + ico('chevron-left', 15) + '</button>' +
          '<button type="button" class="btn sm cal1m-arrow" data-cal-nav="1" aria-label="Bulan berikutnya">' + ico('chevron-right', 15) + '</button>' +
          '</div></div>' +
          '<div class="cal1m-dow">' + CAL_DAYS_SHORT.map(function (d, idx) {
            return '<div class="' + (idx === 0 ? 'is-sun' : (idx === 6 ? 'is-sat' : '')) + '">' + d + '</div>';
          }).join('') + '</div>' +
          '<div class="cal1m-grid"></div>' +
          '<div class="cal1m-detail-slot"></div>' +
          '</div>';
      }
      var titleEl = root.querySelector('.cal1m-title');
      var gridEl = root.querySelector('.cal1m-grid');
      var detailSlot = root.querySelector('.cal1m-detail-slot');
      if (titleEl) titleEl.textContent = CAL_MONTHS[state.month] + ' ' + state.year;
      if (gridEl) gridEl.innerHTML = cells.join('');
      if (detailSlot) detailSlot.innerHTML = renderDetail();
    }

    root.onclick = function (ev) {
      var navBtn = ev.target.closest('[data-cal-nav]');
      if (navBtn) {
        var dir = navBtn.getAttribute('data-cal-nav');
        if (dir === 'today') {
          var n = new Date();
          state.year = n.getFullYear();
          state.month = n.getMonth();
          state.selected = calYmd(n);
          render();
          if (opts.onSelect) opts.onSelect(state.selected, state.eventsMap[state.selected] || []);
        } else {
          shiftMonth(Number(dir));
        }
        return;
      }
      var dayBtn = ev.target.closest('[data-cal-date]');
      if (dayBtn) {
        var picked = dayBtn.getAttribute('data-cal-date');
        var dp = picked.split('-');
        state.selected = picked;
        state.year = Number(dp[0]);
        state.month = Number(dp[1]) - 1;
        render();
        if (opts.onSelect) opts.onSelect(picked, state.eventsMap[picked] || []);
      }
    };

    render();
    return {
      setEventsMap: function (m) { state.eventsMap = m || {}; render(); },
      setSelected: function (dateStr) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return;
        var p = dateStr.split('-');
        state.selected = dateStr;
        state.year = Number(p[0]);
        state.month = Number(p[1]) - 1;
        render();
      },
      getState: function () { return { year: state.year, month: state.month, selected: state.selected }; }
    };
  }

  function defaultPartners(school) {
    school = school || {};
    var schName = school.school_name || 'SMP Negeri 1 Gondang';
    var schCity = school.city || 'Dinas Pendidikan';
    var schLogo = school.logo_url || 'assets/logo-sekolah.png';
    return [
      { name: schName, sub: 'Satuan Pendidikan', img: schLogo },
      { name: schCity, sub: 'Pemerintah Daerah', img: 'assets/logo-kab.png' },
      { name: 'Kemendikdasmen', sub: 'Info GTK Terintegrasi', icon: 'chalkboard-user', tone: 'sky', url: 'https://info.gtk.kemendikdasmen.go.id/' },
      { name: 'BKN · ASN Digital', sub: 'Layanan Kepegawaian', icon: 'user-shield', tone: 'indigo', url: 'https://asndigital.bkn.go.id/' },
      { name: 'Rumah Pendidikan', sub: 'Ekosistem Belajar Nasional', icon: 'school', tone: 'emerald', url: 'https://rumah.pendidikan.go.id/' },
      { name: 'Dapodik Terpadu', sub: 'Sinkronisasi Data Sekolah', icon: 'database', tone: 'amber' },
      { name: 'Kurikulum Merdeka', sub: 'Asesmen & Rapor Digital', icon: 'award', tone: 'purple' },
      { name: 'Google Workspace', sub: 'Cloud Apps Script Engine', icon: 'cloud-check', tone: 'blue' }
    ];
  }

  /**
   * Render komponen Infinite Logo Slider horizontal dengan CSS marquee halus,
   * efek pudar kiri-kanan (gradient mask), dan pause-on-hover.
   */
  function logoSlider(items, opts) {
    opts = opts || {};
    var list = (Array.isArray(items) && items.length) ? items : defaultPartners(opts.school);
    var dur = Number(opts.durationSec) || 34;
    var title = opts.title !== undefined ? opts.title : 'Ekosistem & Mitra Pendidikan Terintegrasi';
    var compact = opts.compact ? ' is-compact' : '';

    function renderGroup(isDup) {
      return '<div class="logo-marquee-group"' + (isDup ? ' aria-hidden="true"' : '') + '>' +
        list.map(function (it) {
          var media = it.img
            ? '<img src="' + esc(it.img) + '" alt="' + esc(it.name) + '" class="logo-card-img">'
            : '<span class="logo-card-ico tone-' + esc(it.tone || 'indigo') + '">' + ico(it.icon || 'building', 18) + '</span>';
          var inner = media + '<div class="logo-card-txt"><b>' + esc(it.name) + '</b>' + (it.sub ? '<span>' + esc(it.sub) + '</span>' : '') + '</div>';
          if (it.url) {
            return '<a class="logo-card" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer"' + (isDup ? ' tabindex="-1"' : '') + '>' + inner + '</a>';
          }
          return '<div class="logo-card">' + inner + '</div>';
        }).join('') +
        '</div>';
    }

    return '<section class="logo-slider-wrap' + compact + '" aria-label="' + esc(title || 'Mitra Pendidikan') + '">' +
      (title ? '<div class="logo-slider-head"><span>' + ico('globe', 14) + ' ' + esc(title) + '</span><small>Arahkan kursor untuk berhenti sejenak</small></div>' : '') +
      '<div class="logo-marquee">' +
      '<div class="logo-marquee-track" style="--marquee-dur:' + dur + 's">' +
      renderGroup(false) + renderGroup(true) +
      '</div></div></section>';
  }

  function normalizeWaPhone(raw) {
    var digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.indexOf('0') === 0) return '62' + digits.slice(1);
    return digits;
  }

  var waState = { el: null, phoneRaw: '08315882350', visible: true, getContext: null };

  /**
   * Pasang komponen Floating WhatsApp CTA di pojok kanan bawah halaman
   * dengan gelembung sapaan interaktif yang dapat dibuka-tutup saat ikon WA diklik.
   */
  function mountWhatsAppCta(opts) {
    opts = opts || {};
    if (opts.phone) waState.phoneRaw = opts.phone;
    if (typeof opts.getContext === 'function') waState.getContext = opts.getContext;
    var intl = normalizeWaPhone(waState.phoneRaw);
    if (!intl) return null;

    var wrap = document.getElementById('wa-cta-root');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'wa-cta-root';
      document.body.appendChild(wrap);
    }
    if (wrap.dataset.ready === '1') {
      waState.el = wrap;
      setWhatsAppVisible(opts.visible !== false);
      return wrap;
    }

    var dispPhone = opts.displayPhone || '0831-5882-350';
    var defaultGreeting = opts.greeting || 'Halo Admin SmartEdu, saya membutuhkan bantuan terkait aplikasi.';
    wrap.className = 'wa-cta';
    wrap.dataset.ready = '1';
    wrap.innerHTML =
      '<div class="wa-bubble" id="wa-bubble" role="dialog" aria-label="Sapaan WhatsApp" aria-hidden="true" hidden>' +
      '<div class="wa-b-head">' +
      '<div class="wa-b-av">' + ico('whatsapp', 20) + '</div>' +
      '<div style="flex:1;min-width:0"><b>Layanan Bantuan SmartEdu</b><span><i class="wa-online-dot"></i> WhatsApp · ' + esc(dispPhone) + '</span></div>' +
      '<button type="button" class="wa-b-close" id="wa-b-close" aria-label="Tutup gelembung sapaan">' + ico('xmark', 16) + '</button>' +
      '</div>' +
      '<div class="wa-b-body">' +
      '<div class="wa-msg">' +
      '<div><b>Halo Bapak/Ibu!</b> Ada yang bisa kami bantu hari ini?</div>' +
      '<div style="margin-top:4px;color:var(--mu);font-size:12px">Konsultasi akun, sinkronisasi GAS, LJK OMR, maupun CBT tersedia langsung lewat WhatsApp.</div>' +
      '</div>' +
      '<div class="wa-chips">' +
      '<button type="button" class="wa-chip" data-wa-preset="Halo Admin SmartEdu, saya butuh bantuan login / akun guru.">Bantuan Login</button>' +
      '<button type="button" class="wa-chip" data-wa-preset="Halo Admin SmartEdu, saya ingin konsultasi sinkronisasi server GAS.">Sinkron GAS</button>' +
      '<button type="button" class="wa-chip" data-wa-preset="Halo Admin SmartEdu, mohon bantuan terkait fitur LJK / CBT.">Info LJK &amp; CBT</button>' +
      '</div>' +
      '<label for="wa-cta-msg" style="margin:6px 0 4px">Pesan Anda</label>' +
      '<textarea id="wa-cta-msg" class="inp sm" rows="2">' + esc(defaultGreeting) + '</textarea>' +
      '<a id="wa-send-link" class="wa-send-btn" href="https://wa.me/' + intl + '" target="_blank" rel="noopener noreferrer">' +
      ico('whatsapp', 17) + ' <span>Chat via WhatsApp</span>' +
      '</a>' +
      '</div>' +
      '</div>' +
      '<button type="button" class="wa-fab" id="wa-fab-btn" aria-label="Buka sapaan WhatsApp" aria-expanded="false" aria-controls="wa-bubble">' +
      '<span class="wa-fab-ico wa-ico-open">' + ico('whatsapp', 26) + '</span>' +
      '<span class="wa-fab-ico wa-ico-close">' + ico('xmark', 22) + '</span>' +
      '<span class="wa-fab-pulse" aria-hidden="true"></span>' +
      '</button>';

    var bubble = document.getElementById('wa-bubble');
    var fab = document.getElementById('wa-fab-btn');
    var closeBtn = document.getElementById('wa-b-close');
    var msgEl = document.getElementById('wa-cta-msg');
    var sendLink = document.getElementById('wa-send-link');

    function syncHref() {
      var txt = (msgEl.value || '').trim() || defaultGreeting;
      var ctx = waState.getContext ? waState.getContext() : '';
      var finalMsg = ctx ? (txt + '\n[' + ctx + ']') : txt;
      sendLink.href = 'https://wa.me/' + intl + '?text=' + encodeURIComponent(finalMsg);
    }

    function setOpen(open) {
      wrap.classList.toggle('is-open', !!open);
      bubble.hidden = !open;
      bubble.setAttribute('aria-hidden', open ? 'false' : 'true');
      fab.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        syncHref();
        setTimeout(function () { if (msgEl && open) msgEl.focus(); }, 60);
      }
    }

    fab.onclick = function () { setOpen(!wrap.classList.contains('is-open')); };
    closeBtn.onclick = function () { setOpen(false); };
    msgEl.oninput = syncHref;
    sendLink.onclick = syncHref;
    wrap.addEventListener('click', function (ev) {
      var chip = ev.target.closest('[data-wa-preset]');
      if (chip) {
        msgEl.value = chip.getAttribute('data-wa-preset') || '';
        syncHref();
      }
    });
    if (!document.__seWaEscBound) {
      document.__seWaEscBound = true;
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && waState.el && waState.el.classList.contains('is-open')) {
          waState.el.classList.remove('is-open');
          var b = document.getElementById('wa-bubble');
          var f = document.getElementById('wa-fab-btn');
          if (b) { b.hidden = true; b.setAttribute('aria-hidden', 'true'); }
          if (f) f.setAttribute('aria-expanded', 'false');
        }
      });
    }

    waState.el = wrap;
    syncHref();
    setWhatsAppVisible(opts.visible !== false);
    return wrap;
  }

  function setWhatsAppVisible(visible) {
    waState.visible = !!visible;
    var el = waState.el || document.getElementById('wa-cta-root');
    if (!el) return;
    el.classList.toggle('hidden', !visible);
    if (!visible) {
      el.classList.remove('is-open');
      var b = document.getElementById('wa-bubble');
      var f = document.getElementById('wa-fab-btn');
      if (b) { b.hidden = true; b.setAttribute('aria-hidden', 'true'); }
      if (f) f.setAttribute('aria-expanded', 'false');
    }
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function computeAvatarInitials(fullName) {
    var cleaned = String(fullName || '').trim();
    if (!cleaned) return 'IA';
    var beforeComma = cleaned.split(',')[0].trim();
    var rawWords = beforeComma.split(/\s+/);
    var titles = { dr: 1, dra: 1, drs: 1, prof: 1, h: 1, hj: 1, ir: 1, ust: 1, kh: 1 };
    var words = [];
    for (var i = 0; i < rawWords.length; i++) {
      var w = rawWords[i].replace(/[^a-zA-Z\u00C0-\u00FF]/g, '');
      if (!w) continue;
      if (titles[w.toLowerCase()] && rawWords.length > 1) continue;
      words.push(w);
    }
    if (!words.length) return cleaned.slice(0, 2).toUpperCase();
    if (words.length === 1) return words[0].slice(0, 1).toUpperCase();
    return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
  }

  /** Kredit resmi dinamis mengikuti nama sekolah & tahun berjalan */
  function getCredit() {
    var st = global.SimStore && typeof global.SimStore.getState === 'function' ? global.SimStore.getState() : null;
    var sch = st && st.school && st.school.schoolName ? String(st.school.schoolName).trim() : '';
    var appTitle = sch ? ('SIM ' + sch + ' Pro') : 'SIM Sekolah Pro';
    return appTitle + ' by Ilyas Auliya Alqarany @' + new Date().getFullYear();
  }

  /** Format stempel waktu cetak Indonesia: "Hari, DD/MM/YYYY · HH:MM" */
  function printStamp(dt) {
    var d = dt instanceof Date ? dt : new Date();
    if (isNaN(d.getTime())) d = new Date();
    var days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    return days[d.getDay()] + ', ' + pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' · ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  /** Menempelkan footer dokumen PDF jsPDF: kredit rata kiri, nomor halaman tengah (opsional), waktu cetak rata kanan. */
  function stampPdfFooter(pdf, opts) {
    if (!pdf) return;
    opts = opts || {};
    var pw = Number(opts.pw) || pdf.internal.pageSize.getWidth();
    var ph = Number(opts.ph) || pdf.internal.pageSize.getHeight();
    var m = Number(opts.margin) || 10;
    var y = Number(opts.y) || (ph - 4);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(opts.fontSize || 7.5);
    pdf.setTextColor(100, 110, 125);
    pdf.text(getCredit(), m, y, { align: 'left' });
    if (opts.pageText) pdf.text(String(opts.pageText), pw / 2, y, { align: 'center' });
    pdf.text(printStamp(opts.date), pw - m, y, { align: 'right' });
  }

  /**
   * Listener delegasi ringan untuk efek Cursor Spotlight (--sx, --sy) pada kartu interaktif.
   */
  function bindSpotlight(container, selector) {
    if (!container || !selector) return function () {};
    var activeEl = null, rafId = 0, nextX = 0, nextY = 0, nextEl = null;

    function flush() {
      rafId = 0;
      if (!container.isConnected) return;
      if (activeEl && activeEl !== nextEl) activeEl.classList.remove('is-spot');
      activeEl = nextEl;
      if (activeEl) {
        var r = activeEl.getBoundingClientRect();
        activeEl.style.setProperty('--sx', (nextX - r.left).toFixed(1) + 'px');
        activeEl.style.setProperty('--sy', (nextY - r.top).toFixed(1) + 'px');
        activeEl.classList.add('is-spot');
      }
    }

    function onMove(ev) {
      if (ev.pointerType === 'touch') return;
      var hit = ev.target && ev.target.closest ? ev.target.closest(selector) : null;
      if (hit && !container.contains(hit)) hit = null;
      nextEl = hit;
      nextX = ev.clientX;
      nextY = ev.clientY;
      if (!rafId) rafId = global.requestAnimationFrame ? global.requestAnimationFrame(flush) : setTimeout(flush, 16);
    }

    function onLeave() {
      nextEl = null;
      if (activeEl) { activeEl.classList.remove('is-spot'); activeEl = null; }
    }

    container.addEventListener('pointermove', onMove, { passive: true });
    container.addEventListener('pointerleave', onLeave);
    return function destroy() {
      if (rafId && global.cancelAnimationFrame) global.cancelAnimationFrame(rafId);
      rafId = 0;
      onLeave();
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerleave', onLeave);
    };
  }

  /**
   * Komponen Kartu Gelap Tipis dengan efek Linear Magic Border (lapisan conic-gradient berputar mulus).
   */
  function magicCard(opts) {
    opts = opts || {};
    var idx = Number(opts.index) || 0;
    var delay = opts.delay !== undefined ? String(opts.delay) : ((-idx * 1.35).toFixed(2) + 's');
    var durAttr = opts.duration ? ('--magic-dur:' + esc(opts.duration) + ';') : '';
    var radiusAttr = opts.radius ? ('--magic-r:' + esc(opts.radius) + ';') : '';
    var iconName = opts.icon || 'circle-check';
    var interactive = !!opts.interactive;
    var attrs = interactive ? (' role="button" tabindex="0" data-magic-idx="' + idx + '"') : '';
    return '<div class="se-magic-border se-feat-card' + (interactive ? ' is-interactive' : '') + (opts.className ? ' ' + esc(opts.className) : '') + '" style="--magic-delay:' + esc(delay) + ';' + durAttr + radiusAttr + '"' + attrs + '>' +
      '<div class="se-magic-inner">' +
        '<div class="se-feat-ico" aria-hidden="true">' + ico(iconName, 16) + '</div>' +
        '<div class="se-feat-body">' +
          '<div class="se-feat-title">' + esc(opts.title || '') + '</div>' +
          (opts.desc ? '<div class="se-feat-desc">' + esc(opts.desc) + '</div>' : '') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /**
   * Komponen Hero Banner gelap modern dengan pendar cahaya pojok kanan atas,
   * headline mengetik bergantian otomatis via JavaScript, dan kursor ketik berkedip.
   */
  function typingHeroBanner(container, opts) {
    if (!container) return null;
    opts = opts || {};
    var phrases = (Array.isArray(opts.phrases) && opts.phrases.length) ? opts.phrases : [
      'Koreksi LJK OMR via Kamera 100% Offline',
      'Jurnal Mengajar, Presensi & Buku Nilai Terpadu',
      'AI Generator Soal TKA/HOTS & Perangkat Ajar',
      'CBT Online Anti-Cheat, Proktor & Analisis Butir',
      'Cetak Rapor, Leger, Label & Tanda Terima Otomatis'
    ];
    var eyebrow = opts.eyebrow !== undefined ? opts.eyebrow : '26. SMARTEDU ONE · PLATFORM TERPADU';
    var prefix = opts.prefix !== undefined ? opts.prefix : '';
    var subtitle = opts.subtitle !== undefined ? opts.subtitle : 'Satu ruang kerja terpadu untuk administrasi guru, evaluasi CBT/LJK otomatis, hingga laporan sekolah siap cetak.';
    var brandImg = opts.brandImg || '';
    var brandTitle = opts.brandTitle || '';
    var brandCredit = opts.brandCredit || '';
    var checklist = Array.isArray(opts.checklist) ? opts.checklist : [];
    var featureCards = Array.isArray(opts.featureCards) ? opts.featureCards : [];
    var pills = Array.isArray(opts.pills) ? opts.pills : phrases;
    var useMagicBanner = !!(opts.magicBorder && opts.variant !== 'login');
    var variantCls = (opts.variant === 'login' ? ' th-hero--login' : ' th-hero--dash') + (opts.compact ? ' is-compact' : '') + (useMagicBanner ? ' th-hero--in-magic' : '');
    var actionsHtml = (Array.isArray(opts.actions) && opts.actions.length)
      ? '<div class="th-actions">' + opts.actions.map(function (a) {
        var cls = a.primary ? 'btn btn-p sm' : (a.sky ? 'btn btn-sky sm' : 'btn sm th-btn-ghost');
        var attr = a.go ? (' data-go="' + esc(a.go) + '"') : '';
        return '<button type="button" class="' + cls + '"' + attr + (a.id ? ' id="' + esc(a.id) + '"' : '') + '>' + (a.icon ? ico(a.icon, 14) + ' ' : '') + esc(a.label) + '</button>';
      }).join('') + '</div>'
      : '';

    var rawBrandTitle = brandTitle ? String(brandTitle) : '';
    var brandTitleHtml = rawBrandTitle;
    if (rawBrandTitle && opts.gradientTitle) {
      var subIdx = rawBrandTitle.indexOf('<span');
      if (subIdx > 0) {
        brandTitleHtml = '<span class="se-grad-text se-grad-text--hero">' + rawBrandTitle.slice(0, subIdx) + '</span>' +
          rawBrandTitle.slice(subIdx).replace(/^<span(?![^>]*class=)/i, '<span class="th-brand-sub"');
      } else if (rawBrandTitle.indexOf('se-grad-text') === -1) {
        brandTitleHtml = '<span class="se-grad-text se-grad-text--hero">' + rawBrandTitle + '</span>';
      }
    }

    var brandHtml = (brandImg || brandTitle)
      ? '<div class="th-brand">' +
        (brandImg ? '<img src="' + esc(brandImg) + '" alt="Logo Sekolah" class="th-brand-img">' : '') +
        (brandTitle ? '<div><h1 class="th-brand-title">' + brandTitleHtml + '</h1>' + (brandCredit ? '<div class="th-brand-credit">' + esc(brandCredit) + '</div>' : '') + '</div>' : '') +
        '</div>'
      : '';

    var pillsHtml = (opts.showPills !== false && pills.length > 1)
      ? '<div class="th-pills" role="tablist" aria-label="Pilih sorotan fitur">' + pills.map(function (lb, idx) {
        var shortTxt = String(lb).length > 34 ? String(lb).slice(0, 32).trim() + '…' : String(lb);
        return '<button type="button" class="th-pill' + (idx === 0 ? ' is-active' : '') + '" data-th-idx="' + idx + '" title="' + esc(lb) + '"><span class="th-pill-dot" aria-hidden="true"></span><span>' + esc(shortTxt) + '</span></button>';
      }).join('') + '</div>'
      : '';

    var checkHtml = featureCards.length
      ? '<div class="se-magic-grid">' + featureCards.map(function (fc, idx) {
        return magicCard({
          index: idx,
          icon: fc.icon || 'circle-check',
          title: fc.title || '',
          desc: fc.desc || '',
          duration: fc.duration,
          interactive: !!(typeof opts.onFeatureClick === 'function' || phrases.length > 1)
        });
      }).join('') + '</div>'
      : (checklist.length
        ? '<div class="th-checklist">' + checklist.map(function (t) {
          return '<div class="th-check-row">' + ico('circle-check', 16) + '<span>' + esc(t) + '</span></div>';
        }).join('') + '</div>'
        : '');

    var sectionHtml =
      '<section class="th-hero' + variantCls + '" aria-label="Sorotan Fitur Utama">' +
        '<div class="th-hero-glow" aria-hidden="true"></div>' +
        '<div class="th-hero-glow2" aria-hidden="true"></div>' +
        '<div class="th-hero-grid" aria-hidden="true"></div>' +
        '<div class="th-hero-inner">' +
          brandHtml +
          (eyebrow ? '<div class="th-eyebrow"><span class="th-live-dot" aria-hidden="true"></span><span>' + esc(eyebrow) + '</span></div>' : '') +
          '<h2 class="th-headline">' +
            (prefix ? '<span class="th-prefix">' + esc(prefix) + ' </span>' : '') +
            '<span class="th-typing-wrap"><span class="th-text se-grad-text se-grad-text--typing" aria-live="polite"></span><span class="th-caret" aria-hidden="true"></span></span>' +
          '</h2>' +
          (subtitle ? '<p class="th-sub">' + esc(subtitle) + '</p>' : '') +
          pillsHtml +
          actionsHtml +
          checkHtml +
        '</div>' +
      '</section>';

    container.innerHTML = useMagicBanner
      ? '<div class="se-magic-border se-magic-border--banner">' + sectionHtml + '</div>'
      : sectionHtml;

    hydrateIcons(container);

    var textEl = container.querySelector('.th-text');
    var caretEl = container.querySelector('.th-caret');
    var pillEls = Array.prototype.slice.call(container.querySelectorAll('.th-pill'));
    var reduced = false;
    try { reduced = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
    var typeMs = Number(opts.typeMs) || (reduced ? 62 : 44);
    var deleteMs = Number(opts.deleteMs) || (reduced ? 30 : 22);
    var holdMs = Number(opts.holdMs) || 2200;
    var pauseBetweenMs = Number(opts.pauseBetweenMs) || 280;

    var pIdx = 0, cIdx = 0, deleting = false, timer = null, destroyed = false, spotCleanup = null;

    function syncPills() {
      for (var i = 0; i < pillEls.length; i++) {
        pillEls[i].classList.toggle('is-active', i === pIdx);
      }
      var featEls = container.querySelectorAll('.se-feat-card[data-magic-idx]');
      for (var j = 0; j < featEls.length; j++) {
        featEls[j].classList.toggle('is-active', j === pIdx);
      }
    }

    function stop() {
      destroyed = true;
      if (timer) { clearTimeout(timer); timer = null; }
      if (spotCleanup) { spotCleanup(); spotCleanup = null; }
    }

    function schedule(fn, delay) {
      if (destroyed) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        timer = null;
        if (destroyed || !container.isConnected) { stop(); return; }
        fn();
      }, delay);
    }

    function renderStep() {
      if (destroyed || !textEl) return;
      var full = String(phrases[pIdx] || '');

      if (!deleting) {
        cIdx++;
        textEl.textContent = full.slice(0, cIdx);
        if (caretEl) caretEl.classList.toggle('is-typing', cIdx < full.length);
        syncPills();
        if (cIdx >= full.length) {
          deleting = true;
          schedule(renderStep, holdMs);
        } else {
          schedule(renderStep, typeMs);
        }
      } else {
        cIdx--;
        textEl.textContent = full.slice(0, Math.max(0, cIdx));
        if (caretEl) caretEl.classList.add('is-typing');
        if (cIdx <= 0) {
          deleting = false;
          cIdx = 0;
          pIdx = (pIdx + 1) % phrases.length;
          syncPills();
          schedule(renderStep, pauseBetweenMs);
        } else {
          schedule(renderStep, deleteMs);
        }
      }
    }

    function jumpTo(idx) {
      if (destroyed) return;
      pIdx = ((Number(idx) || 0) % phrases.length + phrases.length) % phrases.length;
      cIdx = 0;
      deleting = false;
      syncPills();
      if (timer) { clearTimeout(timer); timer = null; }
      renderStep();
    }

    for (var k = 0; k < pillEls.length; k++) {
      pillEls[k].onclick = function (ev) {
        var idx = Number(ev.currentTarget.getAttribute('data-th-idx'));
        if (!isNaN(idx)) jumpTo(idx);
      };
    }

    if (opts.actions && typeof opts.onAction === 'function') {
      container.addEventListener('click', function (ev) {
        var btn = ev.target.closest('[data-go]');
        if (btn) opts.onAction(btn.getAttribute('data-go'), btn);
      });
    }

    if (featureCards.length) {
      spotCleanup = bindSpotlight(container, '.se-magic-inner');
      var activateFeat = function (cardEl) {
        var idx = Number(cardEl.getAttribute('data-magic-idx'));
        if (isNaN(idx)) return;
        jumpTo(idx % phrases.length);
        if (typeof opts.onFeatureClick === 'function') opts.onFeatureClick(featureCards[idx], idx);
      };
      container.addEventListener('click', function (ev) {
        var card = ev.target && ev.target.closest ? ev.target.closest('.se-feat-card[data-magic-idx]') : null;
        if (card) activateFeat(card);
      });
      container.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        var card = ev.target && ev.target.closest ? ev.target.closest('.se-feat-card[data-magic-idx]') : null;
        if (card) { ev.preventDefault(); activateFeat(card); }
      });
    }

    // Mulai ketik segera dari karakter pertama (awal tampil teks ringkas agar tidak kosong sebelum ketik pertama)
    if (textEl) textEl.textContent = '';
    syncPills();
    renderStep();

    return { destroy: stop, jumpTo: jumpTo };
  }

  global.SEUi = {
    ico: ico,
    hydrateIcons: hydrateIcons,
    esc: esc,
    nl2br: nl2br,
    fmtDate: fmtDate,
    fmtDT: fmtDT,
    getCredit: getCredit,
    computeAvatarInitials: computeAvatarInitials,
    printStamp: printStamp,
    stampPdfFooter: stampPdfFooter,
    toast: toast,
    busy: busy,
    pageHead: pageHead,
    modal: modal,
    confirmBox: confirmBox,
    isStandalone: isStandalone,
    isIOS: isIOS,
    canInstallPrompt: function () { return !!deferredPrompt; },
    promptInstall: promptInstall,
    pwaInstallCard: pwaInstallCard,
    PORTALS: PORTALS,
    calendarGrid1M: calendarGrid1M,
    defaultPartners: defaultPartners,
    logoSlider: logoSlider,
    bindSpotlight: bindSpotlight,
    magicCard: magicCard,
    typingHeroBanner: typingHeroBanner,
    mountWhatsAppCta: mountWhatsAppCta,
    setWhatsAppVisible: setWhatsAppVisible
  };
})(window);
