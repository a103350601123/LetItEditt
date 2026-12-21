/* Canvas renderer for the animated text studio.
 *
 * The renderer is deliberately plain Canvas 2D: no GPU requirement, no WebGL,
 * no animation library. Text is laid out once, then each character/word/line
 * is drawn with the transform produced by the selected animation primitive.
 */

import { GOOGLE_FONTS, SYSTEM_FONTS } from './fonts-data.js';
import { animationState } from './anim.js';

const FONT_INFO = new Map(
  [...GOOGLE_FONTS, ...SYSTEM_FONTS].map((font) => [font.family, font])
);

const FALLBACKS = {
  sans: 'system-ui, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  display: 'Impact, "Arial Black", sans-serif',
  handwriting: '"Segoe Script", "Comic Sans MS", cursive',
  script: '"Segoe Script", "Brush Script MT", cursive',
  mono: '"Cascadia Mono", Consolas, monospace',
  rounded: 'system-ui, "Segoe UI", sans-serif',
  retro: '"Courier New", monospace',
  decorative: 'Impact, fantasy',
  condensed: '"Arial Narrow", Impact, sans-serif'
};

let fontEpoch = 0;
const layoutCache = new Map();
const MAX_LAYOUT_CACHE = 60;

export function bumpFontEpoch() {
  fontEpoch += 1;
  layoutCache.clear();
}

export function fontStack(family) {
  const info = FONT_INFO.get(family);
  const fallback = FALLBACKS[info ? info.category : 'sans'] || FALLBACKS.sans;
  if (info && !info.google) return info.stack || fallback;
  return '"' + family + '", ' + fallback;
}

export function cssFont(layer) {
  const style = layer.style;
  return (
    (style.italic ? 'italic ' : '') +
    (style.weight || 400) +
    ' ' +
    Math.max(6, style.size) +
    'px ' +
    fontStack(style.font)
  );
}

export function defaultStyle() {
  return {
    font: 'Anton',
    weight: 400,
    size: 120,
    letterSpacing: 2,
    lineHeight: 1.08,
    align: 'center',
    uppercase: true,
    italic: false,
    color: '#ffffff',
    gradient: {
      enabled: false,
      from: '#fef08a',
      via: '#fb7185',
      to: '#818cf8',
      angle: 90
    },
    stroke: { width: 0, color: '#0f172a' },
    shadow: { blur: 18, color: 'rgba(2,6,23,.45)', x: 0, y: 10 },
    glow: { blur: 0, color: '#38bdf8' },
    background: { enabled: false, color: '#0f172a', radius: 18, padding: 24 }
  };
}

export function defaultAnimation() {
  return {
    presetId: 'slide-up',
    entrance: 'slide',
    exit: 'fade',
    unit: 'word',
    duration: 1,
    delay: 0,
    stagger: 0.1,
    easing: 'easeOutCubic',
    direction: 'up',
    distance: 90,
    fromScale: 0.6,
    toScale: 1,
    rotate: 0,
    blur: 12,
    glow: 0,
    bounce: 1,
    loop: false,
    repeat: 1,
    hold: 2,
    reverse: false,
    axis: 'y',
    scramble: false,
    cursor: false
  };
}

export function createLayer(text = 'MAKE IT MOVE') {
  return {
    id: 'layer-' + Math.random().toString(36).slice(2, 9),
    name: 'Headline',
    text,
    visible: true,
    x: 0.5,
    y: 0.5,
    width: 0.82,
    rotation: 0,
    opacity: 1,
    style: defaultStyle(),
    animation: defaultAnimation()
  };
}

export function createDefaultProject() {
  const layer = createLayer();
  return {
    version: 1,
    name: 'Untitled project',
    width: 1280,
    height: 720,
    fps: 30,
    duration: 4,
    background: {
      type: 'gradient',
      color: '#0f172a',
      from: '#0f172a',
      to: '#1d4ed8',
      angle: 135
    },
    layers: [layer],
    selectedId: layer.id
  };
}

