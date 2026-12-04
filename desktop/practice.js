const practice = byId('practice');
const practiceSample = byId('practice-sample');
const practiceStatus = byId('practice-status');
const practiceContent = byId('practice-content');
const practiceRetry = byId('practice-retry');
const practicePrevious = byId('practice-previous');
const practiceNext = byId('practice-next');

let practiceLessons = [];
let practiceListLoading = false;
let practiceRequest;

function isPracticeActive() {
  return !practice.hidden;
}

async function loadPracticeSample() {
  const index = practiceSample.selectedIndex;
  const id = practiceSample.value;
  if (!id) return;

  practicePrevious.disabled = index === 0;
  practiceNext.disabled = index === practiceLessons.length - 1;
  const focused = document.activeElement;
  if ((focused === practicePrevious || focused === practiceNext) && focused.disabled) practiceSample.focus();
  practiceRetry.hidden = true;
  practiceContent.hidden = true;
  practiceStatus.textContent = 'Preparing the photo…';

  const request = window.imageSpatter.practiceSample(id);
  practiceRequest = request;
  try {
    const lesson = await request;
    if (practiceRequest !== request) return;
    byId('practice-title').textContent = lesson.title;
    byId('practice-overview').src = lesson.preview;
    byId('practice-overview-frame').style.setProperty('--practice-ratio', lesson.ratio);
    positionRegion(byId('practice-mark'), lesson.box);
    byId('practice-message').textContent = lesson.explanation;
    practiceStatus.textContent = lesson.difficulty + ' · ' + (index + 1) + ' of ' + practiceLessons.length;
    practiceContent.hidden = false;
  } catch (error) {
    if (practiceRequest !== request) return;
    practiceStatus.textContent = errorText(error);
    practiceRetry.hidden = false;
  }
}

async function loadPracticeList() {
  if (practiceListLoading) return;
  practiceListLoading = true;
  practiceStatus.textContent = 'Loading practice photos…';
  practiceSample.disabled = true;
  practicePrevious.disabled = true;
  practiceNext.disabled = true;
  practiceRetry.hidden = true;
  try {
    practiceLessons = await window.imageSpatter.samples();
    for (const { id, label } of practiceLessons) practiceSample.add(new Option(label, id));
    practiceSample.disabled = false;
    if (isPracticeActive()) practiceSample.focus();
    await loadPracticeSample();
  } catch (error) {
    practiceStatus.textContent = errorText(error);
    practiceRetry.hidden = false;
  } finally {
    practiceListLoading = false;
  }
}

function showPractice(active) {
  if (active === isPracticeActive()) return;
  practice.hidden = !active;
  if (active && !practiceLessons.length) loadPracticeList();
}

practiceSample.addEventListener('change', loadPracticeSample);
for (const [button, step] of [[practicePrevious, -1], [practiceNext, 1]]) {
  button.addEventListener('click', () => {
    practiceSample.selectedIndex += step;
    loadPracticeSample();
  });
}
practiceRetry.addEventListener('click', () => {
  if (practiceLessons.length) loadPracticeSample();
  else loadPracticeList();
});
byId('practice-review').addEventListener('click', () => chooseSample(practiceSample.value));
