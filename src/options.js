(function () {
  'use strict';

  const appearance = globalThis.GmailDateAppearance;
  const form = document.getElementById('appearance-form');
  const preview = document.getElementById('preview');
  const status = document.getElementById('status');
  const inputs = Object.fromEntries(['background', 'textColor', 'fontFamily', 'fontWeight', 'fontSize', 'customFont']
    .map((key) => [key, document.getElementById(key)]));
  const message = (key) => chrome.i18n.getMessage(key);

  document.documentElement.lang = chrome.i18n.getUILanguage();
  document.title = message('optionsTitle');
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    element.textContent = message(element.dataset.i18n);
  });
  preview.textContent = `▾  ${message('today')}  ·  12`;

  function readForm() {
    return {
      background: inputs.background.value,
      textColor: inputs.textColor.value,
      fontFamily: inputs.fontFamily.value === 'other' ? inputs.customFont.value : inputs.fontFamily.value,
      fontWeight: inputs.fontWeight.checked ? 700 : appearance.defaults.fontWeight,
      fontSize: inputs.fontSize.value
    };
  }

  function setFontFamily(value) {
    const preset = Array.from(inputs.fontFamily.options).some((option) => option.value === value && value !== 'other');
    inputs.fontFamily.value = preset ? value : 'other';
    inputs.customFont.value = preset ? '' : value;
    updateFontVisibility();
  }

  function updateFontVisibility() {
    const custom = inputs.fontFamily.value === 'other';
    inputs.customFont.hidden = !custom;
    document.getElementById('customFontLabel').hidden = !custom;
    inputs.customFont.required = custom;
    if (!custom) inputs.customFont.setCustomValidity('');
  }

  function fillForm(value) {
    const settings = appearance.normalize(value);
    inputs.background.value = settings.background;
    inputs.textColor.value = settings.textColor;
    inputs.fontWeight.checked = settings.fontWeight === 700;
    inputs.fontSize.value = settings.fontSize;
    setFontFamily(settings.fontFamily);
    updatePreview();
  }

  function updatePreview() {
    updateFontVisibility();
    const values = readForm();
    const family = values.fontFamily.trim();
    const validFamily = family.length > 0 && !/[;{}\u0000-\u001f\u007f]/.test(family);
    inputs.customFont.setCustomValidity(inputs.fontFamily.value === 'other' && !validFamily ? message('fontFamilyInvalid') : '');
    appearance.apply(preview, values);
  }

  form.addEventListener('input', () => {
    status.textContent = '';
    updatePreview();
  });
  document.querySelectorAll('[data-reset]').forEach((button) => {
    const key = button.dataset.reset;
    const label = button.closest('.field').querySelector('label');
    button.setAttribute('aria-label', `${message('resetOption')}: ${label.textContent.trim()}`);
    button.addEventListener('click', () => {
      if (key === 'fontFamily') setFontFamily(appearance.defaults.fontFamily);
      else if (key === 'fontWeight') inputs.fontWeight.checked = false;
      else inputs[key].value = appearance.defaults[key];
      status.textContent = '';
      updatePreview();
    });
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    try {
      await chrome.storage.local.set({ appearance: appearance.normalize(readForm()) });
      status.textContent = message('savedMessage');
    } catch (error) {
      console.warn('[Gmail Date Groups] Could not save appearance', error);
      status.textContent = message('saveError');
    }
  });
  document.getElementById('reset').addEventListener('click', async () => {
    try {
      await chrome.storage.local.set({ appearance: { ...appearance.defaults } });
      fillForm(appearance.defaults);
      status.textContent = message('resetMessage');
    } catch (error) {
      console.warn('[Gmail Date Groups] Could not reset appearance', error);
      status.textContent = message('saveError');
    }
  });

  // Avoid overwriting edits with a late storage response.
  for (const input of Object.values(inputs)) input.disabled = true;
  form.querySelectorAll('button').forEach((button) => { button.disabled = true; });
  chrome.storage.local.get('appearance').then((data) => {
    fillForm(data.appearance);
  }).catch((error) => {
    console.warn('[Gmail Date Groups] Could not load appearance', error);
    fillForm(appearance.defaults);
    status.textContent = message('loadError');
  }).finally(() => {
    for (const input of Object.values(inputs)) input.disabled = false;
    form.querySelectorAll('button').forEach((button) => { button.disabled = false; });
  });

  const reading = globalThis.GmailReadingSettings;
  const readingForm = document.getElementById('reading-form');
  const readingStatus = document.getElementById('reading-status');
  const enabled = document.getElementById('reading-enabled');
  const colorInputs = reading.defaults.colors.map((defaultColor, index) => {
    const field = document.createElement('div');
    field.className = 'field';
    const label = document.createElement('label');
    const name = `${message('readingPresetColor')} ${index + 1}`;
    label.textContent = name;
    const input = document.createElement('input');
    input.type = 'color';
    input.id = `reading-color-${index}`;
    label.htmlFor = input.id;
    const control = document.createElement('div');
    control.className = 'control';
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.dataset.readingReset = String(index);
    reset.textContent = message('resetOption');
    reset.setAttribute('aria-label', `${message('resetOption')}: ${name}`);
    reset.addEventListener('click', () => {
      input.value = defaultColor;
      readingStatus.textContent = '';
    });
    control.append(input, reset);
    field.append(label, control);
    document.getElementById('reading-colors').append(field);
    return input;
  });
  const enabledReset = readingForm.querySelector('[data-reading-reset="enabled"]');
  function updateReadingAvailability() {
    document.getElementById('reading-colors').querySelectorAll('input, button').forEach((element) => {
      element.disabled = !enabled.checked;
    });
  }
  enabledReset.setAttribute('aria-label', `${message('resetOption')}: ${message('readingEnabled')}`);
  enabledReset.addEventListener('click', () => {
    enabled.checked = reading.defaults.enabled;
    updateReadingAvailability();
    readingStatus.textContent = '';
  });
  function fillReading(value) {
    const settings = reading.normalize(value);
    enabled.checked = settings.enabled;
    colorInputs.forEach((input, index) => { input.value = settings.colors[index]; });
    updateReadingAvailability();
  }
  function readReading() {
    return reading.normalize({ enabled: enabled.checked, colors: colorInputs.map((input) => input.value) });
  }
  readingForm.addEventListener('input', () => { readingStatus.textContent = ''; });
  enabled.addEventListener('change', updateReadingAvailability);
  readingForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      await chrome.storage.local.set({ readingSettings: readReading() });
      readingStatus.textContent = message('savedMessage');
    } catch (error) {
      console.warn('[Gmail Date Groups] Could not save reading settings', error);
      readingStatus.textContent = message('saveError');
    }
  });
  document.getElementById('reading-reset-all').addEventListener('click', async () => {
    try {
      await chrome.storage.local.set({ readingSettings: reading.normalize() });
      fillReading();
      readingStatus.textContent = message('resetMessage');
    } catch (error) {
      console.warn('[Gmail Date Groups] Could not reset reading settings', error);
      readingStatus.textContent = message('saveError');
    }
  });
  readingForm.querySelectorAll('input, button').forEach((element) => { element.disabled = true; });
  chrome.storage.local.get('readingSettings').then((data) => {
    fillReading(data.readingSettings);
  }).catch((error) => {
    console.warn('[Gmail Date Groups] Could not load reading settings', error);
    fillReading();
    readingStatus.textContent = message('loadError');
  }).finally(() => {
    readingForm.querySelectorAll('input, button').forEach((element) => { element.disabled = false; });
    updateReadingAvailability();
  });
})();