/* Arabic/Hebrew-script text (Urdu, Arabic, Persian, Hebrew, ...) joins
 * letters inside a word. Animating or drawing it character by character
 * breaks those joins and reverses the reading order, so a layer that
 * contains RTL script is laid out right-to-left and a 'char' animation
 * unit is promoted to 'word'. Letter-spacing is ignored for such layers
 * for the same joining reason. */
const RTL_SCRIPT = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

export function containsRtlScript(text) {
  return RTL_SCRIPT.test(String(text || ''));
}

export function effectiveUnit(text, unit) {
  if (unit === 'char' && containsRtlScript(text)) return 'word';
  return unit;
}

function transformText(layer) {
  const style = layer.style;
  return style.uppercase ? String(layer.text).toUpperCase() : String(layer.text);
}

function measureSpaced(ctx, text, letterSpacing) {
  if (!text) return 0;
  const base = ctx.measureText(text).width;
  return base + Math.max(0, text.length - 1) * letterSpacing;
}

function layoutKey(layer, width, height) {
  const s = layer.style;
  return JSON.stringify([
    layer.text,
    layer.width,
    layer.x,
    layer.y,
    width,
    height,
    s.font,
    s.weight,
    s.size,
    s.letterSpacing,
    s.lineHeight,
    s.align,
    s.uppercase,
    s.italic,
    layer.animation && layer.animation.unit,
    fontEpoch
  ]);
}

