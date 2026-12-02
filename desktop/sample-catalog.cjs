const { existsSync } = require('node:fs');
const path = require('node:path');

const published = require('../data/forensic-samples/samples.json');
const verified = require('../data/forensic-samples/verified.json');
const library = require('../data/forensic-samples/library.json');
const practice = require('../data/forensic-samples/practice.json');

const singleImageGroup = 'Single-image demos';
const methodGroups = {
  'Copy-move': 'Copy-move',
  'Cut-paste': 'Cut-paste',
  Retouching: 'Retouching',
  Colorizing: 'Color and tone',
  'Blur and effects': 'Blur and effects',
  'JPEG processing': 'JPEG processing',
};
const groupOrder = [singleImageGroup, 'Controls', ...Object.values(methodGroups)];

function createSampleCatalog(projectDir) {
  const directory = path.join(projectDir, 'data', 'forensic-samples');
  const control = path.join(projectDir, 'outputs', 'control.jpg');
  const samples = new Map();

  function add({ id, label, group, method, keywords = [] }, imagePath, referencePath) {
    const category = methodGroups[method] ?? group;
    const terms = [id, label, group, method, category, path.basename(imagePath), ...keywords].filter(Boolean);
    samples.set(id, { id, label, group, category, terms, imagePath, referencePath });
  }

  add({ id: 'edited', label: 'Controlled edit', group: singleImageGroup, method: 'Copy-move',
        keywords: ['astronaut', 'badge', 'ELA', 'error level analysis', 'duplicate detection'] },
      path.join(projectDir, 'outputs', 'edited.jpg'), control);
  for (const item of verified) {
    add({ ...item, group: singleImageGroup }, path.join(directory, 'single-file', item.file));
  }
  add({ id: 'control', label: 'Control', group: 'Controls', keywords: ['astronaut', 'baseline', 'unaltered'] }, control);
  for (const item of published) {
    add({ ...item, group: methodGroups[item.method], keywords: [...item.keywords, item.group] },
        path.join(directory, item.edited), path.join(directory, item.original));
  }

  const practiceNames = new Map(practice.map(({ id, label }) => [id, label]));
  for (const item of library) {
    const image = path.join(directory, 'library', 'edited', path.basename(item.edited));
    const reference = path.join(directory, 'library', 'original', item.original);
    if (!existsSync(reference)) continue;

    const bundled = samples.get(item.id);
    if (bundled) {
      bundled.referencePath = reference;
      continue;
    }
    if (!existsSync(image)) continue;
    const name = practiceNames.get(item.id);
    const label = name ? `${name} · ${item.id.toUpperCase()}` : item.label;
    add({ ...item, label, group: methodGroups[item.method],
          keywords: [item.label, item.standout && 'large changes'] }, image, reference);
  }

  const entries = [...samples.values()].sort((a, b) => groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group));
  const listing = entries.map(({ id, label, group, category, terms }) => ({ id, label, group, category, terms }));
  return { samples, listing, availableLessons: practice.filter(({ id }) => samples.get(id)?.referencePath) };
}

module.exports = { createSampleCatalog };
