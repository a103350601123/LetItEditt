/* Image to Video Generator - local export worker.
 *
 * Decodes the original photos, renders the shared timeline frame by frame,
 * encodes H.264/VP9 with WebCodecs through Mediabunny, mixes the optional music
 * bed and returns a real MP4 or WebM file. No network request is made. */

import * as MB from '../../vendor/mediabunny/mediabunny.min.mjs';
import { buildTimeline, neededPhotoIds, renderFrame, clamp } from './renderer.js';

const AUDIO_RATE = 48000;
const AUDIO_CHANNELS = 2;

const QUALITY = {
  high: { bpp: 0.15, audio: 192000 },
  balanced: { bpp: 0.095, audio: 128000 },
  small: { bpp: 0.06, audio: 96000 }
};

let cancelRequested = false;
let activeOutput = null;
let lastProgressAt = 0;
let lastProgressValue = -1;
let lastProgressPhase = '';

self.onmessage = (event) => {
  const message = event.data || {};

  if (message.type === 'cancel') {
    cancelRequested = true;
    return;
  }

  if (message.type === 'probe') {
    probeSupport(message).catch((error) => {
      self.postMessage({
        type: 'probe-error',
        id: message.id,
        message: error && error.message ? error.message : String(error)
      });
    });
    return;
  }

  if (message.type === 'export') {
    cancelRequested = false;
    lastProgressAt = 0;
    lastProgressValue = -1;
    lastProgressPhase = '';
    runExport(message).catch((error) => {
      finishOutput();
      self.postMessage({
        type: 'error',
        id: message.id,
        message: error && error.message ? error.message : String(error),
        canceled: cancelRequested || /cancel/i.test(String(error && error.message))
      });
    });
  }
};

function checkCancel() {
  if (cancelRequested) throw new Error('Export canceled.');
}

function even(value, fallback = 2) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return fallback;
  return Math.max(2, Math.round(number / 2) * 2);
}

function postProgress(id, progress, phase, force = false) {
  const value = clamp(progress, 0, 1);
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const changed = phase !== lastProgressPhase;
  if (!force && !changed && now - lastProgressAt < 90 && Math.abs(value - lastProgressValue) < 0.01) {
    return;
  }
  lastProgressAt = now;
  lastProgressValue = value;
  lastProgressPhase = phase;
  self.postMessage({ type: 'progress', id, progress: value, phase });
}

async function finishOutput() {
  if (!activeOutput) return;
  try {
    await activeOutput.cancel?.();
  } catch (error) {
    /* The output may already be finalized or canceled. */
  }
  activeOutput = null;
}

async function canEncodeVideo(codec, width, height) {
  return MB.canEncodeVideo(codec, {
    width,
    height,
    hardwareAcceleration: 'no-preference'
  }).catch(() => false);
}

async function canEncodeAudio(codec) {
  return MB.canEncodeAudio(codec, {
    numberOfChannels: AUDIO_CHANNELS,
    sampleRate: AUDIO_RATE
  }).catch(() => false);
}

async function probeSupport(message) {
  const width = even(message.width, 1080);
  const height = even(message.height, 1920);
  const [mp4, webm, mp4Audio, webmAudio] = await Promise.all([
    canEncodeVideo('avc', width, height),
    canEncodeVideo('vp9', width, height),
    canEncodeAudio('aac'),
    canEncodeAudio('opus')
  ]);

  self.postMessage({
    type: 'support',
    id: message.id,
    width,
    height,
    mp4,
    webm,
    mp4Audio,
    webmAudio
  });
}

class PhotoCache {
  constructor(media, maxEdge) {
    this.files = new Map();
    for (const entry of media || []) {
      if (entry && entry.id && entry.file) this.files.set(entry.id, entry.file);
    }
    this.maxEdge = Math.max(480, Math.min(3840, Number(maxEdge) || 1920));
    this.images = new Map();
    this.order = [];
  }

  async load(id) {
    if (this.images.has(id)) return this.images.get(id);
    const file = this.files.get(id);
    if (!file) return null;

    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
    } catch (error) {
      throw new Error(`${file.name || 'A photo'} could not be decoded for export.`);
    }

    const longest = Math.max(bitmap.width, bitmap.height);
    if (longest > this.maxEdge) {
      const scale = this.maxEdge / longest;
      try {
        const resized = await createImageBitmap(bitmap, {
          resizeWidth: Math.max(1, Math.round(bitmap.width * scale)),
          resizeHeight: Math.max(1, Math.round(bitmap.height * scale)),
          resizeQuality: 'high'
        });
        bitmap.close();
        bitmap = resized;
      } catch (error) {
        /* Full-size bitmap is still valid if resize is unavailable. */
      }
    }

