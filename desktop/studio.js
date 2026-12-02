const studioTool = byId('studio-tool');
const studioLayout = byId('studio-layout');
const studioStatus = byId('studio-status');
const studioRetry = byId('studio-retry');
const blackPoint = byId('level-black');
const whitePoint = byId('level-white');
const blackPointNumber = byId('level-black-number');
const whitePointNumber = byId('level-white-number');
const pcaAxis = byId('pca-axis');
const histogramChannel = byId('histogram-channel');
const histogramBin = byId('histogram-bin');
const histogramPlot = byId('histogram-plot');
const pixelReadout = byId('pixel-readout');
const pixelLoupe = byId('pixel-loupe');

const studioTools = new Map([
  ['ela-a', [
    'ELA · JPEG A',
    'Save a test copy as JPEG and compare it with the input. A brighter spot changed more during this save. Sharp edges often glow.',
    'Compare the bright square near the top right of Controlled edit with the patch in the input. Mean is the average change. A P95 of 4 means 95% of pixels changed by 4 levels or less.',
  ]],
  ['ela-b', [
    'ELA · JPEG B',
    'Repeat the JPEG test with a second save setting. A bright patch that shows up in both tests gives you a place to look more closely.',
    'Try 80 for JPEG A and 95 for JPEG B. If only an object’s outline lights up, that can be the effect of an ordinary sharp edge.',
  ]],
  ['noise', [
    'Noise analysis',
    'This map compares the picture with a smoothed copy to bring out tiny details. Smooth areas tend to look dark. Grain, fabric, and hard edges tend to look bright.',
    'Compare two areas of plain wall or sky. If one small patch has more speckles than the surface around it, look at that patch in the input.',
  ]],
  ['features', [
    'Copy-move · Features',
    'Look for the same small details in two places, like matching corners or marks. Boxes with the same number show a possible pair.',
    'Compare boxes 1A and 1B. The badge in Controlled edit has the same design in both places. Two identical windows can also match.',
  ]],
  ['blocks', [
    'Copy-move · Blocks',
    'Look for groups of small squares that appear again in another part of the picture. This works best on a patch moved straight across.',
    'Compare both boxes. If this test misses a badge that was turned or resized, try Copy-move · Features.',
  ]],
  ['reference', [
    'Compare with earlier copy',
    'Compare each pixel with a version you trust. Brighter spots in the map show bigger color changes between the two files.',
    'For a bundled sample, select Use sample original. A routine JPEG save can change small values all over the photo. Check large, localized changes first.',
  ]],
  ['levels', [
    'Level sweep',
    'Stretch part of the color range so small differences are easier to see. Values at or below the black point go black. Values at or above the white point go white.',
    'Type 40 for Black point and 140 for White point to bring out differences in darker areas. The picture file stays the same.',
  ]],
  ['gradient', [
    'Luminance gradient',
    'Find places where the picture changes quickly from dark to light. Hard edges appear bright. Smooth stretches appear dark.',
    'Follow a bright line around an object. A line that stops or changes suddenly is worth comparing with the input. Shadows also make bright lines.',
  ]],
  ['pca', [
    'Color components (PCA)',
    'Make three black-and-white views by mixing red, green, and blue in different amounts. The first view shows the biggest differences.',
    'Try views 2 and 3 if two areas look alike in the photo. A seam can appear if their colors were mixed differently.',
  ]],
  ['metadata', [
    'Metadata',
    'Read notes saved inside the file, such as the camera model or the program that wrote it.',
    'If Software says Photoshop, that is the program named in the file. A regular export can leave that note. Use Show raw metadata for the stored tags and values.',
  ]],
  ['histogram', [
    'Histogram',
    'Count pixels at each brightness or color level. Low values go on the left. High values go on the right.',
    'Choose Brightness and try level 128. If the readout says 2% of image, 2 out of every 100 pixels have that exact brightness.',
  ]],
  ['contrast', [
    'Contrast magnifier',
    'Look at the same small area twice. The second view makes nearby light and dark details easier to tell apart.',
    'Point at the edge of an object or focus the picture and move with the arrow keys. Look for a thin line or sudden change in texture.',
  ]],
  ['pixels', [
    'Magnifier and pixel inspector',
    'Look at one tiny square in the image and the squares around it. RGB gives its red, green, and blue levels from 0 to 255.',
    'Move across a suspected seam to see how quickly the numbers change. For example, RGB 255, 0, 0 is pure red. Large images show values from a resized preview.',
  ]],
  ['jpeg', [
    'JPEG settings',
    'See how the file was packed to take up less space. JPEG can store less color detail and round off small changes in the picture.',
    'A 4:2:0 setting means color detail was stored at lower resolution. Two versions of one photo can have different settings after a regular save.',
  ]],
  ['tone', [
    'Tone and shadows',
    'Gamma below 1 lifts shadows. Equalize histogram spreads out the brightness values so low-contrast details are easier to see.',
    'Try gamma 0.65 on a dark area, then try 1 to return to the original brightness. Choose a method and press Apply.',
  ]],
  ['mask', [
    'Brightness mask',
    'Paint selected pixels white. Otsu chooses one cutoff from the brightness histogram. Local mean compares each pixel with its neighbors.',
    'Try Local mean on an unevenly lit surface. Invert swaps white and black. Close tiny gaps joins nearby white areas. Press Apply after changing settings.',
  ]],
  ['spectrum', [
    'Fourier spectrum',
    'See which patterns repeat across the preview. Speckles close to the center represent slow changes, while those farther away show faster repetition.',
    'Look for matching bright spots on opposite sides of the center. Repeating fabric, scan lines, and regular textures can all leave these spots.',
  ]],
]);

