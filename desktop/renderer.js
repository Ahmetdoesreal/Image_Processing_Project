const byId = (id) => document.getElementById(id);
const open = byId('open');
const analyze = byId('analyze');
const save = byId('save');
const qualityInputs = [byId('quality-a'), byId('quality-b')];
const status = byId('status');
const filename = byId('filename');
const gallery = byId('gallery');
const viewport = byId('viewport');
const resetView = byId('reset-view');
const panHint = byId('pan-hint');
const overlay = byId('overlay');
const opacity = byId('opacity');
const opacityNumber = byId('opacity-number');
const zoom = byId('zoom');
const elaRange = byId('ela-range');
const formatNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

let selectedName;
let selectedExample;
let activeWorkspace = 'review';
let analysisPending = false;
let hasSampleOriginal = false;
let lastResult;
let panX = 0;
let panY = 0;
let drag;
let zoomPercent = 100;

const zoomScale = () => zoomPercent / 100;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function commitOnEnter(input, commit) {
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    commit();
  });
}

// The range holds the applied value while the number field is being edited.
function linkRangeAndNumber(range, number, update) {
  function select(value) {
    range.value = value;
    number.value = range.value;
    update();
  }

  function commit() {
    const typed = number.valueAsNumber;
    select(Number.isFinite(typed) ? Math.round(typed) : range.value);
  }

  range.addEventListener('input', () => select(range.value));
  number.addEventListener('input', () => {
    if (Number.isFinite(number.valueAsNumber) && number.validity.valid) {
      range.value = number.value;
      update();
    }
  });
  number.addEventListener('blur', commit);
  commitOnEnter(number, commit);
  return select;
}

function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle('error', isError);
  if (isError) status.closest('.inspection-top').hidden = false;
}

function syncView() {
  const scale = zoomScale();
  // Keep the pan within the extra image area created by zooming in.
  const limit = (scale - 1) / 2;
  panX = clamp(panX, -limit, limit);
  panY = clamp(panY, -limit, limit);
  const hasImage = Boolean(gallery.querySelector('.source'));
  const zoomed = hasImage && scale > 1;
  gallery.toggleAttribute('data-zoomed', zoomed);
  const inspectingPixels = viewport.hasAttribute('data-inspect-pixels');
  panHint.hidden = !zoomed && !inspectingPixels;
  panHint.textContent = inspectingPixels
    ? 'Focus the image and use arrow keys to move one pixel. Hold Shift to move ten.'
    : 'Focus the image and use arrow keys to move all views together. You can also drag a view.';
  viewport.tabIndex = hasImage ? 0 : -1;
  resetView.disabled = !zoomed;
  zoom.disabled = !hasImage;
  const hasLayer = Boolean(gallery.querySelector('.heatmap:not([hidden]), .studio-markers'));
  overlay.disabled = !hasLayer;
  opacity.disabled = !hasLayer || !overlay.checked;
  opacityNumber.disabled = opacity.disabled;
  const showOverlay = activeWorkspace !== 'review' && overlay.checked;
  const layerOpacity = showOverlay ? opacity.value / 100 : 1;
  gallery.style.setProperty('--opacity', layerOpacity);
  gallery.style.setProperty('--marker-opacity', showOverlay ? layerOpacity : null);
  gallery.style.setProperty('--zoom', scale);
  gallery.style.setProperty('--pan-x', `${panX * 100}%`);
  gallery.style.setProperty('--pan-y', `${panY * 100}%`);
}

function keepPointVisible(x, y) {
  const scale = zoomScale();
  // Convert a point in the original image to its position inside the zoomed panel.
  const panelX = 0.5 + (x - 0.5) * scale + panX;
  const panelY = 0.5 + (y - 0.5) * scale + panY;
  panX += clamp(panelX, 0.05, 0.95) - panelX;
  panY += clamp(panelY, 0.05, 0.95) - panelY;
  syncView();
}

function resetPosition() {
  zoomPercent = 100;
  zoom.value = '100';
  panX = 0;
  panY = 0;
  syncView();
}

function zoomToRegion([x, y, width, height]) {
  // Leave room around the marked area so nearby changes stay visible.
  zoomPercent = clamp(Math.round(48 / Math.max(width, height)), Number(zoom.min), Number(zoom.max));
  zoom.value = zoomPercent;
  panX = (0.5 - x - width / 2) * zoomScale();
  panY = (0.5 - y - height / 2) * zoomScale();
  syncView();
  viewport.focus();
}

function setBusy(busy) {
  for (const control of [open, sample, analyze, byId('start-open'), byId('start-sample'),
    byId('practice-review'), ...qualityInputs]) {
    control.disabled = busy;
  }
  save.disabled = busy || !lastResult;
}

function errorText(error) {
  return error.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
}

function resultSummary(result) {
  const conversion = result.format === 'JPEG' ? '' : ' · Differences after conversion to JPEG';
  const notes = (result.decodeNotes || []).map((note) => ` · ${note}`).join('');
  return `${result.format} · ${result.width} × ${result.height} pixels${notes}${conversion}`;
}

function panel(title, original, result) {
  const figure = byId('panel').content.firstElementChild.cloneNode(true);
  figure.querySelector('figcaption').textContent = title;
  const source = figure.querySelector('.source');
  source.src = original;
  source.alt = 'Input image';
  if (result) {
    source.alt = '';
    const heatmap = figure.querySelector('.heatmap');
    heatmap.src = result.heatmap;
    heatmap.alt = title;
    heatmap.hidden = false;
    figure.querySelector('.metrics').textContent = result.caption ?? resultMetrics(result);
  }
  return figure;
}

