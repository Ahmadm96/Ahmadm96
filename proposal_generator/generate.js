#!/usr/bin/env node
// CARMA-format proposal generator.
// Usage: node generate.js <config.json> <output.pptx>
//
// Reads a JSON proposal config (see examples/example-config.json and
// README.md for the schema) and emits a .pptx that follows CARMA's
// standard client-proposal structure: cover, section dividers, service
// overview grids, team, fee tables, investment summary, closing.

const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

const { COLORS, FONT, SIZE, PAGE } = require("./lib/theme");
const { parseHighlight } = require("./lib/richtext");
const { addLockup } = require("./lib/header");

const ASSETS = path.join(__dirname, "assets");
const icon = (name, color = "orange") =>
  path.join(ASSETS, "icons", color, `${name}.png`);
const bg = (name) => path.join(ASSETS, "bg", `${name}.png`);

function assertFile(p, what) {
  if (p && !fs.existsSync(p)) {
    throw new Error(`${what} not found: ${p}`);
  }
}

// ---------------------------------------------------------------- helpers --

function sectionLabel(slide, text, opts = {}) {
  if (!text) return;
  slide.addText(text, {
    x: opts.x != null ? opts.x : 4.6,
    y: opts.y != null ? opts.y : 0.4,
    w: opts.w != null ? opts.w : 8.2,
    h: 0.4,
    align: opts.align || "right",
    fontFace: FONT.body,
    fontSize: 13,
    color: COLORS.gray,
    margin: 0,
  });
}

function footerPageNote(slide, ctx, pageNum) {
  slide.addText(`${ctx.client.name} – ${ctx.proposal.title}`, {
    x: 0.5,
    y: PAGE.h - 0.35,
    w: 8,
    h: 0.25,
    fontFace: FONT.body,
    fontSize: 8,
    color: COLORS.grayLight,
    margin: 0,
  });
  slide.addText(String(pageNum), {
    x: PAGE.w - 1.0,
    y: PAGE.h - 0.35,
    w: 0.5,
    h: 0.25,
    align: "right",
    fontFace: FONT.body,
    fontSize: 8,
    color: COLORS.grayLight,
    margin: 0,
  });
}

function avatar(slide, x, y, d, member) {
  if (member.photo) {
    slide.addImage({
      path: member.photo,
      x,
      y,
      w: d,
      h: d,
      sizing: { type: "cover", w: d, h: d },
      rounding: true,
    });
  } else {
    slide.addShape("ellipse", {
      x,
      y,
      w: d,
      h: d,
      fill: { color: COLORS.navy },
      line: { color: COLORS.orange, width: 1.5 },
    });
    const initials =
      member.initials ||
      member.name
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
    slide.addText(initials, {
      x,
      y,
      w: d,
      h: d,
      align: "center",
      valign: "middle",
      fontFace: FONT.head,
      fontSize: 18,
      bold: true,
      color: COLORS.white,
      margin: 0,
    });
  }
}

// ------------------------------------------------------------- slide types --

function buildCover(pres, s, ctx) {
  const slide = pres.addSlide();
  slide.background = { path: bg("bg_cover") };
  addLockup(slide, ctx, { dark: true });

  slide.addText(s.title, {
    x: 0.5,
    y: 3.55,
    w: 9.5,
    h: 1.7,
    fontFace: FONT.head,
    fontSize: SIZE.title,
    bold: true,
    color: COLORS.white,
    lineSpacingMultiple: 1.02,
    margin: 0,
  });

  if (s.subtitle) {
    slide.addText(s.subtitle, {
      x: 0.5,
      y: 5.15,
      w: 7.3,
      h: 0.9,
      fontFace: FONT.body,
      fontSize: 13,
      color: "D7DCE3",
      lineSpacingMultiple: 1.15,
      margin: 0,
    });
  }

  slide.addShape("roundRect", {
    x: 0.5,
    y: 6.3,
    w: 2.6,
    h: 0.55,
    rectRadius: 0.28,
    fill: { color: COLORS.orange },
    line: { type: "none" },
  });
  slide.addText(s.badge || "Proposal", {
    x: 0.5,
    y: 6.3,
    w: 2.6,
    h: 0.55,
    align: "center",
    valign: "middle",
    fontFace: FONT.head,
    fontSize: 14,
    color: COLORS.white,
    bold: true,
    margin: 0,
  });

  slide.addText(s.date || "", {
    x: 9.3,
    y: 6.45,
    w: 3.5,
    h: 0.35,
    align: "right",
    fontFace: FONT.body,
    fontSize: 12,
    color: "C9CFD8",
    margin: 0,
  });
}