const courseGroup = document.createElement('optgroup');
courseGroup.label = 'Course tools';
studioTool.append(courseGroup);
for (const [key, [title]] of studioTools) {
  const option = new Option(title, key);
  if (courseTools.has(key)) courseGroup.append(option);
  else studioTool.insertBefore(option, courseGroup);
}

let studioImage;
let studioData;
let studioRequest;
let studioError;
let previewPixels;
let pixelPosition;
let referenceResult;
let referenceRequest;
let referenceError;
let showingEarlier = false;
let contrastImage;
let contrastRequest;
let contrastError;
const previewCanvas = document.createElement('canvas');
const displayCanvas = document.createElement('canvas');

function setStudioImage(result) {
  if (studioImage === result) return;
  studioImage = result;
  courseResults.clear();
  studioData = undefined;
  studioRequest = undefined;
  studioError = undefined;
  previewPixels = undefined;
  pixelPosition = undefined;
  referenceResult = undefined;
  referenceRequest = undefined;
  referenceError = undefined;
  showingEarlier = false;
  contrastImage = undefined;
  contrastRequest = undefined;
  contrastError = undefined;
}

async function loadStudio() {
  if (!studioImage || studioData || studioRequest || studioError) return;
  const image = studioImage;
  studioRequest = window.imageSpatter.studio();
  try {
    const data = await studioRequest;
    // The user may have opened a new image while Python was working.
    if (studioImage === image) studioData = data;
  } catch (error) {
    if (studioImage === image) studioError = errorText(error);
  } finally {
    if (studioImage === image) {
      studioRequest = undefined;
      if (activeWorkspace === 'studio') renderWorkspace();
    }
  }
}

async function loadContrast() {
  if (contrastImage || contrastRequest || contrastError) return;
  const request = window.imageSpatter.contrast().then(decodePreview);
  contrastRequest = request;
  try {
    const image = await request;
    if (contrastRequest === request) contrastImage = image;
  } catch (error) {
    if (contrastRequest === request) contrastError = errorText(error);
  } finally {
    if (contrastRequest === request) {
      contrastRequest = undefined;
      if (activeWorkspace === 'studio' && studioTool.value === 'contrast') renderWorkspace();
    }
  }
}

function drawContrastCloseups(x, y) {
  if (!contrastImage) return;
  const { width, height } = previewPixels;
  const side = Math.min(width, height, clamp(Math.round(Math.min(width, height) * 0.2), 80, 180));
  const left = clamp(x - Math.floor(side / 2), 0, width - side);
  const top = clamp(y - Math.floor(side / 2), 0, height - side);
  const views = [['contrast-normal', previewCanvas], ['contrast-enhanced', contrastImage]];
  for (const [id, image] of views) {
    const canvas = byId(id);
    canvas.getContext('2d').drawImage(image, left, top, side, side, 0, 0, canvas.width, canvas.height);
  }
}

