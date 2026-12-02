/* AI Image Upscaler - page controller.
 *
 * The controller only reads the file, prepares an ImageData copy and talks to
 * the worker. The worker owns the ONNX session and the tiling pipeline, so the
 * main thread stays responsive while the model runs.
 */

import { analyzeAlpha, validateInput } from './image-upscaler-core.js';

(function () {
  'use strict';

  var MAX_PREVIEW = 1400;
  var CANCEL_GRACE_MS = 15000;

  var els = {};
  var state = {
    file: null,
    type: '',
    width: 0,
    height: 0,
    imageData: null,
    hasAlpha: false,
    validation: null,
    sourceUrl: '',
    previewUrl: '',
    resultUrl: '',
    resultBlob: null,
    resultType: '',
    resultName: '',
    worker: null,
    running: false,
    activeId: 0,
    loadToken: 0,
    cancelTimer: 0,
    webpSupported: false
  };

  function $(selector) {
    return document.querySelector(selector);
  }

  function cacheElements() {
    els.root = $('[data-upscaler]');
    els.dropzone = $('[data-dropzone]');
    els.fileInput = $('[data-file-input]');
    els.browse = $('[data-browse]');
    els.source = $('[data-source]');
    els.sourceImage = $('[data-source-image]');
    els.sourceName = $('[data-source-name]');
    els.sourceMeta = $('[data-source-meta]');
    els.sourceNote = $('[data-source-note]');
    els.change = $('[data-change]');
    els.settings = $('[data-settings]');
    els.scaleInputs = Array.prototype.slice.call(document.querySelectorAll('[data-scale]'));
    els.scaleTwo = $('[data-scale-two]');
    els.scaleFour = $('[data-scale-four]');
    els.scaleHint = $('[data-scale-hint]');
    els.format = $('[data-format]');
    els.formatHint = $('[data-format-hint]');
    els.qualityField = $('[data-quality-field]');
    els.quality = $('[data-quality]');
    els.qualityOutput = $('[data-quality-output]');
    els.bgField = $('[data-bg-field]');
    els.bg = $('[data-bg]');
    els.bgCode = $('[data-bg-code]');
    els.largeNote = $('[data-large-note]');
    els.start = $('[data-start]');
    els.cancel = $('[data-cancel]');
    els.reset = $('[data-reset]');
    els.progress = $('[data-progress]');
    els.progressTrack = $('[data-progress-track]');
    els.progressBar = $('[data-progress-bar]');
    els.progressLabel = $('[data-progress-label]');
    els.progressNote = $('[data-progress-note]');
    els.globalError = $('[data-global-error]');
    els.notice = $('[data-notice]');
    els.result = $('[data-result]');
    els.resultTitle = $('[data-result-title]');
    els.resultBadge = $('[data-result-badge]');
    els.compareStage = $('[data-compare-stage]');
    els.before = $('[data-before]');
    els.after = $('[data-after]');
    els.compareRange = $('[data-compare-range]');
    els.statSize = $('[data-stat-size]');
    els.statFile = $('[data-stat-file]');
    els.statFormat = $('[data-stat-format]');
    els.statTime = $('[data-stat-time]');
    els.download = $('[data-download]');
    els.again = $('[data-again]');
    els.startOver = $('[data-start-over]');
  }

  /* ---------- Formatting ---------- */

  function formatBytes(bytes) {
    var value = Number(bytes) || 0;
    if (value < 1024) return value + ' B';
    if (value < 1024 * 1024) {
      return (value / 1024).toFixed(value < 10240 ? 1 : 0) + ' KB';
    }
    return (value / 1024 / 1024).toFixed(value < 10 * 1024 * 1024 ? 1 : 0) + ' MB';
  }

  function formatDuration(ms) {
    var total = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    if (total < 60) return total + ' s';
    var minutes = Math.floor(total / 60);
    var seconds = total % 60;
    if (minutes < 60) return minutes + ' min ' + seconds + ' s';
    return Math.floor(minutes / 60) + ' hr ' + (minutes % 60) + ' min';
  }

  function mimeLabel(mime) {
    if (mime === 'image/jpeg') return 'JPEG';
    if (mime === 'image/webp') return 'WebP';
    return 'PNG';
  }

  function extensionFor(mime) {
    if (mime === 'image/jpeg') return 'jpg';
    if (mime === 'image/webp') return 'webp';
    return 'png';
  }

  function outputName(name, scale, mime) {
    var base = String(name || 'image').replace(/\.[^.]+$/, '') || 'image';
    return base + '-upscaled-' + scale + 'x.' + extensionFor(mime);
  }

  function detectType(file) {
    var type = String(file.type || '').toLowerCase();
    if (['image/jpeg', 'image/png', 'image/webp', 'image/avif'].indexOf(type) !== -1) {
      return type;
    }
    var extension = String(file.name || '').split('.').pop().toLowerCase();
    var map = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      avif: 'image/avif'
    };
    return map[extension] || '';
  }

  function defaultFormat(type) {
    if (type === 'image/jpeg') return 'image/jpeg';
    if (type === 'image/webp' && state.webpSupported) return 'image/webp';
    return 'image/png';
  }

  function selectedScale() {
    for (var i = 0; i < els.scaleInputs.length; i += 1) {
      if (els.scaleInputs[i].checked) return Number(els.scaleInputs[i].value) === 4 ? 4 : 2;
    }
    return 2;
  }

  function selectedFormat() {
    var value = els.format.value;
    if (value === 'image/jpeg' || value === 'image/webp') return value;
    return 'image/png';
  }

  /* ---------- Messages ---------- */

  function showError(message) {
    hideNotice();
    els.globalError.textContent = message;
    els.globalError.hidden = false;
  }

  function clearError() {
    els.globalError.textContent = '';
    els.globalError.hidden = true;
  }

  function showNotice(message) {
    els.notice.textContent = message;
    els.notice.hidden = false;
  }

  function hideNotice() {
    els.notice.textContent = '';
    els.notice.hidden = true;
  }

  /* ---------- URLs ---------- */

  function revoke(url) {
    if (url) {
      try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
    }
  }

  function clearResult() {
    if (state.resultUrl) revoke(state.resultUrl);
    if (state.previewUrl) revoke(state.previewUrl);
    state.resultUrl = '';
    state.previewUrl = '';
    state.resultBlob = null;
    state.resultType = '';
    state.resultName = '';
    els.result.hidden = true;
    els.download.removeAttribute('href');
    els.download.removeAttribute('download');
    els.before.removeAttribute('src');
    els.after.removeAttribute('src');
    setCompare(50);
  }

  /* ---------- Input validation ---------- */

  function inputError(result) {
    if (result.code === 'type') {
      return 'This tool accepts JPG, PNG, WebP and AVIF images. Convert the file to one of those formats and try again.';
    }
    if (result.code === 'size') {
      return 'This file is ' + formatBytes(result.bytes) + '. The limit is 25 MB.';
    }
    if (result.code === 'dimension') {
      return 'This image is ' + result.width + ' × ' + result.height +
        '. The longest side must be ' + result.limit + ' px or less for local processing.';
    }
    if (result.code === 'pixels') {
      return 'This image is ' + result.width + ' × ' + result.height +
        ' (about ' + (result.pixels / 1000000).toFixed(1) +
        ' MP). The local AI model processes up to 1.2 MP per image. Crop or resize it first.';
    }
    if (result.code === 'output') {
      return 'A 4× output would be too large for this browser. Choose 2× or a smaller image.';
    }
    return 'The image dimensions could not be read. Try a different file.';
  }

  /* ---------- Image loading ---------- */

  function loadBitmap(file) {
    return new Promise(function (resolve, reject) {
      var settled = false;

      function fallback() {
        if (settled) return;
        var url = URL.createObjectURL(file);
        var image = new Image();
        image.onload = function () {
          URL.revokeObjectURL(url);
          if (settled) return;
          settled = true;
          resolve({
            source: image,
            width: image.naturalWidth,
            height: image.naturalHeight,
            close: null
          });
        };
        image.onerror = function () {
          URL.revokeObjectURL(url);
          if (settled) return;
          settled = true;
          reject(new Error('decode'));
        };
        image.src = url;
      }

      if (typeof createImageBitmap === 'function') {
        createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bitmap) {
          if (settled) {
            if (bitmap.close) bitmap.close();
            return;
          }
          settled = true;
          resolve({
            source: bitmap,
            width: bitmap.width,
            height: bitmap.height,
            close: function () { if (bitmap.close) bitmap.close(); }
          });
        }).catch(fallback);
      } else {
        fallback();
      }
    });
  }

  function drawToCanvas(source, width, height) {
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    var context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(source, 0, 0);
    return canvas;
  }

  function makePreview(canvas, width, height, transparent) {
    var ratio = Math.min(1, MAX_PREVIEW / Math.max(width, height));
    var previewWidth = Math.max(1, Math.round(width * ratio));
    var previewHeight = Math.max(1, Math.round(height * ratio));
    var preview = document.createElement('canvas');
    preview.width = previewWidth;
    preview.height = previewHeight;
    var context = preview.getContext('2d');
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(canvas, 0, 0, previewWidth, previewHeight);
    return new Promise(function (resolve) {
      preview.toBlob(
        function (blob) { resolve(blob); },
        transparent ? 'image/png' : 'image/jpeg',
        0.9
      );
    });
  }

  async function handleFile(file) {
    if (!file || state.running) return;
    var token = ++state.loadToken;
    clearError();
    hideNotice();
    clearResult();

    var type = detectType(file);
    if (!type) {
      showError(inputError({ code: 'type' }));
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      showError(inputError({ code: 'size', bytes: file.size }));
      return;
    }

    try {
      var loaded = await loadBitmap(file);
      if (token !== state.loadToken) {
        if (loaded.close) loaded.close();
        return;
      }

      var validation = validateInput({
        width: loaded.width,
        height: loaded.height,
        bytes: file.size,
        type: type
      });
      if (!validation.ok) {
        if (loaded.close) loaded.close();
        showError(inputError(validation));
        return;
      }

      var canvas = drawToCanvas(loaded.source, loaded.width, loaded.height);
      var imageData = canvas.getContext('2d').getImageData(0, 0, loaded.width, loaded.height);
      if (loaded.close) loaded.close();

      var analysis = analyzeAlpha(imageData.data);
      var previewBlob = await makePreview(canvas, loaded.width, loaded.height, analysis.hasAlpha);
      if (token !== state.loadToken) return;

      revoke(state.sourceUrl);
      state.sourceUrl = previewBlob ? URL.createObjectURL(previewBlob) : URL.createObjectURL(file);
      state.file = file;
      state.type = type;
      state.width = loaded.width;
      state.height = loaded.height;
      state.imageData = imageData;
      state.hasAlpha = analysis.hasAlpha;
      state.validation = validation;

      els.sourceImage.src = state.sourceUrl;
      els.sourceImage.alt = 'Preview of ' + file.name;
      els.sourceName.textContent = file.name;
      els.sourceMeta.textContent = loaded.width + ' × ' + loaded.height + ' · ' +
        formatBytes(file.size) + ' · ' + mimeLabel(type);
      els.sourceNote.textContent = analysis.hasAlpha
        ? 'Transparency detected. The alpha channel is upscaled separately so cut-out edges stay clean.'
        : 'No transparency. The result can be saved as PNG, JPEG or WebP.';

      els.dropzone.hidden = true;
      els.source.hidden = false;
      els.settings.hidden = false;
      els.start.disabled = false;

      var format = defaultFormat(type);
      els.format.value = format;
      updateScaleUI();
      updateFormatUI();
      clearError();
    } catch (error) {
      if (token !== state.loadToken) return;
      showError('This image could not be opened. The file may be corrupted or use a format this browser cannot decode.');
    }
  }

  /* ---------- Settings UI ---------- */

  function updateScaleUI() {
    var validation = state.validation;
    if (!validation) return;
    els.scaleTwo.textContent = validation.two.width + ' × ' + validation.two.height + ' · recommended';
    els.scaleFour.textContent = validation.four.width + ' × ' + validation.four.height + ' · native 4× output';

    var fourInput = null;
    for (var i = 0; i < els.scaleInputs.length; i += 1) {
      if (Number(els.scaleInputs[i].value) === 4) fourInput = els.scaleInputs[i];
    }
    if (fourInput) {
      fourInput.disabled = !validation.fourOk;
      if (!validation.fourOk && fourInput.checked) {
        for (var j = 0; j < els.scaleInputs.length; j += 1) {
          if (Number(els.scaleInputs[j].value) === 2) els.scaleInputs[j].checked = true;
        }
      }
    }

    var scale = selectedScale();
    els.scaleHint.textContent = scale === 4
      ? '4× keeps the model’s native output. Inference time is similar, but the file and memory use are larger.'
      : '2× downsamples the native 4× result and is the best balance of detail, file size and time.';

    if (scale === 4 && validation.outputMegapixels > 12) {
      els.largeNote.textContent = '4× produces a ' + validation.outputMegapixels.toFixed(1) +
        ' MP image. That is a large canvas; close other tabs if memory is tight.';
      els.largeNote.hidden = false;
    } else {
      els.largeNote.textContent = '';
      els.largeNote.hidden = true;
    }
  }

  function updateFormatUI() {
    var format = selectedFormat();
    var lossy = format === 'image/jpeg' || format === 'image/webp';
    els.qualityField.hidden = !lossy;
    els.bgField.hidden = !(format === 'image/jpeg' && state.hasAlpha);
    els.qualityOutput.textContent = els.quality.value + '%';

    if (format === 'image/png') {
      els.formatHint.textContent = 'Lossless and keeps transparency. The largest output.';
    } else if (format === 'image/jpeg') {
      els.formatHint.textContent = 'Smaller files and broad compatibility. JPEG cannot store transparency.';
    } else {
      els.formatHint.textContent = 'Smaller than PNG and keeps transparency where the browser supports WebP encoding.';
    }
  }

  function onSettingChanged() {
    if (state.running) return;
    if (!els.result.hidden) {
      clearResult();
      showNotice('Settings changed. Upscale again to apply them.');
    }
  }

  /* ---------- Compare slider ---------- */

  function setCompare(value) {
    var percent = Math.max(0, Math.min(100, Number(value) || 0));
    els.compareStage.style.setProperty('--up-pos', percent + '%');
    if (els.compareRange.value !== String(percent)) {
      els.compareRange.value = String(percent);
    }
  }

  /* ---------- Worker ---------- */

  function ensureWorker() {
    if (state.worker) return state.worker;
    var worker = new Worker('../../js/image-upscaler-worker.js', { type: 'module' });
    worker.onmessage = onWorkerMessage;
    worker.onerror = onWorkerError;
    state.worker = worker;
    return worker;
  }

  function onWorkerMessage(event) {
    var message = event.data || {};
    if (message.id !== state.activeId) return;

    if (message.type === 'progress') {
      updateProgress(message);
      return;
    }

    if (message.type === 'error') {
      clearCancelTimer();
      state.running = false;
      setControlsDisabled(false);
      els.progress.hidden = true;
      els.cancel.hidden = true;
      if (message.cancelled) {
        showNotice('Upscaling cancelled. Adjust the settings and try again when you are ready.');
      } else {
        showError(message.message || 'The image could not be upscaled.');
      }
      return;
    }

    if (message.type === 'done') {
      finishRun(message).catch(function () {
        clearCancelTimer();
        state.running = false;
        setControlsDisabled(false);
        els.progress.hidden = true;
        els.cancel.hidden = true;
        showError('The result could not be encoded. Try a smaller image or a different output format.');
      });
    }
  }

  function onWorkerError() {
    clearCancelTimer();
    if (state.worker) {
      state.worker.terminate();
      state.worker = null;
    }
    state.running = false;
    setControlsDisabled(false);
    els.progress.hidden = true;
    els.cancel.hidden = true;
    showError('The AI worker stopped unexpectedly. Reload the page and try again.');
  }

  function updateProgress(message) {
    els.progress.hidden = false;
    var percent = Math.max(0, Math.min(100, Number(message.percent) || 0));
    els.progressBar.style.width = percent + '%';
    els.progressTrack.setAttribute('aria-valuenow', String(percent));

    var label = 'Working…';
    var note = '';
    if (message.phase === 'model') {
      label = message.total > 1
        ? 'Downloading the AI model… ' + Math.round((message.done / message.total) * 100) + '%'
        : 'Downloading the AI model…';
      note = 'The model and runtime are about 19 MB in total. Your browser caches them after the first run.';
    } else if (message.phase === 'runtime') {
      label = 'Starting the AI runtime…';
      note = 'This happens on the first run only. The runtime is cached afterwards.';
    } else if (message.phase === 'prepare') {
      label = 'Preparing the image…';
    } else if (message.phase === 'tiles') {
      label = 'Upscaling tile ' + message.done + ' of ' + message.total;
      if (message.etaMs) label += ' · about ' + formatDuration(message.etaMs) + ' left';
      note = 'Keep this tab open. You can cancel between tiles.';
    } else if (message.phase === 'alpha') {
      label = 'Upscaling transparency…';
    } else if (message.phase === 'encode') {
      label = 'Preparing the output…';
    }

    els.progressLabel.textContent = label;
    els.progressNote.textContent = note;
  }

  async function finishRun(message) {
    clearCancelTimer();
    els.progressLabel.textContent = 'Encoding the result…';
    els.progressNote.textContent = 'The full-resolution file is being encoded on your device.';
    els.progressBar.style.width = '98%';
    els.progressTrack.setAttribute('aria-valuenow', '98');

    var outWidth = message.outWidth;
    var outHeight = message.outHeight;
    var canvas = document.createElement('canvas');
    canvas.width = outWidth;
    canvas.height = outHeight;
    var context = canvas.getContext('2d');
    var imageData = new ImageData(
      new Uint8ClampedArray(message.buffer),
      outWidth,
      outHeight
    );
    context.putImageData(imageData, 0, 0);

    var requested = selectedFormat();
    var quality = Number(els.quality.value) / 100;
    var blob = await new Promise(function (resolve) {
      canvas.toBlob(resolve, requested, quality);
    });
    if (!blob) throw new Error('empty blob');

    var actualType = blob.type || requested;
    var previewBlob = await makePreview(canvas, outWidth, outHeight, message.transparent);
    var preview = previewBlob || blob;

    clearResult();
    state.resultBlob = blob;
    state.resultType = actualType;
    state.resultUrl = URL.createObjectURL(blob);
    state.previewUrl = URL.createObjectURL(preview);
    state.resultName = outputName(state.file.name, selectedScale(), actualType);

    els.before.src = state.sourceUrl;
    els.before.alt = 'Original image';
    els.after.src = state.previewUrl;
    els.after.alt = 'Upscaled image at ' + outWidth + ' by ' + outHeight + ' pixels';
    els.compareStage.style.aspectRatio = outWidth + ' / ' + outHeight;
    setCompare(50);

    els.resultBadge.textContent = selectedScale() + '×';
    els.resultTitle.textContent = 'Your ' + selectedScale() + '× upscaled image';
    els.statSize.textContent = outWidth + ' × ' + outHeight;
    els.statFile.textContent = formatBytes(blob.size);
    els.statFormat.textContent = mimeLabel(actualType);
    els.statTime.textContent = formatDuration(message.elapsedMs);

    els.download.href = state.resultUrl;
    els.download.download = state.resultName;
    els.download.textContent = 'Download ' + mimeLabel(actualType);

    if (requested === 'image/webp' && actualType !== 'image/webp') {
      showNotice('This browser encoded the result as ' + mimeLabel(actualType) + ' instead of WebP.');
    } else {
      hideNotice();
    }

    els.result.hidden = false;
    els.progress.hidden = true;
    els.cancel.hidden = true;
    state.running = false;
    setControlsDisabled(false);

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    els.result.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  /* ---------- Run control ---------- */

  function setControlsDisabled(disabled) {
    els.format.disabled = disabled;
    els.quality.disabled = disabled;
    els.bg.disabled = disabled;
    els.change.disabled = disabled;
    els.browse.disabled = disabled;
    els.start.disabled = disabled || !state.file;
    els.cancel.hidden = !disabled;
    els.cancel.disabled = false;
    els.cancel.textContent = 'Cancel';
    for (var i = 0; i < els.scaleInputs.length; i += 1) {
      var input = els.scaleInputs[i];
      input.disabled = disabled || (Number(input.value) === 4 && state.validation && !state.validation.fourOk);
    }
  }

  function start() {
    if (state.running || !state.file || !state.imageData) return;
    clearError();
    hideNotice();
    clearResult();

    var worker;
    try {
      worker = ensureWorker();
    } catch (error) {
      showError('This browser could not start the local AI worker. Try the latest Chrome, Edge, Firefox or Safari.');
      return;
    }

    var id = state.activeId + 1;
    state.activeId = id;
    state.running = true;
    setControlsDisabled(true);
    els.progress.hidden = false;
    els.progressBar.style.width = '1%';
    els.progressTrack.setAttribute('aria-valuenow', '1');
    els.progressLabel.textContent = 'Preparing the image…';
    els.progressNote.textContent = 'The model runs entirely on your device.';
    els.cancel.hidden = false;
    els.cancel.disabled = false;
    els.cancel.textContent = 'Cancel';

    try {
      worker.postMessage({
        type: 'run',
        id: id,
        width: state.width,
        height: state.height,
        buffer: state.imageData.data.buffer,
        scale: selectedScale(),
        format: selectedFormat(),
        quality: Number(els.quality.value) / 100,
        background: els.bg.value
      });
    } catch (error) {
      state.running = false;
      setControlsDisabled(false);
      els.progress.hidden = true;
      els.cancel.hidden = true;
      showError('The image could not be sent to the local AI worker. Reload the page and try again.');
    }
  }

  function cancel() {
    if (!state.running) return;
    els.cancel.disabled = true;
    els.cancel.textContent = 'Cancelling…';
    els.progressLabel.textContent = 'Cancelling after the current tile…';
    els.progressNote.textContent = 'A tile can take a few seconds to finish.';
    if (state.worker) {
      state.worker.postMessage({ type: 'cancel', id: state.activeId });
    }
    clearCancelTimer();
    state.cancelTimer = window.setTimeout(function () {
      if (!state.running) return;
      if (state.worker) {
        state.worker.terminate();
        state.worker = null;
      }
      state.running = false;
      setControlsDisabled(false);
      els.progress.hidden = true;
      els.cancel.hidden = true;
      showNotice('Upscaling cancelled. The AI worker was stopped; the next run will reload it from cache.');
    }, CANCEL_GRACE_MS);
  }

  function clearCancelTimer() {
    if (state.cancelTimer) {
      window.clearTimeout(state.cancelTimer);
      state.cancelTimer = 0;
    }
  }

  function resetAll() {
    clearCancelTimer();
    if (state.worker) {
      state.worker.terminate();
      state.worker = null;
    }
    clearResult();
    revoke(state.sourceUrl);
    state.sourceUrl = '';
    state.file = null;
    state.type = '';
    state.width = 0;
    state.height = 0;
    state.imageData = null;
    state.hasAlpha = false;
    state.validation = null;
    state.running = false;
    state.loadToken += 1;

    els.fileInput.value = '';
    els.dropzone.hidden = false;
    els.source.hidden = true;
    els.settings.hidden = true;
    els.progress.hidden = true;
    els.cancel.hidden = true;
    els.sourceImage.removeAttribute('src');
    els.sourceName.textContent = '';
    els.sourceMeta.textContent = '';
    els.sourceNote.textContent = '';
    els.start.disabled = true;
    setControlsDisabled(false);

    for (var i = 0; i < els.scaleInputs.length; i += 1) {
      els.scaleInputs[i].checked = Number(els.scaleInputs[i].value) === 2;
      els.scaleInputs[i].disabled = false;
    }
    els.format.value = 'image/png';
    els.quality.value = '92';
    els.bg.value = '#ffffff';
    els.bgCode.textContent = '#ffffff';
    els.qualityOutput.textContent = '92%';
    els.largeNote.hidden = true;
    clearError();
    hideNotice();
    updateFormatUI();
    if (els.browse) els.browse.focus();
  }

  /* ---------- Capability checks ---------- */

  function detectWebp() {
    return new Promise(function (resolve) {
      var canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      if (!canvas.toBlob) {
        resolve(false);
        return;
      }
      canvas.toBlob(function (blob) {
        resolve(!!blob && blob.type === 'image/webp');
      }, 'image/webp', 0.8);
    });
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    els.browse.addEventListener('click', function () {
      if (!state.running) els.fileInput.click();
    });
    els.change.addEventListener('click', function () {
      if (!state.running) els.fileInput.click();
    });
    els.fileInput.addEventListener('change', function () {
      var file = els.fileInput.files && els.fileInput.files[0];
      if (file) handleFile(file);
    });

    ['dragenter', 'dragover'].forEach(function (name) {
      els.dropzone.addEventListener(name, function (event) {
        event.preventDefault();
        event.stopPropagation();
        els.dropzone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'dragend'].forEach(function (name) {
      els.dropzone.addEventListener(name, function (event) {
        event.preventDefault();
        event.stopPropagation();
        els.dropzone.classList.remove('is-dragover');
      });
    });
    els.dropzone.addEventListener('drop', function (event) {
      event.preventDefault();
      event.stopPropagation();
      els.dropzone.classList.remove('is-dragover');
      var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (file) handleFile(file);
    });

    els.scaleInputs.forEach(function (input) {
      input.addEventListener('change', function () {
        updateScaleUI();
        onSettingChanged();
      });
    });
    els.format.addEventListener('change', function () {
      updateFormatUI();
      onSettingChanged();
    });
    els.quality.addEventListener('input', function () {
      els.qualityOutput.textContent = els.quality.value + '%';
    });
    els.quality.addEventListener('change', onSettingChanged);
    els.bg.addEventListener('input', function () {
      els.bgCode.textContent = els.bg.value;
    });
    els.bg.addEventListener('change', onSettingChanged);

    els.start.addEventListener('click', start);
    els.cancel.addEventListener('click', cancel);
    els.reset.addEventListener('click', resetAll);
    els.again.addEventListener('click', start);
    els.startOver.addEventListener('click', resetAll);
    els.compareRange.addEventListener('input', function () {
      setCompare(els.compareRange.value);
    });

    window.addEventListener('beforeunload', function () {
      clearCancelTimer();
      if (state.worker) state.worker.terminate();
      revoke(state.sourceUrl);
      revoke(state.previewUrl);
      revoke(state.resultUrl);
    });

    var menuButton = $('.menu-button');
    var primaryLinks = $('#primary-links');
    if (menuButton && primaryLinks) {
      menuButton.addEventListener('click', function () {
        var open = primaryLinks.classList.toggle('is-open');
        menuButton.setAttribute('aria-expanded', String(open));
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && primaryLinks.classList.contains('is-open')) {
          primaryLinks.classList.remove('is-open');
          menuButton.setAttribute('aria-expanded', 'false');
          menuButton.focus();
        }
      });
    }
  }

  function init() {
    cacheElements();
    if (!els.root) return;
    bindEvents();
    updateFormatUI();
    detectWebp().then(function (supported) {
      state.webpSupported = supported;
      var option = $('[data-webp-option]');
      if (!supported && option) option.hidden = true;
      if (!supported && els.format.value === 'image/webp') {
        els.format.value = 'image/png';
        updateFormatUI();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