function buildDivider(pres, s, ctx, num) {
  const slide = pres.addSlide();
  slide.background = { path: bg("bg_divider") };
  addLockup(slide, ctx, { dark: true });

  slide.addText(s.number || num, {
    x: 9.3,
    y: 1.7,
    w: 3.5,
    h: 3.2,
    align: "right",
    fontFace: FONT.head,
    fontSize: SIZE.sectionNumber,
    color: COLORS.white,
    transparency: 82,
    margin: 0,
  });

  slide.addText(s.title, {
    x: 0.5,
    y: 2.7,
    w: 7.2,
    h: 1.6,
    fontFace: FONT.head,
    fontSize: SIZE.sectionTitle,
    bold: true,
    color: COLORS.white,
    lineSpacingMultiple: 1.05,
    margin: 0,
  });

  if (s.description) {
    slide.addText(parseHighlight(s.description, { fontSize: 13 }), {
      x: 0.5,
      y: 4.15,
      w: 6.8,
      h: 1.1,
      fontFace: FONT.body,
      color: "D7DCE3",
      lineSpacingMultiple: 1.2,
      margin: 0,
    });
  }
}

function buildIntro(pres, s, ctx, pageNum) {
  const slide = pres.addSlide();
  slide.background = { color: COLORS.white };
  addLockup(slide, ctx);
  sectionLabel(slide, s.sectionLabel);

  const textW = s.image ? 6.9 : 11.8;
  slide.addText(parseHighlight(s.headline, { fontSize: SIZE.headline }), {
    x: 0.5,
    y: 1.15,
    w: textW,
    h: 1.15,
    fontFace: FONT.head,
    bold: true,
    color: COLORS.ink,
    lineSpacingMultiple: 1.08,
    margin: 0,
  });

  let y = 2.5;
  (s.bullets || []).forEach((b) => {
    slide.addImage({ path: icon("check"), x: 0.5, y: y + 0.03, w: 0.18, h: 0.18 });
    const lines = Math.ceil(b.length / (s.image ? 78 : 130));
    const h = Math.max(0.5, lines * 0.28);
    slide.addText(parseHighlight(b, { fontSize: SIZE.body }), {
      x: 0.82,
      y,
      w: textW - 0.4,
      h,
      fontFace: FONT.body,
      color: COLORS.ink,
      lineSpacingMultiple: 1.25,
      margin: 0,
    });
    y += h + 0.28;
  });

  if (s.image) {
    slide.addImage({
      path: s.image,
      x: 7.7,
      y: 1.3,
      w: 5.1,
      h: 5.1,
      sizing: { type: "contain", w: 5.1, h: 5.1 },
    });
  }
  footerPageNote(slide, ctx, pageNum);
}

