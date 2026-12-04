const reviewList = byId('review-list');
const weakerList = byId('review-weaker-list');
const weakerDetails = byId('review-weaker');
const reviewInspect = byId('review-inspect');
const reviewMethod = byId('review-method');
const examplePanel = byId('example-panel');
const exampleTool = byId('example-tool');

let reviewedResult;
let reviewItems = [];
let selectedFinding = -1;
let inspectionFinding;
let cropRequest;

function findingTitle(finding) {
  if (finding.kind === 'repeat') {
    if (finding.agreement) return 'Repeated detail · Features and Blocks';
    return `Repeated detail · ${finding.tool === 'blocks' ? 'Blocks' : 'Features'}`;
  }
  return finding.direction === 'more' ? 'Grainier than nearby areas' : 'Smoother than nearby areas';
}

function showFindingMarkers(figure, finding, index) {
  if (!finding) return;
  const marks = document.createElement('div');
  marks.className = 'studio-markers review-markers';
  addRegionMarkers(marks, [finding], index);
  const note = finding.kind === 'repeat' ? `Compare boxes ${index + 1}A and ${index + 1}B.`
    : `Check the area in box ${index + 1}.`;
  const caption = figure.querySelector('.metrics');
  caption.textContent = [caption.textContent, note].filter(Boolean).join(' ');
  figure.querySelector('.picture-content').append(marks);
}

function reviewPhoto(preview) {
  const figure = panel('Input photo', preview);
  if (selectedExample) markExampleRegion(figure);
  return figure;
}

function positionRegion(mark, [x, y, width, height]) {
  mark.style.left = `${x * 100}%`;
  mark.style.top = `${y * 100}%`;
  mark.style.width = `${width * 100}%`;
  mark.style.height = `${height * 100}%`;
}

function markExampleRegion(figure, showLegend = true) {
  const mark = document.createElement('div');
  mark.className = 'example-mark';
  mark.setAttribute('aria-hidden', 'true');
  positionRegion(mark, selectedExample.box);
  figure.querySelector('.picture-content').append(mark);
  if (showLegend) {
    const metrics = figure.querySelector('.metrics');
    metrics.textContent = [metrics.textContent, 'The dashed box marks the verified edit.'].filter(Boolean).join(' · ');
  }
}

function renderExamplePanel(example, result) {
  examplePanel.hidden = !example;
  if (!example) return;
  byId('example-title').textContent = example.title;
  byId('example-difficulty').textContent = [example.difficulty, example.origin].filter(Boolean).join(' · ');
  byId('example-explanation').textContent = example.explanation;
  exampleTool.textContent = `Open ${studioTools.get(example.tool)[0]}`;
  exampleTool.hidden = !result || Boolean(example.sourceBox);
}

function exampleFindingIndex(example, findings) {
  if (!example) return -1;
  const [x, y, width, height] = example.box;
  let bestIndex = -1;
  let bestOverlap = 0.25;
  for (const [index, finding] of findings.entries()) {
    if (finding.tool !== example.tool) continue;
    for (const [left, top, w, h] of finding.regions) {
      const overlapWidth = Math.max(0, Math.min(x + width, left + w) - Math.max(x, left));
      const overlapHeight = Math.max(0, Math.min(y + height, top + h) - Math.max(y, top));
      const overlap = overlapWidth * overlapHeight / Math.min(width * height, w * h);
      if (overlap <= bestOverlap) continue;
      bestIndex = index;
      bestOverlap = overlap;
    }
  }
  return bestIndex;
}

