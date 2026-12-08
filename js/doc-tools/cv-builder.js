import {
  $, $$, escapeHtml, debounce, toast, downloadBlob, safeFileName, clamp,
  openModal, closeModal, confirmAction,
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

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

const els = {
  gate: $('#cv-language-gate'),
  gateLanguage: $('#cv-gate-language'),
  gateSearch: $('#cv-gate-search'),
  gateCategories: $('#cv-gate-categories'),
  gateGrid: $('#cv-gate-grid'),
  gateCount: $('#cv-gate-count'),
  gateSelection: $('#cv-gate-selection'),
  gateStart: $('#cv-gate-start'),
  gateBack: $('#cv-gate-back'),
  gateExample: $('#cv-gate-example'),
  builder: $('#cv-builder'),
  appBar: $('.cv-app-bar'),
  appName: $('#cv-app-name'),
  languageBadge: $('#cv-language-badge'),
  changeDesign: $('#cv-change-design'),
  changeLanguage: $('#cv-change-language'),
  undo: $('#cv-undo'),
  redo: $('#cv-redo'),
  exportPdf: $('#cv-export-pdf'),
  exportDocx: $('#cv-export-docx'),
  exportStatus: $('#cv-export-status'),
  progress: $('#cv-progress'),
  mobileViews: $$('[data-cv-view]'),
  mobileSwitch: $('.cv-mobile-switch'),
  editorPanel: $('#cv-editor-panel'),
  previewPanel: $('#cv-preview-panel'),
  tabs: $$('[data-cv-tab]'),
  panels: {
    content: $('#cv-panel-content'),
    sections: $('#cv-panel-content-sections'),
    design: $('#cv-panel-design'),
    photo: $('#cv-panel-photo')
  },
  personalCard: $('#cv-personal-card'),
  personalHint: $('#cv-personal-hint'),
  summaryCard: $('#cv-summary-card'),
  summaryHint: $('#cv-summary-hint'),
  personalFields: $('#cv-personal-fields'),
  clearButton: $('#cv-clear'),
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
  previewMeta: $('#cv-preview-meta'),
  pageLabel: $('#cv-page-label'),
  pageStrip: $('#cv-page-strip'),
  pageDots: $('#cv-page-dots'),
  prevPage: $('#cv-prev-page'),
  nextPage: $('#cv-next-page'),
  previewFull: $('#cv-preview-full'),
  previewPanel: $('#cv-preview-panel'),
  zoomOut: $('#cv-zoom-out'),
  zoomIn: $('#cv-zoom-in'),
  zoomLabel: $('#cv-zoom-label'),
  fitWidth: $('#cv-fit-width'),
  fitPage: $('#cv-fit-page'),
  downloadStatus: $('#cv-download-status')
};

const state = {
  resume: null,
  started: false,
  tab: 'content',
  templateCategory: 'All',
  templateSearch: '',
  gateLanguage: 'en',
  gateCategory: 'All',
  gateSearch: '',
  gateSelected: null,
  galleryFromEditor: false,
  mobileView: 'edit',
  fitMode: 'width',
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
  openSections: new Set(),
  openEntries: new Set()
};

const history = {
  past: [],
  future: [],
  last: ''
};

let renderTimer = null;
let commitTimer = null;
let pageStripTimer = null;
let pageStripToken = 0;

/* ------------------------------------------------------------------------- */
/* History                                                                   */
/* ------------------------------------------------------------------------- */

function snapshot() {
  if (!state.resume) return '';
  return JSON.stringify({ resume: state.resume, template: state.resume.template });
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
    els.languageBadge.textContent = lang.native;
  }
  if (els.gateLanguage && els.gateLanguage.value !== lang.code) {
    els.gateLanguage.value = lang.code;
  }
  if (els.personalFields) {
    els.personalFields.setAttribute('dir', lang.dir);
  }
  if (els.sectionList) {
    els.sectionList.setAttribute('dir', lang.dir);
  }
  updatePreviewMeta();
}

