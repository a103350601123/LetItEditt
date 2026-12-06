/* CV & Resume Builder — shared canvas renderer.
 *
 * The preview, the PDF export and the template thumbnails all call this file.
 * The DOCX export uses the same data and section order, with a real Word table
 * for sidebar templates and an embedded photograph, so the Word file is a
 * genuine editable document rather than a renamed PDF.
 */

import { getLanguage, getTemplate, ENTRY_FIELDS } from './cv-templates.js';

export const CV_PAGE = {
  width: 1240,
  height: 1754,
  widthPt: 595.28,
  heightPt: 841.89,
  margin: 82
};

function isRtl(lang) {
  return lang.dir === 'rtl';
}

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }
}

function setFont(ctx, weight, size, family) {
  ctx.font = `${weight} ${Math.max(6, Math.round(size))}px ${family}`;
}

function drawAligned(ctx, text, x, y, width, align, rtl) {
  let effective = align || (rtl ? 'right' : 'left');
  if (rtl && align === 'left') effective = 'right';
  ctx.textAlign = effective === 'center' ? 'center' : effective === 'right' ? 'right' : 'left';
  const drawX = effective === 'center' ? x + width / 2 : effective === 'right' ? x + width : x;
  ctx.fillText(text, drawX, y);
}

function wrapText(ctx, text, maxWidth) {
  const source = String(text || '').replace(/\r\n?/g, '\n');
  const lines = [];
  for (const paragraph of source.split('\n')) {
    if (!paragraph.trim()) { lines.push(''); continue; }
    const words = paragraph.trim().split(/\s+/);
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth || !line) {
        if (!line && ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const char of word) {
            if (ctx.measureText(chunk + char).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = char;
            } else {
              chunk += char;
            }
          }
          line = chunk;
        } else {
          line = test;
        }
      } else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

export function formatCvDate(value, language) {
  const lang = getLanguage(language);
  const text = String(value || '').trim();
  if (!text) return '';
  if (/^(present|current|now|ongoing)$/i.test(text)) return lang.labels.present;
  if (/^\d{4}-\d{2}$/.test(text)) {
    const [year, month] = text.split('-').map(Number);
    try {
      return new Intl.DateTimeFormat(lang.locale, { month: 'short', year: 'numeric' }).format(new Date(year, month - 1, 1));
    } catch {
      return text;
    }
  }
  return text;
}

export function formatCvRange(start, end, language) {
  const from = formatCvDate(start, language);
  const to = formatCvDate(end, language);
  if (from && to) return `${from} – ${to}`;
  return from || to || '';
}

function hasContent(entry) {
  return Object.entries(entry).some(([key, value]) => key !== 'id' && typeof value === 'string' && value.trim());
}

function contactLines(personal) {
  return [
    personal.email,
    personal.phone,
    personal.location,
    personal.website,
    personal.linkedin
  ].map((value) => String(value || '').trim()).filter(Boolean);
}

/* ------------------------------------------------------------------------- */
/* Block builders                                                            */
/* ------------------------------------------------------------------------- */

function sectionTitleBlock(section, lang, template, sidebar = false) {
  return {
    type: 'sectionTitle',
    title: section.title || lang.labels[section.type] || section.type,
    style: sidebar ? 'sidebar' : template.sectionStyle,
    sidebar
  };
}

function entryHeaderFor(type, entry, lang, template) {
  const dates = formatCvRange(entry.start, entry.end, lang.code) || entry.year || '';
  const base = {
    type: 'entryHeader',
    dates,
    timeline: Boolean(template.timeline),
    keepWithNext: true,
    sidebar: false
  };
  switch (type) {
    case 'experience':
      return { ...base, title: entry.role, subtitle: entry.company, meta: entry.location };
    case 'education':
      return { ...base, title: entry.degree, subtitle: entry.institution, meta: entry.location };
    case 'projects':
      return { ...base, title: entry.name, subtitle: entry.role, meta: entry.link };
    case 'certifications':
      return { ...base, title: entry.name, subtitle: entry.issuer, meta: '' };
    case 'achievements':
      return { ...base, title: entry.title, subtitle: '', meta: '' };
    case 'awards':
      return { ...base, title: entry.title, subtitle: entry.issuer, meta: '' };
    case 'volunteer':
      return { ...base, title: entry.role, subtitle: entry.organization, meta: entry.location };
    case 'references':
      return { ...base, title: entry.name, subtitle: entry.role, meta: entry.contact };
    case 'custom':
    default:
      return { ...base, title: entry.heading, subtitle: entry.subheading, meta: '' };
  }
}

function sectionBlocks(section, lang, template, { sidebar = false } = {}) {
  if (!section.visible) return [];
  const blocks = [sectionTitleBlock(section, lang, template, sidebar)];
  if (section.type === 'skills') {
    blocks.push({ type: 'skills', items: (section.items || []).filter(Boolean), style: sidebar ? 'sidebar' : template.skillsStyle, sidebar });
    return blocks;
  }
  if (section.type === 'languages') {
    blocks.push({ type: 'list', items: (section.items || []).filter(Boolean), sidebar });
    return blocks;
  }
  for (const entry of section.entries || []) {
    if (!hasContent(entry)) continue;
    const header = entryHeaderFor(section.type, entry, lang, template);
    if (sidebar) header.sidebar = true;
    blocks.push(header);
    if (section.type === 'experience' || section.type === 'volunteer') {
      const bullets = String(entry.bullets || '').split('\n').map((line) => line.trim()).filter(Boolean);
      bullets.forEach((text) => blocks.push({ type: 'bullet', text, sidebar }));
    }
    const description = entry.details || entry.description || '';
    if (description) blocks.push({ type: 'paragraph', text: description, color: template.muted, sidebar });
  }
  return blocks;
}