function buildIconGrid(pres, s, ctx, pageNum) {
  const slide = pres.addSlide();
  slide.background = { color: COLORS.white };
  addLockup(slide, ctx);
  sectionLabel(slide, s.sectionLabel);

  if (s.headline) {
    slide.addText(parseHighlight(s.headline, { fontSize: 21 }), {
      x: 0.6,
      y: 1.05,
      w: 12.1,
      h: 1.3,
      align: "center",
      fontFace: FONT.head,
      bold: true,
      color: COLORS.ink,
      lineSpacingMultiple: 1.15,
      margin: 0,
    });
  }

  const cols = s.columns || [];
  const n = cols.length;
  const gridY = s.headline ? 2.55 : 1.3;
  const gridW = 12.1;
  const colW = gridW / n;
  cols.forEach((col, i) => {
    const x = 0.6 + i * colW;
    if (i > 0) {
      slide.addShape("line", {
        x,
        y: gridY,
        w: 0,
        h: 4.1,
        line: { color: COLORS.line, width: 1 },
      });
    }
    const cx = x + 0.35;
    if (col.icon) {
      slide.addImage({ path: icon(col.icon), x: cx, y: gridY, w: 0.4, h: 0.4 });
    }
    slide.addText(col.title, {
      x: cx,
      y: gridY + 0.5,
      w: colW - 0.6,
      h: 0.35,
      fontFace: FONT.head,
      bold: true,
      fontSize: 14,
      color: COLORS.ink,
      margin: 0,
    });
    slide.addText(col.body || "", {
      x: cx,
      y: gridY + 0.9,
      w: colW - 0.6,
      h: 1.3,
      fontFace: FONT.body,
      fontSize: 11,
      color: COLORS.gray,
      lineSpacingMultiple: 1.2,
      margin: 0,
    });
    if (col.bullets && col.bullets.length) {
      slide.addText(
        col.bullets.map((b, bi) => ({
          text: b,
          options: {
            fontSize: 10.5,
            color: COLORS.ink,
            bullet: { code: "25CF", color: COLORS.orange },
            breakLine: bi < col.bullets.length - 1,
            paraSpaceAfter: 6,
          },
        })),
        {
          x: cx,
          y: gridY + 2.2,
          w: colW - 0.6,
          h: 1.8,
          fontFace: FONT.body,
          lineSpacingMultiple: 1.15,
          margin: 0,
        }
      );
    }
  });
  footerPageNote(slide, ctx, pageNum);
}

function buildPillars(pres, s, ctx, pageNum) {
  const slide = pres.addSlide();
  slide.background = { color: COLORS.white };
  addLockup(slide, ctx);
  sectionLabel(slide, s.sectionLabel);

  slide.addText(parseHighlight(s.headline, { fontSize: 22 }), {
    x: 0.6,
    y: 1.0,
    w: 12.1,
    h: 1.1,
    align: "center",
    fontFace: FONT.head,
    bold: true,
    color: COLORS.ink,
    lineSpacingMultiple: 1.1,
    margin: 0,
  });

  const items = s.items || [];
  const n = items.length;
  const gap = 0.22;
  const totalW = 12.1;
  const cardW = (totalW - gap * (n - 1)) / n;
  const y0 = 2.6;
  items.forEach((it, i) => {
    const x = 0.6 + i * (cardW + gap);
    const hi = i === s.highlightIndex;
    const cardH = hi ? 3.3 : 2.9;
    const cardY = hi ? y0 - 0.2 : y0;
    slide.addShape("roundRect", {
      x,
      y: cardY,
      w: cardW,
      h: cardH,
      rectRadius: 0.08,
      fill: { color: hi ? COLORS.navy : COLORS.cardBg },
      line: { type: "none" },
    });
    slide.addImage({
      path: icon(it.icon, hi ? "white" : "orange"),
      x: x + cardW / 2 - 0.22,
      y: cardY + 0.3,
      w: 0.44,
      h: 0.44,
    });
    slide.addText(it.title, {
      x: x + 0.12,
      y: cardY + 0.95,
      w: cardW - 0.24,
      h: 0.6,
      align: "center",
      fontFace: FONT.head,
      bold: true,
      fontSize: 12.5,
      color: hi ? COLORS.white : COLORS.ink,
      lineSpacingMultiple: 1.05,
      margin: 0,
    });
    slide.addText(it.body || "", {
      x: x + 0.14,
      y: cardY + 1.6,
      w: cardW - 0.28,
      h: cardH - 1.75,
      align: "center",
      fontFace: FONT.body,
      fontSize: 10,
      color: hi ? "C9CFD8" : COLORS.gray,
      lineSpacingMultiple: 1.15,
      margin: 0,
    });
  });
  footerPageNote(slide, ctx, pageNum);
}

