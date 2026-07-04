import JSZip from 'jszip';

// ── Canvas constants ───────────────────────────────
const CW = 1920, CH = 1080;
const PH = 820,  PW = 378;
const PX = Math.round((CW - PW) / 2);   // 771
const PY = Math.round((CH - PH) / 2);   // 130
const CR = 44;   // corner radius
const BD = 10;   // bezel thickness

// ── Presets ────────────────────────────────────────
const BKGS = [
  { c1: '#FF9A3C', c2: '#E64A19', t: 'g', lbl: 'Orange' },
  { c1: '#818cf8', c2: '#3730a3', t: 'g', lbl: 'Indigo' },
  { c1: '#38bdf8', c2: '#0c4a6e', t: 'g', lbl: 'Sky'    },
  { c1: '#2dd4bf', c2: '#134e4a', t: 'g', lbl: 'Teal'   },
  { c1: '#fb7185', c2: '#881337', t: 'g', lbl: 'Rose'   },
  { c1: '#475569', c2: '#0f172a', t: 'g', lbl: 'Night'  },
  { c1: '#f1f5f9',               t: 's', lbl: 'Light'  },
  { c1: '#fef3c7',               t: 's', lbl: 'Cream'  },
];

const PHS = [
  { col: '#111',    body: '#0d0d0d', frm: '#2a2a2a', btn: '#1a1a1a', home: 'rgba(255,255,255,0.45)', lbl: 'Black'  },
  { col: '#e8e8e8', body: '#ebebeb', frm: '#d0d0d0', btn: '#c0c0c0', home: 'rgba(0,0,0,0.2)',        lbl: 'White'  },
  { col: '#9ca3af', body: '#9ca3af', frm: '#d1d5db', btn: '#6b7280', home: 'rgba(255,255,255,0.5)',  lbl: 'Silver' },
  { col: '#d97706', body: '#92400e', frm: '#d97706', btn: '#78350f', home: 'rgba(255,255,255,0.5)',  lbl: 'Gold'   },
];

// ── State ──────────────────────────────────────────
let images   = [];
let current  = 0;
let bgIdx    = 0;
let phoneIdx = 0;
let exporting = false;

// ── DOM refs ───────────────────────────────────────
const prevCanvas  = document.getElementById('prev-canvas');
const exportCanvas = document.getElementById('export-canvas');
const gallery     = document.getElementById('gallery');
const dropzone    = document.getElementById('dropzone');
const canvasWrap  = document.getElementById('canvas-wrap');
const counter     = document.getElementById('counter');
const badge       = document.getElementById('ct');
const btnPrev     = document.getElementById('btn-prev');
const btnNext     = document.getElementById('btn-next');
const btnOne      = document.getElementById('btn-one');
const btnAll      = document.getElementById('btn-all');
const btnAllTxt   = document.getElementById('btn-all-txt');
const fileInput   = document.getElementById('fi');
const preview     = document.getElementById('preview');

// ── Build swatches ────────────────────────────────
const bgsEl = document.getElementById('bgsws');
BKGS.forEach((b, i) => {
  const el = document.createElement('div');
  el.className = 'bg-swatch' + (i === 0 ? ' active' : '');
  el.title = b.lbl;
  el.style.background = b.t === 'g'
    ? `linear-gradient(135deg, ${b.c1}, ${b.c2})`
    : b.c1;
  el.addEventListener('click', () => {
    bgIdx = i;
    bgsEl.querySelectorAll('.bg-swatch').forEach((s, j) =>
      s.classList.toggle('active', j === i));
    renderPreview();
  });
  bgsEl.appendChild(el);
});

const phsEl = document.getElementById('phsws');
PHS.forEach((p, i) => {
  const el = document.createElement('div');
  el.className = 'ph-swatch' + (i === 0 ? ' active' : '');
  el.title = p.lbl;
  el.style.background = p.col;
  el.addEventListener('click', () => {
    phoneIdx = i;
    phsEl.querySelectorAll('.ph-swatch').forEach((s, j) =>
      s.classList.toggle('active', j === i));
    renderPreview();
  });
  phsEl.appendChild(el);
});

