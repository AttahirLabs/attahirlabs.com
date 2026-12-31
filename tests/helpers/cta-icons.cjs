// Match a base arrow even when followed by an emoji variation selector or skin tone.
const arrowGlyph =
  /[\u2190-\u21ff\u2794-\u27af\u27b1-\u27be\u27f0-\u27ff\u2900-\u297f\u2b00-\u2b11\u2b30-\u2b4f\u{1f800}-\u{1f8ff}›»‹«▶◀⏩⏪⏫⏬🔼🔽☞☜👉👈👆👇🔀🔁🔂🔃🔄🔙🔚🔛🔜🔝]/u;
const arrowMarkup =
  /&[a-z]*(?:arr|arrow|rsaquo|lsaquo|raquo|laquo|triangleright|triangleleft);|#(?:diagonal|refresh)\b|(?:class|href|src)=["'][^"']*\b(?:arrow|chevron)s?\b/i;

function hasArrow(source) {
  const decoded = source.replace(/&#(?:x([\da-f]+)|(\d+));|\\([\da-f]{1,6})\s?/gi, (_, hex, decimal, css) =>
    String.fromCodePoint(decimal ? Number(decimal) : parseInt(hex || css, 16)),
  );
  return arrowGlyph.test(decoded) || arrowMarkup.test(decoded);
}

module.exports = { arrowGlyph, hasArrow };