function buildTeam(pres, s, ctx, pageNum) {
  const slide = pres.addSlide();
  slide.background = { color: COLORS.white };
  addLockup(slide, ctx);
  sectionLabel(slide, s.sectionLabel);

  slide.addText(parseHighlight(s.headline, { fontSize: 15 }), {
    x: 0.6,
    y: 1.05,
    w: 12.1,
    h: 0.7,
    align: "center",
    fontFace: FONT.body,
    color: COLORS.ink,
    lineSpacingMultiple: 1.2,
    margin: 0,
  });

  const members = s.members || [];
  const n = members.length;
  const gap = 0.3;
  const totalW = 12.1;
  const colW = (totalW - gap * (n - 1)) / n;
  const y0 = 2.15;
  const d = 1.15;
  members.forEach((m, i) => {
    const x = 0.6 + i * (colW + gap);
    if (i > 0) {
      slide.addShape("line", {
        x: x - gap / 2,
        y: y0 + d + 0.75,
        w: 0,
        h: 2.2,
        line: { color: COLORS.line, width: 1 },
      });
    }
    avatar(slide, x + colW / 2 - d / 2, y0, d, m);
    slide.addText(m.name, {
      x,
      y: y0 + d + 0.15,
      w: colW,
      h: 0.35,
      align: "center",
      fontFace: FONT.head,
      bold: true,
      fontSize: 13,
      color: COLORS.ink,
      margin: 0,
    });
    if (m.icon) {
      slide.addImage({ path: icon(m.icon), x: x + colW / 2 - 0.14, y: y0 + d + 0.75, w: 0.28, h: 0.28 });
    }
    slide.addText(m.role, {
      x,
      y: y0 + d + 1.1,
      w: colW,
      h: 0.3,
      align: "center",
      fontFace: FONT.head,
      bold: true,
      fontSize: 11,
      color: COLORS.ink,
      margin: 0,
    });
    if (m.bullets && m.bullets.length) {
      slide.addText(
        m.bullets.map((b, bi) => ({
          text: b,
          options: {
            fontSize: 10,
            color: COLORS.gray,
            bullet: { code: "2022", color: COLORS.orange },
            breakLine: bi < m.bullets.length - 1,
            paraSpaceAfter: 5,
          },
        })),
        {
          x,
          y: y0 + d + 1.5,
          w: colW,
          h: 1.4,
          fontFace: FONT.body,
          lineSpacingMultiple: 1.15,
          margin: 0,
        }
      );
    }
  });
  footerPageNote(slide, ctx, pageNum);
}

function buildStats(pres, s, ctx, pageNum) {
  const slide = pres.addSlide();
  slide.background = { color: COLORS.white };
  addLockup(slide, ctx);

  slide.addText(parseHighlight(s.headline, { fontSize: 26 }), {
    x: 0.6,
    y: 1.0,
    w: 12.1,
    h: 0.6,
    align: "center",
    fontFace: FONT.head,
    bold: true,
    color: COLORS.ink,
    margin: 0,
  });
  if (s.subhead) {
    slide.addText(s.subhead, {
      x: 0.6,
      y: 1.55,
      w: 12.1,
      h: 0.4,
      align: "center",
      fontFace: FONT.body,
      fontSize: 13,
      color: COLORS.gray,
      margin: 0,
    });
  }

  const stats = s.stats || [];
  const n = stats.length;
  const rowW = 6.5;
  const rowX = (PAGE.w - rowW) / 2;
  const colW = rowW / n;
  stats.forEach((st, i) => {
    const x = rowX + i * colW;
    if (i > 0) {
      slide.addShape("line", {
        x,
        y: 2.4,
        w: 0,
        h: 1.0,
        line: { color: COLORS.line, width: 1 },
      });
    }
    slide.addText(st.value, {
      x,
      y: 2.35,
      w: colW,
      h: 0.65,
      align: "center",
      fontFace: FONT.head,
      bold: true,
      fontSize: 32,
      color: COLORS.ink,
      margin: 0,
    });
    slide.addText(st.label, {
      x,
      y: 3.0,
      w: colW,
      h: 0.35,
      align: "center",
      fontFace: FONT.body,
      fontSize: 11,
      color: COLORS.gray,
      margin: 0,
    });
  });

  const callouts = s.callouts || [];
  const cw = 3.4;
  callouts.forEach((c, i) => {
    const x = i === 0 ? 0.6 : PAGE.w - 0.6 - cw;
    const y = 4.1;
    slide.addShape("roundRect", {
      x,
      y,
      w: cw,
      h: 1.15,
      rectRadius: 0.06,
      fill: { color: COLORS.cardBg },
      line: { type: "none" },
    });
    slide.addText(c.title, {
      x: x + 0.25,
      y: y + 0.18,
      w: cw - 0.5,
      h: 0.35,
      fontFace: FONT.head,
      bold: true,
      fontSize: 12,
      color: COLORS.ink,
      margin: 0,
    });
    slide.addText(c.body, {
      x: x + 0.25,
      y: y + 0.55,
      w: cw - 0.5,
      h: 0.5,
      fontFace: FONT.body,
      fontSize: 10,
      color: COLORS.gray,
      margin: 0,
    });
  });
  footerPageNote(slide, ctx, pageNum);
}