function applyLanguage(code) {
  const lang = getLanguage(code);
  if (!state.resume) return;
  const previous = getLanguage(state.resume.language);
  const previousLabels = previous.labels;
  const nextLabels = lang.labels;
  state.resume.language = lang.code;
  state.resume.labels = nextLabels;
  state.gateLanguage = lang.code;
  for (const section of state.resume.sections || []) {
    const oldDefault = previousLabels[section.type];
    const nextDefault = nextLabels[section.type];
    if (oldDefault && nextDefault && section.title === oldDefault) section.title = nextDefault;
  }
  updateLanguageUI();
  renderSectionList();
  populateAddSection();
  refreshTemplateThumbnails();
  scheduleRender();
  commitHistory();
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

function traitsFor(template) {
  const parts = [];
  if (template.columns === 'left') parts.push('Left sidebar');
  else if (template.columns === 'right') parts.push('Right sidebar');
  else parts.push('Single column');
  if (template.header === 'banner') parts.push('Banner header');
  else if (template.header === 'centered') parts.push('Centred header');
  else if (template.header === 'split') parts.push('Split header');
  else if (template.header === 'monogram') parts.push('Monogram header');
  else if (template.header === 'editorial') parts.push('Editorial header');
  if (template.photo && template.photo !== 'none') parts.push('Photo');
  if (/mono|courier/i.test(template.fontHead)) parts.push('Monospace type');
  else if (/georgia|palatino|times new roman|"serif"/i.test(`${template.fontHead} ${template.fontBody}`)) parts.push('Serif type');
  else parts.push('Sans type');
  if (['corner', 'frame', 'stripe', 'dots', 'watermark'].includes(template.decor)) parts.push('Page decoration');
  return parts.slice(0, 3).join(' · ');
}

function initGateUI() {
  if (els.gateLanguage) {
    els.gateLanguage.innerHTML = LANGUAGES.map((language) => (
      `<option value="${language.code}">${escapeHtml(language.native)} — ${escapeHtml(language.name)}</option>`
    )).join('');
    els.gateLanguage.value = state.gateLanguage;
  }
  buildGateCategories();
}

function buildGateCategories() {
  if (!els.gateCategories) return;
  els.gateCategories.innerHTML = TEMPLATE_CATEGORIES.map((category) => `
    <button class="doc-chip" type="button" data-gate-category="${escapeHtml(category)}" aria-pressed="${category === state.gateCategory}">${escapeHtml(category)}</button>`).join('');
  $$('[data-gate-category]', els.gateCategories).forEach((button) => {
    button.addEventListener('click', () => {
      state.gateCategory = button.dataset.gateCategory;
      buildGateCategories();
      renderDesignGallery();
    });
  });
}

function filteredGateTemplates() {
  const needle = state.gateSearch.trim().toLowerCase();
  return CV_TEMPLATES.filter((template) => {
    if (state.gateCategory !== 'All' && template.category !== state.gateCategory) return false;
    if (needle && !`${template.name} ${template.category} ${traitsFor(template)}`.toLowerCase().includes(needle)) return false;
    return true;
  });
}

function renderDesignGallery() {
  if (!els.gateGrid) return;
  const templates = filteredGateTemplates();
  if (els.gateCount) {
    els.gateCount.textContent = `${templates.length} of ${CV_TEMPLATES.length} designs`;
  }
  if (!templates.length) {
    els.gateGrid.innerHTML = '<p class="cv-gate-empty">No design matches that search. Try another keyword or category.</p>';
    updateGateSelection();
    return;
  }
  els.gateGrid.innerHTML = templates.map((template) => {
    const selected = template.id === state.gateSelected;
    return `
      <article class="cv-design-card${selected ? ' is-selected' : ''}" data-design-card="${template.id}">
        <button class="cv-design-preview" type="button" data-design-select="${template.id}" aria-pressed="${selected}" aria-label="Select the ${escapeHtml(template.name)} design">
          <span class="cv-design-thumb"><canvas width="210" height="297" data-design-canvas="${template.id}"></canvas></span>
          <span class="cv-design-check" aria-hidden="true">✓</span>
        </button>
        <div class="cv-design-info">
          <div class="cv-design-title"><strong>${escapeHtml(template.name)}</strong><span>${escapeHtml(template.category)}</span></div>
          <p class="cv-design-desc">${escapeHtml(traitsFor(template))}</p>
          <button class="doc-btn doc-btn-soft" type="button" data-design-choose="${template.id}">Choose This Design</button>
        </div>
      </article>`;
  }).join('');
  $$('[data-design-select]', els.gateGrid).forEach((button) => {
    button.addEventListener('click', () => selectGateDesign(button.dataset.designSelect));
  });
  $$('[data-design-choose]', els.gateGrid).forEach((button) => {
    button.addEventListener('click', () => applyGateDesign(button.dataset.designChoose));
  });
  queueThumbnails(templates, 'gate');
  updateGateSelection();
}

function updateGateSelection() {
  if (!state.resume && !state.started) {
    if (els.gateStart) {
      els.gateStart.disabled = !state.gateSelected;
      els.gateStart.textContent = 'Choose This Design';
    }
  }
  const selected = state.gateSelected ? getTemplate(state.gateSelected) : null;
  if (els.gateGrid) {
    $$('[data-design-card]', els.gateGrid).forEach((card) => {
      const active = Boolean(selected) && card.dataset.designCard === selected.id;
      card.classList.toggle('is-selected', active);
      const previewButton = card.querySelector('[data-design-select]');
      if (previewButton) previewButton.setAttribute('aria-pressed', String(active));
      const chooseButton = card.querySelector('[data-design-choose]');
      if (chooseButton) chooseButton.textContent = active ? 'Selected — Open editor' : 'Choose This Design';
    });
  }
  if (els.gateSelection) {
    if (!selected) {
      els.gateSelection.textContent = 'Choose a design to see it applied in the editor.';
    } else if (state.resume && state.started) {
      els.gateSelection.innerHTML = `<strong>${escapeHtml(selected.name)}</strong> selected. Your current CV content, sections and photo stay exactly as they are.`;
    } else {
      els.gateSelection.innerHTML = `<strong>${escapeHtml(selected.name)}</strong> · ${escapeHtml(selected.category)}. ${escapeHtml(traitsFor(selected))}.`;
    }
  }
  if (els.gateStart) {
    els.gateStart.disabled = !selected;
    els.gateStart.textContent = state.resume && state.started ? 'Apply design and continue' : 'Choose This Design';
  }
}

function selectGateDesign(id) {
  state.gateSelected = id;
  updateGateSelection();
}

function focusNameField() {
  if (typeof window.matchMedia === 'function' && !window.matchMedia('(pointer: fine)').matches) return;
  setTimeout(() => els.fullName?.focus({ preventScroll: true }), 120);
}

function applyGateDesign(id) {
  const template = getTemplate(id);
  state.gateSelected = template.id;
  const lang = getLanguage(state.gateLanguage || state.resume?.language || 'en');
  if (state.resume && state.started) {
    if (state.resume.language !== lang.code) applyLanguage(lang.code);
    state.resume.template = template.id;
    enterEditor({ scroll: true });
    scheduleRender();
    commitHistory();
    toast(`${template.name} applied. Your content was not changed.`, 'success');
    return;
  }
  state.resume = emptyResume(lang.code);
  state.resume.template = template.id;
  state.started = true;
  state.openSections = new Set(state.resume.sections?.length ? [state.resume.sections[0].id] : []);
  state.openEntries.clear();
  enterEditor({ reset: true, scroll: true });
  focusNameField();
}

function openGalleryFromEditor() {
  if (!state.resume) {
    showDesignGallery();
    return;
  }
  state.galleryFromEditor = true;
  state.gateSelected = state.resume.template;
  state.gateLanguage = state.resume.language;
  if (els.builder) els.builder.hidden = true;
  if (els.gate) els.gate.hidden = false;
  if (els.gateBack) els.gateBack.hidden = false;
  if (els.gateExample) els.gateExample.hidden = true;
  if (els.gateLanguage) els.gateLanguage.value = state.resume.language;
  renderDesignGallery();
  updateGateSelection();
  requestAnimationFrame(() => scrollToElement(els.gate));
}

function showDesignGallery() {
  state.galleryFromEditor = false;
  state.gateSelected = null;
  state.gateLanguage = 'en';
  if (els.builder) els.builder.hidden = true;
  if (els.gate) els.gate.hidden = false;
  if (els.gateBack) els.gateBack.hidden = true;
  if (els.gateExample) els.gateExample.hidden = false;
  if (els.gateLanguage) els.gateLanguage.value = state.gateLanguage;
  renderDesignGallery();
  updateGateSelection();
}

function continueEditing() {
  if (!state.resume) return;
  if (state.gateLanguage && state.resume.language !== state.gateLanguage) {
    applyLanguage(state.gateLanguage);
  }
  enterEditor({ scroll: true });
}

function startExample() {
  const lang = getLanguage(state.gateLanguage || 'en');
  state.resume = sampleResume(lang.code);
  state.resume.template = state.gateSelected || state.resume.template;
  state.started = true;
  state.openSections = new Set(state.resume.sections?.length ? [state.resume.sections[0].id] : []);
  state.openEntries.clear();
  enterEditor({ reset: true, scroll: true });
  toast('Example content loaded. Replace it with your own details before exporting.', 'info');
  focusNameField();
}

function clearResume() {
  if (!state.resume) return;
  confirmAction({
    title: 'Clear this CV?',
    message: 'This removes everything kept in this tab, including the photo. Nothing has been saved to the browser, so a cleared CV cannot be restored. Download a PDF or DOCX first if you want to keep it.',
    confirmLabel: 'Clear CV',
    danger: true
  }).then((confirmed) => {
    if (!confirmed) return;
    const language = state.resume.language;
    const template = state.resume.template;
    state.resume = emptyResume(language);
    state.resume.template = template;
    state.photoImage = null;
    state.photoSource = '';
    state.previewPage = 0;
    state.openSections.clear();
    state.openEntries.clear();
    enterEditor({ reset: true, scroll: true });
    if (els.personalCard) els.personalCard.open = true;
    if (els.summaryCard) els.summaryCard.open = false;
    setMobileView('edit', { scroll: false });
    toast('CV cleared from this tab. Nothing was stored and nothing can be restored.', 'success');
  });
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

function updateAppTitle() {
  if (!els.appName) return;
  const name = state.resume?.personal?.fullName?.trim();
  els.appName.textContent = name || 'Untitled CV';
}

function syncPersonalFields() {
  if (!state.resume) return;
  PERSONAL_FIELDS.forEach(([key, element]) => {
    if (element) element.value = state.resume.personal[key] || '';
  });
  if (els.summary) els.summary.value = state.resume.personal.summary || '';
  updateCardHints();
  updateAppTitle();
}

function updateCardHints() {
  if (!state.resume) return;
  const personal = state.resume.personal || {};
  const name = personal.fullName?.trim();
  const contact = personal.email?.trim() || personal.phone?.trim();
  if (els.personalHint) {
    els.personalHint.textContent = name
      ? (contact ? `${name} · ${contact}` : name)
      : 'Add your name and contact details';
  }
  if (els.summaryHint) {
    els.summaryHint.textContent = personal.summary?.trim() ? 'Added' : 'Add a short profile';
  }
}

function enterEditor({ reset = false, scroll = false } = {}) {
  if (!state.resume) return;
  if (els.gate) els.gate.hidden = true;
  if (els.builder) els.builder.hidden = false;
  state.galleryFromEditor = false;
  if (els.gateBack) els.gateBack.hidden = true;
  updateLanguageUI();
  syncPersonalFields();
  renderSectionList();
  populateAddSection();
  buildTemplateCategories();
  renderTemplateGrid();
  renderPhotoPanel();
  setMobileView('edit', { scroll: false });
  updateTemplateSelection();
  if (reset) resetHistory();
  updateHistoryButtons();
  scheduleRender();
  if (scroll) requestAnimationFrame(() => scrollToElement(els.appBar || els.builder));
}

function sectionIcon(type) {
  return SECTION_TYPES.find((item) => item.type === type)?.icon || '✳️';
}

const TAG_SECTIONS = new Set(['skills', 'languages']);

function isTagSection(type) {
  return TAG_SECTIONS.has(type);
}

function isTextSection(type) {
  return type === 'additional';
}

function entryHasContent(entry) {
  return Object.entries(entry || {}).some(([key, value]) => key !== 'id' && String(value || '').trim());
}

function entryTitle(section, entry) {
  switch (section.type) {
    case 'experience':
    case 'volunteer':
      return entry.role || entry.company || entry.organization || 'New role';
    case 'education':
      return entry.degree || entry.institution || 'New qualification';
    case 'projects':
      return entry.name || entry.role || 'New project';
    case 'certifications':
      return entry.name || entry.issuer || 'New certification';
    case 'achievements':
    case 'awards':
      return entry.title || entry.issuer || 'New entry';
    case 'references':
      return entry.name || entry.role || 'New reference';
    case 'custom':
      return entry.heading || entry.subheading || 'New item';
    default:
      return Object.entries(entry || {}).find(([key, value]) => key !== 'id' && String(value || '').trim())?.[1] || 'New entry';
  }
}

function entryMeta(section, entry) {
  const dates = [entry.start, entry.end].filter(Boolean).join(' – ');
  switch (section.type) {
    case 'experience':
      return [entry.company, entry.location, dates].filter(Boolean).join(' · ');
    case 'education':
      return [entry.institution, entry.location, dates].filter(Boolean).join(' · ');
    case 'projects':
      return [entry.role, entry.link, dates].filter(Boolean).join(' · ');
    case 'certifications':
      return [entry.issuer, entry.year].filter(Boolean).join(' · ');
    case 'achievements':
      return entry.year || '';
    case 'awards':
      return [entry.issuer, entry.year].filter(Boolean).join(' · ');
    case 'volunteer':
      return [entry.organization, entry.location, dates].filter(Boolean).join(' · ');
    case 'references':
      return [entry.role, entry.contact].filter(Boolean).join(' · ');
    case 'custom':
      return entry.subheading || '';
    default:
      return '';
  }
}

function sectionSummary(section) {
  if (isTagSection(section.type)) {
    const count = (section.items || []).filter(Boolean).length;
    return count ? `${count} ${count === 1 ? 'item' : 'items'}` : 'Optional — nothing added yet';
  }
  if (isTextSection(section.type)) {
    const text = String(section.text || '').trim();
    if (!text) return 'Optional — add notes';
    return text.length > 70 ? `${text.slice(0, 70)}…` : text;
  }
  const entries = section.entries || [];
  if (!entries.length) return 'Optional — add your first entry';
  const filled = entries.filter(entryHasContent);
  const label = filled.length ? entryTitle(section, filled[0]) : '';
  const count = `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`;
  return label ? `${count} · ${label}` : count;
}

function sectionNoun(type) {
  switch (type) {
    case 'experience':
    case 'volunteer':
      return 'role';
    case 'education':
      return 'qualification';
    case 'projects':
      return 'project';
    case 'certifications':
      return 'certification';
    case 'achievements':
      return 'achievement';
    case 'awards':
      return 'award';
    case 'references':
      return 'reference';
    case 'custom':
      return 'item';
    default:
      return 'entry';
  }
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
    const hidden = section.visible === false;
    const body = open ? renderSectionBody(section) : '';
    return `
      <article class="cv-section-item${open ? ' is-open' : ''}${hidden ? ' is-hidden' : ''}" data-section-id="${escapeHtml(section.id)}">
        <div class="cv-section-head">
          <button class="cv-section-toggle" type="button" data-action="toggle-section" aria-expanded="${open}" aria-label="${open ? 'Collapse' : 'Expand'} ${escapeHtml(title)}">
            <span class="cv-section-icon" aria-hidden="true">${sectionIcon(section.type)}</span>
            <span class="cv-section-title">
              <strong>${escapeHtml(title)}</strong>
              <span class="cv-section-summary">${hidden ? 'Hidden from the CV · ' : ''}${escapeHtml(sectionSummary(section))}</span>
            </span>
            <span class="cv-section-chevron" aria-hidden="true">${open ? '▴' : '▾'}</span>
          </button>
          <div class="cv-section-actions">
            <button class="doc-btn doc-btn-small doc-btn-soft" type="button" data-action="add-entry">＋ Add</button>
            <button class="doc-btn doc-btn-small" type="button" data-action="toggle-visible" aria-label="${hidden ? 'Show' : 'Hide'} ${escapeHtml(title)}">${hidden ? 'Show' : 'Hide'}</button>
            <button class="doc-btn doc-btn-small doc-btn-icon" type="button" data-action="move-up" aria-label="Move ${escapeHtml(title)} up" ${index === 0 ? 'disabled' : ''}>↑</button>
            <button class="doc-btn doc-btn-small doc-btn-icon" type="button" data-action="move-down" aria-label="Move ${escapeHtml(title)} down" ${index === sections.length - 1 ? 'disabled' : ''}>↓</button>
            <button class="doc-btn doc-btn-small doc-btn-danger" type="button" data-action="delete-section" aria-label="Delete ${escapeHtml(title)}">Delete</button>
          </div>
        </div>
        ${body}
      </article>`;
  }).join('');
}

