const path = require("path");
const { COLORS, FONT } = require("./theme");

// Top-left brand lockup used on every light/dark content slide:
// [agency wordmark]  |  [client wordmark or logo]
function addLockup(slide, ctx, opts = {}) {
  const dark = !!opts.dark;
  const x = opts.x != null ? opts.x : 0.5;
  const y = opts.y != null ? opts.y : 0.35;
  const agencyColor = dark ? COLORS.white : COLORS.navy;
  const clientColor = dark ? COLORS.grayLight : COLORS.gray;

  // small orange ring mark as a stand-in for the agency logomark
  slide.addShape("ellipse", {
    x,
    y: y + 0.02,
    w: 0.26,
    h: 0.26,
    fill: { type: "none" },
    line: { color: COLORS.orange, width: 2 },
  });
  slide.addText(ctx.agencyName.slice(0, 1).toUpperCase(), {
    x,
    y: y + 0.02,
    w: 0.26,
    h: 0.26,
    align: "center",
    valign: "middle",
    fontFace: FONT.head,
    fontSize: 12,
    bold: true,
    color: COLORS.orange,
    margin: 0,
  });
  slide.addText(ctx.agencyName.toUpperCase(), {
    x: x - 0.02,
    y: y + 0.28,
    w: 1.1,
    h: 0.22,
    align: "center",
    fontFace: FONT.head,
    fontSize: 9,
    bold: true,
    color: agencyColor,
    charSpacing: 1,
    margin: 0,
  });

  slide.addShape("line", {
    x: x + 0.42,
    y: y - 0.02,
    w: 0,
    h: 0.5,
    line: { color: dark ? "3A4A63" : COLORS.line, width: 1 },
  });

  if (ctx.client.logoPath) {
    slide.addImage({
      path: ctx.client.logoPath,
      x: x + 0.58,
      y: y + 0.06,
      h: 0.38,
      sizing: { type: "contain", w: 1.6, h: 0.38 },
    });
  } else {
    slide.addText(ctx.client.name, {
      x: x + 0.58,
      y: y + 0.1,
      w: 2.6,
      h: 0.3,
      fontFace: FONT.head,
      fontSize: 13,
      bold: true,
      color: clientColor,
      margin: 0,
    });
  }
}

module.exports = { addLockup };