export function buildMainBlocks(resume, template, language) {
  const lang = getLanguage(language);
  const blocks = [];
  if (String(resume.personal.summary || '').trim()) {
    blocks.push({ type: 'sectionTitle', title: lang.labels.summary, style: template.sectionStyle, sidebar: false });
    blocks.push({ type: 'paragraph', text: resume.personal.summary, color: template.text, sidebar: false });
  }
  const sidebarTypes = template.columns !== 'none' ? new Set(['skills', 'languages']) : new Set();
  for (const section of resume.sections || []) {
    if (sidebarTypes.has(section.type)) continue;
    blocks.push(...sectionBlocks(section, lang, template));
  }
  return blocks;
}

export function buildSidebarBlocks(resume, template, language) {
  const lang = getLanguage(language);
  const blocks = [];
  const contact = contactLines(resume.personal);
  if (contact.length) {
    blocks.push({ type: 'sectionTitle', title: lang.labels.contact, style: 'sidebar', sidebar: true });
    contact.forEach((line) => blocks.push({ type: 'contactLine', text: line, sidebar: true }));
  }
  for (const section of resume.sections || []) {
    if (section.type === 'skills' || section.type === 'languages') {
      blocks.push(...sectionBlocks(section, lang, template, { sidebar: true }));
    }
  }
  return blocks;
}

/* ------------------------------------------------------------------------- */
/* Measurement                                                               */
/* ------------------------------------------------------------------------- */

function measureSectionTitle(ctx, block, width, template) {
  if (block.style === 'pill') return template.compact ? 32 : 36;
  if (block.style === 'sidebar') return 30;
  return template.compact ? 30 : 34;
}

function measureEntryHeader(ctx, block, width, template, lang) {
  const compact = template.compact;
  let height = compact ? 21 : 24;
  if (block.subtitle) height += compact ? 18 : 20;
  if (block.meta) height += compact ? 16 : 18;
  if (block.dates && template.entryStyle === 'dates-below') height += 18;
  return height + 6;
}

function measureParagraph(ctx, block, width, template) {
  const size = block.sidebar ? 11 : (template.compact ? 11.5 : 12.5);
  setFont(ctx, '400', size, template.fontBody);
  const lines = wrapText(ctx, block.text || '', width);
  return lines.length * (size * 1.45) + 6;
}

function measureBullet(ctx, block, width, template) {
  const size = block.sidebar ? 10.5 : (template.compact ? 11 : 12);
  setFont(ctx, '400', size, template.fontBody);
  const lines = wrapText(ctx, block.text || '', Math.max(20, width - 16));
  return lines.length * (size * 1.4) + 5;
}

function measureSkills(ctx, block, width, template) {
  const items = block.items || [];
  if (!items.length) return 0;
  const size = block.sidebar ? 10.5 : (template.compact ? 11 : 12);
  setFont(ctx, '600', size, template.fontBody);
  const style = block.style;
  if (style === 'chips') {
    let x = 0;
    let rows = 1;
    const gap = 7;
    const padding = 10;
    for (const item of items) {
      const w = ctx.measureText(item).width + padding * 2;
      if (x > 0 && x + w > width) { rows += 1; x = 0; }
      x += w + gap;
    }
    return rows * (size + 15) + 4;
  }
  if (style === 'columns' || style === 'sidebar') {
    return Math.ceil(items.length / (style === 'sidebar' ? 1 : 2)) * (size * 1.7) + 4;
  }
  if (style === 'bars') return items.length * (size * 1.9) + 4;
  setFont(ctx, '400', size, template.fontBody);
  const lines = wrapText(ctx, items.join(' · '), width);
  return lines.length * (size * 1.55) + 4;
}

function measureList(ctx, block, width, template) {
  const items = block.items || [];
  if (!items.length) return 0;
  const size = block.sidebar ? 10.5 : (template.compact ? 11 : 12);
  return Math.ceil(items.length / (block.sidebar ? 1 : 2)) * (size * 1.7) + 4;
}

function measureContactLine(ctx, block, width, template) {
  return 20;
}

function measureBlock(ctx, block, width, template, lang) {
  switch (block.type) {
    case 'sectionTitle': return measureSectionTitle(ctx, block, width, template);
    case 'entryHeader': return measureEntryHeader(ctx, block, width, template, lang);
    case 'paragraph': return measureParagraph(ctx, block, width, template);
    case 'bullet': return measureBullet(ctx, block, width, template);
    case 'skills': return measureSkills(ctx, block, width, template);
    case 'list': return measureList(ctx, block, width, template);
    case 'contactLine': return measureContactLine(ctx, block, width, template);
    case 'divider': return 16;
    case 'spacer': return block.height || 8;
    default: return 0;
  }
}