async function drawReviewCrops(finding, index) {
  const crops = byId('review-crops');
  crops.hidden = true;
  const repeat = finding.kind === 'repeat';
  const { preview, noise } = reviewedResult;
  const photoPreview = decodePreview(preview);
  const request = Promise.all([photoPreview, repeat ? photoPreview : decodePreview(noise.heatmap)]);
  cropRequest = request;
  try {
    const [photo, second] = await request;
    if (cropRequest !== request) return;
    const { naturalWidth: width, naturalHeight: height } = photo;
    const side = Math.min(width, height, 1.2 * Math.max(...finding.regions.map(([, , w, h]) => Math.max(w * width, h * height))));
    const regions = repeat ? finding.regions : [finding.regions[0], finding.regions[0]];
    const labels = repeat ? [`Area ${index + 1}A`, `Area ${index + 1}B`] : ['Photo detail', 'Noise map detail'];
    for (const [i, name] of ['first', 'second'].entries()) {
      const [x, y, w, h] = regions[i];
      const left = clamp((x + w / 2) * width - side / 2, 0, width - side);
      const top = clamp((y + h / 2) * height - side / 2, 0, height - side);
      const canvas = byId(`review-${name}-crop`);
      canvas.getContext('2d').drawImage(i === 0 ? photo : second, left, top, side, side, 0, 0, canvas.width, canvas.height);
      byId(`review-${name}-label`).textContent = labels[i];
    }
    crops.hidden = false;
  } catch {
    // The marked photo and the full tool are still available if a crop cannot render.
  }
}

function shownFinding() {
  const finding = reviewItems[selectedFinding];
  if (reviewMethod.value === 'blocks' && finding?.blockRegions) {
    return { ...finding, tool: 'blocks', regions: finding.blockRegions };
  }
  return finding;
}

function selectFinding(index) {
  if (selectedFinding !== index) reviewMethod.value = 'features';
  selectedFinding = index;
  const finding = shownFinding();
  const buttons = [...reviewList.querySelectorAll('button'), ...weakerList.querySelectorAll('button')];
  for (const [i, button] of buttons.entries()) {
    button.setAttribute('aria-pressed', String(i === index));
  }
  const source = reviewPhoto(reviewedResult.preview);
  showFindingMarkers(source, finding, index);
  const elaIndex = ['ela-a', 'ela-b'].indexOf(selectedExample?.tool);
  if (elaIndex < 0) {
    gallery.replaceChildren(source);
  } else {
    const result = reviewedResult.results[elaIndex];
    const scale = selectedExample.elaRange ?? 20;
    const map = panel(`ELA · JPEG quality ${result.quality}`, reviewedResult.preview,
      { ...result, heatmap: elaHeatmap(result, scale), caption: `ELA color scale 0–${scale}.` });
    markExampleRegion(map);
    gallery.replaceChildren(source, map);
  }
  gallery.toggleAttribute('data-example-map', elaIndex >= 0);
  byId('review-detail').hidden = !finding;
  if (!finding) {
    cropRequest = undefined;
    return;
  }
  byId('review-method-label').hidden = !finding.blockRegions;
  drawReviewCrops(finding, index);

  if (finding.kind === 'repeat') {
    const methodName = finding.tool === 'blocks' ? 'Blocks' : 'Features';
    const method = finding.agreement ? `Both tools marked this repeat. These boxes show the ${methodName} result.`
      : `${methodName} found similar details in both boxes.`;
    byId('review-explanation').textContent = `${method} Compare the shapes and texture in both areas. Windows, logos and other natural repeats can look alike.`;
    reviewInspect.textContent = `Open ${methodName} tool`;
  } else {
    const difference = finding.direction === 'more' ? 'more fine variation' : 'less fine variation';
    byId('review-explanation').textContent = `This area has ${difference} than nearby areas of similar brightness. Compare it with the surrounding surface. Focus and texture can change the pattern.`;
    reviewInspect.textContent = 'Open noise tool';
  }
}

function renderFindingList(list, findings, offset = 0) {
  list.replaceChildren(...findings.map((finding, position) => {
    const index = offset + position;
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    const number = document.createElement('span');
    number.className = 'finding-number';
    number.textContent = index + 1;
    button.append(number, findingTitle(finding));
    button.addEventListener('click', () => selectFinding(index));
    item.append(button);
    return item;
  }));
}