function renderSectionBody(section) {
  const title = escapeHtml(section.title || '');
  let inner = `
    <div class="doc-field cv-section-title-field">
      <label class="doc-label" for="cv-title-${escapeHtml(section.id)}">Section heading</label>
      <input class="doc-input doc-input-small" id="cv-title-${escapeHtml(section.id)}" type="text" value="${title}" data-section-title>
    </div>`;

  if (isTagSection(section.type)) {
    const items = (section.items || []).filter(Boolean);
    const noun = section.type === 'languages' ? 'language' : 'skill';
    inner += `
      <div class="cv-tag-editor">
        <div class="cv-tag-list">
          ${items.length ? items.map((item, index) => `
            <span class="cv-tag">${escapeHtml(item)}<button class="cv-tag-remove" type="button" data-action="remove-tag" data-index="${index}" aria-label="Remove ${escapeHtml(item)}">×</button></span>`).join('') : `<p class="cv-empty-line">No ${noun}s added yet.</p>`}
        </div>
        <div class="cv-tag-add">
          <label class="doc-visually-hidden" for="cv-tag-${escapeHtml(section.id)}">Add a ${noun}</label>
          <input class="doc-input" id="cv-tag-${escapeHtml(section.id)}" type="text" data-tag-input placeholder="Type a ${noun} and press Enter" autocomplete="off">
          <button class="doc-btn doc-btn-small doc-btn-soft" type="button" data-action="add-tag">Add</button>
        </div>
        <p class="doc-hint">Add one at a time. Tap × to remove an item.</p>
      </div>`;
  } else if (isTextSection(section.type)) {
    inner += `
      <div class="doc-field">
        <label class="doc-label" for="cv-extra-${escapeHtml(section.id)}">Anything else worth including</label>
        <textarea class="doc-textarea" id="cv-extra-${escapeHtml(section.id)}" rows="4" data-section-text placeholder="Awards, publications, interests, availability or other relevant notes.">${escapeHtml(section.text || '')}</textarea>
        <p class="doc-hint">Optional. Leave this empty and the section stays out of the CV.</p>
      </div>`;
  } else {
    const entries = section.entries || [];
    const noun = sectionNoun(section.type);
    inner += `
      <div class="cv-entry-list">
        ${entries.length ? entries.map((entry, index) => renderEntry(section, entry, index)).join('') : `<p class="cv-empty-line">No ${noun}s yet. Use “Add” to create one.</p>`}
      </div>
      <button class="doc-btn doc-btn-small doc-btn-soft cv-add-entry" type="button" data-action="add-entry">＋ Add another ${escapeHtml(noun)}</button>`;
  }
  return `<div class="cv-section-body doc-stack">${inner}</div>`;
}

