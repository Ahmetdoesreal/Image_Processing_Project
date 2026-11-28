const workspace = byId('workspace');
const studioTool = byId('studio-tool');
const studioLayout = byId('studio-layout');
const studioStatus = byId('studio-status');
const studioRetry = byId('studio-retry');
const blackPoint = byId('level-black');
const whitePoint = byId('level-white');
const pcaAxis = byId('pca-axis');
const histogramChannel = byId('histogram-channel');
const histogramBin = byId('histogram-bin');
const histogramPlot = byId('histogram-plot');
const pixelReadout = byId('pixel-readout');
const pixelLoupe = byId('pixel-loupe');

const studioTools = new Map([
  ['ela-a', ['ELA · JPEG A', 'See what changes when the image is saved at the first JPEG quality. Bright spots changed more. Compare them with similar areas in the input, since ordinary edges and textures can light up too.']],
  ['ela-b', ['ELA · JPEG B', 'Try a second JPEG quality to see which bright areas persist as the save setting changes. Brightness shows how much a pixel changed during this test.']],
  ['noise', ['Noise analysis', 'Compare the fine grain across areas that look similarly smooth in the input. A sudden change is worth a closer look. Hair, fabric, hard edges, and compression can brighten the map too.']],
  ['features', ['Copy-move · Features', 'Look for the same distinctive details in two places. Matching A and B labels connect candidate areas. This method can sometimes find a patch that was resized or turned. Naturally repeated details can match too.']],
  ['blocks', ['Copy-move · Blocks', 'Look for groups of small neighboring squares that appear again elsewhere. Try this for a patch copied straight across the image. A turn, resize, or shift between sampling positions can hide a copy.']],
  ['levels', ['Level sweep', 'Move the black and white points closer together to make details in a selected brightness range easier to see. Start in a shadow or bright area that looks flat, then compare it with the input.']],
  ['gradient', ['Luminance gradient', 'See where brightness changes sharply between neighboring pixels. Look for a boundary or lighting change around an object. Natural edges and shadows also stand out.']],
  ['pca', ['Color components (PCA)', 'Look at three different ways to separate the colors in this photo. Component 1 shows the strongest variation. Try 2 and 3 to reveal subtler color changes that are easy to miss in the input.']],
  ['metadata', ['Metadata', 'Check the notes stored inside the file, such as camera details or the software that saved it. These notes can be kept, changed, or removed when a file is edited or shared.']],
  ['histogram', ['Histogram', 'Count how many pixels have each brightness or color level. Darker values are on the left and lighter ones are on the right. Tall peaks show common values. The chart describes the whole image.']],
  ['pixels', ['Magnifier and pixel inspector', 'Hover over the input to magnify neighboring pixels and see the red, green, and blue values. Use Zoom and the arrow keys to move around the image. Large images use a smaller preview.']],
  ['jpeg', ['JPEG settings', 'Read how the file stores color and how strongly it rounds off detail during compression. Compare the settings across versions of the same photo. Many apps use the same settings.']],
]);

for (const [key, [title]] of studioTools) studioTool.add(new Option(title, key));

let studioImage;
let studioData;
let studioRequest;
let studioError;
let previewPixels;
const previewCanvas = document.createElement('canvas');
const displayCanvas = document.createElement('canvas');

function setStudioImage(result) {
  if (studioImage === result) return;
  studioImage = result;
  studioData = undefined;
  studioRequest = undefined;
  studioError = undefined;
  previewPixels = undefined;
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
      if (workspace.value === 'studio') renderWorkspace();
    }
  }
}

function makePreviewPixels(result) {
  if (previewPixels || !['levels', 'pixels'].includes(studioTool.value)) return;
  const image = gallery.querySelector('.source');
  const read = () => {
    if (lastResult !== result || previewPixels) return;
    previewCanvas.width = image.naturalWidth;
    previewCanvas.height = image.naturalHeight;
    const context = previewCanvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    previewPixels = context.getImageData(0, 0, previewCanvas.width, previewCanvas.height);
    refreshLevels();
  };
  if (image.complete && image.naturalWidth) read();
  else image.addEventListener('load', read, { once: true });
}

function refreshLevels() {
  const target = gallery.querySelector('[data-tool="levels"] .heatmap');
  if (!target || !previewPixels) return;
  const low = blackPoint.valueAsNumber;
  const high = whitePoint.valueAsNumber;
  byId('level-values').value = `${low}–${high}`;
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
  byId('histogram-value').value = `${channel} ${selected} · ${pixelCount} pixels · ${share}%`;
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
      return studioData && clonePanel(title, result, studioData.blockClones, 'blocks');
    case 'levels':
      return panel(title, result.preview, { heatmap: result.preview, caption: 'Adjusted preview' });
    case 'gradient':
      return studioData && panel(title, result.preview, { heatmap: studioData.gradient, caption: 'Brighter edges have faster brightness changes.' });
    case 'pca':
      return studioData && panel(`Color component ${Number(pcaAxis.value) + 1}`, result.preview, {
        heatmap: studioData.components[Number(pcaAxis.value)],
        caption: 'Dark and light show opposite ends of this image’s color axis.',
      });
    default:
      return null;
  }
}

