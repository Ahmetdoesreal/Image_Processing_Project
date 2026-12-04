const path = require('node:path');

const verified = require('../data/forensic-samples/verified.json');

const singleImageGroup = 'Single-image demos';
const methodGroups = {
  'Copy-move': 'Copy-move',
  'Cut-paste': 'Cut-paste',
  Retouching: 'Retouching',
  Colorizing: 'Color and tone',
  'Blur and effects': 'Blur and effects',
  'JPEG processing': 'JPEG processing',
};
function createSampleCatalog(projectDir) {
  const group = singleImageGroup;
  const entries = verified.map(({ id, label, method, file, reference, keywords, example, category: topic }) => {
    const category = topic ?? methodGroups[method] ?? method;
    const terms = [id, label, group, method, category, path.basename(file),
      example.difficulty, ...keywords];
    const imagePath = path.join(projectDir, file);
    const referencePath = reference && path.join(projectDir, reference);
    return { id, label, group, category, terms, imagePath, referencePath, example };
  });
  const samples = new Map(entries.map((entry) => [entry.id, entry]));
  const listing = entries.map(({ id, label, group, category, terms, example }) =>
    ({ id, label, group, category, terms, difficulty: example.difficulty }));
  return { samples, listing };
}

module.exports = { createSampleCatalog };