function renderEntry(section, entry, index) {
  const editing = state.openEntries.has(entry.id);
  const heading = entryTitle(section, entry);
  const meta = entryMeta(section, entry);
  const total = section.entries?.length || 1;
  if (!editing) {
    return `
      <div class="cv-entry" data-entry-id="${escapeHtml(entry.id)}">
        <div class="cv-entry-summary">
          <div class="cv-entry-info">
            <strong>${escapeHtml(heading)}</strong>
            <span>${escapeHtml(meta || 'No details yet')}</span>
          </div>
          <div class="cv-entry-actions">
            <button class="doc-btn doc-btn-small doc-btn-soft" type="button" data-action="edit-entry">Edit</button>
            <button class="doc-btn doc-btn-small doc-btn-icon" type="button" data-action="entry-up" aria-label="Move entry up" ${index === 0 ? 'disabled' : ''}>↑</button>
            <button class="doc-btn doc-btn-small doc-btn-icon" type="button" data-action="entry-down" aria-label="Move entry down" ${index === total - 1 ? 'disabled' : ''}>↓</button>
            <button class="doc-btn doc-btn-small doc-btn-danger" type="button" data-action="delete-entry" aria-label="Delete entry">Delete</button>
          </div>
        </div>
      </div>`;
  }
  const fields = ENTRY_FIELDS[section.type] || ENTRY_FIELDS.custom;
  return `
    <div class="cv-entry is-editing" data-entry-id="${escapeHtml(entry.id)}">
      <div class="cv-entry-head">
        <strong>${escapeHtml(heading)}</strong>
        <div class="cv-entry-actions">
          <button class="doc-btn doc-btn-small doc-btn-soft" type="button" data-action="edit-entry">Done</button>
          <button class="doc-btn doc-btn-small doc-btn-icon" type="button" data-action="entry-up" aria-label="Move entry up" ${index === 0 ? 'disabled' : ''}>↑</button>
          <button class="doc-btn doc-btn-small doc-btn-icon" type="button" data-action="entry-down" aria-label="Move entry down" ${index === total - 1 ? 'disabled' : ''}>↓</button>
          <button class="doc-btn doc-btn-small doc-btn-danger" type="button" data-action="delete-entry" aria-label="Delete entry">Delete</button>
        </div>
      </div>
      <div class="cv-entry-fields doc-grid doc-grid-2">
        ${fields.map((field) => {
          const value = escapeHtml(entry[field.key] || '');
          if (field.multiline) {
            return `<div class="doc-field cv-field-wide"><label class="doc-label">${escapeHtml(field.label)}</label><textarea class="doc-textarea" rows="3" data-entry-field="${field.key}" placeholder="${escapeHtml(field.placeholder || '')}">${value}</textarea></div>`;
          }
          return `<div class="doc-field"><label class="doc-label">${escapeHtml(field.label)}</label><input class="doc-input doc-input-small" type="text" value="${value}" data-entry-field="${field.key}" placeholder="${escapeHtml(field.placeholder || '')}"></div>`;
        }).join('')}
      </div>
    </div>`;
}