function renderStudioControls(tool, result, studio) {
  byId('tool-guide').textContent = studioTools.get(tool)[1];
  byId('level-settings').hidden = !studio || tool !== 'levels' || !result;
  byId('pca-settings').hidden = !studio || tool !== 'pca' || !studioData;
  byId('histogram-panel').hidden = !studio || tool !== 'histogram' || !studioData;
  byId('jpeg-panel').hidden = !studio || tool !== 'jpeg' || !studioData;
  const magnifying = studio && tool === 'pixels' && Boolean(result);
  byId('pixel-panel').hidden = !magnifying;
  if (magnifying) {
    pixelReadout.textContent = 'Move over the input image to read a pixel.';
    pixelLoupe.getContext('2d').clearRect(0, 0, pixelLoupe.width, pixelLoupe.height);
  }
  byId('ela-legend').hidden = studio && !tool.startsWith('ela-');
  byId('duplicate-panel').hidden = studio;
  byId('noise-panel').hidden = studio;
  byId('metadata-panel').hidden = studio && tool !== 'metadata';

  const needsData = ['blocks', 'gradient', 'pca', 'histogram', 'jpeg'].includes(tool);
  if (studio && needsData) loadStudio();
  const loadingMessage = studioRequest ? 'Preparing Studio analysis…' : '';
  studioStatus.textContent = needsData ? studioError || loadingMessage : '';
  studioStatus.classList.toggle('error', Boolean(studioError));
  studioRetry.hidden = !studioError || !needsData;
}

function renderStudioGallery(source, tool, result) {
  const figures = [source];
  const toolPanel = studioPanel(tool, result);
  if (toolPanel) {
    toolPanel.dataset.tool = tool;
    figures.push(toolPanel);
  }
  if (studioLayout.value === 'quad') {
    const companionTools = ['ela-a', 'noise', 'features', 'ela-b'];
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
  if (tool === 'histogram') plotHistogram();
  if (tool === 'jpeg') showJpegSettings();
}

function renderWorkspace() {
  const result = lastResult;
  const studio = workspace.value === 'studio';
  const tool = studioTool.value;
  setStudioImage(result);
  byId('studio-controls').hidden = !studio;
  save.textContent = studio ? 'Save ELA PNG' : 'Save PNG';
  gallery.classList.toggle('studio', studio);
  viewport.classList.toggle('studio', studio);
  gallery.classList.toggle('hide-duplicates', !studio && !duplicateToggle.checked);
  gallery.dataset.layout = studio ? studioLayout.value : 'comparison';
  renderStudioControls(tool, result, studio);

  if (result) {
    gallery.style.setProperty('--image-ratio', result.width / result.height);
    const source = panel('Input', result.preview);
    if (studio) {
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

gallery.addEventListener('pointermove', (event) => {
  if (workspace.value !== 'studio' || studioTool.value !== 'pixels' || !previewPixels) return;
  const picture = event.target.closest('.picture');
  if (!picture || picture.closest('figure') !== gallery.firstElementChild || drag) return;
  // The content rectangle accounts for both zoom and pan.
  const box = picture.querySelector('.picture-content').getBoundingClientRect();
  const { width, height, data } = previewPixels;
  const x = Math.floor((event.clientX - box.left) * width / box.width);
  const y = Math.floor((event.clientY - box.top) * height / box.height);
  if (x < 0 || x >= width || y < 0 || y >= height) return;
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
});

for (const control of [workspace, studioTool, studioLayout, pcaAxis]) control.addEventListener('change', renderWorkspace);
for (const input of [blackPoint, whitePoint]) {
  input.addEventListener('input', () => {
    if (blackPoint.valueAsNumber >= whitePoint.valueAsNumber) {
      if (input === blackPoint) blackPoint.value = whitePoint.valueAsNumber - 1;
      else whitePoint.value = blackPoint.valueAsNumber + 1;
    }
    refreshLevels();
  });
}
histogramChannel.addEventListener('change', plotHistogram);
histogramBin.addEventListener('input', plotHistogram);
histogramPlot.addEventListener('pointermove', (event) => {
  const { left, width } = histogramPlot.getBoundingClientRect();
  histogramBin.value = Math.floor((event.clientX - left) * 256 / width);
  plotHistogram();
});
studioRetry.addEventListener('click', () => {
  studioError = undefined;
  renderWorkspace();
});
renderWorkspace();
