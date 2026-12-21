/* Utility toolkit UI (Group 5): QR Code Generator, Resume Builder,
 * JSON Formatter, Age Calculator, CGPA Calculator.
 * All processing is local. Resume/CGPA autosave uses localStorage
 * only, with explicit clear controls. */
import {
  buildQrPayload, encodeQr, qrToSvg, contrastRatio,
  parseDateOnly, exactAge, formatDateOnly,
  computeCgpa, marksPercentage, GRADE_SCALES,
  formatJson, jsonErrorLocation,
  RESUME_TEMPLATES, emptyResume, sampleResume, normalizeResume,
  resumeSections, resumeContactLine, resumeDocxParts
} from './utility-core.js';

function h(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function field(labelText, control) {
  const wrap = h('div', 'util-field');
  const label = h('label', '', labelText);
  if (control.id) label.htmlFor = control.id;
  wrap.append(label, control);
  return wrap;
}

function input(id, type = 'text', attrs = {}) {
  const node = h('input');
  node.id = id;
  node.type = type;
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

function textarea(id, rows = 4, placeholder = '') {
  const node = h('textarea');
  node.id = id;
  node.rows = rows;
  if (placeholder) node.placeholder = placeholder;
  return node;
}

function select(id, options) {
  const node = h('select');
  node.id = id;
  for (const [value, label] of options) {
    const option = h('option', '', label);
    option.value = value;
    node.append(option);
  }
  return node;
}

function button(label, className = 'doc-btn doc-btn-soft') {
  const node = h('button', className, label);
  node.type = 'button';
  return node;
}

function statusLine() {
  const node = h('p', 'util-status');
  node.setAttribute('role', 'status');
  node.setAttribute('aria-live', 'polite');
  return node;
}

function setStatus(node, message, kind = '') {
  node.textContent = message;
  node.className = 'util-status' + (kind ? ` is-${kind}` : '');
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = h('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function ensureScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const script = h('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.append(script);
  });
}

/* ------------------------------------------------------------------ */
/* QR Code Generator                                                   */
/* ------------------------------------------------------------------ */

const QR_TYPES = [
  ['url', 'URL'],
  ['wifi', 'Wi-Fi'],
  ['vcard', 'Contact card'],
  ['whatsapp', 'WhatsApp'],
  ['text', 'Text'],
  ['email', 'Email'],
  ['sms', 'SMS'],
  ['tel', 'Phone call']
];

function qrFieldsFor(type) {
  switch (type) {
    case 'url': return [['url', 'Web address', 'input', 'letitedit.com']];
    case 'text': return [['text', 'Text', 'textarea', 'Any short text']];
    case 'wifi': return [
      ['ssid', 'Network name (SSID)', 'input', 'Home Wi-Fi'],
      ['password', 'Password', 'input', 'Wi-Fi password'],
      ['security', 'Security', 'select', [['WPA', 'WPA / WPA2 / WPA3'], ['WEP', 'WEP (old)'], ['nopass', 'No password']]],
      ['hidden', 'Hidden network', 'checkbox']
    ];
    case 'vcard': return [
      ['name', 'Full name', 'input', 'Ayesha Khan'],
      ['phone', 'Phone', 'input', '+92 300 1234567'],
      ['email', 'Email', 'input', 'name@example.com'],
      ['org', 'Company', 'input', ''],
      ['title', 'Job title', 'input', ''],
      ['url', 'Website', 'input', 'https://example.com'],
      ['address', 'Address', 'input', '']
    ];
    case 'whatsapp': return [
      ['phone', 'WhatsApp number with country code', 'input', '+92 300 1234567'],
      ['message', 'Pre-filled message (optional)', 'textarea', 'Hello, I saw your shop QR code']
    ];
    case 'email': return [
      ['email', 'Email address', 'input', 'name@example.com'],
      ['subject', 'Subject (optional)', 'input', ''],
      ['body', 'Message (optional)', 'textarea', '']
    ];
    case 'sms': return [
      ['phone', 'Phone number with country code', 'input', '+92 300 1234567'],
      ['message', 'Message (optional)', 'textarea', '']
    ];
    case 'tel': return [['phone', 'Phone number with country code', 'input', '+92 300 1234567']];
    default: return [];
  }
}

function initQr(app) {
  let type = 'url';
  let current = null; /* { modules, payload } */

  const tabs = h('div', 'util-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'QR code type');
  const fieldsBox = h('div', 'util-grid');
  const status = statusLine();
  const warn = h('p', 'util-warn');
  warn.hidden = true;

  const levelSelect = select('qr-level', [
    ['L', 'L — smallest pattern (~7% damage tolerance)'],
    ['M', 'M — balanced (~15%)'],
    ['Q', 'Q — print-safe (~25%)'],
    ['H', 'H — toughest (~30%)']
  ]);
  levelSelect.value = 'M';
  const sizeSelect = select('qr-size', [
    ['512', '512 × 512 px'], ['1024', '1024 × 1024 px'], ['2048', '2048 × 2048 px']
  ]);
  sizeSelect.value = '1024';
  const fgInput = input('qr-fg', 'color');
  fgInput.value = '#0f172a';
  const bgInput = input('qr-bg', 'color');
  bgInput.value = '#ffffff';
  const fgRow = h('div', 'util-color-row');
  fgRow.append(fgInput, h('span', '', 'Dark modules'));
  const bgRow = h('div', 'util-color-row');
  bgRow.append(bgInput, h('span', '', 'Background'));

  const canvas = h('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'QR code preview');
  const previewMeta = h('p', 'doc-hint');
  const preview = h('div', 'util-qr-preview');
  preview.append(canvas, previewMeta);

  const pngBtn = button('Download PNG', 'doc-btn doc-btn-primary');
  const svgBtn = button('Download SVG');
  const actions = h('div', 'util-actions');
  actions.append(pngBtn, svgBtn);

  const controls = h('div', 'doc-stack');
  controls.append(
    tabs, fieldsBox,
    (() => {
      const grid = h('div', 'util-grid');
      grid.append(
        field('Error correction', levelSelect),
        field('PNG size', sizeSelect),
        field('Foreground colour', fgRow),
        field('Background colour', bgRow)
      );
      return grid;
    })(),
    warn, actions, status
  );
  const wrap = h('div', 'util-qr-wrap');
  wrap.append(controls, preview);
  app.replaceChildren(wrap);

  const tabButtons = new Map();
  for (const [value, label] of QR_TYPES) {
    const tab = button(label, 'util-tab');
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', value === type ? 'true' : 'false');
    tab.addEventListener('click', () => {
      type = value;
      for (const [v, b] of tabButtons) b.setAttribute('aria-selected', v === type ? 'true' : 'false');
      renderFields();
      update();
    });
    tabButtons.set(value, tab);
    tabs.append(tab);
  }

  const controlsByName = new Map();
  function renderFields() {
    controlsByName.clear();
    fieldsBox.replaceChildren();
    for (const [name, label, kind, extra] of qrFieldsFor(type)) {
      let control;
      if (kind === 'textarea') control = textarea(`qr-${name}`, 3, extra || '');
      else if (kind === 'select') control = select(`qr-${name}`, extra);
      else if (kind === 'checkbox') {
        control = input(`qr-${name}`, 'checkbox');
        const wrapCheck = h('label', 'util-check');
        wrapCheck.append(control, h('span', '', label));
        controlsByName.set(name, control);
        fieldsBox.append(wrapCheck);
        control.addEventListener('input', update);
        continue;
      } else control = input(`qr-${name}`, 'text', extra ? { placeholder: extra } : {});
      if (name === 'password') control.type = 'text';
      control.autocomplete = 'off';
      controlsByName.set(name, control);
      fieldsBox.append(field(label, control));
      control.addEventListener('input', update);
      control.addEventListener('change', update);
    }
    if (type === 'url') controlsByName.get('url').value = 'https://letitedit.com';
  }

  function collect() {
    const values = {};
    for (const [name, control] of controlsByName) {
      values[name] = control.type === 'checkbox' ? control.checked : control.value;
    }
    return values;
  }

  function draw() {
    if (!current) return;
    const { modules } = current;
    const quiet = 4;
    const scale = 12;
    const size = (modules.length + quiet * 2) * scale;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bgInput.value;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = fgInput.value;
    for (let r = 0; r < modules.length; r++) {
      for (let c = 0; c < modules.length; c++) {
        if (modules[r][c]) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
      }
    }
  }

  function update() {
    warn.hidden = true;
    try {
      const payload = buildQrPayload(type, collect());
      const encoded = encodeQr(payload, levelSelect.value);
      current = { ...encoded, payload };
      draw();
      previewMeta.textContent =
        `Version ${encoded.version} · ${encoded.size}×${encoded.size} modules · level ${encoded.level} · ` +
        `${new TextEncoder().encode(payload).length} bytes encoded`;
      const ratio = contrastRatio(fgInput.value, bgInput.value);
      if (Number.isFinite(ratio) && ratio < 3) {
        warn.textContent = `Low contrast (${ratio.toFixed(1)}:1) — many scanners will fail. Use much darker modules on a light background.`;
        warn.hidden = false;
      } else if (type === 'wifi') {
        warn.textContent = 'This code contains your Wi-Fi password in readable form. Only display it where you would share the password itself.';
        warn.hidden = false;
      }
      setStatus(status, 'Code ready — test-scan it with your phone before printing.', 'ok');
      pngBtn.disabled = false;
      svgBtn.disabled = false;
    } catch (err) {
      current = null;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      previewMeta.textContent = 'Fill in the fields to generate a code.';
      setStatus(status, err.message, 'error');
      pngBtn.disabled = true;
      svgBtn.disabled = true;
    }
  }

  for (const control of [levelSelect, sizeSelect, fgInput, bgInput]) {
    control.addEventListener('input', update);
    control.addEventListener('change', update);
  }

  pngBtn.addEventListener('click', () => {
    if (!current) return;
    const target = Number(sizeSelect.value);
    const out = h('canvas');
    out.width = target;
    out.height = target;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, 0, 0, target, target);
    out.toBlob((blob) => {
      if (blob) downloadBlob(blob, `letitedit-qr-${type}.png`);
    }, 'image/png');
  });

  svgBtn.addEventListener('click', () => {
    if (!current) return;
    const svg = qrToSvg(current.modules, { foreground: fgInput.value, background: bgInput.value });
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `letitedit-qr-${type}.svg`);
  });

  renderFields();
  update();
}

/* ------------------------------------------------------------------ */
/* Resume Builder                                                      */
/* ------------------------------------------------------------------ */

const RESUME_STORAGE_KEY = 'letitedit-resume-v1';

function initResume(app) {
  let resume = emptyResume();
  try {
    const saved = localStorage.getItem(RESUME_STORAGE_KEY);
    if (saved) resume = normalizeResume(JSON.parse(saved));
  } catch { /* storage unavailable: editor still works in-memory */ }

  const status = statusLine();
  const editor = h('div', 'doc-stack');
  const preview = h('div', 'util-resume-preview');
  preview.setAttribute('aria-label', 'Resume preview');
  const layout = h('div', 'util-resume-layout');
  layout.append(editor, preview);
  app.replaceChildren(layout, status);

  let saveTimer = null;
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(resume));
      } catch { /* private mode etc: ignore */ }
    }, 300);
  }

  function renderPreview() {
    const template = RESUME_TEMPLATES.find((t) => t.id === resume.template) || RESUME_TEMPLATES[0];
    preview.style.setProperty('--resume-accent', template.accent);
    preview.dataset.layout = template.layout || 'classic';
    preview.replaceChildren();
    preview.append(h('h3', '', resume.contact.name.trim() || 'Your Name'));
    if (resume.contact.title.trim()) preview.append(h('p', 'util-resume-role', resume.contact.title.trim()));
    const contactLine = resumeContactLine(resume);
    if (contactLine) preview.append(h('p', 'util-resume-contact', contactLine));
    const sections = resumeSections(resume);
    if (!sections.length) {
      preview.append(h('p', 'doc-hint', 'Start filling in sections — or load the sample — and the preview appears here.'));
    }
    for (const section of sections) {
      preview.append(h('h4', '', section.heading));
      for (const paragraph of section.paragraphs || []) preview.append(h('p', '', paragraph));
      for (const entry of section.entries || []) {
        preview.append(h('p', 'util-resume-entry-title',
          entry.meta ? `${entry.title}  ·  ${entry.meta}` : entry.title));
        if (entry.bullets.length) {
          const list = h('ul');
          for (const bullet of entry.bullets) list.append(h('li', '', bullet));
          preview.append(list);
        }
      }
    }
  }

  function textField(labelText, value, onInput, attrs = {}) {
    const control = input('', 'text', attrs);
    control.value = value;
    control.autocomplete = 'off';
    control.addEventListener('input', () => { onInput(control.value); persist(); renderPreview(); });
    return field(labelText, control);
  }

  function areaField(labelText, value, onInput, rows = 4, placeholder = '') {
    const control = textarea('', rows, placeholder);
    control.value = value;
    control.addEventListener('input', () => { onInput(control.value); persist(); renderPreview(); });
    return field(labelText, control);
  }

  function entryList(title, items, fields, blank) {
    const box = h('div', 'doc-stack');
    box.append(h('h3', 'util-section-title', title));
    items.forEach((item, index) => {
      const entry = h('div', 'util-entry');
      const head = h('div', 'util-entry-head');
      head.append(h('strong', '', `${title.replace(/s$/, '')} ${index + 1}`));
      const controls = h('div', 'util-actions');
      const up = button('↑ Up');
      up.disabled = index === 0;
      up.setAttribute('aria-label', `Move ${title} entry ${index + 1} up`);
      up.addEventListener('click', () => {
        [items[index - 1], items[index]] = [items[index], items[index - 1]];
        persist(); renderEditor();
      });
      const down = button('↓ Down');
      down.disabled = index === items.length - 1;
      down.setAttribute('aria-label', `Move ${title} entry ${index + 1} down`);
      down.addEventListener('click', () => {
        [items[index + 1], items[index]] = [items[index], items[index + 1]];
        persist(); renderEditor();
      });
      const remove = button('Remove', 'doc-btn doc-btn-danger');
      remove.addEventListener('click', () => {
        items.splice(index, 1);
        if (!items.length) items.push({ ...blank });
        persist(); renderEditor();
      });
      controls.append(up, down, remove);
      head.append(controls);
      entry.append(head);
      const grid = h('div', 'util-grid');
      for (const [key, label, kind] of fields) {
        if (kind === 'area') {
          entry.append(areaField(label, item[key], (v) => { item[key] = v; }, 4,
            key === 'bullets' ? 'One achievement per line' : ''));
        } else {
          grid.append(textField(label, item[key], (v) => { item[key] = v; }));
        }
      }
      entry.insertBefore(grid, entry.children[1] || null);
      box.append(entry);
    });
    const add = button(`+ Add ${title.replace(/s$/, '').toLowerCase()}`);
    add.addEventListener('click', () => {
      if (items.length >= 30) { setStatus(status, 'That is plenty of entries — 30 is the limit here.', 'error'); return; }
      items.push({ ...blank });
      persist(); renderEditor();
    });
    box.append(add);
    return box;
  }

  function renderEditor() {
    editor.replaceChildren();

    const templateRow = h('div', 'util-template-row');
    templateRow.setAttribute('role', 'group');
    templateRow.setAttribute('aria-label', 'Resume template');
    for (const template of RESUME_TEMPLATES) {
      const btn = button('', 'util-template-btn');
      const swatch = h('span', 'util-swatch');
      swatch.style.background = template.accent;
      btn.append(swatch, h('span', '', template.name));
      btn.setAttribute('aria-pressed', resume.template === template.id ? 'true' : 'false');
      btn.addEventListener('click', () => { resume.template = template.id; persist(); renderEditor(); });
      templateRow.append(btn);
    }
    editor.append(h('h3', 'util-section-title', 'Template'), templateRow);

    const contactGrid = h('div', 'util-grid');
    contactGrid.append(
      textField('Full name', resume.contact.name, (v) => { resume.contact.name = v; }),
      textField('Job title', resume.contact.title, (v) => { resume.contact.title = v; }),
      textField('Email', resume.contact.email, (v) => { resume.contact.email = v; }),
      textField('Phone', resume.contact.phone, (v) => { resume.contact.phone = v; }),
      textField('Location', resume.contact.location, (v) => { resume.contact.location = v; }),
      textField('Link (LinkedIn / portfolio)', resume.contact.link, (v) => { resume.contact.link = v; })
    );
    editor.append(h('h3', 'util-section-title', 'Contact'), contactGrid);
    editor.append(areaField('Professional summary', resume.summary,
      (v) => { resume.summary = v; }, 4, 'Two or three sentences: experience, strengths, what you are looking for.'));
    editor.append(entryList('Experience', resume.experience, [
      ['role', 'Job title'], ['company', 'Company'], ['period', 'Period (e.g. 2023 — Present)'],
      ['bullets', 'Achievements (one per line)', 'area']
    ], { role: '', company: '', period: '', bullets: '' }));
    editor.append(entryList('Education', resume.education, [
      ['degree', 'Degree / qualification'], ['school', 'School / university'],
      ['period', 'Period'], ['detail', 'Detail (optional)', 'area']
    ], { degree: '', school: '', period: '', detail: '' }));
    editor.append(areaField('Skills (comma separated)', resume.skills,
      (v) => { resume.skills = v; }, 3, 'Customer support, Excel, Urdu, English'));
    editor.append(entryList('Projects', resume.projects, [
      ['name', 'Project name'], ['detail', 'What you did and the result', 'area']
    ], { name: '', detail: '' }));
    editor.append(textField('Languages', resume.languages, (v) => { resume.languages = v; }));

    const actions = h('div', 'util-actions');
    const pdfBtn = button('Download PDF', 'doc-btn doc-btn-primary');
    pdfBtn.addEventListener('click', () => exportResumePdf(resume, status));
    const docxBtn = button('Download DOCX', 'doc-btn doc-btn-primary');
    docxBtn.addEventListener('click', () => exportResumeDocx(resume, status));
    const sampleBtn = button('Load sample');
    sampleBtn.addEventListener('click', () => {
      resume = sampleResume();
      persist(); renderEditor();
      setStatus(status, 'Sample loaded — replace it with your own details.', 'ok');
    });
    const exportBtn = button('Export JSON backup');
    exportBtn.addEventListener('click', () => {
      downloadBlob(new Blob([JSON.stringify(resume, null, 2)], { type: 'application/json' }),
        'letitedit-resume.json');
    });
    const importLabel = h('label', 'doc-btn doc-btn-soft', 'Import JSON');
    importLabel.style.minHeight = '44px';
    importLabel.style.display = 'inline-flex';
    importLabel.style.alignItems = 'center';
    importLabel.style.cursor = 'pointer';
    const importInput = input('', 'file', { accept: '.json,application/json' });
    importInput.hidden = true;
    importInput.addEventListener('change', async () => {
      const file = importInput.files[0];
      if (!file) return;
      try {
        resume = normalizeResume(JSON.parse(await file.text()));
        persist(); renderEditor();
        setStatus(status, 'Resume imported from JSON.', 'ok');
      } catch {
        setStatus(status, 'That file is not a valid resume JSON export.', 'error');
      }
    });
    importLabel.append(importInput);
    const clearBtn = button('Clear all data', 'doc-btn doc-btn-danger');
    clearBtn.addEventListener('click', () => {
      resume = emptyResume();
      try { localStorage.removeItem(RESUME_STORAGE_KEY); } catch { /* ignore */ }
      renderEditor();
      setStatus(status, 'All resume data cleared from this browser.', 'ok');
    });
    actions.append(pdfBtn, docxBtn, sampleBtn, exportBtn, importLabel, clearBtn);
    editor.append(actions);
    renderPreview();
  }

  renderEditor();
}

