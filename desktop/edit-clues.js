// Check whether both detectors drew boxes on roughly the same two areas.
function sameArea(first, second) {
  const [x1, y1, width1, height1] = first;
  const [x2, y2, width2, height2] = second;
  const sharedWidth = Math.max(0, Math.min(x1 + width1, x2 + width2) - Math.max(x1, x2));
  const sharedHeight = Math.max(0, Math.min(y1 + height1, y2 + height2) - Math.max(y1, y2));
  const sharedArea = sharedWidth * sharedHeight;
  const totalArea = width1 * height1 + width2 * height2 - sharedArea;
  return sharedArea / totalArea >= 0.2;
}

function samePair(first, second) {
  const [a, b] = first.regions;
  const [c, d] = second.regions;
  return (sameArea(a, c) && sameArea(b, d)) || (sameArea(a, d) && sameArea(b, c));
}

function pairCount(pairs) {
  return `${pairs.length} ${pairs.length === 1 ? 'pair' : 'pairs'}`;
}

function showEditClues(source, result, blockPairs) {
  const featurePairs = result.duplicates;
  const hasFeatures = featurePairs.length > 0;
  const agreement = featurePairs.find((pair) => blockPairs?.some((blockPair) => samePair(pair, blockPair)));
  let shownPairs = hasFeatures ? featurePairs : blockPairs || [];
  // Put the pair both tests found first so it appears as boxes 1A and 1B.
  if (agreement) shownPairs = [agreement, ...featurePairs.filter((pair) => pair !== agreement)];
  const markers = document.createElement('div');
  markers.className = 'studio-markers';
  addRegionMarkers(markers, shownPairs);
  if (shownPairs.length) source.querySelector('.picture-content').append(markers);

  byId('copy-clue').textContent = hasFeatures
    ? `Matching details were found in ${pairCount(featurePairs)}. Start with the two boxes marked 1A and 1B.`
    : 'The test for matching details found no pairs. An edit can still leave other clues.';

  let blockMessage = 'Checking for matching squares…';
  if (blockPairs) {
    if (agreement) {
      blockMessage = 'Both tests marked the same two areas in boxes 1A and 1B. Compare the contents of both boxes. Real repeats such as windows or logos can match too.';
    } else if (blockPairs.length) {
      blockMessage = `The square test found ${pairCount(blockPairs)}. Open its results to check those boxes separately.`;
    } else {
      blockMessage = 'The square test found no pairs. Turning or resizing a copied patch can make this test miss it.';
    }
  } else if (studioError) {
    blockMessage = 'The square test could not finish.';
  }
  byId('block-clue').textContent = blockMessage;

  const editor = result.metadata.fields.find((field) => field.flag === 'Known editor');
  const history = result.metadata.fields.find((field) => field.flag === 'Edit history' || field.flag === 'Derived asset');
  let fileMessage = 'No editing notes were found. A save or upload can remove them.';
  if (history) fileMessage = `A file note records a processing step or source. Read ${history.name} for details. File notes can be changed.`;
  else if (editor) fileMessage = `The file names ${editor.value} as software. That can come from an ordinary save or export.`;
  byId('file-clue').textContent = fileMessage;
}
