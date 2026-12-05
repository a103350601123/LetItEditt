/* SVG export for the current frame.
 *
 * Text is emitted as real SVG <text> elements positioned from the same layout
 * the canvas renderer uses, so the result stays sharp and editable. Complex
 * per-character motion is frozen at the current playhead; raster backgrounds
 * (image or video) are embedded as a data URL because SVG cannot reference a
 * local video frame directly.
 */

import { layoutLayer, fontStack, cssFont } from './render.js';
import { animationState } from './anim.js';

const XML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;'
};

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => XML_ESCAPES[char]);
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : 0;
}

function parseColor(input) {
  if (typeof input !== 'string') return { r: 255, g: 255, b: 255, a: 1 };
  const value = input.trim();
  if (value.startsWith('#')) {
    let hex = value.slice(1);
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    const int = parseInt(hex.slice(0, 6), 16);
    if (!Number.isFinite(int)) return { r: 255, g: 255, b: 255, a: 1 };
    return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255, a: 1 };
  }
  const match = value.match(/rgba?\(([^)]+)\)/i);
  if (match) {
    const parts = match[1].split(',').map((part) => Number(part.trim()));
    return {
      r: parts[0] || 0,
      g: parts[1] || 0,
      b: parts[2] || 0,
      a: parts[3] === undefined ? 1 : parts[3]
    };
  }
  return { r: 255, g: 255, b: 255, a: 1 };
}

function rgba(color) {
  const c = parseColor(color);
  return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + c.a + ')';
}

function gradientPoints(box, angle) {
  const radians = ((Number(angle) || 135) * Math.PI) / 180;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const length = Math.abs(box.w * Math.cos(radians)) + Math.abs(box.h * Math.sin(radians));
  const dx = Math.cos(radians) * length * 0.5;
  const dy = Math.sin(radians) * length * 0.5;
  return { x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy };
}

function backgroundMarkup(project, media, defs) {
  const bg = project.background || { type: 'solid', color: '#0f172a' };
  const { width, height } = project;
  if (bg.type === 'transparent') return '';
  if (bg.type === 'gradient') {
    const points = gradientPoints({ x: 0, y: 0, w: width, h: height }, bg.angle);
    defs.push(
      '<linearGradient id="bg-gradient" gradientUnits="userSpaceOnUse" x1="' +
        num(points.x1) +
        '" y1="' +
        num(points.y1) +
        '" x2="' +
        num(points.x2) +
        '" y2="' +
        num(points.y2) +
        '"><stop offset="0" stop-color="' +
        esc(bg.from || '#0f172a') +
        '"/><stop offset="1" stop-color="' +
        esc(bg.to || '#1d4ed8') +
        '"/></linearGradient>'
    );
    return '<rect width="' + width + '" height="' + height + '" fill="url(#bg-gradient)"/>';
  }
  if ((bg.type === 'image' || bg.type === 'video') && media) {
    const source = bg.type === 'image' ? media.bgImage : media.bgVideo;
    if (source) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(1600, width);
      canvas.height = Math.round((canvas.width / width) * height);
      const ctx = canvas.getContext('2d');
      const sw = source.videoWidth || source.naturalWidth || source.width;
      const sh = source.videoHeight || source.naturalHeight || source.height;
      if (sw && sh) {
        const scale = Math.max(canvas.width / sw, canvas.height / sh);
        ctx.drawImage(
          source,
          (canvas.width - sw * scale) / 2,
          (canvas.height - sh * scale) / 2,
          sw * scale,
          sh * scale
        );
        return (
          '<image width="' +
          width +
          '" height="' +
          height +
          '" preserveAspectRatio="xMidYMid slice" href="' +
          canvas.toDataURL('image/png') +
          '"/>'
        );
      }
    }
  }
  return '<rect width="' + width + '" height="' + height + '" fill="' + esc(bg.color || '#0f172a') + '"/>';
}