function resumeFilename(resume, ext) {
  const name = (resume.contact.name || 'resume').trim().toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'resume';
  return `${name}-resume.${ext}`;
}

/* Real-text PDF via vendored pdf-lib: selectable text, A4, flowing
 * pages with a warning past two pages instead of shrinking type. */
async function exportResumePdf(resume, status) {
  try {
    setStatus(status, 'Building your PDF…');
    await ensureScript('/vendor/pdf-lib/pdf-lib.min.js');
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const doc = await PDFDocument.create();
    const regular = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const template = RESUME_TEMPLATES.find((t) => t.id === resume.template) || RESUME_TEMPLATES[0];
    const accentHex = template.accent.replace('#', '');
    const accent = rgb(
      parseInt(accentHex.slice(0, 2), 16) / 255,
      parseInt(accentHex.slice(2, 4), 16) / 255,
      parseInt(accentHex.slice(4, 6), 16) / 255
    );
    const ink = rgb(0.06, 0.09, 0.16);
    const muted = rgb(0.28, 0.33, 0.41);
    const pageWidth = 595.28;
    const pageHeight = 841.89;
    const margin = 54;
    const maxWidth = pageWidth - margin * 2;
    let page = doc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - margin;

    const wrap = (text, font, size) => {
      const words = String(text).split(/\s+/).filter(Boolean);
      const lines = [];
      let line = '';
      for (const word of words) {
        const trial = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(trial, size) > maxWidth && line) {
          lines.push(line);
          line = word;
        } else line = trial;
      }
      if (line) lines.push(line);
      return lines.length ? lines : [''];
    };
    const ensureSpace = (needed) => {
      if (y - needed < margin) {
        page = doc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
    };
    const draw = (text, { font = regular, size = 10.5, color = ink, gapAfter = 4, indent = 0 } = {}) => {
      for (const line of wrap(text, font, size)) {
        ensureSpace(size + 4);
        page.drawText(line, { x: margin + indent, y: y - size, size, font, color });
        y -= size + 4;
      }
      y -= gapAfter;
    };

    draw(resume.contact.name.trim() || 'Your Name', { font: bold, size: 22, color: accent, gapAfter: 2 });
    if (resume.contact.title.trim()) draw(resume.contact.title.trim(), { size: 12.5, color: muted, gapAfter: 2 });
    const contactLine = resumeContactLine(resume);
    if (contactLine) draw(contactLine, { size: 9.5, color: muted, gapAfter: 10 });

    for (const section of resumeSections(resume)) {
      ensureSpace(30);
      draw(section.heading.toUpperCase(), { font: bold, size: 11.5, color: accent, gapAfter: 1 });
      page.drawLine({
        start: { x: margin, y: y + 2 }, end: { x: pageWidth - margin, y: y + 2 },
        thickness: 1.2, color: accent
      });
      y -= 6;
      for (const paragraph of section.paragraphs || []) draw(paragraph);
      for (const entry of section.entries || []) {
        draw(entry.meta ? `${entry.title}  (${entry.meta})` : entry.title,
          { font: bold, size: 10.5, gapAfter: 1 });
        for (const bullet of entry.bullets) draw(`•  ${bullet}`, { indent: 12, gapAfter: 1 });
        y -= 4;
      }
      y -= 6;
    }

    const pages = doc.getPageCount();
    const bytes = await doc.save();
    downloadBlob(new Blob([bytes], { type: 'application/pdf' }), resumeFilename(resume, 'pdf'));
    setStatus(status, pages > 2
      ? `PDF downloaded (${pages} pages). That is long for most applications — consider trimming to two pages.`
      : `PDF downloaded (${pages} page${pages === 1 ? '' : 's'}, selectable text).`, 'ok');
  } catch (err) {
    setStatus(status, `PDF export failed: ${err.message}`, 'error');
  }
}

