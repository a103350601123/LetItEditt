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

/* A sparse CV is rendered with slightly larger body type so it fills the page
 * instead of clustering at the top. Every measurement and drawing helper reads
 * this multiplier, which keeps preview, PDF and thumbnails in step. */
function scaleOf(template) {
  return Number(template && template.scale) || 1;
}

function scaled(template, value) {
  return value * scaleOf(template);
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

function fitText(ctx, text, maxWidth) {
  const value = String(text || '');
  if (!value || ctx.measureText(value).width <= maxWidth) return value;
  let out = value;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out}…`;
}

function drawTextAt(ctx, text, x, y, width, align) {
  ctx.textAlign = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left';
  const drawX = align === 'center' ? x + width / 2 : align === 'right' ? x + width : x;
  ctx.fillText(text, drawX, y);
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
    sidebar,
    keepWithNext: true
  };
}

function sectionHasContent(section) {
  if (!section) return false;
  if (section.type === 'skills' || section.type === 'languages') {
    return (section.items || []).some((item) => String(item || '').trim());
  }
  if (section.type === 'additional') {
    return Boolean(String(section.text || '').trim());
  }
  return (section.entries || []).some(hasContent);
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
  if (!section.visible || !sectionHasContent(section)) return [];
  const blocks = [sectionTitleBlock(section, lang, template, sidebar)];
  if (section.type === 'skills') {
    const style = sidebar ? (template.skillsStyle === 'chips' ? 'chips' : 'sidebar') : template.skillsStyle;
    blocks.push({ type: 'skills', items: (section.items || []).filter(Boolean), style, sidebar });
    return blocks;
  }
  if (section.type === 'languages') {
    blocks.push({ type: 'list', items: (section.items || []).filter(Boolean), sidebar });
    return blocks;
  }
  if (section.type === 'additional') {
    blocks.push({ type: 'paragraph', text: section.text, color: template.muted, sidebar });
    return blocks;
  }
  for (const entry of section.entries || []) {
    if (!hasContent(entry)) continue;
    const header = entryHeaderFor(section.type, entry, lang, template);
    if (sidebar) header.sidebar = true;
    if (header.title || header.subtitle || header.meta || header.dates) blocks.push(header);
    if (section.type === 'experience' || section.type === 'volunteer') {
      const bullets = String(entry.bullets || '').split('\n').map((line) => line.trim()).filter(Boolean);
      bullets.forEach((text) => blocks.push({ type: 'bullet', text, sidebar }));
    }
    const description = entry.details || entry.description || '';
    if (description) blocks.push({ type: 'paragraph', text: description, color: template.muted, sidebar });
  }
  return blocks;
}

/* Skills, languages and a short certificate list keep a two-column CV balanced.
 * The layout measures these blocks before drawing and moves anything that does
 * not fit back into the main flow, so sidebar content is never clipped. */
export function sidebarSectionTypes(resume, template) {
  const types = new Set();
  if (!template || template.columns === 'none') return types;
  types.add('skills');
  types.add('languages');
  const certifications = (resume.sections || []).find((section) => section.type === 'certifications');
  const count = certifications && certifications.visible !== false
    ? (certifications.entries || []).filter(hasContent).length
    : 0;
  if (count > 0 && count <= 5) types.add('certifications');
  return types;
}

export function buildMainBlocks(resume, template, language, sidebarTypesOverride) {
  const lang = getLanguage(language);
  const blocks = [];
  if (String(resume.personal.summary || '').trim()) {
    blocks.push({ type: 'sectionTitle', title: lang.labels.summary, style: template.sectionStyle, sidebar: false, keepWithNext: true });
    blocks.push({ type: 'paragraph', text: resume.personal.summary, color: template.text, sidebar: false });
  }
  const sidebarTypes = sidebarTypesOverride || sidebarSectionTypes(resume, template);
  for (const section of resume.sections || []) {
    if (sidebarTypes.has(section.type)) continue;
    blocks.push(...sectionBlocks(section, lang, template));
  }
  return blocks;
}

export function buildSidebarBlocks(resume, template, language, sidebarTypesOverride) {
  const lang = getLanguage(language);
  const blocks = [];
  const contact = contactLines(resume.personal);
  /* Split headers already print the contact details in their right column. */
  if (contact.length && template.header !== 'split') {
    blocks.push({ type: 'sectionTitle', title: lang.labels.contact, style: 'sidebar', sidebar: true, keepWithNext: true });
    contact.forEach((line) => blocks.push({ type: 'contactLine', text: line, sidebar: true }));
  }
  const sidebarTypes = sidebarTypesOverride || sidebarSectionTypes(resume, template);
  for (const section of resume.sections || []) {
    if (sidebarTypes.has(section.type)) {
      blocks.push(...sectionBlocks(section, lang, template, { sidebar: true }));
    }
  }
  return blocks;
}

/* ------------------------------------------------------------------------- */
/* Measurement                                                               */
/* ------------------------------------------------------------------------- */

function measureSectionTitle(ctx, block, width, template) {
  const sc = scaleOf(template);
  if (block.style === 'tag') return (template.compact ? 38 : 42) * sc;
  if (block.style === 'pill') return (template.compact ? 32 : 36) * sc;
  if (block.style === 'sidebar') return 30 * sc;
  return (template.compact ? 30 : 34) * sc;
}

function entryLayout(ctx, block, width, template) {
  const compact = template.compact;
  const sc = scaleOf(template);
  const titleSize = (block.sidebar ? 13 : (compact ? 14.5 : 16)) * sc;
  const subSize = (block.sidebar ? 10.5 : (compact ? 11.5 : 12.5)) * sc;
  const metaSize = (block.sidebar ? 9.5 : (compact ? 10 : 10.5)) * sc;
  const indent = block.timeline ? 22 * sc : 0;
  const contentWidth = Math.max(40, width - indent);
  const datesRight = Boolean(block.dates) && template.entryStyle === 'dates-right';
  let dateWidth = 0;
  if (datesRight) {
    setFont(ctx, '600', metaSize, template.fontBody);
    dateWidth = Math.min(contentWidth * 0.46, ctx.measureText(block.dates).width + 18);
  }
  setFont(ctx, '700', titleSize, template.fontHead);
  const titleLines = block.title ? wrapText(ctx, block.title, Math.max(40, contentWidth - dateWidth)) : [];
  const inlineDates = template.entryStyle === 'dates-inline' && block.dates ? `  ·  ${block.dates}` : '';
  setFont(ctx, '600', subSize, template.fontBody);
  const subtitleLines = block.subtitle ? wrapText(ctx, `${block.subtitle}${inlineDates}`, contentWidth) : [];
  if (!block.subtitle && block.dates && template.entryStyle === 'dates-inline') {
    subtitleLines.push(...wrapText(ctx, block.dates, contentWidth));
  }
  setFont(ctx, '400', metaSize, template.fontBody);
  const metaLines = block.meta ? wrapText(ctx, block.meta, contentWidth) : [];
  const datesBelowLines = block.dates && template.entryStyle === 'dates-below' ? wrapText(ctx, block.dates, contentWidth) : [];
  const titleLineHeight = titleSize * 1.2;
  const subLineHeight = subSize * 1.34;
  const metaLineHeight = metaSize * 1.34;
  let height = titleLines.length * titleLineHeight;
  if (subtitleLines.length) height += 3 + subtitleLines.length * subLineHeight;
  if (metaLines.length) height += 2 + metaLines.length * metaLineHeight;
  if (datesBelowLines.length) height += 2 + datesBelowLines.length * metaLineHeight;
  return {
    titleSize, subSize, metaSize, indent, contentWidth, dateWidth,
    titleLines, subtitleLines, metaLines, datesBelowLines,
    titleLineHeight, subLineHeight, metaLineHeight, height
  };
}

function measureEntryHeader(ctx, block, width, template, lang) {
  return entryLayout(ctx, block, width, template).height + 6;
}

function measureParagraph(ctx, block, width, template) {
  const size = scaled(template, block.sidebar ? 11 : (template.compact ? 11.5 : 12.5));
  setFont(ctx, '400', size, template.fontBody);
  const lines = wrapText(ctx, block.text || '', width);
  return lines.length * (size * 1.45) + scaled(template, 6);
}

function measureBullet(ctx, block, width, template) {
  const size = scaled(template, block.sidebar ? 10.5 : (template.compact ? 11 : 12));
  setFont(ctx, '400', size, template.fontBody);
  const lines = wrapText(ctx, block.text || '', Math.max(20, width - scaled(template, 16)));
  return lines.length * (size * 1.4) + scaled(template, 5);
}

function chipLayout(ctx, items, width, size, scale = 1) {
  const gap = 7 * scale;
  const padding = 10 * scale;
  const textWidth = Math.max(24, width - padding * 2);
  const rows = [];
  let row = { chips: [], width: 0, height: 0 };
  for (const item of items) {
    const lines = wrapText(ctx, item, textWidth);
    const widest = lines.reduce((max, line) => Math.max(max, ctx.measureText(line).width), 0);
    const chipWidth = Math.min(width, Math.max(24, widest) + padding * 2);
    const chipHeight = lines.length * size * 1.2 + 10 * scale;
    if (row.chips.length && row.width + gap + chipWidth > width) {
      rows.push(row);
      row = { chips: [], width: 0, height: 0 };
    }
    row.chips.push({ lines, width: chipWidth, height: chipHeight });
    row.width += (row.chips.length > 1 ? gap : 0) + chipWidth;
    row.height = Math.max(row.height, chipHeight);
  }
  if (row.chips.length) rows.push(row);
  return {
    rows,
    gap,
    padding,
    height: rows.reduce((sum, current) => sum + current.height, 0) + Math.max(0, rows.length - 1) * gap
  };
}

function measureSkills(ctx, block, width, template) {
  const items = block.items || [];
  if (!items.length) return 0;
  const sc = scaleOf(template);
  const size = scaled(template, block.sidebar ? 10.5 : (template.compact ? 11 : 12));
  setFont(ctx, '600', size, template.fontBody);
  const style = block.style;
  if (style === 'chips' || style === 'pills') {
    return chipLayout(ctx, items, width, size, sc).height + scaled(template, 4);
  }
  if (style === 'dots') return items.length * (size * 1.8) + scaled(template, 4);
  if (style === 'columns' || style === 'sidebar') {
    return Math.ceil(items.length / (style === 'sidebar' ? 1 : 2)) * (size * 1.7) + scaled(template, 4);
  }
  if (style === 'bars') return items.length * (size * 1.9) + scaled(template, 4);
  setFont(ctx, '400', size, template.fontBody);
  const lines = wrapText(ctx, items.join(' · '), width);
  return lines.length * (size * 1.55) + scaled(template, 4);
}

function measureList(ctx, block, width, template) {
  const items = block.items || [];
  if (!items.length) return 0;
  const size = scaled(template, block.sidebar ? 10.5 : (template.compact ? 11 : 12));
  return Math.ceil(items.length / (block.sidebar ? 1 : 2)) * (size * 1.7) + scaled(template, 4);
}

function contactLayout(ctx, block, width, template) {
  const sc = scaleOf(template);
  const size = 10.5 * sc;
  setFont(ctx, '400', size, template.fontBody);
  const lines = wrapText(ctx, block.text || '', width);
  const lineHeight = 15 * sc;
  return { lines, lineHeight, height: Math.max(1, lines.length) * lineHeight + scaled(template, 3) };
}

function measureContactLine(ctx, block, width, template) {
  return contactLayout(ctx, block, width, template).height;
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
  const sc = scaleOf(template);
  const size = scaled(template, block.style === 'sidebar' ? 11 : (compact ? 13 : 14));
  const height = measureSectionTitle(ctx, block, width, template);
  const color = block.style === 'sidebar' ? template.sidebarText : template.accent;
  setFont(ctx, '700', size, template.fontHead);
  if (block.style === 'tag') {
    const label = fitText(ctx, (block.title || '').toUpperCase(), width - 28 * sc);
    const tagWidth = Math.min(width, ctx.measureText(label).width + 28 * sc);
    const tagHeight = height - 8 * sc;
    ctx.save();
    ctx.fillStyle = template.accent;
    roundRect(ctx, x, y + 2 * sc, tagWidth, tagHeight, 7 * sc);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    drawAligned(ctx, label, x + 14 * sc, y + 2 * sc + tagHeight * 0.68, tagWidth - 28 * sc, rtl ? 'right' : 'left', rtl);
    return height;
  }
  const title = fitText(ctx, block.title || '', width - (block.style === 'pill' ? 24 : block.style === 'bar' ? 18 : 0));
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  if (block.style === 'pill') {
    ctx.save();
    ctx.fillStyle = template.accentSoft;
    roundRect(ctx, x, y, width, height - 6 * sc, 9 * sc);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = template.accent;
    drawAligned(ctx, title.toUpperCase(), x + 12, y + height - 14 * sc, width - 24, rtl ? 'right' : 'left', rtl);
    return height;
  }
  if (block.style === 'bar') {
    ctx.save();
    ctx.fillStyle = template.accent;
    const barX = rtl ? x + width - 4 : x;
    ctx.fillRect(barX, y + 3, 4, height - 12 * sc);
    ctx.restore();
    drawAligned(ctx, title.toUpperCase(), x + (rtl ? 0 : 14), y + height - 12 * sc, width - 14, rtl ? 'right' : 'left', rtl);
    return height;
  }
  if (block.style === 'smallcaps') {
    ctx.save();
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.4px';
    drawAligned(ctx, title.toUpperCase(), x, y + height - 12 * sc, width, rtl ? 'right' : 'left', rtl);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#dbe7f4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + height - 4 * sc);
    ctx.lineTo(x + width, y + height - 4 * sc);
    ctx.stroke();
    ctx.restore();
    return height;
  }
  if (block.style === 'plain') {
    drawAligned(ctx, title.toUpperCase(), x, y + height - 12 * sc, width, rtl ? 'right' : 'left', rtl);
    return height;
  }
  if (block.style === 'sidebar') {
    drawAligned(ctx, title.toUpperCase(), x, y + height - 12 * sc, width, rtl ? 'right' : 'left', rtl);
    ctx.save();
    ctx.strokeStyle = 'rgba(226,232,240,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + height - 4 * sc);
    ctx.lineTo(x + width, y + height - 4 * sc);
    ctx.stroke();
    ctx.restore();
    return height;
  }
  drawAligned(ctx, title.toUpperCase(), x, y + height - 12 * sc, width, rtl ? 'right' : 'left', rtl);
  ctx.save();
  ctx.strokeStyle = template.accent;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y + height - 4 * sc);
  ctx.lineTo(x + width, y + height - 4 * sc);
  ctx.stroke();
  ctx.restore();
  return height;
}

function drawEntryHeader(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const layout = entryLayout(ctx, block, width, template);
  const { titleSize, subSize, metaSize, indent, contentWidth } = layout;
  const height = layout.height + 6;
  const titleColor = block.sidebar ? template.sidebarText : template.text;
  const subtitleColor = block.sidebar ? template.accentSoft : template.accent;
  const metaColor = block.sidebar ? template.sidebarText : template.muted;
  const textAlign = rtl ? 'right' : 'left';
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
  const contentX = rtl ? x : x + indent;
  let cursor = y;
  if (layout.titleLines.length) {
    setFont(ctx, '700', titleSize, template.fontHead);
    ctx.fillStyle = titleColor;
    layout.titleLines.forEach((line, index) => {
      drawAligned(ctx, line, contentX, cursor + titleSize + index * layout.titleLineHeight, contentWidth, textAlign, rtl);
    });
    if (block.dates && template.entryStyle === 'dates-right') {
      setFont(ctx, '600', metaSize, template.fontBody);
      ctx.fillStyle = metaColor;
      drawTextAt(ctx, block.dates, contentX, cursor + titleSize, contentWidth, rtl ? 'left' : 'right');
    }
    cursor += layout.titleLines.length * layout.titleLineHeight;
  }
  if (layout.subtitleLines.length) {
    cursor += 3;
    setFont(ctx, '600', subSize, template.fontBody);
    ctx.fillStyle = subtitleColor;
    layout.subtitleLines.forEach((line, index) => {
      drawAligned(ctx, line, contentX, cursor + subSize + index * layout.subLineHeight, contentWidth, textAlign, rtl);
    });
    cursor += layout.subtitleLines.length * layout.subLineHeight;
  }
  if (layout.metaLines.length) {
    cursor += 2;
    setFont(ctx, '400', metaSize, template.fontBody);
    ctx.fillStyle = metaColor;
    layout.metaLines.forEach((line, index) => {
      drawAligned(ctx, line, contentX, cursor + metaSize + index * layout.metaLineHeight, contentWidth, textAlign, rtl);
    });
    cursor += layout.metaLines.length * layout.metaLineHeight;
  }
  if (layout.datesBelowLines.length) {
    cursor += 2;
    setFont(ctx, '600', metaSize, template.fontBody);
    ctx.fillStyle = metaColor;
    layout.datesBelowLines.forEach((line, index) => {
      drawAligned(ctx, line, contentX, cursor + metaSize + index * layout.metaLineHeight, contentWidth, textAlign, rtl);
    });
  }
  return height;
}

function drawParagraph(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const sc = scaleOf(template);
  const size = scaled(template, block.sidebar ? 11 : (template.compact ? 11.5 : 12.5));
  setFont(ctx, '400', size, template.fontBody);
  ctx.fillStyle = block.sidebar ? template.sidebarText : (block.color || template.text);
  const lines = wrapText(ctx, block.text || '', width);
  lines.forEach((line, index) => {
    drawAligned(ctx, line, x, y + size + index * size * 1.45, width, rtl ? 'right' : 'left', rtl);
  });
  return lines.length * size * 1.45 + 6 * sc;
}

function drawBullet(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const sc = scaleOf(template);
  const size = scaled(template, block.sidebar ? 10.5 : (template.compact ? 11 : 12));
  setFont(ctx, '400', size, template.fontBody);
  ctx.fillStyle = block.sidebar ? template.sidebarText : template.muted;
  const indent = 14 * sc;
  const lines = wrapText(ctx, block.text || '', Math.max(20, width - 16 * sc));
  const bulletX = rtl ? x + width - 5 * sc : x + 4 * sc;
  ctx.beginPath();
  ctx.arc(bulletX, y + size * 0.62, 2.2 * sc, 0, Math.PI * 2);
  ctx.fill();
  lines.forEach((line, index) => {
    drawAligned(ctx, line, rtl ? x : x + indent, y + size + index * size * 1.4, width - indent, rtl ? 'right' : 'left', rtl);
  });
  return lines.length * size * 1.4 + 5 * sc;
}

function drawSkills(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const items = block.items || [];
  if (!items.length) return 0;
  const sc = scaleOf(template);
  const size = scaled(template, block.sidebar ? 10.5 : (template.compact ? 11 : 12));
  const style = block.style;
  const color = block.sidebar ? template.sidebarText : template.text;
  setFont(ctx, '600', size, template.fontBody);
  if (style === 'chips' || style === 'pills') {
    const layout = chipLayout(ctx, items, width, size, sc);
    let cy = y;
    for (const row of layout.rows) {
      let cx = x;
      for (const chip of row.chips) {
        ctx.save();
        if (style === 'pills') {
          ctx.strokeStyle = block.sidebar ? 'rgba(255,255,255,.32)' : template.accent;
          ctx.lineWidth = 1.2;
          roundRect(ctx, cx, cy, chip.width, chip.height, 999);
          ctx.stroke();
          ctx.fillStyle = block.sidebar ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.55)';
          ctx.fill();
        } else {
          ctx.fillStyle = block.sidebar ? 'rgba(255,255,255,.12)' : template.accentSoft;
          roundRect(ctx, cx, cy, chip.width, chip.height, 999);
          ctx.fill();
        }
        ctx.restore();
        ctx.fillStyle = block.sidebar ? template.sidebarText : template.accent;
        chip.lines.forEach((line, index) => {
          drawAligned(ctx, line, cx + layout.padding, cy + size + index * size * 1.2, chip.width - layout.padding * 2, rtl ? 'right' : 'left', rtl);
        });
        cx += chip.width + layout.gap;
      }
      cy += row.height + layout.gap;
    }
    return layout.height + 4 * sc;
  }
  if (style === 'dots') {
    items.forEach((item, index) => {
      const cy = y + size + index * size * 1.8;
      ctx.fillStyle = template.accent;
      ctx.beginPath();
      ctx.arc(rtl ? x + width - 5 * sc : x + 5 * sc, cy - size * 0.32, 2.6 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      drawAligned(ctx, item, rtl ? x : x + 15 * sc, cy, width - 15 * sc, rtl ? 'right' : 'left', rtl);
    });
    return items.length * size * 1.8 + 4 * sc;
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
      ctx.arc(rtl ? cx + columnWidth - 6 : cx + 3, cy - size * 0.35, 2 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      drawAligned(ctx, item, rtl ? cx : cx + 12 * sc, cy, columnWidth - 12 * sc, rtl ? 'right' : 'left', rtl);
    });
    return Math.ceil(items.length / 2) * size * 1.7 + 4 * sc;
  }
  if (style === 'bars') {
    items.forEach((item, index) => {
      const cy = y + size + index * size * 1.9;
      ctx.fillStyle = color;
      drawAligned(ctx, item, x, cy, width - 70 * sc, rtl ? 'right' : 'left', rtl);
      ctx.save();
      ctx.fillStyle = block.sidebar ? 'rgba(255,255,255,.18)' : template.accentSoft;
      roundRect(ctx, rtl ? x + 8 : x + width - 58 * sc, cy - 7 * sc, 50 * sc, 5 * sc, 999);
      ctx.fill();
      ctx.fillStyle = template.accent;
      roundRect(ctx, rtl ? x + 8 : x + width - 58 * sc, cy - 7 * sc, 32 * sc, 5 * sc, 999);
      ctx.fill();
      ctx.restore();
    });
    return items.length * size * 1.9 + 4 * sc;
  }
  if (style === 'sidebar') {
    items.forEach((item, index) => {
      const cy = y + size + index * size * 1.7;
      ctx.fillStyle = template.sidebarText;
      drawAligned(ctx, `•  ${item}`, x, cy, width, rtl ? 'right' : 'left', rtl);
    });
    return items.length * size * 1.7 + 4 * sc;
  }
  setFont(ctx, '400', size, template.fontBody);
  ctx.fillStyle = color;
  const lines = wrapText(ctx, items.join(' · '), width);
  lines.forEach((line, index) => {
    drawAligned(ctx, line, x, y + size + index * size * 1.55, width, rtl ? 'right' : 'left', rtl);
  });
  return lines.length * size * 1.55 + 4 * sc;
}

function drawList(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const items = block.items || [];
  if (!items.length) return 0;
  const sc = scaleOf(template);
  const size = scaled(template, block.sidebar ? 10.5 : (template.compact ? 11 : 12));
  setFont(ctx, '400', size, template.fontBody);
  const columns = block.sidebar ? 1 : 2;
  const columnWidth = width / columns;
  items.forEach((item, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const cx = x + column * columnWidth;
    const cy = y + size + row * size * 1.7;
    ctx.fillStyle = block.sidebar ? template.sidebarText : template.text;
    drawAligned(ctx, item, cx, cy, columnWidth - 8 * sc, rtl ? 'right' : 'left', rtl);
  });
  return Math.ceil(items.length / columns) * size * 1.7 + 4 * sc;
}

function drawContactLine(ctx, block, x, y, width, template, lang) {
  const rtl = isRtl(lang);
  const sc = scaleOf(template);
  const layout = contactLayout(ctx, block, width, template);
  setFont(ctx, '400', 10.5 * sc, template.fontBody);
  ctx.fillStyle = template.sidebarText;
  layout.lines.forEach((line, index) => {
    drawAligned(ctx, line, x, y + 12 * sc + index * layout.lineHeight, width, rtl ? 'right' : 'left', rtl);
  });
  return layout.height;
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
  const sc = scaleOf(template);
  if (template.header === 'banner') return (template.compact ? 170 : 196) * sc;
  if (template.header === 'centered') return (template.compact ? 150 : 170) * sc;
  if (template.header === 'minimal') return (template.compact ? 112 : 126) * sc;
  if (template.header === 'split') return (template.compact ? 150 : 172) * sc;
  if (template.header === 'monogram') return (template.compact ? 156 : 178) * sc;
  if (template.header === 'editorial') return (template.compact ? 168 : 194) * sc;
  return (template.compact ? 130 : 148) * sc;
}

function drawHeader(ctx, resume, template, lang, photoImage, x, y, width) {
  const rtl = isRtl(lang);
  const name = resume.personal.fullName || 'Your Name';
  const title = resume.personal.jobTitle || 'Your job title';
  const contactValues = contactLines(resume.personal);
  const showContact = template.columns === 'none';
  const contact = showContact ? contactValues.join('  ·  ') : '';
  const compact = template.compact;
  const sc = scaleOf(template);
  const u = (value) => value * sc;
  const height = headerHeight(template);
  const photoSize = u(compact ? 100 : 118);

  if (template.header === 'banner') {
    ctx.save();
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, template.accent);
    gradient.addColorStop(1, template.sidebarBg);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    const textWidth = width - (template.photo !== 'none' ? photoSize + u(80) : 0) - u(90);
    setFont(ctx, '700', u(compact ? 34 : 40), template.fontHead);
    ctx.fillStyle = '#ffffff';
    drawAligned(ctx, fitText(ctx, name, textWidth), rtl ? width - u(48) : u(48), u(78), textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '600', u(compact ? 16 : 18), template.fontBody);
    ctx.fillStyle = 'rgba(255,255,255,.88)';
    drawAligned(ctx, title, rtl ? width - u(48) : u(48), u(110), textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '400', u(compact ? 10.5 : 11.5), template.fontBody);
    ctx.fillStyle = 'rgba(255,255,255,.76)';
    if (contact) drawAligned(ctx, contact, rtl ? width - u(48) : u(48), u(142), textWidth, rtl ? 'right' : 'left', rtl);
    if (template.photo !== 'none') {
      drawCvPhoto(ctx, rtl ? u(40) : width - u(40) - photoSize, u(34), photoSize, template.photo, resume.photo, photoImage, '#ffffff', 'rgba(255,255,255,.2)', name);
    }
    return height;
  }

  if (template.header === 'split') {
    const gap = u(34);
    const half = (width - gap) / 2;
    const leftX = rtl ? x + width - half : x;
    const rightX = rtl ? x : x + half + gap;
    setFont(ctx, '700', u(compact ? 30 : 36), template.fontHead);
    ctx.fillStyle = template.text;
    drawAligned(ctx, fitText(ctx, name, half), leftX, y + u(compact ? 34 : 40), half, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '600', u(compact ? 14 : 16), template.fontBody);
    ctx.fillStyle = template.accent;
    drawAligned(ctx, title, leftX, y + u(compact ? 58 : 66), half, rtl ? 'right' : 'left', rtl);
    ctx.save();
    ctx.strokeStyle = template.accentSoft;
    ctx.lineWidth = u(1.4);
    const ruleX = rtl ? x + half + gap / 2 : x + half + gap / 2;
    ctx.beginPath();
    ctx.moveTo(ruleX, y + u(8));
    ctx.lineTo(ruleX, y + u(compact ? 96 : 112));
    ctx.stroke();
    ctx.restore();
    if (contactValues.length) {
      setFont(ctx, '400', u(compact ? 9.5 : 10.5), template.fontBody);
      ctx.fillStyle = template.muted;
      contactValues.forEach((line, index) => {
        drawAligned(ctx, line, rightX, y + u(compact ? 22 : 26) + index * u(16), half, rtl ? 'right' : 'left', rtl);
      });
    }
    return height;
  }

  if (template.header === 'monogram') {
    const circle = u(compact ? 92 : 108);
    const circleX = rtl ? x + width - circle : x;
    if (template.photo !== 'none') {
      drawCvPhoto(ctx, circleX, y + u(6), circle, template.photo, resume.photo, photoImage, template.accent, template.accentSoft, name);
    } else {
      ctx.save();
      ctx.fillStyle = template.accent;
      ctx.beginPath();
      ctx.arc(circleX + circle / 2, y + u(6) + circle / 2, circle / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      setFont(ctx, '700', circle * 0.34, template.fontHead);
      ctx.fillText(initials(name), circleX + circle / 2, y + u(6) + circle / 2);
      ctx.restore();
    }
    const textX = rtl ? x : x + circle + u(26);
    const textWidth = width - circle - u(26);
    setFont(ctx, '700', u(compact ? 30 : 36), template.fontHead);
    ctx.fillStyle = template.text;
    drawAligned(ctx, fitText(ctx, name, textWidth), textX, y + u(compact ? 40 : 46), textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '600', u(compact ? 14 : 16), template.fontBody);
    ctx.fillStyle = template.accent;
    drawAligned(ctx, title, textX, y + u(compact ? 64 : 74), textWidth, rtl ? 'right' : 'left', rtl);
    if (contact) {
      setFont(ctx, '400', u(compact ? 9.5 : 10.5), template.fontBody);
      ctx.fillStyle = template.muted;
      drawAligned(ctx, contact, x, y + u(compact ? 130 : 148), width, rtl ? 'right' : 'left', rtl);
    }
    return height;
  }

  if (template.header === 'editorial') {
    ctx.save();
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = u(5);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + width, y);
    ctx.stroke();
    ctx.restore();
    setFont(ctx, '700', u(compact ? 34 : 42), template.fontHead);
    ctx.fillStyle = template.text;
    drawAligned(ctx, fitText(ctx, name, width), x, y + u(compact ? 52 : 62), width, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '600', u(compact ? 12 : 13.5), template.fontBody);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '2.4px';
    ctx.fillStyle = template.accent;
    drawAligned(ctx, title.toUpperCase(), x, y + u(compact ? 78 : 92), width, rtl ? 'right' : 'left', rtl);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    if (contact) {
      setFont(ctx, '400', u(compact ? 9.5 : 10.5), template.fontBody);
      ctx.fillStyle = template.muted;
      drawAligned(ctx, contact, x, y + u(compact ? 104 : 120), width, rtl ? 'right' : 'left', rtl);
    }
    ctx.save();
    ctx.strokeStyle = template.accentSoft;
    ctx.lineWidth = u(1.2);
    ctx.beginPath();
    ctx.moveTo(x, y + u(compact ? 124 : 142));
    ctx.lineTo(x + width, y + u(compact ? 124 : 142));
    ctx.stroke();
    ctx.restore();
    return height;
  }

  const photo = template.photo !== 'none';
  const textWidth = width - (photo ? photoSize + u(34) : 0);
  if (template.header === 'centered') {
    setFont(ctx, '700', u(compact ? 30 : 36), template.fontHead);
    ctx.fillStyle = template.text;
    drawAligned(ctx, fitText(ctx, name, textWidth), x, y + u(compact ? 32 : 38), textWidth, 'center', rtl);
    setFont(ctx, '600', u(compact ? 14 : 16), template.fontBody);
    ctx.fillStyle = template.accent;
    drawAligned(ctx, title, x, y + u(compact ? 56 : 64), textWidth, 'center', rtl);
    setFont(ctx, '400', u(compact ? 9.5 : 10.5), template.fontBody);
    ctx.fillStyle = template.muted;
    if (contact) drawAligned(ctx, contact, x, y + u(compact ? 76 : 86), textWidth, 'center', rtl);
    ctx.save();
    ctx.strokeStyle = template.accentSoft;
    ctx.lineWidth = u(2);
    ctx.beginPath();
    ctx.moveTo(x + textWidth * 0.32, y + u(compact ? 92 : 104));
    ctx.lineTo(x + textWidth * 0.68, y + u(compact ? 92 : 104));
    ctx.stroke();
    ctx.restore();
  } else if (template.header === 'minimal') {
    setFont(ctx, '700', u(compact ? 28 : 34), template.fontHead);
    ctx.fillStyle = template.text;
    drawAligned(ctx, fitText(ctx, name, textWidth), x, y + u(compact ? 30 : 36), textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '600', u(compact ? 13 : 15), template.fontBody);
    ctx.fillStyle = template.accent;
    drawAligned(ctx, title, x, y + u(compact ? 52 : 60), textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '400', u(compact ? 9.5 : 10.5), template.fontBody);
    ctx.fillStyle = template.muted;
    if (contact) drawAligned(ctx, contact, x, y + u(compact ? 72 : 82), textWidth, rtl ? 'right' : 'left', rtl);
    ctx.save();
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = u(1.5);
    ctx.beginPath();
    ctx.moveTo(x, y + u(compact ? 86 : 98));
    ctx.lineTo(x + width, y + u(compact ? 86 : 98));
    ctx.stroke();
    ctx.restore();
  } else {
    setFont(ctx, '700', u(compact ? 30 : 36), template.fontHead);
    ctx.fillStyle = template.text;
    drawAligned(ctx, fitText(ctx, name, textWidth), x, y + u(compact ? 32 : 38), textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '600', u(compact ? 14 : 16), template.fontBody);
    ctx.fillStyle = template.accent;
    drawAligned(ctx, title, x, y + u(compact ? 56 : 64), textWidth, rtl ? 'right' : 'left', rtl);
    setFont(ctx, '400', u(compact ? 9.5 : 10.5), template.fontBody);
    ctx.fillStyle = template.muted;
    if (contact) drawAligned(ctx, contact, x, y + u(compact ? 78 : 88), textWidth, rtl ? 'right' : 'left', rtl);
  }
  if (photo) {
    drawCvPhoto(ctx, rtl ? x : x + width - photoSize, y, photoSize, template.photo, resume.photo, photoImage, template.accent, template.accentSoft, name);
  }
  return height;
}

function drawContinuationHeader(ctx, resume, template, lang, x, y, width) {
  const rtl = isRtl(lang);
  const sc = scaleOf(template);
  setFont(ctx, '700', 14 * sc, template.fontHead);
  ctx.fillStyle = template.text;
  drawAligned(ctx, resume.personal.fullName || 'Your Name', x, y + 16 * sc, width * 0.6, rtl ? 'right' : 'left', rtl);
  setFont(ctx, '400', 9.5 * sc, template.fontBody);
  ctx.fillStyle = template.muted;
  drawAligned(ctx, 'Curriculum Vitae', x, y + 16 * sc, width, rtl ? 'left' : 'right', rtl);
  ctx.save();
  ctx.strokeStyle = template.accentSoft;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + 26 * sc);
  ctx.lineTo(x + width, y + 26 * sc);
  ctx.stroke();
  ctx.restore();
  return 36 * sc;
}

function paginateBlocks(blocks, ctx, width, template, lang, firstStart, nextStart, bottom, gapUnit = 0) {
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
    if (block.keepWithNext) {
      let look = index;
      let guard = 0;
      while (look + 1 < blocks.length && blocks[look].keepWithNext && guard < 6) {
        look += 1;
        needed += measureBlock(ctx, blocks[look], width, template, lang);
        guard += 1;
      }
    }
    const gap = current.placements.length ? gapUnit * gapWeight(block) : 0;
    if (current.y + gap + needed > bottom && current.placements.length) {
      startNew();
    }
    const y = current.y + (current.placements.length ? gap : 0);
    current.placements.push({ block, y, height });
    current.y = y + height;
  }
  pages.push(current);
  return pages;
}

/* Larger gaps go before a new section, smaller ones between bullets. The
 * weights let a sparse CV breathe evenly instead of leaving one huge void. */
function gapWeight(block) {
  if (!block) return 0;
  switch (block.type) {
    case 'sectionTitle': return 2.4;
    case 'entryHeader': return 0.24;
    default: return 0;
  }
}

function lastBottom(page) {
  if (!page || !page.placements.length) return 0;
  const last = page.placements[page.placements.length - 1];
  return last.y + last.height;
}

function paginateWithBreathing(blocks, ctx, width, template, lang, firstStart, nextStart, bottom) {
  const sc = scaleOf(template);
  const pages = paginateBlocks(blocks, ctx, width, template, lang, firstStart, nextStart, bottom, 0);
  if (pages.length !== 1) return pages;
  const totalWeight = pages[0].placements.slice(1).reduce((sum, placement) => sum + gapWeight(placement.block), 0);
  let endY = lastBottom(pages[0]);
  let leftover = bottom - endY;
  if (leftover <= 10) return pages;
  if (!totalWeight) {
    /* One short section cannot be spread between siblings. Centre it in the
     * body instead, so the blank space is balanced rather than dumped below. */
    const topPad = Math.min(leftover * 0.34, 320 * sc);
    const centred = paginateBlocks(blocks, ctx, width, template, lang, firstStart + topPad, nextStart, bottom, 0);
    return centred.length === 1 ? centred : pages;
  }
  /* Spread the free space evenly. Very small CVs allow generous gaps, but a
   * cap stops a two-line CV from turning into a poster. */
  let gapUnit = Math.min(leftover / totalWeight, 300 * sc);
  let next = paginateBlocks(blocks, ctx, width, template, lang, firstStart, nextStart, bottom, gapUnit);
  if (next.length > 1) {
    gapUnit *= 0.55;
    next = paginateBlocks(blocks, ctx, width, template, lang, firstStart, nextStart, bottom, gapUnit);
  }
  if (next.length > 1) return pages;
  endY = lastBottom(next[0]);
  leftover = bottom - endY;
  /* If there is still a lot of blank space, nudge the whole stack down so the
   * emptiness is balanced between the header and the footer. */
  if (leftover > 120 * sc) {
    const topPad = Math.min(leftover * 0.42, 340 * sc);
    const padded = paginateBlocks(blocks, ctx, width, template, lang, firstStart + topPad, nextStart, bottom, gapUnit);
    if (padded.length === 1) return padded;
  }
  return next;
}

/* Decorative page furniture gives each signature design a recognisable frame
 * without putting anything behind the readable text. */
function drawPageDecor(ctx, layout) {
  const { template, width, height, mainX, mainWidth, banner, bannerHeight, resume } = layout;
  const decor = template.decor;
  const showSparseMark = layout.sparse && decor !== 'watermark' && template.category !== 'ATS';
  if ((!decor || decor === 'none') && !showSparseMark) return;
  const rtl = isRtl(layout.lang);
  ctx.save();
  if (decor === 'corner') {
    ctx.fillStyle = template.accentSoft;
    ctx.beginPath();
    ctx.moveTo(width - 210, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, 190);
    ctx.closePath();
    ctx.fill();
  } else if (decor === 'frame') {
    ctx.strokeStyle = template.accentSoft;
    ctx.lineWidth = 2;
    roundRect(ctx, 24, 24, width - 48, height - 48, 18);
    ctx.stroke();
  } else if (decor === 'stripe') {
    const stripeX = template.columns === 'right' ? 0 : width - 9;
    ctx.fillStyle = template.accent;
    ctx.fillRect(stripeX, banner ? bannerHeight : 0, 9, height - (banner ? bannerHeight : 0));
  } else if (decor === 'dots') {
    ctx.fillStyle = template.accentSoft;
    const startX = rtl ? mainX + 16 : mainX + mainWidth - 124;
    for (let row = 0; row < 6; row += 1) {
      for (let column = 0; column < 4; column += 1) {
        ctx.beginPath();
        ctx.arc(startX + column * 24, height - 150 + row * 22, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (decor === 'watermark') {
    ctx.fillStyle = template.accentSoft;
    ctx.globalAlpha = 0.65;
    ctx.textAlign = rtl ? 'left' : 'right';
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, '700', 240, template.fontHead);
    ctx.fillText(initials(resume.personal.fullName || 'Your Name'), rtl ? mainX : mainX + mainWidth, height - 108);
    ctx.globalAlpha = 1;
  }
  /* A one-line CV cannot become dense, but a very light initials mark stops
   * the lower half from looking unfinished. */
  if (showSparseMark) {
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = template.accent;
    ctx.textAlign = rtl ? 'left' : 'right';
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, '700', 250, template.fontHead);
    ctx.fillText(initials(resume.personal.fullName || 'Your Name'), rtl ? mainX + 12 : mainX + mainWidth - 12, height - 76);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function createResumeLayout({ resume, templateId, language, photoImage, width = CV_PAGE.width, height = CV_PAGE.height }) {
  const baseTemplate = getTemplate(templateId || resume.template);
  const lang = getLanguage(language || resume.language);
  const ctx = document.createElement('canvas').getContext('2d');
  const margin = baseTemplate.compact ? 66 : CV_PAGE.margin;
  const rtl = isRtl(lang);
  const sidebar = baseTemplate.columns !== 'none';
  const sidebarWidth = sidebar ? Math.round(width * baseTemplate.sidebarRatio) : 0;
  const sidebarPadding = 30;
  let sidebarX = 0;
  let sidebarContentX = sidebarPadding;
  let sidebarContentWidth = sidebarWidth - sidebarPadding * 2;
  let mainX = margin;
  let mainWidth = width - margin * 2;
  if (baseTemplate.columns === 'left') {
    sidebarX = 0;
    sidebarContentX = sidebarPadding;
    sidebarContentWidth = sidebarWidth - sidebarPadding * 2;
    mainX = sidebarWidth + 30;
    mainWidth = width - mainX - margin;
  } else if (baseTemplate.columns === 'right') {
    sidebarX = width - sidebarWidth;
    sidebarContentX = sidebarX + sidebarPadding;
    sidebarContentWidth = sidebarWidth - sidebarPadding * 2;
    mainX = margin;
    mainWidth = sidebarX - 30 - margin;
  }

  const bottom = height - margin - 24;

  /* Build the block lists for a candidate scale and make sure a packed sidebar
   * can still fit. Keeping this in one helper means the scaled layout and the
   * safe fallback go through exactly the same placement rules. */
  const prepare = (tpl) => {
    let types = sidebar ? sidebarSectionTypes(resume, tpl) : new Set();
    let main = buildMainBlocks(resume, tpl, language, types);
    let side = sidebar ? buildSidebarBlocks(resume, tpl, language, types) : [];
    const isBanner = tpl.header === 'banner';
    const header = isBanner ? headerHeight(tpl) : 0;
    const top = isBanner ? header + 26 : margin;
    if (sidebar) {
      const sidebarTop = (isBanner ? header : 0) + 34;
      const sidebarBottom = height - 24;
      const sidebarHeight = () => side.reduce((sum, block) => (
        sum + measureBlock(ctx, block, sidebarContentWidth, tpl, lang)
      ), 0);
      for (const type of ['certifications', 'languages', 'skills']) {
        if (sidebarHeight() <= sidebarBottom - sidebarTop) break;
        if (!types.has(type)) continue;
        types.delete(type);
        main = buildMainBlocks(resume, tpl, language, types);
        side = buildSidebarBlocks(resume, tpl, language, types);
      }
    }
    return { template: tpl, sidebarTypes: types, mainBlocks: main, sidebarBlocks: side, banner: isBanner, bannerHeight: header, mainTop: top };
  };

  /* First measure the CV exactly as written. A very short CV gets larger type,
   * which keeps it from looking like a stranded island at the top of an A4. */
  const initial = prepare(baseTemplate);
  const baseFirstStart = initial.mainTop + (initial.banner ? 0 : headerHeight(baseTemplate) + 18);
  const baseHeight = initial.mainBlocks.reduce((sum, block) => sum + measureBlock(ctx, block, mainWidth, baseTemplate, lang), 0);
  const available = Math.max(1, bottom - baseFirstStart);
  const ratio = baseHeight / available;
  let scale = 1;
  if (baseHeight > 0) {
    if (ratio < 0.16) scale = 1.46;
    else if (ratio < 0.26) scale = 1.36;
    else if (ratio < 0.38) scale = 1.27;
    else if (ratio < 0.5) scale = 1.18;
    else if (ratio < 0.62) scale = 1.11;
    else if (ratio < 0.76) scale = 1.05;
    else if (ratio < 0.86) scale = 1.02;
  }
  let sparse = baseHeight > 0 && ratio < 0.3;

  let state = scale === 1 ? initial : prepare({ ...baseTemplate, scale });
  let { template, sidebarTypes, mainBlocks, sidebarBlocks, banner, bannerHeight, mainTop } = state;
  const firstStartFor = () => mainTop + (banner ? 0 : headerHeight(template) + 18);
  const nextStart = margin + 54;
  let pages = paginateWithBreathing(mainBlocks, ctx, mainWidth, template, lang, firstStartFor(), nextStart, bottom);

  /* Scaling must never turn a one-page CV into two. If a packed sidebar pushed
   * enough sections into the main column to overflow, drop back to the written
   * size and paginate again. */
  if (scale !== 1 && pages.length > 1) {
    state = initial;
    ({ template, sidebarTypes, mainBlocks, sidebarBlocks, banner, bannerHeight, mainTop } = state);
    scale = 1;
    sparse = false;
    pages = paginateWithBreathing(mainBlocks, ctx, mainWidth, template, lang, firstStartFor(), nextStart, bottom);
  }

  let sidebarPlacements = [];
  if (sidebar && sidebarBlocks.length) {
    const sidebarTop = (banner ? bannerHeight : 0) + 34;
    const sidebarBottom = height - 24;
    const groups = [];
    sidebarBlocks.forEach((block) => {
      if (!groups.length || block.type === 'sectionTitle') groups.push([]);
      groups[groups.length - 1].push(block);
    });
    const groupHeights = groups.map((group) => group.reduce((sum, block) => (
      sum + measureBlock(ctx, block, sidebarContentWidth, template, lang)
    ), 0));
    const total = groupHeights.reduce((sum, value) => sum + value, 0);
    const slots = Math.max(0, groups.length - 1);
    /* Sidebar groups are independent blocks, so they can use the full column
     * height. A sparse CV then reads as a deliberate column (contact at the
     * top, skills lower down) instead of one small cluster. */
    let gap = slots ? (sidebarBottom - sidebarTop - total) / slots : 0;
    gap = Math.max(0, Math.min(gap, 520 * scaleOf(template)));
    let sy = sidebarTop;
    groups.forEach((group, groupIndex) => {
      if (groupIndex) sy += gap;
      group.forEach((block) => {
        const blockHeight = measureBlock(ctx, block, sidebarContentWidth, template, lang);
        if (sy + blockHeight > sidebarBottom + 2) return;
        sidebarPlacements.push({ block, y: sy, height: blockHeight });
        sy += blockHeight;
      });
    });
  }

  return {
    template, lang, width, height, margin, rtl, sidebar, sidebarWidth, sidebarX,
    sidebarContentX, sidebarContentWidth, mainX, mainWidth, banner, bannerHeight,
    mainTop, pages, photoImage, resume, sidebarTypes, sidebarPlacements, scale, sparse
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

  drawPageDecor(ctx, layout);

  if (pageIndex === 0) {
    if (banner) {
      drawHeader(ctx, resume, template, lang, photoImage, mainX, 0, width);
    } else {
      drawHeader(ctx, resume, template, lang, photoImage, mainX, margin, mainWidth);
    }
    if (sidebar && layout.sidebarPlacements) {
      for (const placement of layout.sidebarPlacements) {
        drawBlock(ctx, placement.block, sidebarContentX, placement.y, sidebarContentWidth, template, lang);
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
  const sc = scaleOf(template);
  setFont(ctx, '400', 8.5 * sc, template.fontBody);
  ctx.fillStyle = '#94a3b8';
  const footer = `${lang.labels.page} ${pageIndex + 1} ${lang.labels.of} ${total}`;
  ctx.textAlign = 'center';
  ctx.fillText(footer, mainX + mainWidth / 2, height - 28);
  return canvas;
}

/* Attach sidebar blocks to the layout so drawing can reuse them. */
export function attachSidebarBlocks(layout, resume, language) {
  if (!layout.sidebar) { layout.sidebarBlocks = []; return layout; }
  layout.sidebarBlocks = buildSidebarBlocks(resume, layout.template, language, layout.sidebarTypes);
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
  if (section.type === 'additional') {
    if (String(section.text || '').trim()) blocks.push({ type: 'paragraph', text: section.text, size: 10, color: template.muted, rtl, align: rtl ? 'right' : 'left' });
    return blocks;
  }
  for (const entry of section.entries || []) {
    if (!hasContent(entry)) continue;
    const header = entryHeaderFor(section.type, entry, lang, template);
    if (header.title || header.subtitle || header.meta || header.dates) {
      const runs = [{ text: header.title || '', bold: true, size: 11, color: template.text }];
      if (header.dates) runs.push({ text: `   ${header.dates}`, size: 9, color: template.muted });
      blocks.push({ type: 'paragraph', runs, size: 11, rtl, align: rtl ? 'right' : 'left', spacingBefore: 6, spacingAfter: 1 });
    }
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
  const sidebar = template.columns !== 'none';
  const contactInHeader = !sidebar || template.header === 'split';
  if (contactInHeader && contact.length) headerBlocks.push({ type: 'paragraph', text: contact.join('  ·  '), size: 9.5, color: template.muted, rtl, align: rtl ? 'right' : 'left', font });
  const summaryBlocks = [];
  if (String(resume.personal.summary || '').trim()) {
    summaryBlocks.push({ type: 'heading', text: lang.labels.summary, size: 12.5, color: template.accent, borderBottom: template.sectionStyle === 'underline', rtl, align: rtl ? 'right' : 'left', font: headingFont });
    summaryBlocks.push({ type: 'paragraph', text: resume.personal.summary, size: 10.5, color: template.text, rtl, align: rtl ? 'right' : 'left', font });
  }
  const sidebarTypes = sidebarSectionTypes(resume, template);
  const mainSections = (resume.sections || []).filter((section) => !sidebarTypes.has(section.type));
  const mainBlocks = [
    ...headerBlocks,
    ...summaryBlocks,
    ...mainSections.flatMap((section) => docxSectionBlocks(section, template, lang, rtl))
  ].map((block) => ({ ...block, font: block.font || (block.type === 'heading' ? headingFont : font) }));

  if (!sidebar) {
    if (photoDataUrl) mainBlocks.unshift({ type: 'image', dataUrl: photoDataUrl, widthInches: 1.15, heightInches: 1.15, align: rtl ? 'left' : 'right' });
    return mainBlocks;
  }

  const sidebarSections = (resume.sections || []).filter((section) => sidebarTypes.has(section.type));
  const sidebarBlocks = [
    ...(photoDataUrl ? [{ type: 'image', dataUrl: photoDataUrl, widthInches: 1.05, heightInches: 1.05, align: 'center' }] : []),
    ...(template.header === 'split' ? [] : docxContactBlock(resume.personal, template, lang, rtl)),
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
