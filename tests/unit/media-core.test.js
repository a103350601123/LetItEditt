import { describe, expect, it } from 'vitest';
import {
  MEDIA_LIMITS,
  MP3_BITRATE_OPTIONS,
  GIF_FPS_OPTIONS,
  GIF_WIDTH_OPTIONS,
  AUDIO_EXTRACT_EXTENSIONS,
  PLATFORM_TARGET_PRESETS,
  LIMITS_NOTE,
  planTargetEncode,
  gifPlan,
  validateTrimRange,
  formatPairNote,
  normalizeGain,
  rmsDbfs,
  peakDbfs,
  estimateMp3Bytes,
  extensionOf,
  outputBaseName,
  formatClock
} from '../../js/media-tools/media-core.js';

describe('presets and limits note', () => {
  it('offers the 8/10/16/25/50 MB planning targets with cautious labels', () => {
    expect(PLATFORM_TARGET_PRESETS.map((p) => p.targetMB)).toEqual([8, 10, 16, 25, 50]);
    const labels = PLATFORM_TARGET_PRESETS.map((p) => p.label).join(' ');
    expect(labels).toMatch(/WhatsApp-size target/);
    expect(labels).toMatch(/Discord-size target \(commonly requested\)/);
    expect(labels).toMatch(/email-safe/);
    /* Labels must never present a cap as a guaranteed fact. */
    expect(labels).not.toMatch(/limit is|maximum is|guaranteed/i);
  });

  it('date-stamps the limits note and tells users to verify in the app', () => {
    expect(LIMITS_NOTE).toMatch(/checked Dec 2026/);
    expect(LIMITS_NOTE).toMatch(/platform limits change/);
    expect(LIMITS_NOTE).toMatch(/verify .* in the app/);
    expect(LIMITS_NOTE).toMatch(/custom target .* overrides/);
  });

  it('exposes the tool option sets and caps', () => {
    expect(MP3_BITRATE_OPTIONS).toEqual([64, 96, 128, 192, 256, 320]);
    expect(GIF_FPS_OPTIONS).toEqual([5, 10, 12, 15, 20]);
    expect(GIF_WIDTH_OPTIONS).toEqual([240, 320, 480, 640, 720]);
    expect(AUDIO_EXTRACT_EXTENSIONS).toEqual(['mp4', 'm4v', 'mov', 'webm', 'mkv']);
    expect(MEDIA_LIMITS.maxFileBytes).toBe(500 * 1000 * 1000);
    expect(MEDIA_LIMITS.maxDurationSec).toBe(7200);
    expect(MEDIA_LIMITS.gifMaxDurationSec).toBe(15);
  });
});

