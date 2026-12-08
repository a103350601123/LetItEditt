/* Paper and notebook backgrounds for the handwriting tool.
 *
 * Every design is drawn locally with Canvas 2D, so there are no copyrighted
 * stationery images and no network requests. Each design also reports the text
 * area and line rhythm it wants, which keeps the handwriting aligned with the
 * printed rules instead of floating over them.
 */

/* The writing area is a real contract, not a cosmetic guess.
 *
 * Papers with a printed vertical margin rule draw that rule at
 * `opts.margin + offset`, so the first glyph must start to the right of it.
 * WRITING_GAP leaves enough room for a cursive lead-in and the small natural
 * line jitter without ever touching the rule. EDGE_PAD keeps the last glyph
 * away from the page edge and the rounded end of the printed rules.
 */
const WRITING_GAP = 24;
const EDGE_PAD = 8;

function baseLayout(w, h, opts) {
  const margin = opts.margin;
  if (opts.rtl) {
    /* Mirror the text area for right-to-left writing: the page-edge padding
     * moves to the left and the writing start sits at the right margin. */
    return {
      left: margin + EDGE_PAD,
      top: margin,
      right: w - margin,
      bottom: h - margin,
      lineHeight: opts.lineHeight
    };
  }
  return {
    left: margin,
    top: margin,
    right: w - margin - EDGE_PAD,
    bottom: h - margin,
    lineHeight: opts.lineHeight
  };
}

function ruleXFor(w, opts, offset) {
  return opts.rtl ? w - opts.margin - offset : opts.margin + offset;
}

function marginRuleLayout(w, h, opts, offset, gap = WRITING_GAP) {
  if (opts.rtl) {
    const ruleX = ruleXFor(w, opts, offset);
    return {
      ...baseLayout(w, h, opts),
      right: ruleX - gap,
      ruleX
    };
  }
  const ruleX = ruleXFor(w, opts, offset);
  return {
    ...baseLayout(w, h, opts),
    left: ruleX + gap,
    ruleX
  };
}

function fill(ctx, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
}