function findSection(id) {
  return state.resume?.sections?.find((section) => section.id === id);
}

function findEntry(section, id) {
  return section?.entries?.find((entry) => entry.id === id);
}

function focusEntryField(entryId) {
  requestAnimationFrame(() => {
    const row = els.sectionList?.querySelector(`[data-entry-id="${entryId}"]`);
    const field = row?.querySelector('[data-entry-field]');
    field?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}

function addTag(section, raw) {
  const value = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!value) return;
  section.items = section.items || [];
  const exists = section.items.some((item) => item.toLowerCase() === value.toLowerCase());
  if (!exists) {
    section.items.push(value);
    scheduleRender();
    commitHistory();
  } else {
    toast(`“${value}” is already in this section.`, 'info');
  }
  state.openSections.add(section.id);
  renderSectionList();
  requestAnimationFrame(() => {
    els.sectionList?.querySelector(`[data-section-id="${section.id}"] [data-tag-input]`)?.focus();
  });
}

function addSection() {
  const type = els.addSectionSelect?.value || 'experience';
  const section = sectionDefaults(type, state.resume.language);
  state.resume.sections.push(section);
  state.openSections.add(section.id);
  if (!isTagSection(type) && !isTextSection(type)) {
    const entry = blankEntry(type);
    section.entries.push(entry);
    state.openEntries = new Set([entry.id]);
  }
  renderSectionList();
  scheduleRender();
  commitHistory();
  toast(`Added ${section.title}.`, 'success');
  if (!isTagSection(type) && !isTextSection(type)) focusEntryField(section.entries[0].id);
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
      state.resume.sections = state.resume.sections.filter((entry) => entry.id !== section.id);
      state.openSections.delete(section.id);
      (section.entries || []).forEach((entry) => state.openEntries.delete(entry.id));
      renderSectionList();
      scheduleRender();
      commitHistory();
      toast('Section deleted. Use Undo to restore it.', 'success');
    });
    return;
  }
  if (action === 'add-entry') {
    if (isTagSection(section.type) || isTextSection(section.type)) {
      state.openSections.add(section.id);
      renderSectionList();
      requestAnimationFrame(() => {
        const selector = isTagSection(section.type) ? '[data-tag-input]' : '[data-section-text]';
        els.sectionList?.querySelector(`[data-section-id="${section.id}"] ${selector}`)?.focus();
      });
      return;
    }
    const entry = blankEntry(section.type);
    section.entries = section.entries || [];
    section.entries.push(entry);
    state.openEntries = new Set([entry.id]);
    state.openSections.add(section.id);
    renderSectionList();
    scheduleRender();
    commitHistory();
    focusEntryField(entry.id);
    return;
  }
  if (action === 'add-tag') {
    addTag(section, item.querySelector('[data-tag-input]')?.value || '');
    return;
  }
  if (action === 'remove-tag') {
    const index = Number(button.dataset.index);
    section.items = (section.items || []).filter((_, itemIndex) => itemIndex !== index);
    renderSectionList();
    scheduleRender();
    commitHistory();
    return;
  }
  const entryItem = button.closest('[data-entry-id]');
  const entry = entryItem ? findEntry(section, entryItem.dataset.entryId) : null;
  if (!entry) return;
  if (action === 'edit-entry') {
    if (state.openEntries.has(entry.id)) {
      state.openEntries.delete(entry.id);
      renderSectionList();
    } else {
      state.openEntries = new Set([entry.id]);
      state.openSections.add(section.id);
      renderSectionList();
      focusEntryField(entry.id);
    }
    return;
  }
  if (action === 'delete-entry') {
    section.entries = section.entries.filter((itemEntry) => itemEntry.id !== entry.id);
    state.openEntries.delete(entry.id);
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

function handleSectionKeydown(event) {
  const input = event.target.closest('[data-tag-input]');
  if (!input) return;
  const item = input.closest('[data-section-id]');
  const section = item ? findSection(item.dataset.sectionId) : null;
  if (!section) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    addTag(section, input.value);
  } else if (event.key === 'Backspace' && !input.value && (section.items || []).length) {
    section.items.pop();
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
  if (event.target.matches('[data-tag-input]')) return;
  let entryItem = null;
  let entry = null;
  if (event.target.matches('[data-section-title]')) {
    section.title = event.target.value;
    const heading = item.querySelector('.cv-section-title strong');
    if (heading) heading.textContent = event.target.value || 'Section';
  } else if (event.target.matches('[data-section-text]')) {
    section.text = event.target.value;
  } else if (event.target.matches('[data-entry-field]')) {
    entryItem = event.target.closest('[data-entry-id]');
    entry = entryItem ? findEntry(section, entryItem.dataset.entryId) : null;
    if (entry) {
      entry[event.target.dataset.entryField] = event.target.value;
      const heading = entryItem.querySelector('.cv-entry-head > strong');
      if (heading) heading.textContent = entryTitle(section, entry);
    }
  }
  const summary = item.querySelector('.cv-section-summary');
  if (summary) {
    summary.textContent = `${section.visible === false ? 'Hidden from the CV · ' : ''}${sectionSummary(section)}`;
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
      <span class="cv-template-traits">${escapeHtml(traitsFor(template))}</span>
    </button>`).join('');
  $$('[data-template]', els.templateGrid).forEach((button) => {
    button.addEventListener('click', () => selectTemplate(button.dataset.template));
  });
  queueThumbnails(templates, 'design');
}

function updateTemplateSelection() {
  if (!state.resume) return;
  if (els.templateGrid) {
    $$('[data-template]', els.templateGrid).forEach((button) => {
      const active = button.dataset.template === state.resume.template;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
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
  updatePreviewMeta();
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

function queueThumbnails(templates, target = 'design') {
  if (!state.resume && target === 'design') return;
  state.thumbnailQueue = templates.map((template) => ({ id: template.id, language: target === 'gate' ? state.gateLanguage : state.resume?.language || 'en', target }));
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
  const root = job.target === 'gate' ? els.gateGrid : els.templateGrid;
  const canvas = job.target === 'gate'
    ? root?.querySelector(`[data-design-canvas="${job.id}"]`)
    : root?.querySelector(`[data-template-canvas="${job.id}"]`);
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
          width: CV_PAGE.width,
          height: CV_PAGE.height
        });
        attachSidebarBlocks(layout, sample, job.language);
        const full = document.createElement('canvas');
        drawResumePage(full, layout, 0);
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(full, 0, 0, canvas.width, canvas.height);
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
  if (els.gate && !els.gate.hidden) {
    renderDesignGallery();
  }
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

function updatePreviewMeta() {
  if (!els.previewMeta || !state.resume) return;
  const template = getTemplate(state.resume.template);
  const lang = getLanguage(state.resume.language);
  const pages = Math.max(1, state.previewPages);
  els.previewMeta.textContent = `${template.name} · ${lang.native} · A4 · ${pages} page${pages === 1 ? '' : 's'}`;
}

function previewBaseWidth() {
  const stage = els.previewStage;
  if (!stage) return 0;
  const style = getComputedStyle(stage);
  const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
  const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
  let width = Math.max(0, stage.clientWidth - padX);
  if (state.fitMode === 'page') {
    const rect = stage.getBoundingClientRect();
    const viewportHeight = Math.max(240, window.innerHeight - Math.max(0, rect.top) - 24);
    let height = stage.clientHeight - padY;
    if (!height || height < 120 || height > viewportHeight) height = viewportHeight - padY;
    if (height > 80) width = Math.min(width, height * (CV_PAGE.width / CV_PAGE.height));
  }
  return Math.floor(width);
}

function applyZoom() {
  if (!els.previewCanvas) return;
  const base = previewBaseWidth();
  if (base > 0) {
    const cssWidth = Math.max(120, Math.round(base * state.zoom));
    els.previewCanvas.style.width = `${cssWidth}px`;
    els.previewCanvas.style.maxWidth = 'none';
    els.previewCanvas.style.height = 'auto';
  }
  els.previewStage?.classList.toggle('is-zoomed', state.zoom > 1.001);
  if (els.zoomLabel) els.zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
  if (els.fitWidth) els.fitWidth.setAttribute('aria-pressed', String(state.fitMode === 'width'));
  if (els.fitPage) els.fitPage.setAttribute('aria-pressed', String(state.fitMode === 'page'));
}

function setFitMode(mode) {
  state.fitMode = mode === 'page' ? 'page' : 'width';
  state.zoom = 1;
  applyZoom();
}

function setZoom(value) {
  state.zoom = clamp(value, 0.5, 2.5);
  applyZoom();
}

function stickyHeaderOffset() {
  const bar = document.querySelector('.topbar');
  return bar ? bar.getBoundingClientRect().height : 0;
}

function scrollToElement(element, extraOffset = 0, behavior = 'smooth') {
  if (!element) return;
  const top = element.getBoundingClientRect().top + window.scrollY - stickyHeaderOffset() - extraOffset - 6;
  window.scrollTo({ top: Math.max(0, top), behavior });
}

function setMobileView(view, { scroll = true } = {}) {
  state.mobileView = view === 'preview' ? 'preview' : 'edit';
  els.mobileViews.forEach((button) => {
    const active = button.dataset.cvView === state.mobileView;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
  });
  els.editorPanel?.classList.toggle('is-mobile-hidden', state.mobileView === 'preview');
  els.previewPanel?.classList.toggle('is-mobile-active', state.mobileView === 'preview');
  if (!scroll) return;
  requestAnimationFrame(() => {
    if (state.mobileView === 'preview') applyZoom();
    scrollToElement(els.mobileSwitch);
  });
}

function goToPreviewPage(nextIndex) {
  const target = clamp(Number(nextIndex), 0, Math.max(0, state.previewPages - 1));
  if (target === state.previewPage) return;
  state.previewPage = target;
  refreshPreview();
}

function renderPageDots() {
  if (!els.pageDots) return;
  const total = state.previewPages;
  els.pageDots.classList.toggle('is-visible', total > 1);
  if (total <= 1) {
    els.pageDots.innerHTML = '';
    return;
  }
  els.pageDots.innerHTML = Array.from({ length: total }, (_, index) => (
    `<button type="button" class="cv-page-dot${index === state.previewPage ? ' is-active' : ''}" data-page-dot="${index}" aria-label="Show page ${index + 1} of ${total}"${index === state.previewPage ? ' aria-current="page"' : ''}></button>`
  )).join('');
  $$('[data-page-dot]', els.pageDots).forEach((dot) => {
    dot.addEventListener('click', () => goToPreviewPage(Number(dot.dataset.pageDot)));
  });
}

function setPreviewFullscreen(active) {
  if (!els.previewPanel) return;
  const next = Boolean(active);
  els.previewPanel.classList.toggle('is-fullscreen', next);
  document.body.classList.toggle('cv-preview-open', next);
  els.previewFull?.setAttribute('aria-pressed', String(next));
  if (els.previewFull) els.previewFull.textContent = next ? '✕ Exit full screen' : '⛶ Full screen';
  requestAnimationFrame(() => {
    applyZoom();
    if (next) els.previewStage?.scrollTo({ top: 0, left: 0 });
  });
}

function updatePageStripSelection() {
  if (!els.pageStrip) return;
  $$('[data-page]', els.pageStrip).forEach((button) => {
    button.setAttribute('aria-current', String(Number(button.dataset.page) === state.previewPage));
  });
}

function renderPageStrip(layout) {
  const strip = els.pageStrip;
  if (!strip) return;
  const total = layout.pages.length;
  strip.hidden = total <= 1;
  if (total <= 1) {
    strip.innerHTML = '';
    return;
  }
  strip.innerHTML = layout.pages.map((_, index) => `
    <button class="cv-page-thumb" type="button" data-page="${index}" aria-current="${index === state.previewPage}" aria-label="Show page ${index + 1} of ${total}">
      <canvas width="84" height="119" data-page-canvas="${index}" aria-hidden="true"></canvas>
      <span>${index + 1}</span>
    </button>`).join('');
  layout.pages.forEach((_, index) => {
    const thumb = strip.querySelector(`[data-page-canvas="${index}"]`);
    if (!thumb) return;
    const full = document.createElement('canvas');
    drawResumePage(full, layout, index);
    const ctx = thumb.getContext('2d');
    ctx.clearRect(0, 0, thumb.width, thumb.height);
    ctx.drawImage(full, 0, 0, thumb.width, thumb.height);
  });
}

function schedulePageStrip(layout) {
  if (!els.pageStrip) return;
  clearTimeout(pageStripTimer);
  const token = ++pageStripToken;
  if (layout.pages.length <= 1) {
    els.pageStrip.hidden = true;
    els.pageStrip.innerHTML = '';
    return;
  }
  els.pageStrip.hidden = false;
  pageStripTimer = setTimeout(() => {
    if (token !== pageStripToken) return;
    renderPageStrip(layout);
  }, 350);
}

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
    renderPageDots();
    applyZoom();
    updatePageStripSelection();
    schedulePageStrip(layout);
    updatePreviewMeta();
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
      if (key === 'fullName') updateAppTitle();
      updateCardHints();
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

function bindGate() {
  els.gateLanguage?.addEventListener('change', () => {
    state.gateLanguage = els.gateLanguage.value || 'en';
    renderDesignGallery();
    updateGateSelection();
  });
  els.gateSearch?.addEventListener('input', debounce(() => {
    state.gateSearch = els.gateSearch.value;
    renderDesignGallery();
  }, 180));
  els.gateStart?.addEventListener('click', () => {
    if (state.gateSelected) applyGateDesign(state.gateSelected);
  });
  els.gateBack?.addEventListener('click', continueEditing);
  els.gateExample?.addEventListener('click', startExample);
}

function bindToolbar() {
  els.changeDesign?.addEventListener('click', openGalleryFromEditor);
  els.changeLanguage?.addEventListener('click', openLanguageDialog);
  els.undo?.addEventListener('click', undo);
  els.redo?.addEventListener('click', redo);
  els.exportPdf?.addEventListener('click', exportPdf);
  els.exportDocx?.addEventListener('click', exportDocx);
  els.mobileViews.forEach((button) => button.addEventListener('click', () => setMobileView(button.dataset.cvView)));
  els.tabs.forEach((button) => button.addEventListener('click', () => setTab(button.dataset.cvTab)));
  els.sectionList?.addEventListener('click', handleSectionAction);
  els.sectionList?.addEventListener('input', handleSectionInput);
  els.sectionList?.addEventListener('keydown', handleSectionKeydown);
  els.addSectionButton?.addEventListener('click', addSection);
  els.clearButton?.addEventListener('click', clearResume);
  els.templateSearch?.addEventListener('input', debounce(() => {
    state.templateSearch = els.templateSearch.value;
    renderTemplateGrid();
  }, 180));
  els.prevPage?.addEventListener('click', () => goToPreviewPage(state.previewPage - 1));
  els.nextPage?.addEventListener('click', () => goToPreviewPage(state.previewPage + 1));
  els.previewFull?.addEventListener('click', () => setPreviewFullscreen(!els.previewPanel?.classList.contains('is-fullscreen')));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (els.previewPanel?.classList.contains('is-fullscreen')) setPreviewFullscreen(false);
  });
  let swipeStart = null;
  els.previewStage?.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1) { swipeStart = null; return; }
    swipeStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });
  els.previewStage?.addEventListener('touchend', (event) => {
    if (!swipeStart) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - swipeStart.x;
    const dy = touch.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    goToPreviewPage(state.previewPage + (dx < 0 ? 1 : -1));
  }, { passive: true });
  els.pageStrip?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (!button) return;
    goToPreviewPage(Number(button.dataset.page));
  });
  els.zoomOut?.addEventListener('click', () => setZoom(state.zoom - 0.1));
  els.zoomIn?.addEventListener('click', () => setZoom(state.zoom + 0.1));
  els.fitWidth?.addEventListener('click', () => setFitMode('width'));
  els.fitPage?.addEventListener('click', () => setFitMode('page'));
  window.addEventListener('resize', debounce(() => applyZoom(), 140));
  if (typeof ResizeObserver === 'function' && els.previewStage) {
    const observer = new ResizeObserver(() => applyZoom());
    observer.observe(els.previewStage);
  }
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
      toast('This CV is kept in this tab only. Download a PDF or DOCX before closing or reloading.', 'info');
    }
  });
}

function populateAddSection() {
  if (!els.addSectionSelect) return;
  const lang = getLanguage(state.resume?.language || state.gateLanguage || 'en');
  els.addSectionSelect.innerHTML = SECTION_TYPES.map((section) => `<option value="${section.type}">${section.icon} ${escapeHtml(lang.labels[section.labelKey] || section.labelKey)}</option>`).join('');
}

function init() {
  if (!els.builder) return;
  populateAddSection();
  initGateUI();
  bindGate();
  bindPersonalFields();
  bindPhotoControls();
  bindToolbar();
  updateHistoryButtons();
  setTab('content');
  showDesignGallery();
}

init();