export function layoutLayer(layer, project, ctx) {
  const key = layoutKey(layer, project.width, project.height);
  const cached = layoutCache.get(key);
  if (cached) return cached;

  const style = layer.style;
  const text = transformText(layer);
  const rtl = containsRtlScript(text);
  const unit = effectiveUnit(text, layer.animation.unit);
  ctx.save();
  ctx.font = cssFont(layer);
  if ('direction' in ctx) ctx.direction = rtl ? 'rtl' : 'ltr';
  const fontSize = Math.max(6, style.size);
  const lineHeight = fontSize * Math.max(0.7, style.lineHeight);
  const spacing = rtl ? 0 : Number(style.letterSpacing) || 0;
  const boxWidth = Math.max(40, layer.width * project.width);
  const maxWidth = Math.max(20, boxWidth);
  const paragraphs = text.split('\n');
  const lines = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/(\s+)/).filter((part) => part.length > 0);
    let current = '';
    const flush = () => {
      if (current !== '' || lines.length === 0) {
        lines.push(current);
        current = '';
      }
    };
    for (const part of words) {
      const candidate = current + part;
      if (measureSpaced(ctx, candidate.trimEnd(), spacing) > maxWidth && current.trim() !== '') {
        lines.push(current.trimEnd());
        current = part.trimStart();
      } else {
        current = candidate;
      }
    }
    lines.push(current.trimEnd());
  }

  if (lines.length === 0) lines.push('');

  const totalHeight = lines.length * lineHeight;
  const centerX = layer.x * project.width;
  const centerY = layer.y * project.height;
  const boxLeft = centerX - boxWidth / 2;
  const boxTop = centerY - totalHeight / 2;
  const box = { x: boxLeft, y: boxTop, w: boxWidth, h: totalHeight };

  const laidOut = [];
  const units = [];
  let globalIndex = 0;

  lines.forEach((lineText, lineIndex) => {
    const metrics = ctx.measureText(lineText || 'M');
    const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.8;
    const descent = metrics.actualBoundingBoxDescent || fontSize * 0.2;
    const baseline = boxTop + lineIndex * lineHeight + (lineHeight - (ascent + descent)) / 2 + ascent;
    const lineWidth = measureSpaced(ctx, lineText, spacing);
    let startX = boxLeft;
    if (style.align === 'center') startX = boxLeft + (boxWidth - lineWidth) / 2;
    else if (style.align === 'right') startX = boxLeft + boxWidth - lineWidth;

    const glyphs = [];
    let x = startX;
    for (let i = 0; i < lineText.length; i += 1) {
      const char = lineText[i];
      const width = ctx.measureText(char).width;
      glyphs.push({
        char,
        left: x,
        cx: x + width / 2,
        width,
        baseline,
        lineIndex,
        index: i
      });
      x += width + spacing;
    }

    if (rtl) {
      /* Reposition glyphs right-to-left: words keep logical order for
       * staggering, but each word's box sits where RTL reading puts it,
       * sized by the joined word measurement rather than isolated
       * letter widths. */
      let cursorRight = startX + lineWidth;
      const segments = lineText.match(/\s+|\S+/g) || [];
      let glyphIndex = 0;
      for (const segment of segments) {
        const segmentGlyphs = glyphs.slice(glyphIndex, glyphIndex + segment.length);
        glyphIndex += segment.length;
        const segmentWidth = ctx.measureText(segment).width;
        const segmentLeft = cursorRight - segmentWidth;
        if (/^\s+$/.test(segment)) {
          let spaceX = segmentLeft;
          for (const glyph of segmentGlyphs) {
            glyph.left = spaceX;
            glyph.cx = spaceX + glyph.width / 2;
            spaceX += glyph.width;
          }
        } else {
          const isolatedTotal =
            segmentGlyphs.reduce((sum, glyph) => sum + glyph.width, 0) || segmentWidth || 1;
          let cumulative = 0;
          for (const glyph of segmentGlyphs) {
            const isolatedWidth = glyph.width;
            const scaledWidth = (isolatedWidth / isolatedTotal) * segmentWidth;
            glyph.left =
              segmentLeft + segmentWidth - ((cumulative + isolatedWidth) / isolatedTotal) * segmentWidth;
            glyph.width = scaledWidth;
            glyph.cx = glyph.left + scaledWidth / 2;
            cumulative += isolatedWidth;
          }
        }
        cursorRight = segmentLeft;
      }
    }

    const lineUnits = [];
    if (unit === 'char') {
      for (const glyph of glyphs) {
        if (glyph.char.trim() === '') continue;
        const unit = {
          text: glyph.char,
          cx: glyph.cx,
          cy: baseline - fontSize * 0.34,
          glyphs: [glyph],
          index: globalIndex++
        };
        lineUnits.push(unit);
      }
    } else if (unit === 'word') {
      let group = [];
      const pushGroup = () => {
        if (!group.length) return;
        const left = Math.min(...group.map((g) => g.left));
        const right = Math.max(...group.map((g) => g.left + g.width));
        const unit = {
          text: group.map((g) => g.char).join(''),
          cx: (left + right) / 2,
          cy: baseline - fontSize * 0.34,
          glyphs: group,
          index: globalIndex++
        };
        lineUnits.push(unit);
        group = [];
      };
      for (const glyph of glyphs) {
        if (glyph.char.trim() === '') {
          pushGroup();
        } else {
          group.push(glyph);
        }
      }
      pushGroup();
    } else if (unit === 'line') {
      const unit = {
        text: lineText,
        cx: startX + lineWidth / 2,
        cy: baseline - fontSize * 0.34,
        glyphs,
        index: globalIndex++
      };
      lineUnits.push(unit);
    }

    laidOut.push({
      text: lineText,
      width: lineWidth,
      startX,
      baseline,
      ascent,
      descent,
      glyphs,
      units: lineUnits
    });
    units.push(...lineUnits);
  });

  if (unit === 'all') {
    units.length = 0;
    const glyphs = laidOut.flatMap((line) => line.glyphs);
    units.push({
      text,
      cx: centerX,
      cy: centerY,
      glyphs,
      index: 0
    });
  }

  ctx.restore();

  const result = {
    box,
    lines: laidOut,
    units,
    unitCount: units.length,
    rtl,
    effectiveUnit: unit,
    centerX,
    centerY,
    fontSize,
    lineHeight
  };
  if (layoutCache.size > MAX_LAYOUT_CACHE) layoutCache.clear();
  layoutCache.set(key, result);
  return result;
}

