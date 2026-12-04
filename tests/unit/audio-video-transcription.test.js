import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';

const require = createRequire(import.meta.url);
const U = require('../../js/transcription-utils.js');

const root = new URL('../../', import.meta.url);
const read = (relative) => readFileSync(new URL(relative, root), 'utf8');
const fileUrl = (relative) => new URL(relative, root);

const index = JSON.parse(
  read('js/search-index.js')
    .replace(/^window\.LETITEDIT_SEARCH\s*=\s*/, '')
    .replace(/;\s*$/, '')
);
const sitemap = read('sitemap.xml');
const page = read('media-and-motion/audio-video-transcription/index.html');
const controller = read('js/audio-video-transcription.js');
const worker = read('js/transcription-worker.js');
const category = read('categories/audio-music-editing/index.html');
const home = read('index.html');

describe('Transcription time formats', () => {
  it('formats SRT and WebVTT timestamps with the right separator', () => {
    expect(U.formatSrtTime(0)).toBe('00:00:00,000');
    expect(U.formatSrtTime(1.5)).toBe('00:00:01,500');
    expect(U.formatSrtTime(3661.234)).toBe('01:01:01,234');
    expect(U.formatVttTime(3661.234)).toBe('01:01:01.234');
  });

  it('clamps negative and invalid times instead of emitting broken cues', () => {
    expect(U.formatSrtTime(-4)).toBe('00:00:00,000');
    expect(U.formatSrtTime('nonsense')).toBe('00:00:00,000');
  });

  it('formats byte sizes and durations for the interface', () => {
    expect(U.formatBytes(42985755)).toBe('41 MB');
    expect(U.formatBytes(251875316)).toBe('240 MB');
    expect(U.formatBytes(1024)).toBe('1.0 KB');
    expect(U.formatDuration(65)).toBe('1:05');
    expect(U.formatDuration(3661)).toBe('1:01:01');
  });
});

describe('Transcript grouping', () => {
  it('joins Latin words without gluing them and respects existing punctuation', () => {
    expect(U.joinText('', ' Hello')).toBe('Hello');
    expect(U.joinText('Hello', ' world')).toBe('Hello world');
    expect(U.joinText('Hello', ', world')).toBe('Hello, world');
    expect(U.joinText('Hello(', 'world')).toBe('Hello(world');
  });

  it('does not insert spaces between CJK characters', () => {
    expect(U.joinText('你', '好')).toBe('你好');
    expect(U.joinText('こんにちは', '世界')).toBe('こんにちは世界');
  });

  it('keeps spaces after Latin words in a segment that starts with CJK', () => {
    expect(U.joinText('你好', 'hello')).toBe('你好hello');
    expect(U.joinText('hello', '世界')).toBe('hello世界');
    expect(U.joinText('你好 hello', 'world')).toBe('你好 hello world');
  });

  it('groups word chunks at sentence boundaries and pauses', () => {
    const segments = U.buildSegments([
      { text: ' Hello', timestamp: [0, 0.4] },
      { text: ' world.', timestamp: [0.4, 0.9] },
      { text: ' Next', timestamp: [2.0, 2.4] },
      { text: ' sentence', timestamp: [2.4, 2.9] },
      { text: ' here.', timestamp: [2.9, 3.2] }
    ]);

    expect(segments).toHaveLength(2);
    expect(segments[0]).toMatchObject({ start: 0, end: 0.9, text: 'Hello world.' });
    expect(segments[0].words).toHaveLength(2);
    expect(segments[1]).toMatchObject({ start: 2, end: 3.2, text: 'Next sentence here.' });
    expect(segments[1].words).toHaveLength(3);
  });

  it('ignores malformed chunks instead of inventing timestamps', () => {
    const segments = U.buildSegments([
      { text: ' no timestamp' },
      { text: '   ', timestamp: [0, 1] },
      { text: ' kept', timestamp: [1, 2] }
    ]);
    expect(segments).toHaveLength(1);
    expect(segments[0].text).toBe('kept');
  });

  it('exports SRT cues with numbered blocks', () => {
    const srt = U.segmentsToSrt([
      { start: 0, end: 1.5, text: 'Hello' },
      { start: 2, end: 3.25, text: 'World' }
    ]);
    expect(srt).toContain('1\n00:00:00,000 --> 00:00:01,500\nHello');
    expect(srt).toContain('2\n00:00:02,000 --> 00:00:03,250\nWorld');
    expect(srt.trim().split(/\n\n/)).toHaveLength(2);
  });

  it('exports a WebVTT file and flattens multi-line cue text', () => {
    const vtt = U.segmentsToVtt([{ start: 0, end: 2, text: 'Hello\nworld' }]);
    expect(vtt.startsWith('WEBVTT\n\n')).toBe(true);
    expect(vtt).toContain('00:00:00.000 --> 00:00:02.000\nHello world');
  });

  it('returns an empty export when there are no valid cues', () => {
    expect(U.segmentsToSrt([])).toBe('');
    expect(U.segmentsToVtt([])).toBe('');
    expect(U.segmentsToSrt([{ start: 0, end: 1, text: '   ' }])).toBe('');
  });

  it('builds plain text one segment per line', () => {
    expect(
      U.segmentsToText([
        { text: 'First line. ' },
        { text: 'Second line.' },
        { text: '   ' }
      ])
    ).toBe('First line.\nSecond line.');
  });
});