async function run(selectImage) {
  if (analyze.disabled) return;
  const invalidQualities = qualityInputs.filter((input) => !input.validity.valid);
  if (!selectImage && invalidQualities.length) {
    showStatus('Enter JPEG qualities between 1 and 100.', true);
    return;
  }
  setBusy(true);
  try {
    if (selectImage) {
      const selection = await selectImage();
      if (!selection) return;
      selectedName = selection.name;
      selectedExample = selection.example;
      elaRange.value = '20';
      const exampleQuality = ['ela-a', 'ela-b'].indexOf(selectedExample?.tool);
      if (selectedExample?.sourceBox) qualityInputs[0].value = qualityInputs[0].defaultValue;
      else if (exampleQuality !== -1) qualityInputs[exampleQuality].value = qualityInputs[exampleQuality].defaultValue;
      hasSampleOriginal = selection.hasReference;
      filename.textContent = selectedName;
      inspectionFinding = undefined;
      for (const input of invalidQualities) input.value = input.defaultValue;
      resetPosition();
    }
    if (!selectedName) {
      showStatus('Open a file or choose a sample first.');
      return;
    }

    const qualities = qualityInputs.map((input) => input.valueAsNumber);
    analysisPending = true;
    lastResult = undefined;
    gallery.replaceChildren();
    clearFindings();
    if (selectImage && selectedExample && activeWorkspace !== 'review') showWorkspace('review', isPracticeActive());
    else renderWorkspace();
    showStatus('Checking image details and file notes…');
    const result = await window.imageSpatter.analyze(qualities);
    analysisPending = false;
    lastResult = result;
    renderWorkspace();
    showStatus(resultSummary(result));
  } catch (error) {
    analysisPending = false;
    lastResult = undefined;
    gallery.replaceChildren();
    clearFindings();
    renderWorkspace();
    showStatus(errorText(error), true);
  } finally {
    setBusy(false);
  }
}

save.addEventListener('click', async () => {
  if (save.disabled || !lastResult) return;
  setBusy(true);
  try {
    const bytes = await comparisonPng(lastResult, overlay.checked ? opacity.valueAsNumber / 100 : 1,
                                      Number(elaRange.value));
    const savedName = await window.imageSpatter.saveComparison(bytes);
    if (savedName) showStatus(`${resultSummary(lastResult)} · Saved ${savedName}`);
  } catch (error) {
    showStatus(errorText(error), true);
  } finally {
    setBusy(false);
  }
});

gallery.addEventListener('pointerdown', (event) => {
  const picture = event.target.closest('.picture');
  if (!picture || zoomScale() <= 1 || drag || event.button !== 0 || !event.isPrimary) return;
  event.preventDefault();
  viewport.focus({ preventScroll: true });
  const { width, height } = picture.getBoundingClientRect();
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width, height };
  gallery.setPointerCapture(event.pointerId);
  gallery.setAttribute('data-panning', '');
});

gallery.addEventListener('pointermove', (event) => {
  if (drag?.id !== event.pointerId) return;
  // Store movement as a fraction of panel size so differently sized panels stay aligned.
  panX += (event.clientX - drag.x) / drag.width;
  panY += (event.clientY - drag.y) / drag.height;
  drag.x = event.clientX;
  drag.y = event.clientY;
  syncView();
});

gallery.addEventListener('lostpointercapture', (event) => {
  if (drag?.id !== event.pointerId) return;
  drag = undefined;
  gallery.removeAttribute('data-panning');
});

const arrowDirections = new Map([
  ['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]],
  ['ArrowUp', [0, -1]], ['ArrowDown', [0, 1]],
]);
viewport.addEventListener('keydown', (event) => {
  const direction = arrowDirections.get(event.key);
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (!direction || viewport.tabIndex < 0 || zoomScale() <= 1 || viewport.hasAttribute('data-inspect-pixels')) return;
  event.preventDefault();
  panX -= direction[0] * 0.07;
  panY -= direction[1] * 0.07;
  syncView();
});
resetView.addEventListener('click', resetPosition);

open.addEventListener('click', () => openImage());

function openImage() {
  return run(async () => {
    const selection = await window.imageSpatter.open();
    if (selection) {
      setSelectedSample('');
      if (isPracticeActive()) showWorkspace('review');
    }
    return selection;
  });
}

byId('controls').addEventListener('submit', (event) => {
  event.preventDefault();
  run();
});
function commitZoom() {
  if (Number.isFinite(zoom.valueAsNumber)) {
    zoomPercent = clamp(Math.round(zoom.valueAsNumber), Number(zoom.min), Number(zoom.max));
  }
  zoom.value = zoomPercent;
  syncView();
}

overlay.addEventListener('input', syncView);
elaRange.addEventListener('change', () => renderWorkspace());
linkRangeAndNumber(opacity, opacityNumber, syncView);
zoom.addEventListener('input', () => {
  if (!Number.isFinite(zoom.valueAsNumber) || !zoom.validity.valid) return;
  zoomPercent = zoom.valueAsNumber;
  syncView();
});
zoom.addEventListener('blur', commitZoom);
commitOnEnter(zoom, commitZoom);
syncView();