/* ------------------------------------------------------------------------- */
/* Drawing                                                                   */
/* ------------------------------------------------------------------------- */

function drawSectionTitle(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const compact = template.compact;
  const size = block.style === 'sidebar' ? 11 : (compact ? 13 : 14);
  const height = measureSectionTitle(ctx, block, width, template);
  const title = block.title || '';
  const color = block.style === 'sidebar' ? template.sidebarText : template.accent;
  setFont(ctx, '700', size, template.fontHead);
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  if (block.style === 'pill') {
    ctx.save();
    ctx.fillStyle = template.accentSoft;
    roundRect(ctx, x, y, width, height - 6, 9);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = template.accent;
    drawAligned(ctx, title.toUpperCase(), x + 12, y + height - 14, width - 24, rtl ? 'right' : 'left', rtl);
    return height;
  }
  if (block.style === 'bar') {
    ctx.save();
    ctx.fillStyle = template.accent;
    const barX = rtl ? x + width - 4 : x;
    ctx.fillRect(barX, y + 3, 4, height - 12);
    ctx.restore();
    drawAligned(ctx, title.toUpperCase(), x + (rtl ? 0 : 14), y + height - 12, width - 14, rtl ? 'right' : 'left', rtl);
    return height;
  }
  if (block.style === 'smallcaps') {
    ctx.save();
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.4px';
    drawAligned(ctx, title.toUpperCase(), x, y + height - 12, width, rtl ? 'right' : 'left', rtl);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#dbe7f4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + height - 4);
    ctx.lineTo(x + width, y + height - 4);
    ctx.stroke();
    ctx.restore();
    return height;
  }
  if (block.style === 'plain') {
    drawAligned(ctx, title.toUpperCase(), x, y + height - 12, width, rtl ? 'right' : 'left', rtl);
    return height;
  }
  if (block.style === 'sidebar') {
    drawAligned(ctx, title.toUpperCase(), x, y + height - 12, width, rtl ? 'right' : 'left', rtl);
    ctx.save();
    ctx.strokeStyle = 'rgba(226,232,240,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + height - 4);
    ctx.lineTo(x + width, y + height - 4);
    ctx.stroke();
    ctx.restore();
    return height;
  }
  drawAligned(ctx, title.toUpperCase(), x, y + height - 12, width, rtl ? 'right' : 'left', rtl);
  ctx.save();
  ctx.strokeStyle = template.accent;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y + height - 4);
  ctx.lineTo(x + width, y + height - 4);
  ctx.stroke();
  ctx.restore();
  return height;
}