    this.images.set(id, bitmap);
    this.order.push(id);
    return bitmap;
  }

  get(id) {
    return this.images.get(id) || null;
  }

  prune(keepIds) {
    const keep = new Set(keepIds);
    for (const [id, bitmap] of [...this.images]) {
      if (keep.has(id)) continue;
      try {
        bitmap.close();
      } catch (error) {
        /* Already closed. */
      }
      this.images.delete(id);
      this.order = this.order.filter((entry) => entry !== id);
    }
  }

  dispose() {
    for (const bitmap of this.images.values()) {
      try {
        bitmap.close();
      } catch (error) {
        /* Already closed. */
      }
    }
    this.images.clear();
    this.files.clear();
  }
}

function musicGainAt(time, duration, music) {
  let gain = clamp(music.volume, 0, 2);
  const fadeIn = clamp(music.fadeIn, 0, 10);
  const fadeOut = clamp(music.fadeOut, 0, 10);
  if (fadeIn > 0 && time < fadeIn) gain *= time / fadeIn;
  if (fadeOut > 0 && time > duration - fadeOut) {
    gain *= Math.max(0, (duration - time) / fadeOut);
  }
  if (!music.loop && time >= music.duration) gain = 0;
  return clamp(gain, 0, 2);
}

async function addMusic(audioSource, music, duration) {
  const left = music.left;
  const right = music.right;
  const rate = Math.max(1, Number(music.sampleRate) || AUDIO_RATE);
  const sourceFrames = Math.min(left.length, right.length);
  if (!sourceFrames) return;

  const totalFrames = Math.max(1, Math.round(duration * AUDIO_RATE));
  const chunk = AUDIO_RATE;
  let written = 0;

  while (written < totalFrames) {
    checkCancel();
    const length = Math.min(chunk, totalFrames - written);
    const data = new Float32Array(length * AUDIO_CHANNELS);

    for (let i = 0; i < length; i += 1) {
      const time = (written + i) / AUDIO_RATE;
      const gain = musicGainAt(time, duration, music);
      if (gain <= 0) continue;
      let position = time * rate;
      if (music.loop) {
        position %= sourceFrames;
      }
      if (position >= sourceFrames) continue;
      const base = Math.floor(position);
      const fraction = position - base;
      const next = Math.min(sourceFrames - 1, base + 1);
      const l = left[base] + (left[next] - left[base]) * fraction;
      const r = right[base] + (right[next] - right[base]) * fraction;
      data[i] = clamp(l * gain, -1, 1);
      data[length + i] = clamp(r * gain, -1, 1);
    }

    const sample = new MB.AudioSample({
      data,
      format: 'f32-planar',
      numberOfChannels: AUDIO_CHANNELS,
      sampleRate: AUDIO_RATE,
      timestamp: written / AUDIO_RATE
    });
    try {
      await audioSource.add(sample);
    } finally {
      sample.close();
    }
    written += length;
  }
}

