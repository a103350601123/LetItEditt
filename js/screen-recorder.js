/* LetitEdit Screen Recorder — browser-side screen, webcam and voice capture.
 *
 * Everything happens in this tab. Screen mode uses getDisplayMedia() for a
 * screen/window/tab stream; Webcam-only and Voice-only modes use
 * getUserMedia() only, so they can work where screen capture is missing
 * (for example on phones). The Web Audio API mixes audio sources and
 * MediaRecorder writes the final file. Nothing is uploaded and no recording
 * is stored outside the page.
 */

const AUDIO_CANDIDATES = [
  { mime: 'audio/webm;codecs=opus', label: 'WebM audio \u00b7 Opus', format: 'WebM audio', ext: 'webm' },
  { mime: 'audio/mp4;codecs=mp4a.40.2', label: 'MP4 audio \u00b7 AAC', format: 'MP4 audio', ext: 'm4a' },
  { mime: 'audio/mp4', label: 'MP4 audio', format: 'MP4 audio', ext: 'm4a' },
  { mime: 'audio/ogg;codecs=opus', label: 'OGG audio \u00b7 Opus', format: 'OGG audio', ext: 'ogg' },
  { mime: 'audio/webm', label: 'WebM audio', format: 'WebM audio', ext: 'webm' }
];

const CANDIDATES = [
  { mime: 'video/webm;codecs=vp9,opus', label: 'WebM · VP9 + Opus', format: 'WebM', ext: 'webm' },
  { mime: 'video/webm;codecs=vp8,opus', label: 'WebM · VP8 + Opus', format: 'WebM', ext: 'webm' },
  { mime: 'video/webm', label: 'WebM', format: 'WebM', ext: 'webm' },
  { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', label: 'MP4 · H.264 + AAC', format: 'MP4', ext: 'mp4' },
  { mime: 'video/mp4', label: 'MP4', format: 'MP4', ext: 'mp4' }
];

const els = {
  panel: document.querySelector('[data-panel]'),
  stageSection: document.querySelector('[data-stage-section]'),
  stage: document.querySelector('[data-stage]'),
  screen: document.querySelector('[data-screen-preview]'),
  webcamPreview: document.querySelector('[data-webcam-preview]'),
  webcamPreviewVideo: document.querySelector('[data-webcam-preview] video'),
  placeholder: document.querySelector('[data-placeholder]'),
  badge: document.querySelector('[data-rec-badge]'),
  pausedBadge: document.querySelector('[data-paused-badge]'),
  timer: document.querySelector('[data-timer]'),
  status: document.querySelector('[data-status]'),
  captured: document.querySelector('[data-captured]'),
  transport: document.querySelector('[data-transport]'),
  start: document.querySelector('[data-start]'),
  pause: document.querySelector('[data-pause]'),
  resume: document.querySelector('[data-resume]'),
  stop: document.querySelector('[data-stop]'),
  cancel: document.querySelector('[data-cancel]'),
  mute: document.querySelector('[data-mute-mic]'),
  error: document.querySelector('[data-error]'),
  notice: document.querySelector('[data-notice]'),
  support: document.querySelector('[data-support]'),
  supportList: document.querySelector('[data-support-list]'),
  settings: document.querySelector('[data-settings]'),
  resolution: document.querySelector('[data-resolution]'),
  fps: document.querySelector('[data-fps]'),
  quality: document.querySelector('[data-quality]'),
  systemAudio: document.querySelector('[data-system-audio]'),
  mic: document.querySelector('[data-mic]'),
  micDevice: document.querySelector('[data-mic-device]'),
  micVolume: document.querySelector('[data-mic-volume]'),
  micVolumeLabel: document.querySelector('[data-mic-volume-label]'),
  level: document.querySelector('[data-level]'),
  levelBar: document.querySelector('[data-level-bar]'),
  webcam: document.querySelector('[data-webcam]'),
  webcamFields: document.querySelector('[data-webcam-fields]'),
  webcamSize: document.querySelector('[data-webcam-size]'),
  webcamSizeLabel: document.querySelector('[data-webcam-size-label]'),
  webcamShape: document.querySelector('[data-webcam-shape]'),
  positions: Array.from(document.querySelectorAll('[data-position]')),
  formatNote: document.querySelector('[data-format-note]'),
  audioSupport: document.querySelector('[data-audio-support]'),
  result: document.querySelector('[data-result]'),
  resultVideo: document.querySelector('[data-result-video]'),
  resultAudioPlayer: document.querySelector('[data-result-audio-player]'),
  modeRadios: Array.from(document.querySelectorAll('input[name="sr-mode"]')),
  modeNote: document.querySelector('[data-mode-note]'),
  screenUnavailable: document.querySelector('[data-screen-unavailable]'),
  placeholderTitle: document.querySelector('[data-placeholder-title]'),
  placeholderSub: document.querySelector('[data-placeholder-sub]'),
  panelIntro: document.querySelector('[data-panel-intro]'),
  videoSettings: document.querySelector('[data-video-settings]'),
  audioSettings: document.querySelector('[data-audio-settings]'),
  webcamSettings: document.querySelector('[data-webcam-settings]'),
  resultName: document.querySelector('[data-result-name]'),
  resultFormat: document.querySelector('[data-result-format]'),
  resultDuration: document.querySelector('[data-result-duration]'),
  resultSize: document.querySelector('[data-result-size]'),
  resultResolution: document.querySelector('[data-result-resolution]'),
  resultAudio: document.querySelector('[data-result-audio]'),
  resultNote: document.querySelector('[data-result-note]'),
  download: document.querySelector('[data-download]'),
  again: document.querySelector('[data-record-again]'),
  discard: document.querySelector('[data-discard]')
};

const caps = {
  secure: true,
  display: false,
  recorder: false,
  capture: false,
  mic: false,
  webcam: false,
  overlay: false,
  mime: '',
  format: '',
  ext: '',
  label: '',
  audioMime: '',
  audioFormat: '',
  audioExt: '',
  audioLabel: ''
};

const state = {
  phase: 'idle',
  mode: 'screen',
  recordKind: 'video',
  recordExt: '',
  resultWidth: 0,
  resultHeight: 0,
  recorder: null,
  displayStream: null,
  displayVideo: null,
  micStream: null,
  webcamStream: null,
  audioContext: null,
  mixDestination: null,
  micGain: null,
  systemGain: null,
  analyser: null,
  audioBuffer: null,
  composition: null,
  compositionTrack: null,
  chunks: [],
  result: null,
  settings: null,
  recordMime: '',
  formatLabel: '',
  elapsed: 0,
  segmentStart: 0,
  timerId: null,
  levelId: null,
  micMuted: false,
  cancelRequested: false,
  finalized: false,
  finalizedFallback: null,
  audioDetected: false,
  outputAudioCount: 0,
  captured: '',
  measuredFps: 0,
  levelPeak: 0,
  webcamBusy: false,
  starting: false
};

/* ------------------------------------------------------------------ */
/* Small helpers                                                      */
/* ------------------------------------------------------------------ */

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function formatClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (value) => String(value).padStart(2, '0');
  return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}

function evenSize(width, height) {
  return {
    width: Math.max(2, Math.round(width / 2) * 2),
    height: Math.max(2, Math.round(height / 2) * 2)
  };
}

