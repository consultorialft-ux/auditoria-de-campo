/* Auditor de Campo — app de auditorías de visita (offline, PWA) */
(() => {
'use strict';
const APP_VERSION = '1.4.0';

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const parseYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fmtDate = s => { if (!s) return '—'; const [y, m, d] = s.split('-').map(Number); return `${d} ${MES[m - 1]} ${y}`; };
const hm = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const nowHM = () => hm(Date.now());
const aTime = a => a.time || (a.createdAt ? hm(a.createdAt) : '');
const fmtDT = a => fmtDate(a.date) + (aTime(a) ? ', ' + aTime(a) : '');
const fmtTs = ts => { const d = new Date(ts); return `${fmtDate(ymd(d))}, ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fmtSize = b => !b ? '0 KB' : b > 1073741824 ? (b / 1073741824).toFixed(1).replace('.', ',') + ' GB' : b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SEV = [
  { k: 'alta', l: 'Alta', rgb: [214, 69, 49] },
  { k: 'media', l: 'Media', rgb: [224, 160, 27] },
  { k: 'baja', l: 'Baja', rgb: [47, 158, 91] },
  { k: 'desconocida', l: 'Desconocida', rgb: [138, 151, 166] }
];
const SEVL = Object.fromEntries(SEV.map(s => [s.k, s]));
const TYPES = {
  recorrido: { l: 'Recorrido de sitio', tag: 'Rápido y simple', d: 'Registrá observaciones, fotos y notas mientras recorrés el lugar.', ico: 'walk', c: 't1' },
  rutina: { l: 'Inspección de rutina', tag: 'Repetible', d: 'Controles periódicos con checklist: diarios, semanales o mensuales.', ico: 'cal', c: 't2' },
  equipos: { l: 'Inspección de equipos', tag: 'Por equipo', d: 'Varios equipos con el mismo checklist: extintores, tableros, aires, sanitarios.', ico: 'gear', c: 't3' }
};
const RES = { cumple: 'Cumple', no_cumple: 'No cumple', na: 'N/A' };
const ACCENTS = ['#0d766e', '#2563eb', '#4f46e5', '#b4233c', '#c2560c', '#15803d', '#374151'];

const ICO = {
  home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="m10 21 2-6 3 3v3M8 12l2-4 4 1 2 3 3 1M12 9l-1 6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  filter: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  warn: '<path d="M12 3 2 20h20zM12 10v4.5M12 17.5v.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2"/>',
  building: '<path d="M4 21V5l8-2v18M12 8l8 2v11M3 21h18M7.5 8v.5M7.5 12v.5M7.5 16v.5M16 13v.5M16 17v.5"/>',
  save: '<path d="M12 3v12M7 10l5 5 5-5M4 17v3h16v-3"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 1-1 1.7v.5M12 17v.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  pdf: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  dots: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>'
};
const ic = (n, extra = '') => `<svg viewBox="0 0 24 24" ${extra}>${ICO[n] || ''}</svg>`;

/* ---------- base de datos (IndexedDB) ---------- */
const STORES = ['audits', 'photos', 'sites', 'templates', 'reports', 'meta'];
let dbp;
const db = () => dbp || (dbp = new Promise((res, rej) => {
  const r = indexedDB.open('auditor-campo', 1);
  r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
}));
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode); let out;
    const r = fn(t.objectStore(store));
    if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
const dbAll = s => tx(s, 'readonly', st => st.getAll());
const dbGet = (s, id) => tx(s, 'readonly', st => st.get(id));
const dbPut = (s, o) => tx(s, 'readwrite', st => st.put(o));
const dbDel = (s, id) => tx(s, 'readwrite', st => st.delete(id));
const dbClear = s => tx(s, 'readwrite', st => st.clear());

/* ---------- estado ---------- */
const DEF = {
  id: 'settings', name: '', role: '', org: '', phone: '', email: '', signature: '', sigW: 0, sigH: 0, logo: '', logoW: 0, logoH: 0,
  theme: 'sistema', accent: '#0d766e', photoQuality: 'media', pinHash: '', lastBackup: 0, sampleDismissed: false, tipsOff: [], seeded: false
};
const S = {
  audits: [], sites: [], templates: [], reports: [], set: { ...DEF }, photos: new Map(),
  ui: { filter: 'todas', q: '', search: false, adv: { tipo: '', sitio: '', desde: '', hasta: '' }, wiz: null, tab: {}, open: {}, rep: null },
  draft: null
};

const saveTimers = {};
function saveAudit(a, now) {
  a.updatedAt = Date.now();
  clearTimeout(saveTimers[a.id]);
  const run = () => dbPut('audits', a).catch(err => toast('Error al guardar: ' + err.message));
  if (now) return run();
  saveTimers[a.id] = setTimeout(run, 350);
}
let setTimer;
function saveSettings() { clearTimeout(setTimer); setTimer = setTimeout(() => dbPut('meta', S.set), 250); }
const saveTpl = t => dbPut('templates', t);
const saveSite = s => dbPut('sites', s);

async function getPhoto(id) {
  if (S.photos.has(id)) return S.photos.get(id);
  const p = await dbGet('photos', id);
  if (p) S.photos.set(id, p);
  return p;
}
async function delPhotos(ids) { for (const id of ids || []) { S.photos.delete(id); await dbDel('photos', id); } }

function loadImgEl(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const im = new Image();
    im.onload = () => { res(im); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    im.onerror = () => rej(new Error('No se pudo leer la imagen'));
    im.src = url;
  });
}
async function fileToPhoto(file) {
  const max = { baja: 900, media: 1400, alta: 2000 }[S.set.photoQuality] || 1400;
  const img = await loadImgEl(file);
  let w = img.naturalWidth, h = img.naturalHeight; const k = Math.min(1, max / Math.max(w, h));
  w = Math.round(w * k); h = Math.round(h * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
  const p = { id: uid(), data: c.toDataURL('image/jpeg', 0.8), w, h, createdAt: Date.now() };
  await dbPut('photos', p); S.photos.set(p.id, p);
  return p.id;
}

/* ---------- datos iniciales ---------- */
const TPL_DEFAULT = [
  { name: 'Inspección general de seguridad', items: ['Salidas de emergencia libres y señalizadas', 'Extintores accesibles, señalizados y con carga vigente', 'Iluminación adecuada en áreas de trabajo y pasillos', 'Orden y limpieza general', 'Tableros eléctricos cerrados y señalizados', 'Botiquín de primeros auxilios completo', 'Uso correcto de EPP por el personal', 'Pisos sin riesgo de resbalones o tropiezos', 'Productos químicos rotulados y almacenados correctamente', 'Plan de evacuación visible'] },
  { name: 'Extintores', items: ['Precinto de seguridad intacto', 'Manómetro en zona verde', 'Fecha de recarga vigente', 'Señalización visible', 'Acceso libre de obstáculos', 'Manguera y boquilla en buen estado', 'Altura de montaje correcta'] },
  { name: 'Limpieza e higiene de sanitarios', items: ['Pisos limpios y secos', 'Inodoros y lavatorios limpios', 'Jabón disponible', 'Papel higiénico y toallas disponibles', 'Cestos con tapa y vaciados', 'Ventilación adecuada', 'Sin pérdidas de agua'] },
  { name: 'Equipos de aire acondicionado', items: ['Filtros limpios', 'Sin ruidos anormales', 'Drenaje sin pérdidas', 'Temperatura de salida adecuada', 'Conexiones eléctricas seguras', 'Etiqueta de último mantenimiento'] }
];

function samplePhoto(kind) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 900; const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 900); grd.addColorStop(0, '#c9d3d1'); grd.addColorStop(.62, '#aab6b3'); grd.addColorStop(.62, '#7d8784'); grd.addColorStop(1, '#5d6664');
  g.fillStyle = grd; g.fillRect(0, 0, 1200, 900);
  if (kind === 'puerta') {
    g.fillStyle = '#2e7d4f'; g.fillRect(470, 150, 300, 420); g.fillStyle = '#e9efe9'; g.fillRect(500, 180, 240, 380);
    g.fillStyle = '#2e7d4f'; g.fillRect(520, 90, 200, 50); g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.fillText('SALIDA', 560, 128);
    g.fillStyle = '#b68a52'; [[380, 400, 230, 190], [560, 430, 220, 160], [460, 290, 200, 130]].forEach(([x, y, w, h]) => { g.fillRect(x, y, w, h); g.strokeStyle = '#8b6638'; g.lineWidth = 6; g.strokeRect(x, y, w, h); });
  } else if (kind === 'tablero') {
    g.fillStyle = '#9aa3a6'; g.fillRect(420, 140, 360, 480); g.fillStyle = '#3c4245'; g.fillRect(450, 170, 300, 420);
    ['#d64531', '#e0a01b', '#2563eb', '#111', '#2f9e5b'].forEach((col, i) => { g.strokeStyle = col; g.lineWidth = 10; g.beginPath(); g.moveTo(480 + i * 55, 200); g.bezierCurveTo(500 + i * 40, 420, 380 + i * 60, 560, 420 + i * 70, 760); g.stroke(); });
    g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(870, 200); g.lineTo(960, 360); g.lineTo(780, 360); g.closePath(); g.fill();
  } else {
    g.fillStyle = '#c62f2f'; g.beginPath(); if (g.roundRect) g.roundRect(520, 220, 150, 400, 40); else g.rect(520, 220, 150, 400); g.fill(); g.fillStyle = '#222'; g.fillRect(560, 170, 70, 60);
    g.beginPath(); g.arc(595, 330, 40, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#333'; g.lineWidth = 4; g.stroke();
    g.strokeStyle = '#d64531'; g.lineWidth = 6; g.beginPath(); g.moveTo(595, 330); g.lineTo(565, 310); g.stroke();
    g.fillStyle = '#fff'; g.fillRect(540, 420, 110, 80); g.fillStyle = '#222'; g.font = 'bold 22px sans-serif'; g.fillText('VENCE', 560, 455); g.fillText('08/26', 563, 485);
  }
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 830, 1200, 70); g.fillStyle = '#fff'; g.font = '30px sans-serif'; g.fillText('Foto de ejemplo', 30, 876);
  return { id: uid(), data: c.toDataURL('image/jpeg', 0.8), w: 1200, h: 900, createdAt: Date.now() };
}

async function seed() {
  for (const t of TPL_DEFAULT) {
    const tpl = { id: uid(), name: t.name, items: t.items.map(x => ({ id: uid(), text: x })), createdAt: Date.now() };
    S.templates.push(tpl); await saveTpl(tpl);
  }
  const site = { id: uid(), name: 'Distribuidora Central S.A.', address: 'Av. Principal 1234', city: 'Asunción', contact: 'Encargado de planta', phone: '', sample: true };
  S.sites.push(site); await saveSite(site);
  const ph = ['puerta', 'tablero', 'extintor'].map(samplePhoto);
  for (const p of ph) { await dbPut('photos', p); S.photos.set(p.id, p); }
  const t = today();
  const f = (title, severity, description, location, action, responsible, due, photos = []) =>
    ({ id: uid(), title, severity, description, location, action, responsible, due, photos, state: 'abierto', createdAt: Date.now() });
  const a = {
    id: uid(), sample: true, type: 'recorrido', title: 'Recorrido de sitio, Distribuidora Central S.A.', siteId: site.id, siteName: site.name,
    date: t, auditor: 'Auditor de ejemplo', status: 'completada', checklist: [], equipment: [], includeSignature: false,
    notes: 'Recorrido general por depósito, pasillo de carga y oficinas. Acompañó el encargado de planta.',
    conclusion: 'Se identificaron dos riesgos altos que requieren acción inmediata (salida obstruida y tablero eléctrico expuesto). Se recomienda una nueva visita en 15 días para verificar las correcciones.',
    findings: [
      f('Salida de emergencia obstruida', 'alta', 'Cajas apiladas bloquean la puerta de emergencia del depósito.', 'Depósito, puerta norte', 'Despejar de inmediato y demarcar en el piso la zona que debe quedar libre.', 'Jefe de depósito', addDays(t, 2), [ph[0].id]),
      f('Tablero eléctrico sin tapa', 'alta', 'Tablero secundario con cables expuestos y sin señalización de riesgo eléctrico.', 'Pasillo de carga', 'Colocar la tapa, señalizar y restringir el acceso a personal autorizado.', 'Mantenimiento', addDays(t, 7), [ph[1].id]),
      f('Extintor con carga vencida', 'media', 'Extintor PQS de 10 kg con la fecha de recarga vencida.', 'Oficina administrativa', 'Enviar a recarga y reemplazarlo temporalmente por otro vigente.', 'Encargado de seguridad', addDays(t, 14), [ph[2].id]),
      f('Señalización de evacuación desgastada', 'baja', 'Los carteles de ruta de evacuación están decolorados y cuestan leerse.', 'Pasillo principal', 'Reemplazar los carteles por señalética fotoluminiscente.', 'Administración', addDays(t, 30)),
      f('Mancha de humedad en el techo', 'desconocida', 'El origen está por confirmar; podría ser una filtración de la cubierta.', 'Sala de reuniones', 'Solicitar revisión del techo a un técnico.', 'Mantenimiento', addDays(t, 21))
    ],
    createdAt: Date.now(), updatedAt: Date.now()
  };
  S.audits.push(a); await saveAudit(a, true);
  S.set.seeded = true; await dbPut('meta', S.set);
}

/* ---------- tema ---------- */
function applyTheme() {
  const dark = S.set.theme === 'oscuro' || (S.set.theme === 'sistema' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.setProperty('--accent', S.set.accent);
  $('meta[name=theme-color]').setAttribute('content', dark ? '#0c1312' : S.set.accent);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

/* ---------- toast, hojas y diálogos ---------- */
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
function openSheet(html, { dialog = false, scrimClose = true, onClose } = {}) {
  closeSheet();
  const root = $('#sheet-root');
  root.innerHTML = `<div class="scrim ${dialog ? 'dialog' : ''}"><div class="sheet" role="dialog" aria-modal="true">${dialog ? '' : '<div class="grab"></div>'}${html}</div></div>`;
  const scrim = root.firstElementChild;
  scrim._onClose = onClose;
  if (scrimClose) scrim.addEventListener('click', e => { if (e.target === scrim) closeSheet(); });
  hydrate(root);
  return scrim.firstElementChild;
}
function closeSheet() { const s = $('#sheet-root .scrim'); if (s) { const f = s._onClose; $('#sheet-root').innerHTML = ''; f && f(); } }
function confirmDlg(title, msg, ok = 'Aceptar', danger = false) {
  return new Promise(res => {
    openSheet(`<h3>${esc(title)}</h3><p class="muted">${esc(msg)}</p>
      <div class="row" style="justify-content:flex-end;margin-top:18px"><button class="btn line" data-act="dlgNo">Cancelar</button><button class="btn ${danger ? 'danger' : ''}" data-act="dlgYes">${esc(ok)}</button></div>`,
      { dialog: true, onClose: () => res(S._dlg === true) });
    S._dlg = false;
  });
}
function formDlg(title, fields, ok = 'Guardar') {
  return new Promise(res => {
    const html = fields.map(f => `<label class="f"><span>${esc(f.l)}</span>${f.type === 'textarea' ? `<textarea name="${f.k}">${esc(f.v)}</textarea>` : `<input name="${f.k}" type="${f.type || 'text'}" value="${esc(f.v)}" ${f.ph ? `placeholder="${esc(f.ph)}"` : ''}>`}</label>`).join('');
    const sh = openSheet(`<form id="dlgform"><h3>${esc(title)}</h3>${html}<div class="row" style="justify-content:flex-end;margin-top:18px"><button type="button" class="btn line" data-act="dlgNo">Cancelar</button><button class="btn">${esc(ok)}</button></div></form>`,
      { dialog: true, onClose: () => res(S._dlgv || null) });
    S._dlgv = null;
    const form = $('#dlgform', sh);
    form.addEventListener('submit', e => { e.preventDefault(); S._dlgv = Object.fromEntries(new FormData(form)); closeSheet(); });
    setTimeout(() => form.querySelector('input,textarea')?.focus(), 50);
  });
}

/* ---------- instalación ---------- */
let installEvt = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (['inicio', 'mas'].includes(curRoute())) render(); });
addEventListener('appinstalled', () => { installEvt = null; toast('App instalada'); render(); });
async function doInstall() {
  if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; if (r.outcome === 'accepted') installEvt = null; render(); return; }
  openSheet(`<div class="bar"><h3>Instalar en el celular</h3><button class="icon-btn" data-act="close">${ic('x')}</button></div>${installHelp()}`);
}
const installHelp = () => `
  <div class="card"><h3>Android (Chrome)</h3><ol class="muted" style="padding-left:20px;margin:6px 0 0">
    <li>Abrí este enlace en <b>Chrome</b>.</li><li>Tocá el menú <b>⋮</b> arriba a la derecha.</li>
    <li>Elegí <b>Instalar app</b> o <b>Agregar a la pantalla de inicio</b>.</li><li>Confirmá. El ícono aparece junto a tus otras apps.</li></ol></div>
  <div class="card" style="margin-top:12px"><h3>iPhone (Safari)</h3><ol class="muted" style="padding-left:20px;margin:6px 0 0">
    <li>Abrí este enlace en <b>Safari</b>.</li><li>Tocá el botón <b>Compartir</b> (cuadrado con flecha hacia arriba).</li>
    <li>Elegí <b>Agregar a pantalla de inicio</b> y tocá <b>Agregar</b>.</li></ol></div>
  <p class="muted small">Una vez instalada funciona sin internet. Tus datos se guardan solo en este teléfono: hacé respaldos seguido desde <b>Más › Respaldo</b>.</p>`;

/* ---------- consultas ---------- */
const getAudit = id => S.audits.find(a => a.id === id);
const sevCounts = a => { const c = { alta: 0, media: 0, baja: 0, desconocida: 0 }; for (const f of a.findings || []) c[f.severity] = (c[f.severity] || 0) + 1; return c; };
const allItems = a => a.type === 'equipos' ? (a.equipment || []).flatMap(u => u.checklist) : (a.checklist || []);
function curRoute() { return (location.hash.slice(1) || 'inicio').split('/')[0]; }
const sorted = list => [...list].sort((x, y) => (y.date || '').localeCompare(x.date || '') || y.createdAt - x.createdAt);

/* ---------- componentes ---------- */
function sevBar(a) {
  const c = sevCounts(a), n = a.findings.length;
  if (!n) return `<div class="small muted" style="margin-top:10px">Sin hallazgos</div>`;
  return `<div style="margin-top:10px;font-weight:600">${plural(n, 'hallazgo', 'hallazgos')}</div>
    <div class="sevbar">${SEV.map(s => c[s.k] ? `<i class="s-${s.k}" style="width:${c[s.k] / n * 100}%"></i>` : '').join('')}</div>
    <div class="row wrap" style="gap:4px 14px">${SEV.filter(s => c[s.k]).map(s => `<span class="sev"><i class="s-${s.k}"></i>${c[s.k]} ${s.l}</span>`).join('')}</div>`;
}
const statusBadge = a => a.status === 'completada' ? '<span class="badge b-done">Completada</span>' : '<span class="badge b-prog">En progreso</span>';
function auditCard(a, compact) {
  return `<div class="card tap" data-act="openAudit" data-id="${a.id}">
    <div class="row between" style="align-items:flex-start"><h3>${esc(a.title)}</h3><div class="row" style="gap:6px;flex:none">${a.sample ? '<span class="badge b-sample">Ejemplo</span>' : ''}${statusBadge(a)}</div></div>
    <div class="meta"><span>${ic('pin')}${esc(a.siteName || 'Sin sitio')}</span><span>${ic('clip')}${TYPES[a.type].l}</span><span>${ic('cal')}${fmtDT(a)}</span></div>
    ${compact ? '' : sevBar(a)}</div>`;
}
const top = (title, back, right = '') => `<div class="top"><button class="back" data-act="back" data-to="${back}">${ic('back')}Volver</button><div class="t">${esc(title)}</div>${right}</div>`;
const empty = (ico, t, d, btn = '') => `<div class="empty">${ic(ico)}<h3>${esc(t)}</h3><p>${esc(d)}</p>${btn}</div>`;

/* ---------- vistas ---------- */
const V = {};

V.inicio = () => {
  const h = new Date().getHours();
  const saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const first = (S.set.name || '').trim().split(' ')[0];
  const real = S.audits.filter(a => !a.sample);
  const prog = S.audits.filter(a => a.status !== 'completada').length;
  const days = S.set.lastBackup ? Math.floor((Date.now() - S.set.lastBackup) / 864e5) : null;
  let backup = '';
  if (real.length && (days === null || days >= 7)) backup = `<div class="alert">${ic('warn')}<div class="grow"><b>${days === null ? 'Todavía no hiciste un respaldo' : `Último respaldo hace ${days} días`}</b><div class="small muted">Tus datos están solo en este teléfono.</div></div><button class="btn" data-act="go" data-to="respaldo">Respaldar</button></div>`;
  const install = !isStandalone() ? `<div class="card row" style="margin-top:14px">${ic('phone', 'style="color:var(--accent)"')}<div class="grow"><b>Instalá la app</b><div class="small muted">Usala como cualquier app, incluso sin internet.</div></div><button class="btn sec" data-act="install">Instalar</button></div>` : '';
  const tips = [
    !S.set.name && { k: 'perfil', i: 'edit', t: 'Completá tu perfil', d: 'Tu nombre y firma aparecen en los informes.', b: 'Continuar', to: 'perfil' },
    !S.set.logo && { k: 'logo', i: 'image', t: 'Agregá tu logo', d: 'La portada del informe PDF lleva tu logo.', b: 'Agregar logo', to: 'perfil' },
    { k: 'pdf', i: 'pdf', t: 'Informe por fechas', d: 'Juntá todas las auditorías de un período en un solo PDF.', b: 'Probar', to: 'informes' },
    { k: 'tpl', i: 'list', t: 'Tus propios checklists', d: 'Editá o creá plantillas para tus inspecciones.', b: 'Ver plantillas', to: 'plantillas' }
  ].filter(t => t && !S.set.tipsOff.includes(t.k));
  return `
  <div class="row between"><div class="brand"><img src="icons/icon-192.png" alt=""><div><b>Auditor de Campo</b><span class="small muted">Auditorías de visita</span></div></div>
    <button class="avatar" data-act="go" data-to="perfil" aria-label="Perfil">${S.set.logo ? `<img src="${S.set.logo}" alt="">` : esc((first || 'A')[0].toUpperCase())}</button></div>
  <h1 style="margin-top:22px">${saludo}${first ? ', ' + esc(first) : ''}</h1>
  <div class="muted">Registrá hallazgos sin conexión y exportá cuando quieras.</div>
  ${backup}${install}
  <div class="stats">
    <button class="stat" data-act="goFilter" data-f="todas"><b>${S.audits.length}</b><span>Total</span></button>
    <button class="stat" data-act="goFilter" data-f="en_progreso"><b>${prog}</b><span>En progreso</span></button>
    <button class="stat" data-act="goFilter" data-f="completada"><b>${S.audits.length - prog}</b><span>Completadas</span></button>
  </div>
  <button class="hero" data-act="go" data-to="nueva"><span class="plus">${ic('plus')}</span><span class="grow"><b>Nueva auditoría</b><span>Creala en pocos toques</span></span>${ic('chev')}</button>
  ${!S.set.sampleDismissed && S.audits.some(a => a.sample) ? `<div class="card" style="margin-top:16px;border-color:var(--accent);background:var(--accent-soft)">
    <h3>¿Primera vez? Mirá el ejemplo</h3><p class="muted" style="margin:4px 0 12px">Distribuidora Central S.A. es una auditoría terminada con hallazgos, fotos e informe. Abrila para ver cómo funciona todo.</p>
    <div class="row"><button class="btn" data-act="openSample">Abrir ejemplo</button><button class="btn ghost" data-act="dismissSample">Ahora no</button></div></div>` : ''}
  ${tips.length ? `<h2>Consejos para vos</h2><div class="hscroll">${tips.map(t => `<div class="card tip"><div class="row between">${ic(t.i, 'style="color:var(--accent)"')}<button class="icon-btn" data-act="tipOff" data-k="${t.k}" aria-label="Descartar">${ic('x')}</button></div>
    <b>${t.t}</b><div class="small muted" style="margin:2px 0 10px">${t.d}</div><button class="btn sec" data-act="go" data-to="${t.to}">${t.b}</button></div>`).join('')}</div>` : ''}
  <h2>Accesos rápidos</h2>
  <div class="hscroll">
    <button class="qa" data-act="go" data-to="informes">${ic('pdf')}Informe PDF</button>
    <button class="qa" data-act="go" data-to="plantillas">${ic('list')}Checklists</button>
    <button class="qa" data-act="go" data-to="sitios">${ic('building')}Sitios</button>
    <button class="qa" data-act="go" data-to="personalizar">${ic('palette')}Personalizar</button>
    <button class="qa" data-act="go" data-to="respaldo">${ic('save')}Respaldo</button>
  </div>
  <h2>Recientes</h2>
  ${S.audits.length ? `<div class="list">${sorted(S.audits).slice(0, 3).map(a => auditCard(a, true)).join('')}</div>
    <button class="btn ghost" style="margin-top:8px" data-act="goFilter" data-f="todas">Ver todas las auditorías</button>`
    : empty('clip', 'Sin auditorías todavía', 'Tocá el botón + para crear la primera.')}`;
};

function filteredAudits() {
  const u = S.ui, q = u.q.trim().toLowerCase(), f = u.adv;
  return sorted(S.audits).filter(a =>
    (u.filter === 'todas' || (u.filter === 'completada' ? a.status === 'completada' : a.status !== 'completada')) &&
    (!q || [a.title, a.siteName, a.auditor, TYPES[a.type].l, ...a.findings.map(x => x.title + ' ' + x.description)].join(' ').toLowerCase().includes(q)) &&
    (!f.tipo || a.type === f.tipo) && (!f.sitio || a.siteId === f.sitio) && (!f.desde || a.date >= f.desde) && (!f.hasta || a.date <= f.hasta));
}
const advCount = () => Object.values(S.ui.adv).filter(Boolean).length + (S.ui.filter !== 'todas' ? 1 : 0);

V.auditorias = () => {
  const list = filteredAudits(), n = advCount();
  const prog = S.audits.filter(a => a.status !== 'completada').length;
  const chip = (k, l, c) => `<button class="chip ${S.ui.filter === k ? 'on' : ''}" data-act="chip" data-f="${k}">${S.ui.filter === k ? ic('check') : ''}${l} ${c}</button>`;
  return `<div class="row between"><h1>Auditorías</h1><div class="row" style="gap:0">
      <button class="icon-btn" data-act="toggleSearch" aria-label="Buscar">${ic('search')}</button>
      <button class="icon-btn" data-act="advFilter" aria-label="Filtros">${ic('filter')}${n ? `<span class="dot">${n}</span>` : ''}</button></div></div>
    ${S.ui.search ? `<input type="search" id="q" placeholder="Buscar por título, sitio, hallazgo…" value="${esc(S.ui.q)}" data-in="search" style="margin:8px 0">` : ''}
    <div class="chips" style="margin-top:8px">${chip('todas', 'Todas', S.audits.length)}${chip('en_progreso', 'En progreso', prog)}${chip('completada', 'Completadas', S.audits.length - prog)}</div>
    <div id="alist" class="list">${renderAuditList(list)}</div>`;
};
const renderAuditList = list => list.length ? list.map(a => auditCard(a)).join('')
  : S.audits.length ? empty('clip', 'Ninguna auditoría coincide', 'Probá con otra búsqueda o limpiá los filtros para ver todo.', '<button class="btn" data-act="clearFilters">Limpiar filtros</button>')
    : empty('clip', 'Sin auditorías todavía', 'Creá tu primera auditoría con el botón +.', '<button class="btn" data-act="go" data-to="nueva">Nueva auditoría</button>');

function siteOptions(sel, allLabel) {
  return (allLabel ? `<option value="">${allLabel}</option>` : '') + S.sites.map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
}

V.nueva = () => {
  const w = S.ui.wiz || (S.ui.wiz = { step: 1, type: '', siteId: S.sites.find(s => !s.sample)?.id || '', newSite: !S.sites.some(s => !s.sample), siteName: '', address: '', city: '', title: '', date: today(), time: nowHM(), auditor: S.set.name, templateId: '' });
  if (w.step === 1) return `${top('', 'back')}<h1 style="text-align:center">Nueva auditoría</h1><div class="muted" style="text-align:center">Paso 1 de 2</div>
    <h2>¿Qué vas a hacer hoy?</h2><p class="muted" style="margin-top:-6px">Elegí la opción que mejor se ajusta a tu trabajo.</p>
    <div class="list">${Object.entries(TYPES).map(([k, t]) => `<button class="card type ${t.c} ${w.type === k ? 'on' : ''}" data-act="wizType" data-v="${k}"><span class="ico">${ic(t.ico)}</span><span><span class="badge" style="background:var(--accent-soft);color:var(--accent)">${t.tag}</span><h3 style="margin-top:6px">${t.l}</h3><span class="muted small">${t.d}</span></span></button>`).join('')}</div>`;
  const needTpl = w.type !== 'recorrido';
  if (needTpl && !w.templateId) w.templateId = (w.type === 'equipos' && S.templates.find(t => /extintor/i.test(t.name))?.id) || S.templates[0]?.id || '';
  return `${top('', 'wizBack')}<h1 style="text-align:center">${TYPES[w.type].l}</h1><div class="muted" style="text-align:center">Paso 2 de 2</div>
    <div class="card" style="margin-top:16px">
      <div class="row between"><b>Sitio</b>${S.sites.length ? `<button class="btn ghost" data-act="wizNewSite">${w.newSite ? 'Elegir existente' : '+ Nuevo sitio'}</button>` : ''}</div>
      ${w.newSite || !S.sites.length ? `<label class="f"><span>Nombre del sitio o cliente *</span><input data-in="wiz" data-k="siteName" value="${esc(w.siteName)}" placeholder="Ej.: Supermercado Las Palmas"></label>
        <div class="grid2"><label class="f"><span>Dirección</span><input data-in="wiz" data-k="address" value="${esc(w.address)}"></label><label class="f"><span>Ciudad</span><input data-in="wiz" data-k="city" value="${esc(w.city)}"></label></div>`
      : `<label class="f"><span>Sitio *</span><select data-ch="wizSite">${siteOptions(w.siteId)}</select></label>`}
    </div>
    <div class="card" style="margin-top:12px">
      <label class="f" style="margin-top:0"><span>Título (opcional)</span><input data-in="wiz" data-k="title" value="${esc(w.title)}" placeholder="Se completa solo si lo dejás vacío"></label>
      <div class="grid2"><label class="f"><span>Fecha</span><input type="date" data-in="wiz" data-k="date" value="${w.date}"></label>
      <label class="f"><span>Hora</span><input type="time" data-in="wiz" data-k="time" value="${w.time}"></label></div>
      <label class="f"><span>Auditor</span><input data-in="wiz" data-k="auditor" value="${esc(w.auditor)}" placeholder="Tu nombre"></label>
      ${needTpl ? `<label class="f"><span>Checklist</span><select data-ch="wizTpl">${S.templates.map(t => `<option value="${t.id}" ${t.id === w.templateId ? 'selected' : ''}>${esc(t.name)} (${t.items.length} ítems)</option>`).join('')}</select></label>
        <button class="btn ghost" style="padding:0" data-act="go" data-to="plantillas">Editar plantillas</button>` : ''}
    </div>
    <button class="btn block" style="margin-top:18px" data-act="wizCreate">Crear auditoría</button>`;
};

function checklistItem(it, path) {
  return `<div class="item" data-path="${path}">
    <div style="font-weight:500;margin-bottom:8px">${esc(it.text)}</div>
    <div class="seg">${Object.entries(RES).map(([k, l]) => `<button data-act="res" data-v="${k}" class="${it.result === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <input style="margin-top:8px" placeholder="Comentario (opcional)" value="${esc(it.comment)}" data-in="cmt">
    ${it.result === 'no_cumple' ? (it.findingId && S.draftAudit()?.findings.some(f => f.id === it.findingId)
      ? `<button class="btn ghost" style="padding:0;margin-top:4px" data-act="editFinding" data-id="${it.findingId}">${ic('check')}Hallazgo registrado, ver</button>`
      : `<button class="btn ghost" style="padding:0;margin-top:4px" data-act="itemFinding">${ic('plus')}Registrar como hallazgo</button>`) : ''}
  </div>`;
}
function checkProgress(items) {
  const done = items.filter(i => i.result).length, bad = items.filter(i => i.result === 'no_cumple').length;
  return `<div class="row between small"><span>${done} de ${items.length} respondidos</span>${bad ? `<span style="color:var(--bad);font-weight:600">${plural(bad, 'no cumple', 'no cumplen')}</span>` : ''}</div>
    <div class="progress" style="margin:6px 0 4px"><i style="width:${items.length ? done / items.length * 100 : 0}%"></i></div>`;
}

V.auditoria = id => {
  const a = getAudit(id);
  if (!a) return `${top('', 'auditorias')}${empty('clip', 'No encontramos esta auditoría', 'Puede que haya sido eliminada.')}`;
  S.draftAudit = () => a;
  const tabs = [['hallazgos', `Hallazgos (${a.findings.length})`]];
  if (a.type === 'rutina') tabs.push(['checklist', `Checklist`]);
  if (a.type === 'equipos') tabs.push(['equipos', `Equipos (${a.equipment.length})`]);
  tabs.push(['datos', 'Datos y notas']);
  const tab = S.ui.tab[id] && tabs.some(t => t[0] === S.ui.tab[id]) ? S.ui.tab[id] : 'hallazgos';
  let body = '';
  if (tab === 'hallazgos') {
    const order = { alta: 0, media: 1, baja: 2, desconocida: 3 };
    const fs = [...a.findings].sort((x, y) => order[x.severity] - order[y.severity]);
    body = `<button class="btn block" data-act="newFinding">${ic('plus')}Agregar hallazgo</button>
      <div class="list" style="margin-top:12px">${fs.length ? fs.map(f => `<div class="card tap finding sevline ${f.severity}" data-act="editFinding" data-id="${f.id}">
        ${f.photos[0] ? `<img class="th" data-ph="${f.photos[0]}" alt="">` : `<span class="th">${ic('image')}</span>`}
        <div class="grow"><div class="row between" style="align-items:flex-start"><b>${esc(f.title || 'Sin título')}</b><span class="sev"><i class="s-${f.severity}"></i>${SEVL[f.severity].l}</span></div>
        ${f.location ? `<div class="small muted">${ic('pin', 'style="width:14px;height:14px;vertical-align:-2px"')} ${esc(f.location)}</div>` : ''}
        <div class="small muted" style="margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(f.description)}</div>
        <div class="small muted" style="margin-top:4px">${plural(f.photos.length, 'foto', 'fotos')}${f.state === 'cerrado' ? ' · Cerrado' : ''}${f.due ? ' · Plazo ' + fmtDate(f.due) : ''}</div></div></div>`).join('')
        : empty('warn', 'Sin hallazgos', 'Agregá observaciones con fotos y notas a medida que recorrés el sitio.')}</div>`;
  } else if (tab === 'checklist') {
    body = `<div class="card">${checkProgress(a.checklist)}</div><div class="card" style="margin-top:12px;padding-top:4px;padding-bottom:4px">${a.checklist.map(it => checklistItem(it, 'c:' + it.id)).join('') || '<p class="muted">Este checklist no tiene ítems.</p>'}</div>`;
  } else if (tab === 'equipos') {
    body = `<button class="btn block" data-act="addUnit">${ic('plus')}Agregar equipo</button>
      <div class="list" style="margin-top:12px">${a.equipment.map(u => {
        const open = S.ui.open[u.id]; const bad = u.checklist.filter(i => i.result === 'no_cumple').length; const done = u.checklist.filter(i => i.result).length;
        return `<div class="card"><div class="row between tap" data-act="toggleUnit" data-id="${u.id}" style="cursor:pointer"><div><b>${esc(u.name)}</b><div class="small muted">${esc(u.location || 'Sin ubicación')} · ${done}/${u.checklist.length}${bad ? ` · <span style="color:var(--bad)">${bad} no cumple</span>` : ''}</div></div>${ic(open ? 'up' : 'down')}</div>
          ${open ? `<div style="margin-top:6px">${checkProgress(u.checklist)}${u.checklist.map(it => checklistItem(it, `e:${u.id}:${it.id}`)).join('')}
          <div class="row" style="margin-top:10px"><button class="btn line" data-act="editUnit" data-id="${u.id}">${ic('edit')}Editar</button><button class="btn danger" data-act="delUnit" data-id="${u.id}">${ic('trash')}Quitar</button></div></div>` : ''}</div>`;
      }).join('') || empty('gear', 'Sin equipos', 'Agregá cada equipo que inspecciones (por ejemplo: Extintor 01, Depósito).')}</div>`;
  } else {
    body = `<div class="card">
      <label class="f" style="margin-top:0"><span>Título</span><input data-in="af" data-k="title" value="${esc(a.title)}"></label>
      <label class="f"><span>Sitio</span><select data-ch="afSite">${siteOptions(a.siteId)}</select></label>
      <div class="grid2"><label class="f"><span>Fecha</span><input type="date" data-in="af" data-k="date" value="${a.date}"></label>
      <label class="f"><span>Hora</span><input type="time" data-in="af" data-k="time" value="${aTime(a)}"></label></div>
      <label class="f"><span>Auditor</span><input data-in="af" data-k="auditor" value="${esc(a.auditor)}"></label>
      <label class="f"><span>Estado</span></label><div class="seg"><button class="plain ${a.status !== 'completada' ? 'on' : ''}" data-act="setStatus" data-v="en_progreso">En progreso</button><button class="plain ${a.status === 'completada' ? 'on' : ''}" data-act="setStatus" data-v="completada">Completada</button></div>
      </div>
      <div class="card" style="margin-top:12px">
      <label class="f" style="margin-top:0"><span>Notas generales de la visita</span><textarea data-in="af" data-k="notes" placeholder="Quién acompañó, áreas recorridas, contexto…">${esc(a.notes)}</textarea></label>
      <label class="f"><span>Conclusión y recomendaciones</span><textarea data-in="af" data-k="conclusion">${esc(a.conclusion)}</textarea></label>
      <div class="switch"><span>Incluir mi firma en el informe${S.set.signature ? '' : ' <span class="small muted">(primero cargala en Perfil)</span>'}</span><input type="checkbox" data-ch="afSig" ${a.includeSignature ? 'checked' : ''}></div>
      </div>`;
  }
  return `${top('', 'auditorias', `<button class="icon-btn" data-act="auditMenu" aria-label="Opciones">${ic('dots')}</button>`)}
    <div class="row wrap" style="gap:6px">${a.sample ? '<span class="badge b-sample">Ejemplo</span>' : ''}${statusBadge(a)}</div>
    <h1>${esc(a.title)}</h1>
    <div class="meta"><span>${ic('pin')}${esc(a.siteName || 'Sin sitio')}</span><span>${ic('clip')}${TYPES[a.type].l}</span><span>${ic('cal')}${fmtDT(a)}</span>${a.auditor ? `<span>${ic('user')}${esc(a.auditor)}</span>` : ''}</div>
    ${sevBar(a)}
    <div class="row" style="margin-top:14px">
      ${a.status === 'completada' ? `<button class="btn line grow" data-act="setStatus" data-v="en_progreso">${ic('refresh')}Reabrir</button>` : `<button class="btn sec grow" data-act="setStatus" data-v="completada">${ic('check')}Completar</button>`}
      <button class="btn grow" data-act="auditPdf">${ic('pdf')}Informe PDF</button></div>
    <div class="tabs">${tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-act="tab" data-v="${k}">${l}</button>`).join('')}</div>
    ${body}`;
};

function presetRange(p) {
  const t = new Date(), d = ymd(t);
  if (p === 'hoy') return [d, d];
  if (p === 'semana') { const s = new Date(t); s.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return [ymd(s), d]; }
  if (p === 'mes') return [ymd(new Date(t.getFullYear(), t.getMonth(), 1)), d];
  if (p === 'mesant') return [ymd(new Date(t.getFullYear(), t.getMonth() - 1, 1)), ymd(new Date(t.getFullYear(), t.getMonth(), 0))];
  if (p === '30') return [addDays(d, -29), d];
  if (p === 'anio') return [ymd(new Date(t.getFullYear(), 0, 1)), d];
  if (p === 'todo') { const ds = S.audits.map(a => a.date).sort(); return [ds[0] || d, ds[ds.length - 1] || d]; }
  return null;
}
function repAudits() {
  const r = S.ui.rep;
  return S.audits.filter(a => a.date >= r.from && a.date <= r.to && (r.sample || !a.sample) && (!r.estado || (r.estado === 'completada' ? a.status === 'completada' : a.status !== 'completada')) && (!r.sitio || a.siteId === r.sitio) && (!r.tipo || a.type === r.tipo))
    .sort((x, y) => x.date.localeCompare(y.date) || x.createdAt - y.createdAt);
}

V.informes = () => {
  if (!S.ui.rep) { const [from, to] = presetRange('mes'); S.ui.rep = { preset: 'mes', from, to, estado: '', sitio: '', tipo: '', photos: true, checklist: true, sample: !S.audits.some(a => !a.sample) }; }
  const r = S.ui.rep, list = repAudits();
  const fc = list.reduce((c, a) => { const s = sevCounts(a); for (const k in s) c[k] += s[k]; return c; }, { alta: 0, media: 0, baja: 0, desconocida: 0 });
  const nf = Object.values(fc).reduce((x, y) => x + y, 0);
  const pr = [['hoy', 'Hoy'], ['semana', 'Esta semana'], ['mes', 'Este mes'], ['mesant', 'Mes anterior'], ['30', 'Últimos 30 días'], ['anio', 'Este año'], ['todo', 'Todo']];
  const reps = [...S.reports].sort((x, y) => y.createdAt - x.createdAt);
  return `<h1>Informes</h1><div class="muted">Juntá en un solo PDF todas las auditorías del período que elijas, con hallazgos y fotos.</div>
  <div class="card" style="margin-top:16px">
    <b>Período</b>
    <div class="chips" style="margin-top:8px">${pr.map(([k, l]) => `<button class="chip ${r.preset === k ? 'on' : ''}" data-act="preset" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="grid2"><label class="f" style="margin-top:4px"><span>Desde</span><input type="date" data-ch="rep" data-k="from" value="${r.from}"></label>
    <label class="f" style="margin-top:4px"><span>Hasta</span><input type="date" data-ch="rep" data-k="to" value="${r.to}"></label></div>
    <div class="grid2"><label class="f"><span>Estado</span><select data-ch="rep" data-k="estado"><option value="">Todas</option><option value="completada" ${r.estado === 'completada' ? 'selected' : ''}>Completadas</option><option value="en_progreso" ${r.estado === 'en_progreso' ? 'selected' : ''}>En progreso</option></select></label>
    <label class="f"><span>Tipo</span><select data-ch="rep" data-k="tipo"><option value="">Todos</option>${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${r.tipo === k ? 'selected' : ''}>${t.l}</option>`).join('')}</select></label></div>
    <label class="f"><span>Sitio</span><select data-ch="rep" data-k="sitio">${siteOptions(r.sitio, 'Todos los sitios')}</select></label>
    <div style="margin-top:8px">
      <div class="switch"><span>Incluir fotos</span><input type="checkbox" data-ch="rep" data-k="photos" ${r.photos ? 'checked' : ''}></div>
      <div class="switch"><span>Incluir checklists y equipos</span><input type="checkbox" data-ch="rep" data-k="checklist" ${r.checklist ? 'checked' : ''}></div>
      <div class="switch"><span>Incluir la auditoría de ejemplo</span><input type="checkbox" data-ch="rep" data-k="sample" ${r.sample ? 'checked' : ''}></div>
    </div>
    <div class="card" style="margin-top:12px;background:var(--field);box-shadow:none">
      <b>${plural(list.length, 'auditoría', 'auditorías')} · ${plural(nf, 'hallazgo', 'hallazgos')}</b>
      <div class="small muted">${fmtDate(r.from)} al ${fmtDate(r.to)}</div>
      ${nf ? `<div class="row wrap" style="gap:4px 14px;margin-top:6px">${SEV.filter(s => fc[s.k]).map(s => `<span class="sev"><i class="s-${s.k}"></i>${fc[s.k]} ${s.l}</span>`).join('')}</div>` : ''}
    </div>
    <button class="btn block" style="margin-top:14px" data-act="genReport" ${list.length ? '' : 'disabled'}>${ic('pdf')}Generar PDF</button>
  </div>
  <h2>Informes generados</h2>
  ${reps.length ? `<div class="list">${reps.map(x => `<div class="card"><div class="row" style="align-items:flex-start">${ic('pdf', 'style="color:var(--accent)"')}<div class="grow"><b>${esc(x.name)}</b>
      <div class="small muted">${plural(x.count, 'auditoría', 'auditorías')} · ${plural(x.findings, 'hallazgo', 'hallazgos')} · ${fmtSize(x.size)}</div><div class="small muted">Generado el ${fmtTs(x.createdAt)}</div></div></div>
      <div class="row wrap" style="margin-top:10px"><button class="btn grow" data-act="repOpen" data-id="${x.id}">${ic('pdf')}Abrir</button><button class="btn sec grow" data-act="repShare" data-id="${x.id}">${ic('share')}Compartir</button><button class="btn line grow" data-act="repDown" data-id="${x.id}">${ic('save')}Descargar</button><button class="icon-btn" data-act="repDel" data-id="${x.id}" aria-label="Eliminar">${ic('trash')}</button></div></div>`).join('')}</div>`
    : empty('save', 'Todavía no generaste informes', 'Los PDF que generes quedan guardados acá para compartirlos de nuevo.')}`;
};

V.mas = () => {
  const m = (to, i, t, d, extra = '') => `<div class="card" data-act="go" data-to="${to}">${ic(i)}<div class="grow"><b>${t}</b><div class="small muted">${d}</div></div>${extra || ic('chev')}</div>`;
  return `<h1>Más</h1><div class="menu" style="margin-top:14px">
    ${m('perfil', 'user', 'Perfil', 'Tu nombre, organización, logo y firma')}
    ${m('personalizar', 'palette', 'Personalizar', 'Tema, color y calidad de las fotos')}
    ${m('plantillas', 'list', 'Plantillas de checklist', 'Crear, duplicar, renombrar o editar')}
    ${m('sitios', 'building', 'Sitios', 'Dirección, ciudad y contacto de cada sitio')}
    ${m('respaldo', 'save', 'Respaldo y restauración', 'Guardá una copia o restaurá desde un archivo')}
    ${m('almacenamiento', 'save', 'Almacenamiento', 'Espacio usado y reservar más lugar')}
    ${m('bloqueo', 'lock', 'Bloqueo con PIN', S.set.pinHash ? 'Activado' : 'Pedir un PIN para abrir la app')}
    </div><div class="section-label">Ayuda</div><div class="menu">
    ${!isStandalone() ? `<div class="card" data-act="install">${ic('phone')}<div class="grow"><b>Instalar en el celular</b><div class="small muted">Agregar a la pantalla de inicio</div></div>${ic('chev')}</div>` : ''}
    ${m('ayuda', 'help', 'Cómo se usa', 'Registrar, organizar, informar y exportar')}
    ${m('acerca', 'info', 'Acerca de y privacidad', 'Versión y qué pasa con tus datos')}
    <div class="card" data-act="checkUpdate">${ic('refresh')}<div class="grow"><b>Actualizar la app</b><div class="small muted">Versión ${APP_VERSION}. Descarga la última versión</div></div></div>
    <div class="card" data-act="logout">${ic('lock')}<div class="grow"><b>Cerrar sesión</b><div class="small muted">Vuelve a pedir el código de activación</div></div></div>
    <div class="card" data-act="tipsOn">${ic('spark')}<div class="grow"><b>Mostrar consejos de nuevo</b><div class="small muted">Vuelve a mostrar los consejos del inicio</div></div></div>
    </div>`;
};

V.perfil = () => `${top('Perfil', 'mas')}
  <div class="card">
    <label class="f" style="margin-top:0"><span>Nombre y apellido</span><input data-in="set" data-k="name" value="${esc(S.set.name)}"></label>
    <label class="f"><span>Cargo</span><input data-in="set" data-k="role" value="${esc(S.set.role)}" placeholder="Ej.: Auditor de seguridad"></label>
    <label class="f"><span>Organización</span><input data-in="set" data-k="org" value="${esc(S.set.org)}"></label>
    <div class="grid2"><label class="f"><span>Teléfono</span><input type="tel" data-in="set" data-k="phone" value="${esc(S.set.phone)}"></label>
    <label class="f"><span>Correo</span><input type="email" data-in="set" data-k="email" value="${esc(S.set.email)}"></label></div>
    <p class="small muted" style="margin-bottom:0">Se guarda automáticamente.</p>
  </div>
  <h2>Logo para los informes</h2>
  <div class="card row">${S.set.logo ? `<img src="${S.set.logo}" alt="Logo" style="width:72px;height:72px;object-fit:contain;border-radius:10px;background:#fff">` : `<span class="th" style="width:72px;height:72px;border-radius:10px;background:var(--field);display:grid;place-items:center">${ic('image')}</span>`}
    <div class="grow row wrap"><label class="btn sec">${S.set.logo ? 'Cambiar' : 'Cargar logo'}<input type="file" accept="image/*" data-ch="logo" hidden></label>${S.set.logo ? '<button class="btn danger" data-act="delLogo">Quitar</button>' : ''}</div></div>
  <h2>Firma</h2>
  <div class="card"><p class="small muted" style="margin-top:0">Firmá con el dedo dentro del recuadro. Se agrega al final de cada auditoría en el PDF si lo activás.</p>
    <canvas id="sig" class="sig"></canvas>
    <div class="row" style="margin-top:10px"><button class="btn line" data-act="sigClear">Borrar</button><button class="btn grow" data-act="sigSave">Guardar firma</button></div></div>`;

V.personalizar = () => {
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="plain ${S.set[k] === v ? 'on' : ''}" data-act="setOpt" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  return `${top('Personalizar', 'mas')}
  <div class="card"><b>Tema</b><div style="margin-top:8px">${seg('theme', [['sistema', 'Sistema'], ['claro', 'Claro'], ['oscuro', 'Oscuro']])}</div></div>
  <div class="card" style="margin-top:12px"><b>Color principal</b><p class="small muted" style="margin:2px 0 10px">También se usa en la portada y las tablas del PDF.</p>
    <div class="swatches">${ACCENTS.map(c => `<button style="background:${c}" class="${S.set.accent === c ? 'on' : ''}" data-act="setOpt" data-k="accent" data-v="${c}" aria-label="Color ${c}"></button>`).join('')}</div></div>
  <div class="card" style="margin-top:12px"><b>Calidad de las fotos</b><p class="small muted" style="margin:2px 0 10px">Más calidad ocupa más espacio y hace el PDF más pesado.</p>
    ${seg('photoQuality', [['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']])}</div>`;
};

V.plantillas = () => `${top('Plantillas de checklist', 'mas')}
  <button class="btn block" data-act="newTpl">${ic('plus')}Nueva plantilla</button>
  <div class="list" style="margin-top:12px">${S.templates.map(t => `<div class="card"><div class="tap" data-act="go" data-to="plantilla/${t.id}" style="cursor:pointer"><b>${esc(t.name)}</b><div class="small muted">${plural(t.items.length, 'ítem', 'ítems')}</div></div>
    <div class="row" style="margin-top:10px"><button class="btn line grow" data-act="go" data-to="plantilla/${t.id}">${ic('edit')}Editar</button><button class="btn line grow" data-act="dupTpl" data-id="${t.id}">${ic('copy')}Duplicar</button><button class="icon-btn" data-act="delTpl" data-id="${t.id}" aria-label="Eliminar">${ic('trash')}</button></div></div>`).join('') || empty('list', 'Sin plantillas', 'Creá una para usarla en inspecciones de rutina o de equipos.')}</div>`;

V.plantilla = id => {
  const t = S.templates.find(x => x.id === id);
  if (!t) return `${top('', 'plantillas')}${empty('list', 'Plantilla no encontrada', '')}`;
  return `${top('Editar plantilla', 'plantillas')}
  <div class="card"><label class="f" style="margin-top:0"><span>Nombre</span><input data-in="tplName" value="${esc(t.name)}"></label></div>
  <h2>Ítems (${t.items.length})</h2>
  <div class="card" style="padding-top:4px;padding-bottom:4px">${t.items.map((it, i) => `<div class="item row" style="gap:4px">
    <input value="${esc(it.text)}" data-in="tplItem" data-id="${it.id}" class="grow">
    <button class="icon-btn" data-act="tplMove" data-id="${it.id}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Subir">${ic('up')}</button>
    <button class="icon-btn" data-act="tplMove" data-id="${it.id}" data-d="1" ${i < t.items.length - 1 ? '' : 'disabled'} aria-label="Bajar">${ic('down')}</button>
    <button class="icon-btn" data-act="tplDel" data-id="${it.id}" aria-label="Quitar">${ic('trash')}</button></div>`).join('') || '<p class="muted">Agregá el primer ítem abajo.</p>'}</div>
  <form class="row" style="margin-top:12px" id="tplAdd"><input name="t" placeholder="Nuevo ítem del checklist" class="grow"><button class="btn">Agregar</button></form>
  <p class="small muted">Los cambios aplican a las auditorías nuevas. Las ya creadas conservan su checklist.</p>`;
};

V.sitios = () => `${top('Sitios', 'mas')}
  <button class="btn block" data-act="editSite">${ic('plus')}Nuevo sitio</button>
  <div class="list" style="margin-top:12px">${S.sites.map(s => {
    const n = S.audits.filter(a => a.siteId === s.id).length;
    return `<div class="card tap" data-act="editSite" data-id="${s.id}"><div class="row between"><b>${esc(s.name)}</b>${ic('edit', 'style="color:var(--muted)"')}</div>
    <div class="small muted">${esc([s.address, s.city].filter(Boolean).join(', ') || 'Sin dirección')}</div>
    <div class="small muted">${esc([s.contact, s.phone].filter(Boolean).join(' · '))}${s.contact || s.phone ? ' · ' : ''}${plural(n, 'auditoría', 'auditorías')}</div></div>`;
  }).join('') || empty('building', 'Sin sitios', 'Los sitios se crean al iniciar una auditoría o desde acá.')}</div>`;


V.almacenamiento = () => {
  setTimeout(fillStorage, 0);
  const repSize = S.reports.reduce((t, r) => t + (r.size || 0), 0);
  return `${top('Almacenamiento', 'mas')}
  <div class="card"><b>Espacio de la app</b>
    <div id="stinfo" class="muted" style="margin-top:6px">Calculando…</div>
    <div class="progress" style="margin:10px 0 6px"><i id="stbar" style="width:0%"></i></div>
    <div id="stpers" class="small muted"></div>
    <button class="btn block" style="margin-top:12px" data-act="persist">${ic('lock')}Reservar espacio permanente</button>
  </div>
  <div class="card" style="margin-top:12px"><b>Qué ocupa lugar</b>
    <div class="switch"><span>Auditorías</span><b>${S.audits.length}</b></div>
    <div class="switch"><span>Fotos</span><b>${S.audits.reduce((t, a) => t + a.findings.reduce((u, f) => u + f.photos.length, 0), 0)}</b></div>
    <div class="switch"><span>PDF guardados</span><b>${S.reports.length} · ${fmtSize(repSize)}</b></div>
    ${S.reports.length ? '<button class="btn danger block" style="margin-top:10px" data-act="clearReports">Borrar los PDF guardados</button>' : ''}
  </div>
  <p class="small muted">La app puede usar gran parte del espacio libre del teléfono (normalmente varios GB). Para liberar lugar: borrá los PDF guardados, bajá la calidad de fotos en <b>Personalizar</b> o, después de un respaldo, eliminá auditorías viejas.</p>`;
};
async function fillStorage() {
  const el = $('#stinfo'); if (!el) return;
  try {
    const e = await navigator.storage.estimate();
    el.innerHTML = `Usado: <b>${fmtSize(e.usage || 0)}</b> de <b>${fmtSize(e.quota || 0)}</b> disponibles para la app`;
    $('#stbar').style.width = Math.max(1, (e.usage / e.quota) * 100) + '%';
  } catch (x) { el.textContent = 'Este navegador no informa el espacio disponible.'; }
  const p = await navigator.storage?.persisted?.();
  $('#stpers').textContent = p ? 'Espacio permanente activado: el teléfono no borrará tus datos para liberar lugar.' : 'Espacio permanente sin activar: si el teléfono se queda sin lugar podría borrar datos. Activalo con el botón (o instalando la app).';
}

V.respaldo = () => `${top('Respaldo y restauración', 'mas')}
  <div class="card"><b>Último respaldo</b><div class="muted">${S.set.lastBackup ? fmtTs(S.set.lastBackup) : 'Nunca'}</div>
    <p class="small muted">El respaldo es un archivo con todas tus auditorías, fotos, sitios, plantillas y perfil. Guardalo en Drive, correo o WhatsApp para no perder nada si cambiás o perdés el teléfono.</p>
    <button class="btn block" data-act="backup">${ic('save')}Crear respaldo ahora</button></div>
  <div class="card" style="margin-top:12px"><b>Restaurar desde un archivo</b>
    <p class="small muted">Reemplaza todos los datos de este teléfono por los del archivo de respaldo.</p>
    <label class="btn line block">${ic('refresh')}Elegir archivo de respaldo<input type="file" accept=".json,application/json" data-ch="restore" hidden></label></div>`;

V.bloqueo = () => `${top('Bloqueo con PIN', 'mas')}
  <div class="card"><p class="muted" style="margin-top:0">Con el bloqueo activado, la app pide un PIN de 4 dígitos al abrirse y al volver después de un minuto.</p>
  ${S.set.pinHash ? `<div class="row"><button class="btn line grow" data-act="setPin">Cambiar PIN</button><button class="btn danger grow" data-act="offPin">Desactivar</button></div>` : '<button class="btn block" data-act="setPin">Activar bloqueo</button>'}</div>
  <p class="small muted">Si olvidás el PIN no hay forma de recuperarlo sin borrar los datos de la app. Tené un respaldo al día.</p>`;

V.ayuda = () => `${top('Cómo se usa', 'mas')}
  <div class="list">
  <div class="card"><b>1. Registrá</b><p class="muted" style="margin:4px 0 0">Tocá <b>+</b> y elegí el tipo: recorrido de sitio, inspección de rutina con checklist o inspección de equipos. En cada hallazgo cargá título, severidad, fotos, ubicación y la acción correctiva.</p></div>
  <div class="card"><b>2. Organizá</b><p class="muted" style="margin:4px 0 0">En <b>Auditorías</b> buscá y filtrá por estado, tipo, sitio y fechas. Marcá cada auditoría como completada al terminar.</p></div>
  <div class="card"><b>3. Informá</b><p class="muted" style="margin:4px 0 0">Desde una auditoría tocá <b>Informe PDF</b>, o en <b>Informes</b> elegí un período (desde/hasta) para juntar todas las auditorías en un solo PDF con fotos.</p></div>
  <div class="card"><b>4. Exportá y respaldá</b><p class="muted" style="margin:4px 0 0">Compartí el PDF por WhatsApp o correo. Hacé un respaldo seguido desde <b>Más › Respaldo</b>.</p></div>
  </div><h2>Instalar en el celular</h2>${installHelp()}`;

V.acerca = () => `${top('Acerca de', 'mas')}
  <div class="card row"><img src="icons/icon-192.png" alt="" style="width:56px;height:56px;border-radius:14px"><div><b>Auditor de Campo</b><div class="small muted">Versión ${APP_VERSION}</div></div></div>
  <div class="card" style="margin-top:12px"><b>Privacidad</b><p class="muted" style="margin:4px 0 0">Todo lo que cargás (auditorías, fotos, firma) queda guardado solamente en este dispositivo. La app no envía datos a ningún servidor. Los PDF y respaldos salen del teléfono solo cuando vos los compartís.</p></div>
  <div class="card" style="margin-top:12px"><b>Funciona sin internet</b><p class="muted" style="margin:4px 0 0">Después de la primera carga, la app funciona sin conexión.</p></div>`;

/* ---------- render ---------- */
function render() {
  const [name, ...args] = (location.hash.slice(1) || 'inicio').split('/');
  const fn = V[name] || V.inicio;
  const tabMap = { inicio: 'inicio', auditorias: 'auditorias', auditoria: 'auditorias', informes: 'informes' };
  $$('#tabbar a[data-tab]').forEach(a => a.classList.toggle('on', a.dataset.tab === (tabMap[name] || (V[name] ? 'mas' : 'inicio'))));
  document.body.classList.toggle('hide-nav', name === 'nueva');
  if (name !== 'nueva') S.ui.wiz = null;
  $('#view').innerHTML = fn(...args);
  hydrate($('#view'));
  if (name === 'perfil') mountSig();
  if (name === 'plantilla') $('#tplAdd')?.addEventListener('submit', e => { e.preventDefault(); const v = e.target.t.value.trim(); if (!v) return; const t = S.templates.find(x => x.id === args[0]); t.items.push({ id: uid(), text: v }); saveTpl(t); render(); setTimeout(() => $('#tplAdd input')?.focus(), 30); });
}
async function hydrate(root) {
  for (const img of $$('img[data-ph]', root)) { const p = await getPhoto(img.dataset.ph); if (p) img.src = p.data; }
}
let lastRoute = '';
addEventListener('hashchange', () => { if (S.draft) { S.draft = null; clearDraft(); } $$('.cam').forEach(v => v._close()); closeSheet(); $$('.pdfview').forEach(v => v._close()); $$('.viewer').forEach(v => v.parentNode && v.parentNode.removeChild(v)); const r = location.hash; if (r.split('/')[0] !== lastRoute.split('/')[0]) scrollTo(0, 0); lastRoute = r; render(); });
const go = h => { if (location.hash.slice(1) === h) render(); else location.hash = h; };

/* ---------- editor de hallazgos ---------- */
function openFinding(a, f, isNew, onSave, itemPath) {
  S.draft = { a, f: JSON.parse(JSON.stringify(f)), isNew, added: [], onSave, itemPath: itemPath || '' };
  const d = S.draft.f;
  const sh = openSheet(`<div class="bar"><button class="btn line" data-act="fdCancel">Cancelar</button><h3 style="text-align:center">${isNew ? 'Nuevo hallazgo' : 'Hallazgo'}</h3><button class="btn" data-act="fdSave">Guardar</button></div>
    <label class="f" style="margin-top:4px"><span>Título *</span><input data-in="fd" data-k="title" value="${esc(d.title)}" placeholder="Ej.: Extintor sin señalizar"></label>
    <label class="f"><span>Severidad</span></label><div class="seg" id="fdsev">${SEV.map(s => `<button data-act="fdSev" data-v="${s.k}" class="${d.severity === s.k ? 'on' : ''}">${s.l}</button>`).join('')}</div>
    <label class="f"><span>Descripción</span><textarea data-in="fd" data-k="description" placeholder="Qué observaste">${esc(d.description)}</textarea></label>
    <label class="f"><span>Fotos</span></label><div class="photos" id="fdphotos"></div>
    <label class="f"><span>Ubicación / área</span><input data-in="fd" data-k="location" value="${esc(d.location)}" placeholder="Ej.: Depósito, sector B"></label>
    <label class="f"><span>Acción correctiva recomendada</span><textarea data-in="fd" data-k="action" style="min-height:70px">${esc(d.action)}</textarea></label>
    <div class="grid2"><label class="f"><span>Responsable</span><input data-in="fd" data-k="responsible" value="${esc(d.responsible)}"></label>
    <label class="f"><span>Fecha límite</span><input type="date" data-in="fd" data-k="due" value="${esc(d.due)}"></label></div>
    <label class="f"><span>Estado</span></label><div class="seg" id="fdstate"><button class="plain ${d.state !== 'cerrado' ? 'on' : ''}" data-act="fdState" data-v="abierto">Abierto</button><button class="plain ${d.state === 'cerrado' ? 'on' : ''}" data-act="fdState" data-v="cerrado">Cerrado</button></div>
    ${isNew ? '' : `<button class="btn danger block" style="margin-top:20px" data-act="fdDelete">${ic('trash')}Eliminar hallazgo</button>`}`,
    { scrimClose: false });
  renderDraftPhotos();
  if (isNew && !d.title) setTimeout(() => $('input', sh)?.focus(), 60);
}
function renderDraftPhotos() {
  const el = $('#fdphotos'); if (!el) return;
  el.innerHTML = S.draft.f.photos.map(id => `<div class="photo"><img data-ph="${id}" data-act="viewPhoto" data-id="${id}" alt=""><button data-act="fdDelPhoto" data-id="${id}" aria-label="Quitar foto">${ic('x')}</button></div>`).join('') +
    (hasCam() ? `<button type="button" class="addphoto" data-act="fdCamera">${ic('camera')}Cámara</button>` : `<label class="addphoto">${ic('camera')}Cámara<input type="file" accept="image/*" capture="environment" data-ch="fdPhotos"></label>`) +
    `
     <label class="addphoto">${ic('image')}Galería<input type="file" accept="image/*" multiple data-ch="fdPhotos"></label>`;
  hydrate(el);
}

/* ---------- cámara dentro de la app ----------
   Abrir la cámara del teléfono (otra app) hace que Android cierre la app cuando falta memoria
   y se pierde lo que se estaba cargando. Esta cámara funciona dentro de la página. */
const hasCam = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
async function openCamera(onPhoto) {
  const ov = document.createElement('div'); ov.className = 'cam';
  ov.innerHTML = `<video playsinline autoplay muted></video><div class="camflash"></div>
    <div class="camtop"><span class="camcount"></span></div>
    <div class="cambar"><button class="camtxt" data-c>Listo</button><button class="shutter" data-s aria-label="Sacar foto"></button><button class="camtxt" data-f>Girar</button></div>`;
  document.body.appendChild(ov);
  const video = ov.querySelector('video'), count = ov.querySelector('.camcount');
  let stream = null, facing = 'environment', n = 0, busy = false;
  const stop = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };
  const close = () => { stop(); if (ov.parentNode) ov.parentNode.removeChild(ov); };
  ov._close = close;
  const start = async () => {
    stop();
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } } });
    video.srcObject = stream; await video.play().catch(() => {});
  };
  ov.querySelector('[data-c]').onclick = close;
  ov.querySelector('[data-f]').onclick = () => { facing = facing === 'environment' ? 'user' : 'environment'; start().catch(() => toast('No se pudo cambiar de cámara')); };
  ov.querySelector('[data-s]').onclick = async () => {
    if (busy || !video.videoWidth) return; busy = true;
    try {
      const max = { baja: 900, media: 1400, alta: 2000 }[S.set.photoQuality] || 1400;
      let w = video.videoWidth, h = video.videoHeight; const k = Math.min(1, max / Math.max(w, h));
      w = Math.round(w * k); h = Math.round(h * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(video, 0, 0, w, h);
      const p = { id: uid(), data: c.toDataURL('image/jpeg', 0.8), w, h, createdAt: Date.now() };
      c.width = c.height = 0;
      await dbPut('photos', p); S.photos.set(p.id, p);
      n++; count.textContent = plural(n, 'foto', 'fotos');
      const fl = ov.querySelector('.camflash'); fl.classList.add('on'); setTimeout(() => fl.classList.remove('on'), 120);
      onPhoto(p.id);
    } catch (e) { toast('No se pudo sacar la foto'); }
    busy = false;
  };
  try { await start(); }
  catch (e) {
    close();
    toast('No se pudo abrir la cámara. Revisá el permiso de cámara o usá Galería.');
  }
}

/* ---------- borrador del hallazgo (sobrevive si Android cierra la app) ---------- */
function persistDraft() {
  const d = S.draft; if (!d) return;
  try { localStorage.setItem('ac-draft', JSON.stringify({ auditId: d.a.id, f: d.f, isNew: d.isNew, added: d.added, itemPath: d.itemPath || '' })); } catch (e) { /* sin espacio */ }
}
function clearDraft() { try { localStorage.removeItem('ac-draft'); } catch (e) { /* nada */ } }
function restoreDraft() {
  let d; try { d = JSON.parse(localStorage.getItem('ac-draft') || 'null'); } catch (e) { d = null; }
  if (!d) return;
  const a = getAudit(d.auditId); if (!a) { clearDraft(); return; }
  if (location.hash !== '#auditoria/' + a.id) { history.replaceState(null, '', '#auditoria/' + a.id); render(); }
  const onSave = d.itemPath ? (f => { const it = findItem(a, d.itemPath); if (it) it.findingId = f.id; }) : undefined;
  openFinding(a, d.f, d.isNew, onSave, d.itemPath);
  S.draft.added = d.added || [];
  toast('Recuperamos el hallazgo que estabas cargando');
}

/* ---------- PDF ---------- */
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const imgFmt = d => /^data:image\/png/.test(d) ? 'PNG' : 'JPEG';

/* Reduce cada foto antes de ponerla en el PDF: menos memoria y archivos más livianos. */
function pdfImg(p) {
  const MAXPX = 1000;
  if (Math.max(p.w, p.h) <= MAXPX) return Promise.resolve(p.data);
  return new Promise(res => {
    const im = new Image();
    im.onload = () => {
      const k = MAXPX / Math.max(p.w, p.h), c = document.createElement('canvas');
      c.width = Math.round(p.w * k); c.height = Math.round(p.h * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const d = c.toDataURL('image/jpeg', 0.72); c.width = c.height = 0; res(d);
    };
    im.onerror = () => res(p.data);
    im.src = p.data;
  });
}
async function buildPdf(audits, o, progress) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const W = 210, H = 297, M = 15, CW = W - 2 * M, BOT = H - 16;
  const acc = hexRgb(S.set.accent), INK = [28, 38, 36], MUT = [100, 112, 110];
  let y = M;
  const font = (size, style = 'normal', color = INK) => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...color); };
  const ensure = h => { if (y + h > BOT) { doc.addPage(); y = M; return true; } return false; };
  const para = (str, size = 10, style = 'normal', color = INK, x = M, w = CW) => {
    font(size, style, color); const lh = size * 0.3528 * 1.35;
    for (const ln of doc.splitTextToSize(String(str ?? ''), w)) { ensure(lh); doc.text(ln, x, y + lh * 0.78); y += lh; }
  };
  const heading = (t, size = 13) => { ensure(28); y += 2; font(size, 'bold', acc); doc.text(t, M, y + 5); y += 8; };
  const kv = (pairs, cols = 2) => {
    const cw = CW / cols; let i = 0;
    for (let r = 0; r < pairs.length; r += cols) {
      const row = pairs.slice(r, r + cols); let maxH = 0;
      const lines = row.map(([, v]) => { font(10); return doc.splitTextToSize(String(v || '—'), cw - 4); });
      maxH = Math.max(...lines.map(l => l.length)) * 4.8 + 5; ensure(maxH);
      row.forEach(([k], j) => { font(8, 'normal', MUT); doc.text(k.toUpperCase(), M + j * cw, y + 3); font(10, 'normal', INK); doc.text(lines[j], M + j * cw, y + 7.6, { lineHeightFactor: 1.35 }); });
      y += maxH + 1; i++;
    }
  };
  const table = (cols, rows) => {
    const fs = 8.5, lh = fs * 0.3528 * 1.3, px = 2, py = 1.8;
    const head = () => { doc.setFillColor(...acc); doc.rect(M, y, CW, 7, 'F'); font(fs, 'bold', [255, 255, 255]); let x = M; cols.forEach(c => { doc.text(c.h, x + px, y + 4.7); x += c.w; }); y += 7; };
    ensure(16); head();
    rows.forEach((r, i) => {
      const cells = r.map((c, j) => { const o2 = typeof c === 'object' && c ? c : { t: c }; font(fs, o2.b ? 'bold' : 'normal'); return { ...o2, lines: doc.splitTextToSize(String(o2.t ?? ''), cols[j].w - 2 * px) }; });
      const h = Math.max(...cells.map(c => c.lines.length)) * lh + 2 * py;
      if (y + h > BOT) { doc.addPage(); y = M; head(); }
      if (i % 2) { doc.setFillColor(244, 246, 245); doc.rect(M, y, CW, h, 'F'); }
      let x = M;
      cells.forEach((c, j) => { font(fs, c.b ? 'bold' : 'normal', c.c || INK); doc.text(c.lines, x + px, y + py + lh * 0.75, { lineHeightFactor: 1.3 }); x += cols[j].w; });
      doc.setDrawColor(222, 228, 226); doc.line(M, y + h, M + CW, y + h); y += h;
    });
    y += 4;
  };
  const sevTotals = audits.reduce((c, a) => { const s = sevCounts(a); for (const k in s) c[k] += s[k]; return c; }, { alta: 0, media: 0, baja: 0, desconocida: 0 });
  const nf = Object.values(sevTotals).reduce((x, z) => x + z, 0);

  /* portada */
  doc.setFillColor(...acc); doc.rect(0, 0, W, 27, 'F');
  if (S.set.logo && S.set.logoW) {
    const k = Math.min(30 / S.set.logoW, 15 / S.set.logoH); const lw = S.set.logoW * k, lh = S.set.logoH * k;
    doc.setFillColor(255, 255, 255); doc.roundedRect(W - M - lw - 4, 4, lw + 4, lh + 4, 1.5, 1.5, 'F');
    try { doc.addImage(S.set.logo, imgFmt(S.set.logo), W - M - lw - 2, 6, lw, lh); } catch (e) { /* logo inválido */ }
  }
  font(8, 'normal', [255, 255, 255]); doc.text((S.set.org || 'Auditor de Campo').toUpperCase(), M, 8);
  font(15, 'bold', [255, 255, 255]); doc.text(doc.splitTextToSize(o.title, CW - 40)[0], M, 15.5);
  font(9.5, 'normal', [255, 255, 255]); doc.text(doc.splitTextToSize(o.subtitle, CW - 40)[0], M, 22);
  y = 32;
  const single = audits.length === 1;
  const coverPairs = [['Elaborado por', [S.set.name, S.set.role].filter(Boolean).join(', ') || '—'], ['Fecha de emisión', fmtDate(today()) + ', ' + nowHM()]];
  if (S.set.org) coverPairs.push(['Organización', S.set.org]);
  const contact = [S.set.phone, S.set.email].filter(Boolean).join(' · ');
  if (contact) coverPairs.push(['Contacto', contact]);
  if (!single) coverPairs.push(['Auditorías incluidas', String(audits.length)], ['Hallazgos', String(nf)]);
  para(coverPairs.map(([k, v]) => `${k}: ${v}`).join('   ·   '), 9, 'normal', MUT); y += 3;
  /* franja de severidades */
  const bw = (CW - 9) / 4;
  SEV.forEach((s, i) => {
    const x = M + i * (bw + 3);
    doc.setFillColor(...s.rgb); doc.roundedRect(x, y, bw, 13, 2, 2, 'F');
    font(15, 'bold', [255, 255, 255]); doc.text(String(sevTotals[s.k]), x + 4, y + 8.8);
    font(8.5, 'normal', [255, 255, 255]); doc.text(s.l, x + 13, y + 8.4);
  });
  y += 19;
  if (!single) {
    heading('Resumen de auditorías', 12);
    table([{ h: 'Fecha', w: 22 }, { h: 'Auditoría', w: 49 }, { h: 'Sitio', w: 38 }, { h: 'Tipo', w: 30 }, { h: 'Estado', w: 23 }, { h: 'Hallazgos', w: 18 }],
      audits.map(a => { const c = sevCounts(a); return [fmtDT(a), { t: a.title, b: true }, a.siteName || '—', TYPES[a.type].l, a.status === 'completada' ? 'Completada' : 'En progreso', `${a.findings.length}${c.alta ? ` (${c.alta} alta)` : ''}`]; }));
    const pri = audits.flatMap(a => a.findings.filter(f => f.severity === 'alta').map(f => [a, f]));
    if (pri.length) {
      heading('Hallazgos de severidad alta', 12);
      table([{ h: 'Hallazgo', w: 58 }, { h: 'Sitio / fecha', w: 46 }, { h: 'Responsable', w: 30 }, { h: 'Plazo', w: 24 }, { h: 'Estado', w: 22 }],
        pri.map(([a, f]) => [{ t: f.title, b: true }, `${a.siteName || '—'}\n${fmtDT(a)}`, f.responsible || '—', f.due ? fmtDate(f.due) : '—', f.state === 'cerrado' ? { t: 'Cerrado', c: [47, 158, 91] } : { t: 'Abierto', c: [214, 69, 49] }]));
    }
  }

  /* detalle por auditoría */
  const order = { alta: 0, media: 1, baja: 2, desconocida: 3 };
  const PW = 56, PHMAX = 60, LH = 4.4;
  /* mide y dibuja un hallazgo como tarjeta: texto a la izquierda, foto principal a la derecha */
  const layoutF = (f, idx, photos) => {
    const hasP = photos.length > 0, tw = CW - 8 - (hasP ? PW + 5 : 0);
    font(11, 'bold'); const tl = doc.splitTextToSize(`${idx}. ${f.title || 'Sin título'}`, tw - 28);
    font(9.5); const pl = [['Descripción', f.description], ['Ubicación', f.location], ['Acción correctiva', f.action]].filter(p => p[1]).map(([k, v]) => [k, doc.splitTextToSize(String(v), tw)]);
    const meta = [f.createdAt && 'Registrado: ' + hm(f.createdAt), f.responsible && 'Responsable: ' + f.responsible, f.due && 'Plazo: ' + fmtDate(f.due), 'Estado: ' + (f.state === 'cerrado' ? 'Cerrado' : 'Abierto')].filter(Boolean).join('  ·  ');
    font(8.5); const ml = doc.splitTextToSize(meta, tw);
    const textH = 4.5 + tl.length * 4.9 + 1 + pl.reduce((t, [, l]) => t + 3.6 + l.length * LH + 1.2, 0) + ml.length * 3.8 + 3;
    const ph = hasP ? Math.min(PW * photos[0].h / photos[0].w, PHMAX) : 0;
    const extra = photos.slice(1), ew = (CW - 9) / 4;
    const exH = extra.length ? Math.ceil(extra.length / 4) * (34 + 3) : 0;
    return { tw, tl, pl, ml, ph, extra, ew, exH, cardH: Math.max(textH, ph + 6) };
  };
  const drawF = async (f, L, sv, photos) => {
    ensure(Math.min(L.cardH + (L.extra.length ? 37 : 0) + 3, BOT - M));
    const y0 = y, tx = M + 6;
    doc.setFillColor(248, 250, 249); doc.setDrawColor(224, 230, 228); doc.roundedRect(M, y0, CW, L.cardH, 2, 2, 'FD');
    doc.setFillColor(...sv.rgb); doc.rect(M, y0, 2.2, L.cardH, 'F');
    const bx = tx + L.tw - 26;
    doc.roundedRect(bx, y0 + 2.6, 26, 5.6, 2.8, 2.8, 'F'); font(7.5, 'bold', [255, 255, 255]); doc.text(sv.l.toUpperCase(), bx + 13, y0 + 6.3, { align: 'center' });
    let ty = y0 + 6.6; font(11, 'bold', INK); doc.text(L.tl, tx, ty, { lineHeightFactor: 1.25 });
    ty += L.tl.length * 4.9 + 1;
    for (const [k, l] of L.pl) { font(7, 'bold', MUT); doc.text(k.toUpperCase(), tx, ty + 1.2); ty += 3.6; font(9.5, 'normal', INK); doc.text(l, tx, ty + 2.6, { lineHeightFactor: 1.3 }); ty += l.length * LH + 1.2; }
    font(8.5, 'normal', MUT); doc.text(L.ml, tx, ty + 2.6, { lineHeightFactor: 1.3 });
    if (photos[0]) {
      const p = photos[0], w2 = Math.min(PW, L.ph * p.w / p.h), px = M + CW - 3 - PW + (PW - w2) / 2;
      try { doc.addImage(await pdfImg(p), 'JPEG', px, y0 + 3, w2, L.ph, undefined, 'FAST'); } catch (e) { /* foto dañada */ }
    }
    y = y0 + L.cardH + 2;
    for (let i = 0; i < L.extra.length; i += 4) {
      const ps = L.extra.slice(i, i + 4), hs = ps.map(p => Math.min(L.ew * p.h / p.w, 34)), rh = Math.max(...hs);
      ensure(rh + 3);
      for (let j = 0; j < ps.length; j++) { const w2 = Math.min(L.ew, hs[j] * ps[j].w / ps[j].h); try { doc.addImage(await pdfImg(ps[j]), 'JPEG', M + j * (L.ew + 3), y, w2, hs[j], undefined, 'FAST'); } catch (e) { /* foto dañada */ } }
      y += rh + 3;
    }
    y += 2.5;
  };
  for (let ai = 0; ai < audits.length; ai++) {
    const a = audits[ai]; progress && progress(ai + 1, audits.length); await sleep(10);
    const fs = [...a.findings].sort((x, z) => order[x.severity] - order[z.severity]);
    const photosOf = async f => o.photos ? (await Promise.all(f.photos.map(getPhoto))).filter(Boolean) : [];
    const firstL = fs.length ? layoutF(fs[0], 1, await photosOf(fs[0])) : null;
    /* encabezado de la auditoría: se mantiene junto con el primer hallazgo */
    const headNeed = 36 + (a.notes ? 14 : 0) + (firstL ? 12 + Math.min(firstL.cardH + (firstL.extra.length ? 37 : 0) + 3, BOT - M - 60) : 10);
    if (ai > 0 || y > M + 1) {
      if (y + headNeed > BOT) { doc.addPage(); y = M; }
      else { y += 3; doc.setDrawColor(...acc); doc.setLineWidth(0.5); doc.line(M, y, W - M, y); doc.setLineWidth(0.2); y += 6; }
    }
    font(8.5, 'normal', MUT); doc.text(`${single ? '' : `AUDITORÍA ${ai + 1} DE ${audits.length} · `}${TYPES[a.type].l.toUpperCase()}`, M, y + 3);
    font(15, 'bold', INK); const tl = doc.splitTextToSize(a.title, CW); doc.text(tl, M, y + 9.5, { lineHeightFactor: 1.2 }); y += 7 + tl.length * 6.4;
    const site = S.sites.find(s => s.id === a.siteId);
    const addr = site ? [site.address, site.city].filter(Boolean).join(', ') : '';
    const c = sevCounts(a);
    const line1 = [a.siteName && 'Sitio: ' + a.siteName, addr, 'Fecha: ' + fmtDT(a), a.auditor && 'Auditor: ' + a.auditor, 'Estado: ' + (a.status === 'completada' ? 'Completada' : 'En progreso')].filter(Boolean).join('   ·   ');
    para(line1, 9.5, 'normal', MUT);
    para(`${plural(a.findings.length, 'hallazgo', 'hallazgos')}` + (a.findings.length ? ': ' + SEV.filter(s => c[s.k]).map(s => `${c[s.k]} ${s.l.toLowerCase()}`).join(', ') : ''), 9.5, 'bold', INK);
    y += 2;
    if (a.notes) { font(8, 'bold', MUT); ensure(10); doc.text('NOTAS DE LA VISITA', M, y + 3); y += 4.5; para(a.notes, 9.5); y += 3; }
    if (o.checklist && a.type === 'rutina' && a.checklist.length) { heading('Checklist', 11.5); checklistTable(a.checklist); }
    if (o.checklist && a.type === 'equipos' && a.equipment.length) {
      heading('Equipos inspeccionados', 11.5);
      for (const u of a.equipment) { ensure(20); font(10.5, 'bold'); doc.text(`${u.name}${u.location ? ' · ' + u.location : ''}`, M, y + 4); y += 7; checklistTable(u.checklist); }
    }
    if (!fs.length) { ensure(14); font(10, 'italic', MUT); doc.text('No se registraron hallazgos.', M, y + 5); y += 9; }
    else { ensure(10 + Math.min(firstL.cardH + (firstL.extra.length ? 37 : 0) + 3, BOT - M - 12)); font(11.5, 'bold', acc); doc.text('Hallazgos', M, y + 5); y += 8; }
    for (let fi = 0; fi < fs.length; fi++) {
      const f = fs[fi], photos = await photosOf(f);
      const L = fi === 0 ? firstL : layoutF(f, fi + 1, photos);
      await drawF(f, L, SEVL[f.severity], photos);
    }
    if (a.conclusion) { heading('Conclusión y recomendaciones', 11.5); para(a.conclusion); y += 3; }
    if (a.includeSignature && S.set.signature) {
      ensure(40); y += 6;
      const sw = 55, sh = Math.min(25, sw * (S.set.sigH / S.set.sigW || 0.35));
      try { doc.addImage(S.set.signature, 'PNG', M, y, sw, sh); } catch (e) { /* firma inválida */ }
      y += sh + 1; doc.setDrawColor(...INK); doc.line(M, y, M + 70, y); y += 4;
      font(10, 'bold'); doc.text(S.set.name || a.auditor || '', M, y + 1); y += 5;
      if (S.set.role) { font(9, 'normal', MUT); doc.text(S.set.role, M, y); y += 5; }
    }
  }
  function checklistTable(items) {
    const col = { cumple: [47, 158, 91], no_cumple: [214, 69, 49], na: [120, 130, 140] };
    const done = items.filter(i => i.result), ok = items.filter(i => i.result === 'cumple').length, app = items.filter(i => i.result && i.result !== 'na').length;
    para(`${done.length} de ${items.length} ítems respondidos${app ? ` · Cumplimiento: ${Math.round(ok / app * 100)}%` : ''}`, 9, 'normal', MUT); y += 1;
    table([{ h: 'Ítem', w: 92 }, { h: 'Resultado', w: 24 }, { h: 'Comentario', w: 64 }],
      items.map(i => [i.text, i.result ? { t: RES[i.result], c: col[i.result], b: true } : { t: 'Sin responder', c: MUT }, i.comment || '']));
  }

  /* pie de página */
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setDrawColor(225, 230, 228); doc.line(M, H - 11, W - M, H - 11);
    font(8, 'normal', MUT); doc.text(`${o.title} · ${S.set.org || 'Auditor de Campo'}`.slice(0, 110), M, H - 6.5);
    doc.text(`Página ${i} de ${n}`, W - M, H - 6.5, { align: 'right' });
  }
  return doc.output('blob');
}

async function makeReport(audits, o, fileBase) {
  const sh = openSheet(`<h3>Generando PDF…</h3><p class="muted" id="pgr">Preparando</p><div class="progress"><i id="pgb" style="width:5%"></i></div>`, { dialog: true, scrimClose: false });
  try {
    const blob = await buildPdf(audits, o, (i, n) => { const p = $('#pgr', sh), b = $('#pgb', sh); if (p) p.textContent = `Auditoría ${i} de ${n}`; if (b) b.style.width = (i / n * 100) + '%'; });
    const nf = audits.reduce((s, a) => s + a.findings.length, 0);
    const rep = { id: uid(), name: o.title + ' · ' + o.subtitle, filename: fileBase + '.pdf', createdAt: Date.now(), count: audits.length, findings: nf, size: blob.size, blob };
    try { await dbPut('reports', rep); S.reports.push(rep); } catch (e) { /* sin espacio: se entrega igual */ }
    closeSheet();
    openSheet(`<h3>Informe listo</h3><p class="muted">${esc(rep.filename)} · ${fmtSize(blob.size)}</p>
      <div class="stack" style="margin-top:14px"><button class="btn block" data-act="repOpen" data-id="${rep.id}">${ic('pdf')}Abrir</button><button class="btn sec block" data-act="repShare" data-id="${rep.id}">${ic('share')}Compartir (WhatsApp, correo…)</button>
      <button class="btn line block" data-act="repDown" data-id="${rep.id}">${ic('save')}Descargar</button>
      
      <button class="btn ghost block" data-act="close">Cerrar</button></div>`, { dialog: true });
    S._lastBlob = { id: rep.id, blob, filename: rep.filename };
    if (curRoute() === 'informes') render();
  } catch (e) {
    closeSheet(); console.error(e); toast('No se pudo generar el PDF: ' + e.message);
  }
}
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
async function shareBlob(blob, name, title) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); } catch (e) { if (e.name !== 'AbortError') downloadBlob(blob, name); }
  } else { downloadBlob(blob, name); toast('Tu navegador no permite compartir: se descargó el archivo'); }
}
async function repBlob(id) {
  if (S._lastBlob?.id === id) return S._lastBlob;
  const r = S.reports.find(x => x.id === id) || await dbGet('reports', id);
  return r && { blob: r.blob, filename: r.filename, name: r.name };
}

/* ---------- visor de PDF dentro de la app ---------- */
let pdfjsP;
function loadPdfjs() {
  return pdfjsP || (pdfjsP = new Promise((res, rej) => {
    const sc = document.createElement('script'); sc.src = 'pdfjs/pdf.min.js';
    sc.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdfjs/pdf.worker.min.js'; res(window.pdfjsLib); };
    sc.onerror = () => { pdfjsP = null; rej(new Error('no se pudo cargar el visor')); };
    document.head.appendChild(sc);
  }));
}
async function viewPdf(blob, filename) {
  const ov = document.createElement('div'); ov.className = 'pdfview';
  ov.innerHTML = `<div class="pvbar"><button class="back" data-x>${ic('back')}Cerrar</button><b class="grow" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(filename)}</b><button class="icon-btn" data-sh aria-label="Compartir">${ic('share')}</button><button class="icon-btn" data-dl aria-label="Descargar">${ic('save')}</button></div><div class="pvpages"><p style="text-align:center;padding:40px;color:#fff">Abriendo…</p></div>`;
  document.body.appendChild(ov);
  let task = null, closed = false;
  ov._close = () => { closed = true; if (ov.parentNode) ov.parentNode.removeChild(ov); try { if (task) task.destroy(); } catch (e) { /* nada */ } };
  ov.querySelector('[data-x]').onclick = ov._close;
  ov.querySelector('[data-sh]').onclick = () => shareBlob(blob, filename, filename);
  ov.querySelector('[data-dl]').onclick = () => { downloadBlob(blob, filename); toast('Descargando ' + filename); };
  const box = ov.querySelector('.pvpages');
  try {
    const lib = await loadPdfjs();
    task = lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
    const pdf = await task.promise; if (closed) return;
    box.innerHTML = '';
    const cw = Math.min(box.clientWidth - 16, 900);
    for (let i = 1; i <= pdf.numPages && !closed; i++) {
      const page = await pdf.getPage(i), v1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: Math.min(cw * Math.min(devicePixelRatio || 1, 2), 1400) / v1.width });
      const c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height); c.style.width = cw + 'px';
      box.appendChild(c);
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; page.cleanup();
    }
  } catch (e) {
    if (!closed) box.innerHTML = `<p style="text-align:center;padding:30px;color:#fff">No se pudo abrir el PDF (${esc(e.message)}). Usá Compartir o Descargar.</p>`;
  }
}

/* ---------- firma ---------- */
let sigDirty = false;
function mountSig() {
  const c = $('#sig'); if (!c) return;
  const r = c.getBoundingClientRect(), dpr = devicePixelRatio || 1;
  c.width = r.width * dpr; c.height = r.height * dpr;
  const g = c.getContext('2d'); g.scale(dpr, dpr); g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#111';
  sigDirty = false;
  if (S.set.signature) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, r.width, r.height); im.src = S.set.signature; }
  let on = false, last = null;
  const pt = e => { const b = c.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  c.onpointerdown = e => { on = true; c.setPointerCapture(e.pointerId); last = pt(e); sigDirty = true; g.beginPath(); g.arc(last.x, last.y, 1.1, 0, 7); g.fillStyle = '#111'; g.fill(); };
  c.onpointermove = e => { if (!on) return; const p = pt(e); g.beginPath(); g.moveTo(last.x, last.y); g.lineTo(p.x, p.y); g.stroke(); last = p; };
  c.onpointerup = c.onpointercancel = () => { on = false; };
}

/* ---------- PIN ---------- */
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ac-' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function pinPad(title, onDone, { overlay = false } = {}) {
  let v = '';
  const html = `<div style="font-size:20px;font-weight:600;text-align:center">${esc(title)}</div><div class="dots">${'<i></i>'.repeat(4)}</div>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button data-k="${k}">${k}</button>`).join('')}</div><div class="pinmsg small" style="min-height:20px"></div>`;
  const el = document.createElement('div'); el.className = 'lock'; el.innerHTML = html;
  if (!overlay) { el.insertAdjacentHTML('afterbegin', `<button class="icon-btn" style="position:absolute;top:calc(12px + env(safe-area-inset-top));right:12px;color:#fff" data-x>${ic('x')}</button>`); }
  document.body.appendChild(el);
  const dots = $$('.dots i', el);
  const upd = () => dots.forEach((d, i) => d.classList.toggle('on', i < v.length));
  el.addEventListener('click', async e => {
    if (e.target.closest('[data-x]')) { el.remove(); return; }
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k;
    if (k === '⌫') v = v.slice(0, -1); else if (v.length < 4) v += k;
    upd();
    if (v.length === 4) { const ok = await onDone(v, el); if (ok) el.remove(); else { v = ''; setTimeout(upd, 250); } }
  });
  return el;
}
function showLock() {
  if (!S.set.pinHash || $('.lock')) return;
  pinPad('Ingresá tu PIN', async (v, el) => {
    if (await sha(v) === S.set.pinHash) return true;
    $('.pinmsg', el).textContent = 'PIN incorrecto'; navigator.vibrate?.(150); return false;
  }, { overlay: true });
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt > 60000) showLock(); });