function referenceSwapActive() {
  return activeWorkspace === 'studio' && studioTool.value === 'reference'
    && Boolean(referenceResult) && byId('reference-view').value === 'swap';
}

function flipReference() {
  if (!referenceSwapActive()) return;
  showingEarlier = !showingEarlier;
  renderWorkspace();
}

async function chooseReference(useSampleOriginal) {
  if (!lastResult || referenceRequest) return;
  const request = { promise: window.imageSpatter.reference(useSampleOriginal), useSampleOriginal };
  referenceRequest = request;
  referenceError = undefined;
  renderReferenceControls();
  try {
    const result = await request.promise;
    if (referenceRequest === request && result) {
      referenceResult = result;
      showingEarlier = false;
    }
  } catch (error) {
    if (referenceRequest === request) {
      referenceResult = undefined;
      referenceError = errorText(error);
    }
  } finally {
    if (referenceRequest === request) {
      referenceRequest = undefined;
      renderWorkspace();
    }
  }
}

function renderReferenceControls() {
  const message = byId('reference-status');
  byId('reference-sample').hidden = !hasSampleOriginal;
  const sameSpot = referenceSwapActive();
  byId('reference-view-label').hidden = !referenceResult;
  byId('reference-marks-label').hidden = sameSpot || !referenceResult?.regions.length;
  byId('reference-flip').hidden = !sameSpot;
  byId('reference-swap-hint').hidden = !sameSpot;
  byId('reference-flip').textContent = showingEarlier ? 'Show edited copy' : 'Show earlier copy';
  for (const id of ['reference-open', 'reference-sample']) {
    byId(id).setAttribute('aria-disabled', String(Boolean(referenceRequest)));
  }
  if (referenceRequest) {
    message.textContent = referenceRequest.useSampleOriginal
      ? 'Comparing with the sample original…'
      : 'Choose a file in the picker. The comparison will start after it opens.';
  } else if (referenceError) {
    message.textContent = referenceError;
  } else if (referenceResult) {
    const { name, totalPixels, changedPixels, largerChangePixels, largerChangeLevel } = referenceResult;
    function changeCount(count) {
      const percent = 100 * count / totalPixels;
      const share = percent > 0 && percent < 0.01 ? 'less than 0.01' : formatNumber.format(percent);
      return `${formatNumber.format(count)} pixels (${share}%)`;
    }
    message.textContent = `${name} · ${changeCount(changedPixels)} changed at all, including small differences. ${changeCount(largerChangePixels)} changed by at least ${largerChangeLevel} color levels.`;
  } else {
    message.textContent = '';
  }
}

function makePreviewPixels(result) {
  if (previewPixels || !['levels', 'pixels', 'contrast'].includes(studioTool.value)) return;
  const image = gallery.querySelector('.source');
  const read = () => {
    if (lastResult !== result || previewPixels) return;
    previewCanvas.width = image.naturalWidth;
    previewCanvas.height = image.naturalHeight;
    const context = previewCanvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    previewPixels = context.getImageData(0, 0, previewCanvas.width, previewCanvas.height);
    refreshLevels();
    if (viewport.hasAttribute('data-inspect-pixels')) refreshPixelInspector();
  };
  if (image.complete && image.naturalWidth) read();
  else image.addEventListener('load', read, { once: true });
}

function refreshLevels() {
  const target = gallery.querySelector('[data-tool="levels"] .heatmap');
  if (!target || !previewPixels) return;
  const low = blackPoint.valueAsNumber;
  const high = whitePoint.valueAsNumber;
  displayCanvas.width = previewPixels.width;
  displayCanvas.height = previewPixels.height;
  const ctx = displayCanvas.getContext('2d');
  const adjusted = ctx.createImageData(previewPixels.width, previewPixels.height);
  const values = previewPixels.data;
  const range = high - low;
  // Canvas stores each pixel as red, green, blue and alpha. It clips values to 0–255.
  for (let i = 0; i < values.length; i += 4) {
    adjusted.data[i] = (values[i] - low) * 255 / range;
    adjusted.data[i + 1] = (values[i + 1] - low) * 255 / range;
    adjusted.data[i + 2] = (values[i + 2] - low) * 255 / range;
    adjusted.data[i + 3] = 255;
  }
  ctx.putImageData(adjusted, 0, 0);
  target.src = displayCanvas.toDataURL();
}