describe('planTargetEncode', () => {
  it('budgets video bitrate after audio, with safety headroom', () => {
    const plan = planTargetEncode({
      durationSec: 60, targetMB: 16, audioKbps: 128,
      srcWidth: 1920, srcHeight: 1080, srcFps: 30
    });
    expect(plan.valid).toBe(true);
    expect(plan.safetyFactor).toBe(0.92);
    expect(plan.targetBytes).toBe(16_000_000);
    expect(plan.usableBytes).toBe(14_720_000);
    expect(plan.audioBits).toBe(128_000 * 60);
    /* (14.72 MB * 8 - audio bits) / 60 s */
    expect(plan.videoBitrate).toBe(Math.floor((14_720_000 * 8 - 128_000 * 60) / 60));
    expect(plan.estimatedMB).toBeLessThan(16);
    expect(plan.estimatedMB).toBeCloseTo(14.72, 1);
    expect(plan.limitsNote).toBe(LIMITS_NOTE);
  });

  it('steps resolution down when bits-per-pixel is too low at source size', () => {
    const plan = planTargetEncode({
      durationSec: 60, targetMB: 16, audioKbps: 128,
      srcWidth: 1920, srcHeight: 1080, srcFps: 30
    });
    expect(plan.bitsPerPixel).toBeLessThan(0.08);
    expect(plan.recommendedMaxHeight).toBeLessThan(1080);
    expect([2160, 1440, 1080, 720, 480, 360]).toContain(plan.recommendedMaxHeight);
    expect(plan.recommendedWidth % 2).toBe(0);
    expect(plan.warnings.join(' ')).toMatch(/cannot feed 1080p/);
  });

  it('keeps full resolution when the target is generous', () => {
    const plan = planTargetEncode({
      durationSec: 30, targetMB: 50, audioKbps: 192,
      srcWidth: 1920, srcHeight: 1080, srcFps: 30
    });
    expect(plan.valid).toBe(true);
    expect(plan.recommendedMaxHeight).toBe(1080);
    expect(plan.bitsPerPixel).toBeGreaterThan(0.08);
    expect(plan.fpsCap).toBe(30);
  });

  it('never recommends upscaling past the source height', () => {
    const plan = planTargetEncode({
      durationSec: 10, targetMB: 50, audioKbps: 128,
      srcWidth: 854, srcHeight: 480, srcFps: 30
    });
    expect(plan.recommendedMaxHeight).toBeLessThanOrEqual(480);
  });

  it('suggests an fps cap when the source is high-frame-rate and starved', () => {
    const plan = planTargetEncode({
      durationSec: 120, targetMB: 10, audioKbps: 96,
      srcWidth: 1920, srcHeight: 1080, srcFps: 60
    });
    expect(plan.valid).toBe(true);
    expect(plan.fpsCap).toBeLessThan(60);
    expect(plan.warnings.join(' ')).toMatch(/frame rate/);
  });

  it('rejects a target that audio alone fills', () => {
    const plan = planTargetEncode({
      durationSec: 3600, targetMB: 8, audioKbps: 320,
      srcWidth: 1280, srcHeight: 720, srcFps: 30
    });
    expect(plan.valid).toBe(false);
    expect(plan.warnings.join(' ')).toMatch(/Audio alone/);
  });

  it('rejects a target too small for watchable video', () => {
    const plan = planTargetEncode({
      durationSec: 600, targetMB: 8, audioKbps: 64,
      srcWidth: 1280, srcHeight: 720, srcFps: 30
    });
    expect(plan.valid).toBe(false);
    expect(plan.warnings.join(' ')).toMatch(/too small/);
  });

  it('rejects missing duration or target without throwing', () => {
    expect(planTargetEncode({ targetMB: 16 }).valid).toBe(false);
    expect(planTargetEncode({ durationSec: 60 }).valid).toBe(false);
    expect(planTargetEncode({}).warnings.length).toBeGreaterThan(0);
    expect(planTargetEncode().valid).toBe(false);
  });

  it('warns that unknown dimensions assume 16:9', () => {
    const plan = planTargetEncode({ durationSec: 60, targetMB: 25, audioKbps: 128 });
    expect(plan.valid).toBe(true);
    expect(plan.warnings.join(' ')).toMatch(/16:9/);
    expect(plan.recommendedHeight).toBeGreaterThan(0);
  });
});

describe('gifPlan', () => {
  it('plans frames, delay and even height preserving aspect', () => {
    const plan = gifPlan({ startSec: 2, durationSec: 3, fps: 10, width: 480, srcWidth: 1920, srcHeight: 1080 });
    expect(plan.valid).toBe(true);
    expect(plan.frameCount).toBe(30);
    expect(plan.delayCs).toBe(10);
    expect(plan.effectiveFps).toBe(10);
    expect(plan.width).toBe(480);
    expect(plan.height).toBe(270);
    expect(plan.estimatedBytes).toBeGreaterThan(0);
    expect(plan.estimateNote).toMatch(/Rough estimate/);
  });

  it('caps duration at 15s and clamps fps to 5-20, with warnings', () => {
    const plan = gifPlan({ durationSec: 60, fps: 30, width: 320, srcWidth: 1280, srcHeight: 720 });
    expect(plan.durationSec).toBe(15);
    expect(plan.fps).toBe(20);
    expect(plan.frameCount).toBe(300);
    expect(plan.warnings.join(' ')).toMatch(/capped at 15/);
    expect(plan.warnings.join(' ')).toMatch(/clamped/);
    const slow = gifPlan({ durationSec: 2, fps: 1, width: 320, srcWidth: 1280, srcHeight: 720 });
    expect(slow.fps).toBe(5);
  });

  it('rounds height to an even number for odd aspect ratios', () => {
    const plan = gifPlan({ durationSec: 2, fps: 12, width: 320, srcWidth: 1000, srcHeight: 563 });
    expect(plan.height % 2).toBe(0);
    expect(plan.height).toBe(180);
    expect(plan.delayCs).toBe(8); /* 100/12 = 8.33 -> 8cs */
    expect(plan.effectiveFps).toBe(12.5);
  });

  it('warns on upscaling and on very large rough estimates', () => {
    const up = gifPlan({ durationSec: 2, fps: 10, width: 720, srcWidth: 640, srcHeight: 360 });
    expect(up.warnings.join(' ')).toMatch(/upscaling/);
    const big = gifPlan({ durationSec: 15, fps: 20, width: 720, srcWidth: 1920, srcHeight: 1080 });
    expect(big.estimatedBytes).toBeGreaterThan(10_000_000);
    expect(big.warnings.join(' ')).toMatch(/over 10 MB/);
  });

  it('is invalid with no duration', () => {
    expect(gifPlan({ durationSec: 0, fps: 10, width: 320 }).valid).toBe(false);
    expect(gifPlan({}).valid).toBe(false);
  });
});

