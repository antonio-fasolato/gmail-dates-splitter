(function (root) {
  'use strict';

  const defaults = Object.freeze({
    background: '#fdf3c4',
    textColor: '#5a4a12',
    fontFamily: 'Google Sans, Roboto, Arial, sans-serif',
    fontWeight: 500,
    fontSize: 13
  });

  function normalize(value) {
    const input = value && typeof value === 'object' ? value : {};
    const background = typeof input.background === 'string' && /^#[0-9a-f]{6}$/i.test(input.background)
      ? input.background.toLowerCase() : defaults.background;
    const textColor = typeof input.textColor === 'string' && /^#[0-9a-f]{6}$/i.test(input.textColor)
      ? input.textColor.toLowerCase() : defaults.textColor;
    const family = typeof input.fontFamily === 'string' ? input.fontFamily.trim() : '';
    // Keep a single font-family value; never accept additional CSS declarations.
    const fontFamily = family.length > 0 && family.length <= 160 && !/[;{}\u0000-\u001f\u007f]/.test(family)
      ? family : defaults.fontFamily;
    const weight = Number(input.fontWeight);
    const size = Number(input.fontSize);
    return {
      background,
      textColor,
      fontFamily,
      fontWeight: Number.isFinite(weight) && weight >= 600 && weight <= 900 ? 700 : defaults.fontWeight,
      fontSize: Number.isInteger(size) && size >= 10 && size <= 28 ? size : defaults.fontSize
    };
  }

  function colors(background) {
    if (background === defaults.background) return { foreground: '#5a4a12', hover: '#fbeaa6' };
    const rgb = [1, 3, 5].map((index) => parseInt(background.slice(index, index + 2), 16));
    const linear = rgb.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    const luminance = linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
    const light = luminance > 0.179;
    const hover = '#' + rgb.map((channel) =>
      Math.round(light ? channel * 0.9 : channel + (255 - channel) * 0.1).toString(16).padStart(2, '0')).join('');
    return { foreground: light ? '#000000' : '#ffffff', hover };
  }

  function apply(element, value) {
    const settings = normalize(value);
    const palette = colors(settings.background);
    const height = Math.max(32, Math.ceil(settings.fontSize * 1.5) + 8);
    const properties = {
      '--gdg-background': settings.background,
      '--gdg-hover': palette.hover,
      '--gdg-foreground': settings.textColor,
      '--gdg-font-family': settings.fontFamily,
      '--gdg-font-weight': settings.fontWeight,
      '--gdg-font-size': `${settings.fontSize}px`,
      '--gdg-header-height': `${height}px`
    };
    for (const [name, property] of Object.entries(properties)) element.style.setProperty(name, property);
    return height;
  }

  const api = { defaults, normalize, colors, apply };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GmailDateAppearance = api;
})(globalThis);