async function exportResumeDocx(resume, status) {
  try {
    setStatus(status, 'Building your DOCX…');
    await ensureScript('/vendor/jszip/jszip.min.js');
    const zip = new window.JSZip();
    for (const [path, content] of Object.entries(resumeDocxParts(resume))) {
      zip.file(path, content);
    }
    const blob = await zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
    downloadBlob(blob, resumeFilename(resume, 'docx'));
    setStatus(status, 'DOCX downloaded — opens in Word and Google Docs with editable text.', 'ok');
  } catch (err) {
    setStatus(status, `DOCX export failed: ${err.message}`, 'error');
  }
}

/* ------------------------------------------------------------------ */
/* JSON Formatter & Validator                                          */
/* ------------------------------------------------------------------ */

function initJson(app) {
  const status = statusLine();
  const inputArea = textarea('json-input', 12, 'Paste JSON here, e.g. {"name":"LetitEdit","tools":44}');
  inputArea.className = 'util-json-input';
  inputArea.spellcheck = false;
  const output = h('pre', 'util-json-output');
  output.textContent = 'Formatted output appears here.';
  const indentSelect = select('json-indent', [['2', '2 spaces'], ['4', '4 spaces'], ['tab', 'Tabs']]);
  const sortCheck = input('json-sort', 'checkbox');
  const sortWrap = h('label', 'util-check');
  sortWrap.append(sortCheck, h('span', '', 'Sort keys A–Z'));

  const formatBtn = button('Format / Beautify', 'doc-btn doc-btn-primary');
  const minifyBtn = button('Minify');
  const validateBtn = button('Validate only');
  const copyBtn = button('Copy result');
  const downloadBtn = button('Download .json');
  const sampleBtn = button('Load sample');
  const clearBtn = button('Clear', 'doc-btn doc-btn-danger');
  const fileLabel = h('label', 'doc-btn doc-btn-soft', 'Open .json file');
  fileLabel.style.minHeight = '44px';
  fileLabel.style.display = 'inline-flex';
  fileLabel.style.alignItems = 'center';
  fileLabel.style.cursor = 'pointer';
  const fileInput = input('', 'file', { accept: '.json,application/json,text/plain' });
  fileInput.hidden = true;
  fileLabel.append(fileInput);

  const controls = h('div', 'util-grid');
  controls.append(field('Indentation', indentSelect), sortWrap);
  const actions = h('div', 'util-actions');
  actions.append(formatBtn, minifyBtn, validateBtn, copyBtn, downloadBtn, fileLabel, sampleBtn, clearBtn);
  app.replaceChildren(
    field('JSON input', inputArea), controls, actions, status,
    h('h3', 'util-section-title', 'Result'), output
  );

  let lastOutput = '';
  function run(mode) {
    const text = inputArea.value;
    if (!text.trim()) {
      setStatus(status, 'Paste or open some JSON first.', 'error');
      return;
    }
    if (new TextEncoder().encode(text).length > 5 * 1000 * 1000) {
      setStatus(status, 'That input is over 5 MB — use a desktop editor or jq for files that large.', 'error');
      return;
    }
    if (mode === 'validate') {
      const error = jsonErrorLocation(text);
      if (error) {
        setStatus(status, `Invalid JSON — line ${error.line}, column ${error.column}: ${error.message}`, 'error');
      } else {
        setStatus(status, 'Valid JSON. No syntax errors found.', 'ok');
      }
      return;
    }
    const indent = indentSelect.value === 'tab' ? '\t' : Number(indentSelect.value);
    const result = formatJson(text, {
      indent, sortKeys: sortCheck.checked, minify: mode === 'minify'
    });
    if (!result.ok) {
      const { line, column, message } = result.error;
      setStatus(status, `Invalid JSON — line ${line}, column ${column}: ${message}`, 'error');
      output.textContent = 'Fix the error above and try again. Your input is unchanged.';
      lastOutput = '';
      return;
    }
    lastOutput = result.output;
    output.textContent = result.output;
    setStatus(status,
      `${mode === 'minify' ? 'Minified' : 'Formatted'} — ${result.stats.topLevel}, ` +
      `${result.stats.lines} line${result.stats.lines === 1 ? '' : 's'}, ${result.stats.bytes} bytes` +
      `${sortCheck.checked ? ', keys sorted' : ''}.`, 'ok');
  }

  formatBtn.addEventListener('click', () => run('format'));
  minifyBtn.addEventListener('click', () => run('minify'));
  validateBtn.addEventListener('click', () => run('validate'));
  copyBtn.addEventListener('click', async () => {
    if (!lastOutput) { setStatus(status, 'Format or minify first, then copy the result.', 'error'); return; }
    try {
      await navigator.clipboard.writeText(lastOutput);
      setStatus(status, 'Result copied to clipboard.', 'ok');
    } catch {
      setStatus(status, 'Clipboard access was blocked — select the result text and copy manually.', 'error');
    }
  });
  downloadBtn.addEventListener('click', () => {
    if (!lastOutput) { setStatus(status, 'Format or minify first, then download the result.', 'error'); return; }
    downloadBlob(new Blob([lastOutput], { type: 'application/json' }), 'letitedit-formatted.json');
  });
  sampleBtn.addEventListener('click', () => {
    inputArea.value = '{"site":"LetitEdit","tools":44,"local":true,"categories":["QR","PDF","Image"],"nested":{"b":2,"a":1}}';
    run('format');
  });
  clearBtn.addEventListener('click', () => {
    inputArea.value = '';
    output.textContent = 'Formatted output appears here.';
    lastOutput = '';
    setStatus(status, 'Cleared.');
  });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    if (file.size > 5 * 1000 * 1000) {
      setStatus(status, 'That file is over 5 MB — use a desktop editor or jq for files that large.', 'error');
      return;
    }
    inputArea.value = await file.text();
    run('format');
  });
  inputArea.addEventListener('input', () => {
    if (!inputArea.value.trim()) { setStatus(status, ''); return; }
    const error = jsonErrorLocation(inputArea.value);
    if (error) setStatus(status, `Line ${error.line}, column ${error.column}: ${error.message}`, 'error');
    else setStatus(status, 'Valid JSON so far — format, minify or sort when ready.', 'ok');
  });
}