function targetSize(source, resolution) {
  const sourceWidth = Math.max(2, Math.round(source.width || 1280));
  const sourceHeight = Math.max(2, Math.round(source.height || 720));
  if (resolution === 'source') return evenSize(sourceWidth, sourceHeight);
  const wanted = Number(resolution) || 1080;
  /* Never upscale: a 720p source stays 720p even when 1080p is requested. */
  const height = Math.min(wanted, sourceHeight);
  const width = Math.round(sourceWidth * (height / sourceHeight));
  return evenSize(width, height);
}

function stopStream(stream) {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch (error) {
      /* already stopped */
    }
  }
}

function once(target, event, timeout = 3000) {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      target.removeEventListener(event, finish);
      resolve(true);
    };
    target.addEventListener(event, finish, { once: true });
    setTimeout(finish, timeout);
  });
}

function waitForVideo(video, timeout = 5000) {
  return new Promise((resolve, reject) => {
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (ok) resolve();
      else reject(new Error('The capture stream did not produce a picture.'));
    };
    const timer = setTimeout(() => finish(video.videoWidth > 0), timeout);
    const check = () => {
      if (video.videoWidth > 0) finish(true);
    };
    video.addEventListener('loadedmetadata', check);
    video.addEventListener('loadeddata', check);
    video.addEventListener('playing', check);
    video.play().then(check).catch(() => {});
    check();
  });
}

/* ------------------------------------------------------------------ */
/* Capability detection                                               */
/* ------------------------------------------------------------------ */

function detectCapabilities() {
  caps.secure = window.isSecureContext !== false;
  caps.display = Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function');
  caps.recorder = typeof window.MediaRecorder === 'function';
  caps.capture = typeof HTMLCanvasElement === 'function' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
  caps.mic = Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
  /* Webcam-only needs just the camera; the overlay additionally needs a
   * canvas capture stream to composite screen + camera. */
  caps.webcam = caps.mic;
  caps.overlay = caps.mic && caps.capture;

  if (caps.recorder) {
    for (const candidate of CANDIDATES) {
      let supported = false;
      try {
        supported = window.MediaRecorder.isTypeSupported(candidate.mime);
      } catch (error) {
        supported = false;
      }
      if (supported) {
        caps.mime = candidate.mime;
        caps.format = candidate.format;
        caps.ext = candidate.ext;
        caps.label = candidate.label;
        break;
      }
    }
    for (const candidate of AUDIO_CANDIDATES) {
      let supported = false;
      try {
        supported = window.MediaRecorder.isTypeSupported(candidate.mime);
      } catch (error) {
        supported = false;
      }
      if (supported) {
        caps.audioMime = candidate.mime;
        caps.audioFormat = candidate.format;
        caps.audioExt = candidate.ext;
        caps.audioLabel = candidate.label;
        break;
      }
    }
  }

  /* A missing getDisplayMedia only disables Screen mode; it is explained
   * beside the mode selector instead of blocking the whole tool. */
  const problems = [];
  if (!caps.secure) problems.push('Camera, microphone and screen capture need HTTPS (or localhost). Open this page over a secure connection.');
  if (!caps.recorder) problems.push('This browser does not support MediaRecorder, so the recording cannot be saved.');
  if (caps.recorder && !caps.mime && !caps.audioMime) problems.push('No supported recording format was found. Try another browser.');
  if (!caps.display && !caps.mic) problems.push('This browser provides neither screen capture (getDisplayMedia) nor camera/microphone access (getUserMedia), so no recording mode can start.');
  if (!caps.capture) {
    /* Not fatal for screen-only recording, but the overlay is impossible. */
    els.webcam.title = 'This browser cannot combine a webcam overlay with the screen recording.';
  }
  if (!caps.display && state.mode === 'screen' && caps.mic) {
    /* Land on a mode that can actually run, e.g. on a phone. */
    state.mode = 'webcam';
  }

  if (problems.length) {
    els.support.hidden = false;
    els.supportList.innerHTML = '';
    for (const problem of problems) {
      const item = document.createElement('li');
      item.textContent = problem;
      els.supportList.appendChild(item);
    }
  } else {
    els.support.hidden = true;
  }

  els.micDevice.disabled = !caps.mic;
  els.micVolume.disabled = !caps.mic;
  applyModeUi();

  const canStart = capsReady();
  els.start.disabled = !canStart;
  if (!canStart) {
    els.start.setAttribute('aria-describedby', 'sr-support-note');
  } else {
    els.start.removeAttribute('aria-describedby');
  }
}

function modeFormat(mode) {
  if (mode === 'voice') {
    if (caps.audioMime) {
      return { mime: caps.audioMime, label: caps.audioLabel, format: caps.audioFormat, ext: caps.audioExt, kind: 'audio' };
    }
    /* Some browsers only expose a video container to MediaRecorder; an
     * audio-only stream in it is still labelled by its real container. */
    return { mime: caps.mime, label: caps.label, format: caps.format, ext: caps.ext, kind: 'audio' };
  }
  return { mime: caps.mime, label: caps.label, format: caps.format, ext: caps.ext, kind: 'video' };
}

function applyModeUi() {
  const mode = state.mode;
  for (const radio of els.modeRadios) {
    radio.checked = radio.value === mode;
    radio.disabled =
      state.phase !== 'idle' ||
      (radio.value === 'screen' && !caps.display) ||
      (radio.value !== 'screen' && !caps.mic);
  }
  if (els.screenUnavailable) els.screenUnavailable.hidden = caps.display;

  const notes = {
    screen: 'Screen mode asks the browser which screen, window or tab to share. Microphone and webcam overlay are optional.',
    webcam: 'Webcam-only mode records your camera with getUserMedia \u2014 no screen capture is requested. Microphone audio is optional.',
    voice: 'Voice-only mode records microphone audio with getUserMedia \u2014 no picture and no screen capture. The microphone is required.'
  };
  if (els.modeNote) els.modeNote.textContent = notes[mode] || notes.screen;

  const placeholders = {
    screen: ['Your screen preview appears here', 'Click Start recording to choose a screen, window or browser tab. The browser asks for your permission first.'],
    webcam: ['Your camera preview appears here', 'Click Start recording and allow camera access. No screen is captured in this mode.'],
    voice: ['Voice-only recording', 'No picture is captured. Click Start recording and allow microphone access; the level meter shows your voice.']
  };
  const placeholder = placeholders[mode] || placeholders.screen;
  if (els.placeholderTitle) els.placeholderTitle.textContent = placeholder[0];
  if (els.placeholderSub) els.placeholderSub.textContent = placeholder[1];
  if (els.panelIntro) {
    els.panelIntro.textContent =
      mode === 'screen'
        ? 'Choose your settings, click Start recording, then pick a screen, window or tab in the browser dialog. Nothing is captured until you allow it.'
        : mode === 'webcam'
          ? 'Choose your settings, click Start recording, then allow camera access. Nothing is captured until you allow it.'
          : 'Click Start recording, then allow microphone access. Nothing is captured until you allow it.';
  }

  if (els.videoSettings) els.videoSettings.hidden = mode === 'voice';
  if (els.webcamSettings) els.webcamSettings.hidden = mode !== 'screen';
  if (els.systemAudio) els.systemAudio.disabled = mode !== 'screen';
  if (els.mic) {
    if (mode === 'voice') {
      els.mic.checked = true;
      els.mic.disabled = true;
    } else {
      els.mic.disabled = !caps.mic;
    }
  }
  if (els.webcam) els.webcam.disabled = !caps.overlay || mode !== 'screen';

  const format = modeFormat(mode);
  els.formatNote.textContent = format.mime
    ? `This browser records ${format.label} in this mode. The extension always matches the real file type.`
    : 'No recording format is available in this browser for this mode.';

  if (mode !== 'screen') els.webcamPreview.hidden = true;
  if (state.phase === 'idle') els.start.disabled = !capsReady();
}

