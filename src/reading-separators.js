(function () {
  'use strict';

  const readingSettings = globalThis.GmailReadingSettings;
  let settings = readingSettings.normalize();
  let settingsRevision = 0;
  let separators = [];
  let ready = false;
  const rowControls = new WeakMap();

  function inboxScope() {
    // Pagination may be represented in the hash; do not treat it as a different inbox.
    if (!/^#inbox(?:\/p\d+)?\/?$/.test(location.hash)) return null;
    return location.pathname.replace(/\/+$/, '') + '#inbox';
  }

  function threadId(row) {
    for (const name of ['data-legacy-thread-id', 'data-thread-id']) {
      const element = row.hasAttribute(name) ? row : row.querySelector(`[${name}]`);
      const id = element && element.getAttribute(name);
      if (id) return `${name}:${id}`;
    }
    return null;
  }

  function save() {
    if (!globalThis.GmailDateGroupsContextAvailable()) return;
    chrome.storage.local.set({ readingSeparators: separators }).catch((error) =>
      { if (globalThis.GmailDateGroupsContextAvailable()) console.warn('[Gmail Date Groups] Could not save reading separators', error); });
  }

  function button(text, title, action) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = text;
    element.dataset.gdgTooltip = title;
    element.setAttribute('aria-label', title);
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick']) {
      element.addEventListener(type, (event) => event.stopPropagation());
    }
    element.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!globalThis.GmailDateGroupsContextAvailable()) return;
      action();
    });
    return element;
  }

  function clear(container) {
    container.querySelectorAll('.gdg-reading-controls').forEach((element) => element.remove());
    container.querySelectorAll('[data-gdg-reading-line]').forEach((row) => {
      row.removeAttribute('data-gdg-reading-line');
      row.style.removeProperty('--gdg-reading-color');
    });
  }

  function clearRow(row) {
    const state = rowControls.get(row);
    if (state) state.controls.remove();
    rowControls.delete(row);
    row.removeAttribute('data-gdg-reading-line');
    row.style.removeProperty('--gdg-reading-color');
  }

  function render(container) {
    const scope = inboxScope();
    if (!ready || !scope || !settings.enabled) {
      clear(container);
      return;
    }
    const rows = Array.from(container.children).filter((row) => row.matches('tr.zA'));
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const upper = threadId(row);
      const lower = rows[i + 1] && threadId(rows[i + 1]);
      if (!upper || !lower || upper === lower || !row.firstElementChild) {
        clearRow(row);
        continue;
      }
      const existing = separators.find((item) => item.scope === scope && item.upper === upper && item.lower === lower);
      const state = rowControls.get(row);
      if (state && state.scope === scope && state.upper === upper && state.lower === lower &&
          state.existing === existing && state.settings === settings &&
          state.controls.parentElement === row.firstElementChild) continue;
      clearRow(row);
      const controls = document.createElement('div');
      controls.className = 'gdg-reading-controls';
      if (existing) {
        controls.classList.add('gdg-reading-existing');
        row.setAttribute('data-gdg-reading-line', '');
        row.style.setProperty('--gdg-reading-color', existing.color);
        const options = document.createElement('div');
        options.className = 'gdg-reading-options';
        options.hidden = true;
        const toggle = button('⋯', chrome.i18n.getMessage('readingOptions'), () => {
          options.hidden = !options.hidden;
          toggle.setAttribute('aria-expanded', String(!options.hidden));
        });
        toggle.setAttribute('aria-expanded', 'false');
        controls.append(toggle, options);
        const color = document.createElement('input');
        color.type = 'color';
        color.value = existing.color;
        const colorLabel = chrome.i18n.getMessage('readingCustomColor');
        color.setAttribute('aria-label', colorLabel);
        const colorWrapper = document.createElement('span');
        colorWrapper.className = 'gdg-reading-color-wrapper';
        colorWrapper.dataset.gdgTooltip = colorLabel;
        colorWrapper.append(color);
        ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((type) =>
          color.addEventListener(type, (event) => event.stopPropagation()));
        const swatches = [];
        function applyColor(value) {
          existing.color = value;
          color.value = value;
          row.style.setProperty('--gdg-reading-color', value);
          swatches.forEach(({ element, value: preset }) =>
            element.setAttribute('aria-pressed', String(preset === value)));
        }
        for (const [index, value] of settings.colors.entries()) {
          const label = `${chrome.i18n.getMessage('readingPresetColor')} ${index + 1}: ${value}`;
          const swatch = button('', label, () => {
            applyColor(value);
            save();
          });
          swatch.className = 'gdg-reading-swatch';
          swatch.style.backgroundColor = value;
          swatch.setAttribute('aria-pressed', String(value === existing.color.toLowerCase()));
          swatches.push({ element: swatch, value });
          options.append(swatch);
        }
        color.addEventListener('input', () => applyColor(color.value));
        color.addEventListener('change', save);
        options.append(colorWrapper, button('×', chrome.i18n.getMessage('readingDelete'), () => {
          separators = separators.filter((item) => item !== existing);
          save();
          redraw();
        }));
      } else {
        controls.classList.add('gdg-reading-add');
        controls.append(button('+', chrome.i18n.getMessage('readingAdd'), () => {
          if (!separators.some((item) => item.scope === scope && item.upper === upper && item.lower === lower)) {
            separators.push({ scope, upper, lower, color: settings.colors[0] });
            save();
            redraw();
          }
        }));
      }
      row.firstElementChild.append(controls);
      rowControls.set(row, { controls, scope, upper, lower, existing, settings });
    }
  }

  function redraw() {
    if (typeof globalThis.GmailDateGroupsRender === 'function') globalThis.GmailDateGroupsRender();
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.readingSettings) return;
    settingsRevision++;
    settings = readingSettings.normalize(changes.readingSettings.newValue);
    redraw();
  });
  chrome.storage.local.get(['readingSeparators', 'readingSettings']).then((data) => {
    if (Array.isArray(data.readingSeparators)) {
      separators = data.readingSeparators.filter((item) => item && typeof item.scope === 'string' &&
        typeof item.upper === 'string' && typeof item.lower === 'string' && /^#[0-9a-f]{6}$/i.test(item.color));
    }
    if (settingsRevision === 0) settings = readingSettings.normalize(data.readingSettings);
    ready = true;
    redraw();
  }).catch((error) => {
    if (globalThis.GmailDateGroupsContextAvailable()) console.warn('[Gmail Date Groups] Could not load reading separators', error);
  });
  window.addEventListener('hashchange', redraw);
  globalThis.GmailReadingSeparators = { render };
})();
