/* Export pipeline for the text studio.
 *
 * Every format is produced locally. GIF, PNG, SVG and the PNG sequence are
 * deterministic. WebM and MP4 are encoded frame by frame with WebCodecs through
 * the Mediabunny copy that already ships with this site, so the result is not a
 * screen recording and does not depend on real-time playback. If a codec is not
 * available the UI disables that format instead of silently substituting one.
 */

import { renderProject } from './render.js';
import { GifEncoder } from './gif.js';
import { ZipWriter } from './zip.js';
import { buildSvg } from './svg.js';

export class ExportCancelled extends Error {
  constructor() {
    super('Export cancelled.');
    this.name = 'ExportCancelled';
  }
}

let mediabunnyPromise = null;
let supportCache = null;

function loadMediabunny() {
  if (!mediabunnyPromise) {
    mediabunnyPromise = import('../../vendor/mediabunny/mediabunny.min.mjs').catch((error) => {
      mediabunnyPromise = null;
      throw new Error('The local video encoder could not be loaded. Reload the page and try again.');
    });
  }
  return mediabunnyPromise;
}

function evenSize(width, height) {
  return {
    width: Math.max(2, Math.round(width / 2) * 2),
    height: Math.max(2, Math.round(height / 2) * 2)
  };
}

function hasWebCodecs() {
  return typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
}

/* Optimistic until probeVideoSupport() confirms what this browser and screen
   size can really encode. Both codecs require WebCodecs. */
export function videoSupport() {
  if (supportCache) return supportCache;
  return { webm: hasWebCodecs() ? 'vp9' : '', mp4: hasWebCodecs() ? 'avc' : '' };
}

export async function probeVideoSupport(width = 1280, height = 720) {
  const size = evenSize(width, height);
  if (!hasWebCodecs()) {
    supportCache = { webm: '', mp4: '' };
    return supportCache;
  }
  try {
    const MB = await loadMediabunny();
    const [vp9, avc] = await Promise.all([
      MB.canEncodeVideo('vp9', size).catch(() => false),
      MB.canEncodeVideo('avc', size).catch(() => false)
    ]);
    supportCache = { webm: vp9 ? 'vp9' : '', mp4: avc ? 'avc' : '' };
  } catch (error) {
    supportCache = { webm: '', mp4: '' };
  }
  return supportCache;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
}

export function safeName(name) {
  return String(name || 'animated-text')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'animated-text';
}

function yieldToBrowser() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function renderFullCanvas(project, time, media) {
  const canvas = document.createElement('canvas');
  canvas.width = project.width;
  canvas.height = project.height;
  const ctx = canvas.getContext('2d', { alpha: true });
  renderProject(ctx, project, time, { media });
  return canvas;
}

function scaledCanvas(source, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d', { alpha: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/* Background video is a live <video> element. Before each exported frame the
 * element must be moved to the matching timeline position; otherwise every
 * frame reuses whichever frame the preview happened to stop on. */
export async function prepareExportFrame(project, media, time) {
  const video = media && media.bgVideo;
  if (!video || !project.background || project.background.type !== 'video') return;
  if (!video.paused) video.pause();
  const duration = Number(video.duration);
  if (!Number.isFinite(duration) || duration <= 0) return;
  const target = ((time % duration) + duration) % duration;
  if (Math.abs(video.currentTime - target) <= 0.0005 && video.readyState >= 2) return;
  await new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.removeEventListener('seeked', finish);
      resolve();
    };
    const timer = setTimeout(finish, 2000);
    video.addEventListener('seeked', finish, { once: true });
    try {
      video.currentTime = target;
    } catch (error) {
      finish();
    }
  });
}

export function exportPng(project, time, media) {
  const canvas = renderFullCanvas(project, time, media);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('The browser could not create the PNG.'));
    }, 'image/png');
  });
}

export function exportSvg(project, time, media) {
  return new Blob([buildSvg(project, time, media)], { type: 'image/svg+xml' });
}

function targetSize(project, width) {
  const w = Math.max(64, Math.round(width || project.width));
  const h = Math.max(1, Math.round((w / project.width) * project.height));
  return { width: w, height: h };
}

/* H.264 requires even dimensions. VP9 tolerates odd sizes, but sharing one
   even size keeps the two formats interchangeable. */
function videoSize(project, width) {
  const size = targetSize(project, width);
  return evenSize(size.width, size.height);
}

export async function exportGif(project, options = {}) {
  const { width, fps, duration, transparent, media, onProgress, signal } = options;
  const size = targetSize(project, width);
  const frameCount = Math.max(1, Math.min(300, Math.round(duration * fps)));
  const encoder = new GifEncoder({
    width: size.width,
    height: size.height,
    transparent: Boolean(transparent),
    /* Netscape loop count 0 means repeat forever in every major viewer. */
    loop: 0
  });
  const clone = {
    ...project,
    background: transparent ? { ...project.background, type: 'transparent' } : project.background
  };

  for (let index = 0; index < frameCount; index += 1) {
    if (signal && signal.cancelled) throw new ExportCancelled();
    const time = index / fps;
    await prepareExportFrame(clone, media, time);
    const full = renderFullCanvas(clone, time, media);
    const small = scaledCanvas(full, size.width, size.height);
    const imageData = small.getContext('2d').getImageData(0, 0, size.width, size.height);
    encoder.addFrame(imageData, 100 / fps);
    if (onProgress) onProgress((index + 1) / frameCount, 'Encoding GIF frame ' + (index + 1) + ' of ' + frameCount);
    await yieldToBrowser();
  }
  return encoder.finish();
}