function filterMarkup(defs, index, style, state) {
  const filters = [];
  if (state.blur > 0.3) {
    filters.push(
      '<filter id="blur-' +
        index +
        '" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="' +
        num(state.blur) +
        '"/></filter>'
    );
  }
  if (style.shadow && style.shadow.blur > 0) {
    filters.push(
      '<filter id="shadow-' +
        index +
        '" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="' +
        num(style.shadow.x || 0) +
        '" dy="' +
        num(style.shadow.y || 0) +
        '" stdDeviation="' +
        num((style.shadow.blur || 0) / 2) +
        '" flood-color="' +
        esc(style.shadow.color || 'rgba(0,0,0,.45)') +
        '"/></filter>'
    );
  }
  const glow = Math.max(state.glow || 0, (style.glow && style.glow.blur) || 0);
  if (glow > 0.3) {
    filters.push(
      '<filter id="glow-' +
        index +
        '" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="' +
        num(glow / 2) +
        '" result="glow"/><feMerge><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
    );
  }
  defs.push(...filters);
  const names = [];
  if (state.blur > 0.3) names.push('url(#blur-' + index + ')');
  if (style.shadow && style.shadow.blur > 0) names.push('url(#shadow-' + index + ')');
  if (glow > 0.3) names.push('url(#glow-' + index + ')');
  return names.join(' ');
}

function clipMarkup(defs, index, clip, layout) {
  if (!clip) return '';
  const box = layout.box;
  const pad = layout.fontSize * 0.35;
  const x = box.x - pad;
  const y = box.y - pad;
  const w = box.w + pad * 2;
  const h = box.h + pad * 2;
  const p = Math.min(1, Math.max(0, clip.p));
  let shape = '';
  if (clip.type === 'circle') {
    const radius = Math.sqrt(w * w + h * h) * 0.5 * p;
    shape =
      '<circle cx="' + num(box.x + box.w / 2) + '" cy="' + num(box.y + box.h / 2) + '" r="' + num(radius) + '"/>';
  } else if (clip.type === 'line' || clip.type === 'mask' || clip.type === 'wipe' || clip.type === 'brush') {
    shape = '<rect x="' + num(x) + '" y="' + num(y) + '" width="' + num(w * p) + '" height="' + num(h) + '"/>';
  } else if (clip.type === 'band') {
    const band = Math.max(4, h * 0.14);
    shape =
      '<rect x="' +
      num(x) +
      '" y="' +
      num(y + (h + band) * p - band) +
      '" width="' +
      num(w) +
      '" height="' +
      num(band) +
      '"/>';
  } else {
    shape = '<rect x="' + num(x) + '" y="' + num(y) + '" width="' + num(w) + '" height="' + num(h * p) + '"/>';
  }
  defs.push('<clipPath id="clip-' + index + '">' + shape + '</clipPath>');
  return 'clip-path="url(#clip-' + index + ')"';
}