function parseColor(input) {
  if (typeof input !== 'string') return { r: 255, g: 255, b: 255, a: 1 };
  const value = input.trim();
  if (value.startsWith('#')) {
    let hex = value.slice(1);
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    const num = parseInt(hex.slice(0, 6), 16);
    if (!Number.isFinite(num)) return { r: 255, g: 255, b: 255, a: 1 };
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255, a: 1 };
  }
  const match = value.match(/rgba?\(([^)]+)\)/i);
  if (match) {
    const parts = match[1].split(',').map((n) => Number(n.trim()));
    return { r: parts[0] || 0, g: parts[1] || 0, b: parts[2] || 0, a: parts[3] === undefined ? 1 : parts[3] };
  }
  return { r: 255, g: 255, b: 255, a: 1 };
}

function rgbString({ r, g, b }, alpha = 1) {
  return 'rgba(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ',' + alpha + ')';
}

function mix(a, b, t) {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
    a: a.a + (b.a - a.a) * t
  };
}

function gradientSample(gradient, ratio) {
  const from = parseColor(gradient.from);
  const via = parseColor(gradient.via || gradient.from);
  const to = parseColor(gradient.to);
  if (ratio <= 0.5) return mix(from, via, ratio * 2);
  return mix(via, to, (ratio - 0.5) * 2);
}

function colorForGlyph(layer, glyph, layout, state) {
  const style = layer.style;
  const box = layout.box;
  const ratio = Math.min(1, Math.max(0, (glyph.cx - box.x) / Math.max(1, box.w)));
  let color;
  if (style.gradient && style.gradient.enabled) {
    color = gradientSample(style.gradient, ratio);
  } else {
    color = parseColor(style.color);
  }
  if (state && state.shine) {
    const shine = Number(state.shine);
    const distance = Math.abs(ratio - shine);
    if (distance < 0.18) {
      const amount = (1 - distance / 0.18) * 0.85;
      color = mix(color, { r: 255, g: 255, b: 255, a: 1 }, amount);
    }
  }
  return color;
}