function buildLogos(pres, s, ctx, pageNum) {
  const slide = pres.addSlide();
  slide.background = { color: COLORS.white };
  addLockup(slide, ctx);

  slide.addText(parseHighlight(s.headline, { fontSize: 24 }), {
    x: 0.6,
    y: 0.95,
    w: 12.1,
    h: 0.55,
    align: "center",
    fontFace: FONT.head,
    bold: true,
    color: COLORS.ink,
    margin: 0,
  });
  if (s.body) {
    slide.addText(s.body, {
      x: 1.5,
      y: 1.5,
      w: 10.3,
      h: 0.6,
      align: "center",
      fontFace: FONT.body,
      fontSize: 11.5,
      color: COLORS.gray,
      lineSpacingMultiple: 1.2,
      margin: 0,
    });
  }

  const logos = s.logos || [];
  const cols = 6;
  const rows = Math.ceil(logos.length / cols);
  const gridW = 12.1;
  const colW = gridW / cols;
  const rowH = 1.05;
  const y0 = 2.5;
  logos.forEach((lg, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 0.6 + col * colW;
    const y = y0 + row * rowH;
    if (typeof lg === "object" && lg.image) {
      slide.addImage({
        path: lg.image,
        x: x + 0.15,
        y: y + 0.1,
        w: colW - 0.3,
        h: 0.5,
        sizing: { type: "contain", w: colW - 0.3, h: 0.5 },
      });
    } else {
      const name = typeof lg === "object" ? lg.name : lg;
      slide.addText(name, {
        x: x + 0.1,
        y: y + 0.1,
        w: colW - 0.2,
        h: 0.5,
        align: "center",
        valign: "middle",
        fontFace: FONT.head,
        bold: true,
        fontSize: 13,
        color: COLORS.ink,
        margin: 0,
      });
    }
    slide.addShape("line", {
      x: x + 0.15,
      y: y + 0.72,
      w: colW - 0.3,
      h: 0,
      line: { color: COLORS.line, width: 1 },
    });
  });
  footerPageNote(slide, ctx, pageNum);
}

function buildAwards(pres, s, ctx, pageNum) {
  const slide = pres.addSlide();
  slide.background = { color: COLORS.navy };
  addLockup(slide, ctx, { dark: true });

  const stats = s.stats || [];
  let sx = 0.6;
  stats.forEach((st) => {
    slide.addText(st.value, {
      x: sx,
      y: 0.95,
      w: 2.2,
      h: 0.9,
      align: "center",
      fontFace: FONT.head,
      bold: true,
      fontSize: 40,
      color: COLORS.white,
      margin: 0,
    });
    slide.addText(st.label, {
      x: sx,
      y: 1.95,
      w: 2.2,
      h: 0.65,
      align: "center",
      fontFace: FONT.body,
      fontSize: 10,
      color: "C9CFD8",
      lineSpacingMultiple: 1.15,
      margin: 0,
    });
    sx += 2.4;
  });

  if (s.description) {
    slide.addText(s.description, {
      x: 3.4,
      y: 2.95,
      w: 9.3,
      h: 0.75,
      fontFace: FONT.body,
      fontSize: 12,
      color: "D7DCE3",
      lineSpacingMultiple: 1.25,
      margin: 0,
    });
  }

  const items = s.items || [];
  const colH = items.length > 6 ? Math.ceil(items.length / 2) : items.length;
  const colCount = items.length > 6 ? 2 : 1;
  items.forEach((it, i) => {
    const col = Math.floor(i / colH);
    const row = i % colH;
    slide.addImage({
      path: icon("check", "orange"),
      x: 3.4 + col * 4.7,
      y: 3.85 + row * 0.4,
      w: 0.18,
      h: 0.18,
    });
    slide.addText(it, {
      x: 3.7 + col * 4.7,
      y: 3.8 + row * 0.4,
      w: 4.3,
      h: 0.35,
      fontFace: FONT.body,
      fontSize: 11,
      color: COLORS.white,
      margin: 0,
    });
  });
  footerPageNote(slide, ctx, pageNum);
}

