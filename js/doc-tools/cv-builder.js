import {
  $, $$, escapeHtml, debounce, toast, downloadBlob, safeFileName, clamp,
  storageGet, storageSet, storageRemove, openModal, closeModal, confirmAction,
  readAsDataURL, timestampSlug, formatBytes, openPdfDocument, parseDocx,
  createDocx, pdfFromCanvasPages
} from './common.js';
import {
  LANGUAGES, getLanguage, SECTION_TYPES, ENTRY_FIELDS, sectionDefaults,
  blankEntry, emptyResume, sampleResume, CV_TEMPLATES, TEMPLATE_CATEGORIES,
  getTemplate
} from './cv-templates.js';
import {
  CV_PAGE, createResumeLayout, attachSidebarBlocks, drawResumePage,
  renderResumePages, buildCvDocxBlocks, renderPhotoDataUrl, loadPhotoImage,
  drawCvPhoto
} from './cv-render.js';

const STORAGE_KEY = 'letitedit.cv-builder.v1';
const SAVE_DELAY = 650;
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

const els = {
  gate: $('#cv-language-gate'),
  gateGrid: $('#cv-language-grid'),
  gateExample: $('#cv-gate-example'),
  builder: $('#cv-builder'),
  languageBadge: $('#cv-language-badge'),
  changeLanguage: $('#cv-change-language'),
  undo: $('#cv-undo'),
  redo: $('#cv-redo'),
  saveStatus: $('#cv-save-status'),
  exportPdf: $('#cv-export-pdf'),
  exportDocx: $('#cv-export-docx'),
  exportStatus: $('#cv-export-status'),
  progress: $('#cv-progress'),
  tabs: $$('[data-cv-tab]'),
  panels: {
    content: $('#cv-panel-content'),
    sections: $('#cv-panel-content-sections'),
    design: $('#cv-panel-design'),
    photo: $('#cv-panel-photo')
  },
  personalFields: $('#cv-personal-fields'),
  fullName: $('#cv-full-name'),
  jobTitle: $('#cv-job-title'),
  email: $('#cv-email'),
  phone: $('#cv-phone'),
  location: $('#cv-location'),
  website: $('#cv-website'),
  linkedin: $('#cv-linkedin'),
  summary: $('#cv-summary'),
  sectionList: $('#cv-section-list'),
  addSectionSelect: $('#cv-add-section'),
  addSectionButton: $('#cv-add-section-button'),
  templateSearch: $('#cv-template-search'),
  templateCategories: $('#cv-template-categories'),
  templateGrid: $('#cv-template-grid'),
  templateCount: $('#cv-template-count'),
  templateName: $('#cv-template-name'),
  atsNote: $('#cv-ats-note'),
  photoFile: $('#cv-photo-file'),
  photoDropzone: $('#cv-photo-dropzone'),
  photoCanvas: $('#cv-photo-canvas'),
  photoStatus: $('#cv-photo-status'),
  photoZoom: $('#cv-photo-zoom'),
  photoZoomValue: $('#cv-photo-zoom-value'),
  photoX: $('#cv-photo-x'),
  photoXValue: $('#cv-photo-x-value'),
  photoY: $('#cv-photo-y'),
  photoYValue: $('#cv-photo-y-value'),
  photoShape: $('#cv-photo-shape'),
  photoRemove: $('#cv-photo-remove'),
  previewCanvas: $('#cv-canvas'),
  previewStage: $('#cv-preview-stage'),
  pageLabel: $('#cv-page-label'),
  prevPage: $('#cv-prev-page'),
  nextPage: $('#cv-next-page'),
  zoomOut: $('#cv-zoom-out'),
  zoomIn: $('#cv-zoom-in'),
  zoomLabel: $('#cv-zoom-label'),
  downloadStatus: $('#cv-download-status')
};

const state = {
  resume: null,
  started: false,
  tab: 'content',
  templateCategory: 'All',
  templateSearch: '',
  previewPage: 0,
  previewPages: 1,
  zoom: 1,
  photoImage: null,
  photoSource: '',
  rendering: false,
  pendingRender: false,
  exporting: false,
  thumbnails: new Map(),
  thumbnailQueue: [],
  thumbnailRunning: false,
  thumbnailsStale: false,
  openSections: new Set()
};

const history = {
  past: [],
  future: [],
  last: ''
};

let saveTimer = null;
let renderTimer = null;
let commitTimer = null;

/* ------------------------------------------------------------------------- */
/* Persistence and history                                                   */
/* ------------------------------------------------------------------------- */

function snapshot() {
  if (!state.resume) return '';
  return JSON.stringify({ resume: state.resume, template: state.resume.template });
}

function setSaveStatus(text, kind = '') {
  if (!els.saveStatus) return;
  els.saveStatus.textContent = text;
  els.saveStatus.className = `doc-small ${kind === 'warn' ? 'doc-notice-warn' : ''}`;
}