function drawGlyphs(ctx, layer, layout, unit, state, time, colorMode) {
  const style = layer.style;
  const a = layer.animation;
  const spacing = Number(style.letterSpacing) || 0;
  const fontSize = layout.fontSize;

  ctx.save();
  ctx.translate(unit.cx + state.dx, unit.cy + state.dy);
  if (state.rot) ctx.rotate((state.rot * Math.PI) / 180);
  if (state.skewX || state.skewY) {
    ctx.transform(1, state.skewY || 0, state.skewX || 0, 1, 0, 0);
  }
  ctx.scale(Math.max(0.01, state.sx), Math.max(0.01, state.sy));
  ctx.globalAlpha *= Math.max(0, state.alpha);
  if (state.blur > 0.35) ctx.filter = 'blur(' + state.blur.toFixed(1) + 'px)';

  const glow = Math.max(state.glow || 0, style.glow.blur || 0);
  const shadow = style.shadow;

  /* RTL words/lines are drawn as one joined string, never letter by
   * letter, so Arabic-script joins survive. The string is centred in
   * the unit's laid-out span. */
  let drawList = unit.glyphs;
  if (layout.rtl && unit.glyphs.length > 1 && unit.text && unit.text.trim() !== '') {
    ctx.font = cssFont(layer);
    if ('direction' in ctx) ctx.direction = 'rtl';
    /* One joined string per line, so multi-line 'all' units keep both
     * their line breaks and their letter joins. Glyphs are stored in
     * logical order, so joining a line's glyphs rebuilds its text. */
    const byLine = new Map();
    for (const glyph of unit.glyphs) {
      if (!byLine.has(glyph.lineIndex)) byLine.set(glyph.lineIndex, []);
      byLine.get(glyph.lineIndex).push(glyph);
    }
    drawList = [...byLine.values()]
      .filter((group) => group.some((g) => g.char.trim() !== ''))
      .map((group) => {
        const text = group.map((g) => g.char).join('');
        const measured = ctx.measureText(text).width;
        const left = Math.min(...group.map((g) => g.left));
        const right = Math.max(...group.map((g) => g.left + g.width));
        const first = group[0];
        return {
          char: text,
          left: left + Math.max(0, (right - left - measured) / 2),
          cx: unit.cx,
          width: measured,
          baseline: first.baseline,
          lineIndex: first.lineIndex,
          index: first.index
        };
      });
  }

  for (const glyph of drawList) {
    if (glyph.char === ' ' || glyph.char === '\t') continue;
    let char = glyph.char;
    if (state.decode > 0.02 && !(layout.rtl && char.length > 1)) {
      const seed = glyph.index * 5.13 + glyph.lineIndex * 11.7 + Math.floor(time * 24) * 0.73;
      const rnd = Math.abs(Math.sin(seed) * 43758.5453) % 1;
      if (rnd < state.decode) {
        const glyphs = '#%&@$*+=-/<>01ABCDEF';
        char = glyphs[Math.floor(rnd * glyphs.length) % glyphs.length];
      }
    }
    const x = glyph.left - unit.cx;
    const y = glyph.baseline - unit.cy;
    const color = colorForGlyph(layer, glyph, layout, state);

    ctx.textAlign = 'left';
    if ('direction' in ctx) ctx.direction = layout.rtl ? 'rtl' : 'ltr';
    ctx.textBaseline = 'alphabetic';
    ctx.font = cssFont(layer);

    if (state.extrude > 0) {
      const shade = mix(color, { r: 4, g: 6, b: 16, a: 1 }, 0.72);
      for (let depth = state.extrude; depth >= 1; depth -= 1) {
        ctx.fillStyle = rgbString(shade, 1);
        ctx.fillText(char, x + depth, y + depth);
      }
    }

    if (state.rgb > 0.5) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha *= 0.5;
      ctx.fillStyle = '#ff2d55';
      ctx.fillText(char, x - state.rgb, y);
      ctx.fillStyle = '#00e5ff';
      ctx.fillText(char, x + state.rgb, y);
      ctx.restore();
    }

    if (glow > 0.5) {
      ctx.save();
      ctx.shadowColor = style.glow.color || color;
      ctx.shadowBlur = glow;
      ctx.fillStyle = rgbString(color, 1);
      ctx.fillText(char, x, y);
      ctx.restore();
    }

    if (shadow && shadow.blur > 0) {
      ctx.shadowColor = shadow.color || 'rgba(0,0,0,.5)';
      ctx.shadowBlur = shadow.blur;
      ctx.shadowOffsetX = shadow.x || 0;
      ctx.shadowOffsetY = shadow.y || 0;
    } else {
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    }

    if (colorMode === 'stroke' || (style.stroke && style.stroke.width > 0 && style.strokeOnly)) {
      ctx.strokeStyle = style.stroke.color || '#ffffff';
      ctx.lineWidth = Math.max(0.5, style.stroke.width || 1);
      ctx.strokeText(char, x, y);
    }

    if (!style.strokeOnly) {
      ctx.fillStyle = rgbString(color, 1);
      ctx.fillText(char, x, y);
    }

    if (style.stroke && style.stroke.width > 0) {
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      ctx.strokeStyle = style.stroke.color || '#ffffff';
      ctx.lineWidth = style.stroke.width;
      ctx.strokeText(char, x, y);
    }
  }

  ctx.restore();
}

