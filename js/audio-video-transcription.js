/* LetitEdit AI Audio & Video Transcription — page controller.
 *
 * The page never sends media anywhere. Files are passed to a module worker,
 * decoded there with Mediabunny/WebCodecs and transcribed with Whisper through
 * Transformers.js. Only the model files are fetched, and only after the person
 * presses the download button.
 */
(function () {
  'use strict';

  var U = window.TranscriptionUtils;
  if (!U) return;

  var MAX_BYTES = 300 * 1024 * 1024;
  var MAX_SECONDS = 60 * 60;
  var MAX_FILES = 20;

  var FILES = [
    'onnx/encoder_model_quantized.onnx',
    'onnx/decoder_model_merged_quantized.onnx',
    'tokenizer.json',
    'tokenizer_config.json',
    'config.json',
    'generation_config.json',
    'preprocessor_config.json'
  ];

  var QUALITIES = [
    { key: 'fast', label: 'Fast', note: 'Quickest draft' },
    { key: 'balanced', label: 'Balanced', note: 'Recommended' },
    { key: 'accurate', label: 'Most accurate', note: 'Slowest, largest' }
  ];

  /* The visitor chooses a language family and a quality level. The technical
   * model is an implementation detail: the matching English or multilingual
   * Whisper build is selected here and never shown in the interface. */
  var MODELS = [
    {
      key: 'tiny.en',
      id: 'Xenova/whisper-tiny.en',
      family: 'en',
      quality: 'fast',
      bytes: 42985755
    },
    {
      key: 'tiny',
      id: 'Xenova/whisper-tiny',
      family: 'multi',
      quality: 'fast',
      bytes: 43622127
    },
    {
      key: 'base.en',
      id: 'Xenova/whisper-base.en',
      family: 'en',
      quality: 'balanced',
      bytes: 79041253
    },
    {
      key: 'base',
      id: 'Xenova/whisper-base',
      family: 'multi',
      quality: 'balanced',
      bytes: 79677901
    },
    {
      key: 'small.en',
      id: 'Xenova/whisper-small.en',
      family: 'en',
      quality: 'accurate',
      bytes: 251238776
    },
    {
      key: 'small',
      id: 'Xenova/whisper-small',
      family: 'multi',
      quality: 'accurate',
      bytes: 251875316
    }
  ];

  var LANGUAGES = [
    ['en', 'English'], ['zh', 'Chinese'], ['de', 'German'], ['es', 'Spanish'],
    ['ru', 'Russian'], ['ko', 'Korean'], ['fr', 'French'], ['ja', 'Japanese'],
    ['pt', 'Portuguese'], ['tr', 'Turkish'], ['pl', 'Polish'], ['ca', 'Catalan'],
    ['nl', 'Dutch'], ['ar', 'Arabic'], ['sv', 'Swedish'], ['it', 'Italian'],
    ['id', 'Indonesian'], ['hi', 'Hindi'], ['fi', 'Finnish'], ['vi', 'Vietnamese'],
    ['he', 'Hebrew'], ['uk', 'Ukrainian'], ['el', 'Greek'], ['ms', 'Malay'],
    ['cs', 'Czech'], ['ro', 'Romanian'], ['da', 'Danish'], ['hu', 'Hungarian'],
    ['ta', 'Tamil'], ['no', 'Norwegian'], ['th', 'Thai'], ['ur', 'Urdu'],
    ['hr', 'Croatian'], ['bg', 'Bulgarian'], ['lt', 'Lithuanian'], ['la', 'Latin'],
    ['mi', 'Maori'], ['ml', 'Malayalam'], ['cy', 'Welsh'], ['sk', 'Slovak'],
    ['te', 'Telugu'], ['fa', 'Persian'], ['lv', 'Latvian'], ['bn', 'Bengali'],
    ['sr', 'Serbian'], ['az', 'Azerbaijani'], ['sl', 'Slovenian'], ['kn', 'Kannada'],
    ['et', 'Estonian'], ['mk', 'Macedonian'], ['br', 'Breton'], ['eu', 'Basque'],
    ['is', 'Icelandic'], ['hy', 'Armenian'], ['ne', 'Nepali'], ['mn', 'Mongolian'],
    ['bs', 'Bosnian'], ['kk', 'Kazakh'], ['sq', 'Albanian'], ['sw', 'Swahili'],
    ['gl', 'Galician'], ['mr', 'Marathi'], ['pa', 'Punjabi'], ['si', 'Sinhala'],
    ['km', 'Khmer'], ['sn', 'Shona'], ['yo', 'Yoruba'], ['so', 'Somali'],
    ['af', 'Afrikaans'], ['oc', 'Occitan'], ['ka', 'Georgian'], ['be', 'Belarusian'],
    ['tg', 'Tajik'], ['sd', 'Sindhi'], ['gu', 'Gujarati'], ['am', 'Amharic'],
    ['yi', 'Yiddish'], ['lo', 'Lao'], ['uz', 'Uzbek'], ['fo', 'Faroese'],
    ['ht', 'Haitian Creole'], ['ps', 'Pashto'], ['tk', 'Turkmen'], ['nn', 'Nynorsk'],
    ['mt', 'Maltese'], ['sa', 'Sanskrit'], ['lb', 'Luxembourgish'], ['my', 'Myanmar'],
    ['bo', 'Tibetan'], ['tl', 'Tagalog'], ['mg', 'Malagasy'], ['as', 'Assamese'],
    ['tt', 'Tatar'], ['haw', 'Hawaiian'], ['ln', 'Lingala'], ['ha', 'Hausa'],
    ['ba', 'Bashkir'], ['jw', 'Javanese'], ['su', 'Sundanese']
  ];

  var dom = {};
  var state = {
    worker: null,
    supported: false,
    queue: [],
    selectedId: null,
    nextId: 1,
    family: 'en',
    quality: 'balanced',
    modelKey: 'base.en',
    language: 'en',
    loadedModelKey: null,
    modelLoading: false,
    running: false,
    cancelRequested: false,
    activeItem: null,
    activeJobId: null,
    activeResolve: null,
    activeReject: null,
    modelResolve: null,
    modelReject: null,
    cache: {},
    cacheKnown: false,
    storage: 'unknown',
    notStored: false,
    startupFailed: false,
    consentGiven: false,
    overlayOpen: false,
    overlayError: false,
    restoreFocus: null,
    timer: null,
    startedAt: 0,
    stage: 'idle',
    loadWasCached: false,
    lastProgressAt: 0,
    progressWatch: null,
    startupWatch: null
  };

  var PREFS_KEY = 'letitedit.transcription.prefs.v1';
  var PROGRESS_IDLE_LIMIT = 45000;
  var CACHED_LOAD_IDLE_LIMIT = 60000;
  /* The worker module is under a megabyte but a slow phone connection can take
   * a while to fetch and parse it. Allow 30 seconds before reporting a failure,
   * and recover automatically if the worker answers later. */
  var WORKER_START_LIMIT = 30000;
  var SUPPORT_READY_TEXT =
    'Local processing. A speech model and media decoder run in this tab. The page downloads model files from Hugging Face only after you press the prepare button. Audio and video are never uploaded.';

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function qualityFor(key) {
    for (var i = 0; i < QUALITIES.length; i += 1) {
      if (QUALITIES[i].key === key) return QUALITIES[i];
    }
    return QUALITIES[1];
  }

  function modelForSelection(family, quality) {
    for (var i = 0; i < MODELS.length; i += 1) {
      if (MODELS[i].family === family && MODELS[i].quality === quality) return MODELS[i];
    }
    return MODELS[0];
  }

  function selectedModel() {
    return modelForSelection(state.family, state.quality);
  }

  function syncModelKey() {
    state.modelKey = selectedModel().key;
  }

  function modelIsCached(model) {
    return Boolean((state.cache[model.key] || {}).cached);
  }

  function selectionLabel() {
    var model = selectedModel();
    return (model.family === 'en' ? 'English' : 'Multilingual') + ' · ' + qualityFor(model.quality).label;
  }

  function spokenLanguageLabel() {
    var model = selectedModel();
    if (model.family === 'en') return 'English only';
    if (state.language === 'auto') return 'Detect automatically';
    return languageName(state.language);
  }

  function languageName(code) {
    for (var i = 0; i < LANGUAGES.length; i += 1) {
      if (LANGUAGES[i][0] === code) return LANGUAGES[i][1];
    }
    return String(code || '').toUpperCase();
  }

  function track(event, data) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', event, data || {});
    }
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showError(message) {
    if (!dom.error) return;
    dom.error.textContent = message;
    dom.error.hidden = false;
  }

  function clearError() {
    if (!dom.error) return;
    dom.error.textContent = '';
    dom.error.hidden = true;
  }

  /* ---------------------------------------------------------------------- */
  /* Support and initial render                                             */
  /* ---------------------------------------------------------------------- */

  function simdSupported() {
    try {
      /* Minimal module: (func (result v128) (v128.const i32x4 0 0 0 0)).
       * The ONNX runtime build used here requires WebAssembly SIMD. */
      return WebAssembly.validate(
        new Uint8Array([
          0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0,
          10, 22, 1, 20, 0, 253, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 11
        ])
      );
    } catch (error) {
      return false;
    }
  }

  function checkSupport() {
    var missing = [];
    if (typeof Worker !== 'function') missing.push('Web Workers');
    if (typeof WebAssembly !== 'object' || typeof WebAssembly.instantiate !== 'function') {
      missing.push('WebAssembly');
    } else if (typeof WebAssembly.validate === 'function' && !simdSupported()) {
      missing.push('WebAssembly SIMD');
    }
    if (typeof Blob !== 'function' || typeof URL.createObjectURL !== 'function') {
      missing.push('Blob URLs');
    }
    if (typeof File !== 'function') missing.push('File API');
    if (typeof fetch !== 'function') missing.push('fetch');
    return { ok: missing.length === 0, missing: missing };
  }

  function loadPrefs() {
    var prefs = null;
    try {
      prefs = JSON.parse(window.localStorage.getItem(PREFS_KEY) || 'null');
    } catch (error) {
      prefs = null;
    }
    if (!prefs || typeof prefs !== 'object') return;
    if (prefs.family === 'en' || prefs.family === 'multi') state.family = prefs.family;
    QUALITIES.forEach(function (quality) {
      if (quality.key === prefs.quality) state.quality = quality.key;
    });
    if (state.family === 'en') {
      state.language = 'en';
    } else if (prefs.language === 'auto') {
      state.language = 'auto';
    } else if (
      LANGUAGES.some(function (entry) {
        return entry[0] === prefs.language;
      })
    ) {
      state.language = prefs.language;
    } else {
      state.language = 'auto';
    }
    syncModelKey();
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          family: state.family,
          quality: state.quality,
          language: state.language
        })
      );
    } catch (error) {
      /* Private browsing can deny storage access. The page still works. */
    }
  }

  function fillLanguageSelect() {
    var select = dom.language;
    select.textContent = '';
    var auto = document.createElement('option');
    auto.value = 'auto';
    auto.textContent = 'Detect automatically (if unsure)';
    select.appendChild(auto);
    LANGUAGES.forEach(function (entry) {
      var option = document.createElement('option');
      option.value = entry[0];
      option.textContent = entry[1];
      select.appendChild(option);
    });
    select.value = state.language;
  }

  function updateQualitySizes() {
    QUALITIES.forEach(function (quality) {
      var model = modelForSelection(state.family, quality.key);
      var node = dom.qualitySizes[quality.key];
      if (node) node.textContent = U.formatBytes(model.bytes);
    });
  }

  function renderModel() {
    var model = selectedModel();
    var quality = qualityFor(model.quality);
    var cached = modelIsCached(model);
    var loaded = state.loadedModelKey === model.key;
    var size = U.formatBytes(model.bytes);

    state.modelKey = model.key;
    updateQualitySizes();

    if (dom.familyBadge) {
      dom.familyBadge.textContent = model.family === 'en' ? 'English' : 'Multilingual';
    }
    if (dom.modelMeta) {
      dom.modelMeta.textContent =
        (model.family === 'en' ? 'English only' : '99 languages') +
        ' · ' +
        quality.label +
        ' · ' +
        size;
    }

    dom.familyInputs.forEach(function (input) {
      input.checked = input.value === state.family;
    });
    dom.qualityInputs.forEach(function (input) {
      input.checked = input.value === state.quality;
    });

    updateLanguageControls();

    var needsConsent = !cached && !loaded;
    if (dom.consentRow) dom.consentRow.hidden = !needsConsent;
    if (dom.consent) {
      dom.consent.checked = state.consentGiven;
      dom.consent.disabled = state.modelLoading || state.running;
    }

    var storageBlocked = state.storage === 'unavailable';
    if (loaded) {
      var kept = !storageBlocked && !state.notStored;
      dom.cacheStatus.textContent = kept
        ? 'Ready in this tab'
        : 'Ready in this tab · not stored';
      dom.cacheStatus.dataset.tone = kept ? 'ok' : 'muted';
      dom.loadModel.textContent = 'Model ready';
    } else if (state.modelLoading) {
      dom.cacheStatus.textContent = 'Preparing on this device…';
      dom.cacheStatus.dataset.tone = 'info';
      dom.loadModel.textContent = 'Preparing model…';
    } else if (!state.cacheKnown) {
      dom.cacheStatus.textContent = 'Checking browser storage…';
      dom.cacheStatus.dataset.tone = 'info';
      dom.loadModel.textContent = 'Checking browser storage…';
    } else if (cached) {
      dom.cacheStatus.textContent = 'Prepared in this browser';
      dom.cacheStatus.dataset.tone = 'ok';
      dom.loadModel.textContent = 'Load prepared model';
    } else {
      dom.cacheStatus.textContent = 'Not prepared yet · ' + size + ' download';
      dom.cacheStatus.dataset.tone = 'muted';
      dom.loadModel.textContent = 'Download & prepare model (' + size + ')';
    }

    if (loaded || state.modelLoading || !state.cacheKnown || !state.supported) {
      dom.loadModel.disabled = true;
    } else if (cached) {
      dom.loadModel.disabled = state.running;
    } else {
      dom.loadModel.disabled = state.running || !state.consentGiven;
    }

    if (dom.consentDetail) {
      dom.consentDetail.textContent = cached
        ? 'This model is already stored by this browser. Loading it does not download the model again or upload your recording.'
        : 'The model is about ' +
          size +
          '. It is downloaded from Hugging Face only after you confirm. ' +
          (storageBlocked
            ? 'This browser cannot keep it between visits, so it will need to download again next time.'
            : 'It is then cached by this browser.') +
          ' Your recording is never uploaded.';
    }

    updateControls();
  }

  function updateLanguageControls() {
    if (!dom.languageStep || !dom.language) return;
    var model = selectedModel();
    var english = model.family === 'en';

    dom.languageStep.hidden = english;
    if (english) state.language = 'en';
    if (dom.qualityStep) dom.qualityStep.textContent = english ? '2' : '3';

    if (english) {
      dom.languageNote.textContent =
        'English recordings use the English model. Choose “Other language or multiple languages” if the speech is not English.';
    } else if (state.language === 'auto') {
      dom.languageNote.textContent =
        'Automatic detection runs a short local check with the model, then transcribes. Choose the language yourself for the most reliable result. Closely related languages can be confused on short or noisy clips.';
    } else {
      dom.languageNote.textContent =
        'Manual language. Whisper decodes one language per pass, so mixed-language recordings can be partly mis-transcribed. Split the recording by language if needed.';
    }

    dom.language.value = state.language;
    dom.language.disabled = state.running || state.modelLoading;
  }

  function updateControls() {
    var pending = state.queue.some(function (item) {
      return item.status === 'queued' || item.status === 'error';
    });
    dom.transcribe.disabled =
      state.running || state.modelLoading || !state.loadedModelKey || !pending;
    dom.cancel.hidden = !state.running;
    dom.cancel.disabled = !state.running;
    dom.clear.disabled = state.running || !state.queue.some(function (item) {
      return item.status === 'done' || item.status === 'error' || item.status === 'canceled';
    });
    dom.familyInputs.forEach(function (input) {
      input.disabled = state.running || state.modelLoading || !state.supported;
    });
    dom.qualityInputs.forEach(function (input) {
      input.disabled = state.running || state.modelLoading || !state.supported;
    });
    if (dom.language) {
      dom.language.disabled = state.running || state.modelLoading || !state.supported;
    }
    if (dom.consent) {
      dom.consent.disabled = state.running || state.modelLoading || !state.supported;
    }
    if (dom.queueCount) {
      var count = state.queue.length;
      dom.queueCount.textContent = count ? count + (count === 1 ? ' file' : ' files') : '';
    }
    if (dom.queue) dom.queue.hidden = state.queue.length === 0;
  }

  /* ---------------------------------------------------------------------- */
  /* Model download overlay                                                 */
  /* ---------------------------------------------------------------------- */

  function setOverlayProgress(percent, indeterminate) {
    if (!dom.overlayTrack || !dom.overlayBar) return;
    dom.overlayTrack.dataset.indeterminate = indeterminate ? 'true' : 'false';
    dom.overlayTrack.setAttribute(
      'aria-valuenow',
      indeterminate ? '0' : String(Math.round(percent))
    );
    dom.overlayBar.style.width = indeterminate
      ? '35%'
      : Math.max(0, Math.min(100, percent)) + '%';
  }

  function clearProgressWatch() {
    if (state.progressWatch) {
      window.clearInterval(state.progressWatch);
      state.progressWatch = null;
    }
  }

  function noteLoadProgress() {
    state.lastProgressAt = Date.now();
  }

  function armProgressWatch(cached) {
    clearProgressWatch();
    noteLoadProgress();
    var limit = cached ? CACHED_LOAD_IDLE_LIMIT : PROGRESS_IDLE_LIMIT;
    state.progressWatch = window.setInterval(function () {
      if (!state.modelLoading || !state.overlayOpen || state.overlayError) {
        clearProgressWatch();
        return;
      }
      if (Date.now() - state.lastProgressAt < limit) return;
      clearProgressWatch();
      failStalledLoad(cached);
    }, 5000);
  }

  function failStalledLoad(cached) {
    var message = cached
      ? 'The saved model did not finish loading. Close other apps and tabs, keep this tab open, then try again. If it keeps happening, choose the Fast quality level.'
      : 'The model download stopped responding. Keep this tab open and the screen on, turn off battery saver or a VPN for this page, then try again. Files that already downloaded will not be fetched again.';
    state.modelLoading = false;
    state.modelResolve = null;
    state.modelReject = null;
    /* Terminating the worker aborts the stalled fetch. Completed files stay in
     * the browser cache, so a retry only downloads what is still missing. */
    createWorker();
    state.cacheKnown = false;
    probeCache();
    showOverlayError(message);
    setStatus('Model failed to load', message, 'error');
    showError(message);
    renderModel();
  }

  function clearStartupWatch() {
    if (state.startupWatch) {
      window.clearTimeout(state.startupWatch);
      state.startupWatch = null;
    }
  }

  function armStartupWatch() {
    clearStartupWatch();
    state.startupFailed = false;
    state.startupWatch = window.setTimeout(function () {
      state.startupWatch = null;
      if (state.cacheKnown) return;
      state.startupFailed = true;
      var message =
        'This browser could not start the local transcription worker. Update Chrome on Android or Safari on iOS, turn off any content blocker, then reload the page.';
      if (dom.support) dom.support.dataset.tone = 'error';
      if (dom.supportText) dom.supportText.textContent = message;
      if (dom.loadModel) dom.loadModel.disabled = true;
      showError(message);
      setStatus('Browser not supported', message, 'error');
    }, WORKER_START_LIMIT);
  }

  function openOverlay(model, cached) {
    if (!dom.overlay) return;
    var wasOpen = state.overlayOpen;
    state.overlayOpen = true;
    state.overlayError = false;
    if (!wasOpen) state.restoreFocus = document.activeElement;
    dom.overlay.hidden = false;
    dom.overlay.classList.remove('is-error', 'is-preparing');
    if (dom.panel) {
      dom.panel.classList.add('is-busy');
      Array.prototype.slice.call(dom.panel.children).forEach(function (child) {
        if (child !== dom.overlay) child.inert = true;
      });
    }

    dom.overlayTitle.textContent = cached ? 'Preparing your model' : 'Downloading your model';
    dom.overlayText.textContent = cached
      ? 'Your browser already has this model. It is being loaded locally; nothing is uploaded.'
      : 'The AI model is being downloaded and prepared locally. Keep this tab open. This can take a while on a slower connection.';
    dom.overlayLanguage.textContent = spokenLanguageLabel();
    dom.overlayQuality.textContent = qualityFor(model.quality).label;
    dom.overlaySize.textContent = cached ? 'Already stored locally' : U.formatBytes(model.bytes);
    dom.overlayError.hidden = true;
    dom.overlayError.textContent = '';
    dom.overlayRetry.hidden = true;
    dom.overlayClose.hidden = true;
    dom.overlayStatus.textContent = cached ? 'Loading from browser storage…' : 'Starting the download…';
    dom.overlayNote.textContent =
      'Only the model files are requested. Your audio or video never leaves this device.';
    setOverlayProgress(0, true);
    if (dom.overlayCard) {
      dom.overlayCard.focus({ preventScroll: true });
      if (typeof dom.overlayCard.scrollIntoView === 'function') {
        dom.overlayCard.scrollIntoView({ block: 'center', inline: 'nearest' });
      }
    }
  }

  function closeOverlay() {
    if (!dom.overlay || !state.overlayOpen) return;
    clearProgressWatch();
    dom.overlay.hidden = true;
    state.overlayOpen = false;
    state.overlayError = false;
    dom.overlay.classList.remove('is-error', 'is-preparing');
    if (dom.panel) {
      dom.panel.classList.remove('is-busy');
      Array.prototype.slice.call(dom.panel.children).forEach(function (child) {
        child.inert = false;
      });
    }
    var focus = state.restoreFocus;
    state.restoreFocus = null;
    if (focus && typeof focus.focus === 'function' && document.contains(focus)) {
      try {
        focus.focus();
      } catch (error) {
        /* The original control may no longer be focusable. */
      }
    }
  }

  function showOverlayError(message) {
    if (!dom.overlay) return;
    clearProgressWatch();
    state.overlayError = true;
    dom.overlay.hidden = false;
    dom.overlay.classList.add('is-error');
    dom.overlay.classList.remove('is-preparing');
    dom.overlayTitle.textContent = 'The model could not be prepared';
    dom.overlayText.textContent = 'Nothing was uploaded. Check your connection and try again.';
    dom.overlayStatus.textContent = 'Download failed';
    dom.overlayError.textContent = message;
    dom.overlayError.hidden = false;
    dom.overlayRetry.hidden = false;
    dom.overlayClose.hidden = false;
    setOverlayProgress(0, false);
    if (dom.overlayRetry) dom.overlayRetry.focus();
  }

  function updateOverlayProgress(data) {
    if (!dom.overlay || !state.overlayOpen || state.overlayError) return;
    noteLoadProgress();
    var percent = Math.max(0, Math.min(100, Number(data.percent) || 0));
    var loaded = Number(data.loaded) || 0;
    var total = Number(data.total) || 0;

    if (total > 0) {
      setOverlayProgress(percent, false);
      dom.overlayStatus.textContent =
        percent >= 100
          ? 'Model files downloaded. Preparing the model…'
          : 'Downloading — ' + Math.round(percent) + '%';
      var fileProgress =
        Number(data.filesDone) > 0 && Number(data.fileCount) > 0
          ? ' · ' + data.filesDone + ' of ' + data.fileCount + ' files'
          : '';
      dom.overlayNote.textContent =
        U.formatBytes(loaded) +
        ' of ' +
        U.formatBytes(total) +
        ' downloaded' +
        fileProgress +
        '. Keep this tab open.';
      dom.overlay.classList.toggle('is-preparing', percent >= 100);
    } else {
      setOverlayProgress(percent, true);
      dom.overlayStatus.textContent =
        percent > 0 ? 'Downloading the model…' : 'Starting the download…';
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Status and progress                                                    */
  /* ---------------------------------------------------------------------- */

  function setStatus(title, text, tone) {
    if (!dom.statusTitle) return;
    dom.statusTitle.textContent = title;
    dom.statusText.textContent = text || '';
    dom.statusDot.dataset.tone = tone || 'ready';
  }

  function showProgress(options) {
    dom.progress.hidden = false;
    dom.progressNote.hidden = false;
    dom.progressLabel.textContent = options.label;
    dom.progressTrack.dataset.indeterminate = options.indeterminate ? 'true' : 'false';
    dom.progressTrack.setAttribute('aria-valuenow', options.indeterminate ? '0' : String(Math.round(options.percent || 0)));
    dom.progressBar.style.width = options.indeterminate ? '35%' : Math.max(0, Math.min(100, options.percent || 0)) + '%';
    dom.progressNote.textContent = options.note || '';
  }

  function hideProgress() {
    dom.progress.hidden = true;
    dom.progressNote.hidden = true;
  }

  function stopTimer() {
    if (state.timer) {
      clearInterval(state.timer);
      state.timer = null;
    }
  }

  function startTimer(label) {
    stopTimer();
    state.startedAt = Date.now();
    function tick() {
      var elapsed = (Date.now() - state.startedAt) / 1000;
      showProgress({
        label: label,
        percent: 0,
        indeterminate: true,
        note:
          'Elapsed ' +
          U.formatDuration(elapsed) +
          '. Keep this tab open. The model is running on this device; no audio is being uploaded.'
      });
    }
    tick();
    state.timer = setInterval(tick, 500);
  }

  /* ---------------------------------------------------------------------- */
  /* Queue                                                                  */
  /* ---------------------------------------------------------------------- */

  function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
    clearError();
    var added = 0;
    files.forEach(function (file) {
      if (state.queue.length >= MAX_FILES) {
        showError('You can queue up to ' + MAX_FILES + ' files at a time.');
        return;
      }
      var lower = file.name.toLowerCase();
      var looksSupported =
        /\.(mp3|wav|wave|m4a|m4b|aac|ogg|oga|opus|flac|webm|mp4|m4v|mov|mkv|avi|aiff|aif|wma|amr|3gp|ts|mts|m2ts)$/i.test(lower) ||
        /^(audio|video)\//i.test(file.type || '');
      if (!looksSupported) {
        showError(
          '“' +
            file.name +
            '” does not look like an audio or video file. Try MP3, WAV, M4A, OGG, FLAC, MP4, WebM, MOV or MKV.'
        );
        return;
      }
      if (file.size > MAX_BYTES) {
        showError(
          '“' +
            file.name +
            '” is ' +
            U.formatBytes(file.size) +
            '. The limit is ' +
            U.formatBytes(MAX_BYTES) +
            ' per file.'
        );
        return;
      }
      var duplicate = state.queue.some(function (item) {
        return (
          item.file.name === file.name &&
          item.file.size === file.size &&
          item.file.lastModified === file.lastModified
        );
      });
      if (duplicate) return;

      var item = {
        id: 'file-' + state.nextId,
        file: file,
        status: 'queued',
        progress: 0,
        duration: 0,
        sourceRate: 0,
        sourceChannels: 0,
        detection: null,
        result: null,
        segments: [],
        text: '',
        language: null,
        hasTimestamps: false,
        error: ''
      };
      state.nextId += 1;
      state.queue.push(item);
      added += 1;
      if (!state.selectedId) state.selectedId = item.id;
    });

    if (added) {
      track('transcription_files_added', { count: added });
      renderAll();
    }
  }

  function statusLabel(item) {
    if (item.status === 'queued') return 'Queued';
    if (item.status === 'working') return 'Working';
    if (item.status === 'done') return 'Done';
    if (item.status === 'canceled') return 'Canceled';
    return 'Error';
  }

  function renderQueue() {
    if (!dom.queueList) return;
    dom.queueList.textContent = '';
    state.queue.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'avt-queue-item';
      li.dataset.id = item.id;
      if (item.id === state.selectedId) li.classList.add('is-selected');
      if (item.status === 'working') li.classList.add('is-working');

      var main = document.createElement('button');
      main.type = 'button';
      main.className = 'avt-queue-main';
      main.setAttribute('aria-pressed', item.id === state.selectedId ? 'true' : 'false');
      main.addEventListener('click', function () {
        state.selectedId = item.id;
        renderAll();
      });

      var name = document.createElement('span');
      name.className = 'avt-queue-name';
      name.textContent = item.file.name;
      name.title = item.file.name;

      var meta = document.createElement('span');
      meta.className = 'avt-queue-meta';
      var bits = [U.formatBytes(item.file.size)];
      if (item.duration) bits.push(U.formatDuration(item.duration));
      if (item.status === 'done' && item.language) bits.push(languageName(item.language));
      meta.textContent = bits.join(' · ');

      var chip = document.createElement('span');
      chip.className = 'avt-chip';
      chip.dataset.status = item.status;
      chip.textContent = statusLabel(item);

      main.appendChild(name);
      main.appendChild(meta);
      main.appendChild(chip);

      if (item.status === 'working') {
        var bar = document.createElement('span');
        bar.className = 'avt-mini-track';
        var fill = document.createElement('span');
        fill.className = 'avt-mini-fill';
        fill.style.width = Math.max(2, Math.min(100, item.progress * 100)) + '%';
        bar.appendChild(fill);
        main.appendChild(bar);
      }

      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'avt-queue-remove';
      remove.setAttribute('data-queue-remove', '');
      remove.setAttribute('aria-label', 'Remove ' + item.file.name);
      remove.textContent = '✕';
      remove.disabled = item.status === 'working';
      remove.addEventListener('click', function (event) {
        event.stopPropagation();
        state.queue = state.queue.filter(function (entry) {
          return entry.id !== item.id;
        });
        if (state.selectedId === item.id) {
          state.selectedId = state.queue.length ? state.queue[0].id : null;
        }
        renderAll();
      });

      li.appendChild(main);
      li.appendChild(remove);
      dom.queueList.appendChild(li);
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Result                                                                 */
  /* ---------------------------------------------------------------------- */

  function selectedItem() {
    for (var i = 0; i < state.queue.length; i += 1) {
      if (state.queue[i].id === state.selectedId) return state.queue[i];
    }
    return null;
  }

  function formatConfidence(value) {
    return Math.round(Math.max(0, Math.min(1, Number(value) || 0)) * 100) + '%';
  }

  function resultMeta(item) {
    var bits = [U.formatBytes(item.file.size)];
    if (item.duration) bits.push(U.formatDuration(item.duration));
    if (item.language) {
      var label = languageName(item.language);
      if (item.detection && item.detection.language === item.language) {
        label += ' · detected ' + formatConfidence(item.detection.confidence);
      } else {
        label += ' · selected';
      }
      bits.push(label);
    }
    if (item.result && item.result.timestampMode === 'word') bits.push('word timestamps');
    else if (item.result && item.result.timestampMode === 'segment') bits.push('segment timestamps');
    else bits.push('no timestamps');
    return bits.join(' · ');
  }

  function renderResult() {
    var item = selectedItem();
    if (!item || !item.result || item.status !== 'done') {
      dom.result.hidden = true;
      dom.outputEmpty.hidden = false;
      if (item && item.status === 'working') {
        dom.outputEmpty.querySelector('h3').textContent = 'Transcribing this file';
        dom.outputEmpty.querySelector('p').textContent =
          'The transcript will appear here when the local model has finished.';
      } else if (item && item.status === 'error') {
        dom.outputEmpty.querySelector('h3').textContent = 'This file could not be transcribed';
        dom.outputEmpty.querySelector('p').textContent = item.error || 'Try another file or model.';
      } else if (item && item.status === 'queued') {
        dom.outputEmpty.querySelector('h3').textContent = 'Ready in the queue';
        dom.outputEmpty.querySelector('p').textContent =
          'Press Transcribe queue to process the files on this device.';
      } else {
        dom.outputEmpty.querySelector('h3').textContent = 'Your transcript will appear here';
        dom.outputEmpty.querySelector('p').textContent =
          'Add a file, choose a language and quality, prepare the model, then transcribe. Editing the transcript is always local.';
      }
      return;
    }

    dom.result.hidden = false;
    dom.outputEmpty.hidden = true;
    dom.resultName.textContent = item.file.name;
    dom.resultMeta.textContent = resultMeta(item);
    dom.resultLanguage.textContent = languageName(item.language);

    var warning = '';
    if (item.detection && item.detection.uncertain) {
      warning =
        'Language detection was uncertain' +
        (item.detection.alternatives && item.detection.alternatives[1]
          ? ' (next: ' + languageName(item.detection.alternatives[1].language) + ')'
          : '') +
        '. Set the language manually and transcribe again if the text looks wrong.';
    }
    if (item.result.timestampMode === 'none') {
      warning = 'The model did not return timestamps for this file. TXT export is available; SRT and VTT are disabled.';
    }
    dom.resultWarning.textContent = warning;
    dom.resultWarning.hidden = !warning;

    dom.exportButtons.forEach(function (button) {
      var format = button.dataset.export;
      if (format === 'txt') {
        button.disabled = false;
      } else {
        button.disabled = !item.hasTimestamps;
        button.title = item.hasTimestamps ? '' : 'This result has no timestamps.';
      }
    });

    dom.segments.textContent = '';
    if (!item.segments.length) {
      dom.resultEmpty.hidden = false;
      return;
    }
    dom.resultEmpty.hidden = true;

    item.segments.forEach(function (segment, index) {
      var card = document.createElement('article');
      card.className = 'avt-seg';

      var head = document.createElement('div');
      head.className = 'avt-seg-head';

      var time = document.createElement('span');
      time.className = 'avt-seg-time';
      time.textContent =
        U.formatDuration(segment.start) + ' – ' + U.formatDuration(segment.end);
      head.appendChild(time);

      if (segment.words && segment.words.length > 1) {
        var details = document.createElement('details');
        details.className = 'avt-word-details';
        var summary = document.createElement('summary');
        summary.textContent = segment.words.length + ' word timings';
        details.appendChild(summary);
        var words = document.createElement('p');
        words.className = 'avt-words';
        segment.words.forEach(function (word) {
          var span = document.createElement('span');
          span.className = 'avt-word';
          span.textContent = word.text.trim();
          var stamp = document.createElement('em');
          stamp.textContent = word.start.toFixed(2) + 's';
          span.appendChild(stamp);
          words.appendChild(span);
        });
        details.appendChild(words);
        head.appendChild(details);
      }

      var textarea = document.createElement('textarea');
      textarea.className = 'avt-seg-text';
      textarea.rows = Math.max(2, Math.min(8, Math.ceil(segment.text.length / 70) + 1));
      textarea.value = segment.text;
      textarea.setAttribute('aria-label', 'Transcript segment ' + (index + 1));
      textarea.addEventListener('input', function () {
        item.segments[index].text = textarea.value;
        item.text = U.segmentsToText(item.segments);
      });

      card.appendChild(head);
      card.appendChild(textarea);
      dom.segments.appendChild(card);
    });
  }

  function renderAll() {
    renderQueue();
    renderResult();
    renderModel();
    updateControls();
  }

  /* ---------------------------------------------------------------------- */
  /* Worker messaging                                                       */
  /* ---------------------------------------------------------------------- */

  function createWorker() {
    if (state.worker) {
      try {
        state.worker.terminate();
      } catch (error) {
        /* Already gone. */
      }
    }
    state.worker = new Worker('/js/transcription-worker.js', { type: 'module' });
    state.worker.onmessage = handleWorkerMessage;
    state.worker.onerror = function (event) {
      clearStartupWatch();
      clearProgressWatch();
      var message = event && event.message ? event.message : 'The transcription worker stopped unexpectedly.';
      showError(message);
      setStatus('Worker stopped', message, 'error');
      if (state.activeReject) {
        state.activeReject(new Error(message));
        state.activeReject = null;
      }
      if (state.modelReject) {
        state.modelReject(new Error(message));
        state.modelReject = null;
      }
      state.running = false;
      state.modelLoading = false;
      stopTimer();
      hideProgress();
      if (state.overlayOpen) showOverlayError(message);
      renderAll();
    };
  }

  function probeCache() {
    if (!state.worker) return;
    state.worker.postMessage({
      type: 'probe-cache',
      models: MODELS.map(function (model) {
        return { key: model.key, id: model.id, files: FILES };
      })
    });
  }

  function handleWorkerMessage(event) {
    var data = event.data || {};

    if (data.type === 'cache-status') {
      state.cache = data.result || {};
      state.storage = data.storage === 'unavailable' ? 'unavailable' : 'available';
      state.cacheKnown = true;
      clearStartupWatch();
      if (state.startupFailed) {
        /* The worker eventually answered after the watchdog warned about it.
         * Put the normal support copy back instead of leaving a false error. */
        state.startupFailed = false;
        if (dom.support) dom.support.dataset.tone = 'info';
        if (dom.supportText) dom.supportText.textContent = SUPPORT_READY_TEXT;
        clearError();
      }
      var loadedEntry = state.loadedModelKey ? state.cache[state.loadedModelKey] : null;
      if (loadedEntry && !loadedEntry.cached && state.storage === 'available' && !state.notStored) {
        state.notStored = true;
        setStatus(
          'Model ready',
          'The model is ready in this tab, but this browser did not keep it in storage. It may need to download again on your next visit.',
          'warn'
        );
      }
      renderModel();
      return;
    }

    if (data.type === 'model-progress') {
      if (data.modelKey !== state.modelKey) return;
      updateOverlayProgress(data);
      setStatus(
        'Preparing model',
        'The model files are coming from Hugging Face, not from your audio.',
        'working'
      );
      return;
    }

    if (data.type === 'model-ready') {
      clearProgressWatch();
      state.loadedModelKey = data.modelKey;
      state.modelLoading = false;
      state.notStored = false;
      state.cache[data.modelKey] = {
        cached: true,
        present: FILES.length,
        total: FILES.length
      };
      state.cacheKnown = true;
      closeOverlay();
      hideProgress();
      stopTimer();
      /* Confirm whether the browser really kept the model. Some mobile
       * browsers accept the download but drop the cache write when storage is
       * full. The model is already usable either way. */
      probeCache();
      setStatus(
        'Model ready',
        selectionLabel() +
          ' is ready in this tab. Add a file if needed, then press Transcribe queue.',
        'ok'
      );
      if (state.modelResolve) {
        state.modelResolve(data);
        state.modelResolve = null;
        state.modelReject = null;
      }
      renderAll();
      if (!dom.transcribe.disabled) dom.transcribe.focus();
      return;
    }

    if (data.type === 'stage') {
      if (data.jobId !== state.activeJobId) return;
      state.stage = data.stage;
      if (data.stage === 'decode') {
        setStatus('Decoding audio', 'Reading the audio track from the file on this device.', 'working');
        showProgress({
          label: 'Decoding audio…',
          percent: 0,
          indeterminate: true,
          note: 'Video is not re-encoded; only its audio track is decoded.'
        });
      } else if (data.stage === 'detect') {
        setStatus('Detecting language', 'Running a short local language check with the selected model.', 'working');
        showProgress({
          label: 'Detecting the spoken language…',
          percent: 0,
          indeterminate: true,
          note: 'This is a local check, not an upload. It uses the model that is already loaded.'
        });
      } else if (data.stage === 'transcribe') {
        setStatus(
          'Transcribing on this device',
          'Whisper is working through the audio. The transcript appears when the pass finishes.',
          'working'
        );
        startTimer('Transcribing with Whisper…');
      }
      return;
    }

    if (data.type === 'decode-progress') {
      if (data.jobId !== state.activeJobId || !state.activeItem) return;
      var item = state.activeItem;
      item.progress = data.progress || 0;
      item.duration = data.duration || item.duration;
      item.sourceRate = data.sourceRate || item.sourceRate;
      item.sourceChannels = data.sourceChannels || item.sourceChannels;
      showProgress({
        label: 'Decoding audio — ' + Math.round((data.progress || 0) * 100) + '%',
        percent: (data.progress || 0) * 100,
        indeterminate: false,
        note:
          'Source ' +
          (data.sourceChannels || '?') +
          ' channel' +
          (data.sourceChannels === 1 ? '' : 's') +
          ' at ' +
          (data.sourceRate || '?') +
          ' Hz. The model receives 16 kHz mono.'
      });
      var working = dom.queueList.querySelector('.avt-queue-item.is-working .avt-mini-fill');
      if (working) working.style.width = Math.max(2, (data.progress || 0) * 100) + '%';
      return;
    }

    if (data.type === 'language') {
      if (data.jobId !== state.activeJobId || !state.activeItem) return;
      state.activeItem.detection = data;
      state.activeItem.language = data.language;
      var confidence = Math.round((data.confidence || 0) * 100);
      setStatus(
        'Language detected: ' + languageName(data.language),
        confidence +
          '% confidence' +
          (data.uncertain
            ? '. This is uncertain; you can set the language manually and run again.'
            : '.') +
          ' Transcribing now.',
        data.uncertain ? 'warn' : 'working'
      );
      return;
    }

    if (data.type === 'result') {
      var active = state.activeItem;
      if (!active || data.jobId !== state.activeJobId) return;
      stopTimer();
      hideProgress();
      var segments = U.buildSegments(data.chunks || []);
      var hasTimestamps = Boolean(data.timestampMode && data.timestampMode !== 'none' && segments.length);
      if (!segments.length && data.text) {
        segments = [
          { start: 0, end: data.duration || 0, text: data.text, words: [] }
        ];
      }
      active.result = data;
      active.segments = segments;
      active.text = segments.length ? U.segmentsToText(segments) : data.text;
      active.hasTimestamps = hasTimestamps;
      active.language = data.language || active.language;
      active.detection = data.detection || active.detection;
      active.duration = data.duration || active.duration;
      active.sourceRate = data.sourceRate || active.sourceRate;
      active.sourceChannels = data.sourceChannels || active.sourceChannels;
      active.status = 'done';
      active.progress = 1;
      state.selectedId = active.id;
      setStatus(
        'Transcript ready',
        segments.length
          ? segments.length + ' editable segment' + (segments.length === 1 ? '' : 's') + ' created locally.'
          : 'No speech was detected in this file.',
        'ok'
      );
      if (state.activeResolve) {
        state.activeResolve(active);
        state.activeResolve = null;
        state.activeReject = null;
      }
      state.activeItem = null;
      state.activeJobId = null;
      track('transcription_complete', {
        language: active.language || '',
        model: state.modelKey,
        segments: segments.length
      });
      renderAll();
      return;
    }

    if (data.type === 'error') {
      clearProgressWatch();
      stopTimer();
      hideProgress();
      if (data.scope === 'load-model' || (!data.jobId && state.modelReject)) {
        var modelError = data.message || 'The model could not be loaded.';
        state.modelLoading = false;
        showError(modelError);
        showOverlayError(modelError);
        setStatus('Model failed to load', modelError, 'error');
        if (state.modelReject) {
          state.modelReject(new Error(modelError));
          state.modelReject = null;
          state.modelResolve = null;
        }
        renderAll();
        return;
      }
      if (data.jobId !== state.activeJobId || !state.activeItem) {
        showError(data.message || 'Transcription failed.');
        return;
      }
      var failed = state.activeItem;
      failed.status = state.cancelRequested ? 'canceled' : 'error';
      failed.error = data.message || 'Transcription failed.';
      showError(failed.error);
      setStatus('Transcription failed', failed.error, 'error');
      if (state.activeReject) {
        state.activeReject(new Error(failed.error));
        state.activeReject = null;
        state.activeResolve = null;
      }
      state.activeItem = null;
      state.activeJobId = null;
      renderAll();
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Model loading and transcription                                        */
  /* ---------------------------------------------------------------------- */

  function loadModel() {
    if (!state.supported || state.modelLoading || state.running) return;
    if (!state.cacheKnown) {
      showError('Still checking this browser’s storage. Try again in a moment.');
      return;
    }

    var model = selectedModel();
    var cached = modelIsCached(model);
    if (!cached && !state.consentGiven) {
      showError(
        'Please confirm that the model may be downloaded and prepared on this device before continuing.'
      );
      if (dom.consent) dom.consent.focus();
      return;
    }

    clearError();
    state.modelLoading = true;
    state.loadedModelKey = null;
    state.notStored = false;
    state.loadWasCached = cached;
    state.modelKey = model.key;
    openOverlay(model, cached);
    armProgressWatch(cached);
    renderModel();
    setStatus(
      cached ? 'Preparing model' : 'Downloading model',
      cached
        ? 'Loading the prepared model from this browser’s storage.'
        : 'Downloading the model from Hugging Face and preparing it locally. Your audio is not uploaded.',
      'working'
    );
    track('transcription_model_load', {
      model: model.key,
      family: state.family,
      quality: state.quality,
      cached: cached
    });

    new Promise(function (resolve, reject) {
      state.modelResolve = resolve;
      state.modelReject = reject;
      state.worker.postMessage({
        type: 'load-model',
        modelKey: model.key,
        modelId: model.id,
        totalBytes: model.bytes,
        fileCount: FILES.length
      });
    }).catch(function (error) {
      var message = error && error.message ? error.message : 'The model could not be loaded.';
      state.modelLoading = false;
      showError(message);
      showOverlayError(message);
      renderAll();
    });
  }

  function transcribeItem(item) {
    return new Promise(function (resolve, reject) {
      var jobId = 'job-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      state.activeJobId = jobId;
      state.activeItem = item;
      state.activeResolve = resolve;
      state.activeReject = reject;
      state.stage = 'decode';
      item.status = 'working';
      item.error = '';
      item.progress = 0;
      state.selectedId = item.id;
      renderAll();
      setStatus('Starting', 'Preparing “' + item.file.name + '” on this device.', 'working');
      state.worker.postMessage({
        type: 'transcribe',
        jobId: jobId,
        file: item.file,
        modelKey: state.modelKey,
        language: state.language === 'auto' ? null : state.language,
        maxBytes: MAX_BYTES,
        maxSeconds: MAX_SECONDS
      });
    });
  }

  function startQueue() {
    if (!state.supported || state.running) return;
    if (!state.loadedModelKey) {
      showError('Load the selected model before transcribing.');
      return;
    }
    var pending = state.queue.filter(function (item) {
      return item.status === 'queued' || item.status === 'error';
    });
    if (!pending.length) {
      showError('Add a file to the queue first.');
      return;
    }

    clearError();
    stopTimer();
    state.running = true;
    state.cancelRequested = false;
    updateControls();
    track('transcription_start', {
      files: pending.length,
      model: state.modelKey,
      family: state.family,
      quality: state.quality,
      language: state.language
    });

    (async function () {
      var canceled = false;
      for (var i = 0; i < pending.length; i += 1) {
        if (state.cancelRequested) break;
        var item = pending[i];
        try {
          await transcribeItem(item);
        } catch (error) {
          if (state.cancelRequested) {
            canceled = true;
            item.status = 'canceled';
            item.progress = 0;
            item.error = 'Canceled before it finished. The model stays in the browser cache.';
          } else {
            item.status = 'error';
            item.error = error && error.message ? error.message : 'Transcription failed.';
            showError(item.error);
            setStatus('Transcription failed', item.error, 'error');
          }
          renderAll();
        }
      }
      state.running = false;
      state.cancelRequested = false;
      stopTimer();
      hideProgress();
      updateControls();
      if (canceled) {
        setStatus(
          'Canceled',
          'The worker was stopped. The model stays in the browser cache, so loading it again is faster.',
          'warn'
        );
      } else if (!state.queue.some(function (entry) { return entry.status === 'working'; })) {
        var done = state.queue.filter(function (entry) { return entry.status === 'done'; }).length;
        if (done) {
          setStatus(
            'Queue finished',
            done + ' of ' + state.queue.length + ' file' + (state.queue.length === 1 ? '' : 's') + ' transcribed locally.',
            'ok'
          );
        }
      }
      renderAll();
    })();
  }

  function cancelQueue() {
    if (!state.running) return;
    state.cancelRequested = true;
    stopTimer();
    hideProgress();
    if (state.activeItem) {
      state.activeItem.status = 'canceled';
      state.activeItem.progress = 0;
      state.activeItem.error = 'Canceled before it finished. The model stays in the browser cache.';
    }
    if (state.activeReject) {
      state.activeReject(new Error('Transcription canceled.'));
      state.activeReject = null;
      state.activeResolve = null;
    }
    state.activeItem = null;
    state.activeJobId = null;
    state.running = false;
    state.modelLoading = false;
    state.loadedModelKey = null;
    closeOverlay();
    createWorker();
    probeCache();
    setStatus(
      'Canceled',
      'The worker was stopped. The model stays in the browser cache, so loading it again is faster.',
      'warn'
    );
    renderAll();
  }

  /* ---------------------------------------------------------------------- */
  /* Exports                                                                */
  /* ---------------------------------------------------------------------- */

  function baseName(name) {
    return String(name || 'transcript').replace(/\.[^.]+$/, '') || 'transcript';
  }

  function downloadText(item, format) {
    if (!item || !item.result) return;
    var segments = item.segments || [];
    var content;
    var extension = format;
    var mime = 'text/plain';

    if (format === 'txt') {
      content = segments.length ? U.segmentsToText(segments) : item.text;
    } else if (format === 'srt') {
      content = U.segmentsToSrt(segments);
      mime = 'application/x-subrip';
    } else if (format === 'vtt') {
      content = U.segmentsToVtt(segments);
      mime = 'text/vtt';
    } else {
      return;
    }

    if (!content) {
      showError(
        format === 'txt'
          ? 'There is no transcript text to download.'
          : 'This result has no timestamps, so ' + format.toUpperCase() + ' cannot be created. Use TXT instead.'
      );
      return;
    }
    if (format === 'txt' && !/\n$/.test(content)) {
      content += '\n';
    }

    var blob = new Blob([content], { type: mime + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = baseName(item.file.name) + '.' + extension;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
    track('transcription_export', { format: format, segments: segments.length });
    setStatus('Export ready', 'Downloaded ' + anchor.download + ' from the local transcript.', 'ok');
  }

  function copyTranscript() {
    var item = selectedItem();
    if (!item || !item.text) return;
    function done() {
      setStatus('Copied', 'The transcript is on your clipboard.', 'ok');
    }
    function fallback() {
      var textarea = document.createElement('textarea');
      textarea.value = item.text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        done();
      } catch (error) {
        showError('The browser did not allow clipboard access. Select the text and copy it manually.');
      }
      textarea.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(item.text).then(done).catch(fallback);
    } else {
      fallback();
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Wiring                                                                 */
  /* ---------------------------------------------------------------------- */

  function collectDom() {
    dom.panel = $('.avt-panel');
    dom.support = $('[data-support]');
    dom.supportText = $('[data-support-text]');
    dom.error = $('[data-error]');
    dom.dropzone = $('[data-dropzone]');
    dom.browse = $('[data-browse]');
    dom.fileInput = $('[data-file-input]');
    dom.queue = $('[data-queue]');
    dom.queueList = $('[data-queue-list]');
    dom.queueCount = $('[data-queue-count]');
    dom.familyInputs = $all('[data-family]');
    dom.qualityInputs = $all('[data-quality]');
    dom.qualitySizes = {
      fast: $('[data-quality-size="fast"]'),
      balanced: $('[data-quality-size="balanced"]'),
      accurate: $('[data-quality-size="accurate"]')
    };
    dom.qualityStep = $('[data-quality-step]');
    dom.familyBadge = $('[data-family-badge]');
    dom.modelMeta = $('[data-model-meta]');
    dom.cacheStatus = $('[data-cache-status]');
    dom.consentDetail = $('[data-consent-detail]');
    dom.consentRow = $('[data-consent-row]');
    dom.consent = $('[data-consent]');
    dom.loadModel = $('[data-load-model]');
    dom.languageStep = $('[data-language-step]');
    dom.language = $('[data-language]');
    dom.languageNote = $('[data-language-note]');
    dom.overlay = $('[data-overlay]');
    dom.overlayCard = $('[data-overlay-card]');
    dom.overlayTitle = $('[data-overlay-title]');
    dom.overlayText = $('[data-overlay-text]');
    dom.overlayLanguage = $('[data-overlay-language]');
    dom.overlayQuality = $('[data-overlay-quality]');
    dom.overlaySize = $('[data-overlay-size]');
    dom.overlayTrack = $('[data-overlay-track]');
    dom.overlayBar = $('[data-overlay-bar]');
    dom.overlayStatus = $('[data-overlay-status]');
    dom.overlayNote = $('[data-overlay-note]');
    dom.overlayError = $('[data-overlay-error]');
    dom.overlayRetry = $('[data-overlay-retry]');
    dom.overlayClose = $('[data-overlay-close]');
    dom.transcribe = $('[data-transcribe]');
    dom.cancel = $('[data-cancel]');
    dom.clear = $('[data-clear]');
    dom.statusTitle = $('[data-status-title]');
    dom.statusText = $('[data-status-text]');
    dom.statusDot = $('[data-status-dot]');
    dom.progress = $('[data-progress]');
    dom.progressTrack = $('[data-progress-track]');
    dom.progressBar = $('[data-progress-bar]');
    dom.progressLabel = $('[data-progress-label]');
    dom.progressNote = $('[data-progress-note]');
    dom.result = $('[data-result]');
    dom.resultName = $('[data-result-name]');
    dom.resultMeta = $('[data-result-meta]');
    dom.resultLanguage = $('[data-result-language]');
    dom.resultWarning = $('[data-result-warning]');
    dom.segments = $('[data-segments]');
    dom.resultEmpty = $('[data-result-empty]');
    dom.outputEmpty = $('[data-output-empty]');
    dom.exportButtons = $all('[data-export]');
    dom.copy = $('[data-copy]');
  }

  function selectionChanged(title) {
    state.loadedModelKey = null;
    state.consentGiven = false;
    state.notStored = false;
    savePrefs();
    clearError();
    renderModel();
    setStatus(
      title,
      'Prepare the model for this language and quality before transcribing.',
      'ready'
    );
  }

  function wire() {
    dom.browse.addEventListener('click', function (event) {
      event.stopPropagation();
      dom.fileInput.click();
    });
    dom.dropzone.addEventListener('click', function () {
      dom.fileInput.click();
    });
    dom.dropzone.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        dom.fileInput.click();
      }
    });
    dom.fileInput.addEventListener('change', function () {
      addFiles(dom.fileInput.files);
      dom.fileInput.value = '';
    });

    ['dragenter', 'dragover'].forEach(function (name) {
      dom.dropzone.addEventListener(name, function (event) {
        event.preventDefault();
        dom.dropzone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'dragend'].forEach(function (name) {
      dom.dropzone.addEventListener(name, function (event) {
        event.preventDefault();
        dom.dropzone.classList.remove('is-dragover');
      });
    });
    dom.dropzone.addEventListener('drop', function (event) {
      event.preventDefault();
      dom.dropzone.classList.remove('is-dragover');
      if (event.dataTransfer && event.dataTransfer.files) addFiles(event.dataTransfer.files);
    });

    dom.familyInputs.forEach(function (input) {
      input.addEventListener('change', function () {
        if (!input.checked || state.running || state.modelLoading) return;
        state.family = input.value;
        state.language = state.family === 'en' ? 'en' : 'auto';
        selectionChanged('Language option updated');
      });
    });

    dom.qualityInputs.forEach(function (input) {
      input.addEventListener('change', function () {
        if (!input.checked || state.running || state.modelLoading) return;
        state.quality = input.value;
        selectionChanged('Quality option updated');
      });
    });

    dom.language.addEventListener('change', function () {
      if (state.running || state.modelLoading) return;
      state.language = dom.language.value;
      savePrefs();
      clearError();
      renderModel();
      setStatus(
        'Language updated',
        state.language === 'auto'
          ? 'The prepared model will detect the language with a short local check.'
          : 'The prepared model will transcribe in ' + languageName(state.language) + '.',
        'ready'
      );
    });

    dom.consent.addEventListener('change', function () {
      state.consentGiven = dom.consent.checked;
      clearError();
      renderModel();
    });

    dom.overlayRetry.addEventListener('click', function () {
      if (!state.overlayError) return;
      loadModel();
    });

    dom.overlayClose.addEventListener('click', function () {
      closeOverlay();
      renderAll();
    });

    document.addEventListener('keydown', function (event) {
      if (!state.overlayOpen) return;
      if (event.key === 'Escape' && state.overlayError) {
        event.preventDefault();
        closeOverlay();
        renderAll();
        return;
      }
      if (event.key !== 'Tab') return;
      var focusable = $all(
        'button:not([hidden]):not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        dom.overlayCard
      ).filter(function (element) {
        return element.offsetParent !== null;
      });
      if (!focusable.length) {
        event.preventDefault();
        dom.overlayCard.focus();
        return;
      }
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    dom.loadModel.addEventListener('click', loadModel);
    dom.transcribe.addEventListener('click', startQueue);
    dom.cancel.addEventListener('click', cancelQueue);
    dom.clear.addEventListener('click', function () {
      state.queue = state.queue.filter(function (item) {
        return item.status === 'queued' || item.status === 'working';
      });
      if (!state.queue.some(function (item) { return item.id === state.selectedId; })) {
        state.selectedId = state.queue.length ? state.queue[0].id : null;
      }
      renderAll();
    });

    dom.exportButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        downloadText(selectedItem(), button.dataset.export);
      });
    });
    dom.copy.addEventListener('click', copyTranscript);

    window.addEventListener('beforeunload', function (event) {
      if (!state.running) return;
      event.preventDefault();
      event.returnValue = '';
    });

    /* Phones frequently pause tabs when the screen locks or the visitor
     * switches apps. Tell them what happened instead of leaving a frozen bar. */
    document.addEventListener('visibilitychange', function () {
      if (!state.modelLoading || !state.overlayOpen || state.overlayError) return;
      if (document.visibilityState === 'hidden') {
        /* Phones throttle or stop timers when the tab is hidden. Pause the
         * watchdog so a screen lock is not reported as a stalled download. */
        clearProgressWatch();
        if (dom.overlayNote) {
          dom.overlayNote.textContent =
            'Paused while this tab is in the background. Keep the tab open and the screen on so the download can continue.';
        }
        return;
      }
      /* Give the download a fresh window to resume after the tab returns. */
      armProgressWatch(state.loadWasCached);
      if (dom.overlayNote) {
        dom.overlayNote.textContent =
          'Continuing the download. Keep this tab open and the screen on.';
      }
      if (!state.loadWasCached && dom.overlayStatus) {
        dom.overlayStatus.textContent = 'Back in this tab — continuing the download…';
      }
    });
  }

  function init() {
    collectDom();
    if (!dom.dropzone) return;

    var support = checkSupport();
    state.supported = support.ok;
    if (!support.ok) {
      dom.support.dataset.tone = 'error';
      dom.supportText.textContent =
        'This browser is missing ' +
        support.missing.join(', ') +
        '. Use current Chrome on Android, Safari on iOS, or current desktop Chrome, Edge or Firefox. The page will not start a broken local model.';
      dom.dropzone.classList.add('is-disabled');
      dom.dropzone.tabIndex = -1;
      dom.browse.disabled = true;
      dom.fileInput.disabled = true;
      dom.loadModel.disabled = true;
      dom.transcribe.disabled = true;
    } else {
      dom.support.dataset.tone = 'info';
      dom.supportText.textContent = SUPPORT_READY_TEXT;
    }

    loadPrefs();
    syncModelKey();
    fillLanguageSelect();
    createWorker();
    if (support.ok) armStartupWatch();
    probeCache();
    wire();
    renderAll();
    setStatus(
      'Ready to transcribe',
      'Add an audio or video file, choose the recording language and quality, prepare the model, then transcribe.',
      'ready'
    );

    /* Let the page start without any model or third-party inference request. */
    if (support.ok) {
      track('transcription_tool_view', {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