function persistNow() {
  if (!state.resume) return;
  const ok = storageSet(STORAGE_KEY, { version: 1, savedAt: new Date().toISOString(), resume: state.resume });
  setSaveStatus(ok ? `Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Could not save locally', ok ? '' : 'warn');
  if (!ok) toast('The browser could not save this CV locally. Keep the tab open or export a copy.', 'error');
}

function scheduleSave() {
  clearTimeout(saveTimer);
  setSaveStatus('Saving…');
  saveTimer = setTimeout(persistNow, SAVE_DELAY);
}

function updateHistoryButtons() {
  if (els.undo) els.undo.disabled = history.past.length === 0;
  if (els.redo) els.redo.disabled = history.future.length === 0;
}

function resetHistory() {
  history.past = [];
  history.future = [];
  history.last = snapshot();
  updateHistoryButtons();
}

function commitHistory() {
  clearTimeout(commitTimer);
  commitTimer = setTimeout(() => {
    const current = snapshot();
    if (!current || current === history.last) return;
    history.past.push(history.last);
    if (history.past.length > 40) history.past.shift();
    history.last = current;
    history.future = [];
    updateHistoryButtons();
    scheduleSave();
  }, 420);
}

function applySnapshot(json) {
  if (!json) return;
  const parsed = JSON.parse(json);
  state.resume = parsed.resume;
  state.previewPage = clamp(state.previewPage, 0, Math.max(0, state.previewPages - 1));
  syncPersonalFields();
  renderSectionList();
  updateTemplateSelection();
  updateLanguageUI();
  renderPhotoPanel();
  scheduleRender();
  scheduleSave();
}

function undo() {
  if (!history.past.length) return;
  const current = snapshot();
  const previous = history.past.pop();
  history.future.push(current);
  history.last = previous;
  applySnapshot(previous);
  updateHistoryButtons();
  toast('Undid the last change.');
}

function redo() {
  if (!history.future.length) return;
  const next = history.future.pop();
  history.past.push(snapshot());
  history.last = next;
  applySnapshot(next);
  updateHistoryButtons();
  toast('Redid the change.');
}

/* ------------------------------------------------------------------------- */
/* Language                                                                  */
/* ------------------------------------------------------------------------- */

function updateLanguageUI() {
  if (!state.resume) return;
  const lang = getLanguage(state.resume.language);
  if (els.languageBadge) {
    els.languageBadge.textContent = `${lang.native} · ${lang.name}`;
  }
  if (els.personalFields) {
    els.personalFields.setAttribute('dir', lang.dir);
  }
  if (els.sectionList) {
    els.sectionList.setAttribute('dir', lang.dir);
  }
}

function applyLanguage(code) {
  const lang = getLanguage(code);
  if (!state.resume) return;
  const previous = getLanguage(state.resume.language);
  const previousLabels = previous.labels;
  const nextLabels = lang.labels;
  state.resume.language = lang.code;
  state.resume.labels = nextLabels;
  for (const section of state.resume.sections || []) {
    const oldDefault = previousLabels[section.type];
    const nextDefault = nextLabels[section.type];
    if (oldDefault && nextDefault && section.title === oldDefault) section.title = nextDefault;
  }
  updateLanguageUI();
  renderSectionList();
  refreshTemplateThumbnails();
  scheduleRender();
  commitHistory();
  scheduleSave();
}

function openLanguageDialog() {
  const cards = LANGUAGES.map((language) => `
    <button class="doc-chip" type="button" data-language="${language.code}" style="justify-content:flex-start;width:100%;padding:10px 12px">
      <strong>${escapeHtml(language.native)}</strong>
      <span class="doc-muted">${escapeHtml(language.name)}</span>
    </button>`).join('');
  openModal({
    title: 'Choose a CV language',
    body: `<p class="doc-hint" style="margin:0 0 12px">The language sets section headings and date formatting. It does not translate the content you have already written.</p><div class="doc-stack">${cards}</div>`,
    actions: [{ label: 'Cancel', kind: 'ghost', value: null }],
    dismissible: true
  });
  $$('[data-language]').forEach((button) => {
    button.addEventListener('click', () => {
      const code = button.dataset.language;
      applyLanguage(code);
      closeModal(code);
      toast(`CV language changed to ${getLanguage(code).name}.`, 'success');
    });
  });
}

function startWithLanguage(code, { example = false } = {}) {
  const lang = getLanguage(code);
  state.resume = example ? sampleResume(lang.code) : emptyResume(lang.code);
  state.started = true;
  state.openSections = new Set(state.resume.sections?.length ? [state.resume.sections[0].id] : []);
  if (els.gate) els.gate.hidden = true;
  if (els.builder) els.builder.hidden = false;
  updateLanguageUI();
  syncPersonalFields();
  renderSectionList();
  buildTemplateCategories();
  renderTemplateGrid();
  renderPhotoPanel();
  resetHistory();
  updateHistoryButtons();
  scheduleRender();
  persistNow();
  if (example) toast('Example content loaded. Replace it with your own details before exporting.', 'info');
  setTimeout(() => els.fullName?.focus(), 120);
}

function showLanguageGate() {
  if (!els.gateGrid) return;
  els.gateGrid.innerHTML = LANGUAGES.map((language) => `
    <button class="doc-template-card" type="button" data-start-language="${language.code}" style="text-align:left">
      <span style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <strong style="font-size:1rem">${escapeHtml(language.native)}</strong>
        <span class="doc-small doc-muted">${escapeHtml(language.name)}</span>
      </span>
      <span class="doc-hint">${language.dir === 'rtl' ? 'Right-to-left layout' : 'Left-to-right layout'} · ${escapeHtml(language.script)} script</span>
    </button>`).join('');
  $$('[data-start-language]', els.gateGrid).forEach((button) => {
    button.addEventListener('click', () => startWithLanguage(button.dataset.startLanguage));
  });
  els.gateExample?.addEventListener('click', () => startWithLanguage('en', { example: true }));
}

/* ------------------------------------------------------------------------- */
/* Personal details and sections                                             */
/* ------------------------------------------------------------------------- */

const PERSONAL_FIELDS = [
  ['fullName', els.fullName],
  ['jobTitle', els.jobTitle],
  ['email', els.email],
  ['phone', els.phone],
  ['location', els.location],
  ['website', els.website],
  ['linkedin', els.linkedin],
  ['summary', els.summary]
];

function syncPersonalFields() {
  if (!state.resume) return;
  PERSONAL_FIELDS.forEach(([key, element]) => {
    if (element) element.value = state.resume.personal[key] || '';
  });
  if (els.summary) els.summary.value = state.resume.personal.summary || '';
}

function sectionIcon(type) {
  return SECTION_TYPES.find((item) => item.type === type)?.icon || '✳️';
}

function renderSectionList() {
  if (!els.sectionList || !state.resume) return;
  const lang = getLanguage(state.resume.language);
  const sections = state.resume.sections || [];
  if (!sections.length) {
    els.sectionList.innerHTML = '<div class="doc-empty"><span class="doc-empty-icon" aria-hidden="true">＋</span><strong>No sections yet</strong><p>Add a section such as Work Experience, Education or Skills.</p></div>';
    return;
  }
  els.sectionList.innerHTML = sections.map((section, index) => {
    const open = state.openSections.has(section.id);
    const title = section.title || lang.labels[section.type] || section.type;
    const body = open ? renderSectionBody(section) : '';
    return `
      <article class="cv-section-item" data-section-id="${escapeHtml(section.id)}">
        <div class="cv-section-head">
          <button class="doc-btn doc-btn-small doc-btn-icon" type="button" data-action="toggle-section" aria-expanded="${open}" aria-label="${open ? 'Collapse' : 'Expand'} ${escapeHtml(title)}">${open ? '▾' : '▸'}</button>
          <span aria-hidden="true">${sectionIcon(section.type)}</span>
          <strong>${escapeHtml(title)}</strong>
          ${section.visible === false ? '<span class="doc-chip">Hidden</span>' : ''}
          <button class="doc-btn doc-btn-small" type="button" data-action="toggle-visible" aria-label="${section.visible === false ? 'Show' : 'Hide'} ${escapeHtml(title)}">${section.visible === false ? 'Show' : 'Hide'}</button>
          <button class="doc-btn doc-btn-small doc-btn-icon" type="button" data-action="move-up" aria-label="Move ${escapeHtml(title)} up" ${index === 0 ? 'disabled' : ''}>↑</button>
          <button class="doc-btn doc-btn-small doc-btn-icon" type="button" data-action="move-down" aria-label="Move ${escapeHtml(title)} down" ${index === sections.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="doc-btn doc-btn-small doc-btn-danger" type="button" data-action="delete-section" aria-label="Delete ${escapeHtml(title)}">Delete</button>
        </div>
        ${body}
      </article>`;
  }).join('');
}

function renderSectionBody(section) {
  const title = escapeHtml(section.title || '');
  const itemsValue = escapeHtml((section.items || []).join('\n'));
  let inner = `
    <div class="doc-field">
      <label class="doc-label">Section heading</label>
      <input class="doc-input doc-input-small" type="text" value="${title}" data-section-title>
    </div>`;
  if (section.type === 'skills' || section.type === 'languages') {
    inner += `
      <div class="doc-field">
        <label class="doc-label">Items (one per line)</label>
        <textarea class="doc-textarea" rows="5" data-section-items placeholder="One item per line">${itemsValue}</textarea>
        <p class="doc-hint">Skills are laid out by the selected template. Languages are usually shown as a simple list.</p>
      </div>`;
  } else {
    const entries = section.entries || [];
    inner += `<div class="doc-stack" data-entry-list>${entries.map((entry, index) => renderEntry(section, entry, index)).join('')}</div>`;
    inner += `<button class="doc-btn doc-btn-small doc-btn-soft" type="button" data-action="add-entry">＋ Add ${section.type === 'custom' ? 'item' : 'entry'}</button>`;
  }
  return `<div class="cv-section-body doc-stack">${inner}</div>`;
}

function renderEntry(section, entry, index) {
  const fields = ENTRY_FIELDS[section.type] || ENTRY_FIELDS.custom;
  return `
    <div class="cv-entry" data-entry-id="${escapeHtml(entry.id)}">
      <div class="cv-entry-head">
        <strong>${section.type === 'custom' ? `Item ${index + 1}` : `Entry ${index + 1}`}</strong>
        <button class="doc-btn doc-btn-small doc-btn-icon" type="button" data-action="entry-up" aria-label="Move entry up" ${index === 0 ? 'disabled' : ''}>↑</button>
        <button class="doc-btn doc-btn-small doc-btn-icon" type="button" data-action="entry-down" aria-label="Move entry down" ${index === (section.entries?.length || 1) - 1 ? 'disabled' : ''}>↓</button>
        <button class="doc-btn doc-btn-small doc-btn-danger" type="button" data-action="delete-entry" aria-label="Delete entry">Remove</button>
      </div>
      ${fields.map((field) => {
        const value = escapeHtml(entry[field.key] || '');
        if (field.multiline) {
          return `<div class="doc-field"><label class="doc-label">${escapeHtml(field.label)}</label><textarea class="doc-textarea" rows="3" data-entry-field="${field.key}" placeholder="${escapeHtml(field.placeholder || '')}">${value}</textarea></div>`;
        }
        return `<div class="doc-field"><label class="doc-label">${escapeHtml(field.label)}</label><input class="doc-input doc-input-small" type="text" value="${value}" data-entry-field="${field.key}" placeholder="${escapeHtml(field.placeholder || '')}"></div>`;
      }).join('')}
    </div>`;
}

function findSection(id) {
  return state.resume?.sections?.find((section) => section.id === id);
}

function findEntry(section, id) {
  return section?.entries?.find((entry) => entry.id === id);
}

function rerenderSections({ keepFocus = false } = {}) {
  const active = document.activeElement;
  const focusData = active && active.dataset ? { ...active.dataset } : null;
  renderSectionList();
  if (keepFocus && focusData) {
    const selector = focusData.entryField
      ? `[data-entry-field="${focusData.entryField}"]`
      : focusData.sectionTitle != null ? '[data-section-title]' : null;
    if (selector) els.sectionList.querySelector(selector)?.focus();
  }
}

function addSection() {
  const type = els.addSectionSelect?.value || 'experience';
  const section = sectionDefaults(type, state.resume.language);
  state.resume.sections.push(section);
  state.openSections.add(section.id);
  renderSectionList();
  scheduleRender();
  commitHistory();
  toast(`Added ${section.title}.`, 'success');
}

function handleSectionAction(event) {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const item = button.closest('[data-section-id]');
  if (!item) return;
  const section = findSection(item.dataset.sectionId);
  if (!section) return;
  const action = button.dataset.action;
  if (action === 'toggle-section') {
    if (state.openSections.has(section.id)) state.openSections.delete(section.id);
    else state.openSections.add(section.id);
    renderSectionList();
    return;
  }
  if (action === 'toggle-visible') {
    section.visible = section.visible === false;
    renderSectionList();
    scheduleRender();
    commitHistory();
    return;
  }
  if (action === 'move-up' || action === 'move-down') {
    const index = state.resume.sections.indexOf(section);
    const target = action === 'move-up' ? index - 1 : index + 1;
    if (target < 0 || target >= state.resume.sections.length) return;
    state.resume.sections.splice(index, 1);
    state.resume.sections.splice(target, 0, section);
    renderSectionList();
    scheduleRender();
    commitHistory();
    return;
  }
  if (action === 'delete-section') {
    confirmAction({
      title: `Delete “${section.title}”?`,
      message: 'This removes the section and everything inside it. You can undo the deletion with the Undo button.',
      confirmLabel: 'Delete section',
      danger: true
    }).then((confirmed) => {
      if (!confirmed) return;
      state.resume.sections = state.resume.sections.filter((item) => item.id !== section.id);
      state.openSections.delete(section.id);
      renderSectionList();
      scheduleRender();
      commitHistory();
      toast('Section deleted. Use Undo to restore it.', 'success');
    });
    return;
  }
  if (action === 'add-entry') {
    const entry = blankEntry(section.type);
    section.entries = section.entries || [];
    section.entries.push(entry);
    renderSectionList();
    scheduleRender();
    commitHistory();
    return;
  }
  const entryItem = button.closest('[data-entry-id]');
  const entry = entryItem ? findEntry(section, entryItem.dataset.entryId) : null;
  if (!entry) return;
  if (action === 'delete-entry') {
    section.entries = section.entries.filter((item) => item.id !== entry.id);
    renderSectionList();
    scheduleRender();
    commitHistory();
    return;
  }
  if (action === 'entry-up' || action === 'entry-down') {
    const index = section.entries.indexOf(entry);
    const target = action === 'entry-up' ? index - 1 : index + 1;
    if (target < 0 || target >= section.entries.length) return;
    section.entries.splice(index, 1);
    section.entries.splice(target, 0, entry);
    renderSectionList();
    scheduleRender();
    commitHistory();
  }
}

function handleSectionInput(event) {
  const item = event.target.closest('[data-section-id]');
  if (!item) return;
  const section = findSection(item.dataset.sectionId);
  if (!section) return;
  if (event.target.matches('[data-section-title]')) {
    section.title = event.target.value;
  } else if (event.target.matches('[data-section-items]')) {
    section.items = event.target.value.split('\n').map((line) => line.trim()).filter(Boolean);
  } else if (event.target.matches('[data-entry-field]')) {
    const entryItem = event.target.closest('[data-entry-id]');
    const entry = entryItem ? findEntry(section, entryItem.dataset.entryId) : null;
    if (entry) entry[event.target.dataset.entryField] = event.target.value;
  }
  scheduleRender();
  commitHistory();
}

/* ------------------------------------------------------------------------- */
/* Template gallery                                                          */
/* ------------------------------------------------------------------------- */

function buildTemplateCategories() {
  if (!els.templateCategories) return;
  els.templateCategories.innerHTML = TEMPLATE_CATEGORIES.map((category) => `
    <button class="doc-chip" type="button" data-template-category="${escapeHtml(category)}" aria-pressed="${category === state.templateCategory}">${escapeHtml(category)}</button>`).join('');
  $$('[data-template-category]', els.templateCategories).forEach((button) => {
    button.addEventListener('click', () => {
      state.templateCategory = button.dataset.templateCategory;
      buildTemplateCategories();
      renderTemplateGrid();
    });
  });
}

function filteredTemplates() {
  const needle = state.templateSearch.trim().toLowerCase();
  return CV_TEMPLATES.filter((template) => {
    if (state.templateCategory !== 'All' && template.category !== state.templateCategory) return false;
    if (needle && !`${template.name} ${template.category}`.toLowerCase().includes(needle)) return false;
    return true;
  });
}

function renderTemplateGrid() {
  if (!els.templateGrid || !state.resume) return;
  const templates = filteredTemplates();
  if (els.templateCount) els.templateCount.textContent = `${templates.length} of ${CV_TEMPLATES.length} templates`;
  if (!templates.length) {
    els.templateGrid.innerHTML = '<p class="doc-hint">No template matches that search.</p>';
    return;
  }
  els.templateGrid.innerHTML = templates.map((template) => `
    <button class="doc-template-card${template.id === state.resume.template ? ' is-active' : ''}" type="button" data-template="${template.id}" aria-pressed="${template.id === state.resume.template}">
      <span class="doc-template-thumb"><canvas width="180" height="254" data-template-canvas="${template.id}"></canvas></span>
      <span class="doc-template-meta"><strong>${escapeHtml(template.name)}</strong><span>${escapeHtml(template.category)}</span></span>
    </button>`).join('');
  $$('[data-template]', els.templateGrid).forEach((button) => {
    button.addEventListener('click', () => selectTemplate(button.dataset.template));
  });
  queueThumbnails(templates);
}

function updateTemplateSelection() {
  if (!els.templateGrid || !state.resume) return;
  $$('[data-template]', els.templateGrid).forEach((button) => {
    const active = button.dataset.template === state.resume.template;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const template = getTemplate(state.resume.template);
  if (els.templateName) els.templateName.textContent = template.name;
  if (els.atsNote) {
    const ats = template.category === 'ATS';
    els.atsNote.hidden = false;
    els.atsNote.className = `doc-notice${ats ? ' doc-notice-success' : ' doc-notice-warn'}`;
    els.atsNote.innerHTML = ats
      ? '<span aria-hidden="true">✓</span><span><strong>ATS-friendly layout.</strong> Single column, no photo, standard headings. Applicant tracking systems can usually read this structure, but always check the job board\'s own requirements.</span>'
      : '<span aria-hidden="true">ⓘ</span><span><strong>Visual template.</strong> This layout may use columns, a sidebar or a photo. Some applicant tracking systems parse those less reliably. Choose an ATS template for machine-read applications.</span>';
  }
}

function selectTemplate(id) {
  if (!state.resume) return;
  state.resume.template = id;
  updateTemplateSelection();
  scheduleRender();
  commitHistory();
  const template = getTemplate(id);
  toast(`${template.name} applied. Your content was not changed.`, 'success');
}

function queueThumbnails(templates) {
  if (!state.resume) return;
  state.thumbnailQueue = templates.map((template) => ({ id: template.id, language: state.resume.language }));
  if (!state.thumbnailRunning) runThumbnailQueue();
}

function runThumbnailQueue() {
  if (!state.thumbnailQueue.length) {
    state.thumbnailRunning = false;
    return;
  }
  state.thumbnailRunning = true;
  const job = state.thumbnailQueue.shift();
  const key = `${job.id}-${job.language}`;
  const canvas = els.templateGrid?.querySelector(`[data-template-canvas="${job.id}"]`);
  if (canvas) {
    if (state.thumbnails.has(key)) {
      const cached = state.thumbnails.get(key);
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(cached, 0, 0, canvas.width, canvas.height);
    } else {
      try {
        const sample = sampleResume(job.language);
        const layout = createResumeLayout({
          resume: sample,
          templateId: job.id,
          language: job.language,
          photoImage: null,
          width: canvas.width,
          height: canvas.height
        });
        attachSidebarBlocks(layout, sample, job.language);
        drawResumePage(canvas, layout, 0);
        const cache = document.createElement('canvas');
        cache.width = canvas.width;
        cache.height = canvas.height;
        cache.getContext('2d').drawImage(canvas, 0, 0);
        state.thumbnails.set(key, cache);
      } catch (error) {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#64748b';
        ctx.font = '12px Segoe UI, Arial, sans-serif';
        ctx.fillText('Preview unavailable', 12, 24);
      }
    }
  }
  requestAnimationFrame(runThumbnailQueue);
}

function refreshTemplateThumbnails() {
  state.thumbnails.clear();
  state.thumbnailsStale = true;
  if (state.tab === 'design') {
    renderTemplateGrid();
    state.thumbnailsStale = false;
  }
}

/* ------------------------------------------------------------------------- */
/* Photo                                                                     */
/* ------------------------------------------------------------------------- */

async function loadCurrentPhoto() {
  if (!state.resume?.photo?.src) {
    state.photoImage = null;
    state.photoSource = '';
    return null;
  }
  if (state.photoSource === state.resume.photo.src && state.photoImage) return state.photoImage;
  state.photoSource = state.resume.photo.src;
  state.photoImage = await loadPhotoImage(state.resume.photo.src);
  return state.photoImage;
}

function updatePhotoLabels() {
  if (!state.resume) return;
  const photo = state.resume.photo;
  if (els.photoZoom) els.photoZoom.value = photo.zoom;
  if (els.photoZoomValue) els.photoZoomValue.textContent = `${Number(photo.zoom).toFixed(2)}×`;
  if (els.photoX) els.photoX.value = photo.offsetX;
  if (els.photoXValue) els.photoXValue.textContent = `${Math.round(photo.offsetX * 100)}%`;
  if (els.photoY) els.photoY.value = photo.offsetY;
  if (els.photoYValue) els.photoYValue.textContent = `${Math.round(photo.offsetY * 100)}%`;
  if (els.photoShape) els.photoShape.value = photo.shape;
}

async function renderPhotoPanel() {
  if (!state.resume || !els.photoCanvas) return;
  updatePhotoLabels();
  const image = await loadCurrentPhoto();
  const canvas = els.photoCanvas;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawCvPhoto(ctx, 0, 0, canvas.width, state.resume.photo.shape, state.resume.photo, image, '#2563eb', '#eff6ff', state.resume.personal.fullName);
  if (els.photoStatus) {
    els.photoStatus.textContent = image
      ? 'Photo loaded locally. Adjust the zoom and position, then check the CV preview.'
      : 'No photo. A monogram is used in templates that include a photo. Upload a JPEG, PNG or WebP image.';
  }
  if (els.photoRemove) els.photoRemove.disabled = !image;
}

async function handlePhotoFile(file) {
  if (!file) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
    toast('Use a PNG, JPEG or WebP image for the CV photo.', 'error');
    return;
  }
  if (file.size > MAX_PHOTO_BYTES) {
    toast(`That photo is ${formatBytes(file.size)}. Use an image under 8 MB.`, 'error');
    return;
  }
  try {
    const dataUrl = await readAsDataURL(file);
    const image = await loadPhotoImage(dataUrl);
    if (!image) throw new Error('The image could not be decoded.');
    state.resume.photo.src = dataUrl;
    state.resume.photo.zoom = 1;
    state.resume.photo.offsetX = 0;
    state.resume.photo.offsetY = 0;
    state.photoImage = image;
    state.photoSource = dataUrl;
    renderPhotoPanel();
    scheduleRender();
    commitHistory();
    toast('Photo added. Use the sliders or drag the preview to crop it.', 'success');
  } catch (error) {
    toast(error.message || 'The photo could not be read.', 'error');
  }
}

/* ------------------------------------------------------------------------- */
/* Preview                                                                   */
/* ------------------------------------------------------------------------- */

async function refreshPreview() {
  if (!state.resume || !els.previewCanvas) return;
  if (state.rendering) { state.pendingRender = true; return; }
  state.rendering = true;
  try {
    const image = await loadCurrentPhoto();
    const layout = createResumeLayout({
      resume: state.resume,
      templateId: state.resume.template,
      language: state.resume.language,
      photoImage: image,
      width: CV_PAGE.width,
      height: CV_PAGE.height
    });
    attachSidebarBlocks(layout, state.resume, state.resume.language);
    state.previewPages = Math.max(1, layout.pages.length);
    state.previewPage = clamp(state.previewPage, 0, state.previewPages - 1);
    drawResumePage(els.previewCanvas, layout, state.previewPage);
    if (els.pageLabel) els.pageLabel.textContent = `Page ${state.previewPage + 1} of ${state.previewPages}`;
    if (els.prevPage) els.prevPage.disabled = state.previewPage <= 0;
    if (els.nextPage) els.nextPage.disabled = state.previewPage >= state.previewPages - 1;
    if (els.previewCanvas) els.previewCanvas.style.width = `${Math.round(state.zoom * 100)}%`;
    if (els.zoomLabel) els.zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
  } catch (error) {
    toast(error.message || 'The preview could not be rendered.', 'error');
  } finally {
    state.rendering = false;
    if (state.pendingRender) {
      state.pendingRender = false;
      scheduleRender();
    }
  }
}

function scheduleRender() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(refreshPreview, 180);
}

function setTab(tab) {
  state.tab = tab;
  els.tabs.forEach((button) => {
    const active = button.dataset.cvTab === tab;
    button.setAttribute('aria-selected', String(active));
    button.classList.toggle('is-active', active);
  });
  Object.entries(els.panels).forEach(([name, panel]) => {
    if (!panel) return;
    panel.hidden = name === 'sections' ? tab !== 'content' : name !== tab;
  });
  if (tab === 'design') {
    if (!els.templateGrid?.children.length || state.thumbnailsStale) {
      renderTemplateGrid();
      state.thumbnailsStale = false;
    }
    updateTemplateSelection();
  }
  if (tab === 'photo') renderPhotoPanel();
}

/* ------------------------------------------------------------------------- */
/* Exports                                                                   */
/* ------------------------------------------------------------------------- */

function exportFileName(extension) {
  const name = state.resume?.personal?.fullName?.trim() || 'resume';
  return `${safeFileName(name, 'resume')}-letitedit-${timestampSlug()}.${extension}`;
}

function setProgress(visible, percent = 0, label = '') {
  if (!els.progress) return;
  els.progress.hidden = !visible;
  const fill = els.progress.querySelector('.doc-progress-fill');
  const text = els.progress.querySelector('.doc-progress-label span:last-child');
  if (fill) fill.style.width = `${percent}%`;
  if (text && label) text.textContent = label;
}

async function exportPdf() {
  if (!state.resume) return;
  if (state.exporting) return;
  state.exporting = true;
  if (els.exportPdf) els.exportPdf.disabled = true;
  setProgress(true, 5, 'Preparing the CV');
  try {
    const image = await loadCurrentPhoto();
    const canvases = await renderResumePages({
      resume: state.resume,
      templateId: state.resume.template,
      language: state.resume.language,
      photoImage: image,
      width: CV_PAGE.width,
      height: CV_PAGE.height
    });
    setProgress(true, 70, 'Writing the PDF');
    const bytes = await pdfFromCanvasPages(canvases, {
      widthPt: CV_PAGE.widthPt,
      heightPt: CV_PAGE.heightPt,
      title: `${state.resume.personal.fullName || 'Resume'} — CV`,
      author: 'LetitEdit'
    });
    setProgress(true, 88, 'Checking the exported PDF');
    const reopened = await openPdfDocument(bytes);
    const verifiedPages = reopened.numPages;
    if (verifiedPages !== canvases.length) {
      throw new Error(`The exported PDF reopened with ${verifiedPages} pages instead of ${canvases.length}.`);
    }
    downloadBlob(new Blob([bytes], { type: 'application/pdf' }), exportFileName('pdf'));
    setProgress(true, 100, 'Done');
    if (els.downloadStatus) els.downloadStatus.textContent = `PDF exported and reopened: ${verifiedPages} page${verifiedPages === 1 ? '' : 's'}.`;
    toast(`CV PDF downloaded and verified: ${verifiedPages} page${verifiedPages === 1 ? '' : 's'}.`, 'success');
  } catch (error) {
    toast(error.message || 'The CV PDF could not be created.', 'error');
    if (els.downloadStatus) els.downloadStatus.textContent = error.message || 'PDF export failed.';
  } finally {
    state.exporting = false;
    if (els.exportPdf) els.exportPdf.disabled = false;
    setTimeout(() => setProgress(false), 900);
  }
}

async function exportDocx() {
  if (!state.resume) return;
  if (state.exporting) return;
  state.exporting = true;
  if (els.exportDocx) els.exportDocx.disabled = true;
  setProgress(true, 10, 'Building the Word document');
  try {
    const photoDataUrl = await renderPhotoDataUrl(state.resume, 700);
    const blocks = buildCvDocxBlocks(state.resume, state.resume.template, state.resume.language, photoDataUrl);
    setProgress(true, 55, 'Packing the DOCX file');
    const blob = await createDocx(blocks, {
      title: `${state.resume.personal.fullName || 'Resume'} — CV`,
      author: 'LetitEdit',
      margin: 720
    });
    setProgress(true, 82, 'Checking the Word file');
    const parsed = await parseDocx(blob);
    const name = state.resume.personal.fullName?.trim();
    if (name && !parsed.text.toLowerCase().includes(name.toLowerCase())) {
      throw new Error('The exported DOCX reopened but the name was not found in its text.');
    }
    downloadBlob(blob, exportFileName('docx'));
    setProgress(true, 100, 'Done');
    if (els.downloadStatus) els.downloadStatus.textContent = `DOCX exported and reopened: ${parsed.text.length.toLocaleString()} characters of editable text.`;
    toast('Editable DOCX downloaded. The text is real Word content, not an image.', 'success');
  } catch (error) {
    toast(error.message || 'The DOCX file could not be created.', 'error');
    if (els.downloadStatus) els.downloadStatus.textContent = error.message || 'DOCX export failed.';
  } finally {
    state.exporting = false;
    if (els.exportDocx) els.exportDocx.disabled = false;
    setTimeout(() => setProgress(false), 900);
  }
}

/* ------------------------------------------------------------------------- */
/* Bindings                                                                  */
/* ------------------------------------------------------------------------- */

function bindPersonalFields() {
  PERSONAL_FIELDS.forEach(([key, element]) => {
    if (!element) return;
    element.addEventListener('input', () => {
      state.resume.personal[key] = element.value;
      scheduleRender();
      commitHistory();
    });
  });
}

function bindPhotoControls() {
  els.photoFile?.addEventListener('change', () => {
    handlePhotoFile(els.photoFile.files?.[0]);
    els.photoFile.value = '';
  });
  if (els.photoDropzone) {
    els.photoDropzone.addEventListener('click', () => els.photoFile?.click());
    els.photoDropzone.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); els.photoFile?.click(); }
    });
    els.photoDropzone.addEventListener('dragover', (event) => {
      event.preventDefault();
      els.photoDropzone.classList.add('is-dragover');
    });
    els.photoDropzone.addEventListener('dragleave', () => els.photoDropzone.classList.remove('is-dragover'));
    els.photoDropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      els.photoDropzone.classList.remove('is-dragover');
      const file = event.dataTransfer?.files?.[0];
      if (file) handlePhotoFile(file);
    });
  }
  const bindPhotoRange = (element, key, format) => {
    element?.addEventListener('input', () => {
      if (!state.resume) return;
      state.resume.photo[key] = Number(element.value);
      if (format) format();
      renderPhotoPanel();
      scheduleRender();
      commitHistory();
    });
  };
  bindPhotoRange(els.photoZoom, 'zoom', () => { if (els.photoZoomValue) els.photoZoomValue.textContent = `${Number(state.resume.photo.zoom).toFixed(2)}×`; });
  bindPhotoRange(els.photoX, 'offsetX', () => { if (els.photoXValue) els.photoXValue.textContent = `${Math.round(state.resume.photo.offsetX * 100)}%`; });
  bindPhotoRange(els.photoY, 'offsetY', () => { if (els.photoYValue) els.photoYValue.textContent = `${Math.round(state.resume.photo.offsetY * 100)}%`; });
  els.photoShape?.addEventListener('change', () => {
    state.resume.photo.shape = els.photoShape.value;
    renderPhotoPanel();
    scheduleRender();
    commitHistory();
  });
  els.photoRemove?.addEventListener('click', () => {
    state.resume.photo = { src: '', zoom: 1, offsetX: 0, offsetY: 0, shape: state.resume.photo.shape };
    state.photoImage = null;
    state.photoSource = '';
    renderPhotoPanel();
    scheduleRender();
    commitHistory();
    toast('Photo removed.');
  });

  if (els.photoCanvas) {
    let dragging = false;
    let start = null;
    els.photoCanvas.addEventListener('pointerdown', (event) => {
      if (!state.photoImage) return;
      dragging = true;
      start = { x: event.clientX, y: event.clientY, offsetX: state.resume.photo.offsetX, offsetY: state.resume.photo.offsetY };
      els.photoCanvas.setPointerCapture?.(event.pointerId);
    });
    els.photoCanvas.addEventListener('pointermove', (event) => {
      if (!dragging || !start) return;
      const rect = els.photoCanvas.getBoundingClientRect();
      const dx = (event.clientX - start.x) / Math.max(1, rect.width);
      const dy = (event.clientY - start.y) / Math.max(1, rect.height);
      state.resume.photo.offsetX = clamp(start.offsetX + dx, -0.6, 0.6);
      state.resume.photo.offsetY = clamp(start.offsetY + dy, -0.6, 0.6);
      updatePhotoLabels();
      renderPhotoPanel();
      scheduleRender();
    });
    const stop = () => {
      if (!dragging) return;
      dragging = false;
      start = null;
      commitHistory();
    };
    els.photoCanvas.addEventListener('pointerup', stop);
    els.photoCanvas.addEventListener('pointercancel', stop);
    els.photoCanvas.addEventListener('pointerleave', stop);
  }
}

function bindToolbar() {
  els.changeLanguage?.addEventListener('click', openLanguageDialog);
  els.undo?.addEventListener('click', undo);
  els.redo?.addEventListener('click', redo);
  els.exportPdf?.addEventListener('click', exportPdf);
  els.exportDocx?.addEventListener('click', exportDocx);
  els.tabs.forEach((button) => button.addEventListener('click', () => setTab(button.dataset.cvTab)));
  els.sectionList?.addEventListener('click', handleSectionAction);
  els.sectionList?.addEventListener('input', handleSectionInput);
  els.addSectionButton?.addEventListener('click', addSection);
  els.templateSearch?.addEventListener('input', debounce(() => {
    state.templateSearch = els.templateSearch.value;
    renderTemplateGrid();
  }, 180));
  els.prevPage?.addEventListener('click', () => {
    state.previewPage = Math.max(0, state.previewPage - 1);
    refreshPreview();
  });
  els.nextPage?.addEventListener('click', () => {
    state.previewPage = Math.min(state.previewPages - 1, state.previewPage + 1);
    refreshPreview();
  });
  els.zoomOut?.addEventListener('click', () => {
    state.zoom = clamp(state.zoom - 0.1, 0.5, 1.6);
    refreshPreview();
  });
  els.zoomIn?.addEventListener('click', () => {
    state.zoom = clamp(state.zoom + 0.1, 0.5, 1.6);
    refreshPreview();
  });
  document.addEventListener('keydown', (event) => {
    if (!state.started) return;
    const mod = event.ctrlKey || event.metaKey;
    if (mod && event.key.toLowerCase() === 'z' && !event.shiftKey) {
      event.preventDefault();
      undo();
    } else if (mod && (event.key.toLowerCase() === 'y' || (event.key.toLowerCase() === 'z' && event.shiftKey))) {
      event.preventDefault();
      redo();
    } else if (mod && event.key.toLowerCase() === 's') {
      event.preventDefault();
      persistNow();
      toast('Saved locally in this browser.', 'success');
    }
  });
  window.addEventListener('beforeunload', () => {
    if (state.resume) persistNow();
  });
}

function populateAddSection() {
  if (!els.addSectionSelect) return;
  const label = (key) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase());
  els.addSectionSelect.innerHTML = SECTION_TYPES.map((section) => `<option value="${section.type}">${section.icon} ${label(section.labelKey)}</option>`).join('');
}

function loadSaved() {
  const saved = storageGet(STORAGE_KEY, null);
  if (!saved || !saved.resume || !saved.resume.personal || !Array.isArray(saved.resume.sections)) return false;
  const resume = saved.resume;
  if (!resume.photo) resume.photo = { src: '', zoom: 1, offsetX: 0, offsetY: 0, shape: 'circle' };
  if (!resume.language) resume.language = 'en';
  resume.labels = getLanguage(resume.language).labels;
  state.resume = resume;
  state.started = true;
  state.openSections = new Set(resume.sections?.length ? [resume.sections[0].id] : []);
  if (els.gate) els.gate.hidden = true;
  if (els.builder) els.builder.hidden = false;
  updateLanguageUI();
  syncPersonalFields();
  renderSectionList();
  buildTemplateCategories();
  renderTemplateGrid();
  renderPhotoPanel();
  resetHistory();
  updateHistoryButtons();
  setSaveStatus(`Loaded saved CV${saved.savedAt ? ` · ${new Date(saved.savedAt).toLocaleDateString()}` : ''}`);
  scheduleRender();
  return true;
}

function init() {
  if (!els.builder) return;
  populateAddSection();
  bindPersonalFields();
  bindPhotoControls();
  bindToolbar();
  updateHistoryButtons();
  setTab('content');
  if (!loadSaved()) {
    if (els.builder) els.builder.hidden = true;
    if (els.gate) els.gate.hidden = false;
    showLanguageGate();
  }
}

init();
