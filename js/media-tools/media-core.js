/* Pure logic for the LetitEdit media toolkit (Group 4).
 * No DOM, no libraries: unit-tested in Node, shared by the MP4-to-MP3 and
 * Video-to-GIF pages, and reusable by the video compressor / audio tools
 * for target-size planning.
 *
 * Honesty rules baked in here:
 * - Platform size presets are *targets people commonly request*, never
 *   guaranteed platform caps (see LIMITS_NOTE).
 * - Size estimates are labelled as estimates; encoders vary.
 * - 1 MB = 1,000,000 bytes in target planning, matching how upload
 *   limits are usually stated. */

export const MEDIA_LIMITS = {
  /* MP4-to-MP3 caps: decoding a whole soundtrack into memory is the
   * constraint, so file size and duration are both bounded. */
  maxFileBytes: 500 * 1000 * 1000,
  maxDurationSec: 2 * 60 * 60,
  gifMaxDurationSec: 15,
  gifMinFps: 5,
  gifMaxFps: 20
};

export const MP3_BITRATE_OPTIONS = [64, 96, 128, 192, 256, 320];
export const GIF_FPS_OPTIONS = [5, 10, 12, 15, 20];
export const GIF_WIDTH_OPTIONS = [240, 320, 480, 640, 720];

/* Container extensions accepted by the MP4-to-MP3 extractor. Acceptance
 * here only means "worth inspecting"; whether the audio inside can be
 * decoded still depends on the browser and the codec in the file. */
export const AUDIO_EXTRACT_EXTENSIONS = ['mp4', 'm4v', 'mov', 'webm', 'mkv'];

/* Target sizes people commonly ask for when a chat app, mail provider or
 * form rejects a video. These are planning targets, NOT guaranteed
 * platform limits: limits differ by account, plan, region and app
 * version, and they change without notice. */
export const PLATFORM_TARGET_PRESETS = [
  { id: 'target-8mb', targetMB: 8, label: '8 MB — small attachment target' },
  { id: 'target-10mb', targetMB: 10, label: '10 MB — email-safe target' },
  { id: 'target-16mb', targetMB: 16, label: '16 MB — WhatsApp-size target' },
  { id: 'target-25mb', targetMB: 25, label: '25 MB — Discord-size target (commonly requested)' },
  { id: 'target-50mb', targetMB: 50, label: '50 MB — larger share target' }
];

export const LIMITS_NOTE =
  'Size presets are planning targets, checked Dec 2026; platform limits ' +
  'change and vary by account and app version — verify the current limit ' +
  'in the app you are sending to. A custom target always overrides a preset.';

const HEIGHT_TIERS = [2160, 1440, 1080, 720, 480, 360];
/* Below roughly 0.08 bits per pixel per frame, H.264-style encoding of
 * typical camera footage starts to look visibly starved (blocking,
 * smearing). It is a planning heuristic, not a quality guarantee. */
const MIN_BITS_PER_PIXEL = 0.08;
const MIN_VIDEO_BITRATE = 100000; /* bps; below this, motion video is unusable */

function num(value, fallback = NaN) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function even(value) {
  return Math.max(2, Math.round(value / 2) * 2);
}

/* Plan an encode that fits a target file size.
 *
 *   planTargetEncode({ durationSec, targetMB, audioKbps,
 *                      srcWidth, srcHeight, srcFps, safetyFactor })
 *
 * A safety factor (default 0.92) reserves headroom for container
 * overhead and encoder rate-control overshoot, so the estimated size
 * lands under the target instead of exactly on it. Audio bits are
 * subtracted first; what remains is the video bitrate budget.
 * bitsPerPixel judges whether that budget can feed the source
 * resolution; if not, recommendedMaxHeight steps down the standard
 * tiers (2160/1440/1080/720/480/360) until it can. */