function plotHistogram() {
  if (!studioData) return;
  const channel = histogramChannel.value;
  const counts = studioData.histograms[channel];
  const selected = histogramBin.valueAsNumber;
  const colors = { Red: '#ffa497', Green: '#88d5a8', Blue: '#95bcff', Brightness: '#bfcad9' };
  const ctx = histogramPlot.getContext('2d');
  const { width, height } = histogramPlot;
  const peak = Math.max(...counts);
  ctx.clearRect(0, 0, width, height);
  const barWidth = width / counts.length;
  ctx.fillStyle = '#5b4a34';
  ctx.fillRect(selected * barWidth, 0, barWidth, height);
  ctx.fillStyle = colors[channel];
  for (const [index, count] of counts.entries()) {
    const bar = count / peak * height;
    ctx.fillRect(index * barWidth, height - bar, barWidth, bar);
  }
  const total = counts.reduce((sum, count) => sum + count, 0);
  const pixelCount = formatNumber.format(counts[selected]);
  const share = formatNumber.format(counts[selected] * 100 / total);
  byId('histogram-value').value = `${channel} ${selected} · ${pixelCount} pixels · ${share}% of image`;
}

function showJpegSettings() {
  const panel = byId('jpeg-panel');
  panel.replaceChildren();
  if (!studioData) return;
  const description = document.createElement('p');
  const jpeg = studioData.jpeg;
  if (!jpeg) {
    description.textContent = 'Open a JPEG to see these settings. This file uses a different format.';
    panel.append(description);
    return;
  }
  description.textContent = `Color sampling ${jpeg.sampling} · ${jpeg.progressive ? 'Progressive' : 'Sequential'} JPEG`;
  panel.append(description);
  for (const [id, values] of Object.entries(jpeg.tables)) {
    const details = document.createElement('details');
    const title = document.createElement('summary');
    title.textContent = `Detail rounding table ${id}`;
    const table = document.createElement('table');
    table.setAttribute('aria-label', title.textContent);
    for (let offset = 0; offset < values.length; offset += 8) {
      const row = table.insertRow();
      for (const value of values.slice(offset, offset + 8)) row.insertCell().textContent = value;
    }
    details.append(title, table);
    panel.append(details);
  }
}

function clonePanel(title, result, pairs, unit) {
  const figure = panel(title, result.preview);
  const marks = document.createElement('div');
  marks.className = 'studio-markers';
  addRegionMarkers(marks, pairs);
  figure.querySelector('.picture-content').append(marks);
  figure.querySelector('.metrics').textContent = pairs.length
    ? `${pairs.length} candidate ${pairs.length === 1 ? 'pair' : 'pairs'} · ${pairs.map((pair) => pair.matches).join(', ')} matching ${unit} per pair`
    : 'No candidate pairs found.';
  return figure;
}

function studioPanel(key, result) {
  const [title] = studioTools.get(key);
  switch (key) {
    case 'reference': {
      if (!referenceResult) return null;
      const figure = panel('Changes between the two files', result.preview, {
        heatmap: referenceResult.heatmap,
        caption: 'Black shows the same color. Yellow shows the biggest changes.',
      });
      if (byId('reference-marks').checked && referenceResult.regions.length) {
        const marks = document.createElement('div');
        marks.className = 'studio-markers';
        addRegionMarkers(marks, referenceResult.regions.map((region) => ({ regions: [region] })));
        figure.querySelector('.picture-content').append(marks);
        figure.querySelector('.metrics').append(' Numbered boxes group nearby changes.');
      }
      return figure;
    }
    case 'ela-a':
    case 'ela-b': {
      const item = result.results[key === 'ela-a' ? 0 : 1];
      return panel(`ELA · JPEG quality ${item.quality}`, result.preview, item);
    }
    case 'noise':
      return panel(title, result.preview, {
        heatmap: result.noise.heatmap,
        caption: 'Dark to bright · 0–20 grayscale levels of local variation',
      });
    case 'features':
      return clonePanel(title, result, result.duplicates, 'features');
    case 'blocks':
      return clonePanel(title, result, result.blockClones, 'blocks');
    case 'levels':
      return panel(title, result.preview, { heatmap: result.preview, caption: 'Adjusted preview' });
    case 'gradient':
      return studioData && panel(title, result.preview, { heatmap: studioData.gradient, caption: 'Brighter edges have faster brightness changes.' });
    case 'pca':
      return studioData && panel(`Color component ${Number(pcaAxis.value) + 1}`, result.preview, {
        heatmap: studioData.components[Number(pcaAxis.value)],
        caption: 'Dark and light show opposite ends of this image’s color axis.',
      });
    case 'tone':
    case 'mask':
      return coursePanel(key, result);
    default:
      return null;
  }
}