function buildFeeTable(pres, s, ctx, pageNum) {
  const slide = pres.addSlide();
  slide.background = { color: COLORS.white };

  slide.addText(parseHighlight(s.headline, { fontSize: 19 }), {
    x: 0.5,
    y: 0.4,
    w: 12.3,
    h: 0.7,
    fontFace: FONT.head,
    bold: true,
    color: COLORS.ink,
    lineSpacingMultiple: 1.1,
    margin: 0,
  });

  const colX = { service: 0.5, description: 2.9, scope: 8.3, fee: 10.6 };
  const colW = { service: 2.3, description: 5.2, scope: 2.15, fee: 2.2 };
  const headY = 1.35;
  ["Service", "Description", "Scope", "Fee Structure"].forEach((h, i) => {
    const key = ["service", "description", "scope", "fee"][i];
    slide.addText(h, {
      x: colX[key],
      y: headY,
      w: colW[key],
      h: 0.3,
      fontFace: FONT.head,
      italic: true,
      bold: true,
      fontSize: 13,
      color: COLORS.ink,
      margin: 0,
    });
    slide.addShape("line", {
      x: colX[key],
      y: headY + 0.32,
      w: colW[key],
      h: 0,
      line: { color: COLORS.orange, width: 1.5 },
    });
  });

  let y = headY + 0.55;
  (s.rows || []).forEach((row, i) => {
    const rowH = row.rowH || 1.7;
    slide.addText(row.service, {
      x: colX.service,
      y,
      w: colW.service,
      h: rowH,
      fontFace: FONT.head,
      italic: true,
      bold: true,
      fontSize: 12,
      color: COLORS.ink,
      margin: 0,
    });
    const descRuns = (row.description || []).map((d, di) => ({
      text: d,
      options: {
        fontSize: 10.5,
        italic: true,
        color: COLORS.ink,
        bullet: { code: "2714", color: COLORS.orange },
        breakLine: di < row.description.length - 1,
        paraSpaceAfter: 8,
      },
    }));
    slide.addText(descRuns, {
      x: colX.description,
      y,
      w: colW.description,
      h: rowH,
      fontFace: FONT.body,
      lineSpacingMultiple: 1.15,
      margin: 0,
    });
    if (row.scope) {
      const scopeRuns = (Array.isArray(row.scope) ? row.scope : [row.scope]).map(
        (sc, si, arr) => ({
          text: sc,
          options: {
            fontSize: 10.5,
            italic: true,
            color: COLORS.ink,
            bullet: { code: "2714", color: COLORS.orange },
            breakLine: si < arr.length - 1,
            paraSpaceAfter: 8,
          },
        })
      );
      slide.addText(scopeRuns, {
        x: colX.scope,
        y,
        w: colW.scope,
        h: rowH,
        fontFace: FONT.body,
        lineSpacingMultiple: 1.15,
        margin: 0,
      });
    }
    slide.addText(row.fee || "", {
      x: colX.fee,
      y,
      w: colW.fee,
      h: rowH,
      fontFace: FONT.body,
      italic: true,
      fontSize: 11,
      color: COLORS.ink,
      lineSpacingMultiple: 1.2,
      margin: 0,
    });
    y += rowH;
    if (i < s.rows.length - 1) {
      slide.addShape("line", {
        x: 0.5,
        y: y - 0.06,
        w: 12.3,
        h: 0,
        line: { color: COLORS.line, width: 1 },
      });
    }
  });
  footerPageNote(slide, ctx, pageNum);
}