// ── File handling ─────────────────────────────────
function loadFiles(files) {
  const valid = Array.from(files).filter(f => f.type.startsWith('image/'));
  if (!valid.length) return;

  Promise.all(valid.map(f => new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = e => resolve({ name: f.name, url: e.target.result });
    reader.readAsDataURL(f);
  }))).then(results => {
    const wasEmpty = images.length === 0;
    images = [...images, ...results];
    if (wasEmpty) current = 0;
    syncUI();
    renderPreview();
  });
}

// ── Drag & drop ───────────────────────────────────
preview.addEventListener('drop', e => {
  e.preventDefault();
  dropzone.classList.remove('drag');
  loadFiles(e.dataTransfer.files);
});
preview.addEventListener('dragover', e => {
  e.preventDefault();
  dropzone.classList.add('drag');
});
preview.addEventListener('dragleave', () => dropzone.classList.remove('drag'));

// ── UI sync ───────────────────────────────────────
function syncUI() {
  const has = images.length > 0;
  dropzone.classList.toggle('hidden', has);
  canvasWrap.classList.toggle('hidden', !has);
  counter.classList.toggle('hidden', !has);
  gallery.classList.toggle('hidden', !has);
  btnOne.classList.toggle('hidden', !has);
  btnAll.classList.toggle('hidden', !has);
  badge.classList.toggle('hidden', !has);
  btnPrev.classList.toggle('hidden', images.length <= 1);
  btnNext.classList.toggle('hidden', images.length <= 1);

  if (has) {
    badge.textContent = images.length + ' image' + (images.length !== 1 ? 's' : '');
    btnAllTxt.textContent = `Export all (${images.length})`;
    counter.textContent = `${current + 1} / ${images.length}  ·  ${images[current].name}`;
  }
  rebuildGallery();
}

function rebuildGallery() {
  gallery.innerHTML = '';
  images.forEach((img, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'thumb' + (i === current ? ' active' : '');
    wrap.addEventListener('click', () => selectImage(i));

    const im = document.createElement('img');
    im.src = img.url;
    im.alt = `Screenshot ${i + 1}`;

    const num = document.createElement('div');
    num.className = 'thumb-num';
    num.textContent = i + 1;

    const rm = document.createElement('button');
    rm.className = 'thumb-rm';
    rm.innerHTML = '&times;';
    rm.setAttribute('aria-label', `Remove image ${i + 1}`);
    rm.addEventListener('click', e => { e.stopPropagation(); removeImage(i); });

    wrap.append(im, num, rm);
    gallery.appendChild(wrap);
  });
}

function selectImage(i) { current = i; syncUI(); renderPreview(); }

function navigate(dir) {
  current = (current + dir + images.length) % images.length;
  syncUI();
  renderPreview();
}

function removeImage(i) {
  images.splice(i, 1);
  current = Math.min(current, Math.max(0, images.length - 1));
  syncUI();
  if (images.length) renderPreview();
}