function renderStudioControls(tool, result, studio) {
  const [, description, example] = studioTools.get(tool);
  byId('tool-guide').textContent = description;
  byId('tool-example').textContent = example;
  byId('studio-layout-label').hidden = tool === 'spectrum';
  renderCourseControls(tool, studio && Boolean(result) && courseTools.has(tool));
  byId('reference-panel').hidden = !studio || tool !== 'reference' || !result;
  if (studio && tool === 'reference') renderReferenceControls();
  byId('level-settings').hidden = !studio || tool !== 'levels' || !result;
  byId('pca-settings').hidden = !studio || tool !== 'pca' || !studioData;
  byId('histogram-panel').hidden = !studio || tool !== 'histogram' || !studioData;
  byId('jpeg-panel').hidden = !studio || tool !== 'jpeg' || !studioData;
  const contrastView = studio && tool === 'contrast' && Boolean(result);
  const pixelView = studio && tool === 'pixels' && Boolean(result);
  const magnifying = pixelView || contrastView;
  byId('pixel-panel').hidden = !pixelView;
  byId('contrast-panel').hidden = !contrastView;
  if (contrastView) {
    loadContrast();
    byId('contrast-pair').hidden = !contrastImage;
    byId('contrast-retry').hidden = !contrastError;
    byId('contrast-status').textContent = contrastError
      || (contrastRequest ? 'Preparing the contrast preview…' : '');
  }
  viewport.toggleAttribute('data-inspect-pixels', magnifying);
  let galleryLabel = 'Image comparison';
  if (contrastView) galleryLabel = 'Input image for the contrast magnifier';
  if (pixelView) galleryLabel = 'Input image pixel inspector';
  if (referenceSwapActive()) galleryLabel = showingEarlier ? 'Earlier copy' : 'Edited copy';
  viewport.setAttribute('aria-label', galleryLabel);
  if (pixelView && !previewPixels) {
    pixelReadout.textContent = 'Preparing the pixel preview…';
    pixelLoupe.getContext('2d').clearRect(0, 0, pixelLoupe.width, pixelLoupe.height);
  }
  byId('ela-legend').hidden = !result || activeWorkspace === 'review' || (studio && !tool.startsWith('ela-'));
  byId('duplicate-panel').hidden = studio;
  byId('noise-panel').hidden = studio;
  byId('metadata-panel').hidden = studio && tool !== 'metadata';

  const needsData = ['gradient', 'pca', 'histogram', 'jpeg'].includes(tool);
  if (studio && needsData) loadStudio();
  const loadingMessage = studioRequest ? 'Preparing Studio analysis…' : '';
  studioStatus.textContent = needsData ? studioError || loadingMessage : '';
  studioStatus.classList.toggle('error', Boolean(studioError));
  studioRetry.hidden = !studioError || !needsData;
}

function renderStudioGallery(source, tool, result) {
  const figures = [source];
  if (tool === 'pixels' || tool === 'contrast') {
    const marker = document.createElement('span');
    marker.className = 'pixel-marker';
    marker.setAttribute('aria-hidden', 'true');
    marker.hidden = true;
    source.querySelector('.picture-content').append(marker);
  }
  const toolPanel = studioPanel(tool, result);
  if (tool === 'noise' && inspectionFinding?.finding.tool === 'noise') {
    const { finding, index } = inspectionFinding;
    showFindingMarkers(source, finding, index);
    showFindingMarkers(toolPanel, finding, index);
  }
  if (toolPanel) {
    toolPanel.dataset.tool = tool;
    figures.push(toolPanel);
  }
  if (studioLayout.value === 'quad' && tool !== 'spectrum') {
    if (tool === 'reference' && referenceResult) {
      figures.push(panel('Earlier copy', referenceResult.preview));
    }
    const companionTools = tool === 'blocks'
      ? ['features', 'ela-a', 'noise']
      : ['ela-a', 'noise', 'features', 'ela-b'];
    for (const companion of companionTools) {
      if (figures.length === 4) break;
      if (companion !== tool) figures.push(studioPanel(companion, result));
    }
  }
  gallery.replaceChildren(...figures);
  gallery.classList.toggle('single-view', figures.length === 1);

  if (tool === 'metadata' && evidence.hidden) {
    renderFindings(result);
    byId('metadata-panel').open = true;
  }
  evidence.hidden = tool !== 'metadata';
  makePreviewPixels(result);
  refreshLevels();
  if (tool === 'pixels' || tool === 'contrast') refreshPixelInspector();
  if (tool === 'histogram') plotHistogram();
  if (tool === 'jpeg') showJpegSettings();
}