/* ------------------------------------------------------------------ */
/* Age Calculator                                                      */
/* ------------------------------------------------------------------ */

function initAge(app) {
  const status = statusLine();
  const dobInput = input('age-dob', 'date');
  const onInput = input('age-on', 'date');
  const today = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  onInput.value = iso(today);
  const result = h('div', 'util-result');
  result.hidden = true;

  const grid = h('div', 'util-grid');
  grid.append(field('Date of birth', dobInput), field('Age as of date', onInput));
  app.replaceChildren(grid, status, result);

  function update() {
    result.hidden = true;
    if (!dobInput.value) {
      setStatus(status, 'Choose a date of birth to calculate the exact age.');
      return;
    }
    const dob = parseDateOnly(dobInput.value);
    const on = parseDateOnly(onInput.value || iso(today));
    if (!dob || !on) {
      setStatus(status, 'Enter valid calendar dates.', 'error');
      return;
    }
    try {
      const age = exactAge(dob, on);
      result.replaceChildren();
      result.append(h('strong', 'util-big',
        `${age.years} years, ${age.months} months, ${age.days} days`));
      const list = h('ul');
      const items = [
        `Born on ${formatDateOnly(dob)} (${age.bornWeekday})`,
        `Age as of ${formatDateOnly(on)}`,
        `Total: ${age.totalDays.toLocaleString()} days · ${age.totalWeeks.toLocaleString()} weeks · ${age.totalMonths} months`,
        `Next birthday: ${formatDateOnly(age.nextBirthday)} — turning ${age.turningAge} in ${age.daysToNextBirthday} day${age.daysToNextBirthday === 1 ? '' : 's'}`
      ];
      for (const item of items) list.append(h('li', '', item));
      result.append(list);
      result.hidden = false;
      setStatus(status, 'Calculated with date-only calendar math — no timezone shift.', 'ok');
    } catch (err) {
      setStatus(status, err.message, 'error');
    }
  }
  dobInput.addEventListener('input', update);
  dobInput.addEventListener('change', update);
  onInput.addEventListener('input', update);
  onInput.addEventListener('change', update);
  update();
}