describe('Transcription release wiring', () => {
  it('publishes the tool exactly once in the search index and sitemap', () => {
    const matches = index.tools.filter(
      (tool) => tool.path === '/media-and-motion/audio-video-transcription/'
    );
    expect(matches).toHaveLength(1);
    expect(matches[0].name).toBe('AI Audio & Video Transcription');
    expect(matches[0].category).toBe('Audio & Music Editing');
    expect(matches[0].keywords).toEqual(
      expect.arrayContaining(['audio transcription', 'video transcription', 'speech to text', 'srt', 'vtt'])
    );
    expect(index.tools).toHaveLength(17);

    const loc = '<loc>https://letitedit.com/media-and-motion/audio-video-transcription/</loc>';
    expect(sitemap.split(loc).length - 1).toBe(1);
  });

  it('links the tool from the homepage and the audio category', () => {
    expect(home).toContain('href="/media-and-motion/audio-video-transcription/"');
    expect(category).toContain('href="/media-and-motion/audio-video-transcription/"');
    expect(category).toContain('AI Audio &amp; Video Transcription');
  });

  it('keeps one canonical URL and honest metadata', () => {
    expect(page.match(/<link rel="canonical"/g) || []).toHaveLength(1);
    expect(page).toContain(
      '<link rel="canonical" href="https://letitedit.com/media-and-motion/audio-video-transcription/">'
    );
    expect(page).toContain('<h1>AI Audio &amp; Video Transcription Online</h1>');
    expect(page).toMatch(/<title>AI Audio &amp; Video Transcription[^<]*<\/title>/);
    const description = page.match(/<meta name="description" content="([^"]+)"/)[1];
    expect(description.length).toBeGreaterThan(120);
    expect(description.length).toBeLessThanOrEqual(170);
    expect(description).toMatch(/Whisper/i);
    expect(description).toMatch(/No upload|no upload/);
  });

  it('publishes valid SoftwareApplication, FAQ and breadcrumb structured data', () => {
    const block = page.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
    )[1];
    const graph = JSON.parse(block)['@graph'];
    const types = graph.map((item) => item['@type']);
    expect(types).toEqual(expect.arrayContaining(['BreadcrumbList', 'SoftwareApplication', 'FAQPage']));
    const app = graph.find((item) => item['@type'] === 'SoftwareApplication');
    expect(app.name).toBe('AI Audio & Video Transcription');
    expect(app.offers.price).toBe('0');
    const faq = graph.find((item) => item['@type'] === 'FAQPage');
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(8);
    expect(faq.mainEntity.some((entry) => /speaker/i.test(entry.name))).toBe(true);
  });

  it('maps language and quality choices to models without exposing technical IDs', () => {
    expect(page).not.toMatch(/Xenova\/|\.onnx|ONNX Runtime|Whisper Tiny|Whisper Base|Whisper Small/);
    expect(page).toContain('Your audio or video stays on your device.');
    expect(page).toContain('data-consent');
    expect(page).toContain('data-overlay');
    expect(controller).toContain("family: 'en'");
    expect(controller).toContain("family: 'multi'");
    expect(controller).toContain("quality: 'fast'");
    expect(controller).toContain("quality: 'balanced'");
    expect(controller).toContain("quality: 'accurate'");

    [42985755, 43622127, 79041253, 79677901, 251238776, 251875316].forEach((size) => {
      expect(controller).toContain(String(size));
    });
  });

  it('documents the real limits, exports and known limitations', () => {
    expect(page).toMatch(/300 MB/);
    expect(page).toMatch(/60 minutes/);
    expect(page).toMatch(/TXT, SRT and VTT|TXT, SRT or VTT/);
    expect(page).toMatch(/Speaker diarization|speaker labels/i);
    expect(page).toMatch(/mixed-language|code-switching/i);
    expect(page).toMatch(/not.*guarantee|depends on the browser/i);
  });

  it('uses only the vendored runtime and never a CDN for inference', () => {
    expect(page).not.toMatch(/cdn\.jsdelivr|unpkg\.com|cdnjs/);
    expect(page).toContain('../../js/transcription-utils.js');
    expect(page).toContain('../../js/audio-video-transcription.js');
    expect(worker).toContain("from '../vendor/transformers/transformers.bundle.mjs'");
    expect(worker).toContain("from '../vendor/mediabunny/mediabunny.min.mjs'");
    expect(worker).toContain('env.backends.onnx.wasm.wasmPaths');
    expect(worker).toContain("return_timestamps: 'word'");
    expect(worker).toContain('detectLanguage');
    expect(existsSync(fileUrl('vendor/transformers/transformers.bundle.mjs'))).toBe(true);
    expect(existsSync(fileUrl('vendor/transformers/ort-wasm-simd-threaded.jsep.wasm'))).toBe(true);
    expect(existsSync(fileUrl('vendor/transformers/LICENSE-transformers.txt'))).toBe(true);
    expect(existsSync(fileUrl('vendor/transformers/LICENSE-onnxruntime-web.txt'))).toBe(true);
  });

  it('does not contain an upload path for user media', () => {
    expect(controller).not.toMatch(/FormData|XMLHttpRequest|fetch\s*\(/);
    expect(worker).not.toMatch(/FormData|XMLHttpRequest|fetch\s*\(/);
    expect(worker).not.toMatch(/api\.openai|assemblyai|deepgram|speechmatics/i);
    expect(controller).toContain("new Worker('/js/transcription-worker.js', { type: 'module' })");
  });

  it('ships a wasm runtime below the static-build file limit', () => {
    const wasm = statSync(fileUrl('vendor/transformers/ort-wasm-simd-threaded.jsep.wasm'));
    expect(wasm.size).toBeGreaterThan(20 * 1024 * 1024);
    expect(wasm.size).toBeLessThan(25 * 1024 * 1024);
  });
});