function clipLayer(ctx, clip, layout, time) {
  const box = layout.box;
  const pad = layout.fontSize * 0.35;
  const left = box.x - pad;
  const top = box.y - pad;
  const width = box.w + pad * 2;
  const height = box.h + pad * 2;
  const p = Math.min(1, Math.max(0, clip.p));
  ctx.beginPath();
  if (clip.type === 'circle') {
    const radius = Math.sqrt(width * width + height * height) * 0.5 * p;
    ctx.arc(box.x + box.w / 2, box.y + box.h / 2, radius, 0, Math.PI * 2);
  } else if (clip.type === 'band') {
    const bandHeight = Math.max(4, height * 0.14);
    const y = top + (height + bandHeight) * p - bandHeight;
    ctx.rect(left, y, width, bandHeight);
  } else if (clip.type === 'line') {
    const x = left + width * p;
    ctx.rect(left, top - 2, Math.max(0, x - left), height + 4);
  } else if (clip.type === 'mask') {
    ctx.rect(left, top, width * p, height);
  } else if (clip.type === 'ribbon') {
    ctx.moveTo(left, top + height * (1 - p));
    ctx.lineTo(left + width, top + height * (1 - p) - height * 0.12);
    ctx.lineTo(left + width, top + height);
    ctx.lineTo(left, top + height);
    ctx.closePath();
  } else if (clip.type === 'brush') {
    const steps = 8;
    const stepWidth = width / steps;
    ctx.moveTo(left, top);
    for (let i = 0; i < steps; i += 1) {
      const x = left + stepWidth * (i + 1);
      const edge = top + Math.sin(i * 1.7 + time * 0.2) * 4;
      ctx.lineTo(Math.min(left + width * p, x), edge);
      ctx.lineTo(Math.min(left + width * p, x), top + height);
    }
    ctx.lineTo(left, top + height);
    ctx.closePath();
  } else if (clip.direction === 'right') {
    ctx.rect(left, top, width * p, height);
  } else if (clip.direction === 'left') {
    ctx.rect(left + width * (1 - p), top, width * p, height);
  } else if (clip.direction === 'down') {
    ctx.rect(left, top, width, height * p);
  } else {
    ctx.rect(left, top, width, height * p);
  }
  ctx.clip();
}

function drawLayerBackground(ctx, layer, layout, state) {
  const bg = layer.style.background;
  if (!bg || !bg.enabled) return;
  const pad = Math.max(0, Number(bg.padding) || 0);
  const radius = Math.max(0, Number(bg.radius) || 0);
  const x = layout.box.x - pad;
  const y = layout.box.y - pad;
  const w = layout.box.w + pad * 2;
  const h = layout.box.h + pad * 2;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, state.alpha);
  ctx.fillStyle = bg.color || '#0f172a';
  const r = Math.min(radius, Math.min(w, h) / 2);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.fill();
  ctx.restore();
}