function buildInvestmentSummary(pres, s, ctx, pageNum) {
  const slide = pres.addSlide();
  slide.background = { color: "F5F6F8" };

  slide.addText(s.headline || "Total Investment for the Proposed Scope of Work", {
    x: 0.6,
    y: 0.55,
    w: 8,
    h: 0.4,
    fontFace: FONT.head,
    fontSize: 18,
    color: COLORS.ink,
    margin: 0,
  });

  const tX = 0.6,
    tW = 6.9;
  slide.addText("Item #", {
    x: tX,
    y: 1.25,
    w: 0.9,
    h: 0.3,
    italic: true,
    fontFace: FONT.head,
    fontSize: 12,
    color: COLORS.ink,
    margin: 0,
  });
  slide.addText("Deliverables", {
    x: tX + 0.9,
    y: 1.25,
    w: tW - 0.9,
    h: 0.3,
    italic: true,
    fontFace: FONT.head,
    fontSize: 12,
    color: COLORS.ink,
    margin: 0,
  });
  slide.addShape("line", {
    x: tX,
    y: 1.58,
    w: tW,
    h: 0,
    line: { color: COLORS.orange, width: 1.5 },
  });

  let y = 1.75;
  (s.items || []).forEach((it, i) => {
    const h = it.rowH || 0.75;
    slide.addText(String(it.num), {
      x: tX,
      y,
      w: 0.9,
      h,
      italic: true,
      fontFace: FONT.body,
      fontSize: 11,
      color: COLORS.ink,
      margin: 0,
    });
    slide.addText(
      [
        { text: it.deliverable + "\n", options: { bold: true, fontSize: 12, color: COLORS.ink } },
        { text: it.detail || "", options: { fontSize: 10.5, color: COLORS.gray } },
      ],
      { x: tX + 0.9, y, w: tW - 0.9, h, fontFace: FONT.body, lineSpacingMultiple: 1.15, margin: 0 }
    );
    y += h;
    slide.addShape("line", {
      x: tX,
      y: y - 0.06,
      w: tW,
      h: 0,
      line: { color: COLORS.line, width: 1 },
    });
  });

  (s.totals || []).forEach((t) => {
    slide.addText(t.label, {
      x: tX,
      y,
      w: tW - 2.5,
      h: 0.5,
      fontFace: FONT.body,
      fontSize: 11,
      color: COLORS.ink,
      lineSpacingMultiple: 1.1,
      margin: 0,
    });
    slide.addText(t.value, {
      x: tX + tW - 2.5,
      y,
      w: 2.5,
      h: 0.5,
      align: "right",
      fontFace: FONT.head,
      bold: true,
      fontSize: 13,
      color: COLORS.ink,
      margin: 0,
    });
    y += 0.55;
  });

  (s.notes || []).forEach((n, i) => {
    slide.addImage({ path: icon("check"), x: tX, y: 6.55 + i * 0.3, w: 0.15, h: 0.15 });
    slide.addText(n, {
      x: tX + 0.25,
      y: 6.48 + i * 0.3,
      w: tW,
      h: 0.3,
      italic: true,
      fontFace: FONT.body,
      fontSize: 9.5,
      color: COLORS.gray,
      margin: 0,
    });
  });

  const cardX = 8.1,
    cardW = 4.6;
  slide.addShape("roundRect", {
    x: cardX,
    y: 1.05,
    w: cardW,
    h: 4.9,
    rectRadius: 0.08,
    fill: { color: COLORS.white },
    shadow: {
      type: "outer",
      color: "9AA4B2",
      opacity: 0.35,
      blur: 10,
      offset: 3,
      angle: 90,
    },
    line: { type: "none" },
  });
  slide.addText(s.periodLabel || "12 Month Investment", {
    x: cardX,
    y: 1.3,
    w: cardW,
    h: 0.4,
    align: "center",
    italic: true,
    bold: true,
    fontFace: FONT.head,
    fontSize: 15,
    color: COLORS.ink,
    margin: 0,
  });
  slide.addShape("line", {
    x: cardX + 0.4,
    y: 1.78,
    w: cardW - 0.8,
    h: 0,
    line: { color: COLORS.orange, width: 1.5 },
  });

  const lines = s.periodLines || [];
  let cy = 2.05;
  const rowH2 = (4.9 - 1.0) / Math.max(lines.length, 1);
  lines.forEach((ln, i) => {
    slide.addText(ln.value, {
      x: cardX,
      y: cy,
      w: cardW,
      h: rowH2 - 0.15,
      align: "center",
      valign: "middle",
      italic: !!ln.italic,
      bold: !ln.italic,
      fontFace: FONT.head,
      fontSize: ln.italic ? 12 : 15,
      color: COLORS.ink,
      lineSpacingMultiple: 1.15,
      margin: 0,
    });
    cy += rowH2;
    if (i < lines.length - 1) {
      slide.addShape("line", {
        x: cardX + 0.3,
        y: cy - 0.08,
        w: cardW - 0.6,
        h: 0,
        line: { color: COLORS.line, width: 1 },
      });
    }
  });
  footerPageNote(slide, ctx, pageNum);
}