function renderWorkspace() {
  const reviewing = activeWorkspace === 'review';
  const studio = activeWorkspace === 'studio';
  const tool = studioTool.value;
  const course = studio && courseTools.has(tool);
  byId('analysis-toolbar').hidden = reviewing || isPracticeActive() || course;
  byId('analysis-inspection').hidden = isPracticeActive();
  if (isPracticeActive()) {
    evidence.hidden = true;
    return;
  }
  const result = lastResult;
  setStudioImage(result);
  byId('filename').closest('.inspection-top').hidden = !selectedName;
  byId('start-panel').hidden = Boolean(result) || analysisPending;
  byId('view-controls').hidden = !result;
  byId('overlay-label').hidden = reviewing || (studio && tool === 'spectrum');
  byId('opacity-controls').hidden = byId('overlay-label').hidden;
  byId('review-panel').hidden = !reviewing || !result;
  byId('studio-controls').closest('.inspection').classList.toggle('review-mode', reviewing);
  viewport.closest('.studio-workarea').hidden = !result;
  byId('studio-controls').hidden = !studio || !result;
  save.textContent = studio ? 'Save ELA PNG' : 'Save PNG';
  gallery.classList.toggle('studio', studio);
  gallery.toggleAttribute('data-course-tool', course);
  viewport.classList.toggle('studio', studio);
  gallery.classList.toggle('hide-duplicates', !studio && !duplicateToggle.checked);
  gallery.dataset.layout = studio ? (tool === 'spectrum' ? 'split' : studioLayout.value) : activeWorkspace;
  renderStudioControls(tool, result, studio);

  if (result) {
    gallery.style.setProperty('--image-ratio', result.width / result.height);
    const source = panel('Input', result.preview);
    if (reviewing) {
      gallery.classList.add('single-view');
      renderReview(result);
      evidence.hidden = true;
    } else if (referenceSwapActive()) {
      const version = showingEarlier
        ? panel('Earlier copy', referenceResult.preview)
        : panel('Edited copy', result.preview);
      gallery.replaceChildren(version);
      gallery.classList.add('single-view');
      evidence.hidden = true;
    } else if (studio) {
      renderStudioGallery(source, tool, result);
    } else {
      gallery.classList.remove('single-view');
      const maps = result.results.map((item) => panel(`JPEG quality ${item.quality}`, result.preview, item));
      gallery.replaceChildren(source, ...maps);
      renderFindings(result, source.querySelector('.picture-content'));
    }
  }
  syncView();
}

function refreshPixelInspector() {
  if (!previewPixels) return;
  const { width, height, data } = previewPixels;
  if (!pixelPosition) pixelPosition = { x: Math.floor(width / 2), y: Math.floor(height / 2) };
  const { x, y } = pixelPosition;

  const marker = gallery.querySelector('.pixel-marker');
  marker.style.left = `${(x + 0.5) / width * 100}%`;
  marker.style.top = `${(y + 0.5) / height * 100}%`;
  marker.hidden = false;
  if (studioTool.value === 'contrast') {
    drawContrastCloseups(x, y);
    return;
  }

  const index = (y * width + x) * 4;
  const suffix = width === lastResult.width && height === lastResult.height ? 'input' : 'resized preview';
  const red = data[index];
  const green = data[index + 1];
  const blue = data[index + 2];
  pixelReadout.textContent = `x ${x}, y ${y} · RGB ${red}, ${green}, ${blue} · ${suffix}`;

  const context = pixelLoupe.getContext('2d');
  const edge = 9;
  const radius = Math.floor(edge / 2);
  const originX = Math.max(0, Math.min(x - radius, width - edge));
  const originY = Math.max(0, Math.min(y - radius, height - edge));
  const size = pixelLoupe.width / edge;
  context.imageSmoothingEnabled = false;
  context.clearRect(0, 0, pixelLoupe.width, pixelLoupe.height);
  const cropWidth = Math.min(edge, width);
  const cropHeight = Math.min(edge, height);
  context.drawImage(previewCanvas, originX, originY, cropWidth, cropHeight, 0, 0, cropWidth * size, cropHeight * size);
  context.strokeStyle = '#fbd183';
  context.lineWidth = 2;
  context.strokeRect((x - originX) * size + 1, (y - originY) * size + 1, size - 2, size - 2);
}