function capsReady(mode = state.mode) {
  if (!caps.secure || !caps.recorder) return false;
  if (mode === 'screen') return caps.display && Boolean(caps.mime);
  if (mode === 'webcam') return caps.mic && Boolean(caps.mime);
  return caps.mic && Boolean(caps.audioMime || caps.mime);
}

/* ------------------------------------------------------------------ */
/* UI state                                                           */
/* ------------------------------------------------------------------ */

function isActive() {
  return state.phase === 'recording' || state.phase === 'paused';
}

function setPhase(phase) {
  state.phase = phase;
  els.panel.dataset.state = phase;
  const active = phase === 'recording' || phase === 'paused';
  const busy = phase === 'starting' || phase === 'stopping';

  els.start.hidden = phase !== 'idle';
  els.pause.hidden = phase !== 'recording';
  els.resume.hidden = phase !== 'paused';
  els.stop.hidden = !active;
  els.cancel.hidden = !active;
  els.mute.hidden = !(active && state.micStream);
  if (els.settings) els.settings.inert = phase !== 'idle';
  els.badge.hidden = !active;
  els.pausedBadge.hidden = phase !== 'paused';
  els.transport.hidden = phase === 'ready';
  els.stageSection.hidden = phase === 'ready';

  els.start.disabled = !capsReady() || busy;
  els.stop.disabled = busy;
  els.cancel.disabled = busy;
  els.pause.disabled = busy;
  els.resume.disabled = busy;

  if (phase === 'ready') {
    els.webcamPreview.hidden = true;
  }

  refreshStatus();
}

function refreshStatus(extra) {
  const mode = (state.settings && state.settings.mode) || state.mode;
  const starting = {
    screen: 'Waiting for screen permission…',
    webcam: 'Waiting for camera permission…',
    voice: 'Waiting for microphone permission…'
  };
  const recording = {
    screen: 'Recording your screen',
    webcam: 'Recording your webcam',
    voice: 'Recording your voice'
  };
  const messages = {
    idle: 'Ready to record',
    starting: starting[mode] || starting.screen,
    recording: state.micMuted ? 'Recording · microphone muted' : recording[mode] || recording.screen,
    paused: 'Recording paused',
    stopping: 'Finishing the recording…',
    ready: 'Recording ready'
  };
  els.status.textContent = extra || messages[state.phase] || '';
}

function showError(message) {
  els.error.textContent = message;
  els.error.hidden = false;
  els.notice.hidden = true;
}

function showNotice(message) {
  els.notice.textContent = message;
  els.notice.hidden = false;
}

function clearMessages() {
  els.error.hidden = true;
  els.error.textContent = '';
  els.notice.hidden = true;
  els.notice.textContent = '';
}

function screenError(error) {
  const name = error && error.name ? error.name : '';
  if (name === 'NotAllowedError' || name === 'AbortError' || name === 'SecurityError') {
    return 'Screen access was cancelled or denied. Click Start recording to try again, then choose a screen, window or tab in the browser dialog.';
  }
  if (name === 'NotFoundError') {
    return 'No screen, window or tab was available to share. Make sure another display is connected or try a different source.';
  }
  if (name === 'NotReadableError') {
    return 'The browser could not start the screen capture. Another application may be using the display, or the operating system blocked it.';
  }
  if (name === 'OverconstrainedError') {
    return 'This browser could not apply the requested frame rate to the screen capture. Try 30 FPS or Original resolution.';
  }
  if (name === 'InvalidStateError') {
    return 'Screen capture could not start from this page state. Reload the page and click Start recording again.';
  }
  const detail = error && error.message ? ` (${error.message})` : '';
  return `Screen capture could not start${detail}. Reload the page or try a supported desktop browser.`;
}

/* ------------------------------------------------------------------ */
/* Settings                                                           */
/* ------------------------------------------------------------------ */

function readSettings() {
  const mode = state.mode;
  return {
    mode,
    resolution: els.resolution.value,
    fps: Number(els.fps.value) || 30,
    quality: els.quality.value,
    systemAudio: mode === 'screen' && els.systemAudio.checked,
    mic: mode === 'voice' ? caps.mic : els.mic.checked && caps.mic,
    micDevice: els.micDevice.value,
    micVolume: clamp(Number(els.micVolume.value) / 100 || 0, 0, 1),
    webcam: mode === 'screen' && els.webcam.checked && caps.overlay,
    webcamPosition: activePosition(),
    webcamSize: clamp(Number(els.webcamSize.value) || 28, 18, 45),
    webcamShape: els.webcamShape.value === 'rectangle' ? 'rectangle' : 'circle'
  };
}

function activePosition() {
  const pressed = els.positions.find((button) => button.getAttribute('aria-pressed') === 'true');
  return pressed ? pressed.dataset.position : 'top-right';
}

function setPosition(position) {
  for (const button of els.positions) {
    button.setAttribute('aria-pressed', String(button.dataset.position === position));
  }
  applyWebcamPreview();
}

function bitrateFor(width, height, fps, quality) {
  const bpp = quality === 'high' ? 0.16 : quality === 'low' ? 0.06 : 0.1;
  return Math.round(clamp(width * height * fps * bpp, 500000, 20000000));
}

/* ------------------------------------------------------------------ */
/* Webcam preview                                                     */
/* ------------------------------------------------------------------ */

function applyWebcamPreview() {
  const frame = els.webcamPreview;
  if (!frame) return;
  const hasStream = Boolean(state.webcamStream && state.webcamStream.getVideoTracks().length);
  frame.hidden = !hasStream || state.mode !== 'screen';
  if (state.mode !== 'screen') return;
  if (!hasStream) return;

  const rect = els.stage.getBoundingClientRect();
  const height = Math.max(1, rect.height);
  const width = Math.max(1, rect.width);
  const size = Math.round(height * (Number(els.webcamSize.value) / 100));
  const margin = Math.round(Math.min(width, height) * 0.035);
  const position = activePosition();
  const left = position.endsWith('left');
  const top = position.startsWith('top');

  frame.style.width = `${size}px`;
  frame.style.height = `${size}px`;
  frame.style.left = left ? `${margin}px` : 'auto';
  frame.style.right = left ? 'auto' : `${margin}px`;
  frame.style.top = top ? `${margin}px` : 'auto';
  frame.style.bottom = top ? 'auto' : `${margin}px`;
  frame.style.borderRadius = els.webcamShape.value === 'rectangle' ? `${Math.round(size * 0.12)}px` : '50%';

  els.webcamSizeLabel.textContent = `${Math.round(Number(els.webcamSize.value))}% of frame height`;
}

function attachWebcamStream(stream) {
  state.webcamStream = stream;
  els.webcamPreviewVideo.srcObject = stream;
  els.webcamPreviewVideo.play().catch(() => {});
  applyWebcamPreview();
}

async function ensureWebcam() {
  if (!caps.mic) {
    els.webcam.checked = false;
    showError('This browser does not support webcam capture.');
    return false;
  }
  if (state.webcamStream && state.webcamStream.getVideoTracks().length) return true;
  if (state.webcamBusy) return false;
  state.webcamBusy = true;
  els.webcam.disabled = true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
      audio: false
    });
    attachWebcamStream(stream);
    clearMessages();
    return true;
  } catch (error) {
    els.webcam.checked = false;
    const name = error && error.name ? error.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      showError('Camera access was denied. Allow the camera for this site in your browser settings, then enable the webcam again.');
    } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
      showError('No usable webcam was found. Connect a camera or continue with screen-only recording.');
    } else {
      showError(`The webcam could not start${error && error.message ? ` (${error.message})` : ''}. You can continue without it.`);
    }
    return false;
  } finally {
    state.webcamBusy = false;
    els.webcam.disabled = !caps.overlay || state.phase !== 'idle' || state.mode !== 'screen';
  }
}

