import { describe, expect, it } from 'vitest';
import {
  MAX_DURATION_SECONDS,
  MAX_FILE_BYTES,
  OUTPUT_RATE,
  browserSupport,
  clamp,
  downmixToMono,
  durationBucket,
  estimateEtaMs,
  formatBytes,
  formatDuration,
  formatEta,
  inputExtension,
  isSimdSupported,
  isSupportedInput,
  outputExtensionFor,
  outputFileName
} from '../../js/audio-enhancer.js';

function fakeFile(name, type = '') {
  return { name, type, size: 1024 };
}

describe('input format allowlist', () => {
  it('accepts WAV and MP3 names regardless of case', () => {
    expect(isSupportedInput(fakeFile('interview.wav', 'audio/wav'))).toBe(true);
    expect(isSupportedInput(fakeFile('voice.MP3', 'audio/mpeg'))).toBe(true);
    expect(isSupportedInput(fakeFile('mix.WaV', ''))).toBe(true);
  });

  it('accepts an extensionless file only with a WAV or MP3 MIME type', () => {
    expect(isSupportedInput(fakeFile('recording', 'audio/wav'))).toBe(true);
    expect(isSupportedInput(fakeFile('recording', 'audio/mpeg'))).toBe(true);
    expect(isSupportedInput(fakeFile('recording', 'audio/flac'))).toBe(false);
  });

  it('rejects every other format even when the browser could decode it', () => {
    for (const name of ['track.flac', 'track.m4a', 'track.ogg', 'track.opus', 'clip.webm', 'clip.mp4', 'noext']) {
      expect(isSupportedInput(fakeFile(name, 'audio/flac')), name).toBe(false);
    }
    expect(isSupportedInput(null)).toBe(false);
  });

  it('does not trust a WAV MIME type on a non-WAV extension', () => {
    expect(isSupportedInput(fakeFile('video.mp4', 'audio/wav'))).toBe(false);
  });

  it('reads the final extension only', () => {
    expect(inputExtension('my.recording.final.mp3')).toBe('mp3');
    expect(inputExtension('no-dot')).toBe('');
    expect(inputExtension('TRAILING.WAV')).toBe('wav');
  });
});

describe('output names', () => {
  it('strip the input extension and append -enhanced', () => {
    expect(outputFileName('interview.wav', 'wav')).toBe('interview-enhanced.wav');
    expect(outputFileName('voice memo.MP3', 'mp3')).toBe('voice memo-enhanced.mp3');
    expect(outputFileName('archive.tar.gz', 'wav')).toBe('archive.tar-enhanced.wav');
  });

  it('removes path and reserved characters while keeping readable words', () => {
    expect(outputFileName('C:\\Users\\me\\bad:name?.wav', 'wav')).toBe('bad-name-enhanced.wav');
    expect(outputFileName('  spaced   out  .wav', 'wav')).toBe('spaced out-enhanced.wav');
  });

  it('falls back safely and limits extremely long names', () => {
    expect(outputFileName('', 'wav')).toBe('recording-enhanced.wav');
    expect(outputFileName('...', 'mp3')).toBe('recording-enhanced.mp3');
    const long = outputFileName(`${'a'.repeat(300)}.wav`, 'wav');
    expect(long.length).toBeLessThanOrEqual(136);
    expect(long.endsWith('-enhanced.wav')).toBe(true);
  });

  it('only allows the two shipped extensions', () => {
    expect(outputExtensionFor('wav')).toBe('wav');
    expect(outputExtensionFor('mp3')).toBe('mp3');
    expect(outputExtensionFor('flac')).toBe('wav');
    expect(outputExtensionFor('')).toBe('wav');
  });
});

describe('display helpers', () => {
  it('formats bytes at readable boundaries', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1024 * 1024)).toBe('1.0 MB');
    expect(formatBytes(Number.NaN)).toBe('0 B');
  });

  it('formats durations as m:ss or h:mm:ss', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(9.9)).toBe('0:09');
    expect(formatDuration(61)).toBe('1:01');
    expect(formatDuration(3661)).toBe('1:01:01');
    expect(formatDuration(-4)).toBe('0:00');
  });

  it('turns an ETA into plain text', () => {
    expect(formatEta(null)).toBe('');
    expect(formatEta(0)).toBe('');
    expect(formatEta(500)).toBe('about 1s left');
    expect(formatEta(42_000)).toBe('about 42s left');
    expect(formatEta(120_000)).toBe('about 2 min left');
  });

  it('estimates remaining time only after real progress', () => {
    expect(estimateEtaMs(1000, 0)).toBeNull();
    expect(estimateEtaMs(1000, 0.01)).toBeNull();
    expect(estimateEtaMs(1000, 1)).toBeNull();
    expect(estimateEtaMs(1000, 0.5)).toBe(1000);
    expect(estimateEtaMs(4000, 0.25)).toBe(12_000);
  });

  it('buckets durations without exposing filenames or content', () => {
    expect(durationBucket(0)).toBe('unknown');
    expect(durationBucket(12)).toBe('under-30s');
    expect(durationBucket(45)).toBe('30s-2m');
    expect(durationBucket(180)).toBe('2m-5m');
    expect(durationBucket(420)).toBe('5m-10m');
    expect(durationBucket(601)).toBe('over-10m');
  });

  it('clamps numbers into a range', () => {
    expect(clamp(-1, 0, 1)).toBe(0);
    expect(clamp(0.5, 0, 1)).toBe(0.5);
    expect(clamp(9, 0, 1)).toBe(1);
  });
});

describe('mono downmix', () => {
  it('returns a single channel unchanged', () => {
    const mono = new Float32Array([0.1, -0.2]);
    expect(downmixToMono([mono])).toBe(mono);
  });

  it('averages stereo channels sample by sample', () => {
    const left = new Float32Array([0.4, -0.4, 1]);
    const right = new Float32Array([0.2, 0.4, -1]);
    const mixed = downmixToMono([left, right]);
    expect(mixed[0]).toBeCloseTo(0.3, 6);
    expect(mixed[1]).toBeCloseTo(0, 6);
    expect(mixed[2]).toBeCloseTo(0, 6);
  });

  it('treats invalid samples as silence instead of producing NaN', () => {
    const mixed = downmixToMono([
      new Float32Array([Number.NaN, 0.8]),
      new Float32Array([0.4, Number.POSITIVE_INFINITY])
    ]);
    expect(mixed[0]).toBeCloseTo(0.2, 6);
    expect(mixed[1]).toBeCloseTo(0.4, 6);
  });

  it('returns an empty array for no channels', () => {
    expect(downmixToMono([]).length).toBe(0);
    expect(downmixToMono(null).length).toBe(0);
  });
});

describe('platform facts', () => {
  it('exports the documented limits', () => {
    expect(MAX_FILE_BYTES).toBe(50 * 1024 * 1024);
    expect(MAX_DURATION_SECONDS).toBe(600);
    expect(OUTPUT_RATE).toBe(48000);
  });

  it('reports missing browser APIs instead of throwing in Node', () => {
    const support = browserSupport();
    expect(support.worker).toBe(false);
    expect(support.offline).toBe(false);
    expect(support.ok).toBe(false);
  });

  it('detects SIMD through a real WebAssembly validation', () => {
    expect(typeof isSimdSupported()).toBe('boolean');
  });
});
