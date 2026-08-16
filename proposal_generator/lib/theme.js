// CARMA proposal-deck brand theme: palette, fonts, spacing.
// Colors are hex WITHOUT '#' (pptxgenjs requirement).

const COLORS = {
  navy: "0B1B2E", // primary dark background
  navyMid: "13233A",
  orange: "F47920", // CARMA accent
  orangeDark: "D9650F",
  white: "FFFFFF",
  black: "111111",
  ink: "1A1A1A", // near-black body text on light slides
  gray: "6B7280", // secondary/muted text
  grayLight: "9AA4B2",
  line: "E3E6EA", // hairline dividers on light slides
  cardBg: "F5F6F8", // subtle card fill on light slides
  cardBgDark: "0F2038", // subtle card fill on dark slides
  positive: "1F9D55",
  negative: "D64545",
};

const FONT = {
  head: "Arial", // safe-list, matches ArialMT/HelveticaNowDisplay fallback seen in source deck
  body: "Arial",
};

const SIZE = {
  title: 40,
  sectionNumber: 120,
  sectionTitle: 34,
  headline: 24,
  subhead: 16,
  body: 13,
  caption: 10,
};

// 16:9 widescreen, matches source deck (13.333in x 7.5in)
const PAGE = { w: 13.333, h: 7.5 };
const MARGIN = 0.5;

module.exports = { COLORS, FONT, SIZE, PAGE, MARGIN };