export async function exportPngSequence(project, options = {}) {
  const { width, fps, duration, media, onProgress, signal } = options;
  const size = targetSize(project, width);
  const frameCount = Math.max(1, Math.min(300, Math.round(duration * fps)));
  const zip = new ZipWriter();
  const pad = String(frameCount).length;
  const base = safeName(project.name);

  for (let index = 0; index < frameCount; index += 1) {
    if (signal && signal.cancelled) throw new ExportCancelled();
    const time = index / fps;
    await prepareExportFrame(project, media, time);
    const full = renderFullCanvas(project, time, media);
    const small = scaledCanvas(full, size.width, size.height);
    const blob = await new Promise((resolve, reject) => {
      small.toBlob((value) => {
        if (value) resolve(value);
        else reject(new Error('The browser could not create a PNG frame.'));
      }, 'image/png');
    });
    const buffer = new Uint8Array(await blob.arrayBuffer());
    zip.addFile(base + '-' + String(index + 1).padStart(pad, '0') + '.png', buffer);
    if (onProgress) onProgress((index + 1) / frameCount, 'Rendering PNG frame ' + (index + 1) + ' of ' + frameCount);
    await yieldToBrowser();
  }
  return zip.finish();
}

export async function exportVideo(project, options = {}) {
  const { format, width, fps, duration, media, onProgress, signal } = options;
  if (!hasWebCodecs()) {
    throw new Error('This browser does not expose the WebCodecs encoder. Export GIF, PNG or a PNG sequence instead.');
  }

  const MB = await loadMediabunny();
  const size = videoSize(project, width);
  const codec = format === 'mp4' ? 'avc' : 'vp9';
  const codecLabel = format === 'mp4' ? 'H.264' : 'VP9';
  const encodable = await MB.canEncodeVideo(codec, size).catch(() => false);
  if (!encodable) {
    throw new Error(
      format === 'mp4'
        ? 'This browser cannot encode H.264 MP4 at ' + size.width + ' x ' + size.height + '. Export WebM, GIF or a PNG sequence instead.'
        : 'This browser cannot encode VP9 WebM at ' + size.width + ' x ' + size.height + '. Try a smaller resolution or another browser.'
    );
  }

  const target = new MB.BufferTarget();
  const outputFormat = format === 'mp4' ? new MB.Mp4OutputFormat() : new MB.WebMOutputFormat();
  const output = new MB.Output({ format: outputFormat, target });

  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('The browser could not create the export canvas.');

  const bitrate = Math.round(Math.max(1200000, Math.min(24000000, size.width * size.height * fps * 0.09)));
  const source = new MB.CanvasSource(canvas, {
    codec,
    quality: new MB.Quality({ bitrate }),
    keyFrameInterval: 2,
    latencyMode: 'quality'
  });
  output.addVideoTrack(source);

  /* Render at the project resolution once, then scale the finished frame onto
     the encoder canvas. This keeps type metrics identical to the preview. */
  const renderCanvas = document.createElement('canvas');
  renderCanvas.width = project.width;
  renderCanvas.height = project.height;
  const renderCtx = renderCanvas.getContext('2d', { alpha: true });

  const totalFrames = Math.max(1, Math.round(fps * duration));
  try {
    await output.start();
    for (let frame = 0; frame < totalFrames; frame += 1) {
      if (signal && signal.cancelled) throw new ExportCancelled();
      const time = Math.min(duration, frame / fps);
      const length = Math.max(0.0005, Math.min(1 / fps, duration - time));
      await prepareExportFrame(project, media, time);
      renderCtx.clearRect(0, 0, renderCanvas.width, renderCanvas.height);
      renderProject(renderCtx, project, time, { media });
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, size.width, size.height);
      ctx.drawImage(renderCanvas, 0, 0, size.width, size.height);
      await source.add(time, length);
      if (onProgress) {
        onProgress(
          (frame + 1) / totalFrames,
          'Encoding ' + format.toUpperCase() + ' frame ' + (frame + 1) + ' of ' + totalFrames
        );
      }
      if (frame % 12 === 0) await yieldToBrowser();
    }
    await output.finalize();
  } catch (error) {
    try {
      await output.cancel();
    } catch (cancelError) {
      /* The output may already be finalized. */
    }
    if (error instanceof ExportCancelled || (signal && signal.cancelled)) throw new ExportCancelled();
    throw error;
  }

  const buffer = target.buffer;
  if (!buffer || buffer.byteLength < 512) {
    throw new Error('The ' + codecLabel + ' encoder did not produce a valid video file.');
  }
  return new Blob([buffer], { type: format === 'mp4' ? 'video/mp4' : 'video/webm' });
}

export function estimateBytes(format, width, height, fps, duration, textLength) {
  const frames = Math.max(1, Math.round(fps * duration));
  switch (format) {
    case 'gif':
      return Math.round(width * height * frames * 0.028);
    case 'webm':
      return Math.round((3.2 * 1000 * 1000 * duration) / 8);
    case 'mp4':
      return Math.round((4.5 * 1000 * 1000 * duration) / 8);
    case 'png':
      return Math.round(width * height * 0.34);
    case 'zip':
      return Math.round(width * height * 0.34 * frames);
    case 'svg':
      return Math.round(1800 + (textLength || 12) * 140);
    default:
      return 0;
  }
}

export function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}