// ── Canvas rendering ──────────────────────────────
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload  = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function renderMockup(canvas, imgSrc, bg, phone) {
  const ctx = canvas.getContext('2d');
  canvas.width  = CW;
  canvas.height = CH;

  // ── Background
  if (bg.t === 'g') {
    const g = ctx.createLinearGradient(0, 0, CW * 0.6, CH);
    g.addColorStop(0, bg.c1);
    g.addColorStop(1, bg.c2);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = bg.c1;
  }
  ctx.fillRect(0, 0, CW, CH);

  // ── Phone shadow
  ctx.save();
  ctx.shadowColor   = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur    = 80;
  ctx.shadowOffsetY = 28;
  ctx.beginPath();
  ctx.roundRect(PX, PY, PW, PH, CR);
  ctx.fillStyle = phone.body;
  ctx.fill();
  ctx.restore();

  // ── Phone body
  ctx.beginPath();
  ctx.roundRect(PX, PY, PW, PH, CR);
  ctx.fillStyle = phone.body;
  ctx.fill();

  // ── Frame edge
  ctx.beginPath();
  ctx.roundRect(PX + 1, PY + 1, PW - 2, PH - 2, CR - 1);
  ctx.strokeStyle = phone.frm;
  ctx.lineWidth   = 1.5;
  ctx.stroke();

  // ── Screenshot (clipped to screen area)
  const sx  = PX + BD;
  const sy  = PY + BD;
  const sw  = PW - BD * 2;
  const sh  = PH - BD * 2;
  const scr = Math.max(CR - BD + 3, 0);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, scr);
  ctx.clip();

  const img = await loadImage(imgSrc);
  const ia  = img.naturalWidth / img.naturalHeight;
  const sa  = sw / sh;
  let dw, dh, dx, dy;
  if (ia > sa) {
    dh = sh; dw = ia * dh; dy = sy; dx = sx - (dw - sw) / 2;
  } else {
    dw = sw; dh = dw / ia; dx = sx; dy = sy - (dh - sh) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();

  // ── Dynamic island
  const diW = 108, diH = 30;
  ctx.beginPath();
  ctx.roundRect(PX + PW / 2 - diW / 2, PY + BD + 6, diW, diH, diH / 2);
  ctx.fillStyle = phone.body;
  ctx.fill();

  // ── Home indicator
  ctx.beginPath();
  ctx.roundRect(PX + PW / 2 - 60, PY + PH - BD - 14, 120, 4, 2);
  ctx.fillStyle = phone.home;
  ctx.fill();

  // ── Volume buttons (left side)
  [[PY + 110, 52], [PY + 185, 72], [PY + 275, 72]].forEach(([by, bh]) => {
    ctx.beginPath();
    ctx.roundRect(PX - 5, by, 5, bh, 2.5);
    ctx.fillStyle = phone.btn;
    ctx.fill();
  });

  // ── Power button (right side)
  ctx.beginPath();
  ctx.roundRect(PX + PW, PY + 200, 5, 90, 2.5);
  ctx.fillStyle = phone.btn;
  ctx.fill();
}

async function renderPreview() {
  if (!images[current]) return;
  await renderMockup(prevCanvas, images[current].url, BKGS[bgIdx], PHS[phoneIdx]);
}

// ── Export: single image ──────────────────────────
async function exportOne() {
  if (!images[current] || exporting) return;
  await renderMockup(exportCanvas, images[current].url, BKGS[bgIdx], PHS[phoneIdx]);

  const blob = await new Promise(r => exportCanvas.toBlob(r, 'image/png'));
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `mockup_${images[current].name.replace(/\.[^.]+$/, '')}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ── Export: all as ZIP ────────────────────────────
async function exportAll() {
  if (exporting || !images.length) return;
  exporting = true;
  btnAll.disabled = true;

  const zip    = new JSZip();
  const folder = zip.folder('mockups');

  for (let i = 0; i < images.length; i++) {
    btnAllTxt.textContent = `Processing ${i + 1} / ${images.length}…`;
    await renderMockup(exportCanvas, images[i].url, BKGS[bgIdx], PHS[phoneIdx]);
    const blob  = await new Promise(r => exportCanvas.toBlob(r, 'image/png'));
    const fname = `mockup_${String(i + 1).padStart(2, '0')}_${images[i].name.replace(/\.[^.]+$/, '')}.png`;
    folder.file(fname, blob);
  }

  btnAllTxt.textContent = 'Creating ZIP…';
  const content = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  const url     = URL.createObjectURL(content);
  const a       = document.createElement('a');
  a.href        = url;
  a.download    = 'mockups.zip';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);

  exporting = false;
  btnAll.disabled = false;
  btnAllTxt.textContent = `Export all (${images.length})`;
}

// ── Wire up events ────────────────────────────────
fileInput.addEventListener('change', e => loadFiles(e.target.files));
document.getElementById('btn-add').addEventListener('click', () => fileInput.click());
dropzone.addEventListener('click', () => fileInput.click());
btnOne.addEventListener('click', exportOne);
btnAll.addEventListener('click', exportAll);
btnPrev.addEventListener('click', () => navigate(-1));
btnNext.addEventListener('click', () => navigate(1));

// Keyboard navigation
document.addEventListener('keydown', e => {
  if (!images.length) return;
  if (e.key === 'ArrowLeft')  navigate(-1);
  if (e.key === 'ArrowRight') navigate(1);
});
