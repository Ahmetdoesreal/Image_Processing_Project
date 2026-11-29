const practice = byId('practice');
const practiceToggle = byId('practice-toggle');
const practiceSample = byId('practice-sample');
const practiceStatus = byId('practice-status');
const practiceContent = byId('practice-content');
const practiceHint = byId('practice-hint');
const practiceReveal = byId('practice-reveal');
const practiceView = byId('practice-view');
const practiceFlip = byId('practice-flip');
const practiceSame = byId('practice-same');

let practiceLessons = [];
let practiceListLoading = false;
let practiceRequest;
let practiceLesson;
let practiceStage = 'look';
let practiceBefore = false;

function isPracticeActive() {
  return !practice.hidden;
}

function renderPractice() {
  const answered = practiceStage === 'answer';
  const hint = practiceStage === 'hint';
  const sameSpot = answered && practiceView.value === 'swap';

  byId('practice-look').hidden = answered;
  byId('practice-pair').hidden = !answered || sameSpot;
  practiceSame.hidden = !sameSpot;
  byId('practice-view-label').hidden = !answered;
  practiceFlip.hidden = !sameSpot;
  practiceHint.hidden = answered || hint;
  practiceReveal.textContent = answered ? 'Look again' : 'Reveal change';
  byId('practice-mark').hidden = !hint;
  if (answered) {
    byId('practice-message').textContent = practiceLesson.answer;
  } else if (hint) {
    byId('practice-message').textContent = practiceLesson.hint;
  } else {
    byId('practice-message').textContent = 'Can you spot what changed? Use a hint or reveal a close-up of the same area.';
  }
  byId('practice-same-before').hidden = !practiceBefore;
  byId('practice-same-after').hidden = practiceBefore;
  byId('practice-version').textContent = practiceBefore ? 'Before' : 'After';
  practiceFlip.textContent = practiceBefore ? 'Show After' : 'Show Before';
}

async function loadPracticeSample() {
  const index = practiceSample.selectedIndex;
  const id = practiceSample.value;
  if (!id) return;
  practiceStage = 'look';
  practiceBefore = false;
  const previous = byId('practice-previous');
  const next = byId('practice-next');
  if ((index <= 0 && document.activeElement === previous)
      || (index >= practiceLessons.length - 1 && document.activeElement === next)) {
    practiceSample.focus();
  }
  previous.disabled = index <= 0;
  next.disabled = index >= practiceLessons.length - 1;
  byId('practice-title').textContent = practiceLessons[index].label;
  byId('practice-retry').hidden = true;
  practiceContent.hidden = true;
  practiceStatus.textContent = 'Preparing the photo and its close-ups…';
  const request = window.imageSpatter.practiceSample(id);
  practiceRequest = request;
  try {
    const lesson = await request;
    if (practiceRequest !== request) return;
    practiceLesson = lesson;
    byId('practice-overview').src = lesson.overview;
    byId('practice-overview-frame').style.setProperty('--practice-ratio', lesson.overviewRatio);
    practiceContent.style.setProperty('--practice-ratio', lesson.cropRatio);
    for (const view of ['before', 'after']) {
      byId(`practice-${view}`).src = lesson[view];
      byId(`practice-same-${view}`).src = lesson[view];
    }
    const [left, top, right, bottom] = lesson.box;
    const mark = byId('practice-mark');
    mark.style.left = `${left * 100}%`;
    mark.style.top = `${top * 100}%`;
    mark.style.width = `${(right - left) * 100}%`;
    mark.style.height = `${(bottom - top) * 100}%`;
    practiceStatus.textContent = `Photo ${index + 1} of ${practiceLessons.length}`;
    practiceContent.hidden = false;
    renderPractice();
  } catch (error) {
    if (practiceRequest !== request) return;
    practiceStatus.textContent = errorText(error);
    byId('practice-retry').hidden = false;
  } finally {
    if (practiceRequest === request) practiceRequest = undefined;
  }
}

async function loadPracticeList() {
  if (practiceListLoading) return;
  practiceListLoading = true;
  practiceStatus.textContent = 'Loading practice photos…';
  practiceSample.disabled = true;
  byId('practice-previous').disabled = true;
  byId('practice-next').disabled = true;
  byId('practice-retry').hidden = true;
  try {
    practiceLessons = await window.imageSpatter.practiceList();
    for (const { id, label } of practiceLessons) practiceSample.add(new Option(label, id));
    practiceSample.disabled = false;
    if (isPracticeActive()) practiceSample.focus();
    loadPracticeSample();
  } catch (error) {
    practiceStatus.textContent = errorText(error);
    byId('practice-retry').hidden = false;
  } finally {
    practiceListLoading = false;
  }
}

practiceToggle.addEventListener('click', () => {
  const active = !isPracticeActive();
  practice.hidden = !active;
  open.hidden = active;
  byId('analysis-toolbar').hidden = active;
  byId('analysis-inspection').hidden = active;
  practiceToggle.textContent = active ? 'Back to analysis' : 'Start practice';
  practiceToggle.setAttribute('aria-expanded', String(active));
  renderWorkspace();
  if (active) {
    if (practiceLessons.length) practiceSample.focus();
    else loadPracticeList();
  }
});

practiceSample.addEventListener('change', loadPracticeSample);
for (const [id, step] of [['practice-previous', -1], ['practice-next', 1]]) {
  byId(id).addEventListener('click', () => {
    practiceSample.selectedIndex += step;
    loadPracticeSample();
  });
}
byId('practice-retry').addEventListener('click', () => {
  if (practiceLessons.length) loadPracticeSample();
  else loadPracticeList();
});
practiceHint.addEventListener('click', () => {
  practiceStage = 'hint';
  renderPractice();
  practiceReveal.focus();
});
practiceReveal.addEventListener('click', () => {
  practiceStage = practiceStage === 'answer' ? 'look' : 'answer';
  practiceBefore = false;
  renderPractice();
});
practiceView.addEventListener('change', renderPractice);

function flipPractice() {
  practiceBefore = !practiceBefore;
  renderPractice();
}
practiceFlip.addEventListener('click', flipPractice);
practiceSame.addEventListener('keydown', (event) => {
  if (event.key !== ' ' || event.repeat) return;
  event.preventDefault();
  flipPractice();
});
