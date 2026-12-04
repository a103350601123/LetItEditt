/* Shared transcript helpers for the Audio & Video Transcription tool.
 *
 * The module is intentionally dependency-free so the same code can be used by
 * the page, the worker-facing controller and the Vitest unit suite. It is
 * exposed as a UMD-style global in the browser and as CommonJS in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TranscriptionUtils = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SENTENCE_END = /[.!?。！？؟۔…]["'”’»)\]]*\s*$/u;
  var PAUSE_SECONDS = 0.9;
  var MAX_SEGMENT_SECONDS = 14;
  var MAX_SEGMENT_CHARS = 240;

  function pad(value, length) {
    return String(value).padStart(length, '0');
  }

  function asNumber(value, fallback) {
    var number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  /* SRT uses a comma before milliseconds, WebVTT uses a dot. */
  function formatTime(seconds, separator) {
    var safe = Math.max(0, asNumber(seconds, 0));
    var totalMs = Math.round(safe * 1000);
    var hours = Math.floor(totalMs / 3600000);
    var minutes = Math.floor((totalMs % 3600000) / 60000);
    var secs = Math.floor((totalMs % 60000) / 1000);
    var millis = totalMs % 1000;
    return (
      pad(hours, 2) +
      ':' +
      pad(minutes, 2) +
      ':' +
      pad(secs, 2) +
      separator +
      pad(millis, 3)
    );
  }

  function formatSrtTime(seconds) {
    return formatTime(seconds, ',');
  }

  function formatVttTime(seconds) {
    return formatTime(seconds, '.');
  }

  function isCjkChar(char) {
    return /[\u3000-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/u.test(char);
  }

  /* Whisper word tokens usually start with a space. Sentence chunks may not.
   * Join both forms without gluing Latin words together, and without inserting
   * spaces inside Chinese, Japanese or Korean text. */
  function joinText(left, right) {
    var next = String(right == null ? '' : right);
    var current = String(left == null ? '' : left);
    if (!current) return next.replace(/^\s+/u, '');
    if (!next) return current;
    if (/[\s([{'"“‘«-]$/u.test(current)) return current + next;
    if (/^[\s.,!?;:)\]}%…،۔؟、。！？»]/u.test(next)) return current + next;
    if (isCjkChar(current.slice(-1)) || isCjkChar(next.charAt(0))) {
      return current + next;
    }
    return current + ' ' + next;
  }

  function normalizeChunks(chunks) {
    var words = [];
    if (!Array.isArray(chunks)) return words;
    for (var i = 0; i < chunks.length; i += 1) {
      var chunk = chunks[i];
      if (!chunk || !Array.isArray(chunk.timestamp)) continue;
      var text = String(chunk.text == null ? '' : chunk.text);
      if (!text.trim()) continue;
      var start = asNumber(chunk.timestamp[0], null);
      if (start === null) continue;
      var end = asNumber(chunk.timestamp[1], start);
      if (end < start) end = start;
      words.push({ text: text, start: start, end: end });
    }
    return words;
  }

  /* Group Whisper chunks into readable, editable transcript segments. The
   * grouping is deterministic: sentence punctuation, a pause of at least 0.9 s,
   * 14 seconds or 240 characters ends a segment. */
  function buildSegments(chunks) {
    var words = normalizeChunks(chunks);
    var segments = [];
    var current = null;

    function flush() {
      if (!current) return;
      var text = current.text.replace(/[ \t]+/gu, ' ').trim();
      if (text) {
        segments.push({
          start: current.start,
          end: current.end,
          text: text,
          words: current.words
        });
      }
      current = null;
    }

    for (var i = 0; i < words.length; i += 1) {
      var word = words[i];
      if (!current) {
        current = { start: word.start, end: word.end, text: '', words: [] };
      } else if (
        current.words.length &&
        word.start - current.end > PAUSE_SECONDS
      ) {
        flush();
        current = { start: word.start, end: word.end, text: '', words: [] };
      }

      current.text = joinText(current.text, word.text);
      current.words.push(word);
      current.end = Math.max(current.end, word.end);

      var duration = current.end - current.start;
      var trimmed = word.text.trim();
      if (
        SENTENCE_END.test(trimmed) ||
        duration >= MAX_SEGMENT_SECONDS ||
        current.text.length >= MAX_SEGMENT_CHARS
      ) {
        flush();
      }
    }
    flush();
    return segments;
  }

  function segmentsToText(segments) {
    if (!Array.isArray(segments)) return '';
    return segments
      .map(function (segment) {
        return String(segment && segment.text ? segment.text : '').trim();
      })
      .filter(Boolean)
      .join('\n');
  }

  function cueText(text) {
    return String(text == null ? '' : text)
      .replace(/\r\n?/gu, '\n')
      .replace(/\s*\n\s*/gu, ' ')
      .trim();
  }

  function validSegments(segments) {
    if (!Array.isArray(segments)) return [];
    return segments.filter(function (segment) {
      return (
        segment &&
        Number.isFinite(Number(segment.start)) &&
        Number.isFinite(Number(segment.end)) &&
        cueText(segment.text)
      );
    });
  }

  function segmentsToSrt(segments) {
    var cues = validSegments(segments);
    if (!cues.length) return '';
    return (
      cues
        .map(function (segment, index) {
          var start = Math.max(0, Number(segment.start));
          var end = Math.max(start + 0.05, Number(segment.end));
          return (
            String(index + 1) +
            '\n' +
            formatSrtTime(start) +
            ' --> ' +
            formatSrtTime(end) +
            '\n' +
            cueText(segment.text) +
            '\n'
          );
        })
        .join('\n') + '\n'
    );
  }

  function segmentsToVtt(segments) {
    var cues = validSegments(segments);
    if (!cues.length) return '';
    return (
      'WEBVTT\n\n' +
      cues
        .map(function (segment) {
          var start = Math.max(0, Number(segment.start));
          var end = Math.max(start + 0.05, Number(segment.end));
          return (
            formatVttTime(start) +
            ' --> ' +
            formatVttTime(end) +
            '\n' +
            cueText(segment.text) +
            '\n'
          );
        })
        .join('\n') +
      '\n'
    );
  }

  function formatBytes(bytes) {
    var value = Number(bytes);
    if (!Number.isFinite(value) || value <= 0) return '0 B';
    var units = ['B', 'KB', 'MB', 'GB'];
    var index = 0;
    while (value >= 1024 && index < units.length - 1) {
      value /= 1024;
      index += 1;
    }
    var decimals = index === 0 ? 0 : value >= 10 ? 0 : 1;
    return value.toFixed(decimals) + ' ' + units[index];
  }

  function formatDuration(seconds) {
    var total = Math.max(0, Math.round(asNumber(seconds, 0)));
    var hours = Math.floor(total / 3600);
    var minutes = Math.floor((total % 3600) / 60);
    var secs = total % 60;
    if (hours > 0) {
      return hours + ':' + pad(minutes, 2) + ':' + pad(secs, 2);
    }
    return minutes + ':' + pad(secs, 2);
  }

  return {
    formatTime: formatTime,
    formatSrtTime: formatSrtTime,
    formatVttTime: formatVttTime,
    formatBytes: formatBytes,
    formatDuration: formatDuration,
    joinText: joinText,
    buildSegments: buildSegments,
    segmentsToText: segmentsToText,
    segmentsToSrt: segmentsToSrt,
    segmentsToVtt: segmentsToVtt
  };
});
