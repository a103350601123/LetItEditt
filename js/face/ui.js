/* Shared UI helpers for the Face & Portrait tools. */

export function qs(selector, root) {
  return (root || document).querySelector(selector);
}

export function qsa(selector, root) {
  return Array.from((root || document).querySelectorAll(selector));
}

export function setStatus(element, message, tone) {
  if (!element) return;
  if (!message) {
    element.hidden = true;
    element.textContent = '';
    return;
  }
  element.hidden = false;
  element.dataset.tone = tone || 'info';
  element.textContent = message;
}

export function initUpload(options) {
  const { zone, input, browse, onFile, onError } = options;
  if (!zone || !input) return;

  const pick = () => input.click();
  zone.addEventListener('click', (event) => {
    if (event.target.closest('button, a, input')) return;
    pick();
  });
  if (browse) browse.addEventListener('click', (event) => {
    event.preventDefault();
    pick();
  });

  ['dragenter', 'dragover'].forEach((name) => {
    zone.addEventListener(name, (event) => {
      event.preventDefault();
      zone.classList.add('is-dragging');
    });
  });
  ['dragleave', 'dragend'].forEach((name) => {
    zone.addEventListener(name, () => zone.classList.remove('is-dragging'));
  });
  zone.addEventListener('drop', (event) => {
    event.preventDefault();
    zone.classList.remove('is-dragging');
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) accept(file);
  });

  input.addEventListener('change', () => {
    const file = input.files && input.files[0];
    if (file) accept(file);
    input.value = '';
  });

  document.addEventListener('paste', (event) => {
    if (!event.clipboardData) return;
    const item = Array.from(event.clipboardData.items || []).find((entry) => /^image\//.test(entry.type));
    if (!item) return;
    const file = item.getAsFile();
    if (file) accept(file);
  });

  function accept(file) {
    if (!/^image\//.test(file.type || '')) {
      if (onError) onError('That file is not an image. Use JPG, PNG or WebP.');
      return;
    }
    if (onFile) onFile(file);
  }
}

export function bindRange(input, output, formatter) {
  if (!input) return () => 0;
  const update = () => {
    const value = Number(input.value);
    if (output) output.textContent = formatter ? formatter(value) : String(value);
    return value;
  };
  input.addEventListener('input', update);
  update();
  return () => Number(input.value);
}

export function initSegmented(container, onChange) {
  if (!container) return () => '';
  const buttons = qsa('button', container);
  const active = buttons.find((button) => button.getAttribute('aria-pressed') === 'true') || buttons[0];
  let value = active ? active.dataset.value : '';
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
      value = button.dataset.value;
      if (onChange) onChange(value);
    });
  });
  return () => value;
}

export function setBusy(button, busy, busyText) {
  if (!button) return;
  if (busy) {
    if (!button.dataset.idleText) button.dataset.idleText = button.textContent;
    button.disabled = true;
    button.classList.add('is-busy');
    if (busyText) button.textContent = busyText;
  } else {
    button.disabled = false;
    button.classList.remove('is-busy');
    if (button.dataset.idleText) button.textContent = button.dataset.idleText;
  }
}

export function setHidden(element, hidden) {
  if (element) element.hidden = Boolean(hidden);
}

export function debounce(fn, delay) {
  let timer = 0;
  return function debounced() {
    const args = arguments;
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(null, args), delay);
  };
}

export function showError(element, error) {
  const message = error && error.message ? error.message : String(error || 'Something went wrong.');
  setStatus(element, message, 'error');
}

export function announce(element, message) {
  if (!element) return;
  element.textContent = '';
  requestAnimationFrame(() => {
    element.textContent = message;
  });
}

export function bytesLabel(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}