describe('Transcription mobile reliability', () => {
  it('does not require the Cache API before the model can download', () => {
    expect(worker).toContain('const CACHE_AVAILABLE');
    expect(worker).toContain('env.useBrowserCache = CACHE_AVAILABLE');
    expect(worker).not.toContain('env.useBrowserCache = true');
    expect(worker).toContain("storage: CACHE_AVAILABLE ? 'available' : 'unavailable'");
    expect(controller).toContain('cannot keep it between visits');
    expect(controller).toContain('Ready in this tab · not stored');
  });

  it('detects stalled downloads and checks WebAssembly SIMD before downloading', () => {
    expect(controller).toContain('PROGRESS_IDLE_LIMIT = 45000');
    expect(controller).toContain('CACHED_LOAD_IDLE_LIMIT = 60000');
    expect(controller).toContain('WORKER_START_LIMIT = 30000');
    expect(controller).toContain('state.startupFailed = false');
    expect(controller).toContain('SUPPORT_READY_TEXT');
    expect(controller).toContain('failStalledLoad');
    expect(controller).toContain('armStartupWatch');
    expect(controller).toContain('simdSupported');
    expect(controller).toContain('WebAssembly SIMD');
    expect(controller).toContain("'visibilitychange'");
  });

  it('remembers the selected language family and quality between visits', () => {
    expect(controller).toContain("PREFS_KEY = 'letitedit.transcription.prefs.v1'");
    expect(controller).toContain('function loadPrefs()');
    expect(controller).toContain('function savePrefs()');
    expect(controller).toContain('loadPrefs();');
    expect(controller).toContain('savePrefs();');
  });

  it('explains storage, network, memory and engine failures', () => {
    expect(worker).toContain('QuotaExceeded');
    expect(worker).toContain('Browser cache is not available');
    expect(worker).toContain('does not have enough storage');
    expect(worker).toContain('content blocker or VPN');
    expect(worker).toContain('out of memory');
    expect(worker).toContain('cannot run the local speech model');
  });
});