function drawEntryHeader(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const compact = template.compact;
  const titleSize = compact ? 14.5 : 16;
  const subSize = compact ? 11.5 : 12.5;
  const metaSize = compact ? 10 : 10.5;
  const height = measureEntryHeader(ctx, block, width, template, lang);
  if (block.timeline) {
    ctx.save();
    ctx.strokeStyle = template.accentSoft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rtl ? x + width - 8 : x + 8, y - 2);
    ctx.lineTo(rtl ? x + width - 8 : x + 8, y + height);
    ctx.stroke();
    ctx.fillStyle = template.accent;
    ctx.beginPath();
    ctx.arc(rtl ? x + width - 8 : x + 8, y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const indent = block.timeline ? 22 : 0;
  const contentX = rtl ? x : x + indent;
  const contentWidth = width - indent;
  setFont(ctx, '700', titleSize, template.fontHead);
  ctx.fillStyle = template.text;
  drawAligned(ctx, block.title || '', contentX, y + titleSize, contentWidth, rtl ? 'right' : 'left', rtl);
  let cursor = y + titleSize + (compact ? 13 : 15);
  if (block.dates && template.entryStyle === 'dates-right') {
    setFont(ctx, '600', metaSize, template.fontBody);
    ctx.fillStyle = template.muted;
    drawAligned(ctx, block.dates, contentX, y + titleSize, contentWidth, rtl ? 'left' : 'right', rtl);
  }
  if (block.subtitle) {
    setFont(ctx, '600', subSize, template.fontBody);
    ctx.fillStyle = template.accent;
    const inlineDates = template.entryStyle === 'dates-inline' && block.dates ? `  ·  ${block.dates}` : '';
    drawAligned(ctx, `${block.subtitle}${inlineDates}`, contentX, cursor, contentWidth, rtl ? 'right' : 'left', rtl);
    cursor += compact ? 16 : 18;
  } else if (block.dates && template.entryStyle === 'dates-inline') {
    setFont(ctx, '600', metaSize, template.fontBody);
    ctx.fillStyle = template.muted;
    drawAligned(ctx, block.dates, contentX, cursor, contentWidth, rtl ? 'right' : 'left', rtl);
    cursor += compact ? 16 : 18;
  }
  if (block.meta) {
    setFont(ctx, '400', metaSize, template.fontBody);
    ctx.fillStyle = template.muted;
    drawAligned(ctx, block.meta, contentX, cursor, contentWidth, rtl ? 'right' : 'left', rtl);
    cursor += compact ? 14 : 16;
  }
  if (block.dates && template.entryStyle === 'dates-below') {
    setFont(ctx, '600', metaSize, template.fontBody);
    ctx.fillStyle = template.muted;
    drawAligned(ctx, block.dates, contentX, cursor, contentWidth, rtl ? 'right' : 'left', rtl);
  }
  return height;
}

function drawParagraph(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const size = block.sidebar ? 11 : (template.compact ? 11.5 : 12.5);
  setFont(ctx, '400', size, template.fontBody);
  ctx.fillStyle = block.sidebar ? template.sidebarText : (block.color || template.text);
  const lines = wrapText(ctx, block.text || '', width);
  lines.forEach((line, index) => {
    drawAligned(ctx, line, x, y + size + index * size * 1.45, width, rtl ? 'right' : 'left', rtl);
  });
  return lines.length * size * 1.45 + 6;
}

function drawBullet(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const size = block.sidebar ? 10.5 : (template.compact ? 11 : 12);
  setFont(ctx, '400', size, template.fontBody);
  ctx.fillStyle = block.sidebar ? template.sidebarText : template.muted;
  const lines = wrapText(ctx, block.text || '', Math.max(20, width - 16));
  const bulletX = rtl ? x + width - 5 : x + 4;
  ctx.beginPath();
  ctx.arc(bulletX, y + size * 0.62, 2.2, 0, Math.PI * 2);
  ctx.fill();
  lines.forEach((line, index) => {
    drawAligned(ctx, line, rtl ? x : x + 14, y + size + index * size * 1.4, width - 14, rtl ? 'right' : 'left', rtl);
  });
  return lines.length * size * 1.4 + 5;
}

function drawSkills(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const items = block.items || [];
  if (!items.length) return 0;
  const size = block.sidebar ? 10.5 : (template.compact ? 11 : 12);
  const style = block.style;
  const color = block.sidebar ? template.sidebarText : template.text;
  setFont(ctx, '600', size, template.fontBody);
  if (style === 'chips') {
    const gap = 7;
    const padding = 10;
    let cx = x;
    let cy = y;
    let rowHeight = size + 15;
    for (const item of items) {
      const w = ctx.measureText(item).width + padding * 2;
      if (cx > x && cx + w > x + width) { cx = x; cy += rowHeight; }
      ctx.save();
      ctx.fillStyle = block.sidebar ? 'rgba(255,255,255,.12)' : template.accentSoft;
      roundRect(ctx, cx, cy, w, size + 10, 999);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = block.sidebar ? template.sidebarText : template.accent;
      ctx.textAlign = 'left';
      ctx.fillText(item, cx + padding, cy + size + 1);
      cx += w + gap;
    }
    return Math.ceil((cy - y) / rowHeight + 1) * rowHeight + 4;
  }
  if (style === 'columns') {
    const columnWidth = width / 2;
    items.forEach((item, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const cx = x + column * columnWidth;
      const cy = y + size + row * size * 1.7;
      ctx.fillStyle = template.accent;
      ctx.beginPath();
      ctx.arc(rtl ? cx + columnWidth - 6 : cx + 3, cy - size * 0.35, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      drawAligned(ctx, item, rtl ? cx : cx + 12, cy, columnWidth - 12, rtl ? 'right' : 'left', rtl);
    });
    return Math.ceil(items.length / 2) * size * 1.7 + 4;
  }
  if (style === 'bars') {
    items.forEach((item, index) => {
      const cy = y + size + index * size * 1.9;
      ctx.fillStyle = color;
      drawAligned(ctx, item, x, cy, width - 70, rtl ? 'right' : 'left', rtl);
      ctx.save();
      ctx.fillStyle = block.sidebar ? 'rgba(255,255,255,.18)' : template.accentSoft;
      roundRect(ctx, rtl ? x + 8 : x + width - 58, cy - 7, 50, 5, 999);
      ctx.fill();
      ctx.fillStyle = template.accent;
      roundRect(ctx, rtl ? x + 8 : x + width - 58, cy - 7, 32, 5, 999);
      ctx.fill();
      ctx.restore();
    });
    return items.length * size * 1.9 + 4;
  }
  if (style === 'sidebar') {
    items.forEach((item, index) => {
      const cy = y + size + index * size * 1.7;
      ctx.fillStyle = template.sidebarText;
      drawAligned(ctx, `•  ${item}`, x, cy, width, rtl ? 'right' : 'left', rtl);
    });
    return items.length * size * 1.7 + 4;
  }
  setFont(ctx, '400', size, template.fontBody);
  ctx.fillStyle = color;
  const lines = wrapText(ctx, items.join(' · '), width);
  lines.forEach((line, index) => {
    drawAligned(ctx, line, x, y + size + index * size * 1.55, width, rtl ? 'right' : 'left', rtl);
  });
  return lines.length * size * 1.55 + 4;
}

function drawList(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const items = block.items || [];
  if (!items.length) return 0;
  const size = block.sidebar ? 10.5 : (template.compact ? 11 : 12);
  setFont(ctx, '400', size, template.fontBody);
  const columns = block.sidebar ? 1 : 2;
  const columnWidth = width / columns;
  items.forEach((item, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const cx = x + column * columnWidth;
    const cy = y + size + row * size * 1.7;
    ctx.fillStyle = block.sidebar ? template.sidebarText : template.text;
    drawAligned(ctx, item, cx, cy, columnWidth - 8, rtl ? 'right' : 'left', rtl);
  });
  return Math.ceil(items.length / columns) * size * 1.7 + 4;
}

function drawContactLine(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const size = 10.5;
  setFont(ctx, '400', size, template.fontBody);
  ctx.fillStyle = template.sidebarText;
  drawAligned(ctx, block.text, x, y + size + 2, width, rtl ? 'right' : 'left', rtl);
  return 20;
}

function drawBlock(ctx, block, x, y, width, template, lang) {
  switch (block.type) {
    case 'sectionTitle': return drawSectionTitle(ctx, block, x, y, width, template, lang);
    case 'entryHeader': return drawEntryHeader(ctx, block, x, y, width, template, lang);
    case 'paragraph': return drawParagraph(ctx, block, x, y, width, template, lang);
    case 'bullet': return drawBullet(ctx, block, x, y, width, template, lang);
    case 'skills': return drawSkills(ctx, block, x, y, width, template, lang);
    case 'list': return drawList(ctx, block, x, y, width, template, lang);
    case 'contactLine': return drawContactLine(ctx, block, x, y, width, template, lang);
    case 'divider': {
      ctx.save();
      ctx.strokeStyle = template.accentSoft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.lineTo(x + width, y + 8);
      ctx.stroke();
      ctx.restore();
      return 16;
    }
    case 'spacer': return block.height || 8;
    default: return 0;
  }
}

/* ------------------------------------------------------------------------- */
/* Photo                                                                     */
/* ------------------------------------------------------------------------- */

export function loadPhotoImage(src) {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'CV';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}

export function drawCvPhoto(ctx, x, y, size, shape, photo, image, accent, accentSoft, name) {
  ctx.save();
  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
  } else if (shape === 'rounded') {
    roundRect(ctx, x, y, size, size, size * 0.16);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, size, size);
    ctx.clip();
  }
  if (image) {
    const zoom = Math.max(0.4, Number(photo.zoom) || 1);
    const scale = Math.max(size / image.width, size / image.height) * zoom;
    const dw = image.width * scale;
    const dh = image.height * scale;
    const dx = x + (size - dw) / 2 + (Number(photo.offsetX) || 0) * size;
    const dy = y + (size - dh) / 2 + (Number(photo.offsetY) || 0) * size;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, size, size);
    ctx.drawImage(image, dx, dy, dw, dh);
  } else {
    ctx.fillStyle = accentSoft;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    setFont(ctx, '700', size * 0.32, '"Segoe UI", Arial, sans-serif');
    ctx.fillText(initials(name), x + size / 2, y + size / 2);
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = shape === 'circle' ? accentSoft : accentSoft;
  ctx.lineWidth = 2;
  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2 - 1, 0, Math.PI * 2);
    ctx.stroke();
  } else if (shape === 'rounded') {
    roundRect(ctx, x + 1, y + 1, size - 2, size - 2, size * 0.16);
    ctx.stroke();
  } else {
    ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------------- */
/* Layout + pagination                                                       */
/* ------------------------------------------------------------------------- */

function headerHeight(template) {
  if (template.header === 'banner') return template.compact ? 170 : 196;
  if (template.header === 'centered') return template.compact ? 150 : 170;
  if (template.header === 'minimal') return template.compact ? 112 : 126;
  return template.compact ? 130 : 148;
}

function drawHeader(ctx, resume, template, lang, photoImage, x, y, width) {
  const rtl = isRtl(lang);
  const name = resume.personal.fullName || 'Your Name';
  const title = resume.personal.jobTitle || 'Your job title';
  const contact = contactLines(resume.personal).join('  ·  ');
  const compact = template.compact;
  const height = headerHeight(template);
  const photoSize = compact ? 100 : 118;

  if (template.header === 'banner') {
    ctx.save();
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, template.accent);
    gradient.addColorStop(1, template.sidebarBg);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    const textWidth = width - (template.photo !== 'none' ? photoSize + 80 : 0) - 90;
    setFont(ctx, '700', compact ? 34 : 40, template.fontHead);
    ctx.fillStyle = '#ffffff';
    drawAligned(ctx, name, rtl ? width - 48 : 48, 78, textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '600', compact ? 16 : 18, template.fontBody);
    ctx.fillStyle = 'rgba(255,255,255,.88)';
    drawAligned(ctx, title, rtl ? width - 48 : 48, 110, textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '400', compact ? 10.5 : 11.5, template.fontBody);
    ctx.fillStyle = 'rgba(255,255,255,.76)';
    drawAligned(ctx, contact, rtl ? width - 48 : 48, 142, textWidth, rtl ? 'right' : 'left', rtl);
    if (template.photo !== 'none') {
      drawCvPhoto(ctx, rtl ? 40 : width - 40 - photoSize, 34, photoSize, template.photo, resume.photo, photoImage, '#ffffff', 'rgba(255,255,255,.2)', name);
    }
    return height;
  }

  const photo = template.photo !== 'none';
  const textWidth = width - (photo ? photoSize + 34 : 0);
  if (template.header === 'centered') {
    setFont(ctx, '700', compact ? 30 : 36, template.fontHead);
    ctx.fillStyle = template.text;
    drawAligned(ctx, name, x, y + (compact ? 32 : 38), textWidth, 'center', rtl);
    setFont(ctx, '600', compact ? 14 : 16, template.fontBody);
    ctx.fillStyle = template.accent;
    drawAligned(ctx, title, x, y + (compact ? 56 : 64), textWidth, 'center', rtl);
    setFont(ctx, '400', compact ? 9.5 : 10.5, template.fontBody);
    ctx.fillStyle = template.muted;
    drawAligned(ctx, contact, x, y + (compact ? 76 : 86), textWidth, 'center', rtl);
    ctx.save();
    ctx.strokeStyle = template.accentSoft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + textWidth * 0.32, y + (compact ? 92 : 104));
    ctx.lineTo(x + textWidth * 0.68, y + (compact ? 92 : 104));
    ctx.stroke();
    ctx.restore();
  } else if (template.header === 'minimal') {
    setFont(ctx, '700', compact ? 28 : 34, template.fontHead);
    ctx.fillStyle = template.text;
    drawAligned(ctx, name, x, y + (compact ? 30 : 36), textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '600', compact ? 13 : 15, template.fontBody);
    ctx.fillStyle = template.accent;
    drawAligned(ctx, title, x, y + (compact ? 52 : 60), textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '400', compact ? 9.5 : 10.5, template.fontBody);
    ctx.fillStyle = template.muted;
    drawAligned(ctx, contact, x, y + (compact ? 72 : 82), textWidth, rtl ? 'right' : 'left', rtl);
    ctx.save();
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y + (compact ? 86 : 98));
    ctx.lineTo(x + width, y + (compact ? 86 : 98));
    ctx.stroke();
    ctx.restore();
  } else {
    setFont(ctx, '700', compact ? 30 : 36, template.fontHead);
    ctx.fillStyle = template.text;
    drawAligned(ctx, name, x, y + (compact ? 32 : 38), textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '600', compact ? 14 : 16, template.fontBody);
    ctx.fillStyle = template.accent;
    drawAligned(ctx, title, x, y + (compact ? 56 : 64), textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '400', compact ? 9.5 : 10.5, template.fontBody);
    ctx.fillStyle = template.muted;
    drawAligned(ctx, contact, x, y + (compact ? 78 : 88), textWidth, rtl ? 'right' : 'left', rtl);
  }
  if (photo) {
    drawCvPhoto(ctx, rtl ? x : x + width - photoSize, y, photoSize, template.photo, resume.photo, photoImage, template.accent, template.accentSoft, name);
  }
  return height;
}