function renderExampleEvidence(result) {
  const { features, blocks } = result.examplePairs;
  const jpeg = result.results[0];
  const scale = selectedExample.elaRange ?? 5;
  const { editMean, nearbyMean } = jpeg.exampleLevels;
  const levels = nearbyMean === null ? '' : ` · Edit ${formatNumber.format(editMean)} vs nearby ${formatNumber.format(nearbyMean)}`;
  const jpegMap = panel(`ELA · JPEG quality ${jpeg.quality}`, result.preview, {
    heatmap: elaHeatmap(jpeg, scale),
    caption: `ELA color scale 0–${scale}${levels}`,
  });
  const panels = [
    reviewPhoto(result.preview),
    repeatedAreaPanel(result.preview, 'Features', features, 'details'),
    repeatedAreaPanel(result.preview, 'Blocks', blocks, 'blocks'),
    jpegMap,
  ];
  markExampleRegion(jpegMap, false);
  gallery.replaceChildren(...panels);
  gallery.setAttribute('data-example-evidence', '');
}

function repeatedAreaPanel(preview, title, pair, unit) {
  const figure = panel(title, preview);
  const caption = figure.querySelector('.metrics');
  caption.textContent = pair ? `${pair.matches} matching ${unit}.`
    : 'This run did not find the documented pair.';
  markExampleRegion(figure, false);
  if (pair) showFindingMarkers(figure, { kind: 'repeat', regions: pair.regions }, 0);
  return figure;
}

function renderReview(result) {
  if (selectedExample?.sourceBox) {
    cropRequest = undefined;
    renderExampleEvidence(result);
    return;
  }
  const { findings, weakerMatches, notes } = result.review;
  if (reviewedResult !== result) {
    reviewedResult = result;
    reviewItems = [...findings, ...weakerMatches];
    reviewMethod.value = 'features';
    selectedFinding = exampleFindingIndex(selectedExample, reviewItems);
    if (!selectedExample && findings.length) selectedFinding = 0;
    inspectionFinding = undefined;
    renderFindingList(reviewList, findings);
    renderFindingList(weakerList, weakerMatches, findings.length);
    weakerDetails.hidden = weakerMatches.length === 0;
    weakerDetails.open = selectedFinding >= findings.length;
    byId('review-weaker-summary').textContent = `Weaker matches (${weakerMatches.length})`;
    byId('review-count').textContent = `${findings.length} ${findings.length === 1 ? 'finding' : 'findings'}`;
    byId('review-empty').hidden = findings.length > 0;
    byId('review-empty').textContent = selectedExample && weakerDetails.open
      ? 'The selected match overlaps the documented edit. Compare its two close-ups.'
      : weakerMatches.length
      ? 'No findings stood out. You can still check the weaker matches below.'
      : 'No areas stood out in these checks. An edit may still leave other traces.';
    byId('review-note-text').textContent = notes.length ? notes.map(({ kind, field }) => (
      kind === 'editor' ? `The file names ${field.value}. A routine save or export can leave this note.`
        : `The ${field.name} tag reports a processing step or source file.`
    )).join(' ') : 'No recognized editing notes were found. Apps can remove these notes when saving or uploading.';
  }
  selectFinding(selectedFinding);
}

exampleTool.addEventListener('click', () => {
  const finding = shownFinding();
  inspectionFinding = finding?.tool === selectedExample.tool ? { finding, index: selectedFinding } : undefined;
  if (selectedExample.elaRange) elaRange.value = String(selectedExample.elaRange);
  inspectWithTool(selectedExample.tool);
});

byId('example-zoom').addEventListener('click', () => zoomToRegion(selectedExample.box));

reviewMethod.addEventListener('change', () => selectFinding(selectedFinding));

reviewInspect.addEventListener('click', () => {
  inspectionFinding = { finding: shownFinding(), index: selectedFinding };
  inspectWithTool(inspectionFinding.finding.tool);
});