export function planTargetEncode(options = {}) {
  const durationSec = num(options.durationSec);
  const targetMB = num(options.targetMB);
  const audioKbps = Math.max(0, num(options.audioKbps, 128));
  const srcWidth = num(options.srcWidth, 0);
  const srcHeight = num(options.srcHeight, 0);
  const srcFps = Math.min(120, Math.max(1, num(options.srcFps, 30)));
  const safetyFactor = Math.min(1, Math.max(0.5, num(options.safetyFactor, 0.92)));
  const warnings = [];

  const base = {
    valid: false,
    durationSec: Number.isFinite(durationSec) ? durationSec : 0,
    targetMB: Number.isFinite(targetMB) ? targetMB : 0,
    audioKbps,
    safetyFactor,
    targetBytes: 0,
    usableBytes: 0,
    audioBits: 0,
    audioBytes: 0,
    videoBitrate: 0,
    videoKbps: 0,
    totalBitrate: 0,
    estimatedBytes: 0,
    estimatedMB: 0,
    bitsPerPixel: 0,
    recommendedMaxHeight: null,
    recommendedWidth: null,
    recommendedHeight: null,
    fpsCap: srcFps,
    warnings,
    limitsNote: LIMITS_NOTE
  };

  if (!(durationSec > 0)) {
    warnings.push('Duration is unknown or zero, so a target-size plan cannot be calculated yet.');
    return base;
  }
  if (!(targetMB > 0)) {
    warnings.push('Enter a target size in MB greater than zero.');
    return base;
  }

  const targetBytes = Math.round(targetMB * 1000 * 1000);
  const usableBytes = Math.floor(targetBytes * safetyFactor);
  const audioBits = Math.round(audioKbps * 1000 * durationSec);
  const audioBytes = Math.ceil(audioBits / 8);
  const videoBitrate = Math.floor((usableBytes * 8 - audioBits) / durationSec);

  Object.assign(base, {
    targetBytes,
    usableBytes,
    audioBits,
    audioBytes,
    videoBitrate: Math.max(0, videoBitrate),
    videoKbps: Math.max(0, Math.round(videoBitrate / 1000)),
    totalBitrate: Math.max(0, videoBitrate) + audioKbps * 1000
  });

  if (audioBits >= usableBytes * 8) {
    warnings.push(
      `Audio alone at ${audioKbps} kbps needs about ${(audioBytes / 1e6).toFixed(1)} MB, ` +
      `which already fills the ${targetMB} MB target. Lower the audio bitrate, ` +
      'shorten the clip, or raise the target.');
    return base;
  }
  if (videoBitrate < MIN_VIDEO_BITRATE) {
    warnings.push(
      `That target leaves under ${MIN_VIDEO_BITRATE / 1000} kbps for video over ` +
      `${Math.round(durationSec)}s — too small for watchable motion video. ` +
      'Trim the clip, drop the audio bitrate, or raise the target size.');
    return base;
  }

  base.valid = true;
  base.estimatedBytes = Math.round(((videoBitrate + audioKbps * 1000) * durationSec) / 8);
  base.estimatedMB = base.estimatedBytes / 1e6;

  if (videoBitrate < 300000) {
    warnings.push('Video bitrate is very low: expect visible blocking and soft detail, ' +
      'especially with fast motion. A shorter clip or a larger target will look much better.');
  }

  const aspect = srcWidth > 0 && srcHeight > 0 ? srcWidth / srcHeight : 16 / 9;
  if (!(srcWidth > 0 && srcHeight > 0)) {
    warnings.push('Source dimensions are unknown, so the resolution recommendation assumes 16:9.');
  }
  const sourcePixels = srcWidth > 0 && srcHeight > 0
    ? srcWidth * srcHeight
    : Math.round(1080 * aspect) * 1080;
  base.bitsPerPixel = videoBitrate / (sourcePixels * srcFps);

  /* Largest tier at or below the source height whose pixel count the
   * bitrate can feed; never recommend upscaling past the source. */
  const ceiling = srcHeight > 0 ? srcHeight : 2160;
  let chosen = null;
  for (const tier of HEIGHT_TIERS) {
    if (tier > ceiling) continue;
    const width = even(tier * aspect);
    const bpp = videoBitrate / (width * tier * srcFps);
    if (bpp >= MIN_BITS_PER_PIXEL) { chosen = { width, height: tier, bpp }; break; }
  }
  if (!chosen) {
    const height = Math.min(360, even(ceiling));
    chosen = { width: even(height * aspect), height, bpp: videoBitrate / (even(height * aspect) * height * srcFps) };
    warnings.push('Even 360p is bitrate-starved at this target; expect heavy compression artefacts. ' +
      'Trimming the clip helps more than any setting.');
  }
  base.recommendedMaxHeight = chosen.height;
  base.recommendedWidth = chosen.width;
  base.recommendedHeight = chosen.height;

  if (srcHeight > 0 && chosen.height < srcHeight) {
    warnings.push(
      `At this target the bitrate cannot feed ${Math.round(srcHeight)}p well ` +
      `(${base.bitsPerPixel.toFixed(3)} bits per pixel). Encoding at ${chosen.height}p ` +
      'will usually look cleaner than starving the full resolution.');
  }

  if (base.bitsPerPixel < 0.05) base.fpsCap = Math.min(srcFps, 24);
  else if (base.bitsPerPixel < 0.1) base.fpsCap = Math.min(srcFps, 30);
  if (base.fpsCap < srcFps) {
    warnings.push(`Capping frame rate at ${base.fpsCap} fps (from ${Math.round(srcFps)}) ` +
      'gives each frame more bits at this target.');
  }

  return base;
}