function drawContinuationHeader(ctx, resume, template, lang, x, y, width) {
  const rtl = isRtl(lang);
  setFont(ctx, '700', 14, template.fontHead);
  ctx.fillStyle = template.text;
  drawAligned(ctx, resume.personal.fullName || 'Your Name', x, y + 16, width * 0.6, rtl ? 'right' : 'left', rtl);
  setFont(ctx, '400', 9.5, template.fontBody);
  ctx.fillStyle = template.muted;
  drawAligned(ctx, 'Curriculum Vitae', x, y + 16, width, rtl ? 'left' : 'right', rtl);
  ctx.save();
  ctx.strokeStyle = template.accentSoft;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + 26);
  ctx.lineTo(x + width, y + 26);
  ctx.stroke();
  ctx.restore();
  return 36;
}

function paginateBlocks(blocks, ctx, width, template, lang, firstStart, nextStart, bottom) {
  const pages = [];
  let current = { placements: [], y: firstStart };
  const startNew = () => {
    pages.push(current);
    current = { placements: [], y: nextStart };
  };
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    const height = measureBlock(ctx, block, width, template, lang);
    if (height <= 0) continue;
    let needed = height;
    if (block.keepWithNext && index + 1 < blocks.length) {
      needed += measureBlock(ctx, blocks[index + 1], width, template, lang);
    }
    if (current.y + needed > bottom && current.placements.length) {
      startNew();
    }
    current.placements.push({ block, y: current.y, height });
    current.y += height;
  }
  pages.push(current);
  return pages;
}