function drawSparkles(ctx, layout, time, color) {
  const box = layout.box;
  const count = 12;
  ctx.save();
  ctx.fillStyle = color || '#fef3c7';
  for (let i = 0; i < count; i += 1) {
    const seed = i * 9.71;
    const x = box.x + (Math.sin(seed) * 0.5 + 0.5) * box.w;
    const y = box.y + (Math.cos(seed * 1.3) * 0.5 + 0.5) * box.h;
    const pulse = 0.5 + 0.5 * Math.sin(time * 4 + i * 1.4);
    const radius = 1.5 + pulse * 3.5;
    ctx.globalAlpha = 0.25 + pulse * 0.65;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBackground(ctx, project, time, media) {
  const bg = project.background || { type: 'solid', color: '#0f172a' };
  const { width, height } = project;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  if (bg.type === 'transparent') {
    ctx.restore();
    return;
  }
  if (bg.type === 'gradient') {
    const angle = ((Number(bg.angle) || 135) * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const length = Math.abs(width * Math.cos(angle)) + Math.abs(height * Math.sin(angle));
    const dx = Math.cos(angle) * length * 0.5;
    const dy = Math.sin(angle) * length * 0.5;
    const gradient = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    gradient.addColorStop(0, bg.from || '#0f172a');
    gradient.addColorStop(1, bg.to || '#1d4ed8');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  } else if (bg.type === 'image' && media && media.bgImage && media.bgImage.complete) {
    drawCover(ctx, media.bgImage, width, height);
  } else if (bg.type === 'video' && media && media.bgVideo && media.bgVideo.readyState >= 2) {
    drawCover(ctx, media.bgVideo, width, height);
  } else {
    ctx.fillStyle = bg.color || '#0f172a';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}

function drawCover(ctx, source, width, height) {
  const sw = source.videoWidth || source.naturalWidth || source.width;
  const sh = source.videoHeight || source.naturalHeight || source.height;
  if (!sw || !sh) return;
  const scale = Math.max(width / sw, height / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.drawImage(source, (width - dw) / 2, (height - dh) / 2, dw, dh);
}

export function renderProject(ctx, project, time, options = {}) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawBackground(ctx, project, time, options.media);

  const layers = project.layers.filter((layer) => layer.visible);
  let flash = 0;
  for (const layer of layers) {
    const layout = layoutLayer(layer, project, ctx);
    const layerState = animationState(layer, time, 0, Math.max(1, layout.unitCount));
    flash = Math.max(flash, layerState.flash || 0);

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
    ctx.translate(layout.centerX, layout.centerY);
    ctx.rotate(((Number(layer.rotation) || 0) * Math.PI) / 180);
    ctx.translate(-layout.centerX, -layout.centerY);

    const clip = layerState.clip;
    if (clip) {
      ctx.save();
      clipLayer(ctx, clip, layout, time);
    }

    drawLayerBackground(ctx, layer, layout, layerState);

    const units = layout.units;
    for (const unit of units) {
      let unitIndex = unit.index;
      if (layer.animation.reverse) unitIndex = Math.max(0, layout.unitCount - 1 - unitIndex);
      const state = animationState(layer, time, unitIndex, Math.max(1, layout.unitCount));
      drawGlyphs(ctx, layer, layout, unit, state, time, options.colorMode || 'fill');
    }

    if (layerState.sparkle) drawSparkles(ctx, layout, time, layer.style.stroke.color);

    if (clip) ctx.restore();

    /* Typewriter cursor. The layer-level state above uses unit 0, so the
     * cursor is timed from the layer itself rather than from that unit. */
    if (layer.animation.cursor && layerState.outProgress < 1) {
      const a = layer.animation;
      const typingEnd =
        Math.max(0, Number(a.delay) || 0) +
        Math.max(0.05, Number(a.duration) || 1) +
        Math.max(0, layout.unitCount - 1) * Math.max(0, Number(a.stagger) || 0);
      const cursorUntil = typingEnd + Math.max(0, Number(a.hold) || 0);
      if (time >= Math.max(0, Number(a.delay) || 0) && time <= cursorUntil) {
        const lastLine = layout.lines[layout.lines.length - 1];
        if (lastLine) {
          const visible = units.filter(
            (u) => animationState(layer, time, u.index, layout.unitCount).alpha > 0.5
          );
          const lastUnit = visible[visible.length - 1];
          const lastGlyph = lastUnit ? lastUnit.glyphs[lastUnit.glyphs.length - 1] : null;
          const x = lastGlyph
            ? layout.rtl
              ? Math.min(...lastUnit.glyphs.map((g) => g.left)) - 8
              : lastGlyph.left + lastGlyph.width + 4
            : lastLine.startX;
          const blink = Math.floor(time * 2.2) % 2 === 0;
          if (blink) {
            ctx.fillStyle = layer.style.color || '#ffffff';
            ctx.fillRect(
              x,
              lastLine.baseline - layout.fontSize * 0.78,
              Math.max(2, layout.fontSize * 0.08),
              layout.fontSize * 0.92
            );
          }
        }
      }
    }

    ctx.restore();
  }

  if (flash > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.85, flash).toFixed(3) + ')';
    ctx.fillRect(0, 0, project.width, project.height);
    ctx.restore();
  }

  ctx.restore();
}

export function renderFrame(canvas, project, time, options = {}) {
  if (!canvas) return;
  if (canvas.width !== project.width || canvas.height !== project.height) {
    canvas.width = project.width;
    canvas.height = project.height;
  }
  const ctx = canvas.getContext('2d', { alpha: true });
  renderProject(ctx, project, time, options);
}

export function getLayerBox(layer, project, ctx) {
  const layout = layoutLayer(layer, project, ctx);
  return layout.box;
}

export function projectHash(project) {
  return JSON.stringify({
    width: project.width,
    height: project.height,
    background: project.background,
    layers: project.layers.map((layer) => ({
      text: layer.text,
      x: layer.x,
      y: layer.y,
      width: layer.width,
      rotation: layer.rotation,
      opacity: layer.opacity,
      style: layer.style,
      animation: layer.animation
    }))
  });
}