function releaseWebcam() {
  stopStream(state.webcamStream);
  state.webcamStream = null;
  els.webcamPreviewVideo.srcObject = null;
  els.webcamPreview.hidden = true;
}

/* ------------------------------------------------------------------ */
/* Audio                                                              */
/* ------------------------------------------------------------------ */

async function buildAudioMix(displayStream, micStream, settings) {
  const systemTracks = displayStream ? displayStream.getAudioTracks() : [];
  const micTracks = micStream ? micStream.getAudioTracks() : [];
  if (!systemTracks.length && !micTracks.length) {
    return { tracks: [], hasSystem: false, hasMic: false, mixed: false, failed: false };
  }

  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) {
    const fallbackTracks = systemTracks.length ? systemTracks : micTracks;
    showNotice('This browser could not mix audio tracks, so only one source is recorded.');
    return {
      tracks: fallbackTracks,
      hasSystem: Boolean(systemTracks.length),
      hasMic: Boolean(micTracks.length),
      mixed: false,
      failed: true
    };
  }

  try {
    const context = new AudioCtor();
    if (context.state === 'suspended') await context.resume().catch(() => {});
    const destination = context.createMediaStreamDestination();
    const master = context.createGain();
    /* A small trim keeps a microphone and loud system audio from clipping. */
    master.gain.value = 0.9;
    master.connect(destination);

    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    master.connect(analyser);

    if (systemTracks.length) {
      const source = context.createMediaStreamSource(new MediaStream(systemTracks));
      const gain = context.createGain();
      gain.gain.value = 1;
      source.connect(gain);
      gain.connect(master);
      state.systemGain = gain;
    }
    if (micTracks.length) {
      const source = context.createMediaStreamSource(new MediaStream(micTracks));
      const gain = context.createGain();
      gain.gain.value = settings.micVolume;
      source.connect(gain);
      gain.connect(master);
      state.micGain = gain;
    }

    state.audioContext = context;
    state.mixDestination = destination;
    state.analyser = analyser;
    state.audioBuffer = new Float32Array(analyser.fftSize);

    return {
      tracks: destination.stream.getAudioTracks(),
      hasSystem: Boolean(systemTracks.length),
      hasMic: Boolean(micTracks.length),
      mixed: Boolean(systemTracks.length && micTracks.length),
      failed: false
    };
  } catch (error) {
    const fallbackTracks = systemTracks.length ? systemTracks : micTracks;
    showNotice('Audio mixing was unavailable, so a single audio source is recorded.');
    return {
      tracks: fallbackTracks,
      hasSystem: Boolean(systemTracks.length),
      hasMic: Boolean(micTracks.length),
      mixed: false,
      failed: true
    };
  }
}

function sampleAudio() {
  if (!state.analyser || !state.audioBuffer) return;
  try {
    state.analyser.getFloatTimeDomainData(state.audioBuffer);
  } catch (error) {
    return;
  }
  let peak = 0;
  for (let index = 0; index < state.audioBuffer.length; index += 1) {
    const value = Math.abs(state.audioBuffer[index]);
    if (value > peak) peak = value;
  }
  state.levelPeak = Math.max(state.levelPeak * 0.82, peak);
  if (peak > 0.004) state.audioDetected = true;
  if (els.levelBar) {
    els.levelBar.style.width = `${Math.min(100, Math.round(state.levelPeak * 140))}%`;
  }
}

/* ------------------------------------------------------------------ */
/* Composition canvas (used only when the webcam must be combined)     */
/* ------------------------------------------------------------------ */

function drawWebcamOverlay(context, width, height, settings) {
  const video = state.webcamStream && state.webcamStream.getVideoTracks().length
    ? els.webcamPreviewVideo
    : null;
  if (!video || !video.videoWidth || video.readyState < 2) return;

  const size = Math.round(height * (settings.webcamSize / 100));
  const margin = Math.round(Math.min(width, height) * 0.035);
  const left = settings.webcamPosition.endsWith('left');
  const top = settings.webcamPosition.startsWith('top');
  const x = left ? margin : width - size - margin;
  const y = top ? margin : height - size - margin;

  const sourceRatio = video.videoWidth / video.videoHeight;
  let sx = 0;
  let sy = 0;
  let sw = video.videoWidth;
  let sh = video.videoHeight;
  if (sourceRatio > 1) {
    sw = video.videoHeight;
    sx = (video.videoWidth - sw) / 2;
  } else {
    sh = video.videoWidth;
    sy = (video.videoHeight - sh) / 2;
  }

  context.save();
  context.beginPath();
  if (settings.webcamShape === 'circle') {
    context.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  } else {
    const radius = Math.round(size * 0.12);
    if (typeof context.roundRect === 'function') {
      context.roundRect(x, y, size, size, radius);
    } else {
      context.rect(x, y, size, size);
    }
  }
  context.clip();
  context.drawImage(video, sx, sy, sw, sh, x, y, size, size);
  context.restore();

  context.save();
  context.beginPath();
  if (settings.webcamShape === 'circle') {
    context.arc(x + size / 2, y + size / 2, Math.max(1, size / 2 - 1), 0, Math.PI * 2);
  } else {
    const radius = Math.round(size * 0.12);
    if (typeof context.roundRect === 'function') {
      context.roundRect(x + 1, y + 1, size - 2, size - 2, radius);
    } else {
      context.rect(x + 1, y + 1, size - 2, size - 2);
    }
  }
  context.strokeStyle = 'rgba(255,255,255,.92)';
  context.lineWidth = Math.max(2, Math.round(size * 0.022));
  context.stroke();
  context.restore();
}

function drawComposition(composition) {
  const { canvas, context, settings } = composition;
  const width = canvas.width;
  const height = canvas.height;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = '#0b1220';
  context.fillRect(0, 0, width, height);

  const screen = els.screen;
  if (screen && screen.readyState >= 2 && screen.videoWidth > 0) {
    context.drawImage(screen, 0, 0, width, height);
  }
  drawWebcamOverlay(context, width, height, settings);
}

function startComposition(settings) {
  const canvas = document.createElement('canvas');
  const source = {
    width: els.screen.videoWidth || 1280,
    height: els.screen.videoHeight || 720
  };
  const size = targetSize(source, settings.resolution);
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('The browser could not create the recording canvas.');

  const composition = {
    canvas,
    context,
    settings,
    fps: settings.fps,
    active: true,
    raf: 0,
    last: 0,
    start: 0,
    frames: 0,
    timer: 0
  };
  state.composition = composition;

  drawComposition(composition);
  composition.start = performance.now();

  const tick = (now) => {
    if (!composition.active) return;
    const interval = 1000 / composition.fps;
    if (!composition.last || now - composition.last >= interval - 4) {
      composition.last = now;
      drawComposition(composition);
      composition.frames += 1;
      const elapsed = now - composition.start;
      if (elapsed > 1200) {
        state.measuredFps = Math.round((composition.frames * 1000) / elapsed * 10) / 10;
        composition.frames = 0;
        composition.start = now;
        updateCapturedLine();
      }
    }
    composition.raf = requestAnimationFrame(tick);
  };
  composition.raf = requestAnimationFrame(tick);

  /* Hidden tabs stop requestAnimationFrame. A slow timer keeps a frame
     flowing, but the honest limitation is documented on the page. */
  composition.timer = setInterval(() => {
    if (composition.active && document.hidden) drawComposition(composition);
  }, Math.max(40, Math.round(1000 / composition.fps)));

  return composition;
}