export function createResumeLayout({ resume, templateId, language, photoImage, width = CV_PAGE.width, height = CV_PAGE.height }) {
  const template = getTemplate(templateId || resume.template);
  const lang = getLanguage(language || resume.language);
  const ctx = document.createElement('canvas').getContext('2d');
  const margin = template.compact ? 66 : CV_PAGE.margin;
  const rtl = isRtl(lang);
  const sidebar = template.columns !== 'none';
  const sidebarWidth = sidebar ? Math.round(width * template.sidebarRatio) : 0;
  const sidebarPadding = 30;
  let sidebarX = 0;
  let sidebarContentX = sidebarPadding;
  let sidebarContentWidth = sidebarWidth - sidebarPadding * 2;
  let mainX = margin;
  let mainWidth = width - margin * 2;
  if (template.columns === 'left') {
    sidebarX = 0;
    sidebarContentX = sidebarPadding;
    sidebarContentWidth = sidebarWidth - sidebarPadding * 2;
    mainX = sidebarWidth + 30;
    mainWidth = width - mainX - margin;
  } else if (template.columns === 'right') {
    sidebarX = width - sidebarWidth;
    sidebarContentX = sidebarX + sidebarPadding;
    sidebarContentWidth = sidebarWidth - sidebarPadding * 2;
    mainX = margin;
    mainWidth = sidebarX - 30 - margin;
  }
  const banner = template.header === 'banner';
  const bannerHeight = banner ? headerHeight(template) : 0;
  const mainTop = banner ? bannerHeight + 26 : margin;
  const mainBlocks = buildMainBlocks(resume, template, language);
  const sidebarBlocks = sidebar ? buildSidebarBlocks(resume, template, language) : [];
  const bottom = height - margin - 24;
  const firstStart = mainTop + (banner ? 0 : headerHeight(template) + 18);
  const nextStart = margin + 54;
  const pages = paginateBlocks(mainBlocks, ctx, mainWidth, template, lang, firstStart, nextStart, bottom);
  return {
    template, lang, width, height, margin, rtl, sidebar, sidebarWidth, sidebarX,
    sidebarContentX, sidebarContentWidth, mainX, mainWidth, banner, bannerHeight,
    mainTop, pages, photoImage, resume
  };
}