describe('validateTrimRange', () => {
  it('defaults empty start to 0 and empty end to the duration', () => {
    expect(validateTrimRange('', '', 60)).toMatchObject({ valid: true, startSec: 0, endSec: 60, durationSec: 60 });
    expect(validateTrimRange(null, undefined, 60).valid).toBe(true);
    expect(validateTrimRange(5, 15, 60)).toMatchObject({ valid: true, startSec: 5, endSec: 15, durationSec: 10 });
    expect(validateTrimRange('2.5', '7.5', 60).durationSec).toBe(5);
  });

  it('clamps an end past the duration with a warning', () => {
    const result = validateTrimRange(50, 999, 60);
    expect(result.valid).toBe(true);
    expect(result.endSec).toBe(60);
    expect(result.warnings.join(' ')).toMatch(/clamped/);
  });

  it('rejects negative, inverted and out-of-range trims', () => {
    expect(validateTrimRange(-1, 10, 60).valid).toBe(false);
    expect(validateTrimRange(10, 10, 60).valid).toBe(false);
    expect(validateTrimRange(20, 10, 60).error).toMatch(/after trim start/);
    expect(validateTrimRange(60, 61, 60).valid).toBe(false);
    expect(validateTrimRange('abc', 10, 60).valid).toBe(false);
    expect(validateTrimRange(0, 10, 0).valid).toBe(false);
  });
});

describe('formatPairNote', () => {
  it('is honest about lossy-to-lossy transcoding', () => {
    expect(formatPairNote('m4a', 'mp3')).toMatch(/lossy-to-lossy/);
    expect(formatPairNote('opus', 'mp3')).toMatch(/cannot improve/);
    expect(formatPairNote('ogg', 'm4a')).toMatch(/cannot improve/);
    expect(formatPairNote('mp3', 'opus')).toMatch(/cannot improve/);
  });

  it('explains lossless wrappers do not restore quality', () => {
    expect(formatPairNote('mp3', 'wav')).toMatch(/cannot restore/);
    expect(formatPairNote('m4a', 'flac')).toMatch(/cannot restore/);
    expect(formatPairNote('flac', 'wav')).toMatch(/lossless decode/);
    expect(formatPairNote('wav', 'flac')).toMatch(/lossless compression/);
    expect(formatPairNote('wav', 'mp3')).toMatch(/lossy/);
  });

  it('handles same-format and unknown pairs', () => {
    expect(formatPairNote('mp3', 'mp3')).toMatch(/Already MP3/);
    expect(formatPairNote('.MP4', 'mp3')).toMatch(/MP3/);
    expect(formatPairNote('', '')).toBe('');
    expect(formatPairNote('xyz', 'abc')).toMatch(/never adds quality/);
  });
});