function stopComposition() {
  const composition = state.composition;
  if (composition) {
    composition.active = false;
    cancelAnimationFrame(composition.raf);
    clearInterval(composition.timer);
    state.composition = null;
  }
  if (state.compositionTrack) {
    try {
      state.compositionTrack.stop();
    } catch (error) {
      /* already stopped */
    }
    state.compositionTrack = null;
  }
}

/* ------------------------------------------------------------------ */
/* Captured summary                                                   */
/* ------------------------------------------------------------------ */

function updateCapturedLine() {
  if (!state.captured) {
    els.captured.hidden = true;
    return;
  }
  const parts = [state.captured];
  if (state.measuredFps) parts.push(`≈${state.measuredFps} fps drawn`);
  if (state.outputAudioCount) {
    parts.push(state.audioDetected ? 'audio detected' : 'audio track included');
  } else {
    parts.push('no audio');
  }
  els.captured.textContent = parts.join(' · ');
  els.captured.hidden = false;
}

/* ------------------------------------------------------------------ */
/* Recording                                                          */
/* ------------------------------------------------------------------ */

async function startRecording() {
  if (state.starting || state.phase !== 'idle') return;
  const settings = readSettings();
  const mode = settings.mode;
  if (!capsReady(mode)) {
    showError(
      mode === 'screen'
        ? 'Screen mode is unavailable because this browser does not provide screen capture (getDisplayMedia). Try Webcam only or Voice only, or use a desktop browser for screen capture.'
        : 'This mode needs camera/microphone access (getUserMedia) and MediaRecorder, which this browser does not provide.'
    );
    return;
  }
  state.starting = true;
  clearMessages();
  discardResult();
  setPhase('starting');
  refreshStatus(
    mode === 'screen'
      ? 'Waiting for you to choose a screen, window or tab…'
      : mode === 'webcam'
        ? 'Waiting for camera permission…'
        : 'Waiting for microphone permission…'
  );
  els.start.disabled = true;

  let displayStream = null;
  let micStream = null;
  const warnings = [];
  let source = { width: 0, height: 0 };
  let primaryTrack = null;

  const failStart = (message) => {
    stopStream(displayStream);
    stopStream(micStream);
    if (mode !== 'screen') {
      stopStream(state.webcamStream);
      state.webcamStream = null;
    }
    state.micStream = null;
    state.displayStream = null;
    cleanupAudio();
    stopComposition();
    state.starting = false;
    setPhase('idle');
    applyModeUi();
    showError(message);
  };

  if (mode === 'screen') {
    try {
      displayStream = await requestDisplay(settings);
    } catch (error) {
      state.starting = false;
      setPhase('idle');
      applyModeUi();
      showError(screenError(error));
      return;
    }

    const displayTracks = displayStream ? displayStream.getVideoTracks() : [];
    if (!displayTracks.length) {
      stopStream(displayStream);
      state.starting = false;
      setPhase('idle');
      applyModeUi();
      showError('The browser returned a screen stream without a video track. Please try again.');
      return;
    }
    primaryTrack = displayTracks[0];
    state.displayStream = displayStream;
    state.displayVideo = els.screen;
    els.screen.srcObject = displayStream;
    els.screen.hidden = false;
    els.placeholder.hidden = true;
    els.stage.classList.add('has-stream');
    await els.screen.play().catch(() => {});

    try {
      await waitForVideo(els.screen);
    } catch (error) {
      stopStream(displayStream);
      cleanupAfterFailure();
      state.starting = false;
      setPhase('idle');
      applyModeUi();
      showError('The screen capture started but no picture arrived. Stop other screen-sharing apps and try again.');
      return;
    }

    source = {
      width: els.screen.videoWidth || displayTracks[0].getSettings().width || 1280,
      height: els.screen.videoHeight || displayTracks[0].getSettings().height || 720
    };

    if (settings.systemAudio && displayStream.getAudioTracks().length === 0) {
      warnings.push('No system or tab audio track was provided by the browser. Your browser or the selected source does not offer audio capture.');
    }
  } else if (mode === 'webcam') {
    /* Webcam-only: getUserMedia camera, never getDisplayMedia. */
    const ready = await ensureWebcam();
    if (!ready || !state.webcamStream || !state.webcamStream.getVideoTracks().length) {
      state.starting = false;
      setPhase('idle');
      applyModeUi();
      if (els.error.hidden) {
        showError('The webcam could not start. Allow camera access for this site, then try again.');
      }
      return;
    }
    primaryTrack = state.webcamStream.getVideoTracks()[0];
    els.screen.srcObject = state.webcamStream;
    els.screen.hidden = false;
    els.placeholder.hidden = true;
    els.stage.classList.add('has-stream');
    await els.screen.play().catch(() => {});
    try {
      await waitForVideo(els.screen);
    } catch (error) {
      failStart('The camera started but no picture arrived. Check that another app is not using the camera, then try again.');
      return;
    }
    const trackSettings = primaryTrack.getSettings ? primaryTrack.getSettings() : {};
    source = {
      width: els.screen.videoWidth || trackSettings.width || 1280,
      height: els.screen.videoHeight || trackSettings.height || 720
    };
  }

  if (settings.mic) {
    try {
      micStream = await requestMicrophone(settings);
      state.micStream = micStream;
      refreshDevices();
    } catch (error) {
      if (mode === 'voice') {
        const name = error && error.name ? error.name : '';
        failStart(
          name === 'NotAllowedError' || name === 'SecurityError'
            ? 'Microphone access was denied, and voice-only recording cannot continue without it. Allow the microphone for this site in your browser settings, then try again.'
            : 'No usable microphone was found, and voice-only recording cannot continue without it. Connect a microphone, then try again.'
        );
        return;
      }
      const name = error && error.name ? error.name : '';
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        warnings.push('Microphone access was denied. Recording continues without the microphone.');
      } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
        warnings.push('No usable microphone was found. Recording continues without it.');
      } else {
        warnings.push('The microphone could not start, so the recording continues without it.');
      }
      els.mic.checked = false;
    }
  }

  if (mode === 'screen' && settings.webcam) {
    const ready = await ensureWebcam();
    if (!ready) {
      settings.webcam = false;
      warnings.push('The webcam could not start. Recording continues with the screen only.');
    }
  }

  const audio = await buildAudioMix(mode === 'screen' ? displayStream : null, micStream, settings);
  const audioTracks = audio.tracks || [];
  state.outputAudioCount = audioTracks.length;
  state.audioDetected = false;
  state.levelPeak = 0;

  if (mode === 'voice' && !audioTracks.length) {
    failStart('The microphone started but produced no audio track, so there is nothing to record. Try again or choose another microphone.');
    return;
  }

  const audioProblem = settings.systemAudio && !audio.hasSystem && settings.mic && !audio.hasMic;
  if (audioProblem) {
    warnings.push('Neither microphone nor system audio was available, so this recording has no sound.');
  }

  const format = modeFormat(mode);
  let outputStream = null;
  let captured = '';
  let width = source.width;
  let height = source.height;

  try {
    if (mode === 'voice') {
      outputStream = new MediaStream(audioTracks);
      width = 0;
      height = 0;
      captured = `Voice only \u00b7 ${format.format}`;
      primaryTrack = micStream ? micStream.getAudioTracks()[0] : audioTracks[0];
    } else if (mode === 'webcam') {
      const requested = targetSize(source, settings.resolution);
      width = requested.width;
      height = requested.height;
      outputStream = new MediaStream([primaryTrack, ...audioTracks]);
      captured = `Webcam ${source.width} \u00d7 ${source.height} \u00b7 ${settings.fps} fps requested \u00b7 ${format.format}`;
      if (requested.width !== source.width || requested.height !== source.height) {
        captured += ' (camera size kept; live camera tracks are not resized here)';
        width = source.width;
        height = source.height;
      }
    } else if (settings.webcam) {
      const composition = startComposition(settings);
      width = composition.canvas.width;
      height = composition.canvas.height;
      const videoTrack = composition.canvas.captureStream(settings.fps).getVideoTracks()[0];
      if (!videoTrack) throw new Error('The browser could not capture the composition canvas.');
      state.compositionTrack = videoTrack;
      outputStream = new MediaStream([videoTrack, ...audioTracks]);
      captured = `Captured ${width} \u00d7 ${height} \u00b7 ${settings.fps} fps \u00b7 ${format.format} with webcam overlay`;
    } else {
      const displayTrack = displayStream.getVideoTracks()[0];
      await applyScreenConstraints(displayTrack, settings, source);
      const applied = displayTrack.getSettings();
      width = applied.width || source.width;
      height = applied.height || source.height;
      const appliedFps = Math.round(applied.frameRate || settings.fps);
      outputStream = new MediaStream([displayTrack, ...audioTracks]);
      captured = `Captured ${width} \u00d7 ${height} \u00b7 ${appliedFps} fps \u00b7 ${format.format}`;
      const requested = targetSize(source, settings.resolution);
      if (settings.resolution !== 'source' && requested.height < source.height && height > requested.height + 2) {
        captured += ' (source size kept; this browser cannot resize a live screen capture)';
      }
    }
  } catch (error) {
    failStart(error && error.message ? error.message : 'The recording could not be prepared.');
    return;
  }

  state.settings = settings;
  state.recordMime = format.mime;
  state.formatLabel = format.label;
  state.recordKind = format.kind;
  state.recordExt = format.ext;
  state.resultWidth = width;
  state.resultHeight = height;
  state.captured = captured;
  state.elapsed = 0;
  state.segmentStart = 0;
  state.micMuted = false;
  state.cancelRequested = false;
  state.finalized = false;
  state.chunks = [];
  state.measuredFps = 0;
  state.levelPeak = 0;

  let recorder = null;
  try {
    recorder = new MediaRecorder(
      outputStream,
      mode === 'voice'
        ? { mimeType: format.mime, audioBitsPerSecond: 128000 }
        : {
            mimeType: format.mime,
            videoBitsPerSecond: bitrateFor(width, height, settings.fps, settings.quality),
            audioBitsPerSecond: 128000
          }
    );
  } catch (error) {
    failStart('This browser refused the recording settings. Try a lower resolution or 30 FPS.');
    return;
  }

  state.recorder = recorder;
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) state.chunks.push(event.data);
  };
  recorder.onerror = () => {
    showError('Recording was interrupted by the browser. The material captured so far will be saved.');
    if (isActive()) stopRecording('error');
  };
  recorder.onstop = () => finalizeRecording();

  if (primaryTrack) rsTrackEnded(primaryTrack, mode);
  for (const track of audioTracks) {
    track.addEventListener('ended', () => {
      if (isActive()) showNotice('An audio track stopped while recording. The rest of the recording continues.');
    });
  }

  try {
    recorder.start(1000);
  } catch (error) {
    failStart('The recording could not start. Reload the page and try again.');
    return;
  }

  state.starting = false;
  state.segmentStart = performance.now();
  setPhase('recording');
  refreshStatus();
  startTicker();
  if (warnings.length) showNotice(warnings.join(' '));
  window.addEventListener('beforeunload', beforeUnload);
  els.mute.textContent = 'Mute mic';
  els.mute.setAttribute('aria-pressed', 'false');
  updateCapturedLine();
}

