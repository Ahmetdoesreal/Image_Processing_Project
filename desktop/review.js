const reviewList = byId('review-list');
const weakerList = byId('review-weaker-list');
const weakerDetails = byId('review-weaker');
const reviewInspect = byId('review-inspect');

let reviewedResult;
let reviewItems = [];
let selectedFinding = -1;
let inspectionFinding;
let cropRequest;

function findingTitle(finding) {
  if (finding.kind === 'repeat') return 'Repeated detail';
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

function selectFinding(index) {
  selectedFinding = index;
  const finding = reviewItems[index];
  const buttons = [...reviewList.querySelectorAll('button'), ...weakerList.querySelectorAll('button')];
  for (const [i, button] of buttons.entries()) {
    button.setAttribute('aria-pressed', String(i === index));
  }
  const source = panel('Input photo', reviewedResult.preview);
  showFindingMarkers(source, finding, index);
  gallery.replaceChildren(source);
  byId('review-detail').hidden = !finding;
  if (!finding) return;
  drawReviewCrops(finding, index);

  if (finding.kind === 'repeat') {
    const method = finding.agreement ? 'Two matching tests found details in both boxes.'
      : 'One matching test found similar details in both boxes.';
    byId('review-explanation').textContent = `${method} Compare the shapes and texture in both areas. Windows, logos and other natural repeats can look alike.`;
    reviewInspect.textContent = 'Open copy-move tool';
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

function renderReview(result) {
  const { findings, weakerMatches, notes } = result.review;
  if (reviewedResult !== result) {
    reviewedResult = result;
    reviewItems = [...findings, ...weakerMatches];
    selectedFinding = findings.length ? 0 : -1;
    inspectionFinding = undefined;
    renderFindingList(reviewList, findings);
    renderFindingList(weakerList, weakerMatches, findings.length);
    weakerDetails.hidden = weakerMatches.length === 0;
    weakerDetails.open = false;
    byId('review-weaker-summary').textContent = `Weaker matches (${weakerMatches.length})`;
    byId('review-count').textContent = `${findings.length} ${findings.length === 1 ? 'finding' : 'findings'}`;
    byId('review-empty').hidden = findings.length > 0;
    byId('review-empty').textContent = weakerMatches.length
      ? 'No findings stood out. You can still check the weaker matches below.'
      : 'No areas stood out in these checks. An edit may still leave other traces.';
    byId('review-note-text').textContent = notes.length ? notes.map(({ kind, field }) => (
      kind === 'editor' ? `The file names ${field.value}. A routine save or export can leave this note.`
        : `The ${field.name} tag reports a processing step or source file.`
    )).join(' ') : 'No recognized editing notes were found. Apps can remove these notes when saving or uploading.';
  }
  selectFinding(selectedFinding);
}

reviewInspect.addEventListener('click', () => {
  inspectionFinding = { finding: reviewItems[selectedFinding], index: selectedFinding };
  inspectWithTool(inspectionFinding.finding.tool);
});