/* ------------------------------------------------------------------ */
/* CGPA Calculator                                                     */
/* ------------------------------------------------------------------ */

const CGPA_STORAGE_KEY = 'letitedit-cgpa-v1';

function initCgpa(app) {
  const status = statusLine();
  const scaleSelect = select('cgpa-scale', [['4.0', '4.0 scale'], ['5.0', '5.0 scale']]);
  const rowsBox = h('div', 'doc-stack');
  const result = h('div', 'util-result');
  result.hidden = true;
  let rows = [
    { name: '', credits: '3', grade: 'A' },
    { name: '', credits: '3', grade: 'B+' },
    { name: '', credits: '2', grade: 'A-' }
  ];
  try {
    const saved = JSON.parse(localStorage.getItem(CGPA_STORAGE_KEY) || 'null');
    if (saved && Array.isArray(saved.rows) && saved.rows.length) {
      rows = saved.rows.slice(0, 60);
      if (saved.scale) scaleSelect.value = saved.scale;
    }
  } catch { /* ignore */ }

  const addBtn = button('+ Add course');
  const saveBtn = button('Save rows on this device');
  const clearBtn = button('Clear saved rows', 'doc-btn doc-btn-danger');
  const actions = h('div', 'util-actions');
  actions.append(addBtn, saveBtn, clearBtn);

  const marksObtained = input('marks-obtained', 'number', { min: '0', step: 'any', placeholder: 'e.g. 425' });
  const marksTotal = input('marks-total', 'number', { min: '0', step: 'any', placeholder: 'e.g. 550' });
  const marksResult = h('p', 'util-status');
  marksResult.setAttribute('aria-live', 'polite');
  const marksGrid = h('div', 'util-grid');
  marksGrid.append(field('Marks obtained', marksObtained), field('Total marks', marksTotal));

  app.replaceChildren(
    field('Grading scale', scaleSelect),
    rowsBox, actions, status, result,
    h('h3', 'util-section-title', 'Marks percentage'),
    marksGrid, marksResult
  );

  function gradeOptions() {
    return Object.keys(GRADE_SCALES[scaleSelect.value].grades)
      .map((grade) => [grade, `${grade} (${GRADE_SCALES[scaleSelect.value].grades[grade].toFixed(1)})`]);
  }

  function renderRows() {
    rowsBox.replaceChildren();
    rows.forEach((row, index) => {
      const wrap = h('div', 'util-row');
      const nameInput = input('', 'text', { placeholder: `Course ${index + 1} (optional)` });
      nameInput.value = row.name || '';
      nameInput.autocomplete = 'off';
      nameInput.setAttribute('aria-label', `Course ${index + 1} name`);
      nameInput.addEventListener('input', () => { row.name = nameInput.value; });
      const creditsInput = input('', 'number', { min: '0', step: '0.5' });
      creditsInput.value = row.credits;
      creditsInput.setAttribute('aria-label', `Course ${index + 1} credit hours`);
      creditsInput.addEventListener('input', () => { row.credits = creditsInput.value; update(); });
      const gradeSelect = select('', gradeOptions());
      gradeSelect.value = row.grade;
      gradeSelect.setAttribute('aria-label', `Course ${index + 1} grade`);
      gradeSelect.addEventListener('change', () => { row.grade = gradeSelect.value; update(); });
      const pointsInput = input('', 'number', { min: '0', step: '0.01', placeholder: 'or points' });
      pointsInput.value = row.points || '';
      pointsInput.setAttribute('aria-label', `Course ${index + 1} grade points (optional, overrides letter)`);
      pointsInput.addEventListener('input', () => { row.points = pointsInput.value; update(); });
      const remove = button('Remove', 'doc-btn doc-btn-danger');
      remove.setAttribute('aria-label', `Remove course ${index + 1}`);
      remove.addEventListener('click', () => {
        rows.splice(index, 1);
        if (!rows.length) rows.push({ name: '', credits: '3', grade: 'A' });
        renderRows(); update();
      });
      wrap.append(
        field('Course', nameInput),
        field('Credit hours', creditsInput),
        field('Grade', gradeSelect),
        field('Points override', pointsInput),
        remove
      );
      rowsBox.append(wrap);
    });
  }

  function update() {
    try {
      const computed = computeCgpa(
        rows.map((row) => ({
          credits: row.credits,
          points: row.points !== undefined && row.points !== '' ? row.points : row.grade
        })),
        scaleSelect.value
      );
      result.replaceChildren();
      result.append(h('strong', 'util-big', `CGPA ${computed.cgpa.toFixed(2)} / ${computed.scaleMax.toFixed(1)}`));
      const list = h('ul');
      list.append(
        h('li', '', `${computed.courses} course${computed.courses === 1 ? '' : 's'} · ${computed.totalCredits} total credit hours`),
        h('li', '', `Approximate percentage: ${computed.percentageApprox.toFixed(1)}% using ${computed.percentageFormula} — institutions differ; use your university\u2019s official conversion for transcripts.`)
      );
      result.append(list);
      result.hidden = false;
      setStatus(status, 'Credit-weighted CGPA updated.', 'ok');
    } catch (err) {
      result.hidden = true;
      setStatus(status, err.message, 'error');
    }
  }

  function updateMarks() {
    if (!marksObtained.value && !marksTotal.value) { marksResult.textContent = ''; return; }
    try {
      const pct = marksPercentage(marksObtained.value, marksTotal.value);
      marksResult.textContent = `Percentage: ${pct.toFixed(2)}% (${marksObtained.value} / ${marksTotal.value} × 100)`;
      marksResult.className = 'util-status is-ok';
    } catch (err) {
      marksResult.textContent = err.message;
      marksResult.className = 'util-status is-error';
    }
  }

  scaleSelect.addEventListener('change', () => { renderRows(); update(); });
  addBtn.addEventListener('click', () => {
    if (rows.length >= 60) { setStatus(status, '60 courses is the limit here.', 'error'); return; }
    rows.push({ name: '', credits: '3', grade: 'A' });
    renderRows(); update();
  });
  saveBtn.addEventListener('click', () => {
    try {
      localStorage.setItem(CGPA_STORAGE_KEY, JSON.stringify({ rows, scale: scaleSelect.value }));
      setStatus(status, 'Rows saved in this browser only.', 'ok');
    } catch {
      setStatus(status, 'This browser blocked local saving; your rows still work for this session.', 'error');
    }
  });
  clearBtn.addEventListener('click', () => {
    try { localStorage.removeItem(CGPA_STORAGE_KEY); } catch { /* ignore */ }
    rows = [{ name: '', credits: '3', grade: 'A' }];
    renderRows(); update();
    setStatus(status, 'Saved rows cleared from this browser.', 'ok');
  });
  marksObtained.addEventListener('input', updateMarks);
  marksTotal.addEventListener('input', updateMarks);

  renderRows();
  update();
}

/* ------------------------------------------------------------------ */

const INITIALIZERS = {
  'qr-code-generator': initQr,
  'resume-builder': initResume,
  'json-formatter': initJson,
  'age-calculator': initAge,
  'cgpa-calculator': initCgpa
};

const app = document.getElementById('utility-tool-app');
if (app) {
  const init = INITIALIZERS[app.dataset.utilityTool];
  if (init) init(app);
}
