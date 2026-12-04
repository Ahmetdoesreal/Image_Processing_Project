const sample = byId('sample');
const sampleSearch = byId('sample-search');
const sampleCategory = byId('sample-category');
const sampleStatus = byId('sample-count');

let sampleCatalog = [];
let matchingSamples = [];
let selectedSampleId = '';

function sampleWords(text) {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

function updateSampleList() {
  const words = sampleWords(sampleSearch.value);
  const category = sampleCategory.value;
  matchingSamples = sampleCatalog.filter((entry) =>
    (!category || entry.group === category || entry.category === category) &&
    words.every((word) => entry.searchText.includes(word)));

  const groups = new Map();
  for (const { id, label, group, difficulty } of matchingSamples) {
    if (!groups.has(group)) {
      const options = document.createElement('optgroup');
      options.label = group;
      groups.set(group, options);
    }
    groups.get(group).append(new Option(difficulty ? `${label} · ${difficulty}` : label, id));
  }
  const count = matchingSamples.length;
  sample.replaceChildren(new Option(count ? 'Choose a sample' : 'No matching samples', ''), ...groups.values());
  if (matchingSamples.some(({ id }) => id === selectedSampleId)) sample.value = selectedSampleId;
  sampleStatus.textContent = count === 1 ? '1 sample' : count ? `${count} samples` : 'No samples match your filters.';
}

function setSelectedSample(id) {
  selectedSampleId = id;
  sample.value = matchingSamples.some((entry) => entry.id === id) ? id : '';
}

function chooseSample(id) {
  return run(async () => {
    const selection = await window.imageSpatter.sample(id);
    setSelectedSample(id);
    if (!selection.example && isPracticeActive()) showWorkspace('review');
    return selection;
  });
}

sampleSearch.addEventListener('input', updateSampleList);
sampleCategory.addEventListener('change', updateSampleList);
sampleSearch.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && sampleSearch.value) {
    event.preventDefault();
    sampleSearch.value = '';
    updateSampleList();
  } else if (matchingSamples.length && (event.key === 'Enter' || event.key === 'ArrowDown')) {
    event.preventDefault();
    if (event.key === 'Enter' && matchingSamples.length === 1 && !sample.disabled) chooseSample(matchingSamples[0].id);
    else sample.focus();
  }
});
sample.addEventListener('change', () => {
  if (sample.value) chooseSample(sample.value);
  else setSelectedSample(selectedSampleId);
});

byId('start-open').addEventListener('click', openImage);
byId('start-sample').addEventListener('click', () => {
  showWorkspace('review', true);
  chooseSample('edited');
});

async function loadSampleCatalog() {
  try {
    const entries = await window.imageSpatter.samples();
    sampleCatalog = entries.map((entry) => ({
      ...entry,
      searchText: sampleWords(entry.terms.join(' ')).join(' '),
    }));
    const categories = new Set([
      ...entries.map(({ group }) => group),
      ...entries.map(({ category }) => category),
    ]);
    for (const category of categories) sampleCategory.add(new Option(category, category));
    updateSampleList();
  } catch (error) {
    showStatus(errorText(error), true);
  }
}

loadSampleCatalog();