function horizontalLines(ctx, left, right, top, bottom, spacing, color, width = 1) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  for (let y = top + spacing; y <= bottom; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(left, Math.round(y) + 0.5);
    ctx.lineTo(right, Math.round(y) + 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function verticalLine(ctx, x, top, bottom, color, width = 1) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(Math.round(x) + 0.5, top);
  ctx.lineTo(Math.round(x) + 0.5, bottom);
  ctx.stroke();
  ctx.restore();
}

function grid(ctx, left, right, top, bottom, spacing, color, width = 1) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  for (let x = left; x <= right; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, top);
    ctx.lineTo(Math.round(x) + 0.5, bottom);
    ctx.stroke();
  }
  for (let y = top; y <= bottom; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(left, Math.round(y) + 0.5);
    ctx.lineTo(right, Math.round(y) + 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function dots(ctx, left, right, top, bottom, spacing, color, radius = 1.3) {
  ctx.save();
  ctx.fillStyle = color;
  for (let x = left; x <= right; x += spacing) {
    for (let y = top; y <= bottom; y += spacing) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function punchHoles(ctx, x, top, bottom, count, radius) {
  const step = (bottom - top) / (count + 1);
  ctx.save();
  for (let index = 1; index <= count; index += 1) {
    const y = top + step * index;
    const gradient = ctx.createRadialGradient(x - radius * 0.2, y - radius * 0.2, radius * 0.2, x, y, radius);
    gradient.addColorStop(0, '#e2e8f0');
    gradient.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function pageNumber(ctx, w, h, index, total, color = '#94a3b8') {
  if (!Number.isFinite(total) || total < 1) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = '500 15px Segoe UI, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${index + 1} / ${total}`, w / 2, h - 26);
  ctx.restore();
}

export const PAPER_DESIGNS = [
  {
    id: 'plain',
    name: 'Plain white',
    layout: (w, h, opts) => baseLayout(w, h, opts),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'ruled',
    name: 'Ruled paper',
    layout: (w, h, opts) => baseLayout(w, h, opts),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      horizontalLines(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, opts.lineHeight, '#c7d9ef');
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'college',
    name: 'College ruled',
    layout: (w, h, opts) => marginRuleLayout(w, h, { ...opts, lineHeight: opts.lineHeight * 0.9 }, 18),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      const lineHeight = opts.lineHeight * 0.9;
      const ruleX = ruleXFor(w, opts, 18);
      horizontalLines(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, lineHeight, '#cbdcef');
      verticalLine(ctx, ruleX, opts.margin, h - opts.margin, '#f2b8b5');
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'wide',
    name: 'Wide ruled',
    layout: (w, h, opts) => baseLayout(w, h, { ...opts, lineHeight: opts.lineHeight * 1.22 }),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      const lineHeight = opts.lineHeight * 1.22;
      horizontalLines(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, lineHeight, '#c9dcf0');
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'narrow',
    name: 'Narrow ruled',
    layout: (w, h, opts) => baseLayout(w, h, { ...opts, lineHeight: opts.lineHeight * 0.8 }),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      const lineHeight = opts.lineHeight * 0.8;
      horizontalLines(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, lineHeight, '#d3e1f1');
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'margin',
    name: 'Margin lined',
    layout: (w, h, opts) => marginRuleLayout(w, h, opts, 42),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      const ruleX = ruleXFor(w, opts, 42);
      horizontalLines(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, opts.lineHeight, '#c7d9ef');
      verticalLine(ctx, ruleX, opts.margin, h - opts.margin, '#ef9a9a', 1.5);
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'spiral',
    name: 'Spiral notebook',
    layout: (w, h, opts) => marginRuleLayout(w, h, opts, 52),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      const ruleX = ruleXFor(w, opts, 52);
      const lineLeft = opts.rtl ? opts.margin : opts.margin + 34;
      const lineRight = opts.rtl ? w - opts.margin - 34 : w - opts.margin;
      horizontalLines(ctx, lineLeft, lineRight, opts.margin, h - opts.margin, opts.lineHeight, '#c7d9ef');
      verticalLine(ctx, ruleX, opts.margin, h - opts.margin, '#f2b8b5');
      punchHoles(ctx, opts.rtl ? w - opts.margin - 12 : opts.margin + 12, opts.margin, h - opts.margin, 9, 9);
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'grid',
    name: 'Grid paper',
    layout: (w, h, opts) => baseLayout(w, h, opts),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      grid(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, 30, '#dbe7f4');
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'graph',
    name: 'Graph paper',
    layout: (w, h, opts) => baseLayout(w, h, opts),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      grid(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, 56, '#d5e3f2');
      grid(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, 14, '#eaf1f8');
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'dotted',
    name: 'Dotted paper',
    layout: (w, h, opts) => baseLayout(w, h, opts),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      dots(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, 28, '#c7d6e6', 1.25);
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'cornell',
    name: 'Cornell notes',
    layout: (w, h, opts) => {
      const innerLeft = opts.rtl ? opts.margin + EDGE_PAD : opts.margin;
      const innerRight = opts.rtl ? w - opts.margin : w - opts.margin - EDGE_PAD;
      const cue = opts.rtl
        ? innerRight - (innerRight - innerLeft) * 0.29
        : innerLeft + (innerRight - innerLeft) * 0.29;
      if (opts.rtl) {
        return {
          left: innerLeft,
          top: opts.margin + 96,
          right: cue - WRITING_GAP,
          bottom: h - opts.margin - 158,
          lineHeight: opts.lineHeight,
          ruleX: cue
        };
      }
      return {
        left: cue + WRITING_GAP,
        top: opts.margin + 96,
        right: innerRight,
        bottom: h - opts.margin - 158,
        lineHeight: opts.lineHeight,
        ruleX: cue
      };
    },
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      const innerLeft = opts.rtl ? opts.margin + EDGE_PAD : opts.margin;
      const innerRight = opts.rtl ? w - opts.margin : w - opts.margin - EDGE_PAD;
      const cue = opts.rtl
        ? innerRight - (innerRight - innerLeft) * 0.29
        : innerLeft + (innerRight - innerLeft) * 0.29;
      const headerBottom = opts.margin + 96;
      const summaryTop = h - opts.margin - 150;
      horizontalLines(ctx, opts.rtl ? innerLeft : cue, opts.rtl ? cue : innerRight, headerBottom, summaryTop, opts.lineHeight, '#cbdcef');
      verticalLine(ctx, cue, headerBottom, summaryTop, '#93c5fd', 1.5);
      ctx.save();
      ctx.strokeStyle = '#bfdbfe';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(innerLeft + 0.5, opts.margin + 0.5, innerRight - innerLeft, 76);
      ctx.strokeRect(innerLeft + 0.5, summaryTop + 0.5, innerRight - innerLeft, 150);
      ctx.fillStyle = '#5b6a80';
      ctx.font = '600 16px Segoe UI, Arial, sans-serif';
      if (opts.rtl) {
        /* The cue column sits on the right in a mirrored page, so its label is
         * right-aligned inside the cue column and the notes label sits just
         * left of the divider. */
        ctx.textAlign = 'right';
        ctx.fillText('Cue / questions', innerRight - 12, opts.margin + 28);
        ctx.fillText('Notes', cue - 12, opts.margin + 28);
        ctx.fillText('Summary', innerRight - 12, summaryTop + 26);
      } else {
        ctx.textAlign = 'left';
        ctx.fillText('Cue / questions', innerLeft + 12, opts.margin + 28);
        ctx.fillText('Notes', cue + 12, opts.margin + 28);
        ctx.fillText('Summary', innerLeft + 12, summaryTop + 26);
      }
      ctx.restore();
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'legal',
    name: 'Legal pad',
    layout: (w, h, opts) => marginRuleLayout(w, h, opts, 34),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#fffbe8');
      const ruleX = ruleXFor(w, opts, 34);
      horizontalLines(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, opts.lineHeight, '#c9dcc6');
      verticalLine(ctx, ruleX, opts.margin, h - opts.margin, '#e6a6a6', 1.4);
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages, '#9a8f6a');
    }
  },
  {
    id: 'study',
    name: 'Study notes',
    layout: (w, h, opts) => ({
      left: opts.rtl ? opts.margin + EDGE_PAD : opts.margin,
      top: opts.margin + 96,
      right: opts.rtl ? w - opts.margin : w - opts.margin - EDGE_PAD,
      bottom: h - opts.margin,
      lineHeight: opts.lineHeight
    }),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      const left = opts.rtl ? opts.margin + EDGE_PAD : opts.margin;
      const right = opts.rtl ? w - opts.margin : w - opts.margin - EDGE_PAD;
      ctx.save();
      ctx.fillStyle = '#eff6ff';
      ctx.strokeStyle = '#bfdbfe';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(left, opts.margin, right - left, 78, 10) : ctx.rect(left, opts.margin, right - left, 78);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e40af';
      ctx.font = '600 15px Segoe UI, Arial, sans-serif';
      const topicX = opts.rtl ? right - 16 : left + 16;
      const dateX = opts.rtl ? left + (right - left) * 0.38 : left + (right - left) * 0.62;
      ctx.textAlign = opts.rtl ? 'right' : 'left';
      ctx.fillText('Topic', topicX, opts.margin + 26);
      ctx.textAlign = 'left';
      ctx.fillText('Date', dateX, opts.margin + 26);
      ctx.textAlign = opts.rtl ? 'right' : 'left';
      ctx.fillText('Key idea', topicX, opts.margin + 58);
      ctx.restore();
      horizontalLines(ctx, left, right, opts.margin + 96, h - opts.margin, opts.lineHeight, '#d3e1f1');
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  },
  {
    id: 'sticky',
    name: 'Sticky note',
    layout: (w, h, opts) => {
      const base = baseLayout(w, h, { ...opts, top: opts.margin + 28 });
      return {
        ...base,
        left: base.left + 24,
        right: base.right - 24
      };
    },
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#fff9c4');
      ctx.save();
      const gradient = ctx.createLinearGradient(0, 0, w, h);
      gradient.addColorStop(0, 'rgba(255,255,255,.35)');
      gradient.addColorStop(1, 'rgba(250,204,21,.12)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(180,140,20,.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, w - 36, h - 36);
      ctx.restore();
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages, '#a68b2a');
    }
  },
  {
    id: 'parchment',
    name: 'Warm parchment',
    layout: (w, h, opts) => baseLayout(w, h, opts),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#fbf3e2');
      ctx.save();
      const gradient = ctx.createRadialGradient(w * 0.5, h * 0.35, 20, w * 0.5, h * 0.5, w * 0.85);
      gradient.addColorStop(0, 'rgba(255,255,255,.5)');
      gradient.addColorStop(1, 'rgba(196,160,104,.16)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(140,105,60,.08)';
      for (let index = 0; index < 900; index += 1) {
        const x = (index * 97.31) % w;
        const y = (index * 53.77) % h;
        ctx.fillRect(x, y, 1.2, 1.2);
      }
      ctx.restore();
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages, '#9c7c4a');
    }
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    dark: true,
    layout: (w, h, opts) => baseLayout(w, h, opts),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#0b2a4a');
      grid(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, 28, 'rgba(147,197,253,.22)');
      grid(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, 140, 'rgba(147,197,253,.4)', 1.4);
      ctx.save();
      ctx.strokeStyle = 'rgba(191,219,254,.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(opts.margin - 8, opts.margin - 8, w - opts.margin * 2 + 16, h - opts.margin * 2 + 16);
      ctx.restore();
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages, 'rgba(191,219,254,.7)');
    }
  },
  {
    id: 'mint',
    name: 'Mint ruled',
    layout: (w, h, opts) => baseLayout(w, h, opts),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#f0fdf8');
      horizontalLines(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, opts.lineHeight, '#b8e6d2');
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages, '#5f9c86');
    }
  },
  {
    id: 'lavender',
    name: 'Lavender dotted',
    layout: (w, h, opts) => baseLayout(w, h, opts),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#faf5ff');
      dots(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, 28, '#d8b4fe', 1.3);
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages, '#8b6bb0');
    }
  },
  {
    id: 'rose',
    name: 'Rose ruled',
    layout: (w, h, opts) => baseLayout(w, h, opts),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#fff5f6');
      horizontalLines(ctx, opts.margin, w - opts.margin, opts.margin, h - opts.margin, opts.lineHeight, '#f3c6cc');
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages, '#b07a82');
    }
  },
  {
    id: 'minimal',
    name: 'Minimal margin',
    layout: (w, h, opts) => baseLayout(w, h, { ...opts, top: opts.margin + 24 }),
    draw(ctx, w, h, opts) {
      fill(ctx, w, h, '#ffffff');
      ctx.save();
      ctx.strokeStyle = '#dbe7f4';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(opts.margin, opts.margin);
      ctx.lineTo(w - opts.margin, opts.margin);
      ctx.stroke();
      ctx.restore();
      pageNumber(ctx, w, h, opts.pageIndex, opts.totalPages);
    }
  }
];

export function getPaper(id) {
  return PAPER_DESIGNS.find((paper) => paper.id === id) || PAPER_DESIGNS[0];
}