/* Plan a GIF export: clamp duration/fps to what GIF handles sanely,
 * derive frame count and per-frame delay, keep aspect with an even
 * height, and give a deliberately rough size estimate.
 * GIF delays are stored in centiseconds, so the effective frame rate
 * (100 / delayCs) can differ slightly from the requested fps. */
export function gifPlan(options = {}) {
  const startSec = Math.max(0, num(options.startSec, 0));
  const requestedDuration = num(options.durationSec, 0);
  const requestedFps = num(options.fps, 12);
  const srcWidth = num(options.srcWidth, 0);
  const srcHeight = num(options.srcHeight, 0);
  const warnings = [];

  const durationSec = Math.min(MEDIA_LIMITS.gifMaxDurationSec, Math.max(0, requestedDuration));
  if (requestedDuration > MEDIA_LIMITS.gifMaxDurationSec) {
    warnings.push(`GIF duration is capped at ${MEDIA_LIMITS.gifMaxDurationSec} seconds here; ` +
      'longer clips make very large GIFs. Trim a shorter moment, or use video instead.');
  }
  if (!(requestedDuration > 0)) {
    warnings.push('Choose a GIF duration greater than zero seconds.');
  }

  const fps = Math.min(MEDIA_LIMITS.gifMaxFps, Math.max(MEDIA_LIMITS.gifMinFps, requestedFps));
  if (fps !== requestedFps) {
    warnings.push(`Frame rate is clamped to ${MEDIA_LIMITS.gifMinFps}–${MEDIA_LIMITS.gifMaxFps} fps for GIF; ` +
      `using ${fps} fps.`);
  }

  let width = Math.round(num(options.width, 480));
  width = Math.min(720, Math.max(120, width));
  if (srcWidth > 0 && width > srcWidth) {
    warnings.push(`Output width ${width}px is wider than the source (${Math.round(srcWidth)}px); ` +
      'upscaling adds file size without adding detail.');
  }
  const height = srcWidth > 0 && srcHeight > 0
    ? even((width * srcHeight) / srcWidth)
    : even((width * 9) / 16);
  if (!(srcWidth > 0 && srcHeight > 0)) {
    warnings.push('Source dimensions are unknown, so height assumes 16:9 until the video loads.');
  }

  const frameCount = Math.max(1, Math.round(durationSec * fps));
  const delayCs = Math.max(2, Math.round(100 / fps));
  const effectiveFps = 100 / delayCs;

  /* Heuristic only: palette-quantised photo frames typically land near
   * 0.1–0.3 bytes/pixel after LZW depending on motion and detail. */
  const estimatedBytes = Math.round(frameCount * width * height * 0.15);
  if (estimatedBytes > 10 * 1000 * 1000) {
    warnings.push('Rough estimate is over 10 MB. Reducing width, fps or duration shrinks GIFs fastest; ' +
      'many chat apps also recompress or reject large GIFs (verify the current limit in the app).');
  }

  return {
    valid: durationSec > 0,
    startSec,
    requestedDurationSec: requestedDuration,
    durationSec,
    fps,
    effectiveFps,
    width,
    height,
    frameCount,
    delayCs,
    estimatedBytes,
    estimatedMB: estimatedBytes / 1e6,
    estimateNote: 'Rough estimate only — actual GIF size depends on motion, detail and colours in the frames.',
    warnings
  };
}

/* Validate an optional trim range against a known duration.
 * Empty start means 0; empty end means "to the end". An end past the
 * duration is clamped with a warning rather than failing the job. */