function rsTrackEnded(track, mode = 'screen') {
  track.addEventListener('ended', () => {
    if (state.phase !== 'recording' && state.phase !== 'paused') return;
    const messages = {
      screen: 'Screen sharing ended. The recording was stopped and everything captured so far was kept.',
      webcam: 'The camera stopped. The recording was stopped and everything captured so far was kept.',
      voice: 'The microphone stopped. The recording was stopped and everything captured so far was kept.'
    };
    showNotice(messages[mode] || messages.screen);
    stopRecording('ended');
  });
}

async function requestDisplay(settings) {
  const video = { frameRate: { ideal: settings.fps } };
  const audio = settings.systemAudio
    ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    : false;
  try {
    return await navigator.mediaDevices.getDisplayMedia({ video, audio });
  } catch (error) {
    if (error && (error.name === 'OverconstrainedError' || error.name === 'TypeError')) {
      return navigator.mediaDevices.getDisplayMedia({ video: true, audio });
    }
    throw error;
  }
}

async function requestMicrophone(settings) {
  const constraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true
  };
  if (settings.micDevice) constraints.deviceId = { exact: settings.micDevice };
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: constraints });
  } catch (error) {
    if (settings.micDevice && error && error.name === 'OverconstrainedError') {
      return navigator.mediaDevices.getUserMedia({ audio: true });
    }
    throw error;
  }
}

async function applyScreenConstraints(track, settings, source) {
  const requested = targetSize(source, settings.resolution);
  const constraints = { frameRate: { ideal: settings.fps } };
  if (settings.resolution !== 'source' && requested.height < source.height) {
    constraints.height = { ideal: requested.height };
    constraints.width = { ideal: requested.width };
  }
  try {
    await track.applyConstraints(constraints);
  } catch (error) {
    /* The source size is kept; this is reported in the captured summary. */
  }
}

function startTicker() {
  clearInterval(state.timerId);
  clearInterval(state.levelId);
  state.timerId = setInterval(() => {
    els.timer.textContent = formatClock(currentElapsed());
  }, 250);
  state.levelId = setInterval(() => {
    sampleAudio();
    if (state.phase === 'recording' || state.phase === 'paused') updateCapturedLine();
  }, 350);
  els.timer.textContent = '00:00';
  sampleAudio();
}

function currentElapsed() {
  if (state.phase === 'recording') return state.elapsed + (performance.now() - state.segmentStart);
  return state.elapsed;
}

function pauseRecording() {
  if (state.phase !== 'recording' || !state.recorder) return;
  try {
    state.recorder.pause();
  } catch (error) {
    showError('This browser could not pause the recording. Stop it to keep the file.');
    return;
  }
  state.elapsed += performance.now() - state.segmentStart;
  setPhase('paused');
  els.timer.textContent = formatClock(state.elapsed);
}

function resumeRecording() {
  if (state.phase !== 'paused' || !state.recorder) return;
  try {
    state.recorder.resume();
  } catch (error) {
    showError('This browser could not resume the recording. Stop it to keep the file.');
    return;
  }
  state.segmentStart = performance.now();
  setPhase('recording');
}

function stopRecording(reason = 'user') {
  if (!isActive()) return;
  if (state.phase === 'recording') state.elapsed += performance.now() - state.segmentStart;
  setPhase('stopping');
  refreshStatus(reason === 'ended' ? 'Screen sharing ended. Finishing the file…' : 'Finishing the recording…');
  clearInterval(state.timerId);
  clearInterval(state.levelId);
  sampleAudio();
  window.removeEventListener('beforeunload', beforeUnload);
  try {
    if (state.recorder && state.recorder.state !== 'inactive') state.recorder.stop();
    else finalizeRecording();
  } catch (error) {
    finalizeRecording();
  }
  clearTimeout(state.finalizedFallback);
  state.finalizedFallback = setTimeout(() => finalizeRecording(), 2500);
}