describe('rmsDbfs / peakDbfs', () => {
  it('measures a full-scale sine near -3 dBFS RMS, 0 dBFS peak', () => {
    const samples = new Float32Array(4800);
    for (let i = 0; i < samples.length; i += 1) {
      samples[i] = Math.sin((2 * Math.PI * i) / 48);
    }
    expect(rmsDbfs([samples])).toBeCloseTo(-3.01, 1);
    expect(peakDbfs([samples])).toBeCloseTo(0, 1);
  });

  it('combines channels and accepts a bare typed array', () => {
    const loud = new Float32Array([0.5, -0.5, 0.5, -0.5]);
    const quiet = new Float32Array([0, 0, 0, 0]);
    /* mean square = (4 * 0.25) / 8 = 0.125 -> -9.03 dBFS */
    expect(rmsDbfs([loud, quiet])).toBeCloseTo(-9.03, 1);
    expect(peakDbfs([loud, quiet])).toBeCloseTo(-6.02, 1);
    expect(rmsDbfs(loud)).toBeCloseTo(-6.02, 1);
  });

  it('returns -Infinity for silence and empty input', () => {
    expect(rmsDbfs([new Float32Array(100)])).toBe(-Infinity);
    expect(peakDbfs([new Float32Array(100)])).toBe(-Infinity);
    expect(rmsDbfs([])).toBe(-Infinity);
    expect(peakDbfs(null)).toBe(-Infinity);
  });
});

describe('normalizeGain', () => {
  it('reaches the RMS target when peak headroom allows', () => {
    const result = normalizeGain({ rmsDbfs: -26, peakDbfs: -12, targetRmsDbfs: -16, ceilingDbfs: -1 });
    expect(result.gainDb).toBe(10);
    expect(result.gainLinear).toBeCloseTo(Math.pow(10, 0.5), 6);
    expect(result.limitedByPeak).toBe(false);
    expect(result.resultingRmsDbfs).toBe(-16);
    expect(result.resultingPeakDbfs).toBe(-2);
  });

  it('lets the peak ceiling win over the RMS target', () => {
    const result = normalizeGain({ rmsDbfs: -26, peakDbfs: -3, targetRmsDbfs: -16, ceilingDbfs: -1 });
    expect(result.gainDb).toBe(2);
    expect(result.limitedByPeak).toBe(true);
    expect(result.resultingPeakDbfs).toBe(-1);
    expect(result.resultingRmsDbfs).toBeLessThan(-16);
  });

  it('can turn loud audio down and caps extreme gain', () => {
    const down = normalizeGain({ rmsDbfs: -10, peakDbfs: -0.5, targetRmsDbfs: -16, ceilingDbfs: -1 });
    expect(down.gainDb).toBe(-6);
    expect(down.limitedByPeak).toBe(false);
    const capped = normalizeGain({ rmsDbfs: -60, peakDbfs: -40, targetRmsDbfs: -16, ceilingDbfs: -1 });
    expect(capped.gainDb).toBe(24);
    expect(capped.limitedByMaxGain).toBe(true);
  });

  it('applies no gain to silence', () => {
    const result = normalizeGain({ rmsDbfs: -Infinity, peakDbfs: -Infinity });
    expect(result.gainDb).toBe(0);
    expect(result.gainLinear).toBe(1);
    expect(result.note).toMatch(/silent/);
  });
});

describe('estimateMp3Bytes and naming helpers', () => {
  it('estimates constant-bitrate MP3 size', () => {
    expect(estimateMp3Bytes(60, 128)).toBe(960_000);
    expect(estimateMp3Bytes(180, 320)).toBe(7_200_000);
    expect(estimateMp3Bytes(0, 128)).toBe(0);
    expect(estimateMp3Bytes(60, 0)).toBe(0);
  });

  it('extracts extensions and builds safe output names', () => {
    expect(extensionOf('Clip.MP4')).toBe('mp4');
    expect(extensionOf('no-extension')).toBe('');
    expect(outputBaseName('My Video (final).mp4')).toBe('My Video (final)');
    expect(outputBaseName('a/b:c?.mov')).toBe('a-b-c-');
    expect(outputBaseName('.mp4')).toBe('audio');
    expect(outputBaseName('', 'gif')).toBe('gif');
  });

  it('formats clocks as m:ss.s', () => {
    expect(formatClock(0)).toBe('0:00.0');
    expect(formatClock(65.25)).toBe('1:05.3');
    expect(formatClock(600)).toBe('10:00.0');
    expect(formatClock(-5)).toBe('0:00.0');
  });
});