export function buildSvg(project, time, media) {
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 8;
  const ctx = canvas.getContext('2d');
  const defs = [];
  const body = [backgroundMarkup(project, media, defs)];
  let gradientId = 0;

  for (const layer of project.layers.filter((item) => item.visible)) {
    const layout = layoutLayer(layer, project, ctx);
    const layerState = animationState(layer, time, 0, Math.max(1, layout.unitCount));
    const style = layer.style;
    const clip = clipMarkup(defs, layer.id, layerState.clip, layout);
    const filter = filterMarkup(defs, layer.id, style, layerState);
    const rotation = Number(layer.rotation) || 0;
    const transform =
      'rotate(' + num(rotation) + ' ' + num(layout.centerX) + ' ' + num(layout.centerY) + ')';

    const parts = [];
    parts.push('<g transform="' + transform + '" opacity="' + num(layer.opacity) + '" ' + clip + '>');

    if (style.background && style.background.enabled) {
      const pad = Math.max(0, Number(style.background.padding) || 0);
      const radius = Math.max(0, Number(style.background.radius) || 0);
      parts.push(
        '<rect x="' +
          num(layout.box.x - pad) +
          '" y="' +
          num(layout.box.y - pad) +
          '" width="' +
          num(layout.box.w + pad * 2) +
          '" height="' +
          num(layout.box.h + pad * 2) +
          '" rx="' +
          num(radius) +
          '" fill="' +
          esc(style.background.color || '#0f172a') +
          '"/>'
      );
    }

    let fill = esc(style.color || '#ffffff');
    if (style.gradient && style.gradient.enabled) {
      const id = 'text-gradient-' + gradientId++;
      const points = gradientPoints(layout.box, style.gradient.angle);
      defs.push(
        '<linearGradient id="' +
          id +
          '" gradientUnits="userSpaceOnUse" x1="' +
          num(points.x1) +
          '" y1="' +
          num(points.y1) +
          '" x2="' +
          num(points.x2) +
          '" y2="' +
          num(points.y2) +
          '"><stop offset="0" stop-color="' +
          esc(style.gradient.from) +
          '"/><stop offset="0.5" stop-color="' +
          esc(style.gradient.via || style.gradient.from) +
          '"/><stop offset="1" stop-color="' +
          esc(style.gradient.to) +
          '"/></linearGradient>'
      );
      fill = 'url(#' + id + ')';
    }

    const family = fontStack(style.font);
    const fontWeight = style.weight || 400;
    const fontSize = Math.max(6, style.size);
    const stroke =
      style.stroke && style.stroke.width > 0
        ? ' stroke="' + esc(style.stroke.color || '#ffffff') + '" stroke-width="' + num(style.stroke.width) + '"'
        : '';

    for (const unit of layout.units) {
      let index = unit.index;
      if (layer.animation.reverse) index = Math.max(0, layout.unitCount - 1 - index);
      const state = animationState(layer, time, index, Math.max(1, layout.unitCount));
      if (state.alpha <= 0.01) continue;
      const unitFilter = filterMarkup(defs, layer.id + '-' + unit.index, style, state);
      const unitTransform =
        'translate(' +
        num(state.dx) +
        ' ' +
        num(state.dy) +
        ') translate(' +
        num(unit.cx) +
        ' ' +
        num(unit.cy) +
        ') rotate(' +
        num(state.rot) +
        ') skewX(' +
        num((state.skewX || 0) * 57.2958) +
        ') scale(' +
        num(Math.max(0.01, state.sx)) +
        ' ' +
        num(Math.max(0.01, state.sy)) +
        ') translate(' +
        num(-unit.cx) +
        ' ' +
        num(-unit.cy) +
        ')';
      parts.push(
        '<g transform="' +
          unitTransform +
          '" opacity="' +
          num(state.alpha) +
          '"' +
          (unitFilter ? ' filter="' + unitFilter + '"' : '') +
          '>'
      );
      for (const glyph of unit.glyphs) {
        if (glyph.char === ' ' || glyph.char === '\t') continue;
        parts.push(
          '<text x="' +
            num(glyph.left) +
            '" y="' +
            num(glyph.baseline) +
            '" font-family="' +
            esc(family) +
            '" font-size="' +
            num(fontSize) +
            '" font-weight="' +
            fontWeight +
            '"' +
            (style.italic ? ' font-style="italic"' : '') +
            ' fill="' +
            fill +
            '"' +
            stroke +
            '>' +
            esc(glyph.char) +
            '</text>'
        );
      }
      parts.push('</g>');
    }

    if (layerState.sparkle) {
      for (let i = 0; i < 12; i += 1) {
        const seed = i * 9.71;
        const x = layout.box.x + (Math.sin(seed) * 0.5 + 0.5) * layout.box.w;
        const y = layout.box.y + (Math.cos(seed * 1.3) * 0.5 + 0.5) * layout.box.h;
        const pulse = 0.5 + 0.5 * Math.sin(time * 4 + i * 1.4);
        parts.push(
          '<circle cx="' + num(x) + '" cy="' + num(y) + '" r="' + num(1.5 + pulse * 3.5) + '" fill="' +
            esc(style.stroke.color || '#fef3c7') +
            '" opacity="' + num(0.25 + pulse * 0.65) + '"/>'
        );
      }
    }

    parts.push('</g>');
    body.push(parts.join(''));
  }

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    project.width +
    '" height="' +
    project.height +
    '" viewBox="0 0 ' +
    project.width +
    ' ' +
    project.height +
    '" role="img" aria-label="Exported text animation frame">' +
    (defs.length ? '<defs>' + defs.join('') + '</defs>' : '') +
    body.join('') +
    '</svg>'
  );
}