export function validateTrimRange(start, end, duration) {
  const warnings = [];
  const dur = num(duration);
  if (!(dur > 0)) {
    return { valid: false, startSec: 0, endSec: 0, durationSec: 0, error: 'Duration is unknown, so a trim range cannot be checked yet.', warnings };
  }
  const startSec = start === '' || start === null || start === undefined ? 0 : num(start);
  let endSec = end === '' || end === null || end === undefined ? dur : num(end);
  if (!Number.isFinite(startSec) || !Number.isFinite(endSec)) {
    return { valid: false, startSec: 0, endSec: dur, durationSec: dur, error: 'Trim times must be numbers of seconds (for example 12.5).', warnings };
  }
  if (startSec < 0) {
    return { valid: false, startSec, endSec, durationSec: 0, error: 'Trim start cannot be negative.', warnings };
  }
  if (startSec >= dur) {
    return { valid: false, startSec, endSec, durationSec: 0, error: `Trim start (${startSec}s) is at or past the end of the file (${dur.toFixed(1)}s).`, warnings };
  }
  if (endSec > dur) {
    warnings.push(`Trim end was past the file duration and has been clamped to ${dur.toFixed(1)}s.`);
    endSec = dur;
  }
  if (endSec <= startSec) {
    return { valid: false, startSec, endSec, durationSec: 0, error: 'Trim end must be after trim start.', warnings };
  }
  return { valid: true, startSec, endSec, durationSec: endSec - startSec, error: null, warnings };
}

const LOSSLESS = new Set(['wav', 'flac', 'aiff', 'aif']);
const LOSSY = new Set(['mp3', 'm4a', 'aac', 'opus', 'ogg', 'wma']);

/* Honest one-line note for an input -> output format pair.
 * Core truth: converting never restores quality that a lossy source
 * already discarded, and lossless wrappers around lossy audio only
 * make files bigger. */
export function formatPairNote(inputExt, outputFormat) {
  const input = String(inputExt || '').toLowerCase().replace(/^\./, '');
  const output = String(outputFormat || '').toLowerCase().replace(/^\./, '');
  if (!output) return '';
  if (input && input === output) {
    return `Already ${output.toUpperCase()}: re-encoding cannot add quality` +
      (LOSSY.has(output) ? ' and may lose a little more. Only re-encode to change bitrate or trim.' : '.');
  }
  if (output === 'mp3') {
    if (LOSSLESS.has(input)) return 'MP3 is lossy: much smaller than the lossless source, with some detail discarded. 192 kbps or higher keeps music sounding close to the original for most listeners.';
    if (LOSSY.has(input)) return `Converting ${input.toUpperCase()} to MP3 is lossy-to-lossy transcoding: quality cannot improve on the source and may drop slightly. Choose it for compatibility, not quality.`;
    return 'MP3 plays almost everywhere. It is lossy, so pick 192 kbps or higher for music.';
  }
  if (output === 'wav') {
    if (input === 'flac') return 'WAV from FLAC is a lossless decode: identical audio, larger file, maximum compatibility.';
    if (LOSSY.has(input)) return `WAV cannot restore detail ${input.toUpperCase()} already discarded; the file just gets much bigger. Choose WAV only if your editor or device demands it.`;
    return 'WAV is uncompressed PCM: large files, maximum compatibility with editors.';
  }
  if (output === 'flac') {
    if (input === 'wav') return 'FLAC from WAV is lossless compression: identical audio, typically a smaller file.';
    if (LOSSY.has(input)) return `FLAC preserves the decoded ${input.toUpperCase()} exactly but cannot restore discarded detail, and the file will be far larger than the source.`;
    return 'FLAC is lossless: identical audio to the decoded source, larger than MP3/M4A.';
  }
  if (output === 'm4a' || output === 'aac') {
    if (LOSSY.has(input)) return `M4A (AAC) is lossy; converting from ${input.toUpperCase()} cannot improve quality. It suits Apple devices and smaller files at the same bitrate.`;
    return 'M4A (AAC) is lossy but efficient, and plays natively on Apple devices. Encoding depends on browser AAC support.';
  }
  if (output === 'opus' || output === 'ogg') {
    if (LOSSY.has(input)) return `Opus is lossy and efficient, but converting from ${input.toUpperCase()} cannot improve quality, and some players still cannot open it.`;
    return 'Opus is a modern lossy codec: small files, but check your player supports it before choosing it over MP3.';
  }
  return 'Converting changes the container/codec; it never adds quality the source does not have.';
}

