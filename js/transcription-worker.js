/* LetitEdit Audio & Video Transcription worker.
 *
 * Decodes audio from audio/video files with Mediabunny (MPL-2.0) and WebCodecs,
 * resamples it to 16 kHz mono, then runs Whisper through Transformers.js
 * (Apache-2.0) and ONNX Runtime Web (MIT) with the local WASM build.
 *
 * Nothing is uploaded. The only network requests are for the model files that
 * the person explicitly chose to download from Hugging Face.
 */

import * as MB from '../vendor/mediabunny/mediabunny.min.mjs';
import { pipeline, env, LogitsProcessor } from '../vendor/transformers/transformers.bundle.mjs';

const TARGET_RATE = 16000;
const DETECTION_SECONDS = 30;

/* The Cache API is unavailable in insecure contexts (plain HTTP previews) and
 * in a few locked-down mobile browsers. Transformers.js throws immediately if
 * it is told to use the browser cache when `caches` does not exist, so the
 * model never downloads. Only enable storage when it is genuinely present. */
const CACHE_AVAILABLE = (function () {
  try {
    return typeof caches !== 'undefined' && typeof Cache !== 'undefined';
  } catch (error) {
    return false;
  }
})();

env.allowLocalModels = false;
env.allowRemoteModels = true;
env.useBrowserCache = CACHE_AVAILABLE;
env.remoteHost = 'https://huggingface.co/';
if (env.backends && env.backends.onnx && env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = new URL('../vendor/transformers/', self.location.href).href;
  /* The site is not cross-origin isolated, so SharedArrayBuffer is not
   * available. A single WASM thread works everywhere; threads are only enabled
   * when the browser exposes a cross-origin-isolated context. */
  env.backends.onnx.wasm.numThreads = self.crossOriginIsolated
    ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1))
    : 1;
}

let currentModel = null;
let loadPromise = null;
let lastCacheProbe = 0;

function post(message) {
  self.postMessage(message);
}

function errorMessage(error, fallback) {
  if (!error) return fallback;
  var message = error.message || String(error);
  var name = error.name || '';
  var text = name && name !== 'Error' ? name + ': ' + message : message;

  /* Log the raw error so the exact device failure can be read with remote
   * debugging. The interface shows the friendlier text below. */
  try {
    console.error('[transcription-worker]', text);
  } catch (logError) {
    /* Console access can be unavailable in locked-down contexts. */
  }

  if (/out of memory|allocation failed|OOM|Array buffer allocation failed/i.test(text)) {
    return 'This device ran out of memory while preparing the model. Close other apps and tabs, keep the screen on, or choose the Fast quality level and try again.';
  }
  if (/QuotaExceeded|NS_ERROR_DOM_QUOTA_REACHED|quota/i.test(text)) {
    return 'This browser does not have enough storage for the model. Free some space, or choose the Fast quality level, then try again.';
  }
  if (/Browser cache is not available|Cache API|SecurityError/i.test(text)) {
    return 'This browser is blocking local model storage. Open the page over HTTPS in current Chrome or Safari, or turn off private browsing, then try again.';
  }
  if (/CompileError|LinkError|SharedArrayBuffer|simd|no available backend|WebAssembly/i.test(text)) {
    return 'This browser cannot run the local speech model. Update Chrome on Android or Safari on iOS, then try again.';
  }
  if (/Failed to fetch|NetworkError|Load failed|ERR_NETWORK|ERR_INTERNET|ERR_NAME|AbortError|404|403|5[0-9][0-9]/i.test(text)) {
    return 'The model files could not be downloaded. Check the connection, turn off any content blocker or VPN for this page, keep the screen on, then try again. The audio was not uploaded.';
  }
  return message || fallback;
}

/* -------------------------------------------------------------------------- */
/* Decoding                                                                   */
/* -------------------------------------------------------------------------- */

function resampleBlock(input, sourceRate, targetRate) {
  if (sourceRate === targetRate) return input;
  var ratio = sourceRate / targetRate;
  var length = Math.max(0, Math.floor(input.length / ratio));
  var output = new Float32Array(length);
  for (var i = 0; i < length; i += 1) {
    var position = i * ratio;
    var index = Math.floor(position);
    var fraction = position - index;
    var first = input[index] || 0;
    var second = input[index + 1] === undefined ? first : input[index + 1];
    output[i] = first + (second - first) * fraction;
  }
  return output;
}

function concatBlocks(blocks, totalLength) {
  var output = new Float32Array(totalLength);
  var offset = 0;
  for (var i = 0; i < blocks.length; i += 1) {
    output.set(blocks[i], offset);
    offset += blocks[i].length;
  }
  return output;
}

