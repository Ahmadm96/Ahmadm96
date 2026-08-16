// Turn "plain text with **highlighted** words" into pptxgenjs rich-text runs.
// Highlighted segments render bold + orange; used for headlines/body copy
// that should echo the source deck's orange keyword emphasis.
const { COLORS } = require("./theme");

function parseHighlight(str, baseOpts = {}, highlightColor = COLORS.orange) {
  const parts = str.split(/(\*\*[^*]+\*\*)/g).filter((s) => s.length > 0);
  return parts.map((part) => {
    const isHi = part.startsWith("**") && part.endsWith("**");
    const text = isHi ? part.slice(2, -2) : part;
    return {
      text,
      options: isHi
        ? { ...baseOpts, color: highlightColor, bold: true }
        : { ...baseOpts },
    };
  });
}

module.exports = { parseHighlight };
