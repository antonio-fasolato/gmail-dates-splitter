(function () {
  'use strict';

  const { parseGmailDate, bounds, groupFor } = globalThis.GmailDateGroups;
  const keys = ['today', 'yesterday', 'week', 'month', 'older'];
  const labels = Object.fromEntries(keys.map((key) => [key, chrome.i18n.getMessage(key)]));
  let headerHeight = 32;
  const headerGap = 4;
  const first = 'data-gdg-first';
  const stub = 'data-gdg-stub';
  const hidden = 'data-gdg-hidden';
  const hot = 'data-gdg-hot';
  const group = 'data-gdg-group';
  const label = 'data-gdg-label';
  const selector = `tr.zA[${first}], tr.zA[${stub}]`;
  const observeOptions = { childList: true, subtree: true, attributes: true, attributeFilter: ['title'] };
  let collapsed = new Set();
  let observer;
  let timer;
  let lastPad;

  function setAttr(element, name, value) {
    if (value == null || value === false) {
      if (element.hasAttribute(name)) element.removeAttribute(name);
    } else {
      const text = value === true ? '1' : String(value);
      if (element.getAttribute(name) !== text) element.setAttribute(name, text);
    }
  }

  function rowDate(row, now) {
    const language = document.documentElement.lang || navigator.language;
    const span = row.querySelector('td.xW span[title], td.xY span[title]');
    let date = span && parseGmailDate(span.getAttribute('title'), now, language);
    if (!date) {
      const cell = row.querySelector('td.xW') || row.querySelector('td.xY');
      if (cell) date = parseGmailDate(cell.textContent, now, language);
    }
    return date;
  }

  function processRows(container, now, boundaries) {
    const rows = Array.from(container.children).filter((row) => row.matches('tr.zA'));
    let previous = null;
    const groups = rows.map((row) => {
      previous = groupFor(rowDate(row, now), boundaries) || previous || 'today';
      return previous;
    });
    for (let i = 0; i < rows.length;) {
      const id = groups[i];
      let end = i + 1;
      while (end < rows.length && groups[end] === id) end++;
      for (let k = i; k < end; k++) {
        const isFirst = k === i;
        const isCollapsed = collapsed.has(id);
        setAttr(rows[k], first, isFirst && !isCollapsed);
        setAttr(rows[k], stub, isFirst && isCollapsed);
        setAttr(rows[k], hidden, !isFirst && isCollapsed);
        setAttr(rows[k], group, isFirst ? id : null);
        if (!isFirst) setAttr(rows[k], hot, null);
        setAttr(rows[k], label, isFirst ? `${labels[id]}  ·  ${end - i}` : null);
      }
      i = end;
    }
  }

  function calibrate() {
    const row = Array.from(document.querySelectorAll(`tr.zA[${first}]`))
      .find((item) => item.getBoundingClientRect().height > 0);
    const cell = row && row.firstElementChild;
    if (!cell) return;
    const gap = cell.getBoundingClientRect().top + parseFloat(getComputedStyle(cell).borderTopWidth || 0) -
      row.getBoundingClientRect().top;
    const pad = Math.max(0, Math.round(headerHeight - gap)) + headerGap;
    if (pad !== lastPad) {
      lastPad = pad;
      document.documentElement.style.setProperty('--gdg-pad', `${pad}px`);
    }
  }

  function render() {
    if (observer) observer.disconnect();
    try {
      const now = new Date();
      const containers = new Set();
      document.querySelectorAll('tr.zA').forEach((row) => {
        if (row.parentElement) containers.add(row.parentElement);
      });
      containers.forEach((container) => processRows(container, now, bounds(now)));
      calibrate();
    } catch (error) {
      console.warn('[Gmail Date Groups]', error);
    } finally {
      if (observer && document.body) observer.observe(document.body, observeOptions);
    }
  }

  function bandRowAt(event) {
    const target = event.target;
    if (!target || target.nodeType !== 1) return null;
    const row = target.closest(selector);
    if (!row) return null;
    const rect = row.getBoundingClientRect();
    return event.clientY >= rect.top && event.clientY < rect.top + headerHeight ? row : null;
  }

  function touchesList(mutation) {
    const target = mutation.target;
    if (target.nodeType === 1 && (target.matches('table, tbody, tr.zA') || target.closest('tr.zA'))) return true;
    return Array.from(mutation.addedNodes).some((node) =>
      node.nodeType === 1 && (node.matches('tr.zA, tbody, table') || node.querySelector('tr.zA')));
  }

  function start() {
    observer = new MutationObserver((mutations) => {
      clearTimeout(timer);
      if (mutations.some(touchesList)) render();
      else timer = setTimeout(render, 150);
    });
    const block = (event) => {
      if (!bandRowAt(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick', 'contextmenu'].forEach((type) =>
      window.addEventListener(type, block, true));
    window.addEventListener('click', (event) => {
      const row = bandRowAt(event);
      if (!row) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const id = row.getAttribute(group);
      if (!keys.includes(id)) return;
      if (collapsed.has(id)) collapsed.delete(id);
      else collapsed.add(id);
      chrome.storage.local.set({ collapsed: [...collapsed] }).catch((error) =>
        console.warn('[Gmail Date Groups] Could not save collapsed groups', error));
      render();
    }, true);
    let hotRow = null;
    window.addEventListener('mousemove', (event) => {
      const row = bandRowAt(event);
      if (row === hotRow) return;
      if (hotRow) hotRow.removeAttribute(hot);
      hotRow = row;
      if (row) row.setAttribute(hot, '1');
    }, { capture: true, passive: true });
    render();
    setInterval(render, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  }

  function applyAppearance(value) {
    headerHeight = globalThis.GmailDateAppearance.apply(document.documentElement, value);
    lastPad = null;
    if (observer) render();
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.appearance) applyAppearance(changes.appearance.newValue);
  });
  chrome.storage.local.get(['collapsed', 'appearance']).then((data) => {
    if (Array.isArray(data.collapsed)) collapsed = new Set(data.collapsed.filter((id) => keys.includes(id)));
    applyAppearance(data.appearance);
  }).catch((error) => {
    console.warn('[Gmail Date Groups] Could not load collapsed groups', error);
  }).finally(start);
})();