async function decodeAudio(file, jobId, limits) {
  if (file.size > limits.maxBytes) {
    throw new Error(
      'This file is ' +
        (file.size / 1048576).toFixed(1) +
        ' MB. The limit is ' +
        Math.round(limits.maxBytes / 1048576) +
        ' MB.'
    );
  }

  var input = new MB.Input({
    source: new MB.BlobSource(file),
    formats: MB.ALL_FORMATS
  });

  try {
    var track = await input.getPrimaryAudioTrack();
    if (!track) {
      throw new Error(
        'This file has no audio track. Choose a video with sound or an audio file.'
      );
    }

    var codec = await track.getCodec();
    var decodable = await track.canDecode();
    if (!decodable) {
      throw new Error(
        'This browser cannot decode the audio codec in this file' +
          (codec ? ' (' + codec + ')' : '') +
          '. Try MP3, WAV, M4A/AAC, OGG/Opus or FLAC, or convert the file with the Video Converter first.'
      );
    }

    var duration = 0;
    try {
      duration = await input.computeDuration([track]);
    } catch (error) {
      try {
        duration = await track.computeDuration();
      } catch (innerError) {
        duration = 0;
      }
    }
    if (duration > limits.maxSeconds) {
      throw new Error(
        'This recording is about ' +
          Math.round(duration / 60) +
          ' minutes long. The limit for one file is ' +
          Math.round(limits.maxSeconds / 60) +
          ' minutes.'
      );
    }

    var sourceRate = await track.getSampleRate();
    var sourceChannels = await track.getNumberOfChannels();
    var sink = new MB.AudioSampleSink(track);
    var blocks = [];
    var total = 0;
    var lastReport = 0;

    for await (var sample of sink.samples(0)) {
      var frames = sample.numberOfFrames;
      var channels = sample.numberOfChannels;
      var mono = new Float32Array(frames);
      var plane = new Float32Array(frames);

      for (var channel = 0; channel < channels; channel += 1) {
        sample.copyTo(plane, { planeIndex: channel, format: 'f32-planar' });
        for (var i = 0; i < frames; i += 1) {
          mono[i] += plane[i] / channels;
        }
      }

      var resampled = resampleBlock(mono, sample.sampleRate || sourceRate, TARGET_RATE);
      if (resampled.length) {
        blocks.push(resampled);
        total += resampled.length;
      }

      var position = sample.timestamp + sample.duration;
      sample.close();

      var now = Date.now();
      if (now - lastReport > 160) {
        lastReport = now;
        var progress = duration > 0 ? Math.max(0, Math.min(1, position / duration)) : 0;
        post({
          type: 'decode-progress',
          jobId: jobId,
          progress: progress,
          duration: duration,
          sourceRate: sourceRate,
          sourceChannels: sourceChannels
        });
      }
    }

    if (!total) {
      throw new Error('No audio samples could be decoded from this file.');
    }

    post({
      type: 'decode-progress',
      jobId: jobId,
      progress: 1,
      duration: duration || total / TARGET_RATE,
      sourceRate: sourceRate,
      sourceChannels: sourceChannels
    });

    return {
      audio: concatBlocks(blocks, total),
      duration: duration || total / TARGET_RATE,
      sourceRate: sourceRate,
      sourceChannels: sourceChannels
    };
  } finally {
    if (typeof input.dispose === 'function') input.dispose();
  }
}

/* -------------------------------------------------------------------------- */
/* Language detection                                                         */
/* -------------------------------------------------------------------------- */

class LanguageLogits extends LogitsProcessor {
  constructor() {
    super();
    this.rows = [];
  }

  _call(inputIds, logits) {
    if (!this.rows.length) {
      try {
        var values = logits.tolist();
        var row = values;
        while (Array.isArray(row) && row.length && Array.isArray(row[0])) {
          row = row[row.length - 1];
        }
        if (Array.isArray(row)) this.rows.push(row);
      } catch (error) {
        /* Leave the capture empty and let the caller report uncertainty. */
      }
    }
    return logits;
  }
}

function softmaxLanguages(row, languageIds) {
  var max = -Infinity;
  var i;
  for (i = 0; i < languageIds.length; i += 1) {
    var value = row[languageIds[i][1]];
    if (Number.isFinite(value) && value > max) max = value;
  }
  if (!Number.isFinite(max)) return [];

  var total = 0;
  var probabilities = [];
  for (i = 0; i < languageIds.length; i += 1) {
    var raw = row[languageIds[i][1]];
    var probability = Number.isFinite(raw) ? Math.exp(raw - max) : 0;
    probabilities.push([languageIds[i][0], probability]);
    total += probability;
  }
  if (!total) return [];
  return probabilities
    .map(function (entry) {
      return [entry[0], entry[1] / total];
    })
    .sort(function (a, b) {
      return b[1] - a[1];
    });
}

