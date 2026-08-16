// Render a small line-icon set to PNG (white glyph, transparent bg) for use
// on both dark and light slides (colored at composite time by the caller).
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");
const Fi = require("react-icons/fi");

const OUT_DIR = path.join(__dirname, "..", "assets", "icons");
const COLORS = { white: "#FFFFFF", orange: "#F47920", navy: "#0B1B2E" };
for (const c of Object.keys(COLORS)) {
  fs.mkdirSync(path.join(OUT_DIR, c), { recursive: true });
}

// name -> react-icons/fi component
const ICONS = {
  print: Fi.FiFileText,
  broadcast: Fi.FiTv,
  online: Fi.FiGlobe,
  social: Fi.FiSmartphone,
  team: Fi.FiUsers,
  ai: Fi.FiCpu,
  chart: Fi.FiBarChart2,
  shield: Fi.FiShield,
  award: Fi.FiAward,
  map: Fi.FiMapPin,
  check: Fi.FiCheckCircle,
  target: Fi.FiTarget,
  bell: Fi.FiBell,
  layers: Fi.FiLayers,
  message: Fi.FiMessageCircle,
  trending: Fi.FiTrendingUp,
  calendar: Fi.FiCalendar,
  briefcase: Fi.FiBriefcase,
  dollar: Fi.FiDollarSign,
  clock: Fi.FiClock,
  mail: Fi.FiMail,
  phone: Fi.FiPhone,
  arrowRight: Fi.FiArrowRight,
  star: Fi.FiStar,
};

async function run() {
  for (const [name, Comp] of Object.entries(ICONS)) {
    for (const [colorName, hex] of Object.entries(COLORS)) {
      const svg = ReactDOMServer.renderToStaticMarkup(
        React.createElement(Comp, { size: 256, color: hex })
      );
      const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="256" height="256">${svg.replace(
        /<svg[^>]*>|<\/svg>/g,
        ""
      )}</svg>`;
      const outPath = path.join(OUT_DIR, colorName, `${name}.png`);
      await sharp(Buffer.from(full)).resize(256, 256).png().toFile(outPath);
      console.log("wrote", outPath);
    }
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