/* ---------- acciones ---------- */
const A = {
  close: () => closeSheet(),
  dlgYes: () => { S._dlg = true; closeSheet(); },
  dlgNo: () => { S._dlg = false; S._dlgv = null; closeSheet(); },
  go: el => go(el.dataset.to),
  back: el => {
    const to = el.dataset.to;
    if (to === 'back') { history.length > 1 ? history.back() : go('inicio'); return; }
    if (to === 'wizBack') { S.ui.wiz.step = 1; render(); return; }
    go(to);
  },
  install: () => doInstall(),
  goFilter: el => { S.ui.filter = el.dataset.f; go('auditorias'); },
  chip: el => { S.ui.filter = el.dataset.f; render(); },
  toggleSearch: () => { S.ui.search = !S.ui.search; if (!S.ui.search) S.ui.q = ''; render(); if (S.ui.search) $('#q')?.focus(); },
  clearFilters: () => { S.ui.filter = 'todas'; S.ui.q = ''; S.ui.adv = { tipo: '', sitio: '', desde: '', hasta: '' }; render(); },
  advFilter: () => {
    const f = S.ui.adv;
    const sh = openSheet(`<div class="bar"><h3>Filtros</h3><button class="icon-btn" data-act="close">${ic('x')}</button></div>
      <label class="f"><span>Tipo</span><select name="tipo"><option value="">Todos</option>${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${f.tipo === k ? 'selected' : ''}>${t.l}</option>`).join('')}</select></label>
      <label class="f"><span>Sitio</span><select name="sitio">${siteOptions(f.sitio, 'Todos')}</select></label>
      <div class="grid2"><label class="f"><span>Desde</span><input type="date" name="desde" value="${f.desde}"></label><label class="f"><span>Hasta</span><input type="date" name="hasta" value="${f.hasta}"></label></div>
      <div class="row" style="margin-top:18px"><button class="btn line grow" data-act="clearFilters">Limpiar</button><button class="btn grow" data-act="applyFilters">Aplicar</button></div>`);
    S._fsh = sh;
  },
  applyFilters: () => { const sh = S._fsh; S.ui.adv = Object.fromEntries(['tipo', 'sitio', 'desde', 'hasta'].map(k => [k, $(`[name=${k}]`, sh).value])); closeSheet(); render(); },
  openAudit: el => go('auditoria/' + el.dataset.id),
  openSample: () => { const a = S.audits.find(x => x.sample); if (a) go('auditoria/' + a.id); },
  dismissSample: () => { S.set.sampleDismissed = true; saveSettings(); render(); },
  tipOff: el => { S.set.tipsOff.push(el.dataset.k); saveSettings(); render(); },
  tipsOn: () => { S.set.tipsOff = []; S.set.sampleDismissed = false; saveSettings(); toast('Los consejos vuelven a aparecer en Inicio'); },

  wizType: el => { if (S.ui.wiz.type !== el.dataset.v) S.ui.wiz.templateId = ''; S.ui.wiz.type = el.dataset.v; S.ui.wiz.step = 2; render(); scrollTo(0, 0); },
  wizNewSite: () => { S.ui.wiz.newSite = !S.ui.wiz.newSite; if (!S.ui.wiz.newSite && !S.ui.wiz.siteId) S.ui.wiz.siteId = S.sites[0]?.id; render(); },
  wizCreate: async () => {
    const w = S.ui.wiz; let site;
    if (w.newSite || !S.sites.length) {
      if (!w.siteName.trim()) { toast('Escribí el nombre del sitio'); $('[data-k=siteName]')?.focus(); return; }
      site = { id: uid(), name: w.siteName.trim(), address: w.address.trim(), city: w.city.trim(), contact: '', phone: '' };
      S.sites.push(site); await saveSite(site);
    } else site = S.sites.find(s => s.id === w.siteId) || S.sites[0];
    const tpl = S.templates.find(t => t.id === w.templateId);
    const a = {
      id: uid(), type: w.type, title: w.title.trim() || `${TYPES[w.type].l}, ${site.name}`, siteId: site.id, siteName: site.name,
      date: w.date || today(), time: w.time || nowHM(), auditor: w.auditor.trim(), status: 'en_progreso', notes: '', conclusion: '', findings: [], includeSignature: !!S.set.signature,
      checklist: w.type === 'rutina' && tpl ? tpl.items.map(i => ({ id: uid(), text: i.text, result: null, comment: '' })) : [],
      equipment: [], templateId: tpl?.id || '', templateName: tpl?.name || '', templateItems: w.type === 'equipos' && tpl ? tpl.items.map(i => i.text) : [],
      createdAt: Date.now(), updatedAt: Date.now()
    };
    if (w.auditor.trim() && !S.set.name) { S.set.name = w.auditor.trim(); saveSettings(); }
    S.audits.push(a); await saveAudit(a, true);
    S.ui.wiz = null; S.ui.tab[a.id] = a.type === 'rutina' ? 'checklist' : a.type === 'equipos' ? 'equipos' : 'hallazgos';
    history.replaceState(null, '', '#auditoria/' + a.id); render(); scrollTo(0, 0);
    toast('Auditoría creada');
    if (a.type === 'equipos') setTimeout(() => A.addUnit(), 250);
  },

  tab: el => { const id = location.hash.split('/')[1]; S.ui.tab[id] = el.dataset.v; render(); },
  setStatus: el => { const a = curAudit(); a.status = el.dataset.v; saveAudit(a, true); render(); toast(a.status === 'completada' ? 'Auditoría completada' : 'Auditoría reabierta'); },
  auditMenu: () => {
    const a = curAudit();
    openSheet(`<div class="menu"><div class="card" data-act="auditPdf">${ic('pdf')}<b class="grow">Generar informe PDF</b></div>
      <div class="card" data-act="repeatAudit">${ic('copy')}<div class="grow"><b>Repetir inspección</b><div class="small muted">Nueva copia con fecha de hoy, checklist vacío y sin hallazgos</div></div></div>
      <div class="card" data-act="delAudit" style="color:var(--bad)">${ic('trash', 'style="color:var(--bad)"')}<b class="grow">Eliminar auditoría</b></div></div>`);
    void a;
  },
  auditPdf: () => { const a = curAudit(); closeSheet(); makeReport([a], { title: 'Informe de auditoría', subtitle: `${a.siteName || ''} · ${fmtDT(a)}`, photos: true, checklist: true }, `auditoria_${(a.siteName || 'sitio').replace(/[^\w]+/g, '-').toLowerCase()}_${a.date}`); },
  repeatAudit: async () => {
    const a = curAudit(); closeSheet();
    const b = { ...JSON.parse(JSON.stringify(a)), id: uid(), sample: false, date: today(), status: 'en_progreso', findings: [], notes: '', conclusion: '', createdAt: Date.now() };
    b.checklist.forEach(i => { i.id = uid(); i.result = null; i.comment = ''; delete i.findingId; });
    b.equipment.forEach(u => u.checklist.forEach(i => { i.id = uid(); i.result = null; i.comment = ''; delete i.findingId; }));
    S.audits.push(b); await saveAudit(b, true); go('auditoria/' + b.id); toast('Nueva inspección creada');
  },
  delAudit: async () => {
    const a = curAudit(); closeSheet();
    if (!await confirmDlg('¿Eliminar auditoría?', `Se borrará "${a.title}" con sus ${a.findings.length} hallazgos y fotos. No se puede deshacer.`, 'Eliminar', true)) return;
    await delPhotos(a.findings.flatMap(f => f.photos));
    S.audits = S.audits.filter(x => x.id !== a.id); await dbDel('audits', a.id);
    go('auditorias'); toast('Auditoría eliminada');
  },

  newFinding: () => { const a = curAudit(); openFinding(a, { id: uid(), title: '', severity: 'media', description: '', location: '', action: '', responsible: '', due: '', photos: [], state: 'abierto', createdAt: Date.now() }, true); },
  editFinding: el => { const a = curAudit(); const f = a.findings.find(x => x.id === el.dataset.id); if (f) openFinding(a, f, false); },
  fdCamera: () => openCamera(id => { if (!S.draft) return; S.draft.added.push(id); S.draft.f.photos.push(id); persistDraft(); renderDraftPhotos(); }),
  fdSev: el => { S.draft.f.severity = el.dataset.v; persistDraft(); $$('#fdsev button').forEach(b => b.classList.toggle('on', b.dataset.v === el.dataset.v)); },
  fdState: el => { S.draft.f.state = el.dataset.v; persistDraft(); $$('#fdstate button').forEach(b => b.classList.toggle('on', b.dataset.v === el.dataset.v)); },
  fdDelPhoto: el => { S.draft.f.photos = S.draft.f.photos.filter(x => x !== el.dataset.id); persistDraft(); renderDraftPhotos(); },
  fdCancel: async () => { const d = S.draft; const keep = d.a.findings.find(x => x.id === d.f.id)?.photos || []; await delPhotos(d.added.filter(id => !keep.includes(id))); S.draft = null; clearDraft(); closeSheet(); },
  fdSave: async () => {
    const d = S.draft, f = d.f;
    if (!f.title.trim()) { toast('Poné un título al hallazgo'); $('[data-k=title]')?.focus(); return; }
    const old = d.a.findings.find(x => x.id === f.id);
    if (old) { await delPhotos(old.photos.filter(p => !f.photos.includes(p))); Object.assign(old, f); }
    else d.a.findings.push(f);
    await delPhotos(d.added.filter(p => !f.photos.includes(p)));
    d.onSave && d.onSave(f);
    await saveAudit(d.a, true); S.draft = null; clearDraft(); closeSheet();
    if (d.isNew && curRoute() === 'auditoria') S.ui.tab[d.a.id] = S.ui.tab[d.a.id] || 'hallazgos';
    render(); toast('Hallazgo guardado');
  },
  fdDelete: async () => {
    const d = S.draft;
    if (!await confirmDlg('¿Eliminar hallazgo?', 'Se borrarán también sus fotos.', 'Eliminar', true)) { openFinding(d.a, d.f, false, d.onSave); S.draft.added = d.added; return; }
    const old = d.a.findings.find(x => x.id === d.f.id);
    await delPhotos([...(old?.photos || []), ...d.added]);
    d.a.findings = d.a.findings.filter(x => x.id !== d.f.id); await saveAudit(d.a, true); S.draft = null; clearDraft(); render(); toast('Hallazgo eliminado');
  },
  viewPhoto: async el => {
    const p = await getPhoto(el.dataset.id); if (!p) return;
    const v = document.createElement('div'); v.className = 'viewer'; v.innerHTML = `<img src="${p.data}" alt=""><button class="icon-btn">${ic('x')}</button>`;
    v.onclick = () => v.remove(); document.body.appendChild(v);
  },

  res: el => {
    const a = curAudit(), it = findItem(a, el.closest('[data-path]').dataset.path); const v = el.dataset.v;
    it.result = it.result === v ? null : v; saveAudit(a); render();
  },
  itemFinding: el => {
    const a = curAudit(), path = el.closest('[data-path]').dataset.path, it = findItem(a, path);
    const unit = path.startsWith('e:') ? a.equipment.find(u => u.id === path.split(':')[1]) : null;
    openFinding(a, { id: uid(), title: it.text, severity: 'media', description: it.comment || '', location: unit ? [unit.name, unit.location].filter(Boolean).join(' · ') : '', action: '', responsible: '', due: '', photos: [], state: 'abierto', createdAt: Date.now() }, true,
      f => { it.findingId = f.id; }, path);
  },
  addUnit: async () => {
    const a = curAudit();
    const v = await formDlg('Agregar equipo', [{ k: 'name', l: 'Nombre o código *', v: `Equipo ${a.equipment.length + 1}`, ph: 'Ej.: Extintor 03' }, { k: 'location', l: 'Ubicación', v: '', ph: 'Ej.: Depósito' }], 'Agregar');
    if (!v || !v.name.trim()) return;
    const items = a.templateItems?.length ? a.templateItems : (S.templates.find(t => t.id === a.templateId)?.items.map(i => i.text) || []);
    const u = { id: uid(), name: v.name.trim(), location: v.location.trim(), checklist: items.map(t => ({ id: uid(), text: t, result: null, comment: '' })) };
    a.equipment.push(u); S.ui.open = { [u.id]: true }; S.ui.tab[a.id] = 'equipos'; await saveAudit(a, true); render();
  },
  toggleUnit: el => { S.ui.open[el.dataset.id] = !S.ui.open[el.dataset.id]; render(); },
  editUnit: async el => {
    const a = curAudit(), u = a.equipment.find(x => x.id === el.dataset.id);
    const v = await formDlg('Editar equipo', [{ k: 'name', l: 'Nombre o código', v: u.name }, { k: 'location', l: 'Ubicación', v: u.location }]);
    if (!v) return; u.name = v.name.trim() || u.name; u.location = v.location.trim(); await saveAudit(a, true); render();
  },
  delUnit: async el => {
    const a = curAudit();
    if (!await confirmDlg('¿Quitar equipo?', 'Se borran sus respuestas del checklist. Los hallazgos ya registrados se mantienen.', 'Quitar', true)) return;
    a.equipment = a.equipment.filter(x => x.id !== el.dataset.id); await saveAudit(a, true); render();
  },

  preset: el => { const [from, to] = presetRange(el.dataset.v); Object.assign(S.ui.rep, { preset: el.dataset.v, from, to }); render(); },
  genReport: () => {
    const r = S.ui.rep, list = repAudits(); if (!list.length) return;
    if (r.from > r.to) { toast('La fecha "desde" es posterior a "hasta"'); return; }
    makeReport(list, { title: 'Informe de auditorías', subtitle: `Período: ${fmtDate(r.from)} al ${fmtDate(r.to)}`, range: true, photos: r.photos, checklist: r.checklist }, `informe-auditorias_${r.from}_al_${r.to}`);
  },
  repShare: async el => { const r = await repBlob(el.dataset.id); if (r) shareBlob(r.blob, r.filename, r.name || 'Informe de auditorías'); },
  repDown: async el => { const r = await repBlob(el.dataset.id); if (r) { downloadBlob(r.blob, r.filename); toast('Descargando ' + r.filename); } },
  repOpen: async el => { const r = await repBlob(el.dataset.id); if (!r) return; closeSheet(); viewPdf(r.blob, r.filename); },
  checkUpdate: async () => {
    toast('Buscando actualización…');
    try {
      const regs = await navigator.serviceWorker?.getRegistrations?.() || [];
      for (const r of regs) await r.unregister();
      if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
    } catch (e) { /* sigue igual */ }
    location.replace(location.pathname + '?u=' + Date.now() + '#mas');
  },
  logout: async () => {
    if (!await confirmDlg('¿Cerrar sesión?', 'La app te va a pedir el código de activación de nuevo. Tus auditorías quedan guardadas en este teléfono.', 'Cerrar sesión')) return;
    S.set.activated = false; await dbPut('meta', S.set); location.hash = ''; location.reload();
  },
  repDel: async el => {
    if (!await confirmDlg('¿Eliminar informe?', 'Se borra solo el PDF guardado. Las auditorías no cambian.', 'Eliminar', true)) return;
    S.reports = S.reports.filter(x => x.id !== el.dataset.id); await dbDel('reports', el.dataset.id); render();
  },

  setOpt: el => { S.set[el.dataset.k] = el.dataset.v; saveSettings(); applyTheme(); render(); },
  delLogo: () => { S.set.logo = ''; S.set.logoW = S.set.logoH = 0; saveSettings(); render(); },
  sigClear: () => { const c = $('#sig'); c.getContext('2d').clearRect(0, 0, c.width, c.height); sigDirty = true; },
  sigSave: () => {
    const c = $('#sig'), g = c.getContext('2d');
    const blank = !g.getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0);
    if (blank) { S.set.signature = ''; S.set.sigW = S.set.sigH = 0; }
    else { S.set.signature = c.toDataURL('image/png'); S.set.sigW = c.width; S.set.sigH = c.height; }
    saveSettings(); sigDirty = false; toast(blank ? 'Firma borrada' : 'Firma guardada');
  },

  newTpl: async () => {
    const v = await formDlg('Nueva plantilla', [{ k: 'name', l: 'Nombre', v: '', ph: 'Ej.: Control de cocina' }], 'Crear');
    if (!v || !v.name.trim()) return;
    const t = { id: uid(), name: v.name.trim(), items: [], createdAt: Date.now() }; S.templates.push(t); await saveTpl(t); go('plantilla/' + t.id);
  },
  dupTpl: async el => {
    const t = S.templates.find(x => x.id === el.dataset.id);
    const c = { id: uid(), name: t.name + ' (copia)', items: t.items.map(i => ({ id: uid(), text: i.text })), createdAt: Date.now() };
    S.templates.push(c); await saveTpl(c); render(); toast('Plantilla duplicada');
  },
  delTpl: async el => {
    const t = S.templates.find(x => x.id === el.dataset.id);
    if (!await confirmDlg('¿Eliminar plantilla?', `"${t.name}" ya no estará disponible para auditorías nuevas.`, 'Eliminar', true)) return;
    S.templates = S.templates.filter(x => x.id !== t.id); await dbDel('templates', t.id); render();
  },
  tplMove: el => {
    const t = S.templates.find(x => x.id === location.hash.split('/')[1]); const i = t.items.findIndex(x => x.id === el.dataset.id), j = i + Number(el.dataset.d);
    if (j < 0 || j >= t.items.length) return; [t.items[i], t.items[j]] = [t.items[j], t.items[i]]; saveTpl(t); render();
  },
  tplDel: el => { const t = S.templates.find(x => x.id === location.hash.split('/')[1]); t.items = t.items.filter(x => x.id !== el.dataset.id); saveTpl(t); render(); },

  editSite: async el => {
    const s = S.sites.find(x => x.id === el.dataset.id) || { id: uid(), name: '', address: '', city: '', contact: '', phone: '' };
    const isNew = !S.sites.includes(s);
    const v = await formDlg(isNew ? 'Nuevo sitio' : 'Editar sitio', [{ k: 'name', l: 'Nombre *', v: s.name }, { k: 'address', l: 'Dirección', v: s.address }, { k: 'city', l: 'Ciudad', v: s.city }, { k: 'contact', l: 'Contacto', v: s.contact }, { k: 'phone', l: 'Teléfono', v: s.phone, type: 'tel' }]);
    if (!v) return;
    if (!v.name.trim()) { toast('El sitio necesita un nombre'); return; }
    Object.assign(s, Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()])));
    if (isNew) S.sites.push(s);
    await saveSite(s);
    for (const a of S.audits.filter(a => a.siteId === s.id)) { a.siteName = s.name; saveAudit(a); }
    render();
  },

  backup: async () => {
    toast('Preparando respaldo…');
    const data = {};
    for (const s of ['audits', 'photos', 'sites', 'templates', 'meta']) data[s] = await dbAll(s);
    const blob = new Blob([JSON.stringify({ app: 'auditor-campo', version: 1, exportedAt: new Date().toISOString(), data })], { type: 'application/json' });
    const name = `respaldo-auditorias_${today()}.json`;
    S.set.lastBackup = Date.now(); await dbPut('meta', S.set);
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      openSheet(`<h3>Respaldo listo</h3><p class="muted">${name} · ${fmtSize(blob.size)}</p><div class="stack" style="margin-top:14px">
        <button class="btn block" id="bkShare">${ic('share')}Guardar en Drive / enviar</button><button class="btn sec block" id="bkDown">${ic('save')}Descargar</button></div>`, { dialog: true });
      $('#bkShare').onclick = () => { shareBlob(blob, name, 'Respaldo de auditorías'); closeSheet(); };
      $('#bkDown').onclick = () => { downloadBlob(blob, name); closeSheet(); };
    } else downloadBlob(blob, name);
    render();
  },
  setPin: () => {
    let first = '';
    pinPad('Elegí un PIN de 4 dígitos', async (v, el) => {
      if (!first) { first = v; el.querySelector('div[style]').textContent = 'Repetí el PIN'; return false; }
      if (v !== first) { first = ''; el.querySelector('div[style]').textContent = 'No coinciden. Elegí un PIN de 4 dígitos'; return false; }
      S.set.pinHash = await sha(v); await dbPut('meta', S.set); toast('Bloqueo activado'); render(); return true;
    });
  },
  persist: async () => {
    const ok = await navigator.storage?.persist?.();
    toast(ok ? 'Espacio permanente activado' : 'El navegador no lo permitió todavía. Instalá la app y probá de nuevo.'); render();
  },
  clearReports: async () => {
    if (!await confirmDlg('¿Borrar los PDF guardados?', 'Las auditorías no cambian; podés volver a generar los informes cuando quieras.', 'Borrar', true)) return;
    await dbClear('reports'); S.reports = []; S._lastBlob = null; render(); toast('PDF borrados');
  },
  offPin: async () => { if (!await confirmDlg('¿Desactivar el bloqueo?', 'La app se abrirá sin pedir PIN.', 'Desactivar')) return; S.set.pinHash = ''; await dbPut('meta', S.set); render(); }
};

function curAudit() { return getAudit(location.hash.split('/')[1]); }
function findItem(a, path) {
  const p = path.split(':');
  if (p[0] === 'c') return a.checklist.find(i => i.id === p[1]);
  return a.equipment.find(u => u.id === p[1])?.checklist.find(i => i.id === p[2]);
}

/* entradas de texto */
const I = {
  search: el => { S.ui.q = el.value; $('#alist').innerHTML = renderAuditList(filteredAudits()); },
  wiz: el => { S.ui.wiz[el.dataset.k] = el.value; },
  af: el => { const a = curAudit(); a[el.dataset.k] = el.value; saveAudit(a); },
  cmt: el => { const a = curAudit(); findItem(a, el.closest('[data-path]').dataset.path).comment = el.value; saveAudit(a); },
  fd: el => { S.draft.f[el.dataset.k] = el.value; persistDraft(); },
  set: el => { S.set[el.dataset.k] = el.value; saveSettings(); },
  tplName: el => { const t = S.templates.find(x => x.id === location.hash.split('/')[1]); t.name = el.value; clearTimeout(t._t); t._t = setTimeout(() => saveTpl({ ...t, _t: undefined }), 300); },
  tplItem: el => { const t = S.templates.find(x => x.id === location.hash.split('/')[1]); t.items.find(i => i.id === el.dataset.id).text = el.value; clearTimeout(t._t); t._t = setTimeout(() => saveTpl({ ...t, _t: undefined }), 300); }
};
/* cambios */
const C = {
  wizSite: el => { S.ui.wiz.siteId = el.value; },
  wizTpl: el => { S.ui.wiz.templateId = el.value; },
  afSite: el => { const a = curAudit(); const s = S.sites.find(x => x.id === el.value); a.siteId = s.id; a.siteName = s.name; saveAudit(a); },
  afSig: el => { const a = curAudit(); a.includeSignature = el.checked; saveAudit(a); },
  rep: el => { const r = S.ui.rep; r[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; if (el.dataset.k === 'from' || el.dataset.k === 'to') r.preset = ''; render(); },
  fdPhotos: async el => {
    const files = [...el.files]; el.value = '';
    for (const f of files) { try { const id = await fileToPhoto(f); S.draft.added.push(id); S.draft.f.photos.push(id); persistDraft(); renderDraftPhotos(); } catch (e) { toast(e.message); } }
  },
  logo: async el => {
    const f = el.files[0]; if (!f) return;
    const img = await loadImgEl(f); const k = Math.min(1, 500 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    S.set.logo = c.toDataURL('image/png'); S.set.logoW = c.width; S.set.logoH = c.height; saveSettings(); render(); toast('Logo cargado');
  },
  restore: async el => {
    const f = el.files[0]; el.value = ''; if (!f) return;
    let j; try { j = JSON.parse(await f.text()); } catch (e) { toast('El archivo no es un respaldo válido'); return; }
    if (j?.app !== 'auditor-campo' || !j.data) { toast('El archivo no es un respaldo de esta app'); return; }
    if (!await confirmDlg('¿Restaurar respaldo?', `Se reemplazarán los datos actuales por los del respaldo del ${fmtTs(Date.parse(j.exportedAt))} (${j.data.audits.length} auditorías).`, 'Restaurar', true)) return;
    for (const s of ['audits', 'photos', 'sites', 'templates', 'meta']) { await dbClear(s); for (const o of j.data[s] || []) await dbPut(s, o); }
    S.photos.clear(); await load(); S.set.activated = true; await dbPut('meta', S.set); applyTheme(); go('inicio'); toast('Datos restaurados');
  }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const fn = A[el.dataset.act]; if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el) I[el.dataset.in]?.(el, e); });
document.addEventListener('change', e => { const el = e.target.closest('[data-ch]'); if (el) C[el.dataset.ch]?.(el, e); });


/* ---------- activación ---------- */
const ACT_HASHES = ['246fe5ca81d00e1efbd3474fbd3396b2f302f828d9d8f26eebdc109277dfa55d'];
async function actHash(code) { const n = code.toUpperCase().replace(/[^A-Z0-9]/g, ''); const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('act-' + n)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function activationGate() {
  return new Promise(res => {
    document.body.classList.add('hide-nav');
    $('#view').innerHTML = `<div style="max-width:420px;margin:12vh auto 0;text-align:center">
      <img src="icons/icon-192.png" alt="" style="width:84px;height:84px;border-radius:22px">
      <h1 style="margin-top:16px">Auditor de Campo</h1>
      <p class="muted">Esta app es de uso privado. Ingresá el código de activación que te dieron.</p>
      <form id="actf" class="card" style="text-align:left;margin-top:18px">
        <label class="f" style="margin-top:0"><span>Código de activación</span><input name="c" autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX" style="text-transform:uppercase;letter-spacing:2px"></label>
        <div id="actmsg" class="small" style="color:var(--bad);min-height:20px;margin-top:6px"></div>
        <button class="btn block">Activar</button>
      </form></div>`;
    $('#actf').addEventListener('submit', async e => {
      e.preventDefault();
      const h = await actHash(e.target.c.value);
      if (ACT_HASHES.includes(h)) { S.set.activated = true; await dbPut('meta', S.set); navigator.storage?.persist?.(); document.body.classList.remove('hide-nav'); res(); }
      else { $('#actmsg').textContent = 'Código incorrecto. Revisalo e intentá de nuevo.'; navigator.vibrate?.(150); }
    });
  });
}

/* ---------- inicio ---------- */
async function load() {
  const [audits, sites, templates, reports, set] = await Promise.all([dbAll('audits'), dbAll('sites'), dbAll('templates'), dbAll('reports'), dbGet('meta', 'settings')]);
  Object.assign(S, { audits, sites, templates, reports, set: { ...DEF, ...(set || {}) } });
}
(async () => {
  try {
    await load();
    applyTheme();
    if (!S.set.activated) await activationGate();
    if (!S.set.seeded) await seed();
    navigator.storage?.persist?.();
  } catch (e) {
    $('#view').innerHTML = `<div class="empty"><h3>No se pudo abrir el almacenamiento</h3><p>${esc(e.message)}</p><p>Probá abrir la app en Chrome o Safari, fuera del modo incógnito.</p></div>`;
    return;
  }
  applyTheme(); lastRoute = location.hash; render(); restoreDraft(); showLock();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
})();
})();
