/* Text normalization helpers (HTML -> plain text).
   Used for matching quiz/lecture page-data strings to rendered DOM text. */
(function () {
  const NS = (globalThis.FCCSolverShared = globalThis.FCCSolverShared || {});

  const ENTITY_MAP = {
    '&quot;': '"',
    '&#34;': '"',
    '&#x22;': '"',
    '&apos;': "'",
    '&#x27;': "'",
    '&#39;': "'",
    '&#x3C;': '<',
    '&#x3c;': '<',
    '&lt;': '<',
    '&gt;': '>',
    '&amp;': '&',
    '&#x26;': '&',
    '&#38;': '&',
    '&nbsp;': ' ',
    '&#160;': ' '
  };

  function decodeEntitiesOnce(text) {
    if (!text) return '';
    let out = String(text);
    // Named/numeric subset first.
    out = out.replace(/&(?:quot|apos|lt|gt|amp|nbsp|#34|#38|#39|#160|#x22|#x27|#x26|#x3c|#x3C);/g, (m) => {
      const key = m.toLowerCase().includes('#x3c') ? '&#x3C;' : m;
      return ENTITY_MAP[key] || ENTITY_MAP[m.toLowerCase()] || m;
    });
    // Generic decimal/hex numeric entities.
    out = out.replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try { return String.fromCodePoint(parseInt(hex, 16)); } catch (_) { return _; }
    });
    out = out.replace(/&#(\d+);/g, (_, dec) => {
      try { return String.fromCodePoint(parseInt(dec, 10)); } catch (_) { return _; }
    });
    return out;
  }

  function stripTags(html) {
    return String(html || '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/(p|div|li|h[1-6]|tr|pre|code)>/gi, ' ')
      .replace(/<[^>]*>/g, '');
  }

  /** Normalize HTML content to plain rendered text the way freeCodeCamp displays it.
   *  Note: page-data often contains doubly-escaped entities (e.g. "&#x26;lt;"),
   *  which the site renders as "<", so we decode twice. */
  function normalizeHTMLText(html) {
    let text = stripTags(html);
    text = decodeEntitiesOnce(text);
    text = decodeEntitiesOnce(text);
    return text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function normalizeText(text) {
    return String(text || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  }

  NS.normalize = {
    decodeEntitiesOnce,
    stripTags,
    normalizeHTMLText,
    normalizeText
  };
})();
