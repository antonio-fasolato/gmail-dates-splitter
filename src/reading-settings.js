(function (root) {
  'use strict';

  const defaults = Object.freeze({
    enabled: true,
    colors: Object.freeze(['#1a73e8', '#d93025', '#f9ab00', '#188038', '#9334e6', '#5f6368'])
  });

  function normalize(value) {
    const input = value && typeof value === 'object' ? value : {};
    const colors = Array.isArray(input.colors) ? input.colors : [];
    return {
      enabled: typeof input.enabled === 'boolean' ? input.enabled : defaults.enabled,
      colors: defaults.colors.map((fallback, index) =>
        typeof colors[index] === 'string' && /^#[0-9a-f]{6}$/i.test(colors[index])
          ? colors[index].toLowerCase() : fallback)
    };
  }

  const api = { defaults, normalize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GmailReadingSettings = api;
})(globalThis);