function buildClosing(pres, s, ctx) {
  const slide = pres.addSlide();
  slide.background = { path: bg("bg_closing") };
  addLockup(slide, ctx, { dark: true });

  slide.addText("Thank You", {
    x: 0.5,
    y: 1.8,
    w: 8,
    h: 0.9,
    fontFace: FONT.head,
    fontSize: 40,
    bold: true,
    color: COLORS.white,
    margin: 0,
  });

  slide.addText(parseHighlight(s.message || "", { fontSize: 14 }), {
    x: 0.5,
    y: 2.75,
    w: 7.4,
    h: 1.6,
    fontFace: FONT.body,
    color: "D7DCE3",
    lineSpacingMultiple: 1.3,
    margin: 0,
  });

  const c = s.contact || {};
  const ay = 4.75;
  avatar(slide, 0.5, ay, 0.95, { name: c.name || "?", photo: c.photo });
  slide.addText(c.name || "", {
    x: 1.65,
    y: ay,
    w: 5,
    h: 0.3,
    fontFace: FONT.head,
    bold: true,
    fontSize: 13,
    color: COLORS.white,
    margin: 0,
  });
  slide.addText(c.title || "", {
    x: 1.65,
    y: ay + 0.3,
    w: 5,
    h: 0.3,
    fontFace: FONT.body,
    fontSize: 11,
    color: "C9CFD8",
    margin: 0,
  });
  let cy = ay + 0.68;
  (c.phones || []).forEach((p) => {
    slide.addText(p, {
      x: 1.65,
      y: cy,
      w: 5,
      h: 0.26,
      fontFace: FONT.body,
      fontSize: 10,
      color: "C9CFD8",
      margin: 0,
    });
    cy += 0.26;
  });
  if (c.email) {
    slide.addText(c.email, {
      x: 1.65,
      y: cy + 0.06,
      w: 5,
      h: 0.26,
      fontFace: FONT.body,
      fontSize: 10,
      color: COLORS.orange,
      margin: 0,
    });
  }

  slide.addText(s.copyright || `Copyright © ${new Date().getFullYear()} ${ctx.agencyName}. All Rights Reserved.`, {
    x: 0.5,
    y: 7.05,
    w: 8,
    h: 0.3,
    fontFace: FONT.body,
    fontSize: 8.5,
    color: "8894A5",
    margin: 0,
  });
}

// ------------------------------------------------------------------ main --

const BUILDERS = {
  divider: buildDivider,
  intro: buildIntro,
  iconGrid: buildIconGrid,
  pillars: buildPillars,
  team: buildTeam,
  stats: buildStats,
  logos: buildLogos,
  awards: buildAwards,
  feeTable: buildFeeTable,
  investmentSummary: buildInvestmentSummary,
};

function main() {
  const [, , configPath, outPath] = process.argv;
  if (!configPath || !outPath) {
    console.error("Usage: node generate.js <config.json> <output.pptx>");
    process.exit(1);
  }
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  assertFile(config.client && config.client.logoPath, "client.logoPath");

  const ctx = {
    agencyName: config.agencyName || "CARMA",
    client: config.client,
    proposal: config.proposal,
  };

  const pres = new pptxgen();
  pres.defineLayout({ name: "CARMA_16x9", width: PAGE.w, height: PAGE.h });
  pres.layout = "CARMA_16x9";
  pres.author = ctx.agencyName;
  pres.title = `${config.client.name} – ${config.proposal.title}`;

  buildCover(pres, config.proposal, ctx);

  let dividerCount = 0;
  let pageNum = 2;
  (config.sections || []).forEach((s) => {
    if (s.type === "divider") dividerCount += 1;
    const builder = BUILDERS[s.type];
    if (!builder) {
      throw new Error(`Unknown section type: ${s.type}`);
    }
    if (s.type === "divider") {
      builder(pres, s, ctx, String(dividerCount).padStart(2, "0"));
    } else {
      builder(pres, s, ctx, pageNum);
    }
    pageNum += 1;
  });

  buildClosing(pres, config.closing || {}, ctx);

  pres.writeFile({ fileName: outPath }).then(() => {
    console.log("wrote", outPath);
  });
}

main();