export function drawResumePage(canvas, layout, pageIndex) {
  const { template, lang, width, height, margin, rtl, sidebar, sidebarWidth, sidebarX,
    sidebarContentX, sidebarContentWidth, mainX, mainWidth, banner, bannerHeight,
    pages, photoImage, resume } = layout;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textBaseline = 'alphabetic';

  if (sidebar) {
    const top = banner ? bannerHeight : 0;
    ctx.fillStyle = template.sidebarBg;
    if (template.columns === 'right') {
      ctx.fillRect(width - sidebarWidth, top, sidebarWidth, height - top);
    } else {
      ctx.fillRect(0, top, sidebarWidth, height - top);
    }
  }

  if (pageIndex === 0) {
    if (banner) {
      drawHeader(ctx, resume, template, lang, photoImage, mainX, 0, width);
    } else {
      drawHeader(ctx, resume, template, lang, photoImage, mainX, margin, mainWidth);
    }
    if (sidebar && layout.sidebarBlocks) {
      /* sidebar blocks are stored on the layout by the caller */
    }
    if (sidebar) {
      let sy = (banner ? bannerHeight : 0) + 34;
      const sidebarBlocks = layout.sidebarBlocks || [];
      for (const block of sidebarBlocks) {
        const h = measureBlock(ctx, block, sidebarContentWidth, template, lang);
        if (sy + h > height - 24) break;
        drawBlock(ctx, block, sidebarContentX, sy, sidebarContentWidth, template, lang);
        sy += h;
      }
    }
  } else {
    drawContinuationHeader(ctx, resume, template, lang, mainX, margin, mainWidth);
  }

  const page = pages[pageIndex] || { placements: [] };
  for (const placement of page.placements) {
    drawBlock(ctx, placement.block, mainX, placement.y, mainWidth, template, lang);
  }

  /* Footer page number */
  const total = pages.length;
  setFont(ctx, '400', 8.5, template.fontBody);
  ctx.fillStyle = '#94a3b8';
  const footer = `${lang.labels.page} ${pageIndex + 1} ${lang.labels.of} ${total}`;
  ctx.textAlign = 'center';
  ctx.fillText(footer, mainX + mainWidth / 2, height - 28);
  return canvas;
}

/* Attach sidebar blocks to the layout so drawing can reuse them. */
export function attachSidebarBlocks(layout, resume, language) {
  if (!layout.sidebar) { layout.sidebarBlocks = []; return layout; }
  layout.sidebarBlocks = buildSidebarBlocks(resume, layout.template, language);
  return layout;
}