gallery.addEventListener('pointermove', (event) => {
  if (!viewport.hasAttribute('data-inspect-pixels') || !previewPixels || drag) return;
  const picture = event.target.closest('.picture');
  if (!picture || picture.closest('figure') !== gallery.firstElementChild) return;

  // The content rectangle accounts for both zoom and pan.
  const box = picture.querySelector('.picture-content').getBoundingClientRect();
  const { width, height } = previewPixels;
  const x = Math.floor((event.clientX - box.left) * width / box.width);
  const y = Math.floor((event.clientY - box.top) * height / box.height);
  if (x < 0 || x >= width || y < 0 || y >= height) return;
  pixelPosition = { x, y };
  refreshPixelInspector();
});

viewport.addEventListener('keydown', (event) => {
  if (event.key === ' ' && !event.repeat && referenceSwapActive()) {
    event.preventDefault();
    flipReference();
    return;
  }
  const direction = arrowDirections.get(event.key);
  if (!viewport.hasAttribute('data-inspect-pixels') || !pixelPosition || !direction) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  const { width, height } = previewPixels;
  const step = event.shiftKey ? 10 : 1;
  const x = clamp(pixelPosition.x + direction[0] * step, 0, width - 1);
  const y = clamp(pixelPosition.y + direction[1] * step, 0, height - 1);
  pixelPosition = { x, y };
  if (zoomScale() > 1) keepPointVisible((x + 0.5) / width, (y + 0.5) / height);
  refreshPixelInspector();
});

function updateLevelLimits() {
  blackPoint.max = whitePoint.valueAsNumber - 1;
  blackPointNumber.max = blackPoint.max;
  whitePoint.min = blackPoint.valueAsNumber + 1;
  whitePointNumber.min = whitePoint.min;
  refreshLevels();
}

for (const control of [studioLayout, pcaAxis]) {
  control.addEventListener('change', renderWorkspace);
}
studioTool.addEventListener('change', () => {
  inspectionFinding = undefined;
  renderWorkspace();
});
linkRangeAndNumber(blackPoint, blackPointNumber, updateLevelLimits);
linkRangeAndNumber(whitePoint, whitePointNumber, updateLevelLimits);
histogramChannel.addEventListener('change', plotHistogram);
const setHistogramLevel = linkRangeAndNumber(histogramBin, byId('histogram-number'), plotHistogram);
histogramBin.addEventListener('keydown', (event) => {
  const direction = arrowDirections.get(event.key);
  if (!event.shiftKey || !direction?.[0] || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  setHistogramLevel(histogramBin.valueAsNumber + 10 * direction[0]);
});
histogramPlot.addEventListener('click', (event) => {
  const { left, width } = histogramPlot.getBoundingClientRect();
  setHistogramLevel(Math.floor((event.clientX - left) * 256 / width));
  histogramBin.focus();
});

byId('reference-view').addEventListener('change', renderWorkspace);
byId('reference-marks').addEventListener('change', renderWorkspace);
byId('reference-flip').addEventListener('click', flipReference);
byId('contrast-retry').addEventListener('click', () => {
  contrastError = undefined;
  renderWorkspace();
});
byId('reference-open').addEventListener('click', () => chooseReference(false));
byId('reference-sample').addEventListener('click', () => chooseReference(true));
studioRetry.addEventListener('click', () => {
  studioError = undefined;
  renderWorkspace();
});
renderWorkspace();