function cancelRecording() {
  if (!isActive()) return;
  state.cancelRequested = true;
  if (state.phase === 'recording') state.elapsed += performance.now() - state.segmentStart;
  setPhase('stopping');
  refreshStatus('Discarding the recording…');
  clearInterval(state.timerId);
  clearInterval(state.levelId);
  window.removeEventListener('beforeunload', beforeUnload);
  try {
    if (state.recorder && state.recorder.state !== 'inactive') state.recorder.stop();
    else finalizeRecording();
  } catch (error) {
    finalizeRecording();
  }
  clearTimeout(state.finalizedFallback);
  state.finalizedFallback = setTimeout(() => finalizeRecording(), 2500);
}

function finalizeRecording() {
  if (state.finalized) return;
  state.finalized = true;
  clearTimeout(state.finalizedFallback);

  const canceled = state.cancelRequested;
  const chunks = state.chunks;
  const mime = state.recordMime || caps.mime;
  const elapsed = state.elapsed;
  const audioDetected = state.audioDetected;
  const audioCount = state.outputAudioCount;

  state.chunks = [];
  state.cancelRequested = false;
  state.recorder = null;

  cleanupAudio();
  stopComposition();
  releaseCaptureStreams();
  clearInterval(state.timerId);
  clearInterval(state.levelId);

  if (canceled) {
    resetToIdle('Recording discarded. No file was created.');
    return;
  }

  if (!chunks.length) {
    resetToIdle();
    showError('No recording data was produced. The browser may have stopped the capture before anything arrived. Try again or choose a smaller resolution.');
    return;
  }

  const blob = new Blob(chunks, { type: mime });
  if (!blob.size) {
    resetToIdle();
    showError('The recording file is empty. This can happen if capture stopped immediately. Try again.');
    return;
  }

  const ext = state.recordExt || caps.ext;
  const mode = (state.settings && state.settings.mode) || state.mode;
  const name = filenameFor(ext, mode);
  const url = URL.createObjectURL(blob);
  const result = {
    blob,
    url,
    name,
    mime,
    formatLabel: state.formatLabel || caps.label,
    durationHint: elapsed / 1000,
    mode,
    kind: state.recordKind,
    width: state.resultWidth || 0,
    height: state.resultHeight || 0,
    hasAudio: audioCount > 0,
    audioDetected,
    measured: false
  };
  state.result = result;
  showResult(result);
  setPhase('ready');
  els.resultNote.hidden = false;
  if (result.hasAudio && !audioDetected) {
    els.resultNote.textContent = 'An audio track is included, but no sound was detected while recording. Check that the source was unmuted.';
  } else {
    els.resultNote.textContent = 'Saved locally in this tab. Nothing was uploaded.';
  }
}

function releaseCaptureStreams() {
  stopStream(state.displayStream);
  if (state.displayStream) {
    for (const track of state.displayStream.getTracks()) {
      track.onended = null;
    }
  }
  stopStream(state.micStream);
  stopStream(state.webcamStream);
  state.displayStream = null;
  state.micStream = null;
  state.webcamStream = null;
  state.displayVideo = null;

  els.screen.srcObject = null;
  els.screen.hidden = true;
  els.webcamPreviewVideo.srcObject = null;
  els.webcamPreview.hidden = true;
  els.placeholder.hidden = false;
  els.stage.classList.remove('has-stream');
  state.outputAudioCount = 0;
  state.captured = '';
  state.measuredFps = 0;
  updateCapturedLine();
}

function cleanupAudio() {
  if (state.mixDestination) {
    stopStream(state.mixDestination.stream);
  }
  if (state.audioContext) {
    try {
      state.audioContext.close();
    } catch (error) {
      /* already closed */
    }
  }
  state.audioContext = null;
  state.mixDestination = null;
  state.micGain = null;
  state.systemGain = null;
  state.analyser = null;
  state.audioBuffer = null;
  if (els.levelBar) els.levelBar.style.width = '0%';
}

function cleanupAfterFailure() {
  cleanupAudio();
  stopComposition();
  releaseCaptureStreams();
  clearInterval(state.timerId);
  clearInterval(state.levelId);
}

/* ------------------------------------------------------------------ */
/* Result, result actions and downloads                               */
/* ------------------------------------------------------------------ */

function showResult(result) {
  els.result.hidden = false;
  els.resultName.textContent = result.name;
  els.resultFormat.textContent = result.formatLabel;
  els.resultDuration.textContent = formatClock(result.durationHint * 1000);
  els.resultSize.textContent = formatBytes(result.blob.size);
  els.resultResolution.textContent = result.kind === 'audio' ? 'Audio only' : 'Reading…';
  els.resultAudio.textContent = result.hasAudio
    ? result.audioDetected
      ? 'Included · sound detected'
      : 'Included · no sound detected'
    : 'None';
  els.download.href = result.url;
  els.download.download = result.name;
  els.download.setAttribute('aria-disabled', 'false');

  if (result.kind === 'audio') {
    els.resultVideo.hidden = true;
    els.resultVideo.removeAttribute('src');
    if (els.resultAudioPlayer) {
      els.resultAudioPlayer.hidden = false;
      els.resultAudioPlayer.src = result.url;
      els.resultAudioPlayer.load();
      els.resultAudioPlayer.onloadedmetadata = () => {
        const duration = els.resultAudioPlayer.duration;
        if (Number.isFinite(duration) && duration > 0) {
          result.duration = duration;
          els.resultDuration.textContent = formatClock(duration * 1000);
        }
      };
    }
    return;
  }

  els.resultVideo.hidden = false;
  if (els.resultAudioPlayer) {
    els.resultAudioPlayer.hidden = true;
    els.resultAudioPlayer.removeAttribute('src');
  }
  els.resultVideo.src = result.url;
  els.resultVideo.load();

  const measure = async () => {
    const duration = await readVideoDuration(els.resultVideo, result.durationHint);
    result.duration = duration;
    result.width = els.resultVideo.videoWidth || result.width;
    result.height = els.resultVideo.videoHeight || result.height;
    els.resultDuration.textContent = formatClock((duration || result.durationHint) * 1000);
    els.resultResolution.textContent = result.width && result.height
      ? `${result.width} × ${result.height}`
      : 'Not reported';
  };
  els.resultVideo.onloadedmetadata = () => {
    measure();
  };
  setTimeout(measure, 600);
}

async function readVideoDuration(video, fallback) {
  try {
    if (Number.isFinite(video.duration) && video.duration > 0) return video.duration;
    /* MediaRecorder WebM files often report Infinity until the browser seeks
       to the end. Seek far past the end, then read the real duration. */
    if (video.duration === Infinity) {
      await new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          video.removeEventListener('seeked', done);
          resolve();
        };
        video.addEventListener('seeked', done, { once: true });
        video.currentTime = 1e7;
        setTimeout(done, 1200);
      });
      const measured = video.duration;
      video.currentTime = 0;
      if (Number.isFinite(measured) && measured > 0) return measured;
    }
  } catch (error) {
    /* fall through to the timer value */
  }
  return fallback;
}

function filenameFor(ext, mode = 'screen') {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  const kind = mode === 'voice' ? 'voice' : mode === 'webcam' ? 'webcam' : 'screen';
  return `letitedit-${kind}-recording-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}.${ext}`;
}