export async function renderResumePages(options) {
  const layout = createResumeLayout(options);
  attachSidebarBlocks(layout, options.resume, options.language);
  const canvases = [];
  for (let index = 0; index < layout.pages.length; index += 1) {
    const canvas = document.createElement('canvas');
    drawResumePage(canvas, layout, index);
    canvases.push(canvas);
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  return canvases;
}

/* ------------------------------------------------------------------------- */
/* DOCX block builder                                                        */
/* ------------------------------------------------------------------------- */

function wordFont(cssFont) {
  const value = String(cssFont || '');
  if (/Georgia|Palatino/i.test(value)) return 'Georgia';
  if (/Courier/i.test(value)) return 'Courier New';
  if (/Trebuchet/i.test(value)) return 'Trebuchet MS';
  if (/Times/i.test(value)) return 'Times New Roman';
  return 'Calibri';
}

function docxContactBlock(personal, template, lang, rtl) {
  const contact = contactLines(personal);
  if (!contact.length) return [];
  return [
    { type: 'heading', text: lang.labels.contact, size: 11, color: template.accent, borderBottom: false, rtl, align: rtl ? 'right' : 'left' },
    ...contact.map((line) => ({ type: 'paragraph', text: line, size: 9.5, color: template.muted, rtl, align: rtl ? 'right' : 'left' }))
  ];
}

function docxSectionBlocks(section, template, lang, rtl) {
  if (!section.visible) return [];
  const blocks = [];
  const title = section.title || lang.labels[section.type] || section.type;
  blocks.push({ type: 'heading', text: title, size: 12.5, color: template.accent, borderBottom: template.sectionStyle === 'underline', rtl, align: rtl ? 'right' : 'left', spacingBefore: 10, spacingAfter: 4 });
  if (section.type === 'skills' || section.type === 'languages') {
    const items = (section.items || []).filter(Boolean);
    if (items.length) blocks.push({ type: 'paragraph', text: items.join('  ·  '), size: 10.5, color: template.text, rtl, align: rtl ? 'right' : 'left' });
    return blocks;
  }
  for (const entry of section.entries || []) {
    if (!hasContent(entry)) continue;
    const header = entryHeaderFor(section.type, entry, lang, template);
    const runs = [{ text: header.title || '', bold: true, size: 11, color: template.text }];
    if (header.dates) runs.push({ text: `   ${header.dates}`, size: 9, color: template.muted });
    blocks.push({ type: 'paragraph', runs, size: 11, rtl, align: rtl ? 'right' : 'left', spacingBefore: 6, spacingAfter: 1 });
    if (header.subtitle) blocks.push({ type: 'paragraph', text: header.subtitle, size: 10, color: template.accent, rtl, align: rtl ? 'right' : 'left', spacingAfter: 1 });
    if (header.meta) blocks.push({ type: 'paragraph', text: header.meta, size: 9, color: template.muted, rtl, align: rtl ? 'right' : 'left', spacingAfter: 1 });
    if (section.type === 'experience' || section.type === 'volunteer') {
      String(entry.bullets || '').split('\n').map((line) => line.trim()).filter(Boolean)
        .forEach((text) => blocks.push({ type: 'bullet', text, size: 10, rtl, align: rtl ? 'right' : 'left' }));
    }
    const description = entry.details || entry.description || '';
    if (description) blocks.push({ type: 'paragraph', text: description, size: 10, color: template.muted, rtl, align: rtl ? 'right' : 'left' });
  }
  return blocks;
}

export function buildCvDocxBlocks(resume, templateId, language, photoDataUrl) {
  const template = getTemplate(templateId || resume.template);
  const lang = getLanguage(language || resume.language);
  const rtl = isRtl(lang);
  const font = wordFont(template.fontBody);
  const headingFont = wordFont(template.fontHead);
  const headerBlocks = [
    { type: 'heading', text: resume.personal.fullName || 'Your Name', size: 22, color: template.accent, borderBottom: false, rtl, align: rtl ? 'right' : 'left', font: headingFont, spacingBefore: 0, spacingAfter: 2 },
    { type: 'paragraph', text: resume.personal.jobTitle || 'Your job title', size: 12, color: template.muted, rtl, align: rtl ? 'right' : 'left', font, spacingAfter: 4 }
  ];
  const contact = contactLines(resume.personal);
  if (contact.length) headerBlocks.push({ type: 'paragraph', text: contact.join('  ·  '), size: 9.5, color: template.muted, rtl, align: rtl ? 'right' : 'left', font });
  const summaryBlocks = [];
  if (String(resume.personal.summary || '').trim()) {
    summaryBlocks.push({ type: 'heading', text: lang.labels.summary, size: 12.5, color: template.accent, borderBottom: template.sectionStyle === 'underline', rtl, align: rtl ? 'right' : 'left', font: headingFont });
    summaryBlocks.push({ type: 'paragraph', text: resume.personal.summary, size: 10.5, color: template.text, rtl, align: rtl ? 'right' : 'left', font });
  }
  const sidebar = template.columns !== 'none';
  const mainSections = (resume.sections || []).filter((section) => !(sidebar && (section.type === 'skills' || section.type === 'languages')));
  const mainBlocks = [
    ...headerBlocks,
    ...summaryBlocks,
    ...mainSections.flatMap((section) => docxSectionBlocks(section, template, lang, rtl))
  ].map((block) => ({ ...block, font: block.font || (block.type === 'heading' ? headingFont : font) }));

  if (!sidebar) {
    if (photoDataUrl) mainBlocks.unshift({ type: 'image', dataUrl: photoDataUrl, widthInches: 1.15, heightInches: 1.15, align: rtl ? 'left' : 'right' });
    return mainBlocks;
  }

  const sidebarSections = (resume.sections || []).filter((section) => section.type === 'skills' || section.type === 'languages');
  const sidebarBlocks = [
    ...(photoDataUrl ? [{ type: 'image', dataUrl: photoDataUrl, widthInches: 1.05, heightInches: 1.05, align: 'center' }] : []),
    ...docxContactBlock(resume.personal, template, lang, rtl),
    ...sidebarSections.flatMap((section) => docxSectionBlocks(section, template, lang, rtl))
  ].map((block) => ({ ...block, font: block.font || (block.type === 'heading' ? headingFont : font) }));

  return [{
    type: 'table',
    borders: false,
    rows: [[
      { width: 32, blocks: sidebarBlocks },
      { width: 68, blocks: mainBlocks }
    ]]
  }];
}

export async function renderPhotoDataUrl(resume, size = 700) {
  if (!resume.photo?.src) return null;
  const image = await loadPhotoImage(resume.photo.src);
  if (!image) return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  drawCvPhoto(ctx, 0, 0, size, resume.photo.shape || 'square', resume.photo, image, '#2563eb', '#eff6ff', resume.personal?.fullName);
  return canvas.toDataURL('image/png');
}

export function templateSampleData(templateId, language, sampleResume) {
  return {
    resume: sampleResume,
    templateId,
    language,
    photoImage: null
  };
}