async function runExport(message) {
  const { project, media, options } = message;
  let music = message.music;
  const photos = project && Array.isArray(project.photos) ? project.photos : [];
  if (!photos.length) throw new Error('Add at least one photo before exporting.');

  const width = Math.max(16, Math.min(4096, even(options && options.width, 1080)));
  const height = Math.max(16, Math.min(4096, even(options && options.height, 1920)));
  const fps = [24, 30, 60].includes(Number(options && options.fps)) ? Number(options.fps) : 30;
  const formatKey = options && options.format === 'webm' ? 'webm' : 'mp4';
  const qualityKey = QUALITY[options && options.quality] ? options.quality : 'balanced';
  const quality = QUALITY[qualityKey];

  const transition = project.transition || { type: 'crossfade', duration: 0.6 };
  const timeline = buildTimeline(photos, transition.duration, transition.type);
  const duration = Math.max(0.1, timeline.total);

  postProgress(message.id, 0.01, 'prepare', true);

  const videoCodec = formatKey === 'webm' ? 'vp9' : 'avc';
  const audioCodec = formatKey === 'webm' ? 'opus' : 'aac';
  const videoEncodable = await canEncodeVideo(videoCodec, width, height);
  if (!videoEncodable) {
    throw new Error(
      `${formatKey.toUpperCase()} ${videoCodec.toUpperCase()} at ${width} x ${height} is not encodable in this browser. Try the other format or a smaller size.`
    );
  }

  const pixels = width * height * fps;
  const bitrate = Math.round(clamp(pixels * quality.bpp, 400000, 45000000));
  const target = new MB.BufferTarget();
  const outputFormat = formatKey === 'webm' ? new MB.WebMOutputFormat() : new MB.Mp4OutputFormat();
  const output = new MB.Output({ format: outputFormat, target });
  activeOutput = output;

  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('This browser could not create the export canvas.');

  const videoSource = new MB.CanvasSource(canvas, {
    codec: videoCodec,
    quality: new MB.Quality({ bitrate }),
    keyFrameInterval: 2,
    latencyMode: 'quality'
  });
  output.addVideoTrack(videoSource);

  const hasMusic = Boolean(music && music.left && music.right && music.left.length);
  const audioEncodable = hasMusic ? await canEncodeAudio(audioCodec) : false;
  let audioSource = null;
  if (hasMusic && audioEncodable) {
    audioSource = new MB.AudioSampleSource({
      codec: audioCodec,
      quality: new MB.Quality({ bitrate: quality.audio })
    });
    output.addAudioTrack(audioSource);
  }

  const cache = new PhotoCache(media, Math.max(width, height) * 1.15);

  try {
    await output.start();

    /* Video ------------------------------------------------------------- */
    const totalFrames = Math.max(1, Math.ceil(duration * fps));
    const frameDuration = 1 / fps;
    const maxFrameEdge = Math.max(width, height);

    for (let frame = 0; frame < totalFrames; frame += 1) {
      checkCancel();
      const time = Math.min(duration, frame / fps);
      const length = Math.max(0.0005, Math.min(frameDuration, duration - time));
      const ids = neededPhotoIds(timeline, time);

      for (const id of ids) {
        await cache.load(id);
      }

      renderFrame(context, width, height, timeline, time, (id) => cache.get(id));
      await videoSource.add(time, length);
      cache.prune(ids);
      postProgress(
        message.id,
        0.04 + 0.82 * ((frame + 1) / totalFrames),
        'video',
        frame === totalFrames - 1
      );

      /* Give the event loop a chance to deliver a cancel message during a
         long export. Rendering is otherwise a tight, synchronous loop. */
      if (frame % 12 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }

    /* Audio ------------------------------------------------------------- */
    let audioIncluded = false;
    let warning = '';
    if (audioSource) {
      postProgress(message.id, 0.9, 'audio', true);
      await addMusic(audioSource, music, duration);
      audioIncluded = true;
    } else if (hasMusic) {
      warning = `${formatKey.toUpperCase()} audio encoding is unavailable in this browser, so the file was exported without the music track. Use current Chrome or Edge, or Safari 26 and later, to include music.`;
    }

    postProgress(message.id, 0.97, 'finalize', true);
    checkCancel();
    await output.finalize();
    activeOutput = null;

    const buffer = target.buffer;
    if (!buffer || buffer.byteLength < 512) {
      throw new Error('The encoder did not produce a valid video file.');
    }

    const blob = new Blob([buffer], { type: formatKey === 'webm' ? 'video/webm' : 'video/mp4' });
    const check = new MB.Input({ source: new MB.BlobSource(blob), formats: MB.ALL_FORMATS });
    try {
      const outputDuration = await check.computeDuration();
      const videoTrack = await check.getPrimaryVideoTrack();
      if (!videoTrack) throw new Error('The exported file contains no video track.');

      let audioTrack = null;
      try {
        audioTrack = await check.getPrimaryAudioTrack();
      } catch (error) {
        audioTrack = null;
      }

      if (!Number.isFinite(outputDuration) || Math.abs(outputDuration - duration) > Math.max(0.15, duration * 0.05)) {
        throw new Error(
          `The exported duration (${Number(outputDuration).toFixed(2)} s) does not match the timeline (${duration.toFixed(2)} s).`
        );
      }

      self.postMessage(
        {
          type: 'done',
          id: message.id,
          buffer,
          meta: {
            format: formatKey,
            width: await videoTrack.getDisplayWidth().catch(() => width),
            height: await videoTrack.getDisplayHeight().catch(() => height),
            duration: outputDuration,
            fps,
            videoCodec: await videoTrack.getCodec().catch(() => videoCodec),
            audioCodec: audioTrack ? await audioTrack.getCodec().catch(() => audioCodec) : null,
            audioIncluded,
            audioSampleRate: audioTrack ? await audioTrack.getSampleRate().catch(() => null) : null,
            audioChannels: audioTrack ? await audioTrack.getNumberOfChannels().catch(() => null) : null,
            size: blob.size,
            warning
          }
        },
        [buffer]
      );
    } finally {
      try {
        check.dispose?.();
      } catch (error) {
        /* Input cleanup is best effort. */
      }
    }
  } finally {
    cache.dispose();
    if (activeOutput === output) activeOutput = null;
    music = null;
    message.music = null;
  }
}