function discardResult() {
  if (state.result && state.result.url) {
    URL.revokeObjectURL(state.result.url);
  }
  state.result = null;
  els.result.hidden = true;
  els.resultVideo.pause();
  els.resultVideo.removeAttribute('src');
  els.resultVideo.load();
  els.resultVideo.hidden = false;
  if (els.resultAudioPlayer) {
    els.resultAudioPlayer.pause();
    els.resultAudioPlayer.removeAttribute('src');
    els.resultAudioPlayer.load();
    els.resultAudioPlayer.hidden = true;
  }
  els.download.removeAttribute('href');
  els.download.removeAttribute('download');
  els.download.setAttribute('aria-disabled', 'true');
}

function resetToIdle(message = '') {
  stopComposition();
  releaseCaptureStreams();
  cleanupAudio();
  clearInterval(state.timerId);
  clearInterval(state.levelId);
  state.elapsed = 0;
  state.micMuted = false;
  state.audioDetected = false;
  state.finalized = false;
  state.starting = false;
  els.timer.textContent = '00:00';
  els.mute.textContent = 'Mute mic';
  els.mute.setAttribute('aria-pressed', 'false');
  setPhase('idle');
  applyModeUi();
  if (message) showNotice(message);
}

function recordAgain() {
  discardResult();
  resetToIdle();
  els.start.focus();
}

function beforeUnload(event) {
  if (!isActive()) return;
  event.preventDefault();
  event.returnValue = '';
}

/* ------------------------------------------------------------------ */
/* Devices                                                            */
/* ------------------------------------------------------------------ */

async function refreshDevices() {
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== 'function') return;
  let devices = [];
  try {
    devices = await navigator.mediaDevices.enumerateDevices();
  } catch (error) {
    return;
  }
  const microphones = devices.filter((device) => device.kind === 'audioinput');
  const previous = els.micDevice.value;
  els.micDevice.innerHTML = '';
  const fallback = document.createElement('option');
  fallback.value = '';
  fallback.textContent = 'Default microphone';
  els.micDevice.appendChild(fallback);
  microphones.forEach((device, index) => {
    const option = document.createElement('option');
    option.value = device.deviceId;
    option.textContent = device.label || `Microphone ${index + 1}`;
    els.micDevice.appendChild(option);
  });
  if (previous && microphones.some((device) => device.deviceId === previous)) {
    els.micDevice.value = previous;
  }
}

/* ------------------------------------------------------------------ */
/* Wiring                                                             */
/* ------------------------------------------------------------------ */

function wire() {
  els.start.addEventListener('click', () => {
    startRecording();
  });
  els.pause.addEventListener('click', pauseRecording);
  els.resume.addEventListener('click', resumeRecording);
  els.stop.addEventListener('click', () => stopRecording('user'));
  els.cancel.addEventListener('click', cancelRecording);
  els.mute.addEventListener('click', toggleMicMute);
  els.again.addEventListener('click', recordAgain);
  els.discard.addEventListener('click', recordAgain);

  for (const radio of els.modeRadios) {
    radio.addEventListener('change', () => {
      if (!radio.checked || state.phase !== 'idle') return;
      state.mode = radio.value;
      if (state.mode === 'voice' && state.webcamStream) {
        /* Turn the camera fully off in voice-only mode. */
        releaseWebcam();
        els.webcam.checked = false;
      }
      clearMessages();
      applyModeUi();
      applyWebcamPreview();
      refreshStatus();
    });
  }

  els.webcam.addEventListener('change', async () => {
    if (state.phase !== 'idle' || state.mode !== 'screen') return;
    if (els.webcam.checked) {
      await ensureWebcam();
    } else {
      releaseWebcam();
    }
    applyWebcamPreview();
  });

  for (const button of els.positions) {
    button.addEventListener('click', () => setPosition(button.dataset.position));
  }

  els.webcamSize.addEventListener('input', () => {
    els.webcamSizeLabel.textContent = `${Math.round(Number(els.webcamSize.value))}% of frame height`;
    applyWebcamPreview();
  });
  els.webcamShape.addEventListener('change', applyWebcamPreview);
  els.micVolume.addEventListener('input', () => {
    const percent = Math.round(Number(els.micVolume.value));
    els.micVolumeLabel.textContent = `${percent}%`;
    if (state.micGain && !state.micMuted) {
      state.micGain.gain.value = clamp(percent / 100, 0, 1);
    }
  });

  els.download.addEventListener('click', (event) => {
    if (!state.result) {
      event.preventDefault();
      showError('There is no finished recording to download yet.');
    }
  });

  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
    navigator.mediaDevices.addEventListener('devicechange', refreshDevices);
  }

  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(() => applyWebcamPreview());
    observer.observe(els.stage);
  } else {
    window.addEventListener('resize', applyWebcamPreview);
  }

  window.addEventListener('pagehide', () => {
    if (state.result && state.result.url) URL.revokeObjectURL(state.result.url);
    stopComposition();
    releaseCaptureStreams();
    cleanupAudio();
  });

  setPosition(activePosition() || 'top-right');
  els.webcamSizeLabel.textContent = `${Math.round(Number(els.webcamSize.value))}% of frame height`;
  els.micVolumeLabel.textContent = `${Math.round(Number(els.micVolume.value))}%`;
  applyWebcamPreview();
}

function toggleMicMute() {
  if (!state.micStream) return;
  state.micMuted = !state.micMuted;
  for (const track of state.micStream.getAudioTracks()) {
    track.enabled = !state.micMuted;
  }
  if (state.micGain) {
    state.micGain.gain.value = state.micMuted ? 0 : state.settings ? state.settings.micVolume : 1;
  }
  els.mute.textContent = state.micMuted ? 'Unmute mic' : 'Mute mic';
  els.mute.setAttribute('aria-pressed', String(state.micMuted));
  refreshStatus();
}

/* ------------------------------------------------------------------ */
/* Public read-only debug surface (used by the automated tests)       */
/* ------------------------------------------------------------------ */

function exposeDebug() {
  window.__SR__ = {
    state: () => state.phase,
    debug: () => ({
      state: state.phase,
      mode: state.mode,
      recordKind: state.recordKind,
      capabilities: { ...caps },
      mimeType: state.recordMime || caps.mime,
      format: state.formatLabel || caps.label,
      chunks: state.chunks.length,
      tracks: {
        display: state.displayStream ? state.displayStream.getTracks().map((track) => track.readyState) : [],
        mic: state.micStream ? state.micStream.getTracks().map((track) => track.readyState) : [],
        webcam: state.webcamStream ? state.webcamStream.getTracks().map((track) => track.readyState) : []
      },
      audioTracks: state.outputAudioCount,
      audioDetected: state.audioDetected,
      captured: state.captured,
      measuredFps: state.measuredFps,
      result: state.result
        ? {
            size: state.result.blob.size,
            mime: state.result.mime,
            name: state.result.name,
            duration: state.result.duration || state.result.durationHint,
            width: state.result.width,
            height: state.result.height,
            hasAudio: state.result.hasAudio,
            audioDetected: state.result.audioDetected,
            mode: state.result.mode,
            kind: state.result.kind
          }
        : null
    })
  };
}

/* ------------------------------------------------------------------ */
/* Boot                                                               */
/* ------------------------------------------------------------------ */

detectCapabilities();
wire();
exposeDebug();
setPhase('idle');
applyModeUi();
refreshDevices();
els.formatNote.hidden = false;