async function detectLanguage(pipe, audio) {
  var config = pipe.model.generation_config;
  if (!config || !config.is_multilingual || !config.lang_to_id) return null;

  var languageIds = Object.keys(config.lang_to_id).map(function (token) {
    return [token.replace(/^<\|/, '').replace(/\|>$/, ''), config.lang_to_id[token]];
  });
  if (!languageIds.length) return null;

  var seconds = Math.min(DETECTION_SECONDS, audio.length / TARGET_RATE);
  if (seconds < 0.6) return null;

  var inputs = await pipe.processor(audio.slice(0, Math.floor(seconds * TARGET_RATE)));
  var capture = new LanguageLogits();
  await pipe.model.generate({
    inputs: inputs.input_features,
    decoder_input_ids: [config.decoder_start_token_id],
    max_new_tokens: 1,
    logits_processor: [capture],
    return_dict_in_generate: true
  });

  if (!capture.rows.length) return null;
  var ranked = softmaxLanguages(capture.rows[0], languageIds);
  if (!ranked.length) return null;

  var best = ranked[0];
  var second = ranked[1] || ['', 0];
  var margin = best[1] - second[1];
  return {
    language: best[0],
    confidence: best[1],
    margin: margin,
    uncertain: best[1] < 0.5 || margin < 0.12,
    alternatives: ranked.slice(0, 4).map(function (entry) {
      return { language: entry[0], confidence: entry[1] };
    })
  };
}

/* -------------------------------------------------------------------------- */
/* Model loading                                                              */
/* -------------------------------------------------------------------------- */

async function loadModel(message) {
  if (currentModel && currentModel.key === message.modelKey) {
    /* The controller can ask for a model that is already resident after the
     * visitor switches language or quality and switches back. Re-announce it so
     * the page's loading promise resolves instead of waiting forever. */
    post({
      type: 'model-ready',
      modelKey: message.modelKey,
      modelId: message.modelId,
      multilingual: currentModel.multilingual,
      loadMs: 0,
      cached: true
    });
    return currentModel;
  }

  if (loadPromise) await loadPromise.catch(function () {});

  var started = Date.now();
  loadPromise = (async function () {
    if (currentModel) {
      try {
        await currentModel.pipe.dispose();
      } catch (error) {
        /* The old pipeline is being replaced; nothing else to do. */
      }
      currentModel = null;
    }

    var files = new Map();
    var totalBytes = Number(message.totalBytes) || 0;
    var progressCallback = function (data) {
      if (!data) return;
      if (data.file) {
        var entry = files.get(data.file) || { loaded: 0, total: 0 };
        if (data.status === 'progress' || data.status === 'download') {
          entry.loaded = Number(data.loaded) || entry.loaded;
          entry.total = Number(data.total) || entry.total;
          files.set(data.file, entry);
        } else if (data.status === 'done') {
          entry.total = Number(data.total) || entry.total;
          entry.loaded = entry.total;
          files.set(data.file, entry);
        }
      }
      if (!files.size) {
        if (typeof data.progress === 'number') {
          post({
            type: 'model-progress',
            modelKey: message.modelKey,
            percent: data.progress,
            file: data.file || ''
          });
        }
        return;
      }
      var loaded = 0;
      var done = 0;
      files.forEach(function (entry) {
        loaded += entry.loaded;
        if (entry.total > 0 && entry.loaded >= entry.total) done += 1;
      });
      var total = totalBytes;
      if (!total) {
        files.forEach(function (entry) {
          total += entry.total;
        });
      }
      var percent = total > 0 ? Math.min(100, (loaded / total) * 100) : 0;
      post({
        type: 'model-progress',
        modelKey: message.modelKey,
        loaded: loaded,
        total: total,
        percent: percent,
        filesDone: done,
        fileCount: Number(message.fileCount) || files.size,
        file: data.file || ''
      });
    };

    var pipe = await pipeline('automatic-speech-recognition', message.modelId, {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: progressCallback
    });

    currentModel = {
      key: message.modelKey,
      id: message.modelId,
      pipe: pipe,
      multilingual: Boolean(
        pipe.model && pipe.model.generation_config && pipe.model.generation_config.is_multilingual
      )
    };
    post({
      type: 'model-ready',
      modelKey: message.modelKey,
      modelId: message.modelId,
      multilingual: currentModel.multilingual,
      loadMs: Date.now() - started
    });
    return currentModel;
  })();

  try {
    return await loadPromise;
  } finally {
    loadPromise = null;
  }
}

