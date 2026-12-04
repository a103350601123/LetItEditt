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

  var MODELS = [
    {
      key: 'tiny.en',
      id: 'Xenova/whisper-tiny.en',
      name: 'Whisper Tiny English',
      short: 'Tiny · English',
      multilingual: false,
      bytes: 42985755,
      speed: 'Fastest',
      description: 'Smallest and fastest. English only. A good first try for clear speech.'
    },
    {
      key: 'tiny',
      id: 'Xenova/whisper-tiny',
      name: 'Whisper Tiny',
      short: 'Tiny · multilingual',
      multilingual: true,
      bytes: 43622127,
      speed: 'Fastest',
      description: 'Smallest multilingual model. Supports 99 languages and automatic detection.'
    },
    {
      key: 'base.en',
      id: 'Xenova/whisper-base.en',
      name: 'Whisper Base English',
      short: 'Base · English',
      multilingual: false,
      bytes: 79041253,
      speed: 'Balanced',
      description: 'Better accuracy than Tiny for English, but a larger download.'
    },
    {
      key: 'base',
      id: 'Xenova/whisper-base',
      name: 'Whisper Base',
      short: 'Base · multilingual',
      multilingual: true,
      bytes: 79677901,
      speed: 'Balanced',
      description: 'A useful balance of accuracy and size for 99 languages.'
    },
    {
      key: 'small.en',
      id: 'Xenova/whisper-small.en',
      name: 'Whisper Small English',
      short: 'Small · English',
      multilingual: false,
      bytes: 251238776,
      speed: 'Most accurate',
      description: 'The most accurate English option here. A 240 MB download and slower on CPU.'
    },
    {
      key: 'small',
      id: 'Xenova/whisper-small',
      name: 'Whisper Small',
      short: 'Small · multilingual',
      multilingual: true,
      bytes: 251875316,
      speed: 'Most accurate',
      description: 'The most accurate multilingual option here. A 240 MB download and slower on CPU.'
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
    modelKey: 'tiny',
    language: 'auto',
    forcedEnglish: false,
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
    timer: null,
    startedAt: 0,
    stage: 'idle'
  };

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function modelFor(key) {
    for (var i = 0; i < MODELS.length; i += 1) {
      if (MODELS[i].key === key) return MODELS[i];
    }
    return MODELS[0];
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

  function checkSupport() {
    var missing = [];
    if (typeof Worker !== 'function') missing.push('Web Workers');
    if (typeof WebAssembly !== 'object' || typeof WebAssembly.instantiate !== 'function') {
      missing.push('WebAssembly');
    }
    if (typeof Blob !== 'function' || typeof URL.createObjectURL !== 'function') {
      missing.push('Blob URLs');
    }
    if (typeof File !== 'function') missing.push('File API');
    if (typeof fetch !== 'function') missing.push('fetch');
    return { ok: missing.length === 0, missing: missing };
  }

  function fillModelSelect() {
    var select = dom.model;
    select.textContent = '';
    MODELS.forEach(function (model) {
      var option = document.createElement('option');
      option.value = model.key;
      option.textContent = model.short + ' · ' + U.formatBytes(model.bytes);
      select.appendChild(option);
    });
    select.value = state.modelKey;
  }

  function fillLanguageSelect() {
    var select = dom.language;
    select.textContent = '';
    var auto = document.createElement('option');
    auto.value = 'auto';
    auto.textContent = 'Auto-detect language';
    select.appendChild(auto);
    LANGUAGES.forEach(function (entry) {
      var option = document.createElement('option');
      option.value = entry[0];
      option.textContent = entry[1];
      select.appendChild(option);
    });
    select.value = state.language;
  }

  function renderModel() {
    var model = modelFor(state.modelKey);
    var cache = state.cache[model.key] || {};
    var cached = Boolean(cache.cached);
    var loaded = state.loadedModelKey === model.key;
    var size = U.formatBytes(model.bytes);

    dom.modelMeta.textContent =
      model.name +
      ' · ' +
      (model.multilingual ? '99 languages' : 'English only') +
      ' · ' +
      size +
      ' download' +
      (model.multilingual ? ' · auto-detection included' : '');

    dom.consentDetail.textContent =
      'Downloaded from huggingface.co/' +
      model.id +
      ' (Apache-2.0) and cached by this browser. Your audio is never uploaded. ' +
      model.description;

    if (loaded) {
      dom.cacheStatus.textContent = 'Loaded in this tab';
      dom.cacheStatus.dataset.tone = 'ok';
      dom.loadModel.textContent = 'Model loaded';
      dom.loadModel.disabled = true;
    } else if (state.modelLoading) {
      dom.cacheStatus.textContent = 'Downloading and loading…';
      dom.cacheStatus.dataset.tone = 'info';
      dom.loadModel.textContent = 'Loading…';
      dom.loadModel.disabled = true;
    } else if (cached) {
      dom.cacheStatus.textContent = 'Cached in this browser';
      dom.cacheStatus.dataset.tone = 'ok';
      dom.loadModel.textContent = 'Load model from cache';
      dom.loadModel.disabled = false;
    } else {
      dom.cacheStatus.textContent = 'Not cached · ' + size + ' download';
      dom.cacheStatus.dataset.tone = 'muted';
      dom.loadModel.textContent = 'Download & load model (' + size + ')';
      dom.loadModel.disabled = false;
    }

    dom.model.disabled = state.running || state.modelLoading;
    updateLanguageControls();
    updateControls();
  }

  function updateLanguageControls() {
    var model = modelFor(state.modelKey);
    var autoOption = dom.language.querySelector('option[value="auto"]');
    if (!model.multilingual) {
      if (state.language === 'auto') {
        state.language = 'en';
        state.forcedEnglish = true;
      }
      if (autoOption) autoOption.disabled = true;
      $all('option', dom.language).forEach(function (option) {
        if (option.value !== 'en') option.disabled = true;
      });
      dom.languageNote.textContent =
        'This is an English-only model. Choose a multilingual model to transcribe other languages and use auto-detection.';
    } else {
      if (autoOption) autoOption.disabled = false;
      $all('option', dom.language).forEach(function (option) {
        option.disabled = false;
      });
      if (state.language === 'auto') {
        dom.languageNote.textContent =
          'Auto-detect runs a short local language check with the loaded model, then transcribes. It adds a little processing time and does not download another model. Hindi/Urdu and other closely related languages can be confused on short clips.';
      } else {
        dom.languageNote.textContent =
          'Manual language. Whisper decodes one language per pass, so mixed-language recordings can be partly mis-transcribed. Choose auto-detect or run the other language separately if needed.';
      }
    }
    dom.language.value = state.language;
    dom.language.disabled = state.running;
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
    dom.model.disabled = state.running || state.modelLoading;
    dom.language.disabled = state.running;
    if (dom.queueCount) {
      var count = state.queue.length;
      dom.queueCount.textContent = count ? count + (count === 1 ? ' file' : ' files') : '';
    }
    if (dom.queue) dom.queue.hidden = state.queue.length === 0;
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
          'Add a file, choose a model and language, then transcribe. Editing the transcript is always local.';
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
      renderModel();
      return;
    }

    if (data.type === 'model-progress') {
      if (data.modelKey !== state.modelKey) return;
      var percent = Number(data.percent) || 0;
      var note = 'Keep this tab open. The model is downloaded once and cached by the browser. No audio is sent.';
      if (data.loaded && data.total) {
        note =
          U.formatBytes(data.loaded) +
          ' of ' +
          U.formatBytes(data.total) +
          ' downloaded. Keep this tab open.';
      }
      showProgress({
        label: 'Downloading the model — ' + Math.round(percent) + '%',
        percent: percent,
        indeterminate: false,
        note: note
      });
      setStatus('Downloading model', 'The model files are coming from Hugging Face, not from your audio.', 'working');
      return;
    }

    if (data.type === 'model-ready') {
      state.loadedModelKey = data.modelKey;
      state.modelLoading = false;
      state.cache[data.modelKey] = {
        cached: true,
        present: FILES.length,
        total: FILES.length
      };
      hideProgress();
      stopTimer();
      setStatus(
        'Model ready',
        modelFor(data.modelKey).name +
          ' is loaded in this tab. Select a language and press Transcribe queue.',
        'ok'
      );
      if (state.modelResolve) {
        state.modelResolve(data);
        state.modelResolve = null;
        state.modelReject = null;
      }
      renderAll();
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
      stopTimer();
      hideProgress();
      if (data.scope === 'load-model' || (!data.jobId && state.modelReject)) {
        state.modelLoading = false;
        showError(data.message || 'The model could not be loaded.');
        setStatus('Model failed to load', data.message || 'Try again.', 'error');
        if (state.modelReject) {
          state.modelReject(new Error(data.message || 'The model could not be loaded.'));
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
    if (state.modelLoading || state.running) return;
    var model = modelFor(state.modelKey);
    clearError();
    state.modelLoading = true;
    state.loadedModelKey = null;
    renderModel();
    setStatus('Loading model', 'Starting the local inference engine. The model is downloaded once and cached.', 'working');
    showProgress({
      label: 'Preparing the local model…',
      percent: 0,
      indeterminate: true,
      note:
        'The first load downloads about ' +
        U.formatBytes(model.bytes) +
        '. Later loads use the browser cache. No audio is uploaded.'
    });
    track('transcription_model_load', { model: model.key });

    new Promise(function (resolve, reject) {
      state.modelResolve = resolve;
      state.modelReject = reject;
      state.worker.postMessage({
        type: 'load-model',
        modelKey: model.key,
        modelId: model.id
      });
    }).catch(function (error) {
      showError(error && error.message ? error.message : 'The model could not be loaded.');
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
    if (state.running) return;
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
    dom.support = $('[data-support]');
    dom.supportText = $('[data-support-text]');
    dom.error = $('[data-error]');
    dom.dropzone = $('[data-dropzone]');
    dom.browse = $('[data-browse]');
    dom.fileInput = $('[data-file-input]');
    dom.queue = $('[data-queue]');
    dom.queueList = $('[data-queue-list]');
    dom.queueCount = $('[data-queue-count]');
    dom.model = $('[data-model]');
    dom.modelMeta = $('[data-model-meta]');
    dom.cacheStatus = $('[data-cache-status]');
    dom.consentDetail = $('[data-consent-detail]');
    dom.loadModel = $('[data-load-model]');
    dom.language = $('[data-language]');
    dom.languageNote = $('[data-language-note]');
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

    dom.model.addEventListener('change', function () {
      if (state.running || state.modelLoading) {
        dom.model.value = state.modelKey;
        return;
      }
      state.modelKey = dom.model.value;
      var model = modelFor(state.modelKey);
      if (state.loadedModelKey && state.loadedModelKey !== state.modelKey) {
        state.loadedModelKey = null;
      }
      if (!model.multilingual) {
        if (state.language === 'auto') {
          state.forcedEnglish = true;
          state.language = 'en';
        } else if (state.language !== 'en') {
          state.language = 'en';
        }
      } else if (state.forcedEnglish) {
        /* Switching back to a multilingual model restores the auto-detect choice
         * that the English-only model temporarily overrode. */
        state.language = 'auto';
        state.forcedEnglish = false;
      }
      clearError();
      setStatus('Model selected', model.name + ' is not loaded yet. Load it before transcribing.', 'ready');
      renderModel();
    });

    dom.language.addEventListener('change', function () {
      state.language = dom.language.value;
      state.forcedEnglish = false;
      updateLanguageControls();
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
        '. Use current desktop Chrome, Edge or Firefox. The page will not start a broken local model.';
      dom.dropzone.classList.add('is-disabled');
      dom.dropzone.tabIndex = -1;
      dom.browse.disabled = true;
      dom.fileInput.disabled = true;
      dom.loadModel.disabled = true;
      dom.transcribe.disabled = true;
    } else {
      dom.support.dataset.tone = 'info';
      dom.supportText.textContent =
        'Local processing. Whisper, ONNX Runtime and Mediabunny run in this tab. The page downloads model files from Hugging Face only after you press the load button. Audio and video are never uploaded.';
    }

    fillModelSelect();
    fillLanguageSelect();
    createWorker();
    probeCache();
    wire();
    renderAll();
    setStatus(
      'Ready to transcribe',
      'Add an audio or video file, choose a model and language, load the model, then transcribe.',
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