/* RMS level in dBFS across all samples of all channels.
 * channels: array of Float32Array (a single typed array also works).
 * Silence (or no samples) returns -Infinity. */
export function rmsDbfs(channels) {
  const list = normaliseChannels(channels);
  let sum = 0;
  let count = 0;
  for (const channel of list) {
    for (let i = 0; i < channel.length; i += 1) {
      const sample = channel[i];
      if (Number.isFinite(sample)) { sum += sample * sample; count += 1; }
    }
  }
  if (!count || sum <= 0) return -Infinity;
  return 10 * Math.log10(sum / count);
}

/* Peak level in dBFS across all channels. Silence returns -Infinity. */
export function peakDbfs(channels) {
  const list = normaliseChannels(channels);
  let peak = 0;
  for (const channel of list) {
    for (let i = 0; i < channel.length; i += 1) {
      const abs = Math.abs(channel[i]);
      if (Number.isFinite(abs) && abs > peak) peak = abs;
    }
  }
  if (peak <= 0) return -Infinity;
  return 20 * Math.log10(peak);
}

function normaliseChannels(channels) {
  if (!channels) return [];
  if (ArrayBuffer.isView(channels) || Array.isArray(channels) && typeof channels[0] === 'number') {
    return [channels];
  }
  return Array.from(channels).filter((c) => c && typeof c.length === 'number');
}

/* Gain needed to hit a target RMS level without breaching a peak
 * ceiling. limitedByPeak tells the caller the ceiling, not the RMS
 * target, decided the gain — so the result will sit below target. */
export function normalizeGain(options = {}) {
  const rms = num(options.rmsDbfs, -Infinity);
  const peak = num(options.peakDbfs, -Infinity);
  const targetRmsDbfs = num(options.targetRmsDbfs, -16);
  const ceilingDbfs = num(options.ceilingDbfs, -1);
  const maxGainDb = num(options.maxGainDb, 24);

  if (!Number.isFinite(rms)) {
    return {
      gainDb: 0, gainLinear: 1, limitedByPeak: false, limitedByMaxGain: false,
      targetRmsDbfs, ceilingDbfs,
      resultingRmsDbfs: rms, resultingPeakDbfs: peak,
      note: 'Audio is silent or unmeasured, so no gain was applied.'
    };
  }
  const desired = targetRmsDbfs - rms;
  const peakHeadroom = Number.isFinite(peak) ? ceilingDbfs - peak : Infinity;
  let gainDb = Math.min(desired, peakHeadroom, maxGainDb);
  const limitedByPeak = peakHeadroom < desired && peakHeadroom <= maxGainDb;
  const limitedByMaxGain = maxGainDb < desired && maxGainDb < peakHeadroom;
  if (!Number.isFinite(gainDb)) gainDb = 0;
  return {
    gainDb,
    gainLinear: Math.pow(10, gainDb / 20),
    limitedByPeak,
    limitedByMaxGain,
    targetRmsDbfs,
    ceilingDbfs,
    resultingRmsDbfs: rms + gainDb,
    resultingPeakDbfs: Number.isFinite(peak) ? peak + gainDb : peak,
    note: limitedByPeak
      ? 'Peak ceiling limited the gain, so loudness sits below the RMS target rather than clipping.'
      : limitedByMaxGain
        ? 'Gain was capped to avoid amplifying noise excessively.'
        : 'Gain reaches the RMS target without breaching the peak ceiling.'
  };
}

/* Constant-bitrate MP3 size estimate (excludes tags/metadata). */
export function estimateMp3Bytes(durationSec, kbps) {
  const duration = num(durationSec, 0);
  const rate = num(kbps, 0);
  if (!(duration > 0) || !(rate > 0)) return 0;
  return Math.round((duration * rate * 1000) / 8);
}

export function extensionOf(name) {
  const match = /\.([a-z0-9]+)$/i.exec(String(name || '').trim());
  return match ? match[1].toLowerCase() : '';
}

export function outputBaseName(name, fallback = 'audio') {
  const base = String(name || '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[\\/:*?\"<>|\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return base || fallback;
}

/* m:ss.s clock for durations and trim readouts. */
export function formatClock(seconds) {
  const total = Math.max(0, num(seconds, 0));
  const minutes = Math.floor(total / 60);
  const secs = total - minutes * 60;
  const secText = secs < 10 ? `0${secs.toFixed(1)}` : secs.toFixed(1);
  return `${minutes}:${secText}`;
}