/* -------------------------------------------------------------------------- */
/* Cache probe                                                                */
/* -------------------------------------------------------------------------- */

async function probeCache(models) {
  var result = {};
  if (!CACHE_AVAILABLE) return result;
  var keys;
  try {
    var cache = await caches.open('transformers-cache');
    var requests = await cache.keys();
    keys = requests.map(function (request) {
      return request.url;
    });
  } catch (error) {
    return result;
  }

  for (var i = 0; i < models.length; i += 1) {
    var model = models[i];
    var required = (model.files || []).map(function (file) {
      return (
        'https://huggingface.co/' +
        model.id +
        '/resolve/main/' +
        file
      );
    });
    var present = required.filter(function (url) {
      return keys.some(function (key) {
        return key === url || key.indexOf(url + '?') === 0;
      });
    }).length;
    result[model.key] = {
      cached: required.length > 0 && present === required.length,
      present: present,
      total: required.length
    };
  }
  return result;
}

/* -------------------------------------------------------------------------- */
/* Message handling                                                           */
/* -------------------------------------------------------------------------- */

self.onmessage = async function (event) {
  var message = event.data || {};
  var jobId = message.jobId;

  try {
    if (message.type === 'probe-cache') {
      var cacheResult = await probeCache(message.models || []);
      post({
        type: 'cache-status',
        result: cacheResult,
        storage: CACHE_AVAILABLE ? 'available' : 'unavailable'
      });
      lastCacheProbe = Date.now();
      return;
    }

    if (message.type === 'load-model') {
      await loadModel(message);
      return;
    }

    if (message.type === 'transcribe') {
      if (!currentModel || currentModel.key !== message.modelKey) {
        throw new Error('The selected model is not loaded yet. Load the model first.');
      }

      post({ type: 'stage', jobId: jobId, stage: 'decode' });
      var decoded = await decodeAudio(message.file, jobId, {
        maxBytes: message.maxBytes || 314572800,
        maxSeconds: message.maxSeconds || 3600
      });

      var language = message.language || null;
      var detection = null;
      if (currentModel.multilingual && !language) {
        post({ type: 'stage', jobId: jobId, stage: 'detect' });
        detection = await detectLanguage(currentModel.pipe, decoded.audio);
        if (!detection) {
          throw new Error(
            'The language could not be detected from this audio. Choose a language manually and try again.'
          );
        }
        language = detection.language;
        post({
          type: 'language',
          jobId: jobId,
          language: detection.language,
          confidence: detection.confidence,
          margin: detection.margin,
          uncertain: detection.uncertain,
          alternatives: detection.alternatives
        });
      }

      if (!currentModel.multilingual) language = 'en';

      post({ type: 'stage', jobId: jobId, stage: 'transcribe', language: language });
      var options = {
        return_timestamps: 'word',
        chunk_length_s: 30,
        stride_length_s: 5,
        force_full_sequences: false
      };
      if (currentModel.multilingual) {
        options.language = language;
        options.task = 'transcribe';
      }

      var result;
      var timestampMode = 'word';
      try {
        result = await currentModel.pipe(decoded.audio, options);
      } catch (wordError) {
        options.return_timestamps = true;
        timestampMode = 'segment';
        try {
          result = await currentModel.pipe(decoded.audio, options);
        } catch (segmentError) {
          delete options.return_timestamps;
          timestampMode = 'none';
          result = await currentModel.pipe(decoded.audio, options);
        }
      }

      var chunks = Array.isArray(result.chunks) ? result.chunks : [];
      if (timestampMode === 'word' && !chunks.length) timestampMode = 'none';

      post({
        type: 'result',
        jobId: jobId,
        text: String(result.text || '').trim(),
        chunks: chunks,
        timestampMode: timestampMode,
        language: language,
        detection: detection,
        duration: decoded.duration,
        sourceRate: decoded.sourceRate,
        sourceChannels: decoded.sourceChannels,
        sampleRate: TARGET_RATE,
        samples: decoded.audio.length,
        tookMs: 0
      });
      return;
    }
  } catch (error) {
    post({
      type: 'error',
      jobId: jobId,
      scope: message.type,
      message: errorMessage(error, 'The local transcription failed.')
    });
  }
};
